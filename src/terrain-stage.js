(function (root) {
  'use strict';

  const ENGINE = root.GBWind.ENGINE;
  const ROUGHNESS_ALPHA = { A: 0.12, B: 0.15, C: 0.22, D: 0.30 };

  const DEFAULT_YAW = -0.56;
  const DEFAULT_PITCH = 0.47;
  const DEFAULT_ZOOM = 1.0;
  const MIN_PITCH = 16 * Math.PI / 180;
  const MAX_PITCH = 52 * Math.PI / 180;
  const MIN_ZOOM = 0.72;
  const MAX_ZOOM = 1.65;
  const FOV_RAD = 26 * Math.PI / 180;

  const HALF_X = 8.2;
  const HALF_Z = 5.8;
  const SLAB_BOT = -2.35;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function mix(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function hash1(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function hash3(x, y, z) {
    const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function lerp3(a, b, t) {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    ];
  }

  function norm3(v) {
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
  }

  function mat4Perspective(out, fovy, aspect, near, far) {
    const f = 1.0 / Math.tan(fovy * 0.5);
    const nf = 1.0 / (near - far);
    out.fill(0);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) * nf;
    out[11] = -1;
    out[14] = 2 * far * near * nf;
    return out;
  }

  function mat4LookAt(out, eye, target) {
    let zx = eye[0] - target[0];
    let zy = eye[1] - target[1];
    let zz = eye[2] - target[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;

    let xx = zz;
    let xy = 0;
    let xz = -zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    out[15] = 1;
    return out;
  }

  function mat4Mul(out, a, b) {
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4];
      const b1 = b[c * 4 + 1];
      const b2 = b[c * 4 + 2];
      const b3 = b[c * 4 + 3];
      out[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
      out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
      out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }

  function projectToScreen(x, y, z, vp, width, height) {
    const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
    const cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
    const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    if (cw <= 0.001) return null;
    const ndcX = cx / cw;
    const ndcY = cy / cw;
    return {
      x: (ndcX * 0.5 + 0.5) * width,
      y: (0.5 - ndcY * 0.5) * height,
      w: cw
    };
  }

  const MOODS = {
    sunrise: {
      voidTop: [19, 25, 48],
      voidMid: [42, 34, 66],
      voidBot: [72, 42, 60],
      starAlpha: 0.14,
      keyDir: norm3([-0.68, 0.50, 0.54]),
      keyCol: [255, 218, 166],
      skyAmb: [108, 118, 164],
      gndAmb: [62, 44, 66],
      rayCol: [255, 224, 174],
      rayAlpha: 0.19,
      lanternGain: 0.55,
      windowGain: 0.58
    },
    sunset: {
      voidTop: [22, 13, 30],
      voidMid: [44, 21, 42],
      voidBot: [64, 30, 44],
      starAlpha: 0.22,
      keyDir: norm3([0.66, 0.46, 0.59]),
      keyCol: [255, 192, 124],
      skyAmb: [118, 76, 114],
      gndAmb: [50, 30, 52],
      rayCol: [255, 202, 134],
      rayAlpha: 0.22,
      lanternGain: 0.92,
      windowGain: 0.88
    },
    lantern: {
      voidTop: [27, 39, 48],
      voidMid: [22, 32, 40],
      voidBot: [17, 25, 32],
      starAlpha: 0.88,
      keyDir: norm3([-0.42, 0.72, 0.55]),
      keyCol: [148, 178, 212],
      skyAmb: [56, 78, 102],
      gndAmb: [28, 38, 48],
      rayCol: [152, 188, 226],
      rayAlpha: 0.075,
      lanternGain: 1.45,
      windowGain: 1.25
    }
  };

  function resolveMood(moodName, animT) {
    if (moodName === 'sunrise') return MOODS.sunrise;
    if (moodName === 'lantern') return MOODS.lantern;
    if (moodName === 'cycle') {
      const u = ((animT * 0.065) % 3 + 3) % 3;
      const list = [MOODS.sunrise, MOODS.sunset, MOODS.lantern];
      const i0 = Math.floor(u) % 3;
      const i1 = (i0 + 1) % 3;
      const f = smoothstep(0, 1, u - Math.floor(u));
      const a = list[i0];
      const b = list[i1];
      return {
        voidTop: lerp3(a.voidTop, b.voidTop, f),
        voidMid: lerp3(a.voidMid, b.voidMid, f),
        voidBot: lerp3(a.voidBot, b.voidBot, f),
        starAlpha: mix(a.starAlpha, b.starAlpha, f),
        keyDir: norm3(lerp3(a.keyDir, b.keyDir, f)),
        keyCol: lerp3(a.keyCol, b.keyCol, f),
        skyAmb: lerp3(a.skyAmb, b.skyAmb, f),
        gndAmb: lerp3(a.gndAmb, b.gndAmb, f),
        rayCol: lerp3(a.rayCol, b.rayCol, f),
        rayAlpha: mix(a.rayAlpha, b.rayAlpha, f),
        lanternGain: mix(a.lanternGain, b.lanternGain, f),
        windowGain: mix(a.windowGain, b.windowGain, f)
      };
    }
    return MOODS.sunset;
  }

  class SplatCloud {
    constructor(capacity) {
      this.texW = 256;
      this.texH = Math.ceil(capacity / 256);
      this.cap = this.texW * this.texH;
      this.maxUsable = capacity;
      this.count = 0;
      this.pos = new Float32Array(this.cap * 4);
      this.scale = new Float32Array(this.cap * 4);
      this.color = new Uint8Array(this.cap * 4);
      this.meta = new Float32Array(this.cap * 4);
      this.lights = [];
    }

    reset() {
      this.count = 0;
      this.lights.length = 0;
    }

    addLight(x, y, z, r, g, b, strength, radius) {
      this.lights.push({ x, y, z, r, g, b, strength, invR2: 1 / Math.max(0.4, radius * radius) });
    }

    pushRaw(x, y, z, sx, sy, sz, r, g, b, a, emissive, animType, animPhase, windWeight) {
      if (this.count >= this.maxUsable) return;
      const i4 = this.count * 4;
      this.pos[i4] = x;
      this.pos[i4 + 1] = y;
      this.pos[i4 + 2] = z;
      this.pos[i4 + 3] = 0;

      this.scale[i4] = sx;
      this.scale[i4 + 1] = sy;
      this.scale[i4 + 2] = sz;
      this.scale[i4 + 3] = 0;

      this.color[i4] = clamp(Math.round(r), 0, 255);
      this.color[i4 + 1] = clamp(Math.round(g), 0, 255);
      this.color[i4 + 2] = clamp(Math.round(b), 0, 255);
      this.color[i4 + 3] = clamp(Math.round(a * 255), 0, 255);

      this.meta[i4] = emissive || 0;
      this.meta[i4 + 1] = animType || 0;
      this.meta[i4 + 2] = animPhase || 0;
      this.meta[i4 + 3] = windWeight || 0;
      this.count++;
    }

    pushShaded(x, y, z, sx, sy, sz, baseRgb, nx, ny, nz, ao, mood, opts) {
      if (this.count >= this.maxUsable) return;
      const o = opts || {};
      const key = mood.keyDir;
      const ndl = nx * key[0] + ny * key[1] + nz * key[2];
      const diff = clamp(ndl * 0.78 + 0.22, 0, 1);
      const hardSun = ndl > 0.05 ? Math.pow(clamp(ndl, 0, 1), 0.72) : 0;
      const hemiT = clamp(ny * 0.5 + 0.5, 0, 1);
      const ambR = mix(mood.gndAmb[0], mood.skyAmb[0], hemiT) / 255;
      const ambG = mix(mood.gndAmb[1], mood.skyAmb[1], hemiT) / 255;
      const ambB = mix(mood.gndAmb[2], mood.skyAmb[2], hemiT) / 255;

      const weather = (hash3(x * 3.7, y * 4.3, z * 3.1) - 0.5) * (o.noise != null ? o.noise : 0.14);
      const aoF = clamp(ao != null ? ao : 1.0, 0.25, 1.15);

      let lr = ambR * 0.68 + (mood.keyCol[0] / 255) * (diff * 0.42 + hardSun * 0.62);
      let lg = ambG * 0.68 + (mood.keyCol[1] / 255) * (diff * 0.42 + hardSun * 0.62);
      let lb = ambB * 0.68 + (mood.keyCol[2] / 255) * (diff * 0.42 + hardSun * 0.62);

      const lights = this.lights;
      for (let i = 0; i < lights.length; i++) {
        const L = lights[i];
        const dx = L.x - x;
        const dy = L.y - y;
        const dz = L.z - z;
        const d2 = dx * dx + dy * dy + dz * dz;
        const att = 1 / (1 + d2 * L.invR2 * 3.2);
        if (att > 0.03) {
          const invD = 1 / (Math.sqrt(d2) + 0.15);
          const lnd = clamp((dx * nx + dy * ny + dz * nz) * invD * 0.65 + 0.35, 0.15, 1);
          const gVal = att * L.strength * lnd * mood.lanternGain;
          lr += (L.r / 255) * gVal;
          lg += (L.g / 255) * gVal;
          lb += (L.b / 255) * gVal;
        }
      }

      const r = baseRgb[0] * (1 + weather) * lr * aoF;
      const g = baseRgb[1] * (1 + weather * 0.9) * lg * aoF;
      const b = baseRgb[2] * (1 + weather * 0.8) * lb * aoF;
      this.pushRaw(
        x, y, z, sx, sy, sz,
        r, g, b, o.alpha != null ? o.alpha : 0.96,
        o.emissive || 0, o.animType || 0, o.animPhase || 0, o.windWeight || 0
      );
    }
  }

  function createTerrainModel(s) {
    const topo = (s && s.topo) || {};
    const type = topo.type || 'flat';
    const cls = type === 'offshore' ? 'A' : ((s && s.roughness) || 'B');
    const hillH = clamp(Number(topo.H) || 80, 10, 500);
    const tanA = clamp(Number(topo.tanAlpha) || 0.25, 0.05, 0.60);
    const peakHeight = clamp(1.75 + (hillH / 220) * 2.1, 1.55, 3.85);
    const slopeSpread = clamp(4.9 - (tanA - 0.15) * 3.2, 3.1, 5.2);

    if (type === 'peak') {
      const xB = 0.0;
      const xA = -slopeSpread;
      const xC = slopeSpread * 1.04;
      return {
        type, cls, peakHeight, xA, xB, xC,
        heightAt(x, z) {
          const ridgeZ = 1.0 - 0.14 * (z / HALF_Z) * (z / HALF_Z);
          const micro = Math.sin(x * 1.2 + z * 0.9) * 0.09 + Math.cos(x * 2.1 - z * 1.5) * 0.05;
          if (x <= xA || x >= xC) return micro * 0.6;
          let sVal = 0;
          if (x <= xB) {
            const t = (x - xA) / (xB - xA);
            sVal = t < 0.90 ? t / 0.95 : 1 - (1 - t) * (1 - t) * 4.5;
          } else {
            const t = (x - xB) / (xC - xB);
            sVal = t > 0.10 ? (1 - t) / 0.95 : 1 - t * t * 4.5;
          }
          return clamp(sVal, 0, 1) * peakHeight * ridgeZ + micro;
        },
        posToX(pos) {
          const p = clamp(pos, -1.15, 1.15);
          return p <= 0 ? xB + p * (xB - xA) : xB + p * (xC - xB);
        },
        xToPos(x) {
          if (x <= xB) return clamp((x - xB) / (xB - xA), -1.15, 0);
          return clamp((x - xB) / (xC - xB), 0, 1.15);
        }
      };
    }

    if (type === 'slope') {
      const xA = -4.9;
      const xB = -4.9 + clamp(3.9 - (tanA - 0.15) * 2.8, 2.3, 4.1);
      const xC = 5.8;
      return {
        type, cls, peakHeight: peakHeight * 0.88, xA, xB, xC,
        heightAt(x, z) {
          const h = peakHeight * 0.88;
          const micro = Math.sin(x * 1.1 + z * 1.2) * 0.07;
          const zRim = 1.0 - 0.10 * (z / HALF_Z) * (z / HALF_Z);
          if (x <= xA) return micro * 0.5;
          if (x <= xB) {
            const t = (x - xA) / (xB - xA);
            return smoothstep(0, 1, t) * h * zRim + micro;
          }
          return h * zRim + micro * 0.7;
        },
        posToX(pos) {
          const p = clamp(pos, -1.15, 1.15);
          return p <= 0 ? xB + p * (xB - xA) : xB + p * (xC - xB);
        },
        xToPos(x) {
          if (x <= xB) return clamp((x - xB) / (xB - xA), -1.15, 0);
          return clamp((x - xB) / (xC - xB), 0, 1.15);
        }
      };
    }

    if (type === 'basin') {
      const rimH = 2.85;
      return {
        type, cls, peakHeight: rimH, xA: -4.8, xB: 0, xC: 4.8,
        heightAt(x, z) {
          const dx = x / 4.4;
          const dz = z / 3.8;
          const r = Math.hypot(dx, dz * 0.85);
          const bowl = smoothstep(0.62, 1.38, r);
          const backBias = z < -1.2 ? smoothstep(-1.2, -5.2, z) * 0.55 : 0;
          const micro = Math.sin(x * 1.3 - z * 1.1) * 0.10;
          return clamp(bowl + backBias * 0.45, 0, 1.15) * rimH - 0.35 + micro;
        },
        posToX() { return 0; },
        xToPos() { return 0; }
      };
    }

    if (type === 'gorge') {
      const wallH = 3.55;
      return {
        type, cls, peakHeight: wallH, xA: -3.5, xB: 0, xC: 3.5,
        heightAt(x, z) {
          const throat = 1.65 + 0.55 * (x / HALF_X) * (x / HALF_X);
          const az = Math.abs(z);
          if (az < throat) {
            return -0.22 + Math.sin(x * 0.9) * 0.05;
          }
          const t = smoothstep(throat, HALF_Z - 0.4, az);
          const crag = Math.sin(x * 1.5 + z * 2.1) * 0.18;
          return -0.22 + t * wallH * (1.0 - 0.14 * Math.abs(x) / HALF_X) + crag;
        },
        posToX() { return 0; },
        xToPos() { return 0; }
      };
    }

    if (type === 'offshore') {
      const distKm = clamp(Number(topo.seaDistKm != null ? topo.seaDistKm : 50), 0, 120);
      const coastX = -4.6;
      const minIx = -2.2;
      const maxIx = 5.2;
      const islandX = mix(minIx, maxIx, distKm / 120);
      const islandR = 1.95;
      return {
        type, cls: 'A', peakHeight: 0.9, xA: coastX, xB: islandX, xC: maxIx,
        coastX, islandX, islandR, minIx, maxIx, distKm,
        heightAt(x, z) {
          if (x < coastX - 0.3) return 0.72 + Math.sin(z * 1.4) * 0.05;
          if (x < coastX + 0.55) {
            const t = (x - (coastX - 0.3)) / 0.85;
            return mix(0.72, -0.32, smoothstep(0, 1, t));
          }
          const di = Math.hypot(x - islandX, z * 1.15);
          if (di < islandR) {
            const u = di / islandR;
            return -0.32 + 0.96 * (1 - u * u);
          }
          return -0.32;
        },
        posToX() { return islandX; },
        xToDistKm(x) {
          return Math.round(clamp(((x - minIx) / (maxIx - minIx)) * 120, 0, 115));
        }
      };
    }

    return {
      type: 'flat', cls, peakHeight: 0, xA: -4.2, xB: 0, xC: 4.2,
      heightAt(x, z) {
        if (cls === 'B') return Math.sin(x * 0.45) * Math.cos(z * 0.5) * 0.16;
        if (cls === 'A') return x < 1.2 ? 0.42 : -0.32;
        return 0;
      },
      posToX() { return cls === 'A' ? -1.4 : 0; },
      xToPos() { return 0; }
    };
  }

  function terrainNormal(tm, x, z) {
    const e = 0.28;
    const hL = tm.heightAt(x - e, z);
    const hR = tm.heightAt(x + e, z);
    const hD = tm.heightAt(x, z - e);
    const hU = tm.heightAt(x, z + e);
    return norm3([hL - hR, 2 * e, hD - hU]);
  }

  function addBox(cloud, cx, y0, cz, w, h, d, rgb, mood, opts) {
    const o = opts || {};
    const step = o.step || 0.28;
    const hw = w * 0.5;
    const hd = d * 0.5;
    const topRgb = o.topRgb || rgb;
    const windRgb = o.windRgb || rgb;
    const leeRgb = o.leeRgb || rgb;
    const alpha = o.alpha != null ? o.alpha : 0.97;
    const noise = o.noise != null ? o.noise : 0.13;

    const nxC = Math.max(2, Math.ceil(w / step));
    const nyC = Math.max(2, Math.ceil(h / step));
    const nzC = Math.max(2, Math.ceil(d / step));
    const dx = w / nxC;
    const dy = h / nyC;
    const dz = d / nzC;

    if (!o.skipTop) {
      for (let ix = 0; ix < nxC; ix++) {
        for (let iz = 0; iz < nzC; iz++) {
          const x = cx - hw + (ix + 0.5) * dx;
          const z = cz - hd + (iz + 0.5) * dz;
          cloud.pushShaded(x, y0 + h, z, dx * 0.72, 0.08, dz * 0.72, topRgb, 0, 1, 0, 1.0, mood, { alpha, noise });
        }
      }
    }

    for (let iy = 0; iy < nyC; iy++) {
      const y = y0 + (iy + 0.5) * dy;
      const ao = 0.72 + 0.28 * ((iy + 0.5) / nyC);
      for (let ix = 0; ix < nxC; ix++) {
        const x = cx - hw + (ix + 0.5) * dx;
        if (!o.skipFront) {
          cloud.pushShaded(x, y, cz + hd, dx * 0.72, dy * 0.72, 0.08, rgb, 0, 0, 1, ao, mood, { alpha, noise });
        }
        if (!o.skipBack) {
          cloud.pushShaded(x, y, cz - hd, dx * 0.72, dy * 0.72, 0.08, rgb, 0, 0, -1, ao * 0.92, mood, { alpha, noise });
        }
      }
      for (let iz = 0; iz < nzC; iz++) {
        const z = cz - hd + (iz + 0.5) * dz;
        if (!o.skipLeft) {
          cloud.pushShaded(cx - hw, y, z, 0.08, dy * 0.72, dz * 0.72, windRgb, -1, 0, 0, ao, mood, { alpha, noise });
        }
        if (!o.skipRight) {
          cloud.pushShaded(cx + hw, y, z, 0.08, dy * 0.72, dz * 0.72, leeRgb, 1, 0, 0, ao * 0.95, mood, { alpha, noise });
        }
      }
    }
  }

  function addCylinder(cloud, cx, y0, cz, rBot, rTop, h, rgb, mood, opts) {
    const o = opts || {};
    const step = o.step || 0.26;
    const rings = Math.max(3, Math.ceil(h / step));
    const dy = h / rings;
    for (let ir = 0; ir < rings; ir++) {
      const t = (ir + 0.5) / rings;
      const r = mix(rBot, rTop, t);
      const y = y0 + t * h;
      const segs = Math.max(8, Math.ceil((2 * Math.PI * r) / step));
      const col = o.stripeFn ? o.stripeFn(t, ir) : rgb;
      const ao = 0.76 + 0.24 * t;
      for (let k = 0; k < segs; k++) {
        const a = (k / segs) * Math.PI * 2;
        const nx = Math.cos(a);
        const nz = Math.sin(a);
        const x = cx + nx * r;
        const z = cz + nz * r;
        const arcW = (2 * Math.PI * r) / segs;
        cloud.pushShaded(x, y, z, arcW * 0.65, dy * 0.74, arcW * 0.65, col, nx, 0.1, nz, ao, mood, { noise: 0.10 });
      }
    }
    if (!o.openTop && rTop > 0.05) {
      const nR = Math.max(1, Math.ceil(rTop / step));
      for (let i = 0; i <= nR; i++) {
        const rr = (i / nR) * rTop;
        const segs = i === 0 ? 1 : Math.max(6, Math.ceil((2 * Math.PI * rr) / step));
        for (let k = 0; k < segs; k++) {
          const a = (k / segs) * Math.PI * 2;
          cloud.pushShaded(cx + Math.cos(a) * rr, y0 + h, cz + Math.sin(a) * rr, step * 0.72, 0.08, step * 0.72, o.topRgb || rgb, 0, 1, 0, 1.0, mood);
        }
      }
    }
  }

  function addStrut(cloud, x0, y0, z0, x1, y1, z1, radius, rgb, mood, opts) {
    const o = opts || {};
    const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
    const steps = Math.max(2, Math.ceil(len / Math.max(0.16, radius * 1.45)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      cloud.pushShaded(
        mix(x0, x1, t), mix(y0, y1, t), mix(z0, z1, t),
        radius * 1.15, radius * 1.15, radius * 1.15,
        rgb, 0.2, 0.8, 0.4, 0.95, mood, o
      );
    }
  }

  function addFoliageCluster(cloud, cx, cy, cz, rx, ry, rz, count, palette, mood, windWeight, seed) {
    for (let i = 0; i < count; i++) {
      const u = hash1(seed + i * 17.3);
      const v = hash1(seed + i * 31.7);
      const w = hash1(seed + i * 47.9);
      const th = u * Math.PI * 2;
      const ph = Math.acos(2 * v - 1);
      const rad = Math.cbrt(w) * 0.92;
      const ox = Math.sin(ph) * Math.cos(th) * rx * rad;
      const oy = Math.cos(ph) * ry * rad;
      const oz = Math.sin(ph) * Math.sin(th) * rz * rad;
      const col = palette[i % palette.length];
      const nx = ox / (rx || 1);
      const ny = clamp(oy / (ry || 1) * 0.7 + 0.45, -0.3, 1);
      const nz = oz / (rz || 1);
      const ao = clamp(0.56 + (oy / (ry || 1) + 0.7) * 0.42, 0.42, 1.08);
      const sx = 0.20 + hash1(seed + i * 5.3) * 0.14;
      const sy = 0.15 + hash1(seed + i * 9.1) * 0.10;
      cloud.pushShaded(
        cx + ox, cy + oy, cz + oz,
        sx, sy, sx,
        col, nx, ny, nz, ao, mood,
        { animType: 1, animPhase: u * 6.28, windWeight: windWeight * clamp((oy + ry) / (2 * ry), 0.2, 1), noise: 0.16 }
      );
    }
  }

  function addPineTree(cloud, x, y, z, h, mood, density, seed) {
    const trunkCol = [74, 54, 42];
    addStrut(cloud, x, y, z, x, y + h * 0.45, z, 0.10, trunkCol, mood);
    const tiers = 4;
    const pal = [[54, 88, 56], [70, 108, 62], [44, 74, 48], [94, 126, 68]];
    for (let t = 0; t < tiers; t++) {
      const f = t / tiers;
      const ty = y + h * (0.34 + f * 0.56);
      const rad = h * 0.34 * (1 - f * 0.65);
      const cnt = Math.max(8, Math.round((24 - t * 4) * density));
      addFoliageCluster(cloud, x, ty, z, rad, h * 0.18, rad, cnt, pal, mood, 0.35 + f * 0.55, seed + t * 53);
    }
  }

  function addSakuraTree(cloud, x, y, z, h, mood, density, seed) {
    const bark = [72, 54, 50];
    addStrut(cloud, x, y, z, x + 0.12, y + h * 0.52, z - 0.08, 0.13, bark, mood);
    addStrut(cloud, x + 0.08, y + h * 0.42, z - 0.05, x + h * 0.32, y + h * 0.72, z + h * 0.18, 0.09, bark, mood);
    addStrut(cloud, x + 0.08, y + h * 0.46, z - 0.05, x - h * 0.28, y + h * 0.76, z - h * 0.16, 0.09, bark, mood);
    const pal = [[248, 206, 218], [238, 178, 198], [255, 228, 234], [216, 154, 178]];
    const puffs = [
      [0.0, h * 0.86, 0.0, h * 0.42, h * 0.26],
      [h * 0.34, h * 0.74, h * 0.20, h * 0.34, h * 0.22],
      [-h * 0.30, h * 0.78, -h * 0.18, h * 0.35, h * 0.22],
      [h * 0.14, h * 0.68, -h * 0.26, h * 0.28, h * 0.20]
    ];
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      addFoliageCluster(cloud, x + p[0], y + p[1], z + p[2], p[3], p[4], p[3], Math.round(36 * density), pal, mood, 0.65, seed + i * 71);
    }
  }

  function addHangingVines(cloud, x, yTop, z, len, strands, mood, seed) {
    const pal = [[66, 108, 56], [88, 130, 64], [52, 86, 46]];
    for (let s = 0; s < strands; s++) {
      const ox = (hash1(seed + s * 13.7) - 0.5) * 0.62;
      const oz = (hash1(seed + s * 29.1) - 0.5) * 0.16;
      const slen = len * (0.58 + hash1(seed + s * 41.3) * 0.55);
      const steps = Math.max(4, Math.ceil(slen / 0.20));
      for (let k = 0; k <= steps; k++) {
        const f = k / steps;
        const vx = x + ox + Math.sin(f * 5 + s) * 0.07;
        const vy = yTop - f * slen;
        const vz = z + oz + 0.05;
        cloud.pushShaded(
          vx, vy, vz, 0.14, 0.16, 0.11,
          pal[(s + k) % pal.length], 0.2, 0.3, 0.9, 0.88 - f * 0.16, mood,
          { animType: 1, animPhase: s * 1.4 + f * 2.0, windWeight: f * 0.75, noise: 0.14 }
        );
      }
    }
  }

  function addLantern(cloud, x, y, z, mood, scale) {
    const sc = scale || 1.0;
    cloud.addLight(x, y, z, 255, 166, 74, 1.35 * sc, 2.8 * sc);
    cloud.pushRaw(x, y, z, 0.16 * sc, 0.22 * sc, 0.16 * sc, 255, 224, 146, 0.98, 1.35, 5, x * 2 + z, 0);
    cloud.pushRaw(x, y, z, 0.36 * sc, 0.36 * sc, 0.36 * sc, 255, 158, 66, 0.32 * clamp(mood.lanternGain, 0.5, 1.4), 0.9, 5, x * 2 + z, 0);
  }

  function addSmokePlume(cloud, x, y, z, height, count, seed) {
    for (let i = 0; i < count; i++) {
      const phase = i / count;
      cloud.pushRaw(
        x, y, z,
        0.16 + phase * 0.18, 0.16 + phase * 0.14, 0.16 + phase * 0.18,
        210, 218, 224, 0.26,
        0.08, 6, phase + hash1(seed + i * 7.3) * 0.08, height
      );
    }
  }

  function addBuildingWindows(cloud, cx, y0, cz, w, h, d, mood, seed, density) {
    const winRgb = [255, 214, 134];
    const em = 0.85 * mood.windowGain;
    const colsX = Math.max(1, Math.floor((w - 0.35) / 0.44));
    const colsZ = Math.max(1, Math.floor((d - 0.35) / 0.44));
    const rows = Math.max(1, Math.floor((h - 0.35) / 0.46));
    const dens = density || 0.58;
    for (let r = 0; r < rows; r++) {
      const wy = y0 + 0.32 + r * ((h - 0.52) / Math.max(1, rows - 1 || 1));
      for (let c = 0; c < colsX; c++) {
        if (hash3(seed + c * 3.1, r * 5.7, 1.3) > dens) continue;
        const wx = cx - w * 0.38 + (colsX === 1 ? w * 0.38 : (c / (colsX - 1)) * w * 0.76);
        const warm = hash1(seed + c * 11 + r * 7);
        const col = warm > 0.5 ? winRgb : [255, 188, 102];
        cloud.pushRaw(wx, wy, cz + d * 0.5 + 0.12, 0.10, 0.115, 0.038, col[0], col[1], col[2], 0.94, em, 0, 0, 0);
        if (hash3(seed + c * 7.1, r * 2.3, 4.1) < dens * 0.75) {
          cloud.pushRaw(wx, wy, cz - d * 0.5 - 0.12, 0.10, 0.115, 0.038, col[0], col[1], col[2], 0.90, em * 0.9, 0, 0, 0);
        }
      }
      for (let c = 0; c < colsZ; c++) {
        if (hash3(seed + c * 4.3, r * 6.1, 8.9) > dens) continue;
        const wz = cz - d * 0.38 + (colsZ === 1 ? d * 0.38 : (c / (colsZ - 1)) * d * 0.76);
        cloud.pushRaw(cx - w * 0.5 - 0.12, wy, wz, 0.038, 0.115, 0.10, winRgb[0], winRgb[1], winRgb[2], 0.90, em * 0.9, 0, 0, 0);
        if (hash3(seed + c * 5.7, r * 3.9, 2.7) < dens * 0.7) {
          cloud.pushRaw(cx + w * 0.5 + 0.12, wy, wz, 0.038, 0.115, 0.10, winRgb[0], winRgb[1], winRgb[2], 0.88, em * 0.85, 0, 0, 0);
        }
      }
    }
  }

  function addWindsock(cloud, x, y, z, mood) {
    addStrut(cloud, x, y, z, x, y + 0.72, z, 0.045, [196, 202, 212], mood);
    for (let i = 0; i < 6; i++) {
      const f = i / 5;
      const col = i % 2 === 0 ? [242, 92, 84] : [248, 242, 234];
      cloud.pushShaded(
        x + 0.10 + f * 0.56, y + 0.68 - f * 0.06, z,
        0.10, 0.075 * (1 - f * 0.38), 0.075 * (1 - f * 0.38),
        col, 0, 0.7, 0.7, 1.0, mood,
        { animType: 1, animPhase: f * 3.5, windWeight: 0.4 + f * 1.1, emissive: 0.12 }
      );
    }
  }

  function buildGableRoof(cloud, cx, y0, cz, w, ridgeH, d, roofRgb, wallRgb, mood, step, ridgeFrac) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const rf = ridgeFrac != null ? ridgeFrac : 0.5;
    const xRidge = cx - hw + w * rf;
    const st = step || 0.24;
    const nzC = Math.max(2, Math.ceil(d / st));
    const dz = d / nzC;

    const spanL = Math.max(0.2, xRidge - (cx - hw));
    const spanR = Math.max(0.2, (cx + hw) - xRidge);
    const nL = Math.max(2, Math.ceil(Math.hypot(spanL, ridgeH) / st));
    const nR = Math.max(2, Math.ceil(Math.hypot(spanR, ridgeH) / st));
    const nVecL = norm3([-ridgeH, spanL, 0]);
    const nVecR = norm3([ridgeH, spanR, 0]);

    for (let iz = 0; iz < nzC; iz++) {
      const z = cz - hd + (iz + 0.5) * dz;
      for (let i = 0; i <= nL; i++) {
        const t = i / nL;
        const x = mix(cx - hw - 0.08, xRidge, t);
        const y = y0 + t * ridgeH;
        cloud.pushShaded(x, y, z, st * 0.76, 0.09, dz * 0.74, roofRgb, nVecL[0], nVecL[1], nVecL[2], 1.0, mood);
      }
      for (let i = 1; i <= nR; i++) {
        const t = i / nR;
        const x = mix(xRidge, cx + hw + 0.08, t);
        const y = y0 + (1 - t) * ridgeH;
        cloud.pushShaded(x, y, z, st * 0.76, 0.09, dz * 0.74, roofRgb, nVecR[0], nVecR[1], nVecR[2], 0.96, mood);
      }
    }

    if (wallRgb) {
      const nFill = Math.max(2, Math.ceil(ridgeH / st));
      for (let iy = 0; iy < nFill; iy++) {
        const fy = (iy + 0.5) / nFill;
        const y = y0 + fy * ridgeH;
        const xL = mix(cx - hw, xRidge, fy);
        const xR = mix(cx + hw, xRidge, fy);
        const nxG = Math.max(1, Math.ceil((xR - xL) / st));
        for (let ix = 0; ix < nxG; ix++) {
          const x = mix(xL, xR, (ix + 0.5) / nxG);
          cloud.pushShaded(x, y, cz + hd, st * 0.72, st * 0.72, 0.08, wallRgb, 0, 0, 1, 0.95, mood);
          cloud.pushShaded(x, y, cz - hd, st * 0.72, st * 0.72, 0.08, wallRgb, 0, 0, -1, 0.88, mood);
        }
      }
    }
  }

  function buildArchRoof(cloud, cx, y0, cz, w, rise, d, roofRgb, wallRgb, mood, step) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const st = step || 0.24;
    const segs = Math.max(8, Math.ceil((w + rise * 1.4) / st));
    const nzC = Math.max(2, Math.ceil(d / st));
    const dz = d / nzC;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const a = Math.PI * (1 - t);
      const x = cx + Math.cos(a) * hw;
      const y = y0 + Math.sin(a) * rise;
      const nx = Math.cos(a) * (rise / Math.max(0.2, hw));
      const ny = Math.sin(a);
      const n = norm3([nx, ny, 0]);
      for (let iz = 0; iz < nzC; iz++) {
        const z = cz - hd + (iz + 0.5) * dz;
        cloud.pushShaded(x, y, z, st * 0.72, 0.11, dz * 0.74, roofRgb, n[0], n[1], 0, 1.0, mood);
      }
    }
    if (wallRgb) {
      const nFill = Math.max(2, Math.ceil(rise / st));
      for (let iy = 0; iy < nFill; iy++) {
        const fy = (iy + 0.5) / nFill;
        const span = Math.sqrt(Math.max(0, 1 - fy * fy)) * hw;
        const nxG = Math.max(1, Math.ceil((span * 2) / st));
        for (let ix = 0; ix < nxG; ix++) {
          const x = mix(cx - span, cx + span, (ix + 0.5) / nxG);
          cloud.pushShaded(x, y0 + fy * rise, cz + hd, st * 0.72, st * 0.72, 0.08, wallRgb, 0, 0, 1, 0.94, mood);
          cloud.pushShaded(x, y0 + fy * rise, cz - hd, st * 0.72, st * 0.72, 0.08, wallRgb, 0, 0, -1, 0.88, mood);
        }
      }
    }
  }

  function buildMonopitchRoof(cloud, cx, yLeft, yRight, cz, w, d, roofRgb, wallRgb, mood, step) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const st = step || 0.24;
    const rise = yRight - yLeft;
    const nX = Math.max(3, Math.ceil(Math.hypot(w, rise) / st));
    const nZ = Math.max(2, Math.ceil(d / st));
    const dz = d / nZ;
    const n = norm3([-rise, w, 0]);
    for (let ix = 0; ix <= nX; ix++) {
      const t = ix / nX;
      const x = mix(cx - hw - 0.08, cx + hw + 0.08, t);
      const y = mix(yLeft, yRight, t);
      for (let iz = 0; iz < nZ; iz++) {
        const z = cz - hd + (iz + 0.5) * dz;
        cloud.pushShaded(x, y, z, st * 0.74, 0.09, dz * 0.74, roofRgb, n[0], n[1], 0, 1.0, mood);
      }
    }
    if (wallRgb && Math.abs(rise) > 0.1) {
      const yMin = Math.min(yLeft, yRight);
      const dyMax = Math.abs(rise);
      const nyC = Math.max(2, Math.ceil(dyMax / st));
      for (let iy = 0; iy < nyC; iy++) {
        const fy = (iy + 0.5) / nyC;
        const y = yMin + fy * dyMax;
        const xL = rise > 0 ? mix(cx - hw, cx + hw, fy) : cx - hw;
        const xR = rise > 0 ? cx + hw : mix(cx + hw, cx - hw, fy);
        const nxG = Math.max(1, Math.ceil((xR - xL) / st));
        for (let ix = 0; ix < nxG; ix++) {
          const x = mix(xL, xR, (ix + 0.5) / nxG);
          cloud.pushShaded(x, y, cz + hd, st * 0.70, st * 0.70, 0.08, wallRgb, 0, 0, 1, 0.94, mood);
          cloud.pushShaded(x, y, cz - hd, st * 0.70, st * 0.70, 0.08, wallRgb, 0, 0, -1, 0.88, mood);
        }
      }
    }
  }

  const NON_BOX_ACCENT_IDS = new Set([
    '8.3.1-01', '8.3.1-03', '8.3.1-04', '8.3.1-27', '8.3.1-29',
    '8.3.1-32', '8.3.1-33', '8.3.1-34', '8.3.1-35', '8.3.1-36',
    '8.3.1-37', '8.3.1-38', '8.3.1-39', '8.3.3-01', '8.3.3-protrude'
  ]);

  function addPressureAccents(cloud, cx, y0, cz, w, h, d, hasPos, hasNeg) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    if (hasPos) {
      const hBand = h * 0.65;
      const n = Math.max(4, Math.ceil(hBand / 0.30));
      for (let i = 0; i <= n; i++) {
        const y = y0 + (i / n) * hBand;
        cloud.pushRaw(cx - hw - 0.06, y, cz + hd * 0.7, 0.07, 0.11, 0.07, 249, 118, 106, 0.48, 0.30, 0, 0, 0);
        cloud.pushRaw(cx - hw - 0.06, y, cz - hd * 0.7, 0.07, 0.11, 0.07, 249, 118, 106, 0.40, 0.24, 0, 0, 0);
      }
    }
    if (hasNeg) {
      const n = Math.max(4, Math.ceil(w / 0.32));
      for (let i = 0; i <= n; i++) {
        const x = mix(cx - hw, cx + hw, i / n);
        cloud.pushRaw(x, y0 + h + 0.05, cz, 0.11, 0.055, 0.055, 84, 218, 206, 0.48, 0.28, 0, 0, 0);
      }
    }
  }

  function buildShapeGable(ctx, spec) {
    const { cloud, x, y, z, mood, params, step, wallCol, roofCol, winDens } = ctx;
    const alpha = clamp(Number(params.alpha != null ? params.alpha : 15), 5, 55);
    const w = spec.w || 2.55;
    const d = spec.d || 1.95;
    const wallH = spec.groundToRidge ? 0.15 : (spec.wallH || 1.38);
    const rise = clamp(Math.tan(alpha * Math.PI / 180) * (w * 0.5), 0.25, spec.groundToRidge ? 1.85 : 1.15);

    if (!spec.groundToRidge) {
      const boxOpts = { step, skipTop: true, skipLeft: Boolean(spec.openLeft), windRgb: ctx.windTint, leeRgb: ctx.leeTint };
      addBox(cloud, x, y, z, w, wallH, d, wallCol, mood, boxOpts);
      if (spec.openLeft) {
        addBox(cloud, x + 0.12, y + 0.05, z, w - 0.26, wallH - 0.12, d - 0.24, [38, 36, 46], mood, { step: step * 1.15, skipTop: true });
      }
      if (spec.semiOpen) {
        const pct = clamp(Number(params.openPct != null ? params.openPct : 30), 10, 80) / 100;
        addBox(cloud, x - w * 0.5 - 0.03, y + 0.08, z, 0.08, wallH * 0.72, d * pct, [34, 30, 42], mood, { step: 0.22 });
      }
      addBuildingWindows(cloud, x, y, z, w, wallH, d, mood, 101, winDens);
    }

    buildGableRoof(cloud, x, y + wallH, z, w, rise, d, roofCol, wallCol, mood, step, spec.ridgeFrac);

    if (spec.parapet) {
      addBox(cloud, x - w * 0.5, y + wallH, z, 0.16, 0.42, d + 0.08, wallCol, mood, { step: 0.22 });
      addBox(cloud, x + w * 0.5, y + wallH, z, 0.16, 0.42, d + 0.08, wallCol, mood, { step: 0.22 });
    }
    if (spec.hillside) {
      const bDeg = clamp(Number(params.beta != null ? params.beta : 60), 20, 80);
      const stepDrop = clamp(0.45 + (bDeg / 90) * 0.55, 0.35, 0.95);
      addBox(cloud, x + w * 0.38, y - stepDrop * 0.5, z, w * 0.55, wallH + stepDrop * 0.5, d * 0.92, [132, 134, 140], mood, { step: step * 1.05 });
    }
    if (spec.claddingZones) {
      const ridgeY = y + wallH + rise + 0.08;
      for (let i = -3; i <= 3; i++) {
        cloud.pushRaw(x, ridgeY, z + (i / 3) * d * 0.48, 0.16, 0.08, 0.16, 79, 218, 206, 0.95, 0.75, 0, 0, 0);
        cloud.pushRaw(x - w * 0.48, y + wallH + 0.06, z + (i / 3) * d * 0.48, 0.14, 0.08, 0.14, 79, 218, 206, 0.92, 0.65, 0, 0, 0);
      }
    }
    return { w, h: wallH + rise, d, topY: y + wallH + rise };
  }

  function buildShapeArch(ctx, groundSpring) {
    const { cloud, x, y, z, mood, params, step, wallCol, roofCol } = ctx;
    const fl = clamp(Number(params.fl != null ? params.fl : 0.25), 0.1, 0.55);
    const w = 2.75;
    const d = 2.05;
    const wallH = groundSpring ? 0.05 : 1.12;
    const rise = clamp(fl * w * 1.35, 0.45, 1.72);
    if (!groundSpring) {
      addBox(cloud, x, y, z, w, wallH, d, wallCol, mood, { step, skipTop: true, windRgb: ctx.windTint, leeRgb: ctx.leeTint });
      addBuildingWindows(cloud, x, y, z, w, wallH, d, mood, 204, 0.5);
    }
    buildArchRoof(cloud, x, y + wallH, z, w, rise, d, roofCol, wallCol, mood, step);
    return { w, h: wallH + rise, d, topY: y + wallH + rise };
  }

  function buildShapeMonopitch(ctx, windHigh) {
    const { cloud, x, y, z, mood, params, step, wallCol, roofCol } = ctx;
    const alpha = clamp(Number(params.alpha != null ? params.alpha : 12), 5, 45);
    const w = 2.50;
    const d = 1.90;
    const lowH = 1.18;
    const rise = clamp(Math.tan(alpha * Math.PI / 180) * w * 0.68, 0.30, 1.15);
    const yL = y + (windHigh ? lowH + rise : lowH);
    const yR = y + (windHigh ? lowH : lowH + rise);
    addBox(cloud, x, y, z, w, lowH, d, wallCol, mood, { step, skipTop: true, windRgb: ctx.windTint, leeRgb: ctx.leeTint });
    buildMonopitchRoof(cloud, x, yL, yR, z, w, d, roofCol, wallCol, mood, step);
    addBuildingWindows(cloud, x, y, z, w, lowH, d, mood, 305, 0.55);
    return { w, h: lowH + rise, d, topY: Math.max(yL, yR) };
  }

  function buildShapeMultiSpan(ctx, spans, stepped) {
    const { cloud, x, y, z, mood, params, step, wallCol, roofCol } = ctx;
    const alpha = clamp(Number(params.alpha != null ? params.alpha : 15), 5, 45);
    const h1h = clamp(Number(params.h1h != null ? params.h1h : 0.4), 0.15, 0.75);
    const totalW = spans === 3 ? 3.25 : 2.85;
    const spanW = totalW / spans;
    const d = 1.88;
    const baseH = 1.18;
    const rise = clamp(Math.tan(alpha * Math.PI / 180) * spanW * 0.6, 0.24, 0.75);
    let maxTop = y + baseH + rise;

    for (let i = 0; i < spans; i++) {
      const sx = x - totalW * 0.5 + (i + 0.5) * spanW;
      const extraH = stepped ? (i === 0 ? 0 : (i === 1 ? h1h * 0.85 : h1h * 0.35)) : 0;
      const sh = baseH + extraH;
      addBox(cloud, sx, y, z, spanW * 0.98, sh, d, wallCol, mood, { step: step * 1.05, skipTop: true });
      buildGableRoof(cloud, sx, y + sh, z, spanW, rise, d, roofCol, wallCol, mood, step * 1.05, 0.5);
      maxTop = Math.max(maxTop, y + sh + rise);
    }
    addBuildingWindows(cloud, x, y, z, totalW, baseH, d, mood, 408, 0.45);
    return { w: totalW, h: maxTop - y, d, topY: maxTop };
  }

  function buildShapeMonitor(ctx, mode) {
    const { cloud, x, y, z, mood, params, step, wallCol, roofCol } = ctx;
    const spans = mode === 'triple' ? 3 : (mode === 'twin' ? 2 : 1);
    const w = spans === 3 ? 3.25 : (spans === 2 ? 2.90 : 2.65);
    const d = 1.92;
    const wallH = 1.24;
    const rise = mode === 'flat' ? 0.16 : 0.52;
    addBox(cloud, x, y, z, w, wallH, d, wallCol, mood, { step: step * 1.05, skipTop: true, windRgb: ctx.windTint, leeRgb: ctx.leeTint });
    if (spans === 1) {
      buildGableRoof(cloud, x, y + wallH, z, w, rise, d, roofCol, wallCol, mood, step * 1.05, 0.5);
    } else {
      const sw = w / spans;
      for (let i = 0; i < spans; i++) {
        buildGableRoof(cloud, x - w * 0.5 + (i + 0.5) * sw, y + wallH, z, sw, rise * 0.85, d, roofCol, wallCol, mood, step * 1.08, 0.5);
      }
    }

    const monH = 0.56;
    const monW = spans > 1 ? w * 0.30 : w * 0.38;
    const monBase = y + wallH + rise * 0.65;
    if (mode === 'sunken') {
      addBox(cloud, x, y + wallH + 0.18, z, w * 0.46, 0.24, d * 0.78, [74, 152, 168], mood, { step: 0.24 });
      addBox(cloud, x - w * 0.34, y + wallH + 0.18, z, w * 0.24, 0.36, d * 0.92, roofCol, mood, { step: 0.24 });
      addBox(cloud, x + w * 0.34, y + wallH + 0.18, z, w * 0.24, 0.36, d * 0.92, roofCol, mood, { step: 0.24 });
      return { w, h: wallH + 0.56, d, topY: y + wallH + 0.56 };
    }

    const monCount = spans > 1 ? 2 : 1;
    const ahGap = clamp(Number(params.ah != null ? params.ah : 4), 1, 8) * 0.11;
    for (let m = 0; m < monCount; m++) {
      const mx = monCount === 1 ? x : x + (m === 0 ? -(0.52 + ahGap * 0.35) : (0.52 + ahGap * 0.35));
      addBox(cloud, mx, monBase, z, monW, monH, d * 0.82, [190, 206, 218], mood, { step: 0.24, topRgb: roofCol });
      addBuildingWindows(cloud, mx, monBase, z, monW, monH, d * 0.82, mood, 512 + m * 17, 0.85);
      if (mode === 'windshield') {
        addBox(cloud, mx - monW * 0.5 - 0.18, monBase - 0.04, z, 0.09, monH + 0.18, d * 0.86, [120, 134, 148], mood, { step: 0.22 });
        addBox(cloud, mx + monW * 0.5 + 0.18, monBase - 0.04, z, 0.09, monH + 0.18, d * 0.86, [120, 134, 148], mood, { step: 0.22 });
      }
    }
    addBuildingWindows(cloud, x, y, z, w, wallH, d, mood, 507, 0.45);
    return { w, h: monBase + monH - y, d, topY: monBase + monH };
  }

  function buildShapeSawtooth(ctx) {
    const { cloud, x, y, z, mood, params, step, wallCol, roofCol } = ctx;
    const alpha = clamp(Number(params.alpha != null ? params.alpha : 20), 10, 45);
    const w = 3.10;
    const d = 1.92;
    const wallH = 1.15;
    const bays = 3;
    const bw = w / bays;
    const rise = clamp(Math.tan(alpha * Math.PI / 180) * bw * 1.15, 0.34, 0.86);
    addBox(cloud, x, y, z, w, wallH, d, wallCol, mood, { step: step * 1.05, skipTop: true });
    for (let i = 0; i < bays; i++) {
      const bx = x - w * 0.5 + (i + 0.5) * bw;
      buildMonopitchRoof(cloud, bx, y + wallH, y + wallH + rise, z, bw, d, roofCol, wallCol, mood, step * 1.05);
      addBox(cloud, bx + bw * 0.47, y + wallH + 0.05, z, 0.08, rise - 0.08, d * 0.90, [132, 208, 224], mood, { step: 0.24 });
    }
    addBuildingWindows(cloud, x, y, z, w, wallH, d, mood, 622, 0.5);
    return { w, h: wallH + rise, d, topY: y + wallH + rise };
  }

  function buildShapeCanopy(ctx, kind) {
    const { cloud, x, y, z, mood, params, step, wallCol, roofCol } = ctx;
    const alpha = clamp(Number(params.alpha != null ? params.alpha : 15), 5, 40);
    const d = 1.85;
    const colRgb = [126, 134, 146];
    if (kind === 'side1' || kind === 'side2') {
      const res = buildShapeGable(ctx, { w: 2.20, d, wallH: 1.38 });
      const cw = 0.85;
      buildMonopitchRoof(cloud, x - 1.10 - cw * 0.5, y + 0.92, y + 1.14, z, cw, d * 0.92, [194, 126, 98], null, mood, 0.22);
      addStrut(cloud, x - 1.10 - cw * 0.85, y, z + d * 0.35, x - 1.10 - cw * 0.85, y + 0.94, z + d * 0.35, 0.06, colRgb, mood);
      addStrut(cloud, x - 1.10 - cw * 0.85, y, z - d * 0.35, x - 1.10 - cw * 0.85, y + 0.94, z - d * 0.35, 0.06, colRgb, mood);
      if (kind === 'side2') {
        buildMonopitchRoof(cloud, x + 1.10 + cw * 0.5, y + 1.14, y + 0.92, z, cw, d * 0.92, [194, 126, 98], null, mood, 0.22);
        addStrut(cloud, x + 1.10 + cw * 0.85, y, z + d * 0.35, x + 1.10 + cw * 0.85, y + 0.94, z + d * 0.35, 0.06, colRgb, mood);
        addStrut(cloud, x + 1.10 + cw * 0.85, y, z - d * 0.35, x + 1.10 + cw * 0.85, y + 0.94, z - d * 0.35, 0.06, colRgb, mood);
      }
      return { w: kind === 'side2' ? 3.8 : 3.0, h: res.h, d, topY: res.topY };
    }

    if (kind === 'protrude') {
      const w = 1.95;
      const h = 2.35;
      addBox(cloud, x + 0.25, y, z, w, h, d, wallCol, mood, { step, windRgb: ctx.windTint, leeRgb: ctx.leeTint });
      addBuildingWindows(cloud, x + 0.25, y, z, w, h, d, mood, 833, 0.62);
      addBox(cloud, x - 1.15, y + 1.18, z, 1.15, 0.14, d * 0.96, [88, 212, 200], mood, { step: 0.20 });
      addStrut(cloud, x - 0.72, y + 1.68, z + d * 0.34, x - 1.55, y + 1.30, z + d * 0.34, 0.05, colRgb, mood);
      addStrut(cloud, x - 0.72, y + 1.68, z - d * 0.34, x - 1.55, y + 1.30, z - d * 0.34, 0.05, colRgb, mood);
      return { w: 2.95, h, d, topY: y + h };
    }

    const w = 2.60;
    const postH = 1.35;
    const rise = clamp(Math.tan(alpha * Math.PI / 180) * w * 0.45, 0.22, 0.82);
    const cols = [[-w * 0.32, -d * 0.34], [-w * 0.32, d * 0.34], [w * 0.32, -d * 0.34], [w * 0.32, d * 0.34]];
    for (let i = 0; i < cols.length; i++) {
      addStrut(cloud, x + cols[i][0], y, z + cols[i][1], x + cols[i][0], y + postH, z + cols[i][1], 0.075, colRgb, mood);
    }
    if (kind === 'shed') {
      buildMonopitchRoof(cloud, x, y + postH, y + postH + rise, z, w, d, roofCol, null, mood, 0.22);
    } else {
      buildGableRoof(cloud, x, y + postH, z, w, rise, d, roofCol, null, mood, 0.22, 0.5);
    }
    return { w, h: postH + rise, d, topY: y + postH + rise };
  }

  function buildShapeTower(ctx, kind) {
    const { cloud, x, y, z, mood, params, step, wallCol, roofCol, site } = ctx;
    const H_bldg = clamp(Number(site && site.H_bldg) || 40, 8, 450);
    const towerH = clamp(2.1 + Math.log10(H_bldg / 10 + 1) * 2.15, 2.2, 4.9);

    if (kind === 'plan') {
      const v = String(params.variant || 'rect');
      const w = 1.68;
      const d = 1.55;
      if (v === 'oct') {
        addCylinder(cloud, x, y, z, 0.92, 0.90, towerH, wallCol, mood, { step: 0.26, topRgb: roofCol });
      } else if (v === 'cross') {
        addBox(cloud, x, y, z, w * 1.25, towerH, d * 0.46, wallCol, mood, { step: 0.26, topRgb: roofCol });
        addBox(cloud, x, y, z, w * 0.48, towerH, d * 1.25, wallCol, mood, { step: 0.26, topRgb: roofCol });
      } else if (v === 'l') {
        addBox(cloud, x - 0.30, y, z, w * 0.55, towerH, d * 1.05, wallCol, mood, { step: 0.26, topRgb: roofCol });
        addBox(cloud, x + 0.16, y, z + 0.36, w * 0.85, towerH, d * 0.50, wallCol, mood, { step: 0.26, topRgb: roofCol });
      } else if (v === 'u') {
        addBox(cloud, x - 0.52, y, z, 0.55, towerH, d, wallCol, mood, { step: 0.26, topRgb: roofCol });
        addBox(cloud, x + 0.52, y, z, 0.55, towerH, d, wallCol, mood, { step: 0.26, topRgb: roofCol });
        addBox(cloud, x, y, z - 0.45, w, towerH, 0.55, wallCol, mood, { step: 0.26, topRgb: roofCol });
      } else if (v === 'y') {
        for (let k = 0; k < 3; k++) {
          const ang = k * (Math.PI * 2 / 3);
          const wx = x + Math.cos(ang) * 0.55;
          const wz = z + Math.sin(ang) * 0.55;
          addBox(cloud, wx, y, wz, 0.72, towerH, 0.72, wallCol, mood, { step: 0.26, topRgb: roofCol });
        }
        addCylinder(cloud, x, y, z, 0.50, 0.50, towerH + 0.16, roofCol, mood, { step: 0.26 });
      } else if (v === 'chamfer') {
        addBox(cloud, x, y, z, w * 0.92, towerH, d * 0.92, wallCol, mood, { step: 0.26, topRgb: roofCol });
        addCylinder(cloud, x, y, z, 0.96, 0.96, towerH * 0.96, wallCol, mood, { step: 0.30, openTop: true });
      } else {
        addBox(cloud, x, y, z, w, towerH, d, wallCol, mood, { step: 0.26, topRgb: roofCol, windRgb: ctx.windTint, leeRgb: ctx.leeTint });
      }
      addBuildingWindows(cloud, x, y, z, w * 0.95, towerH, d * 0.95, mood, 730, 0.65);
      return { w: w * 1.1, h: towerH, d: d * 1.1, topY: y + towerH };
    }

    const db = clamp(Number(params.db != null ? params.db : 1.2), 0.3, 4.0);
    const w = clamp(1.35 * Math.sqrt(db), 0.95, 2.25);
    const d = clamp(1.35 / Math.sqrt(db), 0.95, 2.05);
    addBox(cloud, x, y, z, w, towerH, d, wallCol, mood, { step: 0.26, topRgb: roofCol, windRgb: ctx.windTint, leeRgb: ctx.leeTint });
    addBox(cloud, x, y + towerH, z, w * 0.64, 0.34, d * 0.64, roofCol, mood, { step: 0.24 });
    addStrut(cloud, x, y + towerH + 0.34, z, x, y + towerH + 0.96, z, 0.055, [190, 198, 212], mood);
    cloud.pushRaw(x, y + towerH + 0.98, z, 0.14, 0.14, 0.14, 255, 110, 98, 0.98, 1.4, 5, 1.2, 0);
    addBuildingWindows(cloud, x, y, z, w, towerH, d, mood, 731, 0.68);
    return { w, h: towerH + 0.98, d, topY: y + towerH + 0.98 };
  }

  function buildShapeStructure(ctx, kind) {
    const { cloud, x, y, z, mood, params } = ctx;
    const steel = [144, 158, 174];
    const steelDark = [98, 112, 128];

    if (kind === 'member') {
      const h = 2.65;
      addBox(cloud, x - 0.55, y, z, 0.24, h, 0.72, steel, mood, { step: 0.20 });
      addBox(cloud, x + 0.55, y, z, 0.24, h, 0.72, steel, mood, { step: 0.20 });
      addBox(cloud, x, y, z, 1.15, h, 0.22, steelDark, mood, { step: 0.20 });
      return { w: 1.5, h, d: 0.9, topY: y + h };
    }

    if (kind === 'truss') {
      const nFrames = clamp(Math.round(Number(params.n != null ? params.n : 2)), 1, 3);
      const w = 2.75;
      const h = 2.15;
      for (let f = 0; f < nFrames; f++) {
        const fz = nFrames === 1 ? z : z + mix(-0.75, 0.75, f / (nFrames - 1));
        addStrut(cloud, x - w * 0.5, y, fz, x - w * 0.5, y + h, fz, 0.08, steel, mood);
        addStrut(cloud, x + w * 0.5, y, fz, x + w * 0.5, y + h, fz, 0.08, steel, mood);
        addStrut(cloud, x - w * 0.5, y + h, fz, x + w * 0.5, y + h, fz, 0.08, steel, mood);
        addStrut(cloud, x - w * 0.5, y + h * 0.62, fz, x + w * 0.5, y + h * 0.62, fz, 0.07, steelDark, mood);
        for (let b = 0; b < 4; b++) {
          const x0 = mix(x - w * 0.5, x + w * 0.5, b / 4);
          const x1 = mix(x - w * 0.5, x + w * 0.5, (b + 1) / 4);
          addStrut(cloud, x0, y + h * 0.62, fz, x1, y + h, fz, 0.055, [224, 174, 118], mood);
          addStrut(cloud, x1, y + h * 0.62, fz, x0, y + h, fz, 0.055, steelDark, mood);
        }
      }
      if (nFrames > 1) {
        addStrut(cloud, x - w * 0.5, y + h, z - 0.75, x - w * 0.5, y + h, z + 0.75, 0.06, steel, mood);
        addStrut(cloud, x + w * 0.5, y + h, z - 0.75, x + w * 0.5, y + h, z + 0.75, 0.06, steel, mood);
      }
      return { w, h, d: 1.7, topY: y + h };
    }

    if (kind === 'wall') {
      const h = 2.05;
      const d = 2.55;
      addBox(cloud, x, y, z, 0.34, h, d, [168, 160, 152], mood, { step: 0.22, windRgb: ctx.windTint, leeRgb: ctx.leeTint });
      addBox(cloud, x, y, z - d * 0.44, 0.64, h * 0.55, 0.32, [132, 128, 126], mood, { step: 0.22 });
      addBox(cloud, x, y, z + d * 0.44, 0.64, h * 0.55, 0.32, [132, 128, 126], mood, { step: 0.22 });
      return { w: 0.9, h, d, topY: y + h };
    }

    if (kind === 'lattice') {
      const h = 4.35;
      const isTri = params.shape === 'tri';
      const nLegs = isTri ? 3 : 4;
      const rBot = 0.92;
      const rTop = 0.24;
      const tiers = 5;
      const legPos = (k, f) => {
        const a = (k / nLegs) * Math.PI * 2 + Math.PI * 0.25;
        const r = mix(rBot, rTop, f);
        return [x + Math.cos(a) * r, y + f * h, z + Math.sin(a) * r];
      };
      for (let k = 0; k < nLegs; k++) {
        const p0 = legPos(k, 0);
        const p1 = legPos(k, 1);
        addStrut(cloud, p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], 0.075, steel, mood);
      }
      for (let t = 0; t < tiers; t++) {
        const f0 = t / tiers;
        const f1 = (t + 1) / tiers;
        for (let k = 0; k < nLegs; k++) {
          const nk = (k + 1) % nLegs;
          const a0 = legPos(k, f0), b0 = legPos(nk, f0);
          const a1 = legPos(k, f1), b1 = legPos(nk, f1);
          addStrut(cloud, a1[0], a1[1], a1[2], b1[0], b1[1], b1[2], 0.05, steelDark, mood);
          addStrut(cloud, a0[0], a0[1], a0[2], b1[0], b1[1], b1[2], 0.048, t % 2 ? [232, 118, 98] : steel, mood);
          addStrut(cloud, b0[0], b0[1], b0[2], a1[0], a1[1], a1[2], 0.048, steelDark, mood);
        }
      }
      addStrut(cloud, x, y + h, z, x, y + h + 0.65, z, 0.05, steel, mood);
      cloud.pushRaw(x, y + h + 0.68, z, 0.16, 0.16, 0.16, 255, 92, 86, 0.98, 1.5, 5, 0.7, 0);
      return { w: rBot * 2, h: h + 0.7, d: rBot * 2, topY: y + h + 0.7 };
    }

    if (kind === 'dome') {
      const fl = clamp(Number(params.fl != null ? params.fl : 0.3), 0.15, 0.65);
      const R = 1.48;
      const drumH = 0.78;
      const domeH = clamp(fl * R * 2.4, 0.75, 1.85);
      addCylinder(cloud, x, y, z, R, R, drumH, [168, 164, 162], mood, { step: 0.25, openTop: true });
      const rings = 8;
      for (let r = 0; r <= rings; r++) {
        const phi = (r / rings) * (Math.PI * 0.5);
        const rr = Math.cos(phi) * R;
        const yy = y + drumH + Math.sin(phi) * domeH;
        const segs = Math.max(1, Math.ceil((2 * Math.PI * rr) / 0.24));
        for (let k = 0; k < segs; k++) {
          const th = (k / segs) * Math.PI * 2;
          const rib = k % 4 === 0;
          const col = rib ? [196, 206, 214] : [132, 164, 174];
          cloud.pushShaded(
            x + Math.cos(th) * rr, yy, z + Math.sin(th) * rr,
            0.18, 0.12, 0.18, col,
            Math.cos(th) * Math.cos(phi), Math.sin(phi), Math.sin(th) * Math.cos(phi),
            0.96, mood
          );
        }
      }
      return { w: R * 2, h: drumH + domeH, d: R * 2, topY: y + drumH + domeH };
    }

    if (kind === 'chimney') {
      const hd = clamp(Number(params.hd != null ? params.hd : 15), 5, 30);
      const h = clamp(2.8 + (hd / 30) * 1.9, 2.9, 4.7);
      const rBot = 0.62;
      const rTop = 0.34;
      addCylinder(cloud, x, y, z, rBot, rTop, h, [176, 172, 168], mood, {
        step: 0.22,
        openTop: true,
        stripeFn: (t) => (t > 0.74 && t < 0.84) || (t > 0.90) ? [224, 90, 78] : [182, 178, 174]
      });
      addSmokePlume(cloud, x, y + h + 0.15, z, 2.2, 18, 737);
      return { w: 1.4, h, d: 1.4, topY: y + h };
    }

    if (kind === 'pipes') {
      const layout = String(params.layout || 'vertical');
      const sd = clamp(Number(params.sd != null ? params.sd : 1.5), 1.0, 3.0);
      const h = 1.95;
      const len = 2.65;
      addStrut(cloud, x - 0.55, y, z - 0.95, x - 0.55, y + h, z - 0.95, 0.08, steelDark, mood);
      addStrut(cloud, x + 0.55, y, z - 0.95, x + 0.55, y + h, z - 0.95, 0.08, steelDark, mood);
      addStrut(cloud, x - 0.55, y, z + 0.95, x - 0.55, y + h, z + 0.95, 0.08, steelDark, mood);
      addStrut(cloud, x + 0.55, y, z + 0.95, x + 0.55, y + h, z + 0.95, 0.08, steelDark, mood);
      addStrut(cloud, x - 0.65, y + h - 0.35, z - 0.95, x + 0.65, y + h - 0.35, z - 0.95, 0.07, steel, mood);
      addStrut(cloud, x - 0.65, y + h - 0.35, z + 0.95, x + 0.65, y + h - 0.35, z + 0.95, 0.07, steel, mood);
      const pipeCols = [[218, 164, 96], [116, 178, 192], [188, 194, 202]];
      const offsets = layout === 'tandem'
        ? [[-0.36 * sd * 0.55, 0], [0.36 * sd * 0.55, 0]]
        : layout === 'multi'
          ? [[-0.42, 0], [0, 0.36], [0.42, 0]]
          : [[0, -0.32], [0, 0.06], [0, 0.44]];
      for (let p = 0; p < offsets.length; p++) {
        const px = x + offsets[p][0];
        const py = y + h - 0.16 + offsets[p][1];
        addStrut(cloud, px, py, z - len * 0.5, px, py, z + len * 0.5, 0.15, pipeCols[p % pipeCols.length], mood);
      }
      return { w: 1.6, h: h + 0.45, d: len, topY: y + h + 0.45 };
    }

    const alpha = clamp(Number(params.alpha != null ? params.alpha : 45), 25, 70);
    const h = 4.65;
    const anchorR = clamp(h / Math.tan(alpha * Math.PI / 180) * 0.48, 1.35, 3.0);
    addCylinder(cloud, x, y, z, 0.18, 0.14, h, [224, 96, 84], mood, {
      step: 0.20,
      stripeFn: (t, ir) => ir % 3 === 0 ? [242, 238, 232] : [224, 92, 82]
    });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.4;
      const ax = x + Math.cos(a) * anchorR;
      const az = z + Math.sin(a) * anchorR;
      addStrut(cloud, x, y + h * 0.86, z, ax, y, az, 0.036, [186, 198, 210], mood);
      addStrut(cloud, x, y + h * 0.50, z, mix(x, ax, 0.72), y, mix(z, az, 0.72), 0.032, [160, 174, 188], mood);
    }
    cloud.pushRaw(x, y + h + 0.10, z, 0.16, 0.16, 0.16, 255, 92, 86, 0.98, 1.5, 5, 0.3, 0);
    return { w: anchorR * 1.5, h: h + 0.15, d: anchorR * 1.5, topY: y + h + 0.15 };
  }

  function buildShapeCladdingFacade(ctx) {
    const { cloud, x, y, z, mood, step, wallCol, roofCol } = ctx;
    const w = 2.35;
    const h = 2.65;
    const d = 1.95;
    addBox(cloud, x, y, z, w, h, d, wallCol, mood, { step, topRgb: roofCol, windRgb: [232, 134, 122], leeRgb: [132, 182, 192] });
    addBuildingWindows(cloud, x, y, z, w, h, d, mood, 831, 0.65);
    const nStrip = Math.ceil(h / 0.24);
    for (let i = 0; i <= nStrip; i++) {
      const yy = y + (i / nStrip) * h;
      cloud.pushRaw(x - w * 0.5 - 0.04, yy, z + d * 0.5 + 0.04, 0.12, 0.14, 0.12, 79, 218, 206, 0.96, 0.85, 0, 0, 0);
      cloud.pushRaw(x - w * 0.5 - 0.04, yy, z - d * 0.5 - 0.04, 0.12, 0.14, 0.12, 79, 218, 206, 0.90, 0.75, 0, 0, 0);
      cloud.pushRaw(x + w * 0.5 + 0.04, yy, z + d * 0.5 + 0.04, 0.10, 0.14, 0.10, 79, 218, 206, 0.82, 0.55, 0, 0, 0);
    }
    return { w, h, d, topY: y + h };
  }

  const SHAPE_BUILDERS = {
    '8.3.1-01': (c) => buildShapeGable(c, { groundToRidge: true, w: 2.65 }),
    '8.3.1-02': (c) => buildShapeGable(c, {}),
    '8.3.1-03': (c) => buildShapeArch(c, true),
    '8.3.1-04': (c) => buildShapeArch(c, false),
    '8.3.1-05': (c) => buildShapeMonopitch(c, false),
    '8.3.1-06': (c) => buildShapeMultiSpan(c, 2, true),
    '8.3.1-07': (c) => buildShapeMonitor(c, 'gable'),
    '8.3.1-08': (c) => buildShapeMultiSpan(c, 2, false),
    '8.3.1-09': (c) => buildShapeMultiSpan(c, 2, true),
    '8.3.1-10': (c) => buildShapeMultiSpan(c, 3, true),
    '8.3.1-11': (c) => buildShapeMonitor(c, 'flat'),
    '8.3.1-12': (c) => buildShapeMonitor(c, 'gable'),
    '8.3.1-13': (c) => buildShapeMonitor(c, 'twin'),
    '8.3.1-14': (c) => buildShapeMonitor(c, 'twin'),
    '8.3.1-15': (c) => buildShapeGable(c, { parapet: true }),
    '8.3.1-16': (c) => buildShapeCanopy(c, 'side1'),
    '8.3.1-17': (c) => buildShapeCanopy(c, 'side2'),
    '8.3.1-18': (c) => buildShapeMonitor(c, 'sunken'),
    '8.3.1-19': (c) => buildShapeMonitor(c, 'sunken'),
    '8.3.1-20': (c) => buildShapeMonitor(c, 'windshield'),
    '8.3.1-21': (c) => buildShapeMonitor(c, 'windshield'),
    '8.3.1-22': (c) => buildShapeSawtooth(c),
    '8.3.1-23': (c) => buildShapeMonitor(c, 'triple'),
    '8.3.1-24': (c) => buildShapeGable(c, { hillside: true }),
    '8.3.1-25': (c) => buildShapeGable(c, { hillside: true, ridgeFrac: 0.36 }),
    '8.3.1-26': (c) => buildShapeGable(c, { openLeft: true }),
    '8.3.1-27': (c) => buildShapeCanopy(c, 'shed'),
    '8.3.1-28': (c) => buildShapeGable(c, { semiOpen: true }),
    '8.3.1-29': (c) => buildShapeCanopy(c, 'shelter'),
    '8.3.1-30': (c) => buildShapeTower(c, 'plan'),
    '8.3.1-31': (c) => buildShapeTower(c, 'highrise'),
    '8.3.1-32': (c) => buildShapeStructure(c, 'member'),
    '8.3.1-33': (c) => buildShapeStructure(c, 'truss'),
    '8.3.1-34': (c) => buildShapeStructure(c, 'wall'),
    '8.3.1-35': (c) => buildShapeStructure(c, 'lattice'),
    '8.3.1-36': (c) => buildShapeStructure(c, 'dome'),
    '8.3.1-37': (c) => buildShapeStructure(c, 'chimney'),
    '8.3.1-38': (c) => buildShapeStructure(c, 'pipes'),
    '8.3.1-39': (c) => buildShapeStructure(c, 'mast'),
    '8.3.3-01': (c) => buildShapeCladdingFacade(c),
    '8.3.3-02': (c) => buildShapeGable(c, { claddingZones: true }),
    '8.3.3-03': (c) => buildShapeMonopitch(c, true),
    '8.3.3-protrude': (c) => buildShapeCanopy(c, 'protrude')
  };

  function buildCutawaySides(cloud, tm, mood, step, topTintFn, strataPalette) {
    const nX = Math.ceil((HALF_X * 2) / step);
    const nZ = Math.ceil((HALF_Z * 2) / step);
    const dx = (HALF_X * 2) / nX;
    const dz = (HALF_Z * 2) / nZ;

    function emitColumn(x, z, nx, nz, wSpan) {
      const hTop = tm.heightAt(x, z);
      const colH = Math.max(0.4, hTop - SLAB_BOT);
      const nY = Math.max(3, Math.ceil(colH / (step * 0.95)));
      const dy = colH / nY;
      for (let iy = 0; iy < nY; iy++) {
        const y = SLAB_BOT + (iy + 0.5) * dy;
        const f = (iy + 0.5) / nY;
        let rgb;
        if (f > 0.87 && topTintFn) {
          rgb = topTintFn(x, z, hTop);
        } else {
          const band = Math.floor((y + Math.sin(x * 0.5 + z * 0.6) * 0.25) * 1.65);
          const idx = ((band % strataPalette.length) + strataPalette.length) % strataPalette.length;
          rgb = strataPalette[idx];
        }
        const ao = 0.52 + 0.46 * f;
        cloud.pushShaded(
          x, y, z,
          nx !== 0 ? 0.11 : wSpan * 0.72,
          dy * 0.74,
          nz !== 0 ? 0.11 : wSpan * 0.72,
          rgb, nx, 0.08, nz, ao, mood, { noise: 0.16 }
        );
      }
    }

    for (let ix = 0; ix < nX; ix++) {
      const x = -HALF_X + (ix + 0.5) * dx;
      emitColumn(x, HALF_Z, 0, 1, dx);
      emitColumn(x, -HALF_Z, 0, -1, dx);
    }
    for (let iz = 0; iz < nZ; iz++) {
      const z = -HALF_Z + (iz + 0.5) * dz;
      emitColumn(-HALF_X, z, -1, 0, dz);
      emitColumn(HALF_X, z, 1, 0, dz);
    }
  }

  function buildCoastalWorld(cloud, tm, mood, density, heroX) {
    const step = density < 0.8 ? 0.36 : 0.25;
    const isOffshore = tm.type === 'offshore';
    const wallEndX = isOffshore ? tm.coastX : 1.2;
    const lhX = isOffshore ? -6.3 : -5.6;
    const lhZ = -3.1;
    const lhY = tm.heightAt(lhX, lhZ);
    cloud.addLight(lhX, lhY + 2.96, lhZ, 255, 186, 94, 1.55, 3.8);
    if (!isOffshore) {
      cloud.addLight(0.82, 1.18, 3.6, 255, 166, 74, 1.1, 2.5);
    }
    const strata = [[78, 86, 94], [64, 72, 82], [92, 96, 100], [52, 60, 70]];

    const nX = Math.ceil((HALF_X * 2) / step);
    const nZ = Math.ceil((HALF_Z * 2) / step);
    const dx = (HALF_X * 2) / nX;
    const dz = (HALF_Z * 2) / nZ;

    for (let ix = 0; ix < nX; ix++) {
      const x = -HALF_X + (ix + 0.5) * dx;
      for (let iz = 0; iz < nZ; iz++) {
        const z = -HALF_Z + (iz + 0.5) * dz;
        const h = tm.heightAt(x, z);
        if (h > -0.18) {
          const isSeawall = x < wallEndX + 0.45;
          const isMoss = hash3(x * 1.4, 0, z * 1.4) > 0.62;
          const col = isSeawall
            ? (isMoss ? [116, 134, 108] : [144, 146, 148])
            : (h > 0.16 ? [102, 134, 86] : [188, 174, 136]);
          const n = terrainNormal(tm, x, z);
          cloud.pushShaded(x, h, z, dx * 0.78, 0.11, dz * 0.78, col, n[0], n[1], n[2], 0.96, mood);
        } else {
          const depthT = clamp((x - wallEndX) / (HALF_X - wallEndX), 0, 1);
          const deepCol = lerp3([26, 92, 104], [18, 62, 84], depthT);
          cloud.pushShaded(x, -0.78, z, dx * 0.84, 0.12, dz * 0.84, deepCol, 0, 1, 0, 0.82, mood, { alpha: 0.92, noise: 0.08 });

          const surfCol = lerp3([54, 152, 156], [36, 118, 138], depthT);
          const nearEdge = Math.abs(x - wallEndX) < 0.78 || (isOffshore && Math.abs(Math.hypot(x - tm.islandX, z * 1.15) - tm.islandR) < 0.52);
          const glitter = hash3(x * 2.1, 1.7, z * 2.3) > 0.84;
          const wCol = nearEdge ? [208, 236, 232] : (glitter ? lerp3(surfCol, mood.keyCol, 0.55) : surfCol);
          cloud.pushShaded(
            x, -0.32, z, dx * 0.86, 0.08, dz * 0.86,
            wCol, 0, 1, 0, 1.0, mood,
            { alpha: nearEdge ? 0.88 : 0.74, animType: 2, animPhase: x * 0.7 + z * 0.9, windWeight: nearEdge ? 0.5 : 1.0, emissive: glitter ? 0.25 : 0 }
          );
        }
      }
    }

    buildCutawaySides(cloud, tm, mood, step * 1.05, (x, z, h) => h > -0.18 ? [128, 134, 122] : [32, 92, 108], strata);

    addCylinder(cloud, lhX, lhY, lhZ, 0.56, 0.34, 2.75, [238, 234, 226], mood, {
      step: 0.24,
      stripeFn: (t) => (t > 0.18 && t < 0.38) || (t > 0.58 && t < 0.78) ? [220, 74, 68] : [242, 238, 230]
    });
    addCylinder(cloud, lhX, lhY + 2.75, lhZ, 0.44, 0.44, 0.16, [58, 66, 78], mood, { step: 0.20 });
    addCylinder(cloud, lhX, lhY + 2.91, lhZ, 0.32, 0.04, 0.48, [188, 66, 62], mood, { step: 0.20 });
    addLantern(cloud, lhX, lhY + 2.96, lhZ, mood, 1.45);

    addPineTree(cloud, lhX - 1.1, tm.heightAt(lhX - 1.1, lhZ + 1.4), lhZ + 1.4, 1.5, mood, density, 14);
    addFoliageCluster(cloud, lhX + 1.1, lhY + 0.28, lhZ + 1.8, 0.65, 0.36, 0.65, Math.round(28 * density), [[74, 108, 62], [96, 126, 72], [58, 86, 52]], mood, 0.45, 29);

    if (isOffshore) {
      addFoliageCluster(cloud, tm.islandX - 1.1, tm.heightAt(tm.islandX - 1.1, 0.9) + 0.18, 0.9, 0.48, 0.28, 0.48, Math.round(22 * density), [[86, 118, 68], [116, 134, 78]], mood, 0.5, 44);
    } else {
      for (let b = -3.8; b <= 3.8; b += 1.9) {
        if (Math.abs(b) < 1.2 && Math.abs(heroX - 0.8) < 1.8) continue;
        addCylinder(cloud, 0.85, 0.42, b, 0.11, 0.11, 0.32, [68, 72, 82], mood, { step: 0.16 });
      }
      addLantern(cloud, 0.82, 1.18, 3.6, mood, 0.85);
      addStrut(cloud, 0.82, 0.42, 3.6, 0.82, 1.15, 3.6, 0.055, [62, 68, 78], mood);
    }
  }

  function buildUrbanWorld(cloud, tm, mood, density) {
    const step = density < 0.8 ? 0.38 : 0.26;
    const strata = [[68, 72, 78], [54, 58, 66], [80, 84, 88], [46, 50, 58]];
    const nX = Math.ceil((HALF_X * 2) / step);
    const nZ = Math.ceil((HALF_Z * 2) / step);
    const dx = (HALF_X * 2) / nX;
    const dz = (HALF_Z * 2) / nZ;

    for (let ix = 0; ix < nX; ix++) {
      const x = -HALF_X + (ix + 0.5) * dx;
      for (let iz = 0; iz < nZ; iz++) {
        const z = -HALF_Z + (iz + 0.5) * dz;
        const isRoad = Math.abs(z - 2.3) < 1.35 || Math.abs(x + 2.4) < 1.15;
        const col = isRoad ? [72, 78, 86] : [116, 118, 116];
        cloud.pushShaded(x, 0, z, dx * 0.78, 0.09, dz * 0.78, col, 0, 1, 0, 0.94, mood, { noise: 0.12 });
      }
    }
    buildCutawaySides(cloud, tm, mood, step * 1.05, () => [96, 100, 104], strata);

    const blocks = [
      { x: -5.3, z: -2.8, w: 3.1, h: 4.1, d: 2.7, col: [142, 150, 158], vines: true, lantern: true, smoke: true },
      { x: -5.4, z: 1.9, w: 2.7, h: 3.0, d: 2.3, col: [134, 140, 148], vines: true, lantern: false, smoke: false },
      { x: 5.1, z: -2.7, w: 3.0, h: 4.4, d: 2.6, col: [148, 152, 158], vines: true, lantern: true, smoke: true },
      { x: 0.2, z: -4.2, w: 3.3, h: 3.6, d: 2.1, col: [136, 142, 150], vines: false, lantern: false, smoke: false }
    ];

    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (b.lantern) {
        addLantern(cloud, b.x + (b.x < 0 ? b.w * 0.44 : -b.w * 0.44), 2.35, b.z + b.d * 0.5 + 0.34, mood, 1.15);
      }
    }
    addLantern(cloud, 2.3, 1.45, 2.6, mood, 1.05);
    addStrut(cloud, 2.3, 0, 2.6, 2.3, 1.40, 2.6, 0.05, [62, 68, 76], mood);

    const bStep = density < 0.8 ? 0.32 : 0.23;
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      addBox(cloud, b.x, 0, b.z, b.w, b.h, b.d, b.col, mood, { step: bStep, topRgb: [108, 114, 120] });
      addBox(cloud, b.x, b.h, b.z, b.w + 0.14, 0.16, b.d + 0.14, [154, 152, 146], mood, { step: bStep });
      addBox(cloud, b.x - b.w * 0.22, b.h + 0.16, b.z - b.d * 0.15, 0.56, 0.42, 0.48, [166, 170, 174], mood, { step: 0.22 });
      addBuildingWindows(cloud, b.x, 0, b.z, b.w, b.h, b.d, mood, 910 + i * 31, 0.62);

      for (let fl = 1; fl <= 2; fl++) {
        const by = fl * 1.35;
        if (by > b.h - 0.5) continue;
        const bz = b.z + b.d * 0.5 + 0.24;
        addBox(cloud, b.x, by, bz, b.w * 0.76, 0.14, 0.44, [182, 174, 162], mood, { step: 0.24 });
        addStrut(cloud, b.x - b.w * 0.36, by + 0.38, bz + 0.18, b.x + b.w * 0.36, by + 0.38, bz + 0.18, 0.04, [52, 58, 66], mood);
        const potX = b.x + (fl === 1 ? -0.45 : 0.38);
        addFoliageCluster(cloud, potX, by + 0.34, bz + 0.05, 0.38, 0.24, 0.24, Math.round(14 * density), [[92, 134, 68], [238, 186, 198], [72, 108, 58]], mood, 0.35, 300 + i * 19 + fl);
      }

      if (b.vines) {
        addHangingVines(cloud, b.x - b.w * 0.26, b.h - 0.1, b.z + b.d * 0.5 + 0.18, b.h * 0.72, 4, mood, 420 + i * 23);
      }
      if (b.smoke) {
        addSmokePlume(cloud, b.x + 0.25, 1.65, b.z + b.d * 0.5 + 0.35, 2.6, 14, 610 + i * 17);
      }
    }

    addSakuraTree(cloud, 4.9, 0, 2.8, 2.85, mood, density, 801);
    addFoliageCluster(cloud, -2.5, 0.32, 4.1, 0.85, 0.42, 0.65, Math.round(28 * density), [[76, 114, 60], [102, 136, 72], [58, 88, 48]], mood, 0.4, 845);
  }

  function buildCbdWorld(cloud, tm, mood, density) {
    const step = density < 0.8 ? 0.38 : 0.26;
    const strata = [[52, 54, 64], [38, 40, 50], [64, 64, 74], [30, 32, 42]];
    const nX = Math.ceil((HALF_X * 2) / step);
    const nZ = Math.ceil((HALF_Z * 2) / step);
    const dx = (HALF_X * 2) / nX;
    const dz = (HALF_Z * 2) / nZ;

    for (let ix = 0; ix < nX; ix++) {
      const x = -HALF_X + (ix + 0.5) * dx;
      for (let iz = 0; iz < nZ; iz++) {
        const z = -HALF_Z + (iz + 0.5) * dz;
        const isAve = Math.abs(z - 2.6) < 1.1;
        cloud.pushShaded(x, 0, z, dx * 0.78, 0.09, dz * 0.78, isAve ? [58, 62, 72] : [82, 86, 94], 0, 1, 0, 0.92, mood);
      }
    }
    buildCutawaySides(cloud, tm, mood, step * 1.05, () => [72, 76, 84], strata);

    const lampXs = [-4.2, -1.8, 2.1, 4.6];
    for (let i = 0; i < lampXs.length; i++) {
      addLantern(cloud, lampXs[i], 1.15, 2.9, mood, 0.85);
      addStrut(cloud, lampXs[i], 0, 2.9, lampXs[i], 1.12, 2.9, 0.045, [54, 58, 68], mood);
    }

    const towers = [
      { x: -5.6, z: -2.8, w: 2.3, h: 6.2, d: 2.2, col: [74, 80, 94], spire: true },
      { x: -5.4, z: 1.6, w: 2.0, h: 4.2, d: 2.0, col: [84, 88, 100], spire: false },
      { x: -2.4, z: -3.7, w: 2.1, h: 5.5, d: 1.9, col: [70, 76, 90], spire: true },
      { x: 2.7, z: -3.6, w: 2.2, h: 5.8, d: 2.0, col: [78, 82, 96], spire: true },
      { x: 5.6, z: -2.5, w: 2.4, h: 6.6, d: 2.3, col: [68, 74, 88], spire: true },
      { x: 5.5, z: 1.8, w: 2.1, h: 4.5, d: 2.1, col: [82, 86, 98], spire: false }
    ];

    const tStep = density < 0.8 ? 0.34 : 0.24;
    for (let i = 0; i < towers.length; i++) {
      const t = towers[i];
      addBox(cloud, t.x, 0, t.z, t.w, t.h, t.d, t.col, mood, { step: tStep, topRgb: [96, 102, 114] });
      addBox(cloud, t.x, t.h, t.z, t.w * 0.68, 0.55, t.d * 0.68, [88, 92, 104], mood, { step: tStep });
      addBuildingWindows(cloud, t.x, 0, t.z, t.w, t.h, t.d, mood, 1200 + i * 41, 0.56);
      if (t.spire) {
        addStrut(cloud, t.x, t.h + 0.55, t.z, t.x, t.h + 1.55, t.z, 0.055, [132, 140, 156], mood);
        cloud.pushRaw(t.x, t.h + 1.58, t.z, 0.16, 0.16, 0.16, 255, 96, 88, 0.98, 1.55, 5, i * 1.3, 0);
        cloud.pushRaw(t.x, t.h + 1.58, t.z, 0.42, 0.42, 0.42, 255, 120, 96, 0.30, 0.9, 5, i * 1.3, 0);
      }
    }
  }

  function buildTerrainWorld(cloud, tm, mood, density, heroX, topoPos) {
    const step = density < 0.8 ? 0.36 : 0.25;
    const strata = [[106, 94, 82], [86, 78, 70], [122, 106, 88], [72, 68, 64]];
    const nX = Math.ceil((HALF_X * 2) / step);
    const nZ = Math.ceil((HALF_Z * 2) / step);
    const dx = (HALF_X * 2) / nX;
    const dz = (HALF_Z * 2) / nZ;

    function surfaceColor(x, z, h, ny) {
      const n = hash3(x * 0.9, h * 0.8, z * 0.9);
      if (ny < 0.76) {
        return lerp3([118, 108, 96], [88, 84, 78], n);
      }
      const moss = [88, 118, 64];
      const ochre = [154, 134, 84];
      const lush = [68, 102, 58];
      if (h > 2.2) return lerp3(ochre, [132, 122, 92], n);
      return n > 0.52 ? lerp3(moss, ochre, (n - 0.52) * 2) : lerp3(lush, moss, n * 1.9);
    }

    for (let ix = 0; ix < nX; ix++) {
      const x = -HALF_X + (ix + 0.5) * dx;
      for (let iz = 0; iz < nZ; iz++) {
        const z = -HALF_Z + (iz + 0.5) * dz;
        const h = tm.heightAt(x, z);
        const n = terrainNormal(tm, x, z);
        const col = surfaceColor(x, z, h, n[1]);
        cloud.pushShaded(x, h, z, dx * 0.82, 0.13, dz * 0.82, col, n[0], n[1], n[2], 0.98, mood, { noise: 0.16 });
      }
    }

    buildCutawaySides(cloud, tm, mood, step * 1.04, (x, z, h) => surfaceColor(x, z, h, 0.9), strata);

    const trees = [
      [-6.4, -3.4, 1.65, 'pine'], [-5.5, 3.6, 1.45, 'pine'], [-3.8, -3.9, 1.55, 'pine'],
      [5.9, -3.2, 1.75, 'pine'], [6.4, 2.8, 1.50, 'pine'], [3.9, 3.8, 1.40, 'pine'],
      [4.5, -3.5, 2.15, 'sakura'], [-4.8, 2.2, 1.80, 'sakura']
    ];
    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      if (Math.hypot(tr[0] - heroX, tr[1]) < 2.3) continue;
      const ty = tm.heightAt(tr[0], tr[1]);
      if (tr[3] === 'sakura') addSakuraTree(cloud, tr[0], ty, tr[1], tr[2], mood, density * 0.85, 200 + i * 31);
      else addPineTree(cloud, tr[0], ty, tr[1], tr[2], mood, density * 0.85, 100 + i * 29);
    }

    const bushes = [
      [-6.8, 0.8], [-3.2, 3.6], [-1.6, -4.1], [2.4, 4.0], [6.6, -0.4], [1.8, -3.8], [-5.2, -1.6]
    ];
    const bushPal = [[86, 114, 58], [118, 134, 68], [62, 88, 48], [146, 136, 76]];
    for (let i = 0; i < bushes.length; i++) {
      const bx = bushes[i][0];
      const bz = bushes[i][1];
      if (Math.hypot(bx - heroX, bz) < 2.2) continue;
      const by = tm.heightAt(bx, bz);
      addFoliageCluster(cloud, bx, by + 0.28, bz, 0.78, 0.40, 0.72, Math.round(28 * density), bushPal, mood, 0.55, 500 + i * 37);
    }

    if (tm.type === 'flat' && tm.cls === 'B') {
      const ax = -4.2, az = -2.4, ay = tm.heightAt(ax, az);
      addBox(cloud, ax - 0.8, ay, az, 0.36, 1.65, 0.42, [132, 136, 134], mood, { step: 0.24 });
      addBox(cloud, ax + 0.8, ay, az, 0.36, 1.65, 0.42, [132, 136, 134], mood, { step: 0.24 });
      buildArchRoof(cloud, ax, ay + 1.55, az, 1.92, 0.68, 0.42, [126, 134, 128], null, mood, 0.22);
      addHangingVines(cloud, ax - 0.7, ay + 1.85, az + 0.16, 1.1, 3, mood, 712);
    }

    if ((tm.cls === 'C' || tm.cls === 'D') && tm.type !== 'flat') {
      const props = [[-6.5, -3.2, 2.2], [-6.2, 3.0, 1.9], [6.4, -3.0, 2.4], [6.2, 3.1, 2.0]];
      for (let i = 0; i < props.length; i++) {
        const px = props[i][0], pz = props[i][1], ph = props[i][2] * (tm.cls === 'D' ? 1.45 : 1.0);
        if (Math.hypot(px - heroX, pz) < 2.5) continue;
        const py = tm.heightAt(px, pz);
        const col = tm.cls === 'D' ? [76, 82, 96] : [142, 148, 154];
        addBox(cloud, px, py, pz, 1.35, ph, 1.25, col, mood, { step: 0.32 });
        addBuildingWindows(cloud, px, py, pz, 1.35, ph, 1.25, mood, 1400 + i * 19, 0.65);
        addLantern(cloud, px, py + 0.85, pz + 0.72, mood, 0.8);
      }
    }

    if (tm.type === 'peak' || tm.type === 'slope') {
      const markers = [
        { pos: -1, x: tm.xA, col: [248, 178, 96] },
        { pos: 0, x: tm.xB, col: [252, 114, 104] },
        { pos: 1, x: tm.xC, col: [248, 178, 96] }
      ];
      for (let i = 0; i < markers.length; i++) {
        const mk = markers[i];
        if (Math.abs((topoPos || 0) - mk.pos) < 0.16) continue;
        const my = tm.heightAt(mk.x, 0) + 0.20;
        cloud.pushRaw(mk.x, my, 0, 0.22, 0.22, 0.22, mk.col[0], mk.col[1], mk.col[2], 0.96, 1.25, 5, i * 1.9, 0);
        cloud.pushRaw(mk.x, my, 0, 0.44, 0.14, 0.44, mk.col[0], mk.col[1], mk.col[2], 0.34, 0.75, 5, i * 1.9, 0);
      }

      const arcN = 36;
      const veilH = clamp(tm.peakHeight * 1.12, 2.0, 3.6);
      for (let i = 0; i <= arcN; i++) {
        const f = i / arcN;
        const ax = mix(tm.xA - 0.6, tm.xC + 0.6, f);
        const ay = tm.heightAt(ax, 0) + veilH;
        cloud.pushRaw(ax, ay, 0, 0.14, 0.08, 0.14, 96, 224, 212, 0.68, 0.55, 0, 0, 0);
        if (i % 3 === 0) {
          cloud.pushRaw(ax, ay, -1.6, 0.11, 0.07, 0.11, 96, 224, 212, 0.34, 0.35, 0, 0, 0);
          cloud.pushRaw(ax, ay, 1.6, 0.11, 0.07, 0.11, 96, 224, 212, 0.34, 0.35, 0, 0, 0);
        }
      }
    }
  }

  function buildWindAndMotes(cloud, tm, heroBox, topoRes, density, mood) {
    const numStreams = density < 0.8 ? 9 : 14;
    const ptsPerStream = density < 0.8 ? 14 : 18;
    const eta = topoRes ? topoRes.eta : 1.0;

    for (let s = 0; s < numStreams; s++) {
      const zLane = mix(-4.4, 4.4, (s + 0.5) / numStreams);
      const yLayer = 0.75 + (s % 4) * 1.05;
      const phaseBase = hash1(s * 23.7);
      const isGorgeThroat = tm.type === 'gorge' && Math.abs(zLane) < 1.9;
      const isBasinFloor = tm.type === 'basin' && yLayer < 2.2;

      for (let k = 0; k < ptsPerStream; k++) {
        const f = k / (ptsPerStream - 1);
        let x, y, z;
        if (isBasinFloor) {
          const ang = f * Math.PI * 2 + s;
          const rx = 2.0 + (s % 3) * 0.55;
          const rz = 1.6 + (s % 2) * 0.5;
          x = Math.cos(ang) * rx;
          z = Math.sin(ang) * rz;
          y = tm.heightAt(x, z) + 0.65 + (s % 2) * 0.55;
        } else {
          x = mix(-HALF_X - 0.6, HALF_X + 0.6, f);
          z = zLane;
          if (tm.type === 'gorge') {
            const pinch = Math.exp(-x * x * 0.06);
            z = zLane * (1 - pinch * 0.42);
          }
          const gy = tm.heightAt(clamp(x, -HALF_X, HALF_X), clamp(z, -HALF_Z, HALF_Z));
          const decay = Math.exp(-yLayer * 0.42);
          let clearY = gy * decay + yLayer;

          const dhx = Math.abs(x - heroBox.x);
          const dhz = Math.abs(z - heroBox.z);
          if (dhx < heroBox.w * 0.95 && dhz < heroBox.d * 0.95) {
            const lift = (1 - dhx / (heroBox.w * 0.95)) * (1 - dhz / (heroBox.d * 0.95));
            clearY = Math.max(clearY, heroBox.topY + 0.42) * lift + clearY * (1 - lift);
          }
          y = clearY;
        }

        let localBoost = 1.0;
        if (tm.type === 'peak' || tm.type === 'slope') {
          const dB = Math.abs(x - tm.xB);
          if (dB < 3.4 && yLayer < 3.0) {
            localBoost = 1.0 + (eta - 1.0) * (1 - dB / 3.4) * (1 - yLayer / 3.2);
          }
        } else if (isGorgeThroat) {
          localBoost = eta;
        } else if (isBasinFloor) {
          localBoost = 0.68;
        } else if (tm.type === 'offshore') {
          localBoost = eta;
        }

        let col;
        if (localBoost > 1.32) {
          col = [252, 138, 108];
        } else if (localBoost > 1.08) {
          col = [255, 206, 134];
        } else if (localBoost < 0.82) {
          col = [92, 214, 202];
        } else {
          col = [248, 232, 206];
        }

        const windW = clamp(0.65 + (localBoost - 1.0) * 1.15, 0.35, 2.2);
        const nearHero = Math.abs(x - heroBox.x) < heroBox.w * 0.85
          && Math.abs(z - heroBox.z) < heroBox.d * 0.85
          && y < heroBox.topY + 0.35;
        const streakAlpha = nearHero ? 0.12 : 0.32;
        cloud.pushRaw(
          x, y, z,
          0.34, 0.032, 0.032,
          col[0], col[1], col[2], streakAlpha,
          localBoost > 1.15 ? 0.24 : 0.10,
          3, f + phaseBase, windW
        );
      }
    }

    const moteCount = density < 0.8 ? 72 : 132;
    const isPetalWorld = tm.cls === 'C' || (tm.cls === 'B' && tm.type !== 'gorge');
    for (let i = 0; i < moteCount; i++) {
      const mx = mix(-HALF_X, HALF_X, hash1(i * 19.3 + 1.1));
      const my = mix(0.6, 5.4, hash1(i * 31.7 + 2.3));
      const mz = mix(-HALF_Z, HALF_Z, hash1(i * 47.9 + 3.7));
      const isPetal = isPetalWorld && (i % 3 === 0);
      const col = isPetal
        ? [252, 204, 218]
        : (mood.starAlpha > 0.5 ? [255, 216, 146] : [255, 232, 186]);
      cloud.pushRaw(
        mx, my, mz,
        isPetal ? 0.11 : 0.085, isPetal ? 0.075 : 0.085, isPetal ? 0.11 : 0.085,
        col[0], col[1], col[2], isPetal ? 0.82 : 0.72,
        isPetal ? 0.25 : 0.85,
        4, hash1(i * 61.3) * 6.28, 0.55 + hash1(i * 73.1) * 0.75
      );
    }
  }

  function buildSceneCloud(cloud, s, mood, density) {
    cloud.reset();
    const tm = createTerrainModel(s);
    const topoRes = ENGINE.calcTopoEta(s && s.topo, s && s.z);
    const topoPos = s && s.topo && s.topo.pos != null ? Number(s.topo.pos) : 0;
    const heroX = clamp(tm.posToX(topoPos), -HALF_X + 1.8, HALF_X - 1.8);
    const heroZ = 0.0;
    const heroBaseY = tm.heightAt(heroX, heroZ);

    if (tm.type === 'offshore' || (tm.type === 'flat' && tm.cls === 'A')) {
      buildCoastalWorld(cloud, tm, mood, density, heroX);
    } else if (tm.type === 'flat' && tm.cls === 'C') {
      buildUrbanWorld(cloud, tm, mood, density);
    } else if (tm.type === 'flat' && tm.cls === 'D') {
      buildCbdWorld(cloud, tm, mood, density);
    } else {
      buildTerrainWorld(cloud, tm, mood, density, heroX, topoPos);
    }

    const sv = (s && s.shapeVisual) || {};
    const shapeId = String(sv.id || '8.3.1-02');
    const surfaces = Array.isArray(sv.surfaces) ? sv.surfaces : [];
    const hasPos = surfaces.length === 0 || surfaces.some(sf => sf.mu > 0);
    const hasNeg = surfaces.length === 0 || surfaces.some(sf => sf.mu < 0);

    addBox(cloud, heroX, heroBaseY - 0.18, heroZ, 2.8, 0.22, 2.2, [104, 108, 114], mood, { step: 0.34 });
    cloud.addLight(heroX, heroBaseY + 1.0, heroZ + 1.25, 255, 196, 118, 0.75, 2.6);

    const builder = SHAPE_BUILDERS[shapeId] || SHAPE_BUILDERS['8.3.1-02'];
    const heroCtx = {
      cloud,
      x: heroX,
      y: heroBaseY + 0.04,
      z: heroZ,
      mood,
      site: s,
      params: sv.params || {},
      step: density < 0.8 ? 0.26 : 0.19,
      wallCol: [212, 204, 196],
      roofCol: [148, 166, 178],
      windTint: hasPos ? [232, 166, 154] : [212, 204, 196],
      leeTint: hasNeg ? [168, 202, 204] : [196, 192, 188],
      winDens: 0.62
    };
    const geom = builder(heroCtx);
    if (!NON_BOX_ACCENT_IDS.has(shapeId)) {
      addPressureAccents(cloud, heroX, heroBaseY + 0.04, heroZ, geom.w, geom.h, geom.d, hasPos, hasNeg);
    }
    addWindsock(cloud, heroX + geom.w * 0.26, geom.topY + 0.02, heroZ - geom.d * 0.22, mood);

    const heroBox = {
      x: heroX,
      y: heroBaseY,
      z: heroZ,
      w: geom.w,
      h: geom.h,
      d: geom.d,
      topY: geom.topY + 0.72
    };

    buildWindAndMotes(cloud, tm, heroBox, topoRes, density, mood);
    return { tm, topoRes, heroBox };
  }

  const BG_VS = `#version 300 es
  const vec2 P[4] = vec2[4](vec2(-1.0,-1.0), vec2(1.0,-1.0), vec2(-1.0,1.0), vec2(1.0,1.0));
  out vec2 vUv;
  void main() {
    vec2 p = P[gl_VertexID];
    vUv = p * 0.5 + 0.5;
    gl_Position = vec4(p, 0.0, 1.0);
  }`;

  const BG_FS = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform vec3 uVoidTop;
  uniform vec3 uVoidMid;
  uniform vec3 uVoidBot;
  uniform float uStarAlpha;
  uniform float uTime;
  uniform vec2 uRes;
  out vec4 outColor;
  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }
  void main() {
    float y = 1.0 - vUv.y;
    vec3 col = y < 0.55
      ? mix(uVoidTop, uVoidMid, smoothstep(0.0, 0.55, y))
      : mix(uVoidMid, uVoidBot, smoothstep(0.55, 1.0, y));
    vec2 px = floor(vUv * uRes);
    float h = hash21(px);
    if (uStarAlpha > 0.02 && y < 0.78 && h > 0.9968) {
      float tw = 0.55 + 0.45 * sin(uTime * 2.2 + h * 140.0);
      col += vec3(0.85, 0.92, 1.0) * uStarAlpha * tw * (1.0 - y * 0.9);
    }
    outColor = vec4(col, 1.0);
  }`;

  const SPLAT_VS = `#version 300 es
  precision highp float;
  layout(location = 0) in vec2 aQuad;
  layout(location = 1) in uint aSplatIndex;

  uniform sampler2D uTexPos;
  uniform sampler2D uTexScale;
  uniform sampler2D uTexColor;
  uniform sampler2D uTexMeta;
  uniform mat4 uView;
  uniform mat4 uProj;
  uniform vec2 uRes;
  uniform float uProjY;
  uniform float uTime;
  uniform float uWindSpeed;

  out vec2 vUv;
  out vec4 vColor;
  out float vEmissive;

  void main() {
    int idx = int(aSplatIndex);
    ivec2 tc = ivec2(idx & 255, idx >> 8);
    vec3 wp = texelFetch(uTexPos, tc, 0).xyz;
    vec3 sc = texelFetch(uTexScale, tc, 0).xyz;
    vec4 col = texelFetch(uTexColor, tc, 0);
    vec4 meta = texelFetch(uTexMeta, tc, 0);

    float em = meta.x;
    int anim = int(meta.y + 0.5);
    float phase = meta.z;
    float wgt = meta.w;

    if (anim == 1) {
      float sw = sin(uTime * (2.2 + uWindSpeed * 0.65) + phase + wp.x * 0.6) * 0.085 * wgt * (0.5 + uWindSpeed * 0.5);
      wp.x += sw;
      wp.z += sw * 0.45;
    } else if (anim == 2) {
      float wave = sin(uTime * 2.6 + phase);
      wp.y += wave * 0.032 * wgt;
      col.rgb *= (0.94 + 0.14 * wave);
    } else if (anim == 3) {
      float flow = fract(phase - uTime * (0.42 + uWindSpeed * 0.34) * wgt);
      float packet = smoothstep(0.0, 0.22, flow) * smoothstep(0.68, 0.22, flow);
      wp.y += sin(uTime * 3.2 + phase * 18.0) * 0.05;
      col.a *= (0.08 + 0.92 * packet);
      sc.x *= (0.55 + 0.95 * packet);
    } else if (anim == 4) {
      float span = 17.6;
      wp.x = mod(wp.x + 8.8 + uTime * (0.9 + uWindSpeed * 0.85) * wgt, span) - 8.8;
      wp.y += sin(uTime * 1.9 + phase) * 0.24;
      wp.z += cos(uTime * 1.3 + phase) * 0.16;
      col.a *= (0.55 + 0.45 * sin(uTime * 3.1 + phase));
    } else if (anim == 5) {
      float p = 0.68 + 0.32 * sin(uTime * 3.4 + phase);
      em *= p;
      sc *= (0.88 + 0.24 * p);
    } else if (anim == 6) {
      float hMax = wgt;
      float t = fract(phase + uTime * 0.22);
      wp.y += t * hMax;
      wp.x += sin(t * 7.0 + phase * 6.28) * 0.18 + t * 0.45 * uWindSpeed;
      wp.z += cos(t * 5.5 + phase * 6.28) * 0.12;
      float env = sin(t * 3.14159);
      col.a *= env * 0.85;
      sc *= (0.7 + t * 1.15);
    }

    vec4 vp = uView * vec4(wp, 1.0);
    if (vp.z > -0.6 || col.a < 0.02) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      vUv = vec2(0.0);
      vColor = vec4(0.0);
      vEmissive = 0.0;
      return;
    }

    mat3 R = mat3(uView);
    vec3 v0 = R[0] * sc.x;
    vec3 v1 = R[1] * sc.y;
    vec3 v2 = R[2] * sc.z;

    float cxx = v0.x * v0.x + v1.x * v1.x + v2.x * v2.x;
    float cxy = v0.x * v0.y + v1.x * v1.y + v2.x * v2.y;
    float cyy = v0.y * v0.y + v1.y * v1.y + v2.y * v2.y;

    float mid = 0.5 * (cxx + cyy);
    float diff = 0.5 * (cxx - cyy);
    float rad = sqrt(max(0.0, diff * diff + cxy * cxy));
    float lam1 = max(1e-5, mid + rad);
    float lam2 = max(1e-5, mid - rad);

    vec2 e1 = vec2(1.0, 0.0);
    if (abs(cxy) > 1e-6 || abs(cxx - cyy) > 1e-6) {
      e1 = abs(cxx - cyy) > abs(cxy) && cxx >= cyy
        ? normalize(vec2(lam1 - cyy, cxy))
        : normalize(vec2(cxy, lam1 - cxx));
    }
    vec2 e2 = vec2(-e1.y, e1.x);

    float focal = uProjY / (-vp.z);
    float pxScale = focal * uRes.y * 0.5 * 1.48;
    float px1 = clamp(sqrt(lam1) * pxScale, 0.92, 26.0);
    float px2 = clamp(sqrt(lam2) * pxScale, 0.85, 22.0);

    vec4 clip = uProj * vp;
    vec2 ndc = clip.xy / clip.w;
    vec2 offPx = e1 * (aQuad.x * px1) + e2 * (aQuad.y * px2);
    vec2 offNdc = (offPx / uRes) * 2.0;

    gl_Position = vec4(ndc + offNdc, 0.0, 1.0);
    vUv = aQuad;
    vColor = col;
    vEmissive = em;
  }`;

  const SPLAT_FS = `#version 300 es
  precision highp float;
  in vec2 vUv;
  in vec4 vColor;
  in float vEmissive;
  out vec4 outColor;

  void main() {
    float r2 = dot(vUv, vUv);
    if (r2 > 1.0) discard;
    float g = exp(-r2 * 2.4);
    float alpha = smoothstep(0.11, 0.44, g) * vColor.a;
    if (alpha < 0.04) discard;
    vec3 col = vColor.rgb + vEmissive * vec3(1.0, 0.84, 0.56) * g * 0.52;
    outColor = vec4(clamp(col, 0.0, 1.0), alpha);
  }`;

  const RAY_VS = `#version 300 es
  precision highp float;
  layout(location = 0) in vec3 aPos;
  layout(location = 1) in vec2 aUv;
  uniform mat4 uViewProj;
  out vec2 vUv;
  void main() {
    vUv = aUv;
    gl_Position = uViewProj * vec4(aPos, 1.0);
  }`;

  const RAY_FS = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform vec3 uRayCol;
  uniform float uRayAlpha;
  uniform float uTime;
  out vec4 outColor;
  void main() {
    float across = sin(vUv.x * 3.14159265);
    across = across * across;
    float along = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
    float shimmer = 0.84 + 0.16 * sin(uTime * 0.85 + vUv.x * 6.0);
    float a = across * along * uRayAlpha * shimmer;
    if (a < 0.004) discard;
    outColor = vec4(uRayCol, a);
  }`;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function linkProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  function createDataTexture(gl, internalFmt, fmt, type, w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFmt, w, h, 0, fmt, type, null);
    return tex;
  }

  function createWebGLRenderer(capacity) {
    const glCanvas = document.createElement('canvas');
    glCanvas.width = 448;
    glCanvas.height = 252;
    const gl = glCanvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true
    });
    if (!gl) return null;

    const bgProg = linkProgram(gl, BG_VS, BG_FS);
    const splatProg = linkProgram(gl, SPLAT_VS, SPLAT_FS);
    const rayProg = linkProgram(gl, RAY_VS, RAY_FS);
    if (!bgProg || !splatProg || !rayProg) return null;

    const texW = 256;
    const texH = Math.ceil(capacity / 256);
    const texPos = createDataTexture(gl, gl.RGBA32F, gl.RGBA, gl.FLOAT, texW, texH);
    const texScale = createDataTexture(gl, gl.RGBA32F, gl.RGBA, gl.FLOAT, texW, texH);
    const texColor = createDataTexture(gl, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, texW, texH);
    const texMeta = createDataTexture(gl, gl.RGBA32F, gl.RGBA, gl.FLOAT, texW, texH);

    const bgVao = gl.createVertexArray();

    const splatVao = gl.createVertexArray();
    gl.bindVertexArray(splatVao);
    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ARRAY_BUFFER, capacity * 4, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribIPointer(1, 1, gl.UNSIGNED_INT, 0, 0);
    gl.vertexAttribDivisor(1, 1);

    const rayCount = 6;
    const rayVerts = new Float32Array(rayCount * 6 * 5);
    const rayVao = gl.createVertexArray();
    gl.bindVertexArray(rayVao);
    const rayBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, rayBuf);
    gl.bufferData(gl.ARRAY_BUFFER, rayVerts.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    gl.bindVertexArray(null);

    const bgLoc = {
      voidTop: gl.getUniformLocation(bgProg, 'uVoidTop'),
      voidMid: gl.getUniformLocation(bgProg, 'uVoidMid'),
      voidBot: gl.getUniformLocation(bgProg, 'uVoidBot'),
      starAlpha: gl.getUniformLocation(bgProg, 'uStarAlpha'),
      time: gl.getUniformLocation(bgProg, 'uTime'),
      res: gl.getUniformLocation(bgProg, 'uRes')
    };

    const spLoc = {
      texPos: gl.getUniformLocation(splatProg, 'uTexPos'),
      texScale: gl.getUniformLocation(splatProg, 'uTexScale'),
      texColor: gl.getUniformLocation(splatProg, 'uTexColor'),
      texMeta: gl.getUniformLocation(splatProg, 'uTexMeta'),
      view: gl.getUniformLocation(splatProg, 'uView'),
      proj: gl.getUniformLocation(splatProg, 'uProj'),
      res: gl.getUniformLocation(splatProg, 'uRes'),
      projY: gl.getUniformLocation(splatProg, 'uProjY'),
      time: gl.getUniformLocation(splatProg, 'uTime'),
      windSpeed: gl.getUniformLocation(splatProg, 'uWindSpeed')
    };

    const rayLoc = {
      vp: gl.getUniformLocation(rayProg, 'uViewProj'),
      col: gl.getUniformLocation(rayProg, 'uRayCol'),
      alpha: gl.getUniformLocation(rayProg, 'uRayAlpha'),
      time: gl.getUniformLocation(rayProg, 'uTime')
    };

    const BUCKETS = 4096;
    const bucketCounts = new Int32Array(BUCKETS);
    const depthKeys = new Uint16Array(capacity);
    const sortedIdx = new Uint32Array(capacity);
    let uploadedCount = 0;

    function uploadCloud(cloud) {
      uploadedCount = cloud.count;
      const rows = Math.max(1, Math.ceil(cloud.count / texW));
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.bindTexture(gl.TEXTURE_2D, texPos);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, texW, rows, gl.RGBA, gl.FLOAT, cloud.pos.subarray(0, rows * texW * 4));
      gl.bindTexture(gl.TEXTURE_2D, texScale);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, texW, rows, gl.RGBA, gl.FLOAT, cloud.scale.subarray(0, rows * texW * 4));
      gl.bindTexture(gl.TEXTURE_2D, texColor);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, texW, rows, gl.RGBA, gl.UNSIGNED_BYTE, cloud.color.subarray(0, rows * texW * 4));
      gl.bindTexture(gl.TEXTURE_2D, texMeta);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, texW, rows, gl.RGBA, gl.FLOAT, cloud.meta.subarray(0, rows * texW * 4));
    }

    function sortBackToFront(cloud, viewMat) {
      const n = cloud.count;
      if (n <= 0) return;
      const m2 = viewMat[2];
      const m6 = viewMat[6];
      const m10 = viewMat[10];
      const m14 = viewMat[14];
      const pos = cloud.pos;

      let minZ = 1e9;
      let maxZ = -1e9;
      for (let i = 0; i < n; i++) {
        const i4 = i * 4;
        const vz = m2 * pos[i4] + m6 * pos[i4 + 1] + m10 * pos[i4 + 2] + m14;
        if (vz < minZ) minZ = vz;
        if (vz > maxZ) maxZ = vz;
      }

      const span = Math.max(1e-4, maxZ - minZ);
      const scaleK = (BUCKETS - 1) / span;
      bucketCounts.fill(0);

      for (let i = 0; i < n; i++) {
        const i4 = i * 4;
        const vz = m2 * pos[i4] + m6 * pos[i4 + 1] + m10 * pos[i4 + 2] + m14;
        const b = clamp(((vz - minZ) * scaleK) | 0, 0, BUCKETS - 1);
        depthKeys[i] = b;
        bucketCounts[b]++;
      }

      let sum = 0;
      for (let b = 0; b < BUCKETS; b++) {
        const c = bucketCounts[b];
        bucketCounts[b] = sum;
        sum += c;
      }

      for (let i = 0; i < n; i++) {
        const b = depthKeys[i];
        sortedIdx[bucketCounts[b]++] = i;
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, idxBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, sortedIdx.subarray(0, n));
    }

    function buildRayQuads(mood, eye) {
      const k = mood.keyDir;
      let ptr = 0;
      for (let i = 0; i < rayCount; i++) {
        const spread = mix(-5.4, 5.4, i / (rayCount - 1));
        const zOff = ((i % 3) - 1) * 1.9;
        const halfW = 0.65 + (i % 2) * 0.38;
        const bx = spread - k[0] * 1.8;
        const by = -0.4;
        const bz = zOff - k[2] * 1.2;
        const ax = bx + k[0] * 12.5;
        const ay = by + k[1] * 12.5 + 1.8;
        const az = bz + k[2] * 12.5;

        const dx = bx - ax, dy = by - ay, dz = bz - az;
        const mx = (ax + bx) * 0.5, my = (ay + by) * 0.5, mz = (az + bz) * 0.5;
        const cx = eye[0] - mx, cy = eye[1] - my, cz = eye[2] - mz;
        let sx = dy * cz - dz * cy;
        let sy = dz * cx - dx * cz;
        let sz = dx * cy - dy * cx;
        const sl = Math.hypot(sx, sy, sz) || 1;
        sx = (sx / sl) * halfW;
        sy = (sy / sl) * halfW;
        sz = (sz / sl) * halfW;

        const verts = [
          [ax - sx, ay - sy, az - sz, 0, 0],
          [ax + sx, ay + sy, az + sz, 1, 0],
          [bx - sx, by - sy, bz - sz, 0, 1],
          [ax + sx, ay + sy, az + sz, 1, 0],
          [bx + sx, by + sy, bz + sz, 1, 1],
          [bx - sx, by - sy, bz - sz, 0, 1]
        ];
        for (let v = 0; v < 6; v++) {
          rayVerts[ptr++] = verts[v][0];
          rayVerts[ptr++] = verts[v][1];
          rayVerts[ptr++] = verts[v][2];
          rayVerts[ptr++] = verts[v][3];
          rayVerts[ptr++] = verts[v][4];
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, rayBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, rayVerts);
    }

    function render(w, h, viewMat, projMat, vpMat, eye, mood, animT, windSpeed) {
      if (glCanvas.width !== w || glCanvas.height !== h) {
        glCanvas.width = w;
        glCanvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);

      gl.disable(gl.BLEND);
      gl.useProgram(bgProg);
      gl.bindVertexArray(bgVao);
      gl.uniform3f(bgLoc.voidTop, mood.voidTop[0] / 255, mood.voidTop[1] / 255, mood.voidTop[2] / 255);
      gl.uniform3f(bgLoc.voidMid, mood.voidMid[0] / 255, mood.voidMid[1] / 255, mood.voidMid[2] / 255);
      gl.uniform3f(bgLoc.voidBot, mood.voidBot[0] / 255, mood.voidBot[1] / 255, mood.voidBot[2] / 255);
      gl.uniform1f(bgLoc.starAlpha, mood.starAlpha);
      gl.uniform1f(bgLoc.time, animT);
      gl.uniform2f(bgLoc.res, w, h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (uploadedCount > 0) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(splatProg);
        gl.bindVertexArray(splatVao);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texPos); gl.uniform1i(spLoc.texPos, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texScale); gl.uniform1i(spLoc.texScale, 1);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texColor); gl.uniform1i(spLoc.texColor, 2);
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, texMeta); gl.uniform1i(spLoc.texMeta, 3);
        gl.uniformMatrix4fv(spLoc.view, false, viewMat);
        gl.uniformMatrix4fv(spLoc.proj, false, projMat);
        gl.uniform2f(spLoc.res, w, h);
        gl.uniform1f(spLoc.projY, projMat[5]);
        gl.uniform1f(spLoc.time, animT);
        gl.uniform1f(spLoc.windSpeed, windSpeed);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, uploadedCount);
      }

      if (mood.rayAlpha > 0.01) {
        buildRayQuads(mood, eye);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.useProgram(rayProg);
        gl.bindVertexArray(rayVao);
        gl.uniformMatrix4fv(rayLoc.vp, false, vpMat);
        gl.uniform3f(rayLoc.col, mood.rayCol[0] / 255, mood.rayCol[1] / 255, mood.rayCol[2] / 255);
        gl.uniform1f(rayLoc.alpha, mood.rayAlpha);
        gl.uniform1f(rayLoc.time, animT);
        gl.drawArrays(gl.TRIANGLES, 0, rayCount * 6);
      }

      gl.bindVertexArray(null);
    }

    function destroy() {
      gl.deleteTexture(texPos);
      gl.deleteTexture(texScale);
      gl.deleteTexture(texColor);
      gl.deleteTexture(texMeta);
      gl.deleteBuffer(quadBuf);
      gl.deleteBuffer(idxBuf);
      gl.deleteBuffer(rayBuf);
      gl.deleteVertexArray(bgVao);
      gl.deleteVertexArray(splatVao);
      gl.deleteVertexArray(rayVao);
      gl.deleteProgram(bgProg);
      gl.deleteProgram(splatProg);
      gl.deleteProgram(rayProg);
    }

    return { glCanvas, uploadCloud, sortBackToFront, render, destroy };
  }

  function renderFallback2D(fbCanvas, w, h, cloud, vpMat, mood) {
    if (fbCanvas.width !== w || fbCanvas.height !== h) {
      fbCanvas.width = w;
      fbCanvas.height = h;
    }
    const ctx = fbCanvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, `rgb(${mood.voidTop[0] | 0},${mood.voidTop[1] | 0},${mood.voidTop[2] | 0})`);
    grad.addColorStop(1, `rgb(${mood.voidBot[0] | 0},${mood.voidBot[1] | 0},${mood.voidBot[2] | 0})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const step = Math.max(1, Math.floor(cloud.count / 2600));
    const pos = cloud.pos;
    const col = cloud.color;
    for (let i = 0; i < cloud.count; i += step) {
      const i4 = i * 4;
      const p = projectToScreen(pos[i4], pos[i4 + 1], pos[i4 + 2], vpMat, w, h);
      if (!p) continue;
      ctx.fillStyle = `rgba(${col[i4]},${col[i4 + 1]},${col[i4 + 2]},${(col[i4 + 3] / 255).toFixed(2)})`;
      ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 2);
    }
  }

  function drawHudOverlay(ctx, width, height, s, sceneInfo, vpMat, isSnapshot) {
    const { tm, topoRes, heroBox } = sceneInfo;
    const cls = tm.cls;
    const alphaExp = ROUGHNESS_ALPHA[cls] || 0.15;
    const compact = !isSnapshot && width < 700;
    const isPortrait = !isSnapshot && height > width * 1.05;
    const isEn = s && s.lang === 'en';

    const topSafe = isSnapshot ? 18 : (compact ? 196 : 134);
    const bottomSafe = isSnapshot ? 18 : (isPortrait ? Math.round(height * 0.31) : (compact ? 116 : 104));

    ctx.save();
    ctx.imageSmoothingEnabled = true;

    const vzX = compact ? 12 : 18;
    const vzTopY = Math.max(topSafe + 26, Math.round(height * (isPortrait ? 0.27 : (isSnapshot ? 0.18 : 0.24))));
    const vzBotY = Math.min(height - bottomSafe - 14, Math.round(height * (isPortrait ? 0.54 : 0.72)));
    const vzSpan = Math.max(52, vzBotY - vzTopY);

    ctx.strokeStyle = 'rgba(246, 185, 133, 0.36)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(vzX, vzTopY);
    ctx.lineTo(vzX, vzBotY);
    ctx.stroke();

    const barCount = compact ? 7 : 9;
    const maxBarW = compact ? 30 : (isSnapshot ? 54 : 42);
    for (let k = 0; k < barCount; k++) {
      const zFrac = clamp((k + 0.6) / barCount, 0.08, 1.0);
      const by = vzBotY - zFrac * vzSpan;
      const bwPx = 8 + Math.pow(zFrac, alphaExp * 1.45) * maxBarW;
      const bGrad = ctx.createLinearGradient(vzX, by, vzX + bwPx, by);
      bGrad.addColorStop(0, 'rgba(245, 166, 91, 0.18)');
      bGrad.addColorStop(1, 'rgba(252, 211, 141, 0.90)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(vzX + 2, by - 1, bwPx, 2);
      ctx.fillStyle = '#FFF3D1';
      ctx.beginPath();
      ctx.arc(vzX + 2 + bwPx, by, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    const fontSize = compact ? 10.5 : (isSnapshot ? 14 : 11.5);
    const pillH = compact ? 20 : (isSnapshot ? 26 : 22);
    const padX = compact ? 6 : (isSnapshot ? 10 : 8);
    const maxY = Math.max(topSafe + pillH, height - bottomSafe - pillH);
    const placed = [];

    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", "Noto Sans SC", sans-serif`;
    ctx.textBaseline = 'middle';

    function roundRect(x, y, w, h, r) {
      const rr = Math.min(r, h * 0.5, w * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.lineTo(x + w - rr, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
      ctx.lineTo(x + w, y + h - rr);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
      ctx.lineTo(x + rr, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
      ctx.lineTo(x, y + rr);
      ctx.quadraticCurveTo(x, y, x + rr, y);
      ctx.closePath();
    }

    function overlaps(x, y, w, h) {
      for (let i = 0; i < placed.length; i++) {
        const b = placed[i];
        if (x < b.x + b.w + 4 && x + w + 4 > b.x && y < b.y + b.h + 3 && y + h + 3 > b.y) return true;
      }
      return false;
    }

    function drawBadge(text, cx, cy, style) {
      const st = style || {};
      const bg = st.bg || 'rgba(18, 16, 30, 0.86)';
      const border = st.border || 'rgba(246, 185, 133, 0.48)';
      const fg = st.fg || '#FAF4EE';
      const dot = st.dot || null;

      const tw = ctx.measureText(text).width;
      const dotSpan = dot ? 10 : 0;
      const w = tw + padX * 2 + dotSpan;
      const h = pillH;
      const rx = clamp(cx - w * 0.5, 10, width - w - 10);
      let ry = clamp(cy - h * 0.5, topSafe, maxY);

      if (overlaps(rx, ry, w, h)) {
        const upY = ry - h - 5;
        const dnY = ry + h + 5;
        if (upY >= topSafe && !overlaps(rx, upY, w, h)) ry = upY;
        else if (dnY <= maxY && !overlaps(rx, dnY, w, h)) ry = dnY;
      }
      placed.push({ x: rx, y: ry, w, h });

      roundRect(rx, ry, w, h, 5);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.stroke();

      if (dot) {
        ctx.beginPath();
        ctx.arc(rx + padX + 3, ry + h * 0.5, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = dot;
        ctx.fill();
      }
      ctx.fillStyle = fg;
      ctx.fillText(text, rx + padX + dotSpan, ry + h * 0.5 + 0.5);
    }

    const vzLabel = `v(z) · ${cls}`;
    const vzPillW = ctx.measureText(vzLabel).width + 14;
    const vzPillH = compact ? 19 : (isSnapshot ? 24 : 20);
    const vzPillY = Math.max(topSafe, vzTopY - vzPillH - 6);
    placed.push({ x: vzX - 2, y: vzPillY, w: vzPillW, h: vzPillH });
    roundRect(vzX - 2, vzPillY, vzPillW, vzPillH, 4);
    ctx.fillStyle = 'rgba(18, 16, 30, 0.90)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 166, 91, 0.62)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#FCD38D';
    ctx.fillText(vzLabel, vzX + 5, vzPillY + vzPillH * 0.5 + 0.5);

    const pHeroTop = projectToScreen(heroBox.x, heroBox.topY + 0.35, heroBox.z, vpMat, width, height);
    if (pHeroTop) {
      const isDraggable = tm.type === 'peak' || tm.type === 'slope' || tm.type === 'offshore';
      const arrowHint = isDraggable && !isSnapshot ? ' ↔' : '';
      const isSurge = topoRes.eta >= 1.35;
      drawBadge(`η = ${topoRes.eta.toFixed(2)}${arrowHint}`, pHeroTop.x, pHeroTop.y - (compact ? 14 : 18), {
        bg: isSurge ? 'rgba(38, 16, 28, 0.90)' : 'rgba(20, 18, 34, 0.90)',
        border: isSurge ? 'rgba(249, 112, 104, 0.82)' : 'rgba(245, 166, 91, 0.78)',
        fg: '#FAF4EE',
        dot: isSurge ? '#F97068' : '#F5A65B'
      });
    }

    if (tm.type === 'peak' || tm.type === 'slope') {
      const pA = projectToScreen(tm.xA, tm.heightAt(tm.xA, 0) + 0.25, 0.9, vpMat, width, height);
      const pB = projectToScreen(tm.xB, tm.heightAt(tm.xB, 0) + 0.25, 1.3, vpMat, width, height);
      const pC = projectToScreen(tm.xC, tm.heightAt(tm.xC, 0) + 0.25, 0.9, vpMat, width, height);
      if (pA) drawBadge('A', pA.x, pA.y + 12, { dot: '#F5A65B' });
      if (pB) {
        drawBadge(isEn ? 'B Crest' : 'B 山顶', pB.x, pB.y + 16, {
          bg: 'rgba(38, 16, 28, 0.88)',
          border: 'rgba(249, 112, 104, 0.72)',
          fg: '#FFE8E6',
          dot: '#F97068'
        });
      }
      if (pC) drawBadge(tm.type === 'slope' ? 'C (4d)' : 'C', pC.x, pC.y + 12, { dot: '#F5A65B' });

      const arcX = mix(tm.xB, tm.xC, 0.55);
      const veilH = clamp(tm.peakHeight * 1.12, 2.0, 3.6);
      const pArc = projectToScreen(arcX, tm.heightAt(arcX, 0) + veilH + 0.35, 0, vpMat, width, height);
      if (pArc) {
        drawBadge(`2.5H = ${(2.5 * topoRes.H).toFixed(0)}m`, pArc.x, pArc.y - 8, {
          bg: 'rgba(18, 22, 34, 0.86)',
          border: 'rgba(79, 209, 197, 0.65)',
          fg: '#9BF0E6'
        });
      }
    } else if (tm.type === 'offshore') {
      const pCoast = projectToScreen(tm.coastX - 1.2, 1.1, 1.2, vpMat, width, height);
      const pIsl = projectToScreen(tm.islandX, tm.heightAt(tm.islandX, 0) - 0.1, 1.8, vpMat, width, height);
      if (pCoast) drawBadge(isEn ? 'Coastline' : '海岸线', pCoast.x, pCoast.y, { border: 'rgba(252, 211, 141, 0.62)', dot: '#FCD38D' });
      if (pIsl) drawBadge(`L = ${topoRes.distKm.toFixed(0)} km`, pIsl.x, pIsl.y + 12, { border: 'rgba(245, 166, 91, 0.72)', dot: '#F5A65B' });
    } else if (tm.type === 'basin') {
      const pB = projectToScreen(0, 0.2, 2.5, vpMat, width, height);
      if (pB) drawBadge(isEn ? 'Sheltered Basin' : '闭塞盆地 · 低速涡旋', pB.x, pB.y + 12, { border: 'rgba(79, 209, 197, 0.65)', fg: '#CCFBF1', dot: '#4FD1C5' });
    } else if (tm.type === 'gorge') {
      const pG = projectToScreen(0, 0.2, 2.2, vpMat, width, height);
      if (pG) {
        drawBadge(isEn ? 'Venturi Gorge' : '顺风向谷口 · 狭管加速', pG.x, pG.y + 12, {
          bg: 'rgba(38, 16, 28, 0.88)',
          border: 'rgba(249, 112, 104, 0.74)',
          fg: '#FFE8E6',
          dot: '#F97068'
        });
      }
    }

    ctx.restore();
  }

  function createStage(canvas, opts) {
    const safeOpts = opts || {};
    const mqlReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mqlReduce ? mqlReduce.matches : false;
    const onReduceChange = (e) => { reducedMotion = e.matches; };
    if (mqlReduce && mqlReduce.addEventListener) {
      mqlReduce.addEventListener('change', onReduceChange);
    }

    const isMobileInit = Math.min(window.innerWidth || 1280, window.innerHeight || 720) < 600;
    const capacity = isMobileInit ? 14000 : 28000;
    const density = isMobileInit ? 0.66 : 1.0;

    const cloud = new SplatCloud(capacity);
    const glRenderer = createWebGLRenderer(capacity);
    const fallbackCanvas = glRenderer ? null : document.createElement('canvas');

    const viewMat = new Float32Array(16);
    const projMat = new Float32Array(16);
    const vpMat = new Float32Array(16);

    let yaw = DEFAULT_YAW;
    let pitch = DEFAULT_PITCH;
    let zoom = DEFAULT_ZOOM;
    let targetYaw = DEFAULT_YAW;
    let targetPitch = DEFAULT_PITCH;
    let targetZoom = DEFAULT_ZOOM;

    let lastSortYaw = DEFAULT_YAW;
    let lastSortPitch = DEFAULT_PITCH;
    let needsSort = true;
    let lastCloudKey = '';
    let sceneInfo = null;
    let heroScreenBox = null;

    let rafId = 0;
    let time = 1.6;
    let lastTs = 0;
    let frameDirty = true;

    let dragMode = null;
    let activePointerId = null;
    let lastPtrX = 0;
    let lastPtrY = 0;
    let dragStartVal = 0;
    let dragStartScreenX = 0;
    let dragStartScreenY = 0;
    let dragAxisScreenX = 1;
    let dragAxisScreenY = 0;

    function computePixelDims(cssW, cssH) {
      const safeW = Math.max(280, cssW || 1280);
      const safeH = Math.max(200, cssH || 720);
      const aspect = safeW / safeH;
      if (aspect >= 1.1) {
        const clamped = clamp(aspect, 1.1, 2.35);
        return { pw: 448, ph: Math.round(clamp(448 / clamped, 192, 360)), isPortrait: false };
      }
      const clamped = clamp(aspect, 0.42, 1.1);
      return { pw: 224, ph: Math.round(clamp(224 / clamped, 210, 496)), isPortrait: true };
    }

    function computeCamera(cssW, cssH, isPortrait, isSnapshot) {
      const aspect = cssW / Math.max(1, cssH);
      const dist = (isPortrait ? clamp(26.5 / Math.max(aspect, 0.44), 48, 62) : 30.5) / zoom;
      const lookY = isSnapshot ? 1.15 : (isPortrait ? 1.15 : 1.05);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const eye = [
        Math.sin(yaw) * cp * dist,
        lookY + sp * dist,
        Math.cos(yaw) * cp * dist
      ];
      mat4LookAt(viewMat, eye, [0, lookY, 0]);
      mat4Perspective(projMat, FOV_RAD, aspect, 0.5, 140);
      mat4Mul(vpMat, projMat, viewMat);
      return eye;
    }

    function computeCloudKey(s, moodBucket) {
      const t = (s && s.topo) || {};
      const sv = (s && s.shapeVisual) || {};
      const sp = sv.params || {};
      return [
        s && s.roughness, s && s.sceneMood, moodBucket,
        s && s.H_bldg, s && s.B, s && s.z,
        t.type, t.H, t.tanAlpha, t.pos, t.basinEta, t.gorgeEta, t.seaDistKm,
        sv.id, sp.alpha, sp.fl, sp.db, sp.hd, sp.h1h, sp.ah, sp.beta,
        sp.openPct, sp.variant, sp.layout, sp.sd, sp.phi, sp.n, sp.shape
      ].join('|');
    }

    function updateHeroScreenBox(cssW, cssH) {
      if (!sceneInfo || !sceneInfo.heroBox) {
        heroScreenBox = null;
        return;
      }
      const hb = sceneInfo.heroBox;
      const pts = [
        projectToScreen(hb.x - hb.w * 0.6, hb.y, hb.z - hb.d * 0.6, vpMat, cssW, cssH),
        projectToScreen(hb.x + hb.w * 0.6, hb.y, hb.z + hb.d * 0.6, vpMat, cssW, cssH),
        projectToScreen(hb.x - hb.w * 0.6, hb.topY, hb.z + hb.d * 0.6, vpMat, cssW, cssH),
        projectToScreen(hb.x + hb.w * 0.6, hb.topY, hb.z - hb.d * 0.6, vpMat, cssW, cssH)
      ];
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let i = 0; i < pts.length; i++) {
        if (!pts[i]) continue;
        if (pts[i].x < x0) x0 = pts[i].x;
        if (pts[i].y < y0) y0 = pts[i].y;
        if (pts[i].x > x1) x1 = pts[i].x;
        if (pts[i].y > y1) y1 = pts[i].y;
      }
      if (x0 < x1 && y0 < y1) {
        heroScreenBox = { x0: x0 - 22, y0: y0 - 22, x1: x1 + 22, y1: y1 + 22 };
      } else {
        heroScreenBox = null;
      }
    }

    function ensureCloud(s, animT) {
      const moodName = (s && s.sceneMood) || 'sunset';
      const moodBucket = moodName === 'cycle' ? Math.floor((animT * 0.065) * 6) : 0;
      const key = computeCloudKey(s, moodBucket);
      const mood = resolveMood(moodName, animT);
      if (key !== lastCloudKey || !sceneInfo) {
        lastCloudKey = key;
        sceneInfo = buildSceneCloud(cloud, s, mood, density);
        if (glRenderer) {
          glRenderer.uploadCloud(cloud);
        }
        needsSort = true;
        frameDirty = true;
      }
      return mood;
    }

    function renderFrameTo(targetCtx, cssW, cssH, dpr, s, animT, isSnapshot) {
      const mood = ensureCloud(s, animT);
      const dims = isSnapshot ? { pw: 448, ph: 252, isPortrait: false } : computePixelDims(cssW, cssH);
      const eye = computeCamera(cssW, cssH, dims.isPortrait, isSnapshot);
      if (!isSnapshot) updateHeroScreenBox(cssW, cssH);

      const w0 = Number((s && s.w0) || 0.45);
      const windSpeed = clamp(0.65 + w0 * 0.85, 0.5, 2.4);

      if (glRenderer) {
        const camMoved = Math.abs(yaw - lastSortYaw) > 0.004 || Math.abs(pitch - lastSortPitch) > 0.004;
        if (needsSort || camMoved || isSnapshot) {
          glRenderer.sortBackToFront(cloud, viewMat);
          lastSortYaw = yaw;
          lastSortPitch = pitch;
          needsSort = false;
        }
        glRenderer.render(dims.pw, dims.ph, viewMat, projMat, vpMat, eye, mood, animT, windSpeed);
      } else {
        renderFallback2D(fallbackCanvas, dims.pw, dims.ph, cloud, vpMat, mood);
      }

      targetCtx.save();
      targetCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      targetCtx.imageSmoothingEnabled = false;
      targetCtx.drawImage(glRenderer ? glRenderer.glCanvas : fallbackCanvas, 0, 0, cssW, cssH);
      drawHudOverlay(targetCtx, cssW, cssH, s, sceneInfo, vpMat, isSnapshot);
      targetCtx.restore();
    }

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = clamp((ts - lastTs) / 1000, 0, 0.05);
      lastTs = ts;
      if (!reducedMotion) time += dt;

      const damp = reducedMotion ? 1 : Math.min(1, dt * 11);
      const camMoving = Math.abs(targetYaw - yaw) > 0.0005 || Math.abs(targetPitch - pitch) > 0.0005 || Math.abs(targetZoom - zoom) > 0.0005;
      yaw += (targetYaw - yaw) * damp;
      pitch += (targetPitch - pitch) * damp;
      zoom += (targetZoom - zoom) * damp;

      const s = safeOpts.getState ? safeOpts.getState() : {};
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(280, rect.width || canvas.clientWidth || window.innerWidth || 1280);
      const cssH = Math.max(200, rect.height || canvas.clientHeight || window.innerHeight || 720);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      const resized = canvas.width !== targetW || canvas.height !== targetH;
      if (resized) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const moodName = (s && s.sceneMood) || 'sunset';
      const moodBucket = moodName === 'cycle' ? Math.floor((time * 0.065) * 6) : 0;
      const keyChanged = computeCloudKey(s, moodBucket) !== lastCloudKey;

      if (!reducedMotion || resized || camMoving || keyChanged || frameDirty) {
        frameDirty = false;
        const ctx = canvas.getContext('2d');
        renderFrameTo(ctx, cssW, cssH, dpr, s, time, false);
      }

      rafId = window.requestAnimationFrame(tick);
    }

    function pointerInHeroBox(e) {
      if (!heroScreenBox) return false;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      return px >= heroScreenBox.x0 && px <= heroScreenBox.x1 && py >= heroScreenBox.y0 && py <= heroScreenBox.y1;
    }

    function updateCursor(e) {
      if (dragMode === 'hero') {
        canvas.style.cursor = 'ew-resize';
        return;
      }
      if (dragMode === 'orbit') {
        canvas.style.cursor = 'grabbing';
        return;
      }
      const s = safeOpts.getState ? safeOpts.getState() : {};
      const type = s && s.topo && s.topo.type;
      const canSlide = type === 'peak' || type === 'slope' || type === 'offshore';
      if (canSlide && e && pointerInHeroBox(e)) {
        canvas.style.cursor = 'ew-resize';
      } else {
        canvas.style.cursor = 'grab';
      }
    }

    const onPointerDown = (e) => {
      if (activePointerId !== null) return;
      activePointerId = e.pointerId;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}

      const s = safeOpts.getState ? safeOpts.getState() : {};
      const type = s && s.topo && s.topo.type;
      const canSlide = type === 'peak' || type === 'slope' || type === 'offshore';
      if (canSlide && pointerInHeroBox(e) && sceneInfo) {
        dragMode = 'hero';
        dragStartVal = type === 'offshore'
          ? Number((s.topo && s.topo.seaDistKm != null) ? s.topo.seaDistKm : 50)
          : Number((s.topo && s.topo.pos != null) ? s.topo.pos : 0);
        dragStartScreenX = e.clientX;
        dragStartScreenY = e.clientY;
        const rect = canvas.getBoundingClientRect();
        const hb = sceneInfo.heroBox;
        const p0 = projectToScreen(hb.x, hb.y, hb.z, vpMat, rect.width || 1280, rect.height || 720);
        const p1 = projectToScreen(hb.x + 1, hb.y, hb.z, vpMat, rect.width || 1280, rect.height || 720);
        if (p0 && p1) {
          dragAxisScreenX = p1.x - p0.x;
          dragAxisScreenY = p1.y - p0.y;
        } else {
          dragAxisScreenX = 40;
          dragAxisScreenY = 0;
        }
      } else {
        dragMode = 'orbit';
      }
      updateCursor(e);
    };

    const onPointerMove = (e) => {
      if (activePointerId !== e.pointerId) {
        if (!dragMode) updateCursor(e);
        return;
      }
      if (dragMode === 'orbit') {
        const dx = e.clientX - lastPtrX;
        const dy = e.clientY - lastPtrY;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
        targetYaw -= dx * 0.0068;
        targetPitch = clamp(targetPitch + dy * 0.0056, MIN_PITCH, MAX_PITCH);
        frameDirty = true;
      } else if (dragMode === 'hero' && sceneInfo) {
        const s = safeOpts.getState ? safeOpts.getState() : {};
        const type = s && s.topo && s.topo.type;
        const dx = e.clientX - dragStartScreenX;
        const dy = e.clientY - dragStartScreenY;
        const axisLen2 = Math.max(16, dragAxisScreenX * dragAxisScreenX + dragAxisScreenY * dragAxisScreenY);
        const deltaWorldX = (dx * dragAxisScreenX + dy * dragAxisScreenY) / axisLen2;
        const tm = sceneInfo.tm;
        if ((type === 'peak' || type === 'slope') && safeOpts.onDragPosition) {
          const baseWorldX = tm.posToX(dragStartVal);
          const nextPos = Math.round(clamp(tm.xToPos(baseWorldX + deltaWorldX), -1.15, 1.15) * 20) / 20;
          safeOpts.onDragPosition(nextPos);
        } else if (type === 'offshore' && safeOpts.onDragSeaDist) {
          const baseWorldX = mix(tm.minIx, tm.maxIx, dragStartVal / 120);
          const km = tm.xToDistKm(baseWorldX + deltaWorldX);
          safeOpts.onDragSeaDist(km);
        }
      }
    };

    const endDrag = (e) => {
      if (e && activePointerId !== null && e.pointerId !== activePointerId) return;
      if (activePointerId !== null) {
        try { canvas.releasePointerCapture(activePointerId); } catch (_) {}
      }
      activePointerId = null;
      dragMode = null;
      updateCursor(e);
    };

    const onWheel = (e) => {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.0011);
      targetZoom = clamp(targetZoom * factor, MIN_ZOOM, MAX_ZOOM);
      frameDirty = true;
    };

    const onPointerLeave = () => {
      if (!dragMode) canvas.style.cursor = 'grab';
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    const initState = safeOpts.getState ? safeOpts.getState() : {};
    const rect = canvas.getBoundingClientRect();
    const cw = Math.max(280, rect.width || 1280);
    const ch = Math.max(200, rect.height || 720);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    renderFrameTo(canvas.getContext('2d'), cw, ch, dpr, initState, time, false);

    rafId = window.requestAnimationFrame(tick);

    return {
      resetView() {
        targetYaw = DEFAULT_YAW;
        targetPitch = DEFAULT_PITCH;
        targetZoom = DEFAULT_ZOOM;
        frameDirty = true;
      },
      destroy() {
        if (rafId) window.cancelAnimationFrame(rafId);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', endDrag);
        canvas.removeEventListener('pointercancel', endDrag);
        canvas.removeEventListener('pointerleave', onPointerLeave);
        canvas.removeEventListener('wheel', onWheel);
        if (mqlReduce && mqlReduce.removeEventListener) {
          mqlReduce.removeEventListener('change', onReduceChange);
        }
        if (glRenderer) glRenderer.destroy();
      },
      snapshotPixelCanvas() {
        const s = safeOpts.getState ? safeOpts.getState() : {};
        const snapW = 1152;
        const snapH = 648;
        const snap = document.createElement('canvas');
        snap.width = snapW;
        snap.height = snapH;
        const sctx = snap.getContext('2d');
        renderFrameTo(sctx, snapW, snapH, 1, s, time, true);
        return snap;
      }
    };
  }

  root.GBWind = root.GBWind || {};
  root.GBWind.TERRAIN_STAGE = {
    createStage,
    _inspect: {
      SHAPE_BUILDERS,
      SplatCloud,
      resolveMood,
      buildSceneCloud
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

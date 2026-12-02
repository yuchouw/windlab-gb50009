/**
 * GB 50009-2012 WINDLAB — Three.js Architectural Maquette (Swiss Daylight)
 * Precision parametric triangle meshes, PCF soft shadows, planar FBO water reflections,
 * smooth 3D ribbon wind streamlines, and interactive terrain/structure manipulation.
 */
import * as THREE from '../vendor/three/three.module.min.js';

const root = typeof globalThis !== 'undefined' ? globalThis : window;
const ROUGHNESS_ALPHA = { A: 0.12, B: 0.15, C: 0.22, D: 0.30 };

const DEFAULT_YAW = -0.56;
const DEFAULT_PITCH = 0.44;
const DEFAULT_ZOOM = 1.0;
const MIN_PITCH = 14 * Math.PI / 180;
const MAX_PITCH = 56 * Math.PI / 180;
const MIN_ZOOM = 0.68;
const MAX_ZOOM = 1.85;
const FOV_DEG = 26;

const HALF_X = 8.2;
const HALF_Z = 5.8;
const SLAB_BOT = -2.1;
const WATER_Y = 0.04;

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

// ============================================================
// SWISS DAYLIGHT STUDIO LIGHTING PRESETS
// ============================================================
const MOOD_PRESETS = {
  // Default: Swiss Morning Studio Daylight
  sunset: {
    bgTop: '#F3F2EE',
    bgBot: '#E5E2DA',
    fogColor: '#ECEAE3',
    sunColor: '#FFF9F0',
    sunIntensity: 2.1,
    sunPos: [15, 22, 14],
    hemiSky: '#F8FBFF',
    hemiGround: '#D6D1C7',
    hemiIntensity: 1.08,
    rimColor: '#DCE8F5',
    rimIntensity: 0.48,
    waterShallow: '#9BB1C0',
    waterDeep: '#6A8396',
    waterSkyTint: '#DCE6F0',
    reflStrength: 0.72
  },
  // Diffused Overcast Gallery Light
  sunrise: {
    bgTop: '#F5F5F3',
    bgBot: '#E8E7E3',
    fogColor: '#EFEFED',
    sunColor: '#FFFFFF',
    sunIntensity: 1.55,
    sunPos: [10, 26, 16],
    hemiSky: '#FFFFFF',
    hemiGround: '#DCDBD6',
    hemiIntensity: 1.32,
    rimColor: '#E8EEF5',
    rimIntensity: 0.42,
    waterShallow: '#A6B8C4',
    waterDeep: '#7A90A0',
    waterSkyTint: '#E6ECEF',
    reflStrength: 0.68
  },
  // Late Afternoon Architectural Drafting Sun (long crisp shadows)
  lantern: {
    bgTop: '#EFECE5',
    bgBot: '#DDD6C9',
    fogColor: '#E7E1D6',
    sunColor: '#FFEAD0',
    sunIntensity: 2.4,
    sunPos: [-18, 13.5, 13],
    hemiSky: '#EAF0F8',
    hemiGround: '#CFC6B8',
    hemiIntensity: 0.96,
    rimColor: '#D4E2F2',
    rimIntensity: 0.55,
    waterShallow: '#8FA5B5',
    waterDeep: '#5C7488',
    waterSkyTint: '#E8DFD2',
    reflStrength: 0.78
  }
};

function lerpHex(hexA, hexB, t) {
  const cA = new THREE.Color(hexA);
  const cB = new THREE.Color(hexB);
  return cA.lerp(cB, t);
}

function resolveStudioLight(moodName, animT) {
  if (moodName === 'cycle') {
    const u = ((animT * 0.05) % 3 + 3) % 3;
    const keys = ['sunset', 'sunrise', 'lantern'];
    const i0 = Math.floor(u) % 3;
    const i1 = (i0 + 1) % 3;
    const f = smoothstep(0, 1, u - Math.floor(u));
    const a = MOOD_PRESETS[keys[i0]];
    const b = MOOD_PRESETS[keys[i1]];
    return {
      bgTop: lerpHex(a.bgTop, b.bgTop, f),
      bgBot: lerpHex(a.bgBot, b.bgBot, f),
      fogColor: lerpHex(a.fogColor, b.fogColor, f),
      sunColor: lerpHex(a.sunColor, b.sunColor, f),
      sunIntensity: mix(a.sunIntensity, b.sunIntensity, f),
      sunPos: [
        mix(a.sunPos[0], b.sunPos[0], f),
        mix(a.sunPos[1], b.sunPos[1], f),
        mix(a.sunPos[2], b.sunPos[2], f)
      ],
      hemiSky: lerpHex(a.hemiSky, b.hemiSky, f),
      hemiGround: lerpHex(a.hemiGround, b.hemiGround, f),
      hemiIntensity: mix(a.hemiIntensity, b.hemiIntensity, f),
      rimColor: lerpHex(a.rimColor, b.rimColor, f),
      rimIntensity: mix(a.rimIntensity, b.rimIntensity, f),
      waterShallow: lerpHex(a.waterShallow, b.waterShallow, f),
      waterDeep: lerpHex(a.waterDeep, b.waterDeep, f),
      waterSkyTint: lerpHex(a.waterSkyTint, b.waterSkyTint, f),
      reflStrength: mix(a.reflStrength, b.reflStrength, f)
    };
  }
  const p = MOOD_PRESETS[moodName] || MOOD_PRESETS.sunset;
  return {
    bgTop: new THREE.Color(p.bgTop),
    bgBot: new THREE.Color(p.bgBot),
    fogColor: new THREE.Color(p.fogColor),
    sunColor: new THREE.Color(p.sunColor),
    sunIntensity: p.sunIntensity,
    sunPos: p.sunPos.slice(),
    hemiSky: new THREE.Color(p.hemiSky),
    hemiGround: new THREE.Color(p.hemiGround),
    hemiIntensity: p.hemiIntensity,
    rimColor: new THREE.Color(p.rimColor),
    rimIntensity: p.rimIntensity,
    waterShallow: new THREE.Color(p.waterShallow),
    waterDeep: new THREE.Color(p.waterDeep),
    waterSkyTint: new THREE.Color(p.waterSkyTint),
    reflStrength: p.reflStrength
  };
}

// ============================================================
// ANALYTICAL GB 50009 TERRAIN HEIGHTFIELD MODEL
// ============================================================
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
      type, cls, hasWater: false, peakHeight, xA, xB, xC,
      heightAt(x, z) {
        const ridgeZ = 1.0 - 0.13 * (z / HALF_Z) * (z / HALF_Z);
        const micro = Math.sin(x * 1.05 + z * 0.85) * 0.055 + Math.cos(x * 1.9 - z * 1.4) * 0.03;
        if (x <= xA || x >= xC) return micro * 0.45;
        let sVal = 0;
        if (x <= xB) {
          const t = (x - xA) / (xB - xA);
          sVal = t < 0.88 ? t / 0.94 : 1 - (1 - t) * (1 - t) * 4.2;
        } else {
          const t = (x - xB) / (xC - xB);
          sVal = t > 0.12 ? (1 - t) / 0.94 : 1 - t * t * 4.2;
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
      type, cls, hasWater: false, peakHeight: peakHeight * 0.88, xA, xB, xC,
      heightAt(x, z) {
        const h = peakHeight * 0.88;
        const micro = Math.sin(x * 1.0 + z * 1.1) * 0.045;
        const zRim = 1.0 - 0.09 * (z / HALF_Z) * (z / HALF_Z);
        if (x <= xA) return micro * 0.4;
        if (x <= xB) {
          const t = (x - xA) / (xB - xA);
          return smoothstep(0, 1, t) * h * zRim + micro;
        }
        return h * zRim + micro * 0.5;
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
    const rimH = 2.75;
    return {
      type, cls, hasWater: false, peakHeight: rimH, xA: -4.8, xB: 0, xC: 4.8,
      heightAt(x, z) {
        const dx = x / 4.4;
        const dz = z / 3.8;
        const r = Math.hypot(dx, dz * 0.86);
        const bowl = smoothstep(0.60, 1.36, r);
        const backBias = z < -1.2 ? smoothstep(-1.2, -5.2, z) * 0.5 : 0;
        const micro = Math.sin(x * 1.1 - z * 0.95) * 0.06;
        return clamp(bowl + backBias * 0.45, 0, 1.15) * rimH - 0.30 + micro;
      },
      posToX() { return 0; },
      xToPos() { return 0; }
    };
  }

  if (type === 'gorge') {
    const wallH = 3.45;
    return {
      type, cls, hasWater: false, peakHeight: wallH, xA: -3.5, xB: 0, xC: 3.5,
      heightAt(x, z) {
        const throat = 1.68 + 0.52 * (x / HALF_X) * (x / HALF_X);
        const az = Math.abs(z);
        if (az < throat) return -0.18 + Math.sin(x * 0.8) * 0.03;
        const t = smoothstep(throat, HALF_Z - 0.35, az);
        const crag = Math.sin(x * 1.3 + z * 1.8) * 0.10;
        return -0.18 + t * wallH * (1.0 - 0.12 * Math.abs(x) / HALF_X) + crag;
      },
      posToX() { return 0; },
      xToPos() { return 0; }
    };
  }

  if (type === 'offshore') {
    const distKm = clamp(Number(topo.seaDistKm != null ? topo.seaDistKm : 50), 0, 120);
    const coastX = -4.9;
    const minIx = -2.1;
    const maxIx = 4.9;
    const islandX = mix(minIx, maxIx, distKm / 120);
    const islandR = 1.9;
    return {
      type, cls: 'A', hasWater: true, waterStartX: coastX - 0.15,
      peakHeight: 0.85, xA: coastX, xB: islandX, xC: maxIx,
      coastX, islandX, islandR, minIx, maxIx, distKm,
      heightAt(x, z) {
        if (x < coastX - 0.35) return 0.62 + Math.sin(z * 1.1) * 0.03;
        if (x < coastX + 0.45) {
          const t = (x - (coastX - 0.35)) / 0.80;
          return mix(0.62, -0.52, smoothstep(0, 1, t));
        }
        const di = Math.hypot(x - islandX, z * 1.12);
        if (di < islandR) {
          const u = di / islandR;
          // Flat architectural plinth top on the island for clean building contact
          const plateau = 1.0 - smoothstep(0.55, 1.0, u);
          return -0.52 + 0.94 * plateau;
        }
        return -0.52;
      },
      posToX() { return islandX; },
      xToDistKm(x) {
        return Math.round(clamp(((x - minIx) / (maxIx - minIx)) * 120, 0, 115));
      }
    };
  }

  // Flat terrain (Roughness A has crisp architectural waterfront quay + reflective water)
  const isCoastA = cls === 'A';
  const quayX = 1.05;
  return {
    type: 'flat', cls, hasWater: isCoastA, waterStartX: quayX - 0.05, quayX,
    peakHeight: 0, xA: -4.2, xB: isCoastA ? -0.35 : 0, xC: 4.2,
    heightAt(x, z) {
      if (cls === 'B') return Math.sin(x * 0.42) * Math.cos(z * 0.48) * 0.12;
      if (isCoastA) {
        if (x <= quayX - 0.12) return 0.38;
        if (x < quayX + 0.22) {
          const t = (x - (quayX - 0.12)) / 0.34;
          return mix(0.38, -0.52, smoothstep(0, 1, t));
        }
        return -0.52;
      }
      return 0;
    },
    posToX() { return isCoastA ? -0.35 : 0; },
    xToPos() { return 0; }
  };
}

// ============================================================
// PROCEDURAL STUDIO ENVIRONMENT MAP (PMREM)
// ============================================================
function createStudioEnvTexture(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#EAE8E2');

  // Overhead softbox
  const softboxMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', side: THREE.DoubleSide });
  const topBox = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), softboxMat);
  topBox.position.set(0, 10, 0);
  topBox.rotation.x = Math.PI / 2;
  envScene.add(topBox);

  // Warm side bounce card
  const warmMat = new THREE.MeshBasicMaterial({ color: '#FFF5E6', side: THREE.DoubleSide });
  const sideCard = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), warmMat);
  sideCard.position.set(11, 4, 8);
  sideCard.lookAt(0, 0, 0);
  envScene.add(sideCard);

  // Cool sky fill card
  const coolMat = new THREE.MeshBasicMaterial({ color: '#DCE9F6', side: THREE.DoubleSide });
  const fillCard = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), coolMat);
  fillCard.position.set(-11, 5, -6);
  fillCard.lookAt(0, 0, 0);
  envScene.add(fillCard);

  // Ground bounce
  const groundMat = new THREE.MeshBasicMaterial({ color: '#D4CFC5', side: THREE.DoubleSide });
  const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), groundMat);
  groundPlane.position.set(0, -6, 0);
  groundPlane.rotation.x = -Math.PI / 2;
  envScene.add(groundPlane);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  topBox.geometry.dispose(); softboxMat.dispose();
  sideCard.geometry.dispose(); warmMat.dispose();
  fillCard.geometry.dispose(); coolMat.dispose();
  groundPlane.geometry.dispose(); groundMat.dispose();
  return rt;
}

// ============================================================
// TERRAIN HEIGHTFIELD & ARCHITECTURAL PLINTH MESH BUILDER
// ============================================================
function buildTerrainGroup(tm, mats) {
  const group = new THREE.Group();
  const segX = 112;
  const segZ = 80;
  const cols = segX + 1;
  const rows = segZ + 1;

  // Top continuous heightfield
  const topGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(cols * rows * 3);
  const colors = new Float32Array(cols * rows * 3);
  const indices = [];

  const cBase = new THREE.Color('#E9E6DE');
  const cMid = new THREE.Color('#E1DDD3');
  const cHigh = new THREE.Color('#D7D2C6');
  const cSeaBed = new THREE.Color('#BCC5CB');
  const cContour = new THREE.Color('#CBC5B9');
  const tmpC = new THREE.Color();

  for (let iz = 0; iz < rows; iz++) {
    const vz = iz / segZ;
    const z = mix(-HALF_Z, HALF_Z, vz);
    for (let ix = 0; ix < cols; ix++) {
      const vx = ix / segX;
      const x = mix(-HALF_X, HALF_X, vx);
      const y = tm.heightAt(x, z);
      const idx = iz * cols + ix;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      if (tm.hasWater && y < WATER_Y - 0.02) {
        const d = clamp((WATER_Y - y) / 0.6, 0, 1);
        tmpC.copy(cBase).lerp(cSeaBed, d);
      } else {
        const hNorm = clamp((y + 0.2) / 3.4, 0, 1);
        tmpC.copy(cBase).lerp(hNorm > 0.5 ? cHigh : cMid, hNorm > 0.5 ? (hNorm - 0.5) * 2 : hNorm * 2);
        // Subtle architectural topographic contour bands (CNC plaster maquette feel)
        if (tm.type !== 'flat' && y > 0.08) {
          const step = 0.42;
          const frac = ((y % step) + step) % step;
          const lineFactor = 1.0 - smoothstep(0.0, 0.032, Math.min(frac, step - frac));
          tmpC.lerp(cContour, lineFactor * 0.38);
        }
      }
      colors[idx * 3] = tmpC.r;
      colors[idx * 3 + 1] = tmpC.g;
      colors[idx * 3 + 2] = tmpC.b;
    }
  }

  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * cols + ix;
      const b = a + 1;
      const c = (iz + 1) * cols + ix;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  topGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  topGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  topGeo.setIndex(indices);
  topGeo.computeVertexNormals();

  const topMesh = new THREE.Mesh(topGeo, mats.terrainTop);
  topMesh.receiveShadow = true;
  topMesh.castShadow = true;
  group.add(topMesh);

  // Clean architectural maquette cutaway side walls
  const sidePos = [];
  const sideNorm = [];
  const sideCols = [];
  const cSkirtTop = new THREE.Color('#DDD9CF');
  const cSkirtBot = new THREE.Color('#CFCAC0');

  function pushQuad(p0, p1, p2, p3, nx, ny, nz) {
    // 2 triangles: p0-p1-p2, p0-p2-p3
    const pts = [p0, p1, p2, p0, p2, p3];
    const isTop = [true, true, false, true, false, false];
    for (let i = 0; i < 6; i++) {
      sidePos.push(pts[i][0], pts[i][1], pts[i][2]);
      sideNorm.push(nx, ny, nz);
      const col = isTop[i] ? cSkirtTop : cSkirtBot;
      sideCols.push(col.r, col.g, col.b);
    }
  }

  // Front edge (+HALF_Z, normal 0,0,1)
  for (let ix = 0; ix < segX; ix++) {
    const x0 = mix(-HALF_X, HALF_X, ix / segX);
    const x1 = mix(-HALF_X, HALF_X, (ix + 1) / segX);
    const y0 = tm.heightAt(x0, HALF_Z);
    const y1 = tm.heightAt(x1, HALF_Z);
    pushQuad([x0, y0, HALF_Z], [x1, y1, HALF_Z], [x1, SLAB_BOT, HALF_Z], [x0, SLAB_BOT, HALF_Z], 0, 0, 1);
  }
  // Back edge (-HALF_Z, normal 0,0,-1)
  for (let ix = 0; ix < segX; ix++) {
    const x0 = mix(-HALF_X, HALF_X, ix / segX);
    const x1 = mix(-HALF_X, HALF_X, (ix + 1) / segX);
    const y0 = tm.heightAt(x0, -HALF_Z);
    const y1 = tm.heightAt(x1, -HALF_Z);
    pushQuad([x1, y1, -HALF_Z], [x0, y0, -HALF_Z], [x0, SLAB_BOT, -HALF_Z], [x1, SLAB_BOT, -HALF_Z], 0, 0, -1);
  }
  // Right edge (+HALF_X, normal 1,0,0)
  for (let iz = 0; iz < segZ; iz++) {
    const z0 = mix(-HALF_Z, HALF_Z, iz / segZ);
    const z1 = mix(-HALF_Z, HALF_Z, (iz + 1) / segZ);
    const y0 = tm.heightAt(HALF_X, z0);
    const y1 = tm.heightAt(HALF_X, z1);
    pushQuad([HALF_X, y1, z1], [HALF_X, y0, z0], [HALF_X, SLAB_BOT, z0], [HALF_X, SLAB_BOT, z1], 1, 0, 0);
  }
  // Left edge (-HALF_X, normal -1,0,0)
  for (let iz = 0; iz < segZ; iz++) {
    const z0 = mix(-HALF_Z, HALF_Z, iz / segZ);
    const z1 = mix(-HALF_Z, HALF_Z, (iz + 1) / segZ);
    const y0 = tm.heightAt(-HALF_X, z0);
    const y1 = tm.heightAt(-HALF_X, z1);
    pushQuad([-HALF_X, y0, z0], [-HALF_X, y1, z1], [-HALF_X, SLAB_BOT, z1], [-HALF_X, SLAB_BOT, z0], -1, 0, 0);
  }

  const sideGeo = new THREE.BufferGeometry();
  sideGeo.setAttribute('position', new THREE.Float32BufferAttribute(sidePos, 3));
  sideGeo.setAttribute('normal', new THREE.Float32BufferAttribute(sideNorm, 3));
  sideGeo.setAttribute('color', new THREE.Float32BufferAttribute(sideCols, 3));
  const sideMesh = new THREE.Mesh(sideGeo, mats.plinthSide);
  sideMesh.receiveShadow = true;
  group.add(sideMesh);

  // Subtle architectural base hairline frame at SLAB_BOT
  const basePts = [
    new THREE.Vector3(-HALF_X, SLAB_BOT, -HALF_Z),
    new THREE.Vector3(HALF_X, SLAB_BOT, -HALF_Z),
    new THREE.Vector3(HALF_X, SLAB_BOT, HALF_Z),
    new THREE.Vector3(-HALF_X, SLAB_BOT, HALF_Z),
    new THREE.Vector3(-HALF_X, SLAB_BOT, -HALF_Z)
  ];
  const baseLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(basePts), mats.plinthLine);
  group.add(baseLine);

  // Crisp studio plinth shadow catcher underneath the model
  const shadowPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(HALF_X * 2.55, HALF_Z * 2.65),
    mats.studioFloor
  );
  shadowPlate.rotation.x = -Math.PI / 2;
  shadowPlate.position.y = SLAB_BOT - 0.01;
  shadowPlate.receiveShadow = true;
  group.add(shadowPlate);

  // Quay coping beam along waterfront for Roughness A or offshore coast
  if (tm.type === 'flat' && tm.cls === 'A') {
    const coping = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, HALF_Z * 2), mats.trimMetal);
    coping.position.set(tm.quayX - 0.16, 0.42, 0);
    coping.castShadow = true;
    coping.receiveShadow = true;
    group.add(coping);
  } else if (tm.type === 'offshore') {
    const coping = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, HALF_Z * 2), mats.trimMetal);
    coping.position.set(tm.coastX - 0.35, 0.65, 0);
    coping.castShadow = true;
    coping.receiveShadow = true;
    group.add(coping);
  }

  // Subtle architectural grid lines on flat C/D urban sites
  if (tm.type === 'flat' && (tm.cls === 'C' || tm.cls === 'D')) {
    const gridPts = [];
    for (let gx = -HALF_X + 1.0; gx < HALF_X; gx += 1.6) {
      gridPts.push(new THREE.Vector3(gx, 0.008, -HALF_Z), new THREE.Vector3(gx, 0.008, HALF_Z));
    }
    for (let gz = -HALF_Z + 0.8; gz < HALF_Z; gz += 1.6) {
      gridPts.push(new THREE.Vector3(-HALF_X, 0.008, gz), new THREE.Vector3(HALF_X, 0.008, gz));
    }
    const gridGeo = new THREE.BufferGeometry().setFromPoints(gridPts);
    group.add(new THREE.LineSegments(gridGeo, mats.siteGridLine));
  }

  return group;
}

// ============================================================
// CONTEXT SURROUNDINGS (SCALE MODEL GHOST MASSING & TREES)
// ============================================================
function buildContextGroup(tm, heroX, heroZ, heroClearR, mats) {
  const group = new THREE.Group();
  const boxes = [];
  const cls = tm.cls;

  if (tm.type === 'offshore') {
    // Minimal lighthouse landmark on distant mainland coast
    const lhX = tm.coastX - 1.5;
    const lhZ = -2.2;
    const lhY = tm.heightAt(lhX, lhZ);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.35, 16), mats.ghostBlock);
    tower.position.set(lhX, lhY + 0.675, lhZ);
    tower.castShadow = true;
    tower.receiveShadow = true;
    group.add(tower);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 16), mats.accentRoof);
    cap.position.set(lhX, lhY + 1.46, lhZ);
    cap.castShadow = true;
    group.add(cap);
    return { group, boxes };
  }

  if (cls === 'C' || cls === 'D') {
    // Architectural ghost massing blocks (like urban white-card context models)
    const count = cls === 'D' ? 28 : 18;
    let placed = 0;
    for (let i = 0; i < count * 3 && placed < count; i++) {
      const gx = mix(-HALF_X + 1.1, HALF_X - 1.1, hash1(i * 19.3 + 7.1));
      const gz = mix(-HALF_Z + 0.9, HALF_Z - 0.9, hash1(i * 37.7 + 3.4));
      if (Math.hypot(gx - heroX, gz - heroZ) < heroClearR + 1.15) continue;
      if (Math.abs(gz) < 1.35 && gx < heroX + 0.8) continue; // Keep windward sightline clean
      if (tm.hasWater && gx > tm.waterStartX - 0.9) continue;

      const bw = mix(0.65, cls === 'D' ? 1.15 : 1.35, hash1(i * 53.1));
      const bd = mix(0.65, cls === 'D' ? 1.15 : 1.25, hash1(i * 71.9));
      const bh = cls === 'D'
        ? mix(1.0, 2.85, hash1(i * 89.3))
        : mix(0.55, 1.35, hash1(i * 89.3));
      const gy = tm.heightAt(gx, gz);
      const boxGeo = new THREE.BoxGeometry(bw, bh, bd);
      const mesh = new THREE.Mesh(boxGeo, mats.ghostBlock);
      mesh.position.set(gx, gy + bh * 0.5 - 0.04, gz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(boxGeo, 25), mats.ghostEdge);
      edges.position.copy(mesh.position);
      group.add(edges);
      boxes.push({ x: gx, y: gy, z: gz, w: bw, h: bh, d: bd });
      placed++;
    }
    return { group, boxes };
  }

  if (cls === 'B') {
    // Minimal architectural maquette trees (smooth plaster-sage cones on delicate pins)
    const treeCount = 24;
    const coneGeo = new THREE.ConeGeometry(0.22, 0.62, 12);
    const stemGeo = new THREE.CylinderGeometry(0.025, 0.03, 0.24, 6);
    for (let i = 0; i < treeCount; i++) {
      const tx = mix(-HALF_X + 0.9, HALF_X - 0.9, hash1(i * 23.7 + 1.9));
      const tz = mix(-HALF_Z + 0.8, HALF_Z - 0.8, hash1(i * 41.3 + 5.2));
      if (Math.hypot(tx - heroX, tz - heroZ) < heroClearR + 0.95) continue;
      if (Math.abs(tz) < 1.0 && Math.abs(tx - heroX) < 2.2) continue;
      const ty = tm.heightAt(tx, tz);
      const scale = mix(0.75, 1.25, hash1(i * 67.1));
      const crown = new THREE.Mesh(coneGeo, mats.maquetteTree);
      crown.scale.setScalar(scale);
      crown.position.set(tx, ty + (0.20 + 0.31) * scale, tz);
      crown.castShadow = true;
      crown.receiveShadow = true;
      group.add(crown);
      const stem = new THREE.Mesh(stemGeo, mats.trimMetal);
      stem.scale.setScalar(scale);
      stem.position.set(tx, ty + 0.12 * scale, tz);
      group.add(stem);
    }
  }

  return { group, boxes };
}

// ============================================================
// PLANAR REFLECTIVE WATER PLANE (OFFSCREEN MIRROR FBO + FRESNEL)
// ============================================================
const WATER_VERT = `
  uniform mat4 uTextureMatrix;
  varying vec4 vReflUv;
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vReflUv = uTextureMatrix * wp;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAG = `
  precision highp float;
  uniform sampler2D tReflection;
  uniform vec3 uCameraPos;
  uniform vec3 uSunDir;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec3 uSkyTint;
  uniform float uTime;
  uniform float uWindSpeed;
  uniform float uReflStrength;
  uniform float uCoastX;
  uniform vec2 uIslandCenter;
  uniform float uIslandR;
  uniform float uHasIsland;

  varying vec4 vReflUv;
  varying vec3 vWorldPos;

  // Smooth procedural dual-octave ripples coupled to wind speed
  vec2 waveGrad(vec2 p, float t, float wind) {
    float spd = 0.75 + wind * 0.65;
    float a1 = p.x * 2.8 - t * 1.45 * spd + sin(p.y * 1.6) * 0.4;
    float a2 = p.x * 5.2 + p.y * 3.1 - t * 2.1 * spd;
    float a3 = p.x * 9.5 - p.y * 6.4 - t * 2.9 * spd;
    float gx = cos(a1) * 0.42 + cos(a2) * 0.28 + cos(a3) * 0.14;
    float gz = sin(a1) * 0.24 + cos(a2) * 0.22 - cos(a3) * 0.12;
    return vec2(gx, gz) * (0.0085 + 0.0065 * wind);
  }

  void main() {
    vec2 g = waveGrad(vWorldPos.xz, uTime, uWindSpeed);
    vec3 N = normalize(vec3(-g.x * 4.5, 1.0, -g.y * 4.5));
    vec3 V = normalize(uCameraPos - vWorldPos);

    // Projective planar reflection lookup with refined calm architectural ripples
    vec2 baseUv = vReflUv.xy / max(vReflUv.w, 0.0001);
    vec2 distortedUv = clamp(baseUv + vec2(g.x * 0.68, g.y * 0.92), vec2(0.002), vec2(0.998));
    vec3 reflCol = texture2D(tReflection, distortedUv).rgb;

    // Shoreline proximity for crisp coastal depth & subtle edge highlight
    float dCoast = max(0.0, vWorldPos.x - uCoastX);
    float dIsland = 10.0;
    if (uHasIsland > 0.5) {
      dIsland = max(0.0, length(vec2(vWorldPos.x - uIslandCenter.x, (vWorldPos.z - uIslandCenter.y) * 1.12)) - (uIslandR * 0.82));
    }
    float shoreDist = min(dCoast, dIsland);
    float depthT = smoothstep(0.0, 2.2, shoreDist);
    vec3 waterCol = mix(uShallowColor, uDeepColor, depthT);

    // Schlick Fresnel calibrated for architectural slate-glass water clarity
    float NoV = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = clamp(0.24 + 0.72 * pow(1.0 - NoV, 3.2), 0.22, 0.92);
    vec3 color = mix(waterCol, reflCol, fresnel * uReflStrength);

    // Subtle crisp sunlight specular glint
    vec3 H = normalize(uSunDir + V);
    float spec = pow(max(dot(N, H), 0.0), 180.0) * 0.45;
    color += vec3(1.0, 0.98, 0.94) * spec;

    // Delicate architectural waterline edge
    float edgeLine = 1.0 - smoothstep(0.0, 0.16, shoreDist);
    color = mix(color, vec3(0.95, 0.96, 0.97), edgeLine * 0.32);

    gl_FragColor = vec4(color, 0.94);
  }
`;

function createWaterSystem(tm, light) {
  const group = new THREE.Group();
  const x0 = tm.waterStartX;
  const x1 = HALF_X;
  const width = Math.max(0.5, x1 - x0);
  const depth = HALF_Z * 2;
  const cx = (x0 + x1) * 0.5;

  const waterGeo = new THREE.PlaneGeometry(width, depth, 24, 24);
  waterGeo.rotateX(-Math.PI / 2);

  const reflTarget = new THREE.WebGLRenderTarget(1024, 1024, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    depthBuffer: true
  });

  const waterMat = new THREE.ShaderMaterial({
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
    transparent: true,
    uniforms: {
      tReflection: { value: reflTarget.texture },
      uTextureMatrix: { value: new THREE.Matrix4() },
      uCameraPos: { value: new THREE.Vector3() },
      uSunDir: { value: new THREE.Vector3(...light.sunPos).normalize() },
      uShallowColor: { value: light.waterShallow.clone() },
      uDeepColor: { value: light.waterDeep.clone() },
      uSkyTint: { value: light.waterSkyTint.clone() },
      uTime: { value: 0 },
      uWindSpeed: { value: 1.0 },
      uReflStrength: { value: light.reflStrength },
      uCoastX: { value: tm.type === 'offshore' ? tm.coastX : (tm.quayX || 1.05) },
      uIslandCenter: { value: new THREE.Vector2(tm.islandX || 0, 0) },
      uIslandR: { value: tm.islandR || 1.9 },
      uHasIsland: { value: tm.type === 'offshore' ? 1.0 : 0.0 }
    }
  });

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(cx, WATER_Y, 0);
  group.add(waterMesh);

  // Clean acrylic cutaway side walls for the water volume at the maquette slab boundaries
  const waterVolH = WATER_Y - (-0.52);
  const acrylicMat = new THREE.MeshPhysicalMaterial({
    color: '#7E99AC',
    roughness: 0.15,
    metalness: 0.05,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide
  });
  const frontSkirt = new THREE.Mesh(new THREE.PlaneGeometry(width, waterVolH), acrylicMat);
  frontSkirt.position.set(cx, WATER_Y - waterVolH * 0.5, HALF_Z + 0.004);
  group.add(frontSkirt);

  const backSkirt = new THREE.Mesh(new THREE.PlaneGeometry(width, waterVolH), acrylicMat);
  backSkirt.position.set(cx, WATER_Y - waterVolH * 0.5, -HALF_Z - 0.004);
  group.add(backSkirt);

  const rightSkirt = new THREE.Mesh(new THREE.PlaneGeometry(depth, waterVolH), acrylicMat);
  rightSkirt.rotation.y = Math.PI / 2;
  rightSkirt.position.set(HALF_X + 0.004, WATER_Y - waterVolH * 0.5, 0);
  group.add(rightSkirt);

  return {
    group,
    waterMesh,
    waterMat,
    reflTarget,
    dispose() {
      reflTarget.dispose();
      waterGeo.dispose();
      waterMat.dispose();
      acrylicMat.dispose();
      frontSkirt.geometry.dispose();
      backSkirt.geometry.dispose();
      rightSkirt.geometry.dispose();
    }
  };
}

// ============================================================
// PARAMETRIC ARCHITECTURAL BUILDING MESH BUILDERS
// ============================================================
function addCrushedMesh(parent, geo, mat, edgeMat, pos, rot) {
  const mesh = new THREE.Mesh(geo, mat);
  if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  if (edgeMat) {
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 22), edgeMat);
    edges.position.copy(mesh.position);
    edges.rotation.copy(mesh.rotation);
    parent.add(edges);
  }
  return mesh;
}

function addFacadeGlazing(parent, w, wallH, d, baseY, mats, opts = {}) {
  const floors = Math.max(1, Math.min(opts.maxFloors || 10, Math.round(wallH / 0.34)));
  const bandH = Math.min(0.11, (wallH / floors) * 0.38);
  const startY = baseY + wallH * 0.16;
  const endY = baseY + wallH * 0.88;
  const stepY = floors > 1 ? (endY - startY) / (floors - 1) : 0;
  const insetW = w * 0.82;
  const insetD = d * 0.82;

  for (let i = 0; i < floors; i++) {
    const fy = floors === 1 ? baseY + wallH * 0.54 : startY + i * stepY;
    // Front & back ribbon windows
    const stripZ = new THREE.Mesh(new THREE.BoxGeometry(insetW, bandH, d + 0.018), mats.glass);
    stripZ.position.set(0, fy, 0);
    parent.add(stripZ);
    // Left & right ribbon windows
    const stripX = new THREE.Mesh(new THREE.BoxGeometry(w + 0.018, bandH, insetD), mats.glass);
    stripX.position.set(0, fy, 0);
    parent.add(stripX);
  }
}

function extrudeProfile(points2D, depthZ, mat, edgeMat, parent, offsetX = 0, offsetY = 0) {
  const shape = new THREE.Shape();
  shape.moveTo(points2D[0][0], points2D[0][1]);
  for (let i = 1; i < points2D.length; i++) shape.lineTo(points2D[i][0], points2D[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: depthZ, bevelEnabled: false });
  geo.translate(offsetX, offsetY, -depthZ * 0.5);
  return addCrushedMesh(parent, geo, mat, edgeMat);
}

function extrudePlan(points2D, heightY, mat, edgeMat, parent, baseY = 0) {
  const shape = new THREE.Shape();
  shape.moveTo(points2D[0][0], points2D[0][1]);
  for (let i = 1; i < points2D.length; i++) shape.lineTo(points2D[i][0], points2D[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: heightY, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, baseY, 0);
  return addCrushedMesh(parent, geo, mat, edgeMat);
}

function buildHeroBuildingGroup(s, tm, mats) {
  const group = new THREE.Group();
  const sv = (s && s.shapeVisual) || {};
  const id = sv.id || '8.3.1-02';
  const sp = sv.params || {};
  const H_bldg = clamp(Number((s && s.H_bldg) || 40), 5, 350);
  const B_bldg = clamp(Number((s && s.B) || 24), 4, 120);

  // Hero world placement on terrain
  const pos = Number((s && s.topo && s.topo.pos != null) ? s.topo.pos : 0);
  const heroX = tm.posToX(pos);
  const heroZ = 0;
  const heroBaseY = tm.heightAt(heroX, heroZ);

  // Foundation plinth pad (keeps model cleanly grounded even on steep slopes)
  const scaleH = clamp(0.95 + Math.pow(H_bldg / 40, 0.58) * 1.15, 0.9, 3.6);
  const ratioW = clamp(B_bldg / 24, 0.55, 1.8);
  let w = 1.95 * Math.sqrt(ratioW);
  let d = 1.65 * Math.sqrt(ratioW);
  let topY = scaleH;

  // Dispatch exact architectural geometry by shape ID
  const isTallPlan = id === '8.3.1-30' || id === '8.3.1-31';
  const isArch = id === '8.3.1-03' || id === '8.3.1-04';
  const isMono = id === '8.3.1-05' || id === '8.3.3-03';
  const isSplit = id === '8.3.1-06' || id === '8.3.1-09' || id === '8.3.1-10' || id === '8.3.1-13';
  const isMultiSpan = id === '8.3.1-08' || id === '8.3.1-12' || id === '8.3.1-19' || id === '8.3.1-21' || id === '8.3.1-23';
  const isSawtooth = id === '8.3.1-22';
  const isParapet = id === '8.3.1-15';
  const isCanopyBuilding = id === '8.3.1-16';
  const isMonitor = id === '8.3.1-07' || id === '8.3.1-11' || id === '8.3.1-14' || id === '8.3.1-17' || id === '8.3.1-18' || id === '8.3.1-20' || id === '8.3.1-25';
  const isOpenCanopy = id === '8.3.1-26' || id === '8.3.1-27' || id === '8.3.1-28' || id === '8.3.1-29' || id === '8.3.1-29-1' || id === '8.3.1-29-2';
  const isTruss = id === '8.3.1-32' || id === '8.3.1-33';
  const isFreeWall = id === '8.3.1-34';
  const isTower = id === '8.3.1-35';
  const isSphereDome = id === '8.3.1-36';
  const isCylinder = id === '8.3.1-37';
  const isPipeline = id === '8.3.1-38';
  const isCable = id === '8.3.1-39';
  const isCladWall = id === '8.3.3-01';
  const isCladGable = id === '8.3.3-02';
  const isProtrude = id === '8.3.3-protrude';

  if (isTallPlan) {
    const db = clamp(Number(sp.db) || 1.2, 0.5, 4.0);
    const h = clamp(scaleH * 1.18, 1.9, 4.1);
    const variant = (id === '8.3.1-30' && sp.variant) ? sp.variant : 'rect';
    d = 1.45;
    w = clamp(d * Math.pow(db, 0.58), 1.0, 2.75);
    topY = h;

    if (variant === 'oct') {
      const r = 0.92;
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const a = (i + 0.5) * Math.PI / 4;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      extrudePlan(pts, h, mats.heroWall, mats.heroEdge, group, 0);
      addCrushedMesh(group, new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.08, 8), mats.roofCap, mats.heroEdge, [0, h + 0.04, 0]);
    } else if (variant === 'l') {
      extrudePlan([[-0.95, -0.85], [0.95, -0.85], [0.95, -0.15], [-0.15, -0.15], [-0.15, 0.85], [-0.95, 0.85]], h, mats.heroWall, mats.heroEdge, group, 0);
    } else if (variant === 'u') {
      extrudePlan([[-0.95, -0.85], [0.95, -0.85], [0.95, 0.85], [-0.95, 0.85], [-0.95, 0.35], [0.35, 0.35], [0.35, -0.35], [-0.95, -0.35]], h, mats.heroWall, mats.heroEdge, group, 0);
    } else if (variant === 'cross') {
      const a = 0.98, b = 0.38;
      extrudePlan([[-b, -a], [b, -a], [b, -b], [a, -b], [a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b]], h, mats.heroWall, mats.heroEdge, group, 0);
    } else if (variant === 'y') {
      const pts = [];
      for (let i = 0; i < 3; i++) {
        const a = i * (Math.PI * 2 / 3);
        const aL = a - 0.24, aR = a + 0.24, aMid = a + Math.PI / 3;
        pts.push([Math.cos(aL) * 1.05, Math.sin(aL) * 1.05]);
        pts.push([Math.cos(aR) * 1.05, Math.sin(aR) * 1.05]);
        pts.push([Math.cos(aMid) * 0.36, Math.sin(aMid) * 0.36]);
      }
      extrudePlan(pts, h, mats.heroWall, mats.heroEdge, group, 0);
    } else if (variant === 'chamfer') {
      extrudePlan([[-0.95, -0.42], [-0.35, -0.92], [0.95, -0.45], [0.95, 0.45], [-0.35, 0.92], [-0.95, 0.42]], h, mats.heroWall, mats.heroEdge, group, 0);
    } else {
      addCrushedMesh(group, new THREE.BoxGeometry(w, h, d), mats.heroWall, mats.heroEdge, [0, h * 0.5, 0]);
      addCrushedMesh(group, new THREE.BoxGeometry(w * 0.94, 0.08, d * 0.94), mats.roofCap, mats.heroEdge, [0, h + 0.04, 0]);
      // Rooftop mechanical crown
      addCrushedMesh(group, new THREE.BoxGeometry(w * 0.46, 0.22, d * 0.46), mats.trimMetal, mats.heroEdge, [0, h + 0.16, 0]);
      addFacadeGlazing(group, w, h, d, 0, mats, { maxFloors: 11 });
    }
  } else if (isArch) {
    const fl = clamp(Number(sp.fl) || 0.25, 0.1, 0.5);
    w = 2.35; d = 1.95;
    const wallH = id === '8.3.1-03' ? 0.06 : clamp(scaleH * 0.65, 0.85, 1.7);
    const rise = w * fl * 1.1;
    const pts = [[-w / 2, 0], [w / 2, 0], [w / 2, wallH]];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = mix(w / 2, -w / 2, t);
      const u = (x / (w / 2));
      const y = wallH + rise * (1 - u * u);
      pts.push([x, y]);
    }
    extrudeProfile(pts, d, mats.heroWall, mats.heroEdge, group);
    if (wallH > 0.4) addFacadeGlazing(group, w, wallH, d, 0, mats, { maxFloors: 3 });
    topY = wallH + rise;
  } else if (isMono) {
    const alpha = clamp(Number(sp.alpha) || 15, 3, 45);
    w = 2.25; d = 1.85;
    const lowH = clamp(scaleH * 0.62, 0.85, 1.65);
    const rise = Math.tan(alpha * Math.PI / 180) * w * 0.85;
    const highWind = id === '8.3.3-03';
    const pts = highWind
      ? [[-w / 2, 0], [w / 2, 0], [w / 2, lowH], [-w / 2, lowH + rise]]
      : [[-w / 2, 0], [w / 2, 0], [w / 2, lowH + rise], [-w / 2, lowH]];
    extrudeProfile(pts, d, mats.heroWall, mats.heroEdge, group);
    addFacadeGlazing(group, w, lowH, d, 0, mats, { maxFloors: 3 });
    if (id === '8.3.3-03') {
      // Subtle roof edge zone highlight strip for Table 8.3.3 Item 3
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, d * 1.01), mats.accentRoof);
      strip.position.set(-w / 2 + 0.17, lowH + rise + 0.01, 0);
      group.add(strip);
    }
    topY = lowH + rise;
  } else if (isSplit) {
    const alpha = clamp(Number(sp.alpha) || 15, 5, 40);
    w = 2.65; d = 1.8;
    const lowH = clamp(scaleH * 0.52, 0.72, 1.3);
    const hiH = clamp(scaleH * 0.92, 1.25, 2.25);
    const rise = Math.tan(alpha * Math.PI / 180) * 0.72;
    // Low bay + high bay
    extrudeProfile([[-w / 2, 0], [-0.12, 0], [-0.12, lowH + rise], [-w / 2, lowH]], d, mats.heroWall, mats.heroEdge, group);
    extrudeProfile([[-0.12, 0], [w / 2, 0], [w / 2, hiH], [w * 0.22, hiH + rise], [-0.12, hiH]], d, mats.heroWall, mats.heroEdge, group);
    addFacadeGlazing(group, w * 0.45, lowH, d, 0, mats, { maxFloors: 2 });
    topY = hiH + rise;
  } else if (isMultiSpan || isSawtooth) {
    const alpha = clamp(Number(sp.alpha) || 18, 6, 40);
    w = 2.75; d = 1.85;
    const wallH = clamp(scaleH * 0.56, 0.78, 1.45);
    const spans = isSawtooth ? 3 : 2;
    const spanW = w / spans;
    const rise = clamp(Math.tan(alpha * Math.PI / 180) * (spanW * 0.55), 0.18, 0.65);
    const pts = [[-w / 2, 0], [w / 2, 0], [w / 2, wallH]];
    for (let i = spans - 1; i >= 0; i--) {
      const xR = -w / 2 + (i + 1) * spanW;
      const xL = -w / 2 + i * spanW;
      if (isSawtooth) {
        pts.push([xR, wallH + rise], [xL, wallH]);
      } else {
        pts.push([(xL + xR) * 0.5, wallH + rise], [xL, wallH]);
      }
    }
    extrudeProfile(pts, d, mats.heroWall, mats.heroEdge, group);
    addFacadeGlazing(group, w, wallH, d, 0, mats, { maxFloors: 2 });
    topY = wallH + rise;
  } else if (isOpenCanopy) {
    const alpha = clamp(Number(sp.alpha) || 15, 5, 35);
    w = 2.4; d = 1.9;
    const colH = clamp(scaleH * 0.62, 0.9, 1.55);
    const rise = Math.tan(alpha * Math.PI / 180) * (w * 0.45);
    const isMonoCanopy = id === '8.3.1-29-1';
    const isButterfly = id === '8.3.1-29' || id === '8.3.1-29-2';
    const thick = 0.09;

    if (isMonoCanopy) {
      // Central twin steel columns supporting cantilevered monopitch canopy (high eave windward)
      const colGeo = new THREE.CylinderGeometry(0.06, 0.065, colH, 12);
      for (const cz of [-d * 0.30, d * 0.30]) {
        addCrushedMesh(group, colGeo, mats.trimMetal, null, [0, colH * 0.5, cz]);
      }
      const halfRise = rise * 0.68;
      const roofPts = [
        [-w / 2, colH + halfRise],
        [w / 2, colH - halfRise],
        [w / 2, colH - halfRise + thick],
        [-w / 2, colH + halfRise + thick]
      ];
      extrudeProfile(roofPts, d, mats.heroWall, mats.heroEdge, group);
      topY = colH + halfRise + thick;
    } else if (isButterfly) {
      // Central twin steel columns supporting inverted-V butterfly double-slope canopy
      const colGeo = new THREE.CylinderGeometry(0.06, 0.065, colH, 12);
      for (const cz of [-d * 0.30, d * 0.30]) {
        addCrushedMesh(group, colGeo, mats.trimMetal, null, [0, colH * 0.5, cz]);
      }
      const roofPts = [
        [-w / 2, colH + rise], [0, colH], [w / 2, colH + rise],
        [w / 2, colH + rise + thick], [0, colH + thick], [-w / 2, colH + rise + thick]
      ];
      extrudeProfile(roofPts, d, mats.heroWall, mats.heroEdge, group);
      topY = colH + rise + thick;
    } else {
      // Standard 4-column pitched canopy (26, 27, 28)
      const colGeo = new THREE.CylinderGeometry(0.055, 0.055, colH, 10);
      for (const cx of [-w * 0.36, w * 0.36]) {
        for (const cz of [-d * 0.36, d * 0.36]) {
          addCrushedMesh(group, colGeo, mats.trimMetal, null, [cx, colH * 0.5, cz]);
        }
      }
      const roofPts = [
        [-w / 2, colH], [0, colH + rise], [w / 2, colH],
        [w / 2, colH + thick], [0, colH + rise + thick], [-w / 2, colH + thick]
      ];
      extrudeProfile(roofPts, d, mats.heroWall, mats.heroEdge, group);
      if (id === '8.3.1-26') {
        addCrushedMesh(group, new THREE.BoxGeometry(0.12, colH, d), mats.heroWall, mats.heroEdge, [w * 0.44, colH * 0.5, 0]);
      }
      topY = colH + rise + thick;
    }
  } else if (isTruss) {
    const n = clamp(Math.round(Number(sp.n) || 2), 1, 5);
    w = 2.6; d = 1.6;
    const h = clamp(scaleH * 0.72, 1.15, 1.95);
    const trussH = 0.52;
    const zSpan = n > 1 ? Math.min(d, 0.42 * (n - 1)) : 0;
    for (let f = 0; f < n; f++) {
      const fz = n === 1 ? 0 : mix(-zSpan / 2, zSpan / 2, f / (n - 1));
      // Top & bottom chords + end columns
      addCrushedMesh(group, new THREE.BoxGeometry(w, 0.07, 0.07), mats.trimMetal, mats.heroEdge, [0, h, fz]);
      addCrushedMesh(group, new THREE.BoxGeometry(w, 0.07, 0.07), mats.trimMetal, mats.heroEdge, [0, h - trussH, fz]);
      addCrushedMesh(group, new THREE.BoxGeometry(0.09, h, 0.09), mats.trimMetal, mats.heroEdge, [-w * 0.48, h * 0.5, fz]);
      addCrushedMesh(group, new THREE.BoxGeometry(0.09, h, 0.09), mats.trimMetal, mats.heroEdge, [w * 0.48, h * 0.5, fz]);
      // Web verticals & diagonals
      const bays = 6;
      const bw = w / bays;
      for (let b = 0; b < bays; b++) {
        const bx = -w / 2 + (b + 0.5) * bw;
        const diagLen = Math.hypot(bw, trussH);
        const angle = Math.atan2(trussH, bw) * (b % 2 === 0 ? 1 : -1);
        addCrushedMesh(group, new THREE.BoxGeometry(diagLen, 0.045, 0.045), mats.heroWall, null, [bx, h - trussH * 0.5, fz], [0, 0, angle]);
      }
    }
    topY = h + 0.06;
  } else if (isFreeWall) {
    w = 0.24; d = 2.4;
    const h = clamp(scaleH * 0.85, 1.25, 2.2);
    addCrushedMesh(group, new THREE.BoxGeometry(w, h, d), mats.heroWall, mats.heroEdge, [0, h * 0.5, 0]);
    addCrushedMesh(group, new THREE.BoxGeometry(w + 0.08, 0.07, d + 0.04), mats.roofCap, mats.heroEdge, [0, h + 0.035, 0]);
    topY = h + 0.08;
  } else if (isTower) {
    const h = clamp(scaleH * 1.35, 2.4, 4.1);
    const baseR = 0.62, topR = 0.20;
    const legs = (sp.shape && String(sp.shape).startsWith('tri')) ? 3 : 4;
    for (let i = 0; i < legs; i++) {
      const a = (i / legs) * Math.PI * 2 + Math.PI / 4;
      const p0 = new THREE.Vector3(Math.cos(a) * baseR, 0, Math.sin(a) * baseR);
      const p1 = new THREE.Vector3(Math.cos(a) * topR, h, Math.sin(a) * topR);
      const mid = p0.clone().add(p1).multiplyScalar(0.5);
      const len = p0.distanceTo(p1);
      const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.052, len, 8), mats.trimMetal);
      legMesh.position.copy(mid);
      legMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
      legMesh.castShadow = true;
      group.add(legMesh);
    }
    // Horizontal brace rings
    for (let lv = 1; lv <= 5; lv++) {
      const u = lv / 5;
      const ry = u * h;
      const rr = mix(baseR, topR, u);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.045, legs, 1, true), mats.heroEdge ? mats.trimMetal : mats.heroWall);
      ring.position.set(0, ry, 0);
      ring.rotation.y = Math.PI / 4;
      group.add(ring);
    }
    topY = h;
  } else if (isSphereDome) {
    const r = 1.05;
    addCrushedMesh(group, new THREE.CylinderGeometry(r * 0.96, r * 0.96, 0.65, 32), mats.heroWall, null, [0, 0.325, 0]);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.roofCap);
    dome.position.set(0, 0.62, 0);
    dome.castShadow = true;
    dome.receiveShadow = true;
    group.add(dome);
    topY = 0.62 + r;
  } else if (isCylinder) {
    const h = clamp(scaleH * 1.25, 1.9, 3.8);
    const r = clamp(h / clamp(Number(sp.hd) || 10, 2, 20) * 1.35, 0.28, 0.72);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r, h, 32), mats.heroWall);
    cyl.position.set(0, h * 0.5, 0);
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    group.add(cyl);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.90, r * 0.90, 0.10, 32), mats.accentRoof);
    band.position.set(0, h * 0.88, 0);
    group.add(band);
    topY = h;
  } else if (isPipeline) {
    w = 2.6; d = 1.6;
    const yPipe = 0.95;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, d * 1.25, 24), mats.trimMetal);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(0, yPipe, 0);
    pipe.castShadow = true;
    group.add(pipe);
    for (const pz of [-0.7, 0.7]) {
      addCrushedMesh(group, new THREE.BoxGeometry(0.14, yPipe, 0.14), mats.heroWall, mats.heroEdge, [0, yPipe * 0.5, pz]);
    }
    topY = yPipe + 0.3;
  } else if (isCable) {
    const alpha = clamp(Number(sp.alpha) || 45, 10, 85);
    const mastH = 2.2;
    addCrushedMesh(group, new THREE.CylinderGeometry(0.06, 0.08, mastH, 12), mats.trimMetal, null, [0.8, mastH * 0.5, 0]);
    const spanX = mastH / Math.tan(alpha * Math.PI / 180);
    const p0 = new THREE.Vector3(0.8 - clamp(spanX, 0.4, 2.4), 0.05, 0);
    const p1 = new THREE.Vector3(0.8, mastH - 0.12, 0);
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, p0.distanceTo(p1), 8), mats.accentRoof);
    cable.position.copy(mid);
    cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
    cable.castShadow = true;
    group.add(cable);
    topY = mastH;
  } else {
    // Classic gable roof building (Items 1, 2, 7, 11, 15, 16, 17, 18, 20, 24, 25, 8.3.3-01/02/protrude)
    const alpha = clamp(Number(sp.alpha != null ? sp.alpha : (isCladWall || isProtrude ? 0 : 15)), 0, 55);
    w = 2.15; d = 1.75;
    const wallH = id === '8.3.1-01' ? 0.06 : clamp(scaleH * 0.72, 0.95, 2.1);
    const rise = alpha > 1 ? Math.tan(alpha * Math.PI / 180) * (w * 0.5) : 0;

    if (rise > 0.04) {
      extrudeProfile([[-w / 2, 0], [w / 2, 0], [w / 2, wallH], [0, wallH + rise], [-w / 2, wallH]], d, mats.heroWall, mats.heroEdge, group);
      // Thin crisp architectural roof plane overhang
      const slopeLen = Math.hypot(w * 0.5 + 0.08, rise + 0.02);
      const ang = Math.atan2(rise, w * 0.5);
      addCrushedMesh(group, new THREE.BoxGeometry(slopeLen, 0.055, d + 0.10), mats.roofCap, mats.heroEdge, [-w * 0.25 - 0.02, wallH + rise * 0.5 + 0.035, 0], [0, 0, ang]);
      addCrushedMesh(group, new THREE.BoxGeometry(slopeLen, 0.055, d + 0.10), mats.roofCap, mats.heroEdge, [w * 0.25 + 0.02, wallH + rise * 0.5 + 0.035, 0], [0, 0, -ang]);
    } else {
      addCrushedMesh(group, new THREE.BoxGeometry(w, wallH, d), mats.heroWall, mats.heroEdge, [0, wallH * 0.5, 0]);
      addCrushedMesh(group, new THREE.BoxGeometry(w + 0.06, 0.06, d + 0.06), mats.roofCap, mats.heroEdge, [0, wallH + 0.03, 0]);
    }

    if (wallH > 0.45) addFacadeGlazing(group, w, wallH, d, 0, mats, { maxFloors: 5 });

    if (isParapet) {
      addCrushedMesh(group, new THREE.BoxGeometry(0.10, 0.34, d + 0.02), mats.accentRoof, mats.heroEdge, [-w / 2 + 0.05, wallH + 0.17, 0]);
    }
    if (isCanopyBuilding || isProtrude) {
      addCrushedMesh(group, new THREE.BoxGeometry(0.65, 0.07, d * 0.92), mats.accentRoof, mats.heroEdge, [-w / 2 - 0.32, wallH * 0.62, 0]);
    }
    if (isMonitor) {
      addCrushedMesh(group, new THREE.BoxGeometry(w * 0.34, 0.36, d * 0.82), mats.trimMetal, mats.heroEdge, [0, wallH + rise + 0.14, 0]);
    }
    if (isCladWall) {
      // Highlight side corner strip S_a (E/5) cleanly on the maquette
      const saW = w * 0.24;
      addCrushedMesh(group, new THREE.BoxGeometry(saW, wallH * 0.98, d + 0.028), mats.accentZone, null, [-w / 2 + saW * 0.5, wallH * 0.5, 0]);
    }
    if (isCladGable) {
      // Corner Ra highlight pads on roof eave corners
      for (const cz of [-d * 0.36, d * 0.36]) {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.36), mats.accentZone);
        pad.position.set(-w / 2 + 0.20, wallH + 0.09, cz);
        group.add(pad);
      }
    }
    topY = wallH + rise + (isMonitor ? 0.34 : (isParapet ? 0.34 : 0.08));
  }

  // Grounding plinth collar so sloping terrain never leaves an air gap under the model
  const collarH = 0.55;
  const collar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, collarH, d + 0.22), mats.plinthPad);
  collar.position.set(0, -collarH * 0.5 + 0.02, 0);
  collar.receiveShadow = true;
  collar.castShadow = true;
  group.add(collar);
  const collarEdge = new THREE.LineSegments(new THREE.EdgesGeometry(collar.geometry, 25), mats.heroEdge);
  collarEdge.position.copy(collar.position);
  group.add(collarEdge);

  group.position.set(heroX, heroBaseY, heroZ);

  return {
    group,
    heroBox: {
      x: heroX,
      y: heroBaseY,
      z: heroZ,
      w,
      d,
      topY: heroBaseY + topY,
      isOpenCanopy: Boolean(isOpenCanopy && id !== '8.3.1-26')
    }
  };
}

// ============================================================
// 3D ATMOSPHERIC BOUNDARY LAYER (ABL) WIND VELOCITY PROFILE
// ============================================================
function buildWindProfile3D(tm) {
  const group = new THREE.Group();
  const alpha = ROUGHNESS_ALPHA[tm.cls] || 0.15;
  const x0 = -HALF_X - 0.55;
  const z0 = 0;
  const y0 = Math.max(tm.hasWater ? WATER_Y : -10, tm.heightAt(-HALF_X, 0));
  const H = 4.25;
  const maxLen = 1.95;
  const segs = 32;

  const curvePts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const y = y0 + t * H;
    const len = maxLen * Math.pow(Math.max(t, 0.002), alpha);
    curvePts.push(new THREE.Vector3(x0 + (i === 0 ? 0 : len), y, z0));
  }

  // Translucent area fill between vertical axis mast and power-law velocity curve
  const fillPos = [];
  const fillIdx = [];
  for (let i = 0; i <= segs; i++) {
    const pt = curvePts[i];
    fillPos.push(x0, pt.y, z0);
    fillPos.push(pt.x, pt.y, z0);
    if (i < segs) {
      const a = i * 2;
      fillIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const fillGeo = new THREE.BufferGeometry();
  fillGeo.setAttribute('position', new THREE.Float32BufferAttribute(fillPos, 3));
  fillGeo.setIndex(fillIdx);
  const fillMat = new THREE.MeshBasicMaterial({
    color: '#1F4E79',
    transparent: true,
    opacity: 0.10,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  group.add(new THREE.Mesh(fillGeo, fillMat));

  // Vertical reference mast + top cap back to mast
  const axisMat = new THREE.LineBasicMaterial({ color: '#5F5C55', transparent: true, opacity: 0.78 });
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(x0, y0, z0),
    new THREE.Vector3(x0, y0 + H, z0)
  ]);
  group.add(new THREE.Line(axisGeo, axisMat));

  // Smooth power-law velocity envelope curve + horizontal top reference closing line
  const envelopePts = [...curvePts, new THREE.Vector3(x0, y0 + H, z0)];
  const curveMat = new THREE.LineBasicMaterial({ color: '#1F4E79', transparent: true, opacity: 0.92 });
  const curveGeo = new THREE.BufferGeometry().setFromPoints(envelopePts);
  group.add(new THREE.Line(curveGeo, curveMat));

  // Horizontal velocity vector arrows from vertical mast to profile curve
  const levels = [0.14, 0.28, 0.42, 0.56, 0.70, 0.84, 0.98];
  const shaftPts = [];
  const headPos = [];
  for (const t of levels) {
    const y = y0 + t * H;
    const len = maxLen * Math.pow(t, alpha);
    const tipX = x0 + len;
    const headL = Math.min(0.18, len * 0.28);
    const headH = 0.055;
    shaftPts.push(new THREE.Vector3(x0, y, z0), new THREE.Vector3(tipX - headL * 0.6, y, z0));
    headPos.push(
      tipX, y, z0,
      tipX - headL, y + headH, z0,
      tipX - headL, y - headH, z0
    );
  }
  const shaftGeo = new THREE.BufferGeometry().setFromPoints(shaftPts);
  const shaftMat = new THREE.LineBasicMaterial({ color: '#2B6294', transparent: true, opacity: 0.62 });
  group.add(new THREE.LineSegments(shaftGeo, shaftMat));

  const headGeo = new THREE.BufferGeometry();
  headGeo.setAttribute('position', new THREE.Float32BufferAttribute(headPos, 3));
  const headMat = new THREE.MeshBasicMaterial({ color: '#1F4E79', side: THREE.DoubleSide });
  group.add(new THREE.Mesh(headGeo, headMat));

  return {
    group,
    anchorTop: new THREE.Vector3(x0 + maxLen * 0.5, y0 + H + 0.34, z0),
    alpha,
    cls: tm.cls,
    dispose() {
      fillGeo.dispose(); fillMat.dispose();
      axisGeo.dispose(); axisMat.dispose();
      curveGeo.dispose(); curveMat.dispose();
      shaftGeo.dispose(); shaftMat.dispose();
      headGeo.dispose(); headMat.dispose();
    }
  };
}

// ============================================================
// RWIND 3 STYLE 3D TUBULAR CFD STREAMLINES & LEEWARD VORTEX SOLVER
// ============================================================
const STREAM_VERT = `
  attribute vec3 aTubeOffset;
  attribute float aBaseRadius;
  attribute float aArcDist;
  attribute float aArcTotal;
  attribute float aPhase;
  attribute float aSpeedRatio;
  attribute float aIsEddy;

  uniform float uTime;
  uniform float uWindSpeed;

  varying vec3 vNormal;
  varying float vSpeedRatio;
  varying float vAlpha;
  varying float vTaper;

  void main() {
    float isEddy = aIsEddy;
    float spacing = mix(3.35, 1.95, isEddy);
    float velScale = mix(0.65 + 0.35 * clamp(aSpeedRatio, 0.35, 1.85), 0.36, isEddy);
    float flowRate = (0.42 + 0.34 * uWindSpeed) * velScale;
    float u = fract(aArcDist / spacing - uTime * flowRate + aPhase);

    // RWIND 3 animated comet filament profile: crisp rounded head, smoothly tapered tail, open air gaps
    float tailStart = mix(0.24, 0.34, isEddy);
    float headPeak = mix(0.76, 0.78, isEddy);
    float headEnd = mix(0.88, 0.88, isEddy);
    float tailT = smoothstep(tailStart, headPeak, u);
    float headT = 1.0 - smoothstep(headPeak, headEnd, u);
    float taper = tailT * headT;

    // Fade gently at streamline inlet & outlet ends
    float endFade = smoothstep(0.0, 0.55, aArcDist) * smoothstep(aArcTotal, aArcTotal - 0.85, aArcDist);
    float radius = aBaseRadius * (0.28 + 0.72 * taper) * smoothstep(0.0, 0.12, taper);
    vec3 displaced = position + aTubeOffset * radius;

    vNormal = normalize(mat3(modelMatrix) * aTubeOffset);
    vSpeedRatio = aSpeedRatio;
    vTaper = taper;
    vAlpha = endFade * smoothstep(0.02, 0.22, taper) * mix(0.94, 0.82, isEddy);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const STREAM_FRAG = `
  precision highp float;
  uniform vec3 uSunDir;
  varying vec3 vNormal;
  varying float vSpeedRatio;
  varying float vAlpha;
  varying float vTaper;

  // Classic RWIND 3 5-stop CFD velocity rainbow: Blue -> Cyan -> Green -> Yellow -> Orange -> Red
  vec3 rwindColor(float t) {
    vec3 c0 = vec3(0.114, 0.306, 0.847); // Deep CFD Blue  (#1D4ED8)
    vec3 c1 = vec3(0.024, 0.714, 0.831); // Cyan           (#06B6D4)
    vec3 c2 = vec3(0.086, 0.639, 0.290); // RWIND Green    (#16A34A)
    vec3 c3 = vec3(0.918, 0.702, 0.031); // Warm Yellow    (#EAB308)
    vec3 c4 = vec3(0.918, 0.345, 0.047); // Vivid Orange   (#EA580C)
    vec3 c5 = vec3(0.863, 0.149, 0.149); // Peak Red       (#DC2626)
    float s = clamp(t, 0.0, 1.0) * 5.0;
    if (s < 1.0) return mix(c0, c1, s);
    if (s < 2.0) return mix(c1, c2, s - 1.0);
    if (s < 3.0) return mix(c2, c3, s - 2.0);
    if (s < 4.0) return mix(c3, c4, s - 3.0);
    return mix(c4, c5, s - 4.0);
  }

  void main() {
    if (vAlpha < 0.04 || vTaper < 0.03) discard;
    float t = clamp((vSpeedRatio - 0.14) / 1.38, 0.0, 1.0);
    vec3 baseCol = rwindColor(t);

    // 3D cylindrical tube shading (diffuse + crisp subtle specular highlight)
    vec3 N = normalize(vNormal);
    vec3 L = normalize(uSunDir);
    float diff = 0.68 + 0.38 * max(dot(N, L), 0.0);
    vec3 H = normalize(L + vec3(0.15, 0.55, 0.82));
    float spec = pow(max(dot(N, H), 0.0), 26.0) * 0.26;
    vec3 col = baseCol * diff + vec3(spec);

    gl_FragColor = vec4(col, vAlpha);
  }
`;

function buildWindStreamlines(tm, heroBox, contextBoxes) {
  const alpha = ROUGHNESS_ALPHA[tm.cls] || 0.15;
  const hx = heroBox.x;
  const hy = heroBox.y;
  const hz = heroBox.z;
  const hw = heroBox.w;
  const hd = heroBox.d;
  const hh = Math.max(0.5, heroBox.topY - heroBox.y);
  const openCanopy = Boolean(heroBox.isOpenCanopy);
  const cBoxes = contextBoxes || [];

  // Smooth ground height (Gaussian-averaged over wide stencil so terrain flow has zero sharp kinks)
  function smoothGround(x, z) {
    const e = 0.55;
    const hC = Math.max(tm.hasWater ? WATER_Y : -10, tm.heightAt(x, z));
    const hL = Math.max(tm.hasWater ? WATER_Y : -10, tm.heightAt(x - e, z));
    const hR = Math.max(tm.hasWater ? WATER_Y : -10, tm.heightAt(x + e, z));
    const hD = Math.max(tm.hasWater ? WATER_Y : -10, tm.heightAt(x, z - e));
    const hU = Math.max(tm.hasWater ? WATER_Y : -10, tm.heightAt(x, z + e));
    return {
      h: hC * 0.40 + (hL + hR + hD + hU) * 0.15,
      dhdx: (hR - hL) / (2 * e),
      dhdz: (hU - hD) / (2 * e)
    };
  }

  // Exact 3D potential-flow + ABL + Rankine doublet + shear-layer jet + wake velocity field
  function sampleVelocity(x, y, z) {
    const g = smoothGround(x, z);
    const zAgl = Math.max(0.08, y - g.h);

    // 1. Atmospheric Boundary Layer power-law profile U(z_agl) matching the 3D inlet profile
    const uAbl = 0.36 + 0.84 * Math.pow(clamp(zAgl / 4.2, 0.02, 1.25), alpha);
    let vx = uAbl;
    let vy = 0;
    let vz = 0;

    // 2. Smooth potential-flow terrain following + topographic crest speedup
    const terrDecay = Math.exp(-zAgl / 2.35);
    vy += uAbl * g.dhdx * terrDecay * 0.96;
    vz -= uAbl * g.dhdz * terrDecay * 0.34;

    if (tm.type === 'peak' || tm.type === 'slope') {
      const elevNorm = clamp(g.h / Math.max(1.2, tm.peakHeight), 0, 1.1);
      vx += uAbl * elevNorm * 0.48 * Math.exp(-zAgl / 2.6);
    } else if (tm.type === 'gorge') {
      const inThroat = Math.exp(-(z * z) / 5.5);
      vx += uAbl * 0.44 * inThroat * Math.exp(-zAgl / 3.0);
      vz += -Math.sign(z) * uAbl * 0.16 * smoothstep(1.2, 3.6, Math.abs(z)) * Math.exp(-(x * x) / 28);
    } else if (tm.type === 'basin') {
      const inBowl = Math.exp(-((x * x) / 14 + (z * z) / 12));
      vx *= (1.0 - 0.24 * inBowl * Math.exp(-zAgl / 1.8));
    }

    // 3. 3D Potential-Flow Rankine/Ellipsoidal Doublet around Hero Building (+ ground mirror image)
    const obsYCenter = openCanopy ? (hy + hh * 0.84) : (hy + hh * 0.48);
    const ax = hw * 0.68 + 0.30;
    const ay = openCanopy ? Math.max(0.30, hh * 0.26) : (hh * 0.62 + 0.24);
    const az = hd * 0.68 + 0.30;
    const strength = openCanopy ? 0.44 : 0.90;

    const rx = (x - hx) / ax;
    const ry = (y - obsYCenter) / ay;
    const rz = (z - hz) / az;
    const r2 = Math.max(0.55, rx * rx + ry * ry + rz * rz);
    const r3 = r2 * Math.sqrt(r2);
    const r5 = r2 * r3;
    const coef = uAbl * strength;
    // Exact 3D potential-flow doublet: phi = U*x*(1 + a^3 / (2*r^3)) -> grad(phi) decelerates windward stagnation,
    // parts flow outward/upward around corners & roof, and accelerates Bernoulli shear layer over roof/flanks!
    vx -= coef * ((3 * rx * rx) / r5 - 1 / r3);
    vy -= coef * ((3 * rx * ry) / r5) * (ay / ax);
    vz -= coef * ((3 * rx * rz) / r5) * (az / ax);

    if (!openCanopy) {
      const imgY = 2 * hy - obsYCenter;
      const ryi = (y - imgY) / ay;
      const r2i = Math.max(0.65, rx * rx + ryi * ryi + rz * rz);
      const r3i = r2i * Math.sqrt(r2i);
      const r5i = r2i * r3i;
      const coefI = uAbl * strength * 0.72;
      vx -= coefI * ((3 * rx * rx) / r5i - 1 / r3i);
      vy -= coefI * ((3 * rx * ryi) / r5i) * (ay / ax);
      vz -= coefI * ((3 * rx * rz) / r5i) * (az / ax);
    }

    // Peak acceleration jet along roof leading eave & windward vertical side corners (RWIND yellow -> orange -> red)
    const roofJetD2 = Math.pow((x - (hx - hw * 0.22)) / (hw * 0.72), 2)
      + Math.pow((y - (hy + hh * 1.04)) / (hh * 0.36 + 0.24), 2)
      + Math.pow((z - hz) / (hd * 0.92), 2);
    if (roofJetD2 < 3.0) {
      const jet = Math.exp(-roofJetD2 * 1.05);
      vx += uAbl * 0.56 * jet;
      vy += uAbl * 0.14 * jet * smoothstep(-hw * 0.5, hw * 0.2, -(x - hx));
    }

    // Side-corner separation speedup (Table 8.3.3 S_a flank jet)
    const sideDist = Math.abs(Math.abs(z - hz) - (hd * 0.56 + 0.22));
    const flankD2 = Math.pow((x - hx) / (hw * 0.85), 2) + Math.pow(sideDist / 0.42, 2);
    if (flankD2 < 2.6 && y > hy + 0.1 && y < hy + hh * 1.15) {
      vx += uAbl * 0.46 * Math.exp(-flankD2 * 1.2);
    }

    // 4. Leeward Wake Velocity Deficit & Reattachment
    const dxWake = x - (hx + hw * 0.46);
    const wakeLen = Math.max(2.6, hh * 2.1 + hw * 0.9);
    if (dxWake > 0 && dxWake < wakeLen * 1.45) {
      const uW = dxWake / wakeLen;
      const inY = 1.0 - smoothstep(hh * 0.88, hh * 1.42, y - hy);
      const inZ = Math.exp(-Math.pow((z - hz) / (hd * 0.72 + 0.38 * uW), 2));
      const wakeEnv = Math.sin(clamp(uW, 0, 1) * Math.PI) * inY * inZ;
      vx *= (1.0 - 0.52 * wakeEnv);
      vy -= uAbl * 0.22 * wakeEnv * (0.4 + 0.6 * clamp(uW, 0, 1));
      const sideSign = z >= hz ? 1 : -1;
      vz -= sideSign * uAbl * 0.14 * wakeEnv * (1.0 - 0.5 * clamp(uW, 0, 1));
    }

    // 5. Urban Context Ghost Building Deflections
    for (let k = 0; k < cBoxes.length; k++) {
      const cb = cBoxes[k];
      const cx = (x - cb.x) / (cb.w * 0.68 + 0.25);
      const cy = (y - (cb.y + cb.h * 0.5)) / (cb.h * 0.62 + 0.25);
      const cz = (z - cb.z) / (cb.d * 0.68 + 0.25);
      const cr2 = cx * cx + cy * cy + cz * cz;
      if (cr2 < 4.2) {
        const cr2c = Math.max(0.65, cr2);
        const cr3 = cr2c * Math.sqrt(cr2c);
        const cr5 = cr2c * cr3;
        const cs = uAbl * 0.30;
        vx -= cs * ((3 * cx * cx) / cr5 - 1 / cr3);
        vy -= cs * ((3 * cx * cy) / cr5);
        vz -= cs * ((3 * cx * cz) / cr5);
      }
    }

    // Compute physical velocity ratio vs freestream reference (for RWIND 3 color scale)
    const rawSpeed = Math.hypot(Math.max(0.10, vx), vy, vz);
    const speedRatio = rawSpeed / Math.max(0.55, uAbl * 1.15);
    vx = Math.max(0.22, vx);
    return { vx, vy, vz, speedRatio };
  }

  function enforceBoundaries(pt) {
    const g = smoothGround(pt.x, pt.z);
    const minGround = g.h + 0.16;
    if (pt.y < minGround) pt.y = minGround;

    if (!openCanopy) {
      const padX = hw * 0.56 + 0.16;
      const padZ = hd * 0.56 + 0.16;
      const topLim = hy + hh + 0.16;
      if (Math.abs(pt.x - hx) < padX && Math.abs(pt.z - hz) < padZ && pt.y < topLim) {
        const dTop = topLim - pt.y;
        const dSide = padZ - Math.abs(pt.z - hz);
        if (dTop <= dSide * 1.15) pt.y = topLim;
        else pt.z = hz + (pt.z >= hz ? padZ : -padZ);
      }
    } else {
      const roofBot = hy + hh * 0.72;
      const roofTop = hy + hh + 0.16;
      if (Math.abs(pt.x - hx) < hw * 0.56 && Math.abs(pt.z - hz) < hd * 0.56 && pt.y > roofBot && pt.y < roofTop) {
        pt.y = (pt.y - roofBot) < (roofTop - pt.y) ? roofBot : roofTop;
      }
    }
    pt.z = clamp(pt.z, -HALF_Z + 0.18, HALF_Z - 0.18);
  }

  // Helper to emit a 5-sided smooth cylindrical 3D tube along any polyline (pts, spds)
  const RADIAL = 5;
  const positions = [];
  const tubeOffsets = [];
  const baseRadii = [];
  const arcDists = [];
  const arcTotals = [];
  const phases = [];
  const speedRatios = [];
  const isEddies = [];
  const indices = [];
  let vertCursor = 0;

  const upRef = new THREE.Vector3(0, 1, 0);
  const altRef = new THREE.Vector3(0, 0, 1);
  const tang = new THREE.Vector3();
  const norm = new THREE.Vector3();
  const binorm = new THREE.Vector3();

  function emitTube(pts, spds, radius, phase, isEddyFlag) {
    const count = pts.length;
    if (count < 4) return;
    // Precompute cumulative arc length
    const dists = new Float32Array(count);
    for (let k = 1; k < count; k++) {
      dists[k] = dists[k - 1] + pts[k].distanceTo(pts[k - 1]);
    }
    const totalArc = Math.max(0.2, dists[count - 1]);

    // Parallel-transport frame along the tube so cross-sections never twist or pinch
    let prevN = null;
    for (let k = 0; k < count; k++) {
      const pPrev = pts[Math.max(0, k - 1)];
      const pNext = pts[Math.min(count - 1, k + 1)];
      tang.subVectors(pNext, pPrev);
      if (tang.lengthSq() < 1e-8) tang.set(1, 0, 0);
      else tang.normalize();

      if (!prevN) {
        const ref = Math.abs(tang.y) > 0.92 ? altRef : upRef;
        norm.crossVectors(tang, ref).normalize();
      } else {
        // Gram-Schmidt orthogonalize previous normal against new tangent
        norm.copy(prevN).addScaledVector(tang, -prevN.dot(tang));
        if (norm.lengthSq() < 1e-6) {
          const ref = Math.abs(tang.y) > 0.92 ? altRef : upRef;
          norm.crossVectors(tang, ref);
        }
        norm.normalize();
      }
      prevN = norm.clone();
      binorm.crossVectors(tang, norm).normalize();

      const p = pts[k];
      const sr = spds[k];
      for (let r = 0; r < RADIAL; r++) {
        const ang = (r / RADIAL) * Math.PI * 2;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const ox = norm.x * ca + binorm.x * sa;
        const oy = norm.y * ca + binorm.y * sa;
        const oz = norm.z * ca + binorm.z * sa;
        positions.push(p.x, p.y, p.z);
        tubeOffsets.push(ox, oy, oz);
        baseRadii.push(radius);
        arcDists.push(dists[k]);
        arcTotals.push(totalArc);
        phases.push(phase);
        speedRatios.push(sr);
        isEddies.push(isEddyFlag);
      }

      if (k < count - 1) {
        const ring0 = vertCursor + k * RADIAL;
        const ring1 = ring0 + RADIAL;
        for (let r = 0; r < RADIAL; r++) {
          const rNext = (r + 1) % RADIAL;
          const a = ring0 + r;
          const b = ring0 + rNext;
          const c = ring1 + r;
          const d = ring1 + rNext;
          indices.push(a, c, b, b, c, d);
        }
      }
    }
    vertCursor += count * RADIAL;
  }

  // GROUP A: Focused 3D RWIND Wind-Tunnel Streamline Rake (42 primary trajectories)
  const seeds = [];
  const coreAlts = [
    Math.max(0.28, hh * 0.22),
    Math.max(0.68, hh * 0.54),
    Math.max(1.15, hh * 0.88),
    Math.max(1.75, hh * 1.24)
  ];
  const coreZs = [-hd * 1.15, -hd * 0.72, -hd * 0.34, -0.05, 0.05, hd * 0.34, hd * 0.72, hd * 1.15];
  for (let li = 0; li < coreAlts.length; li++) {
    const zSubset = li < 2 ? coreZs : [-hd * 0.95, -hd * 0.48, 0, hd * 0.48, hd * 0.95];
    for (let zi = 0; zi < zSubset.length; zi++) {
      seeds.push({
        z: zSubset[zi] + (hash1(li * 31 + zi * 13) - 0.5) * 0.08,
        alt: coreAlts[li],
        radius: li <= 2 ? 0.028 : 0.022,
        phase: hash1(li * 57.3 + zi * 19.7)
      });
    }
  }
  // Outer terrain flow lanes
  for (const oz of [-HALF_Z * 0.72, -HALF_Z * 0.45, HALF_Z * 0.45, HALF_Z * 0.72]) {
    for (const alt of [0.65, 1.85]) {
      seeds.push({ z: oz, alt, radius: 0.020, phase: hash1(oz * 23.1 + alt * 41.7) });
    }
  }

  const maxSteps = 74;
  const ds = 0.25;
  for (let si = 0; si < seeds.length; si++) {
    const sd = seeds[si];
    const xStart = -HALF_X + 0.14;
    const g0 = smoothGround(xStart, sd.z);
    const pt = { x: xStart, y: g0.h + sd.alt, z: sd.z };
    const pts = [];
    const spds = [];

    for (let step = 0; step <= maxSteps; step++) {
      enforceBoundaries(pt);
      const k1 = sampleVelocity(pt.x, pt.y, pt.z);
      pts.push(new THREE.Vector3(pt.x, pt.y, pt.z));
      spds.push(k1.speedRatio);
      if (pt.x >= HALF_X - 0.15) break;

      const n1 = Math.hypot(k1.vx, k1.vy, k1.vz) || 1;
      const dx1 = (k1.vx / n1) * ds, dy1 = (k1.vy / n1) * ds, dz1 = (k1.vz / n1) * ds;

      const k2 = sampleVelocity(pt.x + dx1 * 0.5, pt.y + dy1 * 0.5, pt.z + dz1 * 0.5);
      const n2 = Math.hypot(k2.vx, k2.vy, k2.vz) || 1;
      const dx2 = (k2.vx / n2) * ds, dy2 = (k2.vy / n2) * ds, dz2 = (k2.vz / n2) * ds;

      const k3 = sampleVelocity(pt.x + dx2 * 0.5, pt.y + dy2 * 0.5, pt.z + dz2 * 0.5);
      const n3 = Math.hypot(k3.vx, k3.vy, k3.vz) || 1;
      const dx3 = (k3.vx / n3) * ds, dy3 = (k3.vy / n3) * ds, dz3 = (k3.vz / n3) * ds;

      const k4 = sampleVelocity(pt.x + dx3, pt.y + dy3, pt.z + dz3);
      const n4 = Math.hypot(k4.vx, k4.vy, k4.vz) || 1;
      const dx4 = (k4.vx / n4) * ds, dy4 = (k4.vy / n4) * ds, dz4 = (k4.vz / n4) * ds;

      pt.x += (dx1 + 2 * dx2 + 2 * dx3 + dx4) / 6;
      pt.y += (dy1 + 2 * dy2 + 2 * dy3 + dy4) / 6;
      pt.z += (dz1 + 2 * dz2 + 2 * dz3 + dz4) / 6;
    }

    if (pts.length < 4) continue;
    for (let pass = 0; pass < 2; pass++) {
      const snap = pts.map(p => p.clone());
      for (let k = 1; k < pts.length - 1; k++) {
        pts[k].x = snap[k - 1].x * 0.22 + snap[k].x * 0.56 + snap[k + 1].x * 0.22;
        pts[k].y = snap[k - 1].y * 0.22 + snap[k].y * 0.56 + snap[k + 1].y * 0.22;
        pts[k].z = snap[k - 1].z * 0.22 + snap[k].z * 0.56 + snap[k + 1].z * 0.22;
      }
    }
    emitTube(pts, spds, sd.radius, sd.phase, 0.0);
  }

  // GROUP B: RWIND 3 Leeward Recirculation Cavity Vortex Loops (Blue -> Cyan swirling eddies behind building)
  if (!openCanopy && hx + hw * 0.5 < HALF_X - 1.2) {
    const eddyCount = 10;
    const wakeCenterX = hx + hw * 0.55 + Math.min(1.65, hh * 0.72 + hw * 0.35);
    const wakeRx = Math.min(1.55, hh * 0.62 + hw * 0.28);
    const wakeRy = Math.max(0.32, hh * 0.42);
    for (let ei = 0; ei < eddyCount; ei++) {
      const side = (ei % 2 === 0 ? 1 : -1);
      const tier = Math.floor(ei / 2) / Math.max(1, Math.floor(eddyCount / 2) - 1);
      const zCenter = hz + side * mix(hd * 0.14, hd * 0.52, tier);
      const loopRx = wakeRx * mix(0.55, 1.05, hash1(ei * 17.3 + 4.1));
      const loopRy = wakeRy * mix(0.52, 0.96, hash1(ei * 29.1 + 2.7));
      const yCenter = hy + Math.max(0.45, hh * mix(0.46, 0.68, tier));
      const pts = [];
      const spds = [];
      const loopSegs = 34;
      const startAng = hash1(ei * 41.7) * Math.PI * 2;
      for (let k = 0; k <= loopSegs; k++) {
        const u = k / loopSegs;
        const theta = startAng + u * Math.PI * 1.65;
        // Helical recirculation arc: rises near leeward wall, rolls forward along upper shear layer, drifts gently downstream
        const ex = clamp(wakeCenterX - Math.cos(theta) * loopRx + u * 0.55, hx + hw * 0.56, HALF_X - 0.25);
        const ez = clamp(zCenter + Math.sin(theta) * (hd * 0.22) * side, -HALF_Z + 0.25, HALF_Z - 0.25);
        const gLocal = smoothGround(ex, ez).h;
        const ey = Math.max(gLocal + 0.18, yCenter + Math.sin(theta) * loopRy);
        pts.push(new THREE.Vector3(ex, ey, ez));
        // Slow deep-blue near cavity core, cyan along upper shear-layer crest
        const shearBoost = Math.max(0, Math.sin(theta)) * 0.28;
        spds.push(0.18 + shearBoost);
      }
      emitTube(pts, spds, 0.019, hash1(ei * 63.1), 1.0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aTubeOffset', new THREE.Float32BufferAttribute(tubeOffsets, 3));
  geo.setAttribute('aBaseRadius', new THREE.Float32BufferAttribute(baseRadii, 1));
  geo.setAttribute('aArcDist', new THREE.Float32BufferAttribute(arcDists, 1));
  geo.setAttribute('aArcTotal', new THREE.Float32BufferAttribute(arcTotals, 1));
  geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
  geo.setAttribute('aSpeedRatio', new THREE.Float32BufferAttribute(speedRatios, 1));
  geo.setAttribute('aIsEddy', new THREE.Float32BufferAttribute(isEddies, 1));
  geo.setIndex(indices);

  const mat = new THREE.ShaderMaterial({
    vertexShader: STREAM_VERT,
    fragmentShader: STREAM_FRAG,
    transparent: true,
    depthWrite: true,
    side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
      uWindSpeed: { value: 1.0 },
      uSunDir: { value: new THREE.Vector3(0.5, 0.78, 0.45).normalize() }
    }
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;
  return { mesh, geo, mat };
}

// ============================================================
// CRISP SWISS DRAFTING 2D ANNOTATION OVERLAY
// ============================================================
function project3D(vec3, camera, cssW, cssH) {
  const v = vec3.clone().project(camera);
  if (v.z > 1.0) return null;
  return {
    x: (v.x * 0.5 + 0.5) * cssW,
    y: (0.5 - v.y * 0.5) * cssH
  };
}

function drawDraftingTag(ctx, x, y, text, opts = {}) {
  ctx.save();
  ctx.font = opts.font || '600 11px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
  const tw = ctx.measureText(text).width;
  const padX = opts.padX || 8;
  const h = opts.h || 21;
  const w = tw + padX * 2;
  const rx = Math.round(x - w * 0.5);
  const ry = Math.round(y - h * 0.5);

  ctx.fillStyle = opts.bg || 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = opts.border || 'rgba(24, 24, 27, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(rx, ry, w, h, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = opts.color || '#18181B';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function drawHudOverlay(ctx, cssW, cssH, s, tm, heroBox, profileSys, camera, isSnapshot) {
  const ENGINE = root.GBWind && root.GBWind.ENGINE;
  if (!ENGINE || !tm || !heroBox) return;
  const isEn = s && s.lang === 'en';
  const zEval = Number((s && s.z) || 40);
  const topoRes = ENGINE.calcTopoEta((s && s.topo) || { type: 'flat' }, zEval);

  // Clean Swiss drafting label above the 3D ABL Wind Profile curve at inlet
  if (profileSys && profileSys.anchorTop) {
    const pProf = project3D(profileSys.anchorTop, camera, cssW, cssH);
    if (pProf && pProf.x > 40 && pProf.x < cssW - 40 && pProf.y > 46 && pProf.y < cssH - 40) {
      const lbl = isEn
        ? `ABL Profile · Class ${profileSys.cls} (α=${profileSys.alpha.toFixed(2)})`
        : `${profileSys.cls}类风速剖面 (α=${profileSys.alpha.toFixed(2)})`;
      drawDraftingTag(ctx, pProf.x, pProf.y, lbl, {
        bg: 'rgba(255, 255, 255, 0.90)',
        border: 'rgba(31, 78, 121, 0.28)',
        color: '#1F4E79'
      });
    }
  }

  // Clean Swiss wind direction arrow on left margin
  const arrowY = isSnapshot ? 54 : Math.min(138, cssH * 0.24);
  const arrowX = isSnapshot ? 34 : 26;
  ctx.save();
  ctx.strokeStyle = '#1F4E79';
  ctx.fillStyle = '#1F4E79';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(arrowX, arrowY);
  ctx.lineTo(arrowX + 34, arrowY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(arrowX + 34, arrowY);
  ctx.lineTo(arrowX + 27, arrowY - 4);
  ctx.lineTo(arrowX + 27, arrowY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.font = '700 10px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(isEn ? 'WIND' : '主导风向', arrowX, arrowY - 9);
  ctx.restore();

  // Building crest badge (η & drag cue)
  const pinTop = project3D(new THREE.Vector3(heroBox.x, heroBox.topY + 0.58, heroBox.z), camera, cssW, cssH);
  const pinBase = project3D(new THREE.Vector3(heroBox.x, heroBox.topY + 0.08, heroBox.z), camera, cssW, cssH);
  if (pinTop && pinBase && pinTop.y > 46 && pinTop.y < cssH - 46) {
    ctx.save();
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pinBase.x, pinBase.y);
    ctx.lineTo(pinTop.x, pinTop.y + 10);
    ctx.stroke();
    ctx.restore();

    const isDraggable = tm.type === 'peak' || tm.type === 'slope' || tm.type === 'offshore';
    const isSurge = topoRes.eta >= 1.35;
    const tagTxt = isDraggable && !isSnapshot
      ? `⇄ η = ${topoRes.eta.toFixed(2)}`
      : `η = ${topoRes.eta.toFixed(2)}`;
    drawDraftingTag(ctx, pinTop.x, pinTop.y, tagTxt, {
      bg: isSurge ? 'rgba(255, 247, 244, 0.95)' : 'rgba(255, 255, 255, 0.94)',
      border: isSurge ? 'rgba(185, 58, 43, 0.45)' : 'rgba(31, 78, 121, 0.30)',
      color: isSurge ? '#9F2B1D' : '#1F4E79'
    });
  }

  // Terrain engineering reference points A, B, C
  if (tm.type === 'peak' || tm.type === 'slope') {
    const pA = project3D(new THREE.Vector3(tm.xA, tm.heightAt(tm.xA, 0) + 0.15, 0.8), camera, cssW, cssH);
    const pB = project3D(new THREE.Vector3(tm.xB, tm.heightAt(tm.xB, 0) + 0.15, 1.15), camera, cssW, cssH);
    const pC = project3D(new THREE.Vector3(tm.xC, tm.heightAt(tm.xC, 0) + 0.15, 0.8), camera, cssW, cssH);
    if (pA) drawDraftingTag(ctx, pA.x, pA.y, 'A', { padX: 6, h: 18 });
    if (pB) drawDraftingTag(ctx, pB.x, pB.y, 'B', { padX: 6, h: 18, border: 'rgba(180, 83, 9, 0.45)', color: '#9A440B' });
    if (pC) drawDraftingTag(ctx, pC.x, pC.y, 'C', { padX: 6, h: 18 });
  } else if (tm.type === 'offshore') {
    const pMid = project3D(new THREE.Vector3((tm.coastX + tm.islandX) * 0.5, WATER_Y + 0.18, 0.9), camera, cssW, cssH);
    if (pMid) {
      drawDraftingTag(ctx, pMid.x, pMid.y, `L = ${Math.round(tm.distKm)} km`, {
        border: 'rgba(31, 78, 121, 0.35)',
        color: '#1F4E79'
      });
    }
  }

  // Minimal RWIND-style Velocity Color Scale Legend on right margin (calibrated to real v_z)
  if (cssW >= 680 && cssH >= 380) {
    const roughness = tm.cls || 'B';
    const w0 = Number((s && s.w0) || 0.45);
    const muZEff = ENGINE.calcMuZ(zEval, roughness) * topoRes.eta;
    const alt = Number((s && s.altitude) || 0) + zEval;
    const vRef = ENGINE.calcWindSpeed(muZEff * w0, alt).speed;
    const boxW = 66;
    const boxH = 148;
    const bx = cssW - boxW - (isSnapshot ? 20 : 18);
    const by = Math.round(cssH * 0.5 - boxH * 0.5);

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.90)';
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5F5C55';
    ctx.font = '700 9.5px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('v (m/s)', bx + boxW * 0.5, by + 14);

    const barX = bx + 10;
    const barY = by + 23;
    const barW = 10;
    const barH = boxH - 34;
    const grad = ctx.createLinearGradient(0, barY, 0, barY + barH);
    grad.addColorStop(0.00, '#DC2626');
    grad.addColorStop(0.18, '#EA580C');
    grad.addColorStop(0.38, '#EAB308');
    grad.addColorStop(0.60, '#16A34A');
    grad.addColorStop(0.80, '#06B6D4');
    grad.addColorStop(1.00, '#1D4ED8');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 3);
    ctx.fill();

    const ticks = [
      { f: 0.00, val: vRef * 1.45 },
      { f: 0.34, val: vRef * 1.05 },
      { f: 0.68, val: vRef * 0.60 },
      { f: 1.00, val: vRef * 0.15 }
    ];
    ctx.fillStyle = '#18181B';
    ctx.font = '600 9.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const tk of ticks) {
      const ty = barY + tk.f * barH;
      ctx.fillText(tk.val.toFixed(1), barX + barW + 6, ty);
    }
    ctx.restore();
  }
}

// ============================================================
// MAIN STAGE CONTROLLER
// ============================================================
function createStage(canvas, opts) {
  const safeOpts = opts || {};
  const mqlReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reducedMotion = Boolean(mqlReduce && mqlReduce.matches);
  const onReduceChange = e => { reducedMotion = Boolean(e.matches); };
  if (mqlReduce && mqlReduce.addEventListener) mqlReduce.addEventListener('change', onReduceChange);

  // Offscreen anti-aliased Three.js WebGL2 renderer (composited cleanly onto 2D canvas + overlay)
  const glCanvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance'
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const envRT = createStudioEnvTexture(renderer);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.58;

  // Gradient architectural studio sky dome
  const skyGeo = new THREE.SphereGeometry(95, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color('#F3F2EE') },
      uBot: { value: new THREE.Color('#E5E2DA') }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uBot;
      varying vec3 vDir;
      void main() {
        float h = smoothstep(-0.18, 0.58, vDir.y);
        gl_FragColor = vec4(mix(uBot, uTop, h), 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Studio Lights
  const hemiLight = new THREE.HemisphereLight('#F8FBFF', '#D6D1C7', 1.08);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#FFF9F0', 2.1);
  sunLight.position.set(15, 22, 14);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 65;
  sunLight.shadow.camera.left = -12;
  sunLight.shadow.camera.right = 12;
  sunLight.shadow.camera.top = 12;
  sunLight.shadow.camera.bottom = -12;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight('#DCE8F5', 0.48);
  rimLight.position.set(-14, 12, -12);
  scene.add(rimLight);

  // Shared Architectural Maquette Materials
  const mats = {
    terrainTop: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.90, metalness: 0.02 }),
    plinthSide: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.02 }),
    plinthLine: new THREE.LineBasicMaterial({ color: '#B4AFA4', transparent: true, opacity: 0.7 }),
    siteGridLine: new THREE.LineBasicMaterial({ color: '#CFCAC0', transparent: true, opacity: 0.55 }),
    studioFloor: new THREE.ShadowMaterial({ color: '#4B4842', opacity: 0.14 }),
    heroWall: new THREE.MeshStandardMaterial({ color: '#FAF9F6', roughness: 0.74, metalness: 0.02 }),
    roofCap: new THREE.MeshStandardMaterial({ color: '#E3E0D7', roughness: 0.55, metalness: 0.08 }),
    trimMetal: new THREE.MeshStandardMaterial({ color: '#C8CDD3', roughness: 0.36, metalness: 0.42 }),
    glass: new THREE.MeshStandardMaterial({ color: '#4F6980', roughness: 0.16, metalness: 0.38 }),
    plinthPad: new THREE.MeshStandardMaterial({ color: '#DEDAD0', roughness: 0.88, metalness: 0.02 }),
    heroEdge: new THREE.LineBasicMaterial({ color: '#7D786E', transparent: true, opacity: 0.46 }),
    accentRoof: new THREE.MeshStandardMaterial({ color: '#1F4E79', roughness: 0.48, metalness: 0.12 }),
    accentZone: new THREE.MeshStandardMaterial({ color: '#C84B31', roughness: 0.52, metalness: 0.06, transparent: true, opacity: 0.88 }),
    ghostBlock: new THREE.MeshStandardMaterial({ color: '#ECEAE4', roughness: 0.86, metalness: 0.02 }),
    ghostEdge: new THREE.LineBasicMaterial({ color: '#C5C0B6', transparent: true, opacity: 0.52 }),
    maquetteTree: new THREE.MeshStandardMaterial({ color: '#CFD5CA', roughness: 0.88, metalness: 0.0 })
  };

  const camera = new THREE.PerspectiveCamera(FOV_DEG, 16 / 9, 0.5, 160);
  const reflCamera = new THREE.PerspectiveCamera(FOV_DEG, 16 / 9, 0.5, 160);
  const clipWaterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -WATER_Y + 0.015);
  const biasMatrix = new THREE.Matrix4().set(
    0.5, 0.0, 0.0, 0.5,
    0.0, 0.5, 0.0, 0.5,
    0.0, 0.0, 0.5, 0.5,
    0.0, 0.0, 0.0, 1.0
  );
  const textureMatrix = new THREE.Matrix4();

  // Dynamic Scene Groups
  const worldRoot = new THREE.Group();
  scene.add(worldRoot);
  let waterSys = null;
  let streamSys = null;
  let profileSys = null;
  let currentTm = null;
  let currentHeroBox = null;
  let lastSceneKey = '';
  let heroScreenBox = null;

  let yaw = DEFAULT_YAW;
  let pitch = DEFAULT_PITCH;
  let zoom = DEFAULT_ZOOM;
  let targetYaw = DEFAULT_YAW;
  let targetPitch = DEFAULT_PITCH;
  let targetZoom = DEFAULT_ZOOM;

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

  function disposeObjectTree(obj) {
    obj.traverse(child => {
      if (child.geometry) child.geometry.dispose();
    });
  }

  function computeSceneKey(s) {
    const t = (s && s.topo) || {};
    const sv = (s && s.shapeVisual) || {};
    const sp = sv.params || {};
    return [
      s && s.roughness,
      s && s.H_bldg, s && s.B, s && s.z,
      t.type, t.H, t.tanAlpha, t.pos, t.basinEta, t.gorgeEta, t.seaDistKm,
      sv.id, sp.alpha, sp.fl, sp.db, sp.hd, sp.h1h, sp.ah, sp.beta,
      sp.openPct, sp.variant, sp.layout, sp.sd, sp.phi, sp.n, sp.shape
    ].join('|');
  }

  function rebuildWorld(s, light) {
    while (worldRoot.children.length > 0) {
      const ch = worldRoot.children.pop();
      disposeObjectTree(ch);
    }
    if (waterSys) {
      waterSys.dispose();
      waterSys = null;
    }
    if (streamSys) {
      streamSys.geo.dispose();
      streamSys.mat.dispose();
      streamSys = null;
    }
    if (profileSys) {
      profileSys.dispose();
      profileSys = null;
    }

    currentTm = createTerrainModel(s);
    const terrainGroup = buildTerrainGroup(currentTm, mats);
    worldRoot.add(terrainGroup);

    const heroRes = buildHeroBuildingGroup(s, currentTm, mats);
    currentHeroBox = heroRes.heroBox;
    worldRoot.add(heroRes.group);

    const clearR = Math.max(currentHeroBox.w, currentHeroBox.d) * 0.72;
    const contextRes = buildContextGroup(currentTm, currentHeroBox.x, currentHeroBox.z, clearR, mats);
    worldRoot.add(contextRes.group);

    if (currentTm.hasWater) {
      waterSys = createWaterSystem(currentTm, light);
      worldRoot.add(waterSys.group);
    }

    profileSys = buildWindProfile3D(currentTm);
    worldRoot.add(profileSys.group);

    streamSys = buildWindStreamlines(currentTm, currentHeroBox, contextRes.boxes);
    worldRoot.add(streamSys.mesh);
    frameDirty = true;
  }

  function updateStudioLights(light) {
    skyMat.uniforms.uTop.value.copy(light.bgTop);
    skyMat.uniforms.uBot.value.copy(light.bgBot);
    sunLight.color.copy(light.sunColor);
    sunLight.intensity = light.sunIntensity;
    sunLight.position.set(light.sunPos[0], light.sunPos[1], light.sunPos[2]);
    hemiLight.color.copy(light.hemiSky);
    hemiLight.groundColor.copy(light.hemiGround);
    hemiLight.intensity = light.hemiIntensity;
    rimLight.color.copy(light.rimColor);
    rimLight.intensity = light.rimIntensity;

    if (waterSys) {
      const u = waterSys.waterMat.uniforms;
      u.uSunDir.value.set(light.sunPos[0], light.sunPos[1], light.sunPos[2]).normalize();
      u.uShallowColor.value.copy(light.waterShallow);
      u.uDeepColor.value.copy(light.waterDeep);
      u.uSkyTint.value.copy(light.waterSkyTint);
      u.uReflStrength.value = light.reflStrength;
    }
    if (streamSys) {
      streamSys.mat.uniforms.uSunDir.value.set(light.sunPos[0], light.sunPos[1], light.sunPos[2]).normalize();
    }
  }

  function updateCameras(cssW, cssH, isSnapshot) {
    const aspect = cssW / Math.max(1, cssH);
    const isPortrait = aspect < 1.05;
    const dist = (isPortrait ? clamp(26.0 / Math.max(aspect, 0.44), 44, 58) : 29.0) / zoom;
    const lookY = isSnapshot ? 0.95 : 0.88;
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    camera.aspect = aspect;
    camera.position.set(Math.sin(yaw) * cp * dist, lookY + sp * dist, Math.cos(yaw) * cp * dist);
    camera.lookAt(0, lookY, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // Update mirrored reflection camera across y = WATER_Y
    reflCamera.aspect = aspect;
    reflCamera.fov = camera.fov;
    reflCamera.near = camera.near;
    reflCamera.far = camera.far;
    reflCamera.position.set(camera.position.x, 2 * WATER_Y - camera.position.y, camera.position.z);
    reflCamera.up.set(0, 1, 0);
    reflCamera.lookAt(0, 2 * WATER_Y - lookY, 0);
    reflCamera.updateProjectionMatrix();
    reflCamera.updateMatrixWorld();
  }

  function updateHeroScreenBox(cssW, cssH) {
    if (!currentHeroBox) {
      heroScreenBox = null;
      return;
    }
    const hb = currentHeroBox;
    const corners = [
      new THREE.Vector3(hb.x - hb.w * 0.6, hb.y, hb.z - hb.d * 0.6),
      new THREE.Vector3(hb.x + hb.w * 0.6, hb.y, hb.z + hb.d * 0.6),
      new THREE.Vector3(hb.x - hb.w * 0.6, hb.topY, hb.z + hb.d * 0.6),
      new THREE.Vector3(hb.x + hb.w * 0.6, hb.topY, hb.z - hb.d * 0.6)
    ];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const c of corners) {
      const p = project3D(c, camera, cssW, cssH);
      if (!p) continue;
      if (p.x < x0) x0 = p.x;
      if (p.y < y0) y0 = p.y;
      if (p.x > x1) x1 = p.x;
      if (p.y > y1) y1 = p.y;
    }
    heroScreenBox = (x0 < x1 && y0 < y1)
      ? { x0: x0 - 20, y0: y0 - 20, x1: x1 + 20, y1: y1 + 20 }
      : null;
  }

  function renderFrameTo(targetCtx, cssW, cssH, dpr, s, animT, isSnapshot) {
    const moodName = (s && s.sceneMood) || 'sunset';
    const light = resolveStudioLight(moodName, animT);
    const key = computeSceneKey(s);
    if (key !== lastSceneKey || !currentTm) {
      lastSceneKey = key;
      rebuildWorld(s, light);
    }
    updateStudioLights(light);

    const w0 = Number((s && s.w0) || 0.45);
    const windSpeed = clamp(0.65 + w0 * 0.9, 0.5, 2.5);
    if (streamSys) {
      streamSys.mat.uniforms.uTime.value = animT;
      streamSys.mat.uniforms.uWindSpeed.value = windSpeed;
    }

    const renderW = Math.round(cssW * dpr);
    const renderH = Math.round(cssH * dpr);
    if (glCanvas.width !== renderW || glCanvas.height !== renderH) {
      renderer.setPixelRatio(1);
      renderer.setSize(renderW, renderH, false);
    }

    updateCameras(cssW, cssH, isSnapshot);
    if (!isSnapshot) updateHeroScreenBox(cssW, cssH);

    // 1. Planar Water Reflection Pass (when water exists in scene)
    if (waterSys) {
      waterSys.group.visible = false;
      if (streamSys) streamSys.mesh.visible = false;
      if (profileSys) profileSys.group.visible = false;
      renderer.clippingPlanes = [clipWaterPlane];
      renderer.setRenderTarget(waterSys.reflTarget);
      renderer.clear();
      renderer.render(scene, reflCamera);
      renderer.setRenderTarget(null);
      renderer.clippingPlanes = [];
      waterSys.group.visible = true;
      if (streamSys) streamSys.mesh.visible = true;
      if (profileSys) profileSys.group.visible = true;

      textureMatrix.copy(biasMatrix)
        .multiply(reflCamera.projectionMatrix)
        .multiply(reflCamera.matrixWorldInverse);
      waterSys.waterMat.uniforms.uTextureMatrix.value.copy(textureMatrix);
      waterSys.waterMat.uniforms.uCameraPos.value.copy(camera.position);
      waterSys.waterMat.uniforms.uTime.value = animT;
      waterSys.waterMat.uniforms.uWindSpeed.value = windSpeed;
    }

    // 2. Main Architectural Pass
    renderer.render(scene, camera);

    // 3. Blit sharp full-DPR WebGL render + crisp vector Swiss annotations onto 2D canvas
    targetCtx.save();
    targetCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    targetCtx.imageSmoothingEnabled = true;
    targetCtx.drawImage(glCanvas, 0, 0, cssW, cssH);
    drawHudOverlay(targetCtx, cssW, cssH, s, currentTm, currentHeroBox, profileSys, camera, isSnapshot);
    targetCtx.restore();
  }

  function tick(ts) {
    if (!lastTs) lastTs = ts;
    const dt = clamp((ts - lastTs) / 1000, 0, 0.05);
    lastTs = ts;
    if (!reducedMotion) time += dt;

    const damp = reducedMotion ? 1 : Math.min(1, dt * 11);
    const camMoving = Math.abs(targetYaw - yaw) > 0.0004 || Math.abs(targetPitch - pitch) > 0.0004 || Math.abs(targetZoom - zoom) > 0.0004;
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

    const keyChanged = computeSceneKey(s) !== lastSceneKey;
    if (!reducedMotion || resized || camMoving || keyChanged || frameDirty) {
      frameDirty = false;
      const ctx = canvas.getContext('2d');
      renderFrameTo(ctx, cssW, cssH, dpr, s, time, false);
    }

    rafId = window.requestAnimationFrame(tick);
  }

  // Pointer Orbit & Building Drag Interaction
  function pointerInHeroBox(e) {
    if (!heroScreenBox) return false;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    return px >= heroScreenBox.x0 && px <= heroScreenBox.x1 && py >= heroScreenBox.y0 && py <= heroScreenBox.y1;
  }

  function updateCursor(e) {
    if (dragMode === 'hero') { canvas.style.cursor = 'ew-resize'; return; }
    if (dragMode === 'orbit') { canvas.style.cursor = 'grabbing'; return; }
    const s = safeOpts.getState ? safeOpts.getState() : {};
    const type = s && s.topo && s.topo.type;
    const canSlide = type === 'peak' || type === 'slope' || type === 'offshore';
    canvas.style.cursor = (canSlide && e && pointerInHeroBox(e)) ? 'ew-resize' : 'grab';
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
    if (canSlide && pointerInHeroBox(e) && currentHeroBox) {
      dragMode = 'hero';
      dragStartVal = type === 'offshore'
        ? Number((s.topo && s.topo.seaDistKm != null) ? s.topo.seaDistKm : 50)
        : Number((s.topo && s.topo.pos != null) ? s.topo.pos : 0);
      dragStartScreenX = e.clientX;
      dragStartScreenY = e.clientY;
      const rect = canvas.getBoundingClientRect();
      const hb = currentHeroBox;
      const p0 = project3D(new THREE.Vector3(hb.x, hb.y, hb.z), camera, rect.width || 1280, rect.height || 720);
      const p1 = project3D(new THREE.Vector3(hb.x + 1, hb.y, hb.z), camera, rect.width || 1280, rect.height || 720);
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
    } else if (dragMode === 'hero' && currentTm) {
      const s = safeOpts.getState ? safeOpts.getState() : {};
      const type = s && s.topo && s.topo.type;
      const dx = e.clientX - dragStartScreenX;
      const dy = e.clientY - dragStartScreenY;
      const axisLen2 = Math.max(16, dragAxisScreenX * dragAxisScreenX + dragAxisScreenY * dragAxisScreenY);
      const deltaWorldX = (dx * dragAxisScreenX + dy * dragAxisScreenY) / axisLen2;
      if ((type === 'peak' || type === 'slope') && safeOpts.onDragPosition) {
        const baseWorldX = currentTm.posToX(dragStartVal);
        const nextPos = Math.round(clamp(currentTm.xToPos(baseWorldX + deltaWorldX), -1.15, 1.15) * 20) / 20;
        safeOpts.onDragPosition(nextPos);
      } else if (type === 'offshore' && safeOpts.onDragSeaDist) {
        const baseWorldX = mix(currentTm.minIx, currentTm.maxIx, dragStartVal / 120);
        const km = currentTm.xToDistKm(baseWorldX + deltaWorldX);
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

  // Initial synchronous render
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
      if (mqlReduce && mqlReduce.removeEventListener) mqlReduce.removeEventListener('change', onReduceChange);
      if (waterSys) waterSys.dispose();
      if (profileSys) profileSys.dispose();
      if (streamSys) { streamSys.geo.dispose(); streamSys.mat.dispose(); }
      disposeObjectTree(worldRoot);
      Object.values(mats).forEach(m => m.dispose());
      skyGeo.dispose(); skyMat.dispose();
      envRT.dispose();
      renderer.dispose();
    },
    snapshotPixelCanvas() {
      const s = safeOpts.getState ? safeOpts.getState() : {};
      const snapW = 1280;
      const snapH = 720;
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
root.GBWind.TERRAIN_STAGE = { createStage };

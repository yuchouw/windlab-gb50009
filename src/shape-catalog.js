/**
 * GB 50009-2012 Table 8.3.1 (Items 1-39) & Table 8.3.3 (Items 1-3) + Clause 8.3.3(2)
 * Complete parametric shape factor catalog with live interpolation, uniform 56x40 tactical icons,
 * and spacious 320x180 dark-game blueprint diagrams.
 */
(function (root) {
  'use strict';

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function numOr(v, fallback) {
    return Number.isFinite(v) ? v : fallback;
  }

  function f1(v) {
    return (Math.round(v * 10) / 10).toString();
  }

  function lerpPts(x, pts) {
    if (x <= pts[0][0]) return pts[0][1];
    const last = pts.length - 1;
    if (x >= pts[last][0]) return pts[last][1];
    for (let i = 0; i < last; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      if (x >= x0 && x <= x1) {
        return y0 + (y1 - y0) * ((x - x0) / (x1 - x0 || 1));
      }
    }
    return pts[last][1];
  }

  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  function round3(v) {
    return Math.round(v * 1000) / 1000;
  }

  function fmtMu(v) {
    const r = Math.round(v * 100) / 100;
    if (Math.abs(r) < 1e-9) return '0.00';
    return (r > 0 ? '+' : '') + r.toFixed(2);
  }

  // Item 2 windward roof slope μ_s(α) with Note 2: |μ_s| >= 0.1
  function item2WindwardMu(alphaDeg) {
    const raw = lerpPts(alphaDeg, [[15, -0.6], [30, 0.0], [60, 0.8]]);
    const floored = Math.abs(raw) < 0.1 ? (raw >= 0 ? 0.1 : -0.1) : raw;
    return { raw: round3(raw), mu: round3(floored), note2Triggered: Math.abs(raw) < 0.1 };
  }

  // Item 4 windward arch μ_s(f/l) with Note 2: |μ_s| >= 0.1
  function item4WindwardMu(flRatio) {
    const raw = lerpPts(flRatio, [[0.1, -0.8], [0.2, 0.0], [0.5, 0.6]]);
    const floored = Math.abs(raw) < 0.1 ? (raw >= 0 ? 0.1 : -0.1) : raw;
    return { raw: round3(raw), mu: round3(floored), note2Triggered: Math.abs(raw) < 0.1 };
  }

  function surf(key, labelZh, labelEn, mu, isRoof = false, note = '') {
    return { key, labelZh, labelEn, mu: round3(mu), isRoof, note };
  }

  // =========================================================================
  // 1. Uniform 56x40 Swiss Architectural Icon Renderer
  // =========================================================================
  function themeSvgLight(markup) {
    return String(markup)
      .replace(/#FAF4EE|#F4EAE1/gi, '#18181B')
      .replace(/#F5A65B/gi, '#1F4E79')
      .replace(/#FCD38D/gi, '#1F4E79')
      .replace(/#1A1226|#1E152C/gi, '#FFFFFF')
      .replace(/#F97068/gi, '#B93A2B')
      .replace(/#4FD1C5/gi, '#0F766E')
      .replace(/#B8A3B8|#8B6D88/gi, '#7D786E')
      .replace(/rgba\(245,\s*166,\s*91,/gi, 'rgba(31,78,121,')
      .replace(/rgba\(246,\s*185,\s*133,/gi, 'rgba(24,24,27,')
      .replace(/rgba\(79,\s*209,\s*197,/gi, 'rgba(15,118,110,')
      .replace(/rgba\(249,\s*112,\s*104,/gi, 'rgba(185,58,43,')
      .replace(/rgba\(184,\s*163,\s*184,/gi, 'rgba(125,120,110,');
  }

  function iconWrap(body, opts) {
    const cfg = opts || {};
    const showWind = cfg.wind !== false;
    const groundY = cfg.groundY === undefined ? 34 : cfg.groundY;
    let out = '';
    if (groundY !== null) {
      out += `<line x1="8" y1="${groundY}" x2="52" y2="${groundY}" stroke="#C9C4B8" stroke-width="1.2" stroke-linecap="round"/>`;
    }
    if (showWind) {
      const wy = cfg.windY || 19;
      out += `<path d="M3,${wy - 2.5} L9.5,${wy - 2.5} M7.2,${wy - 5} L10,${wy - 2.5} L7.2,${wy} M4,${wy + 3.2} L8.5,${wy + 3.2}" fill="none" stroke="#1F4E79" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    out += `<g fill="rgba(31,78,121,0.08)" stroke="#18181B" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${themeSvgLight(body)}</g>`;
    return `<svg viewBox="0 0 56 40" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${out}</svg>`;
  }

  // =========================================================================
  // 2. Spacious 320x180 Swiss Architectural Drafting Blueprint Renderer
  // =========================================================================
  const BP_GRID = (() => {
    let g = '<g stroke="rgba(24,24,27,0.055)" stroke-width="1">';
    for (let x = 40; x < 320; x += 40) {
      g += `<line x1="${x}" y1="8" x2="${x}" y2="172"/>`;
    }
    for (let y = 30; y < 180; y += 30) {
      g += `<line x1="8" y1="${y}" x2="312" y2="${y}"/>`;
    }
    g += '</g>';
    g += '<g stroke="rgba(31,78,121,0.14)" stroke-width="1">';
    for (let x = 40; x < 320; x += 80) {
      for (let y = 30; y < 180; y += 60) {
        g += `<path d="M${x - 2.5},${y} L${x + 2.5},${y} M${x},${y - 2.5} L${x},${y + 2.5}"/>`;
      }
    }
    g += '</g>';
    g += '<path d="M6,16 L6,6 L16,6 M304,6 L314,6 L314,16 M6,164 L6,174 L16,174 M304,174 L314,174 L314,164" fill="none" stroke="rgba(24,24,27,0.22)" stroke-width="1.1" stroke-linecap="round"/>';
    return g;
  })();

  function svgWrap(body, viewBox = '0 0 320 180') {
    return `<svg viewBox="${viewBox}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${BP_GRID}<g font-family="Plus Jakarta Sans, Noto Sans SC, sans-serif">${themeSvgLight(body)}</g></svg>`;
  }

  function groundLine(y = 146, x1 = 20, x2 = 300) {
    let ticks = '';
    for (let x = x1 + 8; x < x2 - 4; x += 16) {
      ticks += `M${x},${y} L${x - 4},${y + 5} `;
    }
    return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#9A958B" stroke-width="1.4" stroke-linecap="round"/>` +
      `<path d="${ticks.trim()}" fill="none" stroke="rgba(24,24,27,0.18)" stroke-width="1"/>`;
  }

  function windArrow(x1 = 14, y = 84, x2 = 52) {
    const yy = f1(y);
    const tipX = x2;
    const shaftEnd = x2 - 6;
    return `<g>` +
      `<line x1="${x1}" y1="${yy}" x2="${shaftEnd}" y2="${yy}" stroke="rgba(31,78,121,0.16)" stroke-width="4.8" stroke-linecap="round"/>` +
      `<line x1="${x1}" y1="${yy}" x2="${shaftEnd}" y2="${yy}" stroke="#1F4E79" stroke-width="2" stroke-linecap="round"/>` +
      `<polygon points="${tipX},${yy} ${tipX - 8},${f1(y - 4.0)} ${tipX - 6.2},${yy} ${tipX - 8},${f1(y + 4.0)}" fill="#1F4E79"/>` +
      `<line x1="${x1 + 3}" y1="${f1(y - 10)}" x2="${shaftEnd - 8}" y2="${f1(y - 10)}" stroke="rgba(31,78,121,0.34)" stroke-width="1.15" stroke-linecap="round" stroke-dasharray="6,4"/>` +
      `<line x1="${x1 + 6}" y1="${f1(y + 10)}" x2="${shaftEnd - 6}" y2="${f1(y + 10)}" stroke="rgba(31,78,121,0.34)" stroke-width="1.15" stroke-linecap="round" stroke-dasharray="6,4"/>` +
      `</g>`;
  }

  function approxTextWidth(str, fontSize) {
    let w = 0;
    for (let i = 0; i < str.length; i++) {
      w += str.charCodeAt(i) > 255 ? fontSize * 0.98 : fontSize * 0.62;
    }
    return w;
  }

  function muTag(x, y, val, customText) {
    const num = Number(val);
    const text = customText || fmtMu(num);
    const color = num > 0.001 ? '#B93A2B' : num < -0.001 ? '#0F766E' : '#5F5C55';
    const border = num > 0.001 ? 'rgba(185,58,43,0.45)' : num < -0.001 ? 'rgba(15,118,110,0.45)' : 'rgba(24,24,27,0.22)';
    const fs = 10.5;
    const pillH = 19;
    const pillW = Math.max(40, Math.ceil(approxTextWidth(text, fs) + 12));
    const cx = clamp(numOr(x, 160), pillW / 2 + 5, 315 - pillW / 2);
    const cy = clamp(numOr(y, 90), pillH / 2 + 4, 176 - pillH / 2);
    const rx = f1(cx - pillW / 2);
    const ry = f1(cy - pillH / 2);
    return `<g>` +
      `<rect x="${rx}" y="${ry}" width="${pillW}" height="${pillH}" rx="4" fill="#FFFFFF" fill-opacity="0.96" stroke="${border}" stroke-width="1.1"/>` +
      `<text x="${f1(cx)}" y="${f1(cy + 3.6)}" fill="${color}" font-size="${fs}" font-weight="700" text-anchor="middle">${text}</text>` +
      `</g>`;
  }

  function dimBadge(x, y, text) {
    const fs = 9.5;
    const h = 16;
    const w = Math.max(42, Math.ceil(approxTextWidth(text, fs) + 12));
    const cx = clamp(numOr(x, 160), w / 2 + 6, 314 - w / 2);
    const cy = clamp(numOr(y, 165), h / 2 + 4, 176 - h / 2);
    return `<g>` +
      `<rect x="${f1(cx - w / 2)}" y="${f1(cy - h / 2)}" width="${w}" height="${h}" rx="4" fill="#F6F5F1" stroke="#D5D1C8" stroke-width="1"/>` +
      `<text x="${f1(cx)}" y="${f1(cy + 3.2)}" fill="#1F4E79" font-size="${fs}" font-weight="600" text-anchor="middle">${text}</text>` +
      `</g>`;
  }

  function slopeRise(halfSpan, alphaDeg, minRise = 4, maxRise = 68) {
    const a = clamp(numOr(alphaDeg, 15), 0, 75);
    return clamp(halfSpan * Math.tan((a * Math.PI) / 180), minRise, maxRise);
  }

  function angleArc(vx, vy, alphaDeg, r = 24) {
    const a = clamp(numOr(alphaDeg, 0), 0, 72);
    const refEnd = f1(vx + r + 10);
    let out = `<line x1="${f1(vx)}" y1="${f1(vy)}" x2="${refEnd}" y2="${f1(vy)}" stroke="rgba(31,78,121,0.36)" stroke-width="1" stroke-dasharray="3,3"/>`;
    if (a >= 3) {
      const rad = (a * Math.PI) / 180;
      const ex = f1(vx + r * Math.cos(rad));
      const ey = f1(vy - r * Math.sin(rad));
      out += `<path d="M${f1(vx + r)},${f1(vy)} A${r},${r} 0 0 0 ${ex},${ey}" fill="none" stroke="#1F4E79" stroke-width="1.3"/>`;
    }
    return out;
  }

  function makeBlueprintElevation(roofPath, groundY = 146, labels = [], extraSvg = '', windY = 82) {
    let body = groundLine(groundY);
    body += windArrow(14, windY, 52);
    body += `<path d="${roofPath}" fill="rgba(31,78,121,0.08)" stroke="#18181B" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (extraSvg) body += extraSvg;
    for (const lb of labels) {
      body += muTag(lb[0], lb[1], lb[2], lb[3]);
    }
    return svgWrap(body);
  }

  const SHAPE_CATALOG = [
    // 1. 封闭式落地双坡屋面
    {
      id: '8.3.1-01',
      itemNo: 1,
      tableRef: '表8.3.1 第1项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '封闭式落地双坡屋面',
      titleEn: 'Enclosed ground-level gable roof',
      shortTitleZh: '落地双坡',
      shortTitleEn: 'Ground Gable',
      params: [{ key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 0, max: 65, step: 1, default: 25 }],
      notesZh: '中间值按线性插值法计算（0°→0.0，30°→+0.2，≥60°→+0.8）。',
      notesEn: 'Linear interpolation between 0° (0.0), 30° (+0.2), ≥60° (+0.8).',
      computeSurfaces(p) {
        const wMu = lerpPts(p.alpha, [[0, 0.0], [30, 0.2], [60, 0.8]]);
        return [
          surf('wind_roof', '迎风坡面', 'Windward slope', wMu, true),
          surf('lee_roof', '背风坡面', 'Leeward slope', -0.5, true)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M16,34 L33,12 L50,34 Z"/>');
      },
      renderSvg(p, s) {
        const alpha = numOr(p && p.alpha, 25);
        const gy = 144;
        const rise = slopeRise(84, alpha, 10, 96);
        const peakY = gy - rise;
        const tagY = clamp(peakY + rise * 0.42 - 18, 24, 114);
        const extra = angleArc(76, gy, alpha, 28) + dimBadge(160, 165, `α = ${Math.round(alpha)}°`);
        return makeBlueprintElevation(
          `M76,${gy} L160,${f1(peakY)} L244,${gy} Z`,
          gy,
          [[108, tagY, s[0].mu], [212, tagY, s[1].mu]],
          extra,
          clamp(gy - rise * 0.48, 74, 116)
        );
      }
    },

    // 2. 封闭式双坡屋面
    {
      id: '8.3.1-02',
      itemNo: 2,
      tableRef: '表8.3.1 第2项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '封闭式双坡屋面',
      titleEn: 'Enclosed gable-roof building',
      shortTitleZh: '封闭双坡',
      shortTitleEn: 'Gable Bldg',
      params: [{ key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 0, max: 65, step: 1, default: 15 }],
      notesZh: '注1：中间值线性插值；注2：迎风坡面 μ_s 的绝对值不小于0.1（接近30°时提供±0.1双号包络）。',
      notesEn: 'Note 1: Linear interpolation; Note 2: |μ_s| >= 0.1 floor applied.',
      computeSurfaces(p) {
        const res = item2WindwardMu(p.alpha);
        const list = [
          surf('wind_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('wind_roof', '迎风屋面', 'Windward roof', res.mu, true, res.note2Triggered ? '注2: |μ_s|≥0.1' : ''),
          surf('lee_roof', '背风屋面', 'Leeward roof', -0.5, true),
          surf('lee_wall', '背风墙面', 'Leeward wall', -0.5, false),
          surf('side_wall', '山墙/侧面', 'Side gable wall', -0.7, false)
        ];
        if (res.note2Triggered && Math.abs(res.raw) < 0.099) {
          list.push(surf('wind_roof_alt', '迎风屋面(反号包络)', 'Windward roof (alt sign)', -res.mu, true, '注2: 正负包络'));
        }
        return list;
      },
      renderIconSvg() {
        return iconWrap('<path d="M18,34 L18,19 L33,9 L48,19 L48,34 Z"/>');
      },
      renderSvg(p, s) {
        const alpha = numOr(p && p.alpha, 15);
        const gy = 144;
        const eaveY = 96;
        const rise = slopeRise(74, alpha, 4, 62);
        const peakY = eaveY - rise;
        const roofTagY = clamp(peakY + rise * 0.36 - 18, 20, 72);
        const extra = `<line x1="86" y1="${eaveY}" x2="234" y2="${eaveY}" stroke="rgba(246,185,133,0.22)" stroke-width="1" stroke-dasharray="4,3"/>` +
          angleArc(86, eaveY, alpha, 24) +
          dimBadge(160, 165, `α = ${Math.round(alpha)}°`);
        return makeBlueprintElevation(
          `M86,${gy} L86,${eaveY} L160,${f1(peakY)} L234,${eaveY} L234,${gy} Z`,
          gy,
          [
            [56, 122, 0.8],
            [114, roofTagY, s[1].mu],
            [206, roofTagY, -0.5],
            [266, 122, -0.5],
            [160, 122, -0.7]
          ],
          extra,
          72
        );
      }
    },

    // 3. 封闭式落地拱形屋面
    {
      id: '8.3.1-03',
      itemNo: 3,
      tableRef: '表8.3.1 第3项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '封闭式落地拱形屋面',
      titleEn: 'Enclosed ground-level arch roof',
      shortTitleZh: '落地拱顶',
      shortTitleEn: 'Ground Arch',
      params: [{ key: 'fl', labelZh: '矢跨比 f/l', labelEn: 'Rise-to-span f/l', min: 0.1, max: 0.5, step: 0.05, default: 0.25 }],
      notesZh: '中间值按线性插值法计算（0.1→+0.1，0.2→+0.2，0.5→+0.6）。',
      notesEn: 'Linear interpolation for f/l between 0.1 and 0.5.',
      computeSurfaces(p) {
        const wMu = lerpPts(p.fl, [[0.1, 0.1], [0.2, 0.2], [0.5, 0.6]]);
        return [
          surf('wind_arch', '迎风拱面', 'Windward arch', wMu, true),
          surf('crown_arch', '拱顶区', 'Arch crown', -0.8, true),
          surf('lee_arch', '背风拱面', 'Leeward arch', -0.5, true)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M16,34 Q33,4 50,34 Z"/>');
      },
      renderSvg(p, s) {
        const fl = clamp(numOr(p && p.fl, 0.25), 0.1, 0.5);
        const gy = 144;
        const rise = clamp(168 * fl, 16, 86);
        const crownY = gy - rise;
        const ctrlY = gy - 2 * rise;
        const sideY = clamp(gy - rise * 0.52 - 8, 56, 118);
        const extra = `<line x1="160" y1="${f1(crownY)}" x2="160" y2="${gy}" stroke="rgba(245,166,91,0.45)" stroke-width="1.1" stroke-dasharray="3,3"/>` +
          dimBadge(160, 165, `f/l = ${fl.toFixed(2)}`);
        return makeBlueprintElevation(
          `M76,${gy} Q160,${f1(ctrlY)} 244,${gy} Z`,
          gy,
          [
            [82, sideY, s[0].mu],
            [160, clamp(crownY - 16, 18, 94), -0.8],
            [238, sideY, -0.5]
          ],
          extra,
          clamp(gy - rise * 0.5, 76, 118)
        );
      }
    },

    // 4. 封闭式拱形屋面
    {
      id: '8.3.1-04',
      itemNo: 4,
      tableRef: '表8.3.1 第4项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '封闭式拱形屋面',
      titleEn: 'Enclosed arch-roof building',
      shortTitleZh: '封闭拱顶',
      shortTitleEn: 'Arch Bldg',
      params: [{ key: 'fl', labelZh: '矢跨比 f/l', labelEn: 'Rise-to-span f/l', min: 0.1, max: 0.5, step: 0.05, default: 0.20 }],
      notesZh: '注2：迎风拱面 μ_s 绝对值不小于0.1（f/l=0.2处提供±0.1）。',
      notesEn: 'Note 2: |μ_s| >= 0.1 floor applied.',
      computeSurfaces(p) {
        const res = item4WindwardMu(p.fl);
        const list = [
          surf('wind_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('wind_arch', '迎风拱面', 'Windward arch', res.mu, true, res.note2Triggered ? '注2: |μ_s|≥0.1' : ''),
          surf('crown_arch', '拱顶区', 'Arch crown', -0.8, true),
          surf('lee_arch', '背风拱面', 'Leeward arch', -0.5, true),
          surf('lee_wall', '背风墙面', 'Leeward wall', -0.5, false)
        ];
        if (res.note2Triggered && Math.abs(res.raw) < 0.099) {
          list.push(surf('wind_arch_alt', '迎风拱面(反号包络)', 'Windward arch (alt)', -res.mu, true, '注2: 正负包络'));
        }
        return list;
      },
      renderIconSvg() {
        return iconWrap('<path d="M18,34 L18,21 Q33,5 48,21 L48,34 Z"/>');
      },
      renderSvg(p, s) {
        const fl = clamp(numOr(p && p.fl, 0.2), 0.1, 0.5);
        const gy = 144;
        const eaveY = 102;
        const rise = clamp(148 * fl, 14, 62);
        const crownY = eaveY - rise;
        const ctrlY = eaveY - 2 * rise;
        const sideY = clamp(eaveY - rise * 0.52 - 14, 38, 82);
        const extra = `<line x1="86" y1="${eaveY}" x2="234" y2="${eaveY}" stroke="rgba(246,185,133,0.22)" stroke-width="1" stroke-dasharray="4,3"/>` +
          `<line x1="160" y1="${f1(crownY)}" x2="160" y2="${eaveY}" stroke="rgba(245,166,91,0.45)" stroke-width="1.1" stroke-dasharray="3,3"/>` +
          dimBadge(160, 165, `f/l = ${fl.toFixed(2)}`);
        return makeBlueprintElevation(
          `M86,${gy} L86,${eaveY} Q160,${f1(ctrlY)} 234,${eaveY} L234,${gy} Z`,
          gy,
          [
            [56, 124, 0.8],
            [92, sideY, s[1].mu],
            [160, clamp(crownY - 16, 18, 66), -0.8],
            [228, sideY, -0.5],
            [266, 124, -0.5]
          ],
          extra,
          76
        );
      }
    },

    // 5. 封闭式单坡屋面
    {
      id: '8.3.1-05',
      itemNo: 5,
      tableRef: '表8.3.1 第5项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '封闭式单坡屋面',
      titleEn: 'Enclosed monopitch roof',
      shortTitleZh: '封闭单坡',
      shortTitleEn: 'Monopitch',
      params: [{ key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 0, max: 60, step: 1, default: 12 }],
      notesZh: '迎风坡面的 μ_s 按第2项采用；当高边迎风时屋面为负压 -0.5。',
      notesEn: 'Windward slope per Item 2; high-eave windward roof is -0.5.',
      computeSurfaces(p) {
        const wSlope = item2WindwardMu(p.alpha).mu;
        return [
          surf('wind_wall_low', '矮墙迎风面', 'Low wall windward', 0.8, false),
          surf('wind_roof', '屋面迎风坡(按第2项)', 'Windward roof slope', wSlope, true),
          surf('lee_wall_high', '高墙背风面', 'High wall leeward', -0.5, false),
          surf('rev_roof', '高边迎风时屋面', 'Roof (high eave windward)', -0.5, true)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M18,34 L18,22 L48,11 L48,34 Z"/>');
      },
      renderSvg(p, s) {
        const alpha = numOr(p && p.alpha, 12);
        const gy = 144;
        const lowY = 108;
        const rise = slopeRise(148, alpha, 5, 70);
        const highY = lowY - rise;
        const extra = angleArc(86, lowY, alpha, 28) + dimBadge(160, 165, `α = ${Math.round(alpha)}°`);
        return makeBlueprintElevation(
          `M86,${gy} L86,${lowY} L234,${f1(highY)} L234,${gy} Z`,
          gy,
          [
            [56, 126, 0.8],
            [156, clamp((lowY + highY) / 2 - 18, 22, 86), s[1].mu],
            [266, clamp((highY + gy) / 2, 84, 126), -0.5]
          ],
          extra,
          78
        );
      }
    },

    // 6. 封闭式高低双坡屋面
    {
      id: '8.3.1-06',
      itemNo: 6,
      tableRef: '表8.3.1 第6项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '封闭式高低双坡屋面',
      titleEn: 'Enclosed split-level gable roof',
      shortTitleZh: '高低双坡',
      shortTitleEn: 'Split Gable',
      params: [{ key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 0, max: 60, step: 1, default: 15 }],
      notesZh: '迎风坡面按第2项采用；高低错层立面在顺风向与反向分别取 -0.6/-0.2 与 +0.8/-0.5。',
      notesEn: 'Windward slopes follow Item 2.',
      computeSurfaces(p) {
        const wSlope = item2WindwardMu(p.alpha).mu;
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('w_slope', '迎风坡面(按第2项)', 'Windward slope', wSlope, true),
          surf('step_lee', '错层背风/高跨顶', 'Split step / high roof', -0.6, true),
          surf('step_wind', '高跨迎风墙(左风)', 'High bay step wall', 0.8, false),
          surf('low_roof_rev', '低跨屋面(近高跨)', 'Low bay near step', -0.2, true),
          surf('lee_roof', '另一侧背风屋面', 'Leeward roof', -0.5, true),
          surf('lee_wall', '背风墙面', 'Leeward wall', -0.5, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M16,34 L16,22 L34,11 L34,20 L50,24 L50,34 Z"/>');
      },
      renderSvg(p, s) {
        const alpha = numOr(p && p.alpha, 15);
        const gy = 144;
        const leftEaveY = 100;
        const rise = slopeRise(84, alpha, 8, 56);
        const ridgeY = leftEaveY - rise;
        const stepY = clamp(ridgeY + 34, 84, 102);
        const extra = `<line x1="160" y1="${f1(stepY)}" x2="160" y2="${gy}" stroke="rgba(246,185,133,0.22)" stroke-width="1" stroke-dasharray="3,3"/>` +
          angleArc(76, leftEaveY, alpha, 24) +
          dimBadge(160, 165, `α = ${Math.round(alpha)}°`);
        return makeBlueprintElevation(
          `M76,${gy} L76,${leftEaveY} L160,${f1(ridgeY)} L160,${f1(stepY)} L246,108 L246,${gy} Z`,
          gy,
          [
            [48, 124, 0.8],
            [110, clamp((leftEaveY + ridgeY) / 2 - 18, 22, 74), s[1].mu],
            [180, clamp(ridgeY + 8, 30, 58), -0.6],
            [236, clamp(stepY - 10, 68, 88), -0.2],
            [276, 126, -0.5]
          ],
          extra,
          74
        );
      }
    },

    // 7. 封闭式带天窗双坡屋面
    {
      id: '8.3.1-07',
      itemNo: 7,
      tableRef: '表8.3.1 第7项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '封闭式带天窗双坡屋面',
      titleEn: 'Enclosed gable roof with monitor',
      shortTitleZh: '天窗双坡',
      shortTitleEn: 'Monitor Gable',
      params: [],
      notesZh: '带天窗的拱形屋面可按本图采用。',
      notesEn: 'Monitor-equipped arch roofs may also reference this item.',
      computeSurfaces() {
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('w_roof', '迎风屋面', 'Windward slope', -0.2, true),
          surf('mon_w', '天窗迎风面', 'Monitor windward', 0.6, false),
          surf('mon_top', '天窗顶面', 'Monitor top', -0.7, true),
          surf('mon_l', '天窗背风面', 'Monitor leeward', -0.6, false),
          surf('l_roof', '背风屋面', 'Leeward slope', -0.6, true),
          surf('l_wall', '背风墙面', 'Leeward wall', -0.5, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M16,34 L16,22 L27,16 L27,10 L39,10 L39,16 L50,22 L50,34 Z"/><line x1="27" y1="13" x2="39" y2="13" stroke="#F5A65B" stroke-width="1.3"/>');
      },
      renderSvg() {
        const extra = `<line x1="128" y1="54" x2="128" y2="74" stroke="#F5A65B" stroke-width="2.4"/>` +
          `<line x1="192" y1="54" x2="192" y2="74" stroke="#F5A65B" stroke-width="2.4"/>`;
        return makeBlueprintElevation(
          'M72,146 L72,102 L128,76 L128,48 L192,48 L192,76 L248,102 L248,146 Z',
          146,
          [
            [42, 126, 0.8],
            [86, 82, -0.2],
            [98, 52, 0.6],
            [160, 26, -0.7],
            [222, 52, -0.6],
            [236, 82, -0.6],
            [278, 126, -0.5]
          ],
          extra,
          76
        );
      }
    },

    // 8. 封闭式双跨双坡屋面
    {
      id: '8.3.1-08',
      itemNo: 8,
      tableRef: '表8.3.1 第8项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '封闭式双跨双坡屋面',
      titleEn: 'Enclosed two-span gable roof',
      shortTitleZh: '双跨双坡',
      shortTitleEn: '2-Span Gable',
      params: [{ key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 0, max: 60, step: 1, default: 15 }],
      notesZh: '迎风坡面 μ_s 按第2项采用；其余跨坡面取 -0.5 / -0.4。',
      notesEn: 'First windward slope follows Item 2.',
      computeSurfaces(p) {
        const wSlope = item2WindwardMu(p.alpha).mu;
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('s1_w', '第1跨迎风坡(按第2项)', 'Span 1 windward', wSlope, true),
          surf('s1_l', '第1跨背风坡', 'Span 1 leeward', -0.5, true),
          surf('s2_w', '第2跨迎风坡', 'Span 2 windward', -0.4, true),
          surf('s2_l', '第2跨背风坡', 'Span 2 leeward', -0.4, true),
          surf('l_wall', '背风墙面', 'Leeward wall', -0.4, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M15,34 L15,21 L24,13 L33,21 L42,13 L51,21 L51,34 Z"/>');
      },
      renderSvg(p, s) {
        const alpha = numOr(p && p.alpha, 15);
        const gy = 144;
        const eaveY = 102;
        const rise = slopeRise(46, alpha, 5, 48);
        const peakY = eaveY - rise;
        const tagY = clamp(peakY - 16, 20, 74);
        const extra = `<line x1="160" y1="${eaveY}" x2="160" y2="${gy}" stroke="rgba(246,185,133,0.22)" stroke-width="1" stroke-dasharray="3,3"/>` +
          angleArc(68, eaveY, alpha, 20) +
          dimBadge(160, 165, `α = ${Math.round(alpha)}°`);
        return makeBlueprintElevation(
          `M68,${gy} L68,${eaveY} L114,${f1(peakY)} L160,${eaveY} L206,${f1(peakY)} L252,${eaveY} L252,${gy} Z`,
          gy,
          [
            [40, 124, 0.8],
            [82, tagY, s[1].mu],
            [134, tagY, -0.5],
            [186, tagY, -0.4],
            [238, tagY, -0.4],
            [280, 124, -0.4]
          ],
          extra,
          78
        );
      }
    },

    // 9. 封闭式不等高不等跨的双跨双坡屋面
    {
      id: '8.3.1-09',
      itemNo: 9,
      tableRef: '表8.3.1 第9项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '不等高不等跨双跨双坡屋面',
      titleEn: 'Unequal two-span gable roof',
      shortTitleZh: '不等双跨',
      shortTitleEn: 'Unequal 2-Span',
      params: [{ key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 0, max: 60, step: 1, default: 15 }],
      notesZh: '迎风坡面 μ_s 按第2项采用，高跨高出部分迎风墙取 +0.8。',
      notesEn: 'Windward slopes follow Item 2.',
      computeSurfaces(p) {
        const wSlope = item2WindwardMu(p.alpha).mu;
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('low_w', '低跨迎风坡', 'Low span windward', wSlope, true),
          surf('low_l', '低跨背风坡', 'Low span leeward', -0.6, true),
          surf('step_wall', '高跨上部迎风墙', 'High span step wall', 0.8, false),
          surf('high_w', '高跨迎风坡', 'High span windward', wSlope, true),
          surf('high_l', '高跨背风坡', 'High span leeward', -0.5, true),
          surf('l_wall', '背风墙面', 'Leeward wall', -0.4, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M15,34 L15,24 L23,18 L31,24 L31,15 L41,9 L51,15 L51,34 Z"/>');
      },
      renderSvg(p, s) {
        const alpha = numOr(p && p.alpha, 15);
        const gy = 144;
        const lowEave = 108;
        const highEave = 78;
        const lowRise = slopeRise(38, alpha, 4, 30);
        const highRise = slopeRise(56, alpha, 5, 42);
        const extra = `<line x1="142" y1="${lowEave}" x2="142" y2="${gy}" stroke="rgba(246,185,133,0.22)" stroke-width="1" stroke-dasharray="3,3"/>` +
          angleArc(66, lowEave, alpha, 18) +
          dimBadge(160, 165, `α = ${Math.round(alpha)}°`);
        return makeBlueprintElevation(
          `M66,${gy} L66,${lowEave} L104,${f1(lowEave - lowRise)} L142,${lowEave} L142,${highEave} L198,${f1(highEave - highRise)} L254,${highEave} L254,${gy} Z`,
          gy,
          [
            [38, 128, 0.8],
            [66, clamp(lowEave - lowRise - 16, 52, 82), s[1].mu],
            [120, clamp(lowEave - lowRise + 18, 86, 106), -0.6],
            [122, 52, 0.8],
            [172, clamp(highEave - highRise - 14, 18, 52), s[4].mu],
            [232, clamp(highEave - highRise - 14, 18, 52), -0.5],
            [282, 118, -0.4]
          ],
          extra,
          82
        );
      }
    },

    // 10. 封闭式不等高不等跨的三跨双坡屋面
    {
      id: '8.3.1-10',
      itemNo: 10,
      tableRef: '表8.3.1 第10项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '不等高不等跨三跨双坡屋面',
      titleEn: 'Unequal three-span gable roof',
      shortTitleZh: '不等三跨',
      shortTitleEn: 'Unequal 3-Span',
      params: [
        { key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 0, max: 60, step: 1, default: 15 },
        { key: 'h1h', labelZh: '高差比 h₁/h', labelEn: 'Step ratio h₁/h', min: 0, max: 1, step: 0.05, default: 0.4 }
      ],
      notesZh: '注2：中跨上部迎风墙面 μ_sl = 0.6(1 - 2h₁/h)，当 h₁=h 时取 -0.6。',
      notesEn: 'Note 2: Center upper wall μ_sl = 0.6(1 - 2h₁/h); -0.6 when h₁=h.',
      computeSurfaces(p) {
        const wSlope = item2WindwardMu(p.alpha).mu;
        const stepMu = p.h1h >= 0.999 ? -0.6 : 0.6 * (1 - 2 * p.h1h);
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('s1_w', '边跨迎风坡(按第2项)', 'Side span windward', wSlope, true),
          surf('s1_l', '边跨背风坡', 'Side span leeward', -0.6, true),
          surf('mid_step', '中跨上部迎风墙(μ_sl)', 'Center upper wall', stepMu, false, `0.6(1-2×${p.h1h.toFixed(2)})`),
          surf('mid_w', '中跨屋面(迎风/背风)', 'Center roof', -0.2, true),
          surf('s3_l', '下风边跨背风坡', 'Leeward span slope', -0.5, true),
          surf('l_wall', '背风墙面', 'Leeward wall', -0.4, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M14,34 L14,25 L20,20 L26,25 L26,15 L33,9 L40,15 L40,25 L46,20 L52,25 L52,34 Z"/>');
      },
      renderSvg(p, s) {
        const alpha = numOr(p && p.alpha, 15);
        const h1h = clamp(numOr(p && p.h1h, 0.4), 0, 1);
        const gy = 144;
        const midEave = 76;
        // h1/h = 1 means side bay equals center bay; h1/h = 0 means side bay is very low
        const sideEave = lerp(120, midEave, h1h);
        const sideRise = slopeRise(29, alpha, 4, 24);
        const midRise = slopeRise(40, alpha, 5, 32);
        const sidePeak = sideEave - sideRise;
        const midPeak = midEave - midRise;
        const extra = `<line x1="120" y1="${f1(sideEave)}" x2="120" y2="${gy}" stroke="rgba(246,185,133,0.20)" stroke-width="1" stroke-dasharray="3,3"/>` +
          `<line x1="200" y1="${f1(sideEave)}" x2="200" y2="${gy}" stroke="rgba(246,185,133,0.20)" stroke-width="1" stroke-dasharray="3,3"/>` +
          dimBadge(160, 165, `α=${Math.round(alpha)}°  h₁/h=${h1h.toFixed(2)}`);
        return makeBlueprintElevation(
          `M62,${gy} L62,${f1(sideEave)} L91,${f1(sidePeak)} L120,${f1(sideEave)} L120,${midEave} L160,${f1(midPeak)} L200,${midEave} L200,${f1(sideEave)} L229,${f1(sidePeak)} L258,${f1(sideEave)} L258,${gy} Z`,
          gy,
          [
            [36, 130, 0.8],
            [60, clamp(sidePeak - 16, 36, 98), s[1].mu],
            [114, clamp(midEave - 12, 42, 66), s[3].mu],
            [166, clamp(midPeak - 16, 18, 52), -0.2],
            [236, clamp(sidePeak - 16, 36, 98), -0.5],
            [284, 130, -0.4]
          ],
          extra,
          88
        );
      }
    },

    // 11. 封闭式带天窗带坡的双坡屋面
    {
      id: '8.3.1-11',
      itemNo: 11,
      tableRef: '表8.3.1 第11项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '带天窗带坡的双坡屋面',
      titleEn: 'Pitched monitor gable roof',
      shortTitleZh: '带坡天窗',
      shortTitleEn: 'Pitched Mon.',
      params: [],
      notesZh: '天窗顶带坡双坡屋面，含顺风向各区段标准值。',
      notesEn: 'Gable roof with pitched skylight monitor.',
      computeSurfaces() {
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('w_slope', '低区迎风屋面', 'Lower windward roof', -0.2, true),
          surf('mon_w', '天窗迎风立面', 'Monitor windward wall', 0.6, false),
          surf('mon_r1', '天窗前坡', 'Monitor windward roof', -0.7, true),
          surf('mon_r2', '天窗后坡', 'Monitor leeward roof', -0.6, true),
          surf('l_slope', '后区背风屋面', 'Leeward roof', -0.5, true),
          surf('l_wall', '背风墙面', 'Leeward wall', -0.5, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M16,34 L16,23 L27,17 L27,12 L33,7 L39,12 L39,17 L50,23 L50,34 Z"/><line x1="27" y1="15" x2="39" y2="15" stroke="#F5A65B" stroke-width="1.2"/>');
      },
      renderSvg() {
        const extra = `<line x1="124" y1="62" x2="124" y2="78" stroke="#F5A65B" stroke-width="2.4"/>` +
          `<line x1="196" y1="62" x2="196" y2="78" stroke="#F5A65B" stroke-width="2.4"/>`;
        return makeBlueprintElevation(
          'M68,146 L68,104 L124,78 L124,58 L160,38 L196,58 L196,78 L252,104 L252,146 Z',
          146,
          [
            [40, 126, 0.8],
            [86, 86, -0.2],
            [96, 56, 0.6],
            [132, 24, -0.7],
            [188, 24, -0.6],
            [236, 86, -0.5],
            [280, 126, -0.5]
          ],
          extra,
          76
        );
      }
    },

    // 12. 封闭式带天窗带双坡的双坡屋面
    {
      id: '8.3.1-12',
      itemNo: 12,
      tableRef: '表8.3.1 第12项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '带天窗带双坡的双坡屋面',
      titleEn: 'Stepped dual-pitch monitor roof',
      shortTitleZh: '双坡阶窗',
      shortTitleEn: 'Stepped Mon.',
      params: [],
      notesZh: '双坡阶梯式天窗屋面体型系数。',
      notesEn: 'Stepped double-pitch monitor gable roof.',
      computeSurfaces() {
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('w_roof', '迎风主屋面', 'Main windward roof', -0.2, true),
          surf('m1_w', '下阶天窗迎风墙', 'Lower monitor wall', 0.7, false),
          surf('m1_top', '下阶天窗顶', 'Lower monitor roof', -0.3, true),
          surf('m2_w', '上阶天窗迎风墙', 'Upper monitor wall', 0.3, false),
          surf('m2_top', '上阶天窗顶', 'Upper monitor roof', -0.6, true),
          surf('l_roof', '背风屋面', 'Leeward roof', -0.4, true),
          surf('l_wall', '背风墙面', 'Leeward wall', -0.4, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M16,34 L16,24 L24,19 L24,14 L29,14 L29,9 L37,9 L37,14 L42,14 L42,19 L50,24 L50,34 Z"/><line x1="29" y1="12" x2="37" y2="12" stroke="#F5A65B" stroke-width="1.2"/>');
      },
      renderSvg() {
        const extra = `<line x1="112" y1="70" x2="112" y2="82" stroke="#F5A65B" stroke-width="2.2"/>` +
          `<line x1="138" y1="48" x2="138" y2="62" stroke="#F5A65B" stroke-width="2.2"/>`;
        return makeBlueprintElevation(
          'M66,146 L66,106 L112,84 L112,64 L138,64 L138,44 L182,44 L182,64 L208,64 L208,84 L254,106 L254,146 Z',
          146,
          [
            [38, 126, 0.8],
            [82, 86, -0.2],
            [86, 56, 0.7],
            [114, 34, 0.3],
            [164, 24, -0.6],
            [236, 86, -0.4],
            [282, 126, -0.4]
          ],
          extra,
          78
        );
      }
    },

    // 13. 封闭式不等高不等跨且中跨带天窗的三跨双坡屋面
    {
      id: '8.3.1-13',
      itemNo: 13,
      tableRef: '表8.3.1 第13项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '中跨带天窗不等高三跨屋面',
      titleEn: 'Three-span unequal roof with center monitor',
      shortTitleZh: '三跨天窗',
      shortTitleEn: '3-Span Mon.',
      params: [
        { key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 0, max: 60, step: 1, default: 15 },
        { key: 'h1h', labelZh: '高差比 h₁/h', labelEn: 'Step ratio h₁/h', min: 0, max: 1, step: 0.05, default: 0.4 }
      ],
      notesZh: '注2：中跨上部迎风墙面 μ_sl = 0.6(1 - 2h₁/h)，当 h₁=h 时取 -0.6。',
      notesEn: 'Center upper windward wall μ_sl = 0.6(1 - 2h₁/h).',
      computeSurfaces(p) {
        const wSlope = item2WindwardMu(p.alpha).mu;
        const stepMu = p.h1h >= 0.999 ? -0.6 : 0.6 * (1 - 2 * p.h1h);
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('s1_w', '边跨迎风坡', 'Side span windward', wSlope, true),
          surf('mid_step', '中跨上部迎风墙(μ_sl)', 'Center upper wall', stepMu, false),
          surf('mon_w', '中跨天窗迎风墙', 'Monitor windward wall', 0.3, false),
          surf('mon_top', '中跨天窗顶', 'Monitor top', -0.6, true),
          surf('l_roof', '背风屋面', 'Leeward roof', -0.5, true),
          surf('l_wall', '背风墙面', 'Leeward wall', -0.4, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M14,34 L14,25 L20,21 L26,25 L26,16 L30,13 L30,8 L36,8 L36,13 L40,16 L40,25 L46,21 L52,25 L52,34 Z"/><line x1="30" y1="11" x2="36" y2="11" stroke="#F5A65B" stroke-width="1.2"/>');
      },
      renderSvg(p, s) {
        const alpha = numOr(p && p.alpha, 15);
        const h1h = clamp(numOr(p && p.h1h, 0.4), 0, 1);
        const gy = 144;
        const midEave = 80;
        const sideEave = lerp(120, midEave, h1h);
        const sideRise = slopeRise(29, alpha, 4, 22);
        const midSlope = slopeRise(24, alpha, 4, 18);
        const monBaseY = midEave - midSlope;
        const monTopY = monBaseY - 18;
        const extra = `<line x1="142" y1="${f1(monTopY + 4)}" x2="142" y2="${f1(monBaseY - 2)}" stroke="#F5A65B" stroke-width="2.2"/>` +
          `<line x1="178" y1="${f1(monTopY + 4)}" x2="178" y2="${f1(monBaseY - 2)}" stroke="#F5A65B" stroke-width="2.2"/>` +
          dimBadge(160, 165, `α=${Math.round(alpha)}°  h₁/h=${h1h.toFixed(2)}`);
        return makeBlueprintElevation(
          `M62,${gy} L62,${f1(sideEave)} L91,${f1(sideEave - sideRise)} L120,${f1(sideEave)} L120,${midEave} L142,${f1(monBaseY)} L142,${f1(monTopY)} L178,${f1(monTopY)} L178,${f1(monBaseY)} L200,${midEave} L200,${f1(sideEave)} L229,${f1(sideEave - sideRise)} L258,${f1(sideEave)} L258,${gy} Z`,
          gy,
          [
            [36, 130, 0.8],
            [60, clamp(sideEave - sideRise - 16, 40, 98), s[1].mu],
            [112, clamp(midEave - 14, 48, 70), s[2].mu],
            [164, clamp(monTopY - 16, 18, 46), -0.6],
            [236, clamp(sideEave - sideRise - 16, 40, 98), -0.5],
            [284, 130, -0.4]
          ],
          extra,
          88
        );
      }
    },

    // 14. 封闭式带天窗的双跨双坡屋面
    {
      id: '8.3.1-14',
      itemNo: 14,
      tableRef: '表8.3.1 第14项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '带天窗的双跨双坡屋面',
      titleEn: 'Two-span gable roof with monitors',
      shortTitleZh: '双跨天窗',
      shortTitleEn: '2-Span Mon.',
      params: [{ key: 'ah', labelZh: '天窗间距比 a/h', labelEn: 'Monitor spacing a/h', min: 1, max: 8, step: 0.5, default: 4 }],
      notesZh: '第2跨天窗迎风面：a ≤ 4h 取 0.2；a > 4h 取 0.6。',
      notesEn: 'Span 2 monitor windward face: 0.2 for a <= 4h; 0.6 for a > 4h.',
      computeSurfaces(p) {
        const mon2 = p.ah <= 4 ? 0.2 : 0.6;
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('s1_w', '第1跨迎风坡', 'Span 1 windward', -0.2, true),
          surf('m1_w', '第1跨天窗迎风面', 'Monitor 1 windward', 0.6, false),
          surf('m1_top', '第1跨天窗顶', 'Monitor 1 top', -0.7, true),
          surf('m2_w', '第2跨天窗迎风面', 'Monitor 2 windward', mon2, false, p.ah <= 4 ? 'a≤4h取0.2' : 'a>4h取0.6'),
          surf('m2_top', '第2跨天窗顶', 'Monitor 2 top', -0.6, true),
          surf('l_wall', '背风墙面', 'Leeward wall', -0.4, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M14,34 L14,23 L20,19 L20,11 L28,11 L28,19 L33,23 L38,19 L38,11 L46,11 L46,19 L52,23 L52,34 Z"/><line x1="20" y1="15" x2="28" y2="15" stroke="#F5A65B" stroke-width="1.2"/><line x1="38" y1="15" x2="46" y2="15" stroke="#F5A65B" stroke-width="1.2"/>');
      },
      renderSvg(p, s) {
        const ah = clamp(numOr(p && p.ah, 4), 1, 8);
        const t = (ah - 1) / 7;
        const gap = lerp(18, 66, t);
        const mW = 34;
        const m1R = 160 - gap / 2;
        const m1L = m1R - mW;
        const m2L = 160 + gap / 2;
        const m2R = m2L + mW;
        const bL = Math.min(64, m1L - 18);
        const bR = Math.max(256, m2R + 18);
        const extra = `<line x1="${f1(m1R)}" y1="68" x2="${f1(m2L)}" y2="68" stroke="#F5A65B" stroke-width="1.2" stroke-dasharray="3,2"/>` +
          `<circle cx="${f1(m1R)}" cy="68" r="2" fill="#F5A65B"/><circle cx="${f1(m2L)}" cy="68" r="2" fill="#F5A65B"/>` +
          dimBadge(160, 165, `a/h = ${ah.toFixed(1)} (${ah <= 4 ? '≤4h' : '>4h'})`);
        return makeBlueprintElevation(
          `M${f1(bL)},144 L${f1(bL)},102 L${f1(m1L)},84 L${f1(m1L)},56 L${f1(m1R)},56 L${f1(m1R)},84 L160,102 L${f1(m2L)},84 L${f1(m2L)},56 L${f1(m2R)},56 L${f1(m2R)},84 L${f1(bR)},102 L${f1(bR)},144 Z`,
          144,
          [
            [36, 126, 0.8],
            [(m1L + m1R) / 2, 34, -0.7],
            [160, 120, s[4].mu],
            [(m2L + m2R) / 2, 34, -0.6],
            [284, 126, -0.4]
          ],
          extra,
          78
        );
      }
    },

    // 15. 封闭式带女儿墙的双坡屋面
    {
      id: '8.3.1-15',
      itemNo: 15,
      tableRef: '表8.3.1 第15项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '封闭式带女儿墙的双坡屋面',
      titleEn: 'Enclosed gable roof with parapet',
      shortTitleZh: '女儿墙屋面',
      shortTitleEn: 'Parapet Roof',
      params: [],
      notesZh: '当屋面坡度 α ≤ 15° 时，屋面上的体型系数可按无女儿墙屋面(第2项)采用。',
      notesEn: 'If slope α <= 15°, roof may use Item 2 without parapet.',
      computeSurfaces() {
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('parapet', '迎风女儿墙(局部)', 'Windward parapet', 1.3, false),
          surf('l_roof', '背风屋面', 'Leeward roof', 0.0, true),
          surf('l_wall', '背风墙面', 'Leeward wall', -0.5, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M18,34 L18,14 L21,14 L21,21 L33,12 L45,21 L45,14 L48,14 L48,34 Z"/><line x1="18" y1="14" x2="21" y2="14" stroke="#F5A65B" stroke-width="2"/><line x1="45" y1="14" x2="48" y2="14" stroke="#F5A65B" stroke-width="2"/>');
      },
      renderSvg() {
        const extra = `<rect x="86" y="70" width="9" height="24" fill="rgba(249,112,104,0.28)" stroke="#F5A65B" stroke-width="1.5"/>` +
          `<rect x="225" y="70" width="9" height="24" fill="rgba(245,166,91,0.18)" stroke="#F5A65B" stroke-width="1.5"/>`;
        return makeBlueprintElevation(
          'M86,146 L86,70 L95,70 L95,94 L160,62 L225,94 L225,70 L234,70 L234,146 Z',
          146,
          [
            [56, 124, 0.8],
            [62, 62, 1.3],
            [202, 52, 0.0],
            [266, 124, -0.5]
          ],
          extra,
          92
        );
      }
    },

    // 16. 封闭式带雨篷的双坡屋面
    {
      id: '8.3.1-16',
      itemNo: 16,
      tableRef: '表8.3.1 第16项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '封闭式带雨篷的双坡屋面',
      titleEn: 'Enclosed gable roof with canopy',
      shortTitleZh: '带雨篷双坡',
      shortTitleEn: 'Canopy Gable',
      params: [{ key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 0, max: 60, step: 1, default: 15 }],
      notesZh: '包含(a)雨篷在背风侧与(b)雨篷在迎风侧两种风向工况。',
      notesEn: 'Covers (a) leeward canopy and (b) windward canopy.',
      computeSurfaces(p) {
        const wSlope = item2WindwardMu(p.alpha).mu;
        return [
          surf('a_w_wall', '(a)迎风墙面', '(a) Windward wall', 0.8, false),
          surf('a_w_roof', '(a)迎风屋面(按第2项)', '(a) Windward roof', wSlope, true),
          surf('a_canopy', '(a)背风雨篷上表面', '(a) Leeward canopy', -0.3, true),
          surf('b_canopy', '(b)迎风雨篷上表面', '(b) Windward canopy', -1.4, true),
          surf('b_w_roof', '(b)迎风屋面', '(b) Windward roof', -0.9, true),
          surf('b_l_wall', '(b)背风墙面', '(b) Leeward wall', -0.5, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M16,34 L16,19 L29,10 L42,19 L42,34 Z"/><path d="M42,23 L52,23 M42,27 L48,23" fill="none" stroke="#F5A65B" stroke-width="1.8"/>');
      },
      renderSvg(p, s) {
        const alpha = numOr(p && p.alpha, 15);
        const gy = 144;
        const eaveY = 96;
        const rise = slopeRise(66, alpha, 5, 52);
        const peakY = eaveY - rise;
        const roofTagY = clamp(peakY + rise * 0.35 - 16, 20, 72);
        const extra = `<path d="M210,112 L258,112 M210,124 L236,112" fill="none" stroke="#F5A65B" stroke-width="2.2" stroke-linecap="round"/>` +
          angleArc(78, eaveY, alpha, 22) +
          dimBadge(160, 165, `α = ${Math.round(alpha)}°`);
        return makeBlueprintElevation(
          `M78,${gy} L78,${eaveY} L144,${f1(peakY)} L210,${eaveY} L210,${gy} Z`,
          gy,
          [
            [48, 124, 0.8],
            [104, roofTagY, s[1].mu],
            [184, roofTagY, -0.6],
            [252, 92, -0.3],
            [252, 132, -0.5]
          ],
          extra,
          74
        );
      }
    },

    // 17. 封闭式对立两个带雨篷的双坡屋面
    {
      id: '8.3.1-17',
      itemNo: 17,
      tableRef: '表8.3.1 第17项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '对立两个带雨篷的双坡屋面',
      titleEn: 'Facing twin gable buildings with canopies',
      shortTitleZh: '对立雨篷',
      shortTitleEn: 'Twin Canopies',
      params: [{ key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 0, max: 60, step: 1, default: 15 }],
      notesZh: '适用于两栋间距 s = 8m~20m 范围；迎风坡面按第2项采用。',
      notesEn: 'Valid for spacing s = 8m to 20m.',
      computeSurfaces(p) {
        const wSlope = item2WindwardMu(p.alpha).mu;
        return [
          surf('b1_w_wall', '前栋迎风墙面', 'Building 1 windward wall', 0.8, false),
          surf('b1_w_roof', '前栋迎风屋面', 'Building 1 windward roof', wSlope, true),
          surf('b1_canopy', '内侧雨篷(前栋)', 'Inner canopy 1', -0.3, true),
          surf('b2_w_wall', '后栋迎风墙(遮挡)', 'Building 2 windward wall', 0.2, false),
          surf('b2_w_roof', '后栋迎风屋面', 'Building 2 windward roof', -0.4, true),
          surf('b2_l_roof', '后栋背风屋面', 'Building 2 leeward roof', -0.5, true)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M14,34 L14,20 L21,14 L28,20 L28,34 Z M38,34 L38,20 L45,14 L52,20 L52,34 Z"/><path d="M28,25 L31.5,25 M34.5,25 L38,25" fill="none" stroke="#F5A65B" stroke-width="1.8"/>');
      },
      renderSvg(p, s) {
        const alpha = numOr(p && p.alpha, 15);
        const gy = 144;
        const eaveY = 98;
        const rise = slopeRise(38, alpha, 4, 34);
        const peakY = eaveY - rise;
        const tagY = clamp(peakY - 16, 20, 72);
        const extra = `<path d="M134,116 L152,116 M168,116 L186,116" fill="none" stroke="#F5A65B" stroke-width="2.2" stroke-linecap="round"/>` +
          `<line x1="134" y1="138" x2="186" y2="138" stroke="rgba(245,166,91,0.45)" stroke-width="1" stroke-dasharray="3,2"/>` +
          dimBadge(160, 165, `α = ${Math.round(alpha)}°  s = 8~20m`);
        return makeBlueprintElevation(
          `M58,${gy} L58,${eaveY} L96,${f1(peakY)} L134,${eaveY} L134,${gy} Z M186,${gy} L186,${eaveY} L224,${f1(peakY)} L262,${eaveY} L262,${gy} Z`,
          gy,
          [
            [32, 126, 0.8],
            [82, tagY, s[1].mu],
            [160, 98, -0.3],
            [202, tagY, -0.4],
            [254, tagY, -0.5]
          ],
          extra,
          76
        );
      }
    },

    // 18. 封闭式带下沉天窗的双坡屋面或拱形屋面
    {
      id: '8.3.1-18',
      itemNo: 18,
      tableRef: '表8.3.1 第18项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '带下沉天窗的双坡或拱形屋面',
      titleEn: 'Gable or arch roof with depressed monitor',
      shortTitleZh: '下沉天窗',
      shortTitleEn: 'Depressed Mon.',
      params: [],
      notesZh: '下沉天窗区域体型系数取 -1.2。',
      notesEn: 'Depressed monitor zone takes -1.2.',
      computeSurfaces() {
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('w_roof', '迎风屋面', 'Windward roof', -0.8, true),
          surf('dep_mon', '下沉天窗区', 'Depressed monitor', -1.2, true),
          surf('l_roof', '背风屋面', 'Leeward roof', -0.5, true),
          surf('l_wall', '背风墙面', 'Leeward wall', -0.5, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M17,34 L17,20 L28,12 L28,20 L38,20 L38,12 L49,20 L49,34 Z"/><line x1="28" y1="20" x2="38" y2="20" stroke="#F5A65B" stroke-width="1.8"/>');
      },
      renderSvg() {
        const extra = `<path d="M132,68 L132,88 L188,88 L188,68" fill="none" stroke="#F5A65B" stroke-width="2"/>` +
          `<line x1="132" y1="68" x2="188" y2="68" stroke="rgba(246,185,133,0.32)" stroke-width="1" stroke-dasharray="3,3"/>`;
        return makeBlueprintElevation(
          'M78,146 L78,98 L132,68 L132,88 L188,88 L188,68 L242,98 L242,146 Z',
          146,
          [
            [48, 124, 0.8],
            [98, 56, -0.8],
            [160, 46, -1.2],
            [222, 56, -0.5],
            [272, 124, -0.5]
          ],
          extra,
          76
        );
      }
    },

    // 19. 封闭式带下沉天窗的双跨双坡或拱形屋面
    {
      id: '8.3.1-19',
      itemNo: 19,
      tableRef: '表8.3.1 第19项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '带下沉天窗双跨双坡/拱形屋面',
      titleEn: 'Two-span roof with depressed monitors',
      shortTitleZh: '双跨沉窗',
      shortTitleEn: '2-Span Depress.',
      params: [],
      notesZh: '两跨下沉天窗均取 -1.2，第2跨背风坡及背风墙取 -0.4。',
      notesEn: 'Both depressed monitor bays take -1.2.',
      computeSurfaces() {
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('s1_w', '第1跨迎风坡', 'Span 1 windward', -0.8, true),
          surf('s1_mon', '第1跨下沉天窗', 'Span 1 depressed monitor', -1.2, true),
          surf('s2_w', '第2跨迎风坡', 'Span 2 windward', -0.5, true),
          surf('s2_mon', '第2跨下沉天窗', 'Span 2 depressed monitor', -1.2, true),
          surf('s2_l', '第2跨背风坡及墙', 'Span 2 leeward', -0.4, true)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M14,34 L14,22 L21,15 L21,21 L27,21 L27,15 L33,22 L39,15 L39,21 L45,21 L45,15 L52,22 L52,34 Z"/><path d="M21,21 L27,21 M39,21 L45,21" fill="none" stroke="#F5A65B" stroke-width="1.7"/>');
      },
      renderSvg() {
        const extra = `<path d="M98,74 L98,90 L130,90 L130,74 M190,74 L190,90 L222,90 L222,74" fill="none" stroke="#F5A65B" stroke-width="1.9"/>`;
        return makeBlueprintElevation(
          'M66,146 L66,100 L98,74 L98,90 L130,90 L130,74 L160,100 L190,74 L190,90 L222,90 L222,74 L254,100 L254,146 Z',
          146,
          [
            [38, 124, 0.8],
            [74, 62, -0.8],
            [114, 34, -1.2],
            [160, 68, -0.5],
            [206, 34, -1.2],
            [250, 66, -0.4]
          ],
          extra,
          78
        );
      }
    },

    // 20. 封闭式带天窗挡风板的坡屋面
    {
      id: '8.3.1-20',
      itemNo: 20,
      tableRef: '表8.3.1 第20项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '带天窗挡风板的坡屋面',
      titleEn: 'Pitched roof with monitor windshields',
      shortTitleZh: '天窗挡风板',
      shortTitleEn: 'Windshield Mon.',
      params: [],
      notesZh: '含挡风板迎风(+0.3/-0.8)与天窗区(-0.7)正负风压。',
      notesEn: 'Includes windshield panel (+0.3/-0.8) and monitor (-0.7).',
      computeSurfaces() {
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('baffle_out', '迎风挡风板外侧', 'Windshield exterior', 0.3, false),
          surf('baffle_in', '挡风板内侧屋面', 'Inner roof at windshield', -0.8, true),
          surf('mon_top', '天窗顶部', 'Monitor top', -0.7, true),
          surf('lee_baffle', '背风挡风板/屋面', 'Leeward windshield/roof', -0.6, true),
          surf('l_wall', '背风墙面', 'Leeward wall', -0.5, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M16,34 L16,23 L29,16 L29,11 L37,11 L37,16 L50,23 L50,34 Z"/><path d="M23,19 L23,10 M43,19 L43,10" fill="none" stroke="#F5A65B" stroke-width="1.8"/>');
      },
      renderSvg() {
        const extra = `<path d="M106,86 L106,46 M214,86 L214,46" fill="none" stroke="#F5A65B" stroke-width="2.6" stroke-linecap="round"/>`;
        return makeBlueprintElevation(
          'M70,146 L70,104 L132,76 L132,54 L188,54 L188,76 L250,104 L250,146 Z',
          146,
          [
            [42, 126, 0.8],
            [78, 56, 0.3],
            [160, 32, -0.7],
            [244, 56, -0.6],
            [278, 126, -0.5]
          ],
          extra,
          80
        );
      }
    },

    // 21. 封闭式带天窗挡风板的双跨坡屋面
    {
      id: '8.3.1-21',
      itemNo: 21,
      tableRef: '表8.3.1 第21项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '带天窗挡风板的双跨坡屋面',
      titleEn: 'Two-span roof with monitor windshields',
      shortTitleZh: '双跨挡风板',
      shortTitleEn: '2-Span Baffles',
      params: [],
      notesZh: '双跨屋面均设天窗挡风板时的区段体型系数。',
      notesEn: 'Two-span monitor roof with windshields.',
      computeSurfaces() {
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('b1_out', '第1跨挡风板(+0.3/-1.4)', 'Span 1 windshield', 0.3, false),
          surf('b1_top', '第1跨天窗顶', 'Span 1 monitor top', -0.7, true),
          surf('s1_roof', '第1跨屋面', 'Span 1 roof', -0.6, true),
          surf('b2_top', '第2跨天窗顶', 'Span 2 monitor top', -0.6, true),
          surf('s2_roof', '第2跨背风屋面', 'Span 2 leeward roof', -0.4, true)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M14,34 L14,24 L24,18 L33,24 L42,18 L52,24 L52,34 Z"/><path d="M19,21 L19,11 M29,21 L29,11 M37,21 L37,11 M47,21 L47,11" fill="none" stroke="#F5A65B" stroke-width="1.5"/>');
      },
      renderSvg() {
        const extra = `<path d="M88,92 L88,54 M140,92 L140,54 M180,92 L180,54 M232,92 L232,54" fill="none" stroke="#F5A65B" stroke-width="2.2" stroke-linecap="round"/>`;
        return makeBlueprintElevation(
          'M62,146 L62,104 L98,84 L98,62 L130,62 L130,84 L160,104 L190,84 L190,62 L222,62 L222,84 L258,104 L258,146 Z',
          146,
          [
            [36, 126, 0.8],
            [62, 58, 0.3],
            [114, 34, -0.7],
            [206, 34, -0.6],
            [260, 62, -0.4],
            [284, 126, -0.4]
          ],
          extra,
          82
        );
      }
    },

    // 22. 封闭式锯齿形屋面
    {
      id: '8.3.1-22',
      itemNo: 22,
      tableRef: '表8.3.1 第22项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '封闭式锯齿形屋面',
      titleEn: 'Enclosed sawtooth roof',
      shortTitleZh: '锯齿屋面',
      shortTitleEn: 'Sawtooth Roof',
      params: [{ key: 'alpha', labelZh: '锯齿坡角 α (°)', labelEn: 'Sawtooth slope α (°)', min: 0, max: 60, step: 1, default: 20 }],
      notesZh: '迎风坡面 μ_s 按第2项采用；齿面增多或减少时可均匀在(1)、(2)、(3)区段内调节。',
      notesEn: 'First slope per Item 2; zones (1), (2), (3) step from -0.6 to -0.4.',
      computeSurfaces(p) {
        const wSlope = item2WindwardMu(p.alpha).mu;
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('tooth1_w', '第1齿迎风坡(按第2项)', 'Tooth 1 windward', wSlope, true),
          surf('zone1', '(1)区齿面', 'Zone (1) sawtooth', -0.6, true),
          surf('zone2', '(2)区齿面', 'Zone (2) sawtooth', -0.5, true),
          surf('zone3', '(3)区齿面', 'Zone (3) sawtooth', -0.4, true),
          surf('l_wall', '背风墙面', 'Leeward wall', -0.4, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M15,34 L15,23 L27,12 L27,23 L39,12 L39,23 L51,12 L51,34 Z"/><path d="M27,14 L27,22 M39,14 L39,22" fill="none" stroke="#F5A65B" stroke-width="1.4"/>');
      },
      renderSvg(p, s) {
        const alpha = numOr(p && p.alpha, 20);
        const gy = 144;
        const eaveY = 104;
        const rise = slopeRise(46, alpha, 6, 46);
        const peakY = eaveY - rise;
        const tagY = clamp(peakY - 16, 20, 74);
        const extra = `<path d="M114,${f1(peakY + 2)} L114,${eaveY - 2} M162,${f1(peakY + 2)} L162,${eaveY - 2} M210,${f1(peakY + 2)} L210,${eaveY - 2}" fill="none" stroke="#F5A65B" stroke-width="2"/>` +
          angleArc(66, eaveY, alpha, 18) +
          dimBadge(160, 165, `α = ${Math.round(alpha)}°`);
        return makeBlueprintElevation(
          `M66,${gy} L66,${eaveY} L114,${f1(peakY)} L114,${eaveY} L162,${f1(peakY)} L162,${eaveY} L210,${f1(peakY)} L210,${eaveY} L256,${f1(peakY)} L256,${gy} Z`,
          gy,
          [
            [38, 126, 0.8],
            [86, tagY, s[1].mu],
            [138, tagY, -0.6],
            [190, tagY, -0.5],
            [242, tagY, -0.4],
            [284, 126, -0.4]
          ],
          extra,
          80
        );
      }
    },

    // 23. 封闭式复杂多跨屋面
    {
      id: '8.3.1-23',
      itemNo: 23,
      tableRef: '表8.3.1 第23项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '封闭式复杂多跨屋面',
      titleEn: 'Complex multi-span roof with monitors',
      shortTitleZh: '复杂多跨',
      shortTitleEn: 'Multi-Span Mon.',
      params: [{ key: 'ah', labelZh: '天窗间距比 a/h', labelEn: 'Monitor spacing a/h', min: 1, max: 8, step: 0.5, default: 4 }],
      notesZh: '天窗迎风面 μ_s：当 a ≤ 4h 取 0.2；当 a > 4h 取 0.6。',
      notesEn: 'Monitor windward face: 0.2 for a <= 4h; 0.6 for a > 4h.',
      computeSurfaces(p) {
        const monMu = p.ah <= 4 ? 0.2 : 0.6;
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.8, false),
          surf('bay1_roof', '第1跨屋面', 'Bay 1 roof', -0.2, true),
          surf('mon_w', '天窗迎风立面', 'Monitor windward', monMu, false),
          surf('mon_top', '天窗顶面', 'Monitor top', -0.7, true),
          surf('mid_roof', '中跨屋面', 'Middle bay roof', -0.5, true),
          surf('l_roof', '背风跨屋面', 'Leeward bay roof', -0.4, true),
          surf('l_wall', '背风墙面', 'Leeward wall', -0.4, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M14,34 L14,24 L24,19 L24,11 L32,11 L32,19 L40,19 L40,11 L47,11 L47,19 L52,24 L52,34 Z"/><path d="M24,15 L32,15 M40,15 L47,15" fill="none" stroke="#F5A65B" stroke-width="1.2"/>');
      },
      renderSvg(p, s) {
        const ah = clamp(numOr(p && p.ah, 4), 1, 8);
        const t = (ah - 1) / 7;
        const gap = lerp(18, 62, t);
        const m1R = 160 - gap / 2;
        const m1L = m1R - 34;
        const m2L = 160 + gap / 2;
        const m2R = m2L + 34;
        const extra = `<line x1="${f1(m1R)}" y1="68" x2="${f1(m2L)}" y2="68" stroke="#F5A65B" stroke-width="1.2" stroke-dasharray="3,2"/>` +
          dimBadge(160, 165, `a/h = ${ah.toFixed(1)} (${ah <= 4 ? '≤4h' : '>4h'})`);
        return makeBlueprintElevation(
          `M60,144 L60,104 L${f1(m1L)},88 L${f1(m1L)},56 L${f1(m1R)},56 L${f1(m1R)},88 L${f1(m2L)},88 L${f1(m2L)},56 L${f1(m2R)},56 L${f1(m2R)},88 L260,104 L260,144 Z`,
          144,
          [
            [36, 126, 0.8],
            [72, 72, -0.2],
            [(m1L + m1R) / 2, 34, -0.7],
            [160, 118, s[2].mu],
            [(m2L + m2R) / 2, 34, -0.5],
            [284, 126, -0.4]
          ],
          extra,
          80
        );
      }
    },

    // 24. 靠山封闭式双坡屋面
    {
      id: '8.3.1-24',
      itemNo: 24,
      tableRef: '表8.3.1 第24项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '靠山封闭式双坡屋面',
      titleEn: 'Hillside-adjacent gable building',
      shortTitleZh: '靠山双坡',
      shortTitleEn: 'Hillside Gable',
      params: [
        { key: 'beta', labelZh: '山坡坡角 β (°)', labelEn: 'Hillside angle β (°)', min: 15, max: 90, step: 15, default: 60 },
        { key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 15, max: 60, step: 5, default: 30 }
      ],
      notesZh: '适用于 H_m/H ≥ 2 且 s/H = 0.2~0.4 的靠山建筑；按 (β, α) 双线性插值。',
      notesEn: 'Valid for H_m/H >= 2 and s/H = 0.2~0.4; bilinear over (β, α).',
      computeSurfaces(p) {
        const rows = {
          30: { A: [[15, 0.9], [30, 0.9], [60, 1.0]], B: [[15, -0.4], [30, 0.2], [60, 0.7]], C: [[15, 0.0], [30, -0.2], [60, -0.4]], D: [[15, 0.2], [30, -0.2], [60, -0.2]], E: [[15, -0.2], [30, -0.3], [60, -0.5]] },
          60: { A: [[15, 1.0], [30, 1.0], [60, 1.0]], B: [[15, 0.3], [30, 0.4], [60, 0.8]], C: [[15, 0.4], [30, 0.3], [60, -0.3]], D: [[15, 0.5], [30, 0.4], [60, 0.0]], E: [[15, 0.4], [30, 0.2], [60, -0.5]] },
          90: { A: [[15, 1.0], [30, 1.0], [60, 1.0]], B: [[15, 0.5], [30, 0.6], [60, 0.9]], C: [[15, 0.7], [30, 0.8], [60, -0.1]], D: [[15, 0.8], [30, 0.9], [60, 0.2]], E: [[15, 0.6], [30, 0.7], [60, -0.4]] }
        };
        const bClamped = Math.max(30, Math.min(90, p.beta));
        const bLow = bClamped <= 60 ? 30 : 60;
        const bHigh = bClamped <= 60 ? 60 : 90;
        const t = (bClamped - bLow) / (bHigh - bLow);
        const interp = (key) => lerp(lerpPts(p.alpha, rows[bLow][key]), lerpPts(p.alpha, rows[bHigh][key]), t);
        return [
          surf('A', 'A 迎风墙面', 'Face A windward wall', interp('A'), false),
          surf('B', 'B 迎风屋面', 'Face B windward roof', interp('B'), true),
          surf('C', 'C 背风屋面', 'Face C leeward roof', interp('C'), true),
          surf('D', 'D 靠山侧墙面', 'Face D hillside wall', interp('D'), false),
          surf('E', 'E 山墙面', 'Face E gable wall', interp('E'), false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M15,34 L15,22 L24,15 L33,22 L33,34 Z"/><path d="M38,34 L45,10 L52,10" fill="none" stroke="#F5A65B" stroke-width="2"/>');
      },
      renderSvg(p, s) {
        const beta = clamp(numOr(p && p.beta, 60), 15, 90);
        const alpha = clamp(numOr(p && p.alpha, 30), 15, 60);
        const gy = 144;
        const eaveY = 104;
        const rise = slopeRise(44, alpha, 8, 42);
        const peakY = eaveY - rise;
        const hillBaseX = 186;
        const hillH = 106;
        const hillRun = beta >= 89 ? 0 : clamp(hillH / Math.tan((beta * Math.PI) / 180), 4, 96);
        const hillTopX = Math.min(294, hillBaseX + hillRun);
        const hillTopY = gy - hillH;
        const extra = `<path d="M${hillBaseX},${gy} L${f1(hillTopX)},${hillTopY} L302,${hillTopY} L302,${gy} Z" fill="rgba(184,163,184,0.14)" stroke="none"/>` +
          `<path d="M${hillBaseX},${gy} L${f1(hillTopX)},${hillTopY} L302,${hillTopY}" fill="none" stroke="#8B6D88" stroke-width="2.2" stroke-linecap="round"/>` +
          angleArc(hillBaseX, gy, beta, 22) +
          dimBadge(160, 165, `β=${Math.round(beta)}°  α=${Math.round(alpha)}°`);
        return makeBlueprintElevation(
          `M68,${gy} L68,${eaveY} L112,${f1(peakY)} L156,${eaveY} L156,${gy} Z`,
          gy,
          [
            [40, 126, s[0].mu],
            [82, clamp(peakY - 14, 24, 72), s[1].mu],
            [142, clamp(peakY - 14, 24, 72), s[2].mu],
            [180, 122, s[3].mu]
          ],
          extra,
          82
        );
      }
    },

    // 25. 靠山封闭式带天窗的双坡屋面
    {
      id: '8.3.1-25',
      itemNo: 25,
      tableRef: '表8.3.1 第25项',
      mode: 'main',
      category: 'enclosed_roof',
      titleZh: '靠山封闭式带天窗双坡屋面',
      titleEn: 'Hillside-adjacent gable with monitor',
      shortTitleZh: '靠山天窗',
      shortTitleEn: 'Hillside Mon.',
      params: [{ key: 'beta', labelZh: '山坡坡角 β (°)', labelEn: 'Hillside angle β (°)', min: 30, max: 90, step: 30, default: 60 }],
      notesZh: '适用于 H_m/H ≥ 2 且 s/H = 0.2~0.4 情况；按 β 插值。',
      notesEn: 'Valid for H_m/H >= 2 and s/H = 0.2~0.4.',
      computeSurfaces(p) {
        const tbl = {
          A: [[30, 0.9], [60, 0.9], [90, 1.0]],
          B: [[30, 0.2], [60, 0.6], [90, 0.8]],
          C: [[30, -0.6], [60, 0.1], [90, 0.6]],
          D: [[30, -0.4], [60, 0.1], [90, 0.2]],
          Dp: [[30, -0.3], [60, 0.2], [90, 0.6]],
          Cp: [[30, -0.3], [60, 0.2], [90, 0.6]],
          Bp: [[30, -0.3], [60, 0.2], [90, 0.6]],
          Ap: [[30, -0.2], [60, 0.4], [90, 0.8]],
          E: [[30, -0.5], [60, 0.1], [90, 0.6]]
        };
        return [
          surf('A', 'A 迎风墙', 'Face A', lerpPts(p.beta, tbl.A), false),
          surf('B', 'B 迎风坡', 'Face B', lerpPts(p.beta, tbl.B), true),
          surf('C', 'C 天窗迎风墙', 'Face C', lerpPts(p.beta, tbl.C), false),
          surf('D', 'D 天窗迎风坡', 'Face D', lerpPts(p.beta, tbl.D), true),
          surf('Dp', 'D\' 天窗背风坡', 'Face D\'', lerpPts(p.beta, tbl.Dp), true),
          surf('Cp', 'C\' 天窗背风墙', 'Face C\'', lerpPts(p.beta, tbl.Cp), false),
          surf('Bp', 'B\' 背风坡', 'Face B\'', lerpPts(p.beta, tbl.Bp), true),
          surf('Ap', 'A\' 靠山墙', 'Face A\'', lerpPts(p.beta, tbl.Ap), false),
          surf('E', 'E 山墙面', 'Face E', lerpPts(p.beta, tbl.E), false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M14,34 L14,23 L21,19 L21,13 L25,10 L29,13 L29,19 L36,23 L36,34 Z"/><path d="M40,34 L46,10 L52,10" fill="none" stroke="#F5A65B" stroke-width="2"/>');
      },
      renderSvg(p, s) {
        const beta = clamp(numOr(p && p.beta, 60), 30, 90);
        const gy = 144;
        const hillBaseX = 194;
        const hillH = 106;
        const hillRun = beta >= 89 ? 0 : clamp(hillH / Math.tan((beta * Math.PI) / 180), 4, 92);
        const hillTopX = Math.min(294, hillBaseX + hillRun);
        const hillTopY = gy - hillH;
        const extra = `<path d="M${hillBaseX},${gy} L${f1(hillTopX)},${hillTopY} L302,${hillTopY} L302,${gy} Z" fill="rgba(184,163,184,0.14)" stroke="none"/>` +
          `<path d="M${hillBaseX},${gy} L${f1(hillTopX)},${hillTopY} L302,${hillTopY}" fill="none" stroke="#8B6D88" stroke-width="2.2" stroke-linecap="round"/>` +
          angleArc(hillBaseX, gy, beta, 22) +
          dimBadge(160, 165, `β = ${Math.round(beta)}°`);
        return makeBlueprintElevation(
          `M64,${gy} L64,104 L98,86 L98,64 L116,52 L134,64 L134,86 L168,104 L168,${gy} Z`,
          gy,
          [
            [38, 126, s[0].mu],
            [74, 70, s[1].mu],
            [116, 30, s[3].mu],
            [184, 122, s[7].mu]
          ],
          extra,
          82
        );
      }
    },

    // 26. 单面开敞式双坡屋面
    {
      id: '8.3.1-26',
      itemNo: 26,
      tableRef: '表8.3.1 第26项',
      mode: 'main',
      category: 'open_canopy',
      titleZh: '单面开敞式双坡屋面',
      titleEn: 'Single-side open gable shed',
      shortTitleZh: '单面开敞',
      shortTitleEn: '1-Side Open',
      params: [{ key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 0, max: 60, step: 1, default: 15 }],
      notesZh: '包含(a)开口迎风与(b)开口背风两种工况；迎风坡面按第2项采用。',
      notesEn: 'Includes (a) windward opening and (b) leeward opening.',
      computeSurfaces(p) {
        const wSlope = item2WindwardMu(p.alpha).mu;
        return [
          surf('a_w_roof', '(a)开口迎风:迎风坡', '(a) Windward roof', -0.8, true),
          surf('a_l_roof', '(a)开口迎风:背风坡', '(a) Leeward roof', -1.3, true),
          surf('a_back_in', '(a)背风内墙面(+1.3)', '(a) Back wall inner', 1.3, false),
          surf('a_back_out', '(a)背风墙外侧(-1.5)', '(a) Back wall outer', -1.5, false),
          surf('b_w_roof', '(b)开口背风:迎风坡', '(b) Windward roof', wSlope, true),
          surf('b_w_wall', '(b)封闭迎风墙', '(b) Enclosed front wall', 0.5, false),
          surf('b_l_roof', '(b)开口背风:背风坡', '(b) Leeward roof', 0.0, true)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M18,20 L33,10 L48,20 L48,34" fill="none"/><line x1="18" y1="20" x2="18" y2="34" stroke="#F5A65B" stroke-width="1.4" stroke-dasharray="2.5,2.5"/>');
      },
      renderSvg(p, s) {
        const alpha = numOr(p && p.alpha, 15);
        const gy = 144;
        const eaveY = 94;
        const rise = slopeRise(74, alpha, 5, 52);
        const peakY = eaveY - rise;
        const roofTagY = clamp(peakY + rise * 0.35 - 16, 20, 70);
        let body = groundLine(gy);
        body += windArrow(14, 114, 72);
        body += `<path d="M84,${eaveY} L158,${f1(peakY)} L232,${eaveY} L232,${gy}" fill="none" stroke="#FAF4EE" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
        body += `<line x1="84" y1="${eaveY}" x2="84" y2="${gy}" stroke="rgba(245,166,91,0.55)" stroke-width="1.4" stroke-dasharray="4,4"/>`;
        body += angleArc(84, eaveY, alpha, 22);
        body += dimBadge(158, 165, `α = ${Math.round(alpha)}°`);
        body += muTag(114, roofTagY, s[0].mu);
        body += muTag(202, roofTagY, s[1].mu);
        body += muTag(198, 122, s[2].mu);
        body += muTag(266, 122, s[3].mu);
        return svgWrap(body);
      }
    },

    // 27. 双面开敞及四面开敞式双坡屋面
    {
      id: '8.3.1-27',
      itemNo: 27,
      tableRef: '表8.3.1 第27项',
      mode: 'main',
      category: 'open_canopy',
      titleZh: '双面/四面开敞式双坡屋面',
      titleEn: 'Two-side or four-side open gable canopy',
      shortTitleZh: '开敞双坡',
      shortTitleEn: 'Open Gable',
      params: [{ key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 0, max: 35, step: 1, default: 15 }],
      notesZh: '注2：本屋面对风作用敏感，正负风压同时考虑（±μ_s）；注3：纵向风总水平力取 0.05/0.10·A·w_h。',
      notesEn: 'Note 2: Sensitive to wind reversal; evaluate both + and - signs.',
      computeSurfaces(p) {
        const mu1 = lerpPts(p.alpha, [[10, -1.3], [30, 1.6]]);
        const mu2 = lerpPts(p.alpha, [[10, -0.7], [30, 0.4]]);
        return [
          surf('mu1', '迎风坡净压 μ_s1', 'Windward slope μ_s1', mu1, true, '注2: 需验算反号'),
          surf('mu2', '背风坡净压 μ_s2', 'Leeward slope μ_s2', mu2, true, '注2: 需验算反号'),
          surf('mu1_rev', '迎风坡反号包络', 'Windward reverse sign', -mu1, true, '注2反号工况'),
          surf('mu2_rev', '背风坡反号包络', 'Leeward reverse sign', -mu2, true, '注2反号工况')
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M16,20 L33,10 L50,20" fill="none"/><path d="M22,17 L22,34 M44,17 L44,34" fill="none" stroke="#B8A3B8" stroke-width="1.6"/>');
      },
      renderSvg(p, s) {
        const alpha = numOr(p && p.alpha, 15);
        const gy = 144;
        const eaveY = 92;
        const rise = slopeRise(80, alpha, 4, 48);
        const peakY = eaveY - rise;
        const colY = lerp(eaveY, peakY, 24 / 80);
        const roofTagY = clamp(peakY + rise * 0.3 - 18, 20, 68);
        let body = groundLine(gy);
        body += windArrow(14, 112, 62);
        body += `<path d="M114,116 L206,116" fill="none" stroke="rgba(245,166,91,0.35)" stroke-width="1.3" stroke-dasharray="5,4"/>`;
        body += `<line x1="104" y1="${f1(colY)}" x2="104" y2="${gy}" stroke="#B8A3B8" stroke-width="2.2"/>`;
        body += `<line x1="216" y1="${f1(colY)}" x2="216" y2="${gy}" stroke="#B8A3B8" stroke-width="2.2"/>`;
        body += `<path d="M80,${eaveY} L160,${f1(peakY)} L240,${eaveY}" fill="none" stroke="#FAF4EE" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
        body += angleArc(80, eaveY, alpha, 22);
        body += dimBadge(160, 165, `α = ${Math.round(alpha)}°  (±μ_s)`);
        body += muTag(112, roofTagY, s[0].mu);
        body += muTag(208, roofTagY, s[1].mu);
        return svgWrap(body);
      }
    },

    // 28. 前后纵墙半开敞双坡屋面
    {
      id: '8.3.1-28',
      itemNo: 28,
      tableRef: '表8.3.1 第28项',
      mode: 'main',
      category: 'open_canopy',
      titleZh: '前后纵墙半开敞双坡屋面',
      titleEn: 'Semi-open longitudinal walls gable',
      shortTitleZh: '半开敞屋面',
      shortTitleEn: 'Semi-Open Wall',
      params: [
        { key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 0, max: 60, step: 1, default: 15 },
        { key: 'openPct', labelZh: '开敞面积比 (%)', labelEn: 'Opening ratio (%)', min: 10, max: 50, step: 5, default: 30 }
      ],
      notesZh: '注2：适用于墙上部集中开敞面积 ≥10% 且 <50%；注3：达50%时背风墙取 -1.1。',
      notesEn: 'Leeward wall changes from -0.8 to -1.1 at 50% opening ratio.',
      computeSurfaces(p) {
        const wSlope = item2WindwardMu(p.alpha).mu;
        const lWall = p.openPct >= 50 ? -1.1 : -0.8;
        return [
          surf('w_wall', '迎风墙面', 'Windward wall', 0.5, false),
          surf('w_roof', '迎风坡面(按第2项)', 'Windward roof', wSlope, true),
          surf('ridge_adj', '屋脊前区', 'Near-ridge windward', -0.3, true),
          surf('l_roof', '背风坡面', 'Leeward roof', -0.8, true),
          surf('l_wall', '背风墙面', 'Leeward wall', lWall, false, p.openPct >= 50 ? '注3: 50%开敞取-1.1' : '')
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M18,25 L18,34 L48,34 L48,25 M18,19 L33,9 L48,19" fill="none"/><path d="M18,19 L18,25 M48,19 L48,25" fill="none" stroke="#F5A65B" stroke-width="1.6" stroke-dasharray="2,2"/>');
      },
      renderSvg(p, s) {
        const alpha = numOr(p && p.alpha, 15);
        const openPct = clamp(numOr(p && p.openPct, 30), 10, 50);
        const gy = 144;
        const eaveY = 92;
        const wallH = gy - eaveY;
        const openH = wallH * (openPct / 100);
        const solidTopY = eaveY + openH;
        const rise = slopeRise(74, alpha, 5, 52);
        const peakY = eaveY - rise;
        const roofTagY = clamp(peakY + rise * 0.35 - 16, 20, 70);
        let body = groundLine(gy);
        body += windArrow(14, eaveY + openH * 0.5, 68);
        body += `<path d="M86,${gy} L86,${eaveY} L160,${f1(peakY)} L234,${eaveY} L234,${gy} Z" fill="rgba(245,166,91,0.10)" stroke="none"/>`;
        body += `<path d="M86,${f1(solidTopY)} L86,${gy} L234,${gy} L234,${f1(solidTopY)}" fill="none" stroke="#FAF4EE" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
        body += `<path d="M86,${eaveY} L160,${f1(peakY)} L234,${eaveY}" fill="none" stroke="#FAF4EE" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
        body += `<line x1="86" y1="${eaveY}" x2="86" y2="${f1(solidTopY)}" stroke="#F5A65B" stroke-width="2.2" stroke-dasharray="3.5,3"/>`;
        body += `<line x1="234" y1="${eaveY}" x2="234" y2="${f1(solidTopY)}" stroke="#F5A65B" stroke-width="2.2" stroke-dasharray="3.5,3"/>`;
        body += angleArc(86, eaveY, alpha, 22);
        body += dimBadge(160, 165, `α=${Math.round(alpha)}°  开敞 ${Math.round(openPct)}%`);
        body += muTag(56, 128, 0.5);
        body += muTag(114, roofTagY, s[1].mu);
        body += muTag(206, roofTagY, -0.8);
        body += muTag(266, 128, s[4].mu);
        return svgWrap(body);
      }
    },

    // 29-1. 单坡独立顶盖 — GB 50009 表8.3.1 第29项(a)
    {
      id: '8.3.1-29-1',
      itemNo: 29.1,
      tableRef: '表8.3.1 第29项(a)',
      mode: 'main',
      category: 'open_canopy',
      titleZh: '单坡独立顶盖(雨棚/站台罩棚)',
      titleEn: 'Free-standing monopitch canopy',
      shortTitleZh: '单坡顶盖',
      shortTitleEn: 'Mono Canopy',
      params: [
        { key: 'alpha', labelZh: '顶盖坡角 α (°)', labelEn: 'Canopy slope α (°)', min: 0, max: 35, step: 1, default: 15 }
      ],
      notesZh: 'GB 50009 表8.3.1 第29项(a)单坡独立顶盖：含高边迎风(μ_s1, μ_s2)与低边迎风(μ_s3, μ_s4)双向风荷载；按 α ∈ [≤10°, 30°] 线性插值。',
      notesEn: 'Table 8.3.1 Item 29(a) free-standing monopitch canopy — both wind directions: high eave windward (μ_s1, μ_s2) and low eave windward (μ_s3, μ_s4); linear interpolation over α ∈ [≤10°, 30°].',
      computeSurfaces(p) {
        const a1 = lerpPts(p.alpha, [[10, -1.3], [30, -1.4]]);
        const a2 = lerpPts(p.alpha, [[10, -0.5], [30, -0.6]]);
        const a3 = lerpPts(p.alpha, [[10, 1.3], [30, 1.4]]);
        const a4 = lerpPts(p.alpha, [[10, 0.5], [30, 0.6]]);
        return [
          surf('a_mu1', '(a)高边迎风: 迎风半坡 μ_s1', '(a) High eave windward: windward μ_s1', a1, true),
          surf('a_mu2', '(a)高边迎风: 背风半坡 μ_s2', '(a) High eave windward: leeward μ_s2', a2, true),
          surf('a_mu3', '(a)低边迎风: 迎风半坡 μ_s3', '(a) Low eave windward: windward μ_s3', a3, true),
          surf('a_mu4', '(a)低边迎风: 背风半坡 μ_s4', '(a) Low eave windward: leeward μ_s4', a4, true)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M15,13 L30,20 M22.5,16.5 L22.5,34 M35,20 L50,13 M42.5,16.5 L42.5,34" fill="none"/>');
      },
      renderSvg(p, s) {
        const alpha = clamp(numOr(p && p.alpha, 15), 0, 35);
        const gy = 146;
        const cy = 98;
        const halfSpan = 42;
        const halfRise = slopeRise(halfSpan, alpha, 4, 22);

        // Left canopy: high eave windward (\)
        const cx1 = 108;
        const x1L = cx1 - halfSpan;
        const x1R = cx1 + halfSpan;
        const y1L = cy - halfRise;
        const y1R = cy + halfRise;

        // Right canopy: low eave windward (/) — wind from opposite direction
        const cx2 = 248;
        const x2L = cx2 - halfSpan;
        const x2R = cx2 + halfSpan;
        const y2L = cy + halfRise;
        const y2R = cy - halfRise;

        let body = groundLine(gy);
        body += windArrow(8, cy, 48);
        // Subtle vertical divider + secondary wind cue for opposite orientation
        body += `<line x1="179" y1="22" x2="179" y2="${gy}" stroke="rgba(24,24,27,0.12)" stroke-width="1" stroke-dasharray="4,4"/>`;
        body += `<path d="M184,${cy} L198,${cy} M194,${cy - 3} L199,${cy} L194,${cy + 3}" fill="none" stroke="rgba(31,78,121,0.55)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`;

        // Left canopy column, roof, half-span divider, and slope reference
        body += `<line x1="${cx1}" y1="${cy}" x2="${cx1}" y2="${gy}" stroke="#7D786E" stroke-width="2.6" stroke-linecap="round"/>`;
        body += `<line x1="${x1L}" y1="${f1(y1L)}" x2="${x1R}" y2="${f1(y1R)}" stroke="#18181B" stroke-width="3.0" stroke-linecap="round"/>`;
        body += `<line x1="${cx1}" y1="${f1(cy - 7)}" x2="${cx1}" y2="${f1(cy + 7)}" stroke="#1F4E79" stroke-width="1.15" stroke-dasharray="3,2"/>`;
        body += `<line x1="${cx1}" y1="${f1(y1R)}" x2="${f1(x1R + 8)}" y2="${f1(y1R)}" stroke="rgba(31,78,121,0.36)" stroke-width="1" stroke-dasharray="3,3"/>`;

        // Right canopy column, roof, half-span divider, and slope reference
        body += `<line x1="${cx2}" y1="${cy}" x2="${cx2}" y2="${gy}" stroke="#7D786E" stroke-width="2.6" stroke-linecap="round"/>`;
        body += `<line x1="${x2L}" y1="${f1(y2L)}" x2="${x2R}" y2="${f1(y2R)}" stroke="#18181B" stroke-width="3.0" stroke-linecap="round"/>`;
        body += `<line x1="${cx2}" y1="${f1(cy - 7)}" x2="${cx2}" y2="${f1(cy + 7)}" stroke="#1F4E79" stroke-width="1.15" stroke-dasharray="3,2"/>`;
        body += angleArc(x2L, y2L, alpha, 20);

        // Subtle leader ticks connecting staggered μ tags to each half-canopy midpoint
        const m1x = cx1 - halfSpan * 0.5;
        const m1y = cy - halfRise * 0.5;
        const m2x = cx1 + halfSpan * 0.5;
        const m2y = cy + halfRise * 0.5;
        const m3x = cx2 - halfSpan * 0.5;
        const m3y = cy + halfRise * 0.5;
        const m4x = cx2 + halfSpan * 0.5;
        const m4y = cy - halfRise * 0.5;
        body += `<g stroke="rgba(31,78,121,0.32)" stroke-width="1" stroke-dasharray="2,2">`;
        body += `<line x1="${f1(m1x)}" y1="36" x2="${f1(m1x)}" y2="${f1(m1y - 4)}"/>`;
        body += `<line x1="${f1(m2x)}" y1="62" x2="${f1(m2x)}" y2="${f1(m2y - 4)}"/>`;
        body += `<line x1="${f1(m3x)}" y1="62" x2="${f1(m3x)}" y2="${f1(m3y - 4)}"/>`;
        body += `<line x1="${f1(m4x)}" y1="36" x2="${f1(m4x)}" y2="${f1(m4y - 4)}"/>`;
        body += `</g>`;

        body += muTag(84, 26, s[0].mu, `μ_s1 ${fmtMu(s[0].mu)}`);
        body += muTag(134, 52, s[1].mu, `μ_s2 ${fmtMu(s[1].mu)}`);
        body += muTag(224, 52, s[2].mu, `μ_s3 ${fmtMu(s[2].mu)}`);
        body += muTag(274, 26, s[3].mu, `μ_s4 ${fmtMu(s[3].mu)}`);
        body += dimBadge(160, 165, `α = ${Math.round(alpha)}°  (a)单坡顶盖 · 双向风`);
        return svgWrap(body);
      }
    },

    // 29-2. 倒V形双坡独立顶盖 — GB 50009 表8.3.1 第29项(c)
    {
      id: '8.3.1-29-2',
      itemNo: 29.2,
      tableRef: '表8.3.1 第29项(c)',
      mode: 'main',
      category: 'open_canopy',
      titleZh: '倒V形双坡独立顶盖(蝶形罩棚)',
      titleEn: 'Free-standing butterfly double-slope canopy',
      shortTitleZh: '双坡顶盖',
      shortTitleEn: 'Butterfly Canopy',
      params: [
        { key: 'alpha', labelZh: '顶盖坡角 α (°)', labelEn: 'Canopy slope α (°)', min: 0, max: 35, step: 1, default: 15 }
      ],
      notesZh: 'GB 50009 表8.3.1 第29项(c)倒V形双坡独立顶盖（人字形双坡独立顶盖(b)按第27项采用）；按 α ∈ [≤10°, 30°] 线性插值，并按第27项注2同时考虑正负风压反号(±μ_s)。',
      notesEn: 'Table 8.3.1 Item 29(c) butterfly (inverted-V) double-slope canopy (gable canopy (b) per Item 27); interpolated over α ∈ [≤10°, 30°] with ±μ_s sign reversal per Item 27 Note 2.',
      computeSurfaces(p) {
        const c1 = lerpPts(p.alpha, [[10, 1.0], [30, -1.6]]);
        const c2 = lerpPts(p.alpha, [[10, 0.7], [30, -0.4]]);
        return [
          surf('c_mu1', '(c)倒V盖迎风坡 μ_s1', '(c) Butterfly windward μ_s1', c1, true, '注3: 按第27项注2验算反号'),
          surf('c_mu2', '(c)倒V盖背风坡 μ_s2', '(c) Butterfly leeward μ_s2', c2, true, '注3: 按第27项注2验算反号'),
          surf('c_mu1_rev', '(c)倒V盖迎风坡反号包络', '(c) Butterfly windward reverse sign', -c1, true, '注3反号工况'),
          surf('c_mu2_rev', '(c)倒V盖背风坡反号包络', '(c) Butterfly leeward reverse sign', -c2, true, '注3反号工况')
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M14,12 L32,21 L50,12 M32,21 L32,34" fill="none"/>');
      },
      renderSvg(p, s) {
        const alpha = clamp(numOr(p && p.alpha, 15), 0, 35);
        const gy = 146;
        const cx = 172;
        const valleyY = 98;
        const halfSpan = 74;
        const wingRise = slopeRise(halfSpan, alpha, 5, 42);
        const topY = valleyY - wingRise;
        const tagY = clamp(topY - 18, 22, 62);
        let body = groundLine(gy);
        body += windArrow(14, 88, 64);
        body += `<line x1="${cx}" y1="${valleyY}" x2="${cx}" y2="${gy}" stroke="#7D786E" stroke-width="3" stroke-linecap="round"/>`;
        body += `<path d="M${cx - halfSpan},${f1(topY)} L${cx},${valleyY} L${cx + halfSpan},${f1(topY)}" fill="none" stroke="#18181B" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
        body += angleArc(cx, valleyY, alpha, 24);
        body += dimBadge(170, 165, `α = ${Math.round(alpha)}°  (c)倒V双坡 (±μ_s)`);
        body += muTag(cx - 46, tagY, s[0].mu, `μ_s1 ${fmtMu(s[0].mu)}`);
        body += muTag(cx + 48, tagY, s[1].mu, `μ_s2 ${fmtMu(s[1].mu)}`);
        return svgWrap(body);
      }
    },

    // 30. 封闭式房屋和构筑物平面形状
    {
      id: '8.3.1-30',
      itemNo: 30,
      tableRef: '表8.3.1 第30项',
      mode: 'main',
      category: 'plan_highrise',
      titleZh: '封闭式房屋及构筑物平面(矩形/Y/L/U/十字)',
      titleEn: 'Enclosed plan shapes (Rect, Polygon, Y, L, U, Cross)',
      shortTitleZh: '异形平面',
      shortTitleEn: 'Plan Shapes',
      params: [{
        key: 'variant',
        labelZh: '平面形式',
        labelEn: 'Plan variant',
        type: 'select',
        default: 'rect',
        options: [
          { value: 'rect', labelZh: '(a) 矩形平面', labelEn: '(a) Rectangular' },
          { value: 'oct', labelZh: '(a) 正八边形平面', labelEn: '(a) Octagon' },
          { value: 'y', labelZh: '(b) Y形平面', labelEn: '(b) Y-plan' },
          { value: 'l', labelZh: '(c) L形平面', labelEn: '(c) L-plan' },
          { value: 'u', labelZh: '(d) U形平面', labelEn: '(d) U-plan' },
          { value: 'cross', labelZh: '(e) 十字形平面', labelEn: '(e) Cross-plan' },
          { value: 'chamfer', labelZh: '(f) 截角三角形', labelEn: '(f) Chamfered triangle' }
        ]
      }],
      notesZh: '表8.3.1 第30项 (a)~(f) 各类建筑平面的迎风、侧面与背风区段体型系数。',
      notesEn: 'Plan pressure coefficients for variants (a)-(f).',
      computeSurfaces(p) {
        const v = p.variant || 'rect';
        if (v === 'oct') {
          return [
            surf('wind', '迎风正立面', 'Windward face', 0.8, false),
            surf('diag_w', '迎风斜边', 'Windward oblique', 0.4, false),
            surf('side', '侧立面', 'Side face', -0.5, false),
            surf('diag_l', '背风斜边', 'Leeward oblique', -0.5, false),
            surf('lee', '背风正立面', 'Leeward face', -0.5, false)
          ];
        }
        if (v === 'y') {
          return [
            surf('w1', 'Y形前翼迎风面', 'Front wing windward', 1.0, false),
            surf('w2', 'Y形分叉迎风凹面', 'Inner branch windward', 0.9, false),
            surf('side', 'Y形外侧翼面', 'Outer side flank', -0.75, false),
            surf('lee', 'Y形尾端背风面', 'Rear leeward end', -0.55, false)
          ];
        }
        if (v === 'l') {
          return [
            surf('w1', 'L形外肢迎风面', 'Outer wing windward', 0.8, false),
            surf('w2', 'L形内转角迎风面', 'Inner re-entrant corner', 0.9, false),
            surf('side', 'L形侧立面', 'Side face', -0.6, false),
            surf('lee', 'L形背风面', 'Leeward face', -0.6, false)
          ];
        }
        if (v === 'u') {
          return [
            surf('w1', 'U形凹口底部迎风面', 'Recess back windward', 0.8, false),
            surf('w2', 'U形两侧翼端面', 'Wing front tips', 0.8, false),
            surf('side', 'U形外侧面', 'Outer side', -0.7, false),
            surf('lee', 'U形背风面', 'Leeward face', -0.5, false)
          ];
        }
        if (v === 'cross') {
          return [
            surf('w1', '十字前端迎风面', 'Front wing windward', 0.8, false),
            surf('w2', '十字横翼迎风面', 'Transverse wing windward', 0.6, false),
            surf('side', '十字横翼侧面', 'Transverse side', -0.6, false),
            surf('lee', '十字背风面', 'Leeward face', -0.5, false)
          ];
        }
        if (v === 'chamfer') {
          return [
            surf('w1', '迎风平直面', 'Windward flat face', 0.8, false),
            surf('side', '迎风斜侧面', 'Oblique side', -0.45, false),
            surf('lee', '背风斜侧面', 'Leeward oblique', -0.5, false)
          ];
        }
        return [
          surf('wind', '迎风面', 'Windward face', 0.8, false),
          surf('side', '侧风面', 'Side faces', -0.7, false),
          surf('lee', '背风面', 'Leeward face', -0.5, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M27,8 L37,8 L37,16 L47,16 L47,24 L37,24 L37,32 L27,32 L27,24 L17,24 L17,16 L27,16 Z"/>', { groundY: null, windY: 20 });
      },
      renderSvg(p, s) {
        const v = (p && p.variant) || 'rect';
        const labelsMap = {
          rect: 'PLAN (a) 矩形',
          oct: 'PLAN (a) 正八边形',
          y: 'PLAN (b) Y形',
          l: 'PLAN (c) L形',
          u: 'PLAN (d) U形',
          cross: 'PLAN (e) 十字形',
          chamfer: 'PLAN (f) 截角三角'
        };
        let body = windArrow(14, 88, 54);
        const shapeStyle = 'fill="rgba(245,166,91,0.12)" stroke="#FAF4EE" stroke-width="2" stroke-linejoin="round"';
        if (v === 'oct') {
          body += `<polygon points="130,44 194,44 226,68 226,108 194,132 130,132 98,108 98,68" ${shapeStyle}/>`;
          body += muTag(74, 88, s[0].mu) + muTag(110, 40, s[1].mu) + muTag(162, 26, s[2].mu) + muTag(258, 88, s[4].mu);
        } else if (v === 'l') {
          body += `<path d="M108,42 L158,42 L158,86 L228,86 L228,130 L108,130 Z" ${shapeStyle}/>`;
          body += muTag(76, 88, s[0].mu) + muTag(194, 64, s[1].mu) + muTag(134, 24, s[2].mu) + muTag(260, 108, s[3].mu);
        } else if (v === 'u') {
          body += `<path d="M104,40 L226,40 L226,136 L104,136 L104,108 L184,108 L184,68 L104,68 Z" ${shapeStyle}/>`;
          body += muTag(144, 88, s[0].mu) + muTag(76, 54, s[1].mu) + muTag(165, 22, s[2].mu) + muTag(260, 88, s[3].mu);
        } else if (v === 'cross') {
          body += `<path d="M140,34 L188,34 L188,68 L228,68 L228,108 L188,108 L188,142 L140,142 L140,108 L100,108 L100,68 L140,68 Z" ${shapeStyle}/>`;
          body += muTag(72, 88, s[0].mu) + muTag(112, 46, s[1].mu) + muTag(164, 18, s[2].mu) + muTag(260, 88, s[3].mu);
        } else if (v === 'y') {
          body += `<path d="M96,74 L152,74 L198,38 L218,58 L178,88 L218,118 L198,138 L152,102 L96,102 Z" ${shapeStyle}/>`;
          body += muTag(70, 88, s[0].mu) + muTag(224, 88, s[1].mu) + muTag(150, 44, s[2].mu) + muTag(256, 128, s[3].mu);
        } else if (v === 'chamfer') {
          body += `<polygon points="104,50 176,34 224,68 224,108 176,142 104,126" ${shapeStyle}/>`;
          body += muTag(74, 88, s[0].mu) + muTag(150, 22, s[1].mu) + muTag(258, 88, s[2].mu);
        } else {
          body += `<rect x="104" y="48" width="120" height="80" ${shapeStyle}/>`;
          body += muTag(74, 88, s[0].mu) + muTag(164, 28, s[1].mu) + muTag(164, 146, s[1].mu) + muTag(256, 88, s[2].mu);
        }
        body += dimBadge(262, 20, labelsMap[v] || 'PLAN');
        return svgWrap(body);
      }
    },

    // 31. 高度超过45m的矩形截面高层建筑
    {
      id: '8.3.1-31',
      itemNo: 31,
      tableRef: '表8.3.1 第31项',
      mode: 'main',
      category: 'plan_highrise',
      titleZh: '高度超过45m的矩形截面高层建筑',
      titleEn: 'Tall rectangular building (H > 45m)',
      shortTitleZh: '45m+高层',
      shortTitleEn: 'Tall Bldg 45m+',
      params: [{ key: 'db', labelZh: '深宽比 D/B', labelEn: 'Depth-to-width D/B', min: 0.5, max: 5.0, step: 0.1, default: 1.2 }],
      notesZh: '迎风面 +0.8，侧风面 μ_s2 = -0.7，背风面 μ_s1 按 D/B ∈ [≤1, 1.2, 2, ≥4] 线性插值 [-0.6, -0.5, -0.4, -0.3]。',
      notesEn: 'Leeward μ_s1 interpolates across D/B in [1, 1.2, 2, 4].',
      computeSurfaces(p) {
        const lee = lerpPts(p.db, [[1.0, -0.6], [1.2, -0.5], [2.0, -0.4], [4.0, -0.3]]);
        return [
          surf('wind', '迎风面', 'Windward face', 0.8, false),
          surf('lee', '背风面 (μ_s1)', 'Leeward face (μ_s1)', lee, false),
          surf('side', '侧风面 (μ_s2)', 'Side faces (μ_s2)', -0.7, false),
          surf('drag', '整体顺风向合力系数', 'Net along-wind drag', 0.8 - lee, false, '0.8 - μ_s1')
        ];
      },
      renderIconSvg() {
        return iconWrap('<rect x="24" y="7" width="18" height="27"/><path d="M28,12 L38,12 M28,17 L38,17 M28,22 L38,22 M28,27 L38,27" fill="none" stroke="#F5A65B" stroke-width="1.2"/>');
      },
      renderSvg(p, s) {
        const db = clamp(numOr(p && p.db, 1.2), 0.5, 5.0);
        const planH = 54;
        const planW = clamp(42 * Math.pow(db, 0.52), 26, 94);
        const planCx = 216;
        const planX = planCx - planW / 2;
        const planY = 62;
        let body = groundLine(146, 20, 148);
        body += windArrow(12, 82, 48);
        // Tall elevation on left
        body += `<rect x="74" y="24" width="46" height="122" fill="rgba(245,166,91,0.12)" stroke="#FAF4EE" stroke-width="2" stroke-linejoin="round"/>`;
        for (let fy = 40; fy < 140; fy += 16) {
          body += `<line x1="80" y1="${fy}" x2="114" y2="${fy}" stroke="rgba(245,166,91,0.28)" stroke-width="1"/>`;
        }
        body += `<line x1="154" y1="24" x2="154" y2="152" stroke="rgba(246,185,133,0.18)" stroke-width="1" stroke-dasharray="4,4"/>`;
        // Live morphing plan view on right
        body += `<rect x="${f1(planX)}" y="${planY}" width="${f1(planW)}" height="${planH}" fill="rgba(245,166,91,0.14)" stroke="#FAF4EE" stroke-width="2" stroke-linejoin="round"/>`;
        body += `<line x1="${f1(planX)}" y1="${planY + planH + 10}" x2="${f1(planX + planW)}" y2="${planY + planH + 10}" stroke="#F5A65B" stroke-width="1.2"/>`;
        body += dimBadge(97, 165, 'H > 45m');
        body += dimBadge(planCx, 152, `PLAN  D/B = ${db.toFixed(1)}`);
        body += muTag(44, 114, 0.8);
        body += muTag(144, 88, s[1].mu);
        body += muTag(planCx, 40, -0.7);
        body += muTag(clamp(planX + planW + 26, 258, 292), 89, s[1].mu);
        return svgWrap(body);
      }
    },

    // 32. 各种截面的杆件
    {
      id: '8.3.1-32',
      itemNo: 32,
      tableRef: '表8.3.1 第32项',
      mode: 'main',
      category: 'structures',
      titleZh: '各种截面的杆件(型钢)',
      titleEn: 'Structural steel member profiles',
      shortTitleZh: '型钢杆件',
      shortTitleEn: 'Steel Profiles',
      params: [],
      notesZh: '适用于角钢、槽钢、工字钢、十字形、T形、菱形截面等型钢杆件。',
      notesEn: 'Applies to angle, channel, I-beam, cruciform, and T-sections.',
      computeSurfaces() {
        return [surf('member', '型钢杆件迎风面', 'Steel member profile', 1.3, false)];
      },
      renderIconSvg() {
        return iconWrap('<path d="M17,11 L17,29 L26,29 M31,11 L41,11 M36,11 L36,29 M31,29 L41,29 M45,12 L52,12 M48.5,12 L48.5,29" fill="none"/>', { groundY: null, windY: 20 });
      },
      renderSvg() {
        let body = windArrow(14, 90, 56);
        // 6 distinct steel cross-sections in clean 3x2 showcase
        body += `<g fill="none" stroke="#FAF4EE" stroke-width="3.2" stroke-linecap="square" stroke-linejoin="miter">` +
          // L-angle
          `<path d="M84,44 L84,78 L116,78"/>` +
          // I-beam
          `<path d="M138,44 L170,44 M154,44 L154,78 M138,78 L170,78"/>` +
          // Cruciform +
          `<path d="M208,42 L208,80 M190,61 L226,61"/>` +
          // Channel [
          `<path d="M114,102 L86,102 L86,136 L114,136"/>` +
          // T-section
          `<path d="M138,102 L170,102 M154,102 L154,136"/>` +
          // Hollow diamond
          `<polygon points="208,100 226,119 208,138 190,119" fill="rgba(245,166,91,0.14)" stroke-width="2.4"/>` +
          `</g>`;
        body += muTag(274, 90, 1.3);
        body += dimBadge(156, 165, 'L / I / + / [ / T');
        return svgWrap(body);
      }
    },

    // 33. 桁架
    {
      id: '8.3.1-33',
      itemNo: 33,
      tableRef: '表8.3.1 第33项',
      mode: 'main',
      category: 'structures',
      titleZh: '桁架(单榀与n榀平行桁架)',
      titleEn: 'Single and multi-parallel trusses',
      shortTitleZh: '平行桁架',
      shortTitleEn: 'Parallel Truss',
      params: [
        { key: 'phi', labelZh: '挡风系数 φ = A_n/A', labelEn: 'Solidity ratio φ', min: 0.1, max: 0.6, step: 0.05, default: 0.3 },
        { key: 'bh', labelZh: '间距高比 b/h', labelEn: 'Spacing ratio b/h', min: 1, max: 6, step: 0.5, default: 2 },
        { key: 'n', labelZh: '平行桁架榀数 n', labelEn: 'Parallel frames n', min: 1, max: 6, step: 1, default: 2 },
        { key: 'memberType', labelZh: '杆件截面', labelEn: 'Member type', type: 'select', default: 'profile', options: [
          { value: 'profile', labelZh: '型钢杆件 (μ_s=1.3)', labelEn: 'Rolled steel (1.3)' },
          { value: 'tube', labelZh: '圆管杆件 (按第37项)', labelEn: 'Circular tube (0.8)' }
        ]}
      ],
      notesZh: '单榀 μ_st = φ·μ_s；n榀平行桁架整体体型系数 μ_stw = μ_st·(1 - η^n)/(1 - η)，η 按表双线性插值。',
      notesEn: 'Multi-truss shielding factor η interpolated over (φ, b/h).',
      computeSurfaces(p) {
        const muMember = p.memberType === 'tube' ? 0.8 : 1.3;
        const muSt = p.phi * muMember;
        const phis = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
        const bhs = [1, 2, 4, 6];
        const etaTbl = [
          [1.00, 1.00, 1.00, 1.00],
          [0.85, 0.90, 0.93, 0.97],
          [0.66, 0.75, 0.80, 0.85],
          [0.50, 0.60, 0.67, 0.73],
          [0.33, 0.45, 0.53, 0.62],
          [0.15, 0.30, 0.40, 0.50]
        ];
        // Bilinear interp
        const phiC = Math.max(0.1, Math.min(0.6, p.phi));
        const bhC = Math.max(1, Math.min(6, p.bh));
        let i0 = 0;
        for (let i = 0; i < phis.length - 1; i++) if (phiC >= phis[i]) i0 = i;
        let j0 = 0;
        for (let j = 0; j < bhs.length - 1; j++) if (bhC >= bhs[j]) j0 = j;
        const tx = (phiC - phis[i0]) / (phis[i0 + 1] - phis[i0] || 1);
        const ty = (bhC - bhs[j0]) / (bhs[j0 + 1] - bhs[j0] || 1);
        const e0 = lerp(etaTbl[i0][j0], etaTbl[i0 + 1][j0], tx);
        const e1 = lerp(etaTbl[i0][j0 + 1], etaTbl[i0 + 1][j0 + 1], tx);
        const eta = lerp(e0, e1, ty);
        const n = Math.max(1, Math.round(p.n));
        const muStw = n === 1 ? muSt : (Math.abs(1 - eta) < 1e-6 ? muSt * n : muSt * (1 - Math.pow(eta, n)) / (1 - eta));
        return [
          surf('single', '单榀桁架 μ_st', 'Single truss μ_st', muSt, false, `φ=${p.phi.toFixed(2)}×${muMember}`),
          surf('multi', `${n}榀平行桁架整体 μ_stw`, `${n}-frame truss μ_stw`, muStw, false, `遮挡η=${eta.toFixed(2)}`)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M15,13 L51,13 L51,27 L15,27 Z M15,13 L24,27 L24,13 L33,27 L33,13 L42,27 L42,13 L51,27" fill="none"/>', { groundY: null, windY: 20 });
      },
      renderSvg(p, s) {
        const phi = clamp(numOr(p && p.phi, 0.3), 0.1, 0.6);
        const bh = clamp(numOr(p && p.bh, 2), 1, 6);
        const n = clamp(Math.round(numOr(p && p.n, 2)), 1, 6);
        const isTube = p && p.memberType === 'tube';
        const sw = f1(lerp(1.5, 3.4, (phi - 0.1) / 0.5));
        let body = windArrow(12, 92, 50);
        // Main truss elevation
        body += `<path d="M68,62 L204,62 L204,122 L68,122 Z M68,62 L102,122 L102,62 L136,122 L136,62 L170,122 L170,62 L204,122" fill="none" stroke="#FAF4EE" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
        if (isTube) {
          for (const nx of [68, 102, 136, 170, 204]) {
            body += `<circle cx="${nx}" cy="62" r="2.8" fill="#F5A65B"/><circle cx="${nx}" cy="122" r="2.8" fill="#F5A65B"/>`;
          }
        }
        // Parallel frames side view on right
        body += `<line x1="220" y1="54" x2="220" y2="132" stroke="rgba(246,185,133,0.18)" stroke-width="1" stroke-dasharray="4,4"/>`;
        const maxSpan = 64;
        const step = n === 1 ? 0 : Math.min(maxSpan / (n - 1), lerp(10, 26, (bh - 1) / 5));
        const totalW = step * (n - 1);
        const startX = 264 - totalW / 2;
        for (let i = 0; i < n; i++) {
          const fx = f1(startX + i * step);
          body += `<line x1="${fx}" y1="62" x2="${fx}" y2="122" stroke="${i === 0 ? '#F5A65B' : '#F4EAE1'}" stroke-width="2.4" stroke-linecap="round"/>`;
        }
        body += muTag(136, 32, s[0].mu, `单榀 ${fmtMu(s[0].mu)}`);
        body += muTag(262, 32, s[1].mu, `整体 ${fmtMu(s[1].mu)}`);
        body += dimBadge(160, 162, `φ=${phi.toFixed(2)}  b/h=${bh.toFixed(1)}  n=${n}`);
        return svgWrap(body);
      }
    },

    // 34. 独立墙壁及围墙
    {
      id: '8.3.1-34',
      itemNo: 34,
      tableRef: '表8.3.1 第34项',
      mode: 'main',
      category: 'structures',
      titleZh: '独立墙壁及围墙',
      titleEn: 'Freestanding wall or fence',
      shortTitleZh: '独立围墙',
      shortTitleEn: 'Free Wall',
      params: [],
      notesZh: '独立墙面整体风荷载体型系数取 +1.3。',
      notesEn: 'Freestanding wall overall coefficient +1.3.',
      computeSurfaces() {
        return [surf('wall', '独立墙壁/围墙', 'Freestanding wall', 1.3, false)];
      },
      renderIconSvg() {
        return iconWrap('<rect x="30" y="9" width="6" height="25"/>');
      },
      renderSvg() {
        let body = groundLine(146);
        body += windArrow(32, 88, 114);
        body += `<rect x="150" y="38" width="18" height="108" fill="rgba(245,166,91,0.16)" stroke="#FAF4EE" stroke-width="2" stroke-linejoin="round"/>`;
        body += `<line x1="150" y1="38" x2="150" y2="146" stroke="#F5A65B" stroke-width="2.2"/>`;
        body += muTag(218, 88, 1.3);
        return svgWrap(body);
      }
    },

    // 35. 塔架
    {
      id: '8.3.1-35',
      itemNo: 35,
      tableRef: '表8.3.1 第35项',
      mode: 'main',
      category: 'structures',
      titleZh: '塔架(角钢/圆管及圆钢塔架)',
      titleEn: 'Lattice truss tower',
      shortTitleZh: '角钢塔架',
      shortTitleEn: 'Lattice Tower',
      params: [
        { key: 'phi', labelZh: '挡风系数 φ', labelEn: 'Solidity ratio φ', min: 0.1, max: 0.5, step: 0.05, default: 0.25 },
        { key: 'shape', labelZh: '塔架类型', labelEn: 'Tower geometry', type: 'select', default: 'sq1', options: [
          { value: 'sq1', labelZh: '方形塔架 风向①(正吹)', labelEn: 'Square Dir 1' },
          { value: 'sq2_s', labelZh: '方形塔架 风向② 单角钢', labelEn: 'Square Dir 2 single angle' },
          { value: 'sq2_c', labelZh: '方形塔架 风向② 组合角钢', labelEn: 'Square Dir 2 built-up angle' },
          { value: 'tri', labelZh: '三角形塔架 风向③④⑤', labelEn: 'Triangular Dir 3/4/5' }
        ]},
        { key: 'tubeMode', labelZh: '圆管/圆钢折减', labelEn: 'Tubular factor', type: 'select', default: 'angle', options: [
          { value: 'angle', labelZh: '角钢塔架 (×1.0)', labelEn: 'Angle steel (×1.0)' },
          { value: 'subcrit', labelZh: '圆管 μ_z w_0 d²≤0.002 (×0.8)', labelEn: 'Tube ≤0.002 (×0.8)' },
          { value: 'supercrit', labelZh: '圆管 μ_z w_0 d²≥0.015 (×0.6)', labelEn: 'Tube ≥0.015 (×0.6)' }
        ]}
      ],
      notesZh: '中间值线性插值；管子及圆钢塔架按角钢塔架值分别乘以 0.8 或 0.6。',
      notesEn: 'Tubular towers multiply angle-steel values by 0.8 or 0.6.',
      computeSurfaces(p) {
        const tbl = {
          sq1: [[0.1, 2.6], [0.2, 2.4], [0.3, 2.2], [0.4, 2.0], [0.5, 1.9]],
          sq2_s: [[0.1, 2.9], [0.2, 2.7], [0.3, 2.4], [0.4, 2.2], [0.5, 1.9]],
          sq2_c: [[0.1, 3.1], [0.2, 2.9], [0.3, 2.7], [0.4, 2.4], [0.5, 2.0]],
          tri: [[0.1, 2.4], [0.2, 2.2], [0.3, 2.0], [0.4, 1.8], [0.5, 1.6]]
        };
        const base = lerpPts(p.phi, tbl[p.shape] || tbl.sq1);
        const factor = p.tubeMode === 'subcrit' ? 0.8 : p.tubeMode === 'supercrit' ? 0.6 : 1.0;
        return [surf('tower', '塔架整体体型系数 μ_s', 'Tower overall μ_s', base * factor, false, `φ=${p.phi.toFixed(2)}, ×${factor}`)];
      },
      renderIconSvg() {
        return iconWrap('<path d="M22,34 L29,7 L37,7 L44,34 M24.5,25 L41.5,25 M27,16 L39,16 M24.5,25 L39,16 M41.5,25 L27,16 M22,34 L41.5,25 M44,34 L24.5,25" fill="none"/>');
      },
      renderSvg(p, s) {
        const phi = clamp(numOr(p && p.phi, 0.25), 0.1, 0.5);
        const shape = (p && p.shape) || 'sq1';
        const sw = f1(lerp(1.4, 2.8, (phi - 0.1) / 0.4));
        let body = groundLine(146, 20, 198);
        body += windArrow(14, 86, 56);
        // Tapered X-braced lattice tower
        body += `<path d="M90,146 L120,24 L144,24 L174,146 M97,118 L167,118 M104,88 L160,88 M112,56 L152,56 M90,146 L167,118 M174,146 L97,118 M97,118 L160,88 M167,118 L104,88 M104,88 L152,56 M160,88 L112,56" fill="none" stroke="#FAF4EE" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
        // Plan cross-section inset on right
        body += `<line x1="202" y1="26" x2="202" y2="152" stroke="rgba(246,185,133,0.18)" stroke-width="1" stroke-dasharray="4,4"/>`;
        if (shape === 'tri') {
          body += `<polygon points="234,94 274,70 274,118" fill="rgba(245,166,91,0.14)" stroke="#F5A65B" stroke-width="2" stroke-linejoin="round"/>`;
        } else if (shape === 'sq2_s' || shape === 'sq2_c') {
          body += `<polygon points="256,66 284,94 256,122 228,94" fill="rgba(245,166,91,0.14)" stroke="#F5A65B" stroke-width="2" stroke-linejoin="round"/>`;
        } else {
          body += `<rect x="236" y="74" width="40" height="40" fill="rgba(245,166,91,0.14)" stroke="#F5A65B" stroke-width="2" stroke-linejoin="round"/>`;
        }
        body += muTag(256, 36, s[0].mu);
        body += dimBadge(256, 150, `φ = ${phi.toFixed(2)}`);
        return svgWrap(body);
      }
    },

    // 36. 旋转壳顶
    {
      id: '8.3.1-36',
      itemNo: 36,
      tableRef: '表8.3.1 第36项',
      mode: 'main',
      category: 'structures',
      titleZh: '旋转壳顶(球壳/穹顶)',
      titleEn: 'Rotational shell dome',
      shortTitleZh: '球壳穹顶',
      shortTitleEn: 'Shell Dome',
      params: [
        { key: 'fl', labelZh: '矢跨比 f/l', labelEn: 'Rise-to-span f/l', min: 0.1, max: 0.5, step: 0.05, default: 0.30 },
        { key: 'psi', labelZh: '仰角 ψ (°)', labelEn: 'Elevation angle ψ (°)', min: 0, max: 90, step: 5, default: 30 }
      ],
      notesZh: '(a) f/l > 1/4: μ_s = 0.5 sin²φ sinψ - cos²φ；(b) f/l ≤ 1/4: μ_s = -cos²φ。',
      notesEn: '(a) f/l > 0.25 uses 0.5 sin²φ sinψ - cos²φ; (b) f/l <= 0.25 uses -cos²φ.',
      computeSurfaces(p) {
        const psiRad = (p.psi * Math.PI) / 180;
        const evalDome = (phiDeg) => {
          const phiRad = (phiDeg * Math.PI) / 180;
          if (p.fl > 0.25) {
            return 0.5 * Math.sin(phiRad) * Math.sin(phiRad) * Math.sin(psiRad) - Math.cos(phiRad) * Math.cos(phiRad);
          }
          return -Math.cos(phiRad) * Math.cos(phiRad);
        };
        return [
          surf('wind_front', '迎风前缘 (φ=90°)', 'Windward edge (φ=90°)', evalDome(90), true),
          surf('crown', '壳顶中央 (φ=0°)', 'Dome apex (φ=0°)', evalDome(0), true),
          surf('side', '侧缘 (φ=45°)', 'Side sector (φ=45°)', evalDome(45), true),
          surf('lee', '背风后缘 (φ=-90°)', 'Leeward edge (φ=-90°)', evalDome(-90), true)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M16,34 C16,12 50,12 50,34 Z"/><path d="M33,14 C27,20 27,28 33,34 M33,14 C39,20 39,28 33,34" fill="none" stroke="#F5A65B" stroke-width="1.2"/>');
      },
      renderSvg(p, s) {
        const fl = clamp(numOr(p && p.fl, 0.3), 0.1, 0.5);
        const psi = clamp(numOr(p && p.psi, 30), 0, 90);
        const gy = 142;
        const rise = clamp(152 * fl, 16, 82);
        const crownY = gy - rise;
        const ctrlY = gy - 2 * rise;
        const psiRad = (psi * Math.PI) / 180;
        const rayLen = Math.min(54, rise + 18);
        const rayX = 160 - rayLen * Math.cos(psiRad);
        const rayY = gy - rayLen * Math.sin(psiRad);
        const sideY = clamp(gy - rise * 0.52 - 10, 56, 114);
        const extra = `<path d="M160,${f1(crownY)} Q136,${f1(gy - rise * 0.4)} 136,${gy} M160,${f1(crownY)} Q184,${f1(gy - rise * 0.4)} 184,${gy}" fill="none" stroke="rgba(246,185,133,0.22)" stroke-width="1.1"/>` +
          `<line x1="160" y1="${gy}" x2="${f1(rayX)}" y2="${f1(rayY)}" stroke="#F5A65B" stroke-width="1.4" stroke-dasharray="3,2"/>` +
          dimBadge(160, 165, `f/l=${fl.toFixed(2)}  ψ=${Math.round(psi)}°`);
        return makeBlueprintElevation(
          `M84,${gy} Q160,${f1(ctrlY)} 236,${gy} Z`,
          gy,
          [
            [72, sideY, s[0].mu],
            [160, clamp(crownY - 18, 18, 92), s[1].mu],
            [248, sideY, s[3].mu]
          ],
          extra,
          clamp(gy - rise * 0.45, 78, 116)
        );
      }
    },

    // 37. 圆截面构筑物(烟囱、塔桅等)
    {
      id: '8.3.1-37',
      itemNo: 37,
      tableRef: '表8.3.1 第37项',
      mode: 'main',
      category: 'structures',
      titleZh: '圆截面构筑物(烟囱、塔桅)',
      titleEn: 'Circular cylindrical structure (chimney/tower)',
      shortTitleZh: '圆形烟囱',
      shortTitleEn: 'Chimney/Cyl.',
      params: [
        { key: 'hd', labelZh: '高径比 H/d', labelEn: 'Aspect ratio H/d', min: 1, max: 30, step: 1, default: 15 },
        { key: 'surface', labelZh: '表面状况与雷诺区', labelEn: 'Surface roughness & Re', type: 'select', default: 'smooth', options: [
          { value: 'smooth', labelZh: 'μ_z w_0 d²≥0.015 光滑 (Δ≈0)', labelEn: 'Smooth Δ≈0' },
          { value: 'rough02', labelZh: 'μ_z w_0 d²≥0.015 较糙 (Δ=0.02d)', labelEn: 'Rough Δ=0.02d' },
          { value: 'rough08', labelZh: 'μ_z w_0 d²≥0.015 很糙 (Δ=0.08d)', labelEn: 'Very rough Δ=0.08d' },
          { value: 'subcrit', labelZh: 'μ_z w_0 d²≤0.002 (亚临界)', labelEn: 'Subcritical ≤0.002' }
        ]}
      ],
      notesZh: '包含(b)整体计算体型系数及(a)局部迎风0°/侧向90°/背风180°表面压力分布；中间值按线性插值。',
      notesEn: 'Overall drag & local angular pressure at 0°, 90°, 180°.',
      computeSurfaces(p) {
        const overallTbl = {
          smooth: [[1, 0.5], [7, 0.5], [25, 0.6]],
          rough02: [[1, 0.7], [7, 0.8], [25, 0.9]],
          rough08: [[1, 0.8], [7, 1.0], [25, 1.2]],
          subcrit: [[1, 0.7], [7, 0.8], [25, 1.2]]
        };
        const overall = lerpPts(p.hd, overallTbl[p.surface] || overallTbl.smooth);
        const side90 = lerpPts(p.hd, [[1, -1.7], [7, -2.2], [25, -2.6]]);
        const lee180 = lerpPts(p.hd, [[1, -0.4], [7, -0.5], [25, -0.6]]);
        return [
          surf('overall', '(b)整体计算体型系数', '(b) Overall drag μ_s', overall, false),
          surf('loc_0', '(a)局部迎风驻点 (α=0°)', '(a) Local 0° stagnation', 1.0, false),
          surf('loc_90', '(a)局部侧向负压峰值 (α=90°)', '(a) Local 90° suction peak', side90, false),
          surf('loc_180', '(a)局部背风尾流 (α=180°)', '(a) Local 180° wake', lee180, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<path d="M22,34 L25,9 L33,9 L36,34 Z"/><ellipse cx="29" cy="9" rx="4" ry="1.6" stroke="#F5A65B" stroke-width="1.4"/><circle cx="45" cy="21" r="5"/>');
      },
      renderSvg(p, s) {
        const hd = clamp(numOr(p && p.hd, 15), 1, 30);
        const cylW = lerp(46, 18, (hd - 1) / 29);
        const cylH = lerp(66, 108, (hd - 1) / 29);
        const cylX = 104 - cylW / 2;
        const cylY = 144 - cylH;
        let body = groundLine(144, 20, 152);
        body += windArrow(12, 92, 54);
        // Elevation cylinder morphing with H/d
        body += `<rect x="${f1(cylX)}" y="${f1(cylY)}" width="${f1(cylW)}" height="${f1(cylH)}" fill="rgba(245,166,91,0.12)" stroke="#FAF4EE" stroke-width="2" stroke-linejoin="round"/>`;
        body += `<ellipse cx="104" cy="${f1(cylY)}" rx="${f1(cylW / 2)}" ry="4" fill="#1E152C" stroke="#F5A65B" stroke-width="1.4"/>`;
        // Plan section on right
        body += `<line x1="158" y1="26" x2="158" y2="152" stroke="rgba(246,185,133,0.18)" stroke-width="1" stroke-dasharray="4,4"/>`;
        body += `<circle cx="228" cy="92" r="32" fill="rgba(245,166,91,0.12)" stroke="#FAF4EE" stroke-width="2"/>`;
        body += `<path d="M196,92 L260,92 M228,60 L228,124" fill="none" stroke="rgba(246,185,133,0.22)" stroke-width="1" stroke-dasharray="3,3"/>`;
        body += muTag(104, 22, s[0].mu, `整体 ${fmtMu(s[0].mu)}`);
        body += muTag(182, 92, 1.0);
        body += muTag(228, 38, s[2].mu);
        body += muTag(284, 92, s[3].mu);
        body += dimBadge(104, 164, `H/d = ${Math.round(hd)}`);
        body += dimBadge(228, 152, '0° / 90° / 180°');
        return svgWrap(body);
      }
    },

    // 38. 架空管道
    {
      id: '8.3.1-38',
      itemNo: 38,
      tableRef: '表8.3.1 第38项',
      mode: 'main',
      category: 'structures',
      titleZh: '架空管道(双管/密排多管)',
      titleEn: 'Elevated pipelines',
      shortTitleZh: '架空管道',
      shortTitleEn: 'Pipelines',
      params: [
        { key: 'layout', labelZh: '管道布置', labelEn: 'Pipe layout', type: 'select', default: 'vertical', options: [
          { value: 'vertical', labelZh: '(a) 上下双管 (单管值)', labelEn: '(a) Vertical twin' },
          { value: 'tandem', labelZh: '(b) 前后双管 (两管之和)', labelEn: '(b) Tandem twin sum' },
          { value: 'multi', labelZh: '(c) 密排多管 (总和)', labelEn: '(c) Dense multi-pipe' }
        ]},
        { key: 'sd', labelZh: '管距比 s/d', labelEn: 'Spacing ratio s/d', min: 0.25, max: 10.0, step: 0.25, default: 1.5 }
      ],
      notesZh: '本图适用于 μ_z w_0 d² ≥ 0.015；(b)项为前后两管之和(前管0.6)；(c)项为各管总和(+1.4)。',
      notesEn: 'Tandem twin is sum of both pipes (upwind 0.6); multi-pipe total is +1.4.',
      computeSurfaces(p) {
        if (p.layout === 'multi') {
          return [surf('multi', '(c)密排多管总和', '(c) Multi-pipe sum', 1.4, false)];
        }
        if (p.layout === 'tandem') {
          const sum = lerpPts(p.sd, [[0.25, 0.68], [0.5, 0.86], [1.5, 0.94], [3.0, 0.99], [4.0, 1.08], [6.0, 1.11], [8.0, 1.14], [10.0, 1.20]]);
          return [
            surf('tandem_sum', '(b)前后双管总和', '(b) Tandem twin sum', sum, false),
            surf('tandem_front', '(b)前管单体', '(b) Front pipe', 0.6, false)
          ];
        }
        const each = lerpPts(p.sd, [[0.25, 1.20], [0.5, 0.90], [0.75, 0.75], [1.0, 0.70], [1.5, 0.65], [2.0, 0.63], [3.0, 0.60]]);
        return [surf('vert_each', '(a)上下双管单管 μ_s', '(a) Vertical twin each', each, false)];
      },
      renderIconSvg() {
        return iconWrap('<circle cx="33" cy="13" r="5.5"/><circle cx="33" cy="27" r="5.5"/><line x1="22" y1="34" x2="44" y2="34" stroke="#F5A65B" stroke-width="1.4"/>', { groundY: null, windY: 20 });
      },
      renderSvg(p, s) {
        const layout = (p && p.layout) || 'vertical';
        const sd = clamp(numOr(p && p.sd, 1.5), 0.25, 10.0);
        let body = windArrow(14, 86, 58);
        const cStyle = 'fill="rgba(245,166,91,0.14)" stroke="#FAF4EE" stroke-width="2.1"';
        if (layout === 'tandem') {
          const r = 17;
          const dx = lerp(40, 122, clamp((sd - 0.25) / 9.75, 0, 1));
          const x1 = 154 - dx / 2;
          const x2 = 154 + dx / 2;
          body += `<circle cx="${f1(x1)}" cy="86" r="${r}" ${cStyle}/><circle cx="${f1(x2)}" cy="86" r="${r}" ${cStyle}/>`;
          body += `<line x1="${f1(x1 + r)}" y1="86" x2="${f1(x2 - r)}" y2="86" stroke="#F5A65B" stroke-width="1.4" stroke-dasharray="3,2"/>`;
          body += dimBadge(154, 162, `(b) 前后双管  s/d = ${sd.toFixed(2)}`);
        } else if (layout === 'multi') {
          const r = 14;
          body += `<line x1="82" y1="102" x2="226" y2="102" stroke="#8B6D88" stroke-width="2.2" stroke-linecap="round"/>`;
          for (const cx of [100, 136, 172, 208]) {
            body += `<circle cx="${cx}" cy="86" r="${r}" ${cStyle}/>`;
          }
          body += dimBadge(154, 162, '(c) 密排多管总和');
        } else {
          const r = 16;
          const dy = lerp(38, 86, clamp((sd - 0.25) / 2.75, 0, 1));
          const y1 = 86 - dy / 2;
          const y2 = 86 + dy / 2;
          body += `<circle cx="154" cy="${f1(y1)}" r="${r}" ${cStyle}/><circle cx="154" cy="${f1(y2)}" r="${r}" ${cStyle}/>`;
          body += `<line x1="154" y1="${f1(y1 + r)}" x2="154" y2="${f1(y2 - r)}" stroke="#F5A65B" stroke-width="1.4" stroke-dasharray="3,2"/>`;
          body += dimBadge(154, 162, `(a) 上下双管  s/d = ${sd.toFixed(2)}`);
        }
        body += muTag(268, 86, s[0].mu);
        return svgWrap(body);
      }
    },

    // 39. 拉索
    {
      id: '8.3.1-39',
      itemNo: 39,
      tableRef: '表8.3.1 第39项',
      mode: 'main',
      category: 'structures',
      titleZh: '拉索(斜拉索/纤绳)',
      titleEn: 'Inclined guy cable',
      shortTitleZh: '斜拉索',
      shortTitleEn: 'Guy Cable',
      params: [{ key: 'alpha', labelZh: '拉索倾角 α (°)', labelEn: 'Cable angle α (°)', min: 0, max: 90, step: 5, default: 45 }],
      notesZh: '分别给出水平分量 w_x 的体型系数 μ_sx 与垂直分量 w_y 的体型系数 μ_sy。',
      notesEn: 'Horizontal μ_sx and vertical μ_sy components by inclination angle α.',
      computeSurfaces(p) {
        const mux = lerpPts(p.alpha, [[0, 0.00], [10, 0.05], [20, 0.10], [30, 0.20], [40, 0.35], [50, 0.60], [60, 0.85], [70, 1.10], [80, 1.20], [90, 1.25]]);
        const muy = lerpPts(p.alpha, [[0, 0.00], [10, 0.05], [20, 0.10], [30, 0.25], [40, 0.40], [50, 0.40], [60, 0.40], [70, 0.30], [80, 0.20], [90, 0.00]]);
        return [
          surf('mux', '水平分量 μ_sx (w_x)', 'Horizontal μ_sx', mux, false),
          surf('muy', '垂直分量 μ_sy (w_y)', 'Vertical μ_sy', muy, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<line x1="34" y1="8" x2="34" y2="34"/><line x1="34" y1="10" x2="17" y2="34" stroke="#F5A65B" stroke-width="1.9"/><line x1="34" y1="10" x2="49" y2="34" stroke="#B8A3B8" stroke-width="1.3"/>');
      },
      renderSvg(p, s) {
        const alpha = clamp(numOr(p && p.alpha, 45), 0, 90);
        const rad = (alpha * Math.PI) / 180;
        const ox = 98;
        const oy = 136;
        const len = 96;
        const ex = ox + len * Math.cos(rad);
        const ey = oy - len * Math.sin(rad);
        let body = groundLine(144);
        body += windArrow(14, 86, 56);
        // Horizontal reference ray & angle arc (α=0 parallel to wind, α=90 perpendicular)
        body += `<line x1="${ox}" y1="${oy}" x2="${ox + 72}" y2="${oy}" stroke="rgba(246,185,133,0.32)" stroke-width="1.2" stroke-dasharray="4,3"/>`;
        if (alpha >= 5) {
          const ar = 30;
          const ax = f1(ox + ar * Math.cos(rad));
          const ay = f1(oy - ar * Math.sin(rad));
          body += `<path d="M${ox + ar},${oy} A${ar},${ar} 0 0 0 ${ax},${ay}" fill="none" stroke="#F5A65B" stroke-width="1.4"/>`;
        }
        // Subtle support pylon at cable upper end
        body += `<line x1="${f1(ex)}" y1="${f1(ey)}" x2="${f1(ex)}" y2="144" stroke="rgba(246,185,133,0.36)" stroke-width="1.6" stroke-dasharray="3,3"/>`;
        // Active inclined guy cable
        body += `<line x1="${ox}" y1="${oy}" x2="${f1(ex)}" y2="${f1(ey)}" stroke="rgba(245,166,91,0.28)" stroke-width="6" stroke-linecap="round"/>`;
        body += `<line x1="${ox}" y1="${oy}" x2="${f1(ex)}" y2="${f1(ey)}" stroke="#F5A65B" stroke-width="2.4" stroke-linecap="round"/>`;
        body += `<circle cx="${ox}" cy="${oy}" r="3.5" fill="#FAF4EE"/><circle cx="${f1(ex)}" cy="${f1(ey)}" r="3.5" fill="#FAF4EE"/>`;
        body += muTag(256, 56, s[0].mu, `μ_sx ${fmtMu(s[0].mu)}`);
        body += muTag(256, 90, s[1].mu, `μ_sy ${fmtMu(s[1].mu)}`);
        body += dimBadge(156, 164, `α = ${Math.round(alpha)}°`);
        return svgWrap(body);
      }
    },

    // Cladding Table 8.3.3 Item 1: 封闭式矩形平面房屋的墙面
    {
      id: '8.3.3-01',
      itemNo: 1,
      tableRef: '表8.3.3 第1项',
      mode: 'cladding',
      category: 'cladding',
      titleZh: '围护墙面局部体型系数(封闭式矩形)',
      titleEn: 'Cladding wall zones (Table 8.3.3 Item 1)',
      shortTitleZh: '围护墙面',
      shortTitleEn: 'Cladding Wall',
      params: [],
      notesZh: '边区宽度 E/5，E = min(2H, B)；可结合第8.3.4条按从属面积折减，并考虑第8.3.5条内压。',
      notesEn: 'Corner strip width E/5 where E = min(2H, B).',
      computeSurfaces() {
        return [
          surf('wind', '迎风墙面', 'Windward wall', 1.0, false),
          surf('Sa', '侧面边角区 S_a (宽E/5)', 'Side corner zone S_a', -1.4, false),
          surf('Sb', '侧面中间区 S_b', 'Side middle zone S_b', -1.0, false),
          surf('lee', '背风墙面', 'Leeward wall', -0.6, false)
        ];
      },
      renderIconSvg() {
        return iconWrap('<rect x="17" y="10" width="32" height="20"/><rect x="17" y="10" width="9" height="20" fill="rgba(245,166,91,0.34)" stroke="#F5A65B" stroke-width="1.3"/>', { groundY: null, windY: 20 });
      },
      renderSvg() {
        let body = windArrow(14, 90, 52);
        body += `<rect x="86" y="48" width="148" height="84" fill="rgba(245,166,91,0.10)" stroke="#FAF4EE" stroke-width="2" stroke-linejoin="round"/>`;
        // Highlighted E/5 corner strip Sa
        body += `<rect x="86" y="48" width="38" height="84" fill="rgba(79,209,197,0.18)" stroke="none"/>`;
        body += `<line x1="124" y1="48" x2="124" y2="132" stroke="#F5A65B" stroke-width="1.5" stroke-dasharray="4,3"/>`;
        body += muTag(56, 122, 1.0);
        body += muTag(105, 28, -1.4, 'Sa -1.4');
        body += muTag(180, 28, -1.0, 'Sb -1.0');
        body += muTag(268, 90, -0.6);
        body += dimBadge(160, 160, '边区宽 E/5 · E=min(2H,B)');
        return svgWrap(body);
      }
    },

    // Cladding Table 8.3.3 Item 2: 封闭式矩形平面房屋的双坡屋面
    {
      id: '8.3.3-02',
      itemNo: 2,
      tableRef: '表8.3.3 第2项',
      mode: 'cladding',
      category: 'cladding',
      titleZh: '围护双坡屋面局部体型系数(角区/边区)',
      titleEn: 'Cladding gable roof zones (Table 8.3.3 Item 2)',
      shortTitleZh: '围护双坡',
      shortTitleEn: 'Cladding Gable',
      params: [
        { key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 0, max: 45, step: 1, default: 10 },
        { key: 'hdRatio', labelZh: '高深比 H/D', labelEn: 'Ratio H/D', min: 0.3, max: 1.5, step: 0.1, default: 0.6 }
      ],
      notesZh: '中间值按相同符号项线性插值；同时给出两个值的区域应分别考虑正负风压作用。',
      notesEn: 'Interpolate same-sign values; evaluate both + and - where dual values exist.',
      computeSurfaces(p) {
        const raNegLow = lerpPts(p.alpha, [[5, -1.8], [15, -1.5], [30, -1.5], [45, 0.0]]);
        const raNegHigh = lerpPts(p.alpha, [[5, -2.0], [15, -2.0], [30, -1.5], [45, 0.0]]);
        const tHD = Math.max(0, Math.min(1, (p.hdRatio - 0.5) / 0.5));
        const raNeg = lerp(raNegLow, raNegHigh, tHD);
        const raPos = lerpPts(p.alpha, [[5, 0.0], [15, 0.2], [30, 0.7], [45, 0.7]]);
        const rbNeg = lerpPts(p.alpha, [[5, -1.8], [15, -1.5], [30, -1.5], [45, 0.0]]);
        const rbPos = lerpPts(p.alpha, [[5, 0.0], [15, 0.2], [30, 0.7], [45, 0.7]]);
        const rcNeg = lerpPts(p.alpha, [[5, -1.2], [15, -0.6], [30, -0.3], [45, 0.0]]);
        const rcPos = lerpPts(p.alpha, [[5, 0.0], [15, 0.2], [30, 0.4], [45, 0.6]]);
        const rdNeg = lerpPts(p.alpha, [[5, -0.6], [15, -1.5], [30, -0.5], [45, -0.3]]);
        const reNeg = lerpPts(p.alpha, [[5, -0.6], [15, -0.4], [30, -0.4], [45, -0.2]]);
        return [
          surf('Ra_neg', '屋角区 R_a (负压)', 'Corner zone R_a (-)', raNeg, true),
          surf('Ra_pos', '屋角区 R_a (正压)', 'Corner zone R_a (+)', raPos, true),
          surf('Rb_neg', '屋檐边区 R_b (负压)', 'Edge zone R_b (-)', rbNeg, true),
          surf('Rb_pos', '屋檐边区 R_b (正压)', 'Edge zone R_b (+)', rbPos, true),
          surf('Rc_neg', '坡面中间区 R_c (负压)', 'Field zone R_c (-)', rcNeg, true),
          surf('Rc_pos', '坡面中间区 R_c (正压)', 'Field zone R_c (+)', rcPos, true),
          surf('Rd_neg', '屋脊区 R_d (负压)', 'Ridge zone R_d (-)', rdNeg, true),
          surf('Re_neg', '背风坡区 R_e (负压)', 'Leeward zone R_e (-)', reNeg, true)
        ];
      },
      renderIconSvg() {
        return iconWrap('<rect x="16" y="9" width="34" height="22"/><path d="M23,9 L23,31 M16,15 L23,15 M16,25 L23,25 M33,9 L33,31" fill="none" stroke="#F5A65B" stroke-width="1.3"/>', { groundY: null, windY: 20 });
      },
      renderSvg(p, s) {
        const alpha = clamp(numOr(p && p.alpha, 10), 0, 45);
        const hdRatio = clamp(numOr(p && p.hdRatio, 0.6), 0.3, 1.5);
        let body = windArrow(10, 90, 46);
        // Main roof plan (x=60..226, y=44..136)
        body += `<rect x="60" y="44" width="166" height="92" fill="rgba(245,166,91,0.08)" stroke="#FAF4EE" stroke-width="2" stroke-linejoin="round"/>`;
        // Tinted corner Ra & ridge Rd zones
        body += `<rect x="60" y="44" width="28" height="22" fill="rgba(79,209,197,0.26)" stroke="none"/>`;
        body += `<rect x="60" y="114" width="28" height="22" fill="rgba(79,209,197,0.26)" stroke="none"/>`;
        body += `<rect x="60" y="66" width="28" height="48" fill="rgba(79,209,197,0.14)" stroke="none"/>`;
        body += `<rect x="142" y="44" width="22" height="92" fill="rgba(245,166,91,0.14)" stroke="none"/>`;
        // Zone grid lines
        body += `<path d="M88,44 L88,136 M60,66 L88,66 M60,114 L88,114" fill="none" stroke="#F5A65B" stroke-width="1.2"/>`;
        body += `<path d="M142,44 L142,136 M164,44 L164,136" fill="none" stroke="#B8A3B8" stroke-width="1.1" stroke-dasharray="3,2"/>`;
        // Mini live-morphing side elevation on right (x=244..304)
        const miniBase = 128;
        const miniWallH = lerp(18, 44, (hdRatio - 0.3) / 1.2);
        const miniEave = miniBase - miniWallH;
        const miniRise = slopeRise(26, alpha, 2, 22);
        body += `<line x1="240" y1="${miniBase}" x2="306" y2="${miniBase}" stroke="rgba(184,163,184,0.45)" stroke-width="1.2"/>`;
        body += `<path d="M248,${miniBase} L248,${f1(miniEave)} L274,${f1(miniEave - miniRise)} L300,${f1(miniEave)} L300,${miniBase} Z" fill="rgba(245,166,91,0.14)" stroke="#FAF4EE" stroke-width="1.6" stroke-linejoin="round"/>`;
        body += dimBadge(274, 154, `α=${Math.round(alpha)}° H/D=${hdRatio.toFixed(1)}`);
        // Spaced high-contrast zone pills
        body += muTag(86, 24, s[0].mu, `Ra ${s[0].mu.toFixed(1)}`);
        body += muTag(76, 90, s[2].mu, `Rb ${s[2].mu.toFixed(1)}`);
        body += muTag(115, 154, s[4].mu, `Rc ${s[4].mu.toFixed(1)}`);
        body += muTag(154, 24, s[6].mu, `Rd ${s[6].mu.toFixed(1)}`);
        body += muTag(196, 90, s[7].mu, `Re ${s[7].mu.toFixed(1)}`);
        return svgWrap(body);
      }
    },

    // Cladding Table 8.3.3 Item 3: 封闭式矩形平面房屋的单坡屋面
    {
      id: '8.3.3-03',
      itemNo: 3,
      tableRef: '表8.3.3 第3项',
      mode: 'cladding',
      category: 'cladding',
      titleZh: '围护单坡屋面局部体型系数(高边迎风)',
      titleEn: 'Cladding monopitch roof zones (Table 8.3.3 Item 3)',
      shortTitleZh: '围护单坡',
      shortTitleEn: 'Cladding Mono',
      params: [{ key: 'alpha', labelZh: '屋面坡角 α (°)', labelEn: 'Roof slope α (°)', min: 0, max: 45, step: 1, default: 15 }],
      notesZh: '高边迎风；低边迎风坡面可参考表8.3.3第2项取值。',
      notesEn: 'High eave windward; low eave windward references Item 2.',
      computeSurfaces(p) {
        const ra = lerpPts(p.alpha, [[5, -2.0], [15, -2.5], [30, -2.3], [45, -1.2]]);
        const rb = lerpPts(p.alpha, [[5, -2.0], [15, -2.0], [30, -1.5], [45, -0.5]]);
        const rc = lerpPts(p.alpha, [[5, -1.2], [15, -1.2], [30, -0.8], [45, -0.5]]);
        return [
          surf('Ra', '屋角区 R_a', 'Corner zone R_a', ra, true),
          surf('Rb', '高檐边区 R_b', 'Edge zone R_b', rb, true),
          surf('Rc', '屋面中间区 R_c', 'Field zone R_c', rc, true)
        ];
      },
      renderIconSvg() {
        return iconWrap('<rect x="16" y="9" width="34" height="22"/><path d="M24,9 L24,31 M16,15 L24,15 M16,25 L24,25" fill="none" stroke="#F5A65B" stroke-width="1.3"/><line x1="16" y1="9" x2="16" y2="31" stroke="#F5A65B" stroke-width="2.2"/>', { groundY: null, windY: 20 });
      },
      renderSvg(p, s) {
        const alpha = clamp(numOr(p && p.alpha, 15), 0, 45);
        let body = windArrow(10, 90, 48);
        // Main roof plan (x=64..220, y=44..136)
        body += `<rect x="64" y="44" width="156" height="92" fill="rgba(245,166,91,0.08)" stroke="#FAF4EE" stroke-width="2" stroke-linejoin="round"/>`;
        body += `<rect x="64" y="44" width="32" height="24" fill="rgba(79,209,197,0.26)" stroke="none"/>`;
        body += `<rect x="64" y="112" width="32" height="24" fill="rgba(79,209,197,0.26)" stroke="none"/>`;
        body += `<rect x="64" y="68" width="32" height="44" fill="rgba(79,209,197,0.14)" stroke="none"/>`;
        body += `<line x1="64" y1="44" x2="64" y2="136" stroke="#F5A65B" stroke-width="2.8"/>`;
        body += `<path d="M96,44 L96,136 M64,68 L96,68 M64,112 L96,112" fill="none" stroke="#F5A65B" stroke-width="1.2"/>`;
        // Mini side elevation showing high-eave windward
        const miniBase = 128;
        const lowEave = 102;
        const rise = slopeRise(52, alpha, 3, 34);
        body += `<line x1="238" y1="${miniBase}" x2="306" y2="${miniBase}" stroke="rgba(184,163,184,0.45)" stroke-width="1.2"/>`;
        body += `<path d="M246,${miniBase} L246,${f1(lowEave - rise)} L298,${lowEave} L298,${miniBase} Z" fill="rgba(245,166,91,0.14)" stroke="#FAF4EE" stroke-width="1.6" stroke-linejoin="round"/>`;
        body += dimBadge(272, 154, `高边迎风 α=${Math.round(alpha)}°`);
        body += muTag(92, 24, s[0].mu, `Ra ${s[0].mu.toFixed(1)}`);
        body += muTag(80, 90, s[1].mu, `Rb ${s[1].mu.toFixed(1)}`);
        body += muTag(160, 90, s[2].mu, `Rc ${s[2].mu.toFixed(1)}`);
        return svgWrap(body);
      }
    },

    // Clause 8.3.3(2): 檐口、雨篷、遮阳板、边棱处的装饰条等突出构件
    {
      id: '8.3.3-protrude',
      itemNo: 4,
      tableRef: '第8.3.3条第2款',
      mode: 'cladding',
      category: 'cladding',
      titleZh: '檐口/雨篷/遮阳板/边棱装饰条等突出构件',
      titleEn: 'Protruding eaves, louvers, canopies, fins',
      shortTitleZh: '突出构件',
      shortTitleEn: 'Protruding Fin',
      params: [],
      notesZh: '第8.3.3条第2款：突出构件局部体型系数 μ_sl 取 -2.0。',
      notesEn: 'Clause 8.3.3(2): protruding elements take μ_sl = -2.0.',
      computeSurfaces() {
        return [surf('protrude', '突出构件局部负压', 'Protruding element suction', -2.0, true)];
      },
      renderIconSvg() {
        return iconWrap('<path d="M36,7 L36,34 L46,34 L46,7"/><rect x="18" y="17" width="18" height="5" fill="rgba(245,166,91,0.34)" stroke="#F5A65B" stroke-width="1.7"/>', { groundY: null, windY: 20 });
      },
      renderSvg() {
        let body = windArrow(18, 90, 74);
        // Facade wall section on right
        body += `<rect x="184" y="26" width="38" height="124" fill="rgba(184,163,184,0.14)" stroke="#FAF4EE" stroke-width="2" stroke-linejoin="round"/>`;
        // Diagonal facade hatch lines
        for (let hy = 38; hy < 144; hy += 18) {
          body += `<line x1="188" y1="${hy}" x2="218" y2="${hy - 10}" stroke="rgba(246,185,133,0.18)" stroke-width="1"/>`;
        }
        // Highlighted protruding fin/eave/canopy
        body += `<rect x="94" y="82" width="90" height="16" rx="2" fill="rgba(79,209,197,0.22)" stroke="#F5A65B" stroke-width="2.2"/>`;
        // Suction lift arrows above & below protruding slab
        body += `<path d="M138,76 L138,58 M133,64 L138,57 L143,64" fill="none" stroke="#4FD1C5" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
        body += `<path d="M138,104 L138,122 M133,116 L138,123 L143,116" fill="none" stroke="#4FD1C5" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
        body += muTag(138, 36, -2.0, 'μ_sl -2.00');
        body += dimBadge(160, 165, '檐口 / 雨篷 / 遮阳板 / 装饰条');
        return svgWrap(body);
      }
    }
  ];

  function getShapeById(id) {
    return SHAPE_CATALOG.find(item => item.id === id);
  }

  const API = {
    SHAPE_CATALOG,
    getShapeById,
    item2WindwardMu,
    item4WindwardMu,
    fmtMu
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  } else {
    root.GBWind = root.GBWind || {};
    root.GBWind.CATALOG = API;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);

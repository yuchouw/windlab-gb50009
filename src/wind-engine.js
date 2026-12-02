/**
 * GB 50009-2012 Wind Load Calculation Engine
 * Pure deterministic engineering routines shared between browser & Node test suite.
 */
(function (root) {
  'use strict';

  const DATA = (typeof module !== 'undefined' && module.exports)
    ? require('./code-data.js')
    : root.GBWind.DATA;

  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpTableDetail(x, xs, ys) {
    const last = xs.length - 1;
    if (x <= xs[0]) {
      return {
        value: ys[0],
        x,
        mode: x < xs[0] ? 'clamped_low' : 'exact',
        x0: xs[0],
        y0: ys[0],
        x1: xs[0],
        y1: ys[0],
        t: 0
      };
    }
    if (x >= xs[last]) {
      return {
        value: ys[last],
        x,
        mode: x > xs[last] ? 'clamped_high' : 'exact',
        x0: xs[last],
        y0: ys[last],
        x1: xs[last],
        y1: ys[last],
        t: 0
      };
    }
    for (let i = 0; i < last; i++) {
      if (Math.abs(x - xs[i]) < 1e-9) {
        return { value: ys[i], x, mode: 'exact', x0: xs[i], y0: ys[i], x1: xs[i], y1: ys[i], t: 0 };
      }
      if (Math.abs(x - xs[i + 1]) < 1e-9) {
        return { value: ys[i + 1], x, mode: 'exact', x0: xs[i + 1], y0: ys[i + 1], x1: xs[i + 1], y1: ys[i + 1], t: 0 };
      }
      if (x > xs[i] && x < xs[i + 1]) {
        const span = xs[i + 1] - xs[i];
        const t = span === 0 ? 0 : (x - xs[i]) / span;
        return {
          value: ys[i] + (ys[i + 1] - ys[i]) * t,
          x,
          mode: 'interp',
          x0: xs[i],
          y0: ys[i],
          x1: xs[i + 1],
          y1: ys[i + 1],
          t
        };
      }
    }
    return { value: ys[last], x, mode: 'exact', x0: xs[last], y0: ys[last], x1: xs[last], y1: ys[last], t: 0 };
  }

  function lerpTable(x, xs, ys) {
    return lerpTableDetail(x, xs, ys).value;
  }

  /**
   * Clause 8.1.2 & Appendix E Eq. (E.3.4)
   * x_R = x_10 + (x_100 - x_10) * (ln R / ln 10 - 1)
   */
  function calcBasicWindPressure(opts) {
    const returnPeriod = Number(opts.returnPeriod || 50);
    const enforceMin030 = opts.enforceMin030 !== false;
    let rawW0 = Number(opts.manualW0);
    let source = 'manual';

    if (opts.useCity && opts.city) {
      const c = opts.city;
      if (returnPeriod === 10 && c.r10 != null) {
        rawW0 = c.r10;
        source = 'table_e5_10';
      } else if (returnPeriod === 50 && c.r50 != null) {
        rawW0 = c.r50;
        source = 'table_e5_50';
      } else if (returnPeriod === 100 && c.r100 != null) {
        rawW0 = c.r100;
        source = 'table_e5_100';
      } else if (c.r10 != null && c.r100 != null) {
        rawW0 = c.r10 + (c.r100 - c.r10) * (Math.log(Math.max(returnPeriod, 2)) / Math.LN10 - 1);
        source = 'eq_e34';
      } else {
        rawW0 = c.r50 || 0.30;
        source = 'table_e5_fallback';
      }
    }

    if (!Number.isFinite(rawW0) || rawW0 <= 0) rawW0 = 0.30;
    const below030 = returnPeriod >= 50 && rawW0 < 0.30;
    const w0 = (below030 && enforceMin030) ? 0.30 : rawW0;
    const city = (opts.useCity && opts.city) ? opts.city : null;
    return {
      rawW0,
      w0,
      returnPeriod,
      below030,
      enforceMin030,
      source,
      cityNameZh: city ? `${city.province}·${city.city}` : null,
      cityNameEn: city ? (city.en || city.city) : null,
      r10: city ? city.r10 : null,
      r50: city ? city.r50 : null,
      r100: city ? city.r100 : null
    };
  }

  /**
   * Table 8.2.1 Exposure factor μ_z (flat terrain)
   */
  function calcMuZDetail(z, roughness) {
    const cls = DATA.TABLE_8_2_1[roughness] ? roughness : 'B';
    const zVal = Math.max(0, Number(z) || 0);
    return { ...lerpTableDetail(zVal, DATA.HEIGHT_GRID, DATA.TABLE_8_2_1[cls]), z: zVal, roughness: cls };
  }

  function calcMuZ(z, roughness) {
    return calcMuZDetail(z, roughness).value;
  }

  /**
   * Table 8.6.1 Gust factor β_gz (cladding/envelope)
   */
  function calcBetaGzDetail(z, roughness) {
    const cls = DATA.TABLE_8_6_1[roughness] ? roughness : 'B';
    const zVal = Math.max(0, Number(z) || 0);
    return { ...lerpTableDetail(zVal, DATA.HEIGHT_GRID, DATA.TABLE_8_6_1[cls]), z: zVal, roughness: cls };
  }

  function calcBetaGz(z, roughness) {
    return calcBetaGzDetail(z, roughness).value;
  }

  /**
   * Clauses 8.2.2 & 8.2.3 Topographic correction factor η
   * topo.type: 'flat' | 'peak' | 'slope' | 'basin' | 'gorge' | 'offshore'
   * topo.pos: normalized coordinate in [-1, 1] where -1 = A (windward foot), 0 = B (crest), +1 = C (leeward foot or 4d plateau end)
   */
  function calcTopoEta(topo, z) {
    const type = (topo && topo.type) || 'flat';
    const zVal = Math.max(0, Number(z) || 0);

    if (type === 'flat') {
      return {
        type,
        eta: 1.0,
        etaB: 1.0,
        kappa: 0,
        tanAlphaRaw: 0,
        tanAlphaEff: 0,
        tanAlphaCapped: false,
        zEff: zVal,
        zCapped: false,
        pos: 0,
        zone: 'flat',
        d1: 0,
        d2: 0,
        offsetFromB: 0,
        groundElev: 0,
        clause: '8.2.1',
        formulaText: '平坦或稍有起伏地形: η = 1.000'
      };
    }

    if (type === 'peak' || type === 'slope') {
      const kappa = type === 'peak' ? 2.2 : 1.4;
      const H = Math.max(5, Number(topo.H) || 80);
      const tanAlphaRaw = Math.max(0.02, Number(topo.tanAlpha) || 0.25);
      const tanAlphaCapped = tanAlphaRaw > 0.30;
      const tanAlphaEff = Math.min(tanAlphaRaw, 0.30);
      const zCapped = zVal > 2.5 * H;
      const zEff = Math.min(zVal, 2.5 * H);
      const term = 1 + kappa * tanAlphaEff * (1 - zEff / (2.5 * H));
      const etaB = term * term;

      const pos = clamp(Number(topo.pos != null ? topo.pos : 0), -1.25, 1.25);
      const d1 = H / tanAlphaRaw;
      const leeTan = Math.max(0.05, Number(topo.leeTanAlpha || tanAlphaRaw));
      const d2 = type === 'peak' ? (H / leeTan) : (4 * d1);

      let eta = 1.0;
      let zone = 'plain';
      let offsetFromB = 0;
      let groundElev = 0;

      if (pos < -1) {
        eta = 1.0;
        zone = 'upwind_plain';
        offsetFromB = pos * d1;
        groundElev = 0;
      } else if (pos <= 0) {
        eta = 1.0 + (etaB - 1.0) * (1.0 + pos);
        zone = pos === 0 ? 'crest_B' : (pos === -1 ? 'foot_A' : 'slope_AB');
        offsetFromB = pos * d1;
        groundElev = H * (1.0 + pos);
      } else if (pos <= 1) {
        eta = etaB - (etaB - 1.0) * pos;
        zone = pos === 1 ? 'end_C' : (type === 'peak' ? 'lee_BC' : 'plateau_BC');
        offsetFromB = pos * d2;
        groundElev = type === 'peak' ? H * (1.0 - pos) : H;
      } else {
        eta = 1.0;
        zone = type === 'peak' ? 'downwind_plain' : 'plateau_beyond_C';
        offsetFromB = pos * d2;
        groundElev = type === 'peak' ? 0 : H;
      }

      const formulaText =
        `η_B = [1 + ${kappa.toFixed(1)}×${tanAlphaEff.toFixed(2)}×(1 - ${zEff.toFixed(1)}/(2.5×${H.toFixed(0)}))]² = ${etaB.toFixed(3)}` +
        (pos < 0 && pos >= -1 ? `; AB线性插值(pos=${pos.toFixed(2)}) -> η = ${eta.toFixed(3)}` :
          pos > 0 && pos <= 1 ? `; BC线性插值(pos=${pos.toFixed(2)}) -> η = ${eta.toFixed(3)}` :
            pos === 0 ? `; 位于顶部B处 -> η = ${eta.toFixed(3)}` : `; 超出AB/BC影响区 -> η = 1.000`);

      return {
        type,
        eta,
        etaB,
        kappa,
        tanAlphaRaw,
        tanAlphaEff,
        tanAlphaCapped,
        H,
        zEff,
        zCapped,
        pos,
        zone,
        d1,
        d2,
        offsetFromB,
        groundElev,
        clause: '8.2.2-1',
        formulaText
      };
    }

    if (type === 'basin') {
      const eta = clamp(Number(topo.basinEta != null ? topo.basinEta : 0.80), 0.75, 0.85);
      return {
        type,
        eta,
        etaB: eta,
        kappa: 0,
        tanAlphaRaw: 0,
        tanAlphaEff: 0,
        tanAlphaCapped: false,
        zEff: zVal,
        zCapped: false,
        pos: 0,
        zone: 'basin_floor',
        d1: 0,
        d2: 0,
        offsetFromB: 0,
        groundElev: 0,
        clause: '8.2.2-2',
        formulaText: `山间盆地/谷地等闭塞地形 (0.75~0.85): η = ${eta.toFixed(3)}`
      };
    }

    if (type === 'gorge') {
      const eta = clamp(Number(topo.gorgeEta != null ? topo.gorgeEta : 1.35), 1.20, 1.50);
      return {
        type,
        eta,
        etaB: eta,
        kappa: 0,
        tanAlphaRaw: 0,
        tanAlphaEff: 0,
        tanAlphaCapped: false,
        zEff: zVal,
        zCapped: false,
        pos: 0,
        zone: 'gorge_throat',
        d1: 0,
        d2: 0,
        offsetFromB: 0,
        groundElev: 0,
        clause: '8.2.2-3',
        formulaText: `与风向一致的谷口/山口 (1.20~1.50): η = ${eta.toFixed(3)}`
      };
    }

    if (type === 'offshore') {
      const distKm = clamp(Number(topo.seaDistKm != null ? topo.seaDistKm : 50), 0, 150);
      let eta = 1.0;
      if (distKm < 40) {
        eta = 1.0;
      } else if (distKm <= 60) {
        eta = lerp(1.0, 1.1, (distKm - 40) / 20);
      } else if (distKm <= 100) {
        eta = lerp(1.1, 1.2, (distKm - 60) / 40);
      } else {
        eta = 1.2;
      }
      return {
        type,
        eta,
        etaB: eta,
        kappa: 0,
        tanAlphaRaw: 0,
        tanAlphaEff: 0,
        tanAlphaCapped: false,
        zEff: zVal,
        zCapped: false,
        pos: 0,
        zone: 'offshore_island',
        distKm,
        d1: 0,
        d2: 0,
        offsetFromB: 0,
        groundElev: 0,
        clause: '8.2.3',
        formulaText: `远海海面及海岛 (表8.2.3, L=${distKm.toFixed(0)} km, 按A类粗糙度): η = ${eta.toFixed(3)}`
      };
    }

    return calcTopoEta({ type: 'flat' }, zVal);
  }

  /**
   * Appendix F Empirical fundamental natural period T_1 (s)
   */
  function estimatePeriodT1(opts) {
    const structType = opts.structType || 'highrise';
    const H = Math.max(1, Number(opts.H_bldg) || 60);
    const B = Math.max(1, Number(opts.B) || 24);
    const mat = opts.material || 'rc_frame';
    const stories = Math.max(1, Number(opts.stories) || Math.round(H / 3.6));

    if (structType === 'tall') {
      if (mat === 'steel') return 0.013 * H;
      if (mat === 'rc_chimney') {
        const dMid = Math.max(1, Number(opts.dMid) || B * 0.6);
        if (H <= 150) return 0.41 + 0.001 * (H * H) / dMid;
        return 0.53 + 0.0008 * (H * H) / dMid;
      }
      return 0.009 * H;
    }

    if (mat === 'steel') return 0.12 * stories;
    if (mat === 'rc_shearwall') return 0.03 + 0.03 * H / Math.cbrt(B);
    return 0.25 + 0.00053 * (H * H) / Math.cbrt(B);
  }

  /**
   * Section 8.4 Along-wind dynamic response factor β_z
   * Eqs. (8.4.3), (8.4.4-1), (8.4.4-2), (8.4.5), (8.4.6-1), (8.4.6-2)
   */
  function calcBetaZ(site, z, w0) {
    const H = Math.max(1, Number(site.H_bldg) || 20);
    const B = Math.max(0.5, Number(site.B) || 20);
    const T1 = Math.max(0.05, Number(site.T1) || 0.2);
    const structType = site.structType === 'tall' ? 'tall' : 'highrise';
    const roughness = site.roughness || 'B';
    const meta = DATA.ROUGHNESS_META[roughness] || DATA.ROUGHNESS_META.B;
    const zeta1 = clamp(Number(site.zeta1 != null ? site.zeta1 : 0.05), 0.005, 0.20);
    const taperRatio = clamp(Number(site.taperRatio != null ? site.taperRatio : 1.0), 0.1, 1.0);

    const aspectTrigger = H > 30 && (H / B) > 1.5;
    const tallTrigger = structType === 'tall' && T1 > 0.25;
    const applied = Boolean(site.forceDynamic || aspectTrigger || tallTrigger);

    if (!applied) {
      return {
        applied: false,
        reason: '未触发8.4.1条(H<=30m或H/B<=1.5且非T1>0.25s高耸结构)',
        H,
        B,
        T1,
        zeta1,
        structType,
        roughness,
        betaZ: 1.0,
        g: 2.5,
        I10: meta.I10,
        Bz: 0,
        R: 0,
        x1: 0,
        rhoZ: 1,
        rhoX: 1,
        phi1: 1
      };
    }

    const zClamped = clamp(Number(z) || 0, 0, H);
    const g = 2.5;
    const f1 = 1 / T1;
    const w0Eff = Math.max(0.1, Number(w0) || 0.45);
    const x1Raw = (30 * f1) / Math.sqrt(meta.kw * w0Eff);
    const x1 = Math.max(x1Raw, 0.5);
    const x1Below5 = x1Raw <= 5;
    const R = Math.sqrt((Math.PI / (6 * zeta1)) * (x1 * x1) / Math.pow(1 + x1 * x1, 4 / 3));

    const Hcap = Math.min(H, meta.Hmax);
    const rhoZ = (10 * Math.sqrt(Hcap + 60 * Math.exp(-Hcap / 60) - 60)) / Hcap;

    let rhoX = 1.0;
    let Bcap = B;
    if (!(structType === 'tall' && B < 5)) {
      Bcap = Math.min(B, 2 * H);
      rhoX = (10 * Math.sqrt(Bcap + 50 * Math.exp(-Bcap / 50) - 50)) / Bcap;
    }

    const phiGrid = structType === 'tall' ? DATA.APPENDIX_G_PHI1.tall : DATA.APPENDIX_G_PHI1.highrise;
    const phi1 = lerpTable(zClamped / H, DATA.PHI1_Z_GRID, phiGrid);
    const muZFlat = calcMuZ(zClamped, roughness);
    const coeffs = structType === 'tall' ? meta.tall : meta.highrise;

    let Bz = coeffs.k * Math.pow(Hcap, coeffs.a1) * rhoX * rhoZ * (phi1 / muZFlat);
    let thetaB = 1.0;
    let thetaV = 1.0;
    if (structType === 'tall' && taperRatio < 0.999) {
      thetaB = lerp(1.0, taperRatio, zClamped / H);
      thetaV = lerpTable(taperRatio, DATA.TAPER_RATIO_GRID, DATA.TABLE_8_4_5_2);
      Bz = Bz * thetaB * thetaV;
    }

    const betaZRaw = 1 + 2 * g * meta.I10 * Bz * Math.sqrt(1 + R * R);
    const betaZ = Math.max(1.0, betaZRaw);

    return {
      applied: true,
      aspectTrigger,
      tallTrigger,
      H,
      B,
      Bcap,
      T1,
      zeta1,
      taperRatio,
      structType,
      roughness,
      zClamped,
      k: coeffs.k,
      a1: coeffs.a1,
      betaZ,
      betaZRaw,
      g,
      I10: meta.I10,
      f1,
      kw: meta.kw,
      w0Eff,
      x1,
      x1Raw,
      x1Below5,
      R,
      Hcap,
      rhoZ,
      rhoX,
      phi1,
      muZFlat,
      thetaB,
      thetaV,
      Bz
    };
  }

  /**
   * Clauses 8.3.4 & 8.3.5 Cladding local shape factor reduction & internal pressure
   */
  function calcCladdingMuSl(baseMuSl, isRoof, areaA, internalMode, openingRatio) {
    const mu1 = Number(baseMuSl) || 0;
    const A = clamp(Number(areaA) || 1, 0.1, 200);
    let k25 = 1.0;
    if (isRoof) {
      k25 = Math.abs(mu1) > 1.0 ? 0.6 : 1.0;
    } else {
      k25 = 0.8;
    }
    const mu25 = mu1 * k25;

    let muReduced = mu1;
    let areaFactor = 1.0;
    let areaMode = '<=1';
    if (A <= 1.0) {
      muReduced = mu1;
      areaFactor = 1.0;
      areaMode = '<=1';
    } else if (A >= 25.0) {
      muReduced = mu25;
      areaFactor = k25;
      areaMode = '>=25';
    } else {
      muReduced = mu1 + (mu25 - mu1) * (Math.log10(A) / 1.4);
      areaFactor = mu1 === 0 ? 1.0 : muReduced / mu1;
      areaMode = 'interp';
    }

    let muInternal = 0;
    let internalScale = 0;
    const r = Number(openingRatio) || 0.15;
    if (internalMode === 'enclosed') {
      // Clause 8.3.5(1): enclosed building takes -0.2 or +0.2 adverse to external wind pressure
      muInternal = muReduced >= 0 ? -0.2 : 0.2;
    } else if (internalMode === 'dominant') {
      // Clause 8.3.5(2): single wall dominant opening ratio
      internalScale = r <= 0.02 ? 0.2 : r <= 0.10 ? 0.4 : r <= 0.30 ? 0.6 : 0.8;
      // Conservative internal pressure opposing external or amplifying suction using windward dominant +1.0 / leeward -0.6
      muInternal = muReduced >= 0 ? (-internalScale * 0.6) : (internalScale * 1.0);
    }

    // Net pressure across cladding = external - internal (positive = inward, negative = outward suction)
    const muNet = muReduced - muInternal;

    return {
      mu1,
      mu25,
      k25,
      isRoof: Boolean(isRoof),
      areaA: A,
      areaMode,
      areaFactor,
      muReduced,
      internalMode: internalMode || 'none',
      openingRatio: r,
      internalScale,
      muInternal,
      muNet
    };
  }

  /**
   * Appendix E Eq. (E.2.4-3) Air density (t/m^3) & Eq. (E.2.4-1) wind speed (m/s)
   */
  function calcWindSpeed(wEff, altitudeM) {
    const alt = Math.max(0, Number(altitudeM) || 0);
    const rhoT = 0.00125 * Math.exp(-0.0001 * alt); // t/m^3
    const speed = Math.sqrt(Math.max(0, (2 * Math.max(0, wEff)) / rhoT));
    return { rhoT, rhoKg: rhoT * 1000, speed };
  }

  /**
   * Compute full vertical wind profile from z=0 to H_bldg
   */
  function calcProfileSeries(site) {
    const H = Math.max(5, Number(site.H_bldg) || 40);
    const roughness = site.topo.type === 'offshore' ? 'A' : (site.roughness || 'B');
    const pressureInfo = calcBasicWindPressure(site);
    const w0 = pressureInfo.w0;

    const zSet = new Set([0, 5, 10, 15, 20, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 350, 400, 450, 500, 550]);
    const step = H <= 30 ? 3 : H <= 100 ? 10 : H <= 250 ? 25 : 50;
    for (let z = 0; z <= H; z += step) zSet.add(Math.round(z * 10) / 10);
    zSet.add(H);
    if (site.z >= 0 && site.z <= H) zSet.add(site.z);

    const zs = Array.from(zSet).filter(z => z >= 0 && z <= H).sort((a, b) => a - b);
    return zs.map(z => {
      const muZFlat = calcMuZ(z, roughness);
      const topoRes = calcTopoEta(site.topo, z);
      const muZEff = muZFlat * topoRes.eta;
      const betaRes = calcBetaZ({ ...site, roughness }, z, w0);
      const betaGz = calcBetaGz(z, roughness);
      const qBase = muZEff * w0;
      const qMain = betaRes.betaZ * qBase;
      const qClad = betaGz * qBase;
      const speedInfo = calcWindSpeed(qBase, (site.altitude || 0) + (topoRes.groundElev || 0) + z);
      return {
        z,
        muZFlat,
        eta: topoRes.eta,
        muZEff,
        betaZ: betaRes.betaZ,
        betaGz,
        qBase,
        qMain,
        qClad,
        windSpeed: speedInfo.speed
      };
    });
  }

  /**
   * Evaluate one surface load row
   */
  function evaluateSurface(site, item, surface) {
    const zEval = Math.max(0, Number(site.z != null ? site.z : site.H_bldg) || 10);
    const roughness = site.topo.type === 'offshore' ? 'A' : (site.roughness || 'B');
    const pressureInfo = calcBasicWindPressure(site);
    const w0 = pressureInfo.w0;
    const muZDetail = calcMuZDetail(zEval, roughness);
    const muZFlat = muZDetail.value;
    const topoRes = calcTopoEta(site.topo, zEval);
    const muZEff = muZFlat * topoRes.eta;

    const isCladding = item.mode === 'cladding' || site.calcTrack === 'cladding';
    const gammaW = Number(site.gammaW || 1.4);

    if (isCladding) {
      const betaGzDetail = calcBetaGzDetail(zEval, roughness);
      const betaGz = betaGzDetail.value;
      const claddingAmplified = item.mode !== 'cladding';
      const muBase = claddingAmplified ? surface.mu * 1.25 : surface.mu; // Clause 8.3.3(3)
      const clad = calcCladdingMuSl(
        muBase,
        Boolean(surface.isRoof),
        site.claddingAreaA || 1,
        site.internalMode || 'enclosed',
        site.openingRatio || 0.15
      );
      const wk = betaGz * clad.muNet * muZEff * w0;
      const wd = gammaW * wk;
      return {
        track: 'cladding',
        zEval,
        roughness,
        w0,
        pressureInfo,
        gammaW,
        muZFlat,
        muZDetail,
        eta: topoRes.eta,
        topoDetail: topoRes,
        muZEff,
        dynamicFactor: betaGz,
        dynamicSymbol: 'β_gz',
        betaGzDetail,
        muRaw: surface.mu,
        muBase,
        claddingAmplified,
        muEffective: clad.muNet,
        muSymbol: 'μ_sl',
        cladDetail: clad,
        wk,
        wd,
        wkComb: 0.6 * wk,
        wkFreq: 0.4 * wk
      };
    }

    const betaRes = calcBetaZ({ ...site, roughness }, zEval, w0);
    const wk = betaRes.betaZ * surface.mu * muZEff * w0;
    const wd = gammaW * wk;
    return {
      track: 'main',
      zEval,
      roughness,
      w0,
      pressureInfo,
      gammaW,
      muZFlat,
      muZDetail,
      eta: topoRes.eta,
      topoDetail: topoRes,
      muZEff,
      dynamicFactor: betaRes.betaZ,
      dynamicSymbol: 'β_z',
      betaDetail: betaRes,
      muRaw: surface.mu,
      muBase: surface.mu,
      claddingAmplified: false,
      muEffective: surface.mu,
      muSymbol: 'μ_s',
      cladDetail: null,
      wk,
      wd,
      wkComb: 0.6 * wk,
      wkFreq: 0.4 * wk
    };
  }

  /**
   * Build transparent step-by-step calculation procedure for every column in the load schedule.
   */
  function buildCalculationSteps(site, item, surface, ev, lang) {
    const isEn = lang === 'en';
    const evalRes = ev || evaluateSurface(site, item, surface);
    const f = (v, d = 3) => (Number.isFinite(Number(v)) ? Number(v).toFixed(d) : '0');
    const fs = (v, d = 2) => {
      const n = Number(v);
      if (!Number.isFinite(n) || Math.abs(n) < 1e-9) return (0).toFixed(d);
      return `${n > 0 ? '+' : ''}${n.toFixed(d)}`;
    };

    const steps = [];

    // 1. Basic Wind Pressure w0
    const p = evalRes.pressureInfo || calcBasicWindPressure(site);
    const w0Lines = [];
    if (p.source === 'manual') {
      w0Lines.push(isEn
        ? `Manual input: w₀ = ${f(p.rawW0, 2)} kN/m² (R = ${p.returnPeriod} yr)`
        : `自定义输入: w₀ = ${f(p.rawW0, 2)} kN/m²（重现期 R = ${p.returnPeriod} 年）`);
    } else if (p.source === 'eq_e34') {
      const cityLbl = isEn ? (p.cityNameEn || p.cityNameZh || '') : (p.cityNameZh || '');
      const logTerm = Math.log(Math.max(p.returnPeriod, 2)) / Math.LN10 - 1;
      w0Lines.push(isEn
        ? `Table E.5 (${cityLbl}): w₁₀ = ${f(p.r10, 2)}, w₁₀₀ = ${f(p.r100, 2)} kN/m²`
        : `表E.5 (${cityLbl}): w₁₀ = ${f(p.r10, 2)}, w₁₀₀ = ${f(p.r100, 2)} kN/m²`);
      w0Lines.push(
        `Eq. (E.3.4): w₀ = ${f(p.r10, 2)} + (${f(p.r100, 2)} − ${f(p.r10, 2)}) × (ln ${p.returnPeriod}/ln 10 − 1) = ${f(p.r10, 2)} + ${f(p.r100 - p.r10, 2)} × ${f(logTerm, 3)} = ${f(p.rawW0, 3)} kN/m²`
      );
    } else {
      const cityLbl = isEn ? (p.cityNameEn || p.cityNameZh || '') : (p.cityNameZh || '');
      w0Lines.push(isEn
        ? `Table E.5 (${cityLbl}, R = ${p.returnPeriod} yr): w₀ = ${f(p.rawW0, 2)} kN/m²`
        : `查表E.5 (${cityLbl}, R = ${p.returnPeriod} 年): w₀ = ${f(p.rawW0, 2)} kN/m²`);
    }
    if (p.below030 && p.enforceMin030) {
      w0Lines.push(isEn
        ? `Clause 8.1.2 floor (R ≥ 50 yr): max(${f(p.rawW0, 2)}, 0.30) = 0.30 kN/m²`
        : `按第8.1.2条控制 (R ≥ 50年不小于0.30): w₀ = 0.30 kN/m²`);
    }
    steps.push({
      id: 'w0',
      title: isEn ? 'Basic Wind Pressure' : '基本风压',
      clause: p.source === 'eq_e34' ? (isEn ? 'Cl. 8.1.2 / Eq. E.3.4' : '第8.1.2条 / 式E.3.4') : (isEn ? 'Cl. 8.1.2 / Tbl. E.5' : '第8.1.2条 / 表E.5'),
      resultLabel: 'w₀',
      resultValue: `${f(evalRes.w0, 2)} kN/m²`,
      lines: w0Lines
    });

    // 2. Shape Factor μ_s / μ_sl
    const muLines = [];
    const surfNote = surface && surface.note ? ` (${surface.note})` : '';
    const refText = (item && item.tableRef) ? item.tableRef : (isEn ? 'Custom' : '自定义');
    muLines.push(isEn
      ? `Diagram / catalog raw (${refText}): μ_raw = ${fs(evalRes.muRaw, 3)}${surfNote}`
      : `图示/规范查表初值 (${refText}): μ_raw = ${fs(evalRes.muRaw, 3)}${surfNote}`);

    if (evalRes.track === 'main') {
      muLines.push(isEn
        ? `Main structure track (8.1.1-1): no cladding area reduction or internal pressure → μ_s = ${fs(evalRes.muEffective, 3)}`
        : `主体结构轨道 (式8.1.1-1): 不折减面积、不计围护内压 → μ_s = ${fs(evalRes.muEffective, 3)}`);
    } else {
      const c = evalRes.cladDetail;
      if (evalRes.claddingAmplified) {
        muLines.push(isEn
          ? `Cl. 8.3.3(3) Main→Cladding ×1.25: μ₁ = 1.25 × ${fs(evalRes.muRaw, 3)} = ${fs(c.mu1, 3)}`
          : `第8.3.3(3)条 围护局部放大 ×1.25: μ₁ = 1.25 × ${fs(evalRes.muRaw, 3)} = ${fs(c.mu1, 3)}`);
      }
      const surfTypeLbl = c.isRoof
        ? (isEn ? `Roof (${Math.abs(c.mu1) > 1 ? '|μ₁|>1 → k₂₅=0.6' : '|μ₁|≤1 → k₂₅=1.0'})` : `屋面 (${Math.abs(c.mu1) > 1 ? '|μ₁|>1 取 k₂₅=0.6' : '|μ₁|≤1 取 k₂₅=1.0'})`)
        : (isEn ? 'Wall (k₂₅=0.8)' : '墙面 (k₂₅=0.8)');
      if (c.areaMode === '<=1') {
        muLines.push(isEn
          ? `Cl. 8.3.4 Area A = ${f(c.areaA, 1)} m² ≤ 1 m² (${surfTypeLbl}): no reduction → μ_red = ${fs(c.muReduced, 3)}`
          : `第8.3.4条 从属面积 A = ${f(c.areaA, 1)} m² ≤ 1 m² (${surfTypeLbl}): 不折减 → μ_red = ${fs(c.muReduced, 3)}`);
      } else if (c.areaMode === '>=25') {
        muLines.push(isEn
          ? `Cl. 8.3.4 Area A = ${f(c.areaA, 1)} m² ≥ 25 m² (${surfTypeLbl}): μ_red = ${fs(c.mu1, 3)} × ${f(c.k25, 1)} = ${fs(c.muReduced, 3)}`
          : `第8.3.4条 从属面积 A = ${f(c.areaA, 1)} m² ≥ 25 m² (${surfTypeLbl}): μ_red = ${fs(c.mu1, 3)} × ${f(c.k25, 1)} = ${fs(c.muReduced, 3)}`);
      } else {
        const logRatio = Math.log10(c.areaA) / 1.4;
        muLines.push(isEn
          ? `Cl. 8.3.4 Area A = ${f(c.areaA, 1)} m² (${surfTypeLbl}, μ₂₅ = ${fs(c.mu25, 3)}):`
          : `第8.3.4条 从属面积 A = ${f(c.areaA, 1)} m² (${surfTypeLbl}, μ₂₅ = ${fs(c.mu25, 3)}):`);
        muLines.push(
          `μ_red = ${fs(c.mu1, 3)} + (${fs(c.mu25, 3)} − ${fs(c.mu1, 3)}) × (log₁₀ ${f(c.areaA, 1)} / 1.4 = ${f(logRatio, 3)}) = ${fs(c.muReduced, 3)} (×${f(c.areaFactor, 3)})`
        );
      }

      if (c.internalMode === 'enclosed') {
        muLines.push(isEn
          ? `Cl. 8.3.5(1) Enclosed internal pressure: μ_si = ${fs(c.muInternal, 2)} → μ_sl = ${fs(c.muReduced, 3)} − (${fs(c.muInternal, 2)}) = ${fs(c.muNet, 3)}`
          : `第8.3.5(1)条 封闭式内压最不利取值: μ_si = ${fs(c.muInternal, 2)} → μ_sl = ${fs(c.muReduced, 3)} − (${fs(c.muInternal, 2)}) = ${fs(c.muNet, 3)}`);
      } else if (c.internalMode === 'dominant') {
        muLines.push(isEn
          ? `Cl. 8.3.5(2) Dominant opening (r = ${f(c.openingRatio * 100, 0)}%, scale = ${f(c.internalScale, 1)}): μ_si = ${fs(c.muInternal, 3)} → μ_sl = ${fs(c.muReduced, 3)} − (${fs(c.muInternal, 3)}) = ${fs(c.muNet, 3)}`
          : `第8.3.5(2)条 单面较大开口 (开口率 ${f(c.openingRatio * 100, 0)}%, 系数 ${f(c.internalScale, 1)}): μ_si = ${fs(c.muInternal, 3)} → μ_sl = ${fs(c.muReduced, 3)} − (${fs(c.muInternal, 3)}) = ${fs(c.muNet, 3)}`);
      } else {
        muLines.push(isEn
          ? `Cl. 8.3.5 Internal pressure: None (μ_si = 0) → μ_sl = ${fs(c.muNet, 3)}`
          : `第8.3.5条 内部压力: 不计内压 (μ_si = 0) → μ_sl = ${fs(c.muNet, 3)}`);
      }
    }
    steps.push({
      id: 'mu',
      title: evalRes.track === 'cladding' ? (isEn ? 'Effective Local Shape Factor' : '围护局部体型系数') : (isEn ? 'Shape Factor' : '风荷载体型系数'),
      clause: evalRes.track === 'cladding' ? (isEn ? 'Cl. 8.3.3–8.3.5' : '第8.3.3~8.3.5条') : refText,
      resultLabel: evalRes.muSymbol,
      resultValue: fs(evalRes.muEffective, 3),
      lines: muLines
    });

    // 3. Dynamic / Gust Factor β_z or β_gz
    const betaLines = [];
    if (evalRes.track === 'cladding') {
      const bd = evalRes.betaGzDetail || calcBetaGzDetail(evalRes.zEval, evalRes.roughness);
      if (bd.mode === 'exact') {
        betaLines.push(isEn
          ? `Table 8.6.1 (Class ${bd.roughness}, z = ${f(bd.z, 1)} m): β_gz = ${f(bd.value, 2)}`
          : `查表8.6.1 (${bd.roughness}类粗糙度, z = ${f(bd.z, 1)} m): β_gz = ${f(bd.value, 2)}`);
      } else if (bd.mode === 'clamped_low') {
        betaLines.push(isEn
          ? `Table 8.6.1 (Class ${bd.roughness}, z = ${f(bd.z, 1)} m ≤ ${bd.x0} m): clamped → β_gz = ${f(bd.value, 2)}`
          : `查表8.6.1 (${bd.roughness}类粗糙度, z = ${f(bd.z, 1)} m ≤ ${bd.x0} m): 按${bd.x0}m取下限 → β_gz = ${f(bd.value, 2)}`);
      } else if (bd.mode === 'clamped_high') {
        betaLines.push(isEn
          ? `Table 8.6.1 (Class ${bd.roughness}, z = ${f(bd.z, 1)} m ≥ ${bd.x0} m): clamped → β_gz = ${f(bd.value, 2)}`
          : `查表8.6.1 (${bd.roughness}类粗糙度, z = ${f(bd.z, 1)} m ≥ ${bd.x0} m): 按${bd.x0}m取上限 → β_gz = ${f(bd.value, 2)}`);
      } else {
        betaLines.push(isEn
          ? `Table 8.6.1 linear interp (Class ${bd.roughness}, z = ${f(bd.z, 1)} m ∈ [${bd.x0}, ${bd.x1}] m):`
          : `表8.6.1 线性插值 (${bd.roughness}类粗糙度, z = ${f(bd.z, 1)} m ∈ [${bd.x0}, ${bd.x1}] m):`);
        betaLines.push(
          `β_gz = ${f(bd.y0, 2)} + (${f(bd.y1, 2)} − ${f(bd.y0, 2)}) × (${f(bd.z, 1)} − ${bd.x0}) / (${bd.x1} − ${bd.x0}) = ${f(bd.value, 3)}`
        );
      }
      steps.push({
        id: 'beta',
        title: isEn ? 'Gust Factor (Cladding)' : '围护阵风系数',
        clause: isEn ? 'Table 8.6.1' : '表8.6.1',
        resultLabel: 'β_gz',
        resultValue: f(evalRes.dynamicFactor, 3),
        lines: betaLines
      });
    } else {
      const b = evalRes.betaDetail;
      if (!b || !b.applied) {
        const H = b ? b.H : Number(site.H_bldg || 20);
        const B = b ? b.B : Number(site.B || 20);
        betaLines.push(isEn
          ? `Cl. 8.4.1 check: H = ${f(H, 1)} m, H/B = ${f(H / B, 2)} (requires H > 30 m & H/B > 1.5, or tall T₁ > 0.25 s)`
          : `第8.4.1条判别: H = ${f(H, 1)} m, H/B = ${f(H / B, 2)}（需 H > 30m 且 H/B > 1.5，或 T₁ > 0.25s 高耸结构）`);
        betaLines.push(isEn
          ? `Dynamic wind vibration not triggered → β_z = 1.000`
          : `未触发顺风向风振计算 → 取 β_z = 1.000`);
      } else {
        betaLines.push(
          `f₁ = 1/T₁ = ${f(b.f1, 3)} Hz, x₁ = 30f₁/√(k_w·w₀) = ${f(b.x1Raw, 3)}${b.x1Raw < 0.5 ? ' → ≥0.5' : ''}, R = ${f(b.R, 3)} (ζ₁=${f(b.zeta1, 3)})`
        );
        betaLines.push(
          `ρ_z = ${f(b.rhoZ, 3)}, ρ_x = ${f(b.rhoX, 3)}, φ₁(z/H) = ${f(b.phi1, 3)}, B_z = ${f(b.k, 3)}·${f(b.Hcap, 0)}^${f(b.a1, 3)}·ρ_x·ρ_z·(φ₁/μ_z) = ${f(b.Bz, 3)}`
        );
        betaLines.push(
          `Eq. (8.4.3): β_z = 1 + 2 × ${f(b.g, 1)} × ${f(b.I10, 2)} × ${f(b.Bz, 3)} × √(1 + ${f(b.R, 3)}²) = ${f(b.betaZ, 3)}`
        );
      }
      steps.push({
        id: 'beta',
        title: isEn ? 'Along-Wind Dynamic Factor' : '顺风向风振系数',
        clause: (b && b.applied) ? (isEn ? 'Sec. 8.4 / Eq. 8.4.3' : '第8.4节 / 式8.4.3') : (isEn ? 'Cl. 8.4.1' : '第8.4.1条'),
        resultLabel: 'β_z',
        resultValue: f(evalRes.dynamicFactor, 3),
        lines: betaLines
      });
    }

    // 4. Exposure Factor μ_z (Table 8.2.1)
    const md = evalRes.muZDetail || calcMuZDetail(evalRes.zEval, evalRes.roughness);
    const muzLines = [];
    const offshoreNote = (site.topo && site.topo.type === 'offshore')
      ? (isEn ? ' [Offshore forces Class A per Cl. 8.2.3]' : ' [远海海岛按第8.2.3条强制取A类]')
      : '';
    if (md.mode === 'exact') {
      muzLines.push(isEn
        ? `Table 8.2.1 (Class ${md.roughness}${offshoreNote}, z = ${f(md.z, 1)} m): μ_z = ${f(md.value, 2)}`
        : `查表8.2.1 (${md.roughness}类粗糙度${offshoreNote}, z = ${f(md.z, 1)} m): μ_z = ${f(md.value, 2)}`);
    } else if (md.mode === 'clamped_low') {
      muzLines.push(isEn
        ? `Table 8.2.1 (Class ${md.roughness}${offshoreNote}, z = ${f(md.z, 1)} m ≤ ${md.x0} m): clamped → μ_z = ${f(md.value, 2)}`
        : `查表8.2.1 (${md.roughness}类粗糙度${offshoreNote}, z = ${f(md.z, 1)} m ≤ ${md.x0} m): 按${md.x0}m取下限 → μ_z = ${f(md.value, 2)}`);
    } else if (md.mode === 'clamped_high') {
      muzLines.push(isEn
        ? `Table 8.2.1 (Class ${md.roughness}${offshoreNote}, z = ${f(md.z, 1)} m ≥ ${md.x0} m): clamped → μ_z = ${f(md.value, 2)}`
        : `查表8.2.1 (${md.roughness}类粗糙度${offshoreNote}, z = ${f(md.z, 1)} m ≥ ${md.x0} m): 按${md.x0}m取上限 → μ_z = ${f(md.value, 2)}`);
    } else {
      muzLines.push(isEn
        ? `Table 8.2.1 linear interp (Class ${md.roughness}${offshoreNote}, z = ${f(md.z, 1)} m ∈ [${md.x0}, ${md.x1}] m):`
        : `表8.2.1 线性插值 (${md.roughness}类粗糙度${offshoreNote}, z = ${f(md.z, 1)} m ∈ [${md.x0}, ${md.x1}] m):`);
      muzLines.push(
        `μ_z = ${f(md.y0, 2)} + (${f(md.y1, 2)} − ${f(md.y0, 2)}) × (${f(md.z, 1)} − ${md.x0}) / (${md.x1} − ${md.x0}) = ${f(md.value, 3)}`
      );
    }
    steps.push({
      id: 'muz',
      title: isEn ? 'Height Exposure Factor' : '风压高度变化系数',
      clause: isEn ? 'Table 8.2.1' : '表8.2.1',
      resultLabel: 'μ_z',
      resultValue: f(evalRes.muZFlat, 3),
      lines: muzLines
    });

    // 5. Topographic Correction Factor η
    const t = evalRes.topoDetail || calcTopoEta(site.topo, evalRes.zEval);
    const etaLines = [];
    if (t.type === 'flat') {
      etaLines.push(isEn ? 'Flat / gently undulating terrain: η = 1.000' : '平坦或稍有起伏地形: η = 1.000');
    } else if (t.type === 'peak' || t.type === 'slope') {
      const capTan = t.tanAlphaCapped ? (isEn ? ` (capped from ${f(t.tanAlphaRaw, 2)} to 0.30)` : ` (原${f(t.tanAlphaRaw, 2)}按0.30封顶)`) : '';
      const capZ = t.zCapped ? (isEn ? ` (z capped to 2.5H = ${f(2.5 * t.H, 0)} m)` : ` (z按2.5H=${f(2.5 * t.H, 0)}m封顶)`) : '';
      etaLines.push(
        `η_B = [1 + ${f(t.kappa, 1)} × ${f(t.tanAlphaEff, 2)} × (1 − ${f(t.zEff, 1)} / (2.5 × ${f(t.H, 0)}))]² = ${f(t.etaB, 3)}${capTan}${capZ}`
      );
      if (t.pos === 0) {
        etaLines.push(isEn ? `At crest B (pos = 0): η = η_B = ${f(t.eta, 3)}` : `位于顶部 B 处 (pos = 0): η = η_B = ${f(t.eta, 3)}`);
      } else if (t.pos >= -1 && t.pos < 0) {
        etaLines.push(isEn
          ? `Windward slope AB linear interp (pos = ${f(t.pos, 2)}): η = 1 + (${f(t.etaB, 3)} − 1) × (1 + ${f(t.pos, 2)}) = ${f(t.eta, 3)}`
          : `迎风坡 AB 线性插值 (pos = ${f(t.pos, 2)}): η = 1 + (${f(t.etaB, 3)} − 1) × (1 + ${f(t.pos, 2)}) = ${f(t.eta, 3)}`);
      } else if (t.pos > 0 && t.pos <= 1) {
        etaLines.push(isEn
          ? `Leeward / plateau BC linear interp (pos = ${f(t.pos, 2)}): η = ${f(t.etaB, 3)} − (${f(t.etaB, 3)} − 1) × ${f(t.pos, 2)} = ${f(t.eta, 3)}`
          : `背风坡/台地 BC 线性插值 (pos = ${f(t.pos, 2)}): η = ${f(t.etaB, 3)} − (${f(t.etaB, 3)} − 1) × ${f(t.pos, 2)} = ${f(t.eta, 3)}`);
      } else {
        etaLines.push(isEn ? `Outside AB/BC terrain zone (pos = ${f(t.pos, 2)}): η = 1.000` : `超出 AB/BC 地形影响区 (pos = ${f(t.pos, 2)}): η = 1.000`);
      }
    } else if (t.type === 'basin') {
      etaLines.push(isEn
        ? `Enclosed mountain basin / valley (0.75–0.85): η = ${f(t.eta, 3)}`
        : `山间盆地/谷地等闭塞地形 (0.75~0.85): η = ${f(t.eta, 3)}`);
    } else if (t.type === 'gorge') {
      etaLines.push(isEn
        ? `Wind-aligned gorge / pass (1.20–1.50): η = ${f(t.eta, 3)}`
        : `与风向一致的谷口/山口 (1.20~1.50): η = ${f(t.eta, 3)}`);
    } else if (t.type === 'offshore') {
      etaLines.push(isEn
        ? `Table 8.2.3 offshore distance L = ${f(t.distKm, 0)} km (40→1.0, 60→1.1, ≥100→1.2): η = ${f(t.eta, 3)}`
        : `表8.2.3 距海岸距离 L = ${f(t.distKm, 0)} km (40→1.0, 60→1.1, ≥100→1.2): η = ${f(t.eta, 3)}`);
    }
    etaLines.push(isEn
      ? `Effective exposure: η · μ_z = ${f(t.eta, 3)} × ${f(evalRes.muZFlat, 3)} = ${f(evalRes.muZEff, 3)}`
      : `有效高度系数: η · μ_z = ${f(t.eta, 3)} × ${f(evalRes.muZFlat, 3)} = ${f(evalRes.muZEff, 3)}`);
    steps.push({
      id: 'eta',
      title: isEn ? 'Topographic Factor' : '地形修正系数',
      clause: isEn ? `Cl. ${t.clause}` : `第${t.clause}条`,
      resultLabel: 'η',
      resultValue: f(evalRes.eta, 3),
      lines: etaLines
    });

    // 6. Standard & Design Wind Loads w_k, w_d
    const eqNo = evalRes.track === 'cladding' ? '8.1.1-2' : '8.1.1-1';
    const wkLines = [
      `w_k = ${evalRes.dynamicSymbol} × ${evalRes.muSymbol} × μ_z × η × w₀`,
      `w_k = ${f(evalRes.dynamicFactor, 3)} × (${fs(evalRes.muEffective, 3)}) × ${f(evalRes.muZFlat, 3)} × ${f(evalRes.eta, 3)} × ${f(evalRes.w0, 2)} = ${fs(evalRes.wk, 3)} kN/m²`,
      `w_d = γ_W × w_k = ${f(evalRes.gammaW, 2)} × (${fs(evalRes.wk, 3)}) = ${fs(evalRes.wd, 3)} kN/m²`,
      isEn
        ? `Cl. 8.1.4: Comb. 0.6·w_k = ${fs(evalRes.wkComb, 3)} kN/m² · Freq. 0.4·w_k = ${fs(evalRes.wkFreq, 3)} kN/m²`
        : `第8.1.4条: 组合值 0.6·w_k = ${fs(evalRes.wkComb, 3)} kN/m² · 频遇值 0.4·w_k = ${fs(evalRes.wkFreq, 3)} kN/m²`
    ];
    steps.push({
      id: 'wk',
      title: isEn ? 'Standard & Design Wind Load' : '风荷载标准值与设计值',
      clause: isEn ? `Eq. (${eqNo})` : `式(${eqNo})`,
      resultLabel: 'w_k / w_d',
      resultValue: `${fs(evalRes.wk, 3)} / ${fs(evalRes.wd, 3)} kN/m²`,
      lines: wkLines
    });

    return steps;
  }

  const ENGINE = {
    clamp,
    lerp,
    lerpTable,
    lerpTableDetail,
    calcBasicWindPressure,
    calcMuZ,
    calcMuZDetail,
    calcBetaGz,
    calcBetaGzDetail,
    calcTopoEta,
    estimatePeriodT1,
    calcBetaZ,
    calcCladdingMuSl,
    calcWindSpeed,
    calcProfileSeries,
    evaluateSurface,
    buildCalculationSteps
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ENGINE;
  } else {
    root.GBWind = root.GBWind || {};
    root.GBWind.ENGINE = ENGINE;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);

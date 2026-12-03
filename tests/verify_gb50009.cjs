/**
 * Comprehensive verification suite for GB 50009-2012 calculation kernel.
 * Run: node tests/verify_gb50009.cjs
 */
'use strict';

const assert = require('assert');
const DATA = require('../src/code-data.js');
const ENGINE = require('../src/wind-engine.js');
const CATALOG = require('../src/shape-catalog.js');

function approx(actual, expected, tol, msg) {
  const diff = Math.abs(actual - expected);
  assert(diff <= tol, `${msg}: expected ${expected}, got ${actual} (diff=${diff})`);
}

// 1. Verify all 84 entries of Table 8.2.1 (μ_z)
const EXPECTED_821 = {
  A: [1.09, 1.28, 1.42, 1.52, 1.67, 1.79, 1.89, 1.97, 2.05, 2.12, 2.18, 2.23, 2.46, 2.64, 2.78, 2.91, 2.91, 2.91, 2.91, 2.91, 2.91],
  B: [1.00, 1.00, 1.13, 1.23, 1.39, 1.52, 1.62, 1.71, 1.79, 1.87, 1.93, 2.00, 2.25, 2.46, 2.63, 2.77, 2.91, 2.91, 2.91, 2.91, 2.91],
  C: [0.65, 0.65, 0.65, 0.74, 0.88, 1.00, 1.10, 1.20, 1.28, 1.36, 1.43, 1.50, 1.79, 2.03, 2.24, 2.43, 2.60, 2.76, 2.91, 2.91, 2.91],
  D: [0.51, 0.51, 0.51, 0.51, 0.51, 0.60, 0.69, 0.77, 0.84, 0.91, 0.98, 1.04, 1.33, 1.58, 1.81, 2.02, 2.22, 2.40, 2.58, 2.74, 2.91]
};
for (const cls of ['A', 'B', 'C', 'D']) {
  assert.strictEqual(DATA.HEIGHT_GRID.length, 21);
  DATA.HEIGHT_GRID.forEach((h, i) => {
    approx(ENGINE.calcMuZ(h, cls), EXPECTED_821[cls][i], 1e-9, `Table 8.2.1 ${cls}@${h}m`);
  });
}

// 2. Verify all 84 entries of Table 8.6.1 (β_gz)
const EXPECTED_861 = {
  A: [1.65, 1.60, 1.57, 1.55, 1.53, 1.51, 1.49, 1.48, 1.48, 1.47, 1.46, 1.46, 1.43, 1.42, 1.41, 1.40, 1.40, 1.40, 1.40, 1.40, 1.40],
  B: [1.70, 1.70, 1.66, 1.63, 1.59, 1.57, 1.55, 1.54, 1.52, 1.51, 1.50, 1.50, 1.47, 1.45, 1.43, 1.42, 1.41, 1.41, 1.41, 1.41, 1.41],
  C: [2.05, 2.05, 2.05, 1.99, 1.90, 1.85, 1.81, 1.78, 1.75, 1.73, 1.71, 1.69, 1.63, 1.59, 1.57, 1.54, 1.53, 1.51, 1.50, 1.50, 1.50],
  D: [2.40, 2.40, 2.40, 2.40, 2.40, 2.29, 2.20, 2.14, 2.09, 2.04, 2.01, 1.98, 1.87, 1.79, 1.74, 1.70, 1.67, 1.64, 1.62, 1.60, 1.59]
};
for (const cls of ['A', 'B', 'C', 'D']) {
  DATA.HEIGHT_GRID.forEach((h, i) => {
    approx(ENGINE.calcBetaGz(h, cls), EXPECTED_861[cls][i], 1e-9, `Table 8.6.1 ${cls}@${h}m`);
  });
}

// 3. Intermediate height interpolation & clamping
approx(ENGINE.calcMuZ(25, 'B'), (1.23 + 1.39) / 2, 1e-9, 'μ_z B@25m midpoint');
approx(ENGINE.calcMuZ(3, 'A'), 1.09, 1e-9, 'μ_z A@3m clamped low');
approx(ENGINE.calcMuZ(620, 'D'), 2.91, 1e-9, 'μ_z D@620m clamped high');
approx(ENGINE.calcBetaGz(25, 'C'), (1.99 + 1.90) / 2, 1e-9, 'β_gz C@25m midpoint');

// 4. Eq. (8.2.2) Topographic factor η benchmarks
// 4a. Peak κ=2.2, H=100, tanα=0.35 (must cap to 0.30!), z=25 -> 1 - 25/250 = 0.9 -> η_B = (1 + 2.2*0.3*0.9)^2 = 1.594^2 = 2.540836
const peakB = ENGINE.calcTopoEta({ type: 'peak', H: 100, tanAlpha: 0.35, pos: 0 }, 25);
assert.strictEqual(peakB.tanAlphaCapped, true, 'tanα=0.35 should be flagged as capped');
approx(peakB.etaB, 2.540836, 1e-6, 'Peak η_B with tanα capped');
approx(peakB.eta, 2.540836, 1e-6, 'Peak η at crest B');

const peakABMid = ENGINE.calcTopoEta({ type: 'peak', H: 100, tanAlpha: 0.35, pos: -0.5 }, 25);
approx(peakABMid.eta, (1 + 2.540836) / 2, 1e-6, 'Peak AB midpoint');

const peakFootA = ENGINE.calcTopoEta({ type: 'peak', H: 100, tanAlpha: 0.35, pos: -1.0 }, 25);
approx(peakFootA.eta, 1.0, 1e-9, 'Peak at foot A = 1.0');

const peakHighZ = ENGINE.calcTopoEta({ type: 'peak', H: 100, tanAlpha: 0.35, pos: 0 }, 300);
assert.strictEqual(peakHighZ.zCapped, true, 'z=300 > 2.5H should cap');
approx(peakHighZ.eta, 1.0, 1e-9, 'Peak η vanishes when z >= 2.5H');

// 4b. Escarpment κ=1.4, H=80, tanα=0.25, z=20 -> 1 - 20/200 = 0.9 -> η_B = (1 + 1.4*0.25*0.9)^2 = 1.315^2 = 1.729225
const slopeB = ENGINE.calcTopoEta({ type: 'slope', H: 80, tanAlpha: 0.25, pos: 0 }, 20);
approx(slopeB.eta, 1.729225, 1e-6, 'Slope η at B');
const slopePlateauMid = ENGINE.calcTopoEta({ type: 'slope', H: 80, tanAlpha: 0.25, pos: 0.5 }, 20);
approx(slopePlateauMid.eta, (1 + 1.729225) / 2, 1e-6, 'Slope η at 2d plateau midpoint');
const slopePlateauC = ENGINE.calcTopoEta({ type: 'slope', H: 80, tanAlpha: 0.25, pos: 1.0 }, 20);
approx(slopePlateauC.eta, 1.0, 1e-9, 'Slope η at 4d point C = 1.0');

// 4c. Basin, Gorge, Offshore
approx(ENGINE.calcTopoEta({ type: 'basin', basinEta: 0.78 }, 10).eta, 0.78, 1e-9, 'Basin η');
approx(ENGINE.calcTopoEta({ type: 'gorge', gorgeEta: 1.42 }, 10).eta, 1.42, 1e-9, 'Gorge η');
approx(ENGINE.calcTopoEta({ type: 'offshore', seaDistKm: 30 }, 10).eta, 1.0, 1e-9, 'Offshore 30km');
approx(ENGINE.calcTopoEta({ type: 'offshore', seaDistKm: 50 }, 10).eta, 1.05, 1e-9, 'Offshore 50km');
approx(ENGINE.calcTopoEta({ type: 'offshore', seaDistKm: 80 }, 10).eta, 1.15, 1e-9, 'Offshore 80km');
approx(ENGINE.calcTopoEta({ type: 'offshore', seaDistKm: 100 }, 10).eta, 1.20, 1e-9, 'Offshore 100km');

// 5. Section 8.4 Along-wind β_z benchmark (H=100, B=30, T1=2.0, ζ1=0.05, Class B, w0=0.45, z=100)
const bz = ENGINE.calcBetaZ({ H_bldg: 100, B: 30, T1: 2.0, zeta1: 0.05, roughness: 'B', structType: 'highrise' }, 100, 0.45);
assert.strictEqual(bz.applied, true);
const expRhoZ = 10 * Math.sqrt(100 + 60 * Math.exp(-100 / 60) - 60) / 100;
const expRhoX = 10 * Math.sqrt(30 + 50 * Math.exp(-30 / 50) - 50) / 30;
const expX1 = (30 * 0.5) / Math.sqrt(1.0 * 0.45);
const expR = Math.sqrt((Math.PI / (6 * 0.05)) * (expX1 * expX1) / Math.pow(1 + expX1 * expX1, 4 / 3));
const expBz = 0.670 * Math.pow(100, 0.187) * expRhoX * expRhoZ * (1.0 / 2.0);
const expBetaZ = 1 + 2 * 2.5 * 0.14 * expBz * Math.sqrt(1 + expR * expR);
approx(bz.rhoZ, expRhoZ, 1e-6, 'ρ_z Eq. 8.4.6-1');
approx(bz.rhoX, expRhoX, 1e-6, 'ρ_x Eq. 8.4.6-2');
approx(bz.x1Raw, expX1, 1e-6, 'x_1 Eq. 8.4.4-2');
approx(bz.R, expR, 1e-6, 'R Eq. 8.4.4-1');
approx(bz.Bz, expBz, 1e-6, 'B_z Eq. 8.4.5');
approx(bz.betaZ, expBetaZ, 1e-6, 'β_z Eq. 8.4.3');

// 6. Appendix E Eq. (E.3.4) & Clause 8.1.2 0.30 floor
const bj50 = ENGINE.calcBasicWindPressure({ useCity: true, city: DATA.CITY_TABLE_E5[0], returnPeriod: 50 });
approx(bj50.w0, 0.45, 1e-9, 'Beijing R=50');
const bj25 = ENGINE.calcBasicWindPressure({ useCity: true, city: DATA.CITY_TABLE_E5[0], returnPeriod: 25 });
approx(bj25.rawW0, 0.30 + (0.50 - 0.30) * (Math.log(25) / Math.LN10 - 1), 1e-6, 'Beijing R=25 Eq. E.3.4');
const lowWarn = ENGINE.calcBasicWindPressure({ useCity: false, manualW0: 0.25, returnPeriod: 50, enforceMin030: true });
assert.strictEqual(lowWarn.below030, true);
approx(lowWarn.w0, 0.30, 1e-9, 'Clause 8.1.2 >= 0.30 floor');

// 7. Table 8.3.1 & 8.3.3 spot checks + catalog completeness (40 + 4 = 44 items, with 8.3.1-29 split into -1 and -2)
assert.strictEqual(CATALOG.SHAPE_CATALOG.length, 44, 'Should have 40 Table 8.3.1 (incl. 29-1 & 29-2) + 4 Table 8.3.3/cladding items');
const item29Mono = CATALOG.getShapeById('8.3.1-29-1');
const item29Butt = CATALOG.getShapeById('8.3.1-29-2');
assert(item29Mono && item29Butt, '8.3.1-29 split into 8.3.1-29-1 (monopitch 29a) and 8.3.1-29-2 (butterfly 29c)');
const mono10 = item29Mono.computeSurfaces({ alpha: 2 });
assert.strictEqual(mono10.length, 4, '8.3.1-29-1 (Item 29a) has 4 surfaces covering both wind directions');
approx(mono10[0].mu, -1.3, 1e-6, 'Item 29(a) α<=10° μ_s1');
approx(mono10[1].mu, -0.5, 1e-6, 'Item 29(a) α<=10° μ_s2');
approx(mono10[2].mu, +1.3, 1e-6, 'Item 29(a) α<=10° μ_s3');
approx(mono10[3].mu, +0.5, 1e-6, 'Item 29(a) α<=10° μ_s4');
const mono20 = item29Mono.computeSurfaces({ alpha: 20 });
approx(mono20[0].mu, -1.35, 1e-6, 'Item 29(a) α=20° μ_s1 midpoint');
approx(mono20[1].mu, -0.55, 1e-6, 'Item 29(a) α=20° μ_s2 midpoint');
approx(mono20[2].mu, +1.35, 1e-6, 'Item 29(a) α=20° μ_s3 midpoint');
approx(mono20[3].mu, +0.55, 1e-6, 'Item 29(a) α=20° μ_s4 midpoint');
const mono30 = item29Mono.computeSurfaces({ alpha: 30 });
approx(mono30[0].mu, -1.4, 1e-6, 'Item 29(a) α=30° μ_s1');
approx(mono30[1].mu, -0.6, 1e-6, 'Item 29(a) α=30° μ_s2');
approx(mono30[2].mu, +1.4, 1e-6, 'Item 29(a) α=30° μ_s3');
approx(mono30[3].mu, +0.6, 1e-6, 'Item 29(a) α=30° μ_s4');

const butt10 = item29Butt.computeSurfaces({ alpha: 10 });
assert.strictEqual(butt10.length, 4, '8.3.1-29-2 (Item 29c) has 4 butterfly surfaces (base + Note 3 reverse sign)');
approx(butt10[0].mu, +1.0, 1e-6, 'Item 29(c) α<=10° μ_s1');
approx(butt10[1].mu, +0.7, 1e-6, 'Item 29(c) α<=10° μ_s2');
approx(butt10[2].mu, -1.0, 1e-6, 'Item 29(c) α<=10° -μ_s1');
approx(butt10[3].mu, -0.7, 1e-6, 'Item 29(c) α<=10° -μ_s2');
const butt30 = item29Butt.computeSurfaces({ alpha: 30 });
approx(butt30[0].mu, -1.6, 1e-6, 'Item 29(c) α=30° μ_s1');
approx(butt30[1].mu, -0.4, 1e-6, 'Item 29(c) α=30° μ_s2');
approx(CATALOG.item2WindwardMu(22.5).mu, -0.30, 1e-6, 'Item 2 α=22.5°');
assert.strictEqual(CATALOG.item2WindwardMu(29).note2Triggered, true, 'Item 2 α=29° triggers Note 2');
approx(Math.abs(CATALOG.item2WindwardMu(29).mu), 0.10, 1e-6, 'Item 2 |μ_s|>=0.1 floor');

const item31 = CATALOG.getShapeById('8.3.1-31').computeSurfaces({ db: 1.6 });
approx(item31[1].mu, -0.45, 1e-6, 'Item 31 D/B=1.6 leeward μ_s1');

const item33 = CATALOG.getShapeById('8.3.1-33').computeSurfaces({ phi: 0.3, bh: 2, n: 2, memberType: 'profile' });
approx(item33[0].mu, 0.39, 1e-6, 'Item 33 single truss μ_st = 0.3*1.3');
approx(item33[1].mu, 0.39 * (1 + 0.75), 1e-3, 'Item 33 2-frame truss μ_stw');

// Clause 8.3.4 cladding area reduction
const c1 = ENGINE.calcCladdingMuSl(-1.8, true, 1, 'none', 0);
approx(c1.muReduced, -1.8, 1e-9, 'Cladding A=1');
const c25 = ENGINE.calcCladdingMuSl(-1.8, true, 25, 'none', 0);
approx(c25.muReduced, -1.8 * 0.6, 1e-9, 'Cladding roof |μ|>1 A=25');
const c5 = ENGINE.calcCladdingMuSl(-1.8, true, 5, 'none', 0);
approx(c5.muReduced, -1.8 + (-1.08 - (-1.8)) * Math.log10(5) / 1.4, 1e-6, 'Cladding A=5 log-interp');

// Verify all 43 items render valid SVG & finite numeric surfaces
for (const item of CATALOG.SHAPE_CATALOG) {
  const defaults = {};
  for (const param of item.params) defaults[param.key] = param.default;
  const surfaces = item.computeSurfaces(defaults);
  assert(Array.isArray(surfaces) && surfaces.length > 0, `${item.id} has surfaces`);
  for (const s of surfaces) {
    assert(Number.isFinite(s.mu), `${item.id} surface ${s.key} μ is finite`);
  }
  const svg = item.renderSvg(defaults, surfaces);
  assert(typeof svg === 'string' && svg.includes('<svg') && svg.includes('</svg>'), `${item.id} renders valid SVG`);
}

// Verify wind speed Eq. (E.2.4)
const ws = ENGINE.calcWindSpeed(0.45, 0);
approx(ws.speed, Math.sqrt(720), 1e-6, 'Wind speed at 0.45 kN/m^2, alt=0m');

// Verify step-by-step calculation procedure helper covers all 6 steps (Main & Cladding, ZH & EN)
const siteClad = {
  useCity: true,
  city: DATA.CITY_TABLE_E5[0],
  returnPeriod: 50,
  manualW0: 0.45,
  enforceMin030: true,
  roughness: 'B',
  topo: { type: 'peak', H: 80, tanAlpha: 0.25, leeTanAlpha: 0.25, pos: 0 },
  H_bldg: 40,
  z: 25,
  B: 24,
  structType: 'highrise',
  T1: 0.8,
  zeta1: 0.05,
  calcTrack: 'cladding',
  gammaW: 1.4,
  claddingAreaA: 5.0,
  internalMode: 'none',
  openingRatio: 0.15
};
const wallItem = { id: '8.3.3-test', tableRef: '表8.3.3', mode: 'cladding', titleZh: '测试墙面', titleEn: 'Test Wall' };
const wallSurf = { key: 'w', labelZh: '墙面', labelEn: 'Wall', mu: 1.3, isRoof: false };
const evWall = ENGINE.evaluateSurface(siteClad, wallItem, wallSurf);
approx(evWall.muEffective, 1.170, 0.002, 'Cladding wall 1.3 at A=5m^2 reduces to ~1.17');
const stepsEn = ENGINE.buildCalculationSteps(siteClad, wallItem, wallSurf, evWall, 'en');
const stepsZh = ENGINE.buildCalculationSteps(siteClad, wallItem, wallSurf, evWall, 'zh');
assert.strictEqual(stepsEn.length, 6, 'Should return 6 calculation steps in EN');
assert.strictEqual(stepsZh.length, 6, 'Should return 6 calculation steps in ZH');
assert.deepStrictEqual(stepsEn.map(s => s.id), ['w0', 'mu', 'beta', 'muz', 'eta', 'wk']);
assert(stepsEn[1].lines.some(l => l.includes('1.300') && l.includes('log₁₀') || l.includes('1.300')), 'Shape factor step references raw 1.300');
assert(stepsEn[3].lines.some(l => l.includes('[20, 30]')), 'mu_z step shows [20, 30] linear interpolation at z=25m');

const siteMain = { ...siteClad, calcTrack: 'main', z: 100, H_bldg: 100, T1: 2.0 };
const tallItem = CATALOG.getShapeById('8.3.1-31');
const tallSurf = tallItem.computeSurfaces({ db: 1.2 })[3]; // drag = 1.3
const evMain = ENGINE.evaluateSurface(siteMain, tallItem, tallSurf);
const mainSteps = ENGINE.buildCalculationSteps(siteMain, tallItem, tallSurf, evMain, 'en');
assert.strictEqual(mainSteps.length, 6);
assert(mainSteps[2].lines.some(l => l.includes('Eq. (8.4.3)')), 'Main track beta_z step shows Eq. (8.4.3)');
assert(mainSteps[5].lines.some(l => l.includes('w_d = γ_W')), 'Final step shows w_d = γ_W × w_k');

console.log('ALL GB 50009-2012 VERIFICATION CHECKS PASSED (84x2 table cells + formulas + 43 catalog items + calculation steps).');

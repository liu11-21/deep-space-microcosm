import test from 'node:test';
import assert from 'node:assert/strict';

import {
  hashString,
  mulberry32,
  solveKeplerE,
  keplerPosition3D,
  ProceduralNoise,
  formatScaleReadable,
  formatSciNotation,
  blackbodyColor,
  raDecToEclipticVec3
} from '../src/math.js';
import {
  getIauSunConstellation,
  getTodayDateStr,
  dateStrToJ2000Days,
  j2000DaysToDateStr,
  computeDateUniverse
} from '../src/ephemeris.js';
import { formatTimeMultiplier, SOLAR_SYSTEM_DATA } from '../src/data.js';

test('hashString and mulberry32 are deterministic', () => {
  const h1 = hashString('SEED-2026-TW');
  const h2 = hashString('SEED-2026-TW');
  const h3 = hashString('SEED-2026-US');
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);

  const r1 = mulberry32(h1);
  const r2 = mulberry32(h2);
  for (let i = 0; i < 10; i++) {
    assert.equal(r1(), r2());
  }
});

test('solveKeplerE satisfies Kepler equation M = E - e*sin(E)', () => {
  const cases = [
    [0, 0.0167],
    [1.23, 0.2056],
    [2.8, 0.8846],
    [5.1, 0.5]
  ];
  for (const [M, e] of cases) {
    const E = solveKeplerE(M, e);
    const residual = Math.abs(E - e * Math.sin(E) - M);
    assert.ok(residual < 1e-6, `Expected residual < 1e-6 for M=${M}, e=${e}, got ${residual}`);
  }
});

test('keplerPosition3D produces expected perihelion/aphelion distances for circular and eccentric orbits', () => {
  const p0 = keplerPosition3D(10, 0.2, 0, 0, 0, 0);
  assert.ok(Math.abs(p0.x - 8.0) < 1e-6);
  assert.ok(Math.abs(p0.y) < 1e-6);
  assert.ok(Math.abs(p0.z) < 1e-6);

  const pPi = keplerPosition3D(10, 0.2, Math.PI, 0, 0, 0);
  assert.ok(Math.abs(pPi.x + 12.0) < 1e-6);
});

test('ProceduralNoise returns bounded values deterministically', () => {
  const n1 = new ProceduralNoise(42);
  const n2 = new ProceduralNoise(42);
  const v1 = n1.fbm2D(1.5, -2.3, 4);
  const v2 = n2.fbm2D(1.5, -2.3, 4);
  assert.equal(v1, v2);
  assert.ok(v1 >= -1 && v1 <= 1);
  const r = n1.ridge2D(0.8, 0.4, 5);
  assert.ok(r >= 0 && r <= 2);
});

test('J2000 date conversions roundtrip accurately', () => {
  assert.equal(dateStrToJ2000Days('2000-01-01'), 0);
  assert.equal(j2000DaysToDateStr(0), '2000-01-01');
  const d = dateStrToJ2000Days('2026-12-05');
  assert.equal(j2000DaysToDateStr(d), '2026-12-05');
  assert.match(getTodayDateStr(new Date('2026-12-05T10:00:00Z')), /^2026-12-05$/);
});

test('computeDateUniverse computes valid ephemeris, zodiac, and moon phase', () => {
  // Known Full Moon near 2000-01-21 (approx 14.8 days after 2000-01-06 New Moon)
  const fullMoonCheck = computeDateUniverse('2000-01-21');
  assert.ok(fullMoonCheck.illumPct >= 95, `Expected near full moon, got ${fullMoonCheck.illumPct}%`);
  assert.equal(fullMoonCheck.sunZodiac.id, 'aquarius');

  // Known New Moon epoch 2000-01-06
  const newMoonCheck = computeDateUniverse('2000-01-06');
  assert.ok(newMoonCheck.illumPct <= 5, `Expected near new moon, got ${newMoonCheck.illumPct}%`);

  for (const sp of SOLAR_SYSTEM_DATA) {
    const lon = fullMoonCheck.planetLongitudes[sp.key];
    assert.ok(lon >= 0 && lon < 360, `Invalid longitude for ${sp.key}: ${lon}`);
  }
});

test('getIauSunConstellation includes Ophiuchus between Scorpius and Sagittarius', () => {
  assert.match(getIauSunConstellation(255), /Ophiuchus/);
  assert.match(getIauSunConstellation(15), /Pisces/);
});

test('formatting and color utilities work reliably', () => {
  assert.match(formatScaleReadable(26.0), /億光年/);
  assert.match(formatScaleReadable(11.5), /AU/);
  assert.match(formatScaleReadable(5.6), /km/);
  assert.equal(formatSciNotation(26.0), '1.00 × 10²⁶ m');
  assert.equal(formatTimeMultiplier(0).short, '暫停');
  assert.equal(formatTimeMultiplier(1).short, '1× 真實');

  const cCool = blackbodyColor(3000);
  const cHot = blackbodyColor(18000);
  assert.ok(cCool.r > cCool.b);
  assert.ok(cHot.b > cHot.r);

  const ecl = raDecToEclipticVec3(6, 23.4392911, 100);
  assert.ok(Math.abs(Math.hypot(ecl.x, ecl.y, ecl.z) - 100) < 1e-4);
});

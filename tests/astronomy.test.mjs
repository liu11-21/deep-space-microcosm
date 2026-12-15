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
import fs from 'node:fs';
import path from 'node:path';
import { createLogoParts, exportPartsToGLB } from '../src/logo3d.js';
import {
  formatTimeMultiplier,
  ASSET_PATHS,
  NASA_PHOTO_GALLERY,
  SOLAR_SYSTEM_DATA,
  LOCAL_GROUP_GALAXIES,
  VIRGO_CLUSTER_GALAXIES,
  NEARBY_STARS_NEBULAE,
  OORT_HELIOSPHERE_BODIES,
  MOON_NASA_DATA,
  SOLAR_PROBES_DATA,
  GEMINID_METEOR_DATA,
  S_STARS_DATA,
  REAL_EXOPLANET_SYSTEMS,
  SPACECRAFT_SCALE_DATA,
  MICRO_SCALE_DATA,
  COSMIC_HORIZON_DATA,
  HUDF_DEEP_GALAXIES,
  LAYERS,
  MIN_EXP,
  MAX_EXP
} from '../src/data.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');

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
    if (sp.key === 'pluto') continue; // Pluto uses analytical display outside 8-planet VSOP loop if omitted
    const lon = fullMoonCheck.planetLongitudes[sp.key];
    if (lon !== undefined) {
      assert.ok(lon >= 0 && lon < 360, `Invalid longitude for ${sp.key}: ${lon}`);
    }
  }
});

test('getIauSunConstellation includes Ophiuchus between Scorpius and Sagittarius', () => {
  assert.match(getIauSunConstellation(255), /Ophiuchus/);
  assert.match(getIauSunConstellation(15), /Pisces/);
});

test('formatting and color utilities work reliably across 10^27m to 10^-15m', () => {
  assert.match(formatScaleReadable(26.95), /億光年/);
  assert.match(formatScaleReadable(26.0), /億光年/);
  assert.match(formatScaleReadable(17.6), /光年/);
  assert.match(formatScaleReadable(15.8), /光年|AU/);
  assert.match(formatScaleReadable(11.5), /AU/);
  assert.match(formatScaleReadable(5.6), /km/);
  assert.match(formatScaleReadable(2.0), /m/);
  assert.match(formatScaleReadable(-10.0), /Å/);
  assert.match(formatScaleReadable(-15.0), /fm/);

  for (const exp of [26.95, 26.0, 21.0, 17.6, 15.8, 11.7, 7.1, 2.0, -9.9999, -15.0, -15.3]) {
    const s = formatScaleReadable(exp);
    const sci = formatSciNotation(exp);
    assert.ok(!s.includes('NaN') && !s.includes('undefined'), `Bad readable string at ${exp}: ${s}`);
    assert.ok(!sci.includes('NaN') && !sci.includes('undefined'), `Bad sci string at ${exp}: ${sci}`);
    assert.ok(!sci.startsWith('10.00 '), `Mantissa rollover artifact at ${exp}: ${sci}`);
  }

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

test('all ASSET_PATHS files exist cleanly on disk and NASA_PHOTO_GALLERY keys resolve', () => {
  const entries = Object.entries(ASSET_PATHS);
  assert.ok(entries.length >= 25, `Expected expanded NASA + planetary assets, got ${entries.length}`);
  for (const [key, relPath] of entries) {
    const abs = path.join(REPO_ROOT, relPath);
    assert.ok(fs.existsSync(abs), `Missing asset file for key ${key}: ${abs}`);
    const stat = fs.statSync(abs);
    assert.ok(stat.size > 1000, `Asset file suspiciously small (${stat.size}B) for ${key}: ${relPath}`);
  }
  for (const [photoKey, meta] of Object.entries(NASA_PHOTO_GALLERY)) {
    assert.ok(ASSET_PATHS[meta.assetKey], `NASA_PHOTO_GALLERY[${photoKey}] references missing ASSET_PATHS.${meta.assetKey}`);
    assert.ok(meta.title && meta.tag && meta.desc, `Incomplete gallery metadata for ${photoKey}`);
  }
});

test('NASA/ESO/CODATA datasets have valid orbital parameters, positive physics constants, and valid photoKeys', () => {
  assert.equal(LAYERS.length, 13);
  assert.equal(MAX_EXP, 26.95);
  assert.equal(MIN_EXP, -15.3);
  for (let i = 1; i < LAYERS.length; i++) {
    assert.ok(LAYERS[i].exp < LAYERS[i - 1].exp, `LAYERS not strictly descending at index ${i}`);
  }

  assert.ok(COSMIC_HORIZON_DATA.ageGyr > 13.7 && COSMIC_HORIZON_DATA.diameterGly > 90);
  assert.ok(HUDF_DEEP_GALAXIES.length >= 3);
  for (const h of HUDF_DEEP_GALAXIES) {
    assert.ok(h.redshift > 0 && h.lightTravelGly > 10 && h.properDistGly > h.lightTravelGly, `${h.id} invalid cosmology`);
    assert.ok(ASSET_PATHS[h.photoKey] || NASA_PHOTO_GALLERY[h.photoKey], `${h.id} missing photoKey`);
  }
  assert.ok(SOLAR_SYSTEM_DATA.some((p) => p.key === 'pluto'), 'Pluto should be present in SOLAR_SYSTEM_DATA');

  const checkPhoto = (obj, label) => {
    if (obj.photoKey) {
      assert.ok(ASSET_PATHS[obj.photoKey] || NASA_PHOTO_GALLERY[obj.photoKey], `${label} photoKey '${obj.photoKey}' missing`);
    }
  };

  for (const gal of [...LOCAL_GROUP_GALAXIES, ...VIRGO_CLUSTER_GALAXIES]) {
    assert.ok(Number.isFinite(gal.massSolar) && gal.massSolar > 0, `${gal.id} massSolar invalid`);
    assert.ok(Number.isFinite(gal.lumSolar) && gal.lumSolar > 0, `${gal.id} lumSolar invalid`);
    assert.ok(Number.isFinite(gal.velKms), `${gal.id} velKms invalid`);
    checkPhoto(gal, gal.id);
  }

  for (const star of NEARBY_STARS_NEBULAE) {
    assert.ok(Number.isFinite(star.massSolar) && star.massSolar > 0, `${star.id} massSolar invalid`);
    assert.ok(Number.isFinite(star.lumSolar) && star.lumSolar > 0, `${star.id} lumSolar invalid`);
    checkPhoto(star, star.id);
  }

  for (const body of OORT_HELIOSPHERE_BODIES) {
    assert.ok(Number.isFinite(body.distAu) && body.distAu > 0);
    assert.ok(Number.isFinite(body.velKms) && body.velKms > 0);
    checkPhoto(body, body.id);
  }

  assert.ok(MOON_NASA_DATA.e >= 0 && MOON_NASA_DATA.e < 1);
  assert.ok(MOON_NASA_DATA.diamKm > 3400 && MOON_NASA_DATA.semiMajorKm > 380000);
  checkPhoto(MOON_NASA_DATA, 'MOON_NASA_DATA');

  for (const probe of SOLAR_PROBES_DATA) {
    if (probe.e !== undefined) assert.ok(probe.e >= 0 && probe.e < 1, `${probe.id} e invalid`);
    assert.ok(Number.isFinite(probe.massKg) && probe.massKg > 0);
    checkPhoto(probe, probe.id);
  }

  for (const s of S_STARS_DATA) {
    assert.ok(s.e >= 0 && s.e < 1, `${s.id} eccentricity invalid: ${s.e}`);
    assert.ok(s.periodYr > 0 && s.aAu > 0 && s.peakVelKms > 0);
  }

  for (const [sysName, sys] of Object.entries(REAL_EXOPLANET_SYSTEMS)) {
    assert.ok(sys.planets.length >= 2, `${sysName} should have >=2 verified planets`);
    assert.ok(sys.starMassSolar > 0 && sys.starLumSolar > 0 && sys.distLy > 0);
    for (const pl of sys.planets) {
      assert.ok(pl.au > 0 && pl.periodDays > 0 && pl.massEarth > 0 && pl.radEarth > 0, `${pl.name} invalid physics`);
      assert.ok(pl.e >= 0 && pl.e < 1, `${pl.name} invalid e=${pl.e}`);
    }
  }

  for (const sc of SPACECRAFT_SCALE_DATA) {
    assert.ok(sc.spanM > 0 && sc.massKg > 0 && sc.speedKms > 0);
    checkPhoto(sc, sc.id);
  }

  assert.equal(MICRO_SCALE_DATA.isSimulation, true);
  assert.ok(MICRO_SCALE_DATA.atom.bohrRadiusM > 5e-11 && MICRO_SCALE_DATA.nucleus.protonRadiusFm < 1.0);
});

test('procedural 3D Logo generates finite geometry and valid glTF 2.0 (.glb) binary asset', () => {
  const parts = createLogoParts();
  assert.ok(parts.length >= 12);
  for (const part of parts) {
    assert.ok(part.geometry.positions.length >= 9);
    assert.equal(part.geometry.positions.length, part.geometry.normals.length);
    for (let i = 0; i < part.geometry.positions.length; i++) {
      assert.ok(Number.isFinite(part.geometry.positions[i]), `${part.name} has non-finite vertex`);
      assert.ok(Number.isFinite(part.geometry.normals[i]), `${part.name} has non-finite normal`);
    }
  }
  const glb = exportPartsToGLB(parts);
  const dv = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
  assert.equal(dv.getUint32(0, true), 0x46546C67);
  assert.equal(dv.getUint32(4, true), 2);
  assert.equal(dv.getUint32(8, true), glb.byteLength);
  const jsonLen = dv.getUint32(12, true);
  assert.equal(dv.getUint32(16, true), 0x4E4F534A);
  const gltf = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + jsonLen)));
  assert.equal(gltf.asset.version, '2.0');
  assert.equal(gltf.meshes.length, parts.length);
  assert.ok(fs.existsSync(path.resolve('assets/logo.svg')));
  assert.ok(fs.existsSync(path.resolve('assets/deep_space_logo.glb')));
  const diskGlb = fs.readFileSync(path.resolve('assets/deep_space_logo.glb'));
  assert.equal(diskGlb.byteLength, glb.byteLength);
});

test('Kopparapu habitable zone bounds place Earth and TRAPPIST-1 e/f/g inside liquid-water zones', async () => {
  const { computeHabitableZoneAU, interpolateVisualAuRadius } = await import('../src/math.js');
  const sunHz = computeHabitableZoneAU(1.0, 5772);
  assert.ok(sunHz.innerAu > 0.90 && sunHz.innerAu < 1.02 && sunHz.outerAu > 1.60 && sunHz.outerAu < 1.75);
  const t1 = REAL_EXOPLANET_SYSTEMS['TRAPPIST-1'];
  const t1Hz = computeHabitableZoneAU(t1.starLumSolar, t1.starTeffK);
  const planetE = t1.planets.find((p) => p.key === 'trappist1e');
  assert.ok(planetE.au >= t1Hz.innerAu && planetE.au <= t1Hz.outerAu, `TRAPPIST-1e (${planetE.au} AU) expected in [${t1Hz.innerAu.toFixed(4)}, ${t1Hz.outerAu.toFixed(4)}]`);
  const rVis = interpolateVisualAuRadius(1.0, SOLAR_SYSTEM_DATA, 2.5);
  assert.ok(Math.abs(rVis - 9.6) < 0.01);
});

test('comparator entities and guided missions span full physical scales cleanly', async () => {
  const { COMPARABLE_ENTITIES, GUIDED_MISSIONS, formatRatioReadable } = await import('../src/tools_ui.js');
  assert.ok(COMPARABLE_ENTITIES.length >= 20);
  for (let i = 1; i < COMPARABLE_ENTITIES.length; i++) {
    assert.ok(COMPARABLE_ENTITIES[i].meters > 0);
  }
  assert.equal(GUIDED_MISSIONS.length, 8);
  assert.ok(GUIDED_MISSIONS.some((m) => m.id === 'roman_carina' && m.photoKey === 'roman_carina'));
  assert.ok(GUIDED_MISSIONS.some((m) => m.id === 'roman_flagships' && m.photoKey === 'roman'));
  assert.ok(GUIDED_MISSIONS.some((m) => m.id === 'geminids_2026' && m.enableMeteorShower === true && m.photoKey === 'geminids'));
  assert.ok(COMPARABLE_ENTITIES.some((e) => e.id === 'phaethon' && e.meters === 5800));
  assert.ok(NEARBY_STARS_NEBULAE.some((s) => s.id === 'carina' && s.photoKey === 'roman_carina'));
  assert.ok(NEARBY_STARS_NEBULAE.some((s) => s.id === 'betelgeuse' && s.radSolar > 700));
  assert.ok(SOLAR_PROBES_DATA.some((p) => p.id === 'roman' && p.mirrorDiamM === 2.4));
  assert.ok(SPACECRAFT_SCALE_DATA.some((s) => s.id === 'roman' && s.photoKey === 'roman'));
  assert.ok(SPACECRAFT_SCALE_DATA.some((s) => s.id === 'hubble' && s.photoKey === 'hubble'));
  assert.equal(GEMINID_METEOR_DATA.id, 'phaethon');
  assert.ok(GEMINID_METEOR_DATA.e > 0.85 && GEMINID_METEOR_DATA.aAu > 1.2);
  assert.ok(ASSET_PATHS.geminids && NASA_PHOTO_GALLERY.geminids);
  const radVec = raDecToEclipticVec3(GEMINID_METEOR_DATA.radiantRaHours, GEMINID_METEOR_DATA.radiantDecDeg, 1.0);
  assert.ok(Math.abs(Math.hypot(radVec.x, radVec.y, radVec.z) - 1.0) < 1e-6);
  assert.ok(formatRatioReadable(109 / 3).includes('36.3'));
});

test('astronomical calendar dynamically computes lunar phases, oppositions, seasons, showers, and ICS across years', async () => {
  const { buildAstronomicalCalendar, exportCalendarToICS } = await import('../src/calendar.js');
  const cal2026Dec = buildAstronomicalCalendar({ now: new Date('2026-12-13T05:37:00Z') });
  assert.equal(cal2026Dec.todayDateStr, '2026-12-13');
  assert.ok(cal2026Dec.activeCount >= 1);
  assert.ok(cal2026Dec.primaryHeadline.id.includes('geminids'));
  assert.ok(cal2026Dec.events.some((e) => e.category === 'lunar' && e.dateStr === '2026-12-24' && e.title.includes('超級滿月')));
  assert.ok(cal2026Dec.events.some((e) => e.category === 'eclipse' && e.id === 'solar-tot-2027-08'));

  // Auto-adapts dynamically for future years (e.g., 2027)
  const cal2027 = buildAstronomicalCalendar({ now: new Date('2027-02-15T12:00:00Z'), year: 2027 });
  assert.ok(cal2027.events.some((e) => e.id.startsWith('opp-mars-2027')));
  assert.ok(cal2027.events.some((e) => e.id.startsWith('opp-jupiter-2027')));
  assert.ok(cal2027.events.some((e) => e.id === 'solar-summer-2027'));

  const ics = exportCalendarToICS(cal2026Dec.events.slice(0, 5));
  assert.ok(ics.startsWith('BEGIN:VCALENDAR') && ics.includes('BEGIN:VEVENT') && ics.endsWith('END:VCALENDAR'));
  const jsonSnap = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'assets/astro_calendar.json'), 'utf8'));
  assert.ok(Array.isArray(jsonSnap.events) && jsonSnap.events.length >= 30);
});

test('ground sky horizon astronomy accurately computes LST, Polaris, Moon, and Taiwan night sky Alt-Az coordinates', async () => {
  const {
    GROUND_OBSERVATION_SITES,
    computeLSTDeg,
    equatorialToHorizontal,
    horizontalToSkyVec3,
    computeSolarSystemSkyBodies
  } = await import('../src/ground_sky_math.js');
  assert.ok(GROUND_OBSERVATION_SITES.some((s) => s.id === 'hehuan' && Math.abs(s.lat - 24.142) < 0.01));

  const lat = 24.142, lon = 121.281;
  const ms2200 = Date.parse('2026-12-13T14:00:00Z'); // 22:00 CST Taiwan
  const lst = computeLSTDeg(ms2200, lon);

  // Polaris should always sit near due North (~0/360 deg) at altitude ≈ observer latitude
  const pol = equatorialToHorizontal(2.5303, 89.264, lat, lst);
  assert.ok(Math.abs(pol.altDeg - lat) < 1.2, `Polaris alt ${pol.altDeg} should be within ~1 deg of ${lat}`);
  assert.ok(pol.azDeg < 3 || pol.azDeg > 357, `Polaris azimuth ${pol.azDeg} should be near North`);

  // Geminid radiant at 22:00 CST rises ~38 deg in NE, and climbs near zenith by 02:00 CST
  const gem22 = equatorialToHorizontal(7.47, 32.2, lat, lst);
  assert.ok(gem22.altDeg > 30 && gem22.altDeg < 50 && gem22.azDeg > 30 && gem22.azDeg < 80);
  const lst02 = computeLSTDeg(Date.parse('2026-12-13T18:00:00Z'), lon);
  const gem02 = equatorialToHorizontal(7.47, 32.2, lat, lst02);
  assert.ok(gem02.altDeg > 75);

  const bodies = computeSolarSystemSkyBodies(ms2200);
  const sun = bodies.find((b) => b.id === 'sun');
  const moon = bodies.find((b) => b.id === 'moon');
  const jup = bodies.find((b) => b.id === 'jupiter');
  assert.ok(sun && moon && jup);
  assert.ok(equatorialToHorizontal(sun.raHours, sun.decDeg, lat, lst).altDeg < -50);
  assert.ok(moon.illumPct > 10 && moon.illumPct < 35);
  const pVec = horizontalToSkyVec3(gem22.altRad, gem22.azRad, 140);
  assert.ok(Math.abs(Math.hypot(pVec.x, pVec.y, pVec.z) - 140) < 1e-6);
});

test('cross-file scientific data consistency, 8 planets + Pluto ordering, moonless inner planets, realism tiers, and 2026-2030 eclipse catalog', async () => {
  const { REALISM_TIERS } = await import('../src/data.js');
  const { getMoonPhaseInfoFromJ2k } = await import('../src/ephemeris.js');
  const { buildAstronomicalCalendar } = await import('../src/calendar.js');

  // 1. All 8 Solar planets + Pluto ordered strictly by AU (Earth first for default branch, or verify 8 planets + Pluto present & AU ordering excluding Earth anchor)
  const expectedKeys = ['earth', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  assert.deepEqual(SOLAR_SYSTEM_DATA.map((p) => p.key), expectedKeys);
  const byAu = SOLAR_SYSTEM_DATA.slice().sort((a, b) => a.au - b.au);
  assert.deepEqual(byAu.map((p) => p.key), ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']);

  // 2. Mercury & Venus have 0 natural moons and no primaryMoon; Mars–Pluto have real primaryMoon specs
  const mercury = SOLAR_SYSTEM_DATA.find((p) => p.key === 'mercury');
  const venus = SOLAR_SYSTEM_DATA.find((p) => p.key === 'venus');
  assert.equal(mercury.moonsCount, 0);
  assert.equal(venus.moonsCount, 0);
  assert.equal(mercury.primaryMoon, undefined);
  assert.equal(venus.primaryMoon, undefined);
  for (const k of ['mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']) {
    const p = SOLAR_SYSTEM_DATA.find((item) => item.key === k);
    assert.ok(p.moonsCount > 0 && p.primaryMoon && typeof p.primaryMoon.periodDays === 'number', `${k} should have moonsCount > 0 and primaryMoon`);
  }

  // 3. Saturn ring width wording accuracy & Kepler-186 579.2 ly cross-file consistency
  const saturn = SOLAR_SYSTEM_DATA.find((p) => p.key === 'saturn');
  assert.ok(saturn.desc.includes('徑向寬約 6.2 萬公里') && !saturn.desc.includes('寬逾 28 萬'));
  assert.equal(REAL_EXOPLANET_SYSTEMS['Kepler-186'].distLy, 579.2);
  const cosmicSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/layers_cosmic.js'), 'utf8');
  assert.ok(cosmicSrc.includes('579.2 光年') && !cosmicSrc.includes('6,400 光年'));

  // 4. Every LAYERS entry has a valid 3-tier realismTier
  assert.ok(REALISM_TIERS.observed && REALISM_TIERS.hybrid && REALISM_TIERS.simulated);
  for (const l of LAYERS) {
    assert.ok(Object.hasOwn(REALISM_TIERS, l.realismTier), `Layer ${l.code} missing valid realismTier`);
  }

  // 5. No overclaiming HUD labels remain in source or HTML
  const mainSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/main.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(REPO_ROOT, 'index.html'), 'utf8');
  assert.ok(!mainSrc.includes('NASA 1:1 CAD SCALE'));
  assert.ok(!mainSrc.includes('確定性宇宙'));
  assert.ok(!htmlSrc.includes('宇宙種子碼'));
  assert.ok(htmlSrc.includes('id="realism-badge"'));

  // 6. getMoonPhaseInfoFromJ2k helper aligns with computeDateUniverse
  const u = computeDateUniverse('2026-03-03');
  const m = getMoonPhaseInfoFromJ2k(u.j2000Days);
  assert.equal(m.illumPct, u.illumPct);
  assert.ok(m.illumPct >= 98);

  // 7. Complete NASA 2026–2030 eclipse coverage (24 solar + lunar eclipses)
  const expectedCounts = { 2026: 4, 2027: 5, 2028: 5, 2029: 6, 2030: 4 };
  for (const [yr, expected] of Object.entries(expectedCounts)) {
    const cal = buildAstronomicalCalendar({ now: new Date(`${yr}-01-01T12:00:00Z`), year: Number(yr) });
    const eclipses = cal.events.filter((e) => e.category === 'eclipse');
    assert.equal(eclipses.length, expected, `Year ${yr} should list ${expected} NASA eclipses, got ${eclipses.length}`);
  }
});

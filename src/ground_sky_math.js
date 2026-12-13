// ============================================================================
// Ground Observatory Horizon Math (UTC -> GMST/LST -> RA/Dec -> Alt/Az)
// Pure zero-DOM astronomy helpers for simulating Earth surface sky viewing.
// ============================================================================

import { OBLIQUITY_J2000_RAD, solveKeplerE, keplerPosition3D } from './math.js';
import { SOLAR_SYSTEM_DATA } from './data.js';
import { computePlanetMeanAnomalyRad } from './ephemeris.js';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const J2000_UTC_MS = Date.UTC(2000, 0, 1, 12, 0, 0);
export const TAIPEI_UTC_OFFSET_MS = 8 * 3600 * 1000;

export const GROUND_OBSERVATION_SITES = [
  { id: 'hehuan', name: '合歡山暗空公園 (台灣 • 3,275m)', shortName: '合歡山', lat: 24.142, lon: 121.281, bortle: 'Bortle 2 極暗空' },
  { id: 'taipei', name: '台北陽明山 (台灣 • 25.2°N)', shortName: '台北', lat: 25.172, lon: 121.544, bortle: '城市近郊夜空' },
  { id: 'alishan', name: '嘉義阿里山 (台灣 • 2,216m)', shortName: '阿里山', lat: 23.510, lon: 120.802, bortle: 'Bortle 3 高山' },
  { id: 'kenting', name: '屏東墾丁龍磐 (台灣極南 • 21.9°N)', shortName: '墾丁', lat: 21.925, lon: 120.844, bortle: '低緯無光害南天' },
  { id: 'maunakea', name: '夏威夷毛納基天文台 (19.8°N)', shortName: '毛納基', lat: 19.821, lon: -155.468, bortle: 'Bortle 1 世界級' }
];

// Notable non-zodiac bright constellations with real J2000 coordinates
export const EXTRA_SKY_CONSTELLATIONS = [
  {
    id: 'orion', zh: '獵戶座', en: 'Orion',
    stars: [
      { n: 'Betelgeuse 參宿四', ra: 5.9195, dec: 7.407, mag: 0.42, k: 3600 },
      { n: 'Rigel 參宿七', ra: 5.2423, dec: -8.202, mag: 0.13, k: 12100 },
      { n: 'Bellatrix 參宿五', ra: 5.4189, dec: 6.350, mag: 1.64, k: 22000 },
      { n: 'Mintaka 參宿三', ra: 5.5334, dec: -0.299, mag: 2.23, k: 29500 },
      { n: 'Alnilam 參宿二', ra: 5.6036, dec: -1.202, mag: 1.69, k: 27500 },
      { n: 'Alnitak 參宿一', ra: 5.6793, dec: -1.943, mag: 1.77, k: 29000 },
      { n: 'Saiph 參宿六', ra: 5.7959, dec: -9.670, mag: 2.09, k: 26500 }
    ],
    edges: [[0, 2], [2, 3], [3, 4], [4, 5], [5, 0], [3, 1], [1, 6], [6, 5]]
  },
  {
    id: 'ursa_major', zh: '大熊座 (北斗七星)', en: 'Ursa Major',
    stars: [
      { n: 'Dubhe 天樞', ra: 11.0621, dec: 61.751, mag: 1.79, k: 4660 },
      { n: 'Merak 天璇', ra: 11.0307, dec: 56.382, mag: 2.37, k: 9377 },
      { n: 'Phecda 天璣', ra: 11.8972, dec: 53.695, mag: 2.44, k: 9355 },
      { n: 'Megrez 天權', ra: 12.2570, dec: 57.033, mag: 3.31, k: 9480 },
      { n: 'Alioth 玉衡', ra: 12.9005, dec: 55.960, mag: 1.77, k: 9020 },
      { n: 'Mizar 開陽', ra: 13.3988, dec: 54.925, mag: 2.04, k: 9000 },
      { n: 'Alkaid 瑤光', ra: 13.7923, dec: 49.313, mag: 1.86, k: 15540 }
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]]
  },
  {
    id: 'ursa_minor', zh: '小熊座 (北極星)', en: 'Ursa Minor',
    stars: [
      { n: 'Polaris 北極星', ra: 2.5303, dec: 89.264, mag: 1.98, k: 6015 },
      { n: 'Yildun 勾陳二', ra: 17.5369, dec: 86.586, mag: 4.35, k: 9900 },
      { n: 'Pherkad 太子', ra: 15.3455, dec: 71.834, mag: 3.05, k: 8280 },
      { n: 'Kochab 帝星', ra: 14.8451, dec: 74.156, mag: 2.08, k: 4030 }
    ],
    edges: [[0, 1], [1, 2], [2, 3]]
  },
  {
    id: 'cassiopeia', zh: '仙后座 (W星群)', en: 'Cassiopeia',
    stars: [
      { n: 'Caph 王良一', ra: 0.1529, dec: 59.150, mag: 2.27, k: 7079 },
      { n: 'Schedar 王良四', ra: 0.6751, dec: 56.537, mag: 2.23, k: 4550 },
      { n: 'Gamma Cas 策', ra: 0.9451, dec: 60.717, mag: 2.47, k: 25000 },
      { n: 'Ruchbah 閣道三', ra: 1.4303, dec: 60.235, mag: 2.68, k: 8400 },
      { n: 'Segin 閣道二', ra: 1.9066, dec: 63.670, mag: 3.37, k: 17300 }
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4]]
  },
  {
    id: 'canis_major', zh: '大犬座 (天狼星)', en: 'Canis Major',
    stars: [
      { n: 'Sirius 天狼星', ra: 6.7525, dec: -16.716, mag: -1.46, k: 9940 },
      { n: 'Mirzam 軍市一', ra: 6.3783, dec: -17.956, mag: 1.98, k: 23200 },
      { n: 'Adhara 弧矢七', ra: 6.9771, dec: -28.972, mag: 1.50, k: 22900 },
      { n: 'Wezen 弧矢一', ra: 7.1399, dec: -26.393, mag: 1.84, k: 6390 }
    ],
    edges: [[1, 0], [0, 3], [3, 2]]
  },
  {
    id: 'summer_tri', zh: '夏季大三角 (織女/牛郎/天津四)', en: 'Summer Triangle',
    stars: [
      { n: 'Vega 織女星', ra: 18.6156, dec: 38.784, mag: 0.03, k: 9600 },
      { n: 'Altair 牛郎星', ra: 19.8464, dec: 8.868, mag: 0.77, k: 7550 },
      { n: 'Deneb 天津四', ra: 20.6905, dec: 45.280, mag: 1.25, k: 8525 }
    ],
    edges: [[0, 1], [1, 2], [2, 0]]
  },
  {
    id: 'auriga', zh: '御夫座 (五車二)', en: 'Auriga',
    stars: [
      { n: 'Capella 五車二', ra: 5.2782, dec: 45.998, mag: 0.08, k: 4970 },
      { n: 'Menkalinan 五車三', ra: 5.9921, dec: 44.947, mag: 1.90, k: 9200 },
      { n: 'Theta Aur 五車四', ra: 5.9954, dec: 37.213, mag: 2.62, k: 10300 },
      { n: 'Hassaleh 五車一', ra: 4.9499, dec: 33.166, mag: 2.69, k: 4160 }
    ],
    edges: [[3, 0], [0, 1], [1, 2], [2, 3]]
  }
];

export function computeLSTDeg(utcMs, lonDeg = 121.544) {
  const d = (utcMs - J2000_UTC_MS) / 86400000;
  const gmstDeg = 280.46061837 + 360.98564736629 * d;
  return (((gmstDeg + lonDeg) % 360) + 360) % 360;
}

export function getAzimuthCompassLabel(azDeg) {
  const az = ((azDeg % 360) + 360) % 360;
  const dirs = ['北 N', '東北 NE', '東 E', '東南 SE', '南 S', '西南 SW', '西 W', '西北 NW'];
  return dirs[Math.round(az / 45) % 8];
}

export function equatorialToHorizontal(raHours, decDeg, latDeg, lstDeg) {
  const H = (lstDeg - raHours * 15) * DEG2RAD;
  const dec = decDeg * DEG2RAD;
  const lat = latDeg * DEG2RAD;
  const sinAlt = Math.max(-1, Math.min(1, Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(H)));
  const altRad = Math.asin(sinAlt);
  const yAz = -Math.sin(H) * Math.cos(dec);
  const xAz = Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(H);
  const azRad = (Math.atan2(yAz, xAz) + Math.PI * 2) % (Math.PI * 2);
  const altDeg = altRad * RAD2DEG;
  const azDeg = azRad * RAD2DEG;
  return { altRad, azRad, altDeg, azDeg, compassLabel: getAzimuthCompassLabel(azDeg) };
}

export function horizontalToSkyVec3(altRad, azRad, radius = 140) {
  // North = -Z, East = +X, South = +Z, West = -X, Zenith = +Y
  const c = Math.cos(altRad);
  return {
    x: radius * c * Math.sin(azRad),
    y: radius * Math.sin(altRad),
    z: -radius * c * Math.cos(azRad)
  };
}

export function eclipticVecToEquatorialRaDec(eclX, eclY, eclZ) {
  const cosE = Math.cos(OBLIQUITY_J2000_RAD);
  const sinE = Math.sin(OBLIQUITY_J2000_RAD);
  const eqX = eclX;
  const eqY = eclY * cosE - eclZ * sinE;
  const eqZ = eclY * sinE + eclZ * cosE;
  const raRad = (Math.atan2(eqY, eqX) + Math.PI * 2) % (Math.PI * 2);
  const decRad = Math.atan2(eqZ, Math.max(1e-9, Math.hypot(eqX, eqY)));
  return {
    raHours: raRad * RAD2DEG / 15,
    decDeg: decRad * RAD2DEG
  };
}

// Low-precision (~0.3 deg) geocentric lunar position (Meeus Ch.47 top terms)
export function computeMoonEquatorial(utcMs) {
  const d = (utcMs - J2000_UTC_MS) / 86400000;
  const T = d / 36525;
  const Lp = (218.3164477 + 481267.88123421 * T) * DEG2RAD;
  const D = (297.8501921 + 445267.1114034 * T) * DEG2RAD;
  const M = (357.5291092 + 35999.0502909 * T) * DEG2RAD;
  const Mp = (134.9633964 + 477198.8675055 * T) * DEG2RAD;
  const F = (93.2720950 + 483202.0175233 * T) * DEG2RAD;

  const lonDeg = (Lp * RAD2DEG) +
    6.289 * Math.sin(Mp) +
    1.274 * Math.sin(2 * D - Mp) +
    0.658 * Math.sin(2 * D) +
    0.214 * Math.sin(2 * Mp) -
    0.186 * Math.sin(M) -
    0.114 * Math.sin(2 * F);

  const latDeg = 5.128 * Math.sin(F) +
    0.280 * Math.sin(Mp + F) +
    0.277 * Math.sin(Mp - F) +
    0.173 * Math.sin(2 * D - F);

  const lRad = lonDeg * DEG2RAD;
  const bRad = latDeg * DEG2RAD;
  const eclX = Math.cos(bRad) * Math.cos(lRad);
  const eclY = Math.cos(bRad) * Math.sin(lRad);
  const eclZ = Math.sin(bRad);
  const eq = eclipticVecToEquatorialRaDec(eclX, eclY, eclZ);

  const synodicMonth = 29.53058867;
  const moonAgeDays = (((d - 5.2597) % synodicMonth) + synodicMonth) % synodicMonth;
  const phaseFrac = moonAgeDays / synodicMonth;
  const illumPct = Math.round(((1 - Math.cos(phaseFrac * Math.PI * 2)) * 0.5) * 100);
  return { ...eq, illumPct, phaseFrac, moonAgeDays };
}

export function computeSolarSystemSkyBodies(utcMs) {
  const j2000Days = (utcMs - J2000_UTC_MS) / 86400000;
  const tmp = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
  const helio = {};

  for (const sp of SOLAR_SYSTEM_DATA) {
    const M = computePlanetMeanAnomalyRad(sp, j2000Days);
    const E = solveKeplerE(M, sp.e);
    keplerPosition3D(sp.au, sp.e, E, sp.inc * DEG2RAD, sp.asc * DEG2RAD, sp.peri * DEG2RAD, tmp);
    // In math.js keplerPosition3D: ecliptic X = tmp.x, Y = -tmp.z, Z = tmp.y
    helio[sp.key] = { x: tmp.x, y: -tmp.z, z: tmp.y };
  }

  const earth = helio.earth;
  const bodies = [];

  // Sun geocentric
  const sunEq = eclipticVecToEquatorialRaDec(-earth.x, -earth.y, -earth.z);
  bodies.push({ id: 'sun', name: '☀ 太陽 Sun', color: 0xffe484, size: 4.5, ...sunEq });

  // Moon geocentric
  const moonEq = computeMoonEquatorial(utcMs);
  bodies.push({ id: 'moon', name: `🌙 月球 (${moonEq.illumPct}%)`, color: 0xe2e8f0, size: 3.6, ...moonEq });

  const specs = [
    { key: 'mercury', label: '☿ 水星', color: 0xcbd5e1, size: 1.5 },
    { key: 'venus', label: '♀ 金星', color: 0xfef08a, size: 2.3 },
    { key: 'mars', label: '♂ 火星', color: 0xf87171, size: 2.0 },
    { key: 'jupiter', label: '♃ 木星', color: 0xfdba74, size: 2.6 },
    { key: 'saturn', label: '♄ 土星', color: 0xfde68a, size: 2.1 }
  ];
  for (const s of specs) {
    const p = helio[s.key];
    if (!p) continue;
    const eq = eclipticVecToEquatorialRaDec(p.x - earth.x, p.y - earth.y, p.z - earth.z);
    bodies.push({ id: s.key, name: s.label, color: s.color, size: s.size, ...eq });
  }

  return bodies;
}

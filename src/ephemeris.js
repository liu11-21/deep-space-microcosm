// ============================================================================
// Astronomical Ephemeris (J2000 Keplerian Planets, Moon Phase & Zodiac)
// ============================================================================

import { solveKeplerE, keplerPosition3D } from './math.js';
import { SOLAR_SYSTEM_DATA, ZODIAC_CONSTELLATIONS } from './data.js';

export function getTodayDateStr(now = new Date()) {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getIauSunConstellation(sunLonDeg) {
  const lon = ((sunLonDeg % 360) + 360) % 360;
  if (lon < 28.7) return '雙魚座 (Pisces)';
  if (lon < 53.4) return '白羊座 (Aries)';
  if (lon < 90.1) return '金牛座 (Taurus)';
  if (lon < 118.0) return '雙子座 (Gemini)';
  if (lon < 138.0) return '巨蟹座 (Cancer)';
  if (lon < 173.9) return '獅子座 (Leo)';
  if (lon < 217.8) return '室女座 (Virgo)';
  if (lon < 241.0) return '天秤座 (Libra)';
  if (lon < 247.6) return '天蠍座 (Scorpius)';
  if (lon < 266.2) return '蛇夫座 (Ophiuchus • 第13黃道星座)';
  if (lon < 299.7) return '人馬座 (Sagittarius)';
  if (lon < 327.5) return '摩羯座 (Capricornus)';
  if (lon < 351.6) return '寶瓶座 (Aquarius)';
  return '雙魚座 (Pisces)';
}

export function dateStrToJ2000Days(dateStr) {
  const parts = (dateStr || '2000-01-01').split('-').map(Number);
  const y = parts[0] || 2000;
  const m = parts[1] || 1;
  const d = parts[2] || 1;
  const utcMs = Date.UTC(y, m - 1, d, 12, 0, 0);
  const j2000Ms = Date.UTC(2000, 0, 1, 12, 0, 0);
  return (utcMs - j2000Ms) / 86400000;
}

export function j2000DaysToDateStr(j2000Days) {
  const ms = Date.UTC(2000, 0, 1, 12, 0, 0) + j2000Days * 86400000;
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computePlanetMeanAnomalyRad(sp, j2000Days) {
  const deg2rad = Math.PI / 180;
  const meanLonDeg = sp.L0 + (360 / sp.periodDays) * j2000Days;
  const Mdeg = (((meanLonDeg - sp.varpi) % 360) + 360) % 360;
  return Mdeg * deg2rad;
}

export function getMoonPhaseInfoFromJ2k(j2000Days) {
  const synodicMonth = 29.53058867;
  const moonAge = (((j2000Days - 5.2597) % synodicMonth) + synodicMonth) % synodicMonth;
  const phaseFrac = moonAge / synodicMonth;
  const illumPct = Math.round(((1 - Math.cos(phaseFrac * Math.PI * 2)) * 0.5) * 100);
  let moonPhaseName = '新月 🌑';
  if (phaseFrac < 0.03 || phaseFrac >= 0.97) moonPhaseName = '新月（朔）🌑';
  else if (phaseFrac < 0.22) moonPhaseName = '眉月 🌒';
  else if (phaseFrac < 0.28) moonPhaseName = '上弦月 🌓';
  else if (phaseFrac < 0.47) moonPhaseName = '盈凸月 🌔';
  else if (phaseFrac < 0.53) moonPhaseName = '滿月（望）🌕';
  else if (phaseFrac < 0.72) moonPhaseName = '虧凸月 🌖';
  else if (phaseFrac < 0.78) moonPhaseName = '下弦月 🌗';
  else moonPhaseName = '殘月 🌘';
  return { moonAge, phaseFrac, illumPct, moonPhaseName };
}

export function computeDateUniverse(dateStr) {
  const j2000Days = dateStrToJ2000Days(dateStr);
  const deg2rad = Math.PI / 180;
  const tmp = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
  const planetLongitudes = {};
  let earthLonDeg = 100.5;

  for (const sp of SOLAR_SYSTEM_DATA) {
    const M = computePlanetMeanAnomalyRad(sp, j2000Days);
    const E = solveKeplerE(M, sp.e);
    keplerPosition3D(sp.aVis, sp.e, E, sp.inc * deg2rad, sp.asc * deg2rad, sp.peri * deg2rad, tmp);
    const lonDeg = ((Math.atan2(-tmp.z, tmp.x) * 180 / Math.PI) % 360 + 360) % 360;
    planetLongitudes[sp.key] = lonDeg;
    if (sp.key === 'earth') earthLonDeg = lonDeg;
  }

  const sunLonDeg = (earthLonDeg + 180) % 360;
  const midnightLonDeg = earthLonDeg;
  const sunSignIdx = Math.floor(sunLonDeg / 30) % 12;
  const midnightSignIdx = Math.floor(midnightLonDeg / 30) % 12;
  const sunZodiac = ZODIAC_CONSTELLATIONS[sunSignIdx];
  const midnightZodiac = ZODIAC_CONSTELLATIONS[midnightSignIdx];
  const iauSunConst = getIauSunConstellation(sunLonDeg);
  const { moonAge, phaseFrac, illumPct, moonPhaseName } = getMoonPhaseInfoFromJ2k(j2000Days);

  const jd = (2451545.0 + j2000Days).toFixed(1);
  return {
    dateStr, j2000Days, jd, earthLonDeg, sunLonDeg, midnightLonDeg,
    sunSignIdx, midnightSignIdx, sunZodiac, midnightZodiac, iauSunConst,
    moonAge, phaseFrac, illumPct, moonPhaseName, planetLongitudes
  };
}

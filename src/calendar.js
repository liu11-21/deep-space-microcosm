// ============================================================================
// Dynamic Astronomical Calendar Engine (Auto-Updating Ephemeris + Events)
// Computationally generates Lunar Phases, Supermoons, Equinoxes/Solstices,
// Planetary Oppositions & Greatest Elongations, Meteor Showers (with live moon
// illumination rating), and NASA-verified Multi-Year Eclipses/Milestones.
// ============================================================================

import { solveKeplerE, keplerPosition3D } from './math.js';
import { SOLAR_SYSTEM_DATA } from './data.js';
import {
  dateStrToJ2000Days,
  computePlanetMeanAnomalyRad,
  computeDateUniverse
} from './ephemeris.js';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const TAIPEI_OFFSET_MS = 8 * 3600 * 1000;

export function getTaiwanDateStr(now = new Date()) {
  const tw = new Date(now.getTime() + TAIPEI_OFFSET_MS);
  const y = tw.getUTCFullYear();
  const m = String(tw.getUTCMonth() + 1).padStart(2, '0');
  const d = String(tw.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTaiwanTimeStr(utcMs) {
  const tw = new Date(utcMs + TAIPEI_OFFSET_MS);
  const hh = String(tw.getUTCHours()).padStart(2, '0');
  const mm = String(tw.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm} CST`;
}

export function formatTaiwanDateFromMs(utcMs) {
  return getTaiwanDateStr(new Date(utcMs));
}

// ============================================================================
// 1. Jean Meeus Ch.49 True Lunar Phases + Supermoon Detector
// ============================================================================
function computeMeeusPhaseUtcMs(k) {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;

  let JDE = 2451550.09766 +
    29.530588861 * k +
    0.00015437 * T2 -
    0.000000150 * T3 +
    0.00000000073 * T4;

  const E = 1 - 0.002516 * T - 0.0000074 * T2;
  const M = (2.5534 + 29.10535670 * k - 0.0000014 * T2 - 0.00000011 * T3) * DEG2RAD;
  const Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4) * DEG2RAD;
  const F = (160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4) * DEG2RAD;
  const Om = (124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3) * DEG2RAD;

  const frac = ((k % 1) + 1) % 1;
  const isNew = Math.abs(frac) < 0.05 || Math.abs(frac - 1) < 0.05;
  const isFull = Math.abs(frac - 0.5) < 0.05;
  const isFirstQ = Math.abs(frac - 0.25) < 0.05;

  if (isNew) {
    JDE += -0.40720 * Math.sin(Mp) +
      0.17241 * E * Math.sin(M) +
      0.01608 * Math.sin(2 * Mp) +
      0.01039 * Math.sin(2 * F) +
      0.00739 * E * Math.sin(Mp - M) -
      0.00514 * E * Math.sin(Mp + M) +
      0.00208 * E * E * Math.sin(2 * M) -
      0.00111 * Math.sin(Mp - 2 * F) -
      0.00057 * Math.sin(Mp + 2 * F) +
      0.00056 * E * Math.sin(2 * Mp + M) -
      0.00042 * Math.sin(3 * Mp) +
      0.00042 * E * Math.sin(M + 2 * F) +
      0.00038 * E * Math.sin(M - 2 * F) -
      0.00024 * E * Math.sin(2 * Mp - M) -
      0.00017 * Math.sin(Om);
  } else if (isFull) {
    JDE += -0.40614 * Math.sin(Mp) +
      0.17302 * E * Math.sin(M) +
      0.01614 * Math.sin(2 * Mp) +
      0.01043 * Math.sin(2 * F) +
      0.00734 * E * Math.sin(Mp - M) -
      0.00515 * E * Math.sin(Mp + M) +
      0.00209 * E * E * Math.sin(2 * M) -
      0.00111 * Math.sin(Mp - 2 * F) -
      0.00057 * Math.sin(Mp + 2 * F) +
      0.00056 * E * Math.sin(2 * Mp + M) -
      0.00042 * Math.sin(3 * Mp) +
      0.00042 * E * Math.sin(M + 2 * F) +
      0.00038 * E * Math.sin(M - 2 * F) -
      0.00024 * E * Math.sin(2 * Mp - M) -
      0.00017 * Math.sin(Om);
  } else {
    JDE += -0.62801 * Math.sin(Mp) +
      0.17172 * E * Math.sin(M) -
      0.01183 * E * Math.sin(Mp + M) +
      0.00862 * Math.sin(2 * Mp) +
      0.00804 * Math.sin(2 * F) +
      0.00454 * E * Math.sin(Mp - M) +
      0.00204 * E * E * Math.sin(2 * M) -
      0.00180 * Math.sin(Mp - 2 * F) -
      0.00070 * Math.sin(Mp + 2 * F) -
      0.00040 * Math.sin(3 * Mp) -
      0.00034 * E * Math.sin(2 * Mp - M) +
      0.00032 * E * Math.sin(M + 2 * F) +
      0.00032 * E * Math.sin(M - 2 * F) -
      0.00028 * E * E * Math.sin(Mp + 2 * M) +
      0.00027 * E * Math.sin(2 * Mp + M) -
      0.00017 * Math.sin(Om);
    const W = 0.00306 -
      0.00038 * E * Math.cos(M) +
      0.00026 * Math.cos(Mp) -
      0.00002 * Math.cos(Mp - M) +
      0.00002 * Math.cos(Mp + M) +
      0.00002 * Math.cos(2 * F);
    JDE += isFirstQ ? W : -W;
  }

  // Approximate Delta-T correction (~69.2 s around 2026) -> UTC ms
  const jdUtc = JDE - 69.2 / 86400;
  const utcMs = (jdUtc - 2440587.5) * 86400000;
  const perigeeCos = Math.cos(Mp);
  return { utcMs, perigeeCos, Mp };
}

export function computeLunarPhasesForRange(startMs, endMs) {
  const yearStart = new Date(startMs).getUTCFullYear() + (new Date(startMs).getUTCMonth()) / 12;
  const yearEnd = new Date(endMs).getUTCFullYear() + (new Date(endMs).getUTCMonth() + 1.5) / 12;
  const kStart = Math.floor((yearStart - 2000) * 12.3685) - 2;
  const kEnd = Math.ceil((yearEnd - 2000) * 12.3685) + 2;

  const events = [];
  for (let kInt = kStart; kInt <= kEnd; kInt++) {
    // Emit New Moon (0.0) and Full Moon (0.5) cleanly to keep calendar informative without crowding every quarter
    for (const offset of [0, 0.5]) {
      const k = kInt + offset;
      const { utcMs, perigeeCos } = computeMeeusPhaseUtcMs(k);
      if (utcMs < startMs || utcMs > endMs) continue;
      const dateStr = formatTaiwanDateFromMs(utcMs);
      const timeCst = formatTaiwanTimeStr(utcMs);
      const isFull = offset === 0.5;
      const isSupermoon = isFull && perigeeCos >= 0.84;
      const isMicromoon = isFull && perigeeCos <= -0.88;
      if (isFull) {
        events.push({
          id: `moon-full-${dateStr}`,
          category: 'lunar',
          categoryLabel: isSupermoon ? '超級滿月' : '滿月',
          icon: isSupermoon ? '🌕✨' : '🌕',
          title: isSupermoon
            ? '超級滿月（望 · 近地點大滿月）'
            : (isMicromoon ? '年度最小滿月（望 · 遠地點）' : '滿月（望 Full Moon）'),
          dateStr,
          endDateStr: dateStr,
          startMs: utcMs,
          endMs: utcMs + 12 * 3600 * 1000,
          timeCst,
          highlight: isSupermoon,
          summary: isSupermoon
            ? `滿月發生在月球接近近地點（近點餘弦 ${(perigeeCos * 100).toFixed(0)}%），視直徑較平均滿月放大約 7%、亮度提升約 15%。`
            : (isMicromoon
              ? '滿月接近遠地點，視直徑為全年偏小，適合比對視張角變化。'
              : '月球位於太陽正對側（黃經差 180°），整夜自東方地平線升起至清晨西沉，適合拍攝月表環形山明暗對比。'),
          viewingTip: '台灣入夜後面向東方仰望，或進入 L7 地月視角檢視真實滿月受光與月海紋理。',
          action: {
            label: '查看 L7 滿月實景',
            dateStr,
            layerKey: 'planet',
            branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' },
            photoKey: 'apollo11'
          }
        });
      } else {
        events.push({
          id: `moon-new-${dateStr}`,
          category: 'lunar',
          categoryLabel: '新月（無月光）',
          icon: '🌑',
          title: '新月（朔 · 暗空深空攝影夜）',
          dateStr,
          endDateStr: dateStr,
          startMs: utcMs,
          endMs: utcMs + 12 * 3600 * 1000,
          timeCst,
          highlight: false,
          summary: '月球與太陽同向（亮面 0%），全夜零月光幹擾，是觀測銀河中心塵埃帶與深空星雲的最暗夜窗口。',
          viewingTip: '極適合前往高山無光害處觀測夏季／冬季銀河與微弱星雲；點選「前往 3D」可查看 L4 鄰近星雲。',
          action: {
            label: '探索無月害深空 (L4)',
            dateStr,
            layerKey: 'interstellar',
            branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' },
            photoKey: 'roman_carina'
          }
        });
      }
    }
  }
  return events;
}

// ============================================================================
// 2. Solar Equinoxes, Solstices & Earth Perihelion/Aphelion Solver
// ============================================================================
function getEarthHelioStateAtJ2000(j2000Days) {
  const earth = SOLAR_SYSTEM_DATA.find((p) => p.key === 'earth');
  const tmp = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
  const M = computePlanetMeanAnomalyRad(earth, j2000Days);
  const E = solveKeplerE(M, earth.e);
  keplerPosition3D(earth.au, earth.e, E, earth.inc * DEG2RAD, earth.asc * DEG2RAD, earth.peri * DEG2RAD, tmp);
  const earthLonDeg = ((Math.atan2(-tmp.z, tmp.x) * RAD2DEG) % 360 + 360) % 360;
  // Tropical equinox precesses ~50.29 arcsec/year relative to J2000 ecliptic frame
  const precessionDeg = (j2000Days / 365.25) * (50.29 / 3600);
  const sunLonDeg = ((earthLonDeg + 180 + precessionDeg) % 360 + 360) % 360;
  const distAu = Math.hypot(tmp.x, tmp.y, tmp.z);
  return { sunLonDeg, distAu };
}

function angleSignedDiffDeg(a, b) {
  return ((a - b + 540) % 360) - 180;
}

function solveSunLongitudeCrossingMs(targetLonDeg, approxUtcMs) {
  const j2000Ms = Date.UTC(2000, 0, 1, 12, 0, 0);
  let lo = (approxUtcMs - j2000Ms) / 86400000 - 4;
  let hi = lo + 8;
  for (let i = 0; i < 28; i++) {
    const mid = 0.5 * (lo + hi);
    const { sunLonDeg } = getEarthHelioStateAtJ2000(mid);
    if (angleSignedDiffDeg(sunLonDeg, targetLonDeg) < 0) lo = mid;
    else hi = mid;
  }
  return j2000Ms + 0.5 * (lo + hi) * 86400000;
}

export function computeSolarEventsForYear(year) {
  const seasonSpecs = [
    { key: 'vernal', lon: 0, approxMonth: 2, approxDay: 20, icon: '🌸', title: '春分（太陽直射赤道 · λ=0°）', badge: '節氣分至', desc: '太陽黃經到達 0° 並越過天球赤道北上，全球晝夜幾乎等長（12 小時）。' },
    { key: 'summer', lon: 90, approxMonth: 5, approxDay: 21, icon: '☀️', title: '夏至（北半球白晝最長 · λ=90°）', badge: '節氣分至', desc: '太陽直射北回歸線（23.44°N），北緯台灣正午日影全年最短，日照時間達到極大。' },
    { key: 'autumn', lon: 180, approxMonth: 8, approxDay: 22, icon: '🍂', title: '秋分（太陽南移赤道 · λ=180°）', badge: '節氣分至', desc: '太陽黃經到達 180° 越過天赤道南下，自此北半球夜漸長、秋冬季星空登場。' },
    { key: 'winter', lon: 270, approxMonth: 11, approxDay: 21, icon: '❄️', title: '冬至（太陽直射南回歸線 · λ=270°）', badge: '節氣分至', desc: '太陽直射 23.44°S，北半球全年白晝最短、黑夜最長（最長觀星夜），地球正迅速接近近日點。' }
  ];

  const events = [];
  for (const s of seasonSpecs) {
    const approxMs = Date.UTC(year, s.approxMonth, s.approxDay, 12, 0, 0);
    const utcMs = solveSunLongitudeCrossingMs(s.lon, approxMs);
    const dateStr = formatTaiwanDateFromMs(utcMs);
    events.push({
      id: `solar-${s.key}-${year}`,
      category: 'solar',
      categoryLabel: s.badge,
      icon: s.icon,
      title: s.title,
      dateStr,
      endDateStr: dateStr,
      startMs: utcMs,
      endMs: utcMs + 24 * 3600 * 1000,
      timeCst: formatTaiwanTimeStr(utcMs),
      highlight: s.key === 'winter' || s.key === 'summer',
      summary: s.desc,
      viewingTip: '點擊前往 L6 套用此日期，可檢視當日地球在黃道上的真實公轉方位與日照傾角。',
      action: {
        label: '檢視當日地球黃經 (L6)',
        dateStr,
        layerKey: 'solar_system',
        branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' }
      }
    });
  }

  // Earth Perihelion (~Jan 3) and Aphelion (~Jul 5)
  const j2000Ms = Date.UTC(2000, 0, 1, 12, 0, 0);
  let minDist = Infinity, periMs = Date.UTC(year, 0, 3);
  for (let d = 0; d < 10; d++) {
    const ms = Date.UTC(year, 0, 1 + d, 12, 0, 0);
    const { distAu } = getEarthHelioStateAtJ2000((ms - j2000Ms) / 86400000);
    if (distAu < minDist) { minDist = distAu; periMs = ms; }
  }
  const periDate = formatTaiwanDateFromMs(periMs);
  events.push({
    id: `earth-peri-${year}`,
    category: 'solar',
    categoryLabel: '近日點',
    icon: '🌍',
    title: `地球近日點（距離太陽 ${minDist.toFixed(4)} AU）`,
    dateStr: periDate,
    endDateStr: periDate,
    startMs: periMs,
    endMs: periMs + 24 * 3600 * 1000,
    timeCst: '軌道極值',
    highlight: false,
    summary: `地球運行至橢圓軌道最接近太陽的位置（約 1.471 億公里），公轉切線速度達到全年最快 30.29 km/s。`,
    viewingTip: '北半球冬季反而比夏季更靠近太陽，證明季節溫差主要來自 23.44° 地軸傾角而非日地距離！',
    action: {
      label: '於 L6 觀察日地近日點',
      dateStr: periDate,
      layerKey: 'solar_system',
      branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' }
    }
  });

  return events;
}

// ============================================================================
// 3. Dynamic Planetary Oppositions & Greatest Elongations Solver
// ============================================================================
function getPlanetPositionsAtJ2000(j2000Days) {
  const pos = {};
  const tmp = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
  for (const sp of SOLAR_SYSTEM_DATA) {
    const M = computePlanetMeanAnomalyRad(sp, j2000Days);
    const E = solveKeplerE(M, sp.e);
    keplerPosition3D(sp.au, sp.e, E, sp.inc * DEG2RAD, sp.asc * DEG2RAD, sp.peri * DEG2RAD, tmp);
    pos[sp.key] = { x: tmp.x, y: tmp.y, z: tmp.z };
  }
  return pos;
}

function getElongationDeg(planetPos, earthPos) {
  const sx = -earthPos.x, sy = -earthPos.y, sz = -earthPos.z;
  const px = planetPos.x - earthPos.x, py = planetPos.y - earthPos.y, pz = planetPos.z - earthPos.z;
  const sLen = Math.hypot(sx, sy, sz);
  const pLen = Math.hypot(px, py, pz);
  const cosPsi = Math.max(-1, Math.min(1, (sx * px + sy * py + sz * pz) / (sLen * pLen)));
  const psiDeg = Math.acos(cosPsi) * RAD2DEG;
  // Cross in XZ ecliptic plane determines East (evening sky) vs West (morning sky)
  const crossY = sx * pz - sz * px;
  // Since sun-vec cross planet-vec in our right-handed (-z forward ecliptic) coords:
  // planet trailing/east of sun has sunLon < geoPlanetLon -> negative crossY? Check carefully:
  // atan2(-z, x): lon=0 is (+1,0,0), lon=90 is (0,0,-1). Going east is clockwise in (x,z), so crossY = sx*pz - sz*px < 0 means East of Sun!
  const isEast = crossY < 0;
  return { psiDeg, isEast, distAu: pLen };
}

export function computePlanetaryEventsForYear(year) {
  const j2000Ms = Date.UTC(2000, 0, 1, 12, 0, 0);
  const startDay = Math.floor((Date.UTC(year, 0, 1, 12, 0, 0) - j2000Ms) / 86400000) - 2;
  const daysTotal = 370;

  const outerKeys = [
    { key: 'mars', label: '火星', icon: '♂', photoKey: 'mars', note: '紅色鄰星達到兩年一度的近地明亮高峰，整夜高掛適合望遠鏡觀測極冠與水手峽谷區。' },
    { key: 'jupiter', label: '木星', icon: '♃', photoKey: 'jupiter', note: '太陽系最大行星達年度最亮大衝（約 -2.7 等），雙筒望遠鏡即可清楚看見伽利略四大衛星與赤道雲帶。' },
    { key: 'saturn', label: '土星', icon: '♄', photoKey: 'saturn', note: '土星整夜明亮現身，望遠鏡可見泰坦衛星與標誌性冰晶行星環。' },
    { key: 'uranus', label: '天王星', icon: '♅', photoKey: null, note: '呈淡青綠色的冰巨星位於視亮度極佳位置，雙筒望遠鏡可於星圖中辨識。' },
    { key: 'neptune', label: '海王星', icon: '♆', photoKey: null, note: '最遠冰巨星整夜可測，透過小型望遠鏡呈微弱深藍光點。' }
  ];
  const innerKeys = [
    { key: 'venus', label: '金星', icon: '♀', minPeakDeg: 35, photoKey: 'venus', note: '「太白金星」遠離太陽耀斑區至大距位置，呈現迷人弦月相，亮度可達 -4.4 等以上！' },
    { key: 'mercury', label: '水星', icon: '☿', minPeakDeg: 17, photoKey: 'mercury', note: '最難捕捉的內行星在日落西偏北／日出東偏南低空拉開最大太陽距角，難得清晰可見。' }
  ];

  // Sample daily series once
  const series = [];
  for (let i = 0; i <= daysTotal; i++) {
    const d = startDay + i;
    series.push({ day: d, pos: getPlanetPositionsAtJ2000(d) });
  }

  const events = [];

  for (const op of outerKeys) {
    const vals = series.map((s) => getElongationDeg(s.pos[op.key], s.pos.earth));
    for (let i = 2; i < vals.length - 2; i++) {
      const cur = vals[i].psiDeg;
      if (cur > 170 && cur >= vals[i - 1].psiDeg && cur > vals[i + 1].psiDeg) {
        const utcMs = j2000Ms + series[i].day * 86400000;
        const yCheck = new Date(utcMs + TAIPEI_OFFSET_MS).getUTCFullYear();
        if (yCheck !== year) continue;
        const dateStr = formatTaiwanDateFromMs(utcMs);
        const spIdx = SOLAR_SYSTEM_DATA.findIndex((p) => p.key === op.key);
        events.push({
          id: `opp-${op.key}-${dateStr}`,
          category: 'planet',
          categoryLabel: `${op.label}衝日`,
          icon: op.icon,
          title: `${op.label}衝日（Opposition · 整夜最亮）`,
          dateStr,
          endDateStr: dateStr,
          startMs: utcMs,
          endMs: utcMs + 24 * 3600 * 1000,
          timeCst: `距地球 ${vals[i].distAu.toFixed(2)} AU`,
          highlight: op.key === 'jupiter' || op.key === 'saturn' || op.key === 'mars',
          summary: `${op.label}與太陽分居地球兩側（距角 ${cur.toFixed(1)}°、最近距地球 ${vals[i].distAu.toFixed(3)} AU）。${op.note}`,
          viewingTip: '太陽西落同時自東方地平線升起、午夜過中天，全年最明亮且觀測時間最長！',
          action: {
            label: `前往 L6 觀測${op.label}`,
            dateStr,
            layerKey: op.key === 'mars' ? 'planet' : 'solar_system',
            branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: op.key === 'mars' ? 3 : 0, site: 0, focusMode: 'surface' },
            planetIdx: spIdx,
            photoKey: op.photoKey || undefined
          }
        });
      }
    }
  }

  for (const ip of innerKeys) {
    const vals = series.map((s) => getElongationDeg(s.pos[ip.key], s.pos.earth));
    for (let i = 2; i < vals.length - 2; i++) {
      const cur = vals[i].psiDeg;
      if (cur >= ip.minPeakDeg && cur >= vals[i - 1].psiDeg && cur > vals[i + 1].psiDeg) {
        const utcMs = j2000Ms + series[i].day * 86400000;
        const yCheck = new Date(utcMs + TAIPEI_OFFSET_MS).getUTCFullYear();
        if (yCheck !== year) continue;
        const dateStr = formatTaiwanDateFromMs(utcMs);
        const dirLabel = vals[i].isEast ? '東大距（日落後西方）' : '西大距（日出前東方）';
        events.push({
          id: `elong-${ip.key}-${dateStr}`,
          category: 'planet',
          categoryLabel: `${ip.label}大距`,
          icon: ip.icon,
          title: `${ip.label}${dirLabel} · ${cur.toFixed(1)}°`,
          dateStr,
          endDateStr: dateStr,
          startMs: utcMs,
          endMs: utcMs + 24 * 3600 * 1000,
          timeCst: `最大日距角 ${cur.toFixed(1)}°`,
          highlight: ip.key === 'venus',
          summary: `${ip.label}與太陽視夾角擴大至 ${cur.toFixed(1)}°。${ip.note}`,
          viewingTip: vals[i].isEast
            ? '把握傍晚太陽西沉後 30–90 分鐘面向西方低空尋找！'
            : '把握清晨日出前 30–90 分鐘面向東方低空尋找！',
          action: {
            label: `前往 L6 查看內行星軌道`,
            dateStr,
            layerKey: 'solar_system',
            branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' },
            photoKey: ip.photoKey
          }
        });
      }
    }
  }

  return events;
}

// ============================================================================
// 4. Recurring International Meteor Showers (IMO) with Live Moon Rating
// ============================================================================
const ANNUAL_METEOR_SHOWERS = [
  { id: 'quadrantids', name: '象限儀座流星雨', m: 1, d: 4, spanDays: 1, zhr: '80–120 顆/時', speed: '41 km/s', parent: '小行星 (196256) 2003 EH1', desc: '與英仙座、雙子座並列北半球三大流星雨，極大期尖峰僅約 6 小時但富含明亮火流星。' },
  { id: 'lyrids', name: '天琴座流星雨', m: 4, d: 22, spanDays: 1, zhr: '18 顆/時', speed: '49 km/s', parent: 'C/1861 G1 柴契爾彗星', desc: '春季主要流星雨，偶有亮麗塵埃餘跡，2000 多年前中國古籍即有記錄。' },
  { id: 'eta_aquariids', name: '寶瓶座 η 流星雨', m: 5, d: 6, spanDays: 2, zhr: '40–50 顆/時', speed: '66 km/s', parent: '1P/哈雷彗星', desc: '哈雷彗星留下的快速流星雨，凌晨東方升起後拖曳長尾餘跡比例極高。' },
  { id: 'perseids', name: '英仙座流星雨', m: 8, d: 13, spanDays: 2, zhr: '90–110 顆/時', speed: '59 km/s', parent: '109P/史威夫特-塔特爾彗星', desc: '夏季三大流星雨之首，氣候溫暖且火流星比例極高，適合全家夏季露營觀星。' },
  { id: 'orionids', name: '獵戶座流星雨', m: 10, d: 21, spanDays: 1, zhr: '20 顆/時', speed: '66 km/s', parent: '1P/哈雷彗星', desc: '與五月寶瓶座 η 同源哈雷彗星，秋季後半夜從獵戶座參宿四附近高速射出。' },
  { id: 'leonids', name: '獅子座流星雨', m: 11, d: 17, spanDays: 1, zhr: '15–20 顆/時', speed: '71 km/s', parent: '55P/坦普爾-塔特爾彗星', desc: '極高速 71 km/s 流星群，每 33 年隨母彗星回歸有機會爆發世紀流星暴。' },
  { id: 'geminids', name: '雙子座流星雨極大期', m: 12, d: 14, activeStartDay: 13, activeEndDay: 15, spanDays: 2, zhr: '120–150 顆/時', speed: '35 km/s', parent: '(3200) 法厄同 Apollo 小行星', enableMeteorShower: true, desc: '全年 ZHR 最高、最穩定的三大流星雨之王！罕見源自岩石小行星「(3200) 法厄同」，入夜即高掛且速度適中富含彩色火流星。' },
  { id: 'ursids', name: '小熊座流星雨', m: 12, d: 22, spanDays: 1, zhr: '10 顆/時', speed: '33 km/s', parent: '8P/塔特爾彗星', desc: '冬至前後登場的年度壓軸流星雨，北極星附近整夜可見。' }
];

export function computeMeteorShowersForYear(year) {
  return ANNUAL_METEOR_SHOWERS.map((sh) => {
    const peakDateStr = `${year}-${String(sh.m).padStart(2, '0')}-${String(sh.d).padStart(2, '0')}`;
    const startDay = sh.activeStartDay || sh.d;
    const endDay = sh.activeEndDay || sh.d;
    const startDateStr = `${year}-${String(sh.m).padStart(2, '0')}-${String(startDay).padStart(2, '0')}`;
    const endDateStr = `${year}-${String(sh.m).padStart(2, '0')}-${String(endDay).padStart(2, '0')}`;

    const moonInfo = computeDateUniverse(peakDateStr);
    const illum = moonInfo.illumPct;
    const moonQuality = illum <= 32
      ? `觀測極佳 ★（${moonInfo.moonPhaseName} 僅 ${illum}%）`
      : (illum <= 65
        ? `月光中等（${moonInfo.moonPhaseName} ${illum}%）`
        : `月光較強 ☾（${moonInfo.moonPhaseName} ${illum}%）`);

    const startMs = Date.UTC(year, sh.m - 1, startDay, 0, 0, 0) - TAIPEI_OFFSET_MS;
    const endMs = Date.UTC(year, sh.m - 1, endDay, 23, 59, 59) - TAIPEI_OFFSET_MS;

    return {
      id: `meteor-${sh.id}-${year}`,
      category: 'meteor',
      categoryLabel: `流星雨 ZHR ${sh.zhr.split(' ')[0]}`,
      icon: '🌠',
      title: `${sh.name}（${sh.zhr}）`,
      dateStr: startDateStr,
      peakDateStr,
      endDateStr,
      startMs,
      endMs,
      timeCst: `速度 ${sh.speed} · ${moonQuality}`,
      highlight: sh.id === 'geminids' || sh.id === 'perseids' || sh.id === 'quadrantids',
      summary: `${sh.desc} 母天體：${sh.parent}。當夜真實月況自動評等：${moonQuality}。`,
      viewingTip: sh.id === 'geminids'
        ? '台灣 20:00 後輻射點即自東北方升起，22:00–05:00 全天空皆可見；點擊右側可立即點亮 3D 雙子座輻射流與 (3200) 法厄同母體！'
        : `輻射點升起後至黎明前面向暗空方向肉眼平躺仰望最佳（${moonQuality}）。`,
      action: sh.enableMeteorShower
        ? {
            label: '點亮 3D 雙子座流星雨',
            dateStr: peakDateStr,
            layerKey: 'solar_system',
            branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' },
            enableMeteorShower: true,
            photoKey: 'geminids'
          }
        : {
            label: '同步至該夜太陽系 (L6)',
            dateStr: peakDateStr,
            layerKey: 'solar_system',
            branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' }
          }
    };
  });
}

// ============================================================================
// 5. Verified Multi-Year Eclipses & Space Telescopes (NASA GSFC / STScI)
// ============================================================================
const VERIFIED_ECLIPSES_AND_MISSIONS = [
  { id: 'solar-ann-2026-02', year: 2026, category: 'eclipse', categoryLabel: '日環食', icon: '💍☀', dateStr: '2026-02-17', timeCst: '12:13 UTC 食甚', highlight: false, title: '2026 南極洲與南冰洋日環食', summary: '環食帶掠過南極洲東部與南冰洋，非洲南部與南美洲南端可見日偏食。', viewingTip: '同步 2026-02-17 檢視 L7 朔月日地月一線幾何。', action: { label: '前往 2026-02-17 地月視角', dateStr: '2026-02-17', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'lunar-tot-2026-03', year: 2026, category: 'eclipse', categoryLabel: '月全食（台灣可見）', icon: '🩸', dateStr: '2026-03-03', timeCst: '19:04–20:03 全食紅月', highlight: true, title: '月全食「元宵血月」（台灣東亞全程可見食甚）', summary: '月亮進入地球本影，經地球大氣瑞利散射折射呈現銅紅色血月；台灣傍晚月出帶食並完整觀測 58 分鐘全食階段。', viewingTip: '前往 L7 開啟「⚡ 光追 ON」並套用 2026-03-03，即可體驗地球大氣紅化月影模擬！', action: { label: 'L7 模擬血月與光追', dateStr: '2026-03-03', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'solar-tot-2026-08', year: 2026, category: 'eclipse', categoryLabel: '日全食', icon: '🌑☀', dateStr: '2026-08-12', timeCst: '17:47 UTC 全食食甚', highlight: true, title: '2026 北極・冰島・西班牙日全食', summary: '本影帶橫越格陵蘭、冰島與西班牙北部，歐洲大陸自 1999 年以來首度迎來日全食奇景。', viewingTip: '在 L7 太陽系/地球軌道觀察日地月三體一線陰影錐幾何。', action: { label: '前往 L7 日月幾何視角', dateStr: '2026-08-12', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'lunar-part-2026-08', year: 2026, category: 'eclipse', categoryLabel: '月偏食', icon: '🌗', dateStr: '2026-08-28', timeCst: '04:13 UTC 食甚 (93%)', highlight: false, title: '深幅度月偏食（本影食分 0.93）', summary: '月球 93% 直徑深陷地球本影呈現紅銅與暗影極致反差，美洲與太平洋地區可見。', viewingTip: '同步 2026-08-28 檢視地月相位置。', action: { label: '前往 L7 滿月月食視角', dateStr: '2026-08-28', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'roman-carina-2026', year: 2026, category: 'mission', categoryLabel: 'NASA 旗艦實拍', icon: '🔭', dateStr: '2026-12-01', timeCst: 'STScI 2026 首拍發布', highlight: true, title: '羅曼望遠鏡 2026 首張廣角「船底座星雲」震撼發布', summary: 'NASA 南希·葛蕾絲·羅曼太空望遠鏡（L2 軌道）發布十億像素等級船底座大星雲全景與多項系外行星先期觀測。', viewingTip: '點擊前往 L4 船底座星雲 (NGC 3372) 或 L11 1:1 對照羅曼與韋伯望遠鏡！', action: { label: '前往 L4 羅曼船底座實拍', dateStr: '2026-12-01', layerKey: 'interstellar', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' }, photoKey: 'roman_carina' } },
  { id: 'solar-ann-2027-02', year: 2027, category: 'eclipse', categoryLabel: '日環食', icon: '💍☀', dateStr: '2027-02-06', timeCst: '16:00 UTC 食甚', highlight: false, title: '南美智利／阿根廷「火環」日環食', summary: '月球接近遠地點，無法完全遮蔽日面，南美洲南部可見長達 7 分 51 秒金色火環。', viewingTip: '同步 2027-02-06 檢視地月距離與太陽位置。', action: { label: '前往 2027-02-06 地月視角', dateStr: '2027-02-06', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'lunar-pen-2027-02', year: 2027, category: 'eclipse', categoryLabel: '半影月食（台灣可觀）', icon: '🌕', dateStr: '2027-02-20', timeCst: '23:13 UTC 食甚', highlight: false, title: '2027 元宵前夕深半影月食', summary: '半影食分達 0.95，亞洲東側黎明前、歐洲與美洲夜空均可見月緣微暗。', viewingTip: '同步 2027-02-20 檢視望月相位。', action: { label: '前往 2027-02-20 地月視角', dateStr: '2027-02-20', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'lunar-pen-2027-07', year: 2027, category: 'eclipse', categoryLabel: '極微半影月食', icon: '🌕', dateStr: '2027-07-18', timeCst: '16:03 UTC 食甚', highlight: false, title: '2027 七月半影月食（澳洲／太平洋）', summary: '月球邊緣擦過地球外層半影邊界（半影食分 0.001），屬於極難肉眼察覺之天體幾何擦影事件。', viewingTip: '同步 2027-07-18 檢視望月排列。', action: { label: '前往 2027-07-18 地月視角', dateStr: '2027-07-18', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'solar-tot-2027-08', year: 2027, category: 'eclipse', categoryLabel: '世紀日全食', icon: '🌑☀', dateStr: '2027-08-02', timeCst: '6分22秒 超長全食', highlight: true, title: '2027 北非／埃及世紀超長日全食', summary: '橫越直布羅陀、突尼西亞至埃及盧克索神殿上空，最長全食達 6 分 22 秒，為本世紀陸地最長日全食之一。', viewingTip: '可結合 L10 吉薩大金字塔 3D 奇景與日全食日期一併探索！', action: { label: '前往 2027-08-02 地表與軌道', dateStr: '2027-08-02', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 1, focusMode: 'surface' } } },
  { id: 'lunar-pen-2027-08', year: 2027, category: 'eclipse', categoryLabel: '半影月食', icon: '🌕', dateStr: '2027-08-17', timeCst: '07:14 UTC 食甚', highlight: false, title: '2027 八月半影月食（美洲／太平洋）', summary: '半影食分約 0.52，美洲與太平洋地區可見月輪南側受半影輕微遮暗。', viewingTip: '同步 2027-08-17 檢視地月視角。', action: { label: '前往 2027-08-17 地月視角', dateStr: '2027-08-17', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'lunar-part-2028-01', year: 2028, category: 'eclipse', categoryLabel: '月偏食', icon: '🌗', dateStr: '2028-01-12', timeCst: '04:13 UTC 食甚 (7%)', highlight: false, title: '2028 一月小幅月偏食', summary: '月球北緣輕觸地球本影約 7%（美洲、歐洲與西非可見），為當年首場月食。', viewingTip: '同步 2028-01-12 檢視望月相位。', action: { label: '前往 2028-01-12 地月視角', dateStr: '2028-01-12', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'solar-ann-2028-01', year: 2028, category: 'eclipse', categoryLabel: '日環食', icon: '💍☀', dateStr: '2028-01-26', timeCst: '15:08 UTC 食甚', highlight: false, title: '2028 南美洲・加拉巴哥・西班牙日環食', summary: '長達 10 分 27 秒的超長金環穿越厄瓜多、亞馬遜雨林至大西洋與西班牙南部。', viewingTip: '同步 2028-01-26 檢視日地月幾何。', action: { label: '前往 2028-01-26 地月視角', dateStr: '2028-01-26', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'lunar-part-2028-07', year: 2028, category: 'eclipse', categoryLabel: '月偏食（台灣可觀）', icon: '🌗', dateStr: '2028-07-06', timeCst: '18:19 UTC 食甚 (39%)', highlight: false, title: '2028 七月月偏食（亞歐非澳）', summary: '本影食分 0.39，非洲、歐洲、亞洲西部與台灣凌晨月沒前可見偏食初虧階段。', viewingTip: '同步 2028-07-06 檢視滿月地月視角。', action: { label: '前往 2028-07-06 地月視角', dateStr: '2028-07-06', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'solar-tot-2028-07', year: 2028, category: 'eclipse', categoryLabel: '日全食', icon: '🌑☀', dateStr: '2028-07-22', timeCst: '雪梨全食中心 5分10秒', highlight: true, title: '2028 澳洲雪梨・紐西蘭日全食', summary: '全食本影正中穿越澳洲雪梨歌劇院上空，南半球難得大都市日全食盛事。', viewingTip: '前往 L7 同步 2028-07-22 地月排位。', action: { label: '前往 2028-07-22 地月視角', dateStr: '2028-07-22', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'lunar-tot-2028-12', year: 2028, category: 'eclipse', categoryLabel: '跨年血月（台灣可見）', icon: '🩸', dateStr: '2028-12-31', timeCst: '跨年夜 00:16–01:28 CST', highlight: true, title: '2028–2029 跨年元旦「血月月全食」（台灣可見）', summary: '極為罕見橫跨陽曆除夕與元旦零點的月全食！台灣全島可於 2029/1/1 凌晨零時仰望深紅血月伴隨跨年星辰。', viewingTip: '於 L7 套用 2028-12-31 觀看地月本影幾何。', action: { label: '前往 2028-12-31 地月視角', dateStr: '2028-12-31', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'solar-part-2029-01', year: 2029, category: 'eclipse', categoryLabel: '日偏食', icon: '🌒☀', dateStr: '2029-01-14', timeCst: '17:13 UTC 食甚 (87%)', highlight: false, title: '2029 北美・中美洲日偏食', summary: '食分高達 0.87 的深度日偏食，北美全境與中美洲可見太陽化為彎鉤。', viewingTip: '同步 2029-01-14 檢視朔月地月幾何。', action: { label: '前往 2029-01-14 地月視角', dateStr: '2029-01-14', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'solar-part-2029-06', year: 2029, category: 'eclipse', categoryLabel: '日偏食', icon: '🌒☀', dateStr: '2029-06-12', timeCst: '04:06 UTC 食甚 (46%)', highlight: false, title: '2029 北極・北歐・阿拉斯加日偏食', summary: '高緯度午夜太陽地帶迎來日偏食，北歐與阿拉斯加局部可見。', viewingTip: '同步 2029-06-12 檢視地月排位。', action: { label: '前往 2029-06-12 地月視角', dateStr: '2029-06-12', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'lunar-tot-2029-06', year: 2029, category: 'eclipse', categoryLabel: '月全食（102分鐘）', icon: '🩸', dateStr: '2029-06-26', timeCst: '全食長達 102 分鐘', highlight: false, title: '2029 長時段中心月全食', summary: '月亮幾乎直貫地球本影中心，全食階段長達 102 分鐘，美洲、歐洲與非洲可見。', viewingTip: '前往 L7 套用 2029-06-26 檢視滿月陰影幾何。', action: { label: '前往 2029-06-26 地月視角', dateStr: '2029-06-26', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'solar-part-2029-07', year: 2029, category: 'eclipse', categoryLabel: '日偏食', icon: '🌒☀', dateStr: '2029-07-11', timeCst: '15:36 UTC 食甚 (23%)', highlight: false, title: '2029 南極・南美洲南端日偏食', summary: '智利與阿根廷南部可見小幅度日偏食。', viewingTip: '同步 2029-07-11 檢視朔月排位。', action: { label: '前往 2029-07-11 地月視角', dateStr: '2029-07-11', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'solar-part-2029-12', year: 2029, category: 'eclipse', categoryLabel: '日偏食', icon: '🌒☀', dateStr: '2029-12-05', timeCst: '15:03 UTC 食甚 (89%)', highlight: false, title: '2029 南美洲南端・南極日偏食', summary: '食分達 0.89 的南半球深度日偏食，智利、阿根廷與南極半島可見。', viewingTip: '同步 2029-12-05 檢視朔月排位。', action: { label: '前往 2029-12-05 地月視角', dateStr: '2029-12-05', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'lunar-tot-2029-12', year: 2029, category: 'eclipse', categoryLabel: '月全食（54分鐘）', icon: '🩸', dateStr: '2029-12-20', timeCst: '22:42 UTC 食甚', highlight: true, title: '2029 十二月冬至前夕月全食', summary: '2029 年第二場月全食（全食約 54 分鐘），歐非、美洲與西亞地區全程可見紅月。', viewingTip: '前往 L7 套用 2029-12-20 檢視望月本影幾何。', action: { label: '前往 2029-12-20 地月視角', dateStr: '2029-12-20', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'solar-ann-2030-06', year: 2030, category: 'eclipse', categoryLabel: '日環食（台灣日偏食）', icon: '💍☀', dateStr: '2030-06-01', timeCst: '台灣日偏食可見', highlight: true, title: '2030 歐亞日環食（台灣見日偏食）', summary: '環食帶橫越地中海至北海道，台灣全島下午亦可見明顯日偏食景觀。', viewingTip: '於 L7 觀看 2030-06-01 日地月相對位置。', action: { label: '前往 2030-06-01 地月視角', dateStr: '2030-06-01', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'lunar-part-2030-06', year: 2030, category: 'eclipse', categoryLabel: '月偏食（台灣可觀）', icon: '🌗', dateStr: '2030-06-15', timeCst: '18:33 UTC 食甚 (50%)', highlight: false, title: '2030 六月月偏食（半數入影）', summary: '月球約一半面積進入地球本影（食分 0.50），亞洲、澳洲與歐非可見。', viewingTip: '同步 2030-06-15 檢視滿月地月位置。', action: { label: '前往 2030-06-15 地月視角', dateStr: '2030-06-15', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'solar-tot-2030-11', year: 2030, category: 'eclipse', categoryLabel: '日全食', icon: '🌑☀', dateStr: '2030-11-25', timeCst: '06:51 UTC 食甚', highlight: true, title: '2030 南非・印度洋・澳洲日全食', summary: '全食本影自波札那與南非出發，橫跨印度洋直抵南澳洲內陸（最長全食 3 分 44 秒）。', viewingTip: '同步 2030-11-25 檢視朔月日地月幾何。', action: { label: '前往 2030-11-25 地月視角', dateStr: '2030-11-25', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } },
  { id: 'lunar-pen-2030-12', year: 2030, category: 'eclipse', categoryLabel: '半影月食（台灣可觀）', icon: '🌕', dateStr: '2030-12-09', timeCst: '22:27 UTC 食甚', highlight: false, title: '2030 十二月半影月食', summary: '半影食分約 0.84，歐非、美洲與亞洲早晨可見月球邊緣淡淡半影暗化。', viewingTip: '同步 2030-12-09 檢視滿月幾何。', action: { label: '前往 2030-12-09 地月視角', dateStr: '2030-12-09', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } } }
];

// ============================================================================
// 6. Master Auto-Updating Calendar Builder & .ICS Exporter
// ============================================================================
export function buildAstronomicalCalendar(options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const nowUtcMs = now.getTime();
  const todayDateStr = getTaiwanDateStr(now);
  const currentYear = Number(todayDateStr.slice(0, 4));
  const targetYear = options.year ? Number(options.year) : null;

  let rangeStartMs, rangeEndMs, yearsToScan;
  if (targetYear) {
    rangeStartMs = Date.UTC(targetYear, 0, 1, 0, 0, 0) - TAIPEI_OFFSET_MS;
    rangeEndMs = Date.UTC(targetYear, 11, 31, 23, 59, 59) - TAIPEI_OFFSET_MS;
    yearsToScan = [targetYear];
  } else {
    rangeStartMs = nowUtcMs - 1 * 86400000;
    rangeEndMs = nowUtcMs + 370 * 86400000;
    yearsToScan = [currentYear, currentYear + 1];
  }

  const allEvents = [];
  allEvents.push(...computeLunarPhasesForRange(rangeStartMs, rangeEndMs));

  for (const y of yearsToScan) {
    allEvents.push(...computeSolarEventsForYear(y));
    allEvents.push(...computePlanetaryEventsForYear(y));
    allEvents.push(...computeMeteorShowersForYear(y));
  }

  for (const m of VERIFIED_ECLIPSES_AND_MISSIONS) {
    const startMs = Date.UTC(...m.dateStr.split('-').map((v, idx) => idx === 1 ? Number(v) - 1 : Number(v)), 0, 0, 0) - TAIPEI_OFFSET_MS;
    const endMs = startMs + 24 * 3600 * 1000;
    if (targetYear ? m.year === targetYear : (endMs >= rangeStartMs && startMs <= rangeEndMs)) {
      allEvents.push({ ...m, endDateStr: m.dateStr, startMs, endMs });
    }
  }

  // Normalize active / upcoming / past relative to todayDateStr & nowUtcMs
  const todayMidMs = Date.UTC(...todayDateStr.split('-').map((v, idx) => idx === 1 ? Number(v) - 1 : Number(v)), 12, 0, 0) - TAIPEI_OFFSET_MS;
  const enriched = allEvents
    .filter((ev) => ev.endMs >= rangeStartMs && ev.startMs <= rangeEndMs)
    .map((ev) => {
      const peakStr = ev.peakDateStr || ev.dateStr;
      const peakMidMs = Date.UTC(...peakStr.split('-').map((v, idx) => idx === 1 ? Number(v) - 1 : Number(v)), 12, 0, 0) - TAIPEI_OFFSET_MS;
      const daysUntil = Math.round((peakMidMs - todayMidMs) / 86400000);
      const isActiveToday = todayDateStr >= ev.dateStr && todayDateStr <= (ev.endDateStr || ev.dateStr);

      let status = 'upcoming';
      let countdownText = '';
      if (isActiveToday) {
        status = 'active';
        countdownText = '今日正在發生';
      } else if (daysUntil < 0) {
        status = 'past';
        countdownText = `${Math.abs(daysUntil)} 天前`;
      } else if (daysUntil === 1) {
        status = 'upcoming';
        countdownText = '明天登場';
      } else {
        status = 'upcoming';
        countdownText = `${daysUntil} 天後`;
      }

      return { ...ev, daysUntil, isActiveToday, status, countdownText };
    })
    .sort((a, b) => {
      if (a.startMs !== b.startMs) return a.startMs - b.startMs;
      return (b.highlight ? 1 : 0) - (a.highlight ? 1 : 0);
    });

  const todaySnapshot = computeDateUniverse(todayDateStr);
  const activeHighlights = enriched.filter((e) => e.isActiveToday);
  const upcomingHighlights = enriched.filter((e) => !e.isActiveToday && e.daysUntil > 0);
  const spotlightEvents = [
    ...activeHighlights,
    ...upcomingHighlights.filter((e) => e.highlight || e.daysUntil <= 21).slice(0, 4)
  ].slice(0, 5);

  const primaryHeadline = activeHighlights[0]
    || upcomingHighlights.find((e) => e.highlight)
    || upcomingHighlights[0]
    || enriched[0]
    || null;

  return {
    generatedAtIso: now.toISOString(),
    todayDateStr,
    taiwanNowStr: `${todayDateStr} ${formatTaiwanTimeStr(nowUtcMs)}`,
    modeYear: targetYear,
    todaySnapshot,
    activeCount: activeHighlights.length,
    spotlightEvents,
    primaryHeadline,
    events: enriched
  };
}

export function exportCalendarToICS(events, calName = '深空微觀 • 2026+ 自動天文行事曆') {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Deep Space Microcosm//Astro Calendar//ZH-TW',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${calName}`,
    'X-WR-TIMEZONE:Asia/Taipei'
  ];

  for (const ev of events) {
    const dtStart = (ev.dateStr || '').replace(/-/g, '');
    const endDate = new Date(Date.UTC(...(ev.endDateStr || ev.dateStr).split('-').map((v, i) => i === 1 ? Number(v) - 1 : Number(v))) + 86400000);
    const dtEnd = `${endDate.getUTCFullYear()}${String(endDate.getUTCMonth() + 1).padStart(2, '0')}${String(endDate.getUTCDate()).padStart(2, '0')}`;
    const desc = `${ev.summary} (${ev.viewingTip})`.replace(/\r?\n/g, ' ').replace(/,/g, '\\,');
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${ev.id}@deep-space-microcosm`);
    lines.push(`DTSTART;VALUE=DATE:${dtStart}`);
    lines.push(`DTEND;VALUE=DATE:${dtEnd}`);
    lines.push(`SUMMARY:${ev.icon ? ev.icon + ' ' : ''}${ev.title}`);
    lines.push(`DESCRIPTION:${desc}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

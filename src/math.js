// ============================================================================
// Deterministic PRNG, Procedural Noise, Kepler Solver & Coordinate Utilities
// ============================================================================

export const OBLIQUITY_J2000_RAD = 23.4392911 * (Math.PI / 180);

export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function solveKeplerE(M, e) {
  let E = M + e * Math.sin(M);
  for (let iter = 0; iter < 5; iter++) {
    E -= (E - e * Math.sin(E) - M) / Math.max(1e-5, 1.0 - e * Math.cos(E));
  }
  return E;
}

export function keplerPosition3D(a, e, E, incRad, ascNodeRad, argPeriRad, outVec) {
  const b = a * Math.sqrt(Math.max(0.0001, 1.0 - e * e));
  const xOrb = a * (Math.cos(E) - e);
  const zOrb = b * Math.sin(E);
  const cosW = Math.cos(argPeriRad);
  const sinW = Math.sin(argPeriRad);
  const x1 = xOrb * cosW - zOrb * sinW;
  const z1 = xOrb * sinW + zOrb * cosW;
  const cosI = Math.cos(incRad);
  const sinI = Math.sin(incRad);
  const y2 = z1 * sinI;
  const z2 = z1 * cosI;
  const cosO = Math.cos(ascNodeRad);
  const sinO = Math.sin(ascNodeRad);
  const x = x1 * cosO - z2 * sinO;
  const z = -(x1 * sinO + z2 * cosO);
  if (outVec && typeof outVec.set === 'function') {
    return outVec.set(x, y2, z);
  }
  return { x, y: y2, z };
}

export class ProceduralNoise {
  constructor(seedInt) {
    const rand = mulberry32(seedInt);
    this.perm = new Uint8Array(512);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
  }

  fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  lerp(a, b, t) {
    return a + t * (b - a);
  }

  grad2(hash, x, y) {
    const h = hash & 7;
    const u = h < 4 ? x : y;
    const v = h < 4 ? y : x;
    return ((h & 1) ? -u : u) + ((h & 2) ? -2.0 * v : 2.0 * v);
  }

  noise2D(x, y) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = this.fade(xf);
    const v = this.fade(yf);
    const aa = this.perm[this.perm[X] + Y];
    const ab = this.perm[this.perm[X] + Y + 1];
    const ba = this.perm[this.perm[X + 1] + Y];
    const bb = this.perm[this.perm[X + 1] + Y + 1];
    return this.lerp(
      this.lerp(this.grad2(aa, xf, yf), this.grad2(ba, xf - 1, yf), u),
      this.lerp(this.grad2(ab, xf, yf - 1), this.grad2(bb, xf - 1, yf - 1), u),
      v
    ) * 0.45;
  }

  fbm2D(x, y, octaves = 5, lacunarity = 2.05, gain = 0.5) {
    let sum = 0, amp = 0.5, freq = 1.0, norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * this.noise2D(x * freq, y * freq);
      norm += amp;
      freq *= lacunarity;
      amp *= gain;
    }
    return sum / (norm || 1);
  }

  ridge2D(x, y, octaves = 5) {
    let sum = 0, amp = 0.5, freq = 1.0, weight = 1.0;
    for (let i = 0; i < octaves; i++) {
      let n = Math.max(0, 1.0 - Math.abs(this.noise2D(x * freq, y * freq) * 1.85));
      n *= n * weight;
      weight = Math.min(1.0, Math.max(0.0, n * 1.8));
      sum += n * amp;
      freq *= 2.12;
      amp *= 0.5;
    }
    return sum;
  }
}

export function formatScaleReadable(exp) {
  const meters = Math.pow(10, exp);
  const ly = meters / 9.4607e15;
  const au = meters / 1.4959787e11;
  const km = meters / 1000;
  if (ly >= 1e8) return (ly / 1e8).toFixed(1) + ' 億光年';
  if (ly >= 1e4) return (ly / 1e4).toFixed(1) + ' 萬光年';
  if (ly >= 0.1) return ly.toFixed(2) + ' 光年';
  if (au >= 0.05) return au.toFixed(2) + ' AU';
  if (km >= 1e4) return (km / 1e4).toFixed(2) + ' 萬公里';
  if (km >= 10) return Math.round(km).toLocaleString('zh-TW') + ' km';
  if (km >= 1.0) return km.toFixed(2) + ' km';
  if (meters >= 1.0) return meters.toFixed(meters >= 10 ? 1 : 2) + ' m';
  if (meters >= 1e-2) return (meters * 1e2).toFixed(1) + ' cm';
  if (meters >= 1e-3) return (meters * 1e3).toFixed(1) + ' mm';
  if (meters >= 1e-6) return (meters * 1e6).toFixed(1) + ' μm';
  if (meters >= 1e-9) return (meters * 1e9).toFixed(2) + ' nm';
  if (meters >= 1e-10) return (meters * 1e10).toFixed(2) + ' Å';
  if (meters >= 1e-12) return (meters * 1e12).toFixed(1) + ' pm';
  if (meters >= 1e-16) return (meters * 1e15).toFixed(2) + ' fm';
  return (meters / 1.616255e-35).toExponential(1) + ' ℓₚ';
}

const SUP_MAP = { '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻' };

export function formatSciNotation(exp) {
  let floorE = Math.floor(exp);
  let val = Math.pow(10, exp - floorE);
  let mantissa = val.toFixed(2);
  if (mantissa === '10.00') {
    mantissa = '1.00';
    floorE += 1;
  }
  return `${mantissa} × 10${String(floorE).split('').map(c => SUP_MAP[c] || c).join('')} m`;
}

export function blackbodyColor(kelvin, outColor) {
  const t = Math.max(0, Math.min(1, (kelvin - 2800) / 18000));
  let r, g, b;
  if (t < 0.25) {
    r = 1.0; g = 0.38 + t * 2.1; b = 0.18 + t * 1.4;
  } else if (t < 0.55) {
    const k = (t - 0.25) / 0.30;
    r = 1.0; g = 0.90 + k * 0.08; b = 0.53 + k * 0.45;
  } else {
    const k = (t - 0.55) / 0.45;
    r = 1.0 - k * 0.42; g = 0.98 - k * 0.16; b = 1.0;
  }
  if (outColor && typeof outColor.setRGB === 'function') return outColor.setRGB(r, g, b);
  if (typeof globalThis.THREE !== 'undefined') return new globalThis.THREE.Color().setRGB(r, g, b);
  return { r, g, b };
}

export function raDecToEclipticVec3(raHours, decDeg, radius, outVec) {
  const ra = (raHours / 24) * Math.PI * 2;
  const dec = decDeg * (Math.PI / 180);
  const sinB = Math.sin(dec) * Math.cos(OBLIQUITY_J2000_RAD) - Math.cos(dec) * Math.sin(OBLIQUITY_J2000_RAD) * Math.sin(ra);
  const beta = Math.asin(Math.max(-1, Math.min(1, sinB)));
  const lam = Math.atan2(
    Math.sin(ra) * Math.cos(OBLIQUITY_J2000_RAD) + Math.tan(dec) * Math.sin(OBLIQUITY_J2000_RAD),
    Math.cos(ra)
  );
  const x = radius * Math.cos(beta) * Math.cos(lam);
  const y = radius * Math.sin(beta);
  const z = -radius * Math.cos(beta) * Math.sin(lam);
  if (outVec && typeof outVec.set === 'function') return outVec.set(x, y, z);
  if (typeof globalThis.THREE !== 'undefined') return new globalThis.THREE.Vector3(x, y, z);
  return { x, y, z };
}

export function computeHabitableZoneAU(lumSolar, teffK = 5772) {
  const L = Math.max(1e-6, lumSolar || 1);
  const t = Math.max(-3500, Math.min(2500, (teffK || 5772) - 5780));
  // Kopparapu et al. (2013) moist/runaway greenhouse inner edge & maximum greenhouse outer edge
  const sIn = Math.max(0.55, 1.014 + 8.177e-5 * t + 1.706e-9 * t * t);
  const sOut = Math.max(0.20, 0.3438 + 5.894e-5 * t + 1.656e-9 * t * t);
  const innerAu = Math.sqrt(L / sIn);
  const outerAu = Math.sqrt(L / sOut);
  return { innerAu, outerAu };
}

export function interpolateVisualAuRadius(au, refBodies, starVisRad = 2.5) {
  if (!refBodies || refBodies.length === 0) return starVisRad + au * 4;
  const sorted = [...refBodies]
    .filter((b) => Number.isFinite(b.au) && Number.isFinite(b.aVis))
    .sort((a, b) => a.au - b.au);
  if (sorted.length === 0) return starVisRad + au * 4;
  if (au <= sorted[0].au) {
    const frac = Math.max(0, au / Math.max(1e-6, sorted[0].au));
    return starVisRad + 0.6 + frac * Math.max(0.5, sorted[0].aVis - (starVisRad + 0.6));
  }
  for (let i = 1; i < sorted.length; i++) {
    if (au <= sorted[i].au) {
      const span = Math.max(1e-6, sorted[i].au - sorted[i - 1].au);
      const t = (au - sorted[i - 1].au) / span;
      return sorted[i - 1].aVis + t * (sorted[i].aVis - sorted[i - 1].aVis);
    }
  }
  const last = sorted[sorted.length - 1];
  const prev = sorted.length > 1 ? sorted[sorted.length - 2] : { au: 0, aVis: starVisRad };
  const slope = (last.aVis - prev.aVis) / Math.max(1e-6, last.au - prev.au);
  return last.aVis + (au - last.au) * Math.min(slope, 8.0);
}


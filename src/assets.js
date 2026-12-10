// ============================================================================
// Lazy Asset Loader, Procedural Textures, LRU Tile Cache & Live CelesTrak Sync
// ============================================================================

import { hashString, mulberry32 } from './math.js';
import { ASSET_PATHS, REAL_PLANET_ASSET_KEY, EARTH_SATELLITES_NORAD } from './data.js';

export let GLOW_TEX = null;
export let WARM_GLOW_TEX = null;
export let DUST_TEX = null;

export function initSharedParticleTextures() {
  if (!GLOW_TEX) GLOW_TEX = createGlowTexture();
  if (!WARM_GLOW_TEX) WARM_GLOW_TEX = createGlowTexture('rgba(255,252,240,1)', 'rgba(251,191,36,0.42)');
  if (!DUST_TEX) DUST_TEX = createDustTexture();
}

export function createGlowTexture(innerColor = 'rgba(255,255,255,1)', midColor = 'rgba(125,211,252,0.45)') {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.24, midColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function createDustTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(12, 7, 5, 0.85)');
  grad.addColorStop(0.45, 'rgba(22, 12, 8, 0.42)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function createPlanetSurfaceTex(planetKey, customSeedStr = '') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  const rand = mulberry32(hashString('PLANET-' + planetKey + '-' + customSeedStr));

  if (planetKey === 'mercury') {
    ctx.fillStyle = '#8b8a88';
    ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = `rgba(${100 + Math.floor(rand() * 65)},${98 + Math.floor(rand() * 62)},${95 + Math.floor(rand() * 60)},0.5)`;
      ctx.beginPath();
      ctx.arc(rand() * 256, rand() * 128, 1.5 + rand() * 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(215,212,205,0.28)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  } else if (planetKey === 'venus') {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#c8a66e'); grad.addColorStop(0.3, '#e5c994');
    grad.addColorStop(0.55, '#d6af6c'); grad.addColorStop(0.8, '#e8cd97'); grad.addColorStop(1, '#ba955a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 3) {
      ctx.strokeStyle = `rgba(255,244,218,${0.08 + rand() * 0.16})`;
      ctx.lineWidth = 2 + rand() * 3;
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 16) {
        const yy = y + Math.sin(x * 0.05 + y * 0.1) * 4;
        if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  } else if (planetKey === 'earth') {
    ctx.fillStyle = '#0f3b73';
    ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = rand() > 0.35 ? '#2e6b38' : '#b89f6e';
      ctx.beginPath();
      ctx.ellipse(rand() * 256, 18 + rand() * 92, 10 + rand() * 28, 6 + rand() * 16, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#eef6ff';
    ctx.fillRect(0, 0, 256, 9);
    ctx.fillRect(0, 119, 256, 9);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = `rgba(245,250,255,${0.25 + rand() * 0.4})`;
      ctx.beginPath();
      ctx.ellipse(rand() * 256, rand() * 128, 12 + rand() * 34, 2 + rand() * 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (planetKey === 'mars') {
    ctx.fillStyle = '#b95331';
    ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(95,38,22,0.35)' : 'rgba(225,138,94,0.32)';
      ctx.beginPath();
      ctx.ellipse(rand() * 256, rand() * 128, 8 + rand() * 26, 4 + rand() * 12, rand(), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2f5fa';
    ctx.fillRect(0, 0, 256, 6);
    ctx.fillRect(0, 122, 256, 6);
  } else if (planetKey === 'jupiter') {
    const bands = ['#c9b296','#a87654','#e2d2bc','#b57d52','#d8c2a5','#995f3c','#e5d6c3','#b98258','#c8b093'];
    for (let y = 0; y < 128; y++) {
      ctx.fillStyle = bands[Math.floor((y / 128) * bands.length) % bands.length];
      ctx.fillRect(0, y, 256, 1.5);
    }
    for (let y = 4; y < 124; y += 5) {
      ctx.strokeStyle = `rgba(255,245,230,${0.12 + rand() * 0.15})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 12) {
        const yy = y + Math.sin(x * 0.08 + y * 0.2) * 2.2;
        if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.fillStyle = '#c85232';
    ctx.beginPath();
    ctx.ellipse(148, 82, 16, 9, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f0cba8';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (planetKey === 'saturn') {
    const bands = ['#d8c49a','#cbb282','#e8d8b2','#bfa474','#e2d1aa','#c6ab7c','#dfcca3'];
    for (let y = 0; y < 128; y++) {
      ctx.fillStyle = bands[Math.floor((y / 128) * bands.length) % bands.length];
      ctx.fillRect(0, y, 256, 1.5);
    }
  } else if (planetKey === 'uranus') {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#a5e5ee'); grad.addColorStop(0.5, '#72c8d8'); grad.addColorStop(1, '#9adfe8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
  } else if (planetKey === 'neptune') {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#2a56b8'); grad.addColorStop(0.45, '#3b73e8');
    grad.addColorStop(0.7, '#2247a8'); grad.addColorStop(1, '#3162cc');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = 'rgba(18,32,85,0.55)';
    ctx.beginPath();
    ctx.ellipse(110, 74, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(205,232,255,0.35)';
    ctx.fillRect(40, 44, 90, 3);
    ctx.fillRect(130, 86, 75, 2.5);
  } else if (planetKey === 'pluto') {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#c7b29c'); grad.addColorStop(0.5, '#b69076'); grad.addColorStop(1, '#c4ad98');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#4e271d';
    ctx.beginPath();
    ctx.ellipse(92, 74, 48, 18, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eee3d3';
    ctx.beginPath();
    ctx.ellipse(158, 66, 26, 20, -0.2, 0, Math.PI * 2);
    ctx.ellipse(174, 64, 16, 14, 0.3, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(90,55,40,${0.12 + rand() * 0.16})`;
      ctx.beginPath();
      ctx.arc(rand() * 256, rand() * 128, 2 + rand() * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (planetKey === 'lava') {
    ctx.fillStyle = '#261412';
    ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 45; i++) {
      ctx.strokeStyle = `rgba(255, ${85 + Math.floor(rand() * 110)}, 25, ${0.45 + rand() * 0.5})`;
      ctx.lineWidth = 1.2 + rand() * 2.8;
      ctx.beginPath();
      let x = rand() * 256, y = rand() * 128;
      ctx.moveTo(x, y);
      for (let s = 0; s < 4; s++) { x += (rand() - 0.5) * 48; y += (rand() - 0.5) * 28; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  } else if (planetKey === 'gas_exo') {
    const hueBase = Math.floor(rand() * 360);
    for (let y = 0; y < 128; y += 2) {
      const l = 34 + Math.sin(y * 0.14 + rand() * 0.4) * 18 + (rand() - 0.5) * 10;
      ctx.fillStyle = `hsl(${(hueBase + Math.sin(y * 0.08) * 26 + 360) % 360}, ${42 + Math.floor(rand() * 26)}%, ${Math.max(18, Math.min(76, l))}%)`;
      ctx.fillRect(0, y, 256, 2.5);
    }
  } else if (planetKey === 'ice_world') {
    ctx.fillStyle = '#b9d8eb';
    ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 55; i++) {
      ctx.strokeStyle = `rgba(60, 115, 165, ${0.25 + rand() * 0.4})`;
      ctx.lineWidth = 1 + rand() * 1.6;
      ctx.beginPath();
      ctx.moveTo(rand() * 256, rand() * 128);
      ctx.lineTo(rand() * 256, rand() * 128);
      ctx.stroke();
    }
  } else {
    const oceanH = Math.floor(rand() * 360);
    const landH = (oceanH + 80 + Math.floor(rand() * 140)) % 360;
    ctx.fillStyle = `hsl(${oceanH}, 52%, 24%)`;
    ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = `hsl(${landH}, ${36 + Math.floor(rand() * 25)}%, ${34 + Math.floor(rand() * 22)}%)`;
      ctx.beginPath();
      ctx.ellipse(rand() * 256, 14 + rand() * 100, 10 + rand() * 32, 6 + rand() * 18, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(240, 248, 255, ${0.18 + rand() * 0.35})`;
      ctx.beginPath();
      ctx.ellipse(rand() * 256, rand() * 128, 12 + rand() * 30, 2 + rand() * 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function createSaturnRingTex(tintHue = null) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 16;
  const ctx = c.getContext('2d');
  for (let x = 0; x < 256; x++) {
    const t = x / 255;
    let alpha = 0, col = [220, 200, 165];
    if (t > 0.08 && t < 0.24) { alpha = 0.28; col = [175, 162, 145]; }
    else if (t >= 0.24 && t < 0.60) { alpha = 0.85 - Math.abs(t - 0.42) * 0.6; col = [232, 212, 175]; }
    else if (t >= 0.60 && t < 0.67) { alpha = 0.06; col = [40, 36, 30]; }
    else if (t >= 0.67 && t < 0.94) { alpha = 0.62; col = [208, 192, 164]; }
    const ripple = 0.86 + 0.14 * Math.sin(x * 1.35);
    if (tintHue !== null) ctx.fillStyle = `hsla(${tintHue}, 45%, ${Math.round(62 * ripple)}%, ${alpha})`;
    else ctx.fillStyle = `rgba(${Math.round(col[0] * ripple)},${Math.round(col[1] * ripple)},${Math.round(col[2] * ripple)},${alpha})`;
    ctx.fillRect(x, 0, 1, 16);
  }
  return new THREE.CanvasTexture(c);
}

// --- Lazy Texture & DEM Cache (loaded on demand per layer branch!) ---
const assetTexCache = new Map();
const assetDemCache = new Map();

export function getAssetTexture(key, onReady) {
  const existing = assetTexCache.get(key);
  if (existing) {
    if (existing.ready && onReady) onReady(existing.tex);
    else if (onReady) existing.callbacks.push(onReady);
    return existing.tex;
  }
  const img = new Image();
  img.decoding = 'async';
  const tex = new THREE.Texture(img);
  tex.anisotropy = 2;
  const entry = { tex, ready: false, callbacks: onReady ? [onReady] : [] };
  assetTexCache.set(key, entry);
  const finalize = () => {
    if (entry.ready) return;
    tex.needsUpdate = true;
    entry.ready = true;
    for (const cb of entry.callbacks) cb(tex);
    entry.callbacks.length = 0;
  };
  img.onload = () => {
    if (typeof img.decode === 'function') img.decode().then(finalize, finalize);
    else finalize();
  };
  img.src = ASSET_PATHS[key] || '';
  return tex;
}

export function decodeDemAsset(key, onReady) {
  const existing = assetDemCache.get(key);
  if (existing) {
    if (existing.data) onReady(existing.data);
    else existing.callbacks.push(onReady);
    return;
  }
  const entry = { data: null, callbacks: [onReady] };
  assetDemCache.set(key, entry);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, img.width, img.height).data;
    const gray = new Uint8Array(img.width * img.height);
    for (let i = 0; i < gray.length; i++) gray[i] = data[i * 4];
    const obj = { width: img.width, height: img.height, data: gray };
    entry.data = obj;
    for (const cb of entry.callbacks) cb(obj);
    entry.callbacks.length = 0;
  };
  img.src = ASSET_PATHS[key] || '';
}

let solarPreloaded = false;
export function preloadSolarTextures() {
  if (solarPreloaded) return;
  solarPreloaded = true;
  Object.values(REAL_PLANET_ASSET_KEY).forEach((assetKey) => getAssetTexture(assetKey));
}

let earthPreloaded = false;
export function preloadEarthTextures() {
  if (earthPreloaded) return;
  earthPreloaded = true;
  ['earth_day', 'earth_night', 'earth_bump', 'earth_water', 'planet_moon'].forEach((k) => getAssetTexture(k));
  decodeDemAsset('taiwan_dem', () => {});
}

// --- LRU-Bounded Global Earth Satellite & SRTM DEM Cache (max 12 entries) ---
const MAX_GLOBAL_CACHE = 12;
const globalSatCache = new Map();
const globalDemCache = new Map();

function touchLru(map, key, val) {
  if (map.has(key)) map.delete(key);
  map.set(key, val);
  while (map.size > MAX_GLOBAL_CACHE) {
    const oldestKey = map.keys().next().value;
    const oldest = map.get(oldestKey);
    map.delete(oldestKey);
    if (oldest && oldest.tex && typeof oldest.tex.dispose === 'function') {
      oldest.tex.dispose();
    }
  }
}

function latLonToTileFloat(lat, lon, z) {
  const latRad = Math.max(-85, Math.min(85, lat)) * (Math.PI / 180);
  const n = Math.pow(2, z);
  const x = ((lon + 180) / 360) * n;
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
}

function buildOfflineNasaCropTexture(lat, lon, spanDeg, assetKey = 'earth_day') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#092344';
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  const img = new Image();
  img.onload = () => {
    const uCenter = (lon + 180) / 360;
    const vCenter = (90 - lat) / 180;
    const uHalf = Math.min(0.48, (spanDeg / 360) * 0.5);
    const vHalf = Math.min(0.48, (spanDeg / 180) * 0.5);
    const sx = Math.max(0, (uCenter - uHalf) * img.width);
    const sy = Math.max(0, (vCenter - vHalf) * img.height);
    const sw = Math.max(8, Math.min(img.width - sx, uHalf * 2 * img.width));
    const sh = Math.max(8, Math.min(img.height - sy, vHalf * 2 * img.height));
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 512, 512);
    tex.needsUpdate = true;
  };
  img.src = ASSET_PATHS[assetKey] || '';
  return { canvas: c, ctx, tex };
}

export function requestGlobalEarthSatTexture(lat, lon, z, spanDeg, onLiveUpgrade, onLiveFail) {
  const cacheKey = `${lat.toFixed(2)}_${lon.toFixed(2)}_z${z}`;
  const cached = globalSatCache.get(cacheKey);
  if (cached && (cached.liveReady || cached.loading)) {
    touchLru(globalSatCache, cacheKey, cached);
    if (cached.liveReady && onLiveUpgrade) onLiveUpgrade(cached.tex);
    return cached.tex;
  }

  const { ctx, tex } = cached
    ? { ctx: cached.ctx, tex: cached.tex }
    : buildOfflineNasaCropTexture(lat, lon, spanDeg, 'earth_day');

  const entry = { tex, ctx, liveReady: false, loading: true };
  touchLru(globalSatCache, cacheKey, entry);

  const { x: cx, y: cy } = latLonToTileFloat(lat, lon, z);
  const nTiles = Math.pow(2, z);
  const tx0 = Math.floor(cx) - 1;
  const ty0 = Math.floor(cy) - 1;
  const stitch = document.createElement('canvas');
  stitch.width = 768;
  stitch.height = 768;
  const sctx = stitch.getContext('2d');
  let okCount = 0;
  let doneCount = 0;

  const finishTile = () => {
    if (doneCount < 9) return;
    entry.loading = false;
    if (okCount >= 5) {
      const pxCx = (cx - tx0) * 256;
      const pxCy = (cy - ty0) * 256;
      const half = 256;
      ctx.drawImage(stitch, pxCx - half, pxCy - half, half * 2, half * 2, 0, 0, 512, 512);
      tex.needsUpdate = true;
      entry.liveReady = true;
      if (onLiveUpgrade) onLiveUpgrade(tex);
    } else if (onLiveFail) {
      onLiveFail();
    }
  };

  for (let dy = 0; dy < 3; dy++) {
    for (let dx = 0; dx < 3; dx++) {
      const tx = ((tx0 + dx) % nTiles + nTiles) % nTiles;
      const ty = Math.max(0, Math.min(nTiles - 1, ty0 + dy));
      const tileImg = new Image();
      tileImg.crossOrigin = 'anonymous';
      tileImg.onload = () => {
        sctx.drawImage(tileImg, dx * 256, dy * 256);
        okCount++;
        doneCount++;
        finishTile();
      };
      tileImg.onerror = () => {
        doneCount++;
        finishTile();
      };
      tileImg.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${ty}/${tx}`;
    }
  }
  return tex;
}

export function requestGlobalEarthDem(lat, lon, z, spanDeg, onDemReady) {
  const cacheKey = `dem_${lat.toFixed(2)}_${lon.toFixed(2)}_z${z}`;
  const cached = globalDemCache.get(cacheKey);
  if (cached) {
    touchLru(globalDemCache, cacheKey, cached);
    onDemReady(cached);
    return;
  }

  const bumpImg = new Image();
  bumpImg.onload = () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const uCenter = (lon + 180) / 360;
    const vCenter = (90 - lat) / 180;
    const uHalf = Math.min(0.48, (spanDeg / 360) * 0.5);
    const vHalf = Math.min(0.48, (spanDeg / 180) * 0.5);
    const sx = Math.max(0, (uCenter - uHalf) * bumpImg.width);
    const sy = Math.max(0, (vCenter - vHalf) * bumpImg.height);
    const sw = Math.max(4, Math.min(bumpImg.width - sx, uHalf * 2 * bumpImg.width));
    const sh = Math.max(4, Math.min(bumpImg.height - sy, vHalf * 2 * bumpImg.height));
    ctx.drawImage(bumpImg, sx, sy, sw, sh, 0, 0, 128, 128);
    const d = ctx.getImageData(0, 0, 128, 128).data;
    const meters = new Float32Array(128 * 128);
    for (let i = 0; i < meters.length; i++) meters[i] = (d[i * 4] / 255.0) * 5200 - 200;
    onDemReady({ width: 128, height: 128, meters, source: 'NASA Global DEM' });
  };
  bumpImg.src = ASSET_PATHS.earth_bump;

  const { x: cx, y: cy } = latLonToTileFloat(lat, lon, z);
  const nTiles = Math.pow(2, z);
  const tx0 = Math.floor(cx) - 1;
  const ty0 = Math.floor(cy) - 1;
  const stitch = document.createElement('canvas');
  stitch.width = 768;
  stitch.height = 768;
  const sctx = stitch.getContext('2d');
  let okCount = 0;
  let doneCount = 0;

  const finishTile = () => {
    if (doneCount === 9 && okCount >= 5) {
      const outC = document.createElement('canvas');
      outC.width = 160;
      outC.height = 160;
      const octx = outC.getContext('2d');
      const pxCx = (cx - tx0) * 256;
      const pxCy = (cy - ty0) * 256;
      octx.drawImage(stitch, pxCx - 256, pxCy - 256, 512, 512, 0, 0, 160, 160);
      const raw = octx.getImageData(0, 0, 160, 160).data;
      const meters = new Float32Array(160 * 160);
      for (let i = 0; i < meters.length; i++) {
        meters[i] = (raw[i * 4] * 256 + raw[i * 4 + 1] + raw[i * 4 + 2] / 256) - 32768;
      }
      const res = { width: 160, height: 160, meters, source: 'AWS SRTM Live DEM' };
      touchLru(globalDemCache, cacheKey, res);
      onDemReady(res);
    }
  };

  for (let dy = 0; dy < 3; dy++) {
    for (let dx = 0; dx < 3; dx++) {
      const tx = ((tx0 + dx) % nTiles + nTiles) % nTiles;
      const ty = Math.max(0, Math.min(nTiles - 1, ty0 + dy));
      const tileImg = new Image();
      tileImg.crossOrigin = 'anonymous';
      tileImg.onload = () => {
        sctx.drawImage(tileImg, dx * 256, dy * 256);
        okCount++;
        doneCount++;
        finishTile();
      };
      tileImg.onerror = () => {
        doneCount++;
      };
      tileImg.src = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${tx}/${ty}.png`;
    }
  }
}

// --- Expanded Live CelesTrak GP Orbital Elements Sync ---
let liveSatSynced = false;
export function trySyncLiveCelesTrak() {
  if (liveSatSynced || typeof fetch === 'undefined') return;
  liveSatSynced = true;
  const groups = [...new Set(EARTH_SATELLITES_NORAD.map((s) => s.celestrakGroup).filter(Boolean))];
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;

  Promise.allSettled(
    groups.map((grp) =>
      fetch(`https://celestrak.org/NORAD/elements/gp.php?GROUP=${encodeURIComponent(grp)}&FORMAT=json`, controller ? { signal: controller.signal } : undefined)
        .then((r) => (r.ok ? r.json() : null))
        .then((arr) => {
          if (!Array.isArray(arr)) return;
          for (const gp of arr) {
            const match = EARTH_SATELLITES_NORAD.find((s) => s.catnr === Number(gp.NORAD_CAT_ID));
            if (match) {
              match.mm = Number(gp.MEAN_MOTION) || match.mm;
              match.inc = Number(gp.INCLINATION) || match.inc;
              match.raan = Number(gp.RA_OF_ASC_NODE) || match.raan;
              match.argp = Number(gp.ARG_OF_PERICENTER) || match.argp;
              match.M0 = Number(gp.MEAN_ANOMALY) || match.M0;
              match.epoch = gp.EPOCH || match.epoch;
              match.periodMin = Math.round((1440 / match.mm) * 100) / 100;
            }
          }
        })
    )
  ).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

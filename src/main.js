// ============================================================================
// Deep Space Microcosm — Main Engine, HUD Controller & Input Bindings
// ============================================================================

import {
  formatScaleReadable,
  formatSciNotation
} from './math.js';
import {
  ASSET_PATHS,
  SITE_PHOTO_KEY,
  SAT_PHOTO_KEY,
  SUPERCLUSTERS,
  ZODIAC_CONSTELLATIONS,
  EARTH_SATELLITES_NORAD,
  EARTH_SITES,
  LAYERS,
  MIN_EXP,
  MAX_EXP,
  TIME_PRESETS,
  formatTimeMultiplier
} from './data.js';
import {
  getTodayDateStr,
  dateStrToJ2000Days,
  j2000DaysToDateStr,
  computeDateUniverse
} from './ephemeris.js';
import { CosmicAudioSynth } from './audio.js';
import {
  GLOW_TEX,
  initSharedParticleTextures
} from './assets.js';
import {
  getActiveSupercluster,
  isLaniakeaBranch,
  getBlackHoleType,
  isBlackHoleBranch,
  isSolarSystemBranch,
  getActiveSolarPlanet,
  isRealEarthBranch,
  getActiveEarthSite,
  isRealTaiwanBranch,
  isWorldWonderBranch,
  buildDeepSpaceSkybox,
  buildL1CosmicWeb,
  buildL2Galaxy,
  buildL3StarSystem,
  buildL4Planet,
  buildOceanPlaneLayer,
  buildL7Surface
} from './layers.js';

(function () {
  'use strict';

  let renderer, scene, camera, skybox, globalDirLight;
  let landingClouds = null, landingCloudMats = [];
  let animFrameId = null, runtimeErrorCount = 0, lastRaycastTime = 0;
  let isPageHidden = false, isLightboxOpen = false;
  let lastTime = performance.now(), elapsed = 0, frameCount = 0, fpsTimer = 0;

  const audio = new CosmicAudioSynth();
  const TODAY_STR = getTodayDateStr();

  const state = {
    masterSeed: 'SEED-2026-TW',
    branchPath: [0, 0, 0, 0],
    manualLockL1: false,
    aimedSuperclusterIdx: 0,
    currentExp: 26.0, targetExp: 26.0, zoomVelocity: 0, activeLayerIdx: 0,
    autoDive: false, autoOrbit: false, contourMode: false, hudCollapsed: false,
    timeScaleIdx: 0, timeMultiplier: 1,
    customEarthTarget: null, pointerDownX: 0, pointerDownY: 0,
    epochJ2000Days: dateStrToJ2000Days(TODAY_STR),
    showZodiac: true, showSatellites: true, rayTraceEnabled: true, selectedZodiacIdx: -1, zodiacFocusActive: false, birthdayInfo: null, photoCardDismissed: false,
    simSolarDays: 0, simBhYears: 0, simMoonDays: 0, simGalacticMyr: 0,
    orbitYaw: 0.45, orbitPitch: 0.30, targetYaw: 0.45, targetPitch: 0.30,
    isDragging: false, lastPointerX: 0, lastPointerY: 0,
    hoveredPoi: null, hoveredTerrainData: null, keysDown: {}
  };

  const layerInstances = new Array(LAYERS.length).fill(null);
  const layerDirty = new Array(LAYERS.length).fill(true);
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2(-99, -99);
  const activePointers = new Map();
  let lastPinchDist = 0;

  const dom = {
    container: document.getElementById('canvas-container'), poiLayer: document.getElementById('poi-layer'), zodiacLayer: document.getElementById('zodiac-layer'),
    btnRaytrace: document.getElementById('btn-raytrace'),
    breadcrumb: document.getElementById('breadcrumb-bar'), seedInput: document.getElementById('seed-input'),
    layerBadge: document.getElementById('layer-badge'), layerTitle: document.getElementById('layer-title'), layerDesc: document.getElementById('layer-desc'),
    scaleReadable: document.getElementById('scale-readable'), scaleExponent: document.getElementById('scale-exponent'),
    orbitalClockLabel: document.getElementById('orbital-clock-label'), orbitalClockValue: document.getElementById('orbital-clock-value'),
    scannerHeader: document.getElementById('scanner-header'), scannerStatus: document.getElementById('scanner-status'), scannerGrid: document.getElementById('scanner-grid'),
    scaleTicks: document.getElementById('scale-ticks'), scaleFill: document.getElementById('scale-progress-fill'),
    fpsBadge: document.getElementById('fps-badge'), nasaBadge: document.getElementById('nasa-badge'), orbitBadge: document.getElementById('orbit-badge'),
    contextHint: document.getElementById('context-hint'),
    btnBirthday: document.getElementById('btn-birthday'), btnZodiac: document.getElementById('btn-zodiac'), btnSats: document.getElementById('btn-sats'),
    birthdayModal: document.getElementById('birthday-modal'), bdayInput: document.getElementById('bday-input'),
    birthdayBanner: document.getElementById('birthday-banner'), bdayBannerDate: document.getElementById('bday-banner-date'),
    bdayBannerSign: document.getElementById('bday-banner-sign'), bdayBannerSummary: document.getElementById('bday-banner-summary'),
    bdayPrevTropical: document.getElementById('bday-prev-tropical'), bdayPrevIau: document.getElementById('bday-prev-iau'),
    bdayPrevMidnight: document.getElementById('bday-prev-midnight'), bdayPrevMoon: document.getElementById('bday-prev-moon'),
    bdayPrevPlanets: document.getElementById('bday-prev-planets'),
    btnJumpBh: document.getElementById('btn-jump-bh'), btnTimeScale: document.getElementById('btn-time-scale'),
    speedSlider: document.getElementById('speed-slider'), speedReadout: document.getElementById('speed-readout'),
    btnSpdPause: document.getElementById('btn-spd-pause'), btnSpd1x: document.getElementById('btn-spd-1x'),
    btnSpdRot: document.getElementById('btn-spd-rot'), btnSpdOrb: document.getElementById('btn-spd-orb'),
    btnAutoOrbit: document.getElementById('btn-auto-orbit'), btnAutoDive: document.getElementById('btn-autodive'), autoDiveDot: document.getElementById('autodive-dot'),
    btnContour: document.getElementById('btn-contour'), btnAudio: document.getElementById('btn-audio'), audioIcon: document.getElementById('audio-icon'), audioLabel: document.getElementById('audio-label'),
    btnToggleHud: document.getElementById('btn-toggle-hud'), hudBody: document.getElementById('hud-collapsible-body'),
    wonderPhotoCard: document.getElementById('wonder-photo-card'), wphotoTitle: document.getElementById('wphoto-title'),
    wphotoImg: document.getElementById('wphoto-img'), wphotoSub: document.getElementById('wphoto-sub'),
    wphotoSwitcher: document.getElementById('wphoto-switcher'),
    photoLightbox: document.getElementById('photo-lightbox'), lbImg: document.getElementById('lb-img'),
    lbTitle: document.getElementById('lb-title'), lbCoords: document.getElementById('lb-coords'),
    lbDesc: document.getElementById('lb-desc'), lbSwitcher: document.getElementById('lb-switcher'),
    helpModal: document.getElementById('help-modal'), toast: document.getElementById('toast'),
    webglFallback: document.getElementById('webgl-fallback'), webglFallbackMsg: document.getElementById('webgl-fallback-msg')
  };

  function getMinExp() {
    return isBlackHoleBranch(state) ? LAYERS[3].exp : MIN_EXP;
  }

  function getLayerSpans(i) {
    if (isRealEarthBranch(state)) {
      if (i === 3) return [-(LAYERS[2].exp - LAYERS[3].exp) * 0.85, (LAYERS[3].exp - LAYERS[6].exp) * 0.88];
      if (i === 6) return [-(LAYERS[3].exp - LAYERS[6].exp) * 0.88, 3.5];
    }
    const spanNeg = i > 0 ? -(LAYERS[i - 1].exp - LAYERS[i].exp) * 0.85 : -3.5;
    const spanPos = i < LAYERS.length - 1 ? (LAYERS[i].exp - LAYERS[i + 1].exp) * 0.85 : 3.5;
    return [spanNeg, spanPos];
  }

  let toastTimer = null;
  function showToast(msg) {
    if (!dom.toast) return;
    dom.toast.textContent = msg;
    dom.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => dom.toast.classList.remove('show'), 2400);
  }

  let lastShownPhotoSiteId = null;

  function jumpToEarthLandmark(siteIdx) {
    state.customEarthTarget = null;
    state.photoCardDismissed = false;
    state.branchPath = [0, 0, 0, siteIdx];
    state.manualLockL1 = true;
    state.autoDive = false;
    updateAutoDiveUI();
    markDirtyFromLayer(4);
    ensureLayerBuilt(6);
    state.targetExp = LAYERS[6].exp;
    audio.playPing(659.25, 0.5);
    const site = EARTH_SITES[siteIdx];
    if (site) showToast(`已切換至真實景觀：${site.shortName}`);
    syncWonderPhotoUI(true);
    updateScannerUI();
  }

  function renderLandmarkSwitchers(activeSiteIdx) {
    const buildBtns = (container) => {
      if (!container) return;
      container.innerHTML = '';
      EARTH_SITES.forEach((s, idx) => {
        const b = document.createElement('button');
        b.className = `hud-btn px-1.5 py-0.5 rounded text-[9.5px] ${idx === activeSiteIdx ? 'active text-amber-200 border-amber-400/60' : 'text-slate-300'}`;
        b.textContent = s.shortName;
        b.addEventListener('click', (e) => { e.stopPropagation(); jumpToEarthLandmark(idx); });
        container.appendChild(b);
      });
    };
    buildBtns(dom.wphotoSwitcher);
    buildBtns(dom.lbSwitcher);
  }

  function syncWonderPhotoUI(forceOpen = false) {
    if (!dom.wonderPhotoCard) return;
    const isSatCardL4 = state.activeLayerIdx === 3 && isRealEarthBranch(state) && lastShownPhotoSiteId && lastShownPhotoSiteId.startsWith('sat_');
    const isPresetL7 = state.activeLayerIdx === 6 && isRealEarthBranch(state) && !state.customEarthTarget;
    if (!isPresetL7 && !isSatCardL4) {
      dom.wonderPhotoCard.classList.add('hidden');
      lastShownPhotoSiteId = null;
      return;
    }
    if (isSatCardL4) {
      dom.wonderPhotoCard.classList.toggle('hidden', state.photoCardDismissed);
      return;
    }
    const siteIdx = state.branchPath[3] || 0;
    const site = EARTH_SITES[siteIdx];
    if (!site) return;
    const pKey = SITE_PHOTO_KEY[site.id];
    const srcUri = pKey && ASSET_PATHS[pKey];
    if (!srcUri) return;

    if (forceOpen || lastShownPhotoSiteId !== site.id) {
      state.photoCardDismissed = false;
      lastShownPhotoSiteId = site.id;
      dom.wphotoImg.src = srcUri;
      dom.wphotoTitle.textContent = `${site.shortName} • 地面實景實拍`;
      dom.wphotoSub.textContent = `${site.metrics['地理座標']} • 點擊放大全螢幕`;
      dom.lbImg.src = srcUri;
      dom.lbTitle.textContent = site.name;
      dom.lbCoords.textContent = site.metrics['地理座標'];
      dom.lbDesc.textContent = site.desc;
      renderLandmarkSwitchers(siteIdx);
    }
    dom.wonderPhotoCard.classList.toggle('hidden', state.photoCardDismissed);
  }

  function showSatellitePhotoCard(sat) {
    if (!dom.wonderPhotoCard || !sat) return;
    const pKey = SAT_PHOTO_KEY[sat.id];
    const uri = pKey && ASSET_PATHS[pKey];
    if (!uri) return;
    state.photoCardDismissed = false;
    lastShownPhotoSiteId = 'sat_' + sat.id;
    dom.wphotoImg.src = uri;
    dom.wphotoTitle.textContent = `🛰 ${sat.name} • 真實衛星圖資`;
    dom.wphotoSub.textContent = `NORAD #${sat.catnr} • 高度 ${sat.altKm.toLocaleString()} km • 速度 ${sat.vKms} km/s`;
    dom.lbImg.src = uri;
    dom.lbTitle.textContent = `🛰 ${sat.name} (NORAD #${sat.catnr})`;
    dom.lbCoords.textContent = `${sat.altKm.toLocaleString()} km • 傾角 ${sat.inc.toFixed(2)}°`;
    dom.lbDesc.textContent = sat.desc;
    if (dom.wphotoSwitcher) {
      dom.wphotoSwitcher.innerHTML = '';
      EARTH_SATELLITES_NORAD.forEach((s) => {
        const b = document.createElement('button');
        b.className = `hud-btn px-1.5 py-0.5 rounded text-[9.5px] ${s.id === sat.id ? 'active text-emerald-200 border-emerald-400/60' : 'text-slate-300'}`;
        b.textContent = s.name.split(' ')[0];
        b.addEventListener('click', (e) => { e.stopPropagation(); showSatellitePhotoCard(s); });
        dom.wphotoSwitcher.appendChild(b);
      });
    }
    dom.wonderPhotoCard.classList.remove('hidden');
  }

  function openPhotoLightbox() {
    if (!dom.photoLightbox) return;
    dom.photoLightbox.classList.remove('hidden');
    dom.photoLightbox.classList.add('flex');
    isLightboxOpen = true;
    audio.playPing(587.33, 0.4);
  }

  function closePhotoLightbox() {
    if (!dom.photoLightbox) return;
    dom.photoLightbox.classList.add('hidden');
    dom.photoLightbox.classList.remove('flex');
    if (isLightboxOpen) {
      isLightboxOpen = false;
      resumeAnimationLoop();
    }
  }

  function updateTopBadge() {
    if (!dom.nasaBadge) return;
    const sc = getActiveSupercluster(state), bh = getBlackHoleType(state);
    if (state.activeLayerIdx === 0) dom.nasaBadge.textContent = sc.badge;
    else if (state.activeLayerIdx === 2 && bh) dom.nasaBadge.textContent = bh === 'ngc4889' ? 'COMA 21B M☉' : (bh === 'm87' ? 'EHT M87*' : 'EHT SGR A*');
    else if (state.activeLayerIdx === 2 && isSolarSystemBranch(state)) dom.nasaBadge.textContent = 'NASA KEPLER';
    else if (state.activeLayerIdx === 3 && isRealEarthBranch(state)) dom.nasaBadge.textContent = 'NASA BLUE MARBLE';
    else if (state.activeLayerIdx === 6 && isRealTaiwanBranch(state)) dom.nasaBadge.textContent = 'ESRI SAT + SRTM DEM';
    else if (state.activeLayerIdx === 6 && isWorldWonderBranch(state)) dom.nasaBadge.textContent = 'ESRI 3D WONDER';
    else dom.nasaBadge.textContent = sc.badge;
  }

  function getLayerSeed(layerIdx) {
    let s = state.masterSeed;
    for (let i = 0; i < Math.min(layerIdx, state.branchPath.length); i++) s += `:L${i + 1}-${state.branchPath[i]}`;
    return s;
  }

  function disposeLayerInstance(inst) {
    if (!inst) return;
    if (typeof inst.disposeExtra === 'function') { try { inst.disposeExtra(); } catch {} }
    if (inst.group) {
      inst.group.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      scene.remove(inst.group);
    }
  }

  let activePoiElements = [], lastPoiLayerIdx = -1;

  function markDirtyFromLayer(startIdx) {
    for (let i = startIdx; i < LAYERS.length; i++) layerDirty[i] = true;
    if (startIdx <= state.activeLayerIdx) lastPoiLayerIdx = -1;
    renderBreadcrumb();
    updateTopBadge();
  }

  function ensureLayerBuilt(i) {
    if (!layerDirty[i] && layerInstances[i]) return layerInstances[i];
    if (layerInstances[i]) {
      disposeLayerInstance(layerInstances[i]);
      layerInstances[i] = null;
    }
    const s = getLayerSeed(i);
    let built;
    if (i === 0) built = buildL1CosmicWeb(s);
    else if (i === 1) built = buildL2Galaxy(s, state);
    else if (i === 2) built = buildL3StarSystem(s, state, camera);
    else if (i === 3) built = buildL4Planet(s, state, camera);
    else if (i === 4) built = buildOceanPlaneLayer(s, 0.0, state);
    else if (i === 5) built = buildOceanPlaneLayer(s, 1.0, state);
    else built = buildL7Surface(s, state, () => updateTopBadge());
    if (i === 6 && state.contourMode && !built.isWonder) built.setContour(true);
    built.group.visible = false;
    scene.add(built.group);
    layerInstances[i] = built;
    layerDirty[i] = false;
    if (i === state.activeLayerIdx) lastPoiLayerIdx = -1;
    return built;
  }

  function buildLandingClouds() {
    landingClouds = new THREE.Group();
    landingCloudMats = [];
    const rand = new Array(42);
    let seed = 133791;
    for (let i = 0; i < rand.length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const r1 = seed / 4294967296;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const r2 = seed / 4294967296;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const r3 = seed / 4294967296;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const r4 = seed / 4294967296;
      const m = new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xf1f7ff, transparent: true, opacity: 0.0, depthWrite: false });
      landingCloudMats.push(m);
      const sp = new THREE.Sprite(m);
      const ang = r1 * Math.PI * 2, rad = 3.0 + r2 * 24.0;
      const baseY = -2.0 + r3 * 14.0;
      sp.position.set(Math.cos(ang) * rad, baseY, Math.sin(ang) * rad);
      const sc = 8.0 + r4 * 14.0;
      sp.scale.set(sc * 1.45, sc * 0.72, 1);
      landingClouds.add(sp);
    }
    landingClouds.visible = false;
    scene.add(landingClouds);
  }

  // Cached Scale Tick DOM Elements
  let scaleTickEls = [];
  function initScaleTicksUI() {
    scaleTickEls = LAYERS.map((layer, idx) => {
      const btn = document.createElement('button');
      btn.className = 'scale-tick flex items-center gap-1.5 text-right bg-transparent border-0 p-0';
      btn.dataset.layer = idx;
      btn.innerHTML = `<span class="tick-label text-[10px] font-mono-tech text-slate-400">${layer.code} <span class="text-[9px] opacity-75">10^${layer.exp}</span></span><span class="tick-dot w-2 h-2 rounded-full bg-slate-600 transition-all z-10"></span>`;
      btn.addEventListener('click', () => {
        if (isBlackHoleBranch(state) && idx >= 4) {
          showToast('黑洞事件視界內不可觀測，不存在行星海洋或地表！');
          audio.playPing(311.13, 0.4);
          return;
        }
        state.autoDive = false;
        updateAutoDiveUI();
        if (idx === 0) state.manualLockL1 = false;
        state.targetExp = layer.exp;
        audio.playPing(440 + idx * 55, 0.48);
      });
      dom.scaleTicks.appendChild(btn);
      return btn;
    });
  }

  function renderBreadcrumb() {
    dom.breadcrumb.innerHTML = '';
    const sc = getActiveSupercluster(state), earthSite = getActiveEarthSite(state), solarP = getActiveSolarPlanet(state), bh = getBlackHoleType(state);
    const l3Label = bh === 'ngc4889' ? 'NGC 4889* 黑洞' : (bh === 'm87' ? 'M87* 黑洞' : (bh === 'sgra' ? '人馬座 A* 黑洞' : (isSolarSystemBranch(state) ? '太陽系' : `獨立星系 #${state.branchPath[1] + 1}`)));
    const l4Label = bh ? '事件視界邊界 (終止)' : (isRealEarthBranch(state) ? (state.customEarthTarget ? `地球 (${state.customEarthTarget.label})` : '地球 (NASA)') : (solarP ? solarP.shortName : `系外行星 #${state.branchPath[2] + 1}`));
    const labels = bh
      ? [sc.shortName, isLaniakeaBranch(state) ? '銀河系' : sc.galaxyName.split(' ')[0], l3Label, l4Label]
      : [sc.shortName, isLaniakeaBranch(state) ? '銀河系' : sc.galaxyName.split(' ')[0], l3Label, l4Label, earthSite ? earthSite.shortName : '地表地形'];
    const targetExps = [LAYERS[0].exp, LAYERS[1].exp, LAYERS[2].exp, LAYERS[3].exp, LAYERS[6].exp];
    labels.forEach((lbl, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.className = 'text-slate-600';
        sep.textContent = '›';
        dom.breadcrumb.appendChild(sep);
      }
      const btn = document.createElement('button');
      const isCurrent = (idx < 4 && state.activeLayerIdx === idx) || (idx === 4 && state.activeLayerIdx >= 4);
      btn.className = `px-1 py-0.5 rounded transition-colors cursor-pointer ${isCurrent ? 'bg-sky-500/20 text-sky-300 font-medium' : 'text-slate-400 hover:text-white'}`;
      btn.textContent = lbl;
      btn.addEventListener('click', () => {
        state.autoDive = false;
        updateAutoDiveUI();
        if (idx === 0) state.manualLockL1 = false;
        state.targetExp = targetExps[idx];
        audio.playPing(523.25, 0.45);
      });
      dom.breadcrumb.appendChild(btn);
    });
  }

  let prevClockLabel = '', prevClockValue = '';
  function updateOrbitalClockUI() {
    if (!dom.orbitalClockLabel || !dom.orbitalClockValue) return;
    let lbl = '', val = '';
    if (state.activeLayerIdx === 0) { lbl = '宇宙尺度歷元'; val = '138 億年'; }
    else if (state.activeLayerIdx === 1) { lbl = '銀河年 (2.3 億年/圈)'; val = `${state.simGalacticMyr.toFixed(1)} 百萬年`; }
    else if (state.activeLayerIdx === 2 && isBlackHoleBranch(state)) {
      const bh = getBlackHoleType(state);
      lbl = bh === 'sgra' ? 'S2 恆星 (16.05 年/圈)' : '相對論軌道計時';
      val = `${state.simBhYears.toFixed(2)} 年 (${(state.simBhYears / 16.05).toFixed(2)} 圈)`;
    } else if (state.activeLayerIdx === 2) {
      const curDateStr = j2000DaysToDateStr(state.epochJ2000Days + state.simSolarDays);
      const yrs = state.simSolarDays / 365.256;
      const fp = state.hoveredPoi && state.hoveredPoi.periodDays ? state.hoveredPoi : null;
      if (state.birthdayInfo && !fp) {
        lbl = `生日曆書 • ${state.birthdayInfo.sunZodiac.symbol} ${state.birthdayInfo.sunZodiac.zh}`;
        val = curDateStr;
      } else {
        lbl = fp ? `${fp.name.split(' ')[0]} (${(state.simSolarDays / fp.periodDays).toFixed(2)} 圈)` : `太陽系曆書 ${curDateStr}`;
        val = `${yrs.toFixed(2)} 年 (${Math.floor(state.simSolarDays)} 天)`;
      }
    } else if (state.activeLayerIdx === 3) {
      if (isBlackHoleBranch(state)) { lbl = '廣義相對論時間膨脹'; val = '視界邊界時間趨近靜止'; }
      else { lbl = isRealEarthBranch(state) ? '月球 (27.32 天/圈)' : '衛星公轉計時'; val = `${state.simMoonDays.toFixed(1)} 天 (${(state.simMoonDays / 27.3217).toFixed(2)} 圈)`; }
    } else {
      lbl = '軌道遙測同步';
      val = isRealEarthBranch(state) ? '地球自轉 23h56m' : '即時遙測中';
    }
    if (lbl !== prevClockLabel) { dom.orbitalClockLabel.textContent = lbl; prevClockLabel = lbl; }
    if (val !== prevClockValue) { dom.orbitalClockValue.textContent = val; prevClockValue = val; }
  }

  function updateScannerUI() {
    const inst = layerInstances[state.activeLayerIdx], sc = getActiveSupercluster(state), earthSite = getActiveEarthSite(state), solarP = getActiveSolarPlanet(state);
    let title = '光譜遙測掃描', metrics = null;
    const selZodiac = (state.selectedZodiacIdx >= 0 && state.showZodiac && (state.activeLayerIdx === 2 || state.activeLayerIdx === 3)) ? ZODIAC_CONSTELLATIONS[state.selectedZodiacIdx] : null;
    if (state.activeLayerIdx === 6 && state.hoveredTerrainData) { title = isWorldWonderBranch(state) ? '奇景實景掃描' : '雷射測高儀'; metrics = state.hoveredTerrainData; }
    else if (state.hoveredPoi) { title = `鎖定 • ${state.hoveredPoi.name}`; metrics = state.hoveredPoi.metrics; }
    else if (selZodiac) {
      title = `黃道星座 • ${selZodiac.symbol} ${selZodiac.zh} (${selZodiac.en})`;
      metrics = { '回歸日期': selZodiac.dates, '黃道經度': `${selZodiac.lonStart}°–${selZodiac.lonEnd}°`, '最亮主星': selZodiac.brightest, '最佳觀賞': selZodiac.bestSeason };
    } else if (inst && inst.pois && inst.pois.length > 0) {
      const sel = state.branchPath[state.activeLayerIdx] || 0;
      const lk = inst.pois.find((p) => p.index === sel) || inst.pois[0];
      title = `鎖定 • ${lk.name}`;
      metrics = lk.metrics;
    } else if (state.activeLayerIdx === 4) {
      title = isRealEarthBranch(state) ? 'ISS 軌道遙測' : `${solarP ? solarP.shortName : sc.shortName} • 軌道`;
      metrics = isRealEarthBranch(state)
        ? { '降落目標': earthSite ? earthSite.shortName : '台灣本島', '軌道高度': '408 km', '相對亮度': '1.00×', '大氣動態': '流動雲帶' }
        : { '所屬分支': solarP ? solarP.shortName : sc.shortName, '軌道高度': '450 km', '相對亮度': solarP ? `${solarP.relFlux}×` : '系外照度', '地殼特徵': '活躍板塊' };
    } else if (state.activeLayerIdx === 5) {
      title = isRealEarthBranch(state) ? `低空 • ${earthSite ? earthSite.shortName : '地表'}` : '低空區域掃描';
      metrics = { '目標': earthSite ? earthSite.shortName : (solarP ? solarP.shortName : sc.shortName), '能見度': '85 km', '雲底高': '2,800 m', '狀態': '即將降落' };
    } else if (state.activeLayerIdx === 6 && inst) {
      if (isWorldWonderBranch(state) && earthSite) { title = `3D 實景 • ${earthSite.shortName}`; metrics = earthSite.metrics; }
      else { title = isRealTaiwanBranch(state) ? '終局 • 台灣本島' : `終局 • ${solarP ? solarP.shortName : sc.shortName}`; metrics = { '南北縱長': '395 km', '東西最寬': '144 km', '最高主峰': `${(inst.maxPeakMeters || 3952).toLocaleString()} m`, '分支': isRealTaiwanBranch(state) ? '地球/台灣' : (solarP ? solarP.shortName : sc.shortName) }; }
    }

    const curLayerObj = LAYERS[state.activeLayerIdx];
    let descText = curLayerObj ? curLayerObj.desc : '';
    if (state.hoveredPoi && state.hoveredPoi.desc) descText = state.hoveredPoi.desc;
    else if (selZodiac) descText = selZodiac.desc;
    else if (state.activeLayerIdx === 6 && isWorldWonderBranch(state) && earthSite) descText = earthSite.desc;
    else if (state.activeLayerIdx === 0) descText = `準星對準「${sc.name}」— ${sc.desc}`;
    else if (state.activeLayerIdx === 1) descText = sc.desc;
    else if (state.activeLayerIdx === 3 && solarP) descText = solarP.desc;

    if (dom.layerDesc) dom.layerDesc.textContent = descText;
    dom.scannerHeader.textContent = title;
    if (!metrics) return;
    let html = '';
    for (const [k, v] of Object.entries(metrics)) {
      html += `<div class="bg-slate-900/60 border border-slate-700/40 rounded px-1.5 py-0.5"><div class="text-[8.5px] text-slate-400 uppercase truncate">${k}</div><div class="font-mono-tech text-[10px] text-sky-100 truncate">${v}</div></div>`;
    }
    dom.scannerGrid.innerHTML = html;
  }

  // Pre-allocated vectors for POI projection (zero allocations per frame)
  const _poiWorldVec = new THREE.Vector3();
  const _poiDirVec = new THREE.Vector3();
  const _poiCamDir = new THREE.Vector3();

  function syncPoiMarkers() {
    const idx = state.activeLayerIdx, inst = layerInstances[idx];
    const l4ReadyForPois = idx !== 3 || (inst && inst.group && inst.group.scale.x >= 0.58);
    const hasPois = inst && inst.pois && inst.pois.length > 0 && idx <= 3 && l4ReadyForPois;

    if (idx !== lastPoiLayerIdx) {
      dom.poiLayer.innerHTML = '';
      activePoiElements = [];
      lastPoiLayerIdx = idx;
      if (hasPois) {
        inst.pois.forEach((poi) => {
          const el = document.createElement('div');
          el.className = 'poi-marker';
          if (poi.index >= 0 && state.branchPath[idx] === poi.index) el.classList.add('locked');
          el.innerHTML = `<div class="poi-reticle"></div><div class="poi-label"><div class="text-sky-100 font-medium">${poi.name}</div><div class="text-[8.5px] text-sky-400/90 font-mono-tech">${poi.type}</div></div>`;
          el.addEventListener('mouseenter', () => { state.hoveredPoi = poi; updateScannerUI(); });
          el.addEventListener('mouseleave', () => { if (state.hoveredPoi === poi) state.hoveredPoi = null; updateScannerUI(); });
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            if (poi.isInfoOnly) {
              state.hoveredPoi = poi;
              updateScannerUI();
              audio.playPing(587.33, 0.45);
              if (poi.isSatellite && poi.satData) showSatellitePhotoCard(poi.satData);
              showToast(`已選取觀測：${poi.name}`);
            } else {
              selectPoiBranch(idx, poi);
            }
          });
          dom.poiLayer.appendChild(el);
          activePoiElements.push({ el, poi, prevVisible: null, prevLocked: null, prevOp: '' });
        });
      }
    }

    if (!hasPois || !inst.group || !inst.group.visible) return;
    const width = dom.container.clientWidth || window.innerWidth;
    const height = dom.container.clientHeight || window.innerHeight;
    let closestScIdx = state.branchPath[0], closestScreenDist = Infinity;
    _poiCamDir.copy(camera.position).normalize();

    for (const item of activePoiElements) {
      _poiWorldVec.copy(item.poi.localPos);
      if (item.poi.parentMesh) item.poi.parentMesh.localToWorld(_poiWorldVec);
      else inst.group.localToWorld(_poiWorldVec);

      let occluded = !!(item.poi.isSatellite && !state.showSatellites);
      if (idx === 3 && !item.poi.isMoon) {
        _poiDirVec.copy(_poiWorldVec).normalize();
        if (_poiDirVec.dot(_poiCamDir) < 0.05) occluded = true;
      }
      _poiWorldVec.project(camera);
      const visible = !occluded && _poiWorldVec.z < 1 && Math.abs(_poiWorldVec.x) < 0.96 && Math.abs(_poiWorldVec.y) < 0.92;
      if (idx === 0 && _poiWorldVec.z < 1) {
        const dCenter = Math.hypot(_poiWorldVec.x, _poiWorldVec.y);
        if (dCenter < closestScreenDist) { closestScreenDist = dCenter; closestScIdx = item.poi.index; }
      }

      if (!visible) {
        if (item.prevVisible !== false) {
          item.el.style.opacity = '0';
          item.el.style.pointerEvents = 'none';
          item.prevVisible = false;
          item.prevOp = '0';
        }
      } else {
        const px = (_poiWorldVec.x * 0.5 + 0.5) * width;
        const py = (-_poiWorldVec.y * 0.5 + 0.5) * height;
        item.el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
        const isLocked = item.poi.index >= 0 && state.branchPath[idx] === item.poi.index;
        const targetOp = (idx === 2 && !isLocked && state.hoveredPoi !== item.poi) ? '0.82' : '1';
        if (item.prevVisible !== true) { item.el.style.pointerEvents = 'auto'; item.prevVisible = true; }
        if (item.prevOp !== targetOp) { item.el.style.opacity = targetOp; item.prevOp = targetOp; }
        if (item.prevLocked !== isLocked) { item.el.classList.toggle('locked', isLocked); item.prevLocked = isLocked; }
      }
    }

    if (idx === 0 && !state.manualLockL1 && state.currentExp > 24.0 && closestScIdx !== state.branchPath[0]) {
      state.branchPath[0] = closestScIdx; state.branchPath[1] = 0; state.branchPath[2] = 0; state.branchPath[3] = 0;
      state.aimedSuperclusterIdx = closestScIdx;
      markDirtyFromLayer(1);
      updateScannerUI();
      if (dom.contextHint) {
        const sc = SUPERCLUSTERS[closestScIdx];
        dom.contextHint.innerHTML = `準星瞄準：<span class="text-amber-300 font-medium">${sc.name}</span> • 滾輪無縫進入`;
      }
    }
  }

  function selectPoiBranch(layerIdx, poi) {
    if (layerIdx === 2 && isBlackHoleBranch(state)) {
      state.hoveredPoi = poi;
      updateScannerUI();
      showToast(`已觀測黑洞外部目標：${poi.name}（事件視界內不可深入）`);
      return;
    }
    state.zodiacFocusActive = false;
    state.branchPath[layerIdx] = poi.index;
    for (let k = layerIdx + 1; k < state.branchPath.length; k++) state.branchPath[k] = 0;
    if (layerIdx === 0) state.manualLockL1 = true;
    markDirtyFromLayer(layerIdx + 1);
    if (layerIdx + 1 < LAYERS.length) ensureLayerBuilt(layerIdx + 1);
    audio.playPing(659.25, 0.6);

    if (layerIdx === 3) {
      state.customEarthTarget = null;
      if (layerInstances[3] && layerInstances[3].syncCustomPin) layerInstances[3].syncCustomPin();
    }
    if (layerIdx === 3 && isWorldWonderBranch(state)) {
      showToast(`正在下降並 3D 重建世界奇景：${poi.name}`);
      state.targetExp = LAYERS[6].exp;
    } else {
      showToast(`已鎖定分支：${poi.name}`);
      if (layerIdx + 1 < LAYERS.length) state.targetExp = LAYERS[layerIdx + 1].exp;
    }
    updateScannerUI();
  }

  function updateAutoDiveUI() {
    dom.btnAutoDive.classList.toggle('active', state.autoDive);
    dom.autoDiveDot.className = state.autoDive ? 'w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping' : 'w-1.5 h-1.5 rounded-full bg-slate-400';
  }

  let zodiacTagEls = [];
  let prevZodiacStateKey = '';

  function initZodiacTagsUI() {
    if (!dom.zodiacLayer) return;
    dom.zodiacLayer.innerHTML = '';
    zodiacTagEls = ZODIAC_CONSTELLATIONS.map((zc, idx) => {
      const el = document.createElement('button');
      el.className = 'zodiac-tag';
      el.innerHTML = `<span class="text-sky-300 font-semibold">${zc.symbol}</span><span>${zc.zh}</span>`;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        state.selectedZodiacIdx = idx;
        state.zodiacFocusActive = true;
        state.autoOrbit = false;
        dom.btnAutoOrbit.classList.remove('active');
        audio.playPing(587.33 + idx * 18, 0.42);
        showToast(`無遮擋仰望 ${zc.symbol} ${zc.zh} (${zc.en}) • 拖曳畫面可恢復環繞太陽／地球`);
        updateScannerUI();
      });
      dom.zodiacLayer.appendChild(el);
      return { el, visible: null };
    });
  }

  const _zProj = new THREE.Vector3();
  let prevZodiacLayerVisible = null;
  function syncZodiacLabels() {
    if (!skybox || !skybox.zodiacEntries || !dom.zodiacLayer) return;
    const showTags = state.showZodiac && isSolarSystemBranch(state) && !isBlackHoleBranch(state) && (state.activeLayerIdx === 2 || state.activeLayerIdx === 3);
    if (prevZodiacLayerVisible !== showTags) {
      dom.zodiacLayer.style.display = showTags ? 'block' : 'none';
      prevZodiacLayerVisible = showTags;
    }
    if (!showTags) return;

    const w = dom.container.clientWidth || window.innerWidth;
    const h = dom.container.clientHeight || window.innerHeight;
    const sunIdx = state.birthdayInfo ? state.birthdayInfo.sunSignIdx : -1;
    const nightIdx = state.birthdayInfo ? state.birthdayInfo.midnightSignIdx : -1;
    const stateKey = `${sunIdx}_${nightIdx}_${state.selectedZodiacIdx}`;
    const stateChanged = stateKey !== prevZodiacStateKey;
    if (stateChanged) prevZodiacStateKey = stateKey;

    skybox.zodiacEntries.forEach((entry, idx) => {
      const item = zodiacTagEls[idx];
      if (!item) return;
      const el = item.el;
      if (stateChanged) {
        el.classList.toggle('sun-sign', idx === sunIdx);
        el.classList.toggle('night-sign', idx === nightIdx && idx !== sunIdx);
        el.classList.toggle('selected', idx === state.selectedZodiacIdx && idx !== sunIdx && idx !== nightIdx);
        const badge = idx === sunIdx ? ' ☀生日' : (idx === nightIdx ? ' ★子夜' : '');
        const symColor = idx === sunIdx ? 'text-amber-300' : (idx === nightIdx ? 'text-emerald-300' : 'text-sky-300');
        el.innerHTML = `<span class="${symColor} font-semibold">${entry.data.symbol}</span><span>${entry.data.zh}${badge}</span>`;
      }
      _zProj.copy(entry.centroid).project(camera);
      const isVis = _zProj.z <= 1 && _zProj.x >= -1.06 && _zProj.x <= 1.06 && _zProj.y >= -1.06 && _zProj.y <= 1.06;
      if (!isVis) {
        if (item.visible !== false) { el.style.display = 'none'; item.visible = false; }
        return;
      }
      if (item.visible !== true) { el.style.display = 'flex'; item.visible = true; }
      const px = (_zProj.x * 0.5 + 0.5) * w;
      const py = (-_zProj.y * 0.5 + 0.5) * h;
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
    });
  }

  function aimCameraAtDirection(dirVec) {
    const d = dirVec.clone().normalize();
    const desiredYaw = Math.atan2(-d.x, -d.z);
    const desiredPitch = Math.asin(Math.max(-0.92, Math.min(0.92, -d.y)));
    const deltaYaw = ((desiredYaw - state.targetYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    state.targetYaw += deltaYaw;
    state.targetPitch = Math.max(-1.35, Math.min(1.35, desiredPitch));
  }

  function renderBirthdayPreview(dateStr) {
    const info = computeDateUniverse(dateStr);
    dom.bdayPrevTropical.textContent = `${info.sunZodiac.symbol} ${info.sunZodiac.zh} (${info.sunZodiac.en}) • 太陽黃經 ${info.sunLonDeg.toFixed(1)}°`;
    dom.bdayPrevIau.textContent = info.iauSunConst;
    dom.bdayPrevMidnight.textContent = `${info.midnightZodiac.symbol} ${info.midnightZodiac.zh}（${info.midnightZodiac.brightest.split(' ')[0]}）`;
    dom.bdayPrevMoon.textContent = `${info.moonPhaseName} • 亮面 ${info.illumPct}%`;
    const pSummary = [
      `水星 ${Math.round(info.planetLongitudes.mercury)}°`,
      `金星 ${Math.round(info.planetLongitudes.venus)}°`,
      `地球 ${Math.round(info.planetLongitudes.earth)}°`,
      `火星 ${Math.round(info.planetLongitudes.mars)}°`,
      `木星 ${Math.round(info.planetLongitudes.jupiter)}°`,
      `土星 ${Math.round(info.planetLongitudes.saturn)}°`
    ].join(' · ');
    dom.bdayPrevPlanets.innerHTML = `<span class="text-slate-400">當日日心黃經 (JD ${info.jd})：</span>${pSummary}`;
    return info;
  }

  function activateBirthdayCosmos(dateStr, targetLayerIdx = 2) {
    const info = computeDateUniverse(dateStr);
    state.birthdayInfo = info;
    state.epochJ2000Days = info.j2000Days;
    state.simSolarDays = 0;
    state.showZodiac = true;
    state.selectedZodiacIdx = info.sunSignIdx;
    dom.btnZodiac.classList.add('active');
    dom.btnBirthday.classList.add('active');
    setTimeMultiplier(0);

    state.branchPath = [0, 0, 0, 0];
    state.manualLockL1 = true;
    state.autoDive = false;
    updateAutoDiveUI();
    markDirtyFromLayer(2);
    ensureLayerBuilt(2);
    if (targetLayerIdx === 3) ensureLayerBuilt(3);
    state.targetExp = LAYERS[targetLayerIdx].exp;

    const sunRad = info.sunLonDeg * (Math.PI / 180);
    aimCameraAtDirection(new THREE.Vector3(Math.cos(sunRad), 0.16, -Math.sin(sunRad)));
    state.targetPitch = 0.28;

    dom.bdayBannerDate.textContent = info.dateStr;
    dom.bdayBannerSign.textContent = `${info.sunZodiac.symbol} ${info.sunZodiac.zh}`;
    dom.bdayBannerSummary.innerHTML = `實際天文太陽在 <strong class="text-sky-300">${info.iauSunConst.split(' ')[0]}</strong>；當夜中天最美星空為 <strong class="text-emerald-300">${info.midnightZodiac.symbol}${info.midnightZodiac.zh}</strong>；月相 ${info.moonPhaseName} (${info.illumPct}%)。`;
    dom.birthdayBanner.classList.remove('hidden');

    dom.birthdayModal.classList.add('hidden');
    dom.birthdayModal.classList.remove('flex');
    audio.playPing(659.25, 0.7);
    showToast(`✦ 已穿越至 ${info.dateStr} 宇宙！金色為生日太陽星座 ${info.sunZodiac.zh}，青色為當夜中天星空 ${info.midnightZodiac.zh}`);
    updateTopBadge();
    updateScannerUI();
  }

  function exitBirthdayMode() {
    state.birthdayInfo = null;
    state.selectedZodiacIdx = -1;
    state.epochJ2000Days = dateStrToJ2000Days(TODAY_STR);
    state.simSolarDays = 0;
    setTimeMultiplier(1);
    dom.btnBirthday.classList.remove('active');
    dom.birthdayBanner.classList.add('hidden');
    markDirtyFromLayer(2);
    if (state.activeLayerIdx === 2 || state.activeLayerIdx === 3) ensureLayerBuilt(state.activeLayerIdx);
    updateTopBadge();
    updateScannerUI();
    showToast('已恢復即時宇宙模擬模式');
  }

  function setTimeMultiplier(mult, syncSlider = true) {
    state.timeMultiplier = Math.max(0, mult);
    const fmt = formatTimeMultiplier(state.timeMultiplier);
    if (dom.btnTimeScale) {
      dom.btnTimeScale.innerHTML = `<span>${fmt.short}</span>`;
      dom.btnTimeScale.classList.toggle('active', state.timeMultiplier > 1.5);
    }
    if (dom.speedReadout) dom.speedReadout.textContent = fmt.full;
    if (syncSlider && dom.speedSlider && state.timeMultiplier > 0) {
      dom.speedSlider.value = Math.max(0, Math.min(8, Math.log10(Math.max(1, state.timeMultiplier)))).toFixed(2);
    }
    if (dom.btnSpdPause) dom.btnSpdPause.classList.toggle('active', state.timeMultiplier === 0);
    if (dom.btnSpd1x) dom.btnSpd1x.classList.toggle('active', state.timeMultiplier >= 0.5 && state.timeMultiplier <= 1.5);
    if (dom.btnSpdRot) dom.btnSpdRot.classList.toggle('active', state.timeMultiplier >= 5000 && state.timeMultiplier <= 20000);
    if (dom.btnSpdOrb) dom.btnSpdOrb.classList.toggle('active', state.timeMultiplier >= 1e6 && state.timeMultiplier <= 1e7);
  }

  const _anchorTmp = new THREE.Vector3();
  function getLayerChildAnchorLocal(parentIdx) {
    _anchorTmp.set(0, 0, 0);
    if (parentIdx < 0 || parentIdx > 3) return _anchorTmp;
    const pInst = layerInstances[parentIdx];
    if (!pInst) return _anchorTmp;
    if (parentIdx === 3 && isRealEarthBranch(state) && state.customEarthTarget && pInst.planetMesh) {
      const { lat, lon } = state.customEarthTarget;
      const phi = (90 - lat) * (Math.PI / 180), theta = (lon + 180) * (Math.PI / 180);
      _anchorTmp.set(-7.34 * Math.sin(phi) * Math.cos(theta), 7.34 * Math.cos(phi), 7.34 * Math.sin(phi) * Math.sin(theta));
      pInst.planetMesh.updateMatrix();
      return _anchorTmp.applyMatrix4(pInst.planetMesh.matrix);
    }
    if (!pInst.pois || pInst.pois.length === 0) return _anchorTmp;
    const selIdx = state.branchPath[parentIdx] || 0;
    const poi = pInst.pois.find((p) => p.index === selIdx) || pInst.pois[0];
    if (!poi || !poi.localPos) return _anchorTmp;
    _anchorTmp.copy(poi.localPos);
    if (poi.parentMesh) {
      poi.parentMesh.updateMatrix();
      _anchorTmp.applyMatrix4(poi.parentMesh.matrix);
    }
    if (pInst.group) _anchorTmp.applyQuaternion(pInst.group.quaternion);
    return _anchorTmp;
  }

  function getTransitionVisualRate(parentIdx) {
    const dExp = Math.max(0.1, LAYERS[parentIdx].exp - LAYERS[parentIdx + 1].exp);
    let ratio = 6.0;
    if (parentIdx === 0) ratio = 7.5;
    else if (parentIdx === 1) ratio = isBlackHoleBranch(state) ? 8.5 : 12.0;
    else if (parentIdx === 2) {
      if (isBlackHoleBranch(state)) {
        ratio = 6.8 / 1.92;
      } else {
        const l3 = layerInstances[2];
        const selIdx = state.branchPath[2] || 0;
        const pObj = (l3 && l3.planetObjs) ? (l3.planetObjs.find((p) => p.index === selIdx) || l3.planetObjs[0]) : null;
        const rParent = (pObj && pObj.rad) ? pObj.rad : 0.56;
        ratio = 7.2 / rParent;
      }
    } else if (parentIdx === 3) {
      if (isRealEarthBranch(state)) {
        const dDirect = Math.max(0.1, LAYERS[3].exp - LAYERS[6].exp);
        return Math.log10(54.0 / 7.2) / dDirect;
      }
      ratio = 27.0 / 7.2;
    } else if (parentIdx === 4) ratio = 3.8;
    else ratio = 2.2;
    return Math.log10(Math.max(1.2, ratio)) / dExp;
  }

  // Pre-allocated engine vectors & sky colors (no window.* pollution, zero frame GC)
  const _camLookCur = new THREE.Vector3(0, 0, 0);
  const _camTargetPos = new THREE.Vector3();
  const _camCurDir = new THREE.Vector3();
  const _camTgtDir = new THREE.Vector3();
  const _camNudge = new THREE.Vector3(0, 0.35, 0.12);
  const _camBaseLook = new THREE.Vector3();
  const _zDesiredPos = new THREE.Vector3();
  const _zUpOffset = new THREE.Vector3(0, 1.8, 0);
  const _skySpaceCol = new THREE.Color(0x010308);
  const _skyStratCol = new THREE.Color(0x0b2a5b);
  const _skyDayCol = new THREE.Color(0x63a6de);
  const _skyCurCol = new THREE.Color(0x010308);
  const _exoSkyCol = new THREE.Color();

  let prevOrbitDegText = '', prevBadgeText = '', prevTitleText = '', prevScaleReadable = '', prevScaleExp = '', prevScaleFillPct = '';

  function moveCameraOnSafeArc(targetPos, lerpFactor, minSafeR) {
    const curR = Math.max(minSafeR, camera.position.length());
    const tgtR = Math.max(minSafeR, targetPos.length());
    const nextR = curR + (tgtR - curR) * lerpFactor;
    if (camera.position.lengthSq() > 1e-4) _camCurDir.copy(camera.position).normalize();
    else _camCurDir.set(0, 0.3, 1).normalize();
    if (targetPos.lengthSq() > 1e-4) _camTgtDir.copy(targetPos).normalize();
    else _camTgtDir.set(0, 0.3, 1).normalize();
    if (_camCurDir.dot(_camTgtDir) < -0.96) _camCurDir.add(_camNudge).normalize();
    _camCurDir.lerp(_camTgtDir, lerpFactor).normalize();
    camera.position.copy(_camCurDir.multiplyScalar(Math.max(minSafeR, nextR)));
  }

  function updateScaleEngine(dt, elapsedTime) {
    if (state.keysDown['ArrowDown'] || state.keysDown['KeyS']) { state.autoDive = false; updateAutoDiveUI(); state.targetExp = Math.max(getMinExp(), state.targetExp - dt * 2.6); }
    if (state.keysDown['ArrowUp'] || state.keysDown['KeyW']) { state.autoDive = false; updateAutoDiveUI(); state.targetExp = Math.min(MAX_EXP, state.targetExp + dt * 2.6); }
    if (state.keysDown['ArrowLeft'] || state.keysDown['KeyA']) state.targetYaw -= dt * 1.4;
    if (state.keysDown['ArrowRight'] || state.keysDown['KeyD']) state.targetYaw += dt * 1.4;

    if (state.autoDive) {
      state.targetExp -= dt * 1.15;
      const stopExp = isBlackHoleBranch(state) ? LAYERS[3].exp : 5.62;
      if (state.targetExp <= stopExp) {
        state.targetExp = stopExp;
        state.autoDive = false;
        updateAutoDiveUI();
        audio.playPing(783.99, 0.7);
        const sc = getActiveSupercluster(state), earthSite = getActiveEarthSite(state);
        showToast(isBlackHoleBranch(state) ? '已抵達黑洞事件視界邊界（視界內不可觀測）' : (earthSite ? `已抵達終局：${earthSite.name}` : `已抵達終局：${sc.shortName} 獨立地表`));
      }
    }

    if (state.autoOrbit && !state.isDragging) state.targetYaw += dt * 0.26;
    if (state.activeLayerIdx === 1) state.simGalacticMyr += (dt * state.timeMultiplier) / 3.1558118e13;

    const prevExp = state.currentExp;
    const isEarthLanding = isRealEarthBranch(state) && state.targetExp < state.currentExp && (state.currentExp < 8.6 || state.targetExp < 7.8) && Math.abs(state.targetExp - state.currentExp) > 0.15;
    const expLerpRate = isEarthLanding ? 2.15 : 6.2;
    state.currentExp += (state.targetExp - state.currentExp) * Math.min(1, dt * expLerpRate);
    state.zoomVelocity = (state.currentExp - prevExp) / Math.max(0.001, dt);
    if (state.currentExp > 25.7 && state.isDragging) state.manualLockL1 = false;
    const curMinExp = getMinExp();
    if (state.targetExp < curMinExp) state.targetExp = curMinExp;

    state.orbitYaw += (state.targetYaw - state.orbitYaw) * Math.min(1, dt * 8.0);
    state.orbitPitch += (state.targetPitch - state.orbitPitch) * Math.min(1, dt * 8.0);

    let camDist = 28.0;
    if (state.activeLayerIdx === 0) camDist = 31.0;
    else if (state.activeLayerIdx === 2) camDist = isBlackHoleBranch(state) ? 32.0 : 35.0;
    else if (state.activeLayerIdx === 3) camDist = 21.0;
    else if (state.currentExp < 6.0) camDist = isWorldWonderBranch(state) ? 19.5 : 24.5;

    const minPitch = (state.activeLayerIdx === 6 && isWorldWonderBranch(state)) ? 0.14 : -1.48;
    const clampedPitch = Math.max(minPitch, Math.min(1.48, state.orbitPitch));

    let minSafeR = 11.0;
    if (state.activeLayerIdx === 2) minSafeR = isBlackHoleBranch(state) ? 14.0 : 12.0;
    else if (state.activeLayerIdx === 3) minSafeR = isBlackHoleBranch(state) ? 16.5 : 14.5;
    else if (state.activeLayerIdx === 6) minSafeR = 12.0;

    if (state.zodiacFocusActive && state.selectedZodiacIdx >= 0 && skybox && skybox.zodiacEntries[state.selectedZodiacIdx]) {
      const zCent = skybox.zodiacEntries[state.selectedZodiacIdx].centroid;
      _zDesiredPos.copy(zCent).normalize().multiplyScalar(Math.max(minSafeR, camDist * 0.72)).add(_zUpOffset);
      moveCameraOnSafeArc(_zDesiredPos, Math.min(1, dt * 6.5), minSafeR);
      _camLookCur.lerp(zCent, Math.min(1, dt * 6.5));
      camera.lookAt(_camLookCur);
    } else {
      _camTargetPos.set(
        camDist * Math.cos(clampedPitch) * Math.sin(state.orbitYaw),
        camDist * Math.sin(clampedPitch),
        camDist * Math.cos(clampedPitch) * Math.cos(state.orbitYaw)
      );
      moveCameraOnSafeArc(_camTargetPos, Math.min(1, dt * 10.0), minSafeR);
      _camBaseLook.set(0, (state.activeLayerIdx === 6 && isWorldWonderBranch(state)) ? 1.8 : 0, 0);
      _camLookCur.lerp(_camBaseLook, Math.min(1, dt * 8.5));
      camera.lookAt(_camLookCur);
    }

    const deg = (((state.orbitYaw * 180) / Math.PI) % 360 + 360) % 360;
    const orbitTxt = `360° • ${String(Math.round(deg)).padStart(3, '0')}°`;
    if (orbitTxt !== prevOrbitDegText) { dom.orbitBadge.textContent = orbitTxt; prevOrbitDegText = orbitTxt; }

    // Atmospheric sky-entry dive
    const atmoRaw = isBlackHoleBranch(state) ? 0 : Math.max(0, Math.min(1, (7.25 - state.currentExp) / (7.25 - 5.90)));
    const atmoT = atmoRaw * atmoRaw * (3 - 2 * atmoRaw);
    if (atmoT > 0.005) {
      const solarPNow = getActiveSolarPlanet(state);
      if (isRealEarthBranch(state)) {
        if (atmoT < 0.45) _skyCurCol.lerpColors(_skySpaceCol, _skyStratCol, atmoT / 0.45);
        else _skyCurCol.lerpColors(_skyStratCol, _skyDayCol, (atmoT - 0.45) / 0.55);
      } else {
        const palAtmo = (solarPNow && solarPNow.l4Palette) ? solarPNow.l4Palette.atmo : getActiveSupercluster(state).exoPalette.atmo;
        _exoSkyCol.setRGB(palAtmo[0] * 0.72, palAtmo[1] * 0.72, palAtmo[2] * 0.72);
        _skyCurCol.lerpColors(_skySpaceCol, _exoSkyCol, atmoT);
      }
      scene.background.copy(_skyCurCol);
      if (!scene.fog) scene.fog = new THREE.FogExp2(_skyCurCol.getHex(), 0.001);
      scene.fog.color.copy(_skyCurCol);
      const entryHaze = Math.sin(atmoT * Math.PI) * 0.014;
      scene.fog.density = atmoT * 0.0115 + entryHaze;
    } else {
      _skyCurCol.copy(_skySpaceCol);
      scene.background.copy(_skySpaceCol);
      if (scene.fog) scene.fog = null;
    }

    if (skybox) {
      skybox.mat.opacity = 0.92 * (1.0 - atmoT);
      const inSolarLocalSky = isSolarSystemBranch(state) && !isBlackHoleBranch(state) && (state.activeLayerIdx === 2 || state.activeLayerIdx === 3);
      const zAlpha = inSolarLocalSky ? 1.0 : 0.0;
      const sunIdx = (inSolarLocalSky && state.birthdayInfo) ? state.birthdayInfo.sunSignIdx : -1;
      const nightIdx = (inSolarLocalSky && state.birthdayInfo) ? state.birthdayInfo.midnightSignIdx : -1;
      skybox.updateZodiacAppearance(zAlpha, sunIdx, nightIdx, inSolarLocalSky ? state.selectedZodiacIdx : -1);
      if (!inSolarLocalSky && state.zodiacFocusActive) state.zodiacFocusActive = false;
    }

    let bestIdx = 0, bestDist = Infinity;
    for (let i = 0; i < LAYERS.length; i++) {
      if (isRealEarthBranch(state) && (i === 4 || i === 5)) continue;
      const d = Math.abs(LAYERS[i].exp - state.currentExp);
      if (d < bestDist) { bestDist = d; bestIdx = i; }
    }

    if (bestIdx !== state.activeLayerIdx) {
      state.activeLayerIdx = bestIdx;
      state.hoveredPoi = null;
      state.hoveredTerrainData = null;
      scaleTickEls.forEach((el, idx) => el.classList.toggle('current', idx === bestIdx));
      if (globalDirLight) {
        // Let Sun PointLight drive realistic day/night contrast in L3 star systems
        globalDirLight.intensity = (bestIdx === 2 && !isBlackHoleBranch(state)) ? 0.12 : 1.48;
      }
      renderBreadcrumb();
      updateTopBadge();
      updateScannerUI();
      syncWonderPhotoUI();
      const showContour = bestIdx === 6 && !isWorldWonderBranch(state);
      dom.btnContour.classList.toggle('hidden', !showContour);
      dom.btnContour.classList.toggle('flex', showContour);
    }

    let builtThisFrame = false;
    const layerAlphas = new Array(LAYERS.length).fill(0);
    for (let i = 0; i < LAYERS.length; i++) {
      if (isRealEarthBranch(state) && (i === 4 || i === 5)) {
        if (layerInstances[i]) layerInstances[i].group.visible = false;
        continue;
      }
      const layer = LAYERS[i], deltaE = layer.exp - state.currentExp;
      const [spanNeg, spanPos] = getLayerSpans(i);
      if (deltaE < spanNeg || deltaE > spanPos) {
        if (layerInstances[i]) layerInstances[i].group.visible = false;
        continue;
      }
      if ((layerDirty[i] || !layerInstances[i]) && !builtThisFrame) {
        ensureLayerBuilt(i);
        builtThisFrame = true;
      }
      const inst = layerInstances[i];
      if (!inst) continue;

      inst.group.visible = true;
      const visualRate = (isRealEarthBranch(state) && i === 6 && deltaE < 0)
        ? getTransitionVisualRate(3)
        : (deltaE >= 0
          ? (i < LAYERS.length - 1 ? getTransitionVisualRate(i) : getTransitionVisualRate(LAYERS.length - 2))
          : (i > 0 ? getTransitionVisualRate(i - 1) : getTransitionVisualRate(0)));
      inst.group.scale.setScalar(Math.max(0.015, Math.min(32, Math.pow(10, deltaE * visualRate))));

      let alpha = 1.0;
      if (deltaE < spanNeg * 0.32) {
        const u = Math.max(0, Math.min(1, (deltaE - spanNeg) / (spanNeg * 0.32 - spanNeg)));
        alpha = u * u * (3 - 2 * u);
      } else if (deltaE > spanPos * 0.32) {
        const u = Math.max(0, Math.min(1, (spanPos - deltaE) / (spanPos - spanPos * 0.32)));
        alpha = u * u * (3 - 2 * u);
      }
      layerAlphas[i] = alpha;

      inst.materials.forEach((m, mi) => {
        const base = inst.baseOpacities[mi] !== undefined ? inst.baseOpacities[mi] : 1.0;
        if (m.uniforms && m.uniforms.uOpacity) m.uniforms.uOpacity.value = base * alpha;
        else if ('opacity' in m) m.opacity = base * alpha;
      });
      inst.update(dt, elapsedTime, _skyCurCol);
      inst.group.position.set(0, 0, 0);
    }

    // Lock L3 <-> L4 planetary rotation, sun direction, and opacity crossfade
    if (layerInstances[2] && layerInstances[2].planetObjs && layerInstances[3] && layerInstances[3].group.visible) {
      const selIdx = state.branchPath[2] || 0;
      const selP = layerInstances[2].planetObjs.find((p) => p.index === selIdx);
      const l4 = layerInstances[3];
      if (selP) {
        if (l4.planetMesh && selP.spinMesh) {
          l4.planetMesh.rotation.y = selP.spinMesh.rotation.y;
          if (l4.cloudMesh) l4.cloudMesh.rotation.y = selP.spinMesh.rotation.y + 0.08;
        }
        if (l4.sunDir && selP.localPos && selP.localPos.lengthSq() > 0.01) {
          l4.sunDir.copy(selP.localPos).negate().normalize();
        }
        if (selP.planetMat) {
          const l4A = layerAlphas[3];
          selP.planetMat.opacity = layerAlphas[2] * Math.max(0, 1.0 - l4A * 1.15);
        }
      }
    }

    // Bidirectional spatial-anchor zoom
    const anchorPairs = isRealEarthBranch(state) ? [[0,1],[1,2],[2,3]] : [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]];
    for (const [pIdx, cIdx] of anchorPairs) {
      const hiExp = LAYERS[pIdx].exp, loExp = LAYERS[cIdx].exp;
      if (state.currentExp <= hiExp && state.currentExp >= loExp) {
        const t = Math.max(0, Math.min(1, (hiExp - state.currentExp) / Math.max(0.001, hiExp - loExp)));
        const w = t * t * (3 - 2 * t);
        const anchorLocal = getLayerChildAnchorLocal(pIdx);
        if (anchorLocal.lengthSq() > 1e-6) {
          const pInst = layerInstances[pIdx], cInst = layerInstances[cIdx];
          if (pInst && pInst.group && pInst.group.visible) {
            const sParent = pInst.group.scale.x;
            pInst.group.position.copy(anchorLocal).multiplyScalar((1 - w) - sParent);
          }
          if (cInst && cInst.group && cInst.group.visible) {
            cInst.group.position.copy(anchorLocal).multiplyScalar(1 - w);
          }
        }
        break;
      }
    }

    // Cinematic space-to-ground landing on Real Earth
    if (isRealEarthBranch(state) && state.currentExp < LAYERS[3].exp) {
      const tDive = Math.max(0, Math.min(1, (LAYERS[3].exp - state.currentExp) / (LAYERS[3].exp - LAYERS[6].exp)));
      const wDive = tDive * tDive * (3 - 2 * tDive);
      const l4Inst = layerInstances[3], l7Inst = layerInstances[6];
      if (l4Inst && l4Inst.group && l4Inst.group.visible) {
        const dropPhase = Math.max(0, (tDive - 0.38) / 0.62);
        l4Inst.group.position.set(0, -dropPhase * dropPhase * 22.0, 0);
      }
      if (l7Inst && l7Inst.group && l7Inst.group.visible) {
        const riseT = Math.max(0, Math.min(1, (tDive - 0.42) / 0.58));
        const riseW = riseT * riseT * (3 - 2 * riseT);
        l7Inst.group.position.set(0, -(1 - riseW) * 11.0, 0);
        l7Inst.materials.forEach((m, mi) => {
          const base = l7Inst.baseOpacities[mi] !== undefined ? l7Inst.baseOpacities[mi] : 1.0;
          if (m.uniforms && m.uniforms.uOpacity) m.uniforms.uOpacity.value = base * riseW;
          else if ('opacity' in m) m.opacity = base * riseW;
        });
      }
      if (landingClouds) {
        const cloudEnv = Math.sin(Math.max(0, Math.min(1, (tDive - 0.25) / 0.68)) * Math.PI);
        landingClouds.visible = cloudEnv > 0.02;
        if (landingClouds.visible) {
          landingClouds.position.y = (tDive - 0.55) * 28.0;
          landingCloudMats.forEach((m, idx) => { m.opacity = cloudEnv * (0.28 + (idx % 3) * 0.10); });
        }
      }
      if (!state.isDragging && Math.abs(state.zoomVelocity) > 0.03) {
        const divePitchGoal = 0.48 + Math.sin(wDive * Math.PI) * 0.55;
        state.targetPitch += (divePitchGoal - state.targetPitch) * Math.min(1, dt * 2.6);
      }
    } else if (landingClouds) {
      landingClouds.visible = false;
    }

    if (!builtThisFrame && !state.isDragging) {
      const nextIdx = (isRealEarthBranch(state) && state.activeLayerIdx === 3) ? 6 : (state.activeLayerIdx + 1);
      if (nextIdx < LAYERS.length && (layerDirty[nextIdx] || !layerInstances[nextIdx])) {
        ensureLayerBuilt(nextIdx);
      }
    }

    const curL = LAYERS[state.activeLayerIdx], sc = getActiveSupercluster(state), earthSite = getActiveEarthSite(state), solarP = getActiveSolarPlanet(state), bh = getBlackHoleType(state);
    let dynTitle = curL.zh, dynEn = curL.en;
    if (state.activeLayerIdx === 1) { dynTitle = isLaniakeaBranch(state) ? '銀河系 • 棒旋結構與暗塵埃帶' : `${sc.galaxyName}（${sc.shortName}）`; dynEn = isLaniakeaBranch(state) ? 'MILKY WAY (SBbc)' : 'EXTRAGALACTIC'; }
    else if (state.activeLayerIdx === 2) {
      if (bh) { dynTitle = bh === 'ngc4889' ? 'NGC 4889* 極端黑洞 (210 億 M☉)' : (bh === 'm87' ? 'M87* 黑洞與相對論噴流' : '人馬座 A* 黑洞與 S2 軌道'); dynEn = 'RELATIVISTIC BLACK HOLE'; }
      else { dynTitle = isSolarSystemBranch(state) ? '太陽系 • 克卜勒軌道與相對亮度' : `${sc.shortName} • 獨立系外恆星系`; dynEn = isSolarSystemBranch(state) ? 'KEPLERIAN SOLAR SYSTEM' : 'EXO-STAR SYSTEM'; }
    } else if (state.activeLayerIdx === 3) { dynTitle = bh ? '事件視界邊界 • 不可再深入' : (isRealEarthBranch(state) ? '地球 • NASA 衛星圖資與世界奇景' : (solarP ? `${solarP.name} • 軌道實景` : `${sc.shortName} • 獨立系外行星`)); dynEn = bh ? 'EVENT HORIZON LIMIT' : (isRealEarthBranch(state) ? 'BLUE MARBLE EARTH' : (solarP ? `FLUX ${solarP.relFlux}x` : 'EXOPLANET')); }
    else if (state.activeLayerIdx === 6) {
      if (isRealEarthBranch(state) && state.customEarthTarget) { dynTitle = `全球真實地表 • ${state.customEarthTarget.label}`; dynEn = 'GLOBAL SAT + SRTM'; }
      else if (isWorldWonderBranch(state) && earthSite) { dynTitle = `世界奇景 3D 實景 • ${earthSite.shortName}`; dynEn = '3D WONDER'; }
      else { dynTitle = isRealTaiwanBranch(state) ? '終局：台灣真實衛星與 SRTM 地形' : `終局：${solarP ? solarP.shortName : sc.shortName} 400km 地貌`; dynEn = isRealTaiwanBranch(state) ? 'TAIWAN SRTM' : 'SURFACE 400KM'; }
    }

    const badgeTxt = `${curL.code} • ${dynEn}`;
    if (badgeTxt !== prevBadgeText) { dom.layerBadge.textContent = badgeTxt; prevBadgeText = badgeTxt; }
    if (dynTitle !== prevTitleText) { dom.layerTitle.textContent = dynTitle; prevTitleText = dynTitle; }

    const readableTxt = formatScaleReadable(state.currentExp);
    const expTxt = formatSciNotation(state.currentExp);
    if (readableTxt !== prevScaleReadable) { dom.scaleReadable.textContent = readableTxt; prevScaleReadable = readableTxt; }
    if (expTxt !== prevScaleExp) { dom.scaleExponent.textContent = expTxt; prevScaleExp = expTxt; }

    const fillPct = `${Math.max(0, Math.min(100, ((MAX_EXP - state.currentExp) / (MAX_EXP - MIN_EXP)) * 100)).toFixed(1)}%`;
    if (fillPct !== prevScaleFillPct) { dom.scaleFill.style.height = fillPct; prevScaleFillPct = fillPct; }

    updateOrbitalClockUI();
    syncPoiMarkers();
    syncZodiacLabels();
    audio.update(state.currentExp, state.zoomVelocity);
  }

  function bindEvents() {
    dom.container.addEventListener('wheel', (e) => {
      e.preventDefault();
      state.autoDive = false;
      state.zodiacFocusActive = false;
      updateAutoDiveUI();
      state.targetExp = Math.max(getMinExp(), Math.min(MAX_EXP, state.targetExp - Math.sign(e.deltaY) * Math.min(0.85, Math.abs(e.deltaY) * 0.0055)));
    }, { passive: false });

    dom.container.addEventListener('pointerdown', (e) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 2) {
        const pts = [...activePointers.values()];
        lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        state.isDragging = false;
      } else if (activePointers.size === 1) {
        state.isDragging = true;
        state.lastPointerX = e.clientX;
        state.lastPointerY = e.clientY;
        state.pointerDownX = e.clientX;
        state.pointerDownY = e.clientY;
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!camera) return;
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activePointers.size === 2) {
        const pts = [...activePointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (lastPinchDist > 0) {
          const delta = dist - lastPinchDist;
          state.autoDive = false;
          state.zodiacFocusActive = false;
          updateAutoDiveUI();
          state.targetExp = Math.max(getMinExp(), Math.min(MAX_EXP, state.targetExp - delta * 0.025));
        }
        lastPinchDist = dist;
        return;
      }

      const rect = dom.container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (state.isDragging) {
        const dx = e.clientX - state.lastPointerX, dy = e.clientY - state.lastPointerY;
        if (state.zodiacFocusActive && Math.hypot(dx, dy) > 2) state.zodiacFocusActive = false;
        state.lastPointerX = e.clientX;
        state.lastPointerY = e.clientY;
        state.targetYaw -= dx * 0.0068;
        state.targetPitch = Math.max(-1.48, Math.min(1.48, state.targetPitch + dy * 0.0062));
        return;
      }

      const nowMs = performance.now();
      if (state.activeLayerIdx === 6 && layerInstances[6] && nowMs - lastRaycastTime > 80) {
        lastRaycastTime = nowMs;
        const l7 = layerInstances[6];
        raycaster.setFromCamera(pointerNDC, camera);
        if (l7.isWonder && l7.pickTargets && l7.pickTargets.length > 0) {
          const hits = raycaster.intersectObjects(l7.pickTargets, false);
          if (hits.length > 0) { state.hoveredTerrainData = l7.sampleTelemetryAt(hits[0].object); updateScannerUI(); }
          else if (state.hoveredTerrainData) { state.hoveredTerrainData = null; updateScannerUI(); }
        } else if (l7.terrainMesh) {
          const hits = raycaster.intersectObject(l7.terrainMesh, false);
          if (hits.length > 0) { state.hoveredTerrainData = l7.sampleTelemetryAt(l7.group.worldToLocal(hits[0].point.clone())); updateScannerUI(); }
          else if (state.hoveredTerrainData) { state.hoveredTerrainData = null; updateScannerUI(); }
        }
      }
    });

    const handlePointerEnd = (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = 0;
      const wasDragging = state.isDragging;
      state.isDragging = false;
      if (e.type !== 'pointerup' || !wasDragging || !camera) return;
      const moveDist = Math.hypot(e.clientX - state.pointerDownX, e.clientY - state.pointerDownY);
      if (moveDist < 6 && state.activeLayerIdx === 3 && isRealEarthBranch(state) && layerInstances[3] && layerInstances[3].planetMesh) {
        const rect = dom.container.getBoundingClientRect();
        const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObject(layerInstances[3].planetMesh, false);
        if (hits.length > 0) {
          const localPt = layerInstances[3].planetMesh.worldToLocal(hits[0].point.clone()).normalize();
          const lat = Math.asin(Math.max(-1, Math.min(1, localPt.y))) * (180 / Math.PI);
          const theta = Math.atan2(localPt.z, -localPt.x);
          let lon = (theta * 180 / Math.PI) - 180;
          if (lon < -180) lon += 360;
          if (lon > 180) lon -= 360;
          const latStr = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}`;
          const lonStr = `${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;
          state.customEarthTarget = { lat, lon, label: `${latStr}, ${lonStr}` };
          if (layerInstances[3].syncCustomPin) layerInstances[3].syncCustomPin();
          markDirtyFromLayer(4);
          audio.playPing(698.46, 0.45);
          showToast(`已鎖定全球座標 ${latStr}, ${lonStr} — 滾輪深入即可載入真實衛星影像與 SRTM 地形！`);
          updateScannerUI();
        }
      }
    };

    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);

    const closeBirthdayModal = () => { dom.birthdayModal.classList.add('hidden'); dom.birthdayModal.classList.remove('flex'); };
    const closeHelp = () => { dom.helpModal.classList.add('hidden'); dom.helpModal.classList.remove('flex'); };

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (dom.photoLightbox && !dom.photoLightbox.classList.contains('hidden')) { closePhotoLightbox(); return; }
        if (dom.birthdayModal && !dom.birthdayModal.classList.contains('hidden')) { closeBirthdayModal(); return; }
        if (dom.helpModal && !dom.helpModal.classList.contains('hidden')) { closeHelp(); return; }
      }
      if (document.activeElement === dom.seedInput || document.activeElement === dom.bdayInput) return;
      state.keysDown[e.code] = true;
    });
    window.addEventListener('keyup', (e) => { state.keysDown[e.code] = false; });

    document.addEventListener('visibilitychange', () => {
      isPageHidden = document.hidden;
      if (!isPageHidden) resumeAnimationLoop();
    });

    dom.btnToggleHud.addEventListener('click', () => {
      state.hudCollapsed = !state.hudCollapsed;
      dom.hudBody.classList.toggle('hidden', state.hudCollapsed);
      dom.btnToggleHud.textContent = state.hudCollapsed ? '▴' : '▾';
      audio.playPing(523.25, 0.35);
    });

    document.getElementById('btn-dive-next').addEventListener('click', () => {
      state.autoDive = false;
      updateAutoDiveUI();
      const maxIdx = isBlackHoleBranch(state) ? 3 : LAYERS.length - 1;
      if (isBlackHoleBranch(state) && state.activeLayerIdx >= 3) {
        showToast('已達事件視界極限：黑洞內不存在行星或地表');
        return;
      }
      const nextLayerIdx = (isRealEarthBranch(state) && state.activeLayerIdx === 3) ? 6 : Math.min(maxIdx, state.activeLayerIdx + 1);
      state.targetExp = LAYERS[nextLayerIdx].exp;
      audio.playPing(659.25, 0.5);
    });
    document.getElementById('btn-zoom-out').addEventListener('click', () => {
      state.autoDive = false;
      updateAutoDiveUI();
      const prevIdx = (isRealEarthBranch(state) && state.activeLayerIdx === 6) ? 3 : Math.max(0, state.activeLayerIdx - 1);
      if (prevIdx === 0) state.manualLockL1 = false;
      state.targetExp = LAYERS[prevIdx].exp;
      audio.playPing(392.0, 0.5);
    });

    if (dom.btnRaytrace) {
      dom.btnRaytrace.addEventListener('click', () => {
        state.rayTraceEnabled = !state.rayTraceEnabled;
        dom.btnRaytrace.classList.toggle('active', state.rayTraceEnabled);
        dom.btnRaytrace.innerHTML = `<span>${state.rayTraceEnabled ? '⚡ 光追 ON' : '⚡ 光追 OFF'}</span>`;
        audio.playPing(state.rayTraceEnabled ? 783.99 : 392.0, 0.4);
        showToast(state.rayTraceEnabled ? '⚡ 已開啟全宇宙即時 GLSL 光線追蹤（黑洞光子環、日食月影、血月月食、海洋菲涅爾與山脈自陰影）' : '已關閉即時光線追蹤');
      });
    }

    if (dom.btnSats) {
      dom.btnSats.addEventListener('click', () => {
        state.showSatellites = !state.showSatellites;
        dom.btnSats.classList.toggle('active', state.showSatellites);
        audio.playPing(state.showSatellites ? 698.46 : 392.0, 0.42);
        if (state.showSatellites && !(state.activeLayerIdx === 3 && isRealEarthBranch(state))) {
          state.branchPath = [0, 0, 0, 0];
          state.manualLockL1 = true;
          state.autoDive = false;
          updateAutoDiveUI();
          markDirtyFromLayer(2);
          ensureLayerBuilt(3);
          state.targetExp = LAYERS[3].exp;
          showToast('🛰 已飛往地球軌道並開啟 7 顆真實人造衛星 (ISS / 福衛五號 / 哈伯 / 向日葵九號)');
        } else {
          showToast(state.showSatellites ? '🛰 已開啟地球上空真實人造衛星 (NORAD)' : '已隱藏地球衛星圖層');
        }
      });
    }

    dom.btnZodiac.addEventListener('click', () => {
      state.showZodiac = !state.showZodiac;
      if (!state.showZodiac) state.zodiacFocusActive = false;
      dom.btnZodiac.classList.toggle('active', state.showZodiac);
      if (layerInstances[2] && layerInstances[2].syncBirthdaySightlines) layerInstances[2].syncBirthdaySightlines(true);
      audio.playPing(state.showZodiac ? 659.25 : 392.0, 0.42);
      const inSolar = isSolarSystemBranch(state) && !isBlackHoleBranch(state) && (state.activeLayerIdx === 2 || state.activeLayerIdx === 3);
      if (state.showZodiac && !inSolar) {
        showToast('已開啟 12 星座（僅於太陽系 L3/L4 本地星空可見，他星系不顯示地球星座）');
      } else {
        showToast(state.showZodiac ? '已開啟太陽系黃道 12 星座連線與星名' : '已隱藏 12 星座圖層');
      }
      updateScannerUI();
    });

    dom.btnBirthday.addEventListener('click', () => {
      renderBirthdayPreview(dom.bdayInput.value || '2000-01-01');
      dom.birthdayModal.classList.remove('hidden');
      dom.birthdayModal.classList.add('flex');
      audio.playPing(587.33, 0.45);
    });
    document.getElementById('btn-close-bday').addEventListener('click', closeBirthdayModal);
    dom.birthdayModal.addEventListener('click', (e) => { if (e.target === dom.birthdayModal) closeBirthdayModal(); });
    dom.bdayInput.addEventListener('input', () => { if (dom.bdayInput.value) renderBirthdayPreview(dom.bdayInput.value); });
    document.getElementById('btn-bday-today').addEventListener('click', () => { dom.bdayInput.value = TODAY_STR; renderBirthdayPreview(TODAY_STR); });
    document.getElementById('btn-bday-random').addEventListener('click', () => {
      const y = 1975 + Math.floor(Math.random() * 45), m = 1 + Math.floor(Math.random() * 12), d = 1 + Math.floor(Math.random() * 28);
      const ds = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      dom.bdayInput.value = ds;
      renderBirthdayPreview(ds);
    });
    document.getElementById('btn-bday-apply').addEventListener('click', () => activateBirthdayCosmos(dom.bdayInput.value || '2000-01-01', 2));
    document.getElementById('btn-bday-go-earth').addEventListener('click', () => activateBirthdayCosmos(dom.bdayInput.value || '2000-01-01', 3));
    document.getElementById('btn-exit-bday').addEventListener('click', exitBirthdayMode);
    document.getElementById('btn-bday-look-sun').addEventListener('click', () => {
      if (!state.birthdayInfo || !skybox) return;
      state.selectedZodiacIdx = state.birthdayInfo.sunSignIdx;
      state.zodiacFocusActive = true;
      state.autoOrbit = false;
      dom.btnAutoOrbit.classList.remove('active');
      audio.playPing(659.25, 0.45);
      showToast(`無遮擋仰望生日太陽星座：${state.birthdayInfo.sunZodiac.symbol} ${state.birthdayInfo.sunZodiac.zh}`);
      updateScannerUI();
    });
    document.getElementById('btn-bday-look-night').addEventListener('click', () => {
      if (!state.birthdayInfo || !skybox) return;
      state.selectedZodiacIdx = state.birthdayInfo.midnightSignIdx;
      state.zodiacFocusActive = true;
      state.autoOrbit = false;
      dom.btnAutoOrbit.classList.remove('active');
      audio.playPing(587.33, 0.45);
      showToast(`無遮擋仰望當夜子夜中天星空：${state.birthdayInfo.midnightZodiac.symbol} ${state.birthdayInfo.midnightZodiac.zh}`);
      updateScannerUI();
    });
    document.getElementById('btn-bday-earth').addEventListener('click', () => {
      if (!state.birthdayInfo) return;
      state.branchPath = [0, 0, 0, 0];
      ensureLayerBuilt(3);
      state.targetExp = LAYERS[3].exp;
      audio.playPing(523.25, 0.45);
      showToast(`切換至 ${state.birthdayInfo.dateStr} 地月視角（${state.birthdayInfo.moonPhaseName}）`);
    });

    dom.btnJumpBh.addEventListener('click', () => {
      state.autoDive = false;
      updateAutoDiveUI();
      const curBh = getBlackHoleType(state);
      if (curBh === 'sgra') { state.branchPath = [1, 0, 0, 0]; showToast('已飛往室女座 M87* 黑洞 (65 億 M☉)'); }
      else if (curBh === 'm87') { state.branchPath = [4, 0, 0, 0]; showToast('已飛往后髮座 NGC 4889* 極端黑洞 (210 億 M☉)'); }
      else { state.branchPath = [0, 3, 0, 0]; showToast('已飛往銀河核心人馬座 A* 黑洞 (430 萬 M☉)'); }
      state.manualLockL1 = true;
      markDirtyFromLayer(1);
      ensureLayerBuilt(2);
      state.targetExp = LAYERS[2].exp;
      audio.playPing(523.25, 0.65);
      updateScannerUI();
    });

    dom.btnTimeScale.addEventListener('click', () => {
      state.timeScaleIdx = (state.timeScaleIdx + 1) % TIME_PRESETS.length;
      const mult = TIME_PRESETS[state.timeScaleIdx];
      setTimeMultiplier(mult);
      audio.playPing(mult === 0 ? 349.23 : 587.33, 0.4);
      showToast(`時間倍率已切換：${formatTimeMultiplier(mult).full}`);
    });
    if (dom.speedSlider) {
      dom.speedSlider.addEventListener('input', () => {
        const expVal = parseFloat(dom.speedSlider.value);
        setTimeMultiplier(Math.pow(10, expVal), false);
      });
    }
    if (dom.btnSpdPause) dom.btnSpdPause.addEventListener('click', () => { setTimeMultiplier(0); showToast('已暫停時間模擬'); });
    if (dom.btnSpd1x) dom.btnSpd1x.addEventListener('click', () => { setTimeMultiplier(1); showToast('已設為 1× 地球真實即時速度'); });
    if (dom.btnSpdRot) dom.btnSpdRot.addEventListener('click', () => { setTimeMultiplier(1e4); showToast('已設為 10⁴×（便於觀察行星自轉差異）'); });
    if (dom.btnSpdOrb) dom.btnSpdOrb.addEventListener('click', () => { setTimeMultiplier(3.15576e6); showToast('已設為 3.16×10⁶×（1 秒 = 36.5 天，便於觀察公轉）'); });

    dom.btnAutoOrbit.addEventListener('click', () => {
      state.autoOrbit = !state.autoOrbit;
      dom.btnAutoOrbit.classList.toggle('active', state.autoOrbit);
      audio.playPing(state.autoOrbit ? 587.33 : 392.0, 0.45);
      showToast(state.autoOrbit ? '已開啟 360° 軌道全景環繞' : '已暫停自動環繞');
    });
    dom.btnAutoDive.addEventListener('click', () => {
      if (state.currentExp <= 5.7) { state.targetExp = 26.0; state.currentExp = 26.0; }
      state.autoDive = !state.autoDive;
      updateAutoDiveUI();
      audio.playPing(state.autoDive ? 659.25 : 392.0, 0.5);
    });
    dom.btnContour.addEventListener('click', () => {
      state.contourMode = !state.contourMode;
      dom.btnContour.classList.toggle('active', state.contourMode);
      if (layerInstances[6] && !layerInstances[6].isWonder) layerInstances[6].setContour(state.contourMode);
      audio.playPing(523.25, 0.45);
      showToast(state.contourMode ? '已開啟衛星等高線模式' : '已切換為自然遙測地貌');
    });
    dom.btnAudio.addEventListener('click', () => {
      const on = audio.toggle();
      dom.btnAudio.classList.toggle('active', on);
      dom.audioIcon.textContent = on ? '🔊' : '🔇';
      dom.audioLabel.textContent = on ? '懸空音開' : '音效關';
    });

    document.getElementById('btn-apply-seed').addEventListener('click', () => {
      const val = dom.seedInput.value.trim() || 'SEED-2026-TW';
      state.masterSeed = val;
      dom.seedInput.value = val;
      markDirtyFromLayer(0);
      ensureLayerBuilt(state.activeLayerIdx);
      updateScannerUI();
      audio.playPing(587.33, 0.55);
      showToast(`已重建確定性宇宙：${val}`);
    });
    document.getElementById('btn-random-seed').addEventListener('click', () => {
      const tag = 'COSMOS-' + Math.floor(1000 + Math.random() * 9000) + '-TW';
      dom.seedInput.value = tag;
      state.masterSeed = tag;
      markDirtyFromLayer(0);
      ensureLayerBuilt(state.activeLayerIdx);
      updateScannerUI();
      audio.playPing(659.25, 0.55);
      showToast(`隨機宇宙已生成：${tag}`);
    });
    document.getElementById('btn-copy-seed').addEventListener('click', () => {
      const fullCode = `${state.masterSeed} [${state.branchPath.join('-')}]`;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(fullCode).catch(() => {});
      else {
        const ta = document.createElement('textarea');
        ta.value = fullCode;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch {}
        document.body.removeChild(ta);
      }
      showToast(`已複製宇宙座標碼：${fullCode}`);
    });

    document.getElementById('wphoto-frame').addEventListener('click', openPhotoLightbox);
    document.getElementById('btn-wphoto-expand').addEventListener('click', openPhotoLightbox);
    document.getElementById('btn-wphoto-close').addEventListener('click', () => {
      state.photoCardDismissed = true;
      dom.wonderPhotoCard.classList.add('hidden');
      showToast('已收合實拍圖（切換景觀時會自動再顯示）');
    });
    document.getElementById('btn-lb-close').addEventListener('click', closePhotoLightbox);
    document.getElementById('btn-lb-back').addEventListener('click', closePhotoLightbox);
    dom.photoLightbox.addEventListener('click', (e) => { if (e.target === dom.photoLightbox) closePhotoLightbox(); });

    document.getElementById('btn-help').addEventListener('click', () => { dom.helpModal.classList.remove('hidden'); dom.helpModal.classList.add('flex'); });
    document.getElementById('btn-close-help').addEventListener('click', closeHelp);
    document.getElementById('btn-help-ok').addEventListener('click', closeHelp);
    dom.helpModal.addEventListener('click', (e) => { if (e.target === dom.helpModal) closeHelp(); });

    window.addEventListener('resize', () => {
      if (!renderer || !camera) return;
      const w = Math.max(1, dom.container.clientWidth || window.innerWidth), h = Math.max(1, dom.container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
  }

  function showFallback(msg) {
    if (dom.webglFallback) {
      dom.webglFallback.classList.remove('hidden');
      dom.webglFallback.classList.add('flex');
      if (dom.webglFallbackMsg && msg) dom.webglFallbackMsg.textContent = msg;
    }
  }

  function animate(now) {
    if (isPageHidden || isLightboxOpen) {
      animFrameId = null;
      return;
    }
    try {
      const dt = Math.min(0.05, Math.max(0.0001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;
      frameCount++;
      fpsTimer += dt;
      if (fpsTimer >= 0.6) {
        dom.fpsBadge.textContent = `${Math.round(frameCount / fpsTimer)} FPS`;
        frameCount = 0;
        fpsTimer = 0;
      }
      updateScaleEngine(dt, elapsed);
      renderer.render(scene, camera);
      runtimeErrorCount = 0;
      animFrameId = requestAnimationFrame(animate);
    } catch {
      runtimeErrorCount++;
      if (runtimeErrorCount <= 3) animFrameId = requestAnimationFrame(animate);
      else showFallback('3D 場景執行時發生異常，已安全停止動畫迴圈。請重新整理頁面再試。');
    }
  }

  function resumeAnimationLoop() {
    if (isPageHidden || isLightboxOpen || animFrameId !== null) return;
    lastTime = performance.now();
    animFrameId = requestAnimationFrame(animate);
  }

  function initApp() {
    if (typeof window.THREE === 'undefined') {
      showFallback('Three.js 3D 函式庫尚未載入，請確認網路連線後重新整理頁面。');
      return;
    }
    try {
      initSharedParticleTextures();
      const w = Math.max(1, dom.container.clientWidth || window.innerWidth);
      const h = Math.max(1, dom.container.clientHeight || window.innerHeight);
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x010308);
      camera = new THREE.PerspectiveCamera(46, w / h, 0.05, 500);
      camera.position.set(0, 6, 30);

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      dom.container.appendChild(renderer.domElement);

      renderer.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = null; }
        showToast('WebGL 繪圖內容暫時中斷，正在嘗試恢復...');
      }, false);
      renderer.domElement.addEventListener('webglcontextrestored', () => {
        markDirtyFromLayer(0);
        ensureLayerBuilt(state.activeLayerIdx);
        resumeAnimationLoop();
        showToast('WebGL 繪圖已恢復');
      }, false);

      scene.add(new THREE.AmbientLight(0x2d3b52, 0.56));
      globalDirLight = new THREE.DirectionalLight(0xfff7ed, 1.48);
      globalDirLight.position.set(24, 16, 18);
      scene.add(globalDirLight);

      skybox = buildDeepSpaceSkybox(state);
      scene.add(skybox.group);
      buildLandingClouds();
      initScaleTicksUI();
      if (scaleTickEls[0]) scaleTickEls[0].classList.add('current');
      initZodiacTagsUI();
      ensureLayerBuilt(0);
      setTimeMultiplier(1);
      renderBreadcrumb();
      updateTopBadge();
      updateScannerUI();
      bindEvents();

      lastTime = performance.now();
      animFrameId = requestAnimationFrame(animate);
    } catch {
      showFallback('無法建立 WebGL 繪圖環境，請確認瀏覽器支援 WebGL。');
    }
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();

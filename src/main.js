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
  NASA_PHOTO_GALLERY,
  SUPERCLUSTERS,
  ZODIAC_CONSTELLATIONS,
  EARTH_SATELLITES_NORAD,
  EARTH_SITES,
  SOLAR_SYSTEM_DATA,
  SPACECRAFT_SCALE_DATA,
  MICRO_SCALE_DATA,
  LAYERS,
  REALISM_TIERS,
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
  isMilkyWayBranch,
  getActiveLocalGalaxy,
  getBlackHoleType,
  isBlackHoleBranch,
  getActiveNearbyStar,
  isSolarSystemBranch,
  getActiveSolarPlanet,
  isRealEarthBranch,
  getActiveEarthSite,
  isRealTaiwanBranch,
  isWorldWonderBranch,
  buildDeepSpaceSkybox,
  buildL0CMB,
  buildL1CosmicWeb,
  buildLocalGroup,
  buildL2Galaxy,
  buildInterstellar,
  buildOortHeliosphere,
  buildL3StarSystem,
  buildL4Planet,
  buildOceanPlaneLayer,
  buildL7Surface,
  buildSpacecraftScale,
  buildMicroScale
} from './layers.js';
import {
  COMPARABLE_ENTITIES,
  GUIDED_MISSIONS,
  formatRatioReadable,
  renderComparatorCanvas,
  exportCosmicPostcard
} from './tools_ui.js';
import {
  buildAstronomicalCalendar,
  exportCalendarToICS
} from './calendar.js';
import { buildGroundSkyObservatory } from './ground_sky.js';
import {
  GROUND_OBSERVATION_SITES,
  TAIPEI_UTC_OFFSET_MS,
  getAzimuthCompassLabel
} from './ground_sky_math.js';

(function () {
  'use strict';

  const LAYER_IDX = Object.fromEntries(LAYERS.map((l, idx) => [l.key, idx]));
  const LAYER_BRANCH_SLOT = {
    cosmic_web: 'sc',
    local_group: 'localGal',
    galaxy: 'galCore',
    interstellar: 'star',
    solar_system: 'planet',
    planet: 'site'
  };
  const BRANCH_RESET_ORDER = ['sc', 'localGal', 'galCore', 'star', 'planet', 'site', 'focusMode'];

  let renderer, scene, camera, skybox, groundSky = null, globalDirLight;
  let landingClouds = null, landingCloudMats = [];
  let animFrameId = null, runtimeErrorCount = 0, lastRaycastTime = 0;
  let isPageHidden = false, isLightboxOpen = false;
  const isMobileTier = window.innerWidth < 768 || (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);
  let lastTime = performance.now(), elapsed = 0, frameCount = 0, fpsTimer = 0;
  let curPixelRatioCap = Math.min(window.devicePixelRatio || 1, isMobileTier ? 1.05 : 1.25), lowFpsStreak = 0, highFpsStreak = 0;

  const audio = new CosmicAudioSynth();
  const TODAY_STR = getTodayDateStr();

  const state = {
    masterSeed: 'SEED-2026-TW',
    branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' },
    manualLockL1: false,
    aimedSuperclusterIdx: 0,
    currentExp: MAX_EXP, targetExp: MAX_EXP, zoomVelocity: 0, activeLayerIdx: 0,
    autoDive: false, autoOrbit: false, contourMode: false, hudCollapsed: false,
    timeScaleIdx: 0, timeMultiplier: 1,
    customEarthTarget: null, pointerDownX: 0, pointerDownY: 0,
    epochJ2000Days: dateStrToJ2000Days(TODAY_STR),
    showZodiac: true, showSatellites: true, meteorShowerActive: false, rayTraceEnabled: true, selectedZodiacIdx: -1, zodiacFocusActive: false, birthdayInfo: null, photoCardDismissed: false,
    groundSkyActive: false, gsSiteId: 'hehuan', gsDateStr: TODAY_STR, gsHour: 22.0, gsPlaying: false, gsShowGrid: false, gsShowClouds: true, gsShowMeteors: true,
    gsAzDeg: 52, gsTargetAzDeg: 52, gsAltDeg: 15, gsTargetAltDeg: 15, gsFov: 70, gsTargetFov: 70,
    simSolarDays: 0,
    orbitYaw: 0.45, orbitPitch: 0.30, targetYaw: 0.45, targetPitch: 0.30,
    isDragging: false, lastPointerX: 0, lastPointerY: 0,
    microOrbitalMode: '1s', microFusionStep: 0, pendingMissionPhoto: null,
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
    groundLabels: document.getElementById('ground-sky-labels'), groundBar: document.getElementById('ground-controls-bar'),
    topHeader: document.getElementById('top-hud-header'), topCard: document.getElementById('top-hud-card'),
    bottomHud: document.getElementById('bottom-hud'), scaleBarAside: document.getElementById('scale-bar-aside'),
    onboardingBanner: document.getElementById('onboarding-banner'),
    btnToolsToggle: document.getElementById('btn-tools-toggle'), toolsPopover: document.getElementById('tools-popover'),
    btnResetView: document.getElementById('btn-reset-view'), btnResetToday: document.getElementById('btn-reset-today'), btnResetTodayTop: document.getElementById('btn-reset-today-top'),
    btnRaytrace: document.getElementById('btn-raytrace'),
    breadcrumb: document.getElementById('breadcrumb-bar'), seedInput: document.getElementById('seed-input'),
    layerBadge: document.getElementById('layer-badge'), realismBadge: document.getElementById('realism-badge'), layerTitle: document.getElementById('layer-title'), layerDesc: document.getElementById('layer-desc'),
    scaleReadable: document.getElementById('scale-readable'), scaleExponent: document.getElementById('scale-exponent'),
    orbitalClockLabel: document.getElementById('orbital-clock-label'), orbitalClockValue: document.getElementById('orbital-clock-value'),
    scannerHeader: document.getElementById('scanner-header'), scannerStatus: document.getElementById('scanner-status'), scannerGrid: document.getElementById('scanner-grid'),
    scaleTicks: document.getElementById('scale-ticks'), scaleFill: document.getElementById('scale-progress-fill'),
    fpsBadge: document.getElementById('fps-badge'), nasaBadge: document.getElementById('nasa-badge'), orbitBadge: document.getElementById('orbit-badge'),
    contextHint: document.getElementById('context-hint'),
    btnBirthday: document.getElementById('btn-birthday'), btnZodiac: document.getElementById('btn-zodiac'), btnGroundSky: document.getElementById('btn-ground-sky'), btnGeminids: document.getElementById('btn-geminids'), btnSats: document.getElementById('btn-sats'),
    birthdayModal: document.getElementById('birthday-modal'), bdayInput: document.getElementById('bday-input'),
    birthdayBanner: document.getElementById('birthday-banner'), bdayBannerDate: document.getElementById('bday-banner-date'),
    bdayBannerSign: document.getElementById('bday-banner-sign'), bdayBannerSummary: document.getElementById('bday-banner-summary'),
    bdayPrevTropical: document.getElementById('bday-prev-tropical'), bdayPrevIau: document.getElementById('bday-prev-iau'),
    bdayPrevMidnight: document.getElementById('bday-prev-midnight'), bdayPrevMoon: document.getElementById('bday-prev-moon'),
    bdayPrevPlanets: document.getElementById('bday-prev-planets'),
    btnJumpBh: document.getElementById('btn-jump-bh'), btnTimeScale: document.getElementById('btn-time-scale'),
    speedControlBar: document.getElementById('speed-control-bar'),
    speedSlider: document.getElementById('speed-slider'), speedReadout: document.getElementById('speed-readout'),
    btnSpdPause: document.getElementById('btn-spd-pause'), btnSpd1x: document.getElementById('btn-spd-1x'),
    btnSpdRot: document.getElementById('btn-spd-rot'), btnSpdOrb: document.getElementById('btn-spd-orb'),
    btnAutoOrbit: document.getElementById('btn-auto-orbit'), btnAutoDive: document.getElementById('btn-autodive'), autoDiveDot: document.getElementById('autodive-dot'),
    btnContour: document.getElementById('btn-contour'), btnAudio: document.getElementById('btn-audio'), audioIcon: document.getElementById('audio-icon'), audioLabel: document.getElementById('audio-label'),
    btnToggleHud: document.getElementById('btn-toggle-hud'), hudBody: document.getElementById('hud-collapsible-body'),
    btnZoomOutMini: document.getElementById('btn-zoom-out-mini'), btnDiveNextMini: document.getElementById('btn-dive-next-mini'),
    wonderPhotoCard: document.getElementById('wonder-photo-card'), wphotoFrame: document.getElementById('wphoto-frame'),
    wphotoTitle: document.getElementById('wphoto-title'), wphotoImg: document.getElementById('wphoto-img'),
    wphotoSub: document.getElementById('wphoto-sub'), wphotoBadge: document.getElementById('wphoto-badge'),
    wphotoSwitcher: document.getElementById('wphoto-switcher'),
    photoLightbox: document.getElementById('photo-lightbox'), lbImg: document.getElementById('lb-img'),
    lbBadge: document.getElementById('lb-badge'),
    lbTitle: document.getElementById('lb-title'), lbCoords: document.getElementById('lb-coords'),
    lbDesc: document.getElementById('lb-desc'), lbSwitcher: document.getElementById('lb-switcher'),
    helpModal: document.getElementById('help-modal'), toast: document.getElementById('toast'),
    webglFallback: document.getElementById('webgl-fallback'), webglFallbackMsg: document.getElementById('webgl-fallback-msg')
  };

  function isLayerSkipped(i) {
    const k = LAYERS[i].key;
    const fm = state.branch.focusMode || 'surface';
    if (fm === 'hudf') {
      return i > LAYER_IDX.cosmic_web;
    }
    if (k === 'interstellar') {
      return !(isMilkyWayBranch(state) && state.branch.galCore === 0 && !isBlackHoleBranch(state));
    }
    if (k === 'oort') {
      return !isSolarSystemBranch(state);
    }
    if (k === 'orbital' || k === 'regional') {
      return isBlackHoleBranch(state) || fm === 'moon_surface' || fm === 'spacecraft_earth' || fm === 'spacecraft_solar' || fm === 'solar_core';
    }
    if (isBlackHoleBranch(state) && (k === 'planet' ? false : (k === 'orbital' || k === 'regional' || k === 'surface' || k === 'spacecraft' || k === 'micro'))) {
      return true;
    }
    if (k === 'planet' && (fm === 'spacecraft_solar' || fm === 'solar_core')) {
      return true;
    }
    if (k === 'surface' && (fm === 'spacecraft_earth' || fm === 'spacecraft_solar' || fm === 'solar_core')) {
      return true;
    }
    if (k === 'spacecraft') {
      return !(isSolarSystemBranch(state) && (fm === 'spacecraft_earth' || fm === 'spacecraft_solar'));
    }
    if (k === 'micro') {
      return !(isSolarSystemBranch(state) && fm === 'solar_core');
    }
    return false;
  }

  function prevActiveIdx(i) {
    for (let j = i - 1; j >= 0; j--) if (!isLayerSkipped(j)) return j;
    return -1;
  }
  function nextActiveIdx(i) {
    for (let j = i + 1; j < LAYERS.length; j++) if (!isLayerSkipped(j)) return j;
    return -1;
  }

  function getMinExp() {
    const fm = state.branch.focusMode || 'surface';
    if (fm === 'hudf') return LAYERS[LAYER_IDX.cosmic_web].exp - 0.15;
    if (isBlackHoleBranch(state)) return LAYERS[LAYER_IDX.planet].exp;
    if (!isSolarSystemBranch(state)) return LAYERS[LAYER_IDX.surface].exp - 0.15;
    if (fm === 'solar_core') return MIN_EXP;
    if (fm === 'spacecraft_earth' || fm === 'spacecraft_solar') return LAYERS[LAYER_IDX.spacecraft].exp - 1.2;
    return LAYERS[LAYER_IDX.surface].exp - 0.15;
  }

  function getLayerSpans(i) {
    const prev = prevActiveIdx(i);
    const next = nextActiveIdx(i);
    const spanNeg = prev >= 0 ? -(LAYERS[prev].exp - LAYERS[i].exp) * 0.85 : -3.5;
    const spanPos = next >= 0 ? (LAYERS[i].exp - LAYERS[next].exp) * 0.85 : (i === LAYER_IDX.micro ? 12.0 : 6.0);
    return [spanNeg, spanPos];
  }

  function resetBranchFromSlot(slotName, val = 0) {
    const startIdx = BRANCH_RESET_ORDER.indexOf(slotName);
    if (startIdx < 0) return;
    state.branch[slotName] = val;
    for (let k = startIdx + 1; k < BRANCH_RESET_ORDER.length; k++) {
      const slot = BRANCH_RESET_ORDER[k];
      state.branch[slot] = slot === 'focusMode' ? 'surface' : 0;
    }
  }

  function exitFocusBranchIfAbove(targetIdx) {
    const fm = state.branch.focusMode || 'surface';
    if (fm === 'hudf' && targetIdx <= LAYER_IDX.cmb) {
      state.branch.focusMode = 'surface';
      markDirtyFromLayer(LAYER_IDX.cosmic_web);
      refreshScaleTickStyles();
      return true;
    }
    if ((fm === 'solar_core' || fm === 'spacecraft_solar') && targetIdx <= LAYER_IDX.solar_system) {
      state.branch.focusMode = 'surface';
      markDirtyFromLayer(LAYER_IDX.planet);
      refreshScaleTickStyles();
      return true;
    }
    if ((fm === 'spacecraft_earth' || fm === 'moon_surface') && targetIdx <= LAYER_IDX.planet) {
      state.branch.focusMode = 'surface';
      markDirtyFromLayer(LAYER_IDX.surface);
      refreshScaleTickStyles();
      return true;
    }
    return false;
  }

  function getBranchValForLayer(layerIdx) {
    const slot = LAYER_BRANCH_SLOT[LAYERS[layerIdx].key];
    return slot ? (state.branch[slot] || 0) : 0;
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
  let wphotoLoadSeq = 0;

  function setPhotoFrameSrc(srcUri, mediaType = 'photo', customLbBadge = null) {
    const seq = ++wphotoLoadSeq;
    const isRender = mediaType === 'render';
    if (dom.wphotoBadge) {
      dom.wphotoBadge.textContent = isRender ? 'NASA 概念渲染' : 'REAL PHOTO';
      dom.wphotoBadge.className = isRender
        ? 'text-[9px] font-mono-tech px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 shrink-0'
        : 'text-[9px] font-mono-tech px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 shrink-0';
    }
    if (dom.lbBadge) {
      dom.lbBadge.textContent = customLbBadge || (isRender
        ? 'NASA / JPL MISSION CONCEPT RENDER • ILLUSTRATION'
        : 'REAL ASTRONOMICAL PHOTOGRAPHY • NASA / ESA / JPL');
    }
    if (dom.wphotoFrame) dom.wphotoFrame.classList.add('is-loading');
    if (dom.wphotoImg) {
      dom.wphotoImg.removeAttribute('src');
      dom.wphotoImg.onload = () => {
        if (seq !== wphotoLoadSeq) return;
        dom.wphotoFrame?.classList.remove('is-loading');
      };
      dom.wphotoImg.onerror = () => {
        if (seq !== wphotoLoadSeq) return;
        dom.wphotoFrame?.classList.remove('is-loading');
      };
      dom.wphotoImg.src = srcUri;
      if (dom.wphotoImg.complete && dom.wphotoImg.naturalWidth > 0) {
        dom.wphotoFrame?.classList.remove('is-loading');
      }
    }
    if (dom.lbImg) {
      dom.lbImg.removeAttribute('src');
      dom.lbImg.src = srcUri;
    }
  }

  function setDirectJumpExp(destExp) {
    state.targetExp = destExp;
    if (Math.abs(state.currentExp - destExp) > 0.8) {
      state.currentExp = destExp + (state.currentExp > destExp ? 0.38 : -0.38);
    }
  }

  function syncLayerHeaderImmediate(targetIdx) {
    if (typeof targetIdx === 'number' && targetIdx >= 0 && targetIdx < LAYERS.length && !isLayerSkipped(targetIdx)) {
      state.activeLayerIdx = targetIdx;
    }
    state.hoveredPoi = null;
    state.hoveredTerrainData = null;
    lastPoiLayerIdx = -1;
    prevBadgeText = '';
    prevTitleText = '';
    prevScaleReadable = '';
    prevScaleExp = '';
    prevClockLabel = '';
    prevClockValue = '';
    refreshScaleTickStyles();
    renderBreadcrumb();
    updateTopBadge();
    if (typeof updateLayerHeaderTexts === 'function') updateLayerHeaderTexts();
    if (typeof syncZodiacLabels === 'function' && camera) syncZodiacLabels();
    updateOrbitalClockUI();
    updateScannerUI();
  }

  function jumpToEarthLandmark(siteIdx) {
    state.customEarthTarget = null;
    state.photoCardDismissed = false;
    state.zodiacFocusActive = false;
    state.branch = { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: siteIdx, focusMode: 'surface' };
    state.manualLockL1 = true;
    state.autoDive = false;
    updateAutoDiveUI();
    markDirtyFromLayer(LAYER_IDX.local_group);
    ensureLayerBuilt(LAYER_IDX.surface);
    setDirectJumpExp(LAYERS[LAYER_IDX.surface].exp);
    syncLayerHeaderImmediate(LAYER_IDX.surface);
    audio.playPing(659.25, 0.5);
    const site = EARTH_SITES[siteIdx];
    if (site) showToast(`已切換至真實景觀：${site.shortName}`);
    syncWonderPhotoUI(true);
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

  function syncHudCollapseUI() {
    if (dom.hudBody) dom.hudBody.classList.toggle('hidden', state.hudCollapsed);
    if (dom.btnToggleHud) dom.btnToggleHud.textContent = state.hudCollapsed ? '＋' : '－';
  }

  function showNasaPhotoCard(photoKey) {
    if (!dom.wonderPhotoCard || !photoKey) return;
    const item = NASA_PHOTO_GALLERY[photoKey];
    const srcUri = item && ASSET_PATHS[item.assetKey];
    if (!item || !srcUri) return;
    state.photoCardDismissed = false;
    lastShownPhotoSiteId = 'nasa_' + photoKey;
    const mediaType = item.mediaType || 'photo';
    setPhotoFrameSrc(srcUri, mediaType);
    dom.wphotoTitle.textContent = item.title;
    dom.wphotoSub.textContent = `${item.tag} • 點擊放大全螢幕`;
    dom.lbTitle.textContent = item.title;
    dom.lbCoords.textContent = item.tag;
    dom.lbDesc.textContent = item.desc;
    if (dom.wphotoSwitcher) dom.wphotoSwitcher.innerHTML = '';
    if (dom.lbSwitcher) dom.lbSwitcher.innerHTML = '';
    const isSpacecraftCard = SPACECRAFT_SCALE_DATA.some((sc) => sc.photoKey === photoKey);
    if (isSpacecraftCard) {
      SPACECRAFT_SCALE_DATA.forEach((sc) => {
        const label = sc.id === 'iss' ? 'ISS' : sc.id === 'jwst' ? 'JWST' : sc.id === 'parker' ? 'Parker' : sc.id === 'roman' ? 'Roman 羅曼' : 'Hubble 哈伯';
        const makeBtn = () => {
          const b = document.createElement('button');
          b.className = `hud-btn px-1.5 py-0.5 rounded text-[9.5px] ${sc.photoKey === photoKey ? 'active text-amber-200 border-amber-400/60' : 'text-slate-300'}`;
          b.textContent = label;
          b.addEventListener('click', (e) => {
            e.stopPropagation();
            showNasaPhotoCard(sc.photoKey);
            const curInst = layerInstances[state.activeLayerIdx];
            if (curInst && curInst.pois) {
              const targetPoi = curInst.pois.find((p) => p.photoKey === sc.photoKey);
              if (targetPoi) {
                state.hoveredPoi = targetPoi;
                updateScannerUI();
              }
            }
          });
          return b;
        };
        if (dom.wphotoSwitcher) dom.wphotoSwitcher.appendChild(makeBtn());
        if (dom.lbSwitcher) dom.lbSwitcher.appendChild(makeBtn());
      });
    }
    if (window.innerWidth < 640 && !state.hudCollapsed) {
      state.hudCollapsed = true;
      syncHudCollapseUI();
    }
    dom.wonderPhotoCard.classList.remove('hidden');
  }

  function syncWonderPhotoUI(forceOpen = false) {
    if (!dom.wonderPhotoCard) return;
    const activeKey = LAYERS[state.activeLayerIdx].key;
    if (state.pendingMissionPhoto) {
      if (activeKey === state.pendingMissionPhoto.layerKey) {
        const pk = state.pendingMissionPhoto.photoKey;
        state.pendingMissionPhoto = null;
        showNasaPhotoCard(pk);
      }
      return;
    }
    if (lastShownPhotoSiteId && lastShownPhotoSiteId.startsWith('nasa_')) {
      const nKey = lastShownPhotoSiteId.slice(5);
      // Keep NASA card visible only if active layer/branch still references it (never keep geminids on BH/other branches)
      const inst = layerInstances[state.activeLayerIdx];
      const hasSamePhoto = inst && inst.pois && inst.pois.some((p) => p.photoKey === nKey);
      const validGeminids = nKey === 'geminids' && state.meteorShowerActive && activeKey === 'solar_system' && !isBlackHoleBranch(state);
      if (hasSamePhoto || validGeminids) {
        dom.wonderPhotoCard.classList.toggle('hidden', state.photoCardDismissed);
        return;
      }
    }
    const isSatCard = activeKey === 'planet' && isRealEarthBranch(state) && lastShownPhotoSiteId && lastShownPhotoSiteId.startsWith('sat_');
    const isPresetSurface = activeKey === 'surface' && isRealEarthBranch(state) && state.branch.focusMode !== 'moon_surface' && !state.customEarthTarget;
    if (!isPresetSurface && !isSatCard) {
      // Auto-show curated NASA imagery when entering CMB, M31/LMC, Oort, Spacecraft, Moon surface, or planets
      let autoNasaKey = null;
      if (activeKey === 'cmb') autoNasaKey = 'planck_cmb';
      else if (activeKey === 'local_group') {
        const lg = getActiveLocalGalaxy(state);
        autoNasaKey = (lg && lg.photoKey) ? lg.photoKey : (state.branch.sc === 0 ? 'm31' : null);
      } else if (activeKey === 'oort') autoNasaKey = 'voyager1';
      else if (activeKey === 'spacecraft') autoNasaKey = state.branch.focusMode === 'spacecraft_solar' ? 'parker' : 'iss';
      else if (activeKey === 'surface' && state.branch.focusMode === 'moon_surface') autoNasaKey = 'moon';
      else if (activeKey === 'planet') {
        const sp = getActiveSolarPlanet(state);
        if (sp && sp.photoKey) autoNasaKey = sp.photoKey;
      }
      if (autoNasaKey && !state.photoCardDismissed) {
        showNasaPhotoCard(autoNasaKey);
        return;
      }
      dom.wonderPhotoCard.classList.add('hidden');
      lastShownPhotoSiteId = null;
      return;
    }
    if (isSatCard) {
      dom.wonderPhotoCard.classList.toggle('hidden', state.photoCardDismissed);
      return;
    }
    const siteIdx = state.branch.site || 0;
    const site = EARTH_SITES[siteIdx];
    if (!site) return;
    const pKey = SITE_PHOTO_KEY[site.id];
    const srcUri = pKey && ASSET_PATHS[pKey];
    if (!srcUri) return;

    if (forceOpen || lastShownPhotoSiteId !== site.id) {
      state.photoCardDismissed = false;
      lastShownPhotoSiteId = site.id;
      setPhotoFrameSrc(srcUri, 'photo', 'GROUND-LEVEL REAL PHOTOGRAPH • WIKIMEDIA COMMONS');
      dom.wphotoTitle.textContent = `${site.shortName} • 地面實景實拍`;
      dom.wphotoSub.textContent = `${site.metrics['地理座標']} • 點擊放大全螢幕`;
      dom.lbTitle.textContent = site.name;
      dom.lbCoords.textContent = site.metrics['地理座標'];
      dom.lbDesc.textContent = site.desc;
      renderLandmarkSwitchers(siteIdx);
    }
    if (!state.photoCardDismissed && window.innerWidth < 640 && !state.hudCollapsed) {
      state.hudCollapsed = true;
      syncHudCollapseUI();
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
    const mType = sat.mediaType || 'photo';
    setPhotoFrameSrc(uri, mType, mType === 'render' ? 'SATELLITE CONCEPT VISUALIZATION' : 'REAL SATELLITE PHOTOGRAPH • NASA / NOAA');
    dom.wphotoTitle.textContent = `🛰 ${sat.name} • ${mType === 'render' ? '衛星視覺模型' : '真實衛星圖資'}`;
    dom.wphotoSub.textContent = `NORAD #${sat.catnr} • 高度 ${sat.altKm.toLocaleString()} km • 速度 ${sat.vKms} km/s`;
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

  function getEffectiveRealismTier() {
    const key = LAYERS[state.activeLayerIdx].key;
    const bh = getBlackHoleType(state);
    const solarP = getActiveSolarPlanet(state);
    if (key === 'cmb' || key === 'local_group') {
      return { tier: REALISM_TIERS.observed, detail: key === 'cmb' ? 'Planck CMB 與 HUDF 實測數據' : '依 J2000 實測方位與距離投影' };
    }
    if (key === 'solar_system' && bh) {
      return { tier: REALISM_TIERS.simulated, detail: '依 GRAVITY/EHT 參數與廣義相對論解析吸積盤模擬' };
    }
    if (key === 'planet') {
      if (bh) return { tier: REALISM_TIERS.simulated, detail: '黑洞事件視界採對數尺寸與重力透鏡著色模擬' };
      if (!isRealEarthBranch(state) && !solarP) return { tier: REALISM_TIERS.simulated, detail: '依 NASA Exoplanet Archive 軌道參數與程序地表模擬' };
      return { tier: REALISM_TIERS.hybrid, detail: isRealEarthBranch(state) ? 'NASA 貼圖與 GMST 自轉同步，地月間距採視覺壓縮' : 'NASA 行星圖資與真實衛星週期，半徑採視覺壓縮' };
    }
    if (key === 'orbital' || key === 'regional') {
      return isRealEarthBranch(state)
        ? { tier: REALISM_TIERS.hybrid, detail: 'NASA/Esri 遙測視界與大氣曲率視覺壓縮' }
        : { tier: REALISM_TIERS.simulated, detail: '行星大氣層流程序模擬' };
    }
    if (key === 'surface') {
      const fm = state.branch.focusMode;
      if (fm === 'moon_surface' || (solarP && solarP.key === 'mars') || (!isRealEarthBranch(state) && !solarP)) {
        return { tier: REALISM_TIERS.simulated, detail: '程序生成地形網格，垂直起伏參考 MOLA / LRO 尺度校正' };
      }
      return { tier: REALISM_TIERS.observed, detail: 'Esri 正射衛星影像與 SRTM 高程實測地形' };
    }
    if (key === 'spacecraft') {
      return { tier: REALISM_TIERS.hybrid, detail: '依 NASA/ESA 官方幾何尺寸建立 1:1 比例模型對比' };
    }
    if (key === 'micro') {
      return { tier: REALISM_TIERS.simulated, detail: '依氫原子波函數 |ψ|² 與 p-p 核融合機制進行物理模擬' };
    }
    const baseKey = LAYERS[state.activeLayerIdx].realismTier || 'hybrid';
    return { tier: REALISM_TIERS[baseKey] || REALISM_TIERS.hybrid, detail: (REALISM_TIERS[baseKey] || REALISM_TIERS.hybrid).desc };
  }

  function updateTopBadge() {
    const sc = getActiveSupercluster(state), bh = getBlackHoleType(state), solarP = getActiveSolarPlanet(state), key = LAYERS[state.activeLayerIdx].key;
    if (dom.nasaBadge) {
      if (key === 'cmb') dom.nasaBadge.textContent = 'ESA/NASA PLANCK';
      else if (key === 'cosmic_web') dom.nasaBadge.textContent = state.branch.focusMode === 'hudf' ? 'HST / JWST HUDF' : sc.badge;
      else if (key === 'local_group') dom.nasaBadge.textContent = state.branch.sc === 1 ? 'NASA VIRGO NED' : 'LOCAL GROUP';
      else if (key === 'interstellar') dom.nasaBadge.textContent = 'GAIA / HST';
      else if (key === 'oort') dom.nasaBadge.textContent = 'JPL VOYAGER';
      else if (key === 'solar_system' && bh) dom.nasaBadge.textContent = bh === 'ngc4889' ? 'COMA 21B M☉' : (bh === 'm87' ? 'EHT M87*' : 'EHT SGR A*');
      else if (key === 'solar_system' && isSolarSystemBranch(state)) dom.nasaBadge.textContent = 'NASA JPL HORIZONS';
      else if (key === 'solar_system') dom.nasaBadge.textContent = 'EXOPLANET ARCHIVE';
      else if (key === 'planet' && isRealEarthBranch(state)) dom.nasaBadge.textContent = 'NASA BLUE MARBLE';
      else if (key === 'planet' && bh) dom.nasaBadge.textContent = 'RELATIVISTIC HORIZON';
      else if (key === 'planet' && solarP) dom.nasaBadge.textContent = solarP.key === 'mars' ? 'NASA MRO / VIKING' : 'NASA PLANETARY OBS';
      else if (key === 'planet') dom.nasaBadge.textContent = 'EXOPLANET ARCHIVE';
      else if (key === 'orbital' || key === 'regional') dom.nasaBadge.textContent = isRealEarthBranch(state) ? 'NASA EARTH OBS' : (solarP && solarP.key === 'mars' ? 'MRO ORBITER SIM' : 'PLANETARY ORBIT');
      else if (key === 'surface' && state.branch.focusMode === 'moon_surface') dom.nasaBadge.textContent = 'SIMULATED • LRO SCALE';
      else if (key === 'surface' && isRealTaiwanBranch(state)) dom.nasaBadge.textContent = 'ESRI SAT + SRTM DEM';
      else if (key === 'surface' && isWorldWonderBranch(state)) dom.nasaBadge.textContent = 'ESRI 3D WONDER';
      else if (key === 'surface' && solarP && solarP.key === 'mars') dom.nasaBadge.textContent = 'SIMULATED • MOLA SCALE';
      else if (key === 'surface' && solarP) dom.nasaBadge.textContent = 'PLANETARY TERRAIN SIM';
      else if (key === 'surface') dom.nasaBadge.textContent = 'EXOPLANET TERRAIN SIM';
      else if (key === 'spacecraft') dom.nasaBadge.textContent = '1:1 REAL SCALE 模型';
      else if (key === 'micro') dom.nasaBadge.textContent = 'QUANTUM PHYSICS SIM';
      else dom.nasaBadge.textContent = sc.badge;
    }
    if (dom.realismBadge && !state.groundSkyActive) {
      const { tier, detail } = getEffectiveRealismTier();
      if (dom.realismBadge.dataset.tier !== tier.key || dom.realismBadge.title !== detail) {
        dom.realismBadge.dataset.tier = tier.key;
        dom.realismBadge.className = `realism-badge ${tier.cssClass} shrink-0`;
        dom.realismBadge.textContent = tier.tag;
        dom.realismBadge.title = `${tier.tag}：${detail}`;
      }
    }
  }

  function getLayerSeed(layerIdx) {
    const b = state.branch;
    const modeTag = (layerIdx === LAYER_IDX.cosmic_web || layerIdx >= LAYER_IDX.surface) ? `:${b.focusMode || 'surface'}` : '';
    return `${state.masterSeed}:${LAYERS[layerIdx].key}:${b.sc}-${b.localGal}-${b.galCore}-${b.star}-${b.planet}-${b.site}${modeTag}`;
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
    for (let i = startIdx; i < LAYERS.length; i++) {
      layerDirty[i] = true;
      if (layerInstances[i] && layerInstances[i].group) layerInstances[i].group.visible = false;
    }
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
    const key = LAYERS[i].key;
    let built;
    if (key === 'cmb') built = buildL0CMB(state);
    else if (key === 'cosmic_web') built = buildL1CosmicWeb(s, state);
    else if (key === 'local_group') built = buildLocalGroup(s, state);
    else if (key === 'galaxy') built = buildL2Galaxy(s, state);
    else if (key === 'interstellar') built = buildInterstellar(s, state);
    else if (key === 'oort') built = buildOortHeliosphere(s, state);
    else if (key === 'solar_system') built = buildL3StarSystem(s, state, camera);
    else if (key === 'planet') built = buildL4Planet(s, state, camera);
    else if (key === 'orbital') built = buildOceanPlaneLayer(s, 0.0, state);
    else if (key === 'regional') built = buildOceanPlaneLayer(s, 1.0, state);
    else if (key === 'surface') built = buildL7Surface(s, state, () => updateTopBadge());
    else if (key === 'spacecraft') built = buildSpacecraftScale(state);
    else built = buildMicroScale(state);

    if (key === 'surface' && state.contourMode && !built.isWonder) built.setContour(true);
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

  const SUP_CHARS = { '-': '⁻', '.': '·', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  const toSupStr = (val) => String(val).split('').map((ch) => SUP_CHARS[ch] || ch).join('');

  let scaleTickEls = [];

  function getLayerUnreachableHint(idx) {
    const lk = LAYERS[idx].key;
    if (isBlackHoleBranch(state)) return '黑洞視界內無行星或地表（可選 L6 其他恆星）';
    if (lk === 'interstellar') return '需在 L4 選擇銀河系核心主幹';
    if (lk === 'oort') return '僅太陽系主幹包含歐特雲';
    if (lk === 'orbital' || lk === 'regional') return '僅地球／行星降落主幹可進入軌道與低空';
    if (lk === 'spacecraft') return '從 L6 點 Parker/JWST 或 L7 點 ISS 進入';
    if (lk === 'micro') return '從 L6 點「太陽 (G2V)」深入太陽核心';
    return `當前物理分支不包含「${LAYERS[idx].zh}」`;
  }

  function initScaleTicksUI() {
    scaleTickEls = LAYERS.map((layer, idx) => {
      const btn = document.createElement('button');
      btn.className = 'scale-tick flex items-center gap-1.5 text-right bg-transparent border-0 p-0';
      btn.dataset.layer = idx;
      btn.title = `${layer.code} • ${layer.zh}`;
      btn.innerHTML = `<span class="tick-label text-[10.5px] font-mono-tech text-slate-400">${layer.code} <span class="text-[9.5px] opacity-80">10${toSupStr(layer.exp)}</span></span><span class="tick-lock" aria-hidden="true">🔒</span><span class="tick-dot w-2 h-2 rounded-full bg-slate-600 transition-all z-10"></span>`;
      btn.addEventListener('click', () => {
        if (isLayerSkipped(idx)) {
          showToast(getLayerUnreachableHint(idx));
          audio.playPing(311.13, 0.4);
          return;
        }
        dom.scaleBarAside?.classList.remove('mobile-scale-open');
        if (state.groundSkyActive) document.getElementById('btn-gs-exit')?.click();
        state.autoDive = false;
        updateAutoDiveUI();
        if (idx <= LAYER_IDX.cosmic_web) state.manualLockL1 = false;
        exitFocusBranchIfAbove(idx);
        setDirectJumpExp(layer.exp);
        syncLayerHeaderImmediate(idx);
        syncWonderPhotoUI();
        audio.playPing(440 + idx * 38, 0.48);
      });
      dom.scaleTicks.appendChild(btn);
      return btn;
    });
    refreshScaleTickStyles();
  }

  function refreshScaleTickStyles() {
    scaleTickEls.forEach((el, idx) => {
      const unreachable = isLayerSkipped(idx);
      const layer = LAYERS[idx];
      el.classList.toggle('current', idx === state.activeLayerIdx);
      el.classList.toggle('opacity-50', unreachable);
      el.classList.toggle('unreachable', unreachable);
      el.setAttribute('aria-disabled', unreachable ? 'true' : 'false');
      el.title = unreachable
        ? `${layer.code} • ${layer.zh} (🔒 ${getLayerUnreachableHint(idx)})`
        : `${layer.code} • ${layer.zh}`;
    });
  }

  function renderBreadcrumb() {
    dom.breadcrumb.innerHTML = '';
    const sc = getActiveSupercluster(state), localGal = getActiveLocalGalaxy(state), star = getActiveNearbyStar(state), solarP = getActiveSolarPlanet(state), earthSite = getActiveEarthSite(state), bh = getBlackHoleType(state);
    const fm = state.branch.focusMode || 'surface';
    const items = fm === 'hudf' ? [
      { label: 'CMB', layerIdx: LAYER_IDX.cmb, exp: LAYERS[LAYER_IDX.cmb].exp, active: state.activeLayerIdx === LAYER_IDX.cmb },
      { label: '哈伯極深空場 (HUDF • z=14.18)', layerIdx: LAYER_IDX.cosmic_web, exp: LAYERS[LAYER_IDX.cosmic_web].exp, active: state.activeLayerIdx === LAYER_IDX.cosmic_web }
    ] : [
      { label: 'CMB', layerIdx: LAYER_IDX.cmb, exp: LAYERS[LAYER_IDX.cmb].exp, active: state.activeLayerIdx === LAYER_IDX.cmb },
      { label: sc.shortName, layerIdx: LAYER_IDX.cosmic_web, exp: LAYERS[LAYER_IDX.cosmic_web].exp, active: state.activeLayerIdx === LAYER_IDX.cosmic_web },
      { label: localGal ? localGal.shortName : sc.galaxyName.split(' ')[0], layerIdx: LAYER_IDX.galaxy, exp: LAYERS[LAYER_IDX.galaxy].exp, active: state.activeLayerIdx === LAYER_IDX.local_group || state.activeLayerIdx === LAYER_IDX.galaxy },
      { label: bh ? (bh === 'sgra' ? 'Sgr A*' : (bh === 'm87' ? 'M87*' : 'NGC 4889*')) : (isSolarSystemBranch(state) ? '太陽系' : (star ? star.shortName : '確認系外系')), layerIdx: LAYER_IDX.solar_system, exp: LAYERS[LAYER_IDX.solar_system].exp, active: state.activeLayerIdx >= LAYER_IDX.interstellar && state.activeLayerIdx <= LAYER_IDX.solar_system }
    ];
    if (fm === 'hudf') {
      // keep 2-step HUDF breadcrumb clean
    } else if (bh) {
      items.push({ label: '事件視界', layerIdx: LAYER_IDX.planet, exp: LAYERS[LAYER_IDX.planet].exp, active: state.activeLayerIdx === LAYER_IDX.planet });
    } else if (fm === 'solar_core' && isSolarSystemBranch(state)) {
      items.push({ label: '太陽核心 (L12 原子/質子)', layerIdx: LAYER_IDX.micro, exp: LAYERS[LAYER_IDX.micro].exp, active: state.activeLayerIdx === LAYER_IDX.micro });
    } else if (fm === 'spacecraft_solar' && isSolarSystemBranch(state)) {
      items.push({ label: '太空載具 1:1', layerIdx: LAYER_IDX.spacecraft, exp: LAYERS[LAYER_IDX.spacecraft].exp, active: state.activeLayerIdx === LAYER_IDX.spacecraft });
    } else {
      items.push({ label: isRealEarthBranch(state) ? '地球' : (solarP ? solarP.shortName : (sc.exoplanet ? sc.exoplanet.name.split(' ')[0] : '行星')), layerIdx: LAYER_IDX.planet, exp: LAYERS[LAYER_IDX.planet].exp, active: state.activeLayerIdx === LAYER_IDX.planet });
      if (fm === 'spacecraft_earth' && isRealEarthBranch(state)) {
        items.push({ label: 'ISS 載具 1:1', layerIdx: LAYER_IDX.spacecraft, exp: LAYERS[LAYER_IDX.spacecraft].exp, active: state.activeLayerIdx === LAYER_IDX.spacecraft });
      } else {
        items.push({ label: fm === 'moon_surface' ? '月球寧靜海' : (isRealEarthBranch(state) ? (earthSite ? earthSite.shortName : '地表') : (solarP && solarP.key === 'mars' ? (state.branch.site === 1 ? '水手號峽谷' : '奧林帕斯山') : '地貌實景')), layerIdx: LAYER_IDX.surface, exp: LAYERS[LAYER_IDX.surface].exp, active: state.activeLayerIdx >= LAYER_IDX.orbital && state.activeLayerIdx <= LAYER_IDX.surface });
      }
    }
    items.forEach((it, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.className = 'text-slate-600';
        sep.textContent = '›';
        dom.breadcrumb.appendChild(sep);
      }
      const btn = document.createElement('button');
      btn.className = `px-1 py-0.5 rounded transition-colors cursor-pointer ${it.active ? 'bg-sky-500/20 text-sky-300 font-medium' : 'text-slate-400 hover:text-white'}`;
      btn.textContent = it.label;
      btn.addEventListener('click', () => {
        state.autoDive = false;
        updateAutoDiveUI();
        if (idx <= 1) state.manualLockL1 = false;
        exitFocusBranchIfAbove(it.layerIdx);
        setDirectJumpExp(it.exp);
        syncLayerHeaderImmediate(it.layerIdx);
        syncWonderPhotoUI();
        audio.playPing(523.25, 0.45);
      });
      dom.breadcrumb.appendChild(btn);
    });
  }

  let prevClockLabel = '', prevClockValue = '';
  function updateOrbitalClockUI() {
    if (!dom.orbitalClockLabel || !dom.orbitalClockValue) return;
    const key = LAYERS[state.activeLayerIdx].key;
    let lbl = '', val = '';
    if (key === 'cmb') { lbl = '宇宙微波背景歷元'; val = '大爆炸後 38 萬年 • 137.97 億年'; }
    else if (key === 'cosmic_web' || key === 'local_group') { lbl = '哈伯膨脹參數 (Planck)'; val = 'H₀ = 67.4 km/s/Mpc'; }
    else if (key === 'galaxy') {
      const galMyr = state.simSolarDays / 3.65256e8;
      lbl = '銀河年 (2.25 億年/圈)';
      val = `${galMyr.toFixed(galMyr < 0.1 ? 4 : 1)} 百萬年`;
    } else if (key === 'interstellar') { lbl = '雙星週期 (α Cen / Sirius)'; val = '79.91 年 / 50.09 年'; }
    else if (key === 'oort') { lbl = '航海家一號 (17.0 km/s)'; val = '~173.0 AU (3.60 AU/年)'; }
    else if (key === 'solar_system' && isBlackHoleBranch(state)) {
      const bh = getBlackHoleType(state);
      const bhYears = state.simSolarDays / 365.256;
      lbl = bh === 'sgra' ? 'S2 恆星 (16.05 年/圈)' : '相對論軌道計時';
      val = `${bhYears.toFixed(2)} 年 (${(bhYears / 16.0518).toFixed(2)} 圈)`;
    } else if (key === 'solar_system') {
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
    } else if (key === 'planet') {
      const solarP = getActiveSolarPlanet(state);
      if (isBlackHoleBranch(state)) { lbl = '廣義相對論時間膨脹'; val = '視界邊界時間趨近靜止'; }
      else if (isRealEarthBranch(state)) {
        const moonDays = state.simSolarDays;
        lbl = '月球 (27.32 天/圈 • i=5.145°)';
        val = `${moonDays.toFixed(1)} 天 (${(moonDays / 27.3217).toFixed(2)} 圈)`;
      } else if (solarP && solarP.moonsCount === 0) {
        lbl = `${solarP.shortName} (0 顆天然衛星 • 自轉)`;
        val = `${Math.abs(solarP.rotHours).toFixed(1)} 小時${solarP.rotHours < 0 ? ' (逆行)' : ''}`;
      } else if (solarP && solarP.primaryMoon) {
        const pDays = Math.abs(solarP.primaryMoon.periodDays || 7.0);
        lbl = `${solarP.primaryMoon.name.split(' ')[0]} (${pDays.toFixed(2)} 天/圈)`;
        val = `${state.simSolarDays.toFixed(1)} 天 (${(state.simSolarDays / pDays).toFixed(2)} 圈)`;
      } else {
        lbl = '系外行星系統歷元';
        val = `${state.simSolarDays.toFixed(1)} 天`;
      }
    } else if (key === 'spacecraft') {
      lbl = '軌道線速度比較';
      val = 'ISS 7.66 / Parker 192 km/s';
    } else if (key === 'micro') {
      lbl = state.currentExp < -12.6 ? '太陽核心質子核融合' : '氫原子 21 cm 超精細躍遷';
      val = state.currentExp < -12.6 ? '6.0 × 10⁸ 噸 H / 秒' : '1420.4058 MHz';
    } else {
      lbl = '軌道遙測同步';
      val = isRealEarthBranch(state) ? '地球自轉 23h56m' : '即時遙測中';
    }
    if (lbl !== prevClockLabel) { dom.orbitalClockLabel.textContent = lbl; prevClockLabel = lbl; }
    if (val !== prevClockValue) { dom.orbitalClockValue.textContent = val; prevClockValue = val; }
  }

  function updateScannerUI() {
    if (state.groundSkyActive) {
      const site = (state.gsSiteId === 'custom' && state.customEarthTarget)
        ? { name: state.customEarthTarget.label, shortName: '自訂座標', lat: state.customEarthTarget.lat, lon: state.customEarthTarget.lon, bortle: '全球實測經緯度' }
        : (GROUND_OBSERVATION_SITES.find((s) => s.id === state.gsSiteId) || GROUND_OBSERVATION_SITES[0]);
      const tel = groundSky ? groundSky.getTelemetry() : null;
      if (dom.layerDesc) {
        dom.layerDesc.textContent = `站在地面大氣層底部真實仰望星空（${site.name}），即時模擬 Rayleigh/Mie 大氣散射、低空消光、月光與城市光害暈、雲霧遮蔽及星辰方位仰角。`;
      }
      dom.scannerHeader.textContent = `地面觀測站 • ${site.shortName}`;
      if (dom.speedControlBar) dom.speedControlBar.classList.add('hidden');
      const gMetrics = {
        '觀測經緯': `${site.lat.toFixed(2)}°N, ${site.lon.toFixed(2)}°E`,
        '光害環境': site.bortle || '暗空觀測點',
        '太陽高度': tel ? `${tel.sunAltDeg.toFixed(1)}°` : '夜間',
        '當地恆星時': tel ? `${Math.floor(tel.lstHours)}h ${String(Math.round((tel.lstHours % 1) * 60)).padStart(2, '0')}m` : 'LST'
      };
      let html = '';
      for (const [k, v] of Object.entries(gMetrics)) {
        html += `<div class="bg-slate-900/60 border border-slate-700/40 rounded px-1.5 py-0.5"><div class="text-[8.5px] text-slate-400 uppercase truncate">${k}</div><div class="font-mono-tech text-[10px] text-sky-100 leading-snug break-words">${v}</div></div>`;
      }
      dom.scannerGrid.innerHTML = html;
      return;
    }
    const inst = layerInstances[state.activeLayerIdx], sc = getActiveSupercluster(state), earthSite = getActiveEarthSite(state), solarP = getActiveSolarPlanet(state);
    const key = LAYERS[state.activeLayerIdx].key;
    const targetWorldName = isRealEarthBranch(state)
      ? (state.customEarthTarget ? state.customEarthTarget.label : (earthSite ? earthSite.shortName : '台灣本島'))
      : (solarP ? solarP.shortName : (sc.exoplanet ? sc.exoplanet.name : sc.shortName));
    let title = '光譜遙測掃描', metrics = null;
    const selZodiac = (!isBlackHoleBranch(state) && isSolarSystemBranch(state) && state.selectedZodiacIdx >= 0 && state.showZodiac && (key === 'solar_system' || key === 'planet')) ? ZODIAC_CONSTELLATIONS[state.selectedZodiacIdx] : null;
    if (key === 'surface' && state.hoveredTerrainData) { title = isWorldWonderBranch(state) ? '奇景實景掃描' : '雷射測高儀'; metrics = state.hoveredTerrainData; }
    else if (state.hoveredPoi) { title = `鎖定 • ${state.hoveredPoi.name}`; metrics = state.hoveredPoi.metrics; }
    else if (selZodiac) {
      title = `黃道星座 • ${selZodiac.symbol} ${selZodiac.zh} (${selZodiac.en})`;
      metrics = { '回歸日期': selZodiac.dates, '黃道經度': `${selZodiac.lonStart}°–${selZodiac.lonEnd}°`, '最亮主星': selZodiac.brightest, '最佳觀賞': selZodiac.bestSeason };
    } else if (inst && inst.pois && inst.pois.length > 0) {
      const sel = getBranchValForLayer(state.activeLayerIdx);
      const lk = (key === 'micro' && state.currentExp < -12.8 && inst.pois[1]) ? inst.pois[1] : (inst.pois.find((p) => p.index === sel) || inst.pois[0]);
      title = `鎖定 • ${lk.name}`;
      metrics = lk.metrics;
    } else if (key === 'orbital') {
      const isMars = solarP && solarP.key === 'mars';
      title = isRealEarthBranch(state)
        ? `ISS 近地軌道 • ${targetWorldName}`
        : (isMars ? 'MRO 火星軌道偵測遙測' : `${targetWorldName} • 行星軌道掃描`);
      metrics = isRealEarthBranch(state)
        ? { '降落目標': targetWorldName, '軌道高度': '408 km', '相對亮度': '1.00×', '大氣動態': '流動對流雲帶' }
        : (isMars
          ? { '火星目標': state.branch.site === 1 ? '水手號峽谷' : '奧林帕斯山', '軌道高度': '300 km', '相對照度': '0.43×', '大氣': '稀薄 CO₂ 塵霧' }
          : { '目標天體': targetWorldName, '軌道高度': '450 km', '相對照度': solarP ? `${solarP.relFlux}×` : (sc.exoplanet ? `${sc.exoplanet.tempK} K` : '系外照度'), '特徵': solarP ? '太陽系行星軌道' : '系外行星極區' });
    } else if (key === 'regional') {
      const isMars = solarP && solarP.key === 'mars';
      title = isRealEarthBranch(state)
        ? `低空進近 • ${targetWorldName}`
        : (isMars ? `低空掃描 • ${state.branch.site === 1 ? '水手號峽谷' : '奧林帕斯山'}` : `低空掃描 • ${targetWorldName}`);
      metrics = isRealEarthBranch(state)
        ? { '目標區域': targetWorldName, '能見度': '85 km', '雲底高度': '2,800 m', '狀態': '即將降落實景' }
        : (isMars
          ? { '火星地標': state.branch.site === 1 ? '水手號峽谷' : '奧林帕斯山', '能見度': '60 km', '沙塵層高': '14 km', '資料來源': 'NASA MOLA' }
          : { '目標區域': targetWorldName, '大氣壓力': solarP && solarP.pressureBar ? `${solarP.pressureBar} bar` : '異星大氣', '表面溫度': solarP ? solarP.temp : (sc.exoplanet ? `${sc.exoplanet.tempK} K` : '模擬中'), '狀態': '低空下降中' });
    } else if (key === 'surface' && inst) {
      if (isRealEarthBranch(state) && state.branch.focusMode === 'moon_surface') {
        title = '月球表面 • 寧靜海 (Apollo 11)';
        metrics = { '著陸座標': '0.674°N, 23.473°E', '月表海拔': '-1,850 m', '地形尺度': '400 km × 400 km', '資料來源': 'NASA LRO' };
      } else if (isRealEarthBranch(state) && state.customEarthTarget) {
        title = `全球實景 • ${state.customEarthTarget.label}`;
        metrics = { '經緯座標': state.customEarthTarget.label, '網格尺度': '144 km × 395 km', '最高海拔': `${(inst.maxPeakMeters || 3500).toLocaleString()} m`, '影像來源': 'ESRI + SRTM' };
      } else if (isWorldWonderBranch(state) && earthSite) {
        title = `3D 實景 • ${earthSite.shortName}`;
        metrics = earthSite.metrics;
      } else if (solarP && solarP.key === 'mars') {
        const isValles = state.branch.site === 1;
        title = isValles ? '火星實景 • 水手號峽谷' : '火星實景 • 奧林帕斯山';
        metrics = { '地質奇觀': isValles ? '太陽系最大裂谷' : '太陽系最高火山', '極限高程': isValles ? '-7,000 m' : '+21,900 m', '網格尺度': '400 km × 400 km', '資料來源': 'NASA MOLA' };
      } else if (isRealTaiwanBranch(state)) {
        title = '終局 • 台灣本島';
        metrics = { '南北縱長': '395 km', '東西最寬': '144 km', '最高主峰': `${(inst.maxPeakMeters || 3952).toLocaleString()} m`, '影像來源': 'ESRI + SRTM' };
      } else {
        title = `行星地貌 • ${targetWorldName}`;
        metrics = { '目標天體': targetWorldName, '網格尺度': '400 km × 400 km', '最高地形': `${(inst.maxPeakMeters || 5800).toLocaleString()} m`, '表面氣候': solarP ? solarP.temp : (sc.exoplanet ? `${sc.exoplanet.tempK} K` : '模擬地形') };
      }
    }

    const curLayerObj = LAYERS[state.activeLayerIdx];
    let descText = curLayerObj ? curLayerObj.desc : '';
    if (state.hoveredPoi && state.hoveredPoi.desc) descText = state.hoveredPoi.desc;
    else if (selZodiac) descText = selZodiac.desc;
    else if (key === 'surface' && isWorldWonderBranch(state) && earthSite) descText = earthSite.desc;
    else if (key === 'surface' && state.branch.focusMode === 'moon_surface') descText = '阿波羅 11 號 1969 年人類首度登月寧靜海基地（0.674°N, 23.473°E）3D 月表地貌，含玄武岩月海與環形山撞擊坑。';
    else if (key === 'surface' && solarP && solarP.key === 'mars') descText = solarP.desc;
    else if (key === 'surface' && !isRealEarthBranch(state)) descText = `${targetWorldName} 400 km 區域地貌與軌道高度雷射掃描實景（非台灣座標數據）。`;
    else if (key === 'orbital' || key === 'regional') descText = `正沿「${targetWorldName}」軌道雲層與低空大氣下降中，即將進入高精度地表實景。`;
    else if (key === 'cosmic_web') descText = `準星對準「${sc.name}」— ${sc.desc}`;
    else if (key === 'galaxy') descText = (getActiveLocalGalaxy(state) || sc).desc;
    else if (key === 'planet' && solarP) descText = solarP.desc;
    else if (key === 'micro') descText = state.currentExp < -12.8 ? MICRO_SCALE_DATA.nucleus.desc : MICRO_SCALE_DATA.atom.desc;

    if (dom.layerDesc) dom.layerDesc.textContent = descText;
    dom.scannerHeader.textContent = title;
    if (dom.speedControlBar) {
      const showSpeed = (key === 'local_group' || key === 'galaxy' || key === 'interstellar' || key === 'oort' || key === 'solar_system' || key === 'planet');
      dom.speedControlBar.classList.toggle('hidden', !showSpeed);
    }
    if (dom.btnSats) {
      const satRelevant = key === 'planet' && isRealEarthBranch(state);
      dom.btnSats.classList.toggle('opacity-45', !satRelevant);
    }
    if (dom.btnZodiac) {
      const zodiacRelevant = key !== 'surface' && key !== 'spacecraft' && key !== 'micro';
      dom.btnZodiac.classList.toggle('opacity-45', !zodiacRelevant);
    }
    if (!metrics) return;
    let html = '';
    for (const [k, v] of Object.entries(metrics)) {
      html += `<div class="bg-slate-900/60 border border-slate-700/40 rounded px-1.5 py-0.5"><div class="text-[8.5px] text-slate-400 uppercase truncate">${k}</div><div class="font-mono-tech text-[10px] text-sky-100 leading-snug break-words">${v}</div></div>`;
    }
    dom.scannerGrid.innerHTML = html;
  }

  const _poiWorldVec = new THREE.Vector3();
  const _poiDirVec = new THREE.Vector3();
  const _poiCamDir = new THREE.Vector3();
  const _satRayD = new THREE.Vector3();
  const _satRelC = new THREE.Vector3();
  const _earthCenterW = new THREE.Vector3();

  let _hudObsCache = { key: '', time: 0, rects: [] };
  function invalidateHudObstacleCache() {
    _hudObsCache.key = '';
    _hudObsCache.time = 0;
  }

  function collectHudObstacles(width, height, opts = {}) {
    const nowMs = performance.now();
    const key = `${width}x${height}_${opts.includeGroundBar ? 1 : 0}_${state.hudCollapsed ? 1 : 0}_${state.activeLayerIdx}_${dom.wonderPhotoCard && !dom.wonderPhotoCard.classList.contains('hidden') ? 1 : 0}_${dom.birthdayBanner && !dom.birthdayBanner.classList.contains('hidden') ? 1 : 0}_${dom.onboardingBanner && !dom.onboardingBanner.classList.contains('hidden') ? 1 : 0}_${dom.contextHint && !dom.contextHint.classList.contains('hidden') ? 1 : 0}`;
    if (key === _hudObsCache.key && (nowMs - _hudObsCache.time) < 350) {
      return _hudObsCache.rects.slice();
    }
    const rects = [];
    const pushEl = (el, pad = 6) => {
      if (!el || el.classList.contains('hidden')) return;
      if (el.offsetWidth <= 8 || el.offsetHeight <= 8) return;
      const r = el.getBoundingClientRect();
      if (r.width > 8 && r.height > 8) {
        rects.push({ lx: r.left - pad, rx: r.right + pad, ty: r.top - pad, by: r.bottom + pad });
      }
    };
    pushEl(dom.topHeader || document.querySelector('header'), 6);
    pushEl(dom.bottomHud, 6);
    pushEl(dom.wonderPhotoCard, 6);
    pushEl(dom.scaleBarAside || document.getElementById('scale-bar-aside'), 6);
    pushEl(dom.contextHint, 6);
    pushEl(dom.birthdayBanner, 6);
    pushEl(document.getElementById('micro-controls-bar'), 6);
    pushEl(dom.speedControlBar, 6);
    pushEl(dom.onboardingBanner || document.getElementById('onboarding-banner'), 6);
    if (opts.includeGroundBar) pushEl(dom.groundBar, 6);
    rects.push({ lx: 0, rx: width, ty: 0, by: Math.min(height, 58) });
    _hudObsCache = { key, time: nowMs, rects };
    return rects.slice();
  }

  function syncPoiMarkers() {
    const idx = state.activeLayerIdx, inst = layerInstances[idx], key = LAYERS[idx].key;
    if (isLayerSkipped(idx) || layerDirty[idx]) {
      if (activePoiElements.length > 0 || dom.poiLayer.childElementCount > 0) {
        dom.poiLayer.innerHTML = '';
        activePoiElements = [];
        lastPoiLayerIdx = -1;
      }
      return;
    }
    const lPlanetReadyForPois = key !== 'planet' || (inst && inst.group && inst.group.scale.x >= 0.58);
    const hasPois = !!(inst && inst.pois && inst.pois.length > 0 && lPlanetReadyForPois);

    if (!hasPois) {
      if (activePoiElements.length > 0 || dom.poiLayer.childElementCount > 0) {
        dom.poiLayer.innerHTML = '';
        activePoiElements = [];
      }
      lastPoiLayerIdx = -1;
      return;
    }

    if (idx !== lastPoiLayerIdx) {
      dom.poiLayer.innerHTML = '';
      activePoiElements = [];
      lastPoiLayerIdx = idx;
      if (hasPois) {
        inst.pois.forEach((poi) => {
          const el = document.createElement('div');
          el.className = 'poi-marker';
          const lockedIdx = getBranchValForLayer(idx);
          if (poi.index >= 0 && LAYER_BRANCH_SLOT[key] && lockedIdx === poi.index) el.classList.add('locked');
          el.innerHTML = `<div class="poi-reticle"></div><div class="poi-label"><div class="text-sky-100 font-medium">${poi.name}</div><div class="text-[8.5px] text-sky-400/90 font-mono-tech">${poi.type}</div></div>`;
          el.addEventListener('mouseenter', () => { state.hoveredPoi = poi; updateScannerUI(); });
          el.addEventListener('mouseleave', () => { if (state.hoveredPoi === poi) state.hoveredPoi = null; updateScannerUI(); });
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            if (poi.focusBranch) {
              state.autoDive = false;
              state.meteorShowerActive = false;
              updateAutoDiveUI();
              const fmVal = poi.focusBranch === 'hudf'
                ? 'hudf'
                : (poi.focusBranch === 'moon_surface'
                  ? 'moon_surface'
                  : (poi.focusBranch === 'spacecraft'
                    ? (key === 'planet' ? 'spacecraft_earth' : 'spacecraft_solar')
                    : 'solar_core'));
              state.branch.focusMode = fmVal;
              const targetIdx = poi.focusBranch === 'hudf'
                ? LAYER_IDX.cosmic_web
                : (poi.focusBranch === 'moon_surface'
                  ? LAYER_IDX.surface
                  : (poi.focusBranch === 'spacecraft' ? LAYER_IDX.spacecraft : LAYER_IDX.micro));
              markDirtyFromLayer(targetIdx);
              ensureLayerBuilt(targetIdx);
              setDirectJumpExp(LAYERS[targetIdx].exp);
              syncLayerHeaderImmediate(targetIdx);
              state.hoveredPoi = poi;
              updateScannerUI();
              if (poi.isSatellite && poi.satData) {
                state.pendingMissionPhoto = null;
                showSatellitePhotoCard(poi.satData);
              } else if (poi.photoKey) {
                state.pendingMissionPhoto = null;
                showNasaPhotoCard(poi.photoKey);
              } else {
                syncWonderPhotoUI();
              }
              audio.playPing(659.25, 0.55);
              showToast(poi.focusBranch === 'hudf'
                ? '已潛入哈伯極深空場 (Hubble XDF)：回溯至 134.3 億年前早期宇宙星系'
                : (poi.focusBranch === 'moon_surface'
                  ? '已降落月球寧靜海 (Apollo 11 著陸區 3D 月表地形)'
                  : (poi.focusBranch === 'solar_core'
                    ? '已進入太陽內部：即將下潛至氫原子 (1 Å) 與質子 p-p 核融合 (0.84 fm)'
                    : `已進入 1:1 航太載具實尺對比：${poi.name}`)));
              return;
            }
            if (poi.isInfoOnly) {
              state.hoveredPoi = poi;
              updateScannerUI();
              audio.playPing(587.33, 0.45);
              if (poi.localPos && poi.localPos.lengthSq() > 1.0 && inst && inst.group) {
                const wp = poi.localPos.clone();
                if (poi.parentMesh) poi.parentMesh.localToWorld(wp);
                else inst.group.localToWorld(wp);
                const horiz = Math.hypot(wp.x, wp.z);
                if (horiz > 0.2) {
                  state.targetYaw = Math.atan2(wp.x, wp.z);
                  state.targetPitch = Math.max(-1.15, Math.min(1.15, Math.atan2(wp.y, horiz)));
                }
              }
              if (poi.isSatellite && poi.satData) showSatellitePhotoCard(poi.satData);
              else if (poi.photoKey) showNasaPhotoCard(poi.photoKey);
              showToast(`已選取觀測：${poi.name}`);
            } else {
              selectPoiBranch(idx, poi);
            }
          });
          dom.poiLayer.appendChild(el);
          const rEl = el.querySelector('.poi-reticle');
          const lEl = el.querySelector('.poi-label');
          activePoiElements.push({
            el,
            reticleEl: rEl,
            labelEl: lEl,
            boxW: (lEl && lEl.offsetWidth > 20 ? lEl.offsetWidth : 185) + 10,
            poi,
            prevVisible: null,
            prevLocked: null,
            prevFlip: null,
            prevOp: '',
            prevTransform: '',
            prevZ: '',
            prevLabelTransform: '',
            prevLabelHidden: false,
            sx: 0,
            sy: 0,
            prio: 0
          });
        });
      }
    }

    if (!hasPois || !inst.group || !inst.group.visible) return;
    const width = dom.container.clientWidth || window.innerWidth;
    const height = dom.container.clientHeight || window.innerHeight;
    const hudObstacles = collectHudObstacles(width, height);
    let closestScIdx = state.branch.sc, closestScreenDist = Infinity;
    _earthCenterW.set(0, 0, 0);
    inst.group.localToWorld(_earthCenterW);
    _poiCamDir.copy(camera.position).sub(_earthCenterW).normalize();
    const camDistFromPlanet = camera.position.distanceTo(_earthCenterW);

    const visibleItems = [];
    for (const item of activePoiElements) {
      _poiWorldVec.copy(item.poi.localPos);
      if (item.poi.parentMesh) item.poi.parentMesh.localToWorld(_poiWorldVec);
      else inst.group.localToWorld(_poiWorldVec);

      let occluded = !!(item.poi.isSatellite && !state.showSatellites);
      if (!occluded && key === 'planet' && !item.poi.isMoon) {
        if (item.poi.isSatellite) {
          // Ray-sphere test from camera to satellite against Earth's surface (r=3.38)
          _satRelC.copy(camera.position).sub(_earthCenterW);
          _satRayD.copy(_poiWorldVec).sub(camera.position);
          const dLenSq = _satRayD.lengthSq();
          if (dLenSq > 1e-4) {
            const tStar = -_satRelC.dot(_satRayD) / dLenSq;
            if (tStar > 0 && tStar < 1) {
              const closestSq = _satRelC.lengthSq() - tStar * tStar * dLenSq;
              if (closestSq < 3.38 * 3.38) occluded = true;
            }
          }
        } else {
          // Surface landmark: horizon cosine threshold = rEff / camDist + margin
          const rEff = Math.max(2.5, _poiWorldVec.distanceTo(_earthCenterW));
          const horizonDot = (camDistFromPlanet > rEff + 0.5) ? (rEff / camDistFromPlanet + 0.04) : 0.16;
          _poiDirVec.copy(_poiWorldVec).sub(_earthCenterW).normalize();
          if (_poiDirVec.dot(_poiCamDir) < horizonDot) occluded = true;
        }
      }
      _poiWorldVec.project(camera);
      const visible = !occluded && _poiWorldVec.z < 1 && Math.abs(_poiWorldVec.x) < 0.96 && Math.abs(_poiWorldVec.y) < 0.92;
      if (key === 'cosmic_web' && state.branch.focusMode !== 'hudf' && _poiWorldVec.z < 1) {
        const dCenter = Math.hypot(_poiWorldVec.x, _poiWorldVec.y);
        if (dCenter < closestScreenDist) { closestScreenDist = dCenter; closestScIdx = item.poi.index; }
      }

      if (!visible) {
        if (item.prevVisible !== false) {
          item.el.style.opacity = '0';
          if (item.reticleEl) item.reticleEl.style.pointerEvents = 'none';
          if (item.labelEl) item.labelEl.style.pointerEvents = 'none';
          item.prevVisible = false;
          item.prevOp = '0';
        }
      } else {
        const px = (_poiWorldVec.x * 0.5 + 0.5) * width;
        const py = (-_poiWorldVec.y * 0.5 + 0.5) * height;
        const bw = Math.min(item.boxW || 185, Math.min(250, width * 0.44));
        const flipLeft = px > width * 0.55 && (px + bw + 14 > width);
        const nextTransform = flipLeft
          ? `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(calc(-100% + 10px), -50%)`
          : `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-10px, -50%)`;
        if (nextTransform !== item.prevTransform) {
          item.el.style.transform = nextTransform;
          item.prevTransform = nextTransform;
        }
        if (item.prevFlip !== flipLeft) {
          item.el.classList.toggle('flip-left', flipLeft);
          item.prevFlip = flipLeft;
        }
        const isHudfMode = key === 'cosmic_web' && state.branch.focusMode === 'hudf';
        const isLocked = !isHudfMode && item.poi.index >= 0 && LAYER_BRANCH_SLOT[key] && getBranchValForLayer(idx) === item.poi.index;
        const isHov = state.hoveredPoi === item.poi;
        item.sx = px;
        item.sy = py;
        item.effLx = flipLeft ? (px - 10 - bw) : (px + 10);
        item.effBw = bw;
        item.isImportant = !!(isHov || isLocked || item.poi.focusBranch);
        item.prio = isHov ? 1000 : (isLocked ? 500 : (item.poi.focusBranch ? 250 : (item.poi.isInfoOnly ? 10 : 100)));
        visibleItems.push(item);

        const targetOp = (key === 'solar_system' && !isLocked && !isHov) ? '0.92' : '1';
        if (item.prevVisible !== true) {
          if (item.reticleEl) item.reticleEl.style.pointerEvents = 'auto';
          if (item.labelEl) item.labelEl.style.pointerEvents = 'auto';
          item.prevVisible = true;
        }
        const nextZ = String(12 + Math.round(item.prio / 50));
        if (nextZ !== item.prevZ) { item.el.style.zIndex = nextZ; item.prevZ = nextZ; }
        if (item.prevOp !== targetOp) { item.el.style.opacity = targetOp; item.prevOp = targetOp; }
        if (item.prevLocked !== isLocked) { item.el.classList.toggle('locked', isLocked); item.prevLocked = isLocked; }
      }
    }

    if (visibleItems.length > 0) {
      visibleItems.sort((a, b) => b.prio - a.prio);
      const placed = hudObstacles.slice();
      const boxH = 30;
      for (const item of visibleItems) {
        if (!item.labelEl) continue;
        const bw = item.effBw || 185;
        const baseLx = item.effLx !== undefined ? item.effLx : (item.sx + 10);
        const shiftAltX = item.prevFlip ? (bw + 24) : -(bw + 24);
        const candOffsets = [
          [0, 0], [0, -34], [0, 34], [0, -68], [0, 68],
          [shiftAltX, 0], [shiftAltX, -34], [shiftAltX, 34],
          [0, -102], [0, 102], [shiftAltX, -68], [shiftAltX, 68]
        ];
        let chosenDx = 0, chosenDy = 0, bestOverlap = Infinity;
        for (const [dx, dy] of candOffsets) {
          const lx = baseLx + dx;
          const ty = item.sy + dy - boxH * 0.5;
          if (lx < 8 || lx + bw > width - 8 || ty < 60 || ty + boxH > height - 38) continue;
          const rx = lx + bw;
          const by = ty + boxH;
          let overlap = 0;
          for (const b of placed) {
            const ox = Math.min(rx, b.rx) - Math.max(lx, b.lx);
            const oy = Math.min(by, b.by) - Math.max(ty, b.ty);
            if (ox > 0 && oy > 0) overlap += ox * oy;
          }
          if (overlap === 0) { chosenDx = dx; chosenDy = dy; bestOverlap = 0; break; }
          if (overlap < bestOverlap) { bestOverlap = overlap; chosenDx = dx; chosenDy = dy; }
        }
        const hideDenseSecondary = bestOverlap > 140 && !item.isImportant;
        if (!hideDenseSecondary) {
          const lxFinal = baseLx + chosenDx;
          const tyFinal = item.sy + chosenDy - boxH * 0.5;
          placed.push({ lx: lxFinal, rx: lxFinal + bw, ty: tyFinal, by: tyFinal + boxH });
        }
        const nextLTransform = (chosenDx || chosenDy) ? `translate(${chosenDx}px, ${chosenDy}px)` : '';
        if (nextLTransform !== item.prevLabelTransform) {
          item.labelEl.style.transform = nextLTransform;
          item.prevLabelTransform = nextLTransform;
        }
        if (hideDenseSecondary !== item.prevLabelHidden) {
          item.labelEl.style.opacity = hideDenseSecondary ? '0' : '';
          item.labelEl.style.pointerEvents = hideDenseSecondary ? 'none' : 'auto';
          item.prevLabelHidden = hideDenseSecondary;
        }
      }
    }

    if (key === 'cosmic_web' && state.branch.focusMode !== 'hudf' && !state.manualLockL1 && state.currentExp > 24.0 && closestScIdx !== state.branch.sc) {
      resetBranchFromSlot('sc', closestScIdx);
      state.aimedSuperclusterIdx = closestScIdx;
      markDirtyFromLayer(LAYER_IDX.cosmic_web + 1);
      updateScannerUI();
      if (dom.contextHint) {
        const sc = SUPERCLUSTERS[closestScIdx];
        dom.contextHint.innerHTML = `準星瞄準：<span class="text-amber-300 font-medium">${sc.name}</span> • 滾輪無縫進入`;
      }
    }
  }

  function selectPoiBranch(layerIdx, poi) {
    const key = LAYERS[layerIdx].key;
    if (key === 'solar_system' && isBlackHoleBranch(state)) {
      state.hoveredPoi = poi;
      updateScannerUI();
      showToast(`已觀測黑洞外部目標：${poi.name}（事件視界內不可深入）`);
      return;
    }
    state.zodiacFocusActive = false;
    state.meteorShowerActive = false;
    state.hoveredPoi = null;
    state.hoveredTerrainData = null;
    const slot = LAYER_BRANCH_SLOT[key];
    if (slot) resetBranchFromSlot(slot, poi.index);
    else if (key === 'cmb' && state.branch.focusMode === 'hudf') state.branch.focusMode = 'surface';
    if (key === 'cosmic_web') state.manualLockL1 = true;

    markDirtyFromLayer(layerIdx + 1);
    const nextIdx = nextActiveIdx(layerIdx);
    const destIdx = (key === 'planet' && isWorldWonderBranch(state))
      ? LAYER_IDX.surface
      : (nextIdx >= 0 ? nextIdx : layerIdx);
    if (destIdx >= 0) ensureLayerBuilt(destIdx);
    audio.playPing(659.25, 0.6);

    if (key === 'planet') {
      state.customEarthTarget = null;
      if (layerInstances[layerIdx] && layerInstances[layerIdx].syncCustomPin) layerInstances[layerIdx].syncCustomPin();
    }
    if (key === 'planet' && isWorldWonderBranch(state)) {
      showToast(`正在下降並 3D 重建世界奇景：${poi.name}`);
      state.targetExp = LAYERS[LAYER_IDX.surface].exp;
    } else if (nextIdx >= 0) {
      showToast(`已鎖定分支：${poi.name}`);
      state.targetExp = LAYERS[nextIdx].exp;
    } else {
      showToast(`已鎖定觀測：${poi.name}`);
    }
    syncLayerHeaderImmediate(destIdx);
    if (poi.photoKey) showNasaPhotoCard(poi.photoKey);
    else syncWonderPhotoUI();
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
    const key = LAYERS[state.activeLayerIdx].key;
    const showTags = state.showZodiac && isSolarSystemBranch(state) && !isBlackHoleBranch(state) && (key === 'solar_system' || key === 'planet');
    if (prevZodiacLayerVisible !== showTags) {
      dom.zodiacLayer.style.display = showTags ? 'block' : 'none';
      prevZodiacLayerVisible = showTags;
    }
    if (!showTags) return;

    const w = dom.container.clientWidth || window.innerWidth;
    const h = dom.container.clientHeight || window.innerHeight;
    const placed = collectHudObstacles(w, h);
    const sunIdx = state.birthdayInfo ? state.birthdayInfo.sunSignIdx : -1;
    const nightIdx = state.birthdayInfo ? state.birthdayInfo.midnightSignIdx : -1;
    const stateKey = `${sunIdx}_${nightIdx}_${state.selectedZodiacIdx}`;
    const stateChanged = stateKey !== prevZodiacStateKey;
    if (stateChanged) prevZodiacStateKey = stateKey;

    const candidates = [];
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
      const isVis = _zProj.z <= 1 && _zProj.x >= -0.94 && _zProj.x <= 0.94 && _zProj.y >= -0.88 && _zProj.y <= 0.88;
      if (!isVis) {
        if (item.visible !== false) { el.style.display = 'none'; item.visible = false; }
        return;
      }
      const px = (_zProj.x * 0.5 + 0.5) * w;
      const py = (-_zProj.y * 0.5 + 0.5) * h;
      const prio = idx === state.selectedZodiacIdx ? 100 : (idx === sunIdx || idx === nightIdx ? 80 : 10);
      candidates.push({ item, el, px, py, prio });
    });

    candidates.sort((a, b) => b.prio - a.prio);
    const tagW = 86, tagH = 24;
    for (const c of candidates) {
      const lx = c.px - tagW * 0.5, rx = c.px + tagW * 0.5;
      const ty = c.py - tagH * 0.5, by = c.py + tagH * 0.5;
      let blocked = false;
      for (const b of placed) {
        if (Math.min(rx, b.rx) - Math.max(lx, b.lx) > 0 && Math.min(by, b.by) - Math.max(ty, b.ty) > 0) {
          blocked = true;
          break;
        }
      }
      if (blocked && c.prio < 50) {
        if (c.item.visible !== false) { c.el.style.display = 'none'; c.item.visible = false; }
        continue;
      }
      placed.push({ lx, rx, ty, by });
      if (c.item.visible !== true) { c.el.style.display = 'flex'; c.item.visible = true; }
      const nextZt = `translate3d(${c.px.toFixed(1)}px, ${c.py.toFixed(1)}px, 0) translate(-50%, -50%)`;
      if (nextZt !== c.item.prevTransform) {
        c.el.style.transform = nextZt;
        c.item.prevTransform = nextZt;
      }
    }
  }

  function aimCameraAtDirection(dirVec) {
    const d = dirVec.clone().normalize();
    const desiredYaw = Math.atan2(-d.x, -d.z);
    const desiredPitch = Math.asin(Math.max(-0.92, Math.min(0.92, -d.y)));
    const deltaYaw = ((desiredYaw - state.targetYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    state.targetYaw += deltaYaw;
    state.targetPitch = Math.max(-1.35, Math.min(1.35, desiredPitch));
  }

  function focusEarthMoonInPlanetView() {
    state.zodiacFocusActive = false;
    state.autoOrbit = false;
    dom.btnAutoOrbit?.classList.remove('active');
    const lSys = layerInstances[LAYER_IDX.solar_system];
    if (lSys && typeof lSys.update === 'function') lSys.update(0, 0);
    const lPlanet = layerInstances[LAYER_IDX.planet];
    if (lSys && lSys.planetObjs && lPlanet && lPlanet.sunDir) {
      const selP = lSys.planetObjs.find((p) => p.index === (state.branch.planet || 0));
      if (selP && selP.localPos && selP.localPos.lengthSq() > 0.01) {
        lPlanet.sunDir.copy(selP.localPos).negate().normalize();
      }
    }
    if (lPlanet && lPlanet.moonPos && lPlanet.moonPos.lengthSq() > 1) {
      const mDir = lPlanet.moonPos.clone().setY(0).normalize();
      const sDir = lPlanet.sunDir ? lPlanet.sunDir.clone().setY(0).normalize() : new THREE.Vector3(1, 0, 0.3).normalize();
      if (mDir.lengthSq() < 0.01) mDir.set(1, 0, 0);
      if (sDir.lengthSq() < 0.01) sDir.set(0, 0, 1);
      // Perpendicular direction to Moon-Earth axis ensures Moon always appears cleanly beside Earth's limb
      const perp = new THREE.Vector3(-mDir.z, 0, mDir.x).normalize();
      if (perp.dot(sDir) < 0) perp.negate();
      const mWeight = mDir.dot(sDir) < -0.35 ? 0.12 : 0.48;
      const viewDir = mDir.clone().multiplyScalar(mWeight).add(perp.multiplyScalar(0.82)).add(sDir.clone().multiplyScalar(0.35)).normalize();
      const desiredYaw = Math.atan2(viewDir.x, viewDir.z);
      const deltaYaw = ((desiredYaw - state.targetYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      state.targetYaw += deltaYaw;
      state.orbitYaw = state.targetYaw;
      state.targetPitch = 0.22;
      state.orbitPitch = 0.22;
    } else {
      state.targetPitch = 0.26;
      state.orbitPitch = 0.26;
    }
  }

  function resetViewCamera() {
    if (state.groundSkyActive) {
      state.gsTargetAzDeg = 52;
      state.gsTargetAltDeg = 18;
      state.gsTargetFov = 70;
      audio.playPing(523.25, 0.35);
      showToast('⟲ 已重置地面觀星視角');
      return;
    }
    state.zodiacFocusActive = false;
    state.autoOrbit = false;
    state.autoDive = false;
    dom.btnAutoOrbit?.classList.remove('active');
    updateAutoDiveUI();
    state.targetYaw = 0.32;
    state.targetPitch = LAYERS[state.activeLayerIdx]?.key === 'surface' && isWorldWonderBranch(state) ? 0.38 : 0.30;
    audio.playPing(523.25, 0.38);
    showToast('⟲ 已重置 3D 觀測視角 (快捷鍵 R)');
  }

  function returnToToday() {
    state.birthdayInfo = null;
    state.selectedZodiacIdx = -1;
    state.meteorShowerActive = false;
    state.epochJ2000Days = dateStrToJ2000Days(TODAY_STR);
    state.simSolarDays = 0;
    if (dom.btnGeminids) dom.btnGeminids.classList.remove('active');
    dom.btnBirthday?.classList.remove('active');
    dom.birthdayBanner?.classList.add('hidden');
    if (state.groundSkyActive) {
      state.gsDateStr = TODAY_STR;
      const nowTw = new Date(Date.now() + 8 * 3600000);
      const hr = nowTw.getUTCHours() + nowTw.getUTCMinutes() / 60;
      state.gsHour = hr < 17 ? (hr + 24) : hr;
      const gsD = document.getElementById('gs-date-input');
      const gsH = document.getElementById('gs-hour-slider');
      if (gsD) gsD.value = TODAY_STR;
      if (gsH) gsH.value = String(state.gsHour);
      showToast(`↻ 已同步地面觀星至今日 (${TODAY_STR})`);
    } else {
      setTimeMultiplier(1);
      markDirtyFromLayer(LAYER_IDX.solar_system);
      if (state.activeLayerIdx === LAYER_IDX.solar_system || state.activeLayerIdx === LAYER_IDX.planet) {
        ensureLayerBuilt(state.activeLayerIdx);
      }
      updateTopBadge();
      updateOrbitalClockUI();
      updateScannerUI();
      audio.playPing(587.33, 0.45);
      showToast(`↻ 已回到今天 (${TODAY_STR}) 1× 即時宇宙星曆`);
    }
  }

  const wrapDeg360 = (deg) => ((Math.round(deg) % 360) + 360) % 360;

  function renderBirthdayPreview(dateStr) {
    const info = computeDateUniverse(dateStr);
    dom.bdayPrevTropical.textContent = `${info.sunZodiac.symbol} ${info.sunZodiac.zh} (${info.sunZodiac.en}) • 太陽黃經 ${info.sunLonDeg.toFixed(1)}°`;
    dom.bdayPrevIau.textContent = info.iauSunConst;
    dom.bdayPrevMidnight.textContent = `${info.midnightZodiac.symbol} ${info.midnightZodiac.zh}（${info.midnightZodiac.brightest.split(' ')[0]}）`;
    dom.bdayPrevMoon.textContent = `${info.moonPhaseName} • 亮面 ${info.illumPct}%`;
    const pSummary = [
      `水星 ${wrapDeg360(info.planetLongitudes.mercury)}°`,
      `金星 ${wrapDeg360(info.planetLongitudes.venus)}°`,
      `地球 ${wrapDeg360(info.planetLongitudes.earth)}°`,
      `火星 ${wrapDeg360(info.planetLongitudes.mars)}°`,
      `木星 ${wrapDeg360(info.planetLongitudes.jupiter)}°`,
      `土星 ${wrapDeg360(info.planetLongitudes.saturn)}°`
    ].join(' · ');
    dom.bdayPrevPlanets.innerHTML = `<span class="text-slate-400">當日日心黃經 (JD ${info.jd})：</span>${pSummary}`;
    return info;
  }

  function activateBirthdayCosmos(dateStr, targetLayerIdx = LAYER_IDX.solar_system) {
    if (state.groundSkyActive) document.getElementById('btn-gs-exit')?.click();
    const info = computeDateUniverse(dateStr);
    state.birthdayInfo = info;
    state.epochJ2000Days = info.j2000Days;
    state.simSolarDays = 0;
    state.meteorShowerActive = false;
    state.zodiacFocusActive = false;
    state.showZodiac = targetLayerIdx === LAYER_IDX.solar_system;
    state.selectedZodiacIdx = targetLayerIdx === LAYER_IDX.solar_system ? info.sunSignIdx : -1;
    dom.btnZodiac.classList.toggle('active', state.showZodiac);
    dom.btnBirthday.classList.add('active');
    setTimeMultiplier(0);

    state.branch = { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' };
    state.manualLockL1 = true;
    state.autoDive = false;
    updateAutoDiveUI();
    markDirtyFromLayer(LAYER_IDX.local_group);
    ensureLayerBuilt(LAYER_IDX.solar_system);
    if (targetLayerIdx === LAYER_IDX.planet) ensureLayerBuilt(LAYER_IDX.planet);
    state.targetExp = LAYERS[targetLayerIdx].exp;
    state.currentExp = LAYERS[targetLayerIdx].exp;

    if (targetLayerIdx === LAYER_IDX.planet) {
      focusEarthMoonInPlanetView();
    } else {
      const sunRad = info.sunLonDeg * (Math.PI / 180);
      aimCameraAtDirection(new THREE.Vector3(Math.cos(sunRad), 0.16, -Math.sin(sunRad)));
      state.targetPitch = 0.28;
    }

    dom.bdayBannerDate.textContent = info.dateStr;
    dom.bdayBannerSign.textContent = `${info.sunZodiac.symbol} ${info.sunZodiac.zh}`;
    dom.bdayBannerSummary.innerHTML = `實際天文太陽在 <strong class="text-sky-300">${info.iauSunConst.split(' ')[0]}</strong>；當夜中天最美星空為 <strong class="text-emerald-300">${info.midnightZodiac.symbol}${info.midnightZodiac.zh}</strong>；月相 ${info.moonPhaseName} (${info.illumPct}%)。`;
    dom.birthdayBanner.classList.remove('hidden');

    dom.birthdayModal.classList.add('hidden');
    dom.birthdayModal.classList.remove('flex');
    syncLayerHeaderImmediate(targetLayerIdx);
    if (targetLayerIdx === LAYER_IDX.planet) {
      const lP = layerInstances[LAYER_IDX.planet];
      const moonPoi = lP && lP.pois ? lP.pois.find((p) => p.isMoon) : null;
      if (moonPoi) state.hoveredPoi = moonPoi;
      updateScannerUI();
      showNasaPhotoCard('moon');
    } else {
      syncWonderPhotoUI();
    }
    audio.playPing(659.25, 0.7);
    showToast(targetLayerIdx === LAYER_IDX.planet
      ? `✦ 已穿越至 ${info.dateStr} 地月視角！當日真實月相：${info.moonPhaseName} (${info.illumPct}%)`
      : `✦ 已穿越至 ${info.dateStr} 宇宙！金色為生日太陽星座 ${info.sunZodiac.zh}，青色為當夜中天星空 ${info.midnightZodiac.zh}`);
  }

  function exitBirthdayMode() {
    state.birthdayInfo = null;
    state.selectedZodiacIdx = -1;
    state.zodiacFocusActive = false;
    state.epochJ2000Days = dateStrToJ2000Days(TODAY_STR);
    state.simSolarDays = 0;
    setTimeMultiplier(1);
    dom.btnBirthday.classList.remove('active');
    dom.birthdayBanner.classList.add('hidden');
    markDirtyFromLayer(LAYER_IDX.solar_system);
    if (state.activeLayerIdx === LAYER_IDX.solar_system || state.activeLayerIdx === LAYER_IDX.planet) ensureLayerBuilt(state.activeLayerIdx);
    updateTopBadge();
    updateOrbitalClockUI();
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
    if (parentIdx < 0 || parentIdx >= LAYER_IDX.orbital) return _anchorTmp;
    const pInst = layerInstances[parentIdx];
    if (!pInst || layerDirty[parentIdx]) return _anchorTmp;
    const pKey = LAYERS[parentIdx].key;
    if (pKey === 'planet' && isRealEarthBranch(state) && state.customEarthTarget && pInst.planetMesh) {
      const { lat, lon } = state.customEarthTarget;
      const phi = (90 - lat) * (Math.PI / 180), theta = (lon + 180) * (Math.PI / 180);
      _anchorTmp.set(-7.34 * Math.sin(phi) * Math.cos(theta), 7.34 * Math.cos(phi), 7.34 * Math.sin(phi) * Math.sin(theta));
      pInst.planetMesh.updateMatrix();
      return _anchorTmp.applyMatrix4(pInst.planetMesh.matrix);
    }
    if (!pInst.pois || pInst.pois.length === 0) return _anchorTmp;
    const selIdx = getBranchValForLayer(parentIdx);
    let poi = pInst.pois.find((p) => p.index === selIdx) || pInst.pois[0];
    if (parentIdx === LAYER_IDX.cmb && state.branch.focusMode === 'hudf') {
      poi = pInst.pois.find((p) => p.focusBranch === 'hudf') || poi;
    }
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
    const nextIdx = nextActiveIdx(parentIdx);
    const targetNext = nextIdx >= 0 ? nextIdx : Math.min(LAYERS.length - 1, parentIdx + 1);
    const dExp = Math.max(0.1, LAYERS[parentIdx].exp - LAYERS[targetNext].exp);
    const key = LAYERS[parentIdx].key;
    let ratio = 6.0;
    if (key === 'cmb') ratio = 3.2;
    else if (key === 'cosmic_web') ratio = 7.5;
    else if (key === 'local_group') ratio = 5.5;
    else if (key === 'galaxy') ratio = isBlackHoleBranch(state) ? 8.5 : 9.0;
    else if (key === 'interstellar') ratio = 5.5;
    else if (key === 'oort') ratio = 4.2;
    else if (key === 'solar_system') {
      if (isBlackHoleBranch(state)) {
        ratio = 6.8 / 1.92;
      } else {
        const lSys = layerInstances[LAYER_IDX.solar_system];
        const selIdx = state.branch.planet || 0;
        const pObj = (lSys && lSys.planetObjs) ? (lSys.planetObjs.find((p) => p.index === selIdx) || lSys.planetObjs[0]) : null;
        const rParent = (pObj && pObj.rad) ? pObj.rad : 0.56;
        ratio = 7.2 / rParent;
      }
    } else if (key === 'planet') {
      ratio = isRealEarthBranch(state) ? (54.0 / 7.2) : (27.0 / 7.2);
    } else if (key === 'orbital') ratio = 3.8;
    else if (key === 'regional') ratio = 2.2;
    else ratio = 2.6;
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

  let lastMicroSubIsNucleus = null;
  const _gsLookVec = new THREE.Vector3();
  const _gsProj = new THREE.Vector3();
  const gsLabelPool = [];

  function syncGroundSkyLabels(markers) {
    if (!dom.groundLabels || !camera) return;
    const w = dom.container.clientWidth || window.innerWidth;
    const h = dom.container.clientHeight || window.innerHeight;
    const placed = collectHudObstacles(w, h, { includeGroundBar: true });
    const prioMarkers = [];
    for (let i = 0; i < markers.length; i++) {
      const m = markers[i];
      _gsProj.copy(m.pos).project(camera);
      if (_gsProj.z > 1 || _gsProj.x < -0.95 || _gsProj.x > 0.95 || _gsProj.y < -0.90 || _gsProj.y > 0.90) continue;
      const px = (_gsProj.x * 0.5 + 0.5) * w;
      const py = (-_gsProj.y * 0.5 + 0.5) * h;
      const prio = m.kind === 'radiant' ? 100 : (m.kind === 'sun' || m.kind === 'moon' || m.kind === 'planet' ? 85 : (m.kind === 'compass_hi' ? 75 : (m.kind === 'compass' ? 60 : 20)));
      prioMarkers.push({ m, px, py, prio });
    }
    prioMarkers.sort((a, b) => b.prio - a.prio);

    let used = 0;
    const tagW = 84, tagH = 20;
    for (let i = 0; i < prioMarkers.length; i++) {
      const { m, px, py, prio } = prioMarkers[i];
      const lx = px - tagW * 0.5, rx = px + tagW * 0.5;
      const ty = py - tagH * 0.5, by = py + tagH * 0.5;
      let blocked = false;
      for (const b of placed) {
        if (Math.min(rx, b.rx) - Math.max(lx, b.lx) > 0 && Math.min(by, b.by) - Math.max(ty, b.ty) > 0) {
          blocked = true;
          break;
        }
      }
      if (blocked && prio < 70) continue;
      placed.push({ lx, rx, ty, by });
      let el = gsLabelPool[used];
      if (!el) {
        el = document.createElement('div');
        dom.groundLabels.appendChild(el);
        gsLabelPool.push(el);
      }
      el.className = `gs-tag ${m.kind === 'compass_hi' || m.kind === 'compass' ? 'compass' : (m.kind === 'radiant' ? 'radiant' : (m.kind === 'sun' || m.kind === 'moon' || m.kind === 'planet' ? 'body' : ''))}`;
      el.textContent = m.label;
      el.style.display = 'block';
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
      used++;
    }
    for (let i = used; i < gsLabelPool.length; i++) {
      gsLabelPool[i].style.display = 'none';
    }
  }

  function updateLayerHeaderTexts() {
    const curL = LAYERS[state.activeLayerIdx], sc = getActiveSupercluster(state), localGal = getActiveLocalGalaxy(state), earthSite = getActiveEarthSite(state), solarP = getActiveSolarPlanet(state), bh = getBlackHoleType(state);
    const targetWorldName = isRealEarthBranch(state)
      ? (state.customEarthTarget ? state.customEarthTarget.label : (earthSite ? earthSite.shortName : '台灣本島'))
      : (solarP ? solarP.shortName : (sc.exoplanet ? sc.exoplanet.name : sc.shortName));
    let dynTitle = curL.zh, dynEn = curL.en;
    if (curL.key === 'cosmic_web' && state.branch.focusMode === 'hudf') {
      dynTitle = '哈伯極深空場 3D 觀測視場 (z = 14.18)';
      dynEn = 'HUBBLE XDF / JADES';
    } else if (curL.key === 'local_group') {
      dynTitle = sc.id === 1 ? '室女座星系團核心 • M87 / M49 / M86' : '本星系群 • 銀河系與仙女座 M31 / LMC';
      dynEn = sc.id === 1 ? 'VIRGO CLUSTER' : 'LOCAL GROUP (Mly)';
    } else if (curL.key === 'galaxy') {
      dynTitle = isMilkyWayBranch(state) ? '銀河系 • 棒旋結構與暗塵埃帶' : `${localGal ? localGal.name : sc.galaxyName}`;
      dynEn = isMilkyWayBranch(state) ? 'MILKY WAY (SBbc)' : 'GALAXY DISK';
    } else if (curL.key === 'solar_system') {
      if (bh) { dynTitle = bh === 'ngc4889' ? 'NGC 4889* 極端黑洞 (210 億 M☉)' : (bh === 'm87' ? 'M87* 黑洞與相對論噴流' : '人馬座 A* 黑洞與真實 S 星軌道'); dynEn = 'RELATIVISTIC BLACK HOLE'; }
      else { dynTitle = isSolarSystemBranch(state) ? '太陽系 • 八大行星 + 冥王星與深空探測器' : `${sc.shortName} • NASA 確認系外行星系`; dynEn = isSolarSystemBranch(state) ? 'KEPLERIAN SOLAR SYSTEM' : 'CONFIRMED EXOPLANETS'; }
    } else if (curL.key === 'planet') {
      dynTitle = bh ? '事件視界邊界 • 不可再深入' : (isRealEarthBranch(state) ? '地球 • NASA 衛星圖資與世界奇景' : (solarP ? `${solarP.name} • 行星軌道實景` : `${sc.exoplanet ? sc.exoplanet.name : sc.shortName} • 系外行星`));
      dynEn = bh ? 'EVENT HORIZON LIMIT' : (isRealEarthBranch(state) ? 'BLUE MARBLE EARTH' : (solarP ? `FLUX ${solarP.relFlux}x` : 'EXOPLANET'));
    } else if (curL.key === 'orbital') {
      dynTitle = isRealEarthBranch(state)
        ? `近地衛星軌道 • ${targetWorldName} 雲帶`
        : (solarP && solarP.key === 'mars' ? `MRO 火星軌道 • ${state.branch.site === 1 ? '水手號峽谷' : '奧林帕斯山'}` : `${targetWorldName} • 大氣環流軌道`);
      dynEn = isRealEarthBranch(state) ? 'ORBITAL APPROACH' : 'PLANETARY ORBIT';
    } else if (curL.key === 'regional') {
      dynTitle = isRealEarthBranch(state)
        ? `低空區域掃描 • ${targetWorldName}`
        : (solarP && solarP.key === 'mars' ? `火星低空 • ${state.branch.site === 1 ? '水手號峽谷' : '奧林帕斯山'}` : `低空掃描 • ${targetWorldName}`);
      dynEn = 'REGIONAL DESCENT';
    } else if (curL.key === 'surface') {
      if (isRealEarthBranch(state) && state.branch.focusMode === 'moon_surface') { dynTitle = '月球表面 3D • 寧靜海 (Apollo 11)'; dynEn = 'APOLLO 11 • LRO-SCALE SIM'; }
      else if (isRealEarthBranch(state) && state.customEarthTarget) { dynTitle = `全球真實地表 • ${state.customEarthTarget.label}`; dynEn = 'GLOBAL SAT + SRTM'; }
      else if (isWorldWonderBranch(state) && earthSite) { dynTitle = `世界奇景 3D 實景 • ${earthSite.shortName}`; dynEn = '3D WONDER'; }
      else if (solarP && solarP.key === 'mars') { dynTitle = state.branch.site === 1 ? '火星水手號峽谷 (-7 km • MOLA 模擬)' : '火星奧林帕斯山 (+21.9 km • MOLA 模擬)'; dynEn = 'MARS MOLA-SCALE SIM'; }
      else { dynTitle = isRealTaiwanBranch(state) ? '台灣真實衛星與 SRTM 地形' : `${targetWorldName} 400km 地貌`; dynEn = isRealTaiwanBranch(state) ? 'TAIWAN SRTM' : 'SURFACE 400KM'; }
    } else if (curL.key === 'micro') {
      const isNuc = state.currentExp < -12.8;
      const orbLabel = state.microOrbitalMode === '2p' ? '2p_z 啞鈴形' : (state.microOrbitalMode === '3d' ? '3d_z² 環葉瓣' : '1s 球對稱');
      const fNames = ['太陽 p-p 核融合全鏈', '① p+p → ²H+e⁺+ν', '② ²H+p → ³He+γ', '③ ³He+³He → ⁴He+2p'];
      dynTitle = isNuc
        ? `質子 (0.84 fm) • ${fNames[state.microFusionStep || 0]}`
        : `氫原子 ${orbLabel} 電子機率雲 (1.06 Å • 物理模擬)`;
      dynEn = isNuc ? 'PROTON / P-P FUSION' : `HYDROGEN ${state.microOrbitalMode.toUpperCase()} WAVEFN`;
    }
    const microBar = document.getElementById('micro-controls-bar');
    if (microBar) microBar.classList.toggle('hidden', curL.key !== 'micro');
    document.body.classList.toggle('micro-active', curL.key === 'micro');

    const badgeTxt = `${curL.code} • ${dynEn}`;
    if (badgeTxt !== prevBadgeText && dom.layerBadge) { dom.layerBadge.textContent = badgeTxt; prevBadgeText = badgeTxt; }
    if (dynTitle !== prevTitleText && dom.layerTitle) { dom.layerTitle.textContent = dynTitle; prevTitleText = dynTitle; }
  }

  function updateScaleEngine(dt, elapsedTime) {
    if (state.groundSkyActive && groundSky) {
      if (skybox) skybox.group.visible = false;
      if (landingClouds) landingClouds.visible = false;
      for (let i = 0; i < layerInstances.length; i++) {
        if (layerInstances[i]) layerInstances[i].group.visible = false;
      }
      if (dom.poiLayer) dom.poiLayer.style.display = 'none';
      if (dom.zodiacLayer) dom.zodiacLayer.style.display = 'none';
      if (dom.groundLabels) dom.groundLabels.classList.remove('hidden');
      groundSky.group.visible = true;
      if (scene.fog) scene.fog = null;

      if (state.keysDown['ArrowLeft'] || state.keysDown['KeyA']) state.gsTargetAzDeg -= dt * 42;
      if (state.keysDown['ArrowRight'] || state.keysDown['KeyD']) state.gsTargetAzDeg += dt * 42;
      if (state.keysDown['ArrowUp'] || state.keysDown['KeyW']) state.gsTargetAltDeg = Math.min(86, state.gsTargetAltDeg + dt * 30);
      if (state.keysDown['ArrowDown'] || state.keysDown['KeyS']) state.gsTargetAltDeg = Math.max(-4, state.gsTargetAltDeg - dt * 30);

      if (state.gsPlaying) {
        state.gsHour += dt * 0.48;
        if (state.gsHour > 30) state.gsHour = 17;
        const sl = document.getElementById('gs-hour-slider');
        if (sl) sl.value = String(state.gsHour);
      }

      state.gsAzDeg += (state.gsTargetAzDeg - state.gsAzDeg) * Math.min(1, dt * 10);
      state.gsAltDeg += (state.gsTargetAltDeg - state.gsAltDeg) * Math.min(1, dt * 10);
      state.gsFov += (state.gsTargetFov - state.gsFov) * Math.min(1, dt * 10);

      if (Math.abs(camera.fov - state.gsFov) > 0.05) {
        camera.fov = state.gsFov;
        camera.updateProjectionMatrix();
      }
      const azR = state.gsAzDeg * (Math.PI / 180);
      const altR = state.gsAltDeg * (Math.PI / 180);
      camera.position.set(0, 1.75, 0);
      _gsLookVec.set(
        100 * Math.cos(altR) * Math.sin(azR),
        1.75 + 100 * Math.sin(altR),
        -100 * Math.cos(altR) * Math.cos(azR)
      );
      camera.lookAt(_gsLookVec);
      camera.updateMatrixWorld();

      const dp = (state.gsDateStr || TODAY_STR).split('-').map(Number);
      const utcMs = Date.UTC(dp[0] || 2026, (dp[1] || 12) - 1, dp[2] || 13, 0, 0, 0) + (state.gsHour * 3600000) - TAIPEI_UTC_OFFSET_MS;
      const customSite = (state.gsSiteId === 'custom' && state.customEarthTarget)
        ? { lat: state.customEarthTarget.lat, lon: state.customEarthTarget.lon, shortName: state.customEarthTarget.label }
        : (GROUND_OBSERVATION_SITES.find((s) => s.id === state.gsSiteId) || GROUND_OBSERVATION_SITES[0]);

      const tel = groundSky.update(dt, {
        utcMs,
        siteId: state.gsSiteId,
        latDeg: customSite.lat,
        lonDeg: customSite.lon,
        showMeteors: state.gsShowMeteors,
        showGrid: state.gsShowGrid,
        showZodiac: state.showZodiac,
        showClouds: state.gsShowClouds
      });
      syncGroundSkyLabels(tel.labelMarkers);

      const normHr = ((state.gsHour % 24) + 24) % 24;
      const hh = String(Math.floor(normHr)).padStart(2, '0');
      const mm = String(Math.round((normHr - Math.floor(normHr)) * 60) % 60).padStart(2, '0');
      const isNextDay = state.gsHour >= 24;
      const timeTxt = `${isNextDay ? '+1d ' : ''}${hh}:${mm} CST`;
      const trEl = document.getElementById('gs-time-readout');
      if (trEl) trEl.textContent = timeTxt;

      const skyEl = document.getElementById('gs-sky-status');
      if (skyEl) {
        skyEl.textContent = tel.sunAltDeg > 0 ? '日間藍天' : (tel.sunAltDeg > -14 ? '黃昏/黎明暮光' : '深夜無光害暗空');
      }
      const telEl = document.getElementById('gs-live-telemetry');
      if (telEl) {
        const gTxt = `雙子輻射點 ${tel.gemHoriz.altDeg >= 0 ? '+' : ''}${Math.round(tel.gemHoriz.altDeg)}° ${tel.gemHoriz.compassLabel.split(' ')[0]}`;
        const mTxt = tel.moonInfo ? `月 ${tel.moonInfo.altDeg >= 0 ? '+' : ''}${Math.round(tel.moonInfo.altDeg)}° (${tel.moonInfo.illumPct}%)` : '';
        const jTxt = tel.jupiterInfo ? `木星 ${tel.jupiterInfo.altDeg >= 0 ? '+' : ''}${Math.round(tel.jupiterInfo.altDeg)}°` : '';
        telEl.textContent = `${gTxt} · ${mTxt} · ${jTxt}`;
      }

      const normAz = ((Math.round(state.gsAzDeg) % 360) + 360) % 360;
      const orbTxt = `AZ ${String(normAz).padStart(3, '0')}° ${getAzimuthCompassLabel(normAz).split(' ')[0]} · ALT ${state.gsAltDeg >= 0 ? '+' : ''}${Math.round(state.gsAltDeg)}°`;
      if (orbTxt !== prevOrbitDegText) { dom.orbitBadge.textContent = orbTxt; prevOrbitDegText = orbTxt; }
      const bTxt = `GROUND SKY • ${customSite.shortName}`;
      if (bTxt !== prevBadgeText) { dom.layerBadge.textContent = bTxt; prevBadgeText = bTxt; }
      const tTxt = `地面真實仰望星空 (${customSite.lat.toFixed(1)}°N, ${customSite.lon.toFixed(1)}°E)`;
      if (tTxt !== prevTitleText) { dom.layerTitle.textContent = tTxt; prevTitleText = tTxt; updateScannerUI(); }
      const srTxt = '地表 • 大氣視角';
      if (srTxt !== prevScaleReadable) { dom.scaleReadable.textContent = srTxt; prevScaleReadable = srTxt; }
      const seTxt = `FOV ${Math.round(state.gsFov)}° • 1 atm`;
      if (seTxt !== prevScaleExp) { dom.scaleExponent.textContent = seTxt; prevScaleExp = seTxt; }
      const lstH = Math.floor(tel.lstHours);
      const lstM = String(Math.round((tel.lstHours % 1) * 60) % 60).padStart(2, '0');
      const lstTxt = `${String(lstH).padStart(2, '0')}h ${lstM}m`;
      if (dom.orbitalClockLabel && dom.orbitalClockLabel.textContent !== '當地恆星時 (LST)') dom.orbitalClockLabel.textContent = '當地恆星時 (LST)';
      if (dom.orbitalClockValue && dom.orbitalClockValue.textContent !== lstTxt) dom.orbitalClockValue.textContent = lstTxt;
      if (dom.nasaBadge && dom.nasaBadge.textContent !== 'EARTH ATMOSPHERE') dom.nasaBadge.textContent = 'EARTH ATMOSPHERE';
      if (dom.realismBadge && dom.realismBadge.dataset.tier !== 'ground') {
        dom.realismBadge.dataset.tier = 'ground';
        dom.realismBadge.className = `realism-badge ${REALISM_TIERS.observed.cssClass} shrink-0`;
        dom.realismBadge.textContent = '🟢 實測星曆';
        dom.realismBadge.title = '依據 J2000 實測恆星座標與當地恆星時 (LST) 即時投影。';
      }
      return;
    }

    if (groundSky && groundSky.group.visible) groundSky.group.visible = false;
    if (skybox && !skybox.group.visible) skybox.group.visible = true;
    if (dom.poiLayer && dom.poiLayer.style.display === 'none') dom.poiLayer.style.display = '';
    if (dom.groundLabels && !dom.groundLabels.classList.contains('hidden')) dom.groundLabels.classList.add('hidden');

    if (state.keysDown['ArrowDown'] || state.keysDown['KeyS']) { state.autoDive = false; updateAutoDiveUI(); state.targetExp = Math.max(getMinExp(), state.targetExp - dt * 2.8); }
    if (state.keysDown['ArrowUp'] || state.keysDown['KeyW']) { state.autoDive = false; updateAutoDiveUI(); state.targetExp = Math.min(MAX_EXP, state.targetExp + dt * 2.8); }
    if (state.keysDown['ArrowLeft'] || state.keysDown['KeyA']) state.targetYaw -= dt * 1.4;
    if (state.keysDown['ArrowRight'] || state.keysDown['KeyD']) state.targetYaw += dt * 1.4;

    if (state.autoDive) {
      state.targetExp -= dt * 1.45;
      const stopExp = isBlackHoleBranch(state) ? LAYERS[LAYER_IDX.planet].exp : (LAYERS[LAYER_IDX.surface].exp + 0.02);
      if (state.targetExp <= stopExp) {
        state.targetExp = stopExp;
        state.autoDive = false;
        updateAutoDiveUI();
        audio.playPing(783.99, 0.7);
        const sc = getActiveSupercluster(state), earthSite = getActiveEarthSite(state);
        showToast(isBlackHoleBranch(state) ? '已抵達黑洞事件視界邊界（視界內不可觀測）' : (earthSite ? `已抵達：${earthSite.name}（可繼續滾輪下潛至航太／微觀尺度）` : `已抵達終局：${sc.shortName} 獨立地表`));
      }
    }

    if (state.autoOrbit && !state.isDragging) state.targetYaw += dt * 0.26;
    const activeKeyNow = LAYERS[state.activeLayerIdx].key;
    if (state.timeMultiplier !== 0) {
      state.simSolarDays += (dt * state.timeMultiplier) / 86400;
    }

    const prevExp = state.currentExp;
    const isEarthLanding = isRealEarthBranch(state) && state.targetExp < state.currentExp && state.targetExp > 4.5 && (state.currentExp < 8.6 || state.targetExp < 7.8) && Math.abs(state.targetExp - state.currentExp) > 0.15;
    const expLerpRate = isEarthLanding ? 2.15 : 6.2;
    state.currentExp += (state.targetExp - state.currentExp) * Math.min(1, dt * expLerpRate);
    state.zoomVelocity = (state.currentExp - prevExp) / Math.max(0.001, dt);
    if (state.currentExp > 25.4 && state.isDragging) state.manualLockL1 = false;
    const curMinExp = getMinExp();
    if (state.targetExp < curMinExp) state.targetExp = curMinExp;

    state.orbitYaw += (state.targetYaw - state.orbitYaw) * Math.min(1, dt * 8.0);
    state.orbitPitch += (state.targetPitch - state.orbitPitch) * Math.min(1, dt * 8.0);

    let camDist = 28.0;
    if (activeKeyNow === 'cmb') camDist = 35.0;
    else if (activeKeyNow === 'cosmic_web') camDist = 31.0;
    else if (activeKeyNow === 'local_group') camDist = 36.5;
    else if (activeKeyNow === 'interstellar' || activeKeyNow === 'oort') camDist = 32.0;
    else if (activeKeyNow === 'solar_system') camDist = isBlackHoleBranch(state) ? 32.0 : 37.5;
    else if (activeKeyNow === 'planet') camDist = 26.5;
    else if (activeKeyNow === 'surface') camDist = isWorldWonderBranch(state) ? 19.5 : 24.5;
    else if (activeKeyNow === 'spacecraft') camDist = 23.0;
    else if (activeKeyNow === 'micro') camDist = 20.0;

    const minPitch = (activeKeyNow === 'surface' && isWorldWonderBranch(state)) ? 0.14 : -1.48;
    const clampedPitch = Math.max(minPitch, Math.min(1.48, state.orbitPitch));

    let minSafeR = 11.0;
    if (activeKeyNow === 'solar_system') minSafeR = isBlackHoleBranch(state) ? 14.0 : 12.0;
    else if (activeKeyNow === 'planet') minSafeR = isBlackHoleBranch(state) ? 16.5 : 14.5;
    else if (activeKeyNow === 'surface') minSafeR = 12.0;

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
      _camBaseLook.set(0, (activeKeyNow === 'surface' && isWorldWonderBranch(state)) ? 1.8 : 0, 0);
      _camLookCur.lerp(_camBaseLook, Math.min(1, dt * 8.5));
      camera.lookAt(_camLookCur);
    }

    const deg = (((state.orbitYaw * 180) / Math.PI) % 360 + 360) % 360;
    const orbitTxt = `360° • ${String(Math.round(deg)).padStart(3, '0')}°`;
    if (orbitTxt !== prevOrbitDegText) { dom.orbitBadge.textContent = orbitTxt; prevOrbitDegText = orbitTxt; }

    // Atmospheric sky-entry dive fades in around surface (5.6) and cleanly restores vacuum before spacecraft (2.0) / micro
    const atmoEntry = (isBlackHoleBranch(state) || state.branch.focusMode === 'moon_surface') ? 0 : Math.max(0, Math.min(1, (7.25 - state.currentExp) / (7.25 - 5.90)));
    const atmoExit = Math.max(0, Math.min(1, (state.currentExp - 3.6) / (5.1 - 3.6)));
    const atmoRaw = atmoEntry * atmoExit;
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
      const hideStarsInMicro = state.activeLayerIdx >= LAYER_IDX.spacecraft ? 0.12 : 1.0;
      skybox.mat.opacity = 0.92 * (1.0 - atmoT) * hideStarsInMicro;
      const inSolarLocalSky = isSolarSystemBranch(state) && !isBlackHoleBranch(state) && (activeKeyNow === 'solar_system' || activeKeyNow === 'planet');
      const zAlpha = inSolarLocalSky ? 1.0 : 0.0;
      const sunIdx = (inSolarLocalSky && state.birthdayInfo) ? state.birthdayInfo.sunSignIdx : -1;
      const nightIdx = (inSolarLocalSky && state.birthdayInfo) ? state.birthdayInfo.midnightSignIdx : -1;
      skybox.updateZodiacAppearance(zAlpha, sunIdx, nightIdx, inSolarLocalSky ? state.selectedZodiacIdx : -1);
      if (skybox.updateMeteorShower) skybox.updateMeteorShower(dt, zAlpha);
      if (!inSolarLocalSky && state.zodiacFocusActive) state.zodiacFocusActive = false;
    }

    let bestIdx = 0, bestDist = Infinity;
    for (let i = 0; i < LAYERS.length; i++) {
      if (isLayerSkipped(i)) continue;
      const d = Math.abs(LAYERS[i].exp - state.currentExp);
      if (d < bestDist) { bestDist = d; bestIdx = i; }
    }

    if (bestIdx !== state.activeLayerIdx) {
      const prevActive = state.activeLayerIdx;
      state.activeLayerIdx = bestIdx;
      if (bestIdx < prevActive && state.targetExp >= LAYERS[bestIdx].exp - 0.15) {
        exitFocusBranchIfAbove(bestIdx);
      }
      state.hoveredPoi = null;
      state.hoveredTerrainData = null;
      refreshScaleTickStyles();
      if (globalDirLight) {
        globalDirLight.intensity = (LAYERS[bestIdx].key === 'solar_system' && !isBlackHoleBranch(state)) ? 0.12 : 1.48;
      }
      renderBreadcrumb();
      updateTopBadge();
      updateScannerUI();
      syncWonderPhotoUI();
      if (LAYERS[bestIdx].key === 'micro' && window.innerWidth < 640 && !state.hudCollapsed) {
        state.hudCollapsed = true;
        syncHudCollapseUI();
      }
      const showContour = LAYERS[bestIdx].key === 'surface' && !isWorldWonderBranch(state);
      dom.btnContour.classList.toggle('hidden', !showContour);
      dom.btnContour.classList.toggle('flex', showContour);
    }

    // Sub-threshold update inside micro layer between Atom (10^-10 m) and Nucleus (10^-15 m)
    if (LAYERS[state.activeLayerIdx].key === 'micro') {
      const isNuc = state.currentExp < -12.8;
      if (isNuc !== lastMicroSubIsNucleus) {
        lastMicroSubIsNucleus = isNuc;
        updateScannerUI();
      }
    } else {
      lastMicroSubIsNucleus = null;
    }

    let builtThisFrame = false;
    const layerAlphas = new Array(LAYERS.length).fill(0);
    for (let i = 0; i < LAYERS.length; i++) {
      if (isLayerSkipped(i)) {
        if (layerInstances[i]) layerInstances[i].group.visible = false;
        continue;
      }
      const layer = LAYERS[i], deltaE = layer.exp - state.currentExp;
      const [spanNeg, spanPos] = getLayerSpans(i);
      if (deltaE < spanNeg || deltaE > spanPos) {
        if (layerInstances[i]) layerInstances[i].group.visible = false;
        continue;
      }
      if (layerDirty[i] || !layerInstances[i]) {
        if (builtThisFrame) {
          if (layerInstances[i] && layerInstances[i].group) layerInstances[i].group.visible = false;
          continue;
        }
        ensureLayerBuilt(i);
        builtThisFrame = true;
      }
      const inst = layerInstances[i];
      if (!inst) continue;

      inst.group.visible = true;
      const isMicroSubZoom = layer.key === 'micro' && deltaE > 0;
      if (isMicroSubZoom) {
        inst.group.scale.setScalar(1.0);
      } else {
        const prevI = prevActiveIdx(i);
        const rateIdx = deltaE >= 0 ? i : (prevI >= 0 ? prevI : i);
        const visualRate = getTransitionVisualRate(rateIdx);
        inst.group.scale.setScalar(Math.max(0.015, Math.min(32, Math.pow(10, deltaE * visualRate))));
      }

      let alpha = 1.0;
      if (!isMicroSubZoom) {
        if (deltaE < spanNeg * 0.32) {
          const u = Math.max(0, Math.min(1, (deltaE - spanNeg) / (spanNeg * 0.32 - spanNeg)));
          alpha = u * u * (3 - 2 * u);
        } else if (deltaE > spanPos * 0.32) {
          const u = Math.max(0, Math.min(1, (spanPos - deltaE) / (spanPos - spanPos * 0.32)));
          alpha = u * u * (3 - 2 * u);
        }
      }
      layerAlphas[i] = alpha;
      if (alpha <= 0.015) {
        inst.group.visible = false;
        continue;
      }

      inst.materials.forEach((m, mi) => {
        const base = inst.baseOpacities[mi] !== undefined ? inst.baseOpacities[mi] : 1.0;
        const effOp = base * alpha;
        if (m.uniforms && m.uniforms.uOpacity) m.uniforms.uOpacity.value = effOp;
        else if ('opacity' in m) m.opacity = effOp;
        if (m.userData && m.userData.opaqueAtRest) {
          const wantTransparent = effOp < 0.99;
          if (m.transparent !== wantTransparent) {
            m.transparent = wantTransparent;
            m.depthWrite = !wantTransparent;
          }
        }
      });
      inst.update(dt, elapsedTime, _skyCurCol);
      inst.group.position.set(0, 0, 0);
    }

    // Lock solar_system <-> planet rotation, sun direction, and opacity crossfade
    const sysI = LAYER_IDX.solar_system, plI = LAYER_IDX.planet;
    if (!layerDirty[sysI] && !layerDirty[plI] && layerInstances[sysI] && layerInstances[sysI].group.visible && layerInstances[sysI].planetObjs && layerInstances[plI] && layerInstances[plI].group.visible) {
      const selIdx = state.branch.planet || 0;
      const selP = layerInstances[sysI].planetObjs.find((p) => p.index === selIdx);
      const lPlanet = layerInstances[plI];
      if (selP) {
        if (lPlanet.planetMesh && selP.spinMesh && !isRealEarthBranch(state)) {
          lPlanet.planetMesh.rotation.y = selP.spinMesh.rotation.y;
          if (lPlanet.cloudMesh) lPlanet.cloudMesh.rotation.y = selP.spinMesh.rotation.y + 0.08;
        }
        if (lPlanet.sunDir && selP.localPos && selP.localPos.lengthSq() > 0.01) {
          lPlanet.sunDir.copy(selP.localPos).negate().normalize();
        }
        if (selP.planetMat) {
          const lPlanetA = layerAlphas[plI];
          selP.planetMat.opacity = layerAlphas[sysI] * Math.max(0, 1.0 - lPlanetA * 1.15);
        }
      }
    }

    // Dynamic bidirectional spatial-anchor zoom along active unskipped layers up to surface
    const anchorPairs = [];
    for (let p = 0; p < LAYER_IDX.surface; ) {
      if (isLayerSkipped(p)) { p++; continue; }
      const c = nextActiveIdx(p);
      if (c < 0 || c > LAYER_IDX.surface) break;
      anchorPairs.push([p, c]);
      p = c;
    }
    for (const [pIdx, cIdx] of anchorPairs) {
      if (pIdx === plI && isRealEarthBranch(state)) continue; // handled by cinematic landing below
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
    const surfI = LAYER_IDX.surface;
    if (isRealEarthBranch(state) && state.currentExp < LAYERS[plI].exp && state.currentExp > 4.2) {
      const tDive = Math.max(0, Math.min(1, (LAYERS[plI].exp - state.currentExp) / (LAYERS[plI].exp - LAYERS[surfI].exp)));
      const wDive = tDive * tDive * (3 - 2 * tDive);
      const lPlanetInst = layerInstances[plI], lSurfInst = layerInstances[surfI];
      if (lPlanetInst && lPlanetInst.group && lPlanetInst.group.visible) {
        const dropPhase = Math.max(0, (tDive - 0.38) / 0.62);
        lPlanetInst.group.position.set(0, -dropPhase * dropPhase * 22.0, 0);
      }
      if (lSurfInst && lSurfInst.group && lSurfInst.group.visible) {
        const riseT = Math.max(0, Math.min(1, (tDive - 0.42) / 0.58));
        const riseW = riseT * riseT * (3 - 2 * riseT);
        lSurfInst.group.position.set(0, -(1 - riseW) * 11.0, 0);
        lSurfInst.materials.forEach((m, mi) => {
          const base = lSurfInst.baseOpacities[mi] !== undefined ? lSurfInst.baseOpacities[mi] : 1.0;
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
      const preloadIdx = nextActiveIdx(state.activeLayerIdx);
      if (preloadIdx >= 0 && (layerDirty[preloadIdx] || !layerInstances[preloadIdx])) {
        ensureLayerBuilt(preloadIdx);
      }
    }

    updateLayerHeaderTexts();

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
      if (state.groundSkyActive) {
        state.gsTargetFov = Math.max(24, Math.min(88, state.gsTargetFov + Math.sign(e.deltaY) * 3.5));
        return;
      }
      state.autoDive = false;
      state.zodiacFocusActive = false;
      updateAutoDiveUI();
      const goingIn = e.deltaY > 0;
      const cur = state.activeLayerIdx;
      const nb = goingIn ? nextActiveIdx(cur) : prevActiveIdx(cur);
      const gap = nb >= 0 ? Math.abs(LAYERS[cur].exp - LAYERS[nb].exp) : 1.0;
      const maxStep = Math.max(0.55, Math.min(2.2, gap * 0.22));
      const deltaExp = Math.sign(e.deltaY) * Math.min(maxStep, Math.abs(e.deltaY) * 0.0055 * Math.max(1.0, gap * 0.35));
      state.targetExp = Math.max(getMinExp(), Math.min(MAX_EXP, state.targetExp - deltaExp));
    }, { passive: false });

    window.addEventListener('pointerdown', (e) => {
      if (e.target && e.target.closest && e.target.closest('.hud-panel, header, aside, #tools-popover, .fixed.inset-0, input, select, textarea')) return;
      dom.scaleBarAside?.classList.remove('mobile-scale-open');
      const isSecondFingerPinch = activePointers.size === 1;
      const onOverlayBtn = e.target && e.target.closest && e.target.closest('.poi-marker, .zodiac-tag, button, a');
      if (onOverlayBtn && !isSecondFingerPinch) return;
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
          if (state.groundSkyActive) {
            state.gsTargetFov = Math.max(24, Math.min(88, state.gsTargetFov - delta * 0.16));
          } else {
            state.autoDive = false;
            state.zodiacFocusActive = false;
            updateAutoDiveUI();
            state.targetExp = Math.max(getMinExp(), Math.min(MAX_EXP, state.targetExp - delta * 0.014));
          }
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
        state.lastPointerX = e.clientX;
        state.lastPointerY = e.clientY;
        if (state.groundSkyActive) {
          state.gsTargetAzDeg -= dx * 0.18;
          state.gsTargetAltDeg = Math.max(-4, Math.min(86, state.gsTargetAltDeg + dy * 0.16));
          return;
        }
        if (state.zodiacFocusActive && Math.hypot(dx, dy) > 2) state.zodiacFocusActive = false;
        state.targetYaw -= dx * 0.0068;
        state.targetPitch = Math.max(-1.48, Math.min(1.48, state.targetPitch + dy * 0.0062));
        return;
      }

      const nowMs = performance.now();
      const surfI = LAYER_IDX.surface;
      if (state.activeLayerIdx === surfI && layerInstances[surfI] && nowMs - lastRaycastTime > 80) {
        lastRaycastTime = nowMs;
        const lSurf = layerInstances[surfI];
        raycaster.setFromCamera(pointerNDC, camera);
        if (lSurf.isWonder && lSurf.pickTargets && lSurf.pickTargets.length > 0) {
          const hits = raycaster.intersectObjects(lSurf.pickTargets, false);
          if (hits.length > 0) { state.hoveredTerrainData = lSurf.sampleTelemetryAt(hits[0].object); updateScannerUI(); }
          else if (state.hoveredTerrainData) { state.hoveredTerrainData = null; updateScannerUI(); }
        } else if (lSurf.terrainMesh) {
          const hits = raycaster.intersectObject(lSurf.terrainMesh, false);
          if (hits.length > 0) { state.hoveredTerrainData = lSurf.sampleTelemetryAt(lSurf.group.worldToLocal(hits[0].point.clone())); updateScannerUI(); }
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
      const plI = LAYER_IDX.planet;
      if (moveDist < 6 && state.activeLayerIdx === plI && isRealEarthBranch(state) && layerInstances[plI] && layerInstances[plI].planetMesh) {
        const rect = dom.container.getBoundingClientRect();
        const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObject(layerInstances[plI].planetMesh, false);
        if (hits.length > 0) {
          const localPt = layerInstances[plI].planetMesh.worldToLocal(hits[0].point.clone()).normalize();
          const lat = Math.asin(Math.max(-1, Math.min(1, localPt.y))) * (180 / Math.PI);
          const theta = Math.atan2(localPt.z, -localPt.x);
          let lon = (theta * 180 / Math.PI) - 180;
          if (lon < -180) lon += 360;
          if (lon > 180) lon -= 360;
          const latStr = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}`;
          const lonStr = `${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;
          state.customEarthTarget = { lat, lon, label: `${latStr}, ${lonStr}` };
          if (layerInstances[plI].syncCustomPin) layerInstances[plI].syncCustomPin();
          markDirtyFromLayer(plI + 1);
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
        if (dom.toolsPopover && !dom.toolsPopover.classList.contains('hidden')) {
          dom.toolsPopover.classList.add('hidden');
          dom.btnToolsToggle?.classList.remove('active');
          return;
        }
        if (dom.photoLightbox && !dom.photoLightbox.classList.contains('hidden')) { closePhotoLightbox(); return; }
        const calM = document.getElementById('calendar-modal');
        if (calM && !calM.classList.contains('hidden')) { calM.classList.add('hidden'); calM.classList.remove('flex'); return; }
        const misM = document.getElementById('missions-modal');
        if (misM && !misM.classList.contains('hidden')) { misM.classList.add('hidden'); misM.classList.remove('flex'); return; }
        const cmpM = document.getElementById('comparator-modal');
        if (cmpM && !cmpM.classList.contains('hidden')) { cmpM.classList.add('hidden'); cmpM.classList.remove('flex'); return; }
        const logM = document.getElementById('logo-3d-modal');
        if (logM && !logM.classList.contains('hidden')) { logM.classList.add('hidden'); logM.classList.remove('flex'); return; }
        if (dom.birthdayModal && !dom.birthdayModal.classList.contains('hidden')) { closeBirthdayModal(); return; }
        if (dom.helpModal && !dom.helpModal.classList.contains('hidden')) { closeHelp(); return; }
        if (state.groundSkyActive) { document.getElementById('btn-gs-exit')?.click(); return; }
      }
      if (document.activeElement === dom.seedInput || document.activeElement === dom.bdayInput || document.activeElement === document.getElementById('gs-date-input')) return;
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.code === 'KeyR') { resetViewCamera(); return; }
        if (e.code === 'KeyT') { returnToToday(); return; }
      }
      state.keysDown[e.code] = true;
    });
    window.addEventListener('keyup', (e) => { state.keysDown[e.code] = false; });

    document.addEventListener('visibilitychange', () => {
      isPageHidden = document.hidden;
      if (!isPageHidden) resumeAnimationLoop();
    });

    dom.btnToggleHud.addEventListener('click', () => {
      state.hudCollapsed = !state.hudCollapsed;
      syncHudCollapseUI();
      if (!state.hudCollapsed && window.innerWidth < 640 && dom.wonderPhotoCard) {
        state.photoCardDismissed = true;
        dom.wonderPhotoCard.classList.add('hidden');
      }
      dom.scaleBarAside?.classList.remove('mobile-scale-open');
      audio.playPing(523.25, 0.35);
    });
    document.getElementById('btn-mobile-scale')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const opened = dom.scaleBarAside?.classList.toggle('mobile-scale-open');
      if (opened && window.innerWidth < 640 && !state.hudCollapsed) {
        state.hudCollapsed = true;
        syncHudCollapseUI();
      }
      audio.playPing(opened ? 587.33 : 440, 0.3);
    });
    if (dom.btnZoomOutMini) dom.btnZoomOutMini.addEventListener('click', () => document.getElementById('btn-zoom-out').click());
    if (dom.btnDiveNextMini) dom.btnDiveNextMini.addEventListener('click', () => document.getElementById('btn-dive-next').click());

    document.getElementById('btn-dive-next').addEventListener('click', () => {
      state.autoDive = false;
      updateAutoDiveUI();
      if (isBlackHoleBranch(state) && state.activeLayerIdx >= LAYER_IDX.planet) {
        showToast('已達事件視界極限：黑洞內不存在行星或地表');
        return;
      }
      if (state.activeLayerIdx === LAYER_IDX.micro && state.currentExp > -13.0) {
        state.targetExp = -15.0;
        audio.playPing(698.46, 0.5);
        return;
      }
      const nextLayerIdx = nextActiveIdx(state.activeLayerIdx);
      if (nextLayerIdx < 0) {
        const curK = LAYERS[state.activeLayerIdx].key;
        if (curK === 'cosmic_web' && state.branch.focusMode === 'hudf') {
          showToast('已達哈伯極深空極限視場（z = 14.18，大爆炸後 ~3 億年）；點擊「▲ 拉遠宏觀」或「CMB」可返回視界並切換至超星系團');
        } else if (curK === 'surface') {
          showToast('已達地表實景極限 (L10) — 若欲觀測 L11 太空載具或 L12 核融合，請於軌道/太陽系點選 ISS、探測器或太陽');
        } else if (curK === 'spacecraft') {
          showToast('已達太空載具 1:1 比例極限（ISS / JWST / Parker）');
        } else {
          showToast('已達微觀原子核極限（10⁻¹⁵ m）');
        }
        return;
      }
      state.targetExp = LAYERS[nextLayerIdx].exp;
      audio.playPing(659.25, 0.5);
    });
    document.getElementById('btn-zoom-out').addEventListener('click', () => {
      state.autoDive = false;
      updateAutoDiveUI();
      if (state.activeLayerIdx === LAYER_IDX.micro && state.currentExp < -12.8) {
        state.targetExp = LAYERS[LAYER_IDX.micro].exp;
        audio.playPing(440.0, 0.5);
        return;
      }
      const prevIdx = prevActiveIdx(state.activeLayerIdx);
      if (prevIdx < 0) return;
      if (prevIdx <= LAYER_IDX.cosmic_web) state.manualLockL1 = false;
      exitFocusBranchIfAbove(prevIdx);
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
        if (state.showSatellites && !(state.activeLayerIdx === LAYER_IDX.planet && isRealEarthBranch(state))) {
          state.branch = { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' };
          state.manualLockL1 = true;
          state.autoDive = false;
          updateAutoDiveUI();
          refreshScaleTickStyles();
          markDirtyFromLayer(LAYER_IDX.local_group);
          ensureLayerBuilt(LAYER_IDX.planet);
          state.targetExp = LAYERS[LAYER_IDX.planet].exp;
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
      if (layerInstances[LAYER_IDX.solar_system] && layerInstances[LAYER_IDX.solar_system].syncBirthdaySightlines) {
        layerInstances[LAYER_IDX.solar_system].syncBirthdaySightlines(true);
      }
      audio.playPing(state.showZodiac ? 659.25 : 392.0, 0.42);
      const inSolar = isSolarSystemBranch(state) && !isBlackHoleBranch(state) && (state.activeLayerIdx === LAYER_IDX.solar_system || state.activeLayerIdx === LAYER_IDX.planet);
      if (state.showZodiac && !inSolar) {
        showToast('已開啟 12 星座（僅於太陽系軌道或行星視角可見，他星系不顯示地球星座）');
      } else {
        showToast(state.showZodiac ? '已開啟太陽系黃道 12 星座連線與星名' : '已隱藏 12 星座圖層');
      }
      updateScannerUI();
    });

    const setGeminidsMode = (active, jumpToSky = true) => {
      state.meteorShowerActive = Boolean(active);
      if (dom.btnGeminids) dom.btnGeminids.classList.toggle('active', state.meteorShowerActive);
      if (state.meteorShowerActive) {
        const geminiIdx = ZODIAC_CONSTELLATIONS.findIndex((z) => z.en === 'Gemini');
        state.showZodiac = true;
        if (geminiIdx >= 0) state.selectedZodiacIdx = geminiIdx;
        dom.btnZodiac.classList.toggle('active', true);
        state.zodiacFocusActive = false;
        state.autoOrbit = false;
        dom.btnAutoOrbit.classList.remove('active');
        if (jumpToSky) {
          if (state.groundSkyActive) document.getElementById('btn-gs-exit')?.click();
          state.customEarthTarget = null;
          state.autoDive = false;
          updateAutoDiveUI();
          state.branch = { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' };
          state.manualLockL1 = true;
          markDirtyFromLayer(LAYER_IDX.local_group);
          ensureLayerBuilt(LAYER_IDX.solar_system);
          setDirectJumpExp(LAYERS[LAYER_IDX.solar_system].exp);
          state.pendingMissionPhoto = null;
          syncLayerHeaderImmediate(LAYER_IDX.solar_system);
        }
        if (skybox && skybox.geminidRadiantVec) aimCameraAtDirection(skybox.geminidRadiantVec);
        showNasaPhotoCard('geminids');
        audio.playPing(783.99, 0.55);
        showToast('🌠 2026 雙子座流星雨極大期：12/13–14 凌晨–深夜 ZHR 120–150 顆/時（眉月早落・暗空最佳）！對準雙子座輻射點與母體 (3200) 法厄同');
      } else {
        audio.playPing(392.0, 0.4);
        showToast('已關閉雙子座流星雨輻射流模擬');
      }
      updateScannerUI();
    };

    if (dom.btnGeminids) {
      dom.btnGeminids.addEventListener('click', () => setGeminidsMode(!state.meteorShowerActive, true));
    }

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
    document.getElementById('btn-bday-apply').addEventListener('click', () => activateBirthdayCosmos(dom.bdayInput.value || '2000-01-01', LAYER_IDX.solar_system));
    document.getElementById('btn-bday-go-earth').addEventListener('click', () => activateBirthdayCosmos(dom.bdayInput.value || '2000-01-01', LAYER_IDX.planet));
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
      if (state.groundSkyActive) document.getElementById('btn-gs-exit')?.click();
      state.branch = { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' };
      state.showZodiac = false;
      dom.btnZodiac?.classList.remove('active');
      markDirtyFromLayer(LAYER_IDX.local_group);
      ensureLayerBuilt(LAYER_IDX.solar_system);
      ensureLayerBuilt(LAYER_IDX.planet);
      state.targetExp = LAYERS[LAYER_IDX.planet].exp;
      state.currentExp = LAYERS[LAYER_IDX.planet].exp;
      focusEarthMoonInPlanetView();
      syncLayerHeaderImmediate(LAYER_IDX.planet);
      const lP = layerInstances[LAYER_IDX.planet];
      const moonPoi = lP && lP.pois ? lP.pois.find((p) => p.isMoon) : null;
      if (moonPoi) state.hoveredPoi = moonPoi;
      updateScannerUI();
      showNasaPhotoCard('moon');
      audio.playPing(523.25, 0.45);
      showToast(`切換至 ${state.birthdayInfo.dateStr} 地月視角（${state.birthdayInfo.moonPhaseName}）`);
    });

    dom.btnJumpBh.addEventListener('click', () => {
      if (state.groundSkyActive) document.getElementById('btn-gs-exit')?.click();
      state.autoDive = false;
      state.zodiacFocusActive = false;
      state.selectedZodiacIdx = -1;
      state.meteorShowerActive = false;
      state.customEarthTarget = null;
      state.pendingMissionPhoto = null;
      lastShownPhotoSiteId = null;
      if (dom.btnGeminids) dom.btnGeminids.classList.remove('active');
      updateAutoDiveUI();
      const curBh = getBlackHoleType(state);
      let bhMsg = '';
      if (curBh === 'sgra') { state.branch = { sc: 1, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' }; bhMsg = '已飛往室女座 M87* 黑洞 (65 億 M☉)'; }
      else if (curBh === 'm87') { state.branch = { sc: 4, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' }; bhMsg = '已飛往后髮座 NGC 4889* 極端黑洞 (210 億 M☉)'; }
      else { state.branch = { sc: 0, localGal: 0, galCore: 3, star: 0, planet: 0, site: 0, focusMode: 'surface' }; bhMsg = '已飛往銀河核心人馬座 A* 黑洞 (429.7 萬 M☉)'; }
      state.manualLockL1 = true;
      markDirtyFromLayer(LAYER_IDX.local_group);
      ensureLayerBuilt(LAYER_IDX.solar_system);
      state.targetExp = LAYERS[LAYER_IDX.solar_system].exp;
      state.currentExp = LAYERS[LAYER_IDX.solar_system].exp;
      syncLayerHeaderImmediate(LAYER_IDX.solar_system);
      syncWonderPhotoUI();
      audio.playPing(523.25, 0.65);
      showToast(bhMsg);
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
      if (state.currentExp <= 5.7) { state.targetExp = MAX_EXP; state.currentExp = MAX_EXP; }
      state.autoDive = !state.autoDive;
      updateAutoDiveUI();
      audio.playPing(state.autoDive ? 659.25 : 392.0, 0.5);
    });
    dom.btnContour.addEventListener('click', () => {
      state.contourMode = !state.contourMode;
      dom.btnContour.classList.toggle('active', state.contourMode);
      const surfIdx = LAYER_IDX.surface;
      if (layerInstances[surfIdx] && !layerInstances[surfIdx].isWonder) layerInstances[surfIdx].setContour(state.contourMode);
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
      showToast(`已套用程序噪聲種子（星場／雲系／模擬地形）：${val}`);
    });
    document.getElementById('btn-random-seed').addEventListener('click', () => {
      const tag = 'COSMOS-' + Math.floor(1000 + Math.random() * 9000) + '-TW';
      dom.seedInput.value = tag;
      state.masterSeed = tag;
      markDirtyFromLayer(0);
      ensureLayerBuilt(state.activeLayerIdx);
      updateScannerUI();
      audio.playPing(659.25, 0.55);
      showToast(`已切換隨機噪聲種子：${tag}`);
    });
    document.getElementById('btn-copy-seed').addEventListener('click', () => {
      const b = state.branch;
      const sc = getActiveSupercluster(state), solarP = getActiveSolarPlanet(state), earthSite = getActiveEarthSite(state), bh = getBlackHoleType(state);
      const curCode = LAYERS[state.activeLayerIdx]?.code || 'L0';
      const worldTag = bh
        ? bh.toUpperCase()
        : (isRealEarthBranch(state)
          ? (state.customEarthTarget ? state.customEarthTarget.label : (earthSite ? earthSite.shortName : '地球/台灣'))
          : (solarP ? solarP.shortName : (sc.exoplanet ? sc.exoplanet.name.split(' ')[0] : sc.shortName)));
      const params = new URLSearchParams({
        seed: state.masterSeed,
        sc: String(b.sc),
        lg: String(b.localGal),
        gc: String(b.galCore),
        st: String(b.star),
        pl: String(b.planet),
        si: String(b.site),
        exp: state.targetExp.toFixed(2),
        fm: b.focusMode || 'surface'
      });
      const newHash = `#${params.toString()}`;
      try { window.history.replaceState(null, '', newHash); } catch {}
      const shareStr = `${state.masterSeed} • ${curCode}@${worldTag} ${window.location.href}`;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(window.location.href).catch(() => {});
      else {
        const ta = document.createElement('textarea');
        ta.value = window.location.href;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch {}
        document.body.removeChild(ta);
      }
      showToast(`已複製分享連結：${curCode} • ${worldTag}`);
    });

    if (dom.btnToolsToggle && dom.toolsPopover) {
      dom.btnToolsToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = dom.toolsPopover.classList.contains('hidden');
        dom.toolsPopover.classList.toggle('hidden', !willOpen);
        dom.btnToolsToggle.classList.toggle('active', willOpen);
      });
      document.getElementById('btn-close-tools')?.addEventListener('click', () => {
        dom.toolsPopover.classList.add('hidden');
        dom.btnToolsToggle.classList.remove('active');
      });
      document.addEventListener('click', (e) => {
        if (dom.toolsPopover.classList.contains('hidden')) return;
        if (!dom.toolsPopover.contains(e.target) && e.target !== dom.btnToolsToggle && !dom.btnToolsToggle.contains(e.target)) {
          dom.toolsPopover.classList.add('hidden');
          dom.btnToolsToggle.classList.remove('active');
        }
      });
    }
    if (dom.btnResetView) dom.btnResetView.addEventListener('click', resetViewCamera);
    if (dom.btnResetToday) dom.btnResetToday.addEventListener('click', returnToToday);
    if (dom.btnResetTodayTop) dom.btnResetTodayTop.addEventListener('click', returnToToday);

    const onboardingEl = document.getElementById('onboarding-banner');
    const dismissBtn = document.getElementById('btn-dismiss-onboarding');
    try {
      if (onboardingEl && window.localStorage && localStorage.getItem('dsm_onboarded') === '1') {
        onboardingEl.classList.add('hidden');
        onboardingEl.style.display = 'none';
      }
    } catch {}
    if (dismissBtn && onboardingEl) {
      dismissBtn.addEventListener('click', () => {
        onboardingEl.classList.add('hidden');
        onboardingEl.style.display = 'none';
        try { localStorage.setItem('dsm_onboarded', '1'); } catch {}
      });
    }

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

    const logoModal = document.getElementById('logo-3d-modal');
    const logoCanvas = document.getElementById('logo-3d-canvas');
    const btnLogoAuto = document.getElementById('btn-logo-autospin');
    const btnLogoWire = document.getElementById('btn-logo-wireframe');
    let logoViewer = null, logoAutoSpin = true, logoWireframe = false;
    const openLogoModal = async () => {
      if (!logoModal || !logoCanvas || typeof THREE === 'undefined') return;
      logoModal.classList.remove('hidden');
      logoModal.classList.add('flex');
      if (!logoViewer) {
        try {
          const { createThreeLogoViewer } = await import('./logo3d.js');
          if (logoModal.classList.contains('hidden')) return;
          logoViewer = createThreeLogoViewer(THREE, logoCanvas);
        } catch {
          showToast('3D Logo 模組載入失敗，請重試');
          return;
        }
      }
      logoViewer.setAutoSpin?.(logoAutoSpin);
      logoViewer.setWireframe?.(logoWireframe);
      logoViewer.resize();
      audio.playPing(659.25, 0.45);
    };
    const closeLogoModal = () => {
      if (!logoModal) return;
      logoModal.classList.add('hidden');
      logoModal.classList.remove('flex');
      if (logoViewer) {
        logoViewer.dispose();
        logoViewer = null;
      }
    };
    document.getElementById('btn-logo-3d')?.addEventListener('click', openLogoModal);
    document.getElementById('btn-close-logo-3d')?.addEventListener('click', closeLogoModal);
    logoModal?.addEventListener('click', (e) => { if (e.target === logoModal) closeLogoModal(); });
    btnLogoAuto?.addEventListener('click', () => {
      logoAutoSpin = !logoAutoSpin;
      btnLogoAuto.classList.toggle('active', logoAutoSpin);
      logoViewer?.setAutoSpin(logoAutoSpin);
    });
    btnLogoWire?.addEventListener('click', () => {
      logoWireframe = !logoWireframe;
      btnLogoWire.classList.toggle('active', logoWireframe);
      logoViewer?.setWireframe(logoWireframe);
    });
    document.getElementById('btn-logo-reset')?.addEventListener('click', () => logoViewer?.resetView());
    document.getElementById('btn-logo-download-glb')?.addEventListener('click', () => {
      if (!logoViewer) return;
      const bytes = logoViewer.exportGLBBytes();
      const blob = new Blob([bytes], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'deep_space_logo.glb';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('已匯出深空微觀 3D Logo (.glb)');
    });

    document.querySelectorAll('#micro-orbital-pills [data-orb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.microOrbitalMode = btn.dataset.orb || '1s';
        document.querySelectorAll('#micro-orbital-pills [data-orb]').forEach((b) => b.classList.toggle('active', b === btn));
        const mInst = layerInstances[LAYER_IDX.micro];
        if (mInst && mInst.setOrbitalMode) mInst.setOrbitalMode(state.microOrbitalMode);
        if (state.currentExp < -12.8) state.targetExp = LAYERS[LAYER_IDX.micro].exp;
        audio.playPing(587.33, 0.4);
        showToast(`已切換氫原子波函數：${btn.textContent}`);
      });
    });
    document.querySelectorAll('#micro-fusion-pills [data-fstep]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.microFusionStep = Number(btn.dataset.fstep || 0);
        document.querySelectorAll('#micro-fusion-pills [data-fstep]').forEach((b) => b.classList.toggle('active', b === btn));
        if (state.currentExp > -13.0) state.targetExp = -15.0;
        audio.playPing(698.46, 0.45);
        showToast(`核融合階段：${btn.textContent}`);
      });
    });

    const gsSiteSel = document.getElementById('gs-site-select');
    const gsDateInp = document.getElementById('gs-date-input');
    const gsHourSlider = document.getElementById('gs-hour-slider');
    const gsPlayBtn = document.getElementById('btn-gs-play');
    const gsCloudsBtn = document.getElementById('btn-gs-clouds');
    const gsGridBtn = document.getElementById('btn-gs-grid');
    const gsMeteorBtn = document.getElementById('btn-gs-meteors');

    const syncGroundSiteOptions = () => {
      if (!gsSiteSel) return;
      const prev = gsSiteSel.value;
      gsSiteSel.innerHTML = '';
      if (state.customEarthTarget) {
        gsSiteSel.add(new Option(`📍 自訂全球座標 (${state.customEarthTarget.label})`, 'custom'));
      }
      GROUND_OBSERVATION_SITES.forEach((s) => gsSiteSel.add(new Option(s.name, s.id)));
      if (state.customEarthTarget && state.gsSiteId === 'custom') gsSiteSel.value = 'custom';
      else if (prev && [...gsSiteSel.options].some((o) => o.value === prev)) gsSiteSel.value = prev;
      else gsSiteSel.value = state.gsSiteId || 'hehuan';
    };
    syncGroundSiteOptions();

    const exitGroundSkyMode = (silent = false) => {
      if (!state.groundSkyActive) return;
      state.groundSkyActive = false;
      state.gsPlaying = false;
      document.body.classList.remove('ground-active');
      gsPlayBtn?.classList.remove('active');
      if (gsPlayBtn) gsPlayBtn.textContent = '▶ 推演';
      if (groundSky) groundSky.group.visible = false;
      if (skybox) skybox.group.visible = true;
      dom.btnGroundSky?.classList.remove('active');
      dom.groundBar?.classList.add('hidden');
      dom.groundLabels?.classList.add('hidden');
      if (dom.poiLayer) dom.poiLayer.style.display = '';
      if (camera && Math.abs(camera.fov - 46) > 0.1) {
        camera.fov = 46;
        camera.updateProjectionMatrix();
      }
      prevBadgeText = '';
      prevTitleText = '';
      prevOrbitDegText = '';
      prevScaleReadable = '';
      prevScaleExp = '';
      updateTopBadge();
      updateOrbitalClockUI();
      updateScannerUI();
      if (!silent) {
        syncWonderPhotoUI();
        audio.playPing(440, 0.4);
        showToast('已返回太空 3D 宇宙視角');
      }
    };

    const enterGroundSkyMode = (opts = {}) => {
      if (!groundSky && scene) {
        groundSky = buildGroundSkyObservatory();
        scene.add(groundSky.group);
      }
      state.autoDive = false;
      state.autoOrbit = false;
      state.zodiacFocusActive = false;
      updateAutoDiveUI();
      dom.btnAutoOrbit?.classList.remove('active');

      if (opts.dateStr) state.gsDateStr = opts.dateStr;
      else if (!state.gsDateStr) state.gsDateStr = j2000DaysToDateStr(state.epochJ2000Days);

      if (typeof opts.hourCst === 'number') state.gsHour = opts.hourCst;
      if (typeof opts.showMeteors === 'boolean') state.gsShowMeteors = opts.showMeteors;
      if (state.customEarthTarget && !opts.siteId) state.gsSiteId = 'custom';
      else if (opts.siteId) state.gsSiteId = opts.siteId;

      if (opts.aimDir === 'north') { state.gsTargetAzDeg = 0; state.gsTargetAltDeg = 16; }
      else if (opts.aimDir === 'south') { state.gsTargetAzDeg = 180; state.gsTargetAltDeg = 18; }
      else if (opts.aimDir === 'west') { state.gsTargetAzDeg = 265; state.gsTargetAltDeg = 14; }
      else if (opts.aimDir === 'east') { state.gsTargetAzDeg = 90; state.gsTargetAltDeg = 16; }
      else if (opts.aimDir === 'zenith') { state.gsTargetAzDeg = 45; state.gsTargetAltDeg = 76; }
      else if (opts.aimDir === 'gemini') { state.gsTargetAzDeg = 52; state.gsTargetAltDeg = 18; }

      state.gsAzDeg = state.gsTargetAzDeg;
      state.gsAltDeg = state.gsTargetAltDeg;
      state.gsTargetFov = 70;
      state.gsFov = 70;
      state.groundSkyActive = true;
      document.body.classList.add('ground-active');

      syncGroundSiteOptions();
      if (gsSiteSel) gsSiteSel.value = state.gsSiteId;
      if (gsDateInp) gsDateInp.value = state.gsDateStr;
      if (gsHourSlider) gsHourSlider.value = String(state.gsHour);
      gsMeteorBtn?.classList.toggle('active', state.gsShowMeteors);
      gsCloudsBtn?.classList.toggle('active', state.gsShowClouds);
      gsGridBtn?.classList.toggle('active', state.gsShowGrid);
      dom.btnGroundSky?.classList.add('active');
      dom.groundBar?.classList.remove('hidden');
      dom.groundLabels?.classList.remove('hidden');
      dom.wonderPhotoCard?.classList.add('hidden');
      prevBadgeText = '';
      prevTitleText = '';
      prevOrbitDegText = '';
      prevScaleReadable = '';
      prevScaleExp = '';
      if (dom.layerBadge) dom.layerBadge.textContent = 'GROUND SKY • HORIZON';
      if (dom.scaleReadable) dom.scaleReadable.textContent = '地表 • 大氣視角';
      if (dom.scaleExponent) dom.scaleExponent.textContent = `FOV ${Math.round(state.gsFov)}° • 1 atm`;
      if (dom.orbitalClockLabel) dom.orbitalClockLabel.textContent = '當地恆星時 (LST)';
      if (dom.nasaBadge) dom.nasaBadge.textContent = 'EARTH ATMOSPHERE';
      updateScannerUI();

      audio.playPing(659.25, 0.55);
      showToast('🌃 已切換至地球地面大氣觀星現場：可拖曳 360° 環視、切換台北光害 / 合歡山暗空、或推演夜間時序');
    };

    dom.btnGroundSky?.addEventListener('click', () => {
      if (state.groundSkyActive) exitGroundSkyMode(false);
      else enterGroundSkyMode({ dateStr: j2000DaysToDateStr(state.epochJ2000Days + state.simSolarDays), aimDir: 'gemini' });
    });
    document.getElementById('btn-gs-exit')?.addEventListener('click', () => exitGroundSkyMode(false));
    gsSiteSel?.addEventListener('change', () => { state.gsSiteId = gsSiteSel.value || 'hehuan'; updateScannerUI(); });
    gsDateInp?.addEventListener('change', () => { if (gsDateInp.value) state.gsDateStr = gsDateInp.value; });
    gsHourSlider?.addEventListener('input', () => {
      state.gsHour = Number(gsHourSlider.value);
      state.gsPlaying = false;
      gsPlayBtn?.classList.remove('active');
      if (gsPlayBtn) gsPlayBtn.textContent = '▶ 推演';
    });
    gsPlayBtn?.addEventListener('click', () => {
      state.gsPlaying = !state.gsPlaying;
      gsPlayBtn.classList.toggle('active', state.gsPlaying);
      gsPlayBtn.textContent = state.gsPlaying ? '⏸ 暫停' : '▶ 推演';
    });
    gsCloudsBtn?.addEventListener('click', () => {
      state.gsShowClouds = !state.gsShowClouds;
      gsCloudsBtn.classList.toggle('active', state.gsShowClouds);
    });
    gsGridBtn?.addEventListener('click', () => {
      state.gsShowGrid = !state.gsShowGrid;
      gsGridBtn.classList.toggle('active', state.gsShowGrid);
    });
    gsMeteorBtn?.addEventListener('click', () => {
      state.gsShowMeteors = !state.gsShowMeteors;
      gsMeteorBtn.classList.toggle('active', state.gsShowMeteors);
    });
    document.querySelectorAll('#ground-controls-bar [data-gsdir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = btn.dataset.gsdir;
        if (d === 'gemini') { state.gsTargetAzDeg = 52; state.gsTargetAltDeg = 18; }
        else if (d === 'north') { state.gsTargetAzDeg = 0; state.gsTargetAltDeg = 16; }
        else if (d === 'south') { state.gsTargetAzDeg = 180; state.gsTargetAltDeg = 18; }
        else if (d === 'west') { state.gsTargetAzDeg = 265; state.gsTargetAltDeg = 14; }
        else if (d === 'zenith') { state.gsTargetAltDeg = 76; }
      });
    });

    const jumpToPresetTarget = (cfg) => {
      if (!cfg) return;
      if (state.groundSkyActive) exitGroundSkyMode(true);
      state.customEarthTarget = null;
      state.autoDive = false;
      state.zodiacFocusActive = false;
      state.meteorShowerActive = false;
      lastShownPhotoSiteId = null;
      if (dom.btnGeminids) dom.btnGeminids.classList.remove('active');
      updateAutoDiveUI();
      state.branch = { ...cfg.branch };
      state.manualLockL1 = true;
      const dirtyStart = LAYER_IDX[cfg.dirtyFrom || 'cosmic_web'];
      const targetIdx = LAYER_IDX[cfg.layerKey || 'surface'];
      markDirtyFromLayer(dirtyStart);
      ensureLayerBuilt(targetIdx);
      const destExp = cfg.targetExp !== undefined ? cfg.targetExp : LAYERS[targetIdx].exp;
      setDirectJumpExp(destExp);
      syncLayerHeaderImmediate(targetIdx);
      audio.playPing(659.25, 0.6);
      if (cfg.enableMeteorShower) {
        state.pendingMissionPhoto = null;
        setGeminidsMode(true, false);
        return;
      }
      if (cfg.photoKey) {
        state.pendingMissionPhoto = null;
        showNasaPhotoCard(cfg.photoKey);
      } else {
        state.pendingMissionPhoto = null;
        syncWonderPhotoUI();
      }
    };

    const cmpModal = document.getElementById('comparator-modal');
    const cmpSelA = document.getElementById('cmp-select-a');
    const cmpSelB = document.getElementById('cmp-select-b');
    const cmpCanvas = document.getElementById('cmp-canvas');
    const cmpSummary = document.getElementById('cmp-summary');
    const syncComparatorView = () => {
      if (!cmpSelA || !cmpSelB || !cmpCanvas) return;
      const a = COMPARABLE_ENTITIES.find((e) => e.id === cmpSelA.value) || COMPARABLE_ENTITIES[11];
      const b = COMPARABLE_ENTITIES.find((e) => e.id === cmpSelB.value) || COMPARABLE_ENTITIES[9];
      renderComparatorCanvas(cmpCanvas, a, b);
      const ratio = a.meters / b.meters;
      if (cmpSummary) {
        cmpSummary.innerHTML = ratio >= 1
          ? `<strong class="text-sky-300">${a.name}</strong> 的尺度約為 <strong class="text-amber-300">${b.name}</strong> 的 <strong class="text-white font-mono-tech">${formatRatioReadable(ratio)}</strong>（即需約 ${formatRatioReadable(ratio)} 個目標 B 並排）。<div class="text-slate-400 mt-1">${a.note} ｜ ${b.note}</div>`
          : `<strong class="text-amber-300">${b.name}</strong> 的尺度約為 <strong class="text-sky-300">${a.name}</strong> 的 <strong class="text-white font-mono-tech">${formatRatioReadable(1 / ratio)}</strong>（即需約 ${formatRatioReadable(1 / ratio)} 個目標 A 並排）。<div class="text-slate-400 mt-1">${a.note} ｜ ${b.note}</div>`;
      }
    };
    if (cmpSelA && cmpSelB) {
      COMPARABLE_ENTITIES.forEach((ent) => {
        cmpSelA.add(new Option(ent.name, ent.id));
        cmpSelB.add(new Option(ent.name, ent.id));
      });
      cmpSelA.value = 'taiwan';
      cmpSelB.value = 'olympus';
      cmpSelA.addEventListener('change', syncComparatorView);
      cmpSelB.addEventListener('change', syncComparatorView);
    }
    const closeCmp = () => { cmpModal?.classList.add('hidden'); cmpModal?.classList.remove('flex'); };
    document.getElementById('btn-comparator')?.addEventListener('click', () => {
      cmpModal?.classList.remove('hidden');
      cmpModal?.classList.add('flex');
      syncComparatorView();
      audio.playPing(587.33, 0.45);
    });
    document.getElementById('btn-close-cmp')?.addEventListener('click', closeCmp);
    cmpModal?.addEventListener('click', (e) => { if (e.target === cmpModal) closeCmp(); });
    document.getElementById('btn-cmp-go-a')?.addEventListener('click', () => {
      const a = COMPARABLE_ENTITIES.find((e) => e.id === cmpSelA?.value);
      closeCmp();
      jumpToPresetTarget(a);
      if (a) showToast(`已飛往對比目標 A：${a.name}`);
    });
    document.getElementById('btn-cmp-go-b')?.addEventListener('click', () => {
      const b = COMPARABLE_ENTITIES.find((e) => e.id === cmpSelB?.value);
      closeCmp();
      jumpToPresetTarget(b);
      if (b) showToast(`已飛往對比目標 B：${b.name}`);
    });

    const misModal = document.getElementById('missions-modal');
    const misList = document.getElementById('missions-list');
    const closeMissions = () => { misModal?.classList.add('hidden'); misModal?.classList.remove('flex'); };
    if (misList) {
      misList.innerHTML = '';
      GUIDED_MISSIONS.forEach((m) => {
        const card = document.createElement('button');
        card.className = 'mission-card';
        card.innerHTML = `<div class="font-mono-tech text-[10px] text-emerald-300">${m.badge}</div><div class="text-xs font-semibold text-white mt-0.5">${m.title}</div><div class="text-[11px] text-slate-300 mt-1 leading-snug">${m.desc}</div>`;
        card.addEventListener('click', () => {
          closeMissions();
          jumpToPresetTarget(m);
          showToast(`🧭 已啟動導覽：${m.title}`);
        });
        misList.appendChild(card);
      });
    }
    document.getElementById('btn-missions')?.addEventListener('click', () => {
      misModal?.classList.remove('hidden');
      misModal?.classList.add('flex');
      audio.playPing(659.25, 0.45);
    });
    document.getElementById('btn-close-missions')?.addEventListener('click', closeMissions);
    misModal?.addEventListener('click', (e) => { if (e.target === misModal) closeMissions(); });

    const calModal = document.getElementById('calendar-modal');
    const calBtn = document.getElementById('btn-calendar');
    const calBtnBadge = document.getElementById('cal-btn-badge');
    const calTickerEl = document.getElementById('astro-cal-ticker');
    const calTickerBadge = document.getElementById('cal-ticker-badge');
    const calTickerText = document.getElementById('cal-ticker-text');
    const calTickerGo = document.getElementById('btn-cal-ticker-go');
    const calTodaySummary = document.getElementById('cal-today-summary');
    const calSpotlight = document.getElementById('cal-spotlight');
    const calEventsList = document.getElementById('cal-events-list');
    const calSyncStatus = document.getElementById('cal-sync-status');
    const calYearSelect = document.getElementById('cal-year-select');

    let calCategory = 'all';
    let calYearVal = 'rolling';
    let calModel = null;
    let calTickerIdx = 0;
    let calTickerHovered = false;

    const closeCalendarModal = () => {
      calModal?.classList.add('hidden');
      calModal?.classList.remove('flex');
    };

    const syncCalendarDateToCosmos = (dateStr, showMsg = true) => {
      if (!dateStr) return;
      state.epochJ2000Days = dateStrToJ2000Days(dateStr);
      state.simSolarDays = 0;
      markDirtyFromLayer(LAYER_IDX.solar_system);
      if (state.activeLayerIdx === LAYER_IDX.solar_system || state.activeLayerIdx === LAYER_IDX.planet) {
        ensureLayerBuilt(state.activeLayerIdx);
      }
      updateTopBadge();
      updateScannerUI();
      if (showMsg) showToast(`📅 已同步太陽系與月球曆書至 ${dateStr}`);
    };

    const launchCalendarEvent = (ev) => {
      if (!ev || !ev.action) return;
      const act = ev.action;
      closeCalendarModal();
      if (act.dateStr) {
        state.epochJ2000Days = dateStrToJ2000Days(act.dateStr);
        state.simSolarDays = 0;
      }
      if (act.enableMeteorShower) {
        setGeminidsMode(true, true);
        return;
      }
      jumpToPresetTarget({
        branch: act.branch || { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' },
        layerKey: act.layerKey || 'solar_system',
        dirtyFrom: 'local_group',
        photoKey: act.photoKey
      });
      showToast(`${ev.icon || '📅'} 已前往「${ev.title}」(${act.dateStr || ev.dateStr})`);
    };

    const renderCalendarTicker = () => {
      if (!calModel) return;
      const list = (calModel.spotlightEvents && calModel.spotlightEvents.length > 0)
        ? calModel.spotlightEvents
        : (calModel.primaryHeadline ? [calModel.primaryHeadline] : []);
      const cur = list[calTickerIdx % Math.max(1, list.length)];
      if (!cur) return;

      if (calTickerBadge) {
        calTickerBadge.textContent = cur.isActiveToday ? '🔥 今日進行中' : `⏳ ${cur.countdownText}`;
        calTickerBadge.className = cur.isActiveToday
          ? 'font-mono-tech text-[9px] px-1 py-0.5 rounded bg-emerald-500/25 text-emerald-300 border border-emerald-400/50 shrink-0'
          : 'font-mono-tech text-[9px] px-1 py-0.5 rounded bg-sky-500/20 text-sky-200 border border-sky-400/40 shrink-0';
      }
      if (calTickerText) {
        calTickerText.textContent = `${cur.icon || ''} ${cur.title} (${cur.dateStr.slice(5)})`;
      }
      if (calTickerGo) {
        calTickerGo.onclick = (e) => {
          e.stopPropagation();
          launchCalendarEvent(cur);
        };
      }
      const head = calModel.primaryHeadline || cur;
      if (calBtnBadge && head) {
        calBtnBadge.classList.remove('hidden');
        calBtnBadge.textContent = head.isActiveToday
          ? '今日'
          : (head.daysUntil > 0 && head.daysUntil <= 99 ? `D-${head.daysUntil}` : head.dateStr.slice(5));
      }
    };

    const renderCalendarModalContent = () => {
      if (!calModel || !calEventsList) return;
      const snap = calModel.todaySnapshot;
      if (calSyncStatus) {
        calSyncStatus.textContent = `最後自動同步：${calModel.taiwanNowStr}（依台灣時間每分鐘自動更新）`;
      }
      if (calTodaySummary && snap) {
        calTodaySummary.innerHTML = `
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono-tech text-sky-300 font-semibold">今日 ${calModel.todayDateStr}</span>
            <span class="text-slate-300">${snap.moonPhaseName}（亮面 ${snap.illumPct}%）</span>
          </div>
          <div class="flex flex-wrap items-center gap-2 text-[10.5px]">
            <span class="text-amber-300">☀ 太陽：${snap.iauSunConst.split(' ')[0]}</span>
            <span class="text-emerald-300">★ 子夜中天：${snap.midnightZodiac.symbol} ${snap.midnightZodiac.zh}</span>
          </div>`;
      }

      if (calSpotlight) {
        const hl = calModel.primaryHeadline;
        if (hl) {
          calSpotlight.classList.remove('hidden');
          calSpotlight.innerHTML = `
            <div class="cal-event-card ${hl.isActiveToday ? 'is-active' : ''}">
              <div class="flex flex-wrap items-center justify-between gap-1.5">
                <div class="flex flex-wrap items-center gap-1.5 min-w-0">
                  <span class="text-sm shrink-0">${hl.icon || '🌠'}</span>
                  <span class="font-mono-tech text-[10.5px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-400/40 whitespace-nowrap shrink-0">${hl.isActiveToday ? '🔥 今日正在發生' : `焦點預報 • ${hl.countdownText}`}</span>
                  <span class="font-mono-tech text-[10.5px] text-sky-300 whitespace-nowrap">${hl.dateStr} · ${hl.timeCst}</span>
                </div>
                <button id="btn-cal-hl-go" class="hud-btn active px-2 py-0.5 rounded text-[10.5px] text-emerald-200 border-emerald-400/60 shrink-0">${hl.action?.label || '前往 3D'}</button>
              </div>
              <div class="text-xs font-semibold text-white mt-1">${hl.title}</div>
              <div class="text-[11px] text-slate-300 mt-0.5 leading-snug">${hl.summary}</div>
            </div>`;
          document.getElementById('btn-cal-hl-go')?.addEventListener('click', () => launchCalendarEvent(hl));
        } else {
          calSpotlight.classList.add('hidden');
        }
      }

      const filtered = calModel.events.filter((ev) => {
        if (calCategory === 'all') return true;
        if (calCategory === 'upcoming30') return ev.isActiveToday || (ev.daysUntil >= 0 && ev.daysUntil <= 30);
        return ev.category === calCategory;
      });

      calEventsList.innerHTML = '';
      if (filtered.length === 0) {
        calEventsList.innerHTML = `<div class="text-center text-xs text-slate-400 py-6">此篩選條件下無事件，請切換「全部天象」或更換年份。</div>`;
        return;
      }

      filtered.forEach((ev) => {
        const card = document.createElement('div');
        card.className = `cal-event-card ${ev.isActiveToday ? 'is-active' : (ev.status === 'past' ? 'is-past' : '')}`;
        const badgeCls = ev.isActiveToday
          ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50'
          : (ev.status === 'past' ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-sky-500/15 text-sky-200 border-sky-400/35');
        const dateLabel = (ev.endDateStr && ev.endDateStr !== ev.dateStr)
          ? `${ev.dateStr} – ${ev.endDateStr.slice(5)}`
          : ev.dateStr;

        const canGroundView = ev.category === 'meteor' || ev.category === 'lunar' || ev.category === 'eclipse' || ev.category === 'planet';
        card.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-1.5">
            <div class="flex flex-wrap items-center gap-1.5 min-w-0">
              <span class="shrink-0">${ev.icon || '✨'}</span>
              <span class="font-mono-tech text-[10.5px] text-amber-300 font-semibold whitespace-nowrap">${dateLabel}</span>
              <span class="font-mono-tech text-[10px] px-1.5 py-0.5 rounded border whitespace-nowrap shrink-0 ${badgeCls}">${ev.countdownText}</span>
              <span class="text-[10.5px] px-1.5 py-0.5 rounded bg-slate-900/90 text-slate-300 border border-slate-700 whitespace-nowrap shrink-0">${ev.categoryLabel}</span>
            </div>
            <span class="font-mono-tech text-[10.5px] text-slate-400 whitespace-nowrap">${ev.timeCst}</span>
          </div>
          <div class="text-xs font-semibold text-white mt-1">${ev.title}</div>
          <p class="text-[11px] text-slate-300 mt-0.5 leading-snug">${ev.summary}</p>
          <div class="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
            <span class="text-[10px] text-sky-300/90 truncate flex-1 min-w-[160px]" title="${ev.viewingTip}">💡 ${ev.viewingTip}</span>
            <div class="flex flex-wrap items-center gap-1 shrink-0">
              ${canGroundView ? '<button class="btn-cal-ground hud-btn px-2 py-0.5 rounded text-[10px] text-amber-200 border-amber-400/45">🌃 地面仰望</button>' : ''}
              <button class="btn-cal-date hud-btn px-2 py-0.5 rounded text-[10px] text-slate-200">🗓 套用當日星曆</button>
              <button class="btn-cal-go hud-btn px-2 py-0.5 rounded text-[10px] text-emerald-200 border-emerald-400/45">${ev.action?.label || '🔭 前往 3D'}</button>
            </div>
          </div>`;

        card.querySelector('.btn-cal-ground')?.addEventListener('click', () => {
          closeCalendarModal();
          const isWest = ev.title.includes('東大距');
          const isDawn = ev.title.includes('西大距');
          enterGroundSkyMode({
            dateStr: ev.peakDateStr || ev.dateStr,
            hourCst: isDawn ? 29.25 : (isWest ? 18.25 : (ev.category === 'meteor' ? 23.0 : 21.5)),
            showMeteors: ev.category === 'meteor',
            aimDir: isWest ? 'west' : (isDawn ? 'east' : (ev.id.includes('geminids') ? 'gemini' : 'east'))
          });
        });
        card.querySelector('.btn-cal-date')?.addEventListener('click', () => {
          closeCalendarModal();
          syncCalendarDateToCosmos(ev.action?.dateStr || ev.dateStr, true);
        });
        card.querySelector('.btn-cal-go')?.addEventListener('click', () => launchCalendarEvent(ev));
        calEventsList.appendChild(card);
      });
    };

    let calModelCacheKey = '';
    const refreshAstronomicalCalendar = (forceRebuild = false) => {
      const now = new Date();
      const cacheKey = `${calYearVal}_${Math.floor(now.getTime() / 60000)}`;
      if (forceRebuild || !calModel || cacheKey !== calModelCacheKey) {
        const yOpt = calYearVal === 'rolling' ? undefined : Number(calYearVal);
        calModel = buildAstronomicalCalendar({ now, year: yOpt });
        calModelCacheKey = cacheKey;
      }
      renderCalendarTicker();
      if (calModal && !calModal.classList.contains('hidden')) {
        renderCalendarModalContent();
      }
    };

    const openCalendarModal = () => {
      refreshAstronomicalCalendar(true);
      renderCalendarModalContent();
      calModal?.classList.remove('hidden');
      calModal?.classList.add('flex');
      audio.playPing(659.25, 0.45);
    };

    calBtn?.addEventListener('click', openCalendarModal);
    document.getElementById('btn-cal-ticker-open')?.addEventListener('click', openCalendarModal);
    document.getElementById('btn-close-calendar')?.addEventListener('click', closeCalendarModal);
    calModal?.addEventListener('click', (e) => { if (e.target === calModal) closeCalendarModal(); });
    calTickerEl?.addEventListener('mouseenter', () => { calTickerHovered = true; });
    calTickerEl?.addEventListener('mouseleave', () => { calTickerHovered = false; });

    calYearSelect?.addEventListener('change', () => {
      calYearVal = calYearSelect.value || 'rolling';
      refreshAstronomicalCalendar(true);
      renderCalendarModalContent();
    });

    document.querySelectorAll('#cal-filter-pills [data-calcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        calCategory = btn.dataset.calcat || 'all';
        document.querySelectorAll('#cal-filter-pills [data-calcat]').forEach((b) => b.classList.toggle('active', b === btn));
        renderCalendarModalContent();
      });
    });

    document.getElementById('btn-cal-export-ics')?.addEventListener('click', () => {
      if (!calModel || !calModel.events.length) return;
      const icsText = exportCalendarToICS(calModel.events);
      const blob = new Blob([icsText], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `deep_space_astro_calendar_${calYearVal === 'rolling' ? calModel.todayDateStr.slice(0, 4) : calYearVal}.ics`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        if (a.parentNode) a.parentNode.removeChild(a);
        URL.revokeObjectURL(url);
      }, 15000);
      audio.playPing(783.99, 0.45);
      showToast('📅 已匯出天文行事曆 (.ics)，可匯入 Google / Apple 日曆');
    });

    refreshAstronomicalCalendar(true);
    setInterval(() => {
      if (!calTickerHovered) calTickerIdx++;
      refreshAstronomicalCalendar(false);
    }, 6000);


    document.getElementById('btn-postcard')?.addEventListener('click', () => {
      const uri = exportCosmicPostcard({
        renderer, scene, camera,
        badge: dom.layerBadge?.textContent,
        title: dom.layerTitle?.textContent,
        readable: dom.scaleReadable?.textContent,
        expText: dom.scaleExponent?.textContent,
        seed: state.masterSeed,
        dateStr: j2000DaysToDateStr(state.epochJ2000Days + state.simSolarDays)
      });
      if (!uri) return;
      let href = uri;
      let objectUrl = null;
      try {
        const [hdr, b64] = uri.split(',');
        const mime = (hdr.match(/:(.*?);/) || [])[1] || 'image/png';
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        objectUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
        href = objectUrl;
      } catch {
        // Fallback to raw data URI if Blob conversion is unavailable
      }
      const a = document.createElement('a');
      a.href = href;
      a.download = `deep_space_postcard_${LAYERS[state.activeLayerIdx].code.toLowerCase()}.png`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        if (a.parentNode) a.parentNode.removeChild(a);
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      }, 15000);
      audio.playPing(783.99, 0.5);
      showToast('📷 已匯出 1600×900 深空微觀紀念明信片 (.png)');
    });

    let autoCollapsedByResize = false;
    window.addEventListener('resize', () => {
      if (window.innerWidth < 640 && !state.hudCollapsed && dom.wonderPhotoCard && !dom.wonderPhotoCard.classList.contains('hidden')) {
        state.hudCollapsed = true;
        autoCollapsedByResize = true;
        syncHudCollapseUI();
      } else if (window.innerWidth >= 640 && state.hudCollapsed && autoCollapsedByResize) {
        state.hudCollapsed = false;
        autoCollapsedByResize = false;
        syncHudCollapseUI();
      }
      if (!renderer || !camera) return;
      if (typeof invalidateHudObstacleCache === 'function') invalidateHudObstacleCache();
      const w = Math.max(1, dom.container.clientWidth || window.innerWidth), h = Math.max(1, dom.container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
  }

  let bootDismissed = false;
  function dismissBootSplash() {
    if (bootDismissed) return;
    bootDismissed = true;
    const sp = document.getElementById('boot-splash');
    if (sp) sp.classList.add('done');
  }

  function showFallback(msg) {
    dismissBootSplash();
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
        const fps = Math.round(frameCount / fpsTimer);
        dom.fpsBadge.textContent = `${fps} FPS`;
        if (renderer) {
          const mobileNow = isMobileTier || window.innerWidth < 768;
          const maxCap = Math.min(window.devicePixelRatio || 1, mobileNow ? 1.15 : 1.35);
          const minCap = mobileNow ? 0.75 : 0.85;
          if (fps < 34) {
            lowFpsStreak++;
            highFpsStreak = 0;
            if (lowFpsStreak >= 2 && curPixelRatioCap > minCap + 0.03) {
              curPixelRatioCap = Math.max(minCap, Number((curPixelRatioCap - 0.15).toFixed(2)));
              renderer.setPixelRatio(curPixelRatioCap);
              lowFpsStreak = 0;
            }
          } else if (fps >= 54) {
            highFpsStreak++;
            lowFpsStreak = 0;
            if (highFpsStreak >= 4 && curPixelRatioCap < maxCap - 0.02) {
              curPixelRatioCap = Math.min(maxCap, Number((curPixelRatioCap + 0.1).toFixed(2)));
              renderer.setPixelRatio(curPixelRatioCap);
              highFpsStreak = 0;
            }
          } else {
            lowFpsStreak = 0;
            highFpsStreak = 0;
          }
        }
        frameCount = 0;
        fpsTimer = 0;
      }
      updateScaleEngine(dt, elapsed);
      renderer.render(scene, camera);
      if (!bootDismissed) dismissBootSplash();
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

      renderer = new THREE.WebGLRenderer({ antialias: true, stencil: false, powerPreference: 'high-performance' });
      renderer.setPixelRatio(curPixelRatioCap);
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

      if (window.location.hash && window.location.hash.includes('seed=')) {
        try {
          const hp = new URLSearchParams(window.location.hash.slice(1));
          const hs = hp.get('seed');
          if (hs) {
            state.masterSeed = hs.slice(0, 24);
            if (dom.seedInput) dom.seedInput.value = state.masterSeed;
          }
          const numOr0 = (k) => Math.max(0, parseInt(hp.get(k) || '0', 10) || 0);
          state.branch = {
            sc: numOr0('sc'),
            localGal: numOr0('lg'),
            galCore: numOr0('gc'),
            star: numOr0('st'),
            planet: numOr0('pl'),
            site: numOr0('si'),
            focusMode: hp.get('fm') || 'surface'
          };
          const hexp = parseFloat(hp.get('exp'));
          if (!Number.isNaN(hexp)) {
            const clampedExp = Math.max(MIN_EXP, Math.min(MAX_EXP, hexp));
            state.currentExp = clampedExp;
            state.targetExp = clampedExp;
            if (clampedExp < 25.0 || state.branch.sc > 0) state.manualLockL1 = true;
          }
          let bestIdx = 0, bestDist = Infinity;
          for (let i = 0; i < LAYERS.length; i++) {
            if (isLayerSkipped(i)) continue;
            const d = Math.abs(LAYERS[i].exp - state.currentExp);
            if (d < bestDist) { bestDist = d; bestIdx = i; }
          }
          state.activeLayerIdx = bestIdx;
        } catch {}
      }

      skybox = buildDeepSpaceSkybox(state);
      scene.add(skybox.group);
      buildLandingClouds();
      initScaleTicksUI();
      if (scaleTickEls[state.activeLayerIdx]) scaleTickEls[state.activeLayerIdx].classList.add('current');
      initZodiacTagsUI();
      ensureLayerBuilt(state.activeLayerIdx);
      setTimeMultiplier(1);
      syncLayerHeaderImmediate(state.activeLayerIdx);
      if (window.innerWidth < 640) {
        state.hudCollapsed = true;
        syncHudCollapseUI();
      }
      syncWonderPhotoUI();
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

// Stellar, Black Hole, Planetary & Orbital Satellite layer builders
import {
  OBLIQUITY_J2000_RAD,
  hashString,
  mulberry32,
  solveKeplerE,
  keplerPosition3D,
  ProceduralNoise,
  blackbodyColor,
  raDecToEclipticVec3,
  computeHabitableZoneAU,
  interpolateVisualAuRadius
} from './math.js';
import {
  SUPERCLUSTERS,
  SOLAR_SYSTEM_DATA,
  ZODIAC_CONSTELLATIONS,
  EARTH_SATELLITES_NORAD,
  EARTH_SITES,
  REAL_PLANET_ASSET_KEY,
  COSMIC_HORIZON_DATA,
  HUDF_DEEP_GALAXIES,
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
  MICRO_SCALE_DATA
} from './data.js';
import { computePlanetMeanAnomalyRad, getMoonPhaseInfoFromJ2k } from './ephemeris.js';
import { computeLSTDeg } from './ground_sky_math.js';
import {
  GLOW_TEX,
  WARM_GLOW_TEX,
  DUST_TEX,
  createPlanetSurfaceTex,
  createSaturnRingTex,
  getAssetTexture,
  decodeDemAsset,
  preloadSolarTextures,
  preloadEarthTextures,
  requestGlobalEarthSatTexture,
  requestGlobalEarthDem,
  trySyncLiveCelesTrak
} from './assets.js';
import {
  BH_LENS_VERTEX,
  BH_LENS_FRAGMENT,
  STAR_VERTEX_SHADER,
  STAR_FRAGMENT_SHADER,
  EARTH_VERTEX_SHADER,
  EARTH_SURFACE_FRAGMENT_SHADER,
  EARTH_CLOUD_FRAGMENT_SHADER,
  EARTH_ATMO_FRAGMENT_SHADER,
  MOON_FRAGMENT_SHADER,
  OCEAN_VERTEX_SHADER,
  OCEAN_FRAGMENT_SHADER,
  REAL_ORBITAL_SAT_FRAGMENT_SHADER,
  WONDER_SAT_GROUND_VS,
  WONDER_SAT_GROUND_FS,
  TERRAIN_VERTEX_SHADER,
  TERRAIN_FRAGMENT_SHADER
} from './shaders.js';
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
  isWorldWonderBranch
} from './branch_utils.js';

export function buildL3BlackHole(state, camera) {
  const group = new THREE.Group();
  const bhType = getBlackHoleType(state);
  const isM87 = bhType === 'm87', isComa = bhType === 'ngc4889';
  const bhMass = isComa ? '2.1 × 10¹⁰ M☉' : (isM87 ? '6.5 × 10⁹ M☉' : '4.3 × 10⁶ M☉');
  const bhRs = isComa ? '約 620 億 km' : (isM87 ? '約 190 億 km' : '約 1,270 萬 km');

  const lensGeo = new THREE.PlaneGeometry(16, 16);
  const lensMat = new THREE.ShaderMaterial({
    vertexShader: BH_LENS_VERTEX,
    fragmentShader: BH_LENS_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1.0 },
      uTilt: { value: 0.24 },
      uRayTrace: { value: state.rayTraceEnabled ? 1.0 : 0.0 },
      uDiskHot: { value: new THREE.Color(isComa ? 0xf3e8ff : (isM87 ? 0xffe6b3 : 0xdbeafe)) },
      uDiskCool: { value: new THREE.Color(isComa ? 0x7c3aed : (isM87 ? 0xd9480f : 0xf97316)) }
    },
    transparent: true,
    depthWrite: false
  });
  const lensMesh = new THREE.Mesh(lensGeo, lensMat);
  group.add(lensMesh);

  const extraMats = [];
  if (isM87) {
    const jetCount = 1200, jPos = new Float32Array(jetCount * 3), jCol = new Float32Array(jetCount * 3);
    const rand = mulberry32(hashString('M87-JET'));
    const c1 = new THREE.Color(0xe0f2fe), c2 = new THREE.Color(0x38bdf8), tc = new THREE.Color();
    for (let i = 0; i < jetCount; i++) {
      const i3 = i * 3, t = Math.pow(rand(), 0.85), dir = i % 2 === 0 ? 1 : -1, spread = 0.18 + t * 1.45;
      jPos[i3] = (rand() - 0.5) * spread;
      jPos[i3 + 1] = dir * (2.6 + t * 22.0);
      jPos[i3 + 2] = (rand() - 0.5) * spread;
      tc.lerpColors(c1, c2, t);
      jCol[i3] = tc.r; jCol[i3 + 1] = tc.g; jCol[i3 + 2] = tc.b;
    }
    const jGeo = new THREE.BufferGeometry();
    jGeo.setAttribute('position', new THREE.BufferAttribute(jPos, 3));
    jGeo.setAttribute('color', new THREE.BufferAttribute(jCol, 3));
    const jMat = new THREE.PointsMaterial({ size: 0.65, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false });
    extraMats.push(jMat);
    group.add(new THREE.Points(jGeo, jMat));
  }

  const sStarsSpec = isComa ? [
    { name: 'NGC 4889* 事件視界 (210 億 M☉)', isCenter: true, desc: '后髮座星系團核心的 210 億倍太陽質量極端黑洞，其事件視界直徑超過太陽系海王星軌道逾 13 倍！', metrics: { '黑洞質量': bhMass, '史瓦西半徑': bhRs, '相對亮度': '紫白都卜勒聚束吸積盤', '距地球': '3.08 億光年' } },
    { name: 'NGC 4889 核球速度彌散帶 (Keck 實測)', a: 20.0, e: 0.62, inc: 0.48, asc: 0.5, peri: 1.1, period: 28.0, col: 0xd8b4fe, desc: 'McConnell et al. (2011, Nature) 以凱克（Keck）與雙子星望遠鏡光譜實測之核心恆星群，中心速度彌散度高達 347 km/s，藉此首度測出 NGC 4889* 達 210 億倍太陽質量。', metrics: { '實測速度彌散': 'σ ≈ 347 km/s', '測得黑洞質量': '2.1 × 10¹⁰ M☉', '觀測儀器': 'Keck II / Gemini', '距地球': '3.08 億光年' } }
  ] : (isM87 ? [
    { name: 'M87* 事件視界與光子環', isCenter: true, desc: '質量 65 億倍太陽的超大質量黑洞，左側電漿因朝向觀測者高速旋轉產生都卜勒聚束增亮效應。', metrics: { '黑洞質量': bhMass, '史瓦西半徑': bhRs, '相對亮度': '左側都卜勒增亮 ~10×', 'EHT 成像': '2019 首張黑洞照片' } },
    { name: 'HST-1 相對論噴流結點 (真實觀測)', a: 18.0, e: 0.65, inc: 0.42, asc: 0.4, peri: 0.8, period: 24.0, col: 0x38bdf8, desc: '哈伯望遠鏡（HST）與錢卓拉 X 射線天文台實測的 M87 相對論噴流高能電漿結點（距黑洞約 260 光年），呈現視超光速運動（~6c）與劇烈同步輻射閃焰。', metrics: { '觀測望遠鏡': 'NASA HST / Chandra', '距黑洞中心': '約 260 光年', '視運動速度': '~6c (視超光速效應)', '物理機制': '相對論電漿噴流結點' } }
  ] : [
    { name: '人馬座 A* 事件視界', isCenter: true, desc: '位於銀河系正中心的超大質量黑洞（429.7 萬倍太陽質量，GRAVITY 實測），周圍吸積盤呈現重力透鏡彎曲與都卜勒不對稱亮度分布。', metrics: { '黑洞質量': bhMass, '史瓦西半徑': bhRs, '相對亮度': '都卜勒聚束不對稱增亮', '距地球': '26,670 光年' } },
    ...S_STARS_DATA.map((ss, si) => {
      const deg2r = Math.PI / 180;
      const aScaled = ss.aAu * 0.025;
      return {
        name: `${ss.name} • 實測軌道`,
        a: Math.min(34, Math.max(9.5, aScaled)),
        e: ss.e,
        inc: ss.incDeg * deg2r,
        asc: ss.ascDeg * deg2r,
        peri: ss.periDeg * deg2r,
        period: ss.periodYr,
        col: ss.color,
        desc: ss.desc,
        metrics: {
          '半長軸 / 週期': `${ss.aAu.toLocaleString()} AU / ${ss.periodYr} 年`,
          '軌道偏心率': `e = ${ss.e}`,
          '軌道傾角': `i = ${ss.incDeg}° (Ω=${ss.ascDeg}°)`,
          '近心點速度': `~${ss.peakVelKms.toLocaleString()} km/s`
        }
      };
    })
  ]);

  const sStars = [], pois = [], tmpV = new THREE.Vector3();
  sStarsSpec.forEach((st, idx) => {
    if (st.isCenter) {
      pois.push({ index: idx, name: st.name, type: '廣義相對論事件視界', desc: st.desc, localPos: new THREE.Vector3(0, 0, 0), isInfoOnly: true, metrics: st.metrics });
      return;
    }
    const pts = [];
    for (let k = 0; k <= 128; k++) pts.push(keplerPosition3D(st.a, st.e, (k / 128) * Math.PI * 2, st.inc, st.asc, st.peri, new THREE.Vector3()));
    const oMat = new THREE.LineBasicMaterial({ color: st.col, transparent: true, opacity: idx === 1 ? 0.72 : 0.34 });
    extraMats.push(oMat);
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), oMat));
    const sSpriteMat = new THREE.SpriteMaterial({ map: GLOW_TEX, color: st.col, transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending, depthWrite: false });
    extraMats.push(sSpriteMat);
    const sSprite = new THREE.Sprite(sSpriteMat);
    sSprite.scale.set(idx === 1 ? 1.85 : 1.35, idx === 1 ? 1.85 : 1.35, 1);
    group.add(sSprite);
    const obj = { index: idx, name: st.name, type: `外部繞行 • 週期 ${st.period} 年`, desc: st.desc, localPos: new THREE.Vector3(), isInfoOnly: true, metrics: st.metrics, mesh: sSprite, spec: st, meanAnomaly: idx * 2.1 };
    sStars.push(obj);
    pois.push(obj);
  });

  return {
    group,
    pois,
    isBlackHole: true,
    materials: [lensMat, ...extraMats],
    baseOpacities: [1.0, ...extraMats.map((m) => m.opacity)],
    update(dt) {
      const diskFlow = state.timeMultiplier <= 0 ? 0 : (0.65 + Math.min(2.6, Math.log10(Math.max(1, state.timeMultiplier)) * 0.28));
      lensMat.uniforms.uTime.value += dt * diskFlow;
      lensMat.uniforms.uRayTrace.value = state.rayTraceEnabled ? 1.0 : 0.0;
      if (camera) {
        lensMesh.lookAt(camera.position);
        lensMat.uniforms.uTilt.value = 0.18 + Math.abs(Math.sin(state.orbitPitch)) * 0.55;
      }
      const simYearsDelta = (dt * state.timeMultiplier) / 31558118.4;
      for (const st of sStars) {
        st.meanAnomaly = (st.meanAnomaly + (simYearsDelta / st.spec.period) * Math.PI * 2) % (Math.PI * 2);
        keplerPosition3D(st.spec.a, st.spec.e, solveKeplerE(st.meanAnomaly, st.spec.e), st.spec.inc, st.spec.asc, st.spec.peri, tmpV);
        st.mesh.position.copy(tmpV);
        st.localPos.copy(tmpV);
      }
    }
  };
}

function getRealExoSystemSpec(seedStr, sc, state) {
  const star = getActiveNearbyStar(state);
  let sysKey = 'TRAPPIST-1';
  if (star && star.exoSystemId && REAL_EXOPLANET_SYSTEMS[star.exoSystemId]) {
    sysKey = star.exoSystemId;
  } else if (state.branch.galCore === 1) {
    sysKey = 'Kepler-186';
  } else if (state.branch.galCore === 2) {
    sysKey = '55 Cnc';
  } else if (star && star.id === 'proxima') {
    sysKey = 'Proxima Cen';
  } else {
    const keys = Object.keys(REAL_EXOPLANET_SYSTEMS);
    sysKey = keys[(state.branch.sc + state.branch.localGal + state.branch.galCore) % keys.length];
  }

  const sys = REAL_EXOPLANET_SYSTEMS[sysKey] || REAL_EXOPLANET_SYSTEMS['TRAPPIST-1'];
  const list = sys.planets.map((pl, idx) => {
    const orbVelKms = Number(((2 * Math.PI * pl.au * 149597870.7) / (pl.periodDays * 86400)).toFixed(2));
    const volEarth = Number(Math.pow(pl.radEarth, 3).toFixed(2));
    const diamKm = Math.round(pl.radEarth * 12756);
    const visB = Math.min(2.1, Math.max(0.22, Math.pow(Math.max(0.005, pl.insol), 0.25)));
    const aVis = 5.2 + idx * 3.8;
    const isGas = pl.radEarth > 3.5;
    const isLava = pl.teqK > 420;
    const isIce = pl.teqK < 210 && !isGas;
    const pStyle = isGas ? 'gas_exo' : (isLava ? 'lava' : (isIce ? 'ice_world' : 'exo_terra'));
    // Relative edge-on tilt variation around 89.7 deg shown smoothly in 3D view
    const relInc = Number((pl.inc > 80 ? (pl.inc - 88.5) : (pl.inc % 18)).toFixed(2));
    return {
      poiIdx: idx,
      key: pStyle,
      customSeed: `${sys.id}-${pl.key}`,
      name: pl.name,
      shortName: pl.shortName,
      type: pl.type,
      desc: `${pl.desc}（NASA Exoplanet Archive 實證：直徑 ${diamKm.toLocaleString()} km、質量 ${pl.massEarth} M⊕、體積 ${volEarth} V⊕、公轉 ${orbVelKms} km/s）。`,
      au: pl.au,
      aVis,
      e: pl.e,
      inc: relInc,
      realIncDeg: pl.inc,
      asc: (idx * 37) % 360,
      peri: (idx * 53) % 360,
      obliq: isGas ? 12.0 : 2.5,
      periodDays: pl.periodDays,
      massEarth: pl.massEarth,
      volEarth,
      diamKm,
      orbVelKms,
      rad: isGas ? Math.min(1.35, 0.85 + pl.radEarth * 0.03) : Math.max(0.32, Math.min(0.75, 0.45 * pl.radEarth)),
      ring: false,
      relFlux: pl.insol,
      fluxWm2: `${Math.round(pl.insol * 1361).toLocaleString()} W/m²`,
      visBrightness: visB,
      metrics: {
        '質量 / 體積': `${pl.massEarth} M⊕ / ${volEarth} V⊕`,
        '半長軸 / 速度': `${pl.au} AU / ${orbVelKms} km/s`,
        '公轉 / 傾角': `${pl.periodDays.toFixed(2)} 天 / i=${pl.inc}°`,
        '相對亮度': `${pl.insol}× (Teq ${pl.teqK} K)`
      }
    };
  });

  return {
    kelvin: sys.starTeffK,
    spectralClass: sys.starName,
    starLumSolar: sys.starLumSolar,
    starRad: Math.max(1.4, Math.min(2.8, 1.5 + Math.pow(sys.starRadSolar, 0.4) * 1.1)),
    sysCode: sys.id,
    starDesc: `NASA Exoplanet Archive 已確認真實行星系統（距地 ${sys.distLy} 光年）：主星質量 ${sys.starMassSolar} M☉、半徑 ${sys.starRadSolar} R☉、光度 ${sys.starLumSolar} L☉。`,
    planetsList: list
  };
}

export function buildL3StarSystem(seedStr, state, camera) {
  if (isBlackHoleBranch(state)) return buildL3BlackHole(state, camera);

  const group = new THREE.Group();
  const rand = mulberry32(hashString(seedStr + ':L3'));
  const sc = getActiveSupercluster(state);
  const isSolar = isSolarSystemBranch(state);
  if (isSolar) preloadSolarTextures();
  const ownedTextures = [];

  const exoSys = isSolar ? null : getRealExoSystemSpec(seedStr, sc, state);
  if (!isSolar) {
    group.rotation.set((rand() - 0.5) * 2.1, 0, (rand() - 0.5) * 2.1);
  }
  const kelvin = isSolar ? 5772 : exoSys.kelvin;
  const starLum = isSolar ? 1.0 : (exoSys.starLumSolar || 0.1);
  const spectralClass = isSolar ? 'G2V 黃矮星 (太陽)' : exoSys.spectralClass;
  const starColor = blackbodyColor(kelvin);
  const starRad = isSolar ? 2.5 : exoSys.starRad;

  const starGeo = new THREE.SphereGeometry(starRad, 48, 48);
  const starMat = new THREE.ShaderMaterial({
    vertexShader: STAR_VERTEX_SHADER,
    fragmentShader: STAR_FRAGMENT_SHADER,
    uniforms: { uTime: { value: 0 }, uColor: { value: starColor }, uOpacity: { value: 1.0 } },
    transparent: true
  });
  group.add(new THREE.Mesh(starGeo, starMat));
  group.add(new THREE.PointLight(starColor, 3.8, 120, 1.1));

  const coronaMat = new THREE.SpriteMaterial({ map: GLOW_TEX, color: starColor, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });
  const corona = new THREE.Sprite(coronaMat);
  corona.scale.set(starRad * 6.2, starRad * 6.2, 1);
  group.add(corona);

  const orbitMats = [];
  const eclipticPts = [];
  for (let r = 8; r <= 32; r += 6) {
    for (let s = 0; s < 64; s++) {
      const a1 = (s / 64) * Math.PI * 2, a2 = ((s + 1) / 64) * Math.PI * 2;
      eclipticPts.push(Math.cos(a1) * r, 0, Math.sin(a1) * r, Math.cos(a2) * r, 0, Math.sin(a2) * r);
    }
  }
  const ecGeo = new THREE.BufferGeometry();
  ecGeo.setAttribute('position', new THREE.Float32BufferAttribute(eclipticPts, 3));
  const ecMat = new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.22 });
  orbitMats.push(ecMat);
  group.add(new THREE.LineSegments(ecGeo, ecMat));

  const deg2rad = Math.PI / 180;
  const planetsList = isSolar ? SOLAR_SYSTEM_DATA : exoSys.planetsList;

  // Kopparapu (2013) conservative Habitable Zone ring mapped onto system's orbital scale
  const hzAU = computeHabitableZoneAU(starLum, kelvin);
  const hzInnerVis = Math.max(starRad + 0.8, interpolateVisualAuRadius(hzAU.innerAu, planetsList, starRad));
  const hzOuterVis = Math.max(hzInnerVis + 0.65, interpolateVisualAuRadius(hzAU.outerAu, planetsList, starRad));
  const hzFillMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const hzBandMesh = new THREE.Mesh(new THREE.RingGeometry(hzInnerVis, hzOuterVis, 96), hzFillMat);
  hzBandMesh.rotation.x = Math.PI * 0.5;
  hzBandMesh.position.y = -0.02;
  orbitMats.push(hzFillMat);
  group.add(hzBandMesh);

  const hzEdgePts = [];
  for (let s = 0; s < 96; s++) {
    const a1 = (s / 96) * Math.PI * 2, a2 = ((s + 1) / 96) * Math.PI * 2;
    hzEdgePts.push(
      Math.cos(a1) * hzInnerVis, -0.01, Math.sin(a1) * hzInnerVis, Math.cos(a2) * hzInnerVis, -0.01, Math.sin(a2) * hzInnerVis,
      Math.cos(a1) * hzOuterVis, -0.01, Math.sin(a1) * hzOuterVis, Math.cos(a2) * hzOuterVis, -0.01, Math.sin(a2) * hzOuterVis
    );
  }
  const hzEdgeMat = new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.42, depthWrite: false });
  orbitMats.push(hzEdgeMat);
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(hzEdgePts, 3)), hzEdgeMat));
  const hzText = hzAU.outerAu < 0.1
    ? `${hzAU.innerAu.toFixed(3)}–${hzAU.outerAu.toFixed(3)} AU`
    : `${hzAU.innerAu.toFixed(2)}–${hzAU.outerAu.toFixed(2)} AU`;

  if (isSolar) {
    const beltCount = 1000, bPos = new Float32Array(beltCount * 3);
    for (let i = 0; i < beltCount; i++) {
      const r = 13.5 + rand() * 1.9, th = rand() * Math.PI * 2;
      bPos[i * 3] = Math.cos(th) * r; bPos[i * 3 + 1] = (rand() - 0.5) * 0.55; bPos[i * 3 + 2] = Math.sin(th) * r;
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    const bMat = new THREE.PointsMaterial({ size: 0.16, color: 0x94a3b8, transparent: true, opacity: 0.45 });
    orbitMats.push(bMat);
    group.add(new THREE.Points(bGeo, bMat));
  }

  let saturnRingTex = null;
  const planetObjs = [], pois = [], tmpPos = new THREE.Vector3();

  pois.push({
    index: -1,
    name: isSolar ? '太陽 Sun (G2V)' : `${exoSys.sysCode} 主星 (${spectralClass})`,
    type: isSolar ? `太陽核心與 p-p 核融合入口 • 適居帶 ${hzText}` : `NASA 確認系外主星 • 適居帶 ${hzText}`,
    desc: isSolar ? '太陽系核心的 G2V 黃矮星（NASA 實測直徑 1,392,700 km = 地球 109 倍、質量 1.9885×10³⁰ kg = 地球 332,950 倍、體積可容納 130 萬顆地球，佔全太陽系總質量 99.86%）。綠色環帶標示 Kopparapu 液態水適居帶（0.95–1.67 AU）；點擊太陽即可深入 L12 氫原子與質子核融合微觀尺度。' : `${exoSys.starDesc} 綠色光環標示此系統的保守液態水適居帶（${hzText}）。`,
    localPos: new THREE.Vector3(0, starRad + 0.5, 0),
    isInfoOnly: true,
    focusBranch: isSolar ? 'solar_core' : null,
    photoKey: isSolar ? 'sun' : null,
    metrics: isSolar
      ? { '光譜分類': 'G2V 黃矮星', '表面溫度': '5,772 K', '適居帶 (HZ)': hzText, '質量佔比': '99.86%' }
      : { '光譜 / 溫度': `${spectralClass} / ${kelvin} K`, '光度': `${starLum} L☉`, '適居帶 (HZ)': hzText, '確認行星數': `${planetsList.length} 顆` }
  });

  planetsList.forEach((sp, i) => {
    const incR = sp.inc * deg2rad, ascR = sp.asc * deg2rad, periR = sp.peri * deg2rad;
    const pts = [];
    for (let seg = 0; seg <= 128; seg++) pts.push(keplerPosition3D(sp.aVis, sp.e, (seg / 128) * Math.PI * 2, incR, ascR, periR, new THREE.Vector3()));
    const isHighlight = sp.poiIdx === state.branch.planet;
    const orbitMat = new THREE.LineBasicMaterial({ color: isHighlight ? sc.nodeColor : 0x64748b, transparent: true, opacity: isHighlight ? 0.72 : 0.30 });
    orbitMats.push(orbitMat);
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), orbitMat));

    const pGroup = new THREE.Group();
    const realAssetKey = isSolar ? REAL_PLANET_ASSET_KEY[sp.key] : null;
    const pTex = realAssetKey ? getAssetTexture(realAssetKey) : (() => {
      const t = createPlanetSurfaceTex(sp.key, sp.customSeed || '');
      ownedTextures.push(t);
      return t;
    })();
    const bScale = sp.visBrightness || 1.0;
    const tintColor = new THREE.Color(1, 1, 1).multiplyScalar(Math.min(1.6, Math.max(0.24, bScale)));
    const pMat = new THREE.MeshStandardMaterial({
      map: pTex, color: tintColor, roughness: sp.key === 'earth' ? 0.42 : 0.76, metalness: 0.04,
      emissive: tintColor, emissiveIntensity: Math.min(0.32, 0.10 * bScale), transparent: true, opacity: 1.0
    });
    orbitMats.push(pMat);
    const pMesh = new THREE.Mesh(new THREE.SphereGeometry(sp.rad, 36, 36), pMat);
    pMesh.rotation.y = -Math.PI * 1.18;
    pMesh.rotation.z = sp.obliq * deg2rad;
    pGroup.add(pMesh);
    if (isSolar && sp.key === 'earth') {
      const l3AtmoMat = new THREE.MeshBasicMaterial({ color: 0x48a8ff, transparent: true, opacity: 0.22, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false });
      orbitMats.push(l3AtmoMat);
      pGroup.add(new THREE.Mesh(new THREE.SphereGeometry(sp.rad * 1.09, 28, 28), l3AtmoMat));
    }

    if (sp.ring === 'saturn' || sp.ring === 'exo_ring') {
      const rTex = sp.ring === 'saturn'
        ? (saturnRingTex || (saturnRingTex = createSaturnRingTex(), ownedTextures.push(saturnRingTex), saturnRingTex))
        : (() => { const t = createSaturnRingTex(sp.ringHue); ownedTextures.push(t); return t; })();
      const ringGeo = new THREE.RingGeometry(sp.rad * 1.28, sp.rad * 2.42, 72);
      const rPos = ringGeo.attributes.position, rUv = ringGeo.attributes.uv;
      for (let k = 0; k < rPos.count; k++) {
        rUv.setXY(k, Math.max(0, Math.min(1, (Math.hypot(rPos.getX(k), rPos.getY(k)) - sp.rad * 1.28) / (sp.rad * 1.14))), 0.5);
      }
      const ringMat = new THREE.MeshBasicMaterial({ map: rTex, color: tintColor, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
      orbitMats.push(ringMat);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI * 0.5;
      pMesh.add(ring);
    } else if (sp.ring === 'uranus') {
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x67b8c9, side: THREE.DoubleSide, transparent: true, opacity: 0.28 });
      orbitMats.push(ringMat);
      const ring = new THREE.Mesh(new THREE.RingGeometry(sp.rad * 1.45, sp.rad * 1.78, 48), ringMat);
      ring.rotation.x = Math.PI * 0.5;
      pMesh.add(ring);
    }

    const startM = (isSolar && sp.L0 !== undefined)
      ? computePlanetMeanAnomalyRad(sp, state.epochJ2000Days + state.simSolarDays)
      : (i * 1.35 + 0.4);
    keplerPosition3D(sp.aVis, sp.e, solveKeplerE(startM, sp.e), incR, ascR, periR, tmpPos);
    pGroup.position.copy(tmpPos);
    group.add(pGroup);
    const radPerSimDay = (Math.PI * 2) / sp.periodDays;
    const rotHrs = sp.rotHours || (sp.obliq > 90 ? -18.0 : 24.0);
    const radPerSimSecSpin = (Math.PI * 2) / (Math.abs(rotHrs) * 3600) * Math.sign(rotHrs);
    const obj = {
      index: sp.poiIdx, key: sp.key, rad: sp.rad, name: sp.name, type: sp.type, desc: sp.desc,
      photoKey: sp.photoKey || null,
      localPos: pGroup.position.clone(), mesh: pGroup, spinMesh: pMesh, planetMat: pMat,
      aVis: sp.aVis, e: sp.e, incR, ascR, periR, meanAnomaly: startM, radPerSimDay, radPerSimSecSpin,
      periodDays: sp.periodDays, rotHours: rotHrs, metrics: sp.metrics
    };
    planetObjs.push(obj);
    pois.push(obj);
  });

  // NASA Deep Space Probes & (3200) Phaethon Geminid Stream inside Solar System
  let parkerObj = null, jwstObj = null, romanObj = null, phaethonObj = null;
  if (isSolar) {
    const pSpec = SOLAR_PROBES_DATA[0];
    const pIncR = pSpec.incDeg * deg2rad, pAscR = pSpec.ascDeg * deg2rad, pPeriR = pSpec.periDeg * deg2rad;
    const pVisA = 6.2, pVisE = 0.54;
    const pPts = [];
    for (let s = 0; s <= 128; s++) pPts.push(keplerPosition3D(pVisA, pVisE, (s / 128) * Math.PI * 2, pIncR, pAscR, pPeriR, new THREE.Vector3()));
    const pOrbitMat = new THREE.LineBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.45 });
    orbitMats.push(pOrbitMat);
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pPts), pOrbitMat));
    const pGlowMat = new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xfb923c, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false });
    orbitMats.push(pGlowMat);
    const pSprite = new THREE.Sprite(pGlowMat);
    pSprite.scale.set(0.85, 0.85, 1);
    const pM = ((state.epochJ2000Days + state.simSolarDays) / pSpec.periodDays * Math.PI * 2) % (Math.PI * 2);
    const pPos = keplerPosition3D(pVisA, pVisE, solveKeplerE(pM, pVisE), pIncR, pAscR, pPeriR, new THREE.Vector3());
    pSprite.position.copy(pPos);
    group.add(pSprite);
    parkerObj = {
      index: -50, isInfoOnly: true, focusBranch: 'spacecraft', mesh: pSprite, aVis: pVisA, e: pVisE, incR: pIncR, ascR: pAscR, periR: pPeriR,
      meanAnomaly: pM, radPerSimDay: (Math.PI * 2) / pSpec.periodDays,
      name: `🛰 ${pSpec.name}`, type: `${pSpec.type} • 點擊檢視 1:1 (L11)`, desc: pSpec.desc, photoKey: pSpec.photoKey,
      localPos: pPos.clone(), metrics: pSpec.metrics
    };
    pois.push(parkerObj);

    const jSpec = SOLAR_PROBES_DATA[1];
    const jGlowMat = new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xfacc15, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false });
    orbitMats.push(jGlowMat);
    const jSprite = new THREE.Sprite(jGlowMat);
    jSprite.scale.set(0.85, 0.85, 1);
    group.add(jSprite);
    jwstObj = {
      index: -51, isInfoOnly: true, focusBranch: 'spacecraft', mesh: jSprite, haloPhase: 0, haloPeriodDays: jSpec.haloPeriodDays,
      name: `🔭 ${jSpec.name}`, type: `${jSpec.type} • 點擊檢視 1:1 (L11)`, desc: jSpec.desc, photoKey: jSpec.photoKey,
      localPos: new THREE.Vector3(), metrics: jSpec.metrics
    };
    pois.push(jwstObj);

    const rSpec = SOLAR_PROBES_DATA[2];
    if (rSpec) {
      const rGlowMat = new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0x38bdf8, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false });
      orbitMats.push(rGlowMat);
      const rSprite = new THREE.Sprite(rGlowMat);
      rSprite.scale.set(0.85, 0.85, 1);
      group.add(rSprite);
      romanObj = {
        index: -52, isInfoOnly: true, focusBranch: 'spacecraft', mesh: rSprite,
        haloPhase: rSpec.haloPhase || Math.PI * 0.88, haloPeriodDays: rSpec.haloPeriodDays || 175.0,
        name: `🔭 ${rSpec.name}`, type: `${rSpec.type} • 點擊檢視 1:1 (L11)`, desc: rSpec.desc, photoKey: rSpec.photoKey,
        localPos: new THREE.Vector3(), metrics: rSpec.metrics
      };
      pois.push(romanObj);
    }

    // (3200) Phaethon & Geminid meteoroid debris orbit
    const phSpec = GEMINID_METEOR_DATA;
    const phIncR = phSpec.incDeg * deg2rad, phAscR = phSpec.ascDeg * deg2rad, phPeriR = phSpec.periDeg * deg2rad;
    const phVisA = 10.7, phVisE = 0.68;
    const phPts = [];
    for (let s = 0; s <= 144; s++) phPts.push(keplerPosition3D(phVisA, phVisE, (s / 144) * Math.PI * 2, phIncR, phAscR, phPeriR, new THREE.Vector3()));
    const phOrbitMat = new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.42 });
    orbitMats.push(phOrbitMat);
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(phPts), phOrbitMat));

    const debCount = 120;
    const debPos = new Float32Array(debCount * 3);
    const debTmp = new THREE.Vector3();
    for (let d = 0; d < debCount; d++) {
      const mAng = (d / debCount) * Math.PI * 2 + (rand() - 0.5) * 0.04;
      keplerPosition3D(phVisA + (rand() - 0.5) * 0.35, phVisE, solveKeplerE(mAng, phVisE), phIncR + (rand() - 0.5) * 0.02, phAscR, phPeriR, debTmp);
      debPos[d * 3] = debTmp.x;
      debPos[d * 3 + 1] = debTmp.y + (rand() - 0.5) * 0.16;
      debPos[d * 3 + 2] = debTmp.z;
    }
    const debGeo = new THREE.BufferGeometry();
    debGeo.setAttribute('position', new THREE.BufferAttribute(debPos, 3));
    const debMat = new THREE.PointsMaterial({ size: 0.24, map: GLOW_TEX, color: 0x6ee7b7, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
    orbitMats.push(debMat);
    group.add(new THREE.Points(debGeo, debMat));

    const phGlowMat = new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0x34d399, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false });
    orbitMats.push(phGlowMat);
    const phSprite = new THREE.Sprite(phGlowMat);
    phSprite.scale.set(0.88, 0.88, 1);
    const phM = (((state.epochJ2000Days + state.simSolarDays) / phSpec.periodDays * Math.PI * 2) + 5.83) % (Math.PI * 2);
    const phPos = keplerPosition3D(phVisA, phVisE, solveKeplerE(phM, phVisE), phIncR, phAscR, phPeriR, new THREE.Vector3());
    phSprite.position.copy(phPos);
    group.add(phSprite);
    phaethonObj = {
      index: -53, isInfoOnly: true, mesh: phSprite, aVis: phVisA, e: phVisE, incR: phIncR, ascR: phAscR, periR: phPeriR,
      meanAnomaly: phM, radPerSimDay: (Math.PI * 2) / phSpec.periodDays,
      name: `☄️ ${phSpec.name}`, type: `${phSpec.type} • 點擊檢視 2026 流星雨資訊`, desc: phSpec.desc, photoKey: phSpec.photoKey,
      localPos: phPos.clone(), metrics: phSpec.metrics
    };
    pois.push(phaethonObj);
  }

  function syncJWSTL2(days) {
    if (!planetObjs[0]) return;
    const ePos = planetObjs[0].localPos;
    const radDir = _dirTmp.copy(ePos).normalize();
    for (const probe of [jwstObj, romanObj]) {
      if (!probe) continue;
      const hAng = (days / probe.haloPeriodDays) * Math.PI * 2 + (probe.haloPhase || 0);
      const pPos = ePos.clone().addScaledVector(radDir, probe === romanObj ? 1.52 : 1.35);
      pPos.y += Math.sin(hAng) * (probe === romanObj ? 0.56 : 0.42);
      pPos.x += Math.cos(hAng) * (probe === romanObj ? 0.48 : 0.35);
      probe.mesh.position.copy(pPos);
      probe.localPos.copy(pPos);
    }
  }

  // Zero-allocation pre-allocated sightline buffers
  let sunSightLine = null, nightSightLine = null, sunSightArr = null, nightSightArr = null;
  let lastSightEarthX = NaN, lastSightEarthZ = NaN;
  const _dirTmp = new THREE.Vector3();

  if (isSolar) {
    const sunSightMat = new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.72, depthWrite: false });
    const nightSightMat = new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.62, depthWrite: false });
    sunSightArr = new Float32Array(6);
    nightSightArr = new Float32Array(6);
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sunSightArr, 3));
    const nGeo = new THREE.BufferGeometry();
    nGeo.setAttribute('position', new THREE.BufferAttribute(nightSightArr, 3));
    sunSightLine = new THREE.Line(sGeo, sunSightMat);
    nightSightLine = new THREE.Line(nGeo, nightSightMat);
    sunSightLine.visible = false;
    nightSightLine.visible = false;
    orbitMats.push(sunSightMat, nightSightMat);
    group.add(sunSightLine, nightSightLine);
  }
  syncJWSTL2(state.epochJ2000Days + state.simSolarDays);

  function syncBirthdaySightlines(force = false) {
    if (!isSolar || !sunSightLine || !nightSightLine) return;
    const show = !!state.birthdayInfo && state.showZodiac;
    sunSightLine.visible = show;
    nightSightLine.visible = show;
    if (!show) return;
    const earthObj = planetObjs[0];
    if (!earthObj) return;
    const ePos = earthObj.localPos;
    if (!force && Math.abs(ePos.x - lastSightEarthX) < 1e-5 && Math.abs(ePos.z - lastSightEarthZ) < 1e-5) return;
    lastSightEarthX = ePos.x;
    lastSightEarthZ = ePos.z;

    _dirTmp.copy(ePos).negate().normalize();
    sunSightArr[0] = ePos.x; sunSightArr[1] = ePos.y; sunSightArr[2] = ePos.z;
    sunSightArr[3] = _dirTmp.x * 42; sunSightArr[4] = _dirTmp.y * 42; sunSightArr[5] = _dirTmp.z * 42;
    sunSightLine.geometry.attributes.position.needsUpdate = true;

    _dirTmp.copy(ePos).normalize();
    nightSightArr[0] = ePos.x; nightSightArr[1] = ePos.y; nightSightArr[2] = ePos.z;
    nightSightArr[3] = ePos.x + _dirTmp.x * 32; nightSightArr[4] = ePos.y + _dirTmp.y * 32; nightSightArr[5] = ePos.z + _dirTmp.z * 32;
    nightSightLine.geometry.attributes.position.needsUpdate = true;
  }
  syncBirthdaySightlines(true);

  function applyEpochDays(j2000Days) {
    if (!isSolar) return;
    for (let i = 0; i < planetObjs.length; i++) {
      const p = planetObjs[i], sp = planetsList[i];
      if (sp && sp.L0 !== undefined) {
        p.meanAnomaly = computePlanetMeanAnomalyRad(sp, j2000Days);
        keplerPosition3D(p.aVis, p.e, solveKeplerE(p.meanAnomaly, p.e), p.incR, p.ascR, p.periR, tmpPos);
        p.mesh.position.copy(tmpPos);
        p.localPos.copy(tmpPos);
      }
    }
    for (const kp of [parkerObj, phaethonObj]) {
      if (!kp) continue;
      kp.meanAnomaly = ((j2000Days * kp.radPerSimDay) + (kp === phaethonObj ? 5.83 : 0)) % (Math.PI * 2);
      keplerPosition3D(kp.aVis, kp.e, solveKeplerE(kp.meanAnomaly, kp.e), kp.incR, kp.ascR, kp.periR, tmpPos);
      kp.mesh.position.copy(tmpPos);
      kp.localPos.copy(tmpPos);
    }
    syncJWSTL2(j2000Days);
    syncBirthdaySightlines(true);
  }

  return {
    group,
    pois,
    planetObjs,
    isBlackHole: false,
    applyEpochDays,
    syncBirthdaySightlines,
    materials: [starMat, coronaMat, ...orbitMats],
    baseOpacities: [1.0, 0.92, ...orbitMats.map((m) => m.opacity)],
    disposeExtra() { ownedTextures.forEach((t) => t.dispose()); },
    update(dt, elapsed) {
      const simSecDelta = dt * state.timeMultiplier;
      starMat.uniforms.uTime.value = elapsed;
      if (simSecDelta !== 0) {
        const simDaysDelta = simSecDelta / 86400;
        for (const p of planetObjs) {
          p.meanAnomaly = (p.meanAnomaly + simDaysDelta * p.radPerSimDay) % (Math.PI * 2);
          keplerPosition3D(p.aVis, p.e, solveKeplerE(p.meanAnomaly, p.e), p.incR, p.ascR, p.periR, tmpPos);
          p.mesh.position.copy(tmpPos);
          p.localPos.copy(tmpPos);
          p.spinMesh.rotation.y += simSecDelta * p.radPerSimSecSpin;
        }
        for (const kp of [parkerObj, phaethonObj]) {
          if (!kp) continue;
          kp.meanAnomaly = (kp.meanAnomaly + simDaysDelta * kp.radPerSimDay) % (Math.PI * 2);
          keplerPosition3D(kp.aVis, kp.e, solveKeplerE(kp.meanAnomaly, kp.e), kp.incR, kp.ascR, kp.periR, tmpPos);
          kp.mesh.position.copy(tmpPos);
          kp.localPos.copy(tmpPos);
        }
        syncJWSTL2(state.epochJ2000Days + state.simSolarDays);
        syncBirthdaySightlines();
      }
    }
  };
}

export function buildL4EventHorizon(state, camera) {
  const group = new THREE.Group();
  const bhType = getBlackHoleType(state);
  const isM87 = bhType === 'm87', isComa = bhType === 'ngc4889';
  const bhName = isComa ? 'NGC 4889* 事件視界 (Rs ≈ 620 億 km)' : (isM87 ? 'M87* 事件視界 (Rs ≈ 190 億 km)' : '人馬座 A* 事件視界 (Rs ≈ 1,270 萬 km)');
  const bhMass = isComa ? '2.1 × 10¹⁰ M☉' : (isM87 ? '6.5 × 10⁹ M☉' : '4.3 × 10⁶ M☉');
  const ehRadius = isComa ? 8.4 : (isM87 ? 6.6 : 4.2);
  const lensSize = isComa ? 34 : (isM87 ? 28 : 19);

  const ehGeo = new THREE.SphereGeometry(ehRadius, 64, 64);
  const ehMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: false, opacity: 1.0 });
  ehMat.userData.opaqueAtRest = true;
  group.add(new THREE.Mesh(ehGeo, ehMat));

  const lensGeo = new THREE.PlaneGeometry(lensSize, lensSize);
  const lensMat = new THREE.ShaderMaterial({
    vertexShader: BH_LENS_VERTEX,
    fragmentShader: BH_LENS_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1.0 },
      uTilt: { value: 0.19 },
      uRayTrace: { value: state.rayTraceEnabled ? 1.0 : 0.0 },
      uDiskHot: { value: new THREE.Color(isComa ? 0xf3e8ff : (isM87 ? 0xffe6b3 : 0xdbeafe)) },
      uDiskCool: { value: new THREE.Color(isComa ? 0x7c3aed : (isM87 ? 0xd9480f : 0xf97316)) }
    },
    transparent: true,
    depthWrite: false
  });
  const lensMesh = new THREE.Mesh(lensGeo, lensMat);
  group.add(lensMesh);

  const pois = [{
    index: 0,
    name: bhName,
    type: '廣義相對論極限 • 視界內無行星或固態地表',
    desc: '已抵達史瓦西半徑（事件視界）邊界！此處逃逸速度達光速 c，任何行星、海洋或固態物質都會在進入前被極端潮汐力撕裂（麵條化），且視界內部無法向外傳遞任何光學訊號。三座黑洞視界半徑實跨逾 1,500 倍，此處採對數視覺縮放呈現尺寸差異。',
    localPos: new THREE.Vector3(0, ehRadius + 0.9, 0),
    isInfoOnly: true,
    metrics: { '黑洞質量': bhMass, '邊界狀態': '事件視界 (逃逸速度 = c)', '潮汐效應': '極端潮汐力 (麵條化)', '尺度對比': '三黑洞實跨 1,500×（對數縮放）' }
  }];

  return {
    group,
    pois,
    isEventHorizon: true,
    materials: [ehMat, lensMat],
    baseOpacities: [1.0, 1.0],
    update(dt) {
      const ehFlow = state.timeMultiplier <= 0 ? 0 : (0.55 + Math.min(2.2, Math.log10(Math.max(1, state.timeMultiplier)) * 0.22));
      lensMat.uniforms.uTime.value += dt * ehFlow;
      lensMat.uniforms.uRayTrace.value = state.rayTraceEnabled ? 1.0 : 0.0;
      if (camera) {
        lensMesh.lookAt(camera.position);
        lensMat.uniforms.uTilt.value = 0.16 + Math.abs(Math.sin(state.orbitPitch)) * 0.45;
      }
    }
  };
}

export function buildL4Planet(seedStr, state, camera) {
  if (isBlackHoleBranch(state)) return buildL4EventHorizon(state, camera);
  const group = new THREE.Group();
  const rand = mulberry32(hashString(seedStr + ':L4'));
  const seedFloat = rand() * 10.0;
  const bInfoL4 = state.birthdayInfo;
  const curJ2k = state.epochJ2000Days + state.simSolarDays;
  const sc = getActiveSupercluster(state), solarP = getActiveSolarPlanet(state), isRealEarth = isRealEarthBranch(state);
  if (isRealEarth) preloadEarthTextures();

  // Compute accurate Sun ecliptic direction for real Earth even outside Birthday mode
  let sunDir;
  if (bInfoL4 && isRealEarth) {
    sunDir = new THREE.Vector3(
      Math.cos(bInfoL4.sunLonDeg * Math.PI / 180),
      Math.sin(bInfoL4.sunLonDeg * Math.PI / 180) * Math.sin(OBLIQUITY_J2000_RAD),
      -Math.sin(bInfoL4.sunLonDeg * Math.PI / 180)
    ).normalize();
  } else if (isRealEarth) {
    const earthSpec = SOLAR_SYSTEM_DATA.find((p) => p.key === 'earth');
    const deg2r = Math.PI / 180;
    const eM = computePlanetMeanAnomalyRad(earthSpec, curJ2k);
    const ePos = keplerPosition3D(earthSpec.aVis, earthSpec.e, solveKeplerE(eM, earthSpec.e), earthSpec.inc * deg2r, earthSpec.asc * deg2r, earthSpec.peri * deg2r, new THREE.Vector3());
    const sunLonRad = Math.atan2(-ePos.z, ePos.x) + Math.PI;
    sunDir = new THREE.Vector3(
      Math.cos(sunLonRad),
      Math.sin(sunLonRad) * Math.sin(OBLIQUITY_J2000_RAD),
      -Math.sin(sunLonRad)
    ).normalize();
  } else {
    sunDir = new THREE.Vector3(1.0, 0.24, 0.65).normalize();
  }

  const localSunVec = sunDir.clone(), invQuat = new THREE.Quaternion();
  const pal = (solarP && solarP.l4Palette) ? solarP.l4Palette : sc.exoPalette;
  const sunIntensity = solarP ? Math.min(1.55, Math.max(0.35, solarP.visBrightness)) : 1.0;
  const hasClouds = !solarP || isRealEarth;

  const dummyTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat);
  dummyTex.needsUpdate = true;
  const ownedTextures = [];
  const solarAssetKey = solarP ? REAL_PLANET_ASSET_KEY[solarP.key] : null;
  let dayTexInit = solarAssetKey ? getAssetTexture(solarAssetKey) : dummyTex;
  let useRealPlanetMap = !!solarAssetKey;
  if (solarP && solarP.key === 'pluto' && !solarAssetKey) {
    dayTexInit = createPlanetSurfaceTex('pluto', 'pluto');
    ownedTextures.push(dayTexInit);
    useRealPlanetMap = true;
  }
  const nightTexInit = isRealEarth ? getAssetTexture('earth_night') : dummyTex;
  const bumpTexInit = isRealEarth ? getAssetTexture('earth_bump') : (useRealPlanetMap ? dayTexInit : dummyTex);
  const waterTexInit = isRealEarth ? getAssetTexture('earth_water') : dummyTex;

  const planetMat = new THREE.ShaderMaterial({
    vertexShader: EARTH_VERTEX_SHADER,
    fragmentShader: EARTH_SURFACE_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 }, uSeed: { value: seedFloat }, uOpacity: { value: 1.0 }, uSunDir: { value: sunDir }, uLocalSun: { value: localSunVec },
      uUseRealNASA: { value: useRealPlanetMap ? 1.0 : 0.0 }, uHasCities: { value: isRealEarth ? 1.0 : 0.0 }, uHasClouds: { value: hasClouds ? 1.0 : 0.0 },
      uSunIntensity: { value: sunIntensity }, uRayTrace: { value: state.rayTraceEnabled ? 1.0 : 0.0 },
      uMoonWorldPos: { value: new THREE.Vector3(11.8, 0, 0) }, uMoonRadius: { value: 0.0 },
      uOceanDeep: { value: new THREE.Vector3(...pal.oceanDeep) }, uOceanMid: { value: new THREE.Vector3(...pal.oceanMid) },
      uShallow: { value: new THREE.Vector3(...pal.shallow) }, uLandA: { value: new THREE.Vector3(...pal.landA) },
      uLandB: { value: new THREE.Vector3(...pal.landB) }, uAtmoColor: { value: new THREE.Vector3(...pal.atmo) },
      uDayMap: { value: dayTexInit }, uNightMap: { value: nightTexInit }, uBumpMap: { value: bumpTexInit }, uWaterMap: { value: waterTexInit }
    },
    transparent: false
  });
  planetMat.userData.opaqueAtRest = true;

  const planetMesh = new THREE.Mesh(new THREE.SphereGeometry(7.2, 72, 72), planetMat);
  planetMesh.rotation.order = 'ZYX';
  const curMs = Date.UTC(2000, 0, 1, 12, 0, 0) + curJ2k * 86400000;
  const initGmstRad = (computeLSTDeg(curMs, 0) * Math.PI) / 180;
  planetMesh.rotation.y = isRealEarth ? initGmstRad : -Math.PI * 1.18;
  planetMesh.rotation.z = ((solarP ? solarP.obliq : 23.44) * Math.PI) / 180;
  planetMesh.updateMatrixWorld();
  invQuat.copy(planetMesh.quaternion).invert();
  localSunVec.copy(sunDir).applyQuaternion(invQuat).normalize();
  group.add(planetMesh);

  let cloudMesh = null, cloudMat = null;
  const materials = [planetMat];
  const baseOpacities = [1.0];

  if (hasClouds) {
    cloudMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERTEX_SHADER,
      fragmentShader: EARTH_CLOUD_FRAGMENT_SHADER,
      uniforms: { uTime: { value: 0 }, uSeed: { value: seedFloat }, uOpacity: { value: 1.0 }, uSunDir: { value: sunDir }, uAtmoColor: { value: new THREE.Vector3(...pal.atmo) }, uSunIntensity: { value: sunIntensity } },
      transparent: true,
      depthWrite: false
    });
    cloudMesh = new THREE.Mesh(new THREE.SphereGeometry(7.35, 64, 64), cloudMat);
    cloudMesh.rotation.order = 'ZYX';
    cloudMesh.rotation.y = planetMesh.rotation.y;
    cloudMesh.rotation.z = planetMesh.rotation.z;
    group.add(cloudMesh);
    materials.push(cloudMat);
    baseOpacities.push(1.0);
  }

  const atmoBaseOpacity = (solarP && (solarP.key === 'mercury' || solarP.key === 'pluto')) ? 0.14 : 0.94;
  const atmoMat = new THREE.ShaderMaterial({
    vertexShader: EARTH_VERTEX_SHADER,
    fragmentShader: EARTH_ATMO_FRAGMENT_SHADER,
    uniforms: { uOpacity: { value: atmoBaseOpacity }, uSunDir: { value: sunDir }, uAtmoColor: { value: new THREE.Vector3(...pal.atmo) } },
    side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
  });
  group.add(new THREE.Mesh(new THREE.SphereGeometry(7.88, 64, 64), atmoMat));
  materials.push(atmoMat);
  baseOpacities.push(atmoBaseOpacity);

  const extraMats = [];
  if ((solarP && solarP.ring === 'saturn') || (!isRealEarth && !solarP && (state.branch.planet === 2 || sc.id === 4))) {
    const rTex = createSaturnRingTex();
    ownedTextures.push(rTex);
    const ringGeo = new THREE.RingGeometry(9.4, 15.2, 72);
    const rPos = ringGeo.attributes.position, rUv = ringGeo.attributes.uv;
    for (let k = 0; k < rPos.count; k++) rUv.setXY(k, Math.max(0, Math.min(1, (Math.hypot(rPos.getX(k), rPos.getY(k)) - 9.4) / 5.8)), 0.5);
    const ringMat = new THREE.MeshBasicMaterial({ map: rTex, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.5;
    planetMesh.add(ring);
    extraMats.push(ringMat);
  }

  const primaryMoonSpec = (!isRealEarth && solarP && solarP.moonsCount > 0 && solarP.primaryMoon) ? solarP.primaryMoon : null;
  const hasMoon = isRealEarth || !!primaryMoonSpec;
  let moon = null, moonMat = null, moonPoi = null;
  const moonOrbitR = isRealEarth ? 11.8 : (primaryMoonSpec ? (primaryMoonSpec.orbitVisR || 11.4) : 11.8);
  const moonRadius = isRealEarth ? 1.45 : (primaryMoonSpec ? (primaryMoonSpec.visRadius || 0.72) : 1.0);
  const moonEcc = isRealEarth ? MOON_NASA_DATA.e : (primaryMoonSpec ? (primaryMoonSpec.e || 0.01) : 0.0549);
  const moonIncDeg = isRealEarth ? MOON_NASA_DATA.incDeg : (primaryMoonSpec ? (primaryMoonSpec.incDeg || 0.5) : 0.0);
  const moonInc = moonIncDeg * (Math.PI / 180);
  const moonAsc = isRealEarth ? 0.0 : 0.25;
  const moonPeri = isRealEarth ? 0.0 : 0.35;
  const moonPeriodDays = isRealEarth ? 27.3217 : (primaryMoonSpec ? (primaryMoonSpec.periodDays || 7.0) : 27.3217);

  if (hasMoon) {
    planetMat.uniforms.uMoonRadius.value = moonRadius;
    const moonPts = [];
    for (let s = 0; s <= 96; s++) moonPts.push(keplerPosition3D(moonOrbitR, moonEcc, (s / 96) * Math.PI * 2, moonInc, moonAsc, moonPeri, new THREE.Vector3()));
    const moonOrbitMat = new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.34 });
    extraMats.push(moonOrbitMat);
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(moonPts), moonOrbitMat));

    const moonTintColor = primaryMoonSpec ? new THREE.Color(primaryMoonSpec.color || 0xd1d5db) : new THREE.Color(0xffffff);
    moonMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERTEX_SHADER,
      fragmentShader: MOON_FRAGMENT_SHADER,
      uniforms: {
        uOpacity: { value: 1.0 }, uSunDir: { value: sunDir }, uMoonMap: { value: getAssetTexture('planet_moon') },
        uTint: { value: moonTintColor },
        uRayTrace: { value: state.rayTraceEnabled ? 1.0 : 0.0 }, uEarthWorldPos: { value: new THREE.Vector3(0, 0, 0) }, uEarthRadius: { value: 7.2 }
      },
      transparent: false
    });
    moonMat.userData.opaqueAtRest = true;
    moon = new THREE.Mesh(new THREE.SphereGeometry(moonRadius, 36, 36), moonMat);
    group.add(moon);
    materials.push(moonMat);
    baseOpacities.push(1.0);
  }

  function latLonToVec3(latDeg, lonDeg, radius) {
    const phi = (90 - latDeg) * (Math.PI / 180), theta = (lonDeg + 180) * (Math.PI / 180);
    return new THREE.Vector3(-radius * Math.sin(phi) * Math.cos(theta), radius * Math.cos(phi), radius * Math.sin(phi) * Math.sin(theta));
  }

  const realExoSys = (!isSolarSystemBranch(state) && !isBlackHoleBranch(state)) ? getRealExoSystemSpec(seedStr, sc, state) : null;
  const realExoPl = realExoSys ? (realExoSys.planetsList[state.branch.planet] || realExoSys.planetsList[0]) : null;
  const pName = solarP ? solarP.shortName : (realExoPl ? realExoPl.name : sc.shortName);
  const exoSites = (solarP && solarP.key === 'mars') ? [
    { name: '火星 • 奧林帕斯山 Olympus Mons (+21.9 km)', type: '太陽系最高盾狀火山 • 模擬地形 (依 MOLA 校正)', lat: 18.65, lon: -133.8, desc: '太陽系已知最高火山與行星表面最大高差構造（高出火星基準面 21.9 km，底部直徑逾 600 km）。點擊降落進入依 NASA MOLA 尺度校正之程序化 3D 地貌模擬。', metrics: { '海拔高度': '+21,900 m (聖母峰 2.5×)', '火星座標': '18.65°N, 133.8°W', '重力': '0.38 g', '大氣壓': '6 mbar CO₂' } },
    { name: '火星 • 水手號峽谷 Valles Marineris (-7 km)', type: '全長 4,000 km 裂谷 • 模擬地形', lat: -13.9, lon: -59.2, desc: '橫跨火星赤道逾 4,000 公里、深達 7 公里的巨型構造大峽谷。點擊降落觀測雙側斷層峭壁（程序模擬）。', metrics: { '谷深 / 寬度': '7,000 m / 最寬 200 km', '火星座標': '13.9°S, 59.2°W', '長度': '>4,000 km', '日照強度': '0.43× (586 W/m²)' } }
  ] : [
    { name: `${pName} • 造山高原區 A`, type: realExoPl ? `${realExoPl.type} • 無實證系外衛星` : '高空探測著陸點', lat: 18.0, lon: 115.0, desc: realExoPl ? `${realExoPl.desc} 可下潛檢視地表地形模擬。` : `位於${pName}的劇烈構造隆起高原區，可下降檢視地表模擬地貌。`, metrics: realExoPl ? realExoPl.metrics : (solarP ? solarP.metrics : { '目標': pName }) },
    { name: `${pName} • 赤道峽谷帶 B`, type: '構造斷層探測區', lat: -12.0, lon: 155.0, desc: `沿${pName}赤道延伸的大型裂谷與盆地構造。`, metrics: realExoPl ? realExoPl.metrics : { '相對亮度': solarP ? `${solarP.relFlux}×` : '系外照度', '緯度帶': '南緯 12°', '目標': pName } }
  ];

  const activeSites = isRealEarth ? EARTH_SITES : exoSites;
  const pois = activeSites.map((site, i) => ({ index: i, name: site.name, type: site.type, desc: site.desc, photoKey: (solarP && solarP.photoKey) ? solarP.photoKey : null, localPos: latLonToVec3(site.lat, site.lon, 7.38), parentMesh: planetMesh, metrics: { ...site.metrics } }));
  if (solarP && solarP.moonsCount === 0 && pois[0]) {
    pois[0].metrics['天然衛星'] = '0 顆（實測無天然衛星）';
  }
  if (hasMoon) {
    moonPoi = isRealEarth ? {
      index: -1,
      name: MOON_NASA_DATA.name,
      type: `${MOON_NASA_DATA.type} (→ 降落 L10 寧靜海)`,
      desc: `${MOON_NASA_DATA.desc} 點擊即可降落月球表面（寧靜海 Apollo 11 模擬地形）。`,
      photoKey: MOON_NASA_DATA.photoKey,
      localPos: new THREE.Vector3(),
      isInfoOnly: true,
      focusBranch: 'moon_surface',
      isMoon: true,
      metrics: MOON_NASA_DATA.metrics
    } : {
      index: -1,
      name: primaryMoonSpec.name,
      type: `${primaryMoonSpec.type}（共 ${solarP.moonsCount} 顆衛星）`,
      desc: primaryMoonSpec.desc,
      photoKey: null,
      localPos: new THREE.Vector3(),
      isInfoOnly: true,
      focusBranch: null,
      isMoon: true,
      metrics: primaryMoonSpec.metrics
    };
    pois.push(moonPoi);
  }

  const satGroup = new THREE.Group();
  const satObjs = [];
  const _nadirTmp = new THREE.Vector3();
  const _invPlanetQuat = new THREE.Quaternion();
  const computeNadirStr = (worldLocalVec) => {
    _invPlanetQuat.copy(planetMesh.quaternion).invert();
    _nadirTmp.copy(worldLocalVec).applyMatrix4(satGroup.matrix).applyQuaternion(_invPlanetQuat).normalize();
    const latD = Math.asin(Math.max(-1, Math.min(1, _nadirTmp.y))) * (180 / Math.PI);
    const lonD = (((Math.atan2(_nadirTmp.z, -_nadirTmp.x) * (180 / Math.PI)) - 180 + 540) % 360) - 180;
    const nearTw = Math.abs(latD - 23.6) < 16 && Math.abs(lonD - 121.0) < 18;
    return `${Math.abs(latD).toFixed(1)}°${latD >= 0 ? 'N' : 'S'}, ${Math.abs(lonD).toFixed(1)}°${lonD >= 0 ? 'E' : 'W'}${nearTw ? ' ★台灣鄰空' : ''}`;
  };
  if (isRealEarth) {
    trySyncLiveCelesTrak();
    const deg2rad = Math.PI / 180;
    satGroup.rotation.z = planetMesh.rotation.z;
    satGroup.updateMatrix();
    EARTH_SATELLITES_NORAD.forEach((sat) => {
      const incR = sat.inc * deg2rad, raanR = sat.raan * deg2rad, argpR = sat.argp * deg2rad;
      const pts = [];
      for (let k = 0; k <= 96; k++) pts.push(keplerPosition3D(sat.rVis, sat.e, (k / 96) * Math.PI * 2, incR, raanR, argpR, new THREE.Vector3()));
      const colHex = new THREE.Color(sat.color);
      const oMat = new THREE.LineBasicMaterial({ color: colHex, transparent: true, opacity: sat.id === 'iss' || sat.id === 'f5' ? 0.52 : 0.28, depthWrite: false });
      extraMats.push(oMat);
      satGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), oMat));

      const sNode = new THREE.Group();
      const glowMat = new THREE.SpriteMaterial({ map: GLOW_TEX, color: colHex, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false });
      extraMats.push(glowMat);
      const sGlow = new THREE.Sprite(glowMat);
      const gScale = (sat.id === 'iss' || sat.id === 'tiangong') ? 0.72 : 0.52;
      sGlow.scale.set(gScale, gScale, 1);
      sNode.add(sGlow);

      const bodyMat = new THREE.MeshBasicMaterial({ color: colHex, transparent: false, opacity: 1.0 });
      bodyMat.userData.opaqueAtRest = true;
      extraMats.push(bodyMat);
      sNode.add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.06), bodyMat));
      satGroup.add(sNode);

      const epochMs = Date.parse(sat.epoch + 'Z') || Date.UTC(2026, 11, 5, 0, 0, 0);
      const elapsedDays = (curMs - epochMs) / 86400000;
      const startM = (((sat.M0 * deg2rad) + elapsedDays * sat.mm * Math.PI * 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const initPos = keplerPosition3D(sat.rVis, sat.e, solveKeplerE(startM, sat.e), incR, raanR, argpR, new THREE.Vector3());
      sNode.position.copy(initPos);

      const canInspectL11 = sat.id === 'iss' || sat.id === 'hubble';
      const satPoi = {
        index: -10 - sat.catnr,
        name: `🛰 ${sat.name}`,
        type: canInspectL11 ? `NORAD #${sat.catnr} • ${sat.altKm.toLocaleString()} km (→ 1:1 太空載具 L11)` : `NORAD #${sat.catnr} • ${sat.altKm.toLocaleString()} km`,
        desc: sat.desc,
        localPos: initPos.clone().add(new THREE.Vector3(0, 0.35, 0)),
        isInfoOnly: true, isMoon: false, isSatellite: true, satId: sat.id, satData: sat,
        focusBranch: canInspectL11 ? 'spacecraft' : null,
        photoKey: sat.id === 'iss' ? 'iss' : sat.id === 'hubble' ? 'hubble' : null,
        metrics: {
          'NORAD 編號': `#${sat.catnr}`,
          '推算星下點 (GMST)': computeNadirStr(initPos),
          '軌道 / 傾角': `${sat.altKm.toLocaleString()} km / ${sat.inc.toFixed(1)}°`,
          '週期 / 速度': `${sat.periodMin.toFixed(1)} 分 / ${sat.vKms} km/s`
        }
      };
      pois.push(satPoi);
      satObjs.push({
        sat, node: sNode, poi: satPoi, incR, raanR, argpR,
        meanAnomaly: startM, radPerSimSec: (sat.mm * Math.PI * 2) / 86400
      });
    });
    satGroup.visible = state.showSatellites;
    group.add(satGroup);
  }

  const moonPos = new THREE.Vector3();
  const _satTmp = new THREE.Vector3();
  let moonMeanAnomaly = 0.42;
  if (hasMoon) {
    const mInfo = bInfoL4 || getMoonPhaseInfoFromJ2k(curJ2k);
    const sunAz = Math.atan2(-sunDir.z, sunDir.x);
    const initMoonPhaseRad = isRealEarth
      ? (sunAz + mInfo.phaseFrac * Math.PI * 2)
      : ((curJ2k / Math.abs(moonPeriodDays)) * Math.PI * 2 * Math.sign(moonPeriodDays));
    moonMeanAnomaly = ((initMoonPhaseRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    keplerPosition3D(moonOrbitR, moonEcc, solveKeplerE(moonMeanAnomaly, moonEcc), moonInc, moonAsc, moonPeri, moonPos);
    moon.position.copy(moonPos);
    moon.lookAt(0, 0, 0);
    planetMat.uniforms.uMoonWorldPos.value.copy(moonPos);
    if (moonPoi) moonPoi.localPos.set(moonPos.x, moonPos.y + moonRadius + 0.45, moonPos.z);
  }

  const pinMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: false, opacity: 1.0 });
  pinMat.userData.opaqueAtRest = true;
  const customPin = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), pinMat);
  customPin.visible = false;
  planetMesh.add(customPin);
  extraMats.push(pinMat);

  function syncCustomPin() {
    if (isRealEarth && state.customEarthTarget) {
      customPin.visible = true;
      customPin.position.copy(latLonToVec3(state.customEarthTarget.lat, state.customEarthTarget.lon, 7.34));
    } else {
      customPin.visible = false;
    }
  }
  syncCustomPin();

  const rotHoursL4 = solarP ? (solarP.rotHours || 23.9345) : 24.0;
  const radPerSecL4 = (Math.PI * 2) / (Math.abs(rotHoursL4) * 3600) * Math.sign(rotHoursL4);
  for (const m of extraMats) {
    materials.push(m);
    baseOpacities.push(m.opacity);
  }

  return {
    group,
    pois,
    planetMesh,
    cloudMesh,
    moonMesh: moon,
    moonPos,
    sunDir,
    syncCustomPin,
    materials,
    baseOpacities,
    disposeExtra() {
      dummyTex.dispose();
      ownedTextures.forEach((t) => t.dispose());
    },
    update(dt) {
      const simSecDelta = dt * state.timeMultiplier;
      const cloudFlowDt = dt * (0.45 + Math.min(4.0, Math.log10(Math.max(1, state.timeMultiplier)) * 0.45));
      planetMat.uniforms.uTime.value += cloudFlowDt;
      if (cloudMat && cloudMesh) {
        cloudMat.uniforms.uTime.value += cloudFlowDt;
        cloudMesh.rotation.y = planetMesh.rotation.y + cloudMat.uniforms.uTime.value * 0.014;
      }
      planetMesh.rotation.y += simSecDelta * radPerSecL4;
      invQuat.copy(planetMesh.quaternion).invert();
      localSunVec.copy(sunDir).applyQuaternion(invQuat).normalize();
      planetMat.uniforms.uLocalSun.value.copy(localSunVec);

      const rtVal = state.rayTraceEnabled ? 1.0 : 0.0;
      planetMat.uniforms.uRayTrace.value = rtVal;

      if (hasMoon && moon && moonMat) {
        const moonDaysDelta = simSecDelta / 86400;
        moonMeanAnomaly = (((moonMeanAnomaly + (moonDaysDelta / moonPeriodDays) * Math.PI * 2) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        keplerPosition3D(moonOrbitR, moonEcc, solveKeplerE(moonMeanAnomaly, moonEcc), moonInc, moonAsc, moonPeri, moonPos);
        moon.position.copy(moonPos);
        moon.lookAt(0, 0, 0);

        moonMat.uniforms.uRayTrace.value = rtVal;
        planetMat.uniforms.uMoonWorldPos.value.copy(moonPos).multiplyScalar(group.scale.x).add(group.position);
        planetMat.uniforms.uMoonRadius.value = moonRadius * group.scale.x;
        moonMat.uniforms.uEarthWorldPos.value.copy(group.position);
        moonMat.uniforms.uEarthRadius.value = 7.2 * group.scale.x;
        if (moonPoi) moonPoi.localPos.set(moonPos.x, moonPos.y + moonRadius + 0.45, moonPos.z);
      }

      if (isRealEarth) {
        satGroup.visible = state.showSatellites;
        if (state.showSatellites) {
          for (const s of satObjs) {
            s.meanAnomaly = (s.meanAnomaly + simSecDelta * s.radPerSimSec) % (Math.PI * 2);
            keplerPosition3D(s.sat.rVis, s.sat.e, solveKeplerE(s.meanAnomaly, s.sat.e), s.incR, s.raanR, s.argpR, _satTmp);
            s.node.position.copy(_satTmp);
            s.node.lookAt(0, 0, 0);
            s.poi.localPos.set(_satTmp.x, _satTmp.y + 0.35, _satTmp.z);
            s.poi.metrics['推算星下點 (GMST)'] = computeNadirStr(_satTmp);
          }
        }
      }
    }
  };
}

export function buildOceanPlaneLayer(seedStr, mode, state) {
  const group = new THREE.Group();
  const rand = mulberry32(hashString(seedStr + (mode === 0 ? ':L8' : ':L9')));
  const solarP = getActiveSolarPlanet(state);
  const sc = getActiveSupercluster(state);
  const realExoSys = (!isSolarSystemBranch(state) && !isBlackHoleBranch(state)) ? getRealExoSystemSpec(seedStr, sc, state) : null;
  const realExoPl = realExoSys ? (realExoSys.planetsList[state.branch.planet] || realExoSys.planetsList[0]) : null;
  const targetLabel = isRealEarthBranch(state)
    ? ((state.customEarthTarget && state.customEarthTarget.label) || (getActiveEarthSite(state)?.shortName || '台灣本島'))
    : (solarP ? solarP.shortName : (realExoPl ? realExoPl.name : sc.shortName));
  const pal = (solarP && solarP.l4Palette) ? solarP.l4Palette : sc.exoPalette;
  const geo = new THREE.PlaneGeometry(54, 54, 48, 48);
  if (mode === 0) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, -(pos.getX(i) * pos.getX(i) + pos.getY(i) * pos.getY(i)) * 0.009);
    geo.computeVertexNormals();
  }
  const pois = [
    {
      index: 0,
      isInfoOnly: true,
      name: mode === 0 ? `${targetLabel} • 近地軌道俯瞰` : `${targetLabel} • 平流層低空區域`,
      type: mode === 0 ? 'L8 近地軌道視界 (~10,000 km) • 點擊深入' : 'L9 區域空域視界 (~1,580 km) • 下潛至 L10 地表',
      desc: mode === 0
        ? `從高空俯瞰 ${targetLabel} 所屬行星曲率弧線、對流雲系鋒面與大氣散射邊緣。繼續滾輪下潛將穿過平流層進入 L9 區域空域與 L10 實景地形。`
        : `進入 ${targetLabel} 上空平流層區域視野，已清晰辨識海岸／山脊輪廓與區域氣流，再向下推進即降落 L10 地表 3D 實景。`,
      localPos: new THREE.Vector3(0, mode === 0 ? 1.2 : 0.8, 0),
      metrics: mode === 0
        ? { '觀測目標': targetLabel, '軌道尺度': '~10,000 km', '大氣厚度': solarP && solarP.key === 'mars' ? '稀薄 CO₂' : '對流層 / 平流層', '下一層級': 'L9 低空區域空域' }
        : { '著陸區域': targetLabel, '巡航高度': '~1,580 km', '雲底能見度': '高空清澈 / 雲帶', '下一層級': 'L10 地表 3D 實景' }
    }
  ];

  if (isRealEarthBranch(state)) {
    let satTex;
    if (state.customEarthTarget) {
      const { lat, lon } = state.customEarthTarget;
      satTex = requestGlobalEarthSatTexture(lat, lon, mode === 0 ? 5 : 8, mode === 0 ? 18 : 4.2);
    } else {
      const site = getActiveEarthSite(state);
      let satKey = 'taiwan_orbital';
      if (mode === 1 && site && site.id === 'taiwan') satKey = 'taiwan_sat';
      else if (site && site.id === 'giza') satKey = 'wonder_giza';
      else if (site && site.id === 'machu') satKey = 'wonder_machu';
      else if (site && site.id === 'taj') satKey = 'wonder_taj';
      else if (site && site.id === 'colosseum') satKey = 'wonder_colosseum';
      satTex = getAssetTexture(satKey);
    }
    const mat = new THREE.ShaderMaterial({
      vertexShader: OCEAN_VERTEX_SHADER,
      fragmentShader: REAL_ORBITAL_SAT_FRAGMENT_SHADER,
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 1.0 }, uMode: { value: mode }, uSatMap: { value: satTex } },
      side: THREE.DoubleSide, transparent: true, depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI * 0.5;
    group.add(mesh);
    return { group, pois, materials: [mat], baseOpacities: [1.0], update(dt, elapsed) { mat.uniforms.uTime.value = elapsed; } };
  }
  const mat = new THREE.ShaderMaterial({
    vertexShader: OCEAN_VERTEX_SHADER,
    fragmentShader: OCEAN_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 }, uSeed: { value: rand() * 50.0 }, uOpacity: { value: 1.0 }, uMode: { value: mode },
      uOceanDeep: { value: new THREE.Vector3(...pal.oceanDeep) }, uOceanMid: { value: new THREE.Vector3(...pal.oceanMid) },
      uShallow: { value: new THREE.Vector3(...pal.shallow) }, uAtmoColor: { value: new THREE.Vector3(...pal.atmo) }
    },
    side: THREE.DoubleSide, transparent: true, depthWrite: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI * 0.5;
  group.add(mesh);
  return { group, pois, materials: [mat], baseOpacities: [1.0], update(dt, elapsed) { mat.uniforms.uTime.value = elapsed; } };
}


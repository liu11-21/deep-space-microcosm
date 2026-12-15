// Planetary Surface & 3D World Wonder layer builders (L10)
import {
  OBLIQUITY_J2000_RAD,
  hashString,
  mulberry32,
  solveKeplerE,
  keplerPosition3D,
  ProceduralNoise,
  blackbodyColor,
  raDecToEclipticVec3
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
  S_STARS_DATA,
  REAL_EXOPLANET_SYSTEMS,
  SPACECRAFT_SCALE_DATA,
  MICRO_SCALE_DATA
} from './data.js';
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

export function buildL7WorldWonder(site) {
  const group = new THREE.Group();
  const materials = [], ownedTextures = [], pickTargets = [];
  function regMat(m) { m.transparent = true; materials.push(m); return m; }
  group.add(new THREE.HemisphereLight(0xfff6e5, 0x3b332a, 0.92));

  const satKeyMap = { giza: 'wonder_giza', machu: 'wonder_machu', taj: 'wonder_taj', colosseum: 'wonder_colosseum' };
  const satTex = getAssetTexture(satKeyMap[site.id] || 'wonder_giza');

  const isMachu = site.id === 'machu';
  const grid = isMachu ? 128 : 32, planeW = 40;
  const groundGeo = new THREE.PlaneGeometry(planeW, planeW, grid, grid);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = regMat(new THREE.ShaderMaterial({
    vertexShader: WONDER_SAT_GROUND_VS,
    fragmentShader: WONDER_SAT_GROUND_FS,
    uniforms: { uSatMap: { value: satTex }, uOpacity: { value: 1.0 }, uShadeStrength: { value: isMachu ? 0.42 : 0.10 } },
    side: THREE.DoubleSide,
    transparent: false
  }));
  groundMat.transparent = false;
  groundMat.userData.opaqueAtRest = true;
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.userData = {
    part: `${site.shortName} • 真實衛星正射影像`,
    detail: isMachu ? 'AWS SRTM 真實高程 (1,855–2,728 m) + Esri 衛星航照' : 'Esri World Imagery 真實高解析衛星航照 + 右下地面實拍'
  };
  group.add(groundMesh);
  pickTargets.push(groundMesh);

  const ringMat = regMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.72, depthWrite: false }));
  const ringOuter = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.85, 64), ringMat);
  ringOuter.rotation.x = -Math.PI / 2;
  const targetOffsets = { giza: [7.5, 0.08, -8.6], machu: [0.0, 0.35, 0.0], taj: [-0.6, 0.08, -8.8], colosseum: [0.6, 0.08, -0.2] };
  const [rx, ry, rz] = targetOffsets[site.id] || [0, 0.08, 0];
  ringOuter.position.set(rx, ry, rz);
  group.add(ringOuter);

  if (isMachu) {
    decodeDemAsset('machu_dem', (dem) => {
      const pos = groundGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i);
        const u = (x / planeW) + 0.5, v = (z / planeW) + 0.5;
        const px = Math.max(0, Math.min(dem.width - 1, Math.round(u * (dem.width - 1))));
        const py = Math.max(0, Math.min(dem.height - 1, Math.round(v * (dem.height - 1))));
        const hNorm = dem.data[py * dem.width + px] / 255.0;
        pos.setY(i, (hNorm - 0.45) * 9.5);
      }
      pos.needsUpdate = true;
      groundGeo.computeVertexNormals();
      const cPx = Math.round(0.5 * (dem.width - 1)), cPy = Math.round(0.5 * (dem.height - 1));
      const centerY = ((dem.data[cPy * dem.width + cPx] / 255.0) - 0.45) * 9.5;
      ringOuter.position.y = centerY + 0.35;
    });
  } else if (site.id === 'giza') {
    const stoneMat = regMat(new THREE.MeshStandardMaterial({ color: 0xd9be8c, roughness: 0.85, metalness: 0.05 }));
    const pyrSpecs = [
      { r: 2.35, h: 2.15, pos: [7.5, -8.6], label: '胡夫大金字塔 (原高 146.6 m)' },
      { r: 2.1, h: 1.95, pos: [-0.8, 0.2], label: '卡夫拉金字塔 (高 136.4 m)' },
      { r: 1.15, h: 1.05, pos: [-8.4, 8.6], label: '孟卡拉金字塔 (高 65 m)' }
    ];
    pyrSpecs.forEach((p) => {
      const mesh = new THREE.Mesh(new THREE.ConeGeometry(p.r, p.h, 4), stoneMat);
      mesh.rotation.y = Math.PI * 0.25;
      mesh.position.set(p.pos[0], p.h * 0.5, p.pos[1]);
      mesh.userData = { part: p.label, detail: 'Esri 正射腳印疊加 3D 石灰岩角錐體積模型' };
      group.add(mesh);
      pickTargets.push(mesh);
    });
  } else if (site.id === 'taj') {
    const marbleMat = regMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.08 }));
    const tajGrp = new THREE.Group();
    tajGrp.position.set(rx, 0, rz);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.32, 3.4), marbleMat);
    plinth.position.y = 0.16;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.2, 1.1, 8), marbleMat);
    body.position.y = 0.87;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.82, 24, 18), marbleMat);
    dome.scale.set(1, 1.18, 1);
    dome.position.y = 1.82;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.52, 8), regMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 })));
    finial.position.y = 2.95;
    tajGrp.add(plinth, body, dome, finial);
    [[-1.45, -1.45], [1.45, -1.45], [-1.45, 1.45], [1.45, 1.45]].forEach(([mx, mz]) => {
      const mnr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 1.75, 12), marbleMat);
      mnr.position.set(mx, 1.04, mz);
      tajGrp.add(mnr);
    });
    tajGrp.traverse((o) => { if (o.isMesh) { o.userData = { part: '泰姬瑪哈陵白色大理石主殿與四隅喚拜塔', detail: '莫臥兒對稱穹頂 3D 建築量體 (高 73 m)' }; pickTargets.push(o); } });
    group.add(tajGrp);
  } else if (site.id === 'colosseum') {
    const travMat = regMat(new THREE.MeshStandardMaterial({ color: 0xd6c3a5, roughness: 0.78, metalness: 0.05, side: THREE.DoubleSide }));
    const colGrp = new THREE.Group();
    colGrp.position.set(rx, 0, rz);
    const outerWall = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.65, 1.25, 36, 1, true), travMat);
    outerWall.position.y = 0.625;
    const innerWall = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.92, 32, 1, true), travMat);
    innerWall.position.y = 0.46;
    const tierRing = new THREE.Mesh(new THREE.RingGeometry(1.78, 2.55, 36), travMat);
    tierRing.rotation.x = -Math.PI * 0.5;
    tierRing.position.y = 0.92;
    colGrp.add(outerWall, innerWall, tierRing);
    colGrp.scale.set(1.22, 1.0, 0.96);
    colGrp.rotation.y = 0.35;
    colGrp.traverse((o) => { if (o.isMesh) { o.userData = { part: '羅馬競技場 3D 橢圓石灰華看台', detail: '長軸 189 m × 短軸 156 m 橢圓環形立體結構' }; pickTargets.push(o); } });
    group.add(colGrp);
  }

  return {
    group,
    pois: [],
    pickTargets,
    isWonder: true,
    siteInfo: site,
    materials,
    baseOpacities: materials.map((_, idx) => idx === 1 ? 0.72 : 1.0),
    setContour() {},
    disposeExtra() { ownedTextures.forEach((t) => t.dispose()); },
    sampleTelemetryAt(hitObj) {
      const ud = (hitObj && hitObj.userData) || {};
      return { '奇景名稱': site.shortName, '影像模式': ud.part || site.name, '圖資說明': ud.detail || site.type, '地理座標': site.metrics['地理座標'] };
    },
    update(dt, elapsed) {
      group.rotation.y += dt * 0.03;
      ringOuter.scale.setScalar(1.0 + Math.sin(elapsed * 2.2) * 0.06);
    }
  };
}

export function buildL7Surface(seedStr, state, onLiveStatusChange) {
  const isMoonLanding = isRealEarthBranch(state) && state.branch.focusMode === 'moon_surface';
  const isCustomEarth = !isMoonLanding && isRealEarthBranch(state) && !!state.customEarthTarget;
  if (!isMoonLanding && !isCustomEarth && isWorldWonderBranch(state)) {
    const site = getActiveEarthSite(state);
    if (site) return buildL7WorldWonder(site);
  }
  const group = new THREE.Group();
  const seedInt = hashString(seedStr + ':L7'), noise = new ProceduralNoise(seedInt), rand = mulberry32(seedInt);
  const solarP = getActiveSolarPlanet(state);
  const isMars = !isMoonLanding && solarP && solarP.key === 'mars';
  const pal = isMoonLanding
    ? { oceanDeep: [0.09, 0.095, 0.11], shallow: [0.16, 0.165, 0.18], landA: [0.22, 0.23, 0.25], landB: [0.62, 0.63, 0.65], atmo: [0.05, 0.06, 0.08] }
    : ((solarP && solarP.l4Palette) ? solarP.l4Palette : getActiveSupercluster(state).exoPalette);
  const isTaiwan = !isMoonLanding && !isCustomEarth && isRealTaiwanBranch(state);
  const useRealSat = isTaiwan || isCustomEarth;
  const gridRes = window.innerWidth < 768 ? 112 : 160, planeSize = 36;
  const geo = new THREE.PlaneGeometry(planeSize, planeSize, gridRes, gridRes);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, count = pos.count;
  const elevations = new Float32Array(count), slopes = new Float32Array(count);
  let maxPeakMeters = isTaiwan ? 3952 : (isMars ? (state.branch.site === 1 ? 7000 : 21900) : (isMoonLanding ? 4800 : Math.round(3100 + rand() * 2400)));
  const baseLat = isCustomEarth ? state.customEarthTarget.lat : (isTaiwan ? 23.62 : (isMoonLanding ? 0.674 : (isMars ? (state.branch.site === 1 ? -13.9 : 18.65) : ((rand() - 0.5) * 90))));
  const baseLon = isCustomEarth ? state.customEarthTarget.lon : (isTaiwan ? 120.95 : (isMoonLanding ? 23.473 : (isMars ? (state.branch.site === 1 ? -59.2 : -133.8) : ((rand() - 0.5) * 300))));
  let satSourceLabel = isTaiwan ? 'Esri 衛星 + SRTM (離線)' : (isMoonLanding ? '程序模擬 (依 LRO 尺度校正)' : (isMars ? '程序模擬 (依 MOLA 尺度校正)' : (isCustomEarth ? 'NASA Blue Marble (載入高清圖磚中)' : '系外地形模擬')));

  const dummyTex = new THREE.DataTexture(new Uint8Array([15, 45, 78, 255]), 1, 1, THREE.RGBAFormat);
  dummyTex.needsUpdate = true;
  const satTex = isTaiwan
    ? getAssetTexture('taiwan_sat')
    : (isCustomEarth
      ? requestGlobalEarthSatTexture(
          baseLat, baseLon, 9, 2.2,
          () => { satSourceLabel = 'Esri 全球衛星 + SRTM'; if (onLiveStatusChange) onLiveStatusChange(); },
          () => { satSourceLabel = 'NASA Blue Marble (離線)'; if (onLiveStatusChange) onLiveStatusChange(); }
        )
      : dummyTex);

  if (isMoonLanding) {
    // Cratered basalt Maria + highland ejecta rims + central peak
    const craters = [
      { x: 0.0, z: 0.0, r: 0.24, d: 0.55, peak: 0.14 },
      { x: -0.45, z: 0.35, r: 0.18, d: 0.42, peak: 0.0 },
      { x: 0.52, z: -0.42, r: 0.14, d: 0.34, peak: 0.0 },
      { x: 0.28, z: 0.48, r: 0.09, d: 0.26, peak: 0.0 }
    ];
    for (let i = 0; i < count; i++) {
      const nx = pos.getX(i) / (planeSize * 0.5), nz = pos.getZ(i) / (planeSize * 0.5);
      let elev = 0.26 + noise.fbm2D(nx * 5.2, nz * 5.2, 4) * 0.18;
      craters.forEach((cr) => {
        const d = Math.hypot(nx - cr.x, nz - cr.z) / cr.r;
        if (d < 1.35) {
          const rim = Math.exp(-Math.pow((d - 1.0) / 0.14, 2)) * 0.32 * cr.d;
          const bowl = d < 0.95 ? -(1.0 - d * d) * 0.65 * cr.d : 0;
          const cen = d < 0.25 ? (1.0 - d / 0.25) * cr.peak : 0;
          elev += rim + bowl + cen;
        }
      });
      elevations[i] = Math.max(-0.5, elev);
      pos.setY(i, elev * 3.1);
    }
    geo.computeVertexNormals();
    const normAttr = geo.attributes.normal;
    for (let i = 0; i < count; i++) slopes[i] = 1.0 - Math.max(0, Math.min(1, normAttr.getY(i)));
    // Apollo 11 Eagle gold descent stage beacon marker
    const lmMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.88, roughness: 0.2, transparent: true, opacity: 0.98 });
    const lm = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 0.55, 8), lmMat);
    lm.position.set(2.2, 1.05, 1.8);
    group.add(lm);
  } else if (isMars) {
    const isValles = state.branch.site === 1;
    for (let i = 0; i < count; i++) {
      const nx = pos.getX(i) / (planeSize * 0.5), nz = pos.getZ(i) / (planeSize * 0.5);
      const r = Math.hypot(nx, nz);
      let elev = 0.12 + noise.ridge2D(nx * 4.5, nz * 4.5, 4) * 0.16;
      if (isValles) {
        // Valles Marineris E-W tectonic chasm
        const canyonDist = Math.abs(nz + Math.sin(nx * 2.6) * 0.12);
        const chasm = Math.exp(-Math.pow(canyonDist / 0.18, 2)) * 0.95;
        elev = 0.45 + noise.ridge2D(nx * 6, nz * 6, 4) * 0.18 - chasm;
      } else {
        // Olympus Mons 21.9 km shield volcano + summit caldera
        const cone = Math.exp(-Math.pow(r / 0.68, 2)) * 0.95;
        const caldera = r < 0.12 ? -0.22 * (1.0 - r / 0.12) : 0;
        elev = 0.08 + cone + caldera + noise.fbm2D(nx * 5, nz * 5, 4) * 0.08;
      }
      elevations[i] = Math.max(-0.6, elev);
      pos.setY(i, elev * 4.4);
    }
    geo.computeVertexNormals();
    const normAttr = geo.attributes.normal;
    for (let i = 0; i < count; i++) slopes[i] = 1.0 - Math.max(0, Math.min(1, normAttr.getY(i)));
  } else if (!useRealSat) {
    const tiltRad = (rand() - 0.5) * 1.4, cosT = Math.cos(tiltRad), sinT = Math.sin(tiltRad);
    const axisX = 0.26 + rand() * 0.24, axisY = 0.52 + rand() * 0.26;
    for (let i = 0; i < count; i++) {
      const nx = pos.getX(i) / (planeSize * 0.5), nz = pos.getZ(i) / (planeSize * 0.5), u = nx * cosT + nz * sinT, v = -nx * sinT + nz * cosT;
      const uShifted = u - 0.055 * (1.0 - v * v * 1.4);
      const ellipseDist = Math.sqrt(Math.pow(uShifted / axisX, 2) + Math.pow(v / axisY, 2)) + noise.fbm2D(nx * 4.2 + 3.1, nz * 4.2 - 1.7, 4) * 0.085;
      let elev = 0;
      if (ellipseDist < 1.0) {
        const distFromSpine = uShifted - 0.055;
        const asymProfile = distFromSpine >= 0 ? Math.exp(-Math.pow(distFromSpine / 0.14, 1.8)) : Math.exp(-Math.pow(distFromSpine / 0.23, 1.35));
        const nsEnvelope = Math.pow(Math.max(0, 1.0 - Math.pow(v / axisY, 2)), 0.65);
        const coastFade = Math.min(1.0, Math.pow(Math.max(0, 1.0 - ellipseDist), 0.55) * 2.1);
        elev = Math.min(1.0, Math.max(0.005, ((0.35 + noise.ridge2D(nx * 5.4 + 1.4, nz * 5.4 + 2.7, 5) * 0.85) * asymProfile * nsEnvelope + (distFromSpine < -0.05 ? 0.055 : 0.02) * coastFade + noise.fbm2D(nx * 12, nz * 12, 4) * 0.15 * asymProfile) * coastFade));
      } else {
        elev = -Math.min(1.0, (ellipseDist - 1.0) * (uShifted > 0 ? 1.55 : 0.42));
      }
      elevations[i] = elev;
      pos.setY(i, elev > 0 ? Math.pow(elev, 1.18) * 3.7 : elev * 0.25);
    }
    geo.computeVertexNormals();
    const normAttr = geo.attributes.normal;
    for (let i = 0; i < count; i++) slopes[i] = 1.0 - Math.max(0, Math.min(1, normAttr.getY(i)));
  }

  geo.setAttribute('aElevation', new THREE.BufferAttribute(elevations, 1));
  geo.setAttribute('aSlope', new THREE.BufferAttribute(slopes, 1));

  if (isCustomEarth) {
    requestGlobalEarthDem(baseLat, baseLon, 8, 2.2, (dem) => {
      let localMax = 800;
      for (let k = 0; k < dem.meters.length; k++) if (dem.meters[k] > localMax) localMax = dem.meters[k];
      maxPeakMeters = Math.round(localMax);
      const normScale = Math.max(1200, localMax);
      for (let i = 0; i < count; i++) {
        const u = (pos.getX(i) / planeSize) + 0.5, v = (pos.getZ(i) / planeSize) + 0.5;
        const px = Math.max(0, Math.min(dem.width - 1, Math.round(u * (dem.width - 1))));
        const py = Math.max(0, Math.min(dem.height - 1, Math.round(v * (dem.height - 1))));
        const m = dem.meters[py * dem.width + px];
        if (m <= 0) {
          const eNorm = Math.max(-1, m / 3000);
          elevations[i] = eNorm;
          pos.setY(i, eNorm * 0.22);
        } else {
          const eNorm = Math.min(1, m / normScale);
          elevations[i] = eNorm;
          pos.setY(i, Math.pow(eNorm, 1.08) * 3.85);
        }
      }
      pos.needsUpdate = true;
      geo.attributes.aElevation.needsUpdate = true;
      geo.computeVertexNormals();
      const normAttr = geo.attributes.normal;
      for (let i = 0; i < count; i++) slopes[i] = 1.0 - Math.max(0, Math.min(1, normAttr.getY(i)));
      geo.attributes.aSlope.needsUpdate = true;
      satSourceLabel = dem.source === 'AWS SRTM Live DEM' ? 'Esri 全球衛星 + SRTM' : 'NASA Blue Marble + DEM';
    });
  } else if (isTaiwan) {
    decodeDemAsset('taiwan_dem', (dem) => {
      for (let i = 0; i < count; i++) {
        const u = (pos.getX(i) / planeSize) + 0.5, v = (pos.getZ(i) / planeSize) + 0.5;
        const px = Math.max(0, Math.min(dem.width - 1, Math.round(u * (dem.width - 1))));
        const py = Math.max(0, Math.min(dem.height - 1, Math.round(v * (dem.height - 1))));
        const raw = dem.data[py * dem.width + px];
        let elev = 0;
        if (raw <= 15) {
          elev = -((15 - raw) / 15.0);
          pos.setY(i, elev * 0.22);
        } else {
          elev = (raw - 16) / 239.0;
          pos.setY(i, Math.pow(elev, 1.08) * 3.85);
        }
        elevations[i] = elev;
      }
      pos.needsUpdate = true;
      geo.attributes.aElevation.needsUpdate = true;
      geo.computeVertexNormals();
      const normAttr = geo.attributes.normal;
      for (let i = 0; i < count; i++) slopes[i] = 1.0 - Math.max(0, Math.min(1, normAttr.getY(i)));
      geo.attributes.aSlope.needsUpdate = true;
    });
  }

  const terrainMat = new THREE.ShaderMaterial({
    vertexShader: TERRAIN_VERTEX_SHADER,
    fragmentShader: TERRAIN_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 }, uOpacity: { value: 1.0 }, uContour: { value: 0.0 },
      uUseRealSat: { value: useRealSat ? 1.0 : 0.0 }, uRayTrace: { value: state.rayTraceEnabled ? 1.0 : 0.0 },
      uSkyHorizon: { value: new THREE.Color(0x5294cf) }, uSatMap: { value: satTex },
      uOceanDeep: { value: new THREE.Vector3(...pal.oceanDeep) }, uShallow: { value: new THREE.Vector3(...pal.shallow) },
      uLandA: { value: new THREE.Vector3(...pal.landA) }, uLandB: { value: new THREE.Vector3(...pal.landB) },
      uAtmoColor: { value: new THREE.Vector3(...pal.atmo) }
    },
    side: THREE.DoubleSide,
    transparent: false
  });
  terrainMat.userData.opaqueAtRest = true;
  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  group.add(terrainMesh);
  const l7Mats = [terrainMat];
  if (useRealSat) {
    const seaSkirtMat = new THREE.MeshBasicMaterial({ color: 0x0d2c4a, transparent: true, opacity: 0.92, depthWrite: false });
    const seaSkirt = new THREE.Mesh(new THREE.RingGeometry(15.5, 95, 64), seaSkirtMat);
    seaSkirt.rotation.x = -Math.PI / 2;
    seaSkirt.position.y = -0.18;
    group.add(seaSkirt);
    l7Mats.push(seaSkirtMat);
  }
  return {
    group,
    pois: [],
    terrainMesh,
    isWonder: false,
    maxPeakMeters,
    planeSize,
    materials: l7Mats,
    baseOpacities: l7Mats.map((_, idx) => idx === 0 ? 1.0 : 0.92),
    disposeExtra() { dummyTex.dispose(); },
    setContour(enabled) { terrainMat.uniforms.uContour.value = enabled ? 1.0 : 0.0; },
    sampleTelemetryAt(localPt) {
      const y = localPt.y;
      const scaleM = isTaiwan ? 4000 : Math.max(1200, maxPeakMeters);
      const meters = isMoonLanding
        ? Math.round((y / 3.1) * maxPeakMeters)
        : (isMars
          ? Math.round((y / 4.4) * (state.branch.site === 1 ? -7000 : 21900))
          : (useRealSat
            ? Math.round(y > 0 ? Math.pow(y / 3.85, 1 / 1.08) * scaleM : (y / 0.22) * 3000)
            : Math.round((y > 0 ? Math.pow(y / 3.7, 1 / 1.18) : y / 0.25) * maxPeakMeters)));
      const latSpan = isCustomEarth ? 1.1 : 1.98;
      const lonSpan = isCustomEarth ? 1.1 / Math.max(0.25, Math.cos(baseLat * Math.PI / 180)) : 2.18;
      const latVal = baseLat - (localPt.z / (planeSize * 0.5)) * latSpan;
      const lonVal = baseLon + (localPt.x / (planeSize * 0.5)) * lonSpan;
      const coordLabel = isMoonLanding ? '月球座標' : (isMars ? '火星座標' : (useRealSat ? '地理座標' : '系外座標'));
      const altLabel = isMoonLanding ? '模擬高程 (LRO 尺度)' : (isMars ? '模擬高程 (MOLA 尺度)' : (useRealSat ? 'SRTM 海拔' : '模擬高程'));
      let biome = '高海拔裸岩帶';
      if (isMoonLanding) {
        if (meters > 1800) biome = '環形山噴發緣壁';
        else if (meters > 450) biome = '玄武岩月海丘陵';
        else if (meters > -400) biome = '寧靜海玄武岩平原';
        else biome = '撞擊坑內凹盆底';
      } else if (isMars) {
        if (meters > 12000) biome = '奧林帕斯山火山斜坡';
        else if (meters > 2500) biome = '玄武岩高原熔岩區';
        else if (meters > -1500) biome = '氧化鐵礫石平原';
        else biome = '水手號峽谷裂谷底';
      } else {
        biome = useRealSat ? '深海海盆' : '系外深海盆地';
        if (meters > 3200) biome = useRealSat ? '高山寒原 / 主脊' : '冰岩高峰脊';
        else if (meters > 1800) biome = useRealSat ? '高山山地帶' : '高海拔裸岩帶';
        else if (meters > 550) biome = useRealSat ? '丘陵與山地' : '中海拔丘陵帶';
        else if (meters > 15) biome = useRealSat ? '平原 / 盆地 / 台地' : '沿岸台地';
        else if (meters > -180) biome = '大陸棚淺海';
      }
      return {
        [coordLabel]: `${Math.abs(latVal).toFixed(2)}°${latVal >= 0 ? 'N' : 'S'}, ${Math.abs(lonVal).toFixed(2)}°${lonVal >= 0 ? 'E' : 'W'}`,
        [altLabel]: meters >= 0 ? `+${meters.toLocaleString()} m` : `${meters.toLocaleString()} m`,
        '地貌分帶': biome,
        '圖資來源': satSourceLabel
      };
    },
    update(dt, elapsed, skyHorizonCol) {
      terrainMat.uniforms.uTime.value = elapsed;
      terrainMat.uniforms.uRayTrace.value = state.rayTraceEnabled ? 1.0 : 0.0;
      if (skyHorizonCol) terrainMat.uniforms.uSkyHorizon.value.copy(skyHorizonCol);
    }
  };
}


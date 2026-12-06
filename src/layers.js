// ============================================================================
// Procedural & Real-Data Layer Builders (Skybox + L1 through L7)
// ============================================================================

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
import { computePlanetMeanAnomalyRad } from './ephemeris.js';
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

export function getActiveSupercluster(state) {
  return SUPERCLUSTERS[state.branch.sc] || SUPERCLUSTERS[0];
}
export function isLaniakeaBranch(state) {
  return state.branch.sc === 0;
}
export function isMilkyWayBranch(state) {
  return isLaniakeaBranch(state) && state.branch.localGal === 0;
}
export function getActiveLocalGalaxy(state) {
  if (isLaniakeaBranch(state)) return LOCAL_GROUP_GALAXIES[state.branch.localGal] || LOCAL_GROUP_GALAXIES[0];
  if (state.branch.sc === 1) return VIRGO_CLUSTER_GALAXIES[state.branch.localGal] || VIRGO_CLUSTER_GALAXIES[0];
  return null;
}
export function getBlackHoleType(state) {
  if (isMilkyWayBranch(state) && state.branch.galCore === 3) return 'sgra';
  if (state.branch.sc === 1 && state.branch.localGal === 0 && state.branch.galCore === 0) return 'm87';
  if (state.branch.sc === 4 && state.branch.galCore === 0) return 'ngc4889';
  return null;
}
export function isBlackHoleBranch(state) {
  return getBlackHoleType(state) !== null;
}
export function getActiveNearbyStar(state) {
  if (!isMilkyWayBranch(state) || state.branch.galCore !== 0) return null;
  return NEARBY_STARS_NEBULAE[state.branch.star] || NEARBY_STARS_NEBULAE[0];
}
export function isSolarSystemBranch(state) {
  return isMilkyWayBranch(state) && state.branch.galCore === 0 && state.branch.star === 0;
}
export function getActiveSolarPlanet(state) {
  return isSolarSystemBranch(state) ? (SOLAR_SYSTEM_DATA[state.branch.planet] || SOLAR_SYSTEM_DATA[0]) : null;
}
export function isRealEarthBranch(state) {
  return isSolarSystemBranch(state) && state.branch.planet === 0;
}
export function getActiveEarthSite(state) {
  return isRealEarthBranch(state) ? (EARTH_SITES[state.branch.site] || EARTH_SITES[0]) : null;
}
export function isRealTaiwanBranch(state) {
  return isRealEarthBranch(state) && state.branch.site === 0;
}
export function isWorldWonderBranch(state) {
  return isRealEarthBranch(state) && state.branch.site >= 1 && state.branch.site < EARTH_SITES.length;
}

export function buildDeepSpaceSkybox(state) {
  const group = new THREE.Group();
  const rand = mulberry32(hashString('NASA-DEEP-FIELD-360'));
  const starCount = window.innerWidth < 768 ? 1800 : 3800;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const starPalette = [
    new THREE.Color(0x9bbcff),
    new THREE.Color(0xcad7ff),
    new THREE.Color(0xf8f7ff),
    new THREE.Color(0xfff4ea),
    new THREE.Color(0xffd2a1),
    new THREE.Color(0xffb56c)
  ];
  const tmpCol = new THREE.Color();
  for (let i = 0; i < starCount; i++) {
    const i3 = i * 3;
    const r = 175 + rand() * 35;
    const theta = rand() * Math.PI * 2;
    const phi = i < starCount * 0.34
      ? Math.PI * 0.5 + (rand() - 0.5) * 0.28 + (rand() - 0.5) * 0.16
      : Math.acos(2 * rand() - 1);
    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = r * Math.cos(phi);
    const z = r * Math.sin(phi) * Math.sin(theta);
    const tilt = 0.56;
    positions[i3] = x;
    positions[i3 + 1] = y * Math.cos(tilt) - z * Math.sin(tilt);
    positions[i3 + 2] = y * Math.sin(tilt) + z * Math.cos(tilt);
    tmpCol.copy(starPalette[Math.floor(rand() * starPalette.length)]).multiplyScalar(0.22 + Math.pow(rand(), 2.8) * 0.95);
    colors[i3] = tmpCol.r;
    colors[i3 + 1] = tmpCol.g;
    colors[i3 + 2] = tmpCol.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 1.35, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.92,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  group.add(new THREE.Points(geo, mat));

  // 12 Zodiac Constellations on the Ecliptic Celestial Sphere
  const zodiacGroup = new THREE.Group();
  const Z_RAD = 155;
  const ecRingPts = [];
  for (let s = 0; s <= 180; s++) {
    const a = (s / 180) * Math.PI * 2;
    ecRingPts.push(new THREE.Vector3(Math.cos(a) * Z_RAD, 0, Math.sin(a) * Z_RAD));
  }
  const ecRingMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.16, depthWrite: false });
  zodiacGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ecRingPts), ecRingMat));

  const zodiacEntries = [];
  ZODIAC_CONSTELLATIONS.forEach((zc) => {
    const starPositions = [];
    const starColors = [];
    const linePositions = [];
    const starVecs = [];
    const centroid = new THREE.Vector3();
    zc.stars.forEach((st) => {
      const v = raDecToEclipticVec3(st.ra, st.dec, Z_RAD);
      starVecs.push(v);
      centroid.add(v);
      starPositions.push(v.x, v.y, v.z);
      const col = blackbodyColor(st.k || 8000, tmpCol).multiplyScalar(Math.max(0.55, 1.35 - st.mag * 0.16));
      starColors.push(col.r, col.g, col.b);
    });
    centroid.divideScalar(Math.max(1, starVecs.length)).normalize().multiplyScalar(Z_RAD);

    zc.edges.forEach(([aIdx, bIdx]) => {
      const a = starVecs[aIdx], b = starVecs[bIdx];
      if (a && b) linePositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    });

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    const lineMat = new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false });
    zodiacGroup.add(new THREE.LineSegments(lineGeo, lineMat));

    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    ptGeo.setAttribute('color', new THREE.Float32BufferAttribute(starColors, 3));
    const ptMat = new THREE.PointsMaterial({ size: 4.4, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });
    zodiacGroup.add(new THREE.Points(ptGeo, ptMat));

    zodiacEntries.push({ data: zc, centroid, lineMat, ptMat });
  });

  group.add(zodiacGroup);

  function updateZodiacAppearance(visAlpha, sunSignIdx, nightSignIdx, selectedIdx) {
    zodiacGroup.visible = state.showZodiac && visAlpha > 0.02;
    if (!zodiacGroup.visible) return;
    ecRingMat.opacity = 0.18 * visAlpha;
    zodiacEntries.forEach((entry, idx) => {
      const isSun = sunSignIdx === idx;
      const isNight = nightSignIdx === idx;
      const isSel = selectedIdx === idx;
      if (isSun) {
        entry.lineMat.color.setHex(0xfbbf24);
        entry.lineMat.opacity = 0.92 * visAlpha;
        entry.ptMat.size = 6.2;
        entry.ptMat.opacity = 1.0 * visAlpha;
      } else if (isNight) {
        entry.lineMat.color.setHex(0x34d399);
        entry.lineMat.opacity = 0.86 * visAlpha;
        entry.ptMat.size = 5.6;
        entry.ptMat.opacity = 0.98 * visAlpha;
      } else if (isSel) {
        entry.lineMat.color.setHex(0x38bdf8);
        entry.lineMat.opacity = 0.88 * visAlpha;
        entry.ptMat.size = 5.6;
        entry.ptMat.opacity = 1.0 * visAlpha;
      } else {
        entry.lineMat.color.setHex(0x60a5fa);
        entry.lineMat.opacity = 0.34 * visAlpha;
        entry.ptMat.size = 4.2;
        entry.ptMat.opacity = 0.88 * visAlpha;
      }
    });
  }

  return { group, mat, zodiacGroup, zodiacEntries, updateZodiacAppearance };
}

export function buildL0CMB(state) {
  const group = new THREE.Group();
  const rand = mulberry32(hashString('NASA-PLANCK-CMB-93GLY'));
  const cmbTex = getAssetTexture('planck_cmb');

  // Inner Planck Cosmic Microwave Background all-sky sphere (PIA16873)
  const cmbGeo = new THREE.SphereGeometry(52, 64, 48);
  const cmbMat = new THREE.MeshBasicMaterial({
    map: cmbTex,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0.72,
    depthWrite: false
  });
  const cmbSphere = new THREE.Mesh(cmbGeo, cmbMat);
  group.add(cmbSphere);

  // Observable Universe particle horizon grid sphere (r = 34 => 930 Gly diameter)
  const wireGeo = new THREE.SphereGeometry(34, 24, 16);
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.14,
    depthWrite: false
  });
  group.add(new THREE.Mesh(wireGeo, wireMat));

  // Isotropic large-scale cosmic web seed envelope inside particle horizon
  const nPts = window.innerWidth < 768 ? 1400 : 2800;
  const pos = new Float32Array(nPts * 3);
  const col = new Float32Array(nPts * 3);
  const cWarm = new THREE.Color(0xfbbf24), cCool = new THREE.Color(0x38bdf8), tc = new THREE.Color();
  for (let i = 0; i < nPts; i++) {
    const r = Math.pow(rand(), 0.45) * 32.5;
    const th = rand() * Math.PI * 2;
    const ph = Math.acos(2 * rand() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.cos(ph);
    pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    tc.lerpColors(cWarm, cCool, rand());
    col[i * 3] = tc.r; col[i * 3 + 1] = tc.g; col[i * 3 + 2] = tc.b;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pMat = new THREE.PointsMaterial({ size: 0.65, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  group.add(new THREE.Points(pGeo, pMat));

  const coreMat = new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0x38bdf8, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const coreSprite = new THREE.Sprite(coreMat);
  coreSprite.scale.set(5.5, 5.5, 1);
  group.add(coreSprite);

  const hudfPos = new THREE.Vector3(10.8, 5.4, 12.2);
  const hudfDir = hudfPos.clone().normalize();
  const hudfMat = new THREE.SpriteMaterial({ map: WARM_GLOW_TEX, color: 0xf59e0b, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });
  const hudfSprite = new THREE.Sprite(hudfMat);
  hudfSprite.position.copy(hudfPos);
  hudfSprite.scale.set(4.5, 4.5, 1);
  group.add(hudfSprite);

  // 3D Hubble eXtreme Deep Field pencil-beam telescope FOV cone + ~320 high-redshift (z > 1..10) galaxies
  const perpU = new THREE.Vector3(0, 1, 0).cross(hudfDir).normalize();
  const perpV = hudfDir.clone().cross(perpU).normalize();
  const conePts = [];
  const nearD = 3.2, farD = 24.5, nearHalf = 0.28, farHalf = 2.65;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const farCorners = corners.map(([cx, cy]) =>
    hudfDir.clone().multiplyScalar(farD).addScaledVector(perpU, cx * farHalf).addScaledVector(perpV, cy * farHalf)
  );
  const nearCorners = corners.map(([cx, cy]) =>
    hudfDir.clone().multiplyScalar(nearD).addScaledVector(perpU, cx * nearHalf).addScaledVector(perpV, cy * nearHalf)
  );
  for (let c = 0; c < 4; c++) {
    const nc = (c + 1) % 4;
    conePts.push(
      nearCorners[c].x, nearCorners[c].y, nearCorners[c].z, farCorners[c].x, farCorners[c].y, farCorners[c].z,
      farCorners[c].x, farCorners[c].y, farCorners[c].z, farCorners[nc].x, farCorners[nc].y, farCorners[nc].z
    );
  }
  const hudfConeMat = new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.55, depthWrite: false });
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(conePts, 3)), hudfConeMat));

  const dfCount = 320;
  const dfPos = new Float32Array(dfCount * 3);
  const dfCol = new Float32Array(dfCount * 3);
  const cRed = new THREE.Color(0xef4444), cAmber = new THREE.Color(0xfbbf24), cBlue = new THREE.Color(0x60a5fa), dCol = new THREE.Color();
  for (let i = 0; i < dfCount; i++) {
    const depth = 9.0 + rand() * 15.5; // galaxies stacked deep inside pencil beam
    const spread = (depth / farD) * farHalf * 0.92;
    const ux = (rand() - 0.5) * 2 * spread;
    const vx = (rand() - 0.5) * 2 * spread;
    const gx = hudfDir.x * depth + perpU.x * ux + perpV.x * vx;
    const gy = hudfDir.y * depth + perpU.y * ux + perpV.y * vx;
    const gz = hudfDir.z * depth + perpU.z * ux + perpV.z * vx;
    dfPos[i * 3] = gx; dfPos[i * 3 + 1] = gy; dfPos[i * 3 + 2] = gz;
    // Higher redshift farther galaxies appear redder/amber
    const zFrac = Math.max(0, Math.min(1, (depth - 9.0) / 15.5));
    if (zFrac > 0.6) dCol.lerpColors(cAmber, cRed, (zFrac - 0.6) / 0.4);
    else dCol.lerpColors(cBlue, cAmber, zFrac / 0.6);
    dfCol[i * 3] = dCol.r; dfCol[i * 3 + 1] = dCol.g; dfCol[i * 3 + 2] = dCol.b;
  }
  const dfGeo = new THREE.BufferGeometry();
  dfGeo.setAttribute('position', new THREE.BufferAttribute(dfPos, 3));
  dfGeo.setAttribute('color', new THREE.BufferAttribute(dfCol, 3));
  const dfMat = new THREE.PointsMaterial({ size: 0.42, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  group.add(new THREE.Points(dfGeo, dfMat));

  const pois = [
    {
      index: 0,
      name: '可觀測宇宙視界 (宇宙網核心入口)',
      type: `直徑 ${COSMIC_HORIZON_DATA.diameterGly} 億光年 • 宇宙年齡 ${COSMIC_HORIZON_DATA.ageGyr} 億年`,
      desc: `依據 NASA / ESA Planck 衛星實測：宇宙年齡 ${COSMIC_HORIZON_DATA.ageGyr} Gyr、哈伯常數 ${COSMIC_HORIZON_DATA.h0KmSMpc} km/s/Mpc，共動直徑約 ${COSMIC_HORIZON_DATA.diameterGly} 億光年（重子物質 ${COSMIC_HORIZON_DATA.ordinaryMatterPct}%、暗物質 ${COSMIC_HORIZON_DATA.darkMatterPct}%、暗能量 ${COSMIC_HORIZON_DATA.darkEnergyPct}%）。`,
      localPos: new THREE.Vector3(0, 0, 0),
      photoKey: 'planck_cmb',
      metrics: { '共動直徑': '930 億光年 (8.8×10²⁶ m)', '估計重子質量': '~1.5 × 10⁵³ kg', 'CMB 均溫': '2.7255 K (±100 μK)', '能量組成': '4.9% 物 / 26.8% DM / 68.3% DE' }
    },
    {
      index: 1,
      name: '哈伯極深空場 (Hubble XDF • 天爐座)',
      type: 'NASA/ESA HST • 點擊進入 3D 深空視場 (z=14.18)',
      desc: '於天爐座 RA 03h32m Dec -27°47′ 微小窄視場累積 200 萬秒曝光，拍攝逾 5,500 座高紅移初期星系。點擊直接潛入 3D 深空視場觀測 JWST 確認最遙遠星系 JADES-GS-z14-0（z = 14.18）。',
      localPos: hudfPos,
      focusBranch: 'hudf',
      photoKey: 'hudf',
      metrics: { '深空回溯': '134.3 億年前 (z=14.18)', '星系數量': '~5,500 座 / 極窄視野', '曝光時間': '約 200 萬秒 (23 天)', '天球座標': '03h32m, -27.8°' }
    }
  ];

  return {
    group,
    pois,
    materials: [cmbMat, wireMat, pMat, coreMat, hudfMat, hudfConeMat, dfMat],
    baseOpacities: [0.72, 0.14, 0.85, 0.9, 0.92, 0.55, 0.95],
    update(dt) {
      cmbSphere.rotation.y += dt * 0.006;
    }
  };
}

export function buildLocalGroup(seedStr, state) {
  const sc = getActiveSupercluster(state);
  const group = new THREE.Group();
  const isVirgo = sc.id === 1;
  const members = isVirgo ? VIRGO_CLUSTER_GALAXIES : LOCAL_GROUP_GALAXIES;
  const rand = mulberry32(hashString(seedStr + ':LOCAL_GROUP:' + sc.id));

  // Background faint intergalactic dust / dwarf halo field
  const bgCount = window.innerWidth < 768 ? 900 : 1800;
  const bgPos = new Float32Array(bgCount * 3);
  const bgCol = new Float32Array(bgCount * 3);
  const c1 = new THREE.Color(isVirgo ? 0xf59e0b : 0x38bdf8), c2 = new THREE.Color(0x818cf8), tc = new THREE.Color();
  for (let i = 0; i < bgCount; i++) {
    const r = 3 + Math.pow(rand(), 0.72) * 30;
    const th = rand() * Math.PI * 2;
    const ph = Math.acos(2 * rand() - 1);
    bgPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    bgPos[i * 3 + 1] = r * Math.cos(ph) * 0.58;
    bgPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    tc.lerpColors(c1, c2, rand()).multiplyScalar(0.55);
    bgCol[i * 3] = tc.r; bgCol[i * 3 + 1] = tc.g; bgCol[i * 3 + 2] = tc.b;
  }
  const bgGeo = new THREE.BufferGeometry();
  bgGeo.setAttribute('position', new THREE.BufferAttribute(bgPos, 3));
  bgGeo.setAttribute('color', new THREE.BufferAttribute(bgCol, 3));
  const bgMat = new THREE.PointsMaterial({ size: 0.45, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
  group.add(new THREE.Points(bgGeo, bgMat));

  // Reference scale ring
  const ringPts = [];
  for (let s = 0; s < 96; s++) {
    const a1 = (s / 96) * Math.PI * 2, a2 = ((s + 1) / 96) * Math.PI * 2;
    ringPts.push(Math.cos(a1) * 18, 0, Math.sin(a1) * 18, Math.cos(a2) * 18, 0, Math.sin(a2) * 18);
  }
  const rGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(ringPts, 3));
  const rMat = new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.28, depthWrite: false });
  group.add(new THREE.LineSegments(rGeo, rMat));

  const extraMats = [];
  const pois = [];

  if (!isLaniakeaBranch(state) && !isVirgo) {
    const primaryCol = sc.nodeColor;
    const cSpriteMat = new THREE.SpriteMaterial({ map: WARM_GLOW_TEX, color: primaryCol, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    extraMats.push(cSpriteMat);
    const sp = new THREE.Sprite(cSpriteMat);
    sp.scale.set(12, 12, 1);
    group.add(sp);
    pois.push({
      index: 0,
      name: sc.galaxyName,
      type: sc.type,
      desc: sc.desc,
      localPos: new THREE.Vector3(0, 0, 0),
      metrics: sc.metrics
    });
  } else {
    members.forEach((m, i) => {
      let pos;
      if (i === 0) {
        pos = new THREE.Vector3(0, 0, 0);
      } else {
        const refMly = isVirgo ? 53.8 : 0.0;
        const deltaDist = isVirgo ? Math.max(4.0, Math.abs(m.distMly - refMly) * 3.5 + 8.0) : (6.5 + Math.log10(1 + m.distMly * 12) * 14.5);
        pos = raDecToEclipticVec3(m.ra, m.dec, deltaDist);
        if (isVirgo) {
          // Spread Virgo galaxies based on sky offset relative to M87
          pos = new THREE.Vector3((m.ra - 12.514) * 120 + (i - 1.5) * 9, (m.dec - 12.391) * 3.2, (m.distMly - 53.8) * 3.5);
        }
      }

      const galNode = new THREE.Group();
      galNode.position.copy(pos);
      const incRad = ((m.incDeg !== undefined ? m.incDeg : 28) * Math.PI) / 180;
      galNode.rotation.set(incRad * 0.65, (i * 0.9) % (Math.PI * 2), incRad * 0.35);

      const radius = Math.max(2.6, Math.min(6.4, Math.sqrt(m.diamKly) * 0.46));
      const isEllip = m.type.includes('E0') || m.type.includes('E2') || m.type.includes('E3') || m.type.includes('S0');
      const isIrreg = m.id === 'lmc' || m.id === 'smc';
      const starCount = window.innerWidth < 768 ? 160 : 280;
      const gPos = new Float32Array(starCount * 3);
      const gCol = new Float32Array(starCount * 3);
      const cCore = new THREE.Color(0xfff1c9);
      const cArm = new THREE.Color(m.nodeColor);
      const gc = new THREE.Color();

      for (let s = 0; s < starCount; s++) {
        const t = rand();
        let gx, gy, gz;
        if (isEllip) {
          const rr = Math.pow(t, 0.72) * radius;
          const th = rand() * Math.PI * 2;
          const ph = Math.acos(2 * rand() - 1);
          gx = rr * Math.sin(ph) * Math.cos(th);
          gy = rr * Math.cos(ph) * 0.74;
          gz = rr * Math.sin(ph) * Math.sin(th) * 0.9;
        } else if (isIrreg) {
          const barLen = radius * (rand() - 0.5) * 1.45;
          const clump = (rand() - 0.5) * radius * 0.65;
          gx = barLen + Math.cos(rand() * 6.28) * radius * 0.25;
          gy = (rand() - 0.5) * radius * 0.28;
          gz = clump * 0.6 + (rand() - 0.5) * radius * 0.4;
        } else {
          const armIdx = s % 2;
          const rr = (0.08 + Math.pow(t, 0.75) * 0.92) * radius;
          const swirl = rr * 1.15 + armIdx * Math.PI + (rand() - 0.5) * (0.55 - 0.15 * t);
          gx = Math.cos(swirl) * rr;
          gy = (rand() - 0.5) * radius * 0.12 * (1 - t * 0.6);
          gz = Math.sin(swirl) * rr;
        }
        gPos[s * 3] = gx; gPos[s * 3 + 1] = gy; gPos[s * 3 + 2] = gz;
        gc.lerpColors(cCore, cArm, Math.min(1, Math.pow(t, 0.55)));
        gCol[s * 3] = gc.r; gCol[s * 3 + 1] = gc.g; gCol[s * 3 + 2] = gc.b;
      }
      const galGeo = new THREE.BufferGeometry();
      galGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
      galGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
      const galPtsMat = new THREE.PointsMaterial({ size: 0.42, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });
      extraMats.push(galPtsMat);
      galNode.add(new THREE.Points(galGeo, galPtsMat));

      const coreGlowMat = new THREE.SpriteMaterial({ map: WARM_GLOW_TEX, color: m.nodeColor, transparent: true, opacity: 0.86, blending: THREE.AdditiveBlending, depthWrite: false });
      extraMats.push(coreGlowMat);
      const coreSp = new THREE.Sprite(coreGlowMat);
      coreSp.scale.set(radius * 1.05, radius * 1.05, 1);
      galNode.add(coreSp);

      if (m.id === 'm87') {
        // M87 5,000 ly relativistic optical/radio plasma jet along incDeg=17 deg
        const jetMat = new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.88, depthWrite: false });
        extraMats.push(jetMat);
        galNode.add(new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, radius * 1.65, radius * 0.55, 0], 3)), jetMat));
      }
      group.add(galNode);

      // Draw infall / motion vector for M31 toward Milky Way
      if (m.id === 'm31') {
        const dirToMw = pos.clone().negate().normalize();
        const arrowPts = [pos.x, pos.y, pos.z, pos.x + dirToMw.x * 8.0, pos.y + dirToMw.y * 8.0, pos.z + dirToMw.z * 8.0];
        const aMat = new THREE.LineBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.7, depthWrite: false });
        extraMats.push(aMat);
        group.add(new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(arrowPts, 3)), aMat));
      }

      pois.push({
        index: i,
        name: m.name,
        type: m.type,
        desc: m.desc,
        localPos: pos.clone(),
        photoKey: m.photoKey || null,
        metrics: m.metrics
      });
    });
  }

  return {
    group,
    pois,
    materials: [bgMat, rMat, ...extraMats],
    baseOpacities: [0.65, 0.28, ...extraMats.map((m) => m.opacity)],
    update(dt) {
      group.rotation.y += dt * 0.012;
    }
  };
}

export function buildL1HubbleDeepField(seedStr) {
  const group = new THREE.Group();
  const rand = mulberry32(hashString(seedStr + ':HUDF-3D'));
  const isMobile = window.innerWidth < 768;

  // Pencil-beam FOV tunnel (2.3' x 2.0' Fornax GOODS-S lookback along Z: z=+16 foreground -> z=-24 extreme redshift)
  const beamPts = [];
  const zNear = 16.0, zFar = -24.0;
  const nearHalf = 4.2, farHalf = 13.5;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const nC = corners.map(([cx, cy]) => [cx * nearHalf, cy * nearHalf, zNear]);
  const fC = corners.map(([cx, cy]) => [cx * farHalf, cy * farHalf, zFar]);
  for (let c = 0; c < 4; c++) {
    const nc = (c + 1) % 4;
    beamPts.push(nC[c][0], nC[c][1], nC[c][2], fC[c][0], fC[c][1], fC[c][2]);
    beamPts.push(nC[c][0], nC[c][1], nC[c][2], nC[nc][0], nC[nc][1], nC[nc][2]);
    beamPts.push(fC[c][0], fC[c][1], fC[c][2], fC[nc][0], fC[nc][1], fC[nc][2]);
  }
  // Intermediate redshift depth frames (z ~ 1, z ~ 5, z ~ 10)
  [0.25, 0.55, 0.80].forEach((f) => {
    const zf = zNear + (zFar - zNear) * f;
    const hf = nearHalf + (farHalf - nearHalf) * f;
    for (let c = 0; c < 4; c++) {
      const nc = (c + 1) % 4;
      beamPts.push(corners[c][0] * hf, corners[c][1] * hf, zf, corners[nc][0] * hf, corners[nc][1] * hf, zf);
    }
  });
  const frameMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.36, depthWrite: false });
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(beamPts, 3)), frameMat));

  // ~1,400 distant galaxies stratified by redshift lookback
  const galCount = isMobile ? 750 : 1450;
  const gPos = new Float32Array(galCount * 3);
  const gCol = new Float32Array(galCount * 3);
  const cBlue = new THREE.Color(0x60a5fa), cWhite = new THREE.Color(0xfef3c7), cOrange = new THREE.Color(0xf59e0b), cRed = new THREE.Color(0xef4444), col = new THREE.Color();
  for (let i = 0; i < galCount; i++) {
    const frac = Math.pow(rand(), 0.85); // 0 = foreground (z~0.5), 1 = extreme z>12
    const gz = zNear + (zFar - zNear) * frac;
    const half = (nearHalf + (farHalf - nearHalf) * frac) * 0.92;
    gPos[i * 3] = (rand() - 0.5) * 2 * half;
    gPos[i * 3 + 1] = (rand() - 0.5) * 2 * half;
    gPos[i * 3 + 2] = gz;
    if (frac < 0.35) col.lerpColors(cBlue, cWhite, frac / 0.35);
    else if (frac < 0.72) col.lerpColors(cWhite, cOrange, (frac - 0.35) / 0.37);
    else col.lerpColors(cOrange, cRed, (frac - 0.72) / 0.28);
    gCol[i * 3] = col.r; gCol[i * 3 + 1] = col.g; gCol[i * 3 + 2] = col.b;
  }
  const gGeo = new THREE.BufferGeometry();
  gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  gGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
  const gMat = new THREE.PointsMaterial({ size: 0.55, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false });
  group.add(new THREE.Points(gGeo, gMat));

  const extraMats = [];
  const pois = [];
  const markerPositions = [
    new THREE.Vector3(0, 0, 2.5),
    new THREE.Vector3(4.8, 3.2, -19.5),
    new THREE.Vector3(-4.2, -2.6, -16.0)
  ];

  HUDF_DEEP_GALAXIES.forEach((gal, idx) => {
    const pos = markerPositions[idx] || new THREE.Vector3(0, 0, 0);
    const spMat = new THREE.SpriteMaterial({
      map: idx === 0 ? WARM_GLOW_TEX : GLOW_TEX,
      color: gal.nodeColor,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    extraMats.push(spMat);
    const sp = new THREE.Sprite(spMat);
    sp.position.copy(pos);
    sp.scale.set(idx === 0 ? 5.2 : 3.6, idx === 0 ? 5.2 : 3.6, 1);
    group.add(sp);
    pois.push({
      index: idx,
      name: gal.name,
      type: gal.type,
      desc: gal.desc,
      localPos: pos.clone(),
      isInfoOnly: true,
      photoKey: gal.photoKey,
      metrics: gal.metrics
    });
  });

  return {
    group,
    pois,
    materials: [frameMat, gMat, ...extraMats],
    baseOpacities: [0.36, 0.94, ...extraMats.map((m) => m.opacity)],
    update(dt) {
      group.rotation.z += dt * 0.015;
    }
  };
}

export function buildL1CosmicWeb(seedStr, state) {
  if (state && state.branch && state.branch.focusMode === 'hudf') {
    return buildL1HubbleDeepField(seedStr);
  }
  const group = new THREE.Group();
  const rand = mulberry32(hashString(seedStr + ':L1'));
  const isMobile = window.innerWidth < 768;
  const nodeCount = 44;
  const nodes = [];
  for (let i = 0; i < nodeCount; i++) {
    if (i < SUPERCLUSTERS.length) {
      const sc = SUPERCLUSTERS[i];
      nodes.push(sc.distR <= 0.01 ? new THREE.Vector3(0, 0, 0) : raDecToEclipticVec3(sc.ra, sc.dec, sc.distR));
    } else {
      const r = 10 + Math.pow(rand(), 0.72) * 28;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      nodes.push(new THREE.Vector3(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) * 0.78, r * Math.sin(phi) * Math.sin(theta)));
    }
  }
  const filamentPositions = [], filamentColors = [], edgeLines = [];
  const cViolet = new THREE.Color(0x6d4aff), cCyan = new THREE.Color(0x38bdf8), cGold = new THREE.Color(0xffd08a);
  const tmpCol = new THREE.Color();
  const particlesPerEdge = isMobile ? 42 : 76;
  for (let i = 0; i < nodeCount; i++) {
    const dists = [];
    for (let j = 0; j < nodeCount; j++) if (i !== j) dists.push({ j, d: nodes[i].distanceTo(nodes[j]) });
    dists.sort((a, b) => a.d - b.d);
    for (const link of dists.slice(0, 3)) {
      if (link.j < i) continue;
      const a = nodes[i], b = nodes[link.j];
      edgeLines.push(a.x, a.y, a.z, b.x, b.y, b.z);
      for (let k = 0; k < particlesPerEdge; k++) {
        const t = rand(), spread = (1.0 - Math.abs(t - 0.5) * 1.85) * 2.0 + 0.35;
        filamentPositions.push(
          a.x + (b.x - a.x) * t + (rand() - 0.5) * spread * 2.2,
          a.y + (b.y - a.y) * t + (rand() - 0.5) * spread * 2.2,
          a.z + (b.z - a.z) * t + (rand() - 0.5) * spread * 2.2
        );
        tmpCol.lerpColors(cViolet, cCyan, rand());
        if (t < 0.16 || t > 0.84) tmpCol.lerp(cGold, 0.7);
        filamentColors.push(tmpCol.r, tmpCol.g, tmpCol.b);
      }
    }
  }
  for (let i = 0; i < (isMobile ? 1100 : 2000); i++) {
    const r = 8 + rand() * 42, theta = rand() * Math.PI * 2, phi = Math.acos(2 * rand() - 1);
    filamentPositions.push(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) * 0.8, r * Math.sin(phi) * Math.sin(theta));
    tmpCol.lerpColors(cViolet, cCyan, rand()).multiplyScalar(0.55);
    filamentColors.push(tmpCol.r, tmpCol.g, tmpCol.b);
  }
  const ptGeo = new THREE.BufferGeometry();
  ptGeo.setAttribute('position', new THREE.Float32BufferAttribute(filamentPositions, 3));
  ptGeo.setAttribute('color', new THREE.Float32BufferAttribute(filamentColors, 3));
  const ptMat = new THREE.PointsMaterial({ size: 0.72, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });
  group.add(new THREE.Points(ptGeo, ptMat));

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgeLines, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false });
  group.add(new THREE.LineSegments(lineGeo, lineMat));

  const haloMats = [], pois = [];
  for (let i = 0; i < SUPERCLUSTERS.length; i++) {
    const sc = SUPERCLUSTERS[i], n = nodes[i];
    const haloMat = new THREE.SpriteMaterial({ map: GLOW_TEX, color: sc.nodeColor, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false });
    const halo = new THREE.Sprite(haloMat);
    halo.position.copy(n);
    halo.scale.set(4.8, 4.8, 1);
    group.add(halo);
    haloMats.push(haloMat);
    pois.push({ index: i, name: sc.name, type: sc.type, desc: sc.desc, localPos: n.clone(), metrics: sc.metrics });
  }
  return {
    group,
    pois,
    materials: [ptMat, lineMat, ...haloMats],
    baseOpacities: [0.92, 0.2, ...haloMats.map(() => 0.88)],
    update(dt) { group.rotation.y += dt * 0.011; }
  };
}

export function buildL2Galaxy(seedStr, state) {
  const sc = getActiveSupercluster(state);
  const style = sc.galaxyStyle;
  const group = new THREE.Group();
  const rand = mulberry32(hashString(seedStr + ':L2'));
  const isMobile = window.innerWidth < 768;

  const starCount = isMobile ? 9500 : 21000;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const dustPositions = [], h2Positions = [], h2Colors = [], haloPositions = [];
  const barAngle = 0.47, armCount = 4, spiralTwist = 3.25;
  let coreCol = new THREE.Color(0xfff5db), barCol = new THREE.Color(0xf7c98e), armBlue = new THREE.Color(0x7cc8ff), h2Pink = new THREE.Color(0xf472b6);

  if (style === 'elliptical_jet') { coreCol = new THREE.Color(0xfff7d6); barCol = new THREE.Color(0xf5b963); armBlue = new THREE.Color(0xd97706); }
  else if (style === 'cd_supergiant') { coreCol = new THREE.Color(0xfff1f2); barCol = new THREE.Color(0xfbbf24); armBlue = new THREE.Color(0xf472b6); }
  else if (style === 'seyfert_filament') { coreCol = new THREE.Color(0xecfeff); barCol = new THREE.Color(0x34d399); armBlue = new THREE.Color(0x0ea5e9); h2Pink = new THREE.Color(0xf43f5e); }
  else if (style === 'coma_dual') { coreCol = new THREE.Color(0xfef3c7); barCol = new THREE.Color(0xc4b5fd); armBlue = new THREE.Color(0x93c5fd); }

  const tmpCol = new THREE.Color();
  const jetStartCol = new THREE.Color(0xe0f2fe), jetEndCol = new THREE.Color(0x38bdf8);
  const diskEdgeCol = new THREE.Color(0x94b8d8), brightArmCol = new THREE.Color(0xdbeafe);

  for (let i = 0; i < starCount; i++) {
    const i3 = i * 3;
    if (style === 'elliptical_jet') {
      if (i < starCount * 0.09) {
        const t = rand(), dir = (i % 2 === 0) ? 1 : -1, jetSpread = 0.22 + t * 1.15;
        positions[i3] = (rand() - 0.5) * jetSpread; positions[i3 + 1] = dir * t * 28.0; positions[i3 + 2] = (rand() - 0.5) * jetSpread;
        tmpCol.lerpColors(jetStartCol, jetEndCol, t);
        colors[i3] = tmpCol.r; colors[i3 + 1] = tmpCol.g; colors[i3 + 2] = tmpCol.b;
      } else {
        const r = Math.pow(rand(), 1.65) * 23.0, theta = rand() * Math.PI * 2, phi = Math.acos(2 * rand() - 1);
        positions[i3] = r * Math.sin(phi) * Math.cos(theta) * 1.18; positions[i3 + 1] = r * Math.cos(phi) * 0.85; positions[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        tmpCol.lerpColors(coreCol, armBlue, Math.min(1, r / 20.0));
        colors[i3] = tmpCol.r; colors[i3 + 1] = tmpCol.g; colors[i3 + 2] = tmpCol.b;
      }
    } else if (style === 'cd_supergiant') {
      const sub = i % 10;
      const cx = sub === 8 ? 15.5 : (sub === 9 ? -14.2 : 0), cz = sub === 8 ? -7.5 : (sub === 9 ? 9.5 : 0);
      const maxR = sub >= 8 ? 5.5 : 26.0;
      const r = Math.pow(rand(), 1.75) * maxR, theta = rand() * Math.PI * 2, phi = Math.acos(2 * rand() - 1);
      positions[i3] = cx + r * Math.sin(phi) * Math.cos(theta) * 1.35;
      positions[i3 + 1] = r * Math.cos(phi) * 0.72;
      positions[i3 + 2] = cz + r * Math.sin(phi) * Math.sin(theta);
      tmpCol.lerpColors(coreCol, sub >= 8 ? armBlue : barCol, Math.min(1, r / maxR));
      colors[i3] = tmpCol.r; colors[i3 + 1] = tmpCol.g; colors[i3 + 2] = tmpCol.b;
    } else if (style === 'seyfert_filament') {
      if (i < starCount * 0.35) {
        const fil = i % 12, t = rand(), ang = (fil / 12) * Math.PI * 2 + Math.sin(t * 5.0 + fil) * 0.35, rad = 2.0 + t * 23.0;
        positions[i3] = Math.cos(ang) * rad + (rand() - 0.5) * 0.9;
        positions[i3 + 1] = (rand() - 0.5) * (1.2 + t * 4.5);
        positions[i3 + 2] = Math.sin(ang) * rad + (rand() - 0.5) * 0.9;
        tmpCol.lerpColors(h2Pink, barCol, t);
        colors[i3] = tmpCol.r; colors[i3 + 1] = tmpCol.g; colors[i3 + 2] = tmpCol.b;
      } else {
        const r = Math.pow(rand(), 1.55) * 20.0, theta = rand() * Math.PI * 2, phi = Math.acos(2 * rand() - 1);
        positions[i3] = r * Math.sin(phi) * Math.cos(theta) * 1.1; positions[i3 + 1] = r * Math.cos(phi) * 0.78; positions[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        tmpCol.lerpColors(coreCol, armBlue, Math.min(1, r / 18.0));
        colors[i3] = tmpCol.r; colors[i3 + 1] = tmpCol.g; colors[i3 + 2] = tmpCol.b;
      }
    } else if (style === 'coma_dual') {
      const isFirst = i % 2 === 0;
      const cx = isFirst ? -8.8 : 9.2, cz = isFirst ? -2.2 : 2.6;
      const r = Math.pow(rand(), 1.65) * 14.5, theta = rand() * Math.PI * 2, phi = Math.acos(2 * rand() - 1);
      positions[i3] = cx + r * Math.sin(phi) * Math.cos(theta) * (isFirst ? 1.32 : 1.05);
      positions[i3 + 1] = r * Math.cos(phi) * 0.80;
      positions[i3 + 2] = cz + r * Math.sin(phi) * Math.sin(theta);
      tmpCol.lerpColors(coreCol, isFirst ? barCol : armBlue, Math.min(1, r / 13.5));
      colors[i3] = tmpCol.r; colors[i3 + 1] = tmpCol.g; colors[i3 + 2] = tmpCol.b;
    } else if (i < starCount * 0.16) {
      const along = (rand() - 0.5) * 2.0, bx = Math.sign(along) * Math.pow(Math.abs(along), 1.35) * 6.8;
      const bz = (rand() - 0.5) * (2.6 - Math.abs(bx) * 0.22), by = (rand() - 0.5) * (2.4 / (1 + Math.abs(bx) * 0.35));
      positions[i3] = bx * Math.cos(barAngle) - bz * Math.sin(barAngle); positions[i3 + 1] = by; positions[i3 + 2] = bx * Math.sin(barAngle) + bz * Math.cos(barAngle);
      tmpCol.lerpColors(coreCol, barCol, Math.min(1, Math.hypot(bx, bz) / 6.5));
      colors[i3] = tmpCol.r; colors[i3 + 1] = tmpCol.g; colors[i3 + 2] = tmpCol.b;
    } else if (i < starCount * 0.26) {
      const r = 3.0 + Math.pow(rand(), 0.8) * 24.0, ang = rand() * Math.PI * 2;
      positions[i3] = Math.cos(ang) * r; positions[i3 + 1] = (rand() - 0.5) * (1.5 / (1 + r * 0.08)); positions[i3 + 2] = Math.sin(ang) * r;
      tmpCol.lerpColors(barCol, diskEdgeCol, r / 26.0).multiplyScalar(0.55);
      colors[i3] = tmpCol.r; colors[i3 + 1] = tmpCol.g; colors[i3 + 2] = tmpCol.b;
    } else {
      const isMajor = rand() < 0.66, armIdx = isMajor ? (i % 2) * 2 : (i % 2) * 2 + 1;
      const radius = 4.2 + Math.pow(rand(), 0.78) * 23.5;
      const armBase = barAngle + (armIdx / armCount) * Math.PI * 2 + Math.log(radius * 0.28) * spiralTwist;
      const scatter = (rand() - 0.5 + rand() - 0.5) * ((isMajor ? 0.26 : 0.36) + radius * 0.016);
      const angle = armBase + scatter;
      positions[i3] = Math.cos(angle) * radius; positions[i3 + 1] = (rand() - 0.5) * (1.25 / (1 + radius * 0.11)); positions[i3 + 2] = Math.sin(angle) * radius;
      const t = (radius - 4.0) / 24.0, lum = (isMajor ? 1.0 : 0.72) * (1.08 - t * 0.42);
      tmpCol.lerpColors(barCol, armBlue, Math.min(1, t * 1.45)).multiplyScalar(lum);
      if (Math.abs(scatter) < 0.09 && rand() < 0.25) tmpCol.lerp(brightArmCol, 0.7);
      colors[i3] = tmpCol.r; colors[i3 + 1] = tmpCol.g; colors[i3 + 2] = tmpCol.b;
      if (isMajor && i % 9 === 0 && radius > 5.0 && radius < 23.0) {
        const da = armBase - 0.14 + (rand() - 0.5) * 0.08;
        dustPositions.push(Math.cos(da) * radius, (rand() - 0.5) * 0.35, Math.sin(da) * radius);
      }
      if (isMajor && i % 24 === 0 && radius > 5.5 && radius < 22.0) {
        const ha = armBase + 0.03 + (rand() - 0.5) * 0.1;
        h2Positions.push(Math.cos(ha) * radius, (rand() - 0.5) * 0.3, Math.sin(ha) * radius);
        h2Colors.push(h2Pink.r, h2Pink.g, h2Pink.b);
      }
    }
  }

  for (let g = 0; g < 160; g++) {
    const r = 6.0 + Math.pow(rand(), 0.7) * 20.0, th = rand() * Math.PI * 2, ph = Math.acos(2 * rand() - 1);
    haloPositions.push(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.62, r * Math.sin(ph) * Math.sin(th));
  }

  const diskGroup = new THREE.Group();
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const starMat = new THREE.PointsMaterial({ size: 0.48, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false });
  diskGroup.add(new THREE.Points(starGeo, starMat));

  const extraMats = [];
  if (dustPositions.length > 0) {
    const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.Float32BufferAttribute(dustPositions, 3));
    const dMat = new THREE.PointsMaterial({ size: 2.35, map: DUST_TEX, color: 0x1a0f0a, transparent: true, opacity: 0.72, depthWrite: false });
    extraMats.push(dMat); diskGroup.add(new THREE.Points(dGeo, dMat));
  }
  if (h2Positions.length > 0) {
    const hGeo = new THREE.BufferGeometry(); hGeo.setAttribute('position', new THREE.Float32BufferAttribute(h2Positions, 3)); hGeo.setAttribute('color', new THREE.Float32BufferAttribute(h2Colors, 3));
    const hMat = new THREE.PointsMaterial({ size: 1.35, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false });
    extraMats.push(hMat); diskGroup.add(new THREE.Points(hGeo, hMat));
  }
  const gGeo = new THREE.BufferGeometry(); gGeo.setAttribute('position', new THREE.Float32BufferAttribute(haloPositions, 3));
  const gMat = new THREE.PointsMaterial({ size: 0.95, map: WARM_GLOW_TEX, color: 0xffe8b6, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
  extraMats.push(gMat); group.add(new THREE.Points(gGeo, gMat));

  const coreMat = new THREE.SpriteMaterial({ map: WARM_GLOW_TEX, color: coreCol, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const coreSprite = new THREE.Sprite(coreMat);
  coreSprite.scale.set(style === 'coma_dual' ? 11.5 : 16.5, style === 'coma_dual' ? 11.5 : 13.5, 1);
  if (style === 'coma_dual') {
    coreSprite.position.set(-8.8, 0, -2.2);
    const core2 = new THREE.Sprite(coreMat);
    core2.scale.set(10.5, 10.5, 1);
    core2.position.set(9.2, 0, 2.6);
    diskGroup.add(core2);
  }
  diskGroup.add(coreSprite);
  group.add(diskGroup);

  const localGal = getActiveLocalGalaxy(state);
  const pois = [];
  if (isMilkyWayBranch(state)) {
    [
      { name: '獵戶次旋臂 (Orion Spur • 太陽與近鄰星)', type: '太陽系所在 • 距銀心 2.6 萬光年', desc: '太陽系位於英仙臂與人馬臂之間的獵戶次旋臂，周邊包含比鄰星、南門二雙星、天狼星、織女星、TRAPPIST-1 與獵戶座大星雲 M42。', r: 12.2, angOffset: barAngle + 0.55, metrics: { '距銀心距離': '2.6 萬光年', '銀河年週期': '約 2.25 億年', '軌道速度': '230 km/s', '分支路徑': '太陽與鄰近恆星' } },
      { name: '英仙座主旋臂 (Kepler-186 宿主區)', type: '外旋臂真實系外行星區', desc: '銀河系外緣高密度主旋臂，孕育克卜勒太空望遠鏡確認的首顆宜居帶地球大小行星 Kepler-186 f 等系統。', r: 17.5, angOffset: barAngle + 1.75, metrics: { '結構地位': '主要恆星密度主臂', '距太陽系': '約 6,400 光年', '代表系統': 'Kepler-186 (b–f)', '資料來源': 'NASA Exoplanet Archive' } },
      { name: '盾牌-半人馬主旋臂 (55 Cancri / 星雲區)', type: '內旋臂高金屬豐度星區', desc: '伴隨暗黑分子塵埃帶的高金屬豐度旋臂區，呈現 NASA 已確認之 55 Cancri 五行星多體系統。', r: 15.2, angOffset: barAngle + 3.85, metrics: { '結構地位': '主要恆星密度主臂', '塵埃特徵': '內緣暗黑塵埃帶', '代表系統': '55 Cancri (b–f)', '資料來源': 'NASA Exoplanet Archive' } },
      { name: '銀河核心 • 人馬座 A* 黑洞', type: '中央棒狀核球 • 429.7 萬 M☉ (GRAVITY/EHT)', desc: '銀河系中心超大質量黑洞人馬座 A*，點擊進入廣義相對論重力透鏡與 S2/S38/S55/S14 恆星真實軌道模擬。', r: 1.5, angOffset: barAngle, metrics: { '黑洞質量': '4.297 × 10⁶ M☉', '史瓦西半徑': '1,270 萬 km', 'S2 公轉週期': '16.05 年 (e=0.885)', '模式': '廣義相對論黑洞模擬' } }
    ].forEach((gt, i) => {
      const ang = gt.angOffset + (gt.r > 3 ? Math.log(gt.r * 0.28) * spiralTwist : 0);
      pois.push({ index: i, name: gt.name, type: gt.type, desc: gt.desc, localPos: new THREE.Vector3(Math.cos(ang) * gt.r, (rand() - 0.5) * 0.3, Math.sin(ang) * gt.r), parentMesh: diskGroup, metrics: gt.metrics });
    });
  } else if (isLaniakeaBranch(state) && localGal) {
    pois.push({
      index: 0,
      name: `${localGal.name} • 星系核心與盤面`,
      type: localGal.type,
      desc: localGal.desc,
      photoKey: localGal.photoKey || null,
      localPos: new THREE.Vector3(0, 0.5, 0),
      parentMesh: diskGroup,
      metrics: localGal.metrics
    });
    pois.push({
      index: 1,
      name: `${localGal.shortName} • 外圍星協 (Kepler-186 類比盤區)`,
      type: `距地球 ${(localGal.distMly * 100).toFixed(1)} 萬光年`,
      desc: `${localGal.shortName} 恆星盤面結構（盤面傾角 ${localGal.incDeg}°、直徑 ${localGal.diamKly} 萬光年）。`,
      photoKey: localGal.photoKey || null,
      localPos: new THREE.Vector3(10.5, 0.2, 6.2),
      parentMesh: diskGroup,
      metrics: localGal.metrics
    });
  } else if (sc.id === 1 && localGal && state.branch.localGal > 0) {
    pois.push({
      index: 0,
      name: localGal.name,
      type: localGal.type,
      desc: localGal.desc,
      localPos: new THREE.Vector3(0, 1.2, 0),
      parentMesh: diskGroup,
      metrics: localGal.metrics
    });
  } else if (sc.id === 1) {
    [
      { name: 'M87* 超大質量黑洞 (65 億 M☉)', type: 'EHT 黑洞與 5,000 光年噴流', desc: '人類首張直接拍攝的黑洞 M87*，伴隨近光速相對論電漿噴流。', photoKey: 'm87', pos: new THREE.Vector3(0, 2.0, 0), metrics: { '黑洞質量': '6.5 × 10⁹ M☉', '史瓦西半徑': '190 億 km', '噴流長度': '5,000 光年', '模式': 'EHT 黑洞模擬' } },
      { name: 'M87 球狀星團暈 (12,000 座)', type: '古老金屬貧乏橙矮星系', desc: 'M87 周圍環繞逾 12,000 座古老球狀星團（銀河系僅約 200 座），恆星年齡普遍逾百億年。', pos: new THREE.Vector3(12.5, 3.0, 6.2), metrics: { '球狀星團數': '~12,000 座', '代表系外系': 'TRAPPIST-1 觀測類比', '距地球': '5,380 萬光年', '星系分類': 'E0p 巨橢圓' } },
      { name: 'M87 噴流震波節點 HST-1', type: '高能電漿噴流節點', desc: '位於相對論噴流路徑上的高能震波區，受強烈同步輻射與磁場擾動。', pos: new THREE.Vector3(0.4, 15.2, 0.2), metrics: { '節點名稱': 'HST-1 震波節', '輻射機制': '同步加速輻射', '所屬星系': 'M87 (Virgo A)' } }
    ].forEach((t, i) => pois.push({ index: i, name: t.name, type: t.type, desc: t.desc, photoKey: t.photoKey || null, localPos: t.pos, parentMesh: diskGroup, metrics: t.metrics }));
  } else if (sc.id === 2) {
    [
      { name: 'ESO 444-46 核心 (cD 超巨橢圓)', type: 'Abell 3558 主導星系 • 45 萬光年', desc: '夏普力超星系團核心 Abell 3558 的中心超巨 cD 橢圓星系，直徑逾銀河系四倍，吞併過無數鄰近星系。', pos: new THREE.Vector3(0, 1.2, 0), metrics: { '星系類型': 'cD 超巨橢圓', '星系直徑': '~450,000 光年', '紅移 z': '0.0469', '距離': '6.52 億光年' } },
      { name: 'Abell 3562 伴星系團', type: '電波暈劇烈併合星區', desc: 'Abell 3558 旁的活躍併合星系團，受劇烈星系團碰撞觸發星暴與電波暈。', pos: new THREE.Vector3(15.5, 0.8, -7.5), metrics: { '所屬團': 'Abell 3562', '物理特徵': '星系團級電波暈', '紅移 z': '0.049', '距離': '6.6 億光年' } },
      { name: 'SC1329-313 星系群', type: '剝離氣體旋臂星區', desc: '介於 A3558 與 A3562 之間的橋接星系群，富含被高溫星系際介質剝離中性氫的旋渦星系。', pos: new THREE.Vector3(-14.2, -0.5, 9.5), metrics: { '星群編號': 'SC1329-313', '物理效應': '衝壓剝離 (HI)', '紅移 z': '0.045', '所屬超團': 'Shapley SCl 124' } }
    ].forEach((t, i) => pois.push({ index: i, name: t.name, type: t.type, desc: t.desc, localPos: t.pos, parentMesh: diskGroup, metrics: t.metrics }));
  } else if (sc.id === 3) {
    [
      { name: 'NGC 1275 (Perseus A 核心)', type: '1.5 型西佛活躍星系核', desc: '英仙座星系團中心活躍星系，中心黑洞噴流在高溫 X 射線氣體中吹出巨型聲波氣泡。', pos: new THREE.Vector3(0, 1.0, 0), metrics: { '星系分類': 'Seyfert 1.5 / cD', '距離': '2.37 億光年', '紅移 z': '0.0176', '觀測衛星': 'Chandra / HST' } },
      { name: 'NGC 1275 磁場細絲星暴帶', type: '冷氣體絲狀恆星誕生區', desc: '長達 2 萬光年的發光磁場氣體細絲，在千萬度熱暈中竟能孕育新生藍白星團。', pos: new THREE.Vector3(12.2, 2.2, 8.5), metrics: { '細絲尺度': '~20,000 光年', '維持機制': '星系磁場束縛', '所屬星團': 'Abell 426' } },
      { name: 'Abell 262 外圍星系區', type: '英仙-雙魚長城外緣星系', desc: '位於英仙-雙魚超星系團長城西段的富螺旋星系群。', pos: new THREE.Vector3(-14.5, -1.2, -9.2), metrics: { '星團編號': 'Abell 262', '所屬結構': '英仙-雙魚長城', '距離': '2.2 億光年' } }
    ].forEach((t, i) => pois.push({ index: i, name: t.name, type: t.type, desc: t.desc, localPos: t.pos, parentMesh: diskGroup, metrics: t.metrics }));
  } else {
    [
      { name: 'NGC 4889 超大質量黑洞 (210 億 M☉)', type: '宇宙已知最大黑洞之一', desc: '后髮座星系團最巨型橢圓星系 NGC 4889，核心藏有 210 億倍太陽質量的極端黑洞（為 M87* 的三倍以上）！', pos: new THREE.Vector3(-8.8, 1.5, -2.2), metrics: { '黑洞質量': '2.1 × 10¹⁰ M☉', '史瓦西半徑': '約 620 億 km', '距地球': '3.08 億光年', '模式': '極端黑洞模擬' } },
      { name: 'NGC 4874 巨橢圓星系', type: '逾 30,000 座球狀星團', desc: '后髮座星系團另一座核心巨橢圓星系，周圍環繞超過三萬座古老球狀星團。', pos: new THREE.Vector3(9.2, 1.2, 2.6), metrics: { '星系分類': 'cD / E1 巨橢圓', '球狀星團': '>30,000 座', '距地球': '3.21 億光年', '所屬星團': 'Abell 1656' } },
      { name: 'NGC 4911 棒旋星系', type: '后髮座罕見活躍造星旋渦', desc: '在以橢圓星系為主的后髮座核心中少數仍保有旋臂與恆星形成的棒旋星系。', pos: new THREE.Vector3(1.5, -2.5, 13.8), metrics: { '星系分類': 'SBab 棒旋星系', '距離': '3.20 億光年', '演化特徵': '潮汐尾與恆星形成', '所屬星團': 'Abell 1656' } }
    ].forEach((t, i) => pois.push({ index: i, name: t.name, type: t.type, desc: t.desc, localPos: t.pos, parentMesh: diskGroup, metrics: t.metrics }));
  }

  if (isLaniakeaBranch(state)) {
    const tiltDeg = (localGal && localGal.incDeg > 0) ? localGal.incDeg : 60.2;
    group.rotation.set(tiltDeg * (Math.PI / 180), 0, 0);
  } else {
    group.rotation.set((rand() - 0.5) * 1.4, 0, (rand() - 0.5) * 1.4);
  }
  return {
    group,
    pois,
    materials: [starMat, coreMat, ...extraMats],
    baseOpacities: [0.96, 0.95, ...extraMats.map((m) => m.opacity)],
    update(dt) {
      const gv = state.timeMultiplier <= 0 ? 0 : (0.35 + Math.min(2.5, Math.log10(Math.max(1, state.timeMultiplier)) * 0.22));
      diskGroup.rotation.y -= dt * (style === 'elliptical_jet' ? 0.014 : 0.028) * gv;
    }
  };
}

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
      state.simBhYears += simYearsDelta;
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
    type: isSolar ? '太陽核心與 p-p 核融合入口 (→ L12 原子/質子)' : `NASA 確認系外主星 • ${kelvin} K`,
    desc: isSolar ? '太陽系核心的 G2V 黃矮星（NASA 實測直徑 1,392,700 km = 地球 109 倍、質量 1.9885×10³⁰ kg = 地球 332,950 倍、體積可容納 130 萬顆地球，佔全太陽系總質量 99.86%）。核心 1,500 萬 K 核融合每秒將 6 億噸氫聚變為氦，表面光球溫度 5,772 K。點擊即可從太陽內部進入 L12 氫原子與質子核融合微觀尺度。' : exoSys.starDesc,
    localPos: new THREE.Vector3(0, starRad + 0.5, 0),
    isInfoOnly: true,
    focusBranch: isSolar ? 'solar_core' : null,
    photoKey: isSolar ? 'sun' : null,
    metrics: isSolar
      ? { '光譜分類': 'G2V 黃矮星', '表面溫度': '5,772 K', '絕對亮度': '1.00 L☉', '質量佔比': '99.86%' }
      : { '光譜分類': spectralClass, '表面溫度': `${kelvin} K`, '確認行星數': `${planetsList.length} 顆`, '資料來源': 'NASA Exoplanet Archive' }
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

  // NASA Deep Space Probes inside Solar System (Parker Solar Probe & JWST at Sun-Earth L2)
  let parkerObj = null, jwstObj = null;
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
  }

  function syncJWSTL2(days) {
    if (!jwstObj || !planetObjs[0]) return;
    const ePos = planetObjs[0].localPos;
    const radDir = _dirTmp.copy(ePos).normalize();
    const hAng = (days / jwstObj.haloPeriodDays) * Math.PI * 2;
    const jPos = ePos.clone().addScaledVector(radDir, 1.35);
    jPos.y += Math.sin(hAng) * 0.42;
    jPos.x += Math.cos(hAng) * 0.35;
    jwstObj.mesh.position.copy(jPos);
    jwstObj.localPos.copy(jPos);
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
    if (parkerObj) {
      parkerObj.meanAnomaly = (j2000Days * parkerObj.radPerSimDay) % (Math.PI * 2);
      keplerPosition3D(parkerObj.aVis, parkerObj.e, solveKeplerE(parkerObj.meanAnomaly, parkerObj.e), parkerObj.incR, parkerObj.ascR, parkerObj.periR, tmpPos);
      parkerObj.mesh.position.copy(tmpPos);
      parkerObj.localPos.copy(tmpPos);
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
        state.simSolarDays += simDaysDelta;
        for (const p of planetObjs) {
          p.meanAnomaly = (p.meanAnomaly + simDaysDelta * p.radPerSimDay) % (Math.PI * 2);
          keplerPosition3D(p.aVis, p.e, solveKeplerE(p.meanAnomaly, p.e), p.incR, p.ascR, p.periR, tmpPos);
          p.mesh.position.copy(tmpPos);
          p.localPos.copy(tmpPos);
          p.spinMesh.rotation.y += simSecDelta * p.radPerSimSecSpin;
        }
        if (parkerObj) {
          parkerObj.meanAnomaly = (parkerObj.meanAnomaly + simDaysDelta * parkerObj.radPerSimDay) % (Math.PI * 2);
          keplerPosition3D(parkerObj.aVis, parkerObj.e, solveKeplerE(parkerObj.meanAnomaly, parkerObj.e), parkerObj.incR, parkerObj.ascR, parkerObj.periR, tmpPos);
          parkerObj.mesh.position.copy(tmpPos);
          parkerObj.localPos.copy(tmpPos);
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

  const ehGeo = new THREE.SphereGeometry(6.8, 64, 64);
  const ehMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 1.0 });
  group.add(new THREE.Mesh(ehGeo, ehMat));

  const lensGeo = new THREE.PlaneGeometry(28, 28);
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
    desc: '已抵達史瓦西半徑（事件視界）邊界！此處逃逸速度達光速 c，任何行星、海洋或固態物質都會在進入前被極端潮汐力撕裂（麵條化），且視界內部無法向外傳遞任何光學訊號。',
    localPos: new THREE.Vector3(0, 7.6, 0),
    isInfoOnly: true,
    metrics: { '黑洞質量': bhMass, '邊界狀態': '事件視界 (逃逸速度 = c)', '潮汐效應': '極端潮汐力 (麵條化)', '內部狀態': '無行星 / 不可觀測' }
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
  const sunDir = (bInfoL4 && isRealEarthBranch(state))
    ? new THREE.Vector3(Math.cos(bInfoL4.sunLonDeg * Math.PI / 180), Math.sin(bInfoL4.sunLonDeg * Math.PI / 180) * Math.sin(OBLIQUITY_J2000_RAD), -Math.sin(bInfoL4.sunLonDeg * Math.PI / 180)).normalize()
    : new THREE.Vector3(1.0, 0.24, 0.65).normalize();
  const localSunVec = sunDir.clone(), invQuat = new THREE.Quaternion();
  const sc = getActiveSupercluster(state), solarP = getActiveSolarPlanet(state), isRealEarth = isRealEarthBranch(state);
  if (isRealEarth) preloadEarthTextures();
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
      uMoonWorldPos: { value: new THREE.Vector3(15.2, 0, 0) }, uMoonRadius: { value: 1.32 },
      uOceanDeep: { value: new THREE.Vector3(...pal.oceanDeep) }, uOceanMid: { value: new THREE.Vector3(...pal.oceanMid) },
      uShallow: { value: new THREE.Vector3(...pal.shallow) }, uLandA: { value: new THREE.Vector3(...pal.landA) },
      uLandB: { value: new THREE.Vector3(...pal.landB) }, uAtmoColor: { value: new THREE.Vector3(...pal.atmo) },
      uDayMap: { value: dayTexInit }, uNightMap: { value: nightTexInit }, uBumpMap: { value: bumpTexInit }, uWaterMap: { value: waterTexInit }
    },
    transparent: true
  });
  const planetMesh = new THREE.Mesh(new THREE.SphereGeometry(7.2, 72, 72), planetMat);
  planetMesh.rotation.y = -Math.PI * 1.18;
  planetMesh.rotation.z = ((solarP ? solarP.obliq : 23.44) * Math.PI) / 180;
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

  const moonInc = MOON_NASA_DATA.incDeg * (Math.PI / 180), moonPts = [];
  for (let s = 0; s <= 96; s++) moonPts.push(keplerPosition3D(15.2, MOON_NASA_DATA.e, (s / 96) * Math.PI * 2, moonInc, 0.2, 0.4, new THREE.Vector3()));
  const moonOrbitMat = new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.28 });
  extraMats.push(moonOrbitMat);
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(moonPts), moonOrbitMat));

  const moonMat = new THREE.ShaderMaterial({
    vertexShader: EARTH_VERTEX_SHADER,
    fragmentShader: MOON_FRAGMENT_SHADER,
    uniforms: {
      uOpacity: { value: 1.0 }, uSunDir: { value: sunDir }, uMoonMap: { value: getAssetTexture('planet_moon') },
      uRayTrace: { value: state.rayTraceEnabled ? 1.0 : 0.0 }, uEarthWorldPos: { value: new THREE.Vector3(0, 0, 0) }, uEarthRadius: { value: 7.2 }
    },
    transparent: true
  });
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.32, 36, 36), moonMat);
  group.add(moon);
  materials.push(moonMat);
  baseOpacities.push(1.0);

  function latLonToVec3(latDeg, lonDeg, radius) {
    const phi = (90 - latDeg) * (Math.PI / 180), theta = (lonDeg + 180) * (Math.PI / 180);
    return new THREE.Vector3(-radius * Math.sin(phi) * Math.cos(theta), radius * Math.cos(phi), radius * Math.sin(phi) * Math.sin(theta));
  }

  const realExoSys = (!isSolarSystemBranch(state) && !isBlackHoleBranch(state)) ? getRealExoSystemSpec(seedStr, sc, state) : null;
  const realExoPl = realExoSys ? (realExoSys.planetsList[state.branch.planet] || realExoSys.planetsList[0]) : null;
  const pName = solarP ? solarP.shortName : (realExoPl ? realExoPl.name : sc.shortName);
  const exoSites = [
    { name: `${pName} • 造山高原區 A`, type: realExoPl ? realExoPl.type : '高空探測著陸點', lat: 18.0, lon: 115.0, desc: realExoPl ? `${realExoPl.desc} 可下潛檢視地表地形模擬。` : `位於${pName}的劇烈構造隆起高原區，可下降檢視 400km 尺度地表地貌。`, metrics: realExoPl ? realExoPl.metrics : (solarP ? solarP.metrics : { '目標': pName }) },
    { name: `${pName} • 赤道峽谷帶 B`, type: '構造斷層探測區', lat: -12.0, lon: 155.0, desc: `沿${pName}赤道延伸的大型裂谷與盆地構造。`, metrics: realExoPl ? realExoPl.metrics : { '相對亮度': solarP ? `${solarP.relFlux}×` : '系外照度', '緯度帶': '南緯 12°', '目標': pName } }
  ];

  const activeSites = isRealEarth ? EARTH_SITES : exoSites;
  const pois = activeSites.map((site, i) => ({ index: i, name: site.name, type: site.type, desc: site.desc, photoKey: (solarP && solarP.photoKey) ? solarP.photoKey : null, localPos: latLonToVec3(site.lat, site.lon, 7.38), parentMesh: planetMesh, metrics: site.metrics }));
  const moonPoi = {
    index: -1,
    name: isRealEarth ? MOON_NASA_DATA.name : `${pName} 主衛星`,
    type: isRealEarth ? MOON_NASA_DATA.type : '潮汐鎖定天然衛星',
    desc: isRealEarth ? MOON_NASA_DATA.desc : `繞行${pName}的潮汐鎖定岩質天然衛星。`,
    photoKey: isRealEarth ? MOON_NASA_DATA.photoKey : null,
    localPos: new THREE.Vector3(),
    isInfoOnly: true,
    isMoon: true,
    metrics: isRealEarth ? MOON_NASA_DATA.metrics : { '衛星性質': '潮汐鎖定', '軌道傾角': '5.145°', '離心率': '0.0549', '宿主行星': pName }
  };
  pois.push(moonPoi);

  const satGroup = new THREE.Group();
  const satObjs = [];
  if (isRealEarth) {
    trySyncLiveCelesTrak();
    const deg2rad = Math.PI / 180;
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

      const bodyMat = new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.95 });
      extraMats.push(bodyMat);
      sNode.add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.06), bodyMat));
      satGroup.add(sNode);

      const epochMs = Date.parse(sat.epoch + 'Z') || Date.UTC(2026, 11, 5, 0, 0, 0);
      const curMs = Date.UTC(2000, 0, 1, 12, 0, 0) + (state.epochJ2000Days + state.simSolarDays) * 86400000;
      const elapsedDays = (curMs - epochMs) / 86400000;
      const startM = (((sat.M0 * deg2rad) + elapsedDays * sat.mm * Math.PI * 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const initPos = keplerPosition3D(sat.rVis, sat.e, solveKeplerE(startM, sat.e), incR, raanR, argpR, new THREE.Vector3());
      sNode.position.copy(initPos);

      const satPoi = {
        index: -10 - sat.catnr,
        name: `🛰 ${sat.name}`,
        type: sat.id === 'iss' ? `NORAD #${sat.catnr} • ${sat.altKm.toLocaleString()} km (→ 1:1 太空站 L11)` : `NORAD #${sat.catnr} • ${sat.altKm.toLocaleString()} km`,
        desc: sat.desc,
        localPos: initPos.clone().add(new THREE.Vector3(0, 0.35, 0)),
        isInfoOnly: true, isMoon: true, isSatellite: true, satId: sat.id, satData: sat,
        focusBranch: sat.id === 'iss' ? 'spacecraft' : null,
        photoKey: sat.id === 'iss' ? 'iss' : null,
        metrics: {
          'NORAD 編號': `#${sat.catnr}`,
          '軌道高度': `${sat.altKm.toLocaleString()} km (${sat.altKm > 30000 ? 'GEO' : (sat.altKm > 2000 ? 'MEO' : 'LEO')})`,
          '軌道傾角': `${sat.inc.toFixed(2)}°`,
          '週期 / 速度': `${sat.periodMin.toFixed(1)} 分 / ${sat.vKms} km/s`
        }
      };
      pois.push(satPoi);
      satObjs.push({
        sat, node: sNode, poi: satPoi, incR, raanR, argpR,
        meanAnomaly: startM, radPerSimSec: (sat.mm * Math.PI * 2) / 86400
      });
    });
    satGroup.rotation.z = planetMesh.rotation.z;
    satGroup.visible = state.showSatellites;
    group.add(satGroup);
  }

  const initMoonPhaseRad = (bInfoL4 && isRealEarthBranch(state))
    ? ((bInfoL4.sunLonDeg * Math.PI / 180) + bInfoL4.phaseFrac * Math.PI * 2 - 0.6)
    : 0.42;
  let moonMeanAnomaly = initMoonPhaseRad;
  const moonPos = new THREE.Vector3();

  const pinMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 });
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

      const moonDaysDelta = simSecDelta / 86400;
      state.simMoonDays += moonDaysDelta;
      moonMeanAnomaly = (moonMeanAnomaly + (moonDaysDelta / 27.3217) * Math.PI * 2) % (Math.PI * 2);
      keplerPosition3D(15.2, 0.0549, solveKeplerE(moonMeanAnomaly, 0.0549), moonInc, 0.2, 0.4, moonPos);
      moon.position.copy(moonPos);
      moon.lookAt(0, 0, 0);

      const rtVal = state.rayTraceEnabled ? 1.0 : 0.0;
      planetMat.uniforms.uRayTrace.value = rtVal;
      moonMat.uniforms.uRayTrace.value = rtVal;
      planetMat.uniforms.uMoonWorldPos.value.copy(moonPos).multiplyScalar(group.scale.x).add(group.position);
      planetMat.uniforms.uMoonRadius.value = 1.32 * group.scale.x;
      moonMat.uniforms.uEarthWorldPos.value.copy(group.position);
      moonMat.uniforms.uEarthRadius.value = 7.2 * group.scale.x;
      moonPoi.localPos.set(moonPos.x, moonPos.y + 1.75, moonPos.z);

      if (isRealEarth) {
        satGroup.visible = state.showSatellites;
        if (state.showSatellites) {
          for (const s of satObjs) {
            s.meanAnomaly = (s.meanAnomaly + simSecDelta * s.radPerSimSec) % (Math.PI * 2);
            keplerPosition3D(s.sat.rVis, s.sat.e, solveKeplerE(s.meanAnomaly, s.sat.e), s.incR, s.raanR, s.argpR, moonPos);
            s.node.position.copy(moonPos);
            s.node.lookAt(0, 0, 0);
            s.poi.localPos.set(moonPos.x, moonPos.y + 0.35, moonPos.z);
          }
        }
      }
    }
  };
}

export function buildOceanPlaneLayer(seedStr, mode, state) {
  const group = new THREE.Group();
  const rand = mulberry32(hashString(seedStr + (mode === 0 ? ':L5' : ':L6')));
  const solarP = getActiveSolarPlanet(state);
  const pal = (solarP && solarP.l4Palette) ? solarP.l4Palette : getActiveSupercluster(state).exoPalette;
  const geo = new THREE.PlaneGeometry(54, 54, 48, 48);
  if (mode === 0) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, -(pos.getX(i) * pos.getX(i) + pos.getY(i) * pos.getY(i)) * 0.009);
    geo.computeVertexNormals();
  }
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
    return { group, pois: [], materials: [mat], baseOpacities: [1.0], update(dt, elapsed) { mat.uniforms.uTime.value = elapsed; } };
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
  return { group, pois: [], materials: [mat], baseOpacities: [1.0], update(dt, elapsed) { mat.uniforms.uTime.value = elapsed; } };
}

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
    transparent: true
  }));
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
  const isCustomEarth = isRealEarthBranch(state) && !!state.customEarthTarget;
  if (!isCustomEarth && isWorldWonderBranch(state)) {
    const site = getActiveEarthSite(state);
    if (site) return buildL7WorldWonder(site);
  }
  const group = new THREE.Group();
  const seedInt = hashString(seedStr + ':L7'), noise = new ProceduralNoise(seedInt), rand = mulberry32(seedInt);
  const solarP = getActiveSolarPlanet(state);
  const pal = (solarP && solarP.l4Palette) ? solarP.l4Palette : getActiveSupercluster(state).exoPalette;
  const isTaiwan = !isCustomEarth && isRealTaiwanBranch(state);
  const useRealSat = isTaiwan || isCustomEarth;
  const gridRes = window.innerWidth < 768 ? 112 : 160, planeSize = 36;
  const geo = new THREE.PlaneGeometry(planeSize, planeSize, gridRes, gridRes);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, count = pos.count;
  const elevations = new Float32Array(count), slopes = new Float32Array(count);
  let maxPeakMeters = isTaiwan ? 3952 : Math.round(3100 + rand() * 2400);
  const baseLat = isCustomEarth ? state.customEarthTarget.lat : (isTaiwan ? 23.62 : ((rand() - 0.5) * 90));
  const baseLon = isCustomEarth ? state.customEarthTarget.lon : (isTaiwan ? 120.95 : ((rand() - 0.5) * 300));
  let satSourceLabel = isTaiwan ? 'Esri 衛星 + SRTM (離線)' : (isCustomEarth ? 'NASA Blue Marble (載入高清圖磚中)' : '系外地形模擬');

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

  if (!useRealSat) {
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
    transparent: true
  });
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
      const meters = useRealSat
        ? Math.round(y > 0 ? Math.pow(y / 3.85, 1 / 1.08) * scaleM : (y / 0.22) * 3000)
        : Math.round((y > 0 ? Math.pow(y / 3.7, 1 / 1.18) : y / 0.25) * maxPeakMeters);
      const latSpan = isCustomEarth ? 1.1 : 1.98;
      const lonSpan = isCustomEarth ? 1.1 / Math.max(0.25, Math.cos(baseLat * Math.PI / 180)) : 2.18;
      const latVal = baseLat - (localPt.z / (planeSize * 0.5)) * latSpan;
      const lonVal = baseLon + (localPt.x / (planeSize * 0.5)) * lonSpan;
      let biome = useRealSat ? '深海海盆' : '系外深海盆地';
      if (meters > 3200) biome = useRealSat ? '高山寒原 / 主脊' : '冰岩高峰脊';
      else if (meters > 1800) biome = useRealSat ? '高山山地帶' : '高海拔裸岩帶';
      else if (meters > 550) biome = useRealSat ? '丘陵與山地' : '中海拔丘陵帶';
      else if (meters > 15) biome = useRealSat ? '平原 / 盆地 / 台地' : '沿岸台地';
      else if (meters > -180) biome = '大陸棚淺海';
      return { '地理座標': `${Math.abs(latVal).toFixed(2)}°${latVal >= 0 ? 'N' : 'S'}, ${Math.abs(lonVal).toFixed(2)}°${lonVal >= 0 ? 'E' : 'W'}`, 'SRTM 海拔': meters >= 0 ? `+${meters.toLocaleString()} m` : `${meters.toLocaleString()} m`, '地貌分帶': biome, '圖資來源': satSourceLabel };
    },
    update(dt, elapsed, skyHorizonCol) {
      terrainMat.uniforms.uTime.value = elapsed;
      terrainMat.uniforms.uRayTrace.value = state.rayTraceEnabled ? 1.0 : 0.0;
      if (skyHorizonCol) terrainMat.uniforms.uSkyHorizon.value.copy(skyHorizonCol);
    }
  };
}

export function buildInterstellar(seedStr, state) {
  const group = new THREE.Group();
  const rand = mulberry32(hashString(seedStr + ':INTERSTELLAR'));

  // Local Bubble faint ionized gas dust shell (~300 ly radius surrounding Sol)
  const dustCount = window.innerWidth < 768 ? 900 : 1800;
  const dPos = new Float32Array(dustCount * 3);
  const dCol = new Float32Array(dustCount * 3);
  const c1 = new THREE.Color(0x38bdf8), c2 = new THREE.Color(0xc084fc), tc = new THREE.Color();
  for (let i = 0; i < dustCount; i++) {
    const r = 3.0 + Math.pow(rand(), 0.72) * 32.0;
    const th = rand() * Math.PI * 2;
    const ph = Math.acos(2 * rand() - 1);
    dPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    dPos[i * 3 + 1] = r * Math.cos(ph) * 0.72;
    dPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    tc.lerpColors(c1, c2, rand()).multiplyScalar(0.5);
    dCol[i * 3] = tc.r; dCol[i * 3 + 1] = tc.g; dCol[i * 3 + 2] = tc.b;
  }
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  dGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
  const dMat = new THREE.PointsMaterial({ size: 0.35, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  group.add(new THREE.Points(dGeo, dMat));

  // Parsec reference rings (10 ly & 40 ly)
  const ringPts = [];
  [10.0, 24.0].forEach((rad) => {
    for (let s = 0; s < 96; s++) {
      const a1 = (s / 96) * Math.PI * 2, a2 = ((s + 1) / 96) * Math.PI * 2;
      ringPts.push(Math.cos(a1) * rad, 0, Math.sin(a1) * rad, Math.cos(a2) * rad, 0, Math.sin(a2) * rad);
    }
  });
  const rMat = new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.3, depthWrite: false });
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(ringPts, 3)), rMat));

  const extraMats = [];
  const pois = [];
  let alphaAB = null, siriusAB = null;

  NEARBY_STARS_NEBULAE.forEach((st, i) => {
    let pos;
    if (st.distLy === 0) {
      pos = new THREE.Vector3(0, 0, 0);
    } else if (st.isNebula) {
      pos = raDecToEclipticVec3(st.ra, st.dec, st.distLy > 3000 ? 31.0 : 27.5);
    } else {
      const visR = 5.5 + Math.log10(1 + st.distLy) * 11.2;
      pos = raDecToEclipticVec3(st.ra, st.dec, visR);
    }

    const starGroup = new THREE.Group();
    starGroup.position.copy(pos);
    group.add(starGroup);

    const glowMat = new THREE.SpriteMaterial({
      map: st.isNebula ? WARM_GLOW_TEX : GLOW_TEX,
      color: st.nodeColor,
      transparent: true,
      opacity: st.isNebula ? 0.85 : 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    extraMats.push(glowMat);
    const sp = new THREE.Sprite(glowMat);
    const sz = st.isNebula ? 6.5 : Math.max(1.8, Math.min(4.8, 1.8 + Math.pow(Math.max(0.01, st.lumSolar), 0.16) * 1.4));
    sp.scale.set(sz, sz, 1);
    starGroup.add(sp);

    if (st.isNebula) {
      const nRand = mulberry32(hashString('NEB-' + st.id));
      const nPts = 140;
      const nPos = new Float32Array(nPts * 3);
      const nCol = new Float32Array(nPts * 3);
      const cA = new THREE.Color(st.id === 'm42' ? 0xf472b6 : 0xf59e0b);
      const cB = new THREE.Color(st.id === 'm42' ? 0x38bdf8 : 0x10b981);
      const nc = new THREE.Color();
      for (let k = 0; k < nPts; k++) {
        const th = nRand() * Math.PI * 2;
        const ph = Math.acos(2 * nRand() - 1);
        const rr = 0.6 + Math.pow(nRand(), 0.7) * 4.2;
        nPos[k * 3] = rr * Math.sin(ph) * Math.cos(th) * (st.id === 'm16' ? 0.65 : 1.15);
        nPos[k * 3 + 1] = rr * Math.cos(ph) * (st.id === 'm16' ? 1.35 : 0.85);
        nPos[k * 3 + 2] = rr * Math.sin(ph) * Math.sin(th);
        nc.lerpColors(cA, cB, nRand());
        nCol[k * 3] = nc.r; nCol[k * 3 + 1] = nc.g; nCol[k * 3 + 2] = nc.b;
      }
      const nGeo = new THREE.BufferGeometry();
      nGeo.setAttribute('position', new THREE.BufferAttribute(nPos, 3));
      nGeo.setAttribute('color', new THREE.BufferAttribute(nCol, 3));
      const nMat = new THREE.PointsMaterial({ size: 0.92, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false });
      extraMats.push(nMat);
      starGroup.add(new THREE.Points(nGeo, nMat));
    }

    // Binary companion orbit visualization for Alpha Centauri A/B and Sirius A/B
    if (st.id === 'alpha_cen' || st.id === 'sirius') {
      const compMat = new THREE.SpriteMaterial({ map: GLOW_TEX, color: st.id === 'sirius' ? 0xe0f2fe : 0xfb923c, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
      extraMats.push(compMat);
      const comp = new THREE.Sprite(compMat);
      comp.scale.set(1.35, 1.35, 1);
      starGroup.add(comp);
      const binState = { mesh: comp, angle: i * 1.1, periodYr: st.binPeriodYr, incR: (st.binIncDeg || 60) * Math.PI / 180, ecc: st.binEcc || 0.5, a: 2.2 };
      if (st.id === 'alpha_cen') alphaAB = binState;
      else siriusAB = binState;
    }

    if (st.distLy > 0 && !st.isNebula) {
      const rayMat = new THREE.LineBasicMaterial({ color: st.nodeColor, transparent: true, opacity: 0.22, depthWrite: false });
      extraMats.push(rayMat);
      group.add(new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, pos.x, pos.y, pos.z], 3)), rayMat));
    }

    pois.push({
      index: i,
      name: st.name,
      type: st.type,
      desc: st.desc,
      photoKey: st.photoKey || null,
      localPos: pos.clone(),
      isInfoOnly: !!st.isNebula || (st.id !== 'sol' && !st.exoSystemId),
      metrics: st.metrics
    });
  });

  const tmpBin = new THREE.Vector3();
  return {
    group,
    pois,
    materials: [dMat, rMat, ...extraMats],
    baseOpacities: [0.55, 0.3, ...extraMats.map((m) => m.opacity)],
    update(dt) {
      const yrDelta = (dt * Math.max(1e6, state.timeMultiplier)) / 31557600;
      for (const bin of [alphaAB, siriusAB]) {
        if (!bin) continue;
        bin.angle = (bin.angle + (yrDelta / bin.periodYr) * Math.PI * 2 * 0.25) % (Math.PI * 2);
        keplerPosition3D(bin.a, bin.ecc, solveKeplerE(bin.angle, bin.ecc), bin.incR, 0.3, 0.7, tmpBin);
        bin.mesh.position.copy(tmpBin);
      }
    }
  };
}

export function buildOortHeliosphere(seedStr, state) {
  const group = new THREE.Group();
  const rand = mulberry32(hashString(seedStr + ':OORT'));

  // Outer icy spherical Oort Cloud shell (~1,800 cometary nuclei)
  const oortCount = window.innerWidth < 768 ? 1000 : 2000;
  const oPos = new Float32Array(oortCount * 3);
  const oCol = new Float32Array(oortCount * 3);
  const cIce = new THREE.Color(0x93c5fd), cDust = new THREE.Color(0x64748b), tc = new THREE.Color();
  for (let i = 0; i < oortCount; i++) {
    const r = i < oortCount * 0.28 ? (5.0 + rand() * 3.5) : (16.0 + Math.pow(rand(), 0.55) * 19.0);
    const th = rand() * Math.PI * 2;
    const ph = i < oortCount * 0.28 ? (Math.PI * 0.5 + (rand() - 0.5) * 0.42) : Math.acos(2 * rand() - 1);
    oPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    oPos[i * 3 + 1] = r * Math.cos(ph);
    oPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    tc.lerpColors(cDust, cIce, rand());
    oCol[i * 3] = tc.r; oCol[i * 3 + 1] = tc.g; oCol[i * 3 + 2] = tc.b;
  }
  const oGeo = new THREE.BufferGeometry();
  oGeo.setAttribute('position', new THREE.BufferAttribute(oPos, 3));
  oGeo.setAttribute('color', new THREE.BufferAttribute(oCol, 3));
  const oMat = new THREE.PointsMaterial({ size: 0.38, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
  group.add(new THREE.Points(oGeo, oMat));

  // Reference shells: Kuiper Belt (39.5 AU -> r=6.5), Termination Shock (90 AU -> r=10.2), Heliopause (121 AU -> r=12.8)
  const extraMats = [];
  [
    { r: 6.5, col: 0x94a3b8, op: 0.34 },
    { r: 10.2, col: 0x38bdf8, op: 0.38 },
    { r: 12.8, col: 0x60a5fa, op: 0.45 }
  ].forEach((ringSpec) => {
    const pts = [];
    for (let s = 0; s < 96; s++) {
      const a1 = (s / 96) * Math.PI * 2, a2 = ((s + 1) / 96) * Math.PI * 2;
      pts.push(Math.cos(a1) * ringSpec.r, 0, Math.sin(a1) * ringSpec.r, Math.cos(a2) * ringSpec.r, 0, Math.sin(a2) * ringSpec.r);
    }
    const rMat = new THREE.LineBasicMaterial({ color: ringSpec.col, transparent: true, opacity: ringSpec.op, depthWrite: false });
    extraMats.push(rMat);
    group.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), rMat));
  });

  // Heliopause nose ellipsoid tint
  const hpMat = new THREE.MeshBasicMaterial({ color: 0x0284c7, wireframe: true, transparent: true, opacity: 0.14, depthWrite: false });
  extraMats.push(hpMat);
  const hpMesh = new THREE.Mesh(new THREE.SphereGeometry(12.8, 22, 14), hpMat);
  hpMesh.scale.set(1.12, 0.92, 1.35);
  group.add(hpMesh);

  // Inner Solar Sun beacon
  const sunGlowMat = new THREE.SpriteMaterial({ map: WARM_GLOW_TEX, color: 0xfef08a, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false });
  extraMats.push(sunGlowMat);
  const sunSp = new THREE.Sprite(sunGlowMat);
  sunSp.scale.set(4.5, 4.5, 1);
  group.add(sunSp);

  const pois = [
    {
      index: 0,
      name: '內太陽系與古柏帶入口 (→ 211 AU)',
      type: '進入太陽系八大行星與探測器軌道',
      desc: '自日球層外圍俯瞰內太陽系，中央為 1.00 L☉ 太陽及海王星（30 AU）、古柏帶冥王星（39.5 AU，傾角 17.14°）所在黃道面。',
      localPos: new THREE.Vector3(0, 0, 0),
      photoKey: 'sun',
      metrics: { '日球層頂': '~121 AU (Heliopause)', '古柏帶主帶': '30–50 AU (含冥王星)', '太陽系佔質': '太陽 99.86%' }
    }
  ];

  // Voyager 1 & Voyager 2 trajectories (+35 deg North / -48 deg South)
  const vTraj = [];
  OORT_HELIOSPHERE_BODIES.forEach((b, idx) => {
    let pos;
    if (b.id === 'voyager1' || b.id === 'voyager2') {
      const deg2r = Math.PI / 180;
      const distR = b.id === 'voyager1' ? 16.4 : 14.5;
      const raR = (b.raDeg || 260) * deg2r;
      const incR = b.incDeg * deg2r;
      pos = new THREE.Vector3(
        Math.cos(raR) * Math.cos(incR) * distR,
        Math.sin(incR) * distR,
        Math.sin(raR) * Math.cos(incR) * distR
      );
      const rayPts = [0, 0, 0, pos.x * 1.15, pos.y * 1.15, pos.z * 1.15];
      const vLineMat = new THREE.LineBasicMaterial({ color: b.id === 'voyager1' ? 0x38bdf8 : 0x34d399, transparent: true, opacity: 0.72, depthWrite: false });
      extraMats.push(vLineMat);
      group.add(new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(rayPts, 3)), vLineMat));

      const spMat = new THREE.SpriteMaterial({ map: GLOW_TEX, color: b.id === 'voyager1' ? 0x7dd3fc : 0x6ee7b7, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false });
      extraMats.push(spMat);
      const sp = new THREE.Sprite(spMat);
      sp.position.copy(pos);
      sp.scale.set(2.2, 2.2, 1);
      group.add(sp);
      vTraj.push({ sprite: sp, basePos: pos.clone(), dir: pos.clone().normalize() });
    } else if (b.id === 'heliopause') {
      pos = new THREE.Vector3(12.8, 1.2, 0);
    } else {
      pos = new THREE.Vector3(-21.0, 9.5, 11.0);
    }
    pois.push({
      index: idx + 1,
      name: b.name,
      type: b.type,
      desc: b.desc,
      photoKey: b.photoKey || null,
      localPos: pos.clone(),
      isInfoOnly: true,
      metrics: b.metrics
    });
  });

  // Pluto marker inside Kuiper Belt
  const plutoPos = keplerPosition3D(6.5, 0.2488, 0.9, 17.14 * Math.PI / 180, 110.3 * Math.PI / 180, 113.8 * Math.PI / 180, new THREE.Vector3());
  const plMat = new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xfde68a, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });
  extraMats.push(plMat);
  const plSp = new THREE.Sprite(plMat);
  plSp.position.copy(plutoPos);
  plSp.scale.set(1.6, 1.6, 1);
  group.add(plSp);
  pois.push({
    index: 99,
    name: '冥王星 Pluto (古柏帶矮行星)',
    type: '39.48 AU • 傾角 17.14° / e=0.2488',
    desc: SOLAR_SYSTEM_DATA[8].desc,
    photoKey: 'pluto',
    localPos: plutoPos.clone(),
    isInfoOnly: true,
    metrics: SOLAR_SYSTEM_DATA[8].metrics
  });

  return {
    group,
    pois,
    materials: [oMat, ...extraMats],
    baseOpacities: [0.72, ...extraMats.map((m) => m.opacity)],
    update(dt, elapsed) {
      group.rotation.y += dt * 0.009;
      vTraj.forEach((v, idx) => {
        const pulse = Math.sin(elapsed * 1.4 + idx) * 0.28;
        v.sprite.position.copy(v.basePos).addScaledVector(v.dir, pulse);
      });
    }
  };
}

export function buildSpacecraftScale(state) {
  const group = new THREE.Group();
  // 10-meter calibration floor grid (1 unit = 4 meters -> ISS 109m = 27.25 units, JWST 21.2m = 5.3 units, Parker 3m = 0.75 units)
  const scaleFactor = 0.25;
  const gridPts = [];
  const half = 15, step = 2.5; // step = 10m
  for (let i = -half; i <= half; i += step) {
    gridPts.push(i, -2.5, -half, i, -2.5, half);
    gridPts.push(-half, -2.5, i, half, -2.5, i);
  }
  const gMat = new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.45, depthWrite: false });
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3)), gMat));

  const extraMats = [];
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.65, roughness: 0.28, transparent: true, opacity: 1.0 });
  const solarMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x0f172a, metalness: 0.4, roughness: 0.35, transparent: true, opacity: 1.0 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x78350f, emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.2, transparent: true, opacity: 1.0 });
  const shieldMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.25, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
  extraMats.push(metalMat, solarMat, goldMat, shieldMat);

  group.add(new THREE.DirectionalLight(0xffffff, 2.2));
  const dl = new THREE.DirectionalLight(0xffffff, 2.2);
  dl.position.set(12, 18, 10);
  group.add(dl);
  group.add(new THREE.AmbientLight(0x94a3b8, 1.1));

  // 1) ISS (109 m x 73 m -> 27.25 x 18.25 units) at x = -2.5
  const issGroup = new THREE.Group();
  issGroup.position.set(-2.5, 2.2, 0);
  const truss = new THREE.Mesh(new THREE.BoxGeometry(109 * scaleFactor * 0.9, 0.32, 0.42), metalMat);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 58 * scaleFactor * 0.72), metalMat);
  issGroup.add(truss, spine);
  [-11.2, -8.8, 8.8, 11.2].forEach((px) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 73 * scaleFactor * 0.46), solarMat);
    wing.position.set(px, 0.1, 4.8);
    const wing2 = wing.clone();
    wing2.position.set(px, 0.1, -4.8);
    issGroup.add(wing, wing2);
  });
  group.add(issGroup);

  // 2) JWST (21.2 m x 14.2 m sunshield, 6.5 m gold primary mirror) at x = 8.5, z = 8.5
  const jwstGroup = new THREE.Group();
  jwstGroup.position.set(8.5, 2.2, 7.5);
  const shieldGeo = new THREE.PlaneGeometry(21.2 * scaleFactor, 14.2 * scaleFactor);
  const shield = new THREE.Mesh(shieldGeo, shieldMat);
  shield.rotation.x = -Math.PI / 2;
  const mirror = new THREE.Mesh(new THREE.CylinderGeometry(6.5 * scaleFactor * 0.5, 6.5 * scaleFactor * 0.5, 0.25, 6), goldMat);
  mirror.rotation.x = Math.PI * 0.42;
  mirror.position.set(0, 1.25, 0);
  jwstGroup.add(shield, mirror);
  group.add(jwstGroup);

  // 3) Parker Solar Probe (3.0 m x 2.3 m) at x = -7.0, z = 8.8
  const pspGroup = new THREE.Group();
  pspGroup.position.set(-7.0, 2.2, 8.8);
  const tps = new THREE.Mesh(new THREE.CylinderGeometry(2.3 * scaleFactor * 0.5, 2.3 * scaleFactor * 0.5, 0.12, 6), new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.98 }));
  tps.rotation.z = Math.PI * 0.5;
  const pspBody = new THREE.Mesh(new THREE.BoxGeometry(3.0 * scaleFactor, 0.35, 0.35), goldMat);
  pspGroup.add(tps, pspBody);
  const pspBeaconMat = new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xfb923c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  extraMats.push(pspBeaconMat);
  const pspGlow = new THREE.Sprite(pspBeaconMat);
  pspGlow.scale.set(2.4, 2.4, 1);
  pspGroup.add(pspGlow);
  group.add(pspGroup);

  const pois = [
    {
      index: 0,
      name: SPACECRAFT_SCALE_DATA[0].name,
      type: '全長 109 m × 寬 73 m • 質量 ~420 噸',
      desc: SPACECRAFT_SCALE_DATA[0].desc + '（底部方格網每格 = 10 公尺真實比例對照）',
      photoKey: 'iss',
      localPos: issGroup.position.clone().add(new THREE.Vector3(0, 1.8, 0)),
      metrics: { '尺寸 (長×寬)': '109 m × 73 m', '質量': '~420,000 kg', '軌道速度': '7.66 km/s (51.6°)', '比例尺': '網格每格 10 m' }
    },
    {
      index: 1,
      name: SPACECRAFT_SCALE_DATA[1].name,
      type: '遮陽板 21.2 × 14.2 m • 6.5 m 主鏡',
      desc: SPACECRAFT_SCALE_DATA[1].desc,
      photoKey: 'jwst',
      localPos: jwstGroup.position.clone().add(new THREE.Vector3(0, 1.6, 0)),
      metrics: { '遮陽板尺寸': '21.2 × 14.2 m', '主鏡口徑': '6.5 m (18 片鍍金鈹)', '質量': '~6,161 kg', 'L2 位置': '距地 150 萬 km' }
    },
    {
      index: 2,
      name: SPACECRAFT_SCALE_DATA[2].name,
      type: '全長 ~3.0 m • 685 kg • 最高 192 km/s',
      desc: SPACECRAFT_SCALE_DATA[2].desc,
      photoKey: 'parker',
      localPos: pspGroup.position.clone().add(new THREE.Vector3(0, 1.2, 0)),
      metrics: { '尺寸 / 隔熱盾': '~3.0 m × 2.3 m', '發射質量': '685 kg', '峰值速度': '192 km/s (NASA 最快)', '近日點': '0.046 AU' }
    }
  ];

  return {
    group,
    pois,
    materials: [gMat, ...extraMats, tps.material],
    baseOpacities: [0.45, ...extraMats.map((m) => m.opacity), 0.98],
    update(dt, elapsed) {
      issGroup.rotation.y = Math.sin(elapsed * 0.15) * 0.08;
      jwstGroup.rotation.y += dt * 0.12;
      pspGroup.rotation.y -= dt * 0.25;
    }
  };
}

export function buildMicroScale(state) {
  const group = new THREE.Group();
  const rand = mulberry32(hashString('QUANTUM-HYDROGEN-PROTON-MODEL'));

  // 1) Hydrogen 1s Quantum Electron Probability Cloud (10^-10 m scale -> Bohr diameter ~1.06 Å)
  const cloudCount = window.innerWidth < 768 ? 1600 : 3200;
  const cPos = new Float32Array(cloudCount * 3);
  const cCol = new Float32Array(cloudCount * 3);
  const cCyan = new THREE.Color(0x38bdf8), cViolet = new THREE.Color(0xa855f7), tc = new THREE.Color();
  for (let i = 0; i < cloudCount; i++) {
    // 1s exponential radial distribution P(r) ~ r^2 e^(-2r/a0) approximated via Gamma(3) = sum of 3 exp variates
    const u1 = Math.max(1e-5, rand()), u2 = Math.max(1e-5, rand()), u3 = Math.max(1e-5, rand());
    const r = (-Math.log(u1 * u2 * u3)) * 3.8;
    const th = rand() * Math.PI * 2;
    const ph = Math.acos(2 * rand() - 1);
    cPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    cPos[i * 3 + 1] = r * Math.cos(ph);
    cPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    tc.lerpColors(cCyan, cViolet, Math.min(1, r / 18.0));
    cCol[i * 3] = tc.r; cCol[i * 3 + 1] = tc.g; cCol[i * 3 + 2] = tc.b;
  }
  const cloudGeo = new THREE.BufferGeometry();
  cloudGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
  cloudGeo.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
  const cloudMat = new THREE.PointsMaterial({ size: 0.42, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false });
  const cloudPts = new THREE.Points(cloudGeo, cloudMat);
  group.add(cloudPts);

  // Bohr orbit reference ring (a0 = 0.529 Å -> r=8)
  const bohrPts = [];
  for (let s = 0; s < 96; s++) {
    const a1 = (s / 96) * Math.PI * 2, a2 = ((s + 1) / 96) * Math.PI * 2;
    bohrPts.push(Math.cos(a1) * 8, 0, Math.sin(a1) * 8, Math.cos(a2) * 8, 0, Math.sin(a2) * 8);
  }
  const bohrMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, depthWrite: false });
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(bohrPts, 3)), bohrMat));

  // 2) Proton Quark-Gluon Core (10^-15 m scale, Revealed cleanly below exp -12.5)
  const nucGroup = new THREE.Group();
  const quarkSpecs = [
    { col: 0xf43f5e, phase: 0, name: 'u' },
    { col: 0x38bdf8, phase: (Math.PI * 2) / 3, name: 'u' },
    { col: 0x10b981, phase: (Math.PI * 4) / 3, name: 'd' }
  ];
  const nucMats = [];
  const quarkSprites = [];
  quarkSpecs.forEach((q) => {
    const qm = new THREE.SpriteMaterial({ map: GLOW_TEX, color: q.col, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    nucMats.push(qm);
    const sp = new THREE.Sprite(qm);
    sp.scale.set(2.2, 2.2, 1);
    nucGroup.add(sp);
    quarkSprites.push({ sp, phase: q.phase });
  });
  const gluonPts = [];
  for (let s = 0; s < 96; s++) {
    const a1 = (s / 96) * Math.PI * 2, a2 = ((s + 1) / 96) * Math.PI * 2;
    gluonPts.push(Math.cos(a1) * 2.1, Math.sin(a1 * 3) * 0.4, Math.sin(a1) * 2.1, Math.cos(a2) * 2.1, Math.sin(a2 * 3) * 0.4, Math.sin(a2) * 2.1);
  }
  const gluonMat = new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.55, depthWrite: false });
  nucMats.push(gluonMat);
  nucGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(gluonPts, 3)), gluonMat));
  group.add(nucGroup);

  const pois = [
    {
      index: 0,
      name: MICRO_SCALE_DATA.atom.name,
      type: '量子物理模型 (非光學影像) • 10⁻¹⁰ m (1.06 Å)',
      desc: MICRO_SCALE_DATA.atom.desc,
      localPos: new THREE.Vector3(0, 7.8, 0),
      isInfoOnly: true,
      metrics: { '波耳直徑': '1.058 Å (1.06×10⁻¹⁰ m)', '原子質量': '1.6736 × 10⁻²⁷ kg', '21 cm 譜線': '1420.41 MHz', '成像性質': '機率波函數理論模擬' }
    },
    {
      index: 1,
      name: MICRO_SCALE_DATA.nucleus.name,
      type: '核物理模型 (非光學影像) • 10⁻¹⁵ m (0.84 fm)',
      desc: MICRO_SCALE_DATA.nucleus.desc,
      localPos: new THREE.Vector3(0, 0, 0),
      isInfoOnly: true,
      metrics: { '質子半徑': '0.8414 fm (8.4×10⁻¹⁶ m)', '太陽 p-p 融合': '6.0 × 10⁸ 噸/秒', '普朗克下限': '1.62 × 10⁻³⁵ m (10⁻²⁰×)', '夸克組成': '2 上夸克 + 1 下夸克' }
    }
  ];

  return {
    group,
    pois,
    materials: [cloudMat, bohrMat, ...nucMats],
    baseOpacities: [0.82, 0.45, ...nucMats.map((m) => m.opacity)],
    update(dt, elapsed) {
      cloudPts.rotation.y += dt * 0.08;
      cloudPts.rotation.x += dt * 0.03;
      const isDeepNuc = state.currentExp < -12.6;
      const nucBlend = Math.max(0.2, Math.min(1.0, (-12.0 - state.currentExp) / 2.8));
      const scaleN = isDeepNuc ? (1.0 + Math.max(0, -13.5 - state.currentExp) * 0.9) : 0.35;
      nucGroup.scale.setScalar(scaleN);
      quarkSprites.forEach((q, idx) => {
        const a = elapsed * 2.4 + q.phase;
        q.sp.position.set(Math.cos(a) * 1.15, Math.sin(elapsed * 3.1 + idx) * 0.65, Math.sin(a) * 1.15);
      });
      if (state.currentExp < -13.2) {
        cloudMat.opacity = Math.max(0.05, (1.0 - nucBlend) * 0.82);
        bohrMat.opacity = Math.max(0.05, (1.0 - nucBlend) * 0.45);
      }
    }
  };
}


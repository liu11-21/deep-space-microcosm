// Deep-space cosmic layer builders (Skybox, L0 CMB, L1 Cosmic Web/HUDF, L2 Local Group, L3 Galaxy, L4 Interstellar, L5 Oort)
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

export function buildDeepSpaceSkybox(state) {
  const group = new THREE.Group();
  const rand = mulberry32(hashString('NASA-DEEP-FIELD-360'));
  const starCount = window.innerWidth < 768 ? 1400 : 2400;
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

  // 3D Geminid Meteor Shower (radiating from Gemini Castor RA 7.47h, Dec +32.2°)
  const meteorGroup = new THREE.Group();
  const gemRadVec = raDecToEclipticVec3(7.47, 32.2, 1.0).normalize();
  const gemRadPos = gemRadVec.clone().multiplyScalar(148);
  const radBeaconMat = new THREE.SpriteMaterial({
    map: GLOW_TEX,
    color: 0x34d399,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const radBeacon = new THREE.Sprite(radBeaconMat);
  radBeacon.position.copy(gemRadPos);
  radBeacon.scale.set(9.5, 9.5, 1);
  meteorGroup.add(radBeacon);

  // Tangent basis around radiant direction so streaks radiate outward on the celestial sphere
  const upRef = Math.abs(gemRadVec.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const tanU = new THREE.Vector3().crossVectors(upRef, gemRadVec).normalize();
  const tanV = new THREE.Vector3().crossVectors(gemRadVec, tanU).normalize();

  const METEOR_COUNT = 28;
  const mPositions = new Float32Array(METEOR_COUNT * 6);
  const mColors = new Float32Array(METEOR_COUNT * 6);
  const mGeo = new THREE.BufferGeometry();
  mGeo.setAttribute('position', new THREE.BufferAttribute(mPositions, 3));
  mGeo.setAttribute('color', new THREE.BufferAttribute(mColors, 3));
  const mMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  meteorGroup.add(new THREE.LineSegments(mGeo, mMat));
  meteorGroup.visible = false;
  group.add(meteorGroup);

  const mRand = mulberry32(hashString('GEMINID-2026-RADIANT'));
  const meteors = [];
  const headPalette = [
    new THREE.Color(0x6ee7b7),
    new THREE.Color(0xfde047),
    new THREE.Color(0x7dd3fc),
    new THREE.Color(0xffffff)
  ];
  for (let m = 0; m < METEOR_COUNT; m++) {
    const az = mRand() * Math.PI * 2;
    const isFireball = m % 6 === 0;
    meteors.push({
      dirX: Math.cos(az),
      dirY: Math.sin(az),
      phase: mRand(),
      speed: (isFireball ? 0.42 : 0.58) + mRand() * 0.45,
      angStart: 0.06 + mRand() * 0.14,
      angSpan: 0.24 + mRand() * 0.36,
      len: (isFireball ? 0.14 : 0.085) + mRand() * 0.06,
      col: headPalette[m % headPalette.length]
    });
  }
  const _mDir = new THREE.Vector3(), _mTang = new THREE.Vector3();

  function updateMeteorShower(dt, visAlpha) {
    const active = !!state.meteorShowerActive && visAlpha > 0.02;
    meteorGroup.visible = active;
    if (!active) return;
    radBeaconMat.opacity = 0.88 * visAlpha;
    mMat.opacity = 0.96 * visAlpha;
    for (let i = 0; i < METEOR_COUNT; i++) {
      const m = meteors[i];
      m.phase = (m.phase + dt * m.speed) % 1.0;
      const thetaHead = m.angStart + m.phase * m.angSpan;
      const thetaTail = Math.max(0.02, thetaHead - m.len * Math.sin(m.phase * Math.PI));
      const fade = Math.sin(m.phase * Math.PI);
      _mTang.set(
        tanU.x * m.dirX + tanV.x * m.dirY,
        tanU.y * m.dirX + tanV.y * m.dirY,
        tanU.z * m.dirX + tanV.z * m.dirY
      );
      // Tail vertex
      _mDir.copy(gemRadVec).multiplyScalar(Math.cos(thetaTail)).addScaledVector(_mTang, Math.sin(thetaTail)).multiplyScalar(148);
      mPositions[i * 6] = _mDir.x;
      mPositions[i * 6 + 1] = _mDir.y;
      mPositions[i * 6 + 2] = _mDir.z;
      mColors[i * 6] = m.col.r * 0.08 * fade;
      mColors[i * 6 + 1] = m.col.g * 0.08 * fade;
      mColors[i * 6 + 2] = m.col.b * 0.08 * fade;
      // Bright head vertex
      _mDir.copy(gemRadVec).multiplyScalar(Math.cos(thetaHead)).addScaledVector(_mTang, Math.sin(thetaHead)).multiplyScalar(148);
      mPositions[i * 6 + 3] = _mDir.x;
      mPositions[i * 6 + 4] = _mDir.y;
      mPositions[i * 6 + 5] = _mDir.z;
      mColors[i * 6 + 3] = m.col.r * fade;
      mColors[i * 6 + 4] = m.col.g * fade;
      mColors[i * 6 + 5] = m.col.b * fade;
    }
    mGeo.attributes.position.needsUpdate = true;
    mGeo.attributes.color.needsUpdate = true;
  }

  return { group, mat, zodiacGroup, zodiacEntries, geminidRadiantVec: gemRadPos, updateZodiacAppearance, updateMeteorShower };
}

export function buildL0CMB(state) {
  const group = new THREE.Group();
  const rand = mulberry32(hashString('NASA-PLANCK-CMB-93GLY'));
  const cmbTex = getAssetTexture('planck_cmb');

  // Inner Planck Cosmic Microwave Background all-sky sphere (PIA16873)
  const cmbGeo = new THREE.SphereGeometry(52, 48, 32);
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
  const nPts = window.innerWidth < 768 ? 1100 : 1800;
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
      type: `直徑 ${COSMIC_HORIZON_DATA.diameterGly} 億光年 • 宇宙年齡 ${(COSMIC_HORIZON_DATA.ageGyr * 10).toFixed(2)} 億年`,
      desc: `依據 NASA / ESA Planck 衛星實測：宇宙年齡 ${(COSMIC_HORIZON_DATA.ageGyr * 10).toFixed(2)} 億年（${COSMIC_HORIZON_DATA.ageGyr} Gyr）、哈伯常數 ${COSMIC_HORIZON_DATA.h0KmSMpc} km/s/Mpc，共動直徑約 ${COSMIC_HORIZON_DATA.diameterGly} 億光年（重子物質 ${COSMIC_HORIZON_DATA.ordinaryMatterPct}%、暗物質 ${COSMIC_HORIZON_DATA.darkMatterPct}%、暗能量 ${COSMIC_HORIZON_DATA.darkEnergyPct}%）。`,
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
      } else if (isVirgo) {
        // Spread Virgo galaxies cleanly around M87 within frame
        const vx = Math.max(-14, Math.min(14, (m.ra - 12.514) * 75 + (i - 1.5) * 6.5));
        const vy = Math.max(-8, Math.min(8, (m.dec - 12.391) * 1.9));
        const vz = Math.max(-10, Math.min(10, (m.distMly - 53.8) * 2.2));
        pos = new THREE.Vector3(vx, vy, vz);
      } else {
        const deltaDist = 5.4 + Math.log10(1 + m.distMly * 4.5) * 9.0;
        pos = raDecToEclipticVec3(m.ra, m.dec, deltaDist);
        pos.y = Math.max(-7.5, Math.min(7.5, pos.y * 0.72));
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
      { name: '天鵝座方向 (Kepler-186 宿主區)', type: '本地星臂延伸系外行星區', desc: '距地球約 579.2 光年的天鵝座方向銀河星場，孕育克卜勒太空望遠鏡確認的首顆宜居帶地球大小行星 Kepler-186 f 等系統。', r: 14.5, angOffset: barAngle + 1.68, metrics: { '結構地位': '本地／獵戶臂外緣區', '距太陽系': '579.2 光年 (NASA EA)', '代表系統': 'Kepler-186 (b–f)', '資料來源': 'NASA Exoplanet Archive' } },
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
      const cA = new THREE.Color(st.id === 'm42' ? 0xf472b6 : st.id === 'carina' ? 0x38bdf8 : 0xf59e0b);
      const cB = new THREE.Color(st.id === 'm42' ? 0x38bdf8 : st.id === 'carina' ? 0xfb923c : 0x10b981);
      const nc = new THREE.Color();
      for (let k = 0; k < nPts; k++) {
        const th = nRand() * Math.PI * 2;
        const ph = Math.acos(2 * nRand() - 1);
        const rr = 0.6 + Math.pow(nRand(), 0.7) * (st.id === 'carina' ? 4.8 : 4.2);
        nPos[k * 3] = rr * Math.sin(ph) * Math.cos(th) * (st.id === 'm16' ? 0.65 : st.id === 'carina' ? 1.35 : 1.15);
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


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
  REAL_PLANET_ASSET_KEY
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
  return SUPERCLUSTERS[state.branchPath[0]] || SUPERCLUSTERS[0];
}
export function isLaniakeaBranch(state) {
  return state.branchPath[0] === 0;
}
export function getBlackHoleType(state) {
  if (state.branchPath[0] === 0 && state.branchPath[1] === 3) return 'sgra';
  if (state.branchPath[0] === 1 && state.branchPath[1] === 0) return 'm87';
  if (state.branchPath[0] === 4 && state.branchPath[1] === 0) return 'ngc4889';
  return null;
}
export function isBlackHoleBranch(state) {
  return getBlackHoleType(state) !== null;
}
export function isSolarSystemBranch(state) {
  return isLaniakeaBranch(state) && state.branchPath[1] === 0;
}
export function getActiveSolarPlanet(state) {
  return isSolarSystemBranch(state) ? (SOLAR_SYSTEM_DATA[state.branchPath[2]] || SOLAR_SYSTEM_DATA[0]) : null;
}
export function isRealEarthBranch(state) {
  return isSolarSystemBranch(state) && state.branchPath[2] === 0;
}
export function getActiveEarthSite(state) {
  return isRealEarthBranch(state) ? (EARTH_SITES[state.branchPath[3]] || EARTH_SITES[0]) : null;
}
export function isRealTaiwanBranch(state) {
  return isRealEarthBranch(state) && state.branchPath[3] === 0;
}
export function isWorldWonderBranch(state) {
  return isRealEarthBranch(state) && state.branchPath[3] >= 1 && state.branchPath[3] < EARTH_SITES.length;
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

export function buildL1CosmicWeb(seedStr) {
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

  const pois = [];
  if (isLaniakeaBranch(state)) {
    [
      { name: '獵戶次旋臂 (Orion Spur • 太陽系)', type: '太陽系所在 • 距銀心 2.6 萬光年', desc: '太陽系位於英仙臂與人馬臂之間的獵戶次旋臂，公轉一圈稱為「銀河年」（約 2.3 億年）。', r: 12.2, angOffset: barAngle + 0.55, metrics: { '距銀心距離': '2.6 萬光年', '銀河年週期': '約 2.3 億年', '軌道速度': '220 km/s', '分支路徑': '太陽系 / 地球' } },
      { name: '英仙座主旋臂 (Perseus Arm)', type: '藍白超巨星與高溫星系區', desc: '銀河系主要高密度旋臂，孕育熾熱藍白 O/B 型大質量恆星與年輕系外行星。', r: 17.5, angOffset: barAngle + 1.75, metrics: { '結構地位': '主要恆星密度主臂', '距太陽系': '約 6,400 光年', '恆星光譜': 'B/A 型藍白主序星', '分支路徑': '獨立高溫星系' } },
      { name: '盾牌-半人馬主旋臂 (Scutum-Centaurus)', type: '紅矮星緻密適居星系區', desc: '伴隨暗黑分子塵埃帶與大量古老紅矮星與超巨星團的恆星誕生帶。', r: 15.2, angOffset: barAngle + 3.85, metrics: { '結構地位': '主要恆星密度主臂', '塵埃特徵': '內緣暗黑塵埃帶', '恆星光譜': 'M/K 型長壽矮星', '分支路徑': '緻密紅矮星系' } },
      { name: '銀河核心 • 人馬座 A* 黑洞', type: '中央棒狀核球 • 430 萬 M☉ (EHT)', desc: '銀河系中心超大質量黑洞人馬座 A*，點擊進入重力透鏡與 S2 恆星相對論軌道模擬。', r: 1.5, angOffset: barAngle, metrics: { '黑洞質量': '4.3 × 10⁶ M☉', '史瓦西半徑': '1,270 萬 km', 'S2 公轉週期': '16.05 年 (e=0.88)', '模式': '廣義相對論黑洞模擬' } }
    ].forEach((gt, i) => {
      const ang = gt.angOffset + (gt.r > 3 ? Math.log(gt.r * 0.28) * spiralTwist : 0);
      pois.push({ index: i, name: gt.name, type: gt.type, desc: gt.desc, localPos: new THREE.Vector3(Math.cos(ang) * gt.r, (rand() - 0.5) * 0.3, Math.sin(ang) * gt.r), parentMesh: diskGroup, metrics: gt.metrics });
    });
  } else if (sc.id === 1) {
    [
      { name: 'M87* 超大質量黑洞 (65 億 M☉)', type: 'EHT 黑洞與 5,000 光年噴流', desc: '人類首張直接拍攝的黑洞 M87*，伴隨近光速相對論電漿噴流。', pos: new THREE.Vector3(0, 2.0, 0), metrics: { '黑洞質量': '6.5 × 10⁹ M☉', '史瓦西半徑': '190 億 km', '噴流長度': '5,000 光年', '模式': 'EHT 黑洞模擬' } },
      { name: 'M87 球狀星團暈 (15,000 座)', type: '古老金屬貧乏橙矮星系', desc: 'M87 周圍環繞逾 15,000 座古老球狀星團（銀河系僅約 200 座），恆星年齡普遍逾百億年。', pos: new THREE.Vector3(12.5, 3.0, 6.2), metrics: { '球狀星團數': '~15,000 座', '典型星種': '古老 K 型橙矮星', '距地球': '5,500 萬光年', '星系分類': 'E0 巨橢圓' } },
      { name: 'M87 噴流震波節點 HST-1', type: '高能超巨星與電漿星區', desc: '位於相對論噴流路徑上的高能震波區，受強烈同步輻射與磁場擾動。', pos: new THREE.Vector3(0.4, 15.2, 0.2), metrics: { '節點名稱': 'HST-1 震波節', '輻射機制': '同步加速輻射', '典型星種': '高溫 B 型藍巨星', '所屬星系': 'M87 (Virgo A)' } }
    ].forEach((t, i) => pois.push({ index: i, name: t.name, type: t.type, desc: t.desc, localPos: t.pos, parentMesh: diskGroup, metrics: t.metrics }));
  } else if (sc.id === 2) {
    [
      { name: 'ESO 444-46 核心 (cD 超巨橢圓)', type: 'Abell 3558 主導星系 • 45 萬光年', desc: '夏普力超星系團核心 Abell 3558 的中心超巨 cD 橢圓星系，直徑逾銀河系四倍，吞併過無數鄰近星系。', pos: new THREE.Vector3(0, 1.2, 0), metrics: { '星系類型': 'cD 超巨橢圓', '星系直徑': '~450,000 光年', '紅移 z': '0.0469', '距離': '6.52 億光年' } },
      { name: 'Abell 3562 伴星系團', type: '電波暈劇烈併合星區', desc: 'Abell 3558 旁的活躍併合星系團，受劇烈星系團碰撞觸發星暴與電波暈。', pos: new THREE.Vector3(15.5, 0.8, -7.5), metrics: { '所屬團': 'Abell 3562', '物理特徵': '星系團級電波暈', '紅移 z': '0.049', '距離': '6.6 億光年' } },
      { name: 'SC1329-313 星系群', type: '剝離氣體旋臂星區', desc: '介於 A3558 與 A3562 之間的橋接星系群，富含被高溫星系際介質剝離中性氫的旋渦星系。', pos: new THREE.Vector3(-14.2, -0.5, 9.5), metrics: { '星群編號': 'SC1329-313', '物理效應': '衝壓剝離 (HI)', '紅移 z': '0.045', '所屬超團': 'Shapley SCl 124' } }
    ].forEach((t, i) => pois.push({ index: i, name: t.name, type: t.type, desc: t.desc, localPos: t.pos, parentMesh: diskGroup, metrics: t.metrics }));
  } else if (sc.id === 3) {
    [
      { name: 'NGC 1275 (Perseus A 核心)', type: '1.5 型西佛活躍星系核', desc: '英仙座星系團中心活躍星系，中心黑洞噴流在高溫 X 射線氣體中吹出巨型聲波氣泡。', pos: new THREE.Vector3(0, 1.0, 0), metrics: { '星系分類': 'Seyfert 1.5 / cD', '距離': '2.37 億光年', '紅移 z': '0.0176', '觀測衛星': 'Chandra / HST' } },
      { name: 'NGC 1275 磁場細絲星暴帶', type: '冷氣體絲狀恆星誕生區', desc: '長達 2 萬光年的發光磁場氣體細絲，在千萬度熱暈中竟能孕育新生藍白星團。', pos: new THREE.Vector3(12.2, 2.2, 8.5), metrics: { '細絲尺度': '~20,000 光年', '維持機制': '星系磁場束縛', '典型星種': '新生 F/A 型恆星', '所屬星團': 'Abell 426' } },
      { name: 'Abell 262 外圍星系區', type: '英仙-雙魚長城外緣星系', desc: '位於英仙-雙魚超星系團長城西段的富螺旋星系群。', pos: new THREE.Vector3(-14.5, -1.2, -9.2), metrics: { '星團編號': 'Abell 262', '所屬結構': '英仙-雙魚長城', '距離': '2.2 億光年', '恆星類型': '多元主序星系' } }
    ].forEach((t, i) => pois.push({ index: i, name: t.name, type: t.type, desc: t.desc, localPos: t.pos, parentMesh: diskGroup, metrics: t.metrics }));
  } else {
    [
      { name: 'NGC 4889 超大質量黑洞 (210 億 M☉)', type: '宇宙已知最大黑洞之一', desc: '后髮座星系團最巨型橢圓星系 NGC 4889，核心藏有 210 億倍太陽質量的極端黑洞（為 M87* 的三倍以上）！', pos: new THREE.Vector3(-8.8, 1.5, -2.2), metrics: { '黑洞質量': '2.1 × 10¹⁰ M☉', '史瓦西半徑': '約 620 億 km', '距地球': '3.08 億光年', '模式': '極端黑洞模擬' } },
      { name: 'NGC 4874 巨橢圓星系', type: '逾 30,000 座球狀星團', desc: '后髮座星系團另一座核心巨橢圓星系，周圍環繞超過三萬座古老球狀星團。', pos: new THREE.Vector3(9.2, 1.2, 2.6), metrics: { '星系分類': 'cD / E1 巨橢圓', '球狀星團': '>30,000 座', '距地球': '3.21 億光年', '所屬星團': 'Abell 1656' } },
      { name: 'NGC 4911 棒旋星系', type: '后髮座罕見活躍造星旋渦', desc: '在以橢圓星系為主的后髮座核心中少數仍保有旋臂與恆星形成的棒旋星系。', pos: new THREE.Vector3(1.5, -2.5, 13.8), metrics: { '星系分類': 'SBab 棒旋星系', '距離': '3.20 億光年', '演化特徵': '潮汐尾與恆星形成', '所屬星團': 'Abell 1656' } }
    ].forEach((t, i) => pois.push({ index: i, name: t.name, type: t.type, desc: t.desc, localPos: t.pos, parentMesh: diskGroup, metrics: t.metrics }));
  }

  if (isLaniakeaBranch(state)) {
    group.rotation.set(60.2 * (Math.PI / 180), 0, 0);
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
    { name: '人馬座 A* 事件視界', isCenter: true, desc: '位於銀河系正中心的超大質量黑洞（430 萬倍太陽質量），周圍吸積盤呈現重力透鏡彎曲與都卜勒不對稱亮度分布。', metrics: { '黑洞質量': bhMass, '史瓦西半徑': bhRs, '相對亮度': '都卜勒聚束不對稱增亮', '距地球': '26,670 光年' } },
    { name: 'S2 恆星 (S0-2 • 外部真實軌道)', a: 30.0, e: 0.8846, inc: 0.58, asc: 0.3, peri: 0.6, period: 16.05, col: 0xbae6fd, desc: '著名的 B 型主序星 S2，公轉週期 16.05 年、離心率 0.8846，近心點速度達 7,650 km/s（光速 2.55%），直接驗證愛因斯坦廣義相對論進動！', metrics: { '公轉週期': '16.05 年 (真實)', '離心率 e': '0.8846 (16.3× 速差)', '近心點速度': '~7,650 km/s', '相對亮度': 'B0V 藍巨星 (~10⁴ L☉)' } },
    { name: 'S38 恆星 (S-Star 外部軌道)', a: 24.0, e: 0.82, inc: -0.62, asc: 2.2, peri: 1.9, period: 19.2, col: 0xfde68a, desc: '銀心 S 星團成員之一，於高傾角橢圓軌道上繞行黑洞人馬座 A*。', metrics: { '公轉週期': '19.2 年', '離心率 e': '0.82', '中心黑洞': 'Sgr A* (EHT)', '史瓦西半徑': '1,270 萬 km' } },
    { name: 'S55 恆星 (外部短週期 S 星)', a: 15.0, e: 0.72, inc: 0.92, asc: 4.1, peri: 0.2, period: 12.8, col: 0xfca5a5, desc: '極近銀心黑洞的短週期恆星，展現明顯的克卜勒第二定律近心點加速現象。', metrics: { '公轉週期': '12.8 年', '離心率 e': '0.72', '物理效應': '重力紅移與史瓦西進動', '距地球': '26,670 光年' } }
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

function generateUniqueExoSystem(seedStr, sc, state) {
  const rand = mulberry32(hashString(seedStr + ':EXO-GEN'));
  const archetypes = [
    { label: 'B5V 藍白超巨星', kMin: 13500, kMax: 18500, starRad: 3.3, count: 4, lumScale: 12.0, desc: '極端炙熱的年輕藍白大質量恆星系統，強烈紫外線輻射主導內軌岩質與外軌氣態巨星。' },
    { label: 'M2V 緻密紅矮星系', kMin: 3100,  kMax: 3650,  starRad: 1.75, count: 6, lumScale: 0.12, desc: '類似 TRAPPIST-1 的長壽紅矮星緻密共面系統，多顆岩質行星緊密共振公轉於近距離適居帶。' },
    { label: 'K1V 橙矮星多環系', kMin: 4600,  kMax: 5250,  starRad: 2.15, count: 5, lumScale: 0.55, desc: '穩定長壽的橙矮星系統，外圍擁有多顆雙環巨行星與富含液態海洋的超級地球。' },
    { label: 'F4V 黃白巨行星系', kMin: 6400,  kMax: 7200,  starRad: 2.8,  count: 5, lumScale: 2.8,  desc: '高能黃白主序星系統，具有顯著離心率橢圓軌道、熱木星與外軌冰凍世界。' }
  ];
  const archIdx = (state.branchPath[0] * 3 + state.branchPath[1] + Math.floor(rand() * 2)) % archetypes.length;
  const arch = archetypes[archIdx];
  const kelvin = Math.round(arch.kMin + rand() * (arch.kMax - arch.kMin));
  const sysCode = `${sc.badge.split(' ')[0]}-${100 + Math.floor(rand() * 899)}`;
  const letters = ['b', 'c', 'd', 'e', 'f', 'g'];
  const pTypes = [
    { key: 'lava',      zh: '熔岩火山星',   desc: '緊鄰主星的高溫矽酸鹽熔岩世界，地表遍布熾熱岩漿裂谷。', rMin: 0.36, rMax: 0.52 },
    { key: 'exo_terra', zh: '海洋超級地球', desc: '位於該星系適居帶的液態海洋超級地球，具備板塊造山帶與雲層。', rMin: 0.54, rMax: 0.72 },
    { key: 'gas_exo',   zh: '系外氣態巨星', desc: '擁有高速彩色風暴帶的氣態巨行星，質量約木星數倍。', rMin: 0.95, rMax: 1.38 },
    { key: 'ice_world', zh: '冰殼海洋星',   desc: '表面覆蓋數十公里裂隙冰殼、地下藏有全球液態海洋的冰凍世界。', rMin: 0.48, rMax: 0.68 }
  ];

  const list = [];
  let curA = 5.4 + rand() * 1.4;
  for (let i = 0; i < arch.count; i++) {
    const pt = i === 0 && rand() < 0.65 ? pTypes[0] : (i === 1 ? pTypes[1] : pTypes[1 + Math.floor(rand() * 3)]);
    const au = Number((0.18 * Math.pow(1.95 + rand() * 0.45, i)).toFixed(2));
    const relFlux = Number((arch.lumScale / Math.max(0.04, au * au)).toFixed(au > 5 ? 4 : 2));
    const periodDays = Math.round(365.25 * Math.pow(au, 1.5) / Math.sqrt(Math.max(0.25, arch.lumScale * 0.4 + 0.5)));
    const hasRing = (pt.key === 'gas_exo' && rand() < 0.75) || (pt.key === 'ice_world' && rand() < 0.35);
    const hue = Math.floor(rand() * 360);
    const visB = Math.min(2.1, Math.max(0.22, Math.pow(Math.max(0.002, relFlux), 0.25)));
    const e = Number((0.02 + rand() * 0.21).toFixed(3));
    const inc = Number((0.5 + rand() * 8.5).toFixed(2));
    const obliq = Number((2 + rand() * 48).toFixed(1));
    list.push({
      poiIdx: i, key: pt.key, customSeed: `${seedStr}-P${i}`,
      name: `${sysCode} ${letters[i]} • ${pt.zh}`,
      shortName: `${sysCode} ${letters[i]}`,
      type: `${pt.zh} • 相對亮度 ${relFlux}×`,
      desc: `位於${sc.shortName}的${pt.desc} 軌道離心率 ${e}、傾角 ${inc}°，公轉週期 ${periodDays.toLocaleString()} 天。`,
      au, aVis: curA, e, inc, asc: rand() * 360, peri: rand() * 360, obliq,
      periodDays: Math.max(12, periodDays),
      rad: pt.rMin + rand() * (pt.rMax - pt.rMin),
      ring: hasRing ? 'exo_ring' : false, ringHue: hue,
      relFlux, fluxWm2: `${Math.round(relFlux * 1361).toLocaleString()} W/m²`, visBrightness: visB,
      metrics: { '公轉週期': `${periodDays.toLocaleString()} 天`, '相對亮度': `${relFlux}×`, '傾角 / 離心': `${inc}° / ${e}`, '主星光譜': arch.label }
    });
    curA += 3.6 + rand() * 2.4;
  }
  return { kelvin, spectralClass: arch.label, starRad: arch.starRad, sysCode, starDesc: arch.desc, planetsList: list };
}

export function buildL3StarSystem(seedStr, state, camera) {
  if (isBlackHoleBranch(state)) return buildL3BlackHole(state, camera);

  const group = new THREE.Group();
  const rand = mulberry32(hashString(seedStr + ':L3'));
  const sc = getActiveSupercluster(state);
  const isSolar = isSolarSystemBranch(state);
  if (isSolar) preloadSolarTextures();
  const ownedTextures = [];

  const exoSys = isSolar ? null : generateUniqueExoSystem(seedStr, sc, state);
  if (!isSolar) {
    group.rotation.set((rand() - 0.5) * 2.1, 0, (rand() - 0.5) * 2.1);
  }
  const kelvin = isSolar ? 5778 : exoSys.kelvin;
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
  for (let r = 8; r <= 28; r += 5) {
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
    type: isSolar ? '太陽系引力焦點 • 5,778 K' : `系外主星 • ${kelvin} K`,
    desc: isSolar ? '太陽系核心的 G2V 黃矮星（NASA 實測直徑 1,392,700 km = 地球 109 倍、質量 1.9885×10³⁰ kg = 地球 332,950 倍、體積可容納 130 萬顆地球，佔全太陽系總質量 99.86%）。核心 1,500 萬 K 核融合每秒將 6 億噸氫聚變為氦，表面光球溫度 5,778 K、總輻射光度 3.828×10²⁶ W，赤道自轉週期 25.05 天。' : exoSys.starDesc,
    localPos: new THREE.Vector3(0, starRad + 0.5, 0),
    isInfoOnly: true,
    metrics: isSolar
      ? { '光譜分類': 'G2V 黃矮星', '表面溫度': '5,778 K', '絕對亮度': '1.00 L☉', '質量佔比': '99.86%' }
      : { '光譜分類': spectralClass, '表面溫度': `${kelvin} K`, '行星數量': `${planetsList.length} 顆`, '所屬超團': sc.shortName }
  });

  planetsList.forEach((sp, i) => {
    const incR = sp.inc * deg2rad, ascR = sp.asc * deg2rad, periR = sp.peri * deg2rad;
    const pts = [];
    for (let seg = 0; seg <= 128; seg++) pts.push(keplerPosition3D(sp.aVis, sp.e, (seg / 128) * Math.PI * 2, incR, ascR, periR, new THREE.Vector3()));
    const isHighlight = sp.poiIdx === state.branchPath[2];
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
      localPos: pGroup.position.clone(), mesh: pGroup, spinMesh: pMesh, planetMat: pMat,
      aVis: sp.aVis, e: sp.e, incR, ascR, periR, meanAnomaly: startM, radPerSimDay, radPerSimSecSpin,
      periodDays: sp.periodDays, rotHours: rotHrs, metrics: sp.metrics
    };
    planetObjs.push(obj);
    pois.push(obj);
  });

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
  const solarAssetKey = solarP ? REAL_PLANET_ASSET_KEY[solarP.key] : null;
  const useRealPlanetMap = !!solarAssetKey;
  const dayTexInit = useRealPlanetMap ? getAssetTexture(solarAssetKey) : dummyTex;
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

  const atmoBaseOpacity = (solarP && solarP.key === 'mercury') ? 0.08 : 0.94;
  const atmoMat = new THREE.ShaderMaterial({
    vertexShader: EARTH_VERTEX_SHADER,
    fragmentShader: EARTH_ATMO_FRAGMENT_SHADER,
    uniforms: { uOpacity: { value: atmoBaseOpacity }, uSunDir: { value: sunDir }, uAtmoColor: { value: new THREE.Vector3(...pal.atmo) } },
    side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
  });
  group.add(new THREE.Mesh(new THREE.SphereGeometry(7.88, 64, 64), atmoMat));
  materials.push(atmoMat);
  baseOpacities.push(atmoBaseOpacity);

  const extraMats = [], ownedTextures = [];
  if ((solarP && solarP.ring === 'saturn') || (!isRealEarth && !solarP && (state.branchPath[2] === 2 || sc.id === 4))) {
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

  const moonInc = 5.14 * (Math.PI / 180), moonPts = [];
  for (let s = 0; s <= 96; s++) moonPts.push(keplerPosition3D(15.2, 0.0549, (s / 96) * Math.PI * 2, moonInc, 0.2, 0.4, new THREE.Vector3()));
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

  const pName = solarP ? solarP.shortName : sc.shortName;
  const exoSites = [
    { name: `${pName} • 造山高原區 A`, type: '高空探測著陸點', lat: 18.0, lon: 115.0, desc: `位於${pName}的劇烈構造隆起高原區，可下降檢視 400km 尺度地表地貌。`, metrics: { '相對亮度': solarP ? `${solarP.relFlux}× (${solarP.fluxWm2})` : '獨立恆星照度', '公轉週期': solarP ? solarP.metrics['公轉 / 速度'] : '系外軌道', '軸傾角': solarP ? `${solarP.obliq}°` : '21.5°', '目標': pName } },
    { name: `${pName} • 赤道峽谷帶 B`, type: '構造斷層探測區', lat: -12.0, lon: 155.0, desc: `沿${pName}赤道延伸的大型裂谷與盆地構造。`, metrics: { '相對亮度': solarP ? `${solarP.relFlux}×` : '系外照度', '公轉週期': solarP ? solarP.metrics['公轉 / 速度'] : '系外軌道', '緯度帶': '南緯 12°', '目標': pName } }
  ];

  const activeSites = isRealEarth ? EARTH_SITES : exoSites;
  const pois = activeSites.map((site, i) => ({ index: i, name: site.name, type: site.type, desc: site.desc, localPos: latLonToVec3(site.lat, site.lon, 7.38), parentMesh: planetMesh, metrics: site.metrics }));
  const moonPoi = {
    index: -1,
    name: isRealEarth ? '月球 Moon (天然衛星)' : `${pName} 主衛星`,
    type: isRealEarth ? '恆星月 27.32 天 • 5.14°' : '潮汐鎖定天然衛星',
    desc: isRealEarth ? '地球唯一的天然衛星，距地 384,400 km，軌道傾角 5.14° 且呈潮汐鎖定；恆星月 27.32 天、朔望月 29.53 天。' : `繞行${pName}的潮汐鎖定岩質天然衛星。`,
    localPos: new THREE.Vector3(),
    isInfoOnly: true,
    isMoon: true,
    metrics: isRealEarth ? { '恆星月': '27.32 天', '朔望月': '29.53 天', '傾角 / 離心': '5.14° / 0.055', '平均距離': '384,400 km' } : { '衛星性質': '潮汐鎖定', '軌道傾角': '5.14°', '離心率': '0.055', '宿主行星': pName }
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
        type: `NORAD #${sat.catnr} • ${sat.altKm.toLocaleString()} km`,
        desc: sat.desc,
        localPos: initPos.clone().add(new THREE.Vector3(0, 0.35, 0)),
        isInfoOnly: true, isMoon: true, isSatellite: true, satId: sat.id, satData: sat,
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

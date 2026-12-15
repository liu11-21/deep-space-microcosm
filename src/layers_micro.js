// Aerospace 1:1 Scale (L11) & Subatomic Quantum/Fusion (L12) builders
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
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.65, roughness: 0.28, transparent: false, opacity: 1.0 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.32, transparent: false, opacity: 1.0 });
  const solarMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x0f172a, metalness: 0.45, roughness: 0.30, transparent: false, opacity: 1.0 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x78350f, emissiveIntensity: 0.42, metalness: 0.90, roughness: 0.16, transparent: false, opacity: 1.0 });
  const shieldMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.58, roughness: 0.22, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.15, roughness: 0.55, transparent: false, opacity: 1.0 });
  [metalMat, darkMetalMat, solarMat, goldMat, carbonMat].forEach((m) => { m.userData.opaqueAtRest = true; });
  extraMats.push(metalMat, darkMetalMat, solarMat, goldMat, shieldMat, carbonMat);

  group.add(new THREE.DirectionalLight(0xffffff, 2.2));
  const dl = new THREE.DirectionalLight(0xffffff, 2.2);
  dl.position.set(12, 18, 10);
  group.add(dl);
  group.add(new THREE.AmbientLight(0x94a3b8, 1.1));

  // 1) ISS (109 m x 73 m -> 27.25 x 18.25 units) at x = -2.5
  const issGroup = new THREE.Group();
  issGroup.position.set(-2.5, 2.2, 0);
  const truss = new THREE.Mesh(new THREE.BoxGeometry(109 * scaleFactor * 0.9, 0.34, 0.44), metalMat);
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 58 * scaleFactor * 0.68, 14), metalMat);
  spine.rotation.x = Math.PI * 0.5;
  const kiboLab = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 2.8, 12), metalMat);
  kiboLab.rotation.z = Math.PI * 0.5;
  kiboLab.position.set(0.6, -0.1, 2.2);
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.35, 8), darkMetalMat);
  cupola.position.set(0, -0.42, 0.8);
  issGroup.add(truss, spine, kiboLab, cupola);
  // Dual white thermal radiators
  [-3.8, 3.8].forEach((rx) => {
    const radP = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 3.6), shieldMat);
    radP.position.set(rx, 0.22, -1.9);
    issGroup.add(radP);
  });
  [-11.2, -8.8, 8.8, 11.2].forEach((px) => {
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 73 * scaleFactor * 0.96), goldMat);
    mast.position.set(px, 0.1, 0);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 73 * scaleFactor * 0.45), solarMat);
    wing.position.set(px, 0.1, 4.9);
    const wing2 = wing.clone();
    wing2.position.set(px, 0.1, -4.9);
    issGroup.add(mast, wing, wing2);
  });
  group.add(issGroup);

  // 2) JWST (21.2 m x 14.2 m 5-layer Kapton sunshield + 18 hexagonal 6.5 m gold mirrors) at x = 8.5, z = 7.5
  const jwstGroup = new THREE.Group();
  jwstGroup.position.set(8.5, 2.2, 7.5);
  // 5-layer diamond sunshield
  const shieldShape = new THREE.Shape();
  const sw = 21.2 * scaleFactor * 0.5, sh = 14.2 * scaleFactor * 0.5;
  shieldShape.moveTo(0, sh);
  shieldShape.lineTo(sw, 0);
  shieldShape.lineTo(0, -sh);
  shieldShape.lineTo(-sw, 0);
  shieldShape.closePath();
  const baseShieldGeo = new THREE.ShapeGeometry(shieldShape);
  for (let lyr = 0; lyr < 5; lyr++) {
    const s = 1.0 - lyr * 0.045;
    const shMesh = new THREE.Mesh(baseShieldGeo, shieldMat);
    shMesh.rotation.x = -Math.PI / 2;
    shMesh.scale.set(s, s, 1);
    shMesh.position.y = lyr * 0.075;
    jwstGroup.add(shMesh);
  }
  // 18 hexagonal beryllium-gold mirror honeycomb array
  const mirrorAssy = new THREE.Group();
  mirrorAssy.position.set(0, 1.32, -0.35);
  mirrorAssy.rotation.x = 0.12;
  const hexR = 0.195;
  const hexGeo = new THREE.CylinderGeometry(hexR * 0.96, hexR * 0.96, 0.08, 6);
  hexGeo.rotateX(Math.PI * 0.5);
  const dx = hexR * Math.sqrt(3), dy = hexR * 1.5;
  // Two-ring honeycomb minus central optical baffle hole = 18 real segments
  for (let q = -2; q <= 2; q++) {
    for (let r = -2; r <= 2; r++) {
      if (Math.abs(q + r) > 2 || (q === 0 && r === 0)) continue;
      const seg = new THREE.Mesh(hexGeo, goldMat);
      seg.position.set((q + r * 0.5) * dx, r * dy, 0);
      // Slight concave parabolic mirror curvature
      const dist2 = seg.position.x * seg.position.x + seg.position.y * seg.position.y;
      seg.position.z = dist2 * 0.08;
      mirrorAssy.add(seg);
    }
  }
  const baffle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.45, 8), darkMetalMat);
  baffle.rotation.x = Math.PI * 0.5;
  baffle.position.z = 0.22;
  mirrorAssy.add(baffle);
  // Tripod struts & secondary mirror
  const secMirror = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), goldMat);
  secMirror.rotation.x = Math.PI * 0.5;
  secMirror.position.set(0, 0, 1.45);
  mirrorAssy.add(secMirror);
  [[0, 0.85], [-0.72, -0.52], [0.72, -0.52]].forEach(([sx, sy]) => {
    const pStart = new THREE.Vector3(sx, sy, 0.08);
    const pEnd = new THREE.Vector3(0, 0, 1.44);
    const dir = pEnd.clone().sub(pStart);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, dir.length(), 6), darkMetalMat);
    strut.position.copy(pStart).addScaledVector(dir, 0.5);
    strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mirrorAssy.add(strut);
  });
  jwstGroup.add(mirrorAssy);
  group.add(jwstGroup);

  // 3) Parker Solar Probe (3.0 m x 2.3 m TPS + hexagonal bus + 4 whip antennas) at x = -7.0, z = 8.8
  const pspGroup = new THREE.Group();
  pspGroup.position.set(-7.0, 2.2, 8.8);
  const tps = new THREE.Mesh(new THREE.CylinderGeometry(2.3 * scaleFactor * 0.5, 2.3 * scaleFactor * 0.5, 0.12, 6), carbonMat);
  tps.rotation.z = Math.PI * 0.5;
  tps.position.x = 0.36;
  const pspBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 3.0 * scaleFactor * 0.85, 6), goldMat);
  pspBody.rotation.z = Math.PI * 0.5;
  pspGroup.add(tps, pspBody);
  [-1, 1].forEach((sgn) => {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.95, 6), metalMat);
    ant.position.set(0.32, sgn * 0.52, sgn * 0.28);
    ant.rotation.x = sgn * 0.45;
    pspGroup.add(ant);
  });
  const pspBeaconMat = new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xfb923c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  extraMats.push(pspBeaconMat);
  const pspGlow = new THREE.Sprite(pspBeaconMat);
  pspGlow.scale.set(2.4, 2.4, 1);
  pspGroup.add(pspGlow);
  group.add(pspGroup);

  // 4) NASA Nancy Grace Roman Space Telescope (12.7 m long x 6.5 m span, 2.4 m mirror, slanted baffle cowl) at x = -8.5, z = -6.2
  const romanGroup = new THREE.Group();
  romanGroup.position.set(-8.5, 2.2, -6.2);
  const rBusHex = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.05, 6), goldMat);
  rBusHex.rotation.z = Math.PI * 0.5;
  rBusHex.position.x = -1.05;
  const rTubeHex = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.60, 1.85, 6), shieldMat);
  rTubeHex.rotation.z = Math.PI * 0.5;
  rTubeHex.position.x = 0.38;
  // Iconic slanted aperture sunshade cowl
  const rCowl = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 1.10, 8, 1, true, -Math.PI * 0.65, Math.PI * 1.3), shieldMat);
  rCowl.rotation.z = Math.PI * 0.5;
  rCowl.position.set(1.52, 0.08, 0);
  const rMirror = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.06, 20), metalMat);
  rMirror.rotation.z = Math.PI * 0.5;
  rMirror.position.set(1.18, 0, 0);
  // Wide deployable top solar/sunshield canopy & HGA dish
  const rSolar = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.05, 1.62), solarMat);
  rSolar.position.set(-0.05, 0.78, 0);
  const rDish = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.14, 14, 1, true), darkMetalMat);
  rDish.rotation.x = Math.PI;
  rDish.position.set(-0.92, 1.02, 0);
  romanGroup.add(rBusHex, rTubeHex, rCowl, rMirror, rSolar, rDish);
  group.add(romanGroup);

  // 5) Hubble Space Telescope HST (13.2 m x 12.0 m twin solar arrays, 2.4 m mirror, hinged aperture door) at x = 7.8, z = -6.2
  const hubbleGroup = new THREE.Group();
  hubbleGroup.position.set(7.8, 2.2, -6.2);
  const hBody = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 3.30 * scaleFactor * 4.0 * 0.25, 16), metalMat);
  hBody.rotation.z = Math.PI * 0.5;
  const hAft = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.95, 16), shieldMat);
  hAft.rotation.z = Math.PI * 0.5;
  hAft.position.x = -1.05;
  const hDoor = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.50, 0.05, 16), darkMetalMat);
  hDoor.position.set(1.72, 0.45, 0);
  hDoor.rotation.z = -0.55;
  const hWingL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 1.48), solarMat);
  hWingL.position.set(0.1, 0, 1.25);
  const hWingR = hWingL.clone();
  hWingR.position.set(0.1, 0, -1.25);
  const hHga = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.72, 6), metalMat);
  hHga.position.set(0.2, 0.62, 0);
  hubbleGroup.add(hBody, hAft, hDoor, hWingL, hWingR, hHga);
  group.add(hubbleGroup);

  const pois = [
    {
      index: 0,
      isInfoOnly: true,
      name: SPACECRAFT_SCALE_DATA[0].name,
      type: '全長 109 m × 寬 73 m • 質量 ~420 噸',
      desc: SPACECRAFT_SCALE_DATA[0].desc + '（底部方格網每格 = 10 公尺真實比例對照）',
      photoKey: 'iss',
      localPos: issGroup.position.clone().add(new THREE.Vector3(0, 1.8, 0)),
      metrics: { '尺寸 (長×寬)': '109 m × 73 m', '質量': '~420,000 kg', '軌道速度': '7.66 km/s (51.6°)', '比例尺': '網格每格 10 m' }
    },
    {
      index: 1,
      isInfoOnly: true,
      name: SPACECRAFT_SCALE_DATA[1].name,
      type: '遮陽板 21.2 × 14.2 m • 6.5 m 主鏡',
      desc: SPACECRAFT_SCALE_DATA[1].desc,
      photoKey: 'jwst',
      localPos: jwstGroup.position.clone().add(new THREE.Vector3(0, 1.6, 0)),
      metrics: { '遮陽板尺寸': '21.2 × 14.2 m', '主鏡口徑': '6.5 m (18 片鍍金鈹)', '質量': '~6,161 kg', 'L2 位置': '距地 150 萬 km' }
    },
    {
      index: 2,
      isInfoOnly: true,
      name: SPACECRAFT_SCALE_DATA[2].name,
      type: '全長 ~3.0 m • 685 kg • 最高 192 km/s',
      desc: SPACECRAFT_SCALE_DATA[2].desc,
      photoKey: 'parker',
      localPos: pspGroup.position.clone().add(new THREE.Vector3(0, 1.2, 0)),
      metrics: { '尺寸 / 隔熱盾': '~3.0 m × 2.3 m', '發射質量': '685 kg', '峰值速度': '192 km/s (NASA 最快)', '近日點': '0.046 AU' }
    },
    {
      index: 3,
      isInfoOnly: true,
      name: SPACECRAFT_SCALE_DATA[3].name,
      type: '全長 12.7 m • 2.4 m 主鏡 • 300.8 MP WFI',
      desc: SPACECRAFT_SCALE_DATA[3].desc,
      photoKey: 'roman',
      localPos: romanGroup.position.clone().add(new THREE.Vector3(0, 1.5, 0)),
      metrics: { '全長 × 翼展': '12.7 m × 6.5 m', '主鏡 / 儀器': '2.4 m • WFI + CGI', '發射質量': '4,166 kg (2026/8)', 'L2 軌道': '距地 150 萬 km' }
    },
    {
      index: 4,
      isInfoOnly: true,
      name: SPACECRAFT_SCALE_DATA[4].name,
      type: '全長 13.2 m • 太陽翼 12.0 m • 2.4 m 主鏡',
      desc: SPACECRAFT_SCALE_DATA[4].desc,
      photoKey: 'hubble',
      localPos: hubbleGroup.position.clone().add(new THREE.Vector3(0, 1.5, 0)),
      metrics: { '全長 × 翼展': '13.2 m × 12.0 m', '主鏡 / 質量': '2.4 m / 11,110 kg', '低地軌道': '~520 km (28.5°)', '任務年代': '1990 年至今' }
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
      romanGroup.rotation.y += dt * 0.10;
      hubbleGroup.rotation.y -= dt * 0.10;
    }
  };
}

export function buildMicroScale(state) {
  const group = new THREE.Group();
  const cloudCount = window.innerWidth < 768 ? 1800 : 3400;
  const cPos = new Float32Array(cloudCount * 3);
  const cCol = new Float32Array(cloudCount * 3);
  const cloudGeo = new THREE.BufferGeometry();
  cloudGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
  cloudGeo.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
  const cloudMat = new THREE.PointsMaterial({ size: 0.42, map: GLOW_TEX, vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const cloudPts = new THREE.Points(cloudGeo, cloudMat);
  group.add(cloudPts);

  let activeOrbital = (state && state.microOrbitalMode) || '1s';
  function populateOrbitalCloud(mode) {
    activeOrbital = mode || '1s';
    const rand = mulberry32(hashString(`HYDROGEN-WAVEFN-${activeOrbital}`));
    const cCyan = new THREE.Color(0x38bdf8), cViolet = new THREE.Color(0xa855f7), cAmber = new THREE.Color(0xfbbf24), tc = new THREE.Color();
    let i = 0, guard = 0;
    while (i < cloudCount && guard < cloudCount * 40) {
      guard++;
      const th = rand() * Math.PI * 2;
      const cosT = rand() * 2 - 1;
      const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
      let r = 0, signPos = true;
      if (activeOrbital === '2p') {
        // |psi_2pz|^2 proportional to r^2 e^(-r/a0) cos^2(theta)
        if (rand() > cosT * cosT) continue;
        const u1 = Math.max(1e-5, rand()), u2 = Math.max(1e-5, rand()), u3 = Math.max(1e-5, rand()), u4 = Math.max(1e-5, rand()), u5 = Math.max(1e-5, rand());
        r = (-Math.log(u1 * u2 * u3 * u4 * u5)) * 2.35;
        signPos = cosT >= 0;
        tc.lerpColors(signPos ? cCyan : cAmber, cViolet, Math.min(1, r / 20.0));
      } else if (activeOrbital === '3d') {
        // |psi_3dz2|^2 proportional to r^4 e^(-2r/3a0) (3 cos^2(theta) - 1)^2
        const ang = 0.5 * (3 * cosT * cosT - 1);
        if (rand() > ang * ang) continue;
        const u1 = Math.max(1e-5, rand()), u2 = Math.max(1e-5, rand()), u3 = Math.max(1e-5, rand()), u4 = Math.max(1e-5, rand()), u5 = Math.max(1e-5, rand()), u6 = Math.max(1e-5, rand());
        r = (-Math.log(u1 * u2 * u3 * u4 * u5 * u6)) * 2.05;
        signPos = ang >= 0;
        tc.lerpColors(signPos ? cCyan : cAmber, cViolet, Math.min(1, r / 22.0));
      } else {
        const u1 = Math.max(1e-5, rand()), u2 = Math.max(1e-5, rand()), u3 = Math.max(1e-5, rand());
        r = (-Math.log(u1 * u2 * u3)) * 3.8;
        tc.lerpColors(cCyan, cViolet, Math.min(1, r / 18.0));
      }
      cPos[i * 3] = r * sinT * Math.cos(th);
      cPos[i * 3 + 1] = r * cosT;
      cPos[i * 3 + 2] = r * sinT * Math.sin(th);
      cCol[i * 3] = tc.r; cCol[i * 3 + 1] = tc.g; cCol[i * 3 + 2] = tc.b;
      i++;
    }
    cloudGeo.attributes.position.needsUpdate = true;
    cloudGeo.attributes.color.needsUpdate = true;
  }
  populateOrbitalCloud(activeOrbital);

  // Bohr orbit reference ring (a0 = 0.529 Å -> r=8)
  const bohrPts = [];
  for (let s = 0; s < 96; s++) {
    const a1 = (s / 96) * Math.PI * 2, a2 = ((s + 1) / 96) * Math.PI * 2;
    bohrPts.push(Math.cos(a1) * 8, 0, Math.sin(a1) * 8, Math.cos(a2) * 8, 0, Math.sin(a2) * 8);
  }
  const bohrMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, depthWrite: false });
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(bohrPts, 3)), bohrMat));

  // 2) Proton Quark-Gluon Core + Solar p-p Fusion Reactor (10^-15 m scale)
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

  // Colliding protons + neutrons + positron/neutrino/He-4 nucleons + gamma photon wave ring for p-p fusion steps
  const fusionColliders = [];
  const colliderSpecs = [
    { hex: 0xf43f5e, r: 0.52, glow: 2.8 }, // Proton 1 (p+)
    { hex: 0xfb7185, r: 0.52, glow: 2.8 }, // Proton 2 (p+)
    { hex: 0x38bdf8, r: 0.36, glow: 2.4 }, // Positron / Proton 3
    { hex: 0xcbd5e1, r: 0.48, glow: 2.4 }, // Neutron (n) / Deuteron partner
    { hex: 0x34d399, r: 0.34, glow: 2.2 }, // Neutrino / Alpha Proton 4
    { hex: 0xfacc15, r: 0.44, glow: 2.5 }  // Neutron 2 (He-4)
  ];
  colliderSpecs.forEach((spec) => {
    const holder = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({ color: spec.hex, transparent: true, opacity: 0.98 });
    nucMats.push(coreMat);
    holder.add(new THREE.Mesh(new THREE.SphereGeometry(spec.r, 18, 18), coreMat));
    const fm = new THREE.SpriteMaterial({ map: GLOW_TEX, color: spec.hex, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false });
    nucMats.push(fm);
    const sp = new THREE.Sprite(fm);
    sp.scale.set(spec.glow, spec.glow, 1);
    holder.add(sp);
    nucGroup.add(holder);
    fusionColliders.push(holder);
  });
  const gammaMat = new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
  nucMats.push(gammaMat);
  const gammaWave = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.05, 48), gammaMat);
  nucGroup.add(gammaWave);

  group.add(nucGroup);

  const pois = [
    {
      index: 0,
      name: MICRO_SCALE_DATA.atom.name,
      type: '量子物理模型 (支持 1s / 2p / 3d 切換) • 10⁻¹⁰ m (1.06 Å)',
      desc: MICRO_SCALE_DATA.atom.desc,
      localPos: new THREE.Vector3(0, 7.8, 0),
      isInfoOnly: true,
      metrics: { '波耳直徑': '1.058 Å (1.06×10⁻¹⁰ m)', '原子質量': '1.6736 × 10⁻²⁷ kg', '21 cm 譜線': '1420.41 MHz', '可切換態': '1s / 2p_z / 3d_z²' }
    },
    {
      index: 1,
      name: MICRO_SCALE_DATA.nucleus.name,
      type: '核物理模型 (太陽 p-p 核融合分步動畫) • 10⁻¹⁵ m (0.84 fm)',
      desc: MICRO_SCALE_DATA.nucleus.desc,
      localPos: new THREE.Vector3(0, 0, 0),
      isInfoOnly: true,
      metrics: { '質子半徑': '0.8414 fm (8.4×10⁻¹⁶ m)', '太陽 p-p 融合': '6.0 × 10⁸ 噸/秒', '單次總釋能': '26.73 MeV / ⁴He', '夸克組成': '2 上夸克 + 1 下夸克' }
    }
  ];

  return {
    group,
    pois,
    materials: [cloudMat, bohrMat, ...nucMats],
    baseOpacities: [0.85, 0.45, ...nucMats.map((m) => m.opacity)],
    setOrbitalMode(mode) {
      if (mode && mode !== activeOrbital) populateOrbitalCloud(mode);
    },
    update(dt, elapsed) {
      cloudPts.rotation.y += dt * 0.08;
      cloudPts.rotation.x += dt * 0.03;
      const wantedOrb = (state && state.microOrbitalMode) || '1s';
      if (wantedOrb !== activeOrbital) populateOrbitalCloud(wantedOrb);

      const nucBlend = Math.max(0, Math.min(1.0, (-11.6 - state.currentExp) / 2.4));
      const isDeepNuc = state.currentExp < -12.6;
      const cloudScale = 1.0 + nucBlend * 3.8;
      cloudPts.scale.setScalar(cloudScale);
      // Scale nucleus cleanly from tiny central speck (0.28 at 1 Å) up to center-stage hero (1.45 at 1 fm)
      const scaleN = 0.28 + nucBlend * 1.18;
      nucGroup.scale.setScalar(scaleN);
      nucGroup.rotation.y += dt * 0.22;

      quarkSprites.forEach((q, idx) => {
        const a = elapsed * 2.4 + q.phase;
        q.sp.position.set(Math.cos(a) * 1.15, Math.sin(elapsed * 3.1 + idx) * 0.65, Math.sin(a) * 1.15);
      });

      // Animate Solar p-p fusion steps (0=auto cycle across 3 steps, 1..3=locked step)
      const stepSel = (state && state.microFusionStep) || 0;
      const effStep = stepSel > 0 ? stepSel : (1 + (Math.floor(elapsed * 0.35) % 3));
      const phase = (elapsed * 0.65) % 1;
      const clashT = Math.min(1, phase / 0.45);
      const postT = Math.max(0, (phase - 0.45) / 0.55);
      const sep = (1 - clashT) * 4.2 + 0.45;
      const flash = Math.exp(-Math.pow((phase - 0.46) / 0.14, 2));

      fusionColliders.forEach((fc) => { fc.visible = true; });
      if (effStep === 1) {
        // Step 1: p + p -> Deuteron (p + n) + e+ + neutrino
        if (phase < 0.45) {
          fusionColliders[0].position.set(-sep, 0.15, 0);
          fusionColliders[1].position.set(sep, -0.15, 0);
          fusionColliders[2].visible = false;
          fusionColliders[3].visible = false;
          fusionColliders[4].visible = false;
          fusionColliders[5].visible = false;
        } else {
          fusionColliders[0].position.set(-0.36, 0, 0);
          fusionColliders[1].visible = false;
          fusionColliders[3].position.set(0.36, 0, 0); // converted neutron in Deuteron
          fusionColliders[2].position.set(postT * 5.2, postT * 2.4, 0.4); // e+ positron
          fusionColliders[4].position.set(-postT * 4.5, -postT * 2.8, -0.4); // neutrino
          fusionColliders[5].visible = false;
        }
      } else if (effStep === 2) {
        // Step 2: 2H (p+n) + p -> 3He (2p+n) + gamma ray
        if (phase < 0.45) {
          fusionColliders[0].position.set(-sep - 0.34, 0.18, 0);
          fusionColliders[3].position.set(-sep + 0.34, -0.18, 0.2);
          fusionColliders[1].position.set(sep, 0, 0);
          fusionColliders[2].visible = false;
          fusionColliders[4].visible = false;
          fusionColliders[5].visible = false;
        } else {
          fusionColliders[0].position.set(-0.46, 0.32, 0.1);
          fusionColliders[1].position.set(0.46, 0.32, -0.1);
          fusionColliders[3].position.set(0, -0.42, 0.18);
          fusionColliders[2].visible = false;
          fusionColliders[4].visible = false;
          fusionColliders[5].visible = false;
        }
      } else {
        // Step 3: 3He + 3He -> 4He alpha core (2p+2n) + 2 energetic protons
        if (phase < 0.45) {
          fusionColliders[0].position.set(-sep, 0.38, 0);
          fusionColliders[3].position.set(-sep + 0.42, -0.3, 0.25);
          fusionColliders[1].position.set(sep, 0.38, 0);
          fusionColliders[5].position.set(sep - 0.42, -0.3, -0.25);
          fusionColliders[2].position.set(-sep - 0.35, -0.22, -0.2);
          fusionColliders[4].position.set(sep + 0.35, -0.22, 0.2);
        } else {
          // Compact 4He alpha tetrahedron at center + 2 escaping protons
          fusionColliders[0].position.set(0.38, 0.34, 0.26);
          fusionColliders[1].position.set(-0.38, -0.34, 0.26);
          fusionColliders[3].position.set(-0.38, 0.34, -0.26);
          fusionColliders[5].position.set(0.38, -0.34, -0.26);
          fusionColliders[2].position.set(-postT * 5.0, postT * 2.6, 0.3);
          fusionColliders[4].position.set(postT * 5.0, -postT * 2.6, -0.3);
        }
      }
      gammaWave.scale.setScalar(1.0 + phase * (effStep === 2 ? 4.8 : 3.2));
      gammaWave.lookAt(0, 0, 20);
      gammaMat.opacity = isDeepNuc ? flash * (effStep === 2 ? 0.95 : 0.72) : flash * 0.22;

      cloudMat.opacity = Math.max(0.08, (1.0 - nucBlend * 0.88) * 0.85);
      bohrMat.opacity = Math.max(0.06, (1.0 - nucBlend * 0.92) * 0.45);
      gluonMat.opacity = 0.25 + nucBlend * 0.65;
    }
  };
}



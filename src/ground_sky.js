// ============================================================================
// Ground Sky Observatory 3D Builder (Viewing the Cosmos from Earth's Surface)
// Builds 360-deg Horizon Terrain, Compass, Alt-Az Grid, Dynamic Twilight Dome,
// Exact Basis-Rotated Equatorial Starfield/Constellations, Meteors & Planets.
// ============================================================================

const THREE = globalThis.THREE;
import { mulberry32, hashString, blackbodyColor } from './math.js';
import { ZODIAC_CONSTELLATIONS, GEMINID_METEOR_DATA } from './data.js';
import { GLOW_TEX } from './assets.js';
import {
  EXTRA_SKY_CONSTELLATIONS,
  computeLSTDeg,
  equatorialToHorizontal,
  horizontalToSkyVec3,
  computeSolarSystemSkyBodies
} from './ground_sky_math.js';

const SKY_R = 140;
const DEG2RAD = Math.PI / 180;

function raDecToUnitEquatorial(raHours, decDeg) {
  const ra = raHours * 15 * DEG2RAD;
  const dec = decDeg * DEG2RAD;
  const c = Math.cos(dec);
  return new THREE.Vector3(c * Math.cos(ra), c * Math.sin(ra), Math.sin(dec));
}

export function buildGroundSkyObservatory() {
  const group = new THREE.Group();
  group.visible = false;

  // 1. Dynamic Sky Dome (smooth sky-to-horizon twilight gradient updated by Sun altitude)
  const skyGeo = new THREE.SphereGeometry(SKY_R + 12, 48, 32);
  const skyUniforms = {
    uZenithCol: { value: new THREE.Color(0x020612) },
    uHorizonCol: { value: new THREE.Color(0x0a1c36) },
    uGlowCol: { value: new THREE.Color(0x0a1c36) },
    uSunDir: { value: new THREE.Vector3(0, -1, 0) },
    uTwilightMix: { value: 0.0 }
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenithCol;
      uniform vec3 uHorizonCol;
      uniform vec3 uGlowCol;
      uniform vec3 uSunDir;
      uniform float uTwilightMix;
      varying vec3 vWorldDir;
      void main() {
        float h = clamp(vWorldDir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonCol, uZenithCol, pow(h, 0.55));
        float sunProximity = max(0.0, dot(normalize(vec3(vWorldDir.x, 0.0, vWorldDir.z)), normalize(vec3(uSunDir.x, 0.0, uSunDir.z) + vec3(1e-5))));
        float horizonBand = exp(-abs(vWorldDir.y) * 5.2);
        col = mix(col, uGlowCol, uTwilightMix * pow(sunProximity, 2.2) * horizonBand);
        if (vWorldDir.y < -0.02) col = vec3(0.01, 0.018, 0.032);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.renderOrder = -10;
  group.add(skyDome);

  // 2. Equatorial Celestial Sphere (rotated via exact 3D basis matrix every frame)
  const eqDomeGroup = new THREE.Group();
  eqDomeGroup.matrixAutoUpdate = false;
  group.add(eqDomeGroup);

  // Background stars (~1,400 deterministic stars in Equatorial coordinates)
  const rand = mulberry32(hashString('EARTH-GROUND-OBSERVATORY-STARS'));
  const starCount = 1400;
  const sPos = new Float32Array(starCount * 3);
  const sCol = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const u = rand() * 2 - 1;
    const ra = rand() * Math.PI * 2;
    const rSin = Math.sqrt(Math.max(0, 1 - u * u));
    sPos[i * 3] = SKY_R * rSin * Math.cos(ra);
    sPos[i * 3 + 1] = SKY_R * rSin * Math.sin(ra);
    sPos[i * 3 + 2] = SKY_R * u;
    const c = blackbodyColor(3400 + rand() * 9000);
    const bright = 0.25 + Math.pow(rand(), 2.4) * 0.75;
    sCol[i * 3] = c.r * bright;
    sCol[i * 3 + 1] = c.g * bright;
    sCol[i * 3 + 2] = c.b * bright;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 1.85,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    map: GLOW_TEX
  });
  eqDomeGroup.add(new THREE.Points(starGeo, starMat));

  // Milky Way faint band in Equatorial frame (~RA 18h-20h south, ~RA 5h-7h winter galactic plane)
  const mwCount = 900;
  const mwPos = new Float32Array(mwCount * 3);
  const mwCol = new Float32Array(mwCount * 3);
  const gNcp = raDecToUnitEquatorial(12.857, 27.128).normalize();
  const gU = new THREE.Vector3(1, 0, 0).cross(gNcp).normalize();
  const gV = gNcp.clone().cross(gU).normalize();
  for (let i = 0; i < mwCount; i++) {
    const lon = rand() * Math.PI * 2;
    const latSpread = (rand() + rand() - 1) * 0.14;
    const v = new THREE.Vector3()
      .addScaledVector(gU, Math.cos(lon) * Math.cos(latSpread))
      .addScaledVector(gV, Math.sin(lon) * Math.cos(latSpread))
      .addScaledVector(gNcp, Math.sin(latSpread))
      .normalize()
      .multiplyScalar(SKY_R - 1);
    mwPos[i * 3] = v.x;
    mwPos[i * 3 + 1] = v.y;
    mwPos[i * 3 + 2] = v.z;
    const tint = 0.25 + rand() * 0.4;
    mwCol[i * 3] = 0.52 * tint;
    mwCol[i * 3 + 1] = 0.68 * tint;
    mwCol[i * 3 + 2] = 0.96 * tint;
  }
  const mwGeo = new THREE.BufferGeometry();
  mwGeo.setAttribute('position', new THREE.BufferAttribute(mwPos, 3));
  mwGeo.setAttribute('color', new THREE.BufferAttribute(mwCol, 3));
  const mwMat = new THREE.PointsMaterial({
    size: 3.4,
    vertexColors: true,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    map: GLOW_TEX
  });
  eqDomeGroup.add(new THREE.Points(mwGeo, mwMat));

  // Constellation lines & labeled centroids (12 Zodiac + 7 Seasonal)
  const constellationSpecs = [];
  const allCons = [
    ...ZODIAC_CONSTELLATIONS.map((z) => ({ ...z, isZodiac: true })),
    ...EXTRA_SKY_CONSTELLATIONS.map((c) => ({ ...c, isZodiac: false }))
  ];
  const lineVerts = [];
  const lineCols = [];
  const catStarPos = [];
  const catStarCol = [];

  allCons.forEach((con) => {
    const starVecs = con.stars.map((s) => raDecToUnitEquatorial(s.ra, s.dec).multiplyScalar(SKY_R - 0.5));
    const centroid = new THREE.Vector3();
    starVecs.forEach((v) => centroid.add(v));
    centroid.divideScalar(Math.max(1, starVecs.length)).normalize().multiplyScalar(SKY_R - 0.5);

    const isGem = con.id === 'gemini';
    const colLine = isGem ? new THREE.Color(0x34d399) : (con.isZodiac ? new THREE.Color(0x38bdf8) : new THREE.Color(0xfbbf24));
    con.edges.forEach(([a, b]) => {
      if (!starVecs[a] || !starVecs[b]) return;
      lineVerts.push(starVecs[a].x, starVecs[a].y, starVecs[a].z, starVecs[b].x, starVecs[b].y, starVecs[b].z);
      lineCols.push(colLine.r, colLine.g, colLine.b, colLine.r, colLine.g, colLine.b);
    });

    con.stars.forEach((st, idx) => {
      const sv = starVecs[idx];
      const sc = blackbodyColor(st.k || 6500);
      const boost = st.mag < 1.5 ? 1.45 : (st.mag < 2.5 ? 1.15 : 0.9);
      catStarPos.push(sv.x, sv.y, sv.z);
      catStarCol.push(sc.r * boost, sc.g * boost, sc.b * boost);
    });

    const firstStar = con.stars[0];
    constellationSpecs.push({
      id: con.id,
      label: con.symbol ? `${con.symbol} ${con.zh}` : con.zh,
      isZodiac: con.isZodiac,
      raHours: firstStar ? firstStar.ra : 0,
      decDeg: firstStar ? firstStar.dec : 0,
      eqVec: centroid
    });
  });

  const conLineGeo = new THREE.BufferGeometry();
  conLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));
  conLineGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineCols, 3));
  const conLineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  eqDomeGroup.add(new THREE.LineSegments(conLineGeo, conLineMat));

  const catStarGeo = new THREE.BufferGeometry();
  catStarGeo.setAttribute('position', new THREE.Float32BufferAttribute(catStarPos, 3));
  catStarGeo.setAttribute('color', new THREE.Float32BufferAttribute(catStarCol, 3));
  const catStarMat = new THREE.PointsMaterial({
    size: 4.1,
    vertexColors: true,
    transparent: true,
    opacity: 0.98,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    map: GLOW_TEX
  });
  eqDomeGroup.add(new THREE.Points(catStarGeo, catStarMat));

  // Geminid Radiant Streaks in Equatorial Frame
  const gemRadUnit = raDecToUnitEquatorial(GEMINID_METEOR_DATA.radiantRaHours, GEMINID_METEOR_DATA.radiantDecDeg).normalize();
  const gemRadPos = gemRadUnit.clone().multiplyScalar(SKY_R - 1.5);
  const gTanU = new THREE.Vector3(0, 0, 1).cross(gemRadUnit).normalize();
  const gTanV = gemRadUnit.clone().cross(gTanU).normalize();

  const gMeteorGroup = new THREE.Group();
  eqDomeGroup.add(gMeteorGroup);

  const radHaloMat = new THREE.SpriteMaterial({
    map: GLOW_TEX,
    color: 0x34d399,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const radHalo = new THREE.Sprite(radHaloMat);
  radHalo.position.copy(gemRadPos);
  radHalo.scale.set(9, 9, 1);
  gMeteorGroup.add(radHalo);

  const METEOR_N = 30;
  const mPos = new Float32Array(METEOR_N * 6);
  const mCol = new Float32Array(METEOR_N * 6);
  const mGeo = new THREE.BufferGeometry();
  mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  mGeo.setAttribute('color', new THREE.BufferAttribute(mCol, 3));
  const mMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  gMeteorGroup.add(new THREE.LineSegments(mGeo, mMat));

  const mRand = mulberry32(hashString('GROUND-GEMINIDS-2026'));
  const mPalette = [new THREE.Color(0xa7f3d0), new THREE.Color(0xfef08a), new THREE.Color(0x67e8f9), new THREE.Color(0xffffff)];
  const meteorItems = Array.from({ length: METEOR_N }, (_, i) => {
    const az = mRand() * Math.PI * 2;
    return {
      dx: Math.cos(az),
      dy: Math.sin(az),
      phase: mRand(),
      speed: 0.45 + mRand() * 0.55,
      angStart: 0.05 + mRand() * 0.14,
      angSpan: 0.25 + mRand() * 0.42,
      len: 0.08 + mRand() * 0.08,
      col: mPalette[i % mPalette.length]
    };
  });

  // 3. Horizon Solar System Bodies (Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn)
  const skyBodiesGroup = new THREE.Group();
  group.add(skyBodiesGroup);
  const bodyMeshes = {};
  const bodySpecs = [
    { id: 'sun', size: 12.0, col: 0xffe484 },
    { id: 'moon', size: 10.0, col: 0xf1f5f9 },
    { id: 'venus', size: 5.8, col: 0xfef08a },
    { id: 'jupiter', size: 6.2, col: 0xfdba74 },
    { id: 'saturn', size: 5.4, col: 0xfde68a },
    { id: 'mars', size: 5.4, col: 0xf87171 },
    { id: 'mercury', size: 4.5, col: 0xcbd5e1 }
  ];
  bodySpecs.forEach((bs) => {
    const mat = new THREE.SpriteMaterial({
      map: GLOW_TEX,
      color: bs.col,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(bs.size, bs.size, 1);
    skyBodiesGroup.add(sp);
    bodyMeshes[bs.id] = sp;
  });

  // 4. Solid Horizon Mask & Procedural Taiwan Mountain Ridge Skyline (occludes below-horizon stars & meteors!)
  const groundMat = new THREE.MeshBasicMaterial({ color: 0x050a14, side: THREE.DoubleSide });
  const groundDisc = new THREE.Mesh(new THREE.CircleGeometry(SKY_R + 6, 72), groundMat);
  groundDisc.rotation.x = -Math.PI / 2;
  groundDisc.position.y = -0.35;
  groundDisc.renderOrder = 2;
  group.add(groundDisc);

  // Occlusion skirt below horizon so setting stars/meteors vanish cleanly behind terrain
  const skirtMat = new THREE.MeshBasicMaterial({ color: 0x030710, side: THREE.BackSide });
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(SKY_R + 4, SKY_R + 4, SKY_R * 0.95, 72, 1, true), skirtMat);
  skirt.position.y = -SKY_R * 0.475 - 0.3;
  skirt.renderOrder = 3;
  group.add(skirt);

  // Mountain Ridge Rim along Horizon (y = 0 .. +5.5)
  const ridgeSegs = 144;
  const ridgePos = [];
  const ridgeIdx = [];
  const mountainMat = new THREE.MeshBasicMaterial({ color: 0x081120, side: THREE.DoubleSide });
  for (let i = 0; i <= ridgeSegs; i++) {
    const a = (i / ridgeSegs) * Math.PI * 2;
    const h = 1.4 +
      Math.max(0, Math.sin(a * 3.0 + 0.4)) * 2.2 +
      Math.max(0, Math.sin(a * 7.0 - 1.1)) * 1.1 +
      Math.abs(Math.sin(a * 13.0)) * 0.55;
    const r = SKY_R - 4;
    ridgePos.push(Math.sin(a) * r, -0.4, -Math.cos(a) * r);
    ridgePos.push(Math.sin(a) * r, h, -Math.cos(a) * r);
    if (i < ridgeSegs) {
      const b0 = i * 2;
      ridgeIdx.push(b0, b0 + 1, b0 + 2, b0 + 1, b0 + 3, b0 + 2);
    }
  }
  const ridgeGeo = new THREE.BufferGeometry();
  ridgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(ridgePos, 3));
  ridgeGeo.setIndex(ridgeIdx);
  const mountainMesh = new THREE.Mesh(ridgeGeo, mountainMat);
  mountainMesh.renderOrder = 4;
  group.add(mountainMesh);

  // 5. Alt-Az Coordinate Grid & Compass Ring (toggleable)
  const gridGroup = new THREE.Group();
  gridGroup.renderOrder = 5;
  group.add(gridGroup);
  const gridMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, depthWrite: false });
  [0, 30, 60].forEach((altDeg) => {
    const pts = [];
    const altR = altDeg * DEG2RAD;
    const rr = (SKY_R - 5) * Math.cos(altR);
    const yy = (SKY_R - 5) * Math.sin(altR) + (altDeg === 0 ? 0.2 : 0);
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.sin(a) * rr, yy, -Math.cos(a) * rr));
    }
    gridGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
  });
  // N-S and E-W meridian arcs
  [0, 90].forEach((azOffsetDeg) => {
    const pts = [];
    const azR = azOffsetDeg * DEG2RAD;
    for (let i = 0; i <= 48; i++) {
      const alt = (i / 48) * Math.PI;
      const v = new THREE.Vector3(
        (SKY_R - 5) * Math.cos(alt) * Math.sin(azR),
        (SKY_R - 5) * Math.sin(alt),
        -(SKY_R - 5) * Math.cos(alt) * Math.cos(azR)
      );
      if (v.y >= 0) pts.push(v);
    }
    if (pts.length > 1) gridGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
  });

  // 8 Horizon Compass anchors
  const compassMarkers = [
    { label: '北 N (0°)', azDeg: 0, highlight: true },
    { label: '東北 NE', azDeg: 45 },
    { label: '東 E (90°)', azDeg: 90, highlight: true },
    { label: '東南 SE', azDeg: 135 },
    { label: '南 S (180°)', azDeg: 180, highlight: true },
    { label: '西南 SW', azDeg: 225 },
    { label: '西 W (270°)', azDeg: 270, highlight: true },
    { label: '西北 NW', azDeg: 315 }
  ].map((cm) => {
    const p = horizontalToSkyVec3(2.2 * DEG2RAD, cm.azDeg * DEG2RAD, SKY_R - 5.5);
    return { ...cm, pos: new THREE.Vector3(p.x, p.y, p.z) };
  });

  const _basisM = new THREE.Matrix4();
  const _ex = new THREE.Vector3();
  const _ey = new THREE.Vector3();
  const _ez = new THREE.Vector3();
  const _mDir = new THREE.Vector3();
  const _mTang = new THREE.Vector3();

  let latestTelemetry = null;
  let cachedUtcMs = NaN;
  let cachedBodies = [];

  function update(dt, opts) {
    const {
      utcMs,
      latDeg = 24.142,
      lonDeg = 121.281,
      showMeteors = false,
      showGrid = true,
      showZodiac = true
    } = opts;

    gridGroup.visible = showGrid;
    conLineMat.visible = showZodiac;

    const lstDeg = computeLSTDeg(utcMs, lonDeg);

    // Exact Equatorial -> Local Horizon basis matrix
    const h0 = equatorialToHorizontal(0, 0, latDeg, lstDeg);
    const v0 = horizontalToSkyVec3(h0.altRad, h0.azRad, 1);
    const h6 = equatorialToHorizontal(6, 0, latDeg, lstDeg);
    const v6 = horizontalToSkyVec3(h6.altRad, h6.azRad, 1);
    const hNcp = equatorialToHorizontal(0, 90, latDeg, lstDeg);
    const vNcp = horizontalToSkyVec3(hNcp.altRad, hNcp.azRad, 1);

    _ex.set(v0.x, v0.y, v0.z).normalize();
    _ey.set(v6.x, v6.y, v6.z).normalize();
    _ez.set(vNcp.x, vNcp.y, vNcp.z).normalize();
    _basisM.makeBasis(_ex, _ey, _ez);
    eqDomeGroup.matrix.copy(_basisM);
    eqDomeGroup.matrixWorldNeedsUpdate = true;

    // Cache solar system RA/Dec if utcMs moved > 120s
    if (!Number.isFinite(cachedUtcMs) || Math.abs(utcMs - cachedUtcMs) > 120000) {
      cachedBodies = computeSolarSystemSkyBodies(utcMs);
      cachedUtcMs = utcMs;
    }

    let sunAltDeg = -30, moonInfo = null, jupiterInfo = null, venusInfo = null;
    const bodyMarkers = [];

    cachedBodies.forEach((b) => {
      const h = equatorialToHorizontal(b.raHours, b.decDeg, latDeg, lstDeg);
      const sp = bodyMeshes[b.id];
      const p3 = horizontalToSkyVec3(h.altRad, h.azRad, SKY_R - 2.5);
      if (sp) {
        sp.position.set(p3.x, p3.y, p3.z);
        sp.visible = h.altDeg > -4.0;
      }
      if (b.id === 'sun') {
        sunAltDeg = h.altDeg;
        skyUniforms.uSunDir.value.set(p3.x, p3.y, p3.z).normalize();
      } else if (b.id === 'moon') {
        moonInfo = { ...b, ...h };
      } else if (b.id === 'jupiter') {
        jupiterInfo = { ...b, ...h };
      } else if (b.id === 'venus') {
        venusInfo = { ...b, ...h };
      }
      if (h.altDeg > 0.2) {
        bodyMarkers.push({
          id: `body_${b.id}`,
          label: `${b.name} (${Math.round(h.altDeg)}° ${h.compassLabel.split(' ')[0]})`,
          pos: new THREE.Vector3(p3.x, p3.y, p3.z),
          kind: b.id === 'sun' ? 'sun' : (b.id === 'moon' ? 'moon' : 'planet')
        });
      }
    });

    // Dynamic Daylight / Twilight / Dark Sky Adaptation
    const dayT = Math.max(0, Math.min(1, (sunAltDeg + 6) / 18));
    const twiT = Math.max(0, Math.min(1, 1 - Math.abs(sunAltDeg + 5) / 9));
    const nightVis = Math.max(0.04, Math.min(1, (-2 - sunAltDeg) / 12));

    skyUniforms.uZenithCol.value.setRGB(
      0.008 + dayT * 0.08 + twiT * 0.04,
      0.024 + dayT * 0.30 + twiT * 0.06,
      0.075 + dayT * 0.65 + twiT * 0.14
    );
    skyUniforms.uHorizonCol.value.setRGB(
      0.03 + dayT * 0.42 + twiT * 0.16,
      0.08 + dayT * 0.62 + twiT * 0.12,
      0.16 + dayT * 0.72 + twiT * 0.18
    );
    skyUniforms.uGlowCol.value.setRGB(0.95, 0.42, 0.16);
    skyUniforms.uTwilightMix.value = twiT * 0.72;

    starMat.opacity = 0.94 * nightVis;
    catStarMat.opacity = 0.98 * nightVis;
    mwMat.opacity = 0.28 * nightVis;
    conLineMat.opacity = (showZodiac ? 0.56 : 0.0) * nightVis;

    // Geminid Radiant telemetry & meteor stream animation
    const gemHoriz = equatorialToHorizontal(GEMINID_METEOR_DATA.radiantRaHours, GEMINID_METEOR_DATA.radiantDecDeg, latDeg, lstDeg);
    const gemWorldVec = horizontalToSkyVec3(gemHoriz.altRad, gemHoriz.azRad, SKY_R - 1.5);

    gMeteorGroup.visible = showMeteors && nightVis > 0.15;
    if (gMeteorGroup.visible) {
      radHaloMat.opacity = 0.85 * nightVis;
      mMat.opacity = 0.96 * nightVis;
      for (let i = 0; i < METEOR_N; i++) {
        const m = meteorItems[i];
        m.phase = (m.phase + dt * m.speed) % 1.0;
        const tHead = m.angStart + m.phase * m.angSpan;
        const tTail = Math.max(0.015, tHead - m.len * Math.sin(m.phase * Math.PI));
        const fade = Math.sin(m.phase * Math.PI);
        _mTang.set(gTanU.x * m.dx + gTanV.x * m.dy, gTanU.y * m.dx + gTanV.y * m.dy, gTanU.z * m.dx + gTanV.z * m.dy);

        _mDir.copy(gemRadUnit).multiplyScalar(Math.cos(tTail)).addScaledVector(_mTang, Math.sin(tTail)).multiplyScalar(SKY_R - 1.5);
        mPos[i * 6] = _mDir.x; mPos[i * 6 + 1] = _mDir.y; mPos[i * 6 + 2] = _mDir.z;
        mCol[i * 6] = m.col.r * 0.08 * fade; mCol[i * 6 + 1] = m.col.g * 0.08 * fade; mCol[i * 6 + 2] = m.col.b * 0.08 * fade;

        _mDir.copy(gemRadUnit).multiplyScalar(Math.cos(tHead)).addScaledVector(_mTang, Math.sin(tHead)).multiplyScalar(SKY_R - 1.5);
        mPos[i * 6 + 3] = _mDir.x; mPos[i * 6 + 4] = _mDir.y; mPos[i * 6 + 5] = _mDir.z;
        mCol[i * 6 + 3] = m.col.r * fade; mCol[i * 6 + 4] = m.col.g * fade; mCol[i * 6 + 5] = m.col.b * fade;
      }
      mGeo.attributes.position.needsUpdate = true;
      mGeo.attributes.color.needsUpdate = true;
    }

    // Build visible constellation labels (compute exact horizon position via _basisM)
    const labelMarkers = [...compassMarkers.map((c) => ({ id: `cmp_${c.azDeg}`, label: c.label, pos: c.pos, kind: c.highlight ? 'compass_hi' : 'compass' })), ...bodyMarkers];
    if (showMeteors && gemHoriz.altDeg > -4) {
      labelMarkers.push({
        id: 'gem_radiant',
        label: `🌠 雙子座輻射點 (${Math.round(gemHoriz.altDeg)}° ${gemHoriz.compassLabel.split(' ')[0]})`,
        pos: new THREE.Vector3(gemWorldVec.x, gemWorldVec.y, gemWorldVec.z),
        kind: 'radiant'
      });
    }
    if (showZodiac && nightVis > 0.25) {
      constellationSpecs.forEach((cs) => {
        const worldPos = cs.eqVec.clone().applyMatrix4(_basisM);
        if (worldPos.y > 4.0) {
          labelMarkers.push({
            id: `con_${cs.id}`,
            label: cs.label,
            pos: worldPos,
            kind: cs.isZodiac ? 'zodiac' : 'constellation'
          });
        }
      });
    }

    latestTelemetry = {
      sunAltDeg,
      nightVis,
      lstHours: lstDeg / 15,
      gemHoriz,
      gemWorldVec: new THREE.Vector3(gemWorldVec.x, gemWorldVec.y, gemWorldVec.z),
      moonInfo,
      jupiterInfo,
      venusInfo,
      labelMarkers
    };
    return latestTelemetry;
  }

  return {
    group,
    update,
    getTelemetry: () => latestTelemetry
  };
}

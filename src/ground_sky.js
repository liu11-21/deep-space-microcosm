// ============================================================================
// Realistic Earth-Surface Atmospheric Sky Observatory (Ground View 3D)
// Simulates standing ON Earth looking UP through the atmosphere:
// - Rayleigh/Mie horizon airmass scattering, twilight belt & light-pollution dome
// - Wispy drifting night/twilight cloud bands catching moonlight & horizon glow
// - Layered 3D mountain ridges with aerial perspective + valley city lights
// - Foreground alpine rocky terrain, pine silhouettes, deck railing & telescope
// - Exact Moon phase shader, atmospheric star extinction/scintillation & meteors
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

const SKY_R = 160;
const DEG2RAD = Math.PI / 180;

const SITE_POLLUTION = {
  hehuan: 0.16,
  taipei: 0.95,
  alishan: 0.26,
  kenting: 0.22,
  maunakea: 0.08
};

function raDecToUnitEquatorial(raHours, decDeg) {
  const ra = raHours * 15 * DEG2RAD;
  const dec = decDeg * DEG2RAD;
  const c = Math.cos(dec);
  return new THREE.Vector3(c * Math.cos(ra), c * Math.sin(ra), Math.sin(dec));
}

export function buildGroundSkyObservatory() {
  const group = new THREE.Group();
  group.visible = false;

  // ==========================================================================
  // 1. Physically-Inspired Atmospheric Scattering Sky Dome Shader
  // ==========================================================================
  const skyUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0, -1, 0) },
    uSunAlt: { value: -45.0 },
    uMoonDir: { value: new THREE.Vector3(-0.7, 0.2, 0.6) },
    uMoonAlt: { value: -10.0 },
    uMoonIllum: { value: 0.2 },
    uLightPoll: { value: 0.16 },
    uCloudCover: { value: 1.0 }
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform float uSunAlt;
      uniform vec3 uMoonDir;
      uniform float uMoonAlt;
      uniform float uMoonIllum;
      uniform float uLightPoll;
      uniform float uCloudCover;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = p * 2.05 + vec2(17.1, 31.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float y = clamp(d.y, 0.0, 1.0);
        // Kasten-Young optical airmass approximation near horizon
        float airmass = 1.0 / (max(0.045, y + 0.025));
        float horizFactor = clamp(1.0 - exp(-0.14 * airmass), 0.0, 1.0);

        // Day / Twilight / Deep Night transitions from real solar altitude
        float dayMix = smoothstep(-5.0, 14.0, uSunAlt);
        float twiMix = clamp(1.0 - abs(uSunAlt + 4.5) / 11.0, 0.0, 1.0) * smoothstep(-18.0, -7.0, uSunAlt);

        // 1) Deep Night Sky Base (Zenith darker, subtle horizon airglow + Rayleigh blue mist)
        vec3 nightZen = vec3(0.012, 0.024, 0.056);
        vec3 nightHor = vec3(0.045, 0.088, 0.165);
        vec3 col = mix(nightZen, nightHor, pow(horizFactor, 0.85));

        // 557.7nm subtle green atmospheric airglow band ~6-18 deg above horizon
        float airglowBand = exp(-pow((y - 0.14) / 0.11, 2.0)) * (1.0 - dayMix);
        col += vec3(0.012, 0.042, 0.032) * airglowBand * (1.0 - uLightPoll * 0.45);

        // Urban / Distant Skyglow Dome (warm sodium-amber rising from horizon)
        float azVar = 0.72 + 0.28 * sin(atan(d.x, -d.z) * 2.0 + 0.6);
        float lpCurve = exp(-y * mix(9.5, 4.0, uLightPoll)) * uLightPoll * azVar;
        col += vec3(0.42, 0.23, 0.08) * lpCurve * (1.0 - dayMix * 0.85);

        // 2) Moonlight Atmospheric Halo & Sky Wash
        if (uMoonAlt > -4.0) {
          float mUp = smoothstep(-4.0, 12.0, uMoonAlt);
          float mCos = max(0.0, dot(d, normalize(uMoonDir)));
          float mScatter = pow(mCos, 5.0) * 0.18 + pow(mCos, 42.0) * 0.42;
          col += vec3(0.24, 0.34, 0.52) * uMoonIllum * mUp * (mScatter + 0.045 * horizFactor);
        }

        // 3) Twilight & Solar Mie Aureole
        vec3 sunHor = normalize(vec3(uSunDir.x, 0.0, uSunDir.z) + vec3(1e-5));
        float sunAzMatch = max(0.0, dot(normalize(vec3(d.x, 0.0, d.z) + vec3(1e-5)), sunHor));
        vec3 twiZen = vec3(0.03, 0.06, 0.19);
        vec3 twiHor = mix(vec3(0.18, 0.14, 0.34), vec3(0.92, 0.38, 0.14), pow(sunAzMatch, 2.2));
        vec3 twiCol = mix(twiZen, twiHor, pow(horizFactor, 0.78));
        col = mix(col, max(col, twiCol), twiMix * 0.92);

        // Daytime Rayleigh sky
        vec3 dayZen = vec3(0.08, 0.31, 0.72);
        vec3 dayHor = vec3(0.48, 0.71, 0.92);
        vec3 dayCol = mix(dayZen, dayHor, pow(horizFactor, 0.72));
        float sunCos = max(0.0, dot(d, normalize(uSunDir)));
        dayCol += vec3(1.0, 0.88, 0.65) * pow(sunCos, 16.0) * 0.45;
        col = mix(col, dayCol, dayMix);

        // 4) Procedural Thin Cirrus / Mountain Cloud Wisps (planar sky projection)
        if (uCloudCover > 0.05 && y > 0.01) {
          vec2 cUV = d.xz / (y + 0.24) * 1.45 + vec2(uTime * 0.0045, uTime * 0.0022);
          float n1 = fbm(cUV);
          float n2 = fbm(cUV * 2.3 - vec2(uTime * 0.003, 0.0));
          float cloudDensity = smoothstep(0.52, 0.82, n1 * 0.7 + n2 * 0.3) * smoothstep(0.01, 0.16, y) * smoothstep(0.85, 0.25, y);
          vec3 cNight = mix(vec3(0.015, 0.025, 0.048), vec3(0.18, 0.11, 0.06), uLightPoll * 0.65);
          vec3 cLit = mix(cNight, vec3(0.88, 0.52, 0.32), twiMix * pow(sunAzMatch, 1.5));
          cLit = mix(cLit, vec3(0.92, 0.95, 0.99), dayMix);
          if (uMoonAlt > 2.0) cLit += vec3(0.28, 0.34, 0.46) * uMoonIllum * smoothstep(2.0, 15.0, uMoonAlt);
          col = mix(col, cLit, cloudDensity * 0.48 * uCloudCover);
        }

        if (d.y < -0.02) col = vec3(0.01, 0.015, 0.025);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(SKY_R + 12, 48, 32), skyMat);
  skyDome.renderOrder = -10;
  group.add(skyDome);

  // ==========================================================================
  // 2. Equatorial Celestial Sphere with Atmospheric Extinction & Scintillation
  // ==========================================================================
  const eqDomeGroup = new THREE.Group();
  eqDomeGroup.matrixAutoUpdate = false;
  group.add(eqDomeGroup);

  const starShaderMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uNightVis: { value: 1.0 },
      uTime: { value: 0 },
      uBaseSize: { value: 2.9 },
      uBasisMat: { value: new THREE.Matrix4() }
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aMag;
      attribute float aSeed;
      uniform mat4 uBasisMat;
      uniform float uTime;
      uniform float uBaseSize;
      varying vec3 vColor;
      varying float vFade;
      void main() {
        vec4 wDir = uBasisMat * vec4(position, 1.0);
        float alt = clamp(normalize(wDir.xyz).y, -0.2, 1.0);
        // Atmospheric extinction + reddening below 20 deg altitude
        float airExt = smoothstep(-0.01, 0.24, alt);
        float glint = 0.80 + 0.20 * sin(uTime * (2.6 + aSeed * 5.0) + aSeed * 62.8);
        // Stronger scintillation near horizon
        float scintMix = mix(1.0, glint, 0.35 + (1.0 - smoothstep(0.0, 0.55, alt)) * 0.65);
        vFade = airExt * scintMix;
        vec3 redShift = mix(vec3(1.0, 0.68, 0.42), vec3(1.0), smoothstep(0.0, 0.25, alt));
        vColor = aColor * redShift;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(uBaseSize * aMag * (140.0 / max(10.0, -mvPos.z)), 1.2, 8.5);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uNightVis;
      varying vec3 vColor;
      varying float vFade;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float r = length(uv) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 5.2);
        gl_FragColor = vec4(vColor, core * vFade * uNightVis);
      }
    `
  });

  const rand = mulberry32(hashString('EARTH-GROUND-OBSERVATORY-STARS-V2'));
  const starCount = 1800;
  const sPos = new Float32Array(starCount * 3);
  const sCol = new Float32Array(starCount * 3);
  const sMag = new Float32Array(starCount);
  const sSeed = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const u = rand() * 2 - 1;
    const ra = rand() * Math.PI * 2;
    const rSin = Math.sqrt(Math.max(0, 1 - u * u));
    sPos[i * 3] = SKY_R * rSin * Math.cos(ra);
    sPos[i * 3 + 1] = SKY_R * rSin * Math.sin(ra);
    sPos[i * 3 + 2] = SKY_R * u;
    const c = blackbodyColor(3300 + rand() * 9500);
    const bright = 0.28 + Math.pow(rand(), 2.8) * 0.72;
    sCol[i * 3] = c.r * bright;
    sCol[i * 3 + 1] = c.g * bright;
    sCol[i * 3 + 2] = c.b * bright;
    sMag[i] = 0.75 + Math.pow(rand(), 3.2) * 1.6;
    sSeed[i] = rand();
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(sCol, 3));
  starGeo.setAttribute('aMag', new THREE.BufferAttribute(sMag, 1));
  starGeo.setAttribute('aSeed', new THREE.BufferAttribute(sSeed, 1));
  eqDomeGroup.add(new THREE.Points(starGeo, starShaderMat));

  // Faint Milky Way Band (realistic naked-eye wispy arc overhead)
  const mwCount = 1100;
  const mwPos = new Float32Array(mwCount * 3);
  const mwCol = new Float32Array(mwCount * 3);
  const gNcp = raDecToUnitEquatorial(12.857, 27.128).normalize();
  const gU = new THREE.Vector3(1, 0, 0).cross(gNcp).normalize();
  const gV = gNcp.clone().cross(gU).normalize();
  for (let i = 0; i < mwCount; i++) {
    const lon = rand() * Math.PI * 2;
    const latSpread = (rand() + rand() - 1) * 0.13;
    const v = new THREE.Vector3()
      .addScaledVector(gU, Math.cos(lon) * Math.cos(latSpread))
      .addScaledVector(gV, Math.sin(lon) * Math.cos(latSpread))
      .addScaledVector(gNcp, Math.sin(latSpread))
      .normalize()
      .multiplyScalar(SKY_R - 0.8);
    mwPos[i * 3] = v.x; mwPos[i * 3 + 1] = v.y; mwPos[i * 3 + 2] = v.z;
    const tint = 0.22 + rand() * 0.35;
    mwCol[i * 3] = 0.56 * tint; mwCol[i * 3 + 1] = 0.68 * tint; mwCol[i * 3 + 2] = 0.92 * tint;
  }
  const mwGeo = new THREE.BufferGeometry();
  mwGeo.setAttribute('position', new THREE.BufferAttribute(mwPos, 3));
  mwGeo.setAttribute('color', new THREE.BufferAttribute(mwCol, 3));
  const mwMat = new THREE.PointsMaterial({
    size: 3.6,
    vertexColors: true,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    map: GLOW_TEX
  });
  eqDomeGroup.add(new THREE.Points(mwGeo, mwMat));

  // Constellations & Catalog Bright Stars
  const constellationSpecs = [];
  const allCons = [
    ...ZODIAC_CONSTELLATIONS.map((z) => ({ ...z, isZodiac: true })),
    ...EXTRA_SKY_CONSTELLATIONS.map((c) => ({ ...c, isZodiac: false }))
  ];
  const lineVerts = [];
  const lineCols = [];
  const catPos = [];
  const catCol = [];
  const catMag = [];
  const catSeed = [];

  allCons.forEach((con) => {
    const starVecs = con.stars.map((s) => raDecToUnitEquatorial(s.ra, s.dec).multiplyScalar(SKY_R - 0.4));
    const centroid = new THREE.Vector3();
    starVecs.forEach((v) => centroid.add(v));
    centroid.divideScalar(Math.max(1, starVecs.length)).normalize().multiplyScalar(SKY_R - 0.4);

    const isGem = con.id === 'gemini';
    const colLine = isGem ? new THREE.Color(0x34d399) : (con.isZodiac ? new THREE.Color(0x60a5fa) : new THREE.Color(0xfbbf24));
    con.edges.forEach(([a, b]) => {
      if (!starVecs[a] || !starVecs[b]) return;
      lineVerts.push(starVecs[a].x, starVecs[a].y, starVecs[a].z, starVecs[b].x, starVecs[b].y, starVecs[b].z);
      lineCols.push(colLine.r, colLine.g, colLine.b, colLine.r, colLine.g, colLine.b);
    });

    con.stars.forEach((st, idx) => {
      const sv = starVecs[idx];
      const sc = blackbodyColor(st.k || 6500);
      const boost = st.mag < 0.8 ? 1.8 : (st.mag < 2.0 ? 1.4 : 1.0);
      catPos.push(sv.x, sv.y, sv.z);
      catCol.push(sc.r * boost, sc.g * boost, sc.b * boost);
      catMag.push(st.mag < 1.0 ? 2.6 : (st.mag < 2.2 ? 1.9 : 1.35));
      catSeed.push((idx * 0.17 + st.ra * 0.09) % 1.0);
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
    opacity: 0.32,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  eqDomeGroup.add(new THREE.LineSegments(conLineGeo, conLineMat));

  const catStarGeo = new THREE.BufferGeometry();
  catStarGeo.setAttribute('position', new THREE.Float32BufferAttribute(catPos, 3));
  catStarGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(catCol, 3));
  catStarGeo.setAttribute('aMag', new THREE.Float32BufferAttribute(catMag, 1));
  catStarGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(catSeed, 1));
  const catStarMat = starShaderMat.clone();
  catStarMat.uniforms = {
    uNightVis: skyUniforms.uSunAlt, // updated per frame below
    uTime: skyUniforms.uTime,
    uBaseSize: { value: 3.8 },
    uBasisMat: starShaderMat.uniforms.uBasisMat
  };
  catStarMat.uniforms.uNightVis = { value: 1.0 };
  eqDomeGroup.add(new THREE.Points(catStarGeo, catStarMat));

  // Geminid Atmospheric Thermosphere Meteors
  const gemRadUnit = raDecToUnitEquatorial(GEMINID_METEOR_DATA.radiantRaHours, GEMINID_METEOR_DATA.radiantDecDeg).normalize();
  const gemRadPos = gemRadUnit.clone().multiplyScalar(SKY_R - 1.5);
  const gTanU = new THREE.Vector3(0, 0, 1).cross(gemRadUnit).normalize();
  const gTanV = gemRadUnit.clone().cross(gTanU).normalize();

  const gMeteorGroup = new THREE.Group();
  eqDomeGroup.add(gMeteorGroup);

  const METEOR_N = 28;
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

  const mRand = mulberry32(hashString('GROUND-GEMINIDS-ATMOS-2026'));
  const mPalette = [new THREE.Color(0xd1fae5), new THREE.Color(0xfef9c3), new THREE.Color(0xffffff), new THREE.Color(0x99f6e4)];
  const meteorItems = Array.from({ length: METEOR_N }, (_, i) => {
    const az = mRand() * Math.PI * 2;
    return {
      dx: Math.cos(az),
      dy: Math.sin(az),
      phase: mRand(),
      speed: 0.52 + mRand() * 0.62,
      angStart: 0.08 + mRand() * 0.22,
      angSpan: 0.28 + mRand() * 0.45,
      len: 0.075 + mRand() * 0.085,
      col: mPalette[i % mPalette.length]
    };
  });

  // ==========================================================================
  // 3. Horizon Celestial Bodies (True Phase-Lit Moon Disc, Sun + Planets)
  // ==========================================================================
  const skyBodiesGroup = new THREE.Group();
  group.add(skyBodiesGroup);

  const moonPhaseUniforms = {
    uPhaseAngle: { value: 1.0 }, // 0=Full, PI=New
    uNightAlpha: { value: 1.0 },
    uHorizonFade: { value: 1.0 }
  };
  const moonDiscMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: moonPhaseUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uPhaseAngle;
      uniform float uNightAlpha;
      uniform float uHorizonFade;
      varying vec2 vUv;
      void main() {
        float r2 = dot(vUv, vUv);
        if (r2 > 1.0) discard;
        float z = sqrt(1.0 - r2);
        vec3 n = vec3(vUv.x, vUv.y, z);
        vec3 s = vec3(sin(uPhaseAngle), 0.05, cos(uPhaseAngle));
        float lit = smoothstep(-0.06, 0.14, dot(n, normalize(s)));
        // Subtle lunar maria pattern + earthshine on dark side
        float maria = 0.86 + 0.14 * sin(vUv.x * 6.0 + vUv.y * 4.0) * cos(vUv.y * 5.0 - vUv.x * 3.0);
        vec3 litCol = vec3(0.96, 0.94, 0.88) * maria;
        vec3 darkCol = vec3(0.06, 0.08, 0.12);
        vec3 c = mix(darkCol, litCol, lit);
        float edgeAA = smoothstep(1.0, 0.90, r2);
        gl_FragColor = vec4(c, edgeAA * uHorizonFade * (0.35 + 0.65 * uNightAlpha));
      }
    `
  });
  const moonDisc = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), moonDiscMat);
  moonDisc.renderOrder = 1;
  skyBodiesGroup.add(moonDisc);

  const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: GLOW_TEX, color: 0xcbd5e1, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  moonGlow.scale.set(14, 14, 1);
  skyBodiesGroup.add(moonGlow);

  const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({
    map: GLOW_TEX, color: 0xfff3c4, transparent: true, opacity: 0.98, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  sunDisc.scale.set(14, 14, 1);
  skyBodiesGroup.add(sunDisc);

  const planetSprites = {};
  [
    { id: 'venus', size: 4.8, col: 0xfef9c3 },
    { id: 'jupiter', size: 4.6, col: 0xfed7aa },
    { id: 'saturn', size: 3.8, col: 0xfde68a },
    { id: 'mars', size: 4.0, col: 0xfca5a5 },
    { id: 'mercury', size: 3.4, col: 0xe2e8f0 }
  ].forEach((ps) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: GLOW_TEX, color: ps.col, transparent: true, opacity: 0.96, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    sp.scale.set(ps.size, ps.size, 1);
    skyBodiesGroup.add(sp);
    planetSprites[ps.id] = sp;
  });

  // ==========================================================================
  // 4. Grounded Earth Landscape: Textured Slope + Layered Misty Mountain Ridges +
  //    Valley City Lights + Foreground Pine Silhouettes & Observatory Railing
  // ==========================================================================
  const terrainUniforms = {
    uAmbientSky: { value: new THREE.Color(0x091322) },
    uFogCol: { value: new THREE.Color(0x0b172a) },
    uLightPoll: { value: 0.16 }
  };

  // Foreground Alpine Ground Plane with subtle height undulations
  const gPlaneGeo = new THREE.RingGeometry(0.1, 68, 72, 18);
  gPlaneGeo.rotateX(-Math.PI / 2);
  const gpAttr = gPlaneGeo.attributes.position;
  for (let i = 0; i < gpAttr.count; i++) {
    const x = gpAttr.getX(i);
    const z = gpAttr.getZ(i);
    const r = Math.hypot(x, z);
    // Flat terrace within r < 7m, sloping natural rocky hillside beyond
    let y = -0.05;
    if (r > 7.5) {
      const t = (r - 7.5) / 60;
      y = -0.1 - t * 2.2 + (Math.sin(x * 0.22) * Math.cos(z * 0.24) + Math.sin((x + z) * 0.13)) * 0.9 * t;
    }
    gpAttr.setY(i, y);
  }
  gPlaneGeo.computeVertexNormals();
  const groundMesh = new THREE.Mesh(
    gPlaneGeo,
    new THREE.ShaderMaterial({
      uniforms: terrainUniforms,
      vertexShader: `
        varying float vDist;
        varying vec3 vNormal;
        void main() {
          vDist = length(position.xz);
          vNormal = normal;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uAmbientSky;
        uniform vec3 uFogCol;
        varying float vDist;
        varying vec3 vNormal;
        void main() {
          float upLit = clamp(vNormal.y * 0.65 + 0.35, 0.15, 1.0);
          vec3 rock = vec3(0.032, 0.045, 0.058) + uAmbientSky * 0.42 * upLit;
          float fog = smoothstep(14.0, 66.0, vDist);
          vec3 col = mix(rock, uFogCol * 0.72, fog);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    })
  );
  groundMesh.renderOrder = 2;
  group.add(groundMesh);

  // Foreground wooden/steel observation terrace edge + subtle red night-vision deck posts
  const deckRim = new THREE.Mesh(
    new THREE.TorusGeometry(6.8, 0.045, 8, 64),
    new THREE.MeshBasicMaterial({ color: 0x1e293b })
  );
  deckRim.rotation.x = Math.PI / 2;
  deckRim.position.y = 0.85;
  deckRim.renderOrder = 3;
  group.add(deckRim);

  const postGeo = new THREE.CylinderGeometry(0.03, 0.035, 1.0, 6);
  const postMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const redLanternMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(Math.sin(a) * 6.8, 0.42, -Math.cos(a) * 6.8);
    post.renderOrder = 3;
    group.add(post);
    if (i % 4 === 0) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), redLanternMat);
      lamp.position.set(Math.sin(a) * 6.8, 0.92, -Math.cos(a) * 6.8);
      group.add(lamp);
    }
  }

  // Midground Multi-Tiered Alpine Pine Groves nestled along lower hillside
  const treeRand = mulberry32(hashString('GROUND-ALPINE-PINES'));
  const pineTier1 = new THREE.ConeGeometry(1.15, 2.0, 7);
  const pineTier2 = new THREE.ConeGeometry(0.88, 1.8, 7);
  const pineTier3 = new THREE.ConeGeometry(0.55, 1.4, 7);
  const pineMat = new THREE.MeshBasicMaterial({ color: 0x060d18 });
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2 + (treeRand() - 0.5) * 0.12;
    const rad = 22 + treeRand() * 22;
    const sc = 0.52 + treeRand() * 0.58;
    const baseX = Math.sin(a) * rad;
    const baseZ = -Math.cos(a) * rad;
    const groundDrop = -0.5 - ((rad - 7.5) / 60) * 1.9;
    [
      { g: pineTier1, dy: 0.9 * sc },
      { g: pineTier2, dy: 1.85 * sc },
      { g: pineTier3, dy: 2.65 * sc }
    ].forEach((tier) => {
      const mesh = new THREE.Mesh(tier.g, pineMat);
      mesh.scale.set(sc, sc, sc);
      mesh.position.set(baseX, groundDrop + tier.dy, baseZ);
      mesh.renderOrder = 3;
      group.add(mesh);
    });
  }

  // 3 Concentric Layered Mountain Ranges with Aerial Perspective Fog
  const mountainUniformsList = [];
  function createMountainLayer(radius, baseHeight, amp1, amp2, seedOffset, mistFactor) {
    const segs = 160;
    const pos = [];
    const idx = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ridgeY = baseHeight +
        Math.sin(a * 3.0 + seedOffset) * amp1 +
        Math.sin(a * 7.0 - seedOffset * 1.7) * (amp1 * 0.52) +
        Math.cos(a * 13.0 + seedOffset * 2.3) * amp2 +
        Math.abs(Math.sin(a * 21.0 + seedOffset)) * (amp2 * 0.45);
      pos.push(Math.sin(a) * radius, -16.0, -Math.cos(a) * radius);
      pos.push(Math.sin(a) * radius, ridgeY, -Math.cos(a) * radius);
      if (i < segs) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        uFogCol: terrainUniforms.uFogCol,
        uMist: { value: mistFactor }
      },
      vertexShader: `
        varying float vY;
        void main() {
          vY = position.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uFogCol;
        uniform float uMist;
        varying float vY;
        void main() {
          vec3 darkRidge = vec3(0.014, 0.022, 0.036);
          float valleyMist = smoothstep(5.0, -3.5, vY);
          vec3 col = mix(darkRidge, uFogCol * 0.82, clamp(uMist + valleyMist * 0.35, 0.0, 0.92));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    mountainUniformsList.push(mat.uniforms);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 4;
    group.add(mesh);
  }
  // Distant hazy range -> Mid range -> Closer dark ridge
  createMountainLayer(SKY_R - 8, 5.2, 4.4, 1.9, 0.5, 0.55);
  createMountainLayer(SKY_R - 28, 3.0, 3.4, 1.5, 2.2, 0.34);
  createMountainLayer(SKY_R - 56, 0.4, 2.1, 0.9, 4.1, 0.14);

  // Occlusion skirt below mountains so setting stars/meteors vanish cleanly
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(SKY_R + 2, SKY_R + 2, SKY_R * 0.9, 64, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x02050b, side: THREE.BackSide })
  );
  skirt.position.y = -SKY_R * 0.45 - 0.5;
  skirt.renderOrder = 5;
  group.add(skirt);

  // Distant Valley & City Glow Lights twinkling along valley floor below ridges
  const cityN = 320;
  const cPos = new Float32Array(cityN * 3);
  const cCol = new Float32Array(cityN * 3);
  const cRand = mulberry32(hashString('GROUND-VALLEY-LIGHTS'));
  for (let i = 0; i < cityN; i++) {
    const az = cRand() * Math.PI * 2;
    const rr = SKY_R - 42 - cRand() * 26;
    cPos[i * 3] = Math.sin(az) * rr;
    cPos[i * 3 + 1] = -2.2 + cRand() * 2.1;
    cPos[i * 3 + 2] = -Math.cos(az) * rr;
    const warm = 0.7 + cRand() * 0.3;
    cCol[i * 3] = 1.0 * warm;
    cCol[i * 3 + 1] = (0.58 + cRand() * 0.25) * warm;
    cCol[i * 3 + 2] = (0.22 + cRand() * 0.25) * warm;
  }
  const cityGeo = new THREE.BufferGeometry();
  cityGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
  cityGeo.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
  const cityMat = new THREE.PointsMaterial({
    size: 1.5, vertexColors: true, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, map: GLOW_TEX
  });
  group.add(new THREE.Points(cityGeo, cityMat));

  // ==========================================================================
  // 5. Optional Alt-Az Grid Overlay (OFF by default for pure natural immersion!)
  // ==========================================================================
  const gridGroup = new THREE.Group();
  gridGroup.visible = false;
  gridGroup.renderOrder = 6;
  group.add(gridGroup);
  const gridMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.18, depthWrite: false });
  [0, 30, 60].forEach((altDeg) => {
    const pts = [];
    const altR = altDeg * DEG2RAD;
    const rr = (SKY_R - 6) * Math.cos(altR);
    const yy = (SKY_R - 6) * Math.sin(altR);
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.sin(a) * rr, yy, -Math.cos(a) * rr));
    }
    gridGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gridMat));
  });

  const compassMarkers = [
    { label: '北 N', azDeg: 0, highlight: true },
    { label: '東北 NE', azDeg: 45 },
    { label: '東 E', azDeg: 90, highlight: true },
    { label: '東南 SE', azDeg: 135 },
    { label: '南 S', azDeg: 180, highlight: true },
    { label: '西南 SW', azDeg: 225 },
    { label: '西 W', azDeg: 270, highlight: true },
    { label: '西北 NW', azDeg: 315 }
  ].map((cm) => {
    const p = horizontalToSkyVec3(3.5 * DEG2RAD, cm.azDeg * DEG2RAD, SKY_R - 60);
    return { ...cm, pos: new THREE.Vector3(p.x, p.y, p.z) };
  });

  const _basisM = new THREE.Matrix4();
  const _ex = new THREE.Vector3();
  const _ey = new THREE.Vector3();
  const _ez = new THREE.Vector3();
  const _mDir = new THREE.Vector3();
  const _mTang = new THREE.Vector3();
  const _skyFogTmp = new THREE.Color();

  let latestTelemetry = null;
  let cachedUtcMs = NaN;
  let cachedBodies = [];

  function update(dt, opts) {
    const {
      utcMs,
      siteId = 'hehuan',
      latDeg = 24.142,
      lonDeg = 121.281,
      showMeteors = false,
      showGrid = false,
      showZodiac = true,
      showClouds = true
    } = opts;

    skyUniforms.uTime.value += dt;
    gridGroup.visible = showGrid;
    conLineMat.visible = showZodiac && showGrid; // In natural view, keep lines off unless user toggles grid/lines or clean view

    const lightPoll = SITE_POLLUTION[siteId] !== undefined ? SITE_POLLUTION[siteId] : 0.32;
    skyUniforms.uLightPoll.value = lightPoll;
    skyUniforms.uCloudCover.value = showClouds ? 1.0 : 0.0;

    const lstDeg = computeLSTDeg(utcMs, lonDeg);

    // Build exact Equatorial -> Local Horizon rotation basis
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

    starShaderMat.uniforms.uBasisMat.value.copy(_basisM);
    catStarMat.uniforms.uBasisMat.value.copy(_basisM);

    if (!Number.isFinite(cachedUtcMs) || Math.abs(utcMs - cachedUtcMs) > 120000) {
      cachedBodies = computeSolarSystemSkyBodies(utcMs);
      cachedUtcMs = utcMs;
    }

    let sunAltDeg = -30, moonInfo = null, jupiterInfo = null, venusInfo = null;
    const bodyMarkers = [];

    cachedBodies.forEach((b) => {
      const h = equatorialToHorizontal(b.raHours, b.decDeg, latDeg, lstDeg);
      const p3 = horizontalToSkyVec3(h.altRad, h.azRad, SKY_R - 4);
      if (b.id === 'sun') {
        sunAltDeg = h.altDeg;
        skyUniforms.uSunAlt.value = sunAltDeg;
        skyUniforms.uSunDir.value.set(p3.x, p3.y, p3.z).normalize();
        sunDisc.position.set(p3.x, p3.y, p3.z);
        sunDisc.visible = h.altDeg > -3.0;
      } else if (b.id === 'moon') {
        moonInfo = { ...b, ...h };
        skyUniforms.uMoonAlt.value = h.altDeg;
        skyUniforms.uMoonDir.value.set(p3.x, p3.y, p3.z).normalize();
        skyUniforms.uMoonIllum.value = (b.illumPct || 0) / 100;
        moonDisc.position.set(p3.x, p3.y, p3.z);
        moonDisc.lookAt(0, 1.75, 0);
        moonDisc.visible = h.altDeg > -2.0;
        moonGlow.position.set(p3.x, p3.y, p3.z);
        moonGlow.visible = h.altDeg > -2.0 && (b.illumPct || 0) > 8;
        moonGlow.material.opacity = 0.12 + 0.35 * ((b.illumPct || 0) / 100);
        // Phase angle: 0=full, PI=new
        moonPhaseUniforms.uPhaseAngle.value = (1.0 - Math.abs((b.phaseFrac || 0) - 0.5) * 2.0) * Math.PI;
        moonPhaseUniforms.uHorizonFade.value = Math.max(0, Math.min(1, (h.altDeg + 1.5) / 8.0));
      } else {
        const sp = planetSprites[b.id];
        if (sp) {
          sp.position.set(p3.x, p3.y, p3.z);
          sp.visible = h.altDeg > 0.5;
        }
        if (b.id === 'jupiter') jupiterInfo = { ...b, ...h };
        else if (b.id === 'venus') venusInfo = { ...b, ...h };
      }

      if (h.altDeg > 1.2) {
        bodyMarkers.push({
          id: `body_${b.id}`,
          label: `${b.name} (${Math.round(h.altDeg)}° ${h.compassLabel.split(' ')[0]})`,
          pos: new THREE.Vector3(p3.x, p3.y, p3.z),
          kind: b.id === 'sun' ? 'sun' : (b.id === 'moon' ? 'moon' : 'planet')
        });
      }
    });

    const dayMix = Math.max(0, Math.min(1, (sunAltDeg + 5) / 19));
    const twiMix = Math.max(0, Math.min(1, 1 - Math.abs(sunAltDeg + 4.5) / 11)) * Math.max(0, Math.min(1, (-7 - sunAltDeg) > 0 ? 1 : (18 + sunAltDeg) / 11));
    const nightVis = Math.max(0.02, Math.min(1, (-3 - sunAltDeg) / 13));

    starShaderMat.uniforms.uNightVis.value = nightVis;
    catStarMat.uniforms.uNightVis.value = Math.min(1, nightVis + 0.08);
    moonPhaseUniforms.uNightAlpha.value = nightVis;
    mwMat.opacity = 0.22 * nightVis * (1.0 - lightPoll * 0.65);
    conLineMat.opacity = 0.34 * nightVis;

    // Update mountain fog & ambient ground illumination to match sky state seamlessly
    _skyFogTmp.setRGB(
      0.03 + dayMix * 0.38 + twiMix * 0.25 + lightPoll * 0.16 * (1 - dayMix),
      0.06 + dayMix * 0.54 + twiMix * 0.14 + lightPoll * 0.09 * (1 - dayMix),
      0.11 + dayMix * 0.68 + twiMix * 0.16 + lightPoll * 0.03 * (1 - dayMix)
    );
    terrainUniforms.uFogCol.value.copy(_skyFogTmp);
    terrainUniforms.uAmbientSky.value.copy(_skyFogTmp);
    cityMat.opacity = (0.18 + lightPoll * 0.72) * Math.max(0.05, 1.0 - dayMix * 0.95);

    // Geminid Radiant & Meteors burning overhead
    const gemHoriz = equatorialToHorizontal(GEMINID_METEOR_DATA.radiantRaHours, GEMINID_METEOR_DATA.radiantDecDeg, latDeg, lstDeg);
    const gemWorldVec = horizontalToSkyVec3(gemHoriz.altRad, gemHoriz.azRad, SKY_R - 1.5);

    gMeteorGroup.visible = showMeteors && nightVis > 0.22;
    if (gMeteorGroup.visible) {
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
        mCol[i * 6] = m.col.r * 0.05 * fade; mCol[i * 6 + 1] = m.col.g * 0.05 * fade; mCol[i * 6 + 2] = m.col.b * 0.05 * fade;

        _mDir.copy(gemRadUnit).multiplyScalar(Math.cos(tHead)).addScaledVector(_mTang, Math.sin(tHead)).multiplyScalar(SKY_R - 1.5);
        mPos[i * 6 + 3] = _mDir.x; mPos[i * 6 + 4] = _mDir.y; mPos[i * 6 + 5] = _mDir.z;
        mCol[i * 6 + 3] = m.col.r * fade; mCol[i * 6 + 4] = m.col.g * fade; mCol[i * 6 + 5] = m.col.b * fade;
      }
      mGeo.attributes.position.needsUpdate = true;
      mGeo.attributes.color.needsUpdate = true;
    }

    // Minimalist unobtrusive markers (horizon compass + bright planets + radiant + optional constellations when grid/labels active)
    const labelMarkers = [
      ...compassMarkers.map((c) => ({ id: `cmp_${c.azDeg}`, label: c.label, pos: c.pos, kind: c.highlight ? 'compass_hi' : 'compass' })),
      ...bodyMarkers
    ];
    if (showMeteors && gemHoriz.altDeg > -4) {
      labelMarkers.push({
        id: 'gem_radiant',
        label: `🌠 雙子座輻射點 (${Math.round(gemHoriz.altDeg)}° ${gemHoriz.compassLabel.split(' ')[0]})`,
        pos: new THREE.Vector3(gemWorldVec.x, gemWorldVec.y, gemWorldVec.z),
        kind: 'radiant'
      });
    }
    if (showZodiac && nightVis > 0.3 && showGrid) {
      constellationSpecs.forEach((cs) => {
        const worldPos = cs.eqVec.clone().applyMatrix4(_basisM);
        if (worldPos.y > 10.0) {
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

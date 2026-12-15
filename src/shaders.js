// ============================================================================
// GLSL Vertex & Fragment Shaders (Black Holes, Stars, Planets, Oceans, SRTM)
// ============================================================================

export const BH_LENS_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const BH_LENS_FRAGMENT = `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uTilt;
  uniform float uRayTrace;
  uniform vec3 uDiskHot;
  uniform vec3 uDiskCool;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.1 + vec2(3.1, 1.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;
    float shadowR = 0.24;
    float ang = atan(p.y, p.x);
    float photonRing = exp(-pow((r - shadowR * 1.045) / 0.017, 2.0)) * (2.35 + 0.65 * uRayTrace)
      + exp(-pow((r - shadowR * 1.015) / 0.006, 2.0)) * 1.25 * uRayTrace;
    float innerHalo = exp(-pow((r - shadowR * 1.18) / 0.095, 2.0)) * 0.55;
    float doppler = clamp(0.55 - p.x * 1.25, 0.14, 1.95);
    vec3 beamTint = mix(uDiskCool, uDiskHot, clamp((doppler - 0.18) / 1.45, 0.0, 1.0));
    float archBand = exp(-pow((r - shadowR * 1.24) / 0.145, 2.0)) * (0.45 + 0.55 * abs(sin(ang)));
    vec3 lensedArc = beamTint * archBand * (0.55 + 0.85 * fbm(vec2(r * 14.0 - uTime * 0.35, ang * 3.0 + uTime * 0.65))) * doppler * 1.28;
    vec2 dp = vec2(p.x, p.y / max(0.16, uTilt));
    float dr = length(dp);
    float diskMask = smoothstep(shadowR * 0.92, shadowR * 1.28, dr) * smoothstep(0.95, 0.42, dr);
    float plasma = fbm(vec2(dr * 18.0, (atan(dp.y, dp.x) + log(max(0.05, dr)) * 4.5 - uTime * 1.25) * 2.2)) * 0.75 + 0.35 * sin(dr * 48.0 - uTime * 3.2);
    float isFrontDisk = smoothstep(-0.04, 0.06, -p.y);
    vec3 frontDisk = beamTint * diskMask * max(0.0, plasma) * doppler * 1.6;
    float outsideShadow = smoothstep(shadowR * 0.97, shadowR * 1.03, r);
    vec3 col = (lensedArc + beamTint * (photonRing + innerHalo) * (0.65 + 0.45 * doppler)) * outsideShadow
      + frontDisk * (outsideShadow * (1.0 - isFrontDisk) + isFrontDisk);
    gl_FragColor = vec4(col, clamp(length(col) * 1.15 + (1.0 - outsideShadow) * 0.98, 0.0, 1.0) * smoothstep(1.0, 0.78, r) * uOpacity);
  }
`;

export const STAR_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vPos;
  varying vec3 vViewDir;
  void main() {
    vPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const STAR_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vPos;
  varying vec3 vViewDir;

  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.12 + vec3(0.08 * uTime, -0.06 * uTime, 0.07 * uTime);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 np = normalize(vPos);
    float gran = fbm(np * 7.2 + vec3(uTime * 0.06));
    float macro = fbm(np * 2.5 - vec3(uTime * 0.02));
    float mu = max(dot(normalize(vNormal), normalize(vViewDir)), 0.0);
    vec3 surface = mix(uColor * vec3(0.75, 0.35, 0.15), mix(uColor, vec3(1.0, 0.99, 0.95), 0.65), smoothstep(0.28, 0.80, gran));
    surface *= mix(0.24, 1.0, smoothstep(0.24, 0.34, macro)) * (0.38 + 0.62 * pow(max(1e-4, mu), 0.55));
    gl_FragColor = vec4(surface + uColor * pow(max(1e-4, 1.0 - mu), 3.8) * 1.45, uOpacity);
  }
`;

export const EARTH_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vLocalPos;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldT1;
  varying vec3 vWorldT2;
  void main() {
    vUv = uv;
    vLocalPos = position;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    mat3 rotMat = mat3(modelMatrix);
    vWorldNormal = normalize(rotMat * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    vec3 np = normalize(position);
    vec3 upRef = abs(np.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 t1 = normalize(cross(upRef, np));
    vec3 t2 = normalize(cross(np, t1));
    vWorldT1 = normalize(rotMat * t1);
    vWorldT2 = normalize(rotMat * t2);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const EARTH_NOISE_GLSL = `
  float hash3(vec3 p) { p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.23)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise3(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash3(i + vec3(0,0,0)), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }
  float fbm2(vec3 p) { return 0.65 * noise3(p) + 0.35 * noise3(p * 2.11 + vec3(9.7, 5.3, 3.9)); }
  float fbm3(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 3; i++) { v += a * noise3(p); p = p * 2.09 + vec3(11.3, 6.1, 4.7); a *= 0.5; } return v; }
  float fbm4(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise3(p); p = p * 2.06 + vec3(13.1, 7.7, 5.3); a *= 0.5; } return v; }
  float earthElevation(vec3 nPos, float seed) {
    vec3 p = nPos * 2.2 + vec3(seed * 4.3, seed * 2.1, -seed * 3.7);
    vec2 w = vec2(fbm2(p + vec3(1.7, 9.2, 3.1)) - 0.5, fbm2(p + vec3(8.3, 2.8, 6.4)) - 0.5);
    vec3 warp = vec3(w.x, w.y, (w.x - w.y) * 0.7);
    float cont = fbm4(p + warp * 1.12);
    float ridgeRaw = 1.0 - abs(noise3(nPos * 8.4 + warp * 2.1 + vec3(seed * 7.1)) * 2.0 - 1.0);
    return cont + pow(max(1e-4, ridgeRaw), 2.7) * smoothstep(0.49, 0.62, cont) * 0.25;
  }
  float earthRelief(vec3 nPos, float seed) { return fbm2(nPos * 10.5 + vec3(seed * 7.1)); }
  float earthClouds(vec3 nPos, float seed, float time) {
    float lat = nPos.y;
    float driftAng = time * 0.068 + cos(lat * 4.0) * time * 0.024;
    float cs = cos(driftAng), sn = sin(driftAng);
    vec3 drifted = vec3(nPos.x * cs - nPos.z * sn, nPos.y, nPos.x * sn + nPos.z * cs);
    vec3 p = drifted * 3.05 + vec3(time * 0.045, 0.0, -time * 0.035) + vec3(seed * 5.0);
    float sw1 = noise3(p * 1.15 + vec3(2.4, lat * 2.4, 1.1) + vec3(0.0, time * 0.03, 0.0)) - 0.5;
    float sw2 = noise3(p * 1.15 + vec3(7.1, 3.3, 5.2) - vec3(time * 0.03, 0.0, 0.0)) - 0.5;
    vec3 swirl = vec3(sw1, sw2, (sw1 + sw2) * 0.65);
    return smoothstep(0.46 - 0.055 * cos(lat * 6.28318), 0.72, fbm3(p + swirl * 1.5));
  }
`;

export const EARTH_SURFACE_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uSeed;
  uniform float uOpacity;
  uniform vec3 uSunDir;
  uniform vec3 uLocalSun;
  uniform float uUseRealNASA;
  uniform float uHasCities;
  uniform float uHasClouds;
  uniform float uSunIntensity;
  uniform float uRayTrace;
  uniform vec3 uMoonWorldPos;
  uniform float uMoonRadius;
  uniform vec3 uOceanDeep;
  uniform vec3 uOceanMid;
  uniform vec3 uShallow;
  uniform vec3 uLandA;
  uniform vec3 uLandB;
  uniform vec3 uAtmoColor;
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform sampler2D uBumpMap;
  uniform sampler2D uWaterMap;
  varying vec2 vUv;
  varying vec3 vLocalPos;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldT1;
  varying vec3 vWorldT2;

  float rayTraceSphereShadow(vec3 ro, vec3 rd, vec3 center, float rad) {
    vec3 oc = center - ro;
    float t = dot(oc, rd);
    if (t <= 0.0) return 1.0;
    float d2 = dot(oc, oc) - t * t;
    float d = sqrt(max(0.0, d2));
    return smoothstep(rad * 0.72, rad * 1.18, d);
  }
  ${EARTH_NOISE_GLSL}

  void main() {
    vec3 nPos = normalize(vLocalPos);
    vec3 wNorm = normalize(vWorldNormal);
    vec3 vDir = normalize(vViewDir);
    vec3 sunDir = normalize(uSunDir);
    float ndotlSmooth = dot(wNorm, sunDir);
    float dayFactor = smoothstep(-0.12, 0.20, ndotlSmooth);
    float twilight = exp(-pow((ndotlSmooth - 0.02) / 0.13, 2.0));
    float fresnelRim = pow(max(1e-4, 1.0 - max(dot(wNorm, vDir), 0.0)), 3.4);
    vec3 limbAtmo = mix(uAtmoColor, vec3(0.95, 0.50, 0.24), twilight * 0.55) * fresnelRim * (0.14 + 0.92 * dayFactor) * clamp(uSunIntensity, 0.45, 1.45);

    float cloudShadow = 0.0;
    if (uHasClouds > 0.5) {
      float shAng = uTime * 0.095;
      float scs = cos(shAng), ssn = sin(shAng);
      vec3 shPos = normalize(nPos + normalize(uLocalSun) * 0.018);
      cloudShadow = smoothstep(0.47, 0.74, fbm2(vec3(shPos.x * scs - shPos.z * ssn, shPos.y, shPos.x * ssn + shPos.z * scs) * 3.1 + vec3(uTime * 0.04, 0.0, -uTime * 0.03) + vec3(uSeed * 5.0)));
    }
    float shadowAtten = 1.0 - cloudShadow * 0.44 * dayFactor;

    if (uUseRealNASA > 0.5) {
      vec3 dayTex = texture2D(uDayMap, vUv).rgb;
      vec3 nightTex = texture2D(uNightMap, vUv).rgb;
      float waterMask = texture2D(uWaterMap, vUv).r;
      vec2 duv = vec2(0.0012, 0.0012);
      float bC = texture2D(uBumpMap, vUv).r;
      float bX = texture2D(uBumpMap, vUv + vec2(duv.x, 0.0)).r;
      float bY = texture2D(uBumpMap, vUv + vec2(0.0, duv.y)).r;
      vec3 surfNorm = normalize(wNorm - normalize(vWorldT1) * (bX - bC) * 3.4 - normalize(vWorldT2) * (bY - bC) * 3.4);
      vec3 halfVec = normalize(sunDir + vDir);
      float eclipseFactor = uRayTrace > 0.5 ? rayTraceSphereShadow(vWorldPos, sunDir, uMoonWorldPos, uMoonRadius) : 1.0;
      float fresnel = mix(1.0, 0.25 + 0.75 * pow(max(1e-4, 1.0 - max(dot(wNorm, vDir), 0.0)), 4.0), uRayTrace);
      float ndh = max(dot(wNorm, halfVec), 1e-4);
      vec3 sunGlint = vec3(1.0, 0.95, 0.86) * (pow(ndh, 26.0) * 0.28 + pow(ndh, 140.0) * 0.82) * waterMask * dayFactor * shadowAtten * eclipseFactor * fresnel;
      vec3 cityGlow = pow(max(nightTex, vec3(1e-4)), vec3(1.12)) * vec3(1.18, 0.92, 0.68) * smoothstep(0.08, -0.18, ndotlSmooth) * 1.95 * (1.0 - cloudShadow * 0.52);
      vec3 dayLight = (dayTex * (0.03 + 1.18 * max(dot(surfNorm, sunDir), 0.0) * shadowAtten * eclipseFactor) + sunGlint + vec3(0.95, 0.42, 0.16) * twilight * 0.24 * eclipseFactor) * uSunIntensity;
      gl_FragColor = vec4(dayLight * dayFactor + dayTex * 0.02 * (1.0 - dayFactor) + cityGlow + limbAtmo, uOpacity);
      return;
    }

    float h = earthElevation(nPos, uSeed);
    float seaLevel = 0.505;
    float lat = abs(nPos.y);
    float moisture = fbm3(nPos * 4.4 + vec3(uSeed * 2.7 + 11.0));
    float isLand = smoothstep(seaLevel - 0.004, seaLevel + 0.008, h);
    vec3 surfNorm = wNorm;
    if (isLand > 0.05) {
      float eps = 0.008;
      vec3 upRef = abs(nPos.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
      vec3 t1 = normalize(cross(upRef, nPos));
      vec3 t2 = normalize(cross(nPos, t1));
      float h0 = earthRelief(nPos, uSeed);
      float h1 = earthRelief(normalize(nPos + t1 * eps), uSeed);
      float h2 = earthRelief(normalize(nPos + t2 * eps), uSeed);
      float bs = 2.6 * smoothstep(seaLevel, seaLevel + 0.16, h);
      surfNorm = normalize(wNorm - normalize(vWorldT1) * (h1 - h0) / eps * bs * 0.045 - normalize(vWorldT2) * (h2 - h0) / eps * bs * 0.045);
    }
    vec3 oceanCol = mix(mix(uOceanDeep, uOceanMid, smoothstep(0.28, 0.46, h)), uShallow, smoothstep(0.465, seaLevel, h));
    float aridity = clamp(exp(-pow((lat - 0.35) / 0.17, 2.0)) * 0.85 + (0.55 - moisture) * 0.9, 0.0, 1.0);
    vec3 landCol = mix(uLandA, uLandB, smoothstep(0.32, 0.78, aridity));
    landCol = mix(landCol, vec3(0.40, 0.38, 0.36), smoothstep(seaLevel + 0.14, seaLevel + 0.26, h));
    landCol = mix(landCol, vec3(0.92, 0.96, 1.0), smoothstep(seaLevel + 0.25, seaLevel + 0.36, h));
    vec3 albedo = mix(oceanCol, landCol, isLand);
    float iceMask = smoothstep(0.78, 0.91, lat + (h - 0.5) * 0.16 + (moisture - 0.5) * 0.07);
    albedo = mix(albedo, vec3(0.92, 0.96, 1.0), iceMask);
    vec3 halfVec = normalize(sunDir + vDir);
    float ndh = max(dot(wNorm, halfVec), 1e-4);
    vec3 sunGlint = vec3(1.0, 0.95, 0.86) * (pow(ndh, 28.0) * 0.26 + pow(ndh, 140.0) * 0.72) * (1.0 - isLand) * (1.0 - iceMask) * dayFactor * shadowAtten;
    vec3 cityGlow = vec3(0.0);
    if (uHasCities > 0.5) {
      float urban = fbm2(nPos * 24.0 + vec3(uSeed * 9.3));
      float ci = smoothstep(0.55, 0.74, urban) * smoothstep(0.44, 0.70, noise3(nPos * 60.0 + vec3(uSeed * 3.1)))
        * smoothstep(seaLevel + 0.002, seaLevel + 0.02, h) * smoothstep(seaLevel + 0.16, seaLevel + 0.05, h)
        * smoothstep(0.70, 0.48, lat) * (1.0 - iceMask) * (1.0 - aridity * 0.75) * smoothstep(0.06, -0.16, ndotlSmooth) * (1.0 - cloudShadow * 0.6);
      cityGlow = mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.88, 0.58), urban) * ci * 2.8;
    }
    vec3 dayLight = (albedo * (0.028 + 1.15 * max(dot(surfNorm, sunDir), 0.0) * shadowAtten) + sunGlint + vec3(0.95, 0.42, 0.16) * twilight * 0.26) * uSunIntensity;
    gl_FragColor = vec4(dayLight * dayFactor + albedo * 0.02 * (1.0 - dayFactor) + cityGlow + limbAtmo, uOpacity);
  }
`;

export const EARTH_CLOUD_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uSeed;
  uniform float uOpacity;
  uniform vec3 uSunDir;
  uniform vec3 uAtmoColor;
  uniform float uSunIntensity;
  varying vec3 vLocalPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  ${EARTH_NOISE_GLSL}

  void main() {
    float c = earthClouds(normalize(vLocalPos), uSeed, uTime);
    if (c < 0.03) discard;
    vec3 wNorm = normalize(vWorldNormal);
    vec3 sunDir = normalize(uSunDir);
    float ndotl = dot(wNorm, sunDir);
    float day = smoothstep(-0.14, 0.24, ndotl);
    float twilight = exp(-pow((ndotl - 0.01) / 0.14, 2.0));
    vec3 col = mix(vec3(0.04, 0.07, 0.13), vec3(0.97, 0.99, 1.0) * clamp(uSunIntensity, 0.4, 1.45), day);
    col = mix(col, vec3(1.0, 0.58, 0.36), twilight * 0.5)
      + uAtmoColor * pow(max(1e-4, 1.0 - max(dot(wNorm, normalize(vViewDir)), 0.0)), 2.5) * day * 0.28;
    gl_FragColor = vec4(col, c * 0.86 * uOpacity);
  }
`;

export const EARTH_ATMO_FRAGMENT_SHADER = `
  uniform float uOpacity;
  uniform vec3 uSunDir;
  uniform vec3 uAtmoColor;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vec3 wNorm = normalize(vWorldNormal);
    vec3 vDir = normalize(vViewDir);
    float rim = pow(max(1e-4, clamp(0.72 - dot(-wNorm, vDir), 0.0, 1.0)), 3.6);
    float ndotl = dot(wNorm, normalize(uSunDir));
    float day = smoothstep(-0.28, 0.32, ndotl);
    float twilight = exp(-pow((ndotl + 0.04) / 0.22, 2.0));
    gl_FragColor = vec4(mix(uAtmoColor, vec3(1.0, 0.46, 0.18), twilight * 0.42) * rim * (0.18 + 2.05 * day), clamp(rim * (0.25 + 1.12 * day), 0.0, 1.0) * uOpacity);
  }
`;

export const MOON_FRAGMENT_SHADER = `
  uniform float uOpacity;
  uniform vec3 uSunDir;
  uniform sampler2D uMoonMap;
  uniform vec3 uTint;
  uniform float uRayTrace;
  uniform vec3 uEarthWorldPos;
  uniform float uEarthRadius;
  varying vec2 vUv;
  varying vec3 vLocalPos;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vec3 col = texture2D(uMoonMap, vUv).rgb * uTint;
    vec3 sunDir = normalize(uSunDir);
    float ndl = max(dot(normalize(vWorldNormal), sunDir), 0.0);
    float lunarEclipse = 1.0;
    vec3 bloodTint = vec3(0.0);
    if (uRayTrace > 0.5) {
      vec3 oc = uEarthWorldPos - vWorldPos;
      float t = dot(oc, sunDir);
      if (t > 0.0) {
        float d = sqrt(max(0.0, dot(oc, oc) - t * t));
        lunarEclipse = smoothstep(uEarthRadius * 0.88, uEarthRadius * 1.12, d);
        bloodTint = vec3(0.42, 0.09, 0.03) * (1.0 - lunarEclipse) * ndl;
      }
    }
    float earthshine = (1.0 - ndl) * 0.085;
    vec3 nightTint = col * vec3(0.72, 0.84, 1.0) * (0.06 + earthshine);
    gl_FragColor = vec4(col * (1.16 * ndl * lunarEclipse) + nightTint + col * bloodTint, uOpacity);
  }
`;

export const OCEAN_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const OCEAN_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uSeed;
  uniform float uOpacity;
  uniform float uMode;
  uniform vec3 uOceanDeep;
  uniform vec3 uOceanMid;
  uniform vec3 uShallow;
  uniform vec3 uAtmoColor;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed) * 43758.5453123); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.08; a *= 0.5; } return v; }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float mask = smoothstep(1.0, 0.54, r);
    float shelf = smoothstep(0.28, -0.36, p.x + (fbm(p * 3.0) - 0.5) * 0.28);
    vec3 col = mix(mix(uOceanDeep, uOceanMid, shelf), uShallow, smoothstep(0.55, 0.95, shelf) * 0.72);
    col += uAtmoColor * smoothstep(0.65, 0.87, fbm(p * (uMode > 0.5 ? 26.0 : 11.0) + vec2(uTime * 0.07, -uTime * 0.16)) * 0.5 + fbm(p * (uMode > 0.5 ? 38.0 : 15.0) - vec2(uTime * 0.11, uTime * 0.13)) * 0.5) * (uMode > 0.5 ? 0.34 : 0.18);
    if (uMode < 0.5) {
      col = mix(col, vec3(0.94, 0.97, 1.0), smoothstep(0.50, 0.77, fbm(p * 4.8 + vec2(uTime * 0.04, uTime * 0.02))) * 0.58);
      col = mix(col, uAtmoColor, smoothstep(0.52, 0.94, r) * 0.52);
    }
    gl_FragColor = vec4(col, mask * uOpacity);
  }
`;

export const REAL_ORBITAL_SAT_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uMode;
  uniform sampler2D uSatMap;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.08; a *= 0.5; } return v; }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float mask = smoothstep(1.0, 0.62, r);
    vec3 sat = texture2D(uSatMap, vUv).rgb;
    float clouds = smoothstep(0.56, 0.84, fbm(vUv * (uMode > 0.5 ? 6.5 : 4.2) + vec2(uTime * 0.014, -uTime * 0.008)));
    vec3 col = mix(sat, vec3(0.95, 0.98, 1.0), clouds * (uMode > 0.5 ? 0.22 : 0.36));
    col += vec3(0.28, 0.68, 1.0) * smoothstep(0.55, 0.95, r) * 0.28;
    gl_FragColor = vec4(col, mask * uOpacity);
  }
`;

export const WONDER_SAT_GROUND_VS = `
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const WONDER_SAT_GROUND_FS = `
  uniform sampler2D uSatMap;
  uniform float uOpacity;
  uniform float uShadeStrength;
  varying vec2 vUv;
  varying vec3 vNormal;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float alphaEdge = smoothstep(1.0, 0.78, length(p));
    vec3 sat = texture2D(uSatMap, vUv).rgb;
    float ndl = max(dot(normalize(vNormal), normalize(vec3(0.65, 0.72, 0.35))), 0.0);
    float light = mix(1.0, 0.42 + 0.72 * ndl, uShadeStrength);
    gl_FragColor = vec4(sat * light, alphaEdge * uOpacity);
  }
`;

export const TERRAIN_VERTEX_SHADER = `
  attribute float aElevation;
  attribute float aSlope;
  varying float vElev;
  varying float vSlope;
  varying vec3 vNormal;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vElev = aElevation;
    vSlope = aSlope;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const TERRAIN_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uContour;
  uniform float uUseRealSat;
  uniform float uRayTrace;
  uniform vec3 uSkyHorizon;
  uniform sampler2D uSatMap;
  uniform vec3 uOceanDeep;
  uniform vec3 uShallow;
  uniform vec3 uLandA;
  uniform vec3 uLandB;
  uniform vec3 uAtmoColor;
  varying float vElev;
  varying float vSlope;
  varying vec3 vNormal;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y); }

  void main() {
    vec3 sunDir = normalize(vec3(0.76, 0.58, 0.32));
    float ndl = max(dot(normalize(vNormal), sunDir), 0.0);
    float valleyAO = mix(1.0, 0.68 + 0.32 * smoothstep(0.0, 0.35, vElev), uRayTrace);
    float rtShadow = mix(1.0, smoothstep(0.06, 0.38, ndl) * 0.55 + 0.45, uRayTrace);
    float light = (0.28 + 0.86 * ndl * rtShadow) * valleyAO;
    vec3 col;
    if (uUseRealSat > 0.5) {
      vec3 sat = texture2D(uSatMap, vUv).rgb;
      if (vElev <= 0.002) {
        float wave = max(0.0, sin(vWorldPos.x * 3.8 + uTime * 1.4) * cos(vWorldPos.z * 3.8 - uTime * 1.1)) * 0.035;
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float spec = pow(max(1e-4, dot(reflect(-sunDir, vec3(0.0, 1.0, 0.0)), viewDir)), 42.0) * 0.32 * uRayTrace;
        col = sat * (0.86 + 0.22 * ndl) + vec3(0.24, 0.52, 0.78) * wave + vec3(0.95, 0.97, 1.0) * spec;
      } else {
        col = sat * (0.44 + 0.78 * ndl * rtShadow) * valleyAO;
        col = mix(col, vec3(0.88, 0.94, 1.0), smoothstep(0.86, 0.99, vElev) * 0.24);
        if (uContour > 0.5) {
          float f = fract(vElev / 0.065);
          col = mix(col, vec3(0.22, 0.92, 1.0), (1.0 - smoothstep(0.0, 0.06, f) * (1.0 - smoothstep(0.94, 1.0, f))) * 0.75);
        }
      }
    } else {
      if (vElev <= 0.002) {
        float depth = clamp(-vElev * 3.8, 0.0, 1.0);
        col = mix(uShallow, uOceanDeep, depth) + uAtmoColor * 0.25 * max(0.0, sin(vWorldPos.x * 3.8 + uTime * 1.4) * cos(vWorldPos.z * 3.8 - uTime * 1.1) * 0.025) * (1.0 - depth * 0.5);
        col = mix(col, vec3(0.78, 0.93, 0.98), smoothstep(-0.032, 0.002, vElev) * 0.42);
      } else {
        col = mix(mix(uLandB * 0.72, uLandA * 1.25, noise2(vWorldPos.xz * 4.5) * 0.55), uLandA, smoothstep(0.02, 0.15, vElev));
        col = mix(col, uLandA * 0.72, smoothstep(0.22, 0.56, vElev));
        col = mix(col, vec3(0.37, 0.38, 0.40), smoothstep(0.36, 0.70, vSlope) * smoothstep(0.05, 0.24, vElev));
        col = mix(col, vec3(0.89, 0.94, 0.98), smoothstep(0.76, 0.94, vElev));
        col = mix(col * light, uAtmoColor, (1.0 - vElev) * 0.08);
        if (uContour > 0.5) {
          float f = fract(vElev / 0.065);
          col = mix(col, vec3(0.22, 0.88, 0.98), (1.0 - smoothstep(0.0, 0.06, f) * (1.0 - smoothstep(0.94, 1.0, f))) * 0.68);
        }
      }
    }
    float edgeDist = length((vUv - 0.5) * 2.0);
    float horizonBlend = smoothstep(0.68, 0.98, edgeDist);
    col = mix(col, uSkyHorizon, horizonBlend * 0.85);
    gl_FragColor = vec4(col, smoothstep(1.0, 0.78, edgeDist) * uOpacity);
  }
`;

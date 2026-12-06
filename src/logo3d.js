// Procedural 3D Logo geometry + glTF 2.0 (.glb) binary exporter + Three.js interactive viewer
// Pure math core runs identically in Browser (Three.js / WebGL) and Node.js (to bake assets/deep_space_logo.glb).

function normalize3(x, y, z) {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}

function buildCurveTube(points, radiusFn, radialSegments = 12, closed = false, scaleZ = 1.0) {
  const n = points.length;
  const positions = [];
  const normals = [];
  const indices = [];
  const ringStride = radialSegments + 1;

  for (let i = 0; i < n; i++) {
    const pPrev = points[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const pNext = points[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const t = normalize3(pNext[0] - pPrev[0], pNext[1] - pPrev[1], pNext[2] - pPrev[2]);

    // Pick stable reference axis non-collinear with tangent
    const ref = Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0];
    const b1 = normalize3(...cross3(t, ref));
    const b2 = normalize3(...cross3(t, b1));

    const uFrac = i / Math.max(1, n - 1);
    const r = radiusFn(uFrac, i);

    for (let j = 0; j <= radialSegments; j++) {
      const phi = (j / radialSegments) * Math.PI * 2;
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      const nx = b1[0] * c + b2[0] * s * scaleZ;
      const ny = b1[1] * c + b2[1] * s * scaleZ;
      const nz = b1[2] * c + b2[2] * s * scaleZ;
      const nrm = normalize3(nx, ny, nz);

      positions.push(
        points[i][0] + (b1[0] * c + b2[0] * s * scaleZ) * r,
        points[i][1] + (b1[1] * c + b2[1] * s * scaleZ) * r,
        points[i][2] + (b1[2] * c + b2[2] * s * scaleZ) * r
      );
      normals.push(nrm[0], nrm[1], nrm[2]);
    }
  }

  const segCount = closed ? n : n - 1;
  for (let i = 0; i < segCount; i++) {
    const iNext = closed ? (i + 1) % n : i + 1;
    for (let j = 0; j < radialSegments; j++) {
      const a = i * ringStride + j;
      const b = iNext * ringStride + j;
      const c = iNext * ringStride + j + 1;
      const d = i * ringStride + j + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices)
  };
}

function buildBeveledSpiralArm(armIndex) {
  const steps = 76;
  const pts = [];
  const baseAngle = armIndex * Math.PI;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const theta = baseAngle + t * Math.PI * 1.48;
    const r = 0.28 + 1.02 * Math.pow(t, 0.88);
    const z = Math.sin(t * Math.PI) * 0.14 * (armIndex === 0 ? 1 : -1);
    pts.push([Math.cos(theta) * r, Math.sin(theta) * r, z]);
  }
  // Sharp diamond/beveled 6-sided cross-section for sculpted metallic glint
  return buildCurveTube(
    pts,
    (t) => Math.max(0.008, Math.sin(Math.pow(t, 0.72) * Math.PI) * 0.088),
    6,
    false,
    0.58
  );
}

function buildRingPoints(radius, steps = 96, rx = 1, ry = 1, tiltX = 0, tiltZ = 0) {
  const pts = [];
  const cx = Math.cos(tiltX), sx = Math.sin(tiltX);
  const cz = Math.cos(tiltZ), sz = Math.sin(tiltZ);
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    let x = Math.cos(a) * radius * rx;
    let y = Math.sin(a) * radius * ry;
    let z = 0;
    // Rotate X then Z
    const y1 = y * cx - z * sx;
    const z1 = y * sx + z * cx;
    const x2 = x * cz - y1 * sz;
    const y2 = x * sz + y1 * cz;
    pts.push([x2, y2, z1]);
  }
  return pts;
}

function buildBoxMesh(w, h, d) {
  const hw = w / 2, hh = h / 2, hd = d / 2;
  const faces = [
    // +Z
    { n: [0, 0, 1], v: [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]] },
    // -Z
    { n: [0, 0, -1], v: [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]] },
    // +X
    { n: [1, 0, 0], v: [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]] },
    // -X
    { n: [-1, 0, 0], v: [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]] },
    // +Y
    { n: [0, 1, 0], v: [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]] },
    // -Y
    { n: [0, -1, 0], v: [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]] }
  ];
  const positions = [];
  const normals = [];
  const indices = [];
  faces.forEach((f, fi) => {
    const base = fi * 4;
    f.v.forEach((p) => {
      positions.push(p[0], p[1], p[2]);
      normals.push(f.n[0], f.n[1], f.n[2]);
    });
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices)
  };
}

function buildSphereMesh(radius, widthSegs = 28, heightSegs = 20) {
  const positions = [];
  const normals = [];
  const indices = [];
  for (let y = 0; y <= heightSegs; y++) {
    const v = y / heightSegs;
    const phi = v * Math.PI;
    for (let x = 0; x <= widthSegs; x++) {
      const u = x / widthSegs;
      const theta = u * Math.PI * 2;
      const nx = -Math.cos(theta) * Math.sin(phi);
      const ny = Math.cos(phi);
      const nz = Math.sin(theta) * Math.sin(phi);
      positions.push(nx * radius, ny * radius, nz * radius);
      normals.push(nx, ny, nz);
    }
  }
  const stride = widthSegs + 1;
  for (let y = 0; y < heightSegs; y++) {
    for (let x = 0; x < widthSegs; x++) {
      const a = y * stride + x;
      const b = (y + 1) * stride + x;
      const c = (y + 1) * stride + x + 1;
      const d = y * stride + x + 1;
      indices.push(a, b, d, b, c, d);
    }
  }
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices)
  };
}

export function createLogoParts() {
  const goldMat = {
    name: 'ChampagneGold',
    baseColorFactor: [0.96, 0.72, 0.24, 1.0],
    metallicFactor: 0.90,
    roughnessFactor: 0.22,
    emissiveFactor: [0.16, 0.09, 0.01],
    alphaMode: 'OPAQUE'
  };
  const cyanGlassMat = {
    name: 'SapphireGlass',
    baseColorFactor: [0.22, 0.74, 0.97, 1.0],
    metallicFactor: 0.35,
    roughnessFactor: 0.18,
    emissiveFactor: [0.08, 0.32, 0.50],
    alphaMode: 'OPAQUE'
  };
  const orbitNeonMat = {
    name: 'OrbitalCyanNeon',
    baseColorFactor: [0.49, 0.83, 0.99, 1.0],
    metallicFactor: 0.25,
    roughnessFactor: 0.16,
    emissiveFactor: [0.18, 0.58, 0.82],
    alphaMode: 'OPAQUE'
  };
  const coreMat = {
    name: 'QuantumSingularityCore',
    baseColorFactor: [0.88, 0.96, 1.0, 1.0],
    metallicFactor: 0.0,
    roughnessFactor: 0.10,
    emissiveFactor: [0.55, 0.88, 1.0],
    alphaMode: 'OPAQUE'
  };
  const haloMat = {
    name: 'QuantumPlasmaHalo',
    baseColorFactor: [0.22, 0.74, 0.97, 0.28],
    metallicFactor: 0.0,
    roughnessFactor: 0.30,
    emissiveFactor: [0.15, 0.52, 0.78],
    alphaMode: 'BLEND'
  };

  const parts = [];

  // Two sculpted champagne-gold Fibonacci galaxy spiral arms
  parts.push({
    name: 'GalaxySpiralArmA',
    group: 'spiral',
    geometry: buildBeveledSpiralArm(0),
    material: goldMat,
    translation: [0, 0, 0]
  });
  parts.push({
    name: 'GalaxySpiralArmB',
    group: 'spiral',
    geometry: buildBeveledSpiralArm(1),
    material: goldMat,
    translation: [0, 0, 0]
  });

  // Outer reticle ring + inner fine ring
  parts.push({
    name: 'ReticleRingOuter',
    group: 'reticle',
    geometry: buildCurveTube(buildRingPoints(0.84, 96, 1, 1, 0, 0), () => 0.028, 10, true),
    material: cyanGlassMat,
    translation: [0, 0, 0]
  });
  parts.push({
    name: 'ReticleRingInner',
    group: 'reticle',
    geometry: buildCurveTube(buildRingPoints(0.73, 84, 1, 1, 0, 0), () => 0.014, 8, true),
    material: cyanGlassMat,
    translation: [0, 0, 0.03]
  });

  // Four precision crosshair reticle fins
  const tickConfigs = [
    { name: 'ReticleTickTop', w: 0.042, h: 0.24, d: 0.055, pos: [0, 0.86, 0] },
    { name: 'ReticleTickBottom', w: 0.042, h: 0.24, d: 0.055, pos: [0, -0.86, 0] },
    { name: 'ReticleTickLeft', w: 0.24, h: 0.042, d: 0.055, pos: [-0.86, 0, 0] },
    { name: 'ReticleTickRight', w: 0.24, h: 0.042, d: 0.055, pos: [0.86, 0, 0] }
  ];
  tickConfigs.forEach((tc) => {
    parts.push({
      name: tc.name,
      group: 'reticle',
      geometry: buildBoxMesh(tc.w, tc.h, tc.d),
      material: cyanGlassMat,
      translation: tc.pos
    });
  });

  // Two intersecting inclined atomic orbital loops
  const orbitA = { rx: 0.78, ry: 0.35, tiltX: 0.42, tiltZ: Math.PI / 4 };
  const orbitB = { rx: 0.78, ry: 0.35, tiltX: -0.42, tiltZ: -Math.PI / 4 };
  parts.push({
    name: 'AtomicOrbitLoopA',
    group: 'orbits',
    geometry: buildCurveTube(buildRingPoints(1.0, 96, orbitA.rx, orbitA.ry, orbitA.tiltX, orbitA.tiltZ), () => 0.025, 10, true),
    material: orbitNeonMat,
    translation: [0, 0, 0]
  });
  parts.push({
    name: 'AtomicOrbitLoopB',
    group: 'orbits',
    geometry: buildCurveTube(buildRingPoints(1.0, 96, orbitB.rx, orbitB.ry, orbitB.tiltX, orbitB.tiltZ), () => 0.025, 10, true),
    material: orbitNeonMat,
    translation: [0, 0, 0]
  });

  // Two orbiting electron beads (default positions sit cleanly on their orbital loops for static .glb)
  const evalOrbitPos = (orb, angle) => {
    const x = Math.cos(angle) * orb.rx;
    const y = Math.sin(angle) * orb.ry;
    const y1 = y * Math.cos(orb.tiltX);
    const z1 = y * Math.sin(orb.tiltX);
    const cz = Math.cos(orb.tiltZ), sz = Math.sin(orb.tiltZ);
    return [x * cz - y1 * sz, x * sz + y1 * cz, z1];
  };
  parts.push({
    name: 'ElectronNodeA',
    group: 'electron',
    orbit: orbitA,
    phase: 0.45,
    speed: 1.55,
    geometry: buildSphereMesh(0.056, 18, 14),
    material: coreMat,
    translation: evalOrbitPos(orbitA, 0.45)
  });
  parts.push({
    name: 'ElectronNodeB',
    group: 'electron',
    orbit: orbitB,
    phase: 2.85,
    speed: -1.35,
    geometry: buildSphereMesh(0.056, 18, 14),
    material: coreMat,
    translation: evalOrbitPos(orbitB, 2.85)
  });

  // Central luminous quantum core + outer translucent plasma halo
  parts.push({
    name: 'QuantumCore',
    group: 'core',
    geometry: buildSphereMesh(0.165, 32, 24),
    material: coreMat,
    translation: [0, 0, 0]
  });
  parts.push({
    name: 'QuantumPlasmaHalo',
    group: 'core',
    geometry: buildSphereMesh(0.245, 28, 20),
    material: haloMat,
    translation: [0, 0, 0]
  });

  return parts;
}

function computeMinMax(posFloat32) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < posFloat32.length; i += 3) {
    if (posFloat32[i] < min[0]) min[0] = posFloat32[i];
    if (posFloat32[i + 1] < min[1]) min[1] = posFloat32[i + 1];
    if (posFloat32[i + 2] < min[2]) min[2] = posFloat32[i + 2];
    if (posFloat32[i] > max[0]) max[0] = posFloat32[i];
    if (posFloat32[i + 1] > max[1]) max[1] = posFloat32[i + 1];
    if (posFloat32[i + 2] > max[2]) max[2] = posFloat32[i + 2];
  }
  return { min, max };
}

export function exportPartsToGLB(parts) {
  // Deduplicate materials
  const materialMap = new Map();
  const gltfMaterials = [];
  const getMatIdx = (mat) => {
    const key = mat.name;
    if (materialMap.has(key)) return materialMap.get(key);
    const idx = gltfMaterials.length;
    materialMap.set(key, idx);
    const m = {
      name: mat.name,
      pbrMetallicRoughness: {
        baseColorFactor: mat.baseColorFactor,
        metallicFactor: mat.metallicFactor,
        roughnessFactor: mat.roughnessFactor
      },
      emissiveFactor: mat.emissiveFactor
    };
    if (mat.alphaMode && mat.alphaMode !== 'OPAQUE') m.alphaMode = mat.alphaMode;
    if (mat.alphaMode === 'BLEND') m.doubleSided = true;
    gltfMaterials.push(m);
    return idx;
  };

  const binChunks = [];
  let binByteLen = 0;
  const pushTyped = (arr) => {
    const pad = (4 - (binByteLen % 4)) % 4;
    if (pad > 0) {
      binChunks.push(new Uint8Array(pad));
      binByteLen += pad;
    }
    const offset = binByteLen;
    const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    binChunks.push(bytes);
    binByteLen += bytes.byteLength;
    return { offset, byteLength: bytes.byteLength };
  };

  const bufferViews = [];
  const accessors = [];
  const meshes = [];
  const nodes = [];
  const rootChildren = [];

  parts.forEach((part, idx) => {
    const g = part.geometry;
    const posSlice = pushTyped(g.positions);
    const posViewIdx = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset: posSlice.offset, byteLength: posSlice.byteLength, target: 34962 });
    const { min, max } = computeMinMax(g.positions);
    const posAccIdx = accessors.length;
    accessors.push({
      bufferView: posViewIdx,
      componentType: 5126, // FLOAT
      count: g.positions.length / 3,
      type: 'VEC3',
      min,
      max
    });

    const nrmSlice = pushTyped(g.normals);
    const nrmViewIdx = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset: nrmSlice.offset, byteLength: nrmSlice.byteLength, target: 34962 });
    const nrmAccIdx = accessors.length;
    accessors.push({
      bufferView: nrmViewIdx,
      componentType: 5126,
      count: g.normals.length / 3,
      type: 'VEC3'
    });

    const idxSlice = pushTyped(g.indices);
    const idxViewIdx = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset: idxSlice.offset, byteLength: idxSlice.byteLength, target: 34963 });
    const idxAccIdx = accessors.length;
    accessors.push({
      bufferView: idxViewIdx,
      componentType: g.indices instanceof Uint32Array ? 5125 : 5123, // UNSIGNED_INT or UNSIGNED_SHORT
      count: g.indices.length,
      type: 'SCALAR'
    });

    meshes.push({
      name: part.name,
      primitives: [{
        attributes: { POSITION: posAccIdx, NORMAL: nrmAccIdx },
        indices: idxAccIdx,
        material: getMatIdx(part.material)
      }]
    });

    const nodeObj = { name: part.name, mesh: idx };
    if (part.translation && (part.translation[0] !== 0 || part.translation[1] !== 0 || part.translation[2] !== 0)) {
      nodeObj.translation = part.translation;
    }
    const nodeIdx = nodes.length;
    nodes.push(nodeObj);
    rootChildren.push(nodeIdx);
  });

  // Wrap inside a root node for clean import orientation in Blender / 3D Viewers
  const rootIdx = nodes.length;
  nodes.push({ name: 'DeepSpaceMicrocosmLogo', children: rootChildren });

  const padBin = (4 - (binByteLen % 4)) % 4;
  if (padBin > 0) {
    binChunks.push(new Uint8Array(padBin));
    binByteLen += padBin;
  }

  const gltfJson = {
    asset: {
      version: '2.0',
      generator: 'Deep Space Microcosm Procedural Logo3D Exporter'
    },
    scene: 0,
    scenes: [{ name: 'LogoScene', nodes: [rootIdx] }],
    nodes,
    meshes,
    materials: gltfMaterials,
    buffers: [{ byteLength: binByteLen }],
    bufferViews,
    accessors
  };

  const jsonText = JSON.stringify(gltfJson);
  const encoder = new TextEncoder();
  const jsonRaw = encoder.encode(jsonText);
  const jsonPad = (4 - (jsonRaw.byteLength % 4)) % 4;
  const jsonChunkLen = jsonRaw.byteLength + jsonPad;
  const totalLen = 12 + 8 + jsonChunkLen + 8 + binByteLen;

  const out = new Uint8Array(totalLen);
  const view = new DataView(out.buffer);
  // Header
  view.setUint32(0, 0x46546C67, true); // "glTF"
  view.setUint32(4, 2, true);          // version 2
  view.setUint32(8, totalLen, true);
  // JSON chunk
  view.setUint32(12, jsonChunkLen, true);
  view.setUint32(16, 0x4E4F534A, true); // "JSON"
  out.set(jsonRaw, 20);
  for (let i = 0; i < jsonPad; i++) out[20 + jsonRaw.byteLength + i] = 0x20;
  // BIN chunk
  const binHeaderPos = 20 + jsonChunkLen;
  view.setUint32(binHeaderPos, binByteLen, true);
  view.setUint32(binHeaderPos + 4, 0x004E4942, true); // "BIN\0"
  let cursor = binHeaderPos + 8;
  for (const chunk of binChunks) {
    out.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  return out;
}

export function createThreeLogoViewer(THREE, canvasEl) {
  const parts = createLogoParts();
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
  camera.position.set(0, 0.15, 4.85);

  const resize = () => {
    const rect = canvasEl.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 420));
    const h = Math.max(220, Math.round(rect.height || 340));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();

  // Studio 3-point + deep-space ambient lighting
  scene.add(new THREE.AmbientLight(0x94a3b8, 0.72));
  const keyLight = new THREE.DirectionalLight(0xfff4d6, 2.3);
  keyLight.position.set(3.2, 4.0, 4.5);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.85);
  rimLight.position.set(-4.0, -2.5, -3.0);
  scene.add(rimLight);
  const coreLight = new THREE.PointLight(0x38bdf8, 2.1, 5.0);
  scene.add(coreLight);

  // Subtle deep-space background stardust
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 3.2 + (i % 19) * 0.28;
    const th = i * 2.3999632;
    const ph = Math.acos(1 - 2 * ((i + 0.5) / starCount));
    starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    starPos[i * 3 + 1] = r * Math.cos(ph);
    starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starPts = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.028, transparent: true, opacity: 0.65 }));
  scene.add(starPts);

  const root = new THREE.Group();
  const spiralGroup = new THREE.Group();
  root.add(spiralGroup);
  scene.add(root);

  const materials = [];
  const animatedElectrons = [];
  let coreHaloMesh = null;

  parts.forEach((part) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(part.geometry.positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(part.geometry.normals, 3));
    geo.setIndex(new THREE.BufferAttribute(part.geometry.indices, 1));

    const m = part.material;
    const color = new THREE.Color(m.baseColorFactor[0], m.baseColorFactor[1], m.baseColorFactor[2]);
    const emissive = new THREE.Color(m.emissiveFactor[0], m.emissiveFactor[1], m.emissiveFactor[2]);
    const mat = new THREE.MeshStandardMaterial({
      color,
      metalness: m.metallicFactor,
      roughness: m.roughnessFactor,
      emissive,
      transparent: m.alphaMode === 'BLEND',
      opacity: m.baseColorFactor[3],
      side: m.alphaMode === 'BLEND' ? THREE.DoubleSide : THREE.FrontSide
    });
    materials.push(mat);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = part.name;
    if (part.translation) mesh.position.set(part.translation[0], part.translation[1], part.translation[2]);
    if (part.group === 'spiral') spiralGroup.add(mesh);
    else root.add(mesh);

    if (part.group === 'electron') {
      animatedElectrons.push({ mesh, orbit: part.orbit, phase: part.phase, speed: part.speed });
    }
    if (part.name === 'QuantumPlasmaHalo') coreHaloMesh = mesh;
  });

  let rotX = -0.22, rotY = 0.34, velX = 0, velY = 0;
  let dragging = false, lastPx = 0, lastPy = 0;
  let autoSpin = true;
  let targetDist = 4.85;

  const onDown = (e) => {
    dragging = true;
    lastPx = e.clientX;
    lastPy = e.clientY;
    canvasEl.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastPx;
    const dy = e.clientY - lastPy;
    lastPx = e.clientX;
    lastPy = e.clientY;
    velY = dx * 0.011;
    velX = dy * 0.011;
    rotY += velY;
    rotX = Math.max(-1.42, Math.min(1.42, rotX + velX));
  };
  const onUp = (e) => {
    dragging = false;
    canvasEl.releasePointerCapture?.(e.pointerId);
  };
  const onWheel = (e) => {
    e.preventDefault();
    targetDist = Math.max(2.3, Math.min(7.5, targetDist + e.deltaY * 0.0028));
  };

  canvasEl.addEventListener('pointerdown', onDown);
  canvasEl.addEventListener('pointermove', onMove);
  canvasEl.addEventListener('pointerup', onUp);
  canvasEl.addEventListener('pointercancel', onUp);
  canvasEl.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('resize', resize);

  let rafId = 0;
  let active = true;
  let t0 = performance.now();

  const tick = (now) => {
    if (!active) return;
    rafId = requestAnimationFrame(tick);
    const t = (now - t0) * 0.001;

    if (!dragging) {
      if (autoSpin) rotY += 0.0065;
      rotY += velY;
      rotX = Math.max(-1.42, Math.min(1.42, rotX + velX));
      velX *= 0.92;
      velY *= 0.92;
    }

    root.rotation.set(rotX, rotY, 0);
    spiralGroup.rotation.z = t * 0.14;
    starPts.rotation.y = t * 0.025;
    camera.position.z += (targetDist - camera.position.z) * 0.12;

    animatedElectrons.forEach((el) => {
      const a = el.phase + t * el.speed;
      const orb = el.orbit;
      const x = Math.cos(a) * orb.rx;
      const y = Math.sin(a) * orb.ry;
      const y1 = y * Math.cos(orb.tiltX);
      const z1 = y * Math.sin(orb.tiltX);
      const cz = Math.cos(orb.tiltZ), sz = Math.sin(orb.tiltZ);
      el.mesh.position.set(x * cz - y1 * sz, x * sz + y1 * cz, z1);
    });

    if (coreHaloMesh) {
      const s = 1 + Math.sin(t * 2.6) * 0.06;
      coreHaloMesh.scale.set(s, s, s);
    }

    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(tick);

  return {
    resize,
    setAutoSpin(v) { autoSpin = !!v; },
    setWireframe(v) { materials.forEach((m) => { m.wireframe = !!v; }); },
    resetView() { rotX = -0.22; rotY = 0.34; velX = 0; velY = 0; targetDist = 4.35; },
    exportGLBBytes() { return exportPartsToGLB(parts); },
    dispose() {
      active = false;
      cancelAnimationFrame(rafId);
      canvasEl.removeEventListener('pointerdown', onDown);
      canvasEl.removeEventListener('pointermove', onMove);
      canvasEl.removeEventListener('pointerup', onUp);
      canvasEl.removeEventListener('pointercancel', onUp);
      canvasEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', resize);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
      renderer.dispose();
    }
  };
}

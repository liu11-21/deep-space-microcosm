// Interactive Scale Comparator, Guided Astronomy Missions, and Cosmic Postcard Exporter

export const COMPARABLE_ENTITIES = [
  { id: 'proton', name: '質子 Proton (0.84 fm)', meters: 1.6828e-15, color: '#f43f5e', note: '由 2 上 1 下夸克構成的強作用力核子', layerKey: 'micro', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'solar_core' }, targetExp: -15.0 },
  { id: 'hydrogen', name: '氫原子波耳直徑 (1.06 Å)', meters: 1.058e-10, color: '#38bdf8', note: '1s 基態電子雲機率直徑，較質子大 62,900 倍', layerKey: 'micro', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'solar_core' }, targetExp: -10.0 },
  { id: 'parker', name: '帕克太陽探測器 (3.0 m)', meters: 3.0, color: '#fb923c', note: 'NASA 速度最快人造探測器 (192 km/s)', layerKey: 'spacecraft', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'spacecraft_solar' }, targetExp: 2.0 },
  { id: 'roman', name: '羅曼太空望遠鏡 (12.7 m)', meters: 12.7, color: '#38bdf8', note: '2026 年 8 月發射進駐 L2，3 億像素 WFI 視場為哈伯 100×', layerKey: 'spacecraft', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'spacecraft_solar' }, targetExp: 2.0, photoKey: 'roman' },
  { id: 'hubble', name: '哈伯太空望遠鏡 (13.2 m)', meters: 13.2, color: '#c084fc', note: '1990 年至今 2.4 m 經典光學望遠鏡（含 12 m 太陽翼）', layerKey: 'spacecraft', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'spacecraft_earth' }, targetExp: 2.0, photoKey: 'hubble' },
  { id: 'jwst', name: '韋伯望遠鏡遮陽板 (21.2 m)', meters: 21.2, color: '#facc15', note: '日地 L2 點 6.5m 主鏡與五層 Kapton 隔熱盾', layerKey: 'spacecraft', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'spacecraft_solar' }, targetExp: 2.0 },
  { id: 'iss', name: '國際太空站 ISS (109 m)', meters: 109.0, color: '#60a5fa', note: '全長相當於標準美式足球場含兩側太陽翼', layerKey: 'spacecraft', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'spacecraft_earth' }, targetExp: 2.0 },
  { id: 'colosseum', name: '羅馬競技場 (189 m)', meters: 189.0, color: '#d6c3a5', note: '古羅馬最大橢圓石灰華露天圓形劇場長軸', layerKey: 'surface', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 4, focusMode: 'surface' } },
  { id: 'giza', name: '胡夫大金字塔底邊 (230 m)', meters: 230.3, color: '#fbbf24', note: '約為國際太空站全長的 2.1 倍', layerKey: 'surface', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 1, focusMode: 'surface' } },
  { id: 'taipei101', name: '台北 101 摩天大樓 (508 m)', meters: 508.0, color: '#34d399', note: '世界著名超高層結構地標', layerKey: 'surface', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } },
  { id: 'phaethon', name: '小行星 (3200) 法厄同 (5.8 km)', meters: 5800, color: '#34d399', note: '雙子座流星雨母天體，約台北 101 高度的 11.4 倍', layerKey: 'solar_system', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' }, photoKey: 'geminids' },
  { id: 'taiwan', name: '台灣本島南北跨距 (394 km)', meters: 394000, color: '#22d3ee', note: '中央山脈北起三貂角南至鵝鑾鼻總長', layerKey: 'surface', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } },
  { id: 'olympus', name: '火星奧林帕斯山底徑 (600 km)', meters: 600000, color: '#f97316', note: '底座即可覆蓋整座台灣本島！高達 21.9 km', layerKey: 'surface', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 3, site: 0, focusMode: 'surface' } },
  { id: 'moon', name: '月球直徑 (3,475 km)', meters: 3474800, color: '#cbd5e1', note: '約地球直徑的 27.2%', layerKey: 'surface', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'moon_surface' } },
  { id: 'earth', name: '地球直徑 (12,756 km)', meters: 12756000, color: '#3b82f6', note: '太陽系最大類地行星與生命家園', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } },
  { id: 'jupiter', name: '木星直徑 (142,984 km)', meters: 142984000, color: '#fdba74', note: '直徑為地球 11.2 倍，可並排 11 顆地球', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 4, site: 0, focusMode: 'surface' } },
  { id: 'sun', name: '太陽直徑 (139 萬 km)', meters: 1392700000, color: '#fde047', note: '直徑為地球 109 倍，佔太陽系總質量 99.86%', layerKey: 'solar_system', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } },
  { id: 'trappist1', name: 'TRAPPIST-1 全七星直徑 (0.124 AU)', meters: 1.852e10, color: '#fb7185', note: '7 顆類地行星整個系統小於人馬座 A* 事件視界！', layerKey: 'solar_system', branch: { sc: 0, localGal: 0, galCore: 0, star: 5, planet: 3, site: 0, focusMode: 'surface' } },
  { id: 'sgra', name: '人馬座 A* 事件視界 (2,400 萬 km)', meters: 2.4e10, color: '#f59e0b', note: '429.7 萬太陽質量銀河核心黑洞陰影', layerKey: 'planet', branch: { sc: 0, localGal: 0, galCore: 3, star: 0, planet: 0, site: 0, focusMode: 'surface' } },
  { id: 'betelgeuse', name: '參宿四紅超巨星直徑 (~7.1 AU)', meters: 1.06e12, color: '#f97316', note: '直徑約太陽 764 倍，可一路延伸逼近木星軌道！', layerKey: 'interstellar', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } },
  { id: 'carina_nebula', name: '船底座大星雲 (300 光年)', meters: 2.84e18, color: '#38bdf8', note: 'Roman 2026 年首拍十億像素恆星形成巨雲，跨距約 300 光年', layerKey: 'interstellar', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' }, photoKey: 'roman_carina' },
  { id: 'milkyway', name: '銀河系盤面 (10 萬光年)', meters: 9.46e20, color: '#818cf8', note: '包含約 2,000–4,000 億顆恆星的棒旋星系', layerKey: 'galaxy', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } },
  { id: 'laniakea', name: '拉尼亞凱亞超星系團 (5.2 億光年)', meters: 4.92e24, color: '#c084fc', note: '包含逾十萬座星系的引力流域', layerKey: 'cosmic_web', branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' } }
];

export const GUIDED_MISSIONS = [
  {
    id: 'hudf_jades',
    badge: 'L0 → L1 • 深空考古',
    title: '潛入哈伯極深空場 & JADES-GS-z14-0',
    desc: '從全天微波背景進入天爐座 2.3′ 窄視場 3D 隧道，直擊人類確認最遙遠的早期星系 (z = 14.18)。',
    layerKey: 'cosmic_web',
    branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'hudf' },
    dirtyFrom: 'cosmic_web'
  },
  {
    id: 'roman_carina',
    badge: 'L4 • 羅曼 2026 首拍',
    title: '船底座星雲 × 羅曼太空望遠鏡 (Roman)',
    desc: '直擊 NASA 羅曼望遠鏡 2026 年 12 月 7 日首曝的十億像素船底座星雲綜合區實拍（Gum 31 電離泡）。',
    layerKey: 'interstellar',
    branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' },
    photoKey: 'roman_carina',
    dirtyFrom: 'interstellar'
  },
  {
    id: 'trappist_hz',
    badge: 'L6 • 適居帶探索',
    title: 'TRAPPIST-1 七星適居帶系統',
    desc: '飛往距地 40.7 光年的紅矮星系統，對照 Kopparapu 液態水適居帶光環與緊密軌道。',
    layerKey: 'solar_system',
    branch: { sc: 0, localGal: 0, galCore: 0, star: 5, planet: 3, site: 0, focusMode: 'surface' },
    dirtyFrom: 'interstellar'
  },
  {
    id: 'mars_olympus',
    badge: 'L10 • 行星地質',
    title: '登陸火星奧林帕斯山 (+21.9 km)',
    desc: '親臨太陽系已知最高盾狀火山（高度為聖母峰 2.5 倍），即時掃描破火山口 MOLA 模擬高程。',
    layerKey: 'surface',
    branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 3, site: 0, focusMode: 'surface' },
    dirtyFrom: 'local_group'
  },
  {
    id: 'moon_apollo',
    badge: 'L10 • 登月歷史',
    title: '重返月球寧靜海 (Apollo 11)',
    desc: '降落至無大氣的靜海玄武岩撞擊坑平原，檢視月表高程與登月艇座標標記。',
    layerKey: 'surface',
    branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'moon_surface' },
    dirtyFrom: 'local_group'
  },
  {
    id: 'roman_flagships',
    badge: 'L11 • 三代旗艦同台',
    title: '韋伯 × 羅曼 × 哈伯 1:1 實體尺度對照',
    desc: '同場實比例比較日地 L2 雙旗艦 JWST (21.2 m) 與 Roman (12.7 m)、Hubble (13.2 m) 及 ISS (109 m)。',
    layerKey: 'spacecraft',
    branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'spacecraft_solar' },
    photoKey: 'roman',
    targetExp: 2.0,
    dirtyFrom: 'solar_system'
  },
  {
    id: 'solar_fusion',
    badge: 'L12 • 量子核融合',
    title: '深入太陽核心 p-p 核融合反應',
    desc: '跨越 27 個數量級進入 10⁻¹⁵ m 質子強作用力核心，分步觀察四質子合成氦-4 的釋能過程。',
    layerKey: 'micro',
    branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'solar_core' },
    targetExp: -15.0,
    dirtyFrom: 'planet'
  },
  {
    id: 'geminids_2026',
    badge: 'L6 • 2026 雙子座流星雨極大期',
    title: '追蹤 (3200) 法厄同與雙子座輻射點',
    desc: '2026/12/13–14 極大期（ZHR 120–150 顆/時、35 km/s），點亮雙子座 α 北河二輻射點流星軌跡並追蹤母體小行星法厄同高離心率軌道 (e=0.89)。',
    layerKey: 'solar_system',
    branch: { sc: 0, localGal: 0, galCore: 0, star: 0, planet: 0, site: 0, focusMode: 'surface' },
    enableMeteorShower: true,
    photoKey: 'geminids',
    dirtyFrom: 'local_group'
  }
];

export function formatRatioReadable(ratio) {
  if (!Number.isFinite(ratio) || ratio <= 0) return '—';
  if (ratio >= 1e6) return `${ratio.toExponential(2)}×`;
  if (ratio >= 100) return `${Math.round(ratio).toLocaleString('zh-TW')}×`;
  if (ratio >= 10) return `${ratio.toFixed(1)}×`;
  if (ratio >= 1) return `${ratio.toFixed(2)}×`;
  return `1 / ${formatRatioReadable(1 / ratio)}`;
}

export function renderComparatorCanvas(canvas, entityA, entityB) {
  if (!canvas || !entityA || !entityB) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Subtle calibration grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 24; x < w; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 24; y < h; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

  const maxM = Math.max(entityA.meters, entityB.meters);
  const ratio = entityA.meters / entityB.meters;
  const maxR = Math.min(w * 0.20, h * 0.36);

  const drawBody = (cx, cy, ent, otherMeters) => {
    const linearFrac = ent.meters / maxM;
    // If ratio is extreme (> 80x), draw subtle halo for logarithmic context + true tiny inner dot!
    const trueR = Math.max(2.2, linearFrac * maxR);
    ctx.save();
    if (linearFrac < 0.05) {
      const logFrac = Math.max(0.18, 1.0 - Math.log10(otherMeters / ent.meters) * 0.09);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(10, logFrac * maxR * 0.55), 0, Math.PI * 2);
      ctx.strokeStyle = ent.color;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = 0.42;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const grad = ctx.createRadialGradient(cx - trueR * 0.3, cy - trueR * 0.3, trueR * 0.1, cx, cy, Math.max(4, trueR));
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, ent.color);
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.92)');
    ctx.beginPath();
    ctx.arc(cx, cy, trueR, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = ent.color;
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 12px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ent.name, cx, h - 22);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillText(`${ent.meters.toExponential(2)} m`, cx, h - 7);
    ctx.restore();
  };

  drawBody(w * 0.27, h * 0.44, entityA, entityB.meters);
  drawBody(w * 0.73, h * 0.44, entityB, entityA.meters);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(ratio >= 1 ? `${formatRatioReadable(ratio)}` : `1 : ${formatRatioReadable(1 / ratio)}`, w * 0.5, h * 0.45);
}

export function exportCosmicPostcard({ renderer, scene, camera, badge, title, readable, expText, seed, dateStr }) {
  if (!renderer || !scene || !camera) return null;
  renderer.render(scene, camera);
  const srcCanvas = renderer.domElement;
  const out = document.createElement('canvas');
  out.width = 1600;
  out.height = 900;
  const ctx = out.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#010308';
  ctx.fillRect(0, 0, out.width, out.height);

  // Center-crop WebGL view nicely into 1600x900
  const sw = srcCanvas.width || 1280, sh = srcCanvas.height || 800;
  const scale = Math.max(out.width / sw, out.height / sh);
  const dw = sw * scale, dh = sh * scale;
  ctx.drawImage(srcCanvas, (out.width - dw) / 2, (out.height - dh) / 2, dw, dh);

  // Elegant cinema vignette gradients top & bottom
  const topG = ctx.createLinearGradient(0, 0, 0, 170);
  topG.addColorStop(0, 'rgba(2, 6, 23, 0.86)');
  topG.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = topG;
  ctx.fillRect(0, 0, out.width, 170);

  const botG = ctx.createLinearGradient(0, out.height - 210, 0, out.height);
  botG.addColorStop(0, 'rgba(2, 6, 23, 0)');
  botG.addColorStop(1, 'rgba(2, 6, 23, 0.94)');
  ctx.fillStyle = botG;
  ctx.fillRect(0, out.height - 210, out.width, 210);

  // Outer crisp frame border
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, out.width - 40, out.height - 40);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('DEEP SPACE MICROCOSM • ASTROPHYSICS POSTCARD', 46, 62);
  ctx.fillStyle = '#fbbf24';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText(badge || 'L0', 46, 90);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 34px Inter, sans-serif';
  ctx.fillText(title || '深空微觀宇宙', 46, out.height - 82);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(`${readable || ''}   (${expText || ''})`, 46, out.height - 44);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '16px "JetBrains Mono", monospace';
  ctx.fillText(`SEED ${seed || 'SEED-2026-TW'} • ${dateStr || ''}`, out.width - 46, out.height - 46);

  return out.toDataURL('image/png');
}

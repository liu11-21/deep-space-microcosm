// ============================================================================
// NASA/NED Superclusters, Solar System, Zodiac, NORAD Satellites & Asset Paths
// ============================================================================

export const ASSET_PATHS = {
  alpha_centauri: 'assets/alpha_centauri.jpg',
  earth_bump: 'assets/earth_bump.jpg',
  earth_day: 'assets/earth_day.jpg',
  earth_night: 'assets/earth_night.jpg',
  earth_water: 'assets/earth_water.jpg',
  geminids: 'assets/geminids.jpg',
  hudf: 'assets/hudf.jpg',
  iss: 'assets/iss.jpg',
  jwst: 'assets/jwst.jpg',
  lmc: 'assets/lmc.jpg',
  m16_eagle: 'assets/m16_eagle.jpg',
  m31: 'assets/m31.jpg',
  m33: 'assets/m33.jpg',
  m42_orion: 'assets/m42_orion.jpg',
  m87: 'assets/m87.jpg',
  machu_dem: 'assets/machu_dem.png',
  moon_real: 'assets/moon_real.jpg',
  parker: 'assets/parker.jpg',
  photo_colosseum: 'assets/photo_colosseum.jpg',
  photo_giza: 'assets/photo_giza.jpg',
  photo_machu: 'assets/photo_machu.jpg',
  photo_taiwan: 'assets/photo_taiwan.jpg',
  photo_taj: 'assets/photo_taj.jpg',
  planck_cmb: 'assets/planck_cmb.jpg',
  planet_jupiter: 'assets/planet_jupiter.jpg',
  planet_mars: 'assets/planet_mars.jpg',
  planet_mercury: 'assets/planet_mercury.jpg',
  planet_moon: 'assets/planet_moon.jpg',
  planet_neptune: 'assets/planet_neptune.jpg',
  planet_saturn: 'assets/planet_saturn.jpg',
  planet_uranus: 'assets/planet_uranus.jpg',
  planet_venus: 'assets/planet_venus.jpg',
  pluto: 'assets/pluto.jpg',
  roman: 'assets/roman.jpg',
  roman_carina: 'assets/roman_carina.jpg',
  sat_photo_f5: 'assets/sat_photo_f5.jpg',
  sat_photo_f7: 'assets/sat_photo_f7.jpg',
  sat_photo_gps3: 'assets/sat_photo_gps3.jpg',
  sat_photo_himawari9: 'assets/sat_photo_himawari9.jpg',
  sat_photo_hubble: 'assets/sat_photo_hubble.jpg',
  sat_photo_iss: 'assets/sat_photo_iss.jpg',
  sat_photo_tiangong: 'assets/sat_photo_tiangong.jpg',
  sun_sdo: 'assets/sun_sdo.jpg',
  taiwan_dem: 'assets/taiwan_dem.png',
  taiwan_orbital: 'assets/taiwan_orbital.jpg',
  taiwan_sat: 'assets/taiwan_sat.jpg',
  voyager1: 'assets/voyager1.jpg',
  voyager2: 'assets/voyager2.jpg',
  wonder_colosseum: 'assets/wonder_colosseum.jpg',
  wonder_giza: 'assets/wonder_giza.jpg',
  wonder_machu: 'assets/wonder_machu.jpg',
  wonder_taj: 'assets/wonder_taj.jpg'
};

export const REAL_PLANET_ASSET_KEY = {
  earth: 'earth_day',
  mercury: 'planet_mercury',
  venus: 'planet_venus',
  mars: 'planet_mars',
  jupiter: 'planet_jupiter',
  saturn: 'planet_saturn',
  uranus: 'planet_uranus',
  neptune: 'planet_neptune',
  moon: 'planet_moon'
};

export const SITE_PHOTO_KEY = {
  taiwan: 'photo_taiwan',
  giza: 'photo_giza',
  machu: 'photo_machu',
  taj: 'photo_taj',
  colosseum: 'photo_colosseum'
};

export const SAT_PHOTO_KEY = {
  iss: 'sat_photo_iss',
  tiangong: 'sat_photo_tiangong',
  hubble: 'sat_photo_hubble',
  f5: 'sat_photo_f5',
  f7: 'sat_photo_f7',
  gps3: 'sat_photo_gps3',
  himawari9: 'sat_photo_himawari9'
};

export const NASA_PHOTO_GALLERY = {
  planck_cmb: {
    assetKey: 'planck_cmb',
    mediaType: 'photo',
    title: 'Planck 宇宙微波背景輻射全天圖 (PIA16873)',
    tag: 'ESA / NASA PLANCK • 38 萬年餘暉',
    desc: '普朗克衛星於 2013 年發布的全天宇宙微波背景（CMB）溫度漲落圖（均溫 2.7255 K，漲落 ±100 μK），記錄大爆炸後約 38 萬年原初電漿最後散射面的密度種子。'
  },
  hudf: {
    assetKey: 'hudf',
    mediaType: 'photo',
    title: '哈伯極深空場 Hubble eXtreme Deep Field',
    tag: 'NASA / ESA HST • 132 億光年深空',
    desc: '哈伯太空望遠鏡累積 200 萬秒曝光影像，僅在天爐座微小天區即揭露約 5,500 座可追溯至宇宙誕生初期（紅移 z > 10）的遠古星系。'
  },
  m31: {
    assetKey: 'm31',
    mediaType: 'photo',
    title: '仙女座星系 Messier 31 (GALEX PIA04921)',
    tag: 'NASA GALEX • 距離 253.7 萬光年',
    desc: '本星系群質量與直徑最大成員（15.2 萬光年，約 1 兆太陽質量），正以 -110 km/s 徑向速度逼近銀河系，將於約 45 億年後交會合併。'
  },
  m33: {
    assetKey: 'm33',
    mediaType: 'photo',
    title: '三角座星系 Messier 33 (WISE PIA11970)',
    tag: 'NASA WISE • 距離 288 萬光年',
    desc: '本星系群第三大成員（SAcd 無棒螺旋星系，直徑 6.11 萬光年），盤面恆星形成率極高，包含巨型電離氫區 NGC 604。'
  },
  lmc: {
    assetKey: 'lmc',
    mediaType: 'photo',
    title: '大麥哲倫星系 Large Magellanic Cloud (ISS071E418742)',
    tag: 'NASA ISS 軌道攝影 • 距離 16.3 萬光年',
    desc: '銀河系最大衛星星系（總質量約 1.38×10¹¹ M☉），盤面傾角 34.7°，著名的蜘蛛星雲恆星育嬰室及 1987A 超新星皆位於此。'
  },
  m87: {
    assetKey: 'm87',
    mediaType: 'photo',
    title: '室女座 A 星系 M87 (Spitzer / NASA PIA23122)',
    tag: 'NASA SPITZER • 距離 5,380 萬光年',
    desc: '室女座星系團中央的巨型橢圓星系（直徑約 12 萬光年），中心擁有 65 億倍太陽質量的超大質量黑洞 M87* 並噴發 5,000 光年相對論噴流。'
  },
  alpha_centauri: {
    assetKey: 'alpha_centauri',
    mediaType: 'photo',
    title: '南門二雙星 Alpha Centauri A & B (Hubble WFPC2)',
    tag: 'NASA / ESA HST • 距離 4.366 光年',
    desc: '距離太陽最近的恆星雙星系統，A 星（1.08 M☉，G2V）與 B 星（0.91 M☉，K1V）以偏心率 0.5179、傾角 79.2° 互繞（週期 79.91 年）。'
  },
  m42: {
    assetKey: 'm42_orion',
    mediaType: 'photo',
    title: '獵戶座大星雲 Messier 42 (Hubble PIA01322)',
    tag: 'NASA / ESA HST • 距離 1,344 光年',
    desc: '距離地球最近的巨型恆星誕生區（跨距 24 光年，質量 ~2,000 M☉），核心四合星群強烈紫外輻射照亮氫氣雲與原行星盤。'
  },
  m16: {
    assetKey: 'm16_eagle',
    mediaType: 'photo',
    title: '鷹狀星雲「創生之柱」M16 (JWST NIRCam PIA25433)',
    tag: 'NASA / ESA JWST • 距離 ~5,700 光年',
    desc: '韋伯太空望遠鏡近紅外相機穿透塵埃拍攝高約 4–5 光年的分子雲柱，內部正在誕生數十顆高質量年輕原恆星。'
  },
  roman_carina: {
    assetKey: 'roman_carina',
    mediaType: 'photo',
    title: '船底座大星雲綜合區 Carina Nebula Complex (Roman 2026 首拍)',
    tag: 'NASA ROMAN WFI • 2026/12/7 首曝十億像素實測',
    desc: 'NASA 羅曼太空望遠鏡於 2026 年 12 月 7 日公開的首批實測十億像素寬視場影像！僅以 9 小時即拍下橫跨逾 19,000 平方光年的船底座恆星誕生熔爐，中央 Gum 31 電離氣泡與右下「宇宙懸崖」一覽無遺。'
  },
  sun: {
    assetKey: 'sun_sdo',
    mediaType: 'photo',
    title: '太陽極紫外日冕觀測 Solar Dynamics Observatory',
    tag: 'NASA SDO • 1.00 M☉ / 1.00 L☉',
    desc: '太陽動力學天文台實拍太陽磁場日冕環與日珥活動；表面溫度 5,772 K、質量 1.9885×10³⁰ kg 佔太陽系總質量 99.86%。'
  },
  pluto: {
    assetKey: 'pluto',
    mediaType: 'photo',
    title: '冥王星全球真彩影像 New Horizons (PIA19952)',
    tag: 'NASA / JHUAPL • 古柏帶 39.48 AU',
    desc: '新視野號於 2015 年飛掠傳回實拍圖，顯現由固態氮冰覆蓋的史普尼克平原「冥王星之心」（直徑 2,377 km，傾角 17.14°）。'
  },
  voyager1: {
    assetKey: 'voyager1',
    mediaType: 'render',
    title: '航海家一號星際探測器 Voyager 1',
    tag: 'NASA JPL 概念圖 • ~173 AU (星際介質)',
    desc: '人類飛得最遠的探測器，以 17.0 km/s 朝黃道面北側 +35.0° 航行（1977 年發射，乾重 721.9 kg），距地已逾 1 光日（259 億公里）。'
  },
  voyager2: {
    assetKey: 'voyager2',
    mediaType: 'render',
    title: '航海家二號結構圖 Voyager 2 (JPL Schematic)',
    tag: 'NASA JPL 構造概念圖 • ~143 AU (星際介質)',
    desc: '唯一造訪木、土、天、海四大巨行星的探測器，現以 15.34 km/s 朝黃道面南側 -48.0° 深入星際空間。'
  },
  parker: {
    assetKey: 'parker',
    mediaType: 'photo',
    title: '帕克太陽探測器 Parker Solar Probe (實機組裝)',
    tag: 'NASA / JHUAPL 實拍 • 近日點 0.046 AU',
    desc: '配備 11.4 cm 碳複合隔熱盾的人類最快飛行器，軌道半長軸 0.388 AU、傾角 3.4°，近日點速度達 192 km/s（約每秒從台北到高雄）。'
  },
  jwst: {
    assetKey: 'jwst',
    mediaType: 'photo',
    title: '詹姆斯・韋伯太空望遠鏡 JWST 主鏡測試',
    tag: 'NASA / ESA / CSA 實拍 • 日地 L2 點',
    desc: '由 18 片鍍金鈹六角鏡構成的 6.5 公尺主鏡與 21.2×14.2 公尺五層遮陽板（發射重約 6,161 kg），常駐距地 150 萬公里 L2 光暈軌道。'
  },
  roman: {
    assetKey: 'roman',
    mediaType: 'render',
    title: '南希・格雷絲・羅曼太空望遠鏡 (Roman Space Telescope)',
    tag: 'NASA 航太概念渲染 • 2.4 m 日地 L2 巡天旗艦',
    desc: '繼哈伯與韋伯後的 NASA 旗艦級紅外望遠鏡（2.4 m 主鏡、4,166 kg），2026 年 8 月 30 日發射進駐日地 L2 光暈軌道，搭載 3 億像素 WFI 廣角儀器（視場為哈伯 100 倍以上）與日冕儀 CGI，12 月公開首批影像。'
  },
  hubble: {
    assetKey: 'sat_photo_hubble',
    mediaType: 'photo',
    title: '哈伯太空望遠鏡 Hubble Space Telescope (STS-125)',
    tag: 'NASA / ESA 軌道實拍 • 2.4 m 主鏡 • LEO ~520 km',
    desc: '1990 年發射至今服役逾 36 年的經典太空望遠鏡，總長 13.2 公尺、太陽翼寬 12.0 公尺、質量 11.1 公噸，曾五次太空梭維修升級。'
  },
  iss: {
    assetKey: 'iss',
    mediaType: 'photo',
    title: '國際太空站 International Space Station (ISS056E201248)',
    tag: 'NASA / ISS 軌道實拍 • 全長 109 m / ~420 噸',
    desc: '低地球軌道（約 420 km、傾角 51.6°）最大載人實驗室，長 109 m × 寬 73 m，以 7.66 km/s 每 92.9 分鐘繞行地球一圈。'
  },
  moon: {
    assetKey: 'moon_real',
    mediaType: 'photo',
    title: '月球實拍與近正面測繪 Galileo / LRO (PIA00405)',
    tag: 'NASA MOON FACT SHEET • 384,400 km',
    desc: '直徑 3,474.8 km（0.272 D⊕），質量 0.0123 M⊕、體積 0.0203 V⊕；軌道偏心率 0.0549、相對黃道傾角 5.145°，公轉均速 1.022 km/s。'
  },
  geminids: {
    assetKey: 'geminids',
    mediaType: 'photo',
    title: '雙子座流星雨 Geminid Meteor Shower (2026 極大期)',
    tag: '地面天文實拍 • ZHR 120–150/時 • 3200 法厄同',
    desc: '全年最穩定且規模最大的流星雨！母天體為罕見的活躍近地小行星「(3200) 法厄同」(Phaethon, 5.8 km)，地球於每年 12 月 13–14 日穿越其塵埃帶；流星入氣速度約 35 km/s、常現明亮火流星。2026 年極大期預測於 12/14 14:00 UT（台灣 22:00）前後，逢初四眉月早落，台灣 21:30 至黎明前幾乎全夜無月害！'
  }
};

export const SUPERCLUSTERS = [
  {
    id: 0, shortName: '拉尼亞凱亞', name: '拉尼亞凱亞超星系團 (Laniakea)',
    type: '銀河系所屬超星系團 • 5.2 億光年', badge: 'LANIAKEA SC',
    ra: 16.25, dec: -60.9, distR: 0.0, nodeColor: 0x38bdf8,
    galaxyStyle: 'milkyway', galaxyName: '銀河系 (Milky Way • SBbc)',
    desc: '包含本星系群在內逾十萬座星系的引力流域（Tully et al. 2014 測得跨距約 5.2 億光年），核心指向矩尺座巨引源（RA 16h15m, Dec -60.9°）；僅此處的獵戶臂通往太陽系與地球。',
    metrics: { '尺度跨距': '5.2 億光年 (160 Mpc)', '巨引源距離': '2.2 億光年 (矩尺座)', '束縛質量': '1.0 × 10¹⁷ M☉', '代表星系': '銀河系 (SBbc)' },
    exoPalette: { oceanDeep: [0.012, 0.055, 0.145], oceanMid: [0.025, 0.125, 0.275], shallow: [0.055, 0.345, 0.455], landA: [0.09, 0.27, 0.12], landB: [0.68, 0.56, 0.40], atmo: [0.28, 0.68, 1.0] }
  },
  {
    id: 1, shortName: '室女座星系團', name: '室女座星系團 • M87 (Virgo A)',
    type: '距地 5,380 萬光年 • 65 億 M☉ 黑洞', badge: 'VIRGO M87*',
    ra: 12.514, dec: 12.391, distR: 9.2, nodeColor: 0xf59e0b,
    galaxyStyle: 'elliptical_jet', galaxyName: 'M87 巨橢圓星系 (Virgo A)',
    desc: '距銀河系最近的大型星系團（NASA/NED: RA 12h31m, Dec +12.4°，5,380 萬光年），核心巨橢圓星系 M87 中心黑洞 M87* 質量 65 億倍太陽，噴發 5,000 光年相對論噴流。',
    metrics: { '代表星系': 'M87 (E0 巨橢圓)', '中心黑洞': '6.5 × 10⁹ M☉ (EHT)', '距地球': '5,380 萬光年 (16.5 Mpc)', 'NED 座標': '12h31m, +12.4°' },
    exoPalette: { oceanDeep: [0.11, 0.04, 0.06], oceanMid: [0.22, 0.09, 0.11], shallow: [0.46, 0.24, 0.18], landA: [0.52, 0.32, 0.19], landB: [0.78, 0.58, 0.34], atmo: [1.0, 0.58, 0.26] }
  },
  {
    id: 2, shortName: '夏普力超團', name: '夏普力超星系團 (Abell 3558 / SCl 124)',
    type: '距地 6.52 億光年 • 近域最大質量匯聚', badge: 'SHAPLEY SCL124',
    ra: 13.466, dec: -31.49, distR: 22.4, nodeColor: 0xf472b6,
    galaxyStyle: 'cd_supergiant', galaxyName: 'ESO 444-46 (cD 超巨橢圓)',
    desc: '位於半人馬座方向巨引源後方（NASA/NED: RA 13h28m, Dec -31.5°，距地 6.52 億光年，z=0.046），由逾 25 個阿貝爾星系團匯聚而成，中央由超巨 cD 橢圓星系 ESO 444-46 主導。',
    metrics: { '距離 / 紅移': '6.52 億光年 (z=0.046)', '中央星系': 'ESO 444-46 (cD)', '核心質量': '1.3 × 10¹⁶ M☉', 'NED 座標': '13h28m, -31.5°' },
    exoPalette: { oceanDeep: [0.06, 0.02, 0.16], oceanMid: [0.14, 0.06, 0.30], shallow: [0.35, 0.18, 0.52], landA: [0.36, 0.18, 0.34], landB: [0.72, 0.42, 0.52], atmo: [0.85, 0.44, 0.96] }
  },
  {
    id: 3, shortName: '英仙-雙魚', name: '英仙-雙魚超星系團 (Abell 426 / SCl 40)',
    type: '距地 2.40 億光年 • 活躍西佛星系', badge: 'PERSEUS A426',
    ra: 3.330, dec: 41.512, distR: 14.5, nodeColor: 0x34d399,
    galaxyStyle: 'seyfert_filament', galaxyName: 'NGC 1275 (Perseus A)',
    desc: '位於與室女座相對天區的北天巨型纖維結構（NASA/NED: RA 03h20m, Dec +41.5°，距地 2.40 億光年，z=0.0179），中央西佛活躍星系 NGC 1275 浸泡於錢卓拉 X 射線高溫氣體暈中。',
    metrics: { '距離 / 紅移': '2.40 億光年 (z=0.0179)', '中央星系': 'NGC 1275 (Seyfert 1.5)', '星系數量': '>1,000 座', 'NED 座標': '03h20m, +41.5°' },
    exoPalette: { oceanDeep: [0.01, 0.10, 0.12], oceanMid: [0.02, 0.24, 0.26], shallow: [0.08, 0.52, 0.48], landA: [0.10, 0.36, 0.28], landB: [0.42, 0.62, 0.52], atmo: [0.22, 0.92, 0.74] }
  },
  {
    id: 4, shortName: '后髮座超團', name: '后髮座超星系團 (Abell 1656 / SCl 117)',
    type: '距地 3.21 億光年 • 210 億 M☉ 黑洞', badge: 'COMA A1656',
    ra: 12.997, dec: 27.97, distR: 17.5, nodeColor: 0xa78bfa,
    galaxyStyle: 'coma_dual', galaxyName: 'NGC 4889 & NGC 4874',
    desc: '位於銀河北極附近的經典星系團（NASA/NED: RA 13h00m, Dec +28.0°，距地 3.21 億光年），1933 年茲威基首度推論暗物質處，由雙巨橢圓星系 NGC 4889（210 億 M☉ 黑洞）與 NGC 4874 主導。',
    metrics: { '距離 / 紅移': '3.21 億光年 (z=0.0231)', '最大黑洞': '2.1 × 10¹⁰ M☉ (NGC 4889)', '代表星系': 'NGC 4889 / 4874', 'NED 座標': '13h00m, +28.0°' },
    exoPalette: { oceanDeep: [0.02, 0.06, 0.18], oceanMid: [0.06, 0.15, 0.36], shallow: [0.18, 0.38, 0.62], landA: [0.28, 0.34, 0.44], landB: [0.68, 0.72, 0.80], atmo: [0.58, 0.74, 1.0] }
  }
];

export const SOLAR_SYSTEM_DATA = [
  {
    poiIdx: 0, key: 'earth', name: '地球 Earth', shortName: '地球', type: '類地宜居行星 • 基準亮度 1.00×',
    desc: '太陽系第三顆行星與唯一已知孕育生命的天體（NASA 實測赤道直徑 12,756 km、質量 5.972×10²⁴ kg、體積 1.083×10¹² km³、平均密度 5.514 g/cm³）。位於黃道基準面（傾角 0°），以平均 29.78 km/s 公轉（恆星年 365.256 天）、自轉週期 23.9345 小時、軸傾角 23.44° 造就四季更迭；強大偶極磁場與氮氧大氣（78% N₂、21% O₂）保護液態海洋，在 1.000 AU 接收 1,361 W/m² 太陽常數照度。',
    au: 1.000, aVis: 9.6, e: 0.0167, inc: 0.00, asc: 0.0, peri: 102.9, L0: 100.464, varpi: 102.947, obliq: 23.44, periodDays: 365.256, rotHours: 23.9345, rad: 0.56,
    massEarth: 1.000, volEarth: 1.000, diamKm: 12756, orbVelKms: 29.78, escVelKms: 11.19,
    relFlux: 1.00, fluxWm2: '1,361 W/m²', visBrightness: 1.05, moonsCount: 1,
    l4Palette: { oceanDeep: [0.012, 0.055, 0.145], oceanMid: [0.025, 0.125, 0.275], shallow: [0.055, 0.345, 0.455], landA: [0.09, 0.27, 0.12], landB: [0.68, 0.56, 0.40], atmo: [0.28, 0.68, 1.0] },
    metrics: { '質量 / 體積': '1.00 M⊕ / 1.00 V⊕', '直徑 / 逃逸': '12,756 km / 11.2 km/s', '公轉 / 速度': '365.26 天 / 29.78 km/s', '相對亮度': '1.00× (1,361 W/m²)' }
  },
  {
    poiIdx: 1, key: 'mercury', name: '水星 Mercury', shortName: '水星', type: '最內側類地星 • 強日照 6.67×',
    desc: '距離太陽最近且體積質量最小的行星（NASA MESSENGER 實測直徑 4,879 km、質量 3.301×10²³ kg = 0.0553 M⊕、體積 0.056 V⊕、金屬核心佔半徑 85%，無任何天然衛星）。軌道離心率達 0.2056、傾角 7.00°，公轉平均速度高達 47.36 km/s（87.97 天一圈），近日點速度為遠日點的 1.52 倍；採 3:2 自轉公轉軌道共振（恆星自轉 58.65 天），幾乎無大氣，日照強度為地球的 6.67 倍（9,083 W/m²），晝夜溫差逾 600°C。',
    au: 0.387, aVis: 5.2, e: 0.2056, inc: 7.00, asc: 48.3, peri: 29.1, L0: 252.251, varpi: 77.456, obliq: 0.03, periodDays: 87.969, rotHours: 1407.6, rad: 0.32,
    massEarth: 0.0553, volEarth: 0.0562, diamKm: 4879, orbVelKms: 47.36, escVelKms: 4.25,
    relFlux: 6.67, fluxWm2: '9,083 W/m²', visBrightness: 2.15, moonsCount: 0,
    l4Palette: { oceanDeep: [0.22, 0.21, 0.20], oceanMid: [0.34, 0.33, 0.31], shallow: [0.44, 0.42, 0.40], landA: [0.46, 0.44, 0.42], landB: [0.64, 0.62, 0.58], atmo: [0.75, 0.72, 0.68] },
    metrics: { '質量 / 體積': '0.055 M⊕ / 0.056 V⊕', '直徑 / 衛星': '4,879 km / 0 顆衛星', '公轉 / 速度': '87.97 天 / 47.36 km/s', '相對亮度': '6.67× (9,083 W/m²)' }
  },
  {
    poiIdx: 2, key: 'venus', name: '金星 Venus', shortName: '金星', type: '逆向自轉類地星 • 日照 1.91×',
    desc: '體積與質量最接近地球的「姊妹星」（NASA Magellan 雷達測繪直徑 12,104 km、質量 4.867×10²⁴ kg = 0.815 M⊕、體積 0.857 V⊕，無任何天然衛星）。擁有 92 大氣壓濃密 CO₂（96.5%）與硫酸雲層，失控溫室效應使地表均溫高達 464°C（足以熔化鉛）。自轉軸傾角 177.36° 呈極緩慢逆向自轉（-243.02 地球日，長於其 224.70 天公轉週期），平均公轉速度 35.02 km/s；0.723 AU 處太陽照度達地球 1.91 倍（2,601 W/m²）。',
    au: 0.723, aVis: 7.2, e: 0.0068, inc: 3.39, asc: 76.7, peri: 54.9, L0: 181.980, varpi: 131.533, obliq: 177.36, periodDays: 224.701, rotHours: -5832.5, rad: 0.48,
    massEarth: 0.815, volEarth: 0.857, diamKm: 12104, orbVelKms: 35.02, escVelKms: 10.36,
    relFlux: 1.91, fluxWm2: '2,601 W/m²', visBrightness: 1.55, moonsCount: 0,
    l4Palette: { oceanDeep: [0.65, 0.48, 0.24], oceanMid: [0.78, 0.62, 0.36], shallow: [0.88, 0.76, 0.52], landA: [0.82, 0.66, 0.38], landB: [0.94, 0.84, 0.62], atmo: [0.98, 0.82, 0.48] },
    metrics: { '質量 / 體積': '0.815 M⊕ / 0.857 V⊕', '直徑 / 衛星': '12,104 km / 0 顆衛星', '公轉 / 速度': '224.7 天 / 35.02 km/s', '相對亮度': '1.91× (2,601 W/m²)' }
  },
  {
    poiIdx: 3, key: 'mars', name: '火星 Mars', shortName: '火星', type: '紅色類地行星 • 日照 0.43×',
    desc: '地表覆蓋氧化鐵塵埃的紅色類地行星（NASA Viking / MRO / Perseverance 實測直徑 6,792 km、質量 6.417×10²³ kg = 0.107 M⊕、體積 0.151 V⊕），擁有太陽系最高火山「奧林帕斯山（高 21.9 km）」與長逾 4,000 公里的水手號峽谷，並有火衛一（Phobos）與火衛二（Deimos）兩顆小型不規則衛星。自轉週期 24.62 小時與軸傾角 25.19° 極近似地球，以 24.07 km/s 公轉（686.98 天一圈）；1.524 AU 處日照降至地球的 43%（586 W/m²），稀薄 CO₂ 大氣壓僅地球 0.6%。',
    au: 1.524, aVis: 12.2, e: 0.0934, inc: 1.85, asc: 49.6, peri: 286.5, L0: 355.453, varpi: 336.041, obliq: 25.19, periodDays: 686.980, rotHours: 24.6229, rad: 0.40,
    massEarth: 0.107, volEarth: 0.151, diamKm: 6792, orbVelKms: 24.07, escVelKms: 5.03,
    relFlux: 0.43, fluxWm2: '586 W/m²', visBrightness: 0.78, moonsCount: 2,
    primaryMoon: { name: '火衛一 Phobos', diamKm: 22.2, distKm: 9376, periodDays: 0.3189, incDeg: 1.09, e: 0.0151, visRadius: 0.36, color: 0xa89f91, desc: '太陽系距母行星最近的大型不規則衛星（平均直徑 22.2 km），軌道距離火星中心僅 9,376 km，每 7.66 小時繞行一圈（比火星自轉還快）。' },
    l4Palette: { oceanDeep: [0.36, 0.14, 0.08], oceanMid: [0.54, 0.22, 0.12], shallow: [0.68, 0.32, 0.18], landA: [0.62, 0.28, 0.15], landB: [0.82, 0.48, 0.28], atmo: [0.92, 0.54, 0.36] },
    metrics: { '質量 / 體積': '0.107 M⊕ / 0.151 V⊕', '直徑 / 逃逸': '6,792 km / 5.03 km/s', '公轉 / 速度': '687.0 天 / 24.07 km/s', '相對亮度': '0.43× (586 W/m²)' }
  },
  {
    poiIdx: 4, key: 'jupiter', name: '木星 Jupiter', shortName: '木星', type: '氣態巨行星 • 弱日照 0.037×',
    desc: '太陽系質量與體積最大的氣態巨行星（NASA Cassini / Juno 實測赤道直徑 142,984 km、質量 1.898×10²⁷ kg = 317.8 M⊕、體積達地球 1,321 倍，質量超過其餘七大行星總和的 2.5 倍）。自轉僅 9.925 小時（全太陽系最快，比地球快 2.41 倍），高速噴流形成氨冰雲帶與持續逾三百年的反氣旋「大紅斑」；擁有 95 顆已知衛星（含伽利略四大衛星），在 5.204 AU 以 13.07 km/s 公轉（11.86 年一圈），日照僅地球 3.7%（50.3 W/m²）。',
    au: 5.204, aVis: 16.5, e: 0.0489, inc: 1.30, asc: 100.5, peri: 273.9, L0: 34.404, varpi: 14.754, obliq: 3.13, periodDays: 4332.589, rotHours: 9.9250, rad: 1.28,
    massEarth: 317.8, volEarth: 1321.0, diamKm: 142984, orbVelKms: 13.07, escVelKms: 59.5,
    relFlux: 0.037, fluxWm2: '50.3 W/m²', visBrightness: 0.48, moonsCount: 95,
    primaryMoon: { name: '木衛三 Ganymede', diamKm: 5268, distKm: 1070400, periodDays: 7.155, incDeg: 0.20, e: 0.0013, visRadius: 0.92, color: 0xc2b29b, desc: '太陽系體積最大衛星（直徑 5,268 km，比水星還大！），伽利略四大衛星之一並擁有自身內禀磁場與地下鹽水海洋。' },
    l4Palette: { oceanDeep: [0.46, 0.30, 0.20], oceanMid: [0.66, 0.50, 0.38], shallow: [0.82, 0.72, 0.58], landA: [0.74, 0.54, 0.38], landB: [0.88, 0.78, 0.66], atmo: [0.86, 0.72, 0.56] },
    metrics: { '質量 / 體積': '317.8 M⊕ / 1,321 V⊕', '直徑 / 逃逸': '142,984 km / 59.5 km/s', '公轉 / 速度': '11.86 年 / 13.07 km/s', '相對亮度': '0.037× (50.3 W/m²)' }
  },
  {
    poiIdx: 5, key: 'saturn', name: '土星 Saturn', shortName: '土星', type: '環狀巨行星 • 微光 0.011×',
    desc: '以壯麗冰晶行星環與卡西尼環縫聞名的氣態巨行星（NASA Cassini 實測赤道直徑 120,536 km、質量 5.683×10²⁶ kg = 95.16 M⊕、體積 763.6 V⊕、平均密度 0.687 g/cm³ 低於液態水）。主環（A/B/C 環）跨距外徑達 27.4 萬公里、實際徑向寬約 6.2 萬公里（由 74,500 km 延伸至 136,775 km），但平均厚度僅 10–100 公尺；擁有 274 顆已確認衛星（含具濃厚氮氣與液態甲烷湖的泰坦星與噴發冰泉的恩克拉多斯）。自轉 10.656 小時、軸傾角 26.73°，在 9.582 AU 以 9.68 km/s 公轉（29.46 年一圈），日照僅地球 1.1%（14.8 W/m²）。',
    au: 9.582, aVis: 20.8, e: 0.0565, inc: 2.49, asc: 113.7, peri: 338.7, L0: 49.944, varpi: 92.432, obliq: 26.73, periodDays: 10759.22, rotHours: 10.656, rad: 1.06, ring: 'saturn',
    massEarth: 95.16, volEarth: 763.6, diamKm: 120536, orbVelKms: 9.68, escVelKms: 35.5,
    relFlux: 0.011, fluxWm2: '14.8 W/m²', visBrightness: 0.36, moonsCount: 274,
    primaryMoon: { name: '土衛六 Titan (泰坦)', diamKm: 5149.5, distKm: 1221870, periodDays: 15.945, incDeg: 0.35, e: 0.0288, visRadius: 0.90, color: 0xe6b86a, desc: '土星最大衛星（直徑 5,150 km），擁有太陽系衛星中唯一濃厚的 1.45 大氣壓氮甲烷大氣與地表液態碳氫化合物湖泊。' },
    l4Palette: { oceanDeep: [0.54, 0.46, 0.32], oceanMid: [0.72, 0.64, 0.48], shallow: [0.86, 0.78, 0.62], landA: [0.78, 0.68, 0.50], landB: [0.90, 0.84, 0.68], atmo: [0.90, 0.80, 0.58] },
    metrics: { '質量 / 體積': '95.2 M⊕ / 764 V⊕', '直徑 / 逃逸': '120,536 km / 35.5 km/s', '公轉 / 速度': '29.46 年 / 9.68 km/s', '相對亮度': '0.011× (14.8 W/m²)' }
  },
  {
    poiIdx: 6, key: 'uranus', name: '天王星 Uranus', shortName: '天王星', type: '橫躺冰巨星 • 微光 0.0027×',
    desc: '第一顆由望遠鏡發現的行星（NASA Voyager 2 實測赤道直徑 51,118 km、質量 8.681×10²⁵ kg = 14.54 M⊕、體積 63.1 V⊕），內部由水、氨與甲烷高壓冰幔構成，大氣甲烷吸收紅光呈現淡青色，並擁有 28 顆已知衛星。最獨特之處在於自轉軸傾角達 97.77° 幾乎橫躺於公轉軌道面上逆向滾動（-17.24 小時），造成南北極各長達 42 年的極晝與極夜；在 19.201 AU 以 6.80 km/s 公轉（84.02 年一圈），日照僅地球 0.27%（3.69 W/m²）。',
    au: 19.201, aVis: 24.4, e: 0.0457, inc: 0.77, asc: 74.0, peri: 96.9, L0: 313.232, varpi: 170.964, obliq: 97.77, periodDays: 30688.5, rotHours: -17.24, rad: 0.72, ring: 'uranus',
    massEarth: 14.54, volEarth: 63.08, diamKm: 51118, orbVelKms: 6.80, escVelKms: 21.3,
    relFlux: 0.0027, fluxWm2: '3.69 W/m²', visBrightness: 0.26, moonsCount: 28,
    primaryMoon: { name: '天衛三 Titania', diamKm: 1577, distKm: 435910, periodDays: 8.706, incDeg: 0.34, e: 0.0011, visRadius: 0.58, color: 0xb9ccd6, desc: '天王星最大衛星（直徑 1,577 km），表面布滿數千公里長的冰岩斷層峽谷，公轉面跟隨天王星 97.77° 橫躺赤道。' },
    l4Palette: { oceanDeep: [0.22, 0.56, 0.64], oceanMid: [0.36, 0.72, 0.80], shallow: [0.58, 0.86, 0.92], landA: [0.46, 0.78, 0.86], landB: [0.74, 0.92, 0.96], atmo: [0.56, 0.88, 0.96] },
    metrics: { '質量 / 體積': '14.5 M⊕ / 63.1 V⊕', '直徑 / 逃逸': '51,118 km / 21.3 km/s', '公轉 / 速度': '84.02 年 / 6.80 km/s', '相對亮度': '0.0027× (3.69 W/m²)' }
  },
  {
    poiIdx: 7, key: 'neptune', name: '海王星 Neptune', shortName: '海王星', type: '最外側冰巨星 • 極暗 0.0011×',
    desc: '太陽系最外側的大行星，1846 年由軌道攝動數學預測而發現（NASA Voyager 2 實測赤道直徑 49,528 km、質量 1.024×10²⁶ kg = 17.15 M⊕、體積 57.7 V⊕）。雖然距日達 30.047 AU（日照僅地球千分之一，1.51 W/m²），但內部釋放熱量高達吸收陽光的 2.6 倍，驅動時速逾 2,100 公里的太陽系最強超音速風暴；自轉 16.11 小時、以 5.43 km/s 緩慢公轉（164.79 年一圈），擁有 16 顆已知衛星，最大衛星海衛一為逆行捕獲的古柏帶天體。',
    au: 30.047, aVis: 27.6, e: 0.0113, inc: 1.77, asc: 131.8, peri: 273.2, L0: 304.880, varpi: 44.971, obliq: 28.32, periodDays: 60195.0, rotHours: 16.11, rad: 0.70,
    massEarth: 17.15, volEarth: 57.74, diamKm: 49528, orbVelKms: 5.43, escVelKms: 23.5,
    relFlux: 0.0011, fluxWm2: '1.51 W/m²', visBrightness: 0.20, moonsCount: 16,
    primaryMoon: { name: '海衛一 Triton (逆行)', diamKm: 2707, distKm: 354759, periodDays: -5.877, incDeg: 156.8, e: 0.000016, visRadius: 0.78, color: 0xd8d0dc, desc: '海王星最大衛星（直徑 2,707 km），採 156.8° 高傾角逆行公轉，為被海王星引力捕獲的古柏帶矮行星天體並具活性氮冰噴泉。' },
    l4Palette: { oceanDeep: [0.06, 0.16, 0.44], oceanMid: [0.12, 0.28, 0.68], shallow: [0.24, 0.46, 0.88], landA: [0.18, 0.36, 0.78], landB: [0.44, 0.64, 0.94], atmo: [0.32, 0.58, 1.0] },
    metrics: { '質量 / 體積': '17.1 M⊕ / 57.7 V⊕', '直徑 / 逃逸': '49,528 km / 23.5 km/s', '公轉 / 速度': '164.8 年 / 5.43 km/s', '相對亮度': '0.0011× (1.51 W/m²)' }
  },
  {
    poiIdx: 8, key: 'pluto', name: '冥王星 Pluto', shortName: '冥王星', type: '古柏帶矮行星 • 傾角 17.14°',
    desc: '古柏帶已知體積最大矮行星（NASA New Horizons 2015 年飛掠實測直徑 2,377 km、質量 1.303×10²² kg = 0.00218 M⊕、體積 0.0065 V⊕）。軌道高度橢圓且傾斜（a = 39.482 AU、e = 0.2488、傾角 17.14°），247.94 年公轉一圈，均速 4.67 km/s；擁有最大衛星凱倫（直徑逾冥王星一半）與史普尼克平原氮冰「心形」盆地，39.5 AU 處日照僅地球 0.064%（0.87 W/m²）。',
    au: 39.482, aVis: 31.2, e: 0.2488, inc: 17.14, asc: 110.30, peri: 113.83, L0: 238.929, varpi: 224.067, obliq: 122.53, periodDays: 90560.0, rotHours: -153.29, rad: 0.26,
    massEarth: 0.00218, volEarth: 0.0065, diamKm: 2377, orbVelKms: 4.67, escVelKms: 1.21,
    relFlux: 0.00064, fluxWm2: '0.87 W/m²', visBrightness: 0.16, photoKey: 'pluto', moonsCount: 5,
    primaryMoon: { name: '冥衛一 Charon (凱倫)', diamKm: 1212, distKm: 19591, periodDays: 6.387, incDeg: 0.08, e: 0.0002, visRadius: 0.96, color: 0xbeb5ae, desc: '直徑達冥王星一半以上（1,212 km）的雙星級伴星，兩者質量中心甚至落在冥王星表面之外，彼此永久潮汐雙鎖定。' },
    l4Palette: { oceanDeep: [0.36, 0.26, 0.22], oceanMid: [0.58, 0.44, 0.36], shallow: [0.80, 0.68, 0.56], landA: [0.64, 0.46, 0.36], landB: [0.92, 0.86, 0.78], atmo: [0.58, 0.76, 0.96] },
    metrics: { '質量 / 體積': '0.0022 M⊕ / 0.0065 V⊕', '直徑 / 傾角': '2,377 km / 17.14°', '公轉 / 速度': '247.9 年 / 4.67 km/s', '相對亮度': '0.00064× (0.87 W/m²)' }
  }
];

export const ZODIAC_CONSTELLATIONS = [
  {
    id: 'aries', idx: 0, symbol: '♈', zh: '白羊座', en: 'Aries', dates: '3/21–4/19', lonStart: 0, lonEnd: 30,
    bestSeason: '秋季（11–12 月子夜）', brightest: '婁宿三 Hamal (2.0 等)',
    desc: '黃道十二宮之首，春分點傳統象徵星座；主星婁宿三為距地 66 光年的橘色巨星，秋季夜空高懸北天。',
    stars: [
      { n: 'Hamal 婁宿三', ra: 2.120, dec: 23.46, mag: 2.00, k: 4480 },
      { n: 'Sheratan 婁宿一', ra: 1.911, dec: 20.81, mag: 2.64, k: 8900 },
      { n: 'Mesarthim 婁宿二', ra: 1.892, dec: 19.29, mag: 3.88, k: 10500 },
      { n: '41 Ari 胃宿三', ra: 2.833, dec: 27.26, mag: 3.63, k: 11800 },
      { n: 'Botein 天陰四', ra: 3.194, dec: 19.73, mag: 4.35, k: 4800 }
    ],
    edges: [[2,1],[1,0],[0,3],[3,4]]
  },
  {
    id: 'taurus', idx: 1, symbol: '♉', zh: '金牛座', en: 'Taurus', dates: '4/20–5/20', lonStart: 30, lonEnd: 60,
    bestSeason: '冬季（12–1 月子夜）', brightest: '畢宿五 Aldebaran (0.85 等)',
    desc: '冬季星空代表星座，包含橘紅巨星畢宿五、V 字形畢宿星團、昴宿星團（七姊妹）及 1054 年超新星遺跡蟹狀星雲 M1。',
    stars: [
      { n: 'Aldebaran 畢宿五', ra: 4.599, dec: 16.51, mag: 0.85, k: 3910 },
      { n: 'Elnath 五車五', ra: 5.438, dec: 28.61, mag: 1.65, k: 13600 },
      { n: 'Alcyone 昴宿六', ra: 3.791, dec: 24.11, mag: 2.87, k: 12300 },
      { n: 'Zeta Tau 天關', ra: 5.627, dec: 21.14, mag: 3.00, k: 19000 },
      { n: 'Ain 畢宿一', ra: 4.477, dec: 19.18, mag: 3.53, k: 4900 },
      { n: 'Hyadum I 畢宿四', ra: 4.330, dec: 15.63, mag: 3.65, k: 4950 },
      { n: 'Lambda Tau 畢宿八', ra: 4.011, dec: 12.49, mag: 3.47, k: 18500 }
    ],
    edges: [[1,4],[4,5],[5,0],[0,3],[5,6],[4,2]]
  },
  {
    id: 'gemini', idx: 2, symbol: '♊', zh: '雙子座', en: 'Gemini', dates: '5/21–6/21', lonStart: 60, lonEnd: 90,
    bestSeason: '冬季（1–2 月子夜）', brightest: '北河三 Pollux (1.14 等)',
    desc: '冬季銀河旁的雙生子星座，北河二（六合星系統）與北河三（帶系外行星的橘巨星）並列，為雙子座流星雨輻射點。',
    stars: [
      { n: 'Pollux 北河三', ra: 7.755, dec: 28.03, mag: 1.14, k: 4666 },
      { n: 'Castor 北河二', ra: 7.577, dec: 31.89, mag: 1.58, k: 10200 },
      { n: 'Alhena 井宿三', ra: 6.629, dec: 16.40, mag: 1.93, k: 9260 },
      { n: 'Tejat 井宿一', ra: 6.383, dec: 22.51, mag: 2.88, k: 3770 },
      { n: 'Mebsuta 井宿五', ra: 6.732, dec: 25.13, mag: 2.98, k: 4660 },
      { n: 'Wasat 天樽二', ra: 7.335, dec: 21.98, mag: 3.53, k: 6900 },
      { n: 'Mekbuda 井宿七', ra: 7.068, dec: 20.57, mag: 3.79, k: 5700 },
      { n: 'Xi Gem 井宿四', ra: 6.755, dec: 12.90, mag: 3.35, k: 6500 }
    ],
    edges: [[1,0],[1,4],[4,3],[0,5],[5,6],[6,2],[5,7]]
  },
  {
    id: 'cancer', idx: 3, symbol: '♋', zh: '巨蟹座', en: 'Cancer', dates: '6/22–7/22', lonStart: 90, lonEnd: 120,
    bestSeason: '春季（2–3 月子夜）', brightest: '柳宿增十 Al Tarf (3.52 等)',
    desc: '黃道上星等較暗卻深藏瑰寶的倒 Y 形星座，中央擁有肉眼可見的著名疏散星團「鬼宿星團（蜂巢星團 M44）」。',
    stars: [
      { n: 'Al Tarf 柳宿增十', ra: 8.275, dec: 9.19, mag: 3.52, k: 4040 },
      { n: 'Asellus Australis 鬼宿四', ra: 8.745, dec: 18.15, mag: 3.94, k: 4640 },
      { n: 'Asellus Borealis 鬼宿三', ra: 8.721, dec: 21.47, mag: 4.66, k: 9400 },
      { n: 'Iota Cnc 軒轅七', ra: 8.778, dec: 28.76, mag: 4.02, k: 5030 },
      { n: 'Acubens 柳宿增三', ra: 8.975, dec: 11.86, mag: 4.25, k: 8200 }
    ],
    edges: [[3,2],[2,1],[1,0],[1,4]]
  },
  {
    id: 'leo', idx: 4, symbol: '♌', zh: '獅子座', en: 'Leo', dates: '7/23–8/22', lonStart: 120, lonEnd: 150,
    bestSeason: '春季（3–4 月子夜）', brightest: '軒轅十四 Regulus (1.35 等)',
    desc: '春季夜空最具辨識度的王者星座，以「鐮刀」星群勾勒獅頭，主星軒轅十四緊貼黃道面並以高速自轉成扁球形。',
    stars: [
      { n: 'Regulus 軒轅十四', ra: 10.140, dec: 11.97, mag: 1.35, k: 12460 },
      { n: 'Denebola 五帝座一', ra: 11.818, dec: 14.57, mag: 2.14, k: 8500 },
      { n: 'Algieba 軒轅十二', ra: 10.333, dec: 19.84, mag: 2.08, k: 4470 },
      { n: 'Zosma 西上相', ra: 11.235, dec: 20.52, mag: 2.56, k: 8300 },
      { n: 'Chertan 西次相', ra: 11.237, dec: 15.43, mag: 3.33, k: 9350 },
      { n: 'Eta Leo 軒轅十三', ra: 10.122, dec: 16.76, mag: 3.52, k: 9600 },
      { n: 'Adhafera 軒轅十一', ra: 10.278, dec: 23.42, mag: 3.44, k: 6800 },
      { n: 'Rasalas 軒轅十', ra: 9.879, dec: 26.01, mag: 3.88, k: 4460 },
      { n: 'Algenubi 軒轅九', ra: 9.764, dec: 23.77, mag: 2.98, k: 5300 }
    ],
    edges: [[8,7],[7,6],[6,2],[2,5],[5,0],[2,3],[3,1],[1,4],[4,0],[3,4]]
  },
  {
    id: 'virgo', idx: 5, symbol: '♍', zh: '室女座', en: 'Virgo', dates: '8/23–9/22', lonStart: 150, lonEnd: 180,
    bestSeason: '春季（4–5 月子夜）', brightest: '角宿一 Spica (0.97 等)',
    desc: '全天面積第二大星座，藍白亮星角宿一為春季大三角頂點；天區內坐落龐大的室女座星系團（含 M87 超大質量黑洞）。',
    stars: [
      { n: 'Spica 角宿一', ra: 13.420, dec: -11.16, mag: 0.97, k: 22400 },
      { n: 'Porrima 太微左垣二', ra: 12.694, dec: -1.45, mag: 2.74, k: 7100 },
      { n: 'Vindemiatrix 東次將', ra: 13.036, dec: 10.96, mag: 2.83, k: 5080 },
      { n: 'Heze 角宿二', ra: 13.578, dec: -0.60, mag: 3.37, k: 8250 },
      { n: 'Auva 東上相', ra: 12.927, dec: 3.40, mag: 3.38, k: 3650 },
      { n: 'Zavijava 右執法', ra: 11.845, dec: 1.76, mag: 3.61, k: 6130 },
      { n: 'Zaniah 左執法', ra: 12.332, dec: -0.67, mag: 3.89, k: 9300 },
      { n: 'Syrma 亢宿二', ra: 14.268, dec: -6.00, mag: 4.08, k: 6250 }
    ],
    edges: [[5,6],[6,1],[1,4],[4,2],[1,0],[0,3],[3,4],[3,7]]
  },
  {
    id: 'libra', idx: 6, symbol: '♎', zh: '天秤座', en: 'Libra', dates: '9/23–10/23', lonStart: 180, lonEnd: 210,
    bestSeason: '春夏交際（5–6 月子夜）', brightest: '氐宿四 Zubeneschamali (2.61 等)',
    desc: '黃道上唯一以器物命名的星座，秋分點曾位於此；主星氐宿四為肉眼罕見帶有微青色澤的 B8 藍白主序星。',
    stars: [
      { n: 'Zubeneschamali 氐宿四', ra: 15.283, dec: -9.38, mag: 2.61, k: 12300 },
      { n: 'Zubenelgenubi 氐宿一', ra: 14.848, dec: -16.04, mag: 2.75, k: 8400 },
      { n: 'Brachium 折威七', ra: 15.068, dec: -25.28, mag: 3.29, k: 3600 },
      { n: 'Zubenelhakrabi 氐宿三', ra: 15.592, dec: -14.79, mag: 3.91, k: 4820 },
      { n: 'Upsilon Lib 天輻一', ra: 15.617, dec: -28.14, mag: 3.60, k: 4150 }
    ],
    edges: [[1,0],[0,3],[3,1],[1,2],[3,4]]
  },
  {
    id: 'scorpius', idx: 7, symbol: '♏', zh: '天蠍座', en: 'Scorpius', dates: '10/24–11/22', lonStart: 210, lonEnd: 240,
    bestSeason: '夏季（6–7 月子夜）', brightest: '心宿二 Antares (0.96 等)',
    desc: '夏季南天最壯麗的 J 形星座，核心紅超巨星「心宿二（大火）」半徑約太陽 680 倍，尾鉤直指銀河系中心方向。',
    stars: [
      { n: 'Antares 心宿二', ra: 16.490, dec: -26.43, mag: 0.96, k: 3660 },
      { n: 'Shaula 尾宿八', ra: 17.560, dec: -37.10, mag: 1.63, k: 25000 },
      { n: 'Sargas 尾宿五', ra: 17.622, dec: -43.00, mag: 1.87, k: 7270 },
      { n: 'Dschubba 房宿三', ra: 16.006, dec: -22.62, mag: 2.32, k: 27400 },
      { n: 'Graffias 房宿四', ra: 16.091, dec: -19.81, mag: 2.62, k: 28000 },
      { n: 'Pi Sco 房宿一', ra: 15.981, dec: -26.11, mag: 2.89, k: 25000 },
      { n: 'Larawag 尾宿二', ra: 16.836, dec: -34.29, mag: 2.29, k: 4560 },
      { n: 'Zeta Sco 尾宿三', ra: 16.909, dec: -42.36, mag: 3.62, k: 4000 },
      { n: 'Kappa Sco 尾宿七', ra: 17.708, dec: -39.03, mag: 2.41, k: 23400 },
      { n: 'Tau Sco 心宿三', ra: 16.598, dec: -28.22, mag: 2.82, k: 31400 }
    ],
    edges: [[4,3],[5,3],[3,0],[0,9],[9,6],[6,7],[7,2],[2,8],[8,1]]
  },
  {
    id: 'sagittarius', idx: 8, symbol: '♐', zh: '人馬座', en: 'Sagittarius', dates: '11/23–12/21', lonStart: 240, lonEnd: 270,
    bestSeason: '夏季（7–8 月子夜）', brightest: '箕宿三 Kaus Australis (1.85 等)',
    desc: '銀河系中心「人馬座 A* 超大質量黑洞」所在天區！以經典「南斗茶壺」星群聞名，壺嘴正對銀河最濃密銀心塵埃帶。',
    stars: [
      { n: 'Kaus Australis 箕宿三', ra: 18.403, dec: -34.38, mag: 1.85, k: 9960 },
      { n: 'Nunki 斗宿四', ra: 18.921, dec: -26.30, mag: 2.05, k: 18900 },
      { n: 'Ascella 斗宿六', ra: 19.043, dec: -29.88, mag: 2.60, k: 9000 },
      { n: 'Kaus Media 箕宿二', ra: 18.350, dec: -29.83, mag: 2.70, k: 4300 },
      { n: 'Kaus Borealis 斗宿二', ra: 18.466, dec: -25.42, mag: 2.81, k: 4770 },
      { n: 'Alnasl 箕宿一', ra: 18.097, dec: -30.42, mag: 2.99, k: 4760 },
      { n: 'Phi Sgr 斗宿一', ra: 18.761, dec: -26.99, mag: 3.17, k: 15000 },
      { n: 'Tau Sgr 斗宿五', ra: 19.115, dec: -27.67, mag: 3.32, k: 4460 }
    ],
    edges: [[5,3],[3,0],[0,2],[2,7],[7,1],[1,6],[6,4],[4,3],[5,0],[3,6],[6,2]]
  },
  {
    id: 'capricornus', idx: 9, symbol: '♑', zh: '摩羯座', en: 'Capricornus', dates: '12/22–1/19', lonStart: 270, lonEnd: 300,
    bestSeason: '夏秋交際（8–9 月子夜）', brightest: '壘壁陣四 Deneb Algedi (2.87 等)',
    desc: '形似倒三角形海山羊的南天黃道星座，冬至點傳統歸屬此宮（南回歸線 Tropic of Capricorn 亦得名於此）；1846 年海王星曾於此天區被發現。',
    stars: [
      { n: 'Deneb Algedi 壘壁陣四', ra: 21.784, dec: -16.13, mag: 2.87, k: 7300 },
      { n: 'Dabih 牛宿一', ra: 20.350, dec: -14.78, mag: 3.08, k: 4900 },
      { n: 'Algedi 牛宿二', ra: 20.301, dec: -12.54, mag: 3.57, k: 4950 },
      { n: 'Nashira 壘壁陣三', ra: 21.668, dec: -16.66, mag: 3.68, k: 7500 },
      { n: 'Zeta Cap 燕', ra: 21.444, dec: -22.41, mag: 3.74, k: 5100 },
      { n: 'Omega Cap 狗國四', ra: 20.864, dec: -26.92, mag: 4.11, k: 3800 },
      { n: 'Psi Cap 越', ra: 20.768, dec: -25.27, mag: 4.14, k: 6600 },
      { n: 'Theta Cap 秦一', ra: 21.099, dec: -17.23, mag: 4.07, k: 9600 }
    ],
    edges: [[2,1],[1,6],[6,5],[5,4],[4,3],[3,0],[0,7],[7,1]]
  },
  {
    id: 'aquarius', idx: 10, symbol: '♒', zh: '寶瓶座', en: 'Aquarius', dates: '1/20–2/18', lonStart: 300, lonEnd: 330,
    bestSeason: '秋季（9–10 月子夜）', brightest: '虛宿一 Sadalsuud (2.91 等)',
    desc: '廣闊的秋季南天星座，擁有著名螺旋星雲（NGC 7293，上帝之眼）、土星狀星雲以及著名的 TRAPPIST-1 七顆類地系外行星系統。',
    stars: [
      { n: 'Sadalsuud 虛宿一', ra: 21.526, dec: -5.57, mag: 2.91, k: 5600 },
      { n: 'Sadalmelik 危宿一', ra: 22.096, dec: -0.32, mag: 2.96, k: 5210 },
      { n: 'Skat 羽林軍二十六', ra: 22.911, dec: -15.82, mag: 3.27, k: 9000 },
      { n: 'Sadachbia 墳墓二', ra: 22.361, dec: -1.39, mag: 3.84, k: 10500 },
      { n: 'Albali 女宿一', ra: 20.794, dec: -9.50, mag: 3.77, k: 9460 },
      { n: 'Ancha 泣二', ra: 22.281, dec: -7.78, mag: 4.16, k: 4950 },
      { n: 'Lambda Aqr 壘壁陣七', ra: 22.877, dec: -7.58, mag: 3.74, k: 3650 },
      { n: 'Eta Aqr 墳墓三', ra: 22.589, dec: -0.12, mag: 4.02, k: 11200 }
    ],
    edges: [[4,0],[0,1],[1,3],[3,7],[1,5],[5,6],[6,2]]
  },
  {
    id: 'pisces', idx: 11, symbol: '♓', zh: '雙魚座', en: 'Pisces', dates: '2/19–3/20', lonStart: 330, lonEnd: 360,
    bestSeason: '秋季（10–11 月子夜）', brightest: '右更二 Kullat Nunu (3.62 等)',
    desc: '因歲差移動，現代天文學的「春分點」實際位於雙魚座內！兩尾魚以 V 字星鏈相連於外屏七，並擁有正面螺旋星系 M74。',
    stars: [
      { n: 'Kullat Nunu 右更二', ra: 1.524, dec: 15.35, mag: 3.62, k: 4930 },
      { n: 'Fumalsamakah 霹靂二', ra: 23.065, dec: 3.82, mag: 4.53, k: 15500 },
      { n: 'Gamma Psc 霹靂三', ra: 23.286, dec: 3.28, mag: 3.70, k: 4830 },
      { n: 'Omega Psc 霹靂五', ra: 23.988, dec: 6.86, mag: 4.01, k: 6600 },
      { n: 'Iota Psc 霹靂四', ra: 23.666, dec: 5.63, mag: 4.13, k: 6220 },
      { n: 'Alrescha 外屏七', ra: 2.034, dec: 2.76, mag: 3.82, k: 9500 },
      { n: 'Omicron Psc 外屏四', ra: 1.756, dec: 9.16, mag: 4.26, k: 5000 },
      { n: 'Nu Psc 外屏三', ra: 1.691, dec: 5.49, mag: 4.44, k: 4200 },
      { n: 'Delta Psc 外屏一', ra: 0.811, dec: 7.58, mag: 4.43, k: 3930 }
    ],
    edges: [[1,2],[2,4],[4,3],[3,8],[8,5],[5,7],[7,6],[6,0]]
  }
];

export const EARTH_SATELLITES_NORAD = [
  { id: 'iss', catnr: 25544, celestrakGroup: 'stations', mediaType: 'photo', name: 'ISS 國際太空站', type: 'LEO 載人太空站 • ~420 km', desc: '人類最大在軌太空實驗室，繞地速度約 7.66 km/s，每 92.9 分鐘繞行地球一圈。', color: '#38bdf8', epoch: '2026-12-05T00:07:04.568736', mm: 15.49723, periodMin: 92.92, e: 0.00073, inc: 51.63, raan: 174.72, argp: 96.234, M0: 263.949, altKm: 425, vKms: 7.66, rVis: 8.31 },
  { id: 'tiangong', catnr: 48274, celestrakGroup: 'stations', mediaType: 'render', name: '天宮太空站 (CSS)', type: 'LEO 載人太空站 • ~390 km', desc: '由天和核心艙與問天、夢天實驗艙組成的模組化太空站，傾角 41.5°。', color: '#fbbf24', epoch: '2026-12-05T02:42:05.545152', mm: 15.600207, periodMin: 92.31, e: 0.00083, inc: 41.471, raan: 3.223, argp: 357.243, M0: 2.836, altKm: 395, vKms: 7.68, rVis: 8.3 },
  { id: 'hubble', catnr: 20580, celestrakGroup: 'science', mediaType: 'photo', name: '哈伯太空望遠鏡 (HST)', type: 'LEO 光學望遠鏡 • ~520 km', desc: 'NASA/ESA 經典太空望遠鏡，1990 年發射至今已觀測逾 150 萬次深空目標。', color: '#c084fc', epoch: '2026-12-05T05:59:23.043264', mm: 15.325126, periodMin: 93.96, e: 0.00018, inc: 28.475, raan: 349.874, argp: 242.595, M0: 117.445, altKm: 475, vKms: 7.63, rVis: 8.33 },
  { id: 'f5', catnr: 42920, celestrakGroup: 'resource', mediaType: 'render', name: '福衛五號 (FORMOSAT-5)', type: '台灣首顆自製遙測衛星 • ~720 km', desc: '台灣國家太空中心（TASA）自主研製的光學遙測衛星，採 98.2° 太陽同步極地軌道每日飛越台灣。', color: '#34d399', epoch: '2026-12-05T05:14:41.135424', mm: 14.509308, periodMin: 99.25, e: 0.00102, inc: 98.211, raan: 50.584, argp: 278.626, M0: 81.377, altKm: 730, vKms: 7.49, rVis: 8.42 },
  { id: 'f7', catnr: 44343, celestrakGroup: 'weather', mediaType: 'photo', name: '福衛七號 (FORMOSAT 7-3)', type: '台美掩星氣象衛星 • ~550 km', desc: '由 6 顆衛星組成的氣象觀測星系，利用 GNSS 無線電掩星精準量測大氣溫濕度剖面。', color: '#2dd4bf', epoch: '2026-12-04T15:05:44.041344', mm: 15.109412, periodMin: 95.3, e: 0.00009, inc: 23.999, raan: 84.434, argp: 125.215, M0: 234.845, altKm: 540, vKms: 7.59, rVis: 8.35 },
  { id: 'himawari9', catnr: 41836, celestrakGroup: 'weather', mediaType: 'render', name: '向日葵九號 (Himawari-9)', type: 'GEO 地球同步氣象衛星 • 35,786 km', desc: '日本氣象廳靜止氣象衛星，懸停於東經 140.7° 赤道上空，與地球自轉同步監測台灣與西太平洋颱風。', color: '#f472b6', epoch: '2026-12-05T05:02:41.179776', mm: 1.002718, periodMin: 1436.1, e: 0.00018, inc: 0.015, raan: 322.599, argp: 349.086, M0: 338.745, altKm: 35794, vKms: 3.07, rVis: 12.2 },
  { id: 'gps3', catnr: 43873, celestrakGroup: 'gps-ops', mediaType: 'render', name: 'GPS III SV01 (導航衛星)', type: 'MEO 全球定位軌道 • 20,200 km', desc: '美國第三代 GPS 導航衛星，運行於 20,200 公里中地球軌道，每日精準繞行地球兩圈。', color: '#fb923c', epoch: '2026-12-04T18:26:29.372064', mm: 2.005676, periodMin: 717.96, e: 0.00419, inc: 55.799, raan: 85.461, argp: 198.077, M0: 334.61, altKm: 20189, vKms: 3.87, rVis: 10.6 }
];

export const EARTH_SITES = [
  { id: 'taiwan', shortName: '台灣本島', name: '台灣本島 • 造山島弧', type: '歐亞/菲律賓海板塊 • 島嶼地形', lat: 23.5, lon: 121.0, desc: '歐亞板塊與菲律賓海板塊擠壓隆起的年輕造山島嶼，南北長約 394 公里、玉山高達 3,952 公尺。', metrics: { '地理座標': '23.50°N, 121.00°E', '最高主峰': '3,952 m (玉山)', '島嶼縱長': '約 394 km', '模式': '400km 衛星地形' } },
  { id: 'giza', shortName: '吉薩金字塔', name: '吉薩大金字塔 • 世界奇景', type: '埃及開羅 • 3D 實景重建', lat: 29.9792, lon: 31.1342, desc: '古代世界七大奇蹟唯一現存建築，建於約西元前 2570 年。以石灰岩巨石精準對齊正北，搭配卡夫拉與孟卡拉金字塔及人面獅身像。', metrics: { '地理座標': '29.98°N, 31.13°E', '現存/原高': '138.5 m / 146.6 m', '底邊長度': '230.3 m', '建造年代': '約西元前 2570 年' } },
  { id: 'machu', shortName: '馬丘比丘', name: '馬丘比丘 • 世界奇景', type: '秘魯安地斯 • 3D 實景重建', lat: -13.1633, lon: -72.5456, desc: '坐落於海拔 2,430 公尺安地斯山脊的 15 世紀印加天空之城，以無灰漿花崗岩神殿、翠綠梯田與瓦納比丘尖峰聞名。', metrics: { '地理座標': '13.16°S, 72.55°W', '遺址海拔': '2,430 m (UNESCO)', '建造年代': '約西元 1450 年', '文明歸屬': '印加帝國' } },
  { id: 'taj', shortName: '泰姬瑪哈陵', name: '泰姬瑪哈陵 • 世界奇景', type: '印度阿格拉 • 3D 實景重建', lat: 27.1750, lon: 78.0419, desc: '蒙兀兒皇帝沙賈汗建於 1631–1653 年的白色大理石陵墓，總高 73 公尺，融合波斯穹頂、四座宣禮塔與四分水景園林。', metrics: { '地理座標': '27.18°N, 78.04°E', '建築總高': '73 m (240 ft)', '園區面積': '17 公頃', '建造年代': '1631–1653 年' } },
  { id: 'colosseum', shortName: '羅馬競技場', name: '羅馬競技場 • 世界奇景', type: '義大利羅馬 • 3D 實景重建', lat: 41.8903, lon: 12.4922, desc: '建於西元 70–80 年的世界最大古代圓形劇場，四層洞石拱廊外牆高 48 公尺，橢圓長短軸 188×156 公尺。', metrics: { '地理座標': '41.89°N, 12.49°E', '外牆高度': '48 m (四層拱廊)', '橢圓尺寸': '188 m × 156 m', '建造年代': '西元 70–80 年' } }
];

export const COSMIC_HORIZON_DATA = {
  diameterGly: 930,
  radiusGly: 465,
  ageGyr: 13.797,
  cmbTempK: 2.7255,
  h0KmSMpc: 67.4,
  ordinaryMatterPct: 4.9,
  darkMatterPct: 26.8,
  darkEnergyPct: 68.3,
  criticalMassEstKg: 1.5e53
};

// Verified NASA HST / JWST JADES GOODS-South (Fornax) ultra-deep-field targets
export const HUDF_DEEP_GALAXIES = [
  {
    id: 'hxdf_core',
    name: 'Hubble XDF 總覽（5,500 座深空星系）',
    type: '天爐座 2.3′ × 2.0′ 窄視場 • 200 萬秒曝光',
    redshift: 2.5,
    lightTravelGly: 13.2,
    properDistGly: 29.0,
    raStr: '03h 32m 38s',
    decStr: '-27° 47′ 29″',
    photoKey: 'hudf',
    nodeColor: 0xfbbf24,
    desc: '哈伯望遠鏡耗時 10 年（累計逾 200 萬秒曝光）於天爐座僅佔滿月直徑十分之一的極窄天區拍攝約 5,500 座星系；前景藍白螺旋星系為紅移 z ≈ 0.5–2，深處則為大爆炸後僅約 4–5 億年的紅移初期星系。',
    metrics: { '視場跨度': '2.3′ × 2.0′ (全天 1/30,000,000)', '收錄星系': '~5,500 座深空星系', '極限視星等': '+31.2 AB (極微弱紅外)', '觀測計畫': 'NASA/ESA HST XDF' }
  },
  {
    id: 'jades_z14_0',
    name: 'JADES-GS-z14-0（已知最遙遠星系）',
    type: 'JWST NIRSpec 確認 • 紅移 z = 14.18',
    redshift: 14.18,
    lightTravelGly: 13.428,
    properDistGly: 33.844,
    halfLightPc: 260,
    raStr: '03h 32m 19.91s',
    decStr: '-27° 51′ 20.3″',
    photoKey: 'hudf',
    nodeColor: 0xef4444,
    desc: 'NASA/ESA/CSA 韋伯望遠鏡（JWST JADES + ALMA）於天爐座 GOODS-S/HUDF 天區光譜確認的已知最遙遠萊曼斷裂星系（紅移 z = 14.1793），發出光芒時宇宙僅誕生約 2.9–3.0 億年（大爆炸後 2% 年齡），光行距離 134.3 億光年，今日共動固有距離已擴張至 338.4 億光年。',
    metrics: { '光譜紅移': 'z = 14.18 (JWST NIRSpec)', '光行距 / 固有距': '134.3 億 / 338.4 億光年', '半光半徑': '260 pc (~848 光年)', '天球座標': '03h32m20s, -27°51′' }
  },
  {
    id: 'jades_z13_0',
    name: 'JADES-GS-z13-0（天爐座原初星系）',
    type: 'JWST GOODS-S / HUDF • 紅移 z = 13.20',
    redshift: 13.20,
    lightTravelGly: 13.40,
    properDistGly: 33.60,
    massSolar: 8.91e7,
    raStr: '03h 32m 35.97s',
    decStr: '-27° 46′ 35.4″',
    photoKey: 'hudf',
    nodeColor: 0xf97316,
    desc: '位於天爐座哈伯超深空區 GOODS-South（RA 03h32m35.97s, Dec -27°46′35.4″），經 JWST NIRSpec 光譜驗證紅移 z = 13.20，恆星總質量約 8.91 × 10⁷ M☉，呈現宇宙誕生僅約 3.25 億年時緊湊劇烈造星的原初星系。',
    metrics: { '光譜紅移': 'z = 13.20 (JWST 確認)', '光行距 / 固有距': '134.0 億 / 336.0 億光年', '恆星質量': '~8.91 × 10⁷ M☉', '天球座標': '03h32m36s, -27°47′' }
  }
];

export const LOCAL_GROUP_GALAXIES = [
  { id: 'milky_way', shortName: '銀河系', name: '銀河系 (Milky Way • SBbc)', type: '本星系群 • 棒旋星系', ra: 17.76, dec: -29.0, distMly: 0.026, diamKly: 105.7, massSolar: 1.15e12, lumSolar: 2.0e10, velKms: 600, incDeg: 0, nodeColor: 0x38bdf8, desc: '太陽系所在的棒旋星系，恆星盤直徑約 10.57 萬光年、含逾 2,000 億顆恆星，總位力質量約 1.15×10¹² M☉，相對於 CMB 以 ~600 km/s 奔向巨引源。', metrics: { '直徑 / 形態': '10.57 萬光年 / SBbc', '總質量': '1.15 × 10¹² M☉', '相對亮度': '2.0 × 10¹⁰ L☉', 'CMB 速度': '~600 km/s' } },
  { id: 'm31', shortName: '仙女座 M31', name: '仙女座星系 M31 (Andromeda)', type: '本星系群最大星系 • SA(s)b', ra: 0.712, dec: 41.269, distMly: 2.537, diamKly: 152.0, massSolar: 1.25e12, lumSolar: 2.6e10, velKms: -110, incDeg: 77.0, nodeColor: 0xa78bfa, photoKey: 'm31', desc: '本星系群跨距與光度最高成員（直徑 15.2 萬光年，約 1 兆顆恆星），距地 253.7 萬光年，盤面傾角 77°，正以 -110 km/s 徑向接近銀河系。', metrics: { '距地球 / 座標': '253.7 萬光年 / 0.71h +41.3°', '直徑 / 傾角': '15.2 萬光年 / 77.0°', '質量 / 光度': '1.25×10¹² M☉ / 2.6×10¹⁰ L☉', '徑向速度': '-110 km/s (逼近中)' } },
  { id: 'm33', shortName: '三角座 M33', name: '三角座星系 M33 (Triangulum)', type: '本星系群第三大 • SA(s)cd', ra: 1.564, dec: 30.660, distMly: 2.88, diamKly: 61.1, massSolar: 5.0e10, lumSolar: 4.3e9, velKms: -179, incDeg: 54.0, nodeColor: 0x34d399, photoKey: 'm33', desc: '本星系群第三大螺旋星系，距地 288 萬光年、直徑 6.11 萬光年，傾角 54°；缺乏中央核球卻富含高速造星的 H II 區（NGC 604）。', metrics: { '距地球 / 座標': '288 萬光年 / 1.56h +30.7°', '直徑 / 傾角': '6.11 萬光年 / 54.0°', '質量 / 光度': '5.0×10¹⁰ M☉ / 4.3×10⁹ L☉', '徑向速度': '-179 km/s' } },
  { id: 'lmc', shortName: '大麥哲倫 LMC', name: '大麥哲倫星系 LMC', type: '銀河系最大衛星星系 • SB(s)m', ra: 5.393, dec: -69.756, distMly: 0.163, diamKly: 32.2, massSolar: 1.38e11, lumSolar: 3.0e9, velKms: 321, incDeg: 34.7, nodeColor: 0xfbbf24, photoKey: 'lmc', desc: '距地僅 16.3 萬光年（50 kpc）的矮棒旋衛星星系，軌道速度 321 km/s、盤面傾角 34.7°，內含銀河系近鄰最劇烈造星區蜘蛛星雲。', metrics: { '距地球 / 座標': '16.3 萬光年 / 5.39h -69.8°', '直徑 / 傾角': '3.22 萬光年 / 34.7°', '質量 / 光度': '1.38×10¹¹ M☉ / 3.0×10⁹ L☉', '軌道速度': '321 km/s' } },
  { id: 'smc', shortName: '小麥哲倫 SMC', name: '小麥哲倫星系 SMC', type: '銀河系衛星星系 • SB(s)m pec', ra: 0.879, dec: -72.829, distMly: 0.203, diamKly: 18.9, massSolar: 6.5e9, lumSolar: 4.0e8, velKms: 145, incDeg: 45.0, nodeColor: 0x60a5fa, desc: '距地 20.3 萬光年的不規則矮星系，與大麥哲倫星系受銀河潮汐牽引形成麥哲倫氣體流。', metrics: { '距地球': '20.3 萬光年', '直徑': '1.89 萬光年', '質量 / 光度': '6.5×10⁹ M☉ / 4.0×10⁸ L☉', '退行速度': '145 km/s' } }
];

export const VIRGO_CLUSTER_GALAXIES = [
  { id: 'm87', shortName: 'M87 (Virgo A)', name: '室女座 A 巨橢圓星系 (M87)', type: 'Virgo 核心 cD 星系 • E0p', ra: 12.514, dec: 12.391, distMly: 53.8, diamKly: 132.0, massSolar: 2.4e12, lumSolar: 8.5e10, velKms: 1284, incDeg: 17.0, nodeColor: 0xf59e0b, photoKey: 'm87', desc: '室女座星系團引力中心巨橢圓星系（直徑約 13.2 萬光年），中心黑洞 M87* 質量 65 億 M☉，擁有約 12,000 個球狀星團。', metrics: { '距地球': '5,380 萬光年 (16.5 Mpc)', '核心黑洞': '6.5 × 10⁹ M☉', '星系質量': '2.4 × 10¹² M☉', '退行速度': '1,284 km/s' } },
  { id: 'm49', shortName: 'M49', name: '室女座最亮星系 M49 (NGC 4472)', type: '橢圓星系 • E2', ra: 12.496, dec: 8.000, distMly: 55.9, diamKly: 157.0, massSolar: 1.8e12, lumSolar: 9.0e10, velKms: 981, incDeg: 0, nodeColor: 0xfbbf24, desc: '視星等 +8.4 為室女座星系團最亮成員，核心黑洞質量約 24 億 M☉。', metrics: { '距地球': '5,590 萬光年', '直徑': '15.7 萬光年', '退行速度': '981 km/s' } },
  { id: 'm86', shortName: 'M86', name: 'M86 透鏡/橢圓星系 (NGC 4406)', type: '高速貫穿成員 • E3/S0', ra: 12.437, dec: 12.946, distMly: 52.0, diamKly: 135.0, massSolar: 9.5e11, lumSolar: 4.5e10, velKms: -224, incDeg: 0, nodeColor: 0x38bdf8, desc: '正以相對星系團逾 1,500 km/s 的高速從遠側迎向太陽系墜入室女座核心，形成藍移特徵（-224 km/s）。', metrics: { '距地球': '5,200 萬光年', '徑向速度': '-224 km/s (高速藍移)', '直徑': '13.5 萬光年' } }
];

export const NEARBY_STARS_NEBULAE = [
  { id: 'sol', shortName: '太陽系 Sol', name: '太陽與日球層 (Sol • G2V)', type: '主序黃矮星 • 基準光度 1.00 L☉', ra: 0.0, dec: 0.0, distLy: 0.0, massSolar: 1.000, radSolar: 1.000, lumSolar: 1.000, teffK: 5772, velKms: 230.0, nodeColor: 0xfde047, photoKey: 'sun', isSolarBranch: true, desc: '太陽系中心恆星（光譜 G2V，表面 5,772 K），佔全太陽系總質量 99.86%；直徑 139.2 萬公里（109 倍地球）、體積 130 萬倍地球，繞銀心以約 230 km/s 公轉。', metrics: { '質量 / 半徑': '1.00 M☉ / 1.00 R☉', '相對亮度': '1.00 L☉ (G2V)', '銀心速度': '230 km/s (2.25 億年)', '表面溫度': '5,772 K' } },
  { id: 'proxima', shortName: '比鄰星', name: '比鄰星 Proxima Centauri (M5.5Ve)', type: '距太陽最近恆星 • 4.244 光年', ra: 14.495, dec: -62.679, distLy: 4.244, massSolar: 0.1221, radSolar: 0.1542, lumSolar: 0.0017, teffK: 3042, velKms: -22.2, nodeColor: 0xf87171, exoSystemId: 'Proxima Cen', desc: '距離太陽最近的恆星（NASA/Gaia: 4.244 光年），質量僅太陽 12.2%、光度僅 0.17% L☉（可見光僅 0.005% L☉），擁有兩顆已確認系外行星 Proxima b（宜居帶）與 d。', metrics: { '距地球 / 座標': '4.244 光年 / 14.5h -62.7°', '質量 / 半徑': '0.122 M☉ / 0.154 R☉', '相對亮度': '0.0017 L☉ (3,042 K)', '徑向速度': '-22.2 km/s' } },
  { id: 'alpha_cen', shortName: '南門二 A/B', name: '南門二雙星 Alpha Centauri A & B', type: '4.366 光年 • 互繞雙星 (i=79.2°)', ra: 14.660, dec: -60.834, distLy: 4.366, massSolar: 1.988, radSolar: 1.2175, lumSolar: 2.004, teffK: 5804, velKms: -21.4, binPeriodYr: 79.91, binEcc: 0.5179, binIncDeg: 79.2, nodeColor: 0xfbbf24, photoKey: 'alpha_centauri', desc: '半人馬座 α 雙星主系統，A 星（1.079 M☉, 1.506 L☉）與 B 星（0.909 M☉, 0.498 L☉）以偏心率 0.5179、傾角 79.2° 互繞（週期 79.91 年，平均距 23.4 AU）。', metrics: { '距地球': '4.366 光年 (1.339 pc)', 'A/B 總質': '1.08 + 0.91 M☉', '相對亮度': '1.51 + 0.50 L☉', '雙星軌道': '79.91 年 / i=79.2°' } },
  { id: 'sirius', shortName: '天狼星 A/B', name: '天狼星 Sirius A & B (大犬座 α)', type: '8.60 光年 • 夜空最亮恆星', ra: 6.752, dec: -16.716, distLy: 8.60, massSolar: 2.998, radSolar: 1.711, lumSolar: 25.4, teffK: 9940, velKms: -5.5, binPeriodYr: 50.09, binEcc: 0.5914, binIncDeg: 136.3, nodeColor: 0x93c5fd, desc: '全天視星等最亮恆星（-1.46 等），由藍白主序星 A（2.02 M☉、光度 25.4 L☉）與白矮星伴星 B（0.978 M☉、半徑僅 0.0084 R☉ 如地球大小、25,200 K）互繞（週期 50.09 年、傾角 136.3°）。', metrics: { '距地球': '8.60 光年 (2.64 pc)', 'A/B 質量': '2.02 + 0.98 M☉', '相對亮度': '25.4 L☉ + 0.026 L☉', '雙星軌道': '50.09 年 / i=136.3°' } },
  { id: 'vega', shortName: '織女星', name: '織女星 Vega (天琴座 α • A0Va)', type: '25.04 光年 • 光度基準星', ra: 18.616, dec: 38.784, distLy: 25.04, massSolar: 2.15, radSolar: 2.726, lumSolar: 40.1, teffK: 9600, velKms: -13.9, nodeColor: 0xbfdbfe, desc: '天文學視星等零點基準星之一（距地 25.04 光年，質量 2.15 M☉，光度 40.1 L☉），自轉僅 ~16 小時使赤道半徑（2.726 R☉）顯著大於極半徑（2.418 R☉），外圍環繞冷塵埃岩屑盤。', metrics: { '距地球': '25.04 光年 (7.68 pc)', '質量 / 扁率': '2.15 M☉ / 16h 自轉', '相對亮度': '40.1 L☉ (9,600 K)', '徑向速度': '-13.9 km/s' } },
  { id: 'trappist1', shortName: 'TRAPPIST-1', name: 'TRAPPIST-1 七顆系外行星系統', type: '40.66 光年 • NASA 實證 7 顆類地行星', ra: 23.108, dec: -5.043, distLy: 40.66, massSolar: 0.0898, radSolar: 0.1192, lumSolar: 0.00055, teffK: 2566, velKms: -51.7, nodeColor: 0xfb7185, exoSystemId: 'TRAPPIST-1', desc: '距地 40.66 光年寶瓶座的超冷紅矮星（M8V，2,566 K，半徑略大於木星、光度僅太陽 0.055%），擁有 NASA 迄今確認最多共面類地行星系統（b–h 七顆，軌道傾角約 89.7°–89.9° 近共面共振）。', metrics: { '距地球': '40.66 光年 (12.43 pc)', '質量 / 半徑': '0.0898 M☉ / 0.119 R☉', '相對亮度': '0.00055 L☉ (2,566 K)', '確認行星': 'b–h 共 7 顆類地星' } },
  { id: 'm42', shortName: '獵戶座大星雲', name: '獵戶座大星雲 Messier 42', type: '1,344 光年 • 24 光年分子造星區', ra: 5.588, dec: -5.391, distLy: 1344, spanLy: 24, massSolar: 2000, radSolar: 1, lumSolar: 2e5, teffK: 39000, velKms: 22.0, nodeColor: 0xf472b6, photoKey: 'm42', isNebula: true, desc: '距地 1,344 光年肉眼可見最亮彌漫星雲，直徑約 24 光年、總質量 ~2,000 M☉，由中心 O 型大質量四合星群驅動發光與行星盤誕生。', metrics: { '距地球 / 跨距': '1,344 光年 / ~24 光年', '估計質量': '~2,000 M☉', '天球座標': '05h35m, -5.4°', '影像來源': 'NASA / HST PIA01322' } },
  { id: 'm16', shortName: '鷹狀星雲 M16', name: '鷹狀星雲「創生之柱」M16', type: '5,700 光年 • JWST 近紅外實測', ra: 18.313, dec: -13.79, distLy: 5700, spanLy: 70, massSolar: 12000, radSolar: 1, lumSolar: 3e5, teffK: 42000, velKms: 18.0, nodeColor: 0xfbbf24, photoKey: 'm16', isNebula: true, desc: '距地約 5,700 光年（蛇夫/巨蛇座邊界），JWST 實測「創生之柱」高約 4–5 光年，正在孕育大量原恆星。', metrics: { '距地球 / 柱高': '~5,700 光年 / ~4–5 光年', '星雲跨距': '~70 × 55 光年', '天球座標': '18h19m, -13.8°', '影像來源': 'NASA / JWST PIA25433' } },
  { id: 'carina', shortName: '船底座星雲', name: '船底座大星雲 Carina Nebula (NGC 3372)', type: '8,500 光年 • Roman 2026 首張十億像素實拍', ra: 10.751, dec: -59.867, distLy: 8500, spanLy: 300, massSolar: 900000, radSolar: 1, lumSolar: 2e6, teffK: 40000, velKms: 20.0, nodeColor: 0x38bdf8, photoKey: 'roman_carina', isNebula: true, desc: '位於南天船底座約 8,500 光年、跨距約 300 光年的巨型恆星誕生熔爐！NASA 羅曼太空望遠鏡（Roman）於 2026 年 12 月 7 日僅以 9 小時即完成十億像素近紅外拼圖，清楚呈現中央 Gum 31 電離泡、宇宙懸崖與海山二（Eta Carinae）輻射雕塑結構。', metrics: { '距地球 / 跨距': '~8,500 光年 / ~300 光年', '涵蓋視場': '19,000 平方光年 (Roman)', '天球座標': '10h45m, -59.9°', '影像來源': 'NASA / Roman (2026/12)' } },
  { id: 'betelgeuse', shortName: '參宿四 α Ori', name: '參宿四 Betelgeuse (獵戶座 α • M1-2 Ia)', type: '548 光年 • 764 R☉ 紅超巨星', ra: 5.919, dec: 7.407, distLy: 548, massSolar: 16.5, radSolar: 764, lumSolar: 126000, teffK: 3600, velKms: 21.9, nodeColor: 0xf97316, isInfoOnly: true, desc: '獵戶座肩部的巨型紅超巨星（距地約 548 光年），半徑高達太陽 764 倍（~3.55 AU，若置於太陽中心將吞沒水、金、地、火甚至逼近木星軌道！），處於核心融合晚期，預計十萬年內將以核塌縮超新星爆發。', metrics: { '距地球': '~548 光年', '半徑 / 光度': '~764 R☉ / 126,000 L☉', '表面溫度': '~3,600 K (M1-2 超巨星)', '天球座標': '05h55m, +7.4°' } }
];

export const OORT_HELIOSPHERE_BODIES = [
  { id: 'voyager1', name: '航海家一號 Voyager 1', type: '星際探測器 • ~173.0 AU (北傾 +35.0°)', distAu: 173.0, velKms: 17.0, incDeg: 35.0, raDeg: 258.5, decDeg: 12.1, massKg: 721.9, photoKey: 'voyager1', desc: '人類最遠人造飛行器，1977 年發射，現處星際介質以 17.0 km/s（年進 3.60 AU）朝黃道面北側 +35.0° 航行（距地 ~259 億公里，已逾 1 光日）。', metrics: { '日心距離': '~173.0 AU (259 億 km)', '飛行速度': '17.0 km/s (3.60 AU/年)', '黃道傾角': '+35.0° (北天飛行)', '乾質量': '721.9 kg (NASA JPL)' } },
  { id: 'voyager2', name: '航海家二號 Voyager 2', type: '星際探測器 • ~143.1 AU (南傾 -48.0°)', distAu: 143.1, velKms: 15.34, incDeg: -48.0, raDeg: 300.8, dec: -58.9, massKg: 721.9, photoKey: 'voyager2', desc: '唯一完整造訪木、土、天、海四大巨行星的探測器，現以 15.34 km/s（年進 3.1 AU）朝黃道面南側 -48.0° 深入星際介質。', metrics: { '日心距離': '~143.1 AU (214 億 km)', '飛行速度': '15.34 km/s (3.1 AU/年)', '黃道傾角': '-48.0° (南天飛行)', '乾質量': '721.9 kg (NASA JPL)' } },
  { id: 'heliopause', name: '日球層頂 Heliopause', type: '太陽風與星際介質邊界 • ~121 AU', distAu: 121.0, velKms: 26.0, incDeg: 0, desc: '太陽風壓力與銀河星際磁場平衡的邊界（終端震波約 84–94 AU，日球層頂約 119–125 AU），航海家一、二號分別於 2012 與 2018 年實測穿越。', metrics: { '終端震波': '84–94 AU', '日球層頂': '~119–125 AU', '星際相對速度': '~26 km/s', '探測實證': 'Voyager 1 (2012) & 2 (2018)' } },
  { id: 'oort_cloud', name: '歐特雲 Oort Cloud', type: '長週期彗星冰核球殼 • 2,000–100,000 AU', distAu: 50000, velKms: 0.13, incDeg: 0, desc: '包覆太陽系最外圍的球對稱冰質微行星儲庫（內緣 ~2,000 AU、外緣可延伸至 ~100,000 AU / 1.58 光年，約達比鄰星距離 37%）。', metrics: { '內歐特雲': '約 1,000–2,000 AU', '外歐特雲': '約 50,000–100,000 AU (~1.58 ly)', '天體總質量': '估計 ~5 M⊕ (長週期彗星源)' } }
];

export const MOON_NASA_DATA = {
  key: 'moon',
  name: '月球 Moon',
  type: '地球唯一天然衛星 • NASA Fact Sheet',
  diamKm: 3474.8,
  massEarth: 0.01230,
  volEarth: 0.0203,
  semiMajorKm: 384400,
  e: 0.0549,
  incDeg: 5.145,
  obliqDeg: 6.687,
  periodDays: 27.32166,
  orbVelKms: 1.022,
  escVelKms: 2.38,
  photoKey: 'moon',
  desc: 'NASA Planetary Fact Sheet 實測直徑 3,474.8 km（地球 0.272 倍）、質量 7.346×10²² kg（0.0123 M⊕）、體積僅地球 0.0203 倍（2.197×10¹⁰ km³）。軌道半長軸 384,400 km、離心率 0.0549、相對黃道面傾角 5.145°，以均速 1.022 km/s 進行潮汐鎖定同步公轉（恆星月 27.32 天）。',
  metrics: { '質量 / 體積': '0.0123 M⊕ / 0.0203 V⊕', '直徑 / 距離': '3,474.8 km / 384,400 km', '軌道偏心率 / 傾角': 'e=0.0549 / 5.145°', '平均速度 / 逃逸': '1.022 km/s / 2.38 km/s' }
};

export const SOLAR_PROBES_DATA = [
  {
    id: 'parker',
    name: '帕克太陽探測器 Parker Solar Probe',
    type: '近日點日冕穿越 • 最高 192 km/s',
    aAu: 0.388,
    e: 0.881,
    incDeg: 3.4,
    ascDeg: 62.0,
    periDeg: 185.0,
    periodDays: 88.0,
    perihelionAu: 0.0459,
    aphelionAu: 0.730,
    peakVelKms: 192.0,
    massKg: 685,
    spanM: 3.0,
    photoKey: 'parker',
    desc: '人類速度最快太空載具（發射質量 685 kg，隔熱盾直徑 2.3 m）。藉金星七次重力輔助將近日點壓縮至距日心僅 0.0459 AU（日面上空約 616 萬 km / 9.86 R☉），軌道偏心率 0.881、傾角 3.4°，近日點速度高達 192 km/s（692,000 km/h）。',
    metrics: { '半長軸 / 近日點': '0.388 AU / 0.046 AU (9.86 R☉)', '最高速度 / 週期': '192 km/s / 88 天', '離心率 / 傾角': 'e=0.881 / 3.4°', '質量 / 尺寸': '685 kg / ~3.0 m' }
  },
  {
    id: 'jwst',
    name: '詹姆斯・韋伯太空望遠鏡 (JWST)',
    type: '日地 L2 光暈軌道 • 6.5 m 紅外主鏡',
    l2OffsetAu: 0.01004,
    haloRadiusAu: 0.00334,
    haloPeriodDays: 168.0,
    mirrorDiamM: 6.5,
    sunshieldStr: '21.2 × 14.2 m',
    massKg: 6161,
    photoKey: 'jwst',
    desc: '懸駐於距地球背日方向約 150 萬公里（0.010 AU）的日地 L2 拉格朗日點光暈軌道（半徑約 25–83 萬 km，週期 ~168 天），與地球同步以 ~29.8 km/s 繞日。配備 6.5 m 18 片鍍金鈹主鏡與 21.2×14.2 m 五層隔熱罩（質量 ~6,161 kg）。',
    metrics: { '軌道位置': '日地 L2 (距地 ~150 萬 km)', 'L2 光暈週期': '~168 天 / R ≈ 50 萬 km', '質量 / 尺寸': '~6,161 kg / 21.2×14.2 m', '主鏡口徑': '6.5 m (18 片鍍金鈹)' }
  },
  {
    id: 'roman',
    name: '羅曼太空望遠鏡 (Roman)',
    type: '日地 L2 光暈軌道 • 2.4 m 廣角巡天望遠鏡',
    l2OffsetAu: 0.01004,
    haloRadiusAu: 0.0034,
    haloPeriodDays: 175.0,
    haloPhase: Math.PI * 0.88,
    mirrorDiamM: 2.4,
    sunshieldStr: '12.7 × 6.5 m',
    massKg: 4166,
    photoKey: 'roman',
    desc: '2026 年 8 月 30 日發射進駐日地 L2 點（距地 ~150 萬 km），與韋伯並列雙旗艦紅外天文台。配備 2.4 m 輕量化主鏡與 3 億像素廣角儀器 WFI（視場為哈伯 100 倍以上）及日冕儀 CGI，同年 12 月首拍船底座星雲與銀河核心。',
    metrics: { '軌道位置': '日地 L2 (距地 ~150 萬 km)', '寬場視場': '0.281 deg² (300.8 MP WFI)', '發射質量': '4,166 kg (Falcon Heavy)', '主鏡 / 狀態': '2.4 m • 2026/8 發射入軌' }
  }
];

// Geminid Meteor Shower & Parent Asteroid (3200) Phaethon (NASA JPL / IMO 2026)
export const GEMINID_METEOR_DATA = {
  id: 'phaethon',
  name: '(3200) 法厄同 • 雙子座流星雨母天體',
  shortName: '3200 Phaethon',
  type: '岩石彗星阿波羅小行星 • ZHR 120–150/時',
  radiantRaHours: 7.47,
  radiantDecDeg: 32.2,
  zhrPeak: '120–150 顆/時',
  entryVelKms: 35.0,
  peakWindow2026: '2026/12/13 深夜 – 12/15 凌晨 (極大 12/14 22:00 CST)',
  moon2026: '農曆初四–五眉月 (22%–29%)，21:00 前後西沉，午夜零月害',
  aAu: 1.271,
  e: 0.890,
  incDeg: 22.29,
  ascDeg: 265.15,
  periDeg: 322.24,
  periodDays: 523.5,
  perihelionAu: 0.140,
  aphelionAu: 2.402,
  diamKm: 5.8,
  photoKey: 'geminids',
  desc: '雙子座流星雨的母天體「(3200) 法厄同」是少見的非彗星型近地小行星（直徑 ~5.8 km，偏心率高達 0.890、傾角 22.29°），每 1.43 年以近日點僅 0.140 AU（比水星還近太陽！）劇烈受熱達 ~1,025 K 並剝落鈉塵與岩石碎屑。每年 12 月 13–14 日地球穿越其流星體軌道帶，以 35 km/s 入氣形成高火流星率的雙子座流星雨（2026 極大期逢初四眉月早落，台灣 21:30–05:00 極佳觀測）。',
  metrics: {
    '母天體 / 直徑': '(3200) 法厄同 • ~5.8 km',
    '近/遠日點': '0.140 / 2.402 AU (e=0.890)',
    '輻射點 / 速度': '♊ 北河二旁 • 35 km/s (ZHR 150)',
    '2026 極大期': '12/13–14 夜 (初四眉月早落)'
  }
};

// Gillessen et al. 2017 & GRAVITY Collaboration verified orbital elements around Sgr A* (4.297e6 M☉)
export const S_STARS_DATA = [
  { id: 'S2', name: 'S2 (S0-2)', spectral: 'B0-B2.5 V', aAu: 970, aVis: 10.5, e: 0.88466, incDeg: 133.82, ascDeg: 227.85, periDeg: 66.13, periodYr: 16.0518, peakVelKms: 7650, massSolar: 14.0, color: 0x93c5fd, desc: '圍繞銀河系中心黑洞 Sgr A* 運行最具代表性的 S 型恆星，近心點距離僅 120 AU，速度飆升至光速 2.55%（約 7,650 km/s），GRAVITY 實測驗證愛因斯坦廣義相對論重力紅移與史瓦西進動。' },
  { id: 'S38', name: 'S38 (S0-38)', spectral: 'K/M giant', aAu: 1160, aVis: 12.6, e: 0.8201, incDeg: 171.1, ascDeg: 101.06, periDeg: 17.99, periodYr: 19.2, peakVelKms: 4100, massSolar: 2.0, color: 0xfde047, desc: '軌道面近乎與 S2 正交（Gillessen et al. 2017: i=171.1°, Ω=101.06°, ω=17.99°），偏心率 0.8201，週期 19.2 年。' },
  { id: 'S55', name: 'S55 (S0-102)', spectral: 'B8-A2', aAu: 882, aVis: 9.6, e: 0.7209, incDeg: 150.1, ascDeg: 325.5, periDeg: 331.5, periodYr: 12.8, peakVelKms: 3900, massSolar: 1.8, color: 0xfb923c, desc: '最早確認週期短於 S2 的 S 星之一（Meyer 2012 / Gillessen 2017: P=12.8 年, e=0.7209, i=150.1°, Ω=325.5°）。' },
  { id: 'S14', name: 'S14 (S0-16)', spectral: 'B4-B9 V', aAu: 2340, aVis: 18.2, e: 0.9761, incDeg: 100.59, ascDeg: 226.38, periDeg: 334.59, periodYr: 55.0, peakVelKms: 9800, massSolar: 3.5, color: 0xc084fc, desc: '極端偏心率軌道恆星（e=0.9761，幾近拋物線掠過黑洞），近心點距離僅約 56 AU、週期約 55 年（Gillessen et al. 2017）。' }
];

// NASA Exoplanet Archive TAP-verified confirmed planetary systems (replaces procedural fiction)
export const REAL_EXOPLANET_SYSTEMS = {
  'TRAPPIST-1': {
    id: 'TRAPPIST-1',
    starName: 'TRAPPIST-1 (M8V 超冷紅矮星)',
    distLy: 40.66,
    starMassSolar: 0.0898,
    starRadSolar: 0.1192,
    starLumSolar: 0.00055,
    starTeffK: 2566,
    starColor: 0xff5a36,
    ra: 23.108,
    dec: -5.043,
    planets: [
      { key: 'trappist1b', name: 'TRAPPIST-1 b', shortName: '1b', type: '內側類地熔岩世界 • 4.15× 照度', au: 0.01154, periodDays: 1.5108, e: 0.00622, inc: 89.728, massEarth: 1.374, radEarth: 1.116, insol: 4.153, teqK: 397.6, color: 0xf97316, desc: 'JWST MIRI 觀測顯示日照側高達 ~500 K，極可能無濃厚大氣，以平均 82.9 km/s 極速繞紅矮星公轉（週期 1.51 天）。' },
      { key: 'trappist1c', name: 'TRAPPIST-1 c', shortName: '1c', type: '岩石行星 • 2.21× 照度', au: 0.01580, periodDays: 2.4219, e: 0.00654, inc: 89.778, massEarth: 1.308, radEarth: 1.097, insol: 2.214, teqK: 339.7, color: 0xfbbf24, desc: 'JWST 熱輻射量測排除濃厚金星式 CO₂ 大氣，質量 1.31 M⊕、半徑 1.10 R⊕，軌道傾角 89.78°。' },
      { key: 'trappist1d', name: 'TRAPPIST-1 d', shortName: '1d', type: '內緣宜居過渡帶 • 1.12× 照度', au: 0.02227, periodDays: 4.0492, e: 0.00837, inc: 89.896, massEarth: 0.388, radEarth: 0.788, insol: 1.115, teqK: 286.2, color: 0xfacc15, desc: '比地球小（0.79 R⊕、0.39 M⊕），位於傳統宜居帶內緣附近，每 4.05 天公轉一圈。' },
      { key: 'trappist1e', name: 'TRAPPIST-1 e', shortName: '1e', type: '最佳宜居帶候選 • 0.65× 照度', au: 0.02925, periodDays: 6.1010, e: 0.00510, inc: 89.793, massEarth: 0.692, radEarth: 0.920, insol: 0.646, teqK: 249.7, color: 0x38bdf8, desc: 'NASA 與 JWST 重點觀測目標，密度最接近地球（0.92 R⊕、0.69 M⊕），落於保守宜居帶核心。' },
      { key: 'trappist1f', name: 'TRAPPIST-1 f', shortName: '1f', type: '富水冷溫宜居星 • 0.37× 照度', au: 0.03849, periodDays: 9.2075, e: 0.01007, inc: 89.740, massEarth: 1.039, radEarth: 1.045, insol: 0.373, teqK: 217.7, color: 0x60a5fa, desc: '半徑與質量幾乎等同地球（1.05 R⊕、1.04 M⊕），接收類似火星的 0.37× 星光照度。' },
      { key: 'trappist1g', name: 'TRAPPIST-1 g', shortName: '1g', type: '系統最大成員 • 0.25× 照度', au: 0.04683, periodDays: 12.3524, e: 0.00208, inc: 89.742, massEarth: 1.321, radEarth: 1.129, insol: 0.252, teqK: 197.3, color: 0x818cf8, desc: 'TRAPPIST-1 七星中體積最大者（1.13 R⊕、1.32 M⊕），與內側行星維持精密 Laplace 軌道共振。' },
      { key: 'trappist1h', name: 'TRAPPIST-1 h', shortName: '1h', type: '最外側冰質類地星 • 0.14× 照度', au: 0.06189, periodDays: 18.7729, e: 0.00567, inc: 89.805, massEarth: 0.326, radEarth: 0.755, insol: 0.144, teqK: 171.7, color: 0xa5b4fc, desc: '系統已知最外側且質量最小行星（0.33 M⊕、0.76 R⊕），公轉週期 18.77 天，整個七星系統皆可塞進水星軌道之內。' }
    ]
  },
  'Kepler-186': {
    id: 'Kepler-186',
    starName: 'Kepler-186 (M1V 紅矮星)',
    distLy: 579.2,
    starMassSolar: 0.544,
    starRadSolar: 0.523,
    starLumSolar: 0.055,
    starTeffK: 3755,
    starColor: 0xff8a4c,
    ra: 19.910,
    dec: 43.955,
    planets: [
      { key: 'k186b', name: 'Kepler-186 b', shortName: 'b', type: '高熱地球尺度星 • 37.4× 照度', au: 0.0343, periodDays: 3.8868, e: 0.0, inc: 89.60, massEarth: 1.24, radEarth: 1.07, insol: 37.37, teqK: 571, color: 0xfb923c, desc: '首見由克卜勒太空望遠鏡測繪之緊湊 M1V 內行星（1.07 R⊕）。' },
      { key: 'k186c', name: 'Kepler-186 c', shortName: 'c', type: '內側岩石世界 • 14.0× 照度', au: 0.0451, periodDays: 7.2673, e: 0.0, inc: 89.90, massEarth: 2.10, radEarth: 1.25, insol: 13.98, teqK: 464, color: 0xfbbf24, desc: '半徑 1.25 R⊕，軌道週期 7.27 天。' },
      { key: 'k186d', name: 'Kepler-186 d', shortName: 'd', type: '超級地球候選 • 7.2× 照度', au: 0.0781, periodDays: 13.3430, e: 0.0, inc: 89.10, massEarth: 2.54, radEarth: 1.40, insol: 7.20, teqK: 379, color: 0xf59e0b, desc: '半徑 1.40 R⊕，軌道週期 13.34 天。' },
      { key: 'k186e', name: 'Kepler-186 e', shortName: 'e', type: '亞金星照度行星 • 3.6× 照度', au: 0.1100, periodDays: 22.4077, e: 0.0, inc: 89.84, massEarth: 2.15, radEarth: 1.27, insol: 3.61, teqK: 319, color: 0xeab308, desc: '半徑 1.27 R⊕，軌道週期 22.41 天。' },
      { key: 'k186f', name: 'Kepler-186 f', shortName: 'f', type: '人類發現首顆宜居帶地球大小行星', au: 0.4320, periodDays: 129.9441, e: 0.04, inc: 89.96, massEarth: 1.71, radEarth: 1.17, insol: 0.30, teqK: 188, color: 0x38bdf8, desc: '2014 年 NASA 發布的歷史性發現：史上首顆位於宿主恆星宜居帶內且半徑接近地球（1.17 R⊕）的系外行星，年長 129.9 天，照度 0.30 S⊕。' }
    ]
  },
  'Proxima Cen': {
    id: 'Proxima Cen',
    starName: '比鄰星 Proxima Centauri (M5.5Ve)',
    distLy: 4.244,
    starMassSolar: 0.1221,
    starRadSolar: 0.1542,
    starLumSolar: 0.0017,
    starTeffK: 3042,
    starColor: 0xff6242,
    ra: 14.495,
    dec: -62.679,
    planets: [
      { key: 'prox_d', name: 'Proxima Cen d', shortName: 'd', type: '亞地球質量內行星 • 0.26 M⊕', au: 0.02881, periodDays: 5.1234, e: 0.0, inc: 133.0, massEarth: 0.26, radEarth: 0.692, insol: 1.814, teqK: 282, color: 0xfb923c, desc: 'VLT ESPRESSO 極高精度徑向速度測得之超輕行星（僅約火星兩倍半質量，0.26 M⊕），每 5.12 天繞比鄰星一圈。' },
      { key: 'prox_b', name: 'Proxima Cen b', shortName: 'b', type: '距太陽最近宜居帶行星 • 1.06 M⊕', au: 0.04848, periodDays: 11.1847, e: 0.0, inc: 133.0, massEarth: 1.055, radEarth: 1.02, insol: 0.641, teqK: 234, color: 0x38bdf8, desc: '距地球僅 4.244 光年！質量與地球相當（~1.06 M⊕），以 11.18 天公轉於比鄰星宜居帶（接收 0.64× 星光，速度 ~47.4 km/s）。' }
    ]
  },
  '55 Cnc': {
    id: '55 Cnc',
    starName: '巨蟹座 55 A (Copernicus • K0IV-V)',
    distLy: 41.05,
    starMassSolar: 0.905,
    starRadSolar: 0.943,
    starLumSolar: 0.635,
    starTeffK: 5172,
    starColor: 0xffd27d,
    ra: 8.876,
    dec: 28.330,
    planets: [
      { key: '55cnce', name: '55 Cancri e (Janssen)', shortName: 'e', type: '熔岩超級地球 • 17.7h 一年', au: 0.01544, periodDays: 0.7365, e: 0.05, inc: 83.59, massEarth: 7.99, radEarth: 1.875, insol: 2657.8, teqK: 1958, color: 0xef4444, desc: 'JWST 曾觀測到可能的二次大氣揮發氣層！8.0 M⊕ 超級地球，公轉僅 17.7 小時，地表被 2,658× 恆星輻射炙烤成熔岩洋。' },
      { key: '55cncb', name: '55 Cancri b (Galileo)', shortName: 'b', type: '熱木星 • 264 M⊕', au: 0.1180, periodDays: 14.6516, e: 0.0029, inc: 89.73, massEarth: 263.98, radEarth: 13.9, insol: 45.63, teqK: 700, color: 0xf59e0b, desc: '質量 0.83 木星質量的熱木星，每 14.65 天公轉一圈。' },
      { key: '55cncc', name: '55 Cancri c (Brahe)', shortName: 'c', type: '海王星類氣態行星 • 54.5 M⊕', au: 0.2470, periodDays: 44.3936, e: 0.088, inc: 89.73, massEarth: 54.47, radEarth: 8.51, insol: 10.41, teqK: 499, color: 0xfde047, desc: '與 b 星形成約 3:1 共振，公轉週期 44.39 天。' },
      { key: '55cncf', name: '55 Cancri f (Harriot)', shortName: 'f', type: '溫帶氣態巨行星 • 0.99× 照度', au: 0.8020, periodDays: 260.58, e: 0.063, inc: 89.73, massEarth: 44.81, radEarth: 7.59, insol: 0.99, teqK: 277, color: 0x38bdf8, desc: '剛好位於適溫帶內，接收相當於地球 0.99× 恆星輻照，質量 44.8 M⊕。' },
      { key: '55cncd', name: '55 Cancri d (Lipperhey)', shortName: 'd', type: '外側冷木星 • 1,232 M⊕', au: 5.600, periodDays: 4799.0, e: 0.0913, inc: 89.73, massEarth: 1232.5, radEarth: 13.0, insol: 0.02, teqK: 105, color: 0x818cf8, desc: '3.88 木星質量外側巨行星，位置類似太陽系木星（5.6 AU，13.1 年一圈）。' }
    ]
  }
};

export const SPACECRAFT_SCALE_DATA = [
  { id: 'iss', name: 'ISS 國際太空站', spanM: 109, widthM: 73, massKg: 420000, speedKms: 7.66, photoKey: 'iss', desc: '人類於太空組裝的最大載人軌道結構，全長 109 公尺（相當於美式足球場）× 寬 73 公尺，質量約 420 公噸。' },
  { id: 'jwst', name: 'JWST 韋伯太空望遠鏡', spanM: 21.2, widthM: 14.2, massKg: 6161, speedKms: 29.8, photoKey: 'jwst', desc: '遮陽板尺寸 21.2 × 14.2 公尺如網球場大，主鏡口徑 6.5 公尺（哈伯 2.4 公尺的 6.25 倍集光面積），發射質量 ~6,161 kg。' },
  { id: 'parker', name: 'Parker 帕克太陽探測器', spanM: 3.0, widthM: 2.3, massKg: 685, speedKms: 192.0, photoKey: 'parker', desc: '身長僅約 3 公尺（隔熱盾寬 2.3 公尺、質量 685 kg）如一輛小型房車，卻是人類速度最快的日冕探測器（192 km/s）。' },
  { id: 'roman', name: 'Roman 羅曼太空望遠鏡', spanM: 12.7, widthM: 6.5, massKg: 4166, speedKms: 29.8, photoKey: 'roman', desc: '全長 12.7 公尺 × 寬 6.5 公尺（含展開式太陽能遮陽翼），搭載與哈伯同級的 2.4 公尺輕量化主鏡，但 3 億像素 WFI 紅外視場達哈伯 100 倍以上。' },
  { id: 'hubble', name: 'Hubble 哈伯太空望遠鏡 (HST)', spanM: 13.2, widthM: 12.0, massKg: 11110, speedKms: 7.63, photoKey: 'hubble', desc: '機身長 13.2 公尺、太陽能翼展 12.0 公尺、質量 11.1 公噸，經典 2.4 公尺光學與紫外太空望遠鏡，與羅曼及韋伯同場 1:1 對照三代旗艦進化。' }
];

export const MICRO_SCALE_DATA = {
  isSimulation: true,
  atom: {
    name: '氫原子 Hydrogen Atom (¹H • Bohr 1s)',
    exp: -10.0,
    bohrRadiusM: 5.29177e-11,
    diameterM: 1.058e-10,
    massKg: 1.6735575e-27,
    hyperfineMHz: 1420.4058,
    wavelengthCm: 21.106,
    desc: '宇宙重子物質佔 75%（依質量）的最基本原子！波耳直徑 1.058 Å（1.06×10⁻¹⁰ m）、質量 1.6736×10⁻²⁷ kg；基態電子自旋翻轉釋放 21 公分（1420.4 MHz）中性氫譜線，使射電望遠鏡得以測繪整個銀河旋臂。（註：量子電子雲為機率密度物理模型，非光學影像）'
  },
  nucleus: {
    name: '質子與太陽核心核融合 (¹H Nucleus / p-p Fusion)',
    exp: -15.0,
    protonRadiusFm: 0.8414,
    diameterM: 1.68e-15,
    protonMassKg: 1.6726219e-27,
    solarFusionTonPerSec: 6.0e8,
    planckLengthM: 1.616e-35,
    desc: '質子半徑僅 0.84 飛米（8.4×10⁻¹⁶ m，原子核僅佔原子體積的 10⁻¹⁵）；太陽核心每秒經質子-質子鏈將約 6 億公噸氫融合為氦（約 400 萬噸轉化為 E=mc² 光熱支撐整個太陽系生態）。更深處 10⁻³⁵ m 為量子重力理論極限「普朗克長度」。（量子/核物理機率模擬）'
  }
};

export const REALISM_TIERS = {
  observed: {
    key: 'observed',
    tag: '🟢 實測資料',
    shortTag: '實測',
    cssClass: 'realism-badge-observed',
    desc: '核心方位、座標或遙測數據直接來自 NASA / ESA / JPL / USGS 實測公開資料集。'
  },
  hybrid: {
    key: 'hybrid',
    tag: '🟡 比例壓縮',
    shortTag: '壓縮',
    cssClass: 'realism-badge-hybrid',
    desc: '軌道根數或相對位置依據實測科學參數計算，但星體半徑或軌道間距採對數／視覺比例壓縮以利同框觀察。'
  },
  simulated: {
    key: 'simulated',
    tag: '🟣 物理模擬',
    shortTag: '模擬',
    cssClass: 'realism-badge-simulated',
    desc: '依據物理方程式、量子波函數、廣義相對論近似或科學高程基準進行程序化模擬呈現。'
  }
};

export const LAYERS = [
  { id: 0,  key: 'cmb',          code: 'L0',  exp: 26.95, realismTier: 'observed',  en: 'COSMIC HORIZON & CMB',   zh: '可觀測宇宙與微波背景',       desc: '直徑 930 億光年（8.8×10²⁶ m）可觀測宇宙視界，展示 NASA/ESA Planck 全天宇宙微波背景輻射與哈伯極深空場（HUDF）。' },
  { id: 1,  key: 'cosmic_web',   code: 'L1',  exp: 25.8,  realismTier: 'hybrid',    en: 'COSMIC WEB',             zh: '宇宙網與獨立超星系團',       desc: '五大 NASA/NED 實測超星系團（拉尼亞凱亞、室女、夏普力、英仙-雙魚、后髮），彼此依真實赤經赤緯獨立分佈。' },
  { id: 2,  key: 'local_group',  code: 'L2',  exp: 22.5,  realismTier: 'observed',  en: 'LOCAL GROUP GALAXIES',   zh: '本星系群 / 星系團實景',      desc: '約 300–1,000 萬光年尺度：依 J2000 真實方位呈現銀河系、仙女座 M31、三角座 M33 與大小麥哲倫星系（或室女座 M87 等成員）。' },
  { id: 3,  key: 'galaxy',       code: 'L3',  exp: 21.0,  realismTier: 'hybrid',    en: 'GALAXY CORE',            zh: '主星系結構與暗塵埃帶',       desc: '銀河系直徑 10.57 萬光年（10²¹ m），依據 NASA / HST / Chandra 數據呈現棒旋結構與銀心 Sgr A* 分支。' },
  { id: 4,  key: 'interstellar', code: 'L4',  exp: 17.6,  realismTier: 'hybrid',    en: 'STARS & NEBULAE',        zh: '鄰近恆星與發射星雲',         desc: '近域恆星與造星區：太陽、比鄰星、南門二、天狼星、織女星、參宿四（764 R☉）、TRAPPIST-1，以及獵戶、鷹狀與羅曼首拍船底座星雲。' },
  { id: 5,  key: 'oort',         code: 'L5',  exp: 15.8,  realismTier: 'hybrid',    en: 'OORT CLOUD & HELIOPAUSE',zh: '歐特雲與太陽圈邊界',         desc: '約 4,200–100,000 AU：航海家一號（173 AU, +35°）與二號（143 AU, -48°）超越日球層頂（121 AU）進入星際介質。' },
  { id: 6,  key: 'solar_system', code: 'L6',  exp: 13.5,  realismTier: 'hybrid',    en: 'KEPLERIAN SYSTEM',       zh: '太陽系 / 真實系外行星 / S星', desc: '克卜勒軌道視界：太陽系八大行星+冥王星+帕克/JWST/Roman 雙旗艦，或 NASA 實證系外系統（TRAPPIST-1 等），或 Sgr A* S 星群。' },
  { id: 7,  key: 'planet',       code: 'L7',  exp: 8.5,   realismTier: 'hybrid',    en: 'PLANETARY ORBIT',        zh: '地月系統 / 行星軌道視角',    desc: '約 31.6 萬公里：NASA 晝夜地球、流動雲層、真實軌道月球（5.145° 傾角 / 1.022 km/s）、在軌衛星或外行星近景。' },
  { id: 8,  key: 'orbital',      code: 'L8',  exp: 7.0,   realismTier: 'hybrid',    en: 'ORBITAL HORIZON',        zh: '近地軌道與大陸板塊帶',       desc: '1 萬公里尺度俯瞰行星曲率、雲系鋒面與地殼板塊斷層交界。' },
  { id: 9,  key: 'regional',     code: 'L9',  exp: 6.2,   realismTier: 'hybrid',    en: 'REGIONAL BASIN',         zh: '低空區域海域與地表',         desc: '約 1,580 公里尺度穿過平流層雲幕，即將抵達鎖定的地表目標或世界奇景。' },
  { id: 10, key: 'surface',      code: 'L10', exp: 5.6,   realismTier: 'observed',  en: 'SURFACE / WONDER',       zh: '地表實景地形與世界奇景',     desc: '約 400 公里島嶼尺度或世界奇景 3D 實景，支援 360° 環景檢視，並可繼續下潛至航太載具與量子微觀尺度。' },
  { id: 11, key: 'spacecraft',   code: 'L11', exp: 2.0,   realismTier: 'hybrid',    en: 'SPACECRAFT SCALE',       zh: '太空載具 1:1 實體對比',      desc: '約 100 公尺尺度：1:1 同場檢視 ISS（109 m）、JWST 韋伯（21.2 m）、Hubble 哈伯（13.2 m）、Roman 羅曼（12.7 m）與 Parker 探測器（3.0 m）。' },
  { id: 12, key: 'micro',        code: 'L12', exp: -10.0, realismTier: 'simulated', en: 'QUANTUM & NUCLEAR',      zh: '量子原子與核物理微觀尺度',   desc: '10⁻¹⁰ m（氫原子 1.06 Å / 21 cm 譜線）直抵 10⁻¹⁵ m（質子半徑 0.84 fm 與太陽核心 p-p 核融合），以物理機率模型呈現。' }
];

export const MIN_EXP = -15.3;
export const MAX_EXP = 26.95;
export const TIME_PRESETS = [1, 1e4, 3.15576e6, 3.15576e7, 0];

export function formatTimeMultiplier(mult) {
  if (mult <= 0) return { short: '暫停', full: '0× 暫停' };
  if (mult < 1.5) return { short: '1× 真實', full: '1× 真實即時 (1秒=1秒)' };
  if (mult < 1000) return { short: `${Math.round(mult)}×`, full: `${Math.round(mult)}× (1秒=${Math.round(mult)}秒)` };
  if (mult < 86400) return { short: `${(mult / 1000).toFixed(1)}k×`, full: `${(mult / 1000).toFixed(1)}k× (1秒=${(mult / 3600).toFixed(1)}時)` };
  const daysPerSec = mult / 86400;
  if (daysPerSec < 365.256) return { short: `${(mult / 1e6).toFixed(1)}M×`, full: `${(mult / 1e6).toFixed(2)}M× (1秒=${daysPerSec.toFixed(1)}天)` };
  return { short: `${(mult / 1e7).toFixed(1)}×10⁷×`, full: `${(mult / 1e6).toFixed(1)}M× (1秒=${(daysPerSec / 365.256).toFixed(2)}年)` };
}

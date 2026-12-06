// ============================================================================
// NASA/NED Superclusters, Solar System, Zodiac, NORAD Satellites & Asset Paths
// ============================================================================

export const ASSET_PATHS = {
  earth_bump: 'assets/earth_bump.jpg',
  earth_day: 'assets/earth_day.jpg',
  earth_night: 'assets/earth_night.jpg',
  earth_water: 'assets/earth_water.jpg',
  machu_dem: 'assets/machu_dem.png',
  photo_colosseum: 'assets/photo_colosseum.jpg',
  photo_giza: 'assets/photo_giza.jpg',
  photo_machu: 'assets/photo_machu.jpg',
  photo_taiwan: 'assets/photo_taiwan.jpg',
  photo_taj: 'assets/photo_taj.jpg',
  planet_jupiter: 'assets/planet_jupiter.jpg',
  planet_mars: 'assets/planet_mars.jpg',
  planet_mercury: 'assets/planet_mercury.jpg',
  planet_moon: 'assets/planet_moon.jpg',
  planet_neptune: 'assets/planet_neptune.jpg',
  planet_saturn: 'assets/planet_saturn.jpg',
  planet_uranus: 'assets/planet_uranus.jpg',
  planet_venus: 'assets/planet_venus.jpg',
  sat_photo_f5: 'assets/sat_photo_f5.jpg',
  sat_photo_f7: 'assets/sat_photo_f7.jpg',
  sat_photo_gps3: 'assets/sat_photo_gps3.jpg',
  sat_photo_himawari9: 'assets/sat_photo_himawari9.jpg',
  sat_photo_hubble: 'assets/sat_photo_hubble.jpg',
  sat_photo_iss: 'assets/sat_photo_iss.jpg',
  sat_photo_tiangong: 'assets/sat_photo_tiangong.jpg',
  taiwan_dem: 'assets/taiwan_dem.png',
  taiwan_orbital: 'assets/taiwan_orbital.jpg',
  taiwan_sat: 'assets/taiwan_sat.jpg',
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
    relFlux: 1.00, fluxWm2: '1,361 W/m²', visBrightness: 1.05,
    l4Palette: { oceanDeep: [0.012, 0.055, 0.145], oceanMid: [0.025, 0.125, 0.275], shallow: [0.055, 0.345, 0.455], landA: [0.09, 0.27, 0.12], landB: [0.68, 0.56, 0.40], atmo: [0.28, 0.68, 1.0] },
    metrics: { '質量 / 體積': '1.00 M⊕ / 1.00 V⊕', '直徑 / 逃逸': '12,756 km / 11.2 km/s', '公轉 / 速度': '365.26 天 / 29.78 km/s', '相對亮度': '1.00× (1,361 W/m²)' }
  },
  {
    poiIdx: 1, key: 'mercury', name: '水星 Mercury', shortName: '水星', type: '最內側類地星 • 強日照 6.67×',
    desc: '距離太陽最近且體積質量最小的行星（NASA MESSENGER 實測直徑 4,879 km、質量 3.301×10²³ kg = 0.0553 M⊕、體積 0.056 V⊕、金屬核心佔半徑 85%）。軌道離心率達 0.2056、傾角 7.00°，公轉平均速度高達 47.36 km/s（87.97 天一圈），近日點速度為遠日點的 1.52 倍；採 3:2 自轉公轉軌道共振（恆星自轉 58.65 天），幾乎無大氣，日照強度為地球的 6.67 倍（9,083 W/m²），晝夜溫差逾 600°C。',
    au: 0.387, aVis: 5.2, e: 0.2056, inc: 7.00, asc: 48.3, peri: 29.1, L0: 252.251, varpi: 77.456, obliq: 0.03, periodDays: 87.969, rotHours: 1407.6, rad: 0.32,
    massEarth: 0.0553, volEarth: 0.0562, diamKm: 4879, orbVelKms: 47.36, escVelKms: 4.25,
    relFlux: 6.67, fluxWm2: '9,083 W/m²', visBrightness: 2.15,
    l4Palette: { oceanDeep: [0.22, 0.21, 0.20], oceanMid: [0.34, 0.33, 0.31], shallow: [0.44, 0.42, 0.40], landA: [0.46, 0.44, 0.42], landB: [0.64, 0.62, 0.58], atmo: [0.75, 0.72, 0.68] },
    metrics: { '質量 / 體積': '0.055 M⊕ / 0.056 V⊕', '直徑 / 逃逸': '4,879 km / 4.25 km/s', '公轉 / 速度': '87.97 天 / 47.36 km/s', '相對亮度': '6.67× (9,083 W/m²)' }
  },
  {
    poiIdx: 2, key: 'venus', name: '金星 Venus', shortName: '金星', type: '逆向自轉類地星 • 日照 1.91×',
    desc: '體積與質量最接近地球的「姊妹星」（NASA Magellan 雷達測繪直徑 12,104 km、質量 4.867×10²⁴ kg = 0.815 M⊕、體積 0.857 V⊕）。擁有 92 大氣壓濃密 CO₂（96.5%）與硫酸雲層，失控溫室效應使地表均溫高達 464°C（足以熔化鉛）。自轉軸傾角 177.36° 呈極緩慢逆向自轉（-243.02 地球日，長於其 224.70 天公轉週期），平均公轉速度 35.02 km/s；0.723 AU 處太陽照度達地球 1.91 倍（2,601 W/m²）。',
    au: 0.723, aVis: 7.2, e: 0.0068, inc: 3.39, asc: 76.7, peri: 54.9, L0: 181.980, varpi: 131.533, obliq: 177.36, periodDays: 224.701, rotHours: -5832.5, rad: 0.48,
    massEarth: 0.815, volEarth: 0.857, diamKm: 12104, orbVelKms: 35.02, escVelKms: 10.36,
    relFlux: 1.91, fluxWm2: '2,601 W/m²', visBrightness: 1.55,
    l4Palette: { oceanDeep: [0.65, 0.48, 0.24], oceanMid: [0.78, 0.62, 0.36], shallow: [0.88, 0.76, 0.52], landA: [0.82, 0.66, 0.38], landB: [0.94, 0.84, 0.62], atmo: [0.98, 0.82, 0.48] },
    metrics: { '質量 / 體積': '0.815 M⊕ / 0.857 V⊕', '直徑 / 逃逸': '12,104 km / 10.4 km/s', '公轉 / 速度': '224.7 天 / 35.02 km/s', '相對亮度': '1.91× (2,601 W/m²)' }
  },
  {
    poiIdx: 3, key: 'mars', name: '火星 Mars', shortName: '火星', type: '紅色類地行星 • 日照 0.43×',
    desc: '地表覆蓋氧化鐵塵埃的紅色類地行星（NASA Viking / MRO / Perseverance 實測直徑 6,792 km、質量 6.417×10²³ kg = 0.107 M⊕、體積 0.151 V⊕），擁有太陽系最高火山「奧林帕斯山（高 21.9 km）」與長逾 4,000 公里的水手號峽谷。自轉週期 24.62 小時與軸傾角 25.19° 極近似地球，以 24.07 km/s 公轉（686.98 天一圈）；1.524 AU 處日照降至地球的 43%（586 W/m²），稀薄 CO₂ 大氣壓僅地球 0.6%。',
    au: 1.524, aVis: 12.2, e: 0.0934, inc: 1.85, asc: 49.6, peri: 286.5, L0: 355.453, varpi: 336.041, obliq: 25.19, periodDays: 686.980, rotHours: 24.6229, rad: 0.40,
    massEarth: 0.107, volEarth: 0.151, diamKm: 6792, orbVelKms: 24.07, escVelKms: 5.03,
    relFlux: 0.43, fluxWm2: '586 W/m²', visBrightness: 0.78,
    l4Palette: { oceanDeep: [0.36, 0.14, 0.08], oceanMid: [0.54, 0.22, 0.12], shallow: [0.68, 0.32, 0.18], landA: [0.62, 0.28, 0.15], landB: [0.82, 0.48, 0.28], atmo: [0.92, 0.54, 0.36] },
    metrics: { '質量 / 體積': '0.107 M⊕ / 0.151 V⊕', '直徑 / 逃逸': '6,792 km / 5.03 km/s', '公轉 / 速度': '687.0 天 / 24.07 km/s', '相對亮度': '0.43× (586 W/m²)' }
  },
  {
    poiIdx: 4, key: 'jupiter', name: '木星 Jupiter', shortName: '木星', type: '氣態巨行星 • 弱日照 0.037×',
    desc: '太陽系質量與體積最大的氣態巨行星（NASA Cassini / Juno 實測赤道直徑 142,984 km、質量 1.898×10²⁷ kg = 317.8 M⊕、體積達地球 1,321 倍，質量超過其餘七大行星總和的 2.5 倍）。自轉僅 9.925 小時（全太陽系最快，比地球快 2.41 倍），高速噴流形成氨冰雲帶與持續逾三百年的反氣旋「大紅斑」；擁有 95 顆已知衛星（含伽利略四大衛星），在 5.204 AU 以 13.07 km/s 公轉（11.86 年一圈），日照僅地球 3.7%（50.3 W/m²）。',
    au: 5.204, aVis: 16.5, e: 0.0489, inc: 1.30, asc: 100.5, peri: 273.9, L0: 34.404, varpi: 14.754, obliq: 3.13, periodDays: 4332.589, rotHours: 9.9250, rad: 1.28,
    massEarth: 317.8, volEarth: 1321.0, diamKm: 142984, orbVelKms: 13.07, escVelKms: 59.5,
    relFlux: 0.037, fluxWm2: '50.3 W/m²', visBrightness: 0.48,
    l4Palette: { oceanDeep: [0.46, 0.30, 0.20], oceanMid: [0.66, 0.50, 0.38], shallow: [0.82, 0.72, 0.58], landA: [0.74, 0.54, 0.38], landB: [0.88, 0.78, 0.66], atmo: [0.86, 0.72, 0.56] },
    metrics: { '質量 / 體積': '317.8 M⊕ / 1,321 V⊕', '直徑 / 逃逸': '142,984 km / 59.5 km/s', '公轉 / 速度': '11.86 年 / 13.07 km/s', '相對亮度': '0.037× (50.3 W/m²)' }
  },
  {
    poiIdx: 5, key: 'saturn', name: '土星 Saturn', shortName: '土星', type: '環狀巨行星 • 微光 0.011×',
    desc: '以壯麗冰晶行星環與卡西尼環縫聞名的氣態巨行星（NASA Cassini 實測赤道直徑 120,536 km、質量 5.683×10²⁶ kg = 95.16 M⊕、體積 763.6 V⊕、平均密度 0.687 g/cm³ 低於液態水）。主環寬逾 28 萬公里但平均厚度僅 10–100 公尺；擁有 274 顆已確認衛星（含具濃厚氮氣與液態甲烷湖的泰坦星與噴發冰泉的恩克拉多斯）。自轉 10.656 小時、軸傾角 26.73°，在 9.582 AU 以 9.68 km/s 公轉（29.46 年一圈），日照僅地球 1.1%（14.8 W/m²）。',
    au: 9.582, aVis: 20.8, e: 0.0565, inc: 2.49, asc: 113.7, peri: 338.7, L0: 49.944, varpi: 92.432, obliq: 26.73, periodDays: 10759.22, rotHours: 10.656, rad: 1.06, ring: 'saturn',
    massEarth: 95.16, volEarth: 763.6, diamKm: 120536, orbVelKms: 9.68, escVelKms: 35.5,
    relFlux: 0.011, fluxWm2: '14.8 W/m²', visBrightness: 0.36,
    l4Palette: { oceanDeep: [0.54, 0.46, 0.32], oceanMid: [0.72, 0.64, 0.48], shallow: [0.86, 0.78, 0.62], landA: [0.78, 0.68, 0.50], landB: [0.90, 0.84, 0.68], atmo: [0.90, 0.80, 0.58] },
    metrics: { '質量 / 體積': '95.2 M⊕ / 764 V⊕', '直徑 / 逃逸': '120,536 km / 35.5 km/s', '公轉 / 速度': '29.46 年 / 9.68 km/s', '相對亮度': '0.011× (14.8 W/m²)' }
  },
  {
    poiIdx: 6, key: 'uranus', name: '天王星 Uranus', shortName: '天王星', type: '橫躺冰巨星 • 微光 0.0027×',
    desc: '第一顆由望遠鏡發現的行星（NASA Voyager 2 實測赤道直徑 51,118 km、質量 8.681×10²⁵ kg = 14.54 M⊕、體積 63.1 V⊕），內部由水、氨與甲烷高壓冰幔構成，大氣甲烷吸收紅光呈現淡青色。最獨特之處在於自轉軸傾角達 97.77° 幾乎橫躺於公轉軌道面上逆向滾動（-17.24 小時），造成南北極各長達 42 年的極晝與極夜；在 19.201 AU 以 6.80 km/s 公轉（84.02 年一圈），日照僅地球 0.27%（3.69 W/m²）。',
    au: 19.201, aVis: 24.4, e: 0.0457, inc: 0.77, asc: 74.0, peri: 96.9, L0: 313.232, varpi: 170.964, obliq: 97.77, periodDays: 30688.5, rotHours: -17.24, rad: 0.72, ring: 'uranus',
    massEarth: 14.54, volEarth: 63.08, diamKm: 51118, orbVelKms: 6.80, escVelKms: 21.3,
    relFlux: 0.0027, fluxWm2: '3.69 W/m²', visBrightness: 0.26,
    l4Palette: { oceanDeep: [0.22, 0.56, 0.64], oceanMid: [0.36, 0.72, 0.80], shallow: [0.58, 0.86, 0.92], landA: [0.46, 0.78, 0.86], landB: [0.74, 0.92, 0.96], atmo: [0.56, 0.88, 0.96] },
    metrics: { '質量 / 體積': '14.5 M⊕ / 63.1 V⊕', '直徑 / 逃逸': '51,118 km / 21.3 km/s', '公轉 / 速度': '84.02 年 / 6.80 km/s', '相對亮度': '0.0027× (3.69 W/m²)' }
  },
  {
    poiIdx: 7, key: 'neptune', name: '海王星 Neptune', shortName: '海王星', type: '最外側冰巨星 • 極暗 0.0011×',
    desc: '太陽系最外側的大行星，1846 年由軌道攝動數學預測而發現（NASA Voyager 2 實測赤道直徑 49,528 km、質量 1.024×10²⁶ kg = 17.15 M⊕、體積 57.7 V⊕）。雖然距日達 30.047 AU（日照僅地球千分之一，1.51 W/m²），但內部釋放熱量高達吸收陽光的 2.6 倍，驅動時速逾 2,100 公里的太陽系最強超音速風暴；自轉 16.11 小時、以 5.43 km/s 緩慢公轉（164.79 年一圈），最大衛星海衛一為逆行捕獲的古柏帶天體。',
    au: 30.047, aVis: 27.6, e: 0.0113, inc: 1.77, asc: 131.8, peri: 273.2, L0: 304.880, varpi: 44.971, obliq: 28.32, periodDays: 60195.0, rotHours: 16.11, rad: 0.70,
    massEarth: 17.15, volEarth: 57.74, diamKm: 49528, orbVelKms: 5.43, escVelKms: 23.5,
    relFlux: 0.0011, fluxWm2: '1.51 W/m²', visBrightness: 0.20,
    l4Palette: { oceanDeep: [0.06, 0.16, 0.44], oceanMid: [0.12, 0.28, 0.68], shallow: [0.24, 0.46, 0.88], landA: [0.18, 0.36, 0.78], landB: [0.44, 0.64, 0.94], atmo: [0.32, 0.58, 1.0] },
    metrics: { '質量 / 體積': '17.1 M⊕ / 57.7 V⊕', '直徑 / 逃逸': '49,528 km / 23.5 km/s', '公轉 / 速度': '164.8 年 / 5.43 km/s', '相對亮度': '0.0011× (1.51 W/m²)' }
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
  { id: 'iss', catnr: 25544, celestrakGroup: 'stations', name: 'ISS 國際太空站', type: 'LEO 載人太空站 • ~420 km', desc: '人類最大在軌太空實驗室，繞地速度約 7.66 km/s，每 92.9 分鐘繞行地球一圈。', color: '#38bdf8', epoch: '2026-12-05T00:07:04.568736', mm: 15.49723, periodMin: 92.92, e: 0.00073, inc: 51.63, raan: 174.72, argp: 96.234, M0: 263.949, altKm: 425, vKms: 7.66, rVis: 8.31 },
  { id: 'tiangong', catnr: 48274, celestrakGroup: 'stations', name: '天宮太空站 (CSS)', type: 'LEO 載人太空站 • ~390 km', desc: '由天和核心艙與問天、夢天實驗艙組成的模組化太空站，傾角 41.5°。', color: '#fbbf24', epoch: '2026-12-05T02:42:05.545152', mm: 15.600207, periodMin: 92.31, e: 0.00083, inc: 41.471, raan: 3.223, argp: 357.243, M0: 2.836, altKm: 395, vKms: 7.68, rVis: 8.3 },
  { id: 'hubble', catnr: 20580, celestrakGroup: 'science', name: '哈伯太空望遠鏡 (HST)', type: 'LEO 光學望遠鏡 • ~520 km', desc: 'NASA/ESA 經典太空望遠鏡，1990 年發射至今已觀測逾 150 萬次深空目標。', color: '#c084fc', epoch: '2026-12-05T05:59:23.043264', mm: 15.325126, periodMin: 93.96, e: 0.00018, inc: 28.475, raan: 349.874, argp: 242.595, M0: 117.445, altKm: 475, vKms: 7.63, rVis: 8.33 },
  { id: 'f5', catnr: 42920, celestrakGroup: 'resource', name: '福衛五號 (FORMOSAT-5)', type: '台灣首顆自製遙測衛星 • ~720 km', desc: '台灣國家太空中心（TASA）自主研製的光學遙測衛星，採 98.2° 太陽同步極地軌道每日飛越台灣。', color: '#34d399', epoch: '2026-12-05T05:14:41.135424', mm: 14.509308, periodMin: 99.25, e: 0.00102, inc: 98.211, raan: 50.584, argp: 278.626, M0: 81.377, altKm: 730, vKms: 7.49, rVis: 8.42 },
  { id: 'f7', catnr: 44343, celestrakGroup: 'weather', name: '福衛七號 (FORMOSAT 7-3)', type: '台美掩星氣象衛星 • ~550 km', desc: '由 6 顆衛星組成的氣象觀測星系，利用 GNSS 無線電掩星精準量測大氣溫濕度剖面。', color: '#2dd4bf', epoch: '2026-12-04T15:05:44.041344', mm: 15.109412, periodMin: 95.3, e: 0.00009, inc: 23.999, raan: 84.434, argp: 125.215, M0: 234.845, altKm: 540, vKms: 7.59, rVis: 8.35 },
  { id: 'himawari9', catnr: 41836, celestrakGroup: 'weather', name: '向日葵九號 (Himawari-9)', type: 'GEO 地球同步氣象衛星 • 35,786 km', desc: '日本氣象廳靜止氣象衛星，懸停於東經 140.7° 赤道上空，與地球自轉同步監測台灣與西太平洋颱風。', color: '#f472b6', epoch: '2026-12-05T05:02:41.179776', mm: 1.002718, periodMin: 1436.1, e: 0.00018, inc: 0.015, raan: 322.599, argp: 349.086, M0: 338.745, altKm: 35794, vKms: 3.07, rVis: 12.2 },
  { id: 'gps3', catnr: 43873, celestrakGroup: 'gps-ops', name: 'GPS III SV01 (導航衛星)', type: 'MEO 全球定位軌道 • 20,200 km', desc: '美國第三代 GPS 導航衛星，運行於 20,200 公里中地球軌道，每日精準繞行地球兩圈。', color: '#fb923c', epoch: '2026-12-04T18:26:29.372064', mm: 2.005676, periodMin: 717.96, e: 0.00419, inc: 55.799, raan: 85.461, argp: 198.077, M0: 334.61, altKm: 20189, vKms: 3.87, rVis: 10.6 }
];

export const EARTH_SITES = [
  { id: 'taiwan', shortName: '台灣本島', name: '台灣本島 • 造山島弧', type: '歐亞/菲律賓海板塊 • 島嶼地形', lat: 23.5, lon: 121.0, desc: '歐亞板塊與菲律賓海板塊擠壓隆起的年輕造山島嶼，南北長約 394 公里、玉山高達 3,952 公尺。', metrics: { '地理座標': '23.50°N, 121.00°E', '最高主峰': '3,952 m (玉山)', '島嶼縱長': '約 394 km', '模式': '400km 衛星地形' } },
  { id: 'giza', shortName: '吉薩金字塔', name: '吉薩大金字塔 • 世界奇景', type: '埃及開羅 • 3D 實景重建', lat: 29.9792, lon: 31.1342, desc: '古代世界七大奇蹟唯一現存建築，建於約西元前 2570 年。以石灰岩巨石精準對齊正北，搭配卡夫拉與孟卡拉金字塔及人面獅身像。', metrics: { '地理座標': '29.98°N, 31.13°E', '現存/原高': '138.5 m / 146.6 m', '底邊長度': '230.3 m', '建造年代': '約西元前 2570 年' } },
  { id: 'machu', shortName: '馬丘比丘', name: '馬丘比丘 • 世界奇景', type: '秘魯安地斯 • 3D 實景重建', lat: -13.1633, lon: -72.5456, desc: '坐落於海拔 2,430 公尺安地斯山脊的 15 世紀印加天空之城，以無灰漿花崗岩神殿、翠綠梯田與瓦納比丘尖峰聞名。', metrics: { '地理座標': '13.16°S, 72.55°W', '遺址海拔': '2,430 m (UNESCO)', '建造年代': '約西元 1450 年', '文明歸屬': '印加帝國' } },
  { id: 'taj', shortName: '泰姬瑪哈陵', name: '泰姬瑪哈陵 • 世界奇景', type: '印度阿格拉 • 3D 實景重建', lat: 27.1750, lon: 78.0419, desc: '蒙兀兒皇帝沙賈汗建於 1631–1653 年的白色大理石陵墓，總高 73 公尺，融合波斯穹頂、四座宣禮塔與四分水景園林。', metrics: { '地理座標': '27.18°N, 78.04°E', '建築總高': '73 m (240 ft)', '園區面積': '17 公頃', '建造年代': '1631–1653 年' } },
  { id: 'colosseum', shortName: '羅馬競技場', name: '羅馬競技場 • 世界奇景', type: '義大利羅馬 • 3D 實景重建', lat: 41.8903, lon: 12.4922, desc: '建於西元 70–80 年的世界最大古代圓形劇場，四層洞石拱廊外牆高 48 公尺，橢圓長短軸 188×156 公尺。', metrics: { '地理座標': '41.89°N, 12.49°E', '外牆高度': '48 m (四層拱廊)', '橢圓尺寸': '188 m × 156 m', '建造年代': '西元 70–80 年' } }
];

export const LAYERS = [
  { id: 0, code: 'L1', exp: 26.0, en: 'COSMIC WEB',        zh: '可觀測宇宙與獨立超星系團', desc: '五大超星系團彼此完全獨立（~105 億光年尺度）。拖曳 360° 瞄準或點擊任一超星系團，滾輪無縫推進。' },
  { id: 1, code: 'L2', exp: 21.0, en: 'GALAXY CORE',       zh: '主星系結構與暗塵埃帶',     desc: '銀河系直徑約 10.5 萬光年（10²¹ m），依據 NASA / HST / Chandra 數據呈現真實星系形態。' },
  { id: 2, code: 'L3', exp: 13.5, en: 'KEPLERIAN SYSTEM',  zh: '太陽系 / 黑洞外部軌道',    desc: '約 211 AU 尺度（涵蓋海王星 30 AU 與古柏帶，或 Sgr A* 外部 S2 恆星軌道），呈現克卜勒定律與相對照度。' },
  { id: 3, code: 'L4', exp: 8.5,  en: 'PLANETARY ORBIT',   zh: '地月系統 / 行星軌道視角',  desc: '約 31.6 萬公里（地月距離 38.4 萬公里尺度），呈現 NASA 晝夜地球、流動雲層、5.14° 月球與世界奇景。' },
  { id: 4, code: 'L5', exp: 7.0,  en: 'ORBITAL HORIZON',   zh: '近地軌道與大陸板塊帶',     desc: '1 萬公里尺度俯瞰行星曲率、雲系鋒面與地殼板塊斷層交界。' },
  { id: 5, code: 'L6', exp: 6.2,  en: 'REGIONAL BASIN',    zh: '低空區域海域與地表',       desc: '約 1,580 公里尺度穿過平流層雲幕，即將抵達鎖定的地表目標或世界奇景。' },
  { id: 6, code: 'L7', exp: 5.6,  en: 'SURFACE / WONDER',  zh: '終局：地表地形 / 世界奇景', desc: '約 400 公里島嶼尺度或世界奇景 3D 實景，支援 360° 環景檢視與雷射掃描。' }
];

export const MIN_EXP = 5.48;
export const MAX_EXP = 26.0;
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

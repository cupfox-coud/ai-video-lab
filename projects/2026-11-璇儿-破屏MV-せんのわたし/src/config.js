// 全片集中配置：色板、字体、卡点、歌词、素材路径
// 所有时间单位为秒，对应定稿 BGM（119.56 s）

export const W = 1920, H = 1080;          // 输出画幅
export const SS = 2;                      // 屏幕内容超采样：推镜（最多约 4 倍）时 UI 与线稿仍然锐利
export const DUR = 119.56;

export const PAL = {
  bone: '#eee4d9',
  sage: '#7e8973',
  pink: '#d19c9f',
  red: '#a52640',
  graphite: '#222c2a',
  ink: '#141918',
  panel: '#232a29',
  panel2: '#232b29',
  line: 'rgba(238,228,217,0.09)',
  text: '#e4dccf',
  textDim: '#9ba399',
  sky: '#9ad7e6',
  skyDeep: '#3d8fb0',
  warm: '#ffd59a',
};

export const FONT = {
  ui: '"Inter", "Noto Sans SC", "Yu Gothic UI", sans-serif',
  cjk: '"Noto Sans SC", "Yu Gothic UI", sans-serif',
  mono: '"Cascadia Mono", "Consolas", monospace',
  lyric: '"Shippori Mincho B1", "Yu Mincho", serif',
};

// 节奏骨架（来自 05_动画BGM/定稿/踩点表.md 与 节拍数据.json）
export const CUE = {
  firstSound: 0.42,
  verseIn: 12.41,
  buildIn: 20.90,
  triplet1: [29.55, 31.17, 32.96],
  silence1: [39.83, 41.35],
  drop1: 41.35,
  reentry: [44.81, 47.96, 51.79],
  stabs: [58.64, 59.92, 64.45, 66.71],
  triplet2: [73.72, 75.41, 77.11],
  stop: [79.77, 82.44],
  triplet3: [87.48, 89.15, 90.85],
  silence2: [99.73, 102.57],
  gap: [105.13, 105.92],
  drop2: 105.92,
  stabsEnd: [113.48, 114.32],
  tail: 117.19,
};

// 歌词：文本按定稿歌词（ASR 文本有误，只采用其时间）；
// ASR 漏识别的两句重复合唱按乐句间隔补齐（标 est）
export const LYRICS = [
  { s: 13.76, e: 17.46, jp: 'こごえた手に　ぬくもりひとつ', zh: '冻僵的手上，有一份温暖' },
  { s: 17.60, e: 21.20, jp: '闇にひらき　千に散りゆく', zh: '在黑暗中绽开，散作千份' },
  { s: 21.20, e: 24.58, jp: 'かえれ…', zh: '回来吧……', whisper: true },
  { s: 27.48, e: 30.94, jp: 'かえれ　かえれ　せんのわたし', zh: '回来吧，回来吧，千个我', chant: true },
  { s: 31.00, e: 34.50, jp: 'かえれ　かえれ　せんのわたし', zh: '回来吧，回来吧，千个我', chant: true, est: true },
  { s: 34.58, e: 37.82, jp: 'ひとつになれ　闇をひらけ', zh: '合而为一，把黑暗撑开', chant: true },
  { s: 37.82, e: 41.26, jp: 'かえれ　かえれ　せんのわたし', zh: '回来吧，回来吧，千个我', chant: true },
  { s: 71.78, e: 75.40, jp: '目を閉じれば　争いはやむ', zh: '闭上眼，厮杀便停歇' },
  { s: 75.40, e: 78.80, jp: '長い髪が　灯りをつなぐ', zh: '长发把灯火连在一起' },
  { s: 78.80, e: 83.84, jp: 'いきて…', zh: '活下去……', whisper: true },
  { s: 85.38, e: 88.70, jp: 'いきて　いきて　せんのわたし', zh: '活下去，活下去，千个我', chant: true },
  { s: 88.70, e: 91.85, jp: 'いきて　いきて　せんのわたし', zh: '活下去，活下去，千个我', chant: true, est: true },
  { s: 91.90, e: 95.60, jp: '空の下で　灯りともせ', zh: '在天空下点亮灯火', chant: true },
  { s: 95.60, e: 98.86, jp: 'いきて　いきて　せんのわたし', zh: '活下去，活下去，千个我', chant: true },
  { s: 101.66, e: 106.28, jp: '青空の下で', zh: '在青空之下' },
];

// 逐词时间（来自 ASR；第二遍合唱按乐句间隔估计）
export const WORDS = {
  kaere2: [[30.94, 'かえれ'], [31.80, 'かえれ']],
  sen2: [32.80, 34.40, 'せんのわたし'],
  hitotsu: [[34.58, 'ひ'], [35.02, 'と'], [35.22, 'つ'], [35.42, 'に'], [35.62, 'な'], [35.86, 'れ']],
  merge: 35.62,            // 「なれ」：合并落点
  yami: 36.40, wo: 36.66, hirake: [36.94, 37.82],
  kaere4: [[37.82, 'か'], [38.26, 'え'], [38.54, 'れ'], [38.74, 'か'], [39.10, 'え'], [39.36, 'れ']],
};

export const ASSET = {
  reach: 'assets/char/reach.png',      // GPT Image：伸手朝向屏幕外（已抠像）
  lookup: 'assets/char/lookup.png',    // GPT Image：抬头看向光标（已抠像）
  layers: { flat: 'assets/layers/reach_flat.png', shade: 'assets/layers/reach_shade.png', light: 'assets/layers/reach_light.png', line: 'assets/layers/reach_line.png' },
  envelope: 'data/envelope.json',      // BGM 响度包络（时间轴面板波形）
  beats: 'data/beats.json',
};

export const OS = {
  clockStart: [23, 58],                // 屏幕右下角时钟起点：深夜的创作桌面
  date: '2026/11/20',
  user: '创作者',
  file: '璇儿_せんのわたし.sora',
  app: 'Atelier',
};

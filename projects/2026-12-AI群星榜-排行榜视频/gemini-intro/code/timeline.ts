// Gemini 开场「极其」：时间轴与节拍。
// 音乐接在 GPT 段之后：GPT BGM_SIN RETROCEDER.mp3 的 43.09 s 起（= GPT 开场 19.09 s + R03 三个型号 3×8 s）。
// 本文件的 t 一律是 Gemini 时间（秒）= 原曲时间 − 43.09。分析见 07_视频工程/sound/gemini/build_music.py 注释。
//   0 – 2.61   原曲 43.1–45.7：上一段的完整律动（底鼓 + 贝斯）
//   2.61       贝斯整体抽走 → breakdown（只剩踩镲与律动）
//   16.28      谷底：几乎全部抽空（原曲 59.37，第 31 小节末）
//   17.5       低频上扫（riser）
//   18.19      高潮：第 32 小节强拍，低频与底鼓全部砸回（原曲 61.28）
//   19.14      硬切 R02 主面板（第 3 拍）
export { EZ, clamp01, lerp, noise, prog, rng } from '../intro/timeline';

export const SONG_OFFSET = 43.09;
export const BEAT = 0.47619;
export const EIGHTH = BEAT / 2;
export const BAR = BEAT * 4;
export const BEAT0 = 0.093; // 第一拍
export const DOWN0 = 1.045; // 第一个小节强拍
/** 第 n 个小节强拍（n 可为负） */
export const down = (n: number) => DOWN0 + n * BAR;

export const T = {
  BASS_OUT: 2.61,
  SPOT: down(1), // 2.95 灯亮
  CHAT: down(2), // 4.855
  CARDS: down(4), // 8.664
  CRACK: down(6), // 12.474
  RUSH: down(7), // 14.379 冲刺
  VALLEY: down(8), // 16.283
  RISER: 17.5,
  CLIMAX: down(9), // 18.188
  CUT: down(9) + 2 * BEAT, // 19.14
  END: down(9) + 2 * BEAT,
};
export const PANEL_TAIL = 4; // 预览里接 R02 四秒

// 原曲里真实的军鼓 / 拍手（换算到 Gemini 时间），breakdown 里用来驱动气泡弹出
const SNARE_SONG = [43.131, 43.619, 43.839, 44.199, 44.559, 45.023, 45.267, 46.243, 46.463, 46.939, 47.171, 47.752, 47.984, 48.379, 48.843, 49.064, 49.331, 49.923, 50.283, 50.747, 50.979, 51.827, 52.175, 52.616, 52.895, 53.731, 53.859, 54.079, 54.555, 54.787, 55.623, 55.751, 55.995, 56.459, 56.703, 57.539, 57.899, 58.061, 58.375, 58.561, 59.559, 59.966, 60.465, 60.987];
const KICK_SONG = [43.143, 43.862, 61.707, 62.171, 62.903];
export const SNARES = SNARE_SONG.map((s) => +(s - SONG_OFFSET).toFixed(3));
export const KICKS = [...KICK_SONG.map((s) => +(s - SONG_OFFSET).toFixed(3)), 18.19];

/** 最近一次事件后的衰减包络 */
export const envOf = (t: number, list: number[], decay = 0.15) => {
  let v = 0;
  for (const k of list) if (k <= t) v = Math.max(v, Math.exp(-(t - k) / decay));
  return v;
};
/** 每一拍的包络（踩镲律动，breakdown 里没有底鼓时用） */
export const beatEnv = (t: number, decay = 0.12) => {
  const k = Math.floor((t - BEAT0) / BEAT);
  if (k < 0) return 0;
  return Math.exp(-(t - (BEAT0 + k * BEAT)) / decay);
};
/** 当前处在第几个八分音符（从 t0 起） */
export const eighthIdx = (t: number, t0: number) => Math.floor((t - t0) / EIGHTH);

export const COL = {
  ink: '#0A0B1B',
  ink2: '#14163A',
  peri: '#7D8DFF',
  glow: '#C3CBFF',
  pink: '#F0B8FF',
  hot: '#FF7AD9',
  paper: '#F4F1FF',
  white: '#FFFFFF',
  dim: '#8A8FC4',
};
/** 全片唯一的强调色：全息彩虹，只给高潮 */
export const HOLO = 'linear-gradient(115deg, #7D8DFF 0%, #B48CFF 18%, #F0B8FF 34%, #FFE3F2 48%, #A8F0FF 62%, #8FA2FF 78%, #F0B8FF 100%)';

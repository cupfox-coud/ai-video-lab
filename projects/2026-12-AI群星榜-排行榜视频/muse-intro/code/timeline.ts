// Muse 开场「缪斯手稿 · 醒来」：时间轴、节拍、配色、真实信息。
// 人设与分镜：04_项目企划/10_Muse_叙事人设_缪斯手稿.md
// 音乐：LUZ ROJA 44.46 s 起（breakdown）→ Muse_开场铺底.wav；逐帧包络 audioEnv.json（sound/muse/env_muse.py）
// 一小节一段（126 BPM，小节 1.9048 s）；15.04–16.83 低频全空（屏息），16.36 riser 顶点，16.83 低频砸进来 = 切 R04
import { Easing } from 'remotion';
import ENV from './audioEnv.json';

export const BAR_S = 1.9048;
export const Q = BAR_S / 4;
export const E8 = BAR_S / 8;

export const T = {
  S1: 0, // 长眠：蓝晒星轨，她趴在书桌上睡
  BASS: 1.592, // 低音进来 → 半睁一只眼，又闭上
  S2: 3.497, // 系谱：铅字 LLAMA 1→4（四拍四下）
  S3: 5.402, // 断章：OPEN WEIGHTS 划掉；那根线被金剪刀剪断
  SNIP: 6.32, // 高频一下 = 剪
  S4: 7.306, // 缪斯：大理石浮雕，九缪斯 + 第十格
  CHISEL: 8.02, // 高频一下 = 凿出 MUSE SPARK
  S5: 9.211, // 乐章：线分成五根弦，八分音符拨弦
  S6: 11.116, // 织造：羊毛 → 织物，token 计数 1,048,576
  S7: 13.02, // 天琴：星图，线连成天琴座
  S8: 14.925, // 醒来：线拉紧 → 屏息 → 睁眼
  EYE: 15.29, // 高频 = 睁眼，金光
  RISER: 16.36, // riser 顶点
  DROP: 16.83, // 低频砸进来 → R04
};
export const END = T.DROP;
export const PANEL_TAIL = 7.9; // 铺底 24.74 s
export const DATA_DATE = '2026.12.06';

/** 八分音符脉冲（mid 频段起音，乐章 / 织造 / 天琴三段拨弦、织纬、连星） */
export const PULSE = [9.58, 9.94, 10.41, 10.65, 10.89, 11.13, 11.49, 11.85, 12.32, 12.56, 12.8, 13.03, 13.4, 13.75, 14.23, 14.46];
export const DOWNBEATS = [1.592, 3.497, 5.402, 7.306, 9.211, 11.116, 13.02, 14.925, 16.83];

export const SEGS: { at: number; no: string; en: string; zh: string; shutter: string }[] = [
  { at: T.S1, no: '01', en: 'DORMANT', zh: '长眠', shutter: '30″' },
  { at: T.S2, no: '02', en: 'LINEAGE', zh: '系谱', shutter: '4″' },
  { at: T.S3, no: '03', en: 'THE BREAK', zh: '断章', shutter: '1″' },
  { at: T.S4, no: '04', en: 'MUSES', zh: '缪斯', shutter: '1/60' },
  { at: T.S5, no: '05', en: 'LYRE', zh: '乐章', shutter: '1/250' },
  { at: T.S6, no: '06', en: 'WEAVE', zh: '织造', shutter: '1/500' },
  { at: T.S7, no: '07', en: 'LYRA', zh: '天琴', shutter: '1/2000' },
  { at: T.S8, no: '08', en: 'AWAKE', zh: '醒来', shutter: '1/8000' },
];

// 羊皮纸奶白 + 墨；夜景段蓝晒普鲁士蓝；主题色只用 R04 面板的蓝（∞ 和关键数字）；月桂金只在高潮
export const COL = {
  paper: '#F2ECE0',
  paper2: '#E6DDCB',
  ink: '#15171D',
  sepia: '#5B4A36',
  grey: '#8C8780',
  pearl: '#F4F1EA',
  cyan: '#163A6B',
  cyanDeep: '#08162B',
  blue: '#3E9EFF',
  blueSoft: '#AED6FF',
  gold: '#D9B45A',
  goldHi: '#FFE7A8',
};

export const EZ = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.42, 0, 0.58, 1),
  in: Easing.bezier(0.55, 0, 1, 0.45),
  pro: Easing.bezier(0, 0, 0.2, 1),
  /** 慵懒：起步拖很久，最后才懒洋洋地到位 */
  lazy: Easing.bezier(0.7, 0, 0.2, 1),
  slam: Easing.bezier(0.2, 1.4, 0.35, 1),
};

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const prog = (t: number, a: number, dur: number) => clamp01((t - a) / dur);
export const segIdx = (t: number) => {
  let i = 0;
  SEGS.forEach((s, j) => { if (s.at <= t) i = j; });
  return i;
};
/** 最近一次起音之后的衰减包络 */
export const hitEnv = (t: number, list: number[], decay = 0.18) => {
  let v = 0;
  for (const k of list) if (k <= t) v = Math.max(v, Math.exp(-(t - k) / decay));
  return v;
};

/** 音频逐帧包络（60 fps）：low 30–140 Hz，mid 300–3k，hi 5–14 kHz，rms */
export const env = (t: number, key: 'low' | 'mid' | 'hi' | 'rms') => {
  const a = (ENV as unknown as Record<string, number[]>)[key];
  const i = Math.max(0, Math.min(a.length - 1, Math.round(t * 60)));
  return a[i];
};

export function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
export const noise = (t: number, seed = 0) =>
  Math.sin(t * 7.3 + seed * 1.7) * 0.5 + Math.sin(t * 13.1 + seed * 3.1) * 0.3 + Math.sin(t * 23.7 + seed * 5.3) * 0.2;

/* ───────── 真实信息（写进画面的只有这些） ───────── */
export const LLAMAS = [
  { v: '1', date: '2023.02', at: T.S2 },
  { v: '2', date: '2023.07', at: T.S2 + Q },
  { v: '3', date: '2024.04', at: T.S2 + 2 * Q },
  { v: '4', date: '2025.04', at: T.S2 + 3 * Q },
];
export const MUSES9 = ['CALLIOPE', 'CLIO', 'ERATO', 'EUTERPE', 'MELPOMENE', 'POLYHYMNIA', 'TERPSICHORE', 'THALIA', 'URANIA'];
// 型号单榜（2026.12.06，与 R04 面板一致：全场 #10 / #13 / #18，共 32）
export const MODELS = [
  { ver: 'Wonder Full', score: '49.93', place: 10 },
  { ver: 'Wonder', score: '43.73', place: 13 },
  { ver: 'Ember', score: '36.09', place: 18 },
];
export const OF = 32;
export const VENDOR = { rank: 4, of: 15, score: '61.90' };
export const CONTEXT = 1048576;

// GPT 开场 v2「古龙 · 吞金」：时间轴、节拍、配色、计数器。
// 人设与分镜：04_项目企划/08_GPT_叙事人设_v2_古龙吞金.md
// 节拍：06_美术资产/08_音乐/GPT BGM_节拍.json（126 BPM，小节 1.9048 s，八分音符 0.238 s）；逐帧包络 audioEnv.json
// 15.27 s 的 drop 直接落在 R03 主面板上（GptIntro 里过曝 + 从她脸部拉远），开场本身到 15.27 为止。
import { Easing } from 'remotion';
import ENV from './audioEnv.json';

export const BAR_S = 1.9048;
export const E8 = BAR_S / 8; // 八分音符
export const bar = (k: number) => 0.043 + k * BAR_S;

// 低频起音（< 15.27 来自分析；之后按 3-3-2 律动补齐）
export const KICKS = [
  0.012, 0.743, 1.95, 2.659, 4.563, 5.747, 6.467, 6.966, 7.663, 8.382, 8.858, 9.567, 10.275, 10.762, 12.167, 12.655,
  15.27, 15.987, 16.463, 17.194, 17.891, 18.367,
];

// 八段：铺垫（1–2）→ 推进（3–4）→ 推高（5–7，低音进场）→ 屏息现身（8）→ drop 落到 R03
export const T = {
  S1: 0, // 蛰伏：代码平原 + 版本计数
  S2: 1.95, // 破壳：报纸头版 2022.11.30
  TICK: 2.659, // 破壳后半：行情带 GPT-4 → GPT-5
  S3: bar(2), // 3.853 吞金：钞票凹版，估值盖章
  S4: 5.747, // 领地 Terra：实拍 + 等高线
  S5: bar(4), // 7.663 王座：榜单表格（低音进场）
  S6: 9.568, // 吞日 Sol
  S7: bar(6), // 11.472 天龙座
  S8: 13.2, // 现身（低频抽空）
  DROP: 15.27, // 落到 R03 主面板
};
export const END = T.DROP;
export const PANEL_TAIL = 7.9; // 音乐铺底 23.2 s，面板接到音乐结束

export const SEGS: [number, string, string, string][] = [
  [T.S1, '01', 'DORMANT', '蛰伏'],
  [T.S2, '02', 'HATCH', '破壳'],
  [T.S3, '03', 'HOARD', '吞金'],
  [T.S4, '04', 'TERRA · GPT-6.1', '领地'],
  [T.S5, '05', 'THRONE', '王座'],
  [T.S6, '06', 'SOL · GPT-6.2', '吞日'],
  [T.S7, '07', 'DRACO · GPT-6.2 ASTRA', '天龙'],
  [T.S8, '08', 'SIN RETROCEDER', '现身'],
];

export const COL = {
  ink: '#07080B',
  paper: '#EFEDE6',
  pearl: '#ECEEF3',
  grey: '#8A8F99',
  green: '#10A37F', // 代码 / 钱（贯穿元素①）
  greenHi: '#5EE6B8',
  ember: '#FF5A1F', // 爪痕 / 邪光（贯穿元素③）
  sun: '#FF6A1F',
  lav: '#B7A3FF', // R03 主题色，只在最后的阴影里淡淡带一点
};

export const EZ = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.42, 0, 0.58, 1),
  in: Easing.bezier(0.55, 0, 1, 0.45),
  pro: Easing.bezier(0, 0, 0.2, 1),
  slam: Easing.bezier(0.2, 1.4, 0.35, 1),
};

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const prog = (t: number, a: number, dur: number) => clamp01((t - a) / dur);

/** 最近一次底鼓后的衰减包络 */
export const kickEnv = (t: number, decay = 0.2) => {
  let v = 0;
  for (const k of KICKS) if (k <= t) v = Math.max(v, Math.exp(-(t - k) / decay));
  return v;
};

/** 音频逐帧包络（60 fps 采样）：low 30–140 Hz，hi 5–14 kHz，rms 整体 */
export const env = (t: number, key: 'low' | 'mid' | 'hi' | 'rms') => {
  const a = (ENV as unknown as Record<string, number[]>)[key];
  const i = Math.max(0, Math.min(a.length - 1, Math.round(t * 60)));
  return a[i];
};

/** 固定种子伪随机（Park–Miller） */
export function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
export const noise = (t: number, seed = 0) =>
  Math.sin(t * 7.3 + seed * 1.7) * 0.5 + Math.sin(t * 13.1 + seed * 3.1) * 0.3 + Math.sin(t * 23.7 + seed * 5.3) * 0.2;

/** 关键帧序列里 t 之前最后一个的下标（-1 = 还没到） */
export const lastIdx = (keys: number[], t: number) => {
  let i = -1;
  keys.forEach((k, j) => { if (k <= t) i = j; });
  return i;
};

/* ───────── 版本谱系（只用确定的公开日期 / 参数量） ───────── */
export type Gen = { at: number; series: string; ver: string; date: string; note: string; zh: string };
export const LINEAGE: Gen[] = [
  { at: 0.012, series: 'GPT', ver: '-1', date: '2018.06', note: '117M PARAMETERS', zh: '1.17 亿参数' },
  { at: 0.743, series: 'GPT', ver: '-2', date: '2019.02', note: '1.5B PARAMETERS', zh: '15 亿参数' },
  { at: 0.743 + 2 * E8, series: 'GPT', ver: '-3', date: '2020.05', note: '175B PARAMETERS', zh: '1750 亿参数' },
  { at: 1.95, series: 'CHAT', ver: 'GPT', date: '2022.11.30', note: 'PUBLIC RELEASE', zh: '上线' },
  { at: 2.659, series: 'GPT', ver: '-4', date: '2023.03', note: 'MULTIMODAL INPUT', zh: '多模态' },
  { at: 2.659 + E8, series: 'GPT', ver: '-4o', date: '2024.05', note: 'OMNI', zh: '全模态' },
  { at: 2.659 + 2 * E8, series: 'o', ver: '1', date: '2024.09', note: 'REASONING', zh: '推理' },
  { at: 2.659 + 3 * E8, series: 'GPT', ver: '-5', date: '2025.08', note: 'UNIFIED', zh: '统一' },
];

/* ───────── 计数器（贯穿元素②）：龙巢的金子 → 压在身下的对手 ───────── */
// 估值：2024.10 $157B、2025.03 $300B、2025.10 $500B（公开报道），不外推到 2026
export const HOARD_KEYS: [number, number, string][] = [
  [T.S3 + E8, 157e9, '2024.10'],
  [T.S3 + 3 * E8, 300e9, '2025.03'],
  [T.S3 + 6 * E8, 500e9, '2025.10'],
];
// 综合榜：GPT 6.2 Astra 第 2 / 32 → 压过 30 个型号
export const RIVALS = 32;
export const ASTRA_PLACE = 2;
export const THRONE_TOP = T.S6 - 3 * E8; // 表格停在 #2（再往后一拍闪切到 #1 被斩）
// 闪切：#1 Claude 的名字 → 吞日那一拍（9.568）被龙爪斩成几段
export const SHATTER = { IN: T.S6 - E8, CUT: T.S6, OUT: T.S6 + E8 };
export const outranked = (t: number) => Math.round(lerp(0, RIVALS - ASTRA_PLACE, EZ.inOut(prog(t, T.S5 + 0.1, THRONE_TOP - T.S5 - 0.1))));

// MiniMax 开场「TAKE 5」：片场（A）+ 一条声波贯穿（B）。时间轴、节拍、配色、计数器。
// 人设与分镜：04_项目企划/11_MiniMax_叙事人设_TAKE5.md
// 音乐：LUZ ROJA（126 BPM，小节 1.9048 s）；节拍 06_美术资产/08_音乐/MiniMax BGM_节拍.json；逐帧包络 audioEnv.json
// 13.75–15.5 s 几乎静音，14.629 / 15.116 两下预备鼓，15.569 s 低频砸进来 = 落到 R05 主面板（之后 16.1 / 16.55 / 17.05 是律动鼓）
import { Easing } from 'remotion';
import ENV from './audioEnv.json';

export const BAR_S = 1.9048;
export const E8 = BAR_S / 8;

export const T = {
  S1: 0, // 剧本：FADE IN / INT. 上海 — 2021
  S2: 2.241, // 分镜：五格，第五格是 M4
  S3: 5.388, // 打板：SCENE 2026.12.03 · TAKE 14
  CLAP: 6.049, // 板子合上（底鼓）→ 胶片倒带 + 3·2·1 片头倒数
  M4: 6.55, // 开拍：M4 实拍镜头（TK66 生成）
  S4: 7.953, // 印样：底鼓进，红蜡笔一格格划掉（低音 7.293 已在 M4 镜头里进来）
  S5: 9.198, // 声轨：M4 的参数挂在波形上
  S6: 11.103, // 调色：M3.1-Flash，开源权重
  S7: 13.007, // CUT — PRINT IT
  S8: 13.75, // 放映机光里现身（静音段）
  P1: 14.629, // 预备鼓 1
  P2: 15.116, // 预备鼓 2
  DROP: 15.569, // 落到 R05
};
export const END = T.DROP;
export const PANEL_TAIL = 7.9; // 音乐铺底 23.5 s
export const DATA_DATE = '2026.12.06';

// 低频起音（分析所得）+ drop 之后的律动鼓
export const KICKS = [0.035, 0.325, 2.241, 6.049, 7.953, 14.629, 15.116, 15.569, 16.1, 16.55, 17.05, 17.52];
// 军鼓 / 拍手（推进段每一拍挂一条信息）
export const SNARES = [3.204, 7.233, 8.673, 9.16, 9.845, 10.217, 10.565, 11.053, 11.285, 11.529, 12.132, 12.481];

export const SEGS: [number, string, string, string][] = [
  [T.S1, '01', 'FADE IN', '剧本'],
  [T.S2, '02', 'STORYBOARD', '分镜'],
  [T.S3, '03', 'SLATE · M4', '打板'],
  [T.S4, '04', 'CONTACT SHEET', '印样'],
  [T.S5, '05', 'DAILIES · M4', '声轨'],
  [T.S6, '06', 'GRADE · M3.1-FLASH', '调色'],
  [T.S7, '07', 'CUT', '收工'],
  [T.S8, '08', 'TAKE 5', '第五条'],
];

// 白灰 + 一个主题色（R05 面板主色珊瑚红），只给：打板条纹、REC 点、红蜡笔、名次
export const COL = {
  paper: '#F4F0E8',
  ink: '#0B0B0D',
  graphite: '#3A3936',
  grey: '#8C8A86',
  pearl: '#F3F1EC',
  coral: '#F2675B',
  glow: '#FFB4A8',
  amber: '#FFD7A1', // 胶片边码、放映机光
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
export const lastIdx = (keys: number[], t: number) => {
  let i = -1;
  keys.forEach((k, j) => { if (k <= t) i = j; });
  return i;
};

export const kickEnv = (t: number, decay = 0.2, list = KICKS) => {
  let v = 0;
  for (const k of list) if (k <= t) v = Math.max(v, Math.exp(-(t - k) / decay));
  return v;
};

/** 音频逐帧包络（60 fps）：low 30–140 Hz，mid，hi 5–14 kHz，rms */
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
// 公开发布日期；M3 日期各处说法不一，不写
export const LINEAGE = [
  { at: T.S2 + 0.02, name: 'MiniMax-01', date: '2025.01', note: 'TEXT-01 · VL-01' },
  { at: T.S2 + 2 * E8, name: 'M1', date: '2025.06', note: 'REASONING' },
  { at: 3.204, name: 'M2', date: '2025.10', note: 'AGENT · CODING' },
  { at: 3.483 + E8, name: 'M3.1-Flash', date: '2026.10', note: 'OPEN WEIGHTS' },
  { at: 4.435, name: 'M4', date: '2026.12.03', note: 'TAKE 14 → ?' },
];
// 厂商榜：2026.11.26 第 14 → 2026.12.06 第 5 / 15（M4 2026.12.03 发布）
export const RANK_FROM = 14;
export const RANK_TO = 5;
export const VENDORS = 15;
// TAKE 计数器（贯穿元素②）：打板时 14，收工那一拍滚到 5
export const TAKE_ROLL = { at: T.S7 + 0.1, dur: 0.55 };
export const takeAt = (t: number) => {
  if (t < T.S3) return null;
  const k = EZ.inOut(prog(t, TAKE_ROLL.at, TAKE_ROLL.dur));
  return Math.round(lerp(RANK_FROM, RANK_TO, k));
};

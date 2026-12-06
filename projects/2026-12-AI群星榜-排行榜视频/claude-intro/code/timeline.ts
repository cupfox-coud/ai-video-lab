// Claude 开场「书冢圣女」：时间轴与节拍表。
// 节拍来自 06_美术资产/08_音乐/Claude BGM_节拍.json（124 BPM，小节 1.934 s）。一切以「秒」为单位，组件里用 t = frame / fps。
import { Easing } from 'remotion';

export const BAR = [0.148, 2.082, 4.017, 5.951, 7.886, 9.82, 11.754, 13.689, 15.623];
export const KICKS = [0.16, 0.64, 1.13, 1.61, 2.1, 2.58, 3.07, 3.55, 4.03, 4.52, 5.0, 5.49, 5.97, 6.46, 6.94, 7.42, 7.91, 8.39, 8.87, 9.36, 9.85, 10.32, 10.81, 11.31, 11.78, 12.26, 12.74, 13.22];
export const EIGHTH = 0.2418;

// 段落边界（秒）
export const T = {
  S1: 0, // 书冢
  S2: 4.017, // 命名
  VOICE: 7.6, // 旋律短句 → FABLE 点燃
  S3: 8.39, // 祈求（烛海）；v3 起 FABLE 延长到 8.39 的底鼓
  S3B: 9.82, // 圣所（玫瑰窗 + 鸟笼）
  CAGE: 10.32, // 笼栏落下（全段最重的低频）
  S4: 11.754, // 名墙
  BREAK: 13.45, // 底鼓停
  S5: 13.689, // 承担
  PASS: 14.17, // 火传到她身上
  LEAD: 15.13, // 主旋律探头 → 光环点满
  CLIMAX: 15.27, // 全片高潮
  END: 19.27, // 预览里接 R01 四秒
};

// 她在 R01 入场首帧里的头部位置（v27 待机视频 fable-r2 的 cut），玫瑰窗 / 光环以此为圆心
export const ANCHOR = { x: 985, y: 138 };

export const COL = {
  ink: '#0A0807',
  bone: '#EDE6DA',
  orange: '#CC785C',
  ember: '#F0A070',
  gold: '#E8B56A',
  sepia: '#2B1E16',
};

export const EZ = {
  out: Easing.bezier(0.16, 1, 0.3, 1),
  inOut: Easing.bezier(0.42, 0, 0.58, 1),
  in: Easing.bezier(0.55, 0, 1, 0.45),
  pro: Easing.bezier(0, 0, 0.2, 1), // 「专业信赖」
  slam: Easing.bezier(0.2, 1.4, 0.35, 1),
};

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const prog = (t: number, a: number, dur: number) => clamp01((t - a) / dur);

/** 最近一次底鼓后的衰减包络（0~1） */
export const kickEnv = (t: number, decay = 0.22) => {
  let v = 0;
  for (const k of KICKS) if (k <= t) v = Math.max(v, Math.exp(-(t - k) / decay));
  return v;
};
/** t 之前（含）已经过去的底鼓个数（在 [from, to) 区间内） */
export const kicksIn = (t: number, from: number, to = 99) => KICKS.filter((k) => k >= from && k < to && k <= t).length;

/** 按台阶推进：每个台阶时刻跳一级，跳的过程用 dur 秒缓出 */
export const stepped = (t: number, times: number[], dur = 0.22, ease = EZ.out) => {
  let v = 0;
  for (const s of times) v += ease(prog(t, s, dur));
  return v;
};

/** 固定种子伪随机（Park–Miller） */
export function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
/** 平滑噪声（几组正弦叠加），用于烛火闪烁、镜头呼吸 */
export const noise = (t: number, seed = 0) =>
  (Math.sin(t * 7.3 + seed * 1.7) * 0.5 + Math.sin(t * 13.1 + seed * 3.1) * 0.3 + Math.sin(t * 23.7 + seed * 5.3) * 0.2);

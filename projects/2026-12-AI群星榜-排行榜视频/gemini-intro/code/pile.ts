// 「压迫感」文字堆叠的公用工具：铺满全屏的打散格子、越来越密的出现时间、后来者把先来者往后压
import { rng } from './timeline';

/** cols×rows 的格子打乱后循环取，每格带抖动 —— 保证真的铺满，而不是随机扎堆 */
export const scatter = (n: number, seed: number, cols: number, rows: number, box = { x0: 0, y0: 0, x1: 1920, y1: 1080 }, jitter = 0.85) => {
  const r = rng(seed);
  const cells = Array.from({ length: cols * rows }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  const cw = (box.x1 - box.x0) / cols, ch = (box.y1 - box.y0) / rows;
  return Array.from({ length: n }, (_, i) => {
    const c = cells[i % cells.length];
    return { x: box.x0 + (c % cols + 0.5 + (r() - 0.5) * jitter) * cw, y: box.y0 + (Math.floor(c / cols) + 0.5 + (r() - 0.5) * jitter) * ch };
  });
};

/** n 个出现时间：从 t0 到 t1，越往后越密（p < 1），并吸附到 grid（十六分音符）上 —— 一簇一簇跟着节奏砸 */
export const accel = (n: number, t0: number, t1: number, p: number, grid: number) =>
  Array.from({ length: n }, (_, i) => t0 + Math.round(((t1 - t0) * Math.pow(i / n, p)) / grid) * grid);

/** 已排序的出现时间里，第 i 个之后到 t 为止又来了几个 */
export const laterCount = (ats: number[], i: number, t: number) => {
  let lo = i + 1, hi = ats.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (ats[m] <= t) lo = m + 1; else hi = m; }
  return lo - (i + 1);
};

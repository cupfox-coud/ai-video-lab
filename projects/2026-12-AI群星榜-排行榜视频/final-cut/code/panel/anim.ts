// v27 页面里的 CSS 关键帧动画，改写成「时间 t（秒）的纯函数」。
// 每个函数等价于 animation-fill-mode: both 的一段 CSS 动画；曲线参数照抄 v27。
import { Easing } from 'remotion';

export type Ease = (x: number) => number;
export const EZ = {
  out: Easing.bezier(0.16, 1, 0.3, 1), // in / pop / flip / unfold / expand / sr / slide
  draw: Easing.bezier(0.3, 0.7, 0.2, 1), // tr / hd / focus / sweepIn
  sky: Easing.bezier(0.2, 0.7, 0.2, 1),
  ring: Easing.bezier(0.1, 0.7, 0.3, 1), // ring / shard / pulse
  slam: Easing.bezier(0.2, 1.4, 0.35, 1),
  met: Easing.bezier(0.4, 0, 0.8, 0.6),
  ease: Easing.bezier(0.25, 0.1, 0.25, 1),
  easeOut: Easing.bezier(0, 0, 0.58, 1),
  easeInOut: Easing.bezier(0.42, 0, 0.58, 1),
  lin: (x: number) => x,
};

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** 一段动画的线性进度：delay 之前 0，结束后 1 */
export const prog = (t: number, delay: number, dur: number) => clamp01((t - delay) / dur);
/** 动画是否已经开始（用于「开始前隐藏」） */
export const started = (t: number, delay: number) => t >= delay;

/** 关键帧插值：stops = [[位置0~1, 值...], ...]，每段之间各自套 easing（与 CSS 一致） */
export function kf(p: number, stops: [number, number[]][], ease: Ease = EZ.ease): number[] {
  if (p <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [a, va] = stops[i - 1], [b, vb] = stops[i];
    if (p <= b) {
      const k = ease(b > a ? (p - a) / (b - a) : 1);
      return va.map((v, j) => lerp(v, vb[j], k));
    }
  }
  return stops[stops.length - 1][1];
}

/** 无限循环动画的周期内进度；delay 之前返回 null（CSS 默认 fill none） */
export const cycle = (t: number, delay: number, period: number): number | null =>
  t < delay ? null : (((t - delay) % period) + period) % period / period;

/** 进入类动画：from{opacity:0; ...} → 自然状态 */
export const fadeIn = (t: number, d: number, dur: number, ease: Ease) => ease(prog(t, d, dur));

/** 固定种子伪随机（与 v27 的 rng 相同，Park–Miller） */
export function rng(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

export const mixHex = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
export const alpha = (hex: string, a: number) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${a})`;
};

/** 数值从 0 计数（v27 的 countAll：850ms，easeOutQuart）；非纯数字原样返回 */
export function countUp(txt: string, t: number, at: number, dur = 0.85): string {
  const m = txt.match(/^(\d+)(?:\.(\d+))?$/);
  if (!m) return txt;
  const k = prog(t, at, dur);
  if (k >= 1) return txt;
  const e = 1 - Math.pow(1 - k, 4);
  return (parseFloat(txt) * e).toFixed((m[2] || '').length);
}

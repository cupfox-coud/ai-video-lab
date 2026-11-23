// 确定性工具：缓动、插值、固定种子随机数、关键帧
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, x) => clamp((x - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);

export const ease = {
  linear: (t) => t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOutExpo: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2),
  outBack: (t, k = 1.70158) => 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2),
  // 带阻尼的弹性落位：用于窗口吸附、破屏回弹
  spring: (t, f = 4.5, d = 6) => (t >= 1 ? 1 : 1 - Math.exp(-d * t) * Math.cos(f * Math.PI * t)),
};

// 在时间 t 处求区间 [a,b] 的缓动进度
export const tween = (t, a, b, fn = ease.inOut) => fn(inv(a, b, t));

// 冲击包络：在 t0 处瞬间到 1，然后按 k 指数衰减
export const hit = (t, t0, k = 6) => (t < t0 ? 0 : Math.exp(-(t - t0) * k));

// 关键帧：[[t, value], ...]，value 可为数字或数字数组
export function keys(t, kf, fn = ease.inOut) {
  if (t <= kf[0][0]) return kf[0][1];
  for (let i = 1; i < kf.length; i++) {
    if (t <= kf[i][0]) {
      const [t0, v0, f0] = kf[i - 1], [t1, v1] = kf[i];
      const u = (f0 || fn)((t - t0) / (t1 - t0));
      return Array.isArray(v0) ? v0.map((x, j) => lerp(x, v1[j], u)) : lerp(v0, v1, u);
    }
  }
  return kf[kf.length - 1][1];
}

// mulberry32：固定种子随机数，保证同一时刻重复渲染完全一致
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 平滑噪声（1D），用于手持呼吸、光标微动
export function noise1(x, seed = 0) {
  const h = (n) => { const s = Math.sin((n + seed * 101.3) * 127.1) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), f = x - i;
  return lerp(h(i), h(i + 1), smooth(f)) * 2 - 1;
}

export const loadImage = (src) => new Promise((res, rej) => {
  const im = new Image();
  im.onload = () => res(im);
  im.onerror = () => rej(new Error('image load failed: ' + src));
  im.src = src;
});

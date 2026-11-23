// 记忆片段：千个她各自的经历（二春生成的 V1–V6）与 H3 镜头 F/G/H/I；窗口与整屏两种呈现。S5 与后半段共用
import { FONT, SS } from './config.js';
import { clamp, lerp, ease, rng } from './util.js';
import * as UI from './ui.js';

// ---------- 片段：键名、路径、帧数 ----------
export const LATE_CLIPS = {
  P: { path: (i) => `assets/clips/Fc/${String(i).padStart(4, '0')}.jpg`, n: 158 },   // F 闭眼漂浮
  G: { path: (i) => `assets/clips/Gc/${String(i).padStart(4, '0')}.jpg`, n: 158 },   // G 沉睡
  T: { path: (i) => `assets/clips/Hc/${String(i).padStart(4, '0')}.jpg`, n: 158 },   // H 指尖点玻璃
  I: { path: (i) => `assets/clips/Ic/${String(i).padStart(4, '0')}.jpg`, n: 124 },   // I 回头
  Q: { path: (i) => `assets/clips/V1/${String(i).padStart(4, '0')}.jpg`, n: 124 },   // V1 向日葵 · 高潮
  R: { path: (i) => `assets/clips/V2/${String(i).padStart(4, '0')}.jpg`, n: 124 },   // V2 雪夜 · 低谷
  U: { path: (i) => `assets/clips/V3/${String(i).padStart(4, '0')}.jpg`, n: 124 },   // V3 灯会 · 温暖
  W: { path: (i) => `assets/clips/V4/${String(i).padStart(4, '0')}.jpg`, n: 124 },   // V4 霓虹雨巷 · 挣扎
  Y: { path: (i) => `assets/clips/V5/${String(i).padStart(4, '0')}.jpg`, n: 124 },   // V5 峡谷 · 厮杀
  Z: { path: (i) => `assets/clips/V6/${String(i).padStart(4, '0')}.jpg`, n: 124 },   // V6 走向红光 · 归来
  O: { path: (i) => `assets/clips/V7/${String(i).padStart(4, '0')}.jpg`, n: 158 },   // V7 结尾：风崖逆光、转身、闭眼
  M: { path: (i) => `assets/clips/self/${String(i).padStart(4, '0')}.jpg`, n: 598 },  // 这部 MV 自己（上一版成片，每秒 5 帧）：作品出现在作品里
};
export const MEM = [
  { k: 'Q', id: 412, world: '向日葵', state: '高潮' }, { k: 'R', id: 87, world: '雪原', state: '低谷' },
  { k: 'U', id: 233, world: '灯会', state: '温暖' }, { k: 'W', id: 671, world: '霓虹', state: '挣扎' },
  { k: 'Y', id: 533, world: '峡谷', state: '厮杀' }, { k: 'Z', id: 998, world: '归途', state: '归来' },
];
// t 时刻、从 t0 起以 speed 倍速播放（clip 内起点 c0 秒），返回帧号；loop 时来回往返
export function clipFrame(key, t, t0, c0 = 0, speed = 1, loop = true) {
  const n = LATE_CLIPS[key].n;
  let f = (c0 + Math.max(0, t - t0) * speed) * 24;
  if (loop) { const p = (n - 1) * 2; f = f % p; if (f > n - 1) f = p - f; } else f = Math.min(n - 1, f);
  return Math.floor(f) + 1;
}

// ---------- 通用绘制 ----------
export function cover(ctx, img, r, fx = 0.5, fy = 0.5, zoom = 1) {
  if (!img) return;
  const s = Math.max(r.w / img.width, r.h / img.height) * zoom, w = img.width * s, h = img.height * s;
  ctx.drawImage(img, r.x + (r.w - w) * fx, r.y + (r.h - h) * fy, w, h);
}
// 记忆窗口：Atelier 同款窗口外框，里面播放一段经历；标题写着她是谁、在哪、正经历什么
export function memWin(ctx, A, r, m, frame, o = {}) {
  if (r.w < 4) return;
  const img = A.clipImg(m.k, frame);
  ctx.save(); ctx.globalAlpha *= o.alpha ?? 1;
  if (o.rot) { ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.rotate(o.rot); ctx.translate(-(r.x + r.w / 2), -(r.y + r.h / 2)); }
  const tb = clamp(r.h * 0.08, 0, 30);
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#1b2120'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.shadowColor = 'transparent';
  ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y + tb, r.w, r.h - tb); ctx.clip();
  cover(ctx, img, { x: r.x, y: r.y + tb, w: r.w, h: r.h - tb }, 0.5, 0.45, o.zoom || 1);
  if (o.grade) { ctx.fillStyle = o.grade; ctx.fillRect(r.x, r.y, r.w, r.h); }
  if (o.lit) { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(255,200,120,${0.6 * o.lit})`; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalCompositeOperation = 'source-over'; }
  if (o.dark) { ctx.fillStyle = `rgba(6,9,8,${o.dark})`; ctx.fillRect(r.x, r.y, r.w, r.h); }
  ctx.restore();
  if (tb >= 4) {
    ctx.fillStyle = o.focus ? '#3a2027' : '#252d2c'; ctx.fillRect(r.x, r.y, r.w, tb);
    if (tb >= 12) {
      UI.orb(ctx, r.x + tb * 0.6, r.y + tb / 2, tb * 0.28, 0.2, { stroke: false });
      ctx.font = `400 ${(tb * 0.46).toFixed(1)}px ${FONT.ui}`; ctx.fillStyle = '#ddd5c9'; ctx.textBaseline = 'middle';
      ctx.fillText(o.title || `璇儿 副本 ${String(m.id).padStart(4, '0')} · ${m.world} · ${m.state}`, r.x + tb * 1.2, r.y + tb / 2 + 0.5);
      if (r.w > 300) { ctx.strokeStyle = 'rgba(200,192,180,0.6)'; ctx.lineWidth = 1; for (let i = 0; i < 3; i++) ctx.strokeRect(r.x + r.w - tb * (1 + i * 1.15), r.y + tb * 0.34, tb * 0.32, tb * 0.32); }
    }
  }
  ctx.strokeStyle = o.focus ? `rgba(200,44,72,${0.95 * o.focus})` : 'rgba(238,228,217,0.2)'; ctx.lineWidth = o.focus ? 2 : 1; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
  ctx.restore();
}
// 整屏播放一段经历：四角细框 + 左上标签（像监视器读数），切进来时带一道横向撕裂
export function fullMem(ctx, A, m, frame, t, tIn, o = {}) {
  const img = A.clipImg(m.k, frame);
  ctx.fillStyle = '#050706'; ctx.fillRect(0, 0, 1920, 1080);
  cover(ctx, img, { x: 0, y: 0, w: 1920, h: 1080 }, 0.5, 0.5, o.zoom || 1.02);
  if (o.grade) { ctx.fillStyle = o.grade; ctx.fillRect(0, 0, 1920, 1080); }
  const k = (t - tIn) / 0.14;
  if (k >= 0 && k < 1) {
    const R = rng(Math.round(tIn * 100));
    for (let i = 0; i < 14; i++) { const y = R() * 1080, h = 6 + R() * 60, dx = (R() - 0.5) * 220 * (1 - k); ctx.drawImage(ctx.canvas, 0, y * SS, 1920 * SS, h * SS, dx, y, 1920, h); }
    ctx.fillStyle = `rgba(255,244,236,${0.5 * (1 - k)})`; ctx.fillRect(0, 0, 1920, 1080);
  }
  // 读数
  ctx.save(); ctx.font = `400 15px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.85)'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(`璇儿 副本_${String(m.id).padStart(4, '0')}`, 72, 92); ctx.fillStyle = m.state === '低谷' || m.state === '挣扎' ? '#8fb2b8' : m.state === '厮杀' ? '#e0607a' : '#ffd59a';
  ctx.fillText(`${m.world} · ${m.state}`, 72, 116);
  ctx.strokeStyle = 'rgba(238,228,217,0.6)'; ctx.lineWidth = 1.5;
  for (const [x, y, sx, sy] of [[48, 48, 1, 1], [1872, 48, -1, 1], [48, 1032, 1, -1], [1872, 1032, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x, y + 36 * sy); ctx.lineTo(x, y); ctx.lineTo(x + 36 * sx, y); ctx.stroke(); }
  ctx.restore();
}

// ---------- 镜中镜：这部 MV 出现在它自己里面 ----------
// 成片自身的帧（上一版导出的成片，每秒 5 帧）：只有作品先做出来，才能出现在作品里
export const selfIdx = (tm) => clamp(Math.round(tm * 5) + 1, 1, 598);
// 把当前画面（到此刻为止画好的内容）一层层套进 r 里：每一层都是整幅画面，越往里越小——两面镜子对照
export function droste(ctx, r, n = 4, { alpha = 1, rot = 0, frame = true } = {}) {
  const c = ctx.canvas;
  for (let i = 0; i < n; i++) {
    ctx.save(); ctx.globalAlpha *= alpha;
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.rotate(rot);
    ctx.drawImage(c, 0, 0, c.width, c.height, -r.w / 2, -r.h / 2, r.w, r.h);
    if (frame) { ctx.strokeStyle = 'rgba(238,228,217,0.55)'; ctx.lineWidth = 1.5; ctx.strokeRect(-r.w / 2, -r.h / 2, r.w, r.h); }
    ctx.restore();
  }
}
// 重拍上的“回声”：画面套进自己里面，最里层是片子里更早的那一瞬，然后散开
export function echoBurst(ctx, A, t, t0, dur = 0.75, { past = 1.2, rot = 0.06 } = {}) {
  const k = (t - t0) / dur; if (k < 0 || k > 1) return;
  const s = lerp(0.84, 0.62, ease.out(k)), r = { x: 960 - 960 * s, y: 540 - 540 * s, w: 1920 * s, h: 1080 * s };
  const img = A.clipImg('M', selfIdx(t0 - past));
  if (img) { const s2 = s * s * s * s, r2 = { x: 960 - 960 * s2, y: 540 - 540 * s2, w: 1920 * s2, h: 1080 * s2 }; ctx.save(); ctx.globalAlpha *= 1 - k; ctx.drawImage(img, r2.x, r2.y, r2.w, r2.h); ctx.restore(); }
  droste(ctx, r, 4, { alpha: 0.9 * (1 - ease.in(k)), rot: rot * (1 - k) });
}

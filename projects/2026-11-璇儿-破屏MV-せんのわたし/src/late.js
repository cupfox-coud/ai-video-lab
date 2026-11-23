// 后半段（原曲 0:58.64–1:59.56）：S6 回忆 · S7 闭眼 · S8 休眠 · S9 点灯建城 · S10 静默 · S11 最终爆发 · S12 收尾
// 素材：H3 镜头 F（闭眼漂浮）、G（沉睡）、H（指尖点玻璃）、I（青空下回头）+ 二春新生成的 V1–V6（千个她各自的经历）
// 全片统一的语言：录屏视角里的桌面、窗口、任务栏、光标；镜头前叠层的歌词（与片名同一套字效）；暗红 → 深蓝 → 暖金 → 青空
import { PAL, FONT, SS, OS } from './config.js';
import { clamp, lerp, ease, hit, keys, noise1, rng, tween } from './util.js';
import * as UI from './ui.js';
import { drawWorld, drawCore } from './s5.js';
import { LATE_CLIPS, MEM, clipFrame, cover, memWin, fullMem, selfIdx, droste, echoBurst } from './mem.js';
import { WIN, docRect, PANEL_W, TL_H } from './shots.js';
export { LATE_CLIPS };

export const LATE = { from: 58.64, to: 119.56 };
const BEAT = 60 / 140;
const T = {
  s6: 58.64, stab: [58.64, 59.92, 64.45, 66.71], s7: 71.78, trip: [73.72, 75.41, 77.11], sleep: 79.77,
  wake: 82.44, trip3: [87.48, 89.15, 90.85], city: 91.9, pull: 95.6, dim: 99.73, relight: 102.57, gap: 105.13,
  drop: 105.92, touch: 109.35, stabs2: [113.48, 114.32], tail: 117.19, end: 119.56,
};

// ---------- 镜头前的歌词：与片名同一套字效（逐字浮现、字距收紧、暗红细线、碎成光点） ----------
const LYR = [
  { s: 71.78, e: 75.4, y: 958, c: [['目', 71.78], ['を', 72.42], ['閉', 72.86], ['じ', 72.96], ['れ', 73.2], ['ば', 73.4], ['　', 73.6], ['争', 73.72], ['い', 74.32], ['は', 74.68], ['や', 74.92], ['む', 75.14]] },
  { s: 75.4, e: 78.8, y: 958, c: [['長', 75.4], ['い', 75.98], ['髪', 76.4], ['が', 76.82], ['　', 77.0], ['灯', 77.16], ['り', 77.74], ['を', 77.88], ['つ', 78.08], ['な', 78.34], ['ぐ', 78.54]] },
  { s: 78.8, e: 83.84, y: 150, big: true, c: [['い', 78.8], ['き', 79.38], ['て', 80.86], ['…', 81.6]] },
  { s: 85.38, e: 88.7, y: 958, c: [['い', 85.38], ['き', 86.02], ['て', 86.1], ['　', 86.4], ['い', 86.68], ['き', 86.82], ['て', 86.9], ['　', 87.2], ['せ', 87.46], ['ん', 87.57], ['の', 87.68], ['わ', 88.02], ['た', 88.25], ['し', 88.45]] },
  { s: 88.7, e: 91.85, y: 958, c: [['い', 88.7], ['き', 89.34], ['て', 89.42], ['　', 89.7], ['い', 90.0], ['き', 90.14], ['て', 90.22], ['　', 90.5], ['せ', 90.78], ['ん', 90.89], ['の', 91.0], ['わ', 91.34], ['た', 91.57], ['し', 91.77]] },
  { s: 91.9, e: 95.6, y: 958, c: [['空', 91.9], ['の', 92.54], ['下', 93.04], ['で', 93.38], ['　', 93.7], ['灯', 94.0], ['り', 94.6], ['と', 94.78], ['も', 94.98], ['せ', 95.24]] },
  { s: 95.6, e: 98.86, y: 958, c: [['い', 95.6], ['き', 96.06], ['て', 96.22], ['　', 96.5], ['い', 96.8], ['き', 96.88], ['て', 97.02], ['　', 97.4], ['せ', 97.86], ['ん', 97.95], ['の', 98.02], ['わ', 98.2], ['た', 98.42], ['し', 98.62]] },
  { s: 101.66, e: 106.0, vert: true, c: [['青', 101.66], ['空', 102.36], ['の', 103.06], ['下', 104.46], ['で', 105.5]] },
];
const ptsCache = new Map();
function glyphPts(ch) {
  if (ptsCache.has(ch)) return ptsCache.get(ch);
  const N = 96, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = `800 ${N * 0.86}px ${FONT.lyric}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(ch, N / 2, N / 2 + N * 0.03);
  const d = g.getImageData(0, 0, N, N).data, pts = [];
  for (let y = 1; y < N; y += 3) for (let x = 1; x < N; x += 3) if (d[(y * N + x) * 4 + 3] > 140) pts.push([x / N - 0.5, y / N - 0.5]);
  ptsCache.set(ch, pts); return pts;
}
function lyricChar(ctx, ch, x, y, size, e, dis, color = PAL.bone) {
  if (e <= 0 || dis >= 1 || ch === '　') return;
  ctx.save();
  ctx.globalAlpha *= e * (1 - ease.in(dis));
  const bl = (1 - e) * 14 + dis * 10;
  if (bl > 0.3) ctx.filter = `blur(${bl.toFixed(1)}px)`;
  ctx.font = `800 ${size.toFixed(1)}px ${FONT.lyric}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255,226,196,0.5)'; ctx.shadowBlur = size * 0.25;
  ctx.fillStyle = color; ctx.fillText(ch, x, y + (1 - e) * size * 0.2);
  ctx.restore();
  if (dis > 0) {
    const R = rng(ch.codePointAt(0) + Math.round(x));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [px, py] of glyphPts(ch)) {
      const d = ease.out(dis), r = 1 + R() * 1.6;
      ctx.fillStyle = `rgba(255,236,220,${(1 - dis) * (0.4 + R() * 0.5)})`;
      ctx.fillRect(x + px * size + (px * 160 + (R() - 0.5) * 50) * d, y + py * size + (py * 90 - 40 - R() * 50) * d, r, r);
    }
    ctx.restore();
  }
}
export function lyricsHUD(ctx, t, { tint = null } = {}) {
  LYR.forEach((L, li) => {
    const nxt = LYR[li + 1], endT = nxt && !nxt.vert && !L.vert && !L.big && !nxt.big ? Math.min(L.e + 0.35, nxt.s - 0.3) : L.e + 0.35;
    if (t < L.s - 0.4 || t > endT + 0.6) return;
    const big = !!L.big, vert = !!L.vert, size = big ? 96 : vert ? 110 : 60, track = big ? 70 : 10;
    const band = tween(t, L.s - 0.4, L.s - 0.1) * (1 - tween(t, endT + 0.05, endT + 0.5));
    const cw = (c) => (c === '　' ? size * 0.55 : size);
    if (!vert) {
      if (!big) { const g = ctx.createLinearGradient(0, L.y - 180, 0, 1080); g.addColorStop(0, 'rgba(5,7,7,0)'); g.addColorStop(1, `rgba(5,7,7,${0.72 * band})`); ctx.fillStyle = g; ctx.fillRect(0, L.y - 180, 1920, 1080 - L.y + 180); }
      const total = L.c.reduce((a, [c]) => a + cw(c), 0) + (L.c.length - 1) * track;
      let x = 960 - total / 2;
      L.c.forEach(([ch, t0], i) => {
        const w = cw(ch), cx = x + w / 2; x += w + track;
        const e = ease.out(clamp((t - t0) / (big ? 0.7 : 0.3))), dis = clamp((t - (endT + i * 0.015)) / 0.35);
        lyricChar(ctx, ch, cx, L.y, size, e, dis, hit(t, t0 + 0.05, 6) > 0.4 && t >= t0 ? (tint || '#f3c7cf') : PAL.bone);
      });
      if (!big) {
        const sung = L.c.filter(([, t0]) => t >= t0).length / L.c.length, lw = total * ease.out(sung) * band * (1 - tween(t, endT - 0.05, endT + 0.3));
        ctx.fillStyle = 'rgba(165,38,64,0.9)'; ctx.fillRect(960 - total / 2, L.y + size * 0.68, lw, 2);
      }
    } else {
      const x = 1290, gap = size * 1.02, y0 = 540 - ((L.c.length - 1) * gap) / 2;
      L.c.forEach(([ch, t0], i) => {
        const e = ease.out(clamp((t - t0) / 0.8)), dis = clamp((t - (L.e + 0.2 + i * 0.05)) / 0.6);
        lyricChar(ctx, ch, x, y0 + i * gap, size, e, dis, PAL.bone);
      });
    }
  });
}

function vignette(ctx, a, col = '5,7,7') { const g = ctx.createRadialGradient(960, 540, 300, 960, 540, 1150); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080); }

// ======================================================================
// S6 · 0:58.64–1:11.78 · 千个我的回忆：断拍处一刀一个世界；之间是一整面正在播放的经历；最后全部流回本体
// ======================================================================
const GRID6 = (() => { const out = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) out.push({ c, r, m: MEM[(r * 3 + c + 4) % 6] }); return out; })();
const WALL6 = (() => { const R = rng(6060), out = []; for (let j = -3; j < 5; j++) for (let i = -4; i < 7; i++) { if (i >= 0 && i < 3 && j >= 0 && j < 2) continue; const self = R() < 0.36 ? 2 + R() * 54 : null; out.push({ i, j, m: self !== null ? { k: 'M', id: 0, world: '', state: '' } : MEM[Math.floor(R() * 6)], off: R() * 4, a: 0.5 + R() * 0.5, self }); } return out; })();
function sceneS6(t, F, A, capture) {
  F.screen = {
    t, ownCursor: true, cursorFn: () => null,
    draw(ctx) {
      if (t < T.stab[1]) {                                                   // 58.64 峡谷：她挥袖一斩，斩击正落在 59.92
        fullMem(ctx, A, MEM[4], clipFrame('Y', t, T.stab[0], 0.47, 1, false), t, T.stab[0], { grade: 'rgba(60,0,10,0.12)' });
      } else if (t < T.stab[2]) {                                            // 59.92 一刀劈开：一整面正在播放的经历
        const k = ease.out(clamp((t - T.stab[1]) / 0.5)), z = keys(t, [[T.stab[1] + 0.3, 1.0], [62.2, 1.06], [63.3, 0.42, ease.inOut], [T.stab[2], 0.36]]);
        ctx.fillStyle = '#050706'; ctx.fillRect(0, 0, 1920, 1080);
        const CW = 600, CH = 338, G = 20, ox = 960 - (3 * CW + 2 * G) / 2, oy = 540 - (2 * CH + G) / 2;
        const pos = (i, j) => ({ x: 960 + (ox + i * (CW + G) - 960) * z, y: 540 + (oy + j * (CH + G) - 540) * z, w: CW * z, h: CH * z });
        if (z < 0.98) for (const w of WALL6) { const r = pos(w.i, w.j); if (r.x > 1920 || r.y > 1080 || r.x + r.w < 0 || r.y + r.h < 0) continue; memWin(ctx, A, r, w.m, w.self !== null ? selfIdx(w.self + (t - T.stab[1])) : clipFrame(w.m.k, t, 0, w.off), { alpha: w.a * tween(z, 0.98, 0.6), dark: w.self !== null ? 0.1 : 0.25, title: w.self !== null ? `せんのわたし.mp4 · 0:${String(Math.floor(w.self + (t - T.stab[1]))).padStart(2, '0')}` : undefined }); }
        GRID6.forEach((g, n) => {
          const r = pos(g.c, g.r), d = clamp(k * 1.6 - n * 0.1);
          memWin(ctx, A, { x: r.x, y: r.y + (1 - ease.out(d)) * 60, w: r.w, h: r.h }, g.m, clipFrame(g.m.k, t, T.stab[1], 0.6 + n * 0.3), { alpha: d, focus: hit(t, T.stab[1] + n * 0.06, 6) });
        });
        const dk = tween(t, 62.9, 63.6);
        if (dk > 0) { const g0 = pos(0, 0), g1 = pos(2, 1); droste(ctx, { x: g0.x, y: g0.y, w: g1.x + g1.w - g0.x, h: g1.y + g1.h - g0.y }, 3, { alpha: dk }); }
        // 斩痕：画面被斜着劈开的那一道
        const sk = (t - T.stab[1]) / 0.35;
        if (sk >= 0 && sk < 1) { ctx.save(); ctx.translate(960, 540); ctx.rotate(-0.38); ctx.fillStyle = `rgba(230,60,90,${1 - sk})`; ctx.fillRect(-1300, -3 - 20 * (1 - sk), 2600 * ease.outExpo(clamp(sk * 4)), 6 + 40 * (1 - sk)); ctx.fillStyle = `rgba(255,246,240,${1 - sk})`; ctx.fillRect(-1300, -1.5, 2600 * ease.outExpo(clamp(sk * 4)), 3); ctx.restore(); }
      } else if (t < T.stab[3]) {                                            // 64.45 霓虹雨巷：踉跄、扶墙、抬头
        fullMem(ctx, A, MEM[3], clipFrame('W', t, T.stab[2], 1.0, 1, false), t, T.stab[2], { grade: 'rgba(10,20,40,0.1)' });
      } else if (t < 68.4) {                                                 // 66.71 雪夜：独坐、抬头望天
        fullMem(ctx, A, MEM[1], clipFrame('R', t, T.stab[3], 2.2, 1, false), t, T.stab[3], { grade: 'rgba(10,20,40,0.12)' });
      } else {                                                               // 68.4–71.78 回忆全部化作光，流回岛心的本体；红退成蓝
        drawWorld(ctx, 58.2);
        const k = tween(t, 68.4, 71.5);
        const R = rng(6868);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 90; i++) {
          const m = MEM[i % 6], a0 = R() * Math.PI * 2, r0 = 300 + R() * 700, delay = R() * 1.6, u = clamp((t - 68.4 - delay) / 1.4);
          if (u <= 0 || u >= 1) continue;
          const e = ease.in(u), x = lerp(960 + Math.cos(a0) * r0 * 1.4, 960, e), y = lerp(560 + Math.sin(a0) * r0 * 0.6 - 200, 380, e) - Math.sin(Math.PI * u) * 120;
          const w = 230 * (1 - e) + 6, h = w * 0.56;
          ctx.globalCompositeOperation = 'source-over'; memWin(ctx, A, { x: x - w / 2, y: y - h / 2, w, h }, m, clipFrame(m.k, t, 0, i * 0.3), { alpha: 1 - e * 0.6 });
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,220,200,${0.5 * e})`; ctx.fillRect(x - 3, y - 3, 6, 6);
        }
        ctx.restore();
        // 退红：深蓝慢慢浸上来
        ctx.fillStyle = `rgba(14,30,60,${0.45 * k})`; ctx.fillRect(0, 0, 1920, 1080);
        const fl = tween(t, 71.3, T.s7); ctx.fillStyle = `rgba(10,18,32,${fl})`; ctx.fillRect(0, 0, 1920, 1080);
      }
    },
  };
  const kick = T.stab.reduce((s, x) => s + 0.06 * hit(t, x, 6), 0);
  const sh = T.stab.reduce((s, x) => s + 10 * hit(t, x, 8), 0);
  const push = t < T.stab[1] ? 1 + 0.05 * tween(t, T.stab[0], T.stab[1]) : t >= T.stab[2] && t < 68.4 ? 1 + 0.04 * tween(t, t < T.stab[3] ? T.stab[2] : T.stab[3], t < T.stab[3] ? T.stab[3] : 68.4) : 1;
  capture(F, push + kick, 960 + Math.sin(t * 91) * sh, 540 + Math.cos(t * 73) * sh * 0.7, 0, 0);
  F.lens.ca = 0.002 + T.stab.reduce((s, x) => s + 0.016 * hit(t, x, 6), 0);
  F.lens.dist = T.stab.reduce((s, x) => s + 0.28 * hit(t, x, 7) * Math.cos((t - x) * 28), 0);
  F.lens.zoomBlur = T.stab.reduce((s, x) => s + 0.05 * hit(t, x, 8), 0) + (t > 68.4 && t < 71.8 ? 0.03 * tween(t, 68.4, 71.5) : 0);
  F.lens.flash = 0;
  F.mb = { samples: 3, shutter: 0.5 };
}

// ======================================================================
// S7 · 1:11.78–1:19.77 · 目を閉じれば / 長い髪が：她闭上眼，厮杀停了；光标把剩下的窗口一扇扇最小化，任务栏里亮成一串灯
// ======================================================================
const S7WIN = [{ m: MEM[4], r: { x: 70, y: 150, w: 470, h: 290 } }, { m: MEM[3], r: { x: 1390, y: 190, w: 460, h: 285 } }, { m: MEM[1], r: { x: 120, y: 600, w: 430, h: 266 } }];
const LAMPX = [870, 960, 1050];
function cursorS7(t) {
  // 每一拍之前移到那扇窗的“最小化”按钮上，正拍点下；之后沿着灯线慢慢滑过
  const tgt = S7WIN.map((w) => [w.r.x + w.r.w - 30 * 3.3, w.r.y + 14]);
  const path = [[1180, 720, 71.78], [1180, 700, 72.9], [...tgt[0], T.trip[0]], [...tgt[0], T.trip[0] + 0.25], [...tgt[1], T.trip[1]], [...tgt[1], T.trip[1] + 0.25], [...tgt[2], T.trip[2]], [...tgt[2], T.trip[2] + 0.3], [LAMPX[0], 1010, 77.9], [LAMPX[2], 1012, 79.0], [LAMPX[2] + 60, 990, 79.77]];
  let x = path[0][0], y = path[0][1];
  for (let i = 1; i < path.length; i++) { const [x0, y0, t0] = path[i - 1], [x1, y1, t1] = path[i]; if (t <= t1) { const u = ease.inOut(clamp((t - t0) / (t1 - t0))); x = lerp(x0, x1, u); y = lerp(y0, y1, u); break; } x = x1; y = y1; }
  return { x, y, type: 'arrow', s: 1.3, t, press: T.trip.reduce((s, b) => s + hit(t, b, 12), 0), ripples: T.trip.map((b, i) => ({ t0: b, x: tgt[i][0], y: tgt[i][1] })) };
}
function sceneS7(t, F, A, capture) {
  const cur = cursorS7(t);
  F.screen = {
    t, ownCursor: true, cursorFn: () => cur,
    draw(ctx, c) {
      UI.wallpaper(ctx, { sky: 0 });
      ctx.fillStyle = 'rgba(12,26,52,0.55)'; ctx.fillRect(0, 0, 1920, 1080);               // 深蓝
      // 她：闭上眼、漂浮起来（窗口名只写「璇儿」——本体）
      const fr = clipFrame('P', t, T.s7, 0, 1, false);
      const R0 = { x: 560, y: 120, w: 800, h: 470 }, inK = ease.out(clamp((t - T.s7) / 0.6));
      const big = { x: 0, y: 0, w: 1920, h: 1032 }, r = { x: lerp(big.x, R0.x, ease.inOut(tween(t, 74.6, 75.9))), y: lerp(big.y, R0.y, ease.inOut(tween(t, 74.6, 75.9))), w: lerp(big.w, R0.w, ease.inOut(tween(t, 74.6, 75.9))), h: lerp(big.h, R0.h, ease.inOut(tween(t, 74.6, 75.9))) };
      memWin(ctx, A, r, { k: 'P' }, fr, { title: '璇儿', alpha: 1, grade: 'rgba(10,30,70,0.18)' });
      // 剩下的三扇回忆：一拍一扇被最小化，缩进任务栏
      S7WIN.forEach((w, i) => {
        const b = T.trip[i], k = ease.in(clamp((t - b) / 0.32));
        if (k >= 1) return;
        const tx = LAMPX[i], ty = 1056;
        const rr = { x: lerp(w.r.x, tx - 10, k), y: lerp(w.r.y, ty - 10, k), w: lerp(w.r.w, 20, k), h: lerp(w.r.h, 14, k) };
        memWin(ctx, A, rr, w.m, clipFrame(w.m.k, t, 0, 1 + i, 0.35), { alpha: inK * (1 - 0.3 * k), grade: 'rgba(10,24,50,0.35)', focus: t > b - 0.4 && t < b ? 1 : 0 });
      });
      UI.taskbar(ctx, { t: Math.min(t, 59), focusApp: 'atelier', activeApps: ['atelier', 'caption'] });
      // 任务栏里的三盏灯：最小化进去的窗口变成灯；唱到「灯りをつなぐ」时一根细光把它们连起来
      LAMPX.forEach((x, i) => {
        const on = clamp((t - T.trip[i] - 0.3) / 0.3); if (on <= 0) return;
        const glow = on * (0.7 + 0.3 * Math.sin(t * 3 + i));
        const g = ctx.createRadialGradient(x, 1056, 0, x, 1056, 30); g.addColorStop(0, `rgba(255,213,154,${0.9 * glow})`); g.addColorStop(1, 'rgba(255,213,154,0)');
        ctx.fillStyle = g; ctx.fillRect(x - 30, 1026, 60, 54);
        ctx.fillStyle = `rgba(255,236,200,${glow})`; ctx.beginPath(); ctx.arc(x, 1056, 4.5, 0, Math.PI * 2); ctx.fill();
      });
      const th = tween(t, 77.16, 78.8);
      if (th > 0) {
        ctx.save(); ctx.strokeStyle = 'rgba(255,220,170,0.9)'; ctx.lineWidth = 1.6; ctx.shadowColor = 'rgba(255,200,140,0.9)'; ctx.shadowBlur = 10;
        ctx.beginPath(); for (let k = 0; k <= 60 * th; k++) { const u = k / 60, x = lerp(LAMPX[0], LAMPX[2], u), y = 1056 - Math.sin(u * Math.PI * 2) * 10 - Math.sin(u * Math.PI) * 14; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore();
      }
      UI.cursor(ctx, c);
      // 79.0 起慢慢暗下：显示器要休眠了
      const dk = tween(t, 79.1, T.sleep); if (dk > 0) { ctx.fillStyle = `rgba(0,0,0,${dk})`; ctx.fillRect(0, 0, 1920, 1080); }
    },
  };
  capture(F, 1 + 0.02 * tween(t, T.s7, T.sleep) + T.trip.reduce((s, b) => s + 0.01 * hit(t, b, 9), 0), 960, 540, 0, 0);
  F.lens.ca = 0.0016; F.lens.dist = 0; F.lens.zoomBlur = 0; F.lens.flash = 0;
  F.lens.lift = [0, 0.004, 0.014];
  F.mb = { samples: 3, shutter: 0.5 };
}

// ======================================================================
// S8 · 1:19.77–1:22.44 · 急停 · 休眠：显示器熄屏；黑玻璃上映出那道裂纹；电源灯慢慢呼吸
// ======================================================================
function sceneS8(t, F, A, capture) {
  F.screen = {
    t, ownCursor: true, cursorFn: () => null,
    draw(ctx) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1920, 1080);
      const osd = tween(t, T.sleep, T.sleep + 0.1) * (1 - tween(t, 80.6, 80.9));
      if (osd > 0) {
        ctx.save(); ctx.globalAlpha = osd; ctx.fillStyle = 'rgba(30,34,34,0.95)'; UI.rr(ctx, 760, 500, 400, 80, 8); ctx.fill();
        ctx.font = `400 20px ${FONT.ui}`; ctx.fillStyle = '#d8d0c4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('无信号 · 进入省电模式', 960, 540); ctx.restore();
      }
    },
  };
  // 镜头：退到屏幕外（实体视角），轻微侧角，看得到黑玻璃上的裂纹反光
  const u = ease.out(tween(t, T.sleep, T.sleep + 1.2));
  capture(F, lerp(1.0, 0.78, u), 940, 560, 0.12 * u, -0.02 * u);
  F.breakout = { kind: 'none', crack: { x: 672, y: 648, k: 1, a: 0.85 * u } };
  F.glass = 1.0 + 0.8 * u; F.glassStreak = lerp(-0.3, 1.2, tween(t, 80.2, 82.0));
  F.optics = { amt: 0.02, row: 0.4, vig: 0.1 };
  F.light = { color: '#6a5a50', intensity: 0.35 };
  F.lens.expo = 1.0; F.lens.ca = 0.0015; F.lens.vig = 0.6; F.lens.flash = 0; F.lens.dist = 0; F.lens.zoomBlur = 0;
  F.bloom = { strength: 0.5, radius: 0.6, threshold: 0.6 };
  F.mb = { samples: 1, shutter: 0 };
}

// ======================================================================
// S9 · 1:22.44–1:39.73 · いきて：屏幕被唤醒；沉睡的她（G）漂在中间；光标替她把身边暗着的世界一扇扇点亮；
//      亮起的窗口落下去，排成一座灯火之城——就建在 S5 的那座岛上；镜头拉远，她睡在城的上空
// ======================================================================
const WL9 = (() => {
  const R = rng(9090), names = ['snow', 'sea', 'desert', 'forest', 'lantern', 'aurora', 'sakura', 'maple', 'neon', 'sunflower', 'bamboo', 'islands', 'lighthouse', 'fireflies', 'terraces', 'canyon'], out = [];
  const slots = [[120, 140], [430, 90], [1420, 100], [1720, 230], [90, 430], [1760, 520], [180, 760], [500, 830], [1350, 820], [1660, 790], [760, 70], [1150, 60], [60, 600], [1500, 420], [330, 330], [1580, 640]];
  slots.forEach(([x, y], i) => out.push({ x, y, w: 230 + R() * 60, world: i, name: names[i], lit: 82.6 + i * BEAT, ph: R() * 6 }));
  out.slice(10).forEach((w, i) => { w.lit = T.trip3[Math.floor(i / 2)] ?? T.trip3[2]; });   // 三连卡点：每一拍两扇同时亮
  return out;
})();
const GWIN = { x: 600, y: 230, w: 720, h: 420 };
function cursorS9(t) {
  const clicks = WL9.map((w) => [w.x + w.w / 2, w.y + w.w * 0.3, w.lit]).sort((a, b) => a[2] - b[2]);
  let x = 960 + 40 * noise1(t * 3, 1) * (t < 82.6 ? 1 : 0), y = 600 + 30 * noise1(t * 3, 2) * (t < 82.6 ? 1 : 0);
  let prev = [960, 600, T.wake];
  for (const c of clicks) { if (t <= c[2]) { const u = ease.inOut(clamp((t - prev[2] - 0.02) / Math.max(0.12, c[2] - prev[2] - 0.04))); x = lerp(prev[0], c[0], u); y = lerp(prev[1], c[1], u); break; } prev = c; x = c[0]; y = c[1]; }
  return { x, y, type: 'arrow', s: 1.3, t, press: WL9.reduce((s, w) => s + hit(t, w.lit, 12), 0), ripples: WL9.map((w) => ({ t0: w.lit, x: w.x + w.w / 2, y: w.y + w.w * 0.3, color: '#ffd59a' })) };
}

// ---------- 三维灯火城：建在 S5 的那座岛上；点亮的窗口落下去，一栋栋楼升起来 ----------
const TAU = Math.PI * 2;
function cam3p(target, yaw, pitch, dist, f = 1000) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const proj = (P) => {
    const x = P[0] - target[0], y = P[1] - target[1], z = P[2] - target[2];
    const x1 = x * cy - z * sy, z1 = x * sy + z * cy, up = y * cp + z1 * sp, d = -y * sp + z1 * cp + dist;
    if (d < 40) return null;
    const k = f / d; return { x: 960 + x1 * k, y: 540 - up * k, k, d };
  };
  proj.pos = [target[0] - dist * cp * sy, target[1] + dist * sp, target[2] - dist * cp * cy];
  return proj;
}
const ISLE = 1800;
const CITY3 = (() => {
  const R = rng(9393), out = [{ x: 0, z: 0, w: 150, d: 150, h: 980, roof: 2, rise: 92.15, seed: 0 }], occ = [[0, 0, 140]];
  for (let n = 0; out.length < 200 && n < 4000; n++) {
    const a = R() * TAU, r = 180 + Math.pow(R(), 0.8) * 1450, x = Math.cos(a) * r, z = Math.sin(a) * r, w = 50 + R() * 80, d = 50 + R() * 80, rad = Math.max(w, d) * 0.62;
    if (occ.some(([ox, oz, or]) => Math.hypot(ox - x, oz - z) < or + rad + 12)) continue;
    occ.push([x, z, rad]);
    const h = 80 + 680 * Math.pow(1 - r / 1700, 2.2) * (0.45 + R() * 0.75);
    out.push({ x, z, w, d, h, roof: Math.floor(R() * 4), rise: 92.2 + (r / 1650) * 2.3 + R() * 0.25, seed: out.length });
  }
  return out;
})();
const LANT3 = (() => { const R = rng(7373); return Array.from({ length: 160 }, () => ({ a: R() * TAU, r: R() * 1700, y0: R() * 1600, v: 40 + R() * 70, s: 6 + R() * 8, ph: R() * 6 })); })();
function cityCam(t) {
  const [dist, pitch, yaw, ty] = keys(t, [[92.0, [1250, 0.04, -1.05, 230]], [T.pull, [2300, 0.2, 0.08, 300]], [98.6, [4300, 0.46, 0.45, 420]], [T.dim, [4600, 0.48, 0.5, 430]], [T.drop, [5000, 0.5, 0.56, 430]]]);
  return cam3p([0, ty, 0], yaw, pitch, dist);
}
function drawCity3D(ctx, t, A, { dim = 0, alpha = 1 } = {}) {
  const cam = cityCam(Math.min(t, T.drop)), P = cam.pos, lt = 1 - dim;
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.fillStyle = '#05070a'; ctx.fillRect(0, 0, 1920, 1080);
  const sky = ctx.createLinearGradient(0, 0, 0, 1080); sky.addColorStop(0, 'rgba(18,24,44,0.9)'); sky.addColorStop(0.6, `rgba(40,26,30,${0.5 * lt})`); sky.addColorStop(1, 'rgba(5,7,10,0)');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1920, 1080);
  const R0 = rng(4040); for (let i = 0; i < 160; i++) { ctx.fillStyle = `rgba(238,228,217,${0.15 + 0.3 * R0()})`; ctx.fillRect(R0() * 1920, R0() * 600, 1.5, 1.5); }
  // 岛：地面（暗）+ 环路与放射街道（暖）+ 悬崖边缘垂落的岩脉
  const ring = (r, y = 0) => { const pts = []; for (let k = 0; k <= 96; k++) { const a = (k / 96) * TAU; pts.push(cam([Math.cos(a) * r, y, Math.sin(a) * r])); } return pts; };
  const path = (pts) => { ctx.beginPath(); let s = false; for (const q of pts) { if (!q) { s = false; continue; } s ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); s = true; } };
  path(ring(ISLE)); ctx.closePath(); ctx.fillStyle = '#0b0d0e'; ctx.fill();
  for (let k = 0; k < 48; k++) {                                                        // 悬崖：岛下的岩脉，向黑暗里垂落
    const a = (k / 48) * TAU, top = cam([Math.cos(a) * ISLE, 0, Math.sin(a) * ISLE]), bot = cam([Math.cos(a) * ISLE * 0.7, -500 - 400 * hash2(k, 1), Math.sin(a) * ISLE * 0.7]);
    if (!top || !bot) continue;
    const g = ctx.createLinearGradient(top.x, top.y, bot.x, bot.y); g.addColorStop(0, `rgba(238,228,217,${0.28 * lt})`); g.addColorStop(1, 'rgba(238,228,217,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(bot.x, bot.y); ctx.stroke();
  }
  ctx.lineWidth = 1.2;
  for (const r of [420, 850, 1300]) { path(ring(r)); ctx.strokeStyle = `rgba(255,186,110,${0.35 * lt})`; ctx.stroke(); }
  path(ring(ISLE)); ctx.strokeStyle = `rgba(255,200,140,${0.5 * lt})`; ctx.stroke();
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + 0.13; path([cam([Math.cos(a) * 170, 0, Math.sin(a) * 170]), cam([Math.cos(a) * ISLE, 0, Math.sin(a) * ISLE])]); ctx.strokeStyle = `rgba(255,186,110,${0.3 * lt})`; ctx.stroke(); }
  // 城中心的光：她的本体所在
  const c0 = cam([0, 0, 0]); if (c0) { const g = ctx.createRadialGradient(c0.x, c0.y, 0, c0.x, c0.y, 700 * c0.k * 2.4); g.addColorStop(0, `rgba(255,190,120,${0.3 * lt})`); g.addColorStop(1, 'rgba(255,170,90,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080); ctx.restore(); }
  // 楼：远的先画；只画朝向镜头的面；面上一格格灯窗
  const bs = CITY3.map((b) => ({ b, d: Math.hypot(b.x - P[0], b.z - P[2]) })).sort((a, b) => b.d - a.d);
  for (const { b } of bs) {
    const rise = ease.outBack(clamp((t - b.rise) / 0.55), 1.1);
    if (rise <= 0.01) continue;
    const h = b.h * rise, x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;
    const faces = [
      { n: [0, 0, -1], c: [[x0, z0], [x1, z0]] }, { n: [1, 0, 0], c: [[x1, z0], [x1, z1]] },
      { n: [0, 0, 1], c: [[x1, z1], [x0, z1]] }, { n: [-1, 0, 0], c: [[x0, z1], [x0, z0]] },
    ];
    const R = rng(b.seed * 31 + 7);
    for (const f of faces) {
      const mx = (f.c[0][0] + f.c[1][0]) / 2, mz = (f.c[0][1] + f.c[1][1]) / 2;
      if ((P[0] - mx) * f.n[0] + (P[2] - mz) * f.n[2] <= 0) continue;
      const q = [cam([f.c[0][0], 0, f.c[0][1]]), cam([f.c[1][0], 0, f.c[1][1]]), cam([f.c[1][0], h, f.c[1][1]]), cam([f.c[0][0], h, f.c[0][1]])];
      if (q.some((p) => !p)) continue;
      ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
      ctx.fillStyle = f.n[0] ? '#0d1012' : '#101416'; ctx.fill();
      ctx.strokeStyle = `rgba(255,200,140,${0.22 * lt})`; ctx.lineWidth = 0.8; ctx.stroke();
      const wl = Math.hypot(f.c[1][0] - f.c[0][0], f.c[1][1] - f.c[0][1]), nc = Math.max(1, Math.floor(wl / 22)), nr = Math.max(1, Math.floor(h / 26));
      for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) {
        if (R() > 0.56) continue;
        const u = (i + 0.5) / nc, v = (j + 0.5) / nr, wx = lerp(f.c[0][0], f.c[1][0], u), wz = lerp(f.c[0][1], f.c[1][1], u), p = cam([wx, v * h, wz]);
        if (!p) continue;
        const fl = 0.6 + 0.4 * Math.sin(t * 2.2 + i * 1.7 + j * 0.9 + b.seed), s = Math.max(1, 8 * p.k);
        ctx.fillStyle = `rgba(255,${180 + R() * 50},${95 + R() * 50},${(0.55 + 0.45 * fl) * lt * (0.25 + 0.75 * clamp(rise))})`;
        ctx.fillRect(p.x - s / 2, p.y - s * 0.65, s, s * 1.3);
      }
    }
    // 屋顶
    const top = [cam([x0, h, z0]), cam([x1, h, z0]), cam([x1, h, z1]), cam([x0, h, z1])];
    if (!top.some((p) => !p) && P[1] > h) { ctx.beginPath(); top.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.fillStyle = '#14191b'; ctx.fill(); ctx.strokeStyle = `rgba(255,200,140,${0.3 * lt})`; ctx.stroke(); }
    if (b.roof >= 2 && rise > 0.6) {                                                    // 尖顶 / 天线，顶上一盏红灯
      const tip = cam([b.x, h + (b.roof === 2 ? b.w * 0.9 : 110), b.z]), base = cam([b.x, h, b.z]);
      if (tip && base) { ctx.strokeStyle = `rgba(255,200,140,${0.6 * lt})`; ctx.lineWidth = Math.max(1, 3 * base.k); ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(tip.x, tip.y); ctx.stroke(); ctx.fillStyle = `rgba(255,110,100,${(0.5 + 0.5 * Math.sin(t * 3 + b.seed)) * lt})`; ctx.beginPath(); ctx.arc(tip.x, tip.y, Math.max(1.5, 5 * tip.k), 0, TAU); ctx.fill(); }
    }
  }
  // 灯笼：从城里升起
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const L of LANT3) {
    const y = (L.y0 + (t - 91.9) * L.v) % 2400, p = cam([Math.cos(L.a) * L.r, y, Math.sin(L.a) * L.r]); if (!p) continue;
    const s = Math.min(14, L.s * p.k * 2.2), a = clamp((t - 92.2) / 1.2) * lt * clamp(1 - y / 2400) * 0.8 * clamp((p.d - 300) / 600);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s * 3); g.addColorStop(0, `rgba(255,196,120,${a})`); g.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = g; ctx.fillRect(p.x - s * 3, p.y - s * 3, s * 6, s * 6);
  }
  ctx.restore();
  ctx.restore();
  return cam;
}
const hash2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };

function sceneS9(t, F, A, capture) {
  const cur = cursorS9(t);
  const fall = ease.in(tween(t, T.city, T.city + 0.55));                            // 91.9：点亮的窗口落下去（变成城）
  F.screen = {
    t, ownCursor: true, cursorFn: () => cur,
    draw(ctx, c) {
      let cam = null;
      if (t >= T.city) cam = drawCity3D(ctx, t, A, { alpha: ease.out(tween(t, T.city + 0.15, T.city + 0.7)) });
      if (fall < 1) {
        ctx.save(); ctx.globalAlpha = 1 - fall;
        UI.wallpaper(ctx, { sky: 0 });
        ctx.fillStyle = 'rgba(8,12,18,0.5)'; ctx.fillRect(0, 0, 1920, 1080);
        ctx.restore();
        const on = tween(t, T.wake, T.wake + 0.25); if (on < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - on})`; ctx.fillRect(0, 0, 1920, 1080); }
        WL9.forEach((w, i) => {
          const lit = clamp((t - w.lit) / 0.35), img = A.worlds[w.world];
          const r0 = { x: w.x + 6 * noise1(t * 0.4, i), y: w.y + 8 * noise1(t * 0.3, i + 9), w: w.w, h: w.w * 0.62 };
          const r = { x: lerp(r0.x, 960 + (r0.x - 960) * 0.3, fall), y: lerp(r0.y, 1150, fall), w: r0.w * (1 - 0.8 * fall), h: r0.h * (1 - 0.8 * fall) };
          ctx.save();
          ctx.fillStyle = '#121615'; ctx.fillRect(r.x, r.y, r.w, r.h);
          ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
          if (img) { ctx.globalAlpha = 0.25 + 0.75 * lit; cover(ctx, img, r); ctx.globalAlpha = 1; }
          if (lit > 0) { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(255,190,110,${0.7 * lit})`; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.globalCompositeOperation = 'source-over'; }
          ctx.restore();
          ctx.strokeStyle = lit > 0 ? `rgba(255,213,154,${0.5 + 0.4 * lit})` : 'rgba(238,228,217,0.18)'; ctx.lineWidth = 1; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
          const k = (t - w.lit) / 0.6; if (k > 0 && k < 1) { ctx.strokeStyle = `rgba(255,213,154,${1 - k})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 20 + 140 * ease.out(k), 0, Math.PI * 2); ctx.stroke(); }
          if (lit > 0) { const cx = r.x + r.w / 2, cy = r.y + r.h * 0.55, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 40); g.addColorStop(0, `rgba(255,220,160,${0.9 * lit})`); g.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = g; ctx.fillRect(cx - 40, cy - 40, 80, 80); }
          if (fall > 0) { ctx.fillStyle = `rgba(255,210,150,${0.6 * fall})`; ctx.fillRect(r.x + r.w / 2 - 1, r.y - 120 * fall, 2, 120 * fall); }    // 落下时拖出的光
        });
      }
      // 沉睡的她（G）：2D 时在画面中间；进城后漂在城的上空（随镜头透视）
      let gr = { ...GWIN, y: GWIN.y + 8 * Math.sin(t * 0.9) };
      if (cam) {
        const p = cam([0, 1150, 0]), u = ease.inOut(tween(t, T.city, 92.9));
        if (p) { const w = clamp(1500 * p.k, 260, 900), h = w * 420 / 720, tgt = { x: p.x - w / 2, y: Math.max(40, p.y - h / 2) + 8 * Math.sin(t * 0.9), w, h }; gr = { x: lerp(gr.x, tgt.x, u), y: lerp(gr.y, tgt.y, u), w: lerp(gr.w, tgt.w, u), h: lerp(gr.h, tgt.h, u) }; }
      }
      const glow = ctx.createRadialGradient(gr.x + gr.w / 2, gr.y + gr.h / 2, 0, gr.x + gr.w / 2, gr.y + gr.h / 2, gr.w * 0.9);
      glow.addColorStop(0, `rgba(255,200,140,${0.25 * clamp((t - T.city) / 1)})`); glow.addColorStop(1, 'rgba(255,200,140,0)');
      ctx.fillStyle = glow; ctx.fillRect(gr.x - gr.w, gr.y - gr.h, gr.w * 3, gr.h * 3);
      memWin(ctx, A, gr, { k: 'G' }, clipFrame('G', t, T.wake, 0, 0.8), { title: '璇儿 · 休眠中', lit: 0.25 + 0.5 * clamp((t - T.city) / 2) });
      if (t < T.city + 0.6) UI.cursor(ctx, { ...c, alpha: 1 - clamp((t - T.city) / 0.6) });
    },
  };
  capture(F, 1 + 0.015 * Math.sin(t * 0.5) + T.trip3.reduce((s, b) => s + 0.012 * hit(t, b, 8), 0), 960, 540, 0, 0);
  F.lens.ca = 0.0016; F.lens.dist = 0; F.lens.zoomBlur = 0.04 * hit(t, T.city + 0.15, 4); F.lens.flash = 0.25 * hit(t, T.wake, 8) + 0.2 * hit(t, T.city + 0.15, 6);
  F.lens.lift = [0.012, 0.006, 0];
  F.bloom = { strength: 0.55, radius: 0.6, threshold: 0.7 };
  F.mb = { samples: 3, shutter: 0.5 };
}

// ======================================================================
// S10 · 1:39.73–1:45.92 · 静默 · 青空の下で：城的灯一盏盏暗成余烬；光标独自在中间呼吸；1:45.13 它走到屏幕边缘，抵在玻璃内侧
// ======================================================================
function sceneS10(t, F, A, capture) {
  const toEdge = ease.inOut(tween(t, T.gap - 0.3, T.drop - 0.05));
  const cx = lerp(960, 672, toEdge), cy = lerp(540, 648, toEdge);
  F.screen = {
    t, ownCursor: true, cursorFn: () => null,
    draw(ctx) {
      const dim = 0.5 * tween(t, T.dim, T.dim + 1.0) - 0.2 * tween(t, T.relight, T.gap);
      drawCity3D(ctx, t, A, { dim });
      ctx.fillStyle = `rgba(2,3,4,${0.12 * tween(t, T.dim, T.dim + 1.0)})`; ctx.fillRect(0, 0, 1920, 1080);
      const tr = t > T.relight ? 2 * noise1(t * 30, 4) * tween(t, T.relight, T.gap) : 0;
      UI.cursor(ctx, { x: cx + tr, y: cy + tr * 0.6, type: 'busy', s: 1.6, t: t * 0.25 });
    },
  };
  const phys = t >= T.gap;
  if (!phys) capture(F, 1 + 0.03 * tween(t, T.dim, T.gap), 960, 540, 0, 0);
  else { const u = ease.out(tween(t, T.gap, T.drop)); capture(F, lerp(2.4, 2.8, u), 700, 640, 0.32, 0.04); }
  F.breakout = { kind: 'none', crack: { x: 672, y: 648, k: 1, a: phys ? 0.95 : 0.035 } };
  F.glass = phys ? 1.6 : 0.4;
  F.light = { color: '#3a3430', intensity: 0.5 };
  F.lens.ca = 0.0016; F.lens.dist = 0; F.lens.zoomBlur = 0; F.lens.flash = 0; F.lens.vig = 0.55;
  F.mb = { samples: 2, shutter: 0.5 };
}

// ======================================================================
// S11 · 1:45.92–1:57.19 · 最终爆发：裂纹彻底碎开，壁纸同一帧变成青空，光标作为实物冲出屏幕；
//      青空下她伸出食指，点在玻璃上；光标从我们这一侧迎上去（箭头本来的朝向：尖端朝左上，正对她的指腹），
//      触到的那一刻时间放慢——S2 里是光标把她冻僵的手捂热，这一次是她把光标捂热：光标从骨白变成暖金，
//      金色的脉络从接触点沿着玻璃散开（与 S5 汇入本体的那张叶脉网同一个图形）；断拍处灯火升上青空
// ======================================================================
const TOUCH = [0.365, 0.36];                                                            // H 第 68 帧：指腹按在玻璃上的位置（画幅比例）
// H 的时间重映射：接触前后 1.6 秒放慢到 0.4 倍
const SLOW = [108.75, 110.35, 0.4];
function hClip(t) {
  const cTouch = 67 / 24, c0 = cTouch - (T.touch - SLOW[0]) * SLOW[2];
  let c;
  if (t < SLOW[0]) c = c0 - (SLOW[0] - t);
  else if (t < SLOW[1]) c = c0 + (t - SLOW[0]) * SLOW[2];
  else c = c0 + (SLOW[1] - SLOW[0]) * SLOW[2] + (t - SLOW[1]);
  return clamp(Math.floor(c * 24) + 1, 1, LATE_CLIPS.T.n);
}
const VEINS = (() => {                                                                  // 金色脉络：从接触点分叉散开
  const R = rng(1093), out = [];
  const grow = (x, y, a, len, w, d0, depth) => {
    let px = x, py = y; const pts = [[px, py]];
    for (let s = 0; s < len; s += 18) { a += (R() - 0.5) * 0.5; px += Math.cos(a) * 18; py += Math.sin(a) * 18; pts.push([px, py]); }
    out.push({ pts, w, d0 });
    if (depth < 3) for (let k = 0; k < 2; k++) { const i = Math.floor(pts.length * (0.4 + R() * 0.5)); const [bx, by] = pts[i]; grow(bx, by, a + (R() < 0.5 ? -1 : 1) * (0.4 + R() * 0.6), len * 0.55, w * 0.6, d0 + (i / pts.length) * 0.5, depth + 1); }
  };
  for (let k = 0; k < 9; k++) grow(0, 0, (k / 9) * TAU + R() * 0.4, 200 + R() * 220, 2.2, 0, 0);
  return out;
})();
function sceneS11(t, F, A, capture) {
  const k = t - T.drop;
  if (t < 107.2) {                                                                       // 碎开：实体视角
    F.screen = {
      t, ownCursor: true, cursorFn: () => null,
      draw(ctx) {
        UI.wallpaper(ctx, { sky: clamp(k / 0.08) });
        const img = A.clipImg('T', 1);
        if (img) { ctx.globalAlpha = clamp((k - 0.05) / 0.4); cover(ctx, img, { x: 0, y: 0, w: 1920, h: 1080 }); ctx.globalAlpha = 1; }
        echoBurst(ctx, A, t, T.drop, 1.0, { past: 3.0, rot: -0.08 });
      },
    };
    const kick = (1 - Math.exp(-k * 18)) * Math.exp(-k * 2.2);
    const u = ease.out(clamp(k / 0.8));
    capture(F, lerp(2.6, 1.15, u), lerp(700, 900, u), lerp(640, 560, u), 0.32 - 0.25 * u + 0.05 * kick, 0.04);
    F.cam.pos = [F.cam.pos[0], F.cam.pos[1], F.cam.pos[2] + 0.08 * kick];
    F.cam.roll = 0.05 * kick * Math.sin(k * 9);
    F.breakout = { kind: 'reachless', crack: { x: 672, y: 648, k: 1, a: 1 }, shards: k * 0.9 };
    F.cursorFly = { k: k * 0.8, x: 672, y: 648 };
    F.glass = 1.2 + 2.5 * hit(k, 0, 4);
    F.glassStreak = lerp(-0.2, 1.6, ease.out(clamp(k / 0.45)));
    F.lens.flash = k < 1 / 30 ? 0.95 : 0.4 * hit(k, 1 / 30, 8);
    F.lens.ca = 0.002 + 0.035 * hit(k, 0, 5);
    F.lens.dist = 0.6 * Math.exp(-k * 7) * Math.cos(k * 32);
    F.lens.zoomBlur = 0.1 * Math.exp(-k * 8);
    F.lens.center = [0.38, 0.42];
    F.bloom = { strength: 0.4 + 0.8 * hit(k, 0, 5), radius: 0.6, threshold: 0.8 };
    F.light = { color: '#cfeef7', intensity: 6 + 6 * hit(k, 0, 4) };
    F.mb = { samples: 6, shutter: 0.7 };
    return;
  }
  const useEnd = t >= T.stabs2[0];
  const tip = [TOUCH[0] * 1920, 4.5 + TOUCH[1] * 1071];
  F.screen = {
    t, ownCursor: true, cursorFn: () => null,
    draw(ctx) {
      if (!useEnd) cover(ctx, A.clipImg('T', hClip(t)), { x: 0, y: 0, w: 1920, h: 1080 });
      else drawEnding(ctx, t, A);
      if (!useEnd) {
        // 光标：从右下方、我们这一侧迎上去；尖端在最后一点距离上慢下来，碰到指腹
        const a = t < T.touch ? ease.out(tween(t, 107.3, T.touch)) : 1;
        const gap = t < T.touch ? 90 * Math.pow(1 - a, 1.6) : 0;
        const x = tip[0] + 8 + gap * 0.9 + (1 - a) * 700, y = tip[1] + 6 + gap * 0.6 + (1 - a) * 520;
        const warm = ease.inOut(tween(t, T.touch, T.touch + 0.8));
        // 金色脉络：沿着玻璃从接触点散开，然后慢慢淡去
        const vk = t - T.touch;
        if (vk > 0) {
          ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.lineCap = 'round';
          for (const v of VEINS) {
            const g = clamp((vk - v.d0 * 0.9) / 1.1); if (g <= 0) continue;
            const n = Math.max(2, Math.ceil(v.pts.length * ease.out(g))), fade = 1 - tween(vk, 1.4, 3.0);
            ctx.strokeStyle = `rgba(255,180,100,${0.62 * fade})`; ctx.lineWidth = v.w * 1.2; ctx.shadowColor = 'rgba(255,170,90,0.8)'; ctx.shadowBlur = 8;
            ctx.beginPath(); for (let i = 0; i < n; i++) { const [px, py] = v.pts[i]; i ? ctx.lineTo(tip[0] + px, tip[1] + py) : ctx.moveTo(tip[0] + px, tip[1] + py); } ctx.stroke();
          }
          ctx.restore();
        }
        // 光环（与 S2 那次点击同一个图形，这次是暖金）
        for (const [d0, lw] of [[0, 3], [0.18, 1.8], [0.36, 1]]) {
          const q = (t - T.touch - d0) / 1.8; if (q < 0 || q > 1) continue;
          ctx.save(); ctx.strokeStyle = `rgba(255,213,154,${0.9 * (1 - q)})`; ctx.lineWidth = lw * (1 - q) + 0.8; ctx.shadowColor = 'rgba(255,200,140,0.9)'; ctx.shadowBlur = 16;
          ctx.beginPath(); ctx.arc(tip[0], tip[1], 10 + 950 * ease.out(q), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
        // 光标本体：玻璃这一侧的实物——更大、带落在玻璃上的投影；被捂热后变成暖金、发光
        ctx.save();
        ctx.globalAlpha = 0.35; ctx.filter = 'blur(6px)'; drawCursorShape(ctx, x + 18, y + 22, 3.4, '#000');
        ctx.restore();
        ctx.save();
        if (a < 0.6) ctx.filter = `blur(${(2.4 * (1 - a / 0.6)).toFixed(1)}px)`;
        const col = UI.mix(PAL.bone, '#ffcf8a', warm);
        if (warm > 0) { const g = ctx.createRadialGradient(x + 20, y + 30, 0, x + 20, y + 30, 120); g.addColorStop(0, `rgba(255,200,130,${0.55 * warm})`); g.addColorStop(1, 'rgba(255,200,130,0)'); ctx.fillStyle = g; ctx.fillRect(x - 100, y - 90, 240, 240); }
        drawCursorShape(ctx, x, y, 3.4, col, warm);
        ctx.restore();
      }
      // 断拍：灯火之城的灯化作一盏盏灯笼，升上青空
      if (t > T.stabs2[0] - 0.05) {
        const R = rng(1134); ctx.save();
        for (let i = 0; i < 40; i++) {
          const t0 = T.stabs2[i % 2] + R() * 0.2, u = (t - t0) / (2.6 + R() * 1.5); if (u < 0 || u > 1) continue;
          const x = 160 + R() * 1600 + 40 * Math.sin(u * 6 + i), y = 1120 - u * (900 + R() * 400), s = 6 + R() * 10;
          const g = ctx.createRadialGradient(x, y, 0, x, y, s * 3); g.addColorStop(0, `rgba(255,196,120,${0.75 * (1 - u * 0.6)})`); g.addColorStop(1, 'rgba(255,170,90,0)');
          ctx.fillStyle = g; ctx.fillRect(x - s * 3, y - s * 3, s * 6, s * 6);
          ctx.fillStyle = `rgba(255,214,150,${1 - u * 0.5})`; UI.rr(ctx, x - s * 0.4, y - s * 0.55, s * 0.8, s * 1.1, s * 0.25); ctx.fill(); ctx.fillStyle = `rgba(150,40,40,${0.7 * (1 - u * 0.5)})`; ctx.fillRect(x - s * 0.42, y - s * 0.6, s * 0.84, s * 0.12);
        }
        ctx.restore();
      }
      const cut = (t - (useEnd ? T.stabs2[0] : 107.2)) / 0.25; if (cut >= 0 && cut < 1) { ctx.fillStyle = `rgba(255,250,240,${0.7 * (1 - cut)})`; ctx.fillRect(0, 0, 1920, 1080); }
    },
  };
  const push = useEnd ? 1 + 0.05 * tween(t, T.stabs2[0], T.tail) : 1 + 0.06 * tween(t, 107.2, T.touch, ease.inOut);
  capture(F, push + 0.02 * hit(t, T.touch, 4) + T.stabs2.reduce((s, b) => s + 0.03 * hit(t, b, 7), 0), 960 + (useEnd ? 0 : (tip[0] - 960) * 0.25 * tween(t, 107.2, T.touch)), 540 + (useEnd ? 0 : (tip[1] - 540) * 0.25 * tween(t, 107.2, T.touch)), 0, 0);
  F.breakout = { kind: 'none', crack: { x: 672, y: 648, k: 1, a: 0.1 } };
  F.glass = 0.6;
  F.lens.ca = 0.0018 + T.stabs2.reduce((s, b) => s + 0.008 * hit(t, b, 7), 0);
  F.lens.dist = 0; F.lens.zoomBlur = T.stabs2.reduce((s, b) => s + 0.03 * hit(t, b, 8), 0); F.lens.flash = 0;
  F.lens.lift = [0.01, 0.008, 0];
  F.bloom = { strength: 0.45 + 0.25 * hit(t, T.touch, 2), radius: 0.6, threshold: 0.8 };
  F.light = { color: '#cfeef7', intensity: 3 };
  F.mb = { samples: 3, shutter: 0.5 };
}
// 光标形状（与 UI.drawArrow 同一个几何），可换颜色
function drawCursorShape(ctx, x, y, s, fill, glow = 0) {
  const path = new Path2D('M0 0 L0 25 L6.2 19.4 L10.4 29 L14.6 27.2 L10.5 17.8 L18.6 17.8 Z');
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = fill; ctx.fill(path);
  if (fill !== '#000') { ctx.strokeStyle = glow > 0.5 ? '#6b3a1c' : '#1a201f'; ctx.lineWidth = 1.2; ctx.lineJoin = 'round'; ctx.stroke(path); ctx.fillStyle = PAL.red; ctx.fillRect(1.2, 2.5, 2.2, 2.2); }
  ctx.restore();
}

// ---------- 结尾镜头：二春 V7（云海之上的风崖，金色逆光，她转身、含泪微笑、闭眼）----------
function drawEnding(ctx, t, A, r = { x: 0, y: 0, w: 1920, h: 1080 }) {
  const img = A.clipImg('O', clipFrame('O', t, T.stabs2[0], 0, 1, false)) || A.clipImg('I', clipFrame('I', t, T.stabs2[1], 0.8, 1, false));
  cover(ctx, img, r);
}

// ======================================================================
// S12 · 1:57.19–1:59.56 · 收尾：镜头拉回——原来那是 Atelier 里的画布（开头画出她的那个软件）；
//      光标移到标题栏，按下 Ctrl+S：标题上“未保存”的圆点消失，“已保存”——她被存下来了；
//      同一刻时钟跳到 00:00，新的一天；光标停在画布边，不再点击
// ======================================================================
const SAVE = 118.15;
function sceneS12(t, F, A, capture) {
  const u = ease.inOut(tween(t, T.tail, T.tail + 0.75));
  const dr = docRect(WIN), z = lerp(1920 / dr.w, 1, u), cx = lerp(dr.x + dr.w / 2, 960, u), cy = lerp(dr.y + dr.h / 2, 540, u);
  const saved = t >= SAVE;
  const cur = (() => {
    const p0 = [1500, 980], p1 = [WIN.x + 300, WIN.y + 18], p2 = [dr.x + dr.w + 30, dr.y + dr.h * 0.62];
    const a = ease.inOut(tween(t, T.tail + 0.35, SAVE - 0.08)), b = ease.inOut(tween(t, SAVE + 0.35, SAVE + 1.0));
    const x = lerp(lerp(p0[0], p1[0], a), p2[0], b), y = lerp(lerp(p0[1], p1[1], a), p2[1], b);
    return { x, y, type: 'arrow', s: 1.3, t, press: hit(t, SAVE, 10) };
  })();
  F.screen = {
    t, ownCursor: true, cursorFn: () => null,
    draw(ctx) {
      ctx.save(); ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-cx, -cy);
      UI.wallpaper(ctx, { sky: 1 });
      UI.windowFrame(ctx, { ...WIN, title: `${OS.app} — ${OS.file}${saved ? '' : '  ●'}`, focus: true, icon: 'orb' }, (c, x, y, w, h) => {
        UI.atelier(c, x, y, w, h, { t, tool: 'move', timelineH: TL_H, panelW: PANEL_W, status: saved ? '已保存' : '', canvas: (c2, x2, y2, w2, h2) => { c2.fillStyle = '#1d2524'; c2.fillRect(x2, y2, w2, h2); drawEnding(c2, t, A, dr); } });
      });
      // 时间轴：整部片子的胶片条，播放头停在最后
      const fy = WIN.y + WIN.h - TL_H + 30, fx0 = WIN.x + 150, fx1 = WIN.x + WIN.w - PANEL_W - 30, nT = 26, tw = (fx1 - fx0) / nT;
      ctx.fillStyle = '#121615'; ctx.fillRect(fx0 - 4, fy - 4, fx1 - fx0 + 8, tw * 0.5625 + 8);
      for (let i = 0; i < nT; i++) { const im = A.clipImg('M', selfIdx((i + 0.5) / nT * 119.5)); if (im) ctx.drawImage(im, fx0 + i * tw + 1, fy, tw - 2, (tw - 2) * 0.5625); }
      ctx.fillStyle = PAL.red; ctx.fillRect(fx1 - 2, fy - 10, 2.5, tw * 0.5625 + 20);
      UI.taskbar(ctx, { t, focusApp: 'atelier', activeApps: ['atelier', 'caption'], clock: saved ? '00:00' : '23:59', clockHot: saved && t < SAVE + 1.2, date: saved ? '2026/11/21' : null });
      ctx.restore();
      // 存下之后：画布里出现的是 Atelier 自己——作品里有作品，一层套一层
      const rk = tween(t, SAVE + 0.2, SAVE + 0.6);
      if (rk > 0 && u >= 1) droste(ctx, dr, 5, { alpha: rk, frame: false });
      // 保存：键击提示 + 角标“已保存”
      UI.keycast(ctx, t, [{ t0: SAVE, label: ['Ctrl', 'S'], note: '保存' }]);
      const ta = tween(t, SAVE + 0.05, SAVE + 0.25) * (1 - tween(t, 119.0, 119.3));
      if (ta > 0) {
        ctx.save(); ctx.globalAlpha = ta; ctx.font = `500 15px ${FONT.ui}`;
        const msg = `已保存 · ${OS.file}`, w = ctx.measureText(msg).width + 44;
        ctx.fillStyle = 'rgba(17,21,20,0.94)'; UI.rr(ctx, 960 - w / 2, 92, w, 40, 20); ctx.fill();
        ctx.strokeStyle = 'rgba(255,213,154,0.7)'; ctx.lineWidth = 1; UI.rr(ctx, 960 - w / 2 + 0.5, 92.5, w - 1, 39, 20); ctx.stroke();
        UI.orb(ctx, 960 - w / 2 + 20, 112, 7, 0.2, { stroke: false });
        ctx.fillStyle = PAL.text; ctx.textBaseline = 'middle'; ctx.fillText(msg, 960 - w / 2 + 34, 112.5);
        ctx.restore();
      }
      if (u >= 1) UI.cursor(ctx, cur);
      const out = tween(t, 119.05, T.end); if (out > 0) { ctx.fillStyle = `rgba(0,0,0,${out})`; ctx.fillRect(0, 0, 1920, 1080); }
    },
  };
  const dive = ease.in(tween(t, SAVE + 0.4, T.end));                                  // 镜头慢慢推进画布里的那一层又一层
  capture(F, 1 + 1.6 * dive, lerp(960, dr.x + dr.w / 2, dive), lerp(540, dr.y + dr.h / 2, dive), 0, 0);
  const fadeOut = tween(t, 119.05, T.end);                                            // 淡出时玻璃上的裂纹与反光一起暗下去
  F.breakout = { kind: 'none', crack: { x: 672, y: 648, k: 1, a: 0.07 * (1 - fadeOut) } };
  F.glass = 0.7 * (1 - fadeOut);
  F.lens.expo = lerp(1.08, 0.2, fadeOut);
  F.lens.ca = 0.0016; F.lens.dist = 0; F.lens.zoomBlur = 0; F.lens.flash = 0;
  F.lens.lift = [0.008, 0.006, 0];
  F.bloom = { strength: 0.35, radius: 0.6, threshold: 0.85 };
  F.light = { color: '#cfeef7', intensity: 2.5 };
  F.mb = { samples: 2, shutter: 0.5 };
}

// ======================================================================
export function clipsLate(t) {
  if (t < LATE.from) return [];
  const out = [];
  const add = (k, f) => out.push([k, f]);
  if (t < T.stab[1]) add('Y', clipFrame('Y', t, T.stab[0], 0.47, 1, false));
  else if (t < T.stab[2]) { GRID6.forEach((g, n) => add(g.m.k, clipFrame(g.m.k, t, T.stab[1], 0.6 + n * 0.3))); for (const w of WALL6) add(w.m.k, w.self !== null ? selfIdx(w.self + (t - T.stab[1])) : clipFrame(w.m.k, t, 0, w.off)); }
  else if (t < T.stab[3]) add('W', clipFrame('W', t, T.stab[2], 1.0, 1, false));
  else if (t < 68.4) add('R', clipFrame('R', t, T.stab[3], 2.2, 1, false));
  else if (t < T.s7) { for (let i = 0; i < 6; i++) add(MEM[i].k, clipFrame(MEM[i].k, t, 0, i * 0.3)); }
  else if (t < T.sleep) { add('P', clipFrame('P', t, T.s7, 0, 1, false)); S7WIN.forEach((w, i) => add(w.m.k, clipFrame(w.m.k, t, 0, 1 + i, 0.35))); }
  else if (t < T.wake) { }
  else if (t < T.dim) add('G', clipFrame('G', t, T.wake, 0, 0.8));
  else if (t < T.drop) { }
  else if (t < 107.2) { add('T', 1); add('M', selfIdx(T.drop - 3.0)); }
  else if (t < T.stabs2[0]) add('T', hClip(t));
  else { add('O', clipFrame('O', t, T.stabs2[0], 0, 1, false)); add('I', clipFrame('I', t, T.stabs2[1], 0.8, 1, false)); if (t >= T.tail) for (let i = 0; i < 26; i++) add('M', selfIdx((i + 0.5) / 26 * 119.5)); }
  return [...new Map(out.map((x) => [x.join(':'), x])).values()];
}

export function sceneLate(t, F, A, H) {
  const { capture } = H;
  if (t < T.s7) sceneS6(t, F, A, capture);
  else if (t < T.sleep) sceneS7(t, F, A, capture);
  else if (t < T.wake) sceneS8(t, F, A, capture);
  else if (t < T.dim) sceneS9(t, F, A, capture);
  else if (t < T.drop) sceneS10(t, F, A, capture);
  else if (t < T.tail) sceneS11(t, F, A, capture);
  else sceneS12(t, F, A, capture);
  F.hud = false;
  F.hudDraw = (h) => lyricsHUD(h, t);
  if (!F.optics || F.optics.amt === undefined) F.optics = { amt: 0.12, row: 0.42, vig: 0.1 };
}

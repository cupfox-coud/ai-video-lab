// 开头 S1–S2（原曲 0:00–0:20.90）v4：创作本身就是内容——每个节拍上都有一件事在发生，机位随动作切换
// 准备 0.42–2.0   微距：0.42 点选画笔工具 → 拖滑块把笔刷调到 3px → 点选骨白色
// 起笔 2.02–5.9   一笔一笔画出她的线稿（由 H3 镜头 C 第一帧反推，见 tools/draw_prep.py）；
//                 机位：跟笔微距 → 近景 → 高机位中景 → 特写 → 退到全景
// 上色 6.04–8.45  工具栏特写切到油漆桶；之后每一拍点一下，每一下换一个机位
// 光影 8.6–10.5   选项栏特写把笔刷拉到 180px；软画笔刷出光影；最后镜头摇到正面，露出整个操作界面
// 播放 10.59      光标点下播放：画稿就是镜头 C 的第一帧，她直接动起来——冻僵、呵气、雪落下
// 片名 12.41      低频撤出的安静处，「せんのわたし」淡淡出现
// S2   15.62「ぬくもり」光标触到手心：暖光束铺满全屏，雪化作上升的余烬
//      Ctrl+J 连按，她化作光；「千」写在她身上；19.82「散りゆく」副本一半朝镜头冲出画外，一半落成满墙小窗
import { PAL, FONT } from './config.js';
import { clamp, lerp, ease, hit, keys, noise1, rng, tween } from './util.js';
import * as UI from './ui.js';

export const OPEN = { from: 0, to: 20.9 };
const T = {
  setup: { brush: 0.42, grab: 0.86, release: 1.28, swatch: 1.49, fillTool: 6.04, softTool: 8.6 },
  draw: [2.02, 5.87], fill: [6.36, 6.72, 7.15, 7.58, 8.01, 8.45], shade: [8.89, 9.32, 9.74, 10.16, 10.5],
  play: 10.59, verse: 12.41,
  touch: 15.62, yami: 17.6, dup: 18.3, glow: 18.74, sen: 19.28, scatter: 19.82,
};
const BEAT = 60 / 140;
export const OPEN_T = T;

// ---------- 素材（init 时加载一次） ----------
export async function prepOpen(load) {
  const [li, ti, lb] = await Promise.all(['line', 'time', 'labels'].map((n) => load(`assets/draw/${n}.png`)));
  const pen = await (await fetch('assets/draw/pen.json')).json();
  const fill = await (await fetch('assets/draw/fill.json')).json();
  const px = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); return g.getImageData(0, 0, img.width, img.height).data; };
  const L = px(li), Tm = px(ti), Lb = px(lb);
  const W = li.width, H = li.height;
  // 笔画时刻整体映射到 T.draw：第一笔落在 2.02，最后一笔在 5.87 收住（保留原本“前慢后快”的节奏）
  const s0 = pen.strokes[0][0], s1 = pen.strokes[pen.strokes.length - 1][1];
  const mt = (x) => T.draw[0] + (x - s0) * (T.draw[1] - T.draw[0]) / (s1 - s0);
  const idx = [], a = [], tt = [];
  for (let i = 0; i < W * H; i++) if (L[i * 4] > 4) { idx.push(i); a.push(L[i * 4]); tt.push(mt((Tm[i * 4] * 256 + Tm[i * 4 + 1]) / 1000)); }
  const strokes = pen.strokes.map(([t0, t1, pts]) => [mt(t0), mt(t1), pts.map(([x, y, t]) => [x, y, mt(t)])]);
  const w2 = fill.w, h2 = fill.h;
  const reg = new Int8Array(w2 * h2).fill(-1);
  const order = new Map(fill.regions.map((r, k) => [r.label, k]));
  for (let i = 0; i < w2 * h2; i++) { const l = Math.round(Lb[i * 4] / 30); reg[i] = order.has(l) ? order.get(l) : -1; }
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const lineCv = mk(W, H), fillCv = mk(w2, h2), maskCv = mk(w2, h2), shadeCv = mk(W, H);
  // 草稿层：落笔前先浮现的淡蓝起稿线——同一份线稿，染成淡蓝、糊一点、错开两层，像铅笔打的底
  const roughCv = mk(Math.round(W / 2), Math.round(H / 2));
  {
    const tmp = mk(W, H), tg = tmp.getContext('2d'), id = tg.createImageData(W, H);
    for (let i = 0; i < W * H; i++) { id.data[i * 4] = 120; id.data[i * 4 + 1] = 172; id.data[i * 4 + 2] = 222; id.data[i * 4 + 3] = L[i * 4]; }
    tg.putImageData(id, 0, 0);
    const rg = roughCv.getContext('2d');
    rg.filter = 'blur(2.5px)'; rg.globalAlpha = 0.7; rg.drawImage(tmp, 5, 3, roughCv.width, roughCv.height);
    rg.filter = 'blur(1.2px)'; rg.globalAlpha = 0.55; rg.drawImage(tmp, -4, -2, roughCv.width, roughCv.height);
  }
  return {
    W, H, w2, h2, idx: Int32Array.from(idx), a: Uint8Array.from(a), tt: Float32Array.from(tt), strokes, reg, regions: fill.regions,
    roughCv, lineFull: (() => { const c = mk(W, H), g = c.getContext('2d'), id = g.createImageData(W, H); for (let i = 0; i < W * H; i++) { id.data[i * 4] = 238; id.data[i * 4 + 1] = 228; id.data[i * 4 + 2] = 217; id.data[i * 4 + 3] = L[i * 4]; } g.putImageData(id, 0, 0); return c; })(),
    lineCv, lineImg: lineCv.getContext('2d').createImageData(W, H), fillCv, fillImg: fillCv.getContext('2d').createImageData(w2, h2), maskCv, shadeCv,
  };
}

// ---------- H3 片段帧 ----------
// C：72fps 光流补帧；点下播放后开始走：前段慢放（冷），触碰后正常速度（暖光、张开双手）
const cTime = (t) => keys(t, [[T.play, 0.0, ease.linear], [T.touch - 0.07, 1.7, ease.linear], [T.touch, 1.78, ease.linear], [T.yami, 2.9, ease.linear], [19.3, 5.1]]);
const cFrame = (t) => (t < T.play ? 1 : clamp(Math.round(cTime(t) * 72), 0, 366) + 1);
const THUMB_F = 332;                 // 小窗缩略图：她张开双手、表情最清楚的一帧（c≈4.6s）
export function clipsOpen(t) {
  if (t < T.shade[0] - 0.1 || t >= OPEN.to + 0.1) return [];
  return t >= T.scatter - 0.1 ? [['C', cFrame(t)], ['C', THUMB_F]] : [['C', cFrame(t)]];
}
const HAND_C = [0.49, 0.69];         // C 画面里双手合拢处（暖光亮起的位置）；按白手套像素质心实测
const FULL = { x: 0, y: 0, w: 1920, h: 1080 };
const coverRect = (r) => { const s = Math.max(r.w / 1664, r.h / 928), w = 1664 * s, h = 928 * s; return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h }; };
const COV = coverRect(FULL);
const toScr = ([x, y]) => [COV.x + x * COV.w, COV.y + y * COV.h];

// 笔尖位置（图像 0–1 坐标）：落笔时沿笔画走，抬笔时直线移到下一笔起点
function penAt(D, t) {
  const S = D.strokes;
  if (t <= S[0][0]) return { p: S[0][2][0].slice(0, 2), down: false, i: -1 };
  let lo = 0, hi = S.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S[m][0] <= t) lo = m; else hi = m - 1; }
  const [, t1, pts] = S[lo];
  if (t <= t1) {
    let j = 0; while (j < pts.length - 1 && pts[j + 1][2] <= t) j++;
    const a = pts[j], b = pts[Math.min(j + 1, pts.length - 1)];
    const u = b[2] > a[2] ? clamp((t - a[2]) / (b[2] - a[2])) : 0;
    return { p: [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], down: true, i: lo };
  }
  const nx = S[lo + 1];
  if (!nx) return { p: pts[pts.length - 1].slice(0, 2), down: false, i: lo };
  const e = pts[pts.length - 1], s = nx[2][0], u = ease.inOut(clamp((t - t1) / (nx[0] - t1)));
  return { p: [lerp(e[0], s[0], u), lerp(e[1], s[1], u)], down: false, i: lo };
}

// 光影：四笔软画笔（图像 0–1 坐标的三次贝塞尔），每笔一拍
const SHADE = [
  [[0.32, 0.12], [0.45, 0.0], [0.62, 0.06], [0.72, 0.24]],
  [[0.34, 0.34], [0.44, 0.46], [0.56, 0.46], [0.66, 0.32]],
  [[0.28, 0.64], [0.42, 0.76], [0.56, 0.78], [0.7, 0.6]],
  [[0.18, 0.98], [0.4, 0.82], [0.62, 0.92], [0.8, 0.4]],
];
const bez = (P, u) => { const v = 1 - u; return [0, 1].map((k) => v * v * v * P[0][k] + 3 * v * v * u * P[1][k] + 3 * v * u * u * P[2][k] + u * u * u * P[3][k]); };
const PLAY_BTN = [960, 1020];

// ---------- 浮动界面：工具条 / 色板 / 选项栏 / 图层面板（屏幕坐标） ----------
const TOOLS = ['move', 'select', 'lasso', 'brush', 'eraser', 'fill', 'text', 'hand', 'zoom'];
const TB = { x: 34, y: 180, w: 52 }, SWB = { x: 34, y: 640 }, OPT = { x: 110, y: 34, w: 820, h: 44 }, LYR = { x: 1680, y: 130, w: 222 };
const toolPos = (name) => [TB.x + 26, TB.y + 12 + TOOLS.indexOf(name) * 46 + 11];
const swatchPos = (i) => [SWB.x + 26, SWB.y + 16 + i * 40 + 14];
const SL = { x0: 300, x1: 500, y: 56 };                               // 笔刷尺寸滑块（对数刻度 1–200 px）
const sizeX = (v) => SL.x0 + Math.log(v) / Math.log(200) * (SL.x1 - SL.x0);
const brushSize = (t) => t < T.setup.grab ? 12 : t < T.setup.release ? Math.exp(lerp(Math.log(12), Math.log(3), ease.inOut((t - T.setup.grab) / (T.setup.release - T.setup.grab))))
  : t < T.setup.softTool ? 3 : Math.exp(lerp(Math.log(3), Math.log(180), ease.inOut(clamp((t - T.setup.softTool) / 0.22))));
const toolAt = (t) => (t < T.setup.brush ? 'move' : t < T.setup.fillTool ? 'brush' : t < T.setup.softTool ? 'fill' : 'soft');

// Ctrl+J 连按：间隔逐渐缩短，越按越快（副本数随之暴涨）
const DUPS = (() => { const a = []; let x = T.dup, d = 0.34; while (x < 20.45) { a.push(x); x += d; d = Math.max(0.045, d * 0.8); } return a; })();
const dupCount = (t) => (t < T.dup ? 0 : Math.min(998, Math.floor(Math.exp((t - T.dup) * 3.35))));

// ---------- 副本小窗 ----------
const TINTS = ['#cfe3ea', '#3d7fa0', '#d9a05b', '#4f7a4a', '#7a6a66', '#33406a', '#f0b48a', '#e8b0c0'];
const WALL = (() => {           // 落成满墙：S3 的千窗墙从这里接着往下走
  const R = rng(2090), out = [];
  const cols = 15, rows = 9;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (R() < 0.12) continue;
    const w = 104 + R() * 70;
    out.push({
      x: 18 + (i + 0.5) * (1884 / cols) + (R() - 0.5) * 60 - w / 2, y: 14 + (j + 0.5) * (1004 / rows) + (R() - 0.5) * 40 - w * 0.31,
      w, h: w * 0.62, wave: Math.floor(R() * 3), jit: R() * 0.12, rot: (R() - 0.5) * 1.2, rot1: (R() - 0.5) * 0.08,
      tint: TINTS[Math.floor(R() * TINTS.length)], id: 1 + Math.floor(R() * 998), z: R(),
    });
  }
  return out.sort((a, b) => a.wave - b.wave || a.z - b.z);
})();
const BURST = (() => {          // 朝镜头冲出画外：带纵深的放射
  const R = rng(777);
  return Array.from({ length: 84 }, (_, i) => ({
    a: (i / 84) * Math.PI * 2 + (R() - 0.5) * 0.2, d0: 90 + R() * 240, wave: i % 3, jit: R() * 0.1, dur: 0.75 + R() * 0.5,
    w: 120 + R() * 60, rot: (R() - 0.5) * 0.9, tint: TINTS[Math.floor(R() * TINTS.length)], id: 1 + Math.floor(R() * 998),
  })).sort((a, b) => a.d0 - b.d0);
})();
const launch = (w) => T.scatter + w.wave * BEAT + w.jit;

// ---------- 雪：她活过来时落下；触碰后变成上升的暖色余烬 ----------
const SNOW = Array.from({ length: 190 }, (_, i) => { const R = rng(500 + i); return { x: R(), y: R(), z: R(), v: 0.035 + R() * 0.07, ph: R() * 6.28 }; });

export function sceneOpen(t, F, A, H) {
  const { capture } = H;
  const D = A.draw;
  const hand = toScr(HAND_C);
  const warm = tween(t, T.touch, T.touch + 1.6, ease.out);
  const n = dupCount(t);
  const fillIdx = T.fill.filter((x) => t >= x).length - 1;
  const shadeIdx = T.shade.filter((x) => t >= x).length - 1;

  // ---------- 光标 ----------
  const REST = [hand[0] - 0.17 * COV.w, hand[1] + 0.1 * COV.h];
  const bz = (p0, p1, p2, p3, u) => { const v = 1 - u; return p0.map((_, k) => v * v * v * p0[k] + 3 * v * v * u * p1[k] + 3 * v * u * u * p2[k] + u * u * u * p3[k]); };
  let cur;
  const pen = penAt(D, t);
  const BR = toolPos('brush'), FI = toolPos('fill'), SW = swatchPos(0), first = toScr(D.strokes[0][2][0]);
  const go = (p, q, t0, t1) => { const u = ease.inOut(clamp((t - t0) / (t1 - t0))); return [lerp(p[0], q[0], u), lerp(p[1], q[1], u)]; };
  if (t < T.setup.grab) {                                             // 移向画笔图标，0.42 点下；再移到尺寸滑块
    const p = t < 0.46 ? go([BR[0] + 320, BR[1] + 170], BR, 0.05, 0.4) : go(BR, [sizeX(12), SL.y], 0.48, 0.83);
    cur = { kind: 'arrow', x: p[0], y: p[1] };
  } else if (t < T.setup.release + 0.04) {                            // 按住滑块往左拖：12px → 3px
    cur = { kind: 'arrow', x: sizeX(brushSize(t)), y: SL.y, drag: true };
  } else if (t < T.setup.swatch + 0.05) {
    const p = go([sizeX(3), SL.y], SW, 1.3, 1.46); cur = { kind: 'arrow', x: p[0], y: p[1] };
  } else if (t < T.draw[0]) {                                         // 移到画布上，变成笔刷圆圈，悬停在第一笔的位置
    const p = go(SW, first, 1.55, 1.98); cur = { kind: t > 1.72 ? 'brush' : 'arrow', x: p[0], y: p[1], r: 5, down: false };
  } else if (t < T.draw[1] + 0.05) {
    const [x, y] = toScr(pen.p); cur = { kind: 'brush', x, y, r: 5, down: pen.down };
  } else if (t < T.setup.fillTool + 0.06) {
    const p = go(toScr(penAt(D, T.draw[1]).p), FI, T.draw[1] + 0.03, T.setup.fillTool - 0.02); cur = { kind: 'arrow', x: p[0], y: p[1] };
  } else if (t < T.setup.softTool - 0.06) {
    // 油漆桶：移到下一个点击位置，正拍点下
    const k = T.fill.findIndex((x) => t < x), kk = k < 0 ? 5 : k;
    const tgt = toScr(D.regions[kk].click), prev = kk === 0 ? FI : toScr(D.regions[kk - 1].click);
    const t0 = kk === 0 ? T.setup.fillTool + 0.06 : T.fill[kk] - 0.3;
    const u = k < 0 ? 1 : ease.inOut(clamp((t - t0) / (T.fill[kk] - 0.04 - t0)));
    cur = { kind: 'bucket', x: lerp(prev[0], tgt[0], u), y: lerp(prev[1], tgt[1], u) };
  } else if (t < T.shade[0]) {                                        // 回到滑块，把笔刷拉到 180px，再移到第一笔光影的起点
    const last = toScr(D.regions[5].click);
    const p = t < T.setup.softTool ? go(last, [sizeX(3), SL.y], T.setup.softTool - 0.06, T.setup.softTool - 0.01)
      : t < T.setup.softTool + 0.24 ? [sizeX(brushSize(t)), SL.y] : go([sizeX(180), SL.y], toScr(SHADE[0][0]), T.setup.softTool + 0.24, T.shade[0] - 0.02);
    cur = { kind: t < T.setup.softTool + 0.24 ? 'arrow' : 'soft', x: p[0], y: p[1], r: 0.11 * COV.w, drag: t >= T.setup.softTool && t < T.setup.softTool + 0.24 };
  } else if (t < T.shade[4] + 0.02) {
    const i = Math.max(0, Math.min(3, shadeIdx)), u = clamp((t - T.shade[i]) / (T.shade[i + 1] - T.shade[i] - 0.06));
    const [x, y] = toScr(bez(SHADE[i], ease.inOut(u)));
    cur = { kind: 'soft', x, y, r: 0.11 * COV.w };
  } else if (t < T.play + 0.25) {
    const p = go(toScr(SHADE[3][3]), PLAY_BTN, T.shade[4], T.play - 0.02); cur = { kind: 'arrow', x: p[0], y: p[1] };
  } else if (t < T.verse + 0.3) {
    const u = ease.inOut(clamp((t - T.play - 0.25) / 1.4));
    const k = Math.sin(clamp((t - 11.6) / 1.0) * Math.PI);           // 停在手边：往前探一点又缩回（不敢碰）
    cur = { kind: 'arrow', x: lerp(PLAY_BTN[0], REST[0], u) + 0.04 * COV.w * k, y: lerp(PLAY_BTN[1], REST[1], u) - 0.025 * COV.h * k };
  } else if (t < T.touch) {
    const u = keys(t, [[T.verse + 0.3, 0], [13.9, 0.42], [14.45, 0.38], [T.touch, 1]], ease.inOut);
    const [x, y] = bz(REST, [REST[0] + 70, REST[1] - 10], [hand[0] - 40, hand[1] + 30], hand, u);
    cur = { kind: 'arrow', x, y };
  } else if (t < T.yami + 0.2) {
    cur = { kind: 'arrow', x: hand[0], y: hand[1], glow: clamp((t - T.touch) / 0.4) };
  } else {
    const u = ease.inOut(clamp((t - T.yami - 0.2) / 1.2));
    cur = { kind: 'arrow', x: hand[0] - 70 * u, y: hand[1] - 50 * u, glow: 1 - u };
  }
  for (const [k, w0] of [[0, 1], [1, 0.7], [2, 0.5]]) {               // 副本迸散时把光标撞开
    const p = ease.spring(clamp((t - T.scatter - k * BEAT) / 0.7), 2.4, 5.5);
    cur.x += 110 * w0 * p; cur.y += 70 * w0 * p;
  }
  if (cur.kind === 'arrow') { const still = t > T.touch && t < T.yami; cur.x += noise1(t * 1.3, 3) * (still ? 0.4 : 1.2); cur.y += noise1(t * 1.1, 8) * (still ? 0.4 : 1.2); }
  const press = Math.max(hit(t, T.touch, 7), hit(t, T.play, 12), ...[T.setup.brush, T.setup.swatch, T.setup.fillTool, ...T.fill].map((x) => hit(t, x, 14)), cur.drag ? 0.7 : 0);
  const ripples = [
    { t0: T.setup.brush, x: BR[0], y: BR[1] }, { t0: T.setup.swatch, x: SW[0], y: SW[1] }, { t0: T.setup.fillTool, x: FI[0], y: FI[1] },
    { t0: T.touch, x: hand[0], y: hand[1], color: PAL.warm }, { t0: T.play, x: PLAY_BTN[0], y: PLAY_BTN[1] },
    ...T.fill.map((x, i) => { const [px, py] = toScr(D.regions[i].click); return { t0: x, x: px, y: py }; }),
  ];

  // ---------- 屏幕 ----------
  const studioK = 1 - tween(t, T.play, T.play + 0.6, ease.out);      // 画布的“软件”外壳（标尺、工具信息、播放条）
  const keysCast = [
    { t0: T.setup.brush, label: ['B'], note: '画笔' },
    { t0: T.setup.fillTool, label: ['G'], note: '油漆桶' },
    { t0: T.setup.softTool, label: ['B'], note: '柔边画笔 · 光影' },
    { t0: T.play - 0.05, label: ['Space'], note: '播放' },
    ...DUPS.map((x, i) => ({ t0: x, label: ['Ctrl', 'J'], note: i ? `× ${dupCount(x + 0.01)}` : '复制图层' })),
  ];
  const drawn = pen.i + 1;
  F.screen = {
    t, ownCursor: true, cursorFn: () => null,
    draw(ctx) {
      canvasContent(ctx, t, A, D, warm, n);
      if (studioK > 0) studioShell(ctx, t, studioK, D, { tool: toolAt(t) === 'brush' ? `画笔 · ${Math.round(brushSize(t))} px · 骨白` : toolAt(t) === 'fill' ? '油漆桶 · 容差 32' : toolAt(t) === 'soft' ? '柔边画笔 · 正片叠底' : '移动',
        count: t < T.fill[0] ? `笔画  ${String(Math.max(0, drawn)).padStart(3, '0')} / ${D.strokes.length}` : t < T.shade[0] ? `填色  ${Math.max(0, fillIdx + 1)} / ${D.regions.length}` : `光影  ${Math.max(0, Math.min(4, shadeIdx + 1))} / 4`, play: t >= T.play });
      if (studioK > 0) extras(ctx, t, A, D, studioK);
      if (t >= T.scatter - 0.05) scatterWins(ctx, t, hand);
      UI.caption(ctx, { t, captionAlpha: this.captionAlpha });
      drawTitle(ctx, t);
      UI.keycast(ctx, t, keysCast);
      drawCursor(ctx, t, cur, press, ripples);
    },
  };

  // ---------- 镜头：只跟着动作走 ----------
  let [over, fx, fy, yaw, pitch] = shotCam(t, D, cur, hand);
  over += 0.03 * hit(t, T.touch, 5);
  const shake = 3 * (hit(t, T.scatter, 6) + 0.7 * hit(t, T.scatter + BEAT, 6) + 0.5 * hit(t, T.scatter + 2 * BEAT, 6)) + 2 * hit(t, T.touch, 4);
  fx += Math.sin(t * 83) * shake; fy += Math.cos(t * 71) * shake * 0.7;
  const hx = 960 / over, hy = 540 / over;
  fx = clamp(fx, hx, 1920 - hx); fy = clamp(fy, hy, 1080 - hy);
  capture(F, over, fx, fy, yaw, pitch);

  const macro = clamp((over - 1.25) / 0.8);
  F.screen.captionAlpha = t < T.verse ? 0 : 1 - clamp((over - 1.12) / 0.1);
  F.hud = over > 1.2 && t > 13.5;
  F.optics = { amt: lerp(0.16, 0.34, macro), row: lerp(0.42, 0.56, macro), vig: 0.1 };
  F.glass = 0.8;
  F.lens.expo = 1.2 + 0.06 * warm; F.lens.vig = lerp(0.26, 0.45, macro);
  F.lens.ca = 0.0015 + 0.003 * macro + 0.004 * hit(t, T.touch, 3) + 0.005 * hit(t, T.scatter, 5);
  F.lens.flash = 0.18 * hit(t, T.touch, 6) + 0.12 * hit(t, T.sen, 10);
  F.lens.dist = (t >= T.touch ? 0.22 * Math.exp(-(t - T.touch) * 6) * Math.cos((t - T.touch) * 28) : 0) + 0.18 * hit(t, T.scatter, 7) * Math.cos((t - T.scatter) * 30);
  F.lens.zoomBlur = 0.05 * hit(t, T.touch, 8) + 0.06 * hit(t, T.scatter, 6);
  F.lens.center = [0.5, 0.55];
  F.lens.lift = [lerp(0, 0.012, warm), lerp(0.004, 0.006, warm), lerp(0.012, 0, warm)];
  F.bloom = { strength: lerp(0.32, 0.42, warm) + 0.3 * hit(t, T.touch, 2.5), radius: 0.6, threshold: lerp(0.84, 0.8, warm) };
  F.light = { color: t < T.touch ? '#cfd8d4' : '#e8d8c4', intensity: 1.6 };
  const moving = (t >= 1.97 && t < 2.67) || (t >= 5.15 && t < 5.99) || (t >= 9.74 && t < T.play);   // 跟笔、拉远、摇镜
  const fast = Math.max(moving ? 1 : 0, t >= T.scatter - 0.05 ? 1 : 0, t > T.yami && t < 18.6 ? 1 : 0, hit(t, T.touch, 3));
  F.mb = fast > 0.1 ? { samples: moving ? 4 : 6, shutter: 0.5 } : { samples: 1, shutter: 0 };
}

// ---------- 分镜：0–10.59 按动作切机位（硬切落在拍子上），之后是连续镜头 ----------
// 每个机位 [开始, 函数(u: 本镜头内进度) → [放大倍数, 中心 x, 中心 y, 侧转, 俯仰]]
function shotCam(t, D, cur, hand) {
  const pAvg = (a, b) => { let x = 0, y = 0; for (let k = 0; k < 8; k++) { const q = toScr(penAt(D, lerp(a, b, k / 7)).p); x += q[0] / 8; y += q[1] / 8; } return [x, y]; };
  const face = toScr([0.48, 0.34]), BR = toolPos('brush'), FI = toolPos('fill'), SW = swatchPos(0), slm = (SL.x0 + SL.x1) / 2;
  const J = [[2.4, -0.25, 0.06], [1.7, 0.22, -0.08], [2.8, 0.3, 0.1], [1.4, -0.05, 0], [2.3, -0.3, -0.06], [2.6, 0.25, 0.08]];
  const S = [
    [0, (u) => [lerp(4.6, 4.9, u), BR[0] + 40, BR[1], 0.38, 0.08]],                       // 特写：点选画笔
    [0.86, (u) => [lerp(3.8, 4.0, u), slm, SL.y + 4, -0.3, -0.12]],                       // 特写：拖尺寸滑块
    [1.45, (u) => [lerp(4.4, 4.6, u), SW[0] + 30, SW[1], 0.3, 0.15]],                     // 特写：点选骨白
    [1.97, () => { let x = 0, y = 0; for (let k = 0; k < 6; k++) { const q = toScr(penAt(D, Math.max(T.draw[0], t - 0.03 * k)).p); x += q[0] / 6; y += q[1] / 6; }
      return [lerp(3.6, 3.3, clamp((t - 1.97) / 0.7)), x, y, -0.32, 0.12]; }],               // 跟笔斜掠微距：第一笔
    [2.67, (u) => [lerp(2.5, 2.65, u), ...pAvg(2.75, 3.35), 0.25, -0.05]],                 // 近景（反向机位）
    [3.44, (u) => { const p = pAvg(3.5, 4.25); return [lerp(1.7, 1.8, u), (p[0] + face[0]) / 2, (p[1] + face[1]) / 2, -0.1, 0.22]; }],   // 高机位中景
    [4.3, (u) => [lerp(2.8, 3.0, u), ...pAvg(4.35, 5.1), -0.22, 0.05]],                    // 特写
    [5.15, (u) => { const e = ease.inOut(u); return [lerp(1.7, 1.03, e), lerp(face[0], 960, e), lerp(face[1] + 80, 540, e), lerp(0.12, 0, e), 0]; }],   // 退到全景：线稿完成
    [5.99, (u) => [lerp(4.6, 4.8, u), FI[0] + 40, FI[1], 0.38, 0.08]],                    // 特写：切到油漆桶
    ...T.fill.map((x, k) => [x - 0.12, (u) => { const c = toScr(D.regions[k].click); return [J[k][0] * (1 + 0.04 * u), c[0], c[1], J[k][1], J[k][2]]; }]),   // 每一桶一个机位
    [8.56, (u) => [lerp(3.8, 4.0, u), slm, SL.y + 4, 0.3, -0.1]],                         // 特写：笔刷拉到 180px
    [T.shade[0], () => [2.0, lerp(cur.x, 960, 0.3), lerp(cur.y, 540, 0.3), 0.15, -0.05]],   // 跟着软画笔
    [9.74, (u) => { const e = ease.inOut(u); return [lerp(1.5, 1.0, e), lerp(1120, 960, e), lerp(500, 540, e), lerp(0.22, 0, e), lerp(0.1, 0, e)]; }],   // 摇到正面：整个操作界面
  ];
  if (t < T.play) {
    let i = S.length - 1; while (S[i][0] > t) i--;
    const end = i + 1 < S.length ? S[i + 1][0] : T.play;
    return S[i][1](clamp((t - S[i][0]) / (end - S[i][0])));
  }
  return keys(t, [
    [T.play, [1.0, 960, 540, 0, 0]], [T.play + 0.6, [1.02, 955, 548, 0, 0]],
    [T.verse, [1.22, hand[0], hand[1] - 230, -0.06, 0.03]],
    [T.touch, [1.5, hand[0] - 10, hand[1] - 150, -0.1, 0.03]],
    [T.touch + 0.25, [1.5, hand[0] - 10, hand[1] - 152, -0.1, 0.03]],
    [T.yami, [1.12, 960, hand[1] - 250, -0.03, 0.01]],
    [18.6, [1.0, 960, 540, 0, 0]], [OPEN.to, [1.0, 960, 540, 0, 0]],
  ]);
}

// ---------- 画布：线稿 → 平涂 → 光影 → 她（镜头 C）→ 暖光 → 化作光、写下「千」 ----------
const cache = { thumb: null };
function canvasContent(g, t, A, D, warm, n) {
  const r = FULL, cov = COV;
  g.fillStyle = '#0b100f'; g.fillRect(0, 0, 1920, 1080);
  const gone = tween(t, T.scatter, T.scatter + 2 * BEAT + 0.2, ease.in);
  const live = t >= T.play;
  // 平涂：每个分区从点击处以圆形漫开
  if (t >= T.fill[0] && t < T.play + 0.2) {
    const data = D.fillImg.data; data.fill(0);
    const rad = T.fill.map((x) => (t < x ? -1 : (t - x) * 1500));
    const cx = D.regions.map((q) => q.click[0] * D.w2), cy = D.regions.map((q) => q.click[1] * D.h2);
    const col = D.regions.map((q) => q.color.map((c) => Math.min(255, c * 1.25 + 8)));
    for (let y = 0, i = 0; y < D.h2; y++) for (let x = 0; x < D.w2; x++, i++) {
      const k = D.reg[i]; if (k < 0 || rad[k] < 0) continue;
      const d = Math.hypot(x - cx[k], y - cy[k]); if (d > rad[k]) continue;
      const edge = d > rad[k] - 14 ? 1.25 : 1, o = i * 4, c = col[k];
      data[o] = c[0] * edge; data[o + 1] = c[1] * edge; data[o + 2] = c[2] * edge; data[o + 3] = 255;
    }
    D.fillCv.getContext('2d').putImageData(D.fillImg, 0, 0);
    g.drawImage(D.fillCv, cov.x, cov.y, cov.w, cov.h);
  }
  // 光影：软画笔刷过的地方露出完整的画（C 第一帧）
  const c1 = A.clipImg('C', 1);
  if (t >= T.shade[0] && !live && c1) {
    const m = D.maskCv.getContext('2d');
    m.clearRect(0, 0, D.w2, D.h2);
    m.lineCap = 'round'; m.lineJoin = 'round'; m.strokeStyle = '#fff'; m.lineWidth = 0.22 * D.w2; m.filter = 'blur(14px)';
    SHADE.forEach((P, i) => {
      const u = clamp((t - T.shade[i]) / (T.shade[i + 1] - T.shade[i] - 0.06)); if (u <= 0) return;
      m.beginPath(); for (let s = 0; s <= 24; s++) { const [x, y] = bez(P, ease.inOut(u) * s / 24); s ? m.lineTo(x * D.w2, y * D.h2) : m.moveTo(x * D.w2, y * D.h2); } m.stroke();
    });
    m.filter = 'none';
    const s = D.shadeCv.getContext('2d');
    s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, D.W, D.H); s.drawImage(c1, 0, 0, D.W, D.H);
    s.globalCompositeOperation = 'destination-in'; s.drawImage(D.maskCv, 0, 0, D.W, D.H); s.globalCompositeOperation = 'source-over';
    g.drawImage(D.shadeCv, cov.x, cov.y, cov.w, cov.h);
  }
  // 她（镜头 C）：点下播放后
  const img = A.clipImg('C', cFrame(t));
  if (live && img) {
    g.globalAlpha = 1 - 0.85 * gone;
    g.filter = `saturate(${lerp(0.5, 1.02, warm)}) brightness(${lerp(0.84, 1.0, warm)}) contrast(${lerp(1.06, 1.0, warm)})`;
    g.drawImage(img, cov.x, cov.y, cov.w, cov.h);
    g.filter = 'none';
    g.globalCompositeOperation = 'soft-light';
    g.fillStyle = `rgba(70,110,140,${0.5 * (1 - warm) * tween(t, T.play, T.play + 1.2)})`; g.fillRect(0, 0, 1920, 1080);
    g.globalCompositeOperation = 'source-over';
    const lightK = tween(t, T.glow, T.sen + 0.3, ease.in) * (1 - gone);
    if (lightK > 0) {
      g.globalCompositeOperation = 'lighter';
      g.filter = `blur(${4 + 10 * lightK}px)`;
      g.globalAlpha = 0.2 * lightK; g.drawImage(img, cov.x, cov.y, cov.w, cov.h);
      g.filter = 'none';
      g.globalCompositeOperation = 'source-over';
    }
    g.globalAlpha = 1;
  }
  // 草稿层：画笔与颜色选好后浮现，正式线稿描在它上面；线稿收尾时淡去
  const roughK = 0.4 * tween(t, 1.8, 2.15, ease.out) * (1 - tween(t, 5.3, 6.2, ease.inOut));
  if (roughK > 0.005) { g.globalAlpha = roughK; g.drawImage(D.roughCv, cov.x, cov.y, cov.w, cov.h); g.globalAlpha = 1; }
  // 线稿：逐像素按“被画出的时刻”显现；笔尖前沿一段暗红；上光影时线稿逐渐让位给成品
  const lineK = 1 - tween(t, T.shade[0], T.play, ease.inOut);
  if (lineK > 0.01 && t >= T.draw[0]) {
    const data = D.lineImg.data; data.fill(0);
    const { idx, a, tt } = D;
    for (let k = 0; k < idx.length; k++) {
      const dt = t - tt[k]; if (dt < 0) continue;
      const o = idx[k] * 4, fresh = dt < 0.07;
      data[o] = fresh ? 255 : 238; data[o + 1] = fresh ? 110 : 228; data[o + 2] = fresh ? 128 : 217; data[o + 3] = Math.min(255, a[k] * (fresh ? 1.4 : 1)) * lineK;
    }
    D.lineCv.getContext('2d').putImageData(D.lineImg, 0, 0);
    g.drawImage(D.lineCv, cov.x, cov.y, cov.w, cov.h);
  }
  if (live && t < T.scatter + 1) drawSnow(g, t, r, warm, gone);
  const hx = cov.x + HAND_C[0] * cov.w, hy = cov.y + HAND_C[1] * cov.h;
  if (t >= T.touch) warmBurst(g, t, r, hx, hy, gone);
  // 「千」
  if (t >= T.sen && t < T.scatter + 0.5) {
    const p = clamp((t - T.sen) / 0.2), a = 1 - clamp((t - T.scatter) / 0.35);
    const size = r.h * 0.9, cxs = r.x + r.w * 0.5, cys = r.y + r.h * 0.5;
    g.save();
    g.beginPath(); g.rect(cxs - size, cys - size * 0.62, size * 2, size * 1.24 * p); g.clip();
    g.globalAlpha = a;
    g.font = `800 ${size}px ${FONT.lyric}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(255,213,154,0.8)'; g.shadowBlur = 40;
    g.fillStyle = 'rgba(150,28,52,0.94)'; g.fillText('千', cxs, cys + size * 0.04);
    g.shadowBlur = 0; g.lineWidth = 3; g.strokeStyle = 'rgba(255,236,214,0.85)'; g.strokeText('千', cxs, cys + size * 0.04);
    g.restore();
    if (p < 1) { const yy = cys - size * 0.62 + size * 1.24 * p; g.fillStyle = 'rgba(255,90,110,0.6)'; g.fillRect(cxs - size * 0.3, yy - 3, size * 0.6, 4); }
  }
  if (n > 1) {
    g.font = `600 74px ${FONT.mono}`; g.fillStyle = 'rgba(238,228,217,0.85)'; g.textAlign = 'right';
    g.fillText(`× ${String(n).padStart(3, '0')}`, 1890, 1010);
    g.font = `400 13px ${FONT.mono}`; g.fillStyle = 'rgba(238,228,217,0.5)';
    g.fillText('LAYERS · 璇儿 副本', 1890, 930);
    g.textAlign = 'left';
  }
  const tim = A.clipImg('C', THUMB_F);
  if (tim && !cache.thumb) {
    const c = cache.thumb = document.createElement('canvas');
    c.width = 256; c.height = 143;
    c.getContext('2d').drawImage(tim, 0, 0, 256, 143);
  }
}

// 全屏画布的“软件”外壳：标尺、网格、浮动工具条 / 色板 / 选项栏 / 图层面板、工具信息、播放条
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(17,21,20,0.9)'; UI.rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(238,228,217,0.12)'; ctx.lineWidth = 1; UI.rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 10); ctx.stroke();
}
function studioShell(ctx, t, k, D, st) {
  ctx.save();
  ctx.globalAlpha = 0.035 * k; ctx.strokeStyle = PAL.bone; ctx.lineWidth = 1; ctx.beginPath();
  for (let x = 0; x <= 1920; x += 48) { ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, 1080); }
  for (let y = 0; y <= 1080; y += 48) { ctx.moveTo(0, y + .5); ctx.lineTo(1920, y + .5); }
  ctx.stroke();
  ctx.globalAlpha = k;
  ctx.fillStyle = '#1d2423'; ctx.fillRect(0, 0, 1920, 18); ctx.fillRect(0, 0, 18, 1080);
  ctx.fillStyle = 'rgba(238,228,217,0.35)';
  for (let x = 18; x < 1920; x += 24) ctx.fillRect(x, x % 240 === 18 ? 6 : 12, 1, 18);
  for (let y = 18; y < 1080; y += 24) ctx.fillRect(y % 240 === 18 ? 6 : 12, y, 18, 1);
  ctx.font = `400 9px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.45)';
  for (let x = 258; x < 1920; x += 240) ctx.fillText(String(x - 18), x + 3, 10);
  const tool = toolAt(t);
  // 工具条
  panel(ctx, TB.x, TB.y, TB.w, TOOLS.length * 46 + 14);
  TOOLS.forEach((name, i) => {
    const [cx, cy] = toolPos(name);
    const on = name === (tool === 'soft' ? 'brush' : tool);
    if (on) { ctx.fillStyle = 'rgba(238,228,217,0.1)'; UI.rr(ctx, cx - 18, cy - 18, 36, 36, 6); ctx.fill(); ctx.fillStyle = PAL.red; ctx.fillRect(TB.x + 3, cy - 11, 2.5, 22); }
    UI.icon(ctx, name, cx - 10, cy - 10, 20, on ? PAL.bone : '#9a9389');
  });
  // 色板 + 当前颜色
  const sw = [PAL.bone, PAL.sage, PAL.pink, PAL.red, PAL.graphite];
  panel(ctx, SWB.x, SWB.y, TB.w, sw.length * 40 + 70);
  sw.forEach((c, i) => {
    const [cx, cy] = swatchPos(i);
    ctx.fillStyle = c; UI.rr(ctx, cx - 13, cy - 13, 26, 26, 5); ctx.fill();
    if (i === 0 && t >= T.setup.swatch) { ctx.strokeStyle = PAL.bone; ctx.lineWidth = 2; UI.rr(ctx, cx - 16, cy - 16, 32, 32, 7); ctx.stroke(); }
  });
  const cc = t >= T.setup.swatch ? PAL.bone : PAL.sage, cy0 = SWB.y + 16 + sw.length * 40 + 8;
  ctx.fillStyle = cc; UI.rr(ctx, TB.x + 8, cy0, 36, 36, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(238,228,217,0.3)'; ctx.lineWidth = 1; ctx.stroke();
  // 选项栏：随工具变化
  panel(ctx, OPT.x, OPT.y, OPT.w, OPT.h);
  const oy = OPT.y + OPT.h / 2;
  UI.icon(ctx, tool === 'soft' ? 'brush' : tool, OPT.x + 14, oy - 10, 20, PAL.bone);
  ctx.font = `600 13px ${FONT.cjk}`; ctx.fillStyle = PAL.bone; ctx.textBaseline = 'middle';
  ctx.fillText({ move: '移动', brush: '画笔', fill: '油漆桶', soft: '柔边画笔' }[tool], OPT.x + 44, oy + 1);
  ctx.font = `400 12px ${FONT.cjk}`; ctx.fillStyle = '#a8a095';
  if (tool === 'fill') {
    ctx.fillText('容差  32', SL.x0 - 40, oy + 1); ctx.fillText('连续  ✓', SL.x0 + 80, oy + 1); ctx.fillText('参考  所有图层', SL.x0 + 190, oy + 1);
  } else {
    const v = brushSize(t);
    ctx.fillText('尺寸', SL.x0 - 40, oy + 1);
    ctx.fillStyle = 'rgba(238,228,217,0.18)'; ctx.fillRect(SL.x0, SL.y - 1.5, SL.x1 - SL.x0, 3);
    ctx.fillStyle = PAL.red; ctx.fillRect(SL.x0, SL.y - 1.5, sizeX(v) - SL.x0, 3);
    ctx.fillStyle = PAL.bone; ctx.beginPath(); ctx.arc(sizeX(v), SL.y, 7, 0, 7); ctx.fill();
    ctx.font = `600 13px ${FONT.mono}`; ctx.fillStyle = PAL.bone; ctx.fillText(`${Math.round(v)} px`, SL.x1 + 16, oy + 1);
    ctx.strokeStyle = 'rgba(238,228,217,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(SL.x1 + 92, oy, Math.min(16, 1 + v / 2), 0, 7); ctx.stroke();
    ctx.font = `400 12px ${FONT.cjk}`; ctx.fillStyle = '#a8a095';
    ctx.fillText(tool === 'soft' ? '硬度  0%' : '不透明度  100%', SL.x1 + 130, oy + 1);
    ctx.fillText(tool === 'soft' ? '模式  正片叠底' : '平滑  40%', SL.x1 + 250, oy + 1);
  }
  // 图层面板：每个阶段多出一层，缩略图就是那一层当下的内容
  const rows = [['光影', T.shade[0], D.shadeCv], ['平涂', T.fill[0], D.fillCv], ['线稿', T.draw[0], D.lineCv]].filter((r) => t >= r[1]);
  rows.push(['纸张', 0, null]);
  panel(ctx, LYR.x, LYR.y, LYR.w, 40 + rows.length * 44);
  ctx.font = `600 12px ${FONT.cjk}`; ctx.fillStyle = '#cfc7bb'; ctx.fillText('图层', LYR.x + 14, LYR.y + 20);
  ctx.font = `400 10px ${FONT.mono}`; ctx.fillStyle = '#6f776f'; ctx.textAlign = 'right'; ctx.fillText(`${rows.length}`, LYR.x + LYR.w - 14, LYR.y + 20); ctx.textAlign = 'left';
  rows.forEach(([name, , cv], i) => {
    const ry = LYR.y + 34 + i * 44;
    if (i === 0 && rows.length > 1) { ctx.fillStyle = 'rgba(165,38,64,0.22)'; ctx.fillRect(LYR.x + 4, ry, LYR.w - 8, 42); ctx.fillStyle = PAL.red; ctx.fillRect(LYR.x + 4, ry, 2, 42); }
    ctx.fillStyle = name === '纸张' ? '#0b100f' : '#121716'; ctx.fillRect(LYR.x + 14, ry + 6, 54, 30);
    if (cv) ctx.drawImage(cv, LYR.x + 14, ry + 6, 54, 30);
    ctx.strokeStyle = 'rgba(238,228,217,0.15)'; ctx.strokeRect(LYR.x + 14.5, ry + 6.5, 53, 29);
    ctx.font = `400 12.5px ${FONT.cjk}`; ctx.fillStyle = i === 0 ? PAL.bone : '#bfb7ab'; ctx.fillText(name, LYR.x + 80, ry + 22);
    ctx.font = `400 10px ${FONT.mono}`; ctx.fillStyle = '#6f776f'; ctx.textAlign = 'right'; ctx.fillText(name === '光影' ? '叠底' : '100%', LYR.x + LYR.w - 14, ry + 22); ctx.textAlign = 'left';
  });
  // 右上角：文件、当前工具、进度
  ctx.font = `400 11px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.55)'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('ATELIER · 全屏画布 · 璇儿_せんのわたし.sora', 1900, 40);
  ctx.fillText(st.tool, 1900, 58);
  ctx.font = `600 15px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.8)'; ctx.fillText(st.count, 1900, 84);
  ctx.fillStyle = PAL.red; ctx.fillRect(1900 - 150, 92, 150, 2);
  ctx.textAlign = 'left';
  // 播放条
  const [bx, by] = PLAY_BTN;
  panel(ctx, bx - 150, by - 22, 300, 44);
  ctx.fillStyle = st.play ? PAL.red : '#2e3735'; ctx.beginPath(); ctx.arc(bx, by, 15, 0, 7); ctx.fill();
  UI.icon(ctx, 'play', bx - 7, by - 8, 16, PAL.bone);
  ctx.font = `400 12px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.7)';
  ctx.fillText('00:00:00', bx - 132, by + 4); ctx.fillText('预览', bx + 40, by + 4);
  ctx.restore();
}

// ---------- 效果层：调笔刷时弹出“画笔设置”、选颜色时弹出色轮、画的时候挂着参考图、笔尖溅出光点 ----------
const pop = (t, a, b) => ease.outBack(clamp((t - a) / 0.16), 1.6) * (1 - ease.in(clamp((t - b) / 0.14)));
function extras(ctx, t, A, D, k) {
  ctx.save(); ctx.globalAlpha *= k;
  // 画笔设置：笔触预览的粗细跟着滑块变（3px 细线 / 180px 柔边）
  for (const [a, b, soft] of [[0.8, 1.42, false], [8.52, 8.92, true]]) {
    const p = pop(t, a, b); if (p <= 0.01) continue;
    ctx.save(); ctx.translate(SL.x0 - 50, OPT.y + OPT.h + 10); ctx.scale(p, p); ctx.globalAlpha *= clamp(p);
    panel(ctx, 0, 0, 380, 168);
    ctx.font = `600 13px ${FONT.cjk}`; ctx.fillStyle = PAL.bone; ctx.textBaseline = 'middle'; ctx.fillText(soft ? '画笔设置 · 柔边' : '画笔设置 · 线稿', 16, 20);
    ctx.font = `400 11px ${FONT.mono}`; ctx.fillStyle = '#8d958c'; ctx.fillText(soft ? '硬度 0%   间距 2%   模式 正片叠底' : '硬度 100%   间距 4%   压感 尺寸', 16, 146);
    const v = brushSize(t);
    ctx.beginPath(); for (let i = 0; i <= 40; i++) { const x = 24 + i * 8.3, y = 84 + Math.sin(i / 40 * Math.PI * 2) * 26; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.lineCap = 'round';
    if (soft) { ctx.strokeStyle = 'rgba(238,228,217,0.45)'; ctx.lineWidth = Math.min(60, v * 0.35); ctx.filter = 'blur(6px)'; ctx.stroke(); ctx.filter = 'none'; }
    else { ctx.strokeStyle = PAL.bone; ctx.lineWidth = Math.max(1, v * 0.9); ctx.stroke(); }
    ctx.restore();
  }
  // 色轮：从灰绿滑到骨白
  { const p = pop(t, 1.36, 1.92);
    if (p > 0.01) {
      const [sx, sy] = swatchPos(0);
      ctx.save(); ctx.translate(sx + 44, sy - 90); ctx.scale(p, p); ctx.globalAlpha *= clamp(p);
      panel(ctx, 0, 0, 250, 236);
      ctx.font = `600 13px ${FONT.cjk}`; ctx.fillStyle = PAL.bone; ctx.textBaseline = 'middle'; ctx.fillText('颜色', 16, 20);
      const cx = 125, cy = 128, R0 = 78, R1 = 96;
      for (let h = 0; h < 360; h += 3) { ctx.beginPath(); ctx.arc(cx, cy, (R0 + R1) / 2, (h - 1.6) * Math.PI / 180, (h + 1.6) * Math.PI / 180); ctx.strokeStyle = `hsl(${h},70%,58%)`; ctx.lineWidth = R1 - R0; ctx.stroke(); }
      const sq = 104, gx = cx - sq / 2, gy = cy - sq / 2;
      const g1 = ctx.createLinearGradient(gx, 0, gx + sq, 0); g1.addColorStop(0, '#fff'); g1.addColorStop(1, 'hsl(30,80%,55%)'); ctx.fillStyle = g1; ctx.fillRect(gx, gy, sq, sq);
      const g2 = ctx.createLinearGradient(0, gy, 0, gy + sq); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, '#000'); ctx.fillStyle = g2; ctx.fillRect(gx, gy, sq, sq);
      const u = ease.inOut(clamp((t - 1.38) / 0.11));                  // 拾色点：从灰绿处滑到骨白处
      const px2 = lerp(gx + sq * 0.42, gx + sq * 0.12, u), py2 = lerp(gy + sq * 0.55, gy + sq * 0.08, u);
      ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px2, py2, 7, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.font = `400 11px ${FONT.mono}`; ctx.fillStyle = PAL.bone; ctx.fillText(u > 0.5 ? '#EEE4D9  骨白' : '#7E8973  灰绿', 16, 224);
      ctx.restore();
    }
  }
  // 参考图：画线稿的时候一直挂在右下
  { const p = ease.out(clamp((t - 1.95) / 0.25)) * (1 - tween(t, T.play - 0.1, T.play + 0.3));
    if (p > 0.01 && A.img.lookup) {
      ctx.save(); ctx.globalAlpha *= p; ctx.translate(0, 30 * (1 - p));
      const x = 1650, y = 600, w = 250, h = 330;
      panel(ctx, x, y, w, h);
      ctx.font = `600 12px ${FONT.cjk}`; ctx.fillStyle = '#cfc7bb'; ctx.textBaseline = 'middle'; ctx.fillText('参考 · 璇儿 设定', x + 14, y + 18);
      ctx.save(); UI.rr(ctx, x + 10, y + 34, w - 20, h - 44, 6); ctx.clip();
      ctx.fillStyle = '#0d1211'; ctx.fillRect(x + 10, y + 34, w - 20, h - 44);
      const im = A.img.lookup, s = (h - 44) / im.height * 1.05;
      ctx.drawImage(im, x + w / 2 - im.width * s / 2, y + 34, im.width * s, im.height * s);
      ctx.restore(); ctx.restore();
    }
  }
  // 笔尖光点：画得快时从笔尖溅出、向外飘散
  if (t > T.draw[0] && t < T.draw[1] + 0.3) {
    ctx.globalCompositeOperation = 'lighter';
    for (let j = 1; j <= 14; j++) {
      const tj = t - j * 0.022, pa = penAt(D, tj), pb = penAt(D, tj - 0.02);
      if (!pa.down) continue;
      const [ax, ay] = toScr(pa.p), [bx, by] = toScr(pb.p), sp = Math.hypot(ax - bx, ay - by);
      if (sp < 1.5) continue;
      const R = rng(Math.floor(tj * 400)), age = j / 14;
      const dx = (R() - 0.5) * 60 * age, dy = (R() - 0.5) * 60 * age - 14 * age;
      ctx.fillStyle = R() < 0.3 ? `rgba(255,110,128,${0.8 * (1 - age)})` : `rgba(255,240,224,${0.85 * (1 - age)})`;
      const r = (0.8 + R() * 1.6) * (1 - age * 0.5);
      ctx.beginPath(); ctx.arc(ax + dx, ay + dy, r, 0, 7); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

// 片名：低频撤出后的空拍（12.41）——画面压暗，字从模糊里逐个浮现、字距收紧，暗红细线展开、副标题淡入；
// 人声进来前（13.76）每个字碎成光点，顺着雪的方向飘散
const TT = { in: 12.18, hold: 13.22, gone: 13.74 };
const glyphPts = new Map();
function glyphPoints(ch, size) {                                   // 字形上的采样点（只算一次）
  const key = ch + size;
  if (glyphPts.has(key)) return glyphPts.get(key);
  const c = document.createElement('canvas'); c.width = c.height = Math.ceil(size * 1.3);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = `800 ${size}px ${FONT.lyric}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(ch, c.width / 2, c.height / 2);
  const d = g.getImageData(0, 0, c.width, c.height).data, pts = [];
  for (let y = 0; y < c.height; y += 3) for (let x = 0; x < c.width; x += 3) if (d[(y * c.width + x) * 4 + 3] > 140) pts.push([x - c.width / 2, y - c.height / 2]);
  const R = rng(ch.codePointAt(0)), pick = [];
  for (let i = 0; i < 90 && pts.length; i++) pick.push(pts[Math.floor(R() * pts.length)]);
  glyphPts.set(key, pick);
  return pick;
}
function drawTitle(ctx, t) {
  if (t < TT.in - 0.05 || t > TT.gone + 0.1) return;
  const chars = [...'せんのわたし'], size = 132, n = chars.length, cy = 500;
  const vk = tween(t, TT.in - 0.05, TT.in + 0.35) * (1 - tween(t, TT.hold + 0.15, TT.gone));
  ctx.save();
  // 压暗：让片名从画面里“站出来”
  const vg = ctx.createRadialGradient(960, cy, 120, 960, cy, 1100);
  vg.addColorStop(0, `rgba(5,7,7,${0.55 * vk})`); vg.addColorStop(1, `rgba(5,7,7,${0.25 * vk})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, 1920, 1080);
  const track = lerp(78, 22, ease.out(clamp((t - TT.in) / 1.0)));
  const total = n * size + (n - 1) * track, x0 = 960 - total / 2 + size / 2;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  chars.forEach((ch, i) => {
    const e = ease.out(clamp((t - (TT.in + i * 0.07)) / 0.38));
    const dis = clamp((t - (TT.hold + i * 0.045)) / 0.42);
    const x = x0 + i * (size + track), y = cy + (1 - e) * 26;
    if (e > 0 && dis < 1) {
      ctx.save();
      ctx.globalAlpha = e * (1 - ease.in(dis));
      ctx.filter = `blur(${((1 - e) * 16 + dis * 12).toFixed(1)}px)`;
      ctx.font = `800 ${size}px ${FONT.lyric}`;
      ctx.shadowColor = 'rgba(255,226,196,0.55)'; ctx.shadowBlur = 36;
      ctx.fillStyle = PAL.bone; ctx.fillText(ch, x + dis * (i - 2.5) * 14, y - dis * 14);
      ctx.restore();
    }
    if (dis > 0 && dis < 1) {                                       // 碎成光点：顺着风往右上飘
      const R = rng(i * 97 + 5);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const [px, py] of glyphPoints(ch, size)) {
        const vx = 60 + R() * 220, vy = -40 - R() * 140, d2 = ease.out(dis) * (0.6 + R() * 0.6);
        ctx.fillStyle = `rgba(255,238,220,${(1 - dis) * (0.5 + R() * 0.5)})`;
        const r = 1 + R() * 2;
        ctx.fillRect(x + px + vx * d2, y + py + vy * d2 + Math.sin(dis * 6 + px) * 6, r, r);
      }
      ctx.restore();
    }
  });
  // 暗红细线：从中间向两边展开；副标题与上方小字
  const out = 1 - ease.in(clamp((t - TT.hold) / 0.4));
  const lw = 420 * ease.inOut(clamp((t - (TT.in + 0.35)) / 0.45)) * out;
  ctx.fillStyle = PAL.red; ctx.fillRect(960 - lw / 2, cy + 98, lw, 2.5);
  const sa = tween(t, TT.in + 0.55, TT.in + 0.9) * out;
  ctx.globalAlpha = sa; ctx.font = `400 18px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.85)';
  ctx.fillText('千   の   私     ·     璇   儿', 960, cy + 134);
  ctx.globalAlpha = sa * 0.7; ctx.font = `400 12px ${FONT.mono}`; ctx.fillText('ORIGINAL  ANIMATED  MV', 960, cy - 112);
  ctx.restore();
}

// 光标：画笔（细圆圈）/ 油漆桶 / 柔边画笔（大圆圈）/ 箭头
function drawCursor(ctx, t, cur, press, ripples) {
  if (cur.kind === 'arrow') { UI.cursor(ctx, { x: cur.x, y: cur.y, type: 'arrow', s: 1.3, t, press, glow: cur.glow || 0, ripples }); return; }
  for (const r of ripples) {                                         // 点击涟漪（与箭头光标同一语言）
    const k = (t - r.t0) / 0.6; if (k < 0 || k > 1) continue;
    ctx.save(); ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = r.color || PAL.red; ctx.lineWidth = 2 * (1 - k) + 0.6;
    ctx.beginPath(); ctx.arc(r.x, r.y, 6 + 46 * Math.pow(k, 0.6), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 4;
  if (cur.kind === 'brush') {
    ctx.strokeStyle = PAL.bone; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(cur.x, cur.y, cur.down ? cur.r : cur.r * 1.6, 0, 7); ctx.stroke();
    ctx.fillStyle = PAL.red; ctx.fillRect(cur.x - 1, cur.y - 1, 2, 2);
  } else if (cur.kind === 'soft') {
    ctx.strokeStyle = 'rgba(238,228,217,0.8)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cur.x, cur.y, cur.r, 0, 7); ctx.stroke();
    ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(cur.x, cur.y, cur.r * 0.6, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = PAL.red; ctx.fillRect(cur.x - 1, cur.y - 1, 2, 2);
  } else {
    const s = 1 - 0.15 * press;
    ctx.translate(cur.x, cur.y); ctx.scale(s, s);
    UI.icon(ctx, 'fill', -4, -22, 26, PAL.bone, 1.6);
    ctx.fillStyle = PAL.red; ctx.fillRect(-1, -1, 2, 2);
  }
  ctx.restore();
}

function drawSnow(g, t, r, warm, gone) {
  const a0 = clamp((t - T.play) / 0.8) * (1 - gone);
  if (a0 <= 0) return;
  const down = Math.min(t, T.touch) - T.play, up = Math.max(0, t - T.touch);
  for (const s of SNOW) {
    const z = s.z, sz = (1.2 + z * 4.2) * r.h / 594;
    const off = down * s.v * (0.5 + z) - up * s.v * 1.6 * (0.5 + z);
    const y = r.y + (((s.y + off) % 1) + 1) % 1 * r.h;
    const x = r.x + s.x * r.w + Math.sin(t * 0.7 + s.ph) * 18 * z * r.w / 1056;
    const col = warm > 0 ? `rgba(255,${Math.round(lerp(236, 196, warm))},${Math.round(lerp(226, 140, warm))},` : 'rgba(226,236,240,';
    g.fillStyle = `${col}${(0.18 + z * 0.5) * a0})`;
    g.beginPath(); g.arc(x, y, sz, 0, Math.PI * 2); g.fill();
  }
}

// 触碰：暖光束铺满全屏 + 一圈扫过整块屏幕的冲击波 + 手心的光
function warmBurst(g, t, r, hx, hy, gone) {
  const k = t - T.touch;
  const gl = (1 - Math.exp(-k * 4)) * (1 - 0.45 * clamp((k - 1.6) / 2)) * (1 - gone);
  const L = Math.hypot(r.w, r.h);
  g.save();
  g.globalCompositeOperation = 'lighter';
  const R = rng(321);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + (R() - 0.5) * 0.2 + k * 0.05 * (i % 2 ? 1 : -1);
    const wdt = 0.02 + R() * 0.05, len = L * (0.5 + R() * 0.6) * ease.out(clamp(k / 0.8));
    const gr = g.createRadialGradient(hx, hy, 0, hx, hy, len);
    const al = gl * (0.05 + R() * 0.09) * (0.75 + 0.25 * Math.sin(t * 2 + i));
    gr.addColorStop(0, `rgba(255,214,160,${al})`); gr.addColorStop(1, 'rgba(255,200,140,0)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(a - wdt) * len, hy + Math.sin(a - wdt) * len); g.lineTo(hx + Math.cos(a + wdt) * len, hy + Math.sin(a + wdt) * len); g.closePath(); g.fill();
  }
  const rad = (120 + 90 * ease.out(clamp(k / 1.5))) * r.h / 594;
  const gr = g.createRadialGradient(hx, hy, 0, hx, hy, rad);
  gr.addColorStop(0, `rgba(255,222,170,${0.3 * gl})`); gr.addColorStop(0.35, `rgba(255,196,140,${0.1 * gl})`); gr.addColorStop(1, 'rgba(255,190,140,0)');
  g.fillStyle = gr; g.fillRect(hx - rad, hy - rad, rad * 2, rad * 2);
  g.globalCompositeOperation = 'source-over';
  const u = k / 1.1;
  if (u > 0 && u < 1) {
    g.strokeStyle = `rgba(255,220,170,${0.45 * (1 - u)})`; g.lineWidth = 26 * (1 - u) + 1;
    g.beginPath(); g.arc(hx, hy, 20 + L * 0.9 * ease.out(u), 0, Math.PI * 2); g.stroke();
  }
  for (const [d, sz] of [[0.1, 260], [0.45, 420]]) {
    const v = (k - d) / 1.6;
    if (v <= 0 || v >= 1) continue;
    g.strokeStyle = `rgba(255,213,154,${0.7 * (1 - v)})`; g.lineWidth = 2.2 * (1 - v) + 0.5;
    g.beginPath(); g.arc(hx, hy, 10 + sz * r.h / 594 * ease.out(v), 0, Math.PI * 2); g.stroke();
  }
  g.restore();
}

// ---------- 散作千份：一半朝镜头冲出画外，一半落成满墙小窗 ----------
function scatterWins(ctx, t, hand) {
  const [ox, oy] = [hand[0], hand[1] - 120];
  for (const w of WALL) {
    const k = (t - launch(w)) / 0.6;
    if (k <= 0) continue;
    const e = ease.outExpo(clamp(k));
    const s = lerp(0.25, 1, e);
    const jx = (w.z - 0.5) * 320, jy = (w.jit - 0.06) * 1600;    // 各自的出发点散开一些，不挤成一团
    miniWin(ctx, lerp(ox + jx, w.x + w.w / 2, e), lerp(oy + jy, w.y + w.h / 2, e), w.w * s, w.h * s, lerp(w.rot, w.rot1, ease.out(clamp(k))), w, clamp(k * 3));
  }
  for (const b of BURST) {
    const u = (t - launch(b)) / b.dur;
    if (u <= 0 || u >= 1) continue;
    const s = 1 / (1 - 0.93 * ease.in(u) - 0.02);           // 透视：朝镜头飞来，越近越大
    const d = b.d0 * s;
    const x = ox + Math.cos(b.a) * d, y = oy + Math.sin(b.a) * d * 0.75;
    miniWin(ctx, x, y, b.w * 0.35 * s, b.w * 0.62 * 0.35 * s, b.rot * u, b, clamp((u - 0.06) * 6) * (1 - clamp((u - 0.8) / 0.2)));
  }
}
function miniWin(ctx, x, y, w, h, rot, win, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y); ctx.rotate(rot); ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; UI.rr(ctx, 3, 6, w, h, 5); ctx.fill();
  ctx.save();
  UI.rr(ctx, 0, 0, w, h, 5); ctx.clip();
  const tb = Math.max(8, h * 0.12);
  if (cache.thumb) ctx.drawImage(cache.thumb, 0, tb, w, h - tb);
  ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.75 * alpha;
  ctx.fillStyle = win.tint; ctx.fillRect(0, tb, w, h - tb);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = alpha;
  ctx.fillStyle = '#283130'; ctx.fillRect(0, 0, w, tb);
  UI.orb(ctx, tb * 0.6, tb / 2, tb * 0.3, 0.2, { stroke: false });
  if (tb > 9) { ctx.font = `400 ${(tb * 0.56).toFixed(1)}px ${FONT.ui}`; ctx.fillStyle = '#cfc7bb'; ctx.textBaseline = 'middle'; ctx.fillText(`璇儿 副本 ${win.id}`, tb * 1.2, tb / 2 + 0.5); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(238,228,217,0.18)'; ctx.lineWidth = 1; UI.rr(ctx, 0.5, 0.5, w - 1, h - 1, 5); ctx.stroke();
  ctx.restore();
}

// S3 接着用这面墙与这些副本
export { WALL, BURST, launch, TINTS, toScr, HAND_C, miniWin, cache as openCache };

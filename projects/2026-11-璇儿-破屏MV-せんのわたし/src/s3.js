// S3（原曲 0:20.90–0:30.60）千窗召回：散作千份的副本，各自落进一个世界；光标把它们框选、吸回来、拖进回收站
// 20.90 低频回归   满墙的副本小窗从中心向外依次“翻牌”，每扇窗变成一个世界，窗里站着一个背对我们的她
// 21.2–24.6 かえれ…  画面不断后退，墙越铺越大，并弯成一面朝我们包过来的凹面（像站在弧形巨幕中间）：
//                 中间远、边缘越来越大越近，边缘带三色偏移；中间是完整的世界，外圈是简洁的占位卡
// 24.75–27.2      十字光标拉出巨大的选框，扫过的窗描上暗红焦点边
// 27.48–29.55 かえれ かえれ せんのわたし   被选中的窗像被磁铁吸住：由近到远依次加速飞向光标，
//                 落下时缩成小卡片一张张叠上牌堆，牌堆越来越厚、计数一路跳；29.55 最后一张落定
// 29.62–29.9      光标抓起牌堆，拖着它（带一点滞后和倾斜）一路拖到上方的回收站；悬停时回收站亮起
// 29.9 松手，牌堆掉进回收站，29.98 正拍上桶盖一弹；光标不离开，直接移到画布上点一下（30.22）：
//      插入符与竖排参考线出现，画布的标尺淡入，回收站收起；镜头一路跟着光标推近、侧转，正好落在验证段第一帧（30.60）
import { PAL, FONT } from './config.js';
import { clamp, lerp, ease, hit, keys, noise1, rng, tween } from './util.js';
import * as UI from './ui.js';
import { WALL, BURST, launch, TINTS, toScr, HAND_C, miniWin, openCache } from './open.js';
import { sceneV2 } from './v2.js';
import { VOCAL_S3 } from './vocal_s3.js';

export const S3 = { from: 20.9, to: 30.6 };
const T = {
  bass: 20.9, zoom: [21.2, 24.6], drag: [24.75, 27.2], pulls: [27.48, 28.36, 29.34], snap: 29.55,
  trashIn: 29.45, grab: 29.62, release: 29.9, land: 29.98, dive: [30.05, 30.6], tool: 30.1, click: 30.22,
};
const CELL = { x0: 18, y0: 14, w: 1884 / 15, h: 1004 / 9 };
const V2CAM = [2.5, 1280, 220, -0.42, 0.2];
const CUR_END = [1255, 200];                                    // 光标点下插入符的位置 = 验证段开头光标的位置（v2.js penAt）
// 回收站落定后的镜头：从回收站上方一路跟着光标摇向插入符，推近、侧转，30.60 正好是验证段第一帧的机位
function endCam(t) {
  const p = carry(T.release), u = ease.inOut(clamp((t - T.land) / (T.dive[1] - T.land))), ui = ease.in(clamp((t - T.land) / (T.dive[1] - T.land)));
  return [Math.exp(lerp(Math.log(1.6), Math.log(V2CAM[0]), u)), lerp(p[0], V2CAM[1], u), lerp(p[1] - 10, V2CAM[2], u), lerp(0, V2CAM[3], ui), lerp(-0.04, V2CAM[4], ui)];
}
function endCursor(t) {                                         // 松手后：移到画布上、30.22 点下；光标慢慢放大到验证段的大小
  const p = carry(T.release), u = ease.inOut(clamp((t - T.land - 0.02) / (T.click - 0.02 - T.land - 0.02)));
  return { x: lerp(p[0] + 8, CUR_END[0], u), y: lerp(p[1] + 4, CUR_END[1], u) - Math.sin(Math.PI * u) * 40, type: 'arrow', s: lerp(1.3, 1.9, tween(t, T.click, T.dive[1])),
    t, press: hit(t, T.click, 12), ripples: [{ t0: T.click, x: CUR_END[0], y: CUR_END[1] }] };
}

export function clipsS3(t) {
  return t < 21.6 ? [['C', 367], ['C', 332]] : [];
}

// ---------- 千窗墙：中间 15×9 就是 S2 落下的那面墙，外圈是镜头后退时才露出来的 ----------
const GRID = (() => {
  const out = WALL.map((w) => ({ ...w, inner: true }));
  const R = rng(3030);
  for (let j = -12; j < 21; j++) for (let i = -16; i < 31; i++) {
    if (i >= 0 && i < 15 && j >= 0 && j < 9) continue;
    if (R() < 0.12) continue;
    const w = 104 + R() * 70;
    out.push({ x: CELL.x0 + (i + 0.5) * CELL.w + (R() - 0.5) * 60 - w / 2, y: CELL.y0 + (j + 0.5) * CELL.h + (R() - 0.5) * 40 - w * 0.31,
      w, h: w * 0.62, rot1: (R() - 0.5) * 0.08, tint: TINTS[Math.floor(R() * TINTS.length)], id: 1 + Math.floor(R() * 998), z: R(), inner: false });
  }
  const R2 = rng(77);
  for (const w of out) {
    w.cx0 = w.x + w.w / 2; w.cy0 = w.y + w.h / 2;
    w.world = Math.floor(R2() * 16); w.crop = [R2(), 0.15 + R2() * 0.5]; w.fx = 0.25 + R2() * 0.5; w.flip = R2() < 0.5; w.fs = 0.5 + R2() * 0.25; w.ph = R2() * 6.28;
    w.d = Math.hypot(w.cx0 - 960, w.cy0 - 540);
    w.stack = [(R2() - 0.5) * 30, (R2() - 0.5) * 20, (R2() - 0.5) * 0.12];
    // 汇聚时的“错乱”：出发延迟、路径弯曲、纵深（>0 从镜头前掠过，<0 从深处钻进来）、旋转、翻面、甩出时的拖尾
    // 外圈是占位卡：离中心越远越可能是（边缘带一点随机，避免出现一圈整齐的分界线）
    w.ph2 = w.d > 1250 + R2() * 500;
    w.phIcon = R2() < 0.5;
    w.ch = { delay: R2() * 0.35, curve: (R2() - 0.5) * 1.1, cz: R2() * 1.7 - 0.7, spin: (R2() - 0.5) * 2.6, fx: (R2() - 0.5) * 2.6, fy: (R2() - 0.5) * 2.2, lag: R2() };
  }
  return out;
})();

const TRASH = [960, 175];                                                     // 回收站（从屏幕上方滑下来）
const DECK = [960, 600], CARD = [112, 70];                                   // 牌堆的位置与卡片大小
const GDUR = 0.34;                                                            // 每扇窗被吸过来的飞行时长
let SELN = null;                                                              // 框选到的窗口数（选框、一摞、回收站都用这个数）
const RANK = new Map();                                                       // 牌堆里的次序：0 = 最上面（离中心最近）
const selN = () => {
  if (SELN === null) {
    const mq = marquee(T.drag[1] + 1), z = zoomAt(T.drag[1] + 1), c = curveAt(T.drag[1] + 1);
    const sel = GRID.filter((w) => { const [x, y] = domePos(w, z, c); return inside(x, y, mq); }).sort((a, b) => a.d - b.d);
    sel.forEach((w, i) => RANK.set(w, i));
    SELN = Math.min(998, sel.length);
  }
  return SELN;
};
// 曲面：墙随着后退慢慢弯成朝我们包过来的凹面——中间远、边缘越来越大越近（像站在弧形巨幕中间）
// 凹面的拉伸跟着长音「か——」走：进度 = 人声包络的累计（声音撑着就一直拉，换气处只慢不停），
// 再叠一层随音量起伏的“呼吸”；「え」「れ」两个字各推一下
const VEND = 24.58;
const VS = (() => {
  const { t0, fps, env } = VOCAL_S3, i0 = Math.round((T.zoom[0] - t0) * fps), i1 = Math.round((VEND - t0) * fps), cum = [0];
  for (let i = i0; i < i1; i++) cum.push(cum[cum.length - 1] + Math.pow(Math.max(0.2, env[i] || 0), 1.3));
  return cum.map((v) => v / cum[cum.length - 1]);
})();
const vocalS = (t) => { if (t <= T.zoom[0]) return 0; const x = (t - T.zoom[0]) * VOCAL_S3.fps, i = Math.floor(x); return i >= VS.length - 1 ? 1 : lerp(VS[i], VS[i + 1], x - i); };
const vocalE = (t) => VOCAL_S3.env[clamp(Math.round((t - VOCAL_S3.t0) * VOCAL_S3.fps), 0, VOCAL_S3.env.length - 1)] || 0;
const curveAt = (t) => {
  if (t <= T.zoom[0]) return 0;
  if (t >= VEND + 0.3) return 1;
  const s = vocalS(t), breath = 0.07 * (vocalE(t) - 0.7) * Math.min(1, s * 6) * (1 - tween(t, VEND, VEND + 0.3));
  return s + breath + 0.04 * (hit(t, 23.8, 9) + hit(t, 24.24, 9));
};
function domePos(w, z, c) {
  const dx = (w.cx0 - 960) * z, dy = (w.cy0 - 540) * z, ux = dx / 960, uy = dy / 540;
  const k = 1 + c * (0.85 * ux * ux + 0.45 * uy * uy);                         // 加大：边缘更大、更贴近、更斜
  const sc = 1 + c * (2.4 * ux * ux + 1.1 * uy * uy);
  const fsx = 1 - c * 0.45 * Math.min(1, ux * ux);                              // 边上的窗斜对着我们：横向被压窄
  return [960 + dx * k, 540 + dy * k, sc, fsx, c * clamp((Math.hypot(ux, uy * 0.9) - 0.45) / 0.6)];
}
// 召回：按离中心的远近依次出发（RANK 0 最近、最先），最后一张在 29.55 落定
const gStart = (i, n) => T.pulls[0] + Math.pow(i / Math.max(1, n - 1), 0.85) * (T.snap - GDUR - T.pulls[0]);
function arrivedAt(t) {                                                       // 已落到牌堆上的张数（出发时刻单调，二分）
  const n = selN(); let lo = 0, hi = n;
  while (lo < hi) { const m = (lo + hi) >> 1; if (gStart(m, n) + GDUR <= t) lo = m + 1; else hi = m; }
  return lo;
}
// 牌堆的位置：落定后在 DECK；抓起后跟着光标（稍微滞后），松手后掉进回收站
function deckAt(t) {
  if (t < T.grab) return { x: DECK[0], y: DECK[1], s: 1, rot: 0, a: 1 };
  const c0 = carry(t - 0.05), c1 = carry(t - 0.08);
  if (t < T.release) return { x: c0[0], y: c0[1] + 20, s: lerp(1, 0.78, ease.inOut(clamp((t - T.grab) / 0.28))), rot: clamp((c0[0] - c1[0]) * 0.012, -0.25, 0.25), a: 1 };
  const v = ease.in(clamp((t - T.release) / (T.land - T.release)));
  const p = carry(T.release - 0.05);
  return { x: lerp(p[0], TRASH[0] - 80, v), y: lerp(p[1] + 20, TRASH[1] + 10, v), s: lerp(0.78, 0.08, v), rot: lerp(0, -0.2, v), a: 1 - clamp((v - 0.85) / 0.15) };   // 对准垃圾桶口掉进去
}
// 光标拖着牌堆走的路线：从牌堆出发，带一点弧度，停在回收站上方
function carry(t) {
  const u = ease.inOut(clamp((t - T.grab) / (T.release - 0.04 - T.grab))), v = 1 - u;
  const p0 = [DECK[0], DECK[1]], p1 = [1110, 390], p2 = [TRASH[0] - 80, TRASH[1] - 30];          // 停在垃圾桶图标正上方
  return [v * v * p0[0] + 2 * v * u * p1[0] + u * u * p2[0], v * v * p0[1] + 2 * v * u * p1[1] + u * u * p2[1]];
}
const zoomAt = (t) => (t <= VEND ? Math.exp(Math.log(0.36) * vocalS(t)) : keys(t, [[VEND, 0.36], [T.drag[1], 0.35]]));
const MQ0 = [200, 150], MQ1 = [1730, 950];
const marquee = (t) => { const u = ease.inOut(clamp((t - T.drag[0]) / (T.drag[1] - T.drag[0]))); return [MQ0[0], MQ0[1], lerp(MQ0[0], MQ1[0], u), lerp(MQ0[1], MQ1[1], u)]; };

let A_ref = null;
export function sceneS3(t, F, A, H) {
  const { capture } = H;
  A_ref = A;
  if (!openCache.thumb) { const tim = A.clipImg('C', 332); if (tim) { const c = openCache.thumb = document.createElement('canvas'); c.width = 256; c.height = 143; c.getContext('2d').drawImage(tim, 0, 0, 256, 143); } }
  // 30.0 起：已经是验证段的文字工具画布（v2.js 负责画），这里只接管镜头，从全景扎进笔尖
  if (t >= T.dive[0]) {
    sceneV2(t, F, A, capture);
    const inner = F.screen.draw.bind(F.screen);
    const fadeIn = tween(t, T.dive[0], 30.4), caretIn = tween(t, T.click, T.click + 0.08);
    F.screen.draw = (ctx, cur) => {
      inner(ctx, cur);
      if (caretIn < 1) { ctx.fillStyle = `rgba(21,27,26,${1 - caretIn})`; ctx.fillRect(1080, 0, 360, 1080); }   // 点下之前，插入符与参考线还没出现
      if (fadeIn < 1) { ctx.fillStyle = `rgba(11,16,15,${1 - fadeIn})`; ctx.fillRect(0, 0, 1920, 1080); }       // 画布的标尺、网格从暗处淡入
      drawTrash(ctx, t);
      drawBadge(ctx, t);
      UI.keycast(ctx, t, [{ t0: T.tool, label: ['T'], note: '文字工具 · 竖排' }]);
    };
    if (t < T.dive[1]) F.screen.cursorFn = () => endCursor(t);
    const [o, x, y, yw, p] = endCam(t);
    capture(F, o, x, y, yw, p);
    F.hudDraw = (h) => drawLyricsHUD(h, t, [o, x, y]);
    const u2 = tween(t, T.dive[0], T.dive[1]);                    // 光学参数从 S3 过渡到验证段
    F.optics.amt = lerp(0.18, F.optics.amt, u2); F.lens.vig = lerp(0.32, F.lens.vig, u2); F.lens.expo = lerp(1.2, F.lens.expo, u2); F.lens.ca = lerp(0.0016, F.lens.ca, u2);
    F.mb = { samples: 6, shutter: 0.5 };
    return;
  }

  const z = zoomAt(t);
  const hand = toScr(HAND_C), ox = hand[0], oy = hand[1] - 120;
  const mq = marquee(t), P = tween(t, T.pulls[0], T.pulls[0] + 0.9);         // 召回开始后，没被选中的窗淡出

  // ---------- 光标 ----------
  const bz = (p0, p1, p2, p3, u) => { const v = 1 - u; return p0.map((_, k) => v * v * v * p0[k] + 3 * v * v * u * p1[k] + 3 * v * u * u * p2[k] + u * u * u * p3[k]); };
  let cur;
  const START = [toScr(HAND_C)[0] - 70 + 242, toScr(HAND_C)[1] - 50 + 154];   // S2 结束时光标被撞到的位置
  if (t < 24.55) {
    const u = ease.inOut(clamp((t - 21.0) / 3.5));
    const [x, y] = bz(START, [1400, 520], [640, 520], [MQ0[0] + 40, MQ0[1] + 30], u);
    cur = { x: x + noise1(t * 0.9, 4) * 6, y: y + noise1(t * 0.8, 9) * 5, type: 'arrow' };
  } else if (t < T.drag[1] + 0.05) {
    const p = t < T.drag[0] ? [lerp(MQ0[0] + 40, MQ0[0], clamp((t - 24.55) / 0.18)), lerp(MQ0[1] + 30, MQ0[1], clamp((t - 24.55) / 0.18))] : [mq[2], mq[3]];
    cur = { x: p[0], y: p[1], type: 'cross' };
  } else if (t < T.grab) {
    // 松开选框，移到牌堆位置，像磁铁一样把窗吸过来；每一拽手往回一收
    const u = ease.inOut(clamp((t - T.drag[1] - 0.05) / 0.25));
    const tug = T.pulls.reduce((s, x) => s + 18 * Math.sin(Math.PI * clamp((t - x) / 0.28)), 0);
    cur = { x: lerp(MQ1[0], DECK[0] + 30, u) + tug * 0.4, y: lerp(MQ1[1], DECK[1] + 10, u) + tug, type: u > 0.6 ? 'grab' : 'arrow' };
  } else if (t < T.land) {                                                   // 抓起牌堆，拖到回收站上方，松手
    const p = carry(t);
    cur = { x: p[0] + 8, y: p[1] + 4, type: t < T.release ? 'grab' : 'arrow' };
  } else {
    cur = endCursor(t);
  }
  const press = Math.max(t >= T.drag[0] && t < T.drag[1] ? 0.7 : 0, hit(t, T.drag[0], 14), hit(t, T.grab, 10), t >= T.grab && t < T.release ? 0.7 : 0);
  const ripples = [{ t0: T.drag[0], x: MQ0[0], y: MQ0[1] }, { t0: T.grab, x: DECK[0], y: DECK[1] }];

  F.screen = {
    t, ownCursor: true, cursorFn: () => (t >= T.land ? cur : { ...cur, s: 1.3, t, press, ripples }),
    draw(ctx, c) {
      ctx.fillStyle = '#0b100f'; ctx.fillRect(0, 0, 1920, 1080);
      // 画布网格随镜头后退一起变密：后退的速度感
      ctx.save(); ctx.globalAlpha = 0.05; ctx.strokeStyle = PAL.bone; ctx.lineWidth = 1; ctx.beginPath();
      const g = 48 * z; for (let x = 960 % g; x <= 1920; x += g) { ctx.moveTo(x, 0); ctx.lineTo(x, 1080); } for (let y = 540 % g; y <= 1080; y += g) { ctx.moveTo(0, y); ctx.lineTo(1920, y); }
      ctx.stroke(); ctx.restore();
      // S2 留下的影子：她（15%）与副本计数，0.5 秒内散尽
      const ghost = 1 - tween(t, T.bass, T.bass + 0.5);
      if (ghost > 0) {
        const img = A.clipImg('C', 367);
        if (img) { ctx.globalAlpha = 0.15 * ghost; const s = 1080 / 928; ctx.drawImage(img, 960 - 832 * s, 0, 1664 * s, 1080); ctx.globalAlpha = 1; }
        ctx.globalAlpha = ghost; ctx.font = `600 74px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.85)'; ctx.textAlign = 'right'; ctx.fillText('× 998', 1890, 1010); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
      }
      if (t >= T.trashIn) drawTrash(ctx, t);                    // 回收站画在牌堆下面：牌堆被拖到它上方、掉进桶口
      drawWall(ctx, t, A, z, ox, oy, mq, P);
      // 还在飞的副本（S2 的纵深放射）
      for (const b of BURST) {
        const u = (t - launch(b)) / b.dur; if (u <= 0 || u >= 1) continue;
        const s = 1 / (1 - 0.93 * ease.in(u) - 0.02), d = b.d0 * s;
        miniWin(ctx, ox + Math.cos(b.a) * d, oy + Math.sin(b.a) * d * 0.75, b.w * 0.35 * s, b.w * 0.62 * 0.35 * s, b.rot * u, b, clamp((u - 0.06) * 6) * (1 - clamp((u - 0.8) / 0.2)));
      }
      if (t >= T.drag[0] && t < T.pulls[0] + 0.3) {
        ctx.save(); ctx.globalAlpha = 1 - clamp((t - T.pulls[0]) / 0.3);
        ctx.fillStyle = 'rgba(165,38,64,0.16)'; ctx.fillRect(mq[0], mq[1], mq[2] - mq[0], mq[3] - mq[1]);
        ctx.strokeStyle = PAL.bone; ctx.lineWidth = 2.5; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -t * 40;
        ctx.strokeRect(mq[0], mq[1], mq[2] - mq[0], mq[3] - mq[1]); ctx.setLineDash([]);
        for (const [hx, hy] of [[mq[0], mq[1]], [mq[2], mq[1]], [mq[0], mq[3]], [mq[2], mq[3]]]) { ctx.fillStyle = PAL.red; ctx.fillRect(hx - 5, hy - 5, 10, 10); }
        ctx.font = `600 18px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.9)';
        ctx.fillText(`已选择 ${Math.min(selN(), selCount(t, mq, z))} 个窗口`, mq[2] + 14, mq[3] + 20);
        ctx.restore();
      }
      if (t >= T.pulls[0] + 0.3 && t < T.grab + 0.05) {        // 牌堆的计数：一张张落上去，一路往上跳
        const d = deckAt(t);
        ctx.save(); ctx.globalAlpha = clamp((t - T.pulls[0] - 0.3) / 0.2);
        ctx.font = `600 ${Math.round(34 * d.s)}px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.9)'; ctx.textAlign = 'center';
        ctx.fillText(`× ${String(arrivedAt(t)).padStart(3, '0')}`, d.x, d.y + 118 * d.s); ctx.restore();
      }
      drawBadge(ctx, t);
      UI.cursor(ctx, c);
    },
  };

  // ---------- 镜头：墙在画面里后退，镜头只轻轻跟着光标的动作 ----------
  let [over, fx, fy, yaw, pitch] = keys(t, [
    [T.bass, [1.0, 960, 540, 0, 0]], [T.zoom[0], [1.0, 960, 540, 0, 0]],
    [T.zoom[1], [1.04, 930, 520, 0.03, 0.01]],
    [T.drag[1], [1.08, 1000, 560, -0.03, 0.01]],
    [T.pulls[0], [1.06, 980, 560, 0, 0]], [T.snap, [1.3, 960, 580, 0, 0]],
  ]);
  if (t >= T.snap) {                                                          // 抓起后镜头跟着牌堆推近，一路跟到回收站
    const d = deckAt(t), u = ease.inOut(clamp((t - T.snap) / 0.25));
    over = lerp(1.3, 1.6, u); fx = lerp(960, d.x, u); fy = lerp(580, d.y - 40, u); yaw = 0; pitch = -0.04 * u;
    if (t >= T.release) [over, fx, fy, yaw, pitch] = endCam(t);
  }
  over += 0.04 * hit(t, T.snap, 7) + T.pulls.reduce((s, x) => s + 0.015 * hit(t, x, 9), 0) + 0.03 * hit(t, T.bass, 6) + 0.03 * hit(t, T.land, 8);
  const sh = 3 * hit(t, T.snap, 9) + 3 * hit(t, T.land, 10);
  fx += Math.sin(t * 90) * sh; fy += Math.cos(t * 77) * sh;
  const hx = 960 / over, hy = 540 / over; fx = clamp(fx, hx, 1920 - hx); fy = clamp(fy, hy, 1080 - hy);
  capture(F, over, fx, fy, yaw, pitch);
  F.hudDraw = (h) => drawLyricsHUD(h, t, [over, fx, fy]);
  F.optics = { amt: 0.18, row: 0.45, vig: 0.1 };
  F.glass = 0.8;
  F.lens.expo = 1.2; F.lens.vig = 0.32;
  // 三色偏移：随墙弯成凹面一起加重（越靠边越强），召回时收回
  F.lens.ca = 0.0016 + 0.007 * curveAt(t) * (1 - tween(t, T.pulls[0], T.pulls[0] + 1.2)) + 0.006 * hit(t, T.snap, 6) + 0.004 * hit(t, T.bass, 6);
  F.lens.dist = -0.2 * curveAt(t) * (1 - tween(t, T.pulls[0], T.pulls[0] + 1.2)) + 0.1 * hit(t, T.land, 8) * Math.cos((t - T.land) * 30);   // 镜头畸变叠加：凹面的包围感
  F.lens.zoomBlur = T.pulls.reduce((s, x) => s + 0.02 * hit(t, x, 9), 0);
  F.lens.center = [0.5, 0.5];
  F.lens.lift = [0.006, 0.004, 0.006];
  F.bloom = { strength: 0.38, radius: 0.6, threshold: 0.8 };
  const moving = t < 21.4 || (t > T.zoom[0] && t < VEND + 0.35) || t >= T.pulls[0];
  F.mb = moving ? { samples: 4, shutter: 0.5 } : { samples: 1, shutter: 0 };
  F.hud = false;
}

// 窗口在屏幕上的位置：S2 的落地动画 → 镜头后退（以屏幕中心缩放）→ 召回（往中心收拢成一摞）
function winState(w, t, z, ox, oy) {
  const c = curveAt(t), [dx, dy, dsc, fsx, ca] = domePos(w, z, c);
  let x = dx, y = dy, s = z * dsc, rot = (w.rot1 || 0) - c * 0.1 * ((w.cx0 - 960) / 1900) * ((w.cy0 - 540) / 1100), a = 1;
  if (w.inner && t < launch(w) + 0.6) {
    const k = (t - launch(w)) / 0.6, e = ease.outExpo(clamp(k));
    const jx = (w.z - 0.5) * 320, jy = (w.jit - 0.06) * 1600;
    x = lerp(ox + jx, w.cx0, e); y = lerp(oy + jy, w.cy0, e); s = lerp(0.25, 1, e); rot = lerp(w.rot, w.rot1, ease.out(clamp(k))); a = clamp(k * 3);
  }
  return { x, y, s, rot, a, fsx, ca };
}
const inside = (x, y, mq) => x >= mq[0] && x <= mq[2] && y >= mq[1] && y <= mq[3];
function selCount(t, mq, z) {
  let n = 0; const c = curveAt(t); for (const w of GRID) { const [sx, sy] = domePos(w, z, c); if (inside(sx, sy, mq)) n++; }
  return Math.min(998, n);
}

const DECK_SHOW = 5;                                                          // 牌堆里露出画面的张数，其余只露边
function deckOff(r) { const k = Math.min(r, 18); return [k * 1.5, -k * 1.15, (r % 2 ? 1 : -1) * 0.004 * Math.min(r, 6)]; }

function drawWall(ctx, t, A, z, ox, oy, mq, P) {
  const mqF = marquee(T.drag[1] + 1), zF = zoomAt(T.drag[1] + 1), cF = curveAt(T.drag[1] + 1);
  const conv = t >= T.pulls[0];
  const n = conv ? selN() : 0, arrived = conv ? arrivedAt(t) : 0, dk = conv ? deckAt(t) : null;
  const items = [];
  const wg = null;
  for (const w of GRID) {
    const st = winState(w, t, z, ox, oy);
    let x = st.x, y = st.y, W = w.w * st.s * st.fsx, H = w.h * st.s, rot = st.rot, a = st.a, key = 0, mode = w.ph2 ? 'ph' : 'world', ca = st.ca;
    const fp = conv ? domePos(w, zF, cF) : null;
    const sel = t >= T.drag[0] && inside(conv ? fp[0] : st.x, conv ? fp[1] : st.y, conv ? mqF : mq);
    if (conv) {
      if (!sel) { a *= 1 - P; if (a <= 0) continue; }
      else {
        const i = RANK.get(w), c = w.ch, s0 = gStart(i, n), u = (t - s0) / GDUR;
        if (u >= 1) {                                                                       // 已落在牌堆上
          const r = arrived - 1 - i; if (r > 18 && t < T.release) continue;
          if (t >= T.release && r > 18) continue;
          const [ox2, oy2, or2] = deckOff(r);
          const land = clamp((t - s0 - GDUR) / 0.12), bump = 1 + 0.06 * Math.sin(Math.PI * land) * (1 - land);
          x = dk.x + ox2 * dk.s; y = dk.y + oy2 * dk.s; W = CARD[0] * dk.s * bump; H = CARD[1] * dk.s * bump; rot = dk.rot + or2; a = dk.a; ca = 0;
          key = 1000 - r; mode = r < DECK_SHOW ? 'world' : 'edge';
        } else if (u > 0) {                                                                 // 飞向牌堆：越来越快，像被吸过去
          const e = Math.pow(u, 1.8), arc = Math.sin(Math.PI * u);
          const tx = dk.x, ty = dk.y;
          const mx = (x + tx) / 2 - (ty - y) * c.curve * 0.35, my = (y + ty) / 2 + (tx - x) * c.curve * 0.35;
          const v = 1 - e;
          x = v * v * x + 2 * v * e * mx + e * e * tx; y = v * v * y + 2 * v * e * my + e * e * ty;
          const depth = 1 + c.cz * 0.3 * arc;                                              // 轻微的纵深：有的略近、有的略远
          W = lerp(W, CARD[0], ease.inOut(u)) * depth * Math.max(0.25, Math.abs(Math.cos(c.fx * 0.6 * arc)));
          H = lerp(H, CARD[1], ease.inOut(u)) * depth;
          rot = lerp(rot, 0, u) + c.spin * 0.45 * arc;
          key = 2000 + depth; ca = st.ca * (1 - u);
          if (w.ph2 && u > 0.3) mode = 'world';                                             // 占位卡飞来的途中“加载”出世界
        } else if (u > -0.15) { const k = 1 + u / 0.15; x += (dk.x - x) * 0.015 * k; y += (dk.y - y) * 0.015 * k; }   // 出发前被拽得轻轻一动
      }
    }
    if (x + W < -80 || x - W > 2000 || y + H < -80 || y - H > 1160) continue;
    const fk = w.inner ? clamp((t - (T.bass + w.d * 0.00042)) / 0.2) : 1;
    const flipW = Math.abs(Math.cos(Math.PI * fk));
    let lit = 0, dim = 0;
    if (wg) {                                                                         // 耳语：落在字形里的窗亮起，其余压暗（像人浪拼字），跟着凹面一起弯
      const u = (z * (w.cx0 - 960)) / GLY + 0.5, v = (z * (w.cy0 - 540)) / GLY + 0.5;
      const m = v <= wg.wipe ? maskAt(wg.ch, u, v) : 0;
      lit = m * wg.a; dim = (1 - m) * 0.62 * wg.a;
    }
    items.push([key, w, x, y, W * (fk > 0 && fk < 1 ? Math.max(0.04, flipW) : 1), H, rot, a, fk >= 0.5, sel && t < T.pulls[0] + 0.4, dim, mode, ca, lit]);
  }
  if (conv) items.sort((p, q) => p[0] - q[0]);
  for (const [, w, x, y, W, H, rot, a, isW, foc, dim, mode, ca, lit] of items) worldWin(ctx, t, A, w, x, y, W, H, rot, a, isW, foc, dim, mode, ca, lit);
}

// 回收站：从屏幕上方滑下来；牌堆被拖到上方时亮起，掉进去时桶盖掀开、正拍上一弹；之后收回
function drawTrash(ctx, t) {
  const inK = ease.out(clamp((t - T.trashIn) / 0.25)), outK = ease.in(clamp((t - 30.3) / 0.25));
  if (inK <= 0 || outK >= 1) return;
  const y = lerp(-110, TRASH[1], inK) - 240 * outK, x = TRASH[0];
  const b = 1 + 0.22 * hit(t, T.land, 9) * Math.cos((t - T.land) * 30);
  const hot = clamp((t - (T.release - 0.12)) / 0.08) * (1 - clamp((t - T.land - 0.25) / 0.2));   // 牌堆拖到上方时亮起
  const lid = t < T.release - 0.05 ? 0 : t < T.land ? -0.55 * ease.out(clamp((t - T.release + 0.05) / 0.06)) : -0.55 * Math.exp(-(t - T.land) * 18) * Math.cos((t - T.land) * 26);
  ctx.save();
  ctx.translate(x, y); ctx.scale(b * (1 + 0.04 * hot), b * (1 + 0.04 * hot));
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30;
  ctx.fillStyle = hot > 0 ? `rgba(${Math.round(17 + 40 * hot)},${Math.round(21 + 4 * hot)},${Math.round(20 + 8 * hot)},0.94)` : 'rgba(17,21,20,0.94)';
  UI.rr(ctx, -160, -78, 320, 156, 16); ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = hot > 0 ? `rgba(220,60,90,${0.4 + 0.6 * hot})` : 'rgba(238,228,217,0.2)'; ctx.lineWidth = 1 + 2 * hot; UI.rr(ctx, -159.5, -77.5, 319, 155, 16); ctx.stroke();
  // 垃圾桶
  ctx.strokeStyle = PAL.bone; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-108, -30); ctx.lineTo(-102, 40); ctx.lineTo(-58, 40); ctx.lineTo(-52, -30); ctx.stroke();
  for (const dx2 of [-92, -80, -68]) { ctx.beginPath(); ctx.moveTo(dx2, -18); ctx.lineTo(dx2 + 1, 30); ctx.stroke(); }
  ctx.save(); ctx.translate(-50, -38); ctx.rotate(lid);
  ctx.beginPath(); ctx.moveTo(-66, 0); ctx.lineTo(6, 0); ctx.moveTo(-40, 0); ctx.lineTo(-37, -9); ctx.lineTo(-23, -9); ctx.lineTo(-20, 0); ctx.stroke(); ctx.restore();
  ctx.font = `600 24px ${FONT.cjk}`; ctx.fillStyle = PAL.bone; ctx.textBaseline = 'middle'; ctx.fillText('回收站', -26, -16);
  ctx.font = `400 16px ${FONT.mono}`; ctx.fillStyle = t >= T.land ? PAL.bone : 'rgba(238,228,217,0.55)';
  ctx.fillText(t >= T.land ? `${selN()} 项` : hot > 0.5 ? '松开以删除' : '拖到这里', -26, 20);
  ctx.restore();
}

// 世界图的小图缓存：小窗口不必每帧从大图缩采样（导出提速）
const smallCache = new Map();
function smallOf(img) {
  if (!smallCache.has(img)) { const c = document.createElement('canvas'); c.width = 560; c.height = Math.round(560 * img.height / img.width); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); smallCache.set(img, c); }
  return smallCache.get(img);
}

let figTint = null;
function worldWin(ctx, t, A, w, x, y, W, H, rot, alpha, isWorld, focus, dim = 0, mode = 'world', ca = 0, lit = 0) {
  if (alpha <= 0 || W < 2) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y); ctx.rotate(rot); ctx.translate(-W / 2, -H / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(3, 5, W, H);
  if (ca > 0.02) {                                                               // 边缘的三色偏移：红、青两道错开的框
    const o = 2 + 9 * ca;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255,40,70,${0.32 * ca})`; ctx.fillRect(o, 0, W, H);
    ctx.fillStyle = `rgba(30,220,255,${0.3 * ca})`; ctx.fillRect(-o, 0, W, H);
    ctx.restore();
  }
  if (mode === 'edge') {                                                         // 牌堆里的底牌：只露出整齐的边
    ctx.fillStyle = '#1f2625'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(238,228,217,0.32)'; ctx.lineWidth = 1; ctx.strokeRect(0.5, 0.5, W - 1, H - 1);
    ctx.restore(); return;
  }
  if (mode === 'ph' && isWorld) {                                                // 占位卡：还没“加载”出来的世界
    const tb = Math.max(4, H * 0.12);
    ctx.fillStyle = '#243030'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#2e3938'; ctx.fillRect(0, 0, W, tb);
    const cx = W / 2, cy = tb + (H - tb) / 2, u = Math.min(W, H - tb);
    if (w.phIcon || !A.fig) {                                                    // 图片图标：山与太阳
      ctx.strokeStyle = 'rgba(238,228,217,0.32)'; ctx.lineWidth = Math.max(1, u * 0.03); ctx.lineJoin = 'round';
      ctx.strokeRect(cx - u * 0.28, cy - u * 0.2, u * 0.56, u * 0.4);
      ctx.beginPath(); ctx.moveTo(cx - u * 0.24, cy + u * 0.16); ctx.lineTo(cx - u * 0.06, cy - u * 0.02); ctx.lineTo(cx + u * 0.04, cy + u * 0.08); ctx.lineTo(cx + u * 0.12, cy); ctx.lineTo(cx + u * 0.24, cy + u * 0.16); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + u * 0.13, cy - u * 0.09, u * 0.04, 0, 7); ctx.stroke();
    } else {                                                                     // 她的剪影
      if (!figTint) { const f = A.fig; figTint = document.createElement('canvas'); figTint.width = f.width; figTint.height = f.height; const g = figTint.getContext('2d'); g.drawImage(f, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = PAL.bone; g.fillRect(0, 0, f.width, f.height); }
      const fh = (H - tb) * 0.7, fw = fh * figTint.width / figTint.height;
      ctx.globalAlpha *= 0.3; ctx.drawImage(figTint, cx - fw / 2, H - fh - (H - tb) * 0.06, fw, fh); ctx.globalAlpha /= 0.3;
    }
    const sh = (t * 0.6 + w.ph) % 1.6;                                           // 加载中的一道微光
    if (sh < 1) { const gx = -W * 0.3 + sh * W * 1.6, gr = ctx.createLinearGradient(gx - W * 0.2, 0, gx + W * 0.2, 0); gr.addColorStop(0, 'rgba(238,228,217,0)'); gr.addColorStop(0.5, 'rgba(238,228,217,0.06)'); gr.addColorStop(1, 'rgba(238,228,217,0)'); ctx.fillStyle = gr; ctx.fillRect(0, tb, W, H - tb); }
    ctx.strokeStyle = focus ? 'rgba(200,50,80,0.95)' : 'rgba(238,228,217,0.22)'; ctx.lineWidth = focus ? 1.6 : 1; ctx.strokeRect(0.5, 0.5, W - 1, H - 1);
    ctx.restore(); return;
  }
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  const tb = Math.max(4, H * 0.12);
  const big = A.worlds && A.worlds[w.world % A.worlds.length];
  const img = big && (W > 280 ? big : smallOf(big));
  if (isWorld && img) {
    const cw = img.width * 0.55, ch = cw * (H - tb) / W;
    const sx = w.crop[0] * (img.width - cw), sy = Math.min(img.height - ch, w.crop[1] * (img.height - ch));
    ctx.drawImage(img, sx, sy, cw, ch, 0, tb, W, H - tb);
    const fig = A.fig;
    if (fig && H > 10) {
      const fh = (H - tb) * w.fs * (1 + 0.015 * Math.sin(t * 1.6 + w.ph)), fw = fh * fig.width / fig.height;
      ctx.save(); ctx.translate(w.fx * W, H - (H - tb) * 0.06); if (w.flip) ctx.scale(-1, 1);
      ctx.globalAlpha *= 0.92; ctx.drawImage(fig, -fw / 2, -fh, fw, fh); ctx.restore();
    }
    const br = 0.08 * Math.sin(t * 1.9 + w.ph);                           // 呼吸：每个世界的光各自起伏
    ctx.fillStyle = br > 0 ? `rgba(255,240,220,${br})` : `rgba(0,0,0,${-br})`; ctx.fillRect(0, tb, W, H - tb);
  } else if (openCache.thumb) {
    ctx.drawImage(openCache.thumb, 0, tb, W, H - tb);
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.75 * alpha; ctx.fillStyle = w.tint; ctx.fillRect(0, tb, W, H - tb);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = alpha;
  }
  if (dim > 0) { ctx.fillStyle = `rgba(9,13,12,${dim})`; ctx.fillRect(0, tb, W, H - tb); }
  if (lit > 0.01) { ctx.fillStyle = `rgba(255,236,220,${0.32 * lit})`; ctx.fillRect(0, tb, W, H - tb); }
  ctx.fillStyle = lit > 0.5 ? '#6b2a36' : '#283130'; ctx.fillRect(0, 0, W, tb);
  if (tb > 6) UI.orb(ctx, tb * 0.6, tb / 2, tb * 0.3, 0.2, { stroke: false });
  if (tb > 9) { ctx.font = `400 ${(tb * 0.56).toFixed(1)}px ${FONT.ui}`; ctx.fillStyle = '#cfc7bb'; ctx.textBaseline = 'middle'; ctx.fillText(isWorld ? `世界 #${String(w.id).padStart(4, '0')}` : `璇儿 副本 ${w.id}`, tb * 1.2, tb / 2 + 0.5); }
  ctx.restore();
  ctx.strokeStyle = focus ? 'rgba(200,50,80,0.95)' : lit > 0.3 ? `rgba(255,240,226,${0.9 * lit})` : 'rgba(238,228,217,0.16)'; ctx.lineWidth = focus || lit > 0.3 ? 1.6 : 1; ctx.strokeRect(0.5, 0.5, W - 1, H - 1);
  ctx.restore();
}

// ---------- 歌词进画面 ----------
// 21.2–24.58 かえれ…（耳语）：凹面中央极淡的竖排大字；长音「か」随墙一起被拉大，「え」「れ」在两拍上落下
// 27.48–29.34 かえれ かえれ：光标每一拽就是一声呼唤——字从光标处迸出、立在牌堆两侧，副本穿过字飞回来；抓起牌堆时字也被收进去
// 29.34–30.94 せんのわたし：拖拽时跟着光标的标签就是这句歌词（被拖走、被删掉的，正是“千个我”），落进回收站后变成通知
const C1 = [['か', 27.48], ['え', 28.0], ['れ', 28.22]], C2 = [['か', 28.36], ['え', 28.82], ['れ', 29.1]];
const SEN = [['せ', 29.34], ['ん', 29.68], ['の', 29.88], ['わ', 30.1], ['た', 30.34], ['し', 30.58]];
// 字形遮罩（只算一次）：粗一点，方便用窗口拼
const MASKS = new Map();
function glyphMask(ch) {
  if (MASKS.has(ch)) return MASKS.get(ch);
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
  g.font = `800 ${N * 0.86}px ${FONT.lyric}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = N * 0.05; g.lineJoin = 'round';
  g.fillText(ch, N / 2, N / 2 + N * 0.03); g.strokeText(ch, N / 2, N / 2 + N * 0.03);
  const d = g.getImageData(0, 0, N, N).data, m = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) m[i] = d[i * 4] / 255;
  const pts = [], R = rng(ch.codePointAt(0) * 7);
  for (let y = 2; y < N; y += 4) for (let x = 2; x < N; x += 4) if (m[y * N + x] > 0.6) pts.push([x / N - 0.5 + (R() - 0.5) * 0.012, y / N - 0.5 + (R() - 0.5) * 0.012]);
  const o = { N, m, pts }; MASKS.set(ch, o); return o;
}
const maskAt = (ch, u, v) => { if (u < 0 || u >= 1 || v < 0 || v >= 1) return 0; const { N, m } = glyphMask(ch); return m[Math.floor(v * N) * N + Math.floor(u * N)]; };
// ---------- 歌词：与片名同一套字效（逐字从模糊里浮现、字距收紧、暗红细线、碎成光点散去），垫一层柔和的暗底 ----------
// 耳语「かえれ…」在凹面正中：长音「か」随人声呼吸，下面的暗红细线随长音一路拉长
// 合唱「かえれ かえれ せんのわたし」在下方一行：唱到哪个字亮哪个字；每一声「かえれ」随光标一拽轻轻一跳；
// 牌堆落进回收站后，「かえれ かえれ」碎成光点被吸进回收站，「せんのわたし」留到最后才散
const WHISPER = [['か', 21.2], ['え', 23.8], ['れ', 24.24]];
const CHORUS = [['か', 27.48], ['え', 28.0], ['れ', 28.22], ['　', 28.3], ['か', 28.36], ['え', 28.82], ['れ', 29.1], ['　', 29.2], ['せ', 29.34], ['ん', 29.68], ['の', 29.88], ['わ', 30.1], ['た', 30.3], ['し', 30.42]];
function lyricChar(ctx, ch, x, y, size, e, dis, opt = {}) {
  if (e <= 0 || dis >= 1 || ch === '　') return;
  ctx.save();
  ctx.globalAlpha *= e * (1 - ease.in(dis));
  const bl = (1 - e) * 14 + dis * 10;
  if (bl > 0.3) ctx.filter = `blur(${bl.toFixed(1)}px)`;
  ctx.font = `800 ${size.toFixed(1)}px ${FONT.lyric}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255,226,196,0.5)'; ctx.shadowBlur = size * 0.25;
  ctx.fillStyle = opt.color || PAL.bone;
  ctx.translate(x, y + (1 - e) * size * 0.2); if (opt.scale) ctx.scale(opt.scale, opt.scale);
  ctx.fillText(ch, 0, 0);
  ctx.restore();
}
function sparks(ctx, ch, x, y, size, dis, tx, ty, seed) {               // 碎成光点：先散开，再朝 (tx, ty) 飘去
  if (dis <= 0 || dis >= 1 || ch === '　') return;
  const pts = glyphMask(ch).pts, R = rng(seed);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < pts.length; i += 2) {
    const [px, py] = pts[i], d = ease.out(dis), pull = ease.in(clamp((dis - 0.25) / 0.75));
    const sx = x + px * size + (R() - 0.5) * 70 * d, sy = y + py * size + (R() - 0.5) * 50 * d;
    const fx = tx === null ? sx + (px * 140 + (R() - 0.5) * 40) * d : lerp(sx, tx, pull), fy = ty === null ? sy + (py * 100 - 30) * d : lerp(sy, ty, pull);
    const r = 1 + R() * 1.8;
    ctx.fillStyle = `rgba(255,236,220,${(1 - dis) * (0.5 + R() * 0.5)})`; ctx.fillRect(fx, fy, r, r);
  }
  ctx.restore();
}
function drawLyricsHUD(ctx, t, cam) {
  const toHud = (x, y) => [(x - cam[1]) * cam[0] + 960, (y - cam[2]) * cam[0] + 540];
  // 耳语：画面正中
  if (t > 21.0 && t < 25.3) {
    const s = vocalS(t), dis = clamp((t - 24.62) / 0.55), vk = tween(t, 21.0, 21.4) * (1 - tween(t, 24.7, 25.2));
    const vg = ctx.createRadialGradient(960, 520, 60, 960, 520, 760);
    vg.addColorStop(0, `rgba(5,7,7,${0.72 * vk})`); vg.addColorStop(0.6, `rgba(5,7,7,${0.38 * vk})`); vg.addColorStop(1, 'rgba(5,7,7,0)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, 1920, 1080);
    const size = 150, track = lerp(110, 36, ease.out(clamp((t - 23.8) / 0.9)));          // 后两个字进来时字距收紧
    const lay = WHISPER.map(([, t0], i) => ease.inOut(clamp((t - t0) / 0.35)) * (i ? 1 : 1));   // 排版权重：新字进来，整行平滑地重新居中
    const total = lay.reduce((a, v, i) => a + v * size + (i ? v * track : 0), 0);
    let acc = 960 - total / 2;
    WHISPER.forEach(([ch, t0], i) => {
      const e = ease.out(clamp((t - t0) / (i ? 0.32 : 0.6)));
      if (i) acc += lay[i] * track;
      const x = acc + (lay[i] * size) / 2; acc += lay[i] * size;
      const d = clamp(dis - i * 0.06);
      const breath = i === 0 && t < 23.8 ? 1 + 0.06 * s + 0.05 * (vocalE(t) - 0.7) : 1;
      lyricChar(ctx, ch, x + d * (i - 1) * 30, 520 - d * 20, size, e, d, { scale: breath });
      sparks(ctx, ch, x, 520, size, d, null, null, 900 + i);
    });
    // 暗红细线：长音撑多久、拉多长
    const lw = (60 + 520 * s) * (1 - ease.in(dis)) * tween(t, 21.2, 21.6);
    ctx.fillStyle = PAL.red; ctx.fillRect(960 - lw / 2, 520 + size * 0.68, lw, 2.5);
  }
  // 合唱：下方一行
  if (t > 27.3 && t < 30.62) {
    const size = 62, track = 10, n = CHORUS.length, cw = (c) => (c === '　' ? size * 0.6 : size);
    const total = CHORUS.reduce((a, [c]) => a + cw(c), 0) + (n - 1) * track;
    const band = tween(t, 27.3, 27.6) * (1 - tween(t, 30.42, 30.6));
    const g = ctx.createLinearGradient(0, 760, 0, 1080); g.addColorStop(0, 'rgba(5,7,7,0)'); g.addColorStop(1, `rgba(5,7,7,${0.8 * band})`);
    ctx.fillStyle = g; ctx.fillRect(0, 760, 1920, 320);
    let x = 960 - total / 2, k = 0;
    const pulls = [27.48, 28.36];
    CHORUS.forEach(([ch, t0], i) => {
      const w = cw(ch), cx = x + w / 2; x += w + track;
      const e = ease.out(clamp((t - t0) / 0.3));
      const group = i < 3 ? 0 : i < 7 ? 1 : 2;
      const pulse = group < 2 ? 1 + 0.1 * hit(t, pulls[group], 7) * (t >= pulls[group] ? 1 : 0) : 1;
      // 「かえれ かえれ」：牌堆落进回收站时碎成光点、被吸进去；「せんのわたし」最后才散
      const dis = group < 2 ? clamp((t - (T.land + 0.02 + i * 0.025)) / 0.45) : clamp((t - (30.44 + (i - 8) * 0.02)) / 0.18);
      const fresh = hit(t, t0 + 0.05, 6);
      lyricChar(ctx, ch, cx, 940, size, e, dis, { scale: pulse, color: fresh > 0.4 && t >= t0 ? '#f3c7cf' : PAL.bone });
      if (group < 2) { const [hx, hy] = toHud(TRASH[0], TRASH[1] + 30); sparks(ctx, ch, cx, 940, size, dis, hx, hy, 700 + i); }
      k++;
    });
    // 字下一道暗红细线：随演唱从左往右走
    const sung = CHORUS.filter(([, t0]) => t >= t0).length / n;
    const lw = total * ease.out(sung) * band;
    ctx.fillStyle = 'rgba(165,38,64,0.9)'; ctx.fillRect(960 - total / 2, 940 + size * 0.68, lw, 2);
  }
  // せんのわたし：拖拽标签 → 回收站通知
}
function drawBadge(ctx, t) {
  // 拖拽角标 → 回收站通知（只写数量，不重复歌词）
  if (t > T.grab - 0.05 && t < 30.5) {
    let x, y, toast = 0;
    if (t < T.release) { const p = carry(Math.max(t, T.grab)); x = p[0] + 34; y = p[1] + 40; }
    else { toast = ease.inOut(clamp((t - T.release) / 0.25)); const p = carry(T.release); x = lerp(p[0] + 34, TRASH[0] + 172, toast); y = lerp(p[1] + 40, TRASH[1] - 22, toast); }
    const a = clamp((t - T.grab + 0.05) / 0.12) * (1 - tween(t, 30.3, 30.5));
    const head = toast > 0.5 ? `已移到回收站 · ${selN()} 项` : `移动 ${selN()} 项`;
    ctx.save(); ctx.globalAlpha *= a; ctx.font = `500 14px ${FONT.ui}`;
    const w = ctx.measureText(head).width + 26, h = 30;
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
    ctx.fillStyle = 'rgba(17,21,20,0.94)'; UI.rr(ctx, x, y, w, h, 15); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = toast > 0.5 ? 'rgba(165,38,64,0.85)' : 'rgba(238,228,217,0.2)'; ctx.lineWidth = 1; UI.rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 15); ctx.stroke();
    ctx.fillStyle = PAL.text; ctx.textBaseline = 'middle'; ctx.fillText(head, x + 13, y + h / 2 + 0.5);
    ctx.restore();
  }
}

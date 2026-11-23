// 镜头时间轴：t → 这一帧的全部状态（屏幕内容、相机、光学层、破屏层、后期）
// 每个段落都是上一段的因果延续：光标操作 → 界面响应 → 角色/画面变化
import { PAL, CUE, OS, WORDS, FONT } from './config.js';
import { clamp, lerp, ease, tween, hit, keys, noise1, inv } from './util.js';
import * as UI from './ui.js';
import { sceneV2, V2 } from './v2.js';
import { sceneOpen, OPEN } from './open.js';
import { sceneS3, S3 } from './s3.js';
import { sceneS5, S5 } from './s5.js';
import { sceneLate, LATE } from './late.js';

// 主窗口（Atelier）布局：全片的版式锚点
export const WIN = { x: 24, y: 128, w: 1872, h: 896 };
export const PANEL_W = 260, TL_H = 120;
// 文档视口（由 Atelier 布局推导）
export function docRect(win = WIN) {
  const cx = win.x + 47, cw = win.w - 47 - PANEL_W;
  const vy = win.y + 37 + 67 + 30, vh = win.h - 37 - 67 - 24 - TL_H - 30;
  const dh = vh - 24, dw = dh * 16 / 9;
  return { x: cx + (cw - dw) / 2, y: vy + 12, w: dw, h: dh, vx: cx, vy, vw: cw, vh };
}

// 立绘在文档中的摆放：reach 图里中指指尖的位置（相对图像 0-1，按抠像后尺寸标定）
export const REACH_TIP = [0.158, 0.418];

// ---------- 各段落 ----------
// 段落表：[开始, 结束, 名称]（第二步会补全全部段落；当前实现关键静帧所在段）
export const SECTIONS = [
  [0, 12.41, '开机 · 打开文件'],
  [12.41, 21.2, '一份温暖：光标触到她的指尖'],
  [21.2, 39.83, '复制 · 散作千份 / 框选召回'],
  [39.83, 41.35, '静默：她第一次看见光标'],
  [41.35, 79.77, '第一次爆发：破屏'],
  [79.77, 82.44, '急停：屏幕休眠'],
  [82.44, 99.73, '唤醒：逐个点亮灯火'],
  [99.73, 105.92, '静默 · 青空の下で'],
  [105.92, 119.56, '最终爆发：在玻璃上相遇'],
];

export function frame(t, A) {
  const F = {
    t,
    cam: { pos: [0, 0, 0.6274], target: [0, 0, 0], fov: 30, over: 1.0 },
    optics: { amt: 0.22, row: 0.5, vig: 0.22 },
    glass: 0.8,
    lens: { ca: 0.0015, vig: 0.32, grain: 0.03, expo: 1.08, flash: 0, lift: [0, 0, 0] },
    bloom: { strength: 0.32, radius: 0.55, threshold: 0.84 },
    light: { color: '#cfd8d4', intensity: 1.6 },
    screen: null,
    breakout: null,
  };
  if (t < OPEN.to) { sceneOpen(t, F, A, { capture, WIN, docRect, PANEL_W, TL_H }); return F; }
  if (t >= S3.from && t < S3.to) { sceneS3(t, F, A, { capture }); return F; }
  if (t >= S5.from && t < S5.to) { sceneS5(t, F, A, { capture }); return F; }
  if (t >= LATE.from) { sceneLate(t, F, A, { capture }); return F; }
  if (t >= V2.from && t < V2.to) { sceneV2(t, F, A, capture); return F; }
  if (t < 30.6) sceneWarmth(t, F, A);
  else if (t < CUE.silence1[0]) sceneAssemble(t, F, A);
  else if (t < CUE.drop1) sceneSilence(t, F, A);
  else if (t < CUE.drop2) sceneBreak(t, F, A);
  else sceneFinal(t, F, A);
  return F;
}

// 录屏视角：相机正对屏幕；over 为放大倍数，(fx,fy) 为放大中心（逻辑像素）
export function capture(F, over, fx = 960, fy = 540, yaw = 0, pitch = 0) {
  const SW = 0.5977, SH = 0.3362;
  const d = (SH / 2) / Math.tan((F.cam.fov / 2) * Math.PI / 180) / over;
  const tx = (fx / 1920 - 0.5) * SW, ty = (0.5 - fy / 1080) * SH;
  F.cam.pos = [tx + Math.sin(yaw) * d, ty + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d];
  F.cam.target = [tx, ty, 0];
}

// 文档里的“她”：在纸面上绘制立绘，并返回指尖的屏幕坐标
function drawCharInDoc(ctx, A, img, r, { scale = 1.5, ox = 0.58, oy = -0.04, alpha = 1 } = {}) {
  const h = r.h * scale, w = h * img.width / img.height;
  const x = r.x + r.w * ox - w / 2, y = r.y + r.h * oy;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.drawImage(img, x, y, w, h); ctx.restore();
  return { x, y, w, h, tip: [x + REACH_TIP[0] * w, y + REACH_TIP[1] * h] };
}

function docBackground(ctx, r, mood = 0) {
  const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
  g.addColorStop(0, UI.mix('#2a3331', '#1a1012', mood));
  g.addColorStop(1, UI.mix('#3c4640', '#2a1418', mood));
  ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
  // 纸面纤维：固定种子的细微纹理
  ctx.save(); ctx.globalAlpha = 0.05; ctx.fillStyle = PAL.bone;
  for (let i = 0; i < 260; i++) { const a = (i * 7919) % 997 / 997, b = (i * 104729) % 991 / 991; ctx.fillRect(r.x + a * r.w, r.y + b * r.h, 1, 1); }
  ctx.restore();
}

// ---------- 0:12–0:39 一份温暖：光标触到她的指尖 ----------
function sceneWarmth(t, F, A) {
  const r = docRect();
  const cr = charRectInDoc(A, r);
  const tipPos = [cr.x + REACH_TIP[0] * cr.w, cr.y + REACH_TIP[1] * cr.h];
  const touchT = 15.62; // 「ぬくもり」唱出的瞬间，光标触到指尖
  const st = baseScreen(t, A, {
    tool: 'move',
    status: t > touchT ? '已连接：光标 ↔ 璇儿' : '就绪',
    history: ['打开 璇儿_せんのわたし.sora', '新建图层 “光标 · 你”', '移动', '移动'],
    canvas: (ctx) => {
      docBackground(ctx, r);
      const info = drawCharInDoc(ctx, A, A.img.reach, r);
      // 接触的温度：暖色柔光从指尖扩散（只在触碰后）
      const w = tween(t, touchT, touchT + 1.6, ease.out) * (1 - tween(t, 20.5, 22, ease.inOut) * 0.7);
      if (w > 0) {
        const [x, y] = info.tip;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 120 + 60 * w);
        g.addColorStop(0, `rgba(255,213,154,${0.5 * w})`); g.addColorStop(0.4, `rgba(255,190,140,${0.16 * w})`); g.addColorStop(1, 'rgba(255,190,140,0)');
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - 200, y - 200, 400, 400); ctx.restore();
      }
    },
  });
  // 光标：从左侧缓慢靠近，指尖处停住；触碰时轻按一下
  const approach = tween(t, 12.6, touchT, ease.inOut);
  st.cursorFn = () => {
    const [tx, ty] = tipPos;
    const breath = noise1(t * 0.7, 3) * 2;
    const x = lerp(tx - 420, tx - 2, approach) + (t > touchT ? breath * 0.3 : breath);
    const y = lerp(ty + 180, ty - 1, approach) + (t > touchT ? 0 : noise1(t * 0.6, 9) * 2);
    return { x, y, type: 'arrow', s: 1.3, t, press: hit(t, touchT, 9), glow: tween(t, touchT, touchT + 0.4) * (1 - tween(t, 20.5, 22)), ripples: [{ t0: touchT, x: tx, y: ty, color: PAL.warm }] };
  };
  F.screen = st;
  // 相机：录屏视角，随段落极缓推向接触点
  const push = tween(t, 12.4, 21, ease.inOut);
  capture(F, lerp(1.0, 1.035, push), lerp(960, 950, push), 540);
  F.optics = { amt: 0.18, row: 0.45, vig: 0.1 };
  F.lens.expo = 1.2; F.lens.vig = 0.2;
}

// ---------- 0:30.6–0:39.83 拆成图层 → 合而为一 → 闇をひらけ → かえれ ----------
// 因果链：光标拖拽旋转 3D 图层视图 → 她被拆成线稿/平涂/光影；Ctrl+E 合并 → 她重新完整；
// 文字工具打出「闇」→ 「門」被推开，「音」的光照到她；打出「かえれ」→ 文字图层被连续复制成“千”
function sceneAssemble(t, F, A) {
  const r = docRect();
  const cr = charRectInDoc(A, r);
  const rel = { x: cr.x - r.vx, y: cr.y - r.vy, w: cr.w, h: cr.h };
  const [h1, h2] = [CUE.triplet1[1], CUE.triplet1[2]];
  const M = WORDS.merge;
  // ---- 3D 图层视图参数 ----
  const sp = (a, d = 0.9) => ease.spring(clamp((t - a) / d), 2.6, 6);
  let explode = 0.42 * sp(h1) + 0.58 * sp(h2);
  let yaw = -0.62 * sp(h1, 1.1) - 0.36 * sp(h2, 1.4) - 0.08 * clamp((t - h2) / 2);
  let pitch = 0.2 * sp(h1, 1.1) + 0.08 * sp(h2, 1.4);
  let dolly = 1 + 0.22 * sp(h1, 1.1) + 0.12 * sp(h2, 1.4);
  // 「ひとつになれ」：在「な」处收拢落定（先慢后快，落点带一次小回弹）
  const mk = clamp((t - WORDS.hitotsu[0][0]) / (M - WORDS.hitotsu[0][0]));
  const pull = t < M ? Math.pow(mk, 2.4) : 1 + 0.05 * Math.sin((t - M) * 26) * Math.exp(-(t - M) * 9);
  explode *= 1 - Math.min(1, pull); yaw *= 1 - ease.inOut(mk); pitch *= 1 - ease.inOut(mk); dolly = lerp(dolly, 1, ease.inOut(mk));
  const in3d = t >= h1 - 0.02 && t < M + 0.25;
  const orig = t < h1 ? 1 : t < M ? 0 : clamp((t - M) / 0.12);
  // 文字图层：かえれ かえれ / せんのわたし
  const typed = (a, b, str) => str.slice(0, Math.max(0, Math.min(str.length, Math.floor((t - a) / ((b - a) / str.length)) + 1)));
  const k2 = WORDS.kaere2;
  const kaereStr = t < k2[0][0] ? '' : t < k2[1][0] ? 'かえれ' : 'かえれ　かえれ';
  const senStr = t < WORDS.sen2[0] ? '' : typed(WORDS.sen2[0], WORDS.sen2[1], WORDS.sen2[2]);
  const textA = Math.max(0, 1 - clamp((t - M + 0.15) / 0.2));
  const texts = [
    kaereStr && { str: kaereStr, x: rel.x + rel.w * 0.05, y: rel.y + rel.h * 0.26, size: 150, scale: 0.42, alpha: textA, color: PAL.bone, z: 1.7 },
    senStr && { str: senStr, x: rel.x + rel.w * 0.62, y: rel.y + rel.h * 0.78, size: 150, scale: 0.46, alpha: textA, color: PAL.pink, z: 2.2 },
  ];
  // ---- 闇をひらけ ----
  const yamiOn = t >= WORDS.yami;
  const open = ease.out(clamp((t - WORDS.hirake[0]) / (WORDS.hirake[1] - WORDS.hirake[0] + 0.3)));
  const dark = t < WORDS.yami ? 0 : Math.min(1, (t - WORDS.yami) / 0.12) * (1 - 0.55 * open) * (1 - clamp((t - 37.82) / 0.35));
  // ---- かえれ×2：逐字打出，文字图层被复制成“千” ----
  const k4 = WORDS.kaere4.filter(([w]) => t >= w);
  const status = in3d ? '3D 图层视图 · 拖动以旋转' : t < WORDS.yami ? '已合并：璇儿' : t < 37.82 ? '文字工具' : `复制图层 × ${Math.min(999, Math.round(Math.pow(2, k4.length * 1.65)))}`;
  const layers = in3d ? [
    { name: '歌词 · せんのわたし', kind: 'text', meta: 'T' }, { name: '歌词 · かえれ', kind: 'text', meta: 'T' },
    { name: '线稿', kind: 'char', active: true }, { name: '高光', kind: 'char' }, { name: '阴影', kind: 'char' }, { name: '平涂', kind: 'char' },
  ] : t < WORDS.yami ? [{ name: '光标 · 你', kind: 'cursor' }, { name: '璇儿（合并）', kind: 'char', active: true }, { name: '纸张', kind: 'paper' }]
    : t < 37.82 ? [{ name: '闇', kind: 'text', meta: 'T', active: true }, { name: '璇儿（合并）', kind: 'char' }, { name: '纸张', kind: 'paper' }]
      : [...Array.from({ length: Math.min(5, k4.length) }, (_, i) => ({ name: `かえれ 副本 ${Math.round(Math.pow(2, (k4.length - i) * 1.65))}`, kind: 'text', meta: 'T', active: i === 0 })), { name: '璇儿（合并）', kind: 'char' }];

  const st = baseScreen(t, A, {
    tool: in3d ? 'hand' : t >= WORDS.yami ? 'text' : 'move', status, layers,
    history: in3d ? ['打开', '拆分为绘画图层', '3D 图层视图', '旋转视图'] : ['3D 图层视图', '合并图层', ...(t >= WORDS.yami ? ['文字 “闇”'] : []), ...(t >= 37.82 ? ['复制图层'] : [])],
    canvas: (ctx) => {
      docBackground(ctx, r, dark * 0.3);
      const viewerState = { rect: rel, explode, yaw, pitch, dolly, orig, layerAlpha: t < h1 ? 0 : 1, texts, frames: in3d ? Math.min(1, (t - h1) / 0.3) * (1 - mk) : 0, active: 'line' };
      if (t < M + 0.4) {
        const cv = A.viewer.render(viewerState);
        ctx.drawImage(cv, r.vx, r.vy, r.vw, r.vh);
      } else {
        // 合并后的 2D 画布：她被光照亮的程度由「闇」决定；打字段压暗让文字成为主角
        const typeDim = t >= 37.82 ? 0.62 * ease.out(clamp((t - 37.82) / 0.2)) : 0;
        drawLit(ctx, A.img.reach, cr, Math.max(dark, typeDim), t >= 37.82 ? 0 : open, r);
      }
      // 合并瞬间：一次白闪
      const fl = hit(t, M, 10);
      if (fl > 0.01) { ctx.fillStyle = `rgba(255,248,240,${0.55 * fl})`; ctx.fillRect(r.x, r.y, r.w, r.h); }
      if (yamiOn && t < 38.2) drawYami(ctx, r, t, open);
      if (t >= 37.82) drawKaere(ctx, r, t, k4);
    },
  });
  // 光标：3D 视图中是“抓手”，按住拖动旋转；合并后回到箭头；文字段是 I 形
  st.cursorFn = () => {
    if (in3d) {
      const drag = t >= h1 ? clamp((t - h1) / 2.4) : 0;
      return { x: r.vx + r.vw * 0.62 - 260 * ease.inOut(drag) + noise1(t, 2) * 2, y: r.vy + r.vh * 0.55 + 30 * ease.inOut(drag), type: t >= h1 && t < M ? 'grab' : 'arrow', s: 1.3, t, ripples: [{ t0: h1, x: r.vx + r.vw * 0.62, y: r.vy + r.vh * 0.55 }, { t0: h2, x: r.vx + r.vw * 0.5, y: r.vy + r.vh * 0.6 }] };
    }
    if (t < WORDS.yami) return { x: r.x + r.w * 0.3, y: r.y + r.h * 0.5, type: 'arrow', s: 1.3, t };
    return { x: r.x + r.w * 0.5 + 300, y: r.y + r.h * 0.5 + 20, type: 'text', s: 1.4, t };
  };
  st.keys = [
    { t0: h1, label: ['Ctrl', 'Shift', 'L'], note: '拆分为绘画图层' },
    { t0: M - 0.05, label: ['Ctrl', 'E'], note: '合并图层' },
    { t0: WORDS.yami - 0.1, label: ['T'], note: '文字工具' },
    ...WORDS.kaere4.map(([w, ch]) => ({ t0: w, label: [ch], note: '' })),
  ];
  st.captionAlpha = 1;
  F.screen = st;
  // 相机：录屏视角，随段落轻推；合并瞬间轻微冲击
  const push = tween(t, 30.6, 39.8, ease.inOut);
  capture(F, lerp(1.0, 1.06, push) + 0.025 * hit(t, M, 7) + 0.02 * hit(t, h1, 8) + 0.02 * hit(t, h2, 8), 960, 545);
  F.optics = { amt: 0.18, row: 0.45, vig: 0.1 };
  F.lens.expo = 1.2; F.lens.vig = 0.2 + 0.25 * dark;
  F.lens.ca = 0.0015 + 0.004 * (hit(t, h1, 6) + hit(t, h2, 6) + hit(t, M, 6));
  F.bloom.strength = 0.32 + 0.4 * open * (t < 38 ? 1 : 0);
}

// 合并后的她：在「闇」中被压暗，被门缝里的光照亮
function drawLit(ctx, img, cr, dark, open, r) {
  const c = drawLit.c || (drawLit.c = document.createElement('canvas'));
  c.width = Math.ceil(r.w); c.height = Math.ceil(r.h);
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.drawImage(img, cr.x - r.x, cr.y - r.y, cr.w, cr.h);
  if (dark > 0) {
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(8,10,10,${0.82 * dark})`; g.fillRect(0, 0, c.width, c.height);
    // 门缝光：一道竖直的暖光带，宽度随门打开而增加
    const cx = c.width / 2, w = 40 + 520 * open;
    const lg = g.createLinearGradient(cx - w, 0, cx + w, 0);
    lg.addColorStop(0, 'rgba(255,220,170,0)'); lg.addColorStop(0.5, `rgba(255,226,180,${0.5 * open})`); lg.addColorStop(1, 'rgba(255,220,170,0)');
    g.fillStyle = lg; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-over';
  }
  ctx.drawImage(c, r.x, r.y);
}

// 「闇」= 「門」+「音」。唱到「ひらけ」时，門的左右两扇向外推开，露出发光的「音」
function drawYami(ctx, r, t, open) {
  const cx = r.x + r.w / 2, cy = r.y + r.h * 0.5;
  const size = r.h * 0.86;
  const pop = 1 + 0.08 * hit(t, WORDS.yami, 14);
  const fade = 1 - clamp((t - 37.82) / 0.35);
  ctx.save();
  ctx.globalAlpha *= fade;
  ctx.translate(cx, cy); ctx.scale(pop, pop);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${size}px ${FONT.lyric}`;
  if (open <= 0) {
    ctx.fillStyle = PAL.bone; ctx.fillText('闇', 0, 0);
  } else {
    // 門：从中缝切成左右两扇，各自外移
    const dx = open * size * 0.42;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * dx, 0);
      ctx.beginPath(); ctx.rect(side < 0 ? -size : 0, -size, size, size * 2); ctx.clip();
      ctx.fillStyle = PAL.bone; ctx.fillText('門', 0, 0);
      ctx.restore();
    }
    // 音：在門内，发光
    ctx.save();
    ctx.font = `800 ${size * 0.5}px ${FONT.lyric}`;
    ctx.shadowColor = `rgba(255,213,154,${0.9 * open})`; ctx.shadowBlur = 60 * open;
    ctx.fillStyle = UI.mix(PAL.bone, PAL.warm, open);
    ctx.fillText('音', 0, size * 0.12);
    ctx.restore();
  }
  // 「を」：小号，落在右下
  if (t >= WORDS.wo) { ctx.font = `600 ${size * 0.16}px ${FONT.lyric}`; ctx.fillStyle = PAL.textDim; ctx.fillText('を', size * 0.62, size * 0.36); }
  ctx.restore();
}

// 「かえれ かえれ」：逐字打出；每打一个字，文字图层被复制一次，副本沿对角线层层错开——“千个我”
function drawKaere(ctx, r, t, k4) {
  ctx.save();
  ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
  const n = k4.length;
  const str = k4.map(([, ch]) => ch).join('').replace(/(かえれ)(か)/, '$1　$2');
  const size = 170;
  ctx.font = `800 ${size}px ${FONT.lyric}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const copies = Math.min(48, Math.round(Math.pow(2, n * 0.9)));
  const last = k4.length ? k4[k4.length - 1][0] : t;
  for (let i = copies - 1; i >= 0; i--) {
    const sp2 = ease.out(clamp((t - last) / 0.25));
    const ox = (i * 30) * (0.6 + 0.4 * sp2), oy = (i * 17) * (0.6 + 0.4 * sp2);
    ctx.fillStyle = i === 0 ? PAL.bone : `rgba(209,156,159,${Math.max(0.05, 0.42 - i * 0.009)})`;
    if (i === 0) { ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 24; } else ctx.shadowColor = 'transparent';
    ctx.fillText(str, r.x + r.w / 2 - ox + copies * 6, r.y + r.h * 0.48 - oy + copies * 3.5);
  }
  // 光标插入符
  if (Math.floor(t * 2.4) % 2 === 0) { const w = ctx.measureText(str).width; ctx.fillStyle = PAL.red; ctx.fillRect(r.x + r.w / 2 + w / 2 + copies * 6 + 8, r.y + r.h * 0.48 - size * 0.45 + copies * 3.5, 4, size * 0.9); }
  ctx.restore();
}

// ---------- 0:39.83–0:41.35 静默：她第一次看见光标 ----------
function sceneSilence(t, F, A) {
  const r = docRect();
  const k = tween(t, CUE.silence1[0], CUE.drop1, ease.out);
  const img0 = A.img.lookup, eh = r.h * 1.9, ew = eh * img0.width / img0.height;
  const eye = [r.x + r.w * 0.5, r.y - r.h * 0.12 + eh * 0.42];
  const st = baseScreen(t, A, {
    tool: 'move', zoom: 300,
    status: '等待输入…',
    dimOthers: 0.72,
    canvas: (ctx) => {
      docBackground(ctx, r, 0.25);
      // 文档放大 300%：只剩她的脸与目光
      const img = A.img.lookup;
      const h = r.h * 1.9, w = h * img.width / img.height;
      const x = r.x + r.w * 0.5 - w / 2, y = r.y - r.h * 0.12;
      ctx.drawImage(img, x, y, w, h);
    },
  });
  // 光标悬停在她视线上方：忙碌指示（头饰圆球）缓慢旋转——等待、呼吸
  st.cursorFn = () => ({ x: eye[0] - 150 + noise1(t * 2, 4) * 1.2, y: eye[1] - 150 + Math.sin(t * Math.PI * 1.2) * 3, type: 'busy', s: 1.5, t });
  F.screen = st;
  // 相机贴近屏幕并侧转：摩尔纹在近距离斜视下浮现
  capture(F, lerp(1.9, 2.15, k), eye[0] - 40, eye[1] - 60, lerp(0.2, 0.24, k), lerp(-0.04, -0.035, k));
  F.optics = { amt: 0.3, row: 0.5, vig: 0.12 };
  F.screen.captionAlpha = 0; F.hud = true;   // 推近后屏幕字幕出画，改由镜头前字幕承接
  F.glass = 1.1;
  F.lens.vig = 0.45; F.lens.expo = 1.12; F.lens.ca = 0.0026;
  F.bloom.strength = 0.22;
}

// ---------- 0:41.35 第一次爆发：她伸手穿出玻璃 ----------
function sceneBreak(t, F, A) {
  const r = docRect();
  const k0 = CUE.drop1;
  const st = baseScreen(t, A, {
    tool: 'move', zoom: 100, status: '⚠ 图层越界：璇儿',
    shake: hit(t, k0, 5) * 10,
    canvas: (ctx) => { docBackground(ctx, r, 0.7); },
  });
  st.cursorFn = () => {
    // 光标被她的手推开：沿反方向弹出后回稳
    const p = ease.spring(clamp((t - k0) / 1.2));
    return { x: lerp(r.x + r.w * 0.3, r.x + r.w * 0.1, p), y: lerp(r.y + r.h * 0.4, r.y + r.h * 0.62, p), type: 'arrow', s: 1.3, t, ripples: [{ t0: k0, x: r.x + r.w * 0.3, y: r.y + r.h * 0.4 }] };
  };
  F.screen = st;
  // 破屏层：立绘作为可隆起的网格，身体留在光学层之后，手穿过玻璃
  const pop = ease.spring(clamp((t - k0) / 0.9), 2.2, 5.5);
  const cr = charRectInDoc(A, r);
  F.breakout = { kind: 'reach', rect: cr, clip: [r.x, r.y, r.x + r.w, r.y + r.h], pop, depth: 0.11, shards: t >= k0 ? (t - k0) : -1,
    crack: { x: cr.x + 0.25 * cr.w, y: cr.y + 0.55 * cr.h, k: clamp((t - k0) / 0.22) } };
  // 相机：从录屏视角猛然切到贴近玻璃的侧面视角（爆发第一帧完成），随后缓慢后退
  F.cam.fov = 42;
  const orbit = tween(t, k0, k0 + 6, ease.out);
  F.cam.pos = [lerp(0.25, 0.3, orbit), lerp(0.0, 0.02, orbit), lerp(0.3, 0.36, orbit)];
  F.cam.target = [lerp(-0.05, -0.04, orbit), lerp(0.0, 0.0, orbit), 0.035];
  F.screen.captionAlpha = 0; F.hud = true;
  F.optics = { amt: 0.3, row: 0.55, vig: 0.15 };
  F.glass = 1.0;
  F.lens.flash = hit(t, k0, 14) * 0.55;
  F.lens.ca = 0.0016 + hit(t, k0, 4) * 0.012;
  F.lens.vig = 0.42; F.lens.expo = 1.15;
  F.lens.lift = [0.012, 0.0, 0.004];
  F.bloom.strength = 0.4 + hit(t, k0, 3) * 0.6;
  F.light = { color: '#e6c8c8', intensity: 2.4 };
}

// ---------- 1:45.92 最终爆发：在玻璃上相遇 ----------
function sceneFinal(t, F, A) {
  const k0 = CUE.drop2;
  const st = baseScreen(t, A, { sky: 1, noApp: true });
  st.cursorFn = () => ({ hidden: true });
  st.worlds = true;
  F.screen = st;
  const r = { x: 560, y: 150, w: 980, h: 551 };
  const pop = ease.spring(clamp((t - k0) / 1.1), 2, 5);
  F.breakout = { kind: 'final', rect: { x: 760, y: 130, w: 640, h: 982 }, clip: [0, 0, 1920, 1080], pop, depth: 0.12, fly: t - k0 };
  const orbit = tween(t, k0, k0 + 8, ease.out);
  F.cam.fov = 36;
  F.cam.pos = [lerp(-0.2, -0.17, orbit), lerp(0.035, 0.045, orbit), lerp(0.4, 0.44, orbit)];
  F.cam.target = [-0.01, 0.0, 0.07];
  F.screen.captionAlpha = 0; F.hud = true;
  F.optics = { amt: 0.14, row: 0.4, vig: 0.12 };
  F.glass = 0.9;
  F.lens.flash = hit(t, k0, 12) * 0.7;
  F.lens.ca = 0.0016 + hit(t, k0, 4) * 0.01;
  F.lens.vig = 0.38; F.lens.expo = 1.1;
  F.bloom = { strength: 0.42, radius: 0.6, threshold: 0.9 };
  F.light = { color: '#bfe6f0', intensity: 3.2 };
}

export function charRectInDoc(A, r) {
  const img = A.img.reach, h = r.h * 1.5, w = h * img.width / img.height;
  return { x: r.x + r.w * 0.58 - w / 2, y: r.y + r.h * -0.04, w, h };
}

// ---------- 屏幕：每帧的完整桌面 ----------
function baseScreen(t, A, o) {
  return {
    t, envelope: A.envelope, thumb: A.img.lookup, panelW: PANEL_W, ownCursor: true, ...o,
    draw(ctx, cur) {
      UI.wallpaper(ctx, this);
      if (this.worlds) drawWorldWindows(ctx, this);
      if (!this.noApp) {
        ctx.save();
        if (this.shake) ctx.translate(Math.sin(t * 90) * this.shake, Math.cos(t * 70) * this.shake * 0.6);
        UI.windowFrame(ctx, { ...WIN, title: `${OS.app} — ${OS.file}`, focus: true, icon: 'orb' }, (c, x, y, w, h) => {
          UI.atelier(c, x, y, w, h, { ...this, cursor: cur, timelineH: TL_H });
        });
        ctx.restore();
      }
      if (this.dimOthers) {
        // 静默：除了文档以外全部压暗（像模态焦点）
        const r = docRect();
        ctx.save(); ctx.fillStyle = `rgba(6,8,8,${this.dimOthers})`;
        ctx.beginPath(); ctx.rect(0, 0, 1920, 1080); ctx.rect(r.x, r.y + r.h, r.w, -r.h); ctx.fill('evenodd'); ctx.restore();
      }
      UI.taskbar(ctx, { t, focusApp: this.noApp ? 'caption' : 'atelier', activeApps: ['atelier', 'caption'] });
      UI.caption(ctx, { t, captionAlpha: this.captionAlpha ?? 1 });
      if (this.keys) UI.keycast(ctx, t, this.keys);
      UI.cursor(ctx, cur);
    },
  };
}

// 青空下的世界窗口：每个窗口是一个个体抵达的世界，灯火被点亮
const WORLDS = [
  ['day', 120, 170, 360, 230], ['river', 300, 470, 380, 240], ['snow', 140, 760, 330, 210], ['field', 560, 690, 340, 220],
  ['dawn', 1450, 160, 360, 230], ['day', 1360, 470, 400, 250], ['lantern', 1500, 760, 320, 210], ['field', 980, 760, 330, 200],
];
function drawWorldWindows(ctx, st) {
  WORLDS.forEach(([kind, x, y, w, h], i) => {
    UI.windowFrame(ctx, { x, y, w, h, title: `世界 #${String(127 + i * 113).padStart(4, '0')}`, focus: false, icon: 'orb' }, (c, x2, y2, w2, h2) => UI.worldScene(c, x2, y2, w2, h2, ['day', 'field', 'dawn'][i % 3], 11 + i, 1, st.t));
  });
}
export { WORLDS };

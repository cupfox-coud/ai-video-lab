// 屏幕内容层：在 2D 画布上绘制拟真桌面系统、创作软件 Atelier、实时字幕与光标
// 坐标一律使用 1920×1080 的逻辑像素，画布以 SS 倍超采样
import { PAL, FONT, OS, LYRICS, CUE, DUR } from './config.js';
import { clamp, lerp, rng } from './util.js';

// ---------- 基础绘制 ----------
export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function txt(ctx, s, x, y, { font = FONT.ui, size = 13, weight = 400, color = PAL.text, align = 'left', base = 'middle', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.fillText(s, x, y);
  ctx.restore();
}
function line(ctx, x1, y1, x2, y2, color = PAL.line, w = 1) {
  ctx.strokeStyle = color; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
const fmt = (t) => {
  const m = Math.floor(t / 60), s = Math.floor(t % 60), f = Math.floor((t % 1) * 30);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
};

// ---------- 图标（统一 1.5px 线宽、20px 网格） ----------
export function icon(ctx, name, x, y, s = 20, color = PAL.text, lw = 1.5) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s / 20, s / 20);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw * 20 / s * (s / 20); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  switch (name) {
    case 'move': ctx.moveTo(10, 2); ctx.lineTo(10, 18); ctx.moveTo(2, 10); ctx.lineTo(18, 10); ctx.moveTo(7, 5); ctx.lineTo(10, 2); ctx.lineTo(13, 5); ctx.moveTo(7, 15); ctx.lineTo(10, 18); ctx.lineTo(13, 15); ctx.moveTo(5, 7); ctx.lineTo(2, 10); ctx.lineTo(5, 13); ctx.moveTo(15, 7); ctx.lineTo(18, 10); ctx.lineTo(15, 13); ctx.stroke(); break;
    case 'select': ctx.setLineDash([2.5, 2.5]); ctx.strokeRect(3, 4, 14, 12); ctx.setLineDash([]); break;
    case 'lasso': ctx.ellipse(10, 8, 7, 5, 0, 0, Math.PI * 2); ctx.moveTo(6, 12); ctx.quadraticCurveTo(4, 17, 8, 18); ctx.stroke(); break;
    case 'brush': ctx.moveTo(16, 3); ctx.lineTo(8, 11); ctx.stroke(); ctx.beginPath(); ctx.moveTo(8, 11); ctx.quadraticCurveTo(3, 11, 3, 17); ctx.quadraticCurveTo(9, 17, 9, 12); ctx.closePath(); ctx.fill(); break;
    case 'eraser': ctx.moveTo(4, 14); ctx.lineTo(11, 5); ctx.lineTo(17, 10); ctx.lineTo(11, 17); ctx.lineTo(6, 17); ctx.closePath(); ctx.moveTo(8, 9.5); ctx.lineTo(14, 14); ctx.stroke(); break;
    case 'fill': ctx.moveTo(4, 9); ctx.lineTo(10, 3); ctx.lineTo(16, 9); ctx.lineTo(10, 15); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(16.5, 15, 1.8, 0, 7); ctx.fill(); break;
    case 'text': ctx.moveTo(4, 4); ctx.lineTo(16, 4); ctx.moveTo(10, 4); ctx.lineTo(10, 17); ctx.moveTo(7.5, 17); ctx.lineTo(12.5, 17); ctx.stroke(); break;
    case 'hand': ctx.moveTo(6, 11); ctx.lineTo(6, 5); ctx.moveTo(9, 10); ctx.lineTo(9, 3); ctx.moveTo(12, 10); ctx.lineTo(12, 4); ctx.moveTo(15, 11); ctx.lineTo(15, 6); ctx.moveTo(6, 11); ctx.quadraticCurveTo(5, 18, 11, 18); ctx.quadraticCurveTo(15, 18, 15, 11); ctx.stroke(); break;
    case 'zoom': ctx.arc(8.5, 8.5, 5.5, 0, 7); ctx.moveTo(12.5, 12.5); ctx.lineTo(17, 17); ctx.stroke(); break;
    case 'eye': ctx.moveTo(2, 10); ctx.quadraticCurveTo(10, 2, 18, 10); ctx.quadraticCurveTo(10, 18, 2, 10); ctx.stroke(); ctx.beginPath(); ctx.arc(10, 10, 2.4, 0, 7); ctx.fill(); break;
    case 'folder': ctx.moveTo(2, 5); ctx.lineTo(8, 5); ctx.lineTo(10, 7); ctx.lineTo(18, 7); ctx.lineTo(18, 16); ctx.lineTo(2, 16); ctx.closePath(); ctx.stroke(); break;
    case 'min': ctx.moveTo(5, 10); ctx.lineTo(15, 10); ctx.stroke(); break;
    case 'max': ctx.strokeRect(5, 5, 10, 10); break;
    case 'close': ctx.moveTo(5, 5); ctx.lineTo(15, 15); ctx.moveTo(15, 5); ctx.lineTo(5, 15); ctx.stroke(); break;
    case 'wifi': ctx.arc(10, 16, 1.2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(10, 16, 5, -2.4, -0.74); ctx.stroke(); ctx.beginPath(); ctx.arc(10, 16, 9, -2.4, -0.74); ctx.stroke(); break;
    case 'vol': ctx.moveTo(3, 8); ctx.lineTo(6, 8); ctx.lineTo(10, 4); ctx.lineTo(10, 16); ctx.lineTo(6, 12); ctx.lineTo(3, 12); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(10, 10, 4, -0.9, 0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(10, 10, 7, -0.9, 0.9); ctx.stroke(); break;
    case 'search': ctx.arc(8.5, 8.5, 5, 0, 7); ctx.moveTo(12, 12); ctx.lineTo(16, 16); ctx.stroke(); break;
    case 'play': ctx.moveTo(6, 4); ctx.lineTo(16, 10); ctx.lineTo(6, 16); ctx.closePath(); ctx.fill(); break;
    case 'lock': ctx.strokeRect(5, 9, 10, 8); ctx.moveTo(7, 9); ctx.lineTo(7, 6); ctx.arc(10, 6, 3, Math.PI, 0); ctx.lineTo(13, 9); ctx.stroke(); break;
    case 'plus': ctx.moveTo(10, 4); ctx.lineTo(10, 16); ctx.moveTo(4, 10); ctx.lineTo(16, 10); ctx.stroke(); break;
    case 'caption': ctx.strokeRect(2.5, 4.5, 15, 11); ctx.moveTo(5.5, 10.5); ctx.lineTo(9, 10.5); ctx.moveTo(11, 10.5); ctx.lineTo(14.5, 10.5); ctx.moveTo(5.5, 13); ctx.lineTo(12, 13); ctx.stroke(); break;
  }
  ctx.restore();
}

// 母题：头饰圆球（红白交叉纹）。用作应用图标、忙碌光标、核心符号
export function orb(ctx, x, y, r, rot = 0, { alpha = 1, stroke = true } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  g.addColorStop(0, '#fbf6ef'); g.addColorStop(0.7, '#ecd9d3'); g.addColorStop(1, '#c9aaa6');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  ctx.rotate(rot);
  ctx.strokeStyle = PAL.red; ctx.lineWidth = r * 0.34; ctx.lineCap = 'butt';
  // 球面上的交叉带：用压扁的椭圆表达曲面
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.05, r * 0.32, Math.PI / 4, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.05, r * 0.32, -Math.PI / 4, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  if (stroke) { ctx.strokeStyle = 'rgba(20,25,24,0.55)'; ctx.lineWidth = Math.max(1, r * 0.08); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}

// ---------- 桌面 ----------
export function wallpaper(ctx, st) {
  const g = ctx.createLinearGradient(0, 0, 0, 1080);
  const sky = st.sky || 0; // 0：深夜石墨；1：青空
  g.addColorStop(0, mix('#1e2625', '#cfeef5', sky));
  g.addColorStop(0.55, mix('#192120', '#8cc9dd', sky));
  g.addColorStop(1, mix('#121716', '#3f8fb0', sky));
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080);
  // 设计网格：48px 细线，全片统一的版式网格在壁纸上可见
  ctx.save();
  ctx.globalAlpha = 0.045 * (1 - sky * 0.6);
  ctx.strokeStyle = PAL.bone; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= 1920; x += 48) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, 1080); }
  for (let y = 0; y <= 1080; y += 48) { ctx.moveTo(0, y + 0.5); ctx.lineTo(1920, y + 0.5); }
  ctx.stroke();
  ctx.restore();
  // 右下角大号母题线稿：头饰圆与交叉
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.strokeStyle = PAL.bone; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(1560, 760, 300, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(1560, 760, 312, 96, Math.PI / 4, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(1560, 760, 312, 96, -Math.PI / 4, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // 桌面图标
  const icons = [['璇儿', 'folder', 36, 36], ['回收站', 'trash', 36, 132]];
  for (const [label, kind, x, y] of icons) {
    ctx.save(); ctx.globalAlpha = 1 - sky * 0.3;
    if (kind === 'folder') {
      ctx.fillStyle = '#c9b48f'; rr(ctx, x + 14, y + 10, 46, 36, 4); ctx.fill();
      ctx.fillStyle = '#e2cfa8'; rr(ctx, x + 14, y + 17, 46, 30, 4); ctx.fill();
      orb(ctx, x + 47, y + 36, 7);
    } else {
      ctx.strokeStyle = PAL.textDim; ctx.lineWidth = 1.5; rr(ctx, x + 24, y + 12, 26, 32, 3); ctx.stroke(); line(ctx, x + 20, y + 12, x + 54, y + 12, PAL.textDim, 1.5);
    }
    txt(ctx, label, x + 37, y + 62, { size: 12, align: 'center', color: '#e7e0d6' });
    ctx.restore();
  }
}

export function taskbar(ctx, st) {
  const y = 1032;
  ctx.save();
  ctx.fillStyle = 'rgba(16,20,19,0.92)'; ctx.fillRect(0, y, 1920, 48);
  line(ctx, 0, y + 0.5, 1920, y + 0.5, 'rgba(238,228,217,0.08)');
  // 居中应用：开始、搜索、文件、Atelier（母题图标）、播放器、字幕
  const apps = ['start', 'search', 'folder', 'atelier', 'player', 'caption'];
  const x0 = 960 - apps.length * 24;
  apps.forEach((a, i) => {
    const cx = x0 + i * 48 + 24, cy = y + 24;
    const active = (st.activeApps || ['atelier', 'caption']).includes(a);
    if (a === (st.focusApp || 'atelier')) { ctx.fillStyle = 'rgba(238,228,217,0.08)'; rr(ctx, cx - 20, cy - 20, 40, 40, 6); ctx.fill(); }
    if (a === 'start') { ctx.fillStyle = PAL.bone; for (const [dx, dy] of [[-6, -6], [1, -6], [-6, 1], [1, 1]]) { rr(ctx, cx + dx, cy + dy, 5.5, 5.5, 1.2); ctx.fill(); } }
    else if (a === 'atelier') orb(ctx, cx, cy, 10, 0.2);
    else if (a === 'player') { ctx.fillStyle = PAL.sage; rr(ctx, cx - 10, cy - 10, 20, 20, 5); ctx.fill(); icon(ctx, 'play', cx - 6, cy - 6, 12, PAL.bone); }
    else icon(ctx, a === 'caption' ? 'caption' : a, cx - 10, cy - 10, 20, '#d8d0c4');
    if (active) { ctx.fillStyle = a === (st.focusApp || 'atelier') ? PAL.red : PAL.textDim; rr(ctx, cx - (a === (st.focusApp || 'atelier') ? 8 : 3), y + 42, a === (st.focusApp || 'atelier') ? 16 : 6, 3, 1.5); ctx.fill(); }
  });
  // 右侧托盘与时钟（时钟随片中时间走动）
  const mins = OS.clockStart[0] * 60 + OS.clockStart[1] + Math.floor((st.t || 0) / 60);
  const hh = String(Math.floor(mins / 60) % 24).padStart(2, '0'), mm = String(mins % 60).padStart(2, '0');
  icon(ctx, 'wifi', 1712, y + 14, 18, '#d8d0c4');
  icon(ctx, 'vol', 1740, y + 14, 18, '#d8d0c4');
  txt(ctx, st.clock || `${hh}:${mm}`, 1876, y + 17, { size: 12.5, align: 'right', color: st.clockHot ? '#ffd59a' : '#e7e0d6' });
  txt(ctx, st.date || OS.date, 1876, y + 33, { size: 11.5, align: 'right', color: PAL.textDim });
  ctx.restore();
}

// ---------- 窗口外框 ----------
// win: {x,y,w,h,title,focus,alpha,icon}
export function windowFrame(ctx, win, content) {
  const { x, y, w, h } = win;
  ctx.save();
  ctx.globalAlpha *= win.alpha ?? 1;
  // 投影：两层，近处硬、远处软
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 24;
  ctx.fillStyle = PAL.panel; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; ctx.fill();
  ctx.restore();
  ctx.save();
  rr(ctx, x, y, w, h, 10); ctx.clip();
  ctx.fillStyle = PAL.panel; ctx.fillRect(x, y, w, h);
  // 标题栏
  ctx.fillStyle = win.focus ? '#283130' : '#222927'; ctx.fillRect(x, y, w, 36);
  line(ctx, x, y + 36.5, x + w, y + 36.5, 'rgba(0,0,0,0.5)');
  if (win.icon === 'orb') orb(ctx, x + 22, y + 18, 8, 0.2); else if (win.icon) icon(ctx, win.icon, x + 13, y + 9, 18, PAL.textDim);
  txt(ctx, win.title, x + 40, y + 18.5, { size: 12.5, color: win.focus ? '#ddd5c9' : PAL.textDim });
  icon(ctx, 'min', x + w - 132, y + 8, 20, PAL.textDim, 1.2);
  icon(ctx, 'max', x + w - 86, y + 8, 20, PAL.textDim, 1.2);
  icon(ctx, 'close', x + w - 40, y + 8, 20, PAL.textDim, 1.2);
  content && content(ctx, x, y + 37, w, h - 37);
  ctx.restore();
  // 边框与聚焦描边（红色 1px 是全片“当前聚焦”的统一语言）
  ctx.strokeStyle = win.focus ? 'rgba(165,38,64,0.65)' : 'rgba(238,228,217,0.10)';
  ctx.lineWidth = 1; rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 10); ctx.stroke();
  ctx.restore();
}

// ---------- Atelier 创作软件 ----------
// doc: { draw(ctx, x, y, w, h) 在纸面上画内容, zoom, layer }
export function atelier(ctx, x, y, w, h, st) {
  const menus = ['文件', '编辑', '图像', '图层', '选择', '滤镜', '视图', '窗口', '帮助'];
  // 菜单栏
  ctx.fillStyle = '#252d2c'; ctx.fillRect(x, y, w, 30);
  menus.forEach((m, i) => txt(ctx, m, x + 16 + i * 52, y + 15.5, { size: 12.5, color: st.menuOpen === m ? PAL.bone : '#bfb7ab' }));
  line(ctx, x, y + 30.5, x + w, y + 30.5, 'rgba(0,0,0,0.45)');
  // 选项栏：随当前工具变化
  const oy = y + 31;
  ctx.fillStyle = '#20272600'; ctx.fillRect(x, oy, w, 36);
  const tool = st.tool || 'move';
  const opts = {
    move: ['自动选择  图层', '显示变换控件', '对齐  ▤ ▥ ▦'],
    brush: ['尺寸  12 px', '不透明度  100%', '流量  62%', '平滑  40%'],
    select: ['羽化  0 px', '样式  正常', '选择主体'],
  }[tool] || [];
  icon(ctx, tool, x + 14, oy + 8, 20, PAL.bone);
  opts.forEach((o, i) => txt(ctx, o, x + 56 + i * 150, oy + 18.5, { size: 12, color: '#a8a095' }));
  line(ctx, x, oy + 36.5, x + w, oy + 36.5, 'rgba(0,0,0,0.45)');
  // 左工具栏
  const ty = oy + 37, tbH = h - (ty - y) - 24;
  ctx.fillStyle = '#212827'; ctx.fillRect(x, ty, 46, tbH);
  ['move', 'select', 'lasso', 'brush', 'eraser', 'fill', 'text', 'hand', 'zoom'].forEach((tl, i) => {
    const iy = ty + 12 + i * 42;
    if (tl === tool) { ctx.fillStyle = 'rgba(238,228,217,0.09)'; rr(ctx, x + 6, iy - 6, 34, 34, 5); ctx.fill(); ctx.fillStyle = PAL.red; ctx.fillRect(x + 2, iy, 2, 22); }
    icon(ctx, tl, x + 13, iy + 1, 20, tl === tool ? PAL.bone : '#9a9389');
  });
  // 前景/背景色
  ctx.fillStyle = PAL.bone; ctx.fillRect(x + 18, ty + 12 + 9 * 42 + 18, 18, 18);
  ctx.fillStyle = PAL.red; ctx.fillRect(x + 10, ty + 12 + 9 * 42 + 10, 18, 18);
  line(ctx, x + 46.5, ty, x + 46.5, ty + tbH, 'rgba(0,0,0,0.45)');

  // 右侧面板
  const pw = st.panelW || 300, px = x + w - pw;
  ctx.fillStyle = '#212827'; ctx.fillRect(px, ty, pw, tbH);
  line(ctx, px - 0.5, ty, px - 0.5, ty + tbH, 'rgba(0,0,0,0.45)');
  panelHeader(ctx, px, ty, pw, '颜色');
  const sw = [['骨白', PAL.bone], ['灰绿', PAL.sage], ['柔粉', PAL.pink], ['暗红', PAL.red], ['石墨', PAL.graphite]];
  sw.forEach(([n, c], i) => {
    const sx = px + 16 + i * 55, sy = ty + 40;
    ctx.fillStyle = c; rr(ctx, sx, sy, 46, 46, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(238,228,217,0.15)'; ctx.lineWidth = 1; ctx.stroke();
    if (i === (st.swatch ?? 3)) { ctx.strokeStyle = PAL.bone; ctx.lineWidth = 2; rr(ctx, sx - 3, sy - 3, 52, 52, 7); ctx.stroke(); }
    txt(ctx, n, sx + 23, sy + 60, { size: 11, align: 'center', color: '#a8a095' });
    txt(ctx, c.slice(1).toUpperCase(), sx + 23, sy + 75, { size: 9.5, align: 'center', color: '#6f776f', font: FONT.mono });
  });
  const ly = ty + 136;
  panelHeader(ctx, px, ly, pw, '图层');
  const layers = st.layers || [
    { name: '光标 · 你', kind: 'cursor' },
    { name: '璇儿', kind: 'char', active: true },
    { name: '红缎带', kind: 'ribbon' },
    { name: '纸张', kind: 'paper' },
  ];
  layers.forEach((L, i) => {
    const ry = ly + 32 + i * 46;
    if (L.active) { ctx.fillStyle = 'rgba(165,38,64,0.22)'; ctx.fillRect(px, ry, pw, 46); ctx.fillStyle = PAL.red; ctx.fillRect(px, ry, 2, 46); }
    icon(ctx, 'eye', px + 12, ry + 13, 18, L.hidden ? '#4d544e' : '#a8a095');
    ctx.fillStyle = L.kind === 'paper' ? PAL.bone : '#2b3331'; rr(ctx, px + 42, ry + 7, 32, 32, 3); ctx.fill();
    if (L.kind === 'char' && st.thumb) ctx.drawImage(st.thumb, px + 42, ry + 7, 32, 32);
    if (L.kind === 'ribbon') { ctx.strokeStyle = PAL.red; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + 46, ry + 34); ctx.bezierCurveTo(px + 56, ry + 10, px + 62, ry + 34, px + 70, ry + 12); ctx.stroke(); }
    if (L.kind === 'cursor') drawArrow(ctx, px + 52, ry + 12, 0.62);
    txt(ctx, L.name, px + 86, ry + 23.5, { size: 12.5, color: L.active ? PAL.bone : '#bfb7ab' });
    txt(ctx, L.meta || (L.kind === 'cursor' ? '实时' : '100%'), px + pw - 14, ry + 23.5, { size: 11, align: 'right', color: '#6f776f', font: FONT.mono });
    line(ctx, px, ry + 46.5, px + pw, ry + 46.5, 'rgba(0,0,0,0.35)');
  });
  const hy = ly + 32 + layers.length * 46 + 14;
  panelHeader(ctx, px, hy, pw, '历史记录');
  (st.history || ['打开', '新建图层', '画笔', '画笔', '移动']).forEach((hs, i, arr) => {
    const ry = hy + 32 + i * 28;
    if (ry > ty + tbH - 30) return;
    txt(ctx, hs, px + 40, ry + 14, { size: 12, color: i === arr.length - 1 ? PAL.bone : '#8d958c' });
    if (i === arr.length - 1) { ctx.fillStyle = PAL.red; ctx.fillRect(px + 22, ry + 10, 8, 8); }
  });

  // 底部时间轴面板（就是这首歌本身的时间轴）
  const tlH = st.timelineH ?? 168;
  const cx = x + 47, cw = w - 47 - pw;
  const tly = ty + tbH - tlH;
  timeline(ctx, cx, tly, cw, tlH, st);

  // 画布视口
  const vy = ty, vh = tbH - tlH;
  ctx.save();
  ctx.beginPath(); ctx.rect(cx, vy, cw, vh); ctx.clip();
  ctx.fillStyle = '#1a201f'; ctx.fillRect(cx, vy, cw, vh);
  // 文档标签页
  ctx.fillStyle = '#252d2c'; ctx.fillRect(cx, vy, cw, 30);
  ctx.fillStyle = '#2e3735'; ctx.fillRect(cx, vy, 330, 30); ctx.fillStyle = PAL.red; ctx.fillRect(cx, vy, 330, 2);
  txt(ctx, `${OS.file} @ ${(st.zoom || 66.7).toFixed(1)}% (RGB/8)`, cx + 14, vy + 15.5, { size: 12, color: '#ddd5c9' });
  st.canvas && st.canvas(ctx, cx, vy + 30, cw, vh - 30);
  ctx.restore();

  // 状态栏
  const sy = y + h - 24;
  ctx.fillStyle = '#1d2322'; ctx.fillRect(x, sy, w, 24);
  line(ctx, x, sy + 0.5, x + w, sy + 0.5, 'rgba(0,0,0,0.5)');
  const cur = st.cursor || { x: 0, y: 0 };
  txt(ctx, `${(st.zoom || 66.7).toFixed(1)}%`, x + 14, sy + 12.5, { size: 11.5, font: FONT.mono, color: '#8d958c' });
  txt(ctx, '文档  3000 × 4500 px   300 dpi', x + 100, sy + 12.5, { size: 11.5, color: '#8d958c' });
  txt(ctx, `X ${String(Math.round(cur.docX ?? cur.x)).padStart(4, ' ')}   Y ${String(Math.round(cur.docY ?? cur.y)).padStart(4, ' ')}`, x + 380, sy + 12.5, { size: 11.5, font: FONT.mono, color: '#a8a095' });
  txt(ctx, st.status || '就绪', x + w - 14, sy + 12.5, { size: 11.5, align: 'right', color: '#8d958c' });
}

function panelHeader(ctx, x, y, w, title) {
  ctx.fillStyle = '#283130'; ctx.fillRect(x, y, w, 28);
  txt(ctx, title, x + 14, y + 14.5, { size: 12, weight: 600, color: '#cfc7bb' });
  icon(ctx, 'plus', x + w - 28, y + 6, 16, '#6f776f', 1.3);
  line(ctx, x, y + 28.5, x + w, y + 28.5, 'rgba(0,0,0,0.45)');
}

// 时间轴：音频波形、歌词轨、卡点标记、播放头
export function timeline(ctx, x, y, w, h, st) {
  ctx.fillStyle = '#1e2524'; ctx.fillRect(x, y, w, h);
  line(ctx, x, y + 0.5, x + w, y + 0.5, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = '#252d2c'; ctx.fillRect(x, y + 1, w, 26);
  txt(ctx, '时间轴', x + 14, y + 14, { size: 12, weight: 600, color: '#cfc7bb' });
  const t = st.t || 0;
  txt(ctx, fmt(t), x + 84, y + 14, { size: 12.5, font: FONT.mono, color: PAL.bone });
  txt(ctx, '30 fps', x + 176, y + 14, { size: 11, font: FONT.mono, color: '#6f776f' });
  const hx = x + 132, tw = w - 132 - 14;       // 轨道区
  const X = (s) => hx + (s / DUR) * tw;
  // 标尺
  for (let s = 0; s <= DUR; s += 5) {
    const xx = X(s), major = s % 15 === 0;
    line(ctx, xx + 0.5, y + 28, xx + 0.5, y + (major ? 40 : 34), 'rgba(238,228,217,0.25)');
    if (major) txt(ctx, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, xx + 4, y + 36, { size: 9.5, font: FONT.mono, color: '#6f776f' });
  }
  const body = h - 44, t1 = Math.round(body * 0.46), t2 = Math.round(body * 0.27), t3 = Math.round(body * 0.21);
  const tracks = [['BGM', y + 44, t1], ['歌词', y + 46 + t1, t2], ['标记', y + 48 + t1 + t2, t3]];
  for (const [n, ty2, th] of tracks) {
    ctx.fillStyle = '#232a29'; ctx.fillRect(x, ty2, 128, th);
    txt(ctx, n, x + 14, ty2 + th / 2 + 0.5, { size: 11.5, color: '#a8a095' });
    ctx.fillStyle = 'rgba(238,228,217,0.025)'; ctx.fillRect(hx, ty2, tw, th);
  }
  // 波形
  const env = st.envelope;
  if (env) {
    const [, ty2, th] = tracks[0];
    ctx.fillStyle = 'rgba(126,137,115,0.85)';
    const n = env.length;
    for (let i = 0; i < tw; i += 2) {
      const v = env[Math.floor((i / tw) * n)] || 0;
      const a = v * (th / 2 - 3);
      ctx.fillRect(hx + i, ty2 + th / 2 - a, 1.4, a * 2);
    }
    // 已播放部分着色
    ctx.save(); ctx.beginPath(); ctx.rect(hx, ty2, X(t) - hx, th); ctx.clip();
    ctx.fillStyle = 'rgba(238,228,217,0.9)';
    for (let i = 0; i < tw; i += 2) { const v = env[Math.floor((i / tw) * n)] || 0; const a = v * (th / 2 - 3); ctx.fillRect(hx + i, ty2 + th / 2 - a, 1.4, a * 2); }
    ctx.restore();
  }
  // 歌词片段
  for (const L of LYRICS) {
    const [, ty2, th] = tracks[1];
    const a = X(L.s), b = X(L.e), on = t >= L.s && t < L.e;
    ctx.fillStyle = on ? 'rgba(165,38,64,0.85)' : 'rgba(209,156,159,0.28)';
    rr(ctx, a, ty2 + 3, Math.max(2, b - a - 1), th - 6, 3); ctx.fill();
  }
  // 卡点标记：两次爆发为红色菱形
  for (const m of [CUE.drop1, CUE.drop2]) {
    const [, ty2, th] = tracks[2];
    const mx = X(m);
    ctx.fillStyle = PAL.red; ctx.beginPath(); ctx.moveTo(mx, ty2 + 4); ctx.lineTo(mx + 6, ty2 + th / 2); ctx.lineTo(mx, ty2 + th - 4); ctx.lineTo(mx - 6, ty2 + th / 2); ctx.closePath(); ctx.fill();
  }
  for (const [a, b] of [CUE.silence1, CUE.stop, CUE.silence2]) {
    const [, ty2, th] = tracks[2];
    ctx.strokeStyle = 'rgba(238,228,217,0.35)'; ctx.setLineDash([2, 2]); ctx.strokeRect(X(a), ty2 + 5, X(b) - X(a), th - 10); ctx.setLineDash([]);
  }
  // 播放头
  const px2 = X(t);
  ctx.fillStyle = PAL.red; ctx.fillRect(px2 - 0.75, y + 27, 1.5, h - 27);
  ctx.beginPath(); ctx.moveTo(px2 - 6, y + 27); ctx.lineTo(px2 + 6, y + 27); ctx.lineTo(px2, y + 35); ctx.closePath(); ctx.fill();
}

// ---------- 实时字幕（系统级功能，固定在屏幕顶部） ----------
export function caption(ctx, st) {
  const t = st.t;
  const L = LYRICS.find((l) => t >= l.s - 0.15 && t < l.e + 0.6);
  const a = st.captionAlpha ?? 1;
  if (a <= 0) return;
  if (!L && st.hud) return; // 镜头前 HUD：无唱词时不占画面
  const w = 1040, h = 92, x = 960 - w / 2, y = st.y ?? 22;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  ctx.fillStyle = 'rgba(17,21,20,0.88)'; rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(238,228,217,0.10)'; ctx.lineWidth = 1; rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 12); ctx.stroke();
  icon(ctx, 'caption', x + 18, y + 14, 16, PAL.textDim, 1.3);
  txt(ctx, '实时字幕 · 日语 → 中文', x + 42, y + 22.5, { size: 11.5, color: PAL.textDim });
  txt(ctx, 'せんのわたし', x + w - 18, y + 22.5, { size: 11.5, align: 'right', color: '#6f776f' });
  if (L) {
    const fadeIn = clamp((t - (L.s - 0.15)) / 0.25), fadeOut = clamp((L.e + 0.6 - t) / 0.4);
    const al = Math.min(fadeIn, fadeOut);
    // 逐字点亮：唱到的部分为骨白，未唱为暗灰
    const p = clamp((t - L.s) / (L.e - L.s));
    ctx.save();
    ctx.globalAlpha *= al;
    ctx.font = `600 31px ${FONT.lyric}`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(L.jp).width;
    const lx = 960 - tw / 2, ly = y + 54;
    ctx.fillStyle = '#5d655e'; ctx.fillText(L.jp, lx, ly);
    ctx.save(); ctx.beginPath(); ctx.rect(lx, ly - 24, tw * p, 48); ctx.clip();
    ctx.fillStyle = PAL.bone; ctx.fillText(L.jp, lx, ly);
    ctx.restore();
    txt(ctx, L.zh, 960, y + 78, { size: 13, align: 'center', color: '#9fa79d', font: FONT.cjk });
    ctx.restore();
  } else {
    // 无唱词：三点呼吸
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = `rgba(238,228,217,${0.25 + 0.35 * Math.max(0, Math.sin(t * 3 - i * 0.8))})`;
      ctx.beginPath(); ctx.arc(948 + i * 12, y + 58, 2.6, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

// ---------- 光标：全片核心媒介 ----------
// 箭头几何按 32px 设计；骨白填充、石墨描边、尖端一枚暗红像素点（“你”的标记）
export function drawArrow(ctx, x, y, s = 1, { alpha = 1, glow = 0 } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y); ctx.scale(s, s);
  const path = new Path2D('M0 0 L0 25 L6.2 19.4 L10.4 29 L14.6 27.2 L10.5 17.8 L18.6 17.8 Z');
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 6 / s; ctx.shadowOffsetY = 2 / s;
  ctx.fillStyle = PAL.bone; ctx.fill(path);
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#1a201f'; ctx.lineWidth = 1.4; ctx.lineJoin = 'round'; ctx.stroke(path);
  if (glow > 0) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 40);
    g.addColorStop(0, `rgba(255,213,154,${0.55 * glow})`); g.addColorStop(1, 'rgba(255,213,154,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(-40, -40, 80, 80);
  }
  ctx.restore();
}

// cur: {x,y,type:'arrow'|'busy'|'grab'|'cross', s, press(0-1), ripple:[{t0,x,y}], t, glow}
export function cursor(ctx, cur) {
  if (!cur || cur.hidden) return;
  const s = cur.s || 1.25;
  // 点击涟漪：暗红细环向外扩散
  for (const r of cur.ripples || []) {
    const k = (cur.t - r.t0) / 0.6;
    if (k < 0 || k > 1) continue;
    ctx.save();
    ctx.globalAlpha = (1 - k) * 0.9;
    ctx.strokeStyle = r.color || PAL.red; ctx.lineWidth = 2 * (1 - k) + 0.6;
    ctx.beginPath(); ctx.arc(r.x, r.y, 6 + 46 * Math.pow(k, 0.6), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  const press = cur.press || 0;
  if (cur.type === 'cross') {
    ctx.save(); ctx.strokeStyle = PAL.bone; ctx.lineWidth = 1.5;
    line(ctx, cur.x - 12, cur.y, cur.x + 12, cur.y, PAL.bone, 1.5); line(ctx, cur.x, cur.y - 12, cur.x, cur.y + 12, PAL.bone, 1.5);
    ctx.restore(); return;
  }
  if (cur.type === 'text') {
    // 文字工具 I 形光标
    ctx.save(); ctx.strokeStyle = PAL.bone; ctx.lineWidth = 2; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 4;
    const h2 = 13 * s;
    ctx.beginPath(); ctx.moveTo(cur.x, cur.y - h2); ctx.lineTo(cur.x, cur.y + h2);
    ctx.moveTo(cur.x - 5 * s, cur.y - h2); ctx.lineTo(cur.x + 5 * s, cur.y - h2); ctx.moveTo(cur.x - 5 * s, cur.y + h2); ctx.lineTo(cur.x + 5 * s, cur.y + h2); ctx.stroke();
    ctx.restore(); return;
  }
  if (cur.type === 'grab') {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 5;
    ctx.fillStyle = 'rgba(20,25,24,0.85)'; ctx.beginPath(); ctx.arc(cur.x + 12 * s, cur.y + 12 * s, 15 * s, 0, 7); ctx.fill();
    icon(ctx, 'hand', cur.x + 2 * s, cur.y + 2 * s, 20 * s, PAL.bone, 1.6);
    ctx.restore(); return;
  }
  drawArrow(ctx, cur.x, cur.y, s * (1 - press * 0.12), { alpha: cur.alpha ?? 1, glow: cur.glow || 0 });
  if (cur.type === 'busy') {
    // 忙碌指示 = 头饰圆球缓慢旋转：她在“处理”、在等待
    orb(ctx, cur.x + 26 * s, cur.y + 30 * s, 9 * s, cur.t * 2.2, { alpha: cur.alpha ?? 1 });
  }
}

// ---------- 选框 ----------
export function marquee(ctx, x, y, w, h, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(165,38,64,0.10)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PAL.bone; ctx.lineWidth = 1; ctx.setLineDash([5, 4]); ctx.lineDashOffset = -t * 30;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.restore();
}

// ---------- 世界窗口的内容：个体去往的“不同世界” ----------
export function worldScene(ctx, x, y, w, h, kind, seed, lit = 0, t = 0) {
  const R = rng(seed);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const sky = { grass: ['#2c3a35', '#7e8973'], river: ['#1d2b33', '#5d7e86'], snow: ['#3b4448', '#c9cfd0'], rain: ['#1a2020', '#3c4846'], lantern: ['#1b1416', '#5a2c33'], dawn: ['#3d8fb0', '#f4d7b8'], day: ['#5fb2d6', '#e8f5f3'], field: ['#86c6dc', '#f3ead8'] }[kind];
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = kind === 'day' || kind === 'field' ? 'rgba(126,137,115,0.85)' : 'rgba(20,25,24,0.55)';
  ctx.beginPath(); ctx.moveTo(x, y + h);
  for (let i = 0; i <= 8; i++) ctx.lineTo(x + (w * i) / 8, y + h * (0.62 + R() * 0.16));
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  if (kind === 'snow' || kind === 'rain') {
    ctx.strokeStyle = kind === 'snow' ? 'rgba(255,255,255,0.7)' : 'rgba(200,220,220,0.35)';
    ctx.lineWidth = kind === 'snow' ? 2 : 1;
    for (let i = 0; i < 26; i++) {
      const px = x + R() * w, py = y + ((R() * h + t * (kind === 'snow' ? 18 : 140)) % h);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - (kind === 'rain' ? 3 : 0.5), py + (kind === 'rain' ? 10 : 1)); ctx.stroke();
    }
  }
  if (kind === 'river') { ctx.fillStyle = 'rgba(160,200,210,0.35)'; ctx.fillRect(x, y + h * 0.78, w, h * 0.06); }
  // 灯火：被点亮的程度
  if (lit > 0 || kind === 'lantern') {
    const n = 5 + Math.floor(R() * 5);
    for (let i = 0; i < n; i++) {
      const lx = x + R() * w, ly = y + h * (0.55 + R() * 0.3);
      const gg = ctx.createRadialGradient(lx, ly, 0, lx, ly, 18);
      gg.addColorStop(0, `rgba(255,213,154,${0.9 * Math.max(lit, kind === 'lantern' ? 0.6 : 0)})`); gg.addColorStop(1, 'rgba(255,213,154,0)');
      ctx.fillStyle = gg; ctx.fillRect(lx - 18, ly - 18, 36, 36);
    }
  }
  ctx.restore();
}

export function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = [16, 8, 0].map((s) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, t)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// ---------- 按键显示：创作者的键盘操作在屏幕左下角可见 ----------
// keys: [{t0, label:['Ctrl','J'], note:'复制图层'}]
export function keycast(ctx, t, keys) {
  let y = 1000;
  const shown = keys.filter((k) => t >= k.t0 && t < k.t0 + 1.4).slice(-3);
  for (const k of shown.reverse()) {
    const age = t - k.t0, a = Math.min(1, age / 0.08) * Math.min(1, (1.4 - age) / 0.3);
    const pop = 1 + 0.12 * Math.exp(-age * 18);
    ctx.save(); ctx.globalAlpha *= a;
    ctx.font = `600 15px ${FONT.ui}`;
    const ws = k.label.map((s) => Math.max(34, ctx.measureText(s).width + 22));
    const note = k.note || '';
    ctx.font = `400 13px ${FONT.cjk}`;
    const nw = note ? ctx.measureText(note).width + 24 : 0;
    const total = ws.reduce((x, y2) => x + y2 + 8, 0) + nw + 16;
    ctx.translate(40, y); ctx.scale(pop, pop);
    ctx.fillStyle = 'rgba(17,21,20,0.9)'; rr(ctx, 0, -22, total, 44, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(238,228,217,0.12)'; ctx.lineWidth = 1; ctx.stroke();
    let x = 10;
    k.label.forEach((s, i) => {
      ctx.fillStyle = i === k.label.length - 1 ? PAL.red : '#2e3735'; rr(ctx, x, -15, ws[i], 30, 6); ctx.fill();
      txt(ctx, s, x + ws[i] / 2, 0.5, { size: 15, weight: 600, align: 'center', color: PAL.bone });
      x += ws[i] + 8;
    });
    if (note) txt(ctx, note, x + 4, 0.5, { size: 13, color: PAL.textDim, font: FONT.cjk });
    ctx.restore();
    y -= 54;
  }
}

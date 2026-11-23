// 验证段 v2（原曲 30.6–42.5）：H3 角色表演 + 代码负责微距、字效、穿越、转场与冲击
// ① 30.60–32.96 かえれ かえれ   微距斜掠：竖排巨字逐笔写出，子像素与摩尔纹可见；31.17 重击；32.70 起甩镜
// ② 32.96–35.62 せんのわたし / ひとつに   穿越上千层线稿与文字玻璃片；34.58 起向后坍缩，「な」(35.62) 合成一张
// ③ 35.62–39.83 なれ / 闇をひらけ / かえれ×2   H3 镜头 A（慢放）：「門」推开、光照到她；竖排字在她前后砸落
// ④ 39.83–41.225 せんのわたし（静默）   一切收住，她抬头与你对视，光标悬停
// ⑤ 41.225–     H3 镜头 B：手掌拍上玻璃（41.35 撞击帧），冲击帧、裂纹、光标被震出屏幕、镜头后坐拉出显示器
import { PAL, FONT } from './config.js';
import { clamp, lerp, ease, hit, keys, noise1, rng } from './util.js';
import * as UI from './ui.js';

export const V2 = { from: 30.6, to: 42.5 };
const T = {
  kaere1: [30.94, 31.46, 31.68], kaere2: [31.80, 32.32, 32.54],
  h1: 31.17, h2: 32.96, whip: 32.68,
  sen: [32.80, 34.40], hitotsu: 34.58, merge: 35.62,
  yami: 36.40, wo: 36.66, open: [36.94, 37.82],
  slam: [37.82, 38.26, 38.54, 38.74, 39.10, 39.36],
  silence: 39.83, lunge: 41.225, impact: 41.35,
};
const PALM = [672, 648];            // B 撞击帧掌心位置（屏幕像素）；静默时光标就停在这里
const SW = 0.5977, SH = 0.3362;

// ---------- 片段帧映射 ----------
// A：72fps 光流补帧序列；慢放（低头段 0.3×）→ 抬头（约 1.1×）→ 对视（1×）
const aTime = (t) => keys(t, [[T.merge, 0.0, ease.linear], [39.35, 1.1, ease.linear], [39.95, 1.75, ease.linear], [41.30, 3.1]]);
const aFrame = (t) => clamp(Math.round(aTime(t) * 72), 0, 366) + 1;
// B：24fps；第 29 帧（索引 28）为掌心撞上玻璃，对齐 41.35
const bFrame = (t) => clamp(Math.floor(28 + (t - T.impact) * 24 + 1e-6), 25, 123) + 1;

export function clipsAt(t) {
  if (t >= 43.4) return [];
  if (t >= T.impact) return [['B', bFrame(t)], ['H', Math.max(29, bFrame(t))]];
  if (t >= T.lunge) return [['B', bFrame(t)]];
  if (t >= T.merge) return [['A', aFrame(t)]];
  return [];
}

// ---------- 通用：全屏画布的“软件”底板（标尺、网格、角标） ----------
function studio(ctx, t, { dim = 0, label = '' } = {}) {
  ctx.fillStyle = '#151b1a'; ctx.fillRect(0, 0, 1920, 1080);
  ctx.save(); ctx.globalAlpha = 0.04; ctx.strokeStyle = PAL.bone; ctx.lineWidth = 1; ctx.beginPath();
  for (let x = 0; x <= 1920; x += 48) { ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, 1080); }
  for (let y = 0; y <= 1080; y += 48) { ctx.moveTo(0, y + .5); ctx.lineTo(1920, y + .5); }
  ctx.stroke(); ctx.restore();
  // 标尺
  ctx.fillStyle = '#1d2423'; ctx.fillRect(0, 0, 1920, 18); ctx.fillRect(0, 0, 18, 1080);
  ctx.fillStyle = 'rgba(238,228,217,0.35)';
  for (let x = 18; x < 1920; x += 24) ctx.fillRect(x, x % 240 === 18 ? 6 : 12, 1, 18);
  for (let y = 18; y < 1080; y += 24) ctx.fillRect(y % 240 === 18 ? 6 : 12, y, 18, 1);
  ctx.font = `400 9px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.45)';
  for (let x = 258; x < 1920; x += 240) ctx.fillText(String(x - 18), x + 3, 10);
  ctx.font = `400 11px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.5)'; ctx.textAlign = 'right';
  ctx.fillText(label || 'ATELIER · 全屏画布 · 3840 × 2160 · RGB/8', 1900, 40);
  ctx.textAlign = 'left';
  if (dim) { ctx.fillStyle = `rgba(4,6,6,${dim})`; ctx.fillRect(0, 0, 1920, 1080); }
}

// 竖排字形：逐字自上而下“写出”（羽化遮罩 + 前沿红光）
const glyphCache = new Map();
function glyphCanvas(ch, size, { stroke = false, color = PAL.bone } = {}) {
  const key = `${ch}|${size}|${stroke}|${color}`;
  if (glyphCache.has(key)) return glyphCache.get(key);
  const c = document.createElement('canvas'); c.width = Math.ceil(size * 1.15); c.height = Math.ceil(size * 1.15);
  const g = c.getContext('2d');
  g.font = `800 ${size}px ${FONT.lyric}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (stroke) { g.lineWidth = Math.max(2, size / 90); g.strokeStyle = color; g.strokeText(ch, c.width / 2, c.height / 2); }
  else { g.fillStyle = color; g.fillText(ch, c.width / 2, c.height / 2); }
  glyphCache.set(key, c);
  return c;
}
function writeGlyph(ctx, ch, cx, cy, size, p, { scale = 1, alpha = 1, stroke = false, color = PAL.bone, edge = true } = {}) {
  if (p <= 0) return;
  const gc = glyphCanvas(ch, size, { stroke, color });
  const s = gc.width * scale;
  const tmp = writeGlyph.tmp || (writeGlyph.tmp = document.createElement('canvas'));
  tmp.width = gc.width; tmp.height = gc.height;
  const g = tmp.getContext('2d');
  g.clearRect(0, 0, tmp.width, tmp.height);
  g.drawImage(gc, 0, 0);
  if (p < 1) {
    // 自上而下的书写遮罩，前沿 12% 羽化
    const yy = p * tmp.height * 1.12;
    const gr = g.createLinearGradient(0, yy - tmp.height * 0.12, 0, yy);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in'; g.fillStyle = gr; g.fillRect(0, 0, tmp.width, tmp.height);
    g.globalCompositeOperation = 'source-over';
  }
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.drawImage(tmp, cx - s / 2, cy - s / 2, s, s);
  if (edge && p < 1) {
    // 书写前沿：一道暗红亮线
    const yy = cy - s / 2 + p * s * 1.12;
    const gr = ctx.createLinearGradient(0, yy - 5, 0, yy + 2);
    gr.addColorStop(0, 'rgba(165,38,64,0)'); gr.addColorStop(0.7, 'rgba(255,90,110,0.55)'); gr.addColorStop(1, 'rgba(165,38,64,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.fillRect(cx - s * 0.32, yy - 5, s * 0.64, 7);
  }
  ctx.restore();
}
const hex = (ch) => 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');

// ---------- 帧状态 ----------
export function sceneV2(t, F, A, capture) {
  F.mb = { samples: 1, shutter: 0.5 };
  F.hud = false;
  if (t < T.h2) return typeMacro(t, F, A, capture);
  if (t < T.merge) return corridor(t, F, A, capture);
  if (t < T.lunge) return herA(t, F, A, capture);
  return impactB(t, F, A, capture);
}

// ① 微距斜掠：竖排「かえれ」逐笔写出
const COL1 = { x: 1240, y0: 190, size: 250, step: 262, times: T.kaere1 };
const COL2 = { x: 900, y0: 330, size: 210, step: 220, times: T.kaere2 };
function colFocus(col, i) { return [col.x, col.y0 + i * col.step]; }
function typeMacro(t, F, A, capture) {
  const punch = 1 + 0.07 * hit(t, T.h1, 9);
  // 光标：文字工具 I 形，停在正在书写的字右侧；每个音节一次点击，31.17 重击时重点一下
  const marks = [...COL1.times.map((x, i) => [x, ...colFocus(COL1, i), COL1.size]), ...COL2.times.map((x, i) => [x, ...colFocus(COL2, i), COL2.size])];
  const [cx, cy, press] = penAt(t, marks);
  const rip = marks.map(([a, x, y, sz]) => ({ t0: a, x: x + sz * 0.08, y: y - sz * 0.62 }));
  F.screen = {
    cursorFn: () => ({ x: cx, y: cy, type: 'arrow', s: 1.9, t, press, ripples: rip }),
    draw(ctx) {
      studio(ctx, t, { label: 'ATELIER · 文字工具 · Shippori Mincho B1 ExtraBold · 竖排' });
      for (const col of [COL2, COL1]) {
        const active = t >= col.times[0];
        if (!active) continue;
        // 文字层包围框（虚线）与基线
        const done = t > col.times[2] + 0.2;
        ctx.save(); ctx.strokeStyle = done ? 'rgba(238,228,217,0.35)' : 'rgba(165,38,64,0.8)'; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.2;
        const bx = col.x - col.size * 0.62, by = col.y0 - col.size * 0.62, bw = col.size * 1.24, bh = col.step * 2 + col.size * 1.24;
        ctx.strokeRect(bx, by, bw, bh); ctx.setLineDash([]);
        for (const [hx, hy] of [[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh], [bx + bw / 2, by], [bx + bw / 2, by + bh]]) { ctx.fillStyle = '#151b1a'; ctx.fillRect(hx - 4, hy - 4, 8, 8); ctx.strokeRect(hx - 4, hy - 4, 8, 8); }
        ctx.restore();
        [...'かえれ'].forEach((ch, i) => {
          const ti = col.times[i];
          const p = clamp((t - ti) / 0.17);
          const [gx, gy] = colFocus(col, i);
          writeGlyph(ctx, ch, gx, gy, col.size, p, { scale: punch * (1 + 0.05 * hit(t, ti, 14)) });
          if (p > 0) {
            ctx.save(); ctx.globalAlpha = Math.min(1, p * 2);
            ctx.font = `400 12px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.6)';
            ctx.fillText(`${hex(ch)}  ${ch}`, col.x + col.size * 0.66, gy - col.size * 0.3);
            ctx.fillStyle = PAL.red; ctx.fillRect(col.x + col.size * 0.66, gy - col.size * 0.3 + 8, 26, 2);
            ctx.fillStyle = 'rgba(238,228,217,0.4)'; ctx.fillText(`${ti.toFixed(2)}s`, col.x + col.size * 0.66, gy - col.size * 0.3 + 26);
            ctx.restore();
          }
        });
        // 插入符
        const k = col.times.filter((x) => t >= x).length;
        if (k > 0 && !done && Math.floor(t * 3) % 2 === 0) { const [cx, cy] = colFocus(col, Math.min(2, k - 1)); ctx.fillStyle = PAL.red; ctx.fillRect(cx - col.size * 0.45, cy + col.size * 0.56, col.size * 0.9, 4); }
      }
      if (t < COL1.times[0]) {
        const [cx, cy] = colFocus(COL1, 0);
        if (Math.floor(t * 3) % 2 === 0) { ctx.fillStyle = PAL.red; ctx.fillRect(cx - 3, cy - COL1.size * 0.5, 6, COL1.size); }
        ctx.strokeStyle = 'rgba(165,38,64,0.5)'; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(cx, cy - 300); ctx.lineTo(cx, cy + 900); ctx.stroke(); ctx.setLineDash([]);
        ctx.font = `400 12px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.6)'; ctx.fillText('T  竖排 · 250 pt · 等待输入', cx + 30, cy - 110);
      }
      const hk = (t - T.h1) / 0.4;
      if (hk > 0 && hk < 1) {
        const [hx, hy] = penAt(T.h1, marks);
        ctx.save(); ctx.strokeStyle = `rgba(238,228,217,${(1 - hk) * 0.9})`; ctx.lineWidth = 4 * (1 - hk) + 1;
        ctx.beginPath(); ctx.arc(hx, hy, 20 + 520 * ease.out(hk), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      // 左下：图层与时间码（设计软件的状态信息）
      ctx.font = `400 12px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.5)';
      ctx.fillText(`T  文字图层 · かえれ · ${(t).toFixed(2)}s`, 40, 1048);
    },
  };
  // 镜头：贴近屏幕的斜掠微距，跟随当前书写的字
  const pts = [[30.6, ...colFocus(COL1, 0)], [30.94, ...colFocus(COL1, 0)], [31.46, ...colFocus(COL1, 1)], [31.68, ...colFocus(COL1, 2)], [31.80, ...colFocus(COL2, 0)], [32.32, ...colFocus(COL2, 1)], [32.54, ...colFocus(COL2, 2)], [32.96, ...colFocus(COL2, 2)]];
  const fx = keys(t, pts.map(([a, x]) => [a, x]), ease.inOut), fy = keys(t, pts.map(([a, , y]) => [a, y]), ease.inOut);
  const whip = ease.in(clamp((t - T.whip) / (T.h2 - T.whip)));
  const over = 2.5 - 0.35 * hit(t, T.h1, 6) + 0.15 * whip;
  const sh = 0.004 * hit(t, T.h1, 8) * Math.sin(t * 90);
  capture(F, over, fx + 40, fy + 30, -0.42 + 1.3 * whip + sh, 0.2 - 0.05 * whip);
  F.optics = { amt: 0.32, row: 0.55, vig: 0.08 };
  F.lens.expo = 1.15; F.lens.vig = 0.45; F.lens.ca = 0.002 + 0.01 * hit(t, T.h1, 7) + 0.012 * whip;
  F.lens.flash = 0.08 * hit(t, T.h1, 20);
  F.bloom = { strength: 0.32 + 0.25 * hit(t, T.h1, 6), radius: 0.5, threshold: 0.86 };
  F.mb = { samples: 8, shutter: 0.45 + 0.55 * whip };
}

// ② 穿越千层：线稿 × 文字层
function corridor(t, F, A, capture) {
  const fly = ease.inOut(clamp((t - T.h2) / (T.hitotsu - T.h2)));
  const ck = clamp((t - T.hitotsu) / (T.merge - T.hitotsu));
  const collapse = Math.pow(ck, 2.2);
  const depth = 900, Zend = depth * 9;
  const camZ = lerp(Zend * fly, 0, ease.inOut(ck));
  const sen = '　せんのわたし'.slice(1);
  const n = clamp(Math.floor((t - T.sen[0]) / ((T.sen[1] - T.sen[0]) / sen.length)) + 1, 0, sen.length);
  const settle = 1 - ease.out(clamp((t - T.h2) / 0.35));   // 甩镜余势
  // 三维光标：穿行时领路（ahead），坍缩时转身面向镜头（face），「な」上点击（press）
  const cursor3 = { ...cursorFlight(t), press: hit(t, T.merge - 0.05, 12) };
  const st = { depth, camZ, collapse, roll: 0.12 * (1 - ck) * Math.sin(t * 1.3), yaw: 0.5 * settle, text: sen.slice(0, n), cursor: cursor3 };
  // 抓手：穿行时按住拖着走；「ひとつに」把所有层往回拽；「な」点击合并
  const gx = 960 + 260 * fly - 380 * ease.inOut(ck) + noise1(t * 2, 7) * 6;
  const gy = 600 + 120 * fly - 200 * ease.inOut(ck);
  F.screen = {
    cursorFn: () => null,
    keys: [{ t0: T.merge - 0.08, label: ['Ctrl', 'E'], note: '合并图层' }],
    draw(ctx) {
      const cv = A.corridor.render(st);
      ctx.drawImage(cv, 0, 0, 1920, 1080);
      // 图层计数：飞越的层数冲向 999
      const count = Math.min(999, Math.round(Math.pow(camZ / Zend, 0.8) * 999));
      ctx.save();
      ctx.font = `600 64px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.9)'; ctx.textAlign = 'right';
      ctx.fillText(String(count).padStart(3, '0'), 1870, 1020);
      ctx.font = `400 13px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.55)';
      ctx.fillText('LAYERS · 千の私', 1870, 948);
      ctx.fillStyle = PAL.red; ctx.fillRect(1870 - 180, 958, 180, 2);
      ctx.restore();
      UI.keycast(ctx, t, this.keys);
      // 合成瞬间白闪
      const fl = clamp((t - (T.merge - 0.06)) / 0.06);
      if (fl > 0) { ctx.fillStyle = `rgba(255,250,244,${fl})`; ctx.fillRect(0, 0, 1920, 1080); }
    },
  };
  capture(F, 1.03 + 0.05 * collapse, 960, 540, 0.0, 0.0);
  F.optics = { amt: 0.16, row: 0.4, vig: 0.08 };
  F.lens.expo = 1.12; F.lens.vig = 0.5; F.lens.ca = 0.003 + 0.01 * settle + 0.008 * (1 - ck) * fly;
  F.bloom = { strength: 0.5, radius: 0.6, threshold: 0.7 };
  F.mb = { samples: 8, shutter: lerp(0.55, 0.22, ck) };
  F.hud = t >= T.hitotsu;
}

// A 帧铺满画面（1664×928 → 1920 宽）
const AR = { x: 0, y: (1080 - 1920 * 928 / 1664) / 2, w: 1920, h: 1920 * 928 / 1664 };
const LAUNCH = [[880, 620], [1060, 600], [860, 720], [1070, 560], [840, 640], [1090, 700]];
const SLAMS = [
  ['か', 330, 260, 520, 'back', false], ['え', 1590, 300, 440, 'front', true], ['れ', 500, 640, 380, 'front', false],
  ['か', 1450, 170, 500, 'back', true], ['え', 230, 600, 420, 'back', true], ['れ', 1660, 660, 470, 'front', false],
];
function herA(t, F, A, capture) {
  const img = A.clipImg('A', aFrame(t));
  const darkIn = t >= T.yami ? Math.min(1, (t - T.yami) / 0.1) : 0;
  const open = ease.out(clamp((t - T.open[0]) / (T.open[1] - T.open[0] + 0.25)));
  const dark = darkIn * (1 - clamp((t - 37.75) / 0.5)) ;
  const silence = t >= T.silence;
  const cur = herCursor(t, open);
  F.screen = {
    cursorFn: () => cur,
    keys: [{ t0: T.yami - 0.06, label: ['闇'], note: '文字工具' }],
    draw(ctx) {
      studio(ctx, t, { label: silence ? 'ATELIER · 等待输入…' : 'ATELIER · 合并图层：璇儿' });
      // 背景竖排：极淡的「せんのわたし」，给画面纵深与重量
      ghostColumn(ctx, t);
      // 背后的字
      if (!silence) SLAMS.forEach((s, i) => s[4] === 'back' && slam(ctx, t, s, T.slam[i], i));
      if (dark > 0 && open > 0) yinBehind(ctx, t, dark);
      if (img) ctx.drawImage(img, AR.x, AR.y, AR.w, AR.h);
      // 合成后的余晖：白闪退去
      const fl = 1 - clamp((t - T.merge) / 0.35);
      if (fl > 0) { ctx.fillStyle = `rgba(255,250,244,${fl * fl})`; ctx.fillRect(0, 0, 1920, 1080); }
      if (!silence) SLAMS.forEach((s, i) => s[4] === 'front' && slam(ctx, t, s, T.slam[i], i));
      // 「闇をひらけ」
      if (dark > 0) yami(ctx, t, dark, open);
      if (t >= T.yami - 0.1 && t < 37.0) UI.keycast(ctx, t, this.keys);
      // 静默：四周压暗，只留她与光标；两者之间一根轻颤的暗红细线
      if (silence) {
        hoverBox(ctx, t, cur.x, cur.y, false);
        const g = ctx.createRadialGradient(900, 470, 200, 900, 470, 1100);
        g.addColorStop(0, 'rgba(4,6,6,0)'); g.addColorStop(1, 'rgba(4,6,6,0.65)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080);
      }
    },
  };
  // 镜头
  if (!silence) {
    const push = clamp((t - T.merge) / (T.silence - T.merge));
    capture(F, lerp(1.06, 1.18, push) + 0.05 * hit(t, T.yami, 8) + 0.03 * (T.slam.reduce((a, s) => a + hit(t, s, 10), 0)), 960, 520, -0.04 + 0.08 * push, 0.02);
  } else {
    const k = ease.out(clamp((t - T.silence) / (T.lunge - T.silence)));
    capture(F, lerp(1.22, 1.55, k), lerp(900, 830, k), lerp(480, 520, k), lerp(0.1, 0.16, k), -0.03);
  }
  F.optics = { amt: silence ? 0.3 : 0.2, row: 0.5, vig: 0.1 };
  F.lens.expo = 1.12; F.lens.vig = silence ? 0.5 : 0.38;
  F.lens.ca = 0.0018 + 0.006 * hit(t, T.yami, 6) + 0.004 * T.slam.reduce((a, s) => a + hit(t, s, 9), 0);
  F.lens.flash = 0.18 * T.slam.reduce((a, s) => a + hit(t, s, 30), 0);
  F.bloom = { strength: 0.3 + 0.25 * open * dark, radius: 0.55, threshold: 0.86 };
  const slamBlur = T.slam.some((s) => t >= s - 0.12 && t < s + 0.12);
  F.mb = silence ? { samples: 1, shutter: 0 } : { samples: slamBlur || hit(t, T.yami, 10) > 0.3 || (t > T.open[0] && t < T.open[1]) ? 6 : 2, shutter: 0.6 };
  F.hud = t < 36.3 || silence;
}

// 竖排大字砸落：缩放回弹 + 残影
function slam(ctx, t, [ch, x, y, size, , stroke], t0, i) {
  if (t < t0) return;
  const a = 1 - clamp((t - 39.6) / 0.23);
  const age = t - t0;
  const sc = age < 0.12 ? lerp(0.3, 1, ease.outBack(age / 0.12, 2.2)) : 1 + 0.02 * Math.exp(-(age - 0.12) * 10);
  for (let k = 3; k >= 1; k--) {
    const ga = Math.max(0, 0.22 - age * 2) / k;
    if (ga > 0.005) writeGlyph(ctx, ch, x, y - age * 30, size, 1, { scale: sc + k * 0.12, alpha: ga * a, stroke, edge: false, color: PAL.pink });
  }
  writeGlyph(ctx, ch, x, y - age * 18, size, 1, { scale: sc, alpha: a * (stroke ? 1 : 0.94), stroke, edge: false });
  ctx.save(); ctx.globalAlpha = a * 0.7; ctx.font = `400 12px ${FONT.mono}`; ctx.fillStyle = PAL.bone;
  ctx.fillText(`${hex(ch)} · ${t0.toFixed(2)}s`, x + size * 0.42, y - size * 0.42 - age * 18); ctx.restore();
}

// 「闇」= 「門」+「音」：門推开，音化作一束光
function yami(ctx, t, dark, open) {
  const cx = 960, cy = 560, size = 1180;
  // 黑暗：除门缝外的区域压暗
  const gap = 30 + 1300 * open;
  ctx.save();
  const gl = ctx.createLinearGradient(cx - gap / 2 - 160, 0, cx - gap / 2 + 60, 0);
  gl.addColorStop(0, `rgba(4,5,5,${0.9 * dark})`); gl.addColorStop(1, 'rgba(4,5,5,0)');
  ctx.fillStyle = `rgba(4,5,5,${0.9 * dark})`; ctx.fillRect(0, 0, cx - gap / 2 - 160, 1080);
  ctx.fillStyle = gl; ctx.fillRect(cx - gap / 2 - 160, 0, 220, 1080);
  const gr = ctx.createLinearGradient(cx + gap / 2 - 60, 0, cx + gap / 2 + 160, 0);
  gr.addColorStop(0, 'rgba(4,5,5,0)'); gr.addColorStop(1, `rgba(4,5,5,${0.9 * dark})`);
  ctx.fillStyle = gr; ctx.fillRect(cx + gap / 2 - 60, 0, 220, 1080);
  ctx.fillStyle = `rgba(4,5,5,${0.9 * dark})`; ctx.fillRect(cx + gap / 2 + 160, 0, 1920, 1080);
  if (open <= 0) { ctx.fillStyle = `rgba(4,5,5,${0.9 * dark})`; ctx.fillRect(cx - gap / 2 - 160, 0, gap + 320, 1080); }
  // 门缝里的光
  if (open > 0) {
    const lg = ctx.createLinearGradient(cx - gap / 2, 0, cx + gap / 2, 0);
    lg.addColorStop(0, 'rgba(255,214,160,0)'); lg.addColorStop(0.5, `rgba(255,214,170,${0.16 * dark * (1 - open * 0.5)})`); lg.addColorStop(1, 'rgba(255,214,160,0)');
    ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = lg; ctx.fillRect(cx - gap / 2, 0, gap, 1080);
    ctx.globalCompositeOperation = 'source-over';
  }
  // 字
  const kk = ease.outBack(clamp((t - T.yami) / 0.16), 1.2);
  ctx.translate(lerp(cx + size * 0.47, cx, kk), lerp(cy, cy, kk));
  const pop = lerp(0.1, 1, kk) * (1 + 0.06 * hit(t, T.yami, 12));
  ctx.scale(pop, pop);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${size}px ${FONT.lyric}`;
  ctx.globalAlpha = dark;
  if (open <= 0) { ctx.fillStyle = PAL.bone; ctx.fillText('闇', 0, 0); }
  else {
    const dx = open * size * 0.9;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * dx, 0);
      ctx.beginPath(); ctx.rect(side < 0 ? -size : 0, -size, size, size * 2); ctx.clip();
      ctx.fillStyle = PAL.bone; ctx.fillText('門', 0, 0); ctx.restore();
    }
    // 光标扣住的门缝：右扇门内侧一条暗红抓手
    if (t < T.open[1] + 0.15) {
      ctx.save(); ctx.globalAlpha = dark * (1 - clamp((t - T.open[1]) / 0.15));
      ctx.shadowColor = 'rgba(255,60,90,0.9)'; ctx.shadowBlur = 18; ctx.fillStyle = PAL.red;
      ctx.fillRect(dx - 5, -size * 0.36, 10, size * 0.72); ctx.restore();
    }
    // 「音」画在她身后（见 yinBehind），门开处像从她身后透出的光
  }
  if (t >= T.wo) { ctx.font = `600 ${size * 0.12}px ${FONT.lyric}`; ctx.fillStyle = PAL.textDim; ctx.globalAlpha = dark * (1 - open); ctx.fillText('を', size * 0.6, size * 0.38); }
  ctx.restore();
}

// ⑤ 撞击：H3 镜头 B + 冲击帧、裂纹、光标被震出、镜头后坐
function impactB(t, F, A, capture) {
  const img = A.clipImg('B', bFrame(t));
  const k = t - T.impact;
  F.screen = {
    cursorFn: () => (k < 0 ? { x: PALM[0], y: PALM[1], type: 'busy', s: 1.35, t } : null),
    draw(ctx) {
      ctx.fillStyle = '#1c2422'; ctx.fillRect(0, 0, 1920, 1080);
      if (img) ctx.drawImage(img, AR.x, AR.y, AR.w, AR.h);
      // 手已经穿出屏幕：把屏幕画面里原本那只手挖掉，原位只剩黑暗（避免与伸出的手重影）
      const hand = k >= 0 ? A.clipImg('H', Math.max(29, bFrame(t))) : null;
      if (hand) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out'; ctx.filter = 'blur(6px)';
        ctx.drawImage(hand, AR.x, AR.y, AR.w, AR.h);
        ctx.globalCompositeOperation = 'destination-over';
        ctx.filter = 'blur(22px) brightness(0.38)';            // 洞里只透出模糊、压暗的画面
        ctx.drawImage(img, AR.x, AR.y, AR.w, AR.h);
        ctx.filter = 'none';
        ctx.restore();
      }
      if (k >= 0) screenGlitch(ctx, t, k);
      if (k < 0 && Math.floor(t * 40) % 2 === 0) hoverBox(ctx, t, PALM[0], PALM[1], true);
    },
  };
  // 镜头：撞击前延续静默的推近；撞击后被震退，0.6 s 内拉出整台显示器
  const cap = {};
  capture(cap.F = { cam: { fov: 30 }, lens: {} }, 1.55 + 0.08 * clamp((t - T.lunge) / 0.125), 830, 520, 0.16, -0.03);
  // 撞击：镜头被震得向后一顿并倾斜，随即弹回；画面始终被屏幕占满（不拉出房间）
  const recoil = k >= 0 ? Math.exp(-k * 4.5) * Math.sin(Math.min(k, 0.6) / 0.6 * Math.PI * 0.5 + 0.0) : 0;
  const kick = k >= 0 ? (1 - Math.exp(-k * 18)) * Math.exp(-k * 2.2) : 0;     // 0 → 1 → 回落
  const after = {};
  // 撞击后镜头缓缓侧移：伸出屏幕的手与屏幕之间出现真实的前后视差
  const orbit = ease.inOut(clamp((k - 0.15) / 1.0));
  capture(after.F = { cam: { fov: 30 }, lens: {} }, lerp(1.55, 1.18, ease.outExpo(clamp(k / 0.5))), lerp(830, 860, clamp(k / 0.5)), lerp(520, 560, clamp(k / 0.5)), 0.16 - 0.1 * clamp(k / 0.4) + 0.05 * kick + 0.3 * orbit, -0.03 + 0.04 * kick + 0.05 * orbit);
  const shake = k >= 0 ? Math.exp(-k * 5.5) : 0;
  const sx = 0.008 * shake * Math.sin(k * 61), sy = 0.006 * shake * Math.sin(k * 47 + 1);
  const A0 = k >= 0 ? after.F.cam : cap.F.cam;
  F.cam.pos = [A0.pos[0] + sx, A0.pos[1] + sy, A0.pos[2] + 0.06 * kick];
  F.cam.target = [A0.target[0] + sx * 0.5, A0.target[1] + sy * 0.5, 0];
  F.cam.fov = 30;
  F.cam.roll = 0.06 * kick * Math.sin(k * 9 + 0.5);
  F.glassStreak = k >= 0 ? lerp(-0.2, 1.6, ease.out(clamp(k / 0.45))) : -2;   // 一道白光扫过裂开的玻璃
  void recoil;
  if (k >= 0) {
    // 手穿出玻璃：抠出的手作为独立层向镜头探出（带回弹），身体留在屏幕里
    F.handOut = { frame: Math.max(29, bFrame(t)), depth: 0.065 * ease.spring(clamp(k / 0.5), 1.6, 5), rect: AR };
    F.breakout = { kind: 'reachless', crack: { x: PALM[0], y: PALM[1], k: clamp(k / 0.16) }, shards: k };
    F.cursorFly = { k, x: PALM[0], y: PALM[1] };
  }
  F.optics = { amt: k < 0 ? 0.3 : 0.14 + 0.4 * hit(k, 0, 6), row: 0.45, vig: 0.12 };
  F.glass = 1.2 + 2.5 * hit(k, 0, 4);
  F.lens.flash = k >= 0 && k < 1 / 30 ? 0.92 : 0.35 * hit(k, 1 / 30, 9);
  F.lens.ca = 0.002 + 0.03 * hit(k, 0, 5);
  F.lens.vig = 0.45; F.lens.expo = 1.12;
  F.lens.lift = [0.02 * hit(k, 0, 3), 0, 0.005 * hit(k, 0, 3)];
  // 撞击瞬间的镜头畸变：中心猛地鼓出再回弹（阻尼振荡）+ 径向冲击模糊，中心在掌心
  F.lens.dist = k >= 0 ? 0.55 * Math.exp(-k * 7) * Math.cos(k * 32) : 0;
  F.lens.zoomBlur = k >= 0 ? 0.09 * Math.exp(-k * 9) : 0;
  F.lens.center = [0.38, 0.42];
  F.bloom = { strength: 0.35 + 0.7 * hit(k, 0, 6), radius: 0.6, threshold: 0.82 };
  F.light = { color: '#e9dcd8', intensity: 7 + 6 * hit(k, 0, 4) };
  F.mb = { samples: k >= -0.01 && k < 0.7 ? 6 : 2, shutter: k < 0 ? 0.7 : (k < 0.12 ? 0.9 : 0.4) };
}

// 光标在 ③④ 的路径：打「闇」→ 抓住右门门缝向右拉开 → 逐个点击砸落的字 → 静默中靠近她
function herCursor(t, open) {
  const size = 1180, cx = 960;
  if (t < T.yami) return { x: 1290, y: 760, type: 'arrow', s: 1.6, t, alpha: clamp((t - T.merge - 0.3) / 0.3) };
  if (t < T.open[0]) return { x: cx + size * 0.47, y: 560, type: 'text', s: 1.9, t };
  if (t < T.open[1] + 0.05) {
    // 门缝在屏幕上的实际位置（与 yami() 的缩放一致）
    const dx = open * size * 0.9;
    return { x: cx + dx * (1 + 0.06 * hit(t, T.yami, 12)), y: 560 + 6 * Math.sin(t * 9), type: 'grab', s: 1.9, t };
  }
  if (t < T.silence) {
    // 光标先移到字要出现的位置，在节拍上点击，字从点击处弹出
    const pts = SLAMS.map(([, x2, y2, sz], i) => [T.slam[i], x2 + sz * 0.05, y2 + sz * 0.08]);
    const x = keys(t, [[T.open[1] + 0.05, cx + 500], ...pts.map(([a, x2]) => [a - 0.05, x2])], ease.inOut);
    const y = keys(t, [[T.open[1] + 0.05, 560], ...pts.map(([a, , y2]) => [a - 0.05, y2])], ease.inOut);
    return { x, y, type: 'arrow', s: 1.8, t, press: Math.max(...T.slam.map((s0) => hit(t, s0, 14))), ripples: pts.map(([a, x2, y2]) => ({ t0: a, x: x2, y: y2 })) };
  }
  // 静默：从左下方慢慢靠近，停顿、试探，最后停在她面前
  const k = clamp((t - T.silence) / (T.lunge - T.silence));
  const x = keys(t, [[T.silence, 380], [40.5, 590], [40.7, 575], [41.1, PALM[0]]], ease.inOut);
  const y = keys(t, [[T.silence, 900], [40.5, 690], [40.7, 700], [41.1, PALM[1]]], ease.inOut);
  return { x: x + noise1(t * 1.3, 5) * 2, y: y + noise1(t * 1.1, 8) * 2, type: 'busy', s: 1.5, t, alpha: clamp(k * 6) };
}

// 光标与她之间的暗红细线：贝塞尔曲线，轻轻颤动（羁绊）
function thread(ctx, t, x0, y0, x1, y1, a) {
  ctx.save(); ctx.globalAlpha = a;
  ctx.strokeStyle = PAL.red; ctx.lineWidth = 1.6; ctx.shadowColor = 'rgba(255,80,100,0.6)'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(x0 + 2, y0 + 4);
  const mx = (x0 + x1) / 2, my = Math.max(y0, y1) + 60;
  ctx.bezierCurveTo(mx - 80 + Math.sin(t * 5) * 6, my + Math.sin(t * 7) * 8, mx + 80, my - 40 + Math.sin(t * 6 + 1) * 6, x1, y1);
  ctx.stroke();
  ctx.fillStyle = PAL.red; ctx.beginPath(); ctx.arc(x1, y1, 3, 0, 7); ctx.fill();
  ctx.restore();
}

// 背景竖排字：极淡，随时间缓慢上移
function ghostColumn(ctx, t) {
  ctx.save();
  ctx.globalAlpha = 0.07;
  [...'せんのわたし'].forEach((ch, i) => writeGlyph(ctx, ch, 1640, 140 + i * 230 - (t - 35) * 14, 220, 1, { edge: false }));
  [...'ひとつになれ'].forEach((ch, i) => writeGlyph(ctx, ch, 260, 60 + i * 200 - (t - 35) * 10, 190, 1, { edge: false, stroke: true }));
  ctx.restore();
  // 顶部柔光
  const g = ctx.createLinearGradient(0, 0, 0, 700);
  g.addColorStop(0, 'rgba(210,225,220,0.07)'); g.addColorStop(1, 'rgba(210,225,220,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 700);
}

// 「音」：在她身后亮起，再放大溶成光
function yinBehind(ctx, t, dark) {
  const k = clamp((t - T.open[0]) / 0.9);
  ctx.save();
  ctx.translate(960, 470);
  ctx.globalAlpha = dark * (1 - clamp((k - 0.6) / 0.4));
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${700 * (1 + 0.5 * k * k)}px ${FONT.lyric}`;
  ctx.shadowColor = 'rgba(255,200,140,0.9)'; ctx.shadowBlur = 50;
  ctx.fillStyle = UI.mix(PAL.bone, PAL.warm, Math.min(1, k * 2));
  ctx.fillText('音', 0, 0);
  ctx.restore();
}

// 笔式光标位置：书写时位于书写前沿（随字向下拖），字与字之间以缓动弧线移动到下一个字的顶端
function penAt(t, marks) {
  const R = 0.17;
  const top = ([, x, y, sz]) => [x + sz * 0.08, y - sz * 0.62];
  const bot = ([, x, y, sz]) => [x + sz * 0.08, y + sz * 0.5];
  if (t < marks[0][0] - 0.25) { const [x, y] = top(marks[0]); return [x - 5, y + 165, 0]; }   // 落笔前停在插入符旁（S3 结尾光标在这里点下）
  for (let i = 0; i < marks.length; i++) {
    const m = marks[i], t0 = m[0];
    if (t < t0) {
      const from = i ? bot(marks[i - 1]) : (() => { const [x, y] = top(marks[0]); return [x - 5, y + 165]; })();
      const f0 = i ? marks[i - 1][0] + R : marks[0][0] - 0.25;
      const k = ease.inOut(clamp((t - f0) / Math.max(0.01, t0 - 0.03 - f0)));
      const [tx, ty] = top(m);
      return [lerp(from[0], tx, k), lerp(from[1], ty, k) - Math.sin(Math.PI * k) * 60, 0];
    }
    if (t < t0 + R) {
      const p = (t - t0) / R, [x] = top(m), sz = m[3];
      return [x, m[2] - sz * 0.62 + p * sz * 1.15, 1];
    }
  }
  const [x, y] = bot(marks[marks.length - 1]);
  return [x, y, 0];
}

// 悬停选框：光标靠近时，她的图层周围浮现选框与图层名；越近越紧；扑上来时闪红
function hoverBox(ctx, t, x, y, alarm) {
  const d = Math.hypot(x - 930, y - 520);
  const close = clamp(1 - (d - 220) / 520);
  const a = clamp((t - T.silence - 0.25) / 0.35) * (0.35 + 0.65 * close);
  if (a <= 0) return;
  const L = lerp(470, 640, close), Tp = lerp(120, 205, close), R = lerp(1480, 1300, close), B = lerp(960, 860, close);
  ctx.save();
  ctx.globalAlpha = a;
  const col = alarm ? PAL.red : 'rgba(238,228,217,0.85)';
  ctx.strokeStyle = col; ctx.lineWidth = alarm ? 3 : 1.5;
  ctx.strokeRect(L, Tp, R - L, B - Tp);
  for (const [hx, hy] of [[L, Tp], [R, Tp], [L, B], [R, B], [(L + R) / 2, Tp], [(L + R) / 2, B], [L, (Tp + B) / 2], [R, (Tp + B) / 2]]) {
    ctx.fillStyle = '#151b1a'; ctx.fillRect(hx - 5, hy - 5, 10, 10); ctx.strokeRect(hx - 5, hy - 5, 10, 10);
  }
  ctx.fillStyle = alarm ? PAL.red : 'rgba(165,38,64,0.92)'; ctx.fillRect(L, Tp - 30, 150, 26);
  ctx.font = `600 14px ${FONT.cjk}`; ctx.fillStyle = PAL.bone; ctx.fillText('璇儿 · 图层', L + 10, Tp - 12);
  ctx.font = `400 11px ${FONT.mono}`; ctx.fillStyle = 'rgba(238,228,217,0.6)';
  ctx.fillText(`${Math.round(R - L)} × ${Math.round(B - Tp)}`, R - 90, B + 18);
  ctx.restore();
}

// ---------- 穿越中的三维光标飞行路径 ----------
// 镜头在走廊中的世界 z（与 corridor.js 一致）
const CD = (928 * 1.16 / 2) / Math.tan(21 * Math.PI / 180) * 0.98;
function camWorldZ(t) {
  const fly = ease.inOut(clamp((t - T.h2) / (T.hitotsu - T.h2)));
  const ck = clamp((t - T.hitotsu) / (T.merge - T.hitotsu));
  return CD - lerp(900 * 9 * fly, 0, ease.inOut(ck));
}
// 相对镜头的位置：穿行时在镜头前领路；「ひとつに」起沿一条完整的三次贝塞尔曲线：
// 向前、向右包抄 → 横扫到左侧 → 朝镜头飞回中央（单段曲线，无接缝；缓入缓出）
const relFly = (t) => [150 + 40 * Math.sin(t * 4.62), -70 + 30 * Math.sin(t * 3.74), -640];
const LOOP_T1 = T.merge - 0.06;
function bez(p0, p1, p2, p3, u) {
  const v = 1 - u;
  return p0.map((_, k) => v * v * v * p0[k] + 3 * v * v * u * p1[k] + 3 * v * u * u * p2[k] + u * u * u * p3[k]);
}
function relAt(t) {
  if (t < T.hitotsu) return relFly(t);
  const u = ease.inOut(clamp((t - T.hitotsu) / (LOOP_T1 - T.hitotsu)));
  return bez(relFly(T.hitotsu), [700, 60, -1750], [-520, 90, -1550], [-1150, -40, -330], u);   // 终点在画面左侧之外
}
function cursorFlight(t) {
  const r = relAt(t);
  const p = [r[0], r[1], r[2] + camWorldZ(t)];
  // 朝向：用“镜头里看到的”相对运动方向（不混入镜头自身的后撤速度）
  let d;
  if (t < T.hitotsu) d = [0, 0, -1];
  else {
    const r2 = relAt(Math.min(t + 0.01, LOOP_T1)), r0 = relAt(Math.max(t - 0.01, T.hitotsu));
    d = [r2[0] - r0[0], r2[1] - r0[1], r2[2] - r0[2]];
    if (Math.hypot(...d) < 0.5) d = [-1, 0, 0.4];
  }
  const n = Math.hypot(...d);
  const look = [p[0] + d[0] / n, p[1] + d[1] / n, p[2] + d[2] / n];
  // 侧倾：按水平转向角速度柔和变化
  const yawOf = (tt) => { const q0 = relAt(tt), q1 = relAt(tt + 0.01); return Math.atan2(q1[0] - q0[0], -(q1[2] - q0[2]) + 1e-6); };
  let bank = 0.25 * Math.sin(t * 2.2);
  if (t >= T.hitotsu && t < LOOP_T1) {
    let dy = yawOf(t + 0.01) - yawOf(t);
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    bank = clamp(dy * 6, -0.9, 0.9) * Math.sin(Math.PI * clamp((t - T.hitotsu) / (LOOP_T1 - T.hitotsu)));
  }
  return { pos: p, look, bank, faceBlend: 0, visible: t < LOOP_T1 };
}

// 被拍坏的屏幕：横向撕裂错位、RGB 分离、坏像素竖线、方块花屏、闪烁（撞击时最强，之后残留）
function screenGlitch(ctx, t, k) {
  const g = 0.22 + 0.78 * Math.exp(-k * 3.2);
  const fi = Math.floor(t * 30);
  const R = rng(9000 + fi * 13);
  const W = 1920, Hh = 1080, cv = ctx.canvas, S = cv.width / 1920;
  ctx.save();
  // 横向撕裂：若干条水平切片左右错位，其中一部分带红/青分色
  const n = Math.round(4 + 14 * g);
  for (let i = 0; i < n; i++) {
    const y = R() * Hh, h = 3 + R() * 46 * g, dx = (R() - 0.5) * 160 * g;
    ctx.drawImage(cv, 0, y * S, cv.width, h * S, dx, y, W, h);
    if (R() < 0.45) {
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = R() < 0.5 ? `rgba(255,40,80,${0.25 * g})` : `rgba(40,220,255,${0.22 * g})`;
      ctx.fillRect(dx * 0.5, y, W, h);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  // 坏像素竖线：从裂纹附近延伸，彩色细线，闪烁
  const cols = ['255,60,200', '60,255,230', '120,255,80', '255,255,255', '255,210,60'];
  const nl = 5 + Math.round(5 * g);
  const RL = rng(4242);                                   // 位置固定（坏线不乱跳），亮度逐帧闪烁
  for (let i = 0; i < nl; i++) {
    const x = PALM[0] - 420 + RL() * 980, w = 1 + RL() * 2.5, c = cols[Math.floor(RL() * cols.length)];
    const a = (0.35 + 0.55 * R()) * Math.min(1, g * 1.6);
    ctx.fillStyle = `rgba(${c},${a})`; ctx.fillRect(x, 0, w, Hh);
  }
  // 方块花屏
  const nb = Math.round(2 + 8 * g);
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < nb; i++) {
    const bw = 24 + R() * 110, bh = 12 + R() * 60, x = R() * W, y = R() * Hh;
    ctx.drawImage(cv, (x + (R() - 0.5) * 200) * S, (y + (R() - 0.5) * 120) * S, 6 * S, 4 * S, x, y, bw, bh);
  }
  ctx.imageSmoothingEnabled = true;
  // 一条静电噪点带上下游走
  const by = ((t * 410) % (Hh + 200)) - 100;
  for (let i = 0; i < 900 * g; i++) { const v = Math.floor(R() * 255); ctx.fillStyle = `rgba(${v},${v},${v},0.55)`; ctx.fillRect(R() * W, by + R() * 34, 2, 2); }
  // 整屏闪烁
  if (R() < 0.35 * g) { ctx.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${0.08 + 0.12 * R() * g})`; ctx.fillRect(0, 0, W, Hh); }
  ctx.restore();
}

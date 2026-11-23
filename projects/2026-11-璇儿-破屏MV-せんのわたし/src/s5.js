// S5（原曲 0:42.00–0:58.64）冲进裂缝 · 归来 · 厮杀 · 吞并 · 天地展开（世界观 C03–C05；C06 的厮杀）
// 不让角色上场转圈：用程序生成的画面讲——每个光点就是一个「璇儿 副本」，中心那颗红白圆球（她的头饰 / 忙碌光标）就是本体
// ① 42.00–44.81  拍碎后不收势：镜头的后坐变成冲刺，从她伸出屏幕的手旁擦过，扎进她拍出的洞；
//                洞里是一条由层层嵌套的「副本」窗口框组成的隧道，尽头一点红光——本体；44.81 冲出隧道
// ② 44.81–47.96  冲击波扫过漆黑的天地（C03），亮出外圈 16 个世界；998 条“生命线”从各自的世界往里走——
//                线的起伏就是那一生的高潮与低谷，有的线半路断掉（消散）；右下角读数盯着其中一条
// ③ 47.96–51.79  归来、相遇、互相吞噬：每一拍，相邻的两股在交汇点相遇，一个吞下另一个、汇成更粗的一股（998 → 1），
//                50.08 光标冲进来抓住一股想拉开（劝架），被甩飞；51.79 最后一股流进本体
// ④ 51.79–58.64  炸开的光铺成一张平面，山脊线一行行隆起——天地展开；每两拍向外扩一大圈，镜头一路升高后拉，
//                最后看清它是一座悬在黑暗里的岛（为青空城埋伏笔）
// 左上角是软件日志，把每件事写出来；左下角是计数与画布尺寸
import { PAL, FONT, SS } from './config.js';
import { clamp, lerp, ease, hit, keys, noise1, rng, tween } from './util.js';
import * as UI from './ui.js';
import { sceneV2 } from './v2.js';
import { MEM, clipFrame, memWin, fullMem, selfIdx, echoBurst } from './mem.js';

export const S5 = { from: 42.0, to: 58.64 };
const BEAT = 60 / 140;
const T = {
  charge: 42.0, enter: 43.26, land: 44.81, stop: 47.53, hostile: 47.96,
  merges: Array.from({ length: 8 }, (_, k) => 48.39 + k * BEAT), devour: [51.39, 51.79], boom: 51.79,
  unroll: 52.65, waves: Array.from({ length: 6 }, (_, k) => 53.08 + k * 2 * BEAT), freeze: 58.21, end: 58.64,
};
const PALM = [672, 648];
const ENTRY = [1560, 740], ZS = 3;
const TAU = Math.PI * 2;
const RED = '200,44,72', BONE = '238,228,217';

// ---------- 小工具 ----------
const hash2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v);
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 5.3, y * 2.1 + 3.1) * 0.28 + vnoise(x * 4.3 + 9.7, y * 4.3 + 1.9) * 0.17;
// 透视镜头：目标点、水平转角、俯角、距离；y 轴朝上
function cam3(target, yaw, pitch, dist, f = 1000) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return (P) => {
    const x = P[0] - target[0], y = P[1] - target[1], z = P[2] - target[2];
    const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
    const up = y * cp + z1 * sp, d = -y * sp + z1 * cp + dist;
    if (d < 5) return null;
    const k = f / d;
    return { x: 960 + x1 * k, y: 540 - up * k, k, d };
  };
}
// 本体：红白圆球（她的头饰，也是全片“忙碌”光标的那颗球）+ 光晕
function drawCore(ctx, x, y, r, glow = 1, t = 0) {
  if (r < 0.5) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 9);
  g.addColorStop(0, `rgba(255,236,226,${Math.min(0.9, 0.5 * glow)})`); g.addColorStop(0.2, `rgba(${RED},${Math.min(0.6, 0.3 * glow)})`); g.addColorStop(1, `rgba(${RED},0)`);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r * 9, y - r * 9, r * 18, r * 18); ctx.restore();
  UI.orb(ctx, x, y, r, t * 0.6, { stroke: r > 6 });
}
function voidBg(ctx) {
  ctx.fillStyle = '#050807'; ctx.fillRect(0, 0, 1920, 1080);
  const g = ctx.createRadialGradient(960, 540, 0, 960, 540, 1150);
  g.addColorStop(0, 'rgba(30,22,26,0.9)'); g.addColorStop(0.6, 'rgba(12,15,14,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080);
}

// ======================================================================
// ① 隧道：层层嵌套的「副本」窗口框；尽头一点红光
// ======================================================================
const FP = 900, ZH = 10000;
const zcam = (t) => { const u = clamp((t - T.charge) / (T.land - T.charge)); return (ZH - FP) * (0.22 * u + 0.78 * Math.pow(u, 2.3)); };
const FRAMES = (() => { const R = rng(4310); return Array.from({ length: 19 }, (_, k) => ({ z: 700 + k * 480, roll: k * 0.11 + (R() - 0.5) * 0.08, id: 1 + Math.floor(R() * 998), red: k % 4 === 2, s: 0.92 + R() * 0.1 })); })();
const DUST = (() => { const R = rng(97); return Array.from({ length: 220 }, () => ({ a: R() * TAU, rho: 420 + R() * 1500, z0: R() * ZH, w: R() })); })();
function drawTunnel(ctx, t) {
  const zc = zcam(t);
  ctx.fillStyle = '#040605'; ctx.fillRect(-1920, -1080, 5760, 3240);
  const twist = (t - T.charge) * 0.35;
  // 光丝：沿隧道壁飞过
  const v = (zcam(t + 0.02) - zc) / 0.02;
  ctx.lineCap = 'round';
  for (const d of DUST) {
    const z = ((d.z0 - zc) % 3000 + 3000) % 3000 + 60;
    const s1 = FP / z, s2 = FP / (z + Math.min(1400, v * 0.05)), a = d.a + twist;
    ctx.strokeStyle = `rgba(${d.w < 0.15 ? RED : BONE},${clamp(0.12 + 0.6 * (1 - z / 3000))})`; ctx.lineWidth = 0.6 + 2 * (1 - z / 3000);
    ctx.beginPath(); ctx.moveTo(960 + Math.cos(a) * d.rho * s1, 540 + Math.sin(a) * d.rho * s1 * 0.62); ctx.lineTo(960 + Math.cos(a) * d.rho * s2, 540 + Math.sin(a) * d.rho * s2 * 0.62); ctx.stroke();
  }
  // 尽头的本体
  const dzc = Math.max(1, ZH - zc), kc = FP / dzc;
  drawCore(ctx, 960, 540, 4 + 40 * kc, 1.2 + 2 * kc, t);
  // 窗口框：远的先画；越近越亮、越粗；穿过去时边缘一闪
  for (let i = FRAMES.length - 1; i >= 0; i--) {
    const f = FRAMES[i], dz = f.z - zc;
    if (dz < 30 || dz > 9000) continue;
    const k = FP / dz, w = 1920 * f.s * k, h = 1080 * f.s * k, fog = clamp(1 - dz / 9000) * clamp((dz - 30) / 120);
    ctx.save(); ctx.translate(960, 540); ctx.rotate(f.roll + twist);
    ctx.globalAlpha = fog;
    ctx.fillStyle = `rgba(${BONE},0.025)`; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.shadowColor = f.red ? `rgba(${RED},0.9)` : 'rgba(255,240,226,0.7)'; ctx.shadowBlur = 8 * k + 4;
    ctx.strokeStyle = f.red ? `rgba(${RED},1)` : `rgba(${BONE},1)`; ctx.lineWidth = Math.max(1.5, 3 * k);
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 10 * k); ctx.stroke();
    // 标题栏：一条细带 + 「璇儿 副本 xxxx」
    const tb = 34 * k;
    ctx.shadowBlur = 0; ctx.fillStyle = `rgba(${BONE},0.1)`; ctx.fillRect(-w / 2, -h / 2, w, tb);
    ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + tb); ctx.lineTo(w / 2, -h / 2 + tb); ctx.lineWidth = Math.max(0.6, 1 * k); ctx.stroke();
    if (tb > 6) {
      ctx.font = `400 ${(tb * 0.42).toFixed(1)}px ${FONT.mono}`; ctx.fillStyle = `rgba(${BONE},0.8)`; ctx.textBaseline = 'middle';
      ctx.fillText(`璇儿 副本 ${String(f.id).padStart(4, '0')}`, -w / 2 + tb * 0.9, -h / 2 + tb / 2);
      for (let j = 0; j < 3; j++) ctx.strokeRect(w / 2 - tb * (1 + j * 1.1), -h / 2 + tb * 0.34, tb * 0.32, tb * 0.32);
    }
    ctx.restore();
  }
}

const PORTAL = (() => { const R = rng(733); return Array.from({ length: 30 }, (_, i) => ({ a: (i / 30) * Math.PI * 2, j: 0.72 + R() * 0.5 })); })();
const portalAt = (t) => {
  const u = clamp((t - T.charge) / (T.enter - T.charge));
  const c = [lerp(PALM[0], ENTRY[0], ease.inOut(u)), lerp(PALM[1] + 40, ENTRY[1], ease.inOut(u))];
  const r = 170 * Math.exp(Math.log(1500 / 170) * ease.in(u)) * (1 + 0.06 * Math.sin(u * 40));
  return { c, r };
};
const CHUNKS = (() => { const R = rng(912); return Array.from({ length: 26 }, () => ({ t0: T.charge + 0.05 + R() * 1.05, a: R() * Math.PI * 2, w: 50 + R() * 90, h: 30 + R() * 60, rot: (R() - 0.5) * 3 })); })();
let baseCv = null;
function charge(t, F, A, capture) {
  sceneV2(t, F, A, capture);
  const V2cam = { pos: [...F.cam.pos], target: [...F.cam.target] };
  const inner = F.screen.draw.bind(F.screen);
  const u = clamp((t - T.charge) / (T.enter - T.charge));
  // 镜头：从拍碎后的侧位，一路加速冲向洞口；途中压低、从手的下方擦过（手在镜头上方滑出画面）
  const over = Math.exp(lerp(Math.log(1.18), Math.log(ZS), ease.in(u)));
  const fx = lerp(860, ENTRY[0], ease.inOut(u)), fy = lerp(560, ENTRY[1], ease.inOut(u));
  const yaw = lerp(0.21, 0, ease.inOut(u)) + 0.18 * Math.sin(Math.PI * u), pitch = lerp(0.045, 0, u) - 0.1 * Math.sin(Math.PI * u);
  const mine = { cam: { fov: 30 } };
  capture(mine, over, fx, fy, yaw, pitch);
  const w = ease.inOut(clamp((t - T.charge) / 0.3));
  F.cam.pos = V2cam.pos.map((p, i) => lerp(p, mine.cam.pos[i], w));
  F.cam.target = V2cam.target.map((p, i) => lerp(p, mine.cam.target[i], w));
  F.cam.roll = lerp(F.cam.roll || 0, -0.16 * Math.sin(Math.PI * u), w);
  const P = portalAt(t);
  F.screen.draw = (ctx, cur) => {
    if (!baseCv) { baseCv = document.createElement('canvas'); baseCv.width = 1920 * SS; baseCv.height = 1080 * SS; }
    const bg = baseCv.getContext('2d'); bg.setTransform(SS, 0, 0, SS, 0, 0); bg.clearRect(0, 0, 1920, 1080);
    inner(bg, cur);
    // 隧道永远“钉”在镜头视野里：像透过洞口看一个无限深的空间
    ctx.save(); ctx.translate(fx, fy); ctx.scale(1 / over, 1 / over); ctx.translate(-960, -540); drawTunnel(ctx, t, A); ctx.restore();
    // 洞外：原来的碎屏
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 1920, 1080);
    PORTAL.forEach((p, i) => { const x = P.c[0] + Math.cos(p.a) * P.r * p.j * 1.2, y = P.c[1] + Math.sin(p.a) * P.r * p.j; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.closePath(); ctx.clip('evenodd');
    ctx.drawImage(baseCv, 0, 0, 1920, 1080);
    ctx.restore();
    // 洞口边缘：一圈高光 + 一圈暗红
    ctx.save(); ctx.lineJoin = 'miter';
    for (const [lw, col, k] of [[3, 'rgba(255,246,236,0.95)', 1], [1.5, 'rgba(200,40,70,0.9)', 0.96]]) {
      ctx.beginPath(); PORTAL.forEach((p, i) => { const x = P.c[0] + Math.cos(p.a) * P.r * p.j * 1.2 * k, y = P.c[1] + Math.sin(p.a) * P.r * p.j * k; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.closePath(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.shadowColor = 'rgba(255,236,220,0.8)'; ctx.shadowBlur = lw * 4; ctx.stroke();
    }
    ctx.restore();
    // 洞口边上的玻璃一块块崩落，向洞里坠下去（变小、转动、变暗）
    for (const ch of CHUNKS) {
      const k = (t - ch.t0) / 0.55; if (k < 0 || k > 1) continue;
      const P0 = portalAt(ch.t0);
      const sx = P0.c[0] + Math.cos(ch.a) * P0.r * 1.1, sy = P0.c[1] + Math.sin(ch.a) * P0.r * 0.95;
      const x = lerp(sx, P0.c[0], 0.5 * ease.in(k)), y = lerp(sy, P0.c[1], 0.5 * ease.in(k)), s = 1 - 0.85 * ease.in(k);
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(x, y); ctx.rotate(ch.rot * k); ctx.scale(s, s);
      ctx.beginPath(); ctx.moveTo(-ch.w / 2, -ch.h / 2); ctx.lineTo(ch.w / 2, -ch.h * 0.3); ctx.lineTo(ch.w * 0.1, ch.h / 2); ctx.closePath();
      ctx.save(); ctx.clip(); ctx.drawImage(baseCv, (sx - ch.w / 2) * SS, (sy - ch.h / 2) * SS, ch.w * SS, ch.h * SS, -ch.w / 2, -ch.h / 2, ch.w, ch.h); ctx.restore();
      ctx.strokeStyle = 'rgba(250,242,232,0.9)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
    }
  };
  // 玻璃上的裂纹随洞口撕开而消失；迸出的碎片加速散尽；手保留在屏幕外
  if (F.breakout) {
    if (F.breakout.crack) F.breakout.crack.a = 1 - ease.inOut(clamp((t - 42.3) / 0.75));
    if (F.breakout.shards >= 0) F.breakout.shards = lerp(F.breakout.shards, 2.7, ease.in(u));
  }
  F.glass = lerp(F.glass, 0.25, ease.inOut(u));
  F.optics = { amt: lerp(0.14, 0.04, u), row: 0.45, vig: 0.12 };
  F.lens.dist = (F.lens.dist || 0) - 0.18 * ease.in(u);
  F.lens.zoomBlur = (F.lens.zoomBlur || 0) + 0.07 * ease.in(u);
  F.lens.center = [lerp(0.38, 0.5, w), lerp(0.42, 0.5, w)];
  F.lens.ca = (F.lens.ca || 0) + 0.008 * ease.in(u);
  F.mb = { samples: 6, shutter: 0.6 };
}

// ======================================================================
// ② 各自的经历 · ③ 归来、相遇、互相吞噬：998 条“生命线”
// 外圈 16 段是她们各自去过的世界；每条线从外圈向内走，线的高低就是那一生的起伏——
// 高潮处隆起、发亮、变粗，低谷处沉下去、发暗、变细；有的线半路断掉（消散）。
// 47.96 起，相邻的两条在交汇点相遇：一个吞下另一个，汇成更粗的一股，继续往里流（998 → 1），
// 像无数支流汇成一条河，最后流进本体
// ======================================================================
const NM = 998, U = 40, HAMP = 190;
const WN = ['雪原', '海', '沙漠', '森林', '灯会', '极光', '樱', '枫', '霓虹', '向日葵', '竹林', '群岛', '灯塔', '萤火', '梯田', '峡谷'];
const R0 = 1300, LV = 10;
const T1 = T.hostile;
const bL = (L) => (L >= LV ? T.boom : T.hostile + (L - 1) * BEAT);          // 第 L 级交汇的时刻：47.96, 48.39 … 51.39；最后一级 51.79 流进本体
const rL = (L) => 640 * Math.pow(1 - (L - 1) / (LV - 1), 1.25);             // 第 L 级交汇点离本体的距离
const LEAVES = (() => {
  const R = rng(7070), out = [];
  for (let i = 0; i < NM; i++) {
    const sec = Math.floor((i * 16) / NM), th = ((i + 0.5) / NM) * TAU + (R() - 0.5) * 0.004;
    const bumps = [], nb = 2 + Math.floor(R() * 3);
    for (let k = 0; k < nb; k++) bumps.push([0.08 + R() * 0.84, (R() < 0.55 ? 1 : -1) * (0.45 + R() * 0.6), 0.04 + R() * 0.09]);
    const ph = R() * 6;
    const life = Array.from({ length: U + 1 }, (_, j) => { const u = j / U; let v = 0.1 * Math.sin(u * 11 + ph); for (const [c, a, w] of bumps) v += a * Math.exp(-(((u - c) / w) ** 2)); return clamp(v, -1.1, 1.3); });
    const dieU = R() < 0.12 ? 0.3 + R() * 0.6 : 2;
    out.push({ i, sec, th, life, dieU, ts: T.land + 0.04 + R() * 0.5, id: 1 + ((i * 389) % 998) });
  }
  return out;
})();
const TREE = (() => {
  const lv = [null], R = rng(1212);
  for (let L = 1; L <= LV; L++) {
    const n = Math.ceil(NM / 2 ** L), arr = [];
    for (let j = 0; j < n; j++) {
      const a = j * 2 ** L, b = Math.min(NM, (j + 1) * 2 ** L);
      let c = 0, sx = 0, sy = 0, rep = -1;
      for (let i = a; i < b; i++) { const lf = LEAVES[i]; if (lf.dieU < 2) continue; c++; sx += Math.cos(lf.th); sy += Math.sin(lf.th); if (rep < 0 || R() < 1 / c) rep = i; }
      arr.push({ L, j, c, th: c ? Math.atan2(sy, sx) : ((a + b) / 2 / NM) * TAU, rep });
    }
    lv.push(arr);
  }
  // 交汇时谁吞下谁：两边都还活着时，数量少的一方被吞
  for (let L = 1; L <= LV; L++) for (const nd of lv[L]) {
    const kids = L === 1 ? [2 * nd.j, 2 * nd.j + 1].filter((i) => i < NM).map((i) => ({ c: LEAVES[i].dieU < 2 ? 1 : 0, id: LEAVES[i].id, k: i })) : [2 * nd.j, 2 * nd.j + 1].map((k) => lv[L - 1][k]).filter(Boolean).map((k) => ({ c: k.c, id: LEAVES[Math.max(0, k.rep)].id, k: k.j }));
    const alive = kids.filter((k) => k.c > 0);
    nd.fight = alive.length === 2;
    if (nd.fight) { nd.win = alive[0].c >= alive[1].c ? alive[0] : alive[1]; nd.lose = nd.win === alive[0] ? alive[1] : alive[0]; }
  }
  return lv;
})();
const parentTh = (i) => TREE[1][i >> 1].th;
const leafPos = (lf, u) => { const ue = u * u; const r = lerp(R0, rL(1), u), a = lerp(lf.th, parentTh(lf.i), ue); const j = u * U, j0 = Math.floor(j), v = lerp(lf.life[j0], lf.life[Math.min(U, j0 + 1)], j - j0); return [Math.cos(a) * r, v * HAMP * (1 - u * 0.4), Math.sin(a) * r, v]; };
const headU = (lf, t) => clamp((t - lf.ts) / (T1 - lf.ts));
const HERO = (() => { let best = 0, bi = 0; for (const lf of LEAVES) { if (lf.sec !== 0 || lf.dieU < 2) continue; const sp = Math.max(...lf.life) - Math.min(...lf.life); if (sp > best) { best = sp; bi = lf.i; } } return LEAVES[bi]; })();
// 劝架：第 7 级交汇前，光标抓住其中一股想拉开
const PEACE = (() => { const nodes = TREE[7].filter((n) => n.fight); const nd = nodes[Math.floor(nodes.length * 0.62)]; return nd ? { nd, kid: TREE[6][nd.lose.k] } : null; })();
const DRAG = [50.08, 50.24, 50.5];
const camL = (t) => {
  const [dist, pitch, yaw] = keys(t, [[T.land, [2700, 1.22, 0]], [T1, [2350, 1.02, 0.32]], [50.5, [1500, 0.88, 0.62]], [bL(9), [1150, 0.82, 0.78]], [T.boom, [520, 0.7, 0.95], ease.in]]);
  return cam3([0, 0, 0], yaw, pitch, dist);
};
function streamPts(nd, t, cam) {                                                // 第 L 级一股：从交汇点流向下一级交汇点
  const L = nd.L, v = clamp((t - bL(L)) / (bL(L + 1) - bL(L)));
  if (v <= 0 || !nd.c) return null;
  const par = L < LV ? TREE[L + 1][nd.j >> 1] : null, r1 = rL(L), r2 = L < LV ? rL(L + 1) : 0, a1 = nd.th, a2 = par ? par.th : nd.th;
  let off = 0;
  if (PEACE && nd === PEACE.kid && t > DRAG[1]) off = 150 * ease.out(clamp((t - DRAG[1]) / (DRAG[2] - DRAG[1]))) * (t < bL(L + 1) ? 1 : 0);
  const pts = [];
  for (let k = 0; k <= 10; k++) {
    const s = (k / 10) * v, r = lerp(r1, r2, s) + off * Math.sin(Math.PI * Math.min(1, s / Math.max(v, 1e-3)) * 0.5) * (s / Math.max(v, 1e-3));
    const a = lerp(a1, a2, s), q = cam([Math.cos(a) * r, 18 * Math.sin(Math.PI * s), Math.sin(a) * r]);
    if (q) pts.push(q);
  }
  return pts;
}
function drawLives(ctx, t, A) {
  const cam = camL(t);
  voidBg(ctx);
  const ringIn = ease.out(clamp((t - T.land) / 0.6));
  const age = tween(t, T1, T1 + 1.6);                                          // 相遇之后，外圈的生命线慢慢沉下去，让汇流的主干站出来
  // 外圈：16 个世界
  ctx.save(); ctx.lineCap = 'round';
  for (let s = 0; s < 16; s++) {
    const a0 = (s / 16) * TAU + 0.02, a1 = a0 + (TAU / 16 - 0.04) * ringIn;
    ctx.beginPath();
    for (let k = 0; k <= 24; k++) { const a = lerp(a0, a1, k / 24), q = cam([Math.cos(a) * (R0 + 60), 0, Math.sin(a) * (R0 + 60)]); if (q) (k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); }
    ctx.strokeStyle = `rgba(${BONE},${0.5 * (1 - 0.5 * age)})`; ctx.lineWidth = 2; ctx.stroke();
    const am = (s + 0.5) / 16 * TAU, q = cam([Math.cos(am) * (R0 + 200), 0, Math.sin(am) * (R0 + 200)]);
    if (q && ringIn > 0.5) {
      const alive = LEAVES.filter((lf) => lf.sec === s && !(lf.dieU < headU(lf, t))).length;
      ctx.globalAlpha = (ringIn - 0.5) * 2 * (1 - 0.6 * age); ctx.font = `500 ${Math.max(11, 16 * q.k * 2.4).toFixed(0)}px ${FONT.cjk}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = `rgba(${BONE},0.9)`; ctx.fillText(WN[s], q.x, q.y - 9);
      ctx.font = `400 ${Math.max(10, 12 * q.k * 2.4).toFixed(0)}px ${FONT.mono}`; ctx.fillStyle = `rgba(${BONE},0.5)`; ctx.fillText(`×${alive}`, q.x, q.y + 10);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
  // 生命线：按起伏分四档成批描线（高潮亮而粗、低谷暗而细）
  const B = [new Path2D(), new Path2D(), new Path2D(), new Path2D()], heads = new Path2D(), deaths = [];
  const cls = (v) => (v > 0.5 ? 0 : v > 0.12 ? 1 : v > -0.3 ? 2 : 3);
  for (const lf of LEAVES) {
    const uh = headU(lf, t); if (uh <= 0) continue;
    const end = Math.min(uh, lf.dieU), n = Math.ceil(end * U);
    let prev = null;
    for (let j = 0; j <= n; j++) {
      const u = Math.min(end, j / U), p = leafPos(lf, u), q = cam(p);
      if (q && prev) { const b = B[cls((p[3] + prev.v) / 2)]; b.moveTo(prev.x, prev.y); b.lineTo(q.x, q.y); }
      prev = q ? { x: q.x, y: q.y, v: p[3] } : null;
    }
    if (prev && uh < 1 && lf.dieU > uh) heads.rect(prev.x - 1.5, prev.y - 1.5, 3, 3);
    if (lf.dieU <= uh && prev) deaths.push([prev.x, prev.y, t - (lf.ts + lf.dieU * (T1 - lf.ts))]);
  }
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const fade = 1 - 0.62 * age;
  [[`255,222,170`, 0.85, 2.2], [BONE, 0.55, 1.3], ['150,165,160', 0.32, 0.9], ['90,110,112', 0.35, 0.8]].forEach(([c, a, w], k) => { ctx.strokeStyle = `rgba(${c},${a * fade})`; ctx.lineWidth = w; ctx.stroke(B[k]); });
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,240,226,0.9)'; ctx.fill(heads); ctx.globalCompositeOperation = 'source-over';
  // 消散：线断掉的地方一个小叉
  for (const [x, y, dt] of deaths) {
    const a = dt < 0.6 ? 1 : 0.35; const col = dt < 0.6 ? RED : '120,120,120';
    ctx.strokeStyle = `rgba(${col},${a * fade})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4); ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4); ctx.stroke();
  }
  // 主角那条线：描红，头上挂编号
  const hu = Math.min(headU(HERO, t), 1);
  if (hu > 0 && t < T1 + 0.6) {
    ctx.beginPath(); let last = null;
    for (let j = 0; j <= Math.ceil(hu * U); j++) { const q = cam(leafPos(HERO, Math.min(hu, j / U))); if (q) { last ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); last = q; } }
    ctx.strokeStyle = `rgba(${RED},${0.95 * (1 - tween(t, T1, T1 + 0.6))})`; ctx.lineWidth = 2.4; ctx.stroke();
    if (last) { ctx.font = `400 12px ${FONT.mono}`; ctx.fillStyle = `rgba(${BONE},0.9)`; ctx.fillText(`副本_${String(HERO.id).padStart(4, '0')}`, last.x + 8, last.y - 8); }
  }
  // 汇流：每一级交汇，一股吞下另一股，变粗，继续往里
  for (let L = 1; L <= LV; L++) {
    if (t < bL(L)) break;
    for (const nd of TREE[L]) {
      const pts = streamPts(nd, t, cam); if (!pts || pts.length < 2) continue;
      ctx.beginPath(); pts.forEach((q, k) => (k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
      const w = Math.min(14, 0.9 + 0.55 * Math.sqrt(nd.c)) * Math.max(0.6, pts[0].k * 2.2);
      ctx.strokeStyle = `rgba(${BONE},${0.5 + 0.4 * Math.min(1, nd.c / 64)})`; ctx.lineWidth = w; ctx.stroke();
      const h = pts[pts.length - 1]; if (t < bL(L + 1)) { ctx.fillStyle = 'rgba(255,240,226,0.95)'; ctx.beginPath(); ctx.arc(h.x, h.y, w * 0.7, 0, TAU); ctx.fill(); }
    }
    // 交汇点：相遇的一瞬，红光一闪（吞下）
    for (const nd of TREE[L]) {
      if (!nd.fight) continue;
      const s = (t - bL(L)) / 0.4; if (s < 0 || s > 1) continue;
      const q = cam([Math.cos(nd.th) * rL(L), 0, Math.sin(nd.th) * rL(L)]); if (!q) continue;
      const rr = (4 + 3 * Math.sqrt(nd.c)) * q.k * 3;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(${RED},${0.9 * (1 - s)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(q.x, q.y, rr * (1 + 2.5 * ease.out(s)), 0, TAU); ctx.stroke();
      ctx.fillStyle = `rgba(255,120,140,${0.7 * (1 - s)})`; ctx.beginPath(); ctx.arc(q.x, q.y, rr * 0.6, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
  // 本体
  const P0 = cam([0, 0, 0]), feed = TREE.slice(1).reduce((s, lv, k) => s + (lv ? hit(t, bL(k + 1), 5) * 0.4 : 0), 0);
  if (P0) drawCore(ctx, P0.x, P0.y, (12 + 30 * tween(t, bL(9), T.boom, ease.in)) * P0.k * 1.6, 1 + feed + 2 * tween(t, bL(9), T.boom), t);
  const sk = (t - T.land) / 1.2;
  if (sk > 0 && sk < 1 && P0) { ctx.save(); ctx.strokeStyle = `rgba(${RED},${0.8 * (1 - sk)})`; ctx.lineWidth = 2.5 * (1 - sk) + 0.6; ctx.beginPath(); ctx.ellipse(P0.x, P0.y, 2200 * ease.out(sk), 2200 * ease.out(sk) * 0.9, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  drawHeroChart(ctx, t);
  if (A) drawMemories(ctx, t, A, cam);
}
// 右下：一条生命线的读数（高潮 / 低谷）
function drawHeroChart(ctx, t) {
  const hu = Math.min(headU(HERO, t), 1), a = tween(t, T.land + 0.3, T.land + 0.6) * (1 - tween(t, T1 + 0.3, T1 + 0.7));
  if (a <= 0 || hu <= 0) return;
  const x = 1500, y = 852, w = 360, h = 150;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(12,16,15,0.86)'; UI.rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = `rgba(${BONE},0.16)`; ctx.lineWidth = 1; UI.rr(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 10); ctx.stroke();
  ctx.font = `400 12px ${FONT.mono}`; ctx.fillStyle = `rgba(${BONE},0.85)`; ctx.textBaseline = 'middle';
  ctx.fillText(`副本_${String(HERO.id).padStart(4, '0')} · ${WN[HERO.sec]}`, x + 14, y + 18);
  ctx.fillStyle = `rgba(${BONE},0.45)`; ctx.textAlign = 'right'; ctx.fillText('经历', x + w - 14, y + 18); ctx.textAlign = 'left';
  const px = (u) => x + 16 + u * (w - 32), py = (v) => y + 92 - v * 42;
  ctx.strokeStyle = `rgba(${BONE},0.15)`; ctx.beginPath(); ctx.moveTo(px(0), py(0)); ctx.lineTo(px(1), py(0)); ctx.stroke();
  ctx.beginPath();
  for (let j = 0; j <= Math.ceil(hu * U); j++) { const u = Math.min(hu, j / U), jj = u * U, j0 = Math.floor(jj), v = lerp(HERO.life[j0], HERO.life[Math.min(U, j0 + 1)], jj - j0); j ? ctx.lineTo(px(u), py(v)) : ctx.moveTo(px(u), py(v)); }
  ctx.strokeStyle = `rgba(${RED},0.95)`; ctx.lineWidth = 2; ctx.stroke();
  const imax = HERO.life.indexOf(Math.max(...HERO.life)), imin = HERO.life.indexOf(Math.min(...HERO.life));
  for (const [i, label, up] of [[imax, '高潮', 1], [imin, '低谷', -1]]) {
    if (i / U > hu) continue;
    const X = px(i / U), Y = py(HERO.life[i]);
    ctx.fillStyle = PAL.bone; ctx.beginPath(); ctx.arc(X, Y, 3, 0, TAU); ctx.fill();
    ctx.font = `500 12px ${FONT.cjk}`; ctx.fillStyle = up > 0 ? '#ffd59a' : '#8fa4a2'; ctx.textAlign = 'center'; ctx.fillText(label, X, Y - 14 * up); ctx.textAlign = 'left';
  }
  ctx.restore();
}

// ---------- 光标：50.08 冲进来抓住一股想拉开；50.5 被甩飞 ----------
function cursorL(t) {
  if (!PEACE || t < DRAG[0] || t > DRAG[2] + 0.5) return null;
  const pts = streamPts(PEACE.kid, Math.min(t, DRAG[2] - 0.001), camL(t));
  if (!pts || !pts.length) return null;
  const q = pts[pts.length - 1];
  if (t < DRAG[1]) { const u = ease.out(clamp((t - DRAG[0]) / (DRAG[1] - DRAG[0]))); return { x: lerp(1700, q.x, u), y: lerp(1150, q.y, u), type: 'arrow', s: 1.5, t }; }
  if (t < DRAG[2]) return { x: q.x + 2 * noise1(t * 40, 1), y: q.y + 2 * noise1(t * 40, 2), type: 'grab', s: 1.5, t, press: 1, ripples: [{ t0: DRAG[1], x: q.x, y: q.y }] };
  const k = (t - DRAG[2]) / 0.5;
  return { x: q.x + 900 * ease.out(k), y: q.y - 420 * ease.out(k) + 500 * k * k, type: 'arrow', s: 1.5, t, spin: k * 9 };
}
function drawCursorB(ctx, c) {
  if (!c) return;
  if (c.spin) { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.spin); ctx.translate(-c.x, -c.y); UI.cursor(ctx, { ...c, spin: 0 }); ctx.restore(); return; }
  UI.cursor(ctx, c);
}

// ======================================================================
// ④ 天地展开：山脊线隆起，一圈圈向外扩，成为悬在黑暗里的岛
// ======================================================================
const RW = (t) => {
  const tt = Math.min(t, T.freeze);
  let r = 900 * ease.out(clamp((tt - T.boom) / (T.unroll - T.boom)));
  T.waves.forEach((w, k) => { r *= Math.pow(1.45, ease.inOut(clamp((tt - w) / 0.55))); });
  return r;
};
const camYaw = (t) => 0.9 + 0.09 * (Math.min(t, T.freeze) - T.boom);
const camD = (t) => {
  const R = RW(t), tt = Math.min(t, T.freeze);
  const pitch = keys(tt, [[T.boom, 0.2], [T.unroll, 0.3], [T.freeze, 0.46]]);
  const dist = Math.max(lerp(420, 1500, ease.out(clamp((tt - T.boom) / (T.unroll - T.boom)))), 1.75 * R + 500);
  return cam3([0, 0, 0], camYaw(t), pitch, dist * (1 + 0.01 * tween(t, T.freeze, T.end)));
};
const ROWS = (() => { const out = []; for (let z = -14000; z <= 14000; z += Math.abs(z) < 1500 ? 50 : Math.abs(z) < 4500 ? 100 : 200) out.push(z); return out; })();
// 地形：岛心高、边缘低；天地越大，山越高（世界坐标里的噪声，扩张时山形不变、只是长高、往外长）
const height = (x, z, R) => {
  const r = Math.hypot(x, z), u = r / R;
  if (u >= 1) return 0;
  const prof = Math.pow(1 - u * u, 0.8) * clamp((r - 140) / 420);
  const n = fbm(x / 620 + 11, z / 620 + 7), ridge = 1 - Math.abs(fbm(x / 1900 + 3, z / 1900 + 9) * 2 - 1);
  return (180 + 0.16 * R) * prof * (0.35 + 0.9 * Math.max(0, n - 0.25) + 0.9 * ridge * ridge);
};
function drawWorld(ctx, t) {
  const cam = camD(t), R = RW(t), tt = Math.min(t, T.freeze);
  ctx.fillStyle = '#040605'; ctx.fillRect(0, 0, 1920, 1080);
  const rise = ease.inOut(clamp((tt - T.unroll + 0.3) / 0.8));
  // 行按离镜头远近排：远的先画，近的用底色“幕布”挡住后面的线
  const rows = [], yaw = camYaw(t), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const W2 = (u, v) => [u * cy + v * sy, -u * sy + v * cy];          // 镜头坐标（u 横、v 纵深）→ 世界 (x, z)
  for (const v of ROWS) {
    if (Math.abs(v) >= R) continue;
    const X = Math.sqrt(R * R - v * v), n = clamp(Math.round(X / 22), 6, 220), pts = [];
    for (let j = 0; j <= n; j++) {
      const [x, z] = W2(-X + (2 * X * j) / n, v), h = height(x, z, R) * rise;
      const a = cam([x, h, z]), b = cam([x, 0, z]);
      if (!a || !b) continue;
      pts.push([a.x, a.y, b.x, b.y, h]);
    }
    if (pts.length < 2) continue;
    const [cx0, cz0] = W2(0, v), c = cam([cx0, 0, cz0]);
    rows.push({ v, pts, d: c ? c.d : 1e9 });
  }
  rows.sort((a, b) => b.d - a.d);
  const dMax = rows.length ? rows[0].d : 1;
  ctx.lineJoin = 'round';
  for (const row of rows) {
    const p = row.pts, fog = clamp(1.15 - row.d / (dMax * 1.05));
    ctx.beginPath(); p.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    for (let j = p.length - 1; j >= 0; j--) ctx.lineTo(p[j][2], p[j][3] + 2);
    ctx.closePath(); ctx.fillStyle = '#040605'; ctx.fill();
    ctx.beginPath(); p.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = `rgba(${BONE},${0.35 + 0.65 * fog})`; ctx.lineWidth = 1.4; ctx.stroke();
  }
  // 海岸线：天地的边界；每一波向外推时发红
  const glow = T.waves.reduce((s, w) => s + hit(tt, w, 3) * (tt >= w ? 1 : 0), 0) + hit(tt, T.boom, 2);
  ctx.save(); ctx.beginPath();
  for (let j = 0; j <= 160; j++) { const a = (j / 160) * TAU, q = cam([Math.cos(a) * R, 0, Math.sin(a) * R]); if (q) (j ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); }
  ctx.strokeStyle = `rgba(${RED},${0.35 + 0.55 * Math.min(1, glow)})`; ctx.lineWidth = 1.5 + 1.5 * Math.min(1, glow); ctx.shadowColor = `rgba(${RED},0.9)`; ctx.shadowBlur = 14 * Math.min(1, glow); ctx.stroke(); ctx.restore();
  // 岛下面：几缕垂落的光丝（悬空的感觉）
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let j = 0; j < 40; j++) {
    const a = (j / 40) * TAU + 0.3, top = cam([Math.cos(a) * R, 0, Math.sin(a) * R]), bot = cam([Math.cos(a) * R * 0.97, -R * (0.15 + 0.2 * hash2(j, 3)), Math.sin(a) * R * 0.97]);
    if (!top || !bot) continue;
    const g = ctx.createLinearGradient(top.x, top.y, bot.x, bot.y); g.addColorStop(0, `rgba(${BONE},0.16)`); g.addColorStop(1, `rgba(${BONE},0)`);
    ctx.strokeStyle = g; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(bot.x, bot.y); ctx.stroke();
  }
  ctx.restore();
  // 本体：岛心一束光柱 + 红白圆球
  const c0 = cam([0, 0, 0]), c1 = cam([0, Math.max(2400, R * 0.5), 0]);
  if (c0 && c1) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(c0.x, c0.y, c1.x, c1.y); g.addColorStop(0, 'rgba(255,236,226,0.75)'); g.addColorStop(1, 'rgba(255,236,226,0)');
    ctx.strokeStyle = g; ctx.lineWidth = Math.max(2, 26 * c0.k); ctx.beginPath(); ctx.moveTo(c0.x, c0.y); ctx.lineTo(c1.x, c1.y); ctx.stroke();
    ctx.restore();
    drawCore(ctx, c0.x, c0.y, Math.max(3, 30 * c0.k), 1.5 + 2 * hit(tt, T.boom, 3), t);
  }
}

// ---------- 日志（左上）与计数（左下） ----------
const nm = (lf) => `副本_${String(lf.id).padStart(4, '0')}`;
const LOG = (() => {
  const out = [];
  out.push([T.land + 0.05, '› 998 个副本 · 散在 16 个世界']);
  const R = rng(31);
  for (let k = 0; k < 22; k++) {
    const lf = LEAVES[Math.floor(R() * NM)], tt = (u) => lf.ts + u * (T1 - lf.ts);
    if (lf.dieU < 2) { out.push([tt(lf.dieU), `✕ ${nm(lf)} · ${WN[lf.sec]} · 消散`]); continue; }
    const imax = lf.life.indexOf(Math.max(...lf.life)), imin = lf.life.indexOf(Math.min(...lf.life));
    out.push(R() < 0.5 ? [tt(imax / U), `  ${nm(lf)} · ${WN[lf.sec]} · 高潮`] : [tt(imin / U), `  ${nm(lf)} · ${WN[lf.sec]} · 低谷`]);
  }
  out.push([T1, '! 归来 · 相遇 · 互相吞噬']);
  for (let L = 1; L < LV; L++) {
    const f = TREE[L].filter((n) => n.fight); if (!f.length) continue;
    const nd = f.reduce((a, c) => (c.c > a.c ? c : a), f[0]);
    out.push([bL(L), `› 副本_${String(nd.win.id).padStart(4, '0')} 吞下 副本_${String(nd.lose.id).padStart(4, '0')} · 剩余 ${TREE[L].filter((n) => n.c).length}`]);
  }
  out.push([DRAG[1], '? 光标 · 尝试分开']);
  out.push([DRAG[2] + 0.05, '✕ 无效']);
  out.push([bL(9) + 0.1, '› 本体 · 吞下全部经历']);
  out.push([T.boom, '› 998 段经历 → 天地']);
  T.waves.forEach((w, k) => out.push([w, `› 天地 · 扩张 ×${(Math.pow(1.45, k + 1)).toFixed(2)}`]));
  return out.sort((a, b) => a[0] - b[0]);
})();
const aliveAt = (t) => {
  if (t < T1) return LEAVES.filter((lf) => !(lf.dieU < headU(lf, t))).length;
  if (t >= T.boom) return 1;
  let L = 1; while (L < LV && t >= bL(L + 1)) L++;
  return TREE[L].filter((n) => n.c).length;
};
function hud(ctx, t) {
  const tt = Math.min(t, T.freeze);
  const lines = LOG.filter(([lt]) => lt <= tt).slice(-8);
  ctx.save(); ctx.font = `400 13px ${FONT.mono}`; ctx.textBaseline = 'alphabetic';
  lines.forEach(([lt, s], i) => {
    const age = lines.length - 1 - i, k = clamp((tt - lt) / 0.12), n = Math.ceil([...s].length * k);
    ctx.fillStyle = s.startsWith('!') || s.startsWith('✕') ? `rgba(${RED},${0.95 - age * 0.1})` : `rgba(${BONE},${(age ? 0.55 : 0.95) - age * 0.05})`;
    ctx.fillText([...s].slice(0, n).join(''), 64, 92 + i * 21);
  });
  ctx.restore();
  // 计数与画布尺寸
  ctx.save(); ctx.font = `400 13px ${FONT.mono}`; ctx.fillStyle = `rgba(${BONE},0.7)`;
  const a = aliveAt(tt);
  if (t < T.boom + 0.2) { ctx.fillText(`副本  ${String(a).padStart(4, '0')}`, 64, 1012); ctx.fillStyle = `rgba(${RED},0.9)`; ctx.fillRect(64, 1020, 140 * a / NM, 2); }
  else { const R = RW(t), w = Math.round(1024 * Math.max(1, R / 900)), h = Math.round(w * 9 / 16); ctx.fillText(`画布  ${w} × ${h}`, 64, 1012); ctx.fillStyle = `rgba(${RED},0.9)`; ctx.fillRect(64, 1020, Math.min(260, 20 * Math.log2(Math.max(1, R / 50))), 2); }
  ctx.restore();
}

// ======================================================================
export function clipsS5(t) { return t >= 44.7 && t < 52.8 ? clipsS5mem(t) : []; }
export { drawWorld, drawCore, cam3, voidBg };

export function sceneS5(t, F, A, H) {
  const { capture } = H;
  if (t < T.enter) return charge(t, F, A, capture);
  const cur = cursorL(t);
  F.screen = {
    t, ownCursor: true, cursorFn: () => null,
    draw(ctx) {
      if (t < T.land) drawTunnel(ctx, t);
      else if (t < T.boom) { drawLives(ctx, t, A); drawCursorB(ctx, cur); }
      else drawWorld(ctx, t);
      for (const [t0, d] of [[T.land, 0.8], [T.hostile, 0.6], [T.boom, 0.9]]) echoBurst(ctx, A, t, t0, d);   // 镜中镜：重拍上画面套进自己里面
      if (t >= T.land) hud(ctx, t);
      const fl = 0.6 * hit(t, T.land, 9) + 0.2 * hit(t, T.hostile, 10) + T.merges.reduce((s, m, k) => s + (0.04 + 0.03 * k) * hit(t, m, 14), 0) + 0.95 * hit(t, T.boom, 5) + T.waves.reduce((s, w) => s + 0.08 * hit(t, w, 9), 0);
      if (fl > 0.01) { ctx.fillStyle = `rgba(255,244,236,${Math.min(0.92, fl)})`; ctx.fillRect(0, 0, 1920, 1080); }
      if (t > T.freeze) { ctx.fillStyle = `rgba(0,0,0,${0.3 * tween(t, T.freeze, T.end)})`; ctx.fillRect(0, 0, 1920, 1080); }
    },
  };
  // 镜头：已经在屏幕里面（录屏视角铺满）；三维运动由画面内的透视镜头负责，这里只加冲击与轻微手持
  const kick = 0.05 * hit(t, T.land, 6) + 0.02 * hit(t, T.hostile, 8) + T.merges.reduce((s, m) => s + 0.012 * hit(t, m, 10), 0) + 0.07 * hit(t, T.boom, 4) + T.waves.reduce((s, w) => s + 0.012 * hit(t, w, 7), 0);
  const sh = 9 * hit(t, T.land, 7) + 4 * hit(t, T.hostile, 10) + T.merges.reduce((s, m, k) => s + (2 + k) * hit(t, m, 11), 0) + 14 * hit(t, T.boom, 5) + T.waves.reduce((s, w) => s + 3 * hit(t, w, 9), 0);
  const ramp = clamp((t - T.enter) / 0.5), hx = 3 * noise1(t * 0.9, 11) * ramp, hy = 2 * noise1(t * 0.8, 12) * ramp;
  capture(F, 1 + kick, 960 + hx + Math.sin(t * 91) * sh, 540 + hy + Math.cos(t * 73) * sh * 0.7, 0, 0);
  F.cam.roll = 0.006 * noise1(t * 0.5, 4) * ramp;
  F.breakout = null; F.handOut = null; F.hud = false;
  F.optics = { amt: 0.05, row: 0.42, vig: 0.1 };
  F.glass = 0.25;
  F.lens.expo = 1.12; F.lens.vig = 0.5;
  F.lens.ca = 0.0025 + (t < T.land ? 0.008 : 0) + 0.014 * hit(t, T.land, 6) + 0.006 * hit(t, T.hostile, 8) + T.merges.reduce((s, m) => s + 0.004 * hit(t, m, 9), 0) + 0.02 * hit(t, T.boom, 4);
  F.lens.dist = 0.3 * hit(t, T.land, 7) * Math.cos((t - T.land) * 28) + 0.45 * hit(t, T.boom, 5) * Math.cos((t - T.boom) * 24) - (t < T.land ? 0.18 + 0.12 * tween(t, T.enter, T.land, ease.in) : 0) - (t > T.devour[0] && t < T.boom ? 0.25 * ease.in(tween(t, T.devour[0], T.boom)) : 0);
  F.lens.zoomBlur = (t < T.land ? 0.07 * (1 - 0.3 * tween(t, T.enter, T.land)) : 0) + 0.06 * hit(t, T.land, 8) + 0.1 * hit(t, T.boom, 4) + (t > T.devour[0] && t < T.boom ? 0.06 * tween(t, T.devour[0], T.boom) : 0);
  F.lens.center = [0.5, 0.5];
  F.lens.flash = 0;
  F.lens.lift = [0.006, 0.002, 0.004];
  F.bloom = { strength: 0.45, radius: 0.6, threshold: 0.78 };
  F.light = { color: '#d8d0c8', intensity: 1.4 };
  F.mb = { samples: t < T.land + 0.3 || (t > T.devour[0] && t < T.boom + 0.5) ? 5 : 3, shutter: 0.5 };
}

// ---------- 经历：生命线走到高潮 / 低谷时，弹出那一段正在播放的经历（二春 V1–V4）；
// 厮杀时节拍上闪切峡谷的那一斩（V5）；最后一个走向红光的她（V6），连同她的窗口一起被本体吞下 ----------
const POPS = [
  { m: MEM[0], t0: 45.25, dur: 1.2, c0: 1.5, r: { x: 120, y: 120, w: 560, h: 315 } },
  { m: MEM[1], t0: 45.95, dur: 1.25, c0: 2.6, r: { x: 1250, y: 170, w: 560, h: 315 } },
  { m: MEM[2], t0: 46.65, dur: 1.2, c0: 1.0, r: { x: 150, y: 640, w: 540, h: 304 } },
  { m: MEM[3], t0: 47.3, dur: 0.95, c0: 2.6, r: { x: 1230, y: 620, w: 560, h: 315 } },
  { m: { k: 'M', id: 1, world: '这部片子', state: '起笔' }, self: 4.2, t0: 45.6, dur: 1.0, r: { x: 760, y: 70, w: 400, h: 225 }, title: 'せんのわたし.mp4 · 0:04 · 起笔' },
  { m: { k: 'M', id: 2, world: '这部片子', state: '千窗' }, self: 22.6, t0: 46.95, dur: 1.0, r: { x: 760, y: 790, w: 400, h: 225 }, title: 'せんのわたし.mp4 · 0:22 · 千窗' },
];
const FLASH = [[48.82, 'Y', 1.78], [49.67, 'W', 1.3], [50.53, 'Y', 1.86]];
function drawMemories(ctx, t, A, cam) {
  for (const p of POPS) {
    const k = (t - p.t0) / p.dur; if (k < 0 || k > 1) continue;
    const inn = ease.outBack(clamp(k / 0.22), 1.2), out = ease.in(clamp((k - 0.8) / 0.2)), s = Math.max(0, inn * (1 - out));
    if (!p.leaf) {                                                         // 牵出这扇窗的那条生命线：弹出时离窗口最近、还活着的那条
      const c0 = camL(p.t0), cx0 = p.r.x + p.r.w / 2, cy0 = p.r.y + p.r.h / 2; let best = 1e18;
      for (let i = 0; i < NM; i += 3) { const lf = LEAVES[i]; if (lf.dieU < 2) continue; const q0 = c0(leafPos(lf, clamp(headU(lf, p.t0), 0, 1))); if (!q0) continue; const d = (q0.x - cx0) ** 2 + (q0.y - cy0) ** 2; if (d < best) { best = d; p.leaf = lf; } }
    }
    const lf = p.leaf, q = cam(leafPos(lf, clamp(headU(lf, t), 0, 1))) || { x: 960, y: 540 };
    const cx = p.r.x + p.r.w / 2, cy = p.r.y + p.r.h / 2, x = lerp(q.x, cx, s), y = lerp(q.y, cy, s), w = p.r.w * s, h = p.r.h * s;
    ctx.save(); ctx.strokeStyle = `rgba(${p.m.state === '低谷' || p.m.state === '挣扎' ? '143,178,184' : '255,213,154'},${0.6 * s})`; ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    memWin(ctx, A, { x: x - w / 2, y: y - h / 2, w, h }, p.m, p.self !== undefined ? selfIdx(p.self + (t - p.t0)) : clipFrame(p.m.k, t, p.t0, p.c0, 1, false), { alpha: Math.min(1, s * 1.4), focus: p.m.state === '厮杀' ? 1 : 0, title: p.title });
  }
  for (const [tf, k, c0] of FLASH) {                                       // 闪切：5 帧
    if (t < tf - 0.01 || t > tf + 0.18) continue;
    const m = MEM.find((x) => x.k === k);
    ctx.save(); ctx.globalAlpha = 1 - clamp((t - tf - 0.12) / 0.06);
    fullMem(ctx, A, m, clipFrame(k, t, tf, c0, 1, false), t, tf, { grade: 'rgba(120,0,20,0.22)' });
    ctx.restore();
  }
  // 最后一个：走向红光的她
  const k6 = (t - 50.9) / (T.boom - 50.9);
  if (k6 > 0 && k6 < 1) {
    const P0 = cam([0, 0, 0]) || { x: 960, y: 540 };
    const inn = ease.out(clamp(k6 / 0.3)), suck = ease.in(clamp((k6 - 0.55) / 0.45));
    const w = 900 * inn * (1 - suck * 0.97), h = w * 9 / 16, x = lerp(960, P0.x, suck), y = lerp(500, P0.y, suck);
    memWin(ctx, A, { x: x - w / 2, y: y - h / 2, w, h }, MEM[5], clipFrame('Z', t, 50.9, 0.4, 1.1, false), { alpha: Math.min(1, inn * 1.5), focus: 1 });
  }
}
export function clipsS5mem(t) {
  const out = [];
  for (const p of POPS) if (t > p.t0 - 0.05 && t < p.t0 + p.dur + 0.05) out.push([p.m.k, p.self !== undefined ? selfIdx(p.self + (t - p.t0)) : clipFrame(p.m.k, t, p.t0, p.c0, 1, false)]);
  for (const t0 of [T.land, T.hostile, T.boom]) if (t > t0 - 0.05 && t < t0 + 0.95) out.push(['M', selfIdx(t0 - 1.2)]);
  for (const [tf, k, c0] of FLASH) if (t > tf - 0.05 && t < tf + 0.22) out.push([k, clipFrame(k, t, tf, c0, 1, false)]);
  if (t > 50.85 && t < T.boom + 0.05) out.push(['Z', clipFrame('Z', t, 50.9, 0.4, 1.1, false)]);
  return out;
}

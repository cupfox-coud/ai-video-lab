// MiniMax 开场的通用部件：三条贯穿元素（声波 / TAKE 计数器 + 时间码 / 打板）、红蜡笔、角标
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile } from 'remotion';
import { FONT } from '../fonts';
import { COL, EZ, SEGS, T, clamp01, env, lastIdx, lerp, noise, prog, rng, takeAt } from './timeline';

export { Flash, Grain, shake, shakes } from '../intro_gpt/common';
export const A = (p: string) => staticFile(`assets/09_开场_MiniMax/${p}`);
export const FULL: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 };
/** v4 新镜头（TK66 / MiniMax H3，参考 m4_hero + 三视图，开场专用，不与后面面板的图重复）
 *  A：录音棚 0–3 / 打字机 3–5 / 摇臂 5–6.5 / 码头 6.5–8 / 导演椅 8–10；B：天台 0–4 / 影院剪影 4–7.3 / 场记板 7.3–10；C：手握铅笔 */
export const V4 = {
  A: 'assets/09_开场_MiniMax/gen/tk66_v4/A/h3_20261206_144809_782db5f1b494.mp4',
  B: 'assets/09_开场_MiniMax/gen/tk66_v4/B/h3_20261206_145810_c8879c03e57f.mp4',
};
/** 片段：合成时间 at 起播，从素材的 from 秒开始（30 fps） */
export const Clip: React.FC<{ src: string; at: number; from: number; style?: React.CSSProperties }> = ({ src, at, from, style }) => (
  <Sequence from={Math.round(at * 30)} layout="none">
    <OffthreadVideo src={staticFile(src)} muted startFrom={Math.round(from * 30)} style={{ ...FULL, objectFit: 'cover', ...style }} />
  </Sequence>
);

export const Mono: React.FC<{ x: number; y: number; children: React.ReactNode; op?: number; right?: boolean; col?: string; size?: number; ls?: string; weight?: number }> = ({ x, y, children, op = 0.7, right, col = COL.pearl, size = 12, ls = '0.28em', weight = 500 }) => (
  <div style={{ position: 'absolute', [right ? 'right' : 'left']: x, top: y, font: `${weight} ${size}px ${FONT.mono}`, letterSpacing: ls, color: col, opacity: op, whiteSpace: 'nowrap' } as React.CSSProperties}>{children}</div>
);

/** 型号名：系列名描边 + 版本号实心（视觉规矩 5） */
export const SplitName: React.FC<{ series: string; ver: string; size: number; col?: string; verCol?: string; stroke?: number; gap?: number }> = ({ series, ver, size, col = COL.pearl, verCol, stroke = 2, gap = 0.08 }) => (
  <span style={{ font: `400 ${size}px/0.95 ${FONT.display}`, whiteSpace: 'nowrap', letterSpacing: '0.01em' }}>
    <span style={{ color: 'transparent', WebkitTextStroke: `${stroke}px ${col}` }}>{series}</span>
    <span style={{ color: verCol ?? col, marginLeft: `${gap}em` }}>{ver}</span>
  </span>
);

/* ───────── 贯穿元素③：一条声波。每段换一种介质画同一条线（铅笔线 / 胶片声轨 / 轨道波形 / 示波线），
   振幅来自真实音乐包络，所以它永远和你听到的同步 ───────── */
export const Wave: React.FC<{
  t: number; x0: number; x1: number; y: number; amp: number; col: string; w?: number;
  mode?: 'line' | 'bars' | 'pencil'; reveal?: number; pxs?: number; gain?: number; op?: number; seed?: number; step?: number; spike?: { at: number; k: number };
}> = ({ t, x0, x1, y, amp, col, w = 2, mode = 'line', reveal = 1, pxs = 420, gain = 1, op = 1, seed = 1, step, spike }) => {
  const st = step ?? (mode === 'bars' ? 9 : 5);
  const n = Math.floor((x1 - x0) / st);
  const xr = x0 + (x1 - x0) * clamp01(reveal);
  const sample = (x: number) => {
    const ts = t - (x1 - x) / pxs; // 右端是「现在」，往左是刚过去的声音
    let v = ts < 0 ? 0 : env(ts, 'rms') * 0.75 + env(ts, 'hi') * 0.35;
    if (spike) v += spike.k * Math.exp(-Math.pow((x - lerp(x0, x1, 0.5)) / 18, 2)) * 2.2;
    return v * gain;
  };
  if (mode === 'bars') {
    const bars: React.ReactNode[] = [];
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * st;
      if (x > xr) break;
      const v = sample(x) * (0.75 + 0.25 * Math.abs(noise(i * 0.9, seed)));
      const h = Math.max(1, v * amp);
      bars.push(<rect key={i} x={x} y={y - h} width={st * 0.55} height={h * 2} fill={col} />);
    }
    return <svg style={{ ...FULL, overflow: 'visible', opacity: op, pointerEvents: 'none' }}>{bars}</svg>;
  }
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * st;
    if (x > xr) break;
    const v = sample(x);
    const car = Math.sin(i * 1.31 + seed) * 0.6 + Math.sin(i * 0.47 + t * 9 + seed) * 0.4;
    const jit = mode === 'pencil' ? noise(i * 0.37, seed) * 1.6 : 0;
    pts.push(`${x.toFixed(1)},${(y + v * amp * car + jit).toFixed(1)}`);
  }
  const d = pts.length > 1 ? 'M' + pts.join(' L') : '';
  return (
    <svg style={{ ...FULL, overflow: 'visible', opacity: op, pointerEvents: 'none' }}>
      {mode === 'pencil' && <path d={d} fill="none" stroke={col} strokeWidth={w * 0.6} opacity={0.35} transform="translate(0.8 1.2)" />}
      <path d={d} fill="none" stroke={col} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
};

/* ───────── 红蜡笔（选片人的记号）：叉、圈。画出来是逐笔的，有手抖 ───────── */
const rough = (pts: [number, number][], seed: number, j = 2.2) => {
  const r = rng(seed * 131 + 7);
  return pts.map(([x, y]) => [x + (r() - 0.5) * j, y + (r() - 0.5) * j] as [number, number]);
};
const path = (pts: [number, number][]) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L');
/** 逐笔描出一条折线：k 0..1 */
const partial = (pts: [number, number][], k: number) => {
  if (k <= 0) return [] as [number, number][];
  const L: number[] = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tgt = L[L.length - 1] * clamp01(k);
  const out: [number, number][] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (L[i] <= tgt) out.push(pts[i]);
    else { const f = (tgt - L[i - 1]) / (L[i] - L[i - 1]); out.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]); break; }
  }
  return out;
};
const seg = (a: [number, number], b: [number, number], n = 14, bow = 0.04, seed = 1): [number, number][] =>
  rough(Array.from({ length: n + 1 }, (_, i) => {
    const s = i / n, nx = -(b[1] - a[1]), ny = b[0] - a[0];
    const bw = Math.sin(Math.PI * s) * bow;
    return [lerp(a[0], b[0], s) + nx * bw, lerp(a[1], b[1], s) + ny * bw] as [number, number];
  }), seed, 1.6);

export const GreaseX: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; col?: string; sw?: number; seed?: number }> = ({ t, at, x, y, w, h, col = COL.coral, sw = 9, seed = 1 }) => {
  if (t < at) return null;
  const a = seg([x + w * 0.08, y + h * 0.1], [x + w * 0.94, y + h * 0.88], 14, 0.03, seed);
  const b = seg([x + w * 0.9, y + h * 0.08], [x + w * 0.1, y + h * 0.92], 14, -0.04, seed + 9);
  const k1 = EZ.out(prog(t, at, 0.07)), k2 = EZ.out(prog(t, at + 0.06, 0.07));
  return (
    <svg style={{ ...FULL, overflow: 'visible', pointerEvents: 'none' }}>
      {[path(partial(a, k1)), k2 > 0 ? path(partial(b, k2)) : ''].map((d, i) => d && (
        <g key={i}>
          <path d={d} fill="none" stroke={col} strokeWidth={sw} strokeLinecap="round" opacity={0.88} />
          <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={sw * 0.22} strokeLinecap="round" opacity={0.25} transform="translate(-1 -1)" />
        </g>
      ))}
    </svg>
  );
};

/** 红蜡笔圈：一笔绕 1.15 圈，首尾不闭合 */
export const GreaseRing: React.FC<{ t: number; at: number; cx: number; cy: number; rx: number; ry: number; col?: string; sw?: number; seed?: number; dur?: number; tilt?: number }> = ({ t, at, cx, cy, rx, ry, col = COL.coral, sw = 10, seed = 3, dur = 0.22, tilt = -8 }) => {
  if (t < at) return null;
  const r = rng(seed * 71 + 5);
  const N = 60, a0 = -2.2, turns = 1.15;
  const pts: [number, number][] = Array.from({ length: N + 1 }, (_, i) => {
    const s = i / N, a = a0 + s * turns * Math.PI * 2;
    const g = 1 + 0.05 * Math.sin(s * 9 + seed) + (s - 0.5) * 0.06 + (r() - 0.5) * 0.012;
    const ca = Math.cos((tilt * Math.PI) / 180), sa = Math.sin((tilt * Math.PI) / 180);
    const ex = Math.cos(a) * rx * g, ey = Math.sin(a) * ry * g;
    return [cx + ex * ca - ey * sa, cy + ex * sa + ey * ca];
  });
  const d = path(partial(pts, EZ.inOut(prog(t, at, dur))));
  return (
    <svg style={{ ...FULL, overflow: 'visible', pointerEvents: 'none' }}>
      <path d={d} fill="none" stroke={col} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" opacity={0.92} />
      <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={sw * 0.2} strokeLinecap="round" opacity={0.22} transform="translate(-1.5 -1)" />
    </svg>
  );
};

/* ───────── 贯穿元素①：打板。条纹 = 黑白 + 珊瑚红，合上那一下是全片的「节拍器」 ───────── */
export const Sticks: React.FC<{ w: number; h: number; open: number; flip?: boolean }> = ({ w, h, open, flip }) => {
  const stripe = (key: string, y: number) => (
    <g key={key}>
      <rect x={0} y={y} width={w} height={h} fill="#111113" />
      {Array.from({ length: 9 }, (_, i) => (
        <polygon key={i} points={`${i * (w / 8) - 10},${y + h} ${i * (w / 8) + w / 16 - 10},${y + h} ${i * (w / 8) + w / 16 + 30},${y} ${i * (w / 8) + 30},${y}`} fill={i % 2 ? COL.pearl : COL.coral} />
      ))}
    </g>
  );
  return (
    <svg width={w} height={h * 2 + 6} style={{ overflow: 'visible', display: 'block' }}>
      <defs><clipPath id="stk"><rect x={0} y={-400} width={w} height={800} /></clipPath></defs>
      <g clipPath="url(#stk)">
        <g transform={`translate(0 ${h + 6})`}>{stripe('b', 0)}</g>
        <g transform={`rotate(${-open * (flip ? -1 : 1)} ${flip ? w : 0} ${h})`}>{stripe('a', 0)}</g>
      </g>
      <circle cx={flip ? w - 16 : 16} cy={h + 3} r={6} fill="#2A2A2D" stroke="#555" />
    </svg>
  );
};

/* ───────── 贯穿元素②：左下时间码 + REC，右下 TAKE 计数器（名次） ───────── */
const tc = (t: number) => {
  const f = Math.floor(t * 30);
  const p = (v: number) => String(v).padStart(2, '0');
  return `00:00:${p(Math.floor(f / 30))}:${p(f % 30)}`;
};
export const Hud: React.FC<{ t: number; dark?: boolean; op?: number }> = ({ t, dark = true, op = 1 }) => {
  const ink = dark ? COL.pearl : COL.ink;
  const i = Math.max(0, lastIdx(SEGS.map((c) => c[0]), t));
  const [t0, no, en, zh] = SEGS[i];
  const e = EZ.out(prog(t, t0, 0.3));
  const take = takeAt(t);
  const roll = t >= T.S7 && t < T.S8;
  const rec = Math.floor(t * 2) % 2 === 0;
  const sh = dark ? '0 0 12px rgba(0,0,0,.8)' : undefined;
  return (
    <AbsoluteFill style={{ opacity: op * EZ.out(prog(t, 0.08, 0.35)), color: ink, pointerEvents: 'none', textShadow: sh }}>
      {/* 取景框四角 */}
      <svg style={{ ...FULL }}>
        {[[72, 48, 1, 1], [1848, 48, -1, 1], [72, 1032, 1, -1], [1848, 1032, -1, -1]].map(([x, y, sx, sy], k) => (
          <path key={k} d={`M${x} ${y + sy * 26} L${x} ${y} L${x + sx * 26} ${y}`} fill="none" stroke={ink} strokeWidth={1} opacity={0.6} />
        ))}
      </svg>
      <div style={{ position: 'absolute', left: 96, top: 62, display: 'flex', alignItems: 'baseline', gap: 16, whiteSpace: 'nowrap' }}>
        <span style={{ font: `600 13px ${FONT.mono}`, letterSpacing: '0.3em' }}>SC.{no} / 08</span>
        <span style={{ font: `500 13px ${FONT.mono}`, letterSpacing: '0.32em', opacity: e * 0.85 }}>{en}</span>
        <span style={{ font: `700 14px ${FONT.sans}`, letterSpacing: '0.3em', opacity: e * 0.9 }}>{zh}</span>
      </div>
      <svg style={{ position: 'absolute', left: 96, top: 90, width: 300, height: 6, overflow: 'visible' }}>
        {SEGS.map((s, j) => {
          const end = j < SEGS.length - 1 ? SEGS[j + 1][0] : T.DROP;
          const f = clamp01((t - s[0]) / (end - s[0]));
          return <g key={j}><rect x={j * 36} y={0} width={30} height={2} fill={ink} opacity={0.25} /><rect x={j * 36} y={0} width={30 * f} height={2} fill={j === i ? COL.coral : ink} opacity={0.85} /></g>;
        })}
      </svg>
      <div style={{ position: 'absolute', right: 96, top: 62, textAlign: 'right', font: `500 11px ${FONT.mono}`, letterSpacing: '0.3em', opacity: 0.75, whiteSpace: 'nowrap' }}>
        MINIMAX · 上海
        <div style={{ marginTop: 6, opacity: 0.7 }}>DATA 2026.12.06</div>
      </div>
      {/* 时间码 + REC */}
      <div style={{ position: 'absolute', left: 96, bottom: 62, display: 'flex', alignItems: 'center', gap: 14, font: `500 15px ${FONT.mono}`, letterSpacing: '0.18em', whiteSpace: 'nowrap' }}>
        <svg width={14} height={14}><circle cx={7} cy={7} r={6} fill={COL.coral} opacity={rec ? 1 : 0.25} /></svg>
        <span style={{ fontWeight: 600 }}>REC</span>
        <span style={{ opacity: 0.85, fontVariantNumeric: 'tabular-nums' }}>TC {tc(t)}</span>
        <span style={{ opacity: 0.5, fontSize: 11, letterSpacing: '0.3em' }}>30 FPS · 16:9</span>
      </div>
      {/* TAKE：名次（打板起出现；收工那一拍从 14 滚到 5） */}
      {take != null && t < T.S8 && (
        <div style={{ position: 'absolute', right: 96, bottom: 56, textAlign: 'right', whiteSpace: 'nowrap', opacity: EZ.out(prog(t, T.S3, 0.25)) }}>
          <div style={{ font: `600 11px ${FONT.mono}`, letterSpacing: '0.32em', opacity: 0.65 }}>TAKE · 厂商榜名次</div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: 12, marginTop: 4 }}>
            <span style={{ font: `400 ${roll ? 76 : 58}px/1 ${FONT.display}`, color: take <= 5 ? COL.coral : ink, fontVariantNumeric: 'tabular-nums', transform: roll ? `translateY(${noise(t * 20, 2) * 2}px)` : undefined }}>{String(take).padStart(2, '0')}</span>
            {take <= 5 && <span style={{ font: `500 13px ${FONT.mono}`, letterSpacing: '0.2em', opacity: 0.6 }}>/ 15</span>}
          </div>
          <div style={{ font: `500 11px ${FONT.mono}`, letterSpacing: '0.26em', opacity: 0.6, marginTop: 4 }}>{take <= 5 ? 'SNAPSHOT 2026.12.06' : 'SNAPSHOT 2026.11.26'}</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/** 纸面质感：轻微纤维 + 四角暗 */
export const Paper: React.FC<{ tone?: string }> = ({ tone = COL.paper }) => (
  <AbsoluteFill style={{ background: tone }}>
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 75% at 50% 50%, transparent 55%, rgba(60,50,40,.16) 100%)' }} />
  </AbsoluteFill>
);

export const Vignette: React.FC<{ k?: number }> = ({ k = 0.7 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 78% 72% at 50% 48%, transparent 48%, rgba(0,0,0,${k}) 100%)`, pointerEvents: 'none' }} />
);

/* ───────── 镜头路径：分段关键帧 [t, fx, fy, s]，fx/fy 是要放到画面中心的点（平面坐标） ───────── */
export type CamKey = [number, number, number, number];
export const camAt = (t: number, keys: CamKey[], ease = EZ.inOut) => {
  if (t <= keys[0][0]) return { fx: keys[0][1], fy: keys[0][2], s: keys[0][3] };
  for (let i = 1; i < keys.length; i++) {
    const [t1, x1, y1, s1] = keys[i];
    const [t0, x0, y0, s0] = keys[i - 1];
    if (t <= t1) {
      const k = ease(clamp01((t - t0) / (t1 - t0)));
      return { fx: lerp(x0, x1, k), fy: lerp(y0, y1, k), s: lerp(s0, s1, k) };
    }
  }
  const l = keys[keys.length - 1];
  return { fx: l[1], fy: l[2], s: l[3] };
};
/** 把平面坐标 (fx, fy) 放到屏幕 (cx, cy)，缩放 s */
export const camCss = (c: { fx: number; fy: number; s: number }, cx = 960, cy = 540): React.CSSProperties => ({
  position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${cx - c.fx * c.s}px, ${cy - c.fy * c.s}px) scale(${c.s})`,
});

/* ───────── 2.5D 视差：底图 → 中间层（巨字，夹在她身后）→ 角色层。cam.x/y 是镜头平移，s 是推近 ───────── */
export const Parallax: React.FC<{ plate: string; char: string; x: number; y: number; s: number; mid?: React.ReactNode; front?: React.ReactNode; filter?: string; charFilter?: string; charPop?: number }> = ({ plate, char, x, y, s, mid, front, filter, charFilter, charPop = 0 }) => (
  // 底图里本来就有她（没有干净背景），所以三层位移差压得很小、底图虚一点：差出来的那一圈像景深光晕，不会出现双影
  <AbsoluteFill style={{ overflow: 'hidden', filter }}>
    <AbsoluteFill style={{ transform: `translate(${x * 0.86}px, ${y * 0.86}px) scale(${s})`, transformOrigin: '55% 60%' }}>
      <Img src={A(plate)} style={{ ...FULL, objectFit: 'cover', filter: 'blur(2.5px) brightness(.8)' }} />
    </AbsoluteFill>
    {mid && <AbsoluteFill style={{ transform: `translate(${x * 0.93}px, ${y * 0.93}px) scale(${s})`, transformOrigin: '55% 60%' }}>{mid}</AbsoluteFill>}
    <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(${s * (1 + charPop)})`, transformOrigin: '55% 60%' }}>
      <Img src={A(char)} style={{ ...FULL, objectFit: 'cover', filter: charFilter }} />
    </AbsoluteFill>
    {front}
  </AbsoluteFill>
);

/** 取景器：四角 + 中心十字 + 安全框，片场的「ACTION」画面 */
export const Viewfinder: React.FC<{ t: number; label: string; take: string; col?: string }> = ({ t, label, take, col = COL.pearl }) => (
  <AbsoluteFill style={{ pointerEvents: 'none' }}>
    <svg style={{ ...FULL }}>
      <rect x={180} y={120} width={1560} height={840} fill="none" stroke={col} strokeWidth={1} opacity={0.35} strokeDasharray="4 10" />
      <line x1={940} x2={980} y1={540} y2={540} stroke={col} strokeWidth={1.5} opacity={0.7} />
      <line x1={960} x2={960} y1={520} y2={560} stroke={col} strokeWidth={1.5} opacity={0.7} />
      {Array.from({ length: 11 }, (_, i) => <line key={i} x1={1780} x2={i % 5 ? 1792 : 1800} y1={330 + i * 42} y2={330 + i * 42} stroke={col} opacity={0.6} />)}
      <polygon points={`1772,${330 + 420 * (0.5 + 0.4 * noise(t * 2, 4))} 1764,${324 + 420 * (0.5 + 0.4 * noise(t * 2, 4))} 1764,${336 + 420 * (0.5 + 0.4 * noise(t * 2, 4))}`} fill={COL.coral} />
    </svg>
    <div style={{ position: 'absolute', left: 200, top: 136, font: `600 14px ${FONT.mono}`, letterSpacing: '0.3em', color: col, whiteSpace: 'nowrap', textShadow: '0 0 10px rgba(0,0,0,.8)' }}>
      <span style={{ color: COL.coral }}>● </span>{label}
    </div>
    <div style={{ position: 'absolute', right: 200, top: 136, font: `600 14px ${FONT.mono}`, letterSpacing: '0.3em', color: col, whiteSpace: 'nowrap', textShadow: '0 0 10px rgba(0,0,0,.8)' }}>{take}</div>
  </AbsoluteFill>
);

/** 胶片漏光：一道暖色光从一侧扫过 */
export const Leak: React.FC<{ t: number; at: number; dur?: number; col?: string; from?: 'left' | 'right'; k?: number }> = ({ t, at, dur = 0.5, col = 'rgba(255,150,110,', from = 'left', k = 0.6 }) => {
  const p = prog(t, at, dur);
  if (t < at || p >= 1) return null;
  const x = from === 'left' ? lerp(-40, 120, p) : lerp(140, -20, p);
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse 45% 90% at ${x}% 40%, ${col}${(k * Math.sin(Math.PI * p)).toFixed(3)}) 0%, ${col}0) 70%)`, mixBlendMode: 'screen', pointerEvents: 'none' }} />;
};

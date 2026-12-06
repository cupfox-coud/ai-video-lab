// Muse 开场的通用部件：素材片段、滤镜（蓝晒 / 铅印 / 大理石）、贯穿元素（一根线 / 快门读数 / ‿→∞）、古籍版心
import React from 'react';
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile } from 'remotion';
import { FONT } from '../fonts';
import { COL, EZ, SEGS, T, clamp01, lerp, noise, prog, segIdx } from './timeline';

export { Flash, Grain, shake, shakes } from '../intro_gpt/common';
export const FULL: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 };

/** TK66 / MiniMax H3 新镜头（参考原设 p13 / p14，开场专用，不与后面面板的图重复）
 *  A：书房远景 0–2.4 / 趴睡俯拍 2.5–4.9 / 半睁一只眼又闭上 5.0–6.9 / 伸懒腰打哈欠揉眼 7.0–8.9 / 金光里睁眼 9.0–10.1
 *  B / C：见 MuseIntro 顶部注释 */
const G = 'assets/09_开场_Muse/gen/tk66';
export const V = {
  A: `${G}/A/h3_20261206_180825_2392603bc9e4.mp4`,
  B: `${G}/B/h3_20261206_181512_40b54d2f2f56.mp4`,
  C: `${G}/C/h3_20261206_182211_4abd2ceac624.mp4`,
};
/** 片段：合成时间 at 起播，从素材的 from 秒开始 */
export const Clip: React.FC<{ src: string; at: number; from: number; style?: React.CSSProperties; rate?: number }> = ({ src, at, from, style, rate = 1 }) => (
  <Sequence from={Math.round(at * 30)} layout="none">
    <OffthreadVideo src={staticFile(src)} muted playbackRate={rate} startFrom={Math.round((from * 30) / rate)} style={{ ...FULL, objectFit: 'cover', ...style }} />
  </Sequence>
);

/* ───────── 滤镜：每段换一种「介质」 ───────── */
export const Filters: React.FC<{ seed?: number }> = ({ seed = 3 }) => (
  <svg style={{ position: 'absolute', width: 0, height: 0 }}>
    <defs>
      {/* 蓝晒：亮度映射到普鲁士蓝 → 纸白 */}
      <filter id="cyanotype" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values="0.30 0.59 0.11 0 0  0.30 0.59 0.11 0 0  0.30 0.59 0.11 0 0  0 0 0 1 0" />
        <feComponentTransfer>
          <feFuncR type="table" tableValues="0.02 0.09 0.42 0.92" />
          <feFuncG type="table" tableValues="0.06 0.23 0.62 0.95" />
          <feFuncB type="table" tableValues="0.14 0.42 0.78 0.97" />
        </feComponentTransfer>
      </filter>
      {/* 铅印：边缘吃墨不匀 */}
      <filter id="press" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={2.5} result="d" />
        <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves={3} seed={seed + 7} result="n2" />
        <feColorMatrix in="n2" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.2 2.55" result="holes" />
        <feComposite in="d" in2="holes" operator="in" />
      </filter>
      {/* 大理石浮雕：灰度 + 浮雕卷积，压成冷白石色 */}
      <filter id="marble" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values="0.30 0.59 0.11 0 0  0.30 0.59 0.11 0 0  0.30 0.59 0.11 0 0  0 0 0 1 0" result="lum" />
        <feConvolveMatrix in="lum" order="3" kernelMatrix="-2 -1 0 -1 1 1 0 1 2" divisor="1" bias="0.5" preserveAlpha="true" result="emb" />
        <feComposite in="lum" in2="emb" operator="arithmetic" k1="0" k2="0.55" k3="0.75" k4="-0.12" result="mix" />
        <feComponentTransfer in="mix">
          <feFuncR type="table" tableValues="0.18 0.62 0.93 0.99" />
          <feFuncG type="table" tableValues="0.18 0.61 0.91 0.97" />
          <feFuncB type="table" tableValues="0.19 0.60 0.88 0.94" />
        </feComponentTransfer>
      </filter>
      {/* 大理石纹 */}
      <filter id="veins" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="turbulence" baseFrequency="0.0035 0.011" numOctaves={4} seed={11} result="t" />
        <feColorMatrix in="t" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.33  0 0 0 0 0.31  -2.4 0 0 0 1.05" />
      </filter>
      {/* 纸纤维 */}
      <filter id="fiber" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves={4} seed={5} result="t" />
        <feColorMatrix in="t" type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.33  0 0 0 0 0.22  0 0 0 -1.1 0.55" result="blot" />
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={8} result="f" />
        <feColorMatrix in="f" type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 -1.2 0.7" result="fine" />
        <feMerge><feMergeNode in="blot" /><feMergeNode in="fine" /></feMerge>
      </filter>
    </defs>
  </svg>
);

/** 纸：底色 + 纤维 + 四角暗 */
export const Paper: React.FC<{ tone?: string; fiber?: number }> = ({ tone = COL.paper, fiber = 0.5 }) => (
  <AbsoluteFill style={{ background: tone }}>
    <svg style={{ ...FULL, opacity: fiber }}><rect width={1920} height={1080} filter="url(#fiber)" /></svg>
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 75% at 50% 50%, transparent 52%, rgba(70,52,30,.22) 100%)' }} />
  </AbsoluteFill>
);

export const Vignette: React.FC<{ k?: number }> = ({ k = 0.7 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 78% 72% at 50% 48%, transparent 46%, rgba(0,0,0,${k}) 100%)`, pointerEvents: 'none' }} />
);

/* ───────── 贯穿元素①：一根线（羊毛白）。沿任意 path 画出来；reveal 0–1 ───────── */
export const Thread: React.FC<{ d: string; reveal?: number; col?: string; w?: number; op?: number; glow?: boolean; len?: number }> = ({ d, reveal = 1, col = COL.pearl, w = 3, op = 1, glow = true, len = 4000 }) => {
  if (reveal <= 0) return null;
  const dash = { strokeDasharray: `${len} ${len}`, strokeDashoffset: len * (1 - clamp01(reveal)) };
  return (
    <svg style={{ ...FULL, overflow: 'visible', opacity: op, pointerEvents: 'none' }}>
      {glow && <path d={d} fill="none" stroke={col} strokeWidth={w * 4} opacity={0.12} strokeLinecap="round" style={{ ...dash, filter: 'blur(4px)' }} />}
      <path d={d} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" style={dash} />
      {/* 羊毛的绒：一条错位的细线 */}
      <path d={d} fill="none" stroke={col} strokeWidth={w * 0.35} opacity={0.55} strokeLinecap="round" transform="translate(0.8 -1.4)" style={{ ...dash, strokeDasharray: `3 5 ${len}` }} />
    </svg>
  );
};

/** 一根横着的线，带一点慵懒的下垂和随音乐的轻颤；把 (x0,y)→(x1,y) 的线做成 path */
export const sagPath = (x0: number, x1: number, y: number, sag: number, wob = 0, t = 0, seed = 1, n = 48) => {
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = lerp(x0, x1, u);
    const yy = y + sag * Math.sin(Math.PI * u) + wob * Math.sin(Math.PI * u) * Math.sin(u * 9 + t * 40 + seed);
    pts.push(`${x.toFixed(1)},${yy.toFixed(1)}`);
  }
  return 'M' + pts.join(' L');
};

/* ───────── 贯穿元素③：闭着的眼 ‿ → 睁开 → ∞。open 0 = ‿，1 = 眼睛，inf 0–1 = 翻成 ∞ ───────── */
export const EyeGlyph: React.FC<{ x: number; y: number; s: number; open?: number; inf?: number; col?: string; w?: number; op?: number }> = ({ x, y, s, open = 0, inf = 0, col = COL.pearl, w = 2, op = 1 }) => {
  const N = 64;
  const pts: string[] = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    // 眼形：上眼睑随 open 抬起；∞（伯努利双纽线）与之插值
    const ex = Math.cos(a), ey = a < Math.PI ? Math.sin(a) * 0.42 : Math.sin(a) * 0.42 * open;
    const d = 1 + Math.sin(a) ** 2;
    const lx = (Math.cos(a) / d) * 1.25, ly = (Math.sin(a) * Math.cos(a) / d) * 1.25;
    const px = lerp(ex, lx, inf), py = lerp(ey, ly, inf);
    pts.push(`${(x + px * s).toFixed(1)},${(y + py * s).toFixed(1)}`);
  }
  return (
    <svg style={{ ...FULL, overflow: 'visible', opacity: op, pointerEvents: 'none' }}>
      <path d={'M' + pts.join(' L') + 'Z'} fill="none" stroke={col} strokeWidth={w} strokeLinejoin="round" />
      {open > 0.6 && inf < 0.5 && s < 100 && <circle cx={x} cy={y - s * 0.02} r={s * 0.16 * (open - 0.6) / 0.4} fill={col} opacity={1 - inf * 2} />}
    </svg>
  );
};

/** 慵懒的眨眼：上下眼睑合上再懒洋洋地张开（镜头语汇）。k 0 = 全开，1 = 全闭 */
export const Lids: React.FC<{ k: number; col?: string }> = ({ k, col = '#050608' }) => {
  if (k <= 0.001) return null;
  const h = 560 * k;
  const curve = (top: boolean) => {
    const y = top ? h : 1080 - h;
    const bow = 140 * (1 - k);
    return top ? `M0 0 L1920 0 L1920 ${y} Q960 ${y + bow} 0 ${y} Z` : `M0 1080 L1920 1080 L1920 ${y} Q960 ${y - bow} 0 ${y} Z`;
  };
  return (
    <svg style={{ ...FULL, pointerEvents: 'none' }}>
      <defs><filter id="lidblur"><feGaussianBlur stdDeviation={18} /></filter></defs>
      <path d={curve(true)} fill={col} filter="url(#lidblur)" />
      <path d={curve(false)} fill={col} filter="url(#lidblur)" />
    </svg>
  );
};
/** 眨眼曲线：at 起合眼（close 秒），停 hold 秒，再慢慢睁开（open 秒） */
export const blinkAt = (t: number, at: number, close = 0.12, hold = 0.04, open = 0.3) => {
  if (t < at) return 0;
  if (t < at + close) return EZ.in(prog(t, at, close));
  if (t < at + close + hold) return 1;
  return 1 - EZ.lazy(prog(t, at + close + hold, open));
};

/* ───────── 镜头框：古籍版心（四角折角 + 书眉 + 页码）＋ 贯穿元素②：右下快门读数 ───────── */
export const Folio: React.FC<{ t: number; dark?: boolean; op?: number }> = ({ t, dark = true, op = 1 }) => {
  const ink = dark ? COL.pearl : COL.ink;
  const i = segIdx(t);
  const s = SEGS[i];
  const e = EZ.out(prog(t, s.at, 0.35));
  const sh = dark ? '0 0 14px rgba(0,0,0,.85)' : undefined;
  // 快门：段起点一拍「咔」地换档，换档那一下数字从上方掉进来
  const shift = (1 - EZ.out(prog(t, s.at, 0.22))) * -26;
  const climax = t >= T.EYE;
  const shutCol = climax ? COL.goldHi : i >= 5 ? COL.blue : ink;
  const eyeOpen = t < T.EYE ? 0 : EZ.out(prog(t, T.EYE, 0.3));
  // 半睁一下又闭上（与 01 段镜头同步）
  const peek = t > 1.9 && t < 2.7 ? Math.sin(Math.PI * prog(t, 1.9, 0.8)) * 0.55 : 0;
  return (
    <AbsoluteFill style={{ opacity: op * EZ.out(prog(t, 0.1, 0.6)), color: ink, pointerEvents: 'none', textShadow: sh }}>
      {/* 四角折角：发丝线 + 一个小三角 */}
      <svg style={{ ...FULL }}>
        {[[64, 44, 1, 1], [1856, 44, -1, 1], [64, 1036, 1, -1], [1856, 1036, -1, -1]].map(([x, y, sx, sy], k) => (
          <g key={k} opacity={0.65}>
            <path d={`M${x} ${y + sy * 34} L${x} ${y} L${x + sx * 34} ${y}`} fill="none" stroke={ink} strokeWidth={1} />
            <path d={`M${x + sx * 6} ${y + sy * 6} L${x + sx * 16} ${y + sy * 6} L${x + sx * 6} ${y + sy * 16} Z`} fill={ink} opacity={0.5} />
          </g>
        ))}
        <line x1={96} x2={1824} y1={98} y2={98} stroke={ink} strokeWidth={0.6} opacity={0.22} />
      </svg>
      {/* 书眉 */}
      <div style={{ position: 'absolute', left: 96, top: 62, display: 'flex', alignItems: 'baseline', gap: 18, whiteSpace: 'nowrap' }}>
        <span style={{ font: `italic 300 15px ${FONT.serif}`, letterSpacing: '0.16em', opacity: 0.85 }}>Musa · 缪斯手稿</span>
        <span style={{ font: `500 11px ${FONT.mono}`, letterSpacing: '0.36em', opacity: 0.55 }}>META · LLAMA → MUSE</span>
      </div>
      <div style={{ position: 'absolute', right: 96, top: 62, textAlign: 'right', whiteSpace: 'nowrap', font: `500 11px ${FONT.mono}`, letterSpacing: '0.32em', opacity: 0.6 }}>DATA 2026.12.06</div>
      {/* 页码 + 段名 */}
      <div style={{ position: 'absolute', left: 96, bottom: 58, display: 'flex', alignItems: 'baseline', gap: 16, whiteSpace: 'nowrap' }}>
        <span style={{ font: `400 34px/1 ${FONT.display}`, letterSpacing: '0.02em' }}>{s.no}</span>
        <span style={{ font: `500 12px ${FONT.mono}`, letterSpacing: '0.3em', opacity: 0.55 }}>/ 08</span>
        <span style={{ font: `500 13px ${FONT.mono}`, letterSpacing: '0.34em', opacity: 0.85 * e, marginLeft: 10 }}>{s.en}</span>
        <span style={{ font: `300 15px ${FONT.serif}`, letterSpacing: '0.4em', opacity: 0.9 * e }}>{s.zh}</span>
      </div>
      {/* 快门读数：曝光越来越短 = 她越来越清醒 */}
      <div style={{ position: 'absolute', right: 96, bottom: 54, textAlign: 'right', whiteSpace: 'nowrap' }}>
        <div style={{ font: `500 10px ${FONT.mono}`, letterSpacing: '0.36em', opacity: 0.6 }}>SHUTTER · 快门</div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 18, marginTop: 6 }}>
          <div style={{ position: 'relative', width: 58, height: 30 }}>
            <EyeGlyph x={29} y={15} s={24} open={Math.max(eyeOpen, peek)} col={climax ? COL.goldHi : ink} w={1.6} />
          </div>
          <span style={{ font: `400 52px/1 ${FONT.display}`, color: shutCol, transform: `translateY(${shift}px)`, opacity: lerp(0.2, 1, EZ.out(prog(t, s.at, 0.22))), fontVariantNumeric: 'tabular-nums' }}>{s.shutter}</span>
        </div>
      </div>
      {/* 八格进度 */}
      <svg style={{ position: 'absolute', right: 96, bottom: 40, width: 280, height: 4, overflow: 'visible' }}>
        {SEGS.map((g, j) => {
          const end = j < SEGS.length - 1 ? SEGS[j + 1].at : T.DROP;
          const f = clamp01((t - g.at) / (end - g.at));
          return <g key={j}><rect x={j * 35} y={0} width={29} height={1.5} fill={ink} opacity={0.22} /><rect x={j * 35} y={0} width={29 * f} height={1.5} fill={j === i ? (climax ? COL.goldHi : COL.blue) : ink} opacity={0.9} /></g>;
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** 慵懒漂移：很慢的呼吸式镜头（缩放 + 平移），每段不同种子 */
export const drowse = (t: number, seed: number, amp = 1) => ({
  x: noise(t * 0.35, seed) * 14 * amp,
  y: noise(t * 0.3, seed + 4) * 10 * amp,
  r: noise(t * 0.25, seed + 9) * 0.35 * amp,
});
export const camT = (x: number, y: number, s: number, r = 0, ox = 960, oy = 540): React.CSSProperties => ({
  ...FULL, transform: `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`, transformOrigin: `${ox}px ${oy}px`,
});

/** 小字（mono），双语微排版用 */
export const Mono: React.FC<{ x: number; y: number; children: React.ReactNode; op?: number; right?: boolean; col?: string; size?: number; ls?: string; weight?: number; style?: React.CSSProperties }> = ({ x, y, children, op = 0.7, right, col, size = 12, ls = '0.3em', weight = 500, style }) => (
  <div style={{ position: 'absolute', [right ? 'right' : 'left']: x, top: y, font: `${weight} ${size}px ${FONT.mono}`, letterSpacing: ls, color: col, opacity: op, whiteSpace: 'nowrap', ...style } as React.CSSProperties}>{children}</div>
);

/** 逐字慢慢浮出（慵懒地伸展：字距从紧到松） */
export const Lazy: React.FC<{ t: number; at: number; text: string; dur?: number; font: string; ls0?: number; ls1?: number; col?: string; style?: React.CSSProperties }> = ({ t, at, text, dur = 0.9, font, ls0 = -0.02, ls1 = 0.12, col, style }) => {
  const k = EZ.lazy(prog(t, at, dur));
  if (t < at) return null;
  return <div style={{ font, color: col, letterSpacing: `${lerp(ls0, ls1, k)}em`, opacity: EZ.out(prog(t, at, dur * 0.5)), filter: k < 0.98 ? `blur(${(1 - k) * 6}px)` : undefined, whiteSpace: 'nowrap', ...style }}>{text}</div>;
};

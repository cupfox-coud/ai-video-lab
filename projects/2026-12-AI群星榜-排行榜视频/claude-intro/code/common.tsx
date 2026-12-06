// 开场的通用部件：胶片颗粒、暗角、时辰小字、竖排字幕、烛火、青烟、全屏底图
import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { FONT_INTRO } from './fonts';
import { COL, EZ, clamp01, lerp, noise, prog, rng } from './timeline';

export const A = (p: string) => staticFile(`assets/09_开场_Claude/${p}`);
export const FULL: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 };

/** 全屏底图（生成图是 1672×941，等比铺满 1920×1080） */
export const Plate: React.FC<{ src: string; style?: React.CSSProperties }> = ({ src, style }) => (
  <Img src={A(src)} style={{ ...FULL, objectFit: 'cover', ...style }} />
);

/** 胶片颗粒：4 张预生成噪声图，每帧换一张并随机平移 */
export const Grain: React.FC<{ t: number; amount?: number }> = ({ t, amount = 0.09 }) => {
  const f = Math.floor(t * 30);
  const r = rng(f * 7919 + 13);
  const ox = Math.floor(r() * 512), oy = Math.floor(r() * 512);
  return (
    <AbsoluteFill
      style={{
        backgroundImage: `url(${A(`derived/grain_${f % 4}.png`)})`,
        backgroundPosition: `${ox}px ${oy}px`,
        mixBlendMode: 'overlay',
        opacity: amount,
        pointerEvents: 'none',
      }}
    />
  );
};

export const Vignette: React.FC<{ k?: number }> = ({ k = 0.75 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 70% at 50% 48%, transparent 45%, rgba(0,0,0,${k}) 100%)` }} />
);

const HOURS: [number, string, string, string][] = [
  // 开始时刻, 罗马数字, 拉丁时辰, 中文
  [0, 'I', 'MATINS', '晨祷'],
  [4.017, 'II', 'LAUDS', '赞美经'],
  [7.886, 'III', 'SEXT', '午时经'],
  [9.82, 'IV', 'NONE', '午后经'],
  [11.754, 'V', 'VESPERS', '晚祷'],
  [13.689, 'VI', 'COMPLINE', '夜祷'],
];

/** 左上角时辰：把一生压缩进一夜；右上角是真实语境（数据快照） */
export const HoursLabel: React.FC<{ t: number; dark?: boolean; left?: number }> = ({ t, dark, left = 64 }) => {
  let i = 0;
  HOURS.forEach((h, j) => { if (t >= h[0]) i = j; });
  const [t0, roman, lat, zh] = HOURS[i];
  const e = EZ.out(prog(t, t0, 0.5));
  const ink = dark ? 'rgba(43,30,22,.78)' : 'rgba(237,230,218,.72)';
  const line = dark ? 'rgba(43,30,22,.35)' : 'rgba(237,230,218,.28)';
  const intro = EZ.out(prog(t, 0.16, 0.8));
  return (
    <AbsoluteFill style={{ opacity: intro }}>
      <div style={{ position: 'absolute', left, top: 46, display: 'flex', alignItems: 'baseline', gap: 14, color: ink }}>
        <span style={{ font: `500 13px ${FONT_INTRO.mono}`, letterSpacing: '0.32em', opacity: e }}>{roman} · {lat}</span>
        <span style={{ font: `400 13px ${FONT_INTRO.serifZh}`, letterSpacing: '0.3em', opacity: e }}>{zh}</span>
      </div>
      <div style={{ position: 'absolute', left, top: 72, width: lerp(0, 220, e), height: 1, background: line }} />
      <div style={{ position: 'absolute', left, top: 80, font: `400 10px ${FONT_INTRO.mono}`, letterSpacing: '0.28em', color: ink, opacity: 0.6 }}>
        {i + 1} / 6 · CANONICAL HOURS
      </div>
      <div style={{ position: 'absolute', right: 64, top: 46, font: `500 11px ${FONT_INTRO.mono}`, letterSpacing: '0.3em', color: ink, opacity: 0.75, textAlign: 'right' }}>
        ANTHROPIC · CLAUDE
        <div style={{ marginTop: 6, opacity: 0.7 }}>DATA 2026.11.26</div>
      </div>
    </AbsoluteFill>
  );
};

/** 竖排中文字幕 + 一行英文斜体。逐字显影（每字 2.5 帧） */
export const Verse: React.FC<{ t: number; at: number; until: number; zh: string; en: string; x?: number; y?: number; size?: number; dark?: boolean; dim?: number }> = ({ t, at, until, zh, en, x = 150, y = 210, size = 46, dark, dim = 1 }) => {
  if (t < at || t > until + 0.4) return null;
  const out = 1 - prog(t, until, 0.35);
  const col = dark ? COL.sepia : COL.bone;
  const chars = [...zh];
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity: out * dim }}>
      <div style={{ writingMode: 'vertical-rl', font: `500 ${size}px/1.15 ${FONT_INTRO.serifZh}`, letterSpacing: '0.34em', color: col, textShadow: dark ? 'none' : '0 0 24px rgba(0,0,0,.65)' }}>
        {chars.map((c, i) => {
          const k = EZ.pro(prog(t, at + i * 0.085, 0.45));
          return <span key={i} style={{ opacity: k, filter: k < 1 ? `blur(${(1 - k) * 8}px)` : undefined }}>{c}</span>;
        })}
      </div>
      <div style={{ position: 'absolute', left: size + 22, top: 4, writingMode: 'vertical-rl', font: `italic 400 ${Math.round(size * 0.46)}px ${FONT_INTRO.serif}`, letterSpacing: '0.08em', color: col, opacity: 0.62 * EZ.pro(prog(t, at + 0.35, 0.6)), whiteSpace: 'nowrap' }}>
        {en}
      </div>
    </div>
  );
};

/** 烛火：泪滴形火苗 + 外圈辉光；life 0~1（熄灭时缩小），seed 决定闪烁相位 */
export const Flame: React.FC<{ x: number; y: number; h: number; t: number; seed: number; life?: number; glow?: number }> = ({ x, y, h, t, seed, life = 1, glow = 1 }) => {
  if (life <= 0.001) return null;
  const fl = noise(t, seed);
  const hh = h * life * (1 + 0.09 * fl);
  const w = h * 0.36 * (0.75 + 0.25 * life);
  const lean = 0.06 * noise(t * 0.7, seed + 9) * h;
  const id = `fl${seed}`;
  return (
    <>
      <div style={{ position: 'absolute', left: x - h * 3, top: y - h * 3.2, width: h * 6, height: h * 6, borderRadius: '50%', background: `radial-gradient(circle, rgba(255,170,90,${0.32 * life * glow}) 0%, rgba(204,120,92,${0.12 * life * glow}) 35%, transparent 70%)`, mixBlendMode: 'screen' }} />
      <svg style={{ position: 'absolute', left: x - w, top: y - hh, overflow: 'visible' }} width={w * 2} height={hh}>
        <defs>
          <radialGradient id={id} cx="50%" cy="78%" r="70%">
            <stop offset="0%" stopColor="#FFFDF5" />
            <stop offset="35%" stopColor="#FFE2A8" />
            <stop offset="70%" stopColor="#F29A50" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#CC785C" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d={`M ${w} 0 C ${w + lean + w * 0.55} ${hh * 0.45}, ${w + w * 0.9} ${hh * 0.82}, ${w} ${hh} C ${w - w * 0.9} ${hh * 0.82}, ${w + lean - w * 0.55} ${hh * 0.45}, ${w} 0 Z`} fill={`url(#${id})`} style={{ filter: `blur(${h * 0.03}px)` }} />
      </svg>
    </>
  );
};

/** 熄灭后的青烟：几条上升、摆动、变淡的细线 */
export const Smoke: React.FC<{ x: number; y: number; t: number; at: number; seed: number }> = ({ x, y, t, at, seed }) => {
  const k = (t - at) / 1.6;
  if (k <= 0 || k >= 1) return null;
  const pts: string[] = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const yy = y - u * 220 * Math.min(1, k * 1.6);
    const xx = x + Math.sin(u * 5 + seed + t * 2.2) * 14 * u + u * u * 30 * Math.sin(seed);
    pts.push(`${xx.toFixed(1)},${yy.toFixed(1)}`);
  }
  return (
    <svg style={{ ...FULL, overflow: 'visible' }}>
      <polyline points={pts.join(' ')} fill="none" stroke="rgba(220,210,200,1)" strokeWidth={2.2} opacity={0.35 * (1 - k)} style={{ filter: 'blur(1.5px)' }} />
    </svg>
  );
};

/** 全屏白闪（剪辑点上 1~3 帧） */
export const Flash: React.FC<{ t: number; at: number; dur?: number; color?: string; peak?: number }> = ({ t, at, dur = 0.12, color = '#FFF6EA', peak = 0.85 }) => {
  const k = prog(t, at, dur);
  if (t < at || k >= 1) return null;
  return <AbsoluteFill style={{ background: color, opacity: peak * (1 - EZ.pro(k)), mixBlendMode: 'screen' }} />;
};

/** 镜头抖动（高潮 / 笼栏落下） */
export const shake = (t: number, at: number, amp: number, dur = 0.35) => {
  const k = (t - at) / dur;
  if (k < 0 || k > 1) return { x: 0, y: 0 };
  const a = amp * (1 - k) * (1 - k);
  return { x: a * noise(t * 9, 3), y: a * noise(t * 9, 7) };
};

export const clampLife = (t: number, outAt: number) => 1 - clamp01((t - outAt) / 0.18);

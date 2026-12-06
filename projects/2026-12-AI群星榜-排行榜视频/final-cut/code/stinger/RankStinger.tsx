// 名次闪卡（成片总装 2026-12-06 用户改稿）：前五名每个开场之前插一张全屏「名次大字」过场，提醒观众现在是第几名。
// 结构（秒，组件内 t = frame / fps；slam = 大字砸下的那一拍，各张按音乐小节线设）：
//   0 → slam     星尘向中心加速汇聚（曲速线）、十字准星收拢、小计数器从上一名翻到这一名
//   slam         大字从 2.6× 砸到 1×（带回弹）：白闪 2 帧、冲击波环、横向变形光、RGB 分色、火花迸射、镜头震
//   slam → out   大字慢推、高光扫过、描边回声随节拍外扩；中英微排版「第 N 名 · RANK 0N / 15」
//   out → dur    大字冲向镜头放大、拖影、白闪，硬切进开场
// 颜色：第 1–3 名用规定的金银铜，第 4、5 名用该厂商面板主题色。纯帧函数：无 Math.random / CSS 动画。
import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { FONT } from '../fonts';
import { vendorByRank } from '../data';

const MEDAL: Record<number, string> = { 1: '#F6C768', 2: '#D5DEE9', 3: '#D9905F' };
const ZH = ['', '第一名', '第二名', '第三名', '第四名', '第五名'];
const INK = '#F4F2EC';

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const prog = (t: number, a: number, d: number) => clamp01((t - a) / d);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const outCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const inCubic = (x: number) => x * x * x;
const outBack = (x: number) => { const c = 2.2; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
/** 固定种子伪随机（mulberry32） */
const seeded = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
};
const hexA = (hex: string, a: number) => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export type StingerSpec = { rank: number; frames: number; slam: number };

export const RankStinger: React.FC<StingerSpec> = ({ rank, frames, slam }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const dur = frames / fps;
  const OUT = dur - 0.34; // 冲镜开始
  const col = MEDAL[rank] ?? vendorByRank(rank).theme.primary;
  const glow = MEDAL[rank] ?? vendorByRank(rank).theme.glow;
  const num = String(rank).padStart(2, '0');
  const cx = W / 2, cy = H / 2 - 40;

  // ---- 砸下 / 冲镜 ----
  const ks = prog(t, slam - 0.1, 0.2); // 0.1 s 落下 + 0.1 s 回弹
  const fallScale = t < slam - 0.1 ? 0 : lerp(2.2, 1, outBack(ks));
  const after = t >= slam - 0.1;
  const push = 1 + 0.06 * outCubic(prog(t, slam + 0.1, OUT - slam));
  const kOut = inCubic(prog(t, OUT, dur - OUT));
  const scale = fallScale * push * (1 + 7 * kOut);
  const numAlpha = after ? Math.min(1, ks * 3) * (1 - prog(t, dur - 0.12, 0.12)) : 0;
  const shakeK = Math.exp(-Math.max(0, t - slam) / 0.12) * (t >= slam ? 1 : 0);
  const sr = seeded(Math.floor(frame) * 7 + rank);
  const sx = (sr() - 0.5) * 36 * shakeK, sy = (sr() - 0.5) * 28 * shakeK;
  const rgb = 22 * shakeK + 30 * kOut;
  const flash = Math.max(t >= slam && t < slam + 2 / fps ? 1 : 0, Math.exp(-Math.max(0, t - slam - 2 / fps) / 0.08) * (t >= slam ? 0.55 : 0), prog(t, dur - 0.1, 0.1));

  // ---- 星尘曲速：slam 前向中心加速汇聚，slam 后爆散后慢漂 ----
  const R = seeded(4100 + rank);
  const stars = Array.from({ length: 170 }, () => ({ a: R() * Math.PI * 2, r0: 140 + R() * 1100, s: 0.6 + R() * 1.8, w: 0.6 + R() * 1.6, d: R() }));
  const pre = prog(t, 0, slam);
  // ---- 火花：slam 时径向迸射 ----
  const S = seeded(9000 + rank);
  const sparks = Array.from({ length: 64 }, () => ({ a: S() * Math.PI * 2, v: 500 + S() * 1500, l: 30 + S() * 90, life: 0.35 + S() * 0.45 }));
  const ts = t - slam;

  const hair = 'rgba(244,242,236,.42)';
  const ring = (delay: number, k: number) => {
    const p = prog(ts, delay, 0.55);
    return p > 0 && p < 1 ? (
      <div style={{ position: 'absolute', left: cx, top: cy, width: 0, height: 0 }}>
        <div style={{ position: 'absolute', left: -lerp(60, 1300, outCubic(p)) * k, top: -lerp(60, 1300, outCubic(p)) * k, width: lerp(120, 2600, outCubic(p)) * k, height: lerp(120, 2600, outCubic(p)) * k, borderRadius: '50%', border: `${lerp(10, 1, p)}px solid ${hexA(glow, 0.85 * (1 - p))}`, boxShadow: `0 0 40px ${hexA(glow, 0.5 * (1 - p))}` }} />
      </div>
    ) : null;
  };
  const numStyle: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: W, height: H, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT.display, fontSize: 680, lineHeight: 1, letterSpacing: -6, transform: 'translateY(-10px)' };
  const bob = (k: number) => 1 + k; // 描边回声倍率
  // 描边回声：slam 后每拍外扩一圈
  const beat = 0.4762;
  const echoes = after ? [0, 1, 2].map((i) => {
    const p = prog(ts, i * beat, 0.9);
    return p > 0 && p < 1 ? { s: bob(0.08 + 0.55 * outCubic(p)), a: 0.55 * (1 - p) } : null;
  }).filter(Boolean) as { s: number; a: number }[] : [];
  const glintX = lerp(-0.4, 1.4, prog(ts, 0.15, 0.6));

  return (
    <AbsoluteFill style={{ background: '#020308', overflow: 'hidden' }}>
      {/* 星空底：很淡，只当质感 */}
      <Img src={staticFile('design/v7预览/img/deepspace.png')} style={{ position: 'absolute', inset: 0, width: W, height: H, objectFit: 'cover', opacity: 0.32, transform: `scale(${1.08 + 0.05 * pre})` }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${cx}px ${cy}px, ${hexA(glow, 0.16 * (after ? 1 : pre))} 0%, transparent 55%)` }} />

      {/* 星尘：前段汇聚成曲速线，slam 后散开 */}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {stars.map((s, i) => {
          let r: number, tail: number, op: number;
          if (!after) {
            const v = inCubic(pre);
            r = s.r0 * (1 - 0.92 * v);
            tail = 4 + 260 * v * s.s;
            op = 0.25 + 0.7 * v;
          } else {
            const p = prog(ts, 0, 1.4);
            r = s.r0 * 0.08 + outCubic(p) * (300 + s.r0) * s.s * 0.6;
            tail = Math.max(2, 180 * (1 - p) * s.s);
            op = (1 - p * 0.75) * (0.4 + 0.6 * s.d) * (1 - kOut);
          }
          const x1 = cx + Math.cos(s.a) * r, y1 = cy + Math.sin(s.a) * r;
          const x2 = cx + Math.cos(s.a) * (r + tail), y2 = cy + Math.sin(s.a) * (r + tail);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i % 5 === 0 ? glow : INK} strokeOpacity={op} strokeWidth={s.w} strokeLinecap="round" />;
        })}
        {/* 火花 */}
        {after && ts >= 0 && sparks.map((p, i) => {
          const k = ts / p.life;
          if (k >= 1) return null;
          const d = outCubic(k) * p.v * p.life;
          const x = cx + Math.cos(p.a) * d, y = cy + Math.sin(p.a) * d;
          const x0 = cx + Math.cos(p.a) * Math.max(0, d - p.l * (1 - k)), y0 = cy + Math.sin(p.a) * Math.max(0, d - p.l * (1 - k));
          return <line key={`s${i}`} x1={x0} y1={y0} x2={x} y2={y} stroke={i % 3 ? glow : '#FFFFFF'} strokeOpacity={1 - k} strokeWidth={2.5 * (1 - k) + 0.5} strokeLinecap="round" />;
        })}
      </svg>

      {/* 准星与四角折角：前段收拢，slam 后定在大字四周 */}
      {(() => {
        const k = outCubic(prog(t, 0.05, Math.max(0.2, slam - 0.05)));
        const bw = lerp(1700, 1080, k), bh = lerp(980, 760, k), L = 46;
        const op = (0.35 + 0.65 * k) * (1 - kOut);
        const corner = (x: number, y: number, dx: number, dy: number) => (
          <path key={`${x}${y}`} d={`M ${x + dx * L} ${y} L ${x} ${y} L ${x} ${y + dy * L}`} stroke={hexA(glow, 0.9)} strokeWidth={2} fill="none" />
        );
        return (
          <svg width={W} height={H} style={{ position: 'absolute', inset: 0, opacity: op, transform: `translate(${sx * 0.4}px, ${sy * 0.4}px)` }}>
            {corner(cx - bw / 2, cy - bh / 2, 1, 1)}{corner(cx + bw / 2, cy - bh / 2, -1, 1)}
            {corner(cx - bw / 2, cy + bh / 2, 1, -1)}{corner(cx + bw / 2, cy + bh / 2, -1, -1)}
            <line x1={cx - lerp(900, 40, k)} y1={cy} x2={cx - 14} y2={cy} stroke={hair} strokeWidth={1} opacity={after ? 0 : 1} />
            <line x1={cx + 14} y1={cy} x2={cx + lerp(900, 40, k)} y2={cy} stroke={hair} strokeWidth={1} opacity={after ? 0 : 1} />
            <line x1={cx} y1={cy - lerp(520, 40, k)} x2={cx} y2={cy - 14} stroke={hair} strokeWidth={1} opacity={after ? 0 : 1} />
            <line x1={cx} y1={cy + 14} x2={cx} y2={cy + lerp(520, 40, k)} stroke={hair} strokeWidth={1} opacity={after ? 0 : 1} />
          </svg>
        );
      })()}

      {/* 前段：小计数器从上一名翻到这一名（等宽数字，准星中心） */}
      {!after && (() => {
        const from = rank + 1;
        const flip = prog(t, slam * 0.45, slam * 0.4);
        const shown = flip < 1 ? String(from).padStart(2, '0') : num;
        return (
          <div style={{ position: 'absolute', left: 0, width: W, top: cy - 40, textAlign: 'center', fontFamily: FONT.mono, fontSize: 56, letterSpacing: 8, color: INK, opacity: 0.5 + 0.5 * pre, transform: `translateY(${flip < 1 ? -flip * 20 : 0}px)` }}>
            {shown}
          </div>
        );
      })()}

      {/* 冲击波 */}
      {after && <>{ring(0, 1)}{ring(0.08, 0.7)}{ring(0.18, 1.25)}</>}

      {/* 大字：描边回声（后）→ RGB 分色 → 主体（渐变填充 + 辉光）→ 高光扫过 */}
      {after && (
        <div style={{ position: 'absolute', inset: 0, transform: `translate(${sx}px, ${sy}px) scale(${scale})`, transformOrigin: `${cx}px ${cy}px`, opacity: numAlpha, filter: kOut > 0 ? `blur(${10 * kOut}px)` : undefined }}>
          {echoes.map((e, i) => (
            <div key={i} style={{ ...numStyle, color: 'transparent', WebkitTextStroke: `3px ${hexA(glow, e.a)}`, transform: `translateY(-10px) scale(${e.s})` }}>{num}</div>
          ))}
          <div style={{ ...numStyle, color: 'rgba(255,60,90,.55)', transform: `translate(${-rgb}px, -10px)`, mixBlendMode: 'screen' }}>{num}</div>
          <div style={{ ...numStyle, color: 'rgba(60,200,255,.55)', transform: `translate(${rgb}px, -10px)`, mixBlendMode: 'screen' }}>{num}</div>
          <div style={{ ...numStyle, backgroundImage: `linear-gradient(180deg, #FFFFFF 0%, ${col} 46%, ${hexA(col, 0.92)} 62%, ${hexA(glow, 0.75)} 100%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: `drop-shadow(0 0 ${30 + 60 * shakeK}px ${hexA(glow, 0.65)})` }}>{num}</div>
          <div style={{ ...numStyle, backgroundImage: `linear-gradient(105deg, transparent ${glintX * 100 - 8}%, rgba(255,255,255,.95) ${glintX * 100}%, transparent ${glintX * 100 + 8}%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', mixBlendMode: 'screen' }}>{num}</div>
        </div>
      )}

      {/* 横向变形光（anamorphic flare） */}
      {after && (() => {
        const p = prog(ts, 0, 0.7);
        const a = (1 - p) * (ts >= 0 ? 1 : 0) + 0.25 * (1 - kOut) * (1 - p * 0.5);
        return (
          <div style={{ position: 'absolute', left: 0, width: W, top: cy - 3, height: 6, background: `linear-gradient(90deg, transparent, ${hexA(glow, 0.9 * a)} 30%, rgba(255,255,255,${a}) 50%, ${hexA(glow, 0.9 * a)} 70%, transparent)`, filter: 'blur(2px)', transform: `scaleY(${1 + 6 * (1 - p)})`, mixBlendMode: 'screen' }} />
        );
      })()}

      {/* 中英微排版：大字下方 */}
      {after && (() => {
        const p = outCubic(prog(ts, 0.12, 0.35));
        const op = p * (1 - kOut);
        return (
          <div style={{ position: 'absolute', left: 0, width: W, top: cy + 410, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 28, opacity: op, transform: `translateY(${(1 - p) * 24}px)` }}>
            <div style={{ width: lerp(0, 220, p), height: 1, background: hexA(glow, 0.8) }} />
            <div style={{ fontFamily: FONT.sans, fontWeight: 700, fontSize: 44, letterSpacing: 14, color: INK }}>{ZH[rank]}</div>
            <div style={{ fontFamily: FONT.cond, fontWeight: 600, fontSize: 30, letterSpacing: 8, color: hexA(glow, 0.95) }}>RANK {num} / 15</div>
            <div style={{ width: lerp(0, 220, p), height: 1, background: hexA(glow, 0.8) }} />
          </div>
        );
      })()}
      {after && rank <= 3 && (() => {
        const p = outCubic(prog(ts, 0.2, 0.35));
        return <div style={{ position: 'absolute', left: 0, width: W, top: cy - 380, textAlign: 'center', fontFamily: FONT.cond, fontWeight: 700, fontSize: 30, letterSpacing: 22, color: hexA(col, 0.95), opacity: p * (1 - kOut) }}>TOP 3</div>;
      })()}

      {/* 白闪 */}
      {flash > 0.001 && <AbsoluteFill style={{ background: `radial-gradient(circle at ${cx}px ${cy}px, rgba(255,255,255,${flash}) 0%, ${hexA(glow, flash * 0.8)} 60%, ${hexA(glow, flash * 0.5)} 100%)`, mixBlendMode: 'screen' }} />}
      {/* 暗角 */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.55) 100%)', pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};

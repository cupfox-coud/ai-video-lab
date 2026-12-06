// 二 · 命名（4.017 – 8.39）：印刷排版 × 实物照片的快切。
// 意思要一眼看懂：「她的每个名字，都是一种写作」。HAIKU / SONNET / OPUS 是她前代的名字，也是文体；
// 拍点：底鼓 = 巨字卡，反拍 = 实物照片闪；6.94 起十六分音符、7.36 起三十二分音符冲刺 → 7.6 FABLE 落地（证明黎曼猜想）→ 7.91 二次重击 → 8.39 切烛海。
import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
import { FONT_INTRO } from './fonts';
import { A } from './common';
import { ProofRun } from './proof';
import { Clipping } from './clippings';
import { CLIP, Clip } from './clips';
import { COL, EZ, T, clamp01, lerp, noise, prog, rng } from './timeline';

const E = 0.2418;
type Kind = 'word' | 'num' | 'img' | 'formula' | 'white' | 'proof' | 'clip';
type Card = { at: number; kind: Kind; clip?: string; inv?: boolean; text?: string; sub?: string; note?: string; idx?: string; src?: string; ox?: number; oy?: number; s?: number; col?: string; size?: number };

const CARDS: Card[] = [
  { at: 4.03, kind: 'word', text: 'HAIKU', sub: 'CLAUDE', note: '俳句 · 十七音 · 最短的诗', idx: 'I' },
  { at: 4.03 + E, kind: 'clip', clip: 'haiku3' },
  { at: 4.52, kind: 'num', text: '17', inv: true, note: '5 — 7 — 5 · SYLLABLES' },
  { at: 4.52 + E, kind: 'clip', clip: 'haiku45' },
  { at: 5.0, kind: 'word', text: 'SONNET', sub: 'CLAUDE', note: '十四行诗 · ABAB CDCD EFEF GG', idx: 'II' },
  { at: 5.0 + E, kind: 'clip', clip: 'sonnet35' },
  { at: 5.49, kind: 'num', text: '14', inv: true, note: 'FOURTEEN LINES · 十四行' },
  { at: 5.49 + E, kind: 'clip', clip: 'sonnet37' },
  { at: 5.97, kind: 'word', text: 'OPUS', sub: 'CLAUDE', note: '巨著 · MAGNUM OPUS', idx: 'III' },
  { at: 5.97 + E, kind: 'clip', clip: 'opus4' },
  { at: 6.46, kind: 'word', text: '一生之作', inv: true, note: '一生只写一部', idx: 'III' },
  // 6.70 起：证明运行（代码 / 曲线 / 计数器），中间插几帧实物闪
  { at: 6.46 + E, kind: 'proof' },
  { at: 6.94 + E / 2, kind: 'img', src: 'plates/riemann.png', s: 3.0, ox: 0.5, oy: 0.5 },
  { at: 6.94 + E / 2 + 0.067, kind: 'proof' },
  { at: 6.94 + 1.5 * E, kind: 'img', src: 'plates/emblem.png', s: 1.6, ox: 0.5, oy: 0.45 },
  { at: 6.94 + 1.5 * E + 0.067, kind: 'proof' },
  { at: 6.94 + 2.5 * E, kind: 'img', src: 'plates/riemann.png', s: 4.2, ox: 0.47, oy: 0.52 },
  { at: 6.94 + 2.5 * E + 0.034, kind: 'proof' },
  { at: T.VOICE - 0.05, kind: 'white' },
];

const Micro: React.FC<{ x: number; y: number; children: React.ReactNode; col: string; right?: boolean; op?: number; size?: number }> = ({ x, y, children, col, right, op = 0.75, size = 13 }) => (
  <div style={{ position: 'absolute', [right ? 'right' : 'left']: x, top: y, font: `500 ${size}px ${FONT_INTRO.mono}`, letterSpacing: '0.3em', color: col, opacity: op, whiteSpace: 'nowrap' } as React.CSSProperties}>{children}</div>
);

const renderCard = (c: Card, k: number, t: number) => {
  const fg = c.inv ? COL.ink : COL.bone;
  const bg = c.inv ? COL.bone : COL.ink;
  const ein = EZ.out(clamp01(k / 0.16)); // 每张卡前 0.16 s 的入场
  if (c.kind === 'white') return <AbsoluteFill style={{ background: '#FFF4E2' }} />;
  if (c.kind === 'proof') return <ProofRun t={t} t0={6.46 + E} />;
  if (c.kind === 'clip') return <Clipping id={c.clip!} k={k} />;
  if (c.kind === 'img') {
    const s = (c.s ?? 1.1) * lerp(1.0, 1.06, k);
    return (
      <AbsoluteFill style={{ background: COL.ink, overflow: 'hidden' }}>
        <Img src={A(c.src!)} style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, objectFit: 'cover', transformOrigin: `${(c.ox ?? 0.5) * 100}% ${(c.oy ?? 0.5) * 100}%`, transform: `scale(${s})`, filter: 'contrast(1.08) brightness(1.05)' }} />
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 45%, rgba(10,8,7,.7) 100%)' }} />
      </AbsoluteFill>
    );
  }
  if (c.kind === 'formula') {
    return (
      <AbsoluteFill style={{ background: bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <div style={{ font: `italic 500 ${c.size}px/1 ${FONT_INTRO.serif}`, color: c.col ?? fg, whiteSpace: 'nowrap', transform: `scale(${lerp(1.25, 1, ein)})`, letterSpacing: '-0.01em', textShadow: c.col ? '0 0 40px rgba(240,160,112,.6)' : undefined }}>{c.text}</div>
      </AbsoluteFill>
    );
  }
  if (c.kind === 'num') {
    // 数字从 01 快速数上去
    const n = parseInt(c.text!, 10);
    const shown = Math.max(1, Math.min(n, Math.round(lerp(1, n, EZ.out(clamp01(k / 0.2))))));
    return (
      <AbsoluteFill style={{ background: bg, overflow: 'hidden' }}>
        {c.text === '14' && (
          <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 }}>
            {Array.from({ length: 14 }, (_, i) => (
              <line key={i} x1={120} y1={160 + i * 56} x2={lerp(120, 1800, EZ.out(prog(k, i * 0.012, 0.18)))} y2={160 + i * 56} stroke={fg} strokeWidth={1} opacity={0.35} />
            ))}
          </svg>
        )}
        <div style={{ position: 'absolute', right: 60, top: -40, font: `300 1080px/1 ${FONT_INTRO.serifZh}`, color: fg, letterSpacing: '-0.06em', fontVariantNumeric: 'tabular-nums' }}>{String(shown).padStart(2, '0')}</div>
        <Micro x={120} y={120} col={fg}>{c.note}</Micro>
      </AbsoluteFill>
    );
  }
  // word
  const zh = /[一-鿿]/.test(c.text!);
  const size = zh ? 380 : c.text!.length > 5 ? 470 : c.text!.length > 4 ? 560 : 720;
  return (
    <AbsoluteFill style={{ background: bg, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: zh ? 70 : -20, top: zh ? 330 : 540 - size * 0.42, transform: `translateX(${(1 - ein) * 90}px) scale(${lerp(1.08, 1, ein)})`, transformOrigin: '0 50%' }}>
        {c.sub && <div style={{ font: `600 30px ${FONT_INTRO.mono}`, letterSpacing: '0.6em', color: COL.orange, marginLeft: 40, marginBottom: 14, opacity: ein }}>{c.sub}</div>}
        <div style={{ font: `${zh ? 700 : 600} ${size}px/0.8 ${zh ? FONT_INTRO.serifZh : FONT_INTRO.serif}`, color: fg, letterSpacing: `${lerp(0.1, zh ? 0.02 : -0.02, ein)}em`, whiteSpace: 'nowrap' }}>{c.text}</div>
      </div>
      <Micro x={120} y={900} col={fg} op={0.7}>{c.note}</Micro>
    </AbsoluteFill>
  );
};

/* ───────── FABLE：7.6 落地，7.91 二次重击，8.39 切走 ───────── */
// 黎曼 ζ 函数前六个非平凡零点的虚部（真实数值）
const ZEROS = [14.134725, 21.02204, 25.010858, 30.424876, 32.935062, 37.586178, 40.918719, 43.327073, 48.005151, 49.773832, 52.970321, 56.446248, 59.347044, 60.831779, 65.112544, 67.079811, 69.546402, 72.067158, 75.704691, 77.14484, 79.337375, 82.910381, 84.735493, 87.425275, 88.809111, 92.491899, 94.651344, 95.870634, 98.831194, 101.317851];
const FORMULAS = ['ζ(s) = Σ 1/nˢ', 'ζ(½ + it) = 0', 'Re(s) = ½', '∏ₚ (1 − p⁻ˢ)⁻¹', 'ξ(s) = ξ(1 − s)', 'π(x) ~ Li(x)', 'Γ(s/2) π^(−s/2) ζ(s)', '∮ ζ′/ζ ds', 'ρ = ½ + iγ', 'N(T) ~ T/2π · log T/2π', 'Σ x^ρ / ρ', '0 < Re(s) < 1', 'ψ(x) = x − Σ x^ρ/ρ', 'ζ(2) = π²/6', 'θ(t)', 'Z(t) = e^{iθ(t)} ζ(½+it)'];
const SHARDS = (() => {
  const r = rng(777);
  return Array.from({ length: 34 }, (_, i) => {
    const a = r() * Math.PI * 2;
    return { a, sp: 900 + r() * 1700, txt: FORMULAS[i % FORMULAS.length], sz: 22 + r() * 46, rot: (r() - 0.5) * 40, delay: r() * 0.08, gold: r() < 0.35 };
  });
})();

export const DIVE_T0 = 7.91, DIVE_DUR = T.S3 - 1 / 30 - DIVE_T0;
/** 门里烛海的视差（相对门框的缩放指数）；烛海段开头用同一速度继续滑行 */
export const GATE_PARALLAX = 0.12;
const EMBERS = (() => {
  const r = rng(1234);
  return Array.from({ length: 70 }, () => ({ x: (r() - 0.5) * 2200, h: 300 + r() * 2500, e: 60 + r() * 650, r: 5 + r() * 10, v: 0.5 + r(), o: 0.5 + 0.5 * r() }));
})();
const Fable: React.FC<{ t: number }> = ({ t }) => {
  const k = t - T.VOICE;
  const slam = EZ.out(clamp01(k / 0.14));
  const hit2 = t >= 7.91 ? Math.exp(-(t - 7.91) / 0.12) : 0;
  const amp = 26 * Math.exp(-k / 0.18) + 14 * hit2;
  const sx = amp * noise(t * 11, 2), sy = amp * noise(t * 11, 9);
  const split = 16 * Math.exp(-k / 0.12) + 10 * hit2;
  const line = EZ.out(prog(t, 7.91, 0.2));
  // 7.98 起：镜头俯身贴近临界线（平面向后倒成 3D 地面），沿线向前飞，穿过尽头的尖拱门跳进烛海（8.39）
  const PERS = 900, PY = 680, Y0 = 980, GATE = 2700, CAM_END = GATE + 870;
  // v9：7.91 的二次重击就是起跳——倒地和前冲同时开始；门的大小按「对数匀速」长大（不再先停后冲），穿门时略收，接烛海继续滑行
  const TH = 70 * Math.PI / 180, SIN_END = Math.sin(TH);
  const th = TH * EZ.inOut(prog(t, DIVE_T0, 0.3));
  const sinT = Math.sin(th), cosT = Math.cos(th);
  const camP = prog(t, DIVE_T0, DIVE_DUR);
  const S0 = PERS / (PERS + GATE * SIN_END), S1 = PERS / (PERS + (GATE - CAM_END) * SIN_END);
  const f = 0.6 * camP * camP * (3 - 2 * camP) + 0.4 * Math.pow(camP, 1.5);
  const S = Math.exp(lerp(Math.log(S0), Math.log(S1), f));
  const cam = GATE - (PERS / S - PERS) / SIN_END;
  const tiltK = th / TH;
  // 平面坐标 (x 相对中线, h 为线上高度) → 屏幕
  const proj = (x: number, h: number) => {
    const hp = h - cam, d = PERS + hp * sinT;
    if (d < 40) return null;
    const sc = PERS / d;
    return { X: 960 + x * sc, Y: PY + (Y0 - hp * cosT - PY) * sc, s: sc };
  };
  const hNear = sinT > 0.02 ? Math.max(-100, cam - (PERS - 60) / sinT) : -100;
  const seg = (x1: number, h1: number, x2: number, h2: number) => {
    const a = proj(x1, Math.max(h1, hNear)), b = proj(x2, Math.max(h2, hNear));
    return a && b ? { x1: a.X, y1: a.Y, x2: b.X, y2: b.Y } : null;
  };
  /** 离地 e 的空间点（e 指向镜头一侧的地面法线） */
  const proj3 = (x: number, h: number, e: number) => {
    const hp = h - cam, d = PERS + hp * sinT - e * cosT;
    if (d < 50) return null;
    const sc = PERS / d;
    return { X: 960 + x * sc, Y: PY + (Y0 - hp * cosT - e * sinT - PY) * sc, s: sc, d };
  };
  const gate = proj(0, GATE);
  const speed = camP;
  const fontSize = 560;
  const word = (col: string, dx: number, op = 1, blend?: 'screen') => (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 540 - fontSize * 0.42, textAlign: 'center', font: `600 ${fontSize}px/0.8 ${FONT_INTRO.serif}`, color: col, letterSpacing: `${lerp(0.25, -0.01, slam)}em`, transform: `translateX(${dx}px) scale(${lerp(1.7, 1, slam) * (1 + 0.04 * hit2)})`, opacity: op, mixBlendMode: blend, whiteSpace: 'nowrap' }}>FABLE</div>
  );
  return (
    <AbsoluteFill style={{ background: COL.ink, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px)` }}>
        {/* 背景：证明仍在后台跑，压暗 */}
        {/* v10：证明页就是地面——和 FABLE 一起向后倒下、从镜头下方掠过（真 3D，不再是平贴的背景） */}
        {cam < 1500 && (
          <AbsoluteFill style={{ perspective: PERS, perspectiveOrigin: `960px ${PY}px`, opacity: (1 - 0.3 * tiltK) * clamp01((1500 - cam) / 500) }}>
            <AbsoluteFill style={{ transform: `rotateX(${th}rad) translateY(${cam}px)`, transformOrigin: `960px ${Y0}px` }}>
              <ProofRun t={t} t0={6.46 + E} cams={false} dim={0.2 + 0.15 * hit2} />
            </AbsoluteFill>
          </AbsoluteFill>
        )}
        <AbsoluteFill>
        {/* 冲击波环 */}
        <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, overflow: 'visible' }}>
          {[0, 0.07, 0.31].map((d, i) => {
            const p = prog(t, T.VOICE + d, 0.55);
            if (p <= 0 || p >= 1) return null;
            return <circle key={i} cx={960} cy={540} r={lerp(60, 1500, EZ.out(p))} fill="none" stroke={i === 2 ? COL.orange : '#FFE6C8'} strokeWidth={lerp(40, 1, p)} opacity={(1 - p) * 0.8} />;
          })}
          {/* 临界线 Re(s) = ½：7.91 一刀劈下，零点从下往上逐个点亮 */}
          {line > 0 && (() => {
            const tipH = lerp(-100, GATE, line);
            const L = seg(0, -100, 0, tipH);
            const strip = [-240, 240].map((x) => seg(x, -100, x, tipH));
            const outer = [-1300, -760, 760, 1300].map((x) => seg(x, -100, x, GATE));
            const axis = seg(-1400, 0, 1400, 0);
            const RUNG = 270;
            return (
              <>
                {/* 临界带 0 < Re(s) < 1：两条边界随线一起倒向远方 */}
                {strip.map((g, i) => g && <line key={i} {...g} stroke={COL.bone} strokeWidth={1.5} opacity={0.5 * line} />)}
                {outer.map((g, i) => g && <line key={'o' + i} {...g} stroke={COL.orange} strokeWidth={1} opacity={0.25 * tiltK} />)}
                {Array.from({ length: Math.floor(GATE / RUNG) }, (_, i) => {
                  const h = (i + 1) * RUNG;
                  if (h > tipH || h < hNear) return null;
                  const g = seg(-240, h, 240, h), q = proj(254, h);
                  if (!g || !q) return null;
                  return (
                    <g key={i} opacity={0.55 * clamp01(tiltK * 3)}>
                      <line {...g} stroke={COL.bone} strokeWidth={1.5} />
                      <text x={q.X} y={q.Y + 4} fill={COL.bone} style={{ font: `500 ${Math.min(40, 13 * q.s)}px ${FONT_INTRO.mono}` }}>{`${(i + 1) * 10}i`}</text>
                    </g>
                  );
                })}
                {L && <line {...L} stroke={COL.orange} strokeWidth={3 + 4 * tiltK} style={{ filter: 'drop-shadow(0 0 10px #F0A070)' }} />}
                {axis && <line {...axis} stroke={COL.bone} strokeWidth={1} opacity={0.35} />}
                {ZEROS.map((z, i) => {
                  const h = (z - 10) * 27;
                  if (h > tipH + 1) return null;
                  const q = proj(0, h);
                  if (!q || h < hNear) return null;
                  // 零点在线头经过时点亮，靠近镜头时淡出
                  const on = Math.min(EZ.out(prog(t, 7.95 + Math.min(i, 6) * 0.04, 0.1)), clamp01((1080 - q.Y) / 80 + 0.5));
                  if (on <= 0) return null;
                  const sc = Math.min(4, q.s);
                  return (
                    <g key={i} opacity={on}>
                      <circle cx={q.X} cy={q.Y} r={(7 + 10 * (1 - on)) * sc} fill="#FFF1D8" style={{ filter: 'drop-shadow(0 0 8px #F0A070)' }} />
                      <text x={q.X + (i % 2 ? 30 : -30) * sc} y={q.Y + 5 * sc} textAnchor={i % 2 ? 'start' : 'end'} fill={COL.bone} opacity={0.8} style={{ font: `500 ${15 * sc}px ${FONT_INTRO.mono}`, letterSpacing: '0.12em' }}>{`½ + ${z.toFixed(4)}i`}</text>
                    </g>
                  );
                })}
              </>
            );
          })()}
        </svg>
        {/* 公式碎片从字中心炸开飞向镜头 */}
        {SHARDS.map((s, i) => {
          const kk = Math.max(0, k - s.delay);
          if (kk <= 0) return null;
          const d = s.sp * (1 - Math.exp(-kk / 0.22));
          const sc = 0.6 + kk * 2.2;
          return (
            <div key={i} style={{ position: 'absolute', left: 960 + Math.cos(s.a) * d, top: 540 + Math.sin(s.a) * d * 0.62, transform: `translate(-50%,-50%) rotate(${s.rot}deg) scale(${sc})`, font: `italic 500 ${s.sz}px ${FONT_INTRO.serif}`, color: s.gold ? COL.gold : COL.bone, opacity: clamp01(1 - kk / 0.75) * 0.9, filter: `blur(${Math.min(6, kk * 7)}px)`, whiteSpace: 'nowrap' }}>{s.txt}</div>
          );
        })}
        {/* FABLE：色散三层，跟着平面倒下、从镜头下方掠过 */}
        {cam < 1050 && (
          <AbsoluteFill style={{ perspective: PERS, perspectiveOrigin: `960px ${PY}px`, opacity: clamp01((1050 - cam) / 350) }}>
            <AbsoluteFill style={{ transform: `rotateX(${th}rad) translateY(${cam}px)`, transformOrigin: `960px ${Y0}px` }}>
              {word('#7E3A1C', -split, 0.9, 'screen')}
              {word('#FFD7A8', split, 0.6, 'screen')}
              <div style={{ filter: `drop-shadow(0 0 ${30 + 50 * hit2}px rgba(240,160,112,.65))` }}>{word(COL.orange, 0)}</div>
            </AbsoluteFill>
          </AbsoluteFill>
        )}
        {/* 线头：一个发光点，摇到最后正好停在画面上方中间 */}
        {line > 0 && line < 1 && (() => { const q = proj(0, lerp(-100, GATE, line)); return q && <div style={{ position: 'absolute', left: q.X - 7, top: q.Y - 7, width: 14, height: 14, borderRadius: '50%', background: '#FFF1D8', boxShadow: '0 0 18px 8px rgba(240,160,112,.9)' }} />; })()}
        {/* 门前地面被烛光照亮 */}
        {gate && t >= DIVE_T0 && (
          <div style={{ position: 'absolute', left: gate.X - 1100 * gate.s, top: gate.Y - 260 * gate.s * sinT, width: 2200 * gate.s, height: 520 * gate.s * sinT + 1, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(255,196,130,.55) 0%, rgba(240,150,90,.22) 40%, transparent 72%)', mixBlendMode: 'screen', opacity: clamp01(tiltK * 1.4) }} />
        )}
        {/* 空中的烛火余烬：迎面飞过镜头，给出纵深 */}
        {t >= DIVE_T0 && EMBERS.map((m, i) => {
          const q = proj3(m.x, m.h, m.e + 30 * (t - DIVE_T0) * m.v);
          if (!q || q.X < -50 || q.X > 1970 || q.Y < -50 || q.Y > 1130) return null;
          const r = Math.min(26, m.r * q.s);
          const near = clamp01((q.d - 50) / 200);
          return <div key={i} style={{ position: 'absolute', left: q.X - r, top: q.Y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', background: 'radial-gradient(circle, #FFF1D8 0%, rgba(255,190,120,.85) 30%, rgba(240,140,80,0) 70%)', opacity: clamp01(tiltK * 1.6) * near * m.o, filter: q.s > 2.5 ? `blur(${Math.min(8, (q.s - 2.5) * 1.5)}px)` : undefined }} />;
        })}
        {/* 尽头的尖拱门：门里就是烛海。镜头冲过去，门框掠过画面，直接进入下一场 */}
        {gate && t >= DIVE_T0 && (() => {
          const w = 760 * gate.s, hr = 520 * gate.s, cx = gate.X, B = gate.Y;
          const L = cx - w / 2, R = cx + w / 2, sp = B - hr, apex = sp - 0.866 * w;
          const path = `M ${L} ${B} L ${L} ${sp} A ${w} ${w} 0 0 1 ${cx} ${apex} A ${w} ${w} 0 0 1 ${R} ${sp} L ${R} ${B} Z`;
          const reveal = clamp01(tiltK * 1.4);
          const inner = Math.pow(S / S1, GATE_PARALLAX);
          // 烛海画面的四边羽化成暗处（门里还小的时候看不到硬边），到切点正好收为 0
          const fe = 16 * Math.pow(1 - camP, 0.7);
          const feather = `linear-gradient(90deg, transparent 0%, #000 ${fe}%, #000 ${100 - fe}%, transparent 100%), linear-gradient(180deg, #000 0%, #000 ${100 - fe * 1.4}%, transparent 100%)`;
          return (
            <>
              <AbsoluteFill style={{ clipPath: `path('${path}')`, opacity: reveal, background: 'radial-gradient(ellipse at 50% 70%, #2a160c 0%, #0c0806 70%)' }}>
                <AbsoluteFill style={{ transform: `scale(${inner})`, transformOrigin: '960px 356px', filter: `brightness(${1.25 - 0.25 * camP}) contrast(1.05)`, WebkitMaskImage: feather, maskImage: feather, WebkitMaskComposite: 'source-in', maskComposite: 'intersect' } as React.CSSProperties}>
                  <Clip src={CLIP.candles} t0={DIVE_T0} c0={3.16 - (T.S3 - DIVE_T0) * 2.3} rate={2.3} />
                </AbsoluteFill>
              </AbsoluteFill>
              <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, overflow: 'visible', opacity: reveal }}>
                <path d={path} fill="none" stroke={COL.ember} strokeWidth={Math.min(40, 3 * gate.s)} style={{ filter: 'drop-shadow(0 0 14px #F0A070)' }} />
              </svg>
            </>
          );
        })()}
        </AbsoluteFill>
        {/* Q.E.D. 印章 */}
        {t >= 7.91 && (
          <div style={{ position: 'absolute', right: 120, bottom: 150, transform: `rotate(-8deg) scale(${lerp(1.8, 1, EZ.out(prog(t, 7.91, 0.1)))})`, border: `3px solid ${COL.orange}`, padding: '10px 22px', font: `600 34px ${FONT_INTRO.mono}`, letterSpacing: '0.3em', color: COL.orange, opacity: EZ.out(prog(t, 7.91, 0.06)) * (1 - tiltK) }}>Q.E.D. ∎</div>
        )}
      </AbsoluteFill>
      <Micro x={120} y={120} col={COL.bone} op={0.75 * (1 - tiltK)}>RIEMANN HYPOTHESIS · 黎曼猜想 · MILLENNIUM PRIZE PROBLEM</Micro>
      <Micro x={120} y={146} col={COL.orange} op={clamp01((t - 7.91) / 0.05) * (1 - tiltK)}>STATUS: PROVED · 已证明</Micro>
      <Micro x={120} y={930} col={COL.orange} op={0.95 * (1 - tiltK)}>CLAUDE FABLE 5.2 · 智能指数 64.77 · 全场 #1 / 32</Micro>
      {/* 落地白闪 + 二次重击闪 */}
      <AbsoluteFill style={{ background: '#FFF4E2', opacity: 0.9 * Math.exp(-k / 0.06) + 0.2 * hit2, mixBlendMode: 'screen' }} />
    </AbsoluteFill>
  );
};

export const SegType: React.FC<{ t: number }> = ({ t }) => {
  if (t >= T.VOICE) return <Fable t={t} />;
  let cur = CARDS[0];
  let ci = 0;
  CARDS.forEach((c, i) => { if (t >= c.at) { cur = c; ci = i; } });
  const next = CARDS[ci + 1];
  const k = t - cur.at;
  // 进度条：I II III IV
  const idx = ['I', 'II', 'III', 'IV'];
  const stage = t < 5.0 ? 0 : t < 5.97 ? 1 : t < 6.94 ? 2 : 3;
  return (
    <AbsoluteFill style={{ background: COL.ink, overflow: 'hidden' }}>
      {renderCard(cur, k, t)}
      {/* 贯穿整段的标题：用 difference 混合，黑底白字、白底黑字自动反转 */}
      {cur.kind !== 'white' && cur.kind !== 'proof' && cur.kind !== 'clip' && (
        <AbsoluteFill style={{ mixBlendMode: 'difference', pointerEvents: 'none' }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 44, textAlign: 'center', font: `500 15px ${FONT_INTRO.mono}`, letterSpacing: '0.42em', color: '#F2EEE6' }}>她的每一个名字，都是一种写作</div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center', font: `italic 400 17px ${FONT_INTRO.serif}`, letterSpacing: '0.2em', color: '#F2EEE6', opacity: 0.7 }}>every name she bore was a form of writing</div>
          <div style={{ position: 'absolute', right: 120, top: 900, display: 'flex', gap: 26, font: `600 15px ${FONT_INTRO.mono}`, letterSpacing: '0.2em', color: '#F2EEE6' }}>
            {idx.map((s, i) => <span key={s} style={{ opacity: i === stage ? 1 : 0.3 }}>{i === 3 ? '? ' : ''}{s}</span>)}
          </div>
        </AbsoluteFill>
      )}
      {/* 卡与卡之间 1 帧的硬闪，让节奏更「打」 */}
      {next && t > next.at - 1 / 30 && cur.kind !== 'img' && <AbsoluteFill style={{ background: '#FFF4E2', opacity: 0.12 }} />}
      {/* 冲刺段的抖动噪点 */}
      {t >= 6.94 && cur.kind !== 'proof' && <AbsoluteFill style={{ background: `rgba(240,160,112,${0.06 + 0.08 * Math.abs(noise(t * 30, 1))})`, mixBlendMode: 'screen' }} />}
    </AbsoluteFill>
  );
};

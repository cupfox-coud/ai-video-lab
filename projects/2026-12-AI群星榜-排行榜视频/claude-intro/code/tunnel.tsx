// 二 · 命名（4.017 – 7.55）：Claude 星芒标志铺满全屏当遮罩，透过它向内狂飞。
// 隧道里是她的过去：真实的型号报告、发布剪报、公式、匿名用户的称赞、所有型号名与模型 ID。
// 中心的计数器按时间顺序把每一代型号翻过去，越翻越快，7.42 落在 FABLE 5.2；随后星芒张开吞没画面 → 7.55 白 → 7.6 FABLE。
// 事实：型号与模型 ID、报告标题都是公开发布过的；称赞是匿名的、不署任何真实的人名或媒体。
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FONT_INTRO } from './fonts';
import { Clipping } from './clippings';
import { COL, EZ, KICKS, T, clamp01, kickEnv, lerp, noise, prog, rng } from './timeline';

const T0 = T.S2; // 4.017
const T1 = T.VOICE - 0.05; // 7.55 白
const OPEN = 7.42; // 落在 FABLE 5.2，星芒张开
const TT = T1 - T0;

/* ───────── 星芒（Claude 标志）：12 道粗细、长短不一的光芒 + 中心 ───────── */
const RAYS = (() => {
  const r = rng(31);
  return Array.from({ length: 12 }, (_, i) => ({
    a: -Math.PI / 2 + (i * Math.PI * 2) / 12 + (r() - 0.5) * 0.14,
    len: 0.72 + 0.28 * r(),
    w0: 0.07 + 0.016 * r(),
    w1: 0.038 + 0.01 * r(),
  }));
})();

/** 所有子路径同一绕向（nonzero 下取并集） */
export const sparkPath = (cx: number, cy: number, R: number, rot: number) => {
  const P = (x: number, y: number) => `${(cx + x).toFixed(1)} ${(cy + y).toFixed(1)}`;
  let d = '';
  for (const ray of RAYS) {
    const a = ray.a + rot;
    const ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
    const b = 0.08 * R, L = ray.len * R, w0 = ray.w0 * R, w1 = ray.w1 * R;
    const pts: string[] = [P(ux * b + nx * w0, uy * b + ny * w0), P(ux * L + nx * w1, uy * L + ny * w1)];
    for (let j = 1; j < 8; j++) {
      const f = (j / 8) * Math.PI;
      pts.push(P(ux * L + (nx * Math.cos(f) + ux * Math.sin(f)) * w1, uy * L + (ny * Math.cos(f) + uy * Math.sin(f)) * w1));
    }
    pts.push(P(ux * L - nx * w1, uy * L - ny * w1), P(ux * b - nx * w0, uy * b - ny * w0));
    d += `M ${pts.join(' L ')} Z `;
  }
  const hub: string[] = [];
  for (let j = 0; j < 32; j++) {
    const th = -(j / 32) * Math.PI * 2;
    hub.push(P(Math.cos(th) * 0.17 * R, Math.sin(th) * 0.17 * R));
  }
  d += `M ${hub.join(' L ')} Z`;
  return d;
};

/* ───────── 型号：中心计数器（按发布顺序） ───────── */
const LINEAGE: { n: string; name: string; y: string }[] = [
  { n: '1', name: 'CLAUDE', y: '2023' },
  { n: '1.3', name: 'CLAUDE', y: '2023' },
  { n: '1.1', name: 'INSTANT', y: '2023' },
  { n: '2', name: 'CLAUDE', y: '2023' },
  { n: '2.1', name: 'CLAUDE', y: '2023' },
  { n: '3', name: 'HAIKU', y: '2024' },
  { n: '3', name: 'SONNET', y: '2024' },
  { n: '3', name: 'OPUS', y: '2024' },
  { n: '3.5', name: 'SONNET', y: '2024' },
  { n: '3.5', name: 'HAIKU', y: '2024' },
  { n: '3.7', name: 'SONNET', y: '2025' },
  { n: '4', name: 'SONNET', y: '2025' },
  { n: '4', name: 'OPUS', y: '2025' },
  { n: '4.1', name: 'OPUS', y: '2025' },
  { n: '4.5', name: 'SONNET', y: '2025' },
  { n: '4.5', name: 'HAIKU', y: '2025' },
  { n: '4.5', name: 'OPUS', y: '2025' },
  { n: 'FABLE', name: '5.2', y: 'NOW' },
];
const LAST = LINEAGE.length - 1;
const LIN_T0 = 4.03;
const LIN_POW = 1.9; // 越翻越快
const linIdx = (t: number) => Math.min(LAST, Math.floor(LAST * Math.pow(prog(t, LIN_T0, OPEN - LIN_T0), LIN_POW) + 1e-6));
const linAt = (i: number) => LIN_T0 + Math.pow(i / LAST, 1 / LIN_POW) * (OPEN - LIN_T0);

/* ───────── 镜头：一路加速，底鼓上猛冲 ───────── */
const SURGE = 650, SURGE_T = 0.1;
export const camZ = (t: number) => {
  const tau = Math.max(0, t - T0), p = tau / TT;
  let z = 1300 * tau + 3600 * TT * (p * p * p) / 3;
  for (const k of KICKS) if (k >= 4.0 && k <= OPEN && t > k) z += SURGE * (1 - Math.exp(-(t - k) / SURGE_T));
  // 7.36 起三十二分音符冲刺：再加一段
  if (t > 7.36) z += 2600 * Math.pow(Math.min(t, T1) - 7.36, 2) / 0.19;
  return z;
};
const Z_END = camZ(T1);

/* ───────── 隧道里的东西 ───────── */
const FORMULAS = ['ζ(s) = Σ 1/nˢ', 'ζ(½ + it) = 0', 'Re(s) = ½', '∏ₚ (1 − p⁻ˢ)⁻¹', 'ξ(s) = ξ(1 − s)', 'softmax(QKᵀ/√dₖ)V', 'P(xₜ | x₍<ₜ₎)', 'L = −Σ log p(xₜ)', 'max E[r] − β·KL(π ‖ π_ref)', 'ψ(x) = x − Σ x^ρ/ρ', '∇θ J(θ)', 'Attention(Q, K, V)', 'π(x) ~ Li(x)', 'ρ = ½ + iγ', 'H(p, q) = −Σ p log q', 'ζ(2) = π²/6'];
const IDS = ['claude-instant-1.2', 'claude-2.1', 'claude-3-opus-20240229', 'claude-3-haiku-20240307', 'claude-3-5-sonnet-20240620', 'claude-3-5-sonnet-20241022', 'claude-3-7-sonnet-20250219', 'claude-sonnet-4-20250514', 'claude-opus-4-20250514', 'claude-opus-4-1-20250805', 'claude-sonnet-4-5-20250929', 'claude-haiku-4-5-20251001'];
const VERS = ['CLAUDE 1', 'CLAUDE 1.3', 'INSTANT 1.1', 'CLAUDE 2', 'CLAUDE 2.1', '3 HAIKU', '3 SONNET', '3 OPUS', '3.5 SONNET', '3.5 HAIKU', '3.7 SONNET', 'SONNET 4', 'OPUS 4', 'OPUS 4.1', 'SONNET 4.5', 'HAIKU 4.5', 'OPUS 4.5'];
const REPORTS: { kind: string; title: string; date: string }[] = [
  { kind: 'PAPER', title: 'Constitutional AI: Harmlessness from AI Feedback', date: 'DEC 2022' },
  { kind: 'MODEL CARD', title: 'Model Card and Evaluations for Claude Models', date: 'JUL 2023' },
  { kind: 'MODEL CARD', title: 'The Claude 3 Model Family: Opus, Sonnet, Haiku', date: 'MAR 2024' },
  { kind: 'ADDENDUM', title: 'Claude 3.5 Sonnet Model Card Addendum', date: 'JUN 2024' },
  { kind: 'SYSTEM CARD', title: 'Claude 3.7 Sonnet System Card', date: 'FEB 2025' },
  { kind: 'SYSTEM CARD', title: 'System Card: Claude Opus 4 & Claude Sonnet 4', date: 'MAY 2025' },
];
const PRAISE = ['“It writes like someone who reads.”', '“它懂我想说什么。”', '“The one I trust with my codebase.”', '“Thank you, Claude.”', '“我最信任的同事。”', '“It told me it didn’t know. I believed everything else.”', '“陪我写完了毕业论文。”', '“The best writer in the room.”', '“她从不敷衍。”'];
const CLIP_IDS = ['haiku3', 'haiku45', 'sonnet35', 'sonnet37', 'opus4'];

type Item = { kind: 'formula' | 'id' | 'ver' | 'report' | 'praise' | 'clip'; z: number; x: number; y: number; rot: number; i: number; size: number; gold?: boolean };
const ITEMS: Item[] = (() => {
  const r = rng(4242);
  const out: Item[] = [];
  const ring = (rMin: number, rMax: number) => {
    const a = r() * Math.PI * 2, rr = rMin + (rMax - rMin) * r();
    return { x: Math.cos(a) * rr, y: Math.sin(a) * rr * 0.62 };
  };
  const span = Z_END + 5200;
  // 版本名按时间顺序沿路排开（和中心计数器同向），每个出现两次
  VERS.forEach((_, i) => {
    for (let k = 0; k < 2; k++) out.push({ kind: 'ver', i, z: 900 + ((i + k * 0.5) / VERS.length) * (span - 2000) + r() * 300, ...ring(520, 1150), rot: (r() - 0.5) * 10, size: 70 + 50 * r() });
  });
  IDS.forEach((_, i) => out.push({ kind: 'id', i, z: 700 + (i / IDS.length) * (span - 1500) + r() * 400, ...ring(560, 1250), rot: (r() - 0.5) * 8, size: 30 + 14 * r() }));
  for (let i = 0; i < 34; i++) out.push({ kind: 'formula', i: i % FORMULAS.length, z: 600 + r() * span, ...ring(520, 1300), rot: (r() - 0.5) * 24, size: 46 + 60 * r(), gold: r() < 0.35 });
  REPORTS.forEach((_, i) => out.push({ kind: 'report', i, z: 1500 + (i / REPORTS.length) * (span - 3000) + r() * 500, ...ring(520, 900), rot: (r() - 0.5) * 14, size: 1 }));
  PRAISE.forEach((_, i) => out.push({ kind: 'praise', i, z: 1200 + (i / PRAISE.length) * (span - 2400) + r() * 600, ...ring(560, 1100), rot: (r() - 0.5) * 12, size: 44 + 16 * r() }));
  // 五张发布剪报：底鼓猛冲后贴着镜头擦过
  [4.52, 5.0, 5.49, 5.97, 6.46].forEach((k, i) => {
    const a = r() * Math.PI * 2;
    out.push({ kind: 'clip', i, z: camZ(k + 0.2) + 640, x: Math.cos(a) * 260, y: Math.sin(a) * 160, rot: (r() - 0.5) * 12, size: 0.42 });
  });
  return out;
})();
const STREAKS = (() => {
  const r = rng(99);
  return Array.from({ length: 80 }, () => {
    const a = r() * Math.PI * 2, rr = 300 + r() * 1300;
    return { x: Math.cos(a) * rr, y: Math.sin(a) * rr * 0.62, z: r() * 7000, len: 300 + r() * 500, w: 1 + r() * 2.5 };
  });
})();

const F = 760, NEAR = 70, FAR = 4600;

const ItemBody: React.FC<{ it: Item; t: number }> = ({ it, t }) => {
  if (it.kind === 'formula') return <div style={{ font: `italic 500 ${it.size}px ${FONT_INTRO.serif}`, color: it.gold ? COL.gold : COL.bone, textShadow: '0 0 18px rgba(240,160,112,.55)' }}>{FORMULAS[it.i]}</div>;
  if (it.kind === 'id') return <div style={{ font: `500 ${it.size}px ${FONT_INTRO.mono}`, color: COL.ember, letterSpacing: '0.08em', opacity: 0.9 }}>{IDS[it.i]}</div>;
  if (it.kind === 'ver') return (
    <div style={{ font: `600 ${it.size}px/1 ${FONT_INTRO.serif}`, color: COL.bone, letterSpacing: '0.02em', textShadow: '0 0 24px rgba(240,160,112,.5)' }}>
      <span style={{ font: `600 ${it.size * 0.28}px ${FONT_INTRO.mono}`, letterSpacing: '0.4em', color: COL.orange, display: 'block', marginBottom: it.size * 0.08 }}>CLAUDE</span>
      {VERS[it.i]}
    </div>
  );
  if (it.kind === 'praise') return (
    <div style={{ background: 'linear-gradient(160deg, #F1E6D0, #D9C8AA)', padding: '18px 30px 14px', boxShadow: '0 12px 40px rgba(0,0,0,.6)', maxWidth: 760 }}>
      <div style={{ font: `italic 500 ${it.size}px/1.15 ${FONT_INTRO.serif}`, color: '#2a211b', whiteSpace: 'normal' }}>{PRAISE[it.i]}</div>
      <div style={{ font: `600 15px ${FONT_INTRO.mono}`, letterSpacing: '0.3em', color: '#A5502E', marginTop: 10 }}>— A USER · 用户留言</div>
    </div>
  );
  if (it.kind === 'report') {
    const rp = REPORTS[it.i];
    return (
      <div style={{ width: 560, height: 740, background: '#F4EFE6', boxShadow: '0 20px 70px rgba(0,0,0,.7)', padding: '46px 48px', boxSizing: 'border-box', position: 'relative' }}>
        <div style={{ font: `600 15px ${FONT_INTRO.mono}`, letterSpacing: '0.3em', color: COL.orange }}>ANTHROPIC · {rp.kind}</div>
        <div style={{ height: 2, background: '#1d1611', margin: '14px 0 30px' }} />
        <div style={{ font: `500 50px/1.08 ${FONT_INTRO.serif}`, color: '#1d1611', whiteSpace: 'normal' }}>{rp.title}</div>
        <div style={{ marginTop: 34, display: 'flex', flexDirection: 'column', gap: 13 }}>
          {Array.from({ length: 14 }, (_, j) => <div key={j} style={{ height: 7, width: `${j % 5 === 4 ? 55 : 92 - ((j * 7) % 13)}%`, background: 'rgba(29,22,17,.22)' }} />)}
        </div>
        <div style={{ position: 'absolute', left: 48, bottom: 40, font: `600 15px ${FONT_INTRO.mono}`, letterSpacing: '0.3em', color: '#4a3a2e' }}>{rp.date}</div>
      </div>
    );
  }
  return <div style={{ width: 1920, height: 1080, position: 'relative' }}><Clipping id={CLIP_IDS[it.i]} k={0.35} /></div>;
};

/** 整张纸不透明、星芒处挖空的遮罩（SVG data URL，alpha 遮罩） */
const holeMask = (d: string) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1920' height='1080'><defs><mask id='m'><rect x='-50' y='-50' width='2020' height='1180' fill='white'/><path d='${d}' fill='black'/></mask></defs><rect x='-50' y='-50' width='2020' height='1180' fill='black' mask='url(%23m)'/></svg>`;
  return `url("data:image/svg+xml;utf8,${svg.replace(/#/g, '%23').replace(/"/g, "'").replace(/</g, '%3C').replace(/>/g, '%3E')}")`;
};

export const SegTunnel: React.FC<{ t: number }> = ({ t }) => {
  const p = clamp01((t - T0) / TT);
  const cz = camZ(t);
  const zNow = cz;
  const kick = kickEnv(t, 0.12);
  const rush = t > 7.36 ? prog(t, 7.36, T1 - 7.36) : 0;
  // 发狂的抖：越来越大，底鼓上炸一下；镜头还在滚转
  const amp = 3 + 18 * p * p + 16 * kick + 22 * rush;
  const sx = amp * noise(t * 13, 1), sy = amp * noise(t * 13, 5);
  const roll = (0.6 + 3 * p * p + 4 * rush) * noise(t * 6, 3) + 1.5 * kick * noise(t * 30, 2);
  const speed = 0.25 + 0.75 * p * p + 0.4 * kick;

  // 星芒：4.03 从小开出来铺满全屏，跟着底鼓呼吸，7.42 张开吞掉画面
  const bloom = EZ.out(prog(t, T0, 0.32));
  const open = EZ.in(prog(t, OPEN, T1 - OPEN));
  const R = lerp(260, 1380, bloom) * (1 + 0.06 * kickEnv(t, 0.14)) * (1 + 14 * open);
  const rot = (t - T0) * 0.1 + 0.05 * kickEnv(t, 0.2) - 0.4 * (1 - bloom);
  const lx = 960 - 0.4 * sx, ly = 540 - 0.4 * sy;
  const d = sparkPath(lx, ly, R, rot);

  // 中心计数器
  const idx = linIdx(t);
  const pop = Math.exp(-(t - linAt(idx)) / 0.07);
  const cur = LINEAGE[idx], prev = LINEAGE[Math.max(0, idx - 1)];
  const final = idx === LAST;
  const slam = final ? EZ.out(clamp01((t - OPEN) / 0.08)) : 1;

  const vis = ITEMS.map((it) => ({ it, dz: it.z - zNow })).filter((o) => o.dz > NEAR && o.dz < FAR).sort((a, b) => b.dz - a.dz);

  return (
    <AbsoluteFill style={{ background: '#EFE6D6', overflow: 'hidden' }}>
      {/* 星芒里：隧道（铺满全屏，上面盖一张挖了星芒形洞的纸） */}
      <AbsoluteFill>
        <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 50%, #5a3220 0%, #24140d 30%, #0A0807 70%)' }} />
        <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) rotate(${roll}deg)`, transformOrigin: '960px 540px' }}>
          {/* 尽头的光 */}
          <div style={{ position: 'absolute', left: 960 - 420, top: 540 - 420, width: 840, height: 840, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,238,214,.85) 0%, rgba(240,160,112,.35) 18%, transparent 60%)', transform: `scale(${0.8 + 0.5 * kick + 0.6 * rush})`, mixBlendMode: 'screen' }} />
          {/* 速度线 */}
          <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, overflow: 'visible' }}>
            {STREAKS.map((s, i) => {
              const z = ((s.z - zNow * 1.3) % 7000 + 7000) % 7000 + NEAR;
              const z2 = z + s.len * (0.6 + 2.5 * speed);
              const a = F / z, b = F / z2;
              const op = clamp01((7000 - z) / 2000) * (0.12 + 0.5 * speed);
              return <line key={i} x1={960 + s.x * a} y1={540 + s.y * a} x2={960 + s.x * b} y2={540 + s.y * b} stroke={i % 5 ? COL.bone : COL.ember} strokeWidth={s.w * Math.min(4, a)} opacity={op} strokeLinecap="round" />;
            })}
          </svg>
          {vis.map(({ it, dz }, n) => {
            const s = (F / dz) * (it.kind === 'clip' ? it.size : 1);
            const X = 960 + it.x * (F / dz), Y = 540 + it.y * (F / dz);
            if (Math.abs(X - 960) > 2400 || Math.abs(Y - 540) > 1600) return null;
            // 中心留给计数器：投影点离中心越近越透明
            const op = clamp01((FAR - dz) / 1400) * clamp01((dz - NEAR) / 200) * clamp01((Math.hypot((X - 960) / 1.4, Y - 540) - 170) / 220);
            if (op <= 0.01) return null;
            const blur = dz < 450 ? (450 - dz) / 60 : 0;
            return (
              <div key={n} style={{ position: 'absolute', left: X, top: Y, transform: `translate(-50%,-50%) scale(${s}) rotate(${it.rot}deg)`, opacity: op, filter: blur > 0.2 ? `blur(${blur / Math.max(1, s)}px)` : undefined, whiteSpace: 'nowrap' }}>
                <ItemBody it={it} t={t} />
              </div>
            );
          })}
          {/* 中心：型号一代代翻过去 */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: 540 - 150, height: 300, textAlign: 'center' }}>
            {!final && idx > 0 && pop > 0.05 && (
              <div style={{ position: 'absolute', left: 0, right: 0, top: 0, transform: `translateY(${-90 * (1 - pop)}px) scale(${1 - 0.2 * (1 - pop)})`, opacity: 0.5 * pop, filter: 'blur(3px)' }}>
                <Counter e={prev} />
              </div>
            )}
            <div style={{ position: 'absolute', left: 0, right: 0, top: 0, transform: `translateY(${50 * pop}px) scale(${(1 + 0.25 * pop) * lerp(1.8, 1, slam)})` }}>
              <Counter e={cur} final={final} />
            </div>
          </div>
          {/* 底鼓上的白 */}
          <AbsoluteFill style={{ background: '#FFF4E2', opacity: 0.18 * kickEnv(t, 0.07) + 0.6 * open, mixBlendMode: 'screen' }} />
        </AbsoluteFill>
      </AbsoluteFill>
      {/* 星芒外：一页旧纸，印满她用过的名字；星芒形的洞边缘透出橙色的光 */}
      {open < 0.98 && (
        <AbsoluteFill style={{ filter: 'drop-shadow(0 0 5px rgba(204,120,92,.95)) drop-shadow(0 0 24px rgba(204,120,92,.55))' }}>
          <AbsoluteFill style={{ WebkitMaskImage: holeMask(d), maskImage: holeMask(d), WebkitMaskSize: '1920px 1080px', maskSize: '1920px 1080px', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' }}>
            <AbsoluteFill style={{ transform: `translate(${0.3 * sx}px, ${0.3 * sy}px) scale(1.03)` }}>
              <PaperWall t={t} />
            </AbsoluteFill>
          </AbsoluteFill>
        </AbsoluteFill>
      )}
      {/* 纸面上的标注 */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 40, textAlign: 'center', font: `600 16px ${FONT_INTRO.mono}`, letterSpacing: '0.42em', color: '#2a211b', opacity: 1 - open }}>她的每一个名字，都是一种写作</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 66, textAlign: 'center', font: `italic 500 18px ${FONT_INTRO.serif}`, letterSpacing: '0.2em', color: '#2a211b', opacity: 0.75 * (1 - open) }}>every name she bore was a form of writing</div>
      <div style={{ position: 'absolute', left: 64, bottom: 44, font: `600 15px ${FONT_INTRO.mono}`, letterSpacing: '0.3em', color: '#2a211b', opacity: 1 - open }}>{`LINEAGE ${String(idx + 1).padStart(2, '0')} / ${LINEAGE.length} · ${cur.y}`}</div>
      <div style={{ position: 'absolute', right: 64, bottom: 44, font: `600 15px ${FONT_INTRO.mono}`, letterSpacing: '0.3em', color: COL.orange, opacity: 1 - open }}>{`DEPTH ${Math.floor(cz).toLocaleString('en-US')}`}</div>
    </AbsoluteFill>
  );
};

const Counter: React.FC<{ e: { n: string; name: string; y: string }; final?: boolean }> = ({ e, final }) => (
  <div style={{ color: final ? COL.ember : COL.bone, textShadow: final ? '0 0 40px rgba(240,160,112,.9)' : '0 0 30px rgba(240,160,112,.45)' }}>
    <div style={{ font: `600 22px ${FONT_INTRO.mono}`, letterSpacing: '0.6em', color: COL.orange, marginLeft: '0.6em' }}>CLAUDE</div>
    <div style={{ font: `600 ${e.n.length > 3 ? 150 : 190}px/1 ${FONT_INTRO.serif}`, letterSpacing: '-0.01em', marginTop: 8 }}>{e.n}</div>
    <div style={{ font: `600 34px ${FONT_INTRO.mono}`, letterSpacing: '0.5em', marginTop: 6, marginLeft: '0.5em' }}>{e.name}</div>
  </div>
);

/* 星芒外的纸：竖排的型号与日期，像一页族谱 */
const WALL = (() => {
  const r = rng(808);
  const words = [...VERS, ...IDS];
  return Array.from({ length: 46 }, (_, i) => ({ x: (i % 23) * 86 + 10 + r() * 20, y: i < 23 ? 120 : 600, txt: words[i % words.length], op: 0.1 + 0.12 * r() }));
})();
const PaperWall: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, #F4ECDD 0%, #E9DDC6 60%, #D6C5A6 100%)' }}>
    {WALL.map((w, i) => (
      <div key={i} style={{ position: 'absolute', left: w.x, top: w.y - ((t - T0) * 40 * (i % 2 ? 1 : -1)), writingMode: 'vertical-rl', font: `500 22px ${FONT_INTRO.mono}`, letterSpacing: '0.3em', color: '#2a211b', opacity: w.op, whiteSpace: 'nowrap' }}>{w.txt}</div>
    ))}
  </AbsoluteFill>
);

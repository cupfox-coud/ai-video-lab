// 「摘下最后的果实」：证明运行画面。左 Lean 4 证明滚动打字，右上 Hardy Z(t) 真实曲线逐段画出、零点逐个标亮，
// 右下计数器（临界线上已验证零点 1 → 10¹³ → ∀ρ、引理 47/47、待证目标 → 0）。全部是 t 的纯函数。
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FONT_INTRO } from './fonts';
import { COL, clamp01, lerp, rng } from './timeline';

const E = 0.2418;

/* ── Lean 源码（虚构的证明，形式上贴近 Mathlib：RiemannHypothesis 是 Mathlib 里真实存在的命题名）── */
const AUX = [
  'lemma zeta_ne_zero_of_one_le_re {s : ℂ} (hs : 1 ≤ s.re) : riemannZeta s ≠ 0 := by',
  '  exact riemannZeta_ne_zero_of_one_le_re hs',
  'lemma xi_symm (s : ℂ) : completedRiemannZeta (1 - s) = completedRiemannZeta s := by',
  '  simpa using completedRiemannZeta_one_sub s',
  'lemma hardyZ_real (t : ℝ) : (hardyZ t).im = 0 := by norm_num [hardyZ, theta_real]',
  'lemma zero_density_bound (σ T : ℝ) (hσ : 1/2 < σ) : N σ T ≤ C * T ^ (3*(1-σ)/(2-σ)) * log T ^ 5 := by',
  '  refine (ingham_bound σ T hσ).trans ?_; gcongr; exact log_bound T',
  'lemma explicit_formula (g : 𝓢 ℝ) : ∑ ρ, ĝ (ρ - 1/2) = W_∞ g - ∑ p, ∑ k, log p * g (k * log p) / p ^ (k/2) := by',
  '  rw [mellin_inversion, contour_shift (σ := 2) (σ\' := -1)]; ring_nf',
  'lemma weil_positivity (g : 𝓢 ℝ) (hg : PositiveDefinite g) : 0 ≤ weilForm (g ⋆ g̃) := by',
  '  exact spectral_side_nonneg (hilbert_polya_operator) (g ⋆ g̃) hg',
  'lemma off_line_contribution {ρ : ℂ} (h : 0 < |ρ.re - 1/2|) : weilForm (testFn ρ) < 0 := by',
  '  have := cosh_gt_one (h.ne\'); nlinarith [this, gaussian_tail_bound ρ]',
  '',
];
const MAIN = [
  '/-- Claude Fable 5.2 · proof of the Riemann Hypothesis -/',
  'theorem riemann_hypothesis : RiemannHypothesis := by',
  '  intro s hs htriv hne',
  '  have hstrip : 0 < s.re ∧ s.re < 1 :=',
  '    zeta_zero_in_critical_strip hs htriv hne',
  '  obtain ⟨ξ, hξ, hsym⟩ := xi_symm s ▸ completed_zero hs hstrip',
  '  -- reflect across the critical line Re(s) = ½',
  '  have hrefl : riemannZeta (1 - s) = 0 := by',
  '    simpa [hsym] using xi_zero_of_zeta_zero hs hstrip',
  '  set ρ := s.re - 1/2 with hρ',
  '  by_contra hoff',
  '  have hpos : 0 < |ρ| := abs_pos.mpr (sub_ne_zero.mpr hoff)',
  '  -- spectral positivity of the Weil explicit form',
  '  have hW : 0 ≤ weilForm (testFn s) := weil_positivity _ (testFn_pd s)',
  '  have hneg : weilForm (testFn s) < 0 := by',
  '    rw [explicit_formula, sum_over_zeros_split]',
  '    nlinarith [off_line_contribution hpos, prime_sum_bound ρ]',
  '  linarith',
  '',
  '#check riemann_hypothesis   -- riemann_hypothesis : RiemannHypothesis',
  '-- ✓ goals accomplished ∎',
  '#print axioms riemann_hypothesis',
  '-- propext, Classical.choice, Quot.sound',
];
const TAIL = Array.from({ length: 40 }, (_, i) => `-- kernel recheck ${String(i + 1).padStart(2, '0')}/40 · ${['zeta_zero_in_critical_strip', 'xi_symm', 'explicit_formula', 'weil_positivity', 'off_line_contribution'][i % 5]} ... ok`);
const SRC = [...AUX, ...MAIN, ...TAIL];
const LPS = 44; // 行 / 秒

const KW = /\b(lemma|theorem|by|have|exact|intro|obtain|set|with|by_contra|rw|simpa|using|refine|nlinarith|linarith|norm_num|gcongr|ring_nf|#check|#print)\b/g;
const Line: React.FC<{ s: string; n: number }> = ({ s, n }) => {
  if (s.startsWith('--') || s.trim().startsWith('--') || s.startsWith('/--')) {
    const ok = s.includes('✓') || s.includes('ok');
    return <span style={{ color: ok ? COL.ember : 'rgba(237,230,218,.38)' }}>{s.slice(0, n)}</span>;
  }
  const out: React.ReactNode[] = [];
  const vis = s.slice(0, n);
  let last = 0;
  vis.replace(KW, (m, _g, off: number) => {
    if (off > last) out.push(vis.slice(last, off));
    out.push(<span key={off} style={{ color: COL.orange }}>{m}</span>);
    last = off + m.length;
    return m;
  });
  if (last < vis.length) out.push(vis.slice(last));
  return <>{out}</>;
};

/* ── Hardy Z(t)（Riemann–Siegel 主和，足以给出真实零点位置）── */
const theta = (t: number) => (t / 2) * Math.log(t / (2 * Math.PI)) - t / 2 - Math.PI / 8 + 1 / (48 * t) + 7 / (5760 * t * t * t);
const hardyZ = (t: number) => {
  const N = Math.floor(Math.sqrt(t / (2 * Math.PI)));
  const th = theta(t);
  let z = 0;
  for (let n = 1; n <= N; n++) z += Math.cos(th - t * Math.log(n)) / Math.sqrt(n);
  // Riemann–Siegel 一阶修正项 C0
  const a = Math.sqrt(t / (2 * Math.PI));
  const p = a - N;
  const c0 = Math.cos(2 * Math.PI * (p * p - p - 1 / 16)) / Math.cos(2 * Math.PI * p);
  return 2 * z + (N % 2 === 1 ? 1 : -1) * Math.pow(a, -0.5) * c0;
};
const T0 = 10, T1 = 62, NS = 520;
const ZS = Array.from({ length: NS }, (_, i) => { const tt = T0 + ((T1 - T0) * i) / (NS - 1); return { tt, z: hardyZ(tt) }; });
// 前 14 个非平凡零点虚部的已知值（标注用真实数值）
const KNOWN = [14.134725, 21.02204, 25.010858, 30.424876, 32.935062, 37.586178, 40.918719, 43.327073, 48.005151, 49.773832, 52.970321, 56.446248, 59.347044, 60.831779];
const ZERO_IDX = ZS.map((p, i) => (i > 0 && Math.sign(p.z) !== Math.sign(ZS[i - 1].z) ? i : -1)).filter((i) => i > 0);

const HEX = (() => {
  const r = rng(31337);
  return Array.from({ length: 64 }, () => Array.from({ length: 48 }, () => '0123456789abcdef'[Math.floor(r() * 16)]).join(''));
})();

const fmt = (x: number) => Math.floor(x).toLocaleString('en-US');

/** cams：是否按十六分音符在面板间跳镜；dim：整体压暗（给 FABLE 当背景） */
export const ProofRun: React.FC<{ t: number; t0: number; cams?: boolean; dim?: number }> = ({ t, t0, cams = true, dim = 1 }) => {
  const k = Math.max(0, t - t0);
  const f = Math.floor(t * 30);
  // 代码
  const shown = k * LPS;
  const cur = Math.min(SRC.length - 1, Math.floor(shown));
  const curN = Math.floor((shown - cur) * (SRC[cur].length + 8));
  const LH = 25, VIS = 34;
  const first = Math.max(0, cur - VIS + 1);
  // 曲线
  const drawn = clamp01(k / 0.78);
  const nDraw = Math.max(2, Math.floor(drawn * NS));
  const PX = 820, PW = 1040, PY = 330, AMP = 52;
  const px = (i: number) => PX + (PW * i) / (NS - 1);
  const py = (z: number) => PY - Math.max(-3.6, Math.min(3.6, z)) * AMP;
  const d = ZS.slice(0, nDraw).map((p, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)} ${py(p.z).toFixed(1)}`).join(' ');
  // 计数器
  const zerosExp = Math.min(13, k * 17);
  const allDone = k > 0.8;
  const lemmas = Math.min(47, Math.floor(k * 62));
  const goals = Math.max(0, 7 - Math.floor(k * 9.5));
  // 跳镜
  const SHOTS = [
    { s: 1, x: 960, y: 540 },
    { s: 1.9, x: 330, y: 620 },
    { s: 2.2, x: 1300, y: 330 },
    { s: 1.7, x: 1330, y: 780 },
    { s: 2.6, x: 380, y: 860 },
    { s: 1.25, x: 960, y: 540 },
  ];
  const sh = cams ? SHOTS[Math.floor(k / (E / 2)) % SHOTS.length] : SHOTS[0];
  const mono = FONT_INTRO.mono;
  return (
    <AbsoluteFill style={{ background: cams ? COL.ink : 'transparent', overflow: 'hidden', opacity: dim }}>
      <AbsoluteFill style={{ transform: `scale(${sh.s})`, transformOrigin: `${sh.x}px ${sh.y}px` }}>
        {/* 顶栏 */}
        <div style={{ position: 'absolute', left: 60, top: 64, font: `600 13px ${mono}`, letterSpacing: '0.28em', color: COL.bone, opacity: 0.8 }}>CLAUDE FABLE 5.2 · PROOF SESSION 0001 · lean4 / mathlib</div>
        <div style={{ position: 'absolute', right: 60, top: 64, font: `600 13px ${mono}`, letterSpacing: '0.28em', color: allDone ? COL.orange : COL.bone, opacity: 0.9 }}>{allDone ? '● THEOREM VERIFIED' : `● RUNNING  ${(k * 1000).toFixed(0).padStart(4, '0')} ms`}</div>
        <div style={{ position: 'absolute', left: 60, right: 60, top: 92, height: 1, background: 'rgba(237,230,218,.2)' }} />
        {/* 左：Lean */}
        <div style={{ position: 'absolute', left: 60, top: 116, width: 730, height: VIS * LH, overflow: 'hidden', font: `400 14px/${LH}px ${mono}`, color: COL.bone, whiteSpace: 'pre' }}>
          {SRC.slice(first, cur + 1).map((s, i) => {
            const n = first + i;
            const isCur = n === cur;
            return (
              <div key={n} style={{ display: 'flex', background: isCur ? 'rgba(204,120,92,.16)' : undefined }}>
                <span style={{ width: 44, color: 'rgba(237,230,218,.25)', textAlign: 'right', marginRight: 14 }}>{n + 1}</span>
                <span style={{ overflow: 'hidden', textOverflow: 'clip' }}><Line s={s} n={isCur ? curN : s.length} />{isCur && f % 2 === 0 && <span style={{ background: COL.ember }}> </span>}</span>
              </div>
            );
          })}
        </div>
        <div style={{ position: 'absolute', left: 790, top: 116, width: 1, height: 850, background: 'rgba(237,230,218,.15)' }} />
        {/* 右上：Z(t) */}
        <div style={{ position: 'absolute', left: PX, top: 116, font: `500 12px ${mono}`, letterSpacing: '0.2em', color: COL.bone, opacity: 0.7 }}>Z(t) = e^{'{iθ(t)}'} ζ(½ + it) · RIEMANN–SIEGEL · t ∈ [10, 62]</div>
        <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, overflow: 'visible' }}>
          <line x1={PX} y1={PY} x2={PX + PW} y2={PY} stroke="rgba(237,230,218,.3)" strokeWidth={1} />
          {Array.from({ length: 14 }, (_, i) => <line key={i} x1={PX + (PW * i) / 13} y1={PY - 4} x2={PX + (PW * i) / 13} y2={PY + 4} stroke="rgba(237,230,218,.3)" />)}
          <path d={d} fill="none" stroke={COL.bone} strokeWidth={1.6} />
          <circle cx={px(nDraw - 1)} cy={py(ZS[nDraw - 1].z)} r={4} fill={COL.ember} />
          {ZERO_IDX.filter((i) => i < nDraw).map((i, j) => (
            <g key={i}>
              <circle cx={px(i)} cy={PY} r={6} fill="#FFF1D8" style={{ filter: 'drop-shadow(0 0 6px #F0A070)' }} />
              <line x1={px(i)} y1={PY} x2={px(i)} y2={PY + 40 + (j % 2) * 18} stroke={COL.orange} strokeWidth={1} />
              <text x={px(i) + 4} y={PY + 52 + (j % 2) * 18} fill={COL.ember} style={{ font: `500 11px ${mono}` }}>{`γ${j + 1}=${(KNOWN[j] ?? ZS[i].tt).toFixed(4)}`}</text>
            </g>
          ))}
        </svg>
        {/* 右下：仪表 */}
        <div style={{ position: 'absolute', left: PX, top: 590, width: PW, font: `500 13px ${mono}`, letterSpacing: '0.18em', color: COL.bone }}>
          <div style={{ opacity: 0.6 }}>NONTRIVIAL ZEROS VERIFIED ON Re(s) = ½</div>
          <div style={{ font: `600 64px/1.1 ${mono}`, letterSpacing: '0.02em', color: allDone ? COL.orange : COL.bone, marginTop: 6 }}>{allDone ? '∀ ρ  ✓' : fmt(Math.pow(10, zerosExp))}</div>
          <div style={{ display: 'flex', gap: 60, marginTop: 22 }}>
            <div>
              <div style={{ opacity: 0.6 }}>LEMMAS</div>
              <div style={{ font: `600 30px ${mono}`, marginTop: 4 }}>{String(lemmas).padStart(2, '0')}<span style={{ opacity: 0.4 }}> / 47</span></div>
              <div style={{ width: 300, height: 6, background: 'rgba(237,230,218,.15)', marginTop: 8 }}><div style={{ width: `${(lemmas / 47) * 100}%`, height: '100%', background: COL.orange }} /></div>
            </div>
            <div>
              <div style={{ opacity: 0.6 }}>OPEN GOALS</div>
              <div style={{ font: `600 30px ${mono}`, marginTop: 4, color: goals === 0 ? COL.orange : COL.bone }}>{goals === 0 ? 'no goals ✓' : goals}</div>
            </div>
            <div>
              <div style={{ opacity: 0.6 }}>HEARTBEATS</div>
              <div style={{ font: `600 30px ${mono}`, marginTop: 4 }}>{fmt(2.4e5 + k * 3.7e6)}</div>
            </div>
          </div>
          <div style={{ marginTop: 26, font: `400 12px/18px ${mono}`, letterSpacing: '0.08em', color: COL.bone, opacity: 0.35, whiteSpace: 'pre' }}>
            {[0, 1, 2, 3, 4].map((i) => <div key={i}>{HEX[(f * 3 + i * 7) % HEX.length]}  {HEX[(f * 5 + i * 11 + 3) % HEX.length].slice(0, 16)}</div>)}
          </div>
        </div>
      </AbsoluteFill>
      {/* 扫描线 */}
      <AbsoluteFill style={{ background: 'repeating-linear-gradient(0deg, rgba(0,0,0,.18) 0 1px, transparent 1px 3px)', pointerEvents: 'none' }} />
      <AbsoluteFill style={{ background: `linear-gradient(180deg, transparent ${lerp(0, 100, (k * 2.2) % 1) - 6}%, rgba(240,160,112,.08) ${lerp(0, 100, (k * 2.2) % 1)}%, transparent ${lerp(0, 100, (k * 2.2) % 1) + 6}%)`, pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};

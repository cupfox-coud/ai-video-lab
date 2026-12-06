// Muse 开场 05–08：乐章（线分成五根弦）→ 织造（羊毛 → 织物，token 计数）→ 天琴（星图连线）→ 醒来（睁眼 → ∞ → 剪影落点）
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FONT } from '../fonts';
import { Clip, EyeGlyph, FULL, Lazy, Mono, Thread, V, Vignette, camT, drowse, shake, shakes } from './kit';
import { BSHOT, CSHOT } from './shots';
import { COL, CONTEXT, EZ, MODELS, OF, PULSE, T, VENDOR, clamp01, hitEnv, lerp, prog, rng } from './timeline';

/* ───────── 05 乐章：线一分为五，成了竖琴弦 / 五线谱；八分音符每一下拨一根，三个型号是三个音符 ───────── */
const STAFF_Y0 = 430, STAFF_GAP = 34;
const PLUCKS = PULSE.filter((p) => p >= T.S5 && p < T.S6);
const NOTES = MODELS.map((m, i) => ({ ...m, at: PLUCKS[i], x: 620 + i * 380 }));
/** 分数 → 谱上的高度（分数越高音越高） */
const noteY = (score: number) => lerp(STAFF_Y0 + STAFF_GAP * 4.5, STAFF_Y0 - STAFF_GAP * 0.5, clamp01((score - 32) / 20));

const stringPath = (t: number, y: number, j: number) => {
  const n = 80;
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = lerp(-20, 1940, u);
    let dy = 0;
    PLUCKS.forEach((p, k) => {
      if (t < p || (k % 5) !== j && (k + 2) % 5 !== j) return;
      const a = t - p;
      dy += 16 * Math.exp(-a / 0.45) * Math.sin(Math.PI * u * (1 + (k % 3))) * Math.sin(a * 62 + k);
    });
    pts.push(`${x.toFixed(1)},${(y + dy).toFixed(1)}`);
  }
  return 'M' + pts.join(' L');
};

export const SegLyre: React.FC<{ t: number }> = ({ t }) => {
  const split = EZ.out(prog(t, T.S5, 0.35));
  const d = drowse(t, 5, 0.6);
  const ring = hitEnv(t, PLUCKS, 0.3);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#07080B' }}>
      <div style={camT(d.x, d.y, lerp(1.08, 1.0, EZ.lazy(prog(t, T.S5, 1.9))))}>
        <Clip src={V.B} at={T.S5} from={BSHOT.lyreFrom} style={{ filter: `brightness(${0.42 + ring * 0.12}) saturate(.55) contrast(1.1)` }} />
      </div>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(7,8,11,.55) 0%, rgba(7,8,11,.15) 40%, rgba(7,8,11,.65) 100%)' }} />
      {/* 五根弦：从上一段那根线（y 860）分出来 */}
      {[0, 1, 2, 3, 4].map((j) => {
        const y = lerp(860, STAFF_Y0 + j * STAFF_GAP, split);
        return <Thread key={j} d={stringPath(t, y, j)} w={j === 2 ? 2.2 : 1.4} op={0.9} />;
      })}
      {/* 三个音符 = 三个型号 */}
      {NOTES.map((n, i) => {
        if (t < n.at) return null;
        const k = EZ.slam(prog(t, n.at, 0.22));
        const y = noteY(Number(n.score));
        const top = i === 0;
        return (
          <React.Fragment key={n.ver}>
            <svg style={{ ...FULL, overflow: 'visible', pointerEvents: 'none' }}>
              <g transform={`translate(${n.x} ${y}) scale(${k})`}>
                <ellipse cx={0} cy={0} rx={22} ry={15} transform="rotate(-22)" fill={top ? COL.blue : COL.pearl} />
                <line x1={20} x2={20} y1={-4} y2={-150} stroke={top ? COL.blue : COL.pearl} strokeWidth={2.4} />
              </g>
              {/* 加线 */}
              {y > STAFF_Y0 + STAFF_GAP * 4 && <line x1={n.x - 36} x2={n.x + 36} y1={STAFF_Y0 + STAFF_GAP * 5} y2={STAFF_Y0 + STAFF_GAP * 5} stroke={COL.pearl} strokeWidth={1.4} />}
            </svg>
            <div style={{ position: 'absolute', left: n.x - 20, top: 660, color: COL.pearl, opacity: EZ.out(prog(t, n.at + 0.04, 0.3)), textShadow: '0 0 14px rgba(0,0,0,.8)', whiteSpace: 'nowrap' }}>
              <div style={{ font: `600 12px ${FONT.mono}`, letterSpacing: '0.3em', opacity: 0.75 }}>{['α', 'β', 'γ'][i]} · MUSE {n.ver.toUpperCase()}</div>
              <div style={{ font: `400 ${top ? 88 : 64}px/1 ${FONT.display}`, marginTop: 8, color: top ? COL.blue : COL.pearl }}>{n.score}</div>
              <div style={{ font: `500 13px ${FONT.mono}`, letterSpacing: '0.22em', marginTop: 8, opacity: 0.75 }}>全场 #{n.place} / {OF}</div>
            </div>
          </React.Fragment>
        );
      })}
      <Mono x={150} y={140} col={COL.pearl} op={0.7} size={12}>LYRE · 五线谱 · 三个型号 = 三个音（音高 = 智能指数）</Mono>
      <div style={{ position: 'absolute', left: 150, top: 200, color: COL.pearl, textShadow: '0 0 18px rgba(0,0,0,.7)' }}>
        <Lazy t={t} at={T.S5 + 0.1} text="懒洋洋地，拨了三下。" font={`300 44px ${FONT.serif}`} dur={1.0} />
      </div>
      <Vignette k={0.5} />
    </AbsoluteFill>
  );
};

/* ───────── 06 织造：羊毛捻成纱 → 织机上一根蓝纬线；token 计数织到 1,048,576 = 2²⁰ ───────── */
const WB = { top: 720, bot: 850 };
const WEFT = PULSE.filter((p) => p >= T.S6 - 0.01 && p < T.S7);
const tokensAt = (t: number) => {
  // 每一下织纬翻倍几次；最后一下（12.80）正好落在 2²⁰
  const k = EZ.inOut(prog(t, T.S6, WEFT[WEFT.length - 1] - T.S6));
  return Math.round(Math.pow(2, lerp(4, 20, k)));
};
export const SegWeave: React.FC<{ t: number }> = ({ t }) => {
  const loom = t >= CSHOT.loomAt;
  const hit = hitEnv(t, WEFT, 0.15);
  const sh = shakes(t, WEFT, 4, 0.18);
  const n = tokensAt(t);
  const done = n >= CONTEXT;
  const passes = WEFT.filter((p) => p <= t).length;
  const r = rng(5);
  const warps = Array.from({ length: 22 }, (_, i) => 700 + i * 42 + r() * 6);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#0B0A09' }}>
      <div style={camT(sh.x, sh.y, loom ? lerp(1.0, 1.05, prog(t, CSHOT.loomAt, 1)) : lerp(1.12, 1.02, EZ.out(prog(t, T.S6, 1))))}>
        {!loom && <Clip src={V.C} at={T.S6} from={CSHOT.woolFrom} style={{ filter: `brightness(${0.7 + hit * 0.25}) saturate(.6)` }} />}
        {loom && <Clip src={V.C} at={CSHOT.loomAt} from={CSHOT.loomFrom} style={{ filter: `brightness(${0.62 + hit * 0.25}) saturate(.7)` }} />}
      </div>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 70% 60% at 50% 45%, rgba(11,10,9,.25), rgba(11,10,9,.75))' }} />
      {/* 织带：经线白，每一下穿一根纬线（压一根、挑一根）；最新那根是蓝的 */}
      <svg style={{ ...FULL, pointerEvents: 'none' }}>
        {warps.map((x, i) => <line key={i} x1={x} x2={x} y1={WB.top - 20} y2={WB.bot + 20} stroke={COL.pearl} strokeWidth={1.4} opacity={0.5} />)}
        {Array.from({ length: passes }, (_, k) => {
          const y = WB.bot - k * 22;
          const p = EZ.out(prog(t, WEFT[k], 0.2));
          const xEnd = k % 2 ? lerp(1960, -40, p) : lerp(-40, 1960, p);
          const blue = k === passes - 1;
          const col = blue ? COL.blue : '#E9E2D4';
          const segs: React.ReactNode[] = [];
          warps.forEach((x, i) => {
            if (i === warps.length - 1) return;
            const xb = warps[i + 1];
            if (k % 2 ? x < xEnd : xb > xEnd) return;
            const over = (i + k) % 2 === 0;
            segs.push(<line key={i} x1={x - (over ? 3 : -3)} x2={xb + (over ? 3 : -3)} y1={y} y2={y} stroke={col} strokeWidth={over ? 7 : 3} opacity={over ? 1 : 0.35} strokeLinecap="round" />);
          });
          return <g key={k}>{segs}</g>;
        })}
      </svg>
      {/* 巨字：token 计数 */}
      <div style={{ position: 'absolute', left: 0, width: 1920, top: 300, textAlign: 'center', color: done ? COL.blue : COL.pearl, textShadow: '0 0 30px rgba(0,0,0,.7)' }}>
        <div style={{ font: `500 13px ${FONT.mono}`, letterSpacing: '0.42em', color: COL.pearl, opacity: 0.75 }}>CONTEXT WINDOW · 上下文 · TOKENS</div>
        <div style={{ font: `200 200px/1.05 ${FONT.mono}`, letterSpacing: '-0.02em', marginTop: 10, fontVariantNumeric: 'tabular-nums', transform: `scale(${1 + hit * 0.025})` }}>{n.toLocaleString('en-US')}</div>
        <div style={{ font: `500 15px ${FONT.mono}`, letterSpacing: '0.3em', color: COL.pearl, opacity: done ? 0.9 : 0.4, marginTop: 6 }}>= 2²⁰ · 三个型号都是 1M</div>
      </div>
      {/* 第二条信息：长 PDF 理解 单项第一 */}
      {t >= 12.32 && (
        <div style={{ position: 'absolute', left: 150, top: 640, color: COL.pearl, opacity: EZ.out(prog(t, 12.32, 0.25)), transform: `translateX(${(1 - EZ.out(prog(t, 12.32, 0.3))) * -30}px)`, textShadow: '0 0 14px rgba(0,0,0,.8)' }}>
          <div style={{ font: `500 12px ${FONT.mono}`, letterSpacing: '0.32em', opacity: 0.7 }}>MUSE WONDER FULL</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginTop: 6 }}>
            <span style={{ font: `300 34px ${FONT.serif}`, letterSpacing: '0.12em' }}>长 PDF 理解</span>
            <span style={{ font: `400 58px/1 ${FONT.display}`, color: COL.blue }}>#1</span>
            <span style={{ font: `500 13px ${FONT.mono}`, letterSpacing: '0.2em', opacity: 0.7 }}>单项第一</span>
          </div>
        </div>
      )}
      <Mono x={150} y={140} col={COL.pearl} op={0.7} size={12}>WEAVE · 羊毛 → 纱 → 织物 · 一下一根纬线</Mono>
    </AbsoluteFill>
  );
};

/* ───────── 07 天琴：星图。线把天琴座连起来；俄耳甫斯的琴被缪斯放上了天 ───────── */
// J2000 赤经（时）/ 赤纬（度）/ 星等
const LYRA = [
  { id: 'vega', ra: 18.6156, dec: 38.784, mag: 0.03, name: 'VEGA' },
  { id: 'eps', ra: 18.7392, dec: 39.67, mag: 4.7, name: 'ε' },
  { id: 'zeta', ra: 18.7461, dec: 37.605, mag: 4.3, name: 'ζ' },
  { id: 'delta', ra: 18.9084, dec: 36.899, mag: 4.3, name: 'δ' },
  { id: 'gamma', ra: 18.9824, dec: 32.69, mag: 3.25, name: 'γ SULAFAT' },
  { id: 'beta', ra: 18.8347, dec: 33.363, mag: 3.5, name: 'β SHELIAK' },
];
const SC = 92, C0 = { ra: 18.8, dec: 36.2 }, CEN = { x: 1120, y: 560 };
const proj = (ra: number, dec: number) => ({
  x: CEN.x - (ra - C0.ra) * 15 * Math.cos((dec * Math.PI) / 180) * SC,
  y: CEN.y - (dec - C0.dec) * SC,
});
const P = Object.fromEntries(LYRA.map((s) => [s.id, proj(s.ra, s.dec)]));
const EDGES: [string, string, number][] = [
  ['vega', 'eps', 13.03], ['vega', 'zeta', 13.03], ['zeta', 'delta', 13.4], ['delta', 'gamma', 13.75], ['gamma', 'beta', 14.23], ['beta', 'zeta', 14.46],
];
const FIELD = (() => {
  const r = rng(404);
  return Array.from({ length: 420 }, () => ({ x: r() * 2200 - 140, y: r() * 1300 - 110, m: r() ** 3 }));
})();

export const SegLyra: React.FC<{ t: number }> = ({ t }) => {
  const knot = t >= BSHOT.knotAt;
  const rot = lerp(-3, 1.5, EZ.inOut(prog(t, T.S7, 1.9)));
  const s = lerp(1.1, 1.0, EZ.lazy(prog(t, T.S7, 1.4)));
  const tw = (i: number) => 0.6 + 0.4 * Math.sin(t * 3 + i * 1.7);
  const vk = EZ.out(prog(t, 13.03, 0.5));
  if (knot) {
    // 尾巴：她把线打成 ∞ 结、一拉收紧（TK66 B 段）
    return (
      <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
        <AbsoluteFill style={{ transform: `scale(${lerp(1.0, 1.08, prog(t, BSHOT.knotAt, 0.47))})` }}>
          <Clip src={V.B} at={BSHOT.knotAt} from={BSHOT.knotFrom} style={{ filter: 'brightness(.9) saturate(.8)' }} />
        </AbsoluteFill>
        <Vignette k={0.55} />
        <EyeGlyph x={960} y={540} s={260} inf={1} col={COL.blue} w={2} op={0.55 * EZ.out(prog(t, BSHOT.knotAt + 0.1, 0.3))} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: `radial-gradient(ellipse 90% 80% at 55% 45%, #10284A 0%, ${COL.cyanDeep} 70%, #040A14 100%)` }}>
      <div style={camT(0, 0, s, rot, CEN.x, CEN.y)}>
        {/* 赤经赤纬网 */}
        <svg style={{ ...FULL, overflow: 'visible', pointerEvents: 'none' }}>
          {[30, 32, 34, 36, 38, 40, 42].map((dec) => {
            const pts = Array.from({ length: 30 }, (_, i) => proj(18.2 + i * 0.05, dec));
            return <path key={dec} d={'M' + pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L')} fill="none" stroke={COL.blueSoft} strokeWidth={0.7} opacity={0.22} />;
          })}
          {[18.4, 18.6, 18.8, 19.0, 19.2].map((ra) => {
            const a = proj(ra, 28), b = proj(ra, 45);
            return <line key={ra} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={COL.blueSoft} strokeWidth={0.7} opacity={0.22} />;
          })}
          {FIELD.map((f, i) => <circle key={i} cx={f.x} cy={f.y} r={0.6 + f.m * 2.2} fill="#DCE8FF" opacity={(0.25 + f.m * 0.6) * tw(i)} />)}
          {/* 连线 = 那根线 */}
          {EDGES.map(([a, b, at], i) => {
            const k = EZ.out(prog(t, at, 0.28));
            if (k <= 0) return null;
            const A = P[a], B = P[b];
            return <line key={i} x1={A.x} y1={A.y} x2={lerp(A.x, B.x, k)} y2={lerp(A.y, B.y, k)} stroke={COL.pearl} strokeWidth={2} strokeLinecap="round" opacity={0.95} />;
          })}
          {LYRA.map((st) => {
            const p = P[st.id];
            const r = st.id === 'vega' ? 10 : lerp(5.5, 3, (st.mag - 3) / 2);
            const lit = st.id === 'vega' ? vk : 1;
            return (
              <g key={st.id}>
                <circle cx={p.x} cy={p.y} r={r * 3.5} fill={st.id === 'vega' ? COL.blue : '#DCE8FF'} opacity={0.18 * lit} style={{ filter: 'blur(6px)' }} />
                <circle cx={p.x} cy={p.y} r={r} fill={COL.pearl} />
                {st.id === 'vega' && <circle cx={p.x} cy={p.y} r={lerp(14, 34, vk)} fill="none" stroke={COL.blue} strokeWidth={1.2} opacity={vk} />}
              </g>
            );
          })}
        </svg>
        {LYRA.filter((s2) => s2.id !== 'vega').map((st) => (
          <Mono key={st.id} x={P[st.id].x + 16} y={P[st.id].y + 8} col={COL.blueSoft} op={0.6} size={11} ls="0.2em">{st.name}</Mono>
        ))}
        <div style={{ position: 'absolute', left: P.vega.x + 44, top: P.vega.y - 22, width: 330, textAlign: 'left', color: COL.pearl, opacity: vk, whiteSpace: 'nowrap' }}>
          <div style={{ font: `400 46px/1 ${FONT.display}`, letterSpacing: '0.04em', color: COL.blue }}>VEGA</div>
          <div style={{ font: `300 22px ${FONT.serif}`, letterSpacing: '0.3em', marginTop: 6 }}>织女星</div>
          <div style={{ font: `500 11px ${FONT.mono}`, letterSpacing: '0.22em', marginTop: 8, opacity: 0.65 }}>α LYR · 0.03 MAG · 25 LY</div>
        </div>
      </div>
      {/* 巨字：细宋「天琴」 */}
      <div style={{ position: 'absolute', left: 120, top: 560, font: `200 260px/1 ${FONT.serif}`, color: COL.pearl, opacity: 0.85 * EZ.out(prog(t, T.S7 + 0.1, 0.6)), letterSpacing: '0.06em' }}>天琴</div>
      <div style={{ position: 'absolute', left: 130, top: 840, color: COL.pearl, opacity: EZ.out(prog(t, T.S7 + 0.4, 0.5)) }}>
        <div style={{ font: `300 22px ${FONT.serif}`, letterSpacing: '0.2em' }}>俄耳甫斯的琴，被缪斯放上了天。</div>
        <div style={{ font: `500 11px ${FONT.mono}`, letterSpacing: '0.3em', marginTop: 8, opacity: 0.6 }}>LYRA · THE MUSES SET ORPHEUS’ LYRE AMONG THE STARS</div>
      </div>
      <Mono x={150} y={140} col={COL.blueSoft} op={0.7} size={12}>STAR CHART · J2000 · RA 18h36m — 19h00m</Mono>
    </AbsoluteFill>
  );
};

/* ───────── 08 醒来：屏息 → 金光里睁眼（‿ 睁开、翻成 ∞）→ 剪影 + 名字 + 并列型号 → drop ───────── */
const INF_RING = (t: number, k: number, cx: number, cy: number, s: number) => {
  // ∞ 环：一条金线顺着双纽线跑，尾迹渐隐
  const N = 120;
  const head = (t - T.EYE) * 1.3;
  const seg: React.ReactNode[] = [];
  for (let i = 0; i < N; i++) {
    const a0 = head * Math.PI * 2 - (i / N) * Math.PI * 2 * k;
    const a1 = a0 - (Math.PI * 2 * k) / N;
    const pt = (a: number) => { const d = 1 + Math.sin(a) ** 2; return [cx + (s * Math.cos(a)) / d, cy + (s * 0.9 * Math.sin(a) * Math.cos(a)) / d]; };
    const [x0, y0] = pt(a0), [x1, y1] = pt(a1);
    seg.push(<line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke={COL.goldHi} strokeWidth={lerp(7, 1, i / N)} opacity={1 - i / N} strokeLinecap="round" />);
  }
  return seg;
};

export const SegAwake: React.FC<{ t: number }> = ({ t }) => {
  const sil = t >= BSHOT.silAt;
  const open = EZ.out(prog(t, T.EYE, 0.3));
  const inf = EZ.inOut(prog(t, T.EYE + 0.12, 0.35));
  const hold = 1 - prog(t, T.S8, T.EYE - T.S8); // 屏息：画面几乎停住
  const riser = prog(t, T.RISER - 0.6, 0.6);
  const slam = t >= T.RISER ? Math.exp(-(t - T.RISER) / 0.12) : 0;
  const sh = shake(t, T.RISER, 12, 0.3);
  if (!sil) {
    return (
      <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
        <AbsoluteFill style={{ transform: `scale(${lerp(1.0, 1.06, EZ.inOut(prog(t, T.S8, 0.7)))})` }}>
          <Clip src={V.A} at={T.S8} from={9.0} style={{ filter: `brightness(${lerp(0.7, 1.15, open)}) saturate(${lerp(0.4, 1.05, open)}) sepia(${0.2 * open})` }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 55%, rgba(255,231,168,${0.45 * open}) 0%, rgba(217,180,90,${0.25 * open}) 45%, rgba(0,0,0,${0.5 * hold}) 100%)`, mixBlendMode: 'screen' }} />
        {t >= T.EYE && <EyeGlyph x={960} y={600} s={300} open={open} inf={inf} col={COL.goldHi} w={lerp(1.4, 3, open)} op={0.85 * open} />}
        {t < T.EYE && <Mono x={960} y={820} col={COL.pearl} op={0.7 * EZ.out(prog(t, T.S8 + 0.05, 0.2))} size={13} ls="0.5em" style={{ transform: 'translateX(-50%)' }}>SHUTTER 1/8000 · 快门全开</Mono>}
      </AbsoluteFill>
    );
  }
  const k = EZ.out(prog(t, BSHOT.silAt, 0.5));
  const nameK = EZ.lazy(prog(t, BSHOT.silAt + 0.05, 0.6));
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#0A0805' }}>
      <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px) scale(${lerp(1.0, 1.07, prog(t, BSHOT.silAt, T.DROP - BSHOT.silAt)) + slam * 0.04})` }}>
        <Clip src={V.B} at={BSHOT.silAt} from={BSHOT.silFrom} style={{ filter: `brightness(${1 + riser * 0.35}) contrast(1.08)` }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(10,8,5,.72) 0%, rgba(10,8,5,.25) 42%, transparent 60%)' }} />
      <svg style={{ ...FULL, overflow: 'visible', mixBlendMode: 'screen', pointerEvents: 'none' }}>{INF_RING(t, 0.8, 1000, 560, lerp(420, 520, k))}</svg>
      {/* 名字：系列名描边 ‖ 版本号实心（与 R04 面板同一位置，切过去时接得上） */}
      <div style={{ position: 'absolute', left: 120, top: 250, transform: `translateX(${(1 - nameK) * -40}px) scale(${1 + slam * 0.05})`, transformOrigin: '0 50%', whiteSpace: 'nowrap' }}>
        <div style={{ font: `400 190px/0.9 ${FONT.display}`, color: 'transparent', WebkitTextStroke: `2px ${COL.goldHi}`, letterSpacing: `${lerp(0.25, 0.03, nameK)}em`, opacity: nameK }}>MUSE</div>
        <div style={{ font: `400 150px/0.95 ${FONT.display}`, color: COL.pearl, letterSpacing: `${lerp(0.2, 0.01, EZ.lazy(prog(t, BSHOT.silAt + 0.2, 0.6)))}em`, opacity: EZ.out(prog(t, BSHOT.silAt + 0.2, 0.4)), marginTop: 10, textShadow: '0 0 40px rgba(255,200,120,.35)' }}>WONDER FULL</div>
      </div>
      {/* 并列型号（小字） */}
      <div style={{ position: 'absolute', left: 128, top: 640, color: COL.pearl, whiteSpace: 'nowrap' }}>
        {MODELS.map((m, i) => (
          <div key={m.ver} style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginTop: i ? 10 : 0, opacity: EZ.out(prog(t, BSHOT.silAt + 0.35 + i * 0.08, 0.3)) * (i ? 0.7 : 1) }}>
            <span style={{ font: `500 14px ${FONT.mono}`, width: 20, color: i ? COL.pearl : COL.goldHi }}>{['α', 'β', 'γ'][i]}</span>
            <span style={{ font: `600 22px ${FONT.cond}`, letterSpacing: '0.06em', width: 220 }}>Muse {m.ver}</span>
            <span style={{ font: `500 18px ${FONT.mono}`, fontVariantNumeric: 'tabular-nums' }}>{m.score}</span>
            <span style={{ font: `500 12px ${FONT.mono}`, letterSpacing: '0.2em', opacity: 0.65 }}>#{m.place}/{OF}</span>
          </div>
        ))}
        <div style={{ marginTop: 22, font: `500 13px ${FONT.mono}`, letterSpacing: '0.34em', opacity: 0.8 * EZ.out(prog(t, BSHOT.silAt + 0.6, 0.3)) }}>
          META · 厂商榜 第 <span style={{ color: COL.goldHi, fontSize: 18 }}>{VENDOR.rank}</span> / {VENDOR.of} · {VENDOR.score}
        </div>
      </div>
      <Vignette k={0.45} />
    </AbsoluteFill>
  );
};


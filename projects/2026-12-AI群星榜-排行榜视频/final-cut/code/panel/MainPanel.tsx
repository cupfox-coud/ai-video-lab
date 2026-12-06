// v27「星轨」主面板的 Remotion 版。对照基准：07_视频工程/模板设计稿/v7预览/主面板定稿_v27.html
// 规矩：画面只由 t（秒）决定；没有 CSS 动画；随机全部用固定种子。
// 和 v27 的差别：v27 只展示每家第 1 个型号；这里 modelIdx 指定展示哪一个，同厂型号列表高亮跟着走。
// intro=false 用于同一家的第 2、3 个型号：排名、顶栏、型号列表不再入场，数据部分提前 SHIFT 秒开始。
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AbsoluteFill, Img, OffthreadVideo, continueRender, delayRender, staticFile } from 'remotion';
import { vendorByRank, type Model, type Vendor } from '../data';
import { FONT, fontsReady } from '../fonts';
import { EZ, alpha, countUp, cycle, kf, lerp, mixHex, prog, rng, started } from './anim';
import {
  A0, BEN_R, BRK, GOLD, GREEK, INK, INK2, INK3, LAND, MEDAL, PERSP, PX, PY, RAD, RR, SWEEP, T_AX,
  arc, fullName, hiTag, lbl, median, mediaOf, nameParts, pad2, pickHi, placeTag, pt, trailPal, type Item, type Media,
} from './model';

export const SHIFT = 1.2; // 非首个型号：数据动画提前这么多秒
const DONE = 999; // 「已经播完」的时间

/** exitAt：到这一秒开始让出画面（下一个型号接上），型号自己的数据在 EXIT 秒内淡出；排名、顶栏、型号列表不动 */
/** pulse：音乐律动（music.ts pulseAt），beat = 每拍底鼓的短脉冲，bar = 小节重拍。没有音乐时不传，画面和原来完全一样 */
type Pulse = { beat: number; bar: number; age: number; g: number };
type Props = { rank: number; modelIdx: number; t: number; intro: boolean; videoRate?: number; exitAt?: number; pulse?: Pulse };
const NOPULSE: Pulse = { beat: 0, bar: 0, age: 99, g: 0 };
export const EXIT = 0.4;

const STAR_D = 'M0-10C.8-2.6 2.6-.8 10 0 2.6.8.8 2.6 0 10-.8 2.6-2.6.8-10 0-2.6-.8-.8-2.6 0-10Z';
const Star: React.FC<{ size: number; color: string; glow?: number }> = ({ size, color, glow = 4 }) => (
  <svg viewBox="-10 -10 20 20" style={{ width: size, height: size, display: 'block', color, filter: `drop-shadow(0 0 ${glow}px ${color})` }}><path d={STAR_D} fill="currentColor" /></svg>
);
const SH = '0 2px 16px rgba(2,3,8,.95),0 0 4px rgba(2,3,8,.9)';
const micro: React.CSSProperties = { font: `400 11px/1 ${FONT.mono}`, letterSpacing: '.22em', color: INK3, textTransform: 'uppercase', whiteSpace: 'nowrap' };
const L: React.CSSProperties = { position: 'absolute' };
const FULL: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 };

// ---------- 常用的入场样式 ----------
const sIn = (t: number, d: number): React.CSSProperties => { const e = EZ.out(prog(t, d, 0.9)); return { opacity: e, transform: `translateY(${24 * (1 - e)}px)` }; };
const sFd = (t: number, d: number): React.CSSProperties => ({ opacity: EZ.ease(prog(t, d, 0.6)) });
const sSr = (t: number, d: number): React.CSSProperties => { const e = EZ.out(prog(t, d, 0.6)); return { opacity: e, transform: `translateX(${40 * (1 - e)}px)`, filter: e < 1 ? `blur(${6 * (1 - e)}px)` : undefined }; };
const sSlide = (t: number, d: number): React.CSSProperties => { const e = EZ.out(prog(t, d, 0.7)); return { opacity: e, transform: `translateX(${18 * (1 - e)}px)` }; };
/** slam：放大 2.1 倍、虚、过曝 → 砸回原位（v27 .slam） */
const sSlam = (t: number, d: number, base = ''): React.CSSProperties => {
  const p = prog(t, d, 0.75);
  if (p >= 1) return { transform: base || undefined };
  const sc = lerp(2.1, 1, EZ.slam(p));
  const [op, bl, br] = kf(p, [[0, [0, 10, 2.4]], [0.55, [1, 0, 1.6]], [1, [1, 0, 1]]], EZ.slam);
  return { opacity: op, transform: `${base} scale(${sc})`, filter: `blur(${bl}px) brightness(${br})` };
};
/** 金字：渐变填字 + 流光（v27 .gold，4.8s 一次） */
const goldText = (t: number, sd: number): React.CSSProperties => {
  const c = cycle(t, sd, 4.8);
  const x = c == null ? 100 : kf(c, [[0, [100]], [0.55, [100]], [0.85, [0]], [1, [0]]], EZ.easeInOut)[0];
  return {
    background: 'linear-gradient(100deg,#a8782a 0%,#f6c768 28%,#fff6d8 42%,#f6c768 56%,#c9913a 100%)', backgroundSize: '260% 100%', backgroundPosition: `${x}% 0`,
    WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', textShadow: 'none',
    filter: 'drop-shadow(0 0 16px rgba(246,199,104,.45)) drop-shadow(0 2px 10px rgba(0,0,0,.9))',
  };
};

// ================= 背景星轨（角色身后） =================
const SkyTrails: React.FC<{ P: Vendor; t: number; pulse: Pulse }> = ({ P, t, pulse }) => {
  const paths = useMemo(() => {
    const rr = rng(P.rank * 131 + 7), cols = trailPal(P.theme).sky;
    const out: React.ReactNode[] = [];
    for (let i = 0; i < 520; i++) {
      const r = 60 + Math.pow(rr(), 0.7) * 2000, a0 = rr() * 360, len = (10 + Math.pow(rr(), 1.4) * 70) * Math.min(1, 420 / r + 0.25), w = (rr() * 0.7 + 0.25).toFixed(2);
      const op = (rr() * 0.24 + 0.06).toFixed(2), c = cols[(rr() * cols.length) | 0];
      out.push(<path key={i} d={arc(r, a0, a0 + len)} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" opacity={op} pathLength={1} strokeDasharray="1 2" />);
    }
    return out;
  }, [P]);
  const e = EZ.sky(prog(t, 0.1, 1.8));
  return (
    <svg style={{ ...FULL, transformOrigin: `${PX}px ${PY}px`, transform: `rotate(${(t / 300) * 360}deg)`, filter: pulse.beat > 0.01 ? `brightness(${(1 + 1.6 * pulse.beat).toFixed(3)})` : undefined }} viewBox="0 0 1920 1080">
      <g style={{ strokeDashoffset: 1 - e }}>{paths}</g>
    </svg>
  );
};

const Meteors: React.FC<{ P: Vendor; t: number }> = ({ P, t }) => {
  const ms = useMemo(() => {
    const rr = rng(P.rank * 53 + 11);
    return Array.from({ length: 6 }, (_, k) => ({ x: 700 + rr() * 1100, y: 40 + rr() * 330, r: 148 + rr() * 20, T: 8 + rr() * 7, d: 1.5 + k * 1.7 + rr() }))
      .map((m) => ({ ...m, x: Math.round(m.x), y: Math.round(m.y), r: Math.round(m.r), T: +m.T.toFixed(1), d: +m.d.toFixed(1) }));
  }, [P]);
  return (
    <>
      {ms.map((m, k) => {
        const c = cycle(t, m.d, m.T);
        if (c == null) return null;
        const [op, tx, sx] = kf(c, [[0, [0, 0, 0.2]], [0.04, [1, 140, 1]], [0.12, [0, 620, 0.6]], [1, [0, 620, 0.6]]], EZ.met);
        if (op <= 0.001) return null;
        return <div key={k} style={{ ...L, left: m.x, top: m.y, height: 2, width: 260, borderRadius: 2, background: 'linear-gradient(90deg,transparent,rgba(220,225,255,.15) 40%,#fff)', opacity: op, transformOrigin: '100% 50%', transform: `rotate(${m.r}deg) translateX(${tx}px) scaleX(${sx})` }} />;
      })}
    </>
  );
};

// ================= 六维星图 =================
function radarGeom(M: Model) {
  const radar = M.radar as unknown as Item[];
  const HI = pickHi(radar), B = radar.map((r) => BRK(r) > 0), F = radar.map((r) => BRK(r) || (r.norm as number));
  return { radar, HI, B, F };
}
const ax = (i: number, r: number): [number, number] => { const a = i * 60 * RAD; return [PX + r * Math.sin(a), PY - r * Math.cos(a)]; };
const pts = (f: (i: number) => number) => [0, 1, 2, 3, 4, 5].map((i) => ax(i, f(i)).map((v) => v.toFixed(1)).join(',')).join(' ');

const RadarSvg: React.FC<{ P: Vendor; M: Model; t: number; uid: string; pulse: Pulse }> = ({ P, M, t, uid, pulse }) => {
  const { radar, HI, B, F } = useMemo(() => radarGeom(M), [M]);
  const g = P.theme.glow, id = (s: string) => `${s}_${uid}`;
  // 多边形逐轴弹出（v27 growRadar）：普通轴 750ms 带回弹；冲破的轴先到外圈、停一拍，再冲出去
  const out = (p: number) => 1 - Math.pow(1 - p, 3);
  const back = (p: number) => { const c = 1.9, q = p - 1; return 1 + (c + 1) * q * q * q + c * q * q; };
  const R = F.map((v, i) => {
    const ms = (t - T_AX(i)) * 1000;
    if (B[i]) return ms <= 0 ? 0 : ms < 450 ? RR * out(ms / 450) : ms < 640 ? RR : RR + (v - 1) * RR * back(Math.min(1, (ms - 640) / 510));
    const p = Math.min(1, Math.max(0, ms / 750));
    return v * RR * (p ? back(p) : 0);
  });
  const P6 = R.map((r, i) => ax(i, r));
  const poly = P6.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
  const sc = (s: number, cx: number, cy: number) => `translate(${cx} ${cy}) scale(${s}) translate(${-cx} ${-cy})`;
  return (
    <svg style={FULL} viewBox="0 0 1920 1080">
      <defs>
        <radialGradient id={id('pf')}><stop offset="0" stopColor={g} stopOpacity=".12" /><stop offset="1" stopColor={g} stopOpacity=".55" /></radialGradient>
        <radialGradient id={id('pd')}><stop offset="0" stopColor="#03040a" stopOpacity=".78" /><stop offset=".8" stopColor="#03040a" stopOpacity=".58" /><stop offset="1" stopColor="#03040a" stopOpacity="0" /></radialGradient>
        <filter id={id('bloom')} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <mask id={id('outM')} maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080"><rect width="1920" height="1080" fill="#fff" /><polygon points={pts(() => RR)} fill="#000" /></mask>
        <linearGradient id={id('gG')} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff4cf" /><stop offset=".5" stopColor={GOLD} /><stop offset="1" stopColor="#c9913a" /></linearGradient>
      </defs>
      <circle cx={PX} cy={PY} r={RR + 132} fill={`url(#${id('pd')})`} />
      {pulse.g > 0 && pulse.age < 1.1 && t > 3 && (() => {
        const q = pulse.age / 1.1, s = 1 + 0.9 * EZ.out(q), op = pulse.g * (1 - q) * (1 - q);
        return <polygon points={pts(() => RR)} fill="none" stroke={g} strokeWidth={2.2 * (1 - q) + 0.6} strokeOpacity={op.toFixed(3)} transform={sc(s, PX, PY)} filter={`url(#${id('bloom')})`} />;
      })()}
      {/* 20/40/60/80/100 五层环带，由内向外涟漪展开 */}
      <g>
        {[1, 0.8, 0.6, 0.4, 0.2].map((k, j) => {
          const e = EZ.out(prog(t, 1.5 + k * 0.3, 0.9));
          // 律动：每拍所有环带描边加亮；小节重拍时由外向内依次外扩（外圈 4%）
          const pb = pulse.bar * k, pq = pulse.beat;
          return <polygon key={k} points={pts(() => RR * k)} fill={j % 2 ? '#03040a' : g} fillOpacity={j % 2 ? 0.5 : 0.06 + k * 0.07 + 0.08 * pq} stroke={g} strokeOpacity={Math.min(1, 0.14 + k * 0.4 + 0.5 * pq).toFixed(2)} strokeWidth={(k === 1 ? 1.8 : 1) + 1.6 * pb}
            filter={k === 1 ? `url(#${id('bloom')})` : undefined} opacity={e} transform={sc(lerp(0.2, 1, e) * (1 + 0.04 * pb), PX, PY)} />;
        })}
      </g>
      {[0.2, 0.4, 0.6, 0.8, 1].map((k) => { const x = PX - RR * k * 0.5, y = PY - RR * k * 0.866;
        return <text key={k} x={(x - 4).toFixed(1)} y={(y + 3).toFixed(1)} textAnchor="end" style={{ font: `400 10px ${FONT.mono}`, fill: 'rgba(244,242,236,.45)', ...sFd(t, 2.1) }}>{k * 100}</text>; })}
      {radar.map((_, i) => { const h = HI.has(i), e = B[i] ? F[i] * RR + 22 : h ? RR + 12 : RR, [x, y] = ax(i, e), Lx = Math.round(e);
        const k = EZ.ease(prog(t, 1.6 + i * 0.05, 0.6));
        return <line key={i} x1={PX} y1={PY} x2={x.toFixed(1)} y2={y.toFixed(1)} stroke={h ? GOLD : 'rgba(244,242,236,.2)'} strokeWidth={h ? 1.6 : 1} strokeDasharray={Lx} strokeDashoffset={Lx * (1 - k)}
          style={h ? { filter: `drop-shadow(0 0 4px ${GOLD})` } : undefined} />; })}
      <circle cx={PX} cy={PY} r={RR + 16} fill="none" stroke="rgba(244,242,236,.3)" strokeDasharray="1 5" />
      <polygon points={pts((i) => median((P.fieldNorm as unknown as number[][])[i]) * RR)} fill="none" stroke="rgba(244,242,236,.65)" strokeWidth="1.3" strokeDasharray="4 4" style={sFd(t, 2.4)} />
      <g>
        <polygon points={poly} fill={`url(#${id('pf')})`} stroke={g} strokeWidth="3" strokeLinejoin="round" filter={`url(#${id('bloom')})`} />
        <polygon points={poly} mask={`url(#${id('outM')})`} fill={`url(#${id('gG')})`} fillOpacity=".55" stroke={GOLD} strokeWidth="3.5" strokeLinejoin="round" filter={`url(#${id('bloom')})`} />
        <polygon points={poly} fill="none" stroke="#fff" strokeWidth="1.1" opacity=".85" />
        {/* 冲破外圈处：闪光环 + 碎片 */}
        {radar.map((_, i) => {
          if (!B[i]) return null;
          const [cx, cy] = ax(i, RR), a = i * 60 * RAD, rr = rng(i * 31 + P.rank), d = LAND(i, true);
          const rp = prog(t, d, 1), re = EZ.ring(rp);
          return (
            <g key={'b' + i}>
              {started(t, d) && rp < 1 && <circle cx={cx} cy={cy} r={18} fill="none" stroke="#fff6d8" strokeWidth="3" opacity={0.95 * (1 - re)} transform={sc(lerp(0.25, 5, re), cx, cy)} />}
              {Array.from({ length: 9 }, (_, k) => {
                const da = a + (rr() - 0.5) * 2.2, dist = 50 + rr() * 90, len = 6 + rr() * 12, ox = Math.sin(da), oy = -Math.cos(da), w = 1.5 + rr() * 1.5, rt = (rr() - 0.5) * 240;
                const sp = prog(t, d, 0.95), se = EZ.ring(sp);
                if (!started(t, d) || sp >= 1) return null;
                const mx = cx + (ox * len) / 2, my = cy + (oy * len) / 2;
                return <line key={k} x1={cx} y1={cy} x2={cx + ox * len} y2={cy + oy * len} stroke={k % 3 ? GOLD : '#fff'} strokeWidth={w.toFixed(1)} strokeLinecap="round" opacity={1 - se}
                  transform={`translate(${ox * dist * se} ${oy * dist * se}) rotate(${rt * se} ${mx} ${my})`} style={{ filter: `drop-shadow(0 0 4px ${GOLD})` }} />;
              })}
            </g>
          );
        })}
        {radar.map((_, i) => {
          const [x, y] = P6[i], [fx, fy] = ax(i, F[i] * RR), h = HI.has(i), c = h ? GOLD : '#fff', z = B[i] ? 21 : h ? 17 : 8, d = LAND(i, B[i]) + 0.12;
          const rp = prog(t, d, 1), re = EZ.ring(rp), pc = cycle(t, LAND(i, B[i]) + 1.2, 2.4);
          return (
            <g key={'v' + i}>
              <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${z / 10})`} style={{ color: c, filter: `drop-shadow(0 0 ${h ? 9 : 5}px ${c})` }}><path d={STAR_D} fill="currentColor" /></g>
              {h && started(t, d) && rp < 1 && <circle cx={fx} cy={fy} r={14} fill="none" stroke={GOLD} strokeWidth="3" opacity={0.95 * (1 - re)} transform={sc(lerp(0.25, 4.2, re), fx, fy)} />}
              {h && pc != null && (() => { const [op, s] = kf(pc, [[0, [0.8, 0.6]], [0.7, [0, 2.6]], [1, [0, 2.6]]], EZ.ring);
                return <circle cx={fx} cy={fy} r={12} fill="none" stroke={GOLD} strokeWidth="1.5" opacity={op} transform={sc(s, fx, fy)} />; })()}
            </g>
          );
        })}
      </g>
    </svg>
  );
};

/** 六维数值标签（HTML 层），返回元素和它们的占位框（给星轨标签避让） */
function radarLabels(M: Model, t: number) {
  const { radar, HI, B, F } = radarGeom(M);
  return radar.map((r, i) => {
    const a = i * 60 * RAD, sa = Math.sin(a), ca = Math.cos(a), h = HI.has(i);
    let [x, y] = ax(i, Math.max(RR, F[i] * RR) + (h ? 30 : 26));
    let tx = sa > 0.3 ? 0 : sa < -0.3 ? -100 : -50, ty = ca > 0.5 ? -100 : ca < -0.5 ? 0 : -50, al: 'left' | 'right' | 'center' = sa > 0.3 ? 'left' : sa < -0.3 ? 'right' : 'center';
    if (B[i] && Math.abs(sa) < 0.3) { [x, y] = ax(i, F[i] * RR); x -= 30; tx = -100; ty = ca > 0 ? -82 : -12; al = 'right'; }
    const tr = `translate(${tx}%,${ty}%)`, land = LAND(i, B[i]), cu = h ? land - 0.1 : 2.0 + i * 0.06;
    const anim = h ? sSlam(t, land, tr) : { ...sFd(t, 2 + i * 0.06), transform: tr };
    return {
      box: { x: Math.round(x), y: Math.round(y), tx, ty },
      el: (
        <div key={i} className="obsL" data-tx={tx} data-ty={ty} style={{ ...L, left: Math.round(x), top: Math.round(y), whiteSpace: 'nowrap', lineHeight: 1, textAlign: al, textShadow: SH, ...anim }}>
          <div style={{ font: `400 ${h ? 68 : 38}px/1 ${FONT.display}`, letterSpacing: h ? '.005em' : '.01em', color: INK2, fontVariantNumeric: 'tabular-nums', ...(h ? { transform: 'skewX(-8deg)', transformOrigin: '0 100%', display: 'inline-block', padding: '0 .08em', ...goldText(t, land + 1.6) } : {}) }}>
            {countUp(r.display, t, cu)}
          </div>
          <div style={{ font: `700 ${h ? 17 : 16}px ${FONT.sans}`, color: INK, marginTop: 5, letterSpacing: '.04em' }}>
            {lbl(r)}
            <span style={{ font: `700 13px ${FONT.cond}`, letterSpacing: '.12em', color: h ? '#0b0c12' : INK2, marginLeft: h ? 8 : 6, ...(h ? { background: GOLD, padding: '2px 5px 1px', boxShadow: '0 0 14px rgba(246,199,104,.55)' } : {}) }}>
              {h ? hiTag(r) : placeTag(r.place, r.of)}
            </span>
          </div>
        </div>
      ),
    };
  });
}

// ================= 十项基准星轨 =================
type Bar = Item & { h: number; badge: number | null; unit: string };
function trailGeom(M: Model) {
  const bars = M.bars as unknown as Bar[];
  const HIB = pickHi(bars), tiers: string[] = bars.map((_, i) => (HIB.has(i) ? 'm' : ''));
  bars.map((b, i) => [b.h, i]).filter(([, i]) => !tiers[i]).sort((a, b) => b[0] - a[0]).slice(0, 2).forEach(([, i]) => (tiers[i] = 's'));
  const order = bars.map((_, i) => i).sort((p, q) => bars[q].h - bars[p].h);
  return bars.map((b, i) => {
    const ring = order.indexOf(i), R = BEN_R(ring), med = HIB.has(i), strong = tiers[i] === 's';
    const c = med ? GOLD : strong ? '#F4F2EC' : 'rgba(214,222,236,.8)';
    const v = Math.max(0.02, b.h), a1 = A0 + v * SWEEP, Ln = R * (a1 - A0) * RAD, [hx, hy] = pt(R, a1), [sx, sy] = pt(R, A0);
    const s = b.badge === 1 ? 15 : med ? 13 : strong ? 10 : 7, d = +(2.1 + ring * 0.07).toFixed(2);
    return { b, i, ring, R, med, strong, c, a1, Ln, hx, hy, sx, sy, s, d };
  });
}

const TrailsSvg: React.FC<{ P: Vendor; M: Model; t: number; uid: string; leaders: string[] }> = ({ P, M, t, uid, leaders }) => {
  const TP = trailPal(P.theme), id = (s: string) => `${s}_${uid}`;
  const G = useMemo(() => trailGeom(M), [M]);
  const Rout = BEN_R(9) + 16, Rm = (BEN_R(0) + BEN_R(9)) / 2;
  const band = useMemo(() => {
    const rr = rng(P.rank * 97 + 3), cols = TP.sky, out: React.ReactNode[] = [];
    for (let k = 0; k < 170; k++) {
      const r = BEN_R(0) - 30 + rr() * (BEN_R(9) - BEN_R(0) + 70), a0 = A0 - 10 + rr() * (SWEEP + 10), len = 8 + Math.pow(rr(), 1.5) * 70;
      out.push(<path key={k} d={arc(r, a0, a0 + len)} fill="none" stroke={cols[(rr() * 5) | 0]} strokeWidth={(rr() * 0.6 + 0.25).toFixed(2)} strokeLinecap="round" opacity={(rr() * 0.22 + 0.06).toFixed(2)} pathLength={1} strokeDasharray="1 2" />);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [P]);
  const dots = useMemo(() => G.map((q) => {
    const rr = rng(q.i * 71 + P.rank * 13 + 5), n = Math.round(q.Ln / 9), out: React.ReactNode[] = [];
    for (let k = 0; k < n; k++) {
      const tt = Math.pow(rr(), 0.55), a = A0 + tt * (q.a1 - A0), rj = q.R + (rr() - 0.5) * 7, [x, y] = pt(rj, a);
      out.push(<circle key={k} cx={x.toFixed(1)} cy={y.toFixed(1)} r={(rr() * 0.9 + 0.35 + tt * 0.5).toFixed(2)} fill={rr() < 0.3 ? TP.dotA : TP.dotB} opacity={(0.15 + tt * 0.75 * rr() + 0.1).toFixed(2)} />);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [G, P]);
  return (
    <svg style={FULL} viewBox="0 0 1920 1080">
      <defs>
        <filter id={id('bd')} filterUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080"><feGaussianBlur stdDeviation="30" /></filter>
        <filter id={id('og')} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6" /></filter>
        <filter id={id('sg')} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5" /></filter>
        {G.map((q) => (
          <linearGradient key={q.i} id={id('bg' + q.i)} gradientUnits="userSpaceOnUse" x1={q.sx.toFixed(1)} y1={q.sy.toFixed(1)} x2={q.hx.toFixed(1)} y2={q.hy.toFixed(1)}>
            <stop offset="0" stopColor={TP.g0} stopOpacity="0" /><stop offset=".3" stopColor={TP.g1} stopOpacity=".5" /><stop offset=".7" stopColor={TP.g2} stopOpacity=".95" /><stop offset="1" stopColor={TP.g3} stopOpacity="1" />
          </linearGradient>
        ))}
      </defs>
      {/* 外侧名次刻度：正下方 = 最后一名，左 = 中位，正上方 = 第一 */}
      <path d={arc(Rout, A0, A0 + SWEEP)} fill="none" stroke="rgba(244,242,236,.35)" />
      {[0, 0.25, 0.5, 0.75, 1].map((k) => { const a = A0 + k * SWEEP, [x0, y0] = pt(Rout, a), [x1, y1] = pt(Rout + (k % 0.5 ? 6 : 12), a);
        return <line key={k} x1={x0.toFixed(1)} y1={y0.toFixed(1)} x2={x1.toFixed(1)} y2={y1.toFixed(1)} stroke="rgba(244,242,236,.7)" strokeWidth="1.5" />; })}
      <path d={arc(Rm, A0 - 8, A0 + SWEEP + 8)} fill="none" stroke="rgba(3,4,12,.6)" strokeWidth={BEN_R(9) - BEN_R(0) + 90} filter={`url(#${id('bd')})`} />
      <g style={{ strokeDashoffset: 1 - EZ.sky(prog(t, 1.9, 1.8)) }}>{band}</g>
      {G.map((q) => {
        const k = 1 - EZ.draw(prog(t, q.d, 1.3)), w = q.med ? 9 : 7;
        const hp = prog(t, q.d, 1.3), rot = (A0 - q.a1) * (1 - EZ.draw(hp)), hop = EZ.draw(Math.min(1, hp / 0.15));
        const rp = prog(t, q.d + 1.1, 1), re = EZ.ring(rp);
        return (
          <g key={q.i}>
            <path d={arc(q.R, A0, A0 + SWEEP)} fill="none" stroke="rgba(244,242,236,.12)" strokeDasharray="1 5" />
            <g style={{ strokeDashoffset: k }}>
              <path d={arc(q.R, A0, q.a1)} fill="none" stroke="rgba(3,4,12,.7)" strokeWidth={w} strokeLinecap="round" filter={`url(#${id('sg')})`} pathLength={1} strokeDasharray="1 2" />
              <path d={arc(q.R, A0, q.a1)} fill="none" stroke={`url(#${id('bg' + q.i)})`} strokeWidth={w} strokeLinecap="round" filter={`url(#${id('og')})`} opacity=".9" pathLength={1} strokeDasharray="1 2" />
              <path d={arc(q.R, A0, q.a1)} fill="none" stroke={`url(#${id('bg' + q.i)})`} strokeWidth={q.med ? 2.6 : 2} strokeLinecap="round" pathLength={1} strokeDasharray="1 2" />
            </g>
            <g style={sFd(t, q.d + 0.9)}>{dots[q.i]}</g>
            {hp > 0 && (
              <g transform={`rotate(${rot.toFixed(2)} ${PX} ${PY})`} opacity={hop}>
                <svg x={(q.hx - q.s).toFixed(1)} y={(q.hy - q.s).toFixed(1)} width={q.s * 2} height={q.s * 2} viewBox="-10 -10 20 20" overflow="visible" style={{ color: q.c, filter: `drop-shadow(0 0 6px ${q.c})` }}><path d={STAR_D} fill="currentColor" /></svg>
              </g>
            )}
            {q.med && started(t, q.d + 1.1) && rp < 1 && <circle cx={q.hx} cy={q.hy} r={10} fill="none" stroke={GOLD} strokeWidth="2.5" opacity={0.95 * (1 - re)} transform={`translate(${q.hx} ${q.hy}) scale(${lerp(0.25, 3.6, re)}) translate(${-q.hx} ${-q.hy})`} />}
          </g>
        );
      })}
      <line x1={PX} y1={PY + BEN_R(0) - 8} x2={PX} y2={PY + Rout + 6} stroke="rgba(244,242,236,.5)" />
      <g>{leaders.map((d, k) => <path key={k} d={d} stroke={alpha(P.theme.glow, 0.5)} strokeWidth="1" style={sFd(t, 3)} />)}</g>
    </svg>
  );
};

/** 星轨流光：每条星轨上一段光 6 秒跑一圈（v27 .run） */
const TrailRun: React.FC<{ P: Vendor; M: Model; t: number; uid: string }> = ({ P, M, t, uid }) => {
  const G = useMemo(() => trailGeom(M), [M]), TP = trailPal(P.theme);
  return (
    <svg style={{ ...FULL, ...sFd(t, 3.8) }} viewBox="0 0 1920 1080">
      <defs><filter id={`rg_${uid}`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
      {G.map((q) => {
        const len = q.Ln + 106, c = cycle(t, -((q.ring * 1.37) % 6), 6) ?? 0;
        return <path key={q.i} d={arc(q.R, A0, q.a1)} fill="none" stroke={TP.run} strokeWidth={q.med ? 2.6 : 1.8} strokeLinecap="round" filter={`url(#rg_${uid})`} strokeDasharray={`46 ${(q.Ln + 60).toFixed(0)}`} strokeDashoffset={len * (1 - c)} opacity={0.9} />;
      })}
    </svg>
  );
};

// ================= 名次高光榜（右上） =================
const Honors: React.FC<{ M: Model; t: number }> = ({ M, t }) => {
  const cr = M.crowns as { top1: number; top2: number; top3: number; top1Labels: string[] };
  const bars = M.bars as unknown as Bar[];
  const hh: React.CSSProperties = { font: `400 11px/1 ${FONT.mono}`, letterSpacing: '.22em', color: GOLD, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, whiteSpace: 'nowrap' };
  const hhLine = <span style={{ flex: 1, height: 1, background: 'linear-gradient(90deg,rgba(246,199,104,.6),transparent)' }} />;
  const bigX: React.CSSProperties = { font: `400 92px/.86 ${FONT.display}`, display: 'inline-block', padding: '0 .1em', ...goldText(t, 3.6), ...sSlam(t, 2.45, 'skewX(-8deg)') };
  const rowS: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'auto auto minmax(0,1fr)', alignItems: 'baseline', gap: 8, height: 30, borderTop: '1px solid rgba(246,199,104,.2)', whiteSpace: 'nowrap' };
  const lst: React.CSSProperties = { font: `500 13.5px/1.65 ${FONT.sans}`, color: INK, margin: '6px 0 10px' };
  const em = <em style={{ fontStyle: 'normal', color: GOLD, margin: '0 1px' }}>·</em>;
  if (cr.top1 > 0) {
    const ext1 = (M.ext as { name: string; place: number | null }[]).filter((e) => e.place === 1).map((e) => e.name.split(' ')[0]);
    const rows = ([['全场第二', bars.filter((b) => b.badge === 2).map((b) => lbl(b))], ['全场第三', bars.filter((b) => b.badge === 3).map((b) => lbl(b))], ['外部榜第一', ext1]] as [string, string[]][]).filter(([, l]) => l.length);
    return (
      <>
        <div style={hh}>HONORS · 名次高光{hhLine}</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, whiteSpace: 'nowrap' }}>
          <span style={{ font: `900 22px ${FONT.sans}`, letterSpacing: '.06em' }}>全场第一</span>
          <span style={bigX}><small style={{ fontSize: '.5em', marginRight: 2 }}>×</small>{countUp(String(cr.top1), t, 2.45)}</span>
        </div>
        <div style={{ ...lst, ...sSr(t, 2.7) }}>{cr.top1Labels.map((x, k) => <React.Fragment key={k}>{k ? <> {em} </> : null}<span style={{ whiteSpace: 'nowrap' }}>{lbl(x)}</span></React.Fragment>)}</div>
        {rows.map(([k, l], i) => (
          <div key={k} style={{ ...rowS, ...sSr(t, 2.9 + i * 0.12) }}>
            <span style={{ font: `700 15px ${FONT.sans}`, color: INK }}>{k}</span><span style={{ font: `700 22px ${FONT.cond}`, color: GOLD }}>×{l.length}</span>
            <span style={{ font: `500 13.5px ${FONT.sans}`, color: INK2, overflow: 'hidden', textOverflow: 'ellipsis', textAlign: 'right' }}>{l.join(' · ')}</span>
          </div>
        ))}
      </>
    );
  }
  const pool = [...(M.radar as unknown as Item[]), ...bars].filter((x) => x.place && x.place / x.of <= 0.5).sort((p, q) => (p.place as number) / p.of - (q.place as number) / q.of);
  const seen = new Set<string>(), top = pool.filter((x) => !seen.has(lbl(x)) && seen.add(lbl(x))).slice(0, 3);
  if (!top.length) return null;
  const [b0, ...rest] = top, pc = (x: Item) => Math.ceil(((x.place as number) / x.of) * 100);
  return (
    <>
      <div style={hh}>名次最好的几项{hhLine}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, whiteSpace: 'nowrap' }}>
        <span style={bigX}><small style={{ fontSize: '.5em', marginRight: 2 }}>前</small>{countUp(String(pc(b0)), t, 2.45)}<small style={{ fontSize: '.5em', marginRight: 2 }}>%</small></span>
      </div>
      <div style={{ ...lst, ...sSr(t, 2.7) }}>{lbl(b0)}<em style={{ fontStyle: 'normal', color: GOLD, margin: '0 1px' }}>#{b0.place}</em>/ {b0.of}</div>
      {rest.map((x, i) => (
        <div key={i} style={{ ...rowS, ...sSr(t, 2.9 + i * 0.12) }}>
          <span style={{ font: `700 15px ${FONT.sans}`, color: INK }}>{lbl(x)}</span>
          <span style={{ font: `700 22px ${FONT.cond}`, color: GOLD }}>#{x.place}<small style={{ fontSize: 14, color: INK3 }}>/{x.of}</small></span>
          <span style={{ font: `500 13.5px ${FONT.sans}`, color: INK2, textAlign: 'right' }}>前 {pc(x)}%</span>
        </div>
      ))}
    </>
  );
};

const CrownLine: React.FC<{ M: Model; glow: string }> = ({ M, glow }) => {
  const cr = M.crowns as { top1: number; top2: number; top3: number };
  const box: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 5, marginTop: 10, whiteSpace: 'nowrap' };
  const tt: React.CSSProperties = { font: `700 20px ${FONT.cond}`, color: INK, marginLeft: 10 };
  if (cr.top1 > 0) {
    const cols = [...Array(cr.top1).fill(MEDAL[1]), ...Array(cr.top2).fill(MEDAL[2]), ...Array(cr.top3).fill(MEDAL[3])];
    return <div style={box}>{cols.map((c, k) => <Star key={k} size={15} color={c} />)}<span style={tt}><b style={{ color: GOLD, fontSize: 28, marginRight: 3 }}>{cr.top1}</b>个基准拿了第一</span></div>;
  }
  const b = [...(M.radar as unknown as Item[]), ...(M.bars as unknown as Item[])].filter((x) => x.place).sort((x, y) => (x.place as number) / x.of - (y.place as number) / y.of)[0];
  return <div style={box}><Star size={15} color={glow} glow={0} /><span style={tt}>长项是{lbl(b)}，排第 <b style={{ color: glow, fontSize: 28, marginRight: 3 }}>{b.place}</b></span></div>;
};

// ================= 排名巨型数字：字里填角色（待机视频同一帧 / 静态抠图） =================
const RANK_FONT = 340;
const RankFill: React.FC<{ md: Media; w: number; h: number; base: number; text: string; uid: string; t: number; videoRate: number }> = ({ md, w, h, base, text, uid, t, videoRate }) => {
  const [cx, cy, cw, ch] = md.crop;
  const sw = cw * 1920, sh = ch * 1080, k = Math.max(w / sw, h / sh);
  const vw = 1920 * k, vh = 1080 * k, left = (w - sw * k) / 2 - cx * vw, top = h - sh * k - cy * vh; // cover，底边居中（同 v27）
  const id = `rk_${uid}`;
  const drift = EZ.easeInOut(1 - Math.abs(((t / 40) % 2) - 1));
  return (
    <div style={{ ...L, left: 0, top: -0.22 * RANK_FONT, width: w, height: h, clipPath: `url(#${id})` }}>
      <svg width={0} height={0} style={{ position: 'absolute' }}><defs><clipPath id={id}><text x={0} y={base} style={{ font: `400 ${RANK_FONT}px ${FONT.display}`, fontVariantNumeric: 'tabular-nums' }}>{text}</text></clipPath></defs></svg>
      {md.idle ? (
        <OffthreadVideo src={staticFile(md.idle + '_idle.mp4')} muted playbackRate={videoRate} style={{ ...L, left, top, width: vw, height: vh }} />
      ) : (
        <>
          <Img src={staticFile('design/v7预览/img/deepspace.png')} style={{ ...L, left: -drift * w * 0.6, top: -h * 0.3, height: h * 1.6, width: 'auto' }} />
          <Img src={staticFile(md.cut)} style={{ ...L, left, top, width: vw, height: vh, filter: 'drop-shadow(0 0 7px #b9a8ff) brightness(.92) contrast(1.06) saturate(.92)' }} />
        </>
      )}
      <div style={{ ...FULL, width: w, height: h, background: 'linear-gradient(162deg,rgba(255,255,255,.22) 0%,rgba(255,255,255,0) 34%)' }} />
      <div style={{ ...FULL, width: w, height: h, background: 'linear-gradient(180deg,rgba(6,7,16,0) 55%,rgba(6,7,16,.5) 100%)' }} />
    </div>
  );
};

// ================= 排版测量（量字宽：星轨标签避让、版本号缩放、排名字基线） =================
type Layout = { heads: Record<number, [number, number]>; leaders: string[]; verScale: number; rankW: number; rankH: number; rankBase: number };
const DYS = [0, ...Array.from({ length: 22 }, (_, i) => [-(i + 1) * 4, (i + 1) * 4]).flat()];

function measure(root: HTMLElement, G: ReturnType<typeof trailGeom>): Layout {
  const obs: number[][] = [[1220, 1026, 680, 34]];
  root.querySelectorAll<HTMLElement>('.obsL').forEach((el) => {
    const w = el.offsetWidth, h = el.offsetHeight, tx = Number(el.dataset.tx || 0), ty = Number(el.dataset.ty || 0);
    obs.push([el.offsetLeft + (w * tx) / 100, el.offsetTop + (h * ty) / 100, w, h]);
  });
  const boxes = obs.map((q) => q.slice());
  const hit = (bx: number, by: number, w: number, h: number) => boxes.some((q) => bx < q[0] + q[2] + 4 && bx + w + 4 > q[0] && by < q[1] + q[3] + 2 && by + h + 2 > q[1]);
  const byRing = [...G].sort((p, q) => p.ring - q.ring);
  const onStar = (bx: number, by: number, w: number, h: number, me: number) => byRing.some((g, j) => j !== me && g.hx > bx - g.s && g.hx < bx + w + g.s && g.hy > by - g.s && g.hy < by + h + g.s);
  const heads: Record<number, [number, number]> = {}, leaders: string[] = [];
  byRing.forEach((g, me) => {
    const el = root.querySelector<HTMLElement>(`.hv[data-i="${g.i}"]`);
    if (!el) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    let pick: [number, number] | null = null;
    for (const dx of [0, 14, 28, 42, 60, 80, 110, 140]) {
      for (const dy of DYS) {
        const bx = g.hx - g.s - 4 - w - dx, by = Math.min(1022 - h, Math.max(44, g.hy - h / 2 + dy));
        if (bx < 560) continue;
        if (!hit(bx, by, w, h) && !onStar(bx, by, w, h, me)) { pick = [bx, by]; break; }
      }
      if (pick) break;
    }
    const [bx, by] = pick || [g.hx - g.s - 4 - w, g.hy - h / 2];
    boxes.push([bx, by, w, h]);
    heads[g.i] = [Math.round(bx), Math.round(by)];
    const qx = bx + w, qy = Math.max(by + 2, Math.min(g.hy, by + h - 2));
    if (Math.hypot(qx - g.hx, qy - g.hy) > g.s + 8) leaders.push(`M${(g.hx - g.s * 0.6).toFixed(1)} ${g.hy.toFixed(1)}L${qx.toFixed(1)} ${qy.toFixed(1)}`);
  });
  const ver = root.querySelector<HTMLElement>('.verText');
  const vw = ver ? ver.scrollWidth : 0;
  const rk = root.querySelector<HTMLElement>('.rankGlow');
  const c = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
  c.font = `400 ${RANK_FONT}px ${FONT.display}`;
  const m = c.measureText(rk?.textContent || '00');
  const lh = 0.82 * RANK_FONT, pad = 0.22 * RANK_FONT;
  const base = pad + (lh - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
  return { heads, leaders, verScale: vw > 520 ? 520 / vw : 1, rankW: rk ? rk.offsetWidth : 600, rankH: lh + 2 * pad, rankBase: base };
}

// ================= 主面板 =================
export const MainPanel: React.FC<Props> = ({ rank, modelIdx, t: tRaw, intro, videoRate = 1, exitAt, pulse = NOPULSE }) => {
  const P = vendorByRank(rank), M = P.models[modelIdx], md = mediaOf(rank, modelIdx);
  const uid = `${rank}_${modelIdx}`;
  const t = intro ? tRaw : tRaw + SHIFT; // 数据部分的时间
  const ti = intro ? tRaw : DONE; // 只在一家开头播一次的部分（镜头、排名、顶栏、型号列表）
  const rk = MEDAL[P.rank] || P.theme.glow, glow = P.theme.glow, rl = pad2(P.rank);
  const { fam, ver } = nameParts(M);
  const G = useMemo(() => trailGeom(M), [M]);
  const rootRef = useRef<HTMLDivElement>(null);
  const [lay, setLay] = useState<Layout | null>(null);
  const [handle] = useState(() => delayRender(`panel layout ${uid}`));
  useLayoutEffect(() => {
    let alive = true;
    fontsReady().then(() => document.fonts.ready).then(() => {
      if (!alive || !rootRef.current) return;
      setLay(measure(rootRef.current, G));
    });
    return () => { alive = false; };
  }, [G]);
  useLayoutEffect(() => { if (lay) continueRender(handle); }, [lay, handle]);

  // ---- 镜头：整体轻摆 + 入场由近拉远 + 两次震动 ----
  const sw = EZ.easeInOut(1 - Math.abs(((tRaw / 22) % 2) - 1));
  const rig = `rotateY(${lerp(-1.1, 1.1, sw)}deg) rotateX(${lerp(0.5, -0.5, sw)}deg)`;
  const ce = 1 - EZ.out(prog(ti, 0, 3));
  const cam = ce > 0 ? `translateZ(${420 * ce}px) rotateX(${9 * ce}deg) rotateY(${-12 * ce}deg)` : 'none';
  const sk1 = kf(prog(ti, 0.95, 0.5), [[0, [0, 0]], [0.15, [-9, 6]], [0.3, [8, -5]], [0.45, [-5, 3]], [0.6, [3, -2]], [0.8, [-1, 1]], [1, [0, 0]]], EZ.lin);
  const sk2 = kf(prog(ti, 2.55, 0.4), [[0, [0, 0]], [0.25, [4, -3]], [0.5, [-3, 2]], [0.75, [1, -1]], [1, [0, 0]]], EZ.lin);
  const shk = `translate(${sk1[0] + sk2[0]}px,${sk1[1] + sk2[1]}px)`;
  const Z = (z: number): React.CSSProperties => ({ ...FULL, transform: `translateZ(${z}px) scale(${((PERSP - z) / PERSP).toFixed(4)})`, transformStyle: 'preserve-3d' });
  const p3d: React.CSSProperties = { ...FULL, transformStyle: 'preserve-3d' };

  // ---- 各段入场 ----
  const fo = EZ.draw(prog(ti, 0, 1.2));
  const focus: React.CSSProperties = { ...FULL, opacity: fo, filter: fo < 1 ? `blur(${18 * (1 - fo)}px) brightness(${lerp(0.3, 1, fo)})` : pulse.beat > 0.01 ? `brightness(${(1 + 0.1 * pulse.beat).toFixed(3)})` : undefined };
  const ex = EZ.out(prog(t, 1.9, 1.8));
  const expand: React.CSSProperties = { ...FULL, transformOrigin: `${PX}px ${PY}px`, opacity: ex, transform: `scale(${lerp(0.86, 1, ex)}) rotate(${-14 * (1 - ex)}deg)` };
  const uf = EZ.out(prog(t, 1.5, 1));
  const unfold: React.CSSProperties = { ...FULL, transformOrigin: `${PX}px ${PY}px`, opacity: uf, transform: `rotateX(${76 * (1 - uf)}deg) scale(${lerp(0.62, 1, uf)})` };
  const sweep = (() => {
    if (t < 1.6) return { opacity: 0, rot: -360 };
    if (t < 3.0) { const p = prog(t, 1.6, 1.4); const [op] = kf(p, [[0, [0]], [0.3, [0.9]], [1, [0.55]]], EZ.draw); return { opacity: op, rot: -360 * (1 - EZ.draw(p)) }; }
    return { opacity: 0.55, rot: (((t - 3) / 5.5) * 360) % 360 };
  })();
  const pe = EZ.out(prog(ti, 0.4, 1.1));
  const [pblur] = kf(prog(ti, 0.4, 1.1), [[0, [16]], [0.55, [0]], [1, [0]]], EZ.out);
  const pop: React.CSSProperties = { ...L, left: 50, top: 100, opacity: pe, transform: pe < 1 ? `translateZ(${-900 * (1 - pe)}px) rotateY(${-32 * (1 - pe)}deg) rotateX(${10 * (1 - pe)}deg)` : undefined, filter: pblur > 0.01 ? `blur(${pblur}px)` : undefined };
  const flashOp = ti < 0.95 ? 0 : kf(prog(ti, 0.95, 0.9), [[0, [0]], [0.15, [0.5]], [1, [0]]], EZ.easeOut)[0];
  const fe = EZ.out(prog(intro ? t : tRaw + 0.3, 0.75, 0.8));
  const flip: React.CSSProperties = { ...L, left: 66, top: 392, textShadow: SH, transformOrigin: '0 100%', opacity: fe, transform: `rotateX(${-88 * (1 - fe)}deg)` };
  const shc = cycle(ti, 1.15, 6);
  const sheenX = shc == null ? 120 : kf(shc, [[0, [120]], [0.22, [-20]], [1, [-20]]], EZ.easeInOut)[0];
  const scoreTxt = countUp(M.score, t, 1.0, 1.0);

  const extNone = (M.ext as { val: string }[]).every((e) => e.val === '—');
  const labels = radarLabels(M, t);
  const [mx, my] = pt(BEN_R(9) + 16 + 20, 180);
  const rankStyle: React.CSSProperties = { font: `400 ${RANK_FONT}px/.82 ${FONT.display}`, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' };
  const vRate = videoRate;
  const xo = exitAt == null ? 1 : 1 - EZ.easeInOut(prog(tRaw, exitAt, EXIT));
  const fadeLayer = (z: number): React.CSSProperties => (xo < 1 ? { ...Z(z), opacity: xo } : Z(z));

  return (
    <AbsoluteFill style={{ background: '#020308', color: INK, fontFamily: FONT.sans, overflow: 'hidden', perspective: PERSP, perspectiveOrigin: '960px 540px' }}>
      <div ref={rootRef} style={{ ...p3d, transform: rig }}>
        <div style={{ ...p3d, transform: cam }}>
          <div style={{ ...p3d, transform: shk }}>
            {/* 1 待机视频（角色只在这一层）+ 补丁 */}
            <div style={Z(-520)}>
              <div style={focus}>
                {md.idle ? (
                  <>
                    <OffthreadVideo src={staticFile(md.idle + '_idle.mp4')} muted playbackRate={vRate} style={{ ...FULL, objectFit: 'cover' }} />
                    {md.fix.map((f, k) => <Img key={k} src={staticFile(f.src)} style={{ ...L, left: f.x, top: f.y }} />)}
                  </>
                ) : (
                  <Img src={staticFile(md.plate)} style={{ ...FULL, objectFit: 'cover', filter: 'brightness(.8)' }} />
                )}
              </div>
              <div style={{ ...FULL, background: 'linear-gradient(rgba(0,0,0,.2),rgba(0,0,0,.2)),linear-gradient(90deg,rgba(3,4,10,.88) 0,rgba(3,4,10,.55) 24%,transparent 38%,transparent 60%,rgba(3,4,10,.55) 72%,rgba(3,4,10,.88) 100%),linear-gradient(0deg,rgba(3,4,10,.6) 0,transparent 20%)' }} />
            </div>
            {/* 2 背景星轨 + 流星：用角色轮廓并集做遮罩，始终在角色身后 */}
            <div style={Z(-320)}>
              <div style={{ ...FULL, WebkitMaskImage: `url(${staticFile(md.sky)})`, maskImage: `url(${staticFile(md.sky)})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' }}>
                <SkyTrails P={P} t={tRaw} pulse={pulse} />
                <Meteors P={P} t={tRaw} />
              </div>
            </div>
            <div style={Z(-300)}>
              <div style={{ ...FULL, background: 'linear-gradient(90deg,rgba(3,4,10,.6) 0,rgba(3,4,10,.2) 24%,transparent 34%,transparent 60%,rgba(3,4,10,.35) 70%,rgba(3,4,10,.7) 100%)' }} />
            </div>
            {/* 3 十项基准星轨 */}
            <div style={fadeLayer(0)}>
              <div style={expand}><TrailsSvg P={P} M={M} t={t} uid={uid} leaders={lay?.leaders ?? []} /></div>
              <TrailRun P={P} M={M} t={t} uid={uid} />
            </div>
            {/* 4 六维星图 */}
            <div style={fadeLayer(40)}>
              <div style={unfold}>
                <div style={{ ...L, left: PX - RR - 22, top: PY - RR - 22, width: 2 * RR + 44, height: 2 * RR + 44, borderRadius: '50%', opacity: sweep.opacity, transform: `rotate(${sweep.rot}deg)`,
                  background: `conic-gradient(from 0deg,transparent 0 290deg,${alpha(glow, 0)} 290deg,${alpha(glow, 0.45)} 358deg,#ffffff88 360deg)`,
                  WebkitMaskImage: 'radial-gradient(circle,#000 0 68%,transparent 71%)', maskImage: 'radial-gradient(circle,#000 0 68%,transparent 71%)' }} />
                <RadarSvg P={P} M={M} t={t} uid={uid} pulse={pulse} />
              </div>
            </div>
            {/* 5 文字层 */}
            <div style={Z(90)}>
              <div style={{ ...L, ...micro, left: 64, top: 34, ...sIn(ti, 0.1) }}><b style={{ color: INK2, fontWeight: 500 }}>2026 大模型综合榜</b> &nbsp;/&nbsp; 前 {P.total} 名 &nbsp;/&nbsp; 数据截至 <b style={{ color: INK2, fontWeight: 500 }}>{P.snapshot}</b> · 7 个来源</div>
              <div style={{ ...L, ...micro, left: 66, top: 84, ...sIn(ti, 0.5) }}>RANK <b style={{ color: INK2, fontWeight: 500 }}>{rl} / {P.total}</b></div>

              {/* 排名巨型数字 */}
              <div style={pop}>
                <div style={{ position: 'relative' }}>
                  <div className="rankGlow" style={{ ...rankStyle, color: 'transparent', WebkitTextStroke: `2px ${rk}`, filter: `brightness(${(1 + 0.8 * pulse.beat).toFixed(3)}) drop-shadow(0 0 ${(20 + 45 * pulse.beat).toFixed(1)}px ${alpha(rk, Math.min(1, 0.55 + 0.45 * pulse.beat))}) drop-shadow(0 8px 30px rgba(0,0,0,.7))` }}>{rl}</div>
                  {lay && <RankFill md={md} w={lay.rankW} h={lay.rankH} base={lay.rankBase} text={rl} uid={uid} t={tRaw} videoRate={vRate} />}
                  <div style={{ ...rankStyle, position: 'absolute', left: 0, top: -0.22 * RANK_FONT, padding: '.22em 0', color: 'transparent', WebkitTextStroke: `2px ${rk}` }}>{rl}</div>
                  {shc != null && (
                    <div style={{ ...rankStyle, position: 'absolute', left: 0, top: -0.22 * RANK_FONT, padding: '.22em 0', color: 'transparent', background: 'linear-gradient(105deg,transparent 42%,rgba(255,255,255,.85) 50%,transparent 58%)', backgroundSize: '320% 100%', backgroundPosition: `${sheenX}% 0`, WebkitBackgroundClip: 'text', backgroundClip: 'text', mixBlendMode: 'screen' }}>{rl}</div>
                  )}
                </div>
              </div>
              {flashOp > 0 && <div style={{ ...FULL, opacity: flashOp, background: `radial-gradient(circle at 240px 250px,${mixHex(rk, '#ffffff', 0.3)} 0,transparent 42%)` }} />}

              <div style={{ ...FULL, opacity: xo }}>
              {/* 型号名：系列名描边 + 版本号实心 */}
              <div style={flip}>
                {fam && <div style={{ font: `400 50px/1 ${FONT.display}`, letterSpacing: '.06em', color: 'transparent', WebkitTextStroke: `1.5px ${INK}`, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{fam}</div>}
                <div className="verText" style={{ font: `400 132px/.9 ${FONT.display}`, textTransform: 'uppercase', whiteSpace: 'nowrap', color: INK, textShadow: '0 0 30px rgba(0,0,0,.5)', marginTop: fam ? 6 : 56, transformOrigin: '0 0', transform: lay && lay.verScale < 1 ? `scale(${lay.verScale.toFixed(3)})` : undefined }}>{ver}</div>
              </div>
              <div style={{ ...L, left: 66, top: 582, textShadow: SH, ...sIn(t, 1) }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, whiteSpace: 'nowrap' }}>
                  <span style={{ font: `500 14px ${FONT.sans}`, color: INK3, letterSpacing: '.1em' }}>智能指数</span>
                  <span style={{ font: `400 58px/1 ${FONT.display}`, color: rk, fontVariantNumeric: 'tabular-nums' }}>{scoreTxt}</span>
                  <span style={{ display: 'inline-block', font: `700 15px ${FONT.cond}`, letterSpacing: '.12em', padding: '3px 9px 2px', border: '1px solid currentColor', lineHeight: 1.2, color: MEDAL[M.place] || INK2 }}>全场 #{M.place} / {M.of}</span>
                </div>
                <CrownLine M={M} glow={glow} />
              </div>

              </div>
              {/* 同厂型号 */}
              <div style={{ ...L, left: 66, top: 712, textShadow: SH, ...sIn(ti, 1.2) }}>
                <div style={{ ...micro, display: 'flex', justifyContent: 'space-between', width: 470, marginBottom: 9 }}><span><b style={{ color: INK2, fontWeight: 500 }}>{P.vendor}</b> · {P.models.length} 个型号</span><span style={{ paddingRight: 16 }}>智能指数</span></div>
                <div style={{ width: 470, perspective: 700 }}>
                  {P.models.map((m, i) => {
                    const on = i === modelIdx, e = EZ.out(prog(ti, 1.3 + i * 0.1, 0.7));
                    return (
                      <div key={i} style={{ display: 'grid', gridTemplateColumns: '48px minmax(0,1fr) auto', alignItems: 'center', height: 46, paddingRight: 16, background: 'rgba(5,6,14,.55)', borderTop: '1px solid rgba(244,242,236,.13)', borderBottom: i === P.models.length - 1 ? '1px solid rgba(244,242,236,.13)' : undefined, whiteSpace: 'nowrap', boxShadow: on ? `inset 3px 0 0 ${glow}` : undefined, transformOrigin: '50% 0', opacity: e, transform: `rotateX(${-90 * (1 - e)}deg)` }}>
                        <span style={{ font: `600 22px ${FONT.cond}`, color: on ? glow : INK2, display: 'flex', alignItems: 'center', gap: 6, paddingLeft: on ? 12 : 0 }}>{GREEK[i]}</span>
                        <span style={{ font: `600 ${on ? 28 : 24}px ${FONT.cond}`, color: on ? INK : INK2, letterSpacing: '.02em' }}>{fullName(m)}{on && <span style={{ font: `400 10px ${FONT.mono}`, letterSpacing: '.18em', color: glow, marginLeft: 12, verticalAlign: 'middle' }}>本期</span>}</span>
                        <span style={{ font: `700 ${on ? 28 : 24}px ${FONT.cond}`, color: on ? INK : INK2, fontVariantNumeric: 'tabular-nums' }}>{m.score}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div style={{ ...FULL, opacity: xo }}>
              {/* 规格 */}
              <div style={{ ...L, left: 66, bottom: 30, textShadow: SH, ...sIn(t, 2.8) }}>
                <div style={{ display: 'flex', gap: 28, whiteSpace: 'nowrap' }}>
                  {[...M.specs.map(([k, v]) => (k === '属性' ? ['开源', /开源/.test(v) ? '是' : '否'] : [k, v])), ['厂商得分', P.vendorScore]].map(([k, v]) => (
                    <div key={k}><span style={{ display: 'block', font: `500 12px ${FONT.sans}`, color: INK3, letterSpacing: '.1em' }}>{k}</span><b style={{ display: 'block', font: `700 24px/1.1 ${FONT.cond}`, color: INK }}>{v}</b></div>
                  ))}
                </div>
              </div>

              {/* 六维标签 / 高光榜 / 星轨文字 */}
              {labels.map((l) => l.el)}
              <div className="obsL" style={{ ...L, left: 1672, top: 56, width: 232, textShadow: SH, ...sSr(t, 2.25) }}><Honors M={M} t={t} /></div>
              <div className="obsL" data-tx={-100} data-ty={-50} style={{ ...L, ...micro, left: Math.round(mx), top: Math.round(my), transform: 'translate(-100%,-50%)', textAlign: 'right', lineHeight: 1.5, textShadow: SH, ...sFd(t, 3.6) }}><b style={{ color: INK2, fontWeight: 500 }}>中位</b></div>
              {G.map((q) => {
                const b = q.b, pos = lay?.heads[q.i];
                const c = q.med ? GOLD : q.strong ? '#F4F2EC' : 'rgba(214,222,236,.55)';
                return (
                  <div key={q.i} className="hv" data-i={q.i} style={{ ...L, left: pos ? pos[0] : 0, top: pos ? pos[1] : 0, visibility: pos ? 'visible' : 'hidden', whiteSpace: 'nowrap', lineHeight: 1, display: 'flex', alignItems: 'center', gap: 7, height: 24, padding: '0 8px', boxSizing: 'border-box',
                    background: q.med ? 'rgba(24,18,8,.82)' : 'rgba(9,9,20,.8)', border: `1px solid ${q.med ? 'rgba(246,199,104,.35)' : alpha(glow, 0.22)}`, borderRight: `2px solid ${c}`, ...sSlide(t, q.d + 0.9) }}>
                    <span style={{ font: `${q.med || q.strong ? 700 : 500} 14px ${FONT.sans}`, color: q.med || q.strong ? INK : INK2 }}>{lbl(b)}</span>
                    <span style={{ font: `700 12px ${FONT.cond}`, letterSpacing: '.08em', color: q.med ? '#0b0c12' : INK2, ...(q.med ? { background: GOLD, padding: '2px 4px 1px' } : {}) }}>{q.med ? hiTag(b) : placeTag(b.place, b.of)}</span>
                    <span style={{ font: `700 ${q.med ? 23 : q.strong ? 21 : 20}px/${q.med ? 22 : 20}px ${FONT.cond}`, color: INK, fontVariantNumeric: 'tabular-nums', ...(q.med ? goldText(t, q.d + 2.4) : {}) }}>
                      <i style={{ fontStyle: 'normal' }}>{countUp(b.display, t, q.d + 0.9)}</i>{b.unit ? <small style={{ fontSize: 15, marginLeft: 1, opacity: 0.85 }}>{b.unit}</small> : null}
                    </span>
                  </div>
                );
              })}
              <div className="obsL" style={{ ...L, left: PX + 14, top: PY + BEN_R(0) + 44, textShadow: SH, ...sFd(t, 2) }}>
                <div style={{ font: `900 22px ${FONT.sans}`, letterSpacing: '.06em' }}>十个基准</div>
                <div style={{ ...micro, marginTop: 6, lineHeight: 1.8, letterSpacing: '.08em' }}>星轨越长，名次越靠前<br />转到正上方就是第一</div>
              </div>
              <div style={{ ...L, ...micro, right: 64, bottom: 30, textShadow: SH, ...sFd(t, 3.8) }}><b style={{ color: INK2, fontWeight: 500 }}>✦</b> 本型号 &nbsp; - - 全部 {M.of} 个模型的中位数</div>
              {/* 其他榜单 */}
              <div style={{ ...L, left: 66, top: 888, textShadow: SH, ...sIn(t, 2.6) }}>
                <div style={{ ...micro, marginBottom: 6 }}>其他榜单</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 28px', width: 470 }}>
                  {extNone ? (
                    <div style={{ gridColumn: '1/-1', display: 'flex', alignItems: 'baseline', height: 30, borderTop: '1px solid rgba(244,242,236,.12)' }}><span style={{ font: `500 14px ${FONT.cond}`, color: INK3 }}>这四个榜单还没收录它</span></div>
                  ) : (M.ext as { name: string; val: string; place: number | null }[]).map((e) => {
                    const c = e.place ? MEDAL[e.place] : undefined;
                    return (
                      <div key={e.name} style={{ display: 'flex', alignItems: 'baseline', gap: 10, height: 30, borderTop: '1px solid rgba(244,242,236,.12)', whiteSpace: 'nowrap' }}>
                        <span style={{ font: `500 14px ${FONT.cond}`, letterSpacing: '.05em', color: INK2, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.name}</span>
                        <span style={{ font: `700 13px ${FONT.cond}`, letterSpacing: '.08em', color: c || INK3 }}>{e.place ? (e.place <= 3 ? 'TOP' + e.place : '#' + e.place) : '—'}</span>
                        <span style={{ font: `700 19px ${FONT.cond}`, color: c || INK, fontVariantNumeric: 'tabular-nums' }}>{e.val}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* 胶片颗粒 */}
      <svg style={{ ...FULL, opacity: 0.07, pointerEvents: 'none' }} viewBox="0 0 1920 1080">
        <filter id={`gn_${uid}`}><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves={2} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width="1920" height="1080" filter={`url(#gn_${uid})`} />
      </svg>
    </AbsoluteFill>
  );
};

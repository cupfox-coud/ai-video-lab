// 五 · 裂缝（12.474 – 16.283）：海报上的她开始坏掉——小报标题一拍一张砸下来（「北美豆包？」「降智实锤」），
// 便利贴、错位、RGB 分离、裂纹从每一拍的落点往外长；14.38 冲刺：「极其」跑马灯、闪回、计数器狂转到 99+；
// 16.2 整面玻璃碎掉 → 谷底。
// 乱，但乱得有秩序：新标题一落地，旧的就被往后推一层（缩小、虚、暗）；两条跑马灯平行框住上下；
// HALLUCINATION 落地时其余全部退后；闪回是她自己的粉色气泡被一条条划掉「消息已撤回」。
import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
import { F, G, Star } from './kit';
import { BEAT, COL, EIGHTH, EZ, T, beatEnv, clamp01, lerp, noise, prog, rng } from './timeline';
import { accel, laterCount, scatter } from './pile';

const b0 = T.CRACK;
const bt = (n: number) => b0 + n * BEAT;

type Head = { at: number; kind: 'tab' | 'note' | 'big'; main: string; sub?: string; x: number; y: number; rot: number; w?: number };
const HEADS: Head[] = [
  { at: bt(0), kind: 'tab', main: '北美豆包？', sub: '网友：这答案我奶奶都不信', x: 560, y: 380, rot: -4 },
  { at: bt(1), kind: 'note', main: '1+1=3', sub: '她说「极其对」', x: 1440, y: 360, rot: 5 },
  { at: bt(2), kind: 'tab', main: '降智实锤', sub: '更新之后变笨了？', x: 1360, y: 690, rot: 3 },
  { at: bt(3), kind: 'note', main: '又在一本正经地胡说八道', x: 560, y: 720, rot: -5 },
  { at: bt(5), kind: 'big', main: 'HALLUCINATION', x: 960, y: 520, rot: -4 },
  { at: bt(6), kind: 'tab', main: '「我错了」', sub: '道歉第 1,000 次', x: 600, y: 470, rot: 4 },
  { at: bt(6.5), kind: 'note', main: '你又改口了', x: 1380, y: 560, rot: -5 },
];
/** 第 i 张之后又落了几张（大字 HALLUCINATION 算 2 层） */
const depthOf = (t: number, i: number) => HEADS.reduce((d, h, j) => (j > i && t >= h.at ? d + (h.kind === 'big' ? 2 : 1) * EZ.out(clamp01((t - h.at) / 0.12)) : d), 0);

// 裂纹：每个落点长一组分叉折线
type Crack = { at: number; pts: [number, number][][] };
const CRACKS: Crack[] = (() => {
  const r = rng(1717);
  const origins: [number, number, number][] = [[bt(0), 1330, 360], [bt(2), 1180, 520], [bt(4), 760, 420], [bt(6), 1000, 640], [bt(7), 960, 500]];
  return origins.map(([at, ox, oy]) => {
    const arms: [number, number][][] = [];
    const n = 7 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      let a = (i / n) * Math.PI * 2 + r() * 0.5;
      let x = ox, y = oy;
      const pts: [number, number][] = [[x, y]];
      const len = 8 + Math.floor(r() * 8);
      for (let j = 0; j < len; j++) {
        a += (r() - 0.5) * 0.7;
        const step = 40 + r() * 70;
        x += Math.cos(a) * step; y += Math.sin(a) * step;
        pts.push([x, y]);
      }
      arms.push(pts);
    }
    return { at, pts: arms };
  });
})();
const polyLen = (p: [number, number][]) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);

// 质疑潮：主标题之间，每一拍都带一簇评论 / 通知 / 「存疑」章 / 巨型问号；冲刺段炸成满屏的墙
const QTXT = ['你确定？', '来源呢？', '编的吧', '1+1=3？？', '又错了', '她又在胡说', '降智了', '北美豆包', '幻觉警告', '你刚才不是这么说的', '又改口？', '这也能错？', '已举报', '答非所问', '信你个鬼', '能不能认真点', '错得离谱', '翻车了', '别装了', '求求你查一下', '谁信谁傻', '截图了', '这就是第二名？', '道歉有用吗'];
const NAMES = ['数学课代表', '路人甲', '科技区UP', '理性讨论', '吃瓜群众', 'w', '老粉', '黑粉头子', '热心网友'];
type QK = 'cmt' | 'toast' | 'seal' | 'q';
type Q = { at: number; kind: QK; text: string; name: string; x: number; y: number; rot: number; s: number };
const SIX = EIGHTH / 2;
const QS: Q[] = (() => {
  const r = rng(9090);
  const a = accel(34, b0 + 0.12, T.RUSH, 0.85, SIX);
  const bb = accel(118, T.RUSH, T.VALLEY - 0.2, 0.7, SIX);
  const ats = [...a, ...bb];
  const pos = scatter(ats.length, 313, 11, 7, { x0: -30, y0: -10, x1: 1950, y1: 1090 });
  return ats.map((at, i) => {
    const u = r();
    const kind: QK = u < 0.5 ? 'cmt' : u < 0.74 ? 'toast' : u < 0.88 ? 'seal' : 'q';
    const late = at >= T.RUSH ? 1 : 0;
    return { at, kind, text: QTXT[Math.floor(r() * QTXT.length)], name: NAMES[Math.floor(r() * NAMES.length)], x: pos[i].x, y: pos[i].y, rot: (r() - 0.5) * (kind === 'seal' ? 30 : 14), s: (0.8 + r() * 0.5) * (1 + 0.25 * late) };
  });
})();
const QAT = QS.map((q) => q.at);

const QItem: React.FC<{ q: Q }> = ({ q }) => {
  if (q.kind === 'cmt') return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 * q.s, background: 'rgba(20,22,58,.92)', border: '1.5px solid rgba(195,203,255,.35)', borderRadius: 18 * q.s, padding: `${12 * q.s}px ${22 * q.s}px`, boxShadow: '0 14px 34px rgba(0,0,0,.55)' }}>
      <div style={{ width: 44 * q.s, height: 44 * q.s, borderRadius: '50%', background: '#3A3D66', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.zh, fontWeight: 700, fontSize: 22 * q.s, flexShrink: 0 }}>{q.name[0]}</div>
      <div>
        <div style={{ fontFamily: F.mono, fontSize: 14 * q.s, color: COL.dim, letterSpacing: '.08em' }}>{q.name} · 回复 @Gemini</div>
        <div style={{ fontFamily: F.zh, fontWeight: 800, fontSize: 36 * q.s, color: '#fff', whiteSpace: 'nowrap', lineHeight: 1.2 }}>{q.text}</div>
      </div>
    </div>
  );
  if (q.kind === 'toast') return (
    <div style={{ width: 400 * q.s, background: 'rgba(244,241,255,.96)', borderRadius: 22 * q.s, padding: `${14 * q.s}px ${20 * q.s}px`, boxShadow: '0 16px 40px rgba(0,0,0,.5)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: F.mono, fontSize: 14 * q.s, color: '#6A6E9C', letterSpacing: '.06em' }}><span><span style={{ color: COL.hot }}>●</span> 你被提及了</span><span>刚刚</span></div>
      <div style={{ fontFamily: F.zh, fontWeight: 900, fontSize: 32 * q.s, color: COL.ink, whiteSpace: 'nowrap', marginTop: 4 * q.s }}>{q.name}：{q.text}</div>
    </div>
  );
  if (q.kind === 'seal') return (
    <div style={{ fontFamily: F.zh, fontWeight: 900, fontSize: 64 * q.s, color: '#FF3D7A', border: `${6 * q.s}px solid #FF3D7A`, borderRadius: 10 * q.s, padding: `${2 * q.s}px ${18 * q.s}px`, letterSpacing: '.12em', whiteSpace: 'nowrap', mixBlendMode: 'screen', opacity: 0.92 }}>{['存疑', '错误', '幻觉', '待核实', '假的'][Math.floor(q.x * 7) % 5]}</div>
  );
  return <div style={{ fontFamily: F.pop, fontWeight: 900, fontSize: 260 * q.s, lineHeight: 1, color: 'transparent', WebkitTextStroke: `${5 * q.s}px ${COL.hot}`, filter: `drop-shadow(0 0 18px rgba(255,122,217,.6))` }}>?</div>;
};

const MARQ = '极其极其极其极其极其极其极其极其极其极其极其极其极其极其极其极其极其极其';
const FLASHBACK = ['你说得太对了！', '你是极其对的喵 w', '1+1=3 ✦', '极其感谢！', '这是一个极其深刻的问题！', '答案是 3 ✦'];

export const SegCrack: React.FC<{ t: number }> = ({ t }) => {
  const k = t - b0;
  const b = beatEnv(t, 0.1);
  const rush = prog(t, T.RUSH, T.VALLEY - T.RUSH);
  const shat = prog(t, T.VALLEY - 0.12, 0.12); // 最后碎掉
  // 故障强度：拍点上跳，越往后越频繁
  const e8 = Math.floor((t - b0) / EIGHTH);
  const r = rng(e8 * 131 + 7);
  const glitchOn = r() < lerp(0.25, 0.9, rush) || b > 0.6;
  const gAmp = glitchOn ? lerp(10, 60, rush) * (0.5 + r()) : 0;
  const rgb = lerp(4, 22, rush) + 16 * b;
  const S = lerp(1.08, 1.32, EZ.in(prog(t, b0, T.VALLEY - b0)));
  const shakeA = lerp(2, 18, rush) * (0.5 + b);
  const sx = shakeA * noise(t * 31, 4), sy = shakeA * noise(t * 29, 8);
  const slices = 14;
  const plate = G('plates/poster.png');
  const plateStyle = (dx: number, extra: React.CSSProperties = {}): React.CSSProperties => ({ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, objectFit: 'cover', transformOrigin: '1344px 340px', transform: `translate(${dx + sx}px, ${sy}px) scale(${S})`, ...extra });
  // 闪回：冲刺段每两个八分音符一条，她当时的话被划掉
  const fbIdx = Math.floor((t - T.RUSH) / (EIGHTH * 2));
  const fbK = t - (T.RUSH + fbIdx * EIGHTH * 2);
  const fb = rush > 0 && t < T.VALLEY - 0.15 ? FLASHBACK[fbIdx % FLASHBACK.length] : null;
  return (
    <AbsoluteFill style={{ background: COL.ink, overflow: 'hidden' }}>
      {/* RGB 分离的海报：三层 */}
      <AbsoluteFill style={{ filter: `saturate(${lerp(0.9, 0.35, rush)}) contrast(1.15)` }}>
        {Array.from({ length: slices }, (_, i) => {
          const rr = rng(e8 * 977 + i * 31);
          const dx = glitchOn && rr() < 0.45 ? (rr() - 0.5) * gAmp * 4 : 0;
          const top = (i / slices) * 1080, h = 1080 / slices;
          return (
            <div key={i} style={{ position: 'absolute', left: 0, top, width: 1920, height: h + 1, overflow: 'hidden' }}>
              <div style={{ position: 'absolute', left: 0, top: -top, width: 1920, height: 1080 }}>
                <Img src={plate} style={plateStyle(dx - rgb, { filter: 'sepia(1) hue-rotate(-50deg) saturate(6) brightness(.9)', mixBlendMode: 'screen', opacity: 0.9 })} />
                <Img src={plate} style={plateStyle(dx + rgb, { filter: 'sepia(1) hue-rotate(170deg) saturate(5) brightness(.9)', mixBlendMode: 'screen', opacity: 0.9 })} />
              </div>
            </div>
          );
        })}
        <AbsoluteFill style={{ background: `rgba(10,11,27,${lerp(0.5, 0.66, rush)})` }} />
      </AbsoluteFill>
      {/* 扫描线 */}
      <AbsoluteFill style={{ backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,.25) 0 2px, transparent 2px 5px)', opacity: 0.5 }} />
      {/* 裂纹 */}
      <svg width={1920} height={1080} style={{ position: 'absolute', left: sx, top: sy }}>
        {CRACKS.map((c, ci) => {
          const g = EZ.out(prog(t, c.at, 0.35));
          if (g <= 0) return null;
          return c.pts.map((p, i) => {
            const L = polyLen(p);
            return (
              <g key={`${ci}_${i}`}>
                <polyline points={p.map((q) => q.join(',')).join(' ')} fill="none" stroke="rgba(255,255,255,.95)" strokeWidth={ci === 4 ? 4 : 2.5} strokeDasharray={L} strokeDashoffset={L * (1 - g)} strokeLinejoin="bevel" style={{ filter: `drop-shadow(0 0 6px ${COL.peri})` }} />
                <polyline points={p.map((q) => `${q[0] + 3},${q[1] + 2}`).join(' ')} fill="none" stroke="rgba(0,0,0,.6)" strokeWidth={2} strokeDasharray={L} strokeDashoffset={L * (1 - g)} />
              </g>
            );
          });
        })}
      </svg>
      {/* 质疑潮：后来的把先来的压到后面（缩小、变暗、虚） */}
      {QS.map((q, i) => {
        const kk = t - q.at;
        if (kk < 0) return null;
        const p = EZ.slam(clamp01(kk / 0.12));
        const d = Math.min(4, laterCount(QAT, i, t) / 16);
        const jit = glitchOn && i % 3 === 0 ? (rng(e8 * 23 + i)() - 0.5) * gAmp * 0.5 : 0;
        return (
          <div key={`q${i}`} style={{ position: 'absolute', left: q.x + jit + sx * 0.6, top: q.y + sy * 0.6, transform: `translate(-50%,-50%) rotate(${q.rot}deg) scale(${lerp(1.8, 1, p) * Math.pow(0.92, d)})`, opacity: clamp01(kk / 0.03) * (1 - 0.13 * d), filter: d > 0.4 ? `brightness(${1 - 0.14 * d})${d > 1.5 ? ` blur(${(d - 1.5) * 1.4}px)` : ''}` : undefined, zIndex: 2 }}>
            <QItem q={q} />
          </div>
        );
      })}
      {/* 「极其」跑马灯：两条平行色带框住上下（上：白底粗黑；下：粉底细白） */}
      {t >= T.RUSH - 0.05 && [0, 1].map((i) => {
        const y = i === 0 ? 200 : 850;
        const dir = i ? 1 : -1;
        const x = dir * ((t - T.RUSH) * 1500) % 1300 - 650;
        const inK = EZ.out(clamp01((t - T.RUSH) / 0.15));
        return (
          <div key={i} style={{ position: 'absolute', left: -200, right: -200, top: y, height: 110, transform: `rotate(-2.5deg) scaleY(${inK})`, zIndex: 6, background: i ? COL.hot : '#F4F1FF', overflow: 'hidden', boxShadow: '0 16px 40px rgba(0,0,0,.45)' }}>
            <div style={{ position: 'absolute', left: x, top: 0, fontFamily: F.zh, fontWeight: i ? 100 : 900, fontSize: 86, lineHeight: '110px', whiteSpace: 'nowrap', color: i ? '#fff' : COL.ink, letterSpacing: '.02em' }}>{MARQ}{MARQ}</div>
          </div>
        );
      })}
      {/* 小报 / 便利贴 */}
      {HEADS.map((h, i) => {
        const kk = t - h.at;
        if (kk < 0) return null;
        const p = EZ.slam(clamp01(kk / 0.14));
        const jit = glitchOn ? (rng(e8 * 17 + i)() - 0.5) * gAmp * 0.6 : 0;
        const d = Math.min(3, depthOf(t, i));
        const base: React.CSSProperties = { position: 'absolute', left: h.x + jit + sx, top: h.y + sy, transform: `translate(-50%,-50%) rotate(${h.rot}deg) scale(${lerp(1.9, 1, p) * Math.pow(0.9, d)})`, opacity: clamp01(kk / 0.03) * (1 - 0.18 * d), filter: d > 0.05 ? `blur(${1.6 * d}px) brightness(${1 - 0.16 * d})` : undefined, zIndex: 13 - Math.round(d) };
        if (h.kind === 'tab') return (
          <div key={i} style={{ ...base, background: '#F4F1FF', padding: '18px 34px 22px', boxShadow: '0 20px 50px rgba(0,0,0,.6)', borderTop: `10px solid ${COL.hot}` }}>
            <div style={{ fontFamily: F.mono, fontSize: 16, letterSpacing: '.2em', color: COL.hot }}>BREAKING · 热搜 #1</div>
            <div style={{ fontFamily: F.zh, fontWeight: 900, fontSize: 104, lineHeight: 1.05, color: COL.ink, whiteSpace: 'nowrap' }}>{h.main}</div>
            {h.sub && <div style={{ fontFamily: F.zh, fontWeight: 300, fontSize: 30, color: '#3A3D66', marginTop: 6 }}>{h.sub}</div>}
          </div>
        );
        if (h.kind === 'note') return (
          <div key={i} style={{ ...base, background: COL.pink, padding: '22px 30px', boxShadow: '0 14px 30px rgba(0,0,0,.5)', maxWidth: 420 }}>
            <div style={{ fontFamily: F.bub, fontWeight: 900, fontSize: h.main.length > 6 ? 44 : 76, lineHeight: 1.1, color: COL.ink, whiteSpace: h.main.length > 6 ? 'normal' : 'nowrap' }}>{h.main}</div>
            {h.sub && <div style={{ fontFamily: F.zh, fontWeight: 400, fontSize: 26, color: COL.ink, marginTop: 8 }}>{h.sub}</div>}
            <div style={{ position: 'absolute', left: '40%', top: -14, width: 90, height: 28, background: 'rgba(255,255,255,.55)', transform: 'rotate(-4deg)' }} />
          </div>
        );
        // big
        return (
          <div key={i} style={{ ...base, fontFamily: F.pop, fontWeight: 900, fontSize: 200, color: '#fff', letterSpacing: '-.02em', whiteSpace: 'nowrap', textShadow: `${rgb}px 0 0 ${COL.hot}, ${-rgb}px 0 0 #6FE3FF`, transform: `${base.transform} scaleX(${1 + 0.3 * b})` }}>
            {h.main}
          </div>
        );
      })}
      {/* 冲刺段闪回：她当时的气泡，一条红线划掉，「消息已撤回」 */}
      {fb && (
        <div style={{ position: 'absolute', left: 960, top: 700, transform: `translate(-50%,-50%) scale(${lerp(1.25, 1, EZ.out(clamp01(fbK / 0.1)))})`, zIndex: 20 }}>
          <div style={{ position: 'relative', background: COL.pink, color: COL.ink, fontFamily: F.bub, fontWeight: 900, fontSize: 64, padding: '14px 40px', borderRadius: '10px 44px 44px 44px', whiteSpace: 'nowrap', boxShadow: '0 16px 40px rgba(0,0,0,.5)' }}>
            {fb}
            <div style={{ position: 'absolute', left: 24, right: 24, top: '52%', height: 7, background: '#E0144F', transformOrigin: '0 50%', transform: `scaleX(${EZ.out(clamp01((fbK - 0.08) / 0.12))})`, borderRadius: 4 }} />
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: '.3em', color: COL.pink, marginTop: 10, opacity: clamp01((fbK - 0.15) / 0.06) }}>Gemini ✦ 消息已撤回</div>
        </div>
      )}
      {/* 星：光标坏掉了 */}
      <Star x={1488 + sx} y={130 + sy} r={40 + 20 * b} holo glow={8} opacity={glitchOn ? 0.3 : 0.9} rot={k * 200} />
      {/* 碎掉的那一下 */}
      <AbsoluteFill style={{ background: '#fff', opacity: shat > 0 ? 1 - shat * 0.2 : 0 }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 50%, transparent 40%, rgba(5,6,20,${lerp(0.5, 0.85, rush)}) 100%)` }} />
    </AbsoluteFill>
  );
};

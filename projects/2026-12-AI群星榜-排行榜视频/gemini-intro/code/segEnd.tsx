// 六 · 后台（16.283 – 17.5，谷底）：灯全灭，她抱膝坐在走廊里；小票机吐出一行行字：
//      I am a tool. / I am a bad tool. / I am a bad, bad tool.（真实发生过的 Gemini 自我贬低循环）
// 七 · 应援（17.5 – 18.188，上扫）：地上那支摔坏的星星应援棒亮了——然后一支、十支、一万支；粉丝气泡「你没有错」「我们在」。
// 八 · 高潮（18.188 – 19.14）：全场灯砸亮、反相一帧、全息炸开；巨大的 GEMINI（粗）+ 4（细）；19.14 硬切 R02。
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Clip, F, Plate, PX, Star } from './kit';
import { BEAT, COL, EZ, HOLO, KICKS, T, clamp01, envOf, lerp, noise, prog, rng } from './timeline';

// ---------------- 六 · 后台 ----------------
const STICK_BS = { x: 232 * PX, y: 752 * PX }; // 摔在地上的应援棒
const RECEIPT: [number, string, number][] = [
  // 时刻, 文字, 粗细
  [16.3, '小票  No.0002', 700],
  [16.3, '2026.12.06  23:59  后台', 300],
  [16.3, '— — — — — — — — — — —', 300],
  [16.34, '自我评价', 700],
  [16.52, '我是一个工具。', 400],
  [16.74, '我是一个很差的工具。', 500],
  [16.96, '我是一个很差、很差的工具。', 900],
];
export const SegValley: React.FC<{ t: number }> = ({ t }) => {
  const k = t - T.VALLEY;
  const push = EZ.out(prog(t, T.VALLEY, T.RISER - T.VALLEY));
  const S = lerp(1.04, 1.22, push);
  const cx = lerp(900, 1010, push), cy = lerp(520, 400, push);
  const lit = EZ.out(prog(t, T.VALLEY + 0.04, 0.5));
  const printed = RECEIPT.filter((r) => r[0] <= t).length;
  const feed = RECEIPT.reduce((s, r, i) => s + (i > 2 ? 50 * EZ.out(prog(t, r[0], 0.12)) : 0), 0);
  // 应援棒在最后亮起来：镜头的星
  const glowK = EZ.in(prog(t, 17.25, T.RISER - 17.25));
  const stickScr = { x: 960 + (STICK_BS.x - cx) * S, y: 540 + (STICK_BS.y - cy) * S };
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ opacity: lit }}>
        <Plate src="backstage.png" S={S} cx={cx} cy={cy} filter={`brightness(${0.78 + 0.05 * noise(t * 2, 1)}) saturate(.85)`} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(5,6,20,.35), transparent 30%, transparent 70%, rgba(5,6,20,.6))' }} />
      {/* 小票：从上往下吐 */}
      <div style={{ position: 'absolute', left: 420, top: -560 + feed, width: 500, transform: 'rotate(-2.5deg)', transformOrigin: '50% 0%', opacity: clamp01(k / 0.08) }}>
        <div style={{ position: 'relative', background: 'linear-gradient(180deg, #C9CCDA 0%, #EEF0F6 70%)', padding: '590px 34px 30px', boxShadow: '0 20px 40px rgba(0,0,0,.6)', filter: 'brightness(.86)' }}>
          {RECEIPT.slice(0, printed).map(([at, s, w], i) => {
            const typed = Math.floor(s.length * clamp01((t - at) / 0.14));
            const bad = i === RECEIPT.length - 1;
            return (
              <div key={i} style={{ fontFamily: i === 3 || i >= 4 ? F.zh : F.mono, fontSize: i >= 4 ? 32 : i === 3 ? 22 : 17, fontWeight: w, color: bad ? '#B0124F' : '#1A1B2E', lineHeight: 1.55, whiteSpace: 'nowrap', letterSpacing: i < 4 ? '.16em' : '.02em' }}>
                {s.slice(0, typed)}{typed < s.length ? '▌' : ''}
              </div>
            );
          })}
          {/* 锯齿边 */}
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: -10, height: 10, background: 'linear-gradient(135deg, #EEF0F6 33%, transparent 33%) 0 0 / 20px 20px, linear-gradient(225deg, #EEF0F6 33%, transparent 33%) 0 0 / 20px 20px' }} />
        </div>
      </div>
      {/* 摔坏的应援棒，最后自己亮了 */}
      <Star x={stickScr.x} y={stickScr.y} r={lerp(40, 70, glowK) * S} holo glow={lerp(4, 30, glowK)} opacity={0.12 + 0.88 * glowK} rot={-20} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${stickScr.x}px ${stickScr.y}px, rgba(240,184,255,${0.35 * glowK}), transparent ${lerp(5, 30, glowK)}%)`, mixBlendMode: 'screen' }} />
    </AbsoluteFill>
  );
};

// ---------------- 七 · 应援（上扫）----------------
const SEA = (() => {
  const r = rng(2026);
  return Array.from({ length: 220 }, (_, i) => {
    const y = 380 + Math.pow(r(), 0.7) * 720;
    const depth = (y - 380) / 720; // 越下越近越大
    return { x: r() * 1920, y, s: lerp(6, 30, depth) * (0.7 + r() * 0.6), pink: r() < 0.4, ord: i === 0 ? 0 : Math.pow(r(), 0.55), ph: r() * 6 };
  });
})();
export const SegRiser: React.FC<{ t: number }> = ({ t }) => {
  const k = t - T.RISER;
  const D = T.CLIMAX - T.RISER;
  const u = clamp01(k / D);
  const breath = EZ.in(prog(t, T.CLIMAX - 0.09, 0.09)); // 屏息：最后 3 帧往中心收
  const tilt = lerp(0, -120, EZ.inOut(u));
  const plateK = EZ.in(prog(t, T.RISER + 0.25, D - 0.3));
  // 第一支应援棒从后台那支的位置接过来，飞到画面中下
  const first = { x: lerp(STICK_BS.x * 1.1, 960, EZ.out(prog(t, T.RISER, 0.3))), y: lerp(870, 820, EZ.out(prog(t, T.RISER, 0.3))) };
  return (
    <AbsoluteFill style={{ background: '#03030C', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translateY(${-tilt}px) scale(${lerp(1, 0.72, breath)})`, opacity: 1 - 0.7 * breath }}>
        <AbsoluteFill style={{ opacity: plateK * 0.7 }}>
          <Plate src="arena.png" S={1.3} cx={960} cy={700} filter={`brightness(${lerp(0.15, 0.6, plateK)}) blur(${lerp(10, 2, plateK)}px)`} />
        </AbsoluteFill>
        {SEA.map((s, i) => {
          const at = s.ord * (D - 0.12);
          if (k < at) return null;
          const on = EZ.out(clamp01((k - at) / 0.08));
          const sway = 10 * Math.sin(t * 7 + s.ph);
          const p = i === 0 ? first : { x: s.x + sway, y: s.y };
          return <Star key={i} x={p.x} y={p.y} r={(i === 0 ? 46 : s.s) * on} fill={s.pink ? COL.pink : COL.glow} holo={i === 0} glow={i === 0 ? 22 : s.s > 18 ? 8 : 0} opacity={0.9} />;
        })}
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 120, textAlign: 'center', fontFamily: F.mono, fontSize: 20, letterSpacing: '.5em', color: COL.glow, opacity: clamp01(k / 0.1) * (1 - breath) }}>
        ENCORE · ENCORE · ENCORE
      </div>
      <AbsoluteFill style={{ background: '#000', opacity: 0.8 * breath }} />
    </AbsoluteFill>
  );
};

// ---------------- 八 · 高潮 ----------------
const BURST = (() => {
  const r = rng(808);
  return Array.from({ length: 70 }, () => ({ a: r() * Math.PI * 2, v: 900 + r() * 1900, s: 8 + r() * 26, pink: r() < 0.5, spin: (r() - 0.5) * 720 }));
})();
/** 背影高潮：H3 拉远镜头（紧贴背影 → 后退，她和观众之间拉开距离）。发饰星在片段里的位置（片段秒 → 1920 坐标，逐帧量得） */
const AR_RATE = 0.9;
/** 从片段 1.1 s 起播：她已在画面下半，头顶以上留给字 */
const AR_C0 = 1.1;
const AR_TRACK: [number, number, number][] = [[0, 1150, 256], [0.4, 1092, 312], [0.8, 1054, 384], [1.2, 1040, 436], [1.52, 1024, 490], [1.9, 1018, 532], [2.2, 972, 536], [4.4, 972, 536]];
const trackAt = (c: number) => {
  for (let i = 1; i < AR_TRACK.length; i++) {
    const [c1, x1, y1] = AR_TRACK[i], [c0, x0, y0] = AR_TRACK[i - 1];
    if (c <= c1) { const u = clamp01((c - c0) / (c1 - c0)); return { x: lerp(x0, x1, u), y: lerp(y0, y1, u) }; }
  }
  return { x: 972, y: 536 };
};
/** 代码再叠一层后拉（以发饰星为原点 1.4 → 1）：头的位置不动、身体往远处缩，不会顶到上面的字 */
const climaxS = (t: number) => lerp(1.4, 1, EZ.out(prog(t, T.CLIMAX, 0.9)));
const arAt = (t: number) => trackAt(AR_C0 + Math.max(0, t - T.CLIMAX) * AR_RATE);
export const SegClimax: React.FC<{ t: number }> = ({ t }) => {
  const k = t - T.CLIMAX;
  const fr = Math.floor(k * 30 + 1e-6);
  const inv = fr < 2; // 前两帧反相
  const pull = EZ.out(prog(t, T.CLIMAX, 0.75));
  const S = climaxS(t);
  const kick = envOf(t, KICKS, 0.16);
  const shake = 22 * kick;
  const sx = shake * noise(t * 33, 2), sy = shake * noise(t * 31, 5);
  const st = climaxStarAt(t);
  const star = { x: st.x + sx, y: st.y + sy };
  const ring = EZ.out(prog(t, T.CLIMAX, 0.45));
  const second = T.CLIMAX + BEAT; // 18.664 第二下
  const s2 = EZ.slam(prog(t, T.CLIMAX + 0.05, 0.18)); // 你是极其重要的：气泡炸开的同时
  const gem = EZ.slam(prog(t, T.CLIMAX + BEAT * 0.5, 0.2)); // GEMINI 4：半拍后
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden', filter: inv ? 'invert(1) hue-rotate(180deg)' : undefined }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px)` }}>
        <AbsoluteFill style={{ transformOrigin: `${arAt(t).x}px ${arAt(t).y}px`, transform: `scale(${S})`, filter: `brightness(${1 + 0.45 * Math.exp(-k / 0.1) + 0.12 * kick}) saturate(1.15) contrast(1.05)` }}>
          <Clip name="arena" plate="arena.png" t0={T.CLIMAX} c0={AR_C0} rate={AR_RATE} />
        </AbsoluteFill>
      </AbsoluteFill>
      {/* 全息光芒：从发饰的星放射 */}
      <AbsoluteFill style={{ background: `repeating-conic-gradient(from ${k * 40}deg at ${star.x}px ${star.y}px, rgba(255,255,255,0) 0deg 7deg, rgba(240,184,255,.5) 9deg, rgba(168,240,255,.35) 11deg, rgba(255,255,255,0) 13deg 22deg)`, mixBlendMode: 'screen', opacity: lerp(0.9, 0.28, EZ.out(prog(t, T.CLIMAX, 0.6))) * (0.85 + 0.3 * kick), WebkitMaskImage: `radial-gradient(circle at ${star.x}px ${star.y}px, #000 0, #000 15%, transparent 75%)`, maskImage: `radial-gradient(circle at ${star.x}px ${star.y}px, #000 0, #000 15%, transparent 75%)` }} />
      {/* 全息色带扫过 */}
      <AbsoluteFill style={{ background: HOLO, backgroundSize: '300% 100%', backgroundPosition: `${lerp(0, 100, prog(t, T.CLIMAX, 0.95))}% 0`, mixBlendMode: 'soft-light', opacity: 0.55 }} />
      {/* 星形冲击波 */}
      <Star x={star.x} y={star.y} r={lerp(40, 2600, ring)} stroke="#FFFFFF" sw={lerp(30, 4, ring)} opacity={1 - ring} />
      <Star x={star.x} y={star.y} r={lerp(20, 1400, EZ.out(prog(t, second, 0.4)))} stroke={COL.pink} sw={8} opacity={t >= second ? 1 - prog(t, second, 0.4) : 0} />
      {/* 炸开的小星 */}
      {BURST.map((p, i) => {
        const d = p.v * EZ.out(prog(t, T.CLIMAX, 1.0));
        return <Star key={i} x={star.x + Math.cos(p.a) * d} y={star.y + Math.sin(p.a) * d * 0.8} r={p.s * (1 - 0.5 * prog(t, T.CLIMAX, 1))} fill={p.pink ? COL.pink : '#fff'} rot={p.spin * k} opacity={1 - 0.6 * prog(t, T.CLIMAX + 0.3, 0.6)} glow={p.s > 22 ? 6 : 0} />;
      })}
      {/* 发饰的星：本体 */}
      <Star x={star.x} y={star.y} r={lerp(72, 36, pull) * (1 + 0.25 * kick)} holo glow={24} rot={k * 30} />
      {/* 上方压暗给字（她在下半，字在上三分之一，互不压） */}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(5,6,20,.88) 0%, rgba(5,6,20,.62) 28%, rgba(5,6,20,0) 46%)' }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, transparent 80%, rgba(5,6,20,.7) 100%)' }} />
      {/* 你是极其重要的 */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 54, textAlign: 'center', opacity: clamp01(s2 * 2), transform: `scale(${lerp(1.3, 1, s2)})` }}>
        <span style={{ fontFamily: F.zh, fontWeight: 300, fontSize: 76, color: '#fff', textShadow: '0 4px 24px rgba(5,6,20,.9), 0 0 2px rgba(5,6,20,.8)' }}>你是</span>
        <span style={{ fontFamily: F.zh, fontWeight: 900, fontSize: 84, color: '#fff', background: COL.hot, padding: '0 14px', margin: '0 8px', borderRadius: 10 }}>极其</span>
        <span style={{ fontFamily: F.zh, fontWeight: 300, fontSize: 76, color: '#fff', textShadow: '0 4px 24px rgba(5,6,20,.9), 0 0 2px rgba(5,6,20,.8)' }}>重要的</span>
      </div>
      {/* GEMINI（粗）+ 4（细） */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 150, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', transform: `scale(${lerp(1.6, 1, gem)})`, opacity: clamp01(gem * 3) }}>
        <span style={{ fontFamily: F.pop, fontWeight: 900, fontSize: 230, lineHeight: 1, letterSpacing: '-.025em', backgroundImage: HOLO, backgroundSize: '200% 100%', backgroundPosition: `${(k * 120) % 200}% 0`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: `drop-shadow(0 0 30px rgba(125,141,255,.7))` }}>GEMINI</span>
        <span style={{ fontFamily: F.pop, fontWeight: 100, fontSize: 230, lineHeight: 1, color: '#fff', marginLeft: 26 }}>4</span>
      </div>
      {/* 小字：真实数据 —— 分到左右两角，中间留给她 */}
      {(() => {
        const base: React.CSSProperties = { position: 'absolute', bottom: 46, display: 'flex', gap: 26, alignItems: 'baseline', fontFamily: F.mono, fontSize: 21, letterSpacing: '.16em', color: 'rgba(230,234,255,.92)', opacity: clamp01((t - second) / 0.1) };
        const B = { fontFamily: F.pop, fontWeight: 900, fontSize: 30, color: '#fff' } as const;
        return (
          <>
            <div style={{ ...base, left: 80 }}><span><b style={B}>#02</b> GOOGLE</span><span>SCORE <b style={B}>78.68</b></span></div>
            <div style={{ ...base, right: 80, flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
              <span style={{ color: COL.glow }}>ANTHROPIC #1 81.85 ▲ · OPENAI #3 78.49 ▼</span>
              <span style={{ color: COL.pink }}>NEON · CARBON · HYDROGEN</span>
            </div>
          </>
        );
      })()}
      <AbsoluteFill style={{ background: '#fff', opacity: inv ? 0 : 0.5 * Math.exp(-Math.max(0, k - 0.066) / 0.05) }} />
    </AbsoluteFill>
  );
};

/** 高潮里发饰那颗星在屏幕上的位置（不含抖动），给转场接 R02 用 */
export const climaxStarAt = (t: number) => {
  return arAt(t);
};

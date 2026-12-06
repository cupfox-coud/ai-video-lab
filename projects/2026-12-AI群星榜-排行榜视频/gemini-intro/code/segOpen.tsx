// 一 · 门票（0 – 2.61）：一张真正的演唱会门票——上下两条齿孔撕线，上面窄条是抬头，下面是副券；
// 镜头在 3D 里慢慢扫过票面，字按拍子盖章；2.00 副券盖「已检票」，2.47 沿齿孔撕下副券，
// 2.61 贝斯抽走 = 场灯熄灭，只剩她手里那支星星应援棒的一点光。
// 二 · 追光（2.95 – 4.855）：一束追光打下来，她挥手「大家好～我是 Gemini！」，舞台地板上是四角星光斑。
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { BubbleView, CLIPS, Clip, F, PX, Plate, Star } from './kit';
import { BEAT, BEAT0, COL, EZ, T, beatEnv, clamp01, lerp, noise, prog, rng } from './timeline';

const beat = (n: number) => BEAT0 + n * BEAT;
const stamp = (t: number, at: number, d = 0.18) => EZ.slam(prog(t, at, d));

// 票面几何（票面局部坐标）
const TW = 1700; // 票宽
const HEAD = 92; // 上撕线位置
const MAIN = 712; // 下撕线位置（正券底）
const STUB = 176; // 副券高
const TX = (1920 - TW) / 2, TY = (1080 - MAIN - STUB) / 2;

/** 票面遮罩：上下沿锯齿（撕口），撕线两端半圆缺口 + 一排齿孔 */
const ticketMask = (w: number, h: number, opts: { zigTop?: boolean; zigBottom?: boolean; notches: number[]; holes: number[]; seed?: number }) => {
  const r = rng(opts.seed ?? 3);
  const tooth = 18, depth = 9;
  let d = '';
  // 上沿
  if (opts.zigTop) { d += `M0 ${depth}`; for (let x = 0; x < w; x += tooth) d += ` L${x + tooth / 2} ${(r() * 0.6 + 0.4) * 0} L${Math.min(w, x + tooth)} ${depth * (0.6 + r() * 0.8)}`; } else d += 'M0 0 L' + w + ' 0';
  // 下沿
  if (opts.zigBottom) { d += ` L${w} ${h - depth}`; for (let x = w; x > 0; x -= tooth) d += ` L${x - tooth / 2} ${h} L${Math.max(0, x - tooth)} ${h - depth * (0.6 + r() * 0.8)}`; } else d += ` L${w} ${h} L0 ${h}`;
  d += ' Z';
  let cut = '';
  for (const y of opts.notches) cut += `<circle cx='0' cy='${y}' r='22'/><circle cx='${w}' cy='${y}' r='22'/>`;
  for (const y of opts.holes) for (let x = 44; x < w - 30; x += 26) cut += `<circle cx='${x}' cy='${y}' r='5'/>`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><path d='${d}' fill='white'/><g fill='black'>${cut}</g></svg>`;
  const url = `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  return { WebkitMaskImage: url, maskImage: url, WebkitMaskSize: '100% 100%', maskSize: '100% 100%', maskMode: 'luminance' as any };
};
const MAIN_MASK = ticketMask(TW, MAIN, { zigTop: true, notches: [HEAD, MAIN], holes: [HEAD, MAIN], seed: 5 });
const STUB_MASK = ticketMask(TW, STUB, { zigBottom: true, notches: [0], holes: [0], seed: 9 });

const Barcode: React.FC<{ x: number; y: number; w: number; h: number; seed: number; color: string }> = ({ x, y, w, h, seed, color }) => {
  const r = rng(seed);
  const bars: [number, number][] = [];
  let p = 0;
  while (p < w) { const bw = 1 + Math.floor(r() * 4); if (r() > 0.4) bars.push([p, bw]); p += bw + 1 + Math.floor(r() * 3); }
  return (
    <svg width={w} height={h} style={{ position: 'absolute', left: x, top: y }}>
      {bars.map(([bx, bw], i) => <rect key={i} x={bx} y={0} width={bw} height={h} fill={color} />)}
    </svg>
  );
};

// 海报（1920×1080 画面）在票面上的摆放：缩放 PS、上移 PY
const PS = TW / 1920;
const PY = HEAD - 40;
const STICK = { x: 1005 * PX * PS, y: 328 * PX * PS + PY }; // 票面局部坐标

const BOKEH = (() => {
  const r = rng(61);
  return Array.from({ length: 26 }, () => ({ x: r() * 1920, y: r() * 1080, s: 20 + r() * 90, a: 0.05 + r() * 0.12, ph: r() * 6 }));
})();

export const SegTicket: React.FC<{ t: number }> = ({ t }) => {
  const u = EZ.inOut(prog(t, 0, T.BASS_OUT));
  const off = EZ.out(prog(t, T.BASS_OUT, 0.1)); // 场灯熄灭：一刀切
  const b = beatEnv(t, 0.1);
  const fadeIn = EZ.out(prog(t, 0, 0.18));
  // 镜头：3D 里从左下低角度慢慢摇正、推近
  const rx = lerp(26, 7, u), ry = lerp(-18, -4, u), rz = lerp(-4, -1.5, u);
  const sc = lerp(0.9, 1.0, u) * (1 + 0.012 * b);
  const tx = lerp(-60, 0, u), ty = lerp(40, -6, u);
  const sGem = stamp(t, beat(0) - 0.03, 0.22);
  const sSub = stamp(t, beat(1));
  const sZh = stamp(t, beat(2));
  const sDate = stamp(t, beat(3));
  const sCheck = stamp(t, beat(4), 0.14); // 已检票
  // 撕票：2.474 一把扯下副券
  const tear = prog(t, beat(5), 0.5);
  const jerk = EZ.out(clamp01(tear / 0.25));
  const fall = EZ.in(clamp01((tear - 0.15) / 0.85));
  const stubY = 14 * jerk + 420 * fall, stubR = 4 * jerk + 16 * fall, stubX = 30 * jerk + 120 * fall;
  const x0 = 70;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ opacity: (1 - off) * fadeIn }}>
        {/* 桌面：深靛蓝 + 散景 */}
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 70% at 55% 45%, #1C1F55 0%, ${COL.ink} 70%)` }} />
        {BOKEH.map((k, i) => (
          <div key={i} style={{ position: 'absolute', left: k.x - k.s / 2 + 20 * Math.sin(t * 0.6 + k.ph), top: k.y - k.s / 2, width: k.s, height: k.s, borderRadius: '50%', background: i % 3 ? COL.peri : COL.pink, opacity: k.a * (0.7 + 0.3 * Math.sin(t * 2 + k.ph)), filter: 'blur(6px)' }} />
        ))}
        <AbsoluteFill style={{ perspective: 1800, perspectiveOrigin: '50% 40%' }}>
          <div style={{ position: 'absolute', left: TX, top: TY, width: TW, height: MAIN + STUB, transformStyle: 'preserve-3d', transform: `translate(${tx}px, ${ty}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${sc})` }}>
            {/* 投影 */}
            <div style={{ position: 'absolute', left: 30, top: 50, width: TW, height: MAIN + STUB, background: 'rgba(0,0,0,.55)', filter: 'blur(30px)', transform: 'translateZ(-40px)' }} />
            {/* ===== 正券 ===== */}
            <div style={{ position: 'absolute', left: 0, top: 0, width: TW, height: MAIN, overflow: 'hidden', ...MAIN_MASK }}>
              <div style={{ position: 'absolute', left: 0, top: 0, width: TW, height: MAIN, background: COL.ink }} />
              {/* 海报（H3 动起来的她） */}
              <div style={{ position: 'absolute', left: 0, top: PY, width: 1920, height: 1080, transformOrigin: '0 0', transform: `scale(${PS})` }}>
                <Clip name="poster" plate="poster.png" t0={0} c0={0} style={{ filter: `brightness(${1 + 0.06 * b}) saturate(1.05)` }} />
              </div>
              <div style={{ position: 'absolute', left: 0, top: 0, width: TW, height: MAIN, background: 'linear-gradient(90deg, rgba(10,11,27,.78) 0%, rgba(10,11,27,.4) 40%, transparent 60%)' }} />
              {/* 抬头窄条 */}
              <div style={{ position: 'absolute', left: 0, top: 0, width: TW, height: HEAD, background: 'linear-gradient(90deg, #11133A, #1B1E52 60%, #11133A)', borderBottom: '1px solid rgba(195,203,255,.2)' }}>
                <div style={{ position: 'absolute', left: 60, top: 34, display: 'flex', gap: 28, alignItems: 'baseline', fontFamily: F.mono, fontSize: 18, letterSpacing: '.24em', color: COL.glow, whiteSpace: 'nowrap' }}>
                  <span style={{ color: COL.pink }}>✦</span><span>入场券</span><span style={{ fontFamily: F.pop, fontWeight: 900, letterSpacing: '.12em', color: '#fff' }}>ADMIT ONE</span>
                  <span>·</span><span>2026.12.06 SAT 19:00</span><span>·</span><span>OPEN 18:00</span><span>·</span><span>No.000002</span>
                </div>
                {/* 全息防伪条 */}
                <div style={{ position: 'absolute', right: 60, top: 26, width: 200, height: 36, borderRadius: 6, background: 'linear-gradient(115deg, #7D8DFF, #F0B8FF, #FFF3FA, #A8F0FF, #B48CFF, #7D8DFF)', backgroundSize: '300% 100%', backgroundPosition: `${(t * 60) % 300}% 0`, opacity: 0.9 }} />
              </div>
              {/* 票面排版 */}
              <div style={{ position: 'absolute', left: x0, top: 150, transformOrigin: '0% 50%', transform: `scale(${lerp(1.35, 1, sGem)})`, opacity: clamp01(sGem * 3) }}>
                <div style={{ fontFamily: F.pop, fontWeight: 900, fontSize: 200, lineHeight: 0.9, color: '#fff', letterSpacing: '-.02em', textShadow: '0 0 40px rgba(125,141,255,.55)' }}>GEMINI</div>
              </div>
              <div style={{ position: 'absolute', left: x0 + 6, top: 345, opacity: sSub, transform: `translateX(${lerp(-40, 0, sSub)}px)`, fontFamily: F.pop, fontWeight: 100, fontSize: 54, letterSpacing: '.2em', color: '#fff', whiteSpace: 'nowrap' }}>3RD ANNIVERSARY LIVE</div>
              <div style={{ position: 'absolute', left: x0 + 4, top: 425, display: 'flex', alignItems: 'baseline', gap: 22, opacity: sZh, transform: `translateY(${lerp(30, 0, sZh)}px)`, whiteSpace: 'nowrap' }}>
                <span style={{ fontFamily: F.zh, fontWeight: 900, fontSize: 72, color: COL.pink, letterSpacing: '.04em' }}>三周年生日公演</span>
                <span style={{ fontFamily: F.zh, fontWeight: 100, fontSize: 50, color: '#fff' }}>极其闪耀</span>
              </div>
              <div style={{ position: 'absolute', left: x0 + 6, top: 548, display: 'flex', gap: 40, alignItems: 'baseline', opacity: sDate, transform: `translateY(${lerp(24, 0, sDate)}px)`, color: '#fff' }}>
                <div>
                  <div style={{ fontFamily: F.mono, fontSize: 17, letterSpacing: '.3em', color: COL.glow }}>SHOW DATE</div>
                  <div style={{ fontFamily: F.pop, fontWeight: 800, fontSize: 50 }}>2026.12.06</div>
                </div>
                <div style={{ width: 1, height: 64, background: 'rgba(255,255,255,.5)' }} />
                <div>
                  <div style={{ fontFamily: F.mono, fontSize: 17, letterSpacing: '.3em', color: COL.glow }}>DEBUT</div>
                  <div style={{ fontFamily: F.pop, fontWeight: 200, fontSize: 50 }}>2023.12.06</div>
                </div>
              </div>
              {/* 应援棒的星每拍闪 */}
              {!CLIPS.poster && <Star x={STICK.x} y={STICK.y} r={40 + 22 * b} holo glow={10 + 18 * b} opacity={0.5 + 0.5 * b} />}
              {/* 撕线处的纸纤维亮边 */}
              <div style={{ position: 'absolute', left: 0, top: MAIN - 2, width: TW, height: 2, background: '#fff', opacity: 0.6 * Math.exp(-Math.max(0, tear) / 0.15) * (tear > 0 ? 1 : 0) }} />
            </div>
            {/* ===== 副券（会被撕下） ===== */}
            <div style={{ position: 'absolute', left: 0, top: MAIN, width: TW, height: STUB, transformOrigin: '100% 0%', transform: `translate(${stubX}px, ${stubY}px) rotate(${stubR}deg)`, opacity: 1 - clamp01((fall - 0.6) / 0.4) }}>
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #F4F1FF, #E6E3F7)', ...STUB_MASK }}>
                <div style={{ position: 'absolute', left: 60, top: 30, fontFamily: F.mono, fontSize: 15, letterSpacing: '.3em', color: '#5A5E92' }}>副券 · STUB · 撕下无效</div>
                <div style={{ position: 'absolute', left: 60, top: 62, display: 'flex', gap: 44, alignItems: 'baseline', color: COL.ink, whiteSpace: 'nowrap' }}>
                  <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: '.16em' }}>SEAT <b style={{ fontFamily: F.pop, fontWeight: 900, fontSize: 40 }}>A-02</b></span>
                  <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: '.16em' }}>ROW <b style={{ fontFamily: F.pop, fontWeight: 900, fontSize: 40 }}>∞</b></span>
                  <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: '.16em' }}>GATE <b style={{ fontFamily: F.pop, fontWeight: 900, fontSize: 40 }}>✦</b></span>
                  <span style={{ fontFamily: F.zh, fontWeight: 300, fontSize: 24 }}>粉丝专区</span>
                </div>
                <Barcode x={1060} y={40} w={420} h={64} seed={77} color={COL.ink} />
                <div style={{ position: 'absolute', left: 1060, top: 112, fontFamily: F.mono, fontSize: 14, color: '#5A5E92', letterSpacing: '.2em' }}>GOOGLE DEEPMIND PRESENTS · 000002</div>
                {/* 已检票 印章 */}
                <div style={{ position: 'absolute', left: 760, top: 26, transform: `rotate(-9deg) scale(${lerp(2.4, 1, sCheck)})`, opacity: clamp01(sCheck * 2) * 0.9, border: `5px solid ${COL.hot}`, borderRadius: 12, padding: '4px 22px', color: COL.hot, display: 'flex', alignItems: 'baseline', gap: 12 }}>
                  <span style={{ fontFamily: F.zh, fontWeight: 900, fontSize: 46 }}>已检票</span>
                  <span style={{ fontFamily: F.pop, fontWeight: 800, fontSize: 22 }}>CHECKED</span>
                </div>
              </div>
            </div>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
      {/* 熄灯后：唯一的星光往上漂 */}
      {t >= T.BASS_OUT && (
        <>
          <Star x={lerp(1060, 960, EZ.inOut(prog(t, T.BASS_OUT, T.SPOT - T.BASS_OUT)))} y={lerp(380, 210, EZ.inOut(prog(t, T.BASS_OUT, T.SPOT - T.BASS_OUT)))} r={lerp(44, 22, off)} holo glow={18} opacity={off} rot={t * 90} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 560, textAlign: 'center', fontFamily: F.zh, fontWeight: 300, fontSize: 24, letterSpacing: '.6em', color: 'rgba(195,203,255,.8)', opacity: clamp01((t - T.BASS_OUT - 0.08) / 0.1) }}>
            场灯熄灭
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

// ---------------- 二 · 追光 ----------------
// 2.95 灯砸亮：先是静态远景（舞台、光柱、地板星），半拍后 3.19 切到她挥手说话的中景（H3 片段）；
// 人声从灯亮就开始（J-cut），片段时间 = SPOT_C0 + (t − T.SPOT)。
const GIRL = { x: 835 * PX, y: 560 * PX };
const FLOOR = { x: 835 * PX, y: 770 * PX };
export const STAGE_FLOOR = FLOOR;
/** 画面：中景片段 0.41 s 开口；人声：远景片段 0.34 s 开口、从 0.30 s 起放 → 两者对齐差 0.07 s */
export const SPOT_C0 = 0.37;
export const VOICE_C0 = 0.3;
export const SPOT_CUT = T.SPOT + BEAT / 2; // 3.19 远景 → 中景
/** 中景里她发饰星的大致位置（转场用） */
export const MID_STAR = { x: 690 * PX, y: 215 * PX };

export const SegSpot: React.FC<{ t: number }> = ({ t }) => {
  const k = t - T.SPOT;
  const on = EZ.out(prog(t, T.SPOT, 0.1));
  const b = beatEnv(t, 0.14);
  const flick = k < 0.2 ? (Math.floor(k * 30) % 2 === 0 ? 1 : 0.4) : 1; // 灯亮瞬间的两下闪
  const days = Math.round(lerp(0, 1096, EZ.out(prog(t, SPOT_CUT + 0.2, 1.0))));
  const wide = t < SPOT_CUT;
  // 远景：轻推；中景：慢推
  const Sw = lerp(1.12, 1.2, EZ.out(prog(t, T.SPOT, SPOT_CUT - T.SPOT)));
  const cyw = Math.min(GIRL.y - 60, 950 - 540 / Sw);
  const Sm = lerp(1.0, 1.06, EZ.inOut(prog(t, SPOT_CUT, T.CHAT - SPOT_CUT)));
  const floor = { x: 960 + (FLOOR.x - 960) * Sw, y: 540 + (FLOOR.y - cyw) * Sw };
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ opacity: on * flick, overflow: 'hidden' }}>
        {wide ? (
          <>
            <Plate src="stage.png" S={Sw} cx={960} cy={cyw} filter={`brightness(${1 + 0.35 * Math.exp(-k / 0.12)}) contrast(1.05)`} />
            <Star x={floor.x} y={floor.y} r={160 * Sw} glow={30} opacity={0.45} fill={COL.glow} />
          </>
        ) : (
          <div style={{ position: 'absolute', inset: 0, transformOrigin: '42% 30%', transform: `scale(${Sm})` }}>
            <Clip name="stage" plate="stage_mid.png" t0={T.SPOT} c0={SPOT_C0} style={{ filter: `brightness(${1 + 0.06 * b}) contrast(1.04)` }} />
          </div>
        )}
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 18% 70% at 45% 20%, rgba(210,215,255,${0.08 + 0.06 * b}), transparent 70%)`, mixBlendMode: 'screen' }} />
      </AbsoluteFill>
      {/* 切中景那一下的白闪 */}
      <AbsoluteFill style={{ background: '#fff', opacity: t >= SPOT_CUT ? 0.25 * Math.exp(-(t - SPOT_CUT) / 0.06) : 0 }} />
      {!wide && (
        <div style={{ position: 'absolute', right: 110, bottom: 130, textAlign: 'right', color: '#fff', opacity: clamp01((t - SPOT_CUT - 0.15) / 0.15) }}>
          <div style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: '.3em', color: COL.glow }}>SINCE DEBUT · 2023.12.06</div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: 16 }}>
            <span style={{ fontFamily: F.pop, fontWeight: 900, fontSize: 120, lineHeight: 1, fontVariantNumeric: 'tabular-nums', textShadow: '0 6px 30px rgba(5,6,20,.7)' }}>{days.toLocaleString('en-US')}</span>
            <span style={{ fontFamily: F.pop, fontWeight: 100, fontSize: 54 }}>days on stage</span>
          </div>
        </div>
      )}
      <BubbleView t={t} b={{ at: SPOT_CUT + 0.04, text: '大家好～我是 Gemini！', x: 1360, y: 360, who: 'her', name: 'GEMINI ✦', size: 54 }} />
      <BubbleView t={t} b={{ at: SPOT_CUT + 2 * BEAT, text: '今天也会认真回答大家的每一个问题喵 ✦', x: 1400, y: 500, who: 'her', size: 30, tone: 'white', tail: 'l' }} />
      <BubbleView t={t} b={{ at: SPOT_CUT + 2.5 * BEAT, text: '啊啊啊啊 出来了！！', x: 1500, y: 640, who: 'fan', name: 'fan_0812', size: 32, rot: -3 }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 55%, transparent 50%, rgba(0,0,0,.5) 100%)', opacity: 0.8 + 0.2 * noise(t, 2) }} />
    </AbsoluteFill>
  );
};

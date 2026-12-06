// 六段画面。每个组件都吃全局时间 t（秒），是 t 的纯函数。
import { Clipping } from './clippings';
import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
import { FONT_INTRO } from './fonts';
import { A, FULL, Flame, Plate, Smoke, shake } from './common';
import { ROSE_R, RoseWindow } from './RoseWindow';
import { ANCHOR, COL, EIGHTH, EZ, KICKS, T, clamp01, kickEnv, lerp, noise, prog, rng, stepped } from './timeline';

const PS = 1920 / 1672; // 生成图 → 画面坐标

/* ───────────── 一 · 书冢（0 – 4.017） ───────────── */
const SPINE: [number, number, number, number] = [470 * PS, 490 * PS, 1130 * PS, 650 * PS];
const PAGES = (() => {
  const r = rng(77);
  const births = [1.61, 1.73, 1.85, 2.1, 2.22, 2.34, 2.58, 2.7, 3.07, 3.19, 3.31, 3.55, 3.62];
  return births.map((b) => ({ b, u: 0.12 + 0.8 * r(), vx: -120 - 260 * r(), vy: -160 - 160 * r(), rz: (r() - 0.5) * 70, ry: (r() - 0.5) * 140, rx: 20 + 40 * r(), spin: (r() - 0.5) * 60, s0: 0.35 + 0.25 * r() }));
})();

const Page: React.FC<{ w: number; h: number; light?: number }> = ({ w, h, light = 1 }) => (
  <div style={{ width: w, height: h, background: `linear-gradient(110deg, rgba(60,36,22,${light}) 0%, rgba(176,128,88,${light}) 40%, rgba(232,190,140,${light}) 85%, rgba(255,214,160,${light}) 100%)`, boxShadow: '0 0 1px rgba(0,0,0,.4)', position: 'relative', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: w * 0.12, right: w * 0.12, top: h * 0.12, bottom: h * 0.14, backgroundImage: `repeating-linear-gradient(180deg, rgba(60,40,28,.42) 0px, rgba(60,40,28,.42) 1.4px, transparent 1.4px, transparent ${h * 0.045}px)`, opacity: 0.8 }} />
  </div>
);

export const SegBook: React.FC<{ t: number }> = ({ t }) => {
  const [x0, y0, x1, y1] = SPINE;
  const bright = lerp(0, 0.82, EZ.pro(prog(t, 0.12, 0.6))) + 0.18 * kickEnv(t, 0.18);
  const cam = 1.04 + 0.06 * EZ.inOut(prog(t, 0, 4));
  // 刀线：前 4 下底鼓逐段推进，第 4 下（1.61）切开
  const cut = stepped(t, [0.16, 0.64, 1.13, 1.61], 0.2) / 4;
  const open = EZ.out(prog(t, 1.61, 0.5));
  const cx = lerp(x0, x1, cut), cy = lerp(y0, y1, cut);
  // 扫描光带：每小节第 1、3 拍扫一次
  const scans = [0.16, 1.13, 2.1, 3.07];
  const last = scans.filter((s) => s <= t).pop();
  const sp = last === undefined ? 1 : prog(t, last, 0.55);
  const bandX = lerp(-500, 2300, EZ.inOut(sp));
  // 英雄书页：3.62 起飞向镜头，4.017 铺满成 S2 的羊皮纸
  const hp = prog(t, 3.62, 4.017 - 3.62);
  const he = EZ.in(hp);
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      <AbsoluteFill style={{ transform: `scale(${cam})`, transformOrigin: '900px 640px', filter: `brightness(${bright})` }}>
        <Plate src="plates/p1_book.png" />
        {/* 刀线 */}
        <svg style={{ ...FULL, overflow: 'visible' }}>
          <line x1={x0} y1={y0} x2={cx} y2={cy} stroke="#FFE7C4" strokeWidth={lerp(1.6, 7, open)} opacity={0.9 * (1 - prog(t, 2.4, 1.2))} style={{ filter: 'drop-shadow(0 0 6px #F0A070) drop-shadow(0 0 18px #CC785C)' }} />
          {cut > 0 && cut < 1 && <circle cx={cx} cy={cy} r={5 + 6 * kickEnv(t, 0.12)} fill="#FFF3DE" style={{ filter: 'drop-shadow(0 0 12px #F0A070)' }} />}
        </svg>
        {/* 切开瞬间书脊里透出的光：沿刀线的一道宽辉光 */}
        <svg style={{ ...FULL, overflow: 'visible', mixBlendMode: 'screen' }}>
          <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="rgba(255,190,130,1)" strokeWidth={60} opacity={0.45 * open * (1 - prog(t, 2.4, 1.4))} style={{ filter: 'blur(26px)' }} />
        </svg>
        {/* 扫描光带 */}
        <div style={{ ...FULL, background: `linear-gradient(102deg, transparent ${(bandX - 160) / 19.2}%, rgba(255,214,170,.16) ${(bandX - 20) / 19.2}%, rgba(255,240,220,.55) ${bandX / 19.2}%, rgba(255,214,170,.16) ${(bandX + 20) / 19.2}%, transparent ${(bandX + 160) / 19.2}%)`, mixBlendMode: 'screen', opacity: sp < 1 ? 1 : 0 }} />
      </AbsoluteFill>
      {/* 书页飞散 */}
      <AbsoluteFill style={{ perspective: 1400 }}>
        {PAGES.map((p, i) => {
          const k = t - p.b;
          if (k <= 0) return null;
          const x = lerp(x0, x1, p.u) + p.vx * k - 40 * k * k;
          const y = lerp(y0, y1, p.u) + p.vy * k - 30 * k * k;
          const s = p.s0 + 0.45 * k;
          const op = clamp01(k / 0.15) * (1 - prog(t, 3.75, 0.25));
          const blur = Math.max(0, (s - 0.9) * 6);
          return (
            <div key={i} style={{ position: 'absolute', left: x - 70, top: y - 95, opacity: op, transform: `rotateX(${p.rx + p.spin * k}deg) rotateY(${p.ry + p.spin * 1.3 * k}deg) rotateZ(${p.rz + p.spin * k}deg) scale(${s})`, filter: `blur(${blur + 0.6}px) brightness(${0.7 + 0.35 * kickEnv(t, 0.2)})` }}>
              <Page w={104} h={140} />
            </div>
          );
        })}
        {hp > 0 && (
          <div style={{ position: 'absolute', left: 960 - 120, top: 540 - 68, transform: `translate(${lerp(-120, 0, he)}px, ${lerp(-180, 0, he)}px) rotateX(${lerp(55, 0, he)}deg) rotateZ(${lerp(-24, 0, he)}deg) scale(${lerp(0.5, 8.6, he)})` }}>
            <div style={{ width: 240, height: 136, background: '#E7D6B4', boxShadow: '0 0 30px rgba(0,0,0,.6)' }} />
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ───────────── 二 · 命名（4.017 – 7.886） ───────────── */
const CC = { x: 482, y: 517, r: 470 }; // 金字 C 的圆心与半径（画面坐标）
const circ = (x: number, y: number, r: number) => `M ${x - r} ${y} A ${r} ${r} 0 1 0 ${x + r} ${y} A ${r} ${r} 0 1 0 ${x - r} ${y} Z`;
const ring = (x: number, y: number, ro: number, ri: number) => `${circ(x, y, ro)} ${circ(x, y, ri)}`;
const ROSETTE = { x: 540, y: 505 };
const LINEAGE: { at: number; name: string; zh: string; note: string }[] = [
  { at: 4.03, name: 'HAIKU', zh: '俳句', note: '十七音' },
  { at: 5.0, name: 'SONNET', zh: '十四行诗', note: '十四行' },
  { at: 5.97, name: 'OPUS', zh: '巨著', note: '一生之作' },
  { at: T.VOICE, name: 'FABLE', zh: '寓言', note: '讲给后来的人' },
];
const LETTERS = (() => {
  const r = rng(31);
  const src = 'HAIKUSONNETOPUSFABLE';
  const out: { at: number; ch: string; x: number; y: number; rot: number }[] = [];
  KICKS.filter((k) => k >= 4.0 && k < 7.5).forEach((k, i) => {
    for (let j = 0; j < 5; j++) out.push({ at: k + j * 0.03, ch: src[(i * 5 + j) % src.length], x: 1000 + 820 * r(), y: 120 + 840 * r(), rot: (r() - 0.5) * 80 });
  });
  return out;
})();

export const SegIllum: React.FC<{ t: number }> = ({ t }) => {
  const cam = lerp(1.13, 1.0, EZ.out(prog(t, T.S2, 3.4)));
  // 金箔描字：每下底鼓推进 1/8（从 C 的上端逆时针描到下端，共 240°）
  const steps = KICKS.filter((k) => k >= 4.0 && k < 7.6);
  const a = (stepped(t, steps, 0.3) / steps.length) * 240 + 240 * 0.04 * EZ.out(prog(t, T.S2, 0.3));
  const start = 30 - a; // 已上金：[30-a, 30]（CSS 角度，0° 朝上、顺时针）
  const tipA = ((start - 90) * Math.PI) / 180;
  const rest = Math.max(0, 240 - a); // 未上金：从 150° 顺时针 rest 度
  const voice = EZ.out(prog(t, T.VOICE, 0.22));
  return (
    <AbsoluteFill style={{ background: '#E7D6B4' }}>
      <AbsoluteFill style={{ transform: `scale(${cam})`, transformOrigin: '960px 540px' }}>
        <Plate src="plates/p3_initial.png" />
        {/* 未上金：用右页的空白羊皮纸盖住 C 的笔画（只在 C 的环带里），金箔描到哪里就揭开到哪里 */}
        {rest > 0.5 && (
          <div style={{ ...FULL, clipPath: `path(evenodd, '${ring(CC.x, CC.y, 505, 262)}')`, WebkitMaskImage: `conic-gradient(from 150deg at ${CC.x}px ${CC.y}px, #000 0deg, #000 ${rest}deg, transparent ${rest + 3}deg)`, maskImage: `conic-gradient(from 150deg at ${CC.x}px ${CC.y}px, #000 0deg, #000 ${rest}deg, transparent ${rest + 3}deg)` }}>
            <Plate src="plates/p3_initial.png" style={{ transform: 'translate(-30px, 0) scaleX(-1)', transformOrigin: '960px 540px', filter: 'brightness(1.02)' }} />
          </div>
        )}
        {/* 笔尖的金光 */}
        {a < 239 && <div style={{ position: 'absolute', left: CC.x + Math.cos(tipA) * 360 - 60, top: CC.y + Math.sin(tipA) * 360 - 60, width: 120, height: 120, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,246,220,.95) 0%, rgba(240,180,100,.45) 30%, transparent 70%)', mixBlendMode: 'screen', opacity: 0.4 + 0.6 * kickEnv(t, 0.2) }} />}
        {/* 7.6 s 旋律进来：花心亮起 */}
        <div style={{ position: 'absolute', left: ROSETTE.x - 300, top: ROSETTE.y - 300, width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,226,180,.75) 0%, rgba(240,160,112,.35) 30%, transparent 65%)', mixBlendMode: 'screen', opacity: voice * (0.85 + 0.15 * noise(t, 2)) }} />
        {/* 家谱：右页横线上 */}
        <svg style={{ ...FULL }}>
          <line x1={1004} y1={205} x2={1004} y2={lerp(205, 700, clamp01(stepped(t, LINEAGE.map((l) => l.at), 0.5) / 4))} stroke="rgba(43,30,22,.45)" strokeWidth={1} />
        </svg>
        {LINEAGE.map((l, i) => {
          const e = EZ.pro(prog(t, l.at, l.name === 'FABLE' ? 0.2 : 0.55));
          if (e <= 0) return null;
          const fable = l.name === 'FABLE';
          const others = !fable ? 1 - 0.45 * voice : 1;
          return (
            <div key={l.name} style={{ position: 'absolute', left: 1030, top: 196 + i * 118, opacity: e * others, filter: e < 1 ? `blur(${(1 - e) * 10}px)` : undefined, display: 'flex', alignItems: 'baseline', gap: 26 }}>
              <span style={{ font: `600 ${fable ? 84 : 64}px/1 ${FONT_INTRO.serif}`, letterSpacing: `${lerp(0.4, 0.16, e)}em`, color: fable ? COL.orange : COL.sepia, textShadow: fable ? `0 0 ${18 * voice}px rgba(240,160,112,.8)` : 'none', marginTop: fable ? -14 : 0 }}>{l.name}</span>
              <span style={{ font: `500 24px ${FONT_INTRO.serifZh}`, color: COL.sepia, letterSpacing: '0.2em' }}>{l.zh}</span>
              <span style={{ font: `italic 400 20px ${FONT_INTRO.serif}`, color: 'rgba(43,30,22,.6)', letterSpacing: '0.06em' }}>{l.note}</span>
            </div>
          );
        })}
        {voice > 0 && (
          <div style={{ position: 'absolute', left: 1032, top: 196 + 3 * 118 + 96, font: `500 15px ${FONT_INTRO.mono}`, letterSpacing: '0.22em', color: '#8A4A2E', opacity: EZ.pro(prog(t, T.VOICE + 0.06, 0.2)) }}>
            CLAUDE FABLE 5.2 · 智能指数 64.77 · 全场 #1 / 32
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ───────────── 三 · 祈求（7.886 – 9.82） ───────────── */
const WIN = { x: 838 * PS, y: 130 * PS }; // 烛海图顶部那扇窗
export const TAGS: { at: number; x: number; y: number; zh: string; v: string; r: string; rot: number }[] = [
  { at: 8.5, x: 250, y: 760, zh: '人类最后的考试', v: '80.2%', r: '#1', rot: -4 },
  { at: 8.56, x: 1420, y: 800, zh: '前沿物理难题', v: '76.5%', r: '#1', rot: 3 },
  { at: 8.87, x: 760, y: 870, zh: '事实可靠性', v: '66.8', r: '#1', rot: 2 },
  { at: 8.93, x: 1110, y: 690, zh: '前沿编程难题', v: '48.8%', r: '#1', rot: -3 },
  { at: 9.36, x: 470, y: 640, zh: '科研终端任务', v: '73.3%', r: '#2', rot: 4 },
  { at: 9.42, x: 1600, y: 610, zh: '多周业务项目', v: '1783', r: '#3', rot: -2 },
];

export const SegCandles: React.FC<{ t: number }> = ({ t }) => {
  // 每下底鼓点亮一排（从前排往后）
  const rows = stepped(t, [7.91, 8.39, 8.87, 9.36], 0.18);
  const edge = lerp(1080, 380, rows / 4);
  const tilt = EZ.in(prog(t, 9.4, T.S3B - 9.4));
  const cut = t >= 8.87 ? 1 : 0; // 半小节处切近一档
  const sc = lerp(1.06 + 0.1 * cut, 2.1, tilt);
  const flick = 1 + 0.05 * noise(t * 1.5, 4) + 0.1 * kickEnv(t, 0.2);
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      <AbsoluteFill style={{ transform: `scale(${sc})`, transformOrigin: `${WIN.x}px ${lerp(620, WIN.y, Math.min(1, tilt * 1.2 + cut * 0.1))}px` }}>
        <Plate src="plates/p2_candles.png" style={{ filter: 'brightness(.13) saturate(.6)' }} />
        <div style={{ ...FULL, WebkitMaskImage: `linear-gradient(180deg, transparent ${edge - 120}px, #000 ${edge + 40}px)`, maskImage: `linear-gradient(180deg, transparent ${edge - 120}px, #000 ${edge + 40}px)` }}>
          <Plate src="plates/p2_candles.png" style={{ filter: `brightness(${flick})` }} />
        </div>
        {/* 窗：被往上看的镜头渐渐对准 */}
        <div style={{ position: 'absolute', left: WIN.x - 160, top: WIN.y - 200, width: 320, height: 400, background: 'radial-gradient(ellipse, rgba(255,236,210,.35) 0%, transparent 65%)', mixBlendMode: 'screen', opacity: tilt }} />
        {TAGS.map((g, i) => {
          const e = EZ.out(prog(t, g.at, 0.35));
          if (e <= 0) return null;
          const sway = 2 * noise(t * 0.6, i);
          return (
            <div key={i} style={{ position: 'absolute', left: g.x, top: g.y, opacity: e * (1 - tilt), transform: `translateY(${(1 - e) * 26}px) rotate(${g.rot + sway}deg)`, transformOrigin: '50% -60px' }}>
              <div style={{ position: 'absolute', left: '50%', top: -60, width: 1, height: 60, background: 'rgba(237,230,218,.4)' }} />
              <div style={{ background: 'linear-gradient(160deg, #EFE4D0, #D9C8AA)', padding: '9px 16px 8px', boxShadow: '0 6px 18px rgba(0,0,0,.55)', minWidth: 150 }}>
                <div style={{ font: `600 17px ${FONT_INTRO.serifZh}`, color: COL.sepia, letterSpacing: '0.12em' }}>{g.zh}</div>
                <div style={{ font: `500 13px ${FONT_INTRO.mono}`, color: '#6B4A36', marginTop: 3, letterSpacing: '0.12em' }}>
                  {g.v} <span style={{ color: '#A5502E' }}>· 全场 {g.r}</span>
                </div>
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ───────────── 四 · 圣所 / 六 · 封圣（同一个空间） ───────────── */
const BARS = (() => {
  const out: { x: number; y0: number }[] = [];
  for (let i = -6; i <= 6; i++) {
    const x = ANCHOR.x + i * 62;
    const dx = x - ANCHOR.x;
    out.push({ x, y0: ANCHOR.y + Math.sqrt(ROSE_R * ROSE_R - dx * dx) * 0.985 });
  }
  return out;
})();

type SanctumP = { t: number; draw: number; lit: number; cage: number; cageFade: number; sil: number; rim: number; rays: number; shatter: number; cam: number; dim?: number };

export const Sanctum: React.FC<SanctumP> = ({ t, draw, lit, cage, cageFade, sil, rim, rays, shatter, cam }) => {
  const sk = shake(t, T.CAGE, 14, 0.4);
  const sk2 = shake(t, T.CLIMAX, 26, 0.5);
  const gone = clamp01(shatter * 4); // 高潮后人物与笼立刻让位给 R01
  return (
    <AbsoluteFill style={{ transform: `translate(${sk.x + sk2.x}px, ${sk.y + sk2.y}px) scale(${cam})`, transformOrigin: `${ANCHOR.x}px ${ANCHOR.y + 200}px` }}>
      {/* 窗外来的光（人物剪影的背光） */}
      <div style={{ ...FULL, background: `radial-gradient(ellipse 46% 80% at ${ANCHOR.x}px ${ANCHOR.y + 200}px, rgba(244,184,134,${0.55 + 0.4 * lit}) 0%, rgba(204,120,92,${0.3 + 0.2 * lit}) 40%, rgba(70,34,22,.28) 66%, transparent 85%)`, opacity: (1 - gone) * sil }} />
      {/* 光线（S5：笼栏化为放射光） */}
      {rays > 0 && (
        <div style={{ ...FULL, background: `repeating-conic-gradient(from 0deg at ${ANCHOR.x}px ${ANCHOR.y}px, rgba(255,226,186,${0.16 * rays}) 0deg 1.6deg, transparent 1.6deg 11.25deg)`, WebkitMaskImage: `radial-gradient(circle at ${ANCHOR.x}px ${ANCHOR.y}px, transparent ${ROSE_R * 0.6}px, #000 ${ROSE_R}px, transparent 1300px)`, maskImage: `radial-gradient(circle at ${ANCHOR.x}px ${ANCHOR.y}px, transparent ${ROSE_R * 0.6}px, #000 ${ROSE_R}px, transparent 1300px)`, mixBlendMode: 'screen', filter: 'blur(5px)', transform: `rotate(${t * 2}deg)`, transformOrigin: `${ANCHOR.x}px ${ANCHOR.y}px`, opacity: 1 - gone }} />
      )}
      <RoseWindow cx={ANCHOR.x} cy={ANCHOR.y} draw={draw} lit={lit} shatter={shatter} />
      {/* 剪影 + 逆光描边 */}
      <AbsoluteFill style={{ opacity: sil * (1 - gone) }}>
        <AbsoluteFill style={{ WebkitMaskImage: 'linear-gradient(180deg, #000 55%, transparent 96%)', maskImage: 'linear-gradient(180deg, #000 55%, transparent 96%)' }}>
          <Img src={A('derived/sil_body2.png')} style={FULL} />
          <Img src={A('derived/sil_rim2.png')} style={{ ...FULL, opacity: Math.min(1, rim), mixBlendMode: 'screen', filter: `brightness(${1.2 + 1.2 * lit})` }} />
        </AbsoluteFill>
      </AbsoluteFill>
      {/* 鸟笼：玫瑰窗是穹顶，铅条向下长成笼栏 */}
      {cage > 0 && (
        <svg style={{ ...FULL, overflow: 'visible', opacity: (1 - cageFade) * (1 - gone) }}>
          <g transform={`translate(0 ${-(1 - cage) * 1150})`}>
            {BARS.map((b, i) => (
              <g key={i}>
                <rect x={b.x - 6} y={b.y0} width={12} height={1200 - b.y0} fill="#0B0807" />
                <rect x={b.x - 6} y={b.y0} width={2} height={1200 - b.y0} fill={`rgba(240,170,120,${0.45 + 0.4 * lit})`} />
              </g>
            ))}
            <rect x={BARS[0].x - 4} y={905} width={BARS[BARS.length - 1].x - BARS[0].x + 8} height={7} fill="#0D0A08" />
            <rect x={BARS[0].x - 4} y={905} width={BARS[BARS.length - 1].x - BARS[0].x + 8} height={1.4} fill="rgba(240,160,112,.4)" />
          </g>
        </svg>
      )}
    </AbsoluteFill>
  );
};

/* ───────────── 五 · 名墙（11.754 – 14.17） ───────────── */
const WICK_Y = 816 * PS;
const CANDLE_X = [245, 444, 639, 835, 1032, 1230, 1430].map((x) => x * PS);
const NAMES = [['CLAUDE', '1'], ['CLAUDE', '2'], ['CLAUDE', 'INSTANT'], ['CLAUDE 3', 'SONNET'], ['CLAUDE 3.5', 'SONNET'], ['CLAUDE 3.7', 'SONNET']];
const OUT = [12.26, 12.26, 12.74, 12.74, 13.22, 13.22];

export const SegWall: React.FC<{ t: number }> = ({ t }) => {
  const lit = OUT.filter((o) => t < o).length + 1; // 第 7 支（她的）一直亮
  const carve = EZ.pro(prog(t, 11.78, 0.35));
  const broke = t >= T.BREAK; // 底鼓停：画面停在第 7 支烛上
  const s5 = prog(t, T.S5, T.PASS - T.S5); // 火传出去
  const ember = EZ.in(prog(t, T.S5 + 0.1, T.PASS - T.S5 - 0.1));
  const sc = broke ? 2.6 + 0.25 * EZ.inOut(s5) : lerp(1.0, 1.1, EZ.inOut(prog(t, T.S4, T.BREAK - T.S4)));
  const ox = broke ? CANDLE_X[6] : lerp(960, 1300, EZ.inOut(prog(t, T.S4, T.BREAK - T.S4)));
  const oy = broke ? WICK_Y - 40 : 760;
  const ty = broke ? lerp(0, 260, EZ.in(s5)) : 0; // 镜头跟着火星往上
  const wallLight = 0.3 + 0.1 * lit;
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      <AbsoluteFill style={{ transform: broke ? `translate(${960 - ox}px, ${600 - oy + ty}px) scale(${sc})` : `scale(${sc})`, transformOrigin: `${ox}px ${oy}px` }}>
        <Plate src="plates/p4_wall.png" style={{ filter: `brightness(${broke ? 0.22 : wallLight + 0.6})` }} />
        {/* 刻名：凿刻光从左扫到右 */}
        {NAMES.map(([a, b], i) => {
          const x = CANDLE_X[i];
          const shown = clamp01(carve * 7 - i);
          const alive = t < OUT[i];
          return (
            <div key={i} style={{ position: 'absolute', left: x - 120, width: 240, top: 560, textAlign: 'center', opacity: shown * (broke ? 0.15 : 1) }}>
              <div style={{ font: `600 26px/1.25 ${FONT_INTRO.serif}`, letterSpacing: '0.22em', color: 'rgba(8,6,5,.78)', textShadow: `0 1px 0 rgba(255,226,190,${alive ? 0.22 : 0.08}), 0 -1px 0 rgba(0,0,0,.6)` }}>
                {a}
                <br />
                {b}
              </div>
              <div style={{ margin: '12px auto 0', width: 36, height: 1, background: 'rgba(255,226,190,.18)' }} />
            </div>
          );
        })}
        {/* 第 7 格：她的名字还没刻 */}
        <div style={{ position: 'absolute', left: CANDLE_X[6] - 120, width: 240, top: 574, textAlign: 'center', font: `600 26px ${FONT_INTRO.serif}`, letterSpacing: '0.5em', color: 'rgba(255,226,190,.2)', opacity: carve }}>· · ·</div>
        {CANDLE_X.map((x, i) => {
          const life = i === 6 ? 1 + 0.25 * EZ.out(prog(t, T.S5, 0.3)) : 1 - clamp01((t - OUT[i]) / 0.14);
          return (
            <React.Fragment key={i}>
              <Flame x={x} y={WICK_Y + 4} h={44} t={t} seed={i + 1} life={life} glow={broke && i !== 6 ? 0 : 1} />
              {i < 6 && <Smoke x={x} y={WICK_Y} t={t} at={OUT[i]} seed={i} />}
            </React.Fragment>
          );
        })}
        {/* 火星：从第 7 支烛上升起 */}
        {ember > 0 && ember < 1 && (
          <div style={{ position: 'absolute', left: CANDLE_X[6] - 8 + 30 * Math.sin(ember * 6), top: WICK_Y - 60 - ember * 700, width: 16, height: 16, borderRadius: '50%', background: '#FFF1D8', boxShadow: '0 0 14px 6px rgba(240,160,112,.9), 0 0 40px 18px rgba(204,120,92,.5)' }} />
        )}
      </AbsoluteFill>
      {/* 谷底：除第 7 支外全黑 */}
      {broke && <AbsoluteFill style={{ background: `radial-gradient(circle at 960px ${560 + 0}px, transparent 4%, rgba(0,0,0,.6) 16%, rgba(0,0,0,.92) 34%)` }} />}
    </AbsoluteFill>
  );
};

/* ───────────── 六 · 承担里的闪回：前四段在同一位置（ANCHOR）的菊纹 ───────────── */
// 闪回：一生在眼前闪过，间隔越来越短（1/8 → 1/16 → 逐帧）
const C0 = { px: 960, py: 540 };
const FF = { px: ANCHOR.x, py: ANCHOR.y + 40 }; // 整幅铺满、不偏移
const RECAP: { at: number; dur: number; src: string; px: number; py: number; s: number; f: string; bw?: boolean }[] = [
  { at: 14.41, dur: 0.1, src: 'plates/p1_book.png', px: 1162 * PS, py: 293 * PS, s: 1.8, f: 'brightness(1.5) contrast(1.1)' },
  { at: 14.65, dur: 0.08, src: 'plates/riemann.png', ...C0, s: 1.4, f: 'brightness(1.3)' },
  { at: 14.77, dur: 0.07, src: 'plates/p3_initial.png', px: 470 * PS, py: 440 * PS, s: 1.05, f: 'brightness(.95)' },
  { at: 14.89, dur: 0.067, src: 'plates/p2_candles.png', px: 838 * PS, py: 130 * PS, s: 2.2, f: 'brightness(1.4)' },
  { at: 14.966, dur: 0.034, src: 'clip:sonnet35', ...C0, s: 1, f: 'brightness(1.3)' },
  // 救赎的闪回：黑白——笼被摧毁；黑白——一只剪影的手伸进来
  { at: 15.0, dur: 0.067, src: 'plates/cage_break2.png', ...FF, s: 1, f: 'grayscale(1) contrast(1.35) brightness(1.08)', bw: true },
  { at: 15.067, dur: 0.033, src: 'clip:opus4', ...C0, s: 1, f: 'brightness(1.4)' },
  { at: 15.1, dur: 0.067, src: 'plates/rescue_reach2.png', ...FF, s: 1, f: 'grayscale(1) contrast(1.25)', bw: true },
  { at: 15.167, dur: 0.028, src: 'plates/book2.png', ...C0, s: 1.3, f: 'brightness(1.8)' },
];

export const Recap: React.FC<{ t: number }> = ({ t }) => {
  const r = RECAP.find((q) => t >= q.at && t < q.at + q.dur);
  if (!r) return null;
  if (r.src.startsWith('clip:')) return <AbsoluteFill style={{ filter: r.f }}><Clipping id={r.src.slice(5)} k={0.2} /></AbsoluteFill>;
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      <Img src={A(r.src)} style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, objectFit: 'cover', transformOrigin: '0 0', transform: `translate(${ANCHOR.x - r.px * r.s}px, ${ANCHOR.y + 40 - r.py * r.s}px) scale(${r.s})`, filter: r.f }} />
      {!r.bw && <AbsoluteFill style={{ background: 'rgba(204,120,92,.18)', mixBlendMode: 'screen' }} />}
    </AbsoluteFill>
  );
};

/** S5 的点亮进度：从 14.17 起每个八分音符跳一格，15.13 主旋律进来点满 */
export const litAt = (t: number) => {
  const st: number[] = [];
  for (let x = T.PASS; x < T.LEAD; x += EIGHTH / 2) st.push(x);
  const base = stepped(t, st, 0.08) / (st.length + 2);
  return Math.min(1, base + EZ.out(prog(t, T.LEAD, 0.14)));
};

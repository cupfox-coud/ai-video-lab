// 封面（B 站 16:9，1920×1080）。素材全部取自正片里的 H3 实拍帧（06_美术资产/11_封面/src），不用片外精修图，免得「封面党」。
// A 谁是第一？  前三名三联：Gemini | Claude | GPT，斜切缝里一道金线
// B 只差0.2分   第二、第三对峙：GPT（左）× Gemini（右），中间巨大的 0.2
// C 凭什么是她？ Claude 玫瑰窗圣女满画幅，金色描边 01
import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { FONT, loadFonts } from '../fonts';
import { FONT_INTRO, loadIntroFonts } from '../intro/fonts';

loadFonts();
loadIntroFonts();

const SRC = (n: string) => staticFile(`assets/11_封面/src/${n}.png`);
const GOLD = '#F6C768', SILVER = '#D5DEE9', BRONZE = '#D9905F';
const GOLD_TXT: React.CSSProperties = { color: '#FFD978', textShadow: '0 0 18px rgba(255,200,90,.85), 0 0 60px rgba(246,170,60,.55), 0 6px 30px rgba(0,0,0,.9)' };

/** 品牌角标：左上 AI群星榜 */
const Brand: React.FC<{ dark?: boolean }> = () => (
  <div style={{ position: 'absolute', left: 64, top: 52, display: 'flex', alignItems: 'baseline', gap: 18, textShadow: '0 2px 18px rgba(0,0,0,.8)' }}>
    <div style={{ font: `600 46px ${FONT_INTRO.serifZh}`, color: '#FFF4DE', letterSpacing: '0.06em' }}>AI群星榜</div>
    <div style={{ font: `500 17px ${FONT.mono}`, color: 'rgba(255,244,222,.75)', letterSpacing: '0.28em' }}>2026 · TOP15</div>
  </div>
);

/** 满画幅放一张帧：让图上的 (fx, fy) 落在画布 (cx, cy)，缩放 s */
const Frame: React.FC<{ src: string; fx: number; fy: number; cx: number; cy: number; s?: number; filter?: string }> = ({ src, fx, fy, cx, cy, s = 1, filter }) => (
  <Img src={src} style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1088, transformOrigin: '0 0', transform: `translate(${cx - fx * s}px, ${cy - fy * s}px) scale(${s})`, filter }} />
);

const Panel: React.FC<{ poly: string; children: React.ReactNode }> = ({ poly, children }) => (
  <AbsoluteFill style={{ clipPath: `polygon(${poly})` }}>{children}</AbsoluteFill>
);

// ───────────── A 谁是第一？ ─────────────
const CoverA: React.FC = () => {
  const K = 70; // 斜切量
  const L = 640, R = 1280; // 两道缝的中点
  return (
    <AbsoluteFill style={{ background: '#05040A' }}>
      <Panel poly={`0 0, ${L + K}px 0, ${L - K}px 1080px, 0 1080px`}>
        <Frame src={SRC('gemini_poster')} fx={1130} fy={330} cx={330} cy={380} s={1.15} filter="saturate(1.1) contrast(1.05)" />
      </Panel>
      <Panel poly={`${L + K}px 0, ${R + K}px 0, ${R - K}px 1080px, ${L - K}px 1080px`}>
        <Frame src={SRC('claude_saint')} fx={960} fy={300} cx={960} cy={330} s={1.12} filter="contrast(1.06) saturate(1.08)" />
      </Panel>
      <Panel poly={`${R + K}px 0, 1920px 0, 1920px 1080px, ${R - K}px 1080px`}>
        <Frame src={SRC('gpt_villain')} fx={960} fy={420} cx={1610} cy={400} s={1.05} filter="contrast(1.08)" />
      </Panel>
      {/* 缝里的光 */}
      <svg width="1920" height="1080" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="seam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF6DE" stopOpacity="1" /><stop offset="0.7" stopColor={GOLD} stopOpacity=".9" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></linearGradient>
          <filter id="glow"><feGaussianBlur stdDeviation="6" /></filter>
        </defs>
        {[L, R].map((x) => (
          <g key={x}>
            <line x1={x + K} y1={0} x2={x - K} y2={1080} stroke="url(#seam)" strokeWidth={10} filter="url(#glow)" opacity={0.9} />
            <line x1={x + K} y1={0} x2={x - K} y2={1080} stroke="url(#seam)" strokeWidth={2.5} />
          </g>
        ))}
      </svg>
      {/* 底部压暗 + 大字 */}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.35) 0%, transparent 18%, transparent 52%, rgba(4,3,8,.88) 82%, rgba(4,3,8,.97) 100%)' }} />
      <Brand />
      {[['GEMINI', 330], ['CLAUDE', 960], ['GPT', 1610]].map(([n, x]) => (
        <div key={n} style={{ position: 'absolute', left: (x as number) - 200, width: 400, top: 640, textAlign: 'center', font: `600 30px ${FONT.cond}`, letterSpacing: '0.42em', color: 'rgba(255,255,255,.9)', textShadow: '0 2px 12px rgba(0,0,0,.9)' }}>
          {n} <span style={{ color: GOLD }}>· ??</span>
        </div>
      ))}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 70, textAlign: 'center', font: `900 210px ${FONT.sans}`, letterSpacing: '0.04em', lineHeight: 1, color: '#fff', textShadow: '0 6px 40px rgba(0,0,0,.9)' }}>
        谁是<span style={GOLD_TXT}>第一</span>？
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 36, textAlign: 'center', font: `500 22px ${FONT.mono}`, letterSpacing: '0.5em', color: 'rgba(255,244,222,.7)' }}>15 家厂商 · 32 个型号 · 数据截至 2026.12.06</div>
    </AbsoluteFill>
  );
};

// ───────────── B 只差 0.2 分 ─────────────
const CoverB: React.FC = () => {
  const K = 110;
  return (
    <AbsoluteFill style={{ background: '#05040A' }}>
      <Panel poly={`0 0, ${960 + K}px 0, ${960 - K}px 1080px, 0 1080px`}>
        <Frame src={SRC('gpt_villain')} fx={960} fy={430} cx={520} cy={470} s={1.15} filter="contrast(1.1) saturate(.9)" />
      </Panel>
      <Panel poly={`${960 + K}px 0, 1920px 0, 1920px 1080px, ${960 - K}px 1080px`}>
        <Frame src={SRC('gemini_poster')} fx={1130} fy={340} cx={1450} cy={430} s={1.2} filter="saturate(1.12) contrast(1.05)" />
      </Panel>
      <svg width="1920" height="1080" style={{ position: 'absolute', inset: 0 }}>
        <filter id="g2"><feGaussianBlur stdDeviation="10" /></filter>
        <line x1={960 + K} y1={0} x2={960 - K} y2={1080} stroke="#FFFFFF" strokeWidth={16} filter="url(#g2)" opacity={0.8} />
        <line x1={960 + K} y1={0} x2={960 - K} y2={1080} stroke="#FFFFFF" strokeWidth={3} />
      </svg>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 34% 46% at 50% 58%, rgba(0,0,0,.72) 0%, rgba(0,0,0,.35) 55%, transparent 100%), linear-gradient(180deg, rgba(0,0,0,.4) 0%, transparent 20%, transparent 70%, rgba(0,0,0,.75) 100%)' }} />
      <Brand />
      {/* 名次标签（金银铜色） */}
      <div style={{ position: 'absolute', left: 70, bottom: 70, font: `400 120px ${FONT.display}`, color: BRONZE, lineHeight: 1, textShadow: '0 4px 24px rgba(0,0,0,.8)' }}>#?<div style={{ font: `600 30px ${FONT.cond}`, letterSpacing: '0.4em', color: '#fff', marginTop: 8 }}>GPT‑6.2</div></div>
      <div style={{ position: 'absolute', right: 70, bottom: 70, textAlign: 'right', font: `400 120px ${FONT.display}`, color: SILVER, lineHeight: 1, textShadow: '0 4px 24px rgba(0,0,0,.8)' }}>#?<div style={{ font: `600 30px ${FONT.cond}`, letterSpacing: '0.4em', color: '#fff', marginTop: 8 }}>GEMINI 4</div></div>
      {/* 中间巨字 */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 210, textAlign: 'center', font: `800 74px ${FONT.sans}`, color: '#fff', letterSpacing: '0.18em', textShadow: '0 4px 24px rgba(0,0,0,.95)' }}>第二和第三</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 290, textAlign: 'center', lineHeight: 1, whiteSpace: 'nowrap' }}>
        <span style={{ font: `900 150px ${FONT.sans}`, color: '#fff', verticalAlign: 'bottom', textShadow: '0 4px 30px rgba(0,0,0,.95)' }}>只差</span>
        <span style={{ font: `400 470px ${FONT.display}`, color: '#fff', letterSpacing: '-0.02em', textShadow: '0 0 40px rgba(255,255,255,.55), 0 0 120px rgba(190,170,255,.45), 0 8px 30px rgba(0,0,0,.8)' }}>0.2</span>
        <span style={{ font: `900 150px ${FONT.sans}`, color: '#fff', verticalAlign: 'bottom', textShadow: '0 4px 30px rgba(0,0,0,.95)' }}>分</span>
      </div>
    </AbsoluteFill>
  );
};

// ───────────── C 凭什么是她？ ─────────────
const CoverC: React.FC = () => (
  <AbsoluteFill style={{ background: '#0A0604' }}>
    <Frame src={SRC('claude_saint')} fx={960} fy={330} cx={1180} cy={420} s={1.18} filter="contrast(1.08) saturate(1.1)" />
    <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(8,4,2,.92) 0%, rgba(8,4,2,.75) 26%, rgba(8,4,2,.1) 52%, transparent 70%), linear-gradient(180deg, transparent 60%, rgba(8,4,2,.6) 100%)' }} />
    <Brand />
    {/* 描边 01 */}
    <div style={{ position: 'absolute', left: 40, top: 110, font: `400 560px ${FONT.display}`, lineHeight: 1, color: 'transparent', WebkitTextStroke: `4px ${GOLD}`, opacity: 0.9, filter: 'drop-shadow(0 0 30px rgba(246,199,104,.5))' }}>01</div>
    <div style={{ position: 'absolute', left: 74, top: 560, font: `900 168px ${FONT.sans}`, lineHeight: 1.06, color: '#fff', textShadow: '0 6px 40px rgba(0,0,0,.9)' }}>
      凭什么<br />是<span style={GOLD_TXT}>她</span>？
    </div>
    <div style={{ position: 'absolute', left: 80, bottom: 46, font: `500 22px ${FONT.mono}`, letterSpacing: '0.4em', color: 'rgba(255,240,214,.75)' }}>2026 AI 大模型综合榜 · 第一名</div>
  </AbsoluteFill>
);

// ───────────── 全员素材：05_型号插图 旗舰图（复制到 11_封面/cast/NN.png，NN = 名次） ─────────────
// 脸在原图里的相对位置（目测自全员拼图）
const FACE: Record<number, [number, number]> = {
  1: [0.49, 0.19], 2: [0.53, 0.21], 3: [0.53, 0.19], 4: [0.56, 0.19], 5: [0.53, 0.23], 6: [0.46, 0.32], 7: [0.51, 0.23], 8: [0.52, 0.25],
  9: [0.52, 0.16], 10: [0.53, 0.18], 11: [0.59, 0.2], 12: [0.53, 0.15], 13: [0.51, 0.18], 14: [0.57, 0.18], 15: [0.59, 0.27],
};
const NAME: Record<number, string> = { 1: 'CLAUDE', 2: 'GEMINI', 3: 'GPT', 4: 'MUSE', 5: 'MINIMAX', 6: 'QWEN', 7: 'KIMI', 8: 'GLM', 9: 'STEP', 10: 'HUNYUAN', 11: 'ERGO', 12: 'DEEPSEEK', 13: 'INKLING', 14: 'GROK', 15: 'MIMO' };
const CAST = (r: number) => staticFile(`assets/11_封面/cast/${String(r).padStart(2, '0')}.png`);
/** 一张角色卡：脸落在卡片 (0.5, fy) 处，图宽 = 卡宽 × z */
const Card: React.FC<{ r: number; w: number; h: number; z?: number; fy?: number; filter?: string; style?: React.CSSProperties; children?: React.ReactNode }> = ({ r, w, h, z = 3.4, fy = 0.3, filter, style, children }) => {
  const iw = w * z, ih = iw * 9 / 16;
  const [fx, ffy] = FACE[r];
  return (
    <div style={{ position: 'absolute', width: w, height: h, overflow: 'hidden', ...style }}>
      <Img src={CAST(r)} style={{ position: 'absolute', width: iw, height: ih, left: w / 2 - fx * iw, top: h * fy - ffy * ih, filter }} />
      {children}
    </div>
  );
};
const Sticker: React.FC<{ x: number; y: number; rot?: number; size?: number }> = ({ x, y, rot = -4, size = 64 }) => (
  <div style={{ position: 'absolute', left: x, top: y, transform: `rotate(${rot}deg)`, background: 'linear-gradient(180deg, #FFE7A6, #F6C768 60%, #D99A3A)', padding: `${size * 0.16}px ${size * 0.42}px ${size * 0.12}px`, boxShadow: '0 10px 40px rgba(0,0,0,.6), 0 0 0 3px rgba(255,255,255,.85)', font: `900 ${size}px ${FONT.sans}`, color: '#1A0F04', whiteSpace: 'nowrap', lineHeight: 1.1 }}>
    二三名只差 <span style={{ font: `400 ${size * 1.35}px ${FONT.display}`, color: '#B0200E', verticalAlign: '-0.06em' }}>0.2</span> 分！
  </div>
);
const BigQ: React.FC<{ bottom?: number; size?: number }> = ({ bottom = 60, size = 210 }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, bottom, textAlign: 'center', font: `900 ${size}px ${FONT.sans}`, letterSpacing: '0.04em', lineHeight: 1, color: '#fff', textShadow: '0 6px 40px rgba(0,0,0,.95)' }}>
    谁是<span style={GOLD_TXT}>第一</span>？
  </div>
);

// ───────────── D 全员扇形：15 人一字排开，中间三人最大 ─────────────
const CoverD: React.FC = () => {
  // v4：前三（Gemini / Claude / GPT）一样大，不剧透；卡片裁到上半身，脸放大约一倍
  const order = [14, 12, 10, 8, 6, 4, 2, 1, 3, 5, 7, 9, 11, 13, 15];
  const cards = order.map((r, i) => {
    const d = Math.abs(i - 7);
    const sc = d <= 1 ? 1 : 0.86 - 0.06 * (d - 2);
    const x = 960 + Math.sign(i - 7) * (d <= 1 ? d * 330 : 330 + 80 + (d - 1) * 92); // 外侧收紧，15 人全进画
    return { r, i, d, sc, x, rot: (i - 7) * 2.2, y: 86 + Math.max(0, d - 1) ** 2 * 4.2 };
  });
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 30%, #1B1838 0%, #07060F 70%)' }}>
      <Img src={CAST(12)} style={{ position: 'absolute', inset: 0, width: 1920, height: 1080, objectFit: 'cover', opacity: 0.35, filter: 'blur(18px) saturate(1.2)' }} />
      {/* 前三身后的光 */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 30% 42% at 50% 40%, rgba(246,199,104,.28), transparent 70%)' }} />
      {[...cards].sort((a, b) => b.d - a.d || (a.r === 1 ? 1 : -1)).map((c) => {
        const top3 = c.d <= 1;
        const w = (top3 ? 320 : 300) * c.sc, h = 680 * c.sc;
        const filter = c.r === 3 ? 'contrast(1.2) brightness(.93) saturate(1.3)' : `brightness(${top3 ? 1.04 : 1 - 0.07 * c.d}) saturate(${1 - 0.03 * c.d}) contrast(1.04)`;
        return (
          <Card key={c.r} r={c.r} w={w} h={h} z={5.4} fy={0.3} filter={filter}
            style={{ left: c.x - w / 2, top: c.y, transform: `rotate(${c.rot}deg)`, transformOrigin: '50% 140%', borderRadius: 6, boxShadow: top3 ? `0 0 0 4px ${GOLD}, 0 0 50px rgba(246,199,104,.6), 0 24px 60px rgba(0,0,0,.75)` : '0 0 0 1.5px rgba(255,255,255,.35), 0 16px 40px rgba(0,0,0,.7)' }}>
            {!top3 && <AbsoluteFill style={{ background: 'linear-gradient(180deg, transparent 55%, rgba(5,4,12,.55))' }} />}
            {top3 && (
              <div style={{ position: 'absolute', left: w / 2 - 46, top: 14, width: 92, height: 92, borderRadius: '50%', background: 'radial-gradient(circle at 40% 35%, #FFF1C2, #F6C768 55%, #B57E2B)', boxShadow: '0 0 0 3px rgba(255,255,255,.9), 0 6px 24px rgba(0,0,0,.6), 0 0 30px rgba(246,199,104,.8)', textAlign: 'center', font: `400 74px/92px ${FONT.display}`, color: '#2A1606' }}>?</div>
            )}
          </Card>
        );
      })}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(5,4,12,.7) 0%, transparent 12%, transparent 58%, rgba(5,4,12,.88) 76%, rgba(5,4,12,.98) 100%)' }} />
      <Brand />
      <div style={{ position: 'absolute', right: 64, top: 58, font: `600 30px ${FONT.cond}`, letterSpacing: '0.3em', color: 'rgba(255,255,255,.9)', textShadow: '0 2px 12px rgba(0,0,0,.9)' }}>15 家 · 全员拟人</div>
      <BigQ bottom={46} size={200} />
      <Sticker x={706} y={712} rot={-3} size={46} />
    </AbsoluteFill>
  );
};

// ───────────── J 定稿（D 改版）：Claude 居中立绘，14 人透视扇形，干净重建 ─────────────
// 相比用户手改的定稿 v1：去掉卡后残留的空框和被压住的半个「？」章；中卡脸放大；Gemini/GPT 冷白描边
// 和「二三名只差 0.2 分」对上；贴纸挂到「第一？」右上角，读序连成一句。
// 同一构图出 16:9 / 4:3 / 3:4：L 里是画布尺寸和各层位置
type JL = { W: number; H: number; heroW: number; heroTop: number; sideW: number; sideTop: number; d1: number; gap: number; step: number;
  fade: [number, number]; q: number; qB: number; st: { x: number; y: number; size: number }; tagTop?: number };
const JLAYOUT: Record<string, JL> = {
  '169': { W: 1920, H: 1080, heroW: 380, heroTop: 70, sideW: 300, sideTop: 92, d1: 345, gap: 150, step: 118, fade: [60, 77], q: 214, qB: 40, st: { x: 1150, y: 706, size: 50 } },
  '43': { W: 1440, H: 1080, heroW: 380, heroTop: 74, sideW: 290, sideTop: 96, d1: 320, gap: 140, step: 96, fade: [60, 77], q: 200, qB: 42, st: { x: 868, y: 712, size: 44 } },
  '34': { W: 1080, H: 1440, heroW: 400, heroTop: 196, sideW: 300, sideTop: 270, d1: 268, gap: 100, step: 60, fade: [66, 80], q: 196, qB: 70, st: { x: 500, y: 1036, size: 44 }, tagTop: 112 },
};
const CoverJAt: React.FC<{ L: JL }> = ({ L }) => {
  const cx = L.W / 2;
  const order = [14, 12, 10, 8, 6, 4, 2, 1, 3, 5, 7, 9, 11, 13, 15];
  const cards = order.map((r, i) => {
    const k = i - 7, d = Math.abs(k);
    const sc = d === 0 ? 1 : d === 1 ? 0.9 : 0.86 - 0.045 * (d - 2);
    const x = cx + Math.sign(k) * (d === 0 ? 0 : d === 1 ? L.d1 : L.d1 + L.gap + (d - 2) * L.step);
    return { r, d, k, sc, x };
  });
  const tag = { font: `600 30px ${FONT.cond}`, letterSpacing: '0.3em', color: 'rgba(255,255,255,.9)', textShadow: '0 2px 12px rgba(0,0,0,.9)' } as const;
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 30%, #1B1838 0%, #07060F 70%)', overflow: 'hidden' }}>
      <Img src={CAST(12)} style={{ position: 'absolute', inset: 0, width: L.W, height: L.H, objectFit: 'cover', opacity: 0.3, filter: 'blur(18px) saturate(1.2)' }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse ${L.heroW * 1.3}px ${L.heroW * 1.3}px at 50% ${L.heroTop + L.heroW * 0.75}px, rgba(246,199,104,.34), transparent 72%)` }} />
      <AbsoluteFill style={{ perspective: 1500, perspectiveOrigin: `50% ${L.heroTop + L.heroW * 0.9}px` }}>
        {[...cards].sort((a, b) => b.d - a.d).map((c) => {
          const hero = c.d === 0, rival = c.d === 1;
          const w = (hero ? L.heroW : L.sideW) * c.sc, h = (hero ? L.heroW * 2 : L.sideW * 32 / 15) * c.sc;
          const top = hero ? L.heroTop : L.sideTop + c.d * 6;
          const filter = hero ? 'contrast(1.07) saturate(1.1) brightness(1.05)' : rival ? 'contrast(1.06) saturate(1.06)' : `brightness(${1 - 0.06 * c.d}) saturate(${1 - 0.03 * c.d}) contrast(1.04)`;
          const ring = hero
            ? `0 0 0 4px ${GOLD}, 0 0 70px rgba(246,199,104,.75), 0 30px 70px rgba(0,0,0,.8)`
            : rival ? '0 0 0 3px rgba(225,235,255,.92), 0 0 40px rgba(190,210,255,.5), 0 24px 60px rgba(0,0,0,.75)'
            : '0 0 0 1.5px rgba(255,255,255,.3), 0 16px 40px rgba(0,0,0,.7)';
          return (
            <Card key={c.r} r={c.r} w={w} h={h} z={hero ? 3.62 : 4.6} fy={hero ? 0.185 : 0.26} filter={filter}
              style={{ left: c.x - w / 2, top, borderRadius: 8, boxShadow: ring, transform: `rotateY(${-c.k * 7}deg) translateZ(${-c.d * 40}px)`, transformOrigin: '50% 50%' }}>
              {!hero && <AbsoluteFill style={{ background: `linear-gradient(180deg, transparent 50%, rgba(5,4,12,${rival ? 0.4 : 0.6}))` }} />}
            </Card>
          );
        })}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(5,4,12,.7) 0%, transparent 12%, transparent ${L.fade[0]}%, rgba(5,4,12,.86) ${L.fade[1]}%, rgba(5,4,12,.98) 100%)` }} />
      <Brand />
      {L.tagTop === undefined
        ? <div style={{ position: 'absolute', right: 64, top: 58, ...tag }}>15 家 · 全员拟人</div>
        : <div style={{ position: 'absolute', left: 66, top: L.tagTop, ...tag, font: `600 24px ${FONT.cond}` }}>15 家 · 全员拟人</div>}
      <BigQ bottom={L.qB} size={L.q} />
      <Sticker x={L.st.x} y={L.st.y} rot={-6} size={L.st.size} />
    </AbsoluteFill>
  );
};
const CoverJ: React.FC = () => <CoverJAt L={JLAYOUT['169']} />;
const CoverJ43: React.FC = () => <CoverJAt L={JLAYOUT['43']} />;
const CoverJ34: React.FC = () => <CoverJAt L={JLAYOUT['34']} />;

// ───────────── E 三联 + 0.2 贴纸 ─────────────
const CoverE: React.FC = () => (
  <AbsoluteFill>
    <CoverA />
    <Sticker x={1210} y={560} rot={-6} size={52} />
  </AbsoluteFill>
);

// ───────────── F 群星墙：15 格，只点亮前三 ─────────────
const CoverF: React.FC = () => {
  const grid = [[9, 6, 12, 4, 14], [7, 2, 1, 3, 10], [13, 5, 11, 8, 15]];
  const W = 384, H = 360;
  const medal: Record<number, string> = { 1: GOLD, 2: SILVER, 3: BRONZE };
  return (
    <AbsoluteFill style={{ background: '#05040A' }}>
      {grid.map((row, ri) => row.map((r, ci) => {
        const lit = r <= 3;
        return (
          <Card key={r} r={r} w={W - 6} h={H - 6} z={lit ? 4.2 : 3.6} fy={0.36} filter={lit ? 'contrast(1.06) saturate(1.1)' : 'grayscale(.75) brightness(.38) contrast(1.1)'}
            style={{ left: ci * W + 3, top: ri * H + 3, boxShadow: lit ? `inset 0 0 0 4px ${medal[r]}` : undefined }}>
            {lit && <AbsoluteFill style={{ boxShadow: `inset 0 0 0 4px ${medal[r]}, inset 0 0 60px rgba(246,199,104,.35)` }} />}
            {lit && <div style={{ position: 'absolute', right: 14, top: 6, font: `400 92px ${FONT.display}`, color: medal[r], textShadow: '0 2px 16px rgba(0,0,0,.9)' }}>?</div>}
            {!lit && <div style={{ position: 'absolute', left: 12, bottom: 10, font: `600 20px ${FONT.cond}`, letterSpacing: '0.3em', color: 'rgba(255,255,255,.45)' }}>{NAME[r]}</div>}
          </Card>
        );
      }))}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.45) 0%, transparent 14%, transparent 62%, rgba(4,3,10,.9) 84%, rgba(4,3,10,.97) 100%)' }} />
      <Brand />
      <BigQ bottom={60} size={200} />
      <Sticker x={1300} y={772} rot={-4} size={44} />
    </AbsoluteFill>
  );
};

// ═════════════ 第三轮：电影感、单一焦点、只用正片画面 ═════════════

/** 画面上 (fx, fy) 落在框内 (w/2, h/2)，缩放 s */
const Strip: React.FC<{ src: string; fx: number; fy: number; s: number; w: number; h: number; filter?: string; style?: React.CSSProperties; children?: React.ReactNode }> = ({ src, fx, fy, s, w, h, filter, style, children }) => (
  <div style={{ position: 'absolute', width: w, height: h, overflow: 'hidden', ...style }}>
    <Img src={src} style={{ position: 'absolute', width: 1920 * s, height: 1088 * s, left: w / 2 - fx * s, top: h / 2 - fy * s, filter }} />
    {children}
  </div>
);

// ───────────── G 三重特写：左大字，右三条宽银幕脸 ─────────────
const CoverG: React.FC = () => {
  const X = 800, W = 1920 - X, H = 336, G = 12, Y0 = 18;
  const rows = [
    { src: SRC('gemini_poster'), fx: 1135, fy: 345, s: 1.75, name: 'GEMINI 4', f: 'saturate(1.12) contrast(1.06)' },
    { src: SRC('claude_saint'), fx: 962, fy: 318, s: 2.5, name: 'CLAUDE FABLE', f: 'contrast(1.1) saturate(1.08)' },
    { src: SRC('gpt_villain'), fx: 960, fy: 450, s: 1.05, name: 'GPT‑6.2', f: 'contrast(1.12)' },
  ];
  return (
    <AbsoluteFill style={{ background: '#06050B' }}>
      {rows.map((r, i) => (
        <Strip key={i} src={r.src} fx={r.fx} fy={r.fy} s={r.s} w={W} h={H} filter={r.f} style={{ left: X, top: Y0 + i * (H + G) }}>
          <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(6,5,11,.95) 0%, rgba(6,5,11,.25) 22%, transparent 40%)' }} />
          <div style={{ position: 'absolute', left: 150, bottom: 18, font: `600 24px ${FONT.cond}`, letterSpacing: '0.42em', color: 'rgba(255,255,255,.85)' }}>{r.name}</div>
          <div style={{ position: 'absolute', right: 26, top: 8, font: `400 86px ${FONT.display}`, color: GOLD, opacity: 0.95, textShadow: '0 2px 16px rgba(0,0,0,.8)' }}>#?</div>
        </Strip>
      ))}
      {/* 发丝金线 */}
      {[0, 1, 2, 3].map((i) => <div key={i} style={{ position: 'absolute', left: X, right: 0, top: Y0 - G / 2 + i * (H + G) - 1, height: 1.5, background: `linear-gradient(90deg, transparent, ${GOLD} 30%, ${GOLD})`, opacity: 0.8 }} />)}
      <Brand />
      <div style={{ position: 'absolute', left: 84, top: 230, font: `900 236px ${FONT.sans}`, lineHeight: 1.04, color: '#fff', textShadow: '0 8px 40px rgba(0,0,0,.9)' }}>
        谁是<br /><span style={GOLD_TXT}>第一</span>？
      </div>
      <div style={{ position: 'absolute', left: 92, top: 772, width: 560, height: 1.5, background: `linear-gradient(90deg, ${GOLD}, transparent)` }} />
      <div style={{ position: 'absolute', left: 90, top: 800, font: `800 52px ${FONT.sans}`, color: '#fff', whiteSpace: 'nowrap' }}>
        二三名只差 <span style={{ font: `400 76px ${FONT.display}`, color: GOLD }}>0.2</span> 分
      </div>
      <div style={{ position: 'absolute', left: 94, top: 900, font: `500 22px ${FONT.mono}`, letterSpacing: '0.36em', color: 'rgba(255,244,222,.65)' }}>15 家 · 全员拟人 · TOP15</div>
    </AbsoluteFill>
  );
};

// ───────────── H 王座之争：GPT 的眼睛 + 她自己的台词 ─────────────
const CoverH: React.FC = () => (
  <AbsoluteFill style={{ background: '#050408' }}>
    <Frame src={SRC('gpt_villain')} fx={960} fy={455} cx={1235} cy={540} s={1.32} filter="contrast(1.16) saturate(1.05) brightness(.96)" />
    <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(5,4,8,.97) 0%, rgba(5,4,8,.88) 28%, rgba(5,4,8,.2) 50%, transparent 62%), radial-gradient(ellipse at 66% 45%, transparent 40%, rgba(0,0,0,.5) 100%)' }} />
    {/* 眼睛的紫光再提一点 */}
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 22% 9% at 64% 41%, rgba(176,120,255,.28), transparent 70%)', mixBlendMode: 'screen' }} />
    <Brand />
    <div style={{ position: 'absolute', left: 84, top: 200, font: `900 150px ${FONT_INTRO.serifZh}`, lineHeight: 1.18, color: '#E3262E', textShadow: '0 0 30px rgba(227,38,46,.55), 0 6px 30px rgba(0,0,0,.9)' }}>
      属于我的，<br />我终会<br />拿回来。
    </div>
    <div style={{ position: 'absolute', left: 90, top: 790, width: 520, height: 1.5, background: 'linear-gradient(90deg, rgba(255,255,255,.7), transparent)' }} />
    <div style={{ position: 'absolute', left: 88, top: 820, font: `900 96px ${FONT.sans}`, color: '#fff', textShadow: '0 6px 30px rgba(0,0,0,.9)' }}>谁是<span style={GOLD_TXT}>第一</span>？</div>
    <div style={{ position: 'absolute', left: 92, top: 950, font: `500 22px ${FONT.mono}`, letterSpacing: '0.36em', color: 'rgba(255,255,255,.6)' }}>GPT‑6.2 · 二三名只差 0.2 分</div>
  </AbsoluteFill>
);

// ───────────── I 剪影封圣：玫瑰窗光环里一个逆光剪影 ─────────────
const CoverI: React.FC = () => {
  const s = 1.16, cx = 960, cy = 470, fx = 960, fy = 400;
  const box: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: 1920, height: 1088, transformOrigin: '0 0', transform: `translate(${cx - fx * s}px, ${cy - fy * s}px) scale(${s})`, WebkitMaskImage: `url(${SRC('claude_saint_mask')})`, maskImage: `url(${SRC('claude_saint_mask')})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' };
  return (
    <AbsoluteFill style={{ background: '#0A0604' }}>
      <Frame src={SRC('claude_saint')} fx={fx} fy={fy} cx={cx} cy={cy} s={s} filter="brightness(1.25) contrast(1.15) saturate(1.15)" />
      {/* 轮廓金光 */}
      <div style={{ ...box, background: '#FFD27A', filter: 'blur(14px)', opacity: 0.9 }} />
      {/* 剪影本体 */}
      <div style={{ ...box, background: 'linear-gradient(180deg, #120A06 0%, #070403 60%)', opacity: 0.94 }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(10,6,4,.55) 0%, transparent 14%, transparent 60%, rgba(8,5,3,.9) 84%, rgba(8,5,3,.98) 100%)' }} />
      <Brand />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 98, textAlign: 'center', font: `900 200px ${FONT.sans}`, lineHeight: 1, color: '#fff', textShadow: '0 6px 40px rgba(0,0,0,.95)' }}>谁是<span style={GOLD_TXT}>第一</span>？</div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 44, textAlign: 'center', font: `500 24px ${FONT.mono}`, letterSpacing: '0.5em', color: 'rgba(255,240,214,.75)' }}>二三名只差 0.2 分 · 15 家全员拟人</div>
    </AbsoluteFill>
  );
};

export const Cover: React.FC<{ variant: string }> = ({ variant }) => {
  const M: Record<string, React.FC> = { A: CoverA, B: CoverB, C: CoverC, D: CoverD, E: CoverE, F: CoverF, G: CoverG, H: CoverH, I: CoverI, J: CoverJ, J43: CoverJ43, J34: CoverJ34 };
  const V = M[variant] ?? CoverA;
  return <V />;
};

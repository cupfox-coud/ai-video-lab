// 四 · 小卡（8.664 – 12.474）：收藏册里的三张 SSR 偶像小卡依次拍到桌上——Neon（霓虹灯）、Carbon（钻石）、Hydrogen（气球），
// 每张都是一枚元素周期表格子 + 真实分数；镜头逐张对准，右侧排版跟着换。
// 11.52 起「生吞两百万字」：几百块文字碎片各自下落、翻转，最后一口被吞进中心。
import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
import { F, G } from './kit';
import { BEAT, COL, EZ, HOLO, T, beatEnv, clamp01, lerp, noise, prog, rng } from './timeline';

type Card = {
  at: number; key: string; zh: string; ele: [string, string, string]; score: string; rank: string; note: string[];
  img: string; fx: number; fy: number; zoom: number; flip?: boolean; filter: string;
  x: number; y: number; rot: number; theme: string; accent: string; stickers: { k: string; x: number; y: number; rot: number }[];
};
const C0 = T.CARDS;
const CARDS: Card[] = [
  { at: C0, key: 'NEON', zh: '霓虹', ele: ['10', 'Ne', '20.180'], score: '61.55', rank: '#3 / 32', note: ['AutomationBench 79.3% · #1', 'LiveBench 87.4 · #1'], img: 'poster.png', fx: 1330, fy: 390, zoom: 1.45, filter: 'saturate(1.15)', x: 560, y: 560, rot: -7, theme: 'neon', accent: COL.hot, stickers: [{ k: 'star', x: 395, y: 40, rot: 14 }, { k: '#1', x: 30, y: 600, rot: -12 }] },
  { at: C0 + 2 * BEAT, key: 'CARBON', zh: '碳 · 钻石', ele: ['6', 'C', '12.011'], score: '60.13', rank: '#4 / 32', note: ['钻石一样硬', '综合第 4'], img: 'stage_mid.png', fx: 820, fy: 430, zoom: 0.62, filter: 'saturate(.6) brightness(1.12) hue-rotate(-12deg) contrast(1.05)', x: 960, y: 520, rot: 2, theme: 'carbon', accent: '#D8E6FF', stickers: [{ k: 'NEW!', x: 380, y: 610, rot: 10 }] },
  { at: C0 + 4 * BEAT, key: 'HYDROGEN', zh: '氢 · 气球', ele: ['1', 'H', '1.008'], score: '54.07', rank: '#8 / 32', note: ['最轻的那一个', '飘起来了'], img: 'poster.png', fx: 1240, fy: 470, zoom: 1.55, flip: true, filter: 'hue-rotate(28deg) saturate(1.1) brightness(1.08)', x: 1360, y: 575, rot: 8, theme: 'hydrogen', accent: COL.pink, stickers: [{ k: '喵', x: 30, y: 40, rot: -14 }, { k: 'star', x: 400, y: 330, rot: -8 }] },
];
const W = 430, H = 640;

const Portrait: React.FC<{ c: Card }> = ({ c }) => {
  const pw = W - 36, ph = 380;
  return (
    <div style={{ position: 'relative', width: pw, height: ph, overflow: 'hidden', borderRadius: 14, background: COL.ink }}>
      <Img src={G(`plates/${c.img}`)} style={{ position: 'absolute', left: pw / 2 - c.fx * c.zoom, top: ph / 2 - c.fy * c.zoom, width: 1920 * c.zoom, height: 1080 * c.zoom, objectFit: 'cover', filter: c.filter, transform: c.flip ? 'scaleX(-1)' : undefined, transformOrigin: `${c.fx * c.zoom}px 50%` }} />
    </div>
  );
};

const StarSticker: React.FC<{ size: number; fill: string }> = ({ size, fill }) => (
  <svg width={size} height={size} viewBox="-1.2 -1.2 2.4 2.4" style={{ overflow: 'visible', filter: 'drop-shadow(0 6px 8px rgba(0,0,0,.4))' }}>
    <path d="M 0 -1 Q 0.12 -0.12 1 0 Q 0.12 0.12 0 1 Q -0.12 0.12 -1 0 Q -0.12 -0.12 0 -1 Z" fill="#fff" stroke="#fff" strokeWidth={0.16} strokeLinejoin="round" />
    <path d="M 0 -0.78 Q 0.09 -0.09 0.78 0 Q 0.09 0.09 0 0.78 Q -0.09 0.09 -0.78 0 Q -0.09 -0.09 0 -0.78 Z" fill={fill} />
  </svg>
);
const Sticker: React.FC<{ k: string; i: number }> = ({ k, i }) =>
  k === 'star' ? <StarSticker size={96} fill={i % 2 ? COL.pink : COL.peri} /> : (
    <div style={{ background: i % 2 ? COL.pink : '#fff', color: COL.ink, fontFamily: k === '喵' ? F.zh : F.pop, fontWeight: 900, fontSize: 38, padding: '4px 20px', borderRadius: 40, border: `3px solid ${COL.ink}`, boxShadow: '0 0 0 6px #fff, 0 10px 16px rgba(0,0,0,.4)', whiteSpace: 'nowrap' }}>{k}</div>
  );

const CardView: React.FC<{ c: Card; t: number; focus: number }> = ({ c, t, focus }) => {
  const k = t - c.at;
  if (k < -0.02) return null;
  const land = EZ.out(clamp01(k / 0.2));
  const b = beatEnv(t, 0.12);
  const sheen = ((t - c.at) * 0.9) % 1.6 - 0.3;
  const flick = c.theme === 'neon' ? (noise(t * 18, 7) > 0.75 ? 0.55 : 1) : 1;
  return (
    <div style={{ position: 'absolute', left: c.x - W / 2, top: c.y - H / 2, width: W, height: H, transform: `rotate(${lerp(c.rot * 3, c.rot, land)}deg) scale(${lerp(1.7, 1, land) * (1 + 0.04 * focus)})`, opacity: clamp01(k / 0.05), filter: 'drop-shadow(0 30px 50px rgba(0,0,0,.55))' }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 26, background: COL.ink2, border: `5px solid ${c.accent}`, boxShadow: c.theme === 'neon' ? `0 0 ${24 * flick}px ${c.accent}, inset 0 0 ${18 * flick}px ${c.accent}` : undefined, overflow: 'hidden', padding: 18 }}>
        <Portrait c={c} />
        {c.theme === 'carbon' && (
          <div style={{ position: 'absolute', left: 18, top: 18, width: W - 36, height: 380, borderRadius: 14, background: 'conic-gradient(from 30deg at 30% 40%, rgba(255,255,255,.0), rgba(255,255,255,.22) 10%, rgba(255,255,255,0) 20%, rgba(200,220,255,.18) 35%, rgba(255,255,255,0) 50%, rgba(255,255,255,.2) 70%, rgba(255,255,255,0) 85%)', mixBlendMode: 'screen' }} />
        )}
        {c.theme === 'hydrogen' && [0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ position: 'absolute', left: 40 + i * 78, top: 330 - ((t - c.at) * (40 + i * 13) + i * 50) % 300, width: 34 + (i % 3) * 10, height: 40 + (i % 3) * 12, borderRadius: '50% 50% 48% 48%', background: `radial-gradient(circle at 35% 30%, #fff, ${COL.pink} 45%, #C78BFF)`, opacity: 0.85 }} />
        ))}
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(115deg, transparent ${sheen * 100 - 12}%, rgba(255,255,255,.35) ${sheen * 100}%, transparent ${sheen * 100 + 12}%)`, mixBlendMode: 'overlay' }} />
        <div style={{ position: 'absolute', left: 30, top: 30, background: HOLO, color: COL.ink, fontFamily: F.pop, fontWeight: 900, fontSize: 26, padding: '2px 14px', borderRadius: 8 }}>SSR</div>
        <div style={{ position: 'absolute', right: 30, top: 30, width: 96, height: 108, background: 'rgba(10,11,27,.82)', border: `2px solid ${c.accent}`, borderRadius: 8, color: '#fff', textAlign: 'center' }}>
          <div style={{ fontFamily: F.mono, fontSize: 15, textAlign: 'left', padding: '4px 8px', color: c.accent }}>{c.ele[0]}</div>
          <div style={{ fontFamily: F.pop, fontWeight: 900, fontSize: 46, lineHeight: 0.9 }}>{c.ele[1]}</div>
          <div style={{ fontFamily: F.mono, fontSize: 13, marginTop: 6, opacity: 0.7 }}>{c.ele[2]}</div>
        </div>
        <div style={{ position: 'absolute', left: 30, top: 412, color: '#fff', display: 'flex', alignItems: 'baseline', gap: 10, whiteSpace: 'nowrap' }}>
          <span style={{ fontFamily: F.pop, fontWeight: 200, fontSize: 30 }}>GEMINI 4</span>
          <span style={{ fontFamily: F.pop, fontWeight: 900, fontSize: c.key.length > 6 ? 38 : 46, color: c.theme === 'neon' ? '#fff' : c.accent, textShadow: c.theme === 'neon' ? `0 0 ${12 * flick}px ${c.accent}, 0 0 ${28 * flick}px ${c.accent}` : undefined, opacity: c.theme === 'neon' ? 0.7 + 0.3 * flick : 1 }}>{c.key}</span>
        </div>
        <div style={{ position: 'absolute', left: 30, top: 472, display: 'flex', alignItems: 'baseline', gap: 14, color: '#fff', whiteSpace: 'nowrap' }}>
          <span style={{ fontFamily: F.pop, fontWeight: 900, fontSize: 84, lineHeight: 1, transform: `scale(${1 + 0.05 * b})`, display: 'inline-block', transformOrigin: '0 100%' }}>{c.score}</span>
          <span style={{ fontFamily: F.pop, fontWeight: 100, fontSize: 34 }}>{c.rank}</span>
        </div>
        <div style={{ position: 'absolute', left: 30, top: 572, fontFamily: F.mono, fontSize: 16, color: c.accent, letterSpacing: '.06em', lineHeight: 1.45, whiteSpace: 'nowrap' }}>
          {c.note.map((n, i) => <div key={i}>✦ {n}</div>)}
        </div>
      </div>
      {/* 贴在卡套上的贴纸：落地后一拍拍上去 */}
      {c.stickers.map((s, i) => {
        const at = c.at + BEAT * (0.5 + i * 0.5);
        const kk = t - at;
        if (kk < 0) return null;
        const p = EZ.slam(clamp01(kk / 0.16));
        return (
          <div key={i} style={{ position: 'absolute', left: s.x, top: s.y, transform: `translate(-50%,-50%) rotate(${s.rot}deg) scale(${lerp(1.9, 1, p)})`, opacity: clamp01(kk / 0.04) }}>
            <Sticker k={s.k} i={i} />
          </div>
        );
      })}
    </div>
  );
};

// 收藏册内页：卡槽网格
const SLOTS = (() => {
  const out: { x: number; y: number; n: number }[] = [];
  let n = 1;
  for (let r = -1; r < 3; r++) for (let c = -2; c < 7; c++) out.push({ x: 60 + c * 470, y: -120 + r * 700, n: n++ });
  return out;
})();

// 「生吞两百万字」：文字碎片
const SWALLOW = T.CARDS + 6 * BEAT; // 11.52
const FRAGS = (() => {
  const r = rng(31);
  const pool = '天地玄黄宇宙洪荒日月盈昃辰宿列张寒来暑往秋收冬藏闰余成岁律吕调阳云腾致雨露结为霜金生丽水玉出昆冈剑号巨阙珠称夜光果珍李柰菜重芥姜海咸河淡鳞潜羽翔龙师火帝鸟官人皇始制文字乃服衣裳推位让国'.split('');
  const words = ['TOKEN', 'CONTEXT', '1,000,000', 'PDF', 'p.1024', '第 3 章', 'README', '论文.pdf', '小说全集', '代码库', '会议纪要', '字幕.srt', '财报', '法典'];
  return Array.from({ length: 220 }, (_, i) => {
    const depth = r(); // 0 远 1 近
    const isWord = r() < 0.18;
    const txt = isWord ? words[Math.floor(r() * words.length)] : Array.from({ length: 2 + Math.floor(r() * 5) }, () => pool[Math.floor(r() * pool.length)]).join('');
    return {
      txt, isWord, depth,
      x: -150 + r() * 2220, y0: -200 - r() * 900, // 从画面上方各自掉下来
      delay: r() * 0.42,
      g: 1800 + r() * 1600, v0: 200 + r() * 500,
      spin: (r() - 0.5) * 540, rot0: (r() - 0.5) * 50,
      size: lerp(16, 64, depth * depth) * (isWord ? 0.8 : 1),
      w: r() < 0.35 ? 900 : r() < 0.5 ? 100 : 400,
      col: r() < 0.15 ? COL.pink : r() < 0.3 ? '#fff' : depth > 0.6 ? COL.glow : 'rgba(195,203,255,.55)',
      card: r() < 0.25, // 一部分碎片是纸片底
      i,
    };
  });
})();
const MOUTH = { x: 960, y: 560 };

export const SegCards: React.FC<{ t: number }> = ({ t }) => {
  const b = beatEnv(t, 0.12);
  const f1 = EZ.inOut(prog(t, CARDS[1].at - 0.15, 0.4));
  const f2 = EZ.inOut(prog(t, CARDS[2].at - 0.15, 0.4));
  const fAll = EZ.inOut(prog(t, CARDS[2].at + 2 * BEAT, 0.5));
  let cx = lerp(lerp(CARDS[0].x, CARDS[1].x, f1), CARDS[2].x, f2);
  const cy = 545;
  let S = 1.45;
  cx = lerp(cx, 960, fAll); S = lerp(S, 1.0, fAll);
  const sw = prog(t, SWALLOW, T.CRACK - SWALLOW);
  S *= lerp(1, 1.25, EZ.in(sw));
  const shake = 6 * beatEnv(t, 0.08);
  const tx = 960 - cx * S + shake * noise(t * 30, 1), ty = 540 - cy * S + shake * noise(t * 30, 2);
  const focusOf = (i: number) => (i === 0 ? 1 - f1 : i === 1 ? f1 * (1 - f2) : f2) * (1 - fAll);
  const tokens = Math.round(2000000 * EZ.in(prog(t, SWALLOW, T.CRACK - SWALLOW - 0.1)));
  const fi = t < CARDS[1].at - 0.05 ? 0 : t < CARDS[2].at - 0.05 ? 1 : 2;
  const fc = CARDS[fi];
  const fk = t - (fi === 0 ? fc.at : fc.at - 0.05);
  const titleIn = EZ.out(clamp01(fk / 0.25));
  const titleOut = Math.max(fAll, clamp01(sw * 5));
  const suck = EZ.in(prog(t, T.CRACK - 0.32, 0.32)); // 最后一口吞下
  return (
    <AbsoluteFill style={{ background: COL.ink, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, #232766 0%, ${COL.ink} 75%)` }} />
      <AbsoluteFill style={{ transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${S})`, filter: `blur(${lerp(0, 6, EZ.in(sw))}px) brightness(${lerp(1, 0.55, sw)})` }}>
        {/* 收藏册内页：卡槽 + 编号 + 全息光扫过 */}
        {SLOTS.map((s) => (
          <div key={s.n} style={{ position: 'absolute', left: s.x, top: s.y, width: 440, height: 660, borderRadius: 28, border: '2px solid rgba(195,203,255,.09)', background: 'linear-gradient(160deg, rgba(125,141,255,.05), rgba(240,184,255,.02))' }}>
            <div style={{ position: 'absolute', left: 22, bottom: 18, fontFamily: F.mono, fontSize: 15, letterSpacing: '.3em', color: 'rgba(195,203,255,.22)' }}>No.{String(s.n).padStart(3, '0')}</div>
            <div style={{ position: 'absolute', right: 22, bottom: 14, fontFamily: F.pop, fontWeight: 100, fontSize: 30, color: 'rgba(195,203,255,.14)' }}>✦</div>
          </div>
        ))}
        <div style={{ position: 'absolute', left: -1200, top: -600, width: 4400, height: 2400, background: `linear-gradient(115deg, transparent 40%, rgba(240,184,255,.07) 47%, rgba(168,240,255,.06) 50%, transparent 57%)`, transform: `translateX(${lerp(-900, 900, prog(t, C0, T.CRACK - C0))}px)` }} />
        {CARDS.map((c, i) => <CardView key={c.key} c={c} t={t} focus={focusOf(i)} />)}
      </AbsoluteFill>
      {/* 右侧排版：跟着镜头对准的那张卡换 */}
      <div style={{ position: 'absolute', right: 80, top: 230, width: 520, textAlign: 'right', color: '#fff', opacity: titleIn * (1 - titleOut), transform: `translateX(${lerp(60, 0, titleIn)}px)` }}>
        <div style={{ fontFamily: F.mono, fontSize: 17, letterSpacing: '.35em', color: COL.glow }}>SSR CARD {String(fi + 1).padStart(2, '0')} / 03</div>
        <div style={{ fontFamily: F.pop, fontWeight: 100, fontSize: 210, lineHeight: 0.9, color: 'rgba(255,255,255,.9)' }}>{String(fi + 1).padStart(2, '0')}</div>
        <div style={{ fontFamily: F.pop, fontWeight: 900, fontSize: fc.key.length > 6 ? 84 : 108, lineHeight: 1, color: fc.accent === '#D8E6FF' ? '#fff' : fc.accent, letterSpacing: '-.01em' }}>{fc.key}</div>
        <div style={{ fontFamily: F.zh, fontWeight: 200, fontSize: 46, marginTop: 10, letterSpacing: '.2em' }}>{fc.zh}</div>
        <div style={{ height: 2, background: `linear-gradient(90deg, transparent, ${fc.accent})`, margin: '22px 0 14px' }} />
        <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: '.12em', color: COL.glow }}>SCORE <b style={{ fontFamily: F.pop, fontWeight: 900, fontSize: 34, color: '#fff' }}>{fc.score}</b> · RANK <b style={{ fontFamily: F.pop, fontWeight: 900, fontSize: 34, color: '#fff' }}>{fc.rank.split(' ')[0]}</b></div>
      </div>
      {/* 拉远后：三张合影的说明 */}
      <div style={{ position: 'absolute', left: 72, bottom: 110, color: '#fff', opacity: fAll * (1 - clamp01(sw * 4)) }}>
        <div style={{ fontFamily: F.mono, fontSize: 17, letterSpacing: '.3em', color: COL.glow }}>IDOL CARD · 3 / 3 COLLECTED</div>
        <div style={{ fontFamily: F.zh, fontWeight: 900, fontSize: 44 }}>本季三张 <span style={{ fontWeight: 100 }}>全员入榜</span></div>
      </div>
      {/* 生吞两百万字 */}
      {t >= SWALLOW - 0.02 && (
        <AbsoluteFill>
          <AbsoluteFill style={{ background: `rgba(10,11,27,${lerp(0.35, 0.75, sw)})` }} />
          {FRAGS.map((f) => {
            const kk = t - SWALLOW - f.delay;
            if (kk < 0) return null;
            let x = f.x + 40 * Math.sin(kk * 3 + f.i);
            let y = f.y0 + f.v0 * kk + 0.5 * f.g * kk * kk;
            y = ((y + 300) % 1700) - 300; // 掉出画面的从上面再来
            x = lerp(x, MOUTH.x, suck); y = lerp(y, MOUTH.y, suck);
            const rot = f.rot0 + f.spin * kk;
            const sc = lerp(1, 0.1, suck);
            return (
              <div key={f.i} style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${sc})`, fontFamily: f.isWord ? F.pop : F.zh, fontWeight: f.w, fontSize: f.size, color: f.card ? COL.ink : f.col, background: f.card ? (f.i % 2 ? '#EEF0F6' : COL.pink) : undefined, padding: f.card ? `${f.size * 0.1}px ${f.size * 0.3}px` : undefined, whiteSpace: 'nowrap', opacity: clamp01(kk / 0.05) * (0.4 + 0.6 * f.depth) * (1 - suck * 0.3), filter: f.depth < 0.3 ? 'blur(2px)' : undefined, boxShadow: f.card ? '0 6px 14px rgba(0,0,0,.4)' : undefined }}>
                {f.txt}
              </div>
            );
          })}
          <div style={{ position: 'absolute', left: 0, right: 0, top: 330, textAlign: 'center', transform: `scale(${lerp(1.5, 1, EZ.slam(prog(t, SWALLOW, 0.2))) * lerp(1, 1.15, suck)})`, whiteSpace: 'nowrap' }}>
            <span style={{ fontFamily: F.zh, fontWeight: 900, fontSize: 230, color: '#fff', letterSpacing: '.02em', textShadow: `0 0 60px ${COL.peri}, 0 10px 40px rgba(0,0,0,.6)` }}>生吞</span>
            <span style={{ fontFamily: F.zh, fontWeight: 100, fontSize: 230, color: COL.pink, textShadow: '0 10px 40px rgba(0,0,0,.6)' }}>两百万字</span>
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 640, textAlign: 'center', color: '#fff', opacity: clamp01((t - SWALLOW - BEAT * 0.5) / 0.08) }}>
            <span style={{ fontFamily: F.pop, fontWeight: 900, fontSize: 96, fontVariantNumeric: 'tabular-nums' }}>{tokens.toLocaleString('en-US')}</span>
            <span style={{ fontFamily: F.pop, fontWeight: 100, fontSize: 72, marginLeft: 20 }}>TOKENS</span>
            <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: '.3em', color: COL.glow, marginTop: 8 }}>CONTEXT WINDOW · 一口气读完</div>
          </div>
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(5,6,20,.55) 100%)' }} />
      <AbsoluteFill style={{ background: '#fff', opacity: 0.18 * Math.max(...CARDS.map((c) => (t >= c.at ? Math.exp(-(t - c.at) / 0.06) : 0))) }} />
    </AbsoluteFill>
  );
};

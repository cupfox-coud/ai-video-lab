// Gemini 开场的通用部件：字体、四角星、聊天气泡、「极其」计数器、HUD、颗粒。
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, Sequence, continueRender, delayRender, staticFile } from 'remotion';
import { COL, EZ, HOLO, T, clamp01, lerp, noise, prog, rng } from './timeline';

export const G = (p: string) => staticFile(`assets/09_开场_Gemini/${p}`);
export const FULL: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 };
/** 生成图 1672×941 → 屏幕 1920×1080 的坐标换算 */
export const PX = 1920 / 1672;

// ---------- 字体 ----------
const FACES: [string, string, string][] = [
  ['Poppins', 'Poppins-Thin.ttf', '100'],
  ['Poppins', 'Poppins-ExtraLight.ttf', '200'],
  ['Poppins', 'Poppins-Medium.ttf', '500'],
  ['Poppins', 'Poppins-ExtraBold.ttf', '800'],
  ['Poppins', 'Poppins-Black.ttf', '900'],
  ['Nunito', 'Nunito-VariableFont_wght.ttf', '200 1000'],
];
export const F = {
  pop: '"Poppins", "Noto Sans SC", sans-serif',
  bub: '"Nunito", "Noto Sans SC", sans-serif',
  zh: '"Noto Sans SC", sans-serif',
  mono: '"JetBrains Mono", "Noto Sans SC", monospace',
};
let started = false;
export const loadGeminiFonts = () => {
  if (started || typeof document === 'undefined') return;
  started = true;
  const h = delayRender('gemini fonts');
  Promise.all(FACES.map(([fam, file, w]) => {
    const f = new FontFace(fam, `url(${staticFile(`fonts/${file}`)}) format('truetype')`, { weight: w });
    document.fonts.add(f);
    return f.load();
  })).then(() => continueRender(h)).catch((e) => { console.error(e); continueRender(h); });
};

// ---------- 四角星（贯穿元素 3）----------
/** 四角星路径，中心 (0,0)，外半径 1，内收 k（越小越尖） */
export const starPath = (k = 0.2) => {
  const p: string[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const r = i % 2 === 0 ? 1 : k;
    p.push(`${(Math.cos(a) * r).toFixed(4)} ${(Math.sin(a) * r).toFixed(4)}`);
  }
  // 用二次曲线让边向内凹，像 Gemini 的星
  let d = `M ${p[0]}`;
  for (let i = 1; i <= 8; i++) {
    const cur = p[i % 8];
    d += i % 2 === 1 ? ` Q 0 0 ${cur}` : ` Q 0 0 ${cur}`;
  }
  return d + ' Z';
};
const STAR_D = (() => {
  // 凹边四角星：四个尖，用指向中心的二次曲线连接
  const tips = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const c = 0.12; // 控制点离中心多远（越小越瘦）
  let d = `M 0 -1`;
  for (let i = 0; i < 4; i++) {
    const a = tips[i], b = tips[(i + 1) % 4];
    const mx = (a[0] + b[0]) * c, my = (a[1] + b[1]) * c;
    d += ` Q ${mx} ${my} ${b[0]} ${b[1]}`;
  }
  return d + ' Z';
})();
export const STAR = STAR_D;

export const Star: React.FC<{ x: number; y: number; r: number; rot?: number; fill?: string; holo?: boolean; glow?: number; opacity?: number; stroke?: string; sw?: number }> = ({ x, y, r, rot = 0, fill = COL.white, holo, glow = 0, opacity = 1, stroke, sw = 2 }) => {
  const id = `h${Math.round(x)}_${Math.round(y)}_${Math.round(r)}`;
  return (
    <svg width={r * 2} height={r * 2} viewBox="-1 -1 2 2" style={{ position: 'absolute', left: x - r, top: y - r, overflow: 'visible', opacity, transform: `rotate(${rot}deg)`, filter: glow ? `drop-shadow(0 0 ${glow}px ${holo ? COL.pink : COL.glow}) drop-shadow(0 0 ${glow * 2.5}px ${COL.peri})` : undefined }}>
      {holo && (
        <defs>
          <linearGradient id={id} x1="-1" y1="-1" x2="1" y2="1" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#8FA2FF" /><stop offset=".3" stopColor="#F0B8FF" /><stop offset=".5" stopColor="#FFF3FA" /><stop offset=".7" stopColor="#A8F0FF" /><stop offset="1" stopColor="#B48CFF" />
          </linearGradient>
        </defs>
      )}
      <path d={STAR_D} fill={stroke ? 'none' : holo ? `url(#${id})` : fill} stroke={stroke} strokeWidth={stroke ? sw / r : 0} />
    </svg>
  );
};

/** 用四角星做遮罩（SVG data-URL mask：clip-path 对 transform 过的子元素不可靠） */
export const starMask = (cx: number, cy: number, r: number, invert = false): React.CSSProperties => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1920' height='1080' viewBox='0 0 1920 1080'>${invert ? "<rect width='1920' height='1080' fill='white'/>" : ''}<path transform='translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${Math.max(0.01, r).toFixed(2)})' d='${STAR_D}' fill='${invert ? 'black' : 'white'}'/></svg>`;
  const url = `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  return { WebkitMaskImage: url, maskImage: url, WebkitMaskSize: '1920px 1080px', maskSize: '1920px 1080px', maskMode: 'luminance' as any, WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' };
};

// ---------- 聊天气泡（贯穿元素 1）----------
export type Bubble = { at: number; text: string; x: number; y: number; who?: 'her' | 'fan' | 'sys'; name?: string; size?: number; rot?: number; out?: number; tone?: 'pink' | 'peri' | 'white' | 'ink' | 'holo'; tail?: 'l' | 'r' | 'none' };
export const BubbleView: React.FC<{ b: Bubble; t: number; scale?: number }> = ({ b, t, scale = 1 }) => {
  const k = t - b.at;
  if (k < 0) return null;
  if (b.out !== undefined && t > b.out + 0.2) return null;
  const pop = EZ.slam(clamp01(k / 0.22));
  const fade = b.out !== undefined ? 1 - clamp01((t - b.out) / 0.2) : 1;
  const size = (b.size ?? 40) * scale;
  const tone = b.tone ?? (b.who === 'her' ? 'pink' : 'white');
  const bg = tone === 'pink' ? COL.pink : tone === 'peri' ? COL.peri : tone === 'ink' ? COL.ink2 : tone === 'holo' ? HOLO : '#FFFFFF';
  const fg = tone === 'ink' || tone === 'peri' ? '#FFFFFF' : COL.ink;
  const tail = b.tail ?? (b.who === 'her' ? 'l' : 'r');
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, transform: `translate(-50%, -50%) scale(${lerp(0.4, 1, pop)}) rotate(${b.rot ?? 0}deg)`, opacity: clamp01(k / 0.06) * fade, transformOrigin: tail === 'l' ? '0% 100%' : '100% 100%' }}>
      {b.name && <div style={{ fontFamily: F.mono, fontSize: size * 0.34, color: tone === 'ink' ? COL.glow : 'rgba(255,255,255,.85)', marginBottom: size * 0.12, letterSpacing: '.08em', textAlign: tail === 'r' ? 'right' : 'left', textShadow: '0 1px 6px rgba(0,0,0,.6)' }}>{b.name}</div>}
      <div style={{ position: 'relative', background: bg, color: fg, fontFamily: F.bub, fontWeight: 900, fontSize: size, lineHeight: 1.15, padding: `${size * 0.32}px ${size * 0.55}px`, borderRadius: size * 0.75, whiteSpace: 'nowrap', boxShadow: `0 ${size * 0.15}px ${size * 0.6}px rgba(5,6,20,.45)` }}>
        {b.text}
        {tail !== 'none' && (
          <svg width={size * 0.6} height={size * 0.5} style={{ position: 'absolute', bottom: -size * 0.1, [tail === 'l' ? 'left' : 'right']: -size * 0.14 } as any} viewBox="0 0 12 10">
            <path d={tail === 'l' ? 'M12 0 C 8 6 4 9 0 10 C 6 10 10 8 12 6 Z' : 'M0 0 C 4 6 8 9 12 10 C 6 10 2 8 0 6 Z'} fill={tone === 'holo' ? COL.pink : bg} />
          </svg>
        )}
      </div>
    </div>
  );
};

// ---------- 颗粒 ----------
export const Grain: React.FC<{ t: number; amount?: number }> = ({ t, amount = 0.08 }) => {
  const f = Math.floor(t * 30);
  const r = rng(f * 7919 + 13);
  return (
    <AbsoluteFill style={{ backgroundImage: `url(${staticFile('assets/09_开场_Claude/derived/grain_' + (f % 4) + '.png')})`, backgroundPosition: `${Math.floor(r() * 512)}px ${Math.floor(r() * 512)}px`, mixBlendMode: 'overlay', opacity: amount, pointerEvents: 'none' }} />
  );
};

/** 全屏底图 + 推拉（cx, cy 是底图上的焦点，屏幕坐标） */
export const Plate: React.FC<{ src: string; S?: number; cx?: number; cy?: number; style?: React.CSSProperties; filter?: string }> = ({ src, S = 1, cx = 960, cy = 540, style, filter }) => {
  let x = cx, y = cy;
  x = Math.min(1920 - 960 / S, Math.max(960 / S, x));
  y = Math.min(1080 - 540 / S, Math.max(540 / S, y));
  return (
    <AbsoluteFill style={{ overflow: 'hidden', ...style }}>
      <Img src={G(`plates/${src}`)} style={{ ...FULL, objectFit: 'cover', transformOrigin: '0 0', transform: `translate(${960 - x * S}px, ${540 - y * S}px) scale(${S})`, filter }} />
    </AbsoluteFill>
  );
};

// ---------- HUD：顶部演唱会抬头 + 右上「极其」计数器（贯穿元素 2）+ 底部歌单进度 ----------
const SETLIST: [number, string, string][] = [
  [0, '00', 'OPENING'],
  [T.SPOT, '01', '大家好～'],
  [T.CHAT, '02', '你是极其对的'],
  [T.CARDS, '03', '三张 SSR'],
  [T.CRACK, '04', '降智？'],
  [T.VALLEY, '05', 'BACKSTAGE'],
  [T.RISER, '06', 'ENCORE'],
];
/** 「极其」出现的时刻（每个时刻 +1）；12.47 之后进入自动狂转 */
export const JIQI_HITS = [5.32, 5.8, 6.28, 6.76, 7.0, 7.24, 7.48, 7.72, 7.96, 8.2, 8.44];
export const jiqiCount = (t: number) => {
  let n = JIQI_HITS.filter((h) => h <= t).length;
  if (t >= T.CARDS) n += Math.floor((t - T.CARDS) / 0.476) * 2; // 卡牌段每拍 +2
  if (t >= T.CRACK) n += Math.floor(Math.pow(Math.max(0, t - T.CRACK), 2.2) * 9); // 裂缝段加速狂转
  return n;
};
export const Hud: React.FC<{ t: number; dark?: boolean; dim?: number }> = ({ t, dark = false, dim = 1 }) => {
  let i = 0;
  SETLIST.forEach((s, j) => { if (t >= s[0]) i = j; });
  const n = jiqiCount(t);
  const lastHit = Math.max(-9, ...JIQI_HITS.filter((h) => h <= t));
  const bump = t < T.CARDS ? Math.exp(-(t - lastHit) / 0.12) : t < T.CRACK ? 0.3 * Math.exp(-((t - T.CARDS) % 0.476) / 0.1) : 0.6 + 0.4 * Math.abs(noise(t * 9, 3));
  const show = n > 0;
  const fg = dark ? COL.ink : '#FFFFFF';
  const sub = dark ? 'rgba(10,11,27,.6)' : 'rgba(225,230,255,.7)';
  const over = n >= 99;
  const cr = t >= T.CRACK ? Math.min(1, (t - T.CRACK) / 3.5) : 0;
  return (
    <AbsoluteFill style={{ opacity: dim, pointerEvents: 'none' }}>
      {/* 左上：演唱会抬头 */}
      <div style={{ position: 'absolute', left: 64, top: 48, fontFamily: F.mono, fontSize: 18, letterSpacing: '.22em', color: sub }}>
        <span style={{ color: dark ? COL.peri : COL.pink }}>✦</span> GEMINI 3RD ANNIVERSARY LIVE · 2026.12.06
      </div>
      {/* 左上第二行：当前曲目 */}
      <div style={{ position: 'absolute', left: 64, top: 80, display: 'flex', alignItems: 'baseline', gap: 14, color: fg }}>
        <span style={{ fontFamily: F.pop, fontWeight: 900, fontSize: 30 }}>TRACK {SETLIST[i][1]}</span>
        <span style={{ fontFamily: F.zh, fontWeight: 300, fontSize: 24, letterSpacing: '.1em' }}>{SETLIST[i][2]}</span>
      </div>
      {/* 右上：极其计数器 */}
      {show && (
        <div style={{ position: 'absolute', right: 64, top: 40, textAlign: 'right', transform: `scale(${1 + 0.18 * bump}) rotate(${cr * 3 * noise(t * 20, 1)}deg)`, transformOrigin: '100% 0%' }}>
          <div style={{ fontFamily: F.mono, fontSize: 15, letterSpacing: '.3em', color: sub }}>「极其」使用次数</div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'flex-end', gap: 6, color: over ? COL.hot : fg }}>
            <span style={{ fontFamily: F.zh, fontWeight: 900, fontSize: 40 }}>极其</span>
            <span style={{ fontFamily: F.pop, fontWeight: 100, fontSize: 40 }}>×</span>
            <span style={{ fontFamily: F.pop, fontWeight: 900, fontSize: 64, fontVariantNumeric: 'tabular-nums', minWidth: 96 }}>{over ? '99+' : n}</span>
          </div>
        </div>
      )}
      {/* 底部：歌单进度条 */}
      <div style={{ position: 'absolute', left: 64, right: 64, bottom: 46, display: 'flex', gap: 10, alignItems: 'center' }}>
        {SETLIST.map((s, j) => (
          <div key={j} style={{ flex: 1, height: 3, background: j < i ? (dark ? COL.peri : COL.glow) : j === i ? (dark ? COL.ink : '#fff') : dark ? 'rgba(10,11,27,.15)' : 'rgba(255,255,255,.18)', position: 'relative' }} />
        ))}
        <span style={{ fontFamily: F.mono, fontSize: 15, color: sub, letterSpacing: '.2em', marginLeft: 12 }}>RANK #02</span>
      </div>
    </AbsoluteFill>
  );
};

export const Flash: React.FC<{ t: number; at: number; dur?: number; color?: string; peak?: number }> = ({ t, at, dur = 0.12, color = '#FFFFFF', peak = 0.85 }) => {
  if (t < at || t > at + dur * 4) return null;
  return <AbsoluteFill style={{ background: color, opacity: peak * Math.exp(-(t - at) / dur), pointerEvents: 'none' }} />;
};

export const Vignette: React.FC<{ k?: number; color?: string }> = ({ k = 0.7, color = '5,6,20' }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 70% at 50% 48%, transparent 45%, rgba(${color},${k}) 100%)`, pointerEvents: 'none' }} />
);

export { prog, lerp, clamp01, EZ, noise, rng };

// ---------- 生成视频（H3）：按「片段时间 = c0 + (t − t0) × rate」接进时间轴；没有视频时回落到底图 ----------
/** H3 片段（public/assets/09_开场_Gemini/clips/…）；值为 null 时用静态底图 */
export const CLIPS: Record<string, string | null> = {
  poster: 'clips/poster/h3_20261206_111135_aee2bc189a29.mp4',
  stage: 'clips/stage_mid/h3_20261206_113344_4891fde476ff.mp4',
  /** 人声用第一版远景片段的声音（用户点名：那条的声音更好） */
  voice: 'clips/stage/h3_20261206_111815_a368bb5ac784.mp4',
  /** 高潮背影：紧贴 → 拉远 */
  arena: 'clips/arena/h3_20261206_114804_06b23f12765a.mp4',
};
export const Clip: React.FC<{ name: string; plate: string; t0: number; c0: number; rate?: number; style?: React.CSSProperties; imgStyle?: React.CSSProperties }> = ({ name, plate, t0, c0, rate = 1, style, imgStyle }) => {
  const src = CLIPS[name];
  const s: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, objectFit: 'cover', ...imgStyle };
  if (!src) return <Img src={G(`plates/${plate}`)} style={{ ...s, ...style }} />;
  return (
    <Sequence from={Math.round(t0 * 30)} layout="none">
      <OffthreadVideo src={G(src)} muted startFrom={Math.round(c0 * 30)} playbackRate={rate} style={{ ...s, ...style }} />
    </Sequence>
  );
};

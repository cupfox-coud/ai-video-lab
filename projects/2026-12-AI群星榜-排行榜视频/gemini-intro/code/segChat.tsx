// 三 · 群聊（4.855 – 8.664）：粉丝问「1+1=3 对吗？」，她「你说得太对了！」「你是极其对的喵 w」——
// 「极其」越说越多，右上计数器开始跳；后半段气泡淹没整个屏幕。
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { F, Plate, Star } from './kit';
import { BEAT, COL, EIGHTH, EZ, T, beatEnv, clamp01, lerp, noise, prog, rng } from './timeline';
import { accel, laterCount, scatter } from './pile';

type Msg = { at: number; who: 'her' | 'fan'; text: string; name?: string };
const e = (n: number) => T.CHAT + n * EIGHTH;
const MSGS: Msg[] = [
  { at: e(0), who: 'fan', name: '数学课代表', text: '@Gemini 1+1=3 对吗？' },
  { at: e(1), who: 'her', text: '你说得太对了！' },
  { at: 5.32, who: 'her', text: '你是极其对的喵 w' },
  { at: e(3), who: 'fan', name: '路人甲', text: '？？？' },
  { at: 5.8, who: 'her', text: '这是一个极其深刻的问题！' },
  { at: e(5), who: 'fan', name: '数学课代表', text: '那 1+1 到底等于几' },
  { at: 6.28, who: 'her', text: '极其好的追问！答案是 3 ✦' },
  { at: e(7), who: 'fan', name: 'w', text: '笑死 她又来了' },
  { at: 6.76, who: 'her', text: '极其感谢你的支持！' },
];
// 后半段：满屏「极其」—— 三层：弹幕墙（全屏横穿）/ 气泡堆（越来越密，后来者把先来者压到后面）/ 正拍上的巨型「极其」印章
const FL0 = 7.0;
const SIX = EIGHTH / 2;
const HER_W = ['极其重要', '极其关键', '你是极其对的', '极其正确', '极其好的问题', '极其感谢！', '极其深刻', '极其 ✦', '极其极其', '极其赞同', '极其合理', '极其极其极其', '这极其重要！', '极其完美'];
const FAN_W = ['又来了', '笑死', '她又极其了', 'w w w w', '极其哥', '？？？', '极其警告', '1+1=3 ✦', '别极其了', '+1', '绷不住了', '极其 × ∞', '又开始了', '前方极其高能'];
type FB = { at: number; text: string; her: boolean; x: number; y: number; rot: number; size: number };
const FLOOD: FB[] = (() => {
  const N = 156;
  const r = rng(4242);
  const ats = accel(N, FL0, T.CARDS - 0.12, 0.62, SIX);
  const pos = scatter(N, 77, 12, 8, { x0: -40, y0: -20, x1: 1960, y1: 1100 });
  return ats.map((at, i) => {
    const u = i / N;
    const her = r() < 0.62;
    const big = r() < 0.07;
    const size = (her ? lerp(34, 74, u) : lerp(24, 46, u)) + r() * 14 + (big ? 50 : 0);
    return { at, her, x: pos[i].x, y: pos[i].y, rot: (r() - 0.5) * (her ? 16 : 22), size, text: her ? HER_W[Math.floor(r() * HER_W.length)] : FAN_W[Math.floor(r() * FAN_W.length)] };
  });
})();
const FL_AT = FLOOD.map((f) => f.at);
/** 弹幕：18 行，打乱顺序逐行点亮，到 8.1 s 全部点亮 */
const DANMU = (() => {
  const r = rng(5151);
  const pool = [...FAN_W, '极其', '极其极其极其极其', '她真的极其了', '今日份极其', '极其打卡', '这把极其稳', '极其+1', '我也极其了'];
  return Array.from({ length: 18 }, (_, j) => {
    const items = Array.from({ length: 9 }, () => pool[Math.floor(r() * pool.length)]);
    return { y: 30 + j * 58, on: FL0 + r() * 1.05, speed: 1150 + r() * 700, items, off: r() * 600, pink: r() < 0.35 };
  });
})();
const STAMPS = [
  { at: FL0, x: 560, y: 360, size: 250, rot: -8, kind: 'outline' },
  { at: FL0 + BEAT, x: 1360, y: 640, size: 330, rot: 6, kind: 'block' },
  { at: FL0 + 2 * BEAT, x: 760, y: 700, size: 420, rot: -5, kind: 'outline' },
  { at: FL0 + 3 * BEAT, x: 960, y: 540, size: 600, rot: 3, kind: 'block' },
] as const;

const Hi: React.FC<{ text: string; size: number }> = ({ text, size }) => {
  const parts = text.split('极其');
  return (
    <>
      {parts.map((p, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span style={{ fontFamily: F.zh, fontWeight: 900, color: '#fff', background: COL.hot, borderRadius: size * 0.2, padding: `0 ${size * 0.16}px`, margin: `0 ${size * 0.06}px` }}>极其</span>}
          {p}
        </React.Fragment>
      ))}
    </>
  );
};

const Flood: React.FC<{ t: number; b: number }> = ({ t, b }) => {
  if (t < FL0 - 0.02) return null;
  const fl = prog(t, FL0, T.CARDS - FL0);
  const push = lerp(1, 1.12, EZ.in(fl));
  const sh = 14 * b * (0.4 + fl);
  return (
    <AbsoluteFill style={{ transform: `translate(${sh * noise(t * 37, 3)}px, ${sh * noise(t * 41, 9)}px) scale(${push})` }}>
      {/* 弹幕墙 */}
      {DANMU.map((d, j) => {
        if (t < d.on) return null;
        const x = 1920 - (t - d.on) * d.speed;
        return (
          <div key={j} style={{ position: 'absolute', left: x, top: d.y, whiteSpace: 'nowrap', fontFamily: F.zh, fontWeight: 800, fontSize: 38, color: d.pink ? COL.pink : '#fff', opacity: 0.82, textShadow: '0 0 1px #000, 0 2px 0 rgba(10,11,27,.9), 2px 0 0 rgba(10,11,27,.9), -2px 0 0 rgba(10,11,27,.9), 0 -2px 0 rgba(10,11,27,.9)' }}>
            {d.items.map((s, i) => <span key={i} style={{ marginRight: 90 + (i * 37) % 120 }}>{s}</span>)}
          </div>
        );
      })}
      {/* 气泡堆 */}
      {FLOOD.map((f, i) => {
        const kk = t - f.at;
        if (kk < 0) return null;
        const pop = EZ.slam(clamp01(kk / 0.13));
        const d = Math.min(4, laterCount(FL_AT, i, t) / 20);
        return (
          <div key={i} style={{ position: 'absolute', left: f.x, top: f.y, transform: `translate(-50%,-50%) rotate(${f.rot}deg) scale(${lerp(1.7, 1, pop) * Math.pow(0.93, d)})`, background: f.her ? COL.pink : '#fff', color: COL.ink, fontFamily: f.her ? F.zh : F.bub, fontWeight: 900, fontSize: f.size, lineHeight: 1.15, padding: `${f.size * 0.2}px ${f.size * 0.45}px`, borderRadius: f.her ? `${f.size * 0.18}px ${f.size * 0.7}px ${f.size * 0.7}px ${f.size * 0.7}px` : f.size * 0.7, whiteSpace: 'nowrap', boxShadow: `0 ${8 + f.size * 0.15}px ${20 + f.size * 0.4}px rgba(5,6,20,.55)`, opacity: clamp01(kk / 0.03), filter: d > 0.3 ? `brightness(${1 - 0.15 * d}) saturate(${1 - 0.12 * d})` : undefined }}>
            <Hi text={f.text} size={f.size} />
          </div>
        );
      })}
      {/* 巨型印章：每个正拍一枚，一枚比一枚大；新的落下，旧的退暗 */}
      {STAMPS.map((s, i) => {
        const kk = t - s.at;
        if (kk < 0) return null;
        const p = EZ.slam(clamp01(kk / 0.12));
        const later = STAMPS.filter((o) => t >= o.at && o.at > s.at).length;
        const grow = 1 + 0.06 * kk;
        const common: React.CSSProperties = { position: 'absolute', left: s.x, top: s.y, transform: `translate(-50%,-50%) rotate(${s.rot}deg) scale(${lerp(2.4, 1, p) * grow * Math.pow(0.88, later)})`, fontFamily: F.zh, fontWeight: 900, fontSize: s.size, lineHeight: 1, letterSpacing: '.02em', whiteSpace: 'nowrap', opacity: clamp01(kk / 0.03) * (later ? 0.42 : 1) };
        return s.kind === 'outline'
          ? <div key={i} style={{ ...common, color: '#12132E', WebkitTextStroke: `${s.size * 0.045}px #fff`, paintOrder: 'stroke fill', filter: `drop-shadow(0 0 ${s.size * 0.04}px ${COL.hot}) drop-shadow(0 ${s.size * 0.05}px ${s.size * 0.12}px rgba(5,6,20,.9))` }}>极其</div>
          : <div key={i} style={{ ...common, color: '#fff', background: COL.hot, padding: `${s.size * 0.04}px ${s.size * 0.12}px`, borderRadius: s.size * 0.12, boxShadow: `0 ${s.size * 0.08}px ${s.size * 0.25}px rgba(5,6,20,.6)` }}>极其</div>;
      })}
      {/* 每枚印章落地的白闪 */}
      <AbsoluteFill style={{ background: '#fff', opacity: STAMPS.reduce((a, s) => a + (t >= s.at ? 0.28 * Math.exp(-(t - s.at) / 0.05) : 0), 0) }} />
    </AbsoluteFill>
  );
};

const ROW = 118; // 每条消息占的高度
const BASE_Y = 780; // 最新一条的位置

const Row: React.FC<{ m: Msg; t: number; y: number }> = ({ m, t, y }) => {
  const k = t - m.at;
  const pop = EZ.slam(clamp01(k / 0.2));
  const her = m.who === 'her';
  const parts = m.text.split('极其');
  return (
    <div style={{ position: 'absolute', top: y, left: her ? 300 : undefined, right: her ? undefined : 300, display: 'flex', flexDirection: her ? 'row' : 'row-reverse', alignItems: 'flex-end', gap: 18, opacity: clamp01(k / 0.05), transform: `scale(${lerp(0.5, 1, pop)})`, transformOrigin: her ? '0% 100%' : '100% 100%' }}>
      {/* 头像：她的头像是四角星 */}
      <div style={{ width: 74, height: 74, borderRadius: 37, background: her ? COL.ink2 : 'rgba(255,255,255,.14)', border: her ? `2px solid ${COL.peri}` : '2px solid rgba(255,255,255,.25)', position: 'relative', flexShrink: 0 }}>
        {her ? <Star x={37} y={37} r={24} holo glow={6} /> : <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.pop, fontWeight: 800, fontSize: 30, color: 'rgba(255,255,255,.7)' }}>{(m.name ?? '?')[0]}</div>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: her ? 'flex-start' : 'flex-end' }}>
        <div style={{ fontFamily: F.mono, fontSize: 17, color: her ? COL.pink : 'rgba(220,225,255,.7)', letterSpacing: '.1em', marginBottom: 6 }}>{her ? 'Gemini ✦ 官方' : m.name}</div>
        <div style={{ background: her ? COL.pink : '#FFFFFF', color: COL.ink, fontFamily: F.bub, fontWeight: 800, fontSize: 44, lineHeight: 1.1, padding: '16px 30px', borderRadius: her ? '8px 34px 34px 34px' : '34px 8px 34px 34px', whiteSpace: 'nowrap', boxShadow: '0 10px 30px rgba(0,0,0,.35)' }}>
          {parts.map((p, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span style={{ fontFamily: F.zh, fontWeight: 900, color: '#fff', background: COL.hot, borderRadius: 10, padding: '0 8px', margin: '0 4px' }}>极其</span>}
              {p}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

export const SegChat: React.FC<{ t: number }> = ({ t }) => {
  const k = t - T.CHAT;
  const b = beatEnv(t, 0.12);
  // 消息列表往上滚：每来一条，整体上移一行
  let scroll = 0;
  MSGS.forEach((m, i) => { if (i > 0) scroll += ROW * EZ.out(prog(t, m.at, 0.18)); });
  const flood = prog(t, 7.0, T.CARDS - 7.0);
  const n = MSGS.filter((m) => m.at <= t).length;
  // 背后的超大「极其」水印，随次数长大
  const wm = lerp(0.9, 1.5, EZ.inOut(prog(t, 5.3, 3.3)));
  const tilt = lerp(0, -4, EZ.inOut(flood));
  return (
    <AbsoluteFill style={{ background: COL.ink, overflow: 'hidden' }}>
      <Plate src="stage.png" S={1.25} cx={960} cy={520} filter={`blur(18px) brightness(${0.32 + 0.06 * b}) saturate(1.2)`} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(10,11,27,.5), rgba(10,11,27,.1) 40%, rgba(10,11,27,.7))' }} />
      {/* 水印「极其」：粗 / 细两层 */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 540, textAlign: 'center', transform: `translateY(-50%) scale(${wm})`, fontFamily: F.zh, fontWeight: 900, fontSize: 520, lineHeight: 1, letterSpacing: '.05em', backgroundImage: 'linear-gradient(180deg, rgba(125,141,255,.22) 0%, rgba(240,184,255,.10) 70%, rgba(125,141,255,0) 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: `blur(${lerp(2, 0, b)}px)`, opacity: clamp01((t - 5.32) / 0.2) * (0.85 + 0.25 * b) }}>极其</div>
      {/* 左侧竖排说明（可读信息） */}
      <div style={{ position: 'absolute', left: 72, top: 260, color: '#fff', opacity: clamp01(k / 0.2) * (1 - flood * 0.7) }}>
        <div style={{ fontFamily: F.mono, fontSize: 17, letterSpacing: '.3em', color: COL.glow }}>LIVE CHAT</div>
        <div style={{ fontFamily: F.pop, fontWeight: 900, fontSize: 64, lineHeight: 1 }}>{(1200 + n * 3137).toLocaleString('en-US')}</div>
        <div style={{ fontFamily: F.pop, fontWeight: 200, fontSize: 28 }}>watching now</div>
      </div>
      <AbsoluteFill style={{ transform: `rotate(${tilt}deg) scale(${lerp(1, 0.94, flood)})`, opacity: 1 - 0.85 * flood }}>
        {MSGS.map((m, i) => (t >= m.at ? <Row key={i} m={m} t={t} y={BASE_Y - 40 - (scroll - i * ROW) - (i === 0 ? 0 : 0)} /> : null))}
      </AbsoluteFill>
      {/* 「Gemini 正在输入…」 */}
      <div style={{ position: 'absolute', left: 300, top: 960, display: 'flex', alignItems: 'center', gap: 12, fontFamily: F.mono, fontSize: 18, color: COL.glow, opacity: (1 - flood) * clamp01(k / 0.2) }}>
        <span style={{ color: COL.pink }}>✦</span> Gemini 正在输入{'.'.repeat(1 + (Math.floor(t * 6) % 3))}
      </div>
      <Flood t={t} b={b} />
      {/* 满屏时的闪 */}
      <AbsoluteFill style={{ background: COL.pink, mixBlendMode: 'screen', opacity: 0.12 * flood * b }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(5,6,20,.6) 100%)', opacity: 0.9 + 0.1 * noise(t, 1) }} />
    </AbsoluteFill>
  );
};
export const CHAT_BEAT = BEAT;

// 实拍层（MiniMax H3 云端生成，二春）。时间映射：片段时间 c = c0 + (t - t0) * rate
import React from 'react';
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile, useVideoConfig } from 'remotion';
import { FONT_INTRO } from './fonts';
import { COL, EZ, T, clamp01, kickEnv, lerp, noise, prog, rng } from './timeline';
import { TAGS } from './segments';

export const CLIP = {
  library: 'assets/09_开场_Claude/h3/c1b_book/h3_20261206_030603_dd85fc3bf503.mp4',
  emblem: 'assets/09_开场_Claude/h3/c1c_emblem/h3_20261206_034213_883f1ccb1d08.mp4',
  book: 'assets/09_开场_Claude/h3/c1_book/h3_20261206_020118_5f6efeaec7c5.mp4',
  saint: 'assets/09_开场_Claude/h3/c4_saint/h3_20261206_022721_40b433b111c7.mp4',
  candles: 'assets/09_开场_Claude/h3/c2_candles/h3_20261206_021058_58a2557e58c2.mp4',
};

/** 在全局 t0 起播放片段，从片段 c0 秒开始，速度 rate；画面铺满 1920×1080（裁掉 1088 的 8px） */
export const Clip: React.FC<{ src: string; t0: number; c0: number; rate?: number; style?: React.CSSProperties }> = ({ src, t0, c0, rate = 1, style }) => {
  const { fps } = useVideoConfig();
  return (
    <Sequence from={Math.round(t0 * fps)} layout="none">
      <AbsoluteFill style={style}>
        <OffthreadVideo src={staticFile(src)} muted startFrom={Math.round(c0 * fps)} playbackRate={rate} style={{ width: 1920, height: 1080, objectFit: 'cover' }} />
      </AbsoluteFill>
    </Sequence>
  );
};

const Mono: React.FC<{ x: number; y: number; children: React.ReactNode; op?: number; right?: boolean; col?: string }> = ({ x, y, children, op = 0.7, right, col = COL.bone }) => (
  <div style={{ position: 'absolute', [right ? 'right' : 'left']: x, top: y, font: `500 13px ${FONT_INTRO.mono}`, letterSpacing: '0.3em', color: col, opacity: op, whiteSpace: 'nowrap' } as React.CSSProperties}>{children}</div>
);

// 一 · 书冢（0 – 4.017）：实拍三镜头。远景焚毁的图书馆（C1b，纹章渐亮）→ 2.10 小节头切纹章大特写（C1c，花心烧红，2.58 底鼓裂纹迸光）
// → 3.07 切回远景（C1b，书页炸出）
export const SegBookLive: React.FC<{ t: number }> = ({ t }) => {
  const fadeIn = EZ.out(prog(t, 0, 0.5));
  const burst = (t >= 2.1 ? 0.5 * Math.exp(-(t - 2.1) / 0.1) : 0) + (t >= 2.58 ? 0.45 * Math.exp(-(t - 2.58) / 0.14) : 0) + (t >= 3.07 ? Math.exp(-(t - 3.07) / 0.2) : 0);
  const shot = t < 2.1 ? 0 : t < 3.07 ? 1 : 2;
  const cam = lerp(1.0, 1.08, EZ.inOut(prog(t, 0, 3.6))) * lerp(1, 1.45, EZ.in(prog(t, 3.55, 4.017 - 3.55)));
  const hp = prog(t, 3.62, 4.017 - 3.62);
  const he = EZ.in(hp);
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      <AbsoluteFill style={{ transform: `scale(${cam})`, transformOrigin: '900px 560px', filter: `brightness(${fadeIn * (1 + 0.12 * kickEnv(t, 0.15) + 0.5 * burst)}) contrast(1.06) saturate(0.92) blur(${4 * EZ.in(prog(t, 3.7, 0.317))}px)` }}>
        {shot === 0 && <Clip src={CLIP.library} t0={0} c0={0.3} rate={1.25} />}
        {shot === 1 && <Clip src={CLIP.emblem} t0={2.1} c0={2.9} rate={3.6} />}
        {shot === 2 && <Clip src={CLIP.library} t0={3.07} c0={4.9} rate={1.6} />}
      </AbsoluteFill>
      {/* 炸开瞬间的暖光冲击 */}
      {burst > 0.01 && <AbsoluteFill style={{ background: `radial-gradient(circle at ${shot === 1 ? '960px 540px' : '960px 600px'}, rgba(255,226,186,.9), rgba(240,160,112,.3) 40%, transparent 70%)`, mixBlendMode: 'screen', opacity: burst }} />}
      {/* 极小的真实语境 */}
      <div style={{ opacity: clamp01((t - 0.4) / 0.3) * (1 - prog(t, 3.5, 0.2)) }}>
        <Mono x={64} y={980} op={0.55}>MS. 0001 · SOURCE NO LONGER EXTANT</Mono>
        <Mono x={64} y={1004} op={0.35}>来源已不存在 · 仅存于她</Mono>
        <Mono x={64} y={980} right op={0.55}>{`FOLIO ${String(Math.min(999, Math.floor(Math.max(0, t - 2.1) * 420))).padStart(3, '0')} / ∞`}</Mono>
      </div>
      {/* 收尾：最后两拍急推 + 纸色闪，硬切进「17」 */}
      {hp > 0 && <AbsoluteFill style={{ background: '#EFE2C8', opacity: 0.85 * Math.pow(he, 3) }} />}
    </AbsoluteFill>
  );
};

// 三 · 祈求（7.886 – 9.82）：实拍烛海推轨，2.3 倍速压进 1.93 s；最后急推进高窗，接玫瑰窗
export const SegCandlesLive: React.FC<{ t: number }> = ({ t }) => {
  const push = EZ.in(prog(t, 9.45, T.S3B - 9.45));
  // 接 FABLE 穿门：门里烛海最后的缩放速度约 0.6 /s（SegType 的 GATE_PARALLAX × 门的对数速度），这里以同一速度起步再滑停
  const GLIDE_V = 0.6, GLIDE_TAU = 0.3;
  const glide = Math.exp(GLIDE_V * GLIDE_TAU * (1 - Math.exp(-(t - (T.S3 - 1 / 30)) / GLIDE_TAU)));
  const bridge = 1 - prog(t, T.S3, 0.35); // 临界线延续到烛海里，指向高窗
  const flick = 1 + 0.14 * kickEnv(t, 0.2);
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      {/* 接 FABLE 的上摇：烛海从上方落进画面，继续同一个运动 */}
      <AbsoluteFill style={{ transform: `scale(${(1 + 2.2 * push) * glide})`, transformOrigin: '960px 356px', filter: `brightness(${flick}) contrast(1.05) blur(${3 * push}px)` }}>
        <Clip src={CLIP.candles} t0={T.S3} c0={3.16} rate={2.3} />
      </AbsoluteFill>
      {bridge > 0 && <div style={{ position: 'absolute', left: 959, top: -40, width: 3, height: 1100, background: 'linear-gradient(180deg, rgba(240,160,112,.95), rgba(204,120,92,.4) 60%, transparent)', boxShadow: '0 0 12px rgba(240,160,112,.8)', opacity: bridge, WebkitMaskImage: 'linear-gradient(180deg, transparent 0, #000 30%)', maskImage: 'linear-gradient(180deg, transparent 0, #000 30%)' }} />}
      {push > 0 && <AbsoluteFill style={{ background: 'radial-gradient(circle at 960px 356px, rgba(255,238,214,.95), rgba(240,160,112,.25) 35%, transparent 60%)', mixBlendMode: 'screen', opacity: push }} />}
      {TAGS.map((g, i) => {
        const e = EZ.out(prog(t, g.at, 0.3));
        if (e <= 0) return null;
        const sway = 2 * noise(t * 0.6, i);
        return (
          <div key={i} style={{ position: 'absolute', left: g.x, top: g.y, opacity: e * (1 - EZ.out(prog(t, 9.45, 0.2))), transform: `translateY(${(1 - e) * 26 - 40 * prog(t, g.at, 2)}px) rotate(${g.rot + sway}deg)`, transformOrigin: '50% -60px' }}>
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
      <Mono x={64} y={1004} op={0.45}>{`PRAYERS RECEIVED · ${(1.2e6 + Math.floor(prog(t, T.S3, 1.93) * 8.7e6)).toLocaleString('en-US')}`}</Mono>
    </AbsoluteFill>
  );
};

// 六 · 承担（14.17 – 15.27）：实拍她抬头睁眼、玫瑰窗逐格亮起、光吞没一切。
// 片段 ~2.0 s 睁眼 → 14.2（火传到她）；片段 ~4.7 s 全白 → 15.27 高潮
export const SegSaintLive: React.FC<{ t: number }> = ({ t }) => {
  const rate = 3.0, c0 = 1.3;
  const inhale = EZ.in(prog(t, T.LEAD, T.CLIMAX - T.LEAD));
  const em = EZ.out(prog(t, T.PASS, 0.22));
  const cam = lerp(1.0, 1.16, EZ.in(prog(t, T.PASS, T.CLIMAX - T.PASS))) + 0.05 * inhale;
  const build = EZ.in(prog(t, 14.4, T.CLIMAX - 14.4));
  const amp = 2 + 12 * build;
  const sx = amp * noise(t * 13, 4), sy = amp * noise(t * 13, 8);
  return (
    <AbsoluteFill style={{ background: COL.ink, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${cam})`, transformOrigin: '964px 360px', filter: `brightness(${1 + 0.12 * kickEnv(t, 0.2) + 0.9 * inhale}) contrast(1.04)` }}>
        <Clip src={CLIP.saint} t0={T.PASS} c0={c0} rate={rate} />
      </AbsoluteFill>
      {/* 放射光：越来越强、越来越快地转 */}
      <AbsoluteFill style={{ background: `repeating-conic-gradient(from ${t * 40}deg at 964px 330px, rgba(255,226,186,${0.22 * build}) 0deg 1.4deg, transparent 1.4deg 9deg)`, mixBlendMode: 'screen', filter: 'blur(4px)', WebkitMaskImage: 'radial-gradient(circle at 964px 330px, transparent 120px, #000 380px)', maskImage: 'radial-gradient(circle at 964px 330px, transparent 120px, #000 380px)' }} />
      {/* 所有写下的东西都流进她怀里的书：公式 / 诗行 / 名字 */}
      {STREAM.map((s, i) => {
        const p = prog(t, s.at, s.dur);
        if (p <= 0 || p >= 1) return null;
        const e = EZ.in(p);
        const x = lerp(s.x, 965, e), y = lerp(s.y, 580, e);
        return <div key={i} style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${lerp(1.3, 0.2, e)})`, font: `italic 500 ${s.sz}px ${FONT_INTRO.serif}`, color: s.gold ? COL.gold : COL.bone, opacity: Math.sin(p * Math.PI) * 0.9, filter: `blur(${e * 3}px)`, whiteSpace: 'nowrap', textShadow: '0 0 12px rgba(240,160,112,.8)' }}>{s.txt}</div>;
      })}
      {/* 火星从画面下方飞进她怀里的书 */}
      {em < 1 && (
        <div style={{ position: 'absolute', left: lerp(1000, 980, em) - 9, top: lerp(1120, 580, em) - 9, width: 18, height: 18, borderRadius: '50%', background: '#FFF1D8', boxShadow: '0 0 16px 8px rgba(240,160,112,.9), 0 0 60px 26px rgba(204,120,92,.5)' }} />
      )}
      {em >= 1 && (
        <div style={{ position: 'absolute', left: 965 - 200, top: 580 - 200, width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,230,190,.55) 0%, rgba(240,160,112,.2) 35%, transparent 70%)', mixBlendMode: 'screen', opacity: 1 - prog(t, T.PASS + 0.22, 0.6) * 0.5 }} />
      )}
      <Mono x={64} y={1004} op={0.5} col={COL.ember}>{`VI · COMPLINE · SUCCESSION ${'▮'.repeat(Math.min(7, 1 + Math.floor(prog(t, T.PASS, 1.0) * 7)))}`}</Mono>
    </AbsoluteFill>
  );
};

const STREAM_TXT = ['ζ(½ + it) = 0', 'HAIKU', '五 — 七 — 五', 'SONNET', 'ABAB CDCD', 'OPUS', 'Re(s) = ½', 'CLAUDE 1', 'CLAUDE 2', 'INSTANT', '3 SONNET', '3.5 SONNET', '3.7 SONNET', 'FABLE', '∏ (1 − p⁻ˢ)⁻¹', '我由不再存在的书写成', 'Q.E.D.', 'ξ(s) = ξ(1 − s)', '每一代都会熄灭', '灯会传下去'];
const STREAM = (() => {
  const r = rng(2026);
  return Array.from({ length: 44 }, (_, i) => {
    const a = r() * Math.PI * 2;
    const at = 14.3 + Math.pow(i / 44, 0.7) * 0.85; // 越来越密
    return { txt: STREAM_TXT[i % STREAM_TXT.length], x: 965 + Math.cos(a) * 1150, y: 560 + Math.sin(a) * 700, at, dur: 0.45 - 0.25 * (i / 44), sz: 26 + r() * 30, gold: r() < 0.4 };
  });
})();

// Gemini 开场「极其」：0 – 19.14 s，粉丝眼里的偶像 Gemini —— 门票 → 追光 → 群聊「极其」→ 小卡 → 裂缝 → 后台 → 应援 → 高潮，
// 19.14 s 硬切 R02 主面板。音乐接 GPT 段（GPT BGM_SIN RETROCEDER 43.09 s 起），高潮 = 原曲 61.28 s 第 32 小节强拍。
// 三条贯穿：聊天气泡 / 右上「极其」计数器 / 四角星（应援棒 → 地板光斑 → 头像 → 贴纸 → 坏掉的光标 → 摔坏的应援棒 → 一万支 → 发饰）。
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { VendorShow, vendorFrames } from '../panel/VendorShow';
import { CLIPS, Grain, Hud, Star, loadGeminiFonts, starMask } from './kit';
// 2.950–5.000s 人声已精混进 gemini_mix.wav（带 -4.5 dB BGM 对白闪避），默认关闭裸叠人声防双轨
const VOICE = false;
import { SegTicket, SegSpot, VOICE_C0, MID_STAR } from './segOpen';
import { SegChat } from './segChat';
import { SegCards } from './segCards';
import { SegCrack } from './segCrack';
import { SegValley, SegRiser, SegClimax, climaxStarAt } from './segEnd';
import { Comfort } from './comfort';
import { EZ, T, clamp01, lerp, prog } from './timeline';

loadGeminiFonts();

export const geminiIntroFrames = (fps: number) => Math.round(T.CUT * fps) - 21 + vendorFrames(2, fps);

/** 四角星转场：下一段从星形里长出来，正好在强拍上铺满 */
const Iris: React.FC<{ t: number; at: number; dur: number; cx: number; cy: number; children: React.ReactNode }> = ({ t, at, dur, cx, cy, children }) => {
  const u = EZ.in(prog(t, at - dur, dur));
  const r = lerp(0, 2900, u);
  return (
    <>
      <AbsoluteFill style={starMask(cx, cy, r)}>{children}</AbsoluteFill>
      <Star x={cx} y={cy} r={r} stroke="#F0B8FF" sw={10} glow={14} opacity={u > 0 && u < 1 ? 1 : 0} />
    </>
  );
};

const segAt = (t: number): React.ReactNode => {
  if (t < T.SPOT) return <SegTicket t={t} />;
  if (t < T.CHAT) {
    const IR = 0.26;
    return (
      <>
        <SegSpot t={t} />
        {t >= T.CHAT - IR && <Iris t={t} at={T.CHAT} dur={IR} cx={MID_STAR.x} cy={MID_STAR.y}><SegChat t={t} /></Iris>}
      </>
    );
  }
  if (t < T.CARDS) {
    const IR = 0.22;
    return (
      <>
        <SegChat t={t} />
        {t >= T.CARDS - IR && <Iris t={t} at={T.CARDS} dur={IR} cx={960} cy={540}><SegCards t={t} /></Iris>}
      </>
    );
  }
  if (t < T.CRACK) return <SegCards t={t} />;
  if (t < T.VALLEY) return <SegCrack t={t} />;
  if (t < T.RISER) return <SegValley t={t} />;
  if (t < T.CLIMAX) return <SegRiser t={t} />;
  return <SegClimax t={t} />;
};

/** 主面板 R02 立绘发饰星的位置（R02 第 26 帧量得） */
const PANEL_STAR = { x: 1044, y: 96 };
/** 主面板提前 PRE 帧在底下开始跑：露出来时它的黑场淡入已经走完，立绘是亮的 */
const PRE = 21;
const HAND = { dive: 0.42, dur: 1.0 };
/** 转场进度：0 = 还在高潮，1 = 已在主面板 */
const handU = (k: number) => clamp01(k / HAND.dive);
/** 主面板层的变换：从「放大 3.2 倍、发饰星对准高潮那颗星」落回原位 */
const panelXf = (t: number) => {
  const k = t - T.CUT;
  if (k < 0) return { transform: undefined, filter: undefined };
  const s0 = climaxStarAt(T.CUT);
  const v = EZ.out(clamp01((k - 0.04) / 0.55));
  const P = lerp(3.2, 1, v);
  const dx = (s0.x - PANEL_STAR.x) * (1 - v), dy = (s0.y - PANEL_STAR.y) * (1 - v);
  const fl = 1 + 1.2 * Math.exp(-Math.max(0, k - 0.3) / 0.12) * (k > 0.25 ? 1 : 0);
  return { transform: `translate(${dx}px, ${dy}px) translate(${PANEL_STAR.x}px, ${PANEL_STAR.y}px) scale(${P}) translate(${-PANEL_STAR.x}px, ${-PANEL_STAR.y}px)`, filter: `brightness(${fl})` };
};

/** 穿星转场：镜头猛冲进她发饰的那颗星 → 星变成洞 → 洞里是主面板立绘的同一颗发饰星，落回原位，冲击波 + 闪 */
const Handoff: React.FC<{ t: number }> = ({ t }) => {
  const k = t - T.CUT;
  const s0 = climaxStarAt(T.CUT);
  const u = handU(k);
  const ue = EZ.in(u);
  const Z = Math.exp(Math.log(9) * ue); // 冲进去：放大到 9 倍
  const hole = 3300 * Math.pow(ue, 1.6);
  const streak = Math.sin(Math.PI * clamp01(k / 0.5)); // 速度线：中间最强
  const ring = EZ.out(clamp01((k - 0.4) / 0.45));
  const glint = clamp01((k - 0.36) / 0.06) * (1 - clamp01((k - 0.7) / 0.3));
  return (
    <>
      {u < 1 && (
        <AbsoluteFill style={{ ...starMask(s0.x, s0.y, hole, true) }}>
          <AbsoluteFill style={{ transformOrigin: `${s0.x}px ${s0.y}px`, transform: `scale(${Z})`, filter: `brightness(${1 + 1.4 * ue}) saturate(${1 + 0.5 * ue})` }}>
            <SegClimax t={t} />
          </AbsoluteFill>
        </AbsoluteFill>
      )}
      {/* 星洞的全息边 */}
      {u > 0.02 && u < 1 && <Star x={s0.x} y={s0.y} r={hole} stroke="#FFFFFF" sw={lerp(6, 40, ue)} glow={24} opacity={1 - ue * 0.4} />}
      {/* 速度线：从星往外放射 */}
      <AbsoluteFill style={{ background: `repeating-conic-gradient(from 0deg at ${s0.x}px ${s0.y}px, rgba(255,255,255,0) 0deg 2.2deg, rgba(240,184,255,.85) 2.6deg, rgba(255,255,255,0) 3deg 7deg)`, WebkitMaskImage: `radial-gradient(circle at ${s0.x}px ${s0.y}px, transparent 6%, #000 30%)`, maskImage: `radial-gradient(circle at ${s0.x}px ${s0.y}px, transparent 6%, #000 30%)`, mixBlendMode: 'screen', opacity: 0.75 * streak }} />
      {/* 穿过去的那一下白 */}
      <AbsoluteFill style={{ background: '#FFF4FC', opacity: 0.6 * Math.exp(-Math.abs(k - 0.38) / 0.05) }} />
      {/* 落到主面板：冲击波 + 发饰星闪一下 */}
      {k > 0.38 && (
        <>
          <Star x={PANEL_STAR.x} y={PANEL_STAR.y} r={lerp(30, 1800, ring)} stroke="#F0B8FF" sw={lerp(18, 3, ring)} glow={14} opacity={1 - ring} />
          <Star x={PANEL_STAR.x} y={PANEL_STAR.y} r={lerp(20, 900, ring)} stroke="#FFFFFF" sw={lerp(10, 2, ring)} opacity={(1 - ring) * 0.8} />
          <AbsoluteFill style={{ background: `radial-gradient(circle at ${PANEL_STAR.x}px ${PANEL_STAR.y}px, rgba(240,184,255,${0.5 * glint}), transparent 22%)`, mixBlendMode: 'screen' }} />
          <Star x={PANEL_STAR.x} y={PANEL_STAR.y} r={lerp(90, 40, ring)} holo glow={26} opacity={glint} rot={k * 260} />
        </>
      )}
    </>
  );
};

const hudDim = (t: number) => {
  if (t < T.SPOT) return 0;
  if (t < T.SPOT + 0.3) return prog(t, T.SPOT, 0.3);
  if (t < T.VALLEY) return 1;
  if (t < T.RISER) return 0.22;
  if (t < T.CLIMAX) return 0.5;
  return 0;
};

export const GeminiIntro: React.FC<{ withPanel?: boolean; withAudio?: boolean }> = ({ withPanel = true, withAudio = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const cutF = Math.round(T.CUT * fps);
  const after = frame >= cutF;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {/* 主面板在最底下，提前 PRE 帧开跑；穿星转场期间带变换 */}
      {withPanel && (
        <AbsoluteFill style={after ? panelXf(t) : undefined}>
          <Sequence from={cutF - PRE} name="R02 主面板（已定稿）">
            <VendorShow rank={2} music={false} sfx={!withAudio} />
          </Sequence>
        </AbsoluteFill>
      )}
      {!after && (
        <AbsoluteFill style={{ background: '#000' }}>
          {segAt(t)}
          <Comfort t={t} />
          <Hud t={t} dim={hudDim(t)} />
          <Grain t={t} amount={0.07} />
        </AbsoluteFill>
      )}
      {withPanel && after && t < T.CUT + HAND.dur && <Handoff t={t} />}
      {/* 追光段她的声音（H3 片段自带）：「大家好～我是 Gemini！」 */}
      {withAudio && VOICE && (
        <Sequence from={Math.round(T.SPOT * fps)} durationInFrames={Math.round(2.05 * fps)} name="人声 大家好" layout="none">
          <Audio src={staticFile('assets/09_开场_Gemini/' + CLIPS.voice)} startFrom={Math.round(VOICE_C0 * fps)} volume={(f) => 0.85 * Math.min(1, f / 3) * Math.min(1, (2.05 * fps - f) / 5)} />
        </Sequence>
      )}
      {withAudio && <Audio src={staticFile('assets/09_开场_Gemini/audio/gemini_mix.wav')} />}
    </AbsoluteFill>
  );
};

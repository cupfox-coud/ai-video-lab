// GPT 开场 v2「古龙 · 吞金」：0 – 15.27 s 八段蒙太奇，15.27 s 的 drop 直接落在 R03 主面板上。
// 人设与分镜：04_项目企划/08_GPT_叙事人设_v2_古龙吞金.md；节拍：06_美术资产/08_音乐/GPT BGM_节拍.json；音乐：GPT_开场铺底.wav（-15 LUFS）
// 三条贯穿元素：绿色代码（每段一层）、右侧计数器（估值 → 压过 n / 32）、三道爪痕（她的印章）
// 衔接：定名后推到她脸部 2.2×，白金涌满；drop 那一拍面板以同样的 2.2× 机位、过曝状态出现，再拉远、回落曝光（不用黑帧）
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { VendorShow } from '../panel/VendorShow';
import { Corner, Counter, Flash, Grain, SLICE_LIFE, Slice, Vignette, shake } from './common';
import { SegDormant, SegHatch, SegHoard } from './segA';
import { SegShatter, SegSol, SegTerra, SegThrone } from './segB';
import { LOCK, PANEL_FACE, SegDraco, SegReveal } from './segC';
import { COL, E8, END, EZ, KICKS, PANEL_TAIL, SHATTER, T, lerp, prog } from './timeline';

// 龙爪（贯穿元素③）：每一下都把整帧劈开再合上
// 龙爪（贯穿元素③）：不放正中间，每一下都抓在那一段有信息的东西上
const SLASHES: { at: number; cx: number; cy: number; ang: number; bend?: number; len?: number; light?: string }[] = [
  { at: T.S2 + 0.02, cx: 1420, cy: 780, ang: -32, light: COL.green }, // 报纸：撕过全世界的提问栏
  { at: T.S2 + 2 * E8, cx: 560, cy: 820, ang: 40, bend: -40, len: 460, light: COL.green },
  { at: T.S3 + 8 * E8, cx: 1300, cy: 560, ang: -58, len: 480 }, // 估值：盖在最后一枚印章上
  { at: T.S4 + 0.02, cx: 520, cy: 740, ang: -22 }, // 领地：抓在群山上
  { at: KICKS[6], cx: 1460, cy: 780, ang: 56, bend: -40, len: 460 },
  ...KICKS.filter((x) => x >= T.S5 && x < T.S6).map((at, i) => ({ at, cx: i % 2 ? 1480 : 1380, cy: i % 2 ? 860 : 700, ang: i % 2 ? -30 : 30, bend: i % 2 ? 40 : -40, len: 420 })), // 王座：抓过对手名单
];

export const gptIntroFrames = (fps: number, withPanel = true) => Math.round((END + (withPanel ? PANEL_TAIL : 0)) * fps);

export const GptIntro: React.FC<{ withPanel?: boolean; withAudio?: boolean }> = ({ withPanel = true, withAudio = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const dropF = Math.round(T.DROP * fps);
  const after = t >= T.DROP;
  const audio = withAudio && <Audio src={staticFile('assets/09_开场_GPT/audio/gpt_mix.wav')} endAt={gptIntroFrames(fps, withPanel)} />;

  if (after) {
    // 面板：过曝（约 2.2 s 回落）+ 从她脸部 2.2× 拉远到 1×（2.6 s）+ 冲击波
    const flashK = Math.pow(1 - EZ.inOut(prog(t, T.DROP, 2.2)), 1.6);
    const whiteK = t < T.DROP + 0.034 ? 1 : 1 - EZ.inOut(prog(t, T.DROP + 0.034, 0.26)); // 白只顶一帧，立刻退成过曝的面板
    const pull = EZ.pro(prog(t, T.DROP, 2.6));
    const camS = lerp(2.2, 1, pull);
    const camX = lerp(960 - PANEL_FACE.x, 0, pull), camY = lerp(510 - PANEL_FACE.y, 0, pull);
    const hit = shake(t, T.DROP, 24, 0.5);
    const hit2 = shake(t, KICKS[17], 10, 0.3);
    return (
      <AbsoluteFill style={{ background: '#020308' }}>
        {audio}
        {withPanel && (
          <Sequence from={dropF} name="R03 主面板（已定稿）">
            <AbsoluteFill style={{ transform: `translate(${hit.x + hit2.x + camX}px, ${hit.y + hit2.y + camY}px) scale(${camS})`, transformOrigin: `${PANEL_FACE.x}px ${PANEL_FACE.y}px`, filter: flashK > 0.001 ? `brightness(${1 + 1.3 * flashK}) saturate(${1 + 0.3 * flashK}) blur(${2 * flashK * flashK}px)` : undefined }}>
              <VendorShow rank={3} music={false} sfx={!withAudio} />
              {flashK > 0.001 && <AbsoluteFill style={{ background: `radial-gradient(circle at ${PANEL_FACE.x}px ${PANEL_FACE.y + 200}px, rgba(255,244,232,${0.55 * flashK}) 0%, rgba(243,238,255,${0.35 * flashK}) 55%, rgba(183,163,255,${0.2 * flashK}) 100%)`, mixBlendMode: 'screen' }} />}
            </AbsoluteFill>
          </Sequence>
        )}
        {/* 冲击波：一圈余烬色、两圈白，从她脸上扩出去 */}
        {prog(t, T.DROP, 2.2) < 1 && (
          <AbsoluteFill style={{ mixBlendMode: 'screen', pointerEvents: 'none' }}>
            <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, overflow: 'visible' }}>
              {[0, 0.06, 0.16].map((d, i) => {
                const p = prog(t, T.DROP + d, 0.7);
                if (p <= 0 || p >= 1) return null;
                return <circle key={i} cx={960} cy={510} r={lerp(80, 2000, EZ.out(p))} fill="none" stroke={i === 1 ? COL.ember : '#FFF4E8'} strokeWidth={lerp(60, 2, p)} opacity={(1 - p) * 0.85} />;
              })}
            </svg>
          </AbsoluteFill>
        )}
        {whiteK > 0 && <AbsoluteFill style={{ background: 'radial-gradient(circle at 960px 510px, #FFFFFF 0%, #FFF4E8 50%, #F3EEFF 100%)', opacity: whiteK }} />}
      </AbsoluteFill>
    );
  }

  let seg: React.ReactNode;
  let dark = true;
  if (t < T.S2) seg = <SegDormant t={t} />;
  else if (t < T.S3) { seg = <SegHatch t={t} />; dark = t >= T.TICK; }
  else if (t < T.S4) seg = <SegHoard t={t} />;
  else if (t < T.S5) seg = <SegTerra t={t} />;
  else if (t < SHATTER.IN) seg = <SegThrone t={t} />;
  else if (t < SHATTER.OUT) seg = <SegShatter t={t} />;
  else if (t < T.S7) { seg = <SegSol t={t} />; dark = t >= KICKS[12]; }
  else if (t < T.S8) seg = <SegDraco t={t} />;
  else seg = <SegReveal t={t} />;

  const sl = SLASHES.filter((x) => t >= x.at && t < x.at + SLICE_LIFE).pop();
  if (sl && !(t >= SHATTER.IN && t < SHATTER.OUT)) seg = <Slice t={t} at={sl.at} cx={sl.cx} cy={sl.cy} ang={sl.ang} bend={sl.bend} len={sl.len ?? 560} light={sl.light}>{seg}</Slice>;

  const glare = t > KICKS[13] + 0.1 && t < T.S7; // 烧穿日面那段，HUD 让位
  const hudOp = t >= LOCK ? 1 - EZ.in(prog(t, LOCK, 0.3)) : t >= SHATTER.IN && t < SHATTER.OUT ? 0 : glare ? 0.25 : 1;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {audio}
      {seg}
      {dark && t >= T.S4 && <Vignette k={0.5} />}
      <Counter t={t} dark={dark} op={hudOp} />
      <Corner t={t} dark={dark} op={hudOp} />
      {/* 剪辑点：每段一闪 */}
      <Flash t={t} at={T.S2} dur={0.1} peak={0.6} />
      <Flash t={t} at={T.TICK} dur={0.12} peak={0.5} color="#5EE6B8" />
      <Flash t={t} at={T.S3} dur={0.14} peak={0.6} color="#5EE6B8" />
      <Flash t={t} at={T.S4} dur={0.16} peak={0.7} />
      <Flash t={t} at={T.S5} dur={0.18} peak={0.9} color="#FF8A5C" />
      <Flash t={t} at={SHATTER.IN} dur={0.08} peak={0.7} />
      <Flash t={t} at={T.S6} dur={0.14} peak={0.6} />
      <Flash t={t} at={KICKS[12]} dur={0.2} peak={0.7} color="#FFF1E0" />
      <Flash t={t} at={T.S8} dur={0.12} peak={0.3} />
      <Flash t={t} at={LOCK} dur={0.2} peak={0.8} color="#FF8A5C" />
      <Flash t={t} at={LOCK + E8} dur={0.16} peak={0.6} color="#E0141F" />
      <Grain t={t} amount={t >= T.S2 && t < T.TICK ? 0.1 : 0.09} />
    </AbsoluteFill>
  );
};

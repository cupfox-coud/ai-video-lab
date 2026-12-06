// MiniMax 开场「TAKE 5」：0 – 15.569 s 八段片场蒙太奇，15.569 s 的 drop 落在 R05 主面板上。
// 人设与分镜：04_项目企划/11_MiniMax_叙事人设_TAKE5.md；音乐：MiniMax_开场铺底.wav（LUZ ROJA 前 23.5 s，-15 LUFS）
// 三条贯穿元素：打板（03 合一次、07 再合一次）、TAKE 计数器（名次 14 → 5）+ 时间码、一条声波（每段换一种介质）
// 衔接：放映机光把她推到过曝，drop 那一拍面板以 1.5×、过曝状态出现，再拉远、回落曝光（不用黑帧）
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { VendorShow } from '../panel/VendorShow';
import { Flash, Grain, Hud, Leak, shake } from './kit';
import { SegBoard, SegScript, SegSlate } from './segA';
import { SegDaw, SegGrade, SegSheet } from './segB';
import { SegCut, SegTake } from './segC';
import { COL, END, EZ, KICKS, PANEL_TAIL, T, lerp, noise, prog } from './timeline';

// 剪辑点：每一刀都是一次「胶片拉片」——新画面从上方带着模糊和帧线砸进片门
const CUTS = [T.S2, T.S3, T.S4, T.S5, T.S6, T.S7, T.S8];

export const minimaxIntroFrames = (fps: number, withPanel = true) => Math.round((END + (withPanel ? PANEL_TAIL : 0)) * fps);

const FACE = { x: 965, y: 235 }; // R05 面板上她的脸（同 GPT 的 PANEL_FACE）

export const MiniMaxIntro: React.FC<{ withPanel?: boolean; withAudio?: boolean }> = ({ withPanel = true, withAudio = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const dropF = Math.round(T.DROP * fps);
  const audio = withAudio && <Audio src={staticFile('assets/09_开场_MiniMax/audio/minimax_mix.wav')} endAt={minimaxIntroFrames(fps, withPanel)} />;

  if (t >= T.DROP) {
    const flashK = Math.pow(1 - EZ.inOut(prog(t, T.DROP, 2)), 1.6);
    const whiteK = t < T.DROP + 0.034 ? 1 : 1 - EZ.inOut(prog(t, T.DROP + 0.034, 0.24));
    const pull = EZ.pro(prog(t, T.DROP, 2.4));
    const camS = lerp(1.5, 1, pull);
    const camX = lerp(960 - FACE.x, 0, pull), camY = lerp(540 - FACE.y, 0, pull);
    const hit = shake(t, T.DROP, 22, 0.5);
    const hit2 = shake(t, KICKS[8], 8, 0.25), hit3 = shake(t, KICKS[9], 6, 0.25);
    return (
      <AbsoluteFill style={{ background: '#05060A' }}>
        {audio}
        {withPanel && (
          <Sequence from={dropF} name="R05 主面板（已定稿）">
            <AbsoluteFill style={{ transform: `translate(${hit.x + hit2.x + hit3.x + camX}px, ${hit.y + hit2.y + hit3.y + camY}px) scale(${camS})`, transformOrigin: `${FACE.x}px ${FACE.y}px`, filter: flashK > 0.001 ? `brightness(${1 + 1.2 * flashK}) saturate(${1 + 0.3 * flashK}) blur(${2 * flashK * flashK}px)` : undefined }}>
              <VendorShow rank={5} music={false} sfx={!withAudio} />
              {flashK > 0.001 && <AbsoluteFill style={{ background: `radial-gradient(circle at ${FACE.x}px ${FACE.y}px, rgba(255,246,238,${0.55 * flashK}) 0%, rgba(255,226,212,${0.35 * flashK}) 55%, rgba(242,103,91,${0.18 * flashK}) 100%)`, mixBlendMode: 'screen' }} />}
            </AbsoluteFill>
          </Sequence>
        )}
        {/* 冲击波：一圈珊瑚、两圈白 */}
        {prog(t, T.DROP, 2) < 1 && (
          <AbsoluteFill style={{ mixBlendMode: 'screen', pointerEvents: 'none' }}>
            <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, overflow: 'visible' }}>
              {[0, 0.06, 0.16].map((d, i) => {
                const p = prog(t, T.DROP + d, 0.7);
                if (p <= 0 || p >= 1) return null;
                return <circle key={i} cx={960} cy={540} r={lerp(80, 2000, EZ.out(p))} fill="none" stroke={i === 1 ? COL.coral : '#FFF6EE'} strokeWidth={lerp(60, 2, p)} opacity={(1 - p) * 0.85} />;
              })}
            </svg>
          </AbsoluteFill>
        )}
        {whiteK > 0 && <AbsoluteFill style={{ background: 'radial-gradient(circle at 960px 540px, #FFFFFF 0%, #FFF6EE 50%, #FFE2D4 100%)', opacity: whiteK }} />}
      </AbsoluteFill>
    );
  }

  let seg: React.ReactNode;
  let dark = true;
  if (t < T.S2) { seg = <SegScript t={t} />; dark = false; }
  else if (t < T.S3) { seg = <SegBoard t={t} />; dark = false; }
  else if (t < T.S4) seg = <SegSlate t={t} />;
  else if (t < T.S5) { seg = <SegSheet t={t} />; dark = false; }
  else if (t < T.S6) seg = <SegDaw t={t} />;
  else if (t < T.S7) seg = <SegGrade t={t} />;
  else if (t < T.S8) seg = <SegCut t={t} />;
  else seg = <SegTake t={t} />;

  const neg = false;
  const cut = CUTS.filter((c) => t >= c && t < c + 0.12).pop();
  const pk = cut != null ? EZ.out(prog(t, cut, 0.12)) : 1;
  const pull = (1 - pk) * -420;
  // 片门晃动：每帧一两个像素（帧号决定）
  const weave = { x: noise(t * 31, 5) * 1.6, y: noise(t * 27, 9) * 2.2 };
  const hudOp = t >= T.S8 ? 1 - EZ.in(prog(t, T.S8, 0.2)) * 0.7 : 1;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {audio}
      <AbsoluteFill style={{ transform: `translate(${weave.x}px, ${weave.y + pull}px)`, filter: pk < 0.98 ? `blur(${(1 - pk) * 10}px) brightness(${1 + (1 - pk) * 0.6})` : undefined }}>
        {seg}
        {pk < 0.98 && <div style={{ position: 'absolute', left: 0, top: 1080, width: 1920, height: 40, background: '#000' }} />}
      </AbsoluteFill>
      {CUTS.map((c, i) => <Leak key={c} t={t} at={c - 0.05} dur={0.45} from={i % 2 ? 'right' : 'left'} k={0.55} />)}
      <Leak t={t} at={T.CLAP} dur={0.5} col="rgba(255,190,150," k={0.7} from="right" />
      <Hud t={t} dark={neg ? false : dark} op={hudOp} />
      {/* 剪辑点：每段一闪 */}
      <Flash t={t} at={T.S2} dur={0.1} peak={0.5} />
      <Flash t={t} at={T.S3} dur={0.12} peak={0.6} />
      <Flash t={t} at={T.CLAP} dur={0.16} peak={0.85} color="#FFE2D4" />
      <Flash t={t} at={T.S4} dur={0.14} peak={0.7} />
      <Flash t={t} at={T.S5} dur={0.14} peak={0.6} />
      <Flash t={t} at={T.S6} dur={0.14} peak={0.6} />
      <Flash t={t} at={T.S7 + 0.07} dur={0.1} peak={0.9} />
      <Flash t={t} at={T.S8} dur={0.25} peak={0.35} color="#FFD7A1" />
      <Flash t={t} at={T.P1} dur={0.14} peak={0.3} color="#FFB4A8" />
      <Flash t={t} at={T.P2} dur={0.14} peak={0.4} color="#FFB4A8" />
      <Grain t={t} amount={dark ? 0.09 : 0.12} />
    </AbsoluteFill>
  );
};

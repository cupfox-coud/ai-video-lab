// Muse 开场「缪斯手稿 · 醒来」：0 – 16.83 s 八段，一小节一段；16.83 s 的 drop 落在 R04 主面板上。
// 人设与分镜：04_项目企划/10_Muse_叙事人设_缪斯手稿.md；音乐：Muse_开场铺底.wav（LUZ ROJA 44.46 s 起，-15 LUFS）
// 介质：蓝晒 → 铅印 → 手稿墨迹 → 大理石浮雕 → 五线谱 → 羊毛织物 → 星图 → 金光
// 三条贯穿元素：一根线（每段换介质，03 被剪断，07 打成 ∞）、快门读数（30″ → 1/8000）、闭着的眼 ‿（08 睁开、翻成 ∞）
// 镜头语汇：古籍版心（四角折角 + 页码）+ 慵懒的眨眼（合眼快、睁眼慢）
// 衔接：金光把她推到过曝，drop 那一拍面板以 1.5×、过曝状态出现在她脸上，再拉远（不用黑帧）
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { VendorShow } from '../panel/VendorShow';
import { Filters, Flash, Folio, Grain, Lids, blinkAt, shake } from './kit';
import { SegBreak, SegDormant, SegLineage, SegMuses } from './segA';
import { SegAwake, SegLyra, SegLyre, SegWeave } from './segB';
import { COL, END, EZ, PANEL_TAIL, T, lerp, prog } from './timeline';

export const museIntroFrames = (fps: number, withPanel = true) => Math.round((END + (withPanel ? PANEL_TAIL : 0)) * fps);

const FACE = { x: 930, y: 270 }; // R04 面板上她的脸

export const MuseIntro: React.FC<{ withPanel?: boolean; withAudio?: boolean }> = ({ withPanel = true, withAudio = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const dropF = Math.round(T.DROP * fps);
  const audio = withAudio && <Audio src={staticFile('assets/09_开场_Muse/audio/muse_mix.wav')} endAt={museIntroFrames(fps, withPanel)} />;

  if (t >= T.DROP) {
    const flashK = Math.pow(1 - EZ.inOut(prog(t, T.DROP, 2)), 1.6);
    const whiteK = t < T.DROP + 0.034 ? 1 : 1 - EZ.inOut(prog(t, T.DROP + 0.034, 0.24));
    const pull = EZ.pro(prog(t, T.DROP, 2.4));
    const camS = lerp(1.5, 1, pull);
    const camX = lerp(960 - FACE.x, 0, pull), camY = lerp(540 - FACE.y, 0, pull);
    const hit = shake(t, T.DROP, 20, 0.5);
    return (
      <AbsoluteFill style={{ background: '#05060A' }}>
        {audio}
        {withPanel && (
          <Sequence from={dropF} name="R04 主面板（已定稿）">
            <AbsoluteFill style={{ transform: `translate(${hit.x + camX}px, ${hit.y + camY}px) scale(${camS})`, transformOrigin: `${FACE.x}px ${FACE.y}px`, filter: flashK > 0.001 ? `brightness(${1 + 1.2 * flashK}) saturate(${1 + 0.2 * flashK}) blur(${2 * flashK * flashK}px)` : undefined }}>
              <VendorShow rank={4} music={false} sfx={!withAudio} />
              {flashK > 0.001 && <AbsoluteFill style={{ background: `radial-gradient(circle at ${FACE.x}px ${FACE.y}px, rgba(255,250,236,${0.55 * flashK}) 0%, rgba(255,231,168,${0.32 * flashK}) 55%, rgba(62,158,255,${0.16 * flashK}) 100%)`, mixBlendMode: 'screen' }} />}
            </AbsoluteFill>
          </Sequence>
        )}
        {/* 冲击波：一圈金、两圈白 */}
        {prog(t, T.DROP, 2) < 1 && (
          <AbsoluteFill style={{ mixBlendMode: 'screen', pointerEvents: 'none' }}>
            <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, overflow: 'visible' }}>
              {[0, 0.06, 0.16].map((d, i) => {
                const p = prog(t, T.DROP + d, 0.7);
                if (p <= 0 || p >= 1) return null;
                return <circle key={i} cx={FACE.x} cy={FACE.y + 200} r={lerp(80, 2000, EZ.out(p))} fill="none" stroke={i === 1 ? COL.gold : '#FFF8EA'} strokeWidth={lerp(60, 2, p)} opacity={(1 - p) * 0.85} />;
              })}
            </svg>
          </AbsoluteFill>
        )}
        {whiteK > 0 && <AbsoluteFill style={{ background: 'radial-gradient(circle at 960px 540px, #FFFFFF 0%, #FFF8EA 50%, #FFE7A8 100%)', opacity: whiteK }} />}
      </AbsoluteFill>
    );
  }

  let seg: React.ReactNode;
  let dark = true;
  if (t < T.S2) seg = <SegDormant t={t} />;
  else if (t < T.S3) { seg = <SegLineage t={t} />; dark = false; }
  else if (t < T.S4) { seg = <SegBreak t={t} />; dark = t >= 6.0 && t < 6.5; }
  else if (t < T.S5) { seg = <SegMuses t={t} />; dark = false; }
  else if (t < T.S6) seg = <SegLyre t={t} />;
  else if (t < T.S7) seg = <SegWeave t={t} />;
  else if (t < T.S8) seg = <SegLyra t={t} />;
  else seg = <SegAwake t={t} />;

  // 慵懒的眨眼：进 02（醒了一下）、进 04（伸懒腰前）合眼快、睁眼慢；推进段不再眨
  const lid = Math.max(blinkAt(t, T.S2 - 0.12, 0.12, 0.03, 0.42), blinkAt(t, T.S4 - 0.12, 0.12, 0.03, 0.5), blinkAt(t, T.S8 - 0.1, 0.1, 0.02, 0.25) * 0.85);
  const folioOp = t >= T.S8 ? 1 - EZ.in(prog(t, 15.5, 0.4)) * 0.85 : 1;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {audio}
      <Filters />
      {seg}
      <Lids k={lid} />
      <Folio t={t} dark={dark} op={folioOp} />
      {/* 剪辑点：纸面段轻闪，推进段越闪越亮 */}
      <Flash t={t} at={T.SNIP} dur={0.1} peak={0.55} color="#FFF4DC" />
      <Flash t={t} at={T.CHISEL} dur={0.12} peak={0.45} />
      <Flash t={t} at={T.S5} dur={0.12} peak={0.35} />
      <Flash t={t} at={T.S6} dur={0.12} peak={0.45} color="#DDEBFF" />
      <Flash t={t} at={T.S7} dur={0.12} peak={0.5} color="#DDEBFF" />
      <Flash t={t} at={T.EYE} dur={0.45} peak={0.95} color={COL.goldHi} />
      <Flash t={t} at={T.RISER} dur={0.16} peak={0.4} color={COL.goldHi} />
      <Grain t={t} amount={dark ? 0.08 : 0.11} />
    </AbsoluteFill>
  );
};

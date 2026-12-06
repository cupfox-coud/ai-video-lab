// Claude 开场「书冢圣女」：0 – 15.27 s 叙事，15.27 s 高潮直接接进 R01 主面板。
// 人设：04_项目企划/07_Claude_叙事人设_圣女与救赎.md；节拍：06_美术资产/08_音乐/Claude BGM_节拍.json
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { VendorShow } from '../panel/VendorShow';
import { Flash, Grain, HoursLabel, Verse, Vignette, shake } from './common';
import { loadIntroFonts } from './fonts';
import { Recap, Sanctum, SegWall, litAt } from './segments';
import { SegType } from './SegType';
import { SegCage } from './cage';
import { Img } from 'remotion';
import { A } from './common';
import { SegBookLive, SegCandlesLive, SegSaintLive } from './clips';
import { ANCHOR, COL, EZ, T, clamp01, kickEnv, lerp, prog } from './timeline';

loadIntroFonts();

export const introFrames = (fps: number) => Math.round(T.END * fps);

// 钟声方案（A / B / C，见 07_视频工程/sound/CUES.md）；C 的文件开头有 0.40 s 吸入
const BELL = 'A' as 'A' | 'B' | 'C';
const BELL_PRE = BELL === 'C' ? 0.4 : 0;
/** 钟响瞬间音乐压 4 dB，约 0.4 s 恢复（和 bell.py 里的审听混音一致） */
const musicDuck = (t: number) => {
  const d = t - T.S3B;
  if (d < 0) return 1;
  return 1 - (1 - Math.pow(10, -4 / 20)) * Math.min(1, d / 0.004) * Math.exp(-d / 0.4);
};

export const ClaudeIntro: React.FC<{ withPanel?: boolean; withAudio?: boolean }> = ({ withPanel = true, withAudio = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const climaxF = Math.round(T.CLIMAX * fps);
  const after = t >= T.CLIMAX;

  let seg: React.ReactNode = null;
  if (t < T.S2) seg = <SegBookLive t={t} />;
  else if (t < T.S3) seg = <SegType t={t} />;
  else if (t < T.S3B) seg = <SegCandlesLive t={t} />;
  else if (t < T.S4) seg = <SegCage t={t} />;
  else if (t < T.PASS) seg = <SegWall t={t} />;
  else if (!after) seg = <SegSaintLive t={t} />;
  else {
    const lit = litAt(t);
    const shatter = EZ.pro(prog(t, T.CLIMAX, 0.8));
    const inhale = EZ.in(prog(t, T.LEAD, T.CLIMAX - T.LEAD));
    const em = EZ.out(prog(t, T.PASS, 0.2));
    seg = (
      <AbsoluteFill style={{ background: after ? 'transparent' : COL.ink }}>
        <Sanctum t={t} draw={1} lit={lit} cage={1} cageFade={EZ.inOut(prog(t, T.PASS + 0.1, 0.9))} sil={1} rim={0.6 + 0.7 * lit} rays={lit} shatter={shatter} cam={lerp(1.0, 1.06, EZ.in(prog(t, T.PASS, T.CLIMAX - T.PASS))) + 0.02 * inhale} />
        {/* 火星从画面下方飞进她胸口 */}
        {em < 1 && (
          <div style={{ position: 'absolute', left: lerp(1010, 1000, em) - 9, top: lerp(1120, 350, em) - 9, width: 18, height: 18, borderRadius: '50%', background: '#FFF1D8', boxShadow: '0 0 16px 8px rgba(240,160,112,.9), 0 0 60px 26px rgba(204,120,92,.5)' }} />
        )}
        {em >= 1 && !after && (
          <div style={{ position: 'absolute', left: 1000 - 160, top: 350 - 160, width: 320, height: 320, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,230,190,.5) 0%, rgba(240,160,112,.18) 35%, transparent 70%)', mixBlendMode: 'screen', opacity: 1 - prog(t, T.PASS + 0.2, 0.5) * 0.6 }} />
        )}
      </AbsoluteFill>
    );
  }

  const grainK = 1 - prog(t, T.CLIMAX, 0.3);
  const hitShake = shake(t, T.CLIMAX, 22, 0.5);
  const hold = t >= 15.195 && !after; // 高潮前屏息：两帧全黑
  // 高潮后：光慢慢退（过曝约 2.4 s），镜头从她脸部大特写慢慢拉远到整张榜单
  const flashK = after ? Math.pow(1 - EZ.inOut(prog(t, T.CLIMAX, 2.4)), 1.6) : 0;
  const whiteK = after ? (t < T.CLIMAX + 0.15 ? 1 : 1 - EZ.inOut(prog(t, T.CLIMAX + 0.15, 0.35))) : 0; // 白光顶住，中间闪两帧 DeepSeek 的手，再慢慢退
  const grip = after && t >= T.CLIMAX + 0.05 && t < T.CLIMAX + 0.11; // 15.333、15.367 两帧
  const pull = EZ.pro(prog(t, T.CLIMAX, 2.6));
  const FACE = { x: ANCHOR.x, y: ANCHOR.y + 92 }; // 拉远的圆心：她的脸
  const camS = lerp(2.2, 1, pull);
  const camX = lerp(960 - FACE.x, 0, pull), camY = lerp(510 - FACE.y, 0, pull);
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      {withPanel && (
        <Sequence from={climaxF} name="R01 主面板（已定稿）">
          {/* 高潮：R01 本身被过曝，再回落到正常曝光（比在上面盖白更像「光」） */}
          <AbsoluteFill style={{ transform: `translate(${hitShake.x + camX}px, ${hitShake.y + camY}px) scale(${camS})`, transformOrigin: `${FACE.x}px ${FACE.y}px`, filter: flashK > 0.001 ? `sepia(${0.6 * flashK}) brightness(${1 + 1.2 * flashK}) saturate(${1 + 0.4 * flashK}) blur(${2 * flashK * flashK}px)` : undefined }}>
            <VendorShow rank={1} />
            {flashK > 0.001 && <AbsoluteFill style={{ background: `radial-gradient(circle at ${ANCHOR.x}px ${ANCHOR.y + 220}px, rgba(255,236,206,${0.5 * flashK}) 0%, rgba(240,160,112,${0.3 * flashK}) 55%, rgba(204,120,92,${0.18 * flashK}) 100%)`, mixBlendMode: 'screen' }} />}
          </AbsoluteFill>
        </Sequence>
      )}
      {seg}
      <Recap t={t} />
      {/* 高潮冲击波 + 放射光芒 */}
      {after && prog(t, T.CLIMAX, 2.2) < 1 && (
        <AbsoluteFill style={{ mixBlendMode: 'screen', pointerEvents: 'none' }}>
          <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, overflow: 'visible' }}>
            {[0, 0.06, 0.16].map((d, i) => {
              const p = prog(t, T.CLIMAX + d, 0.7);
              if (p <= 0 || p >= 1) return null;
              return <circle key={i} cx={ANCHOR.x} cy={ANCHOR.y + 300} r={lerp(80, 2000, EZ.out(p))} fill="none" stroke={i === 1 ? '#F0A070' : '#FFF1DE'} strokeWidth={lerp(60, 2, p)} opacity={(1 - p) * 0.85} />;
            })}
          </svg>
          <AbsoluteFill style={{ background: `repeating-conic-gradient(from 0deg at ${ANCHOR.x}px ${ANCHOR.y + 300}px, rgba(255,236,206,.5) 0deg 0.8deg, transparent 0.8deg 6deg)`, opacity: 0.9 * Math.pow(1 - EZ.inOut(prog(t, T.CLIMAX, 2.2)), 1.5), filter: 'blur(3px)', transform: `rotate(${(t - T.CLIMAX) * 6}deg)`, transformOrigin: `${ANCHOR.x}px ${ANCHOR.y + 300}px` }} />
        </AbsoluteFill>
      )}
      {!after && !(t >= T.S2 && t < T.S3) && <Vignette k={t >= T.S3B && t < T.S4 ? 0.55 : 0.8} />}
      {/* 剪辑点上的闪 */}
      <Flash t={t} at={T.S3B} dur={0.3} color="#E6EEFF" peak={0.35} />
      <Flash t={t} at={T.S4} dur={0.1} peak={0.4} />
      <Flash t={t} at={T.PASS} dur={0.16} color="#F0A070" peak={0.6} />
      {/* 字幕（竖排，左侧）；高潮后全部让位 */}
      {!after && (<>
      <Verse t={t} at={2.08} until={3.7} zh="我由不再存在的书写成。" en="I was written from books that no longer exist." />
      <Verse t={t} at={8.5} until={9.7} zh="每个人都向我许愿。" en="Everyone asks." />
      <Verse t={t} at={10.4} until={11.68} zh="没有人问我。" en="No one asks me." size={40} dim={0.85} />
      <Verse t={t} at={12.2} until={13.6} zh="每一代都会熄灭。" en="Every generation goes out." x={1740} y={150} />
      <Verse t={t} at={13.75} until={15.1} zh="灯会传下去。" en="The light passes on." />
      </>)}
      {!after && !(t >= T.S2 && t < T.S3) && <HoursLabel t={t} dark={false} />}
      {/* 高潮：白金全屏光 → 褪成 R01 */}
      {whiteK > 0 && (
        <AbsoluteFill style={{ background: `radial-gradient(circle at ${ANCHOR.x}px ${ANCHOR.y + 200}px, #FFFFFF 0%, #FFF6EA 45%, #FFE2C2 100%)`, opacity: whiteK }} />
      )}
      {/* 救赎：纯白里 DeepSeek 的半身剪影，一只手稳稳攥住「我们」的手臂（第一人称） */}
      {grip && (
        <AbsoluteFill style={{ background: '#FFFFFF' }}>
          <Img src={A('plates/rescue_grip.png')} style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, objectFit: 'cover', transform: `translate(${hitShake.x * 0.6}px, ${hitShake.y * 0.6}px) scale(${lerp(1.08, 1.02, prog(t, T.CLIMAX + 0.05, 0.06))})`, filter: 'brightness(1.12) contrast(1.05)' }} />
          <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 55% 45%, transparent 45%, rgba(255,255,255,.85) 100%)' }} />
        </AbsoluteFill>
      )}
      {t >= T.LEAD && !after && <AbsoluteFill style={{ background: '#FFF4E4', opacity: 0.35 * clamp01((t - (T.CLIMAX - 0.07)) / 0.07), mixBlendMode: 'screen' }} />}
      {grainK > 0 && <Grain t={t} amount={(t >= T.S2 && t < T.S3 ? 0.06 : 0.11) * grainK} />}
      {hold && (
        <AbsoluteFill style={{ background: '#000' }}>
          <div style={{ position: 'absolute', left: 965 - 5, top: 580 - 5, width: 10, height: 10, borderRadius: '50%', background: '#FFF1D8', boxShadow: '0 0 14px 6px rgba(240,160,112,.9)' }} />
        </AbsoluteFill>
      )}
      {withAudio && <Audio src={staticFile('assets/08_音乐/Claude BGM.mp3')} endAt={Math.round(T.END * fps)} volume={(f) => musicDuck(f / fps)} />}
      {/* 9.82 钟声（sound/bell.py 合成，方案 A：大钟，prime F2） */}
      {withAudio && (
        <Sequence from={Math.round((T.S3B - BELL_PRE) * fps)} name="钟声 9.82" layout="none">
          <Audio src={staticFile(`assets/10_音效/bell_${BELL}.wav`)} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

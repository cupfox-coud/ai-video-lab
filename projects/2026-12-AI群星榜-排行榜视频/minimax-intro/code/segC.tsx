// 07 收工 CUT · 08 第五条 TAKE 5（静音段里放映机亮起，两下预备鼓，drop 落到 R05）
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FONT } from '../fonts';
import { Clip, GreaseRing, Mono, SplitName, V4, Wave, shake } from './kit';
import { COL, EZ, RANK_TO, T, VENDORS, clamp01, kickEnv, lerp, prog, rng } from './timeline';

/* ───────── 07 CUT：板子再合一次，整屏反白成负片，TAKE 从 14 滚到 5 ───────── */
const CLAP2 = T.S7 + 0.07;
export const SegCut: React.FC<{ t: number }> = ({ t }) => {
  const bump = t >= CLAP2 ? Math.exp(-(t - CLAP2) / 0.12) : 0;
  const k = shake(t, CLAP2, 26, 0.4);
  const cutK = EZ.slam(prog(t, CLAP2, 0.2));
  const neg = t >= CLAP2 && t < CLAP2 + 0.34 && Math.floor((t - CLAP2) / 0.067) % 2 === 0; // 负片 / 正片两帧一换，频闪三下
  const s = lerp(1.25, 1.05, EZ.out(prog(t, CLAP2, 0.6)));
  return (
    <AbsoluteFill style={{ background: neg ? '#F3F1EC' : '#070708' }}>
      {/* 她把场记板举到脸前「啪」地合上（TK66 新生成，B 视频 8.70 s 起，8.77 s 合板 = CLAP2） */}
      <AbsoluteFill style={{ transform: `translate(${k.x}px, ${k.y}px) scale(${s})`, opacity: neg ? 0.6 : 1 }}>
        <Clip src={V4.B} at={T.S7} from={8.7} style={{ filter: neg ? 'invert(1) grayscale(1) contrast(1.6)' : `grayscale(.35) brightness(${t < CLAP2 ? 0.9 : 0.42}) contrast(1.25)` }} />
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: 0, width: 1920, top: 330, textAlign: 'center', transform: `translate(${k.x}px, ${k.y}px) scale(${lerp(1.35, 1, cutK)})`, opacity: t < CLAP2 ? 0 : 1, font: `400 400px/0.9 ${FONT.display}`, color: neg ? COL.ink : COL.pearl, letterSpacing: '0.04em' }}>
        CUT
      </div>
      <div style={{ position: 'absolute', left: 0, width: 1920, top: 730, textAlign: 'center', color: neg ? COL.ink : COL.pearl, opacity: EZ.out(prog(t, CLAP2 + 0.18, 0.2)), whiteSpace: 'nowrap' }}>
        <span style={{ font: `900 46px ${FONT.sans}`, letterSpacing: '0.3em' }}>就用这一条</span>
        <span style={{ font: `500 16px ${FONT.mono}`, letterSpacing: '0.4em', marginLeft: 28, opacity: 0.7 }}>PRINT IT</span>
      </div>
      {/* 贯穿元素③：平直的线，合板那一下炸开 */}
      <Wave t={t} x0={360} x1={1560} y={880} amp={40} col={COL.coral} w={2} pxs={900} gain={0.4 + 2 * bump} spike={{ at: CLAP2, k: bump }} seed={13} />
    </AbsoluteFill>
  );
};

/* ───────── 08 TAKE 5：放映机的光从左上打过来，她从剪影里亮起来 ───────── */
export const SegTake: React.FC<{ t: number }> = ({ t }) => {
  const p1 = kickEnv(t, 0.22, [T.P1]), p2 = kickEnv(t, 0.22, [T.P2]);
  // 曝光：剪影 → 第一下预备鼓亮一半 → 第二下几乎全亮 → drop 前过曝
  const lit = clamp01(0.06 + 0.42 * EZ.out(prog(t, T.P1, 0.3)) + 0.42 * EZ.out(prog(t, T.P2, 0.3)));
  const over = EZ.in(prog(t, T.DROP - 0.28, 0.28));
  const push = lerp(1, 1.08, EZ.inOut(prog(t, T.S8, T.DROP - T.S8))) + 0.025 * (p1 + p2) + 0.12 * over;
  const beam = EZ.out(prog(t, T.S8 + 0.05, 0.4)) * (0.55 + 0.25 * p1 + 0.3 * p2) + over;
  const k = shake(t, T.P1, 8, 0.3), k2 = shake(t, T.P2, 12, 0.3);
  const flick = 1 + 0.04 * Math.sin(t * 60) * Math.sin(t * 23); // 放映机闪烁（帧号决定）
  const dust = rng(505);
  const nameK = EZ.out(prog(t, T.S8 + 0.15, 0.5));
  const takeK = EZ.slam(prog(t, T.P1, 0.24));
  return (
    <AbsoluteFill style={{ background: '#050507' }}>
      <AbsoluteFill style={{ transform: `translate(${k.x + k2.x}px, ${k.y + k2.y}px) scale(${push})`, transformOrigin: '62% 45%' }}>
        {/* 放映机光束 */}
        <AbsoluteFill style={{ background: `conic-gradient(from 118deg at -6% -12%, transparent 0deg, rgba(255,215,161,${0.16 * beam * flick}) 10deg, rgba(255,240,220,${0.3 * beam * flick}) 22deg, rgba(255,215,161,${0.14 * beam * flick}) 34deg, transparent 44deg)`, filter: 'blur(18px)', mixBlendMode: 'screen' }} />
        {/* 她（M3.1-Flash 那张：举着场记板，胶片绕身） */}
        {/* 空影院里，放映机的光从她背后打来（TK66 新生成，B 视频 5.0 s 起），两下预备鼓把她一点点照亮 */}
        <div style={{ position: 'absolute', left: 330, top: 0, width: 1920, height: 1080 }}>
          <Clip src={V4.B} at={T.S8} from={5.0} style={{ filter: `brightness(${lerp(0.75, 1.9, lit) * flick}) saturate(${lerp(0.7, 1.15, lit)}) contrast(1.05)` }} />
        </div>
        {/* 光里的灰 */}
        {Array.from({ length: 46 }, (_, i) => {
          const x0 = dust() * 1500, y0 = dust() * 900, sp = 8 + 20 * dust(), sz = 1 + 2.5 * dust();
          const x = x0 + (t - T.S8) * sp, y = y0 - (t - T.S8) * sp * 0.4 + Math.sin(t * 1.3 + i) * 6;
          const inBeam = clamp01(1 - Math.abs(Math.atan2(y + 130, x + 115) - 0.55) / 0.3);
          return <div key={i} style={{ position: 'absolute', left: x, top: y, width: sz, height: sz, borderRadius: sz, background: '#FFE9CF', opacity: 0.7 * inBeam * beam }} />;
        })}
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse 70% 80% at 62% 50%, transparent 40%, rgba(0,0,0,.75) 100%)' }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(5,5,7,.7) 0%, rgba(5,5,7,.45) 30%, transparent 48%)' }} />

      {/* 左栏：名字（描边系列 + 实心版本）、巨字 05、真实语境 */}
      <div style={{ position: 'absolute', left: 130, top: 236, whiteSpace: 'nowrap', opacity: nameK, transform: `translateX(${(1 - nameK) * -40}px)` }}>
        <Mono x={4} y={-34} col={COL.pearl} size={13} op={0.7}>FINAL TAKE · 2026.12.06</Mono>
        <SplitName series="MiniMax" ver="M4" size={176} stroke={2.5} />
      </div>
      <div style={{ position: 'absolute', left: 134, top: 418, whiteSpace: 'nowrap', color: COL.pearl, opacity: EZ.out(prog(t, T.S8 + 0.35, 0.3)) }}>
        <div style={{ font: `500 14px ${FONT.mono}`, letterSpacing: '0.22em', opacity: 0.8 }}>11.26 第 14 → 12.06 第 5 · M4 发布三天</div>
        <div style={{ font: `500 14px ${FONT.mono}`, letterSpacing: '0.22em', opacity: 0.6, marginTop: 8 }}>并列 · M3.1-FLASH · 开源权重</div>
      </div>
      <div style={{ position: 'absolute', left: 120, top: 500, whiteSpace: 'nowrap', opacity: t >= T.P1 ? 1 : 0, transform: `scale(${lerp(1.5, 1, takeK)})`, transformOrigin: '20% 60%' }}>
        <div style={{ font: `600 18px ${FONT.mono}`, letterSpacing: '0.5em', color: COL.pearl, opacity: 0.75, marginLeft: 12 }}>TAKE · 厂商榜</div>
        <div style={{ font: `400 400px/0.86 ${FONT.display}`, color: COL.coral, letterSpacing: '-0.01em', textShadow: `0 0 ${40 + 60 * p2}px rgba(242,103,91,${0.35 + 0.4 * p2})` }}>{String(RANK_TO).padStart(2, '0')}</div>
      </div>
      <GreaseRing t={t} at={T.P1 + 0.06} cx={345} cy={743} rx={250} ry={196} sw={11} dur={0.3} />
      <div style={{ position: 'absolute', left: 640, top: 760, whiteSpace: 'nowrap', color: COL.pearl, opacity: EZ.out(prog(t, T.P2, 0.22)), transform: `translateX(${(1 - EZ.out(prog(t, T.P2, 0.22))) * 20}px)`, textShadow: '0 0 16px rgba(0,0,0,.9)' }}>
        <div style={{ font: `400 64px/1 ${FONT.display}` }}>第 {RANK_TO} <span style={{ opacity: 0.55, fontSize: 34 }}>/ {VENDORS}</span></div>
        <div style={{ font: `500 12px ${FONT.mono}`, letterSpacing: '0.3em', opacity: 0.7, marginTop: 8 }}>VENDOR RANK · 2026.12.06</div>
      </div>
      {/* 贯穿元素③：静音段里只剩一条细线，两下预备鼓把它敲起来 */}
      <Wave t={t} x0={640} x1={1800} y={950} amp={46} col={COL.coral} w={2} pxs={700} gain={1.4 + 3 * over} op={0.9} seed={17} />
      {over > 0 && <AbsoluteFill style={{ background: 'radial-gradient(circle at 62% 45%, #FFF6EE 0%, #FFE2D4 60%, #FFB4A8 100%)', opacity: 0.85 * over, mixBlendMode: 'screen' }} />}
    </AbsoluteFill>
  );
};

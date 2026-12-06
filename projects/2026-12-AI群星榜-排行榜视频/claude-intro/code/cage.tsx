// 四 · 笼中鸟（9.82 – 11.754）：一只完整、上了锁的金色鸟笼，她坐在笼底仰头看笼顶那一小块天；
// 笼外的黑暗里伸出无数畸形的黑手，模糊、看不清，指尖停在笼栏前。
// 9.82 钟响：从烛海高窗的光接到笼顶的那块天，镜头慢慢下摇到她仰起的脸；
// 10.32 全段最重的低频：镜头猛地拉远——四面八方的黑手都在朝她伸过来。
import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
import { A } from './common';
import { COL, EZ, T, clamp01, kickEnv, lerp, noise, prog, rng } from './timeline';

// 画面坐标（底图 1672×941 铺满 1920×1080）
const SKY = { x: 987, y: 120 };
const FACE = { x: 1000, y: 420 };
const MID = { x: 960, y: 540 };

const MOTES = (() => {
  const r = rng(515);
  return Array.from({ length: 46 }, () => ({ x: 920 + r() * 170, y: 140 + r() * 420, s: 1 + r() * 2.6, v: 6 + r() * 18, ph: r() * 6 }));
})();
// 前景的巨大笼栏（屏幕坐标，拉远时从画外压进来）

export const SegCage: React.FC<{ t: number }> = ({ t }) => {
  const down = EZ.inOut(prog(t, T.S3B, T.CAGE - T.S3B)); // 天 → 她的脸
  const back = EZ.out(prog(t, T.CAGE, 0.6)); // 猛拉远
  const drift = EZ.inOut(prog(t, T.CAGE + 0.6, T.S4 - T.CAGE - 0.6));
  const tight = lerp(2.9, 2.4, down);
  const S = lerp(tight, 1.12, back) * lerp(1, 1.04, drift);
  const fx = lerp(SKY.x, FACE.x, down), fy = lerp(SKY.y, FACE.y, down);
  let cx = lerp(fx, MID.x, back), cy = lerp(fy, MID.y + 20, back);
  // 不让画面露边
  cx = Math.min(1920 - 960 / S, Math.max(960 / S, cx));
  cy = Math.min(1080 - 540 / S, Math.max(540 / S, cy));
  const hit = t >= T.CAGE ? Math.exp(-(t - T.CAGE) / 0.35) : 0;
  const amp = 2 + 26 * hit;
  const sx = amp * noise(t * 12, 2), sy = amp * noise(t * 12, 6);
  const tx = 960 - cx * S + sx, ty = 540 - cy * S + sy;
  const fadeIn = EZ.out(prog(t, T.S3B, 0.25));
  const beam = 0.55 + 0.25 * noise(t * 1.3, 4) + 0.25 * kickEnv(t, 0.3);
    return (
    <AbsoluteFill style={{ background: COL.ink, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${S})`, filter: `brightness(${(0.25 + 0.75 * fadeIn) * (1 - 0.35 * hit + 0.08 * kickEnv(t, 0.25))}) contrast(1.06)` }}>
        <Img src={A('plates/cage2.png')} style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, objectFit: 'cover' }} />
        {/* 笼顶那一小块天落下来的月光 */}
        <div style={{ position: 'absolute', left: 905, top: 60, width: 190, height: 520, background: 'linear-gradient(180deg, rgba(220,230,255,.55) 0%, rgba(200,215,255,.18) 60%, transparent 100%)', clipPath: 'polygon(38% 0, 62% 0, 100% 100%, 0 100%)', filter: 'blur(10px)', mixBlendMode: 'screen', opacity: beam }} />
        {MOTES.map((m, i) => {
          const y = m.y + ((t - T.S3B) * m.v) % 420;
          return <div key={i} style={{ position: 'absolute', left: m.x + 6 * Math.sin(t * 0.8 + m.ph), top: y, width: m.s, height: m.s, borderRadius: '50%', background: '#EAF0FF', opacity: 0.5 * (0.5 + 0.5 * Math.sin(t * 3 + m.ph)) * clamp01(1 - (y - 140) / 460) }} />;
        })}
        {/* 星：笼顶那块天在呼吸 */}
        <div style={{ position: 'absolute', left: SKY.x - 90, top: SKY.y - 70, width: 180, height: 140, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(225,235,255,.35), transparent 70%)', mixBlendMode: 'screen', opacity: 0.6 + 0.4 * noise(t * 2, 9) }} />
      </AbsoluteFill>
      {/* 黑手在笼外蠕动：边缘的暗随时间一点点往里压 */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse ${lerp(70, 58, drift)}% ${lerp(80, 66, drift)}% at 50% 48%, transparent 60%, rgba(0,0,0,${0.12 + 0.12 * back}) 100%)` }} />
      {/* 底鼓压下来时的暗 */}
      <AbsoluteFill style={{ background: '#000', opacity: 0.45 * hit }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(5,3,2,.45) 100%)' }} />
    </AbsoluteFill>
  );
};

// 一家厂商的完整片段：各型号依次展示，同一家只在开头入场一次。
// 时间轴（参数集中在 TL，之后随时改）：
//   型号 0：v27 完整入场（4.5 秒出全）+ 停留，共 SEG 秒
//   型号 1、2…：提前 OV 秒开始；上一个型号的数据先在 EXIT 秒内淡出，新型号从星图中心向外柔光显影，数据重新长出来
// 待机视频统一 10 秒，停留 6 秒时只播前 6 秒多（原速）；停留时间超过视频长度时才按比例放慢铺满（规范 06 第二节）
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { vendorByRank } from '../data';
import { EZ, prog } from './anim';
import { MainPanel, SHIFT } from './MainPanel';
import { PX, PY, mediaOf } from './model';
import { MUSIC, filmStart, musicVolume, pulseAt } from '../music';

export const TL = { SEG: 6, SEG_TOP3: 8, OV: 0.8 }; // 2026-12-06 用户定：每个型号停留 6 秒（原 10 秒），前三名 8 秒
export const segOf = (rank: number) => (rank <= 3 ? TL.SEG_TOP3 : TL.SEG);

/** 不单独出面板的型号（按 media 名）：仍计入厂商得分、仍列在厂商型号表里，只是不占时长。2026-12-06 用户定 */
export const HIDE = new Set(['Tencent Hy4 Flash']);
/** 这一家要出面板的型号下标 */
export const shownModels = (rank: number) => vendorByRank(rank).models.map((_, i) => i).filter((i) => !HIDE.has(mediaOf(rank, i).name));

export const vendorFrames = (rank: number, fps: number) => shownModels(rank).length * Math.round(segOf(rank) * fps);

const Shot: React.FC<{ rank: number; i: number; ov: number; show: number; exitAt?: number; tf0: number | null }> = ({ rank, i, ov, show, exitAt, tf0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const md = mediaOf(rank, i);
  const rate = md.dur ? Math.min(1, md.dur / show) : 1;
  // 显影圈：半径缓入缓出，羽化 280px（规范 06 第四节「星辉溶解」）
  const k = ov > 0 ? EZ.easeInOut(prog(t, 0, ov)) : 1;
  const r = k * 2300;
  const mask = k < 1 ? `radial-gradient(circle at ${PX}px ${PY}px, #000 ${Math.max(0, r - 280)}px, transparent ${r}px)` : undefined;
  return (
    <AbsoluteFill style={mask ? { WebkitMaskImage: mask, maskImage: mask } : undefined}>
      <MainPanel rank={rank} modelIdx={i} t={t} intro={i === 0} videoRate={rate} exitAt={exitAt} pulse={tf0 == null ? undefined : pulseAt(tf0 + t)} />
    </AbsoluteFill>
  );
};

// 音效（设计：07_视频工程/sound/panel/CUES.md，合成：sound/panel/sfx.py）。时间是面板动画里对应元素出现的时刻：
//   RANK 排名大字落定 0.95 s（文件开头有 0.55 s 吸气）；REVEAL 型号切换显影 0 s；
//   TRAIL 星轨画出 1.9 s；GLINT 名次高光大数字砸下 2.45 s。后续型号的数据提前 SHIFT 秒。
export const SFX = { rank: -3.0, reveal: -3.0, trail: -2.0, glint: -4.0 }; // 各音效的增益（dB），拿到 BGM 后再按音乐调
const vol = (d: number) => Math.pow(10, d / 20);
const Cue: React.FC<{ at: number; file: string; gain: number }> = ({ at, file, gain }) => {
  const { fps } = useVideoConfig();
  return (
    <Sequence from={Math.max(0, Math.round(at * fps))} layout="none">
      <Audio src={staticFile(`assets/10_音效/${file}`)} volume={vol(gain)} />
    </Sequence>
  );
};
const ShotSfx: React.FC<{ first: boolean; k: number }> = ({ first, k }) => {
  const d = first ? 0 : SHIFT, v = (k % 3) + 1;
  return (
    <>
      {first ? <Cue at={0.95 - 0.55} file="panel_rank.wav" gain={SFX.rank} /> : <Cue at={0} file="panel_reveal.wav" gain={SFX.reveal} />}
      <Cue at={1.9 - d} file={`panel_trail_${v}.wav`} gain={SFX.trail} />
      <Cue at={2.45 - d} file={`panel_glint_${v}.wav`} gain={SFX.glint} />
    </>
  );
};

/** music=false：放在整片合成里时由整片统一放音乐，这里不再放 */
export const VendorShow: React.FC<{ rank: number; music?: boolean; sfx?: boolean }> = ({ rank, music = true, sfx = true }) => {
  const { fps } = useVideoConfig();
  const P = vendorByRank(rank);
  const SEG = Math.round(segOf(rank) * fps), OV = Math.round(TL.OV * fps);
  const shown = shownModels(rank);
  const fs = filmStart(rank, fps);
  return (
    <AbsoluteFill style={{ background: '#020308' }}>
      {music && fs != null && <Audio src={staticFile(MUSIC.src)} startFrom={Math.round(fs * fps)} volume={(f) => musicVolume(fs + f / fps, fps)} />}
      {shown.map((i, j) => {
        const from = j * SEG - (j ? OV : 0), dur = SEG + (j ? OV : 0);
        return (
          <Sequence key={i} from={from} durationInFrames={dur} name={`${i + 1} ${P.models[i].family} ${P.models[i].version}`}>
            <Shot rank={rank} i={i} ov={j ? TL.OV : 0} show={dur / fps} exitAt={j < shown.length - 1 ? dur / fps - TL.OV : undefined} tf0={fs == null ? null : fs + from / fps} />
            {sfx && <ShotSfx first={j === 0} k={rank + j} />}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

/** 单个型号的面板（调版式、出静帧用） */
export const PanelStill: React.FC<{ rank: number; model: number }> = ({ rank, model }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return <MainPanel rank={rank} modelIdx={model} t={frame / fps} intro videoRate={1} />;
};

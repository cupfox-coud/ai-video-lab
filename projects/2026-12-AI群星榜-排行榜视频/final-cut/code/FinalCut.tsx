// 成片总装（2026-12-06）：片头 A → 第 15 名 … 第 6 名 → 五个开场各自接完整主面板（MiniMax → Muse → GPT → Gemini → Claude）。
// 段与段之间硬切；画面里不放声音，整片声轨由 07_视频工程/sound/final/assemble.py 按 FINAL_SEGS 的帧数逐段拼好（final_master.wav），
// 出片：node tools/render.mjs --comp FinalCut --audio ../sound/final/out/final_master.wav
// 段表改了，assemble.py 里的 SEGS 也要跟着改（脚本会核对总帧数）。
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from 'remotion';
import { VendorShow, vendorFrames } from './panel/VendorShow';
import { OpeningA, openingAFrames } from './opening_a/OpeningA';
import { MiniMaxIntro, minimaxIntroFrames } from './intro_minimax/MiniMaxIntro';
import { MuseIntro, museIntroFrames } from './intro_muse/MuseIntro';
import { GptIntro, gptIntroFrames } from './intro_gpt/GptIntro';
import { GeminiIntro, geminiIntroFrames } from './intro_gemini/GeminiIntro';
import { ClaudeIntro } from './intro/ClaudeIntro';
import { T as CT } from './intro/timeline';
import { Outro, outroFrames } from './outro/Outro';
import { RankStinger, type StingerSpec } from './stinger/RankStinger';

type Seg = { name: string; frames: (fps: number) => number; el: React.ReactNode };

const MID = [14, 13, 12, 11, 10, 9, 8, 7, 6];

/** 名次闪卡（30 fps 帧数；slam = 大字砸下的秒数）。音乐跟它对齐，改这里要同步改 sound/final/assemble.py 的 STINGERS：
 *  05 / 03 / 01：前后是两首不同的曲子 → 纯音效闪卡 2 s
 *  04：MiniMax 与 Muse 同一首 LUZ ROJA —— 闪卡里音乐接着 MiniMax 往下放，在第 15 小节线（原曲 28.246 s = 闪卡 0.679 s）跳 8 小节到 43.484 s，
 *      正好在 Muse 开头 44.46 s 处切进 Muse；大字砸在这条小节线上
 *  02：GPT 与 Gemini 同一首 —— GPT 面板内只跳 1 小节，闪卡放一小节（1.9 s），大字砸在第 22 小节线（41.949 s）上，结尾正好是 Gemini 的 43.09 s */
export const STINGERS: Record<number, StingerSpec> = {
  5: { rank: 5, frames: 60, slam: 0.6 },
  4: { rank: 4, frames: 50, slam: 0.679 },
  3: { rank: 3, frames: 60, slam: 0.6 },
  2: { rank: 2, frames: 57, slam: 0.778 },
  1: { rank: 1, frames: 60, slam: 0.6 },
};
const stinger = (s: StingerSpec): Seg => ({ name: `名次闪卡 ${String(s.rank).padStart(2, '0')}`, frames: () => s.frames, el: <RankStinger {...s} /> });

export const FINAL_SEGS: Seg[] = [
  // 片头 15 s + 第 15 名（OpeningA 自带片头 → 面板的过渡）
  { name: '片头 + 第 15 名', frames: (f) => openingAFrames(f) + vendorFrames(15, f), el: <OpeningA withPanel withAudio={false} /> },
  ...MID.map((r) => ({ name: `第 ${r} 名`, frames: (f: number) => vendorFrames(r, f), el: <VendorShow rank={r} music={false} sfx={false} /> })),
  // 前五名：每个开场前一张名次闪卡（RankStinger）；开场原来只接面板预览尾巴，这里把面板放完整（开场长度 + 这一家全部型号）
  stinger(STINGERS[5]),
  { name: '第 5 名 MiniMax 开场 + R05', frames: (f) => minimaxIntroFrames(f, false) + vendorFrames(5, f), el: <MiniMaxIntro withPanel withAudio={false} /> },
  stinger(STINGERS[4]),
  { name: '第 4 名 Muse 开场 + R04', frames: (f) => museIntroFrames(f, false) + vendorFrames(4, f), el: <MuseIntro withPanel withAudio={false} /> },
  stinger(STINGERS[3]),
  { name: '第 3 名 GPT 开场 + R03', frames: (f) => gptIntroFrames(f, false) + vendorFrames(3, f), el: <GptIntro withPanel withAudio={false} /> },
  stinger(STINGERS[2]),
  { name: '第 2 名 Gemini 开场 + R02', frames: (f) => geminiIntroFrames(f), el: <GeminiIntro withPanel withAudio={false} /> },
  stinger(STINGERS[1]),
  { name: '第 1 名 Claude 开场 + R01', frames: (f) => Math.round(CT.REVEAL * f) + vendorFrames(1, f), el: <ClaudeIntro withPanel withAudio={false} /> },
  // 结尾数据总结 21.6 s（音乐是 Claude BGM 接着放到曲末，自带淡出）
  { name: '结尾数据总结 Outro', frames: (f) => outroFrames(f), el: <Outro withAudio={false} /> },
];

export const finalCutFrames = (fps: number) => FINAL_SEGS.reduce((s, g) => s + g.frames(fps), 0);

/** audio：Studio 里预览时放整片声轨（出片走 render.mjs --audio，不靠这里） */
export const FinalCut: React.FC<{ audio?: boolean }> = ({ audio = true }) => {
  const { fps } = useVideoConfig();
  let at = 0;
  return (
    <AbsoluteFill style={{ background: '#020308' }}>
      {FINAL_SEGS.map((g) => {
        const from = at, dur = g.frames(fps);
        at += dur;
        return (
          <Sequence key={g.name} from={from} durationInFrames={dur} name={g.name}>
            {g.el}
          </Sequence>
        );
      })}
      {audio && <Audio src={staticFile('final/final_master.wav')} />}
    </AbsoluteFill>
  );
};

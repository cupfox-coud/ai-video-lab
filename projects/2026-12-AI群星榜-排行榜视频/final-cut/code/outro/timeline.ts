// 结尾数据总结（Outro）时间轴。一切以「秒」为单位，组件里用 t = frame / fps。
// 音乐：Claude BGM.mp3 从 MUSIC_AT 秒（ClaudeIntro + R01 结束点）接着放到曲末；
// 节拍来自 06_美术资产/08_音乐/Claude BGM_节拍.json（124.07 BPM，小节 1.9344 s，第 1 小节重拍 0.148 s）。
export const MUSIC_AT = 39.623;
export const MUSIC_END = 61.257; // 原曲时长
export const BAR_S = 1.9344;
const PHASE = 0.148;

/** Outro 里第 k 个小节重拍的时刻（k = 0 是 MUSIC_AT 之后的第一个重拍，≈ 1.147 s） */
const firstBar = Math.ceil((MUSIC_AT - PHASE) / BAR_S);
export const bar = (k: number) => PHASE + (firstBar + k) * BAR_S - MUSIC_AT;

/** 三页：P1 从 0 开始（前 1.15 s 是入场，正好在第一个重拍时排好），之后每页 3 小节，切页踩重拍 */
export const PAGES = [0, bar(3), bar(6)] as const; // 0 / 6.950 / 12.753
export const PAGE_END = [bar(3), bar(6), Infinity] as const;

/** 收尾：P3 读完一页（3 小节）后再停一会儿，画面与音乐一起平滑淡出 */
export const FADE = { from: bar(9) + 0.6, to: MUSIC_END - MUSIC_AT - 0.35 }; // 19.16 → 21.28
export const outroSeconds = 21.6; // 原曲剩 21.634 s
export const outroFrames = (fps: number) => Math.round(outroSeconds * fps);

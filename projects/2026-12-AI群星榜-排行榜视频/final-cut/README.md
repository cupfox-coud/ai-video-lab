# 成片总装（AI群星榜 · v1 → v5）

- **成片 v5**：9957 帧，5:31.9，1920×1080，30 fps，约 −15 LUFS（2026-12-06）
- **本机路径**：`D:\AIGC\T3 Code HC\个人\AI排行榜\07_视频工程\remotion\out\final\AI群星榜_2026_成片_v5.mp4`
- **封面**：`07_视频工程\remotion\out\cover\封面_定稿_4比3.png` / `封面_定稿_3比4.png`（CoverJ，角色图含社区二创，未入库）

---

## 上半部分 · 用户的判断

| 版本 | 用户的决定 / 意见 | 改了什么 |
|---|---|---|
| v1 | 「前五名面板放完整」；「硬切 + 音乐收尾淡出」 | 开场 + 面板完整播完；段与段硬切 |
| v3 | 加片尾 | 结尾三页数据总结（Outro），Claude BGM 续放到曲末 |
| v3 | 片尾三页阅读停留（静止 5.3 / 3.8 / 3.0 s）保持原设计 | 机器闸「静止段」FAIL 是已知例外 |
| v5 | 前五名「缺过渡」「缺名次提示」 | 每家开场前加全屏名次闪卡 05 → 01 |

---

## 下半部分 · 技术记录

### 全片顺序（`code/FinalCut.tsx` 的 `FINAL_SEGS`）

片头 + 第 15 名 → R14 … R06 → 闪卡 05 → MiniMax 开场 + R05 → 闪卡 04 → Muse 开场 + R04 → 闪卡 03 → GPT 开场 + R03 → 闪卡 02 → Gemini 开场 + R02 → 闪卡 01 → Claude 开场 + R01 → Outro。

### 名次闪卡（`code/stinger/RankStinger.tsx`，表在 `FinalCut.tsx` 的 `STINGERS`）

- 05 / 03 / 01：前后是两首不同的曲子 → 纯音效闪卡 2 s，开头 10 ms 淡入防爆音。
- 04：MiniMax 与 Muse 同一首 LUZ ROJA → 闪卡里音乐接着往下放，在小节线跳 8 小节，正好在 Muse 开头的位置切进去；大字砸在这条小节线上。
- 02：GPT 与 Gemini 同一首 → GPT 面板里只跳 1 小节，闪卡放一小节（1.9 s），结尾正好是 Gemini 的起点。
- **规律**：同曲相邻 → 闪卡里续放、在小节线上跳到下一段的入口；异曲相邻 → 纯音效闪卡。

### 声轨（`sound/`）

- `make_full.py`：从各段的 `mix.py` 生成 `*_full.py`（只改时长、铺底、补面板音效、结尾），原模块母带不动。
- `assemble.py`：按 `SEGS` / `STINGERS` 逐段拼 `final_master.wav`，输出 `seams.txt`，并核对总帧数。
- 出片：`node tools/render.mjs --comp FinalCut --audio ../sound/final/out/final_master.wav`（PNG 序列 → h264_nvenc → 完整解码校验）。
- **改任一段时长，`FinalCut.tsx`、`make_full.py` 帧数、`assemble.py` 的 SEGS / STINGERS 要一起改。**

### 省时的重渲

- 只改了开场且总时长不变：只重渲 0–674 帧，在 675 关键帧处 `concat -c copy` 接上旧尾段（约 1 分钟，代替约 16 分钟整片重渲）。
- 时长变了必须整片重渲。

### 其他代码

- `code/panel/`：主面板 v27「星轨」（`MainPanel.tsx`）和每家的型号轮播（`VendorShow.tsx`）。
- `code/outro/`：片尾三页数据总结。
- `code/cover/Cover.tsx`：封面 CoverJ（Claude 居中放大，其余 14 家透视扇形，底部大字「谁是第一？」+ 金色贴纸「二三名只差0.2分！」）。

### 踩的坑

- 同一首曲子跨段续放时，mp3 seek 开头约 40 ms 静音：用原曲补齐。
- VIGOR 铺底改为不循环，第 60 小节尾声正好落在 R06 结束。

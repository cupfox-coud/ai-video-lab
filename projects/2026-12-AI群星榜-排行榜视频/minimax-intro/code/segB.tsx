// 04 印样 · 05 声轨 · 06 调色
// v2：印样变成三维俯冲（镜头贴着胶片飞，每一格到点被红蜡笔划掉、巨字编号砸下来）；
//     声轨变成「声音地形」——这首歌最近 1.4 秒的波形一排排立起来，镜头从上面掠过；
//     调色是满屏视差：她（M3.1-Flash）从灰片里一刀刀被调出颜色，#9 夹在她身后
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FONT } from '../fonts';
import { A, CamKey, Clip, GreaseX, Mono, SplitName, V4, Wave, camAt, camCss, shakes } from './kit';
import { COL, EZ, T, clamp01, env, lastIdx, lerp, noise, prog } from './timeline';

/* ───────── 04 印样：三条胶片、九格（边码 14 → 6），镜头俯冲着一格格扫过 ───────── */
const FW = 391, FH = 220, FG = 30, ROWS = [118, 404, 690], RX0 = (1920 - (3 * FW + 2 * FG)) / 2;
const SHEET_PLATES = ['gen/v4/a1.jpg', 'gen/v4/b1.jpg', 'gen/v4/a2.jpg', 'gen/v4/a5.jpg'];
const SHEET_CROP: [string, string][] = [['240%', '58% 22%'], ['200%', '40% 40%'], ['260%', '62% 30%'], ['180%', '50% 55%'], ['300%', '45% 18%'], ['220%', '30% 60%'], ['240%', '70% 35%'], ['200%', '52% 28%'], ['280%', '48% 42%']];
const crossAt = (k: number) => T.S4 + 0.04 + k * 0.132;
const frameXY = (k: number) => ({ x: RX0 + (k % 3) * (FW + FG), y: ROWS[Math.floor(k / 3)] });

const Sheet: React.FC<{ t: number }> = ({ t }) => (
  <>
    <div style={{ position: 'absolute', left: -1600, top: -900, width: 5200, height: 3000, background: '#EDE9E1' }} />
    {ROWS.map((y, r) => (
      <div key={r} style={{ position: 'absolute', left: -1500, top: y - 34, width: 5000, height: FH + 68, background: '#0C0C0E' }}>
        {Array.from({ length: 160 }, (_, i) => (
          <React.Fragment key={i}>
            <div style={{ position: 'absolute', left: 14 + i * 31.5, top: 9, width: 17, height: 12, borderRadius: 2, background: '#E9E5DC' }} />
            <div style={{ position: 'absolute', left: 14 + i * 31.5, top: FH + 47, width: 17, height: 12, borderRadius: 2, background: '#E9E5DC' }} />
          </React.Fragment>
        ))}
      </div>
    ))}
    {Array.from({ length: 9 }, (_, k) => {
      const { x, y } = frameXY(k);
      const [sz, pos] = SHEET_CROP[k];
      const dead = t >= crossAt(k);
      return (
        <React.Fragment key={k}>
          <div style={{ position: 'absolute', left: x, top: y, width: FW, height: FH, backgroundImage: `url(${A(SHEET_PLATES[k % 4])})`, backgroundSize: `${sz} auto`, backgroundPosition: pos, filter: dead ? 'saturate(.3) brightness(.6)' : 'saturate(1)' }} />
          <div style={{ position: 'absolute', left: x + 4, top: y - 30, font: `600 13px ${FONT.mono}`, letterSpacing: '0.2em', color: COL.amber, whiteSpace: 'nowrap' }}>▸ {14 - k} &nbsp; {14 - k}A</div>
          <GreaseX t={t} at={crossAt(k)} x={x} y={y} w={FW} h={FH} seed={k + 3} sw={12} />
        </React.Fragment>
      );
    })}
    {ROWS.map((y, r) => <Wave key={r} t={t - r * 0.08} x0={-1500} x1={3500} y={y - 7} amp={9} col={COL.amber} w={1.2} pxs={900} step={6} op={0.8} seed={r + 8} />)}
  </>
);

export const SegSheet: React.FC<{ t: number }> = ({ t }) => {
  const keys: CamKey[] = Array.from({ length: 9 }, (_, k) => {
    const { x, y } = frameXY(k);
    return [crossAt(k) - 0.02, x + FW / 2, y + FH / 2, 1.55] as CamKey;
  });
  keys.unshift([T.S4, 700, -200, 0.8]);
  keys.push([T.S5, 960, 540, 0.75]);
  const cam = camAt(t, keys, EZ.out);
  const k = shakes(t, [T.S4, 8.673, ...Array.from({ length: 9 }, (_, i) => crossAt(i))], 7, 0.18);
  const cur = lastIdx(Array.from({ length: 9 }, (_, i) => crossAt(i)), t);
  const tilt = lerp(52, 30, EZ.inOut(prog(t, T.S4, T.S5 - T.S4)));
  const slam = cur >= 0 ? EZ.slam(prog(t, crossAt(cur), 0.16)) : 0;
  const strike = cur >= 0 ? EZ.out(prog(t, crossAt(cur) + 0.07, 0.08)) : 0;
  return (
    <AbsoluteFill style={{ background: '#D9D4CA' }}>
      <AbsoluteFill style={{ perspective: 1000, perspectiveOrigin: '50% 20%' }}>
        <AbsoluteFill style={{ transform: `translate(${k.x}px, ${k.y}px) rotateX(${tilt}deg) rotateZ(${lerp(-22, -8, EZ.inOut(prog(t, T.S4, T.S5 - T.S4)))}deg)`, transformStyle: 'preserve-3d' }}>
          <div style={camCss(cam)}><Sheet t={t} /></div>
        </AbsoluteFill>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(20,18,16,.55) 0%, transparent 30%)' }} />
      {/* 正被划掉的编号：巨字砸下，红蜡笔一刀 */}
      {cur >= 0 && (
        <div style={{ position: 'absolute', right: 150, top: 470, width: 640, textAlign: 'right', whiteSpace: 'nowrap', transform: `scale(${lerp(1.5, 1, slam)})`, transformOrigin: '80% 60%' }}>
          <span style={{ font: `400 460px/0.85 ${FONT.display}`, color: COL.ink, letterSpacing: '-0.02em', textShadow: '0 0 40px rgba(237,233,225,.6)' }}>{14 - cur}</span>
          <svg style={{ position: 'absolute', left: 0, top: 0, width: 640, height: 420, overflow: 'visible' }}>
            <line x1={640 - 470} y1={250} x2={640 - 470 + 500 * strike} y2={250 - 90 * strike} stroke={COL.coral} strokeWidth={26} strokeLinecap="round" />
          </svg>
        </div>
      )}
      <div style={{ position: 'absolute', left: 96, top: 1080 - 150, font: `900 30px ${FONT.sans}`, letterSpacing: '0.22em', color: COL.ink, whiteSpace: 'nowrap', opacity: EZ.out(prog(t, T.S4 + 0.2, 0.3)) }}>
        这些都不要
        <span style={{ font: `600 13px ${FONT.mono}`, letterSpacing: '0.3em', marginLeft: 18, opacity: 0.65 }}>CONTACT SHEET · NOT THIS ONE</span>
      </div>
    </AbsoluteFill>
  );
};

/* ───────── 05 声轨：声音地形。M4 的参数随军鼓一条条砸出来 ───────── */
const MARKS: { at: number; big: React.ReactNode; en: string; zh: string; col?: string }[] = [
  { at: T.S5, big: <SplitName series="MiniMax" ver="M4" size={230} stroke={3} />, en: '2026.12.03 · CLOSED WEIGHTS', zh: '闭源商用 · 推理模型' },
  { at: 9.845, big: '1M', en: 'CONTEXT WINDOW', zh: '上下文' },
  { at: 10.217, big: '$0.8 / $3.1', en: 'PER 1M TOKENS · IN / OUT', zh: '输入 / 输出价格' },
  { at: 10.565, big: '#11 / 32', en: 'MODEL RANK · 2026.12.06', zh: '型号单榜第 11', col: COL.coral },
];
const NB = 64, NR = 14, BX = 26, RZ = 70;
export const SegDaw: React.FC<{ t: number }> = ({ t }) => {
  const i = Math.max(0, lastIdx(MARKS.map((m) => m.at), t));
  const m = MARKS[i];
  const e = EZ.slam(prog(t, m.at, 0.22));
  const hit = Math.exp(-Math.max(0, t - m.at) / 0.15) * (i > 0 ? 1 : 0);
  const k = shakes(t, MARKS.slice(1).map((x) => x.at), 12, 0.25);
  const drift = (t - T.S5) * 40;
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 70%, #1B1517 0%, #08080A 70%)' }}>
      <AbsoluteFill style={{ perspective: 900, perspectiveOrigin: '50% 30%' }}>
        <div style={{ position: 'absolute', left: 960 - (NB * BX) / 2, top: 760, width: NB * BX, height: 10, transformStyle: 'preserve-3d', transform: `translate(${k.x}px, ${k.y}px) rotateX(${lerp(64, 70, prog(t, T.S5, 2))}deg) rotateZ(${lerp(-14, -6, EZ.inOut(prog(t, T.S5, 2)))}deg) translateY(${-drift}px)` }}>
          {Array.from({ length: NR }, (_, r) => {
            // 第 r 排 = r × 0.1 s 之前的声音；越远越暗
            const tr = t - r * 0.1;
            const fade = 1 - r / NR;
            return Array.from({ length: NB }, (_, b) => {
              const ts = tr - (NB - b) * 0.012;
              const v = ts < 0 ? 0 : env(ts, 'rms') * 0.7 + env(ts, 'low') * 0.5;
              const h = 8 + v * 260 * (0.7 + 0.3 * Math.abs(noise(b * 0.7, r)));
              const hot = r === 0 && hit > 0.05;
              return (
                <div key={r * 100 + b} style={{ position: 'absolute', left: b * BX, top: -r * RZ - h, width: BX * 0.6, height: h, transformOrigin: '50% 100%', transform: 'rotateX(-90deg)', background: hot ? COL.coral : r === 0 ? COL.pearl : `rgba(243,241,236,${0.15 + 0.6 * fade * fade})`, boxShadow: r === 0 ? `0 0 ${hot ? 30 : 12}px ${hot ? 'rgba(242,103,91,.8)' : 'rgba(243,241,236,.35)'}` : undefined }} />
              );
            });
          })}
        </div>
      </AbsoluteFill>
      {/* 播放头：正中一道竖光 */}
      <AbsoluteFill style={{ background: `linear-gradient(90deg, transparent 49.85%, rgba(242,103,91,${0.5 + 0.5 * hit}) 50%, transparent 50.15%)` }} />
      <Mono x={96} y={130} col={COL.pearl} size={12} op={0.6}>A1 · VOX · LUZ ROJA · DAILIES 声轨</Mono>
      <div style={{ position: 'absolute', left: 0, width: 1920, top: 180, textAlign: 'center', color: m.col ?? COL.pearl, whiteSpace: 'nowrap', transform: `scale(${lerp(1.45, 1, e)})`, opacity: clamp01(e * 2), textShadow: '0 0 50px rgba(0,0,0,.8)' }}>
        <div style={{ font: `400 250px/0.95 ${FONT.display}`, letterSpacing: '0.01em' }}>{m.big}</div>
        <div style={{ font: `900 40px ${FONT.sans}`, letterSpacing: '0.3em', marginTop: 18, color: COL.pearl }}>{m.zh}</div>
        <div style={{ font: `500 14px ${FONT.mono}`, letterSpacing: '0.4em', opacity: 0.7, marginTop: 10, color: COL.pearl }}>{m.en}</div>
      </div>
    </AbsoluteFill>
  );
};

/* ───────── 06 调色：满屏视差，LOG 灰片 → 调好的颜色，每下军鼓推一刀 ───────── */
const WIPES = [T.S6, 11.285, 11.529, 12.132, 12.481];
export const SegGrade: React.FC<{ t: number }> = ({ t }) => {
  const j = Math.max(0, lastIdx(WIPES, t));
  const wk = lerp(j === 0 ? 0 : j / WIPES.length, (j + 1) / WIPES.length, EZ.out(prog(t, WIPES[j], 0.16)));
  const wx = 1920 * clamp01(wk);
  const k = shakes(t, WIPES.slice(1), 10, 0.22);
  const a = prog(t, T.S6, T.S7 - T.S6);
  const pop = WIPES.slice(1).reduce((v, w) => v + (t >= w ? 0.025 * Math.exp(-(t - w) / 0.12) : 0), 0);
  const cam = { x: lerp(90, -60, EZ.inOut(a)), y: lerp(10, -20, a), s: lerp(1.04, 1.16, EZ.inOut(a)) };
  const mid = (
    <div style={{ position: 'absolute', left: 30, top: 60, whiteSpace: 'nowrap', font: `400 560px/0.85 ${FONT.display}`, color: COL.coral, opacity: 0.92, letterSpacing: '-0.03em', transform: `scale(${lerp(1.2, 1, EZ.out(prog(t, 11.285, 0.25)))})`, transformOrigin: '20% 50%' }}>#9</div>
  );
  const show = (at: number) => ({ opacity: EZ.out(prog(t, at, 0.18)), transform: `translateX(${(1 - EZ.out(prog(t, at, 0.18))) * 30}px)` });
  return (
    <AbsoluteFill style={{ background: '#000', transform: `translate(${k.x}px, ${k.y}px)` }}>
      {/* 天台英雄镜头（TK66 新生成，B 视频 1.6 s 起）：调好色的一份 + LOG 灰片一份，竖线往右推 */}
      <AbsoluteFill style={{ transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.s + pop})`, transformOrigin: '60% 55%' }}>
        <Clip src={V4.B} at={T.S6} from={1.6} style={{ filter: 'saturate(1.15) contrast(1.08)' }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${wx.toFixed(1)}px)` }}>
        <AbsoluteFill style={{ transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.s + pop})`, transformOrigin: '60% 55%' }}>
          <Clip src={V4.B} at={T.S6} from={1.6} style={{ filter: 'saturate(.08) contrast(.6) brightness(1.15)' }} />
        </AbsoluteFill>
      </AbsoluteFill>
      {t >= 11.285 && mid}
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(5,5,7,0) 0%, rgba(5,5,7,0) 55%, rgba(5,5,7,.55) 80%, rgba(5,5,7,.75) 100%)' }} />
      <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 }}>
        <line x1={wx} x2={wx} y1={0} y2={1080} stroke="#FFFFFF" strokeWidth={3} />
      </svg>
      {wk < 0.97 && <Mono x={Math.max(96, wx - 220)} y={150} col={COL.pearl} size={12} op={0.8}>GRADED · 调色后</Mono>}
      {wk < 0.97 && <Mono x={Math.min(1600, wx + 20)} y={150} col={COL.pearl} size={12} op={0.8}>LOG · 原始灰片</Mono>}
      {/* 右栏：M3.1-Flash 的真实数据 */}
      <div style={{ position: 'absolute', right: 110, top: 300, color: COL.pearl, whiteSpace: 'nowrap', textAlign: 'right', textShadow: '0 0 18px rgba(0,0,0,.8)' }}>
        <div style={show(T.S6)}>
          <div style={{ font: `600 13px ${FONT.mono}`, letterSpacing: '0.3em', opacity: 0.75 }}>2026.10 · 并列型号 · OPEN WEIGHTS</div>
          <div style={{ marginTop: 10 }}><SplitName series="M3.1" ver="-Flash" size={110} gap={0} /></div>
        </div>
        <div style={{ ...show(11.285), marginTop: 20, font: `900 34px ${FONT.sans}`, letterSpacing: '0.2em' }}>开源权重榜 <span style={{ color: COL.coral }}>第 9</span></div>
        {[[11.529, '128 tok/s', '速度'], [12.132, '$0.15 / $0.6', '每百万 token'], [12.252, '1M', '上下文']].map(([at, v, zh], q) => (
          <div key={q} style={{ ...show(at as number), marginTop: q ? 6 : 26, display: 'flex', justifyContent: 'flex-end', alignItems: 'baseline', gap: 16 }}>
            <span style={{ font: `500 18px ${FONT.sans}`, letterSpacing: '0.14em', opacity: 0.8 }}>{zh}</span>
            <span style={{ font: `600 52px ${FONT.cond}`, minWidth: 260 }}>{v}</span>
          </div>
        ))}
        <div style={{ ...show(12.481), marginTop: 24, font: `600 14px ${FONT.mono}`, letterSpacing: '0.22em', opacity: 0.85 }}>M4 · OPEN WEIGHTS — 已承诺，日期未定</div>
      </div>
      {/* 贯穿元素③：示波器上的一条线 */}
      <Wave t={t} x0={110} x1={1810} y={925} amp={30} col={COL.coral} w={2} pxs={900} op={0.95} seed={11} />
    </AbsoluteFill>
  );
};

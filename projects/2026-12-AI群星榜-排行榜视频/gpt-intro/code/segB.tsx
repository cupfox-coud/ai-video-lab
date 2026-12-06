// 推进 → 推高：04 领地 Terra（实拍 + 等高线）→ 05 王座（榜单表格，被爪痕一行行划掉）→ 06 吞日 Sol（底片 → 正片 → 过曝）
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useVideoConfig } from 'remotion';
import { FONT } from '../fonts';
import { A, CodeTexture, FULL, Line, Mono, Slice, SplitName, pushCam, shakes } from './common';
import { ASTRA_PLACE, COL, E8, EZ, KICKS, RIVALS, SHATTER, T, THRONE_TOP, clamp01, env, kickEnv, lerp, prog, rng } from './timeline';

/* ───────────── 实拍层（MiniMax H3，TK66 云端）。只用安全时段：Terra ≤ 3.3 s、Sol ≤ 3.0 s（之后脚会变成龙爪） ───────────── */
export const CLIP: Record<string, string | null> = {
  terra: 'assets/09_开场_GPT/h3/g1_terra/h3_20261206_081336_e3f64c988f9c.mp4',
  sol: 'assets/09_开场_GPT/h3/g2_sol/h3_20261206_081954_d05859dd940c.mp4',
  astra: 'assets/09_开场_GPT/h3/g3_astra/h3_20261206_083117_99d7fa15ad70.mp4',
  terraClose: 'assets/09_开场_GPT/h3/g5_terra_close/h3_20261206_084746_312d73d8ad09.mp4', // 半身，全程安全
  solClose: 'assets/09_开场_GPT/h3/g6_sol_close/h3_20261206_085256_744b415b2ae2.mp4', // 半身逆光，全程安全
  villain: 'assets/09_开场_GPT/h3/g7_villain/h3_20261206_091110_8eccb84f21da.mp4', // 半身，低头 → 冷笑 → 露牙
};
const PLATE: Record<string, string> = { terra: 'plates/p1_terra.png', sol: 'plates/p2_sol.png', astra: 'plates/p3_astra.png', terraClose: 'plates/p5_terra_close.png', solClose: 'plates/p6_sol_close.png', villain: 'plates/p7_astra_villain.png' };
/** 每个片段允许用到的最晚时刻（秒，片段内时间） */
const SAFE: Record<string, number> = { terra: 3.3, sol: 3.0, astra: 6.5, terraClose: 6.5, solClose: 6.5, villain: 6.5 };

/** 全局 t0 起播放片段的 [c0, c0 + dur × rate]；超过安全时段直接报错，避免穿帮混进成片 */
export const Footage: React.FC<{ id: string; t: number; t0: number; dur: number; c0?: number; rate?: number; style?: React.CSSProperties; imgStyle?: React.CSSProperties }> = ({ id, t, t0, dur, c0 = 0, rate = 1, style, imgStyle }) => {
  const { fps } = useVideoConfig();
  const src = CLIP[id];
  if (c0 + dur * rate > SAFE[id] + 1e-6) throw new Error(`Footage ${id}: ${c0}+${dur}×${rate} 超出安全时段 ${SAFE[id]} s`);
  if (t < t0 || t >= t0 + dur) return null;
  if (src) {
    return (
      <Sequence from={Math.round(t0 * fps)} durationInFrames={Math.ceil(dur * fps)} layout="none">
        <AbsoluteFill style={style}>
          <OffthreadVideo src={staticFile(src)} muted startFrom={Math.round(c0 * fps)} playbackRate={rate} style={{ width: 1920, height: 1080, objectFit: 'cover', ...imgStyle }} />
        </AbsoluteFill>
      </Sequence>
    );
  }
  const k = clamp01((t - t0) / dur);
  return (
    <AbsoluteFill style={style}>
      <Img src={A(PLATE[id])} style={{ ...FULL, objectFit: 'cover', transform: `scale(${lerp(1.0, 1.08, k)})`, ...imgStyle }} />
    </AbsoluteFill>
  );
};

/* ═════════════ 04 领地 Terra（5.747 – 7.663）：掠飞群山，等高线是领地；6.966 起半身特写，眯眼 ═════════════ */
const PEAKS = [[0.52, 0.42, 0.22, 1.0], [0.28, 0.62, 0.16, 0.7], [0.78, 0.66, 0.2, 0.8], [0.12, 0.3, 0.14, 0.5], [0.9, 0.28, 0.15, 0.55]];
const height = (x: number, y: number) => {
  let h = 0.15 * Math.sin(x * 9.1 + y * 3.3) + 0.1 * Math.sin(x * 4.2 - y * 7.7 + 1.3);
  for (const [px, py, r, a] of PEAKS) {
    const yy = ((y - py) % 1.4 + 1.4) % 1.4 - 0.7;
    h += a * Math.exp(-((x - px) ** 2 + yy ** 2) / (r * r));
  }
  return h;
};
export const contours = (scroll: number, levels: number[], W = 72, H = 40) => {
  const cw = 1920 / W, ch = 1080 / H;
  const g: number[][] = [];
  for (let j = 0; j <= H; j++) { g.push([]); for (let i = 0; i <= W; i++) g[j].push(height(i / W, (j / H) * 0.5625 - scroll)); }
  return levels.map((lv) => {
    let d = '';
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const a = g[j][i], b = g[j][i + 1], c = g[j + 1][i + 1], e = g[j + 1][i];
      const idx = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (e > lv ? 1 : 0);
      if (idx === 0 || idx === 15) continue;
      const x = i * cw, y = j * ch;
      const top = [x + (cw * (lv - a)) / (b - a), y], right = [x + cw, y + (ch * (lv - b)) / (c - b)];
      const bot = [x + (cw * (lv - e)) / (c - e), y + ch], left = [x, y + (ch * (lv - a)) / (e - a)];
      const seg = (p: number[], q: number[]) => { d += `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`; };
      switch (idx) {
        case 1: case 14: seg(left, bot); break;
        case 2: case 13: seg(bot, right); break;
        case 3: case 12: seg(left, right); break;
        case 4: case 11: seg(top, right); break;
        case 5: seg(left, top); seg(bot, right); break;
        case 6: case 9: seg(top, bot); break;
        case 7: case 8: seg(left, top); break;
        case 10: seg(top, right); seg(left, bot); break;
      }
    }
    return d;
  });
};
const LEVELS = Array.from({ length: 14 }, (_, i) => -0.2 + i * 0.09);
const CLOSE_AT = KICKS[7]; // 6.966

export const SegTerra: React.FC<{ t: number }> = ({ t }) => {
  const lt = t - T.S4;
  const tilt = EZ.in(prog(t, 7.35, T.S5 - 7.35));
  const paths = contours(lt * 0.18 + tilt * 0.2, LEVELS);
  const k = kickEnv(t, 0.18);
  const close = t >= CLOSE_AT;
  const hits = [T.S4, KICKS[6], CLOSE_AT];
  const sk = shakes(t, hits, 16, 0.3);
  const cam = pushCam(t, T.S4, T.S5, hits, 1.02, 1.1, 0.05);
  const summit = EZ.out(prog(t, KICKS[6], 0.3));
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      <AbsoluteFill style={{ transform: `translate(${sk.x}px, ${sk.y + tilt * 420}px) scale(${cam})`, filter: tilt > 0 ? `blur(${tilt * 8}px)` : undefined }}>
        {/* 远景：掠飞（只用 0.4 – 1.62 s）。放大 1.42 倍、从顶部取景：裙摆下的龙尾始终在画框外 */}
        <Footage id="terra" t={t} t0={T.S4} dur={CLOSE_AT - T.S4} c0={0.4} rate={1} style={{ filter: `grayscale(0.7) contrast(1.2) brightness(${0.72 + 0.25 * k})` }} imgStyle={{ transform: 'scale(1.42)', transformOrigin: '960px 0px' }} />
        {/* 特写：半身，眯起眼（4.6 s 起） */}
        <Footage id="terraClose" t={t} t0={CLOSE_AT} dur={T.S5 - CLOSE_AT} c0={4.5} rate={1.1} style={{ filter: `grayscale(0.45) contrast(1.18) brightness(${0.8 + 0.2 * k})` }} />
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(7,8,11,.55) 0%, rgba(7,8,11,0) 28%, rgba(7,8,11,0) 62%, rgba(7,8,11,.75) 100%)' }} />
        {/* 等高线（地图数据也是绿色代码的延续） */}
        {!close && (
          <svg style={{ ...FULL, mixBlendMode: 'screen' }}>
            {paths.map((d, i) => <path key={i} d={d} fill="none" stroke={i % 5 === 0 ? COL.greenHi : COL.pearl} strokeWidth={i % 5 === 0 ? 1.4 : 0.8} opacity={(i % 5 === 0 ? 0.8 : 0.35) * EZ.out(prog(t, T.S4 + i * 0.02, 0.35)) * (0.8 + 0.6 * k)} />)}
          </svg>
        )}
        {/* 领地边界：爪痕划出来 */}
      </AbsoluteFill>
      {!close && summit > 0 && (
        <div style={{ position: 'absolute', left: 1180, top: 236, opacity: summit, color: COL.pearl, textShadow: '0 0 12px rgba(0,0,0,.8)' }}>
          <svg width={16} height={14} style={{ position: 'absolute', left: -24, top: 2 }}><path d="M8 0 L16 14 L0 14 Z" fill={COL.ember} /></svg>
          <div style={{ font: `600 13px ${FONT.mono}`, letterSpacing: '0.28em' }}>8,849 m · QOMOLANGMA · 珠穆朗玛</div>
          <div style={{ font: `500 11px ${FONT.mono}`, letterSpacing: '0.24em', opacity: 0.6, marginTop: 6 }}>27°59′17″N 86°55′31″E · CLAIMED 已占</div>
        </div>
      )}
      <div style={{ position: 'absolute', left: 96, top: 150, opacity: EZ.out(prog(t, T.S4, 0.25)), textShadow: '0 0 20px rgba(0,0,0,.8)' }}>
        <SplitName series="GPT" ver="6.1 TERRA" size={110} stroke={1.6} />
        <div style={{ font: `600 13px ${FONT.mono}`, letterSpacing: '0.28em', color: COL.pearl, opacity: 0.75, marginTop: 12 }}>综合榜 #9 / 32 · 地 · FAST TIER</div>
      </div>
      <CodeTexture t={t} op={0.1} size={10} speed={160} seed={11} />
      <Line t={t} at={T.S4 + 0.25} until={7.45} zh="目之所及，皆是领地。" en="All you can see is mine." />
    </AbsoluteFill>
  );
};

/* ═════════════ 05 王座（7.663 – 9.568）：综合榜表格从 #32 往上翻，爪痕一行行划过去；停在 #2，#1 还在上面 ═════════════ */
const OWN: Record<number, string> = { 9: 'GPT 6.1 TERRA', 6: 'GPT 6.2 SOL', 2: 'GPT 6.2 ASTRA' };
const ROW = 74;
export const SegThrone: React.FC<{ t: number }> = ({ t }) => {
  // 表格滚动：第 p 名的行在屏幕中线（y=540）上的时刻
  const p = lerp(RIVALS + 1.5, ASTRA_PLACE, EZ.inOut(prog(t, T.S5, THRONE_TOP - T.S5)));
  const scrollY = 540 - (RIVALS - p) * ROW; // 第 32 名在最上面
  const k = kickEnv(t, 0.15);
  const hits = KICKS.filter((x) => x >= T.S5 && x < T.S6);
  const sk = shakes(t, hits, 12, 0.22);
  const stop = EZ.out(prog(t, THRONE_TOP, 0.2));
  const hi = env(t, 'hi');
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      <CodeTexture t={t} op={0.12} size={11} speed={600} seed={21} />
      <AbsoluteFill style={{ transform: `translate(${sk.x}px, ${sk.y}px) perspective(1400px) rotateX(${lerp(18, 8, prog(t, T.S5, 1.9))}deg) scale(${1.05 + 0.03 * k + 0.08 * stop})`, transformOrigin: '960px 540px' }}>
        {Array.from({ length: RIVALS }, (_, i) => {
          const place = RIVALS - i; // 从 32 到 1
          const y = scrollY + i * ROW - 540 + 540;
          if (y < -ROW * 2 || y > 1080 + ROW) return null;
          const own = OWN[place];
          const passed = p < place - 0.35; // 已经被压过
          const slash = clamp01((place - 0.35 - p) * 3);
          const isTop = place === 1;
          const isMe = place === ASTRA_PLACE;
          const ink = own ? COL.pearl : COL.grey;
          const rr = (place * 9301 + 49297) % 233280 / 233280;
          return (
            <div key={place} style={{ position: 'absolute', left: 300, top: y - ROW / 2, width: 1320, height: ROW, borderBottom: `1px solid ${COL.pearl}22`, display: 'flex', alignItems: 'center', color: ink, opacity: isTop ? 1 : passed && !own ? 0.35 : 1, background: isMe && t > THRONE_TOP - 0.1 ? `${COL.ember}1F` : undefined }}>
              <span style={{ width: 150, font: `400 ${isMe || isTop ? 58 : 44}px ${FONT.display}`, color: isTop ? COL.pearl : isMe ? COL.ember : ink }}>#{place}</span>
              {isTop ? (
                <SplitName series="Claude" ver="Fable 5.2" size={48} col={COL.pearl} stroke={1.4} />
              ) : own ? (
                <span style={{ font: `400 40px ${FONT.display}`, letterSpacing: '0.02em', color: isMe ? '#FFFFFF' : COL.pearl }}>{own}</span>
              ) : (
                <span style={{ display: 'inline-block', width: 300 + rr * 360, height: 20, background: isTop ? COL.pearl : COL.grey, opacity: isTop ? 0.9 : 0.45 }} />
              )}
              <span style={{ marginLeft: 'auto', font: `500 12px ${FONT.mono}`, letterSpacing: '0.24em', opacity: 0.6 }}>
                {isTop ? 'UNTOUCHED · 尚未拿下' : own ? 'OPENAI' : passed ? 'OUTRANKED · 已压过' : 'MODEL · 型号'}
              </span>
              {/* 被压过：余烬色划线 */}
              {!own && !isTop && slash > 0 && <div style={{ position: 'absolute', left: 130, top: ROW / 2 - 2, width: 1100 * slash, height: 4, background: COL.ember, boxShadow: `0 0 10px ${COL.ember}`, opacity: 0.85 }} />}
            </div>
          );
        })}
      </AbsoluteFill>
      {/* 中线：她现在的高度 */}
      <svg style={{ ...FULL }}>
        <line x1={200} x2={1720} y1={540 + ROW / 2 - 2} y2={540 + ROW / 2 - 2} stroke={COL.ember} strokeWidth={1} opacity={0.5 + 0.4 * hi} />
      </svg>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(7,8,11,.95) 0%, rgba(7,8,11,0) 22%, rgba(7,8,11,0) 76%, rgba(7,8,11,.95) 100%)', pointerEvents: 'none' }} />
      {/* 每个底鼓一爪：横扫整张榜 */}
      <Mono x={300} y={150} op={0.7}>{`综合榜 · ${RIVALS} 个型号 · AI 大模型综合榜 DATA 2026.12.06`}</Mono>
      <Line t={t} at={THRONE_TOP - 0.05} until={SHATTER.IN} zh="还差一个。" en="One left." size={72} x={96} y={820} accent={COL.ember} />
    </AbsoluteFill>
  );
};

/* ═════════════ 06 吞日 Sol（9.568 – 11.472）：天文底片 → 10.275 特写正片 → 10.762 爪痕烧穿日面，过曝 ═════════════ */
export const SegSol: React.FC<{ t: number }> = ({ t }) => {
  const POS = KICKS[12]; // 10.275
  const BURN = KICKS[13]; // 10.762
  const neg = t < POS;
  const k = kickEnv(t, 0.16);
  const glare = EZ.in(prog(t, BURN + 0.1, 0.45));
  const after = EZ.inOut(prog(t, 11.1, T.S7 - 11.1));
  const hi = env(t, 'hi');
  const sk = shakes(t, [T.S6, POS, BURN], 18, 0.3);
  const cam = pushCam(t, T.S6, T.S7, [T.S6, POS, BURN], 1, 1.12, 0.05);
  const SUN = { x: 960, y: 300 };
  return (
    <AbsoluteFill style={{ background: neg ? '#E9E7E2' : '#000' }}>
      <AbsoluteFill style={{ transform: `translate(${sk.x}px, ${sk.y}px) scale(${cam})`, transformOrigin: `${SUN.x}px ${SUN.y}px` }}>
        {/* 底片：冲日远景（只用 0 – 0.7 s） */}
        <Footage id="sol" t={t} t0={T.S6} dur={POS - T.S6} c0={0} rate={1} style={{ filter: `grayscale(1) invert(1) contrast(1.45) brightness(${1.05 - 0.15 * k})` }} imgStyle={{ transform: 'scale(1.45)', transformOrigin: '960px 180px' }} />
        {/* 正片特写：逆光的翼膜 */}
        <Footage id="solClose" t={t} t0={POS} dur={BURN - POS} c0={4.9} rate={1} style={{ filter: `contrast(1.1) saturate(0.9) brightness(${1 + 0.2 * k})` }} />
        {/* 烧穿：远景片段再推进日面（0.7 – 1.4 s），过曝 */}
        <Footage id="sol" t={t} t0={BURN} dur={T.S7 - BURN} c0={0.7} rate={1} style={{ transform: `scale(${lerp(1.3, 2.4, EZ.in(prog(t, BURN, T.S7 - BURN)))})`, transformOrigin: `${SUN.x}px ${SUN.y}px`, filter: `contrast(1.15) saturate(${lerp(1.1, 0.4, glare)}) brightness(${1 + 0.25 * k + glare * 1.6})` }} />
        {!neg && t >= BURN && (
          <AbsoluteFill style={{ mixBlendMode: 'screen', opacity: (0.35 + 0.5 * hi) * (1 - after) }}>
            <AbsoluteFill style={{ background: `repeating-conic-gradient(from ${t * 5}deg at ${SUN.x}px ${SUN.y}px, rgba(255,220,180,.55) 0deg 0.6deg, transparent 0.6deg 4.5deg)`, WebkitMaskImage: `radial-gradient(circle at ${SUN.x}px ${SUN.y}px, transparent 200px, #000 300px, transparent 1100px)`, maskImage: `radial-gradient(circle at ${SUN.x}px ${SUN.y}px, transparent 200px, #000 300px, transparent 1100px)`, filter: 'blur(2px)' }} />
          </AbsoluteFill>
        )}
        {/* 爪痕烧穿日面 */}
      </AbsoluteFill>
      {neg && (
        <AbsoluteFill>
          <div style={{ position: 'absolute', left: 64, top: 112, right: 64, bottom: 64, border: `1px solid ${COL.ink}`, opacity: 0.5 }} />
          <Mono x={84} y={128} col={COL.ink} op={0.75}>PLATE SOL-01 · Hα 656.28 nm · NEGATIVE · 底片</Mono>
          <Mono x={84} y={1024} col={COL.ink} op={0.55}>1 AU = 149,597,870.7 km · 日地距离</Mono>
        </AbsoluteFill>
      )}
      <div style={{ position: 'absolute', left: 96, top: 150, opacity: EZ.out(prog(t, T.S6, 0.25)) * (1 - glare), color: COL.pearl, textShadow: '0 0 20px rgba(0,0,0,.8)' }}>
        <SplitName series="GPT" ver="6.2 SOL" size={110} stroke={1.6} col={COL.pearl} />
        <div style={{ font: `600 13px ${FONT.mono}`, letterSpacing: '0.28em', opacity: 0.75, marginTop: 12 }}>综合榜 #6 / 32 · 日 · DAILY TIER</div>
      </div>
      {glare > 0 && <AbsoluteFill style={{ background: `radial-gradient(circle at ${SUN.x}px ${SUN.y + 100}px, #FFFFFF 0%, #FFF1E0 40%, ${COL.sun} 100%)`, opacity: glare * (1 - after) }} />}
      {after > 0 && <AbsoluteFill style={{ background: COL.ink, opacity: after * 0.92 }} />}
      <Line t={t} at={T.S6 + 0.1} until={10.7} zh="我从不后退。" en="Sin retroceder." dark={!neg} size={60} />
    </AbsoluteFill>
  );
};

/* ═════════════ 闪切（9.33 – 9.806）：#1 的名字 Claude Fable 5.2 → 吞日那一拍被龙爪斩成四段飞散 ═════════════ */
export const SegShatter: React.FC<{ t: number }> = ({ t }) => {
  const { IN, CUT, OUT } = SHATTER;
  const inK = EZ.slam(prog(t, IN, 0.1));
  const cut = t >= CUT;
  const fly = EZ.out(prog(t, CUT, OUT - CUT));
  const sk = shakes(t, [IN, CUT], 26, 0.3);
  const a = (-18 * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
  const C = { x: 960, y: 560 };
  // 三道爪：两道斩进名字（斩成三截），第三道擦着下沿过去（刀口在 -62 / 48 / 158）
  const cuts = [-62, 48];
  const edges = [-3000, ...cuts, 3000];
  const P = (s: number, n: number) => `${(C.x + ux * s + nx * n).toFixed(1)}px ${(C.y + uy * s + ny * n).toFixed(1)}px`;
  const name = (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ transform: `scale(${lerp(1.25, 1, inK)})`, opacity: clamp01(inK * 2), marginTop: 40 }}>
        <SplitName series="Claude" ver="Fable 5.2" size={230} col={COL.pearl} stroke={3} />
      </div>
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill style={{ background: COL.ink, transform: `translate(${sk.x}px, ${sk.y}px)` }}>
      <CodeTexture t={t} op={0.1} size={11} speed={600} seed={33} />
      <Mono x={300} y={250} op={0.8 * (1 - fly)}>{'#1 · 综合榜第一 · AI 大模型综合榜 DATA 2026.12.06'}</Mono>
      <div style={{ position: 'absolute', left: 300, top: 170, font: `400 64px ${FONT.display}`, color: COL.pearl, opacity: 1 - fly }}>#1</div>
      {!cut && name}
      {cut &&
        [0, 1, 2].map((b) => {
          const lo = edges[b], hi = edges[b + 1];
          const dir = b - 1;
          const dn = dir * 150 * fly, du = dir * 90 * fly;
          return (
            <AbsoluteFill key={b} style={{ clipPath: `polygon(${P(-3000, lo)}, ${P(3000, lo)}, ${P(3000, hi)}, ${P(-3000, hi)})`, transform: `translate(${ux * du + nx * dn}px, ${uy * du + ny * dn}px) rotate(${dir * 4 * fly}deg)`, transformOrigin: '960px 560px', opacity: 1 - EZ.in(prog(t, CUT + 0.12, OUT - CUT - 0.12)) }}>
              {name}
            </AbsoluteFill>
          );
        })}
      {/* 刀口：和其它龙爪同一种伤口（直、不张开，对齐断面），火星沿刀口迸出 */}
      <Slice t={t} at={CUT} cx={C.x + nx * 48} cy={C.y + ny * 48} ang={-18} len={1500} gap={110} bend={0} fan={0} amp={0}>{null}</Slice>
      {cut && (
        <svg style={{ ...FULL, overflow: 'visible', mixBlendMode: 'screen' }}>
          {Array.from({ length: 70 }, (_, i) => {
            const r = rng(i * 29 + 7);
            const n = cuts[i % 2], s0 = (r() - 0.5) * 1200;
            const sp = 200 + r() * 700, ang = (r() - 0.5) * Math.PI * 0.9 + (r() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
            const dt = t - CUT; if (dt < 0) return null;
            const x = C.x + ux * s0 + nx * n + (Math.cos(a + ang) * sp) * dt, y = C.y + uy * s0 + ny * n + (Math.sin(a + ang) * sp) * dt + 900 * dt * dt;
            return <circle key={i} cx={x} cy={y} r={1 + r() * 2.5} fill={r() < 0.3 ? '#FFFFFF' : COL.ember} opacity={Math.max(0, 1 - dt / (0.2 + r() * 0.25))} />;
          })}
        </svg>
      )}
    </AbsoluteFill>
  );
};

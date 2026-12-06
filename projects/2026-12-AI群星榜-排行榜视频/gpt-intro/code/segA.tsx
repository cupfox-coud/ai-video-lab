// 铺垫两段 + 推进第一段：01 蛰伏（代码平原）→ 02 破壳（报纸头版 → 行情带）→ 03 吞金（钞票凹版）
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FONT } from '../fonts';
import { CodeTexture, Line, Mono, Odo, SplitName, codeLine, pushCam, shakes } from './common';
import { COL, E8, EZ, HOARD_KEYS, KICKS, LINEAGE, T, clamp01, kickEnv, lastIdx, lerp, prog, rng } from './timeline';
import { FULL } from './common';

/* ═════════════ 01 蛰伏（0 – 1.95）：绿色代码平原向地平线延伸，镜头贴地飞越；版本计数一路往上滚 ═════════════ */
const ROW_H = 40;
/** 透视代码平原。speed 积分成位移，行内容跟着行号走（不会闪） */
export const CodePlane: React.FC<{ t: number; dist: number; horizon?: number; op?: number; warp?: number; col?: string; tilt?: number }> = ({ t, dist, horizon = 560, op = 1, warp = 0, col = COL.green, tilt = 74 }) => {
  const base = Math.floor(dist / ROW_H);
  const frac = dist % ROW_H;
  const N = 64;
  return (
    <div style={{ position: 'absolute', left: 0, top: horizon, width: 1920, height: 1080 - horizon + 200, perspective: 760, perspectiveOrigin: '960px 0px', overflow: 'hidden', opacity: op }}>
      <div style={{ position: 'absolute', left: -1100, top: 0, width: 4120, height: N * ROW_H, transformOrigin: '50% 0%', transform: `rotateX(${tilt}deg)`, WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 22%, #000 100%)', maskImage: 'linear-gradient(180deg, transparent 0%, #000 22%, #000 100%)' }}>
        {Array.from({ length: N }, (_, j) => {
          const idx = base - j; // 越往下（越近）行号越小：内容向镜头流过来
          const r = rng(idx * 31 + 5);
          const hot = r() < 0.12;
          const wv = warp > 0 ? Math.sin(j * 0.45 + t * 6) * 26 * warp + Math.sin(j * 0.17 - t * 3) * 40 * warp : 0;
          return (
            <div key={j} style={{ position: 'absolute', left: 0, top: (N - 1 - j) * ROW_H + frac - ROW_H, height: ROW_H, font: `500 26px/${ROW_H}px ${FONT.mono}`, color: hot ? COL.greenHi : col, opacity: hot ? 1 : 0.62, whiteSpace: 'pre', transform: wv ? `translateY(${wv}px)` : undefined, textShadow: hot ? `0 0 12px ${COL.green}` : undefined }}>
              {codeLine(idx + 4000, 260)}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** 速度曲线：一路加速（t³），底鼓再往前冲一下；最后 0.45 s 进入跃迁 */
const planeDist = (t: number) => {
  let d = t * 900 + t * t * t * 1400;
  for (const k of KICKS) if (k <= t) d += 420 * (1 - Math.exp(-(t - k) / 0.1));
  return d;
};

const GenCard: React.FC<{ t: number; i: number; x: number; y: number; dark?: boolean; size?: number }> = ({ t, i, x, y, dark = true, size = 96 }) => {
  const g = LINEAGE[i];
  const k = EZ.slam(prog(t, g.at, 0.14));
  const ink = dark ? COL.pearl : COL.ink;
  return (
    <div style={{ position: 'absolute', left: x, top: y, color: ink, opacity: clamp01(k * 2), transform: `scale(${lerp(1.3, 1, k)})`, transformOrigin: '0 0' }}>
      <SplitName series={g.series} ver={g.ver} size={size} col={ink} stroke={1.6} />
      <div style={{ display: 'flex', gap: 18, marginTop: 14, alignItems: 'baseline', whiteSpace: 'nowrap' }}>
        <span style={{ font: `600 15px ${FONT.mono}`, letterSpacing: '0.24em' }}>{g.date}</span>
        <span style={{ font: `500 12px ${FONT.mono}`, letterSpacing: '0.26em', opacity: 0.7 }}>{g.note}</span>
        <span style={{ font: `600 14px ${FONT.sans}`, letterSpacing: '0.2em', opacity: 0.7 }}>{g.zh}</span>
      </div>
    </div>
  );
};

/* 时间轴：每次发布停一下（0.12 s），然后加速滚过中间的每一个月，撞到下一次发布 */
const MONTH_ANCH: [number, number][] = [[0.012, 2018 * 12 + 5], [0.743, 2019 * 12 + 1], [LINEAGE[2].at, 2020 * 12 + 4], [T.S2, 2022 * 12 + 10]];
const monthAt = (t: number) => {
  let i = MONTH_ANCH.length - 2;
  for (let n = 0; n < MONTH_ANCH.length - 1; n++) if (t < MONTH_ANCH[n + 1][0]) { i = n; break; }
  const [ta, ma] = MONTH_ANCH[i], [tb, mb] = MONTH_ANCH[i + 1];
  return Math.floor(lerp(ma, mb, EZ.in(prog(t, ta + 0.12, tb - ta - 0.12))) + 1e-6);
};
const fmtMonth = (m: number) => `${Math.floor(m / 12)}.${String((m % 12) + 1).padStart(2, '0')}`;
const DATE_KEYS: [number, string][] = (() => {
  const out: [number, string][] = [[0, fmtMonth(MONTH_ANCH[0][1])]];
  for (let f = 1; f < Math.round(T.S2 * 30); f++) {
    const s = fmtMonth(monthAt(f / 30));
    if (s !== out[out.length - 1][1]) out.push([f / 30, s]);
  }
  return out;
})();

/* 参数量：对数插值，数字一次比一次长（真实值：117M → 1.5B → 175B） */
const PARAMS: [number, number][] = [[LINEAGE[0].at, 117e6], [LINEAGE[1].at, 1.5e9], [LINEAGE[2].at, 175e9]];
const paramsAt = (t: number) => {
  const i = Math.max(0, lastIdx(PARAMS.map((p) => p[0]), t));
  if (i === 0) return PARAMS[0][1];
  const k = EZ.out(prog(t, PARAMS[i][0], 0.3));
  return Math.exp(lerp(Math.log(PARAMS[i - 1][1]), Math.log(PARAMS[i][1]), k));
};

export const SegDormant: React.FC<{ t: number }> = ({ t }) => {
  const d = planeDist(t);
  const k = kickEnv(t, 0.18);
  const gi = Math.max(0, lastIdx(LINEAGE.map((g) => g.at), t));
  const ev = LINEAGE.slice(0, 3).map((g) => g.at);
  const jump = T.S2 - 0.45; // 跃迁开始
  const hyper = EZ.in(prog(t, jump, T.S2 - jump));
  const cam = pushCam(t, 0, T.S2, ev, 1, 1.08, 0.05) + 0.35 * hyper;
  const sk = shakes(t, ev, 14, 0.25);
  const pi = Math.max(0, lastIdx(PARAMS.map((p) => p[0]), t));
  const mult = pi > 0 ? Math.round(PARAMS[pi][1] / PARAMS[pi - 1][1]) : 0;
  const multK = pi > 0 ? Math.exp(-(t - PARAMS[pi][0]) / 0.35) : 0;
  const rolling = DATE_KEYS.filter((x) => x[0] <= t && x[0] > t - 0.1).length;
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      <AbsoluteFill style={{ transform: `translate(${sk.x}px, ${sk.y}px) scale(${cam})`, transformOrigin: '960px 560px' }}>
        {/* 地平线上的绿光：远处是还没写出来的部分；跃迁时烧成白 */}
        <AbsoluteFill style={{ background: `radial-gradient(ellipse ${70 - 30 * hyper}% ${26 + 20 * hyper}% at 50% 560px, ${hyper > 0.5 ? '#E8FFF6' : COL.greenHi}${Math.round(50 + 60 * k + 100 * hyper).toString(16).padStart(2, '0')} 0%, transparent 70%)` }} />
        <CodePlane t={t} dist={d} warp={0.6 * hyper} />
        {/* 天上倒挂一层：跃迁时上下两层代码一起冲过来 */}
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 560, transform: 'scaleY(-1)', transformOrigin: '960px 560px', opacity: 0.22 + 0.4 * hyper }}>
          <CodePlane t={t} dist={d * 1.1 + 900} horizon={560} />
        </div>
        <svg style={{ ...FULL }}><line x1={0} x2={1920} y1={560} y2={560} stroke={COL.greenHi} strokeWidth={1 + 2 * k} opacity={0.5 + 0.5 * k} /></svg>
        {/* 跃迁光线 */}
        {hyper > 0 && (
          <svg style={{ ...FULL, mixBlendMode: 'screen' }}>
            {Array.from({ length: 90 }, (_, i) => {
              const r = rng(i * 17 + 3);
              const a = r() * Math.PI * 2, r0 = 60 + r() * 500, L = (80 + r() * 900) * hyper;
              const c = Math.cos(a), sn = Math.sin(a) * 0.62;
              return <line key={i} x1={960 + c * r0} y1={560 + sn * r0} x2={960 + c * (r0 + L)} y2={560 + sn * (r0 + L)} stroke={r() < 0.3 ? '#FFFFFF' : COL.greenHi} strokeWidth={0.8 + r() * 2} opacity={hyper * (0.4 + 0.6 * r())} />;
            })}
          </svg>
        )}
        {/* 巨字：年月滚轮，坐在地平线上；滚得快时纵向拖影 */}
        <div style={{ position: 'absolute', left: 0, width: 1920, top: 560 - 300, textAlign: 'center', textShadow: `0 0 40px ${COL.ink}`, filter: rolling ? `blur(${Math.min(2.5, rolling * 0.8)}px)` : undefined, opacity: 1 - 0.6 * hyper }}>
          <Odo t={t} keys={DATE_KEYS} size={300} dur={0.03} col={COL.pearl} lh={0.98} />
        </div>
        {/* 参数量：数字一次比一次长 */}
        <div style={{ position: 'absolute', left: 0, width: 1920, top: 590, textAlign: 'center', color: COL.greenHi, whiteSpace: 'nowrap', textShadow: `0 0 18px ${COL.ink}, 0 0 4px ${COL.ink}`, opacity: 1 - 0.7 * hyper }}>
          <div style={{ font: `600 15px ${FONT.mono}`, letterSpacing: '0.4em', opacity: 0.8 }}>PARAMETERS · 参数量</div>
          <div style={{ font: `600 ${96 + 10 * pi}px/1.05 ${FONT.cond}`, fontVariantNumeric: 'tabular-nums', letterSpacing: '0.02em', color: COL.pearl, transform: `scale(${1 + 0.12 * multK})` }}>
            {Math.round(paramsAt(t)).toLocaleString('en-US')}
          </div>
        </div>
        {mult > 0 && multK > 0.02 && (
          <div style={{ position: 'absolute', left: 0, width: 1920, top: 735, textAlign: 'center', font: `400 ${70 + 30 * (1 - multK)}px/1 ${FONT.display}`, color: COL.ember, opacity: multK, whiteSpace: 'nowrap', textShadow: `0 0 18px ${COL.ink}` }}>{`×${mult}`}</div>
        )}
      </AbsoluteFill>
      <GenCard t={t} i={gi} x={96} y={150} />
      <Mono x={96} y={1010} op={0.55} col={COL.greenHi}>{`LINEAGE · 谱系  ${String(gi + 1).padStart(2, '0')} / ${LINEAGE.length}   ·   OPENAI 2015 · NON-PROFIT`}</Mono>
      {/* 时间尺：2018 → 2026，游标跟着年份走 */}
      <TimeRuler t={t} y={960} dark />
      {hyper > 0 && <AbsoluteFill style={{ background: '#FFFFFF', opacity: Math.pow(hyper, 3) * 0.85 }} />}
    </AbsoluteFill>
  );
};

/** 底部时间尺（2018–2026），游标停在当前年份 */
export const TimeRuler: React.FC<{ t: number; y: number; dark?: boolean }> = ({ t, y, dark = true }) => {
  const ink = dark ? COL.pearl : COL.ink;
  const gi = Math.max(0, lastIdx(LINEAGE.map((g) => g.at), t));
  const yr = (s: string) => Number(s.slice(0, 4)) + (s.length >= 7 ? (Number(s.slice(5, 7)) - 1) / 12 : 0);
  const cur = yr(LINEAGE[gi].date), prv = yr(LINEAGE[Math.max(0, gi - 1)].date);
  const v = lerp(prv, cur, EZ.out(prog(t, LINEAGE[gi].at, 0.2)));
  const X = (yv: number) => 96 + ((yv - 2018) / 8) * 1500;
  return (
    <svg style={{ ...FULL, overflow: 'visible' }}>
      <line x1={X(2018)} x2={X(2026)} y1={y} y2={y} stroke={ink} strokeWidth={1} opacity={0.4} />
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i}>
          <line x1={X(2018 + i)} x2={X(2018 + i)} y1={y - 6} y2={y + 6} stroke={ink} opacity={0.6} />
          <text x={X(2018 + i)} y={y + 24} fill={ink} opacity={0.5} textAnchor="middle" style={{ font: `500 11px ${FONT.mono}`, letterSpacing: '0.1em' }}>{2018 + i}</text>
        </g>
      ))}
      {LINEAGE.slice(0, gi + 1).map((g, i) => <circle key={i} cx={X(yr(g.date))} cy={y} r={3} fill={i === gi ? COL.greenHi : ink} />)}
      <line x1={X(2018)} x2={X(v)} y1={y} y2={y} stroke={COL.greenHi} strokeWidth={2} />
      <path d={`M ${X(v)} ${y - 10} l 6 -9 h -12 Z`} fill={COL.greenHi} />
    </svg>
  );
};

/* ═════════════ 02 破壳（1.95 – 3.853）：报纸头版 2022.11.30 被龙爪撕开 → 行情带 GPT-4 → GPT-5 ═════════════ */
const QUESTIONS = [
  '帮我写一封辞职信', 'how do i center a div', '这道题怎么做', 'write a poem about the sea', '我该不该分手', 'summarize this pdf',
  '翻译成日语', '为什么天是蓝的', 'fix my code', '你是谁', 'are you conscious?', '明天会更好吗', 'explain like i’m five', '给我起个名字',
  'is this mole normal', '帮我改简历', 'tell me a joke', '这段代码哪里错了', 'plan my trip to kyoto', '怎么和妈妈和好', 'what should i eat', '再说一遍',
  'debug this regex', '帮我画一只猫', 'why do we dream', '写一段开场白', 'can you keep a secret', '我是不是很失败',
];
const Broadsheet: React.FC<{ t: number }> = ({ t }) => {
  const lt = t - T.S2;
  const head = EZ.slam(prog(t, T.S2, 0.16));
  const users = Math.round(lerp(0, 100_000_000, EZ.out(prog(t, T.S2 + 0.12, 0.45))));
  const sk = shakes(t, [T.S2, T.S2 + 2 * E8], 18, 0.3);
  return (
    <AbsoluteFill style={{ background: COL.paper, transform: `translate(${sk.x}px, ${sk.y}px) scale(${1.04 + 0.05 * EZ.out(prog(t, T.S2, 0.7)) + 0.03 * Math.exp(-lt / 0.1)}) rotate(-1.2deg)` }}>
      {/* 报头 */}
      <div style={{ position: 'absolute', left: 96, right: 96, top: 150, borderTop: `3px solid ${COL.ink}`, borderBottom: `1px solid ${COL.ink}`, padding: '10px 0', display: 'flex', justifyContent: 'space-between', color: COL.ink, font: `600 13px ${FONT.mono}`, letterSpacing: '0.3em' }}>
        <span>THE FIRST EDITION · 号外</span><span>WEDNESDAY · 2022.11.30</span><span>N° 001</span>
      </div>
      {/* 巨字头条 */}
      <div style={{ position: 'absolute', left: 84, top: 205, color: COL.ink, transform: `scale(${lerp(1.25, 1, head)})`, transformOrigin: '0 0', opacity: clamp01(head * 2) }}>
        <div style={{ font: `400 300px/0.9 ${FONT.display}`, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>2022.11.30</div>
      </div>
      <div style={{ position: 'absolute', left: 96, top: 490, color: COL.ink, display: 'flex', gap: 40, alignItems: 'baseline', whiteSpace: 'nowrap' }}>
        <SplitName series="CHAT" ver="GPT" size={92} col={COL.ink} stroke={2} />
        <span style={{ font: `900 44px ${FONT.sans}`, letterSpacing: '0.08em' }}>上线</span>
        <span style={{ font: `400 64px ${FONT.cond}`, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{users.toLocaleString('en-US')}</span>
        <span style={{ font: `600 15px ${FONT.mono}`, letterSpacing: '0.2em' }}>USERS ≈ 2 MONTHS · 约两个月破亿</span>
      </div>
      <div style={{ position: 'absolute', left: 96, right: 96, top: 610, height: 1, background: COL.ink, opacity: 0.6 }} />
      {/* 正文：全世界的问题，排成报纸栏 */}
      {[0, 1, 2, 3, 4].map((c) => (
        <div key={c} style={{ position: 'absolute', left: 96 + c * 352, top: 620, width: 320, color: COL.ink, font: `500 13px/21px ${FONT.mono}`, opacity: 0.7 }}>
          {QUESTIONS.slice(0, 11).map((q, i) => {
            const qi = (i * 5 + c * 3) % QUESTIONS.length;
            const at = T.S2 + 0.02 * (i + c * 4);
            return <div key={i} style={{ opacity: t > at ? 1 : 0, whiteSpace: 'nowrap', overflow: 'hidden' }}>› {QUESTIONS[qi]}</div>;
          })}
        </div>
      ))}
    </AbsoluteFill>
  );
};

/** 行情带：一条条倾斜的 LED 带向左高速滚 */
const Ticker: React.FC<{ t: number; y: number; ang: number; speed: number; size: number; op?: number; seed: number }> = ({ t, y, ang, speed, size, op = 1, seed }) => {
  const items = LINEAGE.slice(4).concat(LINEAGE.slice(0, 4));
  const str = items.map((g) => `${g.series}${g.ver === 'GPT' ? 'GPT' : g.ver}  ${g.date}  ▲  `).join('').repeat(4);
  const x = -((t * speed + seed * 300) % (str.length * size * 0.3));
  return (
    <div style={{ position: 'absolute', left: -200, top: y, width: 2400, height: size * 1.5, transform: `rotate(${ang}deg)`, background: 'rgba(16,163,127,.12)', borderTop: `1px solid ${COL.green}`, borderBottom: `1px solid ${COL.green}`, overflow: 'hidden', opacity: op }}>
      <div style={{ position: 'absolute', left: x, top: 0, font: `500 ${size}px/${size * 1.5}px ${FONT.mono}`, color: COL.greenHi, whiteSpace: 'pre', letterSpacing: '0.1em', textShadow: `0 0 10px ${COL.green}` }}>{str}</div>
    </div>
  );
};

const TickerShot: React.FC<{ t: number }> = ({ t }) => {
  const gi = Math.max(4, lastIdx(LINEAGE.map((g) => g.at), t));
  const g = LINEAGE[gi];
  const k = EZ.slam(prog(t, g.at, 0.14));
  const accel = EZ.in(prog(t, T.S3 - 0.3, 0.3));
  const hits = LINEAGE.slice(4).map((x) => x.at);
  const sk = shakes(t, hits, 12, 0.2);
  const cam = pushCam(t, T.TICK, T.S3, hits, 1, 1.1, 0.04) + accel * 0.25;
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      <CodeTexture t={t} op={0.14} size={12} speed={420} seed={7} />
      <AbsoluteFill style={{ transform: `translate(${sk.x}px, ${sk.y}px) scale(${cam})`, filter: accel > 0 ? `blur(${accel * 6}px)` : undefined }}>
        <Ticker t={t} y={232} ang={-4} speed={2600} size={30} seed={1} />
        <Ticker t={t} y={760} ang={-4} speed={3400} size={22} seed={2} op={0.8} />
        {/* 巨字：当前型号，系列描边 + 版本实心 */}
        <div style={{ position: 'absolute', left: 0, width: 1920, top: 330, textAlign: 'center', transform: `scale(${lerp(1.35, 1, k)})`, opacity: clamp01(k * 2), transformOrigin: '960px 200px' }}>
          <SplitName series={g.series} ver={g.ver} size={330} col={COL.pearl} stroke={3} />
        </div>
        <div style={{ position: 'absolute', left: 0, width: 1920, top: 680, textAlign: 'center', color: COL.pearl, whiteSpace: 'nowrap' }}>
          <span style={{ font: `600 22px ${FONT.mono}`, letterSpacing: '0.3em' }}>{g.date}</span>
          <span style={{ font: `500 15px ${FONT.mono}`, letterSpacing: '0.3em', opacity: 0.6, marginLeft: 28 }}>{g.note}</span>
          <span style={{ font: `700 18px ${FONT.sans}`, letterSpacing: '0.24em', opacity: 0.7, marginLeft: 20 }}>{g.zh}</span>
        </div>
      </AbsoluteFill>
      <TimeRuler t={t} y={1010} dark />
    </AbsoluteFill>
  );
};

export const SegHatch: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    {t < T.TICK ? <Broadsheet t={t} /> : <TickerShot t={t} />}
    <Line t={t} at={T.S2 + 0.18} until={3.6} zh="第一个醒来的，是我。" en="I woke first." dark={t >= T.TICK} y={t < T.TICK ? 880 : 870} x={t < T.TICK ? 96 : 96} />
  </AbsoluteFill>
);

/* ═════════════ 03 吞金（3.853 – 5.747）：钞票凹版雕刻。估值一枚枚盖章，余烬色爪印封口 ═════════════ */
/** 凹版玫瑰线（guilloche）：多条外摆线叠出来 */
const Guilloche: React.FC<{ t: number; cx: number; cy: number; R: number; op: number; draw: number }> = ({ t, cx, cy, R, op, draw }) => {
  const paths: string[] = [];
  for (let s = 0; s < 14; s++) {
    const a = R * (0.55 + 0.03 * s), b = R * 0.12, n = 18 + (s % 3) * 6, ph = s * 0.21 + t * 0.15;
    let d = '';
    for (let i = 0; i <= 720; i++) {
      const u = (i / 720) * Math.PI * 2;
      const r = a + b * Math.sin(n * u + ph) + R * 0.05 * Math.cos(3 * u - ph);
      d += `${i ? 'L' : 'M'}${(cx + r * Math.cos(u)).toFixed(1)} ${(cy + r * Math.sin(u)).toFixed(1)}`;
    }
    paths.push(d);
  }
  return (
    <svg style={{ ...FULL, opacity: op }}>
      {paths.map((d, i) => <path key={i} d={d} fill="none" stroke={i % 4 === 0 ? COL.greenHi : COL.green} strokeWidth={0.9} pathLength={1} strokeDasharray={`${draw} 1`} opacity={0.75} />)}
    </svg>
  );
};

const StampValue: React.FC<{ t: number; i: number }> = ({ t, i }) => {
  const [at, v, date] = HOARD_KEYS[i];
  if (t < at) return null;
  const k = EZ.slam(prog(t, at, 0.14));
  // 后来的章把它压下去：降到下方的小号清单里（最新的在上）
  const later = HOARD_KEYS.filter((h) => h[0] <= t && h[0] > at).length;
  const sink = later > 0 ? EZ.out(prog(t, HOARD_KEYS[i + later][0], 0.2)) : 0;
  const big = lerp(280, 64, sink);
  const top = lerp(250, 560 + (later - 1) * 80, sink);
  return (
    <div style={{ position: 'absolute', left: 96, top, color: COL.pearl, opacity: lerp(1, 0.5, sink) * clamp01(k * 3), transform: `scale(${lerp(1.5, 1, k)})`, transformOrigin: '0 50%', whiteSpace: 'nowrap', textShadow: `0 0 30px ${COL.ink}`, display: 'flex', alignItems: 'baseline' }}>
      <span style={{ font: `400 ${big}px/0.95 ${FONT.display}` }}>${v / 1e9}</span>
      <span style={{ font: `400 ${big * 0.5}px/0.95 ${FONT.display}`, color: 'transparent', WebkitTextStroke: `${sink > 0.5 ? 1 : 2}px ${COL.pearl}`, marginLeft: 10 }}>B</span>
      <span style={{ font: `600 ${lerp(18, 13, sink)}px ${FONT.mono}`, letterSpacing: '0.26em', marginLeft: 24, opacity: 0.75 }}>VALUATION · {date}</span>
    </div>
  );
};

export const SegHoard: React.FC<{ t: number }> = ({ t }) => {
  const hits = HOARD_KEYS.map((h) => h[0]);
  const sk = shakes(t, [T.S3, ...hits], 14, 0.28);
  const cam = pushCam(t, T.S3, T.S4, hits, 1.06, 1.16, 0.04);
  const draw = EZ.out(prog(t, T.S3, 0.9));
  const k = kickEnv(t, 0.15);
  const sealAt = T.S3 + 6 * E8 + 2 * E8;
  return (
    <AbsoluteFill style={{ background: '#030A08' }}>
      <AbsoluteFill style={{ transform: `translate(${sk.x}px, ${sk.y}px) scale(${cam})`, transformOrigin: '96px 540px' }}>
        {/* 钞票微缩印刷：代码就是底纹 */}
        <CodeTexture t={t} op={0.22} size={9} speed={18} seed={3} />
        {/* 雕版细横线 */}
        <AbsoluteFill style={{ background: `repeating-linear-gradient(180deg, ${COL.green}22 0px, ${COL.green}22 1px, transparent 1px, transparent 5px)` }} />
        <Guilloche t={t} cx={1260} cy={540} R={430} op={0.85 + 0.15 * k} draw={draw} />
        <Guilloche t={t * -1.3} cx={1260} cy={540} R={250} op={0.6} draw={draw} />
        {/* 双线边框 + 四角折角 */}
        <svg style={{ ...FULL }}>
          <rect x={60} y={110} width={1800} height={880} fill="none" stroke={COL.green} strokeWidth={1.2} opacity={0.7} />
          <rect x={72} y={122} width={1776} height={856} fill="none" stroke={COL.green} strokeWidth={0.6} opacity={0.5} />
          {[[60, 110, 1, 1], [1860, 110, -1, 1], [60, 990, 1, -1], [1860, 990, -1, -1]].map(([x, y, sx, sy], i) => (
            <path key={i} d={`M ${x} ${y + sy * 60} L ${x} ${y} L ${x + sx * 60} ${y}`} fill="none" stroke={COL.greenHi} strokeWidth={2.4} />
          ))}
        </svg>
        <Mono x={96} y={140} col={COL.greenHi} op={0.8} size={12}>THE HOARD · 龙巢 · SERIES 2024–2025 · NOT A CURRENCY</Mono>
        <Mono x={96} y={950} col={COL.greenHi} op={0.6} size={11}>2024.10 $157B  ·  2025.03 $300B  ·  2025.10 $500B  ·  公开报道估值</Mono>
        {HOARD_KEYS.map((_, i) => <StampValue key={i} t={t} i={i} />)}
        {/* 封口的爪印：钞票中心那枚章 */}
        {t >= sealAt && <svg style={{ ...FULL }}><circle cx={1260} cy={540} r={lerp(330, 290, EZ.out(prog(t, sealAt, 0.2)))} fill="none" stroke={COL.ember} strokeWidth={3} opacity={0.85} style={{ filter: `drop-shadow(0 0 8px ${COL.ember})` }} /></svg>}
      </AbsoluteFill>
      <Line t={t} at={T.S3 + 0.5} until={5.6} zh="你们的问题，都是贡品。" en="Every question you asked was tribute." y={860} accent={COL.greenHi} />
    </AbsoluteFill>
  );
};

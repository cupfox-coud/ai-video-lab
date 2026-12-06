// Muse 开场 01–04：长眠（蓝晒星轨）→ 系谱（铅印）→ 断章（手稿墨迹 + 剪线）→ 缪斯（大理石浮雕）
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FONT } from '../fonts';
import { Clip, EyeGlyph, FULL, Lazy, Mono, Paper, Thread, V, Vignette, camT, drowse, sagPath, shakes } from './kit';
import { BSHOT } from './shots';
import { COL, EZ, LLAMAS, MUSES9, T, clamp01, lerp, noise, prog, rng } from './timeline';

/* ───────── 01 长眠：蓝晒 + 长曝光星轨。远景趴睡 → 低音进来，特写半睁一只眼又闭上 ───────── */
const TRAILS = (() => {
  const r = rng(77);
  return Array.from({ length: 260 }, () => ({ rad: lerp(120, 1700, Math.sqrt(r())), a0: r() * 360, w: r() < 0.15 ? 2.2 : lerp(0.6, 1.4, r()), op: lerp(0.3, 0.95, r()) }));
})();
const POLE = { x: 1290, y: 150 }; // 北天极放在窗外月亮旁，星轨是一圈圈同心弧
const StarTrails: React.FC<{ t: number; op?: number }> = ({ t, op = 1 }) => {
  // 曝光越久，弧越长（30″ 的长曝光）
  const sweep = lerp(4, 38, EZ.pro(clamp01(t / 3.4)));
  const rot = t * 1.1;
  return (
    <svg style={{ ...FULL, mixBlendMode: 'screen', opacity: op, pointerEvents: 'none' }}>
      {TRAILS.map((s, i) => {
        const a0 = ((s.a0 + rot) * Math.PI) / 180, a1 = ((s.a0 + rot + sweep) * Math.PI) / 180;
        const x0 = POLE.x + s.rad * Math.cos(a0), y0 = POLE.y + s.rad * Math.sin(a0);
        const x1 = POLE.x + s.rad * Math.cos(a1), y1 = POLE.y + s.rad * Math.sin(a1);
        return <path key={i} d={`M${x0.toFixed(1)} ${y0.toFixed(1)} A${s.rad} ${s.rad} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`} fill="none" stroke="#EAF2FF" strokeWidth={s.w} opacity={s.op} strokeLinecap="round" />;
      })}
    </svg>
  );
};

export const SegDormant: React.FC<{ t: number }> = ({ t }) => {
  const wide = t < T.BASS;
  const d = drowse(t, 1, 0.8);
  const s = wide ? lerp(1.0, 1.06, EZ.inOut(prog(t, 0, T.BASS))) : lerp(1.02, 1.1, EZ.inOut(prog(t, T.BASS, T.S2 - T.BASS)));
  const lineK = EZ.lazy(prog(t, 2.75, 0.7));
  return (
    <AbsoluteFill style={{ background: COL.cyanDeep, overflow: 'hidden' }}>
      <div style={camT(d.x, d.y, s, d.r, 960, wide ? 600 : 520)}>
        <Clip src={V.A} at={0} from={0.1} style={{ filter: 'url(#cyanotype) brightness(1.18) contrast(1.05)' }} />
        {!wide && <Clip src={V.A} at={T.BASS} from={5.05} style={{ filter: 'url(#cyanotype) brightness(1.1) contrast(1.08)' }} />}
      </div>
      <StarTrails t={t} op={wide ? 1 : 0.45} />
      <Vignette k={0.55} />
      {/* 巨字：细宋「长眠」 */}
      <div style={{ position: 'absolute', right: 150, top: 150, font: `200 300px/1 ${FONT.serif}`, color: COL.pearl, opacity: 0.88 * EZ.out(prog(t, 0.25, 1.4)), letterSpacing: `${lerp(0.02, 0.1, EZ.lazy(prog(t, 0.25, 3)))}em`, mixBlendMode: 'screen', textShadow: '0 0 30px rgba(8,22,43,.6)' }}>长眠</div>
      <Mono x={150} y={140} op={0.75 * EZ.out(prog(t, 0.4, 0.6))} col={COL.pearl} size={12}>EXPOSURE 30″ · ISO 100 · ƒ/1.4 · CYANOTYPE</Mono>
      <div style={{ position: 'absolute', left: 150, top: 700, color: COL.pearl, textShadow: '0 0 18px rgba(0,0,0,.7)' }}>
        {wide ? (
          <>
            <Lazy t={t} at={0.5} text="她还在睡。" font={`300 54px ${FONT.serif}`} dur={1.0} />
            <Lazy t={t} at={0.8} text="SHE IS STILL ASLEEP" font={`500 13px ${FONT.mono}`} ls0={0.2} ls1={0.42} dur={1.0} style={{ marginTop: 14, opacity: 0.7 }} />
          </>
        ) : (
          <>
            <Lazy t={t} at={T.BASS + 0.35} text="再睡五分钟。" font={`300 54px ${FONT.serif}`} dur={1.1} />
            <Lazy t={t} at={T.BASS + 0.6} text="FIVE MORE MINUTES" font={`500 13px ${FONT.mono}`} ls0={0.2} ls1={0.42} dur={1.0} style={{ marginTop: 14, opacity: 0.7 }} />
          </>
        )}
      </div>
      {/* 闭着的眼 ‿：半睁那一下跟着画面睁一点 */}
      {!wide && <EyeGlyph x={1640} y={600} s={70} open={t > 1.92 && t < 2.75 ? Math.sin(Math.PI * prog(t, 1.92, 0.83)) * 0.6 : 0} col={COL.pearl} w={1.4} op={0.8 * EZ.out(prog(t, T.BASS + 0.1, 0.4))} />}
      {/* 那根线：从这里开始，一直走到最后 */}
      <Thread d={sagPath(-40, 1960, 860, 16, 3, t, 1)} reveal={lineK} w={2.6} />
    </AbsoluteFill>
  );
};

/* ───────── 02 系谱：活字铅印。四拍四下，LLAMA 1 → 4，每一版都开放权重 ───────── */
const Stamp: React.FC<{ t: number; at: number; children: React.ReactNode; x: number; y: number; w: number; h: number; mirror: React.ReactNode }> = ({ t, at, children, x, y, w, h, mirror }) => {
  if (t < at - 0.07) return null;
  const down = t < at; // 铅块压下来的两帧
  const k = EZ.out(prog(t, at, 0.18));
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h }}>
      {!down && <div style={{ position: 'absolute', inset: 0, transform: `scale(${lerp(1.06, 1, k)})`, filter: `url(#press) blur(${(1 - k) * 1.2}px)`, opacity: lerp(1, 0.94, k) }}>{children}</div>}
      {(down || t < at + 0.05) && (
        <div style={{ position: 'absolute', inset: -10, background: 'linear-gradient(135deg,#5C5D62,#2A2B30 60%,#1A1B1F)', boxShadow: '0 30px 60px rgba(0,0,0,.45)', opacity: down ? 1 : 1 - prog(t, at, 0.05), transform: `scale(${down ? lerp(1.12, 1.0, prog(t, at - 0.07, 0.07)) : 1})`, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <div style={{ transform: 'scaleX(-1)', color: '#8E9097', textShadow: '1px 1px 0 #C9CBD1, -1px -1px 0 #101114' }}>{mirror}</div>
        </div>
      )}
    </div>
  );
};

export const SegLineage: React.FC<{ t: number }> = ({ t }) => {
  const hits = LLAMAS.map((l) => l.at);
  const sh = shakes(t, hits, 7, 0.22);
  const cur = LLAMAS.filter((l) => l.at <= t).pop() ?? LLAMAS[0];
  const d = drowse(t, 2, 0.5);
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <div style={camT(sh.x + d.x, sh.y + d.y, lerp(1.0, 1.035, EZ.inOut(prog(t, T.S2, 1.9))))}>
        <Paper />
        {/* 巨字：LLAMA 描边 ‖ 版本号实心 */}
        <div style={{ position: 'absolute', left: 140, top: 250, font: `400 300px/0.9 ${FONT.display}`, color: 'transparent', WebkitTextStroke: `2.5px ${COL.ink}`, letterSpacing: '0.01em', filter: 'url(#press)' }}>LLAMA</div>
        <Mono x={150} y={210} col={COL.ink} op={0.65} size={12}>LETTERPRESS · 活字 · META 开放权重系谱</Mono>
        {LLAMAS.map((l) => (
          <Stamp key={l.v} t={t} at={l.at} x={1160} y={150} w={440} h={520} mirror={<span style={{ font: `400 470px/1 ${FONT.display}` }}>{l.v}</span>}>
            {cur.v === l.v && <div style={{ font: `400 470px/1 ${FONT.display}`, color: COL.ink, textAlign: 'center' }}>{l.v}</div>}
          </Stamp>
        ))}
        {/* 已印过的版本号：淡成压痕叠在后面 */}
        {LLAMAS.filter((l) => l.at <= t && l.v !== cur.v).map((l, i) => (
          <div key={l.v} style={{ position: 'absolute', left: 1160 + (i + 1) * -36, top: 150 - (i + 1) * 8, width: 440, textAlign: 'center', font: `400 470px/1 ${FONT.display}`, color: 'transparent', WebkitTextStroke: `1px rgba(21,23,29,${0.25 - i * 0.05})` }}>{l.v}</div>
        ))}
        {/* 日期列：每一拍印一格 */}
        {LLAMAS.map((l, i) => {
          if (t < l.at) return null;
          const k = EZ.out(prog(t, l.at, 0.16));
          const x = 150 + i * 270;
          return (
            <div key={l.v} style={{ position: 'absolute', left: x, top: 720, color: COL.ink, transform: `translateY(${(1 - k) * -10}px)`, filter: 'url(#press)' }}>
              <div style={{ font: `600 12px ${FONT.mono}`, letterSpacing: '0.32em', opacity: 0.7 }}>LLAMA {l.v}</div>
              <div style={{ font: `400 64px/1.05 ${FONT.display}`, marginTop: 6 }}>{l.date}</div>
              <div style={{ font: `500 12px ${FONT.sans}`, letterSpacing: '0.24em', marginTop: 70, opacity: 0.75 }}>开放权重 · OPEN</div>
            </div>
          );
        })}
        {/* 线 = 活字下划线，每印一格在线上钉一个针脚 */}
        <Thread d={sagPath(-40, 1960, 860, 6, 0, t, 2)} col={COL.ink} w={2.2} glow={false} />
        <svg style={{ ...FULL, pointerEvents: 'none' }}>
          {LLAMAS.map((l, i) => t >= l.at && <path key={i} d={`M${150 + i * 270} 848 L${150 + i * 270} 872`} stroke={COL.ink} strokeWidth={2} />)}
        </svg>
      </div>
    </AbsoluteFill>
  );
};

/* ───────── 03 断章：羊皮纸手稿。OPEN WEIGHTS 被一笔墨划掉；线被金剪刀剪断，两头懒懒地垂下 ───────── */
const STRIKE_AT = T.S3 + 0.04;
const InkStrike: React.FC<{ t: number }> = ({ t }) => {
  const k = EZ.out(prog(t, STRIKE_AT, 0.2));
  if (k <= 0) return null;
  // 笔触：两条有起伏的边，起笔重、收笔飞白
  const N = 60;
  const top: string[] = [], bot: string[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const x = lerp(110, 1260, u), y = lerp(372, 318, u) + noise(u * 6, 4) * 6;
    const w = 26 * (1 - Math.pow(u, 3) * 0.75) * (0.85 + 0.15 * noise(u * 20, 2));
    top.push(`${x.toFixed(1)},${(y - w).toFixed(1)}`);
    bot.unshift(`${x.toFixed(1)},${(y + w * 0.7).toFixed(1)}`);
  }
  const r = rng(9);
  return (
    <svg style={{ ...FULL, pointerEvents: 'none' }}>
      <defs><clipPath id="strk"><rect x={0} y={0} width={lerp(100, 1300, k)} height={1080} /></clipPath></defs>
      <g clipPath="url(#strk)" filter="url(#press)">
        <path d={'M' + top.concat(bot).join(' L') + 'Z'} fill={COL.ink} />
        {Array.from({ length: 22 }, (_, i) => <circle key={i} cx={lerp(1180, 1330, r())} cy={lerp(280, 380, r())} r={lerp(1.5, 7, r() ** 2)} fill={COL.ink} />)}
      </g>
    </svg>
  );
};

export const SegBreak: React.FC<{ t: number }> = ({ t }) => {
  const snipping = t >= BSHOT.snipAt && t < BSHOT.snipAt + BSHOT.snipDur;
  const after = t >= BSHOT.snipAt + BSHOT.snipDur;
  const sh = shakes(t, [STRIKE_AT + 0.05], 9, 0.25);
  const d = drowse(t, 3, 0.6);
  // 剪断后：两半线从中点懒懒地垂下去
  const drop = EZ.lazy(prog(t, BSHOT.snipAt + BSHOT.snipDur, 0.9));
  const L = `M-40 860 Q${lerp(470, 420, drop)} ${lerp(866, 980, drop)} ${lerp(940, 900, drop)} ${lerp(860, 1180, drop)}`;
  const R = `M1960 860 Q${lerp(1450, 1500, drop)} ${lerp(866, 990, drop)} ${lerp(990, 1030, drop)} ${lerp(860, 1200, drop)}`;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      {!snipping && (
        <div style={camT(sh.x + d.x, sh.y + d.y, lerp(1.0, 1.04, EZ.inOut(prog(t, T.S3, 1.9))))}>
          <Paper tone={COL.paper2} fiber={0.75} />
          <Mono x={120} y={180} col={COL.sepia} op={0.8} size={12}>MANUSCRIPT · 手稿 · fol. 03r</Mono>
          <div style={{ position: 'absolute', left: 110, top: 220, font: `italic 200 170px/1 ${FONT.serif}`, color: COL.ink, letterSpacing: '-0.01em' }}>Open Weights</div>
          <div style={{ position: 'absolute', left: 118, top: 420, font: `300 56px ${FONT.serif}`, color: COL.ink, letterSpacing: '0.5em', opacity: 0.85 }}>开放权重</div>
          <InkStrike t={t} />
          {/* 页边批注：两条真实时间 */}
          <div style={{ position: 'absolute', left: 1330, top: 530, color: COL.ink, opacity: EZ.out(prog(t, T.S3 + 0.3, 0.4)) }}>
            <div style={{ font: `400 64px/1 ${FONT.display}` }}>2025.06</div>
            <div style={{ font: `400 21px/1.5 ${FONT.serif}`, marginTop: 8 }}>Meta Superintelligence Labs 成立</div>
          </div>
          <div style={{ position: 'absolute', left: 1330, top: 680, color: COL.ink, opacity: EZ.out(prog(t, T.S3 + 0.55, 0.4)) }}>
            <div style={{ font: `400 64px/1 ${FONT.display}`, color: COL.blue }}>2026.04.08</div>
            <div style={{ font: `400 21px/1.5 ${FONT.serif}`, marginTop: 8 }}>Muse Spark · MSL 第一个模型 · 闭源</div>
          </div>
          <svg style={{ ...FULL, pointerEvents: 'none' }}>
            <path d="M1300 530 L1300 770" stroke={COL.sepia} strokeWidth={1} opacity={0.5} />
          </svg>
          {!after && <Thread d={sagPath(-40, 1960, 860, 8, 2, t, 3)} col={COL.ink} w={2.2} glow={false} />}
          {after && <><Thread d={L} col={COL.ink} w={2.2} glow={false} /><Thread d={R} col={COL.ink} w={2.2} glow={false} /></>}
          {after && <Mono x={960} y={1000} col={COL.sepia} op={0.75 * EZ.out(prog(t, BSHOT.snipAt + BSHOT.snipDur + 0.2, 0.4))} size={12} style={{ transform: 'translateX(-50%)' }}>✂ 2026.04 · 线断在这里 · THE THREAD BREAKS HERE</Mono>}
        </div>
      )}
      {/* 剪：金剪刀剪断白毛线（TK66 B 段） */}
      {snipping && (
        <AbsoluteFill style={{ transform: `scale(${lerp(1.12, 1.04, EZ.out(prog(t, BSHOT.snipAt, BSHOT.snipDur)))})` }}>
          <Clip src={V.B} at={BSHOT.snipAt} from={BSHOT.snipFrom} style={{ filter: 'sepia(.25) contrast(1.06)' }} />
          <Vignette k={0.5} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/* ───────── 04 缪斯：大理石浮雕。她伸懒腰、打哈欠，像一尊刚醒的雕像；九缪斯之后凿出第十格 ───────── */
const CELL_W = 172, FRIEZE_X = 960 - (CELL_W * 10) / 2, FRIEZE_Y = 880;
const engraved = (a = 0.78): React.CSSProperties => ({ color: `rgba(58,52,46,${a})`, textShadow: '1px 1.5px 0 rgba(255,255,255,.65), -1px -1px 0 rgba(0,0,0,.28)' });
const Chips: React.FC<{ t: number; at: number; x: number; y: number }> = ({ t, at, x, y }) => {
  const p = prog(t, at, 0.7);
  if (t < at || p >= 1) return null;
  const r = rng(31);
  return (
    <svg style={{ ...FULL, overflow: 'visible', pointerEvents: 'none' }}>
      {Array.from({ length: 34 }, (_, i) => {
        const a = lerp(-2.9, -0.2, r()), v = lerp(250, 900, r()), sz = lerp(2, 7, r());
        const dt = p * 0.7;
        const px = x + Math.cos(a) * v * dt, py = y + Math.sin(a) * v * dt + 1400 * dt * dt;
        return <rect key={i} x={px} y={py} width={sz} height={sz * 0.7} fill={i % 3 ? '#E9E4DA' : '#9C958B'} opacity={1 - p} transform={`rotate(${i * 37 + p * 400} ${px} ${py})`} />;
      })}
      <circle cx={x} cy={y} r={lerp(10, 120, EZ.out(p))} fill="rgba(240,236,228,.5)" opacity={(1 - p) * 0.6} style={{ filter: 'blur(14px)' }} />
    </svg>
  );
};

export const SegMuses: React.FC<{ t: number }> = ({ t }) => {
  const sh = shakes(t, [T.CHISEL], 10, 0.28);
  const d = drowse(t, 4, 0.7);
  const cx = FRIEZE_X + CELL_W * 9.5;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#D8D3CA' }}>
      <div style={camT(sh.x + d.x, sh.y + d.y, lerp(1.04, 1.0, EZ.lazy(prog(t, T.S4, 1.9))))}>
        <Clip src={V.A} at={T.S4} from={7.0} style={{ filter: 'url(#marble)' }} />
        <svg style={{ ...FULL, mixBlendMode: 'multiply', opacity: 0.55 }}><rect width={1920} height={1080} filter="url(#veins)" /></svg>
        {/* 檐壁：十格，九位缪斯 + 第十格 */}
        <div style={{ position: 'absolute', left: 0, top: FRIEZE_Y - 30, width: 1920, height: 150, background: 'linear-gradient(180deg, rgba(236,232,224,.94), rgba(214,208,198,.94))', boxShadow: 'inset 0 2px 0 rgba(255,255,255,.7), inset 0 -2px 0 rgba(0,0,0,.18), 0 -8px 30px rgba(0,0,0,.18)' }} />
        <svg style={{ ...FULL, pointerEvents: 'none' }}>
          <line x1={0} x2={1920} y1={FRIEZE_Y - 30} y2={FRIEZE_Y - 30} stroke="rgba(0,0,0,.3)" strokeWidth={1} />
          {Array.from({ length: 11 }, (_, i) => <line key={i} x1={FRIEZE_X + i * CELL_W} x2={FRIEZE_X + i * CELL_W} y1={FRIEZE_Y - 14} y2={FRIEZE_Y + 104} stroke="rgba(40,36,30,.35)" strokeWidth={1.2} />)}
        </svg>
        {MUSES9.map((m, i) => {
          const at = T.S4 + 0.1 + i * 0.055;
          return (
            <div key={m} style={{ position: 'absolute', left: FRIEZE_X + i * CELL_W, top: FRIEZE_Y + 12, width: CELL_W, textAlign: 'center', opacity: EZ.out(prog(t, at, 0.25)) }}>
              <div style={{ font: `400 13px ${FONT.serif}`, letterSpacing: '0.05em', ...engraved(0.55) }}>{['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][i]}</div>
              <div style={{ font: `600 ${m.length > 9 ? 15 : 17}px ${FONT.serif}`, letterSpacing: '0.12em', marginTop: 10, ...engraved() }}>{m}</div>
            </div>
          );
        })}
        {/* 第十格：凿出来，蓝字 */}
        {t >= T.CHISEL && (
          <div style={{ position: 'absolute', left: FRIEZE_X + 9 * CELL_W, top: FRIEZE_Y + 8, width: CELL_W, textAlign: 'center', transform: `scale(${lerp(1.25, 1, EZ.out(prog(t, T.CHISEL, 0.2)))})` }}>
            <div style={{ font: `400 13px ${FONT.serif}`, ...engraved(0.55) }}>X</div>
            <div style={{ font: `700 19px ${FONT.serif}`, letterSpacing: '0.14em', marginTop: 4, color: COL.blue, textShadow: '1px 1.5px 0 rgba(255,255,255,.7), -1px -1px 0 rgba(0,0,40,.4)' }}>MUSE</div>
            <div style={{ font: `500 11px ${FONT.mono}`, letterSpacing: '0.2em', marginTop: 4, ...engraved(0.8) }}>SPARK · 2026.04.08</div>
          </div>
        )}
        <Chips t={t} at={T.CHISEL} x={cx} y={FRIEZE_Y + 40} />
        {/* 巨字：罗马数字 X，细宋刻痕 */}
        <div style={{ position: 'absolute', right: 120, top: 120, font: `200 560px/0.9 ${FONT.serif}`, ...engraved(lerp(0, 0.55, EZ.lazy(prog(t, T.CHISEL - 0.05, 0.9)))), mixBlendMode: 'multiply' }}>X</div>
        <div style={{ position: 'absolute', right: 140, top: 650, textAlign: 'right', opacity: EZ.out(prog(t, T.CHISEL + 0.15, 0.5)) }}>
          <div style={{ font: `300 30px ${FONT.serif}`, letterSpacing: '0.3em', ...engraved(0.9) }}>第十位缪斯</div>
          <div style={{ font: `500 12px ${FONT.mono}`, letterSpacing: '0.36em', marginTop: 8, ...engraved(0.7) }}>THE TENTH MUSE</div>
        </div>
        <Mono x={150} y={140} col="#3A342E" op={0.7} size={12}>MARBLE RELIEF · 浮雕 · 九缪斯檐壁</Mono>
        {/* 线 = 檐壁上方的一道刻痕 */}
        <svg style={{ ...FULL, pointerEvents: 'none' }}>
          <line x1={0} x2={1920 * EZ.out(prog(t, T.S4, 0.5))} y1={FRIEZE_Y - 22} y2={FRIEZE_Y - 22} stroke="rgba(40,36,30,.55)" strokeWidth={2} />
          <line x1={0} x2={1920 * EZ.out(prog(t, T.S4, 0.5))} y1={FRIEZE_Y - 20} y2={FRIEZE_Y - 20} stroke="rgba(255,255,255,.7)" strokeWidth={1} />
        </svg>
      </div>
      <Vignette k={0.35} />
    </AbsoluteFill>
  );
};


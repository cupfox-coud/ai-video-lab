// 01 剧本 · 02 分镜 · 03 打板 → ACTION
// v2（用户：「太像 PPT、太慢」）：纸面放进三维里、镜头追着光标跑；分镜每格一拍闪成彩色实拍；打板从纵深飞来，合板后直接切她的视差镜头
// v3（用户四条意见）：真剧本纸 + 打字机；分镜改成导演拿铅笔现场画；合板后胶片倒带 + 3·2·1 片头倒数；M4 换成 TK66 生成的新实拍镜头
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile } from 'remotion';
import { FONT } from '../fonts';
import { A, CamKey, Mono, Sticks, Viewfinder, Wave, camAt, camCss, shake, shakes } from './kit';
import { COL, EZ, LINEAGE, T, clamp01, lerp, prog, rng } from './timeline';

/* ───────── 打字机：逐字砸下，每个字墨色深浅不一 ───────── */
const Typed: React.FC<{ t: number; at: number; text: string; cps?: number; style: React.CSSProperties; cursor?: boolean }> = ({ t, at, text, cps = 34, style, cursor }) => {
  if (t < at) return null;
  const n = Math.min(text.length, Math.floor((t - at) * cps) + 1);
  const r = rng(text.length * 97 + Math.round(at * 100));
  const ink = [...text].map(() => 0.75 + 0.25 * r());
  const done = n >= text.length;
  return (
    <div style={{ position: 'absolute', whiteSpace: 'pre', ...style }}>
      {[...text].slice(0, n).map((c, i) => {
        const age = t - at - i / cps;
        const k = clamp01(age / 0.06);
        return <span key={i} style={{ opacity: ink[i] * lerp(0.3, 1, k), display: 'inline-block', transform: `translateY(${(1 - k) * -0.12}em) scale(${lerp(1.25, 1, k)})` }}>{c}</span>;
      })}
      {cursor && (!done || Math.floor(t * 4) % 2 === 0) && <span style={{ display: 'inline-block', width: '0.5em', height: '0.85em', background: COL.coral, verticalAlign: '-0.06em', marginLeft: 6 }} />}
    </div>
  );
};

/* ───────── 01 剧本：一页真的剧本（打孔、铜钉、旧纸），统一大小的打字机字，层次全靠镜头：贴脸跟字 → 拉开见整页 ───────── */
const PG = { w: 2400, h: 1350 };
const TYPE: React.CSSProperties = { font: `500 54px/1.3 ${FONT.mono}`, color: '#1C1A17', textShadow: '0 0 1px rgba(28,26,23,.55), 0.6px 0.4px 0 rgba(28,26,23,.25)' };
const SCRIPT_CAM: CamKey[] = [
  [0, 560, 230, 2.6],
  [0.32, 640, 330, 2.3],
  [0.95, 1320, 340, 2.0],
  [1.4, 1080, 520, 1.25],
  [1.95, 1200, 640, 0.86],
  [2.241, 1900, 660, 0.86],
];
export const SegScript: React.FC<{ t: number }> = ({ t }) => {
  const cam = camAt(t, SCRIPT_CAM);
  const whip = EZ.in(prog(t, 2.08, 0.16));
  const k = shakes(t, [0.035, 0.325], 10, 0.22);
  // 打字机：每敲一个字整页轻轻一震
  const tick = Math.exp(-((t * 22) % 1) * 5) * (t > 0.3 && t < 2 ? 1 : 0);
  return (
    <AbsoluteFill style={{ background: '#15130F' }}>
      <AbsoluteFill style={{ perspective: 1600, perspectiveOrigin: '50% 40%' }}>
        <AbsoluteFill style={{ transform: `translate(${k.x}px, ${k.y + tick * 1.5}px) rotateX(${lerp(20, 8, EZ.out(prog(t, 0, 2.2)))}deg) rotateZ(${lerp(-6, -2, EZ.out(prog(t, 0, 2.2)))}deg)`, transformStyle: 'preserve-3d', filter: whip > 0.01 ? `blur(${whip * 16}px)` : undefined }}>
          <div style={camCss(cam)}>
            <Img src={A('gen/paper_a.png')} style={{ position: 'absolute', left: 0, top: 0, width: PG.w, height: PG.h, boxShadow: '0 60px 160px rgba(0,0,0,.7)' }} />
            <div style={{ position: 'absolute', left: 2150, top: 80, ...TYPE }}>1.</div>
            <Typed t={t} at={0.02} text="FADE IN:" cps={30} style={{ left: 420, top: 190, ...TYPE }} />
            {t >= 0.3 && <div style={{ position: 'absolute', left: 300, top: 300, ...TYPE }}>1</div>}
            {t >= 0.3 && <div style={{ position: 'absolute', left: 2130, top: 300, ...TYPE }}>1</div>}
            <Typed t={t} at={0.3} text="INT. 上海 — 2021" cps={22} cursor={t < 0.95} style={{ left: 420, top: 300, ...TYPE, fontWeight: 700 }} />
            {/* 贯穿元素③：铅笔在标题下面画的一道线，就是这首歌此刻的声音 */}
            <Wave t={t} x0={420} x1={1500} y={392} amp={16} col="#4A4640" w={3} mode="pencil" reveal={EZ.inOut(prog(t, 0.6, 0.6))} pxs={700} seed={2} />
            <Typed t={t} at={0.98} text="一家同时做文本、语音、视频模型的公司。" cps={42} style={{ left: 420, top: 450, ...TYPE }} />
            <Typed t={t} at={1.42} text="MINIMAX (V.O.)" cps={40} style={{ left: 1060, top: 610, ...TYPE }} />
            <Typed t={t} at={1.58} text="Intelligence with Everyone." cps={60} cursor style={{ left: 800, top: 690, ...TYPE }} />
            <Typed t={t} at={1.8} text="（与所有人共创智能）" cps={50} style={{ left: 900, top: 770, ...TYPE, color: '#5A554C' }} />
            <Typed t={t} at={1.95} text="CUT TO:" cps={40} style={{ left: 1880, top: 900, ...TYPE }} />
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 75% 75% at 50% 45%, transparent 55%, rgba(0,0,0,.55) 100%)' }} />
    </AbsoluteFill>
  );
};

/* ───────── 02 分镜：导演在写分镜。每格先描框，铅笔一路排线把草图画出来，再手写编号和日期 ───────── */
const PW = 560, PH = 315, GAP = 110;
const px = (i: number) => i * (PW + GAP);
const DRAW = 0.42; // 每格画多久

const PencilBox: React.FC<{ x: number; y: number; w: number; h: number; k: number; col?: string; dash?: boolean; sw?: number; seed?: number }> = ({ x, y, w, h, k, col = '#3A3936', dash, sw = 3, seed = 1 }) => {
  const r = rng(seed * 33 + 1);
  const j = () => (r() - 0.5) * 6;
  const pts = [[x + j(), y + j()], [x + w + j(), y + j()], [x + w + j(), y + h + j()], [x + j(), y + h + j()], [x + j(), y + j()]];
  const per = 2 * (w + h) + 30;
  return (
    <path d={'M' + pts.map((p) => p.join(',')).join(' L')} fill="none" stroke={col} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
      strokeDasharray={dash ? `16 12` : `${per} ${per}`} strokeDashoffset={dash ? 0 : per * (1 - clamp01(k))} opacity={dash ? clamp01(k * 3) : 0.9} />
  );
};
/** 导演的手握铅笔（TK66 生成的俯拍镜头抠图，原图 1920×1080 里笔尖在 (874, 290)，右下各延 700 px 袖子），笔尖落在 (x, y) */
const HAND_S = 0.95;
const Pencil: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <Img src={A('gen/v4/hand.png')} style={{ position: 'absolute', left: x - 874 * HAND_S, top: y - 290 * HAND_S, width: 2620 * HAND_S, height: 1780 * HAND_S, pointerEvents: 'none', filter: 'drop-shadow(16px 22px 12px rgba(40,30,20,.32))' }} />
);

export const SegBoard: React.FC<{ t: number }> = ({ t }) => {
  const keys: CamKey[] = LINEAGE.map((g, i) => [g.at + 0.08, px(i) + PW / 2, PH / 2 + 110, 1.05] as CamKey);
  keys.unshift([T.S2 - 0.2, px(0) - 120, PH / 2 + 110, 1.25]);
  keys.push([4.66, px(4) + PW / 2, PH / 2, 1.15], [T.S3, px(4) + PW / 2, PH / 2, 4.6]);
  const cam = camAt(t, keys, EZ.inOut);
  const dive = EZ.in(prog(t, 4.66, T.S3 - 4.66));
  const k = shakes(t, [T.S2, 3.204], 6, 0.2);
  // 当前正在画的那一格，和铅笔的位置
  const cur = LINEAGE.map((g, i) => ({ g, i })).filter(({ g }) => t >= g.at - 0.12 && t < g.at - 0.12 + DRAW + 0.12).pop();
  let tip: { x: number; y: number } | null = null;
  if (cur && cur.i < 4) {
    const p = prog(t, cur.g.at, DRAW - 0.12);
    const x0 = px(cur.i);
    tip = p <= 0 ? { x: x0 + 10, y: 8 } : { x: x0 + 12 + (PW - 24) * p, y: PH * (0.5 + 0.3 * Math.sin(t * 34)) + 6 * Math.sin(t * 90) };
  } else if (cur) tip = { x: px(4) + PW * (0.3 + 0.4 * prog(t, cur.g.at, 0.3)), y: PH * 0.55 };
  return (
    <AbsoluteFill style={{ background: '#15130F' }}>
      <AbsoluteFill style={{ perspective: 1400, perspectiveOrigin: '50% 30%' }}>
        <AbsoluteFill style={{ transform: `translate(${k.x}px, ${k.y}px) rotateX(${lerp(24, 0, dive)}deg) rotateZ(${lerp(-5, 0, dive)}deg)`, transformStyle: 'preserve-3d' }}>
          <div style={camCss(cam)}>
            <Img src={A('gen/paper_a.png')} style={{ position: 'absolute', left: -700, top: -900, width: 4600, height: 2588, filter: 'brightness(1.04) saturate(.85)' }} />
            <div style={{ position: 'absolute', left: -20, top: -120, font: `600 30px ${FONT.cond}`, letterSpacing: '0.24em', color: '#3A3936', transform: 'rotate(-1.2deg)', whiteSpace: 'nowrap' }}>STORYBOARD · 分镜 · MINIMAX 2025 – 2026</div>
            <svg style={{ position: 'absolute', left: 0, top: 0, width: 3400, height: 900, overflow: 'visible' }}>
              {LINEAGE.map((g, i) => {
                const last = i === LINEAGE.length - 1;
                return <PencilBox key={i} x={px(i)} y={0} w={PW} h={PH} k={EZ.inOut(prog(t, g.at - 0.12, 0.14))} col={last ? COL.coral : '#3A3936'} dash={last} sw={last ? 6 : 3.5} seed={i + 1} />;
              })}
            </svg>
            {LINEAGE.map((g, i) => {
              if (t < g.at - 0.12) return null;
              const last = i === LINEAGE.length - 1;
              const p = prog(t, g.at, DRAW - 0.12);
              const cap = prog(t, g.at + DRAW - 0.14, 0.3);
              return (
                <React.Fragment key={i}>
                  {!last ? (
                    <div style={{ position: 'absolute', left: px(i) + 6, top: 6, width: PW - 12, height: PH - 12, backgroundImage: `url(${A(`gen/v4/board_${i + 1}.png`)})`, backgroundSize: 'cover', backgroundPosition: '50% 50%', mixBlendMode: 'multiply', WebkitMaskImage: `linear-gradient(90deg, #000 ${p * 100 - 4}%, rgba(0,0,0,.35) ${p * 100}%, transparent ${p * 100 + 3}%)` }} />
                  ) : (
                    <div style={{ position: 'absolute', left: px(i), top: 0, width: PW, height: PH, display: 'flex', alignItems: 'center', justifyContent: 'center', font: `400 230px/1 ${FONT.display}`, color: COL.coral, opacity: clamp01(prog(t, g.at, 0.2) * 1.5), transform: 'rotate(-6deg)' }}>?</div>
                  )}
                  {/* 手写批注：编号、型号、日期 */}
                  <div style={{ position: 'absolute', left: px(i) + 4, top: PH + 26, whiteSpace: 'nowrap', color: last ? COL.coral : '#2E2C29', transform: `rotate(${(i % 2 ? 1 : -1) * 1.5}deg) skewX(-8deg)`, transformOrigin: '0 0' }}>
                    <span style={{ display: 'inline-block', font: `700 26px ${FONT.cond}`, letterSpacing: '0.2em', opacity: cap > 0 ? 0.7 : 0 }}>SC.{String(i + 1).padStart(2, '0')}</span>
                    <div style={{ font: `600 ${g.name.length > 8 ? 74 : 92}px/1.05 ${FONT.cond}`, marginTop: 4, clipPath: `inset(0 ${100 - cap * 100}% 0 0)` }}>{g.name}</div>
                    <div style={{ font: `600 34px ${FONT.cond}`, letterSpacing: '0.12em', marginTop: 4, clipPath: `inset(0 ${100 - prog(t, g.at + DRAW, 0.25) * 100}% 0 0)` }}>{g.date} · {g.note}</div>
                  </div>
                </React.Fragment>
              );
            })}
            {/* 贯穿元素③：同一条线变成分镜下方的时间箭头 */}
            <Wave t={t} x0={0} x1={Math.max(0, ...LINEAGE.map((g, i) => (t >= g.at ? px(i) + PW : 0)))} y={PH + 300} amp={30} col="#3A3936" w={3.5} mode="pencil" pxs={800} seed={4} />
            {tip && <Pencil x={tip.x} y={tip.y} />}
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 75% 75% at 50% 45%, transparent 55%, rgba(0,0,0,.5) 100%)' }} />
    </AbsoluteFill>
  );
};

/* ───────── 03 打板：从纵深飞到脸前，合板（底鼓 6.049）→ 直接切 ACTION：她的视差镜头 ───────── */
const SW = 1180, SH = 540, STK = 84;
const Field: React.FC<{ x: number; y: number; w: number; h: number; label: string; children: React.ReactNode; size?: number }> = ({ x, y, w, h, label, children, size = 64 }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderLeft: x ? '2px solid rgba(243,241,236,.32)' : undefined, borderTop: y ? '2px solid rgba(243,241,236,.32)' : undefined, padding: '14px 22px', boxSizing: 'border-box', color: COL.pearl }}>
    <div style={{ font: `600 13px ${FONT.mono}`, letterSpacing: '0.3em', opacity: 0.55 }}>{label}</div>
    <div style={{ font: `600 ${size}px/1.05 ${FONT.cond}`, marginTop: 6, whiteSpace: 'nowrap' }}>{children}</div>
  </div>
);

export const SegSlate: React.FC<{ t: number }> = ({ t }) => {
  if (t >= T.CLAP) return <SegAction t={t} />;
  const fly = EZ.out(prog(t, T.S3, 0.42));
  const open = 32 * (1 - EZ.in(prog(t, T.CLAP - 0.09, 0.09)));
  const z = lerp(-3200, 0, fly) + 120 * EZ.inOut(prog(t, T.S3 + 0.42, T.CLAP - T.S3 - 0.42));
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 70% 60% at 50% 55%, #1E1C20 0%, #0B0B0D 70%)', perspective: 1200 }}>
      <AbsoluteFill style={{ transform: `translateZ(${z}px) rotateY(${lerp(-55, -6, fly)}deg) rotateX(${lerp(30, 4, fly)}deg) rotateZ(${lerp(-25, -2, fly)}deg)`, transformStyle: 'preserve-3d' }}>
        <div style={{ position: 'absolute', left: (1920 - SW) / 2, top: 180 }}>
          <Sticks w={SW} h={STK} open={open} />
        </div>
        <div style={{ position: 'absolute', left: (1920 - SW) / 2, top: 180 + STK * 2 + 6, width: SW, height: SH, background: '#121215', boxShadow: '0 40px 120px rgba(0,0,0,.7)', border: '2px solid rgba(243,241,236,.18)', boxSizing: 'border-box' }}>
          <Field x={0} y={0} w={420} h={150} label="PROD. · 出品">MINIMAX</Field>
          <Field x={420} y={0} w={300} h={150} label="ROLL · 型号">M4</Field>
          <Field x={720} y={0} w={456} h={150} label="DATE · 发布">2026.12.03</Field>
          <Field x={0} y={150} w={720} h={300} label="SCENE · 场" size={120}>综合榜</Field>
          <Field x={720} y={150} w={456} h={300} label="TAKE · 名次" size={210}><span style={{ fontFamily: FONT.display, fontWeight: 400 }}>14</span></Field>
          <div style={{ position: 'absolute', left: 22, bottom: 20, font: `500 15px ${FONT.mono}`, letterSpacing: '0.2em', color: COL.pearl, opacity: 0.7, whiteSpace: 'nowrap' }}>TAKE = 厂商榜名次 · 2026.11.26 · 发布之前</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ───────── 合板后：胶片倒带 + 3·2·1 片头倒数（6.049–6.55）→ 开拍：M4（6.55–7.953） ───────── */
const REEL_PLATES = ['gen/v4/a1.jpg', 'gen/v4/b1.jpg', 'gen/v4/a4.jpg', 'gen/v4/a5.jpg'];
const Reel: React.FC<{ x: number; y: number; r: number; rot: number; op?: number }> = ({ x, y, r, rot, op = 1 }) => (
  <svg style={{ position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, overflow: 'visible', opacity: op }}>
    <g transform={`rotate(${rot} ${r} ${r})`}>
      <circle cx={r} cy={r} r={r - 2} fill="#1A1A1D" stroke="#8C8A86" strokeWidth={3} />
      <circle cx={r} cy={r} r={r * 0.82} fill="#0E0E10" />
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return <circle key={i} cx={r + Math.cos(a) * r * 0.5} cy={r + Math.sin(a) * r * 0.5} r={r * 0.2} fill="#050506" stroke="#3A3936" strokeWidth={2} />;
      })}
      <circle cx={r} cy={r} r={r * 0.13} fill="#8C8A86" />
      <rect x={r - 4} y={r - r * 0.12} width={8} height={r * 0.24} fill="#050506" />
    </g>
  </svg>
);
const SegRewind: React.FC<{ t: number }> = ({ t }) => {
  const a = prog(t, T.CLAP, T.M4 - T.CLAP);
  // 倒带：胶片往下猛冲，越来越快，最后一拍刹住
  const v = 9000 * EZ.in(a) + 2500;
  const off = (t - T.CLAP) * v;
  const FH2 = 300, FWD = 980;
  const n = Math.floor(off / FH2);
  const hit = shake(t, T.CLAP, 26, 0.4);
  const num = 3 - Math.min(2, Math.floor(prog(t, T.CLAP + 0.05, 0.45) * 3));
  const sweep = ((t - T.CLAP - 0.05) / 0.15) % 1;
  const strip = (dy: number, op: number) => (
    <div style={{ position: 'absolute', left: (1920 - FWD) / 2 - 70, top: 0, width: FWD + 140, height: 1080, overflow: 'hidden', opacity: op, transform: `translateY(${dy}px)` }}>
      <div style={{ position: 'absolute', inset: 0, background: '#0C0C0E' }} />
      {Array.from({ length: 6 }, (_, j) => {
        const k = j - 1 - n;
        const y = (off % FH2) + (j - 1) * FH2;
        return (
          <React.Fragment key={j}>
            <div style={{ position: 'absolute', left: 70, top: y + 12, width: FWD, height: FH2 - 24, backgroundImage: `url(${A(REEL_PLATES[((k % 4) + 4) % 4])})`, backgroundSize: 'cover', backgroundPosition: `${50 + 20 * Math.sin(k)}% 35%`, filter: 'saturate(.8) brightness(.85)' }} />
            {Array.from({ length: 4 }, (_, q) => (
              <React.Fragment key={q}>
                <div style={{ position: 'absolute', left: 22, top: y + 20 + q * 72, width: 28, height: 38, borderRadius: 4, background: '#E9E5DC' }} />
                <div style={{ position: 'absolute', left: FWD + 90, top: y + 20 + q * 72, width: 28, height: 38, borderRadius: 4, background: '#E9E5DC' }} />
              </React.Fragment>
            ))}
          </React.Fragment>
        );
      })}
    </div>
  );
  const blur = Math.min(90, v / 120);
  return (
    <AbsoluteFill style={{ background: '#050506', transform: `translate(${hit.x}px, ${hit.y}px)` }}>
      {/* 运动模糊：同一条胶片叠三层错位 */}
      {strip(0, 0.55)}
      {strip(-blur, 0.3)}
      {strip(-blur * 2, 0.18)}
      <Reel x={150} y={190} r={240} rot={-(t - T.CLAP) * 2400 * (0.4 + a)} op={0.95} />
      <Reel x={1770} y={190} r={240} rot={-(t - T.CLAP) * 2600 * (0.4 + a)} op={0.95} />
      {/* 片头倒数（Academy leader）：十字线 + 扫针 + 3 · 2 · 1 */}
      {t >= T.CLAP + 0.05 && (
        <AbsoluteFill style={{ mixBlendMode: 'screen' }}>
          <AbsoluteFill style={{ background: `conic-gradient(from 0deg at 50% 50%, rgba(243,241,236,.35) 0deg, rgba(243,241,236,.35) ${sweep * 360}deg, rgba(243,241,236,.06) ${sweep * 360}deg)`, WebkitMaskImage: 'radial-gradient(circle at 50% 50%, #000 0px, #000 300px, transparent 302px)' }} />
          <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 }}>
            <circle cx={960} cy={540} r={300} fill="none" stroke={COL.pearl} strokeWidth={6} />
            <circle cx={960} cy={540} r={250} fill="none" stroke={COL.pearl} strokeWidth={3} />
            <line x1={960} x2={960} y1={120} y2={960} stroke={COL.pearl} strokeWidth={2} />
            <line x1={380} x2={1540} y1={540} y2={540} stroke={COL.pearl} strokeWidth={2} />
          </svg>
          <div style={{ position: 'absolute', left: 0, width: 1920, top: 330, textAlign: 'center', font: `400 380px/1.1 ${FONT.display}`, color: COL.pearl }}>{num}</div>
        </AbsoluteFill>
      )}
      <div style={{ position: 'absolute', left: 0, width: 1920, top: 980, textAlign: 'center', font: `700 22px ${FONT.mono}`, letterSpacing: '0.6em', color: COL.coral, whiteSpace: 'nowrap' }}>◀◀ REWIND · 倒带</div>
    </AbsoluteFill>
  );
};

/** 开拍：M4 实拍（TK66 生成的视频；没有时退回生成的定帧图） */
// TK66 / MiniMax H3 图生视频（首帧 gen/m4_hero.png，6.58 s，1920×1088，24 fps）：取 2.4 s 起那段连续推镜
export const M4_VIDEO: string | null = 'assets/09_开场_MiniMax/gen/tk66/h3_20261206_134157_fc762c0fe624.mp4';
const M4_VIDEO_FROM = 2.4;
const SegM4: React.FC<{ t: number }> = ({ t }) => {
  const a = prog(t, T.M4, T.S4 - T.M4);
  const punch = Math.exp(-Math.max(0, t - T.M4) / 0.14);
  const low = t >= 7.293 ? Math.exp(-(t - 7.293) / 0.16) : 0; // 低音进场那一下
  const hit = shake(t, 7.293, 18, 0.35);
  const s = lerp(1.18, 1.04, EZ.out(prog(t, T.M4, 0.5))) + lerp(0, 0.06, EZ.inOut(a)) + 0.04 * low;
  const tx = EZ.slam(prog(t, T.M4 + 0.08, 0.28));
  return (
    <AbsoluteFill style={{ background: '#000', transform: `translate(${hit.x}px, ${hit.y}px)` }}>
      <AbsoluteFill style={{ transform: `scale(${s})`, filter: `brightness(${1 + 0.55 * punch + 0.3 * low}) contrast(1.06)` }}>
        {M4_VIDEO ? (
          <Sequence from={Math.round(T.M4 * 30)} layout="none">
            <OffthreadVideo src={staticFile(M4_VIDEO)} muted startFrom={Math.round(M4_VIDEO_FROM * 30)} style={{ width: 1920, height: 1080, objectFit: 'cover' }} />
          </Sequence>
        ) : (
          <Img src={A('gen/m4_hero.png')} style={{ width: 1920, height: 1080, objectFit: 'cover' }} />
        )}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(0,0,0,.65) 0%, rgba(0,0,0,.25) 38%, transparent 55%), radial-gradient(ellipse 80% 80% at 60% 45%, transparent 55%, rgba(0,0,0,.55) 100%)' }} />
      <div style={{ position: 'absolute', left: 130, top: 200, whiteSpace: 'nowrap', transform: `scale(${lerp(1.6, 1, tx)})`, transformOrigin: '10% 50%', opacity: clamp01(tx * 2) }}>
        <div style={{ font: `600 18px ${FONT.mono}`, letterSpacing: '0.5em', color: COL.pearl, opacity: 0.8 }}>ROLL · 2026.12.03</div>
        <div style={{ font: `400 520px/0.9 ${FONT.display}`, color: 'transparent', WebkitTextStroke: `4px ${COL.pearl}`, letterSpacing: '-0.02em' }}>M<span style={{ color: COL.pearl }}>4</span></div>
      </div>
      <Viewfinder t={t} label="ACTION · ROLL M4 · TAKE 14" take="2026.12.03 发布" />
      <div style={{ position: 'absolute', left: 140, top: 800, color: COL.pearl, whiteSpace: 'nowrap', opacity: EZ.out(prog(t, T.M4 + 0.2, 0.25)), textShadow: '0 0 20px rgba(0,0,0,.8)' }}>
        <div style={{ font: `900 64px ${FONT.sans}`, letterSpacing: '0.24em' }}>开拍</div>
        <div style={{ font: `500 14px ${FONT.mono}`, letterSpacing: '0.36em', opacity: 0.75, marginTop: 6 }}>MINIMAX M4 · FIRST TAKE</div>
      </div>
      <Wave t={t} x0={140} x1={1780} y={950} amp={30} col={COL.coral} w={2} pxs={900} seed={6} />
    </AbsoluteFill>
  );
};

const SegAction: React.FC<{ t: number }> = ({ t }) => (t < T.M4 ? <SegRewind t={t} /> : <SegM4 t={t} />);


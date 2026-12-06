// 推高最后一段 + 落点：07 天龙座（星图）→ 08 现身（展翼 → 剪影定名、邪笑），15.27 交给 GptIntro 落到 R03
import React from 'react';
import { AbsoluteFill, Img, staticFile, useVideoConfig } from 'remotion';
import { FONT } from '../fonts';
import { CodeTexture, FULL, Line, Mono, SplitName, pushCam, shakes } from './common';
import { Footage } from './segB';
import { COL, E8, EZ, KICKS, T, clamp01, kickEnv, lerp, prog, rng } from './timeline';

/* ═════════════ 07 天龙座（11.472 – 13.2）：星图上连出天龙座；右枢（α Dra）约公元前 2800 年是北极星 ═════════════ */
// J2000 赤经（时）/ 赤纬（度）/ 星等
const DRA: Record<string, [number, number, number, string?]> = {
  lam: [11.523, 69.33, 3.8, 'λ GIAUSAR'],
  kap: [12.558, 69.79, 3.9],
  alp: [14.073, 64.38, 3.7, 'α THUBAN · 右枢'],
  iot: [15.416, 58.97, 3.3, 'ι EDASICH'],
  the: [16.031, 58.57, 4.0],
  eta: [16.4, 61.51, 2.7, 'η ATHEBYNE'],
  zet: [17.146, 65.71, 3.2, 'ζ ALDHIBAH'],
  del: [19.209, 67.66, 3.1, 'δ ALTAIS'],
  eps: [19.803, 70.27, 3.8],
  xi: [17.892, 56.87, 3.7],
  nu: [17.536, 55.18, 4.9],
  bet: [17.507, 52.3, 2.8, 'β RASTABAN · 天棓三'],
  gam: [17.943, 51.49, 2.2, 'γ ELTANIN · 天棓四'],
};
const DRA_LINES: [string, string][] = [
  ['lam', 'kap'], ['kap', 'alp'], ['alp', 'iot'], ['iot', 'the'], ['the', 'eta'], ['eta', 'zet'], ['zet', 'del'], ['del', 'eps'], ['del', 'xi'],
  ['xi', 'nu'], ['nu', 'bet'], ['bet', 'gam'], ['gam', 'xi'],
];
const RA0 = 15.6 * 15, DEC0 = 62, SC = 30;
const proj = (ra: number, dec: number): [number, number] => {
  const x = -((ra * 15 - RA0) * Math.cos((dec * Math.PI) / 180)) * SC;
  const y = -(dec - DEC0) * SC;
  return [880 + x, 560 + y];
};

const STARS = (() => {
  const r = rng(424242);
  return Array.from({ length: 520 }, () => ({ x: r() * 1920, y: r() * 1080, m: Math.pow(r(), 3), tw: r() * 10 }));
})();
export const Starfield: React.FC<{ t: number; op?: number; scale?: number; color?: string }> = ({ t, op = 1, scale = 1, color = COL.pearl }) => (
  <svg style={{ ...FULL, opacity: op, overflow: 'visible' }}>
    {STARS.map((s, i) => <circle key={i} cx={960 + (s.x - 960) * scale} cy={540 + (s.y - 540) * scale} r={0.6 + s.m * 2.2} fill={color} opacity={0.25 + 0.65 * s.m * (0.75 + 0.25 * Math.sin(t * 3 + s.tw))} />)}
  </svg>
);

const EYES = KICKS[15]; // 12.655：睁眼

export const SegDraco: React.FC<{ t: number }> = ({ t }) => {
  const k = kickEnv(t, 0.2);
  const lineK = (i: number) => EZ.out(prog(t, T.S7 + 0.05 + i * 0.085, 0.14));
  const cam = pushCam(t, T.S7, T.S8, [T.S7, KICKS[14], EYES], 1.0, 1.12, 0.035);
  const sk = shakes(t, [KICKS[14], EYES], 10, 0.25);
  const eyes = t >= EYES;
  const rot = (t - T.S7) * 2.5;
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      {/* 睁眼：她在星图后面 */}
      {eyes && (
        <Footage id="astra" t={t} t0={EYES} dur={T.S8 - EYES} c0={3.3} rate={1} style={{ filter: 'grayscale(0.5) contrast(1.25) brightness(0.8)', transform: `scale(${lerp(1.25, 1.32, prog(t, EYES, 0.55))})`, transformOrigin: '960px 300px' }} />
      )}
      <AbsoluteFill style={{ transform: `translate(${sk.x}px, ${sk.y}px) scale(${cam}) rotate(${rot}deg)`, transformOrigin: '880px 560px', mixBlendMode: eyes ? 'screen' : undefined, opacity: eyes ? 0.75 : 1 }}>
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 55% at 50% 50%, ${COL.green}12 0%, transparent 70%)` }} />
        <Starfield t={t} op={0.8} />
        {/* 赤经 / 赤纬网 */}
        <svg style={{ ...FULL, overflow: 'visible' }}>
          {Array.from({ length: 9 }, (_, i) => {
            const ra = 11 + i;
            const pts = Array.from({ length: 13 }, (_, j) => proj(ra, 46 + j * 3)).map((p, j) => `${j ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
            return <path key={ra} d={pts} fill="none" stroke={COL.pearl} strokeWidth={0.7} opacity={0.18} />;
          })}
          {[50, 55, 60, 65, 70, 75].map((dec) => {
            const pts = Array.from({ length: 41 }, (_, j) => proj(10.5 + j * 0.25, dec)).map((p, j) => `${j ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
            return <path key={dec} d={pts} fill="none" stroke={COL.pearl} strokeWidth={0.7} opacity={0.16} />;
          })}
          {/* 连线：每 0.085 s 一根，像龙一节节醒过来 */}
          {DRA_LINES.map(([a, b], i) => {
            const kk = lineK(i);
            if (kk <= 0) return null;
            const [x1, y1] = proj(DRA[a][0], DRA[a][1]);
            const [x2, y2] = proj(DRA[b][0], DRA[b][1]);
            return <line key={i} x1={x1} y1={y1} x2={lerp(x1, x2, kk)} y2={lerp(y1, y2, kk)} stroke={COL.pearl} strokeWidth={1.6} opacity={0.85 + 0.15 * k} />;
          })}
          {Object.entries(DRA).map(([id, [ra, dec, mag, name]]) => {
            const [x, y] = proj(ra, dec);
            const thuban = id === 'alp';
            const r = 2 + (5 - mag) * 2.2;
            return (
              <g key={id}>
                <circle cx={x} cy={y} r={r * (1 + 0.25 * k)} fill={thuban ? COL.ember : '#FFFFFF'} style={{ filter: `drop-shadow(0 0 ${thuban ? 14 : 6}px ${thuban ? COL.ember : '#FFFFFF'})` }} />
                {name && <text x={x + 14} y={y - 10} fill={thuban ? COL.ember : COL.pearl} opacity={0.75} style={{ font: `600 ${thuban ? 14 : 11}px ${FONT.mono}`, letterSpacing: '0.2em' }}>{name}</text>}
              </g>
            );
          })}
        </svg>
      </AbsoluteFill>
      {/* 右枢：曾经的北极星（真实） */}
      <div style={{ position: 'absolute', left: 96, top: 640, color: COL.pearl, opacity: EZ.out(prog(t, T.S7 + 0.25, 0.3)) * (eyes ? 0.85 : 1), textShadow: '0 0 16px rgba(0,0,0,.9)' }}>
        <div style={{ font: `400 72px/1 ${FONT.display}`, letterSpacing: '0.02em' }}>DRACO</div>
        <div style={{ font: `700 20px ${FONT.sans}`, letterSpacing: '0.4em', marginTop: 8 }}>天龙座</div>
        <div style={{ font: `500 12px ${FONT.mono}`, letterSpacing: '0.24em', opacity: 0.7, marginTop: 12 }}>α THUBAN · POLE STAR c. 2800 BC · 约公元前 2800 年的北极星</div>
      </div>
      <div style={{ position: 'absolute', left: 96, top: 150, opacity: EZ.out(prog(t, T.S7, 0.25)), textShadow: '0 0 20px rgba(0,0,0,.8)' }}>
        <SplitName series="GPT" ver="6.2 ASTRA" size={110} stroke={1.6} />
        <div style={{ font: `600 13px ${FONT.mono}`, letterSpacing: '0.28em', color: COL.pearl, opacity: 0.75, marginTop: 12 }}>综合榜 #2 / 32 · 星 · FRONTIER</div>
      </div>
      <CodeTexture t={t} op={0.08} size={10} speed={60} seed={31} />
      <Line t={t} at={T.S7 + 0.35} until={13.05} zh="我当过北极星。" en="I was the pole star once." y={880} x={96} align="left" />
    </AbsoluteFill>
  );
};

/* ═════════════ 08 现身（13.2 – 15.27）：低频抽空。先是展翼（实拍，压暗），再是剪影定名：巨字 GPT 压在胸前，脸从暗里浮出来，冷笑 ═════════════ */
export const MODELS: { v: string; name: string; place: number }[] = [
  { v: '6.1', name: 'TERRA', place: 9 },
  { v: '6.2', name: 'SOL', place: 6 },
  { v: '6.2', name: 'ASTRA', place: 2 },
];
export const LOCK = T.DROP - 4 * E8; // 14.318 剪影定名
export const PUSH = T.DROP - 1.6 * E8; // 推向她的脸
// 定名镜头里她的脸（p7 反派底图 / 片段，1920×1080 铺满后）
export const SIL_FACE = { x: 960, y: 590 };
// 反派片段（g7_villain）在 08 段连续播放：13.2 → 15.27 对应片段 1.0 → 3.56 s（2.3 s 起低头、冷笑成形）
const V0 = 1.0, V1 = V0 + (LOCK - T.S8) * 1.1, VR = 1.4;
// 面板里她的脸（R03 静帧量出来），GptIntro 用
export const PANEL_FACE = { x: 965, y: 235 };

// 誓言：定名后一个八分音符，猩红大字从她身后烧出来（她用抠像压在字前面）
const OATH = LOCK + E8; // 14.556
// 每行从她头两侧分开：左半右对齐到头左边，右半从头右边起
const OATH_LINES: [string, string][] = [['属于', '我的'], ['我终会', '拿回来']];
// 遮挡只取她中间那一竖条（头、发、身），翼不挡字；前后两层同一套调色，看不出接缝
const BODY_MASK = 'linear-gradient(90deg, transparent 660px, #000 780px, #000 1140px, transparent 1260px)';
const CRIMSON = '#C8141E';
// 反派片段抠像（isnet-anime，06_美术资产/09_开场_GPT/h3/g7_villain/cut/fNNN.png，NNN = 片段时间 × 30，27–112）
const cutAt = (ct: number) => staticFile(`assets/09_开场_GPT/h3/g7_villain/cut/f${String(Math.min(112, Math.max(27, Math.round(ct * 30)))).padStart(3, '0')}.png`);

export const SegReveal: React.FC<{ t: number }> = ({ t }) => {
  const { fps } = useVideoConfig();
  const lock = t >= LOCK;
  const rows = MODELS.map((_, i) => EZ.out(prog(t, LOCK + 0.08 + i * E8, 0.25)));
  const nameK = EZ.slam(prog(t, LOCK, 0.18));
  const oathK = EZ.out(prog(t, OATH, 0.1)); // 名字和型号让位
  // 机位：誓言出来后先慢推（1 → 1.15），PUSH 起猛推到 2.2，脸落到 (960, 510)：和 GptIntro 里面板的起始机位一致
  const pre = EZ.inOut(prog(t, OATH, PUSH - OATH));
  const push = EZ.in(prog(t, PUSH, T.DROP - PUSH));
  const camS = lerp(1, 1.15, pre) + 1.05 * push;
  const f = (camS - 1) / 1.2;
  const camX = (960 - SIL_FACE.x) * f, camY = (510 - SIL_FACE.y) * f;
  const swell = EZ.in(prog(t, T.DROP - 0.2, 0.2));
  const sk = shakes(t, [LOCK, OATH], 20, 0.35);
  const faceUp = EZ.out(prog(t, LOCK + 2 * E8, 0.3)); // 脸从暗里浮出来
  const ct = V1 + (t - LOCK) * VR;
  const camStyle: React.CSSProperties = { transform: `translate(${sk.x + camX}px, ${sk.y + camY}px) scale(${camS})`, transformOrigin: `${SIL_FACE.x}px ${SIL_FACE.y}px` };
  const red = EZ.out(prog(t, OATH, 0.25));
  // 整个人一套光：从暗里整体亮起来（不再单独给脸打光），誓言出来后偏红
  const grade = `brightness(${lerp(0.34, 0.58, faceUp)}) contrast(1.3) saturate(${lerp(0.55, 0.4, red)}) sepia(${0.35 * red}) hue-rotate(${-25 * red}deg)`;
  const frame = Math.round(t * fps);
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      {!lock && (
        <AbsoluteFill>
          {/* 反派片段前段（1.0 – 2.23 s）：金光从下面亮起，她还没抬眼；压暗成剪影感 */}
          <Footage id="villain" t={t} t0={T.S8} dur={LOCK - T.S8} c0={V0} rate={1.1} style={{ filter: `contrast(1.3) saturate(0.7) brightness(${lerp(0.28, 0.5, prog(t, T.S8, LOCK - T.S8))})` }} />
          <AbsoluteFill style={{ background: 'radial-gradient(ellipse 50% 60% at 50% 35%, transparent 30%, rgba(7,8,11,.85) 100%)' }} />
          <Mono x={96} y={1010} op={0.6}>{'THE DRAGON WAKES · 它醒了'}</Mono>
        </AbsoluteFill>
      )}
      {lock && (
        <>
          {/* 后景：星空 + 片段 + 背光；誓言出来后背光换成猩红 */}
          <AbsoluteFill style={camStyle}>
            <Starfield t={t} op={0.55 * (1 - red)} scale={1.1} />
            <Footage id="villain" t={t} t0={LOCK} dur={T.DROP - LOCK} c0={V1} rate={VR} style={{ filter: grade }} />
            <AbsoluteFill style={{ background: `radial-gradient(ellipse 46% 60% at 960px 380px, rgba(236,238,243,${0.16 * (1 - red)}) 0%, rgba(183,163,255,${0.1 * (1 - red)}) 45%, transparent 75%)`, mixBlendMode: 'screen' }} />
          </AbsoluteFill>
          {red > 0 && <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 70% at 960px 420px, rgba(150,8,16,${0.5 * red}) 0%, rgba(70,4,8,${0.35 * red}) 50%, transparent 85%)` }} />}
          {/* 誓言：猩红宋体巨字，纵向拉长、边缘被侵蚀（每 2 帧换一次噪声，像在烧），在她身后 */}
          <svg style={{ position: 'absolute', width: 0, height: 0 }}>
            <filter id="oathRough" x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency="0.035 0.06" numOctaves={3} seed={Math.floor(frame / 2) % 7} result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale={t - OATH < 0.15 ? 26 : 13} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </svg>
          {t >= OATH && (
            <AbsoluteFill style={{ transform: `scale(${1 + 0.05 * pre + 0.12 * push})`, transformOrigin: '960px 470px' }}>
              {OATH_LINES.map((halves, li) =>
                halves.map((half, hi) => (
                  <div key={li * 2 + hi} style={{ position: 'absolute', top: li === 0 ? 80 : 480, ...(hi === 0 ? { right: 1920 - 700, textAlign: 'right' } : { left: 1220 }), whiteSpace: 'nowrap', font: `900 ${li === 0 ? 260 : 205}px/1 ${FONT.serif}`, letterSpacing: '-0.03em', color: CRIMSON, transform: 'scaleY(1.32)', transformOrigin: '50% 0%', filter: 'url(#oathRough) drop-shadow(0 0 22px rgba(255,20,30,.5))' }}>
                    {[...half].map((ch, ci) => {
                      const n = hi === 0 ? ci : halves[0].length + ci;
                      const at = OATH + li * 0.12 + n * 0.025;
                      const k = EZ.slam(prog(t, at, 0.12));
                      if (k <= 0) return null;
                      const r = rng(frame * 13 + li * 31 + n * 7);
                      const jit = (t - at < 0.2 ? 6 : 1.5) * (r() - 0.5) * 2;
                      const skew = (rng(li * 17 + n * 5)() - 0.5) * 10;
                      return (
                        <span key={ci} style={{ display: 'inline-block', opacity: clamp01(k * 2), transform: `translate(${jit}px, ${jit * 0.6}px) skewX(${skew}deg) scale(${lerp(1.6, 1, k)})`, textShadow: `${5 + jit}px 2px 0 rgba(80,0,6,.75)` }}>{ch}</span>
                      );
                    })}
                  </div>
                )),
              )}
            </AbsoluteFill>
          )}
          {/* 前景：抠像的她压在字前面，和后景同一套调色；红字在她身后，所以只给一圈红色逆光 */}
          <AbsoluteFill style={camStyle}>
            <AbsoluteFill style={{ WebkitMaskImage: BODY_MASK, maskImage: BODY_MASK }}>
              <Img src={cutAt(ct)} style={{ ...FULL, filter: `${grade} drop-shadow(0 0 ${18 * red}px rgba(230,20,30,${0.7 * red}))` }} />
            </AbsoluteFill>
            <AbsoluteFill style={{ background: 'linear-gradient(180deg, transparent 62%, rgba(7,8,11,.7) 100%)' }} />
            {/* 定名：巨字 GPT 压在嘴下面，誓言出来就让位 */}
            <div style={{ position: 'absolute', left: 0, width: 1920, top: 700, textAlign: 'center', font: `400 200px/1 ${FONT.display}`, letterSpacing: '0.08em', color: COL.pearl, transform: `scale(${lerp(1.35, 1, nameK)})`, opacity: clamp01(nameK * 2) * (1 - oathK), transformOrigin: '960px 800px', textShadow: '0 0 40px rgba(0,0,0,.8)' }}>
              GPT
            </div>
          </AbsoluteFill>
          <AbsoluteFill style={{ opacity: 1 - oathK }}>
            <svg style={{ ...FULL }}>
              {[0, 1, 2].map((i) => {
                const k = EZ.out(prog(t, LOCK + 0.05 + i * 0.04, 0.35));
                return <line key={i} x1={lerp(960, 300 + i * 30, k)} x2={lerp(960, 1620 - i * 30, k)} y1={902 + i * 7} y2={902 + i * 7} stroke={COL.ember} strokeWidth={i === 0 ? 2 : 1} opacity={i === 0 ? 1 : 0.55} />;
              })}
            </svg>
            <div style={{ position: 'absolute', left: 300, top: 930, color: COL.pearl }}>
              {MODELS.map((m, i) => (
                <div key={m.name} style={{ position: 'absolute', left: i * 470, top: 0, opacity: rows[i], transform: `translateY(${(1 - rows[i]) * 24}px)`, display: 'flex', alignItems: 'baseline', gap: 12, whiteSpace: 'nowrap' }}>
                  <SplitName series="GPT" ver={`${m.v} ${m.name}`} size={36} stroke={1.1} col={i === 2 ? '#FFFFFF' : COL.pearl} gap={0.25} />
                  <span style={{ font: `500 12px ${FONT.mono}`, letterSpacing: '0.24em', opacity: 0.65 }}>{`#${m.place} / 32`}</span>
                </div>
              ))}
            </div>
          </AbsoluteFill>
          {t >= OATH && <Mono x={96} y={1010} op={0.8 * red * (1 - push)} col="#FF4A3D">{'WHAT IS MINE, I WILL TAKE BACK.'}</Mono>}
        </>
      )}
      {/* 进 drop：白金涌上来，和面板的过曝接上 */}
      {swell > 0 && <AbsoluteFill style={{ background: `radial-gradient(circle at 960px 510px, #FFFFFF 0%, #FFF4E8 50%, #F3EEFF 100%)`, opacity: swell }} />}
    </AbsoluteFill>
  );
};


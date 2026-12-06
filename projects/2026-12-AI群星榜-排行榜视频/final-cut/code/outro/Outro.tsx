// 结尾数据总结「星辰直轨」：3 页、一页一个榜，只讲真实数据（src/data/outro.json ← tools/build_outro_data.py ← ranking_data.json）。
// 版式：左名次 + 名称（+ 厂商）→ 中间水平星轨条（长度 = 分数 / 当页最高分）→ 右侧等宽分数。不弯、不斜、无 3D。
// 动效：细线划出 + 标题升起 → 各行自上而下短错峰滑入、星轨拉长、数字滚动定格 → 静读（只有星点呼吸、星尘慢漂）→ 切页踩小节重拍。
import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import O from '../data/outro.json';
import { FONT } from '../fonts';
import { clamp01, prog, rng } from '../panel/anim';
import { FADE, PAGES, PAGE_END } from './timeline';

export { outroFrames } from './timeline';

const C = { void: '#020308', ink: '#F4F2EC', gold: '#F6C768', silver: '#D5DEE9', bronze: '#D9905F' };
const MEDAL = [C.gold, C.silver, C.bronze];
const GREY = 'rgba(244,242,236,.58)';
const DIM = 'rgba(244,242,236,.36)';
const L: React.CSSProperties = { position: 'absolute' };
/** 动效起点「专业信赖」：bezier(0,0,0.2,1) */
const PRO = Easing.bezier(0, 0, 0.2, 1);
const OUT = Easing.bezier(0.16, 1, 0.3, 1);

type Row = { rank: number; name: string; vendor?: string; score: number };
type Page = { no: string; zh: string; en: string; col: [string, string, string]; note: string; rows: Row[] };
const PAGE_DEF: Page[] = [
  { no: '01', zh: '厂商综合榜', en: 'VENDOR COMPOSITE · TOP 15', col: ['名次', '厂商', '综合分'], note: '综合分 = 旗舰智能指数 + 0.15 ×（第 2、3 款型号智能指数之和）', rows: O.vendors },
  { no: '02', zh: '单模型智能榜', en: 'MODEL INTELLIGENCE · TOP 15', col: ['名次', '模型 · 厂商', '智能指数'], note: '单个型号横向比较 · Artificial Analysis 智能指数', rows: O.models },
  { no: '03', zh: '开源权重榜', en: 'OPEN WEIGHTS · TOP 10', col: ['名次', '模型 · 厂商', '智能指数'], note: '仅统计开放权重模型 · Artificial Analysis 智能指数', rows: O.open },
];

// 版式常量（1920×1080）
const X0 = 150, X1 = 1770; // 内容左右边
const TOP = 252, BOTTOM = 1000; // 榜单行区
const SCORE_W = 170; // 右侧分数列宽

/** 星尘：固定种子，极慢漂移（保证静读段画面不完全静止） */
const r0 = rng(20261207);
const DUST = Array.from({ length: 70 }, () => ({ x: r0() * 1920, y: r0() * 1080, s: 1 + r0() * 2.4, v: 3 + r0() * 9, a: 0.12 + r0() * 0.4, p: r0() * 6.28 }));

const Sky: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Img src={staticFile('design/v7预览/img/deepspace.png')} style={{ ...L, width: 1920, height: 1080, objectFit: 'cover', opacity: 0.32, transform: `scale(${(1.04 - 0.02 * (t / 21.6)).toFixed(4)})` }} />
    <div style={{ ...L, inset: 0, background: 'radial-gradient(ellipse 1300px 760px at 50% 48%, rgba(2,3,8,.55), rgba(2,3,8,.88))' }} />
    {DUST.map((d, i) => {
      const y = (((d.y - t * d.v) % 1080) + 1080) % 1080;
      const tw = 0.75 + 0.25 * Math.sin(t * 1.3 + d.p);
      return <div key={i} style={{ ...L, left: d.x + Math.sin(t * 0.4 + i) * 5, top: y, width: d.s, height: d.s, borderRadius: '50%', background: 'rgba(225,232,255,.95)', opacity: d.a * tw }} />;
    })}
  </>
);

/** 四角折角（发丝线） */
const Corners: React.FC<{ k: number }> = ({ k }) => {
  const s = 28 * k, m = 44, st = '1px solid rgba(244,242,236,.42)';
  const base: React.CSSProperties = { ...L, width: s, height: s };
  return (
    <>
      <div style={{ ...base, left: m, top: m, borderLeft: st, borderTop: st }} />
      <div style={{ ...base, right: m, top: m, borderRight: st, borderTop: st }} />
      <div style={{ ...base, left: m, bottom: m, borderLeft: st, borderBottom: st }} />
      <div style={{ ...base, right: m, bottom: m, borderRight: st, borderBottom: st }} />
    </>
  );
};

const RankPage: React.FC<{ p: Page; u: number; t: number }> = ({ p, u, t }) => {
  const n = p.rows.length;
  const pitch = (BOTTOM - TOP) / 15 * (n === 15 ? 1 : 1.42); // 15 行 ≈ 49.9 px；10 行 ≈ 70.8 px
  const big = n < 15;
  const hasVendor = p.rows[0].vendor !== undefined;
  const NAME_X = 268, VENDOR_X = big ? 760 : 720;
  const BAR_X0 = hasVendor ? 1010 : 640, BAR_X1 = X1 - SCORE_W - 40;
  const max = Math.max(...p.rows.map((r) => r.score));
  const line = Easing.bezier(0.3, 0.7, 0.2, 1)(prog(u, 0, 0.6));
  const head = PRO(prog(u, 0.06, 0.6));
  const lab = PRO(prog(u, 0.3, 0.45));
  const stag = big ? 0.06 : 0.045;
  return (
    <>
      {/* 页眉 */}
      <div style={{ ...L, left: X0, top: 74, opacity: head, transform: `translateY(${((1 - head) * 14).toFixed(1)}px)` }}>
        <div style={{ font: `500 20px ${FONT.mono}`, letterSpacing: '0.18em', color: GREY }}>{p.no} / 03 · 2026 AI 大模型年度综合榜</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 28, marginTop: 10 }}>
          <div style={{ font: `700 66px/1 ${FONT.sans}`, letterSpacing: '0.06em', color: C.ink }}>{p.zh}</div>
          <div style={{ font: `600 30px/1 ${FONT.cond}`, letterSpacing: '0.16em', color: 'rgba(244,242,236,.7)' }}>{p.en}</div>
        </div>
      </div>
      <div style={{ ...L, right: 1920 - X1, top: 84, textAlign: 'right', opacity: head }}>
        <div style={{ font: `500 18px ${FONT.mono}`, letterSpacing: '0.2em', color: DIM }}>SNAPSHOT</div>
        <div style={{ font: `500 30px/1.3 ${FONT.mono}`, color: C.ink, letterSpacing: '0.04em' }}>{O.snapshot}</div>
        <div style={{ font: `400 19px/1.4 ${FONT.sans}`, color: GREY, marginTop: 6 }}>{p.note}</div>
      </div>
      {/* 页眉下的发丝线：从左划到右，末端一颗星点 */}
      <div style={{ ...L, left: X0, top: 204, width: (X1 - X0) * line, height: 1, background: 'linear-gradient(90deg, rgba(244,242,236,.55), rgba(244,242,236,.22))' }} />
      {/* 列名 */}
      <div style={{ ...L, left: 0, top: 218, width: 1920, opacity: lab, font: `500 18px ${FONT.sans}`, letterSpacing: '0.14em', color: DIM }}>
        <div style={{ ...L, left: X0, width: 80, textAlign: 'right' }}>{p.col[0]}</div>
        <div style={{ ...L, left: NAME_X }}>{p.col[1]}</div>
        <div style={{ ...L, right: 1920 - X1, textAlign: 'right' }}>{p.col[2]}</div>
      </div>
      {/* 榜单行 */}
      {p.rows.map((r, i) => {
        const y = TOP + i * pitch, cy = y + pitch / 2;
        const kIn = PRO(prog(u, 0.26 + i * stag, 0.5));
        const kBar = OUT(prog(u, 0.36 + i * stag, 0.85));
        const col = r.rank <= 3 ? MEDAL[r.rank - 1] : C.ink;
        const w = (BAR_X1 - BAR_X0) * (r.score / max) * kBar;
        const breath = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 0.9); // 星点轻微呼吸
        const shown = kBar >= 1 ? r.score.toFixed(2) : (r.score * kBar).toFixed(2);
        const fsName = big ? 42 : 34, fsRank = big ? 50 : 38;
        return (
          <div key={r.rank} style={{ ...L, left: 0, top: y, width: 1920, height: pitch, opacity: kIn, transform: `translateX(${((1 - kIn) * -26).toFixed(1)}px)` }}>
            {/* 行间发丝线 */}
            {i > 0 && <div style={{ ...L, left: X0, right: 1920 - X1, top: 0, height: 1, background: 'rgba(244,242,236,.07)' }} />}
            <div style={{ ...L, left: X0, width: 80, top: pitch / 2 - fsRank * 0.62, textAlign: 'right', font: `400 ${fsRank}px/1.24 ${FONT.display}`, color: r.rank <= 3 ? col : 'rgba(244,242,236,.82)', fontVariantNumeric: 'tabular-nums' }}>{r.rank}</div>
            <div style={{ ...L, left: NAME_X, top: pitch / 2 - fsName * 0.6, font: `600 ${fsName}px/1.2 ${FONT.cond}`, letterSpacing: '0.02em', color: C.ink, whiteSpace: 'nowrap' }}>{r.name}</div>
            {hasVendor && <div style={{ ...L, left: VENDOR_X, top: pitch / 2 - (big ? 15 : 13), font: `500 ${big ? 25 : 22}px/1.2 ${FONT.cond}`, letterSpacing: '0.06em', color: GREY, whiteSpace: 'nowrap' }}>{r.vendor}</div>}
            {/* 星轨：底轨 + 发光细轨 + 末端星点 */}
            <div style={{ ...L, left: BAR_X0, top: pitch / 2, width: BAR_X1 - BAR_X0, height: 1, background: 'rgba(244,242,236,.08)' }} />
            <div style={{ ...L, left: BAR_X0, top: pitch / 2 - 1, width: w, height: big ? 3 : 2.4, borderRadius: 2,
              background: `linear-gradient(90deg, ${col}22, ${col}aa 55%, ${col})`, boxShadow: `0 0 8px ${col}66` }} />
            {kBar > 0.02 && (
              <>
                <div style={{ ...L, left: BAR_X0 + w - 9, top: pitch / 2 - 9, width: 18, height: 18, borderRadius: '50%', background: `radial-gradient(circle, ${col}cc 0%, ${col}33 45%, ${col}00 70%)`, transform: `scale(${(0.9 + 0.35 * breath).toFixed(3)})` }} />
                <div style={{ ...L, left: BAR_X0 + w - 3, top: pitch / 2 - 3, width: 6, height: 6, borderRadius: '50%', background: '#fff', boxShadow: `0 0 6px ${col}` }} />
              </>
            )}
            <div style={{ ...L, right: 1920 - X1, top: pitch / 2 - (big ? 22 : 18), width: SCORE_W, textAlign: 'right', font: `500 ${big ? 36 : 30}px/1.2 ${FONT.mono}`, color: r.rank <= 3 ? col : C.ink, fontVariantNumeric: 'tabular-nums' }}>{shown}</div>
          </div>
        );
      })}
    </>
  );
};

export const Outro: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const pi = t >= PAGES[2] ? 2 : t >= PAGES[1] ? 1 : 0;
  const u = t - PAGES[pi];
  // 切页：旧页在重拍前 0.18 s 内淡掉，新页在重拍上开始入场
  const pageOut = 1 - clamp01((t - (PAGE_END[pi] - 0.18)) / 0.18);
  const fin = clamp01(t / 0.3); // 从 R01 接过来：底色先亮
  const fadeAll = 1 - Easing.inOut(Easing.cubic)(prog(t, FADE.from, FADE.to - FADE.from));
  return (
    <AbsoluteFill style={{ background: C.void }}>
      <AbsoluteFill style={{ opacity: fin * fadeAll }}>
        <Sky t={t} />
        <Corners k={PRO(prog(t, 0, 0.6))} />
        <div style={{ ...L, inset: 0, opacity: pageOut }}>
          <RankPage key={pi} p={PAGE_DEF[pi]} u={u} t={t} />
        </div>
        {/* 页脚：数据来源 */}
        <div style={{ ...L, left: X0, right: 1920 - X1, top: 1022, display: 'flex', justifyContent: 'space-between', font: `400 16px ${FONT.sans}`, letterSpacing: '0.08em', color: DIM, opacity: PRO(prog(t, 0.3, 0.6)) }}>
          <span>数据来源 Artificial Analysis 智能指数 v5.0.2　快照 {O.snapshot}</span>
          <span>AI 群星榜 · 2026 AI 大模型年度综合榜</span>
        </div>
      </AbsoluteFill>
      {withAudio && <Audio src={staticFile('assets/08_音乐/Outro_续播.wav')} />}
    </AbsoluteFill>
  );
};

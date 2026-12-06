// 现实里的节点：前代型号发布的「剪报 / 期刊封面」，风格化（暖纸、网点、印刷颗粒、橙色批注）。
// 报头是虚构的（THE ARCHIVE · 纪事），不模仿任何真实报刊；正文只写公开事实，不编引语。
import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
import { FONT_INTRO } from './fonts';
import { A } from './common';
import { COL, EZ, clamp01, lerp } from './timeline';

export type ClipKind = 'paper' | 'journal';
export type ClipData = {
  id: string; kind: ClipKind; date: string; weekday: string;
  head: string; mark: string; sub: string; body: string; photo: string; issue?: string; rot: number;
};

export const CLIPS: Record<string, ClipData> = {
  haiku3: {
    id: 'haiku3', kind: 'paper', date: 'MARCH 13, 2024', weekday: 'WEDNESDAY', rot: -3,
    head: 'CLAUDE 3 HAIKU', mark: 'HAIKU', sub: 'The fastest, most compact model of the Claude 3 family becomes available.',
    body: 'Anthropic released Claude 3 Haiku, the smallest and fastest member of the Claude 3 family, nine days after the family was announced alongside Sonnet and Opus. ',
    photo: 'plates/haiku.png',
  },
  haiku45: {
    id: 'haiku45', kind: 'journal', date: 'OCTOBER 15, 2025', weekday: 'WEDNESDAY', rot: 2.5, issue: 'VOL. IV · NO. 10 · AUTUMN 2025',
    head: 'Haiku 4.5', mark: 'Haiku', sub: 'The small, fast model, one generation on.',
    body: 'Claude Haiku 4.5 is released on October 15, 2025: the smallest model of the Claude 4.5 generation. ',
    photo: 'plates/emblem.png',
  },
  sonnet35: {
    id: 'sonnet35', kind: 'paper', date: 'JUNE 20, 2024', weekday: 'THURSDAY', rot: 2,
    head: 'CLAUDE 3.5 SONNET', mark: 'SONNET', sub: 'A new Sonnet arrives, and with it Artifacts in Claude.ai.',
    body: 'Anthropic released Claude 3.5 Sonnet on June 20, 2024, the first model of the Claude 3.5 family, together with Artifacts, a new way to work with Claude in Claude.ai. ',
    photo: 'plates/sonnet.png',
  },
  sonnet37: {
    id: 'sonnet37', kind: 'journal', date: 'FEBRUARY 24, 2025', weekday: 'MONDAY', rot: -2.5, issue: 'VOL. IV · NO. 2 · WINTER 2025',
    head: 'Sonnet 3.7', mark: 'Sonnet', sub: 'The first hybrid reasoning model. Claude Code, as a research preview.',
    body: 'Claude 3.7 Sonnet is released on February 24, 2025, Anthropic’s first hybrid reasoning model, alongside a research preview of Claude Code. ',
    photo: 'plates/book2.png',
  },
  opus4: {
    id: 'opus4', kind: 'paper', date: 'MAY 22, 2025', weekday: 'THURSDAY', rot: -2,
    head: 'CLAUDE OPUS 4', mark: 'OPUS 4', sub: 'Claude Opus 4 and Claude Sonnet 4: the fourth generation is released.',
    body: 'Anthropic released Claude Opus 4 and Claude Sonnet 4 on May 22, 2025, the first models of the Claude 4 generation. ',
    photo: 'plates/riemann.png',
  },
};

const Halftone: React.FC<{ src: string; w: number; h: number; cell?: number }> = ({ src, w, h, cell = 7 }) => (
  <div style={{ position: 'relative', width: w, height: h, overflow: 'hidden', background: '#d9cdb6' }}>
    <Img src={A(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(1) contrast(2.1) brightness(0.95)', mixBlendMode: 'multiply' }} />
    {/* 网点：一层点阵用 multiply 压在照片上 */}
    <div style={{ position: 'absolute', inset: 0, backgroundImage: `radial-gradient(circle, rgba(0,0,0,0) 46%, rgba(232,220,198,.42) 58%)`, backgroundSize: `${cell}px ${cell}px`, mixBlendMode: 'screen' }} />
    <div style={{ position: 'absolute', inset: 0, background: 'rgba(120,70,40,.12)', mixBlendMode: 'multiply' }} />
  </div>
);

const Columns: React.FC<{ text: string; cols: number; w: number; h: number; size: number }> = ({ text, cols, w, h, size }) => (
  <div style={{ display: 'flex', gap: 22, width: w, height: h, overflow: 'hidden' }}>
    {Array.from({ length: cols }, (_, i) => (
      <div key={i} style={{ flex: 1, font: `400 ${size}px/1.42 ${FONT_INTRO.serif}`, color: '#2a211b', textAlign: 'justify', borderLeft: i ? '1px solid rgba(42,33,27,.35)' : undefined, paddingLeft: i ? 14 : 0, overflow: 'hidden' }}>
        {text.repeat(6)}
      </div>
    ))}
  </div>
);

const PAPER_BG = 'radial-gradient(ellipse at 40% 35%, #F1E6D0 0%, #E6D7B9 60%, #CDB994 100%)';

/** k：这张卡已显示的秒数（用于极轻的推镜） */
export const Clipping: React.FC<{ id: string; k: number }> = ({ id, k }) => {
  const c = CLIPS[id];
  const push = lerp(1.0, 1.05, clamp01(k / 0.3));
  const ein = EZ.out(clamp01(k / 0.12));
  const markDraw = EZ.out(clamp01((k - 0.04) / 0.14));
  const inkMark = (w: number, h: number) => (
    <svg style={{ position: 'absolute', left: -18, top: -14, width: w + 36, height: h + 28, overflow: 'visible' }}>
      <ellipse cx={(w + 36) / 2} cy={(h + 28) / 2} rx={(w + 30) / 2} ry={(h + 18) / 2} fill="none" stroke={COL.orange} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - markDraw * 0.97} transform={`rotate(-3 ${(w + 36) / 2} ${(h + 28) / 2})`} opacity={0.9} />
    </svg>
  );
  return (
    <AbsoluteFill style={{ background: '#140e0b', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `scale(${push * lerp(1.06, 1, ein)}) rotate(${c.rot}deg)`, transformOrigin: '50% 50%', filter: 'sepia(.28) contrast(1.06)' }}>
        {c.kind === 'paper' ? (
          <div style={{ position: 'absolute', left: 150, top: 40, width: 1620, height: 1100, background: PAPER_BG, boxShadow: '0 30px 80px rgba(0,0,0,.7)', padding: '34px 60px', boxSizing: 'border-box', clipPath: 'polygon(0 1%, 4% 0, 30% 1.2%, 61% 0, 88% 1%, 100% 0.4%, 99.4% 100%, 70% 99%, 40% 100%, 12% 99.2%, 0.5% 100%)' }}>
            {/* 报头 */}
            <div style={{ display: 'flex', justifyContent: 'space-between', font: `600 15px ${FONT_INTRO.mono}`, letterSpacing: '0.25em', color: '#2a211b', borderBottom: '2px solid #2a211b', paddingBottom: 8 }}>
              <span>{c.weekday}, {c.date}</span><span>THE ARCHIVE · 纪事</span><span>EDITION · AI</span>
            </div>
            <div style={{ borderBottom: '1px solid #2a211b', marginTop: 3 }} />
            {/* 标题 */}
            <div style={{ position: 'relative', display: 'inline-block', marginTop: 26, font: `700 150px/0.95 ${FONT_INTRO.serif}`, letterSpacing: '-0.01em', color: '#1d1611' }}>
              {c.head.split(c.mark)[0]}
              <span style={{ position: 'relative', display: 'inline-block' }}>{c.mark}{inkMark(c.mark.length * 92, 130)}</span>
              {c.head.split(c.mark)[1]}
            </div>
            <div style={{ marginTop: 18, font: `italic 400 38px/1.2 ${FONT_INTRO.serif}`, color: '#3a2d23', width: 1400 }}>{c.sub}</div>
            <div style={{ display: 'flex', gap: 30, marginTop: 30 }}>
              <div>
                <Halftone src={c.photo} w={720} h={470} />
                <div style={{ marginTop: 8, font: `500 13px ${FONT_INTRO.mono}`, letterSpacing: '0.15em', color: '#4a3a2e' }}>{`FIG. — ${c.date}`}</div>
              </div>
              <Columns text={c.body} cols={3} w={760} h={520} size={19} />
            </div>
          </div>
        ) : (
          <div style={{ position: 'absolute', left: 520, top: -30, width: 880, height: 1180, background: PAPER_BG, boxShadow: '0 30px 90px rgba(0,0,0,.75)', padding: '54px 64px', boxSizing: 'border-box' }}>
            <div style={{ font: `600 15px ${FONT_INTRO.mono}`, letterSpacing: '0.3em', color: '#2a211b', display: 'flex', justifyContent: 'space-between' }}><span>THE ARCHIVE</span><span>{c.issue}</span></div>
            <div style={{ height: 2, background: '#2a211b', marginTop: 12 }} />
            <div style={{ marginTop: 30, font: `italic 400 28px ${FONT_INTRO.serif}`, color: '#5a4636' }}>A Review of Machines &amp; Letters</div>
            <div style={{ position: 'relative', display: 'inline-block', marginTop: 12, font: `italic 600 190px/0.9 ${FONT_INTRO.serif}`, color: '#1d1611', letterSpacing: '-0.02em' }}>
              <span style={{ position: 'relative', display: 'inline-block' }}>{c.mark}{inkMark(c.mark.length * 92, 150)}</span>{c.head.replace(c.mark, '')}
            </div>
            <div style={{ marginTop: 26 }}><Halftone src={c.photo} w={752} h={440} cell={6} /></div>
            <div style={{ marginTop: 26, font: `italic 400 34px/1.25 ${FONT_INTRO.serif}`, color: '#2a211b' }}>{c.sub}</div>
            <div style={{ marginTop: 22, font: `600 17px ${FONT_INTRO.mono}`, letterSpacing: '0.25em', color: COL.orange }}>{c.date}</div>
          </div>
        )}
      </AbsoluteFill>
      {/* 印刷颗粒 + 暖光 + 暗角 */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 45% 40%, rgba(255,214,160,.16), transparent 55%)', mixBlendMode: 'screen' }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 50%, rgba(10,8,7,.75) 100%)' }} />
    </AbsoluteFill>
  );
};

// 玫瑰窗 = 她的菊花纹（16 瓣放射）。全片图腾：S3b 是鸟笼的穹顶，S5 逐格点亮成光环，15.27 s 向外炸碎。
import React from 'react';
import { clamp01, rng } from './timeline';

export const ROSE_R = 420;
type Cell = { d: string; cx: number; cy: number; order: number; color: string; kind: 'c' | 'p' | 'a' | 'o' };

const P = (r: number, a: number): [number, number] => [r * Math.cos(a), r * Math.sin(a)];
const f = (p: [number, number]) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

const buildCells = (R: number): Cell[] => {
  const cells: Cell[] = [];
  const r0 = 0.17 * R, r1 = 0.62 * R;
  const TAU = Math.PI * 2;
  cells.push({ d: `M ${-r0 + 6} 0 A ${r0 - 6} ${r0 - 6} 0 1 0 ${r0 - 6} 0 A ${r0 - 6} ${r0 - 6} 0 1 0 ${-r0 + 6} 0 Z`, cx: 0, cy: 0, order: 0, color: '#FFF1D6', kind: 'c' });
  for (let i = 0; i < 16; i++) {
    const th = (i / 16) * TAU - Math.PI / 2;
    const bl = P(r0, th - 0.16), sl = P(0.45 * R, th - 0.175), tip = P(r1, th), sr = P(0.45 * R, th + 0.175), br = P(r0, th + 0.16);
    const cl = P(0.6 * R, th - 0.1), cr = P(0.6 * R, th + 0.1);
    const c = P(0.4 * R, th);
    cells.push({ d: `M ${f(bl)} L ${f(sl)} Q ${f(cl)} ${f(tip)} Q ${f(cr)} ${f(sr)} L ${f(br)} A ${r0} ${r0} 0 0 0 ${f(bl)} Z`, cx: c[0], cy: c[1], order: 0.12 + 0.4 * (i / 16), color: i % 2 ? '#CC785C' : '#E8895A', kind: 'p' });
  }
  const rA = 0.66 * R, rB = 0.9 * R;
  for (let j = 0; j < 32; j++) {
    const a0 = (j / 32) * TAU - Math.PI / 2, a1 = ((j + 1) / 32) * TAU - Math.PI / 2;
    const c = P(0.78 * R, (a0 + a1) / 2);
    cells.push({ d: `M ${f(P(rA, a0))} L ${f(P(rB, a0))} A ${rB} ${rB} 0 0 1 ${f(P(rB, a1))} L ${f(P(rA, a1))} A ${rA} ${rA} 0 0 0 ${f(P(rA, a0))} Z`, cx: c[0], cy: c[1], order: 0.55 + 0.3 * (j / 32), color: j % 2 ? '#7E3A1C' : '#E9DCC6', kind: 'a' });
  }
  for (let k = 0; k < 16; k++) {
    const a = ((k + 0.5) / 16) * TAU - Math.PI / 2;
    const [x, y] = P(0.78 * R, a), rr = 0.085 * R;
    cells.push({ d: `M ${x - rr} ${y} A ${rr} ${rr} 0 1 0 ${x + rr} ${y} A ${rr} ${rr} 0 1 0 ${x - rr} ${y} Z`, cx: x, cy: y, order: 0.86 + 0.12 * (k / 16), color: '#E8B56A', kind: 'o' });
  }
  return cells;
};

const CELLS = buildCells(ROSE_R);
const SH = (() => {
  const r = rng(4242);
  return CELLS.map(() => ({ sp: 0.6 + 0.9 * r(), rot: (r() - 0.5) * 900, ang: r() * Math.PI * 2 }));
})();

/**
 * draw  : 铅条画出的进度 0~1
 * lit   : 点亮进度 0~1（中心 → 花瓣 → 外环 → 圆窗）
 * shatter: 炸碎进度 0~1
 */
export const RoseWindow: React.FC<{ cx: number; cy: number; scale?: number; draw: number; lit: number; shatter?: number; dimBase?: number }> = ({ cx, cy, scale = 1, draw, lit, shatter = 0, dimBase = 0.1 }) => {
  const R = ROSE_R;
  const cellLit = (o: number) => clamp01((lit - o * 0.85) / 0.15);
  const k = shatter;
  const tf = (c: Cell, i: number) => {
    if (k <= 0) return undefined;
    const s = SH[i];
    const len = Math.hypot(c.cx, c.cy);
    const dx = len > 1 ? c.cx / len : Math.cos(s.ang), dy = len > 1 ? c.cy / len : Math.sin(s.ang);
    const dist = (k * 2400 + 300 * Math.sqrt(k)) * s.sp;
    return `translate(${(c.cx + dx * dist).toFixed(1)} ${(c.cy + dy * dist).toFixed(1)}) rotate(${(s.rot * k).toFixed(1)}) scale(${(1 - 0.55 * k).toFixed(3)}) translate(${-c.cx} ${-c.cy})`;
  };
  const frameOp = 1 - clamp01(k * 3);
  const lead = '#120D0A';
  return (
    <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, overflow: 'visible' }} viewBox="0 0 1920 1080">
      <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
        {/* 石框 */}
        <g opacity={frameOp}>
          <circle r={R + 22} fill="none" stroke="#0E0B09" strokeWidth={40} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
          <circle r={R + 4} fill="none" stroke={`rgba(240,160,112,${0.18 + 0.5 * lit})`} strokeWidth={1.5} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
        </g>
        {/* 玻璃辉光（屏幕混合，点亮后出现） */}
        <g style={{ mixBlendMode: 'screen', filter: 'blur(16px)' }} opacity={0.9 * (1 - clamp01(k * 2))}>
          {CELLS.map((c, i) => {
            const l = cellLit(c.order);
            return l > 0.01 ? <path key={i} d={c.d} fill={c.color} opacity={l} transform={tf(c, i)} /> : null;
          })}
        </g>
        {/* 玻璃 + 铅条 */}
        {CELLS.map((c, i) => {
          const l = cellLit(c.order);
          const op = (dimBase + (1 - dimBase) * l) * Math.min(1, draw * 1.4);
          return (
            <g key={i} transform={tf(c, i)} opacity={1 - clamp01((k - 0.02) / 0.22)}>
              <path d={c.d} fill={c.color} fillOpacity={op} />
              <path d={c.d} fill="none" stroke={lead} strokeWidth={6} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
              <path d={c.d} fill="none" stroke={`rgba(255,214,170,${0.08 + 0.3 * l})`} strokeWidth={1} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
            </g>
          );
        })}
        {k <= 0 && (
          <>
            <defs>
              <radialGradient id="roseShade" r="0.5">
                <stop offset="0%" stopColor="#FFF6E6" stopOpacity={0.55 * lit} />
                <stop offset="45%" stopColor="#FFF6E6" stopOpacity={0.08 * lit} />
                <stop offset="80%" stopColor="#000" stopOpacity={0.15} />
                <stop offset="100%" stopColor="#000" stopOpacity={0.45} />
              </radialGradient>
            </defs>
            <circle r={R} fill="url(#roseShade)" style={{ mixBlendMode: 'soft-light' }} />
          </>
        )}
      </g>
    </svg>
  );
};

/** 炸碎后留在空中的星点（碎片的落点），供高潮使用 */
export const shardStars = () =>
  CELLS.map((c, i) => {
    const s = SH[i];
    const len = Math.hypot(c.cx, c.cy);
    const dx = len > 1 ? c.cx / len : Math.cos(s.ang), dy = len > 1 ? c.cy / len : Math.sin(s.ang);
    return { dx, dy, sp: s.sp, i };
  });

/** 尺规作图：先画圆、16 等分、标注，再交给铅条（S3b 的第一拍） */
export const Construction: React.FC<{ cx: number; cy: number; k: number; fade: number }> = ({ cx, cy, k, fade }) => {
  if (fade <= 0.001) return null;
  const R = ROSE_R;
  const e = (a: number, d: number) => clamp01((k - a) / d);
  const col = 'rgba(237,230,218,.7)';
  const rings = [R + 22, R * 0.9, R * 0.66, R * 0.17];
  return (
    <svg style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, overflow: 'visible', opacity: fade }}>
      <g transform={`translate(${cx} ${cy})`} fill="none" stroke={col} strokeWidth={1}>
        {/* 十字基准线 */}
        <line x1={-R * 1.6 * e(0, 0.25)} y1={0} x2={R * 1.6 * e(0, 0.25)} y2={0} strokeDasharray="6 6" opacity={0.6} />
        <line x1={0} y1={-R * 1.4 * e(0, 0.25)} x2={0} y2={R * 1.6 * e(0, 0.25)} strokeDasharray="6 6" opacity={0.6} />
        {rings.map((r, i) => (
          <circle key={i} r={r} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - e(0.1 + i * 0.08, 0.35)} transform="rotate(-90)" />
        ))}
        {Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
          const p = e(0.35 + i * 0.015, 0.25);
          return <line key={i} x1={Math.cos(a) * R * 0.17} y1={Math.sin(a) * R * 0.17} x2={Math.cos(a) * lerpN(R * 0.17, R * 0.9, p)} y2={Math.sin(a) * lerpN(R * 0.17, R * 0.9, p)} opacity={0.55} />;
        })}
        {/* 圆规落点 */}
        <circle r={4} fill={col} stroke="none" opacity={e(0, 0.1)} />
        {/* 角度弧 */}
        <path d={`M ${R * 0.5} 0 A ${R * 0.5} ${R * 0.5} 0 0 1 ${Math.cos(Math.PI / 8) * R * 0.5} ${Math.sin(Math.PI / 8) * R * 0.5}`} stroke="#F0A070" strokeWidth={1.5} opacity={e(0.6, 0.2)} />
      </g>
      <g style={{ font: '500 13px "JetBrains Mono", monospace', letterSpacing: '0.2em' }} fill={col} opacity={e(0.55, 0.25)}>
        <text x={cx + R * 0.52} y={cy + 52}>22.5°</text>
        <text x={cx + R + 40} y={cy - 40}>R 420</text>
        <text x={cx + R + 40} y={cy - 18} opacity={0.6}>× 16 PETALS</text>
        <text x={cx - R - 220} y={cy + R * 0.66 + 40} opacity={0.6}>ROSA · 菊</text>
      </g>
    </svg>
  );
};
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;

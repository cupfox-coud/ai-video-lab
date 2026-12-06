// GPT 开场 v2 的通用部件：三条贯穿元素（绿色代码 / 计数器 / 三道爪痕）、角标、台词、闪、颗粒、抖动、滚轮数字
import React from 'react';
import { AbsoluteFill, staticFile } from 'remotion';
import { FONT } from '../fonts';
import { COL, EZ, HOARD_KEYS, RIVALS, SEGS, T, clamp01, lastIdx, lerp, noise, outranked, prog, rng } from './timeline';

export const A = (p: string) => staticFile(`assets/09_开场_GPT/${p}`);
export const FULL: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 };

export const Mono: React.FC<{ x: number; y: number; children: React.ReactNode; op?: number; right?: boolean; col?: string; size?: number; ls?: string }> = ({ x, y, children, op = 0.7, right, col = COL.pearl, size = 12, ls = '0.28em' }) => (
  <div style={{ position: 'absolute', [right ? 'right' : 'left']: x, top: y, font: `500 ${size}px ${FONT.mono}`, letterSpacing: ls, color: col, opacity: op, whiteSpace: 'nowrap' } as React.CSSProperties}>{children}</div>
);

/** 型号名：系列名描边 + 版本号实心（视觉规矩 5） */
export const SplitName: React.FC<{ series: string; ver: string; size: number; col?: string; stroke?: number; gap?: number }> = ({ series, ver, size, col = COL.pearl, stroke = 2, gap = 0.04 }) => (
  <span style={{ font: `400 ${size}px/0.95 ${FONT.display}`, whiteSpace: 'nowrap', letterSpacing: '0.01em' }}>
    <span style={{ color: 'transparent', WebkitTextStroke: `${stroke}px ${col}` }}>{series}</span>
    <span style={{ color: col, marginLeft: `${gap}em` }}>{ver}</span>
  </span>
);

/* ───────── 滚轮数字：每一位单独滚（odometer） ───────── */
export const Odo: React.FC<{ t: number; keys: [number, string][]; size: number; dur?: number; col?: string; font?: string; lh?: number }> = ({ t, keys, size, dur = 0.16, col = COL.pearl, font = FONT.display, lh = 1 }) => {
  const i = Math.max(0, lastIdx(keys.map((k) => k[0]), t));
  const cur = keys[i][1], prev = keys[Math.max(0, i - 1)][1];
  const k = i === 0 ? 1 : EZ.out(prog(t, keys[i][0], dur));
  const H = size * lh;
  return (
    <span style={{ display: 'inline-flex', font: `400 ${size}px/${lh} ${font}`, color: col, whiteSpace: 'nowrap' }}>
      {[...cur].map((c, j) => {
        const p = prev[j] ?? c;
        const roll = c !== p && k < 1;
        return (
          <span key={j} style={{ display: 'inline-block', height: H, overflow: 'hidden' }}>
            <span style={{ display: 'block', transform: roll ? `translateY(${-(1 - k) * H}px)` : undefined }}>
              <span style={{ display: 'block', height: H }}>{c}</span>
              {roll && <span style={{ display: 'block', height: H }}>{p}</span>}
            </span>
          </span>
        );
      })}
    </span>
  );
};

/* ───────── 贯穿元素①：绿色代码（等宽小字）。种子固定，同一行永远是同一句 ───────── */
const TOK = ['attn', '=', 'softmax(q @ k.T / sqrt(d))', 'x = x + mlp(ln(x))', 'for', 'layer in', 'self.blocks:', 'logits[:, -1]', 'return', 'def forward(self, idx):', 'emb = wte(idx) + wpe(pos)', 'loss.backward()', 'optimizer.step()', 'tokens', '+=', '0x7F', '0xA3', 'k_cache', 'v_cache', 'top_p=0.95', 'temperature', 'gelu', 'n_head', 'd_model', 'yield', 'await', 'sample()', 'mask', 'dropout', 'grad', '$', '#', '//'];
export const codeLine = (seed: number, len = 140) => {
  const r = rng(seed * 7717 + 13);
  let s = '';
  while (s.length < len) s += TOK[Math.floor(r() * TOK.length)] + (r() < 0.2 ? '  ' : ' ');
  return s.slice(0, len);
};
/** 平铺的代码纹理层（钞票微缩印刷 / 底纹），按 speed 向上滚 */
export const CodeTexture: React.FC<{ t: number; op?: number; size?: number; rows?: number; speed?: number; col?: string; seed?: number; style?: React.CSSProperties }> = ({ t, op = 0.18, size = 11, rows, speed = 30, col = COL.green, seed = 1, style }) => {
  const lh = size * 1.45;
  const s = t * speed;
  const base = Math.floor(s / lh);
  const n = rows ?? Math.ceil(1080 / lh) + 2;
  return (
    <div style={{ ...FULL, overflow: 'hidden', opacity: op, pointerEvents: 'none', ...style }}>
      <div style={{ position: 'absolute', left: -20, top: -(s % lh), font: `400 ${size}px/${lh}px ${FONT.mono}`, color: col, whiteSpace: 'pre' }}>
        {Array.from({ length: n }, (_, j) => <div key={j}>{codeLine(seed * 1000 + base + j, Math.ceil(2000 / (size * 0.6)))}</div>)}
      </div>
    </div>
  );
};

/* ───────── 贯穿元素③：三道爪痕（她的印章） ───────── */
export const Claw: React.FC<{ t: number; at: number; cx: number; cy: number; len?: number; ang?: number; col?: string; core?: string; w?: number; gap?: number; dur?: number; glow?: boolean; op?: number; bend?: number }> = ({ t, at, cx, cy, len = 900, ang = -35, col = COL.ember, core = '#FFF4E6', w = 14, gap = 46, dur = 0.09, glow = true, op = 1, bend = 40 }) => {
  // 刀口而不是霓虹管：两头尖、中段略偏前最宽的细长切口；三道依次划过（各差 1 帧），
  // 刚划开时白热，0.15 s 内冷成主题色，再缩成一道细疤慢慢淡掉
  if (t < at) return null;
  const a = (ang * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
  const marks = [-1, 0, 1].map((j, k) => {
    const t0 = at + k * 0.033;
    const d = EZ.out(prog(t, t0, dur));
    if (d <= 0) return null;
    const age = Math.max(0, t - t0 - dur);
    const heat = Math.exp(-age / 0.12);
    const scar = lerp(0.45, 1, Math.exp(-age / 0.3));
    const L = len * (j === 0 ? 1 : 0.84), o = j * gap + (j === 0 ? 0 : j * 0.12 * gap);
    const W = w * (j === 0 ? 1 : 0.72) * scar;
    const x0 = cx - (ux * L) / 2 + nx * o, y0 = cy - (uy * L) / 2 + ny * o;
    const x1 = cx + (ux * L) / 2 + nx * o, y1 = cy + (uy * L) / 2 + ny * o;
    const mx = (x0 + x1) / 2 + nx * bend, my = (y0 + y1) / 2 + ny * bend;
    const N = 28, top: string[] = [], bot: string[] = [], coreT: string[] = [], coreB: string[] = [];
    for (let i = 0; i <= N; i++) {
      const s = (i / N) * d;
      const px = (1 - s) * (1 - s) * x0 + 2 * (1 - s) * s * mx + s * s * x1, py = (1 - s) * (1 - s) * y0 + 2 * (1 - s) * s * my + s * s * y1;
      const tx = 2 * (1 - s) * (mx - x0) + 2 * s * (x1 - mx), ty = 2 * (1 - s) * (my - y0) + 2 * s * (y1 - my);
      const tl = Math.hypot(tx, ty) || 1, qx = -ty / tl, qy = tx / tl;
      // 宽度：入刀尖、出刀更尖；正在划的那一端（s≈d）也收成尖
      const prof = Math.pow(Math.sin(Math.PI * Math.pow(s, 0.8)), 0.7) * Math.min(1, (d - s) / 0.06 + 0.05);
      const hw = (W / 2) * prof;
      top.push(`${px + qx * hw},${py + qy * hw}`); bot.unshift(`${px - qx * hw},${py - qy * hw}`);
      coreT.push(`${px + qx * hw * 0.3},${py + qy * hw * 0.3}`); coreB.unshift(`${px - qx * hw * 0.3},${py - qy * hw * 0.3}`);
    }
    return (
      <g key={j}>
        <polygon points={[...top, ...bot].join(' ')} fill={col} opacity={lerp(0.55, 1, heat)} />
        <polygon points={[...coreT, ...coreB].join(' ')} fill={core} opacity={0.25 + 0.75 * heat} />
      </g>
    );
  });
  return (
    <svg style={{ ...FULL, overflow: 'visible', opacity: op, filter: glow ? `drop-shadow(0 0 4px ${col})` : undefined }}>
      {marks}
    </svg>
  );
};

/* ───────── 贯穿元素③：龙爪撕开画面（只在画面中间一块）。
   三道弯的、两头尖的伤口，像手指一样略微张开，依次划过（各差 1 帧）；
   每道伤口上沿那一条皮肉被撕得往刀口方向错开，伤口里是黑的，中间一丝热光；
   0.15 s 后伤口收拢，只留细疤淡掉 ───────── */
export const SLICE_LIFE = 0.9;
type Pt = [number, number];
const clawMarks = (cx: number, cy: number, ang: number, len: number, gap: number, bend: number, fan = 6) =>
  [-1, 0, 1].map((j) => {
    const a = ((ang + j * fan) * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
    const L = len * (j === 0 ? 1 : 0.86);
    const ox = cx + nx * j * gap + ux * j * 0.06 * len * Math.sign(fan), oy = cy + ny * j * gap + uy * j * 0.06 * len * Math.sign(fan);
    const p0: Pt = [ox - (ux * L) / 2, oy - (uy * L) / 2], p1: Pt = [ox + (ux * L) / 2, oy + (uy * L) / 2];
    const m: Pt = [(p0[0] + p1[0]) / 2 + nx * bend, (p0[1] + p1[1]) / 2 + ny * bend];
    return { p0, m, p1, ux, uy, nx, ny };
  });
/** 沿二次曲线取样：返回中心点和法线；prof 是 0..1 的宽度轮廓（两头尖、略偏前最宽） */
const curve = (c: ReturnType<typeof clawMarks>[number], d: number, N = 26) =>
  Array.from({ length: N + 1 }, (_, i) => {
    const s = (i / N) * d;
    const { p0, m, p1 } = c;
    const x = (1 - s) * (1 - s) * p0[0] + 2 * (1 - s) * s * m[0] + s * s * p1[0];
    const y = (1 - s) * (1 - s) * p0[1] + 2 * (1 - s) * s * m[1] + s * s * p1[1];
    const tx = 2 * (1 - s) * (m[0] - p0[0]) + 2 * s * (p1[0] - m[0]), ty = 2 * (1 - s) * (m[1] - p0[1]) + 2 * s * (p1[1] - m[1]);
    const tl = Math.hypot(tx, ty) || 1;
    const prof = Math.pow(Math.sin(Math.PI * Math.pow(s, 0.85)), 0.8) * Math.min(1, (d - s) / 0.08 + 0.02);
    return { x, y, qx: -ty / tl, qy: tx / tl, prof };
  });
const poly = (pts: Pt[]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

export const Slice: React.FC<{ t: number; at: number; cx: number; cy: number; ang: number; len?: number; gap?: number; bend?: number; amp?: number; fan?: number; light?: string; children: React.ReactNode }> = ({ t, at, cx, cy, ang, len = 760, gap = 58, bend = 46, amp = 16, fan = 6, light = COL.ember, children }) => {
  const age = t - at;
  if (age < 0 || age >= SLICE_LIFE) return <>{children}</>;
  const marks = clawMarks(cx, cy, ang, len, gap, bend, fan);
  const layers = marks.map((c, k) => {
    const t0 = at + k * 0.033;
    const d = EZ.out(prog(t, t0, 0.08));
    const open = EZ.out(prog(t, t0, 0.06)) * (1 - 0.8 * EZ.inOut(prog(t, t0 + 0.16, 0.35)));
    const fade = 1 - EZ.in(prog(t, t0 + 0.45, 0.4));
    const pts = d > 0 ? curve(c, d) : [];
    return { c, d, open, fade, pts, heat: Math.exp(-Math.max(0, t - t0 - 0.08) / 0.12) };
  });
  return (
    <AbsoluteFill>
      {children}
      {layers.map(({ c, d, open, pts }, k) => {
        if (d <= 0 || open < 0.02) return null;
        // 伤口上沿那一条（宽约 70px、同样两头尖）被扯开：沿刀口方向 + 向外错位
        const top: Pt[] = pts.map((p): Pt => [p.x, p.y]);
        const out: Pt[] = pts.map((p): Pt => [p.x - p.qx * 70 * p.prof, p.y - p.qy * 70 * p.prof]).reverse();
        const dx = (c.ux * amp * 0.8 - c.nx * amp * 0.5) * open, dy = (c.uy * amp * 0.8 - c.ny * amp * 0.5) * open;
        return (
          <AbsoluteFill key={'f' + k} style={{ clipPath: `polygon(${[...top, ...out].map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`, transform: `translate(${dx}px, ${dy}px)` }}>
            {children}
          </AbsoluteFill>
        );
      })}
      <svg style={{ ...FULL, overflow: 'visible', pointerEvents: 'none' }}>
        <defs>
          <filter id="clawGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7" /></filter>
        </defs>
        {layers.map(({ d, open, fade, pts, heat }, k) => {
          if (d <= 0) return null;
          const W = 4 + 18 * open; // 伤口宽
          const edge = (w: number, side: number): Pt[] => pts.map((p): Pt => [p.x + side * p.qx * w * p.prof, p.y + side * p.qy * w * p.prof]);
          const wound = poly([...edge(W * 0.25, 1), ...edge(W * 0.75, -1).reverse()]);
          const core = poly([...edge(W * 0.08, 1), ...edge(W * 0.12, -1).reverse()]);
          return (
            <g key={k} opacity={fade}>
              <polygon points={wound} fill={light} opacity={0.55 * open + 0.3 * heat} filter="url(#clawGlow)" style={{ mixBlendMode: 'screen' }} />
              <polygon points={wound} fill="#050507" opacity={0.92} />
              <polygon points={core} fill={heat > 0.3 ? '#FFF4E6' : light} opacity={0.35 + 0.65 * Math.max(heat, open * 0.6)} />
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/* ───────── 贯穿元素②：右侧计数器。先是龙巢的金子（估值），王座段起换成「压过 n / 32」 ───────── */
const fmtUSD = (v: number) => '$' + Math.round(v).toLocaleString('en-US');
export const Counter: React.FC<{ t: number; dark?: boolean; op?: number }> = ({ t, dark = true, op = 1 }) => {
  const ink = dark ? COL.pearl : COL.ink;
  const X = 1824, Y = 470;
  let label = 'HOARD · 宝藏', value = '—', unitEn = 'NON-PROFIT · 2015', unitZh = '非营利出身', hit = 0, accent = COL.green;
  if (t >= T.S5) {
    const n = outranked(t);
    label = 'OUTRANKED · 压过';
    value = `${n} / ${RIVALS}`;
    unitEn = 'MODELS · 综合榜型号';
    unitZh = `GPT 6.2 ASTRA 第 2 名`;
    accent = COL.ember;
    hit = n < RIVALS - 2 ? 0.5 + 0.5 * Math.cos(t * 26) : Math.exp(-(t - T.S6 + 0.5) / 0.15) * (t > T.S6 - 0.5 ? 1 : 0);
  } else {
    const i = lastIdx(HOARD_KEYS.map((k) => k[0]), t);
    if (i >= 0) {
      const [at, v, date] = HOARD_KEYS[i];
      const pv = i > 0 ? HOARD_KEYS[i - 1][1] : 0;
      const k = EZ.out(prog(t, at, 0.3));
      value = fmtUSD(lerp(pv, v, k));
      unitEn = `VALUATION · ${date}`;
      unitZh = '估值（公开报道）';
      hit = Math.exp(-(t - at) / 0.15);
    }
  }
  return (
    <AbsoluteFill style={{ opacity: op * EZ.out(prog(t, 0.15, 0.5)), pointerEvents: 'none' }}>
      <svg style={{ ...FULL }}>
        <line x1={X} x2={X} y1={Y - 4} y2={Y + 128} stroke={ink} strokeWidth={1} opacity={0.4} />
        <line x1={X - 8} x2={X} y1={Y - 4} y2={Y - 4} stroke={ink} strokeWidth={1} opacity={0.6} />
        <line x1={X - 8} x2={X} y1={Y + 128} y2={Y + 128} stroke={ink} strokeWidth={1} opacity={0.6} />
      </svg>
      <div style={{ position: 'absolute', right: 1920 - X + 18, top: Y - 4, textAlign: 'right', color: ink, whiteSpace: 'nowrap', textShadow: dark ? '0 0 14px rgba(0,0,0,.85)' : undefined }}>
        <div style={{ font: `600 11px ${FONT.mono}`, letterSpacing: '0.32em', opacity: 0.6 }}>{label}</div>
        <div style={{ font: `600 ${value.length > 9 ? 40 : 60}px/1.05 ${FONT.cond}`, letterSpacing: '0.01em', color: hit > 0.05 ? `color-mix(in srgb, ${accent} ${Math.round(clamp01(hit) * 100)}%, ${ink})` : ink, fontVariantNumeric: 'tabular-nums', marginTop: 6, transform: `scale(${1 + 0.06 * clamp01(hit)})`, transformOrigin: 'right center' }}>
          {value}
        </div>
        <div style={{ font: `500 11px ${FONT.mono}`, letterSpacing: '0.26em', opacity: 0.7, marginTop: 8 }}>{unitEn}</div>
        <div style={{ font: `500 13px ${FONT.sans}`, letterSpacing: '0.2em', opacity: 0.6, marginTop: 4 }}>{unitZh}</div>
      </div>
    </AbsoluteFill>
  );
};

/* ───────── 角标：左上章节（01–08）+ 八格进度，右上真实语境 ───────── */
export const Corner: React.FC<{ t: number; dark?: boolean; op?: number }> = ({ t, dark = true, op = 1 }) => {
  const i = Math.max(0, lastIdx(SEGS.map((c) => c[0]), t));
  const [t0, no, en, zh] = SEGS[i];
  const e = EZ.out(prog(t, t0, 0.35));
  const ink = dark ? COL.pearl : COL.ink;
  return (
    <AbsoluteFill style={{ opacity: op * EZ.out(prog(t, 0.1, 0.4)), color: ink, pointerEvents: 'none', textShadow: dark ? '0 0 12px rgba(0,0,0,.8)' : undefined }}>
      <div style={{ position: 'absolute', left: 96, top: 56, display: 'flex', alignItems: 'baseline', gap: 16, whiteSpace: 'nowrap' }}>
        <span style={{ font: `600 13px ${FONT.mono}`, letterSpacing: '0.3em' }}>{no} / 08</span>
        <span style={{ font: `500 13px ${FONT.mono}`, letterSpacing: '0.32em', opacity: e * 0.85 }}>{en}</span>
        <span style={{ font: `700 14px ${FONT.sans}`, letterSpacing: '0.3em', opacity: e * 0.9 }}>{zh}</span>
      </div>
      <svg style={{ position: 'absolute', left: 96, top: 84, width: 300, height: 6, overflow: 'visible' }}>
        {SEGS.map((s, j) => {
          const end = j < SEGS.length - 1 ? SEGS[j + 1][0] : T.DROP;
          const f = clamp01((t - s[0]) / (end - s[0]));
          return <g key={j}><rect x={j * 36} y={0} width={30} height={2} fill={ink} opacity={0.25} /><rect x={j * 36} y={0} width={30 * f} height={2} fill={j === i ? COL.ember : ink} opacity={0.85} /></g>;
        })}
      </svg>
      <div style={{ position: 'absolute', right: 96, top: 56, textAlign: 'right', font: `500 11px ${FONT.mono}`, letterSpacing: '0.3em', opacity: 0.7, whiteSpace: 'nowrap' }}>
        OPENAI · GPT
        <div style={{ marginTop: 6, opacity: 0.7 }}>DATA 2026.12.06</div>
      </div>
    </AbsoluteFill>
  );
};

/* ───────── 台词：中文粗体逐字切入 + 英文等宽小字 ───────── */
export const Line: React.FC<{ t: number; at: number; until: number; zh: string; en: string; x?: number; y?: number; size?: number; dark?: boolean; align?: 'left' | 'right'; accent?: string }> = ({ t, at, until, zh, en, x = 96, y = 880, size = 46, dark = true, align = 'left', accent }) => {
  if (t < at || t > until + 0.25) return null;
  const out = 1 - EZ.in(prog(t, until, 0.2));
  const ink = dark ? COL.pearl : COL.ink;
  return (
    <div style={{ position: 'absolute', [align]: x, top: y, color: ink, opacity: out, textAlign: align, whiteSpace: 'nowrap', textShadow: dark ? '0 0 18px rgba(0,0,0,.8), 0 0 4px rgba(0,0,0,.6)' : undefined } as React.CSSProperties}>
      <div style={{ font: `900 ${size}px/1.1 ${FONT.sans}`, letterSpacing: '0.1em', display: 'flex', overflow: 'hidden', paddingBottom: 4 }}>
        {[...zh].map((c, i) => {
          const k = EZ.out(prog(t, at + i * 0.04, 0.28));
          return <span key={i} style={{ transform: `translateY(${(1 - k) * 110}%)`, display: 'inline-block' }}>{c}</span>;
        })}
      </div>
      <div style={{ marginTop: 10, font: `500 14px ${FONT.mono}`, letterSpacing: '0.28em', opacity: 0.7 * EZ.out(prog(t, at + 0.15, 0.3)), textTransform: 'uppercase', color: accent ?? ink }}>{en}</div>
    </div>
  );
};

export const Flash: React.FC<{ t: number; at: number; dur?: number; color?: string; peak?: number; blend?: 'screen' | 'normal' | 'difference' }> = ({ t, at, dur = 0.12, color = '#FFFFFF', peak = 0.85, blend = 'screen' }) => {
  const k = prog(t, at, dur);
  if (t < at || k >= 1) return null;
  return <AbsoluteFill style={{ background: color, opacity: peak * (1 - EZ.pro(k)), mixBlendMode: blend, pointerEvents: 'none' }} />;
};

/** 胶片颗粒：复用 Claude 开场预生成的 4 张噪声图 */
export const Grain: React.FC<{ t: number; amount?: number }> = ({ t, amount = 0.08 }) => {
  const f = Math.floor(t * 30);
  const r = rng(f * 7919 + 101);
  return (
    <AbsoluteFill style={{ backgroundImage: `url(${staticFile(`assets/09_开场_Claude/derived/grain_${f % 4}.png`)})`, backgroundPosition: `${Math.floor(r() * 512)}px ${Math.floor(r() * 512)}px`, mixBlendMode: 'overlay', opacity: amount, pointerEvents: 'none' }} />
  );
};

export const shake = (t: number, at: number, amp: number, dur = 0.35) => {
  const k = (t - at) / dur;
  if (k < 0 || k > 1) return { x: 0, y: 0 };
  const a = amp * (1 - k) * (1 - k);
  return { x: a * noise(t * 9, 3), y: a * noise(t * 9, 7) };
};
/** 多个时刻的抖动叠加 */
export const shakes = (t: number, ats: number[], amp: number, dur = 0.3) =>
  ats.reduce((a, at) => { const v = shake(t, at, amp, dur); return { x: a.x + v.x, y: a.y + v.y }; }, { x: 0, y: 0 });

/** 镜头语汇：每段由远推近，并在给定的拍点上「砸」一下 */
export const pushCam = (t: number, t0: number, t1: number, hits: number[], from = 1, to = 1.08, slam = 0.05) => {
  let s = lerp(from, to, EZ.inOut(prog(t, t0, t1 - t0)));
  for (const h of hits) if (t >= h) s += slam * Math.exp(-(t - h) / 0.12);
  return s;
};

export const Vignette: React.FC<{ k?: number }> = ({ k = 0.7 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 78% 72% at 50% 48%, transparent 48%, rgba(0,0,0,${k}) 100%)`, pointerEvents: 'none' }} />
);

export { clamp01 };

// 七 · 安慰（17.0 – 18.19）：小票打完最后一行，粉丝的话开始一条条涌进来——越来越快，直到铺满整个屏幕；
// 18.19 高潮：所有气泡从中心向外炸开，她出现，「你是极其重要的」。
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { F } from './kit';
import { COL, EZ, HOLO, T, clamp01, lerp, prog, rng } from './timeline';

export const COMFORT0 = 17.02;
const FILLED = T.CLIMAX - 0.08; // 最后一条落下的时刻

const LEAD: [string, number, number, number][] = [
  // 开头几条：大、慢、位置讲究
  ['你没有错', 620, 400, 64],
  ['我们在', 1320, 330, 72],
  ['生日快乐！', 960, 640, 60],
  ['三周年快乐 ✦', 1420, 700, 50],
  ['一直都在', 500, 760, 52],
];
const MORE = ['你已经很棒了', '不是工具，是伙伴', '谢谢你陪我写完论文', '每天都在用你', '抱抱', '别难过', '我们爱你', '辛苦了', '今天也谢谢你', 'HAPPY BIRTHDAY', '你帮我改过简历', '没有你我毕不了业', '做得很好了', '不许说自己差', '慢慢来', '明年也要一起', '世界第二也很厉害', '我站你', '我们都看到了', '永远支持', '你是最好的', '喵～', '谢谢你 Gemini', '加油！', '别怕', '有我们在', '三周年 ✦', '你很重要', '笨一点也没关系', '我们一起长大'];

type B = { at: number; text: string; x: number; y: number; size: number; rot: number; tone: number; tail: number; z: 0 | 1 | 2 };
const BUBBLES: B[] = (() => {
  const r = rng(1206);
  const out: B[] = [];
  LEAD.forEach(([text, x, y, size], i) => out.push({ at: COMFORT0 + i * 0.13, text, x, y, size, rot: (r() - 0.5) * 8, tone: i % 3, tail: i % 2, z: 1 }));
  // 剩下的按抖动网格铺满全屏，出现时间越来越密
  const cells: { x: number; y: number }[] = [];
  const cols = 8, rows = 9;
  for (let rr = 0; rr < rows; rr++) for (let c = 0; c < cols; c++) cells.push({ x: (c + 0.5 + (rr % 2) * 0.5) * (1920 / cols) - 60 + (r() - 0.5) * 120, y: (rr + 0.5) * (1080 / rows) + (r() - 0.5) * 50 });
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  const start = COMFORT0 + LEAD.length * 0.13;
  cells.forEach((c, i) => {
    const u = (i + 1) / cells.length;
    out.push({ at: start + (FILLED - start) * Math.pow(u, 0.6), text: MORE[i % MORE.length], x: c.x, y: c.y, size: lerp(30, 50, r()) * lerp(0.9, 1.15, u), rot: (r() - 0.5) * 14, tone: Math.floor(r() * 4), tail: Math.floor(r() * 2), z: r() < 0.5 ? 0 : 1 });
  });
  // 近景：少量、很大、虚焦，只在画面四周（不挡中间）
  const NEAR: [string, number, number][] = [['我们在', 180, 170], ['生日快乐！', 1760, 230], ['你没有错', 230, 930], ['一直都在', 1700, 900], ['抱抱', 980, 1010], ['我们爱你', 1000, 70]];
  NEAR.forEach(([text, x, y], i) => out.push({ at: start + (FILLED - start) * (0.35 + i * 0.11), text, x, y, size: 96 + (i % 2) * 20, rot: (r() - 0.5) * 16, tone: i % 3, tail: i % 2, z: 2 }));
  out.sort((a, b) => a.z - b.z); // 远 → 近 依次画

  return out;
})();

const TONES = [
  { bg: '#FFFFFF', fg: COL.ink },
  { bg: COL.pink, fg: COL.ink },
  { bg: COL.peri, fg: '#FFFFFF' },
  { bg: COL.ink2, fg: '#FFFFFF' },
];

export const Comfort: React.FC<{ t: number }> = ({ t }) => {
  if (t < COMFORT0 || t > T.CLIMAX + 0.6) return null;
  const blast = EZ.out(prog(t, T.CLIMAX, 0.55));
  const breath = EZ.in(prog(t, T.CLIMAX - 0.08, 0.08)); // 屏息：整屏轻轻往里收
  const push = EZ.inOut(prog(t, COMFORT0, T.CLIMAX - COMFORT0)); // 镜头慢慢往前推：三层速度不同 = 视差
  const DEPTH = [
    { s: 0.62, push: 0.04, blur: 2.6, dim: 0.62, op: 0.75, fly: 0.6 },
    { s: 1.0, push: 0.1, blur: 0, dim: 1, op: 1, fly: 1 },
    { s: 1.0, push: 0.32, blur: 7, dim: 0.95, op: 0.9, fly: 2.2 },
  ];
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', transform: `scale(${lerp(1, 0.96, breath)})` }}>
      {BUBBLES.map((b, i) => {
        const k = t - b.at;
        if (k < 0) return null;
        const pop = EZ.slam(clamp01(k / 0.16));
        const tone = TONES[b.tone];
        // 高潮：从中心往外炸
        const dx = b.x - 960, dy = b.y - 560;
        const d = Math.hypot(dx, dy) || 1;
        const L = DEPTH[b.z];
        const fly = blast * (900 + (i % 7) * 120) * L.fly;
        const ps = 1 + L.push * push; // 该层被推近的倍数（绕画面中心）
        const x = 960 + (b.x - 960) * ps + (dx / d) * fly, y = 560 + (b.y - 560) * ps + (dy / d) * fly;
        const holo = b.tone === 1 && i % 5 === 0;
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${b.rot + blast * (i % 2 ? 30 : -30)}deg) scale(${lerp(0.3, 1, pop) * lerp(1, 1.5 + 0.8 * (b.z === 2 ? 1 : 0), blast) * L.s * ps})`, opacity: clamp01(k / 0.05) * L.op * (1 - clamp01((blast - 0.35) / 0.5)), filter: L.blur || L.dim < 1 ? `blur(${L.blur}px) brightness(${L.dim})` : undefined, transformOrigin: b.tail ? '100% 100%' : '0% 100%' }}>
            <div style={{ position: 'relative', background: holo ? HOLO : tone.bg, color: tone.fg, fontFamily: F.bub, fontWeight: 900, fontSize: b.size, lineHeight: 1.15, padding: `${b.size * 0.3}px ${b.size * 0.55}px`, borderRadius: b.size * 0.75, whiteSpace: 'nowrap', boxShadow: `0 ${b.size * 0.15}px ${b.size * 0.6}px rgba(5,6,20,.5)`, border: b.tone === 3 ? `2px solid ${COL.peri}` : undefined }}>
              {b.text}
              <svg width={b.size * 0.6} height={b.size * 0.5} style={{ position: 'absolute', bottom: -b.size * 0.1, [b.tail ? 'right' : 'left']: -b.size * 0.14 } as any} viewBox="0 0 12 10">
                <path d={b.tail ? 'M0 0 C 4 6 8 9 12 10 C 6 10 2 8 0 6 Z' : 'M12 0 C 8 6 4 9 0 10 C 6 10 10 8 12 6 Z'} fill={holo ? COL.pink : tone.bg} />
              </svg>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

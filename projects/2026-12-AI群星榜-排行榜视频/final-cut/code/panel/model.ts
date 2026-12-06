// v27 的版式常量与数据规则（强项挑选、文案标签、星轨配色），照抄 主面板定稿_v27.html
import { DATA, type Model, type Theme } from '../data';
import media from '../data/media.json';
import { mixHex } from './anim';

export const PX = 1565, PY = 550, RAD = Math.PI / 180;
export const A0 = 90, SWEEP = 180, RR = 140; // 星轨从正下方经左侧转到正上方
export const BEN_R = (i: number) => 262 + i * 27;
export const PERSP = 1800;
export const GOLD = '#F6C768';
export const MEDAL: Record<number, string> = { 1: '#F6C768', 2: '#D5DEE9', 3: '#D9905F' };
export const GREEK = ['α', 'β', 'γ', 'δ', 'ε'];
export const INK = '#F4F2EC', INK2 = 'rgba(244,242,236,.8)', INK3 = 'rgba(244,242,236,.52)';

export const pt = (r: number, a: number): [number, number] => [PX + r * Math.cos(a * RAD), PY + r * Math.sin(a * RAD)];
export const arc = (r: number, a0: number, a1: number) => {
  const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
};
export const pad2 = (n: number) => String(n).padStart(2, '0');
export const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export function trailPal(T: Theme) {
  const W = '#ffffff';
  return {
    sky: [mixHex(T.glow, W, 0.7), T.glow, mixHex(T.primary, W, 0.35), T.accent, mixHex(T.accent, W, 0.5)],
    g0: T.primary, g1: mixHex(T.primary, T.glow, 0.5), g2: T.glow, g3: mixHex(T.glow, W, 0.78),
    run: mixHex(T.glow, W, 0.82), dotA: mixHex(T.accent, W, 0.55), dotB: mixHex(T.glow, W, 0.7),
  };
}

// 文案（规范第七节）：六维用这六个名字，基准保留中文名
const LBL: Record<string, string> = { INTELLIGENCE: '综合智能', 'CODING AGENT': '编程 Agent', REASONING: '科学推理', 'WEBDEV ELO': '前端审美', 'TEXT ARENA': '竞技场对话', 'VALUE / $': '性价比' };
const ZH2EN: Record<string, string> = {};
Object.values(DATA).forEach((P) => P.models.forEach((m) => [...(m.bars as Item[]), ...m.radar].forEach((b) => b.en && (ZH2EN[b.zh.replace(/\s+/g, '')] = b.en))));
export type Item = { zh: string; en: string; display: string; place: number | null; of: number; unit?: string; h?: number; badge?: number | null; norm?: number; pct?: number };
export const lbl = (x: string | Item) =>
  typeof x === 'string' ? LBL[ZH2EN[x.replace(/\s+/g, '')]] || x.replace(/\s+/g, '') : LBL[x.en] || x.zh.replace(/\s+/g, '');

export const pctOf = (x: Item) => (x.place as number) / x.of;
export const placeTag = (p: number | null, of: number) => (p == null ? '—' : p <= 3 ? `TOP ${p}` : `#${p}/${of}`);
export const hiTag = (x: Item) => ((x.place as number) <= 3 ? `TOP ${x.place}` : `前 ${Math.ceil(pctOf(x) * 100)}%`);
/** 强项：前三一律金色；一个前三都没有时，最好的一项在前 35% 以内也上金色 */
export function pickHi(list: Item[]) {
  const med = list.map((x, i) => (x.place && x.place <= 3 ? i : -1)).filter((i) => i >= 0);
  if (med.length) return new Set(med);
  const best = list.map((x, i) => [x.place ? pctOf(x) : 9, i]).sort((p, q) => p[0] - q[0])[0];
  return new Set(best && best[0] <= 0.35 ? [best[1]] : []);
}
export const T_AX = (i: number) => 1.8 + i * 0.09;
export const LAND = (i: number, b: boolean) => T_AX(i) + (b ? 0.66 : 0.5);
/** 前三的维度冲破外圈：第一 125%、第二 120%、第三 115% */
export const BRK = (r: Item) => (r.place && r.place <= 3 ? 1.1 + (4 - r.place) * 0.05 : 0);

export type Media = { name: string; idle: string | null; dur: number | null; plate: string; cut: string; sky: string; crop: [number, number, number, number]; fix: { src: string; x: number; y: number }[] };
export const MEDIA = media as unknown as Record<string, Media[]>;
export const mediaOf = (rank: number, i: number): Media => MEDIA[pad2(rank)][i];

/** 型号名拆成系列名（描边）+ 版本号（实心）；没有版本号的（如 Inkling）整个名字放实心大字 */
export const nameParts = (m: Model) => (m.version.trim() ? { fam: m.family, ver: m.version.trim() } : { fam: '', ver: m.family });
export const fullName = (m: Model) => `${m.family} ${m.version}`.trim();

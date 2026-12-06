// TK66 B / C 素材里各镜头的取用点（看过联系表后定）。合成时间 = 开场时间（s），from = 素材内时间（s）
import { T } from './timeline';

export const BSHOT = {
  // B 镜 2：金剪刀剪断白毛线。素材里剪下去那一下在 SNIP_SRC，让它对齐 T.SNIP
  snipAt: 6.0,
  snipDur: 0.5,
  snipFrom: 0,
  // B：远景抱竖琴 0–2.4 / 拨弦特写 2.5–4.9 / 剪线 5.0–6.35 / 打 ∞ 结 6.4–7.9 / 金色逆光剪影 8.0–10.1
  // 拨弦特写（05 乐章底片）
  lyreFrom: 2.5,
  // B 镜 3：线打成 ∞ 结、一拉收紧（07 天琴尾巴）
  knotAt: 14.46,
  knotFrom: 7.15,
  // B 镜 4：金色逆光剪影，戴月桂冠（08 落点）
  silAt: 15.62,
  silFrom: 8.05,
};
const SNIP_SRC = 6.15; // B 里剪刀合上、线分开的那一帧
BSHOT.snipFrom = SNIP_SRC - (T.SNIP - BSHOT.snipAt);

export const CSHOT = {
  // C：羊毛捻成纱（微距）0–2.6 / 织机（蓝经线）2.7–6.5
  woolFrom: 0.5,
  loomAt: 12.06,
  loomFrom: 3.0,
};

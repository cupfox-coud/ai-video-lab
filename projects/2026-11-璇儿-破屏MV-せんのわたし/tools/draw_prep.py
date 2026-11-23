"""开头“起笔”素材：从 H3 镜头 C 的第一帧反推出一张可以“一笔一笔画出来”的线稿
用法：python tools/draw_prep.py        （在 08_破屏MV 目录下运行）
输出 assets/draw/：
  line.png      线稿浓度（灰度，不透明）
  time.png      每个线稿像素被画出的时刻：R*256+G = 秒 × 1000（不透明，避免预乘损失精度）
  pen.json      笔尖路径：每一笔 [起始秒, 结束秒, [[x, y, 秒], ...]]（坐标为 0–1）
  labels.png    上色分区（半分辨率，R = 分区号 × 30）
  fill.json     分区：调色板、点击位置、面积；按填色顺序排列
  preview.jpg   检查图
画法：XDoG 风格的暗线 + 轮廓梯度 → 细化成骨架 → 从眼睛开始按最近邻串起每一笔，
      每笔内部按测地距离生长；笔速随时间加快（前段慢，配合微距镜头），总时长落在 0.42–5.95 秒
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage
from skimage.morphology import skeletonize
from sklearn.cluster import KMeans

SRC = 'assets/clips/C72/0001.jpg'
OUT = 'assets/draw'
T0, T1 = 0.42, 5.95
START = (0.47, 0.36)                      # 从她低垂的眼睛附近起笔
os.makedirs(OUT, exist_ok=True)

# 线稿按 2 倍分辨率提取：镜头推近（最多约 4 倍）时线条仍然细而顺，不出锯齿
SC = 2
src_im = Image.open(SRC).convert('RGB')
im = np.asarray(src_im.resize((src_im.width * SC, src_im.height * SC), Image.LANCZOS)).astype(np.float32) / 255
H, W = im.shape[:2]
gray = im @ np.array([0.299, 0.587, 0.114], np.float32)

# ---------- 线稿 ----------
g1 = ndimage.gaussian_filter(gray, 0.9 * SC)
g2 = ndimage.gaussian_filter(gray, 2.4 * SC)
dark = np.clip((g2 - g1) * 14 - 0.12, 0, 1)            # 比周围暗的细线（动画描线）
gx = ndimage.sobel(ndimage.gaussian_filter(gray, 1.2 * SC), 1); gy = ndimage.sobel(ndimage.gaussian_filter(gray, 1.2 * SC), 0)
edge = np.clip(np.hypot(gx, gy) * 3.2 * SC - 0.35, 0, 1)    # 剪影轮廓（深色背景上的外轮廓）
# 梯度只用于人物外轮廓（与深色背景交界处）；内部线条只用暗线检测，避免一条线两侧各出一条边（双线）
bg = ndimage.gaussian_filter(gray, 2 * SC) < 0.17
rim = ndimage.binary_dilation(bg, iterations=3 * SC) & ndimage.binary_dilation(~bg, iterations=3 * SC)
line = np.maximum(dark, edge * 0.7 * ndimage.gaussian_filter(rim.astype(np.float32), SC))
line = ndimage.gaussian_filter(line, 0.5 * SC)
m = line > 0.28
lab, n = ndimage.label(m, np.ones((3, 3)))
sizes = ndimage.sum(m, lab, range(1, n + 1))
m &= np.isin(lab, 1 + np.nonzero(sizes >= 40 * SC * SC)[0])
line *= ndimage.gaussian_filter(ndimage.binary_dilation(m, iterations=2 * SC).astype(np.float32), 1.0)   # 软边，不留硬锯齿

# ---------- 骨架 → 在交叉点切断，得到一条条单独的笔画 ----------
sk = skeletonize(m)
nbc = ndimage.convolve(sk.astype(np.uint8), np.ones((3, 3), np.uint8), mode='constant') - 1
junction = sk & (nbc >= 3)
seg = sk & ~ndimage.binary_dilation(junction, np.ones((3, 3)))
slab, sn = ndimage.label(seg, np.ones((3, 3)))
NB = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
segs = []
for ci, sl in enumerate(ndimage.find_objects(slab), start=1):
    ys, xs = np.nonzero(slab[sl] == ci)
    if len(ys) < 6 * SC: continue
    S = set(zip((ys + sl[0].start).tolist(), (xs + sl[1].start).tolist()))
    ends = [p for p in S if sum((p[0] + dy, p[1] + dx) in S for dy, dx in NB) == 1]
    p = ends[0] if ends else next(iter(S))
    path, seen = [p], {p}
    while True:                                          # 沿单链走到头
        nx = [(p[0] + dy, p[1] + dx) for dy, dx in NB if (p[0] + dy, p[1] + dx) in S and (p[0] + dy, p[1] + dx) not in seen]
        if not nx: break
        p = min(nx, key=lambda r: abs(r[0] - path[-1][0]) + abs(r[1] - path[-1][1])); path.append(p); seen.add(p)
    rest = [q for q in S if q not in seen]               # 极少数没走到的点（环、毛刺）并入最近的路径点
    segs.append((path, rest))

pen = (START[1] * H, START[0] * W)
order, todo = [], list(range(len(segs)))
E = np.array([[segs[i][0][0][0], segs[i][0][0][1], segs[i][0][-1][0], segs[i][0][-1][1]] for i in range(len(segs))], np.float32)
alive = np.ones(len(segs), bool)
for _ in range(len(segs)):
    d0 = np.hypot(E[:, 0] - pen[0], E[:, 1] - pen[1]); d1 = np.hypot(E[:, 2] - pen[0], E[:, 3] - pen[1])
    d = np.where(alive, np.minimum(d0, d1), np.inf)
    i = int(np.argmin(d)); alive[i] = False
    path, rest = segs[i]
    if d1[i] < d0[i]: path = path[::-1]
    jump = (path[0][0] - pen[0], path[0][1] - pen[1])
    dist = {q: k for k, q in enumerate(path)}
    for q in rest: dist[q] = min(range(len(path)), key=lambda k: abs(path[k][0] - q[0]) + abs(path[k][1] - q[1]))
    order.append((dist, path, jump))
    pen = path[-1]

# 工作量：每笔长度 + 抬笔移动（按距离折算），换算成时间：前慢后快
work = []
acc = 0.0
for dist, path, jump in order:
    acc += 2 * SC + 0.05 * np.hypot(*jump)             # 抬笔
    L = len(path)
    work.append((acc, L)); acc += L
total = acc
tmap = np.full((H, W), np.inf, np.float32)
strokes = []
for (dist, path, _), (w0, L) in zip(order, work):
    tt = lambda d: T0 + (T1 - T0) * np.sqrt((w0 + d) / total)
    for p, d in dist.items(): tmap[p] = tt(d)
    pts = [[round(p[1] / W, 5), round(p[0] / H, 5), round(float(tt(k)), 4)] for k, p in enumerate(path) if k % 3 == 0 or k == len(path) - 1]
    strokes.append([round(float(tt(0)), 4), round(float(tt(L)), 4), pts])

# 线稿像素的时刻 = 最近骨架点的时刻
idx = ndimage.distance_transform_edt(~np.isfinite(tmap), return_indices=True)[1]
tfull = tmap[idx[0], idx[1]]
tfull[line < 0.02] = 60.0
ms = np.clip(np.round(tfull * 1000), 0, 65535).astype(np.uint32)
Image.fromarray(np.dstack([(ms >> 8), (ms & 255), np.zeros_like(ms)]).astype(np.uint8), 'RGB').save(f'{OUT}/time.png')
Image.fromarray((np.clip(line, 0, 1) * 255).astype(np.uint8), 'L').save(f'{OUT}/line.png')
json.dump({'w': W, 'h': H, 't0': T0, 't1': T1, 'strokes': strokes}, open(f'{OUT}/pen.json', 'w'), separators=(',', ':'))

# ---------- 上色分区（半分辨率） ----------
h2, w2 = H // (2 * SC), W // (2 * SC)
small = np.asarray(Image.open(SRC).convert('RGB').resize((w2, h2), Image.LANCZOS)).astype(np.float32) / 255
flat = ndimage.median_filter(small, size=(7, 7, 1))
K = 7
km = KMeans(K, n_init=4, random_state=3).fit(flat.reshape(-1, 3))
lab2 = km.labels_.reshape(h2, w2)
corner = np.bincount(np.concatenate([lab2[:20, :20].ravel(), lab2[:20, -20:].ravel(), lab2[-20:, :20].ravel()]), minlength=K).argmax()
# 只有连到画面边缘的“背景色”才是真背景；人物轮廓里的暗部（阴影、发缝）并入最近的分区，避免填色时留下黑洞
bgc, _ = ndimage.label(lab2 == corner)
edge_ids = np.unique(np.concatenate([bgc[0], bgc[-1], bgc[:, 0], bgc[:, -1]]))
true_bg = np.isin(bgc, edge_ids[edge_ids > 0])
inner = (lab2 == corner) & ~true_bg
near = ndimage.distance_transform_edt(lab2 == corner, return_indices=True)[1]
lab2[inner] = lab2[near[0], near[1]][inner]
# 零碎小色块（< 300 像素）并入周围的大块：填色时不出现斑点
bad = np.zeros_like(lab2, bool)
for k in range(K):
    if k == corner: continue
    cl, cn = ndimage.label(lab2 == k)
    if cn: bad |= np.isin(cl, 1 + np.nonzero(ndimage.sum(lab2 == k, cl, range(1, cn + 1)) < 300)[0])
near = ndimage.distance_transform_edt(bad, return_indices=True)[1]
lab2[bad] = lab2[near[0], near[1]][bad]
areas = np.bincount(lab2.ravel(), minlength=K)
fill = []
lum = [small[lab2 == k].mean() if areas[k] else 0 for k in range(K)]
for k in sorted(range(K), key=lambda k: -lum[k]):            # 从亮到暗：头发、手套先上
    if k == corner: continue
    mk = lab2 == k
    cl, cn = ndimage.label(mk)
    big = cl == (1 + int(np.argmax(ndimage.sum(mk, cl, range(1, cn + 1)))))
    dt = ndimage.distance_transform_edt(big)
    py, px = np.unravel_index(np.argmax(dt), dt.shape)
    col = small[mk].mean(0)
    fill.append({'label': int(k), 'color': [int(c * 255) for c in col], 'click': [round(px / w2, 4), round(py / h2, 4)], 'area': int(areas[k])})
Image.fromarray((lab2 * 30).astype(np.uint8), 'L').save(f'{OUT}/labels.png')
json.dump({'w': w2, 'h': h2, 'bg': int(corner), 'regions': fill}, open(f'{OUT}/fill.json', 'w'), indent=1)

# ---------- 检查图：线稿 / 时间着色 / 分区 ----------
tv = np.where(tfull < 60, (tfull - T0) / (T1 - T0), np.nan)
tcol = np.dstack([np.nan_to_num(tv), 1 - np.nan_to_num(tv), np.full_like(tv, 0.4)]) * (line[..., None] > 0.1)
pal = np.array([r['color'] for r in fill] + [[20, 26, 25]]) / 255
lab_vis = np.zeros((h2, w2, 3)); lab_vis[lab2 == corner] = 0.08
for i, r in enumerate(fill): lab_vis[lab2 == r['label']] = pal[i]
row = [np.dstack([line] * 3)[::2 * SC, ::2 * SC], tcol[::2 * SC, ::2 * SC], lab_vis]
Image.fromarray((np.clip(np.concatenate(row, 1), 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/preview.jpg', quality=88)
print('strokes', len(strokes), 'skeleton px', int(sk.sum()), 'regions', [(r['label'], r['area']) for r in fill])

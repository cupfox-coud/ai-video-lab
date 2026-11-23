"""把一张立绘拆成严格对齐的绘画图层：线稿 / 平涂 / 阴影 / 高光
用法：python tools/decompose.py assets/char/reach.png assets/layers/reach
输出：<前缀>_line.png  <前缀>_flat.png  <前缀>_shade.png  <前缀>_light.png  <前缀>_check.png
所有图层都从同一张图计算，因此逐像素对齐；平涂 + 阴影 + 高光 + 线稿 ≈ 原图
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
from sklearn.cluster import KMeans

src, out = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(src).convert('RGBA')).astype(np.float32) / 255.0
rgb, A = im[..., :3], im[..., 3]
H, W = A.shape
body = A > 0.5
L = rgb @ np.array([0.299, 0.587, 0.114], np.float32)

# ---- 线稿：比邻域明显更暗的细线（高斯差）+ 绝对暗部 ----
blur = ndimage.gaussian_filter(L, 3.0)
dog = blur - L
line = np.clip((dog - 0.04) / 0.10, 0, 1)
line = np.maximum(line, np.clip((0.22 - L) / 0.12, 0, 1))
line *= body
line = ndimage.gaussian_filter(line, 0.5)
line = np.clip(line * 1.15, 0, 1)

# ---- 平涂：在 Lab 近似空间做颜色聚类，每类取中位色 ----
def to_lab(c):
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]], np.float32)
    xyz = c @ M.T / np.array([0.9505, 1.0, 1.089], np.float32)
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)

# 去掉线稿与极暗像素后再聚类，避免线条污染色块
smooth = ndimage.median_filter(rgb, size=(5, 5, 1))
lab = to_lab(smooth)
mask = body & (line < 0.3)
feat = lab[mask] * np.array([0.6, 1.0, 1.0], np.float32)   # 亮度权重降低：同一色块的明暗归为一类
K = 9
km = KMeans(n_clusters=K, n_init=4, random_state=7).fit(feat[:: max(1, len(feat) // 60000)])
lab_all = lab * np.array([0.6, 1.0, 1.0], np.float32)
lab_flat = lab_all.reshape(-1, 3)
lbl = km.predict(lab_flat).reshape(H, W)
lbl = ndimage.median_filter(lbl, size=7)          # 区域内去碎斑
flat = np.zeros_like(rgb)
for k in range(K):
    sel = (lbl == k) & mask
    if sel.sum() == 0:
        continue
    # 中位色偏亮一点：平涂代表“底色”，暗部交给阴影层
    col = np.percentile(rgb[sel], 62, axis=0)
    flat[lbl == k] = col
flat *= body[..., None]

# ---- 阴影 / 高光：原图相对平涂的明暗残差 ----
d = (rgb - flat).mean(-1)
shade = np.clip(-d * 2.2, 0, 1) * body * (1 - line)
light = np.clip(d * 2.6, 0, 1) * body * (1 - line)
shade = ndimage.gaussian_filter(shade, 0.8)
light = ndimage.gaussian_filter(light, 0.8)

def save(arr_rgb, alpha, name):
    o = np.concatenate([np.clip(arr_rgb, 0, 1), np.clip(alpha, 0, 1)[..., None]], -1)
    Image.fromarray((o * 255 + 0.5).astype(np.uint8), 'RGBA').save(f'{out}_{name}.png', optimize=True)

edgeA = ndimage.gaussian_filter(A, 0.6)
save(np.zeros_like(rgb) + np.array([0.13, 0.10, 0.11]), line * edgeA, 'line')
save(flat, A, 'flat')
save(np.zeros_like(rgb) + np.array([0.24, 0.16, 0.22]), shade * 0.85 * edgeA, 'shade')   # 冷紫灰阴影
save(np.ones_like(rgb) * np.array([1.0, 0.97, 0.93]), light * 0.9 * edgeA, 'light')

# 复合检查：平涂 → 阴影（正常叠加）→ 高光（滤色）→ 线稿
c = flat.copy()
sa = (shade * 0.85)[..., None]; c = c * (1 - sa) + np.array([0.24, 0.16, 0.22]) * sa
la = (light * 0.9)[..., None]; c = 1 - (1 - c) * (1 - la * np.array([1.0, 0.97, 0.93]))
lnA = line[..., None]; c = c * (1 - lnA) + np.array([0.13, 0.10, 0.11]) * lnA
err = np.abs(c - rgb)[body].mean()
chk = np.concatenate([rgb, c], 1)
bg = np.concatenate([A, A], 1)[..., None]
chk = chk * bg + (1 - bg) * np.array([0.13, 0.17, 0.16])
Image.fromarray((np.clip(chk, 0, 1) * 255).astype(np.uint8)).save(f'{out}_check.png')
print('mean abs error', round(float(err), 4), 'clusters', K)

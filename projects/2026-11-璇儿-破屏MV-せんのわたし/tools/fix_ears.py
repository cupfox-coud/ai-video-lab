"""去掉“第四只耳朵”：部分 H3 帧里，她头顶侧面多出一块深色的圆耳朵（与两侧的兽耳并存）。
做法：在抠像图（RGBA）里找“深色、成团、贴着透明外缘、位于人物上半部”的连通块，把它的 alpha 清零；
对 a0 派生的线稿，擦掉落在该块里、且不在头发上的线。原图先备份到 assets/_ears_backup/。
用法：python tools/fix_ears.py
"""
import os, glob, shutil
import numpy as np
from PIL import Image
from scipy import ndimage

def blob_mask(rgba):
    a = rgba[..., 3] > 128
    if a.sum() < 100: return None
    rgb = rgba[..., :3].astype(np.int32)
    dark = (rgb.max(-1) < 75) & a
    dark = ndimage.binary_opening(dark, structure=np.ones((5, 5)), iterations=1)
    outside = ndimage.binary_dilation(~a, iterations=10)
    lab, n = ndimage.label(dark)
    if not n: return None
    ys, xs = np.nonzero(a); y0, y1 = ys.min(), ys.max(); h = y1 - y0
    keep = np.zeros_like(a)
    for i in range(1, n + 1):
        m = lab == i; area = m.sum()
        if area < max(150, a.sum() * 0.002) or area > a.sum() * 0.06: continue
        if not (m & outside).any(): continue
        cy = np.nonzero(m)[0].mean()
        if cy > y0 + 0.34 * h: continue                             # 只在头顶一带（眼睛以上）
        yy, xx = np.nonzero(m); bh, bw = np.ptp(yy) + 1, np.ptp(xx) + 1
        if area / (bh * bw) < 0.38: continue                       # 要成团（圆耳），不要细长的发丝线
        keep |= m
    return keep if keep.any() else None

def fix(path, bak):
    im = Image.open(path).convert('RGBA'); arr = np.array(im)
    m = blob_mask(arr)
    if m is None: return None
    os.makedirs(os.path.dirname(bak), exist_ok=True)
    if not os.path.exists(bak): shutil.copy2(path, bak)
    m2 = ndimage.binary_dilation(m, iterations=2)
    arr[..., 3][m2] = 0
    Image.fromarray(arr).save(path)
    return m

report = {}
# 1) 镜头 A 抠像帧、S3 剪影、E 抠像（大小两套）
for pat in ['assets/clips/A72k/*.png', 'assets/worlds/fig_*.png', 'assets/clips/Ek/*.png']:
    n = 0
    for p in sorted(glob.glob(pat)):
        if fix(p, os.path.join('assets/_ears_backup', p.replace('assets/', ''))) is not None: n += 1
    report[pat] = n
nE = 0
for p in sorted(glob.glob('assets/clips/Ef/*.webp')):
    im = Image.open(p).convert('RGBA'); arr = np.array(im); m = blob_mask(arr)
    if m is None: continue
    bak = os.path.join('assets/_ears_backup', p.replace('assets/', ''))
    os.makedirs(os.path.dirname(bak), exist_ok=True)
    if not os.path.exists(bak): shutil.copy2(p, bak)
    arr[..., 3][ndimage.binary_dilation(m, iterations=2)] = 0
    Image.fromarray(arr).save(p, quality=92, method=4); nE += 1
report['Ef'] = nE
# 2) a0 与它的线稿：先在 a0 里找到那块，再擦掉线稿里落在块内、且不在头发上的线
a0p = 'assets/layers/a0.png'
a0 = np.array(Image.open(a0p).convert('RGBA'))
m = blob_mask(a0)
if m is not None:
    hair = (a0[..., 3] > 128) & ~ndimage.binary_dilation(m, iterations=1)
    zone = ndimage.binary_dilation(m, iterations=7) & ~ndimage.binary_erosion(hair, iterations=1)
    for p in glob.glob('assets/layers/a0*.png'):
        bak = os.path.join('assets/_ears_backup', p.replace('assets/', ''))
        os.makedirs(os.path.dirname(bak), exist_ok=True)
        if not os.path.exists(bak): shutil.copy2(p, bak)
        arr = np.array(Image.open(p).convert('RGBA'))
        if arr.shape[:2] != zone.shape: continue
        if p.endswith('a0.png') or p.endswith('a0_flat.png') or p.endswith('a0_shade.png') or p.endswith('a0_light.png'):
            arr[..., 3][ndimage.binary_dilation(m, iterations=2)] = 0
        else:
            arr[..., 3][zone] = 0
        Image.fromarray(arr).save(p)
    report['a0 layers'] = int(m.sum())
print(report)

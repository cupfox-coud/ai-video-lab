"""S5 的线稿素材（与开头“起笔”同一种骨白线条）
用法：python tools/lineart_prep.py
  1. 镜头 E 抠像帧 → 她的线稿小人（416×232，透明底）：assets/clips/El/0001..0124.png
  2. 16 张世界图 → 世界线稿（宽 1400，透明底）：assets/worlds_line/<名>.png
线条：比周围暗的细线（XDoG 风格）+ 剪影外轮廓；颜色骨白 #EEE4D9，浓度写进 alpha
"""
import os, glob
import numpy as np
from PIL import Image
from scipy import ndimage
BONE = np.array([238, 228, 217], np.float32)

def lines(gray, s1, s2, k, thr, alpha=None):
    g1 = ndimage.gaussian_filter(gray, s1); g2 = ndimage.gaussian_filter(gray, s2)
    d = np.clip((g2 - g1) * k - thr, 0, 1)
    if alpha is not None:                                     # 剪影外轮廓
        a = ndimage.gaussian_filter(alpha, 0.8)
        rim = np.clip(np.hypot(ndimage.sobel(a, 0), ndimage.sobel(a, 1)) * 1.6, 0, 1)
        d = np.maximum(d, rim) * (ndimage.binary_dilation(alpha > 0.3, iterations=2))
    return ndimage.gaussian_filter(d, 0.6)

def save(alpha, path):
    rgba = np.dstack([np.broadcast_to(BONE, alpha.shape + (3,)), np.clip(alpha, 0, 1) * 255]).astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(path)

os.makedirs('assets/clips/El', exist_ok=True)
for f in sorted(glob.glob('assets/clips/Ek/*.png')) if not os.environ.get('WORLDS_ONLY') else []:
    im = np.asarray(Image.open(f).convert('RGBA')).astype(np.float32) / 255
    a = im[..., 3]; gray = im[..., :3] @ np.array([0.299, 0.587, 0.114], np.float32)
    save(lines(gray, 0.6, 1.6, 9, 0.06, a) * 1.2, os.path.join('assets/clips/El', os.path.basename(f)))
os.makedirs('assets/worlds_line', exist_ok=True)
for f in sorted(glob.glob('assets/worlds/*.png')):
    name = os.path.basename(f)
    if name.startswith('fig_'): continue
    im = Image.open(f).convert('RGB'); im = im.resize((1400, round(1400 * im.height / im.width)), Image.LANCZOS)
    gray = np.asarray(im).astype(np.float32) @ np.array([0.299, 0.587, 0.114], np.float32) / 255
    d = lines(gray, 0.9, 2.6, 7, 0.04)
    d = d / max(1e-3, np.percentile(d[d > 0.02], 97)) if (d > 0.02).any() else d   # 每张图按自身线条浓度拉伸：淡的图也看得清
    save(d * 0.95, os.path.join('assets/worlds_line', name))
print('ok')

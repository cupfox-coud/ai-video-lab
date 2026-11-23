"""镜头 E 逐帧抠像（深色纯底，按与背景色的距离抠），输出 416×232 的透明底 PNG，供“千个我”的小窗使用
用法：python tools/key_e.py      输出 assets/clips/Ek/0001..0124.png
整段用同一个背景色（首帧四角中值），不逐帧裁切：人物在画面里的位置保持连贯
"""
import os, glob
import numpy as np
from PIL import Image
from scipy import ndimage
src = sorted(glob.glob('assets/clips/E/*.jpg'))
os.makedirs('assets/clips/Ek', exist_ok=True)
im0 = np.asarray(Image.open(src[0]).convert('RGB')).astype(np.float32) / 255
bg = np.median(np.concatenate([im0[:40, :40].reshape(-1, 3), im0[:40, -40:].reshape(-1, 3), im0[-40:, :40].reshape(-1, 3), im0[-40:, -40:].reshape(-1, 3)]), 0)
for f in src:
    im = np.asarray(Image.open(f).convert('RGB')).astype(np.float32) / 255
    d = np.linalg.norm(ndimage.gaussian_filter(im, (1.5, 1.5, 0)) - bg, axis=-1)
    m = ndimage.binary_opening(d > 0.11, iterations=2)
    lab, n = ndimage.label(m)
    if n:
        sizes = ndimage.sum(m, lab, range(1, n + 1))
        m = np.isin(lab, 1 + np.nonzero(sizes > sizes.max() * 0.08)[0])     # 主体 + 甩开的袖子、缎带
    m = ndimage.binary_fill_holes(ndimage.binary_closing(m, iterations=4))
    a = ndimage.gaussian_filter(m.astype(np.float32), 1.2)
    out = Image.fromarray((np.dstack([im, a]) * 255).astype(np.uint8), 'RGBA').resize((416, 232), Image.LANCZOS)
    out.save(os.path.join('assets/clips/Ek', os.path.basename(f).replace('.jpg', '.png')))
print('done', len(src))

"""镜头 E 全分辨率抠像（S5 主角用）：与 key_e.py 同一套抠法，输出 1664×928 透明底 WebP
用法：python tools/key_e_full.py      输出 assets/clips/Ef/0001..0124.webp
"""
import os, glob
import numpy as np
from PIL import Image
from scipy import ndimage
src = sorted(glob.glob('assets/clips/E/*.jpg'))
os.makedirs('assets/clips/Ef', exist_ok=True)
im0 = np.asarray(Image.open(src[0]).convert('RGB')).astype(np.float32) / 255
bg = np.median(np.concatenate([im0[:40, :40].reshape(-1, 3), im0[:40, -40:].reshape(-1, 3), im0[-40:, :40].reshape(-1, 3), im0[-40:, -40:].reshape(-1, 3)]), 0)
for f in src:
    im = np.asarray(Image.open(f).convert('RGB')).astype(np.float32) / 255
    d = np.linalg.norm(ndimage.gaussian_filter(im, (1.5, 1.5, 0)) - bg, axis=-1)
    m = ndimage.binary_opening(d > 0.11, iterations=2)
    lab, n = ndimage.label(m)
    if n:
        sizes = ndimage.sum(m, lab, range(1, n + 1))
        m = np.isin(lab, 1 + np.nonzero(sizes > sizes.max() * 0.08)[0])
    m = ndimage.binary_fill_holes(ndimage.binary_closing(m, iterations=4))
    m = ndimage.binary_erosion(m, iterations=1)                        # 收掉一圈背景色的毛边
    a = ndimage.gaussian_filter(m.astype(np.float32), 1.0)
    # 边缘去溢色：半透明处把背景色从颜色里减掉
    aa = np.clip(a, 1e-3, 1)[..., None]
    rgb = np.clip((im - (1 - aa) * bg) / aa, 0, 1)
    rgb = np.where(a[..., None] > 0.98, im, rgb)
    out = Image.fromarray((np.dstack([rgb, a]) * 255).astype(np.uint8), 'RGBA')
    out.save(os.path.join('assets/clips/Ef', os.path.basename(f).replace('.jpg', '.webp')), quality=92, method=4)
print('done', len(src))

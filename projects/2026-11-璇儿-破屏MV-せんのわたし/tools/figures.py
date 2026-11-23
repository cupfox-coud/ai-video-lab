"""“千个我”的小人：从 H3 镜头 E 的几帧里抠出她（深色纯底，按与背景色的距离抠），下沿渐隐（像站在雪、雾、草里）
用法：python tools/figures.py     输出 assets/worlds/fig_0..N.png（RGBA，高 420）
"""
import numpy as np
from PIL import Image
from scipy import ndimage
FRAMES = [1, 20, 34, 60, 124]
for k, f in enumerate(FRAMES):
    im = np.asarray(Image.open(f'assets/clips/E/{f:04d}.jpg').convert('RGB')).astype(np.float32) / 255
    H, W = im.shape[:2]
    corners = np.concatenate([im[:40, :40].reshape(-1, 3), im[:40, -40:].reshape(-1, 3), im[-40:, :40].reshape(-1, 3), im[-40:, -40:].reshape(-1, 3)])
    bg = np.median(corners, 0)
    d = np.linalg.norm(ndimage.gaussian_filter(im, (1.5, 1.5, 0)) - bg, axis=-1)
    m = d > 0.11
    m = ndimage.binary_opening(m, iterations=2)
    lab, n = ndimage.label(m)
    m = lab == (1 + int(np.argmax(ndimage.sum(m, lab, range(1, n + 1)))))
    m = ndimage.binary_fill_holes(ndimage.binary_closing(m, iterations=4))
    a = ndimage.gaussian_filter(m.astype(np.float32), 1.2)
    ys, xs = np.nonzero(m)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    a = a[y0:y1, x0:x1]; rgb = im[y0:y1, x0:x1]
    h = a.shape[0]
    fade = np.clip((np.arange(h) / h - 0.72) / 0.28, 0, 1)[:, None]         # 下沿 28% 渐隐
    a = a * (1 - fade)
    out = Image.fromarray((np.dstack([rgb, a]) * 255).astype(np.uint8), 'RGBA')
    out = out.resize((round(out.width * 420 / out.height), 420), Image.LANCZOS)
    out.save(f'assets/worlds/fig_{k}.png')
    print(k, f, out.size)

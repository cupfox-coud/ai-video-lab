"""蓝幕抠像：GPT Image 生成的纯蓝底立绘 → 带透明通道的 PNG
用法：python tools/key.py 输入.png 输出.png
- 色度差 (B - max(R,G)) 估计背景程度，软阈值得到 alpha
- 蓝色溢出抑制：边缘像素的 B 压回到 max(R,G) 附近，避免白发、白边泛蓝
- 只保留与主体相连的最大连通区域，去掉零散噪点
"""
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

src, dst = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32) / 255.0
r, g, b = im[..., 0], im[..., 1], im[..., 2]
chroma = b - np.maximum(r, g)
# 背景蓝：chroma 约 0.8~1.0；主体：chroma < 0.1。中间软过渡
alpha = 1.0 - np.clip((chroma - 0.12) / (0.45 - 0.12), 0, 1)

# 最大连通主体
solid = alpha > 0.5
lab, n = ndimage.label(solid)
if n > 1:
    sizes = ndimage.sum(solid, lab, range(1, n + 1))
    keep = lab == (1 + int(np.argmax(sizes)))
    keep = ndimage.binary_dilation(keep, iterations=3)
    alpha = alpha * keep

# 去溢色：在半透明与边缘区域把蓝色压回
spill = np.clip(b - np.maximum(r, g), 0, None)
edge = 1.0 - alpha
b2 = b - spill * np.clip(0.35 + edge, 0, 1)
out = np.stack([r, g, b2, alpha], -1)
# 半透明像素的颜色反预乘：背景是纯蓝 (0,0,1)，C = a*F + (1-a)*B → F = (C - (1-a)B)/a
a = np.clip(alpha, 1e-3, 1)[..., None]
bg = np.array([0, 0, 1.0], np.float32)
fg = (im - (1 - a) * bg) / a
fg = np.clip(fg, 0, 1)
fg[..., 2] = np.minimum(fg[..., 2], np.maximum(fg[..., 0], fg[..., 1]) + 0.08)  # 再压一次蓝
mask = alpha > 0.995
fg[mask] = out[..., :3][mask]
rgba = np.concatenate([fg, alpha[..., None]], -1)
img = Image.fromarray((rgba * 255 + 0.5).astype(np.uint8), 'RGBA')
# alpha 轻微收边，消除 1px 蓝边
A = img.getchannel('A').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
img.putalpha(A)
bbox = img.getbbox()
img = img.crop(bbox)
img.save(dst, optimize=True)
print(dst, img.size, 'bbox', bbox)

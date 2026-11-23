"""从 H3 镜头 B 的每一帧抠出手掌（伸出屏幕的那只手）
用法：python tools/key_hand.py 输入目录 输出目录 起始帧 结束帧
- 肤色范围（色相 5–38°，中低饱和，较亮）得到候选
- 只保留与掌心种子点相连的连通区域（排除脸、脖子）
- 形态学闭合补洞，边缘羽化
"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage

src, dst, f0, f1 = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
os.makedirs(dst, exist_ok=True)
SEED = (582, 557)          # 撞击帧掌心（帧坐标）
ZONE_FRAME = 70            # 手形最干净的一帧：其轮廓外扩 25px 作为每帧的“手部区域”（排除脸与雾气）
ZONE, ZONE_SAVE = None, []

def run(frames):
  global prev_c
  prev_c = SEED
  for i in frames:
      im = np.asarray(Image.open(os.path.join(src, f'{i:04d}.jpg')).convert('RGB')).astype(np.float32) / 255
      r, g, b = im[..., 0], im[..., 1], im[..., 2]
      mx, mn = im.max(-1), im.min(-1)
      v = mx; s = (mx - mn) / (mx + 1e-6)
      h = np.zeros_like(mx)
      m = mx == r; h[m] = ((g - b)[m] / (mx - mn + 1e-6)[m]) % 6
      m = mx == g; h[m] = ((b - r)[m] / (mx - mn + 1e-6)[m]) + 2
      m = mx == b; h[m] = ((r - g)[m] / (mx - mn + 1e-6)[m]) + 4
      hue = h * 60
      skin = (hue > 5) & (hue < 38) & (s > 0.1) & (s < 0.62) & (v > 0.38)
      skin = ndimage.binary_closing(skin, iterations=3)
      if ZONE is not None: skin &= ZONE
      lab, n = ndimage.label(skin)
      # 种子：上一帧手的质心（手在后续帧里几乎不动），落空时在附近搜索
      sx, sy = prev_c
      k = lab[int(sy), int(sx)]
      if k == 0:
          win = lab[max(0, int(sy) - 60):int(sy) + 60, max(0, int(sx) - 60):int(sx) + 60]
          vals, cnt = np.unique(win[win > 0], return_counts=True)
          k = vals[np.argmax(cnt)] if len(vals) else 0
      hand = lab == k if k else np.zeros_like(skin)
      # 手只在画面左侧：截断到 x < 62% 宽度，去掉误连的脸
      W = hand.shape[1]
      hand[:, int(W * 0.62):] = False
      hand = ndimage.binary_opening(hand, iterations=2)
      lab2, n2 = ndimage.label(hand)
      if n2 > 1:
          sizes = ndimage.sum(hand, lab2, range(1, n2 + 1))
          hand = lab2 == (1 + int(np.argmax(sizes)))
      ys, xs = np.nonzero(hand)
      if len(xs): prev_c = (xs.mean(), ys.mean())
      hand = ndimage.binary_closing(hand, iterations=6)
      # 只填小洞（掌纹、阴影造成的空洞），指缝间的大空隙保留
      holes = ndimage.binary_fill_holes(hand) & ~hand
      hl, hn = ndimage.label(holes)
      if hn:
          hs = ndimage.sum(holes, hl, range(1, hn + 1))
          hand |= np.isin(hl, 1 + np.nonzero(hs < 6000)[0])
      sm = ndimage.gaussian_filter(hand.astype(np.float32), 3.0) > 0.5     # 平滑轮廓，去锯齿
      a = ndimage.gaussian_filter(sm.astype(np.float32), 1.2)
      if i == ZONE_FRAME and ZONE is None: ZONE_SAVE.append(sm)
      out = np.concatenate([im, a[..., None]], -1)
      Image.fromarray((out * 255 + .5).astype(np.uint8), 'RGBA').save(os.path.join(dst, f'{i:04d}.png'), compress_level=1)
run([ZONE_FRAME])
ZONE = ndimage.binary_dilation(ZONE_SAVE[0], iterations=25)
run(range(f0, f1 + 1))
print('done', f0, f1, 'last centroid', [round(c) for c in prev_c])

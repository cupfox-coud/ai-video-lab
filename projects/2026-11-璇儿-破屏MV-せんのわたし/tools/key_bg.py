"""纯色背景抠像（H3 帧用）：从画面四边按颜色相近做连通填充，得到背景区域；保留角色深色描边
用法：python tools/key_bg.py 输入.jpg 输出.png"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32) / 255
H, W, _ = im.shape
border = np.concatenate([im[0], im[-1], im[:, 0], im[:, -1]])
bg = np.median(border, 0)
d = np.sqrt(((im - bg) ** 2).sum(-1))
near = d < 0.075
lab, n = ndimage.label(near)
edge_labels = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
bgmask = np.isin(lab, edge_labels[edge_labels > 0])
bgmask = ndimage.binary_opening(bgmask, iterations=1)
alpha = 1 - ndimage.gaussian_filter(bgmask.astype(np.float32), 1.0)
alpha = np.clip((alpha - 0.15) / 0.7, 0, 1)
out = np.concatenate([im, alpha[..., None]], -1)
Image.fromarray((out * 255 + .5).astype(np.uint8), 'RGBA').save(sys.argv[2])
print(sys.argv[2], 'bg', np.round(bg * 255).astype(int).tolist())

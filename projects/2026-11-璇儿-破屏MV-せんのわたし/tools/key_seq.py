"""批量抠像：H3 帧序列（纯色背景）→ 带透明通道 PNG。用法：python tools/key_seq.py 输入目录 输出目录"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage
from concurrent.futures import ProcessPoolExecutor
src, dst = sys.argv[1], sys.argv[2]
def key(name):
    im = np.asarray(Image.open(os.path.join(src, name)).convert('RGB')).astype(np.float32) / 255
    border = np.concatenate([im[0], im[-1], im[:, 0], im[:, -1]])
    bg = np.median(border, 0)
    near = np.sqrt(((im - bg) ** 2).sum(-1)) < 0.075
    lab, _ = ndimage.label(near)
    el = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    m = ndimage.binary_opening(np.isin(lab, el[el > 0]), iterations=1)
    a = np.clip(((1 - ndimage.gaussian_filter(m.astype(np.float32), 1.0)) - 0.15) / 0.7, 0, 1)
    Image.fromarray((np.concatenate([im, a[..., None]], -1) * 255 + .5).astype(np.uint8), 'RGBA').save(os.path.join(dst, name.replace('.jpg', '.png')), compress_level=1)
    return name
if __name__ == '__main__':
    names = sorted(f for f in os.listdir(src) if f.endswith('.jpg'))
    with ProcessPoolExecutor(8) as ex:
        for i, n in enumerate(ex.map(key, names)):
            if i % 60 == 0: print(i, n, flush=True)
    print('done', len(names))

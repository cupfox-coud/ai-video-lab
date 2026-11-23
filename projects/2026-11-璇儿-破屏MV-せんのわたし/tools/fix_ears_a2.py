"""镜头 A 第二遍：抬头时那块多余的深色耳朵滑到头部左侧、侧耳后面，第一遍（只找头顶）漏掉了。
在头部左半边、耳朵高度以上、紧贴外缘处找深色成团的块，清掉 alpha（原图已在第一遍备份）。
"""
import glob, os, shutil
import numpy as np
from PIL import Image
from scipy import ndimage
n = 0
for p in sorted(glob.glob('assets/clips/A72k/*.png')):
    arr = np.array(Image.open(p).convert('RGBA')); a = arr[..., 3] > 128
    rgb = arr[..., :3].astype(int)
    dark = ndimage.binary_opening((rgb.max(-1) < 80) & a, structure=np.ones((4, 4)))
    outside = ndimage.binary_dilation(~a, iterations=14)
    lab, k = ndimage.label(dark)
    ys, xs = np.nonzero(a); y0, h = ys.min(), np.ptp(ys); cx0 = xs.mean()
    kill = np.zeros_like(a)
    for i in range(1, k + 1):
        m = lab == i; ar = m.sum()
        if ar < 300 or ar > a.sum() * 0.05 or not (m & outside).any(): continue
        yy, xx = np.nonzero(m)
        if yy.mean() > y0 + 0.62 * h or xx.mean() > cx0: continue
        if ar / ((np.ptp(yy) + 1) * (np.ptp(xx) + 1)) < 0.28: continue
        kill |= m
    if kill.any():
        bak = os.path.join('assets/_ears_backup', p.replace('assets/', ''))
        os.makedirs(os.path.dirname(bak), exist_ok=True)
        if not os.path.exists(bak): shutil.copy2(p, bak)
        arr[..., 3][ndimage.binary_dilation(kill, iterations=2)] = 0
        Image.fromarray(arr).save(p); n += 1
print('A72k second pass fixed', n)

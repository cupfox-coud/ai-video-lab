"""把型号插图转成铅笔分镜草图（减淡混合 + 斜线排线纹理），给 MiniMax 开场 02 分镜段。
输出 06_美术资产/09_开场_MiniMax/gen/board_{1..4}.png（960×540，白底灰度）
  D:\\App\\Conda\\python.exe 07_视频工程/sound/minimax/make_sketch.py"""
import os, cv2, numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SRC = os.path.join(ROOT, '06_美术资产', '05_型号插图', '10_MiniMax', '候选')
DST = os.path.join(ROOT, '06_美术资产', '09_开场_MiniMax', 'gen')
# (源图, 裁切中心 x,y（0..1）, 裁切宽占比)：海螺特写 / 码头录音笔 / 胶片环绕行走 / 举场记板
JOBS = [('m3-02.png', .56, .26, .42), ('m3-01.png', .5, .45, .9), ('m3-1-flash-02.png', .55, .5, .8), ('m3-1-flash-01.png', .45, .4, .75)]
rng = np.random.default_rng(7)
for i, (f, cx, cy, cw) in enumerate(JOBS, 1):
    im = cv2.imdecode(np.fromfile(os.path.join(SRC, f), np.uint8), cv2.IMREAD_COLOR)  # 中文路径
    H, W = im.shape[:2]
    w = int(W * cw); h = int(w * 9 / 16)
    x0 = int(np.clip(cx * W - w / 2, 0, W - w)); y0 = int(np.clip(cy * H - h / 2, 0, H - h))
    im = cv2.resize(im[y0:y0 + h, x0:x0 + w], (960, 540), interpolation=cv2.INTER_AREA)
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
    g = cv2.equalizeHist(g.astype(np.uint8)).astype(np.float32)
    inv = cv2.GaussianBlur(255 - g, (0, 0), 6)
    sk = np.clip(g * 255 / np.maximum(1, 255 - inv), 0, 255)
    edges = cv2.Canny(cv2.GaussianBlur(g.astype(np.uint8), (0, 0), 1.6), 40, 110)
    sk = np.minimum(sk, 255 - cv2.GaussianBlur(edges.astype(np.float32), (0, 0), 0.8) * 0.55)
    # 排线：暗部叠 45° 斜线
    yy, xx = np.mgrid[0:540, 0:960]
    hatch = ((xx + yy) % 7 < 1).astype(np.float32)
    dark = np.clip((170 - g) / 170, 0, 1)
    sk = sk - hatch * dark * 70
    sk = np.clip(sk * 1.04 + rng.normal(0, 4, sk.shape), 0, 255)
    sk = 255 - (255 - sk) ** 1.0 * 0.85  # 整体偏淡，像铅笔
    cv2.imencode('.png', sk.astype(np.uint8))[1].tofile(os.path.join(DST, f'board_{i}.png'))
    print('board', i, f)

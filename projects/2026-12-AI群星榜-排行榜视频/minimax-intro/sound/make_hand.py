"""手 + 铅笔抠图（C 视频 1.0 s；rembg 在本机 numba/numpy 版本冲突，改用 GrabCut）
  D:\\App\\Conda\\python.exe 07_视频工程/sound/minimax/make_hand.py"""
import os, glob, cv2, numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
G = os.path.join(ROOT, '06_美术资产', '09_开场_MiniMax', 'gen')
OUT = os.path.join(G, 'v4')
cap = cv2.VideoCapture(glob.glob(os.path.join(G, 'tk66_v4', 'C', '*.mp4'))[0]); cap.set(cv2.CAP_PROP_POS_MSEC, 1000); ok, im = cap.read()
im = im[4:1084]
cv2.imencode('.jpg', im)[1].tofile(os.path.join(OUT, 'hand_src.jpg'))
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
H, W = im.shape[:2]
# 种子：纸 = 低饱和亮；桌面 = 暗；手/袖/铅笔 = 其余（限制在右上手部区域）
paper = (hsv[..., 1] < 24) & (hsv[..., 2] > 80)
desk = hsv[..., 2] < 60
mask = np.full((H, W), cv2.GC_PR_BGD, np.uint8)
roi = np.zeros((H, W), bool); roi[0:900, 700:1920] = True
mask[roi & ~paper & ~desk] = cv2.GC_PR_FGD
mask[paper] = cv2.GC_BGD; mask[desk & ~roi] = cv2.GC_BGD
mask[:, :650] = cv2.GC_BGD
# 铅笔杆（含银色金属箍、石墨笔尖）低饱和，跟纸一样会被判成背景：沿笔杆强制前景
cv2.line(mask, (880, 290), (1572, 441), int(cv2.GC_FGD), 18)
bg = np.zeros((1, 65), np.float64); fg = np.zeros((1, 65), np.float64)
cv2.grabCut(im, mask, None, bg, fg, 6, cv2.GC_INIT_WITH_MASK)
a = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
# 只留最大连通块（手 + 袖子 + 铅笔）
n, lab, st, _ = cv2.connectedComponentsWithStats(a)
k = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); a = np.where(lab == k, 255, 0).astype(np.uint8)
a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
a = cv2.GaussianBlur(a, (0, 0), 1.0)
rgba = np.dstack([im, a])
# 袖子在原画面右下角被画框切断：往右、往下各延 700 px（复制边缘），放大后切口永远在画外；笔尖坐标不变
rgba = cv2.copyMakeBorder(rgba, 0, 700, 0, 700, cv2.BORDER_REPLICATE)
cv2.imencode('.png', rgba)[1].tofile(os.path.join(OUT, 'hand.png'))
prev = im.copy(); prev[a < 128] = (255, 0, 255)
cv2.imencode('.jpg', cv2.resize(prev, (960, 540)))[1].tofile(os.path.join(OUT, '_hand_check.jpg'))
ys, xs = np.nonzero(a > 128); print('bbox', xs.min(), ys.min(), xs.max(), ys.max())

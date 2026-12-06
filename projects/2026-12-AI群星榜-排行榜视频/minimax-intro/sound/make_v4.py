"""v4 素材（用户：开场里不能再用后面面板的图）：从 TK66 新生成的三条视频里抽帧 → 分镜铅笔稿 / 印样帧 / 手 + 铅笔抠图
  D:\\App\\Conda\\python.exe 07_视频工程/sound/minimax/make_v4.py
A：录音棚 / 打字机 / 摇臂 / 码头 / 导演椅；B：天台英雄镜头 / 影院剪影 / 场记板；C：手握铅笔（俯拍白纸）"""
import os, glob, cv2, numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
G = os.path.join(ROOT, '06_美术资产', '09_开场_MiniMax', 'gen')
V = {k: glob.glob(os.path.join(G, 'tk66_v4', k, '*.mp4'))[0] for k in 'ABC'}
OUT = os.path.join(G, 'v4'); os.makedirs(OUT, exist_ok=True)
def save(p, im): cv2.imencode(os.path.splitext(p)[1], im)[1].tofile(p)
def grab(k, t):
    cap = cv2.VideoCapture(V[k]); cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000); ok, im = cap.read(); cap.release()
    assert ok, (k, t); return im[4:1084]  # 1088 → 1080
# 印样 / 倒带用的帧（全是新镜头）
FR = {'a1': ('A', 1.0), 'a2': ('A', 3.8), 'a3': ('A', 5.5), 'a4': ('A', 7.2), 'a5': ('A', 9.0), 'b1': ('B', 2.2), 'b2': ('B', 3.3), 'b3': ('B', 9.6)}
for n, (k, t) in FR.items(): save(os.path.join(OUT, f'{n}.jpg'), grab(k, t)); print('frame', n)
# 分镜铅笔稿：录音棚（MiniMax-01 语音）/ 打字机（M1 推理）/ 摇臂指挥（M2 Agent）/ 码头海螺（M3.1-Flash）
rng = np.random.default_rng(7)
def sketch(im):
    im = cv2.resize(im, (960, 540), interpolation=cv2.INTER_AREA)
    g = cv2.equalizeHist(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)).astype(np.float32)
    inv = cv2.GaussianBlur(255 - g, (0, 0), 6)
    sk = np.clip(g * 255 / np.maximum(1, 255 - inv), 0, 255)
    edges = cv2.Canny(cv2.GaussianBlur(g.astype(np.uint8), (0, 0), 1.6), 40, 110)
    sk = np.minimum(sk, 255 - cv2.GaussianBlur(edges.astype(np.float32), (0, 0), 0.8) * 0.55)
    yy, xx = np.mgrid[0:540, 0:960]
    sk = sk - ((xx + yy) % 7 < 1) * np.clip((170 - g) / 170, 0, 1) * 70
    sk = np.clip(sk * 1.04 + rng.normal(0, 4, sk.shape), 0, 255)
    return (255 - (255 - sk) * 0.85).astype(np.uint8)
for i, n in enumerate(['a1', 'a2', 'a3', 'a4'], 1):
    save(os.path.join(OUT, f'board_{i}.png'), sketch(cv2.imdecode(np.fromfile(os.path.join(OUT, n + '.jpg'), np.uint8), 1))); print('board', i)
print('done')  # 手 + 铅笔抠图见 make_hand.py

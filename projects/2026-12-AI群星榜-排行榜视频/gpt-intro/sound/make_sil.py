"""从 Astra 首帧底图抠出她的剪影（高潮定名用）：rembg 抠图 → 纯黑 RGBA 剪影 + 白色描边层。
输出 06_美术资产/09_开场_GPT/derived/sil_astra.png、sil_astra_rim.png（1920×1080）"""
import os, numpy as np, cv2
from rembg import remove, new_session
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
G = os.path.join(ROOT, '06_美术资产', '09_开场_GPT')
im = Image.open(os.path.join(G, 'plates', 'p3_astra.png')).convert('RGB').resize((1920, 1080), Image.LANCZOS)
cut = remove(im, session=new_session('isnet-anime'), alpha_matting=False)
a = np.array(cut)[:, :, 3].astype(np.float32) / 255
a = cv2.GaussianBlur(a, (0, 0), 0.8)
a = np.clip((a - 0.35) / 0.3, 0, 1)
h, w = a.shape
sil = np.zeros((h, w, 4), np.uint8); sil[:, :, 3] = (a * 255).astype(np.uint8)
Image.fromarray(sil).save(os.path.join(G, 'derived', 'sil_astra.png'))
# 描边只描外轮廓：先闭运算填掉发丝间的小洞，再取最外层轮廓，抗锯齿画 2 px 线
m = (a > 0.5).astype(np.uint8) * 255
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25)))
cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
cs = [c for c in cs if cv2.contourArea(c) > 5000]
rim = np.zeros((h, w), np.uint8)
cv2.drawContours(rim, cs, -1, 255, 2, lineType=cv2.LINE_AA)
r = np.zeros((h, w, 4), np.uint8); r[:, :, :3] = 255; r[:, :, 3] = rim
Image.fromarray(r).save(os.path.join(G, 'derived', 'sil_astra_rim.png'))
print('ok', a.mean())

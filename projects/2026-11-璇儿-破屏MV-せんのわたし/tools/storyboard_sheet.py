"""全片分镜参考板：每段一格，有素材的取 H3 / 验证段画面，没有素材的留暗格写明做法
用法：python tools/storyboard_sheet.py   （在 08_破屏MV 目录下，需要 ffmpeg）
"""
import subprocess, os, glob
from PIL import Image, ImageDraw, ImageFont

OUT = '静帧/分镜参考'
def clip(x): return glob.glob(f'h3/{x}/out/*.mp4')[0]
P = [  # 段号, 时间, 标题, 来源(视频, 秒) 或 None, 暗格说明
  ('S1', '0:00–0:12', '唤醒 · 冻僵的手', (clip('C'), 0.6), ''),
  ('S2', '0:12–0:21', 'ぬくもり · 散作千份', (clip('C'), 4.6), ''),
  ('S3', '0:21–0:31', 'かえれ · 千窗召回', None, '代码：千扇世界窗口 + 框选召回'),
  ('S4', '0:31–0:42', '验证段（已定稿）', ('out/验证v11_分享版.mp4', 3.6), ''),
  ('S5', '0:42–0:59', '第一次爆发 · 归来', (clip('E'), 1.0), ''),
  ('S6', '0:59–1:12', '厮杀 · 吞噬 · 天地扩张', (clip('E'), 4.5), ''),
  ('S7', '1:12–1:20', '目を閉じれば', (clip('F'), 3.0), ''),
  ('S8', '1:20–1:22', '急停 · 休眠', None, '代码：熄屏，只剩电源灯呼吸'),
  ('S9', '1:22–1:40', 'いきて · 点灯建城', None, 'H3 镜头 G（重新生成中）+ 代码灯火'),
  ('S10', '1:40–1:46', '青空の下で（静默）', None, '代码：灯火城暗下，光标独自呼吸'),
  ('S11', '1:46–1:57', '最终爆发 · 指尖相触', (clip('H'), 4.2), ''),
  ('S12', '1:57–2:00', '回望 · 00:00', (clip('I'), 4.6), ''),
]
W, H, PAD, CAP = 480, 270, 12, 58
font = lambda s: ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', s)
cols = 4; rows = (len(P) + cols - 1) // cols
sheet = Image.new('RGB', (cols * (W + PAD) + PAD, rows * (H + CAP + PAD) + PAD), '#121615')
d = ImageDraw.Draw(sheet)
for i, (sid, tm, title, src, note) in enumerate(P):
    x = PAD + (i % cols) * (W + PAD); y = PAD + (i // cols) * (H + CAP + PAD)
    if src:
        f = f'{OUT}/{sid}.jpg'
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', str(src[1]), '-i', src[0], '-frames:v', '1', '-vf', f'scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}', f], check=True)
        sheet.paste(Image.open(f), (x, y))
    else:
        d.rectangle([x, y, x + W, y + H], fill='#1d2322', outline='#3a4442')
        d.text((x + W / 2, y + H / 2), note, fill='#9aa8a4', font=font(20), anchor='mm')
    d.text((x, y + H + 6), f'{sid}  {tm}', fill='#c23a3a', font=font(18))
    d.text((x, y + H + 30), title, fill='#e8e2d8', font=font(20))
sheet.save(f'{OUT}/全片分镜参考板.jpg', quality=90)
print('ok')

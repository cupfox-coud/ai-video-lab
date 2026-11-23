"""静帧拼图：python tools/tile.py 输出.jpg 列数 时间1,时间2,...（读取 out/stills/tXXX.XX.png，每格 640 宽并标注时间）"""
import sys
from PIL import Image, ImageDraw, ImageFont
out, cols, ts = sys.argv[1], int(sys.argv[2]), sys.argv[3].split(',')
W, H = 640, 360
rows = (len(ts) + cols - 1) // cols
sheet = Image.new('RGB', (cols * W, rows * H))
d = ImageDraw.Draw(sheet)
f = ImageFont.truetype('C:/Windows/Fonts/consola.ttf', 24)
for i, t in enumerate(ts):
    im = Image.open(f'out/stills/t{float(t):06.2f}.png').convert('RGB').resize((W, H), Image.LANCZOS)
    x, y = (i % cols) * W, (i // cols) * H
    sheet.paste(im, (x, y))
    d.rectangle([x, y, x + 86, y + 32], fill=(0, 0, 0))
    d.text((x + 8, y + 4), t, fill=(255, 255, 255), font=f)
sheet.save(out, quality=88)
print('ok')

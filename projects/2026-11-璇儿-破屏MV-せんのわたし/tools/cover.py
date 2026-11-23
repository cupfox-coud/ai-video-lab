"""抖音封面：41.70 秒“手拍碎屏幕”那一帧 + 裂纹延伸进标题区 + 大字钩子。输出 3:4 与 9:16 两版。
用法：python3 tools/cover.py <帧.png> <输出目录>
"""
import sys, math, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
src, outdir = sys.argv[1], sys.argv[2]
WF = '/home/zyb/Windows-Host/Windows_C/Windows/Fonts/'
F_BOLD = WF + 'msyhbd.ttc'; F_REG = WF + 'msyh.ttc'
F_MIN = 'assets/fonts/ShipporiMinchoB1-ExtraBold.ttf'
BONE = (238, 228, 217); RED = (196, 36, 64); INK = (7, 9, 9)
frame = Image.open(src).convert('RGB')

def glow_text(base, xy, text, font, fill, glow=(255, 226, 196), r=14, a=150, anchor='la', split=0):
    W, H = base.size
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.text(xy, text, font=font, fill=glow + (a,), anchor=anchor)
    base.alpha_composite(lay.filter(ImageFilter.GaussianBlur(r)))
    if split:                                                            # 一点 RGB 错位：和片中坏屏的故障感一致
        for dx, col in ((-split, (255, 40, 70, 150)), (split, (40, 220, 255, 120))):
            l2 = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(l2).text((xy[0] + dx, xy[1]), text, font=font, fill=col, anchor=anchor); base.alpha_composite(l2)
    l3 = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(l3).text(xy, text, font=font, fill=fill + (255,), anchor=anchor); base.alpha_composite(l3)

def cracks(base, cx, cy, seed, length, color=BONE, width=3, n=11, glowc=(255, 236, 220)):
    W, H = base.size; R = random.Random(seed)
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for deg in (55, 78, 100, 128, 155, 182, 208, 235):
        a = math.radians(deg) + R.uniform(-0.1, 0.1); x, y = cx, cy; pts = [(x, y)]
        L = length * R.uniform(0.45, 1.0)
        s = 0
        while s < L:
            a += R.uniform(-0.35, 0.35); st = R.uniform(18, 40); x += math.cos(a) * st; y += math.sin(a) * st; s += st; pts.append((x, y))
        d.line(pts, fill=color + (235,), width=width, joint='curve')
        if R.random() < 0.6:                                             # 分叉
            k = R.randrange(1, len(pts)); bx, by = pts[k]; b = a + R.choice([-1, 1]) * R.uniform(0.5, 1.1); q = [(bx, by)]
            for _ in range(R.randint(3, 7)): b += R.uniform(-0.4, 0.4); bx += math.cos(b) * 26; by += math.sin(b) * 26; q.append((bx, by))
            d.line(q, fill=color + (190,), width=max(1, width - 1))
    g = lay.filter(ImageFilter.GaussianBlur(7)); base.alpha_composite(g); base.alpha_composite(g); base.alpha_composite(lay)

def make(W, H, img_y, img_h, text_y, name, top_title=False):
    C = Image.new('RGBA', (W, H), INK + (255,))
    # 画面：取原帧 x 140–1440（手指到她的眼睛），等比铺满宽度
    crop = frame.crop((140, 0, 1440, 1080)); s = W / crop.width; ih = int(crop.height * s)
    im = crop.resize((W, ih), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 80, 2)).convert('RGBA')
    if img_h > ih: im = im.resize((int(W * img_h / ih), img_h), Image.LANCZOS).crop((0, 0, W, img_h))
    # 上下羽化进黑底
    mask = Image.new('L', im.size, 255); md = ImageDraw.Draw(mask)
    for y in range(140): md.line([(0, y), (W, y)], fill=int(255 * (y / 140) ** 1.2))
    for y in range(260): yy = im.size[1] - 1 - y; md.line([(0, yy), (W, yy)], fill=int(255 * (y / 260) ** 1.4))
    C.paste(im, (0, img_y), mask)
    # 暗角 + 暗红氛围
    vg = Image.new('RGBA', (W, H), (0, 0, 0, 0)); vd = ImageDraw.Draw(vg)
    for r in range(0, 60): vd.rectangle([r * 4, r * 4, W - r * 4, H - r * 4], outline=(0, 0, 0, int(3.2 * (60 - r))))
    C.alpha_composite(vg)
    red = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(red).ellipse([-W * 0.3, text_y - 160, W * 1.3, H + 300], fill=(120, 14, 34, 70)); C.alpha_composite(red.filter(ImageFilter.GaussianBlur(120)))
    # 裂纹：从掌心炸开，一路裂进下面的标题区
    px = (672 - 140) * W / 1300; py = img_y + 648 * (W / 1300) * (img_h / ih if img_h > ih else 1)
    cracks(C, px, py, 7, H * 0.46, width=2)
    # 顶部小字
    fm = ImageFont.truetype(F_REG, 28)
    d = ImageDraw.Draw(C); d.ellipse([48, 52, 66, 70], fill=RED + (255,))
    d.text((80, 61), 'AI 导演作品 · Claude Opus 5.5', font=fm, fill=BONE + (230,), anchor='lm')
    # 大字钩子
    f1 = ImageFont.truetype(F_BOLD, 150); f2 = ImageFont.truetype(F_BOLD, 66); fmin = ImageFont.truetype(F_MIN, 60); fs = ImageFont.truetype(F_REG, 30)
    glow_text(C, (56, text_y), 'AI', f1, RED, glow=(255, 80, 100), r=18, a=170, split=4)
    aw = ImageDraw.Draw(C).textlength('AI', font=f1)
    glow_text(C, (56 + aw + 18, text_y), '当导演', f1, BONE, r=16, a=120, split=3)
    glow_text(C, (60, text_y + 190), '它让她  打破了屏幕', f2, BONE, r=12, a=90)
    # 片名
    if top_title:                                                        # 竖版：片名放在顶上，大号居中
        ft = ImageFont.truetype(F_MIN, 104)
        glow_text(C, (W // 2, 190), 'せんのわたし', ft, BONE, r=16, a=110, anchor='mm')
        ImageDraw.Draw(C).rectangle([W // 2 - 170, 262, W // 2 + 170, 265], fill=RED + (255,))
        ImageDraw.Draw(C).text((W // 2, 300), '千 個 の 私  ·  璇 儿', font=ImageFont.truetype(F_REG, 28), fill=(205, 196, 186, 230), anchor='mm')
    else:
        ImageDraw.Draw(C).rectangle([60, text_y + 306, 60 + 380, text_y + 309], fill=RED + (255,))
        glow_text(C, (58, text_y + 330), 'せんのわたし', fmin, BONE, r=10, a=80)
    ImageDraw.Draw(C).text((60, text_y + (330 if top_title else 418)), '原创动画 MV ·  分镜 / 动画 / 特效 / 音效  全程 AI', font=fs, fill=(205, 196, 186, 235))
    C.convert('RGB').save(f'{outdir}/{name}.jpg', quality=95)
    C.convert('RGB').save(f'{outdir}/{name}.png')

make(1080, 1440, 90, 900, 860, '封面_3x4')
make(1080, 1920, 360, 900, 1215, '封面_9x16', top_title=True)
print('ok')

def make_land(W=1440, H=1080, name='封面_4x3'):
    """4:3 横版：画面铺满（手指到她的眼睛都在），文字压在左下的暗部"""
    C = Image.new('RGBA', (W, H), INK + (255,))
    crop = frame.crop((110, 0, 1550, 1080)).resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 70, 2)).convert('RGBA')
    C.alpha_composite(crop)
    # 底部与左侧压暗，给文字让位；右上保留她的眼睛
    sh = Image.new('L', (W, H), 0); sd = ImageDraw.Draw(sh)
    for y in range(H):
        v = max(0, (y - H * 0.42) / (H * 0.58)); sd.line([(0, y), (W, y)], fill=int(235 * v ** 1.3))
    dark = Image.new('RGBA', (W, H), (12, 6, 8, 255)); C = Image.composite(dark, C, sh).convert('RGBA')
    red = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(red).ellipse([-W * 0.4, H * 0.55, W * 0.9, H * 1.5], fill=(130, 14, 36, 90)); C.alpha_composite(red.filter(ImageFilter.GaussianBlur(140)))
    vg = Image.new('RGBA', (W, H), (0, 0, 0, 0)); vd = ImageDraw.Draw(vg)
    for r in range(0, 60): vd.rectangle([r * 4, r * 4, W - r * 4, H - r * 4], outline=(0, 0, 0, int(3.2 * (60 - r))))
    C.alpha_composite(vg)
    px, py = (672 - 110) * W / 1440, 648 * H / 1080
    cracks(C, px, py, 7, H * 0.55, width=2)
    d = ImageDraw.Draw(C); d.ellipse([52, 52, 70, 70], fill=RED + (255,))
    d.text((84, 61), 'AI 导演作品 · Claude Opus 5.5', font=ImageFont.truetype(F_REG, 30), fill=BONE + (230,), anchor='lm')
    f1 = ImageFont.truetype(F_BOLD, 150); f2 = ImageFont.truetype(F_BOLD, 64); fmin = ImageFont.truetype(F_MIN, 58); fs = ImageFont.truetype(F_REG, 28)
    ty = 640
    glow_text(C, (60, ty), 'AI', f1, RED, glow=(255, 80, 100), r=18, a=170, split=4)
    aw = ImageDraw.Draw(C).textlength('AI', font=f1)
    glow_text(C, (60 + aw + 18, ty), '当导演', f1, BONE, r=16, a=120, split=3)
    glow_text(C, (64, ty + 188), '它让她  打破了屏幕', f2, BONE, r=12, a=90)
    # 片名放右下，与左边的大字对角呼应
    glow_text(C, (W - 64, H - 118), 'せんのわたし', fmin, BONE, r=10, a=80, anchor='rs')
    ImageDraw.Draw(C).rectangle([W - 64 - 360, H - 102, W - 64, H - 99], fill=RED + (255,))
    ImageDraw.Draw(C).text((W - 64, H - 60), '原创动画 MV · 全程 AI', font=fs, fill=(205, 196, 186, 235), anchor='rs')
    C.convert('RGB').save(f'{outdir}/{name}.jpg', quality=95); C.convert('RGB').save(f'{outdir}/{name}.png')

make_land()

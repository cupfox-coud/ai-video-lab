"""《千个我》正式封面（电影海报式）：手拍碎屏幕那一帧 + 衬线大标题，输出 4:3 / 3:4 / 9:16。
用法：python3 tools/cover_poster.py <帧.png> <输出目录>
"""
import sys, math, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont
src, outdir = sys.argv[1], sys.argv[2]
WF = '/home/zyb/Windows-Host/Windows_C/Windows/Fonts/'
BONE = (238, 228, 217); RED = (186, 34, 60); INK = (7, 9, 9)
frame = Image.open(src).convert('RGB')

def serif(size, weight='Black'):
    f = ImageFont.truetype(WF + 'NotoSerifSC-VF.ttf', size); f.set_variation_by_name(weight); return f
MIN = lambda s: ImageFont.truetype('assets/fonts/ShipporiMinchoB1-ExtraBold.ttf', s)
SANS = lambda s: ImageFont.truetype(WF + 'msyh.ttc', s)

def spaced(C, x, y, text, font, fill, track, anchor_right=False, glow=None):
    d = ImageDraw.Draw(C)
    ws = [d.textlength(ch, font=font) for ch in text]; total = sum(ws) + track * (len(text) - 1)
    x0 = x - total if anchor_right else x
    if glow:
        lay = Image.new('RGBA', C.size, (0, 0, 0, 0)); ld = ImageDraw.Draw(lay); xx = x0
        for ch, w in zip(text, ws): ld.text((xx, y), ch, font=font, fill=glow); xx += w + track
        C.alpha_composite(lay.filter(ImageFilter.GaussianBlur(max(6, font.size // 9))))
    xx = x0
    for ch, w in zip(text, ws): d.text((xx, y), ch, font=font, fill=fill); xx += w + track
    return total

def cracks(C, cx, cy, length, seed=7):
    W, H = C.size; R = random.Random(seed)
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for deg in (60, 96, 132, 170, 205, 240):
        a = math.radians(deg) + R.uniform(-0.1, 0.1); x, y = cx, cy; pts = [(x, y)]; s = 0; L = length * R.uniform(0.4, 1.0)
        while s < L: a += R.uniform(-0.3, 0.3); st = R.uniform(18, 36); x += math.cos(a) * st; y += math.sin(a) * st; s += st; pts.append((x, y))
        d.line(pts, fill=BONE + (170,), width=2)
    C.alpha_composite(lay.filter(ImageFilter.GaussianBlur(5))); C.alpha_composite(lay)

def grade(C, top_dark, bottom_from, strength=245):
    W, H = C.size; m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    for y in range(H):
        v = max(0, (y - bottom_from) / max(1, H - bottom_from)) ** 1.2 * strength
        v = max(v, max(0, 1 - y / max(1, top_dark)) ** 1.6 * 200 if top_dark else 0)
        d.line([(0, y), (W, y)], fill=int(min(255, v)))
    return Image.composite(Image.new('RGBA', (W, H), (8, 6, 7, 255)), C, m).convert('RGBA')

def vignette(C):
    W, H = C.size; vg = Image.new('RGBA', (W, H), (0, 0, 0, 0)); vd = ImageDraw.Draw(vg)
    for r in range(0, 70): vd.rectangle([r * 4, r * 4, W - r * 4, H - r * 4], outline=(0, 0, 0, int(3.0 * (70 - r))))
    C.alpha_composite(vg)

def title_block(C, x, y, scale=1.0, right=False):
    """「千个我」大标题 + 红线 + せんのわたし + 一句话；身后垫一团柔和的暗"""
    f1 = serif(int(210 * scale)); f2 = MIN(int(50 * scale)); f3 = serif(int(36 * scale), 'Medium'); f4 = SANS(int(24 * scale))
    d = ImageDraw.Draw(C)
    tw = sum(d.textlength(ch, font=f1) for ch in '千个我') + int(18 * scale) * 2
    bb = d.textbbox((x, y), '千个我', font=f1)
    sh = Image.new('RGBA', C.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([x - 160 * scale, bb[1] - 120 * scale, x + tw + 200 * scale, bb[3] + 300 * scale], fill=(6, 4, 5, 175))
    C.alpha_composite(sh.filter(ImageFilter.GaussianBlur(int(70 * scale))))
    w = spaced(C, x, y, '千个我', f1, BONE + (255,), int(18 * scale), right, glow=(255, 214, 180, 120))
    lx0 = x - w if right else x
    ry = bb[3] + int(34 * scale)
    d = ImageDraw.Draw(C)
    d.rectangle([lx0 + int(6 * scale), ry, lx0 + int(110 * scale), ry + max(2, int(4 * scale))], fill=RED + (255,))
    spaced(C, lx0 + int(132 * scale), ry - int(34 * scale), 'せんのわたし', f2, BONE + (235,), int(6 * scale))
    spaced(C, lx0 + int(6 * scale), ry + int(44 * scale), '散作千份，终会归来', f3, (226, 216, 204, 245), int(10 * scale))
    spaced(C, lx0 + int(6 * scale), ry + int(108 * scale), '原创动画 MV  ·  璇儿', f4, (180, 172, 162, 220), int(4 * scale))

def frame_crop(x0, x1, W, Hh):
    crop = frame.crop((x0, 0, x1, 1080)); s = W / crop.width
    im = crop.resize((W, int(1080 * s)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 70, 2)).convert('RGBA')
    if im.height < Hh: im = im.resize((int(W * Hh / im.height), Hh), Image.LANCZOS).crop((0, 0, W, Hh))
    return im, s

def poster_43(W=1440, H=1080):
    C = Image.new('RGBA', (W, H), INK + (255,)); im, s = frame_crop(110, 1550, W, H); C.alpha_composite(im)
    C = grade(C, 0, H * 0.5); vignette(C)
    title_block(C, 76, 530, 1.0)
    return C

def header(C, y):
    W = C.size[0]; d = ImageDraw.Draw(C); f = SANS(26)
    spaced_w = sum(d.textlength(ch, font=f) for ch in '璇儿 · 原创动画 MV') + 8 * 13
    spaced(C, W // 2 - spaced_w / 2, y - 16, '璇儿 · 原创动画 MV', f, (200, 192, 182, 230), 8)
    d.rectangle([W // 2 - spaced_w / 2 - 120, y, W // 2 - spaced_w / 2 - 30, y + 2], fill=RED + (255,))
    d.rectangle([W // 2 + spaced_w / 2 + 30, y, W // 2 + spaced_w / 2 + 120, y + 2], fill=RED + (255,))

def poster_v(W, H, img_y, img_h, ty, scale, head=None):
    C = Image.new('RGBA', (W, H), INK + (255,)); im, s = frame_crop(140, 1440, W, img_h)
    mask = Image.new('L', im.size, 255); md = ImageDraw.Draw(mask)
    for y in range(160): md.line([(0, y), (W, y)], fill=int(255 * (y / 160) ** 1.2))
    for y in range(300): yy = im.height - 1 - y; md.line([(0, yy), (W, yy)], fill=int(255 * (y / 300) ** 1.4))
    C.paste(im, (0, img_y), mask); vignette(C)
    if head: header(C, head)
    title_block(C, 70, ty, scale)
    return C

for name, C in [('封面_正式_4x3', poster_43()), ('封面_正式_3x4', poster_v(1080, 1440, 40, 900, 860, 0.92)), ('封面_正式_9x16', poster_v(1080, 1920, 320, 900, 1130, 1.0, head=200))]:
    C.convert('RGB').save(f'{outdir}/{name}.jpg', quality=95); C.convert('RGB').save(f'{outdir}/{name}.png')
print('ok')

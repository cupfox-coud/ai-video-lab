"""定制音效：全部用 Python 合成（同源、同质感），按画面动作的精确时间放置，再与定稿 BGM 混音
用法：python tools/sfx.py <起点秒> <终点秒> <输出.wav>
音效时间表见 CUES；人声唱段内音效自动降 4 dB；最终软限幅到 -1 dBFS，无削波
"""
import sys
import numpy as np
import librosa
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
rng = np.random.default_rng(7)
t0, t1, out = float(sys.argv[1]), float(sys.argv[2]), sys.argv[3]


def bp(x, lo, hi, order=4):
    return sosfilt(butter(order, [lo, hi], btype='band', fs=SR, output='sos'), x)


def lp(x, f, order=4):
    return sosfilt(butter(order, f, btype='low', fs=SR, output='sos'), x)


def hp(x, f, order=4):
    return sosfilt(butter(order, f, btype='high', fs=SR, output='sos'), x)


def env(n, a, d):
    """线性起音 a 秒、指数衰减时间常数 d 秒"""
    t = np.arange(n) / SR
    e = np.exp(-np.maximum(t - a, 0) / d)
    if a > 0:
        e *= np.clip(t / a, 0, 1)
    return e


def noise(dur):
    return rng.standard_normal(int(dur * SR))


# ---------- 音色 ----------
def click(gain=1.0, deep=False):
    """鼠标点击：按下与弹起两个瞬态 + 外壳小共鸣"""
    out = np.zeros(int(0.12 * SR))
    for k, (off, g) in enumerate([(0.0, 1.0), (0.055, 0.55)]):
        n = int(0.02 * SR)
        s = bp(noise(0.02), 1800, 7000) * env(n, 0.0004, 0.0025) * g
        tone = np.sin(2 * np.pi * (1650 if not deep else 900) * np.arange(n) / SR) * env(n, 0.0002, 0.006) * 0.35 * g
        i = int(off * SR)
        out[i:i + n] += s + tone
    if deep:
        n = len(out)
        out += lp(noise(n / SR), 400) * env(n, 0.001, 0.02) * 0.8
    return out * gain


def key(gain=1.0):
    """机械键盘：触发点击 + 触底“咚”"""
    n = int(0.09 * SR)
    a = bp(noise(0.09), 2500, 9000) * env(n, 0.0003, 0.002)
    b = bp(noise(0.09), 250, 1200) * env(n, 0.001, 0.018) * 0.9
    c = np.zeros(n); i = int(0.012 * SR); c[i:] = bp(noise(0.09), 3000, 8000)[: n - i] * env(n - i, 0.0003, 0.0015) * 0.5
    return (a + b + c) * gain


def brush(dur=0.18, gain=1.0):
    """毛笔划过纸面的轻擦（书写前沿）"""
    n = int(dur * SR)
    x = bp(noise(dur), 1500, 6000) * np.sin(np.pi * np.arange(n) / n) ** 1.5
    return x * gain * 0.35


def thud(f0=110, f1=42, dur=0.6, gain=1.0):
    """低频冲击：下滑正弦 + 瞬态"""
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 18)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * env(n, 0.002, dur / 3.5)
    trans = lp(noise(dur), 2500) * env(n, 0.0005, 0.012) * 0.6
    return (body + trans) * gain


def whoosh(dur=0.5, f_lo=300, f_hi=4000, gain=1.0, rise=True):
    """呼啸：带通中心频率随时间扫动的噪声"""
    n = int(dur * SR)
    x = noise(dur)
    out = np.zeros(n)
    seg = 512
    for i in range(0, n, seg):
        k = i / n
        fc = (f_lo * (f_hi / f_lo) ** (k if rise else 1 - k))
        out[i:i + seg] = bp(x[i:i + seg + 2048], fc * 0.7, min(fc * 1.4, SR / 2 - 100), 2)[: min(seg, n - i)]
    shape = np.sin(np.pi * np.clip(np.arange(n) / n, 0, 1)) ** (0.6 if rise else 1.6)
    if rise:
        shape *= (np.arange(n) / n) ** 1.2
    return out * shape * gain


def shimmer(dur=1.4, gain=1.0, base=2200):
    """晶莹泛音：若干高频正弦，轻微失谐，缓慢衰减"""
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for k in range(9):
        f = base * (1 + k * 0.37) * (1 + rng.uniform(-0.004, 0.004))
        out += np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * env(n, 0.01 + k * 0.004, dur / (2 + k * 0.4)) / (1 + k * 0.5)
    return out * gain * 0.18


def glass_tick(gain=1.0):
    n = int(0.08 * SR); t = np.arange(n) / SR
    f = rng.uniform(4200, 6800)
    return (np.sin(2 * np.pi * f * t) * env(n, 0.0005, 0.012) + bp(noise(0.08), 5000, 12000) * env(n, 0.0002, 0.002) * 0.4) * gain


def rumble(dur=1.0, gain=1.0):
    n = int(dur * SR)
    x = lp(noise(dur), 160)
    x = x / (np.abs(x).max() + 1e-9)
    return x * np.sin(np.pi * np.arange(n) / n) ** 0.7 * gain


def crackle(dur=0.35, gain=1.0):
    """裂纹：一串随机的尖锐小爆裂 + 带通噪声"""
    n = int(dur * SR)
    out = bp(noise(dur), 2500, 9000) * env(n, 0.0005, dur / 3) * 0.25
    for _ in range(26):
        i = int(rng.uniform(0, 1) ** 1.6 * (n - 400))
        m = int(0.004 * SR)
        out[i:i + m] += bp(noise(0.004), 2000, 12000)[: m] * env(m, 0.0001, 0.0008) * rng.uniform(0.4, 1.0)
    return out * gain


def tinkle(dur=1.6, gain=1.0):
    """碎屑叮当：散落的高频短音"""
    n = int(dur * SR)
    out = np.zeros(n)
    for _ in range(34):
        i = int(rng.uniform(0, 1) ** 1.8 * n * 0.85)
        m = int(0.06 * SR)
        t = np.arange(m) / SR
        out[i:i + m] += np.sin(2 * np.pi * rng.uniform(2200, 4800) * t) * env(m, 0.0004, 0.008) * rng.uniform(0.2, 0.6)
    return out * env(n, 0, dur / 2) * gain


def slap(gain=1.0):
    """手掌拍在玻璃上：闷“啪” + 玻璃面的高频回响"""
    n = int(0.5 * SR)
    a = bp(noise(0.5), 300, 3000) * env(n, 0.0008, 0.018)
    b = thud(160, 60, 0.5, 0.8)[:n]
    t = np.arange(n) / SR
    ring = sum(np.sin(2 * np.pi * f * t) for f in (1870, 2930, 4410)) * env(n, 0.001, 0.12) * 0.12
    return (a * 1.2 + b + ring) * gain


def hum(dur, gain=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * t) / k for k, f in enumerate((50, 100, 150, 250), 1))
    return x * gain * np.minimum(1, np.minimum(t / 0.3, (dur - t) / 0.3))


def reverse_swell(dur=1.0, gain=1.0):
    n = int(dur * SR)
    x = hp(noise(dur), 600) * (np.arange(n) / n) ** 3
    return x * gain


def swell(dur=1.6, gain=1.0, f=180):
    """柔和铺底：低频正弦 + 窄带噪声，缓起缓落（替代高频泛音，避免“叮”）"""
    n = int(dur * SR); t = np.arange(n) / SR
    tone = sum(np.sin(2 * np.pi * f * m * t + m) / m for m in (1, 1.5, 2, 3))
    air = bp(noise(dur), f * 2, f * 8, 2) * 0.6
    sh = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.6
    return (tone * 0.5 + air) * sh * gain * 0.35


def passby(dur=0.32, gain=1.0):
    """穿过一层：短促的气流掠过（中低频，先近后远）"""
    return whoosh(dur, 1400, 350, gain=gain, rise=False)


def reverb(x, rt=0.9, wet=0.28):
    """合成房间混响：指数衰减的低通噪声作为脉冲响应，FFT 卷积"""
    n = int(rt * SR)
    ir = lp(noise(rt), 5000) * np.exp(-np.arange(n) / SR / (rt / 5))
    ir /= np.sqrt((ir ** 2).sum())
    m = len(x) + n
    y = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[: len(x)]
    return x * (1 - wet) + y * wet * 2.2


def static_buzz(dur=1.2, gain=1.0):
    """坏屏的“滋滋”声：带通噪声按随机门限断续开合 + 50Hz 谐波电流声，逐渐衰减"""
    n = int(dur * SR); t = np.arange(n) / SR
    x = bp(noise(dur), 1800, 7000, 2)
    gate = np.repeat(rng.uniform(0, 1, n // 400 + 1) > 0.45, 400)[:n].astype(float)
    gate = lp(gate, 600, 2)
    hum = sum(np.sin(2 * np.pi * f * t) / k for k, f in enumerate((100, 150, 250, 350), 1))
    return (x * gate * 0.8 + hum * 0.25 * gate) * np.exp(-t / (dur * 0.45)) * gain


# ---------- 时间表（绝对秒） ----------
CUES = []
def at(t, sig, g=1.0):
    CUES.append((t, sig * g))

# ---------- 开头 S1–S2（0–20.9，对应 src/open.js 的时间表） ----------
import json as _json
_pen = _json.load(open('assets/draw/pen.json', encoding='utf-8'))
_s0, _s1 = _pen['strokes'][0][0], _pen['strokes'][-1][1]
_mt = lambda x: 2.02 + (x - _s0) * (5.87 - 2.02) / (_s1 - _s0)          # 与 open.js 的笔画时刻映射一致
at(0.42, click(deep=True), 0.8); at(0.42, thud(60, 28, 0.9), 0.45)      # 全曲第一声：点选画笔
at(0.86, click(), 0.4)                                                   # 按住尺寸滑块
for x in np.linspace(0.92, 1.26, 9):
    at(x, glass_tick(), 0.05)                                            # 拖动时的刻度声
at(1.28, click(), 0.3); at(1.49, click(), 0.5)                           # 松开 / 点选骨白
at(2.02, brush(0.3), 1.0); at(2.02, thud(70, 30, 0.6), 0.35)             # 第一笔
for k, (s0, s1, _) in enumerate(_pen['strokes']):                       # 每一笔一声笔尖摩擦；越画越快，越来越轻
    s0, s1 = _mt(s0), _mt(s1)
    at(s0, brush(min(0.3, max(0.05, s1 - s0 + 0.03))), max(0.12, 0.75 - k * 0.0016))
at(6.04, click(), 0.5)                                                   # 切到油漆桶
for i, x in enumerate([6.36, 6.72, 7.15, 7.58, 8.01, 8.45]):           # 油漆桶：点一下，颜色“哗”地漫开
    at(x, click(), 0.45); at(x + 0.01, whoosh(0.35, 250, 2200, rise=False), 0.35); at(x, thud(140 - i * 8, 60, 0.25), 0.3)
at(8.6, click(), 0.4)                                                    # 笔刷拉到 180px
for x in np.linspace(8.63, 8.8, 6):
    at(x, glass_tick(), 0.05)
for x in [8.89, 9.32, 9.74, 10.16]:                                     # 柔边画笔：一笔一声长刷
    at(x + 0.02, whoosh(0.38, 400, 3000, rise=True), 0.22); at(x + 0.02, brush(0.38), 0.5)
at(10.59, click(), 0.6); at(10.59, swell(1.8, f=146), 0.6); at(10.62, reverse_swell(0.4), 0.15)   # 点下播放：她活过来
at(10.7, hum(4.5), 0.008)
at(10.9, whoosh(1.2, 300, 1200, rise=False), 0.12)                     # 呵出的白气
at(15.6, click(), 0.35); at(15.62, swell(2.4, f=220), 1.0); at(15.62, thud(55, 28, 1.6), 0.55)          # 「ぬくもり」：触到她的手心
at(15.62, whoosh(1.1, 200, 1600, rise=True), 0.25); at(15.7, shimmer(1.8, base=1600), 0.08)
dups, x, d = [], 18.3, 0.34
while x < 20.45:
    dups.append(x); x += d; d = max(0.045, d * 0.8)
for i, x in enumerate(dups):
    at(x, key(), 0.42 + min(0.25, i * 0.012))                         # Ctrl+J 连按，越来越密
at(18.74, reverse_swell(0.6), 0.35)                                   # 她化作光
at(19.28, brush(0.25), 1.0); at(19.28, thud(120, 45, 0.6), 0.55)      # 写下「千」
for k, x in enumerate([19.82, 19.82 + 60 / 140, 19.82 + 120 / 140]):  # 三拍：副本小窗迸散
    at(x, whoosh(0.5, 4000, 400, rise=False), 0.42 - k * 0.08)
    for j in range(5):
        at(x + 0.03 + j * 0.05, passby(0.22), 0.12)

# ---------- S3 千窗召回（20.9–30.6，对应 src/s3.js） ----------
at(20.9, swell(1.6, f=110), 0.6); at(20.9, thud(80, 34, 0.8), 0.45)    # 低频回归：副本翻成世界
for k in range(10):
    at(20.92 + k * 0.06, glass_tick(), 0.06)                           # 翻牌：一圈细碎的翻动声
at(21.2, whoosh(3.3, 900, 180, rise=False), 0.16)                       # 镜头后退：墙越铺越大
at(24.75, click(), 0.45)                                                # 按下，开始框选
at(24.78, whoosh(2.4, 300, 1400, rise=True), 0.12)                      # 拖出选框
at(27.2, click(), 0.35)                                                 # 松开
for x in [27.48, 28.36, 29.34]:                                         # かえれ：每一拽，所有窗往回收一步
    at(x, whoosh(0.32, 3200, 300, rise=False), 0.4); at(x, thud(120, 48, 0.35), 0.4)
at(21.2, brush(0.6), 0.25); at(23.8, brush(0.2), 0.3); at(24.24, brush(0.2), 0.3)   # 耳语：竖排大字「かえれ」写出
for x in [27.48, 28.0, 28.22, 28.36, 28.82, 29.1]: at(x, brush(0.16), 0.55); at(x, key(), 0.12)   # 呼唤：字从光标处迸出
for x in [29.34, 29.68, 29.88, 30.1, 30.34, 30.58]: at(x, key(), 0.14)                             # 拖拽标签逐字点亮：せんのわたし
at(29.55, click(deep=True), 0.8); at(29.55, thud(95, 34, 0.9), 0.9); at(29.56, crackle(0.18), 0.45)   # 断续重击 1：吸附成一摞
at(29.62, click(), 0.5); at(29.62, whoosh(0.2, 2000, 400, rise=False), 0.15)   # 回收站滑下来，抓起一摞
at(29.74, whoosh(0.26, 300, 5000, rise=True), 0.55)                     # 向上一甩
at(29.98, thud(110, 40, 0.5), 0.8); at(29.98, crackle(0.3), 0.6); at(29.99, glass_tick(), 0.35)   # 正拍：落进回收站（纸团揉进桶里 + 桶盖一弹）
for k in range(6):
    at(29.99 + k * 0.012, click(), 0.06)                                # 拖尾的几张陆续落进去
at(30.12, key(), 0.45); at(30.2, whoosh(0.4, 400, 5000, rise=True), 0.3)   # T 文字工具，镜头扎进笔尖

for x in [30.94, 31.46, 31.68, 31.80, 32.32, 32.54]:
    at(x, key(), 0.38); at(x + 0.01, brush(0.2), 1.0)
at(31.17, click(deep=True), 0.9); at(31.17, thud(120, 40, 0.7), 0.7)
at(32.68, whoosh(0.32, 400, 6000, rise=True), 0.8)
at(32.96, whoosh(1.4, 4000, 300, rise=False), 0.35)                  # 穿行气流
# 穿过图层：复刻 v2.js 中的相机运动，求每一层被穿过的时刻
def ease_io(u): return 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2
D, depth, Zend = (928 * 1.16 / 2) / np.tan(np.radians(21)), 900, 900 * 9
ts = np.arange(32.96, 34.58, 1 / 600)
camz = np.array([Zend * ease_io((t - 32.96) / (34.58 - 32.96)) for t in ts])
for i in range(12):
    hit_i = np.nonzero(camz >= D * 0.98 + i * depth)[0]
    if len(hit_i):
        at(ts[hit_i[0]] - 0.08, passby(0.3), 0.32 - i * 0.012)
at(34.62, reverse_swell(1.0), 0.45)
at(35.54, key(), 0.6)                                                 # Ctrl+E
at(35.62, click(), 0.8); at(35.62, thud(90, 38, 0.9), 0.85); at(35.63, swell(1.8, f=146), 1.0)
at(36.40, key(), 0.6); at(36.40, whoosh(0.16, 600, 5000, rise=True), 0.3); at(36.40, thud(70, 30, 1.2), 0.9)              # 打出「闇」
at(36.94, rumble(0.95), 0.5); at(36.94, whoosh(0.9, 200, 1500, rise=True), 0.25)  # 门被拉开
at(36.98, swell(2.0, f=220), 0.9)                                    # 「音」亮起：暖色低频铺底
for x in [37.82, 38.26, 38.54, 38.74, 39.10, 39.36]:
    at(x - 0.01, click(), 0.45); at(x, thud(140, 55, 0.35), 0.55); at(x, whoosh(0.12, 3000, 800, rise=False), 0.2)
at(39.83, hum(1.5), 0.012)                                            # 静默：只留电流嗡声
at(41.225, whoosh(0.13, 600, 5000, rise=True), 0.5)                   # 她扑上来
at(41.35, slap(), 0.85); at(41.35, thud(90, 32, 1.4), 1.0)
at(41.36, crackle(0.4), 0.8); at(41.4, tinkle(1.4), 0.25)
at(41.37, whoosh(0.7, 5000, 300, rise=False), 0.4)
at(41.36, static_buzz(1.2), 0.5); at(41.9, static_buzz(0.6), 0.22)                                   # 坏屏的滋滋声                    # 光标被拍飞 / 镜头后坐

# ---------- S5 冲进裂缝 · 归来 · 厮杀 · 吞并 · 天地展开（42.0–58.64，对应 src/s5.js） ----------
B5 = 60 / 140
_r = np.random.default_rng(55)
at(42.0, whoosh(1.3, 180, 3200, rise=True), 0.5); at(42.05, rumble(1.2), 0.35)                    # 镜头冲向洞口
for k in range(26):
    at(42.05 + _r.random() * 1.05, glass_tick(), 0.05 + _r.random() * 0.07)                        # 洞口边的玻璃崩落
at(42.4, crackle(0.25), 0.4); at(42.83, crackle(0.25), 0.45)
at(43.24, whoosh(0.5, 4000, 400, rise=False), 0.45); at(43.26, swell(1.5, f=82), 0.4)             # 扎进隧道
def _zc(t):
    u = min(1, max(0, (t - 42.0) / (44.81 - 42.0))); return 9100 * (0.22 * u + 0.78 * u ** 2.3)
for k in range(19):                                                                                # 一层层窗口框从身边掠过
    z = 700 + k * 480
    tt = next((42.0 + j * 0.005 for j in range(600) if _zc(42.0 + j * 0.005) >= z), None)
    if tt and 43.3 <= tt < 44.8: at(tt - 0.08, passby(0.22), 0.16); at(tt, glass_tick(), 0.08)
at(44.3, reverse_swell(0.5), 0.55)
at(44.81, thud(70, 30, 0.9), 0.95); at(44.81, slap(), 0.3); at(44.82, swell(1.6, f=88), 0.45)      # 冲出隧道 · 冲击波
at(44.9, shimmer(3.0, base=1800), 0.18)                                                             # 998 条生命线从各自的世界往里走
for k in range(6):
    x = 45.24 + k * B5
    at(x, glass_tick(), 0.05); at(x + 0.2, glass_tick(), 0.04)
for k in range(9):                                                                                 # 消散：线断掉的几声
    at(45.3 + _r.random() * 2.5, crackle(0.08), 0.12)
at(47.5, reverse_swell(0.46), 0.4)
at(47.96, click(1.0, deep=True), 0.7); at(47.96, thud(110, 48, 0.35), 0.6)                         # 相遇
for L in range(1, 10):                                                                             # 每一拍：交汇、吞下（越往里越重）
    x = 47.96 + (L - 1) * B5
    at(x, slap(), 0.16 + 0.06 * L); at(x + 0.01, crackle(0.15 + 0.03 * L), 0.12 + 0.05 * L)
    if L >= 5: at(x, thud(130 - L * 8, 46, 0.3), 0.2 + 0.08 * (L - 5))
at(50.08, whoosh(0.3, 3000, 600, rise=False), 0.3); at(50.24, click(0.9), 0.6)                     # 光标冲进来、抓住一股
at(50.5, slap(), 0.5); at(50.51, whoosh(0.45, 5000, 300, rise=False), 0.35)                       # 被甩飞
at(51.39, reverse_swell(0.4), 0.7); at(51.39, rumble(0.4), 0.4)                                    # 最后一股流进本体
at(51.79, thud(46, 20, 1.8), 1.1); at(51.79, slap(), 0.7); at(51.8, crackle(0.5), 0.5); at(51.8, swell(2.0, f=73), 0.6); at(51.85, tinkle(1.4), 0.25)   # 炸开
at(51.95, whoosh(0.7, 200, 2400, rise=True), 0.3)                                                  # 光铺成一张平面
for k in range(6):                                                                                 # 每两拍：天地向外扩一大圈
    x = 53.08 + k * 2 * B5
    at(x, thud(92 - k * 6, 30, 0.8), 0.55 + 0.04 * k); at(x + 0.02, swell(0.9, f=70 + k * 6), 0.35); at(x, whoosh(0.55, 200, 1800, rise=True), 0.15)
at(58.15, whoosh(0.1, 3000, 400, rise=False), 0.2)

# ---------- S5 经历窗口（V1–V6） ----------
for x in [45.25, 45.95, 46.65, 47.3]: at(x, whoosh(0.25, 800, 3000, rise=True), 0.14); at(x + 0.05, glass_tick(), 0.12)
for x in [48.82, 49.67, 50.53]: at(x, static_buzz(0.18), 0.3)                                     # 厮杀闪切
at(50.9, swell(0.9, f=120), 0.3)                                                                   # 最后一个走向红光

# ---------- S6 千个我的回忆（58.64–71.78，对应 src/late.js） ----------
at(58.64, static_buzz(0.25), 0.45); at(58.64, thud(80, 34, 0.5), 0.6); at(58.64, crackle(0.2), 0.4)   # 断拍：切进峡谷
at(59.88, whoosh(0.14, 6000, 600, rise=False), 0.6); at(59.92, slap(), 0.7); at(59.92, thud(60, 26, 0.9), 0.85); at(59.93, crackle(0.4), 0.5)   # 一斩劈开
for k in range(6): at(60.0 + k * 0.06, glass_tick(), 0.1)                                         # 一整面经历亮起
at(62.3, whoosh(1.1, 2500, 300, rise=False), 0.25)                                                 # 镜头后撤：千个她
at(62.95, shimmer(1.4, base=1100), 0.16); at(62.95, reverse_swell(0.6), 0.15)                     # 整面墙出现在它自己里面
at(64.45, static_buzz(0.25), 0.45); at(64.45, thud(90, 36, 0.45), 0.55); at(64.46, crackle(0.15), 0.35)   # 霓虹雨巷
at(66.71, static_buzz(0.2), 0.3); at(66.71, thud(70, 30, 0.6), 0.5); at(66.75, swell(1.4, f=150), 0.25)   # 雪夜
at(68.4, shimmer(3.0, base=1500), 0.22); at(69.6, reverse_swell(2.1), 0.45)                        # 回忆化作光，流回本体
at(71.7, whoosh(0.6, 3000, 200, rise=False), 0.3)

# ---------- S7 闭眼（71.78–79.77） ----------
at(71.78, swell(2.2, f=96), 0.35)
for x in [73.72, 75.41, 77.11]: at(x - 0.02, click(0.8), 0.55); at(x, whoosh(0.32, 2400, 300, rise=False), 0.3); at(x + 0.35, tinkle(0.8), 0.12)   # 最小化 → 任务栏里亮起一盏灯
at(77.16, shimmer(1.6, base=2600), 0.18)                                                           # 灯被一根细光连起来
at(79.1, reverse_swell(0.67), 0.25)
# ---------- S8 休眠（79.77–82.44） ----------
at(79.77, click(1.0, deep=True), 0.7); at(79.78, thud(140, 60, 0.25), 0.4); at(79.8, key(), 0.2)  # “咔哒”熄屏
at(80.0, hum(2.4), 0.12)                                                                           # 电源灯的嗡鸣
# ---------- S9 点灯建城（82.44–99.73） ----------
at(82.44, swell(1.0, f=110), 0.4); at(82.44, click(1.0), 0.5)                                      # 屏幕被唤醒
for k in range(10): x = 82.6 + k * B5; at(x, click(0.8), 0.45); at(x + 0.02, tinkle(0.7), 0.1)    # 每点一下，一盏暖灯
for x in [87.48, 89.15, 90.85]:
    for j in range(2): at(x + j * 0.03, click(0.8), 0.4)
    at(x + 0.02, tinkle(1.0), 0.16)
at(91.9, shimmer(3.2, base=1700), 0.22); at(91.9, swell(3.0, f=130), 0.3)                          # 灯火落下，建成一座城
at(92.1, rumble(2.6), 0.3); at(92.15, whoosh(0.6, 200, 1600, rise=True), 0.25)                     # 一栋栋楼从岛上升起
for k in range(12): at(92.3 + k * 0.2, thud(140 - k * 4, 60, 0.18), 0.12)
at(95.6, whoosh(3.2, 1800, 200, rise=False), 0.16)                                                 # 镜头拉远
# ---------- S10 静默（99.73–105.92） ----------
at(99.73, hum(5.4), 0.1)
at(102.57, swell(2.5, f=140), 0.3)
at(105.13, reverse_swell(0.79), 0.8); at(105.13, whoosh(0.7, 300, 3000, rise=True), 0.3)           # 光标抵到玻璃内侧
# ---------- S11 最终爆发（105.92–117.19） ----------
at(105.92, thud(44, 18, 2.0), 1.15); at(105.92, slap(), 0.9); at(105.93, crackle(0.8), 0.8); at(105.95, tinkle(2.2), 0.45)   # 裂纹彻底碎开
at(105.95, whoosh(1.2, 5000, 200, rise=False), 0.5); at(106.0, swell(2.4, f=73), 0.6)
at(107.2, whoosh(0.4, 400, 4000, rise=True), 0.3)
at(108.75, reverse_swell(0.6), 0.3)                                                                 # 时间放慢
at(109.35, tinkle(2.0), 0.35); at(109.35, swell(2.6, f=220), 0.35); at(109.36, click(0.6), 0.3)   # 指尖与光标相触：暖金色的光环
at(109.5, shimmer(2.4, base=1400), 0.2)                                                             # 光标被捂热，金色脉络散开
for x in [113.48, 114.32]: at(x, thud(70, 30, 0.7), 0.6); at(x, shimmer(2.4, base=2000), 0.25)    # 断拍：灯火升上青空
# ---------- S12 收尾（117.19–119.56） ----------
at(117.2, whoosh(0.7, 2500, 400, rise=False), 0.2)                                                 # 镜头拉回 Atelier
at(118.4, reverse_swell(1.1), 0.18); at(118.4, shimmer(1.2, base=900), 0.12)                       # 画布里出现 Atelier 自己，一层套一层
at(118.13, key(), 0.45); at(118.15, key(), 0.5); at(118.2, tinkle(1.2), 0.15); at(118.2, swell(1.4, f=180), 0.18)   # Ctrl+S：存下她；时钟跳到 00:00

# ---------- 混音 ----------
bgm, _ = librosa.load('../05_动画BGM/定稿/BGM_定稿_せんのわたし.mp3', sr=SR, mono=False, offset=t0, duration=t1 - t0)
bgm = np.atleast_2d(bgm)
if bgm.shape[0] == 1: bgm = np.vstack([bgm, bgm])
n = bgm.shape[1]
fx = np.zeros(n)
VOCAL = [(13.76, 17.46), (17.6, 21.2), (21.2, 24.58), (27.48, 30.94), (30.94, 34.40), (34.58, 37.82), (37.82, 41.26), (71.78, 75.4), (75.4, 78.8), (78.8, 83.84), (85.38, 88.7), (88.7, 91.85), (91.9, 95.6), (95.6, 98.86), (101.66, 106.28)]
for t, sig in CUES:
    if not (t0 <= t < t1): continue
    g = 10 ** (-4 / 20) if any(a <= t <= b for a, b in VOCAL) else 1.0
    i = int((t - t0) * SR)
    m = min(len(sig), n - i)
    fx[i:i + m] += sig[:m] * g
fx = hp(fx, 45, 2)
fx = lp(fx, 7500, 2)                                                  # 柔化高频，去掉“叮”的刺感
fx = reverb(fx, rt=1.1, wet=0.3)
fx *= 0.32                                                            # 音效总线：克制
# 轻微立体声：音效以中置为主，带少量宽度
fxs = np.vstack([fx, np.concatenate([np.zeros(12), fx[:-12]])])
mix = bgm + fxs
peak = np.abs(mix).max()
lim = 10 ** (-1 / 20)
mix = np.tanh(mix / lim * 0.9) * lim / np.tanh(0.9) if peak > lim else mix
print('cues', len(CUES), 'bgm peak', round(float(np.abs(bgm).max()), 3), 'mix peak', round(float(np.abs(mix).max()), 3))
sf.write(out, mix.T, SR, subtype='PCM_24')
sf.write(out.replace('.wav', '_sfx_only.wav'), (fxs / max(1e-9, np.abs(fxs).max()) * 0.8).T, SR, subtype='PCM_24')

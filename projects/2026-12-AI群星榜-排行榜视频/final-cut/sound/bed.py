"""成片总装用：把各开场原来只截到「面板预览尾巴」的铺底音乐延长到完整面板。

做法：从原曲重新解码更长的一段，按最小二乘求出它与原铺底之间的固定增益（原铺底 = 原曲 × -9 dB × 线性 loudnorm，本身就是一个常数增益），
延长部分因此与已审过的那一段电平完全一致；相关度不到 0.999 直接报错，不会悄悄换掉音乐。
"""
import os
import subprocess
import numpy as np

import sys
HERE = os.path.dirname(os.path.abspath(__file__))
SOUND_DIR = os.path.dirname(HERE)
sys.path.insert(0, SOUND_DIR)
from dsp import SR, n_of  # noqa: E402
from mix_lib import load_stereo  # noqa: E402


def decode(src, start, dur):
    """与 build_music.py 相同：从文件头解码再 atrim，样本对齐不受 -ss 关键帧影响。"""
    raw = subprocess.run(
        ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', src,
         '-af', f'atrim={start}:{start + dur},asetpts=N/SR/TB', '-ar', str(SR), '-ac', '2', '-f', 'f32le', 'pipe:1'],
        capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).T.astype(np.float64)
    n = n_of(dur)
    if x.shape[-1] < n:
        x = np.pad(x, ((0, 0), (0, n - x.shape[-1])))
    return x[:, :n].copy()


def fit_gain(x, ref, t0=0.2, t1=None):
    """ref ≈ g·x：在 [t0, t1) 上最小二乘（避开原铺底首尾的淡入淡出）。"""
    t1 = t1 if t1 is not None else ref.shape[-1] / SR - 0.4
    a, b = n_of(t0), n_of(t1)
    xs, rs = x[:, a:b].ravel(), ref[:, a:b].ravel()
    g = float(np.dot(xs, rs) / np.dot(xs, xs))
    corr = float(np.dot(xs, rs) / (np.linalg.norm(xs) * np.linalg.norm(rs) + 1e-12))
    return g, corr


def extended_bed(src, start, dur, ref_wav):
    x = decode(src, start, dur)
    ref = load_stereo(ref_wav)
    g, corr = fit_gain(x, ref)
    print(f'  bed {os.path.basename(ref_wav)}: 原曲 {start:.3f}s 起 {dur:.3f}s，增益 {20 * np.log10(g):+.2f} dB，与原铺底相关 {corr:.5f}')
    if corr < 0.999:
        raise SystemExit(f'延长的铺底与原铺底对不上（相关 {corr:.4f}），检查起点')
    return x * g, g


def onset_env(x):
    """低频（30–160 Hz）起音包络，hop 64 样本，找底鼓用。"""
    from scipy.signal import stft
    f, _t, Z = stft(x.mean(0), SR, nperseg=1024, noverlap=1024 - 64)
    low = np.abs(Z)[(f > 30) & (f < 160)].sum(0)
    return np.maximum(0, np.diff(np.log1p(low), prepend=0))


def splice_skip(x, cut_t, skip_s, span=0.015, xf=0.020):
    """在 cut_t 处向后跳 skip_s 秒（整小节），落点在 ±span 内按底鼓起音对齐，20 ms 等功率交叉淡化。返回 (拼好的, 实际跳过秒数)。"""
    HOP = 64
    env = onset_env(x)
    sh = n_of(span) // HOP
    w = min(n_of(2.0) // HOP, len(env) - (n_of(cut_t + skip_s) // HOP + sh) - 1)  # 落点之后能比对多长就比多长
    assert w > n_of(0.5) // HOP, '跳点之后的音频太短，没法对齐'
    i0 = n_of(cut_t) // HOP
    a0 = env[i0:i0 + w]
    best, lag = -1.0, 0
    for L in range(-n_of(span) // HOP, n_of(span) // HOP + 1):
        j0 = n_of(cut_t + skip_s) // HOP + L
        b0 = env[j0:j0 + w]
        c = float(np.dot(a0, b0) / (np.linalg.norm(a0) * np.linalg.norm(b0) + 1e-12))
        if c > best:
            best, lag = c, L
    s_cut = n_of(cut_t)
    s_dst = n_of(cut_t + skip_s) + lag * HOP
    X = n_of(xf)
    th = np.linspace(0, np.pi / 2, X)
    over = x[:, s_cut - X:s_cut] * np.cos(th) + x[:, s_dst - X:s_dst] * np.sin(th)
    y = np.concatenate([x[:, :s_cut - X], over, x[:, s_dst:]], axis=1)
    real = (s_dst - s_cut) / SR
    print(f'  跳拍：{cut_t:.3f}s → {cut_t + real:.4f}s（跳 {real:.4f}s，起音相关 {best:.3f}）')
    return y, real

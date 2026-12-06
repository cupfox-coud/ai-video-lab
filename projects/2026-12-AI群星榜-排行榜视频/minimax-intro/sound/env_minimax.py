"""导出 MiniMax BGM 前 26 s 的逐帧（60fps）包络：低频 / 高频 / 整体，给 Remotion 直接驱动画面。
输出 07_视频工程/remotion/src/intro_minimax/audioEnv.json"""
import json, os, numpy as np, librosa
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SRC = os.path.join(ROOT, '06_美术资产', '08_音乐', 'MiniMax BGM_LUZ ROJA.mp3')
SR = 48000; FPS = 60; N = 26 * FPS
y, _ = librosa.load(SRC, sr=SR, mono=True, duration=27)
hop = SR // FPS
S = np.abs(librosa.stft(y, n_fft=4096, hop_length=hop, center=True))
fq = librosa.fft_frequencies(sr=SR, n_fft=4096)
def nb(lo, hi):
    b = S[(fq >= lo) & (fq < hi)].sum(0)[:N]; return b / np.percentile(b, 99.5)
low, mid, hi = nb(30, 140), nb(300, 3000), nb(5000, 14000)
rms = librosa.feature.rms(y=y, frame_length=hop * 2, hop_length=hop)[0][:N]; rms = rms / np.percentile(rms, 99.5)
kick = np.maximum(0, np.diff(np.log1p(nb(30, 140) * 50), prepend=0))
out = dict(fps=FPS, low=np.round(np.clip(low, 0, 1.2), 3).tolist(), mid=np.round(np.clip(mid, 0, 1.2), 3).tolist(),
           hi=np.round(np.clip(hi, 0, 1.2), 3).tolist(), rms=np.round(np.clip(rms, 0, 1.2), 3).tolist())
dst = os.path.join(ROOT, '07_视频工程', 'remotion', 'src', 'intro_minimax'); os.makedirs(dst, exist_ok=True)
json.dump(out, open(os.path.join(dst, 'audioEnv.json'), 'w'), separators=(',', ':'))
# 打印 12.5~16.5 s 低频 / 整体，找 drop
for f in range(int(13.5 * FPS), int(17.5 * FPS), 3): print(round(f / FPS, 3), round(float(low[f]), 2), round(float(rms[f]), 2), round(float(kick[f]), 2))

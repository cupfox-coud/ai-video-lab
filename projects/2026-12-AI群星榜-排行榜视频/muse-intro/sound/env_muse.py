"""Muse 铺底逐帧（60fps）包络：low / mid / hi / rms，给 Remotion 驱动画面（拨弦、呼吸、闪光）。
读 06_美术资产/08_音乐/Muse_开场铺底.wav（先跑 build_music.py）
输出 07_视频工程/remotion/src/intro_muse/audioEnv.json"""
import json, os, numpy as np, librosa
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SRC = os.path.join(ROOT, '06_美术资产', '08_音乐', 'Muse_开场铺底.wav')
SR = 48000; FPS = 60
y, _ = librosa.load(SRC, sr=SR, mono=True)
N = int(len(y) / SR * FPS)
hop = SR // FPS
S = np.abs(librosa.stft(y, n_fft=4096, hop_length=hop, center=True))
fq = librosa.fft_frequencies(sr=SR, n_fft=4096)
def nb(lo, hi):
    b = S[(fq >= lo) & (fq < hi)].sum(0)[:N]; return b / np.percentile(b, 99.5)
low, mid, hi = nb(30, 140), nb(300, 3000), nb(5000, 14000)
rms = librosa.feature.rms(y=y, frame_length=hop * 2, hop_length=hop)[0][:N]; rms = rms / np.percentile(rms, 99.5)
out = {k: np.round(np.clip(v, 0, 1.2), 3).tolist() for k, v in dict(low=low, mid=mid, hi=hi, rms=rms).items()}
out['fps'] = FPS
dst = os.path.join(ROOT, '07_视频工程', 'remotion', 'src', 'intro_muse'); os.makedirs(dst, exist_ok=True)
json.dump(out, open(os.path.join(dst, 'audioEnv.json'), 'w'), separators=(',', ':'))
for f in range(int(14.5 * FPS), int(17.4 * FPS), 6): print(round(f / FPS, 3), round(float(low[f]), 2), round(float(mid[f]), 2), round(float(rms[f]), 2))

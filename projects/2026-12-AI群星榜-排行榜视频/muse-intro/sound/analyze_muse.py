"""Muse 开场：分析 LUZ ROJA 44–70 s（间奏低谷 → 61 s 前后 drop），找起点、drop、各段节拍。只打印，不写文件。
  ComfyUI python（有 librosa）"""
import os, numpy as np, librosa
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SRC = os.path.join(ROOT, '06_美术资产', '08_音乐', 'MiniMax BGM_LUZ ROJA.mp3')
SR = 48000; FPS = 100; OFF = 43.0
y, _ = librosa.load(SRC, sr=SR, mono=True, offset=OFF, duration=28)
hop = SR // FPS
S = np.abs(librosa.stft(y, n_fft=4096, hop_length=hop))
fq = librosa.fft_frequencies(sr=SR, n_fft=4096)
def nb(lo, hi):
    b = S[(fq >= lo) & (fq < hi)].sum(0); return b / np.percentile(b, 99.5)
bands = {'low': nb(30, 140), 'mid': nb(300, 3000), 'hi': nb(5000, 14000)}
rms = librosa.feature.rms(y=y, frame_length=hop * 2, hop_length=hop)[0]; rms /= np.percentile(rms, 99.5)
print('--- 0.25 s 一格: t  low  mid  hi  rms')
for i in range(0, len(rms), 25):
    print(f"{OFF + i / FPS:7.2f}", *[f"{bands[k][i:i+25].mean():.2f}" for k in ('low', 'mid', 'hi')], f"{rms[i:i+25].mean():.2f}")
for k, (lo, hi_) in {'low': (30, 140), 'mid': (300, 3000), 'hi': (5000, 14000)}.items():
    env = librosa.onset.onset_strength(S=librosa.amplitude_to_db(S[(fq >= lo) & (fq < hi_)]), sr=SR, hop_length=hop)
    on = librosa.onset.onset_detect(onset_envelope=env, sr=SR, hop_length=hop, units='time', delta=0.25 if k != 'low' else 0.4)
    st = env[librosa.time_to_frames(on, sr=SR, hop_length=hop)]
    print(k, 'onsets:', ' '.join(f"{OFF + t:.3f}({s:.1f})" for t, s in zip(on, st) if s > np.percentile(env, 90)))

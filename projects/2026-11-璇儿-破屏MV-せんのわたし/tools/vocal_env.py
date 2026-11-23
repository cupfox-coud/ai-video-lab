"""S3 长音「か——」的人声包络：谐波分离 + 人声频段，100 Hz 采样，写成 src/vocal_s3.js 供凹面拉伸跟随
用法：python tools/vocal_env.py
"""
import json
import numpy as np, librosa
from scipy.signal import butter, sosfiltfilt
T0, T1, SR = 20.9, 25.2, 22050
y, _ = librosa.load('../05_动画BGM/定稿/BGM_定稿_せんのわたし.mp3', sr=SR, mono=True, offset=T0, duration=T1 - T0)
h, _ = librosa.effects.hpss(y, margin=3.0)
h = sosfiltfilt(butter(4, [350, 3200], 'bandpass', fs=SR, output='sos'), h)
hop = SR // 100
rms = librosa.feature.rms(y=h, frame_length=2048, hop_length=hop)[0]
f0, vf, vp = librosa.pyin(h, fmin=150, fmax=1000, sr=SR, frame_length=2048, hop_length=hop)
rms = rms / (np.percentile(rms, 98) + 1e-9)
env = np.clip(rms, 0, 1.2)
f0 = np.nan_to_num(f0, nan=0.0)
open('src/vocal_s3.js', 'w', encoding='utf-8').write(
    '// 由 tools/vocal_env.py 生成：S3 长音「か——」的人声包络（20.9 s 起，100 Hz）与音高（Hz，0 = 无声）\n'
    f'export const VOCAL_S3 = {{ t0: {T0}, fps: 100, env: {json.dumps([round(float(v), 3) for v in env])}, f0: {json.dumps([round(float(v), 1) for v in f0])} }};\n')
for a in np.arange(20.9, 25.2, 0.2):
    i = int((a - T0) * 100); print(f'{a:5.1f} env {env[i]:.2f} f0 {f0[i]:6.1f}')

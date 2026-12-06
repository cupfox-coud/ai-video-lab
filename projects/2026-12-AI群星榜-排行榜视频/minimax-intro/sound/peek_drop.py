# 精确定位 LUZ ROJA 的 drop：低频在 13.75–15.4 s 掉到 0（break），之后第一个低频起音
import os, numpy as np, librosa
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
y, sr = librosa.load(os.path.join(ROOT, '06_美术资产', '08_音乐', 'MiniMax BGM_LUZ ROJA.mp3'), sr=22050, mono=True)
hop = 64
S = np.abs(librosa.stft(y, n_fft=2048, hop_length=hop)); fq = librosa.fft_frequencies(sr=sr, n_fft=2048)
low = S[(fq >= 30) & (fq < 140)].sum(0); ft = librosa.frames_to_time(np.arange(S.shape[1]), sr=sr, hop_length=hop)
low /= low.max()
m = (ft > 15.0) & (ft < 18.0)
on = librosa.onset.onset_detect(onset_envelope=np.maximum(0, np.diff(np.log1p(low * 50), prepend=0)), sr=sr, hop_length=hop, units='time', delta=0.2)
print('low onsets 14-19.5', [round(float(t), 3) for t in on if 14 <= t <= 19.5])
i = np.where((ft > 15.2) & (low > 0.3))[0][0]; print('first low>0.3 after 15.2 s:', round(float(ft[i]), 3))

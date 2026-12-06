"""分析 MiniMax 开场 BGM（LUZ ROJA，Muse 同曲）：固定节拍网格、逐小节能量 / 底鼓 / 高频，找 drop。
输出 06_美术资产/08_音乐/MiniMax BGM_节拍.json 与 MiniMax BGM_结构.png。
  D:\\AIGC\\Comfyui-WF-2026.8.8\\python\\python.exe 07_视频工程/sound/minimax/ana_minimax.py
"""
import json, os
import numpy as np, librosa
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
MUS = os.path.join(ROOT, '06_美术资产', '08_音乐')
SRC = os.path.join(MUS, 'MiniMax BGM_LUZ ROJA.mp3')
SR = 22050
y, _ = librosa.load(SRC, sr=SR, mono=True)
dur = len(y) / SR
hop = 256
S = np.abs(librosa.stft(y, n_fft=2048, hop_length=hop))
fq = librosa.fft_frequencies(sr=SR, n_fft=2048)
ft = librosa.frames_to_time(np.arange(S.shape[1]), sr=SR, hop_length=hop)
band = lambda lo, hi: S[(fq >= lo) & (fq < hi)].sum(0)
flux = lambda b: np.maximum(0, np.diff(np.log1p(b), prepend=np.log1p(b[0])))
kick_on, snare_on, hat_on = flux(band(30, 140)), flux(band(1500, 5000)), flux(band(7000, 11000))
full_on = librosa.onset.onset_strength(y=y, sr=SR, hop_length=hop)
tempo0 = float(np.atleast_1d(librosa.beat.beat_track(onset_envelope=full_on, sr=SR, hop_length=hop)[0])[0])
best = (-1, None, None)
for bpm in np.arange(tempo0 - 0.6, tempo0 + 0.6, 0.01):
    q = 60 / bpm
    for ph in np.arange(0, q, 0.005):
        g = np.arange(ph, dur, q)
        idx = np.clip(np.round(g * SR / hop).astype(int), 0, len(kick_on) - 1)
        s = kick_on[idx].sum() + 0.5 * full_on[idx].sum()
        if s > best[0]: best = (s, bpm, ph)
_, BPM, PH = best
Q = 60 / BPM; BAR = 4 * Q
beats = np.arange(PH, dur, Q)
kb = np.array([kick_on[min(len(kick_on) - 1, int(round(t * SR / hop)))] for t in beats])
off = int(np.argmax([kb[k::4].sum() for k in range(4)]))
bars = beats[off::4]
rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=hop)[0]
low = band(30, 140); hi = band(5000, 11000)
def seg(x, a, b):
    i, j = np.searchsorted(ft, a), np.searchsorted(ft, b); return x[i:max(i + 1, j)]
rows = []
for k, b0 in enumerate(bars):
    b1 = b0 + BAR
    rows.append(dict(bar=k + 1, t=round(float(b0), 3), rms=float(seg(rms, b0, b1).mean()), low=float(seg(low, b0, b1).mean()), hi=float(seg(hi, b0, b1).mean()),
                     kicks=int(sum(1 for t in beats if b0 <= t < b1 and kick_on[min(len(kick_on)-1,int(round(t*SR/hop)))] > np.percentile(kick_on, 90)))))
for key in ('rms', 'low', 'hi'):
    m = max(r[key] for r in rows)
    for r in rows: r[key] = round(r[key] / m, 3)
# 底鼓精确起音（全曲前 60 s）
kon = librosa.onset.onset_detect(onset_envelope=kick_on, sr=SR, hop_length=hop, units='time', delta=0.15)
son = librosa.onset.onset_detect(onset_envelope=snare_on, sr=SR, hop_length=hop, units='time', delta=0.15)
out = dict(file=os.path.basename(SRC), duration_s=round(dur, 3), bpm=round(BPM, 2), fps=60,
           grid=dict(eighth_s=round(Q / 2, 4), quarter_s=round(Q, 4), bar_s=round(BAR, 4), phase_s=round(float(PH), 3)),
           bars=rows, kick_onsets=[round(float(t), 3) for t in kon if t < 90], snare_onsets=[round(float(t), 3) for t in son if t < 90])
json.dump(out, open(os.path.join(MUS, 'MiniMax BGM_节拍.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
fig, ax = plt.subplots(3, 1, figsize=(22, 9), sharex=True)
t2 = ft
ax[0].plot(t2, rms / rms.max(), lw=.5); ax[0].set_ylabel('rms')
ax[1].plot(t2, low / low.max(), lw=.5, c='r'); ax[1].set_ylabel('low')
ax[2].plot(t2, hi / hi.max(), lw=.5, c='g'); ax[2].set_ylabel('hi')
for a in ax:
    for b in bars: a.axvline(b, c='k', lw=.3, alpha=.4)
ax[2].set_xticks(np.arange(0, dur, 2))
plt.tight_layout(); plt.savefig(os.path.join(MUS, 'MiniMax BGM_结构.png'), dpi=80)
print('dur', round(dur, 2), 'bpm', round(BPM, 2), 'phase', round(float(PH), 3), 'bar', round(BAR, 3))
for r in rows[:40]: print(r)
# 14–19 s 的细节：用户说 16–17 s 有一个关键鼓点转折，用来卡进面板
print('kick onsets 12-20', [round(float(t), 3) for t in kon if 12 <= t <= 20])
print('snare onsets 12-20', [round(float(t), 3) for t in son if 12 <= t <= 20])
for t0 in np.arange(12, 20, 0.25):
    print(f'{t0:5.2f}  rms {seg(rms, t0, t0 + .25).mean() / rms.max():.2f}  low {seg(low, t0, t0 + .25).mean() / low.max():.2f}  hi {seg(hi, t0, t0 + .25).mean() / hi.max():.2f}')

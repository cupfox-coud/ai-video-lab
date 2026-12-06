"""成片总装第 2 步：按 remotion/src/FinalCut.tsx 的段表（帧数）把各段母带逐样本拼成整片声轨，并检查每个接缝。

  D:\\App\\Conda\\python.exe 07_视频工程/sound/final/assemble.py   → final/out/final_master.wav（48 kHz / 24-bit）+ seams.txt

每段已各自两遍 loudnorm 到 -15 LUFS，这里不再整体压缩/标准化，只拼接、核对。
接缝（2026-12-06 改稿：前五名每个开场前加名次闪卡）：
  片头 → R15：片头母带 14.933–15.000 s 本来就留黑净空，15.000 s 换成面板母带（底鼓第一次进来）
  R06 →［05］→ MiniMax、Muse →［03］→ GPT、Gemini →［01］→ Claude：上一段音乐淡出，闪卡是纯音效（吸气 → 砸落 → 甩音）
  MiniMax →［04］→ Muse：同一首 LUZ ROJA，闪卡里音乐接着放、在大字砸下的小节线跳 8 小节，正好接进 Muse 开头
  GPT →［02］→ Gemini：同一首，GPT 面板内跳 1 小节，闪卡放一小节，大字砸在小节线上，结尾正好是 Gemini 开头
  Claude → 结尾：Claude BGM 接着放到曲末
"""
import os
import sys
import numpy as np
import soundfile as sf
import pyloudnorm as pyln

HERE = os.path.dirname(os.path.abspath(__file__))
SOUND = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(SOUND))
sys.path.insert(0, SOUND)
from dsp import SR  # noqa: E402
from mix_lib import load_stereo, true_peak_db  # noqa: E402

FPS = 30
SPF = SR // FPS  # 1600
OUT = os.path.join(HERE, 'out')
A = lambda *p: os.path.join(ROOT, '06_美术资产', *p)

# (名称, 来源, 帧数, 参数) —— 帧数必须和 FinalCut.tsx 一致（含 STINGERS 名次闪卡）
#   来源是文件路径 = 现成母带；'sfx' = 纯音效闪卡；'bridge' = 同一首曲子接着放的闪卡；'outro' = Claude BGM 续放
SONG_LUZ = A('08_音乐', 'MiniMax BGM_LUZ ROJA.mp3')
SONG_GPT = A('08_音乐', 'GPT BGM_SIN RETROCEDER.mp3')
SONG_CLAUDE = A('08_音乐', 'Claude BGM.mp3')
SEGS = [
    ('片头 OpeningA', A('09_片头', 'A_plate', 'audio', 'opening_a_mix.wav'), 450, {}),
    ('R15–R06 面板（VIGOR）', os.path.join(OUT, 'panel_r15_r06_only_mix.wav'), 3060, {}),
    ('闪卡 05', 'sfx', 60, {'slam': 0.6}),
    ('#5 MiniMax + R05', os.path.join(OUT, 'minimax_full.wav'), 827, {}),
    # MiniMax 结尾 ≈ 原曲 27.567 s → 闪卡 0.679 s 处（第 15 小节线 28.246 s）跳 8 小节 → 闪卡结尾 = Muse 开头 44.460 s
    ('闪卡 04', 'bridge', 50, {'slam': 0.679, 'song': SONG_LUZ, 'prev_win': (24.0, 6.0), 'next_start': 44.46}),
    ('#4 Muse + R04', os.path.join(OUT, 'muse_full.wav'), 1045, {'head': (SONG_LUZ, 44.46)}),
    ('闪卡 03', 'sfx', 60, {'slam': 0.6}),
    ('#3 GPT + R03', os.path.join(OUT, 'gpt_full.wav'), 1178, {}),
    # GPT 结尾 ≈ 原曲 41.17 s（面板内跳 1 小节）→ 闪卡 0.778 s 处 = 第 22 小节线 41.949 s → 闪卡结尾 = Gemini 开头 43.090 s
    ('闪卡 02', 'bridge', 57, {'slam': 0.778, 'song': SONG_GPT, 'prev_win': (39.0, 3.5), 'next_start': 43.09}),
    ('#2 Gemini + R02', os.path.join(OUT, 'gemini_full.wav'), 1273, {'head': (SONG_GPT, 43.09)}),
    ('闪卡 01', 'sfx', 60, {'slam': 0.6}),
    ('#1 Claude + R01', os.path.join(OUT, 'claude_full.wav'), 1189, {}),
    ('结尾 Outro', 'outro', 648, {}),
]
TOTAL_FRAMES = 9957  # FinalCut 合成的总帧数（npx remotion compositions 实测）

OUTRO_FADE = (19.162, 21.281)  # 与 remotion/src/outro/timeline.ts 的 FADE、sound/outro/build_outro_music.py 一致


def db(x):
    return 20 * np.log10(max(float(x), 1e-12))


def rms_db(x):
    return db(np.sqrt(np.mean(x ** 2)) if x.size else 0)


def locate(mix, t0, t1, song_from, song_dur, song):
    """mix 的 [t0, t1) 在原曲里的位置（归一化互相关）和这段里音乐的增益（最小二乘）。返回 (mix 第 t0 秒 = 原曲第几秒, 增益)。"""
    from scipy.signal import correlate
    from bed import decode
    s = decode(song, song_from, song_dur)
    m = mix[:, int(t0 * SR):int(t1 * SR)]
    c = correlate(s.mean(0), m.mean(0), mode='valid', method='fft')
    nrm = np.sqrt(np.convolve(s.mean(0) ** 2, np.ones(m.shape[-1]), 'valid')) * np.linalg.norm(m.mean(0))
    k = int(np.argmax(c / (nrm + 1e-12)))
    ref = s[:, k:k + m.shape[-1]]
    return song_from + k / SR, float(np.sum(ref * m) / np.sum(ref ** 2))


def gain_at(mix, song, pos, t0=0.05, t1=2.8):
    """已知 mix 第 0 秒 = 原曲 pos 秒时，mix 里音乐的增益（最小二乘；音效与音乐不相关，不影响估计）。"""
    from bed import decode
    s = decode(song, pos + t0, t1 - t0)
    m = mix[:, int(t0 * SR):int(t0 * SR) + s.shape[-1]]
    return float(np.sum(s * m) / np.sum(s ** 2))


def cue(bus, name, at, gain_db):
    x = load_stereo(os.path.join(ROOT, '06_美术资产', '10_音效', name)) * 10 ** (gain_db / 20)
    i = int(round(at * SR))
    j = min(bus.shape[-1], i + x.shape[-1])
    if j > max(i, 0):
        bus[:, max(i, 0):j] += x[:, max(0, -i):j - i]


def stinger_sfx(n, slam, light=False):
    """名次闪卡音效：排名落定的「吸气 + 下坠」（面板 RANK 同款，0.55 s 吸气对准大字砸下）+ 片头的砸落重击 + 冲镜甩音。
    全部用已审过的归档音效（无金属「叮」）。light=True 时（底下有音乐）整体轻一些、不加冲刺声。"""
    dur = n / SR
    bus = np.zeros((2, n))
    if not light:
        cue(bus, 'opena_rush.wav', slam - 0.62, -4.0)
    cue(bus, 'panel_rank.wav', slam - 0.55, -2.0 if not light else -5.0)
    cue(bus, 'opena_drop.wav', slam, -1.5 if not light else -5.0)
    cue(bus, 'opena_whip.wav', dur - 0.40, -4.0 if not light else -7.0)
    return bus


def norm_to(x, lufs, tp_max=-2.0):
    from mix_lib import true_peak_db as tp
    l = pyln.Meter(SR).integrated_loudness(x.T)
    g = 10 ** ((lufs - l) / 20)
    y = x * g
    over = tp(y) - tp_max
    if over > 0:
        y *= 10 ** (-over / 20)
    return y


def make_sfx_stinger(frames, slam):
    n = frames * SPF
    x = norm_to(stinger_sfx(n, slam), -15.0)
    x[:, -int(0.01 * SR):] *= np.linspace(1, 0, int(0.01 * SR))
    x[:, :int(0.01 * SR)] *= np.linspace(0, 1, int(0.01 * SR))  # 冲刺声从 -0.02 s 起，被截在半个波形上：前面是静音，必须淡入
    print(f'  纯音效闪卡：{pyln.Meter(SR).integrated_loudness(x.T):.2f} LUFS，真峰值 {true_peak_db(x):.2f} dBTP')
    return x


def make_bridge(prev, frames, slam, song, prev_win, next_start, next_path):
    """同一首曲子的闪卡：从上一段结尾在原曲里的位置接着放，到大字砸下的那条小节线跳到 next_start - (闪卡剩余时长)，
    闪卡结尾正好是下一段开头的原曲位置；20 ms 交叉淡化，增益从上一段的音乐增益渐变到下一段的。上面再叠轻一档的闪卡音效。"""
    from bed import decode
    n = frames * SPF
    dur = n / SR
    end = prev.shape[-1] / SR
    p, g0 = locate(prev, end - 1.0, end, prev_win[0], prev_win[1], song)
    p_end = p + 1.0
    g1 = gain_at(load_stereo(next_path), song, next_start)
    X = int(0.020 * SR)
    ns = int(round(slam * SR))
    a = decode(song, p_end, slam + 0.05)[:, :ns + X]
    b0 = next_start - (dur - slam)
    b = decode(song, b0 - X / SR, dur - slam + X / SR + 0.05)[:, :n - ns + X]
    th = np.linspace(0, np.pi / 2, 2 * X)
    over = a[:, ns - X:ns + X] * np.cos(th) + b[:, :2 * X] * np.sin(th)
    mus = np.concatenate([a[:, :ns - X], over, b[:, 2 * X:]], axis=1)[:, :n]
    mus *= np.linspace(g0, g1, n)
    sfx = norm_to(stinger_sfx(n, slam, light=True), -19.0)
    print(f'  桥接闪卡：上一段结尾 = 原曲 {p_end:.4f}s（{db(g0):+.2f} dB），砸下处 {p_end + slam:.3f}s → 跳到 {b0:.3f}s（跳 {b0 - p_end - slam:+.3f}s），结尾 = 原曲 {next_start:.3f}s（{db(g1):+.2f} dB）')
    y = mus + sfx
    gs = 0.0
    while true_peak_db(y) > -2.0 and gs > -12:  # 音效叠在音乐上冲高了：只压音效，音乐不动
        gs -= 1.0
        y = mus + sfx * 10 ** (gs / 20)
    print(f'    闪卡音效 {gs:+.0f} dB，合计真峰值 {true_peak_db(y):.2f} dBTP')
    return y


def fix_head(x, song, pos, prev_tail):
    """下一段母带开头可能有 mp3 seek 留下的静音 / 淡入（Gemini 头 40 ms），前面闪卡的音乐又是连续接过来的：
    0–40 ms 换成原曲 pos 起的这一段（按这一段母带里的音乐增益），40–70 ms 交叉淡化回原母带。"""
    from bed import decode
    g = gain_at(x, song, pos)
    x0, x1 = int(0.040 * SR), int(0.070 * SR)
    br = decode(song, pos, 0.08)[:, :x1] * g
    out = x.copy()
    out[:, :x0] = br[:, :x0]
    w = np.linspace(0, 1, x1 - x0)
    out[:, x0:x1] = br[:, x0:x1] * (1 - w) + x[:, x0:x1] * w
    print(f'  开头补音：原曲 {pos:.3f}s 起 40 ms（{db(g):+.2f} dB），跨缝跳变 {float(np.abs(out[:, 0] - prev_tail).max()):.4f}')
    return out


def make_outro(claude, frames):
    """结尾数据总结只有音乐：Claude BGM 从 Claude 段结尾处接着放到曲末，19.162 → 21.281 s 余弦淡出（与画面淡出同步）。
    不用 06_美术资产/08_音乐/Outro_续播.wav：那条按 39.623 s、-4.8 dB 截的，比 Claude 母带里的音乐（loudnorm 后）约低 0.4 dB，
    起点也差 10 ms；这里用互相关找 Claude 段结尾在原曲里的确切位置和音乐增益，接缝处波形连续。"""
    from bed import decode
    end = claude.shape[-1] / SR
    p, g = locate(claude, end - 3.0, end, 34.5, 6.0, SONG_CLAUDE)
    p_end = p + 3.0
    n = frames * SPF
    x = decode(SONG_CLAUDE, p_end, n / SR + 0.05)[:, :n] * g
    env = np.ones(n)
    i0, i1 = int(OUTRO_FADE[0] * SR), int(OUTRO_FADE[1] * SR)
    env[i0:i1] = 0.5 * (1 + np.cos(np.pi * np.linspace(0, 1, i1 - i0)))
    env[i1:] = 0
    print(f'  Outro：Claude 段结尾 = 原曲 {p_end:.4f}s，音乐增益 {db(g):+.2f} dB，续放 {n / SR:.3f}s，{OUTRO_FADE[0]}→{OUTRO_FADE[1]}s 淡出')
    return x * env


def main():
    sys.path.insert(0, HERE)
    assert sum(s[2] for s in SEGS) == TOTAL_FRAMES, f'段表帧数 {sum(s[2] for s in SEGS)} ≠ FinalCut {TOTAL_FRAMES}'
    parts, bounds, cur = [], [], 0
    for k, (name, src, frames, opt) in enumerate(SEGS):
        if src == 'sfx':
            x = make_sfx_stinger(frames, opt['slam'])
        elif src == 'bridge':
            x = make_bridge(parts[-1], frames, opt['slam'], opt['song'], opt['prev_win'], opt['next_start'], SEGS[k + 1][1])
        elif src == 'outro':
            x = make_outro(parts[-1], frames)
        else:
            x = load_stereo(src)
            if 'head' in opt:
                x = fix_head(x, opt['head'][0], opt['head'][1], parts[-1][:, -1])
        n = frames * SPF
        seg = x[:, :n]
        short = n - seg.shape[-1]
        if short > 0:
            assert short <= SPF, f'{name} 母带比画面短 {short / SR:.3f}s'
            seg = np.pad(seg, ((0, 0), (0, short)))
        parts.append(seg)
        bounds.append((name, cur, cur + n))
        label = os.path.relpath(src, ROOT) if os.path.isabs(src) else {'sfx': '闪卡音效', 'bridge': '闪卡（音乐接续）', 'outro': 'Claude BGM.mp3 续放'}[src]
        print(f'{name:24s} {cur / SR:8.3f} – {(cur + n) / SR:8.3f}s  ({frames} 帧)  ← {label}' + (f'  补 {short} 样本静音' if short > 0 else ''))
        cur += n
    y = np.concatenate(parts, axis=1)

    # ---- 接缝检查 ----
    lines = ['接缝检查（时间 = 成片秒数）']
    hp = np.diff(y, axis=1)  # 一阶差分 ≈ 高通，突变/爆音会冲高
    for (na, _a0, a1), (nb, _b0, _b1) in zip(bounds[:-1], bounds[1:]):
        s = a1
        pre, post = y[:, s - int(0.4 * SR):s], y[:, s:s + int(0.4 * SR)]
        tail, head = y[:, s - int(0.05 * SR):s], y[:, s:s + int(0.05 * SR)]
        jump = float(np.abs(y[:, s] - y[:, s - 1]).max())
        w = hp[:, s - 240:s + 240]
        ctx = hp[:, s - int(0.3 * SR):s - 240]
        click = float(np.abs(w).max() / (np.percentile(np.abs(ctx), 99.5) + 1e-9))
        lines.append(f'{s / SR:8.3f}s  {na} → {nb}')
        lines.append(f'          切前 0.4s {rms_db(pre):6.1f} dB / 切前 50ms {rms_db(tail):6.1f} dB   切后 50ms {rms_db(head):6.1f} dB / 切后 0.4s {rms_db(post):6.1f} dB'
                     f'   跨缝样本跳变 {jump:.4f}   爆音指数 {click:.2f}（>3 要听）')

    # ---- 卡顿/断音扫描：400 ms 窗、50 ms 步长的电平，找 0.3 s 内骤降 > 18 dB 的地方 ----
    win, hop = int(0.4 * SR), int(0.05 * SR)
    mono = y.mean(0)
    lv = np.array([rms_db(mono[i:i + win]) for i in range(0, len(mono) - win, hop)])
    lines.append('\n电平骤降（0.3 s 内掉 > 18 dB；设计好的屏息/留黑也会列出来，逐条对照）')
    k = int(0.3 / 0.05)
    last = -99
    for i in range(len(lv) - k):
        d = lv[i] - lv[i + k:i + k + 1].min()
        if d > 18 and lv[i] > -45 and (i - last) * 0.05 > 1.0:
            t = (i + k) * hop / SR + 0.2
            seg = next(n for n, a, b in bounds if a <= t * SR < b)
            lines.append(f'  {t:8.2f}s  {lv[i]:6.1f} → {lv[i + k]:6.1f} dB   [{seg}]')
            last = i
    # 静音缺口（> 0.25 s 低于 -60 dBFS）
    lines.append('\n静音缺口（> 0.25 s 低于 -60 dB）')
    quiet = lv < -60
    i = 0
    while i < len(quiet):
        if quiet[i]:
            j = i
            while j < len(quiet) and quiet[j]:
                j += 1
            if (j - i) * 0.05 > 0.25:
                lines.append(f'  {i * hop / SR:8.2f} – {(j * hop + win) / SR:8.2f}s')
            i = j
        else:
            i += 1

    lufs = pyln.Meter(SR).integrated_loudness(y.T)
    tp = true_peak_db(y)
    peak = db(np.abs(y).max())
    lines.append(f'\n整片：{y.shape[-1] / SR:.3f}s（{y.shape[-1] // SPF} 帧）  {lufs:.2f} LUFS  真峰值 {tp:.2f} dBTP  采样峰值 {peak:.2f} dBFS')
    for name, a, b in bounds:
        lines.append(f'  {name:24s} {pyln.Meter(SR).integrated_loudness(y[:, a:b].T):6.2f} LUFS')
    assert y.shape[-1] == TOTAL_FRAMES * SPF
    assert tp < -1.0, f'真峰值 {tp:.2f} dBTP 过高'

    dst = os.path.join(OUT, 'final_master.wav')
    sf.write(dst, y.T, SR, subtype='PCM_24')
    rep = '\n'.join(lines)
    open(os.path.join(OUT, 'seams.txt'), 'w', encoding='utf-8').write(rep + '\n')
    print(rep)
    print(f'\n→ {dst}')


if __name__ == '__main__':
    main()

"""第 5 名 MiniMax · TAKE 5 片场物理拟音分层合成（Pass 1 / Pass 2）。
严格对齐 07_视频工程/remotion/src/intro_minimax/timeline.ts 与 segA/B/C.tsx：
  S1=0 (打字机), S2=2.241 (手绘铅笔+俯冲), S3=5.388 (飞入), CLAP=6.049 (合板+倒带),
  M4=6.55 (片门), 7.293 (低音震), S4=7.953 (印样红蜡笔), S5=9.198 (声轨),
  S6=11.103 (调色), S7=13.007 / CLAP2=13.077 (CUT制动), S8=13.75 (放映机静音段),
  P1=14.629, P2=15.116, DROP=15.569 (A♭1 51.9Hz 落进 R05)
原则：100% 写实片场材质、绝无叮铃与 beep、真峰值 <= -1.5 dBTP、低频 <120Hz 干声居中。

用法：
  D:\\App\\Conda\\python.exe 07_视频工程/sound/minimax/sfx.py --pass 1
  D:\\App\\Conda\\python.exe 07_视频工程/sound/minimax/sfx.py --pass 2
"""
import argparse
import os
import shutil
import sys
import numpy as np
import soundfile as sf
import pyloudnorm as pyln
from scipy.signal import lfilter, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
SOUND = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(SOUND))
sys.path.insert(0, SOUND)
from dsp import (
    SR, n_of, t_of, silence, place, db, norm,
    decay, attack, fade, glide, sine, noise,
    contact, resonate, filt, sweep, dc_block,
    pan, stereo, space, reverb, swell, compress, drive,
)

SFX_ARCHIVE = os.path.join(ROOT, '06_美术资产', '10_音效')


def pink_noise(n, rng):
    b = [0.049922035, -0.095993537, 0.050612699, -0.004408786]
    a = [1.0, -2.494956002, 2.017265875, -0.522189400]
    y = lfilter(b, a, rng.standard_normal(n + 2400))[2400:]
    return norm(y)


def air2(n, rng):
    return np.stack([pink_noise(n, rng), pink_noise(n, rng)])


def safe_resonate(exc, freqs, t60s, gains, hp_ratio=0.72):
    hp_hz = max(25.0, min(freqs) * hp_ratio)
    clean_exc = filt(exc, 'hp', hp_hz)
    return resonate(clean_exc, freqs, t60s, gains)


def split_reverb(x, ir, wet_db, split_hz=120.0, hp=180.0, lp=4800.0):
    st = stereo(x) if x.ndim == 2 else np.stack([x, x]) * 0.7071
    lo = filt(st, 'lp', split_hz)
    lo_mid = lo.mean(0)
    lo_center = np.stack([lo_mid, lo_mid])
    hi = st - lo
    wet = reverb(hi, ir, wet_db, hp=hp, lp=lp) - hi
    return lo_center + hi + wet


def true_peak_db(x):
    up = resample_poly(stereo(x), 4, 1, axis=-1)
    return float(20.0 * np.log10(np.abs(up).max() + 1e-12))


def measure_lufs(x):
    y = stereo(x)
    pad = max(0, SR - y.shape[-1])
    if pad > 0:
        y = np.pad(y, ((0, 0), (0, pad)))
    block = 0.1 if (x.shape[-1] / SR) < 2.0 else 0.4
    return float(pyln.Meter(SR, block_size=block).integrated_loudness(y.T))


def thump(n, f0, f1, tau, t60, amount, att=0.0015):
    s = sine(glide(n, f0, f1, tau)) * decay(n, t60) * attack(n, att)
    return norm(drive(s, amount))


def smooth_wander(n, rate_hz, rng):
    k = max(4, int(np.ceil((n / SR) * rate_hz)) + 2)
    pts = rng.uniform(-1.0, 1.0, k)
    x_pts = np.linspace(0, n - 1, k)
    idx = np.arange(n, dtype=float)
    pos = np.interp(idx, x_pts, np.arange(k))
    i0 = np.clip(np.floor(pos).astype(int), 0, k - 2)
    frac = 0.5 - 0.5 * np.cos(np.pi * (pos - i0))
    return pts[i0] * (1.0 - frac) + pts[i0 + 1] * frac


def safe_finish(x, hp=30.0, lp=12500.0, fin=0.0004, fout=0.025):
    st = stereo(x)
    y = filt(st, 'hp', hp)
    if lp < SR * 0.45:
        y = filt(y, 'lp', lp)
    y = dc_block(y)
    return fade(y, fin, fout)


def write_cue(out_dir, name, x, target_lufs, max_tp_db=-1.5):
    cur = measure_lufs(x)
    y = x * db(target_lufs - cur) if np.isfinite(cur) else norm(x) * db(-6.0)
    tp = true_peak_db(y)
    if tp > max_tp_db:
        y = y * db(max_tp_db - tp)
    path = os.path.join(out_dir, name)
    sf.write(path, y.T.astype(np.float32), SR, subtype='PCM_24')
    return path, measure_lufs(y), true_peak_db(y)


# ── 10 组片场 Cue 物理合成 ──

def cue_key(variant, p=1):
    """01_KEY_1..6: 老式机械打字机清脆干爽字锤击辊 + 胶木键帽落底 + 弹簧回弹（零拖泥沉闷，零金属叮）。"""
    rng = np.random.default_rng(100 + variant)
    sec = 0.095
    n = n_of(sec)
    mul = 0.92 + 0.036 * variant + rng.uniform(-0.02, 0.02)
    if p >= 2:
        # 1) 刚性字锤瞬间砸击橡胶滚筒 (t60 <= 9ms 纯物理机械清脆短簇，无音高)
        exc_clack = contact(n, 0.00028, rng, rough=0.42)
        platen = norm(safe_resonate(
            exc_clack,
            [980 * mul, 2350 * mul, 3850 * mul, 5400 * mul],
            [0.009, 0.006, 0.0038, 0.0022],
            [0.65, 1.0, 0.85, 0.45],
        ))
        # 2) 纸张拍击橡胶面瞬态空气
        paper_slap = norm(filt(noise(n, rng), 'bp', 3100 * mul, 1.1)) * attack(n, 0.0002) * decay(n, 0.0055)
        # 3) 胶木键帽木框触底短共振
        e_cap = contact(n, 0.0005, rng, rough=0.30)
        cap_body = norm(safe_resonate(e_cap, [360 * mul, 780 * mul], [0.011, 0.007], [0.7, 0.5]))
        strike = stereo(platen) * db(0) + stereo(paper_slap) * db(-2.5) + stereo(cap_body) * db(-6)

        # 4) 17ms 键杆弹簧微型回位点击
        ret_at = 0.017 + 0.0010 * variant
        e_ret = contact(n, 0.0004, rng, rough=0.25)
        ret_body = norm(safe_resonate(e_ret, [820 * mul, 1950 * mul, 3200 * mul], [0.006, 0.004, 0.0025], [0.6, 1.0, 0.5]))

        bus = silence(sec)
        place(bus, strike, 0.0)
        place(bus, stereo(ret_body) * db(-10), ret_at)
        ir = space(0.16, 0.003, 0.82, width=0.40, seed=11 + variant)
        y = split_reverb(bus, ir, wet_db=-14, split_hz=180, hp=240, lp=6200)
        y = compress(y, threshold=-18.0, ratio=3.0, attack_ms=0.8, release_ms=30.0)
        return safe_finish(y, hp=160.0, lp=9800.0, fin=0.0002, fout=0.016)

    exc = contact(n, 0.0006, rng, rough=0.32)
    roller = norm(safe_resonate(
        exc,
        [210 * mul, 520 * mul, 1080 * mul, 2150 * mul] if p >= 2 else [205 * mul, 470 * mul, 890 * mul, 1680 * mul],
        [0.013, 0.010, 0.006, 0.0035],
        [0.85, 0.92, 0.72, 0.42] if p >= 2 else [1.0, 0.78, 0.45, 0.22],
    ))
    paper_slap = norm(filt(pink_noise(n, rng), 'bp', 1850 * mul if p >= 2 else 1450 * mul, 1.2)) * attack(n, 0.00025) * decay(n, 0.007)
    punch = thump(n, 155 * mul, 72, 0.008, 0.015, 1.3, att=0.0004)
    strike = stereo(roller) * db(0) + stereo(paper_slap) * db(-4 if p >= 2 else -7) + stereo(punch) * db(-8 if p >= 2 else -6)

    # 键杆复位微弹 (19-25ms)
    ret_at = 0.019 + 0.0012 * variant
    e_ret = contact(n, 0.0006, rng, rough=0.25)
    ret_body = norm(safe_resonate(e_ret, [270 * mul, 680 * mul, 1450 * mul] if p >= 2 else [255 * mul, 610 * mul], [0.008, 0.005, 0.003] if p >= 2 else [0.009, 0.005], [1.0, 0.5, 0.25] if p >= 2 else [1.0, 0.4]))

    bus = silence(sec)
    place(bus, strike, 0.0)
    place(bus, stereo(ret_body) * db(-10), ret_at)
    ir = space(0.18, 0.003, 0.80, width=0.45, seed=11 + variant)
    y = split_reverb(bus, ir, wet_db=-14, split_hz=150, hp=220, lp=5200)
    if p >= 2:
        y = compress(y, threshold=-18.0, ratio=3.5, attack_ms=1.0, release_ms=35.0)
    return safe_finish(y, hp=45.0, lp=8500.0 if p >= 2 else 7500.0, fin=0.0003, fout=0.018)


def cue_carriage(p=1):
    """01B_CARRIAGE: 机械打字机推杆换行棘轮滑过 + 止挡闷停（绝对无叮铃！）。"""
    rng = np.random.default_rng(150)
    sec = 0.28
    n = n_of(sec)
    bus = silence(sec)
    # 9 齿棘轮从右推回
    ratchet_t = np.cumsum(np.linspace(0.014, 0.022, 9))
    ratchet_t = ratchet_t - ratchet_t[0]
    for i, at in enumerate(ratchet_t):
        if at > 0.175:
            break
        m = n_of(0.04)
        e = contact(m, 0.0005, rng, rough=0.35)
        f_r = 410 + 45 * (i % 3)
        tk = norm(safe_resonate(e, [f_r, f_r * 2.25], [0.009, 0.005], [1.0, 0.45]))
        pan_x = 0.35 - 0.7 * (i / 8.0)
        place(bus, pan(tk, pan_x) * db(-6 + 0.5 * i), at)
    # 0.185s 止挡金属橡皮块闷停
    m_stop = n_of(0.09)
    e_stop = contact(m_stop, 0.001, rng, rough=0.3)
    stop_res = norm(safe_resonate(e_stop, [235, 550, 1120], [0.024, 0.014, 0.007], [1.0, 0.6, 0.25]))
    stop_thud = thump(m_stop, 170, 82, 0.014, 0.032, 1.4, att=0.0005)
    place(bus, pan(norm(stop_res) * 0.7 + norm(stop_thud) * 0.7, -0.35) * db(-1), 0.185)
    ir = space(0.24, 0.004, 0.78, width=0.55, seed=151)
    y = split_reverb(bus, ir, wet_db=-13, split_hz=140, hp=220, lp=4500)
    return safe_finish(y, hp=40.0, lp=7800.0, fin=0.0004, fout=0.03)


def cue_script_whip(p=1):
    """01C_SCRIPT_WHIP (2.08–2.241s): 甩镜离开剧本的纸风切换。"""
    rng = np.random.default_rng(170)
    sec = 0.24
    n = n_of(sec)
    t = np.arange(n) / SR
    u = t / sec
    env = (np.sin(np.pi * u) ** 1.4)
    fc = 320 + 1850 * np.sin(np.pi * u)
    w = np.stack([sweep(c, 'bp', fc, 0.9) for c in air2(n, rng)]) * env
    lo = np.stack([sweep(c, 'bp', 110 + 160 * np.sin(np.pi * u), 1.1) for c in air2(n, rng)]) * env
    y = pan((norm(w) + db(-6) * norm(lo)).mean(0), np.linspace(0.6, -0.6, n))
    ir = space(0.35, 0.006, 0.75, width=0.8, seed=171)
    y = split_reverb(y, ir, wet_db=-12, split_hz=120, hp=220, lp=5200)
    return safe_finish(y, hp=45.0, lp=9000.0, fin=0.006, fout=0.04)


def cue_pencil(variant, p=1):
    """02_PENCIL_1..5 (S2 导演手绘五格分镜): 2B 软铅笔在粗纹剧本纸上快速往返排线。"""
    rng = np.random.default_rng(200 + variant)
    sec = 0.38 if variant < 5 else 0.30
    n = n_of(sec)
    t = np.arange(n) / SR
    strokes = 5 + (variant % 3)
    # 往返笔触的速度包络（每次起停有短暂换向谷底）
    phase = strokes * np.pi * (t / sec)
    stroke_env = np.abs(np.sin(phase)) ** 0.75 * np.sin(np.pi * t / sec) ** 0.4
    stroke_env *= 0.8 + 0.2 * smooth_wander(n, 22.0, rng)

    f_grit = ((1250 + 1150 * np.abs(np.sin(phase))) if p >= 2 else (1650 + 1450 * np.abs(np.sin(phase)))) * (0.94 + 0.03 * variant)
    grit_l = sweep(pink_noise(n, rng), 'bp', f_grit, 1.5) * stroke_env
    grit_r = sweep(pink_noise(n, rng), 'bp', f_grit * 1.03, 1.5) * stroke_env
    wood = filt(pink_noise(n, rng), 'bp', 520 + 40 * variant, 1.6) * stroke_env

    pan_wave = 0.28 * np.sin(phase)
    mono_core = norm(np.stack([grit_l, grit_r])).mean(0) + db(-6 if p >= 2 else -11) * norm(wood)
    y = pan(mono_core, pan_wave) * 0.75 + norm(np.stack([grit_l, grit_r])) * 0.25
    ir = space(0.16, 0.003, 0.82, width=0.45, seed=210 + variant)
    y = split_reverb(y, ir, wet_db=-15, split_hz=160, hp=280, lp=4800 if p >= 2 else 5500)
    return safe_finish(y, hp=65.0, lp=6800.0 if p >= 2 else 8200.0, fin=0.006, fout=0.04)


def cue_dive(p=1):
    """02B_DIVE (4.66–5.388s): 镜头俯冲第5格「?」贴纸近掠风压下潜。"""
    rng = np.random.default_rng(260)
    sec = 0.73
    n = n_of(sec)
    u = np.arange(n) / n
    env = (u ** 2.1) * decay(n, 0.12, start=0.66)
    hi = np.stack([sweep(c, 'lp', 280 * (2800 / 280) ** (u ** 1.4), 0.95) for c in air2(n, rng)])
    lo = np.stack([sweep(c, 'bp', 85 + 165 * (u ** 1.5), 1.2) for c in air2(n, rng)])
    y = (norm(hi) + db(-4) * norm(lo)) * env
    if p >= 2:
        # 增强中心聚焦度，使 side_db 落在 -5 dB 附近，兼容单声道播放
        m_mid = y.mean(0, keepdims=True)
        y = m_mid + 0.52 * (y - m_mid)
    ir = space(0.45, 0.008, 0.75, width=0.65 if p >= 2 else 0.9, seed=261)
    y = split_reverb(y, ir, wet_db=-11, split_hz=120, hp=200, lp=4800)
    return safe_finish(y, hp=35.0, lp=8500.0, fin=0.015, fout=0.04)


def cue_slate_fly(p=1):
    """03A_SLATE_FLY (5.388s): 场记板从纵深破风飞至脸前。"""
    rng = np.random.default_rng(301)
    sec = 0.48
    n = n_of(sec)
    u = np.arange(n) / n
    # 距离逼近在 0.34s 到达脸前
    t = np.arange(n) / SR
    dist = 1.0 / (1.0 + 28.0 * (t - 0.34) ** 2)
    env = (dist ** 1.3) * attack(n, 0.04) * decay(n, 0.16, start=0.34)
    fc = 210 + 860 * dist
    air_x = np.stack([sweep(c, 'bp', fc, 1.0) for c in air2(n, rng)]) * env
    y = pan(norm(air_x).mean(0), np.linspace(-0.45, 0.05, n)) * 0.7 + norm(air_x) * 0.3
    ir = space(0.4, 0.008, 0.74, width=0.85, seed=302)
    y = split_reverb(y, ir, wet_db=-12, split_hz=130, hp=200, lp=4200)
    return safe_finish(y, hp=45.0, lp=7800.0, fin=0.010, fout=0.06)


def cue_clap(p=1):
    """03B_CLAP (6.049s S级标志音): 硬木场记板干脆“啪”合板（扁平宽频木裂，非木鱼！）。"""
    rng = np.random.default_rng(320)
    sec = 0.65
    n = n_of(sec)
    # 1) 瞬间合板空气挤压爆裂
    crack_air = np.stack([
        filt(filt(0.55 * pink_noise(n, rng) + 0.45 * noise(n, rng), 'hp', 650), 'lp', 8200)
        for _ in range(2)
    ]) * attack(n, 0.0003) * decay(n, 0.018 if p >= 2 else 0.011)

    # 2) 硬木平板宽带多模态撞击（Pass 2 加宽接触脉冲并微延木板瞬态、控制 Crest 到 18-21 dB）
    exc = contact(n, 0.00048 if p >= 2 else 0.00032, rng, rough=0.48)
    wood_modes = [395, 760, 1290, 2180, 3420, 4900]
    wood_t60 = [0.026, 0.019, 0.014, 0.010, 0.006, 0.004] if p >= 2 else [0.018, 0.013, 0.010, 0.007, 0.0045, 0.003]
    wood_gain = [0.85, 1.0, 0.9, 0.78, 0.55, 0.35]
    wood_l = norm(safe_resonate(exc, wood_modes, wood_t60, wood_gain, hp_ratio=0.7))
    exc_r = contact(n, 0.00050 if p >= 2 else 0.00034, rng, rough=0.48)
    wood_r = norm(safe_resonate(exc_r, [f * 1.012 for f in wood_modes], wood_t60, wood_gain, hp_ratio=0.7))
    wood = np.stack([wood_l, wood_r])

    # 3) 板体实感扑击 (175->70Hz) + 2.5ms 铰链微震
    slap_low = thump(n, 178.0, 68.0, 0.010, 0.026 if p >= 2 else 0.022, 1.5, att=0.0004)
    hinge = norm(safe_resonate(contact(n, 0.00045, rng, rough=0.25), [1120, 2650], [0.014, 0.007], [1.0, 0.45]))

    bus = silence(sec)
    place(bus, norm(crack_air) * db(-1) + wood * db(0) + stereo(slap_low) * db(-4 if p >= 2 else -6), 0.0)
    place(bus, stereo(hinge) * db(-10 if p >= 2 else -12), 0.0025)
    if p >= 2:
        bus = drive(bus, 1.45)
        bus = compress(bus, threshold=-20.0, ratio=5.0, attack_ms=0.8, release_ms=55.0)
    # 真实摄影棚早反射（Pass 2 稍微加深早反射密度，让合板有力立于空间中）
    ir = space(0.50 if p >= 2 else 0.45, 0.006 if p >= 2 else 0.008, 0.56, width=0.85, seed=321)
    y = split_reverb(bus, ir, wet_db=-6 if p >= 2 else -9, split_hz=120, hp=200, lp=5800)
    return safe_finish(y, hp=45.0, lp=10500.0, fin=0.0003, fout=0.08)


def cue_rewind(p=1):
    """04_REWIND (6.049–6.550s): 35mm 胶片高速倒带齿孔刮擦 + 双片盘风声 + 离合刹停（禁用 beep）。"""
    rng = np.random.default_rng(401)
    sec = 0.525 if p >= 2 else 0.501
    n = n_of(sec)
    t = np.arange(n) / SR
    a = np.clip(t / 0.501, 0, 1)
    rate_hz = 46.0 + 150.0 * (a ** 1.65)
    brake = np.where(t > 0.465, np.clip(1.0 - (t - 0.465) / 0.036, 0.0, 1.0), 1.0)
    rate_hz = rate_hz * (0.25 + 0.75 * brake)
    phase = np.cumsum(rate_hz) / SR
    perf = np.maximum(0.0, np.sin(2 * np.pi * phase)) ** 8
    perf *= (0.75 + 0.25 * rng.uniform(0, 1, n))
    film_buzz = sweep(pink_noise(n, rng), 'bp', 1100 + 2100 * a, q=1.2) * (0.35 + 0.65 * perf)
    film_res = safe_resonate(perf * 0.4 + pink_noise(n, rng) * 0.2 * perf, [920, 1820, 3150], [0.007, 0.005, 0.003], [1.0, 0.7, 0.4])

    reel_l = sweep(pink_noise(n, rng), 'bp', 320 + 1450 * a, 1.4) * (0.6 + 0.4 * np.sin(2 * np.pi * (14 + 35 * a) * t))
    reel_r = sweep(pink_noise(n, rng), 'bp', 340 + 1520 * a, 1.4) * (0.6 + 0.4 * np.sin(2 * np.pi * (15 + 37 * a) * t))
    reel = norm(np.stack([reel_l, reel_r]))

    m_brk = n_of(0.055)
    brk_hit = norm(safe_resonate(contact(m_brk, 0.0007, rng, rough=0.3), [290, 740, 1520], [0.015, 0.009, 0.004], [1.0, 0.6, 0.25]))

    bus = silence(sec)
    place(bus, (stereo(norm(film_buzz + 0.4 * norm(film_res))) * db(-1) + reel * db(-5)) * brake, 0.0)
    place(bus, stereo(brk_hit) * db(-2 if p >= 2 else -3), 0.465)
    ir = space(0.28, 0.004, 0.75, width=0.75, seed=402)
    y = split_reverb(bus, ir, wet_db=-12, split_hz=130, hp=240, lp=6200)
    return safe_finish(y, hp=55.0, lp=9200.0, fin=0.003, fout=0.025 if p >= 2 else 0.012)


def cue_gate(p=1):
    """05A_GATE (6.550s M4开拍): 摄影机片门锁止咬合 + 暖光微气。"""
    rng = np.random.default_rng(501)
    sec = 0.24
    n = n_of(sec)
    e = contact(n, 0.0005, rng, rough=0.3)
    mech = norm(safe_resonate(e, [310, 850, 1820], [0.020, 0.011, 0.005], [1.0, 0.65, 0.3]))
    th = thump(n, 150, 66, 0.014, 0.035, 1.3, att=0.0004)
    air = norm(np.stack([sweep(c, 'bp', np.geomspace(1400, 480, n), 1.0) for c in air2(n, rng)])) * attack(n, 0.002) * decay(n, 0.11)
    y = stereo(mech) * db(-1) + stereo(th) * db(-5) + air * db(-10)
    ir = space(0.32, 0.005, 0.74, width=0.65, seed=502)
    y = split_reverb(y, ir, wet_db=-12, split_hz=130, hp=220, lp=4500)
    return safe_finish(y, hp=45.0, lp=8500.0, fin=0.0004, fout=0.03)


def cue_bass_thump(p=1):
    """05B_BASS_THUMP (7.293s): M4 镜头里低音震动。"""
    rng = np.random.default_rng(520)
    sec = 0.45
    n = n_of(sec)
    sub = thump(n, 88.0, 48.0, 0.038, 0.24, 1.5, att=0.002)
    air_low = norm(np.stack([filt(filt(c, 'lp', 240), 'hp', 48) for c in air2(n, rng)])) * attack(n, 0.003) * decay(n, 0.16)
    y = stereo(sub) * db(0) + air_low * db(-8)
    return safe_finish(y, hp=30.0, lp=1800.0, fin=0.001, fout=0.08)


def cue_wax(variant, p=1):
    """06_WAX_1..4 (7.993–8.917s 印样): 油性红蜡笔划过光面胶片印样的粘滞擦声。"""
    rng = np.random.default_rng(600 + variant)
    sec = 0.26
    n = n_of(sec)
    t = np.arange(n) / SR
    u = t / sec
    mul = 0.92 + 0.05 * variant
    # 粘滞阻尼包络（蜡笔擦在光滑赛璐珞片上的不规则滑阻感）
    stick_slip = 0.72 + 0.28 * np.sin(2 * np.pi * (38 + 5 * variant) * t + smooth_wander(n, 16, rng) * 2.0)
    env = np.sin(np.pi * u) ** 0.8 * stick_slip
    body_band = sweep(pink_noise(n, rng), 'bp', (780 + 450 * np.sin(np.pi * u)) * mul, 1.6) * env
    gloss_band = sweep(pink_noise(n, rng), 'bp', (2050 + 600 * (1 - u)) * mul, 1.5) * env
    mono_x = norm(body_band) + db(-6) * norm(gloss_band)
    pan_from = (-0.5, 0.0, 0.5, -0.25)[variant - 1]
    y = pan(mono_x, np.linspace(pan_from, pan_from + 0.35, n))
    ir = space(0.22, 0.004, 0.78, width=0.6, seed=610 + variant)
    y = split_reverb(y, ir, wet_db=-14, split_hz=150, hp=280, lp=4600)
    return safe_finish(y, hp=60.0, lp=7200.0, fin=0.004, fout=0.03)


def cue_pullcut(variant, p=1):
    """07A_PULLCUT_1..2 (9.198 / 11.103s): 35mm 胶片帧线高速拉片过门，克制避让高频军鼓。"""
    rng = np.random.default_rng(700 + variant)
    sec = 0.16
    n = n_of(sec)
    u = np.arange(n) / n
    env = np.sin(np.pi * u) ** 1.4
    air = np.stack([sweep(c, 'bp', (220 + 950 * np.sin(np.pi * u)) * (0.95 + 0.08 * variant), 1.0) for c in air2(n, rng)]) * env
    low = np.stack([filt(filt(c, 'lp', 280), 'hp', 60) for c in air2(n, rng)]) * env
    y = norm(air) + db(-5) * norm(low)
    if p >= 2:
        m_mid = y.mean(0, keepdims=True)
        y = m_mid + 0.48 * (y - m_mid)
    ir = space(0.25, 0.004, 0.78, width=0.55 if p >= 2 else 0.7, seed=710 + variant)
    y = split_reverb(y, ir, wet_db=-13, split_hz=120, hp=200, lp=3600)
    return safe_finish(y, hp=45.0, lp=5500.0, fin=0.004, fout=0.03)


def cue_mark_hit(p=1):
    """07B_MARK_HIT (10.565 / 11.285s): 声轨/调色段克制暗空间小落点。"""
    rng = np.random.default_rng(730)
    sec = 0.38
    n = n_of(sec)
    sub = thump(n, 108.0, 54.0, 0.025, 0.16, 1.3, att=0.002)
    puff = norm(np.stack([filt(filt(c, 'bp', 340, 0.9), 'hp', 70) for c in air2(n, rng)])) * attack(n, 0.003) * decay(n, 0.11)
    y = stereo(sub) * db(0) + puff * db(-7)
    ir = space(0.55, 0.010, 0.78, width=0.7, seed=731)
    y = split_reverb(y, ir, wet_db=-12, split_hz=120, hp=180, lp=2200)
    return safe_finish(y, hp=35.0, lp=4200.0, fin=0.002, fout=0.08)


def cue_cut_stop(p=1):
    """08_CUT_STOP (13.077s S级标志音): 双重合板重击 + 模拟胶片/磁带制动急停（TAKE 14→5）。"""
    rng = np.random.default_rng(801)
    sec = 0.78
    n = n_of(sec)
    # 重合板干脆拍击 + 胸腔实感
    clap_base = cue_clap(p)
    punch = thump(n, 118.0, 44.0, 0.032, 0.24, 1.9, att=0.001)

    # 20–620ms: 磁带/胶片制动下坠风声 + 滚轮减速微哒 (18Hz -> 3.5Hz 对应 TAKE 滚轮)
    m = n - n_of(0.02)
    t = np.arange(m) / SR
    u = t / (m / SR)
    tape_env = attack(m, 0.015) * decay(m, 0.38)
    tape_down = np.stack([
        sweep(c, 'bp', np.geomspace(520, 52, m), 1.3) for c in air2(m, rng)
    ]) * tape_env
    # 滚轮降速
    roll_rate = np.geomspace(22.0, 3.5, m)
    roll_ph = np.cumsum(roll_rate) / SR
    roll_ticks = (np.maximum(0.0, np.sin(2 * np.pi * roll_ph)) ** 18) * (1.0 - 0.65 * u) * decay(m, 0.45)
    roll_mech = norm(safe_resonate(roll_ticks, [240, 520], [0.012, 0.007], [1.0, 0.45]))

    bus = silence(sec)
    place(bus, clap_base * db(0), 0.0)
    place(bus, stereo(punch) * db(-2), 0.0)
    place(bus, norm(tape_down) * db(-5) + stereo(roll_mech) * db(-10), 0.02)
    ir = space(0.95, 0.015, 0.72, width=0.95, seed=802)
    y = split_reverb(bus, ir, wet_db=-9, split_hz=120, hp=180, lp=3800)
    return safe_finish(y, hp=30.0, lp=9500.0, fin=0.0003, fout=0.14)


def cue_projector(p=1):
    """09A_PROJECTOR (13.750–15.569s 静音段): 35mm 放映机 24fps 抓片棘爪咔哒节奏 + 胶卷盘风 + 暖灯弧空间。"""
    rng = np.random.default_rng(901)
    sec = 1.82
    n = n_of(sec)
    t = np.arange(n) / SR
    if p >= 2:
        # 1) 44 个离散 24fps 抓片棘爪/齿轮齿孔微颤（±1.5ms 自然机械抖动，绝不刺耳）
        claw_bus = silence(sec)
        tick_len = 0.014
        m_tick = n_of(tick_len)
        for k in range(44):
            at = 0.02 + k / 24.0 + rng.uniform(-0.0015, 0.0015)
            if at + tick_len >= sec:
                break
            e_t = contact(m_tick, 0.00035, rng, rough=0.45)
            film_snap = norm(filt(filt(noise(m_tick, rng), 'hp', 1500), 'lp', 3800)) * attack(m_tick, 0.0002) * decay(m_tick, 0.0022)
            claw_res = norm(safe_resonate(e_t, [520, 1780, 3200], [0.005, 0.0035, 0.002], [0.6, 1.0, 0.5]))
            tick = stereo(claw_res) * db(0) + stereo(film_snap) * db(-4)
            # 每 4 格微弱机械轮齿节律
            vel = db(rng.uniform(-2.5, 0.5) + (1.2 if k % 4 == 0 else 0.0))
            place(claw_bus, tick * vel, at)

        # 2) 左右供/收胶片盘旋转气流 (L 6.5Hz / R 7.3Hz)
        reel_l = filt(filt(pink_noise(n, rng), 'bp', 1150, 0.8), 'lp', 2200) * (0.65 + 0.35 * np.sin(2 * np.pi * 6.5 * t))
        reel_r = filt(filt(pink_noise(n, rng), 'bp', 1220, 0.8), 'lp', 2200) * (0.65 + 0.35 * np.sin(2 * np.pi * 7.3 * t + 1.1))
        reels = 0.65 * stereo(norm(reel_l + reel_r) * 0.5) + 0.35 * norm(np.stack([reel_l, reel_r]))

        # 3) 中置放映灯箱暖风底噪
        lamp_c = filt(filt(pink_noise(n, rng), 'bp', 380, 0.9), 'lp', 650) * (0.85 + 0.15 * smooth_wander(n, 4.0, rng))
        lamp = stereo(norm(lamp_c))

        y = norm(claw_bus) * db(0) + norm(reels) * db(-6.5) + lamp * db(-6.0)
        ir = space(0.85, 0.014, 0.72, width=0.55, seed=902)
        y = split_reverb(y, ir, wet_db=-10, split_hz=120, hp=220, lp=4200)
        return safe_finish(y, hp=95.0, lp=6200.0, fin=0.14, fout=0.22)

    pulse24 = 0.65 + 0.35 * (0.5 + 0.5 * np.sin(2 * np.pi * 24.0 * t)) ** 2.2
    wander = 0.85 + 0.15 * smooth_wander(n, 4.0, rng)
    if p >= 2:
        core = pink_noise(n, rng)
        mech_c = filt(filt(core, 'bp', 440, 1.1), 'lp', 1350) * pulse24 * wander
        mech_s = np.stack([filt(filt(c, 'bp', 460, 1.1), 'lp', 1350) for c in air2(n, rng)]) * pulse24 * wander
        mech = 0.72 * stereo(norm(mech_c)) + 0.28 * norm(mech_s)
    else:
        mech = np.stack([
            filt(filt(c, 'bp', 440, 1.1), 'lp', 1350) for c in air2(n, rng)
        ]) * pulse24 * wander
    arc_air = np.stack([
        filt(filt(c, 'bp', 950, 0.7), 'lp', 2800) for c in air2(n, rng)
    ])
    env = attack(n, 0.18) * np.where(t > 1.55, np.clip(1.0 - (t - 1.55) / 0.27, 0.0, 1.0), 1.0)
    y = (norm(mech) + db(-8) * norm(arc_air)) * env
    ir = space(1.3, 0.02, 0.75, width=0.65 if p >= 2 else 0.95, seed=902)
    y = split_reverb(y, ir, wet_db=-10 if p >= 2 else -8, split_hz=120, hp=200, lp=2800)
    return safe_finish(y, hp=65.0, lp=4200.0, fin=0.04, fout=0.05)


def cue_pre_hit(idx, p=1):
    """09B_PRE_HIT_1..2 (14.629 P1 / 15.116 P2): 影院暗场两次低频预备鼓（P1 叠红蜡笔圈 05）。"""
    rng = np.random.default_rng(920 + idx)
    sec = 0.55
    n = n_of(sec)
    if idx == 1:
        punch = thump(n, 110.0, 51.9, 0.032, 0.25, 1.6, att=0.002)
        air_low = norm(np.stack([filt(filt(c, 'lp', 260), 'hp', 48) for c in air2(n, rng)])) * attack(n, 0.004) * decay(n, 0.20)
        # 0.06s 起 0.26s 红蜡笔大圈环绕「05」
        m = n_of(0.28)
        u = np.arange(m) / m
        wax_env = np.sin(np.pi * u) ** 0.75 * (0.78 + 0.22 * np.sin(2 * np.pi * 42 * np.arange(m) / SR))
        wax = sweep(pink_noise(m, rng), 'bp', (780 + 480 * np.sin(np.pi * u)) if p >= 2 else (850 + 550 * np.sin(np.pi * u)), 1.5) * wax_env
        wax_pan = pan(norm(wax), -0.45 + 0.4 * np.sin(2 * np.pi * u))
        bus = silence(sec)
        place(bus, stereo(punch) * db(0) + air_low * db(-6), 0.0)
        place(bus, wax_pan * db(-7 if p >= 2 else -8), 0.055)
    else:
        punch = thump(n, 125.0, 49.0, 0.030, 0.28, 1.85, att=0.002)
        air_low = norm(np.stack([filt(filt(c, 'lp', 300), 'hp', 48) for c in air2(n, rng)])) * attack(n, 0.003) * decay(n, 0.22)
        bus = stereo(punch) * db(0) + air_low * db(-5)
    ir = space(1.2, 0.018, 0.74, width=0.85, seed=921 + idx)
    y = split_reverb(bus, ir, wet_db=-9, split_hz=120, hp=180, lp=3200)
    return safe_finish(y, hp=30.0, lp=6800.0, fin=0.002, fout=0.10)


def cue_riser(p=1):
    """09C_RISER (15.16–15.545s): 放映机过曝吸入（Pass 2 末段能量推顶至 0.35s 峰值，并收敛中心防咔嗒）。"""
    rng = np.random.default_rng(950)
    sec = 0.385 if p >= 2 else 0.375
    n = n_of(sec)
    u = np.arange(n) / n
    air = air2(n, rng)
    top_f = 5800 if p >= 2 else 4200
    if p >= 2:
        bright_u = (0.35 + 0.65 * (u ** 1.6)) * (u ** 2.2)
        sw_lp = np.stack([sweep(0.6 * noise(n, rng) + 0.4 * c, 'bp', 320 * (top_f / 320) ** (u ** 1.4), 0.9) for c in air]) * bright_u
        sw_rev = swell(norm(sw_lp) * decay(n, 0.14), space(1.5, 0.012, 0.65, width=0.6, seed=951), sec)
        y = norm(sw_lp) * db(0) + norm(sw_rev) * db(-7)
        m_mid = y.mean(0, keepdims=True)
        y = m_mid + 0.55 * (y - m_mid)
        return safe_finish(y, hp=35.0, lp=9500.0, fin=0.025, fout=0.028)
    sw_lp = np.stack([sweep(c, 'lp', 280 * (top_f / 280) ** (u ** 1.45), 0.9) for c in air]) * (u ** 2.0)
    ir = space(1.6, 0.015, 0.68, width=1.0, seed=951)
    sw_rev = swell(norm(sw_lp) * decay(n, 0.3), ir, sec)
    y = norm(sw_lp) * db(-2) + norm(sw_rev) * db(-4)
    return safe_finish(y, hp=35.0, lp=9500.0, fin=0.025, fout=0.006)


def cue_drop(p=1):
    """10_DROP (15.569s S级标志音): 胶片过曝爆开 + A♭1 (51.91Hz) 紧凑重击砸入 R05（0.85s 内收净）。"""
    rng = np.random.default_rng(1001)
    sec = 1.60
    n = n_of(sec)
    punch = thump(n, 155.0, 51.91, 0.028, 0.24, 2.2, att=0.0005)
    sub = thump(n, 95.0, 51.91, 0.065, 0.78, 1.7, att=0.002)
    gate_burst = norm(np.stack([filt(filt(c, 'hp', 800), 'lp', 7000) for c in air2(n, rng)])) * attack(n, 0.0004) * decay(n, 0.042 if p >= 2 else 0.036)
    bloom = norm(np.stack([sweep(c, 'bp', np.geomspace(2400 if p >= 2 else 2100, 360, n), 0.9) for c in air2(n, rng)])) * attack(n, 0.014) * decay(n, 0.60)

    dry = stereo(punch) * db(0) + stereo(sub) * db(0) + gate_burst * db(-5 if p >= 2 else -7) + bloom * db(-4 if p >= 2 else -6)
    par = compress(dry, threshold=-22.0, ratio=5.5, attack_ms=2.0, release_ms=90.0)
    y = dry * 0.82 + par * db(-8)
    ir = space(1.5, 0.020, 0.70, width=0.95, seed=1002)
    y = split_reverb(y, ir, wet_db=-6 if p >= 2 else -7, split_hz=120, hp=180, lp=3800 if p >= 2 else 3600)
    return safe_finish(y, hp=28.0, lp=10500.0, fin=0.0004, fout=0.35)


# ── 构建清单与执行 ──

def build_all(pass_num):
    out_dir = os.path.join(HERE, f'renders{pass_num}')
    os.makedirs(out_dir, exist_ok=True)
    items = [
        ('minimax_carriage.wav', cue_carriage(pass_num), -22.0),
        ('minimax_script_whip.wav', cue_script_whip(pass_num), -22.0),
        ('minimax_dive.wav', cue_dive(pass_num), -21.0),
        ('minimax_slate_fly.wav', cue_slate_fly(pass_num), -21.5),
        ('minimax_clap.wav', cue_clap(pass_num), -17.5),
        ('minimax_rewind.wav', cue_rewind(pass_num), -18.5),
        ('minimax_gate.wav', cue_gate(pass_num), -21.5),
        ('minimax_bass_thump.wav', cue_bass_thump(pass_num), -19.5),
        ('minimax_mark_hit.wav', cue_mark_hit(pass_num), -23.0),
        ('minimax_cut_stop.wav', cue_cut_stop(pass_num), -17.5),
        ('minimax_projector.wav', cue_projector(pass_num), -23.0 if pass_num >= 2 else -30.0),
        ('minimax_pre_hit_1.wav', cue_pre_hit(1, pass_num), -18.5),
        ('minimax_pre_hit_2.wav', cue_pre_hit(2, pass_num), -18.0),
        ('minimax_riser.wav', cue_riser(pass_num), -19.5),
        ('minimax_drop.wav', cue_drop(pass_num), -16.5),
    ]
    for v in range(1, 7):
        items.append((f'minimax_key_{v}.wav', cue_key(v, pass_num), -21.0))
    for v in range(1, 6):
        items.append((f'minimax_pencil_{v}.wav', cue_pencil(v, pass_num), -23.0))
    for v in range(1, 5):
        items.append((f'minimax_wax_{v}.wav', cue_wax(v, pass_num), -23.0))
    for v in range(1, 3):
        items.append((f'minimax_pullcut_{v}.wav', cue_pullcut(v, pass_num), -23.0))

    print(f'=== MiniMax Pass {pass_num} -> {out_dir} ===')
    for fname, wav_x, target in items:
        p_out, lufs_v, tp_v = write_cue(out_dir, fname, wav_x, target)
        print(f'  {fname:26s} dur={wav_x.shape[-1]/SR:5.2f}s  LUFS={lufs_v:6.1f}  TP={tp_v:5.1f} dBTP')

    if pass_num == 2:
        os.makedirs(SFX_ARCHIVE, exist_ok=True)
        for fname, _, _ in items:
            shutil.copy2(os.path.join(out_dir, fname), os.path.join(SFX_ARCHIVE, fname))
        print(f'-> Archived {len(items)} files to {SFX_ARCHIVE}')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--pass', dest='pass_num', type=int, choices=[1, 2], default=1)
    args = ap.parse_args()
    build_all(args.pass_num)

"""GPT 开场《古龙 · 吞金》SFX 分层合成（Pass 1 / Pass 2，对齐 intro_gpt/timeline.ts）。"""
import argparse
import os
import shutil
import sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SOUND = os.path.dirname(HERE)
sys.path.insert(0, SOUND)

from sfx_lib import (
    SR, SFX_ARCHIVE, n_of, silence, place, db, norm,
    decay, attack, fade, noise, contact, filt, sweep, dc_block,
    drive, pan, stereo, space, swell, compress,
    pink_noise, air2, safe_resonate, split_reverb,
    thump, smooth_wander, safe_finish, write_cue,
    bowed_air_chord,
)


def cue_code_warp(p=1):
    """01A_CODE_WARP (0–1.950s): 绿色代码平原高速掠飞微颤 + 末 0.45s 跃迁急加速。"""
    rng = np.random.default_rng(101)
    sec = 1.95
    n = n_of(sec)
    t = np.arange(n) / SR
    u = t / sec
    flutter = np.stack([
        filt(filt(c, 'bp', 1750, 0.9), 'lp', 3600) * (0.65 + 0.35 * np.sin(2 * np.pi * (18 + 26 * (u ** 2)) * t))
        for c in air2(n, rng)
    ])
    # 末 0.45s 跃迁压迫推升
    warp_u = np.clip((t - 1.50) / 0.45, 0.0, 1.0)
    warp_air = np.stack([sweep(c, 'bp', 380 + 2800 * (warp_u ** 1.6), 1.0) for c in air2(n, rng)]) * (warp_u ** 1.8)
    warp_sub = sweep(pink_noise(n, rng), 'bp', 44 + 54 * (warp_u ** 1.5), 2.2) * (0.15 + 0.85 * (warp_u ** 1.6))
    bus = norm(flutter) * db(-5) * (0.4 + 0.6 * u) + norm(warp_air) * db(-1) + stereo(norm(warp_sub)) * db(-4)
    if p >= 2:
        mid = bus.mean(0, keepdims=True)
        bus = mid + 0.44 * (bus - mid)
    ir = space(0.9, 0.014, 0.72, width=0.50 if p >= 2 else 0.65, seed=102)
    y = split_reverb(bus, ir, wet_db=-9, split_hz=120, hp=200, lp=5800)
    y = safe_finish(y, hp=35.0, lp=8600.0, fin=0.04, fout=0.032)
    m = min(n, n_of(0.02))
    y[:, -m:] *= np.cos(0.5 * np.pi * np.linspace(0, 1, m))
    return y


def cue_gen_step(var_idx, p=1):
    """01B_GEN_STEP_1..3: 机械滚轮/里程表版本定档清脆咔嗒（非电子叮）。"""
    rng = np.random.default_rng(140 + var_idx)
    sec = 0.22
    n = n_of(sec)
    mul = 0.94 + 0.045 * var_idx
    body = thump(n, 145.0 * mul, 58.0, 0.012, 0.028, 1.5, att=0.0004)
    exc = contact(n, 0.00035, rng, rough=0.35)
    detent = norm(safe_resonate(exc, [290 * mul, 730 * mul, 1680 * mul], [0.012, 0.008, 0.004], [0.9, 1.0, 0.5]))
    if p >= 2:
        bus = stereo(body) * db(-6.5) + stereo(detent) * db(1.5)
        bus = compress(bus, threshold=-20.0, ratio=3.5, attack_ms=0.8, release_ms=35.0)
    else:
        bus = stereo(body) * db(-3) + stereo(detent) * db(0)
    ir = space(0.24, 0.004, 0.78, width=0.55, seed=141 + var_idx)
    y = split_reverb(bus, ir, wet_db=-12, split_hz=120, hp=220, lp=5200)
    return safe_finish(y, hp=40.0, lp=8200.0, fin=0.0003, fout=0.04)


def cue_paper_tear(p=1):
    """02_PAPER_TEAR (1.950s): 报纸头版甩开铺屏与紧凑电传短簇。"""
    rng = np.random.default_rng(201)
    sec = 0.38
    n = n_of(sec)
    u = np.arange(n) / n
    whip = sweep(pink_noise(n, rng), 'bp', 950 + 2400 * (u ** 0.75), 1.1) * attack(n, 0.002) * decay(n, 0.075)
    paper_body = thump(n, 145.0, 58.0, 0.015, 0.036, 1.4, att=0.0005)
    bus = pan(norm(whip), np.linspace(-0.25, 0.30, n)) * db(0) + stereo(paper_body) * db(-3)
    m_t = n_of(0.025)
    for k, at in enumerate([0.04, 0.075, 0.115, 0.155]):
        tk = norm(safe_resonate(contact(m_t, 0.0003, rng, rough=0.4), [1150 + k * 90, 2400], [0.007, 0.004], [1.0, 0.45]))
        place(bus, pan(tk, -0.2 + 0.13 * k) * db(-6 - k), at)
    ir = space(0.38, 0.006, 0.76, width=0.60, seed=202)
    y = split_reverb(bus, ir, wet_db=-11, split_hz=120, hp=220, lp=5800)
    return safe_finish(y, hp=40.0, lp=8800.0, fin=0.0004, fout=0.05)


def cue_claw(var_idx, p=1):
    """CLAW_1..3 (贯穿标志音): 捕食者极速裂空风切 + G1=49Hz 胸腔撕裂，零金属剑鸣。"""
    rng = np.random.default_rng(260 + var_idx)
    sec = 0.34
    n = n_of(sec)
    u = np.arange(n) / n
    pitch_mul = 0.94 + 0.05 * var_idx
    air = air2(n, rng)
    slice_w = np.stack([sweep(c, 'bp', np.geomspace(4600 * pitch_mul, 620, n), 1.0) for c in air]) * attack(n, 0.0005) * decay(n, 0.055)
    rip = norm(np.stack([filt(filt(c, 'hp', 1200), 'lp', 4600) for c in air2(n, rng)])) * attack(n, 0.0003) * decay(n, 0.028)
    chest = thump(n, 155.0 * pitch_mul, 49.0, 0.022, 0.11, 1.85, att=0.0004)
    bus = norm(slice_w) * db(0) + rip * db(-3) + stereo(chest) * db(-1)
    mid = bus.mean(0, keepdims=True)
    bus = mid + 0.60 * (bus - mid)
    ir = space(0.48, 0.007, 0.70, width=0.65, seed=261 + var_idx)
    y = split_reverb(bus, ir, wet_db=-9, split_hz=120, hp=220, lp=5800)
    return safe_finish(y, hp=30.0, lp=9800.0, fin=0.0003, fout=0.055)


def cue_stamp(idx, p=1):
    """03_STAMP_1..3 ($157B->$300B->$500B): 重型凹版印钞钢印砸落（随估值递增厚度）。"""
    rng = np.random.default_rng(300 + idx)
    sec = 0.32
    n = n_of(sec)
    w_mul = 1.08 - 0.06 * idx  # 估值越往后音色越沉重
    body = thump(n, 165.0 * w_mul, 49.0, 0.022, 0.075, 1.85, att=0.0005)
    exc = contact(n, 0.0004, rng, rough=0.38)
    steel = norm(safe_resonate(exc, [320 * w_mul, 790 * w_mul, 1620 * w_mul], [0.013, 0.008, 0.004], [0.85, 1.0, 0.5]))
    engrave = norm(filt(pink_noise(n, rng), 'bp', 2100 * w_mul, 1.0)) * attack(n, 0.0003) * decay(n, 0.012)
    if p >= 2:
        bus = stereo(body) * db(-3.5) + stereo(steel) * db(0.5) + stereo(engrave) * db(-1.5)
        bus = compress(bus, threshold=-19.0, ratio=3.5, attack_ms=0.8, release_ms=40.0)
    else:
        bus = stereo(body) * db(0) + stereo(steel) * db(-2.5) + stereo(engrave) * db(-4.5)
    ir = space(0.40, 0.006, 0.74, width=0.60, seed=301 + idx)
    y = split_reverb(bus, ir, wet_db=-11, split_hz=120, hp=220, lp=5200)
    return safe_finish(y, hp=30.0, lp=8600.0, fin=0.0004, fout=0.055)


def cue_terra_wind(p=1):
    """04_TERRA_WIND (5.747–7.663s): 高原山脊凌厉寒风，KICKS[6]处翻涌并于特写收束。"""
    rng = np.random.default_rng(401)
    sec = 1.92
    n = n_of(sec)
    t = np.arange(n) / SR
    gust = 0.45 + 0.55 * np.exp(-((t - 0.72) / 0.28) ** 2) - 0.25 * np.clip((t - 1.22) / 0.65, 0, 1)
    wind_mid = sweep(pink_noise(n, rng), 'bp', 320 + 620 * gust, 1.1) * gust
    wind_hi = np.stack([filt(filt(c, 'hp', 900), 'lp', 2800) * (0.4 + 0.6 * smooth_wander(n, 2.2, rng)) for c in air2(n, rng)]) * gust
    bus = stereo(norm(wind_mid)) * db(-1) + norm(wind_hi) * db(-4)
    ir = space(1.5, 0.020, 0.74, width=0.65, seed=402)
    y = split_reverb(bus, ir, wet_db=-9, split_hz=120, hp=200, lp=4800)
    return safe_finish(y, hp=45.0, lp=6800.0, fin=0.08, fout=0.14)


def cue_shatter(p=1):
    """05B_SHATTER (9.568s S级): 三道龙爪斩碎 #1 Claude（黑曜石硬岩碎裂感+G1冲击，无玻璃铃音）。"""
    rng = np.random.default_rng(501)
    sec = 0.52
    n = n_of(sec)
    bus = silence(sec)
    shock = thump(n, 175.0, 49.0, 0.024, 0.14, 2.0, att=0.0004)
    e0 = contact(n, 0.00028, rng, rough=0.48)
    crack = norm(safe_resonate(e0, [850, 1920, 3350], [0.014, 0.009, 0.005], [0.85, 1.0, 0.55]))
    air_rend = norm(np.stack([sweep(c, 'bp', np.geomspace(4400, 580, n), 0.9) for c in air2(n, rng)])) * attack(n, 0.0004) * decay(n, 0.05)
    place(bus, stereo(shock) * db(0) + stereo(crack) * db(-1) + air_rend * db(-2.5), 0.0)
    m_s = n_of(0.03)
    for k in range(14):
        at = 0.015 + 0.24 * (rng.random() ** 1.3)
        f_sh = rng.uniform(1100, 3400)
        sh = norm(safe_resonate(contact(m_s, 0.0003, rng, rough=0.45), [f_sh, f_sh * 1.45], [0.006, 0.003], [1.0, 0.4]))
        place(bus, pan(sh, rng.uniform(-0.65, 0.65)) * db(-8 - 7 * (at / 0.26)), at)
    bus = drive(bus, 1.35)
    bus = compress(bus, threshold=-19.0, ratio=4.5, attack_ms=0.8, release_ms=50.0)
    ir = space(0.9, 0.012, 0.68, width=0.72, seed=502)
    y = split_reverb(bus, ir, wet_db=-8, split_hz=120, hp=220, lp=5800)
    return safe_finish(y, hp=30.0, lp=9800.0, fin=0.0003, fout=0.09)


def cue_solar_burn(p=1):
    """06_SOLAR_BURN (9.568–11.472s): 太阳等离子暗涌 -> 10.762s 日面灼穿白炽沸腾。"""
    rng = np.random.default_rng(601)
    sec = 1.90
    n = n_of(sec)
    t = np.arange(n) / SR
    flare = np.clip((t - 1.19) / 0.52, 0.0, 1.0) ** 1.6
    roar = stereo(norm(drive(filt(filt(pink_noise(n, rng), 'hp', 46), 'lp', 220), 1.6))) * (0.25 + 0.75 * flare)
    hiss = np.stack([sweep(c, 'bp', 750 + 3100 * flare, 0.9) for c in air2(n, rng)]) * (0.15 + 0.85 * flare)
    bus = roar * db(-1) + norm(hiss) * db(-4)
    bus *= np.where(t > 1.72, np.clip(1.0 - (t - 1.72) / 0.18, 0.0, 1.0), 1.0)
    ir = space(1.5, 0.018, 0.72, width=0.68, seed=602)
    y = split_reverb(bus, ir, wet_db=-8, split_hz=120, hp=200, lp=5600)
    return safe_finish(y, hp=35.0, lp=7800.0, fin=0.04, fout=0.06)


def cue_draco_stars(p=1):
    """07_DRACO_STARS (11.472–13.200s): 天龙座 Gm 深空和声 + 13 星链连结 + 1.183s 睁眼低沉震动。"""
    rng = np.random.default_rng(701)
    sec = 1.73
    n = n_of(sec)
    halo = bowed_air_chord(n, [392.00, 587.33, 932.33], [34, 38, 42], [0.85, 1.0, 0.65], rng, wander_hz=1.5, width=0.58)
    bus = halo * attack(n, 0.15) * db(-3)
    m_s = n_of(0.11)
    su = np.arange(m_s) / m_s
    for k in range(13):
        at = 0.05 + k * 0.085
        st = norm(sweep(pink_noise(m_s, rng), 'bp', 950 + 1650 * su, 4.5)) * (np.sin(np.pi * su) ** 1.3)
        place(bus, pan(st, -0.45 + 0.9 * (k / 12.0)) * db(-6), at)
    eyes = thump(n_of(0.45), 115.0, 49.0, 0.032, 0.18, 1.65, att=0.002)
    place(bus, stereo(eyes) * db(-1), 1.183)
    ir = space(1.5, 0.018, 0.74, width=0.65, seed=702)
    y = split_reverb(bus, ir, wet_db=-8, split_hz=120, hp=200, lp=5600)
    return safe_finish(y, hp=35.0, lp=7600.0, fin=0.05, fout=0.14)


def cue_dragon_wake(p=1):
    """08A_DRAGON_WAKE (13.200–14.318s): 低频抽空下的巨龙舒展膜翼风压与低沉震颤。"""
    rng = np.random.default_rng(801)
    sec = 1.12
    n = n_of(sec)
    u = np.arange(n) / n
    wing = np.stack([sweep(c, 'bp', 95 + 340 * np.sin(np.pi * u), 1.1) for c in air2(n, rng)]) * (0.3 + 0.7 * np.sin(np.pi * u))
    rumble = stereo(norm(drive(filt(filt(pink_noise(n, rng), 'hp', 46), 'lp', 145), 1.4))) * (0.3 + 0.7 * (u ** 1.3))
    bus = norm(wing) * db(-2) + rumble * db(-3)
    if p >= 2:
        mid = bus.mean(0, keepdims=True)
        bus = mid + 0.45 * (bus - mid)
    ir = space(1.2, 0.016, 0.74, width=0.45 if p >= 2 else 0.62, seed=802)
    y = split_reverb(bus, ir, wet_db=-8, split_hz=120, hp=200, lp=4200)
    return safe_finish(y, hp=35.0, lp=5800.0, fin=0.08, fout=0.08)


def cue_oath_lock(p=1):
    """08B_OATH_LOCK (14.318s LOCK): GPT 剪影定名，铁闸锁沉重定鼎一击。"""
    rng = np.random.default_rng(840)
    sec = 0.42
    n = n_of(sec)
    punch = thump(n, 160.0, 49.0, 0.025, 0.14, 1.9, att=0.0004)
    lock_cl = norm(safe_resonate(contact(n, 0.0004, rng, rough=0.4), [240, 620, 1420], [0.018, 0.011, 0.005], [1.0, 0.8, 0.45]))
    if p >= 2:
        bus = stereo(punch) * db(-2.5) + stereo(lock_cl) * db(1.5)
        bus = drive(bus, 1.35)
        bus = compress(bus, threshold=-18.0, ratio=4.0, attack_ms=0.8, release_ms=45.0)
    else:
        bus = stereo(punch) * db(0) + stereo(lock_cl) * db(-2)
    ir = space(0.85, 0.012, 0.70, width=0.65, seed=841)
    y = split_reverb(bus, ir, wet_db=-8, split_hz=120, hp=200, lp=4800)
    return safe_finish(y, hp=30.0, lp=8200.0, fin=0.0004, fout=0.07)


def cue_crimson_oath(p=1):
    """08C_CRIMSON_OATH (14.556–15.265s S级): 猩红誓言燃烧爆裂 -> 末 0.38s 猛推贴脸反吸进 Drop。"""
    rng = np.random.default_rng(870)
    sec = 0.72
    n = n_of(sec)
    t = np.arange(n) / SR
    bus = silence(sec)
    # 0.00-0.42s 猩红灼烧爆裂，顺接末段反吸消除中段断谷
    ember_fire = norm(np.stack([filt(filt(c, 'bp', 1150, 0.9), 'lp', 3800) for c in air2(n, rng)])) * attack(n, 0.012) * decay(n, 0.36 if p >= 2 else 0.28)
    place(bus, ember_fire * db(-1 if p >= 2 else -2), 0.0)
    push_start = 0.14 if p >= 2 else 0.30
    push_u = np.clip((t - push_start) / (sec - push_start - 0.02), 0.0, 1.0)
    bright_u = (0.35 + 0.65 * (push_u ** 1.4)) * (push_u ** (1.7 if p >= 2 else 2.0))
    air = air2(n, rng)
    sw = np.stack([sweep(0.5 * noise(n, rng) + 0.5 * c, 'bp', 340 * (5200 / 340) ** (push_u ** 1.35), 0.9) for c in air]) * bright_u
    sw_rev = swell(norm(sw) * decay(n, 0.18), space(1.5, 0.014, 0.66, width=0.60, seed=871), sec)
    place(bus, norm(sw) * db(0) + norm(sw_rev) * db(-6), 0.0)
    mid = bus.mean(0, keepdims=True)
    bus = mid + 0.55 * (bus - mid)
    y = safe_finish(bus, hp=40.0, lp=9200.0, fin=0.01, fout=0.032)
    m = min(n, n_of(0.022))
    y[:, -m:] *= np.cos(0.5 * np.pi * np.linspace(0, 1, m))
    return y


def cue_drop(p=1):
    """09_DROP (15.270s S级): G1 (49.0Hz) 重龙着陆 + 白金星紫过曝冲击（0.72s 收净让位 R03）。"""
    rng = np.random.default_rng(901)
    sec = 1.65
    n = n_of(sec)
    punch = thump(n, 170.0, 49.0, 0.028, 0.24, 2.15, att=0.0005)
    sub = thump(n, 92.0, 49.0, 0.065, 0.72, 1.7, att=0.002)
    burst = norm(np.stack([filt(filt(c, 'hp', 850), 'lp', 6500) for c in air2(n, rng)])) * attack(n, 0.0005) * decay(n, 0.042)
    bloom = norm(np.stack([sweep(c, 'bp', np.geomspace(2600, 380, n), 0.9) for c in air2(n, rng)])) * attack(n, 0.012) * decay(n, 0.58)
    dry = stereo(punch) * db(0) + stereo(sub) * db(0) + burst * db(-5) + bloom * db(-4)
    par = compress(dry, threshold=-22.0, ratio=5.0, attack_ms=2.0, release_ms=90.0)
    y = dry * 0.82 + par * db(-8)
    ir = space(1.6, 0.022, 0.68, width=0.75, seed=902)
    y = split_reverb(y, ir, wet_db=-6, split_hz=120, hp=200, lp=4200)
    return safe_finish(y, hp=28.0, lp=9800.0, fin=0.0004, fout=0.35)


def build_all(pass_num):
    out_dir = os.path.join(HERE, f'renders{pass_num}')
    os.makedirs(out_dir, exist_ok=True)
    items = [
        ('gpt_code_warp.wav', cue_code_warp(pass_num), -22.0),
        ('gpt_paper_tear.wav', cue_paper_tear(pass_num), -20.0),
        ('gpt_terra_wind.wav', cue_terra_wind(pass_num), -23.0),
        ('gpt_shatter.wav', cue_shatter(pass_num), -17.5),
        ('gpt_solar_burn.wav', cue_solar_burn(pass_num), -20.0),
        ('gpt_draco_stars.wav', cue_draco_stars(pass_num), -21.0),
        ('gpt_dragon_wake.wav', cue_dragon_wake(pass_num), -22.0),
        ('gpt_oath_lock.wav', cue_oath_lock(pass_num), -18.0),
        ('gpt_crimson_oath.wav', cue_crimson_oath(pass_num), -18.0),
        ('gpt_drop.wav', cue_drop(pass_num), -16.5),
    ]
    for v in range(1, 4):
        items.append((f'gpt_gen_step_{v}.wav', cue_gen_step(v, pass_num), -21.0))
        items.append((f'gpt_claw_{v}.wav', cue_claw(v, pass_num), -18.5))
        items.append((f'gpt_stamp_{v}.wav', cue_stamp(v, pass_num), -20.0))

    print(f'=== GPT Pass {pass_num} -> {out_dir} ===')
    for fname, wav_x, target in items:
        _, lufs_v, tp_v = write_cue(out_dir, fname, wav_x, target)
        print(f'  {fname:22s} dur={wav_x.shape[-1]/SR:5.2f}s  LUFS={lufs_v:6.1f}  TP={tp_v:5.1f} dBTP')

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

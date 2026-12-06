"""Muse 开场《缪斯手稿 · 醒来》SFX 分层合成（Pass 1 / Pass 2，对齐 intro_muse/timeline.ts）。"""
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
    bowed_air_chord, plucked_gut,
)


def cue_night_air(p=1):
    """01A_NIGHT_AIR (0–3.50s): 长眠蓝晒窗外夜风 + A♭m 长曝光星轨微弱气晕。"""
    rng = np.random.default_rng(101)
    sec = 3.50
    n = n_of(sec)
    t = np.arange(n) / SR
    breeze = np.stack([
        filt(filt(c, 'bp', 240, 0.9), 'lp', 680) * (0.7 + 0.3 * smooth_wander(n, 1.2, rng))
        for c in air2(n, rng)
    ])
    if p >= 2:
        bm = breeze.mean(0, keepdims=True)
        breeze = bm + 0.40 * (breeze - bm)
    halo = bowed_air_chord(n, [415.30, 622.25, 932.33], [36, 40, 44], [0.85, 1.0, 0.65], rng, wander_hz=1.2, width=0.36 if p >= 2 else 0.55)
    env = attack(n, 0.25) * (0.85 + 0.15 * np.sin(np.pi * t / sec))
    bus = (norm(breeze) * db(-4) + halo * db(-3)) * env
    ir = space(1.6, 0.020, 0.76, width=0.45 if p >= 2 else 0.60, seed=102)
    y = split_reverb(bus, ir, wet_db=-9, split_hz=120, hp=200, lp=4200)
    return safe_finish(y, hp=45.0, lp=6200.0, fin=0.25, fout=0.35)


def cue_blink(p=1):
    """01B_BLINK: 慵懒眨眼瞬间的丝绒呼吸轻拂。"""
    rng = np.random.default_rng(120)
    sec = 0.45
    n = n_of(sec)
    u = np.arange(n) / n
    env = np.sin(np.pi * u) ** 1.6
    fc = 280 + 620 * np.sin(np.pi * u)
    w = np.stack([sweep(c, 'bp', fc, 1.2) for c in air2(n, rng)]) * env
    mid = w.mean(0, keepdims=True)
    y = norm(mid + 0.50 * (w - mid))
    ir = space(0.4, 0.008, 0.78, width=0.55, seed=121)
    y = split_reverb(y, ir, wet_db=-11, split_hz=120, hp=200, lp=3200)
    return safe_finish(y, hp=60.0, lp=4200.0, fin=0.04, fout=0.08)


def cue_press(var_idx, p=1):
    """02_PRESS_1..4: 铸铁活字铅印砸入厚棉纸（LLAMA 1->4），重实闷锤+纸纤维压痕。"""
    rng = np.random.default_rng(200 + var_idx)
    sec = 0.26
    n = n_of(sec)
    mul = 0.92 + 0.045 * var_idx
    body = thump(n, 130.0 * mul, 52.0, 0.018, 0.045, 1.65, att=0.0005)
    exc = contact(n, 0.00045, rng, rough=0.38)
    latch = norm(safe_resonate(exc, [385 * mul, 910 * mul, 1820 * mul], [0.013, 0.008, 0.004], [0.85, 1.0, 0.55]))
    paper = norm(filt(pink_noise(n, rng), 'bp', 1850 * mul if p >= 2 else 1750 * mul, 1.1)) * attack(n, 0.0003) * decay(n, 0.013 if p >= 2 else 0.011)
    if p >= 2:
        bus = stereo(body) * db(-3.5) + stereo(latch) * db(0.5) + stereo(paper) * db(-1.5)
        bus = compress(bus, threshold=-20.0, ratio=3.5, attack_ms=0.8, release_ms=40.0)
    else:
        bus = stereo(body) * db(0) + stereo(latch) * db(-2.5) + stereo(paper) * db(-4.5)
    ir = space(0.32, 0.005, 0.76, width=0.60, seed=201 + var_idx)
    y = split_reverb(bus, ir, wet_db=-12, split_hz=120, hp=220, lp=4800)
    return safe_finish(y, hp=35.0, lp=8200.0, fin=0.0004, fout=0.045)


def cue_ink_strike(p=1):
    """03A_INK_STRIKE: 羊皮纸上粗豪毛笔划掉 OPEN WEIGHTS 的湿润拖擦与墨滴溅射。"""
    rng = np.random.default_rng(301)
    sec = 0.38
    n = n_of(sec)
    u = np.arange(n) / n
    brush_env = np.sin(np.pi * np.clip(u / 0.72, 0, 1)) ** 0.9 * np.where(u < 0.72, 1.0, 0.0)
    brush = sweep(pink_noise(n, rng), 'bp', 520 + 2100 * (u ** 0.8), 1.0) * brush_env
    bus = silence(sec)
    place(bus, pan(norm(brush), np.linspace(-0.35, 0.45, n)) * db(0), 0.0)
    # 末段飞白墨滴（短促湿润微粒，非金属叮）
    m_d = n_of(0.03)
    for k, at in enumerate([0.21, 0.245, 0.285]):
        e_d = contact(m_d, 0.0005, rng, rough=0.35)
        dr = norm(safe_resonate(e_d, [680 + k * 140, 1450], [0.007, 0.004], [1.0, 0.45]))
        place(bus, pan(dr, 0.25 + 0.1 * k) * db(-8 - 2 * k), at)
    ir = space(0.38, 0.006, 0.75, width=0.65, seed=302)
    y = split_reverb(bus, ir, wet_db=-11, split_hz=120, hp=220, lp=5200)
    return safe_finish(y, hp=55.0, lp=7800.0, fin=0.008, fout=0.05)


def cue_snip(p=1):
    """03B_SNIP (6.230 -> 6.320s S级): 金剪刀 90ms 合刃咬合 -> 0.090s 干脆剪断白毛线 + 暗场静坠。"""
    rng = np.random.default_rng(350)
    sec = 0.42
    n = n_of(sec)
    bus = silence(sec)
    # 0-90ms 双刃擦合前引
    m_pre = n_of(0.090)
    pu = np.arange(m_pre) / m_pre
    scrape = sweep(pink_noise(m_pre, rng), 'bp', 1900 + 2400 * (pu ** 1.3), 1.4) * (pu ** 1.4)
    place(bus, pan(norm(scrape), np.linspace(-0.2, 0.0, m_pre)) * db(-1.5 if p >= 2 else -4), 0.0)

    # 0.090s 剪刃合拢瞬态 + 紧绷毛线崩断
    m_cut = n_of(0.33)
    e_cut = contact(m_cut, 0.00028, rng, rough=0.42)
    shears = norm(safe_resonate(e_cut, [1220, 2750, 4450], [0.011, 0.007, 0.004], [0.95, 1.0, 0.55]))
    snap_air = norm(filt(noise(m_cut, rng), 'bp', 3200, 1.1)) * attack(m_cut, 0.0002) * decay(m_cut, 0.007)
    yarn_tear = norm(filt(pink_noise(m_cut, rng), 'bp', 1050, 0.9)) * attack(m_cut, 0.001) * decay(m_cut, 0.028)
    drop_sub = thump(m_cut, 125.0, 52.0, 0.018, 0.085, 1.5, att=0.0004)
    place(bus, stereo(shears) * db(0) + stereo(snap_air) * db(-3) + stereo(yarn_tear) * db(-4) + stereo(drop_sub) * db(-4 if p >= 2 else -3), 0.090)

    if p >= 2:
        bus = compress(bus, threshold=-18.0, ratio=3.5, attack_ms=0.8, release_ms=45.0)
    ir = space(0.50, 0.007, 0.72, width=0.65, seed=351)
    y = split_reverb(bus, ir, wet_db=-9, split_hz=120, hp=220, lp=5800)
    return safe_finish(y, hp=40.0, lp=9600.0, fin=0.004, fout=0.08)


def cue_chisel(p=1):
    """04_CHISEL (8.020s S级): 钢凿猛击大理石檐壁凿出 X + 左右飞溅石屑。"""
    rng = np.random.default_rng(401)
    sec = 0.58
    n = n_of(sec)
    bus = silence(sec)
    # 主击：刚性钢凿石块爆裂
    stone_thud = thump(n, 175.0, 58.0, 0.018, 0.075, 1.8, att=0.0004)
    e_hit = contact(n, 0.00032, rng, rough=0.48)
    chisel_res = norm(safe_resonate(e_hit, [1150, 2320, 3850], [0.014, 0.009, 0.005], [0.9, 1.0, 0.55]))
    dust_burst = norm(filt(pink_noise(n, rng), 'bp', 2100, 0.9)) * attack(n, 0.0004) * decay(n, 0.032)
    if p >= 2:
        place(bus, stereo(stone_thud) * db(-2.5) + stereo(chisel_res) * db(2.0) + stereo(dust_burst) * db(-2.5), 0.0)
    else:
        place(bus, stereo(stone_thud) * db(0) + stereo(chisel_res) * db(-1) + stereo(dust_burst) * db(-4), 0.0)

    # 18 粒大理石碎屑飞落
    m_c = n_of(0.028)
    for k in range(18):
        at = 0.035 + 0.36 * (rng.random() ** 1.4)
        if at + 0.028 >= sec:
            continue
        f_chip = rng.uniform(1950, 4100)
        e_c = contact(m_c, 0.00035, rng, rough=0.45)
        chip = norm(safe_resonate(e_c, [f_chip, f_chip * 1.68], [0.005, 0.003], [1.0, 0.4]))
        pan_x = rng.uniform(-0.65, 0.65)
        place(bus, pan(chip, pan_x) * db((-7.5 if p >= 2 else -10.0) - 6 * (at / 0.40)), at)

    if p >= 2:
        bus = drive(bus, 1.35)
        bus = compress(bus, threshold=-19.0, ratio=4.5, attack_ms=0.8, release_ms=50.0)
    ir = space(0.85, 0.012, 0.68, width=0.72, seed=402)
    y = split_reverb(bus, ir, wet_db=-8, split_hz=120, hp=220, lp=5800)
    return safe_finish(y, hp=35.0, lp=9800.0, fin=0.0004, fout=0.09)


def cue_pluck(idx, p=1):
    """05_PLUCK_1..5: 古希腊羊肠竖琴弦（A♭m 五声温暖指腹拨弦+木共鸣箱，非金属叮）。"""
    rng = np.random.default_rng(500 + idx)
    freqs = [311.13, 369.99, 415.30, 493.88, 622.25]  # E♭4, G♭4, A♭4, B4, E♭5
    f0 = freqs[(idx - 1) % len(freqs)]
    sec = 0.65
    n = n_of(sec)
    gut = plucked_gut(n, f0, t60=0.42, brightness=2100.0, rng=rng)
    finger = norm(filt(pink_noise(n, rng), 'bp', 950, 1.3)) * attack(n, 0.001) * decay(n, 0.009)
    bus = stereo(gut) * db(0) + stereo(finger) * db(-10)
    ir = space(0.95, 0.014, 0.72, width=0.68, seed=510 + idx)
    y = split_reverb(bus, ir, wet_db=-9, split_hz=120, hp=200, lp=4600)
    return safe_finish(y, hp=85.0, lp=6800.0, fin=0.001, fout=0.10)


def cue_loom(var_idx, p=1):
    """06_LOOM_1..4: 手工木织机梭子穿经线划过 + 木筘打纬沉响。"""
    rng = np.random.default_rng(600 + var_idx)
    sec = 0.26
    n = n_of(sec)
    mul = 0.94 + 0.04 * var_idx
    m_z = n_of(0.11)
    zu = np.arange(m_z) / m_z
    shuttle = sweep(pink_noise(m_z, rng), 'bp', 680 * mul + 1600 * np.sin(np.pi * zu), 1.3) * (np.sin(np.pi * zu) ** 1.1)
    e_b = contact(n, 0.00055, rng, rough=0.36)
    beater = norm(safe_resonate(e_b, [365 * mul, 890 * mul, 1720 * mul], [0.014, 0.009, 0.005], [1.0, 0.85, 0.45]))
    b_thud = thump(n, 145 * mul, 68.0, 0.012, 0.030, 1.4, att=0.0004)
    bus = silence(sec)
    place(bus, pan(norm(shuttle), np.linspace(-0.35, 0.35, m_z)) * db(-3), 0.0)
    place(bus, stereo(beater) * db(0) + stereo(b_thud) * db(-4), 0.075)
    ir = space(0.35, 0.006, 0.76, width=0.60, seed=610 + var_idx)
    y = split_reverb(bus, ir, wet_db=-11, split_hz=120, hp=220, lp=4800)
    return safe_finish(y, hp=45.0, lp=7800.0, fin=0.004, fout=0.05)


def cue_lyra_stars(p=1):
    """07A_LYRA_STARS (13.020–14.480s): 天琴座星图 A♭m 气晕 + 5 条星线依次丝绒连结。"""
    rng = np.random.default_rng(701)
    sec = 1.55
    n = n_of(sec)
    halo = bowed_air_chord(n, [415.30, 622.25, 830.61, 987.77], [34, 38, 42, 44], [0.75, 1.0, 0.85, 0.55], rng, wander_hz=1.6, width=0.58)
    bus = halo * attack(n, 0.16) * (1.0 - 0.15 * (np.arange(n) / n))
    # EDGES 连线时刻 (相对 T.S7=13.020): 0.01, 0.38, 0.73, 1.21, 1.44 -> 前 1.4s 内 5 束丝绒划星
    m_f = n_of(0.18)
    fu = np.arange(m_f) / m_f
    for k, at in enumerate([0.01, 0.38, 0.73, 1.21, 1.34]):
        fil = norm(sweep(pink_noise(m_f, rng), 'bp', 900 + 1800 * fu, 4.0)) * (np.sin(np.pi * fu) ** 1.3)
        place(bus, pan(fil, -0.35 + 0.18 * k) * db(-4), at)
    ir = space(1.5, 0.018, 0.74, width=0.65, seed=702)
    y = split_reverb(bus, ir, wet_db=-8, split_hz=120, hp=220, lp=5800)
    return safe_finish(y, hp=60.0, lp=7800.0, fin=0.04, fout=0.14)


def cue_knot(p=1):
    """07B_KNOT (14.460s): 她将毛线打成 ∞ 结并一拉收紧。"""
    rng = np.random.default_rng(750)
    sec = 0.48
    n = n_of(sec)
    t = np.arange(n) / SR
    u = t / sec
    cinch = sweep(pink_noise(n, rng), 'bp', 680 + 1800 * (u ** 1.4), 1.4) * (np.sin(np.pi * u) ** 1.1)
    bus = pan(norm(cinch), np.linspace(0.35, 0.0, n)) * db(-2)
    lock_t = thump(n_of(0.20), 140.0, 62.0, 0.016, 0.055, 1.4, att=0.001)
    place(bus, stereo(lock_t) * db(-3), 0.25)
    ir = space(0.45, 0.008, 0.74, width=0.55, seed=751)
    y = split_reverb(bus, ir, wet_db=-10, split_hz=120, hp=200, lp=4800)
    return safe_finish(y, hp=40.0, lp=7200.0, fin=0.012, fout=0.07)


def cue_awake_eye(p=1):
    """08A_AWAKE_EYE (15.290s S级): 1/8000 快门清脆释放 + ∞ 环绕金风 + A♭m 醒来暖芒。"""
    rng = np.random.default_rng(801)
    sec = 1.05
    n = n_of(sec)
    e_sh = contact(n, 0.00025, rng, rough=0.35)
    shutter = norm(safe_resonate(e_sh, [850, 2150, 4100], [0.009, 0.006, 0.003], [0.85, 1.0, 0.55]))
    gold_halo = bowed_air_chord(n, [311.13, 415.30, 493.88, 622.25], [32, 36, 40, 44], [0.7, 1.0, 0.85, 0.75], rng, wander_hz=2.0, width=0.55 if p >= 2 else 0.62)
    gold_halo *= attack(n, 0.03) * decay(n, 0.52)
    m_sw = n_of(0.55)
    su = np.arange(m_sw) / m_sw
    inf_sw = pan(norm(sweep(pink_noise(m_sw, rng), 'bp', (520 + 1350 * np.sin(np.pi * su)) if p >= 2 else (750 + 2100 * np.sin(np.pi * su)), 1.3)) * (np.sin(np.pi * su) ** 1.1), np.sin(2 * np.pi * su) * 0.45)
    bus = silence(sec)
    place(bus, stereo(shutter) * db(1.5 if p >= 2 else 0) + gold_halo * db(-2.5), 0.0)
    place(bus, inf_sw * db(-5.5 if p >= 2 else -5), 0.04)
    ir = space(1.4, 0.018, 0.72, width=0.65 if p >= 2 else 0.72, seed=802)
    y = split_reverb(bus, ir, wet_db=-7, split_hz=120, hp=220, lp=6200)
    return safe_finish(y, hp=55.0, lp=8600.0, fin=0.0004, fout=0.18)


def cue_riser(p=1):
    """08B_RISER (15.760–16.360–16.820s): 月桂金光过曝前升（0.60s 抵 T.RISER 峰，后 0.25s 平滑推满过曝进 Drop）。"""
    rng = np.random.default_rng(850)
    sec = 0.85
    n = n_of(sec)
    u = np.arange(n) / n
    bright_u = (0.35 + 0.65 * (u ** 1.5)) * (u ** 2.1)
    air = air2(n, rng)
    sw = np.stack([sweep(0.55 * noise(n, rng) + 0.45 * c, 'bp', 340 * (5200 / 340) ** (u ** 1.35), 0.9) for c in air]) * bright_u
    sw_rev = swell(norm(sw) * decay(n, 0.22), space(1.5, 0.014, 0.66, width=0.60, seed=851), sec)
    y = norm(sw) * db(0) + norm(sw_rev) * db(-6)
    mid = y.mean(0, keepdims=True)
    y = mid + 0.55 * (y - mid)
    y = safe_finish(y, hp=40.0, lp=9000.0, fin=0.04, fout=0.045)
    m = min(n, n_of(0.025))
    y[:, -m:] *= np.cos(0.5 * np.pi * np.linspace(0, 1, m))
    return y


def cue_drop(p=1):
    """09_DROP (16.830s S级): A♭1 (51.91Hz) 重坠切入 R04 蓝调面板（Sub t60=0.72s 不撞 17.78s panel_rank）。"""
    rng = np.random.default_rng(901)
    sec = 1.65
    n = n_of(sec)
    punch = thump(n, 155.0, 51.91, 0.028, 0.24, 2.1, att=0.0005)
    sub = thump(n, 95.0, 51.91, 0.065, 0.72, 1.65, att=0.002)
    flash_air = norm(np.stack([sweep(c, 'bp', np.geomspace(3400, 420, n), 0.9) for c in air2(n, rng)])) * attack(n, 0.008) * decay(n, 0.58)
    gold_chord = bowed_air_chord(n, [415.30, 622.25, 932.33], [36, 40, 44], [0.85, 1.0, 0.55], rng, width=0.62) * attack(n, 0.015) * decay(n, 0.52)
    dry = stereo(punch) * db(0) + stereo(sub) * db(0) + flash_air * db(-4) + gold_chord * db(-5)
    par = compress(dry, threshold=-22.0, ratio=5.0, attack_ms=2.0, release_ms=90.0)
    y = dry * 0.82 + par * db(-8)
    ir = space(1.6, 0.022, 0.68, width=0.75, seed=902)
    y = split_reverb(y, ir, wet_db=-6, split_hz=120, hp=200, lp=4200)
    return safe_finish(y, hp=28.0, lp=9800.0, fin=0.0004, fout=0.35)


def build_all(pass_num):
    out_dir = os.path.join(HERE, f'renders{pass_num}')
    os.makedirs(out_dir, exist_ok=True)
    items = [
        ('muse_night_air.wav', cue_night_air(pass_num), -25.0),
        ('muse_blink.wav', cue_blink(pass_num), -24.0),
        ('muse_ink_strike.wav', cue_ink_strike(pass_num), -22.0),
        ('muse_snip.wav', cue_snip(pass_num), -18.5),
        ('muse_chisel.wav', cue_chisel(pass_num), -18.0),
        ('muse_lyra_stars.wav', cue_lyra_stars(pass_num), -22.0),
        ('muse_knot.wav', cue_knot(pass_num), -21.0),
        ('muse_awake_eye.wav', cue_awake_eye(pass_num), -19.5),
        ('muse_riser.wav', cue_riser(pass_num), -19.5),
        ('muse_drop.wav', cue_drop(pass_num), -16.5),
    ]
    for v in range(1, 5):
        items.append((f'muse_press_{v}.wav', cue_press(v, pass_num), -20.0))
        items.append((f'muse_loom_{v}.wav', cue_loom(v, pass_num), -22.0))
    for v in range(1, 6):
        items.append((f'muse_pluck_{v}.wav', cue_pluck(v, pass_num), -21.0))

    print(f'=== Muse Pass {pass_num} -> {out_dir} ===')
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

"""Gemini 开场《极其》SFX 分层合成（Pass 1 / Pass 2，对齐 intro_gemini/timeline.ts）。"""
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
    decay, attack, fade, glide, sine, noise, contact, filt, sweep, dc_block,
    drive, pan, stereo, space, swell, compress,
    pink_noise, air2, safe_resonate, split_reverb,
    thump, smooth_wander, safe_finish, write_cue,
    bowed_air_chord,
)


def cue_ticket_stamp(var_idx, p=1):
    """01A_TICKET_STAMP_1..3 (0.22s): 厚磅演唱会卡纸压印钝响（非电子叮）。"""
    rng = np.random.default_rng(110 + var_idx)
    sec = 0.22
    n = n_of(sec)
    mul = 0.94 + 0.055 * var_idx
    body = thump(n, 155.0 * mul, 62.0, 0.011, 0.032, 1.45, att=0.0005)
    exc = contact(n, 0.00045, rng, rough=0.42)
    card = norm(safe_resonate(exc, [240 * mul, 540 * mul, 1320 * mul], [0.016, 0.010, 0.005], [0.95, 1.0, 0.45]))
    air_slap = filt(pink_noise(n, rng), 'bp', 1450 * mul, 1.2) * decay(n, 0.022) * attack(n, 0.0005)
    bus = stereo(body) * db(-4.5) + stereo(card) * db(-0.5) + stereo(norm(air_slap)) * db(-5.5)
    if p >= 2:
        bus = compress(bus, threshold=-23.5, ratio=4.2, attack_ms=0.6, release_ms=35.0)
    ir = space(0.24, 0.004, 0.72, width=0.48 if p >= 2 else 0.65, seed=115 + var_idx)
    y = split_reverb(bus, ir, wet_db=-12, split_hz=120, hp=220, lp=4800)
    return safe_finish(y, hp=38.0, lp=7800.0, fin=0.0004, fout=0.035)


def cue_ticket_tear(p=1):
    """01B_TICKET_TEAR (0.38s): 沿齿孔撕下副券（连续锯齿纸纤维撕裂）。"""
    rng = np.random.default_rng(120)
    sec = 0.38
    n = n_of(sec)
    t = np.arange(n) / SR
    u = t / sec
    # 齿孔微脉冲包络（约 34 颗齿依次断开 + 连续弧线收敛，无中段孤立撞击）
    teeth = 0.50 + 0.50 * (0.5 - 0.5 * np.cos(2 * np.pi * (32 + 42 * u) * t)) ** 0.75
    rip = sweep(pink_noise(n, rng), 'bp', 1350 + 2700 * (u ** 0.8), 1.35) * teeth * decay(n, 0.13) * attack(n, 0.004)
    snap = thump(n, 175.0, 72.0, 0.009, 0.022, 1.3, att=0.0005)
    bus = pan(norm(rip), np.linspace(-0.22, 0.28, n)) * db(0) + stereo(snap) * db(-6.0)
    if p == 1:
        place(bus, stereo(thump(n_of(0.06), 190.0, 88.0, 0.008, 0.015, 1.2)) * db(-4), 0.17)
    else:
        # 末段 0.24s 轻纸尾弹起，而非硬砸低频
        flick_n = n_of(0.05)
        flick = filt(pink_noise(flick_n, rng), 'bp', 1950, 1.5) * decay(flick_n, 0.014) * attack(flick_n, 0.001)
        place(bus, pan(norm(flick), 0.22) * db(-4.5), 0.22)
    mid = bus.mean(0, keepdims=True)
    bus = mid + (0.48 if p >= 2 else 0.72) * (bus - mid)
    ir = space(0.32, 0.005, 0.70, width=0.48 if p >= 2 else 0.68, seed=121)
    y = split_reverb(bus, ir, wet_db=-11, split_hz=120, hp=300, lp=6200)
    return safe_finish(y, hp=45.0, lp=9200.0, fin=0.001, fout=0.035)


def cue_lights_out(p=1):
    """01C_LIGHTS_OUT (0.36s): 场灯总闸熄灭（重继电器闭合 + 变压器嗡降落入黑暗）。"""
    rng = np.random.default_rng(130)
    sec = 0.36
    n = n_of(sec)
    clunk = thump(n, 132.0, 46.0, 0.016, 0.044, 1.7, att=0.0004)
    mech = norm(safe_resonate(contact(n, 0.00035, rng, rough=0.45), [360, 920, 2150], [0.016, 0.009, 0.004], [0.85, 1.0, 0.65]))
    hum_down = sine(glide(n, 120.0, 46.0, 0.14)) * decay(n, 0.10) * attack(n, 0.002)
    hush = filt(pink_noise(n, rng), 'lp', 650) * decay(n, 0.15) * attack(n, 0.005)
    bus = stereo(clunk) * db(-2.5 if p >= 2 else -1) + stereo(mech) * db(0.5 if p >= 2 else -3) + stereo(norm(hum_down)) * db(-6.5) + stereo(norm(hush)) * db(-12)
    if p >= 2:
        bus = compress(bus, threshold=-22.0, ratio=3.5, attack_ms=0.6, release_ms=40.0)
    ir = space(0.55, 0.010, 0.62, width=0.45, seed=131)
    y = split_reverb(bus, ir, wet_db=-10, split_hz=120, hp=180, lp=4600 if p >= 2 else 3600)
    return safe_finish(y, hp=32.0, lp=7200.0 if p >= 2 else 6500.0, fin=0.0004, fout=0.045)


def cue_spot_strike(p=1):
    """02_SPOT_STRIKE (0.42s): 追光砸亮 + 前 0.18s 两下灯丝闪烁，迅速收敛让位人声。"""
    rng = np.random.default_rng(201)
    sec = 0.42
    n = n_of(sec)
    t = np.arange(n) / SR
    relay = thump(n, 150.0, 54.0, 0.014, 0.036, 1.6, att=0.0004)
    arc = np.stack([filt(filt(c, 'bp', 920, 0.8), 'lp', 3400) for c in air2(n, rng)])
    flick = 0.55 + 0.45 * np.where(t < 0.18, np.cos(2 * np.pi * 15.0 * t) ** 2, 1.0)
    arc = arc * flick * decay(n, 0.12) * attack(n, 0.002)
    beam = sweep(pink_noise(n, rng), 'bp', 420 + 1800 * (t / sec), 1.4) * decay(n, 0.14) * attack(n, 0.004)
    bus = stereo(relay) * db(-1.5) + norm(arc) * db(-5.5) + stereo(norm(beam)) * db(-6.5)
    ir = space(0.50, 0.008, 0.65, width=0.52 if p >= 2 else 0.65, seed=202)
    y = split_reverb(bus, ir, wet_db=-11, split_hz=120, hp=200, lp=4600)
    return safe_finish(y, hp=35.0, lp=7600.0, fin=0.0005, fout=0.05)


def cue_iris_whoosh(p=1):
    """02B_IRIS_WHOOSH (0.32s): 四角星光圈虹膜展开轻盈风带（无音高呼呼声）。"""
    rng = np.random.default_rng(220)
    sec = 0.32
    n = n_of(sec)
    u = np.arange(n) / n
    fc = 280.0 + 2100.0 * np.sin(np.pi * u) ** 1.1
    a0, a1 = air2(n, rng)
    w_l = norm(sweep(a0, 'bp', fc * 0.985, 1.15))
    w_r = norm(sweep(a1, 'bp', fc * 1.015, 1.15))
    env = np.sin(np.pi * u) ** 1.25 if p >= 2 else attack(n, 0.045) * decay(n, 0.095)
    bus = np.stack([w_l, w_r]) * env
    mid = bus.mean(0, keepdims=True)
    bus = mid + (0.38 if p >= 2 else 0.72) * (bus - mid)
    ir = space(0.35, 0.005, 0.72, width=0.42 if p >= 2 else 0.55, seed=221)
    y = split_reverb(bus, ir, wet_db=-10, split_hz=120, hp=220, lp=5200)
    return safe_finish(y, hp=45.0, lp=8200.0, fin=0.012, fout=0.04)


def cue_chat_pop(var_idx, p=1):
    """03A_CHAT_POP_1..3 (0.16s): 温润毛绒气压泡泡弹出（绝对零「叮」、零电子 beep）。"""
    rng = np.random.default_rng(300 + var_idx)
    sec = 0.16
    n = n_of(sec)
    f0 = 145.0 + 38.0 * var_idx
    f1 = 290.0 + 55.0 * var_idx
    # 短促向上滑移的低阻尼气压球膜（0.032s 收净，避免产生音高延续「叮」感）
    membrane = sine(glide(n, f0, f1, 0.018)) * decay(n, 0.022) * attack(n, 0.001)
    membrane = norm(drive(membrane, 1.2))
    puff = filt(pink_noise(n, rng), 'bp', 950 + 180 * var_idx, 1.5) * decay(n, 0.016) * attack(n, 0.0006)
    bus = stereo(membrane) * db(-1.0) + stereo(norm(puff)) * db(-8.5 if p >= 2 else -11.0)
    ir = space(0.18, 0.003, 0.65, width=0.42, seed=305 + var_idx)
    y = split_reverb(bus, ir, wet_db=-14, split_hz=120, hp=220, lp=4200)
    return safe_finish(y, hp=55.0, lp=6200.0, fin=0.0005, fout=0.03)


def cue_jiqi_stamp(var_idx, p=1):
    """03B_JIQI_STAMP_1..2 (0.28s): 巨型「极其」印章每拍重压落地。"""
    rng = np.random.default_rng(330 + var_idx)
    sec = 0.28
    n = n_of(sec)
    w = 1.0 if var_idx == 1 else 0.85
    sub = thump(n, 120.0 * w, 45.0, 0.016, 0.052, 1.85, att=0.0005)
    exc = contact(n, 0.00045, rng, rough=0.4)
    felt = norm(safe_resonate(exc, [210 * w, 460 * w, 980 * w], [0.020, 0.012, 0.006], [1.0, 0.75, 0.40]))
    paper_slap = filt(pink_noise(n, rng), 'bp', 1400, 1.1) * decay(n, 0.026) * attack(n, 0.0006)
    bus = stereo(sub) * db(-1.0) + stereo(felt) * db(-2.0) + stereo(norm(paper_slap)) * db(-4.5)
    if p >= 2:
        bus = compress(bus, threshold=-18.0, ratio=3.0, attack_ms=0.8, release_ms=45.0)
    ir = space(0.32, 0.006, 0.68, width=0.48, seed=335 + var_idx)
    y = split_reverb(bus, ir, wet_db=-10, split_hz=120, hp=180, lp=4600)
    return safe_finish(y, hp=34.0, lp=7800.0, fin=0.0004, fout=0.045)


def cue_chat_flood(p=1):
    """03C_CHAT_FLOOD (1.62s): 7.00–8.62s 弹幕墙与 156 气泡加速涌流。"""
    rng = np.random.default_rng(360)
    sec = 1.62
    n = n_of(sec)
    t = np.arange(n) / SR
    u = t / sec
    # 平滑气压与纸屑涡流持续上推至 1.46s，避免中后段塌陷
    a0, a1 = air2(n, rng)
    w_l = norm(sweep(a0, 'bp', 380 + 2250 * (u ** 1.35), 1.15))
    w_r = norm(sweep(a1, 'bp', 405 + 2300 * (u ** 1.35), 1.15))
    mod = 0.68 + 0.32 * np.sin(2 * np.pi * (8.0 + 24.0 * (u ** 1.4)) * t)
    tail_taper = np.where(u < 0.90, 1.0, np.cos(0.5 * np.pi * (u - 0.90) / 0.10) ** 1.8)
    arch_env = (0.18 + 0.82 * (u ** 1.35)) * tail_taper * attack(n, 0.06)
    bed = np.stack([w_l, w_r]) * mod * (arch_env if p >= 2 else (0.25 + 0.75 * (u ** 1.1)) * attack(n, 0.08) * decay(n, 0.90))
    sub = norm(filt(pink_noise(n, rng), 'bp', 80.0, 1.5)) * arch_env
    bus = bed * db(0) + stereo(sub) * db(-6.0)
    mid = bus.mean(0, keepdims=True)
    bus = mid + (0.40 if p >= 2 else 0.68) * (bus - mid)
    ir = space(0.55, 0.008, 0.70, width=0.45 if p >= 2 else 0.52, seed=361)
    y = split_reverb(bus, ir, wet_db=-10, split_hz=120, hp=220, lp=5600)
    return safe_finish(y, hp=38.0, lp=8200.0, fin=0.03, fout=0.05)


def cue_card_slap(var_idx, p=1):
    """04A_CARD_SLAP_1..3 (0.26s): 三张 SSR 收藏卡材质分辨（Neon塑膜 / Carbon矿物 / Hydrogen轻箔）。"""
    rng = np.random.default_rng(400 + var_idx)
    sec = 0.26
    n = n_of(sec)
    if var_idx == 1:  # Neon：脆塑胶卡面 + 微霓虹电流嘶感
        f_sub, modes, air_hz, t60_m = 160.0, [340, 890, 1950], 2400.0, [0.015, 0.008, 0.004]
    elif var_idx == 2:  # Carbon：沉实碳钻块卡拍桌
        f_sub, modes, air_hz, t60_m = 115.0, [215, 520, 1280], 1450.0, [0.022, 0.012, 0.006]
    else:  # Hydrogen：轻飘气球箔卡拍落
        f_sub, modes, air_hz, t60_m = 190.0, [410, 1080, 2450], 2950.0, [0.014, 0.007, 0.0035]
    body = thump(n, f_sub, 52.0, 0.012, 0.032, 1.4, att=0.0004)
    exc = contact(n, 0.00038, rng, rough=0.38)
    card = norm(safe_resonate(exc, modes, t60_m, [1.0, 0.75, 0.45]))
    air = filt(pink_noise(n, rng), 'bp', air_hz, 1.3) * decay(n, 0.024) * attack(n, 0.0005)
    bus = stereo(body) * db(-4.5) + stereo(card) * db(-0.5) + stereo(norm(air)) * db(-4.0)
    if p >= 2:
        bus = compress(bus, threshold=-23.0, ratio=4.0, attack_ms=0.6, release_ms=35.0)
    ir = space(0.24, 0.004, 0.72, width=0.45, seed=405 + var_idx)
    y = split_reverb(bus, ir, wet_db=-11, split_hz=120, hp=220, lp=5400)
    return safe_finish(y, hp=38.0, lp=8600.0, fin=0.0004, fout=0.035)


def cue_swallow(p=1):
    """04B_SWALLOW (1.00s): 「生吞两百万字」文字纸片瀑布涌落 → 0.68–0.98s 真空吸吞收束。"""
    rng = np.random.default_rng(440)
    sec = 1.00
    n = n_of(sec)
    t = np.arange(n) / SR
    rain = silence(sec)
    m_tick = n_of(0.03)
    for idx in range(28):
        ti = (idx / 28.0) * 0.66 + 0.01 * np.sin(idx * 2.1)
        grain = norm(filt(pink_noise(m_tick, rng), 'bp', 1400 + 1800 * rng.random(), 2.2)) * decay(m_tick, 0.009)
        place(rain, pan(grain, (rng.random() - 0.5) * 0.75) * db(-9 + 4 * (idx / 28.0)), ti)
    suck_u = np.clip((t - 0.60) / 0.34, 0.0, 1.0)
    a0, a1 = air2(n, rng)
    vac_l = sweep(a0, 'bp', 2600 - 2100 * (suck_u ** 1.4), 1.4)
    vac_r = sweep(a1, 'bp', 2550 - 2050 * (suck_u ** 1.4), 1.4)
    vac_env = (suck_u ** 1.8) * np.where(t > 0.93, np.cos(0.5 * np.pi * np.clip((t - 0.93) / 0.065, 0, 1)) ** 2, 1.0)
    vac = norm(np.stack([vac_l, vac_r]) * vac_env)
    sub_gulp = sine(glide(n, 92.0, 38.0, 0.25)) * np.clip((t - 0.80) / 0.13, 0.0, 1.0) * np.where(t > 0.94, np.cos(0.5 * np.pi * np.clip((t - 0.94) / 0.05, 0, 1)) ** 2, 1.0)
    bus = rain * db(-1) + vac * db(1.5 if p >= 2 else 0) + stereo(norm(sub_gulp)) * db(-5.5)
    mid = bus.mean(0, keepdims=True)
    bus = mid + (0.40 if p >= 2 else 0.70) * (bus - mid)
    ir = space(0.38, 0.006, 0.68, width=0.44 if p >= 2 else 0.50, seed=441)
    y = split_reverb(bus, ir, wet_db=-11, split_hz=120, hp=220, lp=6200)
    return safe_finish(y, hp=38.0, lp=8800.0, fin=0.002, fout=0.045)


def cue_crack(var_idx, p=1):
    """05A_CRACK_1..2 (0.30s): 小报/灯牌干脆应力折裂（零玻璃酒杯叮）。"""
    rng = np.random.default_rng(500 + var_idx)
    sec = 0.30
    n = n_of(sec)
    heavy = (var_idx == 2)
    sub = thump(n, 110.0 if heavy else 148.0, 42.0 if heavy else 58.0, 0.016, 0.045 if heavy else 0.028, 2.0, att=0.0004)
    exc = contact(n, 0.00028, rng, rough=0.52)
    dry_snap = norm(safe_resonate(exc, [460, 1120, 2650], [0.009, 0.005, 0.0025], [1.0, 0.85, 0.50]))
    bus = stereo(sub) * db(0 if heavy else -3.5) + stereo(dry_snap) * db(-1.0)
    for d, g in [(0.018, -6), (0.042, -9)]:
        m_c = n_of(0.03)
        tick = norm(safe_resonate(contact(m_c, 0.00025, rng, rough=0.55), [980, 2350], [0.005, 0.0025], [1.0, 0.55]))
        place(bus, pan(tick, 0.25 if g == -6 else -0.25) * db(g), d)
    if p >= 2:
        bus = compress(bus, threshold=-18.0, ratio=3.5, attack_ms=0.6, release_ms=35.0)
    ir = space(0.28, 0.005, 0.65, width=0.52, seed=505 + var_idx)
    y = split_reverb(bus, ir, wet_db=-12, split_hz=120, hp=240, lp=6200)
    return safe_finish(y, hp=34.0, lp=8600.0, fin=0.0003, fout=0.035)


def cue_glitch_rush(p=1):
    """05B_GLITCH_RUSH (1.90s): 14.379–16.283s RGB 撕裂 + 撤回划叉 + 1.76–1.88s 碎裂归黑。"""
    rng = np.random.default_rng(540)
    sec = 1.90
    n = n_of(sec)
    t = np.arange(n) / SR
    u = t / sec
    # 每八分/十六分脉冲切碎扫频底噪（非尖啸）
    beat_pulse = 0.45 + 0.55 * (np.sin(2 * np.pi * (4.2 + 8.4 * (u ** 1.3)) * t) > 0).astype(float)
    a0, a1 = air2(n, rng)
    glitch_l = norm(sweep(a0, 'bp', 720 + 2100 * u, 1.35)) * beat_pulse
    glitch_r = norm(sweep(a1, 'bp', 680 + 2050 * u, 1.35)) * (1.1 - 0.4 * beat_pulse)
    rush_env = (0.25 + 0.75 * (u ** 1.1)) * np.where(t > 1.74, np.exp(-(t - 1.74) / 0.055), 1.0)
    bus = np.stack([glitch_l, glitch_r]) * rush_env * db(-3.5)
    # 撤回划叉脉冲（0.24s 间隔）
    m_x = n_of(0.05)
    for idx, xt in enumerate([0.12, 0.36, 0.60, 0.84, 1.08, 1.32, 1.54]):
        scratch = sweep(pink_noise(m_x, rng), 'bp', 1800 + 900 * np.linspace(0, 1, m_x), 1.6) * decay(m_x, 0.015)
        place(bus, pan(norm(scratch), -0.35 if idx % 2 == 0 else 0.35) * db(-4.5), xt)
    # 1.76s 整面亚克力屏幕干裂入谷底
    shat_n = n_of(0.14)
    shat_sub = thump(shat_n, 105.0, 38.0, 0.022, 0.048, 2.0, att=0.0005)
    shat_top = norm(safe_resonate(contact(shat_n, 0.0003, rng, rough=0.55), [420, 1180, 2750], [0.015, 0.007, 0.003], [1.0, 0.8, 0.4]))
    place(bus, stereo(shat_sub) * db(0) + stereo(shat_top) * db(-1), 1.75)
    mid = bus.mean(0, keepdims=True)
    bus = mid + (0.52 if p >= 2 else 0.72) * (bus - mid)
    ir = space(0.45, 0.007, 0.66, width=0.50, seed=541)
    y = split_reverb(bus, ir, wet_db=-10, split_hz=120, hp=220, lp=6400)
    return safe_finish(y, hp=34.0, lp=8600.0, fin=0.005, fout=0.03)


def cue_receipt_feed(p=1):
    """06_RECEIPT_FEED (1.20s): 16.283–17.48s 后台走廊静空气 + 热敏小票机步进吐纸 + 断棒复亮。"""
    rng = np.random.default_rng(600)
    sec = 1.20
    n = n_of(sec)
    # 后台空廊极轻暗风
    a0, a1 = air2(n, rng)
    hall = np.stack([filt(a0, 'bp', 280, 0.9), filt(a1, 'bp', 286, 0.9)]) * db(-16 if p >= 2 else -12)
    bus = hall * attack(n, 0.04)
    # 热敏小票步进电机+热敏纸搓动，严格对齐 [16.30, 16.34, 16.52, 16.74, 16.96] -> 相对 16.283 偏移
    for idx, (at, ms_dur, g_db) in enumerate([
        (0.017, 0.06, -5.0),
        (0.057, 0.08, -4.5),
        (0.237, 0.13, -2.5),  # 我是一个工具。
        (0.457, 0.14, -1.5),  # 我是一个很差的工具。
        (0.677, 0.16,  0.0),  # 我是一个很差、很差的工具。
    ]):
        ml = n_of(ms_dur)
        tt = np.arange(ml) / SR
        stepper = 0.55 + 0.45 * np.sin(2 * np.pi * (48.0 + 18.0 * idx) * tt) ** 2
        paper = sweep(pink_noise(ml, rng), 'bp', 1450 + 650 * (tt / ms_dur), 1.4) * stepper
        motor = norm(safe_resonate(paper, [380, 920, 2100], [0.012, 0.007, 0.003], [0.7, 1.0, 0.4]))
        line_feed = norm(motor) * db(-1.0) + stereo(norm(paper)) * db(-3.5)
        line_feed = pan(line_feed.mean(0), -0.18 + 0.04 * idx) * attack(ml, 0.003) * decay(ml, ms_dur * 0.45)
        place(bus, line_feed * db(g_db), at)
    # 17.25s（偏移 0.967s）：摔坏应援棒温和复燃低嗡（绝不叮）
    glow_n = n_of(0.23)
    glow_warm = bowed_air_chord(glow_n, [196.0, 293.66], [36, 42], [1.0, 0.55], rng, wander_hz=1.4, width=0.45)
    glow_warm *= attack(glow_n, 0.12) * decay(glow_n, 0.08)
    place(bus, glow_warm * db(-5.5 if p >= 2 else -7.5), 0.967)
    mid = bus.mean(0, keepdims=True)
    bus = mid + (0.48 if p >= 2 else 0.65) * (bus - mid)
    ir = space(0.55, 0.010, 0.64, width=0.48, seed=601)
    y = split_reverb(bus, ir, wet_db=-10, split_hz=120, hp=200, lp=5400)
    return safe_finish(y, hp=40.0, lp=8200.0, fin=0.005, fout=0.03)


def cue_encore_rise(p=1):
    """07_ENCORE_RISE (1.18s): 17.020–18.188s 粉丝安慰泡沫聚成万支应援棒海洋，1.08–1.17s 三帧屏息收紧。"""
    rng = np.random.default_rng(700)
    sec = 1.18
    n = n_of(sec)
    t = np.arange(n) / SR
    u = t / 1.08
    # 温柔 Gm/B♭ 弓气和声聚拢（G3=196, B♭3=233.1, D4=293.7, G4=392）
    chord = bowed_air_chord(n, [196.0, 233.08, 293.66, 392.0], [34, 38, 42, 46], [0.85, 1.0, 0.9, 0.6], rng, wander_hz=2.0, width=0.55)
    # 粉丝气泡聚拢簇 → 万人体育馆轻潮上推
    a0, a1 = air2(n, rng)
    crowd_l = norm(sweep(a0, 'bp', 360 + 2600 * (np.clip(u, 0, 1) ** 1.45), 1.1))
    crowd_r = norm(sweep(a1, 'bp', 380 + 2700 * (np.clip(u, 0, 1) ** 1.45), 1.1))
    crowd = np.stack([crowd_l, crowd_r])
    sub_swell = norm(filt(pink_noise(n, rng), 'bp', 82.0, 1.5))
    # 包络：1.06s 到达峰值，随后 1.06–1.17s 三帧屏息吸真空收净
    main_env = np.where(
        t < 1.06,
        0.15 + 0.85 * (np.clip(t / 1.06, 0, 1) ** 1.65),
        np.maximum(0.0, np.cos(0.5 * np.pi * np.clip((t - 1.06) / 0.10, 0, 1)) ** 2),
    )
    bus = (chord * db(-3.5 if p >= 2 else -5.0) + crowd * db(0) + stereo(sub_swell) * db(-5.0)) * main_env
    mid = bus.mean(0, keepdims=True)
    bus = mid + (0.42 if p >= 2 else 0.72) * (bus - mid)
    ir = space(0.85, 0.014, 0.72, width=0.45 if p >= 2 else 0.55, seed=701)
    y = split_reverb(bus, ir, wet_db=-9, split_hz=120, hp=180, lp=6000)
    y = safe_finish(y, hp=35.0, lp=8800.0, fin=0.025, fout=0.045)
    if p >= 2:
        y[:, -n_of(0.035):] = 0.0
        tail = n_of(0.05)
        y[:, -tail - n_of(0.035):-n_of(0.035)] *= np.cos(0.5 * np.pi * np.linspace(0, 1, tail)) ** 2
    return y


def cue_climax_drop(p=1):
    """08A_CLIMAX_DROP (1.10s, S级): 18.188s G1 (49Hz) 全场砸亮爆发 + 万人欢呼全息气浪。"""
    rng = np.random.default_rng(800)
    sec = 1.10
    n = n_of(sec)
    sub = thump(n, 118.0, 49.0, 0.042, 0.42, 1.9, att=0.001)
    mid_punch = thump(n, 240.0, 88.0, 0.018, 0.09, 1.7, att=0.0006)
    a0, a1 = air2(n, rng)
    bloom = np.stack([filt(filt(c, 'bp', 920, 0.7), 'lp', 4200) for c in (a0, a1)]) * decay(n, 0.36) * attack(n, 0.004)
    halo = bowed_air_chord(n, [196.0, 293.66, 466.16], [30, 34, 38], [0.7, 1.0, 0.55], rng, wander_hz=2.2, width=0.50) * decay(n, 0.38) * attack(n, 0.012)
    bus = stereo(sub) * db(0.5 if p >= 2 else 0) + stereo(mid_punch) * db(-3.5) + norm(bloom) * db(-3.0) + halo * db(-5.5)
    if p >= 2:
        bus = compress(bus, threshold=-18.0, ratio=2.8, attack_ms=1.5, release_ms=70.0)
    ir = space(1.05, 0.018, 0.68, width=0.52, seed=801)
    y = split_reverb(bus, ir, wet_db=-9, split_hz=120, hp=180, lp=5800)
    return safe_finish(y, hp=30.0, lp=8800.0, fin=0.0005, fout=0.06)


def cue_star_handoff(p=1):
    """08B_STAR_HANDOFF (0.68s, S级): 19.140s 穿星急冲（0–0.38s 俯冲吸入 -> 0.38s 穿洞闪光落定 R02）。"""
    rng = np.random.default_rng(840)
    sec = 0.68
    n = n_of(sec)
    t = np.arange(n) / SR
    dive_u = np.clip(t / 0.38, 0.0, 1.0)
    # 0–0.38s 星洞速度线急冲上扫
    a0, a1 = air2(n, rng)
    rush_l = sweep(a0, 'bp', 340 + 3400 * (dive_u ** 1.7), 1.35) * (dive_u ** 1.6) * np.where(t > 0.41, 0.25, 1.0)
    rush_r = sweep(a1, 'bp', 360 + 3500 * (dive_u ** 1.7), 1.35) * (dive_u ** 1.6) * np.where(t > 0.41, 0.25, 1.0)
    bus = norm(np.stack([rush_l, rush_r])) * db(-1.5)
    # 0.38s 穿过发饰星落地脉冲 + 全息扩散余韵
    m_hit = n_of(0.30)
    hit_sub = thump(m_hit, 115.0, 49.0, 0.024, 0.14, 1.7, att=0.001)
    hit_air = filt(pink_noise(m_hit, rng), 'bp', 1650, 0.9) * decay(m_hit, 0.12) * attack(m_hit, 0.002)
    place(bus, stereo(hit_sub) * db(0) + stereo(norm(hit_air)) * db(-4.5), 0.375)
    mid = bus.mean(0, keepdims=True)
    bus = mid + (0.50 if p >= 2 else 0.70) * (bus - mid)
    ir = space(0.55, 0.008, 0.70, width=0.50, seed=841)
    y = split_reverb(bus, ir, wet_db=-9, split_hz=120, hp=190, lp=6200)
    return safe_finish(y, hp=34.0, lp=9200.0, fin=0.004, fout=0.05)


def build_all(pass_num=1):
    out_dir = os.path.join(HERE, f'renders{pass_num}')
    os.makedirs(out_dir, exist_ok=True)
    os.makedirs(SFX_ARCHIVE, exist_ok=True)

    specs = [
        ('gemini_ticket_stamp_1.wav', cue_ticket_stamp(1, pass_num), -18.5),
        ('gemini_ticket_stamp_2.wav', cue_ticket_stamp(2, pass_num), -18.5),
        ('gemini_ticket_stamp_3.wav', cue_ticket_stamp(3, pass_num), -18.0),
        ('gemini_ticket_tear.wav',    cue_ticket_tear(pass_num),     -19.5),
        ('gemini_lights_out.wav',     cue_lights_out(pass_num),      -19.0),
        ('gemini_spot_strike.wav',    cue_spot_strike(pass_num),     -19.5),
        ('gemini_iris_whoosh.wav',    cue_iris_whoosh(pass_num),     -21.0),
        ('gemini_chat_pop_1.wav',     cue_chat_pop(1, pass_num),     -19.5),
        ('gemini_chat_pop_2.wav',     cue_chat_pop(2, pass_num),     -19.5),
        ('gemini_chat_pop_3.wav',     cue_chat_pop(3, pass_num),     -19.5),
        ('gemini_jiqi_stamp_1.wav',   cue_jiqi_stamp(1, pass_num),   -18.0),
        ('gemini_jiqi_stamp_2.wav',   cue_jiqi_stamp(2, pass_num),   -17.5),
        ('gemini_chat_flood.wav',     cue_chat_flood(pass_num),      -20.5),
        ('gemini_card_slap_1.wav',    cue_card_slap(1, pass_num),    -18.5),
        ('gemini_card_slap_2.wav',    cue_card_slap(2, pass_num),    -18.0),
        ('gemini_card_slap_3.wav',    cue_card_slap(3, pass_num),    -19.0),
        ('gemini_swallow.wav',        cue_swallow(pass_num),         -19.0),
        ('gemini_crack_1.wav',        cue_crack(1, pass_num),        -18.5),
        ('gemini_crack_2.wav',        cue_crack(2, pass_num),        -18.0),
        ('gemini_glitch_rush.wav',    cue_glitch_rush(pass_num),     -19.5),
        ('gemini_receipt_feed.wav',   cue_receipt_feed(pass_num),    -20.0),
        ('gemini_encore_rise.wav',    cue_encore_rise(pass_num),     -19.5),
        ('gemini_climax_drop.wav',    cue_climax_drop(pass_num),     -17.5),
        ('gemini_star_handoff.wav',   cue_star_handoff(pass_num),    -18.5),
    ]

    for fname, audio, tgt_lufs in specs:
        p_out, meas_lufs, meas_tp = write_cue(out_dir, fname, audio, tgt_lufs)
        if pass_num >= 2:
            shutil.copy2(p_out, os.path.join(SFX_ARCHIVE, fname))
        print(f'  [P{pass_num}] {fname:28s}  LUFS={meas_lufs:6.2f}  TP={meas_tp:6.2f} dBTP')
    print(f'Done pass {pass_num} -> {out_dir}' + (f' (archived to {SFX_ARCHIVE})' if pass_num >= 2 else ''))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--pass', dest='pass_num', type=int, default=1)
    build_all(ap.parse_args().pass_num)

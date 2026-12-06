# 由 make_full.py 从 gpt/mix.py 生成，勿手改
"""GptIntro (0–23.200s 含 R03 接尾) 离线混音：精准对齐 timeline.ts/seg*.tsx + 两遍线性 loudnorm (-15 LUFS)。"""
import os
import sys
import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
SOUND_DIR = os.path.dirname(HERE)
ROOT_DIR = os.path.dirname(os.path.dirname(SOUND_DIR))
sys.path.insert(0, SOUND_DIR)

from bed import extended_bed, splice_skip
from dsp import fade as _fade
from dsp import SR, n_of, silence, db, fade
from mix_lib import (
    MUSIC_DIR, load_stereo, place_cue, guard_for_linear_loudnorm,
    make_duck_env, two_pass_loudnorm, export_audition_bundle,
)

OUT_MIX = os.path.join(HERE, 'out', 'gpt_full.wav')
RAW_MIX = os.path.join(HERE, 'out', '_gpt_raw.wav')
AUDITION_DIR = os.path.join(HERE, 'out', 'audition_gpt')

END_TOTAL = 1178 / 30  # 15.27 s 开场 + R03 三个型号 24 s（成片总装）


def apply_end_fade(x, fade_start=1178 / 30 + 5.0, fade_end=1178 / 30 + 6.0):
    """在 23.14s（早于 695 帧 = 23.167s）前柔和归零并保持尾部静音。"""
    y = fade(x.copy(), fin=0.005, fout=0.0)
    i0 = max(0, min(y.shape[-1], n_of(fade_start)))
    i1 = max(i0 + 1, min(y.shape[-1], n_of(fade_end)))
    u = np.linspace(0.0, 1.0, i1 - i0)
    y[:, i0:i1] *= 0.5 * (1.0 + np.cos(np.pi * u))
    if i1 < y.shape[-1]:
        y[:, i1:] = 0.0
    return y


def build_mix():
    n = n_of(END_TOTAL)

    # 1. GPT 开场铺底：基础 -0.5 dB 保留打击律动与铜管压迫感
    _x, _g = extended_bed(os.path.join(MUSIC_DIR, 'GPT BGM_SIN RETROCEDER.mp3'), 0.0, END_TOTAL + 6.0, os.path.join(MUSIC_DIR, 'GPT_开场铺底.wav'))
    # Gemini 的音乐从原曲 43.09 s 起；GPT 面板放完是原曲 39.27 s。在第 20 小节线（38.139 s，提前 50 ms 切）向后跳两小节，
    # 硬切处两边就是同一首曲子的连续位置（误差约 14 ms），不用淡出也不会断。
    bgm_raw, _skip = splice_skip(_x, 0.043 + 20 * 1.9048 - 0.05, 1 * 1.9048)  # 改稿：后面加了一小节的名次闪卡 02，这里只跳 1 小节
    bgm_raw = bgm_raw[:, :n]
    print(f'  GPT 结尾在原曲 {END_TOTAL + _skip:.4f}s（Gemini 从 43.090s 起），音乐增益 {20 * np.log10(_g) - 0.5:+.2f} dB（未计 loudnorm）')
    duck = make_duck_env(n, [
        (9.568, 2.5, 0.35, 0.06, 0.015),   # SHATTER 三道龙爪斩碎榜首
        (14.318, 2.0, 0.35, 0.05, 0.015),  # LOCK 铁闸定名 GPT
        (15.270, 2.2, 0.25, 0.05, 0.015),  # DROP 落入 R03
        (16.220, 3.5, 0.85, 0.55, 0.250),  # R03 M0 panel_rank 落定
        (22.470, 2.0, 0.45, 0.20, 0.100),  # R03 M1 panel_reveal 收尾切换
        (30.470, 2.0, 0.45, 0.20, 0.100),  # R03 M2 panel_reveal（15.27 + 15.2，成片总装补）
    ])
    bgm_bus = bgm_raw * db(-0.5) * duck

    # 2. SFX 精准落点（对齐 intro_gpt/timeline.ts 与 GptIntro.tsx）
    sfx_bus = silence(END_TOTAL)

    # 01 蛰伏（代码平原掠飞 + 早期参数步进 117M/1.5B/175B）
    place_cue(sfx_bus, 'gpt_code_warp.wav', 0.000, gain_db=-7.0, clip_end=1.95)
    for idx, gt in enumerate([0.012, 0.743, 1.219]):
        place_cue(sfx_bus, f'gpt_gen_step_{idx + 1}.wav', gt, gain_db=-9.0, pan_shift=-0.15 + 0.15 * idx)

    # 02 破壳（2022.11.30 号外大报 + 2 道龙爪 + 谱系步进 GPT-4/4o/o1/5）
    place_cue(sfx_bus, 'gpt_paper_tear.wav', 1.950, gain_db=-7.0)
    place_cue(sfx_bus, 'gpt_claw_1.wav', 1.970, gain_db=-6.5, pan_shift=0.35)
    place_cue(sfx_bus, 'gpt_claw_2.wav', 2.426, gain_db=-7.5, pan_shift=-0.35)
    for k, gt in enumerate([2.659, 2.897, 3.135, 3.373]):
        pan = -0.25 if k % 2 == 0 else 0.25
        place_cue(sfx_bus, f'gpt_gen_step_{(k % 3) + 1}.wav', gt, gain_db=-9.5, pan_shift=pan)

    # 03 吞金（$157B -> $300B -> $500B 钢印 + 最后一印龙爪）
    for idx, (st, g_db, pan) in enumerate(zip(
        [4.091, 4.567, 5.281],
        [-7.0, -6.5, -5.5],
        [-0.25, 0.20, 0.00],
    )):
        place_cue(sfx_bus, f'gpt_stamp_{idx + 1}.wav', st, gain_db=g_db, pan_shift=pan)
    place_cue(sfx_bus, 'gpt_claw_3.wav', 5.757, gain_db=-6.5, pan_shift=0.25)

    # 04 领地（珠峰狂风 + 2 道山脊龙爪）
    place_cue(sfx_bus, 'gpt_terra_wind.wav', 5.747, gain_db=-6.5, clip_end=7.66)
    place_cue(sfx_bus, 'gpt_claw_1.wav', 5.767, gain_db=-7.5, pan_shift=-0.35)
    place_cue(sfx_bus, 'gpt_claw_2.wav', 6.467, gain_db=-7.5, pan_shift=0.35)

    # 05 王座（三道龙爪斩过对手名单）
    for idx, (kt, pan) in enumerate(zip([7.663, 8.382, 8.858], [0.30, 0.40, -0.30])):
        place_cue(sfx_bus, f'gpt_claw_{idx + 1}.wav', kt, gain_db=-8.0, pan_shift=pan)

    # 06 斩碎榜首 + 日冕灼烧
    place_cue(sfx_bus, 'gpt_shatter.wav', 9.568, gain_db=-4.5)
    place_cue(sfx_bus, 'gpt_solar_burn.wav', 9.568, gain_db=-6.5, clip_end=11.47)

    # 07 天龙座醒眼 + 暗影展翼
    place_cue(sfx_bus, 'gpt_draco_stars.wav', 11.472, gain_db=-6.0, clip_end=13.20)
    place_cue(sfx_bus, 'gpt_dragon_wake.wav', 13.200, gain_db=-5.5, clip_end=14.32)

    # 08 定名铁闸 + 猩红誓言推进 + G1 DROP
    place_cue(sfx_bus, 'gpt_oath_lock.wav', 14.318, gain_db=-5.5)
    place_cue(sfx_bus, 'gpt_crimson_oath.wav', 14.556, gain_db=-5.5, clip_end=15.265)
    place_cue(sfx_bus, 'gpt_drop.wav', 15.270, gain_db=-6.0)

    # R03 主面板接尾（k = rank + j：M0 为 k=3 -> v=1；M1 始于 15.27 + 7.20 = 22.47s）
    place_cue(sfx_bus, 'panel_rank.wav', 15.670, gain_db=-4.5)
    place_cue(sfx_bus, 'panel_trail_1.wav', 17.170, gain_db=-3.5)
    place_cue(sfx_bus, 'panel_glint_1.wav', 17.720, gain_db=-5.5)
    place_cue(sfx_bus, 'panel_reveal.wav', 22.470, gain_db=-5.5)
    # 成片总装补：M1 的星轨/高光，M2 整组（k = 4 → v = 2；k = 5 → v = 3）
    place_cue(sfx_bus, 'panel_trail_2.wav', 23.170, gain_db=-3.5)
    place_cue(sfx_bus, 'panel_glint_2.wav', 23.720, gain_db=-5.5)
    place_cue(sfx_bus, 'panel_reveal.wav', 30.470, gain_db=-5.5)
    place_cue(sfx_bus, 'panel_trail_3.wav', 31.170, gain_db=-3.5)
    place_cue(sfx_bus, 'panel_glint_3.wav', 31.720, gain_db=-5.5)

    # 3. 尾段平滑收净 + 纯线性 loudnorm (-15 LUFS / -1.5 dBTP)
    raw_mix = apply_end_fade(bgm_bus + sfx_bus)
    sfx_bus = apply_end_fade(sfx_bus)
    raw_mix, touched_pct = guard_for_linear_loudnorm(raw_mix, i_target=-15.0, tp_target=-1.5)

    os.makedirs(os.path.dirname(RAW_MIX), exist_ok=True)
    sf.write(RAW_MIX, raw_mix.T.astype(np.float32), SR, subtype='FLOAT')

    m_in, m_out, eff_gain_db = two_pass_loudnorm(RAW_MIX, OUT_MIX, i_target=-15.0, tp_target=-1.5, lra=11.0)
    final_mix = load_stereo(OUT_MIX)

    groups = [
        ('01_dormant_paper_hoard', 0.00, 5.75),
        ('02_terra_throne_shatter', 5.74, 11.48),
        ('03_draco_oath_drop_r03', 11.46, END_TOTAL),
    ]
    pairs = export_audition_bundle(sfx_bus, final_mix, eff_gain_db, AUDITION_DIR, groups)

    print('=== GPT Offline Mix Done ===')
    print(f'  Output     : {OUT_MIX} ({final_mix.shape[-1] / SR:.3f}s)')
    print(f'  PeakGuard  : touched={touched_pct:.4f}% samples')
    print(f'  Loudnorm   : type={m_out.get("normalization_type")}  in_I={m_in["input_i"]}  out_I={m_out["output_i"]} LUFS  out_TP={m_out["output_tp"]} dBTP  out_LRA={m_out["output_lra"]} LU')
    print(f'  Audition   : {AUDITION_DIR} ({len(pairs)} section pairs + full stems)')


if __name__ == '__main__':
    build_mix()

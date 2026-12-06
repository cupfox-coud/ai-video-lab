# 由 make_full.py 从 muse/mix.py 生成，勿手改
"""MuseIntro (0–24.740s 含 R04 接尾) 离线混音：精准对齐 timeline.ts/shots.ts + 两遍线性 loudnorm (-15 LUFS)。"""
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

OUT_MIX = os.path.join(HERE, 'out', 'muse_full.wav')
RAW_MIX = os.path.join(HERE, 'out', '_muse_raw.wav')
AUDITION_DIR = os.path.join(HERE, 'out', 'audition_muse')

END_TOTAL = 1045 / 30  # 16.83 s 开场 + R04 三个型号 18 s（成片总装）


def apply_end_fade(x, fade_start=1045 / 30 - 1.5, fade_end=1045 / 30 - 0.02):
    """在 24.70s（早于 742 帧 = 24.733s）前柔和归零并保持尾部静音。"""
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

    # 1. Muse 开场铺底：基础 -0.5 dB 保持音乐暖感与轻柔律动
    bgm_raw, _g = extended_bed(os.path.join(MUSIC_DIR, 'MiniMax BGM_LUZ ROJA.mp3'), 44.46, END_TOTAL, os.path.join(MUSIC_DIR, 'Muse_开场铺底.wav'))
    # 开头不淡入：前面闪卡 04 的 LUZ ROJA 是连续接过来的
    duck = make_duck_env(n, [
        (6.320, 2.2, 0.35, 0.05, 0.025),   # SNIP 金剪刀剪断毛线
        (8.020, 2.2, 0.35, 0.05, 0.020),   # CHISEL 钢凿大石块
        (15.290, 2.0, 0.45, 0.08, 0.025),  # AWAKE_EYE 快门金光
        (16.830, 2.0, 0.25, 0.04, 0.015),  # DROP 落入 R04
        (17.780, 3.5, 0.85, 0.55, 0.250),  # R04 M0 panel_rank
        (22.030, 2.0, 0.55, 0.20, 0.120),  # R04 M1 panel_reveal
        (28.030, 2.0, 0.55, 0.20, 0.120),  # R04 M2 panel_reveal（16.83 + 11.2，成片总装补）
    ])
    bgm_bus = bgm_raw * db(-0.5) * duck

    # 2. SFX 精准落点（对齐 timeline.ts 与 shots.ts，克制融入音乐）
    sfx_bus = silence(END_TOTAL)

    # 01 长眠：蓝晒夜风 + 慵懒眨眼
    place_cue(sfx_bus, 'muse_night_air.wav', 0.000, gain_db=-5.5, clip_end=3.49)
    for bt in [1.592, 3.380, 7.190]:
        place_cue(sfx_bus, 'muse_blink.wav', bt, gain_db=-9.5)

    # 02 系谱：四拍铅印 LLAMA 1->4
    for idx, (pt, pp) in enumerate(zip([3.497, 3.973, 4.449, 4.926], [-0.25, -0.08, 0.08, 0.25])):
        place_cue(sfx_bus, f'muse_press_{idx + 1}.wav', pt, gain_db=-7.5, pan_shift=pp)

    # 03 断章：毛笔划掉 + 金剪刀 0.090s 剪断
    place_cue(sfx_bus, 'muse_ink_strike.wav', 5.442, gain_db=-6.5)
    place_cue(sfx_bus, 'muse_snip.wav', 6.320 - 0.090, gain_db=-5.0)

    # 04 缪斯：钢凿第十格
    place_cue(sfx_bus, 'muse_chisel.wav', 8.020, gain_db=-5.0)

    # 05 乐章：羊肠竖琴五下拨弦
    plucks = [9.58, 9.94, 10.41, 10.65, 10.89]
    p_pans = [-0.35, 0.0, 0.35, -0.20, 0.20]
    for idx, (kt, kp) in enumerate(zip(plucks, p_pans)):
        place_cue(sfx_bus, f'muse_pluck_{idx + 1}.wav', kt, gain_db=-6.5, pan_shift=kp)

    # 06 织造：手工木织机六下交替纬线
    wefts = [11.13, 11.49, 11.85, 12.32, 12.56, 12.80]
    for k, wt in enumerate(wefts):
        place_cue(sfx_bus, f'muse_loom_{(k % 4) + 1}.wav', wt, gain_db=-8.0, pan_shift=-0.35 if k % 2 == 0 else 0.35, clip_end=13.01)

    # 07 天琴：星图连线 + ∞ 结拉紧
    place_cue(sfx_bus, 'muse_lyra_stars.wav', 13.020, gain_db=-5.5, clip_end=14.48)
    place_cue(sfx_bus, 'muse_knot.wav', 14.460, gain_db=-6.5, clip_end=14.94)

    # 08 醒来：1/8000 快门睁眼 + 月桂金推顶 + DROP 切入 R04
    place_cue(sfx_bus, 'muse_awake_eye.wav', 15.290, gain_db=-5.5)
    place_cue(sfx_bus, 'muse_riser.wav', 15.760, gain_db=-7.0, clip_end=16.82)
    place_cue(sfx_bus, 'muse_drop.wav', 16.830, gain_db=-6.0)

    # R04 主面板接尾
    place_cue(sfx_bus, 'panel_rank.wav', 17.230, gain_db=-4.5)
    place_cue(sfx_bus, 'panel_trail_2.wav', 18.730, gain_db=-3.5)
    place_cue(sfx_bus, 'panel_glint_2.wav', 19.280, gain_db=-5.5)

    place_cue(sfx_bus, 'panel_reveal.wav', 22.030, gain_db=-4.5)
    place_cue(sfx_bus, 'panel_trail_1.wav', 22.730, gain_db=-3.5)
    place_cue(sfx_bus, 'panel_glint_1.wav', 23.280, gain_db=-5.5)
    # R04 第三个型号（成片总装补）
    place_cue(sfx_bus, 'panel_reveal.wav', 28.030, gain_db=-4.5)
    place_cue(sfx_bus, 'panel_trail_3.wav', 28.730, gain_db=-3.5)
    place_cue(sfx_bus, 'panel_glint_3.wav', 29.280, gain_db=-5.5)

    # 3. 尾段平滑收净 + 纯线性 loudnorm (-15 LUFS / -1.5 dBTP)
    raw_mix = apply_end_fade(bgm_bus + sfx_bus)
    sfx_bus = apply_end_fade(sfx_bus)
    raw_mix, touched_pct = guard_for_linear_loudnorm(raw_mix, i_target=-15.0, tp_target=-1.5)

    os.makedirs(os.path.dirname(RAW_MIX), exist_ok=True)
    sf.write(RAW_MIX, raw_mix.T.astype(np.float32), SR, subtype='FLOAT')

    m_in, m_out, eff_gain_db = two_pass_loudnorm(RAW_MIX, OUT_MIX, i_target=-15.0, tp_target=-1.5, lra=11.0)
    final_mix = load_stereo(OUT_MIX)

    groups = [
        ('01_dormant_press_break', 0.00, 7.30),
        ('02_chisel_lyre_weave', 7.25, 13.02),
        ('03_lyra_awake_drop_r04', 13.00, END_TOTAL),
    ]
    pairs = export_audition_bundle(sfx_bus, final_mix, eff_gain_db, AUDITION_DIR, groups)

    print('=== Muse Offline Mix Done ===')
    print(f'  Output     : {OUT_MIX} ({final_mix.shape[-1] / SR:.3f}s)')
    print(f'  PeakGuard  : touched={touched_pct:.4f}% samples')
    print(f'  Loudnorm   : type={m_out.get("normalization_type")}  in_I={m_in["input_i"]}  out_I={m_out["output_i"]} LUFS  out_TP={m_out["output_tp"]} dBTP  out_LRA={m_out["output_lra"]} LU')
    print(f'  Audition   : {AUDITION_DIR} ({len(pairs)} section pairs + full stems)')


if __name__ == '__main__':
    build_mix()

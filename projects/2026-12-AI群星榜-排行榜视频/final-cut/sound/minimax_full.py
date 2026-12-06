# 由 make_full.py 从 minimax/mix.py 生成，勿手改
"""MiniMaxIntro (0–23.500s 含 R05 双卡接尾) 离线混音：精准对齐 segA/B/C 全部 7 行打字/9 格蜡笔/5 刀调色/二次合板 + 克制平衡 (-15 LUFS)。"""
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

OUT_MIX = os.path.join(HERE, 'out', 'minimax_full.wav')
RAW_MIX = os.path.join(HERE, 'out', '_minimax_raw.wav')
AUDITION_DIR = os.path.join(HERE, 'out', 'audition_minimax')

END_TOTAL = 827 / 30  # 15.569 s 开场 + R05 两个型号 12 s（成片总装）


def apply_end_fade(x, fade_start=827 / 30 + 5.0, fade_end=827 / 30 + 6.0):
    """在 23.45s（早于 704 帧 = 23.467s）前柔和归零并保留尾段静音，避免截断声。"""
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

    # 1. MiniMax 开场铺底：基础 -0.5 dB 保持音乐饱满贴合，轻让位高潮瞬态
    bgm_raw, _g = extended_bed(os.path.join(MUSIC_DIR, 'MiniMax BGM_LUZ ROJA.mp3'), 0.0, END_TOTAL, os.path.join(MUSIC_DIR, 'MiniMax_开场铺底.wav'))
    duck = make_duck_env(n, [
        (6.049, 2.0, 0.30, 0.05, 0.025),   # Clap 硬木合板
        (13.077, 2.8, 0.40, 0.12, 0.020),  # CLAP2 / CUT 进空影院
        (15.569, 1.8, 0.25, 0.05, 0.015),  # Drop 炸入 R05
        (16.519, 3.5, 0.85, 0.55, 0.250),  # R05 Model 0 panel_rank
        (20.769, 2.0, 0.55, 0.20, 0.120),  # R05 Model 1 panel_reveal
    ])
    bgm_bus = bgm_raw * db(-0.5) * duck

    # 2. SFX 全事件逐帧精准落点 + 整体下降 ~6 dB 融入音乐
    sfx_bus = silence(END_TOTAL)

    # S1: 老式机械打字机 7 行字幕绵密真实键盘声（35 击清脆拨杆，-8.0..-10.5 dB 清晰立于音乐前缘不炸耳）
    key_times = [
        0.030, 0.085, 0.140, 0.195, 0.250,                                              # Line 1: FADE IN
        0.310, 0.365, 0.420, 0.480, 0.540, 0.600, 0.660, 0.720, 0.780,                  # Line 2: INT. 上海 — 2021
        0.990, 1.040, 1.090, 1.140, 1.190, 1.240, 1.290, 1.340, 1.390,                  # Line 3: 一家同时做文本…
        1.430, 1.480, 1.535, 1.590, 1.645, 1.700, 1.755, 1.810, 1.865, 1.920, 1.975, 2.025,  # Lines 4-7
    ]
    key_rng = np.random.default_rng(777)
    for idx, kt in enumerate(key_times):
        var_idx = (idx % 6) + 1
        vel_db = -9.2 + float(key_rng.uniform(-1.3, 1.2))
        pan_x = float(key_rng.uniform(-0.14, 0.14))
        place_cue(sfx_bus, f'minimax_key_{var_idx}.wav', kt, gain_db=vel_db, pan_shift=pan_x, clip_end=2.06)
    place_cue(sfx_bus, 'minimax_carriage.wav', 0.855, gain_db=-6.5)
    # segA.tsx L42: whip 精确发生在 2.08–2.241s
    place_cue(sfx_bus, 'minimax_script_whip.wav', 2.060, gain_db=-9.0, clip_end=2.245)

    # S2: 分镜 5 格铅笔手绘 + 俯冲推入场记板
    pencil_ts = [2.261, 2.717, 3.204, 3.721, 4.435]
    pencil_pans = [-0.30, -0.15, 0.0, 0.15, 0.30]
    for idx, (pt, pp) in enumerate(zip(pencil_ts, pencil_pans)):
        place_cue(sfx_bus, f'minimax_pencil_{idx + 1}.wav', pt, gain_db=-7.0, pan_shift=pp, clip_end=4.655)
    place_cue(sfx_bus, 'minimax_dive.wav', 4.660, gain_db=-7.5, clip_end=5.388)

    # S3: 场记板飞入（5.280 破风入镜）+ S 级合板 + 高速倒带 + M4 入镜
    place_cue(sfx_bus, 'minimax_slate_fly.wav', 5.280, gain_db=-8.0, clip_end=6.040)
    place_cue(sfx_bus, 'minimax_clap.wav', 6.049, gain_db=-5.5)
    place_cue(sfx_bus, 'minimax_rewind.wav', 6.049, gain_db=-6.5, clip_end=6.565)
    place_cue(sfx_bus, 'minimax_gate.wav', 6.550, gain_db=-8.5)
    place_cue(sfx_bus, 'minimax_bass_thump.wav', 7.293, gain_db=-8.5)

    # S4: 印样全部 9 格红蜡笔一一对应（segB.tsx L15 crossAt = 7.953 + 0.04 + k*0.132）
    col_pans = [-0.32, 0.0, 0.32]
    for k in range(9):
        at = 7.953 + 0.04 + k * 0.132
        ce = min(at + 0.172, 9.195)
        place_cue(sfx_bus, f'minimax_wax_{(k % 4) + 1}.wav', at, gain_db=-9.0, pan_shift=col_pans[k % 3], clip_end=ce)

    # S5/S6: 声轨切换 + 三条参数鼓点；调色全部 5 刀竖线横推
    place_cue(sfx_bus, 'minimax_pullcut_1.wav', 9.198, gain_db=-9.5)
    place_cue(sfx_bus, 'minimax_mark_hit.wav', 9.845, gain_db=-12.0)
    place_cue(sfx_bus, 'minimax_mark_hit.wav', 10.217, gain_db=-12.0)
    place_cue(sfx_bus, 'minimax_mark_hit.wav', 10.565, gain_db=-9.5)

    place_cue(sfx_bus, 'minimax_pullcut_2.wav', 11.103, gain_db=-9.5)
    place_cue(sfx_bus, 'minimax_mark_hit.wav', 11.285, gain_db=-9.5)
    place_cue(sfx_bus, 'minimax_pullcut_1.wav', 11.529, gain_db=-12.0, pan_shift=-0.10)
    place_cue(sfx_bus, 'minimax_pullcut_2.wav', 12.132, gain_db=-12.0, pan_shift=0.15)
    place_cue(sfx_bus, 'minimax_pullcut_1.wav', 12.481, gain_db=-12.0, pan_shift=0.35)

    # S7: 二次场记板合板声 + 胶片急刹（CLAP2 = 13.077）
    place_cue(sfx_bus, 'minimax_clap.wav', 13.077, gain_db=-9.0)
    place_cue(sfx_bus, 'minimax_cut_stop.wav', 13.077, gain_db=-8.0)

    # S8: 空影院 35mm 放映机 24fps 齿轮棘爪底噪（-2.5 dB 清晰鲜活）+ 两下预备鼓 + 过曝吸入
    place_cue(sfx_bus, 'minimax_projector.wav', 13.750, gain_db=-2.5, clip_end=15.565)
    place_cue(sfx_bus, 'minimax_pre_hit_1.wav', 14.629, gain_db=-9.0)
    place_cue(sfx_bus, 'minimax_pre_hit_2.wav', 15.116, gain_db=-8.5)
    place_cue(sfx_bus, 'minimax_riser.wav', 15.184, gain_db=-8.0, clip_end=15.565)

    # S9: S 级 Drop 过曝轰入 R05（15.569s）
    place_cue(sfx_bus, 'minimax_drop.wav', 15.569, gain_db=-6.5)

    # R05 双型号主面板接尾（Model 0 @ 15.569s, Model 1 @ 20.769s）
    place_cue(sfx_bus, 'panel_rank.wav', 15.969, gain_db=-4.5)
    place_cue(sfx_bus, 'panel_trail_3.wav', 17.469, gain_db=-3.5)
    place_cue(sfx_bus, 'panel_glint_3.wav', 18.019, gain_db=-5.5)

    place_cue(sfx_bus, 'panel_reveal.wav', 20.769, gain_db=-4.5)
    place_cue(sfx_bus, 'panel_trail_1.wav', 21.469, gain_db=-3.5)
    place_cue(sfx_bus, 'panel_glint_1.wav', 22.019, gain_db=-5.5)

    # 3. 尾段柔和收净 + 两遍线性 loudnorm (-15 LUFS / -1.5 dBTP)
    raw_mix = apply_end_fade(bgm_bus + sfx_bus)
    sfx_bus = apply_end_fade(sfx_bus)
    raw_mix, touched_pct = guard_for_linear_loudnorm(raw_mix, i_target=-15.0, tp_target=-1.5)

    os.makedirs(os.path.dirname(RAW_MIX), exist_ok=True)
    sf.write(RAW_MIX, raw_mix.T.astype(np.float32), SR, subtype='FLOAT')

    m_in, m_out, eff_gain_db = two_pass_loudnorm(RAW_MIX, OUT_MIX, i_target=-15.0, tp_target=-1.5, lra=11.0)
    final_mix = load_stereo(OUT_MIX)

    # 4. 导出本地试听大礼包
    groups = [
        ('01_script_storyboard', 0.00, 5.38),
        ('02_slate_clap_rewind_m4', 5.25, 7.95),
        ('03_wax_pullcut_cutstop', 7.90, 13.75),
        ('04_cinema_drop_r05', 13.70, END_TOTAL),
    ]
    pairs = export_audition_bundle(sfx_bus, final_mix, eff_gain_db, AUDITION_DIR, groups)

    print('=== MiniMax Offline Mix Done ===')
    print(f'  Output     : {OUT_MIX} ({final_mix.shape[-1] / SR:.3f}s)')
    print(f'  PeakGuard  : touched={touched_pct:.4f}% samples')
    print(f'  Loudnorm   : type={m_out.get("normalization_type")}  in_I={m_in["input_i"]}  out_I={m_out["output_i"]} LUFS  out_TP={m_out["output_tp"]} dBTP  out_LRA={m_out["output_lra"]} LU')
    print(f'  Audition   : {AUDITION_DIR} ({len(pairs)} section pairs + full stems)')


if __name__ == '__main__':
    build_mix()

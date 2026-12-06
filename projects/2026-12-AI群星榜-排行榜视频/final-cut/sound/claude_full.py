# 由 make_full.py 从 claude/mix.py 生成，勿手改
"""ClaudeIntro (0–19.650s 含 R01 接尾，严格原样保留 9.820s bell_A.wav) 离线混音。"""
import os
import subprocess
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
from sfx_lib import measure_lufs
from mix_lib import (
    MUSIC_DIR, SFX_DIR, place_cue, guard_for_linear_loudnorm,
    make_duck_env, two_pass_loudnorm, export_audition_bundle, load_stereo,
)

SRC_BGM_MP3 = os.path.join(MUSIC_DIR, 'Claude BGM.mp3')
BELL_A_PATH = os.path.join(SFX_DIR, 'bell_A.wav')
OUT_MIX = os.path.join(HERE, 'out', 'claude_full.wav')
RAW_MIX = os.path.join(HERE, 'out', '_claude_raw.wav')
AUDITION_DIR = os.path.join(HERE, 'out', 'audition_claude')

END_TOTAL = 1189 / 30  # 15.623 s 开场 + R01 三个型号 24 s（成片总装）


def extract_ffmpeg_stereo(src_path, dur_sec):
    raw = subprocess.run(
        [
            'ffmpeg', '-hide_banner', '-loglevel', 'error',
            '-t', f'{dur_sec:.4f}', '-i', src_path,
            '-vn', '-ar', str(SR), '-ac', '2', '-f', 'f32le', 'pipe:1',
        ],
        capture_output=True, check=True,
    ).stdout
    arr = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).T.astype(np.float64)
    target_n = n_of(dur_sec)
    if arr.shape[-1] < target_n:
        arr = np.pad(arr, ((0, 0), (0, target_n - arr.shape[-1])))
    return arr[:, :target_n].copy()


def apply_end_fade(x, fade_start=1189 / 30 + 5.0, fade_end=1189 / 30 + 6.0):
    """在 19.60s（早于 589 帧 = 19.633s）前柔和归零并保持尾部静音。"""
    y = fade(x.copy(), fin=0.005, fout=0.0)
    i0 = max(0, min(y.shape[-1], n_of(fade_start)))
    i1 = max(i0 + 1, min(y.shape[-1], n_of(fade_end)))
    u = np.linspace(0.0, 1.0, i1 - i0)
    y[:, i0:i1] *= 0.5 * (1.0 + np.cos(np.pi * u))
    if i1 < y.shape[-1]:
        y[:, i1:] = 0.0
    return y


def build_mix():
    assert os.path.isfile(BELL_A_PATH), f'Missing required bell_A.wav at {BELL_A_PATH}'
    n = n_of(END_TOTAL)

    # 1. BGM：Claude BGM.mp3 (0–19.650s)，基础 -4.8 dB 从原始 -11 LUFS 落至 -15.8 LUFS
    bgm_raw = extract_ffmpeg_stereo(SRC_BGM_MP3, END_TOTAL)
    duck = make_duck_env(n, [
        (7.600,  2.0, 0.25, 0.05,  0.015),  # FABLE 落地瞬态
        (9.820,  4.0, 0.45, 0.06,  0.004),  # 9.820s bell_A.wav 原版大钟精确 -4.0 dB 闪避
        (10.320, 2.2, 0.28, 0.05,  0.015),  # CAGE 黑手扑笼
        (15.195, 3.0, 0.03, 0.045, 0.025),  # 高潮前 2 帧黑屏屏息
        (15.623, 2.2, 0.25, 0.05,  0.015),  # REVEAL 落入 R01
        (16.573, 3.5, 0.85, 0.55,  0.250),  # R01 M0 panel_rank (15.623 + 0.95)
        (22.823, 2.0, 0.55, 0.20,  0.120),  # R01 M1 panel_reveal（15.623 + 7.2，成片总装补）
        (30.823, 2.0, 0.55, 0.20,  0.120),  # R01 M2 panel_reveal（15.623 + 15.2，成片总装补）
    ])
    bgm_bus = bgm_raw * db(-4.8) * duck

    # 2. SFX 精准落点（对齐 intro/timeline.ts、SegType.tsx、cage.tsx、segments.tsx、clips.tsx）
    sfx_bus = silence(END_TOTAL)

    # 01 书冢 (0–4.017s)
    place_cue(sfx_bus, 'claude_ash_wind.wav', 0.000, gain_db=-8.0, clip_end=4.00)
    place_cue(sfx_bus, 'claude_emblem_crack.wav', 2.100, gain_db=-9.0)
    place_cue(sfx_bus, 'claude_emblem_crack.wav', 2.580, gain_db=-7.5)
    place_cue(sfx_bus, 'claude_pages_burst.wav', 3.070, gain_db=-7.5, clip_end=4.01)

    # 02 命名 + 证明 + FABLE + 穿门 (4.017–8.390s)
    for k, dt in enumerate([4.030, 4.520, 5.000, 5.490, 5.970, 6.460]):
        place_cue(sfx_bus, f'claude_card_press_{(k % 3) + 1}.wav', dt, gain_db=-8.5)
    for k, ot in enumerate([4.272, 4.762, 5.242, 5.732, 6.212]):
        place_cue(sfx_bus, 'claude_clip_flick.wav', ot, gain_db=-11.5, pan_shift=-0.25 if k % 2 == 0 else 0.25)
    place_cue(sfx_bus, 'claude_proof_stream.wav', 6.702, gain_db=-7.5, clip_end=7.58)
    place_cue(sfx_bus, 'claude_fable_slam.wav', 7.600, gain_db=-6.5)
    place_cue(sfx_bus, 'claude_qed_dive.wav', 7.910, gain_db=-7.0, clip_end=8.39)

    # 03 祈求烛海 + 04 圣所玫瑰窗原版大钟 (9.820s bell_A.wav 绝不覆盖/修改) + 黑手扑笼
    place_cue(sfx_bus, 'claude_candle_sea.wav', 8.390, gain_db=-7.5, clip_end=9.81)
    place_cue(sfx_bus, 'bell_A.wav', 9.820, gain_db=-2.8)
    place_cue(sfx_bus, 'claude_cage_slam.wav', 10.320, gain_db=-6.5, clip_end=11.75)

    # 05 名墙刻名 + 先代蜡烛两两熄灭
    place_cue(sfx_bus, 'claude_wall_carve.wav', 11.754, gain_db=-8.0)
    for idx, (ct, pan_s) in enumerate(zip([12.260, 12.740, 13.220], [-0.35, 0.0, 0.35])):
        place_cue(sfx_bus, f'claude_candle_out_{idx + 1}.wav', ct, gain_db=-7.5, pan_shift=pan_s)

    # 06 传火（15.195s 前归零屏息）+ 07 高潮握臂救赎落定 R01
    place_cue(sfx_bus, 'claude_ember_pass.wav', 13.689, gain_db=-6.8, clip_end=15.195)
    place_cue(sfx_bus, 'claude_climax_rescue.wav', 15.270, gain_db=-6.5)

    # R01 主面板预览尾巴（T.REVEAL = 15.623s，rank = 1 -> k = 1 -> v = (1 % 3) + 1 = 2）
    place_cue(sfx_bus, 'panel_rank.wav', 16.023, gain_db=-5.5)
    place_cue(sfx_bus, 'panel_trail_2.wav', 17.523, gain_db=-4.0)
    place_cue(sfx_bus, 'panel_glint_2.wav', 18.073, gain_db=-6.0)
    # 成片总装补：R01 第二、三个型号（k = 2 → v = 3；k = 3 → v = 1）
    place_cue(sfx_bus, 'panel_reveal.wav', 22.823, gain_db=-5.5)
    place_cue(sfx_bus, 'panel_trail_3.wav', 23.523, gain_db=-4.0)
    place_cue(sfx_bus, 'panel_glint_3.wav', 24.073, gain_db=-6.0)
    place_cue(sfx_bus, 'panel_reveal.wav', 30.823, gain_db=-5.5)
    place_cue(sfx_bus, 'panel_trail_1.wav', 31.523, gain_db=-4.0)
    place_cue(sfx_bus, 'panel_glint_1.wav', 32.073, gain_db=-6.0)

    # 3. 尾段平滑收净 + 纯线性 loudnorm (-15 LUFS / -1.5 dBTP)
    raw_mix = apply_end_fade(bgm_bus + sfx_bus)
    sfx_bus = apply_end_fade(sfx_bus)
    raw_mix, touched_pct = guard_for_linear_loudnorm(raw_mix, i_target=-15.0, tp_target=-1.5)

    os.makedirs(os.path.dirname(RAW_MIX), exist_ok=True)
    sf.write(RAW_MIX, raw_mix.T.astype(np.float32), SR, subtype='FLOAT')

    m_in, m_out, eff_gain_db = two_pass_loudnorm(RAW_MIX, OUT_MIX, i_target=-15.0, tp_target=-1.5, lra=11.0)
    final_mix = load_stereo(OUT_MIX)

    groups = [
        ('01_library_naming_fable', 0.00, 8.39),
        ('02_candles_bellA_cage', 8.35, 11.78),
        ('03_wall_ember_rescue_r01', 11.75, END_TOTAL),
    ]
    pairs = export_audition_bundle(sfx_bus, final_mix, eff_gain_db, AUDITION_DIR, groups)

    dry_sfx_lufs = measure_lufs(sfx_bus * db(eff_gain_db))
    print('=== Claude Offline Mix Done ===')
    print(f'  Output     : {OUT_MIX} ({final_mix.shape[-1] / SR:.3f}s)')
    print(f'  Bell Pres. : {BELL_A_PATH} placed verbatim @ 9.820s (-2.8 dB + -4.0 dB BGM duck)')
    print(f'  PeakGuard  : touched={touched_pct:.4f}% samples')
    print(f'  Loudnorm   : type={m_out.get("normalization_type")}  in_I={m_in["input_i"]}  out_I={m_out["output_i"]} LUFS  out_TP={m_out["output_tp"]} dBTP  out_LRA={m_out["output_lra"]} LU')
    print(f'  Dry SFX    : {dry_sfx_lufs:.2f} LUFS')
    print(f'  Audition   : {AUDITION_DIR} ({len(pairs)} section pairs + full stems)')


if __name__ == '__main__':
    build_mix()

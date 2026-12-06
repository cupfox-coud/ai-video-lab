# 由 make_full.py 从 gemini/mix.py 生成，勿手改
"""GeminiIntro (0–42.500s 含人声对白闪避与 R02 接尾) 离线混音：精准对齐 timeline.ts + 两遍线性 loudnorm (-15 LUFS)。"""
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
from dsp import SR, n_of, silence, place, db, fade, filt
from sfx_lib import measure_lufs
from mix_lib import (
    MUSIC_DIR, place_cue, guard_for_linear_loudnorm,
    make_duck_env, two_pass_loudnorm, export_audition_bundle, load_stereo,
)

SRC_BGM_MP3 = os.path.join(MUSIC_DIR, 'GPT BGM_SIN RETROCEDER.mp3')
SRC_VOICE_MP4 = os.path.join(
    ROOT_DIR, '06_美术资产', '09_开场_Gemini', 'clips', 'stage',
    'h3_20261206_111815_a368bb5ac784.mp4',
)
OUT_MIX = os.path.join(HERE, 'out', 'gemini_full.wav')
RAW_MIX = os.path.join(HERE, 'out', '_gemini_raw.wav')
VOICE_WAV = os.path.join(HERE, 'renders2', '_gemini_voice.wav')
AUDITION_DIR = os.path.join(HERE, 'out', 'audition_gemini')

END_TOTAL = 42.500
SONG_OFFSET = 43.090


def extract_ffmpeg_stereo(src_path, ss_sec, dur_sec):
    """通过 ffmpeg 精确抽取并重采样至 48kHz 立体声 float64 (2, N)。"""
    raw = subprocess.run(
        [
            'ffmpeg', '-hide_banner', '-loglevel', 'error',
            '-ss', f'{ss_sec:.4f}', '-t', f'{dur_sec:.4f}', '-i', src_path,
            '-vn', '-ar', str(SR), '-ac', '2', '-f', 'f32le', 'pipe:1',
        ],
        capture_output=True, check=True,
    ).stdout
    arr = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).T.astype(np.float64)
    target_n = n_of(dur_sec)
    if arr.shape[-1] < target_n:
        arr = np.pad(arr, ((0, 0), (0, target_n - arr.shape[-1])))
    return arr[:, :target_n].copy()


def apply_end_fade(x, fade_start=40.90, fade_end=42.40):
    """在 42.40s（早于 1273 帧 = 42.433s）前柔和归零并保持尾部静音。"""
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

    # 1. BGM：从 GPT BGM_SIN RETROCEDER.mp3 43.090s 起抽取全长 42.500s（不破坏 Gemini_开场铺底.wav）
    bgm_raw = extract_ffmpeg_stereo(SRC_BGM_MP3, SONG_OFFSET, END_TOTAL)
    bgm_raw = fade(bgm_raw, fin=0.003, fout=0.0)  # 成片总装：GPT 段音乐直接接进来
    duck = make_duck_env(n, [
        (2.950,  4.5, 0.35, 1.85, 0.120),  # 人声对白闪避：「大家好～我是 Gemini！」
        (16.283, 2.2, 0.25, 1.05, 0.040),  # BACKSTAGE 后台谷底让位给热敏小票机
        (18.188, 2.2, 0.25, 0.05, 0.015),  # CLIMAX 强拍爆发瞬态呼吸
        (19.383, 3.5, 0.85, 0.55, 0.250),  # R02 M0 panel_rank 落定 (18.433 + 0.95)
        (25.633, 2.0, 0.50, 0.20, 0.100),  # R02 M1 panel_reveal (18.433 + 7.20)
        (33.633, 2.0, 0.50, 0.20, 0.100),  # R02 M2 panel_reveal (18.433 + 15.20)
    ])
    bgm_bus = bgm_raw * db(-10.8) * duck

    # 2. 原声人声（2.950–5.000s，「大家好～我是 Gemini！」）
    vox_raw = extract_ffmpeg_stereo(SRC_VOICE_MP4, 0.300, 2.050)
    vox_clean = filt(vox_raw, 'hp', 110.0)
    vox_clean = fade(vox_clean, fin=0.100, fout=0.167)
    os.makedirs(os.path.dirname(VOICE_WAV), exist_ok=True)
    sf.write(VOICE_WAV, (vox_clean * db(-5.5)).T.astype(np.float32), SR, subtype='PCM_24')
    vox_bus = silence(END_TOTAL)
    place(vox_bus, vox_clean * db(-5.5), 2.950)

    # 3. SFX 精准落点（对齐 intro_gemini/timeline.ts 与 seg*.tsx）
    sfx_bus = silence(END_TOTAL)

    # 01 门票打孔压印与「已检票」重印 + 撕副券 + 场灯熄灭
    for k, (st, g_db, pan_s) in enumerate(zip(
        [0.093, 0.569, 1.045, 1.521, 1.998],
        [-8.5, -9.0, -8.5, -8.5, -6.5],
        [-0.25, 0.20, -0.15, 0.15, 0.0],
    )):
        place_cue(sfx_bus, f'gemini_ticket_stamp_{(k % 3) + 1}.wav', st, gain_db=g_db, pan_shift=pan_s)
    place_cue(sfx_bus, 'gemini_ticket_tear.wav', 2.474, gain_db=-6.5)
    place_cue(sfx_bus, 'gemini_lights_out.wav', 2.610, gain_db=-6.0)

    # 02 追光与四角星转场（轻放让位人声）
    place_cue(sfx_bus, 'gemini_spot_strike.wav', 2.950, gain_db=-7.5)
    place_cue(sfx_bus, 'gemini_iris_whoosh.wav', 4.595, gain_db=-7.5)
    place_cue(sfx_bus, 'gemini_iris_whoosh.wav', 8.444, gain_db=-7.5)

    # 03 群聊「极其」气泡 + 弹幕洪流 + 4 枚巨型印章
    for k, ct in enumerate([4.855, 5.093, 5.320, 5.569, 5.800, 6.045, 6.280, 6.521, 6.760]):
        place_cue(sfx_bus, f'gemini_chat_pop_{(k % 3) + 1}.wav', ct, gain_db=-9.0, pan_shift=-0.22 if k % 2 == 0 else 0.22)
    place_cue(sfx_bus, 'gemini_chat_flood.wav', 7.000, gain_db=-8.0, clip_end=8.62)
    place_cue(sfx_bus, 'gemini_jiqi_stamp_1.wav', 7.000, gain_db=-7.0, pan_shift=-0.22)
    place_cue(sfx_bus, 'gemini_jiqi_stamp_2.wav', 7.476, gain_db=-6.0, pan_shift=0.22)
    place_cue(sfx_bus, 'gemini_jiqi_stamp_1.wav', 7.952, gain_db=-7.0, pan_shift=-0.18)
    place_cue(sfx_bus, 'gemini_jiqi_stamp_2.wav', 8.429, gain_db=-6.0, pan_shift=0.0)

    # 04 三张 SSR 小卡 + 贴纸点触 + 生吞两百万字
    for idx, (kt, pan_s) in enumerate(zip([8.664, 9.616, 10.569], [-0.30, 0.00, 0.30])):
        place_cue(sfx_bus, f'gemini_card_slap_{idx + 1}.wav', kt, gain_db=-6.5, pan_shift=pan_s)
    for k, st in enumerate([8.902, 9.140, 9.854, 10.807, 11.045]):
        place_cue(sfx_bus, 'gemini_chat_pop_1.wav', st, gain_db=-11.5, pan_shift=-0.18 if k % 2 == 0 else 0.18)
    place_cue(sfx_bus, 'gemini_swallow.wav', 11.521, gain_db=-6.0, clip_end=12.47)

    # 05 裂缝与 RGB 冲刺碎裂
    for ct in [12.474, 12.950, 13.426, 13.902, 15.331]:
        place_cue(sfx_bus, 'gemini_crack_1.wav', ct, gain_db=-7.0)
    place_cue(sfx_bus, 'gemini_crack_2.wav', 14.855, gain_db=-5.5)
    place_cue(sfx_bus, 'gemini_glitch_rush.wav', 14.379, gain_db=-6.5, clip_end=16.28)

    # 06 后台谷底小票机 + 07 万人荧光棒海 + 08 高潮砸亮与穿星转场
    place_cue(sfx_bus, 'gemini_receipt_feed.wav', 16.283, gain_db=-5.0, clip_end=17.48)
    place_cue(sfx_bus, 'gemini_encore_rise.wav', 17.020, gain_db=-5.5, clip_end=18.185)
    place_cue(sfx_bus, 'gemini_climax_drop.wav', 18.188, gain_db=-5.0)
    place_cue(sfx_bus, 'gemini_jiqi_stamp_2.wav', 18.664, gain_db=-8.5)
    place_cue(sfx_bus, 'gemini_star_handoff.wav', 19.140, gain_db=-5.5)

    # R02 主面板接尾（CUT=574f, PRE=21f -> M0=553f=18.433s, rank=2, SEG=8.0, OV=0.8, SHIFT=1.2）
    # M0 (k=2 -> v=3)
    place_cue(sfx_bus, 'panel_rank.wav', 18.833, gain_db=-6.0)
    place_cue(sfx_bus, 'panel_trail_3.wav', 20.333, gain_db=-3.5)
    place_cue(sfx_bus, 'panel_glint_3.wav', 20.883, gain_db=-5.5)
    # M1 (18.433 + 7.20 = 25.633s, k=3 -> v=1)
    place_cue(sfx_bus, 'panel_reveal.wav', 25.633, gain_db=-4.5)
    place_cue(sfx_bus, 'panel_trail_1.wav', 26.333, gain_db=-3.5)
    place_cue(sfx_bus, 'panel_glint_1.wav', 26.883, gain_db=-5.5)
    # M2 (18.433 + 15.20 = 33.633s, k=4 -> v=2)
    place_cue(sfx_bus, 'panel_reveal.wav', 33.633, gain_db=-4.5)
    place_cue(sfx_bus, 'panel_trail_2.wav', 34.333, gain_db=-3.5)
    place_cue(sfx_bus, 'panel_glint_2.wav', 34.883, gain_db=-5.5)

    # 4. 尾段平滑收净 + 纯线性 loudnorm (-15 LUFS / -1.5 dBTP)
    raw_mix = apply_end_fade(bgm_bus + vox_bus + sfx_bus)
    sfx_bus = apply_end_fade(sfx_bus)
    raw_mix, touched_pct = guard_for_linear_loudnorm(raw_mix, i_target=-15.0, tp_target=-1.5)

    os.makedirs(os.path.dirname(RAW_MIX), exist_ok=True)
    sf.write(RAW_MIX, raw_mix.T.astype(np.float32), SR, subtype='FLOAT')

    m_in, m_out, eff_gain_db = two_pass_loudnorm(RAW_MIX, OUT_MIX, i_target=-15.0, tp_target=-1.5, lra=11.0)
    final_mix = load_stereo(OUT_MIX)

    groups = [
        ('01_ticket_spot_voice', 0.00, 4.90),
        ('02_chat_cards_swallow', 4.80, 12.50),
        ('03_crack_valley_climax', 12.40, 20.40),
        ('04_r02_panel_tail', 18.40, END_TOTAL),
    ]
    pairs = export_audition_bundle(sfx_bus, final_mix, eff_gain_db, AUDITION_DIR, groups)

    dry_sfx_lufs = measure_lufs(sfx_bus * db(eff_gain_db))
    dry_vox_lufs = measure_lufs((vox_clean * db(-5.5 + eff_gain_db)))
    print('=== Gemini Offline Mix Done ===')
    print(f'  Output     : {OUT_MIX} ({final_mix.shape[-1] / SR:.3f}s)')
    print(f'  PeakGuard  : touched={touched_pct:.4f}% samples')
    print(f'  Loudnorm   : type={m_out.get("normalization_type")}  in_I={m_in["input_i"]}  out_I={m_out["output_i"]} LUFS  out_TP={m_out["output_tp"]} dBTP  out_LRA={m_out["output_lra"]} LU')
    print(f'  Stems      : Dry SFX={dry_sfx_lufs:.2f} LUFS  Dry Voice={dry_vox_lufs:.2f} LUFS')
    print(f'  Audition   : {AUDITION_DIR} ({len(pairs)} section pairs + full stems)')


if __name__ == '__main__':
    build_mix()

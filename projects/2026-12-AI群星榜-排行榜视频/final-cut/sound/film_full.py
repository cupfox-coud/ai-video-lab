# 由 make_full.py 从 panel/mix_film.py 生成，勿手改
"""全片（OpeningA 0–15s + R15..R04 15–147s，共 147.000s）与纯面板 R15–R04（132.000s）终混定稿。"""
import json
import os
import sys
import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
SOUND_DIR = os.path.dirname(HERE)
ROOT_DIR = os.path.dirname(os.path.dirname(SOUND_DIR))
sys.path.insert(0, SOUND_DIR)

from dsp import SR, n_of, silence, place, db, fade
from sfx_lib import measure_lufs
from mix_lib import (
    MUSIC_DIR, load_stereo, place_cue, guard_for_linear_loudnorm,
    make_duck_env, two_pass_loudnorm,
)

VIGOR_WAV = os.path.join(MUSIC_DIR, 'VIGOR_正片铺底.wav')
OPEN_A_DRY_SFX = os.path.join(SOUND_DIR, 'opening_a', 'audition_wavs', '00_DRY_SFX_full.wav')
V6DATA_JSON = os.path.join(ROOT_DIR, '07_视频工程', 'remotion', 'src', 'data', 'v6data.json')
MEDIA_JSON = os.path.join(ROOT_DIR, '07_视频工程', 'remotion', 'src', 'data', 'media.json')
MUSIC_JSON = os.path.join(ROOT_DIR, '07_视频工程', 'remotion', 'src', 'data', 'music.json')

OUT_FILM = os.path.join(HERE, 'out', 'film_r15_r06_mix.wav')
OUT_PANELS = os.path.join(HERE, 'out', 'panel_r15_r06_only_mix.wav')
OUT_R15_PREVIEW = os.path.join(HERE, 'out', '_r15_slice.wav')

RAW_FILM = os.path.join(HERE, 'out', '_film_raw.wav')
RAW_PANELS = os.path.join(HERE, 'out', '_panels_raw.wav')

HIDE = {'Tencent Hy4 Flash'}
MUSIC_GAIN_DB = -10.0
SEG_SEC = 6.0
OV_SEC = 0.8
SHIFT_SEC = 1.2


def apply_cosine_end_fade(x, fade_start_sec, fade_end_sec):
    y = fade(x.copy(), fin=0.010, fout=0.0)
    i0 = max(0, min(y.shape[-1], n_of(fade_start_sec)))
    i1 = max(i0 + 1, min(y.shape[-1], n_of(fade_end_sec)))
    u = np.linspace(0.0, 1.0, i1 - i0)
    y[:, i0:i1] *= 0.5 * (1.0 + np.cos(np.pi * u))
    if i1 < y.shape[-1]:
        y[:, i1:] = 0.0
    return y


def build_film_and_panel_mixes():
    with open(V6DATA_JSON, encoding='utf-8') as f:
        v6data = json.load(f)
    with open(MEDIA_JSON, encoding='utf-8') as f:
        media_data = json.load(f)
    with open(MUSIC_JSON, encoding='utf-8') as f:
        mdata = json.load(f)

    open_s = float(mdata['open_s'])   # 15.000
    total_s = float(mdata['film_s'])  # 147.000
    n_total = n_of(total_s)

    vigor_raw = load_stereo(VIGOR_WAV)
    if vigor_raw.shape[-1] < n_total:
        vigor_raw = np.pad(vigor_raw, ((0, 0), (0, n_total - vigor_raw.shape[-1])))
    vigor_raw = vigor_raw[:, :n_total].copy()

    # 1. 计算 R15..R04 精确起点、闪避与 Panel 音效落点（对齐 VendorShow.tsx 与 music.ts）
    duck_specs = []
    panel_sfx_bus = silence(total_s)
    t_cur = open_s
    rank_count = 0
    model_count = 0

    for rank in range(15, 5, -1):  # 成片总装：VIGOR 只铺到第 6 名，第 5 名起是各家开场
        v = v6data[f'{rank:02d}']
        med_list = media_data[f'{rank:02d}']
        shown = [
            i for i, _m in enumerate(v['models'])
            if med_list[i]['name'] not in HIDE
        ]
        # 严格对齐 music.ts musicVolume: hit = s + 0.95s, 前坡 0.25s, 保持 0.60s, 回升 1.00s, -4 dB
        duck_specs.append((t_cur + 0.95, 4.0, 1.00, 0.60, 0.25))

        for j, _i in enumerate(shown):
            from_s = t_cur + j * SEG_SEC - (OV_SEC if j > 0 else 0.0)
            d = 0.0 if j == 0 else SHIFT_SEC
            var = ((rank + j) % 3) + 1
            if j == 0:
                place_cue(panel_sfx_bus, 'panel_rank.wav', from_s + 0.40, gain_db=-4.5)
            else:
                place_cue(panel_sfx_bus, 'panel_reveal.wav', from_s, gain_db=-4.5)
            place_cue(panel_sfx_bus, f'panel_trail_{var}.wav', from_s + 1.90 - d, gain_db=-3.5)
            place_cue(panel_sfx_bus, f'panel_glint_{var}.wav', from_s + 2.45 - d, gain_db=-5.5)
            model_count += 1

        t_cur += len(shown) * SEG_SEC
        rank_count += 1

    assert abs(t_cur - total_s) < 1e-6, f'Expected end {total_s}s, got {t_cur}s'

    duck_env = make_duck_env(n_total, duck_specs)
    bgm_bus = vigor_raw * db(MUSIC_GAIN_DB) * duck_env

    # 2. 叠加 0–15.000s OpeningA 已定稿 Dry SFX Stem（柔和并入 Film 总线）
    open_sfx_bus = silence(total_s)
    open_a_dry = load_stereo(OPEN_A_DRY_SFX)[:, :n_of(open_s)]
    open_a_dry = fade(open_a_dry * db(-1.5), fin=0.005, fout=0.045)
    place(open_sfx_bus, open_a_dry, 0.000)

    film_sfx_bus = open_sfx_bus + panel_sfx_bus
    raw_film = apply_cosine_end_fade(bgm_bus + film_sfx_bus, total_s - 2.50, total_s - 0.05)
    raw_film, touched_film = guard_for_linear_loudnorm(raw_film, i_target=-15.0, tp_target=-1.5)

    os.makedirs(os.path.dirname(RAW_FILM), exist_ok=True)
    sf.write(RAW_FILM, raw_film.T.astype(np.float32), SR, subtype='FLOAT')
    m_in_f, m_out_f, eff_f = two_pass_loudnorm(RAW_FILM, OUT_FILM, i_target=-15.0, tp_target=-1.5, lra=11.0)
    final_film = load_stereo(OUT_FILM)

    # 3. 单独输出纯 R15..R04 面板母带 (132.000s: 从 15.000s 切至 147.000s)
    i_open = n_of(open_s)
    raw_panels = apply_cosine_end_fade((bgm_bus + panel_sfx_bus)[:, i_open:], (total_s - open_s) - 2.50, (total_s - open_s) - 0.05)
    raw_panels, touched_pan = guard_for_linear_loudnorm(raw_panels, i_target=-15.0, tp_target=-1.5)
    sf.write(RAW_PANELS, raw_panels.T.astype(np.float32), SR, subtype='FLOAT')
    m_in_p, m_out_p, eff_p = two_pass_loudnorm(RAW_PANELS, OUT_PANELS, i_target=-15.0, tp_target=-1.5, lra=11.0)
    final_panels = load_stereo(OUT_PANELS)

    # 4. 切出 R15 12.000s 抽检音频用于 Remotion 半分辨率成片预览（15.000..27.000s）
    r15_slice = final_film[:, i_open:i_open + n_of(12.000)].copy()
    r15_slice = fade(r15_slice, fin=0.010, fout=0.045)
    sf.write(OUT_R15_PREVIEW, r15_slice.T.astype(np.float32), SR, subtype='PCM_24')

    print('=== Panel / Film Master Reconciliation Done ===')
    print(f'  Ranks/Models : {rank_count} vendors (R15..R04), {model_count} shown models, total={t_cur:.3f}s')
    print(f'  Film Mix     : {OUT_FILM} ({final_film.shape[-1] / SR:.3f}s)')
    print(f'    PeakGuard  : touched={touched_film:.4f}%  Loudnorm: type={m_out_f.get("normalization_type")}  out_I={m_out_f["output_i"]} LUFS  out_TP={m_out_f["output_tp"]} dBTP  eff_gain={eff_f:+.2f} dB')
    print(f'    Dry SFX    : {measure_lufs(film_sfx_bus * db(eff_f)):.2f} LUFS')
    print(f'  Panels Mix   : {OUT_PANELS} ({final_panels.shape[-1] / SR:.3f}s)')
    print(f'    PeakGuard  : touched={touched_pan:.4f}%  Loudnorm: type={m_out_p.get("normalization_type")}  out_I={m_out_p["output_i"]} LUFS  out_TP={m_out_p["output_tp"]} dBTP  eff_gain={eff_p:+.2f} dB')
    print(f'  R15 Preview  : {OUT_R15_PREVIEW} ({r15_slice.shape[-1] / SR:.3f}s, LUFS={measure_lufs(r15_slice):.2f})')


if __name__ == '__main__':
    build_film_and_panel_mixes()

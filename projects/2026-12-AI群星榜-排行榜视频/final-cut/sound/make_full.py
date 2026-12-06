"""成片总装第 1 步：从各模块已定稿的 mix.py 生成「完整面板版」混音脚本（只改时长、铺底、面板音效、结尾），输出到 final/，原脚本和原母带一律不动。

  D:\\App\\Conda\\python.exe 07_视频工程/sound/final/make_full.py   → 生成 final/*_full.py 并依次运行，母带在 final/out/

每一处替换都必须恰好命中一次，否则报错（原脚本被别人改过时不会悄悄生成错的版本）。
帧数与 remotion/src/FinalCut.tsx 一致（30 fps）：MiniMax 827 / Muse 1045 / GPT 1178 / Gemini 1273 / Claude 1189 / 面板 R15–R06 102 s。
"""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SOUND = os.path.dirname(HERE)
PY = sys.executable

HEAD_IMPORT = "from bed import extended_bed, splice_skip\nfrom dsp import fade as _fade\n"


def redirect(src, mod):
    """OUT_MIX / RAW_MIX / AUDITION_DIR 改到 final/out/"""
    lines = src.split('\n')
    hit = {'OUT_MIX =': 0, 'RAW_MIX =': 0, 'AUDITION_DIR =': 0}
    for i, ln in enumerate(lines):
        if ln.startswith('OUT_MIX ='):
            lines[i] = f"OUT_MIX = os.path.join(HERE, 'out', '{mod}_full.wav')"; hit['OUT_MIX ='] += 1
        elif ln.startswith('RAW_MIX ='):
            lines[i] = f"RAW_MIX = os.path.join(HERE, 'out', '_{mod}_raw.wav')"; hit['RAW_MIX ='] += 1
        elif ln.startswith('AUDITION_DIR ='):
            lines[i] = f"AUDITION_DIR = os.path.join(HERE, 'out', 'audition_{mod}')"; hit['AUDITION_DIR ='] += 1
    assert all(v == 1 for v in hit.values()), (mod, hit)
    return '\n'.join(lines)


def rep(src, old, new, mod):
    c = src.count(old)
    if c != 1:
        raise SystemExit(f'[{mod}] 替换点应出现 1 次，实际 {c} 次：{old[:80]!r}')
    return src.replace(old, new)


def add_import(src, mod):
    anchor = '\nfrom dsp import'
    i = src.index(anchor)
    return src[:i + 1] + HEAD_IMPORT + src[i + 1:]


PATCHES = {
    'minimax': [
        ('END_TOTAL = 23.500', 'END_TOTAL = 827 / 30  # 15.569 s 开场 + R05 两个型号 12 s（成片总装）'),
        # 结尾不淡出：后面是名次闪卡 04，LUZ ROJA 接着放（assemble.py）
        ('def apply_end_fade(x, fade_start=23.15, fade_end=23.45):', 'def apply_end_fade(x, fade_start=827 / 30 + 5.0, fade_end=827 / 30 + 6.0):'),
        ("bgm_raw = load_stereo(os.path.join(MUSIC_DIR, 'MiniMax_开场铺底.wav'))[:, :n]",
         "bgm_raw, _g = extended_bed(os.path.join(MUSIC_DIR, 'MiniMax BGM_LUZ ROJA.mp3'), 0.0, END_TOTAL, os.path.join(MUSIC_DIR, 'MiniMax_开场铺底.wav'))"),
    ],
    'muse': [
        ('END_TOTAL = 24.740', 'END_TOTAL = 1045 / 30  # 16.83 s 开场 + R04 三个型号 18 s（成片总装）'),
        ('def apply_end_fade(x, fade_start=24.40, fade_end=24.70):', 'def apply_end_fade(x, fade_start=1045 / 30 - 1.5, fade_end=1045 / 30 - 0.02):'),
        ("bgm_raw = load_stereo(os.path.join(MUSIC_DIR, 'Muse_开场铺底.wav'))[:, :n]",
         "bgm_raw, _g = extended_bed(os.path.join(MUSIC_DIR, 'MiniMax BGM_LUZ ROJA.mp3'), 44.46, END_TOTAL, os.path.join(MUSIC_DIR, 'Muse_开场铺底.wav'))\n"
         "    # 开头不淡入：前面闪卡 04 的 LUZ ROJA 是连续接过来的"),
        ('        (22.030, 2.0, 0.55, 0.20, 0.120),  # R04 M1 panel_reveal\n',
         '        (22.030, 2.0, 0.55, 0.20, 0.120),  # R04 M1 panel_reveal\n'
         '        (28.030, 2.0, 0.55, 0.20, 0.120),  # R04 M2 panel_reveal（16.83 + 11.2，成片总装补）\n'),
        ("    place_cue(sfx_bus, 'panel_glint_1.wav', 23.280, gain_db=-5.5)\n",
         "    place_cue(sfx_bus, 'panel_glint_1.wav', 23.280, gain_db=-5.5)\n"
         "    # R04 第三个型号（成片总装补）\n"
         "    place_cue(sfx_bus, 'panel_reveal.wav', 28.030, gain_db=-4.5)\n"
         "    place_cue(sfx_bus, 'panel_trail_3.wav', 28.730, gain_db=-3.5)\n"
         "    place_cue(sfx_bus, 'panel_glint_3.wav', 29.280, gain_db=-5.5)\n"),
    ],
    'gpt': [
        ('END_TOTAL = 23.200', 'END_TOTAL = 1178 / 30  # 15.27 s 开场 + R03 三个型号 24 s（成片总装）'),
        # 结尾不淡出：音乐在硬切处直接接进 Gemini（同一首曲子）
        ('def apply_end_fade(x, fade_start=22.85, fade_end=23.14):', 'def apply_end_fade(x, fade_start=1178 / 30 + 5.0, fade_end=1178 / 30 + 6.0):'),
        ("bgm_raw = load_stereo(os.path.join(MUSIC_DIR, 'GPT_开场铺底.wav'))[:, :n]",
         "_x, _g = extended_bed(os.path.join(MUSIC_DIR, 'GPT BGM_SIN RETROCEDER.mp3'), 0.0, END_TOTAL + 6.0, os.path.join(MUSIC_DIR, 'GPT_开场铺底.wav'))\n"
         "    # Gemini 的音乐从原曲 43.09 s 起；GPT 面板放完是原曲 39.27 s。在第 20 小节线（38.139 s，提前 50 ms 切）向后跳两小节，\n"
         "    # 硬切处两边就是同一首曲子的连续位置（误差约 14 ms），不用淡出也不会断。\n"
         "    bgm_raw, _skip = splice_skip(_x, 0.043 + 20 * 1.9048 - 0.05, 1 * 1.9048)  # 改稿：后面加了一小节的名次闪卡 02，这里只跳 1 小节\n"
         "    bgm_raw = bgm_raw[:, :n]\n"
         "    print(f'  GPT 结尾在原曲 {END_TOTAL + _skip:.4f}s（Gemini 从 43.090s 起），音乐增益 {20 * np.log10(_g) - 0.5:+.2f} dB（未计 loudnorm）')"),
        ('        (22.470, 2.0, 0.45, 0.20, 0.100),  # R03 M1 panel_reveal 收尾切换\n',
         '        (22.470, 2.0, 0.45, 0.20, 0.100),  # R03 M1 panel_reveal 收尾切换\n'
         '        (30.470, 2.0, 0.45, 0.20, 0.100),  # R03 M2 panel_reveal（15.27 + 15.2，成片总装补）\n'),
        ("    place_cue(sfx_bus, 'panel_reveal.wav', 22.470, gain_db=-5.5)\n",
         "    place_cue(sfx_bus, 'panel_reveal.wav', 22.470, gain_db=-5.5)\n"
         "    # 成片总装补：M1 的星轨/高光，M2 整组（k = 4 → v = 2；k = 5 → v = 3）\n"
         "    place_cue(sfx_bus, 'panel_trail_2.wav', 23.170, gain_db=-3.5)\n"
         "    place_cue(sfx_bus, 'panel_glint_2.wav', 23.720, gain_db=-5.5)\n"
         "    place_cue(sfx_bus, 'panel_reveal.wav', 30.470, gain_db=-5.5)\n"
         "    place_cue(sfx_bus, 'panel_trail_3.wav', 31.170, gain_db=-3.5)\n"
         "    place_cue(sfx_bus, 'panel_glint_3.wav', 31.720, gain_db=-5.5)\n"),
    ],
    'gemini': [
        # 开头不再淡入：前面 GPT 的音乐是同一首曲子的连续位置
        ('bgm_raw = fade(bgm_raw, fin=0.025, fout=0.0)', 'bgm_raw = fade(bgm_raw, fin=0.003, fout=0.0)  # 成片总装：GPT 段音乐直接接进来'),
        # 结尾 0.3 s → 1.5 s 淡出，再硬切进 Claude（另一首曲子）
        ('def apply_end_fade(x, fade_start=42.10, fade_end=42.40):', 'def apply_end_fade(x, fade_start=40.90, fade_end=42.40):'),
    ],
    'claude': [
        ('END_TOTAL = 19.650', 'END_TOTAL = 1189 / 30  # 15.623 s 开场 + R01 三个型号 24 s（成片总装）'),
        # 结尾不淡出：后面是结尾数据总结（Outro），Claude BGM 接着放到曲末（assemble.py 续上）
        ('def apply_end_fade(x, fade_start=19.32, fade_end=19.60):', 'def apply_end_fade(x, fade_start=1189 / 30 + 5.0, fade_end=1189 / 30 + 6.0):'),
        ('        (16.573, 3.5, 0.85, 0.55,  0.250),  # R01 M0 panel_rank (15.623 + 0.95)\n',
         '        (16.573, 3.5, 0.85, 0.55,  0.250),  # R01 M0 panel_rank (15.623 + 0.95)\n'
         '        (22.823, 2.0, 0.55, 0.20,  0.120),  # R01 M1 panel_reveal（15.623 + 7.2，成片总装补）\n'
         '        (30.823, 2.0, 0.55, 0.20,  0.120),  # R01 M2 panel_reveal（15.623 + 15.2，成片总装补）\n'),
        ("    place_cue(sfx_bus, 'panel_glint_2.wav', 18.073, gain_db=-6.0)\n",
         "    place_cue(sfx_bus, 'panel_glint_2.wav', 18.073, gain_db=-6.0)\n"
         "    # 成片总装补：R01 第二、三个型号（k = 2 → v = 3；k = 3 → v = 1）\n"
         "    place_cue(sfx_bus, 'panel_reveal.wav', 22.823, gain_db=-5.5)\n"
         "    place_cue(sfx_bus, 'panel_trail_3.wav', 23.523, gain_db=-4.0)\n"
         "    place_cue(sfx_bus, 'panel_glint_3.wav', 24.073, gain_db=-6.0)\n"
         "    place_cue(sfx_bus, 'panel_reveal.wav', 30.823, gain_db=-5.5)\n"
         "    place_cue(sfx_bus, 'panel_trail_1.wav', 31.523, gain_db=-4.0)\n"
         "    place_cue(sfx_bus, 'panel_glint_1.wav', 32.073, gain_db=-6.0)\n"),
    ],
}

FILM_PATCHES = [
    ('    for rank in range(15, 3, -1):', '    for rank in range(15, 5, -1):  # 成片总装：VIGOR 只铺到第 6 名，第 5 名起是各家开场'),
    ("OUT_FILM = os.path.join(MUSIC_DIR, 'film_r15_r04_mix.wav')", "OUT_FILM = os.path.join(HERE, 'out', 'film_r15_r06_mix.wav')"),
    ("OUT_PANELS = os.path.join(MUSIC_DIR, 'panel_r15_r04_only_mix.wav')", "OUT_PANELS = os.path.join(HERE, 'out', 'panel_r15_r06_only_mix.wav')"),
    ("OUT_R15_PREVIEW = os.path.join(HERE, 'renders4', 'r15_mix_preview.wav')", "OUT_R15_PREVIEW = os.path.join(HERE, 'out', '_r15_slice.wav')"),
    ("RAW_FILM = os.path.join(HERE, 'renders4', '_film_raw.wav')", "RAW_FILM = os.path.join(HERE, 'out', '_film_raw.wav')"),
    ("RAW_PANELS = os.path.join(HERE, 'renders4', '_panels_raw.wav')", "RAW_PANELS = os.path.join(HERE, 'out', '_panels_raw.wav')"),
]


def main():
    os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
    jobs = []
    for mod, patches in PATCHES.items():
        src = open(os.path.join(SOUND, mod, 'mix.py'), encoding='utf-8').read()
        src = redirect(src, mod)
        src = add_import(src, mod)
        for old, new in patches:
            src = rep(src, old, new, mod)
        dst = os.path.join(HERE, f'{mod}_full.py')
        open(dst, 'w', encoding='utf-8').write(f'# 由 make_full.py 从 {mod}/mix.py 生成，勿手改\n' + src)
        jobs.append(dst)
    src = open(os.path.join(SOUND, 'panel', 'mix_film.py'), encoding='utf-8').read()
    for old, new in FILM_PATCHES:
        src = rep(src, old, new, 'film')
    dst = os.path.join(HERE, 'film_full.py')
    open(dst, 'w', encoding='utf-8').write('# 由 make_full.py 从 panel/mix_film.py 生成，勿手改\n' + src)
    jobs.append(dst)

    for j in jobs:
        print(f'\n##### {os.path.basename(j)}')
        sys.stdout.flush()
        r = subprocess.run([PY, j], cwd=HERE)
        if r.returncode:
            raise SystemExit(f'{j} 失败')


if __name__ == '__main__':
    main()

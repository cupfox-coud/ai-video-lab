"""Gemini 开场铺底：接在 GPT 段（开场 19.09 s + R03 三个型号 3×8 s）之后，从原曲 43.09 s 起截 23.14 s
（Gemini 开场 19.14 s + 接 R02 四秒）。高潮 = 原曲 61.28 s（第 32 小节强拍，低频全部砸回）= Gemini 时间 18.19 s。
响度处理与 GPT 段一致（-9 dB 预衰减 → 两遍 loudnorm 到约 -15 LUFS / TP -1.5），开头 0.03 s 防爆音淡入、结尾 0.25 s 淡出。
  D:\\App\\Conda\\python.exe 07_视频工程/sound/gemini/build_music.py"""
import json, os, re, subprocess
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
MUS = os.path.join(ROOT, '06_美术资产', '08_音乐')
SRC = os.path.join(MUS, 'GPT BGM_SIN RETROCEDER.mp3')
DST = os.path.join(MUS, 'Gemini_开场铺底.wav')
GPT_INTRO, PANEL = 19.09, 3 * 8.0
START = GPT_INTRO + PANEL  # 43.09
DUR = 19.14 + 4.0
pre = f'atrim={START}:{START + DUR},asetpts=N/SR/TB,volume=-9dB'
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', SRC, '-af', f'{pre},loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore')
m = json.loads(re.findall(r'\{[^{}]+\}', r.stderr)[-1])
ln = (f"loudnorm=I=-15:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
      f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-hide_banner', '-y', '-i', SRC, '-af', f'{pre},{ln},afade=t=in:d=0.03,afade=t=out:st={DUR - 0.25}:d=0.25', '-ar', '48000', '-c:a', 'pcm_s16le', DST], check=True, capture_output=True)
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', DST, '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore')
v = json.loads(re.findall(r'\{[^{}]+\}', r.stderr)[-1])
print('start', START, 'dur', DUR, 'pass1', m['input_i'], m['input_tp'], '-> out', v['input_i'], 'LUFS', v['input_tp'], 'dBTP')

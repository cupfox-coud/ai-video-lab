"""MiniMax 开场铺底：截原曲 0–23.5 s（开场 15.57 s + 接 R05 7.9 s），两遍 loudnorm 到约 -15 LUFS / TP -1.5，结尾 0.25 s 淡出防爆音。
不学原曲的响度。
输出 06_美术资产/08_音乐/MiniMax_开场铺底.wav
  D:\\App\\Conda\\python.exe 07_视频工程/sound/minimax/build_music.py"""
import json, os, re, subprocess
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
MUS = os.path.join(ROOT, '06_美术资产', '08_音乐')
SRC = os.path.join(MUS, 'MiniMax BGM_LUZ ROJA.mp3')
DST = os.path.join(MUS, 'MiniMax_开场铺底.wav')
DUR = 23.5
pre = f'atrim=0:{DUR},asetpts=N/SR/TB,volume=-9dB'
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', SRC, '-af', f'{pre},loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore')
m = json.loads(re.findall(r'\{[^{}]+\}', r.stderr)[-1])
ln = (f"loudnorm=I=-15:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
      f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-hide_banner', '-y', '-i', SRC, '-af', f'{pre},{ln},afade=t=out:st={DUR - 0.25}:d=0.25', '-ar', '48000', '-c:a', 'pcm_s16le', DST], check=True, capture_output=True)
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', DST, '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='ignore')
v = json.loads(re.findall(r'\{[^{}]+\}', r.stderr)[-1])
print('pass1', m['input_i'], m['input_tp'], '-> out', v['input_i'], 'LUFS', v['input_tp'], 'dBTP')

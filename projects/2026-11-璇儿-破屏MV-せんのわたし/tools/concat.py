"""把几段 *_single.mp4 首尾相接，混入一条完整音轨，出一个分享版（显卡编码，失败自动重试并做完整解码校验）
用法：python tools/concat.py 输出名 音频.wav 时长 段1.mp4 段2.mp4 ...
例：python tools/concat.py 连播_0000-0042 audio/连播_mix.wav 42.5 out/开头v4_single.mp4 out/S3v1_single.mp4 out/v11_single.mp4
"""
import subprocess, sys, os
name, wav, dur, parts = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
lst = 'out/_concat.txt'
open(lst, 'w', encoding='utf-8').write('\n'.join(f"file '{os.path.abspath(p).replace(chr(92), '/')}'" for p in parts))

def clean(f):
    e = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'null', '-'], capture_output=True, text=True)
    return e.returncode == 0 and not e.stderr.strip()

for p in parts:
    if not clean(p): sys.exit(f'{p} 本身有解码错误')
out = f'out/{name}_分享版.mp4'
for k in range(1, 7):
    r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-i', wav, '-map', '0:v', '-map', '1:a',
                        '-c:v', 'h264_nvenc', '-preset', 'p7', '-tune', 'hq', '-rc', 'vbr', '-cq', '24', '-b:v', '0', '-pix_fmt', 'yuv420p', '-r', '30',
                        '-c:a', 'aac', '-b:a', '256k', '-t', dur, '-movflags', '+faststart', out])
    if r.returncode == 0 and clean(out): break
    print(f'第 {k} 次失败，重试', flush=True)
else:
    sys.exit('连续失败')
n = subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', out], capture_output=True, text=True).stdout.strip()
print('frames', n, 'decode errors 0', out)

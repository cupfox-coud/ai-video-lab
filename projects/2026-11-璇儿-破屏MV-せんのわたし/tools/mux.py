"""混入音效并出分享版（每一步 ffmpeg 崩溃都自动重试，最多 4 次）
用法：python tools/mux.py 名称 时长 音频.wav     例：python tools/mux.py 开头v3 20.9 audio/开头_mix.wav
读取 out/<名称>_single.mp4，输出 out/<名称>_带音效.mp4 与 out/<名称>_分享版.mp4，最后核对帧数与解码错误
"""
import subprocess, sys
name, dur, wav = sys.argv[1], sys.argv[2], sys.argv[3]

def clean(f):
    e = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'null', '-'], capture_output=True, text=True)
    return e.returncode == 0 and not e.stderr.strip()

def run(args):
    for k in range(1, 7):
        r = subprocess.run(['ffmpeg', '-y', '-v', 'error', *args])
        if r.returncode == 0 and clean(args[-1]): return
        print(f'ffmpeg 第 {k} 次失败（退出码 {r.returncode} 或输出有解码错误），重试', flush=True)
    sys.exit('ffmpeg 连续失败')

if not clean(f'out/{name}_single.mp4'): sys.exit(f'out/{name}_single.mp4 本身有解码错误，请重新导出')

run(['-i', f'out/{name}_single.mp4', '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', dur, f'out/{name}_带音效.mp4'])
run(['-i', f'out/{name}_带音效.mp4', '-c:v', 'h264_nvenc', '-preset', 'p7', '-tune', 'hq', '-rc', 'vbr', '-cq', '27', '-b:v', '0', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', f'out/{name}_分享版.mp4'])
n = subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', f'out/{name}_分享版.mp4'], capture_output=True, text=True).stdout.strip()
e = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'out/{name}_分享版.mp4', '-f', 'null', '-'], capture_output=True, text=True).stderr.strip()
print('frames', n, 'decode errors', len(e.splitlines()) if e else 0)

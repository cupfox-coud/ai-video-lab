"""按指定秒数抽帧拼图：frames.py 视频 输出.jpg 秒1,秒2,...  [宽]"""
import sys, subprocess, os, tempfile
src, dst, ts = sys.argv[1], sys.argv[2], [float(x) for x in sys.argv[3].split(',')]
w = int(sys.argv[4]) if len(sys.argv) > 4 else 640
d = tempfile.mkdtemp(); fs = []
for i, t in enumerate(ts):
    f = os.path.join(d, f'{i:02d}.png'); fs.append(f)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', src, '-frames:v', '1', '-vf', f'scale={w}:-1', f], check=True)
cols = 3
args = sum([['-i', f] for f in fs], [])
n = len(fs); rows = (n + cols - 1) // cols
lay = '|'.join(f'{(i % cols)}*{w}_{(i // cols)}*h0' .replace('*h0', '*' + 'h0') for i in range(n))
lay = '|'.join(f'{(i % cols) * w}_{(i // cols) * int(w * 1088 / 1920)}' for i in range(n))
subprocess.run(['ffmpeg', '-v', 'error', '-y', *args, '-filter_complex', f'xstack=inputs={n}:layout={lay}:fill=black', dst], check=True)

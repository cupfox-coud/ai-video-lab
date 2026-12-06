"""抽帧拼一张联系表：peek.py 视频 输出.jpg [列数] [张数]"""
import sys, subprocess, json
src, dst = sys.argv[1], sys.argv[2]
cols, n = int(sys.argv[3]) if len(sys.argv) > 3 else 4, int(sys.argv[4]) if len(sys.argv) > 4 else 12
p = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=width,height,r_frame_rate,nb_frames', '-of', 'json', src], capture_output=True, text=True).stdout)
print(json.dumps(p))
d = float(p['format']['duration'])
fps = n / d
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-vf', f'fps={fps:.4f},scale=480:-1,tile={cols}x{(n + cols - 1) // cols}', '-frames:v', '1', dst], check=True)

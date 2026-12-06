# 帧差测平滑度：python motion_diff.py 视频 起帧 止帧 → 每帧与上一帧的平均差（192×108 灰度）和亮度。
# 运镜段应是平稳的带子；骤降 = 镜头停顿，骤升 = 跳切 / 闪白。见 04_项目企划/09_开场Intro_制作知识库.md
import subprocess,sys,numpy as np
src,a,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
W,H=192,108
raw=subprocess.run(['ffmpeg','-v','error','-i',src,'-vf',f'select=between(n\\,{a}\\,{b}),scale={W}:{H},format=gray','-vsync','0','-f','rawvideo','-'],capture_output=True).stdout
fr=np.frombuffer(raw,np.uint8).reshape(-1,H,W).astype(float)
for i in range(1,len(fr)):
    d=np.abs(fr[i]-fr[i-1]).mean(); m=fr[i].mean()
    print(f"{a+i:4d} {(a+i)/30:5.2f}s diff {d:5.1f} luma {m:5.1f} "+'#'*int(d))

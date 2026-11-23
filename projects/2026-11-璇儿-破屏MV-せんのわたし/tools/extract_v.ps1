param([string]$k)
Set-Location "D:\AIGC\Claude HC\璇儿\08_破屏MV"
$src = (Get-ChildItem "h3\$k\out\*.mp4" | Select -First 1).FullName
if (-not $src) { "no mp4 $k"; exit }
$d = "assets\clips\$k"; New-Item -ItemType Directory -Force $d | Out-Null; Remove-Item "$d\*.jpg" -ErrorAction SilentlyContinue
ffmpeg -v error -y -i $src -vf "fps=24,crop=1920:1080:0:(ih-1080)/2" -q:v 3 "$d\%04d.jpg"
"$k " + (Get-ChildItem $d).Count + " " + (ffprobe -v error -show_entries stream=width,height,duration -of csv=p=0 $src | Select -First 1)

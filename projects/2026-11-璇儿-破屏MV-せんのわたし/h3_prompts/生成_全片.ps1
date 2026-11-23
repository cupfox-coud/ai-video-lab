# 璇儿 · 破屏 MV —— 全片其余 H3 镜头（C E F G H I），经 ClaudeBridge 在桌面会话执行
# 本次使用：云端（RH）；每段参考素材：图 7 张、视频 1 个、音频 3 个；默认 1.5 MP / 16:9（1664x928）
$ErrorActionPreference = "Continue"
$py = "D:\App\Conda\python.exe"
$run = "C:\Users\Administrator\.codex\skills\minimax-h3-unified\run.py"
$h3 = $PSScriptRoot
$ref = Join-Path $h3 "ref"
$imgs = @("01_sheet.png", "02_furry_ears.png", "03_reach_blue.png", "04_lookup_blue.png", "08_A_gaze.png", "09_B_press.png", "10_A_lowered.png")
$plan = @(@("C", 5, "video_A.mp4"), @("E", 5, "video_B.mp4"), @("F", 6, "video_A.mp4"), @("G", 6, "video_A.mp4"), @("H", 6, "video_A.mp4"), @("I", 5, "video_A.mp4"))
foreach ($p in $plan) {
  $name = $p[0]; $dir = Join-Path $h3 $name; $out = Join-Path $dir "out"
  if (Get-ChildItem "$out\*.mp4" -ErrorAction SilentlyContinue) { Write-Output "镜头 $name 已有成片，跳过"; continue }
  New-Item -ItemType Directory -Force $out | Out-Null
  $prompt = Get-Content -Raw -Encoding UTF8 (Join-Path $dir "prompt.txt")
  $audios = Get-ChildItem "$dir\audio_*.wav" | Sort-Object Name | Select -First 3
  Write-Output "===== 镜头 $name：本次使用 云端（RH），参考素材 图 7 张、视频 1 个、音频 3 个，时长 $($p[1]) 秒 ====="
  $cmd = @("-X", "utf8", "-B", $run, "--mode", "cloud", "--provider", "rh", "--prompt", $prompt, "--duration", "$($p[1])")
  foreach ($i in $imgs) { $cmd += @("--image", (Join-Path $ref $i)) }
  foreach ($a in $audios) { $cmd += @("--audio", $a.FullName) }
  $cmd += @("--video", (Join-Path $ref $p[2]), "--output-dir", $out, "--confirm-run", "--confirm-upload")
  & $py @cmd 2>&1 | Select-String -Pattern "本次|任务|状态|chargedPoint|video_path|合格|错误|失败" | ForEach-Object { $_.Line }
  Write-Output "镜头 $name 结束，退出码 $LASTEXITCODE"
}
Write-Output "全部完成"

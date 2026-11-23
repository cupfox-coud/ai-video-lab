param([string]$k)
# 二春单段生成：先实时核价，只有等于用户已确认的 0.2520 才提交
$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = [Text.Encoding]::UTF8; $OutputEncoding = [Text.Encoding]::UTF8; $env:PYTHONIOENCODING = "utf-8"
$h3 = "D:\AIGC\Claude HC\璇儿\08_破屏MV\h3"
$py = "D:\App\Conda\python.exe"; $run = "C:\Users\Administrator\.codex\skills\minimax-h3-unified\cloud\run_cloud.py"
$ref = Join-Path $h3 "ref"; $dir = Join-Path $h3 $k; $out = Join-Path $dir "out"; $log = Join-Path $dir "run.log"
if (Get-ChildItem "$out\*.mp4" -ErrorAction SilentlyContinue) { "已有成片" | Out-File $log -Append -Encoding utf8; exit }
if (Get-ChildItem "$out\*_accepted.json" -ErrorAction SilentlyContinue) { & $py -X utf8 -B $run --resume-receipt (Get-ChildItem "$out\*_accepted.json" | Select -First 1).FullName --execution-timeout 5400 *>> $log; exit }
New-Item -ItemType Directory -Force $out | Out-Null
$plan = Get-Content -Raw (Join-Path $dir "plan.json") | ConvertFrom-Json
$prompt = Get-Content -Raw -Encoding UTF8 (Join-Path $dir "prompt.txt")
$base = @("-X", "utf8", "-B", $run, "--prompt", $prompt, "--duration", "5", "--aspect-ratio", "16:9", "--resolution", "1080p")
foreach ($i in "01_sheet.png","02_furry_ears.png","03_reach_blue.png","04_lookup_blue.png","08_A_gaze.png","09_B_press.png","10_A_lowered.png") { $base += @("--image", (Join-Path $ref $i)) }
if ($plan.world) { $base += @("--image", "D:\AIGC\Claude HC\璇儿\08_破屏MV\assets\worlds\$($plan.world)") }
Get-ChildItem (Join-Path $dir "audio_*.wav") | Sort-Object Name | ForEach-Object { $base += @("--audio", $_.FullName) }
$chk = (& $py @($base + @("--check")) 2>&1 | Out-String)
$m = [regex]::Match($chk, '"预计额度":\s*"([0-9.]+)"')
if (-not $m.Success -or [double]$m.Groups[1].Value -ne 0.252) { "价格核对未通过，停止：$chk" | Out-File $log -Append -Encoding utf8; exit }
"本次使用：云端（二春）；本次参考素材：图 $(if ($plan.world) {8} else {7}) 张、视频 0 个、音频 3 个；预计 $($m.Groups[1].Value) credits" | Out-File $log -Append -Encoding utf8
& $py @($base + @("--output-dir", $out, "--confirm-credits", $m.Groups[1].Value, "--confirm-upload", "--execution-timeout", "5400")) *>> $log
"结束，退出码 $LASTEXITCODE" | Out-File $log -Append -Encoding utf8

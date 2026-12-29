@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node.exe >nul 2>&1 || (echo 请先安装 Node.js 20 或更高版本。 & pause & exit /b 1)
node -e "if(!require('node:fs').existsSync(require('./tools/preview-paths.cjs').desktop))process.exit(1)"
if errorlevel 1 (
  echo 正在生成电脑版试玩页面，请稍候…
  node tools\build.cjs
  if errorlevel 1 (echo 生成试玩页面失败。 & pause & exit /b 1)
)
set "previewUrl=http://127.0.0.1:8766/"
powershell.exe -NoProfile -Command "function Test-SeaDesktop { try { $r=Invoke-WebRequest -UseBasicParsing -Method Head -Uri $env:previewUrl -TimeoutSec 1; return $r.Headers['X-Seacargo-Preview'] -eq 'desktop' } catch { return $false } }; if (Test-SeaDesktop) { exit 0 }; $p=Start-Process -WindowStyle Hidden -FilePath (Get-Command node.exe).Source -ArgumentList 'tools/desktop-local.cjs' -WorkingDirectory (Get-Location).Path -PassThru; for ($i=0; $i -lt 10; $i++) { Start-Sleep -Milliseconds 250; if (Test-SeaDesktop) { exit 0 }; if ($p.HasExited) { break } }; exit 1"
if errorlevel 1 (
  echo 电脑版试玩启动失败，请检查本机 8766 端口，或运行 node tools/desktop-local.cjs 查看提示。
  pause
  exit /b 1
)
if /i not "%~1"=="--no-open" start "" "%previewUrl%"
exit /b 0

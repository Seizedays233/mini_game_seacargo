@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>&1 || (echo 请先安装 Node.js 20 以上版本。 & pause & exit /b 1)
powershell.exe -NoProfile -Command "$url='http://127.0.0.1:8787/'; function Test-SeaStudio { try { $reply=Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 2; return $reply.Content.Contains('/app.js') } catch { return $false } }; if (-not (Test-SeaStudio)) { Start-Process -WindowStyle Hidden -FilePath (Get-Command node.exe).Source -ArgumentList 'tools/studio/server.cjs' -WorkingDirectory (Get-Location).Path; Start-Sleep -Milliseconds 900 }; if (-not (Test-SeaStudio)) { exit 1 }"
if errorlevel 1 (
  echo 启动失败，请检查 8787 端口，或在本目录运行 node tools/studio/server.cjs 查看提示。
  pause
  exit /b 1
)
start "" "http://127.0.0.1:8787/"

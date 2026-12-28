@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>&1 || (echo 请先安装 Node.js 20 或更高版本。 & pause & exit /b 1)
powershell.exe -NoProfile -Command "$url='http://127.0.0.1:8788/'; function Test-WeaponRange { try { $r=Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 2; return $r.Content.Contains('seacargo.range.v1') } catch { return $false } }; if (-not (Test-WeaponRange)) { Start-Process -WindowStyle Hidden -FilePath (Get-Command node.exe).Source -ArgumentList 'tools/range.cjs' -WorkingDirectory (Get-Location).Path; Start-Sleep -Milliseconds 900 }; if (-not (Test-WeaponRange)) {exit 1}"
if errorlevel 1 (
  echo 启动失败，请检查本机 8788 端口，或运行 node tools/range.cjs 查看提示。
  pause
  exit /b 1
)
start "" "http://127.0.0.1:8788/"

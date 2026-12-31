@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
  echo 请先安装 Node.js 20 或更高版本。
  if /i not "%~1"=="--no-open" pause
  exit /b 1
)
set "rangeUrl=http://127.0.0.1:8788/"
powershell.exe -NoProfile -Command "function Test-WeaponRange { try { $r=Invoke-WebRequest -UseBasicParsing -Uri $env:rangeUrl -TimeoutSec 3; return $r.Content.Contains('seacargo.range.') -and $r.Content.Contains('/api/range') } catch { return $false } }; if (Test-WeaponRange) { exit 0 }; $p=Start-Process -WindowStyle Hidden -FilePath (Get-Command node.exe).Source -ArgumentList 'tools/range.cjs' -WorkingDirectory (Get-Location).Path -PassThru; for ($i=0; $i -lt 12; $i++) { Start-Sleep -Milliseconds 250; if (Test-WeaponRange) { exit 0 }; if ($p.HasExited) { break } }; exit 1"
if errorlevel 1 (
  echo 启动失败，请检查本机 8788 端口，或运行 node tools/range.cjs 查看提示。
  if /i not "%~1"=="--no-open" pause
  exit /b 1
)
if /i not "%~1"=="--no-open" start "" "%rangeUrl%"
exit /b 0

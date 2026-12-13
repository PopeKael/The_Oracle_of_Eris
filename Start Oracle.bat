@echo off
setlocal
cd /d "%~dp0"
if not exist "%~dp0Oracle of Eris Launcher.exe" (
  echo The standalone launcher is missing. Run Build Oracle Launcher.bat first.
  pause
  exit /b 1
)
start "" "%~dp0Oracle of Eris Launcher.exe"

@echo off
setlocal
cd /d "%~dp0"

rem Reuse only this project's already-ready server.
python "%~dp0wait_for_server.py" --timeout 1 >nul 2>&1
if not errorlevel 1 goto ready

rem Start the project server; if the port is occupied, leave that process alone.
start "Oracle of Eris server" /min python "%~dp0server.py"
python "%~dp0wait_for_server.py" --timeout 10
if errorlevel 1 exit /b 1

:ready
start "" "http://127.0.0.1:8755/"

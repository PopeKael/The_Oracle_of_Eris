@echo off
setlocal
cd /d "%~dp0"
python.exe "%~dp0stop_server.py" --standalone-only

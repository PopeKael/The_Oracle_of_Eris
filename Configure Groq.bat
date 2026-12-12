@echo off
setlocal
cd /d "%~dp0"
python "%~dp0configure_groq_key.py"
if errorlevel 1 pause

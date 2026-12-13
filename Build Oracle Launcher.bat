@echo off
setlocal
cd /d "%~dp0"
set "CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" (
  echo .NET Framework 4.x C# compiler was not found.
  exit /b 1
)
"%CSC%" /nologo /target:winexe /platform:anycpu /optimize+ /win32icon:"%~dp0assets\oracle-of-eris.ico" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /out:"%~dp0Oracle of Eris Launcher.exe" "%~dp0OracleTray.cs"
if errorlevel 1 exit /b 1
echo Built Oracle of Eris Launcher.exe

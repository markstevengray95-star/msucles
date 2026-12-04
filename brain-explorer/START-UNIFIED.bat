@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Unified Brain Explorer V2
set "BPY="
for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender *") do (
  for /d %%V in ("%%~fD\*") do (
    if exist "%%~fV\python\bin\python.exe" set "BPY=%%~fV\python\bin\python.exe"
  )
)
if defined BPY (
  "%BPY%" "%~dp0serve_brain.py" --unified
  goto finish
)
where py >nul 2>nul
if not errorlevel 1 (
  py -3 "%~dp0serve_brain.py" --unified
  goto finish
)
where python >nul 2>nul
if not errorlevel 1 (
  python "%~dp0serve_brain.py" --unified
  goto finish
)
echo No Python interpreter found. Install Python or Blender, then try again.
:finish
echo Local viewer stopped. If an error appeared, copy it for troubleshooting.
pause

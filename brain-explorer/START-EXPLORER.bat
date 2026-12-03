@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Interactive Brain Explorer V6.1
set "BPY="
for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender *") do (
  for /d %%V in ("%%~fD\*") do (
    if exist "%%~fV\python\bin\python.exe" set "BPY=%%~fV\python\bin\python.exe"
  )
)
if not defined BPY (
  echo Blender bundled Python not found in the standard location.
  echo Opening the explorer directly; select your exported brain GLB manually.
  start "" "%~dp0OPEN-BRAIN.html"
  pause
  exit /b 0
)
echo Starting the local viewer. The model will load automatically if present.
"%BPY%" "%~dp0serve_brain.py"
if errorlevel 1 (
  echo The local server failed. Opening manual file selection instead.
  start "" "%~dp0OPEN-BRAIN.html"
  pause
)

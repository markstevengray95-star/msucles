@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Anatomy Lab - Cortical atlas builder
set "BLENDER="
for /f "delims=" %%B in ('where blender.exe 2^>nul') do if not defined BLENDER set "BLENDER=%%B"
if not defined BLENDER (
  for /f "delims=" %%D in ('dir /b /ad /o-n "%ProgramFiles%\Blender Foundation\Blender *" 2^>nul') do (
    if not defined BLENDER if exist "%ProgramFiles%\Blender Foundation\%%D\blender.exe" set "BLENDER=%ProgramFiles%\Blender Foundation\%%D\blender.exe"
  )
)
if not defined BLENDER (
  echo Blender 4.2 or newer was not found in the standard installation locations.
  echo Install Blender from https://www.blender.org/download/ or enter the full path to blender.exe below.
  set /p "BLENDER=Blender executable path: "
)
set "BLENDER=%BLENDER:"=%"
if not exist "%BLENDER%" (
  echo Blender executable not found. Check the installation.
  pause
  exit /b 1
)
echo Using "%BLENDER%"
echo Atlas output: "%~dp0generated\atlas"
echo First run downloads the original MRI meshes. Internet is required.
echo Build output will be displayed here and saved in build-atlas.log.
set "BRAIN_ATLAS=1"
set "BRAIN_BLENDER=%BLENDER%"
set "BRAIN_SCRIPT=%~dp0build_atlas.py"
set "BRAIN_LOG=%~dp0build-atlas.log"
powershell -NoProfile -Command "& $env:BRAIN_BLENDER --background --factory-startup --python-exit-code 1 --python $env:BRAIN_SCRIPT 2>&1 | Tee-Object -FilePath $env:BRAIN_LOG; exit $LASTEXITCODE"
if errorlevel 1 (
  echo.
  echo Build failed. Opening the log for troubleshooting.
  if exist "%~dp0build-atlas.log" start "" notepad.exe "%~dp0build-atlas.log"
  pause
  exit /b 1
)
if not exist "%~dp0generated\atlas\brain.glb" (
  echo Brain model was not exported. Opening the log.
  if exist "%~dp0build-atlas.log" start "" notepad.exe "%~dp0build-atlas.log"
  pause
  exit /b 1
)
echo.
echo Build complete. Opening generated files folder.
start "" explorer.exe "%~dp0generated\atlas"
pause

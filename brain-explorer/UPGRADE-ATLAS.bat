@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Anatomy Lab - Realistic atlas materials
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
echo Upgrading existing brain.blend. No download needed.
echo Build output will be displayed here and saved in upgrade-atlas.log.
set "BRAIN_ATLAS=1"
set "BRAIN_BLENDER=%BLENDER%"
set "BRAIN_SCRIPT=%~dp0upgrade_brain_materials.py"
set "BRAIN_LOG=%~dp0upgrade-atlas.log"
powershell -NoProfile -Command "& $env:BRAIN_BLENDER --background --factory-startup --python-exit-code 1 --python $env:BRAIN_SCRIPT 2>&1 | Tee-Object -FilePath $env:BRAIN_LOG; exit $LASTEXITCODE"
if errorlevel 1 (
  echo.
  echo Build failed. Send upgrade-atlas.log to the developer.
  pause
  exit /b 1
)
if not exist "%~dp0generated\atlas\brain-realistic.glb" (
  echo Upgraded brain model was not exported. Inspect upgrade-atlas.log.
  pause
  exit /b 1
)
echo.
echo Build complete. Opening generated files folder.
start "" explorer.exe "%~dp0generated\atlas"
pause

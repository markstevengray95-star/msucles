@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Anatomy Lab - Cortical neurons builder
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
echo NEURON V1 - Direct Blender launcher
echo Using "%BLENDER%"
echo Output folder: "%~dp0generated\neurons"
set "BRAIN_LOG=%~dp0build-neurons.log"
if not exist "%~dp0build_neurons.py" (
  echo Missing build_neurons.py. Pull the latest GitHub updates.
  pause
  exit /b 1
)
if exist "%~dp0generated\neurons\BUILD-SUCCESS.txt" del "%~dp0generated\neurons\BUILD-SUCCESS.txt"
echo Blender is running. Full output is recorded in build-neurons.log.
"%BLENDER%" --background --factory-startup --python-exit-code 1 --python "%~dp0build_neurons.py" > "%BRAIN_LOG%" 2>&1
set "BUILD_RESULT=%ERRORLEVEL%"
echo Blender exit code: %BUILD_RESULT%
if not "%BUILD_RESULT%"=="0" goto fail
if not exist "%~dp0generated\neurons\BUILD-SUCCESS.txt" goto fail
if not exist "%~dp0generated\neurons\neurons.glb" goto fail
if not exist "%~dp0generated\neurons\neurons.blend" goto fail
if not exist "%~dp0generated\neurons\neurons-manifest.json" goto fail
echo SUCCESS - all neurons files are present.
type "%~dp0generated\neurons\BUILD-SUCCESS.txt"
dir "%~dp0generated\neurons"
start "" explorer.exe "%~dp0generated\neurons"
pause
exit /b 0
:fail
echo BUILD FAILED OR DID NOT PRODUCE ALL REQUIRED FILES.
echo Log: "%BRAIN_LOG%"
type "%BRAIN_LOG%"
start "" notepad.exe "%BRAIN_LOG%"
pause
exit /b 1

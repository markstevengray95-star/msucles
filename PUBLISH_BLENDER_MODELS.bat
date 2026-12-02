@echo off
setlocal
cd /d "%~dp0"
title Anatomy Studio - Publish Blender Models
if not exist "%~dp0stage_blender_models.py" goto missing
py -3 -c "import sys; assert sys.version_info >= (3, 9)" >nul 2>&1
if errorlevel 1 goto python
echo Using Python 3.
py -3 "%~dp0stage_blender_models.py"
goto finished
:python
python -c "import sys; assert sys.version_info >= (3, 9)" >nul 2>&1
if errorlevel 1 goto blender
echo Using Python 3.
python "%~dp0stage_blender_models.py"
goto finished
:blender
if defined ANATOMY_BLENDER_EXE if exist "%ANATOMY_BLENDER_EXE%" (
  set "BLENDER=%ANATOMY_BLENDER_EXE%"
  goto bundled
)
for /f "delims=" %%B in ('where blender.exe 2^>nul') do (
  set "BLENDER=%%B"
  goto bundled
)
for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*" "%ProgramFiles(x86)%\Blender Foundation\Blender*" "%LOCALAPPDATA%\Blender Foundation\Blender*") do if exist "%%~fD\blender.exe" (
  set "BLENDER=%%~fD\blender.exe"
  goto bundled
)
echo Python and Blender were not found in the usual locations.
set /p "BLENDER=Enter the full path to blender.exe (or press Enter to cancel): "
if not defined BLENDER goto done
set "BLENDER=%BLENDER:"=%"
if not exist "%BLENDER%" (
  echo Blender executable not found. Nothing changed.
  goto done
)
:bundled
echo Using Blender's built-in Python.
echo Only finished GLB models will be staged for public hosting.
set /p "APPROVE=Stage completed models for publishing? [y/N] "
if /i not "%APPROVE%"=="y" goto done
"%BLENDER%" --background --factory-startup --python-exit-code 1 --python "%~dp0stage_blender_models.py" -- --yes
goto finished
:missing
echo Publishing script missing. Pull the latest main branch in GitHub Desktop.
goto done
:finished
if errorlevel 1 echo Publishing preparation returned an error. Read the messages above.
:done
pause
endlocal

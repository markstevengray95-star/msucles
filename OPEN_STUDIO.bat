@echo off
setlocal
title Avian Anatomy Studio
cd /d "%~dp0"
echo Starting Anatomy Studio V37...
if /i "%~1"=="lungs" set "ANATOMY_START_VIEW=lungs"
if /i "%~1"=="digestive" set "ANATOMY_START_VIEW=digestive"
if /i "%~1"=="nervous" set "ANATOMY_START_VIEW=nervous"
if /i "%~1"=="kidneys" set "ANATOMY_START_VIEW=kidneys"
if /i "%~1"=="joints" set "ANATOMY_START_VIEW=joints"
if /i "%~1"=="blender" set "ANATOMY_START_VIEW=blender"
if /i "%~1"=="fish" set "ANATOMY_START_VIEW=fish"
if /i "%~1"=="snake" set "ANATOMY_START_VIEW=snake"
if /i "%~1"=="compare" set "ANATOMY_START_VIEW=compare"
if /i "%~1"=="dissection" set "ANATOMY_START_VIEW=dissection"
if /i "%~1"=="learning" set "ANATOMY_START_VIEW=learning"
echo.
if not exist "%~dp0index.html" goto missing
if not exist "%~dp0serve_studio.py" goto missing
where py.exe >nul 2>&1
if errorlevel 1 goto python
py -3 -c "import sys; assert sys.version_info.major == 3" >nul 2>&1
if errorlevel 1 goto python
py -3 "%~dp0serve_studio.py"
goto finished
:python
where python.exe >nul 2>&1
if errorlevel 1 goto blender
python -c "import sys; assert sys.version_info.major == 3" >nul 2>&1
if errorlevel 1 goto blender
python "%~dp0serve_studio.py"
goto finished
:blender
where blender.exe >nul 2>&1
if errorlevel 1 goto findblender
blender --background --factory-startup --python-exit-code 1 --python "%~dp0serve_studio.py"
goto finished
:findblender
for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*") do if exist "%%~fD\blender.exe" (
  "%%~fD\blender.exe" --background --factory-startup --python-exit-code 1 --python "%~dp0serve_studio.py"
  goto finished
)
echo Python and Blender were not found in the usual locations.
goto fallback
:missing
echo Some current studio files are missing. Pull the latest main branch in GitHub Desktop.
goto fallback
:finished
if not errorlevel 1 goto done
echo The local server stopped with an error.
:fallback
echo The latest studio could not start. The old standalone does not include V30.
echo Please check Python or Blender is installed and pull the latest repository files.

:done
echo.
echo If the browser did not open, read the messages above.
pause
endlocal

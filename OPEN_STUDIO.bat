@echo off
cd /d "%~dp0"
where py >nul 2>&1
if not errorlevel 1 (
  py -3 "%~dp0serve_studio.py"
  goto done
)
where python >nul 2>&1
if not errorlevel 1 (
  python "%~dp0serve_studio.py"
  goto done
)
where blender >nul 2>&1
if not errorlevel 1 (
  blender --background --factory-startup --python-exit-code 1 --python "%~dp0serve_studio.py"
  goto done
)
for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*") do (
  if exist "%%D\blender.exe" (
    "%%D\blender.exe" --background --factory-startup --python-exit-code 1 --python "%~dp0serve_studio.py"
    goto done
  )
)
echo Python or Blender was not found. Open a terminal with Python 3 and run serve_studio.py.
:done
pause

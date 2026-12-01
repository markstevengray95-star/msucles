@echo off
setlocal
cd /d "%~dp0"
where blender.exe >nul 2>&1
if not errorlevel 1 (
  blender.exe --background --factory-startup --python-exit-code 1 --python "%~dp0build_heart_in_blender.py"
  goto result
)
for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*") do if exist "%%~fD\blender.exe" (
  "%%~fD\blender.exe" --background --factory-startup --python-exit-code 1 --python "%~dp0build_heart_in_blender.py"
  goto result
)
echo Blender not found. Open the script in Blender Scripting and Run Script.
pause
exit /b 1
:result
if errorlevel 1 (
  echo Heart build failed. See error above.
  pause
  exit /b 1
)
echo Heart assets built. Reopen OPEN_STUDIO.bat.
pause

@echo off
cd /d "%~dp0"
where blender >nul 2>&1
if not errorlevel 1 (
  blender --background --factory-startup --python-exit-code 1 --python "%~dp0build_human_in_blender.py"
  goto done
)
for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*") do (
  if exist "%%D\blender.exe" (
    "%%D\blender.exe" --background --factory-startup --python-exit-code 1 --python "%~dp0build_human_in_blender.py"
    goto done
  )
)
echo Blender not found. Open Blender, select Scripting, open build_human_in_blender.py and Run Script.
pause
exit /b 1
:done
if errorlevel 1 (
  echo Human anatomy build failed. See errors above.
  pause
  exit /b 1
)
echo Human anatomy assets exported. Run OPEN_STUDIO.bat to use them.
pause

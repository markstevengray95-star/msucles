@echo off
cd /d "%~dp0"
where blender >nul 2>&1
if not errorlevel 1 (
  blender --background --factory-startup --python-exit-code 1 --python "%~dp0build_in_blender.py"
  goto done
)
for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*") do (
  if exist "%%D\blender.exe" (
    "%%D\blender.exe" --background --factory-startup --python-exit-code 1 --python "%~dp0build_in_blender.py"
    goto done
  )
)
echo Blender was not found. Open Blender, save any active project, select Scripting, open build_in_blender.py and press Run Script.
pause
exit /b 1
:done
if errorlevel 1 (
  echo Blender build failed. Check the errors above.
  pause
  exit /b 1
)
echo Build completed. Open avian_anatomy_assets.blend or avian_anatomy_studio.html.
pause

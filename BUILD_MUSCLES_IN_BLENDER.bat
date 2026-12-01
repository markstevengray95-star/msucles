@echo off
setlocal
cd /d "%~dp0"
if not exist human_muscle_atlas.json (
 echo Export muscle meshes from Human anatomy first, then copy human_muscle_atlas.json into this folder.
 pause
 exit /b 1
)
where blender.exe >nul 2>&1
if not errorlevel 1 (
 blender.exe --background --factory-startup --python-exit-code 1 --python "%~dp0build_muscles_in_blender.py"
 goto result
)
for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*") do if exist "%%~fD\blender.exe" (
 "%%~fD\blender.exe" --background --factory-startup --python-exit-code 1 --python "%~dp0build_muscles_in_blender.py"
 goto result
)
echo Blender not found. Run the Python script from Blender Scripting.
pause
exit /b 1
:result
if errorlevel 1 (
 echo Muscle build failed. See errors above.
 pause
 exit /b 1
)
echo Muscle atlas exported to BLEND and GLB.
pause

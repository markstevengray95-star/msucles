@echo off
setlocal
cd /d "%~dp0"
title Anatomy - Build all four joints
echo Building elbow, knee, shoulder and hip. No manual export required.
if defined ANATOMY_BLENDER_EXE if exist "%ANATOMY_BLENDER_EXE%" (
 set "BLENDER=%ANATOMY_BLENDER_EXE%"
 goto run
)
for /f "delims=" %%B in ('where blender.exe 2^>nul') do (
 set "BLENDER=%%B"
 goto run
)
for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*" "%ProgramFiles(x86)%\Blender Foundation\Blender*" "%LOCALAPPDATA%\Blender Foundation\Blender*") do if exist "%%~fD\blender.exe" (
 set "BLENDER=%%~fD\blender.exe"
 goto run
)
echo Blender was not found. Install Blender or set ANATOMY_BLENDER_EXE.
goto done
:run
echo Using "%BLENDER%"
"%BLENDER%" --background --factory-startup --python-exit-code 1 --python "%~dp0build_all_joints.py"
if errorlevel 1 (
 echo BUILD FAILED. See the error above.
) else (
 echo Finished. Open GitHub Desktop and commit and push the four models.
)
:done
pause
endlocal

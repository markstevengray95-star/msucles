@echo off
cd /d "%~dp0"
where py.exe >nul 2>&1
if errorlevel 1 goto python
py -3 "%~dp0stage_blender_models.py"
goto done
:python
python "%~dp0stage_blender_models.py"
:done
pause

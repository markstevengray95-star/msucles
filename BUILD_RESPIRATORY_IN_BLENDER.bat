@echo off
setlocal
cd /d "%~dp0"
echo Looking for the latest exported respiratory atlas...
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $dest=Join-Path (Get-Location) 'human_respiratory_atlas.json'; $dirs=@((Join-Path $env:USERPROFILE 'Downloads')); try { $d=(Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders').'{374DE290-123F-4565-9164-39C4925E467B}'; if($d){$dirs+=[Environment]::ExpandEnvironmentVariables($d)} } catch {}; $files=@(foreach($dir in ($dirs | Select-Object -Unique)){if(Test-Path -LiteralPath $dir){Get-ChildItem -LiteralPath $dir -File -Filter 'human_respiratory_atlas*.json' | Where-Object {$_.Name -match '^human_respiratory_atlas( \(\d+\))?\.json$'}}}); if(Test-Path -LiteralPath $dest){$files+=Get-Item -LiteralPath $dest}; $latest=$files | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1; if(!$latest){Write-Host 'No atlas found. Export muscle meshes in the studio first.';exit 2}; if($latest.FullName -ne $dest){Copy-Item -LiteralPath $latest.FullName -Destination $dest -Force}; Write-Host ('Using: '+$latest.FullName)"
if errorlevel 1 (
 echo Export respiratory model for Blender in Human anatomy, then run this launcher again.
 echo If your browser saves to a different folder, save the JSON in Downloads or this repository.
 pause
 exit /b 1
)
where blender.exe >nul 2>&1
if not errorlevel 1 (
 blender.exe --background --factory-startup --python-exit-code 1 --python "%~dp0build_respiratory_in_blender.py"
 goto result
)
for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*") do if exist "%%~fD\blender.exe" (
 "%%~fD\blender.exe" --background --factory-startup --python-exit-code 1 --python "%~dp0build_respiratory_in_blender.py"
 goto result
)
echo Blender not found. Run the Python script from Blender Scripting.
pause
exit /b 1
:result
if errorlevel 1 (
 echo Respiratory build failed. See errors above.
 pause
 exit /b 1
)
echo Respiratory atlas exported to BLEND and GLB.
pause

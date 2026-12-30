@echo off
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $desk = [Environment]::GetFolderPath('Desktop'); $s = $ws.CreateShortcut((Join-Path $desk 'WhereWasI.lnk')); $s.TargetPath = '%~dp0WhereWasI.exe'; $s.WorkingDirectory = '%~dp0'; $s.IconLocation = '%~dp0WhereWasI.exe,0'; $s.Description = 'WhereWasI? - Lightweight Rust PDF Book Reader'; $s.Save()"
echo.
echo Done! WhereWasI shortcut has been added to your Desktop.
timeout /t 3 >nul

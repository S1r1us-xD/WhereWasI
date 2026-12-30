@echo off
call "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat"
npx tauri build --no-bundle
if %errorlevel% neq 0 exit /b %errorlevel%
echo.
echo Built standalone Windows app at:
echo   %~dp0src-tauri\target\release\WhereWasI.exe

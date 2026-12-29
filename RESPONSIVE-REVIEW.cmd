@echo off
setlocal
cd /d "%~dp0" || exit /b 1
node scripts/check-local-launch.mjs || exit /b 1
node scripts/responsive-review.mjs
exit /b %ERRORLEVEL%

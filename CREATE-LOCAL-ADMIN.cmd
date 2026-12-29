@echo off
setlocal
cd /d "%~dp0" || exit /b 1
node scripts/check-local-launch.mjs || (pause & exit /b 1)
if not exist .env.local (echo Run START-LOCAL.cmd first. & pause & exit /b 1)
call npm run admin:create
pause

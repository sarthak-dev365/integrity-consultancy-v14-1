@echo off
setlocal
cd /d "%~dp0" || exit /b 1
echo STAGING ONLY: existing Neon staging branch and private B2 staging bucket.
echo Use synthetic records only. Close any localhost:3000 app first.
set "confirm="
set /p "confirm=Type STAGING-ONLY to start: "
if not "%confirm%"=="STAGING-ONLY" (echo Stopped. & exit /b 1)
if not exist node_modules\next\package.json (echo Run START-LOCAL.cmd to install dependencies first. & exit /b 1)
node --env-file="E:\Project\Integrity-Consultancy-V13\.env.neon.local" --env-file="E:\Project\Integrity-Consultancy-V13\.env.b2.local" scripts/start-staging-queue.mjs
exit /b %ERRORLEVEL%

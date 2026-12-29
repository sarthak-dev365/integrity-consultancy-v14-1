@echo off
setlocal
cd /d "%~dp0" || exit /b 1
echo Commercial client deployment requires an eligible Vercel plan.
echo Confirm the original Netlify site remains online and the database backup is verified.
echo Rotate exposed production credentials locally before exporting.
echo These files contain secrets. They must NOT be committed, shared or used for Preview.
set "confirm="
set /p "confirm=Type COMMERCIAL-PLAN-APPROVED to create private local import files: "
if not "%confirm%"=="COMMERCIAL-PLAN-APPROVED" (echo Stopped. Nothing created. & exit /b 1)
node scripts/prepare-vercel-env.mjs --commercial-plan-confirmed
exit /b %ERRORLEVEL%

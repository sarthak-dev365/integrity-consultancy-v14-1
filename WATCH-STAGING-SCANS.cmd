@echo off
setlocal
cd /d "%~dp0" || exit /b 1
echo Start your existing ClamAV and authenticated HTTPS scanner gateway first.
echo STAGING ONLY. No production database or bucket writes.
set "confirm="
set /p "confirm=Type STAGING-ONLY to watch private uploads: "
if not "%confirm%"=="STAGING-ONLY" (echo Stopped. & exit /b 1)
set "NODE_EXTRA_CA_CERTS=E:\Tools\Integrity-V13-Scanner-Local\local-secrets\ca.pem"
if not exist "%NODE_EXTRA_CA_CERTS%" (echo Local scanner certificate missing. & exit /b 1)
node --env-file="E:\Project\Integrity-Consultancy-V13\.env.neon.local" --env-file="E:\Project\Integrity-Consultancy-V13\.env.b2.local" --env-file="E:\Tools\Integrity-V13-Scanner-Local\local-secrets\.env.scanner.local" scripts/watch-scan-queue.mjs staging
exit /b %ERRORLEVEL%

@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where node >nul 2>&1 || (echo Node.js 24 is required. & pause & exit /b 1)
node -e "if(process.versions.node.split('.')[0]!=='24')process.exit(1)" || (echo Use Node.js 24. & pause & exit /b 1)
node scripts/check-local-launch.mjs || (pause & exit /b 1)
if not exist node_modules\next\package.json (
  call npm ci
  if errorlevel 1 (pause & exit /b 1)
)
call npm run setup || (pause & exit /b 1)
node scripts/check-local-launch.mjs || (pause & exit /b 1)
echo LOCAL DEMO: http://localhost:3000
echo No V13 production database or bucket is used.
call npm run dev
exit /b %ERRORLEVEL%

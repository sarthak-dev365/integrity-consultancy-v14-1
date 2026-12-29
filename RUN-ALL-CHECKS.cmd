@echo off
setlocal
cd /d "%~dp0" || exit /b 1
node scripts/check-local-launch.mjs || (pause & exit /b 1)
if not exist node_modules\next\package.json (echo Run START-LOCAL.cmd first. & pause & exit /b 1)
call npm run lint || goto fail
call npm run typecheck || goto fail
call npm test || goto fail
call npm run build || goto fail
echo V14 LOCAL CHECKS: PASSED
exit /b 0
:fail
echo CHECKS FAILED. Do not deploy.
exit /b 1

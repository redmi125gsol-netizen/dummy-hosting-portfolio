@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo To use the comment queue, install Node.js 18 or newer and run this file again.
  echo You can also open index.html without installing anything.
  pause
  exit /b 1
)
node portfolio-server.cjs review
pause

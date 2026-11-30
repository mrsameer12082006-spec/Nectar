@echo off
title Nectar Smart Finance - React Frontend (Port 3000)
color 0B
cls
echo ===================================================
echo   Nectar Smart Finance - React Vite Frontend
echo ===================================================
echo.
echo Starting frontend application on http://localhost:3000 ...
echo Press Ctrl + C to stop the frontend at any time.
echo.

cd /d "%~dp0frontend"

if not exist "node_modules" (
  if not exist "..\node_modules" (
    echo Installing frontend dependencies...
    call npm install
  )
)

call npm run dev

if errorlevel 1 (
  echo.
  echo [ERROR] Frontend encountered an error.
  pause
)

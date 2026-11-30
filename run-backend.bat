@echo off
title Nectar Smart Finance - Backend Server (Port 5000)
color 0A
cls
echo ===================================================
echo   Nectar Smart Finance - Node.js Express Backend
echo ===================================================
echo.
echo Starting backend server on http://localhost:5000 ...
echo Press Ctrl + C to stop the server at any time.
echo.

cd /d "%~dp0backend"

if not exist "node_modules" (
  if not exist "..\node_modules" (
    echo Installing backend dependencies...
    call npm install
  )
)

node server.js

if errorlevel 1 (
  echo.
  echo [ERROR] Backend server encountered an error.
  pause
)

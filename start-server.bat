@echo off
title LinkRMG Local Server
echo ==============================================
echo   Starting LinkRMG Local Development Server...
echo ==============================================
echo.
echo Opening website in your default browser: http://localhost:5173
timeout /t 2 /nobreak >nul
start http://localhost:5173
echo.
echo Press Ctrl+C in this window anytime to stop the server.
echo.
npm run dev
pause

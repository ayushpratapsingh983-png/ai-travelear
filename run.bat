@echo off
REM ------------------------------------------------------------
REM AI Travelear - Run both servers (Windows).
REM Usage:
REM   run.bat         start backend + frontend
REM   run.bat stop    kill both
REM ------------------------------------------------------------

setlocal

set ROOT=%~dp0
set BACKEND_PORT=8000
set FRONTEND_PORT=5173

if /I "%1"=="stop" goto :stop

echo [Backend] Starting on port %BACKEND_PORT% ...
cd /d "%ROOT%backend"

if not exist "venv\" (
  echo Creating Python venv ...
  python -m venv venv
)

call venv\Scripts\activate.bat
pip install -q -r requirements.txt

if not exist ".env" (
  echo WARNING: No .env found - copying from .env.example
  copy .env.example .env >nul
  echo Please edit backend\.env and add your OPENROUTER_API_KEY
)

start "AI Travelear Backend" cmd /k "python main.py"

echo [Frontend] Starting on port %FRONTEND_PORT% ...
cd /d "%ROOT%frontend"

if not exist "node_modules\" (
  echo Installing npm packages ...
  call npm install
)

start "AI Travelear Frontend" cmd /k "npm run dev"

echo.
echo Both servers running in new windows.
echo Backend:  http://localhost:%BACKEND_PORT%
echo Frontend: http://localhost:%FRONTEND_PORT%
echo Close the opened windows or run:  run.bat stop
goto :eof

:stop
echo Stopping AI Travelear ...
taskkill /FI "WINDOWTITLE eq AI Travelear Backend*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq AI Travelear Frontend*" /T /F >nul 2>&1
echo Done.
goto :eof

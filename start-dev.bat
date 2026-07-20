@echo off
setlocal
cd /d "%~dp0"

if not exist "frontend\node_modules" (
  echo [UrbanTwin] Installing frontend dependencies...
  pushd frontend
  call npm install
  popd
)

echo [UrbanTwin] Starting API at http://127.0.0.1:8000
start "UrbanTwin API" /D "%~dp0backend" cmd /k python main.py

echo [UrbanTwin] Starting Web at http://127.0.0.1:5173
start "UrbanTwin Web" /D "%~dp0frontend" cmd /k npm run dev

timeout /t 3 /nobreak >nul
start "" "http://127.0.0.1:5173"
endlocal

@echo off
setlocal enabledelayedexpansion

echo.
echo ================================================
echo Urban Farming Optimizer
echo ================================================
echo.

REM Get the project root directory
set "PROJECT_ROOT=%~dp0"
cd /d "%PROJECT_ROOT%"

echo [1] We are checking MongoDB connection to ensure it's running properly
python -c "from pymongo import MongoClient; c = MongoClient(serverSelectionTimeoutMS=2000); c.server_info(); print('✓ MongoDB is running')" 2>nul
if errorlevel 1 (
    echo ✗ MongoDB is NOT running! Please start MongoDB first.
    echo   Run: mongod
    pause
    exit /b 1
)

echo.
echo [1.5] Then we seed Database with Live Data
python backend/seed.py

echo.
echo [1.6] We are then generating the first AI Forecast
python "data_science/forecast_model.py" --once

echo.
echo [2] Moving to phase 2: starting Backend Server at port 8000
start "Urban Farm Backend" cmd /k "cd /d "%PROJECT_ROOT%backend" && python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000"
timeout /t 3 /nobreak

echo.
echo [3] Then we are starting Forecast Service in background
start "Urban Farm Forecast" cmd /k "cd /d "%PROJECT_ROOT%data_science" && python forecast_model.py"
timeout /t 2 /nobreak

echo.
echo [3.5] Starting Live Data Simulator
start "Urban Farm Data Simulator" cmd /k "cd /d "%PROJECT_ROOT%backend" && python simulate_live_data.py"
timeout /t 2 /nobreak

echo.
echo [4] Finally we are starting Frontend Server at port 5173
start "Urban Farm Frontend" cmd /k "cd /d "%PROJECT_ROOT%frontend" && npm run dev"
timeout /t 3 /nobreak

echo.
echo ================================================
echo ✓ All services are launched
echo ================================================
echo.
echo Backend:  http://127.0.0.1:8000
echo Frontend: http://localhost:5173
echo.
echo Services running in separate windows above.
echo Close any window to stop that service.
echo.
pause

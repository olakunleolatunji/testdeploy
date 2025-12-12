@echo off
setlocal enabledelayedexpansion

echo.
echo ================================================
echo Urban Farming Optimizer - Launcher
echo ================================================
echo.

REM Get the project root directory
set "PROJECT_ROOT=%~dp0"
cd /d "%PROJECT_ROOT%"

REM --- VENV SETUP ---
REM Check if venv exists and activate it for this main window
if exist "venv\Scripts\activate.bat" (
    echo [0] Activating Virtual Environment...
    call "venv\Scripts\activate.bat"
) else (
    echo X Error: 'venv' folder not found in project root.
    echo   Please make sure your virtual environment is named 'venv'.
    pause
    exit /b 1
)

echo.
echo [1] Checking MongoDB connection...
python -c "from pymongo import MongoClient; c = MongoClient(serverSelectionTimeoutMS=2000); c.server_info(); print('✓ MongoDB is running')" 2>nul
if errorlevel 1 (
    echo X MongoDB is NOT running! Please start MongoDB first.
    echo   Run: mongod
    pause
    exit /b 1
)

echo.
echo [1.5] Seeding Database with Live Data...
python backend/seed.py

echo.
echo [1.6] Generating the first AI Forecast (Heatwave Mode)...
python "data_science/forecast_model.py" --once

echo.
echo [2] Starting Backend Server (Port 8000)...
REM We use "call" inside the new window to ensure venv is active there too
start "Urban Farm Backend" cmd /k "call "%PROJECT_ROOT%venv\Scripts\activate.bat" && cd /d "%PROJECT_ROOT%backend" && python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000"
timeout /t 3 /nobreak >nul

echo.
echo [3] Starting Forecast Service (Background Loop)...
start "Urban Farm Forecast" cmd /k "call "%PROJECT_ROOT%venv\Scripts\activate.bat" && cd /d "%PROJECT_ROOT%data_science" && python forecast_model.py"
timeout /t 2 /nobreak >nul

echo.
echo [3.5] Starting Live Data Simulator...
start "Urban Farm Data Simulator" cmd /k "call "%PROJECT_ROOT%venv\Scripts\activate.bat" && cd /d "%PROJECT_ROOT%backend" && python simulate_live_data.py"
timeout /t 2 /nobreak >nul

echo.
echo [4] Starting Frontend Server (Port 5173)...
start "Urban Farm Frontend" cmd /k "cd /d "%PROJECT_ROOT%frontend" && npm run dev"
timeout /t 3 /nobreak >nul

echo.
echo ================================================
echo  All services are launched!
echo ================================================
echo.
echo Backend:  http://127.0.0.1:8000/api/dashboard
echo Frontend: http://localhost:5173
echo.
echo Note: Keep this window open or minimize it.
echo Close the popup windows to stop specific services.
echo.
pause
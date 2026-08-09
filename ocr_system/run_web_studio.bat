@echo off
setlocal enabledelayedexpansion

title Skullbreaker OCR - Web Studio

echo ==================================================
echo   Skullbreaker OCR Web Studio ^& Calibration UI
echo ==================================================
echo.

if not exist "venv\Scripts\activate.bat" (
    echo [NOTE] Virtual environment not found. Running 1-Click Setup first...
    call setup.bat
)

call venv\Scripts\activate.bat

if not exist ".env" (
    if exist ".env.example" (
        copy .env.example .env >nul
    )
)

echo Starting Web Studio server on http://localhost:5000...
python web_studio.py

echo.
pause

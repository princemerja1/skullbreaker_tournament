@echo off
setlocal enabledelayedexpansion

title Skullbreaker OCR System - Live Runner

echo ==================================================
echo   Skullbreaker Tournament OCR System
echo ==================================================
echo.

:: Auto-run setup if venv doesn't exist yet
if not exist "venv\Scripts\activate.bat" (
    echo [NOTE] Virtual environment not found. Running 1-Click Setup first...
    call setup.bat
    if not exist "venv\Scripts\activate.bat" (
        echo [ERROR] Setup failed or was cancelled. Cannot run OCR system.
        pause
        exit /b 1
    )
)

:: Activate virtual environment
call venv\Scripts\activate.bat

:: Copy default .env if missing
if not exist ".env" (
    if exist ".env.example" (
        echo [NOTE] Creating .env from .env.example...
        copy .env.example .env >nul
    )
)

:: Ensure debug_crops folder exists
if not exist "debug_crops" mkdir debug_crops
if not exist "low_confidence_crops" mkdir low_confidence_crops

echo Launching main OCR capture and processing loop...
echo (Press 'q' in console to quit cleanly)
echo.

python main.py

echo.
echo ==================================================
echo   OCR System stopped.
echo ==================================================
echo.
pause

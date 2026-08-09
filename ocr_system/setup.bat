@echo off
setlocal enabledelayedexpansion

title Skullbreaker OCR System - 1-Click Setup

echo ==================================================
echo   Skullbreaker Tournament OCR - 1-Click Setup
echo ==================================================
echo.

:: Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed or not in PATH!
    echo Please install Python 3.10, 3.11, or 3.12 from python.org and add it to PATH.
    echo.
    pause
    exit /b 1
)

:: Create virtual environment if missing
if not exist "venv" (
    echo [1/3] Creating Python virtual environment (venv)...
    python -m venv venv
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to create virtual environment!
        pause
        exit /b 1
    )
) else (
    echo [1/3] Existing venv found.
)

:: Activate virtual environment
echo [2/3] Activating virtual environment...
call venv\Scripts\activate.bat

:: Copy .env.example to .env if missing
if not exist ".env" (
    if exist ".env.example" (
        echo Copying .env.example to .env...
        copy .env.example .env >nul
    )
)

:: Run setup_env.py
echo [3/3] Detecting GPU and installing required packages ^& models...
python setup_env.py

echo.
echo ==================================================
echo   SETUP COMPLETED SUCCESSFULLY!
echo   Double click "run.bat" to start the OCR system.
echo ==================================================
echo.
pause

@echo off
title Tournament OCR Controller
echo ===================================================
echo   Starting BGMI Tournament OCR Controller Server
echo ===================================================
echo.
echo Opening dashboard in your default browser...
start http://127.0.0.1:8000/dashboard/
echo.
echo Launching Uvicorn server...
python -m uvicorn web_server:app --host 127.0.0.1 --port 8000
pause

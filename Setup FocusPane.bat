@echo off
title FocusPane Setup
cd /d "%~dp0"

echo ========================================
echo   FocusPane — First-Time Windows Setup
echo ========================================
echo.

where python >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Python 3.10+ was not found on PATH.
    echo Please install Python from https://www.python.org/downloads/
    echo and check "Add python.exe to PATH" during install.
    echo.
    pause
    exit /b 1
)

if not exist ".venv\Scripts\python.exe" (
    echo [1/3] Creating lightweight local virtual environment...
    python -m venv .venv
    if %ERRORLEVEL% neq 0 (
        echo [ERROR] Failed to create virtual environment.
        pause
        exit /b 1
    )
) else (
    echo [1/3] Virtual environment already exists.
)

echo [2/3] Installing FocusPane dependencies (pywebview + Windows media controls)...
".venv\Scripts\pip.exe" install -r requirements.txt --quiet
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Dependency install failed. Check your internet connection for first-time setup.
    pause
    exit /b 1
)

echo [3/3] Launching FocusPane...
start "" ".venv\Scripts\pythonw.exe" "FocusPane.pyw"
echo.
echo Done! Next time, double-click "Launch FocusPane.vbs" (completely offline).
timeout /t 3 >nul

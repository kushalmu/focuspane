@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\pythonw.exe" (
    echo FocusPane is not set up yet. Running Setup FocusPane.bat...
    call "Setup FocusPane.bat"
    exit /b %ERRORLEVEL%
)
start "" ".venv\Scripts\pythonw.exe" "FocusPane.pyw"

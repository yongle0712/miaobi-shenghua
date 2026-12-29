@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PY="
where py >nul 2>nul && set "PY=py -3"
if not defined PY (where python >nul 2>nul && set "PY=python")
if not defined PY (
  echo Python not found. Opening index.html directly ...
  start "" "%~dp0index.html"
  exit /b 0
)
start "" /b %PY% -m http.server 8765 --bind 127.0.0.1
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8765/"
echo.
echo   Director OS is running at http://127.0.0.1:8765/
echo   Keep this window open while using the workbench. Press Ctrl+C to stop.
pause >nul

@echo off
title Haiti Mission System Launcher
echo ===================================================
echo        HAITI MISSION SYSTEM LAUNCHER
echo ===================================================
echo.
echo Starting the Laravel Backend API...
start "Backend API" cmd /k "cd /d "%~dp0backend" && C:\wamp64\bin\php\php8.2.29\php.exe artisan serve --host=0.0.0.0 --port=8000"

echo Starting the Next.js Frontend...
start "Frontend App" cmd /k "cd /d "%~dp0frontend" && npm.cmd run start -- -H 0.0.0.0"

echo.
echo Servers are booting up in separate windows!
echo Please wait a few seconds for them to be ready.
echo.

:: Get Local IPv4 Address dynamically
for /f "tokens=2 delims=:" %%i in ('ipconfig ^| findstr /c:"IPv4 Address" /c:"IP Address"') do set LOCAL_IP=%%i
set LOCAL_IP=%LOCAL_IP: =%

echo You can access the system on this PC at:
echo http://localhost:3000
echo.
echo ===================================================
echo [!] ACCESS FROM ANOTHER PC OR PHONE:
echo To access this system from another device on the same WiFi/Network, go to:
echo http://%LOCAL_IP%:3000
echo ===================================================
echo.
echo (Keep the two black terminal windows open while using the system. Close them to shut down.)
echo.
pause

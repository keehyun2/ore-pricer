@echo off
REM ORE Web Application Build Script
REM This script builds the frontend and backend, then packages them for deployment

setlocal enabledelayedexpansion

echo ====================================
echo   ORE Web Build & Package
echo ====================================
echo.

REM Configuration
set BACKEND_DIR=backend
set FRONTEND_DIR=frontend
set OUTPUT_DIR=dist
set PACKAGE_NAME=nginx-1.31.1

REM Clean previous builds
echo [1/6] Cleaning previous builds...
if exist %OUTPUT_DIR% rmdir /s /q %OUTPUT_DIR%
mkdir %OUTPUT_DIR%

REM Build Backend (Windows)
echo [2/6] Building Backend (Windows)...
cd %BACKEND_DIR%
go build -ldflags "-s -w" -o ../%OUTPUT_DIR%/ore-web/orefed.exe
cd ..

REM Build Backend (Linux)
echo [3/6] Building Backend (Linux)...
cd %BACKEND_DIR%
set GOOS=linux
set GOARCH=amd64
go build -ldflags "-s -w" -o ../%OUTPUT_DIR%/ore-web/orefed
cd ..

REM Build Frontend
echo [4/6] Building Frontend...
cd %FRONTEND_DIR%
call npm run build
cd ..

REM Copy Frontend to dist
echo [5/6] Copying files to dist...
xcopy /s /e /q %FRONTEND_DIR%\dist %OUTPUT_DIR%\ore-web\html\

REM Copy configuration files
copy scripts\nginx.conf %OUTPUT_DIR%\ore-web\conf\ >nul
if exist nginx-1.31.1\conf\mime.types copy nginx-1.31.1\conf\mime.types %OUTPUT_DIR%\ore-web\conf\ >nul
copy backend\orefed.env %OUTPUT_DIR%\ore-web\.env >nul
copy scripts\start.bat %OUTPUT_DIR%\ore-web\ >nul
copy scripts\start.sh %OUTPUT_DIR%\ore-web\ >nul
copy scripts\DEPLOY.md %OUTPUT_DIR%\ore-web\ >nul

REM Copy examples (if they exist)
if exist examples (
    xcopy /s /e /i examples %OUTPUT_DIR%\ore-web\examples\ >nul
)

REM Copy Nginx files (if nginx-1.31.1 exists)
if exist nginx-1.31.1 (
    echo [6/6] Copying Nginx files...
    copy nginx-1.31.1\nginx.exe %OUTPUT_DIR%\ >nul
    xcopy /s /e /i nginx-1.31.1\contrib %OUTPUT_DIR%\contrib\ >nul 2>nul
)

echo.
echo ====================================
echo   Build Complete!
echo ====================================
echo.
echo Output: %OUTPUT_DIR%\
echo.
echo To create deployment package:
echo   1. Copy Nginx to %OUTPUT_DIR%\nginx.exe
echo   2. (Optional) Add ORE binary to %OUTPUT_DIR%\ore-web\
echo   3. Zip %OUTPUT_DIR%\ folder
echo.
echo Package structure:
echo   %OUTPUT_DIR%\
echo   ├── nginx.exe
echo   ├── ore-web\
echo   │   ├── conf\nginx.conf
echo   │   ├── html\
echo   │   ├── examples\
echo   │   ├── orefed.exe (Windows)
echo   │   ├── orefed (Linux)
echo   │   ├── .env
echo   │   ├── start.bat
echo   │   └── start.sh
echo.

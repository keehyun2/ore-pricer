@echo off
REM ORE Web Application Build Script

setlocal enabledelayedexpansion

echo ====================================
echo   ORE Web Build and Package
echo ====================================
echo.

REM Configuration - use absolute path from script location
set SCRIPT_DIR=%~dp0
set PROJECT_DIR=%SCRIPT_DIR%..
set BACKEND_DIR=%PROJECT_DIR%\backend
set FRONTEND_DIR=%PROJECT_DIR%\frontend
set OUTPUT_DIR=%PROJECT_DIR%\dist

REM Clean previous builds
echo [1/6] Cleaning previous builds...
if exist "%OUTPUT_DIR%" rmdir /s /q "%OUTPUT_DIR%"
mkdir "%OUTPUT_DIR%"
mkdir "%OUTPUT_DIR%\ore-web"
mkdir "%OUTPUT_DIR%\ore-web\conf"

REM Build Backend (Windows)
echo [2/6] Building Backend (Windows)...
pushd "%BACKEND_DIR%"
go build -ldflags "-s -w" -o "%OUTPUT_DIR%\ore-web\orefed.exe"
popd

REM Build Backend (Linux)
echo [3/6] Building Backend (Linux)...
pushd "%BACKEND_DIR%"
set GOOS=linux
set GOARCH=amd64
go build -ldflags "-s -w" -o "%OUTPUT_DIR%\ore-web\orefed"
popd

REM Build Frontend
echo [4/6] Building Frontend...
pushd "%FRONTEND_DIR%"
call npm run build
popd

REM Copy Frontend to dist
echo [5/6] Copying files to dist...
if not exist "%OUTPUT_DIR%\ore-web\html" mkdir "%OUTPUT_DIR%\ore-web\html"
xcopy /s /e /q "%FRONTEND_DIR%\dist" "%OUTPUT_DIR%\ore-web\html\"

REM Copy configuration files
copy "%SCRIPT_DIR%nginx.conf" "%OUTPUT_DIR%\ore-web\conf\" >nul
if exist "%PROJECT_DIR%\nginx-1.31.1\conf\mime.types" copy "%PROJECT_DIR%\nginx-1.31.1\conf\mime.types" "%OUTPUT_DIR%\ore-web\conf\" >nul
if exist "%PROJECT_DIR%\backend\orefed.env" copy "%PROJECT_DIR%\backend\orefed.env" "%OUTPUT_DIR%\ore-web\.env" >nul
copy "%SCRIPT_DIR%start.bat" "%OUTPUT_DIR%\ore-web\" >nul
copy "%SCRIPT_DIR%start.sh" "%OUTPUT_DIR%\ore-web\" >nul
copy "%SCRIPT_DIR%DEPLOY.md" "%OUTPUT_DIR%\ore-web\" >nul

REM Copy examples if they exist
if exist "%PROJECT_DIR%\examples" (
    if not exist "%OUTPUT_DIR%\ore-web\examples" mkdir "%OUTPUT_DIR%\ore-web\examples"
    xcopy /s /e /i "%PROJECT_DIR%\examples" "%OUTPUT_DIR%\ore-web\examples\" >nul
)

REM Copy Nginx files if nginx exists
if exist "%PROJECT_DIR%\nginx-1.31.1" (
    echo [6/6] Copying Nginx files...
    copy "%PROJECT_DIR%\nginx-1.31.1\nginx.exe" "%OUTPUT_DIR%\" >nul
    if exist "%PROJECT_DIR%\nginx-1.31.1\contrib" (
        if not exist "%OUTPUT_DIR%\contrib" mkdir "%OUTPUT_DIR%\contrib"
        xcopy /s /e /i "%PROJECT_DIR%\nginx-1.31.1\contrib" "%OUTPUT_DIR%\contrib\" >nul 2>nul
    )
)

echo.
echo ====================================
echo   Build Complete
echo ====================================
echo.
echo Output: %OUTPUT_DIR%\
echo.

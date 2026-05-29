# ORE Web Application - Build & Deployment Guide

## Overview

This guide explains how to build and package the ORE Web Application for deployment to isolated networks (폐쇄망).

## Architecture

```
Deployment Package
├── nginx (or nginx.exe)      # Web server
├── ore-web/                   # Web application
│   ├── conf/
│   │   ├── nginx.conf         # Nginx configuration
│   │   └── mime.types
│   ├── html/                  # Frontend static files (React build)
│   ├── examples/              # Example XML files
│   ├── orefed.exe             # Backend server (Windows)
│   ├── orefed                 # Backend server (Linux)
│   ├── .env                   # Environment configuration
│   ├── start.bat              # Windows launcher
│   ├── start.sh               # Linux launcher
│   └── DEPLOY.md              # Deployment guide
```

## Prerequisites

### Development Machine
- Go 1.22+
- Node.js 18+
- npm or pnpm
- Git

### Production Server (Target)
- No build tools required
- Only needs to run the packaged binaries

## Quick Start

### Windows

```cmd
# From project root
cd scripts
build-package.bat
```

### Linux/macOS

```bash
# From project root
cd scripts
chmod +x build-package.sh
./build-package.sh
```

The build script will:
1. Clean previous builds
2. Build backend for Windows and Linux
3. Build frontend (React)
4. Copy all files to `dist/` folder
5. Prepare package structure

## Manual Build Process

If you prefer to build manually:

### 1. Build Backend

**Windows:**
```cmd
cd backend
go build -ldflags "-s -w" -o orefed.exe
```

**Linux:**
```bash
cd backend
GOOS=linux GOARCH=amd64 go build -ldflags "-s -w" -o orefed
```

### 2. Build Frontend

```bash
cd frontend
npm install
npm run build
```

### 3. Package Structure

Create the following structure:

```
dist/
├── nginx.exe                  # Copy from nginx distribution
├── ore-web/
│   ├── conf/
│   │   ├── nginx.conf         # See below for template
│   │   └── mime.types         # Copy from nginx/conf/
│   ├── html/                  # Copy from frontend/dist/
│   ├── examples/              # Copy example XML files
│   ├── orefed.exe             # Backend build output
│   ├── orefed                 # Backend build output (Linux)
│   ├── .env                   # Copy from backend/.env and modify
│   ├── start.bat              # See below for template
│   ├── start.sh               # See below for template
│   └── DEPLOY.md              # Copy from scripts/
```

## Configuration Files

### nginx.conf

```nginx
worker_processes  1;

events {
    worker_connections  1024;
}

http {
    include       mime.types;
    default_type  application/octet-stream;

    sendfile        on;
    keepalive_timeout  65;

    server {
        listen       8080;
        server_name  localhost;

        # Frontend static files
        location / {
            root   ore-web/html;
            index  index.html;
            try_files $uri $uri/ /index.html;
        }

        # Backend API proxy
        location /api/ {
            proxy_pass http://localhost:8100;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        }

        error_page   500 502 503 504  /50x.html;
        location = /50x.html {
            root   html;
        }
    }
}
```

### .env (Environment Configuration)

```env
# ORE executable path
ORE_PATH=./ore

# Docker image (leave empty for native binary)
DOCKER_IMAGE=

# Working directory
WORK_DIR=./working

# Server port
PORT=8100

# FRED API Key (optional)
FRED_API_KEY=

# Default example
DEFAULT_EXAMPLE=FxForward_npv

# Examples configuration
EXAMPLES=[
  {"name":"FxForward_npv","dir":"./examples/FxForward_npv","oreFile":"ore_fxforward.xml"}
]
```

## Deployment to Isolated Network

### Step 1: Prepare Package

1. Run `build-package.bat` or `build-package.sh`
2. Verify `dist/` folder contains all necessary files
3. (Optional) Add ORE binary to `dist/ore-web/`
4. (Optional) Add example XML files to `dist/ore-web/examples/`
5. Create ZIP: `zip -r ore-web-package.zip dist/`

### Step 2: Transfer to Target Server

- Use USB drive, secure file transfer, or any approved method
- Extract to target location (e.g., `/opt/ore-web/`)

### Step 3: Configure on Target

1. Edit `.env` file:
   - Update `ORE_PATH` if ORE binary is in different location
   - Update `EXAMPLES` paths if needed

2. Make scripts executable (Linux):
   ```bash
   chmod +x dist/ore-web/start.sh
   chmod +x dist/ore-web/orefed
   chmod +x dist/nginx
   ```

### Step 4: Run

**Windows:**
```cmd
cd ore-web
start.bat
```

**Linux:**
```bash
cd ore-web
./start.sh
```

### Step 5: Access

- Frontend: `http://localhost:8080`
- Backend API: `http://localhost:8100`

## File Sizes (Reference)

After build with optimizations (`-ldflags "-s -w"`):

| Component | Approximate Size |
|-----------|------------------|
| orefed.exe (Windows) | ~7 MB |
| orefed (Linux) | ~7 MB |
| Frontend (html/) | ~700 KB (gzipped ~200 KB) |
| nginx.exe | ~1-2 MB |
| **Total (without ORE)** | ~10 MB |

## Troubleshooting

### Build Issues

**Frontend build fails:**
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
npm run build
```

**Backend build fails:**
```bash
cd backend
go mod tidy
go build -v
```

### Runtime Issues

**502 Bad Gateway:**
- Backend not running - check if `orefed.exe` is started
- Port conflict - verify PORT=8100 in `.env`

**404 for static files:**
- Check nginx.conf `root` path points to `ore-web/html`
- Verify `html/` folder exists and contains files

**Backend fails to find ORE:**
- Verify `ORE_PATH` in `.env` is correct
- Check ORE binary exists and is executable

## CI/CD Integration

### GitHub Actions (Optional)

Create `.github/workflows/deploy-package.yml`:

```yaml
name: Build Deployment Package

on:
  push:
    tags:
      - 'v*'
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Go
        uses: actions/setup-go@v5
        with:
          go-version: '1.22'

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '18'

      - name: Build Package
        run: |
          chmod +x scripts/build-package.sh
          ./scripts/build-package.sh

      - name: Create ZIP
        run: |
          cd dist
          zip -r ../ore-web-package.zip .

      - name: Upload Artifact
        uses: actions/upload-artifact@v4
        with:
          name: ore-web-package
          path: ore-web-package.zip
```

## Additional Resources

- [Backend README](../backend/README.md)
- [Frontend README](../frontend/README.md)
- [Deployment Guide](../ore-web/DEPLOY.md)

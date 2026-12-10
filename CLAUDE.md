# ORE IR Swap Web Application

## Project Overview

Open Source Risk Engine (ORE) 기반의 Interest Rate Swap 가격 계산 웹 애플리케이션입니다.

## Tech Stack

### Frontend
- **Framework**: React 18 + Vite
- **Styling**: Tailwind CSS
- **HTTP Client**: Axios
- **Charts**: Recharts
- **Code Editor**: react-simple-code-editor + Prism.js (XML syntax highlighting)
- **Linting**: ESLint + Prettier

### Backend
- **Language**: Go 1.22+
- **HTTP Server**: net/http
- **ORE**: Open Source Risk Engine (external binary)

## Development Commands

### Frontend (`cd frontend`)

```bash
# Start dev server
npm run dev

# Run tests (lint + format check)
npm run test

# Build for production
npm run build

# Linting
npm run lint          # Check ESLint
npm run lint:fix      # Fix ESLint issues
npm run format        # Format with Prettier
npm run format:check  # Check Prettier formatting

# Preview production build
npm run preview
```

### Backend (`cd backend`)

```bash
# Build
go build -o orefed

# Run server
./orefed

# Run with custom port
PORT=3000 ./orefed
```

## Important Development Practices

### Before Testing/Demo

Always run `npm run test` in the frontend directory before testing or demonstrating changes. This ensures:
- Code passes ESLint checks
- Code is properly formatted with Prettier

```bash
cd frontend && npm run test
```

## Project Structure

### Frontend

```
frontend/
├── src/
│   ├── components/
│   │   ├── InputEditor/
│   │   │   ├── CodeEditor.jsx    # XML editor with theme switching
│   │   │   ├── FileEditor.jsx    # File editing component
│   │   │   ├── FileSelector.jsx  # File list sidebar
│   │   │   └── forms/            # Form-based editors
│   │   ├── Output/
│   │   │   ├── NPVDisplay.jsx    # NPV results display
│   │   │   ├── CashflowsTable.jsx # Cashflow schedule
│   │   │   ├── CurvesChart.jsx   # Yield curve charts
│   │   │   └── LogViewer.jsx     # ORE execution logs
│   │   └── Tabs.jsx              # Tab navigation
│   ├── services/
│   │   └── api.js                # Backend API client
│   ├── App.jsx                   # Main application
│   └── main.jsx                  # React entry point
└── index.css                     # Global styles + Tailwind
```

### Backend

```
backend/
├── main.go                       # Entry point
├── config/
│   └── config.go                 # Environment & configuration
├── models/
│   └── types.go                  # Data structures (RunResult, NPVResult, etc.)
├── handlers/
│   ├── input.go                  # File input API handlers
│   ├── run.go                    # ORE execution API handlers
│   ├── fred.go                   # FRED API handlers
│   └── config.go                 # Config/switch example handlers
├── services/
│   ├── ore.go                    # ORE execution logic
│   ├── parser.go                 # CSV parsing (NPV, cashflows, curves)
│   ├── file.go                   # File operations (copy, read, write)
│   └── fred.go                   # FRED API client & market file generation
└── middleware/
    └── cors.go                   # CORS middleware
```

## Key Features

1. **XML Editor** with syntax highlighting and multiple themes
2. **Form-based editing** for common files (ore.xml, irswap.xml, conventions.xml)
3. **FRED Integration** for live interest rate data
4. **Real-time valuation** with NPV calculation
5. **Cashflow visualization** with charts and tables

## Examples

### Available Examples
- **FxForward_npv**: FX Forward NPV calculation example

### Hidden Examples
The following examples exist in the backend but are hidden from the UI:
- **OIS-consistency**: OIS curve consistency example
- **IRSwap**: Interest Rate Swap example

These examples can still be accessed via API but are not shown in the frontend example selector.

## Deployment

### Production Server

- **API URL**: `https://api.no-1.top/ore/`
- **Server**: 152.70.95.176 (Ubuntu 20.04)
- **Backend Port**: 8100 (behind nginx reverse proxy)
- **ORE Path**: `/home/ore/build/App/ore`

### API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/input/files` | GET | List input files |
| `/api/input/{filename}` | GET | Get file content |
| `/api/input/{filename}` | POST | Update file |
| `/api/input/reset` | POST | Reset to original |
| `/api/run` | POST | Run ORE valuation |
| `/api/results` | GET | Get last run results |
| `/api/config` | GET | Get configuration |
| `/api/example/switch` | POST | Switch example |
| `/api/fred/rates` | GET | Get FRED rates (requires API key) |
| `/api/fred/update` | POST | Update from FRED (requires API key) |

### Deployment

```bash
# Deploy frontend (Netlify -> https://ore.no-1.top/):
# Automatically triggered on push to master when frontend/** changes (or workflow_dispatch)

# Deploy backend (Ubuntu server -> https://api.no-1.top/ore/):
# Automatically triggered on push to master when backend/** changes (or workflow_dispatch)

# GitHub Actions will:
# - frontend/** (.github/workflows/frontend-netlify.yml): npm ci -> test -> build -> Netlify prod deploy
# - backend/** (.github/workflows/deploy-backend.yml): build static Go binary -> SSH upload -> restart service
```

### Server Environment

```bash
# Service
orefed.service (systemd)
PID: /home/ubuntu/orefed/logs/orefed.pid
Logs: /home/ubuntu/orefed/logs/orefed.log

# Environment (.env)
ORE_PATH=/home/ore/build/App/ore
WORK_DIR=/home/ubuntu/orefed/working
PORT=8100
```

## Build & Packaging (폐쇄망 배포)

### Quick Build

```bash
# Windows
cd scripts && build-package.bat

# Linux/macOS
cd scripts && chmod +x build-package.sh && ./build-package.sh
```

### Package Structure

```
dist/
├── nginx.exe                    # Web server
├── ore-web/
│   ├── conf/nginx.conf          # Nginx config
│   ├── html/                    # Frontend build
│   ├── examples/                # Example XML files
│   ├── orefed.exe               # Backend (Windows)
│   ├── orefed                   # Backend (Linux)
│   ├── .env                     # Environment config
│   ├── start.bat                # Windows launcher
│   ├── start.sh                 # Linux launcher
│   └── DEPLOY.md                # Deployment guide
```

### For Detailed Instructions

See [scripts/PACKAGING.md](scripts/PACKAGING.md) for complete build and deployment documentation.

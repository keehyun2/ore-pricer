#!/bin/bash
# ORE Web Application Build Script
# This script builds the frontend and backend, then packages them for deployment

set -e

echo "===================================="
echo "  ORE Web Build & Package"
echo "===================================="
echo ""

# Configuration
BACKEND_DIR="backend"
FRONTEND_DIR="frontend"
OUTPUT_DIR="dist"

# Clean previous builds
echo "[1/6] Cleaning previous builds..."
rm -rf "$OUTPUT_DIR"
mkdir -p "$OUTPUT_DIR/ore-web"

# Build Backend (Windows)
echo "[2/6] Building Backend (Windows)..."
cd "$BACKEND_DIR"
GOOS=windows GOARCH=amd64 go build -ldflags "-s -w" -o ../"$OUTPUT_DIR"/ore-web/orefed.exe
cd ..

# Build Backend (Linux)
echo "[3/6] Building Backend (Linux)..."
cd "$BACKEND_DIR"
GOOS=linux GOARCH=amd64 go build -ldflags "-s -w" -o ../"$OUTPUT_DIR"/ore-web/orefed
cd ..

# Build Frontend
echo "[4/6] Building Frontend..."
cd "$FRONTEND_DIR"
npm run build
cd ..

# Copy Frontend to dist
echo "[5/6] Copying files to dist..."
cp -r "$FRONTEND_DIR/dist/"* "$OUTPUT_DIR/ore-web/html/"

# Copy configuration files
mkdir -p "$OUTPUT_DIR/ore-web/conf"
cp scripts/nginx.conf "$OUTPUT_DIR/ore-web/conf/" 2>/dev/null || echo "Warning: nginx.conf not found"
cp nginx-1.31.1/conf/mime.types "$OUTPUT_DIR/ore-web/conf/" 2>/dev/null || echo "Warning: mime.types not found"
cp backend/orefed.env "$OUTPUT_DIR/ore-web/.env"
cp scripts/start.bat "$OUTPUT_DIR/ore-web/"
cp scripts/start.sh "$OUTPUT_DIR/ore-web/"
cp scripts/DEPLOY.md "$OUTPUT_DIR/ore-web/"

# Copy examples (if they exist)
if [ -d "examples" ]; then
    cp -r examples "$OUTPUT_DIR/ore-web/"
fi

# Copy Nginx files (if nginx-1.31.1 exists)
if [ -d "nginx-1.31.1" ]; then
    echo "[6/6] Copying Nginx files..."
    cp nginx-1.31.1/nginx "$OUTPUT_DIR/" 2>/dev/null || true
    cp -r nginx-1.31.1/contrib "$OUTPUT_DIR/" 2>/dev/null || true
fi

echo ""
echo "===================================="
echo "  Build Complete!"
echo "===================================="
echo ""
echo "Output: $OUTPUT_DIR/"
echo ""
echo "To create deployment package:"
echo "  1. Copy Nginx to $OUTPUT_DIR/nginx"
echo "  2. (Optional) Add ORE binary to $OUTPUT_DIR/ore-web/"
echo "  3. Zip $OUTPUT_DIR/ folder"
echo ""
echo "Package structure:"
echo "  $OUTPUT_DIR/"
echo "  ├── nginx (or nginx.exe)"
echo "  ├── ore-web/"
echo "  │   ├── conf/nginx.conf"
echo "  │   ├── html/"
echo "  │   ├── examples/"
echo "  │   ├── orefed.exe (Windows)"
echo "  │   ├── orefed (Linux)"
echo "  │   ├── .env"
echo "  │   ├── start.bat"
echo "  │   └── start.sh"
echo ""

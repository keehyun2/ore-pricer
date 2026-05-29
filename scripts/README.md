# Build & Deployment Scripts

This directory contains scripts for building and packaging the ORE Web Application for deployment.

## Scripts

| Script | Platform | Purpose |
|--------|----------|---------|
| `build-package.bat` | Windows | Build and package for deployment |
| `build-package.sh` | Linux/macOS | Build and package for deployment |
| `nginx.conf.template` | - | Nginx configuration template |
| `start.bat.template` | - | Windows launcher template |
| `start.sh.template` | - | Linux launcher template |
| `DEPLOY.md` | - | Deployment guide for end users |
| `PACKAGING.md` | - | Complete build & packaging guide |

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

## Output

After running the build script, you'll find:

```
dist/
├── nginx (or nginx.exe)
├── ore-web/
│   ├── conf/nginx.conf
│   ├── html/ (React build output)
│   ├── examples/ (Example XML files)
│   ├── orefed.exe (Windows backend)
│   ├── orefed (Linux backend)
│   ├── .env (Environment config)
│   ├── start.bat
│   ├── start.sh
│   └── DEPLOY.md
```

## Creating Deployment Package

1. Run the build script
2. (Optional) Add ORE binary to `dist/ore-web/`
3. (Optional) Add additional examples to `dist/ore-web/examples/`
4. Create ZIP: `zip -r ore-web-package.zip dist/`

## Deployment

Transfer the `dist/` folder (or ZIP) to the target server and follow the instructions in `dist/ore-web/DEPLOY.md`.

## Templates

Configuration templates are provided for reference:

- **nginx.conf.template**: Nginx configuration for production
- **start.bat.template**: Windows launcher script
- **start.sh.template**: Linux launcher script

These templates show the recommended configuration and can be customized as needed.

## For More Information

See [PACKAGING.md](PACKAGING.md) for complete documentation.

# SKYFORGE для Windows

Portable Electron-оболочка загружает локальную production-сборку `dist/index.html`.
Simulator works without a web server or an external CDN. Download links open in the system browser.

```bash
npm ci
npm run build
npx electron-builder --config electron-builder.yml --win portable --x64
```

The resulting `release/SKYFORGE-1.0-win.exe` is an x64 portable Windows application.
The CI workflow builds it on `windows-latest` and publishes it as the `SKYFORGE-1.0-win` GitHub Release asset, avoiding Git's per-file size limit.

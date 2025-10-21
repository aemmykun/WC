```markdown
# wclm — Watchboard PWA

A static Progressive Web App that shows multiple watchfaces (15 patterns), multi-timezone clocks, and a Moon Phase lookup with curated images.

What's included
- index.html — single-file app (HTML + CSS + JS)
- manifest.json — PWA manifest
- service-worker.js — basic app-shell service worker
- icons/ — placeholder (place generated PNGs here)

Quick start (local)
1. Clone or copy files into a folder.
2. (Optional) Generate icons (see below) and place them in /icons.
3. Serve locally for testing (HTTPS recommended for service worker). For basic testing without SW you can use a simple static server:
   ```
   npx http-server . -p 8080
   ```
4. Open http://localhost:8080 in your browser. For PWA install testing use HTTPS (see deploy options below).

Generate icons
- Use pwa-asset-generator:
  ```
  npx pwa-asset-generator ./logo.png ./icons --background "#0b1220"
  ```
- Or use RealFaviconGenerator.

Deploy options (HTTPS required for SW / A2HS)
- GitHub Pages:
  - Create repo (e.g., aemmykun/wclm), push files to main.
  - Settings -> Pages -> select branch `main` / root.
  - GitHub Pages serves over HTTPS automatically.

- Netlify / Vercel:
  - Connect repo or drag & drop project. Auto HTTPS is provided.

- Firebase Hosting:
  ```
  npm i -g firebase-tools
  firebase login
  firebase init hosting
  firebase deploy --only hosting
  ```

- S3 + CloudFront:
  - Upload files to S3, put CloudFront in front for HTTPS. Configure default root object `index.html` and 404 fallback to `index.html`.

Testing Add to Home Screen (Android Chrome)
- Deploy to HTTPS and visit in Chrome mobile. Chrome may show an install prompt when manifest + icons + service worker are present.

Trusted Web Activity (TWA)
- Use Bubblewrap to wrap the PWA for Play Store / Android TV distribution:
  https://developers.google.com/web/android/trusted-web-activity/quick-start

Notes
- I removed live NASA search because of CORS/asset issues; the app uses a curated image mapping per phase. Replace PHASE_IMAGE_MAP URLs with your preferred photos.
- UI and watchface code is intentionally lightweight and avoids heavy libraries.
- If you want, provide a logo (1024×1024 PNG) and I can generate icons for you.

License
- Add a LICENSE file (MIT recommended) if you plan to publish.
```
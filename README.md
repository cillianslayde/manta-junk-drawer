# Manta — Junk Drawer (GitHub Pages & Mobile PWA)

A standalone, installable Progressive Web App (PWA) replacement for Google Keep with a dark industrial charcoal/graphite UI, notes, checklists, audio recording, image/video clips, canvas whiteboards, and Manta browser integration.

## Deploy to GitHub Pages
1. Create a new repository on GitHub and push the contents of this folder to the `main` branch.
2. In GitHub repo **Settings -> Pages**, set **Source** to **GitHub Actions** (the included `.github/workflows/pages.yml` deploys automatically on push).
3. Open `https://<username>.github.io/<repo>/`.

## Install on a Phone Home Screen
- **Android (Chrome / Manta / Edge):** Tap the browser menu (`⋮`) -> **Install app** or **Add to Home screen**.
- **iPhone / iPad (Safari):** Tap **Share** -> **Add to Home Screen**.

## Folder Structure
- `index.html` — App shell & install banner/prompt support
- `manifest.json` — Relative-path PWA manifest (`./`, `./index.html`) for GitHub Pages subpaths
- `sw.js` — Offline cache-first service worker with versioned cache cleanup
- `assets/icon.svg` & `assets/icon-maskable.svg` — Monochromatic charcoal/cyan icons
- `css/tokens.css`, `css/layout.css`, `css/components.css` — Industrial charcoal UI & mobile safe-area layout
- `js/storage.js`, `js/whiteboard.js`, `js/app.js` — Storage, JSON backup/restore, media, checklists, whiteboard
- `manta-integration/manta-panel.js` — Embedded/side-panel bridge for Manta browser

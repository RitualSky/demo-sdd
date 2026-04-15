# demo-sdd Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-04-15

## Active Technologies
- JavaScript ES2022, HTML5, CSS3 / Node.js 20 LTS + Vite 5, Express 4, better-sqlite3, Vitest, Playwright, ESLint, multer (001-photo-album-organizer)
- SQLite (local `data/albums.db`) + local filesystem (`data/photos/`) (001-photo-album-organizer)

## Project Structure

```text
index.html          # Main page (album grid + drag-drop)
album.html          # Album detail page (photo tile grid)
src/js/             # Vanilla JS modules
src/css/            # Vanilla CSS
server/             # Express backend (SQLite + file serving)
data/               # Runtime data (gitignored): albums.db + photos/
tests/unit/         # Vitest unit tests
tests/e2e/          # Playwright E2E tests
```

## Commands

```bash
npm run dev         # Vite dev server (port 5173) — frontend only
npm run server      # Express backend (port 3001)
npm run build       # Production build
npm run start       # Serve built app + API (port 3001)
npm test            # Vitest unit tests
npm run test:e2e    # Playwright E2E tests
npm run lint        # ESLint
```

## Code Style

- Vanilla ES2022 modules (`import`/`export`), no bundled framework
- CSS custom properties for all design tokens; CSS Grid for layouts
- All fetch calls go through `src/js/api.js` (single source of truth)
- All SQL queries parameterised in `server/db.js` query helpers

## Recent Changes
- 001-photo-album-organizer: Initial project setup — photo album organizer (Vite + Express + SQLite)

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->

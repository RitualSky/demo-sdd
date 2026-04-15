# Quickstart: Photo Album Organizer

**Last updated**: 2026-04-15

---

## Prerequisites

- Node.js 20+ (LTS)
- npm 10+

---

## Install

```bash
npm install
```

---

## Development

Start both the Express backend and Vite dev server:

```bash
# Terminal 1 — backend (Express + SQLite)
npm run server

# Terminal 2 — frontend (Vite dev server with proxy to backend)
npm run dev
```

Open `http://localhost:5173` in your browser.

The Vite dev server proxies all `/api/*` requests to `http://localhost:3001`.

---

## Production Build

```bash
npm run build       # Vite builds frontend to dist/
npm run start       # Express serves dist/ + API on http://localhost:3001
```

---

## Run Tests

```bash
npm test            # Vitest unit tests (db queries, route handlers)
npm run test:e2e    # Playwright E2E tests (requires dev server running)
```

---

## Project Layout

```text
index.html                  # Main page (album grid + drag-drop)
album.html                  # Album detail page (photo tile grid)
vite.config.js              # Vite config (multi-page + /api proxy)
package.json

src/
├── js/
│   ├── main.js             # Main page logic: album grid, drag-drop
│   ├── album.js            # Album page logic: tile grid, lightbox
│   ├── api.js              # Fetch helpers for all API calls
│   └── dragdrop.js         # Unified pointer/mouse drag-and-drop handler
└── css/
    ├── base.css            # Reset, CSS variables, typography
    ├── albums.css          # Album card grid, date-group headers
    └── tiles.css           # Photo tile grid, lightbox overlay

server/
├── index.js                # Express entry point (port 3001)
├── db.js                   # SQLite init, schema creation, query helpers
└── routes/
    ├── albums.js           # /api/albums routes
    └── photos.js           # /api/photos routes

data/
├── albums.db               # SQLite database (auto-created on first run)
└── photos/                 # Stored photo files (auto-created on first run)
    └── {albumId}/
        └── {timestamp}-{filename}

tests/
├── unit/
│   ├── db.test.js          # Database query unit tests (Vitest)
│   └── routes.test.js      # Route handler unit tests (Vitest)
└── e2e/
    ├── albums.spec.js      # E2E: browse, create, reorder albums (Playwright)
    └── photos.spec.js      # E2E: add photos, tile grid, lightbox (Playwright)
```

---

## Key npm Scripts

| Script | Command | Purpose |
|--------|---------|---------|
| `dev` | `vite` | Vite dev server (port 5173) |
| `server` | `node server/index.js` | Express backend (port 3001) |
| `build` | `vite build` | Production frontend build |
| `start` | `node server/index.js --prod` | Serve built frontend + API |
| `test` | `vitest run` | Unit tests |
| `test:e2e` | `playwright test` | E2E tests |
| `lint` | `eslint .` | ESLint check |

---

## Environment / Configuration

No `.env` file required. All defaults are set in `server/index.js`:

| Config | Default | Override |
|--------|---------|----------|
| Backend port | `3001` | `PORT=3001 npm run server` |
| DB path | `./data/albums.db` | `DB_PATH=./custom.db npm run server` |
| Photos dir | `./data/photos` | `PHOTOS_DIR=./custom-photos npm run server` |
| Max file size | 50 MB | Hard-coded in route validation |

---

## SQLite Schema

Applied automatically on first server start (`server/db.js`). See `specs/001-photo-album-organizer/data-model.md` for full schema.

---

## Lint & Format

```bash
npm run lint        # ESLint (errors block CI)
```

ESLint is configured for vanilla ES2022 modules (no framework-specific rules).

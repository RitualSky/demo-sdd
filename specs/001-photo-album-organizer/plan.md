# Implementation Plan: Photo Album Organizer

**Branch**: `001-photo-album-organizer` | **Date**: 2026-04-15 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/001-photo-album-organizer/spec.md`

## Summary

Build a local web application that lets a single user create photo albums, import photos from their
device, browse albums grouped by date on a main page, reorder albums via drag and drop, and view
photos as a tile grid within each album.

**Technical approach**: Vite 5 (multi-page frontend) + Express backend (Node.js 20) + SQLite via
`better-sqlite3`. Vanilla HTML, CSS, and JavaScript throughout — no UI framework. Images are saved
to the local filesystem under `data/photos/`; SQLite stores paths and metadata only. Drag and drop
uses the HTML5 DnD API + Pointer Events (no libraries).

## Technical Context

**Language/Version**: JavaScript ES2022, HTML5, CSS3 / Node.js 20 LTS
**Primary Dependencies**: Vite 5, Express 4, better-sqlite3, Vitest, Playwright, ESLint, multer
**Storage**: SQLite (local `data/albums.db`) + local filesystem (`data/photos/`)
**Testing**: Vitest (unit), Playwright (E2E)
**Target Platform**: Modern browser (Chrome 120+, Edge 120+) + local Node.js server
**Project Type**: Local web application (single-page-per-view, local backend)
**Performance Goals**: Main page <2 s for 100 albums; tile grid scrollable at 500 photos; drag-drop feedback <500 ms
**Constraints**: Offline-capable, no external network calls, images never leave local machine, single user
**Scale/Scope**: 1 user, up to ~10 000 photos across all albums, up to 500 albums

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Status | Notes |
|-----------|------|--------|-------|
| I. Code Quality | ESLint zero warnings; single-responsibility modules; no dead code | ✅ | ESLint configured; each JS file has one responsibility |
| II. Test-First | Contract/integration tests written before implementation; 80% coverage floor | ✅ | Vitest unit + Playwright E2E planned per spec |
| III. UX Consistency | Actionable error messages; uniform JSON response shape; loading states >300 ms | ✅ | Shared error envelope defined in contracts/api.md |
| IV. Performance | Performance goals declared in spec SC-001–SC-006; benchmark in CI | ✅ | Goals in spec; Playwright perf assertions planned |
| V. Simplicity | Minimal libraries; no speculative abstractions; vanilla where possible | ✅ | Only essential dependencies; no framework |

**Post-design re-check**: All gates still pass. `multer` added for file upload parsing (justified: replaces ~200 lines of manual multipart parsing). No other additions beyond initial selection.

## Project Structure

### Documentation (this feature)

```text
specs/001-photo-album-organizer/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── api.md           # REST API contracts
└── tasks.md             # Phase 2 output (/speckit.tasks — not yet created)
```

### Source Code (repository root)

```text
index.html                  # Vite entry — main page (album grid + drag-drop)
album.html                  # Vite entry — album detail page (photo tile grid)
vite.config.js              # Vite multi-page config + /api proxy (dev)
package.json
.eslintrc.cjs               # ESLint config (ES2022 modules)
playwright.config.js        # Playwright E2E config

src/
├── js/
│   ├── main.js             # Main page: renders album grid, handles drag-drop, calls API
│   ├── album.js            # Album page: renders tile grid, lightbox, add-photos flow
│   ├── api.js              # Fetch wrappers for every API endpoint (single file)
│   └── dragdrop.js         # Unified HTML5 DnD + Pointer Events drag handler (~80 lines)
└── css/
    ├── base.css            # CSS reset, custom properties (--color-*, --space-*), typography
    ├── albums.css          # Album card grid, date-group section headers, empty state
    └── tiles.css           # Photo tile grid (CSS Grid), lightbox overlay, loading skeleton

server/
├── index.js                # Express entry — mounts routes, serves static (prod), port 3001
├── db.js                   # SQLite init, schema creation, all parameterised query helpers
└── routes/
    ├── albums.js           # GET /api/albums, POST /api/albums, PATCH /api/albums/reorder,
    │                       # GET /api/albums/:id
    └── photos.js           # POST /api/albums/:id/photos, GET /api/photos/:id/image

data/                       # gitignored — created at runtime
├── albums.db               # SQLite database
└── photos/
    └── {albumId}/
        └── {timestamp}-{originalName}

tests/
├── unit/
│   ├── db.test.js          # Tests for every query helper in server/db.js
│   └── routes.test.js      # Route handler unit tests (in-memory SQLite)
└── e2e/
    ├── albums.spec.js      # Browse, create album, reorder by DnD
    └── photos.spec.js      # Add photos, tile grid render, lightbox, error states
```

**Structure decision**: Single-project layout. No monorepo, no separate packages. Frontend and
backend live at the project root. Vite serves frontend in dev (port 5173, proxies `/api` to 3001);
Express serves both built frontend and API in production (port 3001).

## Complexity Tracking

> All constitution principles satisfied. No unjustified complexity introduced.

| Dependency | Why Needed | Simpler Alternative Rejected Because |
|------------|------------|--------------------------------------|
| `multer` | Multipart file parsing for photo uploads | Manual multipart parsing is ~200 lines of error-prone stream code; multer is the canonical minimal solution |
| `express` | HTTP routing and middleware | Raw `node:http` requires rewriting routing, body-parsing, and static-serving from scratch; cost exceeds benefit for this scope |

---
description: "Task list for Photo Album Organizer feature implementation"
---

# Tasks: Photo Album Organizer

**Input**: Design documents from `specs/001-photo-album-organizer/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/api.md ✅

**Tests**: Included — the project constitution (Principle II) mandates test-first for all public
contracts. Tests are written and confirmed failing before implementation in each phase.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- File paths are relative to the project root

---

## Phase 1: Setup (Project Initialization)

**Purpose**: Initialize the project scaffold, install dependencies, and configure tools.

- [x] T001 Initialize package.json with all dependencies: vite, express, better-sqlite3, multer, vitest, playwright, eslint (`npm init -y` then install)
- [x] T002 Create `vite.config.js` with multi-page entries (`index.html`, `album.html`) and `/api` proxy to `http://localhost:3001`
- [x] T003 [P] Create `.eslintrc.cjs` with ES2022 module rules and no-framework plugins
- [x] T004 [P] Create `playwright.config.js` targeting `http://localhost:5173` with Chromium browser
- [x] T005 [P] Create directory structure: `src/js/`, `src/css/`, `server/routes/`, `data/`, `tests/unit/`, `tests/e2e/`
- [x] T006 [P] Create `index.html` and `album.html` as Vite entry points with correct `<script type="module">` links

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure required before any user story can be implemented.

**⚠ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T007 Create `server/db.js`: initialize SQLite (`better-sqlite3`), apply schema from data-model.md (albums + photos tables, all indexes), export query helper stubs
- [x] T008 Create `server/index.js`: Express app, mount `server/routes/albums.js` and `server/routes/photos.js` under `/api`, serve static `dist/` in production, listen on `PORT` (default 3001)
- [x] T009 [P] Create `src/js/api.js`: fetch wrapper functions for every endpoint in `contracts/api.md` — each function encapsulates URL, method, headers, and error unwrapping
- [x] T010 [P] Create `src/css/base.css`: CSS reset, custom properties (`--color-*`, `--space-*`, `--radius-*`, `--font-*`), body typography, utility classes

**Checkpoint**: Backend starts, returns 404 for unknown routes. Frontend assets served by Vite dev server. Proxy to backend confirmed working.

---

## Phase 3: User Story 1 — Browse Albums on Main Page (Priority: P1) 🎯 MVP

**Goal**: User opens the app and sees all albums grouped by date (month/year) with cover thumbnails and names.

**Independent Test**: Seed the DB with albums across multiple dates → open `http://localhost:5173` → verify date-group headers and album cards render with correct cover images and photo counts.

### Tests for User Story 1 ⚠ Write first — confirm failing before T014

- [x] T011 [P] [US1] Write Vitest unit test for `getAlbumsGrouped()` query helper (albums ordered by date desc, grouped by YYYY-MM) in `tests/unit/db.test.js`
- [x] T012 [P] [US1] Write Playwright E2E test for main page: empty state, date-group headers, album card content (name, cover, photo count) in `tests/e2e/albums.spec.js`

### Implementation for User Story 1

- [x] T013 [US1] Implement `getAlbumsGrouped()` query in `server/db.js` (SELECT with date grouping, cover URL derivation, photo count subquery)
- [x] T014 [US1] Implement `GET /api/albums` route in `server/routes/albums.js` using `getAlbumsGrouped()` — return grouped array per `contracts/api.md`
- [x] T015 [P] [US1] Implement album card grid CSS in `src/css/albums.css`: CSS Grid layout for cards, date-group `<section>` headers, album name + photo count overlay, empty state styling
- [x] T016 [US1] Implement `src/js/main.js`: call `api.getAlbums()`, render date-group sections and album cards into `index.html`, show empty state when no albums returned
- [x] T017 [US1] Add album card click navigation to `album.html?id={albumId}` in `src/js/main.js`

**Checkpoint**: US1 fully functional and testable independently. T011 and T012 tests pass.

---

## Phase 4: User Story 2 — View Photos Inside an Album (Priority: P2)

**Goal**: User opens an album and sees all photos as a CSS Grid of tiles; clicking a tile opens the photo full-size in a lightbox.

**Independent Test**: Open an album that has photos → verify tile grid renders → click tile → verify lightbox appears with full-size image and close button.

### Tests for User Story 2 ⚠ Write first — confirm failing before T022

- [x] T018 [P] [US2] Write Vitest unit tests for `getAlbumById()` and `getPhotosByAlbum()` query helpers in `tests/unit/db.test.js`
- [x] T019 [P] [US2] Write Playwright E2E test for album detail page: tile grid render, lightbox open/close, empty state, broken-image placeholder in `tests/e2e/photos.spec.js`

### Implementation for User Story 2

- [x] T020 [US2] Implement `getAlbumById()` and `getPhotosByAlbum()` query helpers in `server/db.js`
- [x] T021 [US2] Implement `GET /api/albums/:id` route in `server/routes/albums.js` (album + photos array per contract)
- [x] T022 [US2] Implement `GET /api/photos/:id/image` route in `server/routes/photos.js`: stream file from `file_path`, set `Content-Type` from `mime_type`, set `Cache-Control: immutable`; return 404 if file missing
- [x] T023 [P] [US2] Implement photo tile grid CSS in `src/css/tiles.css`: CSS Grid with equal-size tiles, `object-fit: cover` thumbnails, hover effect, broken-image fallback style, lightbox overlay
- [x] T024 [US2] Implement `src/js/album.js`: read `?id=` param, call `api.getAlbum(id)`, render tile grid with `<img src="/api/photos/{id}/image">`, show empty state when `photos.length === 0`
- [x] T025 [US2] Implement lightbox in `src/js/album.js`: on tile click show overlay with full-size `<img>`, Escape key and close button dismiss it, body scroll locked while open
- [x] T026 [US2] Add broken-image `onerror` handler on each tile `<img>` in `src/js/album.js` (swap `src` to placeholder SVG)

**Checkpoint**: US2 fully functional and testable independently. T018 and T019 tests pass.

---

## Phase 5: User Story 3 — Create an Album and Add Photos (Priority: P3)

**Goal**: User creates a new album (name + date), then adds photos from their local device. Photos are saved to `data/photos/{albumId}/` on the server; paths stored in SQLite.

**Independent Test**: Click "New Album" → fill form → submit → album appears on main page. Open album → click "Add Photos" → select 3 images → tiles appear. Select a >50 MB file → error message shown.

### Tests for User Story 3 ⚠ Write first — confirm failing before T031

- [x] T027 [P] [US3] Write Vitest unit tests for `createAlbum()`, `insertPhotos()`, and file-validation logic in `tests/unit/db.test.js` and `tests/unit/routes.test.js`
- [x] T028 [P] [US3] Write Playwright E2E test: create album form flow, add-photos upload flow, file-type rejection, file-size rejection in `tests/e2e/albums.spec.js` and `tests/e2e/photos.spec.js`

### Implementation for User Story 3

- [x] T029 [US3] Implement `createAlbum()` query helper in `server/db.js` (INSERT, return new row with id)
- [x] T030 [US3] Implement `POST /api/albums` route in `server/routes/albums.js`: validate `name` and `date`, call `createAlbum()`, return 201 with album payload per contract
- [x] T031 [US3] Implement `insertPhotos()` query helper in `server/db.js` (bulk INSERT photos rows; set `cover_photo_id` on album if first upload)
- [x] T032 [US3] Implement `POST /api/albums/:id/photos` route in `server/routes/photos.js`: configure `multer` (limits: 50 MB, accepted MIME types), save files to `data/photos/{albumId}/`, call `insertPhotos()`, return 201 per contract
- [x] T033 [US3] Implement "New Album" button and modal form in `src/js/main.js`: name field, date picker, submit calls `api.createAlbum()`, on success prepend card to correct date group (or refresh groups if new date)
- [x] T034 [US3] Implement "Add Photos" button and file picker in `src/js/album.js`: `<input type="file" multiple accept="image/*">`, send as `FormData` to `api.addPhotos(albumId, files)`, on success append new tiles to grid
- [x] T035 [US3] Implement user-facing error display for file rejections (type/size) in `src/js/album.js`: show inline error message below the file picker, auto-dismiss after 5 s

**Checkpoint**: US3 fully functional and testable independently. T027 and T028 tests pass.

---

## Phase 6: User Story 4 — Reorder Albums by Drag and Drop (Priority: P4)

**Goal**: User drags an album card to a new position on the main page. The reordered position persists after page reload.

**Independent Test**: Reorder two albums by dragging → reload page → verify order is preserved. Test touch drag (pointer events). Test Escape cancellation returns album to original position.

### Tests for User Story 4 ⚠ Write first — confirm failing before T040

- [x] T036 [P] [US4] Write Vitest unit test for `reorderAlbums()` (bulk display_order UPDATE in one transaction) in `tests/unit/db.test.js`
- [x] T037 [P] [US4] Write Playwright E2E test for drag-and-drop reorder: drag album card, verify new position, reload and verify persistence, test Escape cancellation in `tests/e2e/albums.spec.js`

### Implementation for User Story 4

- [x] T038 [US4] Implement `reorderAlbums()` query helper in `server/db.js`: accept ordered array of IDs, update `display_order` for each in a single transaction
- [x] T039 [US4] Implement `PATCH /api/albums/reorder` route in `server/routes/albums.js`: validate `orderedIds` array, call `reorderAlbums()`, return `{ data: { updated: N } }` per contract
- [x] T040 [US4] Implement `src/js/dragdrop.js`: unified drag handler using HTML5 DnD events (`dragstart`, `dragover`, `drop`, `dragend`) with Pointer Events fallback for touch; exposes `makeSortable(container, onReorder)` API
- [x] T041 [US4] Wire `makeSortable()` to the album card container in `src/js/main.js`: on `onReorder` callback, extract ordered IDs and call `api.reorderAlbums(orderedIds)`
- [x] T042 [US4] Add drag-feedback CSS to `src/css/albums.css`: dragging card opacity, drop-zone gap placeholder (`:before` insertion), highlight on valid drop target

**Checkpoint**: US4 fully functional and testable independently. T036 and T037 tests pass.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Quality improvements across all user stories.

- [x] T043 [P] Add loading spinner/skeleton for all async operations >300 ms: `api.js` to accept an optional `onLoading` callback; main page and album page pass loading indicator toggle
- [x] T044 [P] Implement progressive tile loading in `src/js/album.js`: use `IntersectionObserver` to lazy-load `<img src>` only when tile enters viewport (avoids loading 500 images at once)
- [x] T045 [P] Add loading skeleton tile CSS to `src/css/tiles.css`: pulsing grey placeholder shown until image loads
- [x] T046 [P] Run ESLint across all source files (`npm run lint`) — fix all warnings to zero
- [x] T047 Run quickstart.md smoke test end-to-end: follow every command in `specs/001-photo-album-organizer/quickstart.md` from a clean state and verify all steps succeed

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 completion — BLOCKS all user stories
- **US1 (Phase 3)**: Depends on Phase 2 — no dependency on US2/US3/US4
- **US2 (Phase 4)**: Depends on Phase 2 — no dependency on US1/US3/US4
- **US3 (Phase 5)**: Depends on Phase 2 — no dependency on US1/US2/US4
- **US4 (Phase 6)**: Depends on Phase 2 — integrates with US1 album cards (US1 MUST be complete)
- **Polish (Phase 7)**: Depends on all user stories being complete

### User Story Dependencies

- **US1 (P1)**: After Phase 2 — fully independent
- **US2 (P2)**: After Phase 2 — fully independent (album.html is a separate page)
- **US3 (P3)**: After Phase 2 — fully independent
- **US4 (P4)**: After Phase 2 AND US1 complete (drag-drop wires into main page album cards)

### Within Each User Story

- Tests MUST be written first and confirmed failing (constitution Principle II)
- Query helpers before route handlers
- Route handlers before frontend fetch calls
- CSS before JS rendering logic (so components have styles when they first appear)
- Core implementation before error/edge-case handling

### Parallel Opportunities

- Phase 1: T003, T004, T005, T006 can all run in parallel
- Phase 2: T009, T010 can run in parallel with T007 and T008
- Within each user story: test tasks marked [P] can run in parallel; CSS tasks marked [P] can run in parallel with DB tasks
- US1, US2, and US3 can be worked in parallel by different developers once Phase 2 completes

---

## Parallel Example: User Story 1

```bash
# All these can run simultaneously (different files):
Task T011: Vitest test for getAlbumsGrouped() in tests/unit/db.test.js
Task T012: Playwright E2E test for main page in tests/e2e/albums.spec.js
Task T015: Album card grid CSS in src/css/albums.css
# Then sequentially:
Task T013: getAlbumsGrouped() query in server/db.js
Task T014: GET /api/albums route in server/routes/albums.js
Task T016: main.js render logic
Task T017: click navigation
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1 (write tests → confirm fail → implement)
4. **STOP and VALIDATE**: `http://localhost:5173` shows album grid. T011 and T012 pass.
5. Demo if ready.

### Incremental Delivery

1. Phase 1 + Phase 2 → Foundation ready
2. Phase 3 (US1) → Browse albums independently testable → Deploy/demo (MVP!)
3. Phase 4 (US2) → View photo tiles independently testable → Deploy/demo
4. Phase 5 (US3) → Create albums + add photos independently testable → Deploy/demo
5. Phase 6 (US4) → Drag-and-drop reorder independently testable → Deploy/demo
6. Phase 7 → Polish → Final release

### Parallel Team Strategy

With multiple developers (after Phase 2 completes):
- Developer A: US1 (main page browse)
- Developer B: US2 (album detail + tiles)
- Developer C: US3 (create + upload)
- Developer D: US4 (drag-drop) — begins once US1 ships

---

## Notes

- `[P]` = different files, no incomplete-task dependencies — safe to run in parallel
- `[USn]` maps each task to a specific user story for traceability
- Tests use in-memory SQLite (Vitest) and a test DB (Playwright) — never the real `data/albums.db`
- Verify tests fail before implementing each story
- `data/` directory is gitignored; create on first server start
- Constitution Principle II requires tests before implementation — do not skip test tasks

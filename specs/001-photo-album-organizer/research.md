# Research: Photo Album Organizer

**Feature**: 001-photo-album-organizer
**Date**: 2026-04-15
**Status**: Complete — all NEEDS CLARIFICATION resolved

---

## 1. Runtime Architecture

**Decision**: Vite frontend + Node.js backend (Express) running locally on the same machine.

**Rationale**: The spec requires reading the local filesystem (photos) and a local SQLite database.
Browser sandboxing prevents direct filesystem access. A lightweight local Node.js server bridges
the gap, giving us full filesystem and SQLite access while keeping the frontend in vanilla HTML/CSS/JS
served by Vite. The server runs only on the developer's or user's local machine — no cloud
involved.

**Alternatives considered**:
- **Electron**: Heavier, requires packaging, out of scope for a web-first Vite setup.
- **SQLite WASM in browser**: No stable write-path to the local filesystem without
  a backend; persisting data across sessions requires complex OPFS setup. Adds
  a non-trivial dependency against the "minimal libraries" constraint.
- **Raw Node http module**: Viable, but Express adds only ~1 extra dependency
  and eliminates hundreds of lines of manual routing boilerplate. Kept.

---

## 2. SQLite Library

**Decision**: `better-sqlite3` (synchronous, native Node.js binding).

**Rationale**: `better-sqlite3` is the de-facto standard for Node.js SQLite. It is synchronous
(no async callback complexity for a single-user local app), has zero runtime dependencies beyond
the native binding, and is actively maintained. Single-user local use means synchronous access
carries no concurrency risk.

**Alternatives considered**:
- `node-sqlite3` (async): More complex API with callbacks/Promises for no gain in
  a single-user context.
- `sql.js` (WASM, in-browser): Requires serializing the whole DB to ArrayBuffer for
  persistence — not appropriate for growing photo libraries.
- `libsql` / Turso: Cloud-native, contradicts the "no upload" requirement.

---

## 3. Image Storage Strategy

**Decision**: Photos are uploaded as multipart form-data to the local Node.js server.
The server saves them under `data/photos/{albumId}/` on the local filesystem. The SQLite
database stores the relative file path. The server serves images at `GET /api/photos/:id/image`.

**Rationale**: "Images are not uploaded anywhere" means no cloud — photos stay on the local
machine. The browser cannot read arbitrary filesystem paths (security sandbox), so the server
acts as a local file manager. This is equivalent to "copying files to a local folder," which
is offline and private by design.

**Alternatives considered**:
- File System Access API (browser-native): Grants browser read access to user-selected
  files but requires the user to re-grant permission every session and cannot write
  to arbitrary locations. Does not survive app restarts.
- Storing base64 in SQLite: Impractical for large images (performance and DB size).

---

## 4. Drag and Drop

**Decision**: HTML5 Drag and Drop API (native browser, zero libraries).

**Rationale**: All modern browsers support the HTML5 DnD API (`draggable`, `dragstart`,
`dragover`, `drop` events). Touch support requires the Pointer Events API as a supplemental
layer (also native, no library). This satisfies both the "minimal libraries" constraint and
the constitution's Principle V (simplicity).

**Touch support approach**: Listen to `pointerdown`, `pointermove`, `pointerup` events as
a fallback for touch devices. A single small module (~80 lines) handles unified pointer/mouse
drag. No library needed.

**Alternatives considered**:
- `Sortable.js`: Feature-rich but contradicts "minimal libraries."
- `interact.js`: Same concern.

---

## 5. Frontend Build

**Decision**: Vite 5.x with vanilla HTML (multi-page app: `index.html` + `album.html`),
vanilla CSS (no preprocessor), vanilla JS (ES modules, no TypeScript).

**Rationale**: Vite natively supports multi-page apps and ES modules. No framework, no
preprocessing, matching the "vanilla" constraint. Vite's dev proxy forwards `/api/*`
requests to the Express backend, enabling seamless local development.

**CSS approach**: CSS custom properties (variables) for theming, CSS Grid for layouts,
CSS transitions for drag feedback. Zero external CSS libraries.

---

## 6. Testing Stack

**Decision**: Vitest (unit tests) + Playwright (E2E).

**Rationale**:
- **Vitest**: Native to the Vite ecosystem, zero-config for ES module projects. Replaces
  Jest without requiring Babel. Used for database query tests and route handler tests.
- **Playwright**: Best-in-class E2E testing for web apps. Tests against the running Vite +
  Express stack, exercising the full user journey including drag-and-drop interactions.

**Alternatives considered**:
- Jest: Requires Babel transform for ES modules — unnecessary complexity with Vite.
- Cypress: Heavier than Playwright; Playwright has better multi-browser support.
- No E2E tests: Ruled out by the constitution's Principle II (contract/integration tests
  mandatory for all public contracts).

---

## 7. Album Ordering Persistence

**Decision**: Each album row carries a `display_order` INTEGER column. Reorder operations
issue a single `PATCH /api/albums/reorder` call with an ordered list of IDs; the server
updates all affected rows in one SQLite transaction.

**Rationale**: Fractional index strategies (e.g., LexoRank) add complexity unjustified for
a single-user local app with at most hundreds of albums. Bulk integer reassignment in a
transaction is instant at this scale.

---

## Summary of Resolved Clarifications

| Topic | Decision |
|-------|----------|
| Runtime | Vite frontend + Express backend (local) |
| SQLite library | better-sqlite3 |
| Image storage | Local filesystem under `data/photos/`, path in DB |
| Drag and drop | HTML5 DnD API + Pointer Events (no libraries) |
| Touch DnD | Pointer Events supplemental layer (~80 lines vanilla JS) |
| CSS | Vanilla CSS with custom properties + Grid |
| Testing | Vitest (unit) + Playwright (E2E) |
| Album ordering | Integer `display_order` column, bulk-update on reorder |

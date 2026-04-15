# Data Model: Photo Album Organizer

**Feature**: 001-photo-album-organizer
**Date**: 2026-04-15

---

## Entity: Album

Represents a named collection of photos associated with a specific date.

### Fields

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Internal identifier |
| `name` | TEXT | NOT NULL, non-empty | Display name of the album |
| `date` | TEXT | NOT NULL, format YYYY-MM-DD | Representative date (e.g., first day of month); determines date-group on main page |
| `cover_photo_id` | INTEGER | REFERENCES photos(id), nullable | ID of the photo used as cover thumbnail; NULL uses first photo |
| `display_order` | INTEGER | NOT NULL, DEFAULT 0 | User-controlled position on the main page; lower = higher on page |
| `created_at` | TEXT | NOT NULL, ISO 8601 | Server timestamp when album was created |

### Validation Rules

- `name` MUST be a non-empty string (max 255 characters).
- `date` MUST be a valid calendar date in `YYYY-MM-DD` format.
- `display_order` values MUST be unique per application-level; resolved by server during
  bulk reorder. Ties broken by `created_at` ascending.
- `cover_photo_id`, when set, MUST reference a photo that belongs to this album.

### State Transitions

```
Created (empty) ──[add first photo]──► Active
Active          ──[remove all photos]─► Empty (album persists, cover_photo_id set to NULL)
```

### Date Grouping Logic

Albums are grouped on the main page by the `YYYY-MM` portion of their `date` field.
The group label is the month name and year (e.g., "March 2026"). Groups are ordered
reverse-chronologically (most recent date first). Within a group, albums follow
`display_order` ascending.

---

## Entity: Photo

Represents a single image file associated with exactly one album.

### Fields

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Internal identifier |
| `album_id` | INTEGER | NOT NULL, REFERENCES albums(id) ON DELETE CASCADE | Owning album |
| `filename` | TEXT | NOT NULL | Server-assigned storage filename (e.g., `1713200000000-photo.jpg`) |
| `file_path` | TEXT | NOT NULL | Relative path from project root (e.g., `data/photos/3/1713200000000-photo.jpg`) |
| `original_name` | TEXT | NOT NULL | Original filename as provided by the user |
| `file_size` | INTEGER | NOT NULL | File size in bytes |
| `mime_type` | TEXT | NOT NULL | MIME type (`image/jpeg`, `image/png`, `image/gif`, `image/webp`) |
| `display_order` | INTEGER | NOT NULL, DEFAULT 0 | Position within the album (upload order by default) |
| `uploaded_at` | TEXT | NOT NULL, ISO 8601 | Server timestamp when photo was added |

### Validation Rules

- `mime_type` MUST be one of: `image/jpeg`, `image/png`, `image/gif`, `image/webp`.
- `file_size` MUST NOT exceed 52,428,800 bytes (50 MB).
- `file_path` MUST point to a file that exists on the local filesystem.
- `original_name` MUST be a non-empty string.
- On album deletion, all associated photos (rows + files) MUST be deleted
  (ON DELETE CASCADE + server-side file cleanup).

---

## SQLite Schema

```sql
CREATE TABLE albums (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  name           TEXT    NOT NULL CHECK(length(trim(name)) > 0),
  date           TEXT    NOT NULL CHECK(date IS strftime('%Y-%m-%d', date)),
  cover_photo_id INTEGER REFERENCES photos(id) ON DELETE SET NULL,
  display_order  INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE photos (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  album_id      INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  filename      TEXT    NOT NULL,
  file_path     TEXT    NOT NULL,
  original_name TEXT    NOT NULL,
  file_size     INTEGER NOT NULL,
  mime_type     TEXT    NOT NULL
                CHECK(mime_type IN ('image/jpeg','image/png','image/gif','image/webp')),
  display_order INTEGER NOT NULL DEFAULT 0,
  uploaded_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX idx_albums_date ON albums(date);
CREATE INDEX idx_albums_display_order ON albums(display_order);
CREATE INDEX idx_photos_album_id ON photos(album_id);
CREATE INDEX idx_photos_display_order ON photos(album_id, display_order);
```

---

## Relationships

```
Album 1 ──────────────────────────────────── * Photo
  (one album contains zero or more photos)

Album.cover_photo_id ──────────────────────── 0..1 Photo
  (optional reference to cover photo, must belong to same album)
```

Nesting is PROHIBITED by design: there is no `parent_album_id` column. Albums are
strictly flat at the application level.

---

## Derived / Computed Values

| Derived Value | How Computed | Used In |
|---------------|-------------|---------|
| Album photo count | `SELECT COUNT(*) FROM photos WHERE album_id = ?` | Album card on main page |
| Album cover URL | `GET /api/photos/{cover_photo_id}/image` (or first photo if NULL) | Album card thumbnail |
| Date group label | `strftime('%B %Y', albums.date)` | Main page section headers |
| Albums grouped by date | `GROUP BY strftime('%Y-%m', date) ORDER BY date DESC` | Main page rendering |

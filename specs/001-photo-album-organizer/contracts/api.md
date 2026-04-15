# API Contracts: Photo Album Organizer

**Base URL**: `http://localhost:3001/api`
**Format**: JSON (request and response bodies) except image endpoints (binary)
**Date format**: ISO 8601 (`YYYY-MM-DDTHH:MM:SSZ` for timestamps, `YYYY-MM-DD` for dates)

---

## Shared Response Shapes

### Success envelope (all non-image endpoints)

```json
{ "data": <payload> }
```

### Error envelope

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description of what went wrong and how to fix it."
  }
}
```

### Error codes

| Code | HTTP status | Meaning |
|------|-------------|---------|
| `NOT_FOUND` | 404 | Resource does not exist |
| `VALIDATION_ERROR` | 422 | Request body failed validation |
| `FILE_TOO_LARGE` | 422 | Uploaded file exceeds 50 MB |
| `UNSUPPORTED_FILE_TYPE` | 422 | File is not an accepted image format |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

---

## Albums

### GET /api/albums

Returns all albums grouped by date, with photo counts and cover photo URLs.

**Response 200**

```json
{
  "data": {
    "groups": [
      {
        "label": "April 2026",
        "yearMonth": "2026-04",
        "albums": [
          {
            "id": 1,
            "name": "Spring Hike",
            "date": "2026-04-10",
            "displayOrder": 0,
            "photoCount": 24,
            "coverUrl": "/api/photos/7/image",
            "createdAt": "2026-04-15T10:00:00Z"
          }
        ]
      }
    ]
  }
}
```

Groups are ordered by `yearMonth` descending (most recent first). Albums within each group
are ordered by `displayOrder` ascending.

---

### POST /api/albums

Creates a new album.

**Request body**

```json
{
  "name": "Spring Hike",
  "date": "2026-04-10"
}
```

**Validation**
- `name`: required, non-empty string, max 255 characters.
- `date`: required, valid `YYYY-MM-DD` date string.

**Response 201**

```json
{
  "data": {
    "id": 1,
    "name": "Spring Hike",
    "date": "2026-04-10",
    "displayOrder": 0,
    "photoCount": 0,
    "coverUrl": null,
    "createdAt": "2026-04-15T10:00:00Z"
  }
}
```

**Error responses**: `VALIDATION_ERROR` (422)

---

### PATCH /api/albums/reorder

Updates the `displayOrder` of multiple albums in a single atomic operation.

**Request body**

```json
{
  "orderedIds": [3, 1, 4, 2]
}
```

`orderedIds` is the complete desired order: position 0 = lowest `displayOrder` value.
All provided IDs must exist. IDs not listed are left untouched.

**Validation**
- `orderedIds`: required, non-empty array of integers, all must reference existing albums.

**Response 200**

```json
{ "data": { "updated": 4 } }
```

**Error responses**: `VALIDATION_ERROR` (422), `NOT_FOUND` (404) if any ID is unknown.

---

### GET /api/albums/:id

Returns a single album with its photos.

**Response 200**

```json
{
  "data": {
    "id": 1,
    "name": "Spring Hike",
    "date": "2026-04-10",
    "displayOrder": 0,
    "photoCount": 2,
    "coverUrl": "/api/photos/7/image",
    "createdAt": "2026-04-15T10:00:00Z",
    "photos": [
      {
        "id": 7,
        "albumId": 1,
        "originalName": "DSC_0001.jpg",
        "mimeType": "image/jpeg",
        "fileSize": 3145728,
        "displayOrder": 0,
        "imageUrl": "/api/photos/7/image",
        "uploadedAt": "2026-04-15T10:05:00Z"
      }
    ]
  }
}
```

Photos are ordered by `displayOrder` ascending.

**Error responses**: `NOT_FOUND` (404)

---

## Photos

### POST /api/albums/:id/photos

Adds one or more photos to an album. Uses `multipart/form-data`.
Photos are stored on the local filesystem; their paths are saved in SQLite.

**Request**: `Content-Type: multipart/form-data`
- Field name: `photos` (multiple files allowed)
- Each file must be `image/jpeg`, `image/png`, `image/gif`, or `image/webp`
- Each file must be ≤ 50 MB

**Response 201**

```json
{
  "data": {
    "added": 3,
    "photos": [
      {
        "id": 8,
        "albumId": 1,
        "originalName": "DSC_0002.jpg",
        "mimeType": "image/jpeg",
        "fileSize": 2097152,
        "displayOrder": 1,
        "imageUrl": "/api/photos/8/image",
        "uploadedAt": "2026-04-15T10:06:00Z"
      }
    ]
  }
}
```

If the album had no cover photo, the first successfully added photo becomes the cover.

**Error responses**: `NOT_FOUND` (404), `FILE_TOO_LARGE` (422), `UNSUPPORTED_FILE_TYPE` (422)

---

### GET /api/photos/:id/image

Streams the original image file from the local filesystem.

**Response 200**
- `Content-Type`: the photo's stored `mime_type`
- `Cache-Control: public, max-age=31536000, immutable`
  (photos are immutable once stored; cache aggressively)
- Body: raw image bytes

**Error responses**: `NOT_FOUND` (404) if photo row or file is missing.

---

## Vite Dev Proxy Configuration

In development, Vite proxies `/api/*` to `http://localhost:3001` so the frontend can call
`/api/albums` without CORS issues.

```js
// vite.config.js
export default {
  server: {
    proxy: {
      '/api': 'http://localhost:3001'
    }
  }
}
```

In production (built assets served by Express), no proxy is needed — Express serves both
the static assets and the API from the same port.

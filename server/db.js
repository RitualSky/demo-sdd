import Database from 'better-sqlite3'
import { existsSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const ROOT = join(__dirname, '..')

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS albums (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    name           TEXT    NOT NULL CHECK(length(trim(name)) > 0),
    date           TEXT    NOT NULL CHECK(date IS strftime('%Y-%m-%d', date)),
    cover_photo_id INTEGER REFERENCES photos(id) ON DELETE SET NULL,
    display_order  INTEGER NOT NULL DEFAULT 0,
    created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS photos (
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

  CREATE INDEX IF NOT EXISTS idx_albums_date ON albums(date);
  CREATE INDEX IF NOT EXISTS idx_albums_display_order ON albums(display_order);
  CREATE INDEX IF NOT EXISTS idx_photos_album_id ON photos(album_id);
  CREATE INDEX IF NOT EXISTS idx_photos_display_order ON photos(album_id, display_order);
`

/**
 * Open (or create) a SQLite database at the given path and apply the schema.
 * Pass ':memory:' for an in-memory database (useful in tests).
 */
export function createDb(dbPath) {
  if (dbPath !== ':memory:') {
    const dir = dirname(dbPath)
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  }
  const db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.exec(SCHEMA)
  return db
}

/**
 * Create all query helpers bound to a specific database instance.
 * This makes each helper independently testable with an in-memory DB.
 */
export function makeQueries(db) {
  // ─── Album queries ──────────────────────────────────────────────────────────

  function getAlbumsGrouped() {
    const albums = db.prepare(`
      SELECT
        a.id,
        a.name,
        a.date,
        a.display_order  AS displayOrder,
        a.created_at     AS createdAt,
        COUNT(p.id)      AS photoCount,
        CASE
          WHEN a.cover_photo_id IS NOT NULL THEN '/api/photos/' || a.cover_photo_id || '/image'
          WHEN MIN(p.id) IS NOT NULL        THEN '/api/photos/' || MIN(p.id) || '/image'
          ELSE NULL
        END AS coverUrl
      FROM albums a
      LEFT JOIN photos p ON p.album_id = a.id
      GROUP BY a.id
      ORDER BY a.date DESC, a.display_order ASC
    `).all()

    const groupMap = new Map()
    for (const album of albums) {
      const yearMonth = album.date.slice(0, 7)
      if (!groupMap.has(yearMonth)) {
        const label = new Date(album.date + 'T12:00:00Z')
          .toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
        groupMap.set(yearMonth, { label, yearMonth, albums: [] })
      }
      groupMap.get(yearMonth).albums.push(album)
    }
    return [...groupMap.values()]
  }

  function getPhotosByAlbum(albumId) {
    return db.prepare(`
      SELECT
        id,
        album_id       AS albumId,
        original_name  AS originalName,
        mime_type      AS mimeType,
        file_size      AS fileSize,
        file_path      AS filePath,
        display_order  AS displayOrder,
        '/api/photos/' || id || '/image' AS imageUrl,
        uploaded_at    AS uploadedAt
      FROM photos
      WHERE album_id = ?
      ORDER BY display_order ASC, id ASC
    `).all(albumId)
  }

  function getAlbumById(id) {
    const album = db.prepare(`
      SELECT
        a.id,
        a.name,
        a.date,
        a.display_order AS displayOrder,
        a.created_at    AS createdAt,
        COUNT(p.id)     AS photoCount,
        CASE
          WHEN a.cover_photo_id IS NOT NULL THEN '/api/photos/' || a.cover_photo_id || '/image'
          WHEN MIN(p.id) IS NOT NULL        THEN '/api/photos/' || MIN(p.id) || '/image'
          ELSE NULL
        END AS coverUrl
      FROM albums a
      LEFT JOIN photos p ON p.album_id = a.id
      WHERE a.id = ?
      GROUP BY a.id
    `).get(id)

    if (!album) return null
    const photos = getPhotosByAlbum(id)
    return { ...album, photos }
  }

  function getPhotoById(id) {
    return db.prepare(`
      SELECT id, album_id AS albumId, filename, file_path AS filePath,
             mime_type AS mimeType, file_size AS fileSize
      FROM photos WHERE id = ?
    `).get(id)
  }

  function createAlbum({ name, date }) {
    const maxOrder = db.prepare(
      'SELECT COALESCE(MAX(display_order), -1) AS m FROM albums'
    ).get().m
    const result = db.prepare(
      'INSERT INTO albums (name, date, display_order) VALUES (?, ?, ?)'
    ).run(name.trim(), date, maxOrder + 1)
    return getAlbumById(result.lastInsertRowid)
  }

  function insertPhotos(albumId, photoRows) {
    const insertPhoto = db.prepare(`
      INSERT INTO photos
        (album_id, filename, file_path, original_name, file_size, mime_type, display_order)
      VALUES
        (@albumId, @filename, @filePath, @originalName, @fileSize, @mimeType, @displayOrder)
    `)
    const maxOrder = db.prepare(
      'SELECT COALESCE(MAX(display_order), -1) AS m FROM photos WHERE album_id = ?'
    ).get(albumId).m
    const album = db.prepare('SELECT cover_photo_id FROM albums WHERE id = ?').get(albumId)

    const runInsert = db.transaction((rows) => {
      const ids = []
      rows.forEach((row, i) => {
        const r = insertPhoto.run({
          albumId,
          filename: row.filename,
          filePath: row.filePath,
          originalName: row.originalName,
          fileSize: row.fileSize,
          mimeType: row.mimeType,
          displayOrder: maxOrder + 1 + i
        })
        ids.push(r.lastInsertRowid)
      })
      if (!album.cover_photo_id) {
        db.prepare('UPDATE albums SET cover_photo_id = ? WHERE id = ?').run(ids[0], albumId)
      }
      return ids
    })

    const ids = runInsert(photoRows)
    return ids.map(id => db.prepare(`
      SELECT id, album_id AS albumId, original_name AS originalName,
             mime_type AS mimeType, file_size AS fileSize, display_order AS displayOrder,
             '/api/photos/' || id || '/image' AS imageUrl, uploaded_at AS uploadedAt
      FROM photos WHERE id = ?
    `).get(id))
  }

  function reorderAlbums(orderedIds) {
    const update = db.prepare('UPDATE albums SET display_order = ? WHERE id = ?')
    db.transaction((ids) => {
      ids.forEach((id, index) => update.run(index, id))
    })(orderedIds)
    return orderedIds.length
  }

  return {
    getAlbumsGrouped,
    getAlbumById,
    getPhotosByAlbum,
    getPhotoById,
    createAlbum,
    insertPhotos,
    reorderAlbums
  }
}

// ─── Application singleton ───────────────────────────────────────────────────
const DB_PATH = process.env.DB_PATH ?? join(ROOT, 'data', 'albums.db')
export const db = createDb(DB_PATH)
export const queries = makeQueries(db)

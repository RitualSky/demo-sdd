import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createDb, makeQueries } from '../../server/db.js'

let db
let q

beforeEach(() => {
  db = createDb(':memory:')
  q = makeQueries(db)
})

afterEach(() => {
  db.close()
})

// ── createAlbum ──────────────────────────────────────────────────────────────

describe('createAlbum', () => {
  it('inserts an album and returns a complete row', () => {
    const album = q.createAlbum({ name: 'Test Album', date: '2026-03-15' })
    expect(album.id).toBeGreaterThan(0)
    expect(album.name).toBe('Test Album')
    expect(album.date).toBe('2026-03-15')
    expect(album.photoCount).toBe(0)
    expect(album.coverUrl).toBeNull()
    expect(album.photos).toEqual([])
  })

  it('trims whitespace from the album name', () => {
    const album = q.createAlbum({ name: '  Padded  ', date: '2026-01-01' })
    expect(album.name).toBe('Padded')
  })

  it('assigns ascending display_order to successive albums', () => {
    const a1 = q.createAlbum({ name: 'A', date: '2026-01-01' })
    const a2 = q.createAlbum({ name: 'B', date: '2026-01-01' })
    expect(a2.displayOrder).toBeGreaterThan(a1.displayOrder)
  })
})

// ── getAlbumsGrouped ─────────────────────────────────────────────────────────

describe('getAlbumsGrouped', () => {
  it('returns an empty array when no albums exist', () => {
    expect(q.getAlbumsGrouped()).toEqual([])
  })

  it('groups albums by year-month', () => {
    q.createAlbum({ name: 'A', date: '2026-03-10' })
    q.createAlbum({ name: 'B', date: '2026-03-20' })
    q.createAlbum({ name: 'C', date: '2026-01-05' })

    const groups = q.getAlbumsGrouped()
    expect(groups).toHaveLength(2)
    expect(groups[0].yearMonth).toBe('2026-03')
    expect(groups[0].albums).toHaveLength(2)
    expect(groups[1].yearMonth).toBe('2026-01')
    expect(groups[1].albums).toHaveLength(1)
  })

  it('orders groups most-recent first', () => {
    q.createAlbum({ name: 'Old', date: '2024-06-01' })
    q.createAlbum({ name: 'New', date: '2026-04-01' })
    const groups = q.getAlbumsGrouped()
    expect(groups[0].yearMonth).toBe('2026-04')
    expect(groups[groups.length - 1].yearMonth).toBe('2024-06')
  })

  it('includes a human-readable label for each group', () => {
    q.createAlbum({ name: 'X', date: '2026-04-15' })
    const [group] = q.getAlbumsGrouped()
    expect(group.label).toContain('2026')
    expect(group.label.toLowerCase()).toContain('april')
  })

  it('orders albums within a group by display_order ascending', () => {
    const a = q.createAlbum({ name: 'First', date: '2026-03-01' })
    const b = q.createAlbum({ name: 'Second', date: '2026-03-01' })
    q.reorderAlbums([b.id, a.id]) // b should come first now
    const groups = q.getAlbumsGrouped()
    expect(groups[0].albums[0].id).toBe(b.id)
  })
})

// ── getAlbumById ─────────────────────────────────────────────────────────────

describe('getAlbumById', () => {
  it('returns null for a non-existent id', () => {
    expect(q.getAlbumById(9999)).toBeNull()
  })

  it('returns the album with an empty photos array when no photos exist', () => {
    const created = q.createAlbum({ name: 'Empty', date: '2026-02-01' })
    const fetched = q.getAlbumById(created.id)
    expect(fetched.name).toBe('Empty')
    expect(fetched.photos).toEqual([])
  })
})

// ── insertPhotos ─────────────────────────────────────────────────────────────

describe('insertPhotos', () => {
  it('inserts photos and returns rows with imageUrl', () => {
    const album = q.createAlbum({ name: 'Pics', date: '2026-04-01' })
    const rows = [
      { filename: 'a.jpg', filePath: 'data/photos/1/a.jpg', originalName: 'a.jpg', fileSize: 1000, mimeType: 'image/jpeg' },
      { filename: 'b.png', filePath: 'data/photos/1/b.png', originalName: 'b.png', fileSize: 2000, mimeType: 'image/png' }
    ]
    const photos = q.insertPhotos(album.id, rows)
    expect(photos).toHaveLength(2)
    expect(photos[0].mimeType).toBe('image/jpeg')
    expect(photos[1].mimeType).toBe('image/png')
    expect(photos[0].imageUrl).toMatch(/^\/api\/photos\/\d+\/image$/)
  })

  it('sets cover_photo_id on the album for the first upload', () => {
    const album = q.createAlbum({ name: 'Cover Test', date: '2026-04-01' })
    expect(q.getAlbumById(album.id).coverUrl).toBeNull()

    q.insertPhotos(album.id, [
      { filename: 'x.jpg', filePath: 'data/photos/1/x.jpg', originalName: 'x.jpg', fileSize: 500, mimeType: 'image/jpeg' }
    ])
    expect(q.getAlbumById(album.id).coverUrl).not.toBeNull()
  })

  it('does not change cover_photo_id on subsequent uploads', () => {
    const album = q.createAlbum({ name: 'Keep Cover', date: '2026-04-01' })
    const [first] = q.insertPhotos(album.id, [
      { filename: 'first.jpg', filePath: 'data/f.jpg', originalName: 'f.jpg', fileSize: 100, mimeType: 'image/jpeg' }
    ])
    q.insertPhotos(album.id, [
      { filename: 'second.jpg', filePath: 'data/s.jpg', originalName: 's.jpg', fileSize: 200, mimeType: 'image/jpeg' }
    ])
    const updated = q.getAlbumById(album.id)
    expect(updated.coverUrl).toContain(String(first.id))
  })

  it('increments display_order for photos in the same album', () => {
    const album = q.createAlbum({ name: 'Order Test', date: '2026-04-01' })
    q.insertPhotos(album.id, [
      { filename: 'a.jpg', filePath: 'data/a.jpg', originalName: 'a.jpg', fileSize: 100, mimeType: 'image/jpeg' }
    ])
    q.insertPhotos(album.id, [
      { filename: 'b.jpg', filePath: 'data/b.jpg', originalName: 'b.jpg', fileSize: 100, mimeType: 'image/jpeg' }
    ])
    const photos = q.getPhotosByAlbum(album.id)
    expect(photos[0].displayOrder).toBeLessThan(photos[1].displayOrder)
  })
})

// ── reorderAlbums ────────────────────────────────────────────────────────────

describe('reorderAlbums', () => {
  it('returns the count of albums whose order was updated', () => {
    const a = q.createAlbum({ name: 'A', date: '2026-01-01' })
    const b = q.createAlbum({ name: 'B', date: '2026-01-01' })
    expect(q.reorderAlbums([b.id, a.id])).toBe(2)
  })

  it('persists the new display_order so albums are returned in updated order', () => {
    const a = q.createAlbum({ name: 'A', date: '2026-01-01' })
    const b = q.createAlbum({ name: 'B', date: '2026-01-01' })
    const c = q.createAlbum({ name: 'C', date: '2026-01-01' })

    q.reorderAlbums([c.id, a.id, b.id])

    const groups = q.getAlbumsGrouped()
    const ids = groups[0].albums.map(al => al.id)
    expect(ids).toEqual([c.id, a.id, b.id])
  })
})

import { Router } from 'express'

/**
 * Create album routes, injected with query helpers.
 * @param {ReturnType<import('../db.js').makeQueries>} queries
 */
export default function makeAlbumRoutes(queries) {
  const router = Router()

  // GET /api/albums
  router.get('/albums', (_req, res) => {
    try {
      const groups = queries.getAlbumsGrouped()
      res.json({ data: { groups } })
    } catch (err) {
      console.error('[GET /albums]', err)
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to load albums. Please refresh the page.' } })
    }
  })

  // POST /api/albums
  router.post('/albums', (req, res) => {
    const { name, date } = req.body ?? {}

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(422).json({
        error: { code: 'VALIDATION_ERROR', message: 'Album name is required and must not be empty.' }
      })
    }
    if (name.trim().length > 255) {
      return res.status(422).json({
        error: { code: 'VALIDATION_ERROR', message: 'Album name must be 255 characters or fewer.' }
      })
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date))) {
      return res.status(422).json({
        error: { code: 'VALIDATION_ERROR', message: 'A valid date in YYYY-MM-DD format is required.' }
      })
    }

    try {
      const album = queries.createAlbum({ name, date })
      res.status(201).json({ data: album })
    } catch (err) {
      console.error('[POST /albums]', err)
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to create album. Please try again.' } })
    }
  })

  // PATCH /api/albums/reorder — must come before /:id to avoid route conflict
  router.patch('/albums/reorder', (req, res) => {
    const { orderedIds } = req.body ?? {}

    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return res.status(422).json({
        error: { code: 'VALIDATION_ERROR', message: 'orderedIds must be a non-empty array of album IDs.' }
      })
    }
    if (!orderedIds.every(id => Number.isInteger(id) && id > 0)) {
      return res.status(422).json({
        error: { code: 'VALIDATION_ERROR', message: 'All orderedIds must be positive integers.' }
      })
    }

    try {
      const updated = queries.reorderAlbums(orderedIds)
      res.json({ data: { updated } })
    } catch (err) {
      console.error('[PATCH /albums/reorder]', err)
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to save new order. Please try again.' } })
    }
  })

  // GET /api/albums/:id
  router.get('/albums/:id', (req, res) => {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id) || id < 1) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Album not found.' } })
    }

    try {
      const album = queries.getAlbumById(id)
      if (!album) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Album not found.' } })
      }
      res.json({ data: album })
    } catch (err) {
      console.error('[GET /albums/:id]', err)
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to load album. Please refresh the page.' } })
    }
  })

  return router
}

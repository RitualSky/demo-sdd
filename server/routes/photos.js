import { Router } from 'express'
import multer from 'multer'
import { join, extname } from 'path'
import { existsSync, mkdirSync, createReadStream, statSync } from 'fs'

const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50 MB
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp'])

/**
 * Create photo routes, injected with query helpers and directory config.
 * @param {ReturnType<import('../db.js').makeQueries>} queries
 * @param {string} photosDir  Absolute path where uploaded images are stored
 * @param {string} root       Project root (used to make file_path relative)
 */
export default function makePhotoRoutes(queries, photosDir, root) {
  const router = Router()

  // Multer storage: saves to photosDir/{albumId}/{timestamp}-{random}{ext}
  const storage = multer.diskStorage({
    destination(req, _file, cb) {
      const dir = join(photosDir, req.params.id)
      if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
      cb(null, dir)
    },
    filename(_req, file, cb) {
      const ext = extname(file.originalname).toLowerCase() || '.jpg'
      cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`)
    }
  })

  const upload = multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter(_req, file, cb) {
      if (ALLOWED_MIMES.has(file.mimetype)) {
        cb(null, true)
      } else {
        // Signal unsupported type via a custom MulterError
        const err = new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname)
        err.code = 'UNSUPPORTED_FILE_TYPE'
        cb(err)
      }
    }
  })

  // POST /api/albums/:id/photos
  router.post('/albums/:id/photos', (req, res) => {
    const albumId = parseInt(req.params.id, 10)
    if (isNaN(albumId) || albumId < 1) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Album not found.' } })
    }

    const album = queries.getAlbumById(albumId)
    if (!album) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Album not found.' } })
    }

    upload.array('photos')(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(422).json({
              error: { code: 'FILE_TOO_LARGE', message: 'One or more files exceed the 50 MB limit. Please choose smaller files.' }
            })
          }
          if (err.code === 'UNSUPPORTED_FILE_TYPE') {
            return res.status(422).json({
              error: { code: 'UNSUPPORTED_FILE_TYPE', message: 'Only JPEG, PNG, GIF, and WebP image files are accepted.' }
            })
          }
        }
        console.error('[POST /albums/:id/photos] upload error', err)
        return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Upload failed. Please try again.' } })
      }

      const files = req.files ?? []
      if (files.length === 0) {
        return res.status(422).json({
          error: { code: 'VALIDATION_ERROR', message: 'No valid image files were provided.' }
        })
      }

      try {
        // Store paths relative to project root (avoids machine-specific absolute paths in DB)
        const photoRows = files.map(f => {
          const relPath = f.path.startsWith(root)
            ? f.path.slice(root.length).replace(/^[\\/]/, '')
            : f.path
          return {
            filename: f.filename,
            filePath: relPath.replace(/\\/g, '/'),
            originalName: f.originalname,
            fileSize: f.size,
            mimeType: f.mimetype
          }
        })

        const photos = queries.insertPhotos(albumId, photoRows)
        res.status(201).json({ data: { added: photos.length, photos } })
      } catch (dbErr) {
        console.error('[POST /albums/:id/photos] db error', dbErr)
        res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to save photo records.' } })
      }
    })
  })

  // GET /api/photos/:id/image
  router.get('/photos/:id/image', (req, res) => {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id) || id < 1) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Photo not found.' } })
    }

    const photo = queries.getPhotoById(id)
    if (!photo) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Photo not found.' } })
    }

    const absPath = join(root, photo.filePath)
    if (!existsSync(absPath)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Photo file not found on disk.' } })
    }

    try {
      const stat = statSync(absPath)
      res.setHeader('Content-Type', photo.mimeType)
      res.setHeader('Content-Length', stat.size)
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      createReadStream(absPath).pipe(res)
    } catch (err) {
      console.error('[GET /photos/:id/image]', err)
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to serve photo.' } })
    }
  })

  return router
}

import express from 'express'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import albumRoutes from './routes/albums.js'
import photoRoutes from './routes/photos.js'
import { queries } from './db.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const ROOT = join(__dirname, '..')

const app = express()
const PORT = Number(process.env.PORT ?? 3001)
const isProd = process.argv.includes('--prod')
const PHOTOS_DIR = process.env.PHOTOS_DIR ?? join(ROOT, 'data', 'photos')

app.use(express.json())

// Mount API routes, injecting the query context
app.use('/api', albumRoutes(queries))
app.use('/api', photoRoutes(queries, PHOTOS_DIR, ROOT))

// Serve built frontend in production mode
if (isProd) {
  const distDir = join(ROOT, 'dist')
  app.use(express.static(distDir))
  app.get('*', (_req, res) => {
    res.sendFile(join(distDir, 'index.html'))
  })
}

app.listen(PORT, () => {
  console.log(`[server] http://localhost:${PORT}`)
})

export { app }

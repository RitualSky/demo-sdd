import * as api from './api.js'

const params = new URLSearchParams(window.location.search)
const albumId = parseInt(params.get('id'), 10)

// DOM refs
const titleEl = document.getElementById('album-title')
const dateEl = document.getElementById('album-date')
const tilesGrid = document.getElementById('tiles-grid')
const emptyState = document.getElementById('empty-state')
const spinner = document.getElementById('loading-spinner')
const lightbox = document.getElementById('lightbox')
const lightboxImg = document.getElementById('lightbox-img')
const addPhotosArea = document.getElementById('add-photos-area')
const fileInput = document.getElementById('file-input')
const uploadError = document.getElementById('upload-error')

// ── Helpers ──────────────────────────────────────────────────────────────────

function escHtml(str) {
  return String(str).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  )
}

function formatDate(dateStr) {
  return new Date(dateStr + 'T12:00:00Z').toLocaleString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  })
}

function showLoading(visible) {
  spinner.style.display = visible ? 'flex' : 'none'
}

// ── Navigation ────────────────────────────────────────────────────────────────

document.getElementById('btn-back').addEventListener('click', () => {
  window.location.href = '/'
})

// ── Load album ────────────────────────────────────────────────────────────────

async function loadAlbum() {
  if (isNaN(albumId) || albumId < 1) {
    window.location.href = '/'
    return
  }

  showLoading(true)
  try {
    const album = await api.getAlbum(albumId)
    titleEl.textContent = album.name
    document.title = album.name
    dateEl.textContent = formatDate(album.date)
    renderTiles(album.photos)
  } catch (err) {
    showLoading(false)
    emptyState.classList.remove('hidden')
    emptyState.innerHTML = `<p class="error-msg">${escHtml(err.message)}</p>`
  }
}

// ── Tile rendering ────────────────────────────────────────────────────────────

function renderTiles(photos) {
  showLoading(false)

  if (photos.length === 0) {
    tilesGrid.style.display = 'none'
    emptyState.classList.remove('hidden')
    return
  }

  emptyState.classList.add('hidden')
  tilesGrid.style.display = 'grid'

  for (const photo of photos) {
    tilesGrid.appendChild(createTile(photo))
  }

  initLazyLoad()
}

function createTile(photo) {
  const tile = document.createElement('div')
  tile.className = 'photo-tile'
  tile.dataset.id = photo.id

  const img = document.createElement('img')
  // Use data-src for lazy loading; src is set by IntersectionObserver
  img.dataset.src = photo.imageUrl
  img.alt = photo.originalName

  img.addEventListener('load', () => img.classList.add('loaded'))
  img.addEventListener('error', () => {
    tile.innerHTML = '<div class="broken" aria-label="Image unavailable">🖼</div>'
  })

  tile.appendChild(img)
  tile.addEventListener('click', () => openLightbox(photo.imageUrl, photo.originalName))
  return tile
}

// ── Lazy loading ──────────────────────────────────────────────────────────────

let lazyObserver = null

function initLazyLoad() {
  if (lazyObserver) lazyObserver.disconnect()

  lazyObserver = new IntersectionObserver((entries, obs) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const img = entry.target
      img.src = img.dataset.src
      delete img.dataset.src
      obs.unobserve(img)
    }
  }, { rootMargin: '300px' }) // preload 300px before the tile enters viewport

  for (const img of tilesGrid.querySelectorAll('img[data-src]')) {
    lazyObserver.observe(img)
  }
}

// ── Lightbox ──────────────────────────────────────────────────────────────────

function openLightbox(src, alt) {
  lightboxImg.src = src
  lightboxImg.alt = alt
  lightbox.classList.remove('hidden')
  document.body.style.overflow = 'hidden'
  document.getElementById('lightbox-close').focus()
}

function closeLightbox() {
  lightbox.classList.add('hidden')
  lightboxImg.src = ''
  lightboxImg.alt = ''
  document.body.style.overflow = ''
}

document.getElementById('lightbox-close').addEventListener('click', closeLightbox)

lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox) closeLightbox()
})

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !lightbox.classList.contains('hidden')) closeLightbox()
})

// ── Add Photos ────────────────────────────────────────────────────────────────

const btnAddPhotos = document.getElementById('btn-add-photos')
const btnPickFiles = document.getElementById('btn-pick-files')

btnAddPhotos.addEventListener('click', () => {
  const isOpen = !addPhotosArea.classList.contains('hidden')
  addPhotosArea.classList.toggle('hidden', isOpen)
  if (!isOpen) btnPickFiles.focus()
})

btnPickFiles.addEventListener('click', () => {
  fileInput.click()
})

fileInput.addEventListener('change', async () => {
  const files = Array.from(fileInput.files ?? [])
  if (files.length === 0) return

  uploadError.innerHTML = ''
  btnPickFiles.disabled = true
  btnPickFiles.textContent = `Uploading ${files.length} file${files.length > 1 ? 's' : ''}…`

  try {
    const result = await api.addPhotos(albumId, files)

    // If the grid was showing empty state, switch to grid view
    if (!emptyState.classList.contains('hidden')) {
      emptyState.classList.add('hidden')
      tilesGrid.style.display = 'grid'
    }

    for (const photo of result.photos) {
      tilesGrid.appendChild(createTile(photo))
    }
    initLazyLoad()

    // Close panel and reset input
    addPhotosArea.classList.add('hidden')
    fileInput.value = ''
  } catch (err) {
    uploadError.innerHTML = `<p class="error-msg">${escHtml(err.message)}</p>`
    // Auto-dismiss error after 5 s
    setTimeout(() => { uploadError.innerHTML = '' }, 5000)
    fileInput.value = ''
  } finally {
    btnPickFiles.disabled = false
    btnPickFiles.textContent = 'Choose Files'
  }
})

// ── Boot ──────────────────────────────────────────────────────────────────────

loadAlbum()

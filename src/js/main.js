import * as api from './api.js'
import { makeSortable } from './dragdrop.js'

const container = document.getElementById('albums-container')
const spinner = document.getElementById('loading-spinner')
const modalBackdrop = document.getElementById('modal-backdrop')
const newAlbumForm = document.getElementById('new-album-form')
const formError = document.getElementById('form-error')

// ── Helpers ──────────────────────────────────────────────────────────────────

function escHtml(str) {
  return String(str).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  )
}

function formatDate(dateStr) {
  return new Date(dateStr + 'T12:00:00Z').toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  })
}

// ── Rendering ─────────────────────────────────────────────────────────────────

function showLoading(visible) {
  spinner.style.display = visible ? 'flex' : 'none'
}

function renderAlbums(groups) {
  showLoading(false)

  if (groups.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <p>No albums yet</p>
        <p class="empty-hint">Create your first album with the button above.</p>
      </div>`
    return
  }

  // Clear everything except the spinner (we need it for future refreshes)
  for (const child of [...container.children]) {
    if (child !== spinner) child.remove()
  }

  for (const group of groups) {
    const section = createGroupSection(group)
    container.appendChild(section)

    const grid = section.querySelector('.albums-grid')
    makeSortable(grid, async (orderedIds) => {
      try {
        await api.reorderAlbums(orderedIds)
      } catch (err) {
        console.error('Reorder failed:', err.message)
      }
    })
  }
}

function createGroupSection(group) {
  const section = document.createElement('section')
  section.className = 'date-group'
  section.dataset.yearMonth = group.yearMonth

  const header = document.createElement('h2')
  header.className = 'date-group-header'
  header.textContent = group.label
  section.appendChild(header)

  const grid = document.createElement('div')
  grid.className = 'albums-grid'
  for (const album of group.albums) {
    grid.appendChild(createAlbumCard(album))
  }
  section.appendChild(grid)
  return section
}

function createAlbumCard(album) {
  const card = document.createElement('article')
  card.className = 'album-card'
  card.dataset.id = album.id
  card.draggable = true
  card.setAttribute('role', 'button')
  card.setAttribute('tabindex', '0')
  card.setAttribute('aria-label', `${album.name}, ${album.photoCount} photos`)

  const coverHtml = album.coverUrl
    ? `<img src="${escHtml(album.coverUrl)}" alt="" loading="lazy"
           onerror="this.parentElement.innerHTML='<span class=\\'no-cover\\' aria-hidden=\\'true\\'>🖼</span>'">`
    : '<span class="no-cover" aria-hidden="true">🖼</span>'

  card.innerHTML = `
    <div class="album-card-cover">${coverHtml}</div>
    <div class="album-card-info">
      <p class="album-card-name">${escHtml(album.name)}</p>
      <p class="album-card-meta">${album.photoCount} photo${album.photoCount !== 1 ? 's' : ''} &middot; ${escHtml(formatDate(album.date))}</p>
    </div>`

  const navigate = () => { window.location.href = `/album.html?id=${album.id}` }
  card.addEventListener('click', navigate)
  card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') navigate() })

  return card
}

// ── New Album Modal ───────────────────────────────────────────────────────────

document.getElementById('btn-new-album').addEventListener('click', openModal)
document.getElementById('btn-cancel').addEventListener('click', closeModal)

modalBackdrop.addEventListener('click', (e) => {
  if (e.target === modalBackdrop) closeModal()
})

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) closeModal()
})

function openModal() {
  modalBackdrop.classList.remove('hidden')
  document.getElementById('album-name').focus()
}

function closeModal() {
  modalBackdrop.classList.add('hidden')
  newAlbumForm.reset()
  formError.innerHTML = ''
}

newAlbumForm.addEventListener('submit', async (e) => {
  e.preventDefault()
  formError.innerHTML = ''

  const name = document.getElementById('album-name').value.trim()
  const date = document.getElementById('album-date').value

  if (!name) {
    formError.innerHTML = '<p class="error-msg">Album name is required.</p>'
    return
  }
  if (!date) {
    formError.innerHTML = '<p class="error-msg">Please select a date.</p>'
    return
  }

  const submitBtn = newAlbumForm.querySelector('[type="submit"]')
  submitBtn.disabled = true
  submitBtn.textContent = 'Creating…'

  try {
    await api.createAlbum(name, date)
    closeModal()
    await loadAlbums()
  } catch (err) {
    formError.innerHTML = `<p class="error-msg">${escHtml(err.message)}</p>`
  } finally {
    submitBtn.disabled = false
    submitBtn.textContent = 'Create Album'
  }
})

// ── Initial load ──────────────────────────────────────────────────────────────

async function loadAlbums() {
  showLoading(true)
  try {
    const { groups } = await api.getAlbums()
    renderAlbums(groups)
  } catch (err) {
    showLoading(false)
    container.innerHTML = `
      <div class="empty-state">
        <p class="error-msg">${escHtml(err.message)}</p>
      </div>`
  }
}

loadAlbums()

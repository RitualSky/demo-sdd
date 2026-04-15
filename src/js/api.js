/**
 * API client — fetch wrappers for every endpoint in contracts/api.md.
 *
 * All functions return response.data on success.
 * On failure they throw an Error with a user-facing .message
 * and optional .code (from the error envelope).
 */

const BASE = '/api'

/** Internal: execute a fetch, unwrap the JSON envelope, handle errors. */
async function request(method, path, body, onLoading) {
  let loadingTimer

  if (onLoading) {
    // Show loading state only after 300 ms (constitution Principle III)
    loadingTimer = setTimeout(() => onLoading(true), 300)
  }

  try {
    const opts = { method, headers: {} }

    if (body instanceof FormData) {
      // Let browser set Content-Type + boundary automatically
      opts.body = body
    } else if (body !== null && body !== undefined) {
      opts.headers['Content-Type'] = 'application/json'
      opts.body = JSON.stringify(body)
    }

    const res = await fetch(BASE + path, opts)
    const json = await res.json()

    if (!res.ok) {
      const msg = json?.error?.message ?? `Request failed (${res.status}). Please try again.`
      const err = new Error(msg)
      err.code = json?.error?.code
      err.status = res.status
      throw err
    }

    return json.data
  } finally {
    clearTimeout(loadingTimer)
    if (onLoading) onLoading(false)
  }
}

// ── Album endpoints ───────────────────────────────────────────────────────────

/** GET /api/albums → { groups: [{label, yearMonth, albums: [...]}] } */
export const getAlbums = (onLoading) =>
  request('GET', '/albums', null, onLoading)

/** POST /api/albums → album object */
export const createAlbum = (name, date, onLoading) =>
  request('POST', '/albums', { name, date }, onLoading)

/** PATCH /api/albums/reorder → { updated: N } */
export const reorderAlbums = (orderedIds, onLoading) =>
  request('PATCH', '/albums/reorder', { orderedIds }, onLoading)

/** GET /api/albums/:id → album object with photos array */
export const getAlbum = (id, onLoading) =>
  request('GET', `/albums/${id}`, null, onLoading)

// ── Photo endpoints ───────────────────────────────────────────────────────────

/**
 * POST /api/albums/:id/photos (multipart) → { added: N, photos: [...] }
 * @param {number} albumId
 * @param {File[]} files
 */
export const addPhotos = (albumId, files, onLoading) => {
  const fd = new FormData()
  for (const file of files) fd.append('photos', file)
  return request('POST', `/albums/${albumId}/photos`, fd, onLoading)
}

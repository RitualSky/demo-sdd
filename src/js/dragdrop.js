/**
 * makeSortable — drag-and-drop reordering for album cards.
 *
 * Uses the HTML5 Drag and Drop API for mouse interactions and Pointer Events
 * for touch devices. No external libraries.
 *
 * @param {HTMLElement} container  Element whose direct .album-card children are sortable
 * @param {function(number[]): void} onReorder  Called with the new ordered array of IDs
 */
export function makeSortable(container, onReorder) {
  // ── HTML5 DnD (mouse) ────────────────────────────────────────────────────────

  let draggingEl = null
  let originIndex = null

  function getCards() {
    return [...container.querySelectorAll('.album-card')]
  }

  function getOrderedIds() {
    return getCards().map(c => Number(c.dataset.id))
  }

  container.addEventListener('dragstart', (e) => {
    const card = e.target.closest('.album-card')
    if (!card) return
    draggingEl = card
    originIndex = getCards().indexOf(card)
    card.classList.add('dragging')
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', card.dataset.id) // required for Firefox
  })

  container.addEventListener('dragover', (e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (!draggingEl) return

    const target = e.target.closest('.album-card')
    if (!target || target === draggingEl) return

    const cards = getCards()
    const targetIdx = cards.indexOf(target)
    const draggingIdx = cards.indexOf(draggingEl)

    if (targetIdx > draggingIdx) {
      target.after(draggingEl)
    } else {
      target.before(draggingEl)
    }
  })

  container.addEventListener('dragenter', (e) => {
    const target = e.target.closest('.album-card')
    if (target && target !== draggingEl) target.classList.add('drag-over')
  })

  container.addEventListener('dragleave', (e) => {
    const target = e.target.closest('.album-card')
    if (target) target.classList.remove('drag-over')
  })

  container.addEventListener('drop', (e) => {
    e.preventDefault()
    container.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'))
  })

  container.addEventListener('dragend', () => {
    if (!draggingEl) return
    draggingEl.classList.remove('dragging')
    container.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'))
    const ids = getOrderedIds()
    draggingEl = null
    originIndex = null
    onReorder(ids)
  })

  // Cancel on Escape: restore the card to its original DOM position
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !draggingEl) return
    e.preventDefault()
    const cards = getCards().filter(c => c !== draggingEl)
    if (originIndex !== null && originIndex < cards.length) {
      cards[originIndex].before(draggingEl)
    } else {
      container.appendChild(draggingEl)
    }
    draggingEl.classList.remove('dragging')
    draggingEl = null
    originIndex = null
    // Do NOT call onReorder — cancelled
  })

  // ── Pointer Events (touch) ────────────────────────────────────────────────────

  let pDragging = null
  let pOriginIdx = null
  let pClone = null
  let pStartX = 0
  let pStartY = 0
  let pActive = false

  container.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return // handled by HTML5 DnD above
    const card = e.target.closest('.album-card')
    if (!card) return
    pDragging = card
    pOriginIdx = getCards().indexOf(card)
    pStartX = e.clientX
    pStartY = e.clientY
    pActive = false
  })

  container.addEventListener('pointermove', (e) => {
    if (!pDragging || e.pointerType === 'mouse') return
    const dist = Math.hypot(e.clientX - pStartX, e.clientY - pStartY)
    if (!pActive && dist < 10) return

    if (!pActive) {
      pActive = true
      pDragging.classList.add('dragging')
      pClone = pDragging.cloneNode(true)
      pClone.style.cssText = [
        'position:fixed',
        'pointer-events:none',
        'z-index:9999',
        'opacity:0.8',
        `width:${pDragging.offsetWidth}px`,
        `height:${pDragging.offsetHeight}px`,
        'transition:none'
      ].join(';')
      document.body.appendChild(pClone)
    }

    const w = pDragging.offsetWidth
    const h = pDragging.offsetHeight
    pClone.style.left = `${e.clientX - w / 2}px`
    pClone.style.top = `${e.clientY - h / 2}px`

    // Find card under finger
    pClone.style.display = 'none'
    const el = document.elementFromPoint(e.clientX, e.clientY)
    pClone.style.display = ''
    if (!el) return

    const target = el.closest('.album-card')
    if (!target || target === pDragging) return

    const cards = getCards()
    const tIdx = cards.indexOf(target)
    const dIdx = cards.indexOf(pDragging)
    if (tIdx > dIdx) target.after(pDragging)
    else target.before(pDragging)
  })

  function endTouch(cancelled) {
    if (!pDragging) return
    if (cancelled && pOriginIdx !== null) {
      const cards = getCards().filter(c => c !== pDragging)
      const ref = cards[pOriginIdx]
      if (ref) ref.before(pDragging)
      else container.appendChild(pDragging)
    }
    pDragging.classList.remove('dragging')
    pClone?.remove()
    const didDrag = pActive && !cancelled
    const ids = getOrderedIds()
    pDragging = null; pClone = null; pActive = false; pOriginIdx = null
    if (didDrag) onReorder(ids)
  }

  container.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') endTouch(false)
  })
  container.addEventListener('pointercancel', (e) => {
    if (e.pointerType !== 'mouse') endTouch(true)
  })
}

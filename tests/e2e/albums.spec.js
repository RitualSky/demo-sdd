import { test, expect } from '@playwright/test'

// ── US1: Browse albums on main page ──────────────────────────────────────────

test.describe('US1 — Browse albums on main page', () => {
  test('shows empty state when no albums exist', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.empty-state')).toBeVisible()
    await expect(page.locator('.empty-state')).toContainText('No albums yet')
  })

  test('displays the New Album button', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('#btn-new-album')).toBeVisible()
  })

  test('renders date-grouped album cards after creation', async ({ page }) => {
    await page.goto('/')

    // Create an album via the UI
    await page.click('#btn-new-album')
    await page.fill('#album-name', 'Spring Hike')
    await page.fill('#album-date', '2026-04-10')
    await page.click('button[type="submit"]')

    // Modal closes and album card appears
    await expect(page.locator('.modal-backdrop')).toHaveClass(/hidden/)
    await expect(page.locator('.album-card')).toBeVisible()
    await expect(page.locator('.album-card-name')).toContainText('Spring Hike')
  })

  test('groups albums under a date header', async ({ page }) => {
    await page.goto('/')

    // Create two albums in the same month
    for (const name of ['Album A', 'Album B']) {
      await page.click('#btn-new-album')
      await page.fill('#album-name', name)
      await page.fill('#album-date', '2026-03-15')
      await page.click('button[type="submit"]')
      await expect(page.locator('.modal-backdrop')).toHaveClass(/hidden/)
    }

    // Both should appear under the same date-group section
    const header = page.locator('.date-group-header')
    await expect(header).toContainText('2026')
    const cards = page.locator('.album-card')
    await expect(cards).toHaveCount(2)
  })

  test('navigates to album detail on card click', async ({ page }) => {
    await page.goto('/')
    await page.click('#btn-new-album')
    await page.fill('#album-name', 'Click Test')
    await page.fill('#album-date', '2026-04-01')
    await page.click('button[type="submit"]')
    await expect(page.locator('.album-card')).toBeVisible()

    await page.click('.album-card')
    await expect(page).toHaveURL(/album\.html\?id=\d+/)
  })
})

// ── US3: Create album form ────────────────────────────────────────────────────

test.describe('US3 — Create album form', () => {
  test('modal opens and closes', async ({ page }) => {
    await page.goto('/')
    await page.click('#btn-new-album')
    await expect(page.locator('.modal-backdrop')).not.toHaveClass(/hidden/)
    await page.click('#btn-cancel')
    await expect(page.locator('.modal-backdrop')).toHaveClass(/hidden/)
  })

  test('shows validation error when name is empty', async ({ page }) => {
    await page.goto('/')
    await page.click('#btn-new-album')
    await page.fill('#album-date', '2026-04-01')
    await page.click('button[type="submit"]')
    await expect(page.locator('#form-error .error-msg')).toBeVisible()
  })

  test('closes modal on Escape key', async ({ page }) => {
    await page.goto('/')
    await page.click('#btn-new-album')
    await page.keyboard.press('Escape')
    await expect(page.locator('.modal-backdrop')).toHaveClass(/hidden/)
  })
})

// ── US4: Drag-and-drop reorder ────────────────────────────────────────────────

test.describe('US4 — Drag-and-drop album reorder', () => {
  test('albums grid is present for drag interaction', async ({ page }) => {
    await page.goto('/')

    // Create two albums
    for (const [name, date] of [['First', '2026-04-01'], ['Second', '2026-04-02']]) {
      await page.click('#btn-new-album')
      await page.fill('#album-name', name)
      await page.fill('#album-date', date)
      await page.click('button[type="submit"]')
      await expect(page.locator('.modal-backdrop')).toHaveClass(/hidden/)
    }

    await expect(page.locator('.albums-grid')).toBeVisible()
    await expect(page.locator('.album-card')).toHaveCount(2)
    await expect(page.locator('.album-card[draggable="true"]')).toHaveCount(2)
  })

  test('persists order after reload', async ({ page, request }) => {
    await page.goto('/')

    // Create two albums
    for (const [name, date] of [['Alpha', '2026-02-01'], ['Beta', '2026-02-01']]) {
      await page.click('#btn-new-album')
      await page.fill('#album-name', name)
      await page.fill('#album-date', date)
      await page.click('button[type="submit"]')
      await expect(page.locator('.modal-backdrop')).toHaveClass(/hidden/)
    }

    // Get current IDs in DOM order
    const cards = page.locator('.album-card')
    const id0 = await cards.nth(0).getAttribute('data-id')
    const id1 = await cards.nth(1).getAttribute('data-id')

    // Call reorder API directly to swap order
    await request.patch('http://localhost:3001/api/albums/reorder', {
      data: { orderedIds: [Number(id1), Number(id0)] }
    })

    // Reload and verify new order is persisted
    await page.reload()
    await page.waitForSelector('.album-card')
    const newId0 = await page.locator('.album-card').nth(0).getAttribute('data-id')
    expect(newId0).toBe(id1)
  })
})

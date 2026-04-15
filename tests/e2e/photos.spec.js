import { test, expect } from '@playwright/test'
import { join } from 'path'
import { writeFileSync, mkdirSync, existsSync } from 'fs'

// Create a minimal valid JPEG for upload tests
const FIXTURE_DIR = join(process.cwd(), 'tests', 'fixtures')
const JPEG_PATH = join(FIXTURE_DIR, 'test.jpg')
const PNG_PATH = join(FIXTURE_DIR, 'test.png')
const TXT_PATH = join(FIXTURE_DIR, 'test.txt')

// Minimal 1×1 JPEG
const MINIMAL_JPEG = Buffer.from(
  'ffd8ffe000104a46494600010100000100010000ffdb004300080606070605080707070909080a0c140d0c0b0b0c1912130f141d1a1f1e1d1a1c1c20242e2720222c231c1c2837292c30313434341f27393d38323c2e333432ffdb0043010909090c0b0c180d0d1832211c213232323232323232323232323232323232323232323232323232323232323232323232323232323232323232323232323232ffc0001108000100010301110002110103110111003ffd9',
  'hex'
)

// Minimal 1×1 PNG
const MINIMAL_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108020000009001 2e0000000c4944415478016360f8cfc00000000200017da5b60a0000000049454e44ae426082',
  'hex'
)

test.beforeAll(() => {
  if (!existsSync(FIXTURE_DIR)) mkdirSync(FIXTURE_DIR, { recursive: true })
  writeFileSync(JPEG_PATH, MINIMAL_JPEG)
  writeFileSync(PNG_PATH, MINIMAL_PNG)
  writeFileSync(TXT_PATH, 'not an image')
})

async function createTestAlbum(page) {
  await page.goto('/')
  await page.click('#btn-new-album')
  await page.fill('#album-name', 'Photo Test Album')
  await page.fill('#album-date', '2026-04-15')
  await page.click('button[type="submit"]')
  await expect(page.locator('.modal-backdrop')).toHaveClass(/hidden/)
  await page.click('.album-card')
  await expect(page).toHaveURL(/album\.html\?id=\d+/)
}

// ── US2: View photos inside an album ─────────────────────────────────────────

test.describe('US2 — View photos inside an album', () => {
  test('shows empty state when album has no photos', async ({ page }) => {
    await createTestAlbum(page)
    await expect(page.locator('#empty-state')).toBeVisible()
    await expect(page.locator('#empty-state')).toContainText('No photos yet')
  })

  test('displays album name and date in the header', async ({ page }) => {
    await createTestAlbum(page)
    await expect(page.locator('#album-title')).toContainText('Photo Test Album')
    await expect(page.locator('#album-date')).not.toBeEmpty()
  })

  test('renders tile grid after adding photos', async ({ page }) => {
    await createTestAlbum(page)

    // Upload a photo
    await page.click('#btn-add-photos')
    await page.setInputFiles('#file-input', JPEG_PATH)
    await page.waitForSelector('.photo-tile')

    await expect(page.locator('.tiles-grid')).toBeVisible()
    await expect(page.locator('.photo-tile')).toHaveCount(1)
  })

  test('opens lightbox on tile click', async ({ page }) => {
    await createTestAlbum(page)

    await page.click('#btn-add-photos')
    await page.setInputFiles('#file-input', JPEG_PATH)
    await page.waitForSelector('.photo-tile')

    await page.click('.photo-tile')
    await expect(page.locator('#lightbox')).not.toHaveClass(/hidden/)
    await expect(page.locator('#lightbox-img')).toHaveAttribute('src', /\/api\/photos\/\d+\/image/)
  })

  test('closes lightbox on close button click', async ({ page }) => {
    await createTestAlbum(page)

    await page.click('#btn-add-photos')
    await page.setInputFiles('#file-input', JPEG_PATH)
    await page.waitForSelector('.photo-tile')
    await page.click('.photo-tile')
    await expect(page.locator('#lightbox')).not.toHaveClass(/hidden/)

    await page.click('#lightbox-close')
    await expect(page.locator('#lightbox')).toHaveClass(/hidden/)
  })

  test('closes lightbox on Escape key', async ({ page }) => {
    await createTestAlbum(page)

    await page.click('#btn-add-photos')
    await page.setInputFiles('#file-input', JPEG_PATH)
    await page.waitForSelector('.photo-tile')
    await page.click('.photo-tile')

    await page.keyboard.press('Escape')
    await expect(page.locator('#lightbox')).toHaveClass(/hidden/)
  })

  test('Back button returns to main page', async ({ page }) => {
    await createTestAlbum(page)
    await page.click('#btn-back')
    await expect(page).toHaveURL('/')
  })
})

// ── US3: Add photos to album ──────────────────────────────────────────────────

test.describe('US3 — Add photos to album', () => {
  test('rejects non-image files with an error message', async ({ page }) => {
    await createTestAlbum(page)
    await page.click('#btn-add-photos')
    await page.setInputFiles('#file-input', TXT_PATH)
    await expect(page.locator('#upload-error .error-msg')).toBeVisible()
    await expect(page.locator('#upload-error')).toContainText(/JPEG|PNG|GIF|WebP/i)
  })

  test('accepts PNG files', async ({ page }) => {
    await createTestAlbum(page)
    await page.click('#btn-add-photos')
    await page.setInputFiles('#file-input', PNG_PATH)
    await page.waitForSelector('.photo-tile')
    await expect(page.locator('.photo-tile')).toHaveCount(1)
  })

  test('hides add-photos area after successful upload', async ({ page }) => {
    await createTestAlbum(page)
    await page.click('#btn-add-photos')
    await page.setInputFiles('#file-input', JPEG_PATH)
    await page.waitForSelector('.photo-tile')
    await expect(page.locator('#add-photos-area')).toHaveClass(/hidden/)
  })
})

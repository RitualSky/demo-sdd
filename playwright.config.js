import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ],
  webServer: [
    {
      command: 'node server/index.js',
      port: 3001,
      reuseExistingServer: false,
      env: {
        DB_PATH: './data/test.db',
        PHOTOS_DIR: './data/test-photos'
      }
    },
    {
      command: 'vite --port 5173',
      port: 5173,
      reuseExistingServer: false
    }
  ]
})

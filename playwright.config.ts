// Browser tests run against the production build (npm run build) served by
// `vite preview`, or against a deployed site when E2E_BASE_URL is set.
// Against a live site, keep to two workers.
import { defineConfig, devices } from '@playwright/test'

const live = process.env.E2E_BASE_URL
const executablePath = process.env.PW_CHROMIUM_PATH || undefined
const PORT = 4174

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: live ? 2 : undefined,
  retries: live || process.env.CI ? 1 : 0,
  reporter: [['list']],
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: live ?? `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: live
    ? undefined
    : {
        command: `npx vite preview --port ${PORT} --strictPort --host 127.0.0.1 --bypass-lock`,
        url: `http://127.0.0.1:${PORT}`,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
})

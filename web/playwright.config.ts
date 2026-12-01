import { defineConfig } from '@playwright/test'
import { chromiumPath } from './scripts/browser.mjs'

// The website's tests run against the production build in web/public/ (`pnpm web:build`), served the way GitHub
// Pages serves it, under /Subjective/. `pnpm test:web` at the root builds everything and runs them.
// SUB_BROWSER_CHANNEL=chrome uses the installed Chrome, like the rest of the repo's tests.
const channel = process.env.SUB_BROWSER_CHANNEL
const executablePath = channel ? undefined : chromiumPath()

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  use: {
    baseURL: 'http://127.0.0.1:4180/Subjective/',
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  projects: [{ name: 'chromium', use: { channel } }],
  // SUB_WEB_PUBLIC=<folder> tests a build made elsewhere (`hugo --destination <folder>`)
  webServer: {
    command: 'node scripts/serve.mjs --port 4180',
    url: 'http://127.0.0.1:4180/Subjective/',
    reuseExistingServer: !process.env.CI,
  },
})

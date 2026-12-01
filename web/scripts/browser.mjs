// A headless Chromium for the image scripts (make-images.mjs) and the site tests: Playwright's own browser when it
// is installed, else any Chromium Playwright downloaded before, else the Chrome on this machine. SUB_CHROMIUM=<path>
// picks one explicitly.
import { existsSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'

const require = createRequire(new URL('../../package.json', import.meta.url))
const { chromium } = require('@playwright/test')

/** Every Chromium build Playwright has downloaded on this machine, newest first */
function downloadedChromiums() {
  const roots = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'ms-playwright'),
    join(homedir(), '.cache', 'ms-playwright'),
    join(homedir(), 'Library', 'Caches', 'ms-playwright'),
  ].filter((p) => p && existsSync(p))
  const found = []
  for (const root of roots) {
    for (const dir of readdirSync(root).filter((d) => /^chromium(_headless_shell)?-\d+$/.test(d)).sort().reverse()) {
      for (const exe of [
        'chrome-headless-shell-win64/chrome-headless-shell.exe',
        'chrome-headless-shell-linux64/chrome-headless-shell',
        'chrome-headless-shell-mac-arm64/chrome-headless-shell',
        'chrome-win64/chrome.exe',
        'chrome-linux64/chrome',
      ]) {
        const path = join(root, dir, exe)
        if (existsSync(path)) found.push(path)
      }
    }
  }
  return found
}

export async function launch() {
  if (process.env.SUB_CHROMIUM) return chromium.launch({ executablePath: process.env.SUB_CHROMIUM })
  try {
    return await chromium.launch()
  } catch (error) {
    for (const executablePath of downloadedChromiums()) {
      try {
        return await chromium.launch({ executablePath })
      } catch {
        /* try the next one */
      }
    }
    try {
      return await chromium.launch({ channel: 'chrome' })
    } catch {
      throw error
    }
  }
}

/** The executable `launch()` would use, for Playwright configs (undefined = Playwright's default) */
export function chromiumPath() {
  if (process.env.SUB_CHROMIUM) return process.env.SUB_CHROMIUM
  try {
    if (existsSync(chromium.executablePath())) return undefined
  } catch {
    /* not installed */
  }
  return downloadedChromiums()[0]
}

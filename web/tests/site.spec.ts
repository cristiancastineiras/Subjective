import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Every page of the site, in both languages. Paths are relative to the base URL (/Subjective/).
const PAGES = ['', 'start/', 'guide/', 'components/', 'es/', 'es/start/', 'es/guide/', 'es/components/']
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

/** Collects page errors, console errors and failed requests from now on */
function watchErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.location().url.startsWith('https://api.github.com/')) errors.push(`console: ${m.text()}`)
  })
  page.on('response', (r) => {
    // the star counter asks GitHub's API, which may be rate-limited or offline: not the site's fault
    if (r.status() >= 400 && !r.url().startsWith('https://api.github.com/')) errors.push(`${r.status()}: ${r.url()}`)
  })
  return errors
}

/** Scroll to the end and back, so the parts that load near the viewport (the live examples) are there */
async function loadEverything(page: Page): Promise<void> {
  await page.waitForFunction(() => customElements.get('sub-button'))
  await page.evaluate(async () => {
    // instant: the page scrolls smoothly, and a smooth scroll would be interrupted by the next step
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      scrollTo({ top: y, behavior: 'instant' })
      await new Promise((r) => setTimeout(r, 50))
    }
    scrollTo({ top: 0, behavior: 'instant' })
  })
  await page.waitForFunction(() => [...document.querySelectorAll('*')].every((e) => !e.localName.startsWith('sub-') || customElements.get(e.localName)))
}

for (const path of PAGES) {
  for (const mode of ['light', 'dark'] as const) {
    test(`/${path} (${mode}): no errors, no axe violations`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: mode })
      const errors = watchErrors(page)
      await page.goto(path)
      await loadEverything(page)
      await expect(page.locator('html')).toHaveAttribute('data-sub-theme', mode)
      await expect(page.locator('html')).toHaveAttribute('lang', path.startsWith('es/') ? 'es' : 'en')
      // one page heading (in the document itself: a dialog's own heading lives in its shadow root)
      expect(await page.evaluate(() => document.querySelectorAll('h1').length)).toBe(1)
      // the hero demo moves focus while audit() measures it: let it finish first
      if (path === '' || path === 'es/') await expect(page.locator('[data-demo-score]')).not.toHaveAttribute('data-state', 'wait', { timeout: 15_000 })
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze()
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
      expect(errors).toEqual([])
    })
  }

  test(`/${path}: reflows to 320px without horizontal scrolling`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 })
    await page.goto(path)
    await loadEverything(page)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
}

test('every internal link and asset resolves', async ({ page, request, baseURL }) => {
  const seen = new Set<string>()
  const broken: string[] = []
  for (const path of PAGES) {
    await page.goto(path)
    const urls = await page.evaluate(() => [
      ...[...document.querySelectorAll('a[href]')].map((a) => (a as HTMLAnchorElement).href),
      ...[...document.querySelectorAll('img[src], script[src]')].map((e) => (e as HTMLImageElement).src),
      ...[...document.querySelectorAll('link[href]')].map((l) => (l as HTMLLinkElement).href),
    ])
    for (const raw of urls) {
      const url = new URL(raw)
      url.hash = ''
      // the playground is built into the site by CI only (pages.yml)
      if (!url.href.startsWith(baseURL!) || url.pathname.includes('/playground/') || seen.has(url.href)) continue
      seen.add(url.href)
      const response = await request.get(url.href)
      if (!response.ok()) broken.push(`${response.status()} ${url.href} (from /${path})`)
    }
  }
  expect(broken).toEqual([])
})

test('in-page links point at ids that exist', async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path)
    const missing = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')]
        .filter((a) => a.pathname === location.pathname && a.hash.length > 1)
        .filter((a) => !document.getElementById(decodeURIComponent(a.hash.slice(1))))
        .map((a) => a.getAttribute('href')),
    )
    expect(missing, `/${path}`).toEqual([])
  }
})

test('the guide and catalogue anchors used from other pages exist', async ({ page, baseURL }) => {
  for (const path of ['', 'es/', 'start/', 'es/start/']) {
    await page.goto(path)
    const targets = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')].filter((a) => a.pathname !== location.pathname).map((a) => a.href),
    )
    // the site's own pages (the repository's #readme and the playground are not ours to check here)
    const ours = targets.filter((href) => href.startsWith(baseURL!) && !href.includes('/playground/'))
    for (const href of new Set(ours)) {
      const url = new URL(href)
      await page.goto(url.href)
      expect(await page.evaluate((id) => Boolean(document.getElementById(id)), decodeURIComponent(url.hash.slice(1))), href).toBe(true)
    }
  }
})

test('the hero demo is themed by the presets and audited in the browser', async ({ page }) => {
  await page.goto('')
  const score = page.locator('[data-demo-score]')
  await expect(score).toHaveAttribute('data-state', 'pass', { timeout: 15_000 })
  await expect(score.locator('[data-demo-score-text]')).toContainText('100/100')

  await page.getByRole('radio', { name: 'Ocean' }).click()
  await expect(page.locator('[data-demo-title]')).toHaveText('Theme: Ocean')
  await expect.poll(() => page.locator('[data-demo-app]').evaluate((el) => getComputedStyle(el).getPropertyValue('--sub-control-radius').trim())).toBe('0.5rem')
  await expect(score).toHaveAttribute('data-state', 'pass', { timeout: 15_000 })

  // the Minimal style pack: only token values, still compliant
  await page.getByRole('radio', { name: 'Minimal' }).click()
  await expect(page.locator('[data-demo-app]')).toHaveAttribute('data-sub-style', 'minimal')
  await expect.poll(() => page.locator('[data-demo-app]').evaluate((el) => getComputedStyle(el).getPropertyValue('--sub-shadow-control').trim())).not.toBe('')
  await expect(score).toHaveAttribute('data-state', 'pass', { timeout: 15_000 })

  await page.getByRole('switch', { name: 'Compact density' }).click()
  await expect(page.locator('[data-demo-app]')).toHaveAttribute('density', 'compact')

  await page.getByRole('button', { name: 'Create project' }).click()
  await expect(page.locator('[data-demo-done]')).toBeVisible()
  await expect(page.locator('[data-demo-done-text]')).toContainText('Pixel shop')
})

test('the example form blocks an empty submit and accepts a valid one', async ({ page }) => {
  await page.goto('')
  await loadEverything(page)
  const sent = page.locator('[data-showcase-sent]')
  await page.getByRole('button', { name: 'Sign up' }).click()
  await expect(page.getByRole('textbox', { name: /Email/ })).toBeFocused()
  await expect(sent).toBeHidden()

  await page.getByRole('textbox', { name: /Email/ }).fill('ada@example.com')
  await page.getByRole('combobox', { name: /Framework/ }).click()
  await page.getByRole('option', { name: 'Vue' }).click()
  await page.getByRole('button', { name: 'Sign up' }).click()
  await expect(sent).toBeVisible()
})

test('the dialog example opens, closes with Escape and gives focus back', async ({ page }) => {
  await page.goto('')
  await loadEverything(page)
  const opener = page.getByRole('button', { name: 'Edit profile' })
  await opener.click()
  await expect(page.getByRole('dialog', { name: 'Edit profile' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(opener).toBeFocused()
})

test('the theme button switches to dark, and the choice survives a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('')
  await page.getByRole('button', { name: 'Dark theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-sub-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-sub-theme', 'dark')
  await expect(page.getByRole('button', { name: 'Dark theme' })).toHaveAttribute('aria-pressed', 'true')
})

test('the first Tab reaches the skip link, which moves focus to the content', async ({ page }) => {
  await page.goto('guide/')
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await expect(skip).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()
})

test('the mobile menu opens, closes with Escape and returns focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('es/')
  const toggle = page.getByRole('button', { name: 'Menú' })
  await expect(page.locator('#site-nav')).toBeHidden()
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('link', { name: 'Guía' }).first()).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(toggle).toBeFocused()
})

test('copy buttons copy the code', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('start/')
  const block = page.locator('[data-code]').filter({ hasText: 'defineButton()' }).first()
  await block.getByRole('button', { name: 'Copy code' }).click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("import { defineButton } from '@sub/core/button'")
})

test('the Spanish pages translate the components too', async ({ page }) => {
  await page.goto('es/guide/')
  await expect(page.getByRole('navigation', { name: 'En esta página' })).toBeVisible()
  await page.goto('es/')
  await loadEverything(page)
  await page.getByRole('button', { name: 'Apuntarme' }).click()
  await expect(page.getByText('Rellena «Correo electrónico»')).toBeVisible()
})

test('the 404 page answers 404, in plain words', async ({ page }) => {
  const response = await page.goto('no-such-page/')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
})

test('llms.txt, the sitemap, robots.txt and the published contract are there', async ({ request }) => {
  const llms = await (await request.get('llms.txt')).text()
  expect(llms).toContain('# SUB')
  expect(llms).toContain('`sub-button`')
  expect(await (await request.get('es/llms.txt')).text()).toContain('Botón')
  expect((await request.get('sitemap.xml')).ok()).toBe(true)
  expect(await (await request.get('robots.txt')).text()).toContain('Sitemap:')
  const contract = await (await request.get('sub/custom-elements.json')).json()
  expect(contract.modules.length).toBeGreaterThan(50)
})

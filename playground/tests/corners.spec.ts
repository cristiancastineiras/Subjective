import { expect, test, type Page } from '@playwright/test'
import { open } from './helpers'

// The border-radius rules the library follows (semantic.css "Corner tiers"):
// one master radius, a scale by size, concentric nested corners, clipped full-bleed media, separate radii where
// an edge belongs to something else, optional hierarchy by shape, and squircles as one token.

/** Computed top-left radius of `inner` inside the shadow root of the first `host` */
const corner = (page: Page, host: string, inner: string, prop = 'borderTopLeftRadius') =>
  page.evaluate(
    ([h, i, p]) => {
      const el = document.querySelector(h!)?.shadowRoot?.querySelector(i!)
      if (!el) throw new Error(`${h} ${i} not found`)
      return getComputedStyle(el)[p as 'borderTopLeftRadius']
    },
    [host, inner, prop],
  )

/** The master radius, set where a theme sets it: on <html> */
const master = (page: Page, value: string) => page.evaluate((v) => document.documentElement.style.setProperty('--sub-control-radius', v), value)

test('the raw style is square everywhere: one master radius of 0 gives 0 at every tier', async ({ page }) => {
  await open(page, 'card')
  expect(await corner(page, 'sub-card', 'article')).toBe('0px')
  expect(await corner(page, 'sub-badge', '.badge')).toBe('0px')
  expect(await corner(page, 'sub-button', '.btn')).toBe('0px')
})

test('a scale by size: badge 4px < button 8px < card 12px < dialog 16px from one 8px master radius', async ({ page }) => {
  await open(page, 'card')
  await master(page, '0.5rem')
  expect(await corner(page, 'sub-badge', '.badge')).toBe('4px') // small x0.5
  expect(await corner(page, 'sub-button', '.btn')).toBe('8px') // control x1
  expect(await corner(page, 'sub-card', 'article')).toBe('12px') // surface x1.5
  await open(page, 'dialog')
  await master(page, '0.5rem')
  expect(await corner(page, 'sub-dialog', 'dialog')).toBe('16px') // sheet x2
})

test('a pill master radius never turns badges, cards or dialogs into circles (every tier is capped)', async ({ page }) => {
  await open(page, 'card')
  await master(page, '9999px')
  expect(await corner(page, 'sub-button', '.btn')).toBe('9999px')
  expect(await corner(page, 'sub-badge', '.badge')).toBe('12px')
  expect(await corner(page, 'sub-card', 'article')).toBe('16px')
  await open(page, 'dialog')
  await master(page, '9999px')
  expect(await corner(page, 'sub-dialog', 'dialog')).toBe('24px')
})

test('nested corners are concentric: inner = outer - border - padding, with a floor', async ({ page }) => {
  await open(page, 'menu')
  await master(page, '0.5rem')
  await page.getByRole('button', { name: 'More actions' }).click()
  expect(await corner(page, 'sub-menu', "[role='menu']")).toBe('12px')
  expect(await corner(page, 'sub-menu', "[role='menuitem']")).toBe('6px') // 12 - 2 - 4

  // the dialog's close button sits one padding from a 16px corner: 16 - 2 - (24 - 8) < 0, so the 4px floor
  await open(page, 'dialog')
  await master(page, '0.5rem')
  expect(await corner(page, 'sub-dialog', '.close')).toBe('4px')
  // and never rounder than a control, even when the surface is large
  await page.evaluate(() => document.documentElement.style.setProperty('--sub-dialog-radius', '3rem'))
  expect(await corner(page, 'sub-dialog', '.close')).toBe('8px')
})

test('a card clips full-bleed media to its INNER radius, so the cover never pokes out of the corner', async ({ page }) => {
  await open(page, 'card')
  await master(page, '0.5rem')
  await page.evaluate(() => {
    const img = document.createElement('img')
    img.slot = 'cover'
    img.alt = ''
    img.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="160"><rect width="400" height="160" fill="teal"/></svg>')
    document.querySelector('sub-card')!.prepend(img)
  })
  await expect(page.locator('sub-card[has-cover]')).toBeAttached()
  expect(await corner(page, 'sub-card', '.cover')).toBe('10px') // 12 - 2px border
  expect(await corner(page, 'sub-card', '.cover', 'overflowX')).toBe('clip')
  expect(await corner(page, 'sub-card', '.cover', 'borderBottomLeftRadius')).toBe('0px')
})

test('button hierarchy by shape is opt-in: siblings match unless a variant hook says otherwise', async ({ page }) => {
  await open(page, 'button')
  await master(page, '0.5rem')
  const radii = () =>
    page.evaluate(() =>
      Object.fromEntries(
        [...document.querySelectorAll('#preview sub-button')].map((b) => [b.getAttribute('variant'), getComputedStyle(b.shadowRoot!.querySelector('.btn')!).borderTopLeftRadius]),
      ),
    )
  const before = await radii()
  expect(new Set(Object.values(before))).toEqual(new Set(['8px']))
  await page.evaluate(() => document.documentElement.style.setProperty('--sub-button-primary-radius', '9999px'))
  const after = await radii()
  expect(after.primary).toBe('9999px')
  expect(after.secondary).toBe('8px')
})

test('squircle corners are one token (where the browser supports corner-shape)', async ({ page }) => {
  await open(page, 'card')
  const supported = await page.evaluate(() => CSS.supports('corner-shape', 'squircle'))
  test.skip(!supported, 'this browser has no corner-shape')
  await page.evaluate(() => document.documentElement.style.setProperty('--sub-corner-shape', 'squircle'))
  // the keyword computes to its superellipse() form
  expect(await corner(page, 'sub-button', '.btn', 'cornerShape')).toMatch(/^(squircle|superellipse\(2\))$/)
  expect(await corner(page, 'sub-card', 'article', 'cornerShape')).toMatch(/^(squircle|superellipse\(2\))$/)
  // a true circle (the switch thumb) stays a circle
  await open(page, 'switch')
  await page.evaluate(() => document.documentElement.style.setProperty('--sub-corner-shape', 'squircle'))
  expect(await corner(page, 'sub-switch', '.thumb', 'cornerShape')).toMatch(/^(round|superellipse\(1\))$/)
})

test('a style pack re-declares every tier in its own scope (Minimal: menus and dialogs are rounded too)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sub-playground-prefs', JSON.stringify({ minimal: true })))
  await open(page, 'menu')
  await expect(page.locator('#preview')).toHaveAttribute('data-sub-style', 'minimal')
  await page.getByRole('button', { name: 'More actions' }).click()
  expect(await corner(page, 'sub-menu', "[role='menu']")).toBe('12px')
  expect(await corner(page, 'sub-menu', "[role='menuitem']")).toBe('7px') // 12 - 1px border - 4
  await open(page, 'dialog')
  expect(await corner(page, 'sub-dialog', 'dialog')).toBe('16px')
})

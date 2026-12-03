import { expect, test, type Page } from '@playwright/test'
import { open } from './helpers'

// State is shown by a shape and a weight (a filled row, a short underline, an icon per severity), never by colour
// alone and never by a thick coloured stripe down the side.

const style = (page: Page, host: string, inner: string, props: string[]) =>
  page.evaluate(
    ([h, i, p]) => {
      const el = document.querySelector(h as string)?.shadowRoot?.querySelector(i as string)
      if (!el) throw new Error(`${h} ${i} not found`)
      const cs = getComputedStyle(el)
      return Object.fromEntries((p as string[]).map((k) => [k, cs.getPropertyValue(k)]))
    },
    [host, inner, props],
  )

test('alerts: no stripe; the leading edge is the same as the rest of the border, the icon tells the severity', async ({ page }) => {
  await open(page, 'alert')
  const edges = await page.evaluate(() =>
    [...document.querySelectorAll('#preview sub-alert')].map((a) => {
      const box = getComputedStyle(a.shadowRoot!.querySelector('.alert')!)
      return { start: box.borderInlineStartWidth, top: box.borderTopWidth, icon: !!a.shadowRoot!.querySelector('.glyph svg') }
    }),
  )
  expect(edges.length).toBeGreaterThan(1)
  for (const e of edges) expect(e).toEqual({ start: e.top, top: e.top, icon: true })
})

test('nav menu (vertical): the current page is a filled, heavier row, with no side bar', async ({ page }) => {
  await open(page, 'nav-menu')
  const current = await style(page, '#preview sub-nav-menu', "a[aria-current='page']", ['border-inline-start-width', 'background-color', 'font-weight'])
  const other = await style(page, '#preview sub-nav-menu', 'a:not([aria-current])', ['background-color', 'font-weight'])
  expect(current['border-inline-start-width']).toBe('0px')
  expect(current['background-color']).not.toBe(other['background-color'])
  expect(Number(current['font-weight'])).toBeGreaterThan(Number(other['font-weight']))
})

test('tabs: the selected tab is underlined and heavier, with no fill', async ({ page }) => {
  await open(page, 'tabs')
  const selected = await style(page, '#preview sub-tabs', "[role='tab'][aria-selected='true']", ['background-color', 'border-bottom-width', 'font-weight'])
  expect(selected['background-color']).toBe('rgba(0, 0, 0, 0)')
  expect(selected['border-bottom-width']).toBe('2px')
  expect(Number(selected['font-weight'])).toBeGreaterThanOrEqual(600)
})

test('horizontal nav: a group is a dropdown in the top layer; Esc closes it and returns focus, so does a press elsewhere', async ({ page }) => {
  await open(page, 'example-navbar')
  // the Accessibility panel focuses every control to measure its ring: let it finish before testing focus
  await page.locator('#a11y[data-score]').waitFor()
  const products = page.getByRole('button', { name: 'Products' })
  const hosting = page.getByRole('link', { name: 'Hosting' })
  await expect(hosting).toBeHidden()
  await products.click()
  await expect(products).toHaveAttribute('aria-expanded', 'true')
  await expect(hosting).toBeVisible()
  // in the top layer: it is drawn over the page, below its button
  const placed = await page.evaluate(() => {
    const root = document.querySelector('#preview sub-nav-menu')!.shadowRoot!
    const list = root.querySelector('ul[popover]')!
    const button = root.querySelector('button[aria-controls]')!.getBoundingClientRect()
    return { open: list.matches(':popover-open'), below: list.getBoundingClientRect().top >= button.bottom }
  })
  expect(placed).toEqual({ open: true, below: true })
  await page.keyboard.press('Tab')
  await expect(hosting).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(products).toHaveAttribute('aria-expanded', 'false')
  await expect(products).toBeFocused()
  await expect(hosting).toBeHidden()
  // a press anywhere else closes it
  await products.click()
  await expect(hosting).toBeVisible()
  await page.locator('#preview sub-heading').first().click()
  await expect(products).toHaveAttribute('aria-expanded', 'false')
  // choosing a link closes it and the page becomes current
  await products.click()
  await hosting.click()
  await expect(products).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('#preview sub-nav-group > a[href="#hosting"]')).toHaveAttribute('aria-current', 'page')
})

test('cards side by side are equally tall (pricing)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await open(page, 'example-pricing')
  const heights = await page.evaluate(() => [...document.querySelectorAll('#preview sub-card')].map((c) => Math.round(c.shadowRoot!.querySelector('article')!.getBoundingClientRect().height)))
  expect(heights).toHaveLength(3)
  expect(new Set(heights).size).toBe(1)
})

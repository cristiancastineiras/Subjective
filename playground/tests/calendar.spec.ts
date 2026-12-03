import { expect, test, type Page } from '@playwright/test'
import { open } from './helpers'

const cal = (page: Page, n: number) => page.locator('#preview sub-calendar').nth(n)
const focusedDay = (page: Page) =>
  page.evaluate(() => {
    let a = document.activeElement as HTMLElement | null
    while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement as HTMLElement
    return a?.getAttribute('data-day') ?? ''
  })

test.describe('calendar', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1200 })
    await open(page, 'calendar')
    await page.locator('#a11y[data-score]').waitFor() // the audit focuses controls while it measures
  })

  test('a day is named with its full date and what is special about it; today is aria-current', async ({ page }) => {
    const one = cal(page, 0)
    await expect(one.locator('[data-day="2026-11-26"]')).toHaveAttribute('aria-label', /26 November 2026, selected$/)
    await one.evaluate((c: HTMLElement & { today: string }) => (c.today = '2026-11-10'))
    await expect(one.locator('td[aria-current="date"] button')).toHaveAttribute('aria-label', /^Today, Tuesday,? 10 November 2026$/)
    // the caption is one line and names the grid
    await expect(one.getByRole('grid', { name: 'November 2026' })).toBeVisible()
  })

  test('unavailable days stay reachable by keyboard but cannot be picked; focus never leaves min / max', async ({ page }) => {
    const delivery = cal(page, 2)
    await delivery.locator('[data-day="2026-11-27"]').focus()
    await page.keyboard.press('ArrowRight') // a Saturday: weekends are unavailable
    expect(await focusedDay(page)).toBe('2026-11-28')
    const sat = delivery.locator('[data-day="2026-11-28"]')
    await expect(sat).toHaveAttribute('aria-disabled', 'true')
    await expect(sat).toHaveAttribute('aria-label', /, unavailable$/)
    await page.keyboard.press('Enter')
    await expect(delivery).toHaveAttribute('value', '2026-11-24,2026-11-26')

    // max="2026-12-31": PageDown stops on the last day, and the arrow says it is off without losing focus
    const birth = cal(page, 1)
    await birth.evaluate((c: HTMLElement & { value: string }) => (c.value = '2026-12-20'))
    await birth.locator('[data-day="2026-12-20"]').focus()
    await page.keyboard.press('PageDown')
    expect(await focusedDay(page)).toBe('2026-12-31')
    const next = birth.getByRole('button', { name: 'Next month' })
    await expect(next).toHaveAttribute('aria-disabled', 'true')
    await next.focus()
    await page.keyboard.press('Enter')
    await expect(birth.getByRole('grid', { name: 'December 2026' })).toBeAttached()
    await expect(next).toBeFocused()
  })

  test('range: two picks with a preview between them, never across an unavailable day; Esc drops a half-made one', async ({ page }) => {
    const stay = page.locator('#stay')
    const live = stay.locator('[aria-live="polite"]')
    await stay.locator('[data-day="2026-12-08"]').focus()
    await page.keyboard.press('Enter')
    await expect(live).toHaveText(/^Starts Tuesday,? 8 December 2026\. Now choose the end date\.$/)
    // the days behind the closed 4-6 December cannot end this range
    await expect(stay.locator('[data-day="2026-12-01"]')).toHaveAttribute('aria-disabled', 'true')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(stay.locator('[data-day="2026-12-10"]').locator('xpath=ancestor::td[1]')).toHaveClass(/preview-end/)
    await expect(stay.locator('[data-day="2026-12-09"]').locator('xpath=ancestor::td[1]')).toHaveClass(/middle/)
    await page.keyboard.press('Escape')
    await expect(live).toHaveText('Range selection cancelled')
    await expect(stay).toHaveAttribute('value', '2026-11-24/2026-11-28')

    // with the pointer: check-in, check-out (in either order)
    await stay.locator('[data-day="2026-12-12"]').click()
    await stay.locator('[data-day="2026-12-08"]').click()
    await expect(stay).toHaveAttribute('value', '2026-12-08/2026-12-12')
    await expect(live).toHaveText(/^Selected from Tuesday,? 8 December 2026 to Saturday,? 12 December 2026$/)
    await expect(page.locator('#stay-total')).toHaveText('4 nights · €396')
    for (const d of ['2026-12-08', '2026-12-10', '2026-12-12']) await expect(stay.locator(`[data-day="${d}"]`).locator('xpath=ancestor::td[1]')).toHaveAttribute('aria-selected', 'true')
    // the price under each day is part of its name
    await expect(stay.locator('[data-day="2026-12-10"]')).toHaveAttribute('aria-label', /, €89, selected$/)
  })

  test('multiple: each pick adds or removes a day, and the count is announced', async ({ page }) => {
    const delivery = cal(page, 2)
    await delivery.locator('[data-day="2026-11-25"]').click()
    await expect(delivery).toHaveAttribute('value', '2026-11-24,2026-11-25,2026-11-26')
    await expect(delivery.locator('[aria-live="polite"]')).toHaveText('3 dates selected')
    await delivery.locator('[data-day="2026-11-24"]').click()
    await expect(delivery).toHaveAttribute('value', '2026-11-25,2026-11-26')
    await expect(delivery.getByRole('grid')).toHaveAttribute('aria-multiselectable', 'true')
  })

  test('month and year drop-downs jump far; the grid keeps the month as its name', async ({ page }) => {
    const birth = cal(page, 1)
    await birth.getByRole('combobox', { name: 'Year' }).selectOption('1985')
    await birth.getByRole('combobox', { name: 'Month' }).selectOption({ label: 'March' })
    await expect(birth.getByRole('grid', { name: 'March 1985' })).toBeVisible()
    await birth.locator('[data-day="1985-03-14"]').click()
    await expect(birth).toHaveAttribute('value', '1985-03-14')
  })

  test('the first day of the week and the week numbers follow the locale (ISO 8601 in Europe)', async ({ page }) => {
    const delivery = cal(page, 2)
    await expect(delivery.getByRole('rowheader', { name: 'Week 48' })).toBeVisible()
    await expect(delivery.locator('thead th').nth(1)).toHaveAttribute('abbr', 'Monday')
    const one = cal(page, 0)
    await one.evaluate((c: HTMLElement & { locale: string }) => (c.locale = 'en-US'))
    await expect(one.locator('thead th').first()).toHaveAttribute('abbr', 'Sunday')
    await expect(one.getByRole('grid', { name: 'November 2026' })).toBeVisible()
  })
})

test.describe('date range picker', () => {
  test('two typeable fields and a two-month calendar; the end cannot come before the start or cross a closed day', async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 1000 })
    await open(page, 'date-picker')
    await page.locator('#a11y[data-score]').waitFor()
    const stay = page.locator('#preview sub-date-picker').nth(2)
    const start = stay.getByRole('textbox', { name: /Start date/ })
    const end = stay.getByRole('textbox', { name: /End date/ })
    await expect(start).toHaveValue('2026-11-24')
    await expect(end).toHaveValue('2026-11-28')

    await stay.getByRole('button', { name: 'Choose date' }).click()
    await expect(stay.getByRole('grid')).toHaveCount(2)
    await stay.locator('[data-day="2026-12-08"]').click()
    await stay.locator('[data-day="2026-12-12"]').click()
    await expect(stay.getByRole('dialog')).toBeHidden()
    await expect(start).toHaveValue('2026-12-08')
    await expect(end).toHaveValue('2026-12-12')
    await expect(stay.getByRole('button', { name: 'Choose date' })).toBeFocused()

    await end.fill('2026-12-01')
    await end.blur()
    await expect(stay.getByText('Stay: the end date must be on or after the start date')).toBeVisible()
    await start.fill('20261201')
    await end.fill('2026-12-10')
    await end.blur()
    await expect(start).toHaveValue('2026-12-01')
    await expect(stay.getByText('Stay: that date is not available - choose another')).toBeVisible()
    await start.fill('2026-12-07')
    await start.blur()
    await expect(stay.getByText(/not available/)).toBeHidden()
  })
})

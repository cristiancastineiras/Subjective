import { expect, test } from '@playwright/test'
import { open } from './helpers'

test.describe('command palette', () => {
  test('opens from its button with the caret in the field; typing filters, arrows move, Enter runs', async ({ page }) => {
    await open(page, 'command')
    await page.locator('#a11y[data-score]').waitFor() // the audit focuses controls while it measures
    const opener = page.getByRole('button', { name: 'Search commands' })
    await opener.click()
    const dialog = page.getByRole('dialog', { name: 'Search commands and pages' })
    await expect(dialog).toBeVisible()
    const field = page.getByRole('combobox', { name: 'Search commands and pages' })
    await expect(field).toBeFocused()
    // the first enabled command is highlighted, and it is the active descendant
    await expect(page.getByRole('option', { name: /New project/ })).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('option', { name: 'Invite people' })).toHaveAttribute('aria-selected', 'true')
    await expect(field).toBeFocused()
    // accents and case are ignored, descriptions are searched too
    await field.fill('THÉME')
    await expect(page.getByRole('option')).toHaveCount(1)
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
    await expect(page.locator('#result')).toContainText('Ran: Change theme')
    // focus comes back to the button that opened it
    await expect(opener).toBeFocused()
  })

  test('groups have names; a disabled command is skipped; no results is said in words', async ({ page }) => {
    await open(page, 'command')
    await page.locator('#a11y[data-score]').waitFor() // the audit focuses controls while it measures
    await page.getByRole('button', { name: 'Search commands' }).click()
    await expect(page.getByRole('group', { name: 'Projects' })).toBeVisible()
    const field = page.getByRole('combobox', { name: 'Search commands and pages' })
    await field.fill('workspace')
    // the only match is disabled: nothing is highlighted, Enter does nothing
    await expect(page.getByRole('option', { name: /Delete workspace/ })).toHaveAttribute('aria-disabled', 'true')
    await expect(field).not.toHaveAttribute('aria-activedescendant', /.+/)
    await field.fill('zzz')
    await expect(page.getByText('No results for “zzz”')).toBeVisible()
    await expect(page.locator('sub-command [aria-live="polite"]')).toHaveText('No results for “zzz”')
  })

  test('a command with an href is offered to the router (sub-navigate) and Esc closes, returning focus', async ({ page }) => {
    await open(page, 'command')
    await page.locator('#a11y[data-score]').waitFor() // the audit focuses controls while it measures
    const opener = page.getByRole('button', { name: 'Search commands' })
    await opener.click()
    await page.getByRole('option', { name: /Atlas/ }).click()
    await expect(page.locator('#result')).toContainText('Go to #atlas')
    await opener.click()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(opener).toBeFocused()
  })

  test('the page-wide shortcut opens and closes it (Ctrl+K, or ⌘K on Apple)', async ({ page }) => {
    await open(page, 'command')
    await page.locator('#a11y[data-score]').waitFor() // the audit focuses controls while it measures
    const mod = await page.evaluate(() => (/mac|iphone|ipad/i.test(navigator.platform) ? 'Meta' : 'Control'))
    await page.locator('body').click({ position: { x: 5, y: 5 } })
    await page.keyboard.press(`${mod}+k`)
    await expect(page.getByRole('dialog', { name: 'Search commands and pages' })).toBeVisible()
    await page.keyboard.press(`${mod}+k`)
    await expect(page.getByRole('dialog')).toBeHidden()
  })
})

test('icon button badge: the count is in the name and the tooltip, the visible badge is hidden from AT', async ({ page }) => {
  await open(page, 'example-navbar')
  const bell = page.getByRole('button', { name: 'Notifications, 3 unread' })
  await expect(bell).toBeVisible()
  const badge = page.locator('#preview sub-icon-button[badge] .badge')
  await expect(badge).toHaveText('3')
  await expect(badge).toHaveAttribute('aria-hidden', 'true')
})

test('button icons by name are drawn before / after the label and hidden from AT', async ({ page }) => {
  await open(page, 'example-dashboard')
  const exportButton = page.getByRole('button', { name: 'Export CSV', exact: true })
  await expect(exportButton).toBeVisible()
  const icon = page.locator('#preview #export svg.icon')
  await expect(icon).toHaveAttribute('aria-hidden', 'true')
  const before = await page.evaluate(() => {
    const root = document.querySelector('#preview #export')!.shadowRoot!
    return root.querySelector('svg.icon')!.getBoundingClientRect().right <= root.querySelector('.label')!.getBoundingClientRect().left
  })
  expect(before).toBe(true)
})

test('menu trigger variant="tertiary" has no border but keeps its name from the visible label', async ({ page }) => {
  await open(page, 'example-dashboard')
  const account = page.getByRole('button', { name: 'Ada Lovelace' })
  await expect(account).toHaveAttribute('aria-haspopup', 'menu')
  const edge = await page.evaluate(() => getComputedStyle(document.querySelector('#preview sub-dropdown')!.shadowRoot!.querySelector('.trigger')!).borderTopColor)
  expect(edge).toBe('rgba(0, 0, 0, 0)')
})

test('sparkline: an image named with the trend in words, scale fixed by min/max', async ({ page }) => {
  await open(page, 'sparkline')
  await expect(page.getByRole('img', { name: 'Gross volume, last 12 weeks, in euros: from 31,200 to 48,200, lowest 31,200, highest 48,200' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Uptime, last 12 weeks: steady between 99.95% and 100%' })).toBeVisible()
})

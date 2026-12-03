import { expect, test } from '@playwright/test'
import { open } from './helpers'

test.describe('video player', () => {
  test.beforeEach(async ({ page }) => {
    // a wide player: small ones keep only the essential controls
    await page.setViewportSize({ width: 1600, height: 1000 })
    await open(page, 'video')
    await page.locator('#a11y[data-score]').waitFor() // the audit focuses controls while it measures
  })

  test('every control is a named button or slider; the seek slider speaks the time in words', async ({ page }) => {
    const player = page.getByRole('group', { name: 'Accessible by default, a 12-second tour' })
    await expect(player.getByRole('button', { name: 'Play' })).toBeVisible()
    for (const name of ['Back 10 seconds', 'Forward 10 seconds', 'Mute', 'Full screen']) await expect(player.getByRole('button', { name })).toBeVisible()
    await expect(player.getByRole('combobox', { name: 'Playback speed' })).toBeVisible()
    await expect(player.getByRole('slider', { name: 'Volume' })).toHaveAttribute('aria-valuetext', '100%')
    const seek = player.getByRole('slider', { name: 'Seek' })
    await expect(seek).toHaveAttribute('aria-valuetext', /^0 seconds of 12 seconds$/)
    // captions get a toggle because a track exists
    await expect(player.getByRole('button', { name: 'Captions' })).toHaveAttribute('aria-pressed', 'false')
  })

  test('plays and pauses from its button and with K while focus is inside; announces what a key did', async ({ page }) => {
    const player = page.getByRole('group', { name: 'Accessible by default, a 12-second tour' })
    await player.getByRole('button', { name: 'Mute' }).click() // no sound in the test run
    await player.getByRole('button', { name: 'Play' }).click()
    const pause = player.getByRole('button', { name: 'Pause' })
    await expect(pause).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.querySelector('#preview sub-video')!.shadowRoot!.querySelector('video')!.currentTime)).toBeGreaterThan(0.3)
    await pause.focus()
    await page.keyboard.press('k')
    await expect(player.getByRole('button', { name: 'Play' })).toBeVisible()
    await expect(page.locator('#preview sub-video [aria-live="polite"]')).toHaveText('Paused')
    // L jumps 10 seconds, M toggles the sound
    await page.keyboard.press('l')
    await expect.poll(() => page.evaluate(() => document.querySelector('#preview sub-video')!.shadowRoot!.querySelector('video')!.currentTime)).toBeGreaterThan(9)
    await page.keyboard.press('m')
    await expect(player.getByRole('button', { name: 'Mute' })).toBeVisible()
  })

  test('single-letter shortcuts never act outside the player (WCAG 2.1.4)', async ({ page }) => {
    await page.getByRole('heading', { level: 1 }).click()
    await page.keyboard.press('k')
    await page.waitForTimeout(300)
    const paused = await page.evaluate(() => document.querySelector('#preview sub-video')!.shadowRoot!.querySelector('video')!.paused)
    expect(paused).toBe(true)
  })

  test('captions are drawn by the player above its controls; the transcript is a disclosure', async ({ page }) => {
    const player = page.getByRole('group', { name: 'Accessible by default, a 12-second tour' })
    await player.getByRole('button', { name: 'Mute' }).click()
    const cc = player.getByRole('button', { name: 'Captions' })
    await cc.click()
    await expect(cc).toHaveAttribute('aria-pressed', 'true')
    await player.getByRole('button', { name: 'Play' }).click()
    const caption = page.locator('#preview sub-video .captions')
    await expect(caption).toContainText('Every component starts accessible')
    const above = await page.evaluate(() => {
      const root = document.querySelector('#preview sub-video')!.shadowRoot!
      return root.querySelector('.captions span')!.getBoundingClientRect().bottom <= root.querySelector('.bar')!.getBoundingClientRect().top
    })
    expect(above).toBe(true)
    await page.getByText('Transcript', { exact: true }).click()
    await expect(page.getByText('Shape it with tokens; the audit keeps it honest.')).toBeVisible()
  })

  test('autoplay starts muted, and not at all under reduced motion', async ({ page }) => {
    const make = () =>
      page.evaluate(async () => {
        const v = document.createElement('sub-video') as HTMLElement & { updateComplete: Promise<unknown> }
        v.setAttribute('label', 'Autoplay check')
        v.setAttribute('autoplay', '')
        v.innerHTML = '<source src="media/sample.webm" type="video/webm">'
        document.querySelector('#preview')!.append(v)
        await v.updateComplete
        await new Promise((r) => setTimeout(r, 800))
        const video = v.shadowRoot!.querySelector('video')!
        const state = { paused: video.paused, muted: video.muted }
        v.remove()
        return state
      })
    expect(await make()).toEqual({ paused: false, muted: true })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect(await make()).toEqual({ paused: true, muted: true })
  })
})

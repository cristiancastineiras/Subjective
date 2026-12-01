import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { demoIds, open } from './helpers'

interface Report {
  tag: string
  checks: Array<{ id: string; level: string; status: string; detail?: string }>
}

// A style pack (@sub/tokens/styles/*.css) changes only token values, and must keep what the raw style promises:
// every page, in both themes, meets WCAG 2.2 AA by the library's own auditor and by axe. (Its 36px targets miss the
// AAA 44px of 2.5.5 on purpose: that is the documented trade-off of the Minimal look.)
for (const theme of ['light', 'dark'] as const) {
  for (const id of demoIds) {
    test(`${id}: the Minimal style meets WCAG AA (${theme})`, async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('sub-playground-prefs', JSON.stringify({ minimal: true })))
      await open(page, id, theme)
      await expect(page.locator('#preview')).toHaveAttribute('data-sub-style', 'minimal')
      await page.locator('#a11y[data-score]').waitFor()
      const reports = await page.evaluate(() => (window as unknown as { subAudit: () => Report[] }).subAudit())
      const failing = reports.flatMap((r) =>
        r.checks.filter((c) => c.status === 'fail' && (c.level === 'A' || c.level === 'AA')).map((c) => `${r.tag} ${c.id} [${c.level}]: ${c.detail}`),
      )
      expect(failing).toEqual([])
      const { violations } = await new AxeBuilder({ page }).include('#preview').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
    })
  }
}

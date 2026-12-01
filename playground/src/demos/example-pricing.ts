import { defineAccordion } from '@sub/core/accordion'
import { announce } from '@sub/core/announce'
import { defineBadge } from '@sub/core/badge'
import { defineButton } from '@sub/core/button'
import { defineCard } from '@sub/core/card'
import { defineGrid } from '@sub/core/grid'
import { defineHeading } from '@sub/core/heading'
import { defineIcon } from '@sub/core/icon'
import { defineLayout } from '@sub/core/layout'
import { defineList } from '@sub/core/list'
import { defineSegmented } from '@sub/core/segmented'
import { defineText } from '@sub/core/text'
import type { Demo } from '../demo'

export default {
  id: "example-pricing",
  title: "Pricing",
  group: "Examples",
  description: "A pricing page: monthly or yearly prices that update every plan (and say so), three plans as cards with their features as real lists, the recommended one marked in words, and the questions people ask before paying.",
  define: () => {
    defineLayout()
    defineHeading()
    defineText()
    defineSegmented()
    defineGrid()
    defineCard()
    defineBadge()
    defineList()
    defineIcon()
    defineButton()
    defineAccordion()
  },
  html: `
<sub-stack gap="6" class="wide">
  <sub-stack gap="2">
    <sub-heading level="3" size="2">Pricing that grows with your team</sub-heading>
    <sub-text tone="muted">Start free. Every plan includes unlimited projects and the accessibility audit.</sub-text>
  </sub-stack>
  <sub-segmented name="billing" label="Billing period" value="monthly" no-indicator>
    <sub-option value="monthly">Monthly</sub-option>
    <sub-option value="yearly">Yearly, 2 months free</sub-option>
  </sub-segmented>
  <sub-grid style="--sub-grid-min: 15rem">
    <sub-card heading="Hobby" level="4">
      <sub-stack gap="3">
        <sub-text size="xl" strong data-monthly="Free" data-yearly="Free">Free</sub-text>
        <sub-text tone="muted">For side projects and learning.</sub-text>
        <sub-list label="Hobby includes">
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>1 member</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>3 projects</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Community support</sub-list-item>
        </sub-list>
      </sub-stack>
      <sub-button slot="footer" variant="secondary" block data-plan="Hobby">Start for free</sub-button>
    </sub-card>
    <sub-card heading="Pro" level="4">
      <sub-badge slot="extra" variant="info">Most popular</sub-badge>
      <sub-stack gap="3">
        <sub-text size="xl" strong data-monthly="EUR 19 per member, per month" data-yearly="EUR 190 per member, per year">EUR 19 per member, per month</sub-text>
        <sub-text tone="muted">For teams shipping every week.</sub-text>
        <sub-list label="Pro includes">
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Up to 20 members</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Unlimited projects</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Theme SDK and Studio</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Email support in 1 day</sub-list-item>
        </sub-list>
      </sub-stack>
      <sub-button slot="footer" block data-plan="Pro">Start a 14-day trial</sub-button>
    </sub-card>
    <sub-card heading="Enterprise" level="4">
      <sub-stack gap="3">
        <sub-text size="xl" strong data-monthly="Custom" data-yearly="Custom">Custom</sub-text>
        <sub-text tone="muted">For organisations with procurement and audits.</sub-text>
        <sub-list label="Enterprise includes">
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Unlimited members</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Single sign-on and audit log</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Accessibility conformance report</sub-list-item>
        </sub-list>
      </sub-stack>
      <sub-button slot="footer" variant="secondary" block data-plan="Enterprise">Talk to sales</sub-button>
    </sub-card>
  </sub-grid>
  <sub-accordion>
    <sub-accordion-item heading="Can I change plans later?" level="4"><sub-text>Yes. Upgrades apply now and are prorated; downgrades apply at the next renewal.</sub-text></sub-accordion-item>
    <sub-accordion-item heading="What counts as a member?" level="4"><sub-text>Anyone who can sign in. Viewers on public links are free.</sub-text></sub-accordion-item>
  </sub-accordion>
</sub-stack>
`,
  tokens: ["card", "segmented", "button"],
  keyboard: [
    ["Arrow keys", "Monthly or yearly: every price follows and the change is announced"],
    ["Enter, Space", "Open a question"],
  ],
  setup(preview, log) {
    const billing = preview.querySelector<HTMLElement & { value: string }>('sub-segmented[name="billing"]')
    if (!billing) return
    billing.addEventListener('change', () => {
      const yearly = billing.value === 'yearly'
      for (const price of preview.querySelectorAll<HTMLElement>('[data-monthly]')) price.textContent = (yearly ? price.dataset.yearly : price.dataset.monthly) ?? ''
      // the prices changed somewhere else on the page: say so
      announce(yearly ? 'Showing yearly prices' : 'Showing monthly prices')
      log(`Billing: ${billing.value}`)
    })
    for (const button of preview.querySelectorAll<HTMLElement>('[data-plan]')) button.addEventListener('click', () => log(`Chose ${button.dataset.plan}`))
  },
} satisfies Demo

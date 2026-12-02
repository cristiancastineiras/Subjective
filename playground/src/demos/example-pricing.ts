import { defineAccordion } from '@sub/core/accordion'
import { announce } from '@sub/core/announce'
import { defineBadge } from '@sub/core/badge'
import { defineButton } from '@sub/core/button'
import { defineCard } from '@sub/core/card'
import { defineDivider } from '@sub/core/divider'
import { defineFlex } from '@sub/core/flex'
import { defineGrid } from '@sub/core/grid'
import { defineHeading } from '@sub/core/heading'
import { defineIcon } from '@sub/core/icon'
import { defineLayout } from '@sub/core/layout'
import { defineLink } from '@sub/core/link'
import { defineList } from '@sub/core/list'
import { defineSegmented } from '@sub/core/segmented'
import { defineText } from '@sub/core/text'
import type { Demo } from '../demo'

export default {
  id: "example-pricing",
  title: "Pricing",
  group: "Examples",
  description: "A pricing page: monthly or yearly prices that update every plan (and say so), three plans of equal height with the recommended one marked in words and by its edge, features as real lists, and the questions people ask before paying.",
  define: () => {
    defineLayout()
    defineFlex()
    defineHeading()
    defineText()
    defineLink()
    defineSegmented()
    defineGrid()
    defineCard()
    defineBadge()
    defineDivider()
    defineList()
    defineIcon()
    defineButton()
    defineAccordion()
  },
  html: `
<sub-stack gap="12" class="wide">
  <sub-flex direction="column" align="center" gap="4" style="text-align: center">
    <sub-text tone="muted" strong>Pricing</sub-text>
    <sub-heading level="3" size="1">Plans that grow with your team</sub-heading>
    <sub-text tone="muted" size="lg">Start free, upgrade when you ship. Every plan includes unlimited projects, SSL and the accessibility audit.</sub-text>
    <sub-segmented name="billing" label="Billing period" value="monthly" no-indicator>
      <sub-option value="monthly">Monthly</sub-option>
      <sub-option value="yearly">Yearly, save 17%</sub-option>
    </sub-segmented>
  </sub-flex>

  <sub-grid style="--sub-grid-min: 17rem; --sub-grid-gap: var(--sub-space-6); --sub-card-padding: var(--sub-space-6)">
    <sub-card heading="Hobby" level="4">
      <sub-stack gap="6">
        <sub-stack gap="3">
          <sub-text tone="muted">For side projects and learning.</sub-text>
          <sub-flex align="end" gap="2"><sub-text size="3xl" strong>€0</sub-text><sub-text tone="muted">forever</sub-text></sub-flex>
        </sub-stack>
        <sub-button variant="secondary" block data-plan="Hobby">Start for free</sub-button>
        <sub-divider decorative style="--sub-divider-spacing: 0px"></sub-divider>
        <sub-list label="Hobby includes" style="--sub-list-border-width: 0px; --sub-list-padding-inline: 0px; --sub-list-padding-block: var(--sub-space-1)">
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>1 member</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>3 projects</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Community support</sub-list-item>
        </sub-list>
      </sub-stack>
    </sub-card>

    <sub-card heading="Pro" level="4" style="--sub-card-border-color: var(--sub-color-accent); --sub-card-border-width: 2px">
      <sub-badge slot="extra" variant="info">Most popular</sub-badge>
      <sub-stack gap="6">
        <sub-stack gap="3">
          <sub-text tone="muted">For teams shipping every week.</sub-text>
          <sub-flex align="end" gap="2"><sub-text size="3xl" strong data-monthly="€19" data-yearly="€16">€19</sub-text><sub-text tone="muted" data-monthly="per member, per month" data-yearly="per member / month, billed yearly">per member / month</sub-text></sub-flex>
        </sub-stack>
        <sub-button block data-plan="Pro">Start a 14-day trial</sub-button>
        <sub-divider decorative style="--sub-divider-spacing: 0px"></sub-divider>
        <sub-list label="Pro includes" style="--sub-list-border-width: 0px; --sub-list-padding-inline: 0px; --sub-list-padding-block: var(--sub-space-1)">
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Everything in Hobby</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Up to 20 members</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Unlimited projects</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Theme SDK and Studio</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Email support within 1 day</sub-list-item>
        </sub-list>
      </sub-stack>
    </sub-card>

    <sub-card heading="Enterprise" level="4">
      <sub-stack gap="6">
        <sub-stack gap="3">
          <sub-text tone="muted">For organisations with audits.</sub-text>
          <sub-flex align="end" gap="2"><sub-text size="3xl" strong>Custom</sub-text></sub-flex>
        </sub-stack>
        <sub-button variant="secondary" block data-plan="Enterprise">Talk to sales</sub-button>
        <sub-divider decorative style="--sub-divider-spacing: 0px"></sub-divider>
        <sub-list label="Enterprise includes" style="--sub-list-border-width: 0px; --sub-list-padding-inline: 0px; --sub-list-padding-block: var(--sub-space-1)">
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Everything in Pro</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Unlimited members</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Single sign-on and audit log</sub-list-item>
          <sub-list-item><sub-icon slot="start" name="check"></sub-icon>Accessibility conformance report</sub-list-item>
        </sub-list>
      </sub-stack>
    </sub-card>
  </sub-grid>

  <sub-text tone="muted" style="text-align: center">Prices exclude VAT. Need help choosing? <sub-link href="#sales">Talk to our team</sub-link>.</sub-text>

  <sub-stack gap="4" style="max-inline-size: 48rem; margin-inline: auto; inline-size: 100%">
    <sub-heading level="4" size="4">Questions before you pay</sub-heading>
    <sub-accordion>
      <sub-accordion-item heading="Can I change plans later?" level="5">Yes. Upgrades apply at once and are prorated; downgrades apply at the next renewal.</sub-accordion-item>
      <sub-accordion-item heading="What counts as a member?" level="5">Anyone who can sign in to your workspace. Viewers of shared links are free.</sub-accordion-item>
      <sub-accordion-item heading="Do you offer discounts for non-profits?" level="5">Yes: 50% off Pro for registered non-profits and schools. Write to us with your registration.</sub-accordion-item>
    </sub-accordion>
  </sub-stack>
</sub-stack>
`,
  tokens: ["card", "segmented", "button", "accordion"],
  keyboard: [
    ["Arrow keys", "Switch monthly / yearly; the change is announced"],
    ["Enter, Space", "Choose a plan, open a question"],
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

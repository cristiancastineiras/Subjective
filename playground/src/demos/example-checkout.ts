import { defineBadge } from '@sub/core/badge'
import { defineButton } from '@sub/core/button'
import { defineCard } from '@sub/core/card'
import { defineCheckbox } from '@sub/core/checkbox'
import { defineDivider } from '@sub/core/divider'
import { defineFlex } from '@sub/core/flex'
import { moveFocus } from '@sub/core/focus'
import { defineForm } from '@sub/core/form'
import { defineGrid } from '@sub/core/grid'
import { defineHeading } from '@sub/core/heading'
import { defineIcon } from '@sub/core/icon'
import { defineInput } from '@sub/core/input'
import { defineLayout } from '@sub/core/layout'
import { defineLink } from '@sub/core/link'
import { defineList } from '@sub/core/list'
import { defineResult } from '@sub/core/result'
import { defineSegmented } from '@sub/core/segmented'
import { defineSelect } from '@sub/core/select'
import { defineText } from '@sub/core/text'
import type { Demo } from '../demo'

export default {
  id: "example-checkout",
  title: "Checkout",
  group: "Examples",
  description: "A one-page checkout in the style of hosted payment pages: what you pay and when on the left, the payment form on the right, card fields with the right autofill tokens and number keyboards, and a result that says what happened.",
  define: () => {
    defineLayout()
    defineGrid()
    defineFlex()
    defineCard()
    defineHeading()
    defineText()
    defineLink()
    defineIcon()
    defineBadge()
    defineList()
    defineDivider()
    defineForm()
    defineInput()
    defineSelect()
    defineSegmented()
    defineCheckbox()
    defineButton()
    defineResult()
  },
  html: `
<sub-grid class="wide" style="--sub-grid-min: 21rem; --sub-grid-gap: var(--sub-space-12); align-items: start">
  <sub-stack gap="6">
    <sub-flex align="center" gap="2">
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" style="color: var(--sub-color-text)"><rect width="24" height="24" rx="6" fill="currentColor"/><path d="M12 5l6 10.5H6z" style="fill: var(--sub-color-surface)"/></svg>
      <sub-text strong>Acme</sub-text>
      <sub-badge variant="info">Test mode</sub-badge>
    </sub-flex>

    <sub-stack gap="1">
      <sub-heading level="3" size="5">Subscribe to Acme Pro</sub-heading>
      <sub-flex align="end" gap="2" wrap>
        <sub-text size="3xl" strong>€49.00</sub-text>
        <sub-text tone="muted">per month</sub-text>
      </sub-flex>
      <sub-text tone="muted" size="sm">14-day free trial, then billed monthly from 15 December.</sub-text>
    </sub-stack>

    <sub-stack gap="1">
      <sub-list label="Order summary" style="--sub-list-border-width: 0px; --sub-list-padding-inline: 0px; --sub-list-padding-block: var(--sub-space-2)">
        <sub-list-item>
          <sub-stack gap="1"><sub-text strong>Acme Pro</sub-text><sub-text tone="muted" size="sm">5 seats × €9.00, billed monthly</sub-text></sub-stack>
          <sub-text slot="end">€45.00</sub-text>
        </sub-list-item>
        <sub-list-item>
          <sub-stack gap="1"><sub-text strong>Priority support</sub-text><sub-text tone="muted" size="sm">Replies within 4 hours</sub-text></sub-stack>
          <sub-text slot="end">€4.00</sub-text>
        </sub-list-item>
        <sub-list-item>
          <sub-text>Subtotal</sub-text>
          <sub-text slot="end">€49.00</sub-text>
        </sub-list-item>
        <sub-list-item>
          <sub-stack gap="1"><sub-text>VAT</sub-text><sub-text tone="muted" size="sm">Reverse charge, ES B12345678</sub-text></sub-stack>
          <sub-text slot="end">€0.00</sub-text>
        </sub-list-item>
      </sub-list>
      <sub-divider decorative style="--sub-divider-spacing: var(--sub-space-2)"></sub-divider>
      <sub-flex justify="between" align="center" gap="4">
        <sub-text strong>Total due today</sub-text>
        <sub-text strong size="lg">€0.00</sub-text>
      </sub-flex>
    </sub-stack>
  </sub-stack>

  <sub-card id="pay-card">
    <sub-form>
      <form id="checkout" novalidate aria-labelledby="pay-title">
        <sub-stack gap="4">
          <sub-heading level="3" size="4" id="pay-title">Payment details</sub-heading>
          <sub-input type="email" name="email" label="Email" autocomplete="email" example="ada@acme.com" required></sub-input>
          <sub-segmented name="method" label="Payment method" value="card" block required>
            <sub-option value="card">Card</sub-option>
            <sub-option value="sepa">SEPA Direct Debit</sub-option>
          </sub-segmented>
          <div data-method="card">
            <sub-stack gap="4">
              <sub-input name="number" label="Card number" autocomplete="cc-number" inputmode="numeric" pattern="[0-9 ]{12,23}" example="4242 4242 4242 4242" required></sub-input>
              <sub-grid columns="2">
                <sub-input name="expiry" label="Expiry date" autocomplete="cc-exp" inputmode="numeric" pattern="(0[1-9]|1[0-2]) ?/ ?[0-9]{2}" example="04 / 29" hint="MM / YY" required></sub-input>
                <sub-input name="cvc" label="Security code" autocomplete="cc-csc" inputmode="numeric" pattern="[0-9]{3,4}" maxlength="4" hint="3 or 4 digits" required></sub-input>
              </sub-grid>
              <sub-input name="cardholder" label="Name on card" autocomplete="cc-name" required></sub-input>
            </sub-stack>
          </div>
          <div data-method="sepa" hidden>
            <sub-input name="iban" label="IBAN" autocomplete="off" example="ES91 2100 0418 4502 0005 1332" hint="Spaces are fine" pattern="[A-Z]{2}[0-9]{2}[A-Z0-9 ]{10,32}"></sub-input>
          </div>
          <sub-grid columns="2">
            <sub-select name="country" label="Country or region" value="es" required>
              <sub-option value="es">Spain</sub-option>
              <sub-option value="fr">France</sub-option>
              <sub-option value="de">Germany</sub-option>
              <sub-option value="pt">Portugal</sub-option>
              <sub-option value="gb">United Kingdom</sub-option>
            </sub-select>
            <sub-input name="postal" label="Postal code" autocomplete="postal-code" required></sub-input>
          </sub-grid>
          <sub-checkbox name="save" label="Save my details for faster checkout"></sub-checkbox>
          <sub-button type="submit" block loading-label="Processing payment">Start free trial</sub-button>
          <sub-flex align="center" gap="2">
            <sub-icon name="lock"></sub-icon>
            <sub-text tone="muted" size="sm">Encrypted payment. Nothing is charged before 15 December; cancel any time.</sub-text>
          </sub-flex>
        </sub-stack>
      </form>
    </sub-form>
  </sub-card>

  <div id="paid" hidden>
    <sub-card>
      <sub-result status="success" heading="Your trial has started" subtitle="The receipt is on its way to your email. Acme Pro is ready to use." level="3">
        <sub-button slot="actions" href="#dashboard">Go to the dashboard</sub-button>
      </sub-result>
    </sub-card>
  </div>
</sub-grid>
`,
  tokens: ["button", "field", "card", "segmented"],
  keyboard: [
    ["Arrow keys", "Payment method: card or SEPA Direct Debit"],
    ["Enter", "Pays; with 3 or more errors an error summary lists them with links"],
  ],
  setup(preview, log) {
    const form = preview.querySelector<HTMLFormElement>('#checkout')
    const card = preview.querySelector<HTMLElement>('#pay-card')
    const paid = preview.querySelector<HTMLElement>('#paid')
    const method = preview.querySelector<HTMLElement & { value: string }>('sub-segmented[name="method"]')
    if (!form || !card || !paid || !method) return
    // The fields of the method not chosen are hidden and not required, so they never block the payment
    const showMethod = () => {
      for (const part of preview.querySelectorAll<HTMLElement>('[data-method]')) {
        const on = part.dataset.method === method.value
        part.hidden = !on
        for (const field of part.querySelectorAll<HTMLElement & { required: boolean }>('sub-input')) field.required = on
      }
      log(`Payment method: ${method.value === 'card' ? 'card' : 'SEPA Direct Debit'}`)
    }
    method.addEventListener('change', showMethod)
    form.closest('sub-form')?.addEventListener('submit', (event) => {
      if (event.defaultPrevented) return
      event.preventDefault()
      const pay = form.querySelector<HTMLElementTagNameMap['sub-button']>('sub-button[type="submit"]')!
      pay.loading = true
      setTimeout(() => {
        pay.loading = false
        card.hidden = true
        paid.hidden = false
        // the result replaces the form: move focus to it, as after a page load
        moveFocus(paid.querySelector('sub-result'))
        log('Payment accepted: the result says what happened and what to do next')
      }, 1100)
    })
  },
} satisfies Demo

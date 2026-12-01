import { defineBadge } from '@sub/core/badge'
import { defineButton } from '@sub/core/button'
import { defineCard } from '@sub/core/card'
import { defineCheckbox } from '@sub/core/checkbox'
import { defineDescriptions } from '@sub/core/descriptions'
import { defineDivider } from '@sub/core/divider'
import { defineFlex } from '@sub/core/flex'
import { moveFocus } from '@sub/core/focus'
import { defineForm } from '@sub/core/form'
import { defineGrid } from '@sub/core/grid'
import { defineHeading } from '@sub/core/heading'
import { defineInput } from '@sub/core/input'
import { defineLayout } from '@sub/core/layout'
import { defineResult } from '@sub/core/result'
import { defineSegmented } from '@sub/core/segmented'
import { defineSelect } from '@sub/core/select'
import { defineText } from '@sub/core/text'
import type { Demo } from '../demo'

export default {
  id: "example-checkout",
  title: "Checkout",
  group: "Examples",
  description: "A one-page checkout in the style of hosted payment pages: the order summary next to the payment form, card fields with the right autofill tokens and number keyboards, and a result that says what happened.",
  define: () => {
    defineLayout()
    defineGrid()
    defineCard()
    defineHeading()
    defineText()
    defineBadge()
    defineDescriptions()
    defineDivider()
    defineFlex()
    defineForm()
    defineInput()
    defineSelect()
    defineSegmented()
    defineCheckbox()
    defineButton()
    defineResult()
  },
  html: `
<sub-grid class="wide" style="--sub-grid-min: 18rem">
  <sub-stack gap="4">
    <sub-flex align="center" gap="2" wrap>
      <sub-heading level="3" size="5">Acme Pro</sub-heading>
      <sub-badge variant="info">14-day trial</sub-badge>
    </sub-flex>
    <sub-text size="xl" strong>EUR 49.00 <sub-text tone="muted" size="sm">per month</sub-text></sub-text>
    <sub-descriptions heading="Order summary" level="4">
      <sub-desc label="Acme Pro, 5 seats">EUR 45.00</sub-desc>
      <sub-desc label="Priority support">EUR 4.00</sub-desc>
      <sub-desc label="VAT (21%, reverse charge)">EUR 0.00</sub-desc>
      <sub-desc label="Due today">EUR 0.00 (trial)</sub-desc>
    </sub-descriptions>
    <sub-text tone="muted" size="sm">You will be charged EUR 49.00 on 15 December, then monthly. Cancel any time before.</sub-text>
  </sub-stack>

  <sub-card heading="Pay with card" level="3" id="pay-card">
    <sub-form>
      <form id="checkout" novalidate>
        <sub-stack gap="4">
          <sub-input type="email" name="email" label="Email" autocomplete="email" example="ada@acme.com" required></sub-input>
          <sub-segmented name="method" label="Payment method" value="card" required>
            <sub-option value="card">Card</sub-option>
            <sub-option value="sepa">SEPA debit</sub-option>
          </sub-segmented>
          <div data-method="card">
            <sub-stack gap="4">
              <sub-input name="number" label="Card number" autocomplete="cc-number" inputmode="numeric" pattern="[0-9 ]{12,23}" example="4242 4242 4242 4242" required></sub-input>
              <sub-grid columns="2">
                <sub-input name="expiry" label="Expiry (MM / YY)" autocomplete="cc-exp" inputmode="numeric" pattern="(0[1-9]|1[0-2]) ?/ ?[0-9]{2}" example="04 / 29" required></sub-input>
                <sub-input name="cvc" label="Security code" autocomplete="cc-csc" inputmode="numeric" pattern="[0-9]{3,4}" maxlength="4" hint="3 or 4 digits on the back" required></sub-input>
              </sub-grid>
              <sub-input name="cardholder" label="Name on card" autocomplete="cc-name" required></sub-input>
            </sub-stack>
          </div>
          <div data-method="sepa" hidden>
            <sub-input name="iban" label="IBAN" autocomplete="off" example="ES91 2100 0418 4502 0005 1332" hint="Spaces are fine" pattern="[A-Z]{2}[0-9]{2}[A-Z0-9 ]{10,32}"></sub-input>
          </div>
          <sub-grid columns="2">
            <sub-select name="country" label="Country" value="es" required>
              <sub-option value="es">Spain</sub-option>
              <sub-option value="fr">France</sub-option>
              <sub-option value="de">Germany</sub-option>
              <sub-option value="pt">Portugal</sub-option>
              <sub-option value="gb">United Kingdom</sub-option>
            </sub-select>
            <sub-input name="postal" label="Postal code" autocomplete="postal-code" required></sub-input>
          </sub-grid>
          <sub-checkbox name="save" label="Save my details for faster checkout"></sub-checkbox>
          <sub-button type="submit" block loading-label="Processing payment">Start trial</sub-button>
          <sub-text tone="muted" size="sm">Secure payment. Your card is not charged until the trial ends.</sub-text>
        </sub-stack>
      </form>
    </sub-form>
  </sub-card>

  <div id="paid" hidden>
    <sub-result status="success" heading="Your trial has started" subtitle="We sent the receipt to your email. Acme Pro is ready to use." level="3">
      <sub-button slot="actions" href="#dashboard">Go to the dashboard</sub-button>
    </sub-result>
  </div>
</sub-grid>
`,
  tokens: ["button", "field", "card", "segmented"],
  keyboard: [
    ["Arrow keys", "Payment method: Card or SEPA debit"],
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
      log(`Payment method: ${method.value === 'card' ? 'card' : 'SEPA debit'}`)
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

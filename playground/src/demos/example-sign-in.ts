import { defineAlert } from '@sub/core/alert'
import { defineButton } from '@sub/core/button'
import { defineCard } from '@sub/core/card'
import { defineCheckbox } from '@sub/core/checkbox'
import { defineDivider } from '@sub/core/divider'
import { defineFlex } from '@sub/core/flex'
import { defineForm } from '@sub/core/form'
import { defineHeading } from '@sub/core/heading'
import { defineInput } from '@sub/core/input'
import { defineLayout } from '@sub/core/layout'
import { defineLink } from '@sub/core/link'
import { defineText } from '@sub/core/text'
import type { Demo } from '../demo'

export default {
  id: "example-sign-in",
  title: "SaaS sign-in",
  group: "Examples",
  description: "A product sign-in page: single sign-on first, email and password with autofill tokens, show password, remember me, a loading state and a wrong-password error that says what to do.",
  define: () => {
    defineLayout()
    defineHeading()
    defineCard()
    defineButton()
    defineDivider()
    defineForm()
    defineInput()
    defineCheckbox()
    defineFlex()
    defineLink()
    defineAlert()
    defineText()
  },
  html: `
<sub-flex direction="column" align="center" gap="6" class="wide" style="padding-block: var(--sub-space-8)">
  <sub-flex direction="column" align="center" gap="3" style="text-align: center">
    <svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" style="color: var(--sub-color-text)"><rect width="24" height="24" rx="6" fill="currentColor"/><path d="M12 5l6 10.5H6z" style="fill: var(--sub-color-surface)"/></svg>
    <sub-heading level="3" size="3">Sign in to Acme</sub-heading>
    <sub-text tone="muted">Welcome back. Use your work account or your email.</sub-text>
  </sub-flex>

  <sub-card style="inline-size: min(100%, 26rem); --sub-card-padding: var(--sub-space-6)">
    <sub-stack gap="4">
      <sub-stack gap="2">
        <sub-button variant="secondary" block data-sso="Google">Continue with Google</sub-button>
        <sub-button variant="secondary" block data-sso="GitHub">Continue with GitHub</sub-button>
      </sub-stack>
      <sub-divider label="or"></sub-divider>
      <div id="sign-in-error" hidden>
        <sub-alert variant="error" heading="That email and password do not match">Check them and try again, or reset your password.</sub-alert>
      </div>
      <sub-form>
        <form id="sign-in" novalidate aria-label="Sign in with email">
          <sub-stack gap="4">
            <sub-input type="email" name="email" label="Email" autocomplete="email" example="ada@acme.com" required></sub-input>
            <sub-input type="password" name="password" label="Password" autocomplete="current-password" hint="In this example any password works except “wrong”" required></sub-input>
            <sub-flex justify="between" align="center" gap="2" wrap>
              <sub-checkbox name="remember" label="Remember me"></sub-checkbox>
              <sub-text style="font-size: var(--sub-checkbox-label-size)"><sub-link href="#forgot">Forgot password?</sub-link></sub-text>
            </sub-flex>
            <sub-button type="submit" block loading-label="Signing in">Sign in</sub-button>
          </sub-stack>
        </form>
      </sub-form>
    </sub-stack>
  </sub-card>

  <sub-text tone="muted">New to Acme? <sub-link href="#sign-up">Create an account</sub-link></sub-text>
  <sub-text tone="muted" size="sm" style="max-inline-size: 26rem; text-align: center">By signing in you agree to our terms of service and privacy policy.</sub-text>
  <sub-flex justify="center" gap="6" wrap>
    <sub-text size="sm"><sub-link href="#terms">Terms</sub-link></sub-text>
    <sub-text size="sm"><sub-link href="#privacy">Privacy</sub-link></sub-text>
    <sub-text size="sm"><sub-link href="#help">Help</sub-link></sub-text>
  </sub-flex>
</sub-flex>
`,
  tokens: ["button", "field", "card"],
  keyboard: [
    ["Tab", "Single sign-on, then email, password (with its Show button), remember me, the reset link and Sign in"],
    ["Enter", "Submits from any field; with errors, focus goes to the first one"],
  ],
  setup(preview, log) {
    const form = preview.querySelector<HTMLFormElement>('#sign-in')
    const submit = preview.querySelector<HTMLElementTagNameMap['sub-button']>('#sign-in sub-button[type="submit"]')
    const error = preview.querySelector<HTMLElement>('#sign-in-error')
    if (!form || !submit || !error) return
    for (const sso of preview.querySelectorAll<HTMLElement>('[data-sso]')) sso.addEventListener('click', () => log(`Single sign-on with ${sso.dataset.sso}`))
    // <sub-form> blocks an invalid submit and moves focus; a valid one is ours to handle
    form.closest('sub-form')?.addEventListener('submit', (event) => {
      if (event.defaultPrevented) return
      event.preventDefault()
      error.hidden = true
      submit.loading = true
      const data = new FormData(form)
      setTimeout(() => {
        submit.loading = false
        if (String(data.get('password')) === 'wrong') {
          // the error alert is role=alert: showing it announces it
          error.hidden = false
          log('Wrong password: the error says what to do and keeps what was typed')
        } else {
          log(`Signed in as ${String(data.get('email'))}${data.get('remember') ? ', remembered' : ''}`)
        }
      }, 900)
    })
  },
} satisfies Demo

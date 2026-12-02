import { LitElement, css, html, nothing } from 'lit'
import { messages } from './shared/messages'
import { baseStyles, focusStyles, iconStyles, nestedRadius, visuallyHidden } from './shared/styles'
import { define, emit, markSlotted } from './shared/utils'
import { iconCheckCircleFill, iconClose, iconErrorFill, iconInfoFill, iconWarningFill } from './shared/material-icons'

export type AlertVariant = 'info' | 'success' | 'warning' | 'error'

const GLYPH = { info: iconInfoFill, success: iconCheckCircleFill, warning: iconWarningFill, error: iconErrorFill } as const
const LABEL: Record<AlertVariant, string> = { info: 'Information', success: 'Success', warning: 'Warning', error: 'Error' }

/**
 * Inline message banner. Severity is icon + text + border, never colour alone.
 * `error` is announced assertively (`role="alert"`); the rest politely (`role="status"`).
 * Never auto-dismisses. System errors: say what happened, why, and what to do (put the action in
 * `slot="actions"`: "Try again", "Contact support"), without codes or stack traces.
 * @fires {CustomEvent} sub-dismiss - The user dismissed the alert
 */
export class SubAlert extends LitElement {
  static override shadowRootOptions: ShadowRootInit = { mode: 'open', delegatesFocus: true }

  static override properties = {
    variant: { type: String, reflect: true },
    heading: { type: String },
    dismissible: { type: Boolean },
  }

  declare variant: AlertVariant
  declare heading: string
  declare dismissible: boolean

  constructor() {
    super()
    this.variant = 'info'
    this.heading = ''
    this.dismissible = false
  }

  static override styles = [
    baseStyles,
    focusStyles,
    iconStyles,
    visuallyHidden,
    css`
      :host {
        display: block;
        font-family: var(--sub-font-sans);
        color: var(--sub-color-text);
      }

      /* The severity is told by the icon (a different shape per variant), the hidden "Error:" prefix and the words,
         never by colour alone (WCAG 1.4.1): so no coloured stripe is needed. The edge is a quiet tint of the
         variant colour, the tinted background groups the content, and the icon carries the colour (3:1). */
      .alert {
        --_c: var(--sub-color-info);
        --_bg: var(--sub-color-info-subtle);
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        gap: var(--sub-alert-gap);
        align-items: start;
        padding: var(--sub-alert-padding);
        border: var(--sub-alert-border-width) solid var(--sub-alert-border-color, color-mix(in srgb, var(--_c) 32%, var(--_bg)));
        border-inline-start-width: var(--sub-alert-accent-width);
        border-radius: var(--sub-alert-radius);
        background: var(--_bg);
      }

      :host([variant='success']) .alert {
        --_c: var(--sub-color-success);
        --_bg: var(--sub-color-success-subtle);
      }

      :host([variant='warning']) .alert {
        --_c: var(--sub-color-warning);
        --_bg: var(--sub-color-warning-subtle);
      }

      :host([variant='error']) .alert {
        --_c: var(--sub-color-danger);
        --_bg: var(--sub-color-danger-subtle);
      }

      .glyph {
        color: var(--_c);
        margin-block-start: 0.125rem;
      }

      .heading {
        margin: 0 0 var(--sub-space-1);
        color: var(--sub-color-text);
        font-size: inherit; /* the same size as the message: the weight makes it the title */
        font-weight: var(--sub-weight-semibold);
        line-height: var(--sub-leading-snug);
      }

      .content {
        line-height: var(--sub-leading-normal);
      }

      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--sub-target-gap);
        margin-block-start: var(--sub-space-3);
      }

      :host(:not([has-actions])) .actions {
        display: none;
      }

      .dismiss {
        display: grid;
        place-items: center;
        inline-size: var(--sub-target-size);
        block-size: var(--sub-target-size);
        margin: calc(var(--sub-space-3) * -1);
        padding: 0;
        border: 0;
        border-radius: ${nestedRadius('var(--sub-alert-radius)', 'var(--sub-alert-border-width) - var(--sub-alert-padding) + var(--sub-space-3)')};
        background: transparent;
        color: inherit;
        cursor: pointer;
      }

      @media (hover: hover) {
        .dismiss:hover {
          background: var(--sub-color-surface-hover);
        }
      }
    `,
  ]

  #dismiss = (): void => {
    this.hidden = true
    emit(this, 'sub-dismiss')
  }

  protected override render() {
    const glyph = GLYPH[this.variant]()
    return html`<div class="alert" part="alert" role=${this.variant === 'error' ? 'alert' : 'status'}>
      <span class="glyph">${glyph}</span>
      <div class="content">
        ${this.heading ? html`<p class="heading">${this.heading}</p>` : html`<span class="sr-only">${LABEL[this.variant]}: </span>`}
        <slot></slot>
        <div class="actions"><slot name="actions" @slotchange=${markSlotted}></slot></div>
      </div>
      ${this.dismissible
        ? html`<button class="dismiss" type="button" aria-label=${messages.close} @click=${this.#dismiss}>${iconClose()}</button>`
        : nothing}
    </div>`
  }
}

export function defineAlert(): void {
  define('sub-alert', SubAlert)
}

declare global {
  interface HTMLElementTagNameMap {
    'sub-alert': SubAlert
  }
}

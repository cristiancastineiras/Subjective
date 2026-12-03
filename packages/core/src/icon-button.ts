import { LitElement, css, html, nothing } from 'lit'
import { iconPath, iconsLoaded, loadIcons, renderIcon } from './shared/icons'
import { baseStyles, focusStyles, iconStyles } from './shared/styles'
import { define, warn } from './shared/utils'
import { defineTooltip } from './tooltip'
import type { ButtonVariant } from './button'

/**
 * Icon-only button. `label` is REQUIRED: it is the accessible name (`aria-label`) and the tooltip.
 * Use only for universal icons (close, search, print...); otherwise use <sub-button> with text.
 *
 * Icon: `icon="close"` (built-in set) or slot your own `<svg>` (it is hidden from assistive tech).
 * Toggle (bold, favourite): set `toggle`, then `pressed` reflects the state (`aria-pressed`).
 *
 * Badge (notifications, cart): `badge="3"` draws a count over the icon, `badge=""` a dot. It is part of the
 * accessible name and the tooltip in words: `badge-label="3 unread"` (defaults to the badge itself), so
 * "Notifications, 3 unread" is what everyone gets, not a red dot only some can see.
 */
export class SubIconButton extends LitElement {
  static override shadowRootOptions: ShadowRootInit = { mode: 'open', delegatesFocus: true }

  static override properties = {
    label: { type: String },
    icon: { type: String },
    variant: { type: String, reflect: true },
    shortcut: { type: String },
    badge: { type: String, reflect: true },
    badgeLabel: { type: String, attribute: 'badge-label' },
    toggle: { type: Boolean },
    pressed: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
  }

  declare label: string
  declare icon: string
  declare variant: ButtonVariant
  /** Shown in the tooltip only, e.g. "Ctrl+B" */
  declare shortcut: string
  /** A count over the icon ("3", "99+"); empty string for a dot; unset for none */
  declare badge: string | undefined
  /** The badge in words, added to the name: "3 unread" */
  declare badgeLabel: string
  declare toggle: boolean
  declare pressed: boolean
  declare disabled: boolean

  constructor() {
    super()
    this.label = ''
    this.icon = ''
    this.variant = 'tertiary'
    this.shortcut = ''
    this.badge = undefined
    this.badgeLabel = ''
    this.toggle = false
    this.pressed = false
    this.disabled = false
  }

  static override styles = [
    baseStyles,
    focusStyles,
    iconStyles,
    css`
      :host {
        display: inline-block;
      }

      button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        /* 20px glyph inside a 44px hit area */
        inline-size: var(--sub-icon-button-size);
        block-size: var(--sub-icon-button-size);
        padding: 0;
        border: var(--sub-icon-button-border-width) solid transparent;
        border-radius: var(--sub-icon-button-radius);
        background: transparent;
        color: var(--sub-color-text);
        cursor: pointer;
        touch-action: manipulation;
      }

      :host([variant='secondary']) button {
        background: var(--sub-color-surface);
        border-color: var(--sub-color-border);
      }

      :host([variant='primary']) button {
        background: var(--sub-color-accent);
        color: var(--sub-color-on-accent);
      }

      :host([variant='danger']) button {
        background: var(--sub-color-danger-solid);
        color: var(--sub-color-on-danger-solid);
      }

      @media (hover: hover) {
        button:enabled:hover {
          background: var(--sub-color-surface-hover);
        }

        :host([variant='primary']) button:enabled:hover {
          background: var(--sub-color-accent-hover);
        }

        :host([variant='danger']) button:enabled:hover {
          background: var(--sub-color-danger-solid-hover);
        }
      }

      /* Pressed toggle: filled + inset ring (not colour alone) */
      button[aria-pressed='true'] {
        background: var(--sub-color-accent-subtle);
        color: var(--sub-color-on-accent-subtle);
        box-shadow: inset 0 0 0 var(--sub-icon-button-border-width) var(--sub-color-accent);
      }

      button:disabled {
        background: var(--sub-color-disabled);
        color: var(--sub-color-on-disabled);
        cursor: not-allowed;
      }

      button {
        position: relative;
      }

      /* the count sits on the icon's corner, ringed in the surface colour so it reads against any icon */
      .badge {
        position: absolute;
        inset-block-start: var(--sub-space-1);
        inset-inline-end: var(--sub-space-1);
        display: grid;
        place-items: center;
        min-inline-size: 1.25rem;
        block-size: 1.25rem;
        padding-inline: 0.3125rem;
        border: 2px solid var(--sub-color-surface);
        border-radius: var(--sub-radius-full);
        background: var(--sub-icon-button-badge-color, var(--sub-color-danger-solid));
        color: var(--sub-color-on-danger-solid);
        font: var(--sub-weight-bold) 0.75rem / 1 var(--sub-font-sans);
        font-variant-numeric: tabular-nums;
        pointer-events: none;
      }

      .badge.dot {
        min-inline-size: 0.75rem;
        block-size: 0.75rem;
        padding: 0;
        inset-block-start: calc(var(--sub-space-2) + 1px);
        inset-inline-end: calc(var(--sub-space-2) + 1px);
      }

      @media (forced-colors: active) {
        .badge {
          border-color: Canvas;
          background: CanvasText;
          color: Canvas;
        }
      }

      ::slotted(svg),
      .icon {
        inline-size: var(--sub-icon-button-icon-size);
        block-size: var(--sub-icon-button-icon-size);
      }

      @media (forced-colors: active) {
        button:disabled {
          border-color: GrayText;
          color: GrayText;
        }
      }
    `,
  ]

  protected override firstUpdated(): void {
    if (!this.label) warn('<sub-icon-button> needs a "label": an icon alone has no accessible name.')
  }

  #hideSlottedIcons = (event: Event): void => {
    for (const el of (event.target as HTMLSlotElement).assignedElements()) {
      el.setAttribute('aria-hidden', 'true')
      el.setAttribute('focusable', 'false')
    }
  }

  /** The name: the label, then the badge in words */
  get #name(): string {
    const words = this.badgeLabel || this.badge || ''
    return words ? `${this.label}, ${words}` : this.label
  }

  protected override render() {
    const name = this.#name
    const tip = this.shortcut ? `${name} (${this.shortcut})` : name
    const badge = this.badge === undefined || this.badge === null ? nothing : html`<span class="badge ${this.badge ? '' : 'dot'}" part="badge" aria-hidden="true">${this.badge}</span>`
    return html`<button
        id="btn"
        type="button"
        part="button"
        aria-label=${name}
        aria-pressed=${this.toggle ? String(this.pressed) : nothing}
        ?disabled=${this.disabled}
      >
        ${this.icon && iconPath(this.icon)
          ? renderIcon(this.icon)
          : this.icon && !iconsLoaded()
            ? html`<span class="icon" aria-hidden="true"></span>`
            : html`<slot @slotchange=${this.#hideSlottedIcons}></slot>`}
        ${badge}
      </button>
      ${this.disabled ? nothing : html`<sub-tooltip for="btn" decorative>${tip}</sub-tooltip>`}`
  }

  protected override willUpdate(): void {
    // named icons come from a chunk loaded on demand: keep the icon's size until it arrives, then draw it
    if (this.icon && !iconsLoaded()) void loadIcons().then(() => this.requestUpdate())
  }

  override connectedCallback(): void {
    super.connectedCallback()
    defineTooltip()
    this.addEventListener('click', this.#onClick)
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.removeEventListener('click', this.#onClick)
  }

  #onClick = (): void => {
    if (this.toggle && !this.disabled) this.pressed = !this.pressed
  }
}

export function defineIconButton(): void {
  defineTooltip()
  define('sub-icon-button', SubIconButton)
}

declare global {
  interface HTMLElementTagNameMap {
    'sub-icon-button': SubIconButton
  }
}

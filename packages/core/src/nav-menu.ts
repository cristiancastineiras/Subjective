import { LitElement, css, html, nothing, type PropertyValues } from 'lit'
import { ChildrenController } from './shared/children'
import { baseStyles, focusInset, focusStyles, iconStyles } from './shared/styles'
import { define } from './shared/utils'
import { iconKeyboardArrowDown } from './shared/material-icons'
import { forwardClick } from './shared/navigate'
import { iconPath, iconsLoaded, loadIcons, renderIcon } from './shared/icons'
import { placeNear } from './shared/position'

/**
 * Site / app navigation (SUB "Menu"). A `nav` of links with optional groups, using the disclosure
 * pattern (a button with `aria-expanded` reveals a nested list), NOT the ARIA `menu` role (that is for
 * application menus: see <sub-menu>). Mark the current page with `aria-current="page"` on its link.
 *
 *   <sub-nav-menu label="Main">
 *     <a href="/" aria-current="page" data-icon="home">Dashboard</a>
 *     <sub-nav-group label="Reports"><a href="/sales">Sales</a></sub-nav-group>
 *   </sub-nav-menu>
 *
 * `orientation="horizontal"` lays the top level in a row (an app header); its groups open as dropdown panels that
 * close with Esc (focus back on the group button), when focus leaves them or on a press elsewhere.
 * `data-icon="<name>"` on a link draws a decorative icon of the built-in set before its text.
 * Tab walks links; Enter/Space opens a group. The current page is a filled row (vertical) or a short underline
 * (horizontal), always with a heavier weight: a shape and a weight, never colour alone.
 * @fires {CustomEvent<{ href: string; url: string }>} sub-navigate - A link inside the component was clicked; cancelable: cancel it to route it yourself (see configure({ navigate }))
 */
export class SubNavMenu extends LitElement {
  static override properties = {
    label: { type: String },
    orientation: { type: String, reflect: true },
    _open: { state: true },
  }

  declare label: string
  declare orientation: 'vertical' | 'horizontal'
  declare _open: Set<string>

  readonly #items = new ChildrenController<HTMLElement>(this, 'a, sub-nav-group', ['href', 'aria-current', 'label', 'data-icon'])

  constructor() {
    super()
    this.label = ''
    this.orientation = 'vertical'
    this._open = new Set()
  }

  static override styles = [
    baseStyles,
    focusStyles,
    iconStyles,
    css`
      :host {
        display: block;
        font-family: var(--sub-font-sans);
      }

      ul {
        display: grid;
        gap: var(--sub-nav-menu-gap);
        margin: 0;
        padding: 0;
        list-style: none;
      }

      :host([orientation='horizontal']) > nav > ul {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
      }

      ul ul {
        margin-block-start: var(--sub-nav-menu-gap);
        padding-inline-start: var(--sub-nav-menu-indent);
      }

      a,
      button {
        position: relative;
        display: flex;
        gap: var(--sub-space-2);
        align-items: center;
        justify-content: space-between;
        inline-size: 100%;
        min-block-size: var(--sub-nav-menu-min-size);
        padding-inline: var(--sub-nav-menu-padding-inline);
        border: 0;
        border-radius: var(--sub-nav-menu-radius);
        background: transparent;
        color: var(--sub-color-text);
        font: var(--sub-weight-medium) var(--sub-text-md) / var(--sub-leading-normal) var(--sub-font-sans);
        text-align: start;
        text-decoration: none;
        white-space: nowrap;
        cursor: pointer;
        transition: background-color var(--sub-duration-fast) var(--sub-ease-standard);
      }

      @media (hover: hover) {
        a:hover,
        button:hover {
          background: var(--sub-color-surface-hover);
        }
      }

      /* The current page, vertical: a filled row and a heavier weight (the fill is a shape, the weight is a second
         cue: never colour alone). No stripe: the row itself is the indicator. */
      a[aria-current='page'],
      a[aria-current='page']:hover {
        background: var(--sub-color-accent-subtle);
        color: var(--sub-color-on-accent-subtle);
        font-weight: var(--sub-weight-semibold);
      }

      /* A closed group that holds the current page says so with its weight */
      button.holds-current {
        font-weight: var(--sub-weight-semibold);
      }

      /* Horizontal: the top level is a bar of tabs-like links; the current one is underlined by a short bar that
         sits under its label (a shape, plus the weight), and groups open as a dropdown panel over the page. */
      :host([orientation='horizontal']) > nav > ul > li {
        position: relative;
      }

      :host([orientation='horizontal']) > nav > ul > li > a[aria-current='page'],
      :host([orientation='horizontal']) > nav > ul > li > a[aria-current='page']:hover {
        color: var(--sub-color-text);
      }

      :host([orientation='horizontal']) > nav > ul > li > a[aria-current='page']:not(:hover) {
        background: transparent;
      }

      :host([orientation='horizontal']) > nav > ul > li > a[aria-current='page']::after,
      :host([orientation='horizontal']) button.holds-current::after {
        content: '';
        position: absolute;
        inset-inline: var(--sub-nav-menu-padding-inline);
        inset-block-end: 0;
        /* a border, not a background: it stays visible in forced-colours mode */
        border-block-end: var(--sub-nav-menu-indicator-width) solid var(--sub-color-accent);
        border-radius: var(--sub-nav-menu-indicator-width);
      }

      /* a popover in the top layer, placed under its button: no ancestor's overflow can clip it */
      :host([orientation='horizontal']) > nav > ul > li > ul {
        position: fixed;
        inset: auto;
        min-inline-size: 13rem;
        margin: 0;
        padding: var(--sub-space-1);
        border: var(--sub-surface-border-width) solid var(--sub-popup-border-color, var(--sub-color-border));
        border-radius: var(--sub-surface-radius);
        background: var(--sub-color-surface-raised);
        box-shadow: var(--sub-shadow-popup, none);
      }

      /* closed: the popover rule of the browser would lose to our display: grid */
      :host([orientation='horizontal']) ul[popover]:not(:popover-open) {
        display: none;
      }

      /* concentric with the panel */
      :host([orientation='horizontal']) > nav > ul > li > ul a {
        border-radius: max(var(--sub-nested-radius-min), calc(var(--sub-surface-radius) - var(--sub-surface-border-width) - var(--sub-space-1)));
      }

      ${focusInset('a, button')}

      .text {
        display: inline-flex;
        gap: var(--sub-space-3);
        align-items: center;
        min-inline-size: 0;
      }

      .text .icon {
        color: var(--sub-color-muted);
      }

      [aria-current='page'] .icon {
        color: inherit;
      }

      .chev {
        display: grid;
        transition: rotate var(--sub-duration-base) var(--sub-ease-standard);
      }

      [aria-expanded='true'] .chev {
        rotate: 180deg;
      }

      @media (forced-colors: active) {
        a[aria-current='page'] {
          text-decoration: underline;
          text-decoration-thickness: 2px;
          text-underline-offset: 0.25em;
        }
      }
    `,
  ]

  override connectedCallback(): void {
    super.connectedCallback()
    document.addEventListener('pointerdown', this.#outside)
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback()
    document.removeEventListener('pointerdown', this.#outside)
    this.#watch(false)
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // switching layout closes whatever was open (a dropdown and an inline group are different things)
    if (changed.has('orientation') && changed.get('orientation') !== undefined) this._open = new Set()
  }

  protected override updated(): void {
    let any = false
    for (const list of this.renderRoot.querySelectorAll<HTMLElement>('ul[popover]')) {
      const open = this._open.has(list.id)
      if (open && !list.matches(':popover-open')) list.showPopover?.()
      if (!open && list.matches(':popover-open')) list.hidePopover?.()
      any ||= open
    }
    this.#reposition()
    this.#watch(any)
  }

  #watching = false

  /** Keep open dropdowns attached to their buttons while the page scrolls or resizes */
  #watch(on: boolean): void {
    if (on === this.#watching) return
    this.#watching = on
    const method = on ? 'addEventListener' : 'removeEventListener'
    window[method]('scroll', this.#reposition, { capture: true, passive: true } as AddEventListenerOptions)
    window[method]('resize', this.#reposition)
  }

  #reposition = (): void => {
    for (const list of this.renderRoot.querySelectorAll<HTMLElement>('ul[popover]:popover-open')) {
      const button = this.renderRoot.querySelector<HTMLElement>(`button[aria-controls="${list.id}"]`)
      if (button) placeNear(button, list, 'bottom', 'start', 4)
    }
  }

  get #dropdowns(): boolean {
    return this.orientation === 'horizontal'
  }

  /** Horizontal groups are dropdowns: a press anywhere else closes them (APG disclosure navigation) */
  #outside = (event: PointerEvent): void => {
    if (this.#dropdowns && this._open.size && !event.composedPath().includes(this)) this._open = new Set()
  }

  #close(id: string, focusButton: boolean): void {
    if (!this._open.has(id)) return
    const next = new Set(this._open)
    next.delete(id)
    this._open = next
    if (focusButton) this.renderRoot.querySelector<HTMLElement>(`button[aria-controls="${id}"]`)?.focus()
  }

  #link(a: HTMLElement, group?: string) {
    return html`<a
      href=${a.getAttribute('href') ?? '#'}
      @click=${(e: MouseEvent) => {
        forwardClick(this, e, a)
        // a chosen link closes its dropdown
        if (group && this.#dropdowns) this.#close(group, false)
      }}
      aria-current=${a.getAttribute('aria-current') ?? nothing}
      ><span class="text">${this.#icon(a.dataset.icon)}${a.textContent?.trim()}</span></a
    >`
  }

  /** A named icon from the built-in set (loaded on demand: room is kept until it arrives) */
  #icon(name: string | undefined) {
    if (!name) return nothing
    if (iconPath(name)) return renderIcon(name)
    if (!iconsLoaded()) void loadIcons().then(() => this.requestUpdate())
    return html`<span class="icon" aria-hidden="true"></span>`
  }

  #toggle(id: string): void {
    const next = new Set(this.#dropdowns ? [] : this._open) // one dropdown at a time
    this._open.has(id) ? next.delete(id) : next.add(id)
    this._open = next
  }

  #onKey = (event: KeyboardEvent, id: string): void => {
    if (event.key !== 'Escape' || !this._open.has(id) || !this.#dropdowns) return
    event.stopPropagation()
    this.#close(id, true)
  }

  #onFocusOut = (event: FocusEvent, id: string): void => {
    const li = event.currentTarget as HTMLElement
    // focus left the group (Tab past its last link): a dropdown closes; a vertical group stays as the user left it
    if (this.#dropdowns && !li.contains(event.relatedTarget as Node | null)) this.#close(id, false)
  }

  protected override render() {
    return html`<nav aria-label=${this.label}>
      <ul>
        ${this.#items.elements.map((el, i) => {
          if (el.localName !== 'sub-nav-group') return html`<li>${this.#link(el)}</li>`
          const links = [...el.querySelectorAll<HTMLElement>(':scope > a')]
          const id = `g${i}`
          const holdsCurrent = links.some((a) => a.getAttribute('aria-current') === 'page')
          // Vertical: a group that contains the current page starts open. Horizontal: dropdowns open only on demand.
          const open = this._open.has(id) || (holdsCurrent && !this.#dropdowns)
          return html`<li @keydown=${(e: KeyboardEvent) => this.#onKey(e, id)} @focusout=${(e: FocusEvent) => this.#onFocusOut(e, id)}>
            <button type="button" class=${holdsCurrent ? 'holds-current' : ''} aria-expanded=${open ? 'true' : 'false'} aria-controls=${id} @click=${() => this.#toggle(id)}>
              <span class="text">${this.#icon(el.dataset.icon)}${el.getAttribute('label')}</span><span class="chev">${iconKeyboardArrowDown()}</span>
            </button>
            <ul id=${id} popover=${this.#dropdowns ? 'manual' : nothing} ?hidden=${!open && !this.#dropdowns}>
              ${links.map((a) => html`<li>${this.#link(a, id)}</li>`)}
            </ul>
          </li>`
        })}
      </ul>
    </nav>`
  }
}

/** Group of links inside <sub-nav-menu>. Renders nothing itself (the menu draws the disclosure). */
export class SubNavGroup extends LitElement {
  static override properties = { label: { type: String } }
  declare label: string
  constructor() {
    super()
    this.label = ''
  }
  static override styles = css`
    :host {
      display: none;
    }
  `
  protected override render() {
    return nothing
  }
}

export function defineNavMenu(): void {
  define('sub-nav-group', SubNavGroup)
  define('sub-nav-menu', SubNavMenu)
}

declare global {
  interface HTMLElementTagNameMap {
    'sub-nav-menu': SubNavMenu
    'sub-nav-group': SubNavGroup
  }
}

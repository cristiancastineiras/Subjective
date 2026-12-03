import { LitElement, css, html, nothing, type PropertyValues } from 'lit'
import { live } from 'lit/directives/live.js'
import { OptionsController, defineOption, type OptionData } from './option'
import { filterItems, groupItems, highlight, listboxStyles, renderGroups } from './shared/listbox'
import { iconArrowForward, iconSearch } from './shared/material-icons'
import { messages } from './shared/messages'
import { navigateTo } from './shared/navigate'
import { baseStyles, focusInset, iconStyles, visuallyHidden } from './shared/styles'
import { define, emit } from './shared/utils'
import { matchesShortcut } from './keys'

/**
 * Command palette: a modal search over commands and pages. Open it with your own button (`show()`) and,
 * optionally, a keyboard shortcut for the whole page (`shortcut="mod+k"`: Ctrl+K, or ⌘K on Apple devices; put
 * the same value in the opener's `aria-keyshortcuts` / `<sub-icon-button shortcut>` so people can find it).
 *
 * Items are `<sub-option>`: a `value` fires `sub-select`, an `href` navigates (offered to your router first:
 * `sub-navigate` / `configure({ navigate })`), `group` lists them under a heading and `description` is a second
 * line that is searched too.
 *
 * Pattern: a modal `<dialog>` (inert page, focus kept inside, Esc closes, focus returns to the opener) holding a
 * combobox with a grouped listbox (`aria-activedescendant`): the caret stays in the search field while Up/Down
 * move, Enter runs the highlighted command, typing filters (accents and case ignored) and the number of results
 * is announced once typing settles. On phones it covers the screen.
 * @fires {CustomEvent<{ value: string; label: string }>} sub-select - A command without `href` was run
 * @fires {CustomEvent<{ href: string; url: string }>} sub-navigate - A command with `href` was run; cancelable: cancel it to route it yourself (see configure({ navigate }))
 * @fires {Event} close - The palette closed
 */
export class SubCommand extends LitElement {
  static override properties = {
    label: { type: String },
    placeholder: { type: String },
    shortcut: { type: String },
    open: { type: Boolean, reflect: true },
    _query: { state: true },
    _active: { state: true },
    _status: { state: true },
  }

  /** Accessible name of the palette and its search field, e.g. "Search Acme" */
  declare label: string
  /** Visible prompt in the empty field (defaults to `label`) */
  declare placeholder: string
  /** Page-wide shortcut that opens (and closes) it, e.g. `mod+k` */
  declare shortcut: string
  declare open: boolean
  declare _query: string
  declare _active: number
  declare _status: string

  readonly #options = new OptionsController(this)
  #settleTimer: ReturnType<typeof setTimeout> | undefined

  constructor() {
    super()
    this.label = ''
    this.placeholder = ''
    this.shortcut = ''
    this.open = false
    this._query = ''
    this._active = -1
    this._status = ''
  }

  static override styles = [
    baseStyles,
    iconStyles,
    visuallyHidden,
    listboxStyles,
    css`
      :host {
        display: contents;
      }

      dialog {
        inline-size: min(var(--sub-command-width), calc(100vw - 2rem));
        max-inline-size: none;
        max-block-size: min(var(--sub-command-max-height), calc(100dvh - 2 * var(--sub-command-offset)));
        margin: var(--sub-command-offset) auto auto;
        padding: 0;
        border: var(--sub-command-border-width) solid var(--sub-popup-border-color, var(--sub-color-border));
        border-radius: var(--sub-command-radius);
        box-shadow: var(--sub-shadow-overlay, none);
        background: var(--sub-color-surface-raised);
        color: var(--sub-color-text);
        font-family: var(--sub-font-sans);
        overflow: hidden;
      }

      dialog[open] {
        display: flex;
        flex-direction: column;
      }

      dialog::backdrop {
        background: var(--sub-color-overlay);
      }

      .search {
        display: flex;
        flex: none;
        gap: var(--sub-space-1);
        align-items: center;
        padding: var(--sub-space-2);
        border-block-end: var(--sub-border-width-thin) solid var(--sub-color-border-subtle);
      }

      .search > .icon {
        margin-inline-start: var(--sub-space-2);
        color: var(--sub-color-muted);
      }

      input {
        flex: 1;
        min-inline-size: 0;
        min-block-size: var(--sub-target-size);
        padding: 0 var(--sub-space-2);
        border: 0;
        border-radius: max(var(--sub-nested-radius-min), calc(var(--sub-command-radius) - var(--sub-command-border-width) - var(--sub-space-2)));
        outline: none;
        background: transparent;
        color: inherit;
        font: var(--sub-weight-regular) var(--sub-text-lg) / var(--sub-leading-normal) var(--sub-font-sans);
      }

      input::placeholder {
        color: var(--sub-color-muted);
        opacity: 1;
      }

      ${focusInset('input')}

      .list {
        flex: 1;
        padding: var(--sub-listbox-padding);
      }

      .option .go {
        color: var(--sub-color-muted);
      }

      .option[data-active] .go {
        color: inherit;
      }

      .empty {
        margin: 0;
        padding: var(--sub-space-8) var(--sub-space-4);
        color: var(--sub-color-muted);
        text-align: center;
      }

      .hint {
        flex: none;
        margin: 0;
        padding: var(--sub-space-2) var(--sub-space-4);
        border-block-start: var(--sub-border-width-thin) solid var(--sub-color-border-subtle);
        color: var(--sub-color-muted);
        font-size: var(--sub-text-sm);
      }

      @media (width < 40rem) {
        dialog {
          inline-size: 100vw;
          block-size: 100dvh;
          max-block-size: 100dvh;
          margin: 0;
          border: 0;
          border-radius: 0;
        }
      }
    `,
  ]

  override connectedCallback(): void {
    super.connectedCallback()
    // capture: the palette's shortcut wins over page handlers of the same keys
    window.addEventListener('keydown', this.#onShortcut, true)
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback()
    window.removeEventListener('keydown', this.#onShortcut, true)
    clearTimeout(this.#settleTimer)
  }

  /** Open the palette with an empty search, focus in the field */
  show(): void {
    this._query = ''
    this._status = ''
    this.open = true
  }

  hide(): void {
    this.open = false
  }

  toggle(): void {
    this.open ? this.hide() : this.show()
  }

  get #dialog(): HTMLDialogElement | null {
    return this.renderRoot.querySelector('dialog')
  }

  /** The visible commands, in the order they are drawn (grouped) */
  get #results(): OptionData[] {
    return groupItems(filterItems(this.#options.options, this._query)).flatMap(([, list]) => list)
  }

  #first(list = this.#results): number {
    return list.findIndex((o) => !o.disabled)
  }

  #onShortcut = (event: KeyboardEvent): void => {
    if (!this.shortcut || event.repeat || !matchesShortcut(event, this.shortcut)) return
    event.preventDefault()
    event.stopPropagation()
    this.toggle()
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('open') && this.open) this._active = this.#first()
  }

  protected override updated(changed: PropertyValues<this>): void {
    const dialog = this.#dialog
    if (changed.has('open') && dialog) {
      if (this.open && !dialog.open) {
        dialog.showModal()
        this.renderRoot.querySelector('input')?.focus()
      } else if (!this.open && dialog.open) dialog.close()
    }
    if (changed.has('_active') && this._active >= 0) this.renderRoot.querySelector(`#cmd-${this._active}`)?.scrollIntoView({ block: 'nearest' })
  }

  #onInput = (event: Event): void => {
    this._query = (event.target as HTMLInputElement).value
    const list = this.#results
    this._active = this.#first(list)
    // say how many once the typing settles, not on every key
    clearTimeout(this.#settleTimer)
    this.#settleTimer = setTimeout(() => {
      const n = this.#results.length
      this._status = n ? messages.results(n) : messages.noResultsFor(this._query.trim())
    }, 450)
  }

  #move(dir: 1 | -1): void {
    const list = this.#results
    for (let step = 1; step <= list.length; step++) {
      const i = (((this._active + dir * step) % list.length) + list.length) % list.length
      if (!list[i]?.disabled) {
        this._active = i
        return
      }
    }
  }

  #onKey = (event: KeyboardEvent): void => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        this.#move(1)
        break
      case 'ArrowUp':
        event.preventDefault()
        this.#move(-1)
        break
      case 'Enter': {
        const item = this.#results[this._active]
        if (item) {
          event.preventDefault()
          this.#run(item)
        }
        break
      }
    }
  }

  #run(item: OptionData): void {
    if (item.disabled) return
    this.hide()
    if (item.href) navigateTo(this, item.href)
    else emit(this, 'sub-select', { value: item.value, label: item.label })
  }

  #onClose = (): void => {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }

  /** A press on the dimmed page (the dialog's own box, outside its content) closes it */
  #onDialogClick = (event: MouseEvent): void => {
    if (event.target === event.currentTarget) this.hide()
  }

  protected override render() {
    const results = this.#results
    const query = this._query.trim()
    const row = (item: OptionData) => {
      const i = results.indexOf(item)
      return html`<div
        id="cmd-${i}"
        class="option"
        role="option"
        aria-selected=${i === this._active ? 'true' : 'false'}
        aria-disabled=${item.disabled ? 'true' : nothing}
        ?data-active=${i === this._active}
        @pointerdown=${(e: Event) => e.preventDefault()}
        @pointermove=${() => !item.disabled && this._active !== i && (this._active = i)}
        @click=${() => this.#run(item)}
      >
        <span class="text"><span>${highlight(item.label, query)}</span>${item.description ? html`<span class="desc">${highlight(item.description, query)}</span>` : nothing}</span>
        ${item.href ? html`<span class="go">${iconArrowForward()}</span>` : nothing}
      </div>`
    }
    return html`<dialog part="dialog" aria-label=${this.label} @close=${this.#onClose} @click=${this.#onDialogClick}>
      <div class="search" part="search">
        ${iconSearch()}
        <input
          type="text"
          role="combobox"
          aria-label=${this.label}
          aria-expanded="true"
          aria-controls="list"
          aria-autocomplete="list"
          aria-activedescendant=${this._active >= 0 && results[this._active] ? `cmd-${this._active}` : nothing}
          aria-describedby="hint"
          autocomplete="off"
          spellcheck="false"
          placeholder=${this.placeholder || this.label}
          .value=${live(this._query)}
          @input=${this.#onInput}
          @keydown=${this.#onKey}
        />
      </div>
      <div id="list" class="list" role="listbox" aria-label=${this.label} part="list">${renderGroups(results, row, 'cmd')}</div>
      ${results.length ? nothing : html`<p class="empty" aria-hidden="true">${query ? messages.noResultsFor(query) : messages.noResults}</p>`}
      <p class="hint" id="hint">${messages.commandHint}</p>
      <div class="sr-only" aria-live="polite">${this._status}</div>
    </dialog>`
  }
}

export function defineCommand(): void {
  defineOption()
  define('sub-command', SubCommand)
}

declare global {
  interface HTMLElementTagNameMap {
    'sub-command': SubCommand
  }
}

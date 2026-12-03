import { css, html, nothing } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'
import { live } from 'lit/directives/live.js'
import type { SubCalendar } from './calendar'
import { addDays, parseIso, toIso, unavailableTest } from './shared/dates'
import { SubFormControl, formControlStyles, type FormValue } from './shared/form-control'
import { messages, registerMessages, type DateFieldMessages, type MessageContext } from './shared/messages'
import { autoUpdate, placeNear, type Placement } from './shared/position'
import { bottomSheet, isSheet, sheetHeadStyles, sheetHeader } from './shared/sheet'
import { define } from './shared/utils'
import { iconCalendarMonth } from './shared/material-icons'

/** `20261126`, `2026/11/26`, `2026.11.26` -> `2026-11-26` (phone number pads have no "-"); anything else is kept */
const normalizeDate = (raw: string): string => {
  const parts = raw.trim().match(/^(\d{4})[-/. ]?(\d{2})[-/. ]?(\d{2})$/)
  return parts ? `${parts[1]}-${parts[2]}-${parts[3]}` : raw
}

const supportsPopover = typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.showPopover === 'function'

const fieldMessages: DateFieldMessages = {
  startDate: 'Start date',
  endDate: 'End date',
  rangeOrder: (c) => `${c.label}: the end date must be on or after the start date`,
  dateUnavailable: (c) => `${c.label}: that date is not available - choose another`,
}
registerMessages(fieldMessages)

/**
 * The calendar comes in its own chunk, fetched once a picker is on the page: a form with a date field does not wait
 * for it at first load, and it is there by the time anyone opens it (opening waits for it if not).
 */
let calendar: Promise<void> | undefined
const loadCalendar = (): Promise<void> => (calendar ??= import('./calendar').then((m) => m.defineCalendar()))

/**
 * Date field: a typeable text field (`yyyy-mm-dd`, so keyboard users never need the picker) plus a button that opens a
 * calendar. `mode="range"` makes it a date range picker: two typeable fields (start and end) and a two-month calendar;
 * the value is an ISO 8601 interval, `2026-11-03/2026-11-10`.
 *
 * The calendar is a non-modal popover: Esc closes it and returns focus to where it was opened from (the field after
 * Alt+Down, the button after a click or tap). `min` / `max` are ISO dates; `unavailable`, `unavailable-days` and
 * `isDateUnavailable` take out days exactly as in <sub-calendar>, and a typed date that the calendar would not allow is
 * an error too. The value submitted is always ISO; digits alone (`20261126`) are accepted and formatted. On small
 * screens the calendar is a bottom sheet (one month) with the field's name and a Done button.
 * @fires {Event} change - The value changed (native event: works with any framework and form library)
 */
export class SubDatePicker extends SubFormControl {
  static override properties = {
    value: { type: String },
    mode: { type: String, reflect: true },
    min: { type: String },
    max: { type: String },
    locale: { type: String },
    months: { type: Number },
    caption: { type: String },
    weekNumbers: { type: Boolean, attribute: 'week-numbers' },
    firstDay: { type: Number, attribute: 'first-day' },
    unavailable: { type: String },
    unavailableDays: { type: String, attribute: 'unavailable-days' },
    isDateUnavailable: { attribute: false },
    _open: { state: true },
  }

  /** ISO date; with `mode="range"`, `start/end` */
  declare value: string
  /** `single` (default) or `range` */
  declare mode: 'single' | 'range'
  declare min: string
  declare max: string
  declare locale: string
  /** Months in the calendar. Default: 1, or 2 for a range (always 1 in the phone sheet) */
  declare months: number | undefined
  /** `label` or `dropdown` (month and year drop-downs: birth dates and other far dates) */
  declare caption: 'label' | 'dropdown'
  declare weekNumbers: boolean
  declare firstDay: number | undefined
  /** Dates and ISO ranges that cannot be picked: `2026-12-24, 2026-12-28/2026-12-31` */
  declare unavailable: string
  /** Weekdays that cannot be picked, 0 = Sunday ... 6 = Saturday */
  declare unavailableDays: string
  declare isDateUnavailable: ((date: Date) => boolean) | undefined
  declare _open: boolean

  #default = ''

  constructor() {
    super()
    this.value = ''
    this.mode = 'single'
    this.min = ''
    this.max = ''
    this.locale = navigator.language
    this.months = undefined
    this.caption = 'label'
    this.weekNumbers = false
    this.firstDay = undefined
    this.unavailable = ''
    this.unavailableDays = ''
    this.isDateUnavailable = undefined
    this._open = false
  }

  static override styles = [
    ...formControlStyles,
    css`
      .wrap {
        display: flex;
        align-items: stretch;
      }

      .control {
        flex: 1;
        min-inline-size: 0;
        font-variant-numeric: tabular-nums;
      }

      /* the field next to the button shares its edge */
      .control.last {
        border-inline-end: 0;
        border-start-end-radius: 0;
        border-end-end-radius: 0;
      }

      .sep {
        display: grid;
        place-items: center;
        padding-inline: var(--sub-space-2);
        color: var(--sub-color-muted);
      }

      .open {
        flex: none;
        display: grid;
        place-items: center;
        inline-size: var(--sub-field-min-size);
        min-block-size: var(--sub-field-min-size);
        padding: 0;
        border: var(--sub-field-border-width) solid var(--sub-color-border);
        border-start-end-radius: var(--sub-field-radius);
        border-end-end-radius: var(--sub-field-radius);
        background: var(--sub-color-surface-hover);
        color: var(--sub-color-text);
        cursor: pointer;
      }

      .open:disabled {
        background: var(--sub-color-disabled);
        color: var(--sub-color-on-disabled);
        cursor: not-allowed;
      }

      .pop {
        position: fixed;
        inset: auto;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        /* a short window (landscape phone, zoom): the calendar scrolls inside instead of leaving the screen */
        max-block-size: calc(100dvh - 1rem);
        max-inline-size: calc(100vw - 1rem);
        overflow: auto;
        z-index: var(--sub-z-dropdown);
      }

      .pop sub-calendar::part(calendar) {
        box-shadow: var(--sub-shadow-popup, none);
      }

      .pop:not([popover]):not([data-open]) {
        display: none;
      }
    `,
    sheetHeadStyles,
    bottomSheet('.pop', '.sheet'),
    css`
      @media (max-width: 40rem) {
        /* the calendar spans the sheet: full-size days within thumb reach */
        .sheet sub-calendar {
          display: flex;
          justify-content: center;
          padding: var(--sub-space-2) 0 var(--sub-space-3);
          --sub-calendar-border-width: 0px;
        }

        .pop sub-calendar::part(calendar) {
          box-shadow: none;
        }
      }
    `,
  ]

  /** Where focus goes back when the calendar closes */
  #returnTo: HTMLElement | null = null

  override connectedCallback(): void {
    super.connectedCallback()
    void loadCalendar()
    this.#default = this.value
    document.addEventListener('pointerdown', this.#onOutside)
  }

  #stopFollowing: (() => void) | undefined
  #placement: Placement | undefined

  #unfollow(): void {
    this.#stopFollowing?.()
    this.#stopFollowing = undefined
    this.#placement = undefined
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.#unfollow()
    document.removeEventListener('pointerdown', this.#onOutside)
  }

  get #range(): boolean {
    return this.mode === 'range'
  }

  /** The two typed parts of a range (each may be unfinished) */
  get #parts(): [string, string] {
    const [a = '', b = ''] = this.value.split('/')
    return [a, b]
  }

  protected control(): HTMLElement | null {
    return this.renderRoot.querySelector('input')
  }
  protected formValue(): FormValue {
    if (!this.#range) return parseIso(this.value) ? this.value : null
    const [a, b] = this.#parts
    return parseIso(a) && parseIso(b) ? this.value : null
  }
  protected resetValue(): void {
    this.value = this.#default
  }
  protected restoreValue(state: FormValue): void {
    this.value = typeof state === 'string' ? state : ''
  }

  #problem: 'order' | 'unavailable' | '' = ''

  protected override customFlags(): ValidityStateFlags {
    this.#problem = ''
    const parts = this.#range ? this.#parts : ([this.value, this.value] as [string, string])
    if (!parts[0] && !parts[1]) return this.required ? { valueMissing: true } : {}
    // half a range is not a range
    if (!parts[0] || !parts[1]) return { valueMissing: true }
    const s = parseIso(parts[0])
    const e = parseIso(parts[1])
    if (!s || !e) return { patternMismatch: true }
    if (s > e) {
      this.#problem = 'order'
      return { customError: true }
    }
    if (this.min && toIso(s) < this.min) return { rangeUnderflow: true }
    if (this.max && toIso(e) > this.max) return { rangeOverflow: true }
    const closed = unavailableTest(this.unavailable, this.unavailableDays, this.isDateUnavailable)
    if (closed) {
      // a range cannot cross a day the calendar would not let you pick (capped: ten years is not a booking)
      for (let d = s, i = 0; d <= e && i < 3660; d = addDays(d, 1), i++) {
        if (closed(d)) {
          this.#problem = 'unavailable'
          return { customError: true }
        }
      }
    }
    return {}
  }
  protected override customErrorMessage(): string {
    const ctx = this.messageContext()
    return this.#problem === 'order' ? messages.rangeOrder(ctx) : this.#problem === 'unavailable' ? messages.dateUnavailable(ctx) : ''
  }
  protected override messageContext(): MessageContext {
    return { label: this.label, kind: 'text', example: toIso(new Date()), min: this.min, max: this.max }
  }

  get #pop(): HTMLElement | null {
    return this.renderRoot.querySelector('.pop')
  }

  async #show(from: HTMLElement | null): Promise<void> {
    await loadCalendar()
    const pop = this.#pop
    const anchor = this.renderRoot.querySelector('.wrap')
    if (!pop || !anchor || this._open) return
    this._open = true
    this.#returnTo = from
    if (supportsPopover) pop.showPopover()
    else pop.setAttribute('data-open', '')
    // attached to the field while open (a bottom sheet on small screens: no placement)
    this.#stopFollowing = autoUpdate(() => {
      if (isSheet()) pop.style.top = pop.style.left = pop.style.maxBlockSize = ''
      else this.#placement = placeNear(anchor, pop, 'bottom', 'start', 4, 8, { current: this.#placement, fitHeight: true, minHeight: 160 })
    }, [anchor, pop])
    const cal = this.renderRoot.querySelector<SubCalendar>('sub-calendar')
    cal?.showValue()
    cal?.focusDay()
  }

  #hide(returnFocus = true): void {
    const pop = this.#pop
    if (!this._open || !pop) return
    this._open = false
    this.#unfollow()
    if (supportsPopover && pop.matches(':popover-open')) pop.hidePopover()
    pop.removeAttribute('data-open')
    // back to the opener: the button after a tap does not pop up the phone keyboard
    if (returnFocus) this.#returnTo?.focus()
  }

  #onBlur = (): void => {
    const formatted = this.#range ? this.#parts.map(normalizeDate).join('/') : normalizeDate(this.value)
    if (formatted !== this.value && formatted !== '/') {
      this.value = formatted
      this.dispatchEvent(new Event('change', { bubbles: true }))
    }
    this.onControlBlur()
  }

  #onOutside = (e: Event): void => {
    if (this._open && !e.composedPath().includes(this)) this.#hide(false)
  }

  #onInput = (e: Event, part?: 0 | 1): void => {
    const typed = (e.target as HTMLInputElement).value
    if (part === undefined) this.value = typed
    else {
      const parts = this.#parts
      // "/" separates the two dates in the value: typed inside one of them it is a date separator
      parts[part] = typed.replaceAll('/', '-')
      this.value = parts[0] || parts[1] ? parts.join('/') : ''
    }
  }

  #input(id: string, value: string, part: 0 | 1 | undefined, last: boolean) {
    const named = part === undefined ? undefined : `label ${part === 0 ? 'start' : 'end'}-name`
    return html`<input
      id=${id}
      class="control ${last ? 'last' : ''}"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      placeholder=${messages.dateFormat}
      pattern="\\d{4}-\\d{2}-\\d{2}"
      .value=${live(value)}
      ?required=${this.required}
      ?disabled=${this.isDisabled}
      aria-labelledby=${ifDefined(named)}
      aria-invalid=${this.displayedError ? 'true' : nothing}
      aria-describedby=${ifDefined(this.describedBy())}
      @input=${(e: Event) => this.#onInput(e, part)}
      @keydown=${(e: KeyboardEvent) => e.altKey && e.key === 'ArrowDown' && (e.preventDefault(), void this.#show(e.currentTarget as HTMLElement))}
      @blur=${this.#onBlur}
    />`
  }

  protected override render() {
    const range = this.#range
    const [a, b] = this.#parts
    // inside the phone sheet one month fits; in a popover a range gets two
    const months = this._open && isSheet() ? 1 : (this.months ?? (range ? 2 : 1))
    return html`<div class="field">
      ${this.renderLabel()} ${this.renderHint()}
      <div class="wrap">
        ${range
          ? html`${this.#input('control', a, 0, false)}<span class="sep" aria-hidden="true">–</span>${this.#input('end', b, 1, true)}
              <span id="start-name" hidden>${messages.startDate}</span><span id="end-name" hidden>${messages.endDate}</span>`
          : this.#input('control', this.value, undefined, true)}
        <button
          class="open"
          type="button"
          aria-label=${messages.chooseDate}
          aria-expanded=${this._open ? 'true' : 'false'}
          ?disabled=${this.isDisabled}
          @click=${(e: Event) => (this._open ? this.#hide() : void this.#show(e.currentTarget as HTMLElement))}
        >
          ${iconCalendarMonth()}
        </button>
        <div
          class="pop"
          popover=${supportsPopover ? 'manual' : nothing}
          role="dialog"
          aria-label=${this.label ? `${messages.chooseDate}: ${this.label}` : messages.chooseDate}
          @keydown=${(e: KeyboardEvent) => e.key === 'Escape' && (e.stopPropagation(), this.#hide())}
        >
          <div class="scrim" aria-hidden="true" @click=${() => this.#hide()}></div>
          <div class="sheet">
            ${sheetHeader(this.label || messages.chooseDate, messages.done, () => this.#hide())}
            <sub-calendar
              mode=${range ? 'range' : 'single'}
              value=${range ? (parseIso(a) && parseIso(b) ? this.value : '') : this.value}
              min=${this.min}
              max=${this.max}
              locale=${this.locale}
              months=${months}
              caption=${this.caption}
              ?week-numbers=${this.weekNumbers}
              first-day=${ifDefined(this.firstDay ?? undefined)}
              unavailable=${this.unavailable}
              unavailable-days=${this.unavailableDays}
              .isDateUnavailable=${this.isDateUnavailable}
              @sub-select=${(e: CustomEvent<{ value: string }>) => {
                this.value = e.detail.value
                this.dispatchEvent(new Event('change', { bubbles: true }))
                this.#hide()
              }}
            ></sub-calendar>
          </div>
        </div>
      </div>
      ${this.renderError()}
    </div>`
  }
}

export function defineDatePicker(): void {
  define('sub-date-picker', SubDatePicker)
}

declare global {
  interface HTMLElementTagNameMap {
    'sub-date-picker': SubDatePicker
  }
}

import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from 'lit'
import { addDays, parseIso, parseRange, toIso, unavailableTest } from './shared/dates'
import { messages, registerMessages, type CalendarMessages } from './shared/messages'
import { baseStyles, focusStyles, iconStyles, visuallyHidden } from './shared/styles'
import { define, emit } from './shared/utils'
import { iconChevronLeft, iconChevronRight, iconKeyboardArrowDown } from './shared/material-icons'

export { addDays, parseIso, parseRange, toIso, unavailableTest }

const calendarMessages: CalendarMessages = {
  month: 'Month',
  year: 'Year',
  weekShort: 'Wk',
  week: 'Week',
  dayLabel: (date, s) =>
    [s.today ? `Today, ${date}` : date, s.info, s.selected && 'selected', s.unavailable && 'unavailable'].filter(Boolean).join(', '),
  rangeStarted: (start) => `Starts ${start}. Now choose the end date.`,
  rangeSelected: (start, end) => `Selected from ${start} to ${end}`,
  rangeCancelled: 'Range selection cancelled',
  datesSelected: (n) => (n === 1 ? '1 date selected' : `${n} dates selected`),
}
registerMessages(calendarMessages)

// ---- dates (local calendar days, never times) ---------------------------------------------------------

const addMonths = (d: Date, n: number) => {
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1)
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()
  return new Date(t.getFullYear(), t.getMonth(), Math.min(d.getDate(), last))
}
const monthOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1)
const monthIndex = (d: Date) => d.getFullYear() * 12 + d.getMonth()
const parseMonth = (v: string): Date | null => parseIso(`${v}-01`)
const isoMonth = (d: Date) => toIso(d).slice(0, 7)
const upperFirst = (s: string, locale: string) => s.charAt(0).toLocaleUpperCase(locale) + s.slice(1)

// CLDR: the regions whose week starts on Sunday or Saturday (the rest, and ISO 8601, start on Monday). Only used where
// the browser cannot say it (Intl.Locale weekInfo).
const SUNDAY = 'AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'
const SATURDAY = 'AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'
type WeekInfo = { firstDay: number; minimalDays: number }

/** First day of the week (0 = Sunday) and the days the first week of a year needs, for a locale */
export function weekInfo(locale: string): WeekInfo {
  try {
    const l = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => Partial<WeekInfo>; weekInfo?: Partial<WeekInfo> }
    const info = l.getWeekInfo?.() ?? l.weekInfo
    const region = l.maximize().region ?? ''
    const firstDay = info?.firstDay !== undefined ? info.firstDay % 7 : region.length !== 2 ? 1 : SUNDAY.includes(region) ? 0 : SATURDAY.includes(region) ? 6 : 1
    // minimalDays left the standard (browsers stopped giving it): ISO 8601 where weeks start on Monday, else 1 January
    return { firstDay, minimalDays: info?.minimalDays ?? (firstDay === 1 ? 4 : 1) }
  } catch {
    return { firstDay: 1, minimalDays: 4 }
  }
}

/** Week of the year: ISO 8601 when weeks start on Monday and need 4 days (Europe), "the week of 1 January" in the US */
export function weekNumber(d: Date, { firstDay, minimalDays }: WeekInfo): number {
  const weekStart = (x: Date) => addDays(x, -((x.getDay() - firstDay + 7) % 7))
  const firstWeek = (y: number) => weekStart(new Date(y, 0, minimalDays))
  const s = weekStart(d)
  let y = d.getFullYear()
  if (s >= firstWeek(y + 1)) y += 1
  else if (s < firstWeek(y)) y -= 1
  return Math.round((s.getTime() - firstWeek(y).getTime()) / 604_800_000) + 1
}

export type CalendarMode = 'single' | 'range' | 'multiple'

/** What one day is, worked out once per render */
interface DayState {
  iso: string
  today: boolean
  outside: boolean
  selected: boolean
  start: boolean
  end: boolean
  middle: boolean
  /** Explicitly unavailable: `unavailable`, `unavailable-days`, `isDateUnavailable` */
  unavailable: boolean
  /** Cannot be picked right now: unavailable, outside min/max, or past an unavailable day while making a range */
  blocked: boolean
  preview: boolean
  info: string | undefined
}

/**
 * Date calendar in the shape of react-day-picker (shadcn/ui) with the behaviour of React Aria: one, several or a range
 * of dates, one or more months, a month/year drop-down, week numbers and unavailable dates.
 *
 * It follows the ARIA date-grid pattern: one tab stop (the focused day), arrows by day/week, Home/End to the start/end
 * of the week, PageUp/PageDown by month (Shift: year), Enter/Space to pick. Days are buttons named with their full date
 * ("Today, Thursday, 26 November 2026, selected"). Unavailable days stay focusable (`aria-disabled`) so arrowing over
 * them never loses focus; the focus never leaves `min`/`max`. A range is two picks with a live preview between them;
 * it cannot cross an unavailable day, and Esc drops a half-made one. Month changes from the buttons or the drop-downs
 * are announced; the first day of the week and the week numbers follow `locale`.
 *
 * Values are ISO strings: `2026-11-26` (single), `2026-11-03/2026-11-10` (range, an ISO 8601 interval),
 * `2026-11-03,2026-11-05` (multiple).
 * @slot footer - Below the months: presets, a legend or a note
 * @csspart calendar - The whole calendar
 * @csspart day - Every day button; also `today`, `selected`, `range-start`, `range-middle`, `range-end`, `unavailable`, `outside`
 * @fires {Event} change - The value changed (native event: works with any framework and form library)
 * @fires {CustomEvent<{ value: string; start?: string; end?: string; dates?: string[] }>} sub-select - A day, a whole range, or a change to a multiple selection
 * @fires {CustomEvent<{ month: string }>} sub-month - The first visible month changed (`yyyy-mm`): load that month's data here
 */
export class SubCalendar extends LitElement {
  static override properties = {
    mode: { type: String, reflect: true },
    value: { type: String, reflect: true },
    min: { type: String },
    max: { type: String },
    locale: { type: String },
    firstDay: { type: Number, attribute: 'first-day' },
    months: { type: Number },
    month: { type: String },
    caption: { type: String },
    weekNumbers: { type: Boolean, attribute: 'week-numbers' },
    unavailable: { type: String },
    unavailableDays: { type: String, attribute: 'unavailable-days' },
    today: { type: String },
    isDateUnavailable: { attribute: false },
    dayInfo: { attribute: false },
    _focus: { state: true },
    _anchor: { state: true },
    _hover: { state: true },
    _live: { state: true },
  }

  /** `single` (default), `range` (two picks: start and end) or `multiple` (each pick toggles a day) */
  declare mode: CalendarMode
  /** ISO date `yyyy-mm-dd`; a range is `start/end`; several dates are separated by commas */
  declare value: string
  /** Earliest date that can be picked or focused (ISO) */
  declare min: string
  /** Latest date that can be picked or focused (ISO) */
  declare max: string
  /** BCP 47 language tag: month and day names, the first day of the week, week numbers */
  declare locale: string
  /** 0 = Sunday ... 6 = Saturday. Default: what the locale uses (Monday in most of Europe, Sunday in the US) */
  declare firstDay: number | undefined
  /** How many months side by side (they wrap on a narrow screen) */
  declare months: number
  /** First visible month, `yyyy-mm`. Default: the month of the value, or of today */
  declare month: string
  /** `label` (default): the month name. `dropdown`: month and year drop-downs, to jump far (birth dates) */
  declare caption: 'label' | 'dropdown'
  /** Show the week of the year (ISO 8601 in most of Europe) before each week */
  declare weekNumbers: boolean
  /** Dates and ISO ranges that cannot be picked: `2026-12-24, 2026-12-28/2026-12-31` */
  declare unavailable: string
  /** Weekdays that cannot be picked, 0 = Sunday ... 6 = Saturday: `0 6` for weekends */
  declare unavailableDays: string
  /** Today's date (ISO). Default: the device's date. Set it for demos, tests and other time zones */
  declare today: string
  /** Any other rule: return true for a day that cannot be picked (a booking already taken) */
  declare isDateUnavailable: ((date: Date) => boolean) | undefined
  /** A short text under the number (a price, a count). It is also read with the day's name */
  declare dayInfo: ((date: Date) => string | null | undefined) | undefined
  declare _focus: Date
  declare _anchor: Date | null
  declare _hover: Date | null
  declare _live: string

  constructor() {
    super()
    this.mode = 'single'
    this.value = ''
    this.min = ''
    this.max = ''
    this.locale = navigator.language
    this.firstDay = undefined
    this.months = 1
    this.month = ''
    this.caption = 'label'
    this.weekNumbers = false
    this.unavailable = ''
    this.unavailableDays = ''
    this.today = ''
    this.isDateUnavailable = undefined
    this.dayInfo = undefined
    this._focus = new Date()
    this._anchor = null
    this._hover = null
    this._live = ''
  }

  static override styles = [
    baseStyles,
    focusStyles,
    iconStyles,
    visuallyHidden,
    css`
      /* Natural size = 7 cells per month; on a narrower screen the cells shrink instead of overflowing */
      :host {
        display: inline-block;
        max-inline-size: 100%;
        font-family: var(--sub-font-sans);
        color: var(--sub-color-text);
      }

      .cal {
        display: grid;
        /* the months may shrink below their natural width (the days shrink with them) */
        grid-template-columns: minmax(0, 1fr);
        gap: var(--sub-space-3);
        max-inline-size: 100%;
        padding: var(--sub-calendar-padding);
        border: var(--sub-calendar-border-width) solid var(--sub-color-border);
        border-radius: var(--sub-calendar-radius);
        background: var(--sub-color-surface);
      }

      .months {
        display: flex;
        flex-wrap: wrap;
        gap: var(--sub-space-3) var(--sub-space-6);
      }

      .month {
        display: grid;
        align-content: start;
        gap: var(--sub-space-2);
        inline-size: calc(var(--_cols) * var(--sub-calendar-cell-size));
        max-inline-size: 100%;
      }

      /* "<  November 2026  >": the arrows sit around the captions (first and last month), never on top of them */
      .caption {
        display: grid;
        grid-template-columns: var(--sub-calendar-cell-size) minmax(0, 1fr) var(--sub-calendar-cell-size);
        align-items: center;
        min-block-size: var(--sub-calendar-cell-size);
      }

      .center {
        grid-column: 2;
        display: flex;
        justify-content: center;
        gap: var(--sub-space-1);
        min-inline-size: 0;
      }

      .title {
        overflow: hidden;
        font-weight: var(--sub-weight-semibold);
        white-space: nowrap;
        text-overflow: ellipsis;
      }

      .nav {
        display: grid;
        place-items: center;
        inline-size: var(--sub-calendar-cell-size);
        block-size: var(--sub-calendar-cell-size);
        padding: 0;
        border: var(--sub-calendar-border-width) solid transparent;
        border-radius: var(--sub-calendar-day-radius);
        background: transparent;
        color: var(--sub-color-text);
        cursor: pointer;
      }

      .next {
        grid-column: 3;
      }

      /* the arrows stay focusable at the end of the range: focus is never thrown back to the page */
      .nav[aria-disabled='true'] {
        color: var(--sub-color-on-disabled);
        cursor: not-allowed;
      }

      .pick {
        position: relative;
        display: inline-grid;
        align-items: center;
        min-inline-size: 0;
      }

      select {
        appearance: none;
        /* as wide as the month shown, not the longest one */
        field-sizing: content;
        min-inline-size: 0;
        text-overflow: ellipsis;
        min-block-size: var(--sub-calendar-cell-size);
        padding-block: 0;
        padding-inline: var(--sub-space-2) calc(2 * var(--sub-space-1) + 1.25rem);
        border: var(--sub-calendar-border-width) solid var(--sub-color-border);
        border-radius: var(--sub-calendar-day-radius);
        background: transparent;
        color: var(--sub-color-text);
        font: var(--sub-weight-semibold) var(--sub-text-md) / 1 var(--sub-font-sans);
        cursor: pointer;
      }

      /* only a long month name may give way, never the year */
      .pick.y {
        flex: none;
      }

      .pick svg {
        position: absolute;
        inset-inline-end: var(--sub-space-1);
        pointer-events: none;
      }

      table {
        inline-size: 100%;
        border-collapse: separate;
        /* no gap across a week: a range is one continuous band */
        border-spacing: 0 var(--sub-calendar-gap);
        margin-block: calc(-1 * var(--sub-calendar-gap));
        table-layout: fixed;
      }

      th {
        block-size: 2rem;
        padding: 0;
        font-size: var(--sub-text-sm);
        font-weight: var(--sub-weight-regular);
        color: var(--sub-color-muted);
        text-transform: capitalize;
      }

      th[scope='row'] {
        font-size: var(--sub-text-xs);
        font-variant-numeric: tabular-nums;
      }

      td {
        position: relative;
        padding: 0;
        text-align: center;
      }

      .cell {
        position: relative;
        border-radius: var(--sub-calendar-day-radius);
      }

      .day {
        position: relative;
        display: grid;
        place-content: center;
        justify-items: center;
        inline-size: 100%;
        min-inline-size: 0;
        block-size: var(--sub-calendar-cell-size);
        padding: 0;
        border: var(--sub-calendar-border-width) solid transparent;
        border-radius: var(--sub-calendar-day-radius);
        background: transparent;
        color: inherit;
        font: var(--sub-weight-regular) var(--sub-text-md) / 1 var(--sub-font-sans);
        font-variant-numeric: tabular-nums;
        cursor: pointer;
      }

      /* the text under a day (a price) is drawn over the button, not inside it: the button's visible text stays the
         number its name starts from, and the name says the text too */
      td.has-info .day {
        padding-block-end: 0.875rem;
      }

      .info {
        position: absolute;
        inset-inline: 0;
        inset-block-end: 0.3125rem;
        overflow: hidden;
        font-size: var(--sub-text-xs);
        line-height: 1;
        color: var(--sub-color-muted);
        white-space: nowrap;
        pointer-events: none;
      }

      td.blocked .info {
        color: var(--sub-color-on-disabled);
      }

      @media (hover: hover) {
        .nav:not([aria-disabled='true']):hover,
        select:hover,
        td:not(.sel, .blocked) .day:hover {
          background: var(--sub-color-surface-hover);
        }
      }

      td.out {
        color: var(--sub-color-muted);
      }

      /* Today: a dot under the number and a bolder number (a shape and a weight, not a colour) */
      td.today .day {
        font-weight: var(--sub-weight-bold);
      }

      td.today:not(.has-info) .day::after {
        content: '';
        position: absolute;
        inset-block-end: 0.3125rem;
        inset-inline: 0;
        margin-inline: auto;
        inline-size: var(--sub-calendar-today-mark-size);
        block-size: var(--sub-calendar-today-mark-size);
        border-radius: 50%;
        corner-shape: round;
        background: currentColor;
      }

      /* the range band behind the days, continuous across the week, rounded where a week or the range ends */
      td.band::before {
        content: '';
        position: absolute;
        inset: 0;
        background: var(--sub-calendar-range-background);
      }

      td.band.start::before {
        inset-inline-start: 50%;
      }

      td.band.end::before {
        inset-inline-end: 50%;
      }

      td.band.row-start:not(.start)::before {
        border-start-start-radius: var(--sub-calendar-day-radius);
        border-end-start-radius: var(--sub-calendar-day-radius);
      }

      td.band.row-end:not(.end)::before {
        border-start-end-radius: var(--sub-calendar-day-radius);
        border-end-end-radius: var(--sub-calendar-day-radius);
      }

      td.middle {
        color: var(--sub-color-on-accent-subtle);
      }

      /* picked days (and the two ends of a range): filled. The fill is on the cell that holds the day and its text, so
         both sit on it (and an auditor sees the background they are read on) */
      td.sel .cell {
        background: var(--sub-color-accent);
        color: var(--sub-color-on-accent);
      }

      td.sel .day {
        font-weight: var(--sub-weight-bold);
      }

      td.sel .info {
        color: var(--sub-color-on-accent);
      }

      td.middle .info {
        color: inherit;
      }

      /* the end a range would have if you picked this day now: an outline, not yet filled */
      td.preview-end:not(.sel) .day {
        border-color: var(--sub-color-accent);
        border-style: dashed;
      }

      td.blocked .day {
        color: var(--sub-color-on-disabled);
        cursor: not-allowed;
      }

      /* taken or closed: struck through, so it reads as "not available" without colour */
      td.unavailable .day .n {
        text-decoration: line-through;
      }

      @media (forced-colors: active) {
        td.sel .cell,
        td.sel .day {
          forced-color-adjust: none;
          background: Highlight;
          color: HighlightText;
        }

        td.band::before {
          background: transparent;
          border-block: 2px solid Highlight;
        }

        td.blocked .day {
          color: GrayText;
        }
      }
    `,
  ]

  // ---- reading the attributes -------------------------------------------------------------------------

  get #week(): WeekInfo {
    const info = weekInfo(this.locale)
    const first = Number(this.firstDay)
    return this.firstDay == null || !Number.isInteger(first) ? info : { ...info, firstDay: ((first % 7) + 7) % 7 }
  }

  get #count(): number {
    return Math.max(1, Math.min(12, Math.trunc(Number(this.months)) || 1))
  }

  /** The value as days: one, the two ends of a range, or a list */
  #dates(): string[] {
    if (this.mode === 'range') {
      const r = parseRange(this.value)
      return r ? r.map(toIso) : []
    }
    if (this.mode === 'multiple') return [...new Set(this.value.split(/[\s,]+/).filter((v) => parseIso(v)))].sort()
    return parseIso(this.value) ? [this.value.trim()] : []
  }

  #todayIso(): string {
    return parseIso(this.today) ? this.today : toIso(new Date())
  }

  #closed: ((d: Date) => boolean) | null = null

  #isUnavailable(d: Date): boolean {
    return this.#closed?.(d) ?? false
  }

  #outOfBounds(iso: string): boolean {
    return (this.min !== '' && iso < this.min) || (this.max !== '' && iso > this.max)
  }

  /** While a range is half made: the nearest unavailable day on each side of its start (a range cannot cross one) */
  #limits: [string, string] | null = null

  #findLimits(anchor: Date): [string, string] {
    const scan = (step: number): string => {
      let d = anchor
      for (let i = 0; i < 3660; i++) {
        d = addDays(d, step)
        const iso = toIso(d)
        if (this.#outOfBounds(iso)) return ''
        if (this.#isUnavailable(d)) return iso
      }
      return ''
    }
    return [scan(-1), scan(1)]
  }

  /** Days that cannot take focus are pulled back inside min / max */
  #clamp(d: Date): Date {
    const iso = toIso(d)
    if (this.min !== '' && iso < this.min) return parseIso(this.min) ?? d
    if (this.max !== '' && iso > this.max) return parseIso(this.max) ?? d
    return d
  }

  get #view(): Date {
    return parseMonth(this.month) ?? monthOf(this._focus)
  }

  /** The first visible month that keeps every visible month inside min / max (when they allow it) */
  #fitView(m: Date): Date {
    let start = monthOf(m)
    const max = parseIso(this.max)
    const min = parseIso(this.min)
    if (max) {
      const last = addMonths(monthOf(max), -(this.#count - 1))
      if (start > last) start = last
    }
    if (min && start < monthOf(min)) start = monthOf(min)
    return start
  }

  #title(m: Date, style: 'long' | 'short' = 'long'): string {
    return upperFirst(new Intl.DateTimeFormat(this.locale, { month: style, year: 'numeric' }).format(m), this.locale)
  }

  #full(d: Date): string {
    return new Intl.DateTimeFormat(this.locale, { dateStyle: 'full' }).format(d)
  }

  // ---- lifecycle ---------------------------------------------------------------------------------------

  #internal = false

  override willUpdate(changed: PropertyValues): void {
    if (changed.has('unavailable') || changed.has('unavailableDays') || changed.has('isDateUnavailable')) {
      this.#closed = unavailableTest(this.unavailable, this.unavailableDays, this.isDateUnavailable)
    }
    if (changed.has('mode') && changed.get('mode') !== undefined) this._anchor = null
    // a value set from outside: show it (and start the keyboard there)
    if ((changed.has('value') || changed.has('mode')) && !this.#internal) {
      const first = parseIso(this.#dates()[0] ?? '')
      if (first) {
        this._focus = first
        const view = parseMonth(this.month)
        const last = view && addMonths(view, this.#count - 1)
        if (!view || !last || monthIndex(first) < monthIndex(view) || monthIndex(first) > monthIndex(last)) this.month = isoMonth(this.#fitView(first))
      }
    }
    this.#internal = false
    if (!parseMonth(this.month)) {
      // nothing to show yet: today (or the nearest day min / max allow)
      if (!this.#dates().length) this._focus = this.#clamp(parseIso(this.#todayIso())!)
      this.month = isoMonth(this.#fitView(this._focus))
    } else if (changed.has('month')) {
      // the keyboard focus target follows the visible months (same day of the month, like the arrows moved it)
      const view = this.#view
      const f = this._focus
      if (monthIndex(f) < monthIndex(view) || monthIndex(f) > monthIndex(view) + this.#count - 1) this._focus = this.#clamp(addMonths(f, monthIndex(view) - monthIndex(f)))
    }
    if (['_anchor', 'unavailable', 'unavailableDays', 'isDateUnavailable', 'min', 'max', 'mode'].some((k) => changed.has(k))) {
      this.#limits = this.mode === 'range' && this._anchor && this.#closed ? this.#findLimits(this._anchor) : null
    }
  }

  /** Back to the value (or today), with no half-made range: what a date picker shows each time it opens */
  showValue(): void {
    this._anchor = null
    this._hover = null
    this._live = ''
    this._focus = this.#clamp(parseIso(this.#dates()[0] ?? '') ?? parseIso(this.#todayIso())!)
    this.month = isoMonth(this.#fitView(this._focus))
  }

  /** Move keyboard focus to the focusable day (the date picker calls it after opening) */
  focusDay(): void {
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('.day[tabindex="0"]')?.focus())
  }

  /** Show another month first; `announce` says it (the buttons and drop-downs: the focus does not move) */
  #showMonth(m: Date, announce: boolean): void {
    const next = this.#fitView(m)
    if (isoMonth(next) === this.month) return
    this.month = isoMonth(next)
    if (announce) this._live = this.#count > 1 ? `${this.#title(next)} - ${this.#title(addMonths(next, this.#count - 1))}` : this.#title(next)
    emit(this, 'sub-month', { month: this.month })
  }

  #move(d: Date): void {
    const f = this.#clamp(d)
    this._focus = f
    const view = this.#view
    if (monthIndex(f) < monthIndex(view)) this.#showMonth(monthOf(f), false)
    else if (monthIndex(f) > monthIndex(view) + this.#count - 1) this.#showMonth(addMonths(monthOf(f), -(this.#count - 1)), false)
    this.focusDay()
  }

  #blocked(d: Date, iso: string, unavailable: boolean): boolean {
    if (unavailable || this.#outOfBounds(iso)) return true
    const lim = this.#limits
    return Boolean(lim && ((lim[0] && iso <= lim[0]) || (lim[1] && iso >= lim[1])))
  }

  #pick(d: Date): void {
    const iso = toIso(d)
    if (this.#blocked(d, iso, this.#isUnavailable(d))) return
    // a day of the next or previous month (shown in a one-month calendar) brings that month in
    const view = this.#view
    if (monthIndex(d) < monthIndex(view) || monthIndex(d) > monthIndex(view) + this.#count - 1) this.#move(d)
    this._focus = d
    const full = (x: Date) => this.#full(x)
    let detail: { value: string; start?: string; end?: string; dates?: string[] }
    if (this.mode === 'range') {
      if (!this._anchor) {
        this._anchor = d
        this._live = messages.rangeStarted(full(d))
        return
      }
      const [s, e] = this._anchor <= d ? [this._anchor, d] : [d, this._anchor]
      this._anchor = null
      this._hover = null
      this.#internal = true
      this.value = `${toIso(s)}/${toIso(e)}`
      this._live = messages.rangeSelected(full(s), full(e))
      detail = { value: this.value, start: toIso(s), end: toIso(e) }
    } else if (this.mode === 'multiple') {
      const dates = new Set(this.#dates())
      if (dates.has(iso)) dates.delete(iso)
      else dates.add(iso)
      this.#internal = true
      this.value = [...dates].sort().join(',')
      this._live = messages.datesSelected(dates.size)
      detail = { value: this.value, dates: [...dates].sort() }
    } else {
      this.#internal = true
      this.value = iso
      detail = { value: iso }
    }
    emit(this, 'sub-select', detail)
    this.dispatchEvent(new Event('change', { bubbles: true }))
  }

  /** Esc while a range is half made drops it (and goes no further: a date picker stays open) */
  cancelRange(): boolean {
    if (!this._anchor) return false
    this._anchor = null
    this._hover = null
    this._live = messages.rangeCancelled
    return true
  }

  #onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      if (this.cancelRange()) {
        event.preventDefault()
        event.stopPropagation()
      }
      return
    }
    const f = this._focus
    const weekStart = (f.getDay() - this.#week.firstDay + 7) % 7
    const map: Record<string, Date> = {
      ArrowLeft: addDays(f, this.#rtl ? 1 : -1),
      ArrowRight: addDays(f, this.#rtl ? -1 : 1),
      ArrowUp: addDays(f, -7),
      ArrowDown: addDays(f, 7),
      Home: addDays(f, -weekStart),
      End: addDays(f, 6 - weekStart),
      PageUp: event.shiftKey ? addMonths(f, -12) : addMonths(f, -1),
      PageDown: event.shiftKey ? addMonths(f, 12) : addMonths(f, 1),
    }
    const next = map[event.key]
    if (next) {
      event.preventDefault()
      this.#move(next)
    }
  }

  get #rtl(): boolean {
    return getComputedStyle(this).direction === 'rtl'
  }

  // ---- render ------------------------------------------------------------------------------------------

  #day(d: Date, m: Date, ctx: { today: string; dates: string[]; preview: [string, string] | null }): DayState {
    const iso = toIso(d)
    const { dates, preview } = ctx
    let start = false
    let end = false
    let middle = false
    let selected = false
    if (preview) {
      start = iso === preview[0]
      end = iso === preview[1]
      middle = iso > preview[0] && iso < preview[1]
      selected = iso === toIso(this._anchor!)
    } else if (this.mode === 'range' && dates.length === 2) {
      start = iso === dates[0]
      end = iso === dates[1]
      middle = iso > dates[0]! && iso < dates[1]!
      selected = start || end || middle
    } else selected = dates.includes(iso)
    const unavailable = this.#isUnavailable(d)
    const info = this.dayInfo?.(d) ?? undefined
    return {
      iso,
      today: iso === ctx.today,
      outside: d.getMonth() !== m.getMonth(),
      selected,
      start,
      end,
      middle,
      unavailable,
      blocked: this.#blocked(d, iso, unavailable),
      preview: Boolean(preview),
      info: info || undefined,
    }
  }

  #caption(m: Date, i: number): TemplateResult {
    const count = this.#count
    const view = this.#view
    const min = parseIso(this.min)
    const max = parseIso(this.max)
    const prevOff = Boolean(min && monthIndex(view) <= monthIndex(min))
    const nextOff = Boolean(max && monthIndex(view) + count - 1 >= monthIndex(max))
    const nav = (cls: string, label: string, off: boolean, step: number, icon: TemplateResult) =>
      html`<button class="nav ${cls}" type="button" aria-label=${label} aria-disabled=${off ? 'true' : nothing} @click=${() => !off && this.#showMonth(addMonths(view, step), true)}>
        ${icon}
      </button>`
    const dropdown = this.caption === 'dropdown' && i === 0
    // with the drop-downs the month name stays as the grid's (hidden) name
    return html`<div class="caption">
      ${i === 0 ? nav('prev', messages.previousMonth, prevOff, -1, iconChevronLeft()) : nothing}
      <div class="center">
        <div class="title" id="title-${i}" ?hidden=${dropdown}>${this.#title(m)}</div>
        ${dropdown ? this.#dropdowns(m) : nothing}
      </div>
      ${i === count - 1 ? nav('next', messages.nextMonth, nextOff, 1, iconChevronRight()) : nothing}
    </div>`
  }

  #dropdowns(m: Date): TemplateResult {
    const year = m.getFullYear()
    const todayYear = Number(this.#todayIso().slice(0, 4))
    const min = parseIso(this.min)
    const max = parseIso(this.max)
    const from = Math.min(min?.getFullYear() ?? todayYear - 100, year)
    const to = Math.max(max?.getFullYear() ?? todayYear + 10, year)
    const monthName = new Intl.DateTimeFormat(this.locale, { month: 'long' })
    const num = new Intl.NumberFormat(this.locale, { useGrouping: false })
    const out = (y: number, mo: number) => Boolean((min && monthIndex(new Date(y, mo, 1)) < monthIndex(min)) || (max && monthIndex(new Date(y, mo, 1)) > monthIndex(max)))
    const select = (label: string, cls: string, value: number, options: TemplateResult[], change: (v: number) => void) =>
      html`<span class="pick ${cls}">
        <select aria-label=${label} .value=${String(value)} @change=${(e: Event) => change(Number((e.target as HTMLSelectElement).value))}>
          ${options}
        </select>
        ${iconKeyboardArrowDown()}
      </span>`
    return html`${select(
      messages.month,
      'm',
      m.getMonth(),
      Array.from({ length: 12 }, (_, mo) => html`<option value=${mo} ?selected=${mo === m.getMonth()} ?disabled=${out(year, mo)}>${upperFirst(monthName.format(new Date(year, mo, 1)), this.locale)}</option>`),
      (mo) => this.#showMonth(new Date(year, mo, 1), false),
    )}
    ${select(
      messages.year,
      'y',
      year,
      Array.from({ length: to - from + 1 }, (_, k) => html`<option value=${from + k} ?selected=${from + k === year}>${num.format(from + k)}</option>`),
      (y) => this.#showMonth(new Date(y, m.getMonth(), 1), false),
    )}`
  }

  #month(m: Date, i: number, ctx: { today: string; dates: string[]; preview: [string, string] | null }): TemplateResult {
    const week = this.#week
    const single = this.#count === 1
    const lead = (m.getDay() - week.firstDay + 7) % 7
    const start = addDays(m, -lead)
    const length = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate()
    // one month: always six weeks with the neighbours' days (the height never jumps). Several: only this month's days
    const rows = single ? 6 : Math.ceil((lead + length) / 7)
    const weeks = Array.from({ length: rows }, (_, w) => Array.from({ length: 7 }, (_, k) => addDays(start, w * 7 + k)))
    const dayName = new Intl.DateTimeFormat(this.locale, { weekday: 'long' })
    const dayShort = new Intl.DateTimeFormat(this.locale, { weekday: 'short' })
    const focusIso = toIso(this._focus)
    const multi = this.mode !== 'single'
    // digits of the locale's own numbering system (Arabic, Thai...), like the names around them
    const num = new Intl.NumberFormat(this.locale, { useGrouping: false })
    return html`<div class="month">
      ${this.#caption(m, i)}
      <table role="grid" aria-labelledby="title-${i}" aria-multiselectable=${multi ? 'true' : nothing} @keydown=${this.#onKey} @pointerleave=${() => (this._hover = null)}>
        <thead>
          <tr>
            ${this.weekNumbers ? html`<th scope="col" abbr=${messages.week}>${messages.weekShort}</th>` : nothing}
            ${weeks[0]!.map((d) => html`<th scope="col" abbr=${dayName.format(d)}>${dayShort.format(d)}</th>`)}
          </tr>
        </thead>
        <tbody>
          ${weeks.map(
            (row) => html`<tr>
              ${this.weekNumbers ? html`<th scope="row"><span class="sr-only">${messages.week} </span>${num.format(weekNumber(row[0]!, week))}</th>` : nothing}
              ${row.map((d, col) => {
                const s = this.#day(d, m, ctx)
                if (s.outside && !single) return html`<td></td>`
                const cls = [
                  s.today && 'today',
                  s.outside && 'out',
                  s.selected && !s.middle && 'sel',
                  s.start && 'start',
                  s.end && 'end',
                  s.middle && 'middle',
                  (s.middle || s.start !== s.end) && 'band',
                  s.preview && (s.start || s.end) && !s.selected && 'preview-end',
                  s.blocked && 'blocked',
                  s.unavailable && 'unavailable',
                  s.info && 'has-info',
                  (col === 0 || (!single && d.getDate() === 1)) && 'row-start',
                  (col === 6 || (!single && d.getDate() === length)) && 'row-end',
                ]
                const part = [
                  'day',
                  s.today && 'today',
                  s.selected && (this.mode !== 'range' || s.start || s.end) && 'selected',
                  s.start && 'range-start',
                  s.middle && 'range-middle',
                  s.end && 'range-end',
                  s.unavailable && 'unavailable',
                  s.outside && 'outside',
                ]
                return html`<td role="gridcell" class=${cls.filter(Boolean).join(' ')} aria-selected=${s.selected ? 'true' : 'false'} aria-current=${s.today ? 'date' : nothing}>
                  <div class="cell">
                  <button
                    type="button"
                    class="day"
                    part=${part.filter(Boolean).join(' ')}
                    data-day=${s.iso}
                    tabindex=${s.iso === focusIso ? '0' : '-1'}
                    aria-label=${messages.dayLabel(this.#full(d), { today: s.today, selected: s.selected, unavailable: s.blocked, info: s.info })}
                    aria-disabled=${s.blocked ? 'true' : nothing}
                    @click=${() => this.#pick(d)}
                    @focus=${() => (this._focus = d)}
                    @pointerenter=${() => this._anchor && (this._hover = d)}
                  >
                    <span class="n">${num.format(d.getDate())}</span>
                  </button>
                  ${s.info ? html`<span class="info" aria-hidden="true">${s.info}</span>` : nothing}
                  </div>
                </td>`
              })}
            </tr>`,
          )}
        </tbody>
      </table>
    </div>`
  }

  protected override render() {
    const view = this.#view
    const anchor = this._anchor
    let preview: [string, string] | null = null
    if (this.mode === 'range' && anchor) {
      // the range so far: from the first pick to the day under the pointer (or the focused day), never past a limit
      let to = this._hover ?? this._focus
      const lim = this.#limits
      const iso = toIso(to)
      if (this.#outOfBounds(iso) || (lim && ((lim[0] && iso <= lim[0]) || (lim[1] && iso >= lim[1])))) to = anchor
      const a = toIso(anchor)
      const b = toIso(to)
      preview = a <= b ? [a, b] : [b, a]
    }
    const ctx = { today: this.#todayIso(), dates: this.#dates(), preview }
    const months = Array.from({ length: this.#count }, (_, i) => addMonths(view, i))
    return html`<div class="cal" part="calendar" style="--_cols: ${this.weekNumbers ? 8 : 7}">
      <div class="months">${months.map((m, i) => this.#month(m, i, ctx))}</div>
      <slot name="footer"></slot>
      <div class="sr-only" aria-live="polite">${this._live}</div>
    </div>`
  }
}

export function defineCalendar(): void {
  define('sub-calendar', SubCalendar)
}

declare global {
  interface HTMLElementTagNameMap {
    'sub-calendar': SubCalendar
  }
}

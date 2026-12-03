import { LitElement, css, html, nothing, svg } from 'lit'
import { messages } from './shared/messages'
import { baseStyles } from './shared/styles'
import { define, warn } from './shared/utils'

/**
 * Sparkline: a word-sized trend line next to a figure (a KPI card, a table cell). It is an image whose name says
 * what the line shows, in words: the first and last value, the lowest and the highest (or your own `summary`),
 * so a screen reader user gets the trend instead of "graphic".
 *
 *   <sub-sparkline label="Gross volume, last 30 days" values="12,15,14,18,21,19,24" area></sub-sparkline>
 *
 * `values`: numbers separated by commas or spaces (or set the `data` property to a number[]). `area` fills under
 * the line; the last point is marked. Colour: `--sub-sparkline-color`, which must keep 3:1 against the surface
 * (WCAG 1.4.11): the accent does. Decorative copies of a figure that is already in words: `decorative`.
 * The scale fits the data; set `min` / `max` to fix it (e.g. `min="0"`, or 0-100 for a percentage) so a tiny
 * wobble is not drawn as a cliff.
 */
export class SubSparkline extends LitElement {
  static override properties = {
    label: { type: String },
    values: { type: String },
    data: { attribute: false },
    summary: { type: String },
    area: { type: Boolean, reflect: true },
    decorative: { type: Boolean, reflect: true },
    min: { type: Number },
    max: { type: Number },
  }

  /** What the numbers are, e.g. "Gross volume, last 30 days" */
  declare label: string
  declare values: string
  declare data: number[] | undefined
  /** Your own words for the trend (replaces the computed summary) */
  declare summary: string
  declare area: boolean
  declare decorative: boolean
  /** Bottom of the scale (default: the lowest value) */
  declare min: number | undefined
  /** Top of the scale (default: the highest value) */
  declare max: number | undefined

  constructor() {
    super()
    this.label = ''
    this.values = ''
    this.summary = ''
    this.area = false
    this.decorative = false
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        position: relative;
        display: block;
        inline-size: 100%;
        block-size: var(--sub-sparkline-height);
        color: var(--sub-sparkline-color);
      }

      svg {
        display: block;
        inline-size: 100%;
        block-size: 100%;
        overflow: visible;
      }

      .line {
        fill: none;
        stroke: currentColor;
        stroke-width: var(--sub-sparkline-stroke);
        stroke-linecap: round;
        stroke-linejoin: round;
      }

      .fill {
        fill: currentColor;
        opacity: 0.12;
      }

      /* the last point, drawn in HTML so it stays round whatever the aspect ratio */
      .dot {
        position: absolute;
        inset-inline-end: 0;
        inline-size: calc(var(--sub-sparkline-stroke) * 3);
        block-size: calc(var(--sub-sparkline-stroke) * 3);
        border-radius: 50%;
        corner-shape: round;
        background: currentColor;
        translate: 50% -50%;
      }

      :host(:dir(rtl)) .dot {
        translate: -50% -50%;
      }

      :host(:dir(rtl)) svg {
        scale: -1 1;
      }

      @media (forced-colors: active) {
        .fill {
          display: none;
        }

        .dot {
          background: CanvasText;
        }
      }
    `,
  ]

  get #numbers(): number[] {
    const source = this.data ?? this.values.split(/[\s,;]+/).filter(Boolean).map(Number)
    return source.filter((n) => Number.isFinite(n))
  }

  #format(n: number): string {
    const lang = this.closest('[lang]')?.getAttribute('lang') || document.documentElement.lang || undefined
    try {
      return n.toLocaleString(lang, { maximumFractionDigits: 2 })
    } catch {
      return n.toLocaleString()
    }
  }

  /** The words a screen reader says for the line */
  get description(): string {
    if (this.summary) return this.label ? `${this.label}: ${this.summary}` : this.summary
    const v = this.#numbers
    if (!v.length) return this.label
    const f = (n: number) => this.#format(n)
    return messages.sparklineSummary(this.label, f(v[0]!), f(v[v.length - 1]!), f(Math.min(...v)), f(Math.max(...v)))
  }

  protected override firstUpdated(): void {
    if (!this.label && !this.summary && !this.decorative) warn('<sub-sparkline> needs a "label" (what the numbers are) or "decorative".')
  }

  protected override render() {
    const v = this.#numbers
    const W = 100
    const H = 32
    const pad = 3
    const min = Math.min(this.min ?? Infinity, ...v)
    const max = Math.max(this.max ?? -Infinity, ...v)
    const span = max - min || 1
    const x = (i: number) => (v.length > 1 ? (i / (v.length - 1)) * W : W / 2)
    const y = (n: number) => (max === min ? H / 2 : H - pad - ((n - min) / span) * (H - 2 * pad))
    const points = v.map((n, i) => `${x(i).toFixed(2)},${y(n).toFixed(2)}`).join(' ')
    const last = v.length ? y(v[v.length - 1]!) : H / 2
    return html`<svg
        part="svg"
        viewBox="0 0 ${W} ${H}"
        preserveAspectRatio="none"
        role=${this.decorative ? nothing : 'img'}
        aria-label=${this.decorative ? nothing : this.description}
        aria-hidden=${this.decorative ? 'true' : nothing}
        focusable="false"
      >
        ${this.area && v.length > 1 ? svg`<path class="fill" d="M0,${H} L${points.replaceAll(' ', ' L')} L${W},${H} Z"></path>` : nothing}
        ${v.length ? svg`<polyline class="line" points=${points} vector-effect="non-scaling-stroke"></polyline>` : nothing}
      </svg>
      ${v.length ? html`<span class="dot" aria-hidden="true" style="inset-block-start: ${((last / H) * 100).toFixed(2)}%"></span>` : nothing}`
  }
}

export function defineSparkline(): void {
  define('sub-sparkline', SubSparkline)
}

declare global {
  interface HTMLElementTagNameMap {
    'sub-sparkline': SubSparkline
  }
}

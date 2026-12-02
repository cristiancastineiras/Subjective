import { LitElement, css, nothing } from 'lit'
import { html, unsafeStatic } from 'lit/static-html.js'
import { baseStyles } from './shared/styles'
import { define, markSlotted, warn } from './shared/utils'

/**
 * Card: a self-contained chunk of content (`<article>`) with an optional heading, `cover`,
 * `extra` (header actions) and `footer`. The heading level follows the page outline (`level`).
 * Do not make the whole card a click target with a script: put a real link in the heading or footer.
 */
export class SubCard extends LitElement {
  static override properties = {
    heading: { type: String },
    level: { type: Number },
  }

  declare heading: string
  declare level: number

  constructor() {
    super()
    this.heading = ''
    this.level = 3
  }

  static override styles = [
    baseStyles,
    css`
      :host {
        display: block;
        font-family: var(--sub-font-sans);
        color: var(--sub-color-text);
      }

      /* One column that may be narrower than its content: a wide table or code block scrolls in its own region
         instead of pushing the card past its container (WCAG 1.4.10 at 320px). It fills the height it is given and
         the body's row takes the spare room, so cards side by side (grid, flex) are equally tall with their footers
         aligned. Spacing is margins, not gap: a part that is not there leaves no gap behind. */
      article {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: auto auto 1fr auto;
        block-size: 100%;
        padding: var(--sub-card-padding);
        /* style hook: --sub-card-border-color (e.g. the accent on the plan you recommend) */
        border: var(--sub-card-border-width) solid var(--sub-card-border-color, var(--sub-color-border-subtle));
        border-radius: var(--sub-card-radius);
        box-shadow: var(--sub-shadow-surface, none);
        background: var(--sub-color-surface);
      }

      header {
        grid-row: 2;
        margin-block-end: var(--sub-card-gap);
        display: flex;
        flex-wrap: wrap;
        gap: var(--sub-space-2) var(--sub-space-4);
        align-items: center;
        justify-content: space-between;
      }

      h2,
      h3,
      h4,
      h5,
      h6 {
        margin: 0;
        font-size: var(--sub-text-lg);
        font-weight: var(--sub-weight-bold);
        line-height: var(--sub-leading-snug);
      }

      .cover {
        grid-row: 1;
        margin: calc(var(--sub-card-padding) * -1) calc(var(--sub-card-padding) * -1) var(--sub-card-gap);
        /* full-bleed media is clipped to the card's INNER radius (outer - border), so it never pokes out of the corner */
        overflow: clip;
        border-start-start-radius: max(0px, calc(var(--sub-card-radius) - var(--sub-card-border-width)));
        border-start-end-radius: max(0px, calc(var(--sub-card-radius) - var(--sub-card-border-width)));
      }

      /* Empty parts take no room (and the footer draws no line). :has(::slotted()) is not valid CSS, so the host
         says which parts have content (has-cover, has-extra, has-footer), kept up to date on every slotchange. */
      :host(:not([has-cover])) .cover,
      :host(:not([has-extra])) header.untitled,
      :host(:not([has-footer])) footer,
      :host(:not([has-extra])) .extra {
        display: none;
      }

      ::slotted([slot='cover']) {
        display: block;
        inline-size: 100%;
        --sub-image-radius: 0px; /* a <sub-image> cover is full-bleed: the card clips it to its own corner */
      }

      .body {
        grid-row: 3;
      }

      footer {
        grid-row: 4;
        margin-block-start: var(--sub-card-gap);
        padding-block-start: var(--sub-card-gap);
        border-block-start: var(--sub-card-border-width) solid var(--sub-color-border-subtle);
      }
    `,
  ]

  protected override firstUpdated(): void {
    if (!this.heading) warn('<sub-card> without "heading": add one so the card has a name in the outline.')
  }

  protected override render() {
    const tag = unsafeStatic(`h${Math.min(6, Math.max(2, this.level))}`)
    return html`<article part="card">
      <div class="cover"><slot name="cover" @slotchange=${markSlotted}></slot></div>
      <header class=${this.heading ? '' : 'untitled'}>
        ${this.heading ? html`<${tag}>${this.heading}</${tag}>` : nothing}
        <div class="extra"><slot name="extra" @slotchange=${markSlotted}></slot></div>
      </header>
      <div class="body"><slot></slot></div>
      <footer><slot name="footer" @slotchange=${markSlotted}></slot></footer>
    </article>`
  }
}

export function defineCard(): void {
  define('sub-card', SubCard)
}

declare global {
  interface HTMLElementTagNameMap {
    'sub-card': SubCard
  }
}

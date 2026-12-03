import { LitElement, css, html, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { messages } from './shared/messages'
import { baseStyles, focusStyles, iconStyles, visuallyHidden } from './shared/styles'
import { auditState, define, emit, wrap } from './shared/utils'
import { iconChevronLeft, iconChevronRight, iconPause, iconPlayArrow } from './shared/material-icons'

const reducedMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Carousel following the ARIA carousel pattern (APG). Slides are your children: they move on a track (a slide, not
 * a cut), and only the slide on screen is in the tab order and the accessibility tree (the others are `inert`),
 * labelled "2 of 5". Controls are real buttons: previous, next, one per slide, and with `autoplay` a rotation
 * control whose name always says what it will do ("Stop automatic slide show" / "Start automatic slide show").
 *
 * Autoplay (WCAG 2.2.2 Pause, Stop, Hide):
 * - it is off by default; with `autoplay` it moves every `interval` ms and the current dot fills up as time passes;
 * - a pointer over the slides HOLDS it (it continues from where it was when the pointer leaves);
 * - keyboard focus inside, a swipe, or any slide control STOPS it: only the rotation control starts it again;
 * - with reduced motion asked for (the OS setting, or `data-sub-motion="off"`) it starts stopped, and moves without
 *   the slide animation if someone presses Play;
 * - the live region is silent while it rotates, and announces the slide when people move it themselves.
 * Narrower than 24rem (a phone) the controls fit one row with "2 / 5"; a horizontal swipe on the slide moves too;
 * the Previous / Next buttons are its single-tap alternative (WCAG 2.5.1).
 *
 *   <sub-carousel label="Featured products" autoplay><div>Slide 1</div><div>Slide 2</div></sub-carousel>
 * @fires {CustomEvent<{ index: number }>} sub-slide - The visible slide changed
 */
export class SubCarousel extends LitElement {
  static override properties = {
    label: { type: String },
    index: { type: Number, reflect: true },
    autoplay: { type: Boolean, reflect: true },
    interval: { type: Number },
    _paused: { state: true },
    _held: { state: true },
    _count: { state: true },
  }

  declare label: string
  declare index: number
  declare autoplay: boolean
  /** ms each slide stays while playing */
  declare interval: number
  /** Stopped by the person (or by reduced motion): only the rotation control restarts it */
  declare _paused: boolean
  /** Held for a moment (a pointer over the slides): continues on its own */
  declare _held: boolean
  declare _count: number

  #timer: ReturnType<typeof setTimeout> | undefined
  #remaining = 0
  #deadline = 0
  /** The countdown must start again from a full `interval` (new slide, new interval, started again) */
  #restart = true

  constructor() {
    super()
    this.label = ''
    this.index = 0
    this.autoplay = false
    this.interval = 5000
    this._paused = false
    this._held = false
    this._count = 0
  }

  static override styles = [
    baseStyles,
    focusStyles,
    iconStyles,
    visuallyHidden,
    css`
      :host {
        --_dir: 1;
        display: block;
        inline-size: 100%; /* a container never shrink-wraps its content: fill the line (also inside a flex row) */
        container-type: inline-size;
        font-family: var(--sub-font-sans);
        color: var(--sub-color-text);
      }

      :host(:dir(rtl)) {
        --_dir: -1;
      }

      .carousel {
        display: grid;
        gap: var(--sub-carousel-gap);
      }

      .viewport {
        touch-action: pan-y; /* a horizontal swipe changes the slide; vertical scrolling stays the page's */
        border: var(--sub-carousel-border-width) solid var(--sub-color-border-subtle);
        border-radius: var(--sub-carousel-radius);
        overflow: hidden;
        background: var(--sub-color-surface);
      }

      /* the slides sit side by side on a track that slides to the current one */
      .track {
        display: flex;
        translate: calc(var(--_dir) * -100% * var(--_i, 0)) 0;
        transition: translate var(--sub-carousel-duration) var(--sub-ease-standard);
      }

      ::slotted(*) {
        flex: 0 0 100%;
        min-inline-size: 0;
      }

      .controls {
        display: flex;
        flex-wrap: wrap;
        gap: var(--sub-carousel-gap);
        align-items: center;
        justify-content: center;
      }

      .arrow,
      .rotation {
        display: grid;
        place-items: center;
        inline-size: var(--sub-carousel-control-size);
        block-size: var(--sub-carousel-control-size);
        padding: 0;
        border: var(--sub-carousel-border-width) solid var(--sub-color-border);
        border-radius: var(--sub-control-radius); /* buttons: the control tier, like every sibling button */
        background: var(--sub-color-surface);
        color: var(--sub-color-text);
        cursor: pointer;
      }

      @media (hover: hover) {
        .arrow:hover,
        .rotation:hover {
          background: var(--sub-color-surface-hover);
        }
      }

      ul {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      /* One button per slide: a full-size target around a small pip; the current pip is a longer pill that
         fills up while the slide show plays (the time left, at a glance) */
      .dot {
        display: grid;
        place-items: center;
        min-inline-size: var(--sub-carousel-dot-target);
        block-size: var(--sub-carousel-control-size);
        padding: 0;
        border: 0;
        border-radius: var(--sub-control-radius);
        background: transparent;
        cursor: pointer;
      }

      .pip {
        position: relative;
        display: block;
        inline-size: var(--sub-carousel-dot-size);
        block-size: var(--sub-carousel-dot-size);
        border-radius: var(--sub-radius-full);
        corner-shape: round;
        overflow: hidden;
        background: var(--sub-color-border);
        transition: inline-size var(--sub-duration-base) var(--sub-ease-standard);
      }

      @media (hover: hover) {
        .dot:hover .pip {
          background: var(--sub-color-muted);
        }
      }

      .dot[aria-current='true'] .pip {
        inline-size: calc(var(--sub-carousel-dot-size) * 3);
        background: var(--sub-color-accent);
      }

      /* while playing, the current pill starts as a track and fills with the accent */
      .playing .dot[aria-current='true'] .pip {
        background: var(--sub-color-border);
      }

      .fill {
        position: absolute;
        inset: 0;
        background: var(--sub-color-accent);
        transform-origin: 0 50%;
        animation: fill var(--_interval) linear forwards;
      }

      :host(:dir(rtl)) .fill {
        transform-origin: 100% 50%;
      }

      .held .fill {
        animation-play-state: paused;
      }

      @keyframes fill {
        from {
          scale: 0 1;
        }
        to {
          scale: 1 1;
        }
      }

      .count {
        display: none;
        min-inline-size: 4em;
        text-align: center;
        font-weight: var(--sub-weight-semibold);
        font-variant-numeric: tabular-nums;
      }

      /* Narrow (a phone): one row, "2 / 5" instead of a button per slide; swipe or the arrows to move */
      @container (inline-size < 24rem) {
        .controls {
          flex-wrap: nowrap;
          justify-content: space-between;
        }

        ul {
          display: none;
        }

        .count {
          display: block;
        }
      }

      @media (forced-colors: active) {
        .pip {
          border: 1px solid CanvasText;
        }

        .dot[aria-current='true'] .pip,
        .fill {
          background: Highlight;
        }
      }
    `,
  ]

  get #slides(): HTMLElement[] {
    return [...this.children].filter((c): c is HTMLElement => c instanceof HTMLElement && !c.hasAttribute('slot'))
  }

  /** Reduced motion asked for by the person (OS) or by the product (`data-sub-motion="off"` on an ancestor) */
  get #calm(): boolean {
    return reducedMotion() || Boolean(this.closest('[data-sub-motion="off"]'))
  }

  get #playing(): boolean {
    return this.autoplay && !this._paused && this._count > 1
  }

  override connectedCallback(): void {
    super.connectedCallback()
    this.addEventListener('pointerenter', this.#hold)
    this.addEventListener('pointerleave', this.#release)
    this.addEventListener('focusin', this.#onFocusIn)
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.removeEventListener('pointerenter', this.#hold)
    this.removeEventListener('pointerleave', this.#release)
    this.removeEventListener('focusin', this.#onFocusIn)
    this.#stopTimer()
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    // reduced motion: it never starts by itself, the person decides (the control says "Start")
    if (changed.has('autoplay') && this.autoplay && changed.get('autoplay') === undefined && this.#calm) this._paused = true
    if (changed.has('interval') || changed.has('index') || changed.has('_paused')) this.#restart = true
  }

  /** A pointer over the slides holds the show; it continues from where it was */
  #hold = (): void => {
    this._held = true
    this.#stopTimer()
  }

  #release = (): void => {
    this._held = false
    this.#startTimer()
  }

  /** Keyboard focus (or a click that focuses a control) inside stops it, except on the rotation control */
  #onFocusIn = (event: FocusEvent): void => {
    if (auditState.running) return // the accessibility audit measuring focus rings is not a person taking over
    const target = event.composedPath()[0] as Element | undefined
    if (target?.classList?.contains('rotation')) return
    this.#stop()
  }

  #stop(): void {
    if (this.autoplay && !this._paused) this._paused = true
  }

  #toggleRotation = (): void => {
    this._paused = !this._paused
  }

  /** Count down to the next slide: from a full interval after a change, from where it was after a hold */
  #startTimer(): void {
    if (!this.#playing || this._held) {
      clearTimeout(this.#timer)
      this.#timer = undefined
      return
    }
    if (this.#timer !== undefined && !this.#restart) return // already counting down: a re-render changes nothing
    clearTimeout(this.#timer)
    if (this.#restart) {
      this.#remaining = this.interval
      this.#restart = false
    }
    this.#deadline = performance.now() + this.#remaining
    this.#timer = setTimeout(() => {
      this.#timer = undefined
      this.#go(this.index + 1)
    }, this.#remaining)
  }

  #stopTimer(): void {
    if (this.#timer === undefined) return
    clearTimeout(this.#timer)
    this.#timer = undefined
    this.#remaining = Math.max(0, this.#deadline - performance.now())
  }

  #swipe: { x: number; y: number; id: number } | undefined

  #onPointerDown = (e: PointerEvent): void => {
    this.#swipe = e.pointerType === 'mouse' ? undefined : { x: e.clientX, y: e.clientY, id: e.pointerId }
  }

  /** A deliberate horizontal swipe (WCAG 2.5.1: the Previous / Next buttons do the same with one tap) */
  #onPointerUp = (e: PointerEvent): void => {
    const start = this.#swipe
    this.#swipe = undefined
    if (!start || start.id !== e.pointerId) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return
    const forward = dx < 0 !== (getComputedStyle(this).direction === 'rtl')
    this.#stop() // the person took over
    this.#go(this.index + (forward ? 1 : -1))
  }

  /** A slide control used by the person: they took over, the show stops */
  #choose(i: number): void {
    this.#stop()
    this.#go(i)
  }

  #go(i: number): void {
    const n = this.#slides.length
    if (!n) return
    this.index = wrap(i, n)
    emit(this, 'sub-slide', { index: this.index })
  }

  protected override updated(): void {
    const slides = this.#slides
    if (this._count !== slides.length) this._count = slides.length
    if (this.index >= slides.length && slides.length) this.index = slides.length - 1
    slides.forEach((s, i) => {
      s.setAttribute('role', 'group')
      s.setAttribute('aria-roledescription', 'slide')
      s.setAttribute('aria-label', messages.slideOf(i + 1, slides.length))
      // off-screen slides are out of the tab order and the accessibility tree, but still laid out on the track
      s.inert = i !== this.index
      s.hidden = false
    })
    this.#startTimer()
  }

  protected override render() {
    const n = this._count
    const playing = this.#playing
    const rotation = this.autoplay
      ? html`<button type="button" class="rotation" part="rotation" @click=${this.#toggleRotation}>
          ${this._paused ? iconPlayArrow() : iconPause()}<span class="sr-only">${this._paused ? messages.startSlides : messages.stopSlides}</span>
        </button>`
      : nothing
    return html`<section class="carousel ${playing ? 'playing' : ''} ${this._held ? 'held' : ''}" aria-roledescription="carousel" aria-label=${this.label} style="--_interval: ${this.interval}ms">
      <div
        class="viewport"
        part="viewport"
        aria-live=${playing ? 'off' : 'polite'}
        @pointerdown=${this.#onPointerDown}
        @pointerup=${this.#onPointerUp}
        @pointercancel=${() => (this.#swipe = undefined)}
      >
        <div class="track" style="--_i: ${this.index}"><slot @slotchange=${() => this.requestUpdate()}></slot></div>
      </div>
      <div class="controls" part="controls">
        ${rotation}
        <button type="button" class="arrow" aria-label=${messages.previousSlide} @click=${() => this.#choose(this.index - 1)}>${iconChevronLeft()}</button>
        <ul>
          ${Array.from(
            { length: n },
            (_, i) =>
              html`<li>
                <button type="button" class="dot" aria-label=${messages.slideOf(i + 1, n)} aria-current=${i === this.index ? 'true' : 'false'} @click=${() => this.#choose(i)}>
                  <span class="pip">${i === this.index && playing ? keyed(this.index, html`<span class="fill"></span>`) : nothing}</span>
                </button>
              </li>`,
          )}
        </ul>
        <span class="count" aria-hidden="true">${n ? `${this.index + 1} / ${n}` : ''}</span>
        <button type="button" class="arrow" aria-label=${messages.nextSlide} @click=${() => this.#choose(this.index + 1)}>${iconChevronRight()}</button>
      </div>
    </section>`
  }
}

export function defineCarousel(): void {
  define('sub-carousel', SubCarousel)
}

declare global {
  interface HTMLElementTagNameMap {
    'sub-carousel': SubCarousel
  }
}

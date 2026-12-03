import { LitElement, css, html, nothing, type PropertyValues } from 'lit'
import { messages, registerMessages, type MediaMessages } from './shared/messages'
import { baseStyles, focusStyles, iconStyles, visuallyHidden } from './shared/styles'
import { define, emit, warn } from './shared/utils'
import {
  iconClosedCaption,
  iconClosedCaptionDisabled,
  iconForward10,
  iconFullscreen,
  iconFullscreenExit,
  iconPause,
  iconPictureInPictureAlt,
  iconPlayArrow,
  iconPlayArrowFill,
  iconReplay,
  iconReplay10,
  iconVolumeOff,
  iconVolumeUp,
} from './shared/material-icons'

/** The player's own strings: they load with it (translate them with setMessages, like the rest) */
const videoMessages: MediaMessages = {
  mute: 'Mute',
  unmute: 'Unmute',
  volume: 'Volume',
  seek: 'Seek',
  back10: 'Back 10 seconds',
  forward10: 'Forward 10 seconds',
  replay: 'Replay',
  captions: 'Captions',
  playbackSpeed: 'Playback speed',
  pictureInPicture: 'Picture in picture',
  fullScreen: 'Full screen',
  exitFullScreen: 'Exit full screen',
  transcript: 'Transcript',
  videoError: 'This video could not be played.',
  tryAgain: 'Try again',
  muted: 'Muted',
  unmuted: 'Sound on',
  paused: 'Paused',
  playing: 'Playing',
  captionsOn: 'Captions on',
  captionsOff: 'Captions off',
  spokenTime: (seconds: number) => {
    const s = Math.max(0, Math.floor(seconds))
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const sec = s % 60
    const part = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`)
    return [h ? part(h, 'hour', 'hours') : '', m ? part(m, 'minute', 'minutes') : '', part(sec, 'second', 'seconds')].filter(Boolean).join(' ')
  },
  mediaPosition: (current: string, total: string) => `${current} of ${total}`,
}
registerMessages(videoMessages)

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2]
const reducedMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** 83 -> "1:23", 3723 -> "1:02:03" */
function clock(seconds: number): string {
  const s = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}

/**
 * Video player on the native `<video>`, with controls that look the same everywhere and work for everyone.
 *
 *   <sub-video label="Product tour" src="tour.mp4" poster="tour.jpg">
 *     <track kind="captions" src="tour.en.vtt" srclang="en" label="English" default>
 *     <div slot="transcript">…</div>
 *   </sub-video>
 *
 * `<source>` and `<track>` children are used by the video. Captions (WCAG 1.2.2) get a toggle as soon as a
 * captions or subtitles track exists; a `slot="transcript"` adds a "Transcript" disclosure under the player
 * (WCAG 1.2.1 / 1.2.3). Controls: play/pause, back and forward 10 s, a seek slider read as "1 minute 23 seconds of
 * 4 minutes 56 seconds", mute + volume (WCAG 1.4.2), captions, playback speed, picture in picture, full screen.
 * Every control is a real, named button or slider. Keys while focus is inside the player (never page-wide,
 * WCAG 2.1.4): K play/pause, J/L back/forward 10 s, Left/Right 5 s (outside the sliders), M mute, C captions,
 * F full screen. Shortcuts are announced politely ("Paused", "Muted").
 * `autoplay` always starts muted (no sound by surprise) and does not start at all under reduced motion
 * (WCAG 2.2.2): the big Play button waits. While it plays, the controls fade after a few idle seconds and come back
 * on any pointer move or keyboard focus.
 * @slot transcript - The transcript, shown in a disclosure under the player
 * @fires {Event} play - Playback started
 * @fires {Event} pause - Playback paused
 * @fires {Event} ended - Playback reached the end
 */
export class SubVideo extends LitElement {
  static override properties = {
    label: { type: String },
    src: { type: String },
    poster: { type: String },
    autoplay: { type: Boolean },
    loop: { type: Boolean },
    muted: { type: Boolean, reflect: true },
    preload: { type: String },
    crossorigin: { type: String },
    _playing: { state: true },
    _ended: { state: true },
    _time: { state: true },
    _duration: { state: true },
    _buffered: { state: true },
    _volume: { state: true },
    _rate: { state: true },
    _captions: { state: true },
    _hasCaptions: { state: true },
    _fullscreen: { state: true },
    _waiting: { state: true },
    _error: { state: true },
    _idle: { state: true },
    _status: { state: true },
    _cue: { state: true },
  }

  /** What the video is: the name of the player ("Product tour") */
  declare label: string
  declare src: string
  declare poster: string
  /** Starts muted, and never under reduced motion */
  declare autoplay: boolean
  declare loop: boolean
  declare muted: boolean
  declare preload: 'none' | 'metadata' | 'auto'
  declare crossorigin: string
  declare _playing: boolean
  declare _ended: boolean
  declare _time: number
  declare _duration: number
  declare _buffered: number
  declare _volume: number
  declare _rate: number
  declare _captions: boolean
  declare _hasCaptions: boolean
  declare _fullscreen: boolean
  declare _waiting: boolean
  declare _error: boolean
  declare _idle: boolean
  declare _status: string
  /** The caption on screen now (drawn by the player, above its controls) */
  declare _cue: string

  #idleTimer: ReturnType<typeof setTimeout> | undefined
  #adopted = false

  constructor() {
    super()
    this.label = ''
    this.src = ''
    this.poster = ''
    this.autoplay = false
    this.loop = false
    this.muted = false
    this.preload = 'metadata'
    this.crossorigin = ''
    this._playing = false
    this._ended = false
    this._time = 0
    this._duration = 0
    this._buffered = 0
    this._volume = 1
    this._rate = 1
    this._captions = false
    this._hasCaptions = false
    this._fullscreen = false
    this._waiting = false
    this._error = false
    this._idle = false
    this._status = ''
    this._cue = ''
  }

  static override styles = [
    baseStyles,
    focusStyles,
    iconStyles,
    visuallyHidden,
    css`
      :host {
        display: block;
        inline-size: 100%;
        container-type: inline-size;
        font-family: var(--sub-font-sans);
      }

      /* the controls always sit on a dark scrim, whatever the theme: they keep their contrast over any frame */
      .player {
        --sub-color-focus: #ffffff;
        --sub-color-focus-inner: #000000;
        position: relative;
        overflow: hidden;
        aspect-ratio: var(--sub-video-aspect, 16 / 9);
        border-radius: var(--sub-video-radius);
        background: #000000;
        color: #ffffff;
      }

      .player.full {
        block-size: 100vh;
        aspect-ratio: auto;
        border-radius: 0;
      }

      video {
        display: block;
        inline-size: 100%;
        block-size: 100%;
        object-fit: contain;
        background: #000000;
      }

      /* captions are drawn by the player (the native ones would sit under the controls): above the bar while it
         shows, near the bottom when it steps aside */
      .captions {
        position: absolute;
        inset-inline: 0;
        inset-block-end: calc(var(--sub-video-control-size) + 2.5rem);
        display: flex;
        justify-content: center;
        padding-inline: 8%;
        pointer-events: none;
        transition: inset-block-end var(--sub-duration-base) var(--sub-ease-standard);
      }

      .player.idle:not(:focus-within) .captions {
        inset-block-end: 6%;
      }

      .captions span {
        padding: 0.15em 0.5em;
        border-radius: var(--sub-radius-sm);
        background: rgb(0 0 0 / 0.82);
        color: #ffffff;
        font: var(--sub-weight-medium) clamp(1rem, 2.6cqi, 1.75rem) / 1.35 var(--sub-font-sans);
        text-align: center;
        white-space: pre-line;
        box-decoration-break: clone;
      }

      /* the picture itself toggles playback for a pointer; keyboard users have the Play button */
      .surface {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        cursor: pointer;
      }

      .big {
        display: grid;
        place-items: center;
        inline-size: var(--sub-video-play-size);
        block-size: var(--sub-video-play-size);
        border-radius: var(--sub-radius-full);
        corner-shape: round;
        background: rgb(0 0 0 / 0.72);
        box-shadow: 0 0 0 2px rgb(255 255 255 / 0.9);
        transition: scale var(--sub-duration-fast) var(--sub-ease-standard);
      }

      .big .icon {
        inline-size: 50%;
        block-size: 50%;
      }

      @media (hover: hover) {
        .surface:hover .big {
          scale: 1.06;
        }
      }

      .spinner {
        position: absolute;
        inset: 0;
        margin: auto;
        inline-size: 3rem;
        block-size: 3rem;
        border: 4px solid rgb(255 255 255 / 0.3);
        border-block-start-color: #ffffff;
        border-radius: 50%;
        corner-shape: round;
        pointer-events: none;
        animation: spin 0.9s linear infinite;
      }

      @keyframes spin {
        to {
          rotate: 1turn;
        }
      }

      .error {
        position: absolute;
        inset: 0;
        display: grid;
        place-content: center;
        justify-items: center;
        gap: var(--sub-space-3);
        padding: var(--sub-space-4);
        background: rgb(0 0 0 / 0.85);
        text-align: center;
      }

      .bar {
        position: absolute;
        inset-inline: 0;
        inset-block-end: 0;
        display: grid;
        gap: var(--sub-space-1);
        padding: var(--sub-space-1) var(--sub-space-2) var(--sub-space-2);
        background-color: rgb(0 0 0 / 0.78);
        transition: opacity var(--sub-duration-base) var(--sub-ease-standard);
      }

      /* playing and idle: the controls step aside, and come back on any move or focus */
      .player.idle:not(:focus-within) .bar {
        opacity: 0;
      }

      .player.idle:not(:focus-within) {
        cursor: none;
      }

      .row {
        display: flex;
        gap: var(--sub-space-1);
        align-items: center;
      }

      .spacer {
        flex: 1;
      }

      .row button {
        display: grid;
        place-items: center;
        flex: none;
        inline-size: var(--sub-video-control-size);
        block-size: var(--sub-video-control-size);
        padding: 0;
        border: 0;
        border-radius: var(--sub-control-radius);
        background: transparent;
        color: inherit;
        cursor: pointer;
      }

      @media (hover: hover) {
        .row button:hover {
          background: rgb(255 255 255 / 0.16);
        }
      }

      .row button[aria-pressed='true'] {
        box-shadow: inset 0 -3px 0 #ffffff;
      }

      .time {
        padding-inline: var(--sub-space-2);
        font-size: var(--sub-text-sm);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      select {
        flex: none;
        min-block-size: var(--sub-video-control-size);
        padding: 0 var(--sub-space-1) 0 var(--sub-space-2);
        border: 1px solid transparent;
        border-radius: var(--sub-control-radius);
        background: transparent;
        color: inherit;
        font: var(--sub-weight-semibold) var(--sub-text-sm) / 1 var(--sub-font-sans);
        cursor: pointer;
      }

      @media (hover: hover) {
        select:hover {
          background: rgb(255 255 255 / 0.16);
        }
      }

      select option {
        background: #111111;
        color: #ffffff;
      }

      /* sliders: a thin track inside a full-height target; played and buffered parts drawn on the track */
      input[type='range'] {
        --_fill: 0%;
        --_buffer: 0%;
        appearance: none;
        min-inline-size: 0;
        /* a full-size target (44px) around a 4px track */
        block-size: var(--sub-video-control-size);
        margin: 0;
        background: transparent;
        cursor: pointer;
      }

      input.seek {
        inline-size: 100%;
        /* the target reaches up over the picture, so the bar itself stays slim */
        margin-block: calc((var(--sub-video-control-size) - 1rem) / -2) calc((var(--sub-video-control-size) - 1.5rem) / -2);
      }

      .volume {
        flex: 0 1 6rem;
      }

      input[type='range']::-webkit-slider-runnable-track {
        block-size: 4px;
        border-radius: 2px;
        background: linear-gradient(to right, #ffffff var(--_fill), rgb(255 255 255 / 0.55) var(--_fill) var(--_buffer), rgb(255 255 255 / 0.3) var(--_buffer));
      }

      input[type='range']::-moz-range-track {
        block-size: 4px;
        border-radius: 2px;
        background: linear-gradient(to right, #ffffff var(--_fill), rgb(255 255 255 / 0.55) var(--_fill) var(--_buffer), rgb(255 255 255 / 0.3) var(--_buffer));
      }

      input[type='range']::-webkit-slider-thumb {
        appearance: none;
        inline-size: 14px;
        block-size: 14px;
        margin-block-start: -5px;
        border-radius: 50%;
        background: #ffffff;
      }

      input[type='range']::-moz-range-thumb {
        inline-size: 14px;
        block-size: 14px;
        border: 0;
        border-radius: 50%;
        background: #ffffff;
      }

      .transcript {
        margin-block-start: var(--sub-space-2);
        color: var(--sub-color-text);
      }

      .transcript summary {
        display: list-item;
        min-block-size: var(--sub-target-size);
        padding-block: var(--sub-space-2);
        font-weight: var(--sub-weight-semibold);
        cursor: pointer;
      }

      .transcript[open] summary {
        margin-block-end: var(--sub-space-2);
      }

      /* small players keep the essentials: play, time, mute, captions, full screen */
      @container (inline-size < 30rem) {
        .skip,
        .volume,
        select,
        .pip {
          display: none !important;
        }
      }

      @media (forced-colors: active) {
        .bar,
        .big {
          border: 1px solid CanvasText;
        }
      }
    `,
  ]

  get #video(): HTMLVideoElement | null {
    return this.renderRoot.querySelector('video')
  }

  get #player(): HTMLElement | null {
    return this.renderRoot.querySelector('.player')
  }

  get #hasTranscript(): boolean {
    return Boolean(this.querySelector(':scope > [slot="transcript"]'))
  }

  get #captionTracks(): TextTrack[] {
    const video = this.#video
    return video ? [...video.textTracks].filter((t) => t.kind === 'captions' || t.kind === 'subtitles') : []
  }

  override connectedCallback(): void {
    super.connectedCallback()
    document.addEventListener('fullscreenchange', this.#onFullscreen)
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback()
    document.removeEventListener('fullscreenchange', this.#onFullscreen)
    clearTimeout(this.#idleTimer)
  }

  protected override firstUpdated(): void {
    if (!this.label) warn('<sub-video> needs a "label": it names the player for assistive technology.')
    this.#adopt()
    const video = this.#video
    if (!video) return
    // no sound by surprise (WCAG 1.4.2); nothing moving by itself for people who asked for less motion (2.2.2)
    if (this.autoplay) {
      this.muted = true
      video.muted = true
      if (!reducedMotion()) void video.play().catch(() => undefined)
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    const video = this.#video
    if (!video) return
    if (changed.has('muted') && video.muted !== this.muted) video.muted = this.muted
  }

  /** `<source>` and `<track>` children belong to the video inside */
  #adopt(): void {
    const video = this.#video
    if (!video || this.#adopted) return
    this.#adopted = true
    for (const el of this.querySelectorAll(':scope > source, :scope > track')) video.append(el.cloneNode(true))
    video.textTracks.addEventListener?.('addtrack', this.#syncTracks)
    this.#syncTracks()
  }

  #syncTracks = (): void => {
    const tracks = this.#captionTracks
    this._hasCaptions = tracks.length > 0
    // a track marked `default` starts on, drawn by the player
    const on = tracks.find((t) => t.mode === 'showing')
    if (on) {
      on.mode = 'hidden'
      this.#watchCues(on)
      this._captions = true
    }
  }

  #cueTrack: TextTrack | undefined

  /** Cues of the chosen track are read here and drawn above the controls (mode "hidden" keeps them firing) */
  #watchCues(track: TextTrack | undefined): void {
    this.#cueTrack?.removeEventListener('cuechange', this.#onCue)
    this.#cueTrack = track
    track?.addEventListener('cuechange', this.#onCue)
    this.#onCue()
  }

  #onCue = (): void => {
    const cues = this.#cueTrack && this._captions !== false ? [...(this.#cueTrack.activeCues ?? [])] : []
    this._cue = cues.map((c) => ((c as VTTCue).getCueAsHTML?.().textContent ?? (c as VTTCue).text ?? '').trim()).filter(Boolean).join('\n')
  }

  // ---- media events -> state
  #onTime = (): void => {
    const v = this.#video!
    this._time = v.currentTime
  }

  #onMeta = (): void => {
    const v = this.#video!
    this._duration = Number.isFinite(v.duration) ? v.duration : 0
    this._error = false
    this.#syncTracks()
  }

  #onProgress = (): void => {
    const v = this.#video!
    const ranges = v.buffered
    this._buffered = ranges.length ? ranges.end(ranges.length - 1) : 0
  }

  #onPlay = (): void => {
    this._playing = true
    this._ended = false
    this.#wake()
    emit(this, 'play')
  }

  #onPause = (): void => {
    this._playing = false
    this._idle = false
    emit(this, 'pause')
  }

  #onEnded = (): void => {
    this._ended = true
    this._playing = false
    this._idle = false
    emit(this, 'ended')
  }

  #onVolume = (): void => {
    const v = this.#video!
    this._volume = v.volume
    if (this.muted !== v.muted) this.muted = v.muted
  }

  #onFullscreen = (): void => {
    this._fullscreen = document.fullscreenElement === this
  }

  // ---- actions
  #say(text: string): void {
    this._status = ''
    requestAnimationFrame(() => (this._status = text))
  }

  /** Play or pause (from the end: from the start) */
  toggle(): void {
    const v = this.#video
    if (!v) return
    if (v.paused || v.ended) {
      if (v.ended) v.currentTime = 0
      void v.play().catch(() => (this._error = true))
    } else v.pause()
  }

  #skip(seconds: number): void {
    const v = this.#video
    if (!v) return
    v.currentTime = Math.min(Math.max(0, v.currentTime + seconds), v.duration || Infinity)
  }

  #toggleMute(): void {
    const v = this.#video
    if (!v) return
    v.muted = !v.muted
    if (!v.muted && v.volume === 0) v.volume = 0.5
    this.muted = v.muted
  }

  #toggleCaptions(): void {
    const tracks = this.#captionTracks
    if (!tracks.length) return
    const on = !this._captions
    const pick = tracks.find((t) => t.language === document.documentElement.lang) ?? tracks[0]!
    // "hidden" still fires cuechange: the player draws them itself, above its controls
    for (const t of tracks) t.mode = on && t === pick ? 'hidden' : 'disabled'
    this._captions = on
    this.#watchCues(on ? pick : undefined)
  }

  async #toggleFullscreen(): Promise<void> {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await this.requestFullscreen()
    } catch {
      /* not allowed here: nothing to do */
    }
  }

  async #pip(): Promise<void> {
    const v = this.#video
    if (!v) return
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture()
      else await v.requestPictureInPicture()
    } catch {
      /* refused: nothing to do */
    }
  }

  #retry(): void {
    const v = this.#video
    if (!v) return
    this._error = false
    v.load()
  }

  /** Any sign of life shows the controls; they step aside again after 3 idle seconds of playback */
  #wake = (): void => {
    this._idle = false
    clearTimeout(this.#idleTimer)
    if (this._playing) this.#idleTimer = setTimeout(() => (this._idle = true), 3000)
  }

  #onKey = (event: KeyboardEvent): void => {
    const target = event.composedPath()[0] as HTMLElement
    const inField = target instanceof HTMLInputElement || target instanceof HTMLSelectElement
    // a select keeps its own type-ahead; modified keys belong to the browser and the page
    if (target instanceof HTMLSelectElement || event.ctrlKey || event.metaKey || event.altKey) return
    this.#wake()
    const key = event.key.toLowerCase()
    const v = this.#video
    if (!v) return
    if (key === 'k') {
      event.preventDefault()
      this.toggle()
      this.#say(v.paused ? messages.paused : messages.playing)
    } else if (key === 'm') {
      event.preventDefault()
      this.#toggleMute()
      this.#say(v.muted ? messages.muted : messages.unmuted)
    } else if (key === 'c' && this._hasCaptions) {
      event.preventDefault()
      this.#toggleCaptions()
      this.#say(this._captions ? messages.captionsOn : messages.captionsOff)
    } else if (key === 'f') {
      event.preventDefault()
      void this.#toggleFullscreen()
    } else if (key === 'j' || key === 'l') {
      event.preventDefault()
      this.#skip(key === 'j' ? -10 : 10)
    } else if (!inField && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault()
      this.#skip(event.key === 'ArrowLeft' ? -5 : 5)
    }
  }

  protected override render() {
    const playing = this._playing
    const duration = this._duration
    const pct = (n: number) => (duration ? `${Math.min(100, (n / duration) * 100)}%` : '0%')
    const position = messages.mediaPosition(messages.spokenTime(this._time), messages.spokenTime(duration))
    const pipOk = typeof document !== 'undefined' && 'pictureInPictureEnabled' in document && document.pictureInPictureEnabled
    const playLabel = playing ? messages.pause : this._ended ? messages.replay : messages.play
    return html`<div
        class="player ${playing && this._idle ? 'idle' : ''} ${this._fullscreen ? 'full' : ''}"
        part="player"
        role="group"
        aria-label=${this.label}
        @keydown=${this.#onKey}
        @pointermove=${this.#wake}
        @focusin=${this.#wake}
      >
        <video
          part="video"
          src=${this.src || nothing}
          poster=${this.poster || nothing}
          preload=${this.preload}
          crossorigin=${this.crossorigin || nothing}
          ?loop=${this.loop}
          playsinline
          @play=${this.#onPlay}
          @pause=${this.#onPause}
          @ended=${this.#onEnded}
          @timeupdate=${this.#onTime}
          @seeked=${this.#onTime}
          @loadedmetadata=${this.#onMeta}
          @durationchange=${this.#onMeta}
          @progress=${this.#onProgress}
          @volumechange=${this.#onVolume}
          @ratechange=${() => (this._rate = this.#video!.playbackRate)}
          @waiting=${() => (this._waiting = true)}
          @playing=${() => (this._waiting = false)}
          @canplay=${() => (this._waiting = false)}
          @error=${() => ((this._error = true), (this._waiting = false))}
        ></video>
        <div class="surface" aria-hidden="true" @click=${() => this.toggle()}>
          ${!playing && !this._waiting && !this._error ? html`<span class="big">${this._ended ? iconReplay() : iconPlayArrowFill()}</span>` : nothing}
        </div>
        ${this._captions && this._cue ? html`<div class="captions" part="captions" aria-hidden="true"><span>${this._cue}</span></div>` : nothing}
        ${this._waiting && !this._error ? html`<span class="spinner" aria-hidden="true"></span>` : nothing}
        ${this._error
          ? html`<div class="error" role="alert">
              <span>${messages.videoError}</span>
              <div class="row"><button type="button" style="inline-size: auto; padding-inline: var(--sub-space-3); border: 1px solid #fff" @click=${this.#retry}>${messages.tryAgain}</button></div>
            </div>`
          : nothing}
        <div class="bar" part="controls">
          <input
            class="seek"
            type="range"
            min="0"
            max=${duration || 0}
            step="any"
            .value=${String(this._time)}
            aria-label=${messages.seek}
            aria-valuetext=${position}
            style="--_fill: ${pct(this._time)}; --_buffer: ${pct(this._buffered)}"
            @input=${(e: Event) => {
              const v = this.#video
              if (v) v.currentTime = Number((e.target as HTMLInputElement).value)
            }}
          />
          <div class="row">
            <button type="button" aria-label=${playLabel} @click=${() => this.toggle()}>${playing ? iconPause() : this._ended ? iconReplay() : iconPlayArrow()}</button>
            <button type="button" class="skip" aria-label=${messages.back10} @click=${() => this.#skip(-10)}>${iconReplay10()}</button>
            <button type="button" class="skip" aria-label=${messages.forward10} @click=${() => this.#skip(10)}>${iconForward10()}</button>
            <span class="time" aria-hidden="true">${clock(this._time)} / ${clock(duration)}</span>
            <span class="spacer"></span>
            <button type="button" aria-label=${this.muted ? messages.unmute : messages.mute} @click=${() => this.#toggleMute()}>${this.muted || this._volume === 0 ? iconVolumeOff() : iconVolumeUp()}</button>
            <input
              class="volume"
              type="range"
              min="0"
              max="1"
              step="0.05"
              .value=${String(this.muted ? 0 : this._volume)}
              aria-label=${messages.volume}
              aria-valuetext=${`${Math.round((this.muted ? 0 : this._volume) * 100)}%`}
              style="--_fill: ${(this.muted ? 0 : this._volume) * 100}%; --_buffer: ${(this.muted ? 0 : this._volume) * 100}%"
              @input=${(e: Event) => {
                const v = this.#video
                if (!v) return
                v.volume = Number((e.target as HTMLInputElement).value)
                v.muted = v.volume === 0
              }}
            />
            ${this._hasCaptions
              ? html`<button type="button" aria-label=${messages.captions} aria-pressed=${this._captions ? 'true' : 'false'} @click=${() => this.#toggleCaptions()}>
                  ${this._captions ? iconClosedCaption() : iconClosedCaptionDisabled()}
                </button>`
              : nothing}
            <select
              aria-label=${messages.playbackSpeed}
              .value=${String(this._rate)}
              @change=${(e: Event) => {
                const v = this.#video
                if (v) v.playbackRate = Number((e.target as HTMLSelectElement).value)
              }}
            >
              ${RATES.map((r) => html`<option value=${r} ?selected=${r === this._rate}>${r}×</option>`)}
            </select>
            ${pipOk ? html`<button type="button" class="pip" aria-label=${messages.pictureInPicture} @click=${() => void this.#pip()}>${iconPictureInPictureAlt()}</button>` : nothing}
            <button type="button" aria-label=${this._fullscreen ? messages.exitFullScreen : messages.fullScreen} @click=${() => void this.#toggleFullscreen()}>
              ${this._fullscreen ? iconFullscreenExit() : iconFullscreen()}
            </button>
          </div>
        </div>
        <div class="sr-only" aria-live="polite">${this._status}</div>
      </div>
      ${this.#hasTranscript ? html`<details class="transcript" part="transcript"><summary>${messages.transcript}</summary><slot name="transcript"></slot></details>` : nothing}`
  }
}

export function defineVideo(): void {
  define('sub-video', SubVideo)
}

declare global {
  interface HTMLElementTagNameMap {
    'sub-video': SubVideo
  }
}

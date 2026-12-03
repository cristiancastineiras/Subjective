import { defineButton } from '@sub/core/button'
import { defineCarousel } from '@sub/core/carousel'
import { defineHeading } from '@sub/core/heading'
import { defineText } from '@sub/core/text'
import type { Demo } from '../demo'

export default {
  id: "carousel",
  title: "Carousel",
  group: "Data",
  description: "ARIA carousel: slides that slide, only the current one reachable, real controls and an autoplay that holds under the pointer, stops when you take over, waits under reduced motion and always says what its button will do.",
  define: () => {
    defineCarousel()
    defineHeading()
    defineText()
    defineButton()
  },
  html: `
<sub-carousel class="wide" label="Featured guides" autoplay interval="4000">
  <div style="display: grid; align-content: center; gap: var(--sub-space-3); min-block-size: 14rem; padding: var(--sub-space-8) var(--sub-space-12); background: var(--sub-color-accent-subtle)">
    <sub-heading level="3" size="3">Accessible forms</sub-heading>
    <sub-text tone="muted" size="lg">Labels, hints and errors that work for everyone.</sub-text>
    <div><sub-button variant="secondary" href="#guide">Read the guide</sub-button></div>
  </div>
  <div style="display: grid; align-content: center; gap: var(--sub-space-3); min-block-size: 14rem; padding: var(--sub-space-8) var(--sub-space-12); background: var(--sub-color-surface-sunken)">
    <sub-heading level="3" size="3">Keyboard first</sub-heading>
    <sub-text tone="muted" size="lg">Every control reachable and operable, in a sensible order.</sub-text>
    <div><sub-button variant="secondary" href="#guide">Read the guide</sub-button></div>
  </div>
  <div style="display: grid; align-content: center; gap: var(--sub-space-3); min-block-size: 14rem; padding: var(--sub-space-8) var(--sub-space-12); background: var(--sub-color-surface)">
    <sub-heading level="3" size="3">Readable type</sub-heading>
    <sub-text tone="muted" size="lg">Sizes, line length and spacing that last on every screen.</sub-text>
    <div><sub-button variant="secondary" href="#guide">Read the guide</sub-button></div>
  </div>
</sub-carousel>
`,
  tokens: ["carousel"],
  props: { selector: 'sub-carousel', controls: [{ name: 'autoplay', type: 'boolean' }, { name: 'interval', type: 'number', min: 2000, max: 10000, step: 500 }] },
  keyboard: [
    ["Tab", "Start/stop, Previous, one button per slide, Next (focus inside stops the show)"],
    ["Enter, Space", "Activate"],
  ],
} satisfies Demo

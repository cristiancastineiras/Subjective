import { defineVideo } from '@sub/core/video'
import type { Demo } from '../demo'

export default {
  id: "video",
  title: "Video player",
  group: "Content",
  description: "The native video under controls that are real, named buttons and sliders: captions, a transcript, speed, picture in picture and full screen. No sound by surprise, shortcuts only inside the player.",
  define: defineVideo,
  html: `
<sub-video class="wide" label="Accessible by default, a 12-second tour" poster="media/poster.jpg" style="max-inline-size: 48rem">
  <source src="media/sample.webm" type="video/webm">
  <source src="media/sample.mp4" type="video/mp4">
  <track kind="captions" src="media/sample.en.vtt" srclang="en" label="English">
  <div slot="transcript">
    <p>Every component starts accessible: real controls, names in words, focus you can see.</p>
    <p>Shape it with tokens; the audit keeps it honest.</p>
  </div>
</sub-video>
`,
  tokens: ["video"],
  props: { selector: 'sub-video', controls: [{ name: 'loop', type: 'boolean' }, { name: 'muted', type: 'boolean' }] },
  keyboard: [
    ["Tab", "Seek, play, back 10 s, forward 10 s, mute, volume, captions, speed, picture in picture, full screen"],
    ["K", "Play or pause (while focus is in the player)"],
    ["J, L", "Back or forward 10 seconds"],
    ["Left, Right", "Back or forward 5 seconds (on the seek slider: its own steps)"],
    ["M, C, F", "Mute, captions, full screen"],
  ],
  setup(preview, log) {
    const video = preview.querySelector('sub-video')
    for (const type of ['play', 'pause', 'ended']) video?.addEventListener(type, () => log(`Video: ${type}`))
  },
} satisfies Demo

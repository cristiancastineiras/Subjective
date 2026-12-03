import { defineDatePicker } from '@sub/core/date-picker'
import type { Demo } from '../demo'

export default {
  id: "date-picker",
  title: "Date picker",
  group: "Forms",
  description: "A typeable yyyy-mm-dd field plus a calendar popover; Esc returns to the field. mode=\"range\" gives two fields (start and end) and a two-month calendar; a typed date the calendar would not allow is an error too.",
  define: defineDatePicker,
  html: `
<div class="stack">
  <sub-date-picker name="start" label="Start date" value="2026-11-26" hint="Type a date or press Alt+Down" locale="en-GB" required></sub-date-picker>
  <sub-date-picker name="end" label="End date" min="2026-11-01" max="2026-12-31" locale="en-GB"></sub-date-picker>
  <sub-date-picker name="stay" label="Stay" mode="range" value="2026-11-24/2026-11-28" unavailable="2026-12-04/2026-12-06" hint="Check-in, then check-out" locale="en-GB"></sub-date-picker>
  <sub-date-picker name="birth" label="Date of birth" caption="dropdown" max="2026-12-31" locale="en-GB"></sub-date-picker>
</div>
`,
  tokens: ["field", "calendar"],
  props: { selector: 'sub-date-picker', controls: [{ name: 'locale', type: 'select', options: ['en-GB', 'en-US', 'es-ES', 'de-DE', 'ja-JP'] }, { name: 'caption', type: 'select', options: ['label', 'dropdown'] }, { name: 'week-numbers', type: 'boolean' }, { name: 'required', type: 'boolean' }, { name: 'disabled', type: 'boolean' }] },
  keyboard: [
    ["Type", "yyyy-mm-dd"],
    ["Alt+Down or the button", "Open the calendar"],
    ["Arrows / PageUp / PageDown / Home / End", "Move in the calendar"],
    ["Enter, Space", "Pick the date (a range: start, then end)"],
    ["Esc", "Drop a half-made range; again: close and return to the field"],
  ],
} satisfies Demo

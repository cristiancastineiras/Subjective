import { defineCalendar, unavailableTest, type SubCalendar } from '@sub/core/calendar'
import type { Demo } from '../demo'

// a nightly price under each day of the stay calendar (what a booking site shows)
const nightly = (d: Date) => (d.getDay() === 5 || d.getDay() === 6 ? 129 : 89)

export default {
  id: "calendar",
  title: "Calendar",
  group: "Data",
  description: "One date, several or a range, over one or more months: the model of react-day-picker (shadcn/ui) with the accessibility of React Aria. Month and year drop-downs to jump far, week numbers, unavailable days that the keyboard still reaches, and a short text under each day.",
  define: defineCalendar,
  html: `
<div class="row cal-demos">
  <section>
    <h3>One date</h3>
    <sub-calendar value="2026-11-26" locale="en-GB"></sub-calendar>
  </section>
  <section>
    <h3>Date of birth: month and year drop-downs</h3>
    <sub-calendar caption="dropdown" value="1990-06-15" max="2026-12-31" locale="en-GB"></sub-calendar>
  </section>
  <section>
    <h3>Delivery days: weekdays only, with week numbers</h3>
    <sub-calendar mode="multiple" value="2026-11-24,2026-11-26" unavailable-days="0 6" week-numbers locale="en-GB"></sub-calendar>
  </section>
  <section>
    <h3>A stay: a range over two months, with prices</h3>
    <sub-calendar id="stay" mode="range" months="2" value="2026-11-24/2026-11-28" unavailable="2026-12-04/2026-12-06" locale="en-GB">
      <p slot="footer" id="stay-total" class="cal-total"></p>
    </sub-calendar>
  </section>
</div>
`,
  tokens: ["calendar"],
  props: {
    selector: 'sub-calendar',
    controls: [
      { name: 'locale', type: 'select', options: ['en-GB', 'en-US', 'es-ES', 'de-DE', 'ja-JP'] },
      { name: 'mode', type: 'select', options: ['single', 'range', 'multiple'] },
      { name: 'caption', type: 'select', options: ['label', 'dropdown'] },
      { name: 'months', type: 'number', min: 1, max: 3 },
      { name: 'week-numbers', type: 'boolean' },
      { name: 'first-day', type: 'number', min: 0, max: 6 },
    ],
  },
  keyboard: [
    ["Arrows", "Day / week"],
    ["Home / End", "Start / end of the week"],
    ["PageUp / PageDown", "Month (Shift: year)"],
    ["Enter, Space", "Pick the day (a range: the start, then the end)"],
    ["Esc", "Drop a half-made range"],
  ],
  setup(preview, log) {
    const stay = preview.querySelector<SubCalendar>('#stay')
    const total = preview.querySelector<HTMLElement>('#stay-total')
    if (stay && total) {
      const taken = unavailableTest(stay.unavailable, '')
      stay.dayInfo = (d) => (taken?.(d) ? null : `€${nightly(d)}`)
      const sum = () => {
        const [a, b] = stay.value.split('/').map((v) => new Date(`${v}T00:00`))
        if (!a || !b || Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return (total.textContent = '')
        let price = 0
        let nights = 0
        for (let d = new Date(a); d < b; d.setDate(d.getDate() + 1)) {
          price += nightly(d)
          nights++
        }
        total.textContent = nights ? `${nights} ${nights === 1 ? 'night' : 'nights'} · €${price}` : 'Pick a check-out day after check-in'
      }
      sum()
      stay.addEventListener('change', sum)
    }
    preview.addEventListener('sub-select', (e) => log(`Picked ${(e as CustomEvent<{ value: string }>).detail.value}.`))
    preview.addEventListener('sub-month', (e) => log(`Showing ${(e as CustomEvent<{ month: string }>).detail.month}.`))
  },
} satisfies Demo

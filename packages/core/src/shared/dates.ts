/**
 * Calendar days as plain local dates (never times) and the ISO strings the components use for them. Shared by the
 * calendar and the date picker, so a date field can check what it was typed without loading the calendar.
 */

const pad = (n: number) => String(n).padStart(2, '0')

export const toIso = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function parseIso(v: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim())
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return d.getFullYear() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 && d.getDate() === Number(m[3]) ? d : null
}

/** `2026-11-03/2026-11-10` (an ISO 8601 interval) -> [start, end], in order */
export function parseRange(v: string): [Date, Date] | null {
  const [a = '', b = ''] = v.split('/')
  const s = parseIso(a)
  const e = parseIso(b)
  if (!s || !e) return null
  return s <= e ? [s, e] : [e, s]
}

export const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

/** Dates and ISO intervals separated by commas or spaces: `2026-12-24, 2026-12-28/2026-12-31` */
const parseDateList = (v: string): Array<[string, string]> =>
  v.split(/[\s,]+/).flatMap((t) => {
    const [a = '', b = a] = t.split('/')
    return parseIso(a) && parseIso(b) ? [(a <= b ? [a, b] : [b, a]) as [string, string]] : []
  })

/**
 * The days that cannot be picked, from the three rules a calendar (and a date picker) takes: a list of dates and ranges,
 * weekdays (`0 6`) and a function. Null when there is no rule.
 */
export function unavailableTest(list: string, weekdays: string, fn?: (date: Date) => boolean): ((d: Date) => boolean) | null {
  const ranges = parseDateList(list)
  const days = new Set(weekdays.split(/[\s,]+/).filter((v) => /^[0-6]$/.test(v)).map(Number))
  if (!ranges.length && !days.size && !fn) return null
  return (d) => {
    const iso = toIso(d)
    return days.has(d.getDay()) || ranges.some(([a, b]) => iso >= a && iso <= b) || Boolean(fn?.(d))
  }
}

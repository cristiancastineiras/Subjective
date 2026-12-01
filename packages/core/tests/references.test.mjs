// Every component in the contract has its "why" (pattern, WCAG criteria, decisions), and every reference resolves to
// a real criterion or pattern page. Run after a build: pnpm --filter @sub/core test:unit
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { PATTERNS, WCAG, referencedTags, referencesOf } from '../dist/references.js'

const manifest = JSON.parse(readFileSync(new URL('../custom-elements.json', import.meta.url), 'utf8'))
const tags = manifest.modules.flatMap((m) => (m.declarations ?? []).filter((d) => d.tagName).map((d) => d.tagName))

test('every custom element of the contract has references', () => {
  const missing = tags.filter((tag) => !referencesOf(tag))
  assert.deepEqual(missing, [], `no references for: ${missing.join(', ')}`)
})

test('every reference names a real criterion and pattern, with a reason', () => {
  for (const tag of referencedTags) {
    const ref = referencesOf(tag)
    assert.ok(ref.why.length > 0, `${tag}: why`)
    assert.ok(ref.criteria.length > 0, `${tag}: at least one WCAG criterion`)
    for (const c of ref.criteria) assert.match(c.url, /^https:\/\/www\.w3\.org\/WAI\/WCAG22\/Understanding\/[a-z-]+$/)
  }
  // a typo in a criterion number would silently drop it: compare with the raw data
  const source = readFileSync(new URL('../src/references.ts', import.meta.url), 'utf8')
  for (const [, list] of source.matchAll(/wcag: \[([^\]]*)\]/g)) {
    for (const [, sc] of list.matchAll(/'([\d.]+)'/g)) assert.ok(WCAG[sc], `unknown WCAG criterion ${sc}`)
  }
  for (const [, id] of source.matchAll(/pattern: '([a-z-]+)'/g)) assert.ok(PATTERNS[id], `unknown APG pattern ${id}`)
})

test('the references only cite components that exist', () => {
  const unknown = referencedTags.filter((tag) => !tags.includes(tag))
  assert.deepEqual(unknown, [], `references for unknown tags: ${unknown.join(', ')}`)
})

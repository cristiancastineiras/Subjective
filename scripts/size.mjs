// What an app really ships when it uses SUB: each component entry bundled on its own the way an app's bundler would
// (Lit included, minified, gzip), plus a few typical screens. Budgets keep it that way: the script fails when a
// component or a screen grows past its budget.
//
//   pnpm size                 (after `pnpm build`)
//   pnpm size --json          machine-readable
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = join(root, 'packages/core/dist')

/** Kilobytes after gzip that a component (with Lit and everything it pulls in) may cost at first load */
const COMPONENT_BUDGET = 20
/** Typical screens: what they import, and their budget in kB gzip */
const SCREENS = {
  'a button': { imports: ['button'], budget: 12 },
  'sign-in form': { imports: ['form', 'input', 'checkbox', 'button', 'link', 'alert'], budget: 20 },
  'settings page': { imports: ['tabs', 'switch', 'select', 'segmented', 'button', 'card', 'toast:defineToaster'], budget: 27 },
  'data table': { imports: ['table', 'pagination', 'input', 'menu', 'badge', 'button'], budget: 26 },
  checkout: { imports: ['form', 'input', 'select', 'radio:defineRadioGroup', 'checkbox', 'button', 'card', 'descriptions', 'alert', 'stepper'], budget: 30 },
}

const dir = mkdtempSync(join(tmpdir(), 'sub-size-'))
async function measure(name, source) {
  const entry = join(dir, `${name.replace(/[^a-z0-9]+/gi, '-')}.js`)
  writeFileSync(entry, source)
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    root: dir,
    resolve: { alias: [{ find: /^@sub\/core\/(.+)$/, replacement: `${dist}/$1.js` }] },
    build: { write: false, minify: true, modulePreload: false, rolldownOptions: { input: entry } },
  })
  const chunks = (Array.isArray(out) ? out : [out]).flatMap((o) => o.output).filter((c) => c.type === 'chunk')
  // What loads first: the entry and everything it imports statically. The rest (import()) arrives on demand.
  const byName = new Map(chunks.map((c) => [c.fileName, c]))
  const initial = new Set()
  const visit = (c) => {
    if (!c || initial.has(c)) return
    initial.add(c)
    for (const name of c.imports) visit(byName.get(name))
  }
  for (const c of chunks.filter((c) => c.isEntry)) visit(c)
  const first = [...initial].map((c) => c.code).join('\n')
  const later = chunks.filter((c) => !initial.has(c)).map((c) => c.code).join('\n')
  return { min: Buffer.byteLength(first), gzip: gzipSync(first, { level: 9 }).length, lazy: later ? gzipSync(later, { level: 9 }).length : 0 }
}

const define = (name) => `define${name.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase())}`
const entries = readdirSync(dist).filter((f) => f.endsWith('.js') && f !== 'index.js' && f !== 'auto.js').map((f) => f.replace(/\.js$/, ''))

const components = []
for (const name of entries) {
  // the whole module (a component's define function, or a utility's exports): what using the entry costs
  const size = await measure(name, `import * as m from '@sub/core/${name}'\nglobalThis.__sub = m\n`)
  components.push({ name, ...size })
}
const screens = []
for (const [name, { imports, budget }] of Object.entries(SCREENS)) {
  // 'entry' or 'entry:defineName' when the function is not define<Entry> (toast -> defineToaster)
  const parts = imports.map((i) => {
    const [entry, fn] = i.split(':')
    return { entry, fn: fn ?? define(entry) }
  })
  const source = parts.map((p) => `import { ${p.fn} } from '@sub/core/${p.entry}'`).join('\n') + '\n' + parts.map((p) => `${p.fn}()`).join('\n')
  screens.push({ name, imports, budget, ...(await measure(name, source)) })
}
const all = await measure('all', `import { defineAll } from '@sub/core/index'\ndefineAll()\n`)
rmSync(dir, { recursive: true, force: true })

const kb = (n) => (n / 1024).toFixed(1)
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ components, screens, all }, null, 2))
} else {
  console.log('Component entries (each with Lit and what it pulls in), kB minified / gzip at first load, + gzip loaded on demand:')
  for (const c of [...components].sort((a, b) => b.gzip - a.gzip)) console.log(`  ${c.name.padEnd(16)} ${kb(c.min).padStart(6)} / ${kb(c.gzip).padStart(5)}${c.lazy ? `   + ${kb(c.lazy)} on demand` : ''}`)
  console.log('\nScreens, kB gzip (budget):')
  for (const s of screens) console.log(`  ${s.name.padEnd(16)} ${kb(s.gzip).padStart(5)} (${s.budget})  ${s.imports.map((i) => i.split(':')[0]).join(', ')}`)
  console.log(`\nEverything (defineAll): ${kb(all.min)} kB minified / ${kb(all.gzip)} kB gzip`)
}

const over = [
  ...components.filter((c) => c.gzip / 1024 > COMPONENT_BUDGET).map((c) => `${c.name}: ${kb(c.gzip)} kB > ${COMPONENT_BUDGET} kB`),
  ...screens.filter((s) => s.gzip / 1024 > s.budget).map((s) => `${s.name}: ${kb(s.gzip)} kB > ${s.budget} kB`),
]
if (over.length) {
  console.error(`\nOver budget:\n  ${over.join('\n  ')}`)
  process.exit(1)
}

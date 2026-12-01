// Writes web/data/catalog.json: the component catalogue (group, title and description of every playground page,
// and the tags it shows) and the figures of the home page, read from the sources so they never drift:
//
//   playground/src/demos/*.ts            id, title, group, description (the same fields the playground's index reads)
//   packages/core/custom-elements.json   every custom element (the component contract)
//   packages/core/icons.config.json      the icons that ship
//   scripts/gen-frameworks.mjs           the framework packages it generates
//
//   node web/scripts/sync-catalog.mjs          (after `pnpm build`, which writes custom-elements.json)
//
// Spanish titles and descriptions live in web/data/catalog_es.yaml; this script lists the ones that are missing.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const repo = new URL('../../', import.meta.url)
const read = (path) => readFileSync(new URL(path, repo), 'utf8')

// ---- the playground pages ----------------------------------------------------------------------------------------
const demosDir = new URL('playground/src/demos/', repo)
const KEYS = ['id', 'title', 'group', 'description']
const demos = readdirSync(demosDir)
  .filter((f) => f.endsWith('.ts'))
  .sort()
  .map((file) => {
    const source = readFileSync(new URL(file, demosDir), 'utf8')
    const meta = {}
    for (const key of KEYS) {
      const match = source.match(new RegExp(`^\\s*${key}:\\s*("(?:[^"\\\\]|\\\\.)*")`, 'm'))
      if (!match) throw new Error(`playground/src/demos/${file}: no "${key}"`)
      meta[key] = JSON.parse(match[1])
    }
    // the tags the page shows, in order of appearance: what you write to use it
    const html = source.match(/html:\s*`([\s\S]*?)`/)?.[1] ?? ''
    const tags = [...new Set([...html.matchAll(/<(sub-[a-z-]+)/g)].map((m) => m[1]))]
    return { ...meta, tags }
  })

// ---- the contract ------------------------------------------------------------------------------------------------
const manifestPath = new URL('packages/core/custom-elements.json', repo)
if (!existsSync(manifestPath)) {
  console.error('packages/core/custom-elements.json is missing: run `pnpm build` at the root first.')
  process.exit(1)
}
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const elements = manifest.modules.flatMap((m) => (m.declarations ?? []).filter((d) => d.tagName).map((d) => d.tagName))
const known = new Set(elements)

// A page's main tag: sub-<id> when it exists, else the first tag it shows that the contract knows.
for (const demo of demos) {
  const own = `sub-${demo.id}`
  // Helpers a page uses to show its component (a button to open a dialog, options of a select) are not its tags.
  const HELPERS = new Set(['sub-button', 'sub-input', 'sub-option', 'sub-select', 'sub-badge', 'sub-card', 'sub-chip', 'sub-avatar', 'sub-grid', 'sub-checkbox'])
  const shown = demo.tags.filter((t) => known.has(t))
  demo.tags =
    demo.group === 'Utilities'
      ? shown.filter((t) => t === own) // mostly functions, not elements
      : shown.includes(own)
        ? [own, ...shown.filter((t) => t !== own && !HELPERS.has(t))]
        : shown.filter((t) => !HELPERS.has(t))
  demo.tags = demo.tags.slice(0, 3)
}

// Whole screens made of components: listed apart (data.examples), they are not components themselves
const examples = demos.filter((d) => d.group === 'Examples').map(({ id, title, description }) => ({ id, title, description }))
const components = demos.filter((d) => d.group !== 'Examples')

// Why each one is built so (@sub/core/references): its APG pattern and the WCAG criteria its defaults meet
const { referencesOf } = await import(new URL('packages/core/dist/references.js', repo).href)
for (const demo of components) {
  const tag = ({ toast: 'sub-toaster', layout: 'sub-container', shell: 'sub-layout' })[demo.id] ?? `sub-${demo.id}`
  const ref = referencesOf(tag)
  if (!ref) continue
  demo.pattern = ref.pattern ? { title: ref.pattern.title, url: ref.pattern.url } : undefined
  demo.wcag = ref.criteria.map(({ sc, title, level, url }) => ({ sc, title, level, url }))
}

const GROUPS = ['Actions', 'Forms', 'Navigation', 'Disclosure', 'Feedback', 'Data', 'Content', 'Layout', 'Patterns', 'Utilities']
const unknown = [...new Set(components.map((d) => d.group))].filter((g) => !GROUPS.includes(g))
if (unknown.length) throw new Error(`New group(s) in the playground: ${unknown.join(', ')}. Add them to GROUPS and to i18n (group_*).`)

const groups = GROUPS.map((name) => ({
  name,
  key: name.toLowerCase(),
  items: components.filter((d) => d.group === name).sort((a, b) => a.title.localeCompare(b.title)),
})).filter((g) => g.items.length)

// ---- figures -----------------------------------------------------------------------------------------------------
const icons = JSON.parse(read('packages/core/icons.config.json')).icons.length
// one package per framework, each with the code scripts/gen-frameworks.mjs generates
const packagesDir = new URL('packages/', repo)
const frameworks = readdirSync(packagesDir).filter((name) => existsSync(new URL(`${name}/generated/`, packagesDir)))
const numbers = {
  elements: elements.length,
  pages: components.length,
  components: components.filter((d) => d.group !== 'Utilities').length,
  examples: examples.length,
  icons,
  frameworks: frameworks.length,
}

mkdirSync(new URL('../data/', import.meta.url), { recursive: true })
const out = { generated: 'web/scripts/sync-catalog.mjs', numbers, groups, examples }
writeFileSync(new URL('../data/catalog.json', import.meta.url), JSON.stringify(out, null, 2) + '\n')
console.log(`data/catalog.json: ${components.length} pages in ${groups.length} groups, ${examples.length} examples, ${elements.length} elements, ${icons} icons, ${numbers.frameworks} frameworks`)

// ---- Spanish --------------------------------------------------------------------------------------------------------
const esPath = fileURLToPath(new URL('../data/catalog_es.yaml', import.meta.url))
if (existsSync(esPath)) {
  const es = readFileSync(esPath, 'utf8')
  const missing = demos.filter((d) => !new RegExp(`^${d.id}:`, 'm').test(es)).map((d) => d.id)
  if (missing.length) console.warn(`catalog_es.yaml has no Spanish for: ${missing.join(', ')} (the page shows the English text)`)
}

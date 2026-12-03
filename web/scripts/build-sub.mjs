// Bundles what the site takes from SUB into web/assets/sub/, where Hugo picks it up (fingerprint + integrity):
//
//   site-<hash>.js  src/main.js: the SUB components the pages use (from @sub/core's build) and the site's behaviour
//   chunks/         the parts loaded later (the live examples, loaded when you scroll near them)
//   site.css    @sub/tokens (palette, scales, light + dark, component tokens) and Atkinson Hyperlegible
//   fonts/      the font files site.css points at
//
// The components come from packages/core/dist, so build the core first (`pnpm build` at the root).
//
//   node web/scripts/build-sub.mjs            once
//   node web/scripts/build-sub.mjs --watch    and again on every change (scripts/dev.mjs does this)
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const coreDist = new URL('../../packages/core/dist/index.js', import.meta.url)
if (!existsSync(coreDist)) {
  console.error('@sub/core is not built yet: run `pnpm build` at the root of the repository first.')
  process.exit(1)
}

const watch = process.argv.includes('--watch')
// --out <dir>: somewhere else than assets/sub (a build for tests while `pnpm web` keeps assets/sub)
const outArg = process.argv.indexOf('--out')
const outDir = outArg > -1 ? resolve(process.argv[outArg + 1]) : 'assets/sub'

await build({
  root,
  configFile: false,
  logLevel: watch ? 'info' : 'warn',
  // Relative URLs: Hugo serves the bundle under the site's base path (/Subjective/ on GitHub Pages).
  base: './',
  publicDir: false,
  build: {
    outDir,
    emptyOutDir: !watch,
    target: 'es2022',
    modulePreload: false,
    // one stylesheet for the whole site, tied to no chunk: what loads later (a date picker's calendar) must not try
    // to preload site.css by that name, since Hugo serves it fingerprinted under another one
    cssCodeSplit: false,
    reportCompressedSize: !watch,
    watch: watch ? { include: ['src/**', '../packages/core/dist/**', '../packages/tokens/**/*.css'] } : null,
    rolldownOptions: {
      input: { site: 'src/main.js' },
      output: {
        // hashed by Vite, not by Hugo: the later chunks import the entry by this very name
        // (while watching, fixed names: the files are rewritten in place and Hugo reloads the page)
        entryFileNames: watch ? '[name]-dev.js' : '[name]-[hash].js',
        chunkFileNames: watch ? 'chunks/[name].js' : 'chunks/[name]-[hash].js',
        assetFileNames: ({ names }) =>
          /\.(woff2?|ttf|otf)$/.test(names?.[0] ?? '') ? 'fonts/[name]-[hash][extname]' : /\.css$/.test(names?.[0] ?? '') ? 'site.css' : '[name][extname]',
      },
    },
  },
})
// The component contract, published by the site at sub/custom-elements.json (llms.txt links to it).
const out = resolve(root, outDir)
mkdirSync(out, { recursive: true })
copyFileSync(new URL('../../packages/core/custom-elements.json', import.meta.url), join(out, 'custom-elements.json'))
if (!watch) console.log(`${outDir === 'assets/sub' ? 'assets/sub/' : out} written`)

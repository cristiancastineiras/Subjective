// Local site with live reload: the SUB bundle rebuilds on every change (src/, the core's build, the tokens) and
// `hugo server` reloads the page when it does, or when a layout, a page or the CSS changes.
//
//   pnpm web      (from the root; needs `pnpm build` once, for @sub/core's dist/)
//
// Extra arguments go to `hugo server` (e.g. `pnpm web -- --port 1314`).
import { spawn } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const web = fileURLToPath(new URL('..', import.meta.url))
const out = new URL('../assets/sub/', import.meta.url)

// Start clean: a hashed bundle from a production build would shadow the one being watched.
rmSync(out, { recursive: true, force: true })

const children = []
const run = (command, args) => {
  const child = spawn(command, args, { cwd: web, stdio: 'inherit' })
  child.on('exit', (code) => {
    if (code) {
      console.error(`${command} exited with code ${code}`)
      stop(code)
    }
  })
  children.push(child)
  return child
}
const stop = (code = 0) => {
  for (const child of children) child.kill()
  process.exit(code)
}
process.on('SIGINT', () => stop())
process.on('SIGTERM', () => stop())

run(process.execPath, ['scripts/build-sub.mjs', '--watch'])

// Hugo needs the first bundle before it renders anything.
const ready = new URL('site-dev.js', out)
const started = Date.now()
while (!existsSync(ready)) {
  if (Date.now() - started > 120_000) {
    console.error('The SUB bundle did not appear in two minutes: is @sub/core built (`pnpm build`)?')
    stop(1)
  }
  await new Promise((resolve) => setTimeout(resolve, 200))
}
// In memory: Hugo writes to public/ by default, and a production build there must never carry the live reload.
run('hugo', ['server', '--renderToMemory', '--disableFastRender', ...process.argv.slice(2)])

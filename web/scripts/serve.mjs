// Serves web/public/ the way GitHub Pages does: under the base path of hugo.toml's baseURL (/Subjective/), with
// 404.html for what is not there. For the site tests and for looking at a production build.
//
//   node web/scripts/serve.mjs [--port 4180] [--dir <folder>]     (default web/public/; SUB_WEB_PUBLIC also sets it)
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const dirArg = process.argv.indexOf('--dir')
const chosen = dirArg > -1 ? process.argv[dirArg + 1] : process.env.SUB_WEB_PUBLIC
const publicDir = chosen ? join(resolve(chosen), sep) : fileURLToPath(new URL('../public/', import.meta.url))
const config = readFileSync(new URL('../hugo.toml', import.meta.url), 'utf8')
const base = new URL(config.match(/^baseURL\s*=\s*"([^"]+)"/m)?.[1] ?? 'http://localhost/').pathname
const portArg = process.argv.indexOf('--port')
const port = Number(portArg > -1 ? process.argv[portArg + 1] : process.env.PORT || 4180)

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
}

if (!existsSync(publicDir)) {
  console.error(`${publicDir} does not exist: run "pnpm web:build" first.`)
  process.exit(1)
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost')
  let path = decodeURIComponent(url.pathname)
  if (path === '/' || path === base.slice(0, -1)) {
    res.writeHead(302, { Location: base })
    return res.end()
  }
  if (!path.startsWith(base)) return notFound(res)
  path = normalize(join(publicDir, path.slice(base.length)))
  if (!path.startsWith(publicDir)) return notFound(res)
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html')
  if (!existsSync(path)) return notFound(res)
  res.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream' })
  createReadStream(path).pipe(res)
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}${base}`))

function notFound(res) {
  res.writeHead(404, { 'Content-Type': TYPES['.html'] })
  createReadStream(join(publicDir, '404.html')).pipe(res)
}

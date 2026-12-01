// Draws the site's raster images with a headless Chromium (scripts/browser.mjs), from the pixel sprites:
//
//   static/favicon-32x32.png       the SUB mark, transparent
//   static/apple-touch-icon.png    the SUB mark on white (iOS has no transparency)
//   static/img/og-en.png, og-es.png  the 1200×630 card that links to the site show
//
//   node web/scripts/make-images.mjs     (after build-sub.mjs: the cards use the Atkinson fonts it bundles)
import { mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { launch } from './browser.mjs'

const web = new URL('../', import.meta.url)
const dataUri = (path, type) => `data:${type};base64,${readFileSync(new URL(path, web)).toString('base64')}`
const sprite = (name) => dataUri(`static/pixel/${name}.svg`, 'image/svg+xml')
const font = (pattern) => {
  const dir = new URL('assets/sub/fonts/', web)
  const file = readdirSync(dir).find((f) => pattern.test(f))
  if (!file) throw new Error(`No font matching ${pattern} in assets/sub/fonts/: run scripts/build-sub.mjs first.`)
  return dataUri(`assets/sub/fonts/${file}`, 'font/woff2')
}

const CARDS = {
  en: {
    eyebrow: 'Web Components · WCAG 2.2 AA',
    title: 'Accessible Web Components that <mark>prove it</mark>',
    sub: '80+ components, a token for every property and an audit() that measures them as you configure them.',
  },
  es: {
    eyebrow: 'Web Components · WCAG 2.2 AA',
    title: 'Web Components accesibles que <mark>lo demuestran</mark>',
    sub: 'Más de 80 componentes, un token para cada propiedad y un audit() que los mide mientras los configuras.',
  },
}
const FRAMEWORKS = ['html', 'react', 'vue', 'angular', 'svelte', 'solid', 'preact']

const tile = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Crect x='1' y='1' width='6' height='6' fill='%23000' opacity='.05'/%3E%3Crect x='1' y='1' width='3' height='3' fill='%23000' opacity='.05'/%3E%3C/svg%3E")`

/** Loose pixels on the right, always the same ones (fixed seed) */
function pixels() {
  let seed = 7
  const rand = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff)
  const colours = ['#1d70b8', '#5694ca', '#8ab4dc', '#144e81', '#ffdd00', '#0b0c0c', '#bcd5ea', '#003078']
  let out = ''
  for (let i = 0; i < 70; i++) {
    const x = 700 + Math.floor(rand() * 31) * 16
    const y = Math.floor(rand() * 40) * 16
    const c = colours[Math.floor(rand() * colours.length)]
    const s = rand() < 0.2 ? 32 : 16
    const fade = Math.min(1, (x - 700) / 300)
    out += `<i style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;background-color:${c};opacity:${(0.25 + 0.6 * fade).toFixed(2)}"></i>`
  }
  return out
}

function card(lang) {
  const t = CARDS[lang]
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>
@font-face { font-family: Atk; font-weight: 700; src: url(${font(/^atkinson-hyperlegible-next-latin-700-normal-.*\.woff2$/)}) format('woff2'); }
@font-face { font-family: Atk; font-weight: 400; src: url(${font(/^atkinson-hyperlegible-next-latin-400-normal-.*\.woff2$/)}) format('woff2'); }
@font-face { font-family: AtkMono; font-weight: 700; src: url(${font(/^atkinson-hyperlegible-mono-latin-700-normal-.*\.woff2$/)}) format('woff2'); }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; overflow: hidden; position: relative; background: ${tile}, #fff; color: #0b0c0c; font-family: Atk, sans-serif; }
.px i { position: absolute; display: block; background-image: ${tile}; }
.frame { position: absolute; inset: 0; border: 12px solid #0b0c0c; box-shadow: inset 0 0 0 10px #ffdd00; }
.content { position: absolute; left: 84px; top: 58px; width: 740px; }
.brand { display: flex; align-items: center; gap: 20px; margin-bottom: 28px; }
.brand img { width: 80px; height: 80px; }
.brand b { font: 700 56px/1 AtkMono, monospace; letter-spacing: 0.04em; }
.eyebrow { font: 700 22px/1 AtkMono, monospace; letter-spacing: 0.06em; text-transform: uppercase; margin-bottom: 18px; display: flex; align-items: center; gap: 12px; }
.eyebrow::before { content: ''; width: 16px; height: 16px; background: #ffdd00; box-shadow: 0 0 0 3px #0b0c0c; }
h1 { font-size: 58px; line-height: 1.06; letter-spacing: -0.03em; font-weight: 700; }
mark { background: #ffdd00; color: #0b0c0c; padding: 0 0.1em; box-shadow: 0 0 0 4px #0b0c0c; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
p { margin-top: 22px; font-size: 25px; line-height: 1.35; color: #3b3d3e; max-width: 720px; }
.fw { position: absolute; left: 84px; bottom: 44px; display: flex; gap: 18px; }
.fw img { width: 44px; height: 44px; filter: drop-shadow(3px 3px 0 rgb(11 12 12 / 0.18)); }
.a11y { position: absolute; right: 92px; bottom: 70px; width: 168px; height: 168px; filter: drop-shadow(8px 8px 0 rgb(11 12 12 / 0.18)); }
</style></head><body>
<div class="px">${pixels()}</div>
<div class="content">
  <div class="brand"><img src="${sprite('sub')}" alt=""><b>SUB</b></div>
  <div class="eyebrow">${t.eyebrow}</div>
  <h1>${t.title}</h1>
  <p>${t.sub}</p>
</div>
<div class="fw">${FRAMEWORKS.map((f) => `<img src="${sprite(f)}" alt="">`).join('')}</div>
<img class="a11y" src="${sprite('a11y')}" alt="">
<div class="frame"></div>
</body></html>`
}

const browser = await launch()
try {
  const page = await browser.newPage()

  // Favicons: the mark, crisp (16 cells → 2 pixels per cell at 32px)
  await page.setViewportSize({ width: 32, height: 32 })
  await page.setContent(`<style>*{margin:0}body{background:transparent}</style><img src="${sprite('sub')}" width="32" height="32" style="display:block">`)
  await page.screenshot({ path: fileURLToPath(new URL('static/favicon-32x32.png', web)), omitBackground: true })

  await page.setViewportSize({ width: 180, height: 180 })
  await page.setContent(`<style>*{margin:0}body{background:#fff;display:grid;place-items:center;width:180px;height:180px}</style><img src="${sprite('sub')}" width="144" height="144">`)
  await page.screenshot({ path: fileURLToPath(new URL('static/apple-touch-icon.png', web)) })

  mkdirSync(new URL('static/img/', web), { recursive: true })
  await page.setViewportSize({ width: 1200, height: 630 })
  for (const lang of Object.keys(CARDS)) {
    await page.setContent(card(lang), { waitUntil: 'load' })
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: fileURLToPath(new URL(`static/img/og-${lang}.png`, web)) })
  }
  console.log('favicon-32x32.png, apple-touch-icon.png, img/og-en.png, img/og-es.png written')
} finally {
  await browser.close()
}

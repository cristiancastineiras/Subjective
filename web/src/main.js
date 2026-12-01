/**
 * The website's JavaScript (bundled by scripts/build-sub.mjs into assets/sub/site.js). It registers the SUB
 * components the pages are made of and adds a few behaviours. Without it the pages still read: text, links and
 * code are plain HTML.
 */
import './tokens.css'
import { setMessages } from '@sub/core'
import { defineAccordion } from '@sub/core/accordion'
import { defineAlert } from '@sub/core/alert'
import { announce } from '@sub/core/announce'
import { defineAnchor } from '@sub/core/anchor'
import { defineBadge } from '@sub/core/badge'
import { defineBorderBeam } from '@sub/core/border-beam'
import { defineButton } from '@sub/core/button'
import { defineCard } from '@sub/core/card'
import { defineFloatButton } from '@sub/core/float-button'
import { defineIcon } from '@sub/core/icon'
import { defineIconButton } from '@sub/core/icon-button'
import { defineResult } from '@sub/core/result'
import { defineSkipLink } from '@sub/core/skip-link'
import { defineStatistic } from '@sub/core/statistic'
import { defineTabs } from '@sub/core/tabs'
import { defineText } from '@sub/core/text'
import { messagesEs } from './messages-es.js'

const root = document.documentElement
const spanish = root.lang.startsWith('es')
const motionOk = () => !matchMedia('(prefers-reduced-motion: reduce)').matches
const repo = document.body.dataset.repo

// The components read their strings when they render: translate first, then register them.
if (spanish) setMessages(messagesEs)

defineSkipLink()
defineButton()
defineIconButton()
defineIcon()
defineBadge()
defineAlert()
defineCard()
defineAccordion()
defineTabs()
defineText()
defineStatistic()
defineAnchor()
defineFloatButton()
defineBorderBeam()
defineResult()

// ---- light / dark ---------------------------------------------------------------------------------------------
// The theme is painted before the first frame by the inline script in <head> (layouts/_partials/head.html): the
// visitor's choice if there is one, otherwise the system's. The button stores an explicit choice.
const THEME_KEY = 'sub-site-theme'
const system = matchMedia('(prefers-color-scheme: dark)')
const stored = () => {
  try {
    const value = localStorage.getItem(THEME_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null // storage blocked: the system decides
  }
}
const themeListeners = new Set()
const setTheme = (mode) => {
  root.dataset.subTheme = mode
  for (const button of document.querySelectorAll('[data-theme-toggle]')) button.pressed = mode === 'dark'
  for (const listener of themeListeners) listener(mode)
}
for (const button of document.querySelectorAll('[data-theme-toggle]')) {
  button.pressed = root.dataset.subTheme === 'dark'
  button.addEventListener('click', () => {
    // the icon button has already flipped `pressed`
    const mode = button.pressed ? 'dark' : 'light'
    setTheme(mode)
    try {
      localStorage.setItem(THEME_KEY, mode)
    } catch {
      /* private window: the choice lasts for this page */
    }
    announce(button.dataset[mode])
  })
}
system.addEventListener('change', () => {
  if (!stored()) setTheme(system.matches ? 'dark' : 'light')
})
// Another tab changed it
addEventListener('storage', (event) => {
  if (event.key === THEME_KEY) setTheme(stored() ?? (system.matches ? 'dark' : 'light'))
})

// ---- mobile menu ----------------------------------------------------------------------------------------------
const navToggle = document.querySelector('.nav-toggle')
const nav = document.getElementById('site-nav')
if (navToggle && nav) {
  navToggle.hidden = false
  const close = () => {
    nav.classList.remove('open')
    navToggle.setAttribute('aria-expanded', 'false')
  }
  navToggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open')
    navToggle.setAttribute('aria-expanded', String(open))
  })
  nav.addEventListener('click', (e) => {
    if (e.target.closest('a')) close()
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      close()
      navToggle.focus()
    }
  })
}

// ---- copy buttons of the code blocks --------------------------------------------------------------------------
document.addEventListener('click', async (event) => {
  const button = event.target.closest?.('[data-copy-code]')
  if (!button) return
  const code = button.closest('[data-code]')?.querySelector('pre code, pre')
  if (!code) return
  try {
    await navigator.clipboard.writeText(code.textContent.replace(/\n$/, ''))
    announce(button.dataset.done)
    button.setAttribute('icon', 'check')
    setTimeout(() => button.setAttribute('icon', 'content_copy'), 1600)
  } catch {
    /* no clipboard permission: the code is still there to select by hand */
  }
})

// ---- GitHub stars of the "give it a star" button ---------------------------------------------------------------
// If the API does not answer (offline, rate limit) the button is still a plain link to the repository.
const starEls = document.querySelectorAll('[data-stars]')
if (repo && starEls.length) {
  const show = (count) => {
    const text = new Intl.NumberFormat(root.lang || 'en', { notation: 'compact' }).format(count)
    starEls.forEach((el) => {
      el.textContent = text
      el.hidden = false
    })
  }
  let cached = null
  try {
    cached = JSON.parse(sessionStorage.getItem('sub-site-stars') ?? 'null')
  } catch {
    /* storage blocked */
  }
  // -1: GitHub did not answer earlier in this session (offline, rate limit); do not ask again on every page
  if (typeof cached === 'number') {
    if (cached > 0) show(cached)
  }
  else {
    fetch(`https://api.github.com/repos/${repo}`, { headers: { Accept: 'application/vnd.github+json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => {
        if (typeof data.stargazers_count !== 'number') return
        try {
          sessionStorage.setItem('sub-site-stars', String(data.stargazers_count))
        } catch {
          /* ignore */
        }
        if (data.stargazers_count > 0) show(data.stargazers_count)
      })
      .catch(() => {
        try {
          sessionStorage.setItem('sub-site-stars', '-1')
        } catch {
          /* ignore */
        }
      })
  }
}

// ---- the live parts of the home page ---------------------------------------------------------------------------
// The hero demo is above the fold: it loads now. The examples further down load when you get near them.
const demo = document.querySelector('[data-demo]')
if (demo) import('./demo.js').then(({ startDemo }) => startDemo(demo, { themeListeners, motionOk }))

const showcase = document.querySelector('[data-showcase]')
if (showcase) {
  const load = () => import('./showcase.js').then(({ startShowcase }) => startShowcase(showcase))
  if (!('IntersectionObserver' in window)) load()
  else {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        observer.disconnect()
        load()
      },
      { rootMargin: '800px 0px' },
    )
    observer.observe(showcase)
  }
}

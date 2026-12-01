/**
 * The hero demo: a small app made of SUB components that you can re-theme with the presets of the Theme SDK
 * (generateTheme + applyTheme, scoped to the demo) and switch to compact density, while audit() measures it.
 * The score is what the library measures on this page, in your browser: nothing is hard-coded.
 */
import { auditAll, isBusy, summarize } from '@sub/core/a11y'
import { announce } from '@sub/core/announce'
import { defineInput } from '@sub/core/input'
import { defineSegmented } from '@sub/core/segmented'
import { defineSwitch } from '@sub/core/switch'
import { applyTheme, generateTheme, presetSeeds } from '@sub/core/theme'

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''))
const settle = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export function startDemo(demo, { themeListeners }) {
  defineInput()
  defineSegmented()
  defineSwitch()

  const app = demo.querySelector('[data-demo-app]')
  const picker = demo.querySelector('[data-demo-theme]')
  const density = demo.querySelector('[data-demo-density]')
  const name = demo.querySelector('[data-demo-name]')
  const framework = demo.querySelector('[data-demo-framework]')
  const done = demo.querySelector('[data-demo-done]')
  const title = demo.querySelector('[data-demo-title]')
  const score = demo.querySelector('[data-demo-score]')
  const badge = score.querySelector('sub-badge')
  const scoreText = score.querySelector('[data-demo-score-text]')

  const themes = presetSeeds.map(generateTheme)
  const siteMode = () => (document.documentElement.dataset.subTheme === 'dark' ? 'dark' : 'light')
  const handle = applyTheme(themes[0], app, siteMode())
  // "minimal" is not a theme but a style pack (@sub/tokens/styles/minimal.css): only token values, scoped with
  // data-sub-style. The theme SDK steps aside while it is on, so the pack shows exactly as it ships.
  let styled = false
  themeListeners.add((mode) => {
    if (styled) app.dataset.subTheme = mode
    else handle.setMode(mode)
    queueAudit(false)
  })

  const optionLabel = (value) => picker.querySelector(`sub-option[value="${value}"]`)?.textContent.trim() ?? ''

  picker.addEventListener('change', () => {
    styled = picker.value === 'minimal'
    if (styled) {
      handle.clear()
      app.dataset.subStyle = 'minimal'
      app.dataset.subTheme = siteMode()
    } else {
      delete app.dataset.subStyle
      handle.setTheme(themes[Number(picker.value)] ?? themes[0])
      handle.setMode(siteMode())
    }
    title.textContent = fill(title.dataset.template, { theme: optionLabel(picker.value) })
    queueAudit(true)
  })

  density.addEventListener('change', () => {
    if (density.checked) app.setAttribute('density', 'compact')
    else app.removeAttribute('density')
    queueAudit(true)
  })

  demo.querySelector('[data-demo-create]').addEventListener('click', () => {
    const project = name.value.trim() || name.getAttribute('value')
    const fw = framework.querySelector(`sub-option[value="${framework.value}"]`)?.textContent.trim() ?? ''
    done.querySelector('[data-demo-done-text]').textContent = fill(done.dataset.template, { project, framework: fw })
    done.hidden = false
  })
  demo.querySelector('[data-demo-reset]').addEventListener('click', () => {
    done.hidden = true
  })

  // ---- the audit ----------------------------------------------------------------------------------------------
  // audit() focuses each control for a moment to measure its focus ring (and puts focus back where it was), so
  // it never runs while you are working inside the demo, and the first run waits until nothing has focus.
  let timer = 0
  let pending = false
  let speak = false
  async function run() {
    pending = false
    const elements = [...app.querySelectorAll('*')].filter((el) => el.localName.startsWith('sub-'))
    await Promise.all(elements.map((el) => el.updateComplete))
    // colours change with a short transition: measure the final ones
    await settle(450)
    if (isBusy(app)) {
      pending = true
      return
    }
    const reports = auditAll(app)
    const summary = summarize(reports)
    const passed = reports.reduce((total, r) => total + r.counts.pass, 0)
    const failed = reports.reduce((total, r) => total + r.counts.fail, 0)
    const text = fill(summary.compliant ? score.dataset.pass : score.dataset.fail, { score: summary.score, passed, failed })
    badge.variant = summary.compliant ? 'success' : 'warning'
    badge.textContent = summary.compliant ? score.dataset.ok : score.dataset.ko
    // what keeps it from 100: the titles of the failing checks (AAA and best practice when it is compliant)
    const review = [...new Set(reports.flatMap((r) => r.checks.filter((c) => c.status === 'fail').map((c) => c.title)))]
    scoreText.textContent = review.length ? `${text} · ${fill(score.dataset.review, { checks: review.join('; ') })}` : text
    score.dataset.state = summary.compliant ? 'pass' : 'fail'
    if (speak) announce(`${badge.textContent}. ${text}`)
    speak = false
  }
  function queueAudit(announceIt) {
    speak ||= announceIt
    clearTimeout(timer)
    timer = setTimeout(run, 60)
  }
  app.addEventListener('focusout', () => {
    if (pending) queueAudit(false)
  })

  const first = () => {
    const active = document.activeElement
    if (!active || active === document.body) queueAudit(false)
    else pending = true
  }
  Promise.all([document.fonts?.ready, customElements.whenDefined('sub-switch')]).then(() =>
    'requestIdleCallback' in window ? requestIdleCallback(first, { timeout: 2500 }) : setTimeout(first, 600),
  )
}

import { referencesOf, type ComponentReference } from '@sub/core/references'
import demoIndex from 'virtual:demo-index'
import type { Demo } from '../demo'

/**
 * "Why it is like this": the decisions behind a component, the WAI-ARIA pattern it follows and the WCAG 2.2 criteria
 * its defaults are built to meet, each linked to the W3C page that explains it (@sub/core/references). On an example
 * page: every component it is made of, with its pattern and a link to its own page.
 */
const pages = new Set(demoIndex.map((d) => d.id))
/** The playground page of a tag, when there is one */
const pageOf = (tag: string): string | undefined => {
  const id = { 'sub-toaster': 'toast', 'sub-container': 'layout', 'sub-stack': 'layout', 'sub-prose': 'layout', 'sub-space': 'flex', 'sub-layout': 'shell' }[tag] ?? tag.replace(/^sub-/, '')
  return pages.has(id) ? id : undefined
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag)
  if (text !== undefined) node.textContent = text
  return node
}
const link = (href: string, text: string, external = false): HTMLAnchorElement => {
  const a = el('a', text)
  a.href = href
  if (external) a.rel = 'noopener'
  return a
}

function details(ref: ComponentReference): DocumentFragment {
  const out = document.createDocumentFragment()
  const why = el('ul')
  why.className = 'why-list'
  for (const line of ref.why) why.append(el('li', line))
  out.append(why)

  const refs = el('dl')
  refs.className = 'why-refs'
  if (ref.pattern) {
    const dd = el('dd')
    dd.append(link(ref.pattern.url, `${ref.pattern.title} (WAI-ARIA Authoring Practices)`, true))
    refs.append(el('dt', 'Pattern'), dd)
  }
  if (ref.criteria.length) {
    const dd = el('dd')
    const list = el('ul')
    for (const c of ref.criteria) {
      const li = el('li')
      li.append(link(c.url, `${c.sc} ${c.title}`, true), document.createTextNode(` (${c.level})`))
      list.append(li)
    }
    dd.append(list)
    refs.append(el('dt', 'WCAG 2.2'), dd)
  }
  if (ref.guides.length) refs.append(el('dt', 'SubUX guides'), el('dd', ref.guides.join(', ')))
  out.append(refs)
  return out
}

export function renderWhy(block: HTMLElement, target: HTMLElement, demo: Demo, preview: HTMLElement): void {
  target.replaceChildren()
  if (demo.group === 'Examples') {
    const tags = [...new Set([...preview.querySelectorAll('*')].map((e) => e.localName).filter((t) => t.startsWith('sub-')))].sort()
    const list = el('ul')
    list.className = 'why-parts'
    for (const tag of tags) {
      const ref = referencesOf(tag)
      if (!ref) continue
      const li = el('li')
      const page = pageOf(tag)
      const name = el('code', `<${tag}>`)
      if (page) {
        const a = link(`?c=${page}`, '')
        a.append(name)
        li.append(a)
      } else li.append(name)
      if (ref.pattern) li.append(document.createTextNode(' · '), link(ref.pattern.url, ref.pattern.title, true))
      li.append(el('p', ref.why[0]))
      list.append(li)
    }
    target.append(el('p', 'Every part of this example is a SUB component, used as its own page describes:'), list)
  } else {
    // the element a page is about (utility pages such as Developer tools have none)
    const tag = ({ toast: 'sub-toaster', layout: 'sub-container', shell: 'sub-layout' } as Record<string, string>)[demo.id] ?? `sub-${demo.id}`
    const own = referencesOf(tag)
    if (own) target.append(details(own))
  }
  block.hidden = !target.childElementCount
}

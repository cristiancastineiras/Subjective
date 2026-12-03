import { html, nothing, type TemplateResult } from 'lit'

type Icons = typeof import('./icons')

let loaded: Icons | undefined
let pending: Promise<Icons> | undefined

/**
 * A named icon for a component where the icon is OPTIONAL (`<sub-button icon>`, `<sub-nav-menu>` links): the
 * loader and the catalogue are fetched only when a page actually uses one, so a plain button costs nothing extra.
 * Until they arrive, an empty box keeps the icon's room (no layout shift) and the host re-renders once they do.
 */
export function namedIcon(host: { requestUpdate(): void }, name: string | undefined): TemplateResult | typeof nothing {
  if (!name) return nothing
  if (loaded) return loaded.renderIcon(name)
  pending ??= import('./icons').then(async (m) => {
    await m.loadIcons()
    loaded = m
    return m
  })
  void pending.then(() => host.requestUpdate())
  return html`<span class="icon" aria-hidden="true"></span>`
}

import type { TemplateResult } from 'lit'
import { svgIcon } from './icon-svg'
import type { iconAliases, materialIcons } from './material-icon-map'

/**
 * Icons by NAME, for components that receive one at runtime (`<sub-icon name>`, `<sub-icon-button icon>`).
 *
 * The catalogue (every icon in `icons.config.json`) is loaded on demand with `import()` the first time one of those
 * components connects, so it is a separate chunk: a page that never shows an icon by name never downloads it, and
 * one that does gets its components first and the catalogue right after (the icon keeps its size meanwhile, so
 * nothing moves). `loadIcons()` starts it earlier, e.g. while the app boots.
 *
 * Components that draw fixed icons import them one by one from `./material-icons` (`iconClose()`), so an app that
 * uses a few components only ships the icons those draw.
 *
 * Icons are Material Symbols (Google, Apache-2.0) rendered as inline SVG: `fill="currentColor"` (follows the text
 * colour, forced-colors safe), no icon font (no ligature text read aloud, no flash while loading). Names are the
 * ones on https://fonts.google.com/icons; `name-fill` is the filled variant. Apps add more with `registerIcon()`.
 */
export type IconName = keyof typeof materialIcons | keyof typeof iconAliases

interface Catalogue {
  icons: Record<string, string>
  aliases: Record<string, string>
}

let catalogue: Catalogue | undefined
let loading: Promise<void> | undefined
/** Directional icons are mirrored in right-to-left layouts */
const directional = new Set<string>()
const custom = new Map<string, string>()

/** Load the catalogue of named icons (once; later calls return the same promise) */
export function loadIcons(): Promise<void> {
  loading ??= import('./material-icon-map').then((m) => {
    catalogue = { icons: m.materialIcons, aliases: m.iconAliases }
    for (const name of m.directionalIcons) directional.add(name)
  })
  return loading
}

/** True once the catalogue is there (custom icons are always there) */
export const iconsLoaded = (): boolean => catalogue !== undefined

/**
 * Register an extra icon: `path` is the `d` of a Material Symbols SVG (960 grid, viewBox
 * "0 -960 960 960"). Trusted, developer-provided data only. Available immediately, no loading.
 */
export function registerIcon(name: string, path: string, options: { directional?: boolean } = {}): void {
  custom.set(name, path)
  if (options.directional) directional.add(name)
}

const resolve = (name: string): string => catalogue?.aliases[name] ?? name

/** The path of an icon, or undefined when it is unknown or the catalogue has not arrived yet */
export function iconPath(name: string): string | undefined {
  return custom.get(name) ?? catalogue?.icons[resolve(name)]
}

export const isDirectional = (name: string): boolean => directional.has(name) || directional.has(resolve(name))

export function iconNames(): string[] {
  return [...Object.keys(catalogue?.icons ?? {}), ...custom.keys()]
}

/** Decorative inline icon by name (empty when the name is not shipped) */
export function renderIcon(name: string): TemplateResult {
  return svgIcon(iconPath(name) ?? '', isDirectional(name))
}

---
title: "SUB guide: tokens, themes, density, the audit and the utilities"
linkTitle: "Guide"
heading: "The guide"
eyebrow: "How SUB works"
description: "How SUB is built and how to make it yours: design tokens in three tiers, themes from one colour, dark mode, compact density, motion, the accessibility audit, focus utilities, icons and frameworks."
---

## Principles

- **Native first.** `button`, `a`, `input`, `fieldset` and `legend`, `dialog`, `nav`, real headings. ARIA only fills the gaps.
- **Raw by default, compliant if you change nothing.** The defaults meet WCAG 2.2 AA, plus AAA target size and a 3:1 focus indicator.
- **Measured, not claimed.** `audit()` reads computed styles, real sizes and a real focus ring.
- **Tokens, not overrides.** Every visual property of every component is a CSS custom property.
- **Keyboard 100%.** Each component documents its keys, and Playwright tests press them.

Components ship **raw**: square, high contrast, big targets, a double-ring focus indicator. Nothing is decorative by default and everything is configurable.

## Tokens: three tiers

```text {file="@sub/tokens"}
palette.css      raw colours (never used by components)
primitives.css   scales: type, space, radius, border, icon, easing
semantic.css     decisions: focus, target size, shared control/surface shape, form rhythm, motion
themes/*.css     semantic colours for light and dark (same names)
components/*.css one file per component: --sub-<component>-<property>, pointing at the tiers above
```

Change a shared token and every component follows; change a component token and only that one does:

```css {file="your.css"}
:root {
  --sub-control-radius: 0.5rem;    /* all controls rounded */
  --sub-tabs-indicator-width: 3px; /* a bolder selected-tab underline */
  --sub-focus-width: 4px;
}
```

`pnpm check` verifies the WCAG contrast of every token pair in both themes, and that every `var(--sub-*)` a component uses is defined.

{{< note heading="A custom property resolves where it is declared" >}}
Component tokens such as `--sub-button-radius` point at `--sub-control-radius`, so a theme scoped to a subtree must declare the dependent ones again. `applyTheme()` does it for you (`deriveTokens()`); do the same if you override shared tokens on an element.
{{< /note >}}

## Corners

Every corner comes from one master radius, `--sub-control-radius` (0 in the raw style). The rest follows the usual rules of corner design.

**A scale by size.** The bigger the element, the rounder. Every tier is capped, so "fully rounded" never turns a badge, a menu or a dialog into a circle.

| Tier | Token | From the master radius R | For | R = 8px | R = pill |
| --- | --- | --- | --- | --- | --- |
| small | `--sub-small-radius` | R × 0.5, at most 12px | badges, code, tooltips, progress, skeletons | 4px | 12px |
| control | `--sub-control-radius` | R | buttons, fields, chips, tabs, segmented | 8px | pill |
| surface | `--sub-surface-radius` | R × 1.5, at most 16px | cards, menus, popovers, alerts, toasts, tables | 12px | 16px |
| sheet | `--sub-sheet-radius` | R × 2, at most 24px | dialogs, drawers, bottom sheets | 16px | 24px |
| item | `--sub-item-radius` | R, at most 8px | nav items and other items that stand on their own | 8px | 8px |

**Nested corners are concentric.** Inner = outer − border − padding, never below `--sub-nested-radius-min` (0 when square, 2–4px once rounded) and never rounder than a control. This covers menu items, options, calendar days, toast actions, sortable-list handles and the close buttons of dialogs, alerts and tours.

**Full-bleed media is clipped** to the inner radius. A card's `cover` slot clips to card radius − border, and a `<sub-image>` inside it drops its own corner.

**Separate radii where an edge belongs to something else.** Bottom sheets round only the top edge. Attached controls (input-number, the date picker's button) round only their outer corners. Tabs round only the top. A chat bubble tightens the corner under the sender's name.

**Siblings match; hierarchy by shape is opt-in.** `--sub-button-primary-radius`, `--sub-button-secondary-radius` and `--sub-button-tertiary-radius` are unset by default.

```css {file="theme.css"}
:root {
  --sub-control-radius: 0.5rem;                    /* the whole library: 4 / 8 / 12 / 16px */
  --sub-button-primary-radius: var(--sub-radius-full); /* optional: the main action is the only pill */
  --sub-corner-shape: squircle;                    /* optional: continuous curvature where supported */
}
```

**Squircles are one token.** `--sub-corner-shape: squircle` gives continuous curvature wherever the browser supports `corner-shape`, and stays round elsewhere. True circles (switch thumbs, spinners) stay circles. In the Theme SDK use `shape.cornerShape` or `generateTheme({ corners: 'squircle' })`; in the Studio, use *Squircle corners*.

The primitive scale is `--sub-radius-none`, `-xs` (2px), `-sm` (4px), `-md` (8px), `-lg` (12px), `-xl` (16px), `-2xl` (24px) and `-full`.

## State without stripes

State is shown by a shape and a weight, never by colour alone and never by a thick coloured stripe:

- **Alerts** have a tinted background, a quiet tinted edge, a different icon per severity and the words.
- **Navigation** marks the current page as a filled row (vertical) or a 2px underline (horizontal), always heavier. The groups of a horizontal menu open as dropdowns that close with Esc, when focus leaves them, or on a press elsewhere. `data-icon` gives a link an icon.
- **Tabs** are underline tabs with no fill. The tree's selection is a filled row. "On this page" lights up its own segment of a hairline rail.
- **Forced colours**: each indicator turns into a border or an underline, so it never disappears.

## Themes

The **Theme SDK** makes a complete theme from one colour, checked against WCAG in light and dark:

```ts {file="theme.ts"}
import { applyTheme, exportTheme, fixThemeContrast, generateTheme, importTheme, themeToCss } from '@sub/core/theme'

const theme = generateTheme({ name: 'Ocean', primary: '#0e7490', radius: 0.5 }) // WCAG-safe by construction
applyTheme(theme)                // inline custom properties on :root (or any element) + data-sub-theme
const json = exportTheme(theme)  // "sub-theme/1" JSON: the file you commit
applyTheme(importTheme(json))    // validates, and throws readable errors
```

Without code, add one of these and `import '@sub/core/auto'`; the theme is found and applied by itself:

- `<link rel="sub-theme" href="/sub-theme.json">`
- an inline `<script type="application/sub-theme+json">`
- `window.SUB_THEME`
- `<meta name="sub-theme" content="Ocean">` for a preset

`data-sub-mode="light|dark|auto"` on `<html>` picks the mode, and `<sub-app theme-src="/sub-theme.json">` does the same for a subtree. At build time, the CLI:

```sh {file="terminal"}
npx sub-theme init --primary #0e7490 --radius 0.5 > sub-theme.json
npx sub-theme check sub-theme.json   # WCAG report, exit 1 on failures
npx sub-theme fix sub-theme.json     # nudges failing colours
npx sub-theme build sub-theme.json --out sub-theme.css
```

The **Studio**, the first page of the playground, is a complete app made only of SUB components: pick a preset or a primary colour and the whole app re-themes live, the editor reports WCAG contrast and fixes failing colours, and you export the result.

## Style packs

A style pack is a whole look made only of token values, scoped to an attribute. SUB ships **Minimal**: the neutral, softly rounded, lightly elevated look of kits such as shadcn/ui (zinc palette, an 8px master radius on the size scale, 1px borders, soft shadows, 14px controls), kept WCAG 2.2 AA:

```ts {file="main.ts"}
import '@sub/tokens/theme.css'
import '@sub/tokens/styles/minimal.css'
```

```html {file="index.html"}
<html data-sub-style="minimal">            <!-- the whole page -->
<section data-sub-style="minimal"> ... </section>   <!-- or only a part of it -->
```

No component changes: buttons, fields, cards, menus, dialogs and the rest read the same tokens, plus a few optional hooks that the raw style leaves empty, so a style can lift and soften them: `--sub-shadow-control`, `--sub-shadow-surface`, `--sub-shadow-popup`, `--sub-shadow-overlay`, `--sub-popup-border-color`, `--sub-field-border-color`, `--sub-button-secondary-border-color`, `--sub-button-tertiary-color`, `--sub-press-offset` and `--sub-press-scale`. Light and dark work with the theme set on the same element, an ancestor or a descendant, and compact density still wins over the style's sizes. Its colours pass the same contrast checks as the themes (`pnpm check`).

Write your own in `packages/tokens/scripts/styles.mjs` and run `pnpm --filter @sub/core theme-defaults`: the generator re-declares every component token that derives from what your style changes. The playground's **Minimal style** switch shows every component and every example with it.

## Light and dark

The dark theme is its own set of tokens, not an inversion: elevation is lighter, and there is no pure white. Set `data-sub-theme="dark"` on any ancestor; `applyTheme(theme, element, 'auto')` follows the system and keeps following it.

## Density

Every component follows one switch. **Comfortable** (the default) keeps 44px targets; **compact** uses 32px targets, still above WCAG 2.5.8's 24px, with tighter padding and gaps. Text does not shrink.

```html {file="index.html"}
<html data-sub-density="compact">            <!-- the whole page -->
<section density="compact"> ... </section>   <!-- any element: only what is inside -->
<sub-app density="compact"> ... </sub-app>
```

Or `configure({ density: 'compact' })`, or `density: 'compact'` in `generateTheme()`.

## Motion

Popups, dialogs, drawers, sheets, sub-rows and chevrons animate with `--sub-duration-*` and `--sub-motion-distance`. They are 0 for people who ask their system for reduced motion, and whenever you switch them off: `<html data-sub-motion="off">`, `<sub-app motion="off">`, `configure({ motion: 'off' })` or `"motion": "off"` in a theme.

## The accessibility audit

```ts {file="audit.ts"}
import { audit, auditAll } from '@sub/core/a11y'

const report = audit(document.querySelector('sub-tabs')!)
report.score     // 0-100, weighted share of passing automated checks
report.compliant // no failing WCAG A or AA check
report.strict    // no failing check at all (AAA and best practice too)
report.checks    // [{ id, title, ref, level, status: 'pass' | 'fail' | 'manual', detail, nodes }]
```

It measures target size (with WCAG 2.5.8's spacing exception), text and control-boundary contrast, a real `:focus-visible` indicator and whether a focused control ends up hidden under a sticky bar, accessible names and whether they contain the visible label (2.5.3), ARIA validity, id references and spacing, text that gets cut off when line, letter, word and paragraph spacing grow (1.4.12), plus each component's own structure (the roles of tabs, the name of a dialog…). Meaning, such as whether a label is clear or an order logical, is listed as `manual`. Every check carries `url`, the W3C page that explains its criterion or pattern.

The reasons behind each component are data too: `referencesOf('sub-tabs')` from `@sub/core/references` returns its APG pattern, its WCAG criteria and its decisions, each with a link. The playground shows them under "Why it is like this" and the [catalogue](../components/) next to each component.

In the playground the score moves live as you change tokens: set `--sub-button-min-size` to `1rem` and watch the target size check fail. The demo at the top of the home page runs the same `audit()` in your browser.

## Utilities

Each one has its own entry and sees through open shadow roots.

```ts {file="utilities.ts"}
import { announce } from '@sub/core/announce'
import { afterNavigation, focusFirstInvalid, rememberFocus, trapFocus, lockScroll } from '@sub/core/focus'
import { Typeahead, matchesShortcut } from '@sub/core/keys'
import { getPreferences, applyPreferences } from '@sub/core/prefs'
import { accessibleName, checkContrast, targetSize, tabOrder, lintA11y } from '@sub/core/a11y-tools'

announce('Settings saved')                               // polite live region (assertive for errors)
afterNavigation({ title: 'Pricing', focus: 'heading' })  // SPA route change: title + focus + announcement
const restore = rememberFocus() /* ...overlay... */; restore()
const release = trapFocus(panel) /* ... */; release()    // Tab stays inside; focus returns on release
const unlock = lockScroll()                              // no page scroll behind an overlay
focusFirstInvalid(form)

matchesShortcut(event, 'Mod+K')   // Ctrl on Windows and Linux, Cmd on Apple
getPreferences()                  // { reducedMotion, contrast, colorScheme, forcedColors, pointer, canHover… }
accessibleName(button)            // "Save draft": what a screen reader will say
checkContrast('#767676', '#fff')  // { ratio: 4.54, required: 4.5, passes: true, level: 'AA' }
tabOrder(form)                    // every Tab stop in order, with role, name and problems
lintA11y(document)                // img without alt, control without name, duplicate ids, heading jumps…
```

The playground page "Developer tools" runs each of them live.

## Icons

Material Symbols as inline SVG, decorative by default; a `label` turns one into an image with a name.

```html {file="index.html"}
<sub-icon name="search"></sub-icon>
<sub-icon name="warning" filled label="Warning"></sub-icon>
<sub-icon-button label="Close" icon="close"></sub-icon-button>
```

Only the icons in `packages/core/icons.config.json` ship, and each is its own export, so an app carries only the icons of the components it uses. Add a name there, run `pnpm --filter @sub/core icons` and commit `src/shared/material-icons.ts`. Names listed as `directional` are mirrored right-to-left.

## Strings and configuration

Every user-facing string lives in one place, so translating SUB is one call. This site does it for Spanish.

```ts {file="main.ts"}
import { configure, setMessages } from '@sub/core'

configure({ requiredIndicator: 'optional' }) // or 'required' | 'both': pick one per product
setMessages({ close: 'Cerrar', copy: 'Copiar' })
```

## Frameworks

The Web Components are the only implementation. Their contract (properties, attributes, typed events, methods) is `packages/core/custom-elements.json`, produced on every build; a plugin fails the build if a component fires an event its documentation does not declare. `scripts/gen-frameworks.mjs` turns that contract into one package per framework:

| Package | You write |
| --- | --- |
| `@sub/react` | `<SubSelect label="Plan" onSubSelect={(e) => e.detail.value} />` (React 18 and 19), `useSubNavigate(navigate)` |
| `@sub/vue` | `<SubSelect v-model="plan" label="Plan" />`, `app.use(subRouter(router))` |
| `@sub/angular` | `imports: [SUB]`, then `<sub-select [(ngModel)]="plan">` (or `formControl`) |
| `@sub/preact`, `@sub/solid`, `@sub/svelte` | `<sub-select>` itself, fully typed, and `registerAll()` |

`examples/<framework>` renders every component through its package, plus two-way binding, a form and a router, and one conformance suite runs against the six.

## Phones and small containers

Every component reflows to 320px without page-level horizontal scrolling, and on a 375px touch phone every overlay stays inside the screen. Below 40rem of screen:

| Component | On a phone |
| --- | --- |
| `<sub-dialog>`, `<sub-modal>`, `<sub-drawer>` | cover the screen (`mobile="sheet"` for a bottom sheet); full-width buttons above the home indicator |
| `<sub-select>`, `<sub-tree-select>`, `<sub-cascader>` | a full-screen sheet with the field's name and Done |
| `<sub-date-picker>` | the calendar is a bottom sheet; digits alone (`20261126`) are a date |
| `<sub-menu>`, `<sub-dropdown>` | an action sheet docked to the bottom edge |
| `<sub-tour>`, `<sub-toaster>`, `<sub-float-button>` | docked to the bottom edge, clear of the notch and the home indicator |

Components that are containers answer to their **own** width (container queries), so they adapt in a sidebar too: the layout folds its navigation behind a Menu button, the carousel shows "2 / 5" in one row, the splitter and the transfer stack their parts.

## Popups that stay attached

Everything that hangs from a component (menus, the calendar, popovers, the option panels, tooltips, the tour's step) follows every scroll in the same frame, a resize, the phone keyboard and pinch zoom. It moves above its anchor when there is no room below and keeps its side while it still fits, and when its anchor leaves the screen, it leaves with it.

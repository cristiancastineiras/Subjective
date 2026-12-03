# SUB

Sub is a framework-neutral library of Web Components built for accessibility, simplicity and reusability.
Components ship **raw**: square, high contrast, big targets, a double-ring focus indicator, native elements
first. Nothing is decorative by default, everything is configurable, and the library can measure how
accessible each component is **as you configure it**.

## Packages

| Package | What |
|---|---|
| [`@sub/tokens`](packages/tokens) | Design tokens in three tiers (palette -> semantic -> component), light/dark themes, Atkinson Hyperlegible fonts |
| [`@sub/core`](packages/core) | The components (Lit), shared building blocks, `audit()`, focus/announce utilities, Material Symbols icons |
| [`playground`](playground) | **Studio** (a complete app + theme editor), **Examples** (whole screens: navbar, SaaS sign-in, checkout, pricing, sales dashboard), then one page per component: live example, **Why it is like this**, **Configure** and **Accessibility** |
| `@sub/react` `@sub/vue` `@sub/angular` `@sub/preact` `@sub/solid` `@sub/svelte` | The same components for each framework, **generated** from the components' contract (see [Frameworks](#frameworks)) |
| [`examples`](examples) | Every component rendered by each of the six frameworks (a grid to look at and to test) |
| [`web`](web) | The website (Hugo, English and Spanish), built with SUB's own components and published with the playground on GitHub Pages |

## Quick start

```ts
import '@sub/tokens/fonts.css'   // optional, self-hosted Atkinson Hyperlegible
import '@sub/tokens/theme.css'   // palette + scales + light/dark + component tokens
import { defineButton } from '@sub/core/button'

defineButton()
```

```html
<sub-button>Save changes</sub-button>
```

Every component has its own entry (`@sub/core/<name>`), so you only ship what you use. `@sub/core` also
exports everything and `defineAll()`. Set `data-sub-theme="dark"` on any ancestor for the dark theme.

## Frameworks

The Web Components are the only implementation. Their contract (properties, attributes, typed events, methods)
is `packages/core/custom-elements.json`, produced on every build by the Custom Elements Manifest analyzer; a
plugin there fails the build if a component fires an event its JSDoc does not declare (`@fires {Type} name`).
`scripts/gen-frameworks.mjs` turns that contract into one package per framework: **never edit `generated/`**,
change the component or the generator (`pnpm generate`). Why this approach: [docs/integracion-frameworks.md](docs/integracion-frameworks.md).

| Package | You write |
|---|---|
| `@sub/react` | `<SubSelect label="Plan" options={opts} onSubSelect={(e) => e.detail.value} ref={el} />` (React 18 and 19), `useSubNavigate(navigate)` |
| `@sub/vue` | `<SubSelect v-model="plan" label="Plan" @sub-select="..." />`, `app.use(subRouter(router))` |
| `@sub/angular` | `imports: [SUB]`, then `<sub-select [options]="opts" (sub-select)="..." [(ngModel)]="plan">` (or `formControl`) |
| `@sub/preact`, `@sub/solid`, `@sub/svelte` | `<sub-select>` itself, fully typed (`onsub-select`, `on:sub-select`), and `registerAll()` |

Every control is form-associated, so a native `<form>` submits it in any framework. Links that components draw
inside their shadow root (button `href`, link, pagination, menu, breadcrumbs, nav menu) go through your router:
`configure({ navigate: (href) => router.push(href) })`, or cancel the `sub-navigate` event; a framework link
component you put inside breadcrumbs or a nav menu keeps its own click handler.

`examples/<framework>` renders every component through its package, plus two-way binding, a form and a router
(`pnpm build`, then `pnpm --filter @sub/example-vue dev`: React 4301, Preact 4302, Solid 4303, Vue 4304, Svelte 4305,
Angular 4306). `pnpm test:frameworks` runs one conformance suite against the six. `@sub/angular` ships TypeScript
sources compiled by the app's Angular compiler; publishing it needs ng-packagr (partial compilation).

## Principles

- **Native first.** `button`, `a`, `input`, `fieldset/legend`, `dialog`, `nav`, headings. ARIA only to fill gaps.
- **Raw by default, W3C-compliant if you change nothing.** Defaults meet WCAG 2.2 AA (and AAA target size, 3:1 focus).
- **Measured, not claimed.** `audit()` reads computed styles, real sizes and a real focus ring.
- **Tokens, not overrides.** Every visual property of every component is a CSS custom property.
- **Keyboard 100%.** Each component documents its keys; Playwright tests press them.

## Components (80+)

| Group | Components |
|---|---|
| Actions | `sub-button`, `sub-button-group`, `sub-icon-button`, `sub-float-button`, `sub-link`, `sub-menu`, `sub-dropdown` |
| Forms | `sub-input`, `sub-input-number`, `sub-textarea`, `sub-select` (single, multiple, searchable, grouped; our own panel), `sub-tree-select`, `sub-mentions`, `sub-checkbox` (+group), `sub-radio-group`, `sub-segmented`, `sub-switch`, `sub-slider`, `sub-rate`, `sub-color-picker`, `sub-date-picker` (date or range), `sub-time-picker`, `sub-upload`, `sub-autocomplete`, `sub-cascader`, `sub-transfer`, `sub-form`, `sub-error-summary`, `sub-stepper`, `sub-option` |
| Navigation | `sub-nav-menu`, `sub-command` (command palette, Ctrl+K / ⌘K), `sub-anchor`, `sub-breadcrumbs`, `sub-pagination`, `sub-load-more`, `sub-tabs`, `sub-skip-link` |
| Disclosure and overlays | `sub-accordion`, `sub-dialog`, `sub-modal` (dialog + its own button), `sub-drawer`, `sub-confirm-dialog`, `sub-popconfirm`, `sub-popover`, `sub-tooltip`, `sub-tour` |
| Feedback | `sub-alert`, `sub-toaster`, `sub-result`, `sub-empty-state`, `sub-skeleton`, `sub-spinner`, `sub-progress`, `sub-badge`, `sub-chip` |
| Data display | `sub-table` (sort, select, sub-rows), `sub-list`, `sub-tree`, `sub-descriptions`, `sub-statistic`, `sub-sparkline`, `sub-timeline`, `sub-calendar` (single, multiple, range; several months), `sub-carousel`, `sub-card`, `sub-avatar`, `sub-qrcode`, `sub-watermark` |
| Content | `sub-text`, `sub-heading`, `sub-icon`, `sub-image`, `sub-video` (player: captions, transcript, speed, PiP, full screen), `sub-truncate`, `sub-divider`, `sub-border-beam` (decorative) |
| Layout | `sub-container`, `sub-stack`, `sub-prose`, `sub-flex`, `sub-space`, `sub-grid`, `sub-masonry`, `sub-shell` (layout + sider), `sub-splitter`, `sub-affix` |
| Patterns and app | `sub-sortable-list`, `sub-chat` (+message), `sub-app` (theme and locale provider) |

Every component of the Ant Design list now exists (the library is not a port: each one follows the ARIA pattern and the SubUX guides).

A few details that make product screens quick to build:

- **Icons in buttons**: `<sub-button icon="download">Export</sub-button>`, or `icon-end`, or your own `<svg slot="icon-start">`.
  A plain button never downloads the icon set: it loads only when a named icon is used.
- **Badges on icon buttons**: `<sub-icon-button icon="notifications" label="Notifications" badge="3" badge-label="3 unread">`
  draws the count (`badge=""` draws a dot), and the name everyone hears is "Notifications, 3 unread".
- **Quiet menu triggers**: `<sub-dropdown variant="tertiary" label="Ada Lovelace">` has no border, and an avatar
  goes in `slot="start"`.
- **Command palette**: `<sub-command shortcut="mod+k" label="Search Acme">` with `<sub-option>` items (`value` fires
  `sub-select`, `href` goes through your router, `group` and `description` organise them). It is a modal dialog
  holding a combobox over a grouped listbox: the caret stays in the field, Up/Down move, Enter runs, Esc closes and
  focus returns. `shortcutLabel('mod+k')` from `@sub/core/keys` prints "Ctrl+K" or "⌘K" for your opener.
- **Sparklines**: `<sub-sparkline label="Gross volume" values="12 15 14 18 21" area>` is an image named with the trend
  in words ("from 12 to 21, lowest 12, highest 21"). Use `min`/`max` to fix the scale so a small wobble does not
  look like a cliff.
- **Video**: `<sub-video label="Product tour" src="tour.mp4" poster="tour.jpg">` with `<track kind="captions">` and a
  `slot="transcript"`. Every control is a named button or slider (the seek slider is read as "1 minute 23 seconds of 4
  minutes 56 seconds"). Captions are drawn above the controls. K/J/L/M/C/F work only while focus is in the player.
  `autoplay` is always muted and never starts under reduced motion.
- **Carousel autoplay** follows the APG. Slides move on a track, and the current pip fills up as time passes. A pointer
  over the slides holds the show; keyboard focus or any slide control stops it, and only the rotation control (named
  "Start/Stop automatic slide show") starts it again. With reduced motion it waits for Play.
- **Calendar**: the API of react-day-picker (what shadcn/ui uses) as attributes, with the behaviour of React Aria.
  `mode="single|multiple|range"`, `months="2"`, `caption="dropdown"` (month and year drop-downs for birth dates),
  `week-numbers`, `unavailable="2026-12-24, 2026-12-28/2026-12-31"`, `unavailable-days="0 6"`, `min`/`max`, and two
  properties for anything else: `isDateUnavailable(date)` and `dayInfo(date)` (a short text under the number, such as
  a price, also read with the day's name). Values are ISO: a range is an ISO 8601 interval, `2026-11-03/2026-11-10`.
  The first day of the week and the week numbers come from `locale`. A range is two picks with a preview; it cannot
  cross an unavailable day and Esc drops a half-made one. `sub-month` fires when the visible month changes, so you can
  load that month's availability; the `footer` slot takes presets or a total.
- **Date range picker**: `<sub-date-picker mode="range" label="Stay">` is two typeable fields and a two-month
  calendar, with the same options as the calendar. A typed range that ends before it starts, or crosses a closed day,
  gets a written error.

## Theme SDK and Studio

The **Studio** (first page of the playground) is a complete, working application built only from these
components. Pick a preset or a primary colour on the right and the whole app re-themes live; the editor
reports WCAG contrast and can fix failing colours. Export the result and import it into any project.

```ts
import { generateTheme, applyTheme, exportTheme, importTheme, themeToCss, fixThemeContrast } from '@sub/core/theme'

const theme = generateTheme({ name: 'Ocean', primary: '#0e7490', radius: 0.5 }) // WCAG-safe by construction
applyTheme(theme)                       // inline custom properties on :root (or any element) + data-sub-theme
const json = exportTheme(theme)         // "sub-theme/1" JSON: the file you commit
applyTheme(importTheme(json))           // validates; throws readable errors
```

Zero code: add `<link rel="sub-theme" href="/sub-theme.json">` (or an inline `<script type="application/sub-theme+json">`,
`window.SUB_THEME`, or `<meta name="sub-theme" content="Ocean">` for a preset) and `import '@sub/core/auto'`; the theme is found
and applied automatically (`data-sub-mode="light|dark|auto"` on `<html>` picks the mode). `<sub-app theme-src="/sub-theme.json">`
does the same for a subtree. Build-time alternative:

```
npx sub-theme init --primary #0e7490 --radius 0.5 > sub-theme.json
npx sub-theme check sub-theme.json          # WCAG report, exit 1 on failures
npx sub-theme fix sub-theme.json            # nudges failing colours
npx sub-theme build sub-theme.json --out sub-theme.css
```

Gotcha: a custom property resolves where it is declared. Component tokens such as `--sub-button-radius`
point at `--sub-control-radius`, so a theme scoped to a subtree must re-declare the dependent ones.
`applyTheme` does it for you (`deriveTokens()`); do the same if you override shared tokens in a scope.

## Style packs: another look, only CSS

A style pack is a complete look made only of token values, scoped to `data-sub-style`. **Minimal** gives every component
the neutral, softly rounded, lightly elevated look of kits like shadcn/ui (zinc palette, an 8px master radius on the size
scale, 1px borders, soft shadows, 14px controls, 36px targets), still WCAG 2.2 AA: its colours pass the same contrast
pairs as the themes.

```ts
import '@sub/tokens/theme.css'
import '@sub/tokens/styles/minimal.css'   // then data-sub-style="minimal" on <html> or any element
```

No component code changes. Besides the usual tokens, components read optional **style hooks** the raw style leaves
empty: `--sub-shadow-control | -surface | -popup | -overlay`, `--sub-popup-border-color`, `--sub-field-border-color`,
`--sub-segmented-border-color`, `--sub-button-secondary-border-color`, `--sub-button-tertiary-color` and the press
feedback `--sub-press-offset` / `--sub-press-scale`. Write a style in `packages/tokens/scripts/styles.mjs` and run
`pnpm --filter @sub/core theme-defaults`: `styles/<name>.css` re-declares every component token derived from what the
style changes, re-declares the colour-dependent ones for dark (theme on the same element, an ancestor or a descendant),
and lets compact density win on the same element. The playground's **Minimal style** switch shows every page with it.

## The playground remembers

Dark theme and compact density are saved in the browser (`localStorage`, with a safe fallback when storage is blocked),
survive page changes and reloads, are painted before the first frame (no flash) and follow changes made in another tab.

## Moving around the playground

Pages change in place (`playground/src/router.ts`): no reload, the header and the component list stay put, a short
crossfade (none with reduced motion), Back/Forward restore each page's scroll position, and focus lands on the new
`h1` with an announcement (`afterNavigation()`), as after a real page load. Only the page you open is downloaded:
the navigation reads an index built from the demo files (`virtual:demo-index`), and pointing at a link starts
loading its page. Ctrl/Cmd+K finds a component, every page has its **Code** (with Copy) and Previous / Next links.

## The example in every framework

A page's **Code** block has one tab per framework: HTML, React, Vue, Angular, Svelte, Solid and Preact, each with its
logo (`playground/src/code/`). The demo's markup is the single source: it is parsed once and written by each
framework's rules, with the names of the real packages read from the same contract as the generator
(`scripts/contract.mjs`, served to the page as `virtual:sub-elements`). So React gets `<SubButton>`, `className`,
`style={{ … }}` and camelCase props; Vue gets `<script setup>` and `:max="5"`; Angular a standalone component with the
directives; Svelte, Solid and Preact the elements with `defineButton()`. Attributes become the property each
framework sets (`static` is `inline`) and numbers stay numbers (`max={5}`). The code is coloured like an editor (light
and dark, every colour at least 4.5:1), the tabs follow the WAI-ARIA pattern (arrows, Home/End), Copy copies the
tab you are reading, and the framework you pick is remembered. `pnpm test:snippets` reads every example of every
page and compiles it with each framework's own compiler (tsc, ngc with `strictTemplates`, Svelte, Vue).

## Responsive and mobile

Every component reflows to 320px without page-level horizontal scrolling (a Playwright spec checks all of them),
and on a 375px touch phone every overlay stays inside the screen (another one opens each of them).

Below 40rem of screen (one breakpoint for the whole library, `shared/sheet.ts`):

| Component | On a phone |
|---|---|
| `<sub-dialog>`, `<sub-modal>`, `<sub-drawer>` | cover the screen (`mobile="sheet"` for a bottom sheet, `mobile="dialog"` to keep the box); full-width buttons above the home indicator |
| `<sub-select>`, `<sub-tree-select>`, `<sub-cascader>` | full-screen sheet with the field's name and Done |
| `<sub-date-picker>` | the calendar is a bottom sheet (field name + Done, full-size days); focus returns to the button, so no keyboard pops up; digits alone (`20261126`) are a date, since phone number pads have no "-" |
| `<sub-menu>`, `<sub-dropdown>` | action sheet docked to the bottom edge, full-width items within thumb reach |
| `<sub-tour>`, `<sub-toaster>`, `<sub-float-button>` | docked to the bottom edge, clear of the notch and the home indicator (`env(safe-area-inset-*)`) |

Tapping the dimmed page around a sheet closes it and never activates what is underneath.

Components that are containers answer to their **own** width (container queries), so they adapt in a sidebar too:
`<sub-layout>` folds its navigation behind a **Menu** button below 40rem (Esc or following a link folds it again),
`<sub-carousel>` shows "2 / 5" in one row of controls below 24rem and changes slide with a swipe (the buttons do the
same, WCAG 2.5.1), `<sub-splitter>` stacks its panes below 24rem, `<sub-transfer>` stacks its lists with full-width
buttons whose arrows point up and down, `<sub-descriptions>` stacks label over value. Touch screens are not offered
"drag and drop" (`<sub-upload>`). Wide tables scroll inside their own keyboard-focusable region.

## Popups stay attached

Everything that hangs from a component (menu and dropdown, date picker calendar, popover and popconfirm, the option
panels of select / autocomplete / mentions / tree select / cascader, tooltip, the tour's highlight and step) is
attached to what it came from (`shared/position.ts`): it follows every scroll of the page or of any scroll container
in the same frame (never lagging), a resize, the phone keyboard and pinch zoom; it moves above its anchor when there
is no room below (and keeps its side while it still fits, so it does not jump while you scroll); when it fits on
neither side it keeps to the larger room and scrolls inside; and when its anchor leaves the screen, it leaves with
it instead of sticking to the edge. `data-placement="top|bottom"` on the popup says where it went. The tour's highlight
and step glide only to a NEW step (placed by where the highlight ends, not where its glide is); while you scroll
they stay pinned to the target, animations on or off.

## Corners: one radius, a scale by size

Every corner comes from one master radius, `--sub-control-radius` (0 in the raw style), and follows the usual rules of
corner design:

- **A scale by size.** The bigger the element, the rounder. Every tier is capped, so "fully rounded" never turns a badge,
  a menu or a dialog into a circle.

  ```
  tier     token                  from R           for                                              R=8px  R=pill
  small    --sub-small-radius     R x 0.5, <=12px  badges, code, tooltips, progress, skeletons      4px    12px
  control  --sub-control-radius   R                buttons, fields, chips, tabs, segmented          8px    pill
  surface  --sub-surface-radius   R x 1.5, <=16px  cards, menus, popovers, alerts, toasts, tables   12px   16px
  sheet    --sub-sheet-radius     R x 2, <=24px    dialogs, drawers, bottom sheets                  16px   24px
  item     --sub-item-radius      R, <=8px         nav items and other free-standing items          8px    8px
  ```

- **Nested corners are concentric**: inner = outer - border - padding, never below `--sub-nested-radius-min` (0 when
  square, 2-4px once rounded) and never rounder than a control. That covers menu items, options, calendar days, toast
  actions, sortable-list handles and the close buttons of dialogs, alerts and tours (`nestedRadius()` in
  `shared/styles.ts`).
- **Full-bleed media is clipped** to the inner radius. A card's `cover` slot clips to `card radius - border`, and a
  `<sub-image>` inside it drops its own corner.
- **Separate radii where an edge belongs to something else.** Bottom sheets round only the top edge. Attached controls
  (input-number, the date picker's button) round only their outer corners. Tabs round only the top. A chat bubble tightens
  the corner under the sender's name.
- **Siblings match; hierarchy by shape is opt-in.** `--sub-button-primary-radius`, `--sub-button-secondary-radius` and
  `--sub-button-tertiary-radius` are unset by default. For example, `--sub-button-primary-radius: var(--sub-radius-full)`
  makes the main action the only pill.
- **Squircles are one token.** `--sub-corner-shape: squircle` gives continuous curvature wherever `corner-shape` is
  supported, and stays round elsewhere. True circles stay circles. In the Theme SDK use `shape.cornerShape` or
  `generateTheme({ corners: 'squircle' })`; in the Studio, use *Squircle corners*.

The primitive scale is `--sub-radius-none | xs 2px | sm 4px | md 8px | lg 12px | xl 16px | 2xl 24px | full`.

You can change the master radius on any element. A custom property resolves where it is declared, so the tiers are
re-declared in that scope by `applyTheme()` / `deriveTokens()` and by the style packs.

## State: a shape and a weight, never a stripe

State is shown the way well-made products show it, and never by colour alone (WCAG 1.4.1):

- **Alerts** use a tinted background, a quiet tinted edge, a different icon per severity and the words, with a hidden
  "Error:" prefix when there is no title. There is no coloured side stripe; `--sub-alert-accent-width` keeps one
  available if you want it.
- **Navigation** marks the current page as a filled row (vertical) or a short 2px underline (horizontal), always in a
  heavier weight. The groups of a horizontal `<sub-nav-menu>` open as dropdowns in the top layer, so nothing clips them,
  and they close with Esc (focus goes back to the button), when focus leaves them, or on a press elsewhere. Add
  `data-icon="home"` to a link to give it an icon.
- **Tabs** are underline tabs: the selected one is heavier, with a 2px bar on the list's line, and has no fill.
- **Tree and "On this page"**: the tree's selected item is a filled, heavier row. The page outline sits on a hairline
  rail where the current section lights up its own segment.
- **Forced colours**: every indicator stays visible, as a border or an underline where a fill would disappear.

## Animations

Popups, dialogs, drawers, sheets, sub-rows and chevrons animate with `--sub-duration-*` and `--sub-motion-distance`.
They are 0 for users who ask the OS for reduced motion and whenever you switch them off:
`<html data-sub-motion="off">`, `<sub-app motion="off">`, `configure({ motion: 'off' })`, or `"motion": "off"` in a theme.

## Density: comfortable or compact

Every component follows one switch. Comfortable (default) keeps 44px targets; compact uses 32px targets (still above
WCAG 2.5.8's 24px) with tighter padding and gaps. Text size does not shrink.

```html
<html data-sub-density="compact">             <!-- the whole page -->
<section density="compact"> ... </section>   <!-- any element: only what is inside -->
<sub-app density="compact"> ... </sub-app>
```
```ts
configure({ density: 'compact' })             // same as the attribute on <html>
generateTheme({ primary: '#0e7490', density: 'compact' })   // or "shape": { "density": "compact" } in a theme file
```
`@sub/tokens/density.css` (imported by `theme.css`, generated from the tokens) re-declares the shared tokens and every
component token derived from them, so the switch also works on a subtree.

## Tokens: three tiers

```
palette.css      raw colours (never used by components)
primitives.css   scales: type, space, radius, border, icon, easing
semantic.css     decisions: focus, target size, shared control/surface shape, form rhythm, motion
themes/*.css     semantic colours for light and dark (same names)
components/*.css one file per component: --sub-<component>-<property>, defaults point at the tiers above
```

Change a shared token (`--sub-control-radius`) and every component follows; change a component token
(`--sub-tabs-indicator-width`) and only that one does. `pnpm check` verifies WCAG contrast of every token pair
in both themes and that every `var(--sub-*)` used by a component is defined.

```css
:root {
  --sub-control-radius: 0.5rem;        /* all controls rounded */
  --sub-tabs-indicator-width: 3px;     /* a bolder selected-tab underline */
  --sub-focus-width: 4px;
}
```

## Accessibility audit

```ts
import { audit, auditAll } from '@sub/core/a11y'

const report = audit(document.querySelector('sub-tabs')!)
report.score      // 0-100, weighted share of passing automated checks
report.compliant  // no failing WCAG A/AA check
report.strict     // no failing check at all (AAA and best practice too)
report.checks     // [{ id, title, ref, level, status: 'pass' | 'fail' | 'manual', detail, nodes }]
```

It measures target size (with WCAG 2.5.8's spacing exception), text and control-boundary contrast, a real `:focus-visible`
indicator, focus hidden under sticky content (2.4.11), accessible names and whether they contain the visible label
(2.5.3), ARIA validity, id references, spacing, text cut off under increased text spacing (1.4.12, measured with the
spacing applied for one synchronous frame), plus per-component structure (tabs roles, dialog name...). Meaning (is the
label clear? is the order logical?) is listed as `manual`. Every check has `url`: the W3C page of its criterion or
pattern. Backgrounds are resolved once per audit, so large subtrees stay fast.

Why each component is built so is data too: `referencesOf('sub-tabs')` from `@sub/core/references` returns its APG
pattern, WCAG 2.2 criteria, SubUX guides and decisions, with links (a unit test keeps every element of the contract covered). In the playground the score moves
live as you change tokens: set `--sub-button-min-size` to `1rem` and watch the target-size check fail.

## Utilities

All of them see through open shadow roots. Each has its own entry (`@sub/core/<name>`).

```ts
import { announce } from '@sub/core/announce'
import { afterNavigation, moveFocus, rememberFocus, focusFirstInvalid, RovingFocus, trapFocus, lockScroll, isFocusable } from '@sub/core/focus'
import { Typeahead, matchesShortcut, isActivationKey, isPrintableKey, arrowDirection } from '@sub/core/keys'
import { getPreferences, watchPreferences, applyPreferences } from '@sub/core/prefs'
import { accessibleName, checkContrast, targetSize, tabOrder, lintA11y, srOnly, addAriaId, removeAriaId } from '@sub/core/a11y-tools'

announce('Settings saved')                              // polite live region (assertive for errors)
afterNavigation({ title: 'Pricing', focus: 'heading' }) // SPA route change: title + focus + announcement
const restore = rememberFocus(); /* ...overlay... */ restore()
const release = trapFocus(panel); /* ... */ release()   // Tab stays inside, focus returns on release
const unlock = lockScroll()                             // no page scroll behind an overlay (counted, no layout jump)
focusFirstInvalid(form)

new Typeahead<Item>((i) => i.label).match(items, event.key, currentIndex)   // type "mad": jumps to Madrid
matchesShortcut(event, 'Mod+K')                         // Ctrl on Windows/Linux, Cmd on Apple
getPreferences()      // { reducedMotion, contrast, colorScheme, forcedColors, pointer: 'coarse', canHover, ... }
applyPreferences()    // mirrors them as data-sub-pointer, data-sub-contrast... so your CSS can react

accessibleName(button)                                  // "Save draft": what a screen reader will say
checkContrast('#767676', '#fff')                        // { ratio: 4.54, required: 4.5, passes: true, level: 'AA' }
targetSize(button)                                      // { width, height, aa: >=24px, aaa: >=44px }
tabOrder(form)        // every Tab stop in order, with role, name and problems (positive tabindex, no name...)
lintA11y(document)    // img without alt, control without name, duplicate ids, heading jumps, dead aria-* ids...
```

The playground page "Developer tools" runs each of them live.

## Icons

Material Symbols (<https://fonts.google.com/icons>) as inline SVG, decorative by default. Only the icons in
[`packages/core/icons.config.json`](packages/core/icons.config.json) ship. Add a name, run
`pnpm --filter @sub/core icons`, commit `src/shared/material-icons.ts`. Names in `directional` are mirrored right-to-left.

Each icon is its own export, so an app ships only the icons of the components it uses (an app with
`<sub-breadcrumbs>` and `<sub-input>` went from 25.2 to 13.6 kB gzip). `<sub-icon>` and `<sub-icon-button>`, which
take a name at runtime, load the catalogue on demand (`import()`: a separate 12 kB gzip chunk, `loadIcons()` starts it
early), so they cost 7.6 and 10 kB gzip at first load instead of 20 and 23. Unit tests keep it that way.

```html
<sub-icon name="search"></sub-icon>
<sub-icon name="warning" filled label="Warning"></sub-icon>
<sub-icon-button label="Close" icon="close"></sub-icon-button>
```

## Configuration

```ts
import { configure, setMessages } from '@sub/core'
configure({ requiredIndicator: 'optional' }) // or 'required' | 'both' (pick one per product)
setMessages({ close: 'Cerrar' })             // every user-facing string lives in shared/messages.ts
```

## Scripts

```
pnpm dev        playground with live reload (components from source)
pnpm build      tokens, core (one file per component + .d.ts), playground
pnpm check      build + type-check + token contrast + token usage + unit tests + bundle budgets
pnpm size       what each component and typical screens cost an app (Lit included, gzip, first load vs on demand)
pnpm test       build + Playwright: axe on every demo and the Studio in both themes, audit per component, keyboard specs
pnpm test:frameworks   build + the same conformance suite against the six framework example apps
pnpm test:snippets     build + every Code example of every page, compiled by its framework's own compiler
pnpm web        the website with live reload (needs Hugo extended; see web/README.md)
pnpm web:build  the website in web/public/
pnpm test:web   build + the website's tests: axe on every page in both themes, reflow, links, behaviour
```

Playwright needs a browser: `SUB_BROWSER_CHANNEL=chrome pnpm test` uses the installed Chrome. `SUB_FIREFOX=1` adds the
cross-browser specs (what you see follows the state) in the installed Firefox; `SUB_FIREFOX=all` runs every spec there.

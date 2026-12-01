---
title: "Get started with SUB: install it and write your first component"
linkTitle: "Get started"
heading: "Get started"
eyebrow: "Install · Theme · Write the tag"
description: "Install SUB, import the tokens and the components you use, and write the tag in plain HTML, React, Vue, Angular, Svelte, Solid or Preact."
---

## What you need

- **Node.js 22.12 or later and pnpm**, to build SUB from its repository.
- **An app with a bundler** that understands ES modules and CSS imports: Vite, webpack, Rollup, the Angular CLI…
- **A current browser** with custom elements and shadow DOM. The components need JavaScript; the content you put inside them stays in your HTML.

## 1. Get SUB

{{< install >}}

## 2. Import the theme and register what you use

```ts {file="main.ts"}
import '@sub/tokens/fonts.css' // optional: Atkinson Hyperlegible, self-hosted
import '@sub/tokens/theme.css' // palette, scales, light and dark, component tokens
import { defineButton } from '@sub/core/button'

defineButton()
```

Every component has its own entry, `@sub/core/<name>`, so your app ships only what it uses. `@sub/core` also exports everything and `defineAll()` when you want them all at once.

## 3. Write the tag

```html {file="index.html"}
<sub-button>Save changes</sub-button>
```

That is a native `<button>` with a 44px target, a visible double focus ring and the theme's colours. Set `data-sub-theme="dark"` on any ancestor for the dark theme, and `density="compact"` on any element for compact controls.

## In your framework

The same example, a plan picker and a button, in each way of writing SUB:

{{< frameworks >}}

Every control is form-associated, so a native `<form>` submits it in any framework. Links that components draw inside themselves (a button with `href`, a link, pagination, menus, breadcrumbs, the nav menu) go through your router: `configure({ navigate: (href) => router.push(href) })`, or cancel the `sub-navigate` event. Vue has `app.use(subRouter(router))` and React has `useSubNavigate(navigate)`.

## Check it

`audit()` measures any rendered component (or a whole subtree) the way the playground does:

```ts {file="audit.ts"}
import { audit, auditAll, summarize } from '@sub/core/a11y'

const report = audit(document.querySelector('sub-button')!)
report.score     // 0-100, weighted share of passing automated checks
report.compliant // no failing WCAG A or AA check
report.checks    // [{ id, title, ref, level, status: 'pass' | 'fail' | 'manual', detail }]

summarize(auditAll(document.querySelector('form')!)) // every sub-* element in the form
```

## Give it your brand

Pick a primary colour and a radius and SUB builds a whole theme that passes WCAG, for light and dark:

```ts {file="theme.ts"}
import { applyTheme, exportTheme, generateTheme } from '@sub/core/theme'

const theme = generateTheme({ name: 'Ocean', primary: '#0e7490', radius: 0.5 })
applyTheme(theme)        // on <html>, or pass any element to theme only that part
exportTheme(theme)       // "sub-theme/1" JSON: the file you commit
```

Or without code: `npx sub-theme init --primary #0e7490 --radius 0.5 > sub-theme.json`, then `<link rel="sub-theme" href="/sub-theme.json">` and `import '@sub/core/auto'`. The [guide](../guide/#themes) explains both, and the playground's Studio edits a theme live.

## Next

- The [guide](../guide/) covers tokens, themes, density, motion, the audit, the utilities and the icons.
- The [catalogue](../components/) lists every component with what it does.
- The playground has a page per component: a live example, its tokens to change, its accessibility score and its code in every framework.

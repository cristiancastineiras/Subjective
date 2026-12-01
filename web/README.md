# The SUB website

The public site of SUB, in English and Spanish: <https://cristiancastineiras.github.io/Subjective/> (the playground
lives under `/playground/`). It is a [Hugo](https://gohugo.io/) site with no external theme, and it is built with
SUB itself: the buttons, tabs, accordion, cards, statistics, alerts, the live examples and the hero demo are SUB
components, themed by `@sub/tokens`, and the hero demo runs `audit()` in the visitor's browser.

## Run it

From the root of the repository (Node 22.12+, pnpm, Hugo extended 0.169+):

```sh
pnpm build        # once: tokens, core and the framework packages
pnpm web          # http://localhost:1313/Subjective/ with live reload
pnpm web:build    # the production site in web/public/
pnpm test:web     # build everything, then the site tests (axe on every page in light and dark, reflow, links, behaviour)
```

`pnpm web` rebuilds the SUB bundle when `web/src/`, the core's build or the tokens change, and Hugo reloads the page
when a layout, a page, the CSS or the bundle changes. Rebuild the core (`pnpm build`) to see a change to a component.

## How it fits together

| Where | What |
| --- | --- |
| `src/` | The site's JavaScript: `main.js` registers the components the pages use and translates their strings (`messages-es.js`); `demo.js` (the hero demo) and `showcase.js` ("Try them here") load later. |
| `scripts/build-sub.mjs` | Bundles `src/` with Vite into `assets/sub/` (generated, not committed): `site-<hash>.js`, `chunks/`, `site.css` (all of `@sub/tokens` + Atkinson Hyperlegible), `fonts/` and the published `custom-elements.json`. |
| `layouts/` | Hugo templates. `_partials/` holds the header, footer, hero demo, examples, framework tabs, code blocks, install commands, structured data and the pixel decorations. |
| `assets/css/main.css` | The site's layout, on top of SUB's tokens (`--sub-*`), so the page follows light and dark like the components. |
| `content/` | The pages: home (its sections are in the front matter), Get started, Guide, Components. `*.en.md` and `*.es.md`. |
| `i18n/` | Interface strings in both languages. |
| `data/catalog.json` | The catalogue and the home page figures, **generated** by `scripts/sync-catalog.mjs` from the playground pages and the component contract. Spanish titles and descriptions: `data/catalog_es.yaml`. |
| `data/frameworks.yaml` | The "same example in each framework" code, following `examples/<framework>`. |
| `static/pixel/` | The pixel sprites, **generated** by `scripts/make-pixel-sprites.mjs` (hand-drawn 16×16 grids) and `make-pixel-edge.mjs`. |
| `static/*.png`, `static/img/` | Favicons and the social cards, **generated** by `scripts/make-images.mjs` with a headless Chromium. |
| `tests/` | Playwright specs for the built site (`playwright.config.ts`, served by `scripts/serve.mjs` under `/Subjective/`). |

## Common changes

- **A component was added or renamed in the playground:** `node web/scripts/sync-catalog.mjs` (after `pnpm build`), then add its Spanish text to `data/catalog_es.yaml` (the script lists what is missing).
- **The packages are published on npm:** set `npm = true` in `hugo.toml`. Every install command, step and FAQ answer switches from "build it from the repository" to `npm install`.
- **A sprite or the social cards:** edit the grid in `scripts/make-pixel-sprites.mjs`, then `pnpm --filter @sub/web pixel` and `pnpm --filter @sub/web images`.
- **Analytics:** `goatcounter = "<name>"` in `hugo.toml` adds cookie-free GoatCounter and its note in the footer.

## Deploying

`.github/workflows/pages.yml` builds the core, the site and the playground, runs the site tests and publishes
`web/public/` to GitHub Pages on every push to `main` that touches them. Turn it on once in the repository's
Settings → Pages → Source: **GitHub Actions**. The tests serve the build under the path of `baseURL` in `hugo.toml`;
with a custom domain, change `baseURL` there too.

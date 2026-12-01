---
title: "Empieza con SUB: instálalo y escribe tu primer componente"
linkTitle: "Empezar"
heading: "Empezar"
eyebrow: "Instalar · Tema · Escribir la etiqueta"
description: "Instala SUB, importa los tokens y los componentes que usas, y escribe la etiqueta en HTML, React, Vue, Angular, Svelte, Solid o Preact."
---

## Qué necesitas

- **Node.js 22.12 o posterior y pnpm**, para compilar SUB desde su repositorio.
- **Una app con un empaquetador** que entienda módulos ES e importaciones de CSS: Vite, webpack, Rollup, Angular CLI…
- **Un navegador actual** con custom elements y shadow DOM. Los componentes necesitan JavaScript; el contenido que pones dentro sigue en tu HTML.

## 1. Consigue SUB

{{< install >}}

## 2. Importa el tema y registra lo que usas

```ts {file="main.ts"}
import '@sub/tokens/fonts.css' // opcional: Atkinson Hyperlegible, alojada por ti
import '@sub/tokens/theme.css' // paleta, escalas, claro y oscuro, tokens de componente
import { defineButton } from '@sub/core/button'

defineButton()
```

Cada componente tiene su propia entrada, `@sub/core/<nombre>`, así tu app solo envía lo que usa. `@sub/core` también lo exporta todo, y `defineAll()` registra todos de una vez.

## 3. Escribe la etiqueta

```html {file="index.html"}
<sub-button>Guardar cambios</sub-button>
```

Es un `<button>` nativo con un objetivo de 44 px, un doble anillo de foco visible y los colores del tema. Pon `data-sub-theme="dark"` en cualquier antecesor para el tema oscuro, y `density="compact"` en cualquier elemento para controles compactos.

## En tu framework

El mismo ejemplo, un selector de plan y un botón, en cada forma de escribir SUB:

{{< frameworks >}}

Todos los controles están asociados a formularios, así que un `<form>` nativo los envía en cualquier framework. Los enlaces que los componentes pintan dentro (un botón con `href`, un enlace, la paginación, los menús, las migas de pan, el menú de navegación) pasan por tu router: `configure({ navigate: (href) => router.push(href) })`, o cancela el evento `sub-navigate`. Vue tiene `app.use(subRouter(router))` y React tiene `useSubNavigate(navigate)`.

## Compruébalo

`audit()` mide cualquier componente pintado (o un subárbol entero) igual que el playground:

```ts {file="audit.ts"}
import { audit, auditAll, summarize } from '@sub/core/a11y'

const report = audit(document.querySelector('sub-button')!)
report.score     // 0-100, proporción ponderada de comprobaciones automáticas que pasan
report.compliant // ninguna comprobación WCAG A o AA falla
report.checks    // [{ id, title, ref, level, status: 'pass' | 'fail' | 'manual', detail }]

summarize(auditAll(document.querySelector('form')!)) // cada sub-* del formulario
```

## Ponle tu marca

Elige un color principal y un radio y SUB construye un tema completo que cumple WCAG, en claro y en oscuro:

```ts {file="theme.ts"}
import { applyTheme, exportTheme, generateTheme } from '@sub/core/theme'

const theme = generateTheme({ name: 'Ocean', primary: '#0e7490', radius: 0.5 })
applyTheme(theme)        // en <html>, o pásale cualquier elemento para tematizar solo esa parte
exportTheme(theme)       // JSON "sub-theme/1": el archivo que guardas en el repositorio
```

O sin código: `npx sub-theme init --primary #0e7490 --radius 0.5 > sub-theme.json`, después `<link rel="sub-theme" href="/sub-theme.json">` e `import '@sub/core/auto'`. La [guía](../guide/#temas) explica las dos formas, y el Studio del playground edita un tema en vivo.

## Y después

- La [guía](../guide/) cuenta los tokens, los temas, la densidad, el movimiento, la auditoría, las utilidades y los iconos.
- El [catálogo](../components/) lista cada componente con lo que hace.
- El playground tiene una página por componente: un ejemplo en vivo, sus tokens para cambiarlos, su puntuación de accesibilidad y su código en cada framework.

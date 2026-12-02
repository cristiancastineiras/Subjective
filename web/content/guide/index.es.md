---
title: "Guía de SUB: tokens, temas, densidad, la auditoría y las utilidades"
linkTitle: "Guía"
heading: "La guía"
eyebrow: "Cómo funciona SUB"
description: "Cómo está hecho SUB y cómo hacerlo tuyo: design tokens en tres niveles, temas a partir de un color, modo oscuro, densidad compacta, movimiento, la auditoría de accesibilidad, utilidades de foco, iconos y frameworks."
---

## Principios

- **Lo nativo primero.** `button`, `a`, `input`, `fieldset` y `legend`, `dialog`, `nav`, títulos reales. ARIA solo rellena huecos.
- **En crudo por defecto, y cumple si no cambias nada.** Los valores por defecto cumplen WCAG 2.2 AA, además del tamaño de objetivo AAA y un indicador de foco a 3:1.
- **Medido, no prometido.** `audit()` lee los estilos calculados, los tamaños reales y un anillo de foco real.
- **Tokens, no parches.** Cada propiedad visual de cada componente es una propiedad CSS personalizada.
- **Teclado al 100 %.** Cada componente documenta sus teclas y los tests de Playwright las pulsan.

Los componentes salen **en crudo**: cuadrados, de alto contraste, con objetivos grandes y un indicador de foco de doble anillo. Nada es decorativo por defecto y todo se puede configurar.

## Tokens en tres niveles

```text {file="@sub/tokens"}
palette.css      colores en bruto (los componentes nunca los usan)
primitives.css   escalas: tipografía, espacio, radio, borde, icono, curvas
semantic.css     decisiones: foco, tamaño de objetivo, forma de controles y superficies, ritmo de formularios, movimiento
themes/*.css     colores semánticos para claro y oscuro (mismos nombres)
components/*.css un archivo por componente: --sub-<componente>-<propiedad>, apuntando a los niveles de arriba
```

Cambia un token compartido y todos los componentes lo siguen; cambia uno de componente y solo cambia ese:

```css {file="tu.css"}
:root {
  --sub-control-radius: 0.5rem;    /* todos los controles redondeados */
  --sub-tabs-indicator-width: 3px; /* subrayado de pestaña elegida más marcado */
  --sub-focus-width: 4px;
}
```

`pnpm check` comprueba el contraste WCAG de cada par de tokens en los dos temas, y que cada `var(--sub-*)` que usa un componente está definida.

{{< note heading="Una propiedad personalizada se resuelve donde se declara" >}}
Los tokens de componente como `--sub-button-radius` apuntan a `--sub-control-radius`, así que un tema limitado a un subárbol tiene que volver a declarar los que dependen de él. `applyTheme()` lo hace por ti (`deriveTokens()`); haz lo mismo si sobrescribes tokens compartidos en un elemento.
{{< /note >}}

## Esquinas

Todas las esquinas salen de un único radio maestro, `--sub-control-radius` (0 en el estilo en crudo). El resto sigue las reglas habituales del diseño de esquinas.

**Una escala por tamaño.** Cuanto más grande es el elemento, más redondo. Cada nivel tiene un tope, así que «totalmente redondeado» nunca convierte una insignia, un menú o un diálogo en un círculo.

| Nivel | Token | A partir del radio maestro R | Para | R = 8px | R = píldora |
| --- | --- | --- | --- | --- | --- |
| small | `--sub-small-radius` | R × 0,5, máximo 12px | insignias, código, tooltips, progreso, skeletons | 4px | 12px |
| control | `--sub-control-radius` | R | botones, campos, chips, pestañas, segmentados | 8px | píldora |
| surface | `--sub-surface-radius` | R × 1,5, máximo 16px | tarjetas, menús, popovers, alertas, toasts, tablas | 12px | 16px |
| sheet | `--sub-sheet-radius` | R × 2, máximo 24px | diálogos, paneles laterales, hojas inferiores | 16px | 24px |
| item | `--sub-item-radius` | R, máximo 8px | elementos de navegación y otros elementos sueltos | 8px | 8px |

**Las esquinas anidadas son concéntricas.** Interior = exterior − borde − padding, nunca por debajo de `--sub-nested-radius-min` (0 si es cuadrado, 2–4px en cuanto se redondea) y nunca más redonda que un control. Se aplica a los elementos de menú, las opciones, los días del calendario, las acciones de los toasts, las asas de la lista ordenable y los botones de cerrar de diálogos, alertas y tours.

**Los medios a sangre se recortan** al radio interior. El slot `cover` de una tarjeta recorta a radio de la tarjeta − borde, y un `<sub-image>` dentro quita su propia esquina.

**Radios separados cuando un borde pertenece a otra cosa.** Las hojas inferiores solo redondean el borde superior. Los controles unidos (input-number, el botón del selector de fecha) solo redondean sus esquinas exteriores. Las pestañas solo redondean arriba. Una burbuja de chat estrecha la esquina bajo el nombre de quien habla.

**Los hermanos coinciden; la jerarquía por forma es opcional.** `--sub-button-primary-radius`, `--sub-button-secondary-radius` y `--sub-button-tertiary-radius` no tienen valor por defecto.

```css {file="theme.css"}
:root {
  --sub-control-radius: 0.5rem;                    /* toda la librería: 4 / 8 / 12 / 16px */
  --sub-button-primary-radius: var(--sub-radius-full); /* opcional: la acción principal es la única píldora */
  --sub-corner-shape: squircle;                    /* opcional: curvatura continua donde se admita */
}
```

**Los squircles son un solo token.** `--sub-corner-shape: squircle` da curvatura continua donde el navegador admite `corner-shape`, y se queda redondo en el resto. Los círculos de verdad (el botón del switch, los spinners) siguen siendo círculos. En el Theme SDK usa `shape.cornerShape` o `generateTheme({ corners: 'squircle' })`; en el Studio, usa *Squircle corners*.

La escala primitiva es `--sub-radius-none`, `-xs` (2px), `-sm` (4px), `-md` (8px), `-lg` (12px), `-xl` (16px), `-2xl` (24px) y `-full`.

## Estado sin franjas

El estado se indica con una forma y un peso, nunca solo con color ni con una franja gruesa de color:

- **Las alertas** tienen un fondo teñido, un borde teñido discreto, un icono distinto para cada gravedad y las palabras.
- **La navegación** marca la página actual con una fila rellena (vertical) o un subrayado de 2px (horizontal), siempre con más peso. Los grupos de un menú horizontal se abren como desplegables que se cierran con Esc, cuando el foco sale de ellos o al pulsar fuera. `data-icon` añade un icono a un enlace.
- **Las pestañas** son pestañas subrayadas, sin relleno. La selección del árbol es una fila rellena. «En esta página» ilumina su propio tramo de un raíl fino.
- **Colores forzados**: cada indicador pasa a ser un borde o un subrayado, así que nunca desaparece.

## Temas

El **SDK de temas** crea un tema completo a partir de un color, revisado con WCAG en claro y en oscuro:

```ts {file="theme.ts"}
import { applyTheme, exportTheme, fixThemeContrast, generateTheme, importTheme, themeToCss } from '@sub/core/theme'

const theme = generateTheme({ name: 'Ocean', primary: '#0e7490', radius: 0.5 }) // cumple WCAG por construcción
applyTheme(theme)                // propiedades en línea en :root (o en cualquier elemento) + data-sub-theme
const json = exportTheme(theme)  // JSON "sub-theme/1": el archivo que guardas en el repositorio
applyTheme(importTheme(json))    // lo valida y lanza errores legibles
```

Sin código, añade una de estas opciones e `import '@sub/core/auto'`; el tema se encuentra y se aplica solo:

- `<link rel="sub-theme" href="/sub-theme.json">`
- un `<script type="application/sub-theme+json">` en línea
- `window.SUB_THEME`
- `<meta name="sub-theme" content="Ocean">` para un tema predefinido

`data-sub-mode="light|dark|auto"` en `<html>` elige el modo, y `<sub-app theme-src="/sub-theme.json">` hace lo mismo para un subárbol. En tiempo de compilación, la CLI:

```sh {file="terminal"}
npx sub-theme init --primary #0e7490 --radius 0.5 > sub-theme.json
npx sub-theme check sub-theme.json   # informe WCAG; sale con 1 si algo falla
npx sub-theme fix sub-theme.json     # ajusta los colores que fallan
npx sub-theme build sub-theme.json --out sub-theme.css
```

El **Studio**, la primera página del playground, es una app completa hecha solo con componentes de SUB: elige un tema predefinido o un color principal y toda la app cambia en vivo, el editor informa del contraste WCAG y corrige los colores que fallan, y exportas el resultado.

## Style packs

Un style pack es un aspecto completo hecho solo con valores de tokens y limitado a un atributo. SUB incluye **Minimal**: el aspecto neutro, suavemente redondeado y con algo de elevación de kits como shadcn/ui (paleta zinc, radio maestro de 8px sobre la escala por tamaño, bordes de 1px, sombras suaves, controles de 14px), sin dejar de cumplir WCAG 2.2 AA:

```ts {file="main.ts"}
import '@sub/tokens/theme.css'
import '@sub/tokens/styles/minimal.css'
```

```html {file="index.html"}
<html data-sub-style="minimal">            <!-- toda la página -->
<section data-sub-style="minimal"> ... </section>   <!-- o solo una parte -->
```

No cambia ningún componente: botones, campos, tarjetas, menús, diálogos y el resto leen los mismos tokens, más unos ganchos opcionales que el estilo en crudo deja vacíos para que un estilo pueda elevarlos y suavizarlos: `--sub-shadow-control`, `--sub-shadow-surface`, `--sub-shadow-popup`, `--sub-shadow-overlay`, `--sub-popup-border-color`, `--sub-field-border-color`, `--sub-button-secondary-border-color`, `--sub-button-tertiary-color`, `--sub-press-offset` y `--sub-press-scale`. Claro y oscuro funcionan con el tema en el mismo elemento, en un antecesor o en un descendiente, y la densidad compacta sigue mandando sobre los tamaños del estilo. Sus colores pasan las mismas comprobaciones de contraste que los temas (`pnpm check`).

Escribe el tuyo en `packages/tokens/scripts/styles.mjs` y ejecuta `pnpm --filter @sub/core theme-defaults`: el generador vuelve a declarar cada token de componente que depende de lo que tu estilo cambia. El interruptor **Minimal style** del playground muestra todos los componentes y todos los ejemplos con él.

## Claro y oscuro

El tema oscuro es su propio conjunto de tokens, no una inversión: la elevación es más clara y no hay blanco puro. Pon `data-sub-theme="dark"` en cualquier antecesor; `applyTheme(theme, elemento, 'auto')` sigue al sistema y lo sigue siguiendo.

## Densidad

Todos los componentes siguen un único interruptor. **Cómoda** (la de por defecto) mantiene objetivos de 44 px; **compacta** usa objetivos de 32 px, todavía por encima de los 24 px de WCAG 2.5.8, con márgenes y separaciones más justos. El texto no se reduce.

```html {file="index.html"}
<html data-sub-density="compact">            <!-- toda la página -->
<section density="compact"> ... </section>   <!-- cualquier elemento: solo lo que tiene dentro -->
<sub-app density="compact"> ... </sub-app>
```

O `configure({ density: 'compact' })`, o `density: 'compact'` en `generateTheme()`.

## Movimiento

Capas, diálogos, paneles, hojas, subfilas y flechas se animan con `--sub-duration-*` y `--sub-motion-distance`. Valen 0 para quien pide movimiento reducido a su sistema, y cuando tú los apagas: `<html data-sub-motion="off">`, `<sub-app motion="off">`, `configure({ motion: 'off' })` o `"motion": "off"` en un tema.

## La auditoría de accesibilidad

```ts {file="audit.ts"}
import { audit, auditAll } from '@sub/core/a11y'

const report = audit(document.querySelector('sub-tabs')!)
report.score     // 0-100, proporción ponderada de comprobaciones automáticas que pasan
report.compliant // ninguna comprobación WCAG A o AA falla
report.strict    // ninguna comprobación falla (también AAA y buenas prácticas)
report.checks    // [{ id, title, ref, level, status: 'pass' | 'fail' | 'manual', detail, nodes }]
```

Mide el tamaño de objetivo (con la excepción por espaciado de WCAG 2.5.8), el contraste del texto y del borde de los controles, un indicador `:focus-visible` real y si un control enfocado queda oculto bajo una barra fija, los nombres accesibles y si contienen la etiqueta visible (2.5.3), la validez de ARIA, las referencias por id y el espaciado, el texto que se corta cuando crecen el interlineado y el espaciado entre letras, palabras y párrafos (1.4.12), además de la estructura propia de cada componente (los roles de las pestañas, el nombre de un diálogo…). El significado, como si una etiqueta es clara o un orden lógico, se marca como `manual`. Cada comprobación lleva `url`, la página del W3C que explica su criterio o su patrón.

Las razones de cada componente también son datos: `referencesOf('sub-tabs')` de `@sub/core/references` devuelve su patrón APG, sus criterios WCAG y sus decisiones, cada uno con enlace. El playground las muestra en «Why it is like this» y el [catálogo](../components/) junto a cada componente.

En el playground la puntuación se mueve en vivo mientras cambias tokens: pon `--sub-button-min-size` a `1rem` y verás fallar la comprobación del tamaño de objetivo. La demo de arriba de la portada ejecuta el mismo `audit()` en tu navegador.

## Utilidades

Cada una tiene su propia entrada y ve a través de los shadow roots abiertos.

```ts {file="utilities.ts"}
import { announce } from '@sub/core/announce'
import { afterNavigation, focusFirstInvalid, rememberFocus, trapFocus, lockScroll } from '@sub/core/focus'
import { Typeahead, matchesShortcut } from '@sub/core/keys'
import { getPreferences, applyPreferences } from '@sub/core/prefs'
import { accessibleName, checkContrast, targetSize, tabOrder, lintA11y } from '@sub/core/a11y-tools'

announce('Ajustes guardados')                            // región viva cortés (urgente para errores)
afterNavigation({ title: 'Precios', focus: 'heading' })  // cambio de ruta en una SPA: título + foco + anuncio
const restore = rememberFocus() /* ...capa... */; restore()
const release = trapFocus(panel) /* ... */; release()    // Tab se queda dentro; el foco vuelve al soltar
const unlock = lockScroll()                              // la página no se desplaza detrás de una capa
focusFirstInvalid(form)

matchesShortcut(event, 'Mod+K')   // Ctrl en Windows y Linux, Cmd en Apple
getPreferences()                  // { reducedMotion, contrast, colorScheme, forcedColors, pointer, canHover… }
accessibleName(button)            // "Guardar borrador": lo que dirá un lector de pantalla
checkContrast('#767676', '#fff')  // { ratio: 4.54, required: 4.5, passes: true, level: 'AA' }
tabOrder(form)                    // cada parada de Tab en orden, con rol, nombre y problemas
lintA11y(document)                // img sin alt, controles sin nombre, ids duplicados, saltos de títulos…
```

La página «Developer tools» del playground ejecuta cada una en vivo.

## Iconos

Material Symbols como SVG en línea, decorativos por defecto; un `label` convierte uno en una imagen con nombre.

```html {file="index.html"}
<sub-icon name="search"></sub-icon>
<sub-icon name="warning" filled label="Aviso"></sub-icon>
<sub-icon-button label="Cerrar" icon="close"></sub-icon-button>
```

Solo se incluyen los iconos de `packages/core/icons.config.json`, y cada uno es su propia exportación, así una app solo lleva los iconos de los componentes que usa. Añade un nombre ahí, ejecuta `pnpm --filter @sub/core icons` y guarda `src/shared/material-icons.ts`. Los nombres marcados como `directional` se reflejan en idiomas de derecha a izquierda.

## Textos y configuración

Todos los textos que ve el usuario viven en un solo sitio, así que traducir SUB es una llamada. Esta web lo hace para el español.

```ts {file="main.ts"}
import { configure, setMessages } from '@sub/core'

configure({ requiredIndicator: 'optional' }) // o 'required' | 'both': elige uno por producto
setMessages({ close: 'Cerrar', copy: 'Copiar' })
```

## Frameworks

Los Web Components son la única implementación. Su contrato (propiedades, atributos, eventos tipados, métodos) es `packages/core/custom-elements.json`, que se genera en cada compilación; un plugin hace fallar la compilación si un componente lanza un evento que su documentación no declara. `scripts/gen-frameworks.mjs` convierte ese contrato en un paquete por framework:

| Paquete | Escribes |
| --- | --- |
| `@sub/react` | `<SubSelect label="Plan" onSubSelect={(e) => e.detail.value} />` (React 18 y 19), `useSubNavigate(navigate)` |
| `@sub/vue` | `<SubSelect v-model="plan" label="Plan" />`, `app.use(subRouter(router))` |
| `@sub/angular` | `imports: [SUB]`, y luego `<sub-select [(ngModel)]="plan">` (o `formControl`) |
| `@sub/preact`, `@sub/solid`, `@sub/svelte` | el propio `<sub-select>`, con tipos completos, y `registerAll()` |

`examples/<framework>` pinta cada componente a través de su paquete, además de enlace bidireccional, un formulario y un router, y una misma batería de conformidad se ejecuta contra los seis.

## Móviles y contenedores estrechos

Todos los componentes se adaptan a 320 px sin desplazamiento horizontal de la página, y en un móvil táctil de 375 px cada capa se queda dentro de la pantalla. Por debajo de 40rem de pantalla:

| Componente | En un móvil |
| --- | --- |
| `<sub-dialog>`, `<sub-modal>`, `<sub-drawer>` | cubren la pantalla (`mobile="sheet"` para una hoja inferior); botones a todo el ancho por encima del indicador de inicio |
| `<sub-select>`, `<sub-tree-select>`, `<sub-cascader>` | una hoja a pantalla completa con el nombre del campo y Hecho |
| `<sub-date-picker>` | el calendario es una hoja inferior; solo dígitos (`20261126`) también es una fecha |
| `<sub-menu>`, `<sub-dropdown>` | una hoja de acciones pegada al borde inferior |
| `<sub-tour>`, `<sub-toaster>`, `<sub-float-button>` | pegados al borde inferior, lejos del notch y del indicador de inicio |

Los componentes que son contenedores responden a su **propio** ancho (container queries), así que también se adaptan en una barra lateral: la maquetación pliega su navegación tras un botón Menú, el carrusel muestra «2 / 5» en una fila, y el divisor de paneles y la transferencia apilan sus partes.

## Capas que no se despegan

Todo lo que cuelga de un componente (menús, el calendario, los popovers, los paneles de opciones, los tooltips, el paso del tour) sigue cada desplazamiento en el mismo fotograma, un cambio de tamaño, el teclado del móvil y el zoom con los dedos. Se pone encima de su ancla cuando no hay sitio debajo y mantiene su lado mientras quepa, y cuando su ancla sale de la pantalla, sale con ella.

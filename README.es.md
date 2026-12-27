<div align="center">

<img src="media/ansimax.png" alt="Logo de Ansimax" width="380"/>

### Todo lo que una terminal puede dibujar, escrito desde cero

_Color · gradientes · ASCII art · layout · charts · imágenes · prompts · un TUI reactivo_

[![npm](https://img.shields.io/npm/v/ansimax.svg?style=flat-square&color=cb3837&label=npm)](https://www.npmjs.com/package/ansimax)
[![Downloads](https://img.shields.io/npm/dm/ansimax.svg?style=flat-square&color=cb3837&label=descargas)](https://www.npmjs.com/package/ansimax)
[![CI](https://img.shields.io/github/actions/workflow/status/Brashkie/ansimax/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/Brashkie/ansimax/actions/workflows/ci.yml)
[![Provenance](https://img.shields.io/badge/npm-provenance%20firmada-2ea44f.svg?style=flat-square)](https://docs.npmjs.com/trusted-publishers/)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg?style=flat-square)](LICENSE)

<table align="center">
<tr>
<td align="center"><strong>0</strong><br/><sub>deps en runtime</sub></td>
<td align="center"><strong>432</strong><br/><sub>exports</sub></td>
<td align="center"><strong>4.806</strong><br/><sub>tests</sub></td>
<td align="center"><strong>100%</strong><br/><sub>stmts · fns · lines</sub></td>
<td align="center"><strong>TS</strong><br/><sub>strict, ESM + CJS</sub></td>
<td align="center"><strong>≥18</strong><br/><sub>Node</sub></td>
</tr>
</table>

[English](README.md) · **Español**

</div>

---

<div align="center">

### 🎬 Vista previa

<table>
  <tr>
    <td align="center">
      <strong>Animaciones</strong><br/>
      <img src="media/animations.gif" alt="Demo de animaciones de Ansimax" width="420"/>
    </td>
    <td align="center">
      <strong>Loaders</strong><br/>
      <img src="media/loaders.gif" alt="Demo de loaders de Ansimax" width="420"/>
    </td>
  </tr>
</table>

</div>

---

## 🌟 ¿Qué es Ansimax?

Ansimax es una **librería de renderizado todo-en-uno** para construir interfaces de terminal hermosas en Node.js. Un solo paquete reemplaza un stack de más de 8 dependencias — colores, gradientes, ASCII art, spinners, barras de progreso, tablas, menús, árboles, temas, pixel art — combinadas en una única API coherente de TypeScript con **cero dependencias en runtime**.

```bash
npm install ansimax
```

```js
import { color, gradient, ascii, loader, sleep } from 'ansimax';

console.log(ascii.banner('hola', {
  colorFn: (t) => gradient(t, ['#ff79c6', '#bd93f9', '#8be9fd']),
}));

const stop = loader.spin('Construyendo proyecto', { color: '#bd93f9' });
await sleep(1500);
stop('Build completado', true);
```

---

## 💡 ¿Por qué Ansimax?

| Sin Ansimax | Con Ansimax |
|---|---|
| Instalar 8+ paquetes: `chalk`, `gradient-string`, `figlet`, `ora`, `cli-progress`, `cli-table3`, `boxen`, `inquirer` | Una sola instalación: `ansimax` |
| Mezclar APIs incompatibles, paradigmas diferentes, tipos en conflicto | API funcional consistente, fuente única de verdad |
| Sin sistema de temas coherente entre paquetes | Temas integrados (Dracula, Nord, Matrix, Cyberpunk, +5) |
| Limpieza manual del cursor, sin protección ante crashes | Cursor con conteo de referencias + handlers de crash integrados |
| Sin soporte de `AbortSignal` en la mayoría de libs CLI | Toda animación, loader y prompt es abortable |
| Cada lib trae su propia lógica de fallback en runtime | `NO_COLOR` / `FORCE_COLOR` / detección de TTY unificada |
| Sin límites de memoria en cachés de color | Cachés LRU acotadas en todo el código (sin fugas bajo carga) |

---

## 🆚 Comparación con el ecosistema Node.js

Ansimax reemplaza un stack de librerías populares de Node.js con **un solo paquete coherente, tipado y de cero dependencias**:

| Característica | chalk | gradient-string | ora | cli-progress | figlet | boxen | inquirer | cli-table3 | **Ansimax** |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Colores básicos + 256 | ✅ | — | — | — | — | — | — | — | ✅ |
| Truecolor con fallback adaptativo | ✅ | ✅ | — | — | — | — | — | — | ✅ |
| Gradientes multi-stop | — | ✅ | — | — | — | — | — | — | ✅ |
| **Gradientes animados** | — | — | — | — | — | — | — | — | ✅ |
| **Curvas de easing (5 presets + custom)** | — | — | — | — | — | — | — | — | ✅ |
| **Gradientes cónicos (barrido radial)** | — | — | — | — | — | — | — | — | ✅ |
| Banners ASCII | — | — | — | — | ✅ | — | — | — | ✅ |
| **Conversor Imagen → ASCII** | — | — | — | — | — | — | — | — | ✅ |
| **Parser figlet `.flf`** | — | — | — | — | ✅ (propio) | — | — | — | ✅ (250+ fuentes) |
| Registro de fuentes personalizadas | — | — | — | — | parcial | — | — | — | ✅ |
| Cajas con múltiples estilos | — | — | — | — | — | ✅ | — | — | ✅ (6 estilos) |
| Spinners (varios estilos) | — | — | ✅ | — | — | — | — | — | ✅ (11 estilos) |
| Barras de progreso animadas | — | — | — | ✅ | — | — | — | — | ✅ |
| **Tareas jerárquicas/paralelas** | — | — | — | — | — | — | — | — | ✅ |
| Tablas (multi-línea, conscientes de ANSI) | — | — | — | — | — | — | — | ✅ | ✅ |
| Menús interactivos + multi-select | — | — | — | — | — | — | ✅ | — | ✅ |
| **Árboles con detección de ciclos** | — | — | — | — | — | — | — | — | ✅ |
| **Layouts divididos (vsplit/hsplit)** | — | — | — | — | — | — | — | — | ✅ (v1.3.0) |
| **Pretty-printer JSON coloreado** | — | — | — | — | — | — | — | — | ✅ (v1.3.0) |
| **CSS Grid (colSpan/rowSpan/areas)** | — | — | — | — | — | — | — | — | ✅ (v1.4.1–v1.4.4) |
| **Renderizador Markdown → terminal** | — | — | — | — | — | — | — | — | ✅ (v1.4.0–v1.4.4) |
| **Resaltado de sintaxis (js/ts/json/bash)** | — | — | — | — | — | — | — | — | ✅ (v1.4.5) |
| **Pixel art + canvas + sprites** | — | — | — | — | — | — | — | — | ✅ |
| **Sistema de temas + aislamiento por instancia** | — | — | — | — | — | — | — | — | ✅ |
| `AbortSignal` en todas partes | — | — | parcial | — | — | — | parcial | — | ✅ |
| Soporte `NO_COLOR` | ✅ | parcial | parcial | — | — | — | — | — | ✅ |
| Códigos de error estables (`ANSIMAX_*`) | — | — | — | — | — | — | — | — | ✅ |
| TypeScript-first (strict mode) | parcial | parcial | ✅ | parcial | parcial | ✅ | parcial | parcial | ✅ |
| **Cero dependencias en runtime** | ✅ | — | — | — | — | — | — | — | ✅ |
| Export dual ESM + CJS | parcial | parcial | ✅ | ✅ | parcial | ✅ | parcial | parcial | ✅ |
| **Cobertura de tests** | ~95% | parcial | parcial | parcial | parcial | parcial | parcial | parcial | **100% (5.006 tests)** |

> La comparación refleja lo que cada librería soporta oficialmente al momento de escribir esto. Algunas librerías pueden combinarse para acercarse al conjunto de features de ansimax, pero al costo de tamaño de bundle, bugs de version-skew, y APIs inconsistentes.

### Frente a los frameworks TUI

La tabla de arriba compara ansimax con las librerías de estilo de Node que
reemplaza, que es la comparación fácil. Esta es la difícil —los frameworks a
los que uno recurre para una aplicación de pantalla completa— y no sale
pareja a favor:

| | **ansimax** | Textual (Python) | Ink (Node) | ratatui (Rust) |
|---|:-:|:-:|:-:|:-:|
| Lenguaje | TypeScript | Python | TypeScript + React | Rust |
| Dependencias en runtime | **0** | varias | React y su reconciler | varios crates |
| Árbol de componentes reactivo | ✅ | ✅ | ✅ (React) | — (modo inmediato) |
| Layout por restricciones (Cassowary) | ✅ | — | — | — |
| Hoja de estilos con cascada | ✅ | ✅ (TCSS) | — | — |
| Renderer con damage tracking | ✅ | ✅ | ✅ | ✅ |
| Ratón: clic, arrastre, hover | ✅ (v1.12.0) | ✅ | parcial | ✅ |
| Tabla, editor, pestañas, modal | ✅ (v1.12.0) | ✅ | vía paquetes | ✅ |
| Vista de árbol | ✅ (v1.12.1) | ✅ | vía paquetes | vía crates |
| Bracketed paste | ✅ (v1.12.1) | ✅ | ✅ | ✅ |
| Protocolo de teclado de Kitty | opt-in (v1.12.1) | ✅ | **autodetectado** | ✅ |
| Paleta de comandos | ✅ | ✅ | — | — |
| **Amplitud de la galería de widgets** | 32 widgets | **por delante** | ecosistema | por delante |
| **Correr la misma app en un navegador** | — | **✅ `textual serve`** | — | — |
| Protocolos de imagen (Sixel, Kitty, iTerm2) | ✅ | parcial | — | vía crates |
| Códecs propios PNG / JPEG / DEFLATE / QR | ✅ | — | — | — |
| Charts, canvas Braille, sparklines | ✅ | parcial | vía paquetes | ✅ |
| Prompts, formularios, wizards | ✅ | ✅ | vía paquetes | — |
| Sistema de plugins con orden de dependencias | ✅ | — | — | — |

Léela honestamente. **La galería de widgets de Textual sigue siendo más
ancha que esta**, y servir la misma aplicación a un navegador es algo que ansimax no
puede hacer en absoluto — las dos cosas están nombradas en [la fase 15 y el
roadmap](docs/roadmap.es.md), no barridas bajo la alfombra. En el protocolo de
teclado de Kitty, Ink lo **autodetecta** y ansimax lo deja en opt-in, que es
una decisión conservadora y no una ventaja. Donde ansimax va adelante es por
debajo: cero dependencias, un solver de restricciones, y un stack de códecs
escrito desde los formatos en vez de envuelto de otro lado.


---

## 📦 Instalación

```bash
npm install ansimax
# o
pnpm add ansimax
# o
yarn add ansimax
```

**Requisitos:** Node.js ≥ 18. Soporta ESM y CJS. Los ejemplos se publican junto con el paquete — ver [`/examples`](./examples).

---

## ⚡ Ejemplo en 30 segundos

```js
import { color, gradient, loader, ascii, sleep } from 'ansimax';

console.log(ascii.banner('deploy', {
  colorFn: (t) => gradient(t, ['#ff6b6b', '#feca57', '#48dbfb']),
}));

const stop = loader.spin('Construyendo proyecto', { color: '#bd93f9' });
await sleep(1500);             // simula trabajo asíncrono
stop('Build completado', true);  // ✓ + color de éxito

console.log(color.green('✓') + ' Listo en ' + color.bold('1.4s'));
```

---

## 🚀 Inicio rápido

```js
import { configure, color, themes, gradient } from 'ansimax';

// Configuración global
configure({ theme: 'dracula', animationSpeed: 'normal' });

// Estilos básicos
console.log(color.red('error'));
console.log(color.bold(color.cyan('importante')));

// Gradiente multi-stop
console.log(gradient('texto arcoiris', [
  '#ff5555', '#ffaa00', '#ffff00',
  '#00ff00', '#0099ff', '#cc44ff',
]));

// Cambiar tema — dispara los subscribers
themes.use('cyberpunk');
console.log(themes.primary('primary de cyberpunk'));
```

---

## ✨ Características

Agrupadas por lo que uno va a buscar. Todo esto está en el mismo paquete, sin
una sola dependencia de runtime detrás.

<table>
<tr><td width="33%" valign="top">

**Dibujo**
color · gradientes · ASCII art
cajas · tablas · árboles · paneles
markdown · resaltado de sintaxis

</td><td width="33%" valign="top">

**Movimiento**
31 easings · springs · tweens
spinners · progreso · tareas
playback de frames · diff

</td><td width="33%" valign="top">

**Datos y media**
charts con ejes · imágenes
PNG/JPEG/Sixel · QR · barcodes
DEFLATE · Reed–Solomon

</td></tr>
<tr><td valign="top">

**Interacción**
prompts de texto, password, número
fechas · file picker · formularios
wizards · autocompletado fuzzy

</td><td valign="top">

**Aplicaciones**
TUI reactivo · señales · router
bus de eventos · layout por restricciones
devtools · estilos con scope

</td><td valign="top">

**Por debajo**
detección de capacidades · keymaps
buffer virtual · detección de scroll
plugins · pipelines

</td></tr>
</table>

<details>
<summary><strong>Color, gradientes y ASCII art</strong></summary>

- 🎨 **Colores** — truecolor / 256 / básico con fallback adaptativo, detección de `NO_COLOR` / `FORCE_COLOR` / TTY, un LRU acotado indexado por RGB empacado
- 🌈 **Gradientes** — lineales multi-stop, radiales, diagonales, cónicos, a ángulo arbitrario; 16 presets con nombre; interpolación en `rgb` / `hsl` / `oklab`; splines Catmull-Rom para que la velocidad del color no salte en un stop; dithering Bayer 4×4 y 8×8
- 🔠 **ASCII art** — fuentes de bloque, parseo de figlet `.flf`, 6 estilos de borde, divisores, logos, registro de fuentes propias y una API de stream
- 🖼️ **Pixel art** — sprites, alpha blending, canvas con dirty-rect, modo braille a 2×4 sub-píxeles
- 🎨 **Temas** — 8 built-in (Dracula, Nord, Monokai, Cyberpunk, Pastel, Matrix, Ocean, Sunset), aislamiento por instancia, listeners `onChange`

</details>

<details>
<summary><strong>Layout y componentes</strong></summary>

- 🧱 **Componentes** — tablas con anchos conscientes de ANSI y celdas multi-línea, badges, líneas de estado, secciones, columnas, timelines, menús interactivos
- 🌳 **Árboles** — API builder y de data plana, 4 estilos, colores e iconos por nodo, max-depth, detección de ciclos, walk/find/map/filter
- 📐 **Paneles y grid** — `hsplit` / `vsplit` con alineación y anidado, `colSpan` / `rowSpan` / áreas de plantilla estilo CSS Grid, flujo tipo flexbox, word wrap de mínima irregularidad
- 📏 **Layout por restricciones** — `createSolver` es el simplex incremental de Cassowary con fuerzas required / strong / medium / weak; `edit` + `suggest` hacen de un resize unos pocos pivots; `solveSizes` es el atajo de una llamada para una tira de paneles
- 📝 **Markdown y JSON** — títulos, listas anidadas, task lists, bloques de código, tablas, footnotes, links por referencia, registro de temas; JSON/YAML con color, límite de profundidad y a prueba de ciclos

</details>

<details>
<summary><strong>Charts</strong></summary>

- 📊 **Diez tipos de chart** — barras (agrupadas, apiladas, verticales, horizontales), líneas Braille con anti-aliasing de Xiaolin Wu, áreas, heatmaps, tortas y donas, scatter sobre canvas Braille 2×4, box plots, candlesticks, ventanas en streaming, y un compositor en grid
- 📐 **Ejes cuyos números se eligen** — `axisTicks` es el algoritmo extendido de Wilkinson de Talbot, Lin & Hanrahan, así que una serie que topa en 82 queda etiquetada `0 20 40 60 80`; las gridlines pasan por detrás de los datos y les conservan el color
- ⚡ **Sparklines y barras inline** — visuales de una línea para una barra de estado o una línea de log

</details>

<details>
<summary><strong>Movimiento</strong></summary>

- 🎞️ **Animaciones** — typewriter, fade, slide, pulse, wave, glitch, reveal, morph de frames; todas conscientes de `AbortSignal` y con modo `reducedMotion`
- 🌊 **Springs resueltos, no integrados** — `springAt` es la forma cerrada del oscilador amortiguado, así que el movimiento es exacto, independiente del frame rate y además se puede preguntar: `springDuration` dice cuánto va a tardar antes de empezar, y `createSpring` reapunta en vuelo llevándose la velocidad
- 📈 **Tweens** — 31 easings incluyendo cubic-bezier por Newton–Raphson, splines Catmull-Rom por keyframes, y un DSL de composición `sequence` / `parallel` / `stagger` / `delay`
- ⏳ **Loaders** — 11 estilos de spinner, barras animadas, runners de tareas jerárquicas y paralelas, cuentas regresivas, medidores de throughput, ETA por regresión de mínimos cuadrados

</details>

<details>
<summary><strong>Prompts e input</strong></summary>

- 🧾 **Prompts** — texto con autocompletado fuzzy e historial, password con medidor de fortaleza, número, confirm, un calendario con aritmética consciente del calendario, un file picker inyectable, formularios multi-campo y wizards que retroceden bien
- 🔎 **Matching fuzzy** — Levenshtein bit-paralelo de Myers para tolerar typos, más alineación de hueco afín de Gotoh para rankear, así que `cfg` encuentra `config.json` en vez de empatar con todo lo que contenga esas letras
- ⌨️ **Input** — parseo de teclas y mouse, tokenizado sin pérdida de los chunks de stdin, keymaps con deduplicación canónica
- 🛡️ **Nunca se apodera de tu programa** — sin `process.exit`, I/O inyectada, y sin TTY cada prompt resuelve su default en vez de colgarse

</details>

<details>
<summary><strong>Aplicaciones</strong></summary>

- 🧬 **TUI reactivo** — `createApp` sobre un árbol de componentes; `signal` / `computed` / `effect` descubren sus dependencias observando las lecturas, así que una escritura redibuja exactamente lo que debe
- 📡 **Bus de eventos y router** — publish/subscribe para lo que un árbol no puede rutear, y ruteo `:param` / `*catch-all` ordenado por especificidad con historial y guards
- 🔧 **Devtools** — `createInspector` muestra qué nodos se re-renderizaron y cuáles redibujaron lo mismo, que es donde aparece un `signal.get()` de más
- 🎨 **Estilos con scope** — una hoja de estilos con la cascada del navegador: `id` sobre clase sobre tipo sobre `*`, variantes de estado, y sólo las propiedades que deberían heredar
- 🧩 **Plugins** — registros de aportes validados y con namespace, descubrimiento de paquetes de plugin instalados, `applyPlugin` con un `remove()` que lo deshace

</details>

<details>
<summary><strong>Imágenes, códecs y la terminal misma</strong></summary>

- 🖼️ **Imágenes** — `renderImageAuto` elige half-blocks o ASCII según capacidad; decode de PNG en todas sus formas no animadas y de JPEG baseline, ambos verificados contra libjpeg, Pillow y pngjs; encode de PNG sobre un DEFLATE propio
- 🎨 **Sixel y paletas** — un encoder Sixel verificado decodificando 400 imágenes, median cut de Heckbert en Oklab, cuantización y dithering perceptuales en 7 kernels
- 📦 **DEFLATE desde cero** — LZ77 sobre cadena de hash, Huffman fijo *y* dinámico, límites de bloque elegidos por medición; igual o mejor que zlib nivel 6 en todo el corpus, validado en ambos sentidos contra `node:zlib` en 2.500 inputs
- 🔲 **QR y barcodes** — las 40 versiones de QR y los 4 niveles de ECC, Code 128 con cambio automático de code set, EAN-13, sobre una capa Reed–Solomon en GF(2⁸)
- 🖥️ **Renderizado y capacidades** — un buffer de pantalla virtual, diff de daño a nivel de columna bajo un modelo de costo en bytes, detección de scroll que hace que la terminal mueva las filas en vez de redibujarlas, composición por z-index, y un snapshot consolidado de las capacidades de la terminal

</details>

---

## 📸 Showcase

Cada característica con su captura y un ejemplo ejecutable — colores y
gradientes, banners ASCII, cajas, tablas, árboles, spinners y progreso,
charts, diffs, markdown, imágenes, QR y códigos de barras, prompts y el
framework TUI — está en **[el showcase](https://github.com/Brashkie/ansimax/blob/main/docs/gallery.es.md)**.

Cada bloque de código de ahí se ejecuta antes de cada release, así que se
puede copiar sin miedo.

## 📖 Documentación

La carpeta [`docs/`](./docs) contiene ejemplos completos para cada módulo:

| Documento | Descripción |
|---|---|
| [`docs/README.md`](./docs/README.md) | Índice de documentación — empieza aquí |
| [`docs/examples-ts.md`](./docs/examples-ts.md) | 33 ejemplos en TypeScript (3 por módulo × 11 módulos) |
| [`docs/examples-mjs.md`](./docs/examples-mjs.md) | 33 ejemplos en JavaScript ESM |
| [`docs/examples-cjs.md`](./docs/examples-cjs.md) | 33 ejemplos en JavaScript CommonJS |
| [`docs/showcase.md`](./docs/gallery.md) | App completa que combina todos los módulos |

Cada ejemplo es **copy-paste ejecutable** con escenarios realistas de complejidad media — no solo one-liners.

---

## 📚 Ejemplos

Once ejemplos de calidad de producción se publican en el paquete npm y son ejecutables directamente. Los encuentras en [`/examples`](./examples) después de instalar:

| Archivo | Qué demuestra |
|---|---|
| `01-quick-smoke.ts` | Test rápido de humo — verifica que cada import principal funciona |
| `02-colors-gradients.ts` | Toda función de color, tipos de gradiente, presets, compose, API chain |
| `03-ascii-banners.ts` | Banners (`big`/`small`), 6 estilos de caja, divisores, compositor de logos |
| `04-trees.ts` | Tree builder + API data-plana, 4 estilos, palettes, algoritmos (walk/find/map/filter) |
| `05-components.ts` | Tablas, badges, status, secciones, columnas, timelines, barras de progreso |
| `06-pixel-art.ts` | Sprites, canvas personalizado, gradient rects con dither, transforms (flip/rotate) |
| `07-animations.ts` | typewriter, fadeIn/Out, slide, pulse, wave, glitch, reveal |
| `08-loaders.ts` | Estilos de spinner, progreso animado, tareas jerárquicas, cuenta regresiva |
| `09-themes.ts` | Los 8 temas integrados, listeners, registro de temas personalizados, aislamiento por instancia |
| `10-everything.ts` | Showcase completo — cada módulo ejercitado en un demo cohesivo |
| `all-in-one.mjs` | Demo completo en **ESM** (JS puro con `import`) — sin necesidad de TypeScript |
| `all-in-one.cjs` | Demo completo en **CommonJS** (JS puro con `require`) — sin necesidad de TypeScript |

Ejecuta cualquier ejemplo con:
```bash
# Ejemplos en TypeScript
npx tsx examples/10-everything.ts

# JS puro — ESM
node examples/all-in-one.mjs

# JS puro — CommonJS
node examples/all-in-one.cjs
```

---

## 🎯 Casos de uso

- **Instaladores y scaffolders CLI** — hermosa experiencia de primer arranque (estilo create-react-app, create-next-app)
- **Herramientas DevOps** — dashboards de deployment, pipelines de build, monitores de salud
- **Dev experience** — mejores test runners, output de lint, formateo de errores
- **Prompts interactivos** — menús, confirmaciones, wizards multi-select
- **Exploración de datos** — tablas, árboles, charts para workflows terminal-first
- **Reportes de estado** — progreso en tiempo real, orquestación multi-tarea
- **Intros ASCII** — launchers de juego, splash screens, banners de login

---

## ⚙️ Configuración

La config global afecta cada módulo que la respeta (colores, temas, velocidad de animación, etc.):

```js
import { configure, getConfig, withConfig, onConfigKeyChange } from 'ansimax';

configure({
  colorMode:      'auto',     // 'none' | 'basic' | '256' | 'truecolor' | 'auto'
  animationSpeed: 'normal',   // 'slow' | 'normal' | 'fast' | 'instant'
  theme:          'dracula',  // cualquier tema registrado
  reducedMotion:  false,
});

// Escuchar cambios (por-key — evita disparos excesivos)
const off = onConfigKeyChange('theme', (nuevo, anterior) => {
  console.log(`Tema: ${anterior} → ${nuevo}`);
});

// Override temporal + restauración automática al completar o lanzar
await withConfig({ animationSpeed: 'fast' }, async () => {
  // ...tu código en modo fast aquí...
});

// Modo strict captura typos en config
// configure({ unknwnKey: 'x' }, { strict: true });  // lanza RangeError
```

---

## ⚠️ Códigos de error

Varias funciones de ansimax lanzan `Error` / `TypeError` / `RangeError` para inputs inválidos.
Hacer `catch` por código de error es la forma **estable y recomendada** para manejarlos programáticamente — el texto del mensaje puede cambiar, pero los valores `.code` están garantizados como semver-estables.

```js
import { themes, ascii, parseFiglet } from 'ansimax';

try {
  themes.use('tema-inexistente');
} catch (e) {
  if (e.code === 'ANSIMAX_UNKNOWN_THEME') {
    themes.use('dracula');  // fallback
  } else {
    throw e;  // re-lanzar errores inesperados
  }
}
```

### Todos los códigos de error

| Código | Lanzado por | Tipo | Cuándo |
|---|---|---|---|
| `ANSIMAX_INVALID_THEME` | `themes.register` | `TypeError` | El valor del tema no es un objeto plano |
| `ANSIMAX_INVALID_THEME_NAME` | `themes.register` | `TypeError` | El tema tiene `name` vacío o ausente |
| `ANSIMAX_UNKNOWN_THEME` | `themes.use` | `RangeError` | El nombre del tema solicitado no está registrado |
| `ANSIMAX_INVALID_FONT_NAME` | `ascii.registerFont` | `TypeError` | Nombre de fuente vacío o no string |
| `ANSIMAX_RESERVED_FONT_NAME` | `ascii.registerFont` | `Error` | Sobrescribir fuente built-in sin `{ force: true }` |
| `ANSIMAX_INVALID_FIGLET_INPUT` | `parseFiglet` | `TypeError` | Contenido `.flf` vacío o no string |
| `ANSIMAX_INVALID_FIGLET_HEADER` | `parseFiglet` | `TypeError` | La primera línea no es un header FIGfont válido |
| `ANSIMAX_INVALID_FIGLET_HEIGHT` | `parseFiglet` | `TypeError` | El header declara altura cero o negativa |
| `ANSIMAX_GRID_AREA` | `layoutTree`, `createApp` | `RangeError` | Un hijo nombra un área que la grid de su padre no tiene |
| `ANSIMAX_PILOT_KEY` | `createPilot` | `RangeError` | A `press` se le dio un nombre que no es ninguna tecla |
| `ANSIMAX_PILOT_NODE` | `createPilot` | `RangeError` | Un clic nombra un nodo que no está en el árbol |

---

## 🛣️ Roadmap

Ansimax se está construyendo hacia una **plataforma completa de renderizado de terminal** — una respuesta nativa de Node a lo que los desarrolladores de Python obtienen de `rich` + `textual` combinados, con mejoras específicas de Node donde importa.

El roadmap apunta intencionalmente — y busca superar — gaps que ni siquiera librerías TUI maduras de Python han resuelto completamente: renderers live-diff, gradientes animados, protocolos de imágenes en terminal, y una verdadera capa reactiva.

| | # | Fase | Hechos |
|:-:|:-:|---|:-:|
| ✅ | **1** | Fundamento core | 7/7 |
| ✅ | **2** | Motor de gradientes | 15/15 |
| ✅ | **3** | Motor ASCII | 15/15 |
| ✅ | **4** | Primitivas TUI | 18/18 |
| ✅ | **5** | Control de cursor y pantalla | 8/8 |
| ✅ | **6** | Motor de animaciones | 12/12 |
| ✅ | **7** | Ecosistema de progreso | 10/10 |
| ✅ | **8** | Detección de capacidades | 11/11 |
| ✅ | **9** | Renderizado avanzado | 13/13 |
| ✅ | **10** | Charts de terminal | 11/11 |
| ✅ | **11** | Formularios e input | 10/10 |
| ✅ | **12** | Imagen y media | 12/12 |
| ✅ | **13** | Sistema de plugins | 8/8 |
| ✅ | **14** | Capa de reactividad (framework TUI) | 8/8 |
| ✅ | **15** | Interacción y librería de widgets | 9/9 |
| 🔵 | **16** | Pipeline de estilos AXSS / AXB (proyecto aparte) | 0/8 |
| ✅ | **17** | Motor de layout, formularios y el resto de la galería | 11/11 |
| ✅ | **18** | Renderer de celdas, grids y un piloto para tests | 9/9 |

**La fase 17 cerró en la v1.13.0** — sizing en el nodo (`fr`, `min`/`max`,
padding, bordes, `overflow: scroll`) resuelto con el `solveSizes` que ya
estaba, controles de formulario con contrato de validación, y panel de log,
split, status bar, toasts y menús. Es la fase que responde lo que dejó la 15:
los widgets existían, y a cada uno había que pasarle un `width: 40` a mano.

**La fase 18 cerró en la v1.14.0** — el renderer rehecho sobre celdas, layout en
dos ejes, dieciséis widgets más que funcionan con solo estar en el árbol, y
`createPilot` para probar una aplicación. Lo que falta contra Textual son unos
pocos widgets —un árbol de directorios, resaltado dentro del editor— y que él
puede servir la misma app a un navegador, cosa que ansimax no.

**La fase 16 es un proyecto aparte, no una release de este paquete.** AXB es
un artefacto binario compilado —compacto, comprimido y no pensado para que lo
lea una persona— así que el compilador que lo emite no tiene por qué ser
TypeScript. Ensamblador, C, OCaml y Zig están todos sobre la mesa, y la
elección espera a que haya un motor contra el cual medirla. Lo que vive en
este repositorio es la *especificación*: el formato, las tablas de IDs y las
garantías, para que lo que escriba AXB y lo que lo lea coincidan sin
compartir una línea de código.

Cada ítem, con lo que abarca y la versión en que salió, está en
**[el roadmap completo](https://github.com/Brashkie/ansimax/blob/main/docs/roadmap.es.md)**.

## 🧪 Testing

```bash
npm test              # Correr los 4.806 tests
npm run test:watch    # Modo watch
npm run test:coverage # Reporte de cobertura
```

Cobertura (a v1.11.2):

| Métrica | Score |
|---|:-:|
| **Statements** | 100% |
| **Branches** | ~97% |
| **Functions** | 100% |
| **Lines** | 100% |
| **Tests totales** | **4.806** |
| **Test suites** | 58 |
| **Matrix CI** | Node 18, 20, 22 |
| **Plataformas probadas** | Linux, macOS, Windows |

---

## 🧰 Desarrollo

Ansimax usa [Biome](https://biomejs.dev) para linting — una sola herramienta en
Rust en lugar de ESLint + Prettier, y el mismo comando en local y en CI.

```bash
npm ci                # Instalar (cero deps de runtime, solo dev)

npm run lint          # Lint con Biome
npm run lint:fix      # Lint aplicando fixes seguros
npm run ci            # Exactamente lo que corre el CI
npm run typecheck     # tsc --noEmit
npm test              # Jest
npm run build         # tsup → dist/ (CJS + ESM + .d.ts)
npm run bench         # Benchmark de las rutas calientes
```

### Benchmarks

El rendimiento es un objetivo de diseño, así que se mide en lugar de suponerse:

```bash
npm run bench                  # tabla de µs/op y ops/sec
npm run bench -- --save        # graba bench/baseline.json
npm run bench -- --check       # falla si hay regresión > 1.5x
npm run bench -- --filter=wrap # solo un área
```

Cero dependencias, como la librería. El harness impone las dos reglas que hacen
que una medición en JavaScript signifique algo: los resultados se **consumen**,
o V8 elimina el trabajo que mides, y los inputs **rotan** entre 16 variantes, o
V8 saca la llamada pura del bucle y acabas midiendo una sola llamada amortizada
entre N iteraciones. Las dos cosas dieron números falsos mientras se medía v1.9.4.

El CI publica la tabla en el summary y el JSON como artifact, pero no bloquea
con ella: `bench/baseline.json` se graba en una máquina de desarrollo y los
tiempos absolutos de un runner compartido difieren lo suficiente como para que
`--check` falle por ruido. Usa `--check` en local contra tu propio baseline.

El **formatter de Biome está desactivado a propósito** en `biome.json`:
activarlo reformatearía casi todos los archivos de golpe. La configuración ya
está puesta (2 espacios, comillas simples, punto y coma, 100 columnas) — cambia
`formatter.enabled` a `true` y corre `npm run format` cuando quieras dar el salto.

### Publicar una versión

Las releases se **disparan por tag** — nada se publica desde una laptop:

```bash
npm version patch          # sube package.json + crea el tag v*
git push --follow-tags     # ← esto publica
```

Hacer push de un tag `v*.*.*` ejecuta [`release.yml`](.github/workflows/release.yml),
que verifica que el tag coincida con `package.json`, corre lint + typecheck +
tests + build, publica en npm y abre el GitHub Release.

El publish se autentica con el secret `NPM_TOKEN` del repositorio. Como npm
revocó todos los tokens classic el 2025-12-09, tiene que ser un **granular
access token** con *Bypass 2FA* activado — y los tokens de escritura caducan a
los **90 días**, así que un `E401` al publicar casi siempre significa que el
token venció. Cada release sigue llevando una **attestation de provenance**
firmada (`--provenance`) que enlaza el paquete con el commit y el workflow
exactos que lo construyeron.

Se pueden eliminar los tokens pasando a
[npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) (OIDC):
sin secret y sin caducidad. Ver los comentarios al inicio de `release.yml`.

---

## 🛠️ Requisitos

- **Node.js** ≥ 18
- **TypeScript** ≥ 5.0 (para consumo tipado — opcional)
- **Terminal** con soporte truecolor recomendado (Windows Terminal, iTerm2, WezTerm, Kitty, xterm moderno). Degrada gracefully a 256 / 16 / sin-color.

---

## 🏗️ Arquitectura

32 módulos bajo `src/`, cada uno una carpeta con su propio `index.ts`,
re-exportados desde el barrel tanto como named exports como namespace en el
default export. La disposición, y los paquetes compañeros `@ansimax/*`
planeados a su alrededor, están en
**[docs/architecture.es.md](https://github.com/Brashkie/ansimax/blob/main/docs/architecture.es.md)**.

## 📝 Changelog

Abajo va el release más reciente. Todos los anteriores, con los ejemplos que
vinieron con cada uno, están en **[las notas de release](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.es.md)**; el
historial escueto está en **[CHANGELOG.md](https://github.com/Brashkie/ansimax/blob/main/CHANGELOG.md)**.

### v1.14.0 — Celdas, grids, y widgets que funcionan donde los pones

La base del renderer es nueva. Un cuadro eran strings, y un string con color no
tiene columnas; ahora es un glifo y un estilo por celda, en arrays tipados. Eso
lo volvió correcto, y después lo volvió rápido.

**Si usas la TUI, actualiza por los arreglos.** Esto estaba en la 1.13.0:

| en la 1.13.0 | ahora |
|---|---|
| un cambio después de un color caía en otra columna: 385 de 400 cuadros con color al azar salían mal en un terminal real | 0 mal en 18.000 |
| `count: 10` → `count: 9` dejaba `count: 90` en pantalla, y las filas que desaparecían se quedaban | se limpian |
| un widget en el árbol ignoraba el teclado, y un clic cambiaba su valor pero no la pantalla | funciona con solo estar en el árbol |
| `✓ ✔ ✗ ★ ⚠ ❯ ❤` medían dos columnas; el terminal dibuja una, así que toda tabla con un `✓` salía torcida | se mide con los datos de Unicode |
| dos paneles `'1fr'` junto a uno fijo salían 35 y 13 | 24 y 24 |
| partir texto en japonés o chino repetía caracteres en el salto de línea | ya no |
| arrastrar el divisor de `createSplit` perdía el primer paso | ya no |

```js
import { createPilot, createSelect, createInput } from 'ansimax';

const theme = createSelect({ id: 'theme', options: ['nord', 'dracula'], value: 'nord' });
const name = createInput({ id: 'name', placeholder: 'nombre' });

const pilot = createPilot({
  width: 40, height: 6,
  root: {
    layout: 'grid', width: 40, height: 6, gap: 1,
    grid: { columns: [16, '1fr'], rows: ['1fr'], areas: ['side main'] },
    children: [
      { area: 'side', border: 'rounded', title: 'tema', children: [theme.spec] },
      { area: 'main', border: 'rounded', title: 'tú', children: [name.spec] },
    ],
  },
});

pilot.press('down', 'down', 'return');
pilot.click('name');
pilot.type('Ada ✓');
console.log(pilot.text());
pilot.stop();
```

```
╭ tema ────────╮ ╭ tú ─────────────────╮
│ dracula    ▾ │ │Ada ✓                │
│              │ │                     │
│              │ │                     │
│              │ │                     │
╰──────────────╯ ╰─────────────────────╯
```

**Layout.** `layout: 'grid'` con áreas con nombre, spans y pistas `auto`;
`float`, para lo que va encima del resto; contenedores que recortan y hacen
scroll, con su barra. **Widgets.** `createButton`, `createInput`,
`createMaskedInput`, `createSelect`, `createOptionList`, `createSelectionList`,
`createCollapsible`, `createScrollView`, `createSwitcher`, `createMarkdownView`,
`createLink`, `createDigits`, `createRule`, `createProgressBar`,
`createLiveSparkline`, `createKeyHints`. **Tests.** `createPilot` escribe, hace
clic, arrastra y pega por el camino real de entrada, y lee el cuadro real.

**Velocidad**, contra la 1.13.0. Cuarenta paneles con borde en 200×50,
microsegundos por cuadro, mediana, cada uno en su propio proceso:

| | 1.13.0, Node | **1.14.0, Node** | 1.14.0, Bun |
|---|--:|--:|--:|
| cambia un panel | 964 | **49–63** | 41–44 |
| cambian todos | 1.209 | **96–102** | 91–94 |
| lista de 200 filas, con scroll | — | **94–96** | 76–77 |
| lista de 2.000 filas, con scroll | — | **284–295** | 197–202 |
| bytes, un panel | 38 (y mal) | **58** | 58 |
| bytes, todos | 810 (y mal) | **852** | 852 |

El script es `bench/compare/dashboard-ansimax.mjs`.

**Los algoritmos que hay detrás**

- *Qué celdas reescribir.* Cruzar un tramo sin cambios escribiendo o moviendo el
  cursor parece un problema de camino mínimo cuando los estilos cuestan. No lo
  es: el tramo que sigue termina en su propio estilo de cualquier forma, así que
  cada hueco se decide solo. Los tests lo comprueban contra programación dinámica.
- *Qué filas repintar.* Una fila depende de los nodos que la cubren y de nada
  más, así que repintar solo las dañadas es exacto. 40.000 cuadros al azar, con
  grids y scroll, dieron celda por celda lo mismo que pintar desde cero.
- *Repartir el espacio.* Water-filling, que es exacto, en lugar de un simplex,
  que minimiza otra cosa. 30,4 → 1,3 µs.
- *Máscaras del QR.* Treinta y dos módulos a la vez: entre 3,8 y 4,9 veces más
  rápido, y 0 de 22.911.360 módulos distintos de la 1.13.0.

```
jest               5.460 tests / 72 suites
cobertura          100% statements · functions · lines
verify:algos       1.718.728 comparaciones vs 1.12.2, 0 sin explicar
```


### v1.13.0 — Primero las cajas, después el contenido

Hasta la 1.12.2 el árbol de componentes era *dirigido por el contenido*:
`layout: 'rows' | 'columns'` más un `gap`, cada nodo recibiendo la terminal
entera como tamaño, y el rect de un nodo sacado de lo que su `view` hubiera
dibujado. Esta release lo invierte — primero se resuelven las cajas, después
cada nodo dibuja dentro de la suya.

```js
const { layoutTree } = require('ansimax');

layoutTree({
  id: 'root', layout: 'columns', gap: 1,
  children: [
    { id: 'side', width: 14, border: 'rounded', title: 'Files', view: () => ['a.ts', 'b.ts'] },
    { id: 'main', width: '1fr', border: 'rounded', title: 'Editor', view: () => ['const x = 1;'] },
  ],
}, { width: 40, height: 4 }, null).lines.join('\n');
```

```
╭ Files ─────╮ ╭ Editor ───────────────╮
│a.ts        │ │const x = 1;           │
│b.ts        │ │                       │
╰────────────╯ ╰───────────────────────╯
```

`width` / `height` aceptan un número, una fracción (`'2fr'`) o `'auto'`, con
`minWidth` / `maxWidth` / `minHeight` / `maxHeight`, `padding`, `border` con
`title`, y `overflow: 'visible' | 'hidden' | 'scroll'`.

**Sin un segundo sistema de restricciones.** `src/solver/` tiene Cassowary
desde la fase 11 y esto no lo usa. Un layout en árbol es jerárquico —una vez
que se conoce la caja del padre, sus hijos son un problema de ajuste de un
eje, y nada de fuera de ese padre puede cambiar la respuesta— así que
`solveLayout` recorre padres primero y llama al `solveSizes` que ya existía,
una vez por padre.

Con la medición en su sitio, los controles pueden leer su propio ancho:

```
checkbox  "[x] Ship it           "
switch    "Dark mode        [off]"
slider    "Vol ━━━━━━━●─────── 50"
radio     "( ) Fast              "
          "(•) Small             "
```

y `createForm` puede guardar campos y errores sin saber nada de layout:

```js
form.validate();      // false
form.errors();        // { tls: 'TLS is required' }
form.firstInvalid();  // 'tls'  ← en orden de campo, el foco cae en el de arriba
```

También entran en esta release: `createLogView` (follow mode que se suelta
cuando el lector sube), `createSplit` (un divisor arrastrado con captura de
puntero), `createStatusBar`, `createToasts` (expiran al leer, no por
temporizador) y `createMenu` / `createMenuBar`.

Dos arreglos que vale la pena nombrar. `compositeLayers` partía las filas con
`[...row]`, así que cada carácter de una secuencia SGR consumía una celda y
`\x1b[7mabcdef\x1b[27m` componía como **2 celdas visibles de 6**. Y
`padding: { left: 1 }` —la forma larga, que es lo primero que escribe
cualquiera— caía en una guarda y significaba *sin padding* en silencio; los
lados con nombre son ahora una cuarta forma aceptada junto a los atajos CSS.

Un árbol que no declara sizing se dispone exactamente como antes: `usesSizing`
manda cualquier cosa sin propiedad de sizing al camino original, y **66
comparaciones de `layoutTree` contra la 1.12.2 publicada** lo dicen.

```
jest               5.341 tests / 68 suites
coverage           100% sentencias · funciones · líneas
verify:algos       1.718.737 comparaciones vs 1.12.2, 0 diferencias
find-duplication   4 cuerpos repetidos, 4 triados, 0 de los que responder
```

### Medido y descartado — cinco regresiones que no estaban

`npm run bench:check` marcó `visibleLen` (2 casos) y `renderFrame` (3 casos)
entre 1.61x y 1.85x más lentos. Las dos funciones son **byte-idénticas** a la
1.12.2 publicada en el bundle compilado, y medidas solas, cada build en su
propio proceso:

```
visibleLen/ascii-1kb      new 3.10-3.22 µs   published 3.16-3.21 µs
renderFrame/80x24-1-edit  new 1.042-1.065    published 1.062-1.075
```

El baseline **no** se regrabó. Moverlo para que cuadre con una corrida ruidosa
es justo la forma de esconder la próxima regresión de verdad. El razonamiento
queda en `bench/bench.mjs` junto al hallazgo del A/B megamórfico de la 1.12.2,
para que no se vuelva a planificar la release que viene.


### v1.12.2 — Un cursor, una caja, un árbol

> La entrada completa, con cada medición, está en
> **[las notas de release](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.es.md)**.

<details open>
<summary><strong>🖱️ Un spinner mostraba el cursor que una animación quería escondido</strong></summary>

Tres módulos tenían cada uno su propio contador de referencias para la
visibilidad del cursor. Dentro de un módulo eso funciona; entre ellos no.
Medido en la 1.12.1, con una animación y un spinner corriendo a la vez:

```
animación esconde     HIDE   ← contador de animations 0 -> 1
spinner arranca       HIDE   ← contador de loaders 0 -> 1, esconde otra vez
spinner para          SHOW   ← ¡y lo muestra, a mitad de la animación!
animación suelta      SHOW
```

El comentario junto a una de esas copias argumentaba la separación al revés
—*"scoped here since loaders and animations may both run independently"*—
cuando que corran a la vez es justamente por qué el contador tiene que ser
compartido. Con un solo dueño es `HIDE`, nada, nada, `SHOW`.

Una cuarta copia del bloque de handlers vivía en `utils/ansi.ts`, y esa ya
corre en el primer `hideCursor()`, así que los otros tres instalaban un
segundo juego idéntico encima:

```
1.12.1   exit=3  SIGINT=3  SIGTERM=3
1.12.2   exit=1  SIGINT=1  SIGTERM=1
```

</details>

<details>
<summary><strong>🌳 El widget de árbol dibuja lo que dibuja el renderizador</strong></summary>

`renderTree` y `createTree` dibujaban árboles los dos y cada uno llevaba sus
propios glifos. Cuatro celdas contra tres, en una misma librería, para la
misma forma:

```
renderTree        createTree (1.12.1)
├── index.ts      ├─ index.ts
│   └── app.ts    │  └─ app.ts
```

Ahora una sola tabla en `trees/chars.ts` que leen los dos — así que
`createTree` dibuja cuatro celdas de ancho, y con eso gana los otros tres
estilos:

```js
import { createTree } from 'ansimax';

const tree = createTree({
  roots: [{ id: 'src', label: 'src', children: [{ id: 'src/a', label: 'a.ts' }] }],
  expanded: ['src'],
  height: 4,
  width: 20,
  style: 'ascii',
});

console.log(tree.render().map((r) => r.trimEnd()).join('\n'));
```

```
v src
`-- a.ts
```

Los marcadores siguen al estilo, porque una terminal que no puede dibujar
`├──` tampoco dibuja `▾`. Un estilo desconocido cae a `normal`.

</details>

<details>
<summary><strong>📦 Una tabla de bordes, no tres</strong></summary>

`ascii/table.ts`, `components/index.ts` y `ascii/shapes.ts` llevaban cada uno
los glifos. Dos de ellos tenían los mismos cuatro estilos bajo nombres de
clave distintos —`ml` por `teeRight`, `cx` por `cross`— que es por qué comparar
los literales no lo veía y comparar los *valores* sí.

Y además no coincidían en qué estilos existen: `components` no tenía borde
`ascii`, así que la misma librería podía dibujar una tabla ASCII y no un panel
ASCII, y eso no lo decidió nadie. `utils/box-chars.ts` tiene los seis estilos y
el juego completo de uniones; la unión de estilos pública de cada módulo queda
igual.

</details>

<details>
<summary><strong>🔍 Duplicación, medida y no estimada a ojo</strong></summary>

`.verify/find-duplication.mjs` normaliza cada cuerpo de función a su forma
—identificadores a `_`, números a `0`, contenido de cadenas vaciado— y lo
hashea, así que dos copias que solo difieren en nombres o mensajes siguen
coincidiendo. Compara tablas literales, y compara los valores de una tabla
*ignorando sus claves*, que es la única forma en que las copias de bordes eran
visibles.

**17 duplicaciones entre archivos al empezar, 4 al terminar**, y las cuatro
están triadas en el propio checker con la razón por la que se quedan: dos
bucles de color más cercano en espacios distintos, dos funciones `unregisterX`
de tres líneas sobre registros sin relación, y dos bucles sobre un arreglo de
anchos. Una duplicación *nueva* hace fallar el check; esas cuatro no, que es lo
único que hace que un número como "quedan 4" signifique algo.

</details>

<details>
<summary><strong>🧹 Y las más chicas</strong></summary>

`gridHasAlpha` y `hasTransparency` eran una función con dos nombres, en los dos
codificadores que tienen que coincidir sobre qué significa un píxel ausente.
`createCommandPalette` y `createTextArea` escribían cada uno la lógica que
`widget.ts` ya exporta como `reportChange` — la duplicación que vuelve
orientativo a un contrato. El cierre de desuscripción idempotente de
`tui/bus.ts` y `tui/router.ts` es `detachOnce`. `dimension` y `size` eran una
regla con dos respuestas para "nada", y `pickSize` responde la parte
compartida. El patrón de error con código, en cinco sitios, es `codedError`.

Verificado contra la 1.12.1 publicada sobre **1.718.624** entradas, cero
diferencias, con secciones nuevas para cada módulo que la limpieza tocó.

</details>

### v1.12.1 — La capa de entrada: tres bugs, y el protocolo que los termina

> La entrada completa, con cada medición, está en
> **[las notas de release](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.es.md)**.

<details>
<summary><strong>📋 Pegar 50 líneas ejecutaba 50 comandos</strong></summary>

Nada le pedía bracketed paste a la terminal, así que el texto pegado llegaba
como las teclas a las que se parece. En una lista eso activaba tres filas; en
un editor ejecutaba tres comandos.

```
pegar 3 líneas, antes     unknown, l,i,n,e,a,1, return, ...   (3x Enter)
pegar 3 líneas, después   un evento paste, 'linea1\nlinea2\nlinea3'
```

```js
import { createApp } from 'ansimax';

const app = createApp({
  root: {
    id: 'editor',
    focusable: true,
    view: () => 'pega algo',
    // Llega entero, y nunca se compara contra los bindings — así que un
    // \x03 pegado sigue siendo texto en vez de salir del programa.
    onPaste: (text) => { insert(text); return true; },
  },
});
```

</details>

<details>
<summary><strong>⌨️ Una flecha mantenida escribía una A mayúscula en tu documento</strong></summary>

`splitSequences` no guarda estado, y una terminal no promete que un evento
`data` traiga secuencias enteras. Pártela entre chunks —una flecha mantenida,
un arrastre rápido, un buffer lleno— y el decodificador viejo devolvía
`unknown` por la mitad `\x1b[` y después **la letra `A`** por el resto.

```js
import { createInputReader, parseKeys } from 'ansimax';

parseKeys('\x1b[').map((k) => k.name);   // ['unknown']  — y después 'A'

const reader = createInputReader();
reader.feed('\x1b[');                              // []      — retenido, no adivinado
reader.feed('A').map((e) => e.key.name);          // ['up']
```

Un `ESC` solo al final sí es ambiguo, así que se retiene y `flush()` lo
resuelve; `createApp` lo engancha a un temporizador de 25 ms que cambias con
`escapeDelay`. Media CSI no es ambigua —solo está incompleta— así que nunca
se descarga por tiempo.

Guardar estado salió gratis. El lector era 19% más lento por flecha hasta que
un perfil mostró a `classify` corriendo la regex del ratón en cada tecla:

```
                   parseKeys   createInputReader
escribir           0.125 µs    0.121 µs
flechas            0.154 µs    0.147 µs
```

</details>

<details>
<summary><strong>😀 Ningún emoji se podía escribir</strong></summary>

`parseKey` probaba `sequence.length === 1`, y un code point astral son dos
unidades UTF-16 — así que todo emoji, ideograma CJK raro y símbolo musical
se interpretaba como `unknown` y un campo de texto lo descartaba en silencio.

```js
import { parseKey } from 'ansimax';

parseKey('😀').name;        // '😀'   — era 'unknown' en 1.12.0
parseKey('\x1b😀').meta;    // true   — Alt+emoji también
```

</details>

<details>
<summary><strong>🔑 El protocolo de teclado de Kitty</strong></summary>

El hueco que tenía toda terminal antes de él: `Ctrl+Shift+K` y `Ctrl+K`
mandan los mismos bytes, `Ctrl+Enter` no manda nada, y `ESC` no se distingue
del principio de una secuencia.

```js
import { createApp, parseKey } from 'ansimax';

// 1 desambiguar, 2 reportar press/repeat/release, 4 teclas alternativas,
// 8 toda tecla como escape, 16 el texto que produjo la tecla.
createApp({ keyboard: 3, root });

parseKey('\x1b[97;6u');      // { name: 'a', ctrl: true, shift: true }
parseKey('\x1b[13;5u');      // { name: 'return', ctrl: true }   — Ctrl+Enter
parseKey('\x1b[97;1:3u');    // { name: 'a', kind: 'release' }
parseKey('\x1b[97;9u');      // { name: 'a', super: true }
```

`KeyEvent` gana `super`, `hyper`, `capsLock`, `numLock`, `kind` y `text`,
todos opcionales. `matchKey` nunca empareja un release —con el reporte de
eventos activo, cada tecla produce los dos— e **ignora** los bloqueos, porque
un binding no debe dejar de funcionar porque Bloq Mayús esté puesto.

Apagado por defecto: con él, `Ctrl+I` deja de llegar como Tab y `Ctrl+M` deja
de llegar como Enter. Correcto, y aun así un cambio.

</details>

<details>
<summary><strong>🎯 <code>trapsFocus</code> era una declaración que nadie leía</strong></summary>

`createModal` la declara desde 1.12.0 con el argumento explícito de que el
anillo de foco le pertenece a la aplicación. La aplicación nunca la miraba:
`grep trapsFocus src/tui/app.ts` no devolvía nada, así que el Tab dentro de un
diálogo abierto se iba al formulario de atrás.

```js
const app = createApp({
  root: {
    children: [
      { id: 'nombre', focusable: true, view: () => 'Nombre' },
      {
        id: 'dialogo',
        // Gana el trap más interno; uno sin nada enfocable dentro se ignora,
        // porque que el Tab no haga nada es el fallo peor.
        get trapsFocus() { return dialog.trapsFocus; },
        children: [
          { id: 'ok', focusable: true, view: () => '[ OK ]' },
          { id: 'cancelar', focusable: true, view: () => '[ Cancelar ]' },
        ],
      },
    ],
  },
});
```

Cerrar un trap devuelve el foco **a donde estaba**, y a través de diálogos
anidados en orden. Y el foco ya no apunta a nodos que se fueron del árbol:
se mueve al vecino superviviente, así que cerrar una fila deja el foco en la
de al lado. `NodeSpec` gana `onFocus` y `onBlur`.

</details>

<details>
<summary><strong>🌳 <code>createTree</code></strong></summary>

El único widget del conjunto que necesita un algoritmo en vez de un layout:
cuántas filas tiene un árbol depende de qué está expandido.

```js
import { createTree } from 'ansimax';

const files = createTree({
  roots: [{
    id: 'src',
    label: 'src',
    children: [
      { id: 'src/index.ts', label: 'index.ts' },
      { id: 'src/tui', label: 'tui', children: [{ id: 'src/tui/app.ts', label: 'app.ts' }] },
    ],
  }],
  expanded: ['src', 'src/tui'],
  height: 8,
  width: 30,
  onActivate: (node) => open(node.id),
});

files.render();
// [ '▾ src', '├── index.ts', '└── ▾ tui', '    └── app.ts', ... ]
```

La estructura se aplana a las filas visibles bajo la expansión actual y el
render lee solo la ventana de ahí:

```
100 ramas x 1.000 hojas           colapsado   expandido
filas                                   100     100.100
render de una ventana de 20        12,6 µs     16,5 µs
render altura 5 / altura 200        2,5 µs      100 µs
```

Right abre y después baja, Left cierra y después sube, Space alterna, Enter
activa. `reveal(id)` abre cada rama del camino hasta un nodo. Una rama
perezosa declara `expandable` y se le piden los hijos una sola vez.

</details>

<details>
<summary><strong>🖥️ Salida sincronizada y reporte de foco</strong></summary>

Cada frame va envuelto en `?2026`, así que una terminal que lo soporta muestra
el frame entero en vez de a medio redibujar; una que no, ignora los
marcadores. Un frame que no cambió nada no emite nada, marcadores incluidos.

```js
createApp({
  root,
  // Dejar de animar lo que nadie está mirando.
  onFocusChange: (focused) => { focused ? resume() : pause(); },
});
```

</details>

### v1.12.0 — Fase 15 cerrada: interacción, widgets, y un frame 64x

> La entrada completa, con cada medición, está en
> **[las notas de release](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.es.md)**.

<details>
<summary><strong>⚡ Un solo <code>─</code> costaba el 62,7% de cada frame</strong></summary>

Perfilar un layout de 40 paneles para decidir qué mejorar de la fase 14 dio
una respuesta que no era sobre layout: **el 62,7% del tiempo era
`Intl.Segmenter`**, y otro 15% recolectar lo que asignaba.

El camino rápido de ancho, agregado en la v1.9.4, se detenía en ASCII
imprimible — así que toda fila con un borde, una regla, un chart Braille o una
palabra acentuada se caía de él. Eso no es un caso borde. Es de lo que está
hecha una interfaz de terminal.

```
visibleLen/box-rule         22,6 ->  0,151 µs   149,58x
visibleLen/braille          22,1 ->  0,184 µs   120,13x
visibleLen/box-row          11,4 ->  0,110 µs   103,50x
visibleLen/accents          20,0 ->  0,289 µs    69,27x
padEnd/box-row              10,8 ->  0,193 µs    56,14x
wrapAnsi/box-row            14,0 ->  0,963 µs    14,50x

layoutTree, 40 paneles con bordes   8.436 -> 131 µs    64,33x
```

A 60 fps esa última línea son **506 ms de CPU por segundo antes, 7,9 ms
después**.

Los rangos no son una opinión: `.verify/fast-path-exact.mjs` recorre los
**4.217** code points que reclaman y comprueba cada uno contra
`Intl.Segmenter` y `charWidth`, solo y entre dos vecinos. El área de uso
privado queda deliberadamente *fuera* — cada code point ahí mide uno, pero una
Nerd Font dibuja muchos de esos glifos a dos columnas y nada en el code point
lo dice.

</details>

<details>
<summary><strong>🖱️ Gestos, derivados de lo que la terminal realmente reporta</strong></summary>

Una terminal reporta presiones, sueltas y movimiento. No reporta clics, dobles
clics, arrastres ni hover — cada programa los deriva de nuevo, casi siempre un
poco mal.

```js
import { createApp } from 'ansimax';

createApp({
  mouse: 'motion',            // 'click' | 'drag' | 'motion'
  root: {
    id: 'row', focusable: true, view: () => 'una fila clickeable',
    onHover: (e) => { /* e.phase es 'enter' o 'leave' */ return true; },
    onClick: (e) => { /* e.count es 1, 2, 3 … */ return true; },
    onDrag:  (e) => { /* 'start' | 'move' | 'end', con e.dx / e.dy */ return true; },
  },
});
```

Tres cosas que acierta:

- Un **clic no es una presión.** Una presión que se mueve y suelta en otro
  lado es un arrastre — llamarla clic sobre el objetivo de la suelta es cómo
  una lista selecciona la fila a la que el puntero se deslizó.
- Un **arrastre no cambia de objetivo.** El nodo presionado se queda con el
  gesto entero, que es lo que hace que arrastrar un divisor funcione más allá
  de su propio borde.
- Un **doble clic no son dos clics.** Son dos presiones en la misma celda
  dentro de una ventana, y la cuenta sigue subiendo, porque un triple clic
  selecciona una línea en todas partes.

El reloj es un parámetro, así que toda la capa se prueba sin terminal y sin
temporizadores.

</details>

<details>
<summary><strong>📋 Una selección, como valor que se puede sostener</strong></summary>

```js
import { applySelection, selectionText, clipboardEscape } from 'ansimax';

const rows = ['alpha beta', 'gamma delta'];
const selection = { anchor: { x: 6, y: 0 }, head: { x: 5, y: 1 } };

selectionText(rows, selection);        // 'beta\ngamma'
applySelection(rows, selection);       // las filas, con ese tramo invertido
clipboardEscape('beta\ngamma');        // OSC 52, que llega al portapapeles por SSH
```

Modos `stream`, `block` y `line`. Las filas que la selección no toca vuelven
**por referencia**, así que el differ no ve cambio donde no lo hay.

El base64 está escrito a mano en vez de tomado de `Buffer`, y compararlos
sobre 4.000 cadenas encontró el bug que valía la pena: un surrogate suelto se
codificaba con su propio valor, que es CESU-8, no UTF-8. Ahora sustituye
U+FFFD, como todo codificador conforme.

</details>

<details>
<summary><strong>🧱 Los widgets</strong></summary>

`createScrollable` guarda lo que comparten — cursor, scroll en dos ejes,
teclas, y una respuesta definida para el contenido que cambia debajo. El
cursor se recorta **al leerlo**, así que un filtro que encoge una tabla no
puede dejarlo fuera de rango, y la rueda mueve la ventana **sin arrastrar el
cursor**.

- **`createDataTable`** — columnas ordenables, selección por fila y por celda,
  redimensionar columnas arrastrando el borde del encabezado. El orden permuta
  un array de índices, así que las filas del caller nunca se mueven y el orden
  es estable. La **fila** seleccionada sobrevive a un reordenamiento, no la
  posición. La ventana de una tabla de 100.000 filas se renderiza en 5,7 µs.
- **`createTextArea`** — la **columna objetivo sobrevive al movimiento
  vertical**, el undo **agrupa** una ráfaga de tecleo en un paso, y el cursor
  se mueve y borra por **clúster de grafema**: un Backspace se lleva
  `👨‍👩‍👧‍👦` entero, sus once unidades.
- **`createTabs` / `createModal`** — sobre todo foco, que es la parte difícil.
  Un modal que sólo lo parece deja que Tab entre al formulario de abajo.
- **`createCommandPalette`** — filtra por **alineación**, no por distancia de
  edición. Dos errores en una consulta de dos letras matcheaban casi todo, así
  que `sf` ofrecía `Quit`.

</details>

<details>
<summary><strong>🔧 Fases 12 y 13</strong></summary>

**Un pipeline rederivaba su propio orden en cada corrida** — reconstruyendo la
lista de aristas y corriendo Kahn para llegar a la respuesta de la vez
anterior. Cacheado, e invalidado por `use`. Y un `await` sobre un valor plano
igual cuesta un microtask, así que diez etapas síncronas pagaban diez por
corrida.

```
pipeline, 3 etapas      0,683 -> 0,097 µs     7,07x
pipeline, 10 etapas     2,528 -> 0,170 µs    14,85x
pipeline, 30 etapas     7,278 -> 0,458 µs    15,89x
```

**Refinamiento de Lloyd para la paleta.** El median cut es una construcción,
no un óptimo; `medianCutPalette(img, { refine: 2 })` reasigna cada color a su
entrada más cercana y mueve cada entrada al centroide ponderado de lo que
posee. 5–8% menos de error Oklab medio, por 2,12x del tiempo — apagado por
defecto.

</details>

<details>
<summary><strong>🚫 Medido y rechazado</strong></summary>

- **Promediar la entrada de paleta en el espacio del corte.** Cortar en Oklab
  y promediar en RGB parece mal, así que se cambió y se midió: igual o un
  pelo peor. El centroide perceptual gana lo que la vuelta por sRGB y el
  redondeo a ocho bits le quitan.
- **Correr etapas independientes del pipeline en paralelo.** El DAG está ahí
  mismo, y la idea no sobrevive al contrato: una etapa transforma el valor que
  devolvió la anterior, así que dos etapas sin relación siguen siendo
  secuenciales en sus datos.

</details>

### v1.11.2 — Fases 11 a 14 mejoradas, y tres planes que el perfil rechazó

> La entrada completa, con cada medición, está en
> **[las notas de release](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.es.md)**.

<details>
<summary><strong>🎯 El ranking hacía el trabajo del candidato una vez por carácter del patrón</strong></summary>

`alignScore` plegaba caracteres a **strings** en minúscula y pedía el bonus de
una posición dentro de la matriz. Las dos cosas dependen sólo del candidato, y
la matriz tiene `m` filas — así que las dos corrían `m` veces por posición. El
plegado ahora es un número y el bonus se calcula una vez por posición, lo que
deja el bucle interno leyendo arrays tipados y haciendo aritmética.

```
fuzzySearch/20k-ranked      21.503 -> 14.706 µs     1,46x
align/score                  0,144 ->   0,080 µs    1,80x
alignPositions/rejected      7.391 ->      78 ns   95,34x
```

El último no es una optimización, es un chequeo que faltaba: `alignPositions`
asignaba cuatro matrices de `(m+1)·(n+1)` y corría la recurrencia completa
antes de descubrir que el patrón no estaba en el candidato.

Representar un carácter plegado como número sólo es correcto si dos caracteres
obtienen el mismo número exactamente cuando sus strings plegados coinciden, y
dos caracteres hacen eso sutil. **U+212A SIGNO KELVIN** baja a la `k` ASCII, así
que tiene que colisionar con `k` a propósito; **U+0130 I LATINA MAYÚSCULA CON
PUNTO** baja a `i` más un punto combinante —dos unidades— así que no debe
colisionar con `i`.

</details>

<details>
<summary><strong>⚖️ ALIGN_DEFAULTS, y lo que costó congelarlo</strong></summary>

Los pesos ahora se exportan: congelados, para que ningún caller re-ordene todo
el proceso con una asignación, y legibles, para que ajustar uno no signifique
adivinar los otros siete.

```js
import { ALIGN_DEFAULTS, alignScore } from 'ansimax';

ALIGN_DEFAULTS.camel;                                                   // 7
alignScore('un', 'userName', { ...ALIGN_DEFAULTS, camel: 40 }).score;   // 75
```

También es el centinela que pasa `fuzzySearch({ rank: true })`, y eso importó
más de lo que parece. Los pesos se fusionaban con `{ ...DEFAULTS, ...weights }`
—una asignación por candidato, veinte mil por búsqueda. Peor: congelar los
defaults hizo ese spread **4,5x más lento**, 85 ns contra 19 ns de un objeto
normal. Leer los ocho campos explícitamente conserva el congelado y evita el
camino lento.

</details>

<details>
<summary><strong>🔳 Las ocho máscaras del QR son una búsqueda, así que se puede acotar</strong></summary>

Sólo se conserva la máscara de menor puntaje, cada regla de penalización suma
una cantidad no negativa, y nada resta — así que un puntaje parcial que ya
alcanzó al mejor completo no puede bajar, y su máscara no puede ganar. Ahí se
corta. El corte es `>=`, que mantiene el empate a favor de la máscara probada
primero.

La regla 2 también pasó al frente: las reglas son una suma, así que su orden no
puede cambiar un puntaje completo, y la de bloques 2x2 es la que más aporta en
la mayoría de los símbolos — la que empuja a una máscara perdedora sobre la
cota antes. Ese reordenamiento solo llevó la v10 de 1,07x a 1,23x.

```
qr/encode-url                  229 ->    208 µs      1,10x
qr/encode-v10                  909 ->    738 µs      1,23x
qr/encode-large (1,2 kB)     4.480 ->  3.334 µs      1,34x
```

1.076 símbolos comparados módulo por módulo contra la build publicada, en los
cuatro niveles de corrección: idénticos.

</details>

<details>
<summary><strong>🧩 Los plugins pueden decir en qué orden van</strong></summary>

La fase 13 construyó `topoSort` en la v1.7.6 y le dio etapas de pipeline para
ordenar. Los plugins no tenían manera de usarlo, así que un plugin que extiende
el tema de otro dependía del orden alfabético que el escaneo produjera.

```json
{
  "name": "ansimax-plugin-neon-dark",
  "keywords": ["ansimax-plugin"],
  "ansimax": { "plugin": "./plugin.js", "after": ["ansimax-plugin-neon"] }
}
```

Una **dependencia ausente se reporta, no es fatal** — cae en el nuevo campo
`missing` del manifiesto, porque una dependencia opcional es algo real. Un
**ciclo se reporta, no se lanza**: lanzar desde un escaneo dejaría que un
paquete malo en `node_modules` tumbe un programa que nunca lo pidió.

</details>

<details>
<summary><strong>🎨 Una hoja de estilos dejó de ser una lista</strong></summary>

`resolve` probaba cada regla contra cada nodo, así que un nodo pagaba por
reglas que nombran tipos que no es, y el costo crecía con la hoja. Un navegador
no hace eso, y la razón es barata de copiar: una regla que nombra `#total` sólo
puede matchear al nodo con ese id, así que se archiva bajo el id y un nodo con
otro id nunca la mira.

Lo importante no es el factor constante, es que la curva se aplanó:

| reglas en la hoja | 1.11.1 | 1.11.2 | ratio |
|:-:|--:|--:|--:|
| 12 | 0,301 µs | 0,115 µs | 2,63x |
| 44 | 0,465 µs | 0,115 µs | 4,06x |
| 204 | 1,164 µs | 0,129 µs | 9,02x |
| 804 | 3,343 µs | 0,142 µs | 23,58x |

</details>

<details>
<summary><strong>🚫 Medido y rechazado — tres planes, uno de ellos un perfil que mentía</strong></summary>

- **Llevar la clave de partición al lado del índice en `medianCutPalette`:**
  0,96x–0,99x. `order` son 48 KB y vive en L2, así que la indirección que esto
  venía a quitar nunca fue un fallo de caché.
- **Acotar la búsqueda del vecino más cercano del mapeador de paleta:** exacta
  y asintóticamente mejor, pero el cruce está cerca de 192 entradas y una
  paleta Sixel tope en 256 — 0,59x–0,80x en los tamaños que alguien usa.
- **`adler32`:** un perfil lo puso en el **31,6%** de un deflate. Medido solo
  corre a 1.200 MB/s y es el **2,2%**. El muestreo de V8 atribuye muy mal un
  bucle numérico apretado; el chequeo es medir la función sola antes de creerle
  su porcentaje.

</details>

### v1.11.0 — Fases 13 y 14 cerradas, y springs resueltos en vez de integrados

> La entrada completa, con cada medición, está en
> **[las notas de release](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.es.md)**.

<details>
<summary><strong>🌊 El spring corría 22% rápido — y era imposible de ver</strong></summary>

Un spring es una sola ecuación diferencial, y esta librería la integraba con
un paso fijo de 1/240 s, avanzando tantos pasos como entraran en cada frame.
El intervalo de frame nunca divide al paso, así que el acumulador siempre se
pasaba — por una cantidad distinta en cada tasa:

```
fps   frame   pasos   simulado   real    velocidad
30     33ms       8    33.33ms   33ms     1.010x
60     17ms       5    20.83ms   17ms     1.225x   ← el default
120     8ms       2     8.33ms    8ms     1.042x
```

El error no era monótono en los fps, así que ningún ajuste de la config lo
habría encontrado. `springAt` es la forma cerrada en su lugar — tres regímenes
según la razón de amortiguamiento, cada uno exacto — comprobada contra
integración RK4 de la misma ecuación a `dt = 1e-5` y coincidiendo a
**2,8e-13 relativo**.

```js
import { springAt, springDuration, createSpring, springTerms } from 'ansimax';

const motion = { from: 0, to: 100, config: { stiffness: 170, damping: 26 } };

springAt(0.1, motion).position;   // 37.513   — el estado exacto a los 100 ms
springDuration(motion);           // 1278     — se sabe antes de empezar
springTerms(motion.config);       // { regime: 'under', zeta: 0.9971, ... }

// Un valor persiguiendo un objetivo que se mueve, en una sola curva continua
const offset = createSpring({ from: 0, to: 0, config: { stiffness: 210, damping: 20 } });
offset.target(40, 0);
offset.value(120);                // 25.3675  — la velocidad cruza el reapunte
```

Un frame que llega 3 ms tarde ahora se dibuja 3 ms adelante en la curva real
en vez de dos ticks extra sobre una aproximada. Esa es la diferencia entre un
tirón y un hipo.

</details>

<details>
<summary><strong>🔎 Un ranking que puede ver una abreviatura</strong></summary>

`cfg` está a distancia de edición 0 de `config.json`, de `.eslintrc.cfg` **y**
de `scaffolding.ts`, así que el orden era el que el array tuviera. Lo que las
separa es dónde caen las letras — consecutivas, al inicio de una palabra,
después de un separador, en una joroba camelCase — que es un problema de
alineación, resuelto por el programa dinámico de hueco afín de Gotoh.

```js
import { fuzzySearch, alignScore, alignPositions } from 'ansimax';

const files = ['scaffolding.ts', '.eslintrc.cfg', 'config.json', 'src/configure.ts'];

fuzzySearch('cfg', files).map((r) => r.value);
// ['.eslintrc.cfg', 'config.json', 'scaffolding.ts', 'src/configure.ts']

fuzzySearch('cfg', files, { rank: true }).map((r) => r.value);
// ['.eslintrc.cfg', 'config.json', 'src/configure.ts', 'scaffolding.ts']

alignScore('cfg', 'config.json').score;      // 51
alignScore('cfg', 'scaffolding.ts').score;   // 39
alignPositions('cfg', 'config.json');        // [0, 3, 5]  — para resaltar
```

El filtrado no cambia: un candidato se queda por distancia de edición, así que
la tolerancia a typos no se cambia por esto. Validado contra la enumeración
exhaustiva de cada forma posible de caer — **4.010 casos, cada score exacto y
cada posición óptima** — que encontró un bonus de consecutividad que nunca se
disparaba y un backtrack que devolvía una alineación válida en vez de la mejor.

</details>

<details>
<summary><strong>🔧 Devtools: qué nodos redibujaron para nada</strong></summary>

"Una escritura redibuja exactamente lo que debe" es una afirmación sobre algo
invisible. `createInspector` compara layouts sucesivos y cuenta, por nodo,
renders contra *cambios* — la brecha entre los dos es el desperdicio.

```js
import { createInspector, layoutTree, signal } from 'ansimax';

const count = signal(0);
const root = {
  layout: 'rows',
  children: [
    { id: 'header', view: () => 'Dashboard' },
    { id: 'counter', view: () => `count: ${count.get()}` },
  ],
};

const devtools = createInspector();
devtools.record(layoutTree(root, { width: 40, height: 10 }, null));
count.set(1);
const report = devtools.record(layoutTree(root, { width: 40, height: 10 }, null));

report.changedNodes.map((n) => n.path);   // ['counter']
report.wasted.map((n) => n.path);         // ['root', 'header']
console.log(devtools.render());
```

```
frame 2 · 3 nodes · 1 changed · 2 redrew the same
  root  0/2
    header  0/2
●   counter  1/2
```

Observa en vez de instrumentar: sin hooks en `signal`, nada que cambie lo que
mide. "Cambió" significa que cambió el texto propio del nodo, no su tamaño —
`count: 0` y `count: 1` miden lo mismo, y un chequeo sólo de tamaño se habría
perdido cada dígito.

</details>

<details>
<summary><strong>🎨 Estilos con scope y la cascada del navegador</strong></summary>

```js
import { createStyleSheet } from 'ansimax';

const sheet = createStyleSheet({
  '*': { color: '#cdd6f4' },       // cada nodo
  heading: { bold: true },          // un tipo
  '.muted': { dim: true },          // una clase
  '#total': { color: '#a6e3a1' },   // un nodo
  'row:focus': { inverse: true },   // un estado
});

sheet.resolve({ type: 'heading' });
// { color: '#cdd6f4', bold: true }

sheet.resolve({ type: 'heading', id: 'total', classes: ['muted'] });
// { color: '#a6e3a1', bold: true, dim: true }   — el id gana el color

sheet.explain({ type: 'heading', id: 'total' });
// ['*', 'heading', '#total']   — para cuando la cascada sorprende
```

`id` sobre clase sobre tipo sobre `*`, y el empate a la regla declarada
última. `color`, `bg` y `dim` heredan; `bold`, `italic` y `underline` no,
porque un panel en negrita no debería poner en negrita cada etiqueta adentro.

</details>

<details>
<summary><strong>🧩 Descubrimiento de plugins, y ⚡ un compresor 2x más rápido</strong></summary>

`discoverPlugins` encuentra los paquetes instalados que se declaran, lee qué
aportan, y dice cuáles no sirven y por qué. **El descubrimiento lee; no
ejecuta** — `loadPlugin` es una llamada aparte y deliberada, porque una función
que escanea `node_modules` y corre lo que encuentra es un riesgo de cadena de
suministro disfrazado de comodidad. El filesystem se inyecta, así que funciona
sobre cualquier cosa que pueda listar nombres y devolver texto.

El cuello del compresor no estaba donde decían las notas. Un perfil puso LZ77
en 11% y el planner de bloques en 13%, mientras que `bytes.push` y la
conversión final `new Uint8Array(array)` sumaban cerca del **29% con el
recolector incluido**. El sink ahora es un array tipado que crece, y los
códigos Huffman se guardan con los bits invertidos así un código de nueve bits
es una llamada en vez de nueve:

```
deflate/scanlines-48k   1321 → 744 µs   1.78x
deflate/text-18k         550 → 255 µs   2.16x
deflate/level-9         1561 → 685 µs   2.28x
```

**Byte-idéntico en 6.419 streams** contra el 1.10.4 publicado, y cada uno
aceptado por `node:zlib`.

</details>

4.767 tests verdes en 58 suites, 100% de statements, functions y lines,
`biome ci` con cero warnings.

## 🤝 Contribuir

¡Las contribuciones son bienvenidas! Áreas donde la ayuda es especialmente apreciada:

- Nuevos presets de animación (easings, física spring)
- Fuentes ASCII adicionales (parser de figlet `.flf`)
- Entradas en la base de capacidades de terminal
- Traducciones (fr, de, ja, ...)
- Apps de ejemplo del mundo real
- Implementaciones de charts (Fase 10)

Por favor lee [CONTRIBUTING.md](.github/CONTRIBUTING.md) para las guías.

---

## 🐛 Reportar issues

¿Encontraste un bug? ¿Tienes una sugerencia? [Abre un issue](https://github.com/Brashkie/ansimax/issues/new).

Para divulgaciones de seguridad, envía un email a [security@brashkie.dev](mailto:security@brashkie.dev) en lugar de abrir un issue público.

---

## ⭐ Apoyo

Si Ansimax te ahorra tiempo, por favor dale estrella al repo en [GitHub](https://github.com/Brashkie/ansimax) — ayuda al proyecto a crecer y acelera el roadmap.

---

## 👨‍💻 Autor

**Brashkie** · [@Brashkie](https://github.com/Brashkie)

---

## 🎬 Showcase completo

<div align="center">

<img src="media/all-ansimax.gif" alt="Showcase completo de Ansimax — todo en acción" width="720"/>

_Todas las funciones en acción — typewriter, gradientes, banners ASCII, árboles, tablas, spinners, temas y pixel art_

</div>

---

## 📜 Licencia

[Apache License 2.0](LICENSE) © 2026 Brashkie

Ansimax está licenciada bajo **Apache License, Version 2.0** — una licencia permisiva que permite uso comercial, modificación, distribución, e incluye un grant explícito de patentes. Ver el archivo [LICENSE](LICENSE) para el texto completo.

---

**Keywords:** cli, terminal, ansi, colors, gradients, animation, spinner, ascii, ascii-art, pixel-art, progress-bar, loader, components, table, banner, theme, tree, trees, tui, typescript, nodejs, zero-dependencies, chalk, ora, boxen, figlet, inquirer

---

<div align="center">

**Construido con ❤️ y TypeScript**

Si Ansimax te ayuda a hacer mejores CLIs, ¡dale ⭐ en [GitHub](https://github.com/Brashkie/ansimax)!

</div>

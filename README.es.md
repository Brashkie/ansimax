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
<td align="center"><strong>514</strong><br/><sub>exports</sub></td>
<td align="center"><strong>5.599</strong><br/><sub>tests</sub></td>
<td align="center"><strong>48</strong><br/><sub>widgets</sub></td>
<td align="center"><strong>100%</strong><br/><sub>stmts · fns · lines</sub></td>
<td align="center"><strong>TS</strong><br/><sub>strict, ESM + CJS</sub></td>
<td align="center"><strong>≥18</strong><br/><sub>Node</sub></td>
</tr>
</table>

[English](README.md) · **Español**

</div>

---

<div align="center">

<img src="media/tui-trailer.gif" alt="Anime, videojuegos y paisajes corriendo en una terminal" width="860"/>

<sub>Todo lo de arriba es texto en una terminal, dibujado con ansimax. [Video](media/tui-trailer.mp4) · [jugarlos](docs/arcade.es.md)</sub>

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

## 🎌 Anime, en una terminal

Dibujado y animado con ansimax, cuadro por cuadro. Sin archivos de imagen: ocho píxeles
comparten cada carácter, y lo que ves es texto.

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>Despertar</strong><br/><img src="media/tui-awakening.gif" alt="Despertar" width="420"/></td>
<td align="center" width="50%" valign="top"><strong>Duelo</strong><br/><img src="media/tui-duel.gif" alt="Duelo" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Hechizo</strong><br/><img src="media/tui-spell.gif" alt="Hechizo" width="420"/></td>
<td align="center" width="50%" valign="top"><strong>Verano</strong><br/><img src="media/tui-summer.gif" alt="Verano" width="420"/></td>
</tr>
</table>

Y letras que se mueven, de las que tiene cualquier teclado:

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>En tinta</strong><br/><img src="media/tui-inked.gif" alt="En tinta" width="420"/></td>
<td align="center" width="50%" valign="top"><strong>Anillo</strong><br/><img src="media/tui-ring.gif" alt="Anillo" width="420"/></td>
</tr>
</table>

Tus propias animaciones también se reproducen. Cualquier GIF, PNG, JPEG o video:

```bash
node node_modules/ansimax/examples/arcade/play.mjs gato.gif             # PNG, JPEG o GIF
node node_modules/ansimax/examples/arcade/play.mjs foto.png ascii
node node_modules/ansimax/examples/arcade/play.mjs video.mp4 ascii        # cualquier video, si tienes ffmpeg
```

Todas, y cómo están hechas: **[docs/arcade.es.md](docs/arcade.es.md)**.

---

## 🕹️ Videojuegos, paisajes y efectos

Medio carácter es un píxel, así que una terminal es una pantalla. Con el paquete vienen
cinco juegos para jugar, cuatro paisajes y seis efectos:

```bash
node node_modules/ansimax/examples/arcade/index.mjs
```

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>Carrera de llamas</strong><br/><img src="media/tui-llama.gif" alt="Carrera de llamas" width="420"/></td>
<td align="center" width="50%" valign="top"><strong>Laberinto</strong><br/><img src="media/tui-maze.gif" alt="Laberinto" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Ladrillos</strong><br/><img src="media/tui-bricks.gif" alt="Ladrillos" width="420"/></td>
<td align="center" width="50%" valign="top"><strong>Andes</strong><br/><img src="media/tui-andes.gif" alt="Andes" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Ciudad con lluvia</strong><br/><img src="media/tui-city.gif" alt="Ciudad con lluvia" width="420"/></td>
<td align="center" width="50%" valign="top"><strong>Planeta</strong><br/><img src="media/tui-planet.gif" alt="Planeta" width="420"/></td>
</tr>
</table>

Un stage es un widget: va en una caja, junto a una tabla o debajo de un menú. Esto es un
programa completo:

```js
import { createApp, createStage } from 'ansimax';

const ball = createStage({
  draw(pixels, time) {
    const { width, height } = pixels;
    pixels.clear(0x101020);
    const x = width / 2 + Math.cos(time * 2) * width * 0.3;
    const y = height - 5 - Math.abs(Math.sin(time * 3)) * height * 0.6;
    pixels.disc(x, height - 2, 5, 0x000000, 0.4);      // su sombra
    pixels.disc(x, y, 4, 0xffcc33);
  },
});

await createApp({ root: ball.spec }).done;             // Ctrl+C
```

Todos, sus teclas, y cómo escribir un juego: **[docs/arcade.es.md](docs/arcade.es.md)**.

---

## 🧩 Aplicaciones y widgets

<div align="center">

<img src="media/tui-dashboard.gif" alt="Un panel corriendo en la terminal: gráficos en vivo, una tabla, una paleta de comandos y cuatro temas" width="860"/>

<sub>Todo lo de arriba es texto en una terminal. [Video](media/tui-dashboard.mp4) · [su código](examples/gallery/scenes.mjs)</sub>

</div>

Un widget es un objeto con un `spec`. Pon el `spec` en el árbol y recibe teclas,
clics, la rueda y el foco; llama a un método y se vuelve a dibujar. Un tema es
una palabra.

```js
import { createApp, createDirectoryTree, createTextArea, createTitleBar } from 'ansimax';

const files = createDirectoryTree({ path: '.' });
const editor = createTextArea({ language: 'ts', lineNumbers: true });

const app = createApp({
  styles: 'dracula',
  mouse: true,
  root: {
    layout: 'rows',
    children: [
      createTitleBar({ title: 'code' }).spec,
      {
        layout: 'columns',
        height: '1fr',
        children: [
          { width: 30, border: 'rounded', title: 'archivos', children: [files.spec] },
          { width: '1fr', border: 'rounded', title: 'editor', children: [editor.spec] },
        ],
      },
    ],
  },
});
await app.done;
```

<table>
<tr>
<td align="center" width="50%"><strong>Botones y tooltips</strong><br/><img src="media/tui-buttons.png" alt="Botones y tooltips" width="420"/></td>
<td align="center" width="50%"><strong>Carpetas</strong><br/><img src="media/tui-directory.png" alt="Carpetas" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>Tablas de datos</strong><br/><img src="media/tui-table.png" alt="Tablas de datos" width="420"/></td>
<td align="center" width="50%"><strong>Campos y validación</strong><br/><img src="media/tui-inputs.png" alt="Campos y validación" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>Listas de lo que sea</strong><br/><img src="media/tui-lists.png" alt="Listas de lo que sea" width="420"/></td>
<td align="center" width="50%"><strong>Editor con 14 lenguajes</strong><br/><img src="media/tui-editor.png" alt="Editor con 14 lenguajes" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>Opciones</strong><br/><img src="media/tui-controls.png" alt="Opciones" width="420"/></td>
<td align="center" width="50%"><strong>Calendario</strong><br/><img src="media/tui-calendar.png" alt="Calendario" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>Diferencias</strong><br/><img src="media/tui-diff.png" alt="Diferencias" width="420"/></td>
<td align="center" width="50%"><strong>Bytes</strong><br/><img src="media/tui-hex.png" alt="Bytes" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>JSON</strong><br/><img src="media/tui-json.png" alt="JSON" width="420"/></td>
<td align="center" width="50%"><strong>Menús, pestañas, diálogos</strong><br/><img src="media/tui-overlays.png" alt="Menús, pestañas, diálogos" width="420"/></td>
</tr>
</table>

<table>
<tr>
<td align="center" width="50%"><strong>Alguien que habla, y respuestas para elegir</strong><br/><img src="media/tui-story.gif" alt="Alguien que habla, y respuestas para elegir" width="420"/></td>
<td align="center" width="50%"><strong>Imágenes y GIF, de cuatro formas</strong><br/><img src="media/tui-picture.gif" alt="Imágenes y GIF, de cuatro formas" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>Títulos con efectos</strong><br/><img src="media/tui-banners.gif" alt="Títulos con efectos" width="420"/></td>
<td align="center" width="50%"><strong>Tarjetas de columna en columna</strong><br/><img src="media/tui-kanban.gif" alt="Tarjetas de columna en columna" width="420"/></td>
</tr>
</table>

<div align="center">

<img src="media/tui-activity.gif" alt="Un año de commits" width="860"/>

</div>

<table>
<tr>
<td align="center" width="50%"><strong>Columnas y filas que se quedan</strong><br/><img src="media/tui-pinned.gif" alt="Columnas y filas que se quedan" width="420"/></td>
<td align="center" width="50%"><strong>Pestañas con widgets dentro</strong><br/><img src="media/tui-tabs.gif" alt="Pestañas con widgets dentro" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>Documentos enlazados entre sí</strong><br/><img src="media/tui-documents.gif" alt="Documentos enlazados entre sí" width="420"/></td>
<td align="center" width="50%"><strong>Escribiendo código</strong><br/><img src="media/tui-editor.gif" alt="Escribiendo código" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>Llenando un formulario</strong><br/><img src="media/tui-forms.gif" alt="Llenando un formulario" width="420"/></td>
<td align="center" width="50%"><strong>Una pantalla, seis temas</strong><br/><img src="media/tui-theming.gif" alt="Una pantalla, seis temas" width="420"/></td>
</tr>
</table>

Cada widget, con su código: **[docs/widgets.es.md](docs/widgets.es.md)**. Para probarlos en
tu terminal, con el ratón:

```bash
node node_modules/ansimax/examples/gallery/index.mjs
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
| **Resaltado de sintaxis (14 lenguajes)** | — | — | — | — | — | — | — | — | ✅ (v1.4.5) |
| **Pixel art + canvas + sprites** | — | — | — | — | — | — | — | — | ✅ |
| **Sistema de temas + aislamiento por instancia** | — | — | — | — | — | — | — | — | ✅ |
| `AbortSignal` en todas partes | — | — | parcial | — | — | — | parcial | — | ✅ |
| Soporte `NO_COLOR` | ✅ | parcial | parcial | — | — | — | — | — | ✅ |
| Códigos de error estables (`ANSIMAX_*`) | — | — | — | — | — | — | — | — | ✅ |
| TypeScript-first (strict mode) | parcial | parcial | ✅ | parcial | parcial | ✅ | parcial | parcial | ✅ |
| **Cero dependencias en runtime** | ✅ | — | — | — | — | — | — | — | ✅ |
| Export dual ESM + CJS | parcial | parcial | ✅ | ✅ | parcial | ✅ | parcial | parcial | ✅ |
| **Cobertura de tests** | ~95% | parcial | parcial | parcial | parcial | parcial | parcial | parcial | **100% (5.599 tests)** |

> La comparación refleja lo que cada librería soporta oficialmente al momento de escribir esto. Algunas librerías pueden combinarse para acercarse al conjunto de features de ansimax, pero al costo de tamaño de bundle, bugs de version-skew, y APIs inconsistentes.

### Frente a los frameworks TUI

Para una aplicación de pantalla completa, estos son los frameworks a los que uno
recurre:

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
| Widgets incluidos | **48** | ✅ | vía paquetes | un conjunto básico |
| Temas para todos los widgets | ✅ (v1.14.1) | ✅ | — | — |
| Resaltado de sintaxis en el editor | ✅ (v1.14.1) | ✅ | — | vía crates |
| Visores de diff, hex y JSON | ✅ (v1.14.1) | parcial | — | vía crates |
| Protocolos de imagen (Sixel, Kitty, iTerm2) | ✅ | parcial | — | vía crates |
| Códecs propios PNG / JPEG / DEFLATE / QR | ✅ | — | — | — |
| Charts, canvas Braille, sparklines | ✅ | parcial | vía paquetes | ✅ |
| Prompts, formularios, wizards | ✅ | ✅ | vía paquetes | — |
| Sistema de plugins con orden de dependencias | ✅ | — | — | — |

Donde ansimax va adelante es por debajo: cero dependencias, un solver de
restricciones, un renderer que manda los menos bytes entre dos cuadros, y un
stack de códecs escrito desde los formatos en vez de envuelto de otro lado.

---

## 📖 Documentación

| | |
|---|---|
| **[Widgets](docs/widgets.es.md)** | Cada widget con su imagen y su código |
| **[Anime, videojuegos, paisajes y letras](docs/arcade.es.md)** | Veintitrés escenas, cómo jugarlas, y cómo dibujar las tuyas |
| **[Galería](docs/gallery.es.md)** | Todo lo demás, característica por característica, con un ejemplo ejecutable |
| **[Ejemplos](docs/examples.es.md)** | Programas para correr, y fragmentos por módulo en TypeScript, ESM y CommonJS |
| **[Configuración y errores](docs/reference.es.md)** | Opciones globales, y cada código `ANSIMAX_*` |
| **[Arquitectura](docs/architecture.es.md)** | Los módulos, y los paquetes planeados alrededor |
| **[Desarrollo](docs/development.es.md)** | Tests, benchmarks, releases, y cómo se hacen las imágenes |
| **[Notas de versión](docs/release-notes.es.md)** · **[Roadmap](docs/roadmap.es.md)** | Qué llegó en cada versión, y en cada fase |

Cada bloque de código de ahí se ejecuta antes de cada release, así que se puede
copiar sin miedo.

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
| ✅ | **18** | Renderer de celdas, grids y un piloto para tests | 16/16 |

**La fase 18, ampliada en la v1.15.1** — el renderer rehecho sobre celdas, layout en
dos ejes, temas para aplicaciones enteras, 48 widgets que funcionan con solo
estar en el árbol, y `createPilot` para probar una aplicación.

**La fase 16 es un proyecto aparte, no una release de este paquete.** AXB es
un artefacto binario compilado —compacto, comprimido y no pensado para que lo
lea una persona— así que el compilador que lo emite no tiene por qué ser
TypeScript. Lo que vive en
este repositorio es la *especificación*: el formato, las tablas de IDs y las
garantías, para que lo que escriba AXB y lo que lo lea coincidan sin
compartir una línea de código.

Cada ítem, con lo que abarca y la versión en que salió, está en
**[el roadmap completo](docs/roadmap.es.md)**.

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
**[docs/architecture.es.md](docs/architecture.es.md)**.

## 📝 Changelog

Abajo va el release más reciente. Todos los anteriores, con los ejemplos que
vinieron con cada uno, están en **[las notas de release](docs/release-notes.es.md)**; el
historial escueto está en **[CHANGELOG.md](CHANGELOG.md)**.

### v1.15.1 — Anime, letras que se mueven, y cinco widgets nuevos

- **`createImage`** muestra un PNG, un JPEG o un GIF animado, tan grande como haya sitio.
- **`createBanner`** es un título con un efecto: fuego, glitch, lluvia, onda y cuatro más.
- **`createDialogue`** es alguien que habla, letra por letra, con respuestas para elegir.
- **`createKanban`** tiene tarjetas que pasan de columna en columna, con teclado o ratón.
- **`createActivity`** es un año de días, más oscuro donde hubo más.
- **`createStage`** dibuja en cuatro modos, ocho píxeles por carácter, con formas suaves.
- **`decodeGIF`** lee GIF animados, escrito desde el formato.
- **Arreglado:** la última letra de un `gradient` salía con su primer color, y
  `loader.tasks` borraba cada tarea que terminaba.
- **Todas las imágenes de las guías son nuevas**, y las hace un script.

## 🤝 Contribuir

¡Las contribuciones son bienvenidas! Áreas donde la ayuda es especialmente apreciada:

- Nuevos presets de animación (easings, física spring)
- Fuentes ASCII adicionales (parser de figlet `.flf`)
- Entradas en la base de capacidades de terminal
- Traducciones (fr, de, ja, ...)
- Apps de ejemplo del mundo real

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

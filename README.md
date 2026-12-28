<div align="center">

<img src="media/ansimax.png" alt="Ansimax logo" width="380"/>

### Everything a terminal can draw, written from scratch

_Colour · gradients · ASCII art · layout · charts · images · prompts · a reactive TUI_

[![npm](https://img.shields.io/npm/v/ansimax.svg?style=flat-square&color=cb3837&label=npm)](https://www.npmjs.com/package/ansimax)
[![Downloads](https://img.shields.io/npm/dm/ansimax.svg?style=flat-square&color=cb3837&label=downloads)](https://www.npmjs.com/package/ansimax)
[![CI](https://img.shields.io/github/actions/workflow/status/Brashkie/ansimax/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/Brashkie/ansimax/actions/workflows/ci.yml)
[![Provenance](https://img.shields.io/badge/npm-provenance%20signed-2ea44f.svg?style=flat-square)](https://docs.npmjs.com/trusted-publishers/)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg?style=flat-square)](LICENSE)

<table align="center">
<tr>
<td align="center"><strong>0</strong><br/><sub>runtime deps</sub></td>
<td align="center"><strong>514</strong><br/><sub>exports</sub></td>
<td align="center"><strong>5,599</strong><br/><sub>tests</sub></td>
<td align="center"><strong>48</strong><br/><sub>widgets</sub></td>
<td align="center"><strong>100%</strong><br/><sub>stmts · fns · lines</sub></td>
<td align="center"><strong>TS</strong><br/><sub>strict, ESM + CJS</sub></td>
<td align="center"><strong>≥18</strong><br/><sub>Node</sub></td>
</tr>
</table>

**English** · [Español](README.es.md)

</div>

---

<div align="center">

<img src="media/tui-trailer.gif" alt="Anime, games and landscapes running in a terminal" width="860"/>

<sub>Everything above is text in a terminal, drawn with ansimax. [Video](media/tui-trailer.mp4) · [play them](docs/arcade.md)</sub>

</div>

---

## 🌟 What is Ansimax?

Ansimax is a **batteries-included rendering library** for building beautiful terminal UIs in Node.js. One package replaces a stack of 8+ dependencies — colors, gradients, ASCII art, spinners, progress bars, tables, menus, trees, themes, pixel art — combined into a single coherent TypeScript API with **zero runtime dependencies**.

```bash
npm install ansimax
```

```js
import { color, gradient, ascii, loader, sleep } from 'ansimax';

console.log(ascii.banner('hello', {
  colorFn: (t) => gradient(t, ['#ff79c6', '#bd93f9', '#8be9fd']),
}));

const stop = loader.spin('Building project', { color: '#bd93f9' });
await sleep(1500);
stop('Build complete', true);
```

---

## 💡 Why Ansimax?

| Without Ansimax | With Ansimax |
|---|---|
| Install 8+ packages: `chalk`, `gradient-string`, `figlet`, `ora`, `cli-progress`, `cli-table3`, `boxen`, `inquirer` | One install: `ansimax` |
| Mix incompatible APIs, different paradigms, conflicting types | Consistent functional API, single source of truth |
| No coherent theme system across packages | Built-in themes (Dracula, Nord, Matrix, Cyberpunk, +5) |
| Manual cursor cleanup, no crash safety | Reference-counted cursor + crash handlers built in |
| No `AbortSignal` support in most CLI libs | Every animation, loader, and prompt is abortable |
| Each lib brings its own runtime fallback logic | Unified `NO_COLOR` / `FORCE_COLOR` / TTY detection |
| No memory bounds on color caches | Bounded LRU caches everywhere (no leaks under load) |

---

## 📦 Installation

```bash
npm install ansimax
# or
pnpm add ansimax
# or
yarn add ansimax
```

**Requirements:** Node.js ≥ 18. ESM and CJS both supported. Examples published with the package — see [`/examples`](./examples).

---

## 🚀 Quick Start

```js
import { configure, color, themes, gradient } from 'ansimax';

// Global configuration
configure({ theme: 'dracula', animationSpeed: 'normal' });

// Basic styling
console.log(color.red('error'));
console.log(color.bold(color.cyan('important')));

// Multi-stop gradient
console.log(gradient('rainbow text', [
  '#ff5555', '#ffaa00', '#ffff00',
  '#00ff00', '#0099ff', '#cc44ff',
]));

// Switch theme — fires subscribers
themes.use('cyberpunk');
console.log(themes.primary('cyberpunk primary'));
```

---

## 🎌 Anime, in a terminal

Drawn and animated with ansimax, a frame at a time. No image files: eight pixels share each
character, and what you see is text.

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>Awakening</strong><br/><img src="media/tui-awakening.gif" alt="Awakening" width="420"/></td>
<td align="center" width="50%" valign="top"><strong>Duel</strong><br/><img src="media/tui-duel.gif" alt="Duel" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Spell</strong><br/><img src="media/tui-spell.gif" alt="Spell" width="420"/></td>
<td align="center" width="50%" valign="top"><strong>Summer</strong><br/><img src="media/tui-summer.gif" alt="Summer" width="420"/></td>
</tr>
</table>

And letters that move, of the kind any keyboard has:

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>Inked</strong><br/><img src="media/tui-inked.gif" alt="Inked" width="420"/></td>
<td align="center" width="50%" valign="top"><strong>Ring</strong><br/><img src="media/tui-ring.gif" alt="Ring" width="420"/></td>
</tr>
</table>

Your own animations play too. Any GIF, PNG, JPEG or video:

```bash
node node_modules/ansimax/examples/arcade/play.mjs cat.gif             # PNG, JPEG or GIF
node node_modules/ansimax/examples/arcade/play.mjs photo.png ascii
node node_modules/ansimax/examples/arcade/play.mjs film.mp4 ascii         # any video, if ffmpeg is installed
```

All of them, and how they are made: **[docs/arcade.md](docs/arcade.md)**.

---

## 🕹️ Games, landscapes and effects

Half a character is a pixel, so a terminal is a screen. Five games to play, four
landscapes and six effects come with the package:

```bash
node node_modules/ansimax/examples/arcade/index.mjs
```

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>Llama run</strong><br/><img src="media/tui-llama.gif" alt="Llama run" width="420"/></td>
<td align="center" width="50%" valign="top"><strong>Maze</strong><br/><img src="media/tui-maze.gif" alt="Maze" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Bricks</strong><br/><img src="media/tui-bricks.gif" alt="Bricks" width="420"/></td>
<td align="center" width="50%" valign="top"><strong>Andes</strong><br/><img src="media/tui-andes.gif" alt="Andes" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>City in the rain</strong><br/><img src="media/tui-city.gif" alt="City in the rain" width="420"/></td>
<td align="center" width="50%" valign="top"><strong>Planet</strong><br/><img src="media/tui-planet.gif" alt="Planet" width="420"/></td>
</tr>
</table>

A stage is a widget: it goes in a box, next to a table or under a menu. This is a whole
program:

```js
import { createApp, createStage } from 'ansimax';

const ball = createStage({
  draw(pixels, time) {
    const { width, height } = pixels;
    pixels.clear(0x101020);
    const x = width / 2 + Math.cos(time * 2) * width * 0.3;
    const y = height - 5 - Math.abs(Math.sin(time * 3)) * height * 0.6;
    pixels.disc(x, height - 2, 5, 0x000000, 0.4);      // its shadow
    pixels.disc(x, y, 4, 0xffcc33);
  },
});

await createApp({ root: ball.spec }).done;             // Ctrl+C
```

All of them, their keys, and how to write a game: **[docs/arcade.md](docs/arcade.md)**.

---

## 🧩 Applications and widgets

<div align="center">

<img src="media/tui-dashboard.gif" alt="A dashboard running in the terminal: live charts, a table, a command palette and four themes" width="860"/>

<sub>Everything above is text in a terminal. [Video](media/tui-dashboard.mp4) · [its code](examples/gallery/scenes.mjs)</sub>

</div>

A widget is an object with a `spec`. Put the `spec` in the tree and it takes keys,
clicks, the wheel and the focus; call a method and it draws itself again. A theme
is one word.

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
          { width: 30, border: 'rounded', title: 'files', children: [files.spec] },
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
<td align="center" width="50%"><strong>Buttons and tooltips</strong><br/><img src="media/tui-buttons.png" alt="Buttons and tooltips" width="420"/></td>
<td align="center" width="50%"><strong>Folders</strong><br/><img src="media/tui-directory.png" alt="Folders" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>Data tables</strong><br/><img src="media/tui-table.png" alt="Data tables" width="420"/></td>
<td align="center" width="50%"><strong>Fields and validation</strong><br/><img src="media/tui-inputs.png" alt="Fields and validation" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>Lists of anything</strong><br/><img src="media/tui-lists.png" alt="Lists of anything" width="420"/></td>
<td align="center" width="50%"><strong>Editor with 14 languages</strong><br/><img src="media/tui-editor.png" alt="Editor with 14 languages" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>Choices</strong><br/><img src="media/tui-controls.png" alt="Choices" width="420"/></td>
<td align="center" width="50%"><strong>Calendar</strong><br/><img src="media/tui-calendar.png" alt="Calendar" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>Differences</strong><br/><img src="media/tui-diff.png" alt="Differences" width="420"/></td>
<td align="center" width="50%"><strong>Bytes</strong><br/><img src="media/tui-hex.png" alt="Bytes" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>JSON</strong><br/><img src="media/tui-json.png" alt="JSON" width="420"/></td>
<td align="center" width="50%"><strong>Menus, tabs, dialogs</strong><br/><img src="media/tui-overlays.png" alt="Menus, tabs, dialogs" width="420"/></td>
</tr>
</table>

<table>
<tr>
<td align="center" width="50%"><strong>Somebody who talks, and answers to choose</strong><br/><img src="media/tui-story.gif" alt="Somebody who talks, and answers to choose" width="420"/></td>
<td align="center" width="50%"><strong>Pictures and GIFs, four ways</strong><br/><img src="media/tui-picture.gif" alt="Pictures and GIFs, four ways" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>Titles with effects</strong><br/><img src="media/tui-banners.gif" alt="Titles with effects" width="420"/></td>
<td align="center" width="50%"><strong>Cards from column to column</strong><br/><img src="media/tui-kanban.gif" alt="Cards from column to column" width="420"/></td>
</tr>
</table>

<div align="center">

<img src="media/tui-activity.gif" alt="A year of commits" width="860"/>

</div>

<table>
<tr>
<td align="center" width="50%"><strong>Columns and rows that stay</strong><br/><img src="media/tui-pinned.gif" alt="Columns and rows that stay" width="420"/></td>
<td align="center" width="50%"><strong>Tabs that hold widgets</strong><br/><img src="media/tui-tabs.gif" alt="Tabs that hold widgets" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>Documents that link to each other</strong><br/><img src="media/tui-documents.gif" alt="Documents that link to each other" width="420"/></td>
<td align="center" width="50%"><strong>Writing code</strong><br/><img src="media/tui-editor.gif" alt="Writing code" width="420"/></td>
</tr>
<tr>
<td align="center" width="50%"><strong>Filling in a form</strong><br/><img src="media/tui-forms.gif" alt="Filling in a form" width="420"/></td>
<td align="center" width="50%"><strong>One screen, six themes</strong><br/><img src="media/tui-theming.gif" alt="One screen, six themes" width="420"/></td>
</tr>
</table>

Every widget, with its code: **[docs/widgets.md](docs/widgets.md)**. To try them in
your terminal, with the mouse:

```bash
node node_modules/ansimax/examples/gallery/index.mjs
```

---

## ✨ Features

Grouped by what you reach for. Everything here is in the one package, with no
runtime dependencies behind any of it.

<table>
<tr><td width="33%" valign="top">

**Drawing**
colour · gradients · ASCII art
boxes · tables · trees · panels
markdown · syntax highlighting

</td><td width="33%" valign="top">

**Motion**
31 easings · springs · tweens
spinners · progress · tasks
frame playback · diff rendering

</td><td width="33%" valign="top">

**Data & media**
charts with axes · images
PNG/JPEG/Sixel · QR · barcodes
DEFLATE · Reed–Solomon

</td></tr>
<tr><td valign="top">

**Interaction**
text, password, number prompts
dates · file picker · forms
wizards · fuzzy autocomplete

</td><td valign="top">

**Applications**
reactive TUI · signals · router
event bus · constraint layout
devtools · scoped styles

</td><td valign="top">

**Underneath**
capability detection · keymaps
virtual buffer · scroll detection
plugins · pipelines

</td></tr>
</table>

<details>
<summary><strong>Colour, gradients and ASCII art</strong></summary>

- 🎨 **Colours** — truecolor / 256 / basic with adaptive fallback, `NO_COLOR` / `FORCE_COLOR` / TTY detection, a bounded LRU keyed by packed RGB
- 🌈 **Gradients** — multi-stop linear, radial, diagonal, conic, arbitrary-angle; 16 named presets; interpolation in `rgb` / `hsl` / `oklab`; Catmull-Rom splines so colour velocity has no jumps at a stop; Bayer 4×4 and 8×8 dithering
- 🔠 **ASCII art** — block fonts, figlet `.flf` parsing, 6 border styles, dividers, logos, a custom font registry, and a stream API
- 🖼️ **Pixel art** — sprites, alpha blending, a dirty-rectangle canvas, braille mode at 2×4 sub-pixels
- 🎨 **Themes** — 8 built-ins (Dracula, Nord, Monokai, Cyberpunk, Pastel, Matrix, Ocean, Sunset), per-instance isolation, `onChange` listeners

</details>

<details>
<summary><strong>Layout and components</strong></summary>

- 🧱 **Components** — tables with ANSI-aware widths and multi-line cells, badges, status lines, sections, columns, timelines, interactive menus
- 🌳 **Trees** — builder and plain-data APIs, 4 styles, per-node colours and icons, max-depth, cycle detection, walk/find/map/filter
- 📐 **Panels and grid** — `hsplit` / `vsplit` with alignment and nesting, CSS-Grid `colSpan` / `rowSpan` / template areas, flexbox-style flow, minimum-raggedness word wrap
- 📏 **Constraint layout** — `createSolver` is Cassowary's incremental simplex with required / strong / medium / weak strengths; `edit` + `suggest` make a resize a few pivots; `solveSizes` is the one-call shortcut for a strip of panels
- 📝 **Markdown and JSON** — headings, nested lists, task lists, code blocks, tables, footnotes, reference links, a theme registry; coloured depth-limited circular-safe JSON/YAML

</details>

<details>
<summary><strong>Charts</strong></summary>

- 📊 **Ten chart types** — bars (grouped, stacked, vertical, horizontal), Braille line charts with Xiaolin Wu anti-aliasing, areas, heatmaps, pies and donuts, scatter on a 2×4 Braille canvas, box plots, candlesticks, rolling streaming windows, and a grid composer
- 📐 **Axes whose numbers are chosen** — `axisTicks` is Talbot, Lin & Hanrahan's extended Wilkinson algorithm, so a series topping out at 82 is labelled `0 20 40 60 80`; gridlines pass behind the data and keep its colours
- ⚡ **Sparklines and inline bars** — one-line visuals for a status bar or a log line

</details>

<details>
<summary><strong>Motion</strong></summary>

- 🎞️ **Animations** — typewriter, fade, slide, pulse, wave, glitch, reveal, frame morph; all `AbortSignal`-aware with a `reducedMotion` mode
- 🌊 **Springs, solved rather than stepped** — `springAt` is the closed form of the damped oscillator, so motion is exact, frame-rate independent and answerable: `springDuration` says how long before it starts, and `createSpring` retargets mid-flight carrying the velocity across
- 📈 **Tweens** — 31 easings including cubic-bezier by Newton–Raphson, Catmull-Rom keyframe splines, and a `sequence` / `parallel` / `stagger` / `delay` composition DSL
- ⏳ **Loaders** — 11 spinner styles, animated bars, hierarchical and parallel task runners, countdowns, throughput meters, ETA by least-squares regression

</details>

<details>
<summary><strong>Prompts and input</strong></summary>

- 🧾 **Prompts** — text with fuzzy autocomplete and history, password with a strength meter, number, confirm, a calendar with calendar-aware arithmetic, an injectable file picker, multi-field forms and wizards that step backwards correctly
- 🔎 **Fuzzy matching** — Myers bit-parallel Levenshtein for typo tolerance, plus Gotoh affine-gap alignment for ranking, so `cfg` finds `config.json` rather than tying with everything that contains those letters
- ⌨️ **Input** — key and mouse parsing, lossless stdin chunk tokenizing, keymaps with canonical deduplication
- 🛡️ **Never takes over your program** — no `process.exit`, I/O injected, and with no TTY each prompt resolves its default instead of hanging

</details>

<details>
<summary><strong>Applications</strong></summary>

- 🧬 **Reactive TUI** — `createApp` over a component tree; `signal` / `computed` / `effect` discover dependencies by watching reads, so a write redraws exactly what it should
- 📡 **Event bus and router** — publish/subscribe for what a tree cannot route, and `:param` / `*catch-all` routing ranked by specificity with history and guards
- 🔧 **Devtools** — `createInspector` shows which nodes re-rendered and which redrew the same thing, which is where a stray `signal.get()` shows up
- 🎨 **Scoped styles** — a stylesheet with the browser cascade: `id` over class over type over `*`, state variants, and only the properties that should inherit
- 🧩 **Plugins** — namespaced validated contribution registries, discovery of installed plugin packages, `applyPlugin` with an `remove()` that unwinds it

</details>

<details>
<summary><strong>Images, codecs and the terminal itself</strong></summary>

- 🖼️ **Images** — `renderImageAuto` picks half-blocks or ASCII by capability; PNG decode across every non-animated form and JPEG baseline decode, both verified against libjpeg, Pillow and pngjs; PNG encode on a from-scratch DEFLATE
- 🎨 **Sixel and palettes** — a Sixel encoder verified by decoding 400 images, Heckbert median cut in Oklab, perceptual quantization and dithering across 7 kernels
- 📦 **DEFLATE from scratch** — LZ77 over a hash chain, fixed *and* dynamic Huffman, block boundaries chosen by measurement; at or better than zlib level 6 across the corpus, validated both ways against `node:zlib` on 2,500 inputs
- 🔲 **QR and barcodes** — all 40 QR versions and 4 ECC levels, Code 128 with automatic code-set switching, EAN-13, on a GF(2⁸) Reed–Solomon layer
- 🖥️ **Rendering and capabilities** — a virtual screen buffer, column-level damage diffing under a byte-cost model, scroll detection that has the terminal move rows instead of redrawing them, z-index compositing, and one consolidated terminal capability snapshot

</details>

---

## 🆚 Comparison with the Node.js ecosystem

Ansimax replaces a stack of popular Node.js libraries with **one coherent, typed, zero-dependency package**:

| Feature | chalk | gradient-string | ora | cli-progress | figlet | boxen | inquirer | cli-table3 | **Ansimax** |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Basic + 256 colors | ✅ | — | — | — | — | — | — | — | ✅ |
| Truecolor with adaptive fallback | ✅ | ✅ | — | — | — | — | — | — | ✅ |
| Multi-stop gradients | — | ✅ | — | — | — | — | — | — | ✅ |
| **Animated gradients** | — | — | — | — | — | — | — | — | ✅ |
| **Easing curves (5 presets + custom)** | — | — | — | — | — | — | — | — | ✅ |
| **Conic gradients (radial sweep)** | — | — | — | — | — | — | — | — | ✅ |
| ASCII banners | — | — | — | — | ✅ | — | — | — | ✅ |
| **Image → ASCII converter** | — | — | — | — | — | — | — | — | ✅ |
| **Figlet `.flf` font parser** | — | — | — | — | ✅ (own) | — | — | — | ✅ (250+ fonts) |
| Custom font registry | — | — | — | — | partial | — | — | — | ✅ |
| Boxes with multiple styles | — | — | — | — | — | ✅ | — | — | ✅ (6 styles) |
| Spinners (multiple styles) | — | — | ✅ | — | — | — | — | — | ✅ (11 styles) |
| Animated progress bars | — | — | — | ✅ | — | — | — | — | ✅ |
| **Hierarchical/parallel tasks** | — | — | — | — | — | — | — | — | ✅ |
| Tables (multi-line, ANSI-aware) | — | — | — | — | — | — | — | ✅ | ✅ |
| Interactive menus + multi-select | — | — | — | — | — | — | ✅ | — | ✅ |
| **Trees with cycle detection** | — | — | — | — | — | — | — | — | ✅ |
| **Split layouts (vsplit/hsplit)** | — | — | — | — | — | — | — | — | ✅ (v1.3.0) |
| **JSON colored pretty-printer** | — | — | — | — | — | — | — | — | ✅ (v1.3.0) |
| **CSS Grid (colSpan/rowSpan/areas)** | — | — | — | — | — | — | — | — | ✅ (v1.4.1–v1.4.4) |
| **Markdown → terminal renderer** | — | — | — | — | — | — | — | — | ✅ (v1.4.0–v1.4.4) |
| **Syntax highlighting (14 languages)** | — | — | — | — | — | — | — | — | ✅ (v1.4.5) |
| **Pixel art + canvas + sprites** | — | — | — | — | — | — | — | — | ✅ |
| **Theme system + per-instance isolation** | — | — | — | — | — | — | — | — | ✅ |
| `AbortSignal` everywhere | — | — | partial | — | — | — | partial | — | ✅ |
| `NO_COLOR` env support | ✅ | partial | partial | — | — | — | — | — | ✅ |
| Stable error codes (`ANSIMAX_*`) | — | — | — | — | — | — | — | — | ✅ |
| TypeScript-first (strict mode) | partial | partial | ✅ | partial | partial | ✅ | partial | partial | ✅ |
| **Zero runtime dependencies** | ✅ | — | — | — | — | — | — | — | ✅ |
| ESM + CJS dual export | partial | partial | ✅ | ✅ | partial | ✅ | partial | partial | ✅ |
| **Test coverage** | ~95% | partial | partial | partial | partial | partial | partial | partial | **100% (5,599 tests)** |

> Comparison reflects what each library officially supports at time of writing. Some libraries can be combined to approach ansimax's feature set, but at the cost of bundle size, version-skew bugs, and inconsistent APIs.

### Against the TUI frameworks

For a full-screen application, these are the frameworks people reach for:

| | **ansimax** | Textual (Python) | Ink (Node) | ratatui (Rust) |
|---|:-:|:-:|:-:|:-:|
| Language | TypeScript | Python | TypeScript + React | Rust |
| Runtime dependencies | **0** | several | React and its reconciler | a few crates |
| Reactive component tree | ✅ | ✅ | ✅ (React) | — (immediate mode) |
| Constraint layout (Cassowary) | ✅ | — | — | — |
| Stylesheet with a cascade | ✅ | ✅ (TCSS) | — | — |
| Damage-tracked diff renderer | ✅ | ✅ | ✅ | ✅ |
| Mouse: click, drag, hover | ✅ (v1.12.0) | ✅ | partial | ✅ |
| Data table, text area, tabs, modal | ✅ (v1.12.0) | ✅ | via packages | ✅ |
| Tree view | ✅ (v1.12.1) | ✅ | via packages | via crates |
| Bracketed paste | ✅ (v1.12.1) | ✅ | ✅ | ✅ |
| Kitty keyboard protocol | opt-in (v1.12.1) | ✅ | **auto-detected** | ✅ |
| Command palette | ✅ | ✅ | — | — |
| Widgets in the box | **48** | ✅ | via packages | a basic set |
| Themes for every widget | ✅ (v1.14.1) | ✅ | — | — |
| Syntax highlighting in the editor | ✅ (v1.14.1) | ✅ | — | via crates |
| Diff, hex and JSON viewers | ✅ (v1.14.1) | partial | — | via crates |
| Image protocols (Sixel, Kitty, iTerm2) | ✅ | partial | — | via crates |
| Own PNG / JPEG / DEFLATE / QR codecs | ✅ | — | — | — |
| Charts, Braille canvas, sparklines | ✅ | partial | via packages | ✅ |
| Prompts, forms, wizards | ✅ | ✅ | via packages | — |
| Plugin system with dependency order | ✅ | — | — | — |

Where ansimax leads is underneath: zero dependencies, a constraint solver, a
renderer that sends the fewest bytes between two frames, and a codec stack
written from the formats rather than wrapped from elsewhere.

---

## 📖 Documentation

| | |
|---|---|
| **[Widgets](docs/widgets.md)** | Every widget with its picture and its code |
| **[Anime, games, landscapes and letters](docs/arcade.md)** | Twenty-three scenes, how to play them, and how to draw your own |
| **[Gallery](docs/gallery.md)** | Everything else, feature by feature, with a runnable example each |
| **[Examples](docs/examples.md)** | Programs to run, and snippets by module in TypeScript, ESM and CommonJS |
| **[Configuration and errors](docs/reference.md)** | Global options, and every `ANSIMAX_*` code |
| **[Architecture](docs/architecture.md)** | The modules, and the packages planned around them |
| **[Development](docs/development.md)** | Tests, benchmarks, releases, and how the pictures are taken |
| **[Release notes](docs/release-notes.md)** · **[Roadmap](docs/roadmap.md)** | What came in each version, and in each phase |

Every code block there is executed before release, so it is safe to copy.

---

## 🎯 Use Cases

- **CLI installers & scaffolders** — beautiful first-run experience (create-react-app, create-next-app style)
- **DevOps tools** — deployment dashboards, build pipelines, health monitors
- **Dev experience** — better test runners, lint output, error formatting
- **Interactive prompts** — menus, confirmations, multi-select wizards
- **Data exploration** — tables, trees, charts for terminal-first workflows
- **Status reporters** — real-time progress, multi-task orchestration
- **ASCII intros** — game launchers, demo splash screens, login banners

---

## 🛣️ Roadmap

Ansimax is being built toward a **full terminal rendering platform** — a Node-native answer to what Python developers get from `rich` + `textual` combined, with Node-specific improvements where it matters.

The roadmap intentionally targets — and aims to surpass — gaps that even mature Python TUI libraries haven't fully solved: live-diff renderers, animated gradients, terminal image protocols, and a true reactive layer.

| | # | Phase | Done |
|:-:|:-:|---|:-:|
| ✅ | **1** | Core foundation | 7/7 |
| ✅ | **2** | Gradient engine | 15/15 |
| ✅ | **3** | ASCII engine | 15/15 |
| ✅ | **4** | Terminal UI primitives | 18/18 |
| ✅ | **5** | Cursor & screen control | 8/8 |
| ✅ | **6** | Animation engine | 12/12 |
| ✅ | **7** | Progress ecosystem | 10/10 |
| ✅ | **8** | Capability detection | 11/11 |
| ✅ | **9** | Advanced rendering | 13/13 |
| ✅ | **10** | Terminal charts | 11/11 |
| ✅ | **11** | Forms & Input | 10/10 |
| ✅ | **12** | Image & media | 12/12 |
| ✅ | **13** | Plugin system | 8/8 |
| ✅ | **14** | Reactivity layer (TUI framework) | 8/8 |
| ✅ | **15** | Interaction & widget library | 9/9 |
| 🔵 | **16** | AXSS / AXB styling pipeline (separate project) | 0/8 |
| ✅ | **17** | Layout engine, forms, and the rest of the gallery | 11/11 |
| ✅ | **18** | Cell renderer, grids, and a test driver | 16/16 |

**Phase 18, extended in v1.15.1** — the renderer rebuilt on cells, two-axis layout,
themes for whole applications, 48 widgets that work by being in the tree, and
`createPilot` to test an application with.

**Phase 16 is a separate project, not a release of this package.** AXB is a
compiled binary artifact — compact, compressed and not meant to be read by a
person — so the compiler that emits it has no reason to be TypeScript.
What lives in this repository is the
*specification*: the format, the ID tables and the guarantees, so that
whatever writes AXB and whatever reads it agree without sharing a line of
code.

Each item, with what it covers and the version it shipped in, is in
**[the full roadmap](docs/roadmap.md)**.

## 🛠️ Requirements

- **Node.js** ≥ 18
- **TypeScript** ≥ 5.0 (for typed consumption — optional)
- **Terminal** with truecolor support recommended (Windows Terminal, iTerm2, WezTerm, Kitty, modern xterm). Gracefully degrades to 256 / 16 / no-color.

---

## 🏗️ Architecture

32 modules under `src/`, each a folder with its own `index.ts`, re-exported
from the barrel both as named exports and as a namespace on the default
export. The layout, and the `@ansimax/*` companion packages planned around it,
are in **[docs/architecture.md](docs/architecture.md)**.

## 📝 Changelog

The latest release follows. Every earlier one, with the examples that came
with it, is in **[the release notes](docs/release-notes.md)**; the terse history is in
**[CHANGELOG.md](CHANGELOG.md)**.

### v1.15.1 — Anime, letters that move, and five new widgets

- **`createImage`** shows a PNG, a JPEG or an animated GIF, as big as there is room for.
- **`createBanner`** is a title with an effect: fire, glitch, rain, wave and four more.
- **`createDialogue`** is somebody talking, a letter at a time, with answers to choose.
- **`createKanban`** has cards that go from column to column, by keyboard or by mouse.
- **`createActivity`** is a year of days, darker where there was more.
- **`createStage`** draws in four modes, eight pixels to a character, with smooth shapes.
- **`decodeGIF`** reads animated GIF, written from the format.
- **Fixed:** the last letter of a `gradient` came out in its first colour, and
  `loader.tasks` wiped each task it finished.
- **Every picture of the guides is new**, and taken by a script.

## 🤝 Contributing

Contributions welcome! Areas where help is especially appreciated:

- New animation presets (easing, spring physics)
- Additional ASCII fonts (figlet `.flf` parser)
- Terminal capability database entries
- Translations (es, fr, de, ja, ...)
- Real-world example apps

Please read [CONTRIBUTING.md](.github/CONTRIBUTING.md) for guidelines.

---

## 🐛 Reporting Issues

Found a bug? Have a feature request? [Open an issue](https://github.com/Brashkie/ansimax/issues/new).

For security disclosures, please email [security@brashkie.dev](mailto:security@brashkie.dev) instead of opening a public issue.

---

## ⭐ Support

If Ansimax saves you time, please star the repo on [GitHub](https://github.com/Brashkie/ansimax) — it helps the project grow and accelerates the roadmap.

---

## 👨‍💻 Author

**Brashkie** · [@Brashkie](https://github.com/Brashkie)

---

## 🎬 Full showcase

<div align="center">

<img src="media/all-ansimax.gif" alt="Ansimax full showcase — everything in action" width="720"/>

_All features in action — typewriter, gradients, ASCII banners, trees, tables, spinners, themes, and pixel art_

</div>

---

## 📜 License

[Apache License 2.0](LICENSE) © 2026 Brashkie

Ansimax is licensed under the **Apache License, Version 2.0** — a permissive license that allows commercial use, modification, distribution, and includes an explicit patent grant. See the [LICENSE](LICENSE) file for the full text.

---

**Keywords:** cli, terminal, ansi, colors, gradients, animation, spinner, ascii, ascii-art, pixel-art, progress-bar, loader, components, table, banner, theme, tree, trees, tui, typescript, nodejs, zero-dependencies, chalk, ora, boxen, figlet, inquirer

---

<div align="center">

**Built with ❤️ and TypeScript**

If Ansimax helps you ship better CLIs, give it a ⭐ on [GitHub](https://github.com/Brashkie/ansimax)!

</div>

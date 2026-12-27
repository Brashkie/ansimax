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
<td align="center"><strong>432</strong><br/><sub>exports</sub></td>
<td align="center"><strong>4,806</strong><br/><sub>tests</sub></td>
<td align="center"><strong>100%</strong><br/><sub>stmts · fns · lines</sub></td>
<td align="center"><strong>TS</strong><br/><sub>strict, ESM + CJS</sub></td>
<td align="center"><strong>≥18</strong><br/><sub>Node</sub></td>
</tr>
</table>

**English** · [Español](README.es.md)

</div>

---

<div align="center">

### 🎬 Preview

<table>
  <tr>
    <td align="center">
      <strong>Animations</strong><br/>
      <img src="media/animations.gif" alt="Ansimax animations demo" width="420"/>
    </td>
    <td align="center">
      <strong>Loaders</strong><br/>
      <img src="media/loaders.gif" alt="Ansimax loaders demo" width="420"/>
    </td>
  </tr>
</table>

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
| **Syntax highlighting (js/ts/json/bash)** | — | — | — | — | — | — | — | — | ✅ (v1.4.5) |
| **Pixel art + canvas + sprites** | — | — | — | — | — | — | — | — | ✅ |
| **Theme system + per-instance isolation** | — | — | — | — | — | — | — | — | ✅ |
| `AbortSignal` everywhere | — | — | partial | — | — | — | partial | — | ✅ |
| `NO_COLOR` env support | ✅ | partial | partial | — | — | — | — | — | ✅ |
| Stable error codes (`ANSIMAX_*`) | — | — | — | — | — | — | — | — | ✅ |
| TypeScript-first (strict mode) | partial | partial | ✅ | partial | partial | ✅ | partial | partial | ✅ |
| **Zero runtime dependencies** | ✅ | — | — | — | — | — | — | — | ✅ |
| ESM + CJS dual export | partial | partial | ✅ | ✅ | partial | ✅ | partial | partial | ✅ |
| **Test coverage** | ~95% | partial | partial | partial | partial | partial | partial | partial | **100% (5,006 tests)** |

> Comparison reflects what each library officially supports at time of writing. Some libraries can be combined to approach ansimax's feature set, but at the cost of bundle size, version-skew bugs, and inconsistent APIs.

### Against the TUI frameworks

The table above compares ansimax with the Node styling libraries it replaces,
which is the easy comparison. This is the harder one — the frameworks people
reach for when they want a full-screen application — and it does not come out
one-sided:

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
| **Breadth of the widget gallery** | 32 widgets | **ahead** | ecosystem | ahead |
| **Run the same app in a browser** | — | **✅ `textual serve`** | — | — |
| Image protocols (Sixel, Kitty, iTerm2) | ✅ | partial | — | via crates |
| Own PNG / JPEG / DEFLATE / QR codecs | ✅ | — | — | — |
| Charts, Braille canvas, sparklines | ✅ | partial | via packages | ✅ |
| Prompts, forms, wizards | ✅ | ✅ | via packages | — |
| Plugin system with dependency order | ✅ | — | — | — |

Read it honestly. **Textual's widget gallery is still wider than this one**, and
serving the same application to a browser is something ansimax cannot do at
all — both are named in [Phase 15 and the roadmap](docs/roadmap.md) rather
than glossed over. On the kitty keyboard protocol, Ink **auto-detects** it and
ansimax leaves it opt-in, which is a conservative decision rather than an
advantage. Where ansimax leads is underneath: zero dependencies, a constraint
solver, and a codec stack written from the formats rather than wrapped from
elsewhere.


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

## ⚡ 30-second example

```js
import { color, gradient, loader, ascii, sleep } from 'ansimax';

console.log(ascii.banner('deploy', {
  colorFn: (t) => gradient(t, ['#ff6b6b', '#feca57', '#48dbfb']),
}));

const stop = loader.spin('Building project', { color: '#bd93f9' });
await sleep(1500);             // simulate async work
stop('Build complete', true);  // ✓ + success color

console.log(color.green('✓') + ' Ready in ' + color.bold('1.4s'));
```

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

## 📸 Showcase

Every feature with a screenshot and a runnable example — colors and
gradients, ASCII banners, boxes, tables, trees, spinners and progress,
charts, diffs, markdown, images, QR and bar codes, prompts and the TUI
framework — lives in **[the showcase](https://github.com/Brashkie/ansimax/blob/main/docs/gallery.md)**.

Every code block there is executed before release, so it is safe to copy.

## 📖 Documentation

The [`docs/`](./docs) folder contains comprehensive examples for every module:

| Document | Description |
|---|---|
| [`docs/README.md`](./docs/README.md) | Documentation index — start here |
| [`docs/examples-ts.md`](./docs/examples-ts.md) | 33 TypeScript examples (3 per module × 11 modules) |
| [`docs/examples-mjs.md`](./docs/examples-mjs.md) | 33 JavaScript ESM examples |
| [`docs/examples-cjs.md`](./docs/examples-cjs.md) | 33 JavaScript CommonJS examples |
| [`docs/showcase.md`](./docs/gallery.md) | Complete demo app combining every module |

Every example is **copy-paste runnable** with realistic, mid-complexity scenarios — not just one-liners.

---

## 📚 Examples

Eleven production-grade examples ship in the npm package and are runnable directly. Find them in [`/examples`](./examples) once you install:

| File | What it demonstrates |
|---|---|
| `01-quick-smoke.ts` | Quick smoke test — verifies every major import works |
| `02-colors-gradients.ts` | Every color fn, gradient types, presets, compose, chain API |
| `03-ascii-banners.ts` | Banners (`big`/`small`), 6 box styles, dividers, logo composer |
| `04-trees.ts` | Tree builder + plain-data API, 4 styles, palettes, algorithms (walk/find/map/filter) |
| `05-components.ts` | Tables, badges, status, sections, columns, timelines, progress bars |
| `06-pixel-art.ts` | Sprites, custom canvas, gradient rects with dither, transforms (flip/rotate) |
| `07-animations.ts` | typewriter, fadeIn/Out, slide, pulse, wave, glitch, reveal |
| `08-loaders.ts` | spinner styles, animated progress, hierarchical tasks, countdown |
| `09-themes.ts` | All 8 built-in themes, listeners, custom theme registration, per-instance isolation |
| `10-everything.ts` | Comprehensive showcase — every module exercised in one cohesive demo |
| `all-in-one.mjs` | Full demo in **ESM** (plain JS with `import`) — no TypeScript needed |
| `all-in-one.cjs` | Full demo in **CommonJS** (plain JS with `require`) — no TypeScript needed |

Run any example with:
```bash
# TypeScript examples
npx tsx examples/10-everything.ts

# Plain JS — ESM
node examples/all-in-one.mjs

# Plain JS — CommonJS
node examples/all-in-one.cjs
```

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

## ⚙️ Configuration

Global config affects every module that respects it (colors, themes, animation speed, etc.):

```js
import { configure, getConfig, withConfig, onConfigKeyChange } from 'ansimax';

configure({
  colorMode:      'auto',     // 'none' | 'basic' | '256' | 'truecolor' | 'auto'
  animationSpeed: 'normal',   // 'slow' | 'normal' | 'fast' | 'instant'
  theme:          'dracula',  // any registered theme
  reducedMotion:  false,
});

// Listen for changes (per-key — avoids over-firing)
const off = onConfigKeyChange('theme', (newTheme, oldTheme) => {
  console.log(`Theme: ${oldTheme} → ${newTheme}`);
});

// Temporary override + auto-restore on completion or throw
await withConfig({ animationSpeed: 'fast' }, async () => {
  // ...your fast-mode code here...
});

// Strict mode catches config typos
// configure({ unknwnKey: 'x' }, { strict: true });  // throws RangeError
```

---

## ⚠️ Error codes

Several ansimax functions throw `Error` / `TypeError` / `RangeError` for invalid input.
Catching by error code is the **stable, recommended** way to handle them programmatically — message text may evolve, but `.code` values are guaranteed semver-stable.

```js
import { themes, ascii, parseFiglet } from 'ansimax';

try {
  themes.use('inexistent-theme');
} catch (e) {
  if (e.code === 'ANSIMAX_UNKNOWN_THEME') {
    themes.use('dracula');  // fallback
  } else {
    throw e;  // re-throw unexpected errors
  }
}
```

### All error codes

| Code | Thrown by | Type | When |
|---|---|---|---|
| `ANSIMAX_INVALID_THEME` | `themes.register` | `TypeError` | Theme value is not a plain object |
| `ANSIMAX_INVALID_THEME_NAME` | `themes.register` | `TypeError` | Theme has missing/empty `name` |
| `ANSIMAX_UNKNOWN_THEME` | `themes.use` | `RangeError` | Requested theme name not registered |
| `ANSIMAX_INVALID_FONT_NAME` | `ascii.registerFont` | `TypeError` | Empty or non-string font name |
| `ANSIMAX_RESERVED_FONT_NAME` | `ascii.registerFont` | `Error` | Overwriting built-in font without `{ force: true }` |
| `ANSIMAX_INVALID_FIGLET_INPUT` | `parseFiglet` | `TypeError` | Non-string or empty `.flf` content |
| `ANSIMAX_INVALID_FIGLET_HEADER` | `parseFiglet` | `TypeError` | First line is not a valid FIGfont header |
| `ANSIMAX_INVALID_FIGLET_HEIGHT` | `parseFiglet` | `TypeError` | Header declared zero/negative height |
| `ANSIMAX_GRID_AREA` | `layoutTree`, `createApp` | `RangeError` | A child names a grid area its parent does not have |
| `ANSIMAX_PILOT_KEY` | `createPilot` | `RangeError` | `press` was given a name that is no key |
| `ANSIMAX_PILOT_NODE` | `createPilot` | `RangeError` | A click names a node that is not in the tree |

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
| ✅ | **18** | Cell renderer, grids, and a test driver | 9/9 |

**Phase 17 closed in v1.13.0** — sizing on the node (`fr`, `min`/`max`,
padding, borders, `overflow: scroll`) solved by the `solveSizes` that was
already there, form controls with a validation contract, and a log view,
split, status bar, toasts and menus. It is the phase that answers phase 15's
leftover: the widgets existed, and every one of them had to be handed a
`width: 40` by hand.

**Phase 18 closed in v1.14.0** — the renderer rebuilt on cells, two-axis layout,
sixteen more widgets that work by being in the tree, and `createPilot` to test
an application with. The gap that remains with Textual is a few widgets — a
directory tree, highlighting inside an editor — and that it can serve the same
app to a browser, which ansimax cannot.

**Phase 16 is a separate project, not a release of this package.** AXB is a
compiled binary artifact — compact, compressed and not meant to be read by a
person — so the compiler that emits it has no reason to be TypeScript.
Assembly, C, OCaml and Zig are all on the table, and the choice waits for an
engine to measure it against. What lives in this repository is the
*specification*: the format, the ID tables and the guarantees, so that
whatever writes AXB and whatever reads it agree without sharing a line of
code.

Each item, with what it covers and the version it shipped in, is in
**[the full roadmap](https://github.com/Brashkie/ansimax/blob/main/docs/roadmap.md)**.

## 🧪 Testing

```bash
npm test              # Run all 4,806 tests
npm run test:watch    # Watch mode
npm run test:coverage # Coverage report
```

Coverage (as of v1.11.2):

| Metric | Score |
|---|:-:|
| **Statements** | 100% |
| **Branches** | ~97% |
| **Functions** | 100% |
| **Lines** | 100% |
| **Total tests** | **4,806** |
| **Test suites** | 58 |
| **CI matrix** | Node 18, 20, 22 |
| **Platforms tested** | Linux, macOS, Windows |

---

## 🧰 Development

Ansimax uses [Biome](https://biomejs.dev) for linting — one Rust-powered tool
in place of ESLint + Prettier, and the same command locally and in CI.

```bash
npm ci                # Install (zero runtime deps, dev deps only)

npm run lint          # Biome lint
npm run lint:fix      # Biome lint, applying safe fixes
npm run ci            # Exactly what CI runs
npm run typecheck     # tsc --noEmit
npm test              # Jest
npm run build         # tsup → dist/ (CJS + ESM + .d.ts)
npm run bench         # Benchmark the hot paths
```

### Benchmarks

Performance is a design goal, so it is measured rather than assumed:

```bash
npm run bench                  # table of µs/op and ops/sec
npm run bench -- --save        # record bench/baseline.json
npm run bench -- --check       # fail on a regression beyond 1.5x
npm run bench -- --filter=wrap # just one area
```

Zero dependencies, like the library. The harness enforces the two rules that
make a JavaScript timing meaningful: results are **consumed**, or V8 deletes
the work being measured, and inputs are **rotated** across 16 variants, or V8
hoists a pure call out of the loop and you time one call amortized over N
iterations. Both of those produced badly wrong numbers while v1.9.4 was being
measured.

CI publishes the table to the job summary and the JSON as an artifact, but
does not gate on it — `bench/baseline.json` is recorded on a developer machine
and a shared runner's absolute timings differ enough that `--check` would fail
on noise. Gate locally against your own baseline.

The Biome **formatter is intentionally disabled** in `biome.json`: enabling it
would reformat nearly every file at once. The settings are already there
(2 spaces, single quotes, semicolons, 100 cols) — flip `formatter.enabled` to
`true` and run `npm run format` whenever you want to make that jump.

### Releasing

Releases are **driven by tags** — nothing is published from a laptop:

```bash
npm version patch          # bumps package.json + creates the v* tag
git push --follow-tags     # ← this publishes
```

Pushing a `v*.*.*` tag runs [`release.yml`](.github/workflows/release.yml),
which verifies the tag matches `package.json`, runs lint + typecheck + tests +
build, publishes to npm and opens the GitHub Release.

Publishing authenticates with the `NPM_TOKEN` repository secret. Since npm
revoked all classic tokens on 2025-12-09 this must be a **granular access
token** with *Bypass 2FA* enabled — and write tokens expire after **90 days**,
so an `E401` on release usually just means the token lapsed. Each release still
ships a signed **provenance attestation** (`--provenance`) linking the package
back to the exact commit and workflow that built it.

Tokens can be dropped entirely by switching to
[npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) (OIDC) —
no secret, no expiry. See the comments at the top of `release.yml`.

---

## 🛠️ Requirements

- **Node.js** ≥ 18
- **TypeScript** ≥ 5.0 (for typed consumption — optional)
- **Terminal** with truecolor support recommended (Windows Terminal, iTerm2, WezTerm, Kitty, modern xterm). Gracefully degrades to 256 / 16 / no-color.

---

## 🏗️ Architecture

32 modules under `src/`, each a folder with its own `index.ts`, re-exported
from the barrel both as named exports and as a namespace on the default
export. The layout, and the `@ansimax/*` companion packages planned around it,
are in **[docs/architecture.md](https://github.com/Brashkie/ansimax/blob/main/docs/architecture.md)**.

## 📝 Changelog

The latest release follows. Every earlier one, with the examples that came
with it, is in **[the release notes](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.md)**; the terse history is in
**[CHANGELOG.md](https://github.com/Brashkie/ansimax/blob/main/CHANGELOG.md)**.

### v1.14.0 — Cells, grids, and widgets that work where you put them

The base of the renderer is new. A frame used to be strings, and a string that
holds colour has no columns; now it is one glyph and one style per cell, in
typed arrays. That made it correct, and then it made it fast.

**If you use the TUI, upgrade for the fixes.** These were in 1.13.0:

| in 1.13.0 | now |
|---|---|
| a change after a colour landed in the wrong column — 385 of 400 random coloured frames came out wrong on a real terminal | 0 wrong in 18,000 |
| `count: 10` → `count: 9` left `count: 90` on screen, and rows that went away stayed | cleared |
| a widget in the tree ignored the keyboard, and a click changed its value but not the screen | works by being in the tree |
| `✓ ✔ ✗ ★ ⚠ ❯ ❤` measured two columns; terminals draw one, so every table with a `✓` was crooked | measured from Unicode's own data |
| two `'1fr'` panels beside a fixed one came out 35 and 13 | 24 and 24 |
| wrapping Japanese or Chinese repeated characters at the line break | does not |
| dragging a `createSplit` divider lost the first step of the drag | does not |

```js
import { createPilot, createSelect, createInput } from 'ansimax';

const theme = createSelect({ id: 'theme', options: ['nord', 'dracula'], value: 'nord' });
const name = createInput({ id: 'name', placeholder: 'name' });

const pilot = createPilot({
  width: 40, height: 6,
  root: {
    layout: 'grid', width: 40, height: 6, gap: 1,
    grid: { columns: [16, '1fr'], rows: ['1fr'], areas: ['side main'] },
    children: [
      { area: 'side', border: 'rounded', title: 'theme', children: [theme.spec] },
      { area: 'main', border: 'rounded', title: 'you', children: [name.spec] },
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
╭ theme ───────╮ ╭ you ────────────────╮
│ dracula    ▾ │ │Ada ✓                │
│              │ │                     │
│              │ │                     │
│              │ │                     │
╰──────────────╯ ╰─────────────────────╯
```

**Layout.** `layout: 'grid'` with named areas, spans and `auto` tracks;
`float`, for what goes over the rest; containers that clip and scroll, with a
scrollbar. **Widgets.** `createButton`, `createInput`, `createMaskedInput`,
`createSelect`, `createOptionList`, `createSelectionList`, `createCollapsible`,
`createScrollView`, `createSwitcher`, `createMarkdownView`, `createLink`,
`createDigits`, `createRule`, `createProgressBar`, `createLiveSparkline`,
`createKeyHints`. **Testing.** `createPilot` types, clicks, drags and pastes
through the real input path, and reads back the real frame.

**Speed**, against 1.13.0. Forty bordered panels on 200×50, microseconds a
frame, median, each in its own process:

| | 1.13.0, Node | **1.14.0, Node** | 1.14.0, Bun |
|---|--:|--:|--:|
| one panel changes | 964 | **49–63** | 41–44 |
| every panel changes | 1,209 | **96–102** | 91–94 |
| list of 200 rows, scrolling | — | **94–96** | 76–77 |
| list of 2,000 rows, scrolling | — | **284–295** | 197–202 |
| bytes, one panel | 38 (and wrong) | **58** | 58 |
| bytes, every panel | 810 (and wrong) | **852** | 852 |

The script is `bench/compare/dashboard-ansimax.mjs`.

**The algorithms behind it**

- *Which cells to rewrite.* Crossing an unchanged gap by writing or by moving
  looks like a shortest-path problem once styles have a price. It is not: the
  run after a gap ends in its own style whichever way the gap was crossed, so
  each gap can be decided alone. The tests check it against a dynamic program.
- *Which rows to repaint.* A row depends on the nodes that cover it and nothing
  else, so repainting only damaged rows is exact. 40,000 random frames, grids
  and scrolling included, were cell for cell what painting from nothing gives.
- *Sharing space.* Water-filling, which is exact, in place of a simplex, which
  minimises the wrong thing. 30.4 → 1.3 µs.
- *QR masks.* Thirty-two modules at a time: 3.8x to 4.9x faster, and 0 of
  22,911,360 modules different from 1.13.0.

```
jest               5,460 tests / 72 suites
coverage           100% statements · functions · lines
verify:algos       1,718,728 comparisons vs 1.12.2, 0 unexplained
```


### v1.13.0 — Boxes first, then content

Up to 1.12.2 the component tree was *content-driven*: `layout: 'rows' |
'columns'` plus a `gap`, every node handed the whole terminal as its size, and
a node's rect taken from whatever its `view` happened to draw. This release
inverts it — boxes are solved first, then each node draws into its box.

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

`width` / `height` take a number, a fraction (`'2fr'`) or `'auto'`, with
`minWidth` / `maxWidth` / `minHeight` / `maxHeight`, `padding`, `border` with
a `title`, and `overflow: 'visible' | 'hidden' | 'scroll'`.

**No second constraint system.** `src/solver/` has had Cassowary since phase
11 and this does not use it. A tree layout is hierarchical — once a parent's
box is known its children are a one-axis fitting problem, and nothing outside
that parent can change the answer — so `solveLayout` walks parents-first and
calls the existing `solveSizes` once per parent.

With measurement in place, the controls can read their own width:

```
checkbox  "[x] Ship it           "
switch    "Dark mode        [off]"
slider    "Vol ━━━━━━━●─────── 50"
radio     "( ) Fast              "
          "(•) Small             "
```

and `createForm` can hold fields and errors without owning any layout:

```js
form.validate();      // false
form.errors();        // { tls: 'TLS is required' }
form.firstInvalid();  // 'tls'  ← in field order, so focus lands top-most
```

Also in this release: `createLogView` (follow mode that lets go when the
reader scrolls up), `createSplit` (a divider dragged with pointer capture),
`createStatusBar`, `createToasts` (expiring on read, not on a timer), and
`createMenu` / `createMenuBar`.

Two fixes worth naming. `compositeLayers` split rows with `[...row]`, so every
character of an SGR sequence consumed a cell and `\x1b[7mabcdef\x1b[27m`
composited as **2 visible cells of 6**. And `padding: { left: 1 }` — the long
form, which is what everyone writes first — fell through a guard and silently
meant *no padding*; named sides are now a fourth accepted form beside the CSS
shorthands.

A tree that declares no sizing lays out exactly as it did: `usesSizing` hands
anything without a sizing property to the original path, and **66 `layoutTree`
comparisons against the published 1.12.2** say so.

```
jest               5,341 tests / 68 suites
coverage           100% statements · functions · lines
verify:algos       1,718,737 comparisons vs 1.12.2, 0 differing
find-duplication   4 repeated bodies, 4 triaged, 0 to answer for
```

### Measured and rejected — five regressions that were not there

`npm run bench:check` flagged `visibleLen` (2 cases) and `renderFrame` (3
cases) between 1.61x and 1.85x slower. Both functions are **byte-identical**
to the published 1.12.2 in the compiled bundle, and timed alone, each build in
its own process:

```
visibleLen/ascii-1kb      new 3.10-3.22 µs   published 3.16-3.21 µs
renderFrame/80x24-1-edit  new 1.042-1.065    published 1.062-1.075
```

The baseline was **not** re-saved. Moving it to match a noisy run is how the
next real regression gets hidden. The reasoning is recorded in
`bench/bench.mjs` beside the megamorphic-A/B finding from 1.12.2, so it is not
re-planned next release.


### v1.12.2 — One cursor, one box, one tree

> The full entry, with every measurement, is in
> **[the release notes](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.md)**.

<details open>
<summary><strong>🖱️ A spinner revealed the cursor an animation still wanted hidden</strong></summary>

Three modules each kept their own reference count for cursor visibility.
Inside one module that works; between them it does not. Measured on 1.12.1,
with an animation and a spinner running together:

```
animation hides      HIDE   ← animations' counter 0 -> 1
spinner starts       HIDE   ← loaders' counter 0 -> 1, hides again
spinner stops        SHOW   ← and reveals it, mid-animation
animation releases   SHOW
```

The comment beside one of those copies argued for the split the wrong way
round — *"scoped here since loaders and animations may both run
independently"* — when running independently is exactly why the count has to
be shared. With one owner it is `HIDE`, nothing, nothing, `SHOW`.

A fourth copy of the crash-handler block lived in `utils/ansi.ts`, and that
one already runs on the first `hideCursor()`, so the other three were
installing a second identical set on top:

```
1.12.1   exit=3  SIGINT=3  SIGTERM=3
1.12.2   exit=1  SIGINT=1  SIGTERM=1
```

</details>

<details>
<summary><strong>🌳 The tree widget now draws what the tree renderer draws</strong></summary>

`renderTree` and `createTree` both drew trees and each carried its own glyphs.
Four cells against three, in one library, for one shape:

```
renderTree        createTree (1.12.1)
├── index.ts      ├─ index.ts
│   └── app.ts    │  └─ app.ts
```

One table in `trees/chars.ts` now, which both read — so `createTree` renders
four cells wide, and gains the other three styles with it:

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

The markers follow the style, because a terminal that cannot draw `├──`
cannot draw `▾` either. An unknown style falls back to `normal`.

</details>

<details>
<summary><strong>📦 One box-drawing table, not three</strong></summary>

`ascii/table.ts`, `components/index.ts` and `ascii/shapes.ts` each carried the
glyphs. Two of them held the same four styles under different key names — `ml`
for `teeRight`, `cx` for `cross` — which is why comparing the literals could
not see it and comparing the *values* could.

They also disagreed on which styles exist: `components` had no `ascii` border,
so the same library could draw an ASCII table and not an ASCII panel, and
nobody decided that. `utils/box-chars.ts` holds all six styles and the full
junction set; every module's own style union is unchanged.

</details>

<details>
<summary><strong>🔍 Duplication, measured rather than eyeballed</strong></summary>

`.verify/find-duplication.mjs` normalizes every function body to its shape —
identifiers to `_`, numbers to `0`, string contents emptied — and hashes it, so
two copies that differ only in names or messages still match. It compares
literal tables, and compares a table's values *ignoring its keys*, which is the
only way the box-drawing copies were visible at all.

**17 cross-file duplications at the start, 4 at the end**, and the four are
triaged in the checker with the reason each stays — two nearest-colour loops in
different colour spaces, two three-line `unregisterX` functions over unrelated
registries, and two loops over a widths array. A *new* duplication fails the
check; those four do not, which is the only thing that makes a number like
"4 remaining" mean anything.

</details>

<details>
<summary><strong>🧹 And the smaller ones</strong></summary>

`gridHasAlpha` and `hasTransparency` were one function under two names, in the
two encoders that have to agree about what a missing pixel means.
`createCommandPalette` and `createTextArea` each wrote out the logic that
`widget.ts` already exports as `reportChange` — the duplication that makes a
contract advisory. The idempotent unsubscribe closure in `tui/bus.ts` and
`tui/router.ts` is `detachOnce`. `dimension` and `size` were one rule with two
answers for "nothing", and `pickSize` answers the shared part. The coded-error
pattern at five call sites is `codedError`.

Verified against the published 1.12.1 over **1,718,624** inputs, zero
differing, with new sections for every module the cleanup touched.

</details>

### v1.12.1 — The input layer: three bugs, and the protocol that ends them

> The full entry, with every measurement, is in
> **[the release notes](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.md)**.

<details>
<summary><strong>📋 A 50-line paste ran as 50 commands</strong></summary>

Nothing asked the terminal for bracketed paste, so pasted text arrived as the
keys it looks like. In a list that activated three rows; in an editor it ran
three commands.

```
paste 3 lines, before   unknown, l,i,n,e,a,1, return, ...   (3x Enter)
paste 3 lines, after    one paste event, 'linea1\nlinea2\nlinea3'
```

```js
import { createApp } from 'ansimax';

const app = createApp({
  root: {
    id: 'editor',
    focusable: true,
    view: () => 'paste something',
    // Arrives whole, and is never matched against bindings — so a pasted
    // \x03 stays text instead of quitting.
    onPaste: (text) => { insert(text); return true; },
  },
});
```

</details>

<details>
<summary><strong>⌨️ A held arrow key typed a capital A into your document</strong></summary>

`splitSequences` is stateless, and a terminal does not promise that one
`data` event holds whole sequences. Split one across chunks — a held arrow, a
fast drag, a full pipe buffer — and the old decoder reported `unknown` for
the `\x1b[` half and then **the letter `A`** for the rest.

```js
import { createInputReader, parseKeys } from 'ansimax';

parseKeys('\x1b[').map((k) => k.name);   // ['unknown']  — and then 'A'

const reader = createInputReader();
reader.feed('\x1b[');                              // []      — held, not guessed at
reader.feed('A').map((e) => e.key.name);          // ['up']
```

A lone trailing `ESC` is genuinely ambiguous, so it is held and `flush()`
resolves it; `createApp` wires that to a 25 ms timer you can change with
`escapeDelay`. Half a CSI is not ambiguous — merely unfinished — so it is
never flushed on a timer.

Statefulness came out free. The reader was 19% slower per arrow key until a
profile showed `classify` running the SGR mouse regex on every keystroke:

```
                   parseKeys   createInputReader
typing             0.125 µs    0.121 µs
arrow keys         0.154 µs    0.147 µs
```

</details>

<details>
<summary><strong>😀 No emoji could be typed at all</strong></summary>

`parseKey` tested `sequence.length === 1`, and an astral code point is two
UTF-16 units — so every emoji, rarer CJK ideograph and musical symbol parsed
as `unknown` and a text field silently dropped it.

```js
import { parseKey } from 'ansimax';

parseKey('😀').name;        // '😀'   — was 'unknown' in 1.12.0
parseKey('\x1b😀').meta;    // true   — Alt+emoji too
```

</details>

<details>
<summary><strong>🔑 The kitty keyboard protocol</strong></summary>

The hole every terminal had before it: `Ctrl+Shift+K` and `Ctrl+K` send
identical bytes, `Ctrl+Enter` sends nothing, and `ESC` cannot be told from
the start of a sequence.

```js
import { createApp, parseKey } from 'ansimax';

// 1 disambiguate, 2 report press/repeat/release, 4 alternate keys,
// 8 every key as an escape code, 16 the text a key produced.
createApp({ keyboard: 3, root });

parseKey('\x1b[97;6u');      // { name: 'a', ctrl: true, shift: true }
parseKey('\x1b[13;5u');      // { name: 'return', ctrl: true }   — Ctrl+Enter
parseKey('\x1b[97;1:3u');    // { name: 'a', kind: 'release' }
parseKey('\x1b[97;9u');      // { name: 'a', super: true }
```

`KeyEvent` gains `super`, `hyper`, `capsLock`, `numLock`, `kind` and `text`,
all optional. `matchKey` never matches a release — with event reporting on,
every key produces both — and it *ignores* the lock states, because a binding
must not stop working when Caps Lock is on.

Off by default: with it on, `Ctrl+I` stops arriving as Tab and `Ctrl+M` stops
arriving as Enter. Correct, and still a change.

</details>

<details>
<summary><strong>🎯 <code>trapsFocus</code> was a declaration nobody read</strong></summary>

`createModal` has declared it since 1.12.0 on the stated grounds that the
focus ring belongs to the application. The application never looked:
`grep trapsFocus src/tui/app.ts` returned nothing, so Tab inside an open
dialog walked into the form behind it.

```js
const app = createApp({
  root: {
    children: [
      { id: 'name', focusable: true, view: () => 'Name' },
      {
        id: 'dialog',
        // Innermost trap wins; a trap with nothing focusable inside is
        // ignored, because Tab doing nothing is the worse failure.
        get trapsFocus() { return dialog.trapsFocus; },
        children: [
          { id: 'ok', focusable: true, view: () => '[ OK ]' },
          { id: 'cancel', focusable: true, view: () => '[ Cancel ]' },
        ],
      },
    ],
  },
});
```

Closing a trap puts focus **back where it was**, through nested dialogs in
order. And focus no longer points at nodes that have left the tree: it moves
to the nearest survivor, so closing a row leaves focus on its neighbour.
`NodeSpec` gains `onFocus` and `onBlur`.

</details>

<details>
<summary><strong>🌳 <code>createTree</code></strong></summary>

The only widget in the set that needs an algorithm rather than a layout: how
many rows a tree has depends on what is expanded.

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

The structure is flattened to the rows visible under the current expansion
and the render reads only the window out of it:

```
100 branches x 1,000 leaves       collapsed    expanded
rows                                     100     100,100
render a 20-row window              12.6 µs     16.5 µs
render height 5 / height 200          2.5 µs      100 µs
```

Right opens then descends, Left closes then climbs, Space toggles, Enter
activates. `reveal(id)` opens every branch on the way to a node. A lazy
branch declares `expandable` and is asked for its children once.

</details>

<details>
<summary><strong>🖥️ Synchronized output and focus reporting</strong></summary>

Each frame is wrapped in `?2026`, so a terminal that supports it shows the
frame whole instead of mid-redraw; one that does not ignores the markers. A
frame that changed nothing emits nothing, markers included.

```js
createApp({
  root,
  // Stop animating what nobody is looking at.
  onFocusChange: (focused) => { focused ? resume() : pause(); },
});
```

</details>

### v1.12.0 — Phase 15 closed: interaction, widgets, and a 64x frame

> The full entry, with every measurement, is in
> **[the release notes](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.md)**.

<details>
<summary><strong>⚡ A single <code>─</code> was costing 62.7% of every frame</strong></summary>

Profiling a 40-panel layout to decide what Phase 14 should improve gave an
answer that was not about layout: **62.7% of the time was `Intl.Segmenter`**,
and another 15% was collecting what it allocated.

The width fast path, added in v1.9.4, stopped at printable ASCII — so every
row with a border, a rule, a Braille chart or an accented word fell off it.
That is not an edge case. It is what a terminal UI is made of.

```
visibleLen/box-rule         22.6 ->  0.151 µs   149.58x
visibleLen/braille          22.1 ->  0.184 µs   120.13x
visibleLen/box-row          11.4 ->  0.110 µs   103.50x
visibleLen/accents          20.0 ->  0.289 µs    69.27x
padEnd/box-row              10.8 ->  0.193 µs    56.14x
wrapAnsi/box-row            14.0 ->  0.963 µs    14.50x

layoutTree, 40 bordered panels   8,436 -> 131 µs    64.33x
```

At 60 fps that last line is **506 ms of CPU per second before, 7.9 ms after**.

The ranges are not a judgement call: `.verify/fast-path-exact.mjs` walks all
**4,217** code points they claim and checks each against `Intl.Segmenter` and
`charWidth`, alone and between two neighbours. The private use area is
deliberately *not* claimed — every code point in it measures as width one, but
a Nerd Font draws many of those glyphs two columns wide and nothing in the
code point says so.

</details>

<details>
<summary><strong>🖱️ Gestures, derived from what a terminal actually reports</strong></summary>

A terminal reports presses, releases and motion. It does not report clicks,
double clicks, drags or hovers — every program re-derives those, usually
slightly wrong.

```js
import { createApp } from 'ansimax';

createApp({
  mouse: 'motion',            // 'click' | 'drag' | 'motion'
  root: {
    id: 'row', focusable: true, view: () => 'a clickable row',
    onHover: (e) => { /* e.phase is 'enter' or 'leave' */ return true; },
    onClick: (e) => { /* e.count is 1, 2, 3 … */ return true; },
    onDrag:  (e) => { /* 'start' | 'move' | 'end', with e.dx / e.dy */ return true; },
  },
});
```

Three things it gets right:

- A **click is not a press.** A press that moves and releases elsewhere is a
  drag — calling it a click on the release target is how a list selects the
  row the pointer slid onto.
- A **drag does not change target.** The node that was pressed keeps the whole
  gesture, which is what makes dragging a divider work past its own edge.
- A **double click is not two clicks.** It is two presses on the same cell
  inside a window, and the count keeps climbing, because a triple click
  selects a line everywhere.

The clock is a parameter, so the whole layer is tested with no terminal and no
timers.

</details>

<details>
<summary><strong>📋 A selection, as a value you can hold</strong></summary>

```js
import { applySelection, selectionText, clipboardEscape } from 'ansimax';

const rows = ['alpha beta', 'gamma delta'];
const selection = { anchor: { x: 6, y: 0 }, head: { x: 5, y: 1 } };

selectionText(rows, selection);        // 'beta\ngamma'
applySelection(rows, selection);       // the rows, with that span inverted
clipboardEscape('beta\ngamma');        // OSC 52, which reaches the clipboard over SSH
```

`stream`, `block` and `line` modes. Rows the selection does not touch come
back **by reference**, so the frame differ sees no change where there is none.

The base64 is written out rather than taken from `Buffer`, and comparing the
two over 4,000 strings found the bug worth having: a lone surrogate was being
encoded as its own value, which is CESU-8, not UTF-8. It substitutes U+FFFD
now, as every conforming encoder does.

</details>

<details>
<summary><strong>🧱 The widgets</strong></summary>

`createScrollable` holds what they share — cursor, two-axis scroll, keys, and
a defined answer for content that changes underneath. The cursor is clamped
**on read**, so a filter that shrinks a table cannot leave it past the end,
and the wheel moves the window **without dragging the cursor**.

- **`createDataTable`** — sortable columns, row and cell selection, column
  resize by dragging a header edge. Sorting permutes an index array, so the
  caller's rows never move and the sort is stable. The selected **row**
  survives a re-sort, not the position. The window of a 100,000-row table
  renders in 5.7 µs.
- **`createTextArea`** — the **goal column survives vertical motion**, undo
  **coalesces** a run of typing into one step, and the cursor moves and
  deletes by **grapheme cluster**: one Backspace takes `👨‍👩‍👧‍👦` whole, all
  eleven code units.
- **`createTabs` / `createModal`** — mostly about focus, which is the hard
  part. A modal that only looks like one lets Tab walk into the form
  underneath.
- **`createCommandPalette`** — filters by **alignment**, not edit distance.
  Two errors on a two-letter query matched almost everything, so `sf` used to
  offer `Quit`.

</details>

<details>
<summary><strong>🔧 Phases 12 and 13</strong></summary>

**A pipeline was re-deriving its own order on every run** — rebuilding the
edge list and running Kahn's algorithm to reach last run's answer. Cached, and
invalidated by `use`. And `await` on a plain value still costs a microtask, so
ten synchronous stages paid ten of them per run.

```
pipeline, 3 stages      0.683 -> 0.097 µs     7.07x
pipeline, 10 stages     2.528 -> 0.170 µs    14.85x
pipeline, 30 stages     7.278 -> 0.458 µs    15.89x
```

**Lloyd refinement for the palette.** Median cut is a construction, not an
optimum; `medianCutPalette(img, { refine: 2 })` reassigns every colour to its
nearest entry and moves each entry to the weighted centroid of what it owns.
5–8% less mean Oklab error, for 2.12x the time — off by default.

</details>

<details>
<summary><strong>🚫 Measured and rejected</strong></summary>

- **Averaging the palette entry in the split space.** Cutting in Oklab and
  averaging in RGB looks wrong, so it was changed and measured: the same or a
  shade worse. The perceptual centroid gains what the trip back through sRGB
  and the rounding to eight bits takes away.
- **Running independent pipeline stages concurrently.** The DAG is right
  there, and the idea does not survive the contract: a stage transforms the
  value the previous one returned, so two unrelated stages are still
  sequential in their data.

</details>

### v1.11.2 — Phases 11 to 14 improved, and three plans the profile refused

> The full entry, with every measurement, is in
> **[the release notes](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.md)**.

<details>
<summary><strong>🎯 The ranking was doing the candidate's work once per pattern character</strong></summary>

`alignScore` folded characters to lowercase **strings** and asked for a
position's bonus inside the matrix. Both depend only on the candidate, and the
matrix has `m` rows — so both ran `m` times for every position. The fold is a
number now and the bonus is computed once per position, which leaves the inner
loop reading typed arrays and doing arithmetic.

```
fuzzySearch/20k-ranked      21,503 -> 14,706 µs     1.46x
align/score                  0.144 ->   0.080 µs    1.80x
alignPositions/rejected      7,391 ->      78 ns    95.34x
```

That last one is not a speedup, it is a missing check: `alignPositions`
allocated four `(m+1)·(n+1)` matrices and ran the whole recurrence before
discovering the pattern was not in the candidate at all.

Representing a folded character as a number is only sound if two characters
get the same number exactly when their folded strings match, and two
characters make that subtle. **U+212A KELVIN SIGN** lowercases to plain ASCII
`k`, so it has to collide with `k` on purpose; **U+0130 LATIN CAPITAL I WITH
DOT** lowercases to `i` plus a combining dot — two units — so it must not
collide with `i`.

</details>

<details>
<summary><strong>⚖️ ALIGN_DEFAULTS, and what freezing it cost</strong></summary>

The weights are exported now: frozen, so no caller can re-rank the whole
process with one assignment, and readable, so tuning one does not mean
guessing the other seven.

```js
import { ALIGN_DEFAULTS, alignScore } from 'ansimax';

ALIGN_DEFAULTS.camel;                                                   // 7
alignScore('un', 'userName', { ...ALIGN_DEFAULTS, camel: 40 }).score;   // 75
```

It is also the sentinel `fuzzySearch({ rank: true })` passes, and that
mattered more than it looks. The weights were merged with
`{ ...DEFAULTS, ...weights }` — one allocation per candidate, twenty thousand
per search. Worse, freezing the defaults made that spread **4.5x slower**:
85 ns against 19 ns for an ordinary object. Reading the eight fields
explicitly keeps the freeze and skips the slow path.

</details>

<details>
<summary><strong>🔳 The eight QR masks are a search, so it can be bounded</strong></summary>

Only the lowest-scoring mask is kept, every penalty rule adds a non-negative
amount, and nothing subtracts — so a partial score that has already reached
the best complete score cannot come down, and its mask cannot win. Scoring
stops there. The cut is `>=`, which keeps a tie going to the mask tried first.

Rule 2 also moved to the front: the rules are a sum, so their order cannot
change a complete score, and the 2x2-block rule is the largest contributor on
most symbols — the one that puts a losing mask over the bound soonest. That
reordering alone took v10 from 1.07x to 1.23x.

```
qr/encode-url                  229 ->    208 µs      1.10x
qr/encode-v10                  909 ->    738 µs      1.23x
qr/encode-large (1.2 kB)     4,480 ->  3,334 µs      1.34x
```

1,076 symbols compared module by module against the published build, across
all four error-correction levels: identical.

</details>

<details>
<summary><strong>🧩 Plugins can say which order they go in</strong></summary>

Phase 13 built `topoSort` in v1.7.6 and gave it pipeline stages to order.
Plugins had no way to use it, so a plugin that extends another's theme
depended on the alphabetical order a scan happened to produce.

```json
{
  "name": "ansimax-plugin-neon-dark",
  "keywords": ["ansimax-plugin"],
  "ansimax": { "plugin": "./plugin.js", "after": ["ansimax-plugin-neon"] }
}
```

A **missing dependency is reported, not fatal** — it lands in the manifest's
new `missing` field, because an optional dependency is a real thing. A
**cycle is reported, not thrown**: throwing from a scan would let one bad
package in `node_modules` take down a program that never asked for it.

</details>

<details>
<summary><strong>🎨 A stylesheet stopped being a list</strong></summary>

`resolve` tested every rule against every node, so a node paid for rules
naming types it is not, and the cost grew with the sheet. A browser does not
do that, and the reason is cheap to copy: a rule naming `#total` can only
match the node with that id, so file it under the id and a node with another
id never looks at it.

The point is not the constant factor, it is that the curve went flat:

| rules in sheet | 1.11.1 | 1.11.2 | ratio |
|:-:|--:|--:|--:|
| 12 | 0.301 µs | 0.115 µs | 2.63x |
| 44 | 0.465 µs | 0.115 µs | 4.06x |
| 204 | 1.164 µs | 0.129 µs | 9.02x |
| 804 | 3.343 µs | 0.142 µs | 23.58x |

</details>

<details>
<summary><strong>🚫 Measured and rejected — three plans, one of them a lying profile</strong></summary>

- **Carrying the partition key beside the index in `medianCutPalette`:**
  0.96x–0.99x. `order` is 48 KB and sits in L2, so the gather it was meant to
  remove was never a cache miss.
- **Bounding the palette mapper's nearest-entry search:** exact and
  asymptotically better, but the crossover is near 192 entries and a Sixel
  palette tops out at 256 — 0.59x–0.80x across the sizes anyone uses.
- **`adler32`:** a profile put it at **31.6%** of a deflate. Timed on its own
  it runs at 1,200 MB/s and is **2.2%**. V8's sampling profiler misattributes
  a tight numeric loop badly; the check is to time the function alone before
  believing its share.

</details>

### v1.11.0 — Phases 13 and 14 closed, springs solved instead of stepped

> The full entry, with every measurement, is in
> **[the release notes](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.md)**.

<details>
<summary><strong>🌊 The spring was running 22% fast — and nobody could have seen it</strong></summary>

A spring is one differential equation, and this library used to integrate it
at a fixed 1/240 s step, advanced by however many steps fit each frame. The
frame interval never divides the timestep, so the accumulator always over-ran —
by a different amount at each frame rate:

```
fps   frame   steps   simulated   real    speed
30     33ms       8     33.33ms   33ms   1.010x
60     17ms       5     20.83ms   17ms   1.225x   ← the default
120     8ms       2      8.33ms    8ms   1.042x
```

The error was not monotone in the frame rate, so no amount of tuning the
config would have found it. `springAt` is the closed form instead — three
regimes by damping ratio, each exact — checked against RK4 integration of the
same equation at `dt = 1e-5` and agreeing to **2.8e-13 relative**.

```js
import { springAt, springDuration, createSpring, springTerms } from 'ansimax';

const motion = { from: 0, to: 100, config: { stiffness: 170, damping: 26 } };

springAt(0.1, motion).position;   // 37.513   — the exact state at 100 ms
springDuration(motion);           // 1278     — known before it starts
springTerms(motion.config);       // { regime: 'under', zeta: 0.9971, ... }

// A value chasing a target that keeps moving, in one continuous curve
const offset = createSpring({ from: 0, to: 0, config: { stiffness: 210, damping: 20 } });
offset.target(40, 0);
offset.value(120);                // 25.3675  — velocity carried across a retarget
```

A frame that arrives 3 ms late is now drawn 3 ms along the real curve instead
of two extra ticks along an approximate one. That is the difference between a
stutter and a lurch.

</details>

<details>
<summary><strong>🔎 Ranking that can see an abbreviation</strong></summary>

`cfg` is edit distance 0 from `config.json`, from `.eslintrc.cfg` **and** from
`scaffolding.ts`, so the order was whatever the array happened to be. What
separates them is where the letters land — consecutively, at a word start,
after a separator, at a camelCase hump — which is an alignment problem, solved
by Gotoh's affine-gap dynamic program.

```js
import { fuzzySearch, alignScore, alignPositions } from 'ansimax';

const files = ['scaffolding.ts', '.eslintrc.cfg', 'config.json', 'src/configure.ts'];

fuzzySearch('cfg', files).map((r) => r.value);
// ['.eslintrc.cfg', 'config.json', 'scaffolding.ts', 'src/configure.ts']

fuzzySearch('cfg', files, { rank: true }).map((r) => r.value);
// ['.eslintrc.cfg', 'config.json', 'src/configure.ts', 'scaffolding.ts']

alignScore('cfg', 'config.json').score;      // 51
alignScore('cfg', 'scaffolding.ts').score;   // 39
alignPositions('cfg', 'config.json');        // [0, 3, 5]  — for highlighting
```

Filtering is unchanged: a candidate is kept on edit distance, so typo
tolerance is not traded for this. Validated against exhaustive enumeration of
every possible landing — **4,010 cases, every score exact and every position
optimal** — which found a consecutive bonus that never fired and a traceback
that returned a valid alignment instead of the best one.

</details>

<details>
<summary><strong>🔧 Devtools: which nodes redrew for nothing</strong></summary>

"A write redraws exactly what it should" is a claim about something invisible.
`createInspector` compares successive layouts and counts, per node, renders
against *changes* — the gap between them is the waste.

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

It observes rather than instruments: no hooks into `signal`, nothing that
changes what it measures. "Changed" means the node's own text changed, not its
size — `count: 0` and `count: 1` are the same width, and a size-only check
would have missed every digit.

</details>

<details>
<summary><strong>🎨 Scoped styles with the browser cascade</strong></summary>

```js
import { createStyleSheet } from 'ansimax';

const sheet = createStyleSheet({
  '*': { color: '#cdd6f4' },       // every node
  heading: { bold: true },          // a type
  '.muted': { dim: true },          // a class
  '#total': { color: '#a6e3a1' },   // one node
  'row:focus': { inverse: true },   // a state
});

sheet.resolve({ type: 'heading' });
// { color: '#cdd6f4', bold: true }

sheet.resolve({ type: 'heading', id: 'total', classes: ['muted'] });
// { color: '#a6e3a1', bold: true, dim: true }   — the id wins the colour

sheet.explain({ type: 'heading', id: 'total' });
// ['*', 'heading', '#total']   — for when the cascade surprises you
```

`id` over class over type over `*`, ties to the rule declared last. `color`,
`bg` and `dim` inherit; `bold`, `italic` and `underline` do not, because a bold
panel should not make every label inside it bold.

</details>

<details>
<summary><strong>🧩 Plugin discovery, and ⚡ a 2x faster compressor</strong></summary>

`discoverPlugins` finds installed packages that declare themselves, reads what
they contribute, and says which are unusable and why. **Discovery reads; it
does not execute** — `loadPlugin` is a separate, deliberate call, because a
function that scanned `node_modules` and ran what it found would be a
supply-chain hazard dressed as a convenience. The filesystem is injected, so it
works over anything that can list names and return text.

The compressor's bottleneck turned out not to be where the notes said. A
profile put LZ77 at 11% and the block planner at 13%, while `bytes.push` and
the final `new Uint8Array(array)` conversion came to about **29% with the
collector included**. The sink is a growable typed array now, and Huffman codes
are stored bit-reversed so a nine-bit code is one call instead of nine:

```
deflate/scanlines-48k   1321 → 744 µs   1.78x
deflate/text-18k         550 → 255 µs   2.16x
deflate/level-9         1561 → 685 µs   2.28x
```

**Byte-identical over 6,419 streams** against the published 1.10.4, every one
accepted by `node:zlib`.

</details>

4,767 tests across 58 suites, 100% of statements, functions and lines,
`biome ci` at zero warnings.

## 🤝 Contributing

Contributions welcome! Areas where help is especially appreciated:

- New animation presets (easing, spring physics)
- Additional ASCII fonts (figlet `.flf` parser)
- Terminal capability database entries
- Translations (es, fr, de, ja, ...)
- Real-world example apps
- Chart implementations (Phase 10)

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

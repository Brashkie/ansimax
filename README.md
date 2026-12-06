<div align="center">

<img src="media/ansimax.png" alt="Ansimax logo" width="380"/>

### The ultimate CLI rendering library for Node.js

_Colors • Gradients • Animations • ASCII Art • Pixel Art • Trees • Components • Themes_

[![npm](https://img.shields.io/npm/v/ansimax.svg?style=flat-square&color=cb3837)](https://www.npmjs.com/package/ansimax)
[![Downloads](https://img.shields.io/npm/dm/ansimax.svg?style=flat-square&color=cb3837)](https://www.npmjs.com/package/ansimax)
[![CI](https://img.shields.io/github/actions/workflow/status/Brashkie/ansimax/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/Brashkie/ansimax/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg?style=flat-square)](tsconfig.json)
[![Coverage](https://img.shields.io/badge/coverage-98%25-brightgreen.svg?style=flat-square)](#testing)
[![Tests](https://img.shields.io/badge/tests-4365%20passing-brightgreen.svg?style=flat-square)](#testing)
[![Zero deps](https://img.shields.io/badge/dependencies-0-brightgreen.svg?style=flat-square)](#)
[![Node](https://img.shields.io/badge/Node-%3E%3D18-43853d.svg?style=flat-square)](#requirements)
[![ESM + CJS](https://img.shields.io/badge/ESM%20%2B%20CJS-dual-blueviolet.svg?style=flat-square)](#)
[![Provenance](https://img.shields.io/badge/npm-provenance%20signed-2ea44f.svg?style=flat-square)](https://docs.npmjs.com/trusted-publishers/)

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
| **Test coverage** | ~95% | partial | partial | partial | partial | partial | partial | partial | **100% (4,585 tests)** |

> Comparison reflects what each library officially supports at time of writing. Some libraries can be combined to approach ansimax's feature set, but at the cost of bundle size, version-skew bugs, and inconsistent APIs.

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

- 🎨 **Colors** — Truecolor / 256 / basic with adaptive fallback. NO_COLOR / FORCE_COLOR / TTY detection
- 🌈 **Gradients** — Multi-stop linear, radial, diagonal, arbitrary-angle. Custom presets via `registerPreset`
- 🔠 **ASCII Art** — Banners (`big`/`small` fonts), boxes (6 styles), dividers, logos. Stream API + custom font registry
- 🖼️ **Pixel Art** — Sprites, alpha blending, dithered gradients, canvas with dirty-rect rendering, braille mode (2×4 sub-pixel)
- 🌳 **Trees** — Builder + plain-data API, 4 styles, per-node colors/icons, max-depth, cycle detection, walk/find/map/filter algorithms
- 🎞️ **Animations** — Typewriter, fade, slide, pulse, wave, glitch, reveal. AbortSignal-aware, reducedMotion mode
- ⏳ **Loaders** — 11 spinner styles, animated bars, hierarchical/parallel tasks, countdowns, multi-spinner manager
- 🎬 **Frames** — Sequenced playback with pause/resume/seek, live push-based renderer, drift-corrected timing, morph
- 🧱 **Components** — Tables (ANSI-aware, multi-line cells), badges, status lines, sections, columns, timelines, interactive menus
- 🎨 **Themes** — 8 built-ins (Dracula, Nord, Monokai, Cyberpunk, Pastel, Matrix, Ocean, Sunset). Per-instance isolation, `onChange` listeners, `bg*` helpers
- ⚙️ **Configure** — Centralized config with subscribers, batched updates, `withConfig()` temporary overrides, strict mode
- 🧾 **Prompts** — Text (fuzzy autocomplete + history), password (strength meter), number, confirm, calendar, file picker, multi-field forms and wizards with back/forward. I/O injected, Ctrl+C never exits the process
- 📐 **Constraint layout** — `createSolver`: Cassowary's incremental simplex with required / strong / medium / weak strengths. Declare relations between sizes and the solver finds the assignment; `edit` + `suggest` make a resize a few pivots. `solveSizes` is the one-call shortcut for a strip of panels
- 🧩 **Plugins** — `createRegistry` for namespaced, validated contributions (themes, fonts, animations); `applyPlugin` to load a plain object a package exports and `remove()` to take it back out; `registerCapabilityProvider` to plug a detector in front of terminal detection; `streamRenderer` / `stringRenderer` so output is a parameter
- 🧬 **TUI framework** — `createApp`: a reactive component tree. `signal` / `computed` / `effect` discover dependencies by watching reads, so a write redraws exactly what it should; a tree of nodes with a rectangle each gives Tab focus order and mouse hit-testing. I/O injected, never calls `process.exit`
- 📡 **Event bus & router** — `createEventBus` for the messages a tree cannot route (dispatch from a snapshot, a throwing handler isolated, recursion bounded, `waitFor` to `await` an event); `createRouter` for multi-screen apps — `:param` / `*catch-all` patterns ranked by specificity rather than declaration order, history with guards that can refuse a `back()`, and the current route as a signal so navigating redraws only what renders it
- 📊 **Charts** — bars, lines (Braille, Wu anti-aliased), areas, heatmaps, pies, scatter, box plots, candlesticks, streaming windows — and **axes whose numbers are chosen, not interpolated**: `axisTicks` is Talbot, Lin & Hanrahan's extended Wilkinson algorithm, so a series topping out at 82 is labelled `0 20 40 60 80`
- 🖥️ **Scroll-aware rendering** — `renderFrame({ scroll: true })` spots that a frame is the last one shifted and has the terminal move the rows instead of rewriting them: **11.6x fewer bytes** on a 40-row log. Priced against the plain rendering every frame, so it is never the more expensive of the two
- 🛠️ **Utils** — ANSI primitives, cursor control, terminal hyperlinks (OSC 8), `setTitle`, `safeJson`, `onResize`, debounce/throttle/memoize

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

---

## 🧩 Ecosystem packages

The **ansimax ecosystem** is structured in two tiers — companion packages that extend the core, and independent evolutions that target different platforms.

### `@ansimax/*` — Companion packages

Scoped packages that extend `ansimax` without breaking its zero-dependency promise. Each is published independently but shares ansimax's philosophy and naming.

| Package | Status | Description |
|---|:-:|---|
| `ansimax` | ✅ stable | Terminal-rendering core. Zero dependencies. |
| `@ansimax/image` | 🟡 planned | Image-to-ASCII loader — PNG/JPEG/WebP from file/buffer/URL |
| `@ansimax/cli` | 🟡 planned | Standalone binary — `npx @ansimax/cli demo`, font browser, image converter |
| `@ansimax/fonts` | 🟡 planned | 250+ figlet `.flf` fonts pre-bundled, ready to use |
| `@ansimax/sprites` | 🔴 future | Curated sprite library (animals, UI icons, technical diagrams) |
| `@ansimax/video` | 🔴 future | Video frame extraction → ASCII playback |
| `@ansimax/themes-extra` | 🔴 future | Community-contributed themes pack |

**How they connect:**

```
                ┌─────────────────────────────┐
                │   ansimax  (zero deps)      │  ← core, you always install
                │   • colors, ASCII, panels   │
                │   • types: PixelGrid, etc.  │
                └────────────┬────────────────┘
                             │ peer dependency
        ┌────────────────────┼────────────────────┐
        ▼                    ▼                    ▼
  @ansimax/image      @ansimax/cli         @ansimax/fonts
  (deps: jimp)        (binary)             (data only)
```

Each companion declares `"ansimax": "^X.Y.Z"` as `peerDependency` — semver-coordinated, never duplicated, never out of sync.

### `ansimax-*` — Independent evolutions

Standalone projects that build **alongside** ansimax for different platforms. Not companions — these are separate identities with their own scope and release cycle.

| Package | Status | Description |
|---|:-:|---|
| `ansimax-native` | 🔴 future | **Rust + TS rewrite** of the rendering hot path. Native performance via napi-rs. Same API surface as `ansimax`. |
| `ansimax-web` | 🔴 future | **Browser rendering** layer. ANSI → HTML/CSS conversion + canvas rendering. For demos, docs sites, web terminals. |

**Sub-ecosystems**: each of these can have their own scoped sub-packages (`@ansimax-native/image`, `@ansimax-web/canvas`, etc.) over time.

### Why two naming conventions?

Industry convention used by many mature ecosystems (Babel, Vue, Webpack, etc.):

- **`@scope/*`** = "same project family, coordinated release, same team"
- **`name-*`** = "inspired by / works alongside, independent identity"

By using both, ansimax signals:
- The **core** (`ansimax`) stays small, zero-dep, focused on terminal rendering
- The **ecosystem** (`@ansimax/*`) grows around it as opt-in extensions
- **Evolutions** (`ansimax-native`, `ansimax-web`) explore different platforms without compromising the core

> 💡 **Coming soon**: When `@ansimax/image` or similar packages are released, this section will link to them. Want one of these built sooner? [Open an issue](https://github.com/Brashkie/ansimax/issues) to vote.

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
| ✅ | **6** | Animation engine | 11/11 |
| ✅ | **7** | Progress ecosystem | 10/10 |
| ✅ | **8** | Capability detection | 11/11 |
| ✅ | **9** | Advanced rendering | 13/13 |
| ✅ | **10** | Terminal charts | 11/11 |
| ✅ | **11** | Forms & Input | 9/9 |
| ✅ | **12** | Image & media | 11/11 |
| 🟡 | **13** | Plugin system | 7/8 |
| 🟡 | **14** | Reactivity layer (TUI framework) | 6/8 |
| 🔵 | **15** | AXSS / AXB styling pipeline (ecosystem) | 0/8 |

Each item, with what it covers and the version it shipped in, is in
**[the full roadmap](https://github.com/Brashkie/ansimax/blob/main/docs/roadmap.md)**.

## 🧪 Testing

```bash
npm test              # Run all 4,585 tests
npm run test:watch    # Watch mode
npm run test:coverage # Coverage report
```

Coverage (as of v1.10.4):

| Metric | Score |
|---|:-:|
| **Statements** | 100% |
| **Branches** | ~97% |
| **Functions** | 100% |
| **Lines** | 100% |
| **Total tests** | **4,585** |
| **Test suites** | 54 |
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

## 🏗️ Project Structure

```
ansimax/
├── src/
│   ├── animations/     Typewriter, fade, slide, pulse, wave, glitch, reveal
│   ├── ascii/          Banners, boxes, figlet fonts
│   ├── barcode/        Code 128 and EAN-13
│   ├── buffer/         Virtual screen buffer + z-index layer compositing
│   ├── charts/         Sparklines, bars, braille lines, and the Phase 10 set
│   ├── colors/         Color rendering + gradient engine + Oklab
│   ├── components/     Tables, badges, status, timelines, menus
│   ├── dag/            Topological sort (Kahn) + cycle diagnostics
│   ├── deflate/        DEFLATE, zlib, CRC-32 and Adler-32, from scratch
│   ├── diff/           Line and intra-row damage diffing
│   ├── ecc/            Reed-Solomon over GF(2^8)
│   ├── frames/         Sequenced playback + live renderer + morph
│   ├── fuzzy/          Myers bit-parallel Levenshtein + adaptive prefilter
│   ├── images/         Sprites, canvas, dithering, PNG, JPEG, protocols
│   ├── input/          Key/mouse sequence parsing + keymap dispatch
│   ├── json/           Pretty-printer with cycle handling
│   ├── loaders/        Spinners, progress, tasks, meters, ETA
│   ├── logger/         Levelled logger with themed output
│   ├── markdown/       Terminal markdown + syntax highlighting
│   ├── panels/         Split layouts
│   ├── pipeline/       Plugin stages run in dependency order
│   ├── plugins/        Contribution registries + capability providers + renderers
│   ├── prompts/        Text, password, number, confirm, date, file, forms
│   ├── qr/             QR encoder (all 40 versions, 4 ECC levels, 8 masks)
│   ├── screen/         Cursor and screen control
│   ├── solver/         Cassowary constraint solver + panel sizing
│   ├── sixel/          Sixel encoder (the open DEC inline-image format)
│   ├── themes/         Theme system + 8 built-ins
│   ├── trees/          Tree builder + algorithms
│   ├── tui/            Reactive signals + component tree + app loop
│   ├── tween/          Easings, springs, timelines
│   ├── utils/          ANSI primitives, width machinery, math toolkit
│   └── configure.ts    Global config + subscribers
├── bench/              Zero-dependency benchmark harness + baseline
├── examples/           24 examples (TS) + 2 (JS — ESM & CJS)
└── src/__tests__/      54 test suites, 4,585 tests
```

---

## 📝 Changelog

The latest release follows. Every earlier one, with the examples that came
with it, is in **[the release notes](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.md)**; the terse history is in
**[CHANGELOG.md](https://github.com/Brashkie/ansimax/blob/main/CHANGELOG.md)**.

### v1.10.4 — Scrolling, axes, and a correctness fix that stopped costing anything

- 🖥️ **Phase 9: let the terminal do the scrolling** — a damage-tracked redraw
  emits the rows that changed, which is right for a dashboard and wrong for a
  log: scroll a 40-row list by one line and *every* row differs, so the diff
  rewrites all forty while thirty-nine are already on screen one row up.
  `renderFrame(prev, next, { scroll: true })` recognizes that and has the
  terminal move them — **228,922 → 19,800 bytes over 200 frames of an 80x40
  log, 11.6x fewer**. Recognition is a vote: every row of `next` that also
  occurs in `prev` nominates the shift that would carry it there, and rows too
  common to be evidence abstain. The decision is a byte count, not an
  argument — both renderings are priced and the shorter one is returned, so a
  frame that did not scroll is never made larger. Verified by replaying the
  emitted bytes through a VT that models `DECSTBM` and `SU`/`SD`: 4,320 frame
  transitions, with and without CJK and emoji, every screen equal to the frame
  asked for

```js
import { renderFrame } from 'ansimax';

const prev = Array.from({ length: 6 }, (_, i) => `line ${i} — something different ${i * 31}`);
const next = prev.slice(1).concat(['line 6 — something different 186']);

renderFrame(prev, next).length;                   // 97 bytes — six rows rewritten
renderFrame(prev, next, { scroll: true }).length; // 51 bytes — one row and a scroll
// \x1b[1;6r\x1b[1S\x1b[r … the band, the slide, the margins back
```

- ⚡ **Phase 9: the v1.10.3 width fix now costs less than nothing** — v1.10.3
  fixed a real bug (a run after a wide glyph landed a column out) and the fix
  measured display width, which cost 1.75x. It does not have to: in a row of
  plain ASCII no glyph is two columns wide and none is zero, so an index
  already *is* a column — and that is the common case, not a rare one. Both
  `diffRow` and `renderFrame` now test for it in one pass. **18.9 µs against
  51.1 µs in v1.10.3, and 29.1 µs in the v1.10.2 that was wrong** — faster
  than the broken version, and byte-identical to v1.10.3 over 90,000 random
  rows and 48,000 frames
- 🧮 **Phase 9: the greedy run merge was already optimal** — brute force over
  all 2ⁿ merge choices on 24,000 random rows in four cost models found not one
  case where the greedy answer cost a byte more than the best one, so the code
  did not change. The cost model moved into one shared function, which is what
  keeps the fast and measured paths from disagreeing, and the proof is recorded
  beside it
- 📊 **Phase 10: an axis, and the algorithm that chooses its numbers** — every
  chart drew its data and left the reader to guess the scale. The interesting
  half of closing that is choosing the numbers: "round numbers near the data"
  is four rules in competition, because `0 25 50 75 100` is simpler than
  `0 20 40 60 80 100` and worse if the data stops at 82. `axisTicks` is
  **Talbot, Lin & Hanrahan's extended Wilkinson algorithm** (2010) — the
  labelling R's `pretty`, ggplot and d3 all reach for. Each candidate is scored
  `w·(simplicity, coverage, density, legibility)`; the candidate space is
  infinite, so the search is ordered so each component's maximum is known
  before descending and a branch that cannot win is cut. 2.7 µs, and validated
  against an exhaustive walk of the whole candidate box in all three modes

```js
import { axisTicks, lineChart } from 'ansimax';

axisTicks(0, 82).ticks;                            // [ 0, 20, 40, 60, 80 ]
axisTicks(0, 82, { bounds: 'contain' }).ticks;     // [ 0, 30, 60, 90 ]
axisTicks(1000, 9412, { bounds: 'inside' }).ticks; // [ 1000, 3000, 5000, 7000, 9000 ]

const data = Array.from({ length: 30 }, (_, i) => 50 + 40 * Math.sin(i / 4));
console.log(lineChart(data, { width: 30, height: 6, axis: true }));
```

```
   │⠀⠀⠀⢀⠤⠒⠉⠉⠢⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡠
80 ┤⠀⢀⠔⠁⠀⠀⠀⠀⠀⠈⠢⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡠⠊⠀
60 ┤⡠⠊⠀⠀⠀⠀⠀⠀⠀⠀⠀⠘⢄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡔⠁⠀⠀
40 ┤⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⢢⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⠎⠀⠀⠀⠀
20 ┤⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠑⠢⡀⠀⠀⠀⠀⠀⠀⡔⠁⠀⠀⠀⠀⠀
   │⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠢⢄⣀⣀⠔⠊⠀⠀⠀⠀⠀⠀⠀
   └──────────────────────────────
```

  `withAxes` frames any plot body, with an x rule and optional gridlines that
  fill only blank cells — a space, or the empty Braille cell above — so they
  pass *behind* the data, stepping over escape sequences so a coloured chart
  keeps its colours. `axis: true` is wired into `lineChart`, `areaChart` and
  `scatterPlot`, which already know the bounds they drew to

- 📡 **Phase 14: the event bus** — keys and mouse reports bubble through the
  tree, which is right for input because input has a place it came from, and
  wrong for everything else: a status bar that wants to know when a save
  finished is not an ancestor of the thing that saved. `createEventBus`
  dispatches **from a snapshot**, so a handler that unsubscribes during an
  `emit` does not make the loop skip the next one; **isolates a throwing
  handler**, so one broken listener does not cost another its event; and
  **bounds recursion**, so two handlers emitting each other's event name the
  chain instead of overflowing the stack. Plus `once`, `any` and `waitFor` —
  the bridge to `await`, with an `AbortSignal`, a timeout and a filter. 0.06 µs
  an emit

```js
import { createEventBus } from 'ansimax';

const bus = createEventBus();
const off = bus.on('saved', ({ file }) => console.log('wrote', file));

bus.emit('saved', { file: 'notes.md' });   // → wrote notes.md ; returns 1
off();
bus.emit('saved', { file: 'notes.md' });   // → returns 0

setTimeout(() => bus.emit('ready', 7), 10);
await bus.waitFor('ready');                // 7
```

- 🧭 **Phase 14: the router** — a current match, a history stack and guards,
  with the current route as a **signal**, so a view that reads it is subscribed
  and navigating redraws only what renders the route. Routes are ranked by
  **specificity rather than declaration order**, so `/users/new` beats
  `/users/:id` whichever came first — order-dependent matching lets a route be
  shadowed by one above it, and the symptom is a screen that never appears. A
  guard may refuse or redirect, and a `back()` is a navigation like any other,
  so an unsaved form can refuse it. 0.45 µs a resolve

```js
import { createRouter } from 'ansimax';

const router = createRouter([
  { path: '/', name: 'home' },
  { path: '/users/:id', name: 'user' },
  { path: '/users/new', name: 'new-user' },
]);

router.current.get().route.name;     // 'home'
router.push('/users/new');
router.current.get().route.name;     // 'new-user'  — not 'user'

router.push('/users/42?tab=logs');
router.current.get().params;         // { id: '42' }
router.current.get().query;          // { tab: 'logs' }

router.back();
router.current.get().pathname;       // '/users/new'
```

- 🐛 **Fixed: the extended Wilkinson search scored a labelling that passes
  through zero as one that does not** — the zero bonus is a quarter of the whole
  score and it was decided with a floating-point modulo, so `-0.25 % 0.05` came
  out as `-0.049999999999999996`. Found by checking the pruned search against
  an exhaustive walk of the same candidate box
- 🐛 **Fixed: axis labels rounded to the step's precision** — a skip of `j`
  lets a sequence start at `step / j`, so a first label of `-0.825` needs three
  decimals and got one: duplicate labels with uneven gaps. And the precision
  test used an absolute tolerance, so a step of `5e-10` looked like an integer
  at *no* decimal places and every label on a 1e-9 span printed the same number
- 🐛 **Fixed: a router's default initial path was the first route *as ranked***
  — and ranking puts the narrowest pattern first, so a router declared with
  `/` at the top started on `/users/new`
- 🧹 **Cleanup** — two unreachable guards removed from `scrollPlan` rather than
  covered, with the comment now saying why instead of the code pretending
  otherwise; a tick landing a row past the end of a plot clamped to the nearest
  row rather than dropped; `withAxes` walking its ticks top-down, since
  ascending-with-first-wins put the lowest label on the top row of a one-row
  chart; an x rule that was a column short of the plot above it; and
  `isAsciiText` shared from `utils/helpers` rather than written twice

4,585 tests green across 54 suites, 100% of statements, functions and lines,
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

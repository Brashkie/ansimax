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
| **Test coverage** | ~95% | partial | partial | partial | partial | partial | partial | partial | **100% (4,365 tests)** |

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
| ✅ | **9** | Advanced rendering | 11/11 |
| ✅ | **10** | Terminal charts | 10/10 |
| ✅ | **11** | Forms & Input | 9/9 |
| ✅ | **12** | Image & media | 11/11 |
| 🟡 | **13** | Plugin system | 7/8 |
| 🟡 | **14** | Reactivity layer (TUI framework) | 4/8 |
| 🔵 | **15** | AXSS / AXB styling pipeline (ecosystem) | 0/8 |

Each item, with what it covers and the version it shipped in, is in
**[the full roadmap](https://github.com/Brashkie/ansimax/blob/main/docs/roadmap.md)**.

## 🧪 Testing

```bash
npm test              # Run all 4,365 tests
npm run test:watch    # Watch mode
npm run test:coverage # Coverage report
```

Coverage (as of v1.10.3):

| Metric | Score |
|---|:-:|
| **Statements** | 100% |
| **Branches** | ~97% |
| **Functions** | 100% |
| **Lines** | 100% |
| **Total tests** | **4,365** |
| **Test suites** | 50 |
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
└── src/__tests__/      50 test suites, 4,365 tests
```

---

## 📝 Changelog

The latest release follows. Every earlier one, with the examples that came
with it, is in **[the release notes](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.md)**; the terse history is in
**[CHANGELOG.md](https://github.com/Brashkie/ansimax/blob/main/CHANGELOG.md)**.

### v1.10.3 — Phase 9 sharpened, Phase 13 nearly closed

- 📐 **Phase 14: a constraint solver** — `createSolver` is Cassowary, the
  incremental simplex Apple's Auto Layout uses, and the hardest item in this
  project's algorithm catalogue. Declare relations between sizes (`a == b`,
  `sidebar >= 20`, `left == total × 0.3`) with required / strong / medium /
  weak strengths, and the solver finds the assignment that holds every required
  one and misses the soft ones in proportion to how hard they pull. `edit` +
  `suggest` make a resize a few pivots rather than a re-solve, and `solveSizes`
  is the one-call shortcut for a strip of panels. **Validated against a
  brute-force search over the same linear program** — 120 random systems, the
  true optimum on every one — plus the canonical midpoint case, the strength
  boundary pinned on both sides, order independence from four insertion orders,
  and 300 random systems checking that no required constraint is ever violated
- 🐛 **Fixed: `renderFrame` placed every run after a wide glyph in the wrong
  column** — present since v1.8.0, not new here. An edit's column is an index
  into the row's characters, and a terminal advances by how wide a glyph
  *draws*, so a CJK ideograph or an emoji put everything after it a column out.
  Worse, a run that *changes* a glyph's width moves every cell after it, which
  the diff calls unchanged because their characters are. Found by replaying
  frames through a VT that advances by display width: of 17,558 rows of mixed
  CJK, emoji and ASCII the old renderer got **5,113 wrong and the new one gets
  none**
- ⚡ **A long list now costs its window, not its length** — `viewport` decides
  which slice is on screen in constant time, so a view slices its data and
  draws only that. A 10,000-row list over 200 frames went from **26,016 ms to
  70 ms (371x)**, and the windowed figure barely moves with the list's length,
  which is the point. It holds no state: the window is *derived* from the
  cursor, so the two cannot drift apart — the bug every stored scroll offset
  eventually has. 149,432 cases check that the cursor is always inside the
  window, that one step scrolls at most one row, and that the margin gives way
  at the ends rather than leaving a gap
- ⚡ **Every frame can emit fewer bytes, if you ask** — `diffRow` priced a cursor move at a
  flat seven bytes; the real cost depends on the jump, and after writing a run
  the cursor is already on that row, so the next one is reached with a relative
  `CUF` for three or four. Behind `relativeMoves: true`, because an absolute
  move re-states the coordinate and so corrects any disagreement about where
  the cursor is, while a relative one carries it forward — and the **default is
  byte-identical to v1.10.2**. Turned on: a 24×8 table where every cell shifted
  emits **1,362 → 1,042 bytes (23% less)**, a dashboard **24% less**, and a
  list whose cursor moves one line **0%**, because a row's first move is
  absolute either way. Verified by replaying the escapes through a VT and
  comparing 19,224 rows cell by cell in both modes
- 🖥️ **The app follows the terminal** — `createApp` took its size once and kept
  it, so a resize left a frame that no longer fitted. It now listens on the
  *output stream* rather than `process.stdout`, which is what lets a test drive
  one, and repaints whole rather than diffing against a frame the reflow
  invalidated. A pinned dimension stays pinned: that was a decision
- ⚡ **Myers across two registers: `fuzzyDistance` up to 8.37x** — a 33-character
  pattern used to fall off a cliff into the O(m·n) table. The recurrence is
  bitwise but for one addition, and the carry is the only thing the low word
  has to say to the high one. 33 chars **16 → 3.6 µs**, 64 chars **36 → 4.4 µs**,
  and the cost stops tracking the pattern's length. **`fuzzySearch` is
  unchanged (0.99x)** — its cost is the prefilter, not the comparison, and that
  belongs in the open rather than buried. 7,589 comparisons against a plain DP
  agree exactly
- 🧩 **Phase 13: four of its five open items** — a plugin is a plain object a
  package exports, so contributing two themes needs no dependency on ansimax.
  `createRegistry` gives themes, fonts and animations one namespaced, validated
  store instead of three near-copies, with contributions at `scope/name` so two
  packages shipping a `dracula` theme cannot take each other's slot;
  `applyPlugin` validates everything before registering anything and hands back
  a `remove()` that takes back exactly what it added;
  `registerCapabilityProvider` plugs a detector in front of
  `detectCapabilities`, with `withCapabilities` forcing a profile for a test;
  `streamRenderer` and `stringRenderer` give output-as-a-parameter a name, the
  second turning a rendering into a value to assert on or snapshot
- 🐛 **Fixed: Phase 14 was described as a Cassowary constraint solver** in three
  changelog entries and in the source. That word is nowhere in the roadmap —
  Phase 14 is the reactivity layer, which v1.10.2 shipped, and four of its eight
  items were complete while recorded as zero. Corrected and ticked
- 🐛 **Fixed: a zero-height window claimed to be at the bottom** of a list with
  rows in it. Caught by the invariant sweep, not by reading the code
- 🧹 **Removed** — `_distanceWith` in `fuzzy`, left with nothing to do once the
  matcher was hoisted out of the search loop, and an unreachable `gap === 0`
  case in `diffRowCost`
- 📄 **The README is 31 KB instead of 153 KB** — GitHub defers a README that
  large to a client-side fetch, so an AI or any reader without JavaScript got a
  `Loading` placeholder, and npm truncated it at 64 KB mid-sentence. The
  showcase, roadmap and per-release notes moved to `docs/`, bilingual, with
  nothing dropped
- 🧪 **4,293 tests** across 49 suites, 100% of statements, functions and lines,
  `biome ci` at zero warnings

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

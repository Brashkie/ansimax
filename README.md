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
[![Tests](https://img.shields.io/badge/tests-4175%20passing-brightgreen.svg?style=flat-square)](#testing)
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
| **Test coverage** | ~95% | partial | partial | partial | partial | partial | partial | partial | **100% (4,175 tests)** |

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
- 🧬 **TUI framework** — `createApp`: a reactive component tree. `signal` / `computed` / `effect` discover dependencies by watching reads, so a write redraws exactly what it should; a tree of nodes with a rectangle each gives Tab focus order and mouse hit-testing. I/O injected, never calls `process.exit`
- 🛠️ **Utils** — ANSI primitives, cursor control, terminal hyperlinks (OSC 8), `setTitle`, `safeJson`, `onResize`, debounce/throttle/memoize

---

## 📸 Showcase

### Colors & Gradients

<img src="media/colors.png" alt="Colors and gradients" />

```js
import { color, gradient, rainbow } from 'ansimax';

// Basic colors
console.log(color.red('red'), color.green('green'), color.blue('blue'));

// Style modifiers
console.log(color.bold('bold'), color.italic('italic'), color.underline('underlined'));

// Multi-stop gradient
console.log(gradient('fire to ocean', ['#ff6b6b', '#feca57', '#48dbfb']));

// Built-in rainbow preset
console.log(rainbow('built-in rainbow preset'));
```

### Animated Gradients (v1.2.0)

<img src="media/animated-gradients.gif" alt="Animated gradients preview" />

```js
import { animateGradient, sleep } from 'ansimax';

// Color flow animation — runs until you call stop()
const ctrl = animateGradient('Loading...', ['#ff79c6', '#bd93f9', '#8be9fd'], {
  duration: 2000,    // ms per cycle
  fps: 30,
  direction: 'forward',  // or 'reverse'
});

await sleep(3000);
ctrl.stop();

// v1.2.2: await directly (no .done needed)
await animateGradient('Done!', ['#50fa7b', '#bd93f9'], {
  infinite: false, cycles: 2, duration: 800,
});
```

### Easing Curves (v1.2.0)

<img src="media/easing_curves.png" alt="Easing curves preview" />

```js
import { gradient } from 'ansimax';

const stops = ['#ff79c6', '#bd93f9', '#8be9fd'];

// Five built-in easings + custom function support
console.log(gradient('hello world', stops, { easing: 'linear' }));
console.log(gradient('hello world', stops, { easing: 'ease-in' }));
console.log(gradient('hello world', stops, { easing: 'ease-out' }));
console.log(gradient('hello world', stops, { easing: 'ease-in-out' }));
console.log(gradient('hello world', stops, { easing: 'cubic-bezier' }));

// Or pass your own easing function (t → eased t, both in [0,1])
console.log(gradient('hello world', stops, { easing: (t) => t * t * t }));
```

### Conic Gradients (v1.2.0)

<img src="media/conic_gradients.png" alt="Conic gradients preview" />

```js
import { gradientRect } from 'ansimax';

// Radial sweep around center — rainbow wheel
console.log(gradientRect({
  width: 30, height: 15,
  colors: ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ff0000'],
  style: 'conic',
  startAngle: 0,   // rotation angle in degrees
  dither: 'bayer',
}));
```

### Reusable Gradients (v1.2.3)

<img src="media/reusable-gradients.gif" alt="Reusable gradients preview" />

```js
import { createGradient, reverseGradient, ascii } from 'ansimax';

// Pre-resolve hex stops once — significantly faster for repeated use
const fire = createGradient(['#ff5555', '#ffb86c', '#f1fa8c']);

console.log(fire('First line'));
console.log(fire('Second line'));
console.log(fire('Third line'));

// Use as a colorFn for banners — same ColorFn signature
console.log(ascii.banner('FIRE', { colorFn: fire }));

// v1.2.4: inspect metadata
console.log('Stops:', fire.stops);             // → ['#ff5555', '#ffb86c', '#f1fa8c']
console.log('Resolved:', fire.resolvedStops);  // → [{r:255,g:85,b:85}, ...]

// v1.2.4: reverse a gradient (preserves default options)
const ice = reverseGradient(fire);
console.log(ice('Cool side'));

// Per-call options still work — perfect for animation
for (let p = 0; p < 1; p += 0.05) {
  process.stdout.write('\r' + fire('flowing', { phase: p }));
  await new Promise((r) => setTimeout(r, 50));
}
```

### ASCII Art

<img src="media/ascii_art.png" alt="ASCII art" />

```js
import { ascii, gradient } from 'ansimax';

console.log(ascii.banner('HELLO', {
  font: 'big',
  align: 'center',
  colorFn: (t) => gradient(t, ['#ff79c6', '#bd93f9']),
}));

console.log(ascii.box('Rainbow box!', { padding: 1, borderStyle: 'rounded' }));
```

### Image → ASCII (v1.2.5)

<div align="center">
  <img src="media/image-ascii-original.png" alt="Original photo" width="40%" />
</div>

<table>
  <tr>
    <td align="center">
      <img src="media/image-ascii-1.png" alt="Monochrome mode" /><br/>
      <sub><b>1. Monochrome</b></sub>
    </td>
    <td align="center">
      <img src="media/image-ascii-2.png" alt="Color + Floyd-Steinberg dithering" /><br/>
      <sub><b>2. Color + Floyd-Steinberg</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="media/image-ascii-3.png" alt="Edge detection (Sobel)" /><br/>
      <sub><b>3. Edge detection (Sobel)</b></sub>
    </td>
    <td align="center">
      <img src="media/image-ascii-4.png" alt="Face mode for portraits" /><br/>
      <sub><b>4. Face mode (portraits)</b></sub>
    </td>
  </tr>
</table>

```js
import { ascii } from 'ansimax';
import sharp from 'sharp';

// Get raw RGB pixels from any image library — example using `sharp`.
// You can use jimp, pngjs, canvas, or any decoder. Ansimax stays zero-deps.
const { data, info } = await sharp('./photo.png')
  .raw()
  .toBuffer({ resolveWithObject: true });

// Convert raw RGB buffer → PixelGrid (a 2D array of { r, g, b } objects)
const pixels = [];
for (let y = 0; y < info.height; y++) {
  const row = [];
  for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * info.channels;
    row.push({ r: data[i], g: data[i + 1], b: data[i + 2] });
  }
  pixels.push(row);
}

// Now use ansimax — multiple ways:

// 1. Monochrome
console.log(ascii.fromImage(pixels, { width: 80 }));

// 2. Color + Floyd-Steinberg dithering + detailed ramp
console.log(ascii.fromImage(pixels, {
  width: 100,
  color: true,
  dither: 'floyd-steinberg',
  ramp: 'detailed',
}));

// 3. Edge-detection mode (line art)
console.log(ascii.fromImage(pixels, {
  width: 80,
  edgeDetect: 'sobel',
  edgeThreshold: 50,
  ramp: 'blocks',
}));

// 4. Face mode for portraits (boosts midtone contrast)
console.log(ascii.fromImage(pixels, {
  width: 60,
  ramp: 'detailed',
  faceMode: true,
}));
```

### Figlet Fonts (v1.2.5)

```js
import { readFileSync } from 'node:fs';
import { parseFiglet, ascii, gradient } from 'ansimax';

// Download fonts from http://www.figlet.org/fontdb.cgi
const font = parseFiglet(readFileSync('./standard.flf', 'utf8'));

console.log(ascii.figletText('Hello!', font));

// With color
console.log(ascii.figletText('STYLE', font, {
  colorFn: (t) => gradient(t, ['#ff79c6', '#bd93f9', '#8be9fd']),
}));
```

### Trees

<img src="media/trees.png" alt="Trees" />

```js
import { tree, color } from 'ansimax';

const project = tree({ label: 'my-app', icon: '📦', color: color.bold });
const src = project.add({ label: 'src', icon: '📁' });
src.addLeaf({ label: 'index.ts', icon: '📄' });
src.addLeaf({ label: 'app.ts',   icon: '📄' });

console.log(project.render({
  style: 'rounded',
  palette: [color.cyan, color.green, color.magenta],
  guideColor: color.dim,
}));
```

### Pixel Art & Canvas

<img src="media/pixel_art.png" alt="Pixel art" />

```js
import { images, createCanvas, gradientRect, SPRITES } from 'ansimax';

// Built-in sprite
console.log(images.sprite('heart'));

// Smooth gradient with Bayer dither
console.log(gradientRect({
  width: 50, height: 4,
  colors: ['#ff6b6b', '#feca57', '#48dbfb'],
  dither: 'bayer',
}));

// Custom canvas
const c = createCanvas(40, 10);
c.fill({ r: 18, g: 18, b: 38 });
c.drawCircle(20, 5, 4, { r: 255, g: 200, b: 0 }, true);
const starSprite = SPRITES.star;
if (starSprite) c.drawSprite(2, 2, starSprite.pixels);
c.print();
```

### Components

<img src="media/components.png" alt="Components" />

```js
import { components, color } from 'ansimax';

console.log(components.table([
  ['Module',     'Status',                'Coverage'],
  ['colors',     color.green('● ready'),  '100%'],
  ['animations', color.green('● ready'),  '100%'],
  ['loaders',    color.green('● ready'),  '100%'],
], { borderStyle: 'rounded' }));

console.log(components.badge('VERSION', 'v1.7.0'));
console.log(components.badge('BUILD',   'passing'));
```

### Timeline

<img src="media/timeline.png" alt="Timeline" />

```js
import { components } from 'ansimax';

console.log(components.timeline([
  { label: 'Project init',   done: true,  time: '10:00' },
  { label: 'Build pipeline', done: true,  time: '10:15' },
  { label: 'Run tests',      done: false, time: '10:32' },
  { label: 'Deploy to npm',  done: false },
]));
```

### Loaders & Progress

<img src="media/loaders.png" alt="Loaders and progress bars preview" />

```js
import { loader, sleep } from 'ansimax';

// Spinner with success/failure
const stop = loader.spin('Loading...', { color: '#bd93f9' });
await sleep(1500);
stop('Done!', true);   // ✓ green icon

// Animated progress bar
await loader.progressAnimate(100, 'Downloading', {
  color: '#50fa7b', delay: 25,
});

// Hierarchical tasks with parallel execution
await loader.tasks([
  {
    text: 'Build',
    fn: async () => await sleep(500),
    subtasks: [
      { text: 'TypeScript', fn: async () => await sleep(800) },
      { text: 'Bundle',     fn: async () => await sleep(600) },
    ],
  },
  { text: 'Test', fn: async () => await sleep(700) },
], { parallel: true });
```

### Animations

<img src="media/animations-1.gif" alt="Animations preview" />

```js
import { animate, gradient, sleep } from 'ansimax';

await animate.typewriter('Welcome to the deployment wizard...', {
  speed: 30,
  colorFn: (t) => gradient(t, ['#bd93f9', '#ff79c6']),
});

await animate.fadeIn('Loading complete', { duration: 600 });

// Race steps against a timeout — never hang
await animate.parallel([
  async () => await sleep(500),   // simulated network check
  async () => await sleep(700),   // simulated database check
  async () => await sleep(400),   // simulated auth check
], { timeout: 5000 });
```

### Themes

<img src="media/themes.png" alt="Themes" />

```js
import { themes, createTheme } from 'ansimax';

// Built-in themes
themes.use('dracula');
console.log(themes.primary('hello'));

// Listen for changes
const off = themes.onChange((newTheme, oldTheme) => {
  console.log(`Theme: ${oldTheme.name} → ${newTheme.name}`);
});

// Multi-tenant: each instance fully isolated
const tenantA = createTheme('nord');
const tenantB = createTheme('matrix');

// Define a custom theme and register it ONLY in tenantA
tenantA.register('custom', {
  name: 'Custom',
  primary:   '#ff5e5e',
  secondary: '#5e5eff',
  accent:    '#5eff5e',
  success:   '#10b981',
  warning:   '#fbbf24',
  error:     '#ef4444',
  info:      '#06b6d4',
  muted:     '#6b7280',
  bg:        '#1e293b',
  surface:   '#334155',
  text:      '#f1f5f9',
  gradient:  ['#ff5e5e', '#5eff5e', '#5e5eff'],
});

console.log('tenantA themes include custom?', tenantA.list().includes('custom'));
console.log('tenantB themes include custom?', tenantB.list().includes('custom'));
//                                            ↑ false — full isolation
```

### Panels — Split Layouts (v1.3.0)

<img src="media/panels.png" alt="Panels and split layouts preview" />

```js
import { panels, ascii } from 'ansimax';

// Side-by-side columns
const left  = ascii.box('Sidebar',   { borderStyle: 'rounded' });
const right = ascii.box('Main view', { borderStyle: 'rounded' });

console.log(panels.vsplit([left, right], { gap: 2, align: 'center' }));

// Vertical stacking
console.log(panels.hsplit([
  '── Application ──',
  ascii.box('Body content'),
  '── Footer ──',
], { gap: 1, align: 'center' }));

// Nested — sidebar + main inside an app shell
console.log(panels.hsplit([
  '── My App ──',
  panels.vsplit([
    ascii.box('Sidebar', { width: 20 }),
    ascii.box('Main',    { width: 40 }),
  ], { gap: 2 }),
  '── End ──',
]));
```

### JSON Pretty-print (v1.3.0)

<img src="media/json_pretty.png" alt="JSON pretty-print preview" />

```js
import { json } from 'ansimax';

// Colored, depth-aware pretty-printing
console.log(json.pretty({
  name: 'ansimax',
  version: '1.3.0',
  features: ['colors', 'gradients', 'panels'],
  stats: { tests: 2000, coverage: 0.98 },
  active: true,
}));

// Depth limit — collapses deep objects to {...}
const deeplyNested = { a: { b: { c: { d: { e: 'too deep' } } } } };
console.log(json.pretty(deeplyNested, { maxDepth: 2 }));

// Item limit — huge arrays show "... (N more)"
const largeArray = Array.from({ length: 50 }, (_, i) => `item_${i}`);
console.log(json.pretty(largeArray, { maxItems: 5 }));

// Circular references handled gracefully
const obj = { name: 'foo' };
obj.self = obj;
console.log(json.pretty(obj));   // → "self": [Circular]
```

### Inline Charts (v1.6.6 · v1.7.1)

```js
import { sparkline, bar, histogram, lineChart } from 'ansimax';

// Sparkline — one block char per value, auto-scaled
console.log(sparkline([1, 5, 2, 8, 3, 7, 9, 4]));   // ▁▅▂▇▃▆█▄

// Bar — a 0..1 fraction to a filled bar (not an absolute value)
console.log(bar(0.66, { width: 20 }));

// Histogram — labelled rows, scaled to the max value
console.log(histogram([
  { label: 'GET',  value: 1240 },
  { label: 'POST', value: 430 },
  { label: 'PUT',  value: 85 },
]));

// Braille line chart — 8× sub-pixel, optional Wu anti-aliasing
const wave = Array.from({ length: 60 }, (_, i) => Math.sin(i / 6));
console.log(lineChart(wave, { width: 40, height: 8, antialias: true }));
```

### Chart Types (v1.10.0 — Phase 10 complete)

```js
import {
  barChart, areaChart, heatmap, pieChart, scatterPlot,
  boxPlot, candlestick, createStreamChart, composePlots,
} from 'ansimax';

// Grouped or stacked bars, vertical or horizontal. Stacked series are shaded
// (█▓▒░) when no colorFn is given, so they stay readable without color.
console.log(barChart([
  { name: 'pass', values: [42, 38, 55] },
  { name: 'fail', values: [3, 9, 2] },
], { mode: 'stacked', height: 10, labels: ['v1', 'v2', 'v3'] }));

// Area chart — eighth-blocks for sub-cell precision, fraction-aware colorFn
const wave = Array.from({ length: 120 }, (_, i) => Math.sin(i / 9) * 40 + 50);
console.log(areaChart(wave, { width: 60, height: 10 }));

// Heatmap — any 2D grid, ragged rows and holes allowed
console.log(heatmap([[0, 3, 9], [5, 5, 1], [2, 8, 4]], { cellWidth: 3 }));

// Pie / donut — divides horizontal distance by the cell aspect so it reads round
console.log(pieChart([
  { label: 'cache', value: 61 },
  { label: 'disk',  value: 27 },
  { label: 'net',   value: 12 },
], { radius: 9, donut: true }));

// Scatter — a Braille canvas, so one cell holds up to 8 points
console.log(scatterPlot(
  Array.from({ length: 400 }, (_, i) => [i, Math.random() * i]),
  { width: 60, height: 14 },
));

// Box plot and candlestick
console.log(boxPlot([12, 15, 19, 22, 24, 31, 48], { label: 'p95', width: 44 }));
console.log(candlestick([
  { open: 11, high: 14, low: 10, close: 13 },
  { open: 13, high: 13, low: 9,  close: 10 },
], { height: 10 }));

// Rolling window for a live feed — push and re-render
const stream = createStreamChart({ width: 60, height: 8 });
stream.push(42).push(51);
console.log(stream.render());

// Dashboard — panels padded to a common width, ANSI discounted when measuring
console.log(composePlots([
  { title: 'latency', content: areaChart(wave, { width: 28, height: 6 }) },
  { title: 'errors',  content: barChart([3, 9, 2, 7], { height: 6 }) },
], { columns: 2, gap: 3 }));
```

Every one is a pure function from data to a string: no I/O, no terminal
queries, no dependencies. They take the scale in one pass (`minMax`), so a
series of a million samples renders instead of throwing a stack overflow.

### Bar Codes, Sixel & Image Codecs (v1.10.0 — Phase 12 complete)

```js
import {
  encodeCode128, encodeEAN13, renderBarcode, ean13CheckDigit,
  encodeSixel, encodeSixelDetailed, medianCutPalette,
  decodePNG, encodePNG, renderImageAuto,
  encodeKittyImage, encodeITerm2Image,
  deflate, inflate, crc32, adler32,
  detectCapabilities,
} from 'ansimax';

// ── Linear bar codes ────────────────────────────────────
console.log(renderBarcode('ANSIMAX-1.10', { height: 6 }));
console.log(renderBarcode('978020137962', { format: 'ean13', height: 6 }));

console.log(ean13CheckDigit('978020137962'));   // → 4
console.log(encodeEAN13('978020137962').text);  // → '9780201379624'
console.log(encodeEAN13('978020137962').width); // → 95  (always)
console.log(encodeCode128('1234').values);      // start C, 12, 34, checksum, stop

// ── Encode and decode an image ──────────────────────────
// A real program would read a file here; this builds a grid so the snippet
// runs on its own. `encodePNG` and `decodePNG` are a round trip.
const grid = Array.from({ length: 24 }, (_, y) =>
  Array.from({ length: 48 }, (_, x) => ({ r: x * 5, g: y * 10, b: 160 })));

const file = encodePNG(grid);                   // a complete PNG, bytes
const { pixels, width, height } = decodePNG(file);
console.log(width, height);                     // 48 24

// …then render it with whatever the terminal can take. renderImageAuto
// returns { output, method, detectedProtocol }, not a bare string.
console.log(renderImageAuto(pixels, { asciiWidth: 60 }).output);

// ── Sixel, where the terminal supports it ───────────────
if (detectCapabilities().imageProtocol === 'sixel') {
  process.stdout.write(encodeSixel(pixels, { maxColors: 64 }));
}

// One palette across an animation's frames, so the terminal is not
// redefining 64 colour registers every frame:
const animation = [grid, grid.slice().reverse()];
const first = encodeSixelDetailed(animation[0], { maxColors: 64 });
for (const frame of animation.slice(1)) {
  encodeSixel(frame, { palette: first.palette });
}

// ── Vendor protocols: opt-in, never automatic ───────────
const caps = detectCapabilities();
if (caps.imageProtocol === 'kitty') {
  process.stdout.write(encodeKittyImage(pixels, { png: true }));
} else if (caps.imageProtocol === 'iterm2') {
  process.stdout.write(encodeITerm2Image(pixels, { width: 40 }));
}

// ── The compression layer, usable on its own ────────────
const packed = deflate(new TextEncoder().encode('...'), { level: 9 });
console.log(inflate(packed).length);            // → the bytes back
console.log(crc32(new TextEncoder().encode('123456789')).toString(16));  // → 'cbf43926'
console.log(adler32(new TextEncoder().encode('abc')));                   // → 38600999

// ── Palette work ────────────────────────────────────────
const palette = medianCutPalette(pixels, { maxColors: 32 });
console.log(palette.length);                    // 32

// …and write it back out
import { writeFileSync } from 'node:fs';
writeFileSync('out.png', encodePNG(pixels, { level: 9 }));
```

Every codec here is written out rather than depended on, and every one was
checked against an outside implementation before it was believed:

| Piece | How it was verified |
| --- | --- |
| Code 128 | all 107 symbol patterns diffed module-by-module against a reference encoder; 4,000 random payloads round-tripped through an independent decoder, at identical module width |
| EAN-13 | 3,000 codes byte-identical to a reference encoder, all ten first-digit parity rows covered |
| DEFLATE | 2,500 random inputs across nine shapes and all ten levels, both directions, against `node:zlib` |
| PNG | 15 non-interlaced variants from Pillow decoded pixel-exact, plus 6 genuinely Adam7-interlaced ones from ImageMagick checked against pngjs (Pillow ignores `interlace=True`, so that path went unexercised until the files came from elsewhere); our own files read back exactly by pngjs, UPNG *and* Pillow |
| JPEG | 124 files against libjpeg: average error per channel 0.02 at 4:4:4, 0.58 at 4:2:2, 0.73 at 4:2:0 (jpeg-js, as a control on the same files: 0.85 / 13.33 / 21.25) |
| Sixel | 400 random images decoded by an external decoder — every pixel came back as exactly the palette entry the encoder chose |
| base64 | identical to Node's `Buffer` over 3,000 random buffers |

### Fuzzy Matching (v1.7.2)

```js
import { fuzzySearch, fuzzyDistance } from 'ansimax';

// Typo-tolerant ranking (Myers bit-parallel Levenshtein)
const cmds = ['commit', 'config', 'checkout', 'clone', 'clean'];
console.log(fuzzySearch('comit', cmds).map((r) => r.value));   // ['commit']

// Raw edit distance to the best-matching substring
console.log(fuzzyDistance('confg', 'config file'));            // 1
```

### Virtual Buffer & Layers (v1.8.0 · v1.8.1)

```js
import { createScreenBuffer, renderFrame, compositeLayers } from 'ansimax';

// Compose a frame off-screen, then emit only the changed cells
const buf = createScreenBuffer(20, 3);
buf.text(0, 0, 'health: 100');
const prev = buf.rows();
buf.text(8, 0, ' 90');
process.stdout.write(renderFrame(prev, buf.rows()));   // only the changed run

// Overlap panels by z-index — a space is transparent, so lower layers show
const bg   = { content: ['..........', '..........', '..........'], z: 0 };
const card = { content: ['+--+', '|hi|', '+--+'], x: 3, y: 0, z: 1 };
console.log(compositeLayers([bg, card], 10, 3).join('\n'));
```

### Plugin Pipeline (v1.8.0)

```js
import { createPipeline } from 'ansimax';

// Named stages ordered by their `after` deps (register in any order)
const p = createPipeline()
  .use({ name: 'upper', after: ['trim'], run: (s) => s.toUpperCase() })
  .use({ name: 'trim', run: (s) => s.trim() });

console.log(await p.run('  hi  '));   // 'HI'
console.log(p.order());               // ['trim', 'upper']
```

### Capability Detection (v1.8.1)

```js
import { detectCapabilities } from 'ansimax';

// One consolidated, side-effect-free snapshot of the terminal
const caps = detectCapabilities();
console.log(caps.colorDepth);   // 'none' | 'basic' | '256' | 'truecolor'
console.log(caps.isTTY, caps.isCI, caps.ciProvider);

if (caps.colorDepth === 'truecolor') {
  // ...use rich 24-bit gradients
}

// Terminal size (with the classic 80×24 fallback)
console.log(`${caps.columns}×${caps.rows}`);

// OSC 8 clickable-hyperlink support (v1.9.1)
console.log(caps.hyperlinks);   // true on iTerm2, WezTerm, VS Code, kitty, …
```

### QR Codes (v1.10.0)

```js
import { encodeQR, renderQR, qrCapacity } from 'ansimax';

// Straight to the terminal — half-blocks pack two module rows per line
console.log(renderQR('https://npmjs.com/package/ansimax'));

// Inspect the symbol
const qr = encodeQR('https://example.com', { level: 'Q' });
qr.version;   // → 3
qr.size;      // → 29   (version * 4 + 17)
qr.mask;      // → lowest-penalty mask of the eight
qr.mode;      // → 'byte'
qr.modules[0][0];  // → true  (top-left finder is dark)

// How much fits
qrCapacity(1, 'L', 'numeric');  // → 41
qrCapacity(40, 'L', 'byte');    // → 2953

// On a light terminal background
console.log(renderQR('hello', { level: 'H', quiet: 4, invert: true }));
```

Output of the first line:

```
█████████████████████████████████
██ ▄▄▄▄▄ █▀▄▄▄▀▀▄██▀▄ ▀█ ▄▄▄▄▄ ██
██ █   █ ██▀▀ █▀█▄▀█▀▄▄█ █   █ ██
██ █▄▄▄█ █▄▀▀█ ▄▀▀ █  ▀█ █▄▄▄█ ██
██▄▄▄▄▄▄▄█▄█▄▀▄█▄▀▄▀ █▄█▄▄▄▄▄▄▄██
██ ▀▄█ █▄▀▀██▀▄▀█▀  ██ █▀█▄▀█▄▀██
██▀▄  ▄▄▄▀█ ▄  ▀ ▄ ▀▀▀██ ▀▀█▄ ▄██
██▀ ▄██▄▄█▀▄▀▀██  ▄▄▄█ ▀ ██ █▄ ██
██ ▀▀ ██▄█▄▄█ ▄▄█▀▄ ▀▀▄ ▀▄  █ ▄██
██▄▀ ▀▄█▄▀█▄▄ ▄▀█▄▀ ██▀  ██ ▀▄ ██
██▄▀  ▄▄▄ ▄█▄▀ ▀ ▀█▀ █▀█ ▀▄▀█ ▄██
██▄█▄▄██▄█▀ ▄███ █ ▄█  ▄▄▄ █▀▀▀██
██ ▄▄▄▄▄ ██  ▄ ▄█▀▀ █  █▄█  █▄▄██
██ █   █ █▄ ▀▀ ▀█▄  ▀█▄▄▄▄ █▀▀ ██
██ █▄▄▄█ █▄   ▄  ▀█   ▀█▀  ▄█▀▄██
██▄▄▄▄▄▄▄█▄▄██▄██▄▄▄█▄▄▄█▄███▄▄██
▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀
```

Levels recover roughly 7% (`'L'`), 15% (`'M'`), 25% (`'Q'`) and 30% (`'H'`) of
a damaged symbol; stronger correction needs a larger version for the same
payload.

### Keyboard & Mouse Input (v1.9.0 — matcher v1.9.1, keymap v1.9.3)

```js
import { parseKey, parseMouse, matchKey } from 'ansimax';

// Decode raw terminal input sequences into structured events (pure functions)
parseKey('\x1b[A');     // { name: 'up',    ctrl: false, meta: false, shift: false, ... }
parseKey('\x1b[1;5C');  // { name: 'right', ctrl: true,  ... }   (Ctrl+Right)
parseKey('\x03');       // { name: 'c',     ctrl: true,  ... }   (Ctrl+C)

parseMouse('\x1b[<0;10;5M');  // { x: 10, y: 5, button: 'left', action: 'down', ... }
parseMouse('\x1b[<64;3;3M');  // { x: 3,  y: 3, button: 'none', action: 'wheel', wheel: 'up' }

// Match a decoded key against a keybinding string — no manual flag checks
matchKey(parseKey('\x03'),      'ctrl+c');    // true
matchKey(parseKey('\x1b[1;2A'), 'shift+up');  // true
matchKey(parseKey('q'),         'ctrl+q');    // false
```

One `data` event often carries several keypresses — a held arrow key, a fast
typist, a paste. `parseKey` decodes exactly one sequence, so `parseKeys` splits
the chunk first:

```js
import { parseKeys, splitSequences, parseKey, parseMouse } from 'ansimax';

parseKeys('\x1b[A\x03').map((k) => k.name);  // ['up', 'c']
parseKeys('hi').map((k) => k.name);          // ['h', 'i']

// splitSequences is the raw tokenizer — lossless, and it keeps mouse
// reports and astral-plane emoji in one piece
splitSequences('\x1b[A\x1b[B');     // ['\x1b[A', '\x1b[B']
splitSequences('a\x1b[<0;10;5M');   // ['a', '\x1b[<0;10;5M']

// Keyboard and mouse from the same chunk
for (const seq of splitSequences('\x1b[A\x1b[<0;10;5M')) {
  const event = parseMouse(seq) || parseKey(seq);
  console.log(event);
}
```

`createKeymap` binds shortcuts to handlers, so there is no `if (matchKey(...))`
chain to maintain. Bindings are stored canonically — `'shift+ctrl+up'` and
`'Ctrl+Shift+Up'` are one binding — and `handle` returns `false` when nothing
matched, which is the hook for treating the key as text:

```js
import { createKeymap, parseKeys } from 'ansimax';

const keys = createKeymap()
  .bind(['ctrl+c', 'q'], () => process.exit())
  .bind('shift+tab', () => console.log('focus previous'))
  .bind('tab', () => console.log('focus next'));

keys.bindings();  // ['ctrl+c', 'q', 'shift+tab', 'tab']

// A real raw-mode key loop:
//   process.stdin.setRawMode(true);
//   process.stdin.on('data', (buf) => {
//     for (const key of parseKeys(buf.toString())) {
//       if (!keys.handle(key)) insertText(key.sequence);
//     }
//   });
```

---

### Prompts & Forms (v1.10.0 — Phase 11 complete)

Every prompt takes its I/O as options and resolves a promise. The library
**never calls `process.exit()`** — Ctrl+C resolves `PROMPT_CANCELLED`, so the
caller decides what cancelling means. With no TTY each prompt resolves its
default instead of hanging, so the same script runs in CI.

```js
import {
  textPrompt, passwordPrompt, numberPrompt, confirmPrompt, wasCancelled,
} from 'ansimax';

// Autocomplete runs through the v1.7.2 fuzzy engine, so a typo still lands:
// typing `comit` offers `commit`, and Tab accepts the highlighted suggestion.
const cmd = await textPrompt({
  message: 'Command',
  placeholder: 'commit',
  suggestions: ['commit', 'checkout', 'cherry-pick'],
  history: ['commit -a', 'checkout main'],   // walked with ↑ / ↓
});
// ? Command comit
// ▶ commit
//                                              → 'commit'

const port = await numberPrompt({ message: 'Port', initial: 8080, min: 1024, max: 65535 });
// ? Port 8080  (1024–65535)        ↑ nudges   → 8081

// `deliberate` drops the y/n shortcuts, so a destructive action cannot be a
// stray keystroke — it takes the arrows and Enter.
const go = await confirmPrompt({
  message: 'Deploy to production?',
  initial: false,
  deliberate: true,
});
// ? Deploy to production?     Yes   ▸ No

const token = await passwordPrompt({ message: 'Token', confirm: true });
// ? Token ••••••••••••
//   ████░ strong — add uppercase

if (wasCancelled(cmd)) console.log('cancelled — nothing was changed');
```

`passwordStrength` is a pure function, so it can score a field anywhere.
It uses `log2(pool) · min(length, distinct · 2)`, which is why repetition
cannot buy entropy it does not carry:

```js
import { passwordStrength } from 'ansimax';

passwordStrength('hunter2');
// { score: 1, label: 'weak', bits: 36, hint: 'longer is the easiest win' }

passwordStrength('aaaaaaaaaaaaaaaa');   // 16 characters, one of them
// { score: 0, label: 'very weak', bits: 9, hint: 'add uppercase' }

passwordStrength('Tr0ub4dor&3');
// { score: 3, label: 'strong', bits: 72, hint: 'longer is the easiest win' }

passwordStrength('correct horse battery staple');
// { score: 4, label: 'very strong', bits: 153, hint: null }
```

The calendar moves by days with `←`/`→`, by weeks with `↑`/`↓`, by months with
PageUp/PageDown and by years with Shift. All arithmetic is calendar-aware —
31 Jan + 1 month is 28/29 Feb, never 3 Mar — and a day outside `min`/`max` is
dimmed and **refuses** the move rather than sliding somewhere else:

```js
import { datePrompt, formatISODate, formatTime } from 'ansimax';

const when = await datePrompt({
  message: 'Release',
  initial: new Date(2026, 11, 1, 9, 0),
  min: new Date(2026, 10, 28),
  weekStart: 1,            // Monday
  time: true,              // Tab switches to the clock
  minuteStep: 30,
});
// ? Release  2026-12-01 09:00
//   December 2026
//   Mo Tu We Th Fr Sa Su
//       1  2  3  4  5  6
//    7  8  9 10 11 12 13
//   14 15 16 17 18 19 20
//   21 22 23 24 25 26 27
//   28 29 30 31
//   09:00  tab

formatISODate(when);   // '2026-12-03'
formatTime(when);      // '10:00'
```

The file picker's directory lister is **injectable**, which is the point: the
thing being browsed does not have to be a filesystem. `node:fs` is only a lazy
fallback, loaded inside a try/catch, so importing the module never requires a
filesystem to exist.

```js
import { filePrompt } from 'ansimax';

// A real directory, filtered — directories always show, so the way through
// the tree is never hidden by a filter meant for files
const config = await filePrompt({
  message: 'Config',
  cwd: './src',
  filter: (entry) => entry.name.endsWith('.json'),
});

// …or something that is not a filesystem at all
const entry = await filePrompt({
  message: 'Entry in the archive',
  cwd: '/',
  readDir: (path) => archive.list(path),   // → [{ name, directory, size? }]
});
// ? Entry in the archive  /
// ▶ 📁 assets/
//      manifest.json 412 B
//                                         → '/assets/logo.png'
```

`formPrompt` composes the single prompts rather than redrawing them, so every
field keeps its own editing keys, validation and non-TTY fallback. A `when`
predicate makes a field conditional, and a field that stops applying drops its
stale answer instead of leaving it in the result:

```js
import { formPrompt } from 'ansimax';

const answers = await formPrompt([
  { name: 'name',    type: 'text',    message: 'Project name', allowEmpty: false },
  { name: 'private', type: 'confirm', message: 'Private?', initial: false },
  { name: 'org',     type: 'text',    message: 'Organisation',
    when: (a) => a.private === true },
  { name: 'port',    type: 'number',  message: 'Port', min: 1024, max: 65535 },
], { title: 'New project' });

// New project
// ✔ Project name ansimax
// ✔ Private? yes
// ✔ Organisation brashkie
// ✔ Port 8080
//
// → { name: 'ansimax', private: true, org: 'brashkie', port: 8080 }
```

A wizard adds steps and a progress bar. **Shift+Tab steps back**, re-running
the previous field seeded with what it answered before — and it lands on the
last field actually *shown*, so a field that `when` skipped is never somewhere
the user gets sent:

```js
import { wizardPrompt } from 'ansimax';

const answers = await wizardPrompt([
  { title: 'Identity', fields: [
    { name: 'name',  type: 'text', message: 'Your name', allowEmpty: false },
    { name: 'email', type: 'text', message: 'Email' },
  ] },
  { title: 'Deployment', fields: [
    { name: 'deploy', type: 'confirm', message: 'Deploy on push?' },
    { name: 'target', type: 'text', message: 'Target host',
      when: (a) => a.deploy === true },
  ] },
], { title: 'Setup' });

// Setup
// ░░░░░░░░ 0/2 Identity
// ✔ Your name Moises
// ✔ Email m@example.com
// ████░░░░ 1/2 Deployment
// ✔ Deploy on push? yes
// ✔ Target host prod.example.com
// ████████ 2/2
//
// → { name: 'Moises', email: 'm@example.com',
//     deploy: true, target: 'prod.example.com' }
```

---

### TUI Framework (v1.10.2 — Phase 9 complete)

A reactive component tree on top of everything above. State is `signal` /
`computed` / `effect`, which discover what they depend on by watching reads —
so the frame's dependencies are whatever the views read, a write schedules
exactly one redraw, and a write to something nothing draws schedules none.
Each redraw goes through `renderFrame`, so a frame that changed one row emits
one row.

Same two rules as the prompts: **the library never calls `process.exit()`** —
Ctrl+C resolves `app.done` — and **I/O is injected**, which is why an app can
be driven by a fake stdin and asserted on as a string.

```js
import { createApp, signal, computed } from 'ansimax';

const steps = ['build', 'test', 'publish'];
const picked = signal(0);
const log = signal([]);
const status = computed(() => `${log.get().length}/${steps.length} done`);

const app = createApp({
  width: 34,
  height: 9,
  root: {
    layout: 'rows',
    gap: 1,
    children: [
      { view: () => `ansimax  ${status.get()}` },
      {
        id: 'steps',
        focusable: true,
        view: ({ focused }) => steps.map((step, i) => {
          const cursor = i === picked.get() ? (focused ? '▸' : '·') : ' ';
          const done = log.get().includes(step) ? '✓' : ' ';
          return `${cursor} ${done} ${step}`;
        }),
        keys: {
          up: () => { picked.update((n) => Math.max(0, n - 1)); return true; },
          down: () => { picked.update((n) => Math.min(steps.length - 1, n + 1)); return true; },
          enter: () => { log.update((l) => [...l, steps[picked.peek()]]); return true; },
        },
        // The tree records a rectangle per node, which is what makes this
        // possible: the row is this node's own, not the screen's.
        onMouse: (ev) => { if (ev.action === 'down') { picked.set(ev.localY); return true; } },
      },
      { view: () => 'enter runs · q quits' },
    ],
  },
  keys: { q: () => app.stop(log.peek()) },
  mouse: true,
});

console.log(await app.done);
```

```text
ansimax  0/3 done                 after ↓ and two Enters:
                                  ansimax  2/3 done
▸   build                 →
    test                            ✓ build
    publish                       ▸ ✓ test
                                      publish
enter runs · q quits
                                  enter runs · q quits
```

Focus moves with Tab and Shift+Tab, wrapping; a key the focused node does not
handle bubbles to its ancestors, so a container can own the arrows while its
children own Enter without either knowing about the other. `app.frame()` hands
back the last frame as lines — for a test, or a screenshot.

| | |
|---|---|
| `signal(v, { equals })` | writable state; `get` subscribes, `peek` does not |
| `computed(fn, { equals })` | cached derivation, glitch-free, lazy |
| `effect(fn)` | runs now and on change; returns its disposer |
| `onCleanup(fn)` | teardown for the current effect run |
| `batch(fn)` / `flushEffects()` | apply writes as one / drain the queue now |
| `untrack(fn)` | read without subscribing |
| `createApp(opts)` | mount a tree: `done`, `stop`, `redraw`, `focus`, `frame` |
| `layoutTree(root, size, id)` | lines plus a rectangle per node |
| `nodeAt(nodes, x, y)` | the deepest node under a point |

---

## 📖 Documentation

The [`docs/`](./docs) folder contains comprehensive examples for every module:

| Document | Description |
|---|---|
| [`docs/README.md`](./docs/README.md) | Documentation index — start here |
| [`docs/examples-ts.md`](./docs/examples-ts.md) | 33 TypeScript examples (3 per module × 11 modules) |
| [`docs/examples-mjs.md`](./docs/examples-mjs.md) | 33 JavaScript ESM examples |
| [`docs/examples-cjs.md`](./docs/examples-cjs.md) | 33 JavaScript CommonJS examples |
| [`docs/showcase.md`](./docs/showcase.md) | Complete demo app combining every module |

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

### ✅ Phase 1 — Core foundation
- [x] Styling engine — ANSI 16 / 256 / truecolor with adaptive fallback
- [x] Hex + RGB helpers with clamping and validation
- [x] `NO_COLOR` / `FORCE_COLOR` env support + non-TTY auto-detection
- [x] `AbortSignal` integration across animations and loaders
- [x] `compose()` style stacking with single-reset emission
- [x] Bounded LRU escape cache (512 entries, packed-RGB keyed)
- [x] Custom preset registry (`registerPreset`, `listPresets`)

### ✅ Phase 2 — Gradient engine
- [x] Linear gradients (multi-stop)
- [x] Rainbow + 6 built-in presets
- [x] Radial gradients (in `gradientRect`)
- [x] Diagonal gradients
- [x] Arbitrary-angle gradients
- [x] Bayer 4×4 dithering for smooth tonal transitions; **Bayer 8×8** (`dither: 'bayer8'`) for finer-grain banding control (v1.7.5)
- [x] Single-stop UX (CSS-style behavior)
- [x] **Animated gradients** — color flow over time with `animateGradient()` (v1.2.0)
- [x] **Gradient interpolation curves** — `linear` / `ease-in` / `ease-out` / `ease-in-out` / `cubic-bezier` / custom (v1.2.0)
- [x] **Conic gradients** — radial sweep with `style: 'conic'` (v1.2.0)
- [x] **Mirror gradients** — symmetric `A→B→C→B→A` fill via `mirror` (v1.4.13)
- [x] **Interpolation space** — `rgb` / `hsl` / `oklab` color-space blending (v1.4.13)
- [x] **16 named gradient presets** — `viridis`, `plasma`, `pastel`, `cyberpunk`, and more (v1.6.0)
- [x] **`presetStops()` + `gradientRect({ preset })`** — reuse named preset colors anywhere (v1.6.1)
- [x] **`gradientScale()`** — sample a gradient into N discrete palette colors (v1.6.3)

### ✅ Phase 3 — ASCII engine
- [x] Block fonts (`big`, `small`)
- [x] Banner with gradient + alignment + per-char coloring
- [x] Box drawing (6 border styles)
- [x] Divider with style variants
- [x] Logo composer (gradient + box wrapping)
- [x] Custom font registry (`registerFont`, `hasFont`, `listFonts`)
- [x] Stream API (`ascii.stream()` with AbortSignal)
- [x] **Image → ASCII** converter — `ascii.fromImage()` with luminance mapping (v1.2.5)
- [x] **Color ASCII** rendering — preserve image colors via `color: true` (v1.2.5)
- [x] **Image dithering** — Floyd-Steinberg error diffusion (v1.2.5)
- [x] **7 dithering algorithms** — Floyd-Steinberg, Atkinson, JJN, Sierra (v1.6.2); Stucki, Burkes (v1.7.4); Sierra-Lite (v1.8.0)
- [x] **Face-optimized ASCII** — histogram stretching for portraits (v1.2.5)
- [x] **Figlet font support** — `.flf` parser + renderer (`parseFiglet` + `ascii.figletText`) (v1.2.5)
- [x] **Edge detection** — Sobel operator integrated in `fromImage` (v1.2.5, bonus)
- [x] **ASCII ramp registry** — `registerAsciiRamp` + named presets (v1.4.13)

### ✅ Phase 4 — Terminal UI primitives
- [x] Tables (irregular rows, multi-line cells, ANSI-aware)
- [x] Boxes with multiple styles
- [x] Status messages + badges (with border option)
- [x] Timelines with done/pending states
- [x] Interactive menus (single + multi-select)
- [x] Columns layout (truncate/wrap overflow)
- [x] Sections (gradient headers with auto-width)
- [x] Trees (collapsible, max-depth, cycle-safe)
- [x] **Panels** — split layouts: `hsplit`, `vsplit` with alignment + nesting (v1.3.0)
- [x] **Balanced table wrap** — minimum-raggedness word wrap for even cell lines (v1.6.2); **hyphenated wrap** for over-long words (`wrapAnsi(text, width, { hyphenate: true })`) (v1.7.7)
- [x] **JSON/YAML pretty-printing** — colored, depth-limit, circular-safe (v1.3.0)
- [x] **Grid system** — CSS Grid-inspired: `colSpan`, `rowSpan` (mark-and-pack), `flow`, `cellWidth`/`cellHeight`, and `gridAreas` template areas (v1.4.1–v1.4.4)
- [x] **Markdown rendering** — headings (ATX + setext), lists (nested + task lists), code blocks, tables, blockquotes, inline styles, CommonMark escapes, autolinks, reference links, footnotes, HTML blocks (v1.4.0–v1.4.11)
- [x] **Markdown theme registry** — custom palettes via `registerMarkdownTheme` (v1.4.11)
- [x] **Syntax highlighting** — built-in grammars for JS/TS/JSON/Bash with aliases (v1.4.5)
- [x] **Layouts** — CSS Grid (`grid`/`gridAreas`) + flexbox-style flow (`flex` with justify + grow, v1.4.7)
- [x] **Logging integration** — createLogger with levels, fields, child loggers, transports + console/pino/winston shims (v1.4.12)

### ✅ Phase 5 — Cursor & screen control
- [x] Cursor visibility, save/restore, positioning, line navigation
- [x] Screen clearing (line, area, full)
- [x] Reference-counted cursor (overlapping calls safe)
- [x] Crash-safe restore (exit/SIGINT/SIGTERM handlers)
- [x] Terminal hyperlinks (OSC 8)
- [x] Window title (OSC 2)
- [x] Bell (BEL)
- [x] **Managed alternate screen** — `createScreen` (alt buffer, guaranteed restore on crash) — TUI foundation (v1.7.0)

### ✅ Phase 6 — Animation engine
- [x] Typewriter, fadeIn, fadeOut, slide, pulse, wave, glitch, reveal
- [x] All `AbortSignal`-aware
- [x] `reducedMotion` mode for accessibility
- [x] Frame morph (text → text interpolation, cinematic decryption)
- [x] `parallel()` with timeout
- [x] Signal propagation to nested animations
- [x] **Easing functions library** (31 standard easings: cubic, elastic, bounce, back) (v1.3.5)
- [x] **Animation composition** (`parallel + sequence + delay` DSL) (v1.5.0)
- [x] **Spring physics** animations (`react-spring` style) (v1.5.0)
- [x] **Tween engine** (interpolate any value type) (v1.5.0)
- [x] **Keyframe spline tween** — `keyframes` / `interpolateSpline` glide through N waypoints on a Catmull-Rom C¹ spline (continuous velocity across every frame) (v1.7.3)

### ✅ Phase 7 — Progress ecosystem
- [x] Spinners (11 styles) with color + AbortSignal
- [x] Animated progress bars
- [x] Multi-task runners (sequential + parallel)
- [x] Countdown timers
- [x] Multi-spinner manager (stacked concurrent spinners)
- [x] Hierarchical tasks (parent + subtasks rollup)
- [x] **Live ETA estimation** — rolling average (v1.6.0); EMA smoothing (v1.6.5); least-squares **linear regression** smoothing (`smoothing: 'linear'`) (v1.7.6)
- [x] **Live refresh diff renderer** (no flicker, only redraw changed lines) (v1.6.0)
- [x] **Progress groups** (named groups with shared theme) (v1.6.1)
- [x] **Throughput meters** (bytes/sec, ops/sec with auto-scaling units) (v1.6.0)

### ✅ Phase 8 — Capability detection
- [x] TTY detection (auto-disable in pipes/CI)
- [x] `NO_COLOR` / `FORCE_COLOR` env support
- [x] Color depth detection (16 / 256 / truecolor)
- [x] CI provider detection (GitHub Actions, CircleCI, GitLab, Buildkite, Drone, Travis)
- [x] Terminal program detection (iTerm, vscode, WezTerm, Hyper, Apple_Terminal)
- [x] Windows Terminal detection (`WT_SESSION`)
- [x] **Unicode width detection** (CJK halfwidth/fullwidth, emoji clusters, ZWJ sequences) (v1.6.5)
- [x] **Image protocol detection** — *detection only*, not an encoder: reports which protocol the terminal advertises so callers can plug in their own; ansimax itself renders via the universal path (v1.6.4)
- [x] **Terminal capability database** — `detectCapabilities()` one consolidated snapshot (TTY, CI + provider, colorDepth, program, Windows Terminal, image protocol, cell aspect, **columns/rows** v1.9.0, **hyperlinks** v1.9.1); env-only, side-effect-free (v1.8.1)
- [x] **Hyperlink detection** — `supportsHyperlinks()` reports OSC 8 clickable-link support (iTerm2, WezTerm, VS Code, kitty, VTE ≥ 0.50, Windows Terminal); env-only (v1.9.1)
- [x] **Font metrics detection** — cell aspect ratio (`cellAspectRatio`, `aspectScale`) for pixel-accurate sub-cell layouts; overridable, defaults to the near-universal 0.5 (v1.7.1)

### ✅ Phase 9 — Advanced rendering
- [x] Dirty-rectangle canvas (only redraw changed pixels)
- [x] Bounded LRU caches (escape sequences, render cache, ANSI cache)
- [x] Drift-corrected timing (animations stay locked to wall-clock)
- [x] **Diff renderer** — line-level (`diffLines`, v1.6.0), **column-level** `diffRow` with an ANSI byte-cost merge (v1.7.7), and **`renderFrame`** emitting the minimal cursor-move + run ANSI for a full frame transition (v1.8.0)
- [x] **Virtual buffer** — `createScreenBuffer` composes a frame off-screen; `renderFrame` damage-tracks it to stdout (v1.8.0)
- [x] **Z-index / layering** — `compositeLayers` flattens layers by z priority with per-cell transparency (popups over a background) (v1.8.1)
- [x] **Mouse event support** — `parseMouse` decodes the SGR protocol (button, drag, wheel, modifiers, 1-based coords) (v1.9.0)
- [x] **Keyboard event abstraction** — `parseKey` normalizes arrows, modifiers (Ctrl/Alt/Shift), function/navigation keys, and Ctrl-letter codes into `{ name, ctrl, meta, shift }` (v1.9.0); **`matchKey`** tests an event against a keybinding string like `'ctrl+c'` / `'shift+tab'` (v1.9.1)
- [x] **Multi-sequence chunk decoding** — `splitSequences` tokenizes one raw stdin chunk losslessly (mouse reports and astral-plane code points stay whole); `parseKeys` decodes every key in it (v1.9.3)
- [x] **Keymap dispatcher** — `createKeymap()` binds shortcuts to handlers with canonical dedup and exact modifier matching; `handle` returns `false` so unmatched keys fall through as text (v1.9.3)
- [x] **Full TUI framework** — `createApp`: a reactive component tree on top of the pieces above. `signal` / `computed` / `effect` track dependencies by watching reads, so the frame's dependencies are whatever the views read and a write schedules exactly one redraw — a derivation whose result did not change stops the propagation. `layoutTree` arranges nodes in rows or columns and records a rectangle per node, which is what makes Tab focus order and mouse hit-testing possible; each redraw goes through `renderFrame`, so a frame that changed one row emits one row. I/O is injected and the library never calls `process.exit` (v1.10.2)

### ✅ Phase 10 — Terminal charts
- [x] Bar charts (horizontal + vertical, grouped, stacked) — horizontal bar + histogram (v1.6.6); **`barChart`** adds vertical/horizontal × grouped/stacked, eighth-block sub-cell precision, centred labels and a legend; stacked series are shaded `█▓▒░` so they read without color (v1.10.0)
- [x] Line charts (with braille for sub-character resolution) — `lineChart`, 8× sub-pixel, multi-series, per-cell coverage color (v1.7.1); **Xiaolin Wu anti-aliasing** via `antialias` — fractional edge weights projected onto coverage (v1.7.2)
- [x] Sparklines (inline mini-charts for status bars) (v1.6.6)
- [x] **Area charts** — `areaChart`: filled to the curve with eighth-blocks, resampled to any width, the row fraction passed to `colorFn` so a vertical gradient is one line (v1.10.0)
- [x] **Heatmaps** — `heatmap`: any 2D grid, ragged rows and holes allowed, custom ramp, row labels, cell fraction passed to `colorFn`; each ramp step is widened once instead of per cell (1.66x) (v1.10.0)
- [x] **Pie / donut charts** — `pieChart`: wedge angles from `atan2` clockwise from 12 o'clock, horizontal distance divided by the cell aspect ratio so the circle reads round in a terminal, per-wedge characters, percentage legend (v1.10.0)
- [x] **Scatter plots** — `scatterPlot`: a Braille canvas at 2×4 sub-cells, so one cell carries up to 8 points; optional plain marker, dot coverage passed to `colorFn` (v1.10.0)
- [x] **Box plots / candlesticks** — `boxPlot` + `boxStats` (five-number summary with interpolated quartiles) and `candlestick` (body between open and close, wick to the extremes, doji rule, separate up/down color hooks) (v1.10.0)
- [x] **Real-time streaming charts** — `createStreamChart`: a bounded rolling window with `push`/`pushAll`/`clear` chaining, auto-scaling to the window or a pinned scale, rendered as an area or bars (v1.10.0)
- [x] **Plot composer** — `composePlots`: panels into a grid with titles, padded to a common width with ANSI escapes discounted when measuring, so coloured charts align with plain ones (v1.10.0)

### ✅ Phase 11 — Forms & Input

**Philosophy:** every prompt takes its I/O as options and resolves a promise.
The library **never calls `process.exit()`** — Ctrl+C resolves the
`PROMPT_CANCELLED` sentinel, so the caller decides what cancelling means.
Raw mode, the key listener, wrap-aware redrawing and teardown live in one
session core, which means there is a single place where a terminal could be
left without its cursor, and a single place that fixes it. With no TTY each
prompt resolves its default instead of hanging, so the same script works in CI.

- [x] **Fuzzy matcher** — Myers bit-parallel Levenshtein (`fuzzyDistance`, `fuzzyMatch`, `fuzzyScore`, `fuzzySearch`); typo-tolerant, end-free substring search, `O(m·⌈n/32⌉)`, zero deps (v1.7.2)
- [x] **Text input prompts** — `textPrompt`: a full line editor over **code points** (so an emoji deletes as one character), shell keys (`←`/`→`, Home/End, Ctrl+A/E/U/K/W), `placeholder`, and `history` walked with the arrows. Autocomplete runs through the v1.7.2 fuzzy engine with the error budget scaled to the query length — a 3-character query is matched exactly, `comit` still finds `commit` (v1.10.0)
- [x] **Password prompts** — `passwordPrompt`: configurable `mask` (empty hides the length), optional `confirm` round that requires a match, and a live strength meter. `passwordStrength` scores by `log2(pool) · min(length, distinct · 2)` — repeating a character cannot buy entropy it does not carry — and returns the bits, a label and the one change that would help most (v1.10.0)
- [x] **Confirm dialogs** — `confirmPrompt`: arrows/Tab/Space to switch, Enter takes the highlighted side, `y`/`n` (or the first letter of custom labels) answer immediately — and `deliberate: true` drops the shortcuts, so a destructive action cannot be a stray keystroke (v1.10.0)
- [x] **Numeric input** — `numberPrompt`: `min`/`max`/`step`/`integer`, arrows nudge, and non-numeric characters are refused at the keystroke rather than at submit. An empty field nudges to the minimum, not from zero (`Number('')` is `0`, which would land one keypress short) (v1.10.0)
- [x] **Date/time pickers** — `datePrompt`: a month grid with arrows for days and weeks, PageUp/PageDown for months, Shift for years, `t` for today, `weekStart`, localizable day and month names. All arithmetic is calendar-aware, so 31 Jan + 1 month is 28/29 Feb and never 3 Mar; out-of-range days are dimmed and the cursor **refuses** the move rather than sliding somewhere else. `time: true` adds a clock on Tab (v1.10.0)
- [x] **File picker** — `filePrompt`: the directory lister is **injectable**, so the thing being browsed can be an archive, a bucket or a remote host, and `node:fs` is only a lazy fallback. Fuzzy filter as you type, directories first, human sizes, `directories: true` to pick a folder, and a file `filter` that never hides the way through the tree (v1.10.0)
- [x] **Form composer** — `formPrompt`: a discriminated union of the six field types, answers keyed by `name`, `when` predicates for conditional fields (a field that stops applying drops its stale answer), per-field validation, and a `✔ label value` line per answer with passwords masked (v1.10.0)
- [x] **Wizard flows** — `wizardPrompt`: steps with their own titles and `when` conditions, answers accumulating so a later step can depend on an earlier one, and a progress bar across the flow. **Shift+Tab steps back**, re-running the previous field seeded with what it answered before — and it lands on the last field actually *shown*, not the previous index, so a skipped field is never somewhere the user gets sent (v1.10.0)

### ✅ Phase 12 — Image & media

**Philosophy:** ansimax renders images through *universal, self-generated*
methods that work in any terminal — never by depending on a proprietary
protocol. Kitty/iTerm/Sixel are treated as *detection* (Phase 8); emitting
them is optional and left to the caller. `renderImageAuto` already picks the
best portable method automatically.

- [x] **Universal auto-render** — `renderImageAuto` picks half-blocks (color) or ASCII (no color) by capability (v1.6.7)
- [x] **Half-block rendering** — `▀`/`▄` with fg/bg color, double vertical resolution, any truecolor terminal
- [x] **Sixel encoder** — `encodeSixel` / `encodeSixelDetailed`: palette derived by median cut in Oklab (or supplied, so an animation can share one), optional error-diffusion mapping, transparency, RLE, one pass per colour per six-row band. Verified by decoding 400 random images with an external Sixel decoder — every pixel came back as exactly the palette entry the encoder chose (v1.10.0)
- [x] **Perceptual quantization** — `rgbTo256Perceptual` / `nearestPerceptual` via Oklab ΔE (kills banding vs RGB L2) (v1.7.0)
- [x] **Perceptual color dithering** — `ditherColor` error-diffuses to a palette choosing by Oklab ΔE, across any of the 6 kernels (v1.7.4)
- [x] **Adaptive palette** — `medianCutPalette`: Heckbert's median cut with the splits taken in Oklab and the cut at the pixel-weighted median, plus `createPaletteMapper` for mapping an image without re-deriving the palette per pixel (v1.10.0)
- [x] **DEFLATE / zlib from scratch** — `deflate` / `inflate` / `crc32` / `adler32` (RFC 1950 and 1951): LZ77 over a hash chain, fixed *and* dynamic Huffman, and block boundaries chosen by measurement rather than a constant. Compresses at or better than zlib level 6 across the corpus; 2,500 random inputs validated both ways against `node:zlib` (v1.10.0)
- [x] **PNG/JPEG decode → pixel grid** — `decodePNG` (every non-animated form: colour types 0/2/3/4/6, bit depths 1–16, `tRNS`, Adam7 interlacing) and `decodeJPEG` (baseline sequential, any sampling factors, restart intervals, greyscale/YCbCr/CMYK/YCCK, interpolated chroma upsampling). Plus `encodePNG`, on a from-scratch DEFLATE. Verified against libjpeg, Pillow, pngjs and UPNG (v1.10.0)
- [x] **QR code generation** — `encodeQR` / `renderQR` / `qrCapacity`: all 40 versions, all 4 ECC levels, numeric/alphanumeric/UTF-8 byte modes, block interleaving, every function pattern, format and version info (BCH), and all 8 masks scored by the standard's penalty rules. Rendered with half-blocks, so a symbol is half as tall as it is wide. Built on the v1.7.5 Reed-Solomon layer; verified by decoding every symbol with an external decoder and comparing matrices module-by-module against a reference (v1.10.0)
- [x] **Bar code generation** — `encodeCode128` (all three code sets with automatic switching and shifts, FNC1–FNC4, mod-103 checksum) and `encodeEAN13` (parity-table first digit, check digit), plus `renderBarcode`. All 107 Code 128 patterns diffed against a reference encoder, and 4,000 random payloads round-tripped through an independent decoder at identical module width (v1.10.0)
- [x] **iTerm2 / Kitty encoders** — `encodeKittyImage` (raw RGB/RGBA or PNG, 4096-byte base64 chunking) and `encodeITerm2Image` (OSC 1337, optional tmux passthrough), on a from-scratch `base64Encode`. **Still opt-in: `renderImageAuto` never emits a vendor protocol** (v1.10.0)

### 🟡 Phase 13 — Plugin system
- [x] **Pipeline ordering** — `topoSort` / `tryTopoSort` (Kahn's algorithm): deterministic stage order + actionable cycle error naming the loop (v1.7.6)
- [x] **Plugin pipeline** — `createPipeline`: register named stages with `after` deps, run them in dependency order threading the value (sync or async) (v1.8.0)
- [ ] Theme marketplace
- [ ] Custom font registration via npm packages
- [ ] Community animations registry
- [ ] Capability provider interface (plug in custom detectors)
- [ ] Renderer plugins (swap stdout for any writable stream)

### 🔴 Phase 14 — Reactivity layer (TUI framework)
- [ ] **Component lifecycle** (mount/unmount/update hooks)
- [ ] **Reactive state** (auto re-render on data change, signals or hooks)
- [ ] **Virtual DOM diffing** (line-level updates)
- [ ] **Event bus** (component communication)
- [ ] **Application loop** (single render tree with full lifecycle)
- [ ] **Routing** (multi-screen apps with history)
- [ ] **DevTools integration** (inspect component tree, mark changed nodes)
- [ ] **CSS-in-TS styling** (scoped styles per component)

### 🔵 Phase 15 — AXSS / AXB styling pipeline (ecosystem)

A dedicated stylesheet language for terminal UIs (**AXSS** — *Ansi eXtended
Style Sheets*) that compiles to a portable binary format (**AXB** — *Ansi
Binary*) consumed by `ansimax-native`. The design is **frozen**;
implementation waits on `ansimax-native` (there is no engine to consume AXB
yet, so this is deliberately not rushed).

- [ ] **AXSS language** — high-level terminal stylesheets (`Button { color: yellow; padding: 1 2; }`) with type / id / multi-class / state selectors
- [ ] **AXB binary format** — portable, versioned, little-endian bytecode; magic + format version + minimum engine version + CRC; extensible sections
- [ ] **Declarative model** — AXB describes *state per selector*, not imperative instructions; the engine decides when each state applies
- [ ] **Compile-time cascade & specificity** — resolved by the compiler (`id > class > type`, ties → last rule wins); the runtime receives flattened `StyleState`s
- [ ] **Stable ID tables** — `PropertyId` / `StateId` / `ColorKind` are part of the spec with explicit values, never reordered or recycled
- [ ] **Color encoding** — named / ANSI-256 / RGB tri-form with a discriminant byte
- [ ] **`ansimax axb inspect`** — a disassembler/debugger born alongside the compiler (with optional debug metadata: `background: BLUE ← inherited from Button`)
- [ ] **Multiple frontends** (later) — CSS / TOML / YAML / JSON / XML all producing the same AST → the same AXB, making AXB the engine's universal format

> **Note:** AXSS is the human-readable frontend; AXB is the compact binary
> the engine consumes. `.axb` is *bytecode* — low-level relative to AXSS, but
> high-level relative to the hardware (closer to WASM/SPIR-V than to machine
> code). It is designed to be shipped with your app, like a compiled shader.

**Legend:** ✅ Complete · 🟡 Partial · 🔴 Planned · 🔵 Designed (awaiting `ansimax-native`)

---

## 🧪 Testing

```bash
npm test              # Run all 4,175 tests
npm run test:watch    # Watch mode
npm run test:coverage # Coverage report
```

Coverage (as of v1.10.2):

| Metric | Score |
|---|:-:|
| **Statements** | 100% |
| **Branches** | ~97% |
| **Functions** | 100% |
| **Lines** | 100% |
| **Total tests** | **4,175** |
| **Test suites** | 47 |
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
│   ├── prompts/        Text, password, number, confirm, date, file, forms
│   ├── qr/             QR encoder (all 40 versions, 4 ECC levels, 8 masks)
│   ├── screen/         Cursor and screen control
│   ├── sixel/          Sixel encoder (the open DEC inline-image format)
│   ├── themes/         Theme system + 8 built-ins
│   ├── trees/          Tree builder + algorithms
│   ├── tui/            Reactive signals + component tree + app loop
│   ├── tween/          Easings, springs, timelines
│   ├── utils/          ANSI primitives, width machinery, math toolkit
│   └── configure.ts    Global config + subscribers
├── bench/              Zero-dependency benchmark harness + baseline
├── examples/           24 examples (TS) + 2 (JS — ESM & CJS)
└── src/__tests__/      47 test suites, 4,175 tests
```

---

## 📝 Changelog

### v1.10.2 — Phase 9 closed: the reactive TUI framework

- 🧬 **Phase 9 complete — `createApp`** — a reactive component tree built on
  the pieces the earlier phases left here, not on new ones. `signal` /
  `computed` / `effect` track dependencies by watching reads, so a body that
  reads `b` only when `a` is true stops depending on `b` the moment `a` turns
  false; a derivation whose inputs moved but whose result did not stops the
  propagation. `layoutTree` arranges nodes in rows or columns and records a
  rectangle per node — the part a layout function cannot give you, and what
  makes focus order and hit-testing possible at all. The loop is one `effect`
  around the layout pass, so a write schedules exactly one redraw and each
  redraw goes through `renderFrame`. Keys route app-first, then the focused
  node and its ancestors, bubbling. 116 tests, no terminal anywhere
- 🐛 **Fixed: a node that drew nothing moved every node after it** —
  `panels.hsplit` renders an empty block as one blank row while `vsplit` gives
  it no columns, so in a `rows` layout a child whose `view` returned `''`
  pushed every later sibling one row below the rectangle it reported, and a
  click on one of them hit nothing. A node that draws nothing now occupies
  nothing, in either axis, gap included
- ⚡ **`deflate` up to 1.88x** — and the profile said the opposite of what a
  plan would have guessed: LZ77 match-finding, the obvious suspect, was 4.5%
  of the time and the **block planner was 42%**. A block's bit cost is now
  priced from its frequency tables (`Σ freq × (len + extra)`) instead of a
  second walk over the tokens, merge candidates sum their two halves'
  frequencies instead of rescanning, and length/distance symbols come from
  flat tables instead of a backwards scan over the RFC bases. All three are
  exact, so the output is byte-identical across 55 corpus cases and 16,000
  conformance checks against `node:zlib`, both directions
- ⚡ **`scatterPlot` up to 2.79x, `heatmap` 1.91x, `areaChart` 1.71x,
  `barChart` up to 1.40x** — the charts stopped copying their input and
  re-deriving what they already had. `scatterPlot` reads the caller's points
  where they are instead of copying them into `{x, y}` objects and then into
  two more arrays to find the extent; `areaChart` settles each column's height
  once instead of `height` times; `heatmap` measures its grid in place;
  `barChart` no longer deep-copies every series on entry. Output identical
  across 556 option combinations, stateful `colorFn`s included
- ⚡ **`passwordStrength` 1.46x, typing 1.26x** — the strength estimate took
  two spreads into arrays, a `Set` of one-character strings and four regex
  scans of the whole string where one pass answers all four questions.
  `withCaret`, which runs on every keystroke, stopped building an array of
  characters to find three substrings — checked at every caret position of 14
  strings, emoji ZWJ sequences and combining marks included
- 🧹 **Removed** — `lengthCode` / `distanceCode` (the flat tables replaced
  them), the four `CLASSES` regexes, and a placeholder resolver the `Promise`
  executor could never leave callable. `extent` in `charts` was split so the
  rule for a pinned or constant range lives in one place
- ↩️ **The `barChart` regression from v1.10.1 is paid back** — that release
  listed a row going the wrong way (27 → 38 µs, the price of measuring labels
  by visible width rather than UTF-16 length) instead of burying it. The
  correctness fix stays and the cost is gone: `barChart/3x24-stacked` now
  benches at **20 µs**, below where it was before the fix, because the copies
  it was making of its input were worth more than the measurement ever cost
- 🔬 **Measured and rejected, recorded in the source** — zlib's DO16
  unrolling for `adler32` is **0.83x**, i.e. slower, because V8 optimizes the
  tight loop better than the hand-unrolled form; routing the palette mapper
  through `rgbToOklabInto` measured between 0.91x and 1.24x across runs, which
  is to say it measured nothing
- 🧪 **4,175 tests** across 47 suites, 100% of statements, functions and
  lines, `biome ci` at zero warnings

### v1.10.1 — Phases 11 and 12 faster, five clamps become one

- ⚡ **`medianCutPalette` 3.59x** — every bucket is a range into one shared
  `Int32Array`, the weighted median comes from a three-way partition instead
  of a comparator sort, and the Oklab conversion stopped allocating two
  objects per colour. Byte-identical output in the default `oklab` space
- ⚡ **QR 2.69x–2.84x** — `penaltyScore` took each line as a `get(i)`
  callback, so reading a module cost an indirect call for every module of
  every mask. Flat `Uint8Array` grid, seven locals instead of a shifted array
  for rule 3's run history, and the symbol built once rather than once per
  mask. Byte-identical across 244 cases
- ⚡ **`fuzzySearch` up to 1.81x** — the pattern table was a
  `Map<string, number>`, and `peq.get(text[j])` allocated a fresh
  one-character string per text position: 200,000 per search over a
  20,000-entry pool. Now an `Int32Array` indexed by character code. Verified
  over 69,600 comparisons with zero differences
- 🎯 **Two of the three plans were wrong, and measuring first caught it** —
  the notes from v1.10.0 said QR's cost was rebuilding the symbol per mask and
  that `fuzzySearch`'s was the Myers register width. A CPU profile put
  `buildCanvas` at 1.5% of QR's time and `_myers` at 4.6% of the search's
- 🐛 **A chart's labels were measured wrong** — `plots.ts` stripped only
  colour escapes and measured width with `.length`, so a CJK or emoji label
  was laid out at half the width it occupies and the chart came out
  misaligned. `heatmap` with `温度` and `湿度` row labels now produces rows of
  equal visible width. It costs `barChart` 27 → 38 µs, which is listed in the
  changelog rather than buried
- 🐛 **`decodeJPEG` could put NaN in a channel** — its clamp was
  `Math.min(255, Math.max(0, Math.round(v)))`, and both comparisons against
  NaN are false, so a corrupt scan poisoned everything downstream
- 🐛 **`clamp01(NaN)` returned NaN**, from the function whose only job is to
  keep a value inside `[0, 1]`. Only NaN is special-cased — a blanket finite
  check would have moved `Infinity` from `1` to `0`, which the first attempt
  did and its own test caught
- 🐛 **A palette silently broke past 2,097,152 distinct colours** — the split
  packed its two group boundaries into one number, 21 bits each. No error,
  just the wrong ranges
- 🧹 **Five byte clamps become one, three SGR regexes become none** — four of
  the five were the same function written four ways and the fifth was the JPEG
  bug above; the chart and JSON modules now use the library's own `stripAnsi`
  and `visibleLen`
- 🧪 **4,023 tests**, 100% coverage, lint at zero warnings

### v1.10.0 — Phases 10, 11 and 12 complete, fuzzy prefilter

- 🖼️ **Phase 12 closed** — five new modules and the last of the image work:
  `encodeCode128` / `encodeEAN13` / `renderBarcode` (Code 128's three code
  sets with automatic switching, EAN-13's parity-table first digit),
  `encodeSixel` (the open DEC format, palette by median cut in Oklab),
  `decodePNG` / `encodePNG` (every non-animated PNG form, Adam7 included),
  `decodeJPEG` (baseline sequential, any subsampling, restart intervals), and
  `encodeKittyImage` / `encodeITerm2Image` — those two still **opt-in**, since
  `renderImageAuto` never emits a vendor protocol
- 🗜️ **DEFLATE and zlib, written out** — `deflate` / `inflate` / `crc32` /
  `adler32`. PNG needs them and importing `node:zlib` would tie every consumer
  of the image code to a Node-shaped runtime. Compresses at or better than
  zlib level 6 on every corpus entry, after two findings: fixed Huffman alone
  could not compress PNG scanlines *at all*, and once dynamic tables fixed
  that, the remaining gap turned out to be **block boundaries** rather than
  Huffman — so the encoder now cuts fine and merges adjacent blocks while
  merging measurably costs fewer bits
- 🎨 **`medianCutPalette` and `createPaletteMapper`** — Heckbert's median cut
  with the splits taken in Oklab and the cut at the pixel-weighted median,
  plus a mapper that precomputes the palette instead of re-deriving it per
  pixel. That mapper took Sixel encoding of a 320×240 image from 3,448 ms to
  71 ms (**48.6x**): `nearestPerceptual` was converting all 256 palette
  entries to Oklab for *every pixel*, 19.7 million cube roots
- ⚡ **sRGB gamma decode tabulated** — the transfer function's `Math.pow` is
  the expensive part of every conversion into Oklab, and the input is a byte,
  so there are exactly 256 answers. Not an approximation: an integer channel
  gets the identical double. Oklab conversion of 12,288 colours went from
  5.8 ms to 2.2 ms, and `medianCutPalette` is 1.28x faster
- 🧪 **Phase 12 verified against outside implementations**, never its own
  tests: all 107 Code 128 patterns and 4,000 round-tripped payloads; 3,000
  EAN-13 codes; 2,500 DEFLATE inputs both ways against `node:zlib`; 15 PNG
  variants from Pillow decoded pixel-exact and our files read back by pngjs,
  UPNG *and* Pillow; 124 JPEGs against libjpeg (average channel error 0.02 at
  4:4:4 against jpeg-js's 0.85); 400 Sixel images through an external decoder

- 🧾 **Phase 11 closed** — eight interactive controls in a new `prompts`
  module: `textPrompt` (line editor over code points, shell keys, history,
  fuzzy autocomplete), `passwordPrompt` (+ `passwordStrength`),
  `numberPrompt`, `confirmPrompt`, `datePrompt` (calendar + clock),
  `filePrompt`, `formPrompt` and `wizardPrompt`
- 🚪 **The library never calls `process.exit()`** — Ctrl+C resolves the
  `PROMPT_CANCELLED` sentinel, so the caller decides what cancelling means. A
  library that exits on Ctrl+C makes that choice for every program that
  imports it, including the ones running inside a build
- 🔌 **I/O is injected, never reached for** — every prompt takes `input` and
  `output`, which is what makes the module testable without a terminal (all
  187 prompt tests drive a fake stdin) and what lets a prompt run over a
  socket or a pty. With no TTY each one resolves its default instead of
  hanging, so the same script works in CI
- 🧩 **One session core** — `runSession` owns raw mode, the `parseKeys`
  listener, wrap-aware redrawing, idempotent teardown and the signal handlers
  that restore the cursor. One place a terminal can be left without its
  cursor, and one place that fixes it
- 📅 **Calendar arithmetic, not date arithmetic** — 31 Jan + 1 month is
  28/29 Feb and never 3 Mar, and a day outside `min`/`max` is dimmed and
  **refuses** the move rather than sliding somewhere else
- 🗂️ **The file picker's lister is injectable** — so what is browsed need not
  be a filesystem (an archive, a bucket, a remote host); `node:fs` is only a
  lazy fallback inside a try/catch
- 🔙 **Shift+Tab steps back through a wizard**, re-running the previous field
  seeded with what it answered before — and landing on the last field actually
  *shown*, so a field that `when` skipped is never somewhere the user gets sent
- 🐛 **Four bugs found by running the code, not reading it** — autocomplete
  matched `"develop"` for `"fea"` (the matcher is end-free, so 2 errors on a
  3-character query matches almost anything; the budget now scales with the
  query); `Number('')` is `0`, so an empty numeric field nudged from zero and
  got clamped, landing one keypress short of the minimum; a filter plus Enter
  in the file picker went **up a level** because `..` sat selected and
  unmatched; and `/` was its own parent, so following `..` at the root
  reloaded `/` for ever
- 🧹 **Three `istanbul ignore` markers removed** from the session core — they
  sat *inside* their `catch` blocks, where the hint only covers the next
  statement, so they hid nothing and marked reachable paths as unreachable. A
  `render()` that throws, an `onKey()` that throws and a stdin that refuses
  raw mode now have real tests, and each hands the terminal back before
  resolving

- 📊 **Phase 10 closed** — seven new chart types, all pure functions from data
  to a string: `barChart` (vertical/horizontal × grouped/stacked), `areaChart`,
  `heatmap`, `pieChart` (donut too), `scatterPlot` (Braille, 8 points per
  cell), `boxPlot` + `boxStats`, `candlestick`, `createStreamChart` (rolling
  window) and `composePlots` (dashboard grid)
- 🧮 **`minMax`** — smallest and largest finite value in one pass. This is not
  a convenience: `Math.min(...values)` spreads one argument per element, so
  every chart threw `RangeError: Maximum call stack size exceeded` past a few
  hundred thousand samples. `areaChart`, `heatmap`, `sparkline` and `lineChart`
  all crashed on a 300k-sample series and now render a million
- ⚡ **`heatmap` 1.66x** — each ramp step is widened once instead of calling
  `repeat` per cell (a 40×20 grid: 800 allocations → 8)
- 🎨 **Stacked bars readable without color** — stacked series without a
  `colorFn` were all drawn as `█` and indistinguishable; they are now shaded
  `█▓▒░▚▞`, and a caller who supplies a `colorFn` still gets solid blocks
- 📐 **Constant series no longer render blank** — a flat series widened its
  band upwards, putting every sample on the floor: an empty canvas that looked
  like no data. The band is now centred when neither bound is pinned, and
  widened away from a bound the caller did pin
- 🔳 **QR code generation** — `encodeQR`, `renderQR`, `qrCapacity`. All 40
  versions, 4 ECC levels, numeric/alphanumeric/UTF-8 modes, every function
  pattern, BCH format and version info, and all 8 masks scored by the
  standard's penalty rules. Built on the v1.7.5 Reed-Solomon layer, still zero
  dependencies. Rendered with half-blocks, so a symbol is half as tall as wide
- 🔎 **`fuzzySearch` character prefilter** — a candidate missing more than
  `maxErrors` of the pattern's characters is skipped without running Myers:
  **2.3x** when nothing matches, 1.35x on diverse pools, and 0.99x on
  homogeneous ones because the filter switches itself off when it isn't paying
- 🧹 **Three `istanbul ignore` markers removed** from the prompt session core
  — they sat *inside* their `catch` blocks, where the hint only covers the
  next statement, so they hid nothing and marked reachable paths as
  unreachable. A `render()` that throws, an `onKey()` that throws and a stdin
  that refuses raw mode now have real tests, and each hands the terminal back
  before resolving
- 🎯 **`scatterPlot` drops out-of-window points instead of clamping them** —
  a point to the right of `xMax` was being drawn *on* the right edge and one
  below `yMin` on the bottom row, which puts a mark where there is no sample.
  Points to the left or above were already dropped, so it was not even
  symmetric. A point sitting exactly on a bound is still drawn
- 🥧 **`pieChart`'s last boundary is now open** — slice fractions are floats
  and six equal slices sum to 0.9999999999999999, leaving a sliver of the
  circle unassigned; opening the boundary makes every angle land in a slice by
  construction rather than by fallback
- 🗂️ **A filesystem or drive root reports no parent** — `/` is its own last
  separator, so `..` appeared at the root and following it reloaded `/` for
  ever. `C:` and `C:\` are tops too
- 🧹 **Dead code removed from `deflate`** — a `get offset()` nothing called,
  and a zlib header correction term that could never fire: RFC 1950 wants
  `CMF * 256 + FLG` divisible by 31, and `0x7801` is `31 * 991` exactly
- 🪟 **The file picker's separator now defaults to the platform's** when the
  built-in `node:fs` lister is in use — a Windows user was reading
  `C:\Users\me/Documents/notes.txt`. With a custom `readDir` it stays `/`,
  since an archive or a bucket has its own convention
- 🔢 **`createCounter` reported `0/s` at speed** — the rate is measured
  between ticks and `Date.now()` has millisecond resolution, so ticks inside
  the same millisecond had `dt === 0` and were **dropped from the rate
  entirely**. A counter doing thousands of events per millisecond — the one
  case a rate meter is for — read zero. Those events are now held and counted
  against the next interval that can time them: 150 ticks in one millisecond
  then one 100 ms later reads about `1.5K/s`
- 📄 **Every example in both READMEs is now executed** — all 170 JavaScript
  blocks are extracted and run against the built package, with their imports
  checked against the real exports. 164 run with nothing but `ansimax`
  installed; the 6 that need `sharp` or a figlet `.flf` say so. The pass found
  three **missing imports** (`renderImageAuto`, `encodeSixelDetailed`,
  `gradient` were called without being imported), output comments the code
  never produced, two wrong argument shapes, 33 blocks using undefined
  variables, and ten Spanish blocks missing setup their English counterparts
  already had
- 🧪 **4,020 tests** across 44 suites, **100% statement, line and function
  coverage**, lint at zero warnings.
  `passwordStrength` runs at 1.89 M/s, `formatISODate` at 11.6 M/s

Verification worth noting: every QR was decoded back by an **external** decoder
and each matrix compared module-by-module against a reference encoder — which
caught two wrong entries in the 320 hand-written version-table values. The
chart suite asserts geometry (row counts, where the ink lands, degenerate
input) rather than snapshots, and six cases render series of 400k–1M samples
purely to keep the spread-overflow bug from coming back.

One measurement went against intuition and is recorded in the source: the
hand-rolled `v === v && v !== Infinity && v !== -Infinity` finiteness check
inside `minMax` is **1.30x slower** than plain `Number.isFinite(v)`, which V8
lowers to a single check. The clever version was removed.

### v1.9.5 — Two hangs fixed, lint clean, `fuzzySearch` 2.7x

Bug fixes, cleanup and optimization. No API change; 3,419 tests green and
`biome ci` at **zero warnings** for the first time.

- 🐛 **`gcd`/`lcm` hung the process** on `NaN` or `Infinity` — Euclid's loop
  can't terminate when `NaN % NaN` is `NaN` and `NaN !== 0` is always true. It
  didn't throw, it spun. No type abuse needed: both are ordinary `number`s, so
  a miscomputed figure reached it with valid types. Now returns `0`.
- 🐛 **`createScreenBuffer` crashed or ran out of memory** — `Math.max(0, NaN)`
  is `NaN`, so `new Array(NaN)` threw, and `createScreenBuffer(1e9, 1)`
  allocated until the process died. Non-finite dimensions are now `0`, and an
  absurd size raises a readable `ANSIMAX_BUFFER_TOO_LARGE`.
- ⚡ **`fuzzySearch` 2.7x faster**, identical results — the Myers bitmask was
  rebuilt for every candidate (20,000 identical `Map`s per search) and the
  comparator re-ran `key()` on every comparison.
- 🧹 **41 lint warnings → 0.** One autofix was rejected: rewriting
  `slope > 0 ? slope : 0` as `Math.max(slope, 0)` is **not** equivalent
  (`Math.max(NaN, 0)` is `NaN`) and would have added the same class of bug.

Both bugs were found by fuzzing the public API, not by reading it.

### v1.9.4 — Width fast paths: `wrapAnsi` 168x faster

Pure optimization — **no API change, no behavioral change**. Every width and
wrap is byte-identical to v1.9.3, verified by 39,663 direct comparisons between
the two builds before the suite was run. 3,419 tests green.

`visibleLen` was the hot spot of the entire library, and `Intl.Segmenter` was
96% of its cost: 7.8 of 8.2 µs doing ICU grapheme segmentation to establish
that eleven Latin letters are one cell each. Printable ASCII — and ASCII
wrapped in escapes, the common case here — now takes an exact shortcut, and
`wrapAnsi` stopped measuring every unsplit word twice.

```
wrapAnsi/1kb-80          2110.489 → 12.567 µs   167.9x
balancedWrap/1kb-80      2314.826 → 30.573 µs    75.7x
visibleLen/ascii-1kb      427.416 →  2.944 µs   145.2x
wrapAnsi/colored-1kb     2327.029 → 106.072 µs    21.9x
visibleLen/colored-1kb    502.462 → 77.062 µs     6.5x
```

CJK and emoji are unchanged by design — they need real grapheme segmentation.
No case regressed. Also adds `npm run bench`, a zero-dependency harness.

### v1.9.3 — Chunk decoding + keymap dispatcher

Additive only; nothing existing changed behavior. 3,419 tests green.

- ⌨️ **`parseKeys` / `splitSequences`** — one stdin `data` event often carries
  several keypresses; `parseKey` handles exactly one, so a whole chunk used to
  come back as `'unknown'`. The splitter is lossless, keeps SGR mouse reports
  whole and never breaks an emoji into surrogate halves — Phase 9
- 🗺️ **`createKeymap()`** — bind shortcuts to handlers instead of an
  `if (matchKey(...))` chain; canonical dedup (`'shift+ctrl+up'` ≡
  `'Ctrl+Shift+Up'`), exact modifier matching, and `handle` returns `false` so
  unmatched keys fall through as text — first brick of the TUI layer
- 🧪 **+26 tests**

```js
import { parseKeys, createKeymap } from 'ansimax';

parseKeys('\x1b[A\x03').map((k) => k.name);  // ['up', 'c']

const keys = createKeymap().bind(['ctrl+c', 'q'], () => process.exit());
keys.handle(parseKeys('\x03')[0]);  // true
```

### v1.9.2 — Biome, tag-driven releases, trusted publishing

Infrastructure only — **no runtime code changed** and the public API is
identical. All 3,419 tests stay green.

- 🧹 **Biome replaces ESLint + Prettier** — one tool, six fewer dev deps,
  `npm run ci` locally and in CI; lint is now a real gate
- 🏷️ **Releases run off tags** — `npm version patch && git push --follow-tags`
  publishes; the old release → publish chain could never fire, because GitHub
  does not trigger workflows from `GITHUB_TOKEN` events
- 🔐 **Publishing moved into the tag workflow** — authenticates with the
  `NPM_TOKEN` secret (granular token, *Bypass 2FA*) and ships a signed
  provenance attestation; OIDC is a one-line switch away
- 📖 **Docs** — live npm/CI badges, corrected test counts (the tables were
  frozen at v1.3.0), fixed `CONTRIBUTING.md` link, removed a missing image,
  and a new Development / Releasing section

### v1.9.1 — Keybinding matcher + hyperlink detection

- ⌨️ **`matchKey`** — tests a decoded key event against a keybinding string
  (`'ctrl+c'`, `'shift+tab'`, `'alt+enter'`); modifier/key aliases, exact on
  modifiers — Phase 9
- 🔗 **`supportsHyperlinks`** — env-only OSC 8 clickable-link detection; also
  folded into `detectCapabilities()` as a `hyperlinks` flag — Phase 8
- 🧪 **+15 tests**

```js
import { parseKey, matchKey, supportsHyperlinks } from 'ansimax';

matchKey(parseKey('\x03'), 'ctrl+c');   // true   (Ctrl+C)
supportsHyperlinks();                    // true on iTerm2, WezTerm, VS Code, kitty, …
```

### v1.9.0 — Input parsing (Phase 9) + Phase 8 complete

- ⌨️ **`input` module** — `parseKey` / `parseMouse`: pure parsers that turn raw escape sequences into structured key/mouse events (arrows, modifiers, function keys, SGR mouse) — Phase 9
- 📐 **Terminal size** — `detectCapabilities()` now reports `columns`/`rows` (80×24 fallback) — **Phase 8 complete** ✅
- 📓 **Showcase** — added a Keyboard & Mouse Input example
- 🧪 **+40 tests**

```js
import { parseKey, parseMouse } from 'ansimax';

parseKey('\x1b[1;5C');        // { name: 'right', ctrl: true, ... }  (Ctrl+Right)
parseMouse('\x1b[<0;10;5M');  // { x: 10, y: 5, button: 'left', action: 'down', ... }
```

Drop-in replacement for `1.8.1`.

### v1.8.1 — Capability database (Phase 8) + z-index layering (Phase 9)

- 🧭 **`detectCapabilities()`** — one consolidated, side-effect-free snapshot (TTY, CI + provider, colorDepth, program, Windows Terminal, image protocol, cell aspect) — Phase 8
- 🗂️ **`compositeLayers()`** — flatten overlapping layers by z priority with per-cell transparency (popups over a background) — Phase 9
- 📓 **Showcase refreshed** — copy-paste examples for charts, fuzzy, buffer + layers, pipeline, and capability detection
- 🧪 **+25 tests**

```js
import { detectCapabilities, compositeLayers } from 'ansimax';

detectCapabilities().colorDepth;   // 'none' | 'basic' | '256' | 'truecolor'

// A layer's `content` is one string per row, so a block is an array of lines.
const bg = { content: Array.from({ length: 4 }, () => '·'.repeat(20)), z: 0 };
const popup = { content: ['┌────────┐', '│ Saved! │', '└────────┘'], x: 5, y: 1, z: 1 };
console.log(compositeLayers([bg, popup], 20, 4).join('\n'));
// ····················
// ·····┌────────┐·····
// ·····│·Saved!·│·····
// ·····└────────┘·····
```

Drop-in replacement for `1.8.0`.

### v1.8.0 — Virtual screen buffer, plugin pipeline, Sierra-Lite dither

A larger minor. Two phases close on 1.7.x foundations, plus a 7th dither kernel.

- 🖥️ **`buffer` module** — `createScreenBuffer` composes a frame off-screen; `renderFrame` / `renderFrameCost` emit the minimal cursor-move + run ANSI to update it (consumes `diffRow`) — Phase 9
- 🔌 **`pipeline` module** — `createPipeline`: named stages with `after` deps, run in dependency order threading the value, sync or async (consumes `topoSort`) — Phase 13
- 🎞️ **Sierra-Lite dither** — cheapest 3-tap kernel; the set is now 7 — Phase 3 improvement
- 🧪 **+45 tests**

```js
import { createScreenBuffer, renderFrame, createPipeline } from 'ansimax';

const buf = createScreenBuffer(40, 10);
buf.text(0, 0, 'health: 100');
const prev = buf.rows();
buf.text(8, 0, ' 90');
process.stdout.write(renderFrame(prev, buf.rows())); // only the changed run

await createPipeline()
  .use({ name: 'upper', after: ['trim'], run: (s) => s.toUpperCase() })
  .use({ name: 'trim', run: (s) => s.trim() })
  .run('  hi  ');                                     // 'HI'
```

Drop-in replacement for `1.7.7`.

### v1.7.7 — Intra-row damage diff (Phase 9) + hyphenated wrap

- 🩹 **`diff` module** — `diffRow` / `diffRowCost`: column-level damage diff with an ANSI byte-cost merge (short unchanged gaps are overwritten instead of jumped), O(N) — Phase 9
- ✂️ **Hyphenated wrap** — `wrapAnsi(text, width, { hyphenate: true })` breaks over-long words with a trailing `-` — Phase 4 improvement
- 🧪 **+35 tests**

```js
import { diffRow, wrapAnsi } from 'ansimax';

diffRow('the quick brown fox', 'the slow  brown fox'); // [{ col: 4, text: 'slow ' }]
wrapAnsi('superlongword', 6, { hyphenate: true });     // ['super-','longw-','ord']
```

Drop-in replacement for `1.7.6`.

### v1.7.6 — Topological sort (Phase 13) + linear-regression ETA

- 🔗 **`dag` module** — `topoSort` / `tryTopoSort` (Kahn's algorithm): deterministic dependency ordering with an actionable `CycleError` naming the loop — Phase 13
- 📈 **ETA linear smoothing** — `createETA({ smoothing: 'linear' })` fits a least-squares line over the window; rides through noisy mid-samples — Phase 7 improvement
- 🧪 **+35 tests**

```js
import { topoSort, createETA } from 'ansimax';

topoSort(['render', 'layout'], [{ before: 'layout', after: 'render' }]); // ['layout','render']
createETA({ total: 1000, smoothing: 'linear' });
```

Drop-in replacement for `1.7.5`.

### v1.7.5 — Reed-Solomon (GF 2^8) + Bayer 8×8 dithering

- 🧮 **`ecc` module** — Reed-Solomon error correction over GF(2^8): `reedSolomonEncode`, `rsGeneratorPoly`, `gfMul`, `gfPow` (the math backbone for QR) — Phase 12; verified against the canonical QR vector
- 🎞️ **Bayer 8×8** — `gradientRect({ dither: 'bayer8' })` for finer-grain banding control — Phase 2 improvement
- 🧪 **+30 tests**

```js
import { reedSolomonEncode, gradientRect } from 'ansimax';

reedSolomonEncode([0x10, 0x20, 0x0c, 0x56], 10);   // 10 ECC bytes
gradientRect({ width: 60, height: 20, preset: 'viridis', dither: 'bayer8' });
```

Drop-in replacement for `1.7.4`.

### v1.7.4 — Perceptual color dithering + Stucki/Burkes kernels

- 🎨 **`ditherColor`** — error-diffusion color quantization that picks each pixel by Oklab ΔE, not RGB distance — Phase 12 (pairs the v1.7.0 metric with the v1.6.2 kernels)
- 🧩 **2 more kernels** — `'stucki'` and `'burkes'` join the dither set (now 6), usable in both `fromImage` and `ditherColor` — Phase 3 improvement
- 🧪 **+30 tests**

```js
import { ditherColor } from 'ansimax';

const palette = [{ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }, { r: 255, g: 0, b: 0 }];
const pixels = Array.from({ length: 2 }, (_, y) =>
  Array.from({ length: 4 }, (_, x) => ({ r: x * 60, g: y * 120, b: 128 })));
const dithered = ditherColor(pixels, palette, { algorithm: 'stucki', metric: 'oklab' });
// Every pixel that comes back is one of the three palette entries.
console.log(dithered[0][0]);   // { r: 0, g: 0, b: 0 }
```

Drop-in replacement for `1.7.3`.

### v1.7.3 — Catmull-Rom keyframe spline tween

- 〰️ **Keyframe spline** — `keyframes` eases through N waypoints on a Catmull-Rom C¹ spline (continuous velocity across every frame, no kinks) — Phase 6 improvement
- 🧮 **`interpolateSpline`** — pure, shape-aware spline sampling; passes exactly through each waypoint, falls back to linear for two frames
- 🧩 **`keyframeStep`** — composable `AnimationStep`; all three also on the `tween` namespace
- 🧪 **+35 tests**

```js
import { keyframes, interpolateSpline } from 'ansimax';

console.log(interpolateSpline([0, 100, 0], 0.5));   // 100 — through the peak

const drawBar = (v) => process.stdout.write(`\r${'█'.repeat(Math.round(v / 5))} ${Math.round(v)}%  `);
await keyframes({ frames: [0, 100, 60, 80], duration: 1200, onUpdate: drawBar });
process.stdout.write('\n');
```

Drop-in replacement for `1.7.2`.

### v1.7.2 — Wu anti-aliased lines + fuzzy matching

- 〰️ **Wu anti-aliasing** — `lineChart(..., { antialias: true })` splits each step's intensity across the two nearest sub-pixels; fractional edge weights ride the per-cell `colorFn` coverage (Phase 10 improvement)
- 🔎 **Fuzzy matching** — new `fuzzy` module: `fuzzyDistance`, `fuzzyMatch`, `fuzzyScore`, `fuzzySearch` (Myers bit-parallel Levenshtein, typo-tolerant, `O(m·⌈n/32⌉)`) — Phase 11 begins
- 📓 **Showcase** — added live-metrics (sparkline + Wu lineChart) and a fuzzy command-palette step
- 🧪 **+40 tests**

```js
import { lineChart, fuzzySearch } from 'ansimax';

const latency = Array.from({ length: 60 }, (_, i) => 40 + Math.sin(i / 6) * 18);
const fade = (t) => ({ r: 40 + Math.round(t * 200), g: 120, b: 255 - Math.round(t * 120) });
console.log(lineChart(latency, { width: 40, height: 6, antialias: true, colorFn: fade }));

const cmds = ['rollback', 'restart', 'rollout', 'scale', 'status'];
console.log(fuzzySearch('rollbck', cmds, { limit: 3 }).map((r) => r.value));
// [ 'rollback', 'rollout' ]
```

Drop-in replacement for `1.7.1`.

### v1.7.1 — Braille line charts + font cell aspect ratio

- 📈 **Braille line chart** — `lineChart` renders a series (or several) as a 2×4 sub-pixel braille canvas, 8× a sparkline's resolution, joined with Bresenham (Phase 10)
- 📐 **Font cell aspect ratio** — `cellAspectRatio` / `aspectScale` resolve `R = cell_width/cell_height` so sub-pixel canvases keep circles round; sync, overridable, defaults to 0.5 (Phase 8)
- 🧪 **+30 tests**

```js
import { lineChart, cellAspectRatio, aspectScale } from 'ansimax';

const wave = Array.from({ length: 60 }, (_, i) => Math.sin(i / 6));
lineChart(wave, { width: 40, height: 8 });
const { sy } = aspectScale(cellAspectRatio());  // multiply raster-y by sy (≈ 2)
```

Drop-in replacement for `1.7.0`.

### v1.7.0 — Perceptual color, managed screen, spline gradients, lap timing

A larger minor. Highlights:

- 🎨 **Perceptual quantization** — `rgbTo256Perceptual`, `nearestPerceptual`, `oklabDistance` (Oklab ΔE — kills banding vs RGB L2)
- 🖥️ **Managed alternate screen** — `createScreen` (vim/htop-style full-screen with guaranteed restore) — TUI foundation
- 🌈 **Spline gradients** — `gradientColorSpline` (Catmull-Rom C¹, smooth through multi-stops)
- ⏱️ **Lap stopwatch** — `createStopwatch` (labelled splits, `report()`, `slowest()`)
- 🧪 **+60 tests**

```js
import { createScreen, rgbTo256Perceptual, gradientColorSpline, createStopwatch } from 'ansimax';

await createScreen().run((s) => { s.moveTo(1, 1); s.write('Full-screen app'); });

console.log(rgbTo256Perceptual(128, 64, 32));   // nearest xterm-256 by perceptual ΔE

// The stops are RGB objects, not hex strings.
const stops = [{ r: 255, g: 0, b: 0 }, { r: 0, g: 255, b: 0 }, { r: 0, g: 0, b: 255 }];
console.log(gradientColorSpline(stops, 0.25));  // { r: 128, g: 143, b: 0 }

const sw = createStopwatch();
sw.lap('load');
console.log(sw.laps());                         // [ { label: 'load', duration: …, total: … } ]
```

Drop-in replacement for `1.6.7`.

### v1.6.7 — Universal image auto-render + cubic-bezier easing + event counter

- 🖼️ **`renderImageAuto`** — picks half-blocks (color) or ASCII (no color) by capability; portable, no proprietary encoders
- 📐 **`cubicBezier(x1,y1,x2,y2)`** — CSS-style easing factory (Newton–Raphson solve; supports overshoot)
- 🔢 **`createCounter`** — event counter with EMA rate, total, and lifetime average
- 🧪 **+50 tests**

```js
import { renderImageAuto, cubicBezier, createCounter } from 'ansimax';

const pixels = Array.from({ length: 4 }, (_, y) =>
  Array.from({ length: 8 }, (_, x) => ({ r: x * 30, g: y * 60, b: 140 })));
const { output, method } = renderImageAuto(pixels);
console.log(method);                           // 'halfblock' | 'ascii'
console.log(output.split('\n').length);         // 2 rows of half-blocks

console.log(cubicBezier(0.25, 0.1, 0.25, 1)(0.5));   // CSS "ease", ~0.8

// The rate is measured between ticks, so it needs two of them with time in
// between — a single tick has no interval to measure yet.
const c = createCounter();
c.tick();
await new Promise((r) => setTimeout(r, 100));
c.tick(120);
console.log(c.formatRate());                   // "1.2K/s"
```

> **On image protocols:** ansimax renders via universal, self-generated methods (half-blocks / ASCII) that work in any terminal. Sixel/Kitty/iTerm are *detection only* — surfaced so callers can plug in their own encoder, never emitted by default.

Drop-in replacement for `1.6.6`.

### v1.6.6 — Inline charts (Phase 10 begins) + stepped easings

- 📊 **Inline charts** — `sparkline`, `bar`, `histogram` (also the `chart` namespace)
- 🪜 **Stepped easings** — `steps(n, position)`, `stepStart`, `stepEnd` (CSS `steps()` style)
- 〰️ **Smoothstep easings** — `smoothStep`, `smootherStep` (shader S-curves)
- 🧪 **+45 tests**

```js
import { sparkline, bar, histogram, steps } from 'ansimax';

sparkline([1, 5, 2, 8, 3, 7, 9, 4]);   // '▁▅▂▇▃▆█▄'
bar(0.66, { width: 12 });               // eighth-cell precision
histogram([{ label: 'GET', value: 1240 }, { label: 'POST', value: 430 }]);
steps(4);                               // staircase easing
```

Drop-in replacement for `1.6.5`.

### v1.6.5 — Unicode width detection + ETA smoothing + numeric table alignment

- 📏 **Unicode width detection** — `stringWidth`, `isFullWidth`, `isEmoji`, `isCombining`
- 📊 **Rate formatters** — `formatPercent`, `formatRate` (`"1.5 MB/s"`, `"1.2K req/s"`)
- 📈 **ETA EMA smoothing** — `createETA({ smoothing: 'ema' })` reacts faster to speed changes
- 🔢 **Auto-aligned numeric columns** — `ascii.table({ autoAlignNumbers: true })`
- 🧪 **+40 tests**

```js
import { stringWidth, formatRate, createETA, ascii } from 'ansimax';

console.log(stringWidth('中文'));                      // 4
console.log(formatRate(1572864));                    // "1.5 MB/s"
console.log(createETA({ total: 1000, smoothing: 'ema' }).eta());  // "—" until it has samples

const rows = [['Region', 'Requests'], ['us-east', '1200'], ['eu-west', '840']];
console.log(ascii.table(rows, { autoAlignNumbers: true }));  // numbers right-aligned
```

Drop-in replacement for `1.6.4`.

### v1.6.4 — Image protocol detection + elapsed timer + colors refactor

- 🖼️ **Image protocol detection** — `detectImageProtocol()` → `'kitty'` / `'iterm'` / `'sixel'` / `'none'`
- ⏱️ **`createTimer`** — elapsed-time stopwatch (start/stop/reset, pause-aware)
- 🧹 **Colors refactor** — shared core moved to `colors/internal.ts`; public API byte-for-byte identical
- 🧪 **+40 tests**

```js
import { detectImageProtocol, supportsInlineImages, createTimer } from 'ansimax';

detectImageProtocol();     // 'kitty' | 'iterm' | 'sixel' | 'none'
supportsInlineImages();    // boolean

const t = createTimer();
t.start(); /* ...work... */ t.stop();
t.formatted();             // "1.5s"
```

Drop-in replacement for `1.6.3`.

### v1.6.3 — Refactor: split animations + contrast/a11y + gradient scale

- 🧹 **Animations split** — the ~1,100-line module is now 5 focused files; public API byte-for-byte identical
- ♿ **WCAG contrast helpers** — `relativeLuminance`, `contrastRatio`, `readableTextColor`, `meetsContrast`
- 🎨 **`gradientScale()`** — sample a gradient into N discrete palette colors
- 🧪 **+30 tests**

```js
import { contrastRatio, readableTextColor, gradientScale } from 'ansimax';

contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }); // 21 (max)
readableTextColor({ r: 255, g: 235, b: 59 });                    // black on yellow
gradientScale(['#ff0000', '#0000ff'], 3);      // ['#ff0000','#800080','#0000ff']
```

Drop-in replacement for `1.6.2`.

### v1.6.2 — Advanced algorithms: dithering, balanced wrap, statistics

- 🖼️ **4 dithering algorithms** — `floyd-steinberg`, `atkinson`, `jjn`, `sierra` (error-diffusion kernels)
- 📐 **Balanced table wrap** — minimum-raggedness word wrap (`balancedWrap: true`) for even cell lines
- 🧮 **7 math helpers** — `median`, `variance`, `stddev`, `percentile`, `quantize`, `catmullRom`, `gaussian`
- 🧪 **+45 tests**

```js
import { ascii, balancedWrap, catmullRom, percentile } from 'ansimax';

const pixels = Array.from({ length: 8 }, (_, y) =>
  Array.from({ length: 16 }, (_, x) => ({ r: x * 16, g: y * 30, b: 90 })));
console.log(ascii.fromImage(pixels, { width: 16, dither: 'atkinson' }));  // crisp, high contrast

const rows = [['Note'], ['a long cell that has to wrap somewhere sensible']];
console.log(ascii.table(rows, { maxWidth: 24, wrap: true, balancedWrap: true }));

console.log(balancedWrap('I am a very long sentence here', 11));  // minimum raggedness
console.log(catmullRom(0, 10, 20, 30, 0.5));             // → 15 (smooth spline)
console.log(percentile([1, 2, 3, 4, 5], 50));            // → 3
```

Drop-in replacement for `1.6.1`.

### v1.6.1 — Phase 7 complete (progress groups) + gradient preset reuse

- 📊 **`createProgressGroup`** — several named bars under one title/theme, flicker-free (completes **Phase 7**)
- 🎨 **`presetStops(name)`** + **`hasPreset(name)`** — reuse a preset's colors anywhere
- 🖼️ **`gradientRect({ preset })`** — fill a rectangle from a named preset
- 🧪 **+45 tests**

```js
import { createProgressGroup, gradient, presetStops, gradientRect } from 'ansimax';

const group = createProgressGroup({ title: 'Deploying' });
group.add('api', 'API').add('web', 'Web');
group.update('api', 0.4, '12 MB/s');
group.complete('web');
group.render();

console.log(gradient('text', presetStops('viridis'), { mirror: true }));
console.log(gradientRect({ width: 40, height: 10, preset: 'plasma' }));
```

Drop-in replacement for `1.6.0`.

### v1.6.0 — Phase 7 progress meters + more gradient presets

- ⏱️ **`createETA`** — rolling-average time-remaining estimator (`eta()`, `rate()`, `progress()`)
- 📊 **`createThroughput`** — bytes/sec or ops/sec with auto-scaling units (`"1.5 MB/s"`)
- 🖥️ **`createLiveRegion`** — flicker-free multi-line region: redraws only changed lines
- 🎨 **8 new gradient presets** — `viridis`, `plasma`, `pastel`, `cyberpunk`, `mono`, `mint`, `dusk`, `cotton` (16 total)
- 🧪 **+35 tests**

```js
import { createETA, createThroughput, createLiveRegion } from 'ansimax';

// Both are rate meters, so they need two samples with time in between: one
// `update` has no interval to measure against and reports nothing yet.
const eta = createETA({ total: 1000 });
eta.update(0);
await new Promise((r) => setTimeout(r, 100));
eta.update(250);
console.log(eta.eta());              // "300ms" — 750 left at 2500/s

const tp = createThroughput({ unit: 'bytes' });
tp.update(0);
await new Promise((r) => setTimeout(r, 100));
tp.update(1572864);
console.log(tp.format());            // "15 MB/s"

const region = createLiveRegion();
region.render(['A: 10%', 'B: 0%']);
region.render(['A: 100%', 'B: 0%']); // only line A rewritten
```

Drop-in replacement for `1.5.2`.

### v1.5.2 — Documentation audit: every example verified copy-paste-runnable

- ✅ **All 52 README examples** executed against the real package and fixed (missing imports, self-contained snippets)
- ✅ **docs/examples-{mjs,cjs,ts}.md** — 33/33 blocks each pass (ran ESM/CJS, type-checked TS); fixed 8 real TS API/type bugs
- 🎬 **showcase.md rewritten** as one cohesive enterprise app ("Stardust Deploy") combining every module — not isolated snippets
- 📝 **No library code changed** — documentation-only quality release

Drop-in replacement for `1.5.1`.

### v1.5.1 — Tween/spring quality-of-life: repeat, yoyo, callbacks, stagger

- 🔁 **`repeat` + `yoyo`** — loop a tween N times (or `Infinity`), alternating direction
- 📣 **`onStart` / `onComplete`** — lifecycle callbacks on `tween` and `spring` (not fired on abort)
- 🎞️ **`stagger()`** — cascade a list of animations, each offset by `gap × index`
- 🧪 **+22 tests**
- 🔵 **Roadmap**: declared the frozen **AXSS → AXB** styling pipeline (Phase 15, awaiting `ansimax-native`)

```js
import { tween, stagger } from 'ansimax';

const draw = (v) => process.stdout.write(`\r${v.toFixed(2)}`);
const ctrl = new AbortController();
setTimeout(() => ctrl.abort(), 1500);
await tween({ from: 0, to: 1, duration: 200, repeat: Infinity, yoyo: true, onUpdate: draw, signal: ctrl.signal });

// stagger a list — each row's animation starts 80ms after the previous
const rows = [{ setOpacity(v) {} }, { setOpacity(v) {} }, { setOpacity(v) {} }];
await stagger(rows.map((row) => (s) =>
  tween({ from: 0, to: 1, duration: 200, onUpdate: (v) => row.setOpacity(v), signal: s })
), 80);
```

Drop-in replacement for `1.5.0`.

### v1.5.0 — Phase 6 closure: tween engine, spring physics, composition DSL

- 🎬 **Tween engine** — `tween()` interpolates numbers, arrays, and objects over time with easing
- 🌱 **Spring physics** — `spring()` react-spring-style (stiffness/damping/mass)
- 🔗 **Composition DSL** — `sequence`, `parallel`, `delay`, `tweenStep`, `springStep`
- 🧪 **+40 tests** · **Phase 6 complete**

```js
import { tween, spring, sequence, delay } from 'ansimax';

// `draw` is your render callback — here it just prints the current value
const draw = (v) => process.stdout.write(`\r${Math.round(v)}   `);

await tween({ from: 0, to: 100, duration: 1000, easing: 'easeOutCubic', onUpdate: draw });
await spring({ from: 0, to: 100, config: { stiffness: 210, damping: 20 }, onUpdate: draw });

await sequence([
  (s) => tween({ from: 0, to: 100, duration: 300, onUpdate: draw, signal: s }),
  delay(200),
  (s) => tween({ from: 100, to: 0, duration: 300, onUpdate: draw, signal: s }),
]);
```

All `AbortSignal`- and `reducedMotion`-aware. Drop-in replacement for `1.4.13`.

### v1.4.13 — Phase 2 & 3 improvements: mirror gradients, HSL interpolation, ramp registry

- 🔁 **Mirror gradients** — `mirror: true` reflects the palette (`A→B→C→B→A`) on `gradient`, `createGradient`, `gradientRect`
- 🎨 **Interpolation space** — `interpolation: 'rgb' | 'hsl' | 'oklab'` for vivid or perceptually-smooth blends
- 🖼️ **ASCII ramp registry** — `registerAsciiRamp` + 3 new presets (`minimal`, `thermal`, `hearts`)
- 🧪 **+27 tests**

```js
import { gradient, registerAsciiRamp, ascii } from 'ansimax';

gradient('symmetric', ['#ff0000', '#00ff00', '#0000ff'], { mirror: true });
gradient('vivid', ['#ff0000', '#0000ff'], { interpolation: 'hsl' });

registerAsciiRamp('retro', ' .oO0');
// `pixels` is a 2D array of { r, g, b } — here a tiny 2×2 sample
const pixels = [
  [{ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }],
  [{ r: 128, g: 128, b: 128 }, { r: 0, g: 0, b: 0 }],
];
console.log(ascii.fromImage(pixels, { ramp: 'retro' }));
```

Drop-in replacement for `1.4.12`.

### v1.4.12 — Logging integration + Phase 4/2 improvements

- 🪵 **Logging** — `createLogger()` with 7 levels, structured fields, child loggers, pluggable transports
- 🔌 **Drop-in shims** — `asConsole`, `pinoShim`, `winstonTransport`
- 🖊️ **Markdown `==highlight==`** — GFM/Obsidian mark support
- 📋 **`ascii.table` caption** — dimmed, centered note below the table
- 🧪 **+40 tests**

```js
import { createLogger } from 'ansimax';

const log = createLogger({ level: 'debug', name: 'api' });
log.info('server started', { port: 3000 });
log.child({ reqId: 'abc' }).debug('handling request');
```

**Phase 4 is now complete** (logging was the final item). Drop-in replacement for `1.4.11`.

### v1.4.11 — Phase 4 closure: theme registry, footnotes, HTML blocks

- 🎨 **Custom markdown themes** — `registerMarkdownTheme(name, palette)`, validated at registration
- 📌 **Footnotes** — `[^label]` + `[^label]: text`, numbered by first reference (GFM behavior)
- 🏷️ **HTML blocks** — `htmlMode: 'strip' | 'raw' | 'hide'` (CommonMark §4.6)
- 🧪 **+38 tests**

```js
import { registerMarkdownTheme, markdown } from 'ansimax';

registerMarkdownTheme('solarized', {
  h1: ['#b58900', '#cb4b16'], h2: '#cb4b16', h3: '#d33682',
  h4: '#6c71c4', h5: '#268bd2', h6: '#2aa198',
  code: '#b58900', codeBlockBorder: '#586e75', link: '#268bd2',
  blockquote: '#586e75', hr: '#586e75', tableHeader: '#cb4b16',
});

markdown.render('# Title\n\nCited[^a].\n\n[^a]: The note.', { theme: 'solarized' });
```

**Phase 4 is now complete.** Drop-in replacement for `1.4.10`.

### v1.4.10 — ascii module split + table minColWidth

- 🧩 **`ascii/` module split** — 1575-line `index.ts` → 9 focused modules (types/fonts/render/shapes/image/figlet/stream/table/index)
- 📏 **`ascii.table` `minColWidth`** — floor on column shrinking so narrow columns stay legible

```js
import { ascii } from 'ansimax';

const rows = [
  ['Name', 'Role', 'Location'],
  ['Ada Lovelace', 'Engineer', 'London'],
  ['Alan Turing', 'Researcher', 'Manchester'],
];
console.log(ascii.table(rows, { maxWidth: 30, minColWidth: 4 }));
// No column shrinks below 4 visible chars
```

The module split is pure rearrangement — the `ascii` namespace and all exports are 100% backward-compatible. The dependency graph is strictly layered and acyclic. Drop-in replacement for `1.4.9`.

### v1.4.9 — Table cell wrapping + coverage hardening

- 📝 **`ascii.table` cell wrapping** — `wrap: true` word-wraps long cells to multiple lines instead of truncating
- 🧪 **Coverage hardening** — closed remaining v1.4.8 branch gaps (reachable → tests, unreachable → documented `istanbul ignore`)

```js
import { ascii } from 'ansimax';

ascii.table([
  ['id', 'description'],
  ['1', 'a fairly long description that wraps neatly across several lines'],
], { maxWidth: 40, wrap: true });
```

Column sizing runs first (water-filling), then cells wrap within the resulting widths. Rows grow to fit their tallest cell. `wrap: false` (default) keeps v1.4.8 ellipsis behavior.

Drop-in replacement for `1.4.8`.

### v1.4.8 — Grids, tables, wrapping + scroll regions

Four additive features, zero breaking changes:

- 📊 **`ascii.table`** — auto-layout tables with 6 border styles + water-filling column sizing
- 🔲 **`panels.wrap`** — flex-wrap-style block flow (greedy bin-packing)
- 📐 **`grid` per-cell align** — `cellAlign: ['start', 'center', 'end']`
- 🖥️ **`cursor.scrollRegion` + `cursor.batch`** — DECSTBM scroll regions + atomic writes (Phase 5)
- 🧪 **+36 tests**

```js
import { ascii, panels, cursor } from 'ansimax';

// Auto-sized table (widest column shrinks first when over budget)
console.log(ascii.table([
  ['Name', 'Role', 'Commits'],
  ['Ada', 'Author', '1200'],
], { align: ['left', 'left', 'right'], maxWidth: 40 }));

// Wrap cards to fit the terminal width
const cards = ['A', 'B', 'C', 'D'].map((c) => ascii.box(c, { padding: 1 }));
console.log(panels.wrap(cards, { maxWidth: 60, gapX: 2, gapY: 1 }));

// Pinned header/footer with a scrolling body
process.stdout.write(cursor.scrollRegion(2, 23));
```

Drop-in replacement for `1.4.7`.

### v1.4.7 — Reference links + flexbox layout

Two roadmap items, zero breaking changes:

- 🔗 **Markdown reference links** — `[text][ref]`, `[text][]`, `[shortcut]` + `[ref]: url "title"` definitions
- 📐 **`panels.flex`** — flexbox-style layout with `justify` (start/end/center/between/around/evenly) + `grow` weights
- 🧪 **+30 tests**

```js
import { panels, ascii, markdown } from 'ansimax';

const [boxA, boxB, boxC] = ['A', 'B', 'C'].map((c) => ascii.box(c, { padding: 1 }));

// Flexbox layout
console.log(panels.flex([boxA, boxB, boxC], { width: 60, justify: 'between' }));
console.log(panels.flex([boxA, boxB], { width: 40, grow: [3, 1] }));  // A grows 3× as much

// Reference links
markdown.render(`
See [the docs][docs] and [shortcut].

[docs]: https://docs.example.com "Documentation"
[shortcut]: https://example.com
`);
```

Both build on v1.4.6 foundations (link placeholders + `distribute`). Every `flex` justify strategy conserves total width exactly.

Drop-in replacement for `1.4.6`.

### v1.4.6 — Consolidation v4 + math toolkit + autolinks

Maintenance + feature release. Zero breaking changes:

- 🧹 **`HEX_RE` consolidated** — 5 duplicate copies → 1 (`isHexColor`)
- 🔢 **New `utils/math` toolkit** — `lerp`, `smoothstep`, `mod`, `gcd`, `distribute`, and more (15 pure functions)
- 🔗 **Markdown autolinks** — `<https://…>` and bare URLs render as terminal hyperlinks
- 🧪 **+44 tests**

```js
import { smoothstep, distribute, mod } from 'ansimax';

smoothstep(0, 1, 0.25);      // → 0.15625 (Hermite easing)
distribute(10, 3);           // → [4, 3, 3] (sums exactly to 10)
mod(-1, 4);                  // → 3 (true modulo)

import { markdown } from 'ansimax';
markdown.render('Docs at https://example.com');  // clickable link
```

Drop-in replacement for `1.4.5`.

### v1.4.5 — Panels refactor + syntax highlighting

Two big improvements, zero breaking changes:

- 🎨 **Syntax highlighting** for code blocks (js/ts/json/bash with aliases)
- 📁 **Panels module refactored** from 1116-line monolith → 7 focused submodules
- 🧩 **`grid` decomposed** into 3 pure phases (resolve → pack → render)
- ➕ **3 new exports**: `highlightCode`, `tokenizeCode`, `isHighlightSupported`
- 🧪 **+50 tests**

```js
import { markdown } from 'ansimax';

console.log(markdown.render(`
\`\`\`js
const greet = (name) => \`Hello, \${name}!\`;
\`\`\`
`));
// Renders with keyword highlighting (const), string coloring, etc.
```

Supported languages: **js/javascript/jsx**, **ts/typescript/tsx**, **json**, **bash/sh/shell/zsh**.

Direct API:

```js
import { highlightCode, tokenizeCode, isHighlightSupported } from 'ansimax';

highlightCode('const x = 42;', 'js');    // ANSI-colored string
tokenizeCode('const x = 42;', 'js');     // [{ kind, text }, ...]
isHighlightSupported('rust');            // false
```

Drop-in replacement for `1.4.4`.

### v1.4.4 — Grid areas + task lists + setext headings

Patch release finishing the Phase 4 roadmap:

- 🎨 **`panels.gridAreas`** — CSS Grid-style template areas with rectangle validation
- ✅ **Task lists** in markdown: `- [ ]` and `- [x]` (GFM syntax)
- 📄 **Setext headings** in markdown: `text\n===` (h1) and `text\n---` (h2)
- 🧪 **+27 tests** for all new features

```js
import { panels, markdown, ascii } from 'ansimax';

// CSS Grid template areas
panels.gridAreas(
  { header: 'HEAD', sidebar: 'SIDE', main: 'MAIN', footer: 'FOOT' },
  {
    areas: [
      ['header',  'header', 'header'],
      ['sidebar', 'main',   'main'  ],
      ['footer',  'footer', 'footer'],
    ],
  }
);

// Task lists render as [ ] / [✓]
markdown.render(`
- [ ] pending
- [x] done
- regular item
`);

// Setext headings work identically to # H1 / ## H2
markdown.render(`
Title
=====

Subtitle
--------
`);
```

Rectangle validation catches non-contiguous areas at compile time:
```
Error: areas: "foo" is not a rectangle — cells at [0,0]..[1,1]
       have 3 occurrences, expected 4
```

Drop-in replacement for `1.4.3`.

### v1.4.3 — Grid rowSpan + markdown escapes + nested lists

Patch release with 3 substantial new features:

- 🎯 **`panels.grid` rowSpan** — CSS Grid-style multi-row layouts using mark-and-pack algorithm
- ⛓️ **CommonMark escapes** in markdown: `\*`, `\_`, `\`, `\\`, `\[`, `\]`, `\~`
- 🌳 **Nested lists** in markdown — recursive indentation-based sublists with depth-aware bullets
- 🧪 **+27 tests** for all new features

```js
import { panels, ascii, markdown } from 'ansimax';

const [sidebar, top, bottom, side2] = ['nav', 'top', 'bottom', 'aside']
  .map((c) => ascii.box(c, { padding: 1 }));

// CSS Grid-style layout
console.log(panels.grid([sidebar, top, bottom, side2], {
  columns: 3,
  colSpan: [1, 2, 2, 1],
  rowSpan: [2, 1, 1, 1],
  cellHeight: 4,
}));

// Escape literal markdown characters
markdown.render('Show \\*literal asterisks\\*');

// Nested lists
markdown.render(`
- Outer
  - Nested
    - Deep
`);
```

**Note**: `Block.type === 'list'` items are now `ListItem[]` (was `string[]`).
Only affects external code using `parseBlocks` directly; `markdown.render` users are unaffected.

### v1.4.2 — Internal consolidation v3

Patch release continuing v1.3.7's DRY work. Zero behavior changes:

- ➕ **`ensureString(value)`** — coerce to string (null/undefined → '')
- ➕ **`clampNonNeg(n, fallback?)`** — non-negative integer with safe fallback
- ➕ **`clampPositiveInt(n, fallback?)`** — positive integer (≥ 1) with safe fallback
- 🧹 Removed **10 duplicate inline implementations** across components, frames, loaders, trees
- 🧪 **+18 tests** for the consolidated helpers

```js
import { ensureString, clampNonNeg, clampPositiveInt } from 'ansimax';

ensureString(null)              // → ''
clampNonNeg(-3)                 // → 0
clampPositiveInt(0)             // → 1  (clamped up)
clampPositiveInt(NaN, 10)       // → 10 (fallback)
```

Drop-in replacement for `1.4.1`.

### v1.4.1 — Grid v2 + markdown refactor

Patch release. Zero breaking changes:

- 🎯 **`panels.grid` — colSpan**: per-block column span (CSS Grid-style auto-flow)
- 📏 **`panels.grid` — cellHeight**: uniform row heights (complements `cellWidth`)
- 🔀 **`panels.grid` — flow**: `'row'` (default) or `'column'` auto-flow direction
- 📁 **`markdown` refactored** from 522-line monolith → 5 focused submodules (API unchanged)
- 🌳 Submodule imports enabled: `import { parseBlocks } from 'ansimax/markdown/block-parser'`
- 🧪 **+32 tests**

```js
import { panels, ascii } from 'ansimax';

const [header, sidebar, content] = ['Header', 'Nav', 'Content']
  .map((c) => ascii.box(c, { padding: 1 }));

// Header spans both columns, then sidebar + content side by side
console.log(panels.grid([header, sidebar, content], {
  columns: 2,
  colSpan: [2, 1, 1],
  cellHeight: 10,    // uniform row height
}));
```

Drop-in replacement for `1.4.0`.

### v1.4.0 — Phase 4 closure: Markdown rendering 🎉

**Minor release** completing Phase 4 with the new `markdown` module:

- 📝 **`markdown.render(source, opts?)`** — full markdown → terminal pipeline
- 🧩 **`markdown.parseBlocks` + `markdown.parseInline`** — low-level helpers
- 🎨 **Themes**: `'dark'` (default) and `'light'`
- 📐 Renders headings (h1–h6), bold/italic/strikethrough/code, lists, tables, blockquotes, HRs, links
- 🔗 Links use OSC 8 hyperlinks (clickable in modern terminals)
- 📦 Code blocks rendered in `ascii.box` with language label
- 🚀 **Zero new dependencies** — reuses existing `color`, `gradient`, `ascii`, `components`, `hyperlink`
- 🧪 **+54 tests** for parser + renderer

```js
import { markdown } from 'ansimax';

console.log(markdown.render(`
# Welcome

This is **bold** with \`code\` and [a link](https://example.com).

- Feature one
- Feature two

\`\`\`js
const x = 42;
\`\`\`
`));
```

Phase 4 is now complete. Later v1.4.x refinements: nested lists + task lists (v1.4.3–v1.4.4) ✅, syntax highlighting (v1.4.5) ✅, autolinks (v1.4.6) ✅. Still pending: CommonMark strict (reference links, footnotes).

### v1.3.7 — Internal consolidation + clamp helpers

Maintenance release focused on code cleanup. Zero behavior changes:

- ➕ **`clampPercent(value)`** — clamp + coerce to 0–100 range (NaN/non-numeric → 0)
- ➕ **`clampInt(value, min, max, fallback?)`** — integer clamp with safe fallback
- 🧹 Removed 5 duplicate copies of `isFiniteNumber` across modules (now imported from `utils/helpers`)
- 🧹 Removed 2 duplicate copies of `clampPercent` (components + loaders)
- 🧹 Removed 1 duplicate `clampInt` from images
- 🧪 **+13 tests** for the consolidated helpers

```js
import { clampPercent, clampInt } from 'ansimax';

clampPercent(150)              // → 100  (clamped)
clampPercent(NaN)              // → 0    (safe fallback)
clampInt(50.7, 0, 100)         // → 50   (floored + clamped)
clampInt(NaN, 0, 100, 25)      // → 25   (fallback when invalid)
```

Drop-in replacement for `1.3.6`.

### v1.3.6 — Branch coverage improvements

Maintenance release. Zero behavior changes:

- 🧪 **+19 tests** covering defensive branches in panels, frames, loaders
- 🧹 Improved `istanbul ignore` comments for genuinely unreachable branches
- ✅ Drop-in replacement for `1.3.5` — same `dist/` output

### v1.3.5 — Mathematical color science + cleanup

Patch release focused on math depth and code cleanliness. Zero breaking changes:

- 🎨 **Oklab color space** — `rgbToOklab` / `oklabToRgb`. Perceptually uniform gradients
- 🌈 **HSL color space** — `rgbToHsl` / `hslToRgb`. Hue rotation, color manipulation
- 🎯 **`lerpColor` / `gradientColor` / `gradientStops`** all accept `space: 'rgb' | 'hsl' | 'oklab'` (default `'rgb'`, retro-compatible)
- 🥄 **`mixColors(a, b, t, space)`** — semantic alias, accepts hex strings or RGB
- 📐 **`quantizeColor(color, levels)`** — palette reduction (posterize effect)
- ⚡ **`easings` library** — full Robert Penner set (quad/cubic/quart/quint/sine/expo/circ/back/elastic/bounce in/out/inOut)
- 🧮 **`isFiniteNumber` + `safeInt` + `clampByte`** — exported numeric helpers (consolidates 25+ duplicate defensive patterns)
- 🧪 **+82 tests** including math correctness validation

```js
import { lerpColor, easings, animate, mixColors } from 'ansimax';

// Perceptually-uniform gradient midpoint
mixColors('#ff0000', '#0000ff', 0.5, 'oklab');
// → { r: 140, g: 83, b: 162 } — vibrant magenta
// (vs naive RGB: { r: 128, g: 0, b: 128 } — muddy purple)

// Bouncing counter animation
await animate.countUp(0, 1000, {
  duration: 2000,
  easing: easings.easeOutBounce,
});
```

Drop-in replacement for `1.3.4`.

### v1.3.4 — Feature additions across animations, configure, utils

Patch release with opt-in additions to several modules. Zero breaking changes:

- 🎬 **`animate.shake(text, opts)`** — horizontal tremble effect for error feedback
- 🔢 **`animate.countUp(from, to, opts)`** — animated numeric counters with format/easing
- ⚙️ **`setConfigValue(key, value)`** — single-key config shortcut + `subscribeConfig` alias
- 🔗 **`hyperlink(url, label)`** — OSC 8 clickable terminal links (VS Code, iTerm2, WezTerm, Kitty...)
- 🧹 **`clearLine()`** — convenience helper for render loops
- 🎨 **`gradientStops(start, end, count)`** — procedural N-color stops
- 🛡️ **`escapeForRegex(str)`** — escape user input for regex literals
- 📏 **`measureBlock(block)`** — get ANSI-aware dimensions of multi-line text
- 📐 **`node-globals.d.ts`** — added `AsyncIterator`/`AsyncIterable`/`AsyncGenerator` ambient types
- 🧪 **+45 tests** across animations, configure, utils

```js
import { animate, hyperlink } from 'ansimax';

await animate.countUp(0, 1000, {
  duration: 1500,
  format: (n) => `$${n.toLocaleString()}`,
});

console.log(`See ${hyperlink('https://npmjs.com/ansimax', 'the npm page')}`);
```

Drop-in replacement for `1.3.3`.

### v1.3.3 — Features for panels, json, ascii

Patch release with new opt-in features. Zero breaking changes:

- 📐 **`panels.grid(blocks, opts)`** — N-column grid layout with auto-flow, gaps, alignment, and optional uniform cell width
- 🎯 **`panels.frame` + `ascii.box` + `ascii.divider`** all get a `titleAlign` (or `align`) option: `'left'`, `'center'` (default), `'right'`
- 🏷️ **`ascii.box` new `title` option** — show a label in the top border (expands box if title is wider than content)
- 📅 **`json.pretty` supports Map / Set / Date natively** — `Date(...)`, `Map(N) [...]`, `Set(N) [...]` in display mode
- 📤 **`json.pretty` new `mode: 'json'`** — produces strict, parseable JSON (no colors, drops undefined/functions/symbols, throws on circular)
- 🧪 **+38 tests** across panels + json + ascii

```js
import { panels, json, ascii } from 'ansimax';

const cards = ['Users: 1.2k', 'Revenue: $4.5k', 'Errors: 3', 'Uptime: 99.9%']
  .map((c) => ascii.box(c, { padding: 1 }));
const data = { users: 1200, revenue: 4500 };

// 2×2 grid of metric cards
console.log(panels.grid(cards, { columns: 2, gapX: 2 }));

// Title in box top border
console.log(ascii.box('content', { title: 'Section', titleAlign: 'left' }));

// Strict JSON output (parseable)
const out = json.pretty(data, { mode: 'json' });
JSON.parse(out);   // ✓ works
```

Drop-in replacement for `1.3.2`.

### v1.3.2 — Documentation polish for frames + images

Patch release with significantly improved JSDoc + IntelliSense coverage:

- 📝 **`frames` module** — `play`, `generate`, `live`, `morph`, `presets` now have full JSDoc with 17 runnable examples
- 📝 **`images` module** — `renderPixelArt`, `gradientRect`, `createCanvas`, `SPRITES` now have 18 runnable examples
- 🎯 **Total**: +35 new `@example` blocks visible in your editor

```js
import { frames, color } from 'ansimax';

const myFrames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧'];
const ctrl = new AbortController();
setTimeout(() => ctrl.abort(), 2000); // stop after 2s

await frames.play(myFrames, {
  interval: 80,
  loop: true,
  signal: ctrl.signal,
  onFrame: (f, i) => color.cyan(`[${i}] ${f}`),
}).promise;
```

Pure documentation release — no code, API, or test changes.
Drop-in replacement for `1.3.1`.

### v1.3.1 — Polish for panels + json

Patch release improving the modules from v1.3.0 with quality-of-life additions:

- 🎯 **`panels.center(block, opts)`** — center a block horizontally (and optionally vertically) in a known width
- 🖼️ **`panels.frame(block, opts)`** — lighter alternative to `ascii.box`: top/bottom rules only, with optional title + padding
- 📋 **`json.pretty` option `sortKeys`** — alphabetic key order for deterministic diffs
- 📐 **`json.pretty` option `inlineArrayMaxLength`** — short arrays of primitives now render as `[1, 2, 3]` on one line (default threshold: 60 chars)
- 🧪 **+26 tests** across panels + json modules

```js
import { panels, json, ascii } from 'ansimax';

// Center a box inside the terminal
console.log(panels.center(ascii.box('Hello'), { width: 80 }));

// Lighter decorative frame
console.log(panels.frame('Body', { title: 'Header', padding: 1 }));

// Sorted, with inline arrays
console.log(json.pretty({ zebra: [1, 2, 3], apple: 'A' }, { sortKeys: true }));
// {
//   "apple": "A",
//   "zebra": [1, 2, 3]
// }
```

Drop-in replacement for `1.3.0`.

### v1.3.0 — Phase 4 progress: Panels + JSON pretty-print

Minor release adding two new top-level modules — split layouts and JSON pretty-printing:

- 🪟 **`panels` module** — `vsplit` (columns) + `hsplit` (rows) with ANSI-aware width, alignment (`start`/`center`/`end`), gap, fixed-width mode, nesting
- 🎨 **`json` module** — colored JSON pretty-printer with depth limit, item limit, string truncation, circular reference detection
- 🛣️ **Phase 4 roadmap**: 8/15 → **10/15** complete

```js
import { panels, json, ascii } from 'ansimax';

// Side-by-side columns
console.log(panels.vsplit([
  ascii.box('Sidebar', { width: 20 }),
  ascii.box('Main',    { width: 40 }),
], { gap: 2 }));

// Pretty-print JSON
console.log(json.pretty({ name: 'app', tests: 2000 }, { maxDepth: 3 }));
```

Drop-in replacement for `1.2.8`. Two new modules, zero breaking changes.

### v1.2.8 — Documentation polish

Patch release with massively improved JSDoc + IntelliSense coverage:

- 📝 **`components` module** — `table`, `badge`, `status`, `timeline` now have full JSDoc with runnable examples
- 📝 **`loaders` module** — `loader.spin` and `loader.tasks` now show usage patterns in IntelliSense
- 📝 **`themes` module** — full JSDoc with switching, registering, subscribing examples
- 📝 **`animations` module** — `animate.typewriter` and `animate.fadeIn` show how to use abort signals, reduced-motion, custom colors
- 📝 **`ascii.box`** — 4 examples (basic, multiline, fixed-width, colored content)
- 📖 **Error codes section** in README — all 8 `ANSIMAX_*` codes documented

Total: ~30 new `@example` blocks visible in your editor. No code changes —
your existing programs run identically.

Drop-in replacement for `1.2.7`.

### v1.2.7 — Bug fixes + robustness

Patch release focused on edge case handling and better DX:

- 🐛 **`fromImage` rejects invalid dimensions explicitly** — `width: 0`, `NaN`, `Infinity` now return `''` instead of clamping silently
- 🐛 **`figletText('')` returns `''`** — previously returned empty rows
- 🛡️ **Non-rectangular grids handled gracefully** — rows of different widths no longer crash `fromImage`
- 🎯 **Error codes added throughout ASCII module** — `ANSIMAX_INVALID_FIGLET_HEADER`, `ANSIMAX_INVALID_FONT_NAME`, etc. for programmatic catch
- 📝 **Better error messages** — `parseFiglet` now includes a snippet of the problematic input

```js
try {
  ascii.registerFont('big', myFont);  // 'big' is reserved
} catch (e) {
  if (e.code === 'ANSIMAX_RESERVED_FONT_NAME') {
    ascii.registerFont('big', myFont, { force: true });  // override
  }
}
```

Drop-in replacement for `1.2.6`.

### v1.2.6 — ASCII module improvements

Patch release with ASCII engine improvements:

- 🎨 **4 new built-in ramps** — `binary`, `dots`, `shades`, `ascii64`
- 🖼️ **`bgColor` option** in `fromImage` — colors go on background (great with `ramp: 'binary'` for photo effect)
- 🔆 **`brightness` and `contrast`** pre-adjustment in `fromImage` — tune tonal range without re-processing
- 📏 **`kerning` option** in `figletText` — control space between glyphs
- 📄 **Multi-line `figletText`** — input with `\n` renders multiple FIGfont blocks with optional `lineSpacing`

```js
import { ascii } from 'ansimax';

// `pixels` is a 2D array of { r, g, b }
const pixels = Array.from({ length: 8 }, (_, y) =>
  Array.from({ length: 8 }, (_, x) => ({ r: x * 32, g: y * 32, b: 128 })),
);

// Photo-like rendering with colored background blocks
console.log(ascii.fromImage(pixels, {
  width: 80,
  bgColor: true,
  ramp: 'binary',
  brightness: 0.1,
  contrast: 0.2,
}));

// Multi-line banner with a built-in font (use ascii.figlet for built-ins)
console.log(ascii.figlet('TITLE', { font: 'big' }));
```

Drop-in replacement for `1.2.5`.

### v1.2.5 — Phase 3 complete: image-to-ASCII engine

Minor release closing the ASCII engine roadmap with 5 new features:

- 🖼️ **`ascii.fromImage(pixels, opts)`** — Image → ASCII converter (input: `PixelGrid`)
- 🎨 **Color ASCII rendering** — `color: true` preserves source colors
- 📐 **Floyd-Steinberg dithering** — `dither: 'floyd-steinberg'` for smoother tonal gradients
- 👤 **Face-optimized mode** — `faceMode: true` boosts midtone contrast for portraits
- 🔠 **Figlet (.flf) support** — `parseFiglet()` + `ascii.figletText()` for 250+ community fonts
- ⚡ **Bonus: Sobel edge detection** — `edgeDetect: 'sobel'` for line-art effects

```js
import { readFileSync } from 'node:fs';
import { ascii, parseFiglet } from 'ansimax';

// Build a small PixelGrid by hand (use sharp/jimp/etc for real images —
// see Image → ASCII section above)
const pixels = [
  [{ r: 255, g: 0, b: 0 }, { r: 0, g: 255, b: 0 }],
  [{ r: 0, g: 0, b: 255 }, { r: 255, g: 255, b: 0 }],
];

// Image to ASCII (input from sharp/jimp/etc, no decoder dependency)
console.log(ascii.fromImage(pixels, {
  width: 80,
  color: true,
  dither: 'floyd-steinberg',
  ramp: 'detailed',
}));

// Figlet rendering
const font = parseFiglet(readFileSync('./standard.flf', 'utf8'));
console.log(ascii.figletText('Hello!', font));
```

Drop-in replacement for `1.2.4`.

### v1.2.4 — Gradient utilities + inspectability

Patch release adding inspection metadata and a `reverseGradient()` helper:

- 🔍 **`ReusableGradient` exposes `.stops`, `.resolvedStops`, `.defaultOptions`** — all frozen, all read-only
- 🔄 **`reverseGradient()` helper** — flips a gradient's stop order (works with arrays or `ReusableGradient`)
- 🎯 **`presets` exported as canonical name** — alongside the existing `colorPresets` alias

```js
import { createGradient, reverseGradient } from 'ansimax';

const fire = createGradient(['#ff5555', '#ffb86c', '#f1fa8c']);
const ice  = reverseGradient(fire);

console.log(fire.stops);  // ['#ff5555', '#ffb86c', '#f1fa8c']  — read-only
console.log(fire('warm'));
console.log(ice('cool'));
```

Drop-in replacement for `1.2.3`.

### v1.2.3 — Gradient factory + performance

Patch release adding a performance-oriented API:

- ⚡ **`createGradient()` factory** — pre-resolves hex stops once for reuse, ~40-60% faster for animation loops and bulk colorizing
- 📖 More JSDoc with runnable examples
- 🎯 Matches the `ColorFn` signature — works as `colorFn` in `ascii.banner`, themes, etc.

```js
import { createGradient, ascii } from 'ansimax';

const fire = createGradient(['#ff5555', '#ffb86c', '#f1fa8c']);
console.log(fire('Reused colors!'));
console.log(ascii.banner('FIRE', { colorFn: fire }));
```

Drop-in replacement for `1.2.2`.

### v1.2.2 — Quality polish

Patch release focused on API ergonomics and robustness refinements.

- ✨ **`animateGradient` is now thenable** — `await animateGradient(...)` directly without `.done`
- 🎯 **Stable error codes** — theme errors carry `.code` properties (`ANSIMAX_UNKNOWN_THEME`, etc.) for programmatic catch
- 🛡️ **Sandbox safety** — `animateGradient` no longer crashes when `process.stdout` is unavailable (workers, edge runtimes)
- 📖 **Better JSDoc** — `gradient()` now shows full IntelliSense with examples
- 🐛 **README fix** — Easing Curves snippet now copy-paste runnable

Drop-in replacement for `1.2.0`.

### v1.2.0 — Phase 2 complete: animated, eased & conic gradients

Minor release closing the gradient engine roadmap with three powerful features:

- 🌊 **`animateGradient()`** — color flow over time with proper lifecycle (Promise, signal, fps, direction)
- 📐 **Easing curves** — `linear` / `ease-in` / `ease-out` / `ease-in-out` / `cubic-bezier` / custom functions
- ⭕ **Conic gradients** — `gradientRect({ style: 'conic', startAngle })` for radial sweeps

```js
import { animateGradient, sleep } from 'ansimax';

const ctrl = animateGradient('Loading...', ['#ff79c6', '#bd93f9', '#8be9fd']);
await sleep(3000);
ctrl.stop();
```

Fully backwards-compatible — every 1.1.x program runs identically.

### v1.1.2 — Maturity & robustness

Patch release focused on quality refinements — no API changes.

- 🛡️ **`process.setMaxListeners` defensive bump** — prevents `MaxListenersExceededWarning` in HMR / nodemon / ts-node-dev setups where ansimax modules re-register cursor-restore handlers
- 🧪 **Uniform `TypeError` for theme validation** — `themes.register()` now consistently throws `TypeError` for structural / type errors (was a mix of `Error` and `TypeError`)
- 🎯 **`themes.use()` throws `RangeError`** for unknown theme names (was `Error`) — better semantic match for "value out of allowed set"
- 📝 **Cleaner barrel re-exports** — header comment now documents legacy aliases and recommends canonical names

Drop-in replacement for `1.1.1`.

### v1.1.1 — Bug fixes + cleaner examples

Patch release fixing two bugs from real-world v1.1.0 testing, plus a refreshed examples folder.

- 🐛 **Fixed `box()` crash** with `padding: { x, y }` — now gracefully falls back to default for non-numeric padding (also handles NaN, Infinity, strings)
- 🐛 **Fixed `components.menu()` cursor leak** on abrupt exit (Ctrl+C, SIGTERM) — emergency cleanup handlers now restore the cursor even when the process is killed mid-menu
- 📚 **New examples** — 10 TypeScript examples + 2 plain JS variants (`all-in-one.mjs` for ESM, `all-in-one.cjs` for CommonJS)
- 📖 **READMEs updated** — preview GIFs in the header, comprehensive showcase GIF in the footer

No API changes — drop-in replacement for `1.1.0`.

### v1.1.0 — Comprehensive hardening + new features

A massive robustness pass across every module, plus a new `trees` module. **100% backward compatible** — every existing API works identically.

**Highlights:**

- 🌳 **New `trees` module** — builder API + plain-data API, 4 styles, cycle detection, algorithms (`walk`, `find`, `count`, `map`, `filter`)
- ⚙️ **`configure.ts` upgrades** — `onConfigKeyChange`, `pauseListeners` / `resumeListeners`, `withConfig()`, strict mode
- 🎨 **Themes** — per-instance isolation (multi-tenant safe), `tryUse`, `onChange` listeners, `unregister`, `bg*` helpers, dynamic `style(name)` accessor
- 🌈 **Colors** — `registerPreset` / `listPresets`, bounded LRU escape cache, NaN/Infinity-safe RGB, single-stop gradient UX
- 🖼️ **Images** — `Pixel` / `PixelGrid` exported, deep-clone `canvas.pixels`, defensive coords, ANSI cache LRU bounded
- 🔠 **ASCII** — `hasFont`, `measure`, `stream` with AbortSignal, grapheme-aware
- 🎞️ **Frames** — ref-counted cursor, crash-safe restore, `repeat: 0` = infinite, fps cap at 60, drift correction
- 🧱 **Components** — `menu([])` returns `MENU_CANCELLED` (no throw), defensive numeric inputs everywhere
- 🛠️ **Utils** — `setTitle`, `link` (OSC 8 hyperlinks), `bell`, `safeJson` (BigInt + circular), `once`, `escapeRegex`, `padBoth`, `nextTick`, `memoize` with custom keyFn, `debounce` with `maxWait`, throttled `onResize`
- 🧪 **Tests** — 4,023 tests across 44 suites, all green, 100% coverage

See [CHANGELOG.md](CHANGELOG.md) for the complete version history with per-module breakdowns.

### v1.0.0 — Initial release

- Core modules: `color`, `animate`, `ascii`, `loader`, `frames`, `components`, `themes`, `images`, `configure`
- TypeScript types exported, ESM + CJS dual build
- Adaptive color rendering (NO_COLOR / FORCE_COLOR / TTY detection)
- `AbortSignal` support across all blocking APIs
- 750+ tests, 85%+ coverage

---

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

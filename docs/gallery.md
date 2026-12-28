# Ansimax — Gallery

Every feature, with a screenshot and a runnable example. Every code block here is executed before each release.

[← Back to the README](../README.md)

---


### Colors & Gradients

<img src="../media/colors.png" alt="Colors and gradients" />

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

<img src="../media/animated-gradients.gif" alt="Animated gradients preview" />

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

<img src="../media/easing_curves.png" alt="Easing curves preview" />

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

<img src="../media/conic_gradients.png" alt="Conic gradients preview" />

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

<img src="../media/reusable-gradients.gif" alt="Reusable gradients preview" />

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

<img src="../media/ascii_art.png" alt="ASCII art" />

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
  <img src="../media/image-ascii-original.png" alt="Original photo" width="40%" />
</div>

<table>
  <tr>
    <td align="center">
      <img src="../media/image-ascii-1.png" alt="Monochrome mode" /><br/>
      <sub><b>1. Monochrome</b></sub>
    </td>
    <td align="center">
      <img src="../media/image-ascii-2.png" alt="Color + Floyd-Steinberg dithering" /><br/>
      <sub><b>2. Color + Floyd-Steinberg</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="../media/image-ascii-3.png" alt="Edge detection (Sobel)" /><br/>
      <sub><b>3. Edge detection (Sobel)</b></sub>
    </td>
    <td align="center">
      <img src="../media/image-ascii-4.png" alt="Face mode for portraits" /><br/>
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

<img src="../media/trees.png" alt="Trees" />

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

<img src="../media/pixel_art.png" alt="Pixel art" />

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

<img src="../media/components.png" alt="Components" />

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

<img src="../media/timeline.png" alt="Timeline" />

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

<img src="../media/loaders.gif" alt="Loaders and progress bars preview" />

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

<img src="../media/animations-1.gif" alt="Animations preview" />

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

<img src="../media/themes.png" alt="Themes" />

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

<img src="../media/panels.png" alt="Panels and split layouts preview" />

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

<img src="../media/json_pretty.png" alt="JSON pretty-print preview" />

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
qr.version;   // → 2
qr.size;      // → 25   (version * 4 + 17)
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
parseMouse('\x1b[<64;3;3M');  // { x: 3,  y: 3, button: 'none', action: 'wheel', wheel: 'up', ... }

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

formatISODate(when);   // '2026-12-01'
formatTime(when);      // '09:00'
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

## Windowing a long list (v1.10.3)

`viewport` decides which slice of a list is on screen in constant time, so a
view slices its data and draws only that — a 10,000-row list costs the window,
not the length. It holds no state: the window is derived from the cursor, so
the two cannot drift apart.

```js
import { createApp, signal, viewport, scrollbar } from 'ansimax';

const rows = Array.from({ length: 10_000 }, (_, i) => `row ${String(i).padStart(5)}`);
const cursor = signal(0);

const app = createApp({
  width: 24,
  height: 8,
  root: {
    id: 'list',
    focusable: true,
    view: ({ height }) => {
      const win = viewport({ total: rows.length, height, cursor: cursor.get(), margin: 2 });
      const bar = scrollbar(win, win.size);
      return rows.slice(win.start, win.end).map((row, i) => {
        const here = win.start + i === cursor.get();
        const thumb = bar && i >= bar.start && i < bar.start + bar.size ? '█' : '│';
        return `${here ? '▸' : ' '} ${row} ${thumb}`;
      });
    },
    keys: {
      down: () => { cursor.update((n) => Math.min(rows.length - 1, n + 1)); return true; },
      up: () => { cursor.update((n) => Math.max(0, n - 1)); return true; },
    },
  },
});

await app.done;
```

```text
▸ row     0 █            after 40 presses of ↓:
  row     1 │              row    35 │
  row     2 │              row    36 █
  row     3 │              row    37 │
  row     4 │              row    38 │
  row     5 │              row    39 │
  row     6 │            ▸ row    40 │
  row     7 │              row    41 │
                           row    42 │
```

`margin: 2` is why the cursor stops two rows clear of the bottom edge. The
thumb sits a row down rather than at the very top because the window *has*
scrolled — on an eight-row track over ten thousand rows the proportion rounds
to the top, and a scrollbar that says "at the top" when it is not is worse
than one that is a row out.

---

## Plugins (v1.10.3 — Phase 13)

A plugin is a plain object a package exports. No class to extend, no lifecycle
to implement — which means a package contributing two themes does not have to
depend on ansimax to do it.

```js
import {
  applyPlugin, fonts, stringRenderer, withCapabilities, resolveCapabilities, createApp,
} from 'ansimax';

const installed = applyPlugin({
  name: 'acme',
  fonts: { slab: { height: 3, glyphs: { A: ['###', '# #', '###'] } } },
  animations: { pulse: { frames: ['·', 'o', 'O', 'o'], interval: 90 } },
  capabilities: (caps) => (caps.isCI ? { colorDepth: 'none' } : undefined),
});

console.log(installed.keys);                      // ['acme/slab', 'acme/pulse']
console.log(fonts.get('acme/slab').glyphs.A.join('\n'));

// Output as a value: assert on it, snapshot it, send it.
const screen = stringRenderer({ columns: 20, rows: 3 });
const app = createApp({
  input: { isTTY: false, on: () => {}, removeListener: () => {} },
  output: screen,
  root: { view: () => 'rendered to a string' },
});
await app.done;
console.log(screen.lines());                      // ['rendered to a string', '']

// Force a profile for a test, and get the real one back afterwards.
console.log(withCapabilities({ colorDepth: 'none', isCI: true },
  () => resolveCapabilities().colorDepth));       // 'none'

installed.remove();
console.log(fonts.has('acme/slab'));              // false
```

Contributions live at `scope/name`, so two packages that both ship a `dracula`
theme are `acme/dracula` and `other/dracula` and neither can take the other's
slot. A name taken twice *within* one scope throws rather than overwriting,
because quietly replacing another package's work is what a registry exists to
prevent. Everything is validated before anything is registered, so a plugin
with one malformed font does not half-install.

---

## Constraint-based layout (v1.10.3)

`panels` splits a block in two. This answers a different question: given a
set of *relations* between sizes, what assignment satisfies them? Three panels
that each want 40 columns in a terminal 80 wide cannot all have what they
want, and the interesting part is which gives and by how much.

`createSolver` is Cassowary — the incremental simplex Apple's Auto Layout
uses. Strengths are symbolic weights, so the ordering is arithmetic rather
than a tier the solver branches on: a required constraint is never violated,
and the soft ones are missed in proportion to how hard they pull.

```js
import { createSolver, variable, constrain, exprSum as sum, exprTimes as times, Strength } from 'ansimax';

const total = variable('total');
const sidebar = variable('sidebar');
const body = variable('body');

const solver = createSolver();
solver.addAll([
  constrain(sum(sidebar, body), '==', total),                     // fill the width
  constrain(sidebar, '>=', 12),                                   // never collapse
  constrain(body, '>=', 20),
  constrain(sidebar, '==', times(total, 0.25), Strength.Medium),  // a quarter, ideally
]);

solver.edit(total);            // mark it editable once...
solver.suggest(total, 80);     // ...then a resize is a suggestion
solver.update();

sidebar.value;   // 20
body.value;      // 60
```

```text
 80 → sidebar 20  body 60     a clean quarter
 40 → sidebar 12  body 28     the quarter would be 10, so the minimum wins
 28 → sidebar 12  body 20     the minimums exactly fill it
```

`edit` and `suggest` are why this is usable at the speed a window gets
dragged: a suggestion changes one row's constant and re-runs the dual simplex,
rather than rebuilding the system. A terminal resize is one suggestion per
dimension.

For the common case — a strip of panels with minimums, maximums and
preferences — `solveSizes` says it in one call and hands back whole columns
that still add up to the total:

```js
import { solveSizes } from 'ansimax';

const { sizes, slack } = solveSizes({
  total: 80,
  gap: 1,
  items: [
    { id: 'nav', min: 10, prefer: 18, weight: 0 },
    { id: 'main', min: 15, weight: 2 },
    { id: 'aside', min: 8, weight: 1 },
  ],
});
// nav 18 · main 52 · aside 8 · slack 0
// at total 50: nav 18 · main 22 · aside 8 — the spare room splits 2:1
```

Anything `solveSizes` has no field for is three lines of `constrain`: two
panels that must stay equal however the window moves, one pinned to a third of
the width but never past 30 columns, a gutter that is whatever is left over.
It is the shortcut, not the ceiling.

---

## Axes, and the numbers on them (v1.10.4)

Every chart in this module drew its data and left the reader to guess the
scale. `axis: true` closes that — and the interesting half is not the rule and
the tick marks, it is choosing the numbers.

"Round numbers near the data" sounds like one rule and is four in competition.
A label set should be *simple* (1, 2, 5 read better than 3.7), should *cover*
the data without stranding it in the middle of the axis, should be *dense*
enough to read and no denser, and should stay legible. Those pull against each
other: `0 25 50 75 100` is simpler than `0 20 40 60 80 100` and worse if the
data stops at 82.

`axisTicks` is Talbot, Lin & Hanrahan's extended Wilkinson algorithm — the
labelling R's `pretty`, ggplot and d3 all reach for. Each candidate is scored
and the best wins, and the search is ordered so that a branch which cannot
beat the incumbent is cut before it is explored.

```js
import { axisTicks } from 'ansimax';

axisTicks(0, 82).ticks;                            // [ 0, 20, 40, 60, 80 ]
axisTicks(0, 82, { bounds: 'contain' }).ticks;     // [ 0, 30, 60, 90 ]
axisTicks(1000, 9412, { bounds: 'inside' }).ticks; // [ 1000, 3000, 5000, 7000, 9000 ]
```

Those three are not settings, they are three questions. `free` lets the labels
fall where they score best. `contain` makes them *define* the range, so they
have to cover it — and overshooting to 100 when the data stops at 82 strands it
in the lower four fifths of the axis, which the coverage term punishes harder
than an awkward step of 30. `inside` keeps every label within the range, which
is what annotating a plot that is already drawn needs, and is what the charts
use.

An area chart with a y axis and quarterly labels. `xLabels` is indexed by
**body column**, so 36 columns of twelve months is nine columns a quarter:

```js
import { areaChart } from 'ansimax';

const sales = [12, 19, 14, 27, 33, 25, 41, 38, 52, 47, 61, 58];
const months = [];
['Jan', 'Apr', 'Jul', 'Oct'].forEach((m, q) => { months[q * 9] = m; });

console.log(areaChart(sales, { width: 36, height: 9, axis: { xLabels: months } }));
```

```
60 ┤                               ███▄▄
   │                        ▃▃▃▃   █████
50 ┤                        ████▃▃▃█████
40 ┤                  ▃▃▃   ████████████
   │                  ███▆▆▆████████████
30 ┤            ▇▇▇   ██████████████████
   │        ▆▆▆▆███▃▃▃██████████████████
20 ┤  ▂▂▂   ████████████████████████████
   │  ███▃▃▃████████████████████████████
   └┬────────┬────────┬────────┬────────
    Jan     Apr      Jul      Oct
```

A label that would collide with one already placed is dropped rather than
overprinted: a collided label is worse than no label.

Gridlines fill only blank cells — a space, or the empty Braille cell a line
chart leaves — so they pass *behind* the data instead of erasing it. Escape
sequences are stepped over rather than written into, so a coloured chart keeps
its colours:

```js
import { lineChart } from 'ansimax';

const latency = Array.from({ length: 48 }, (_, i) => 120 + 70 * Math.sin(i / 6) + (i % 5) * 4);
console.log(lineChart(latency, { width: 48, height: 6, axis: { grid: true, yTicks: 4 } }));
```

```
200 ┤······⣀⠤⠒⠑⠤⠤⠤⠤⡀····························⢀⠔⢄⡠⠔
160 ┤··⢀⠔⠉⠊········⠱⣀⡀························⢀⠔⠁····
    │⠀⡰⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠒⠤⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⠎⠑⠁⠀⠀⠀⠀⠀⠀
120 ┤⠊··················⠱⣀···············⢀⠔⠁·········
 80 ┤·····················⠉⠒⠤⢤········⢀⠔⠒⠁···········
    │⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠣⠤⠤⠤⠔⢄⡠⠊⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
    └────────────────────────────────────────────────
```

`withAxes` does the same for any block of rows you already have, chart or not,
and `formatTick` is replaceable — the right label format is the one thing that
depends on the domain, since bytes want `1.2 MB` and money wants `$1.20`.

---

## Scrolling without redrawing (v1.10.4)

A damage-tracked redraw emits the rows that changed. For a dashboard that is
exactly right. For a log it is the wrong answer to the right question: scroll a
forty-row list by one line and *every* row differs, so the diff rewrites all
forty — and thirty-nine of them are already on screen, one row up.

Terminals can do that move themselves. `DECSTBM` names a band of rows and
`SU`/`SD` slides the band's contents within it, which costs about a dozen bytes
however tall the band is.

```js
import { renderFrame, scrollPlan } from 'ansimax';

const prev = Array.from({ length: 6 }, (_, i) => `line ${i} — something different ${i * 31}`);
const next = prev.slice(1).concat(['line 6 — something different 186']);

scrollPlan(prev, next);                            // { shift: 1, matched: 5 }

renderFrame(prev, next).length;                    // 97 bytes — six rows rewritten
renderFrame(prev, next, { scroll: true }).length;  // 51 bytes — one row and a scroll
```

Over a longer run the gap widens, because the scroll's cost does not grow with
the frame:

```
200 frames of an 80x40 log:   228,922 → 19,800 bytes   (11.6x fewer)
```

Finding the shift is a vote. Every row of `next` that also occurs in `prev`
nominates the shift that would carry it there, the shift with the most
nominations wins, and rows too common to be evidence — a blank line, a repeated
separator — abstain, because they would nominate every shift equally, which is
the same as nominating none.

Then it is *priced*. A frame where half the rows are genuinely new has to be
written either way, and there the scroll buys nothing, so both renderings are
costed and the shorter one is returned. The case that shows the model earning
its keep is not the obvious one:

```js
// A frame of alternating rows makes a shift of 2 look like it carries two
// rows — it does — but only one cell actually changed.
const prev = ['alpha', 'beta', 'alpha', 'beta'];
const next = ['alpha', 'beta', 'alpha', 'betZ'];

scrollPlan(prev, next);                            // { shift: 2, matched: 2 }
renderFrame(prev, next, { scroll: true })
  === renderFrame(prev, next);                     // true — the plan is refused
```

It is **off by default**, for one reason: a scroll region spans the terminal's
full width. An app drawing to the whole terminal is what it is safe for; a
frame sharing its rows with something to the left or right is not, which is
why an `originCol` other than `0` declines the optimization outright rather
than corrupting the screen. `createApp({ scroll: true })` passes it through,
which is what a scrolling list wants.

---

## Talking across the tree (v1.10.4)

Keys and mouse reports already travel through the component tree: an event
starts at the focused node and bubbles up through its ancestors until something
handles it. That is *routing*, and it is the right model for input, because
input has a place it came from.

It is the wrong model for everything else. A status bar that wants to know when
a save finished is not an ancestor of the thing that saved, and making it one —
threading a callback down four layers, or hoisting the state to the common
parent — is how a component tree turns into a tangle.

```js
import { createEventBus } from 'ansimax';

const bus = createEventBus();

const off = bus.on('saved', ({ file }) => console.log('wrote', file));
bus.emit('saved', { file: 'notes.md' });   // → wrote notes.md ; returns 1
off();
bus.emit('saved', { file: 'notes.md' });   // → returns 0

// Await an event instead of subscribing to it
setTimeout(() => bus.emit('ready', 7), 10);
const value = await bus.waitFor('ready');  // 7
```

Three things in it are decisions rather than details, and each one is a bug
this would otherwise have. **Dispatch works from a snapshot**, so a handler
that unsubscribes during an `emit` does not change that emit — without it, a
handler removing itself shifts the list under the loop and the next handler is
skipped. **A throwing handler is isolated**, so one broken listener does not
cost another its event; failures go to `onError`, and with no `onError` the
first is rethrown once everyone has had their turn. **Recursion is bounded**,
because emitting from a handler is the point of a bus and two handlers emitting
each other's event forever is a hang — so the depth is capped and the cap names
the chain.

---

## Multi-screen apps (v1.10.4)

An application with more than one screen has to answer three questions, and
answering them by hand is where the bugs live: which screen am I on, how did I
get here, and may I leave.

```js
import { createRouter } from 'ansimax';

const router = createRouter([
  { path: '/', name: 'home', meta: { title: 'Dashboard' } },
  { path: '/users/:id', name: 'user' },
  { path: '/users/new', name: 'new-user' },
  { path: '/files/*rest', name: 'file' },
]);

router.current.get().route.name;     // 'home'

router.push('/users/new');
router.current.get().route.name;     // 'new-user'  — not 'user'

router.push('/users/42?tab=logs');
router.current.get().params;         // { id: '42' }
router.current.get().query;          // { tab: 'logs' }

router.push('/files/a/b/c.txt');
router.current.get().params;         // { rest: 'a/b/c.txt' }

router.back();
router.current.get().pathname;       // '/users/42'
```

Routes are ranked by **specificity, not declaration order**: `/users/new` beats
`/users/:id` whichever order they were registered in. Order-dependent matching
means a route can be shadowed by one declared above it, and the symptom — a
screen that never appears — is nowhere near the cause.

The current route is a **signal**, which is the whole reason this lives beside
`createApp`: a view that reads `router.current.get()` is subscribed to it, so
navigating redraws exactly the components that render the route and nothing
else. There is no `router.onChange(() => app.redraw())` to forget to call.

Guards may refuse a navigation or redirect it, and a `back()` is a navigation
like any other — which is what lets an unsaved form refuse one:

```js
router.beforeEach((to) => to.pathname !== '/admin');            // refuse
router.beforeEach((to) => (to.pathname === '/old' ? '/' : undefined));  // redirect
```

A chain of guards that redirect into each other is a hang, so the chain is
capped and the cap names the loop.

---

## Springs that are solved, not simulated (v1.11.0)

A spring animation is one differential equation:

```
m·x″ + c·x′ + k·x = 0        x = position − target
```

The usual way to animate it is to integrate — pick a small `dt`, apply Hooke's
law, accumulate. That is what this library did until v1.11.0, and it had three
costs that are invisible until you look for them: it drifts, it depends on the
step size, and nobody can ask it anything.

The third one is the easiest to feel. *How long will this take? Where will it
be in 200 ms?* With an integrator the only way to answer is to run the loop.

This equation has a closed-form solution, so none of that is necessary. With
`ω₀ = √(k/m)` the undamped frequency and `ζ = c/(2√(km))` the damping ratio
there are exactly three regimes, each with an exact formula:

```
ζ < 1   underdamped        e^(−ζω₀t)·(A cos ω_d t + B sin ω_d t)
ζ = 1   critically damped  e^(−ω₀t)·(x₀ + (v₀ + ω₀x₀)t)
ζ > 1   overdamped         C₁e^(r₁t) + C₂e^(r₂t)
```

So `springAt` answers *where is it at time t* in constant time, for any `t`,
with no state and no steps. Here are all three, sampled a frame at a time and
drawn — underdamped overshooting and ringing, the default arriving once,
overdamped creeping in:

```js
import { springAt, springDuration, lineChart } from 'ansimax';

const trajectory = (config) =>
  Array.from({ length: 60 }, (_, i) => springAt(i / 60, { from: 0, to: 100, config }).position);

console.log(lineChart([
  { data: trajectory({ stiffness: 170, damping: 10 }) },   // ζ = 0.38, rings
  { data: trajectory({ stiffness: 170, damping: 26 }) },   // ζ = 1.00, the default
  { data: trajectory({ stiffness: 170, damping: 60 }) },   // ζ = 2.30, creeps
], { width: 54, height: 9, min: 0, max: 130, axis: { yTicks: 4 } }));
```

```
    │⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⠔⠒⠒⠒⠢⠤⣀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
120 ┤⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⠊⠀⠀⠀⠀⠀⠀⠀⠀⠉⠒⠤⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
    │⠀⠀⠀⠀⠀⠀⠀⠀⡔⠁⠀⠀⠀⠀⠀⢀⣀⠤⠤⠤⠒⠒⠚⠛⠓⠚⠫⠭⠭⠭⠭⠭⠝⠛⠛⠛⠋⠉⠉⣉⣉⣉⣉⣉⣉⡩⠭⠭⠭⠭⠭⠭⠭⠭
 80 ┤⠀⠀⠀⠀⠀⠀⠀⡜⠀⠀⠀⣀⠔⠊⠉⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣀⠤⠤⠤⠤⠒⠒⠒⠊⠉⠉⠉⠉⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
    │⠀⠀⠀⠀⠀⠀⡜⠀⣀⠔⠉⠀⠀⠀⠀⠀⠀⣀⣀⠤⠤⠒⠊⠉⠉⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
    │⠀⠀⠀⠀⢀⠎⢀⠜⠀⠀⠀⠀⡠⠤⠔⠊⠉⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
 40 ┤⠀⠀⠀⢀⢎⠔⠁⢀⠤⠒⠒⠉⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
    │⠀⠀⢠⢗⡡⠔⠊⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
  0 ┤⣀⣤⠏⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
    └──────────────────────────────────────────────────────
```

And because the decay has an envelope, the duration can be solved rather than
discovered:

```js
springDuration({ from: 0, to: 100, config: { stiffness: 170, damping: 10 } });   // 2585
springDuration({ from: 0, to: 100, config: { stiffness: 170, damping: 26 } });   // 1278
springDuration({ from: 0, to: 100, config: { stiffness: 170, damping: 60 } });   // 4246
```

Which shows the textbook result and the opposite of the intuition that more
damping settles sooner: **critical damping is the fastest arrival**, and the
duration grows on both sides of it.

### What the integrator was really doing

Not drifting — running fast. The old loop advanced a fixed 1/240 s step by
however many fit each frame, and the frame interval never divides it:

```
fps   frame   steps   simulated   real    speed
24     42ms      11     45.83ms   42ms   1.091x
30     33ms       8     33.33ms   33ms   1.010x
48     21ms       6     25.00ms   21ms   1.190x
60     17ms       5     20.83ms   17ms   1.225x   ← the default
120     8ms       2      8.33ms    8ms   1.042x
144     7ms       2      8.33ms    7ms   1.190x
```

Every spring in the library ran 22.5% fast at 60 fps, and because the error is
not monotone in the frame rate, tuning the config could never have found it.
Peak deviation from the true curve reached 31% of the travel.

The closed form was checked against RK4 integration of the same equation,
written from the equation rather than from the formulas, at `dt = 1e-5`:
**agreement to 2.8e-13 relative**, which is floating-point equality.

### Chasing a target that keeps moving

The method the closed form exists for. A scroll offset following a cursor, a
gauge following a reading, a panel width following a drag — the target moves
before the motion finishes, and the handover has to be continuous in both
value *and* velocity or the value visibly stalls and sets off again.

```js
import { createSpring } from 'ansimax';

const offset = createSpring({ from: 0, to: 0, config: { stiffness: 210, damping: 20 } });

offset.target(40, 0);        // the cursor moved
offset.value(0);             // 0         — at the instant it was retargeted
offset.value(120);           // 25.3675   — 120 ms later
offset.target(10, 120);      // moved again, mid-flight
offset.velocity(120);        // the velocity it already had, carried across
offset.remaining(120);       // ms until it rests from here
```

Verified continuous to 3.6e-15 in both value and velocity across a retarget.

---

## Ranking a match by how it lines up (v1.11.0)

The Myers matcher answers "is the pattern in this candidate, within k typos".
That is the right question for tolerating a slip of the finger, and the wrong
question for ranking, because **edit distance cannot see an abbreviation**:

```js
import { fuzzySearch, alignScore, alignPositions } from 'ansimax';

const files = ['scaffolding.ts', '.eslintrc.cfg', 'config.json', 'src/configure.ts'];

// Every one of these is edit distance 0 from 'cfg', so the order is
// whatever the array happened to be:
fuzzySearch('cfg', files).map((r) => r.value);
// ['.eslintrc.cfg', 'config.json', 'scaffolding.ts', 'src/configure.ts']

fuzzySearch('cfg', files, { rank: true }).map((r) => r.value);
// ['.eslintrc.cfg', 'config.json', 'src/configure.ts', 'scaffolding.ts']
```

What distinguishes them is not *whether* the letters occur but **where**:
consecutively, at the start of a word, after a separator, at a camelCase hump.
That is an alignment problem, and the algorithm for it is sequence alignment
with an affine gap penalty — Gotoh's refinement of Smith–Waterman, which
charges more to open a gap than to extend one.

```js
alignScore('cfg', '.eslintrc.cfg').score;    // 78  — the whole run, at a boundary
alignScore('cfg', 'config.json').score;      // 51  — an abbreviation
alignScore('cfg', 'scaffolding.ts').score;   // 39  — a coincidence
alignScore('cfg', 'nothing here').matched;   // false

// Consecutive beats scattered, which is most of the signal in a short query:
alignScore('conf', 'config').score;          // 104
alignScore('conf', 'cold-front').matched;    // false — no f after the n
```

`alignPositions` gives the indices for highlighting what matched:

```js
alignPositions('cfg', 'config.json');   // [0, 3, 5]
alignPositions('conf', 'config');       // [0, 1, 2, 3]
alignPositions('un', 'userName');       // [0, 4]
```

The weights are yours. `un` prefers `user_name` by default, because a
separator boundary scores 8 and a camelCase hump scores 7 — turn that around
and it prefers `userName`:

```js
fuzzySearch('un', ['userName', 'user_name', 'username'], { rank: true })
  .map((r) => r.value);                              // ['user_name', 'userName', 'username']
fuzzySearch('un', ['userName', 'user_name', 'username'], { rank: { camel: 40 } })
  .map((r) => r.value);                              // ['userName', 'user_name', 'username']
```

Two things worth knowing before turning it on. **Filtering does not change**:
a candidate is kept when its edit distance is within `maxErrors`, so typo
tolerance is not traded for intent-ordering — only the order changes. And
**ranking costs about 4x the search**: 25 ms against 6.3 ms over 20,000
candidates, which is why it is opt-in. The matrix is trimmed to the span that
can hold the alignment, so a clustered match — a path, an identifier, the
common shape — is far cheaper than a pattern spread across the candidate:
0.463 µs against 3.618 µs for the same candidate length.

---

## Finding out what redrew for nothing (v1.11.0)

The reactive layer's whole promise is that a write redraws exactly what it
should. That is a claim about something invisible: the dependency graph lives
in closures, and when a frame redraws more than it needed there is nothing to
look at — only a suspicion that something is reading more than it uses.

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

The numbers after each node are `changes/renders`. A node whose render count
keeps climbing while its change count does not is re-rendering for nothing,
and that is almost always one `signal.get()` in the wrong place.

Two deliberate limits, because the honest version is more useful than an
impressive one. **It observes rather than instruments** — no hooks into
`signal`, no proxy around the views, nothing that changes the behaviour it is
measuring; it compares successive layouts, which the app already produced. And
**"changed" means the node's own lines changed**, not that its rectangle did:
`count: 0` and `count: 1` are the same width, and a size-only check would have
missed every digit.

---

## A stylesheet for a component tree (v1.11.0)

A view that colours its own text works until there are twenty views. Then the
colour of a heading is decided in twenty places, a theme change means twenty
edits, and the only way to know what a node will look like is to read its
function.

```js
import { createStyleSheet } from 'ansimax';

const sheet = createStyleSheet({
  '*': { color: '#cdd6f4' },        // every node
  heading: { bold: true },           // a type
  '.muted': { dim: true },           // a class
  '#total': { color: '#a6e3a1' },    // one node
  'row:focus': { bg: '#45475a' },    // a state
  'button.primary': { bold: true },  // a type carrying a class
});

sheet.resolve({ type: 'heading' });
// { color: '#cdd6f4', bold: true }

sheet.resolve({ type: 'heading', id: 'total', classes: ['muted'] });
// { color: '#a6e3a1', bold: true, dim: true }   — the id wins the colour

sheet.resolve({ type: 'row', state: ['focus'] });
// { color: '#cdd6f4', bg: '#45475a' }

sheet.apply('Total', { type: 'heading', id: 'total' });   // styled, ready to print
```

The cascade is the browser's, in the same order and for the same reason: an
`id` names one node, a `.class` names a set, a `type` names a kind, and `*`
names everything; a state qualifier adds to whichever of those it attaches to,
so `button:focus` is more specific than `button` and less than `#save`. A tie
goes to the rule declared last.

Inheritance is part of the contract rather than an accident:

```js
import { INHERITED } from 'ansimax';

INHERITED;   // ['color', 'bg', 'dim']
```

`color`, `bg` and `dim` flow down from an ancestor; `bold`, `italic` and
`underline` do not, because a bold panel should not make every label inside it
bold.

And when a cascade is not doing what it looks like it should, ask it:

```js
sheet.explain({ type: 'heading', id: 'total' });   // ['*', 'heading', '#total']
sheet.explain({ type: 'nothing' });                // ['*']
```

This is deliberately the same vocabulary as the AXSS design in Phase 15 — type,
id, class and state selectors, a compile-time cascade, a flattened state handed
to the renderer — so a stylesheet written here is the shape AXSS compiles to.

---

## Finding the plugins that are installed (v1.11.0)

A plugin declares itself in its own `package.json`:

```json
{
  "name": "ansimax-plugin-dracula",
  "keywords": ["ansimax-plugin"],
  "ansimax": { "plugin": "./dist/plugin.js", "contributes": ["themes"] }
}
```

```js
import { discoverPlugins, loadPlugin, applyPlugin } from 'ansimax';

const found = discoverPlugins();

found.plugins.map((p) => p.name);       // what is installed and usable
found.problems;                          // what declared itself and cannot be used, with a reason

for (const manifest of found.plugins) {
  const installed = applyPlugin(loadPlugin(manifest));
  // installed.remove() takes its contributions back out again
}
```

Two decisions, both about not surprising anyone. **Discovery reads; it does
not execute** — `loadPlugin` is a separate call the caller makes deliberately,
because a function that scanned `node_modules` and ran whatever it found would
be a supply-chain hazard dressed as a convenience. And **the filesystem is
injected**, defaulting to `node:fs` lazily, which is the same rule the file
prompt follows: what is being browsed need not be a filesystem.

```js
// So it is testable without a disk, and works over a bundle manifest,
// a lockfile, or a remote index:
const files = {
  'mods/ansimax-plugin-neon/package.json': JSON.stringify({
    name: 'ansimax-plugin-neon',
    keywords: ['ansimax-plugin'],
    ansimax: { plugin: './plugin.js', contributes: ['themes'] },
  }),
};
const scan = discoverPlugins({
  roots: ['mods'],
  listDir: () => ['ansimax-plugin-neon'],
  readText: (path) => files[path] ?? null,
});
scan.plugins[0].name;          // 'ansimax-plugin-neon'
scan.plugins[0].contributes;   // ['themes']
```

Scoped packages are followed one level down, since `@acme/ansimax-theme` lives
two directories in and a scan that stopped at the top would miss every scoped
plugin. The package's own name becomes the scope its contributions land in,
which is what keeps two packages shipping a `dracula` theme from colliding.

---

## Tuning what a match is worth (v1.11.2)

`fuzzySearch({ rank: true })` orders by how the pattern lines up, and the
ordering is a sum of named bonuses. Those numbers are now readable:

```js
import { ALIGN_DEFAULTS } from 'ansimax';

ALIGN_DEFAULTS;
// {
//   match: 16, consecutive: 8, start: 8, boundary: 8,
//   camel: 7, caseMatch: 2, gapOpen: -5, gapExtend: -1
// }
```

Which matters because the default ranking makes a judgement call, and it is
one you may disagree with. `un` against three spellings of the same name:

```js
import { ALIGN_DEFAULTS, fuzzySearch } from 'ansimax';

const names = ['userName', 'user_name', 'username'];

fuzzySearch('un', names, { rank: true }).map((r) => r.value);
// [ 'user_name', 'userName', 'username' ]

fuzzySearch('un', names, { rank: { ...ALIGN_DEFAULTS, camel: 40 } }).map((r) => r.value);
// [ 'userName', 'user_name', 'username' ]
```

A separator boundary scores 8 and a camelCase hump scores 7, so `user_name`
wins by one point. Raise the hump above the separator and the order flips.
Neither is right in general; what the defaults can do is be visible.

The object is frozen, and deliberately:

```js
Object.isFrozen(ALIGN_DEFAULTS);   // true
```

One `ALIGN_DEFAULTS.camel = 40` would re-rank every search in the process,
from anywhere in it, with nothing in the stack trace pointing back. Spreading
is the way to change a weight, and it costs nothing — a tuned set is a new
object, and the shared one stays what it says it is.

Freezing it had a cost nobody would guess, which is worth knowing about:
**spreading a frozen object is 4.5x slower** than spreading an ordinary one
(85 ns against 19 ns). Merging eight fields by reading them explicitly is the
way to keep both the freeze and the speed, and it is what `alignScore` does
now — plus an identity check, so passing `ALIGN_DEFAULTS` itself does no work
at all. That identity check is also how a ranked search avoids allocating a
merged object per candidate: twenty thousand per search, for nothing.

---

## Plugins that go in order (v1.11.2)

Two plugins, one extending the other's theme. Alphabetically the extension
comes second, which is lucky rather than specified — rename either package and
it loads first and finds nothing to extend.

```json
{
  "name": "ansimax-plugin-neon-dark",
  "keywords": ["ansimax-plugin"],
  "ansimax": { "plugin": "./plugin.js", "after": ["ansimax-plugin-neon"] }
}
```

```js
import { discoverPlugins } from 'ansimax';

const found = discoverPlugins();

found.plugins.map((p) => p.name);
// [ 'ansimax-plugin-neon', 'ansimax-plugin-solo', 'ansimax-plugin-neon-dark' ]
```

`neon-dark` sorts last despite its name, because it said it follows `neon`.
`solo` declares nothing relevant and keeps its alphabetical place — ties are
not reshuffled, so a scan still gives the same answer every time.

The ordering is Phase 13's own `topoSort`, built in v1.7.6 for pipeline
stages. It had the machinery for exactly this and nothing to point it at.

Two things a scan has to decide, and the answers are not symmetric:

```js
// A dependency that is not installed: recorded, not fatal.
found.plugins.find((p) => p.name.endsWith('solo')).missing;
// [ 'ansimax-plugin-absent' ]
found.problems.length;   // 0
```

An optional dependency is a real thing, and a plugin that works better
alongside another still works alone — so this is reported rather than
rejected. It is reported because "I installed it and nothing happened"
usually has its answer right there.

A cycle is the other way around:

```js
// Two plugins each declaring they follow the other.
scan.problems[0].reason;
// 'its "ansimax.after" is part of a dependency cycle: x -> y'
```

Reported, not thrown. Discovery's whole contract is that it tells you what it
found and what is wrong with it; throwing from a scan would let one bad
package in `node_modules` take down a program that never asked for it. The
plugins in the loop keep their alphabetical order and each gets a problem
naming the loop, which is the actionable error this phase promised.

---

## A cascade that does not grow with the sheet (v1.11.2)

`createStyleSheet` resolves a node by merging every rule that applies, least
specific first. The question is what it costs to find out which ones apply.

```js
import { createStyleSheet } from 'ansimax';

const sheet = createStyleSheet({
  '*': { color: '#cdd6f4' },
  heading: { bold: true },
  '.muted': { dim: true },
  '#total': { color: '#a6e3a1' },
  'row:focus': { bg: '#45475a' },
  'button.primary': { bold: true },
});

sheet.explain({ type: 'heading', id: 'total', classes: ['muted'] });
// [ '*', 'heading', '.muted', '#total' ]
```

Until this release, answering that meant testing all six rules against the
node — and all six hundred, in a sheet that had grown. A node was paying for
rules naming types it is not and ids it does not have.

A browser does not do that, and the reason is cheap to copy. A rule naming
`#total` can only ever match the node with that id, so file it under the id
and a node with another id never looks at it. Classes and types the same.
What is left is genuinely universal, and short.

The result is not a smaller constant, it is a flat line:

| rules in the sheet | before | after | ratio |
|:-:|--:|--:|--:|
| 12 | 0.301 µs | 0.115 µs | 2.63x |
| 44 | 0.465 µs | 0.115 µs | 4.06x |
| 204 | 1.164 µs | 0.129 µs | 9.02x |
| 804 | 3.343 µs | 0.142 µs | 23.58x |

A sheet can grow with the app now without every node paying for it.

Two details the index has to get right, and both are a way to lose a rule:

```js
// A rule naming several classes is filed under the FIRST, because the node
// must have them all — so lacking that one is enough to rule it out.
// It is still found when the node lists its classes in another order:
sheet.explain({ type: 'button', classes: ['primary'] });
// [ '*', 'button.primary' ]

// And a rule filed under a class can still name a type, so a node with the
// class and a different type has to be turned away:
sheet.explain({ type: 'link', classes: ['primary'] });
// [ '*' ]
```

`explain` is the same answer it always was — the selectors that matched, most
specific last. Verified against resolving with a plain scan over every rule,
for every shape of node a sheet with ids, classes, types, states and
multi-class rules can be asked about.

---

## A table over a list too long to draw (v1.12.0)

The library already had `table()`, which renders a complete bordered table in
one call. That is the right tool for twenty rows going into a report and the
wrong one for a hundred thousand on a screen that shows forty: it formats
every row to work out the column widths, then formats every row again to draw
them.

```js
import { createDataTable } from 'ansimax';

const table = createDataTable({
  columns: [
    { key: 'name', title: 'File', compare: (a, b) => a.name.localeCompare(b.name) },
    { key: 'size', title: 'Size', width: 8, align: 'right', compare: (a, b) => a.size - b.size },
  ],
  rows: [
    { name: 'index.ts', size: 4096 },
    { name: 'app.ts', size: 128 },
    { name: 'util.ts', size: 2048 },
    { name: 'parser.ts', size: 9001 },
  ],
  width: 32,
  height: 5,
});

console.log(table.render().join('\n'));
```

```
File                        Size
index.ts                    4096
app.ts                       128
util.ts                     2048
parser.ts                   9001
```

```js
table.sortBy('size');            // continues the snippet above
console.log(table.render().join('\n'));
```

```
File                      Size ▲
app.ts                       128
util.ts                     2048
index.ts                    4096
parser.ts                   9001
```

The marker lives **inside** the column's width, so sorting does not shift
every column to its right by two cells.

Three decisions that only show up at scale:

- **Column widths cannot come from the content**, because the content is a
  window and a width measured from the rows on screen would change as you
  scroll. They are declared, or shared out from what is left.
- **Sorting permutes an index array**, never the rows. A hundred thousand
  objects stay where they are, and the array you passed in is untouched.
- **The sort is stable.** An unstable one reshuffles rows that tied whenever
  you sort by a second column, and the eye reads that as the table losing its
  place.

The window of a 100,000-row table renders in **5.7 µs**, because only the
window is rendered.

A click on a header cycles ascending → descending → unsorted; a drag on a
header's trailing edge resizes that column; and the selected **row** survives
a re-sort or a filter, rather than the selected position — otherwise removing
a row above the cursor slides the selection onto a different record while
you are looking at it.

---

## Editing text, one grapheme at a time (v1.12.0)

```js
import { createTextArea } from 'ansimax';

const editor = createTextArea({ value: 'hello world', width: 40, height: 10 });

editor.insert('!');
editor.value;        // '!hello world'
editor.undo();
editor.value;        // 'hello world'
```

Three things it gets right that a first attempt usually does not.

**A goal column survives vertical motion.** Move down from column 24 through
a two-character line and back into a long one, and the cursor returns to
column 24 rather than staying where the short line clamped it. Every editor
does this, and nobody notices until it is missing.

**Undo coalesces.** One keystroke is not one undo step; a run of typing is.
Undo that steps back a character at a time is undo nobody uses.

**The cursor moves and deletes by grapheme cluster.** This is the one that
bites, because JavaScript's idea of a character is a UTF-16 code unit and the
user's is not:

| what you see | code units |
|---|:-:|
| `😀` | 2 |
| `👨‍👩‍👧‍👦` | 11 |
| `é` written as `e` + combining accent | 2 |
| `🇵🇪` | 4 |
| `👍🏽` | 4 |

One Backspace removes any of them whole, and the cursor can never come to
rest inside one — walking right through `👨‍👩‍👧‍👦x` stops only at offsets 0, 11
and 12.

---

## A command palette that knows what you meant (v1.12.0)

```js
import { createCommandPalette } from 'ansimax';

const palette = createCommandPalette({
  commands: [
    { id: 'save', title: 'Save file', hint: 'ctrl+s' },
    { id: 'saveas', title: 'Save file as…' },
    { id: 'split', title: 'Split pane', hint: 'ctrl+\\' },
    { id: 'quit', title: 'Quit', keywords: ['exit'] },
  ],
});

palette.setQuery('sf');
console.log(palette.render().join('\n'));
```

```
> sf
▸ Save file  ctrl+s
  Save file as…
```

The ranking is the alignment scorer from v1.11.0, which understands that an
abbreviation beats a coincidence. The *filter* is the part that changed.

`fuzzySearch`'s filter tolerates typos — `comit` finds `commit` — which is
right for searching text and wrong for a palette. With two errors allowed, a
two-letter query matches almost every command, and `sf` offered `Quit`. A
palette's question is not "is this close to what I typed" but **"are my
letters in here, in this order"**, which is exactly what the aligner answers.
It is cheaper too: the bit-vector matcher never runs.

Keywords match without being drawn:

```js
palette.setQuery('exit');                    // continues the snippet above
palette.matches.map((m) => m.command.id);    // [ 'quit' ]
palette.matches[0].positions;                // [] — nothing on screen lit up
```

That empty array is deliberate. Returning the letters that happened to line
up in `Quit` before the match gave out would highlight characters that are
not part of any match.

---

## Tabs and modals, which are mostly about focus (v1.12.0)

```js
import { createTabs } from 'ansimax';

const tabs = createTabs({
  tabs: [
    { id: 'files', title: 'Files', content: () => '  src/\n  docs/' },
    { id: 'diff', title: 'Diff', content: () => 'a diff', disabled: true },
    { id: 'log', title: 'Log', content: () => '  12:04 built' },
  ],
  width: 28,
});

console.log(tabs.render().join('\n'));
```

```
[Files]│ ···· │ Log 
────────────────────
  src/
  docs/
```

The active tab is marked with brackets and not only with colour, because a
terminal without colour is a terminal someone is using. A disabled tab is
dotted out and is skipped in both directions, so arrowing past it lands on
`Log`.

```js
import { createModal } from 'ansimax';

const dialog = createModal({
  title: 'Discard changes?',
  content: () => 'Unsaved work will be lost.',
  width: 32,
});

dialog.render();     // [] — closed
dialog.open();
console.log(dialog.render().join('\n'));
```

```
╭────── Discard changes? ──────╮
│Unsaved work will be lost.    │
╰──────────────────────────────╯
```

```js
dialog.trapsFocus;   // true — continues the snippet above
```

That property is the whole widget. A modal that only *looks* like one draws
over the page and lets Tab walk straight into the form underneath, where the
user edits fields they cannot see. `trapsFocus` is a statement the modal
makes for the application to honour — not an effect it causes behind the
application's back, because the focus ring belongs to the application and a
widget reaching into it is how two widgets end up fighting over it.

---

## What a terminal reports, and what you meant (v1.12.0)

A terminal reports presses, releases and motion. It does not report a click,
a double click, a drag or a hover — those are *inferences* about a sequence
of reports, and every program re-derives them, usually slightly wrong.

```js
import { createGestureTracker, parseMouse } from 'ansimax';

const gestures = createGestureTracker();
const at = (seq, target, now) =>
  gestures.feed(parseMouse(seq), target, now).map((g) => g.type);

at('\x1b[<0;10;5M', 'row', 0);      // [ 'hover', 'press' ]
at('\x1b[<0;10;5m', 'row', 80);     // [ 'release', 'click' ]
at('\x1b[<0;10;5M', 'row', 200);    // [ 'press' ]   — count is 2
at('\x1b[<0;10;5m', 'row', 260);    // [ 'release', 'click' ]   — count is 2
```

**A click is not a press.** A press that moves and releases somewhere else is
a drag, and treating it as a click on the release target is how a list
selects whatever row the pointer slid onto.

**A drag must not change target.** Press on a divider and the pointer leaves
its rectangle within a cell or two; without pointer capture the drag stops
being delivered exactly when it starts being useful. The node that was
pressed keeps the whole gesture:

```js
import { createGestureTracker, parseMouse } from 'ansimax';

const drag = createGestureTracker();
drag.feed(parseMouse('\x1b[<0;10;5M'), 'divider', 0);
drag.feed(parseMouse('\x1b[<32;20;9M'), 'some-other-node', 10)
  .map((g) => [g.phase, g.target, g.dx, g.dy]);
// [ [ 'start', 'divider', 9, 4 ], [ 'move', 'divider', 9, 4 ] ]
```

**A double click is not two clicks.** It is two presses on the same cell
inside a window, and the count keeps climbing, because a triple click selects
a line in every editor there is.

In an application it is three handlers, and `mouse` chooses what the terminal
sends: `'click'` is presses and the wheel, `'drag'` adds motion while a
button is down, `'motion'` adds every movement — which floods a slow link, so
it is asked for rather than assumed.

```js
import { createApp } from 'ansimax';

createApp({
  mouse: 'motion',
  root: {
    id: 'row', focusable: true, view: () => 'a clickable row',
    onHover: (e) => { console.log(e.phase); return true; },   // 'enter' | 'leave'
    onClick: (e) => { console.log(e.count); return true; },   // 1, 2, 3 …
    onDrag:  (e) => { console.log(e.phase, e.dx, e.dy); return true; },
  },
});
```

The clock is a parameter — `now: () => number` — so a double click, which is
a statement about time, is tested by making time pass rather than by waiting
for it.

---

## Selecting text, and getting it to the clipboard (v1.12.0)

Copying out of a TUI is the one interaction users expect to work without
being told, and the one a full-screen program takes away: the terminal's own
selection stops being useful the moment the program redraws under it.

```js
import { applySelection, selectionSpans, selectionText } from 'ansimax';

const rows = ['alpha beta', 'gamma delta'];
const selection = { anchor: { x: 6, y: 0 }, head: { x: 5, y: 1 } };

selectionText(rows, selection);
// 'beta\ngamma'

selectionSpans(selection, rows.map((r) => r.length));
// [ { y: 0, start: 6, end: 10 }, { y: 1, start: 0, end: 5 } ]
```

Three modes, and they are three different questions. `stream` is what an
editor does. `block` is a rectangle, which is what pulling one column out of
a table wants. `line` is whole rows, which is what a triple click gives.

```js
import { selectionText } from 'ansimax';

const grid = ['abcdef', 'ghijkl', 'mnopqr'];
selectionText(grid, { anchor: { x: 2, y: 0 }, head: { x: 4, y: 2 }, mode: 'block' });
// 'cd\nij\nop'
```

Drawing is separate from the geometry, and that separation is what lets a
selection participate in damage tracking:

```js
import { applySelection } from 'ansimax';

const rows = ['alpha beta', 'gamma delta'];
const selection = { anchor: { x: 6, y: 0 }, head: { x: 5, y: 1 } };

const drawn = applySelection(rows, selection);
drawn[0];                 // 'alpha \x1b[7mbeta\x1b[27m'
```

Rows the selection does not touch come back **by reference**, so the frame
differ sees no change where there is none — a selection moving by one cell
redraws two rows, not the screen.

Getting it out is OSC 52, which is the only way a program running over SSH
reaches the clipboard of the machine the human is sitting at: the copy
happens in the terminal emulator, not on the host.

```js
import { clipboardEscape } from 'ansimax';

clipboardEscape('hi');                    // '\x1b]52;c;aGk=\x07'
clipboardEscape('hi', { tmux: true });    // wrapped, with every ESC doubled
```

There is no reply, so a program cannot know whether it worked. Say what was
attempted rather than claiming it was copied.

---


## Reading a terminal that does not send whole sequences (v1.12.1)

A terminal writes escape sequences to a pipe, and a pipe splits wherever it
wants to. `parseKeys` tokenizes one chunk at a time, which is correct exactly
when a chunk holds whole sequences — and nothing promises that. Hold an arrow
key, drag the mouse quickly, or paste more than the buffer takes, and the
split lands mid-sequence.

```js
import { createInputReader, parseKeys } from 'ansimax';

// Stateless: the two halves of one arrow key become two wrong answers.
console.log(parseKeys('\x1b[').map((k) => k.name));   // [ 'unknown' ]
console.log(parseKeys('A').map((k) => k.name));       // [ 'A' ]  ← typed into your document

// Stateful: the first half is held until the rest arrives.
const reader = createInputReader();
console.log(reader.feed('\x1b['));
console.log(reader.feed('A').map((e) => e.key.name));
```

```
[ 'unknown' ]
[ 'A' ]
[]
[ 'up' ]
```

The reader also owns the two things a chunk-at-a-time decoder cannot do:
bracketed paste and focus reporting.

```js
import { createInputReader } from 'ansimax';

const reader = createInputReader();

// A paste is one event, and its text is never matched against bindings —
// which is the entire point of the protocol.
console.log(reader.feed('\x1b[200~line one\rline two\x1b[201~'));

// Focus in, focus out.
console.log(reader.feed('\x1b[I\x1b[O').map((e) => e.focused));
```

```
[ { type: 'paste', text: 'line one\nline two' } ]
[ true, false ]
```

A lone trailing `ESC` is the one genuinely ambiguous input: the Escape key, or
the first byte of a sequence still arriving. The reader holds it rather than
guessing, and `flush()` is how time resolves it.

```js
import { createInputReader } from 'ansimax';

const reader = createInputReader();
console.log(reader.feed('\x1b'), reader.pending().length);
console.log(reader.flush().map((e) => e.key.name));
```

```
[] 1
[ 'escape' ]
```

`createApp` wires that flush to a 25 ms timer, which `escapeDelay` changes and
`escapeDelay: 0` removes. Half a CSI is never flushed on a timer, because it
is not ambiguous — only unfinished.

---

## Telling Ctrl+Shift+K from Ctrl+K (v1.12.1)

Before the kitty keyboard protocol, it could not be done. `Ctrl+K` and
`Ctrl+Shift+K` send the same byte, `Ctrl+Enter` sends nothing at all, and a
lone `ESC` is indistinguishable from the start of a sequence. Every editor
that wants those keys has had to pick a terminal and hope.

```js
import { parseKey } from 'ansimax';

// The code point is always the UNSHIFTED key, so a binding does not have to
// know the layout: Ctrl+Shift+A is `CSI 97;6u`, never `CSI 65`.
console.log(parseKey('\x1b[97;6u'));
console.log(parseKey('\x1b[13;5u').name, parseKey('\x1b[13;5u').ctrl);
console.log(parseKey('\x1b[97;1:3u').kind);
console.log(parseKey('\x1b[57376u').name);
```

```
{
  name: 'a',
  shift: true,
  meta: false,
  ctrl: true,
  sequence: '\x1B[97;6u'
}
return true
release
f13
```

Ask for it on the app, which pushes the flags and pops them again on the way
out:

```js
import { createApp } from 'ansimax';

createApp({
  root: { view: () => 'press something' },
  // 1 disambiguate, 2 press/repeat/release, 4 alternate keys,
  // 8 every key as an escape code, 16 the text a key produced.
  keyboard: 3,
  stopWithoutTTY: true,
});
```

Two rules make this safe to turn on. `matchKey` never matches a release —
with event reporting on, every key produces a press *and* a release, and
matching both fires every binding twice. And it ignores Caps Lock and Num
Lock, which are states rather than held keys:

```js
import { matchKey, parseKey } from 'ansimax';

console.log(matchKey(parseKey('\x1b[97;1:3u'), 'a'));   // a release
console.log(matchKey(parseKey('\x1b[97;1:2u'), 'a'));   // a repeat
console.log(matchKey(parseKey('\x1b[97;65u'), 'a'));    // Caps Lock on
console.log(matchKey(parseKey('\x1b[97;9u'), 'cmd+a')); // Super held
```

```
false
true
true
true
```

---

## A tree whose cost is the window, not the tree (v1.12.1)

Every other widget knows how many rows it has. A tree does not: the answer
depends on what is expanded, and it changes every time a branch opens. So the
structure is flattened to the rows visible under the current expansion,
cached, and the render reads only the window out of that array.

```js
import { createTree } from 'ansimax';

const files = createTree({
  roots: [
    {
      id: 'src',
      label: 'src',
      children: [
        { id: 'src/index.ts', label: 'index.ts' },
        {
          id: 'src/tui',
          label: 'tui',
          children: [{ id: 'src/tui/app.ts', label: 'app.ts' }],
        },
        { id: 'src/utils', label: 'utils', children: [{ id: 'src/utils/h.ts', label: 'h.ts' }] },
      ],
    },
    { id: 'docs', label: 'docs', children: [{ id: 'docs/readme', label: 'README.md' }] },
  ],
  expanded: ['src', 'src/tui'],
  height: 10,
  width: 26,
});

console.log(files.render().map((row) => row.trimEnd()).join('\n'));
```

```
▾ src
├── index.ts
├── ▾ tui
│   └── app.ts
└── ▸ utils
▸ docs
```

The guide bars have to know, for every ancestor of a row, whether that
ancestor has a later sibling — otherwise a branch's vertical bar stops early
or runs past its end. Each row stores its parent's index and the prefix is
walked at draw time, which is O(depth) for the rows on screen and nothing for
the rest.

Right opens a branch and then descends into it; Left closes it and then climbs
to the parent. One axis, four operations.

```js
import { createTree } from 'ansimax';

const tree = createTree({
  roots: [{ id: 'a', label: 'a', children: [{ id: 'a/b', label: 'b' }] }],
  height: 5,
  width: 20,
});
const key = (name) => ({ name, ctrl: false, meta: false, shift: false, sequence: '' });

console.log(tree.rows, tree.value.id);
tree.handleKey(key('right'));             // opens
console.log(tree.rows, tree.value.id);
tree.handleKey(key('right'));             // descends
console.log(tree.value.id);
tree.handleKey(key('left'));              // climbs
console.log(tree.value.id);
```

```
1 a
2 a
a/b
a
```

`reveal(id)` opens every branch on the way to a node, which is what a "jump to
this file" command needs:

```js
import { createTree } from 'ansimax';

const tree = createTree({
  roots: [{
    id: 'a', label: 'a',
    children: [{ id: 'a/b', label: 'b', children: [{ id: 'a/b/c', label: 'c' }] }],
  }],
  height: 6,
  width: 20,
});

console.log(tree.reveal('a/b/c'), tree.value.id, tree.expandedIds().sort());
```

```
true a/b/c [ 'a', 'a/b' ]
```

---

## A dialog that Tab cannot escape (v1.12.1)

`createModal` declares `trapsFocus` and deliberately does nothing with it: the
focus ring belongs to the application, and a widget reaching into it is how
two widgets end up fighting over it. Put that declaration on a node and the
application honours it.

```js
import { createApp, signal } from 'ansimax';

const open = signal(false);
const field = (id) => ({ id, focusable: true, view: () => id });

const app = createApp({
  root: {
    children: [
      field('name'),
      field('email'),
      {
        id: 'dialog',
        get trapsFocus() { return open.get(); },
        get children() { return open.get() ? [field('ok'), field('cancel')] : []; },
      },
    ],
  },
  width: 20,
  height: 6,
  stopWithoutTTY: false,
  // The frame is not the point here, so it goes nowhere: paste this as it is
  // and the only thing on your terminal is the five lines below.
  output: { write() {} },
});

console.log(app.focused());
app.focusNext();
console.log(app.focused());

open.set(true);
app.redraw();
console.log(app.focused());      // focus moved into the dialog
app.focusNext();
app.focusNext();
console.log(app.focused());      // and Tab cannot leave it

open.set(false);
app.redraw();
console.log(app.focused());      // closing puts it back where it was
app.stop();
```

```
name
email
ok
ok
email
```

The innermost trap wins, so a confirmation inside a dialog keeps focus to
itself and returns it to the dialog rather than all the way out. A trap with
nothing focusable inside is ignored: Tab doing nothing at all is the worse
failure.

---

## One table of connectors, four styles (v1.12.2)

Two modules draw trees: the static `renderTree` and the interactive
`createTree`. Until v1.12.2 each carried its own glyphs, and they disagreed —
four cells against three, in the same library, for the same shape. Duplicated
*data* fails in exactly this way: a duplicated function does the same thing
twice, while two copies of a table can simply be wrong in one of them, and
nothing says so.

```js
import { createTree, renderTree } from 'ansimax';

const data = {
  label: 'src',
  children: [
    { label: 'index.ts' },
    { label: 'tui', children: [{ label: 'app.ts' }] },
  ],
};

const roots = [{
  id: 'src',
  label: 'src',
  children: [
    { id: 'a', label: 'index.ts' },
    { id: 'b', label: 'tui', children: [{ id: 'c', label: 'app.ts' }] },
  ],
}];

console.log(renderTree(data).trimEnd());
console.log('—');
console.log(createTree({ roots, expanded: ['src', 'b'], height: 6, width: 24 })
  .render().map((row) => row.trimEnd()).join('\n'));
```

```
src
├── index.ts
└── tui
    └── app.ts
—
▾ src
├── index.ts
└── ▾ tui
    └── app.ts
```

The widget adds a twisty, which is what makes it interactive. Everything else
is the same glyphs from the same table.

Sharing the table gave the widget the other three styles for nothing, and one
of them earns its place: a terminal with no box-drawing support renders `├──`
as mojibake.

```js
import { createTree } from 'ansimax';

const roots = [{
  id: 'r',
  label: 'project',
  children: [{ id: 'a', label: 'src' }, { id: 'b', label: 'docs' }],
}];

for (const style of ['normal', 'rounded', 'heavy', 'ascii']) {
  const tree = createTree({ roots, expanded: ['r'], height: 4, width: 20, style });
  console.log(`${style}:`);
  console.log(tree.render().map((row) => `  ${row.trimEnd()}`).join('\n'));
}
```

```
normal:
  ▾ project
  ├── src
  └── docs
rounded:
  ▾ project
  ├── src
  ╰── docs
heavy:
  ▾ project
  ┣━━ src
  ┗━━ docs
ascii:
  v project
  +-- src
  `-- docs
```

Notice that `ascii` changed the twisty too. A terminal that cannot draw `├──`
cannot draw `▾` either, so a style that changed only the connectors would have
left the mojibake one character to the left — which is why the markers live in
the same table as the connectors rather than in the widget.

---

## A sidebar that stays put while everything else reflows (v1.13.0)

Up to v1.12.2 this was not expressible. `layoutTree` took `rows` or `columns`
and a `gap`, handed every node the whole terminal as its size, and took a
node's rect from whatever its `view` drew. Phase 17 inverts that: the boxes
are solved first, then each node draws into its box.

```js
import { layoutTree } from 'ansimax';

const ide = {
  id: 'root', layout: 'columns', gap: 1,
  children: [
    { id: 'files', width: 16, border: 'rounded', title: 'Files',
      view: () => ['src/', '  app.ts', '  tui/'] },
    { id: 'right', width: '1fr', layout: 'rows', children: [
      { id: 'editor', height: '2fr', border: 'rounded', title: 'editor.ts',
        view: () => ['const x = 1;', 'export { x };'] },
      { id: 'term', height: '1fr', border: 'rounded', title: 'Terminal',
        view: () => ['$ npm test', 'ok'] },
    ] },
  ],
};

console.log(layoutTree(ide, { width: 52, height: 12 }, null).lines.join('\n'));
```

```
╭ Files ───────╮ ╭ editor.ts ──────────────────────╮
│src/          │ │const x = 1;                     │
│  app.ts      │ │export { x };                    │
│  tui/        │ │                                 │
│              │ │                                 │
│              │ │                                 │
│              │ │                                 │
│              │ ╰─────────────────────────────────╯
│              │ ╭ Terminal ───────────────────────╮
│              │ │$ npm test                       │
│              │ │ok                               │
╰──────────────╯ ╰─────────────────────────────────╯
```

The same tree in a narrower terminal:

```js
console.log(layoutTree(ide, { width: 36, height: 12 }, null).lines.join('\n'));
```

```
╭ Files ───────╮ ╭ editor.ts ──────╮
│src/          │ │const x = 1;     │
│  app.ts      │ │export { x };    │
│  tui/        │ │                 │
│              │ │                 │
│              │ │                 │
│              │ │                 │
│              │ ╰─────────────────╯
│              │ ╭ Terminal ───────╮
│              │ │$ npm test       │
│              │ │ok               │
╰──────────────╯ ╰─────────────────╯
```

The file list asked for 16 columns and kept them. Everything else took what
was left, in the 2:1 the editor and terminal asked for, and the one-cell gap
came out of the middle rather than out of either pane.

The arithmetic is the `solveSizes` that has been in `src/solver/layout.ts`
since phase 11 — called once per parent, parents first. A tree layout is
hierarchical: once a parent's box is known, its children are a one-axis
fitting problem, and nothing outside that parent can change the answer. The
Cassowary solver in the same directory stays unused here, because it would
re-derive these same numbers and charge for the ability to express
constraints a tree cannot have.

---

## A form that knows which field to blame (v1.13.0)

An error is a *state of a field* — not a thrown exception, and not a list
returned alongside the values. `createForm` holds the fields and their errors
and owns no layout at all, which is only possible now that something upstream
measures.

```js
import { createForm, validators, createCheckbox, createRadioGroup, createSlider } from 'ansimax';

const tls = createCheckbox({ label: 'Use TLS', checked: false });
const mode = createRadioGroup({
  options: [{ value: 'fast', label: 'Fast' }, { value: 'small', label: 'Small' }],
  value: 'fast',
});
const level = createSlider({ label: 'Level', value: 6, min: 0, max: 9 });

const form = createForm({
  fields: [
    { name: 'tls', widget: tls, label: 'TLS', validate: (v) => (v ? null : 'TLS is required') },
    { name: 'mode', widget: mode },
    { name: 'level', widget: level, validate: validators.range(1, 9) },
  ],
  validate: (values) => (values.mode === 'small' && values.level < 6
    ? { level: 'Small mode needs level 6 or more' }
    : null),
});

console.log('values   ', JSON.stringify(form.values()));
console.log('validate ', form.validate());
console.log('errors   ', JSON.stringify(form.errors()));
console.log('first    ', form.firstInvalid());
```

```
values    {"tls":false,"mode":"fast","level":6}
validate  false
errors    {"tls":"TLS is required"}
first     tls
```

Check the box and the form agrees:

```
validate  true   errors {}
```

Switch to small mode at level 3 and the **form-level** rule speaks, having
stayed quiet until every field passed on its own:

```
validate  false
errors    {"level":"Small mode needs level 6 or more"}
first     level
```

`firstInvalid()` answers in *field order*, not in the order the errors were
recorded, so focus lands on the topmost problem rather than on whichever check
happened to run last.

The controls read `ctx.width` instead of taking a number — the thing that was
impossible before this phase:

```
checkbox  "[x] Ship it           "
switch    "Dark mode        [off]"
slider    "Vol ━━━━━━━●─────── 50"
radio     "( ) Fast              "
          "(•) Small             "
```

A radio group is **one focus stop with its own cursor**, not one stop per
option: three groups are then a few keystrokes rather than a dozen. Moving the
cursor selects as it goes, because a radio group always has an answer — "moved
but did not choose" is not a state it can be in.

---

## A log that lets go when you scroll up (v1.13.0)

Tailing is easy. Tailing that stops being helpful the moment someone is
reading is the part worth writing down: nothing is more hostile than a panel
that yanks you to the bottom while you are reading the line that just failed.

```js
import { createLogView } from 'ansimax';

const log = createLogView({ height: 4, width: 22, limit: 100 });
const show = () => log.render().map((r) => r.trimEnd()).join('\n');

for (let i = 1; i <= 6; i++) log.append(`line ${i}`);
console.log('following:', log.following);
console.log(show());

log.scrollBy(-2);
console.log('\nafter scrolling up 2 — following:', log.following);
console.log(show());

log.append('line 7');   // arrives while the reader is up the page
console.log('\na new line arrives while scrolled up (the view holds still):');
console.log(show());

log.setFollow(true);
console.log('\nback at the bottom — following:', log.following);
console.log(show());
```

```
following: true
line 3
line 4
line 5
line 6

after scrolling up 2 — following: false
line 1
line 2
line 3
line 4

a new line arrives while scrolled up (the view holds still):
line 1
line 2
line 3
line 4

back at the bottom — following: true
line 4
line 5
line 6
line 7
```

There is no key for follow mode and no flag to set: scrolling up releases it,
reaching the bottom takes it back. The offset is an index into a bounded ring
buffer, so discarding from the front has to move it — without that the view
slips a line every time the buffer wraps, which is the sort of bug that only
shows up after an hour of logs.

---

## A divider, a bar, and notices that expire when read (v1.13.0)

```js
import { createSplit, createStatusBar, createToasts } from 'ansimax';

const split = createSplit({ total: 30, at: 10, min: 4 });
console.log(JSON.stringify(split.sizes()));
split.setAt(17);
console.log('after dragging to 17:', JSON.stringify(split.sizes()));
split.setTotal(60);
console.log('after the terminal doubles:', JSON.stringify(split.sizes()));
```

```
{"first":10,"second":19,"divider":1}
after dragging to 17: {"first":17,"second":12,"divider":1}
after the terminal doubles: {"first":35,"second":24,"divider":1}
```

Resizing the terminal keeps the divider *in proportion* rather than where it
was in cells, which is what someone who dragged it to roughly-half meant.
Dragging it at all needs **pointer capture** from v1.12.0: the pointer leaves
a one-cell divider on the first movement, and every report after that lands on
a pane.

```js
createStatusBar({ left: ['main'], center: ['editor.ts'], right: ['12:4'] }).render(34);
```

```
"main        editor.ts         12:4"
```

The centre is centred **in the bar**, not in the gap between the two sides.
They are different things the moment the sides differ in width, and centring
in the gap is what makes a clock drift sideways as it ticks.

```js
let now = 0;
const toasts = createToasts({ now: () => now, duration: 1000 });
toasts.show('Saved', 'success');
toasts.show('Disk almost full', 'warning');
console.log(toasts.render(24).map((r) => r.trimEnd()).join('\n'));
now = 1200;
console.log('after the duration:', JSON.stringify(toasts.render(24)));
```

```
√ Saved
! Disk almost full
after the duration: []
```

They expire **on read**, not on a timer. Nothing to clear on teardown, no
callback firing into an app that has already stopped, and a test that advances
a number instead of waiting a second.

The marks are `i √ ! x` rather than `ℹ ✓ ⚠ ✗` because until 1.14.0 this
library measured `✓` and `✗` as two columns, and as marks they left a hole in
every notice. The hole was the measurement's fault: terminals draw them in one.

---

## A list that follows the focus, and a test that drives it (v1.14.0)

```js
import { createPilot, createScrollView, createButton } from 'ansimax';

const items = Array.from({ length: 30 }, (_, i) => createButton({ id: `b${i}`, label: `item ${i}` }));
const list = createScrollView({ children: items.map((b) => b.spec) });
const pilot = createPilot({
  width: 24, height: 6,
  root: { width: 24, height: 6, border: 'rounded', children: [list.spec] },
});

pilot.app.focus('b17');
console.log(pilot.text());
pilot.press('return');
console.log('pressed:', items[17].value);
pilot.stop();
```

```
╭──────────────────────╮
│[ item 14 ]          ││
│[ item 15 ]          ││
│[ item 16 ]          █│
│[ item 17 ]          ││
╰──────────────────────╯
pressed: 1
```

Nothing in that test is a mock. `createPilot` feeds the bytes a terminal would
send through the real decoder and router, and `text()` is the frame the app
drew. Focus landed on a row that was out of sight and the view moved to it; the
rows still out of sight were never asked to draw.

## The bytes between two frames (v1.14.0)

```js
import { createFrameRenderer } from 'ansimax';

const screen = createFrameRenderer({ width: 20, height: 2 });
screen.render(['\x1b[32mcpu\x1b[0m 10%', 'ready']);
console.log(JSON.stringify(screen.render(['\x1b[32mcpu\x1b[0m 9%', 'ready'])));
console.log(JSON.stringify(screen.render(['\x1b[32mcpu\x1b[0m 9%', 'ready'])));
```

```
"\u001b[1;5H9% "
""
```

Three cells changed, so three were written, in the right column although a
colour comes before them. Frames are compared as cells: `\x1b[32m` is a style,
and styles do not take up room.

## Digits nobody drew (v1.14.0)

```js
import { bigDigits } from 'ansimax';

console.log(bigDigits('12:45'));
```

```
  ╷╶─╮ ╷ ╷╭─╴
  │╭─╯:╰─┤╰─╮
  ╵╰─╴   ╵╶─╯
```

There is no font table. Each figure is seven segments, and the character in a
cell follows from which of them meet there.

---

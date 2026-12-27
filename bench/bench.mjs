#!/usr/bin/env node
/**
 * ansimax benchmark harness — zero dependencies, like the library itself.
 *
 *   npm run bench                  run every suite, print a table
 *   npm run bench -- --json        emit JSON (for CI / baselines)
 *   npm run bench -- --save        write the result to bench/baseline.json
 *   npm run bench -- --check       compare against the baseline, exit 1 on regression
 *   npm run bench -- --filter=wrap only cases whose name matches
 *
 * Two measurement rules this harness enforces, because getting them wrong
 * produces numbers that look great and mean nothing:
 *
 *  1. CONSUME THE RESULT. V8 deletes work whose result is never used. An
 *     earlier hand-rolled run showed cache *misses* beating cache *hits*,
 *     which was pure dead-code elimination.
 *  2a. DO NOT A/B TWO BUILDS THROUGH ONE CALL SITE. Loading the published
 *     build and this one into the same process and timing them alternately
 *     makes the call site megamorphic, and the module loaded *second* pays
 *     for it. Measured on v1.12.2: `visibleLen` on a short ASCII word came
 *     out 1.47x slower for the new build, and 1.45x slower for the published
 *     one when the load order was swapped — on a function whose compiled
 *     source was byte-identical between the two. Compare builds in separate
 *     processes, or compare the compiled function first and save the time.
 *  2b. A `--check` REGRESSION IS A HYPOTHESIS, NOT A RESULT. The baseline was
 *     saved in another run, on a machine in another state; the harness itself
 *     adds a layer of indirection the real caller does not have. Before
 *     believing a regression, diff the compiled function against the
 *     published build, and if it is byte-identical, time it alone in its own
 *     process. Measured on v1.13.0: `--check` flagged `visibleLen` (2 cases)
 *     and `renderFrame` (3 cases) at 1.61x-1.85x slower. Both functions are
 *     byte-identical to the published 1.12.2, and timed alone in separate
 *     processes they are the same speed:
 *
 *       visibleLen/ascii-1kb      new 3.10-3.22 µs   published 3.16-3.21 µs
 *       renderFrame/80x24-1-edit  new 1.042-1.065    published 1.062-1.075
 *
 *     The baseline was deliberately NOT re-saved: moving it would hide the
 *     next real regression behind this run's noise.
 *  2. ROTATE THE INPUT. With a constant argument and a pure function, V8
 *     hoists the call out of the loop (loop-invariant code motion) and you
 *     end up timing one call amortized over N iterations — we measured an
 *     "0.06 µs" grapheme segmentation that way, which is impossible.
 *
 * So every case supplies an array of inputs and returns a number.
 */

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const lib = require('../dist/index.js');

const args = process.argv.slice(2);
const hasFlag = (f) => args.includes(f);
const flagValue = (name) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
};

const asJson = hasFlag('--json');
const save = hasFlag('--save');
const check = hasFlag('--check');
const filter = flagValue('filter');
const BASELINE = new URL('./baseline.json', import.meta.url);

// Regression threshold: a case may get this much slower before we fail.
// Generous because CI machines are noisy; it still catches a real blowup.
const TOLERANCE = 1.5;

let sink = 0;

/**
 * Time one case. `inputs` is rotated so V8 cannot hoist the call, and the
 * returned number is accumulated so it cannot eliminate the work.
 */
const measure = (fn, inputs, iterations) => {
  const n = inputs.length;
  for (let i = 0; i < Math.min(iterations, 500); i++) sink += fn(inputs[i % n]); // warm up

  // Three samples, keep the best — the minimum is the least noisy estimator
  // for "how fast can this go", which is what we want to track.
  let best = Infinity;
  for (let pass = 0; pass < 3; pass++) {
    const t0 = process.hrtime.bigint();
    for (let i = 0; i < iterations; i++) sink += fn(inputs[i % n]);
    const us = Number(process.hrtime.bigint() - t0) / 1e3 / iterations;
    if (us < best) best = us;
  }
  return best;
};

// ── inputs ───────────────────────────────────────────────
// Each case gets several distinct inputs of the same shape.
const VARIANTS = 16;
const vary = (make) => Array.from({ length: VARIANTS }, (_, i) => make(i));

const word = vary((i) => `consectetur${i}`);
const paragraph = vary((i) =>
  (`lorem${i} ipsum dolor sit amet consectetur adipiscing elit sed do `.repeat(200)).slice(0, 1000));
const colored = paragraph.map((p) => lib.gradient(p, ['#ff0000', '#0000ff']));
const cjk = vary((i) => `日本語テキスト${i}`.repeat(10));
const emoji = vary((i) => `😀👍🏽${i}`.repeat(30));
const cells = vary((i) => lib.color.hex(`status ${i}: ok`, '#00ff88'));

const frame = (seed, w, h) => Array.from({ length: h }, (_, r) =>
  Array.from({ length: w }, (_, c) => String.fromCharCode(97 + ((r * w + c + seed) % 26))).join(''));
const framesPrev = vary((i) => frame(i, 80, 24));
const framesNext = framesPrev.map((rows) => {
  const next = rows.slice();
  next[12] = `${next[12].slice(0, 10)}CHANGED!!!${next[12].slice(20)}`;
  return next;
});
const framePairs = framesPrev.map((prev, i) => [prev, framesNext[i]]);

// v1.10.4 — a scrolling frame: the log case, where every row differs because
// every row moved. Rows carry different text, which is what makes moving them
// cheaper than rewriting them.
const LOG_WORDS = ['GET /api/users', 'POST /login', 'cache miss', 'retry 2/3',
  'flush 128 rows', 'connection reset', 'warm start', 'index rebuilt'];
const logLine = (n) =>
  `${String(n).padStart(5, '0')} ${LOG_WORDS[(n * 7 + (n >> 3)) % LOG_WORDS.length]} (${(n * 37) % 900}ms)`.padEnd(78);
const scrollPairs = vary((i) => {
  const prev = Array.from({ length: 40 }, (_, r) => logLine(i * 40 + r));
  return [prev, prev.slice(1).concat([logLine(i * 40 + 40)])];
});

// v1.10.4 — axis labelling: ranges at assorted magnitudes, since the search's
// pruning depends on the decade it starts from.
const axisRanges = vary((i) => [i * 0.37 - 20, i * 0.37 - 20 + 10 ** ((i % 5) - 2) * 83]);
const axisBody = lib.lineChart(
  Array.from({ length: 80 }, (_, i) => Math.sin(i / 7) * 50 + 50),
  { width: 80, height: 20 },
).split('\n');

// v1.11.0 — the closed-form spring, sampled the way a renderer samples it.
const springMotion = { from: 0, to: 100, config: { stiffness: 170, damping: 26 } };
const springTimes = vary((i) => (i % 120) / 60);

// v1.11.0 — alignment ranking over a realistic candidate pool.
const alignPool = [];
for (let i = 0; i < 20000; i++) alignPool.push(`src/modules/handler-${i.toString(36)}.ts`);
const alignQueries = vary((i) => ['cfg', 'hdlr', 'srcts', 'mod'][i % 4]);

// v1.11.2 — two sheets of the same shape and very different size.
const styleSheetOf = (widgets) => {
  const rules = { '*': { color: '#cdd6f4' } };
  for (let i = 0; i < widgets; i++) {
    rules[`w${i}`] = { dim: false };
    rules[`w${i}:focus`] = { bg: '#45475a' };
  }
  for (const c of ['muted', 'primary', 'danger']) rules[`.${c}`] = { bold: true };
  return lib.createStyleSheet(rules);
};
const styleSmall = styleSheetOf(4);
const styleLarge = styleSheetOf(98);
// v1.12.0 — what a TUI is actually made of: borders, rules, Braille and
// accented text, none of which took the width fast path before this version.
const once = [0];
const boxRule = '─'.repeat(78);
const boxRow = `│ ${'nombre'.padEnd(20)} │ ${'1.234'.padStart(10)} │`;
const brailleRow = '⠀⠁⠂⠃⠄⠅⠆⠇⡀⡁⢀⣿'.repeat(6);
const accentRow = 'configuración · número · versión · é à ü ñ'.repeat(2);

const framePanels = (count) => ({
  layout: 'columns',
  children: Array.from({ length: count }, (_, i) => ({
    id: `p${i}`, layout: 'rows',
    children: [
      { id: `h${i}`, view: () => `┤ panel ${i} ├` },
      { id: `b${i}`, focusable: true, view: () => `│ valor ${i}` },
      { id: `f${i}`, view: () => '─'.repeat(20) },
    ],
  })),
});
const frameRoot = framePanels(40);

const syncPipeline = (() => {
  const p = lib.createPipeline();
  for (let i = 0; i < 10; i++) {
    p.use({ name: `s${i}`, after: i > 0 ? [`s${i - 1}`] : [], run: (v) => v + 1 });
  }
  return p;
})();

const tableRows = Array.from({ length: 100_000 }, (_, i) => ({ name: `f${i}.ts`, size: (i * 37) % 9999 }));
const bigTable = lib.createDataTable({
  columns: [
    { key: 'name', title: 'Name' },
    { key: 'size', title: 'Size', width: 8, align: 'right', compare: (a, b) => a.size - b.size },
  ],
  rows: tableRows, width: 40, height: 20,
});

const paletteCommands = Array.from({ length: 400 }, (_, i) => ({
  id: `c${i}`, title: `Command number ${i} does a thing`,
}));
const bigPalette = lib.createCommandPalette({ commands: paletteCommands, limit: 10 });
const paletteQueries = vary((i) => ['cmd', 'nmb', 'does', 'thing'][i % 4]);


// v1.12.1 — the input layer. The reader replaced `parseKeys` on the app's hot
// path, so its cost is measured against it rather than assumed to be free.
const typingChunks = vary((i) => 'abcdefghij'[i % 10]);
const arrowChunks = vary((i) => ['\x1b[A', '\x1b[B', '\x1b[C', '\x1b[D'][i % 4]);
const benchReader = lib.createInputReader();
const pasteChunk = `\x1b[200~${'line of pasted text\r'.repeat(50)}\x1b[201~`;

// v1.12.1 — the tree. 100 branches of 1,000 leaves, so the flattening and the
// window are measured on a structure where the difference shows.
const treeRoots = Array.from({ length: 100 }, (_, b) => ({
  id: `b${b}`,
  label: `branch-${b}`,
  children: Array.from({ length: 1000 }, (_, l) => ({ id: `b${b}/l${l}`, label: `file-${l}.ts` })),
}));
const bigTree = lib.createTree({ roots: treeRoots, height: 20, width: 40 });
bigTree.expandAll();
const closedTree = lib.createTree({ roots: treeRoots, height: 20, width: 40 });

const styleQueries = vary((i) => ({
  type: `w${i % 4}`,
  classes: i % 3 === 0 ? ['muted'] : [],
  state: i % 4 === 0 ? ['focus'] : [],
}));

// v1.10.4 — the event bus and the router.
const benchBus = lib.createEventBus();
for (let i = 0; i < 4; i++) benchBus.on('tick', () => undefined);
const benchRouter = lib.createRouter([
  { path: '/' }, { path: '/users/:id' }, { path: '/users/new' }, { path: '/files/*rest' },
]);
const routePaths = vary((i) => `/users/${i}`);

const candidates = (count) => {
  const list = [];
  for (let i = 0; i < count; i++) list.push(`module-${i.toString(36)}-handler`);
  return list;
};
const pool1k = candidates(1000);
const pool20k = candidates(20000);
// A diverse pool, where the character prefilter can actually reject.
const diversePool = (() => {
  const parts = ['react','vue','svelte','webpack','rollup','esbuild','babel','eslint',
    'prettier','jest','typescript','lodash','axios','express','zod','chalk','figlet','sharp'];
  const out = [];
  for (let i = 0; out.length < 20000; i++) for (const p of parts) out.push(`${p}-${i.toString(36)}`);
  return out.slice(0, 20000);
})();
const diverseQueries = vary((i) => ['react', 'zod', 'prettier', 'axios'][i % 4]);
const missQueries = vary((i) => `qqzzxxjj${i % 4}`);
const queries = vary((i) => `modhandler${i % 4}`);

// Chart inputs. Each variant is a distinct series so V8 cannot hoist the call.
const series200 = vary((i) =>
  Array.from({ length: 200 }, (_, x) => Math.sin((x + i) / 9) * 50 + Math.cos(x / 3) * 8 + 60));
const stacked3 = vary((i) => [
  { name: 'ok', values: series200[i].slice(0, 24) },
  { name: 'warn', values: series200[i].slice(24, 48) },
  { name: 'err', values: series200[i].slice(48, 72) },
]);
const grids = vary((i) =>
  Array.from({ length: 20 }, (_, r) =>
    Array.from({ length: 40 }, (_, c) => ((r * 40 + c + i) % 97) / 97)));
const cloud2k = vary((i) =>
  Array.from({ length: 2000 }, (_, n) => [(n * 7 + i) % 211, (n * 13 + i) % 173]));
const pies = vary((i) =>
  [3, 5, 8, 13].map((v, k) => ({ label: `s${k}`, value: v + (i % 5) })));
const scalars = vary((i) => Math.sin(i) * 40 + 50);
const stream = lib.createStreamChart({ width: 80, height: 12 });

// A 64x48 baseline JPEG, 4:2:0, quality 50, written by libjpeg.
const JPEG_FIXTURE =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1R' +
  'V19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2Nj' +
  'Y2NjY2NjY2NjY2NjY2P/wAARCAAwAEADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAA' +
  'AgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6' +
  'Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXG' +
  'x8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREA' +
  'AgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5' +
  'OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPE' +
  'xcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDh0iqdIParEcVWo4PataNP2hEK1imlv7VO' +
  'lr7Vb2KhxjJ9Kesbt3x9K3lCjB8u78jtp1mVltQOTgfWpFgQdSPwqytuq43cVMkY/hT86zkoLRxSf3/kd9Or5lUQJ2BP0FTJ' +
  'An91vyqyImGM4X8KkSPnqx+lZvkT1S+5f53O+nVMeGL2q1s2KMDk1JBF04qYRbpDx04oo1HCiuXd6HwMKmpXit/WplQk4QYH' +
  'rVjyiW2DoOtSiPHyr17mk5qK5Y6Jfe32R3U6pWWFU4xk+lTLG2Mn5RU6w7MADLVKsODz8zelYufLpt/XfdvyR6FOqV0hH8K5' +
  '9zUqx++f92rAiPRuf9kVKseOOnsOtZOpbTb+v63bfkd9OqZMEeBkjpUsUW1C2OlTxR4iPFTCLhV/GlCpaEWt0vz0PgYVSukW' +
  'xOOp6VKkWwAAfMasrF8xJ6LUiREDP8TdKlz5dun9P5t6I7qdUrpFj5V69z6VKkWOFwB3arCw4+UdB1NSLFnBI47D1rFzt/X9' +
  'fN7t6I9CnVIEiwOPlHr61KkWB02j9TVhYT36/oKkWPv+vc1m6lv6/r+t29jvp1T/2Q==';

// Phase 12 inputs. Each variant differs so nothing can be hoisted or cached.
const pixelGrids = vary((i) =>
  Array.from({ length: 96 }, (_, y) =>
    Array.from({ length: 128 }, (_, x) => ({
      r: (x * 2 + i) & 255, g: (y * 2 + i * 3) & 255, b: (x ^ y) & 255,
    }))));
const scanlineBlobs = vary((i) => {
  const w = 128;
  const h = 96;
  const out = new Uint8Array(h * (1 + w * 3));
  let at = 0;
  for (let y = 0; y < h; y++) {
    out[at++] = 0;
    for (let x = 0; x < w; x++) {
      out[at++] = (x * 2 + i) & 255;
      out[at++] = (y * 2) & 255;
      out[at++] = (x ^ y) & 255;
    }
  }
  return out;
});
const packedBlobs = scanlineBlobs.map((d) => lib.deflate(d, { level: 6 }));
const rawBlobs = scanlineBlobs;
const pngFiles = pixelGrids.map((g) => lib.encodePNG(g));
// A JPEG to decode has to come from somewhere, and this library has no
// encoder — so one is built here from a PNG round trip through the only
// encoder available: none. Instead, decode cost is measured on a synthetic
// baseline file assembled once at startup from a fixed fixture.
// The library has no JPEG encoder, so the variants cannot be generated — all
// 16 are the same fixture. That is acceptable here only because decoding
// allocates a fresh pixel grid per call, so there is no pure result for V8 to
// hoist out of the loop; the measured work is real.
const jpegFiles = (() => {
  const bytes = Buffer.from(JPEG_FIXTURE, 'base64');
  return Array.from({ length: VARIANTS }, () => new Uint8Array(bytes));
})();
const barcodeTexts = vary((i) => `ANSIMAX-${i}-${(i * 7919) % 100000}`);

// Phase 11 inputs. `passwordStrength` runs on *every keystroke* of a password
// prompt, so its per-call cost is the one that decides whether the meter feels
// instant. Rotate through lengths and character classes, since the score walks
// the string once per class it finds.
const PW_ALPHABETS = [
  'abcdefghijklmnopqrstuvwxyz',
  'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()-_=+[]{};:,.<>?/~`',
];
const passwords = vary((i) => {
  const alphabet = PW_ALPHABETS[i % PW_ALPHABETS.length];
  const length = 6 + (i % 27);
  let out = '';
  for (let c = 0; c < length; c++) {
    out += alphabet[(i * 31 + c * 17) % alphabet.length];
  }
  return out;
});
const promptDates = vary((i) => new Date(2020 + (i % 12), i % 12, 1 + (i % 28), i % 24, i % 60));
const eanDigits = vary((i) => String(400638133393 + i).padStart(12, '0').slice(0, 12));

// ── cases ────────────────────────────────────────────────
// v1.14.0 — a dashboard of forty bordered panels with coloured numbers in them.
const SIZES = [{ id: 'a', min: 22, max: 22, weight: 0 }, { id: 'b' }, { id: 'c', weight: 2 }];
const popup = [
  { content: Array.from({ length: 40 }, (_, i) => `\x1b[2mrow ${i} of something underneath\x1b[0m`) },
  { content: ['╭──────────╮', '│ \x1b[1msure?\x1b[0m    │', '╰──────────╯'], x: 40, y: 12, z: 1 },
];
const panelValues = Array.from({ length: 40 }, () => lib.signal(0));
let dashboardApp = null;
const dashboard = (n, all) => {
  dashboardApp ??= lib.createApp({
    input: { isTTY: false, on() {}, removeListener() {} },
    output: { write() {} },
    stopWithoutTTY: false,
    width: 200,
    height: 50,
    root: {
      width: 200,
      height: 50,
      children: Array.from({ length: 10 }, (_, r) => ({
        layout: 'columns',
        height: 5,
        children: Array.from({ length: 4 }, (_, c) => ({
          width: 50,
          height: 5,
          border: 'single',
          title: `panel ${r * 4 + c}`,
          view: () => {
            const v = panelValues[r * 4 + c].get();
            return `\x1b[32mcpu\x1b[0m ${v}\nmemory \x1b[38;2;200;120;40m${(v * 7) % 1000}\x1b[0m MB\nstatus ok`;
          },
        })),
      })),
    },
  });
  if (all) for (const value of panelValues) value.update((v) => v + 1);
  else panelValues[n % 40].update((v) => v + 1);
  dashboardApp.redraw();
  return n;
};

const colouredLine = '\x1b[32mok\x1b[0m built the thing in 12ms '.repeat(4);
const source = Array.from({ length: 1000 }, (_, i) => `const value${i} = compute(${i}, "two"); // line`).join('\n');
const edited = source.split('\n').map((l, i) => (i % 97 === 5 ? `${l}!` : l)).join('\n');
const typing = lib.createLexer('js');
typing.update(source);

const cases = [
  // The width machinery — everything that lays out text depends on it.
  ['visibleLen/ascii-word', (s) => lib.visibleLen(s), word, 100_000],
  ['visibleLen/ascii-1kb', (s) => lib.visibleLen(s), paragraph, 20_000],
  ['visibleLen/colored-1kb', (s) => lib.visibleLen(s), colored, 5_000],
  ['visibleLen/colored-cell', (s) => lib.visibleLen(s), cells, 100_000],
  ['visibleLen/cjk', (s) => lib.visibleLen(s), cjk, 5_000],
  ['visibleLen/emoji', (s) => lib.visibleLen(s), emoji, 5_000],
  ['charWidth/ascii', (s) => lib.charWidth(s[0]), word, 200_000],

  // Wrapping sits directly on top of it.
  ['wrapAnsi/1kb-80', (s) => lib.wrapAnsi(s, 80).length, paragraph, 5_000],
  ['wrapAnsi/colored-1kb-80', (s) => lib.wrapAnsi(s, 80).length, colored, 1_000],
  ['balancedWrap/1kb-80', (s) => lib.balancedWrap(s, 80).length, paragraph, 1_000],

  // Colour.
  ['color/hex', (s) => lib.color.hex(s, '#ff8800').length, word, 100_000],
  ['gradient/80-chars', (s) => lib.gradient(s.slice(0, 80), ['#f00', '#00f']).length, paragraph, 20_000],
  ['stripAnsi/colored-1kb', (s) => lib.stripAnsi(s).length, colored, 20_000],

  // Frame diffing — the render hot path.
  ['renderFrame/80x24-1-edit', (p) => lib.renderFrame(p[0], p[1]).length, framePairs, 20_000],
  // v1.10.4 — the same transition with and without the terminal doing the
  // scrolling. The second is slower per call and emits an order of magnitude
  // fewer bytes, which is the trade the option exists to let a caller make.
  ['renderFrame/40-row-scroll-off', (p) => lib.renderFrame(p[0], p[1]).length, scrollPairs, 3_000],
  ['renderFrame/40-row-scroll-on',
    (p) => lib.renderFrame(p[0], p[1], { scroll: true }).length, scrollPairs, 3_000],
  ['scrollPlan/40-rows', (p) => lib.scrollPlan(p[0], p[1]).shift, scrollPairs, 20_000],

  // Fuzzy search — linear scan today; this is the case the trie should fix.
  ['fuzzySearch/1k-candidates', (q) => lib.fuzzySearch(q, pool1k, { limit: 10 }).length, queries, 500],
  ['fuzzySearch/20k-candidates', (q) => lib.fuzzySearch(q, pool20k, { limit: 10 }).length, queries, 60],
  ['fuzzySearch/20k-diverse', (q) => lib.fuzzySearch(q, diversePool, { limit: 10 }).length, diverseQueries, 60],
  ['fuzzySearch/20k-no-match', (q) => lib.fuzzySearch(q, diversePool, { limit: 10 }).length, missQueries, 60],

  // Charts (Phase 10, completed in v1.10.0). A dashboard redraws these every
  // frame, so the per-render cost is what decides the achievable frame rate.
  ['areaChart/200x80x20', (s) => lib.areaChart(s, { width: 80, height: 20 }).length, series200, 2_000],
  ['barChart/3x24-stacked', (s) => lib.barChart(s, { mode: 'stacked', height: 24 }).length, stacked3, 2_000],
  ['heatmap/40x20', (g) => lib.heatmap(g, { cellWidth: 2 }).length, grids, 2_000],
  ['scatterPlot/2k-braille', (p) => lib.scatterPlot(p, { width: 80, height: 20 }).length, cloud2k, 1_000],
  ['pieChart/r15', (s) => lib.pieChart(s, { radius: 15 }).length, pies, 2_000],
  ['streamChart/push-render', (v) => { stream.push(v); return stream.render().length; }, scalars, 5_000],
  // v1.10.4 — axis labelling. `axisTicks` is a pruned search over an infinite
  // candidate space, so the number that matters is that it still runs in
  // microseconds.
  ['axisTicks/5-labels', (r) => lib.axisTicks(r[0], r[1]).ticks.length, axisRanges, 20_000],
  ['withAxes/80x20', () => lib.withAxes(axisBody, { min: 0, max: 100 }).length, scalars, 5_000],

  // Phase 12 codecs, completed in v1.10.0. These are the heavy ones: a
  // terminal image goes through decode, quantization and an encoder.
  ['deflate/scanlines-48k', (d) => lib.deflate(d, { level: 6 }).length, scanlineBlobs, 20],
  ['inflate/scanlines-48k', (d) => lib.inflate(d).length, packedBlobs, 60],
  ['png/encode-128x96', (g) => lib.encodePNG(g).length, pixelGrids, 20],
  ['png/decode-128x96', (f) => lib.decodePNG(f).width, pngFiles, 20],
  ['jpeg/decode-64x48', (f) => lib.decodeJPEG(f).width, jpegFiles, 20],
  ['sixel/encode-128x96', (g) => lib.encodeSixel(g, { maxColors: 64 }).length, pixelGrids, 10],
  ['medianCut/128x96-64', (g) => lib.medianCutPalette(g, { maxColors: 64 }).length, pixelGrids, 10],
  ['barcode/code128', (s) => lib.encodeCode128(s).width, barcodeTexts, 20_000],
  ['barcode/ean13', (s) => lib.encodeEAN13(s).width, eanDigits, 50_000],
  ['base64/48k', (d) => lib.base64Encode(d).length, rawBlobs, 200],

  // Phase 11 prompts, completed in v1.10.0. Only the pure parts are
  // measurable without a terminal — and they are the ones in the hot path:
  // the strength meter is recomputed on every keystroke.
  ['passwordStrength/6-32-chars', (p) => lib.passwordStrength(p).bits, passwords, 50_000],
  ['formatISODate', (d) => lib.formatISODate(d).length, promptDates, 200_000],
  ['formatTime', (d) => lib.formatTime(d).length, promptDates, 200_000],

  // Phase 6 — the spring (v1.11.0). Sampled per frame, so the number that
  // matters is the per-sample cost, not the whole animation's.
  ['spring/sample', (t) => lib.springAt(t, springMotion).position, springTimes, 200_000],
  ['spring/duration', () => lib.springDuration(springMotion), scalars, 20_000],

  // Phase 11 — ranking by alignment (v1.11.0). The dynamic program runs per
  // candidate that survived the edit-distance filter, so this is the cost of
  // ordering a result set rather than of finding it.
  ['align/score', (q) => lib.alignScore(q, 'src/modules/handler-3f9.ts').score,
    alignQueries, 100_000],
  ['fuzzySearch/20k-ranked',
    (q) => lib.fuzzySearch(q, alignPool, { limit: 10, rank: true }).length, alignQueries, 20],
  ['fuzzySearch/20k-unranked',
    (q) => lib.fuzzySearch(q, alignPool, { limit: 10 }).length, alignQueries, 20],
  // v1.11.2 — the traceback allocates four matrices, so a candidate the
  // pattern does not occur in has to be turned away before it starts.
  ['alignPositions/matched',
    (q) => (lib.alignPositions(q, 'src/configure.ts') ?? []).length, alignQueries, 100_000],
  ['alignPositions/rejected',
    (q) => (lib.alignPositions(q, 'nothing of the sort here') ?? []).length, alignQueries, 100_000],

  // v1.12.0 — the width fast path past ASCII. A single box-drawing
  // character used to take the whole row into `Intl.Segmenter`.
  ['visibleLen/box-rule', () => lib.visibleLen(boxRule), once, 200_000],
  ['visibleLen/box-row', () => lib.visibleLen(boxRow), once, 200_000],
  ['visibleLen/braille', () => lib.visibleLen(brailleRow), once, 100_000],
  ['visibleLen/accents', () => lib.visibleLen(accentRow), once, 100_000],
  // v1.14.1 — cutting a coloured line, a key in a long file, and a diff.
  ['sliceAnsi/colored-line', () => lib.sliceAnsi(colouredLine, 20, 60).length, once, 50_000],
  ['lexer/key-in-1k-lines', (n) => { typing.update(source.slice(0, 20_000) + n + source.slice(20_000)); return n; },
    vary((i) => i), 500],
  ['diffText/1k-lines', () => lib.diffText(source, edited).length, once, 40],
  // The frame those rows add up to.
  ['layoutTree/40-bordered-panels',
    () => lib.layoutTree(frameRoot, { width: 200, height: 40 }, null).nodes.length, once, 400],
  // v1.14.0 — a frame as an application pays for it: a signal is written, the
  // tree is laid out, and the bytes come out the other end.
  ['app/1-of-40-panels', (n) => dashboard(n, false), vary((i) => i), 400],
  ['app/40-of-40-panels', (n) => dashboard(n, true), vary((i) => i), 200],
  ['solveSizes/fixed-and-shares',
    (n) => lib.solveSizes({ total: 200 + n, items: SIZES }).sizes.size, vary((i) => i), 5_000],
  ['compositeLayers/popup', () => lib.compositeLayers(popup, 120, 40).length, once, 500],

  // v1.12.0 — Phase 13. The resolved order is what used to be rebuilt on
  // every run; timing `run` itself would time promise scheduling instead.
  ['pipeline/order-10-stages', () => syncPipeline.order().length, once, 200_000],

  // v1.12.0 — Phase 15: the widgets, on the paths that run per keystroke.
  ['dataTable/render-window', () => bigTable.render().length, once, 20_000],
  ['dataTable/sort-100k', () => { bigTable.sortBy('size', 'asc'); return 1; }, once, 40],
  ['palette/query-400-commands', (q) => { bigPalette.setQuery(q); return bigPalette.matches.length; },
    paletteQueries, 2_000],

  // v1.12.1 — the reader holds state between chunks; these are the two shapes
  // a terminal actually sends, a character at a time and a whole sequence.
  ['inputReader/typing', (c) => benchReader.feed(c).length, typingChunks, 200_000],
  ['inputReader/arrow-keys', (c) => benchReader.feed(c).length, arrowChunks, 200_000],
  ['parseKeys/typing', (c) => lib.parseKeys(c).length, typingChunks, 200_000],
  ['parseKeys/arrow-keys', (c) => lib.parseKeys(c).length, arrowChunks, 200_000],
  ['inputReader/paste-50-lines', () => benchReader.feed(pasteChunk).length, once, 20_000],

  // v1.12.1 — the tree. The window must cost the window: `render` over 100,100
  // rows and over 100 are the same work.
  ['tree/render-window-100k', () => bigTree.render().length, once, 20_000],
  ['tree/render-window-collapsed', () => closedTree.render().length, once, 20_000],
  ['tree/expand-100k', () => { bigTree.collapseAll(); bigTree.expandAll(); return 1; }, once, 40],

  // Phase 14 — the stylesheet (v1.11.0). `resolve` runs once per node per
  // redraw, so what matters is that it does not grow with the SHEET: these
  // two differ only in how many rules are declared.
  ['styles/resolve-12-rules', (q) => (styleSmall.resolve(q).bold === true ? 1 : 0), styleQueries, 200_000],
  ['styles/resolve-200-rules', (q) => (styleLarge.resolve(q).bold === true ? 1 : 0), styleQueries, 200_000],

  // Phase 14 — the event bus and the router (v1.10.4). Both sit on paths an
  // application crosses many times per frame.
  ['bus/emit-4-handlers', () => benchBus.emit('tick', 1), scalars, 200_000],
  ['router/resolve', (p) => (benchRouter.resolve(p) ? 1 : 0), routePaths, 100_000],

  // QR symbols (Phase 12, new in v1.10.0).
  ['qr/encode-url', (s) => lib.encodeQR(s, { level: 'M' }).size, vary((i) => `https://example.com/p/${i}`), 300],
  ['qr/encode-v10', (s) => lib.encodeQR(s, { level: 'L', version: 10 }).size, vary((i) => `${'a'.repeat(200)}${i}`), 100],
  ['qr/render-url', (s) => lib.renderQR(s, { level: 'M' }).length, vary((i) => `https://example.com/p/${i}`), 300],
];

// ── run ──────────────────────────────────────────────────
const selected = filter ? cases.filter(([name]) => name.includes(filter)) : cases;
const results = {};

for (const [name, fn, inputs, iterations] of selected) {
  results[name] = Number(measure(fn, inputs, iterations).toFixed(4));
}

const meta = {
  version: require('../package.json').version,
  node: process.version,
  platform: `${process.platform}-${process.arch}`,
  date: new Date().toISOString(),
};

if (asJson) {
  console.log(JSON.stringify({ meta, results }, null, 2));
} else {
  console.log(`\nansimax ${meta.version} — ${meta.node} on ${meta.platform}\n`);
  console.log(`${'case'.padEnd(30)}${'µs/op'.padStart(12)}${'ops/sec'.padStart(14)}`);
  console.log('─'.repeat(56));
  for (const [name, us] of Object.entries(results)) {
    const ops = Math.round(1e6 / us).toLocaleString('en-US');
    console.log(`${name.padEnd(30)}${us.toFixed(3).padStart(12)}${ops.padStart(14)}`);
  }
  console.log();
}

if (save) {
  const { writeFileSync } = await import('node:fs');
  writeFileSync(BASELINE, `${JSON.stringify({ meta, results }, null, 2)}\n`);
  if (!asJson) console.log(`baseline written to bench/baseline.json\n`);
}

if (check) {
  const { readFileSync, existsSync } = await import('node:fs');
  if (!existsSync(BASELINE)) {
    console.error('No bench/baseline.json — run `npm run bench -- --save` first.');
    process.exit(1);
  }
  const base = JSON.parse(readFileSync(BASELINE, 'utf8'));
  const regressions = [];
  const improvements = [];
  for (const [name, us] of Object.entries(results)) {
    const was = base.results[name];
    if (was === undefined) continue;
    const ratio = us / was;
    if (ratio > TOLERANCE) regressions.push([name, was, us, ratio]);
    else if (ratio < 1 / TOLERANCE) improvements.push([name, was, us, ratio]);
  }
  for (const [name, was, now, ratio] of improvements) {
    console.log(`  faster  ${name.padEnd(28)} ${was.toFixed(3)} → ${now.toFixed(3)} µs  (${(1 / ratio).toFixed(1)}x)`);
  }
  if (regressions.length > 0) {
    console.error(`\n${regressions.length} regression(s) beyond ${TOLERANCE}x:\n`);
    for (const [name, was, now, ratio] of regressions) {
      console.error(`  SLOWER  ${name.padEnd(28)} ${was.toFixed(3)} → ${now.toFixed(3)} µs  (${ratio.toFixed(2)}x)`);
    }
    process.exit(1);
  }
  console.log('\nno regressions\n');
}

if (sink === Number.MIN_SAFE_INTEGER) console.log('unreachable'); // keep `sink` alive

// The dashboard the README times, to run against any build.
//
//   node bench/compare/dashboard-ansimax.mjs [one|all|list-N] [path-to-a-build]
//   bun  bench/compare/dashboard-ansimax.mjs list-200
//
// Forty bordered panels on 200×50, three lines in each, two of them coloured.
// `one` changes one panel a frame and `all` changes every one. `list-N` is a
// different screen: N rows in a 100×40 window, scrolled by one a frame. One build per process: two in
// the same one share a JIT, and whichever runs second is measured warm.
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';

const mode = process.argv[2] ?? 'one';
const lib = createRequire(import.meta.url)(process.argv[3] ?? '../../dist/index.js');

let bytes = 0;
const output = Object.assign(new EventEmitter(), {
  columns: 200, rows: 50, write: (s) => { bytes += Buffer.byteLength(s); return true; },
});
const input = Object.assign(new EventEmitter(), { isTTY: true });

const values = Array.from({ length: 40 }, () => lib.signal(0));
const panel = (i) => ({
  width: 50, height: 5, border: 'single', title: `panel ${i}`,
  view: () => {
    const v = values[i].get();
    return `\x1b[32mcpu\x1b[0m ${v}\nmemory \x1b[38;2;200;120;40m${(v * 7) % 1000}\x1b[0m MB\nstatus ok`;
  },
});
const rows = mode.startsWith('list-') ? Number(mode.slice(5)) : 0;
if (rows > 0) Object.assign(output, { columns: 100, rows: 40 });
const list = rows > 0 && lib.createScrollView({
  bar: false,
  children: Array.from({ length: rows }, (_, i) => ({ height: 1, view: () => `row ${i} of the long list with some text` })),
});
const app = lib.createApp({
  input, output,
  root: { children: list ? [list.spec] : Array.from({ length: 10 }, (_, r) => ({
    layout: 'columns', height: 5, children: [0, 1, 2, 3].map((c) => panel(r * 4 + c)),
  })) },
});

let n = 0;
const step = () => {
  n++;
  if (list) list.scrollTo(n % (rows - 40));
  else if (mode === 'one') values[n % 40].set(n);
  else for (const v of values) v.set(n);
  app.redraw();
};
const FRAMES = mode === 'one' ? 1500 : 800;
for (let i = 0; i < FRAMES; i++) step();
const times = [];
for (let round = 0; round < 9; round++) {
  bytes = 0;
  const start = process.hrtime.bigint();
  for (let i = 0; i < FRAMES; i++) step();
  times.push(Number(process.hrtime.bigint() - start) / FRAMES / 1000);
}
times.sort((a, b) => a - b);
console.log(`${mode}: ${times[0].toFixed(1)}-${times[8].toFixed(1)} µs a frame, median ${times[4].toFixed(1)}, ${Math.round(bytes / FRAMES)} bytes`);
process.exit(0);

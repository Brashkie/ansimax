// Is the width fast path telling the truth?
//
// `visibleLen` answers without segmenting when every character is "simple" —
// one code unit, one grapheme, one column. That is a claim about a set of
// 63,000 code points, and a claim that size is not something to reason about.
// So this walks every code point the fast path accepts and checks it against
// the authorities: `Intl.Segmenter` for the clustering and the library's own
// `charWidth` for the width.
//
// It also walks the other direction. A range that is merely *missing* costs
// speed, not correctness, so that is reported rather than failed — but it is
// reported, because a range worth adding is worth knowing about.
//
//   node .verify/fast-path-exact.mjs
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { visibleLen, charWidth } = require(join(ROOT, 'dist/index.js'));

// Kept in step with SIMPLE_RANGES in src/utils/helpers.ts by hand, on
// purpose: a copy that reads the source would pass whatever the source says,
// which is the one thing this must not do.
const RANGES = [
  [0x0020, 0x007e], [0x00a0, 0x00ac], [0x00ae, 0x02ff],
  [0x0370, 0x0482], [0x048a, 0x058f],
  [0x1e00, 0x200a],
  [0x2010, 0x2027], [0x2030, 0x205e], [0x2070, 0x209f], [0x20a0, 0x20bf],
  [0x2100, 0x2319], [0x231c, 0x2328], [0x232b, 0x23e8], [0x23ed, 0x23ef], [0x23f1, 0x23f2], [0x23f4, 0x25fc], [0x25ff, 0x25ff],
  [0x270c, 0x2727], [0x2729, 0x274b], [0x2758, 0x2794], [0x2798, 0x27af], [0x2800, 0x28ff], [0x2900, 0x2b1a], [0x2b1d, 0x2b4f], [0x2b51, 0x2b54], [0x2b56, 0x2bff],
];

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const clusters = (text) => [...segmenter.segment(text)].length;

let checked = 0;
const wrong = [];

for (const [lo, hi] of RANGES) {
  for (let code = lo; code <= hi; code++) {
    const char = String.fromCharCode(code);
    checked++;

    // One code unit must be one cluster of width one.
    if (clusters(char) !== 1) {
      wrong.push({ code, why: 'segments into more than one cluster' });
      continue;
    }
    if (charWidth(char) !== 1) {
      wrong.push({ code, why: `charWidth says ${charWidth(char)}` });
      continue;
    }
    if (visibleLen(char) !== 1) {
      wrong.push({ code, why: `visibleLen says ${visibleLen(char)}` });
      continue;
    }

    // And it must not join its neighbours. A combining mark would merge
    // backwards into an `a`; a joiner would merge forwards into the `b`.
    const run = `a${char}b`;
    if (clusters(run) !== 3 || visibleLen(run) !== 3) {
      wrong.push({ code, why: 'merges with the characters around it' });
    }
  }
}

// Every code point a string of simple characters could be built from, checked
// in bulk: a string of them must measure exactly its length.
let built = '';
for (const [lo, hi] of RANGES) {
  for (let code = lo; code <= hi; code += 7) built += String.fromCharCode(code);
}
const bulk = visibleLen(built) === built.length;

console.log(`fast path: ${checked} code points checked against Intl.Segmenter and charWidth`);
console.log(`           ${wrong.length} wrong`);
console.log(`           a ${built.length}-character mixed string measures ${bulk ? 'exactly' : 'WRONGLY'}`);

for (const entry of wrong.slice(0, 20)) {
  console.log(`  U+${entry.code.toString(16).toUpperCase().padStart(4, '0')}  ${entry.why}`);
}
if (wrong.length > 20) console.log(`  … and ${wrong.length - 20} more`);

// Which ranges are NOT claimed but could be — speed left on the table.
const claimed = new Uint8Array(0x10000);
for (const [lo, hi] of RANGES) claimed.fill(1, lo, hi + 1);
const missed = [];
let runStart = -1;
for (let code = 0x20; code <= 0xffff; code++) {
  if (code >= 0xd800 && code <= 0xdfff) { runStart = -1; continue; }
  const char = String.fromCharCode(code);
  let simple = false;
  try {
    simple = claimed[code] !== 1 && clusters(char) === 1 && charWidth(char) === 1
      && clusters(`a${char}b`) === 3;
  } catch { simple = false; }
  if (simple) { if (runStart < 0) runStart = code; } else if (runStart >= 0) {
    if (code - runStart >= 256) missed.push([runStart, code - 1]);
    runStart = -1;
  }
}
if (missed.length > 0) {
  console.log(`\n  not claimed, 256+ code points each — speed available, not a defect:`);
  for (const [lo, hi] of missed.slice(0, 12)) {
    console.log(`    U+${lo.toString(16).toUpperCase().padStart(4, '0')}–U+${hi.toString(16).toUpperCase().padStart(4, '0')}  (${hi - lo + 1})`);
  }
}

process.exitCode = wrong.length > 0 || !bulk ? 1 : 0;

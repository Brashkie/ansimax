// Does an optimization change the ANSWER?
//
// The suite says the behaviour the tests describe still holds. It cannot say
// that a rewrite returns what the last release returned for the inputs nobody
// wrote a test for, and that is the question an optimization raises. So this
// fetches the previous published build and compares the two directly, over
// corpora aimed at the edges each rewrite could have moved.
//
// Every finding this caught was something the suite did not: a window missing
// its left column of context scored an interior match as though it began the
// string, and only a run like this one noticed.
//
//   node .verify/identical-to-published.mjs [version|path-to-package]
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { dirname, resolve, join } from 'node:path';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const REFERENCE = process.argv[2] ?? '1.12.2';
const fetchReference = (version) => {
  if (existsSync(version)) return resolve(version);
  const work = mkdtempSync(join(tmpdir(), 'ansimax-ref-'));
  // On Windows the launcher is `npm.cmd`, and `execFileSync` without a shell
  // looks for an executable by exactly the name it is given.
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  try {
    execFileSync(npm, ['pack', `ansimax@${version}`, '--pack-destination', work], { stdio: 'pipe' });
    const tarball = readdirSync(work).find((f) => f.endsWith('.tgz'));
    execFileSync('tar', ['-xzf', join(work, tarball), '-C', work], { stdio: 'pipe' });
  } catch (error) {
    console.error(`could not fetch ansimax@${version} as the reference build.`);
    console.error('needs network access, plus npm and tar on PATH (Windows 10 1803+ ships tar).');
    console.error('pass an already-unpacked package directory instead:');
    console.error('  node .verify/identical-to-published.mjs path/to/package');
    console.error(`\n${error.message}`);
    process.exit(1);
  }
  return join(work, 'package');
};

const NEW = require(join(ROOT, 'dist/index.js'));
const REF = require(join(fetchReference(REFERENCE), 'dist/index.js'));

let seed = 20261210;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const pick = (a) => a[Math.floor(rnd() * a.length)];

// Width straight from the character properties the runtime ships, which is not
// how the library gets it. `null` where the properties alone do not settle it.
const unicodeWidth = (char) => {
  const code = char.codePointAt(0);
  if (/^[\p{Mn}\p{Me}]$/u.test(char) || (code >= 0x1160 && code <= 0x11ff)) return 0;
  if (/^\p{Emoji_Presentation}$/u.test(char)) return 2;
  if (code >= 0x2600 && code <= 0x27bf) return code >= 0x2630 && code <= 0x2637 || code >= 0x268a && code <= 0x268f ? 2 : 1;
  // Hexagrams, wide jamo and ideographic description: East Asian Width W.
  if ((code >= 0xa960 && code <= 0xa97c) || (code >= 0x4dc0 && code <= 0x4dff) || code === 0x2329 || code === 0x232a) return 2;
  if (code >= 0x3248 && code <= 0x324f || code === 0xff00 || code === 0x303f) return 1;
  return null;
};

const report = [];
const check = (name, count, differing, note) => {
  report.push({ name, count, differing, note });
};

// ── Phase 11: alignment ──────────────────────────────────────────────────
//
// The scorer compares characters as numbers now instead of as lowercase
// strings. These alphabets are the places a number can disagree with the
// string it stands for: the Kelvin sign folds to ASCII `k`, U+0130 folds to
// TWO units, and a surrogate half folds to itself.
{
  const ALPHABETS = [
    'abcdefghijklmnopqrstuvwxyz',
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    'abcXYZ_-./:,\\\t([{ 0123456789',
    'KkİiIıéÉßẞK',
    '中文カタＡａ',
    '😀😁ab',
  ];
  const strings = [];
  for (const alpha of ALPHABETS) {
    for (let i = 0; i < 700; i++) {
      const len = 1 + Math.floor(rnd() * 24);
      let s = '';
      for (let k = 0; k < len; k++) s += pick(alpha);
      strings.push(s);
    }
  }
  strings.push('config.json', '.eslintrc.cfg', 'scaffolding.ts', 'src/configure.ts',
    'userName', 'user_name', 'username', 'GET /users', 'getUsers', 'utf8', 'v2',
    'src/modules/handler-3f9.ts', '', 'a', 'Kelvin', 'KELVIN', 'Kelvin');
  const WEIGHTS = [
    undefined,
    { camel: 40 },
    { match: 1, consecutive: 0, start: 0, boundary: 0, camel: 0, caseMatch: 0, gapOpen: 0, gapExtend: 0 },
    { gapOpen: -50, gapExtend: -7, boundary: 3.5 },
    { match: Number.NaN },
    { start: Number.POSITIVE_INFINITY },
  ];

  let count = 0;
  let differing = 0;
  for (let t = 0; t < 60000; t++) {
    const text = pick(strings);
    const pattern = rnd() < 0.5
      ? pick(strings).slice(0, 1 + Math.floor(rnd() * 5))
      : pick(strings);
    const w = pick(WEIGHTS);
    const call = (lib, fn) => (w === undefined ? lib[fn](pattern, text) : lib[fn](pattern, text, w));

    const a = call(NEW, 'alignScore');
    const b = call(REF, 'alignScore');
    count++;
    const same = a.score === b.score && a.matched === b.matched
      && (a.normalized === b.normalized || (Number.isNaN(a.normalized) && Number.isNaN(b.normalized)));
    if (!same) differing++;

    count++;
    if (JSON.stringify(call(NEW, 'alignPositions')) !== JSON.stringify(call(REF, 'alignPositions'))) {
      differing++;
    }
  }
  check('alignScore + alignPositions', count, differing, 'folding, trimming, early rejection');
}

// ── Phase 11: ranking a whole search ─────────────────────────────────────
{
  const pool = [];
  for (let i = 0; i < 4000; i++) pool.push(`src/modules/handler-${i.toString(36)}.ts`);
  pool.push('config.json', '.eslintrc.cfg', 'scaffolding.ts', 'userName', 'user_name');
  let count = 0;
  let differing = 0;
  for (const query of ['cfg', 'hdlr', 'srcts', 'mod', 'un', 'handler', 'zz', '']) {
    for (const opts of [{ rank: true }, { rank: true, limit: 10 }, { rank: { camel: 40 } }, {}]) {
      count++;
      const a = JSON.stringify(NEW.fuzzySearch(query, pool, opts));
      const b = JSON.stringify(REF.fuzzySearch(query, pool, opts));
      if (a !== b) differing++;
    }
  }
  check('fuzzySearch', count, differing, 'ranked and unranked, with and without a limit');
}

// ── Phase 12: the palette and what maps onto it ──────────────────────────
{
  const make = (w, h, fn) => {
    const rows = [];
    for (let y = 0; y < h; y++) {
      const row = [];
      for (let x = 0; x < w; x++) row.push(fn(x, y));
      rows.push(row);
    }
    return rows;
  };
  const images = [
    make(64, 48, (x, y) => ({ r: (x * 4) & 255, g: (y * 5) & 255, b: ((x + y) * 3) & 255 })),
    make(64, 48, (x, y) => ({ r: (128 + 80 * Math.sin(x / 7)) | 0, g: (128 + 80 * Math.cos(y / 5)) | 0, b: (x * y) & 255 })),
    make(40, 30, (x, y) => ({ r: ((x >> 3) * 60) & 255, g: ((y >> 3) * 40) & 255, b: 90 })),
    make(48, 36, () => ({ r: (rnd() * 256) | 0, g: (rnd() * 256) | 0, b: (rnd() * 256) | 0 })),
    make(32, 32, (x) => (x < 16 ? { r: 12, g: 200, b: 7 } : { r: 240, g: 3, b: 180 })),
  ];
  let count = 0;
  let differing = 0;
  for (const img of images) {
    for (const maxColors of [2, 4, 16, 64, 128, 256]) {
      for (const space of ['oklab', 'rgb']) {
        count++;
        if (JSON.stringify(NEW.medianCutPalette(img, { maxColors, space }))
          !== JSON.stringify(REF.medianCutPalette(img, { maxColors, space }))) differing++;
      }
      count++;
      if (NEW.encodeSixel(img, { maxColors }) !== REF.encodeSixel(img, { maxColors })) differing++;
    }
  }
  check('medianCutPalette + encodeSixel', count, differing, 'both spaces, 2 to 256 registers');

  // The mapper's nearest-entry search, including the palettes where ties are
  // common — a tie must land on the same entry, not merely an equally near one.
  const palettes = [
    [{ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }],
    [{ r: 10, g: 10, b: 10 }, { r: 10, g: 10, b: 10 }, { r: 200, g: 0, b: 0 }],
    Array.from({ length: 16 }, (_, i) => ({ r: i * 17, g: i * 17, b: i * 17 })),
    [], [{ r: 5, g: 5, b: 5 }],
  ];
  for (const size of [4, 17, 64, 256]) {
    palettes.push(Array.from({ length: size }, () => ({ r: (rnd() * 256) | 0, g: (rnd() * 256) | 0, b: (rnd() * 256) | 0 })));
  }
  const probes = [];
  for (let r = 0; r < 256; r += 17) {
    for (let g = 0; g < 256; g += 17) for (let b = 0; b < 256; b += 51) probes.push({ r, g, b });
  }
  probes.push({ r: -5, g: 300, b: Number.NaN });
  let mapped = 0;
  let mappedDiff = 0;
  for (const palette of palettes) {
    for (const metric of ['oklab', 'rgb']) {
      const a = NEW.createPaletteMapper(palette, { metric });
      const b = REF.createPaletteMapper(palette, { metric });
      for (const probe of probes) {
        mapped++;
        if (a(probe) !== b(probe)) mappedDiff++;
      }
    }
  }
  check('createPaletteMapper', mapped, mappedDiff, 'ties must pick the same entry, not an equal one');
}

// ── Phase 12: QR, scored with a bound instead of exhaustively ────────────
{
  const ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
  const payloads = ['', 'a', 'HELLO WORLD', '1234567890', 'https://github.com/Brashkie/ansimax',
    'MAILTO:SOMEONE@EXAMPLE.COM', '¡Hola, mundo! ñ á', '日本語', '😀😁'];
  for (let i = 0; i < 220; i++) {
    const kind = i % 3;
    const len = 1 + Math.floor(rnd() * (i < 150 ? 120 : 800));
    let s = '';
    for (let k = 0; k < len; k++) {
      if (kind === 0) s += String.fromCharCode(48 + Math.floor(rnd() * 10));
      else if (kind === 1) s += ALNUM[Math.floor(rnd() * ALNUM.length)];
      else s += String.fromCharCode(32 + Math.floor(rnd() * 200));
    }
    payloads.push(s);
  }
  const flatten = (lib, text, level) => {
    try {
      const code = lib.encodeQR(text, { level });
      return `${code.version}|${code.mask}|${code.mode}|${code.modules.map((r) => r.map((m) => (m ? 1 : 0)).join('')).join('')}`;
    } catch (error) { return `ERR ${error.message}`; }
  };
  let count = 0;
  let differing = 0;
  for (const text of payloads) {
    for (const level of ['L', 'M', 'Q', 'H']) {
      count++;
      if (flatten(NEW, text, level) !== flatten(REF, text, level)) differing++;
    }
  }
  check('encodeQR', count, differing, 'module by module, all four levels');
}

// ── Phase 14: the cascade, now that rules are indexed ────────────────────
{
  const rules = { '*': { color: '#cdd6f4' } };
  for (const t of ['panel', 'row', 'heading', 'label', 'button', 'input', 'list', 'badge']) {
    rules[t] = { dim: false };
    rules[`${t}:focus`] = { bg: '#45475a' };
  }
  for (const c of ['muted', 'primary', 'danger', 'wide']) rules[`.${c}`] = { bold: true };
  for (let i = 0; i < 8; i++) rules[`#node-${i}`] = { color: '#a6e3a1' };
  rules['button.primary'] = { underline: true };
  rules['.wide.muted'] = { italic: true };

  const a = NEW.createStyleSheet(rules);
  const b = REF.createStyleSheet(rules);
  const types = ['panel', 'row', 'heading', 'button', 'nothing'];
  const classSets = [[], ['muted'], ['primary'], ['wide', 'muted'], ['muted', 'wide'], ['unknown']];
  const ids = [undefined, 'node-0', 'node-7', 'absent'];
  const states = [[], ['focus'], ['hover']];
  let count = 0;
  let differing = 0;
  for (const type of types) {
    for (const classes of classSets) {
      for (const id of ids) {
        for (const state of states) {
          const query = { type, classes, id, state };
          count += 2;
          if (JSON.stringify(a.resolve(query)) !== JSON.stringify(b.resolve(query))) differing++;
          if (JSON.stringify(a.explain(query)) !== JSON.stringify(b.explain(query))) differing++;
        }
      }
    }
  }
  check('createStyleSheet', count, differing, 'resolve and explain over every node shape');
}

// ── Phase 13: discovery, which gained an ordering step ───────────────────
{
  const pkg = (name, after) => JSON.stringify({
    name, keywords: ['ansimax-plugin'],
    ansimax: { plugin: './p.js', contributes: ['themes'], ...(after ? { after } : {}) },
  });
  // No plugin declares `after`, so the order must be exactly what it was.
  const names = ['zeta', 'alpha', 'mid', '@scope'];
  const files = {
    'mods/zeta/package.json': pkg('zeta'),
    'mods/alpha/package.json': pkg('alpha'),
    'mods/mid/package.json': pkg('mid'),
    'mods/@scope/inner/package.json': pkg('@scope/inner'),
  };
  const opts = {
    roots: ['mods'],
    listDir: (dir) => (dir === 'mods' ? names : dir === 'mods/@scope' ? ['inner'] : []),
    readText: (path) => files[path] ?? null,
  };
  const strip = (scan) => JSON.stringify({
    plugins: scan.plugins.map((p) => [p.name, p.dir, p.entry, p.contributes]),
    problems: scan.problems,
  });
  const differing = strip(NEW.discoverPlugins(opts)) === strip(REF.discoverPlugins(opts)) ? 0 : 1;
  check('discoverPlugins', 1, differing, 'unchanged where no plugin declares an order');
}

// ── Phase 14 / the width layer: every code point in the BMP ─────────────
//
// The width fast path grew in 1.12.0 from printable ASCII to box drawing,
// Braille, accented Latin, Greek and Cyrillic. That is a claim about tens of
// thousands of code points, and the only acceptable evidence is to measure
// all of them both ways.
{
  let count = 0;
  let differing = 0;
  for (let code = 0; code <= 0xffff; code++) {
    if (code >= 0xd800 && code <= 0xdfff) continue;
    const char = String.fromCharCode(code);
    count++;
    // 1.14.0 changed this answer on purpose: `✓ ★ ⚠ ❯` are text and take one
    // column, and marks added to Unicode since the old list take none. So a
    // difference has to be the one Unicode's own properties ask for.
    if (NEW.visibleLen(char) !== REF.visibleLen(char)
      && NEW.visibleLen(char) !== unicodeWidth(char)) differing++;
  }
  check('visibleLen, every BMP code point', count, differing, 'the widened fast path');

  const ALPHABETS = [
    'abcXYZ 0123 ._-/', '─│┌┐└┘├┤┬┴┼━┃╔╗╚╝║═', '⠀⠁⠂⠃⠄⡀⢀⣿⠿',
    'áéíóúñÑüÜçßÅæø', 'αβγδεζηθΔΣΩ', 'АБВГДабвгд', '→←↑↓↔⇒⇐∀∃∈∑∏√∞',
    '日本語中文한국어', '\ud83d\ude00\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc67e\u0301',
    '\u001b[31mcolour\u001b[0m',
  ];
  let strings = 0;
  let strDiff = 0;
  for (let i = 0; i < 30000; i++) {
    const alpha = pick(ALPHABETS);
    const len = 1 + Math.floor(rnd() * 20);
    let text = '';
    for (let k = 0; k < len; k++) text += alpha[Math.floor(rnd() * alpha.length)];
    for (const fn of ['visibleLen', 'stripAnsi', 'padEnd', 'padStart', 'center', 'sliceAnsi', 'wrapAnsi']) {
      strings++;
      const a = fn === 'wrapAnsi' ? NEW[fn](text, 8)
        : fn === 'sliceAnsi' ? NEW[fn](text, 1, 5)
        : fn === 'visibleLen' || fn === 'stripAnsi' ? NEW[fn](text) : NEW[fn](text, 12);
      const b = fn === 'wrapAnsi' ? REF[fn](text, 8)
        : fn === 'sliceAnsi' ? REF[fn](text, 1, 5)
        : fn === 'visibleLen' || fn === 'stripAnsi' ? REF[fn](text) : REF[fn](text, 12);
      if (JSON.stringify(a) === JSON.stringify(b)) continue;
      // Asked for four columns, the published slice could return five: a wide
      // glyph starting inside the range was let through whole. Shorter is the
      // fix; anything else is a difference.
      if (fn === 'sliceAnsi' && REF.visibleLen(b) > 4 && NEW.visibleLen(a) <= 4) continue;
      // And wrapping repeated that glyph on the next line. Fixed, the pieces put
      // back together are the text.
      if (fn === 'wrapAnsi') {
        const bare = (t) => NEW.stripAnsi(t).replace(/[ \u200d\u0301]/g, '');
        if (bare(a.join('')) === bare(text) && a.every((l) => NEW.visibleLen(l) <= 8)
          && (bare(b.join('')) !== bare(text) || b.some((l) => REF.visibleLen(l) > 8))) continue;
      }
      strDiff++;
    }
  }
  check('seven width functions', strings, strDiff, 'mixed alphabets, escapes included');
}

// ── Phase 12: the palette is unchanged unless refinement is asked for ────
{
  const photo = Array.from({ length: 40 }, (_, y) => Array.from({ length: 48 }, (_, x) => ({
    r: (128 + 110 * Math.sin(x / 9)) | 0,
    g: (120 + 100 * Math.cos(y / 7)) | 0,
    b: ((x * y) >> 1) & 255,
  })));
  let count = 0;
  let differing = 0;
  for (const maxColors of [4, 16, 64, 256]) {
    for (const space of ['oklab', 'rgb']) {
      count++;
      const a = JSON.stringify(NEW.medianCutPalette(photo, { maxColors, space }));
      const b = JSON.stringify(REF.medianCutPalette(photo, { maxColors, space }));
      if (a !== b) differing++;
    }
  }
  check('medianCutPalette, refine off', count, differing, 'the default is the old default');
}

// ── Phase 13: a pipeline whose order is cached still runs the same ───────
{
  const order = (lib) => {
    const p = lib.createPipeline();
    p.use({ name: 'c', after: ['b'], run: (v) => `${v}c` });
    p.use({ name: 'a', run: (v) => `${v}a` });
    p.use({ name: 'b', after: ['a'], run: (v) => `${v}b` });
    return p;
  };
  const a = order(NEW);
  const b = order(REF);
  const same = JSON.stringify(a.order()) === JSON.stringify(b.order())
    && JSON.stringify(a.stages()) === JSON.stringify(b.stages());
  check('createPipeline order', 2, same ? 0 : 1, 'caching must not reorder anything');
}

// ── v1.12.1: the input layer changed, so say exactly how ─────────────────
//
// `parseKey` deliberately answers differently now for three kinds of input it
// used to call `unknown`: an astral code point, the kitty `CSI … u` form, and
// an event-type suffix on a legacy form. That is the fix, so demanding byte
// identity here would demand the bug back.
//
// The claim worth checking is the narrower one, and it is the one that would
// break an application: **no key the old build already recognized changed
// meaning.** So every input where the reference returned something other than
// `unknown` must still return exactly that.
{
  const inputs = [];
  // Every single character through the BMP, plus the astral planes by sample.
  for (let code = 0; code < 0x10000; code++) {
    if (code >= 0xd800 && code <= 0xdfff) continue;
    inputs.push(String.fromCharCode(code));
  }
  for (let code = 0x10000; code < 0x110000; code += 997) inputs.push(String.fromCodePoint(code));
  // The sequence shapes, including the ones that are now recognized.
  for (const letter of 'ABCDEFHPQRSZIOmMu~') {
    inputs.push(`\x1b[${letter}`, `\x1bO${letter}`, `\x1b[1;5${letter}`, `\x1b[1;5:3${letter}`);
    for (let n = 0; n < 40; n++) inputs.push(`\x1b[${n}${letter}`, `\x1b[${n};5${letter}`);
  }
  for (const n of [9, 13, 27, 32, 97, 127, 57344, 57358, 57376, 57399, 57441, 99999]) {
    inputs.push(`\x1b[${n}u`, `\x1b[${n};5u`, `\x1b[${n};5:3u`, `\x1b[${n};1;104u`);
  }
  for (const c of ['a', 'Z', '0', ' ', '\x01', '\x1b', '\x7f', '😀', 'ñ']) {
    inputs.push(c, `\x1b${c}`, `\x1b\x1b${c}`);
  }
  inputs.push('', '\x1b[', '\x1bO', '\x1b[<0;1;1M', '\x1b[<64;3;3M', '\x1b[200~', '\x1b[201~');

  let count = 0;
  let differing = 0;
  let fixed = 0;
  for (const input of inputs) {
    const before = REF.parseKey(input);
    const after = NEW.parseKey(input);
    if (before.name === 'unknown') {
      if (after.name !== 'unknown') fixed++;
      continue;
    }
    count++;
    // The shared fields only: the new build may add `kind`, `super` and the
    // rest, and adding a field is not changing an answer.
    if (before.name !== after.name
      || before.ctrl !== after.ctrl
      || before.meta !== after.meta
      || before.shift !== after.shift
      || before.sequence !== after.sequence) differing++;
  }
  check('parseKey, every key it knew', count, differing,
    `unchanged; ${fixed} inputs it called unknown now parse`);

  // `matchKey` over the same corpus and a spread of bindings. A release never
  // matches now, and no old input is a release, so this must be identical.
  const bindings = [
    'a', 'ctrl+c', 'shift+tab', 'alt+x', 'ctrl+shift+up', 'escape', 'del', 'enter',
    'q', 'up', 'down', 'f1', 'f12', 'pgup', 'space', '+', 'ctrl+shift', '',
  ];
  let mcount = 0;
  let mdiff = 0;
  for (const input of inputs) {
    const before = REF.parseKey(input);
    if (before.name === 'unknown') continue;
    for (const binding of bindings) {
      mcount++;
      if (REF.matchKey(before, binding) !== NEW.matchKey(NEW.parseKey(input), binding)) mdiff++;
    }
  }
  check('matchKey, every binding', mcount, mdiff, 'a release is new; nothing old was one');

  // The reader must agree with the old tokenizer whenever a chunk holds whole
  // sequences — which is the only case the old one got right.
  let rcount = 0;
  let rdiff = 0;
  for (const input of inputs) {
    if (input === '' || input.includes('\x1b[200~') || input.includes('\x1b[201~')) continue;
    rcount++;
    const reader = NEW.createInputReader();
    const events = [...reader.feed(input), ...reader.flush()];
    const got = events.filter((e) => e.type === 'key').map((e) => e.key.name);
    const want = REF.parseKeys(input)
      .map((k) => k.name)
      .filter((n, i, all) => !(n === 'unknown' && all.length > 1 && i === all.length - 1));
    // Only where the old tokenizer produced one whole sequence: a split chunk
    // is exactly what it got wrong, so it is no reference there.
    if (want.length === 1 && got.length === 1 && want[0] !== 'unknown' && got[0] !== want[0]) rdiff++;
  }
  check('createInputReader vs parseKeys', rcount, rdiff, 'same answer on whole sequences');
}

// ── v1.12.2: the cleanup must not have moved a single glyph ──────────────
//
// Three box-drawing tables became one, two tree-connector tables became one,
// and a pixel predicate that existed twice became one. Every module that drew
// with those copies has to draw exactly what it drew before — which the suite
// checks for the cases it covers and this checks for the rest.
{
  const styles = ['single', 'double', 'rounded', 'heavy', 'ascii', 'dashed'];
  const treeStyles = ['normal', 'rounded', 'heavy', 'ascii'];

  // `ascii.box`, every style, several shapes and widths.
  let count = 0;
  let differing = 0;
  for (const style of styles) {
    for (const width of [10, 24, 40]) {
      for (const text of ['hi', 'a longer line that will wrap somewhere', '']) {
        for (const padding of [0, 1, 2]) {
          count++;
          const args = [text, { style, width, padding }];
          if (JSON.stringify(NEW.ascii.box(...args)) !== JSON.stringify(REF.ascii.box(...args))) {
            differing++;
          }
        }
      }
    }
  }
  check('ascii.box, every style', count, differing, 'three glyph tables became one');

  // `ascii.table`, every border style, with and without a header.
  count = 0;
  differing = 0;
  const rows = [['Name', 'Size'], ['index.ts', '4096'], ['app.ts', '128']];
  for (const style of ['single', 'double', 'rounded', 'heavy', 'ascii', 'none']) {
    for (const header of [true, false]) {
      for (const align of ['left', 'center', 'right']) {
        count++;
        const args = [rows, { border: style, header, align }];
        if (JSON.stringify(NEW.ascii.table(...args)) !== JSON.stringify(REF.ascii.table(...args))) {
          differing++;
        }
      }
    }
  }
  check('ascii.table, every border', count, differing, 'junction glyphs renamed, not changed');

  // The component table, which held the copy that was missing a style.
  count = 0;
  differing = 0;
  for (const border of ['single', 'double', 'rounded', 'heavy']) {
    for (const header of [true, false]) {
      count++;
      const args = [rows, { border, header }];
      if (JSON.stringify(NEW.components.table(...args)) !== JSON.stringify(REF.components.table(...args))) {
        differing++;
      }
    }
  }
  check('components.table', count, differing, 'the copy that had no ascii style');

  // `renderTree`, every style, over shapes that exercise every connector.
  count = 0;
  differing = 0;
  const shapes = [
    { label: 'r' },
    { label: 'r', children: [{ label: 'a' }] },
    { label: 'r', children: [{ label: 'a' }, { label: 'b' }] },
    {
      label: 'r',
      children: [
        { label: 'a', children: [{ label: 'a1' }, { label: 'a2' }] },
        { label: 'b', children: [{ label: 'b1', children: [{ label: 'b2' }] }] },
        { label: 'c' },
      ],
    },
    { label: 'r', children: [{ label: 'multi\nline' }, { label: 'last' }] },
  ];
  for (const style of treeStyles) {
    for (const shape of shapes) {
      for (const indent of [0, 2]) {
        count++;
        const args = [shape, { style, indent }];
        if (NEW.renderTree(...args) !== REF.renderTree(...args)) differing++;
      }
    }
  }
  check('renderTree, every style', count, differing, 'the connectors the widget now shares');

  // The PNG and terminal-protocol encoders shared an alpha predicate under two
  // names. Grids with ragged rows and null cells are the cases it answers.
  count = 0;
  differing = 0;
  const grids = [
    [[{ r: 1, g: 2, b: 3 }]],
    [[{ r: 1, g: 2, b: 3, a: 1 }], [{ r: 4, g: 5, b: 6, a: 1 }]],
    [[{ r: 1, g: 2, b: 3, a: 0.5 }]],
    [[{ r: 1, g: 2, b: 3 }, { r: 4, g: 5, b: 6 }], [{ r: 7, g: 8, b: 9 }]],
    [[{ r: 1, g: 2, b: 3 }, null]],
  ];
  for (const pixels of grids) {
    count++;
    const a = NEW.encodePNG(pixels);
    const b = REF.encodePNG(pixels);
    if (Buffer.from(a).toString('base64') !== Buffer.from(b).toString('base64')) differing++;
  }
  check('encodePNG, ragged and transparent', count, differing, 'one alpha predicate, was two');
}

// ── v1.13.0: the box-driven path must not touch the block-driven one ─────
//
// `layoutTree` grew a second path this release. A tree that declares no
// sizing has to lay out exactly as it did — `usesSizing` is the switch, and
// this is what checks that the switch is where it says it is.
{
  const view = (text) => () => text;
  const trees = [
    { view: view('one') },
    { children: [{ view: view('a') }, { view: view('b') }] },
    { layout: 'columns', children: [{ view: view('a') }, { view: view('bb') }] },
    { layout: 'columns', gap: 2, children: [{ view: view('a') }, { view: view('b') }] },
    { view: view('own'), children: [{ view: view('kid') }] },
    { children: [{ view: view('') }, { view: view('after the empty one') }] },
    { children: [{ id: 'f', focusable: true, view: view('focusable') }] },
    {
      children: [
        { view: view('top') },
        { layout: 'columns', children: [{ view: view('l') }, { view: view('r') }] },
        { view: view('bottom') },
      ],
    },
    { view: view('multi\nline\nblock') },
    { children: [] },
    { view: view('wide '.repeat(30)) },
  ];
  let count = 0;
  let differing = 0;
  for (const tree of trees) {
    for (const size of [{ width: 20, height: 6 }, { width: 80, height: 24 }, { width: 5, height: 2 }]) {
      for (const focus of [null, 'f']) {
        count++;
        const a = REF.layoutTree(tree, size, focus);
        const b = NEW.layoutTree(tree, size, focus);
        const shape = (r) => JSON.stringify({
          lines: r.lines,
          rects: r.nodes.map((n) => n.rect),
          focusable: r.focusable.length,
        });
        if (shape(a) !== shape(b)) differing++;
      }
    }
  }
  check('layoutTree, trees with no sizing', count, differing, 'lines and rectangles both');
}

// ── v1.13.0: compositeLayers learned about escape sequences ──────────────
//
// A deliberate difference, and the only one this release makes to an existing
// answer. `[...row]` splits a string into code points, which treated each
// character of an SGR sequence as a cell: on 1.12.2 a six-cell coloured row
// composited as two. Demanding byte identity here would demand the bug.
//
// So the claim is split in two. Unstyled content — which is what every caller
// before the box layout passed — must be identical. Styled content must
// differ, and must now measure what it says it measures.
{
  const plain = [
    ['abcdef'],
    ['one', 'two'],
    ['  spaced  '],
    // Not `日本語`: until 1.14.0 a wide glyph was composited as one cell, so
    // everything after it on the row was in the wrong column.
    [''],
  ];
  let count = 0;
  let differing = 0;
  for (const content of plain) {
    for (const [w, h] of [[6, 2], [3, 1], [12, 3]]) {
      for (const x of [0, 2, -1]) {
        count++;
        const layers = [{ content, x, y: 0, z: 0 }];
        const a = JSON.stringify(REF.compositeLayers(layers, w, h));
        const b = JSON.stringify(NEW.compositeLayers(layers, w, h));
        if (a !== b) differing++;
      }
    }
  }
  check('compositeLayers, unstyled', count, differing, 'the case every caller had');

  // And the fix itself, asserted rather than compared.
  const styled = [{ content: ['\x1b[7mabcdef\x1b[27m'], x: 0, y: 0 }];
  const before = REF.compositeLayers(styled, 6, 1);
  const after = NEW.compositeLayers(styled, 6, 1);
  const wasWrong = REF.visibleLen(before[0]) !== 6;
  const isRight = NEW.visibleLen(after[0]) === 6;
  check(
    'compositeLayers, styled rows',
    2,
    (wasWrong ? 0 : 1) + (isRight ? 0 : 1),
    `1.12.2 measured ${REF.visibleLen(before[0])} cells of 6, this build measures ${NEW.visibleLen(after[0])}`,
  );
}

let total = 0;
let bad = 0;
console.log(`identical to ansimax@${REFERENCE}?\n`);
for (const row of report) {
  total += row.count;
  bad += row.differing;
  const mark = row.differing === 0 ? 'ok  ' : 'DIFF';
  console.log(`  ${mark} ${row.name.padEnd(32)}${String(row.count).padStart(7)} compared   ${row.note}`);
}
console.log(`\n  ${total} comparisons, ${bad} differing`);
process.exitCode = bad > 0 ? 1 : 0;

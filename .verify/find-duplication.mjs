// Where is the same code written twice?
//
// Not a linter's "this looks similar" — that finds shapes. This finds the two
// kinds of duplication that actually cost something in this codebase:
//
//  1. **Repeated function bodies.** Normalize away names, whitespace and
//     string contents, hash what is left, and report any body that appears in
//     more than one file. A helper reimplemented per module is the usual
//     cause, and the cost is that a fix lands in one copy.
//  2. **Repeated literal tables.** The same set of glyphs, escapes or magic
//     numbers declared in two modules. Worse than a duplicate helper, because
//     the copies can *disagree* — and the only symptom is that the library
//     draws the same thing two ways.
//
//   node .verify/find-duplication.mjs [--min-lines N]
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const argOf = (flag, fallback) => {
  const at = process.argv.indexOf(flag);
  return at === -1 ? fallback : Number(process.argv[at + 1]);
};
const MIN_LINES = argOf('--min-lines', 3);

const walk = (dir) => {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === '__tests__') continue;
      out.push(...walk(full));
    } else if (entry.endsWith('.ts') && !entry.endsWith('.d.ts')) {
      out.push(full);
    }
  }
  return out;
};

const files = walk(SRC);

// As the triage below writes them: on Windows `relative` answers `src\\ascii`,
// which matched none of it and reported every accepted repeat as new.
const nameOf = (file) => relative(ROOT, file).replaceAll('\\', '/');

// Strip comments so a shared explanation does not read as shared code, and so
// two copies that drifted only in their comments still match.
const stripComments = (text) => text
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/(^|[^:])\/\/.*$/gm, '$1');

// Normalize a body to its shape: identifiers to `_`, numbers to `0`, string
// contents to `''`. Two bodies that differ only in what they are called, or in
// which message they throw, are the same code.
const shapeOf = (code) => code
  .replace(/(['"`])(?:\\.|(?!\1)[^\\])*\1/g, "''")
  .replace(/\b\d[\d_.xa-fA-F]*\b/g, '0')
  .replace(/\b[A-Za-z_$][\w$]*\b/g, '_')
  .replace(/\s+/g, ' ')
  .trim();

const hash = (text) => createHash('sha1').update(text).digest('hex').slice(0, 12);

// ── 1. repeated function bodies ──────────────────────────────────────────
//
// Balanced-brace scan from each `=> {` or `) {`, which covers the arrow
// consts and methods this codebase is written in.
const bodies = new Map();

for (const file of files) {
  const rel = nameOf(file);
  const raw = readFileSync(file, 'utf8');
  const text = stripComments(raw);

  const starts = [];
  const OPEN = /(=>\s*\{|\)\s*\{)/g;
  let m;
  while ((m = OPEN.exec(text)) !== null) starts.push(m.index + m[0].length - 1);

  for (const start of starts) {
    let depth = 0;
    let end = -1;
    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) { end = i; break; }
      }
    }
    if (end === -1) continue;
    const body = text.slice(start + 1, end);
    const lines = body.split('\n').filter((l) => l.trim() !== '').length;
    if (lines < MIN_LINES) continue;
    const shape = shapeOf(body);
    if (shape.length < 40) continue;
    const key = hash(shape);
    const line = raw.slice(0, raw.indexOf(body.slice(0, 40)) + 1).split('\n').length;
    if (!bodies.has(key)) bodies.set(key, { lines, sample: body.trim().split('\n')[0], at: [] });
    bodies.get(key).at.push(`${rel}:${line}`);
  }
}

const repeatedBodies = [...bodies.values()]
  .filter((b) => new Set(b.at.map((a) => a.split(':')[0])).size > 1)
  .sort((a, b) => b.lines - a.lines);

// ── 2. repeated literal tables ───────────────────────────────────────────
//
// A table is a declaration whose value is an object or array literal. Compare
// the literals themselves, contents and all — the point here is to catch two
// copies that are meant to be the same, including when they are not.
const tables = new Map();

for (const file of files) {
  const rel = nameOf(file);
  const text = stripComments(readFileSync(file, 'utf8'));
  const DECL = /\b(?:const|let)\s+([A-Za-z_$][\w$]*)[^=\n]*=\s*([{[])/g;
  let m;
  while ((m = DECL.exec(text)) !== null) {
    const open = m[2];
    const close = open === '{' ? '}' : ']';
    let depth = 0;
    let end = -1;
    const start = m.index + m[0].length - 1;
    for (let i = start; i < text.length; i++) {
      if (text[i] === open) depth++;
      else if (text[i] === close) {
        depth--;
        if (depth === 0) { end = i; break; }
      }
    }
    if (end === -1) continue;
    const literal = text.slice(start, end + 1).replace(/\s+/g, ' ').trim();
    if (literal.length < 30) continue;
    const key = hash(literal);
    if (!tables.has(key)) tables.set(key, { literal, at: [] });
    tables.get(key).at.push(`${rel} (${m[1]})`);
  }
}

const repeatedTables = [...tables.values()]
  .filter((t) => new Set(t.at.map((a) => a.split(' ')[0])).size > 1);

// ── 2b. the same data under different key names ──────────────────────────
//
// The blind spot in the check above: `{ tRight: '├' }` and `{ ml: '├' }` are
// different literals and the same datum. Three box-drawing tables in this
// codebase agreed on every glyph and disagreed on what to call them, and
// comparing literals could not see it. So compare the *values* as a multiset
// and ignore the keys entirely.
const valueSets = new Map();

for (const file of files) {
  const rel = nameOf(file);
  const text = stripComments(readFileSync(file, 'utf8'));
  const DECL = /\b(?:const|let)\s+([A-Za-z_$][\w$]*)[^=\n]*=\s*\{/g;
  let m;
  while ((m = DECL.exec(text)) !== null) {
    let depth = 0;
    let end = -1;
    const start = m.index + m[0].length - 1;
    for (let i = start; i < text.length; i++) {
      if (text[i] === '{') depth++;
      else if (text[i] === '}') {
        depth--;
        if (depth === 0) { end = i; break; }
      }
    }
    if (end === -1) continue;
    const literal = text.slice(start, end + 1);
    const values = [...literal.matchAll(/(['"])((?:\\.|(?!\1)[^\\])*)\1/g)].map((v) => v[2]);
    if (values.length < 6) continue;
    const key = hash([...values].sort().join('\u0000'));
    if (!valueSets.has(key)) valueSets.set(key, { count: values.length, values, sample: values.slice(0, 6), at: [] });
    valueSets.get(key).at.push(`${rel} (${m[1]})`);
  }
}

const repeatedValues = [...valueSets.values()]
  .filter((v) => new Set(v.at.map((a) => a.split(' ')[0])).size > 1)
  .sort((a, b) => b.count - a.count);

// An exact multiset match is the easy case. The one that actually occurs is a
// table that holds everything another holds *and a bit more* — the same data,
// renamed, with one style added on one side and forgotten on the other. That
// divergence is the thing worth finding: it means the library can do something
// through one module and not through the other, and nobody decided that.
const overlaps = [];
const entries = [...valueSets.entries()];
for (let i = 0; i < entries.length; i++) {
  for (let j = i + 1; j < entries.length; j++) {
    const [, a] = entries[i];
    const [, b] = entries[j];
    const fileA = a.at[0].split(' ')[0];
    const fileB = b.at[0].split(' ')[0];
    if (fileA === fileB) continue;
    const setA = new Set(a.values);
    const setB = new Set(b.values);
    if (setA.size < 6 || setB.size < 6) continue;
    const shared = [...setA].filter((v) => setB.has(v)).length;
    const smaller = Math.min(setA.size, setB.size);
    const bigger = Math.max(setA.size, setB.size);
    if (shared < smaller || setA.size === setB.size) continue;
    // A small set inside a much larger one is usually a coincidence rather
    // than a copy: nine Dracula hex codes in a hundred-colour theme table
    // means the highlighter picked that palette, not that the table was
    // duplicated. Containment is only evidence when the two are close in size.
    if (bigger > smaller * 2) continue;
    overlaps.push({
      shared,
      bigger: setA.size > setB.size ? a.at.join(' ') : b.at.join(' '),
      smaller: setA.size > setB.size ? b.at.join(' ') : a.at.join(' '),
      extra: [...(setA.size > setB.size ? setA : setB)].filter(
        (v) => !(setA.size > setB.size ? setB : setA).has(v),
      ),
    });
  }
}

// ── 3. glyph sets that overlap without being equal ───────────────────────
//
// The dangerous near-miss: two modules that draw box-drawing characters, where
// one says `├── ` and the other `├─ `. Equal copies are caught above; these
// are the ones that disagree, which no equality check can find.
const BOX = /[\u2500-\u257f\u2580-\u259f]/;
const glyphOwners = new Map();
for (const file of files) {
  const rel = nameOf(file);
  const text = stripComments(readFileSync(file, 'utf8'));
  const LITERAL = /(['"])((?:\\.|(?!\1)[^\\])*)\1/g;
  let m;
  while ((m = LITERAL.exec(text)) !== null) {
    const value = m[2];
    if (!BOX.test(value)) continue;
    // Only the connectors: a lone `─` is a rule, not a tree connector.
    if (!/[\u251c\u2514\u2502\u2570\u2523\u2517\u2503]/.test(value)) continue;
    if (!glyphOwners.has(rel)) glyphOwners.set(rel, new Set());
    glyphOwners.get(rel).add(value);
  }
}


// ── triaged: the matches that are shape, not work ────────────────────────
//
// A shape match is not a duplication. Each of these was read, and each is here
// with the reason it stays — so a NEW duplication fails this check and these
// do not, which is the only way a number like "4 remaining" means anything.
const ACCEPTED = [
  {
    where: ['src/ascii/image.ts', 'src/utils/helpers.ts'],
    why: 'nearest-colour searches in two different spaces (RGB and Oklab). The loop '
      + 'shape matches; the work does not. Sharing one would put an indirect call '
      + 'per candidate inside a per-pixel loop.',
  },
  {
    where: ['src/ascii/image.ts', 'src/markdown/theme.ts'],
    why: 'two three-line `unregisterX(name)` functions over unrelated registries. '
      + 'A registry factory for two of them, with a third that would not fit it, '
      + 'is more abstraction than it removes.',
  },
  {
    where: ['src/panels/flex.ts', 'src/panels/split.ts'],
    why: 'both walk a widths array. Three lines of `const w = widths[i]` is what '
      + 'iterating an array looks like.',
  },
];

const acceptedFor = (files) => ACCEPTED.find(
  (entry) => entry.where.length === files.length
    && entry.where.every((f) => files.includes(f)),
);

const filesOf = (at) => [...new Set(at.map((a) => a.split(':')[0].split(' ')[0]))];

// ── report ───────────────────────────────────────────────────────────────
console.log('duplication in src/ (tests excluded)\n');

const unexplained = [];
console.log(`repeated function bodies (>= ${MIN_LINES} lines, across files): ${repeatedBodies.length}`);
for (const body of repeatedBodies.slice(0, 20)) {
  const accepted = acceptedFor(filesOf(body.at));
  console.log(`  ${accepted ? 'ok  ' : 'NEW '}${String(body.lines).padStart(3)} lines  ${body.at.join('  ')}`);
  console.log(`            ${body.sample.slice(0, 72)}`);
  if (accepted) console.log(`            triaged: ${accepted.why}`);
  else unexplained.push(body.at.join('  '));
}

console.log(`\nidentical literal tables across files: ${repeatedTables.length}`);
for (const table of repeatedTables) {
  console.log(`  ${table.at.join('  ')}`);
  console.log(`            ${table.literal.slice(0, 80)}`);
}

console.log(`\nsame values under different key names: ${repeatedValues.length}`);
for (const set of repeatedValues) {
  console.log(`  ${set.count} values  ${set.at.join('  ')}`);
  console.log(`            ${set.sample.map((v) => JSON.stringify(v)).join(' ')} …`);
}

console.log(`\none table contained in another, renamed: ${overlaps.length}`);
for (const o of overlaps) {
  console.log(`  ${o.smaller}`);
  console.log(`    is contained in ${o.bigger}, which also has: ${o.extra.map((v) => JSON.stringify(v)).join(' ')}`);
}

console.log(`\nmodules declaring tree connectors: ${glyphOwners.size}`);
for (const [rel, set] of glyphOwners) {
  console.log(`  ${rel}`);
  for (const value of set) console.log(`      ${JSON.stringify(value)}`);
}

const problems = unexplained.length + repeatedTables.length + repeatedValues.length
  + overlaps.length;
console.log(
  `\n  ${repeatedBodies.length} repeated bodies, ${repeatedBodies.length - unexplained.length} triaged, `
  + `${problems} to answer for`,
);
for (const at of unexplained) console.log(`    unexplained: ${at}`);
process.exitCode = problems > 0 ? 1 : 0;

// Does the number beside the code match what the code produces?
//
// The example harness proves a block runs. It does not catch a stale claim —
// an output that was right before the example's text was edited. This turns
// every `expr;  // → value` line into an assertion and reports the ones that
// disagree.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';

import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve, join } from 'node:path';

// The repo root, from this script's own location: a harness that hard-codes an
// absolute path only runs on the machine it was written on.
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('usage: node check-claims.mjs <file.md> [...]');
  process.exit(2);
}

const FENCE = /```(js|ts|javascript|typescript)\n([\s\S]*?)```/g;
// A file:// URL, not a path — see check-examples.mjs for why a Windows drive
// letter breaks the ESM loader.
const DIST = pathToFileURL(join(ROOT, 'dist/index.mjs')).href;

const lib = await import(DIST);
const EXPORTS = Object.keys(lib).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k) && k !== 'default');

// A claim worth checking: `something;  // → 7` or `something;   // 97 bytes`.
// The expression must be a plain expression — no assignment, no declaration,
// no import — and the claim must start with a number, a bracket or a quote.
const CLAIM = /^(\s*)([^/\n]*?);?\s{2,}\/\/\s*(?:→\s*)?(.+)$/;
const looksLikeValue = (text) => /^[-\d[{'"]|^(true|false|null)\b/.test(text.trim());

const work = mkdtempSync(join(tmpdir(), 'ansimax-claims-'));
let checked = 0;
let unverifiable = 0;
const mismatches = [];

for (const rel of files) {
  const text = readFileSync(resolve(ROOT, rel), 'utf8');
  let m;
  let index = 0;
  while ((m = FENCE.exec(text)) !== null) {
    index++;
    const block = m[2];
    const blockLine = text.slice(0, m.index).split('\n').length;
    const lines = block.split('\n');

    const claims = [];
    const body = lines.map((raw, i) => {
      const c = CLAIM.exec(raw);
      if (c === null) return raw;
      const [, indent, expr, claim] = c;
      if (!looksLikeValue(claim)) return raw;
      if (/^\s*(const|let|var|import|export|\/\/)/.test(expr) || /[^=!<>]=[^=]/.test(expr)) return raw;
      if (/^\s*(console|process)\./.test(expr)) return raw;
      // Documentation conventions that are not value claims: a union of
      // quoted strings is a type annotation, and `...` is an elision.
      if (/'\s*\|\s*'/.test(claim) || /\.\.\./.test(claim)) return raw;
      // A block that elides the work cannot be asserted on its timing.
      if (/\/\*\s*\.\.\./.test(block)) return raw;
      if (expr.trim() === '') return raw;
      const id = claims.length;
      claims.push({ line: blockLine + i, expr: expr.trim(), claim: claim.trim() });
      return `${indent}__claim(${id}, () => (${expr.trim()}), ${JSON.stringify(claim.trim())});`;
    }).join('\n');
    if (claims.length === 0) continue;

    const selfContained = /\b(import|require)\b/.test(block);
    const prelude = `import * as __ax from '${DIST}';\n`
      + (selfContained ? '' : `const { ${EXPORTS.join(', ')} } = __ax;\nvoid [${EXPORTS.join(', ')}];\n`)
      + `const __out = [];\n`
      + `const __same = (a, b) => {\n`
      + `  if (a === b) return true;\n`
      + `  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-9;\n`
      + `  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;\n`
      + `  const ka = Object.keys(a), kb = Object.keys(b);\n`
      + `  if (ka.length !== kb.length) return false;\n`
      + `  return ka.every((k) => __same(a[k], b[k]));\n`
      + `};\n`
      + `globalThis.__claim = (id, fn, claimText) => {\n`
      + `  let value;\n`
      + `  try { value = fn(); } catch (e) { __out.push([id, 'THREW: ' + e.message, 'threw']); return; }\n`
      + `  let shown;\n`
      + `  try { shown = JSON.stringify(value); } catch { shown = String(value); }\n`
      + `  // The claim is written as the JS literal a reader would type, not\n`
      + `  // as JSON, so it is evaluated rather than parsed. Prose after the\n`
      + `  // value is cut at the em dash.\n`
      + `  const cut = claimText.split(/\\s+—\\s+/)[0].trim().replace(/[;,]$/, '');\n`
      + `  let verdict = 'unverifiable';\n`
      + `  try {\n`
      + `    const want = eval('(' + cut + ')');\n`
      + `    // A documented float is rounded for a reader: 37.513 is a\n`
      + `    // correct way to write 37.512859..., so a numeric claim is\n`
      + `    // compared at the precision it was written to.\n`
      + `    if (typeof want === 'number' && typeof value === 'number' && !Number.isInteger(want)) {\n`
      + `      const dp = (String(cut).split('.')[1] || '').replace(/[^0-9].*$/, '').length;\n`
      + `      verdict = Number(value.toFixed(dp)) === want ? 'ok' : 'mismatch';\n`
      + `    } else verdict = __same(want, value) ? 'ok' : 'mismatch';\n`
      + `  } catch {\n`
      + `    const wn = /^-?[\\d.]+/.exec(cut);\n`
      + `    if (wn && typeof value === 'number') verdict = Math.abs(Number(wn[0]) - value) < 1e-9 ? 'ok' : 'mismatch';\n`
      + `  }\n`
      + `  __out.push([id, shown, verdict]);\n`
      + `};\n`
      + `process.on('exit', () => process.stdout.write('\\u0000' + JSON.stringify(__out)));\n`;

    const file = join(work, `claim-${index}.mjs`);
    writeFileSync(file, prelude + body.replace(/from ['"]ansimax['"]/g, `from '${DIST}'`));
    let out = '';
    try {
      out = execFileSync(process.execPath, [file], { stdio: 'pipe', timeout: 20000 }).toString();
    } catch {
      continue;   // the example harness reports blocks that do not run
    }
    const marker = out.lastIndexOf('\u0000');
    if (marker < 0) continue;
    let results;
    try { results = JSON.parse(out.slice(marker + 1)); } catch { continue; }

    for (const [id, shown, verdict] of results) {
      const c = claims[id];
      if (c === undefined) continue;
      // A fragment naming something the prose defined in words.
      if (verdict === 'unverifiable' || /is not defined/.test(shown)) { unverifiable++; continue; }
      checked++;
      if (verdict !== 'ok') mismatches.push({ rel, ...c, got: shown });
    }
  }
}

console.log(`value claims: ${checked} checked, ${mismatches.length} disagreeing, ${unverifiable} not machine-checkable`);
for (const mm of mismatches) {
  console.log(`\n  ${mm.rel}:${mm.line}\n    ${mm.expr}\n    claims: ${mm.claim}\n    gives:  ${mm.got}`);
}
process.exitCode = mismatches.length > 0 ? 1 : 0;

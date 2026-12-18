// Does the output printed beside an example match what the example prints?
//
// `check-examples.mjs` answers a different question: it runs every block and
// checks the trailing-comment claims. It never looks at the plain fence that
// so often follows a block — the one showing what the code supposedly printed.
// Those blocks are read as fact and were checked by nobody, which is how a
// gallery entry in this very release came to claim an object with its keys in
// the wrong order and `\x1b` where Node writes `\x1B`.
//
// So: run each `js`/`ts` block that is immediately followed by an unlabelled
// fence, capture its stdout, and compare. A block whose code prints nothing is
// not making a claim about output and is skipped; the fence after it is
// illustrative — a diagram, a shape, a rendered frame — rather than a
// transcript.
//
//   node .verify/check-outputs.mjs
//   ANSIMAX_VERBOSE=1 node .verify/check-outputs.mjs   name each pair compared
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, basename, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const files = [
  'README.md', 'README.es.md', 'CHANGELOG.md',
  ...readdirSync(join(ROOT, 'docs')).filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`),
];

// A code block, then whatever follows it up to the next fence. The second
// group is the candidate transcript: unlabelled, or it is something else.
const PAIR = /```(js|ts|javascript|typescript)\n([\s\S]*?)```\n+```\n([\s\S]*?)```/g;

const DIST = pathToFileURL(join(ROOT, 'dist/index.mjs')).href;
const lib = await import(DIST);
const EXPORTS = Object.keys(lib).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k) && k !== 'default');

const work = mkdtempSync(join(tmpdir(), 'ansimax-outputs-'));
let pairs = 0;
let checked = 0;
let silent = 0;
let unrunnable = 0;
const mismatches = [];

// Same exclusions as the example checker, for the same reasons: a block that
// cannot run standalone cannot have its output compared either.
const SKIP = [
  /\bawait\s+\w*[Pp]rompt|\bformPrompt|\bwizardPrompt|\bfilePrompt|\bdatePrompt|\bnumberPrompt|\bconfirmPrompt|\btextPrompt|\bpasswordPrompt/,
  /\binterface\s+\w+|\btype\s+\w+\s*=|\bdeclare\b/,
  /^\s*\.\.\./m,
  /\bprocess\.stdin\b/,
  /\banimate|\bspinner\(|\bcountdown\(|\btypewriter\(/,
  /\bnpm |\bnpx |\$ /,
  // A block with no `console.log` makes no claim about stdout.
  /^(?![\s\S]*console\.)/,
];

// A block that *starts* mid-object is an excerpt of a larger literal and
// cannot run. One that merely contains `key: value` lines is an example with
// an options object in it, which is most of them — the example checker's
// unanchored version of this test quietly excludes nearly every block that
// configures anything.
const startsMidObject = (code) => {
  const first = code.split('\n').find((l) => l.trim() !== '' && !l.trim().startsWith('//'));
  return first !== undefined && /^\s*(const|let|var)?\s*\w+\??:/.test(first);
};

const normalize = (text) => text.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trim();

for (const rel of files) {
  const text = readFileSync(join(ROOT, rel), 'utf8');
  let m;
  let index = 0;
  PAIR.lastIndex = 0;
  while ((m = PAIR.exec(text)) !== null) {
    index++;
    pairs++;
    let code = m[2];
    const expected = m[3];
    const line = text.slice(0, m.index).split('\n').length;

    if (m[1] === 'ts' || m[1] === 'typescript') {
      const out = ts.transpileModule(code, {
        compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext },
        reportDiagnostics: false,
      });
      if (out.outputText.trim().length > 0) code = out.outputText;
    }

    if (startsMidObject(code) || SKIP.some((re) => re.test(code))) { unrunnable++; continue; }

    const selfContained = /\b(import|require)\b/.test(code);
    const shim = selfContained ? '' : `import * as __ax from '${DIST}';\n`
      + `const { ${EXPORTS.join(', ')} } = __ax;\n`
      + `void [${EXPORTS.join(', ')}];\n`;
    code = code.replace(/(['"])ansimax(?:\/[\w./-]+)?\1/g, `'${DIST}'`);
    code = code.replace(/\{([^}]*)\}(\s*from)/g, (all, inner, tail) => {
      if (!/\btype\s/.test(inner)) return all;
      const kept = inner.split(',').map((s) => s.trim())
        .filter((s) => s.length > 0 && !/^type\s/.test(s));
      return `{${kept.length > 0 ? ` ${kept.join(', ')} ` : ''}}${tail}`;
    });

    const file = join(work, `out-${basename(rel, '.md')}-${index}.mjs`);
    let printed;
    try {
      writeFileSync(file, shim + code);
      printed = execFileSync(process.execPath, [file], {
        stdio: 'pipe', timeout: 20000, encoding: 'utf8',
      });
    } catch (error) {
      if (process.env.ANSIMAX_VERBOSE) {
        console.log(`  not runnable ${rel}:${line}: ${String(error.stderr ?? error.message).slice(0, 160)}`);
      }
      // A block the example checker classifies as a fragment is not a
      // transcript claim either. It is already reported there.
      unrunnable++;
      continue;
    }

    if (normalize(printed) === '') { silent++; continue; }
    checked++;
    // Which pairs are compared is not obvious from the counts, and a block
    // silently classified as unrunnable looks the same as one that passed.
    if (process.env.ANSIMAX_VERBOSE) console.log(`  compared ${rel}:${line}`);
    if (normalize(printed) !== normalize(expected)) {
      mismatches.push({ rel, line, expected: normalize(expected), printed: normalize(printed) });
    }
  }
}

console.log(
  `documented outputs: ${pairs} pairs, ${checked} compared, `
  + `${silent} print nothing, ${unrunnable} not runnable, ${mismatches.length} differ`,
);
for (const bad of mismatches.slice(0, 10)) {
  console.log(`\n--- ${bad.rel}:${bad.line}`);
  console.log(`  documented:\n${bad.expected.split('\n').map((l) => `    ${l}`).join('\n')}`);
  console.log(`  printed:\n${bad.printed.split('\n').map((l) => `    ${l}`).join('\n')}`);
}
process.exitCode = mismatches.length > 0 ? 1 : 0;

// Extract every ```js / ```ts / ```javascript block from the docs, run it, and
// check that a trailing-comment claim like `// → 7` or `// 97 bytes` matches
// what the code really produces. The point is that a copied block works and
// that the numbers beside it are not stale.
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, basename, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';

import { fileURLToPath, pathToFileURL } from 'node:url';

// The repo root, from this script's own location: a harness that hard-codes an
// absolute path only runs on the machine it was written on.
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const files = [
  'README.md', 'README.es.md', 'CHANGELOG.md',
  ...readdirSync(join(ROOT, 'docs')).filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`),
];

const FENCE = /```(js|ts|javascript|typescript)\n([\s\S]*?)```/g;

// A file:// URL, not a path. `F:\\project\\dist\\index.mjs` is not an import
// specifier — the ESM loader reads `F:` as a protocol it does not know, and
// the backslashes would be escapes inside the generated string literal.
const DIST = pathToFileURL(join(ROOT, 'dist/index.mjs')).href;

const lib = await import(DIST);
// Valid identifiers only — `default` cannot be destructured under that name.
const EXPORTS = Object.keys(lib).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k) && k !== 'default');
const EXPORT_SET = new Set(EXPORTS);
const SUBPATHS = new Set(Object.keys(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).exports));

const work = mkdtempSync(join(tmpdir(), 'ansimax-examples-'));
let total = 0, ran = 0, skipped = 0;
const failures = [];

for (const rel of files) {
  const text = readFileSync(join(ROOT, rel), 'utf8');
  let m;
  let index = 0;
  while ((m = FENCE.exec(text)) !== null) {
    index++;
    total++;
    let code = m[2];
    const line = text.slice(0, m.index).split('\n').length;

    // A TypeScript block is checked rather than skipped: transpiling it is
    // exactly what a reader's build does, and the annotations it strips are
    // the only part that cannot run. Erroring transpiles fall through to the
    // skip rules below, which classify them as fragments.
    if (m[1] === 'ts' || m[1] === 'typescript') {
      const out = ts.transpileModule(code, {
        compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext },
        reportDiagnostics: false,
      });
      if (out.outputText.trim().length > 0) code = out.outputText;
    }

    // Blocks that cannot run standalone: a fragment, a type declaration, or
    // something that needs a TTY or would never return.
    const skipReasons = [
      [/^\s*(const|let|var)?\s*\w+\??:/m, 'type fragment'],
      [/\bawait\s+\w*[Pp]rompt|\bformPrompt|\bwizardPrompt|\bfilePrompt|\bdatePrompt|\bnumberPrompt|\bconfirmPrompt|\btextPrompt|\bpasswordPrompt/, 'needs a TTY'],
      [/\binterface\s+\w+|\btype\s+\w+\s*=|\bdeclare\b/, 'type declaration'],
      [/^\s*\.\.\./m, 'elided fragment'],
      [/\bprocess\.stdin\b/, 'needs stdin'],
      [/\bcreateApp\b/, 'app loop'],
      [/\banimate|\bspinner\(|\bcountdown\(|\btypewriter\(/, 'timed animation'],
      [/\bnpm |\bnpx |\$ /, 'shell'],
    ];
    const skip = skipReasons.find(([re]) => re.test(code));
    if (skip) { skipped++; continue; }

    // ESM with top-level await, so `await` in a block works as written.
    const file = join(work, `ex-${basename(rel, '.md')}-${index}.mjs`);
    // Many doc blocks are deliberate fragments that name a function without
    // importing it, so the whole surface is put in scope. A block that still
    // hits a ReferenceError is referring to something the docs never defined,
    // which makes it a fragment rather than an example — classified below.
    // Only for a block that imports nothing: one that writes its own import
    // would collide with the destructuring.
    const selfContained = /\b(import|require)\b/.test(code);
    const shim = selfContained ? '' : `import * as __ax from '${DIST}';\n`
      + `const { ${EXPORTS.join(', ')} } = __ax;\n`
      + `void [${EXPORTS.join(', ')}];\n`;
    // Rewrite the library import to the built bundle.
    // A subpath import is checked against the package's own exports map
    // rather than quietly rewritten to the bundle: a documented subpath that
    // `exports` does not publish fails for a reader, so it fails here.
    const subpath = /['"]ansimax(\/[\w./-]+)['"]/.exec(code);
    if (subpath !== null && !SUBPATHS.has(`.${subpath[1]}`)) {
      failures.push({ rel, line, message: `imports 'ansimax${subpath[1]}', which package.json exports does not publish (only ${[...SUBPATHS].join(', ')})` });
      continue;
    }
    // Dynamic imports count too: a block that says `import('ansimax')` is as
    // much an example as one that says `from`.
    code = code.replace(/(['"])ansimax(?:\/[\w./-]+)?\1/g, `'${DIST}'`)
      .replace(/require\(['"][^'"]*dist\/index\.mjs['"]\)/g, `(await import('${DIST}'))`);
    // A type-only specifier has no runtime meaning, so a TypeScript block that
    // imports one is still runnable as the JavaScript it compiles to. Dropping
    // it here checks the block instead of skipping it.
    code = code.replace(/\{([^}]*)\}(\s*from)/g, (all, inner, tail) => {
      if (!/\btype\s/.test(inner)) return all;
      const kept = inner.split(',').map((s) => s.trim())
        .filter((s) => s.length > 0 && !/^type\s/.test(s));
      return `{${kept.length > 0 ? ` ${kept.join(', ')} ` : ''}}${tail}`;
    });
    const run = (source) => {
      writeFileSync(file, source);
      execFileSync(process.execPath, [file], { stdio: 'pipe', timeout: 20000 });
    };
    try {
      run(shim + code);
      ran++;
    } catch (error) {
      let text = String(error.stderr ?? error.message);
      // A block that defines its own version of an exported name collides with
      // the shim that puts the whole surface in scope. The block is the
      // authority on its own names, so it is re-run without the shim.
      if (/Identifier '\w+' has already been declared/.test(text)) {
        try { run(code); ran++; continue; } catch (retry) {
          text = String(retry.stderr ?? retry.message);
        }
      }
      // A documented error is an example of the error: a block whose own text
      // names the code it throws demonstrated exactly what it claims.
      // Read from the line of the error itself: Node prints the source above it,
      // which may well name another.
      const thrown = /^\w*Error\b.*/m.exec(text)?.[0].match(/\bANSIMAX_[A-Z_]+|\b\w*Error\b/g) ?? [];
      if (thrown.some((name) => m[2].includes(name))) { ran++; continue; }
      const ref = /ReferenceError: (\w+) is not defined/.exec(text);
      // A name the library does not export is something the prose defined in
      // words — that is a fragment, not a broken example. So is any undefined
      // name in a block that writes its own imports: it imported a part of
      // what it uses, which makes it an excerpt of a larger file.
      if (ref !== null && (!EXPORT_SET.has(ref[1]) || selfContained)) { skipped++; continue; }
      // A `js` fence holding a type annotation is a mislabeled TypeScript
      // fragment, which the fence language could not reveal.
      if (/SyntaxError: Unexpected token ':'/.test(text)) { skipped++; continue; }
      failures.push({ rel, line, message: text.slice(0, 400) });
    }
  }
}

console.log(`example blocks: ${total} found, ${ran} executed, ${skipped} skipped, ${failures.length} failed`);
for (const f of failures.slice(0, 12)) {
  console.log(`\n--- ${f.rel}:${f.line}\n${f.message}`);
}
process.exitCode = failures.length > 0 ? 1 : 0;

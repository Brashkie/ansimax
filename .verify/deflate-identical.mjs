// The new bit writer must put the same bytes on the wire as v1.10.4, and
// every stream must still inflate — by our own inflate and by node:zlib.
import { createRequire } from 'node:module';
import { inflateSync, gunzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { dirname, resolve, join } from 'node:path';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// The reference is the PUBLISHED build the rewrite had to match, not this
// checkout's git HEAD — HEAD is a release ahead, so comparing against it would
// compare the change with itself. It is fetched from the registry, so the
// comparison is reproducible on any machine; pass a version or an unpacked
// package directory to override.
const REF_VERSION = process.argv[2] ?? '1.10.4';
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
const REF = require(join(fetchReference(REF_VERSION), 'dist/index.js'));

let seed = 20261209;
const rnd = () => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
};

const corpus = [];
// Empty, tiny, and the single-byte edges.
corpus.push(new Uint8Array(0), new Uint8Array([0]), new Uint8Array([255]));
// Text — the case where dynamic Huffman matters most.
const text = 'the quick brown fox jumps over the lazy dog. '.repeat(400);
corpus.push(new TextEncoder().encode(text));
// A gradient scanline — the case that broke fixed Huffman historically.
for (const w of [64, 320, 1024]) {
  const a = new Uint8Array(w * 3 * 48);
  for (let i = 0; i < a.length; i++) a[i] = (i * 7 + ((i >> 5) & 31)) & 255;
  corpus.push(a);
}
// Incompressible, highly repetitive, and sparse.
const noise = new Uint8Array(40000);
for (let i = 0; i < noise.length; i++) noise[i] = Math.floor(rnd() * 256);
corpus.push(noise);
corpus.push(new Uint8Array(50000).fill(0x41));
const sparse = new Uint8Array(30000);
for (let i = 0; i < sparse.length; i += 97) sparse[i] = 1;
corpus.push(sparse);
// Random sizes and alphabets, which is where a bit-level bug would hide.
for (let t = 0; t < 900; t++) {
  const n = Math.floor(rnd() * 9000);
  const alphabet = 1 + Math.floor(rnd() * 255);
  const a = new Uint8Array(n);
  for (let i = 0; i < n; i++) a[i] = Math.floor(rnd() * alphabet);
  corpus.push(a);
}
// Long runs at every length around the match limits (3 and 258).
for (const run of [2, 3, 4, 257, 258, 259, 600]) {
  const a = new Uint8Array(run * 20 + 7);
  for (let i = 0; i < a.length; i++) a[i] = Math.floor(i / run) & 255;
  corpus.push(a);
}

const same = (a, b) => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};

let checked = 0, differ = 0, badRound = 0, badZlib = 0;
const levels = [0, 1, 4, 6, 9];
for (const data of corpus) {
  for (const level of levels) {
    const a = NEW.deflate(data, { level });
    const b = REF.deflate(data, { level });
    checked++;
    if (!same(a, b)) { differ++; if (differ <= 3) console.log(`DIFFER len=${data.length} level=${level}: ${a.length} vs ${b.length}`); continue; }
    // Our own inflate, and zlib's — a stream can be self-consistent and wrong.
    if (!same(NEW.inflate(a), data)) { badRound++; continue; }
    if (!same(new Uint8Array(inflateSync(Buffer.from(a))), data)) badZlib++;
  }
  // deflateRaw too, since it is a different writer path.
  for (const level of [1, 6]) {
    const a = NEW.deflateRaw(data, { level });
    const b = REF.deflateRaw(data, { level });
    checked++;
    if (!same(a, b)) differ++;
  }
}

console.log(`deflate: ${checked} streams, ${differ} differing from the reference, ${badRound} failed our inflate, ${badZlib} rejected by node:zlib`);
process.exitCode = differ + badRound + badZlib > 0 ? 1 : 0;

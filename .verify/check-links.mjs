// Every relative link and every in-document anchor across the docs, resolved
// against the files and headings that actually exist. Restructuring a README
// moves a heading, and the links that pointed at it fail silently — which is
// exactly what this found when the roadmap left README.md.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, relative, sep } from 'node:path';

// The repo root, from this script's own location: a harness that hard-codes an
// absolute path only runs on the machine it was written on.
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT);

const files = [
  'README.md', 'README.es.md', 'CHANGELOG.md',
  ...readdirSync('docs').filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`),
];

// GitHub's own slug rule: lowercase, drop punctuation, spaces to hyphens.
// Emoji survive as percent-encoded bytes, so a heading's anchor changes when
// its emoji does — a trap worth catching rather than normalizing away.
const slug = (heading) => heading.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-');

const anchors = new Map();
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  anchors.set(file, new Set([...text.matchAll(/^#{1,6}\s+(.+)$/gm)].map((m) => slug(m[1]))));
}

// `[text](url)` appears in the docs as an illustration of markdown syntax, not
// as a link to anywhere. A placeholder is not a broken link.
const PLACEHOLDERS = new Set(['url', 'href', 'link', 'path']);

// What the repository contains, which is not the same question as what this
// disk contains.
//
// A file that exists locally and was never committed passes every check here
// and 404s for everyone who clones the repository. `llms.txt` did exactly
// that twice: listed in `package.json`'s `files`, linked from the docs index,
// present on the machine, and absent from both GitHub and the npm tarball.
// Existence was never the property worth checking.
//
// Not a git checkout — an extracted tarball, a CI step without history — and
// the question cannot be asked, so it is skipped rather than guessed at.
let tracked = null;
try {
  const listed = execFileSync('git', ['ls-files', '-z'], {
    cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
  });
  tracked = new Set(listed.split('\0').filter((entry) => entry.length > 0));
} catch {
  tracked = null;
}

let checked = 0;
const broken = [];
const untracked = new Set();

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const link = match[1];
    if (/^(https?:|mailto:|tel:)/.test(link)) continue;
    if (PLACEHOLDERS.has(link)) continue;
    checked++;

    if (link.startsWith('#')) {
      if (!anchors.get(file).has(link.slice(1))) broken.push(`${file} → ${link}`);
      continue;
    }

    const [path, anchor] = link.split('#');
    const target = resolve(dirname(file), path);
    if (!existsSync(target)) {
      broken.push(`${file} → ${link}`);
      continue;
    }
    const repoPath = relative(ROOT, target).split(sep).join('/');
    if (tracked !== null && !repoPath.startsWith('..')
      && statSync(target).isFile() && !tracked.has(repoPath)) {
      untracked.add(`${repoPath}   (linked from ${file})`);
    }
    if (anchor === undefined) continue;
    // The map is keyed by repo-relative path with forward slashes, which is
    // not what `resolve` produces on Windows. Without normalising, every
    // cross-file anchor was silently skipped there instead of checked.
    const known = anchors.get(relative(ROOT, target).split(sep).join('/'));
    // An anchor into a file the docs do not own cannot be checked here.
    if (known !== undefined && !known.has(anchor)) broken.push(`${file} → ${link} (anchor)`);
  }
}

console.log(`links: ${checked} checked, ${broken.length} broken, ${untracked.size} present but not committed`);
for (const entry of broken) console.log(`  broken      ${entry}`);
for (const entry of untracked) console.log(`  uncommitted ${entry}`);
if (tracked === null) console.log('  (not a git checkout — the committed/not check was skipped)');
process.exitCode = broken.length > 0 || untracked.size > 0 ? 1 : 0;

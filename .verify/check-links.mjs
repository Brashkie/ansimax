// Every relative link and every in-document anchor across the docs, resolved
// against the files and headings that actually exist. Restructuring a README
// moves a heading, and the links that pointed at it fail silently — which is
// exactly what this found when the roadmap left README.md.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, relative, sep } from 'node:path';

// The repo root, from this script's own location: a harness that hard-codes an
// absolute path only runs on the machine it was written on.
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT);

const files = [
  'README.md', 'README.es.md', 'CHANGELOG.md', 'llms.txt',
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

let checked = 0;
const broken = [];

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
    if (anchor === undefined) continue;
    // The map is keyed by repo-relative path with forward slashes, which is
    // not what `resolve` produces on Windows. Without normalising, every
    // cross-file anchor was silently skipped there instead of checked.
    const known = anchors.get(relative(ROOT, target).split(sep).join('/'));
    // An anchor into a file the docs do not own cannot be checked here.
    if (known !== undefined && !known.has(anchor)) broken.push(`${file} → ${link} (anchor)`);
  }
}

console.log(`links: ${checked} checked, ${broken.length} broken`);
for (const entry of broken) console.log(`  ${entry}`);
process.exitCode = broken.length > 0 ? 1 : 0;

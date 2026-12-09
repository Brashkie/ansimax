// Does the affine-gap dynamic program find the BEST alignment?
//
// For small inputs every subsequence match can be enumerated and scored from
// the rules directly. The scorer below shares no code with align.ts — it reads
// the weights off the documented definition — so an error in the recurrence
// cannot agree with it.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { alignScore, alignPositions } = require(join(ROOT, 'dist/index.js'));

const W = { match: 16, consecutive: 8, start: 8, boundary: 8, camel: 7, caseMatch: 2, gapOpen: -5, gapExtend: -1 };
const SEPS = new Set([' ', '-', '_', '/', '.', ':', '\\', ',', '\t', '(', '[', '{']);
const isUpper = (c) => c >= 65 && c <= 90;
const isLower = (c) => c >= 97 && c <= 122;
const isDigit = (c) => c >= 48 && c <= 57;

const positionBonus = (text, i) => {
  if (i === 0) return W.start;
  const prev = text.charCodeAt(i - 1), here = text.charCodeAt(i);
  if (SEPS.has(text[i - 1])) return W.boundary;
  if (isLower(prev) && isUpper(here)) return W.camel;
  if (!isDigit(prev) && isDigit(here)) return W.boundary;
  return 0;
};

/** Score one chosen set of landing positions, straight from the definition. */
const scoreChoice = (pattern, text, pos) => {
  let total = 0;
  for (let k = 0; k < pos.length; k++) {
    const j = pos[k];
    total += W.match + positionBonus(text, j);
    if (text[j] === pattern[k]) total += W.caseMatch;
    if (k > 0) {
      const gapLen = j - pos[k - 1] - 1;
      if (gapLen === 0) total += W.consecutive;
      else total += W.gapOpen + (gapLen - 1) * W.gapExtend;
    }
  }
  // Leading text before the first match is free (local alignment), and
  // trailing text after the last is free too.
  return total;
};

/** Every way the pattern can land in the text, in order. */
const choices = (pattern, text) => {
  const out = [];
  const walk = (k, from, acc) => {
    if (k === pattern.length) { out.push([...acc]); return; }
    for (let j = from; j < text.length; j++) {
      if (text[j].toLowerCase() === pattern[k].toLowerCase()) {
        acc.push(j);
        walk(k + 1, j + 1, acc);
        acc.pop();
      }
    }
  };
  walk(0, 0, []);
  return out;
};

let seed = 777;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const ALPHA = 'abcABC._- 12';

let checked = 0, wrongScore = 0, wrongPositions = 0;
const examples = [];

// Hand-picked shapes first, then random ones.
const cases = [
  ['cfg', 'config.json'], ['conf', 'config'], ['un', 'userName'],
  ['abc', 'xaxbxc'], ['ab', 'ab'], ['a', 'aaaa'], ['aa', 'aaa'],
  ['GET', 'GET /users'], ['GET', 'getUsers'], ['v2', 'api-v2.ts'],
];
for (let t = 0; t < 4000; t++) {
  const m = 1 + Math.floor(rnd() * 4);
  const n = m + Math.floor(rnd() * 8);
  let p = '', s = '';
  for (let i = 0; i < m; i++) p += ALPHA[Math.floor(rnd() * ALPHA.length)];
  for (let i = 0; i < n; i++) s += ALPHA[Math.floor(rnd() * ALPHA.length)];
  cases.push([p, s]);
}

for (const [pattern, text] of cases) {
  const all = choices(pattern, text);
  const got = alignScore(pattern, text);
  checked++;
  if (all.length === 0) {
    if (got.matched) { wrongScore++; examples.push({ pattern, text, why: 'claimed a match where none exists' }); }
    continue;
  }
  let best = -Infinity;
  for (const choice of all) best = Math.max(best, scoreChoice(pattern, text, choice));
  const want = best > 0 ? Math.round(best) : 0;
  if (got.score !== want) {
    wrongScore++;
    if (examples.length < 4) examples.push({ pattern, text, got: got.score, want });
  }
  // And the reported positions must be AN optimal choice, not merely a valid one.
  const pos = alignPositions(pattern, text);
  if (pos === null) {
    wrongPositions++;
  } else {
    const posScore = Math.round(scoreChoice(pattern, text, pos));
    if (posScore !== want) {
      wrongPositions++;
      if (examples.length < 8) examples.push({ pattern, text, positions: pos, posScore, want });
    }
  }
}

console.log(`alignment vs exhaustive enumeration: ${checked} cases`);
console.log(`  scores disagreeing:    ${wrongScore}`);
console.log(`  positions suboptimal:  ${wrongPositions}`);
for (const e of examples) console.log('   ', JSON.stringify(e));
process.exitCode = wrongScore + wrongPositions > 0 ? 1 : 0;

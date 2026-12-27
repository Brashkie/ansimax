/**
 * ansimax/qr/mask — choosing a mask, thirty-two modules at a time.
 *
 * The standard scores all eight masks and keeps the best, and the scoring was
 * most of what encoding cost: four rules reading every module, two of them
 * twice, for eight symbols of which seven are thrown away.
 *
 * Here a line of modules is a few 32-bit words, and every rule is arithmetic on
 * whole words. Two modules side by side are equal where `w ^ (w >> 1)` is zero;
 * a run of five is where four of those meet; a finder shape is an AND of
 * shifted copies. No rule looks at a single module, and none branches on one.
 *
 * Columns are the same thing on a second copy of the symbol, turned on its
 * side, so there is one scorer and it is told to run twice.
 *
 * @module
 * @since 1.14.0
 */

const PENALTY_RUN = 3;
const PENALTY_BLOCK = 3;
const PENALTY_FINDER = 40;
const PENALTY_BALANCE = 10;

/** How many bits are set. */
const popcount = (v: number): number => {
  let n = v - ((v >>> 1) & 0x55555555);
  n = (n & 0x33333333) + ((n >>> 2) & 0x33333333);
  return Math.imul((n + (n >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
};

type MaskFn = (x: number, y: number) => boolean;

/**
 * Every mask as words, for both ways of reading the symbol.
 *
 * All eight repeat every 12 modules along both axes, and a word starts at
 * position `32i`, which is one of three places in that period. So eight masks,
 * two directions, twelve lines and three phases are all the words there are.
 */
let TABLE: Int32Array | null = null;

const maskTable = (masks: readonly MaskFn[]): Int32Array => {
  if (TABLE !== null) return TABLE;
  const table = new Int32Array(2 * 8 * 12 * 3);
  let at = 0;
  for (let turned = 0; turned < 2; turned++) {
    for (const mask of masks) {
      for (let line = 0; line < 12; line++) {
        for (let phase = 0; phase < 3; phase++) {
          let word = 0;
          for (let b = 0; b < 32; b++) {
            const along = phase * 32 + b;
            if (turned === 0 ? mask(along, line) : mask(line, along)) word |= 1 << b;
          }
          table[at++] = word;
        }
      }
    }
  }
  TABLE = table;
  return table;
};

/** The symbol before masking, as words: as it reads, then turned on its side. */
const pack = (cells: Uint8Array, size: number, words: number): Int32Array => {
  const out = new Int32Array(2 * size * words);
  const turned = size * words;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (cells[y * size + x] === 0) continue;
      const row = y * words + (x >>> 5);
      const column = turned + x * words + (y >>> 5);
      out[row] = (out[row] as number) | (1 << (x & 31));
      out[column] = (out[column] as number) | (1 << (y & 31));
    }
  }
  return out;
};

/**
 * Finder shapes drawn larger than life: 2:2:6:2:2 and up.
 *
 * The rule is about proportions, not sizes. The middle has to be a dark run of
 * at least six, which is rare enough to look at one by one: `starts` marks
 * where they begin.
 */
const largeFinders = (
  bits: Int32Array, base: number, size: number, word: number, starts: number,
): number => {
  const dark = (i: number): boolean => (
    i >= 0 && i < size && (((bits[base + (i >>> 5)] as number) >>> (i & 31)) & 1) === 1
  );
  /** How far the run of `shade` from `i` goes in a direction, up to `most`. */
  const run = (i: number, way: number, shade: boolean, most: number): number => {
    let n = 0;
    while (n < most && dark(i + n * way) === shade) n++;
    return n;
  };
  let found = 0;
  for (let left = starts; left !== 0; left &= left - 1) {
    const from = word * 32 + (31 - Math.clz32(left & -left));
    const middle = run(from, 1, true, size);
    if (middle % 3 !== 0) continue;
    const n = middle / 3;
    const end = from + middle;
    if (run(from - 1, -1, false, n + 1) !== n || run(end, 1, false, n + 1) !== n) continue;
    if (run(from - n - 1, -1, true, n + 1) !== n || run(end + n, 1, true, n + 1) !== n) continue;
    // Past the edge is quiet zone, which is light for as far as anyone looks.
    const before = run(from - 2 * n - 1, -1, false, 4 * n);
    const after = run(end + 2 * n, 1, false, 4 * n);
    if (before >= 4 * n && after >= n) found++;
    if (after >= 4 * n && before >= n) found++;
  }
  return found;
};

/** Rules 1 and 3 for one line. */
const scoreLine = (bits: Int32Array, base: number, words: number, size: number): number => {
  let score = 0;
  let prev = 0;
  let cur = bits[base] as number;
  let fives = 0;       // the last word's runs of five, for a run crossing into this one
  const last = size - 1;
  for (let w = 0; w < words; w++) {
    const next = w + 1 < words ? bits[base + w + 1] as number : 0;
    const r1 = (cur >>> 1) | (next << 31);
    const r2 = (cur >>> 2) | (next << 30);
    const r3 = (cur >>> 3) | (next << 29);
    const r4 = (cur >>> 4) | (next << 28);
    const r5 = (cur >>> 5) | (next << 27);
    const r6 = (cur >>> 6) | (next << 26);
    const l1 = (cur << 1) | (prev >>> 31);

    // ── Rule 1 ──
    // A run of L ≥ 5 has L − 4 places where five equal modules start, and it
    // scores 3 + (L − 5): one for each of those places, and two for the run.
    let five = ~((cur ^ r1) | (cur ^ r2) | (cur ^ r3) | (cur ^ r4));
    // Places too close to the end to have five modules after them.
    const room = last - 3 - w * 32;
    if (room < 32) five &= room <= 0 ? 0 : (1 << room) - 1;
    if (five !== 0) {
      score += popcount(five) + (PENALTY_RUN - 1) * popcount(five & ~((five << 1) | (fives >>> 31)));
    }
    fives = five;

    // ── Rule 3 ──
    // Dark, light, three dark, light, dark — each exactly that long, so light
    // on both sides of it — and four light on at least one side.
    const shape = cur & ~r1 & r2 & r3 & r4 & ~r5 & r6 & ~l1 & ~((cur >>> 7) | (next << 25));
    if (shape !== 0) {
      const left = ~((cur << 2) | (prev >>> 30)) & ~((cur << 3) | (prev >>> 29))
        & ~((cur << 4) | (prev >>> 28));
      const right = ~((cur >>> 8) | (next << 24)) & ~((cur >>> 9) | (next << 23))
        & ~((cur >>> 10) | (next << 22));
      score += PENALTY_FINDER * (popcount(shape & left) + popcount(shape & right));
    }
    const long = cur & r1 & r2 & r3 & r4 & r5 & ~l1;
    if (long !== 0) score += PENALTY_FINDER * largeFinders(bits, base, size, w, long);

    prev = cur;
    cur = next;
  }
  return score;
};

/**
 * The four penalty rules for a packed symbol.
 *
 * `limit` cuts the work short and cannot change the answer: every rule only
 * adds, so a score that has reached the best so far has already lost.
 */
const score = (bits: Int32Array, size: number, words: number, limit: number): number => {
  let total = 0;

  // ── Rule 2: 2×2 blocks of one shade ──
  // First because it is the largest part of most scores, which puts a losing
  // mask over the limit soonest.
  const tail = size - 1 - (words - 1) * 32;
  const lastMask = tail >= 32 ? -1 : (1 << tail) - 1;
  for (let y = 0; y < size - 1; y++) {
    const row = y * words;
    for (let w = 0; w < words; w++) {
      const a = bits[row + w] as number;
      const b = bits[row + words + w] as number;
      const more = w + 1 < words;
      const a1 = (a >>> 1) | (more ? (bits[row + w + 1] as number) << 31 : 0);
      const b1 = (b >>> 1) | (more ? (bits[row + words + w + 1] as number) << 31 : 0);
      const same = ~((a ^ a1) | (b ^ b1) | (a ^ b));
      total += PENALTY_BLOCK * popcount(more ? same : same & lastMask);
    }
    if (total >= limit) return total;
  }

  // ── Rules 1 and 3, along the rows and then along the columns ──
  for (let line = 0; line < 2 * size; line++) {
    total += scoreLine(bits, line * words, words, size);
    if (total >= limit) return total;
  }

  // ── Rule 4: how far from half dark, in steps of 5% ──
  let dark = 0;
  for (let i = 0; i < size * words; i++) dark += popcount(bits[i] as number);
  const modules = size * size;
  return total + (Math.ceil(Math.abs(dark * 20 - modules * 10) / modules) - 1) * PENALTY_BALANCE;
};

/** One of the format modules a mask writes. */
export type PutModule = (x: number, y: number, dark: boolean) => void;

/**
 * Which of `candidates` scores lowest, the first one on a tie.
 *
 * `cells` is the symbol with its data placed and no mask on it. The symbol is
 * never masked to find out: each candidate is the packed one XORed with that
 * mask's words, away from the modules a mask leaves alone.
 */
export const chooseMask = (
  cells: Uint8Array,
  isFunction: Uint8Array,
  size: number,
  candidates: readonly number[],
  masks: readonly MaskFn[],
  format: (mask: number, put: PutModule) => void,
): number => {
  if (candidates.length === 1) return candidates[0] as number;
  const words = (size + 31) >>> 5;
  const table = maskTable(masks);
  const plain = pack(cells, size, words);
  const fixed = pack(isFunction, size, words);
  const turned = size * words;

  // A mask leaves alone the function modules and everything past the edge.
  const edge = (size & 31) === 0 ? -1 : (1 << (size & 31)) - 1;
  const open = fixed.map((word, i) => ~word & (i % words === words - 1 ? edge : -1));

  const trial = new Int32Array(plain.length);
  const put: PutModule = (x, y, dark) => {
    const row = y * words + (x >>> 5);
    const column = turned + x * words + (y >>> 5);
    const a = 1 << (x & 31);
    const b = 1 << (y & 31);
    trial[row] = dark ? (trial[row] as number) | a : (trial[row] as number) & ~a;
    trial[column] = dark ? (trial[column] as number) | b : (trial[column] as number) & ~b;
  };

  let best = candidates[0] as number;
  let lowest = Number.POSITIVE_INFINITY;
  for (const mask of candidates) {
    let at = 0;
    for (let way = 0; way < 2; way++) {
      const from = (way * 8 + mask) * 36;
      for (let line = 0; line < size; line++) {
        const pattern = from + (line % 12) * 3;
        for (let w = 0; w < words; w++, at++) {
          trial[at] = (plain[at] as number)
            ^ ((table[pattern + (w % 3)] as number) & (open[at] as number));
        }
      }
    }
    format(mask, put);
    const points = score(trial, size, words, lowest);
    if (points < lowest) {
      lowest = points;
      best = mask;
    }
  }
  return best;
};

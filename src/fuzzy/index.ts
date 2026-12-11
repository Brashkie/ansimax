// ─────────────────────────────────────────────
//  ansimax/fuzzy — Typo-tolerant matching & ranking (Phase 11)
//
//  v1.7.2 — Phase 11 begins. Approximate string matching via Myers'
//  bit-parallel Levenshtein algorithm. The classic DP edit-distance
//  matrix has a key property: adjacent cells differ by only {-1, 0, +1}.
//  Myers (1999) exploits that to pack an entire column into bit-vectors
//  (Pv/Mv for the vertical +1/-1 deltas, Ph/Mh for the horizontal ones)
//  and advance one text character per handful of AND/OR/shift ops.
//
//  Result: O(m·⌈n/w⌉) instead of O(m·n) — for a query of ≤ w characters
//  (w = 32 here, JS bitwise width) a whole match is one machine word of
//  work per candidate character. Fast enough to re-rank an autocomplete
//  list on every keystroke without blocking the event loop. Zero deps.
//
//  The search is end-free: the pattern may match any substring of the
//  candidate (first DP row = 0), so "confg" still finds "config file".
//  Patterns longer than 32 chars fall back to a classic banded DP that
//  returns the identical distance — just without the bit-parallel speedup.
// ─────────────────────────────────────────────

import { ALIGN_DEFAULTS, alignScore } from './align.js';
import type { AlignWeights } from './align.js';

/** The JS bitwise register width — the longest pattern the fast path packs. */
const BITS = 32;

/**
 * Minimum edit distance between `pattern` and the *best-matching substring*
 * of `text` (approximate string search, not whole-string Levenshtein). This
 * is the typo-tolerance primitive: `fuzzyDistance('confg', 'config file')`
 * is `1`, because "confg"→"config" is one insertion and the surrounding text
 * is free.
 *
 * Uses Myers' bit-parallel algorithm in one 32-bit register up to 32
 * characters and across two up to 64 (v1.10.3), with an equivalent O(m·n)
 * dynamic-programming fallback beyond that. All three return the same number;
 * which one runs is a question of cost.
 *
 * @since 1.7.2
 */
export const fuzzyDistance = (pattern: string, text: string): number => {
  const m = pattern.length;
  if (m === 0) return 0;          // empty pattern matches everywhere, 0 errors
  if (text.length === 0) return m; // nothing to match against → m insertions
  return _dispatch(pattern, text, _buildPeq(pattern));
};

// Myers' bit-parallel approximate search. Tracks the DP value D[m][j] for each
// text position j with the first row pinned to 0, and returns the minimum —
// the error count of the best occurrence ending anywhere in the text.
// Peq[c] = bitmask of pattern positions holding character c. Depends only on
// the pattern, so a repeated search (fuzzySearch over N candidates) builds it
// once instead of N times — see the loop in `fuzzySearch`.
/**
 * Pattern positions per character, as a bitmask.
 *
 * Keyed by character **code**, not by a one-character string. The inner loop
 * looks a character up once per text position, and `text[j]` allocates a
 * fresh one-character string every time — 200,000 of them for a 20,000-entry
 * search over ten-character words, each then hashed to probe a Map.
 */
interface Peq {
  /** Bitmask per ASCII code, indexed directly by the code — pattern bits 0-31. */
  ascii: Int32Array;
  /** Codes from 128 up: rare enough not to deserve 1,114,112 array slots. */
  wide: Map<number, number> | null;
  /**
   * The same two, for pattern positions 32-63.
   *
   * Only built for a pattern that needs them, so the common short-pattern
   * path allocates and touches exactly what it did before (v1.10.3).
   */
  asciiHi: Int32Array | null;
  wideHi: Map<number, number> | null;
}

const _buildPeq = (pattern: string): Peq => {
  const m = pattern.length;
  const ascii = new Int32Array(128);
  let wide: Map<number, number> | null = null;

  // The short-pattern loop is kept exactly as it was, with no high-word
  // branch in it. Measured: folding both cases into one loop cost 7% on a
  // 20,000-candidate search, because that branch runs once per pattern
  // character per candidate and almost every pattern is short.
  const low = Math.min(m, BITS);
  for (let i = 0; i < low; i++) {
    const code = pattern.charCodeAt(i);
    const bit = 1 << i;
    if (code < 128) ascii[code] = (ascii[code] as number) | bit;
    else {
      wide ??= new Map<number, number>();
      wide.set(code, (wide.get(code) ?? 0) | bit);
    }
  }
  if (m <= BITS) return { ascii, wide, asciiHi: null, wideHi: null };

  const asciiHi = new Int32Array(128);
  let wideHi: Map<number, number> | null = null;
  const high = Math.min(m, BITS * 2);
  for (let i = BITS; i < high; i++) {
    const code = pattern.charCodeAt(i);
    const bit = 1 << (i - BITS);
    if (code < 128) asciiHi[code] = (asciiHi[code] as number) | bit;
    else {
      wideHi ??= new Map<number, number>();
      wideHi.set(code, (wideHi.get(code) ?? 0) | bit);
    }
  }
  return { ascii, wide, asciiHi, wideHi };
};



/** What all three implementations look like from outside. */
type Matcher = (pattern: string, text: string, peq: Peq) => number;

/**
 * Pick the widest register the pattern fits in.
 *
 * One word up to 32 characters, two up to 64, and the table beyond that. The
 * three agree exactly — they are the same recurrence — so this is a choice of
 * cost, never of answer.
 *
 * It hands back the function rather than calling it, because the choice
 * depends only on the pattern: a search over twenty thousand candidates
 * decides once and then calls directly, instead of re-deciding and paying for
 * another call frame on every one of them.
 */
const _pickMatcher = (pattern: string): Matcher => {
  const m = pattern.length;
  if (m <= BITS) return _myers;
  if (m <= BITS * 2) return _myers64;
  return _searchDP as Matcher;
};

const _dispatch = (pattern: string, text: string, peq: Peq): number =>
  _pickMatcher(pattern)(pattern, text, peq);

const _myers = (pattern: string, text: string, peq: Peq): number => {
  const { ascii, wide } = peq;
  const m = pattern.length;
  const highBit = 1 << (m - 1);
  let pv = ~0;        // vertical positive deltas — all 1s initially
  let mv = 0;         // vertical negative deltas
  let score = m;      // D[m][0] = m
  let best = m;
  for (let j = 0; j < text.length; j++) {
    const code = text.charCodeAt(j);
    const eq = code < 128
      ? (ascii[code] as number)
      : (wide === null ? 0 : (wide.get(code) ?? 0));
    const xv = eq | mv;
    const xh = ((((eq & pv) + pv) ^ pv) | eq) >>> 0;
    let ph = (mv | ~(xh | pv)) >>> 0;
    let mh = (pv & xh) >>> 0;
    if (ph & highBit) score++;
    else if (mh & highBit) score--;
    // Shift the horizontal deltas up to feed the next column.
    ph = (ph << 1) >>> 0;
    mh = (mh << 1) >>> 0;
    pv = (mh | ~(xv | ph)) >>> 0;
    mv = (ph & xv) >>> 0;
    if (score < best) best = score;
  }
  return best;
};

/**
 * Myers over two 32-bit registers, for patterns of 33 to 64 characters.
 *
 * Every step of the recurrence is bitwise and so splits across two words for
 * nothing — except one, `(eq & pv) + pv`, which is an *addition*, and an
 * addition is the only place where the low word has something to say to the
 * high one. That carry is the whole difficulty, and JavaScript makes it easy
 * to get right: the sum of two 32-bit values is exact as a double, so testing
 * it against `0xFFFFFFFF` reads the carry out directly instead of
 * reconstructing it from the truncated result.
 *
 * Not `BigInt`: the register here is advanced tens of times per candidate and
 * millions of times per search, and a BigInt allocates on every operation.
 * Two numbers in two locals stay in registers.
 *
 * This removes a cliff rather than shaving a constant. A 33-character pattern
 * used to fall through to the O(m·n) table and cost about three times what a
 * 32-character one did; now it costs the same, and the cost stops tracking
 * the pattern's length up to 64.
 *
 * @since 1.10.3
 */
const _myers64 = (pattern: string, text: string, peq: Peq): number => {
  const { ascii, wide } = peq;
  const asciiHi = peq.asciiHi as Int32Array;
  const { wideHi } = peq;
  const m = pattern.length;
  // The pattern's last position is bit m-1, which for m > 32 lives in the
  // high word at m-1-32.
  const highBit = 1 << (m - BITS - 1);
  let pvLo = ~0;
  let pvHi = ~0;
  let mvLo = 0;
  let mvHi = 0;
  let score = m;
  let best = m;

  for (let j = 0; j < text.length; j++) {
    const code = text.charCodeAt(j);
    let eqLo: number;
    let eqHi: number;
    if (code < 128) {
      eqLo = ascii[code] as number;
      eqHi = asciiHi[code] as number;
    } else {
      eqLo = wide === null ? 0 : (wide.get(code) ?? 0);
      eqHi = wideHi === null ? 0 : (wideHi.get(code) ?? 0);
    }

    const xvLo = (eqLo | mvLo) >>> 0;
    const xvHi = (eqHi | mvHi) >>> 0;

    // (eq & pv) + pv, carried from the low word into the high one.
    const tLo = (eqLo & pvLo) >>> 0;
    const tHi = (eqHi & pvHi) >>> 0;
    const sumLo = tLo + (pvLo >>> 0);
    const carry = sumLo > 0xffffffff ? 1 : 0;
    const xhLo = (((sumLo >>> 0) ^ pvLo) | eqLo) >>> 0;
    const xhHi = ((((tHi + (pvHi >>> 0) + carry) >>> 0) ^ pvHi) | eqHi) >>> 0;

    let phLo = (mvLo | ~(xhLo | pvLo)) >>> 0;
    let phHi = (mvHi | ~(xhHi | pvHi)) >>> 0;
    let mhLo = (pvLo & xhLo) >>> 0;
    let mhHi = (pvHi & xhHi) >>> 0;

    if (phHi & highBit) score++;
    else if (mhHi & highBit) score--;

    // Shift both deltas up one position, the low word's top bit crossing into
    // the high word.
    phHi = ((phHi << 1) | (phLo >>> 31)) >>> 0;
    phLo = (phLo << 1) >>> 0;
    mhHi = ((mhHi << 1) | (mhLo >>> 31)) >>> 0;
    mhLo = (mhLo << 1) >>> 0;

    pvLo = (mhLo | ~(xvLo | phLo)) >>> 0;
    pvHi = (mhHi | ~(xvHi | phHi)) >>> 0;
    mvLo = (phLo & xvLo) >>> 0;
    mvHi = (phHi & xvHi) >>> 0;

    if (score < best) best = score;
  }
  return best;
};

// Classic approximate-search DP for patterns longer than the register width.
// First row all-zero (end-free start); answer is the min of the last row.
const _searchDP = (pattern: string, text: string): number => {
  const m = pattern.length;
  const n = text.length;
  let prev = new Array<number>(m + 1);
  let curr = new Array<number>(m + 1);
  for (let i = 0; i <= m; i++) prev[i] = i;
  let best = m;
  for (let j = 1; j <= n; j++) {
    curr[0] = 0; // starting a match at column j is free
    for (let i = 1; i <= m; i++) {
      const cost = pattern[i - 1] === text[j - 1] ? 0 : 1;
      curr[i] = Math.min(
        (prev[i] as number) + 1,       // deletion from text
        (curr[i - 1] as number) + 1,   // insertion into text
        (prev[i - 1] as number) + cost, // match / substitution
      );
    }
    if ((curr[m] as number) < best) best = curr[m] as number;
    [prev, curr] = [curr, prev];
  }
  return best;
};

/** Options shared by {@link fuzzyMatch}, {@link fuzzyScore} and {@link fuzzySearch}. */
export interface FuzzyOptions {
  /** Maximum edit distance that still counts as a match. Default `2`. */
  maxErrors?: number;
  /** Compare case-sensitively. Default `false` (case-insensitive). */
  caseSensitive?: boolean;
}

const _norm = (s: string, caseSensitive: boolean): string =>
  caseSensitive ? s : s.toLowerCase();

/**
 * Whether `pattern` matches `text` within `maxErrors` edits (default 2),
 * tolerating typos, transposed-as-two-edits, and missing/extra characters.
 *
 * @since 1.7.2
 */
export const fuzzyMatch = (
  pattern: string,
  text: string,
  opts: FuzzyOptions = {},
): boolean => {
  const caseSensitive = opts.caseSensitive === true;
  const max = opts.maxErrors ?? 2;
  return fuzzyDistance(_norm(pattern, caseSensitive), _norm(text, caseSensitive)) <= max;
};

/**
 * A `[0, 1]` relevance score: `1` is an exact substring hit, falling toward
 * `0` as edits accumulate. Returns `0` once the distance exceeds `maxErrors`,
 * so non-matches sort to the bottom. An empty pattern scores `1`.
 *
 * @since 1.7.2
 */
export const fuzzyScore = (
  pattern: string,
  text: string,
  opts: FuzzyOptions = {},
): number => {
  const caseSensitive = opts.caseSensitive === true;
  const p = _norm(pattern, caseSensitive);
  if (p.length === 0) return 1;
  const max = opts.maxErrors ?? 2;
  const d = fuzzyDistance(p, _norm(text, caseSensitive));
  if (d > max) return 0;
  return 1 - d / p.length;
};


// ─────────────────────────────────────────────
//  Character prefilter (v1.10.0)
//
//  A necessary condition for an occurrence within k errors: every pattern
//  position whose character is absent from the candidate costs at least one
//  error. Summing those gives a lower bound, so a candidate exceeding k can be
//  rejected without running Myers at all.
//
//  The roadmap planned a trie + Levenshtein automaton here, but that cannot
//  work: this is an END-FREE search (see _searchDP, where `curr[0] = 0` makes
//  starting a match at any position free), so the pattern is sought INSIDE the
//  candidate and any subtree may still hold an occurrence further along — a
//  prefix's minimum never licenses pruning it. A prefilter does work, because
//  it reasons about the candidate as a whole rather than about prefixes.
//
//  Characters are hashed into 64 buckets. Collisions only make the filter
//  miss a rejection, never cause a wrong one, so the result is always exact.
// ─────────────────────────────────────────────

const PREFILTER_BUCKETS = 64;
/** Candidates probed before deciding whether the filter earns its keep. */
const PREFILTER_PROBE = 256;
/** Below this rejection rate the filter costs more than it saves. */
const PREFILTER_MIN_RATE = 0.1;

const _bucket = (code: number): number => code & (PREFILTER_BUCKETS - 1);

/** Pattern positions per bucket, as a compact list of the buckets in use. */
const _patternBuckets = (pattern: string): [number, number][] => {
  const counts = new Uint8Array(PREFILTER_BUCKETS);
  for (let i = 0; i < pattern.length; i++) {
    const b = _bucket(pattern.charCodeAt(i));
    // Saturate rather than wrap: the bound only has to be valid, not exact.
    if ((counts[b] as number) < 255) counts[b] = (counts[b] as number) + 1;
  }
  const used: [number, number][] = [];
  for (let b = 0; b < PREFILTER_BUCKETS; b++) {
    const c = counts[b] as number;
    if (c > 0) used.push([b, c]);
  }
  return used;
};

/** True when the candidate provably cannot match within `max` errors. */
const _prefilterRejects = (used: [number, number][], text: string, max: number): boolean => {
  let lo = 0;
  let hi = 0;
  for (let i = 0; i < text.length; i++) {
    const b = _bucket(text.charCodeAt(i));
    if (b < 32) lo |= 1 << b;
    else hi |= 1 << (b - 32);
  }
  let missing = 0;
  for (let i = 0; i < used.length; i++) {
    const entry = used[i] as [number, number];
    const b = entry[0];
    const present = b < 32 ? (lo >>> b) & 1 : (hi >>> (b - 32)) & 1;
    if (present === 0) {
      missing += entry[1];
      if (missing > max) return true;
    }
  }
  return false;
};

/** A ranked hit from {@link fuzzySearch}. @since 1.7.2 */
export interface FuzzyResult<T> {
  /** The original candidate. */
  value: T;
  /** Edit distance of the best-matching substring. */
  distance: number;
  /** Normalized `[0, 1]` relevance (see {@link fuzzyScore}). */
  score: number;
  /** The candidate's index in the input array. */
  index: number;
  /**
   * Alignment points, when {@link FuzzySearchOptions.rank} asked for them.
   * Higher is a better-aligned match. Absent otherwise.
   *
   * @since 1.11.0
   */
  alignment?: number;
}

/** Options for {@link fuzzySearch}, extending {@link FuzzyOptions}. */
export interface FuzzySearchOptions<T> extends FuzzyOptions {
  /** Return at most this many hits. Default: all matches. */
  limit?: number;
  /** Extract the searchable string from a non-string candidate. */
  key?: (item: T) => string;
  /**
   * Order the hits by how the pattern *lines up* rather than by edit distance
   * alone. Default `false`.
   *
   * Edit distance cannot see an abbreviation: `cfg` is distance 0 from
   * `config.json`, from `.eslintrc.cfg` and from `scaffolding.ts` alike, so
   * the order is whatever the array happened to be. With this on, the hits are
   * ranked by {@link alignScore} — consecutive characters, word starts,
   * separators and camelCase humps all count — and `config.json` leads.
   *
   * The *filtering* is unchanged either way: a candidate is kept when its edit
   * distance is within `maxErrors`, so typo tolerance is not traded for this.
   * Only the order changes, and each hit's `alignment` is filled in.
   *
   * @since 1.11.0
   */
  rank?: boolean | AlignWeights;
}

/**
 * Rank `candidates` by how well they fuzzy-match `pattern`, keeping only those
 * within `maxErrors` edits. Ties break by shorter candidate, then by original
 * order (a stable sort), so the tightest, most specific hit leads.
 *
 * @example
 * ```js
 * import { fuzzySearch } from 'ansimax';
 *
 * const cmds = ['commit', 'config', 'checkout', 'clone', 'clean'];
 * fuzzySearch('comit', cmds).map((r) => r.value);  // ['commit'] — one typo
 * fuzzySearch('confi', cmds).map((r) => r.value);  // ['config'] — substring
 * ```
 *
 * @since 1.7.2
 */
export const fuzzySearch = <T>(
  pattern: string,
  candidates: readonly T[],
  opts: FuzzySearchOptions<T> = {},
): FuzzyResult<T>[] => {
  const caseSensitive = opts.caseSensitive === true;
  const max = opts.maxErrors ?? 2;
  const key = opts.key;
  const p = _norm(pattern, caseSensitive);

  // v1.9.5: the pattern's bitmask table is built once here rather than inside
  // every _myers call — it depends only on the pattern, so scanning 20,000
  // candidates was rebuilding the identical Map 20,000 times.
  const peq = _buildPeq(p);
  // v1.10.3: the algorithm depends only on the pattern, so it is chosen here
  // and called directly below rather than re-decided per candidate.
  const matcher = _pickMatcher(p);
  // `null` when ranking is off, so the hot loop tests one reference rather
  // than re-deciding the option's shape per candidate.
  // `ALIGN_DEFAULTS` rather than `{}`: `alignScore` merges any other object
  // into the defaults, which would allocate one merged object per candidate —
  // twenty thousand of them for a search this size.
  const ranking: AlignWeights | null = opts.rank === true
    ? ALIGN_DEFAULTS
    : (opts.rank !== undefined && opts.rank !== false ? opts.rank : null);

  // v1.10.0 prefilter. It is pure overhead when every candidate shares the
  // pattern's characters, so it watches its own rejection rate over the first
  // PREFILTER_PROBE candidates and switches itself off if it isn't paying.
  const patternBuckets = _patternBuckets(p);
  let filterOn = p.length > 0 && max < p.length;
  let probed = 0;
  let rejected = 0;

  // Candidate length is carried alongside each hit because the comparator
  // below needs it: deriving it there re-ran `key(value)` on every single
  // comparison, i.e. O(n log n) times instead of once per candidate.
  // Measured and rejected: folding A-Z at the point of comparison instead of
  // lowercasing each candidate. It looks like it should save 20,000 string
  // allocations per search, but V8's `toLowerCase` returns the original
  // string when nothing changes, so an already-lowercase candidate list was
  // never allocating. The extra scan to find out whether a candidate needed
  // real case mapping, plus a branch per character in the prefilter, cost
  // 27% on the case where the prefilter rejects nearly everything.
  const hits: FuzzyResult<T>[] = [];
  const lengths: number[] = [];
  for (let index = 0; index < candidates.length; index++) {
    const value = candidates[index] as T;
    const raw = key ? key(value) : String(value);
    const text = _norm(raw, caseSensitive);

    if (filterOn) {
      const skip = _prefilterRejects(patternBuckets, text, max);
      probed++;
      if (skip) rejected++;
      if (probed === PREFILTER_PROBE && rejected / probed < PREFILTER_MIN_RATE) filterOn = false;
      if (skip) continue;
    }

    const distance = p.length === 0
      ? 0
      : text.length === 0 ? p.length : matcher(p, text, peq);
    if (distance > max) continue;
    const score = p.length === 0 ? 1 : 1 - distance / p.length;
    lengths.push(raw.length);
    if (ranking === null) hits.push({ value, distance, score, index });
    else {
      // Scored on the RAW candidate, not the case-folded one: the case bonus
      // is the whole reason `GET` prefers `GET /users` to `getUsers`, and
      // folding first would throw that away before it could be read.
      hits.push({
        value, distance, score, index,
        alignment: alignScore(pattern, raw, ranking).score,
      });
    }
  }

  // Sort an index permutation so each hit keeps its precomputed length.
  const order = hits.map((_, i) => i);
  order.sort((ia, ib) => {
    const a = hits[ia] as FuzzyResult<T>;
    const b = hits[ib] as FuzzyResult<T>;
    if (ranking !== null) {
      // Alignment first. A candidate matched only by way of a typo aligns
      // worse than one matched exactly, so the distance ordering survives
      // where it matters without being consulted first.
      const aa = a.alignment as number;
      const ab = b.alignment as number;
      if (aa !== ab) return ab - aa;
    }
    if (a.distance !== b.distance) return a.distance - b.distance;
    const la = lengths[ia] as number;
    const lb = lengths[ib] as number;
    if (la !== lb) return la - lb;
    return a.index - b.index;
  });

  const sorted = order.map((i) => hits[i] as FuzzyResult<T>);
  return opts.limit !== undefined ? sorted.slice(0, Math.max(0, opts.limit)) : sorted;
};

// ─────────────────────────────────────────────
//  v1.11.0 — Phase 11: ranking by alignment (see ./align.ts)
// ─────────────────────────────────────────────
export { ALIGN_DEFAULTS, alignScore, alignPositions } from './align.js';
export type { AlignWeights, AlignResult } from './align.js';

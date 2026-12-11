/**
 * ansimax/fuzzy/align — ranking a match by how it lines up, Phase 11.
 *
 * The Myers matcher (v1.7.2) answers "is the pattern in this candidate, within
 * k typos". That is the right question for tolerating a slip of the finger,
 * and it is the wrong question for ranking, because **edit distance cannot see
 * an abbreviation**.
 *
 * Type `cfg` against a list of config files and every candidate containing
 * those three letters ties at distance 0, so the order is whatever the array
 * happened to be:
 *
 * ```
 *   cfg  →  config.json        the one that was meant
 *           .eslintrc.cfg      also distance 0
 *           scaffolding.ts     c…f…g, also distance 0
 * ```
 *
 * What distinguishes them is not *whether* the letters occur but *where*:
 * consecutively, at the start of a word, after a separator, at a camelCase
 * hump. That is an alignment problem, and the algorithm for it is sequence
 * alignment with an **affine gap penalty** — Gotoh's refinement of
 * Smith–Waterman, which charges more to open a gap than to extend one. It is
 * the same shape of dynamic program as the edit distance next door, scored to
 * a different question.
 *
 * Two rows of the matrix are enough, because the score only needs the best
 * alignment's value, not its path — so this is `O(n·m)` time in `O(n)` space,
 * over the candidate, with no allocation per call beyond two reused rows.
 *
 * This does not replace the Myers matcher, it ranks what the matcher accepted:
 * `fuzzySearch` filters by edit distance (typo tolerance) and orders by
 * alignment (intent). A pattern that is a clean abbreviation wins; a pattern
 * that only matches by way of a typo still matches, and sorts below.
 *
 * @module
 * @since 1.11.0
 */

/** How an alignment is scored. Every field is a number of points. @since 1.11.0 */
export interface AlignWeights {
  /** A character that matches. Default `16`. */
  match?: number;
  /**
   * Extra for a match directly after another match. Default `8`.
   *
   * This is what makes `conf` beat `c…o…n…f`: a run of adjacent characters is
   * worth more than the same characters scattered, which is the single
   * strongest signal of intent in a short query.
   */
  consecutive?: number;
  /** Extra at the very start of the candidate. Default `8`. */
  start?: number;
  /** Extra after a separator — space, `-`, `_`, `/`, `.`, `:`. Default `8`. */
  boundary?: number;
  /** Extra at a camelCase hump, a lowercase followed by an uppercase. Default `7`. */
  camel?: number;
  /** Extra where the candidate's own case matches the pattern's. Default `2`. */
  caseMatch?: number;
  /** Charged once for each run of skipped characters. Default `-5`. */
  gapOpen?: number;
  /** Charged for each skipped character after the first of a run. Default `-1`. */
  gapExtend?: number;
}

/**
 * The default alignment weights, frozen.
 *
 * Exported for two reasons: a caller tuning one weight can see what the others
 * are and spread from here, and passing this object itself lets
 * {@link alignScore} skip merging — which is what `fuzzySearch({ rank: true })`
 * does rather than allocating a merged object per candidate.
 *
 * @example
 * ```js
 * import { ALIGN_DEFAULTS, alignScore } from 'ansimax';
 *
 * ALIGN_DEFAULTS.camel;   // 7
 * alignScore('un', 'userName', { ...ALIGN_DEFAULTS, camel: 40 }).score;   // 75
 * ```
 *
 * @since 1.11.2
 */
export const ALIGN_DEFAULTS: Required<AlignWeights> = Object.freeze({
  match: 16,
  consecutive: 8,
  start: 8,
  boundary: 8,
  camel: 7,
  caseMatch: 2,
  gapOpen: -5,
  gapExtend: -1,
});

/**
 * Fill in the weights a caller left out.
 *
 * Not `{ ...ALIGN_DEFAULTS, ...weights }`, for a reason that was measured
 * rather than guessed: spreading a FROZEN object costs 85 ns against 19 ns
 * for an ordinary one, and the defaults are frozen because a public mutable
 * constant is one careless `ALIGN_DEFAULTS.camel = 40` away from changing
 * every ranking in the process. Reading the eight fields explicitly keeps the
 * freeze and skips the slow path — and the identity check above it means a
 * call that passes no weights at all does neither.
 */
const mergeWeights = (weights: AlignWeights): Required<AlignWeights> => {
  if (weights === ALIGN_DEFAULTS) return ALIGN_DEFAULTS;
  return {
    match: weights.match ?? ALIGN_DEFAULTS.match,
    consecutive: weights.consecutive ?? ALIGN_DEFAULTS.consecutive,
    start: weights.start ?? ALIGN_DEFAULTS.start,
    boundary: weights.boundary ?? ALIGN_DEFAULTS.boundary,
    camel: weights.camel ?? ALIGN_DEFAULTS.camel,
    caseMatch: weights.caseMatch ?? ALIGN_DEFAULTS.caseMatch,
    gapOpen: weights.gapOpen ?? ALIGN_DEFAULTS.gapOpen,
    gapExtend: weights.gapExtend ?? ALIGN_DEFAULTS.gapExtend,
  };
};

/** The result of aligning a pattern against a candidate. @since 1.11.0 */
export interface AlignResult {
  /** Raw points. Higher is a better match; `0` when the pattern is absent. */
  score: number;
  /** `[0, 1]`, the score over the best a pattern of this length could reach. */
  normalized: number;
  /** Whether every character of the pattern was found, in order. */
  matched: boolean;
}

const SEPARATORS = new Set([' ', '-', '_', '/', '.', ':', '\\', ',', '\t', '(', '[', '{']);

// Every separator is ASCII, so membership is a table lookup on the code rather
// than a `Set.has` on a freshly allocated one-character string. Derived from
// the set above so there is still one list, not two.
const SEPARATOR_CODES = new Uint8Array(128);
for (const sep of SEPARATORS) SEPARATOR_CODES[sep.charCodeAt(0)] = 1;

const isUpper = (code: number): boolean => code >= 65 && code <= 90;
const isLower = (code: number): boolean => code >= 97 && code <= 122;
const isDigit = (code: number): boolean => code >= 48 && code <= 57;
const isSeparator = (code: number): boolean => code < 128 && SEPARATOR_CODES[code] === 1;

/**
 * The bonus a candidate position carries regardless of what matches there.
 *
 * Position, not content: the first letter of a word is a better place for a
 * query's letter to land than the middle of one, whatever the letter is. A
 * digit following a letter counts as a boundary too, because `utf8` and `v2`
 * are read as two parts.
 */
const positionBonus = (
  prev: number,
  here: number,
  w: Required<AlignWeights>,
): number => {
  // Position 0 is not handled here: it has no preceding character to read,
  // and `prepareBonus` answers it directly. One place decides it.
  if (isSeparator(prev)) return w.boundary;
  if (isLower(prev) && isUpper(here)) return w.camel;
  if (!isDigit(prev) && isDigit(here)) return w.boundary;
  return 0;
};

// Case folding, as a NUMBER rather than a string.
//
// Comparing two characters used to mean folding both to lowercase strings and
// comparing those, which allocates two one-character strings per comparison —
// and the comparison happens once per cell of the matrix. The same allocation
// per inner-loop step that cost `fuzzySearch` 1.65x in v1.10.1, in a different
// function.
//
// A number can stand in for the folded string only if two characters get the
// same number exactly when their folded strings are equal. ASCII is easy. The
// case that makes it subtle is the handful of characters whose lowercase is
// *longer* than one unit — U+0130 LATIN CAPITAL I WITH DOT folds to `i` plus a
// combining dot — and the one that would break a naive version is U+212A
// KELVIN SIGN, which folds to plain ASCII `k` and must therefore collide with
// `k` on purpose. So: a fold that is one unit long is represented by that
// unit's code, which makes the Kelvin sign and `k` agree as they should, and a
// fold that is longer is interned to an id above the code-point range, where
// it can collide with nothing else. The map holds only multi-unit folds, of
// which Unicode has a few dozen.
const MULTI_FOLD = new Map<string, number>();
let nextFoldId = 0x110000;

const foldCode = (code: number): number => {
  if (isUpper(code)) return code + 32;
  if (code < 128) return code;
  const folded = String.fromCharCode(code).toLowerCase();
  if (folded.length === 1) return folded.charCodeAt(0);
  let id = MULTI_FOLD.get(folded);
  if (id === undefined) {
    id = nextFoldId++;
    MULTI_FOLD.set(folded, id);
  }
  return id;
};

// Gotoh's formulation needs two matrices, not one: `M` is the best alignment
// whose last step was a MATCH, `G` the best whose last step was a gap. One
// combined matrix cannot tell them apart, and telling them apart is the whole
// mechanism — a gap costs `gapOpen` when it follows a match and `gapExtend`
// when it follows a gap, and the consecutive bonus is payable exactly when the
// previous step was a match.
//
// Rows are reused and grown on demand: a search over twenty thousand
// candidates calls this twenty thousand times, and allocating four arrays per
// call was the whole cost of the first version.
let M_ROW = new Float64Array(256);
let M_PREV = new Float64Array(256);
let G_ROW = new Float64Array(256);
let G_PREV = new Float64Array(256);

const ensureRows = (size: number): void => {
  if (M_ROW.length >= size) return;
  let capacity = M_ROW.length;
  while (capacity < size) capacity *= 2;
  M_ROW = new Float64Array(capacity);
  M_PREV = new Float64Array(capacity);
  G_ROW = new Float64Array(capacity);
  G_PREV = new Float64Array(capacity);
};

// What a candidate contributes to the recurrence depends only on the
// CANDIDATE — the folded code at each position, the raw code for the
// case-match bonus, and the position bonus, which reads the character before
// it and nothing about the pattern. Computed inside the matrix they are
// recomputed `m` times each; computed once they are `O(n)` work ahead of
// `O(n·m)`. On the benchmark's pool that is three string allocations per cell
// turned into three typed-array reads.
let TEXT_FOLD = new Int32Array(256);
let TEXT_RAW = new Int32Array(256);
let TEXT_BONUS = new Float64Array(256);

let PAT_FOLD = new Int32Array(64);
let PAT_RAW = new Int32Array(64);

const ensureText = (size: number): void => {
  if (TEXT_FOLD.length >= size) return;
  let capacity = TEXT_FOLD.length;
  while (capacity < size) capacity *= 2;
  TEXT_FOLD = new Int32Array(capacity);
  TEXT_RAW = new Int32Array(capacity);
  TEXT_BONUS = new Float64Array(capacity);
};

const ensurePattern = (size: number): void => {
  if (PAT_FOLD.length >= size) return;
  let capacity = PAT_FOLD.length;
  while (capacity < size) capacity *= 2;
  PAT_FOLD = new Int32Array(capacity);
  PAT_RAW = new Int32Array(capacity);
};

/**
 * Fill `TEXT_FOLD` and `TEXT_RAW` for one candidate.
 *
 * Separate from the bonus because the codes are needed for the whole
 * candidate — the scan that rejects a candidate outright reads every position
 * — while the bonus is only ever read inside the trimmed window. Computing
 * both together made a *rejected* candidate pay for a bonus nothing would
 * look at, which measured slower than the version this replaced.
 */
/**
 * How many of the pattern's characters occur in order, and where the first one
 * landed. Stores nothing.
 *
 * Most candidates a search looks at do not contain the pattern at all, and for
 * those this is the entire cost of the call — so it writes no arrays, which a
 * version that folded and stored in one pass was measurably slower for. It
 * returns the first match position as well, because that is `lo`, and finding
 * it again afterwards would be a third walk.
 */
let scanStart = 0;

const scanInOrder = (text: string, pattern: string, n: number, m: number): number => {
  let p = 0;
  scanStart = 0;
  // The pattern character is folded when it ADVANCES, not per position of the
  // candidate — at most `m` folds for the whole scan instead of `n`. It also
  // means a rejected candidate never touches the prepared pattern arrays, so
  // nothing is set up for a call that is about to return.
  let pc = foldCode(pattern.charCodeAt(0));
  for (let i = 0; i < n; i++) {
    if (foldCode(text.charCodeAt(i)) === pc) {
      if (p === 0) scanStart = i;
      p++;
      if (p === m) return p;
      pc = foldCode(pattern.charCodeAt(p));
    }
  }
  return p;
};

/**
 * Fill `TEXT_FOLD` and `TEXT_RAW` over `[from, n)`.
 *
 * `from` is the first position the pattern's first character occurs at, and
 * nothing left of it can be part of an alignment — not the trim, which only
 * ever looks right of it, and not the matrix, whose window starts there.
 */
const prepareCodes = (text: string, n: number, from: number): void => {
  ensureText(n);
  // One position of left context, because the position bonus at `from` asks
  // what precedes it. Leaving it out read whichever candidate filled that
  // slot last, which scored an interior match as though it began the string
  // — caught by the equivalence run, not by the suite.
  const start = from > 0 ? from - 1 : 0;
  for (let i = start; i < n; i++) {
    const code = text.charCodeAt(i);
    TEXT_RAW[i] = code;
    TEXT_FOLD[i] = foldCode(code);
  }
};

/** Fill `TEXT_BONUS` over `[from, to]`, which is the window the matrix reads. */
const prepareBonus = (from: number, to: number, w: Required<AlignWeights>): void => {
  for (let i = from; i <= to; i++) {
    TEXT_BONUS[i] = i === 0
      ? w.start
      : positionBonus(TEXT_RAW[i - 1] as number, TEXT_RAW[i] as number, w);
  }
};

// A search ranks twenty thousand candidates against ONE pattern, so folding
// the pattern per candidate is twenty thousand times the work it needs to be.
// Strings compare by value, so this hits whether or not the caller reuses the
// same reference.
let LAST_PATTERN: string | null = null;

/** Fill `PAT_FOLD` and `PAT_RAW` for one pattern, unless it is the last one. */
const preparePattern = (pattern: string, m: number): void => {
  if (pattern === LAST_PATTERN) return;
  ensurePattern(m);
  for (let i = 0; i < m; i++) {
    const code = pattern.charCodeAt(i);
    PAT_RAW[i] = code;
    PAT_FOLD[i] = foldCode(code);
  }
  LAST_PATTERN = pattern;
};

const NEG = Number.NEGATIVE_INFINITY;

/**
 * Score how well `pattern` lines up inside `text`.
 *
 * Case-insensitive by default, with a small bonus where the case agrees — so
 * `GET` prefers `GET /users` over `getUsers` without rejecting either.
 *
 * @example
 * ```js
 * import { alignScore } from 'ansimax';
 *
 * alignScore('cfg', 'config.json').score;      // 51
 * alignScore('cfg', 'scaffolding.ts').score;   // 39
 * alignScore('cfg', 'nothing here').matched;   // false
 *
 * // Consecutive beats scattered, which is most of the signal in a short
 * // query — and a candidate that does not contain the pattern in order at
 * // all does not match, however many of its letters appear:
 * alignScore('conf', 'config').score;          // 104
 * alignScore('conf', 'cold-front').matched;    // false  — no f after the n
 * ```
 *
 * @since 1.11.0
 */
export const alignScore = (
  pattern: string,
  text: string,
  weights: AlignWeights = ALIGN_DEFAULTS,
): AlignResult => {
  if (typeof pattern !== 'string' || typeof text !== 'string') {
    return { score: 0, normalized: 0, matched: false };
  }
  const w = mergeWeights(weights);
  const m = pattern.length;
  const n = text.length;
  if (m === 0) return { score: 0, normalized: 1, matched: true };
  if (n === 0 || m > n) return { score: 0, normalized: 0, matched: false };

  // A pattern whose characters are not all present, in order, has no
  // alignment — and checking that first is what keeps the matrix off the
  // common case of a query that simply does not apply.
  if (scanInOrder(text, pattern, n, m) < m) {
    return { score: 0, normalized: 0, matched: false };
  }
  preparePattern(pattern, m);
  prepareCodes(text, n, scanStart);

  // Trim the matrix to the only region that can hold the alignment: it cannot
  // start before the first occurrence of the pattern's first character, and
  // it cannot end after the last occurrence of its last. On a long candidate
  // with the match clustered — a path, a module name — that is most of the
  // columns, and the cost of finding out is two linear scans.
  const lastChar = PAT_FOLD[m - 1] as number;
  const lo = scanStart;
  let hi = n - 1;
  while (hi > lo && TEXT_FOLD[hi] !== lastChar) hi--;
  // The position bonus reads the character *before* a match, so the window
  // keeps one column of context on its left — and `lo` is passed along rather
  // than slicing, because a slice would allocate and would renumber the
  // positions the bonus depends on.
  const span = hi - lo + 1;

  prepareBonus(lo, hi, w);
  ensureRows(span + 1);
  let mRow = M_ROW;
  let mPrev = M_PREV;
  let gRow = G_ROW;
  let gPrev = G_PREV;

  // Row 0. No pattern character has matched yet, so `M` is impossible
  // everywhere; `G` is zero, which says that skipping any amount of leading
  // text is free. That is what makes this a *local* alignment — the pattern
  // may begin anywhere in the candidate.
  for (let j = 0; j <= span; j++) { mPrev[j] = NEG; gPrev[j] = 0; }

  let highest = NEG;
  for (let i = 1; i <= m; i++) {
    const pc = PAT_FOLD[i - 1] as number;
    const pRaw = PAT_RAW[i - 1] as number;
    mRow[0] = NEG;
    gRow[0] = NEG;
    for (let j = 1; j <= span; j++) {
      // `j` indexes the window; `at` is the position in the whole candidate,
      // which is what the position bonus was computed against.
      const at = lo + j - 1;
      let matchHere = NEG;
      if (TEXT_FOLD[at] === pc) {
        let points = w.match + (TEXT_BONUS[at] as number);
        if (TEXT_RAW[at] === pRaw) points += w.caseMatch;
        // Coming from a match on the diagonal means these two characters are
        // adjacent in both strings, which is what earns the bonus. Coming
        // from a gap means they are not.
        const fromMatch = mPrev[j - 1] as number;
        const fromGap = gPrev[j - 1] as number;
        const viaMatch = fromMatch > NEG ? fromMatch + points + w.consecutive : NEG;
        const viaGap = fromGap > NEG ? fromGap + points : NEG;
        // Not `Math.max`: a caller may pass a non-finite weight, and
        // `Math.max(NaN, x)` is NaN while the ternary yields `x`. The same
        // trade this project got wrong once already, in the ETA meter.
        // biome-ignore lint/complexity/useMathMinMax: Math.max(NaN, x) is NaN; the ternary is not
        matchHere = viaMatch > viaGap ? viaMatch : viaGap;
      }
      mRow[j] = matchHere;
      // A gap in the candidate: skip this character, opening or extending.
      const open = (mRow[j - 1] as number) + w.gapOpen;
      const extend = (gRow[j - 1] as number) + w.gapExtend;
      // biome-ignore lint/complexity/useMathMinMax: Math.max(NaN, x) is NaN; the ternary is not
      gRow[j] = open > extend ? open : extend;
      // The alignment has to END on a match — trailing text is not part of it
      // and must not be charged for — so only `M` is read on the last row.
      if (i === m && matchHere > highest) highest = matchHere;
    }
    const tm = mPrev; mPrev = mRow; mRow = tm;
    const tg = gPrev; gPrev = gRow; gRow = tg;
  }

  const score = highest > 0 ? Math.round(highest) : 0;
  // The ceiling: every character matching consecutively at a boundary with
  // the case agreeing. Dividing by it makes scores comparable across pattern
  // lengths, which is what a caller mixing queries needs.
  const ceiling = m * (w.match + w.consecutive + w.caseMatch) + w.start;
  return {
    score,
    normalized: ceiling > 0 ? Math.min(1, Math.max(0, score / ceiling)) : 0,
    matched: true,
  };
};

/**
 * Where each pattern character landed in the best alignment, for highlighting.
 *
 * Separate from {@link alignScore} because recovering the path needs the whole
 * matrix rather than two rows, and a search ranking twenty thousand candidates
 * wants the score for all of them and the positions for the handful it shows.
 *
 * Returns the matched indices in `text`, ascending, or `null` when the pattern
 * does not occur in order.
 *
 * @example
 * ```js
 * import { alignPositions } from 'ansimax';
 *
 * alignPositions('cfg', 'config.json');   // [ 0, 3, 5 ]
 * alignPositions('cfg', 'nope');          // null
 * ```
 *
 * @since 1.11.0
 */
export const alignPositions = (
  pattern: string,
  text: string,
  weights: AlignWeights = ALIGN_DEFAULTS,
): number[] | null => {
  if (typeof pattern !== 'string' || typeof text !== 'string') return null;
  const w = mergeWeights(weights);
  const m = pattern.length;
  const n = text.length;
  if (m === 0) return [];
  if (n === 0 || m > n) return null;

  // The same recurrence as `alignScore`, kept whole rather than in two rows,
  // because recovering *where* the characters landed needs each cell's
  // predecessor and two rows only carry the value.
  // The same rejection the scorer does, and for the same reason: without it a
  // candidate the pattern does not occur in allocated four matrices and ran
  // the whole recurrence to discover that every cell of the last row was
  // unreachable. Measured at 7.4 µs to return `null`.
  if (scanInOrder(text, pattern, n, m) < m) return null;
  preparePattern(pattern, m);
  prepareCodes(text, n, 0);
  prepareBonus(0, n - 1, w);

  const width = n + 1;
  const mat = new Float64Array((m + 1) * width).fill(NEG);
  const gap = new Float64Array((m + 1) * width).fill(NEG);
  // How each cell was reached. Without these the walk back has to guess, and
  // guessing produced a valid alignment that was not the optimal one — the
  // scores were right and the highlights were wrong, which the exhaustive
  // check caught on 7 of 4,010 cases.
  const matchViaMatch = new Uint8Array((m + 1) * width);  // 1: from M, 0: from G
  const gapOpened = new Uint8Array((m + 1) * width);      // 1: opened, 0: extended
  for (let j = 0; j <= n; j++) gap[j] = 0;

  for (let i = 1; i <= m; i++) {
    const pc = PAT_FOLD[i - 1] as number;
    const pRaw = PAT_RAW[i - 1] as number;
    for (let j = 1; j <= n; j++) {
      const here = i * width + j;
      if (TEXT_FOLD[j - 1] === pc) {
        let points = w.match + (TEXT_BONUS[j - 1] as number);
        if (TEXT_RAW[j - 1] === pRaw) points += w.caseMatch;
        const fromMatch = mat[(i - 1) * width + (j - 1)] as number;
        const fromGap = gap[(i - 1) * width + (j - 1)] as number;
        const viaMatch = fromMatch > NEG ? fromMatch + points + w.consecutive : NEG;
        const viaGap = fromGap > NEG ? fromGap + points : NEG;
        if (viaMatch >= viaGap && viaMatch > NEG) {
          mat[here] = viaMatch;
          matchViaMatch[here] = 1;
        } else if (viaGap > NEG) {
          mat[here] = viaGap;
          matchViaMatch[here] = 0;
        }
      }
      const open = (mat[i * width + (j - 1)] as number) + w.gapOpen;
      const extend = (gap[i * width + (j - 1)] as number) + w.gapExtend;
      if (open >= extend) { gap[here] = open; gapOpened[here] = 1; }
      else { gap[here] = extend; gapOpened[here] = 0; }
    }
  }

  // The best place for the last pattern character to land.
  let endJ = -1;
  let bestScore = NEG;
  for (let j = 1; j <= n; j++) {
    const value = mat[m * width + j] as number;
    if (value > bestScore) { bestScore = value; endJ = j; }
  }
  if (endJ < 0 || bestScore === NEG) return null;

  const out: number[] = [];
  let i = m;
  let j = endJ;
  for (;;) {
    out.push(j - 1);
    if (i === 1) break;
    if (matchViaMatch[i * width + j] === 1) {
      // Adjacent in both strings: the previous character is one cell back.
      i -= 1;
      j -= 1;
    } else {
      // Reached across a gap. Walk left along the previous pattern row's gap
      // chain until it opened, because that is the column the previous
      // character actually matched at.
      i -= 1;
      let c = j - 1;
      while (c > 1 && gapOpened[i * width + c] === 0) c -= 1;
      // The chain opens at column 2 or later — column 1 can only have opened,
      // since there is nothing to its left to extend from — so `j` lands at 1
      // or beyond. A path that still came out short is caught by the length
      // check below rather than guarded for here.
      j = c - 1;
    }
  }
  return out.length === m ? out.reverse() : null;
};

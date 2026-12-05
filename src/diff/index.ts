// ─────────────────────────────────────────────
//  ansimax/diff — Intra-row damage diffing with an ANSI byte-cost model (Phase 9)
//
//  v1.7.7 — Phase 9. Line-level diffing (which rows changed) is cheap and
//  already handled by `diffLines`. This is the finer, column-level step: given
//  the previous and next contents of a single row, emit the *minimal set of
//  runs* a renderer must rewrite.
//
//  The subtlety is the byte-cost trade-off. Rewriting a changed run is one
//  thing; but when two changed runs are separated by a short gap of unchanged
//  cells, you can either (a) move the cursor across the gap — a CSI move costs
//  a fixed ~`moveCost` bytes — or (b) just overwrite the gap too, costing one
//  byte per cell. So gaps shorter than `moveCost` are cheaper to overwrite:
//  the two runs are merged. This is cost-based interval merging, O(N) over the
//  row width. Pure functions, zero dependencies.
//
//  It works on plain strings compared per code point, so the caller owns ANSI
//  styling and cursor emission; `diffRow` only says *what* to rewrite and
//  *where*.
// ─────────────────────────────────────────────

/** A run the renderer should rewrite: `text` starting at column `col`. @since 1.7.7 */
export interface RowEdit {
  /** Zero-based column where this run begins. */
  col: number;
  /** The new text to write at `col` (from `next`). */
  text: string;
}

/** Options for {@link diffRow}. @since 1.7.7 */
export interface DiffRowOptions {
  /**
   * Flat byte cost to assume for a cursor move. Unchanged gaps *shorter* than
   * this are overwritten rather than jumped, merging the runs on either side.
   * A `moveCost` of `0` never merges (every changed run is emitted
   * separately); a very large one merges the whole row into a single run.
   *
   * **Omit it** and the cost is taken from the move that will actually be
   * emitted (v1.10.3) — see {@link DiffRowOptions.relativeMoves}.
   */
  moveCost?: number;
  /**
   * Price a gap as a *relative* move rather than an absolute one.
   * Default `false`.
   *
   * This is not a style preference, it is the cost model. An absolute `CUP`
   * runs six to ten bytes, so a gap of up to about seven columns is cheaper
   * to overwrite — which is exactly the flat `7` this module has used since
   * v1.7.7. A relative `CUF` is three or four, so the same trade tips at
   * around four columns instead.
   *
   * Set it to match what the renderer will emit; a mismatch does not make the
   * output wrong, only a few bytes larger than it needed to be.
   *
   * @since 1.10.3
   */
  relativeMoves?: boolean;
}

/**
 * Bytes in the shortest relative forward move across `gap` columns.
 *
 * `CUF` with no parameter means one column, so a gap of exactly 1 costs three
 * bytes (`ESC [ C`); every other gap pays for its digits.
 */
const forwardCost = (gap: number): number => (gap === 1 ? 3 : 3 + String(gap).length);

/**
 * What an absolute move costs, when the row and column are not known here.
 *
 * `ESC [ r ; c H` is six bytes at `1;1` and ten at `24;120`, so seven is the
 * middle of the range a real frame lives in — and it is the number this
 * module has used since v1.7.7, which is why leaving the default alone leaves
 * the output alone.
 */
const ABSOLUTE_COST = 7;

/**
 * Column-level diff of one row: the minimal runs of `next` a renderer must
 * rewrite to turn `prev` into `next`, with short unchanged gaps merged when
 * overwriting them is cheaper than a cursor move (the ANSI byte-cost model).
 *
 * Compared per code point. Equal rows return `[]`. When `next` is longer, the
 * tail is always a trailing edit; when `next` is shorter, columns past its end
 * are left to the caller to clear (no edit is emitted for a pure deletion
 * tail) — but any overlap difference before that is captured.
 *
 * @example
 * ```js
 * import { diffRow } from 'ansimax';
 *
 * diffRow('the quick brown fox', 'the slow  brown fox');
 * // → [{ col: 4, text: 'slow ' }]   (one run; 'quick'→'slow ' region)
 *
 * diffRow('aXbbbbbbbbbbY', 'a_bbbbbbbbbb_', { moveCost: 7 });
 * // two single-char changes 10 apart → NOT merged (gap ≥ moveCost)
 * ```
 *
 * @since 1.7.7
 */
export const diffRow = (
  prev: string,
  next: string,
  opts: DiffRowOptions = {},
): RowEdit[] => {
  // A caller who names a cost gets the flat model they asked for; otherwise
  // each gap is priced by what crossing it actually costs.
  const flat = Number.isFinite(opts.moveCost) && (opts.moveCost as number) >= 0
    ? Math.floor(opts.moveCost as number)
    : null;
  const relative = opts.relativeMoves === true;

  const a = [...prev];
  const b = [...next];
  const nb = b.length;
  if (nb === 0) return [];

  // Per-column changed mask over the length of `next`. A column counts as
  // changed when the code points differ, or when `prev` has no such column.
  const changed: boolean[] = new Array(nb);
  for (let i = 0; i < nb; i++) changed[i] = a[i] !== b[i];

  // Collect contiguous changed runs as [start, end) half-open intervals.
  const runs: Array<[number, number]> = [];
  let i = 0;
  while (i < nb) {
    if (!changed[i]) { i++; continue; }
    const start = i;
    while (i < nb && changed[i]) i++;
    runs.push([start, i]);
  }
  if (runs.length === 0) return [];

  // Cost-based merge: fold a run into the previous one when the unchanged gap
  // between them is shorter than a cursor move (cheaper to overwrite it).
  const merged: Array<[number, number]> = [runs[0] as [number, number]];
  for (let r = 1; r < runs.length; r++) {
    const [s, e] = runs[r] as [number, number];
    const last = merged[merged.length - 1] as [number, number];
    const gap = s - last[1];
    // Overwrite the gap when that is no more expensive than moving over it.
    // The tie goes to overwriting: the same bytes, one escape sequence fewer.
    const worthOverwriting = flat !== null
      ? gap < flat
      : relative
        ? gap <= forwardCost(gap)
        : gap < ABSOLUTE_COST;
    if (worthOverwriting) last[1] = e;   // → extend the previous run
    else merged.push([s, e]);
  }

  return merged.map(([s, e]) => ({ col: s, text: b.slice(s, e).join('') }));
};

/**
 * The byte cost {@link diffRow}'s edits would incur under the same model: one
 * `moveCost` per run (to position the cursor) plus one byte per written cell.
 * Handy for benchmarking a diff strategy or choosing `moveCost`.
 *
 * @since 1.7.7
 */
export const diffRowCost = (
  prev: string,
  next: string,
  opts: DiffRowOptions = {},
): number => {
  const flat = Number.isFinite(opts.moveCost) && (opts.moveCost as number) >= 0
    ? Math.floor(opts.moveCost as number)
    : null;
  const relative = opts.relativeMoves === true;
  const edits = diffRow(prev, next, opts);
  let cost = 0;
  let at = -1;
  for (const e of edits) {
    const len = [...e.text].length;
    if (flat !== null) {
      cost += flat;
    } else if (at < 0) {
      // The first run of a row has to be positioned absolutely, and the row
      // number is the caller's, so this prices it at row 1. For the exact
      // byte count of a whole frame use `renderFrameCost`, which measures the
      // string it would really write.
      cost += `\x1b[1;${e.col + 1}H`.length;
    } else if (relative) {
      // Runs that survived the merge are at least one column apart — adjacent
      // changed cells are one run — so there is always a gap to cross.
      cost += forwardCost(e.col - at);
    } else {
      cost += ABSOLUTE_COST;
    }
    cost += len;
    at = e.col + len;
  }
  return cost;
};

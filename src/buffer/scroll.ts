// ─────────────────────────────────────────────
//  ansimax/buffer/scroll — hardware scroll detection (Phase 9, v1.10.4)
//
//  A damage-tracked redraw emits only the rows that changed, which is the
//  right answer for a dashboard and the wrong one for a log. Scroll a 40-row
//  list by one line and *every* row changed: the diff rewrites all forty, and
//  thirty-nine of them already exist on screen one row up.
//
//  Terminals can do that move themselves. `DECSTBM` names a band of rows and
//  `SU`/`SD` (CSI S / CSI T) slide the band's contents within it, which costs
//  a dozen bytes however tall the band is. So the real work is not emitting
//  the escape, it is *recognizing* that one frame is another one shifted —
//  and then deciding whether the shift is worth taking, because a frame where
//  half the rows are new has to be written either way and the scroll buys
//  nothing.
//
//  Recognition is a vote. Every row of `next` that also occurs in `prev`
//  nominates the shift that would carry it there, the shift with the most
//  nominations wins, and rows too common to be evidence (a blank line, a
//  repeated separator) abstain — they would nominate every shift equally,
//  which is the same as nominating none. That is `ncurses`' hashmap pass
//  reduced to its idea, in one linear sweep instead of a scored alignment.
//
//  Pure. The emitter lives in `./index.ts`, which asks this module for a plan
//  and then prices it.
// ─────────────────────────────────────────────

/** A vertical shift that would carry part of one frame onto another. @since 1.10.4 */
export interface ScrollPlan {
  /**
   * Rows the existing content moves by. Positive moves content *up* — what a
   * log does when a line arrives at the bottom — and negative moves it down.
   * Never zero: a plan that moves nothing is not a plan.
   */
  shift: number;
  /**
   * How many of `next`'s rows the shift puts in place for free. The whole
   * point of the plan, and what a cost model weighs against the escape it
   * costs to emit.
   */
  matched: number;
}

/** Options for {@link scrollPlan}. @since 1.10.4 */
export interface ScrollPlanOptions {
  /**
   * How many times a row may occur in `prev` and still count as evidence.
   * Default `4`.
   *
   * A row that appears all over the frame says nothing about where the frame
   * moved: twenty blank lines nominate twenty different shifts and the winner
   * is whichever one the tie-break happens to favour. Ignoring them is not an
   * approximation — it is the only way the vote means anything.
   */
  maxOccurrences?: number;
  /**
   * Largest shift to consider, as a count of rows. Default: the frame height.
   * A smaller cap turns the search into "did this scroll by a line or two",
   * which is the case worth catching on a very tall frame.
   */
  maxShift?: number;
}

const DEFAULT_MAX_OCCURRENCES = 4;

/**
 * Find the vertical shift that best explains `next` as `prev` scrolled, or
 * `null` when no shift explains anything.
 *
 * Both frames must be the same height — a frame that grew or shrank is a
 * resize, and a resize is not a scroll. Returns the shift with the most rows
 * carried into place, ties going to the smaller absolute shift (a one-row
 * scroll is both likelier and cheaper than a twenty-row one that matches as
 * many rows by accident).
 *
 * This only says a shift *exists*. Whether it is worth emitting is a byte
 * count, and {@link renderFrame} does that arithmetic.
 *
 * @example
 * ```js
 * import { scrollPlan } from 'ansimax';
 *
 * const prev = ['one', 'two', 'three', 'four'];
 * const next = ['two', 'three', 'four', 'five'];
 * scrollPlan(prev, next);        // { shift: 1, matched: 3 }
 *
 * scrollPlan(prev, ['a', 'b', 'c', 'd']);   // null — nothing carries over
 * ```
 *
 * @since 1.10.4
 */
export const scrollPlan = (
  prev: readonly string[],
  next: readonly string[],
  opts: ScrollPlanOptions = {},
): ScrollPlan | null => {
  if (!Array.isArray(prev) || !Array.isArray(next)) return null;
  const height = next.length;
  if (height < 2 || prev.length !== height) return null;

  const cap = Number.isFinite(opts.maxOccurrences)
    ? Math.max(1, Math.floor(opts.maxOccurrences as number))
    : DEFAULT_MAX_OCCURRENCES;
  const limit = Number.isFinite(opts.maxShift)
    ? Math.min(height - 1, Math.max(1, Math.floor(opts.maxShift as number)))
    : height - 1;

  // Where each row's content sits in `prev`, and how often it sits anywhere.
  // A row over the occurrence cap is dropped outright rather than kept with a
  // smaller weight: it is noise, and weighting noise still lets enough of it
  // outvote one genuinely unique row.
  const places = new Map<string, number[]>();
  for (let i = 0; i < height; i++) {
    const row = prev[i] as string;
    const seen = places.get(row);
    if (seen === undefined) places.set(row, [i]);
    else if (seen.length <= cap) seen.push(i);
  }

  // Tally: a row of `next` at j found at i in `prev` nominates shift i - j.
  const votes = new Map<number, number>();
  for (let j = 0; j < height; j++) {
    const found = places.get(next[j] as string);
    if (found === undefined || found.length > cap) continue;
    for (const i of found) {
      const shift = i - j;
      if (shift === 0 || shift > limit || shift < -limit) continue;
      votes.set(shift, (votes.get(shift) ?? 0) + 1);
    }
  }
  if (votes.size === 0) return null;

  let shift = 0;
  let matched = 0;
  for (const [candidate, count] of votes) {
    // More rows carried wins; on a tie the shorter move does, because it is
    // the cheaper escape and the likelier story.
    if (count > matched || (count === matched && Math.abs(candidate) < Math.abs(shift))) {
      shift = candidate;
      matched = count;
    }
  }
  // `shift` is non-zero by construction: the tally skips zero, an empty tally
  // returned above, and the first candidate always wins against a `matched`
  // of zero. Likewise a vote exists only because some row really does land in
  // place, so the walk below cannot come back with nothing — which is why
  // neither case has a guard here. What the walk is for is the *count*: the
  // tally counts nominations, and a row occurring twice nominates twice, so
  // the number the cost model prices has to be measured rather than tallied.
  let matchedRows = 0;
  for (let j = 0; j < height; j++) {
    const i = j + shift;
    if (i >= 0 && i < height && prev[i] === next[j]) matchedRows++;
  }
  return { shift, matched: matchedRows };
};

/**
 * The frame a terminal shows after scrolling `prev` by `shift` rows.
 *
 * The rows the scroll exposes come back as empty strings, which is what the
 * terminal actually leaves there — and what makes the next diff rewrite them
 * in full, since every one of their cells is new.
 *
 * @since 1.10.4
 */
export const applyScroll = (prev: readonly string[], shift: number): string[] => {
  const height = prev.length;
  const n = Math.trunc(shift);
  if (!Number.isFinite(n) || n === 0) return [...prev];
  const out = new Array<string>(height);
  for (let j = 0; j < height; j++) {
    const i = j + n;
    out[j] = i >= 0 && i < height ? (prev[i] as string) : '';
  }
  return out;
};

/**
 * The escape that performs the scroll: set a margin band, slide it, put the
 * margins back.
 *
 * `DECSTBM` is what confines the slide to the frame — without it `SU` pans the
 * whole screen and takes anything above or below the frame with it. Resetting
 * the band afterwards costs three bytes and keeps the scroll from leaking into
 * whatever the caller prints next.
 *
 * Both rows are 0-based here and 1-based in the emitted sequence, like
 * everything else in this module.
 *
 * @since 1.10.4
 */
export const scrollEscape = (top: number, bottom: number, shift: number): string => {
  const n = Math.abs(Math.trunc(shift));
  if (n === 0) return '';
  const pan = shift > 0 ? `\x1b[${n}S` : `\x1b[${n}T`;
  return `\x1b[${top + 1};${bottom + 1}r${pan}\x1b[r`;
};

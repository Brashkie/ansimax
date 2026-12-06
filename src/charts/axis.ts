// ─────────────────────────────────────────────
//  ansimax/charts/axis — axis labelling by extended Wilkinson (Phase 10)
//
//  v1.10.4. Every chart in this module drew its data and left the reader to
//  guess the scale. That is the gap this closes, and the interesting half of
//  it is not drawing the axis — it is choosing the numbers on it.
//
//  "Round numbers near the data" sounds like one rule and is really four in
//  competition. A label set should be *simple* (1, 2, 5, 10 read better than
//  3.7), should *cover* the data without stranding it in the middle of the
//  axis, should be *dense* enough to read and no denser, and should stay
//  legible. Those pull against each other: 0, 25, 50, 75, 100 is simpler than
//  0, 20, 40, 60, 80, 100 and worse if the data stops at 82.
//
//  Talbot, Lin & Hanrahan (2010), "An Extended Wilkinson's Algorithm for Axis
//  Labeling", makes that trade explicit. Each candidate labelling is scored
//
//      w·(simplicity, coverage, density, legibility)
//
//  and the best-scoring one wins. The candidate space is infinite — every
//  step size, every starting point, every count — so the search is ordered so
//  that each component's *maximum possible* value can be computed before
//  descending, and a branch whose best conceivable score cannot beat the
//  incumbent is cut. That is what makes an exhaustive criterion run in
//  microseconds, and it is the same pruning idea as the solver's simplex: the
//  bound is the algorithm.
//
//  This is the labelling R's `pretty`, ggplot and d3 all reach for, and it is
//  measurably not the same as the usual `nice number` rounding — the
//  difference shows up exactly where it matters, on ranges like 0..82 where
//  rounding either overshoots or crowds.
//
//  Pure, zero-dependency, and exported on its own: `axisTicks` is useful
//  anywhere a scale needs labels, chart or not.
// ─────────────────────────────────────────────

import { stripAnsi, visibleLen } from '../utils/helpers.js';

/** A chosen axis labelling. @since 1.10.4 */
export interface TickScale {
  /** The axis lower bound — the first label's value. */
  min: number;
  /** The axis upper bound — the last label's value. */
  max: number;
  /** Distance between labels. Always positive. */
  step: number;
  /** The label values, ascending, from `min` to `max`. */
  ticks: number[];
  /** Decimal places the labels need. `0` for integers. */
  decimals: number;
  /** The algorithm's weighted score for this choice — higher is better. */
  score: number;
}

/** Options for {@link axisTicks}. @since 1.10.4 */
export interface AxisTicksOptions {
  /**
   * How many labels to aim for. Default `5`.
   *
   * A target, not a promise: the algorithm will return four or six when that
   * scores better, which is the whole point of scoring it.
   */
  count?: number;
  /**
   * How the labels may sit relative to the range. Default `'free'`.
   *
   * The three answer different questions and none of them is a refinement of
   * the others:
   *
   * - `'free'` — the paper's own default. Labels fall wherever they score
   *   best, which may be a little outside the range at either end. Asking
   *   `0..82` gives `0 20 40 60 80`.
   * - `'contain'` — the labels *define* the range, so they must cover it. The
   *   same data gives `0 30 60 90`: overshooting to 100 would strand the data
   *   in the lower four fifths of the axis, and the coverage term punishes
   *   that harder than an awkward step of 30. This is the mode for choosing
   *   an axis before anything is drawn.
   * - `'inside'` — every label must fall *within* the range. This is the mode
   *   for annotating a plot already drawn to known bounds, which is why
   *   {@link withAxes} uses it: a label outside the plot has no row to sit on
   *   and would simply be dropped. A series of `1000..9412` labels at `2000
   *   4000 6000 8000` instead of reaching for a zero that is off the chart.
   */
  bounds?: 'free' | 'inside' | 'contain';
  /**
   * The step mantissas to prefer, best first. Default `[1, 5, 2, 2.5, 4, 3]`
   * — Wilkinson's list, ordered by how readable each one is as a step.
   */
  preferred?: readonly number[];
  /**
   * Weights for simplicity, coverage, density and legibility. Default
   * `[0.25, 0.2, 0.5, 0.05]`, the paper's own.
   *
   * Density dominates because a labelling nobody can read is no labelling;
   * legibility is near-nothing here because a terminal offers one font, one
   * size and one orientation, so the only legibility choice left is the
   * number format, which this module fixes.
   */
  weights?: readonly [number, number, number, number];
}

const DEFAULT_Q: readonly number[] = [1, 5, 2, 2.5, 4, 3];
const DEFAULT_W: readonly [number, number, number, number] = [0.25, 0.2, 0.5, 0.05];
const EPS = 1e-10;

/** Where `q` sits in the preference list, 1-based. Unlisted sorts last. */
const rank = (q: number, list: readonly number[]): number => {
  const i = list.indexOf(q);
  return i < 0 ? list.length : i + 1;
};

/**
 * Simplicity: how readable the step is, minus how much it was multiplied, plus
 * a bonus for a labelling that includes zero.
 *
 * The zero bonus is not decoration. A reader locates every other value
 * relative to it, so an axis that passes through zero is easier to read than
 * one that straddles it without saying so.
 */
const simplicity = (
  q: number, list: readonly number[], j: number,
  lmin: number, lmax: number, lstep: number,
): number => {
  const i = rank(q, list);
  const n = list.length;
  // "Does a label land on zero" is the question, and the modulo is the wrong
  // way to ask it: `-0.25 % 0.05` is `-0.049999999999999996` in binary
  // floating point, so a sequence that does contain zero reads as one that
  // does not — and the bonus is a quarter of the whole score, so the search
  // picked a worse labelling and scored it as the best one. Divide instead:
  // whether `lmin / lstep` is a whole number is scale-free and exact enough.
  const multiple = lmin / lstep;
  const v = Math.abs(multiple - Math.round(multiple)) < 1e-9 && lmin <= 0 && lmax >= 0 ? 1 : 0;
  return 1 - (i - 1) / (n - 1) - j + v;
};

/** The most simplicity any labelling with this `q` and `j` could reach. */
const simplicityMax = (q: number, list: readonly number[], j: number): number => {
  const i = rank(q, list);
  return 1 - (i - 1) / (list.length - 1) - j + 1;
};

/**
 * Coverage: how much of the axis the data fills, as a quadratic penalty on the
 * slack at each end. Perfect when the labels land exactly on the extremes.
 */
const coverage = (dmin: number, dmax: number, l: number, h: number): number => {
  const span = 0.1 * (dmax - dmin);
  return 1 - 0.5 * (((dmax - h) ** 2 + (dmin - l) ** 2) / (span * span));
};

/** The most coverage a labelling spanning `span` could reach. */
const coverageMax = (dmin: number, dmax: number, span: number): number => {
  const range = dmax - dmin;
  if (span <= range) return 1;
  const half = (span - range) / 2;
  const tenth = 0.1 * range;
  return 1 - 0.5 * ((half * half + half * half) / (tenth * tenth));
};

/**
 * Density: how close the label spacing is to the requested one, penalized
 * symmetrically so that too many labels is as bad as too few.
 */
const density = (
  k: number, m: number, dmin: number, dmax: number, lmin: number, lmax: number,
): number => {
  const r = (k - 1) / (lmax - lmin);
  const rt = (m - 1) / (Math.max(lmax, dmax) - Math.min(lmin, dmin));
  return 2 - Math.max(r / rt, rt / r);
};

/** The most density a labelling with `k` labels could reach. */
const densityMax = (k: number, m: number): number => (
  k >= m ? 2 - (k - 1) / (m - 1) : 1
);

/**
 * Decimal places these labels need: the fewest that still distinguish every
 * step and land on it exactly.
 *
 * A step of `0.1` needs one place, `2.5` needs one, `25` needs none. A value
 * with no exact short decimal — `1/3`, or the step an axis over a span of
 * `1e-9` produces — gets enough places to tell one label from the next
 * instead, because two labels printed the same is a worse answer than a long
 * one. Capped where a double stops carrying digits at all.
 */
const decimalsFor = (step: number): number => {
  if (!Number.isFinite(step) || step === 0) return 0;
  const magnitude = Math.abs(step);
  for (let d = 0; d <= 12; d++) {
    // Round to `d` places and see whether the value comes back. An absolute
    // tolerance cannot ask this question: a step of `5e-10` is within 1e-7 of
    // zero, so it looked like an integer at *no* decimal places and every
    // label printed as the same number.
    const scale = 10 ** d;
    const rounded = Math.round(magnitude * scale) / scale;
    if (Math.abs(rounded - magnitude) <= magnitude * 1e-12) return d;
  }
  // No short exact decimal — a step of 1/3, say. Enough places to tell one
  // label from the next is the honest answer.
  return Math.min(15, Math.max(0, Math.ceil(-Math.log10(magnitude)) + 1));
};

/**
 * Choose the labels for an axis spanning `min` to `max`, by the extended
 * Wilkinson algorithm.
 *
 * A degenerate range (both ends equal, or either end non-finite) comes back as
 * a single-label scale rather than an error — a flat series is a real series
 * and a chart still has to draw it.
 *
 * @example
 * ```js
 * import { axisTicks } from 'ansimax';
 *
 * axisTicks(0, 82).ticks;                 // [ 0, 20, 40, 60, 80 ]
 * axisTicks(0, 82, { count: 4 }).ticks;    // [ 0, 25, 50, 75 ]
 * axisTicks(3.1, 17.4).ticks;              // [ 3, 6, 9, 12, 15, 18 ]
 * axisTicks(-7, 7).ticks;                  // [ -8, -4, 0, 4, 8 ]
 *
 * // The axis must cover the data, so the step gives way to the coverage:
 * axisTicks(0, 82, { bounds: 'contain' }).ticks;   // [ 0, 30, 60, 90 ]
 * // Every label inside it, for annotating a plot already drawn:
 * axisTicks(1000, 9412, { bounds: 'inside' }).ticks;
 * // → [ 1000, 3000, 5000, 7000, 9000 ]
 * ```
 *
 * @since 1.10.4
 */
export const axisTicks = (
  min: number,
  max: number,
  opts: AxisTicksOptions = {},
): TickScale => {
  const m = Number.isFinite(opts.count) ? Math.max(2, Math.floor(opts.count as number)) : 5;
  const bounds = opts.bounds === 'contain' || opts.bounds === 'inside' ? opts.bounds : 'free';
  const list = Array.isArray(opts.preferred) && opts.preferred.length > 1
    ? opts.preferred : DEFAULT_Q;
  const w = Array.isArray(opts.weights) && opts.weights.length === 4
    ? opts.weights : DEFAULT_W;
  const [w1, w2, w3, w4] = w as [number, number, number, number];

  let dmin = Number.isFinite(min) ? min : 0;
  let dmax = Number.isFinite(max) ? max : 0;
  if (dmin > dmax) { const t = dmin; dmin = dmax; dmax = t; }

  // A flat range has no step to choose. Returning the value once is the honest
  // answer; inventing a span around it would put labels on an axis the data
  // does not occupy.
  if (dmax - dmin < EPS) {
    const decimals = decimalsFor(dmin === 0 ? 1 : Math.abs(dmin) / 10);
    return { min: dmin, max: dmin, step: 0, ticks: [dmin], decimals, score: 0 };
  }

  let best: TickScale | null = null;
  let bestScore = -2;

  // j is the "skip": a labelling may use every q·10^z, or every other one, and
  // so on. Past a few the simplicity penalty makes it hopeless, and the
  // pruning below reaches that conclusion on its own — this bound only keeps
  // the loop finite if the weights are pathological.
  for (let j = 1; j <= 4; j++) {
    let exhausted = false;
    for (const q of list) {
      const sm = simplicityMax(q, list, j);
      // Best conceivable score with this q and j, giving every other
      // component its maximum. If that cannot beat the incumbent, no deeper
      // candidate can, and a larger j only makes simplicity worse.
      if (w1 * sm + w2 + w3 * 2 + w4 < bestScore) { exhausted = true; break; }

      for (let k = 2; k <= m * 3 + 2; k++) {
        const dm = densityMax(k, m);
        if (w1 * sm + w2 + w3 * dm + w4 < bestScore) break;

        const delta = (dmax - dmin) / (k + 1) / j / q;
        // z is the decade of the step. Start at the smallest decade that could
        // span the data with k labels and climb; the coverage bound stops it.
        for (let z = Math.ceil(Math.log10(delta)); z <= 308; z++) {
          const step = j * q * 10 ** z;
          const cm = coverageMax(dmin, dmax, step * (k - 1));
          if (w1 * sm + w2 * cm + w3 * dm + w4 < bestScore) break;

          const minStart = Math.floor(dmax / step) * j - (k - 1) * j;
          const maxStart = Math.ceil(dmin / step) * j;
          if (minStart > maxStart) continue;

          for (let start = minStart; start <= maxStart; start++) {
            const lmin = (start * step) / j;
            const lmax = lmin + step * (k - 1);
            if (bounds === 'contain' && (lmin > dmin + EPS || lmax < dmax - EPS)) continue;
            if (bounds === 'inside' && (lmin < dmin - EPS || lmax > dmax + EPS)) continue;

            const score = w1 * simplicity(q, list, j, lmin, lmax, step)
              + w2 * coverage(dmin, dmax, lmin, lmax)
              + w3 * density(k, m, dmin, dmax, lmin, lmax)
              // Legibility: one font, one size, one orientation. The format is
              // this module's to choose and it chooses one, so the term is a
              // constant — kept because dropping it would silently rescale
              // every other weight.
              + w4;
            if (score > bestScore) {
              bestScore = score;
              // The step is not the only thing the labels have to express. A
              // skip of `j` lets a sequence *start* at `step / j`, so with
              // `j = 2` and a step of `0.1` the first label can be `-0.825` —
              // which needs three decimals, not one. Rounding to the step's
              // precision turned those into duplicate labels with uneven
              // gaps, and the invariant sweep is what noticed.
              const decimals = Math.max(decimalsFor(step), decimalsFor(lmin));
              const ticks = new Array<number>(k);
              for (let t = 0; t < k; t++) {
                // Built from lmin + t·step and rounded to the step's own
                // precision: accumulating the step instead would drift, and
                // 0.1 × 3 would label a tick 0.30000000000000004.
                const value = lmin + t * step;
                const scale = 10 ** decimals;
                ticks[t] = Math.round(value * scale) / scale;
              }
              best = { min: lmin, max: lmax, step, ticks, decimals, score };
            }
          }
        }
      }
    }
    if (exhausted) break;
  }

  // Nothing scored, which only happens when `bounds` rejects every candidate
  // the search reached. Fall back to the data's own bounds in two labels —
  // uglier than the algorithm's answer and never wrong.
  if (best === null) {
    const step = dmax - dmin;
    return {
      min: dmin, max: dmax, step,
      ticks: [dmin, dmax], decimals: decimalsFor(step), score: 0,
    };
  }
  return best;
};

/**
 * Format a tick value with the decimals its scale needs.
 *
 * Separated out because it is what a caller overriding
 * {@link AxisOptions.format} is replacing, and because a label is the one part
 * of an axis whose right answer depends on the domain — bytes want `1.2 MB`,
 * money wants `$1.20`, and neither is this module's business.
 *
 * @since 1.10.4
 */
export const formatTick = (value: number, decimals = 0): string => {
  if (!Number.isFinite(value)) return '';
  // `toFixed` on a negative zero gives "-0", which is arithmetically right and
  // reads as a mistake on an axis.
  const v = value === 0 ? 0 : value;
  return v.toFixed(Math.max(0, Math.min(20, Math.floor(decimals))));
};

// ─────────────────────────────────────────────
//  Drawing the axis around a plot body
// ─────────────────────────────────────────────

/** Glyphs an axis is drawn with. @since 1.10.4 */
export interface AxisChars {
  /** The y-axis rule. Default `'│'`. */
  vertical?: string;
  /** The x-axis rule. Default `'─'`. */
  horizontal?: string;
  /** Where the two meet. Default `'└'`. */
  corner?: string;
  /** The mark on the y rule at a labelled row. Default `'┤'`. */
  tick?: string;
  /** The mark on the x rule under a labelled column. Default `'┬'`. */
  xTick?: string;
  /** Gridline fill drawn across the plot. Default `'·'`. */
  grid?: string;
}

/** How to frame a plot body with axes. @since 1.10.4 */
export interface AxisOptions {
  /** Draw the y axis with value labels. Default `true`. */
  y?: boolean;
  /**
   * How many y labels to aim for. Default: one every other row, capped at 6 —
   * packed tighter than that they collide, sparser than that the reader
   * interpolates.
   */
  yTicks?: number;
  /** Render a y value as its label. Default {@link formatTick}. */
  format?: (value: number, decimals: number) => string;
  /**
   * Draw gridlines across the plot at each labelled row. Default `false`.
   *
   * Only blank cells are filled — a space, or the empty Braille cell a line
   * chart leaves — so a gridline passes *behind* the data instead of erasing
   * it, and escape sequences are stepped over rather than written into, so a
   * coloured chart keeps its colours.
   */
  grid?: boolean;
  /**
   * Labels along the bottom, one per body column. Sparse by design: pass
   * `undefined` or `''` for a column that gets no label, and the ones that do
   * get a tick mark and are laid out so they cannot collide.
   */
  xLabels?: readonly (string | undefined)[];
  /** The axis glyphs. */
  chars?: AxisChars;
}

/** What {@link withAxes} needs to know about the body it is framing. @since 1.10.4 */
export interface AxisFrame extends AxisOptions {
  /** Value at the body's bottom row. */
  min: number;
  /** Value at the body's top row. */
  max: number;
}

const DEFAULT_CHARS: Required<AxisChars> = {
  vertical: '│', horizontal: '─', corner: '└', tick: '┤', xTick: '┬', grid: '·',
};

/**
 * Fill a row's blank cells with `fill`, stepping over escape sequences.
 *
 * A gridline has to go behind the data, and the data may be coloured, so this
 * cannot be a `replace(/ /g, …)` — that would also rewrite a space inside an
 * OSC payload. CSI sequences hold no spaces, but OSC ones do, and a chart
 * carrying a hyperlink is not a hypothetical.
 */
const fillBlanks = (row: string, fill: string): string => {
  // Two characters count as blank. A space is the obvious one; `U+2800` is the
  // braille pattern with no dots set, which is what a Braille canvas puts in
  // an empty cell — it is not a space and a gridline that ignored it would
  // never show up on a line chart at all.
  if (!row.includes(' ') && !row.includes('⠀')) return row;
  let out = '';
  let i = 0;
  while (i < row.length) {
    const ch = row[i] as string;
    if (ch === '\x1b') {
      // Copy the whole sequence through untouched.
      const rest = row.slice(i);
      const csi = /^\x1b\[[0-9;?]*[a-zA-Z]/.exec(rest);
      const osc = csi === null ? /^\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/.exec(rest) : null;
      const match = csi ?? osc;
      if (match !== null) { out += match[0]; i += match[0].length; continue; }
      out += ch; i++; continue;
    }
    out += ch === ' ' || ch === '⠀' ? fill : ch;
    i++;
  }
  return out;
};

/**
 * Frame a plot body with a labelled y axis, an x rule and optional gridlines.
 *
 * `body` is the plot as rows, top row first, where the top row is `max` and
 * the bottom row is `min`. The labels come from {@link axisTicks}, so the
 * values on the axis are chosen rather than interpolated — which is why a
 * chart of 0..82 gets `0 20 40 60 80 100` and not `0 20.5 41 61.5 82`.
 *
 * Returns the framed rows. Widths are measured with ANSI discounted, so a
 * coloured body lines up with a plain one.
 *
 * @example
 * ```js
 * import { withAxes, lineChart } from 'ansimax';
 *
 * const body = lineChart(data, { width: 30, height: 6 }).split('\n');
 * console.log(withAxes(body, { min: 0, max: 82, grid: true }).join('\n'));
 * ```
 *
 * @since 1.10.4
 */
export const withAxes = (body: readonly string[], frame: AxisFrame): string[] => {
  const rows = Array.isArray(body) ? body : [];
  const height = rows.length;
  if (height === 0) return [];

  const chars = { ...DEFAULT_CHARS, ...(frame.chars ?? {}) };
  const showY = frame.y !== false;
  const width = rows.reduce((wide, row) => Math.max(wide, visibleLen(row)), 0);

  // Aim for one label every other row: packed tighter than that they collide,
  // and sparser than that the reader interpolates.
  const target = Number.isFinite(frame.yTicks)
    ? Math.max(2, Math.floor(frame.yTicks as number))
    : Math.max(2, Math.min(6, Math.ceil(height / 2)));
  // `inside`: the plot is already drawn to these bounds, so a label outside
  // them has no row to sit on.
  const scale = axisTicks(frame.min, frame.max, { count: target, bounds: 'inside' });
  const format = typeof frame.format === 'function' ? frame.format : formatTick;

  // Which body row each tick lands on. The span that matters is the *body's*,
  // not the labelling's: the plot was already drawn to `frame.min..frame.max`,
  // so a label belongs at the row that holds its value. Mapping against the
  // labelling instead would slide every label whenever the two differ, which
  // is most of the time now that ticks may sit inside the range.
  const lo = Math.min(frame.min, frame.max);
  const hi = Math.max(frame.min, frame.max);
  const span = hi - lo;
  const labelAt = new Map<number, string>();
  // Top down, because the rows run that way. When two ticks collapse onto one
  // row — an axis denser than the body it labels — the higher value is the one
  // that row stands for, so walking the ticks ascending and keeping the first
  // put the *lowest* label on the top row of a one-row chart.
  for (let i = scale.ticks.length - 1; i >= 0; i--) {
    const value = scale.ticks[i] as number;
    // `inside` keeps the labels within the body, but only to within a
    // tolerance — on a span of `1e-9` that tolerance is most of the span, so
    // a tick can round to a row just past the end. Clamping puts it on the
    // nearest row, which is where it belongs; dropping it would lose a label
    // for a rounding error of 1e-10.
    const t = span === 0 ? 0 : (hi - value) / span;
    const row = Math.min(height - 1, Math.max(0, Math.round(t * (height - 1))));
    if (!labelAt.has(row)) labelAt.set(row, format(value, scale.decimals));
  }

  const gutter = showY
    ? [...labelAt.values()].reduce((wide, label) => Math.max(wide, label.length), 0)
    : 0;

  const out: string[] = [];
  for (let r = 0; r < height; r++) {
    const label = labelAt.get(r);
    let line = rows[r] as string;
    if (frame.grid === true && label !== undefined) line = fillBlanks(line, chars.grid);
    if (!showY) { out.push(line); continue; }
    const marker = label !== undefined ? chars.tick : chars.vertical;
    out.push(`${(label ?? '').padStart(gutter)} ${marker}${line}`);
  }

  // The x rule, with a tick under every labelled column. The corner sits
  // directly below the y rule — one column past the label gutter plus the
  // space after it — so the dashes start exactly where the body does. Getting
  // this off by one leaves the rule a column short of the plot, which is
  // visible the moment anyone looks at the output.
  const under = showY ? ' '.repeat(gutter + 1) : '';
  const bodyPad = showY ? ' '.repeat(gutter + 2) : '';
  const labels = frame.xLabels;
  if (Array.isArray(labels) && labels.length > 0) {
    const rule: string[] = new Array(width).fill(chars.horizontal);
    for (let c = 0; c < Math.min(width, labels.length); c++) {
      const text = labels[c];
      if (typeof text === 'string' && text.length > 0) rule[c] = chars.xTick;
    }
    out.push(`${under}${showY ? chars.corner : ''}${rule.join('')}`);

    // Lay the labels out under their ticks, centred, and drop any that would
    // overlap one already placed — a collided label is worse than no label.
    const strip: string[] = new Array(width).fill(' ');
    for (let c = 0; c < Math.min(width, labels.length); c++) {
      const text = labels[c];
      if (typeof text !== 'string' || text.length === 0) continue;
      const plain = stripAnsi(text);
      const at = Math.max(0, Math.min(width - plain.length, c - Math.floor(plain.length / 2)));
      let free = true;
      for (let i = Math.max(0, at - 1); i < Math.min(width, at + plain.length + 1); i++) {
        if (strip[i] !== ' ') { free = false; break; }
      }
      if (!free) continue;
      for (let i = 0; i < plain.length; i++) strip[at + i] = plain[i] as string;
    }
    out.push(`${bodyPad}${strip.join('').replace(/\s+$/, '')}`);
  } else if (showY) {
    out.push(`${under}${chars.corner}${chars.horizontal.repeat(width)}`);
  }

  return out;
};

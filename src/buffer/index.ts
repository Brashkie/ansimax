// ─────────────────────────────────────────────
//  ansimax/buffer — Virtual screen buffer + minimal-ANSI frame diff (Phase 9)
//
//  v1.8.0 — Phase 9 closure. The `diff` module (v1.7.7) answers "which runs of
//  a row changed" under an ANSI byte-cost model. This is the layer that
//  consumes it: compose a frame off-screen in a grid of cells, then emit only
//  the escape sequences needed to turn the previously shown frame into the new
//  one — a cursor move to each changed run, then the run's text, and nothing
//  for the rows and columns that didn't change.
//
//  That is how flicker-free TUIs stay cheap: a full redraw of an 80×24 screen
//  is ~1,920 cells every frame; a damage-tracked redraw emits only the handful
//  of cells that actually moved. `renderFrame` is pure (returns the string),
//  so it is testable without a TTY and the caller owns stdout. Zero deps
//  beyond the sibling `diff` module.
// ─────────────────────────────────────────────

import { diffRow } from '../diff/index.js';
import type { DiffRowOptions } from '../diff/index.js';
import { charWidth, isAsciiText } from '../utils/helpers.js';
import { applyScroll, scrollEscape, scrollPlan } from './scroll.js';
import type { ScrollPlanOptions } from './scroll.js';

export { applyScroll, scrollEscape, scrollPlan } from './scroll.js';
export type { ScrollPlan, ScrollPlanOptions } from './scroll.js';

// v1.12.0 — Phase 15: a selected region, as a value
export {
  applySelection, clipboardEscape, isSelectionEmpty, normalizeSelection,
  selectionSpans, selectionText,
} from './selection.js';
export type {
  ApplySelectionOptions, Selection, SelectionMode, SelectionPoint, SelectionSpan,
} from './selection.js';

/** Move the cursor to 1-based (row, col). Rows/cols are 0-based in the API. */
const cursorTo = (row: number, col: number): string => `\x1b[${row + 1};${col + 1}H`;

/**
 * Move the cursor `gap` columns right, in as few bytes as that takes.
 *
 * `CUF` with no parameter means one column, which saves a byte on the most
 * common gap of all.
 */
const cursorRight = (gap: number): string => (gap === 1 ? '\x1b[C' : `\x1b[${gap}C`);

/**
 * Display width of a string, in terminal columns.
 *
 * The difference between this and its length is the whole reason a cursor
 * lands where it should. `diffRow` works in code points — one array slot per
 * character, which is the right model for *comparing* two rows — but a
 * terminal advances by how wide a glyph draws: a CJK ideograph or an emoji
 * takes two columns, a combining mark takes none. Converting an index into a
 * column is therefore a measurement, not a cast, and treating it as a cast
 * put every run after a wide glyph in the wrong place (fixed in v1.10.3).
 */
const displayWidth = (text: string): number => {
  let width = 0;
  for (const ch of text) width += charWidth(ch);
  return width;
};

/**
 * Upper bound on the cells one {@link createScreenBuffer} may allocate.
 * ~2000x2000 — orders of magnitude beyond any real terminal, while still
 * small enough that hitting it raises a readable error instead of an
 * out-of-memory abort. @since 1.9.5
 */
const MAX_BUFFER_CELLS = 4_000_000;

/** Options for {@link renderFrame}. @since 1.8.0 */
export interface RenderFrameOptions extends DiffRowOptions {
  /**
   * 0-based screen row the frame's first line occupies (where the cursor is
   * positioned for edits). Default `0`.
   */
  originRow?: number;
  /** 0-based screen column of each row's first cell. Default `0`. */
  originCol?: number;
  /**
   * Reach a later run on the same row with a relative move (`CUF`) when that
   * is shorter than restating the position. Default `false`.
   *
   * Worth it for a dense frame over a slow link — a 24×8 table where every
   * cell shifted emits 23% fewer bytes — and worth nothing on a frame where
   * one run changed, since a row's first move is absolute either way.
   *
   * Off by default because an absolute move re-states the coordinate: if what
   * this believes about the cursor ever disagrees with where the terminal put
   * it, a `CUP` corrects at the next run while a `CUF` carries the error
   * forward. The column arithmetic accounts for glyph width, so the two agree
   * on every row ansimax composes — but a row the caller assembled by hand,
   * holding an escape sequence this does not model or a character whose width
   * the terminal judges differently, is exactly the case where being
   * self-correcting is worth four bytes a run.
   *
   * @since 1.10.3
   */
  relativeMoves?: boolean;
  /**
   * Let the terminal move rows that only changed position — a scroll instead
   * of a redraw. Default `false`.
   *
   * Scroll a forty-row log by one line and every row differs, so the diff
   * rewrites all forty while thirty-nine of them are already on screen one row
   * up. `DECSTBM` + `SU` slides them there for about a dozen bytes however
   * tall the frame is, which on that frame is **8.5x fewer bytes**
   * (150,250 → 17,607 over 200 frames of an 80×40 log).
   *
   * It is not a free win and it is not applied blindly. A frame where half the
   * rows are genuinely new has to be written either way, and there the scroll
   * is *worse* — so both strings are priced and the shorter one is returned.
   * A frame that did not scroll costs one linear pass to find that out.
   *
   * Off by default for one reason: a scroll region spans the **full width of
   * the terminal**, so the band of rows this frame occupies must be the
   * caller's to move. A frame sharing its rows with anything to the left or
   * right would drag that along, which is why `originCol` other than `0`
   * declines the optimization outright rather than corrupting the screen.
   *
   * @since 1.10.4
   */
  scroll?: boolean | ScrollPlanOptions;
}

/**
 * Emit the rows of `next` that differ from `prev`, one cursor move per run.
 * The whole of {@link renderFrame} except the scroll decision, which needs to
 * price this twice.
 */
const emitRows = (
  prev: readonly string[],
  next: readonly string[],
  originRow: number,
  originCol: number,
  relativeMoves: boolean,
  diffOpts: DiffRowOptions,
): string => {
  let out = '';
  for (let r = 0; r < next.length; r++) {
    const before = prev[r] ?? '';
    const after = next[r] as string;
    if (before === after) continue;

    // Plain ASCII on both sides: no glyph is wide and none is zero-width, so
    // a character index *is* a column, every run is as wide as the cells it
    // replaces, and the damage rule below cannot fire. Nothing to measure.
    if (isAsciiText(after) && isAsciiText(before)) {
      let at = -1;
      for (const edit of diffRow(before, after, diffOpts)) {
        const col = originCol + edit.col;
        const absolute = cursorTo(originRow + r, col);
        if (relativeMoves && at >= 0 && col >= at) {
          const gap = col - at;
          const relative = gap === 0 ? '' : cursorRight(gap);
          out += relative.length <= absolute.length ? relative : absolute;
        } else out += absolute;
        out += edit.text;
        at = col + edit.text.length;
      }
      continue;
    }

    const cells = [...after];
    // An edit's `col` is an index into the row's characters; the terminal
    // column it corresponds to is the display width of everything before it.
    // The two are the same number only while every glyph is one column wide,
    // and walking the row once in edit order turns the conversion into a
    // running sum rather than a measurement per edit.
    let scanned = 0;      // characters measured so far
    let column = 0;       // their display width
    // Where the cursor sits within this row, or -1 before the first run of it
    // (it is wherever the previous row left it, which is not worth tracking
    // across rows: a row change needs an absolute move anyway).
    let at = -1;

    const was = [...before];
    for (const edit of diffRow(before, after, diffOpts)) {
      while (scanned < edit.col) {
        column += charWidth(cells[scanned] as string);
        scanned++;
      }
      const col = originCol + column;

      // If this run's glyphs are not as wide as the ones they replace, every
      // cell after it on this row has moved — the diff called them unchanged
      // because their characters are, but they are no longer in the columns
      // they were. So the row is rewritten from here to its end, once, and
      // the remaining edits are already covered by it.
      const length = [...edit.text].length;
      let before_w = 0;
      for (let i = edit.col; i < edit.col + length; i++) {
        before_w += charWidth(was[i] ?? '');
      }
      if (before_w !== displayWidth(edit.text)) {
        out += cursorTo(originRow + r, col) + cells.slice(edit.col).join('');
        at = -1;
        break;
      }
      const absolute = cursorTo(originRow + r, col);
      if (relativeMoves && at >= 0 && col >= at) {
        // Opt-in, and deliberately not the default. A relative move is
        // cheaper — four bytes for a two-digit gap against up to ten for the
        // CUP — but an absolute one re-states the coordinate, so any
        // disagreement between what this believes about the cursor and where
        // the terminal actually put it is corrected at the next run instead
        // of carried forward. That trade is only worth taking knowingly: on a
        // frame where one run changed it saves nothing at all, because the
        // first move of a row has to be absolute either way.
        const gap = col - at;
        const relative = gap === 0 ? '' : cursorRight(gap);
        out += relative.length <= absolute.length ? relative : absolute;
      } else {
        out += absolute;
      }
      out += edit.text;
      at = col + displayWidth(edit.text);
    }
  }
  return out;
};

/**
 * Emit the minimal ANSI needed to turn the `prev` frame into `next`, both given
 * as arrays of row strings. Only changed runs (per {@link diffRow}) are
 * rewritten, each preceded by one cursor move; unchanged rows cost nothing.
 *
 * Rows present in `next` but not `prev` (the frame grew) are treated as fully
 * new. Rows that vanished (the frame shrank) are left to the caller to clear —
 * `renderFrame` never emits blind erases. Returns `''` when nothing changed.
 *
 * With {@link RenderFrameOptions.scroll} on, rows that only moved are moved by
 * the terminal rather than rewritten — see that option for when that pays.
 *
 * @example
 * ```js
 * import { renderFrame } from 'ansimax';
 *
 * const prev = ['health: 100', 'mana:    50'];
 * const next = ['health:  90', 'mana:    50'];
 * process.stdout.write(renderFrame(prev, next));
 * // only the "100"→" 90" run on row 0 is rewritten
 * ```
 *
 * @since 1.8.0
 */
export const renderFrame = (
  prev: string[],
  next: string[],
  opts: RenderFrameOptions = {},
): string => {
  const originRow = Number.isFinite(opts.originRow) ? (opts.originRow as number) : 0;
  const originCol = Number.isFinite(opts.originCol) ? (opts.originCol as number) : 0;
  const relativeMoves = opts.relativeMoves === true;
  // The merge threshold has to agree with the move that will be emitted, or
  // the runs are cut for a cost nobody is going to pay.
  const diffOpts: DiffRowOptions = { moveCost: opts.moveCost, relativeMoves };

  const plain = emitRows(prev, next, originRow, originCol, relativeMoves, diffOpts);

  // A scroll region spans the terminal's full width, so a frame that does not
  // start at column 0 is sharing its rows with something and cannot move them.
  if (opts.scroll === undefined || opts.scroll === false || originCol !== 0) return plain;
  if (plain === '') return plain;

  const plan = scrollPlan(prev, next, opts.scroll === true ? {} : opts.scroll);
  if (plan === null) return plain;

  // Price it. The scroll is a saving only when the rows it carries are rows
  // that would otherwise have been written, which is a byte count rather than
  // an argument — so make it one.
  const scrolled = scrollEscape(originRow, originRow + next.length - 1, plan.shift)
    + emitRows(applyScroll(prev, plan.shift), next, originRow, originCol, relativeMoves, diffOpts);
  return scrolled.length < plain.length ? scrolled : plain;
};

/**
 * The byte length `renderFrame` would emit for this transition — handy for
 * asserting a damage-tracked redraw really is cheaper than a full one.
 *
 * @since 1.8.0
 */
export const renderFrameCost = (
  prev: string[],
  next: string[],
  opts: RenderFrameOptions = {},
): number => renderFrame(prev, next, opts).length;

/** A mutable off-screen cell grid you compose into, then diff. @since 1.8.0 */
export interface ScreenBuffer {
  readonly width: number;
  readonly height: number;
  /** Set a single cell. Out-of-bounds coordinates are ignored. */
  set(x: number, y: number, ch: string): void;
  /** Write a string starting at (x, y), left to right, clipped to the width. */
  text(x: number, y: number, str: string): void;
  /** Reset every cell to `fill` (default the buffer's fill character). */
  clear(fill?: string): void;
  /** The row `y` as a string (empty string out of bounds). */
  row(y: number): string;
  /** All rows as an array of strings. */
  rows(): string[];
  /** The whole frame as one `\n`-joined string. */
  toString(): string;
}

/**
 * Create a `width × height` off-screen buffer of single-character cells,
 * initialized to `fill`. Compose into it with {@link ScreenBuffer.set} /
 * {@link ScreenBuffer.text}, read it back with `rows()`, and feed successive
 * snapshots to {@link renderFrame} for flicker-free updates.
 *
 * Cells are one code point each; writing a wider glyph still occupies one cell
 * (width accounting is the caller's concern, as elsewhere in ansimax).
 *
 * @since 1.8.0
 */
export const createScreenBuffer = (
  width: number,
  height: number,
  fill = ' ',
): ScreenBuffer => {
  // `Math.max(0, x)` does NOT sanitize these: `Math.max(0, NaN)` is `NaN`, so
  // `new Array(NaN)` threw a bare RangeError, and `Infinity` did the same.
  // Both are ordinary `number`s, so a miscomputed size (a failed parse, an
  // unset `process.stdout.columns`) reached here with correct types. Treat a
  // non-finite dimension as 0, which is what a negative one already did.
  const w = Number.isFinite(width) ? Math.max(0, Math.floor(width)) : 0;
  const h = Number.isFinite(height) ? Math.max(0, Math.floor(height)) : 0;

  // A finite but absurd size (say 1e9) passed the checks above and then took
  // the process down with an out-of-memory abort — no stack, no message worth
  // reading. 4M cells is ~2000x2000, orders of magnitude past any real
  // terminal, so beyond it fail loudly and say what happened instead.
  if (w * h > MAX_BUFFER_CELLS) {
    throw new RangeError(
      `ANSIMAX_BUFFER_TOO_LARGE: ${w}x${h} is ${w * h} cells, over the ${MAX_BUFFER_CELLS} limit`,
    );
  }

  const fillCh = [...fill][0] ?? ' ';
  // Grid of code points, row-major.
  let grid: string[][] = [];
  const reset = (ch: string): void => {
    grid = Array.from({ length: h }, () => new Array<string>(w).fill(ch));
  };
  reset(fillCh);

  return {
    width: w,
    height: h,
    set(x, y, ch) {
      if (y < 0 || y >= h || x < 0 || x >= w) return;
      (grid[y] as string[])[x] = [...ch][0] ?? fillCh;
    },
    text(x, y, str) {
      if (y < 0 || y >= h) return;
      const chars = [...str];
      const rowArr = grid[y] as string[];
      for (let i = 0; i < chars.length; i++) {
        const cx = x + i;
        if (cx < 0 || cx >= w) continue;
        rowArr[cx] = chars[i] as string;
      }
    },
    clear(ch) {
      reset(ch !== undefined ? ([...ch][0] ?? fillCh) : fillCh);
    },
    row(y) {
      if (y < 0 || y >= h) return '';
      return (grid[y] as string[]).join('');
    },
    rows() {
      return grid.map((r) => r.join(''));
    },
    toString() {
      return grid.map((r) => r.join('')).join('\n');
    },
  };
};

// ─────────────────────────────────────────────
//  Z-index layer compositing — Phase 9 (v1.8.1)
//
//  Overlapping panels with priority: given several layers, each a block of
//  text placed at (x, y) with a z-index, flatten them into one frame. Higher z
//  paints on top; a transparent cell (by default a space) lets lower layers
//  show through, so a small opaque popup can float over a full-screen
//  background without erasing it. Stable: equal z keeps input order (painter's
//  algorithm). Pure — returns the composed rows.
// ─────────────────────────────────────────────

/** One layer to composite. @since 1.8.1 */
export interface Layer {
  /** The layer's text block, one string per row (ANSI not width-accounted). */
  content: string[];
  /** 0-based column of the block's left edge. Default `0`. */
  x?: number;
  /** 0-based row of the block's top edge. Default `0`. */
  y?: number;
  /** Paint priority — higher sits on top. Ties keep array order. Default `0`. */
  z?: number;
}

/**
 * A row as the cells it occupies, with escape sequences carried along.
 *
 * `[...row]` splits a string into code points, which is the right answer until
 * one of them is `\x1b`: an SGR sequence is five or six code points and
 * occupies no cells at all, so splitting that way made a coloured row eat its
 * own width. Measured on 1.12.2, `\x1b[7mabcdef\x1b[27m` composited as two
 * visible cells instead of six.
 *
 * Each sequence is attached to the cell that follows it, so the cell carries
 * its own styling wherever it lands — which is what makes a layer's colour
 * survive being clipped at a frame edge. A trailing sequence with no cell
 * after it is appended to the last one, so a reset is not dropped.
 */
const toCells = (row: string): string[] => {
  if (row.indexOf('\x1b') === -1) return [...row];
  const cells: string[] = [];
  let pending = '';
  const SGR = /^\x1b\[[0-9;:?]*[A-Za-z]/;
  let at = 0;
  while (at < row.length) {
    if (row.charCodeAt(at) === 0x1b) {
      const match = SGR.exec(row.slice(at));
      if (match !== null) {
        pending += match[0];
        at += match[0].length;
        continue;
      }
    }
    const cp = String.fromCodePoint(row.codePointAt(at) as number);
    cells.push(pending + cp);
    pending = '';
    at += cp.length;
  }
  if (pending !== '' && cells.length > 0) {
    cells[cells.length - 1] = (cells[cells.length - 1] as string) + pending;
  }
  return cells;
};

/** Options for {@link compositeLayers}. @since 1.8.1 */
export interface CompositeOptions {
  /**
   * The cell treated as transparent — lower layers show through it. Default
   * `' '` (space). Set `''` to make every cell opaque (a layer then fully
   * occludes whatever is beneath its footprint).
   */
  transparent?: string;
  /** Background fill for cells no layer covers. Default `' '`. */
  fill?: string;
}

/**
 * Flatten `layers` into a `width × height` frame by painting them bottom-to-top
 * in z order (ties keep array order). Each layer's cells are placed at its
 * `(x, y)`; a transparent cell (default a space) lets the layer below show
 * through, so popups and panels overlap without erasing each other. Cells
 * outside the frame are clipped. Returns the composed rows.
 *
 * @example
 * ```js
 * import { compositeLayers } from 'ansimax';
 *
 * const bg   = { content: ['..........', '..........', '..........'], z: 0 };
 * const card = { content: ['+--+', '|hi|', '+--+'], x: 3, y: 0, z: 1 };
 * compositeLayers([bg, card], 10, 3);
 * // ['...+--+...', '...|hi|...', '...+--+...']
 * ```
 *
 * @since 1.8.1
 */
export const compositeLayers = (
  layers: Layer[],
  width: number,
  height: number,
  opts: CompositeOptions = {},
): string[] => {
  const w = Math.max(0, Math.floor(width));
  const h = Math.max(0, Math.floor(height));
  const transparent = opts.transparent !== undefined ? [...opts.transparent][0] : ' ';
  const fillCh = opts.fill !== undefined ? ([...opts.fill][0] ?? ' ') : ' ';
  if (w === 0 || h === 0) return [];

  const grid: string[][] = Array.from({ length: h }, () => new Array<string>(w).fill(fillCh));

  // Stable sort by z ascending: lower layers first, so higher z overwrites.
  const ordered = layers
    .map((layer, i) => ({ layer, i }))
    .sort((a, b) => (a.layer.z ?? 0) - (b.layer.z ?? 0) || a.i - b.i);

  for (const { layer } of ordered) {
    const ox = Math.floor(layer.x ?? 0);
    const oy = Math.floor(layer.y ?? 0);
    const rows = Array.isArray(layer.content) ? layer.content : [];
    for (let r = 0; r < rows.length; r++) {
      const ry = oy + r;
      if (ry < 0 || ry >= h) continue;
      const cells = toCells(rows[r] as string);
      const target = grid[ry] as string[];
      for (let c = 0; c < cells.length; c++) {
        const cx = ox + c;
        if (cx < 0 || cx >= w) continue;
        const ch = cells[c] as string;
        if (ch === transparent) continue; // see-through — keep what's below
        target[cx] = ch;
      }
    }
  }

  // A row whose last styled cell was clipped away has lost the reset that was
  // attached to it, and an unterminated SGR bleeds into whatever is printed
  // next. Closing it here is four bytes on a row that was styled anyway, and
  // the alternative is a frame that turns the rest of the terminal red.
  return grid.map((row) => {
    const line = row.join('');
    if (line.indexOf('\x1b') === -1 || /\x1b\[0?m$/.test(line)) return line;
    return `${line}\x1b[0m`;
  });
};

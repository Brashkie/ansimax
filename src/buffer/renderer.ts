/**
 * ansimax/buffer/renderer — turning one frame into the next, in bytes.
 *
 * Given what the terminal shows and what it should show, both as cells, write
 * the shortest sequence this knows how to that gets from one to the other.
 *
 * The decision with any freedom in it is what to do with an unchanged stretch
 * between two changed ones: write over it, or move across it. Styles look as if
 * they should make that a search — what is written now decides what the next
 * glyph's escape costs — but they do not. Whichever way a gap is crossed, the
 * run after it ends in the style of its own last cell, so nothing about the
 * choice survives past that run, and taking the cheaper side of each gap on its
 * own *is* the shortest path. No dynamic program is needed, and the tests check
 * that against one.
 *
 * @module
 * @since 1.14.0
 */

import {
  CONTINUATION, UNKNOWN, adoptGrid, createGrid, glyphBytes, glyphOverhang, glyphText,
  gridRows, paintRow, transition,
  type CellGrid,
} from './cells.js';
import { scrollEscape } from './scroll.js';

const SPACE = 0x20;

/** How {@link emitGrid} may move and what it may assume. */
export interface EmitOptions {
  originRow: number;
  originCol: number;
  /** Flat price of a move, or `null` to price the move actually written. */
  flat: number | null;
  /** Allow `CUF`, which trusts the cursor to be where this believes it is. */
  relative: boolean;
  /**
   * Allow the shorter spellings: `CHA` within a row, an omitted column of 1,
   * and `ECH` for a stretch of blanks.
   */
  compact: boolean;
  /** Per row, one past the last column to consider. Default the whole width. */
  limits?: readonly number[];
  /** Per row, whether it is worth looking at. Default every row. */
  dirty?: Uint8Array;
}

const digits = (n: number): number => (n < 10 ? 1 : n < 100 ? 2 : n < 1000 ? 3 : String(n).length);

/** The bytes that turn `prev` into `next`. Both must share a size and a pool. */
export const emitGrid = (prev: CellGrid, next: CellGrid, opts: EmitOptions): string => {
  const { width, height, pool } = next;
  const pg = prev.glyphs;
  const ps = prev.styles;
  const ng = next.glyphs;
  const ns = next.styles;
  const { originRow, originCol, flat, relative, compact } = opts;

  let out = '';
  let style = 0;

  for (let y = 0; y < height; y++) {
    if (opts.dirty !== undefined && opts.dirty[y] === 0) continue;
    const base = y * width;
    const end = opts.limits === undefined ? width : opts.limits[y] as number;
    let x = 0;
    let cursor = -1;     // column the cursor is in on this row, -1 when unsure
    let onRow = false;   // whether it is on this row at all
    let dirty = 0;       // cells before this are rewritten whatever they hold

    for (;;) {
      while (x < end && x >= dirty
        && pg[base + x] === ng[base + x] && ps[base + x] === ns[base + x]) x++;
      if (x >= end) break;
      // Never the second half of a wide glyph: that differs only when the first
      // half does, and the first half was looked at first.

      if (x !== cursor) {
        const row = originRow + y + 1;
        const col = originCol + x + 1;
        let move: string;
        if (onRow && compact) move = `\x1b[${col}G`;
        else if (compact && col === 1) move = `\x1b[${row}H`;
        else move = `\x1b[${row};${col}H`;

        if (cursor >= 0 && x > cursor) {
          const gap = x - cursor;
          if (relative) {
            const step = gap === 1 ? '\x1b[C' : `\x1b[${gap}C`;
            if (step.length <= move.length) move = step;
          }
          const lead = ns[base + x] as number;
          // Price writing over the gap, and stop as soon as it has lost.
          const budget = (flat ?? move.length) + transition(pool, style, lead).length;
          let cost = 0;
          let s = style;
          let g = cursor;
          for (; g < x && cost <= budget; g++) {
            const glyph = ng[base + g] as number;
            if (glyph === CONTINUATION) continue;
            const want = ns[base + g] as number;
            if (want !== s && !(glyph === SPACE && pool.blank[s] === want)) {
              cost += transition(pool, s, want).length;
              s = want;
            }
            // A glyph the terminal may misplace needs a move after it, which
            // is the cost this comparison is trying to avoid.
            cost += glyphBytes(pool, glyph) + (glyphOverhang(pool, glyph) > 0 ? budget : 0);
          }
          cost += transition(pool, s, lead).length;
          // A flat price is the caller's, and theirs is a strict comparison.
          if (g === x && (flat === null ? cost <= budget : cost < budget)) {
            x = cursor;
            move = '';
          }
        }
        out += move;
        cursor = x;
        onRow = true;
      }

      // Write until something is unchanged. A gap that lost its comparison is
      // written by this loop too: it starts at the cursor, not at the change.
      let forced = true;
      while (x < end) {
        const at = base + x;
        const glyph = ng[at] as number;
        const changed = x < dirty || pg[at] !== glyph || ps[at] !== ns[at];
        if (!changed) {
          if (!forced) break;
          // Inside an overwritten gap: carry on until the change it leads to.
        } else forced = false;

        const want = ns[at] as number;
        if (glyph === SPACE && want === 0 && compact) {
          // Blanks can be erased instead of written: `ECH` clears cells where
          // the cursor stands without moving it, so it costs the same for ten
          // as for a hundred. Not `EL`, which clears to the edge of a terminal
          // this frame may be sharing.
          let stop = x + 1;
          while (stop < end && ng[base + stop] === SPACE && ns[base + stop] === 0
            && (stop < dirty || pg[base + stop] !== SPACE || ps[base + stop] !== 0)) stop++;
          const run = stop - x;
          const back = stop < end ? 3 + digits(originCol + stop + 1) : 0;
          if (run > 3 + digits(run) + back) {
            out += `${transition(pool, style, 0)}\x1b[${run}X`;
            style = 0;
            x = stop;
            break;
          }
        }
        if (want !== style && !(glyph === SPACE && pool.blank[style] === want)) {
          out += transition(pool, style, want);
          style = want;
        }
        const overhang = glyphOverhang(pool, glyph);
        // A terminal that draws this narrower than it is would leave the old
        // contents showing beside it, so the cells are erased first.
        if (overhang > 0) out += '\x1b[2X';
        out += glyphText(pool, glyph);
        x++;
        while (x < end && ng[base + x] === CONTINUATION) x++;
        cursor = x;

        if (overhang > 0) {
          // One that draws it wider covered what comes after. That is redrawn,
          // from a position that is stated rather than assumed.
          if (x + overhang > dirty) dirty = x + overhang;
          cursor = -1;
          break;
        }
      }
    }
  }
  return out + transition(pool, style, 0);
};

/** Options for {@link createFrameRenderer}. @since 1.14.0 */
export interface FrameRendererOptions {
  /** Columns the frame occupies. */
  width: number;
  /** Rows the frame occupies. */
  height: number;
  /** 0-based screen row of the frame's first line. Default `0`. */
  originRow?: number;
  /** 0-based screen column of the frame's first cell. Default `0`. */
  originCol?: number;
  /**
   * Let the terminal move rows that only changed position. Default `false`,
   * for the reason {@link RenderFrameOptions.scroll} gives: a scroll region is
   * as wide as the terminal, so the frame must own its rows.
   */
  scroll?: boolean;
}

/** A frame renderer that remembers what is on screen. @since 1.14.0 */
export interface FrameRenderer {
  /**
   * The bytes that make the screen show `rows`, `''` when it already does.
   * Rows shorter than the frame are blank to its edge, and rows that are gone
   * are cleared.
   */
  render(rows: readonly string[]): string;
  /** Forget what is on screen, so the next frame is written whole. */
  reset(): void;
  /** Change size. Forgets the screen, since a resize reflows it. */
  resize(width: number, height: number): void;
  /** What the screen shows, as rows. */
  rows(): string[];
}

/** The part of a renderer the app uses: it lays out straight into cells. */
export interface GridRenderer extends FrameRenderer {
  /**
   * Show a grid of the renderer's size. The renderer keeps it.
   *
   * `damage` says which rows can differ from `base`, and is only believed when
   * `base` is the very grid on screen.
   */
  show(
    grid: CellGrid, used?: number,
    damage?: { base: CellGrid | null; dirty: Uint8Array },
  ): string;
}

const whole = (n: number | undefined): number => (
  Number.isFinite(n) ? Math.max(0, Math.floor(n as number)) : 0
);

/**
 * Keep a region of the screen in step with a sequence of frames.
 *
 * {@link renderFrame} is a pure function of two frames, and leaves clearing
 * what vanished to its caller. This holds the previous frame itself, as cells,
 * so it can do that part too: a row that got shorter is blanked to its edge, a
 * row that is gone is erased, and a row is only parsed when its text changed.
 *
 * Nothing outside `width × height` is ever touched, and rows no frame has used
 * yet are left alone — a three-line frame does not clear the screen under it.
 *
 * @example
 * ```js
 * import { createFrameRenderer } from 'ansimax';
 *
 * const screen = createFrameRenderer({ width: 20, height: 2 });
 * screen.render(['count: 10', 'ready']);
 * screen.render(['count: 9', 'ready']);   // '\x1b[1;8H9 '
 * screen.render(['count: 9', 'ready']);   // ''
 * ```
 *
 * @since 1.14.0
 */
export const createFrameRenderer = (options: FrameRendererOptions): FrameRenderer => (
  createGridRenderer(options)
);

/** {@link createFrameRenderer}, with the entry point that takes cells. */
export const createGridRenderer = (options: FrameRendererOptions): GridRenderer => {
  let width = whole(options?.width);
  let height = whole(options?.height);
  const emitOptions: EmitOptions = {
    originRow: whole(options?.originRow),
    originCol: whole(options?.originCol),
    flat: null,
    relative: false,
    compact: true,
  };
  const scroll = options?.scroll === true && emitOptions.originCol === 0;

  let shown = createGrid(width, height);
  // Rows from here down have never been drawn on, so they are not ours to clear.
  let reached = 0;
  let texts: readonly string[] | null = null;

  const reset = (): void => {
    shown = createGrid(width, height);
    reached = 0;
    texts = null;
  };

  const show = (
    grid: CellGrid, used = height,
    damage?: { base: CellGrid | null; dirty: Uint8Array },
  ): string => {
    if (damage !== undefined && damage.base === shown && used <= reached && !scroll) {
      const bytes = emitGrid(shown, grid, { ...emitOptions, dirty: damage.dirty });
      shown = grid;
      return bytes;
    }
    const was = adoptGrid(shown, grid.pool);
    if (used > reached) {
      // First use of these rows: nothing is known about what they hold.
      was.glyphs.fill(UNKNOWN, reached * width, used * width);
      reached = used;
    }
    let bytes = emitGrid(was, grid, emitOptions);
    if (scroll && bytes !== '') {
      const shift = findShift(was, grid, reached);
      if (shift !== 0) {
        const moved = scrollEscape(emitOptions.originRow, emitOptions.originRow + reached - 1, shift)
          + emitGrid(shiftGrid(was, shift, reached), grid, emitOptions);
        if (moved.length < bytes.length) bytes = moved;
      }
    }
    shown = grid;
    texts = null;
    return bytes;
  };

  return {
    show,
    render(rows: readonly string[]): string {
      const list = Array.isArray(rows) ? rows as readonly string[] : [];
      const used = Math.min(height, list.length);
      const grid = createGrid(width, height);
      const before = texts;
      const same = shown.pool === grid.pool;
      for (let y = 0; y < used; y++) {
        const text = list[y];
        if (typeof text !== 'string') continue;
        if (same && before !== null && before[y] === text) {
          // The text did not change, so neither did its cells.
          const from = y * width;
          grid.glyphs.set(shown.glyphs.subarray(from, from + width), from);
          grid.styles.set(shown.styles.subarray(from, from + width), from);
        } else paintRow(grid, text, 0, y);
      }
      const bytes = show(grid, used);
      texts = list.slice(0, used);
      return bytes;
    },
    reset,
    resize(nextWidth: number, nextHeight: number): void {
      width = whole(nextWidth);
      height = whole(nextHeight);
      reset();
    },
    rows: () => gridRows(shown),
  };
};

/**
 * How far `next` is `prev` scrolled, or `0`.
 *
 * Rows are hashed as numbers and each row of `next` votes for the shift that
 * brings it from where it was. Blank rows and rows that repeat do not vote:
 * they match everywhere, and enough of them outvote the truth.
 */
const findShift = (prev: CellGrid, next: CellGrid, rows: number): number => {
  const seen = new Map<number, number>();   // hash → row, or -1 when repeated
  for (let y = 0; y < rows; y++) {
    const h = hashRow(prev, y);
    seen.set(h, seen.has(h) ? -1 : y);
  }
  const votes = new Map<number, number>();
  let best = 0;
  let most = 0;
  for (let y = 0; y < rows; y++) {
    const from = seen.get(hashRow(next, y)) ?? -1;
    if (from < 0 || from === y) continue;
    const shift = from - y;
    const count = (votes.get(shift) ?? 0) + 1;
    votes.set(shift, count);
    if (count > most) { most = count; best = shift; }
  }
  // A collision costs bytes, never correctness: what is emitted after the
  // scroll is a diff against the cells that are really there.
  return best;
};

const hashRow = (grid: CellGrid, y: number): number => {
  const { glyphs, styles, width } = grid;
  let h = 0x811c9dc5;
  for (let i = y * width, stop = i + width; i < stop; i++) {
    h = Math.imul(h ^ (glyphs[i] as number), 0x01000193);
    h = Math.imul(h ^ (styles[i] as number), 0x01000193);
    h ^= h >>> 15;
  }
  return h;
};

/** What the terminal shows after scrolling the first `rows` rows by `shift`. */
const shiftGrid = (grid: CellGrid, shift: number, rows: number): CellGrid => {
  const { width, height, pool } = grid;
  const glyphs = grid.glyphs.slice();
  const styles = grid.styles.slice();
  const from = Math.max(0, shift) * width;
  const to = Math.max(0, -shift) * width;
  const count = (rows - Math.abs(shift)) * width;
  glyphs.copyWithin(to, from, from + count);
  styles.copyWithin(to, from, from + count);
  // The rows the scroll exposed are blank.
  const blankFrom = shift > 0 ? count : 0;
  glyphs.fill(SPACE, blankFrom, blankFrom + Math.abs(shift) * width);
  styles.fill(0, blankFrom, blankFrom + Math.abs(shift) * width);
  return { width, height, glyphs, styles, pool };
};

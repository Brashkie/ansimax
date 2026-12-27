/**
 * The state every scrollable widget turns out to need.
 *
 * `viewport` already answers the geometric question — given a list, a height
 * and a cursor, which rows are on screen. What it does not hold is the state
 * around it, and that state is the same every time: where the cursor is, how
 * far the view has scrolled sideways, what the keys do, and what happens when
 * the content changes underneath.
 *
 * Writing that three times for a table, an editor and a log is how three
 * widgets end up disagreeing about whether `End` goes to the last row or the
 * end of the line. So it is written once, here, and a widget supplies only
 * what is genuinely its own: how many rows it has and how wide they are.
 *
 * Two decisions worth stating, because both are places a scroll view usually
 * goes subtly wrong:
 *
 * - **The cursor is clamped on read, not on write.** Content can shrink
 *   between frames — a filter narrows a table, a log rotates — and a cursor
 *   stored as "row 90 of 100" would be out of range before anything got the
 *   chance to fix it. Clamping where it is read means the state is never
 *   invalid, only stale, and stale resolves itself.
 * - **Horizontal scrolling follows the cursor's COLUMN, not its row.** A view
 *   that scrolls back to column zero whenever the cursor moves down loses the
 *   column the user was reading, which is the whole reason they scrolled
 *   right.
 *
 * @module
 * @since 1.12.0
 */

import type { KeyEvent } from '../input/index.js';
import { type Viewport, viewport as windowOf } from './viewport.js';

/** What the content looks like right now. @since 1.12.0 */
export interface ScrollableContent {
  /** How many rows there are in all. */
  rows: number;
  /** The widest row, in cells. Default `0` — no horizontal scrolling. */
  width?: number;
}

/** How the container behaves. @since 1.12.0 */
export interface ScrollableOptions {
  /** Visible rows. */
  height: number;
  /** Visible columns. Default `0` — unlimited, so nothing scrolls sideways. */
  viewWidth?: number;
  /** Rows of context kept beyond the cursor before scrolling. Default `0`. */
  margin?: number;
  /**
   * Let the cursor wrap from the last row to the first. Default `false`.
   *
   * Off by default because wrapping is right for a short menu and wrong for
   * a long list: holding Down through ten thousand log lines and silently
   * arriving back at the top is disorienting, and the user cannot tell it
   * happened.
   */
  wrap?: boolean;
  /** Rows a page key moves. Default the height, less one row of overlap. */
  pageSize?: number;
}

/** The container's state and the operations on it. @since 1.12.0 */
export interface Scrollable {
  /** The cursor's row, clamped to the content as it is now. */
  readonly cursor: number;
  /** The leftmost visible column. */
  readonly column: number;
  /** The window of rows on screen. */
  readonly viewport: Viewport;
  /** Tell it the content changed. */
  setContent(content: ScrollableContent): void;
  /** Change how many rows are visible, keeping the cursor in view. @since 1.14.1 */
  setHeight(rows: number): void;
  /** Move the cursor by `delta` rows, clamped or wrapped. */
  moveBy(delta: number): boolean;
  /** Put the cursor on an exact row. */
  moveTo(row: number): boolean;
  /** Scroll sideways by `delta` columns, clamped to the content's width. */
  scrollBy(delta: number): boolean;
  /** Scroll sideways to an exact column. */
  scrollTo(column: number): boolean;
  /** Scroll the window without moving the cursor, as a wheel does. */
  scrollRows(delta: number): boolean;
  /**
   * Handle a key. Returns `true` when it did something, so a caller can let
   * anything it did not claim bubble to the parent.
   */
  handleKey(event: KeyEvent): boolean;
  /** Reset to the top-left, for new content that is not a continuation. */
  reset(): void;
}

const whole = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback
);

// `Math.min`/`Math.max` rather than ternaries, which this project usually
// avoids because `Math.max(NaN, 0)` is NaN where a ternary yields 0. Safe
// here, and only here, because every value reaching this has been through
// `whole()` and is therefore finite.
const clamp = (value: number, low: number, high: number): number => (
  Math.min(Math.max(value, low), high)
);

/**
 * Hold the state a scrollable widget needs.
 *
 * @example
 * ```js
 * import { createScrollable } from 'ansimax';
 *
 * const list = createScrollable({ rows: 500 }, { height: 10, margin: 2 });
 *
 * list.moveTo(20);
 * list.viewport.start;        // 13 — the margin kept two rows of context
 * list.viewport.end;          // 23
 *
 * list.setContent({ rows: 5 });
 * list.cursor;                // 4 — clamped to content that shrank
 * ```
 *
 * @since 1.12.0
 */
export const createScrollable = (
  content: ScrollableContent,
  options: ScrollableOptions,
): Scrollable => {
  let rows = Math.max(0, whole(content?.rows, 0));
  let contentWidth = Math.max(0, whole(content?.width, 0));

  let height = Math.max(1, whole(options?.height, 1));
  const viewWidth = Math.max(0, whole(options?.viewWidth, 0));
  const margin = Math.max(0, whole(options?.margin, 0));
  const wrap = options?.wrap === true;
  // One row of overlap, so the line the eye stopped on is still on screen
  // after a page — the convention every pager follows.
  const pageSize = (): number => Math.max(1, whole(options?.pageSize, Math.max(1, height - 1)));

  let cursorRaw = 0;
  let column = 0;
  // Set by `scrollRows` when the wheel moves the window away from the cursor,
  // and cleared the moment the cursor moves, which is what lets a wheel
  // scroll past the cursor without dragging it along.
  let detached: number | null = null;

  const lastRow = (): number => Math.max(0, rows - 1);
  const cursor = (): number => clamp(cursorRaw, 0, lastRow());
  const maxColumn = (): number => (
    viewWidth <= 0 ? 0 : Math.max(0, contentWidth - viewWidth)
  );

  const viewportNow = (): Viewport => {
    const view = windowOf({ total: rows, height, cursor: cursor(), margin });
    if (detached === null) return view;
    // A detached window still has to be a window into THIS content, so it is
    // clamped the same way rather than trusted.
    const start = clamp(detached, 0, Math.max(0, rows - height));
    const end = Math.min(rows, start + height);
    return {
      start,
      end,
      size: end - start,
      total: rows,
      atTop: start === 0,
      atBottom: end >= rows,
    };
  };

  const setCursor = (next: number): boolean => {
    const before = cursor();
    const limit = lastRow();
    let target = next;
    if (wrap && rows > 0) {
      target = ((next % rows) + rows) % rows;
    } else {
      target = clamp(next, 0, limit);
    }
    cursorRaw = target;
    detached = null;
    return target !== before;
  };

  return {
    get cursor() { return cursor(); },
    get column() { return clamp(column, 0, maxColumn()); },
    get viewport() { return viewportNow(); },

    setContent(next: ScrollableContent): void {
      rows = Math.max(0, whole(next?.rows, 0));
      contentWidth = Math.max(0, whole(next?.width, 0));
      column = clamp(column, 0, maxColumn());
      if (detached !== null) detached = clamp(detached, 0, Math.max(0, rows - height));
    },

    setHeight(next: number): void {
      height = Math.max(1, whole(next, height));
    },

    moveBy(delta: number): boolean {
      return setCursor(cursor() + whole(delta, 0));
    },

    moveTo(row: number): boolean {
      return setCursor(whole(row, 0));
    },

    scrollBy(delta: number): boolean {
      const before = clamp(column, 0, maxColumn());
      column = clamp(before + whole(delta, 0), 0, maxColumn());
      return column !== before;
    },

    scrollTo(target: number): boolean {
      const before = clamp(column, 0, maxColumn());
      column = clamp(whole(target, 0), 0, maxColumn());
      return column !== before;
    },

    scrollRows(delta: number): boolean {
      const current = detached ?? viewportNow().start;
      const next = clamp(current + whole(delta, 0), 0, Math.max(0, rows - height));
      if (next === current && detached !== null) return false;
      detached = next;
      return next !== current;
    },

    handleKey(event: KeyEvent): boolean {
      if (event === null || typeof event !== 'object') return false;
      const { name } = event;
      // Ctrl and Meta are left alone: they belong to the application, and a
      // container that swallowed Ctrl+C would be the last bug anyone ever found in it.
      if (event.ctrl === true || event.meta === true) return false;
      switch (name) {
        case 'up': return this.moveBy(-1);
        case 'down': return this.moveBy(1);
        case 'left': return this.scrollBy(-1);
        case 'right': return this.scrollBy(1);
        case 'pageup': return this.moveBy(-pageSize());
        case 'pagedown': return this.moveBy(pageSize());
        case 'home': return this.moveTo(0);
        case 'end': return this.moveTo(lastRow());
        default: return false;
      }
    },

    reset(): void {
      cursorRaw = 0;
      column = 0;
      detached = null;
    },
  };
};

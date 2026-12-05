/**
 * ansimax/tui/viewport — which slice of a long list to draw, Phase 9.
 *
 * A list of ten thousand rows in a twenty-row window is nine thousand nine
 * hundred and eighty rows of wasted work per frame, every frame. The fix is
 * not to draw them faster: it is to not draw them. This decides which slice
 * is on screen, in constant time, so a view can slice its data and render
 * only that — the frame's cost becomes the window's height rather than the
 * data's length.
 *
 * It is arithmetic over four numbers and nothing else: no state, no scroll
 * offset to keep in sync, no feedback between the view and the data. The
 * window is *derived* from where the cursor is, so it cannot drift out of
 * agreement with the selection — the bug every stateful scroll offset
 * eventually has.
 *
 * ```js
 * import { viewport, signal } from 'ansimax';
 *
 * const rows = Array.from({ length: 10_000 }, (_, i) => `row ${i}`);
 * const cursor = signal(0);
 *
 * const list = {
 *   id: 'list',
 *   focusable: true,
 *   view: ({ height }) => {
 *     const win = viewport({ total: rows.length, height, cursor: cursor.get() });
 *     return rows.slice(win.start, win.end)
 *       .map((row, i) => `${win.start + i === cursor.get() ? '▸' : ' '} ${row}`);
 *   },
 *   keys: {
 *     down: () => { cursor.update((n) => Math.min(rows.length - 1, n + 1)); return true; },
 *     up: () => { cursor.update((n) => Math.max(0, n - 1)); return true; },
 *   },
 * };
 * ```
 *
 * @module
 * @since 1.10.3
 */

/** What to fit, and where the selection is. */
export interface ViewportRequest {
  /** How many rows the list has in all. */
  total: number;
  /** How many rows are on screen. */
  height: number;
  /** The selected row, as an index into the whole list. Default `0`. */
  cursor?: number;
  /**
   * Rows to keep visible beyond the cursor before scrolling. Default `0`.
   *
   * A margin of two starts scrolling two rows before the cursor reaches the
   * edge, so there is always context in the direction of travel. It is
   * clamped to what the window can spare: a margin on both sides needs
   * `2·margin + 1` rows to hold the cursor between them, so anything larger
   * would ask the window to scroll past itself and never settle.
   */
  margin?: number;
}

/** The slice to draw, and where it sits in the list. */
export interface Viewport {
  /** First visible row, as an index into the whole list. */
  start: number;
  /** One past the last visible row — `slice(start, end)` is the window. */
  end: number;
  /** How many rows are visible: `end - start`. */
  size: number;
  /** The list's length, carried so a scrollbar needs nothing else. */
  total: number;
  /** True when the window is against the top of the list. */
  atTop: boolean;
  /** True when the window is against the bottom. */
  atBottom: boolean;
}

const whole = (value: number | undefined, fallback: number): number => (
  Number.isFinite(value) ? Math.trunc(value as number) : fallback
);

/**
 * The slice of a list that should be on screen.
 *
 * The window is placed so the cursor is inside it, scrolling by the least
 * that achieves that — which is what makes movement feel like the list is
 * holding still rather than jumping. It moves only when the cursor would
 * otherwise leave, so walking through the middle of a window scrolls nothing.
 *
 * Everything degenerate answers rather than throwing: a height past the end
 * of the list gives the whole list, a cursor outside it is clamped in, and a
 * total or height of zero gives an empty window at `0`.
 *
 * @example
 * ```js
 * import { viewport } from 'ansimax';
 *
 * viewport({ total: 100, height: 10, cursor: 0 });
 * // → { start: 0, end: 10, size: 10, total: 100, atTop: true, atBottom: false }
 *
 * viewport({ total: 100, height: 10, cursor: 99 }).start;   // → 90
 * viewport({ total: 100, height: 10, cursor: 50, margin: 3 }).start;   // → 44
 * viewport({ total: 4, height: 10, cursor: 2 });
 * // → { start: 0, end: 4, size: 4, total: 4, atTop: true, atBottom: true }
 * ```
 *
 * @since 1.10.3
 */
export const viewport = (request: ViewportRequest): Viewport => {
  const total = Math.max(0, whole(request.total, 0));
  const height = Math.max(0, whole(request.height, 0));
  const size = Math.min(total, height);

  if (size === 0) {
    // Nothing is visible, which is the top of the list but only the bottom of
    // it when there is no list: `atBottom` means the window reaches the end,
    // and an empty window over five rows plainly does not.
    return { start: 0, end: 0, size: 0, total, atTop: true, atBottom: total === 0 };
  }

  const cursor = Math.min(total - 1, Math.max(0, whole(request.cursor, 0)));
  const margin = Math.min(
    Math.max(0, whole(request.margin, 0)),
    Math.floor((size - 1) / 2),
  );

  // Scroll by the least that puts the cursor inside the window, margin
  // included: pull `start` down far enough to show `cursor + margin`, then up
  // far enough to show `cursor - margin`. Clamping to the list last is what
  // makes the margin vanish at the ends rather than leaving a gap there.
  let start = Math.max(0, cursor + margin - size + 1);
  start = Math.min(start, Math.max(0, cursor - margin));
  start = Math.min(start, total - size);
  const end = start + size;

  return { start, end, size, total, atTop: start === 0, atBottom: end === total };
};

/** Where a scrollbar's thumb sits within a track. */
export interface ScrollbarThumb {
  /** First row of the thumb, as an index into the track. */
  start: number;
  /** How many rows the thumb covers, at least one. */
  size: number;
}

/**
 * Where a scrollbar's thumb goes for a window, in track rows.
 *
 * Returns `null` when the list fits, because a list that fits needs no
 * scrollbar and a full-height thumb says nothing — reserving a column for one
 * is then a column wasted.
 *
 * Two deliberate choices. The thumb is **at least one row** tall, so a long
 * list still shows something. And when the window is somewhere in the middle,
 * the thumb is kept **off both extremes** even if the proportion rounds to
 * one: on a ten-row track over a thousand-row list each track row stands for
 * a hundred rows, so row 5 rounds to the very top, and a scrollbar that says
 * "at the top" when it is not is worse than one that is a row out.
 *
 * @example
 * ```js
 * import { viewport, scrollbar } from 'ansimax';
 *
 * scrollbar(viewport({ total: 100, height: 10, cursor: 50 }), 10);
 * // → { start: 4, size: 1 }   — draw '█' there and '│' on the rest
 *
 * scrollbar(viewport({ total: 100, height: 10, cursor: 0 }), 10);
 * // → { start: 0, size: 1 }   — only the top when the window is at the top
 *
 * scrollbar(viewport({ total: 5, height: 10, cursor: 0 }), 10);
 * // → null                    — it all fits
 * ```
 *
 * @since 1.10.3
 */
export const scrollbar = (
  window: Viewport, track: number,
): ScrollbarThumb | null => {
  const rows = Math.max(0, whole(track, 0));
  const { size, total, start } = window;
  if (rows === 0 || size === 0 || size >= total) return null;

  const thumb = Math.min(rows, Math.max(1, Math.round((size / total) * rows)));
  const span = rows - thumb;
  if (span <= 0) return { start: 0, size: thumb };

  if (window.atTop) return { start: 0, size: thumb };
  if (window.atBottom) return { start: span, size: thumb };

  const scrollable = total - size;
  const at = Math.round((start / scrollable) * span);
  // Mid-list, so keep it off both ends — but only where there is room to:
  // a span of 1 has no interior and the proportion has to stand.
  if (span === 1) return { start: at, size: thumb };
  return { start: Math.min(Math.max(1, at), span - 1), size: thumb };
};

/**
 * ansimax/tui/widgets/split — a divider you can drag, Phase 17.
 *
 * The widget that needed both halves of this release and could not have been
 * written before either one. It needs **pointer capture** from the gesture
 * tracker, because the pointer leaves the one-cell divider on the first pixel
 * of the drag and every later report lands on a pane — call that a drag of the
 * pane and the divider stops moving the moment it starts. And it needs the
 * **sizing engine**, because what a drag changes is not pixels on a screen, it
 * is the size of a box, which the layout then resolves along with everything
 * else.
 *
 * So the widget owns one number — where the divider sits — and hands out a
 * {@link SplitSizes} for the caller's two panes. Dragging edits the number and
 * the layout does the rest.
 *
 * @module
 * @since 1.13.0
 */

import type { KeyEvent } from '../../input/index.js';
import { BOX_CHARS, type BoxCharStyle } from '../../utils/box-chars.js';
import type { NodeGestureEvent, NodeSpec } from '../component.js';
import { reportChange, type Widget, type WidgetOptions, wired } from '../widget.js';
import { cursorPart, part } from './shared.js';

const whole = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback
);

/** @since 1.13.0 */
export interface SplitOptions extends WidgetOptions<number> {
  /** `'columns'` for a vertical divider, `'rows'` for a horizontal one. Default `'columns'`. */
  layout?: 'rows' | 'columns';
  /** Cells the whole split has. Needed to turn a drag into a size. */
  total?: number;
  /** Where the divider starts, in cells from the leading edge. Default half. */
  at?: number;
  /** Smallest either pane may get. Default `1`. */
  min?: number;
  /** How far an arrow key moves it. Default `1`. */
  step?: number;
  /** Divider glyphs, from the shared box table. Default `'single'`. */
  style?: BoxCharStyle;
  /** Called while dragging as well as after, so a caller can redraw live. */
  onResize?: (at: number) => void;
}

/** What the caller gives its two panes. @since 1.13.0 */
export interface SplitSizes {
  /** The leading pane's size in cells. */
  first: number;
  /** The trailing pane's size in cells. */
  second: number;
  /** Always 1 — the divider itself. */
  divider: 1;
}

/** @since 1.13.0 */
export interface Split extends Widget<number> {
  /** Where the divider is, in cells from the leading edge. */
  readonly at: number;
  /** The total it is dividing. */
  readonly total: number;
  /** Move the divider, clamped so neither pane goes under the minimum. */
  setAt(at: number): void;
  /** Tell it the space changed, keeping the divider in proportion. */
  setTotal(total: number): void;
  /** The sizes to give the two panes. */
  sizes(): SplitSizes;
  /** The divider's own node, which is what carries the drag. */
  readonly divider: NodeSpec;
}

/**
 * A resizable split.
 *
 * The widget draws only the divider. The panes are the caller's, which is the
 * right division of labour: a split that owned its children would have to know
 * how to lay them out, and the layout engine already does.
 *
 * @example
 * ```js
 * import { createSplit } from 'ansimax';
 *
 * const split = createSplit({ total: 80, at: 24, min: 10 });
 * split.sizes();            // { first: 24, second: 55, divider: 1 }
 *
 * split.setAt(5);           // below the minimum
 * split.at;                 // 10 — clamped, not refused
 * ```
 *
 * @since 1.13.0
 */
export const createSplit = (options: SplitOptions = {}): Split => {
  const columns = options?.layout !== 'rows';
  const min = Math.max(0, whole(options?.min, 1));
  const step = Math.max(1, whole(options?.step, 1));
  const style = BOX_CHARS[options?.style as BoxCharStyle] ? (options.style as BoxCharStyle) : 'single';
  const glyph = columns ? BOX_CHARS[style].v : BOX_CHARS[style].h;

  let total = Math.max(0, whole(options?.total, 0));
  let at = clamp(whole(options?.at, Math.floor(total / 2)));

  function clamp(value: number): number {
    // The divider takes a cell, so the two panes share `total - 1`. With too
    // little room for both minimums the split is simply halved: refusing to
    // position it at all would leave the caller with no sizes.
    const room = Math.max(0, total - 1);
    if (room < min * 2) return Math.floor(room / 2);
    return Math.min(room - min, Math.max(min, value));
  }

  const move = (next: number): void => {
    const was = at;
    at = clamp(next);
    if (reportChange(was, at, options?.onChange)) options?.onResize?.(at);
  };

  // Where the pointer was when the drag began, and where the divider was then.
  // A drag reports absolute positions, so the delta has to come from somewhere.
  let grabFrom = 0;
  let grabAt = 0;

  const divider: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: true,
    ...(columns ? { width: 1 } : { height: 1 }),
    view: (ctx) => {
      const mark = ctx.focused ? cursorPart(ctx, glyph) : part(ctx, 'rule', glyph);
      return columns
        ? Array.from({ length: Math.max(1, ctx.height) }, () => mark).join('\n')
        : mark.repeat(Math.max(1, ctx.width));
    },
    onDrag: (event: NodeGestureEvent) => {
      const position = columns ? event.at.x : event.at.y;
      if (event.phase === 'start') {
        // From where the button went down. By the time a press counts as a drag
        // the pointer has already moved, and measuring from there loses it.
        const from = event.from ?? event.at;
        grabFrom = columns ? from.x : from.y;
        grabAt = at;
      }
      // `move` and `end` both land on whatever is under the pointer, which is
      // a pane and not the divider — the gesture tracker's capture is what
      // routes them here anyway, and why this works at all.
      move(grabAt + (position - grabFrom));
      return true;
    },
  };

  return wired({
    get spec(): NodeSpec {
      return divider;
    },
    get divider(): NodeSpec {
      return divider;
    },
    get value(): number {
      return at;
    },
    get at(): number {
      return at;
    },
    get total(): number {
      return total;
    },

    sizes(): SplitSizes {
      const room = Math.max(0, total - 1);
      const first = Math.min(at, room);
      return { first, second: Math.max(0, room - first), divider: 1 };
    },

    setAt(next: number): void {
      move(whole(next, at));
    },

    setTotal(next: number): void {
      const before = total;
      total = Math.max(0, whole(next, total));
      // Keep the divider where it was in proportion, so a terminal resize does
      // not collapse a sidebar that was comfortable at the old width.
      if (before > 1 && total > 1) move(Math.round((at * (total - 1)) / (before - 1)));
      else move(at);
    },

    handleKey(event: KeyEvent): boolean {
      if (event === null || typeof event !== 'object' || event.ctrl || event.meta) return false;
      const back = columns ? 'left' : 'up';
      const forward = columns ? 'right' : 'down';
      if (event.name === back) {
        move(at - step);
        return true;
      }
      if (event.name === forward) {
        move(at + step);
        return true;
      }
      if (event.name === 'home') {
        move(0);
        return true;
      }
      if (event.name === 'end') {
        move(total);
        return true;
      }
      return false;
    },

    reset(): void {
      move(whole(options?.at, Math.floor(total / 2)));
    },
  }, 'split', options);
};

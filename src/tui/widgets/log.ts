/**
 * ansimax/tui/widgets/log — a pane that follows the tail, Phase 17.
 *
 * The widget everybody writes and almost everybody gets wrong in the same
 * place. Appending lines and drawing the last screenful is the easy part. The
 * part that decides whether it is usable is **follow mode**:
 *
 * - While pinned to the bottom, new lines scroll it. That is what a log is for.
 * - The moment the reader scrolls up, it stops following. Nothing is more
 *   hostile than a pane that yanks you back to the tail while you are reading
 *   what just went wrong.
 *  - Scrolling back to the bottom resumes following, without a key for it.
 *
 * The buffer is a ring with a cap, because a log pane in a process that runs
 * for a week is otherwise a memory leak with a nice border. Dropping from the
 * front also means the scroll offset has to move with it, or the view jumps by
 * however many lines were discarded.
 *
 * @module
 * @since 1.13.0
 */

import type { KeyEvent } from '../../input/index.js';
import { padEnd, truncateAnsi, visibleLen, wrapAnsi } from '../../utils/helpers.js';
import type { NodeSpec } from '../component.js';
import type { Widget, WidgetOptions } from '../widget.js';
import { wired } from '../widget.js';

const whole = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback
);

/** @since 1.13.0 */
export interface LogViewOptions extends WidgetOptions<readonly string[]> {
  /** Lines it starts with. */
  lines?: readonly string[];
  /** How many lines to keep. Older ones are dropped. Default `1000`. */
  limit?: number;
  /** Visible rows, when the node does not size it. Default `10`. */
  height?: number;
  /** Width, when the node does not size it. Default `80`. */
  width?: number;
  /** Wrap a line too long for the pane instead of cutting it. Default `false`. */
  wrap?: boolean;
  /** Start pinned to the tail. Default `true`. */
  follow?: boolean;
  /** Called when following turns on or off, for a "jump to end" affordance. */
  onFollowChange?: (following: boolean) => void;
}

/** @since 1.13.0 */
export interface LogView extends Widget<readonly string[]> {
  /** Add lines. A string containing newlines is split. */
  append(...lines: readonly string[]): void;
  /** Throw everything away. */
  clear(): void;
  /** Whether it is pinned to the tail. */
  readonly following: boolean;
  /** Pin to the tail, or let go. */
  setFollow(following: boolean): void;
  /** How many lines are held. */
  readonly length: number;
  /** The first visible line's index. */
  readonly offset: number;
  /** Move the window. Reaching the bottom resumes following. */
  scrollTo(offset: number): void;
  scrollBy(delta: number): void;
  /** The rows as drawn, window only. */
  render(width?: number, height?: number): string[];
}

/**
 * A scrollback pane.
 *
 * @example
 * ```js
 * import { createLogView } from 'ansimax';
 *
 * const log = createLogView({ height: 3, width: 20, limit: 500 });
 * log.append('started', 'listening on 8080');
 * log.render();
 * // [ 'started             ', 'listening on 8080   ', '                    ' ]
 *
 * log.scrollBy(-1);      // the reader looks back
 * log.following;         // false — new lines no longer move the view
 * ```
 *
 * @since 1.13.0
 */
export const createLogView = (options: LogViewOptions = {}): LogView => {
  const limit = Math.max(1, whole(options?.limit, 1000));
  const height = Math.max(1, whole(options?.height, 10));
  const width = Math.max(1, whole(options?.width, 80));
  const wrap = options?.wrap === true;

  const lines: string[] = (Array.isArray(options?.lines) ? options.lines : [])
    .filter((line): line is string => typeof line === 'string')
    .flatMap((line) => line.split('\n'));
  let following = options?.follow !== false;
  let offset = 0;

  const report = (next: boolean): void => {
    if (next === following) return;
    following = next;
    options?.onFollowChange?.(following);
  };

  /** The rows the content takes at a width, which wrapping changes. */
  const rowsAt = (w: number): string[] => {
    if (!wrap) return lines;
    const out: string[] = [];
    for (const line of lines) {
      const wrapped = visibleLen(line) <= w ? [line] : wrapAnsi(line, w);
      for (const row of wrapped) out.push(row);
    }
    return out;
  };

  const maxOffset = (w: number, h: number): number =>
    Math.max(0, rowsAt(w).length - h);

  const clampOffset = (w: number, h: number): void => {
    // No lower guard: `maxOffset` never returns a negative, and every writer
    // of `offset` already floors it at zero.
    const limitAt = maxOffset(w, h);
    if (offset > limitAt) offset = limitAt;
  };

  const render = (w = width, h = height): string[] => {
    const rows = rowsAt(w);
    // Following is resolved at draw time rather than on append, so a pane that
    // was never drawn still shows the tail the first time it is.
    if (following) offset = Math.max(0, rows.length - h);
    else clampOffset(w, h);

    const out: string[] = [];
    for (let i = 0; i < h; i++) {
      const line = rows[offset + i] ?? '';
      const shown = visibleLen(line) > w ? truncateAnsi(line, w) : line;
      out.push(padEnd(shown, w));
    }
    return out;
  };

  // The size it was last drawn at. A key moves what is on screen, and the
  // sizes in the options are only what it would be without a box.
  let shown = { width, height };

  const scrollTo = (next: number, w = shown.width, h = shown.height): void => {
    const top = maxOffset(w, h);
    offset = Math.min(Math.max(0, whole(next, 0)), top);
    // Reaching the bottom resumes following, and leaving it stops. No key for
    // it, because asking a reader to press something to see new output is how
    // a log pane goes stale without anyone noticing.
    report(offset >= top);
  };

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: true,
    ...(Number.isFinite(options?.height) ? { height } : {}),
    view: (ctx) => {
      shown = { width: ctx.width, height: ctx.height };
      return render(ctx.width, ctx.height).join('\n');
    },
    onMouse: (event) => {
      if (event.wheel === null) return false;
      const was = offset;
      scrollTo(offset + (event.wheel === 'up' ? -3 : 3));
      return offset !== was;
    },
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): readonly string[] {
      return lines;
    },
    get following(): boolean {
      return following;
    },
    get length(): number {
      return lines.length;
    },
    get offset(): number {
      return offset;
    },

    render,

    append(...incoming: readonly string[]): void {
      const before = lines.length;
      for (const entry of incoming) {
        if (typeof entry !== 'string') continue;
        for (const line of entry.split('\n')) lines.push(line);
      }
      if (lines.length === before) return;

      if (lines.length > limit) {
        const dropped = lines.length - limit;
        lines.splice(0, dropped);
        // The window is an index into the buffer, so discarding from the front
        // moves it — without this the view jumps by however many lines went.
        if (!following) offset = Math.max(0, offset - dropped);
      }
      options?.onChange?.(lines);
    },

    clear(): void {
      if (lines.length === 0) return;
      lines.length = 0;
      offset = 0;
      options?.onChange?.(lines);
    },

    setFollow(next: boolean): void {
      report(next === true);
    },

    scrollTo(next: number): void {
      scrollTo(next);
    },

    scrollBy(delta: number): void {
      scrollTo(offset + whole(delta, 0));
    },

    handleKey(event: KeyEvent): boolean {
      if (event === null || typeof event !== 'object' || event.ctrl || event.meta) return false;
      switch (event.name) {
        case 'up':
          scrollTo(offset - 1);
          return true;
        case 'down':
          scrollTo(offset + 1);
          return true;
        case 'pageup':
          scrollTo(offset - shown.height);
          return true;
        case 'pagedown':
          scrollTo(offset + shown.height);
          return true;
        case 'home':
          scrollTo(0);
          return true;
        case 'end':
          // Explicitly back to the tail, which also turns following on.
          scrollTo(Number.MAX_SAFE_INTEGER);
          return true;
        default:
          return false;
      }
    },

    reset(): void {
      lines.length = 0;
      for (const line of Array.isArray(options?.lines) ? options.lines : []) {
        if (typeof line === 'string') lines.push(line);
      }
      offset = 0;
      following = options?.follow !== false;
      options?.onChange?.(lines);
    },
  }, 'log', options);
};

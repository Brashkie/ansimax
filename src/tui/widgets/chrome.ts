/**
 * ansimax/tui/widgets/chrome — the bar and the notices, Phase 17.
 *
 * Two widgets that report rather than accept: a status bar along an edge and
 * the toasts that appear over it. Neither takes focus, which is the thing they
 * have in common and the reason they are here together — a Tab stop on a status
 * bar is a Tab stop nobody wanted.
 *
 * @module
 * @since 1.13.0
 */

import { padEnd, truncateAnsi, visibleLen } from '../../utils/helpers.js';
import type { NodeSpec } from '../component.js';

const whole = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback
);

// ── status bar ───────────────────────────────────────────────────────────

/** @since 1.13.0 */
export interface StatusBarOptions {
  /** Pinned to the leading edge, in order. */
  left?: readonly string[];
  /** Centred in the *bar*, not between the sides. */
  center?: readonly string[];
  /** Pinned to the trailing edge. */
  right?: readonly string[];
  /** Put between the segments of a group. Default `' │ '`. */
  separator?: string;
  /** Filled into the space no segment covers. Default `' '`. */
  fill?: string;
  id?: string;
}

/** @since 1.13.0 */
export interface StatusBar {
  readonly spec: NodeSpec;
  /** Replace a group. Omitted groups are left alone. */
  set(groups: { left?: readonly string[]; center?: readonly string[]; right?: readonly string[] }): void;
  /** The bar as one row at a width. */
  render(width: number): string;
}

const joinGroup = (parts: readonly string[] | undefined, separator: string): string =>
  (Array.isArray(parts) ? parts.filter((p) => typeof p === 'string' && p !== '') : []).join(separator);

/**
 * One row of status along an edge.
 *
 * The centre group is centred **in the bar**, not in the gap between the left
 * and right groups. Those are different the moment the two sides are different
 * lengths, and centring in the gap is what makes a clock drift as the left side
 * changes — the thing that looks wrong without anyone being able to say why.
 *
 * When the three groups cannot all fit, the centre goes first and then the
 * right: what a status bar is for is the thing pinned to the leading edge.
 *
 * @example
 * ```js
 * import { createStatusBar } from 'ansimax';
 *
 * const bar = createStatusBar({ left: ['main.ts'], right: ['12:04'] });
 * bar.render(24);
 * // 'main.ts            12:04'
 * ```
 *
 * @since 1.13.0
 */
export const createStatusBar = (options: StatusBarOptions = {}): StatusBar => {
  const separator = typeof options?.separator === 'string' ? options.separator : ' │ ';
  const fillChar = typeof options?.fill === 'string' && options.fill !== ''
    ? [...options.fill][0] as string
    : ' ';

  let left = Array.isArray(options?.left) ? [...options.left] : [];
  let center = Array.isArray(options?.center) ? [...options.center] : [];
  let right = Array.isArray(options?.right) ? [...options.right] : [];

  const render = (width: number): string => {
    const w = Math.max(0, whole(width, 0));
    if (w === 0) return '';

    const l = joinGroup(left, separator);
    const c = joinGroup(center, separator);
    const r = joinGroup(right, separator);

    const row = Array.from({ length: w }, () => fillChar);
    const put = (text: string, start: number): void => {
      if (text === '') return;
      const cut = visibleLen(text) > w ? truncateAnsi(text, w) : text;
      let at = Math.max(0, start);
      // Written per cell so a later group overwrites an earlier one where they
      // collide, which is what gives the drop order below its meaning.
      for (const ch of cut) {
        // Unreachable from the three call sites below — each starts a group
        // where its own length fits — and kept as a shape so a fourth caller
        // cannot write off the end of the row.
        /* istanbul ignore next -- @preserve: unreachable, see above */
        if (at >= w) break;
        row[at] = ch;
        at += visibleLen(ch) || 1;
      }
    };

    // Dropped in reverse order of importance, so the leading edge survives.
    put(r, w - visibleLen(r));
    put(c, Math.floor((w - visibleLen(c)) / 2));
    put(l, 0);
    return row.join('');
  };

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    height: 1,
    // No `focusable`: a Tab stop on a status bar is a Tab stop nobody wanted.
    view: (ctx) => render(ctx.width),
  };

  return {
    get spec(): NodeSpec {
      return spec;
    },
    render,
    set(groups): void {
      if (Array.isArray(groups?.left)) left = [...groups.left];
      if (Array.isArray(groups?.center)) center = [...groups.center];
      if (Array.isArray(groups?.right)) right = [...groups.right];
    },
  };
};

// ── toasts ───────────────────────────────────────────────────────────────

/** What a notice is about. @since 1.13.0 */
export type ToastKind = 'info' | 'success' | 'warning' | 'error';

/** @since 1.13.0 */
export interface Toast {
  id: number;
  text: string;
  kind: ToastKind;
  /** When it stops being shown, on the same clock as `now`. */
  until: number;
}

/** @since 1.13.0 */
export interface ToastsOptions {
  /** How long a notice stays, in milliseconds. Default `4000`. */
  duration?: number;
  /** How many are shown at once; older ones are dropped. Default `3`. */
  max?: number;
  /** Marks drawn before the text, by kind. */
  marks?: Partial<Record<ToastKind, string>>;
  /**
   * The clock. Default `Date.now`.
   *
   * Injected for the same reason the gesture tracker injects it: a widget that
   * owns a timer is a widget that cannot be tested without waiting, and one
   * that keeps the process alive after the app has stopped.
   */
  now?: () => number;
  id?: string;
}

/** @since 1.13.0 */
export interface Toasts {
  readonly spec: NodeSpec;
  /** Show a notice. Returns its id. */
  show(text: string, kind?: ToastKind, duration?: number): number;
  /** Take one down early. */
  dismiss(id: number): boolean;
  /** Take them all down. */
  clear(): void;
  /** The notices still live, oldest first. */
  active(): readonly Toast[];
  /** The rows as drawn. */
  render(width: number): string[];
}

/**
 * Marks that measure one cell.
 *
 * `✓` and `✗` are the obvious choices and both measure **two**: they are
 * East-Asian-ambiguous, and this library resolves ambiguous width to 2, which
 * is the conservative answer — reserving a cell too many leaves a gap, while
 * reserving one too few overlaps the next column. Correct, and it would put a
 * one-cell hole in every success notice. These are the nearest glyphs that
 * measure what they look like.
 */
const DEFAULT_MARKS: Record<ToastKind, string> = {
  info: 'i',
  success: '√',
  warning: '!',
  error: 'x',
};

/**
 * Transient notices, stacked.
 *
 * Expiry happens **on read**, not on a timer. A notice does not need to
 * disappear at the instant it expires — it needs to be gone the next time the
 * frame is drawn, and resolving it that way means no timer to clear, no
 * callback firing into a stopped app, and a test that can advance the clock by
 * a number instead of by waiting.
 *
 * That does mean a notice stays on screen until something else causes a
 * redraw. An application that wants them to vanish on their own schedules a
 * redraw, which it is already doing for its animations.
 *
 * @example
 * ```js
 * import { createToasts } from 'ansimax';
 *
 * let clock = 0;
 * const toasts = createToasts({ duration: 1000, now: () => clock });
 * toasts.show('Saved', 'success');
 * toasts.active().length;   // 1
 *
 * clock = 1500;
 * toasts.active().length;   // 0 — expired on read
 * ```
 *
 * @since 1.13.0
 */
export const createToasts = (options: ToastsOptions = {}): Toasts => {
  const duration = Math.max(0, whole(options?.duration, 4000));
  const max = Math.max(1, whole(options?.max, 3));
  const clock = typeof options?.now === 'function' ? options.now : Date.now;
  const marks: Record<ToastKind, string> = { ...DEFAULT_MARKS, ...(options?.marks ?? {}) };

  let live: Toast[] = [];
  let nextId = 1;

  const active = (): Toast[] => {
    const at = clock();
    live = live.filter((toast) => toast.until > at);
    return live;
  };

  const render = (width: number): string[] => {
    const w = Math.max(0, whole(width, 0));
    if (w === 0) return [];
    return active().map((toast) => {
      const mark = marks[toast.kind] ?? '';
      const body = mark === '' ? toast.text : `${mark} ${toast.text}`;
      const shown = visibleLen(body) > w ? truncateAnsi(body, w) : body;
      return padEnd(shown, w);
    });
  };

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    view: (ctx) => render(ctx.width).join('\n'),
  };

  return {
    get spec(): NodeSpec {
      return spec;
    },
    render,
    active,

    show(text: string, kind: ToastKind = 'info', ms?: number): number {
      const id = nextId++;
      const life = Math.max(0, whole(ms, duration));
      active().push({
        id,
        text: typeof text === 'string' ? text : '',
        kind: marks[kind] === undefined ? 'info' : kind,
        until: clock() + life,
      });
      // Newest wins: a notice that arrived while three were up is the one the
      // reader is waiting for.
      if (live.length > max) live.splice(0, live.length - max);
      return id;
    },

    dismiss(id: number): boolean {
      const before = active().length;
      live = live.filter((toast) => toast.id !== id);
      return live.length !== before;
    },

    clear(): void {
      live = [];
    },
  };
};

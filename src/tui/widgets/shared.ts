/**
 * The few drawing rules every widget follows.
 *
 * One copy, because the second is where they start to disagree: two widgets on
 * the same row whose highlight stops at different columns look like a bug in
 * the terminal.
 *
 * @module
 * @since 1.14.0
 */

import type { KeyEvent } from '../../input/index.js';
import type { ViewContext } from '../component.js';
import { padEnd, truncateAnsi, visibleLen } from '../../utils/helpers.js';

const MARK_ON = '\x1b[7m';
const MARK_OFF = '\x1b[27m';

/** Reverse video while `on`, untouched otherwise. */
export const highlight = (text: string, on: boolean): string => (
  on ? `${MARK_ON}${text}${MARK_OFF}` : text
);

/**
 * A part of a widget, as the stylesheet draws it — or, with no stylesheet, as
 * `plain` does. A terminal without colour still has to show where you are.
 */
export const part = (
  ctx: ViewContext, name: string, text: string,
  plain: (text: string) => string = (t) => t, state?: readonly string[],
): string => (
  ctx.styled === true && ctx.paint !== undefined ? ctx.paint(name, text, state) : plain(text)
);

/** The row or cell a widget's cursor is on. Quieter while focus is elsewhere. */
export const cursorPart = (ctx: ViewContext, text: string): string => (
  part(ctx, 'cursor', text, (t) => (ctx.focused ? highlight(t, true) : `\x1b[1m${t}\x1b[22m`))
);

/** A label cut to the room there is, never wrapped. */
export const fitLabel = (text: string, room: number): string => {
  if (room <= 0) return '';
  return visibleLen(text) > room ? truncateAnsi(text, room) : text;
};

/**
 * Exactly `width` cells, padded or cut.
 *
 * A view that returns more than it was given is a contract violation even
 * where the layout would clip it: the rectangle in the node tree says one
 * thing and the row says another, and a click lands on neither.
 */
export const exactly = (text: string, width: number): string => (
  padEnd(fitLabel(text, width), width)
);

/** A finite whole number, or `fallback`. */
export const whole = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback
);

/**
 * Tell the application what was chosen, if anything was and it asked.
 *
 * Reports whether it did, which is what makes `Enter` travel on when it did not.
 */
export const announce = (chosen: string | null, tell: ((value: string) => void) | undefined): boolean => {
  if (chosen === null || typeof tell !== 'function') return false;
  tell(chosen);
  return true;
};

/** `row` with the tick box it starts with coloured by whether it is ticked. */
export const ticked = (ctx: ViewContext, row: string, box: string, on: boolean): string => (
  row.startsWith(box) ? part(ctx, on ? 'fill' : 'track', box) + row.slice(box.length) : row
);

/** The id a widget was given, ready to spread into its node. */
export const idOf = (options: { id?: string } | null | undefined): { id?: string } => (
  typeof options?.id === 'string' ? { id: options.id } : {}
);

/** A finite number, or `fallback`. */
export const finite = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? value : fallback
);

/** A key pressed alone, or with `Shift`: with another it is for the application. */
export const plainKey = (event: KeyEvent): boolean => (
  event !== null && typeof event === 'object' && !event.ctrl && !event.meta
);

/** `Space` or `Enter`, which press whatever can be pressed. */
export const pressKey = (event: KeyEvent): boolean => (
  plainKey(event) && (event.name === 'space' || event.name === 'return')
);

/** Answer keys by name. One that is not there, or does nothing, goes on to others. */
export const byName = (moves: Readonly<Record<string, () => boolean>>) => (event: KeyEvent): boolean => (
  plainKey(event) && (moves[event.name]?.() ?? false)
);

/** The next one that can be chosen from `from`, going round, or -1. */
export const nextUsable = (count: number, from: number, delta: number, usable: (index: number) => boolean): number => {
  for (let i = 1; i <= count; i++) {
    const next = (((from + delta * i) % count) + count) % count;
    if (usable(next)) return next;
  }
  return -1;
};

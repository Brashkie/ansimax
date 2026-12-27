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

import { padEnd, truncateAnsi, visibleLen } from '../../utils/helpers.js';

const MARK_ON = '\x1b[7m';
const MARK_OFF = '\x1b[27m';

/** Reverse video while `on`, untouched otherwise. */
export const highlight = (text: string, on: boolean): string => (
  on ? `${MARK_ON}${text}${MARK_OFF}` : text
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

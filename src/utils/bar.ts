/**
 * The bar that `components.progressBar` returns and `loader.progress` draws.
 *
 * @module
 * @since 1.15.2
 */

import { clampPercent, clampPositiveInt, ensureString } from './helpers.js';

export interface BarText {
  width?: number;
  char?: string;
  emptyChar?: string;
  showPercentage?: boolean;
  label?: string;
}

/** `[███░░░]  50% label`, with the full part as `paint` leaves it. */
export const barText = (percent: number, opts: BarText, paint: (full: string) => string): string => {
  const { width = 30, char = '█', emptyChar = '░', showPercentage = true, label = '' } = opts;
  const cells = clampPositiveInt(width, 30);
  const done = clampPercent(percent);
  // Down, never to the nearest: a bar that looks finished is finished.
  const full = Math.floor((done / 100) * cells);
  const of = (given: unknown, fallback: string): string => (
    typeof given === 'string' && given.length > 0 ? given : fallback
  );
  const pct = showPercentage ? ` ${String(Math.round(done)).padStart(3)}%` : '';
  const after = ensureString(label);
  return `[${paint(of(char, '█').repeat(full))}${of(emptyChar, '░').repeat(cells - full)}]${pct}${after === '' ? '' : ` ${after}`}`;
};

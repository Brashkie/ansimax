/**
 * ansimax/utils/painter — drawing over what was drawn before.
 *
 * Everything that moves outside an application does the same thing: go back to
 * where it started, and write again. An animation, a spinner, a sequence of
 * frames, a live region and a prompt each had their own way of going back, and
 * most counted a line as a row. One longer than the terminal takes two, so the
 * next frame landed in the middle of the last and left a piece of it behind,
 * once for every frame.
 *
 * This is the one way. It counts rows as the terminal does, writes only the
 * lines that changed, and when there is not room for all of them shows the last.
 *
 * @module
 * @since 1.15.2
 */

import { cursor, getTerminalHeight, getTerminalWidth, screen, write } from './ansi.js';
import { charWidth, graphemes, stripAnsi, visibleLen } from './helpers.js';

/** Whether every character of a line is one cell wide. */
const narrow = (line: string): boolean => stripAnsi(line).length === visibleLen(line);

/**
 * How many rows a line takes on a terminal `cols` wide.
 *
 * Not its width over `cols`: a character two cells wide does not fit in the last
 * one, and takes the row from there.
 */
export const rowsOf = (line: string, cols: number): number => {
  const wide = visibleLen(line);
  if (wide <= cols) return 1;
  if (narrow(line)) return Math.ceil(wide / cols);
  let rows = 1;
  let at = 0;
  for (const char of graphemes(stripAnsi(line))) {
    const w = Math.max(...[...char].map(charWidth), 0);
    if (at + w > cols) {
      rows++;
      at = 0;
    }
    at += w;
  }
  return rows;
};

/** Where a {@link Painter} writes, and how it starts. */
export interface PainterOptions {
  /** Default stdout. Errors are swallowed: there may be nobody there any more. */
  out?: (text: string) => void;
  /**
   * Start where the cursor is instead of at the left edge, so that something
   * already written on that row stays. Default `false`.
   */
  inline?: boolean;
}

export interface Painter {
  /** Show these lines in place of the ones before. The cursor ends after the last. */
  paint(lines: readonly string[]): void;
  /** The same for the last time: all of them, even if there is not room. */
  finish(lines: readonly string[]): void;
  /** Take away what is there, and leave the cursor where it began. */
  erase(): void;
  /** Leave what is there, and begin again from here. */
  release(): void;
}

/** @since 1.15.2 */
export const createPainter = ({ out = write, inline = false }: PainterOptions = {}): Painter => {
  let shown: readonly string[] = [];
  let heights: number[] = [];
  let cols = 0;
  /** Rows made sure of below the start, for `inline`. */
  let reserved = 0;

  const emit = (text: string): void => {
    try {
      out(text);
    } catch {
      /* the stream is gone, and there is nothing useful left to do */
    }
  };
  const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);

  /** From the end of what is shown to where it began. */
  const back = (rows: number): string => (
    inline ? cursor.restoreCompat() : `\r${rows > 1 ? cursor.up(rows - 1) : ''}`
  );

  /**
   * Make sure there are `rows` rows from the start of an inline region.
   *
   * A saved position is a place on the screen, not in the text, so it is wrong
   * as soon as the screen scrolls. `ESC D` goes down a row, scrolling if it has
   * to and keeping the column; once that has been done as many times as there
   * will be rows, going back up lands on the start wherever it is now.
   */
  const reserve = (rows: number): string => {
    if (!inline || rows <= reserved) return '';
    const first = reserved === 0;
    reserved = rows;
    return `${first ? '' : cursor.restoreCompat()}${'\x1bD'.repeat(rows - 1)}${rows > 1 ? cursor.up(rows - 1) : ''}${cursor.saveCompat()}`;
  };

  const draw = (lines: readonly string[], all: boolean): void => {
    const width = getTerminalWidth();
    let next = lines.length === 0 ? [''] : lines;
    let tall = next.map((line) => rowsOf(line, width));
    // What does not fit cannot be gone back to: only the end of it is shown.
    const room = Math.max(1, getTerminalHeight() - (inline ? 1 : 0));
    let total = sum(tall);
    let hidden = 0;
    while (!all && total > room && hidden < next.length - 1) total -= tall[hidden++] as number;
    if (hidden > 0) {
      next = next.slice(hidden);
      tall = tall.slice(hidden);
    }

    const begun = shown.length > 0;
    // Narrower or wider, the terminal has folded the old lines again.
    if (begun && width !== cols) heights = shown.map((line) => rowsOf(line, width));
    const sameShape = begun && width === cols && next.length === shown.length
      // A wide character that did not fit leaves a cell it never writes, and what
      // was in it stays.
      && next.every((line, i) => tall[i] === heights[i] && (line === shown[i] || tall[i] === 1 || narrow(line)))
      // Where an inline region starts is not known, so neither is where its first
      // line folds. As wide, and with nothing two cells wide, it is in the same place.
      && (!inline || (narrow(next[0] as string) && visibleLen(next[0] as string) === visibleLen(shown[0] as string)));
    if (sameShape && next.every((line, i) => line === shown[i])) return;

    // For the same reason that line may take a row more than it says.
    const extra = reserve(Math.min(total, room) + 1);
    let text = extra;
    if (begun && extra === '') text += back(sum(heights));
    if (begun && !sameShape) text += screen.clearDown();
    next.forEach((line, i) => {
      if (i > 0) text += '\n';
      const h = tall[i] as number;
      if (sameShape && line === shown[i] && !(inline && i === 0)) {
        if (h > 1) text += '\n'.repeat(h - 1);
        return;
      }
      text += line;
      // On a full row the cursor waits on the last cell, and clearing to the
      // end from there would take that one away.
      if (sameShape && !(inline && i === 0) && visibleLen(line) < h * width) text += screen.clearRight();
    });
    emit(text);
    shown = next;
    heights = tall;
    cols = width;
  };

  return {
    paint: (lines) => draw(lines, false),
    finish(lines: readonly string[]): void {
      draw(lines, true);
      shown = [];
      reserved = 0;
    },
    erase(): void {
      if (shown.length === 0) return;
      const width = getTerminalWidth();
      const rows = width === cols ? sum(heights) : sum(shown.map((line) => rowsOf(line, width)));
      emit(back(rows) + screen.clearDown());
      shown = [];
      reserved = 0;
    },
    release(): void {
      shown = [];
      reserved = 0;
    },
  };
};

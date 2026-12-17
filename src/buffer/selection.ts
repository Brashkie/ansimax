/**
 * A selected region of the screen, as a thing rather than an effect.
 *
 * Copying text out of a TUI is the one interaction users expect to work
 * without being told, and it is the one a full-screen program takes away: the
 * terminal's own selection stops being useful the moment the program redraws
 * under it. Giving it back means the program owns the selection, which means
 * the selection has to be a value it can hold.
 *
 * Three pieces, and they are separate on purpose:
 *
 * - {@link selectionSpans} turns a selection into per-row column ranges. That
 *   is the whole geometry, and it is what makes block selection a mode rather
 *   than a rewrite.
 * - {@link applySelection} draws it by inversion, on top of whatever colours
 *   the rows already carry.
 * - {@link selectionText} reads it back, which is what the clipboard wants.
 *
 * Keeping them apart is what lets the drawn selection participate in damage
 * tracking: `applySelection` returns new rows, the differ compares them to
 * the last frame, and only the rows whose selection changed are emitted. A
 * selection that drew itself directly to the terminal would have to redraw
 * the screen to move by one cell.
 *
 * @module
 * @since 1.12.0
 */

import { sliceAnsi, stripAnsi, visibleLen } from '../utils/helpers.js';

/** A cell on the screen, 0-based. @since 1.12.0 */
export interface SelectionPoint {
  /** Column. */
  x: number;
  /** Row. */
  y: number;
}

/**
 * How a selection covers the ground between its two ends.
 *
 * - `stream` — what a text editor does: from the anchor to the end of its
 *   row, every row between in full, and the last row up to the head.
 * - `block` — a rectangle, which is what a column edit or a table wants.
 * - `line` — whole rows, which is what a triple click gives.
 *
 * @since 1.12.0
 */
export type SelectionMode = 'stream' | 'block' | 'line';

/** A selection: where it started, where it is now, and how it fills in. @since 1.12.0 */
export interface Selection {
  /** Where the drag began. May be after `head`; the selection is the same. */
  anchor: SelectionPoint;
  /** Where the pointer is now. */
  head: SelectionPoint;
  /** Default `'stream'`. */
  mode?: SelectionMode;
}

/** One row's selected columns: `[start, end)`. @since 1.12.0 */
export interface SelectionSpan {
  /** Row index. */
  y: number;
  /** First selected column, inclusive. */
  start: number;
  /** One past the last selected column. */
  end: number;
}

const point = (value: SelectionPoint | undefined): SelectionPoint => ({
  x: typeof value?.x === 'number' && Number.isFinite(value.x) ? Math.trunc(value.x) : 0,
  y: typeof value?.y === 'number' && Number.isFinite(value.y) ? Math.trunc(value.y) : 0,
});

/**
 * Put a selection's two ends in reading order.
 *
 * A selection dragged upwards has its anchor below its head, and every
 * consumer would otherwise have to check. Ordering once here is why nothing
 * downstream has a `if (anchor.y > head.y)` in it.
 *
 * @since 1.12.0
 */
export const normalizeSelection = (selection: Selection): { from: SelectionPoint; to: SelectionPoint } => {
  const anchor = point(selection?.anchor);
  const head = point(selection?.head);
  if (anchor.y < head.y || (anchor.y === head.y && anchor.x <= head.x)) {
    return { from: anchor, to: head };
  }
  return { from: head, to: anchor };
};

/** True when the selection covers no cells at all. @since 1.12.0 */
export const isSelectionEmpty = (selection: Selection): boolean => {
  const { from, to } = normalizeSelection(selection);
  return from.x === to.x && from.y === to.y && (selection?.mode ?? 'stream') !== 'line';
};

/**
 * The columns each row contributes, as `[start, end)` ranges.
 *
 * `rowWidths` gives the visible width of each row, which is what decides
 * where a `stream` selection stops on a row that is shorter than the one
 * below it. A row the selection does not touch produces no span.
 *
 * @example
 * ```js
 * import { selectionSpans } from 'ansimax';
 *
 * const widths = [10, 10, 10];
 * selectionSpans({ anchor: { x: 3, y: 0 }, head: { x: 5, y: 2 } }, widths);
 * // [ { y: 0, start: 3, end: 10 }, { y: 1, start: 0, end: 10 }, { y: 2, start: 0, end: 5 } ]
 *
 * selectionSpans({ anchor: { x: 3, y: 0 }, head: { x: 5, y: 2 }, mode: 'block' }, widths);
 * // [ { y: 0, start: 3, end: 5 }, { y: 1, start: 3, end: 5 }, { y: 2, start: 3, end: 5 } ]
 * ```
 *
 * @since 1.12.0
 */
export const selectionSpans = (
  selection: Selection,
  rowWidths: readonly number[],
): SelectionSpan[] => {
  if (!Array.isArray(rowWidths) || rowWidths.length === 0) return [];
  const mode: SelectionMode = selection?.mode ?? 'stream';
  const { from, to } = normalizeSelection(selection);
  const lastRow = rowWidths.length - 1;
  const top = Math.max(0, Math.min(from.y, lastRow));
  const bottom = Math.max(0, Math.min(to.y, lastRow));
  if (from.y > lastRow || to.y < 0) return [];

  const spans: SelectionSpan[] = [];
  const widthOf = (y: number): number => {
    const width = rowWidths[y];
    return typeof width === 'number' && Number.isFinite(width) && width > 0 ? Math.trunc(width) : 0;
  };

  if (mode === 'line') {
    for (let y = top; y <= bottom; y++) spans.push({ y, start: 0, end: widthOf(y) });
    return spans;
  }

  if (mode === 'block') {
    // A rectangle takes its columns from the two ends regardless of which was
    // dragged first, so a block dragged right-to-left is the same block.
    const left = Math.max(0, Math.min(from.x, to.x));
    const right = Math.max(from.x, to.x);
    for (let y = top; y <= bottom; y++) {
      const width = widthOf(y);
      const end = Math.min(right, width);
      if (end > left) spans.push({ y, start: left, end });
    }
    return spans;
  }

  for (let y = top; y <= bottom; y++) {
    const width = widthOf(y);
    const start = y === from.y ? Math.max(0, Math.min(from.x, width)) : 0;
    const end = y === to.y ? Math.max(0, Math.min(to.x, width)) : width;
    if (end > start) spans.push({ y, start, end });
  }
  return spans;
};

/** How a selection is drawn. @since 1.12.0 */
export interface ApplySelectionOptions {
  /**
   * The escape to open the selected run with. Default `'\x1b[7m'`, reverse
   * video.
   *
   * Reverse is the right default because it is the one attribute that is
   * legible against every theme — it takes whatever colours the cell already
   * has and swaps them, so a selection over syntax highlighting stays
   * readable instead of flattening to one colour.
   */
  open?: string;
  /** The escape to close it with. Default `'\x1b[27m'`. */
  close?: string;
}

/**
 * Draw a selection over rows that may already carry colour.
 *
 * The selected run is sliced out with {@link sliceAnsi}, so a selection that
 * starts in the middle of a coloured span keeps that span's colour on both
 * sides of its edge. Only rows the selection touches are rebuilt; the rest
 * are returned by reference, which is what keeps the frame differ from
 * seeing a change where there is none.
 *
 * @example
 * ```js
 * import { applySelection } from 'ansimax';
 *
 * const rows = ['hello world', 'second line'];
 * const drawn = applySelection(rows, { anchor: { x: 6, y: 0 }, head: { x: 6, y: 1 } });
 *
 * drawn[0] === rows[0];   // false — this row holds the selection
 * drawn[1] === rows[1];   // false — the selection reaches into it
 * ```
 *
 * @since 1.12.0
 */
export const applySelection = (
  rows: readonly string[],
  selection: Selection,
  options: ApplySelectionOptions = {},
): string[] => {
  if (!Array.isArray(rows)) return [];
  const open = typeof options.open === 'string' ? options.open : '\x1b[7m';
  const close = typeof options.close === 'string' ? options.close : '\x1b[27m';
  const widths = rows.map((row) => visibleLen(typeof row === 'string' ? row : ''));
  const spans = selectionSpans(selection, widths);
  if (spans.length === 0) return rows.slice();

  const out = rows.slice();
  for (const span of spans) {
    // No type guard: a row that is not a string measures zero, and a row of
    // width zero never produces a span — so one cannot arrive here.
    const row = rows[span.y] as string;
    const before = span.start > 0 ? sliceAnsi(row, 0, span.start) : '';
    const middle = sliceAnsi(row, span.start, span.end);
    const after = sliceAnsi(row, span.end);
    out[span.y] = `${before}${open}${middle}${close}${after}`;
  }
  return out;
};

/**
 * Read the selection back as plain text.
 *
 * Escapes are stripped: what goes on the clipboard is what the user sees, not
 * how it was coloured. Rows are joined with `\n`, and a `block` selection
 * yields one line per row, which is what makes a column of a table paste into
 * a column of a spreadsheet.
 *
 * @example
 * ```js
 * import { selectionText } from 'ansimax';
 *
 * const rows = ['alpha beta', 'gamma delta'];
 * selectionText(rows, { anchor: { x: 6, y: 0 }, head: { x: 5, y: 1 } });
 * // 'beta\ngamma'
 * ```
 *
 * @since 1.12.0
 */
export const selectionText = (rows: readonly string[], selection: Selection): string => {
  if (!Array.isArray(rows)) return '';
  const widths = rows.map((row) => visibleLen(typeof row === 'string' ? row : ''));
  const spans = selectionSpans(selection, widths);
  if (spans.length === 0) return '';
  const lines: string[] = [];
  for (const span of spans) {
    const row = rows[span.y] as string;
    lines.push(stripAnsi(sliceAnsi(row, span.start, span.end)));
  }
  return lines.join('\n');
};

/**
 * The escape that puts text on the system clipboard, OSC 52.
 *
 * This is the only way a program running over SSH can reach the clipboard of
 * the machine the human is sitting at — the copy happens in the terminal
 * emulator, not on the host. Support is wide (iTerm2, kitty, WezTerm, Windows
 * Terminal, Alacritty, foot, and tmux with `set -g set-clipboard on`) and
 * notably absent or off by default in some builds of others, because a
 * program that can write the clipboard unprompted is a real hazard.
 *
 * There is no reply, so a program cannot tell whether it worked. Say what was
 * attempted rather than claiming it was copied.
 *
 * @example
 * ```js
 * import { clipboardEscape } from 'ansimax';
 *
 * clipboardEscape('hi');            // '\x1b]52;c;aGk=\x07'
 * clipboardEscape('hi', { tmux: true });
 * // '\x1bPtmux;\x1b\x1b]52;c;aGk=\x07\x1b\\'
 * ```
 *
 * @since 1.12.0
 */
export const clipboardEscape = (
  text: string,
  options: { readonly tmux?: boolean; readonly target?: 'c' | 'p' } = {},
): string => {
  const value = typeof text === 'string' ? text : '';
  const target = options.target === 'p' ? 'p' : 'c';
  const encoded = base64Utf8(value);
  const body = `\x1b]52;${target};${encoded}\x07`;
  // tmux passes a sequence through only when it is wrapped, and every ESC
  // inside the wrapper has to be doubled or tmux ends the passthrough early.
  if (options.tmux === true) return `\x1bPtmux;${body.replace(/\x1b/g, '\x1b\x1b')}\x1b\\`;
  return body;
};

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** UTF-8 then base64, written out so the module needs no Buffer. */
const base64Utf8 = (text: string): string => {
  const bytes: number[] = [];
  for (const char of text) {
    let code = char.codePointAt(0) as number;
    // `for...of` pairs valid surrogates, so one still standing here is
    // unpaired — a string JavaScript allows and UTF-8 has no encoding for.
    // Every conforming encoder substitutes U+FFFD; emitting the surrogate's
    // own value instead is CESU-8, which is not UTF-8 and would have put
    // bytes on the clipboard that no other program reads back the same way.
    if (code >= 0xd800 && code <= 0xdfff) code = 0xfffd;
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 63));
    else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 63),
        0x80 | ((code >> 6) & 63),
        0x80 | (code & 63),
      );
    }
  }
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] as number;
    const b = i + 1 < bytes.length ? (bytes[i + 1] as number) : 0;
    const c = i + 2 < bytes.length ? (bytes[i + 2] as number) : 0;
    const triple = (a << 16) | (b << 8) | c;
    out += B64[(triple >> 18) & 63] as string;
    out += B64[(triple >> 12) & 63] as string;
    out += i + 1 < bytes.length ? (B64[(triple >> 6) & 63] as string) : '=';
    out += i + 2 < bytes.length ? (B64[triple & 63] as string) : '=';
  }
  return out;
};

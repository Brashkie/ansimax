/**
 * Multi-line editing: a cursor, a selection, word motions and undo.
 *
 * The library could already read a line — `textPrompt` has been doing it
 * since Phase 11. What it could not do is hold a document, and the gap
 * between the two is larger than it looks: a line editor's cursor is a
 * number, and a document's cursor is a position in a structure that the edit
 * itself changes.
 *
 * Three things this gets right that a first attempt usually does not:
 *
 * - **A goal column survives vertical motion.** Move down from column 40
 *   through a short line and back into a long one, and the cursor should
 *   return to column 40, not stay where the short line clamped it. Every
 *   editor does this and nobody notices until it is missing.
 * - **Undo coalesces.** One keystroke is not one undo step; a run of typing
 *   is. Undo that steps back character by character is undo nobody uses.
 * - **An edit with a selection replaces it.** Typing with text selected is
 *   the overwhelmingly common case, and treating the selection as merely a
 *   highlight makes it a surprise every time.
 *
 * The text is held as an array of lines rather than one string with
 * newlines. An insert into a 10,000-line string copies 10,000 lines; into an
 * array of lines it copies one.
 *
 * @module
 * @since 1.12.0
 */

import type { KeyEvent } from '../../input/index.js';
import type { Selection, SelectionPoint } from '../../buffer/selection.js';
import { normalizeSelection } from '../../buffer/selection.js';
import color from '../../colors/index.js';
import { createLexer, isHighlightSupported, tokenColor, type LineSpan } from '../../markdown/syntax.js';
import { graphemes, padEnd, sliceAnsi, visibleLen } from '../../utils/helpers.js';
import type { NodeSpec, ViewContext } from '../component.js';
import { reportChange, type Widget, type WidgetOptions, wired } from '../widget.js';
import { highlight, part } from './shared.js';

/** How a {@link createTextArea} behaves. @since 1.12.0 */
export interface TextAreaOptions extends WidgetOptions<string> {
  /** Starting text. Default `''`. */
  value?: string;
  /** Visible rows. Default `10`. */
  height?: number;
  /** Visible columns. Default `60`. */
  width?: number;
  /**
   * How long a run of typing stays one undo step, in milliseconds.
   * Default `600`.
   */
  undoCoalesceMs?: number;
  /** Largest undo history. Default `200`. */
  undoLimit?: number;
  /**
   * Colour the text as this language: `ts`, `python`, `rust`, `zig` and the
   * rest {@link isHighlightSupported} knows. @since 1.14.1
   */
  language?: string;
  /** Number the lines. Default `false`. @since 1.14.1 */
  lineNumbers?: boolean;
  /** Fold long lines at the edge instead of scrolling sideways. Default `false`. @since 1.14.1 */
  wrap?: boolean;
  /** Move and select, and change nothing. Default `false`. @since 1.14.1 */
  readOnly?: boolean;
  /** Shown while it is empty. @since 1.14.1 */
  placeholder?: string;
  /** Clock, in milliseconds. Default `Date.now`. */
  now?: () => number;
}

/** A document being edited. @since 1.12.0 */
export interface TextArea extends Widget<string> {
  /** Where the cursor is, 0-based. */
  readonly cursor: SelectionPoint;
  /** The selection, or `null` when nothing is selected. */
  readonly selection: Selection | null;
  /** The lines, as the widget holds them. */
  readonly lines: readonly string[];
  /** Replace the whole document. */
  setValue(text: string): void;
  /** Insert text at the cursor, replacing any selection. */
  insert(text: string): void;
  /** Step back one undo entry. */
  undo(): boolean;
  /** Step forward again. */
  redo(): boolean;
  /** The visible window, one string per screen row. */
  render(): string[];
}

interface Snapshot {
  lines: string[];
  cursor: SelectionPoint;
  at: number;
}

const whole = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback
);

const WORD = /[\p{L}\p{N}_]/u;
const VERTICAL: ReadonlySet<string> = new Set(['up', 'down', 'pageup', 'pagedown']);
const MOTIONS: ReadonlySet<string> = new Set([...VERTICAL, 'left', 'right', 'home', 'end']);

/**
 * Where a line may be cut, as offsets into it.
 *
 * The cursor is an offset into a JavaScript string, and a JavaScript string
 * is UTF-16 code units — so moving it by one unit lands inside an emoji and
 * deleting one unit leaves half of one. A user pressing Backspace once
 * expects one *character* gone, and what they mean by a character is a
 * grapheme cluster: `😀` is two units, `👨‍👩‍👧‍👦` is eleven, `é` written as `e`
 * plus a combining accent is two, and all of them are one press.
 *
 * Recomputed per keystroke rather than cached. It is one pass over one line,
 * and a cache would have to be invalidated by every edit — which is every
 * keystroke, so the cache would never be read before it was thrown away.
 */
const boundaries = (line: string): number[] => {
  const out = [0];
  let at = 0;
  for (const cluster of graphemes(line)) {
    at += cluster.length;
    out.push(at);
  }
  return out;
};

/** The last cut point strictly before `x`. */
const before = (line: string, x: number): number => {
  const stops = boundaries(line);
  let previous = 0;
  for (const stop of stops) {
    if (stop >= x) break;
    previous = stop;
  }
  return previous;
};

/**
 * The first cut point strictly after `x`.
 *
 * Every caller checks `x < line.length` first, and `boundaries` always ends
 * at `line.length` — so a later cut point always exists and the fallback is
 * there for the type checker, not for a reachable case.
 */
const after = (line: string, x: number): number => {
  for (const stop of boundaries(line)) if (stop > x) return stop;
  /* istanbul ignore next — unreachable: callers guarantee x < line.length */
  return line.length;
};

/** `x` moved onto the nearest cut point at or before it. */
const snap = (line: string, x: number): number => {
  const stops = boundaries(line);
  let previous = 0;
  for (const stop of stops) {
    if (stop > x) break;
    previous = stop;
  }
  return previous;
};

/**
 * Edit a document.
 *
 * @example
 * ```js
 * import { createTextArea } from 'ansimax';
 *
 * const editor = createTextArea({ value: 'hello world' });
 *
 * editor.insert('!');
 * editor.value;              // '!hello world'
 * editor.undo();
 * editor.value;              // 'hello world'
 * ```
 *
 * @since 1.12.0
 */
export const createTextArea = (options: TextAreaOptions = {}): TextArea => {
  // Stated, these hold; left out, they are whatever box it is given.
  const fixedHeight = Number.isFinite(options?.height);
  const fixedWidth = Number.isFinite(options?.width);
  let height = Math.max(1, whole(options?.height, 10));
  let width = Math.max(1, whole(options?.width, 60));
  const lexer = typeof options?.language === 'string' && isHighlightSupported(options.language)
    ? createLexer(options.language) : null;
  const wrap = options?.wrap === true;
  const readOnly = options?.readOnly === true;
  const placeholder = typeof options?.placeholder === 'string' ? options.placeholder : '';
  const coalesceMs = Math.max(0, whole(options?.undoCoalesceMs, 600));
  const undoLimit = Math.max(1, whole(options?.undoLimit, 200));
  const clock = typeof options?.now === 'function' ? options.now : Date.now;
  const initial = typeof options?.value === 'string' ? options.value : '';

  let lines: string[] = initial.split('\n');
  let cursor: SelectionPoint = { x: 0, y: 0 };
  let anchor: SelectionPoint | null = null;
  // The column the cursor would like to be in, which survives passing
  // through lines too short to hold it.
  let goalColumn = 0;
  // The same for folded text, where it is a column of the row and not of the
  // line. Forgotten by anything that is not a vertical move.
  let goalCell: number | null = null;
  // The first line on screen and, when folding, which of its rows.
  let scrollY = 0;
  let scrollRow = 0;
  /** Columns scrolled off the left. */
  let scrollX = 0;
  // Set by the wheel, which moves the view and leaves the cursor where it is.
  let detached = false;

  const past: Snapshot[] = [];
  const future: Snapshot[] = [];
  let lastEditAt = Number.NEGATIVE_INFINITY;

  const text = (): string => lines.join('\n');
  let lastReported = text();

  const clampPoint = (point: SelectionPoint): SelectionPoint => {
    const y = Math.min(Math.max(0, point.y), lines.length - 1);
    const line = lines[y] as string;
    const x = Math.min(Math.max(0, point.x), line.length);
    // Snapped, so the cursor can never come to rest inside a grapheme —
    // which is the state every later edit would then split.
    return { x: snap(line, x), y };
  };

  // `reportChange` is the widget contract's own answer to this — these two
  // widgets each wrote it out instead of calling it, which is the kind of
  // duplication that makes a contract advisory.
  const announce = (): void => {
    const next = text();
    if (reportChange(lastReported, next, options.onChange)) lastReported = next;
  };

  const snapshot = (): Snapshot => ({
    lines: lines.slice(),
    cursor: { ...cursor },
    at: clock(),
  });

  /**
   * Record a point to come back to — unless the last one is recent enough
   * that this keystroke belongs to the same run of typing.
   */
  const checkpoint = (force = false): void => {
    const now = clock();
    const continues = !force && now - lastEditAt <= coalesceMs && past.length > 0;
    lastEditAt = now;
    if (continues) return;
    past.push(snapshot());
    if (past.length > undoLimit) past.shift();
    future.length = 0;
  };

  const selectionNow = (): Selection | null => (
    anchor === null || (anchor.x === cursor.x && anchor.y === cursor.y)
      ? null
      : { anchor, head: cursor }
  );

  /** Remove the selected span and put the cursor where it was. */
  const deleteSelection = (): boolean => {
    const selection = selectionNow();
    if (selection === null) return false;
    const { from, to } = normalizeSelection(selection);
    const first = lines[from.y] as string;
    const last = lines[to.y] as string;
    lines.splice(from.y, to.y - from.y + 1, first.slice(0, from.x) + last.slice(to.x));
    cursor = { ...from };
    anchor = null;
    return true;
  };

  const insertText = (value: string): void => {
    checkpoint();
    deleteSelection();
    const parts = value.split('\n');
    const line = lines[cursor.y] as string;
    const before = line.slice(0, cursor.x);
    const after = line.slice(cursor.x);
    if (parts.length === 1) {
      lines[cursor.y] = before + (parts[0] as string) + after;
      cursor = { x: cursor.x + (parts[0] as string).length, y: cursor.y };
    } else {
      const inserted = parts.slice();
      inserted[0] = before + (inserted[0] as string);
      const lastPart = inserted[inserted.length - 1] as string;
      inserted[inserted.length - 1] = lastPart + after;
      lines.splice(cursor.y, 1, ...inserted);
      cursor = { x: lastPart.length, y: cursor.y + parts.length - 1 };
    }
    goalColumn = cursor.x;
    announce();
  };

  /** The next word boundary in `direction`, as a position. */
  const wordBoundary = (direction: -1 | 1): SelectionPoint => {
    let { x, y } = cursor;
    const at = (lineIndex: number, column: number): string => (
      (lines[lineIndex] as string)[column] ?? ''
    );
    if (direction < 0) {
      if (x === 0) return y === 0 ? { x: 0, y: 0 } : { x: (lines[y - 1] as string).length, y: y - 1 };
      while (x > 0 && !WORD.test(at(y, x - 1))) x--;
      while (x > 0 && WORD.test(at(y, x - 1))) x--;
      return { x, y };
    }
    const length = (lines[y] as string).length;
    if (x >= length) return y >= lines.length - 1 ? { x: length, y } : { x: 0, y: y + 1 };
    while (x < length && !WORD.test(at(y, x))) x++;
    while (x < length && WORD.test(at(y, x))) x++;
    return { x, y };
  };

  const moveTo = (point: SelectionPoint, extend: boolean): boolean => {
    const target = clampPoint(point);
    if (extend) {
      if (anchor === null) anchor = { ...cursor };
    } else {
      anchor = null;
    }
    const moved = target.x !== cursor.x || target.y !== cursor.y;
    cursor = target;
    return moved;
  };

  const gutter = (): number => (
    options?.lineNumbers === true ? String(lines.length).length + 2 : 0
  );
  const room = (): number => Math.max(1, width - gutter());

  /**
   * Where each row of a folded line starts, as offsets into it.
   *
   * After a space where there is one, and through a word only when it is longer
   * than the row.
   */
  const rowsOf = (y: number): number[] => {
    const line = lines[y] as string;
    if (!wrap || visibleLen(line) < room()) return [0];
    const starts = [0];
    let columns = 0;
    let space = -1;
    for (let at = 0; at < line.length;) {
      const stop = after(line, at);
      const wide = visibleLen(line.slice(at, stop));
      if (columns + wide > room()) {
        const from = space > (starts[starts.length - 1] as number) ? space : at;
        starts.push(from);
        columns = visibleLen(line.slice(from, at));
        space = -1;
      }
      columns += wide;
      if (line[at] === ' ') space = stop;
      at = stop;
    }
    return starts;
  };
  /** Which row of its line an offset is on. */
  const rowAt = (starts: readonly number[], x: number): number => {
    let row = 0;
    while (row + 1 < starts.length && (starts[row + 1] as number) <= x) row++;
    return row;
  };
  /** The offset on a row nearest a column, never inside a character. */
  const offsetAt = (y: number, row: number, column: number): number => {
    const line = lines[y] as string;
    const starts = rowsOf(y);
    const from = starts[row] as number;
    const last = row + 1 === starts.length;
    const to = last ? line.length : starts[row + 1] as number;
    let at = from;
    let seen = 0;
    while (at < to) {
      const stop = after(line, at);
      seen += visibleLen(line.slice(at, stop));
      if (seen > column) return at;
      at = stop;
    }
    // The end of a folded row is the start of the next one, so stay before it.
    return last ? to : before(line, to);
  };

  const moveVertical = (delta: number, extend: boolean): boolean => {
    if (wrap) {
      let { y } = cursor;
      let starts = rowsOf(y);
      let row = rowAt(starts, cursor.x);
      goalCell ??= visibleLen((lines[y] as string).slice(starts[row], cursor.x));
      const column = goalCell;
      for (let left = Math.abs(delta); left > 0; left--) {
        row += Math.sign(delta);
        if (row >= 0 && row < starts.length) continue;
        const next = y + Math.sign(delta);
        if (next < 0 || next >= lines.length) {
          row -= Math.sign(delta);
          break;
        }
        y = next;
        starts = rowsOf(y);
        row = delta > 0 ? 0 : starts.length - 1;
      }
      return moveTo({ x: offsetAt(y, row, column), y }, extend);
    }
    const y = Math.min(Math.max(0, cursor.y + delta), lines.length - 1);
    if (y === cursor.y) return false;
    // The goal column, not the current one: this is what lets the cursor
    // come back out to column 40 after passing through a 3-character line.
    const line = lines[y] as string;
    return moveTo({ x: Math.min(goalColumn, line.length), y }, extend);
  };

  const backspace = (): boolean => {
    checkpoint();
    if (deleteSelection()) { announce(); return true; }
    if (cursor.x > 0) {
      const line = lines[cursor.y] as string;
      const start = before(line, cursor.x);
      lines[cursor.y] = line.slice(0, start) + line.slice(cursor.x);
      cursor = { x: start, y: cursor.y };
    } else if (cursor.y > 0) {
      const previous = lines[cursor.y - 1] as string;
      const current = lines[cursor.y] as string;
      lines.splice(cursor.y - 1, 2, previous + current);
      cursor = { x: previous.length, y: cursor.y - 1 };
    } else {
      return false;
    }
    goalColumn = cursor.x;
    announce();
    return true;
  };

  const forwardDelete = (): boolean => {
    checkpoint();
    if (deleteSelection()) { announce(); return true; }
    const line = lines[cursor.y] as string;
    if (cursor.x < line.length) {
      lines[cursor.y] = line.slice(0, cursor.x) + line.slice(after(line, cursor.x));
    } else if (cursor.y < lines.length - 1) {
      lines.splice(cursor.y, 2, line + (lines[cursor.y + 1] as string));
    } else {
      return false;
    }
    announce();
    return true;
  };

  const restore = (from: Snapshot[], to: Snapshot[]): boolean => {
    const entry = from.pop();
    if (entry === undefined) return false;
    to.push(snapshot());
    lines = entry.lines.slice();
    cursor = clampPoint(entry.cursor);
    anchor = null;
    goalColumn = cursor.x;
    // A run of typing that follows an undo must not merge into it.
    lastEditAt = Number.NEGATIVE_INFINITY;
    announce();
    return true;
  };

  /** Move the top of the view by rows, folded ones included. */
  const scrollRows = (delta: number): boolean => {
    const was = [scrollY, scrollRow];
    for (let left = Math.abs(delta); left > 0; left--) {
      if (delta < 0) {
        if (scrollRow > 0) scrollRow--;
        else if (scrollY > 0) {
          scrollY--;
          scrollRow = rowsOf(scrollY).length - 1;
        }
      } else if (rowsBelow(height) > height) {
        if (scrollRow + 1 < rowsOf(scrollY).length) scrollRow++;
        else {
          scrollY++;
          scrollRow = 0;
        }
      }
    }
    return was[0] !== scrollY || was[1] !== scrollRow;
  };
  /** How many rows there are from the top of the view, counted up to `most` + 1. */
  const rowsBelow = (most: number): number => {
    let rows = -scrollRow;
    for (let y = scrollY; y < lines.length && rows <= most; y++) rows += rowsOf(y).length;
    return rows;
  };

  /** Keep the cursor on screen, in both axes. */
  const followCursor = (): void => {
    if (scrollY >= lines.length) {
      scrollY = lines.length - 1;
      scrollRow = 0;
    }
    scrollRow = Math.min(scrollRow, rowsOf(scrollY).length - 1);
    if (detached) return;
    const row = rowAt(rowsOf(cursor.y), cursor.x);
    if (cursor.y < scrollY || (cursor.y === scrollY && row < scrollRow)) {
      scrollY = cursor.y;
      scrollRow = row;
    } else {
      // Back from the cursor by a screenful: if that is past the top of the
      // view, the cursor is past its bottom.
      let y = cursor.y;
      let at = row;
      for (let left = height - 1; left > 0 && (y > 0 || at > 0); left--) {
        if (at > 0) at--;
        else {
          y--;
          at = rowsOf(y).length - 1;
        }
      }
      if (y > scrollY || (y === scrollY && at > scrollRow)) {
        scrollY = y;
        scrollRow = at;
      }
    }
    // Text that got shorter should not leave the view hanging below its end.
    while ((scrollY > 0 || scrollRow > 0) && rowsBelow(height) < height && scrollRows(-1)) { /* up */ }

    if (wrap) {
      scrollX = 0;
      return;
    }
    const column = visibleLen((lines[cursor.y] as string).slice(0, cursor.x));
    if (column < scrollX) scrollX = column;
    else if (column >= scrollX + room()) scrollX = column - room() + 1;
  };

  /** The text between two offsets of a line, drawn: colours, selection, cursor. */
  const draw = (ctx: ViewContext, y: number, start: number, from: number, to: number): string => {
    const line = lines[y] as string;
    const selection = selectionNow();
    const range = selection === null ? null : normalizeSelection(selection);
    const picked = range === null || y < range.from.y || y > range.to.y ? null : [
      y === range.from.y ? range.from.x : 0, y === range.to.y ? range.to.x : line.length + 1,
    ] as const;
    const spans = lexer?.spans(start + from, start + to) ?? [];
    const caret = ctx.focused && y === cursor.y ? cursor.x : -1;

    // Every place the look changes, in order.
    const cuts = new Set([from, to]);
    const cut = (x: number): void => {
      if (x > from && x < to) cuts.add(x);
    };
    for (const span of spans) {
      cut(from + span.from);
      cut(from + span.to);
    }
    if (picked !== null) {
      cut(picked[0]);
      cut(picked[1]);
    }
    if (caret >= 0 && caret < line.length) {
      cut(caret);
      cut(after(line, caret));
    }
    const stops = [...cuts].sort((a, b) => a - b);

    let out = '';
    let next = 0;
    for (let i = 0; i + 1 < stops.length; i++) {
      const at = stops[i] as number;
      const text = line.slice(at, stops[i + 1]);
      while (next < spans.length && from + (spans[next] as LineSpan).to <= at) next++;
      const span = spans[next];
      let piece = text;
      if (span !== undefined && from + span.from <= at) {
        piece = part(ctx, `syntax-${span.kind}`, text, (t) => color.hex(tokenColor(span.kind) as string)(t));
      }
      if (picked !== null && at >= picked[0] && at < picked[1]) {
        piece = part(ctx, 'selection', piece, (t) => highlight(t, true));
      }
      out += at === caret ? highlight(text, true) : piece;
    }
    if (caret === line.length && to === line.length) out += highlight(' ', true);
    else if (picked !== null && picked[1] > line.length && to === line.length) {
      out += part(ctx, 'selection', ' ', (t) => highlight(t, true));   // the line break, selected
    }
    return out;
  };

  const render = (ctx?: ViewContext): string[] => {
    followCursor();
    const out: string[] = [];
    const wide = gutter();
    if (ctx !== undefined) lexer?.update(text());
    let start = 0;
    if (lexer !== null) for (let y = 0; y < scrollY; y++) start += (lines[y] as string).length + 1;

    for (let y = scrollY; y < lines.length && out.length < height; y++) {
      const line = lines[y] as string;
      const starts = rowsOf(y);
      const current = ctx?.focused === true && y === cursor.y;
      for (let row = y === scrollY ? scrollRow : 0; row < starts.length && out.length < height; row++) {
        const to = starts[row + 1] ?? line.length;
        let shown = ctx === undefined ? line.slice(starts[row], to) : draw(ctx, y, start, starts[row] as number, to);
        if (!wrap) shown = sliceAnsi(shown, scrollX, scrollX + room());
        if (ctx !== undefined) {
          if (line === '' && lines.length === 1 && placeholder !== '' && !ctx.focused) {
            shown = part(ctx, 'placeholder', placeholder, (t) => `\x1b[2m${t}\x1b[22m`);
          }
          if (current) shown = part(ctx, 'current', padEnd(shown, room()));
        }
        if (wide === 0) out.push(shown);
        else {
          const label = `${row === 0 ? String(y + 1).padStart(wide - 1) : ' '.repeat(wide - 1)} `;
          out.push((ctx === undefined ? label
            : part(ctx, 'line-number', label, (t) => `\x1b[2m${t}\x1b[22m`, current ? ['current'] : [])) + shown);
        }
      }
      start += line.length + 1;
    }
    return out;
  };

  /** The place in the text a cell of the widget shows. */
  const placeAt = (localX: number, localY: number): SelectionPoint => {
    let y = scrollY;
    let row = scrollRow + Math.max(0, localY);
    while (y < lines.length - 1 && row >= rowsOf(y).length) {
      row -= rowsOf(y).length;
      y++;
    }
    row = Math.min(row, rowsOf(y).length - 1);
    return { x: offsetAt(y, row, Math.max(0, localX - gutter()) + scrollX), y };
  };

  const handleKey = (event: KeyEvent): boolean => {
    if (event === null || typeof event !== 'object') return false;
    detached = false;
    if (!VERTICAL.has(event.name)) goalCell = null;
    if (readOnly && !(MOTIONS.has(event.name) || (event.ctrl && event.name === 'a'))) return false;
    const extend = event.shift === true;
    const { name } = event;

    if (event.ctrl === true) {
      switch (name) {
        case 'z': return api.undo();
        case 'y': return api.redo();
        case 'a': anchor = { x: 0, y: 0 }; cursor = clampPoint({ x: Number.MAX_SAFE_INTEGER, y: lines.length - 1 }); return true;
        case 'left': return moveTo(wordBoundary(-1), extend);
        case 'right': return moveTo(wordBoundary(1), extend);
        // The ends of the text rather than of the line.
        case 'home': goalColumn = 0; return moveTo({ x: 0, y: 0 }, extend);
        case 'end': {
          const y = lines.length - 1;
          goalColumn = (lines[y] as string).length;
          return moveTo({ x: goalColumn, y }, extend);
        }
        default: return false;
      }
    }
    if (event.meta === true) return false;

    switch (name) {
      case 'left': {
        const line = lines[cursor.y] as string;
        const target = cursor.x > 0 ? before(line, cursor.x) : -1;
        goalColumn = Math.max(0, target);
        return moveTo({ x: target, y: cursor.y }, extend);
      }
      case 'right': {
        const line = lines[cursor.y] as string;
        const target = cursor.x < line.length ? after(line, cursor.x) : line.length + 1;
        goalColumn = target;
        return moveTo({ x: target, y: cursor.y }, extend);
      }
      case 'up': return moveVertical(-1, extend);
      case 'down': return moveVertical(1, extend);
      case 'home': goalColumn = 0; return moveTo({ x: 0, y: cursor.y }, extend);
      case 'end': {
        const end = (lines[cursor.y] as string).length;
        goalColumn = end;
        return moveTo({ x: end, y: cursor.y }, extend);
      }
      case 'pageup': return moveVertical(-height, extend);
      case 'pagedown': return moveVertical(height, extend);
      case 'backspace': return backspace();
      case 'delete': return forwardDelete();
      case 'return': insertText('\n'); return true;
      // Shift+Tab is left to the application: it is the way out.
      case 'tab':
        if (extend) return false;
        insertText('  ');
        return true;
      default: break;
    }

    // A printable key is one character that is not a control code. Testing
    // the SEQUENCE rather than the name is what keeps accented and non-Latin
    // input working: those arrive as themselves, with no name of their own.
    const typed = event.sequence;
    if (typeof typed === 'string' && typed.length > 0 && !/[\x00-\x1f\x7f]/.test(typed)) {
      insertText(typed);
      return true;
    }
    return false;
  };

  const api: TextArea = {
    spec: {
      ...(typeof options.id === 'string' ? { id: options.id } : {}),
      focusable: true,
      view: (ctx) => {
        if (!fixedWidth) width = Math.max(1, ctx.width);
        return render(ctx).join('\n');
      },
      onLayout: (size) => {
        if (!fixedHeight && size.height > 0) height = size.height;
      },
      onPaste: (pasted) => {
        if (readOnly) return false;
        insertText(pasted);
        return true;
      },
      onMouse: (event) => {
        if (event.wheel === null) return false;
        detached = true;
        return scrollRows(event.wheel === 'up' ? -3 : 3);
      },
      onClick: (event) => {
        const at = placeAt(event.localX, event.localY);
        goalCell = null;
        moveTo(at, false);
        goalColumn = cursor.x;
        // Twice takes the word, three times the line.
        if (event.count === 2) {
          const line = lines[at.y] as string;
          let from = at.x;
          let to = at.x;
          while (from > 0 && WORD.test(line[from - 1] as string)) from--;
          while (to < line.length && WORD.test(line[to] as string)) to++;
          anchor = { x: from, y: at.y };
          cursor = { x: to, y: at.y };
        } else if (event.count >= 3) {
          anchor = { x: 0, y: at.y };
          cursor = { x: (lines[at.y] as string).length, y: at.y };
        }
        return true;
      },
      onDrag: (event) => {
        if (event.phase === 'start') {
          moveTo(placeAt(event.localX - event.dx, event.localY - event.dy), false);
        }
        moveTo(placeAt(event.localX, event.localY), true);
        goalColumn = cursor.x;
        return true;
      },
    } satisfies NodeSpec,

    get value() { return text(); },
    get cursor() { return { ...cursor }; },
    get selection() { return selectionNow(); },
    get lines() { return lines.slice(); },

    setValue(next: string): void {
      checkpoint(true);
      detached = false;
      lines = (typeof next === 'string' ? next : '').split('\n');
      cursor = clampPoint(cursor);
      anchor = null;
      goalColumn = cursor.x;
      announce();
    },

    insert(value: string): void {
      insertText(typeof value === 'string' ? value : '');
    },

    undo(): boolean { return restore(past, future); },
    redo(): boolean { return restore(future, past); },
    handleKey,
    render,

    reset(): void {
      checkpoint(true);
      lines = initial.split('\n');
      cursor = { x: 0, y: 0 };
      anchor = null;
      goalColumn = 0;
      scrollX = 0;
      scrollY = 0;
      announce();
    },
  };

  return wired(api, 'text-area', options);
};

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
import { graphemes } from '../../utils/helpers.js';
import type { NodeSpec } from '../component.js';
import { reportChange, type Widget, type WidgetOptions, wired } from '../widget.js';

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
  const height = Math.max(1, whole(options?.height, 10));
  const width = Math.max(1, whole(options?.width, 60));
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
  let scrollY = 0;
  let scrollX = 0;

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

  const moveVertical = (delta: number, extend: boolean): boolean => {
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

  /** Keep the cursor on screen, in both axes. */
  const followCursor = (): void => {
    if (cursor.y < scrollY) scrollY = cursor.y;
    else if (cursor.y >= scrollY + height) scrollY = cursor.y - height + 1;
    if (cursor.x < scrollX) scrollX = cursor.x;
    else if (cursor.x >= scrollX + width) scrollX = cursor.x - width + 1;
    scrollY = Math.max(0, Math.min(scrollY, Math.max(0, lines.length - height)));
    scrollX = Math.max(0, scrollX);
  };

  const render = (): string[] => {
    followCursor();
    const out: string[] = [];
    for (let i = scrollY; i < Math.min(lines.length, scrollY + height); i++) {
      out.push((lines[i] as string).slice(scrollX, scrollX + width));
    }
    return out;
  };

  const handleKey = (event: KeyEvent): boolean => {
    if (event === null || typeof event !== 'object') return false;
    const extend = event.shift === true;
    const { name } = event;

    if (event.ctrl === true) {
      switch (name) {
        case 'z': return api.undo();
        case 'y': return api.redo();
        case 'a': anchor = { x: 0, y: 0 }; cursor = clampPoint({ x: Number.MAX_SAFE_INTEGER, y: lines.length - 1 }); return true;
        case 'left': return moveTo(wordBoundary(-1), extend);
        case 'right': return moveTo(wordBoundary(1), extend);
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
      case 'tab': insertText('  '); return true;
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
      view: () => render().join('\n'),
      onPaste: (text) => {
        insertText(text);
        return true;
      },
    } satisfies NodeSpec,

    get value() { return text(); },
    get cursor() { return { ...cursor }; },
    get selection() { return selectionNow(); },
    get lines() { return lines.slice(); },

    setValue(next: string): void {
      checkpoint(true);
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

  return wired(api);
};

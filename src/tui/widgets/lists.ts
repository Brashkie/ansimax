/**
 * Choosing from a list: one of many, any of many, and one of many folded away.
 *
 * Three widgets over one cursor. What differs is what the value *is* — the row
 * the cursor is on, the set that was ticked, or the row that was confirmed —
 * and that difference is the whole reason there are three.
 *
 * @module
 * @since 1.14.0
 */

import type { KeyEvent } from '../../input/index.js';
import type { NodeGestureEvent, NodeSpec, ViewContext } from '../component.js';
import { createScrollable, type Scrollable } from '../scrollable.js';
import { reportChange, wired, type Widget, type WidgetOptions } from '../widget.js';
import { announce, cursorPart, exactly, highlight, part, ticked, whole } from './shared.js';

/** One row of a list. @since 1.14.0 */
export interface ListOption {
  value: string;
  /** What is shown. Default the value. */
  label?: string;
  /** Drawn, and never landed on. */
  disabled?: boolean;
}

/** A list is rarely more than strings, so a string is an option too. @since 1.14.0 */
export type ListEntry = string | ListOption;

const optionsOf = (entries: readonly ListEntry[] | undefined): ListOption[] => (
  (Array.isArray(entries) ? entries as readonly ListEntry[] : [])
    .map((entry) => (typeof entry === 'string' ? { value: entry } : entry))
    .filter((entry) => entry !== null && typeof entry === 'object' && typeof entry.value === 'string')
);

const labelOf = (option: ListOption): string => option.label ?? option.value;

const dimmed = (ctx: ViewContext, row: string): string => (
  part(ctx, 'disabled-row', row, (t) => `\x1b[2m${t}\x1b[22m`)
);

/** The cursor all three share: a scroll position that steps over disabled rows. */
const createCursor = (list: () => readonly ListOption[], height: number, start: number): {
  scroll: Scrollable;
  readonly at: number;
  key(event: KeyEvent): boolean;
  to(row: number): boolean;
} => {
  const scroll = createScrollable({ rows: list().length }, { height });
  const usable = (row: number): boolean => (
    row >= 0 && row < list().length && (list()[row] as ListOption).disabled !== true
  );
  /** The usable row nearest `row`, looking first the way the cursor was going. */
  const settle = (row: number, step: number): number => {
    for (const way of [step, -step]) {
      for (let i = row; i >= 0 && i < list().length; i += way) if (usable(i)) return i;
    }
    return -1;
  };
  const to = (row: number, step = 1): boolean => {
    const was = scroll.cursor;
    const next = settle(Math.min(Math.max(row, 0), list().length - 1), step);
    if (next < 0) return false;
    scroll.moveTo(next);
    return next !== was;
  };
  to(start);

  const page = Math.max(1, height - 1);
  const moves: Record<string, () => boolean> = {
    up: () => to(scroll.cursor - 1, -1),
    down: () => to(scroll.cursor + 1),
    pageup: () => to(scroll.cursor - page, -1),
    pagedown: () => to(scroll.cursor + page),
    home: () => to(0),
    end: () => to(list().length - 1, -1),
  };
  return {
    scroll,
    // An empty list, or one with every row disabled, has no answer.
    get at() {
      return usable(scroll.cursor) ? scroll.cursor : -1;
    },
    key: (event) => moves[event.name]?.() ?? false,
    to,
  };
};

const plainKey = (event: KeyEvent): boolean => (
  event !== null && typeof event === 'object' && !event.ctrl && !event.meta
);

// ── option list ──────────────────────────────────────────────────────────

/** @since 1.14.0 */
export interface OptionListOptions extends WidgetOptions<string | null> {
  options: readonly ListEntry[];
  /** The value the cursor starts on. Default the first that can be chosen. */
  value?: string;
  /** Rows on screen. Default every option, up to 10. */
  height?: number;
  /** Called on `Enter` and on a double click. Without it `Enter` bubbles. */
  onSelect?: (value: string) => void;
}

/** @since 1.14.0 */
export interface OptionList extends Widget<string | null> {
  /** The row the cursor is on, or -1 when nothing can be chosen. */
  readonly cursor: number;
  /** Replace the options, keeping the cursor on the same value if it survives. */
  setOptions(options: readonly ListEntry[]): void;
}

/**
 * A scrolling list whose value is the row under the cursor.
 *
 * @example
 * ```js
 * import { createOptionList } from 'ansimax';
 *
 * const list = createOptionList({ options: ['build', 'test', 'publish'] });
 * list.handleKey({ name: 'down' });
 * list.value;   // 'test'
 * ```
 *
 * @since 1.14.0
 */
export const createOptionList = (options: OptionListOptions): OptionList => {
  let list = optionsOf(options?.options);
  const height = Math.max(1, whole(options?.height, Math.min(10, Math.max(1, list.length))));
  const start = Math.max(0, list.findIndex((o) => o.value === options?.value));
  const cursor = createCursor(() => list, height, start);

  const value = (): string | null => list[cursor.at]?.value ?? null;
  const moving = (run: () => boolean): boolean => {
    const was = value();
    const moved = run();
    reportChange(was, value(), options?.onChange);
    return moved;
  };
  const select = (): boolean => announce(value(), options?.onSelect);

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: true,
    height,
    onMouse: (event) => event.wheel !== null && cursor.scroll.scrollRows(event.wheel === 'up' ? -3 : 3),
    view: (ctx) => {
      const { start: from, end } = cursor.scroll.viewport;
      return list.slice(from, end).map((option, i) => {
        const row = exactly(` ${labelOf(option)}`, ctx.width);
        if (option.disabled === true) return dimmed(ctx, row);
        // Unfocused, the cursor still says what is chosen, without looking live.
        if (from + i !== cursor.at) return row;
        return ctx.focused || ctx.styled === true
          ? cursorPart(ctx, row) : exactly(`›${labelOf(option)}`, ctx.width);
      });
    },
    onClick: (event: NodeGestureEvent) => {
      const row = cursor.scroll.viewport.start + event.localY;
      if (list[row] === undefined || list[row]?.disabled === true) return false;
      moving(() => cursor.to(row));
      if (event.count === 2) select();
      return true;
    },
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): string | null {
      return value();
    },
    get cursor(): number {
      return cursor.at;
    },
    setOptions(next: readonly ListEntry[]): void {
      moving(() => {
        const keep = value();
        list = optionsOf(next);
        cursor.scroll.setContent({ rows: list.length });
        return cursor.to(Math.max(0, list.findIndex((o) => o.value === keep)));
      });
    },
    handleKey(event: KeyEvent): boolean {
      if (!plainKey(event)) return false;
      return event.name === 'return' ? select() : moving(() => cursor.key(event));
    },
    reset(): void {
      moving(() => cursor.to(start));
    },
  }, 'option-list', options);
};

// ── selection list ───────────────────────────────────────────────────────

/** @since 1.14.0 */
export interface SelectionListOptions extends WidgetOptions<readonly string[]> {
  options: readonly ListEntry[];
  /** The values ticked to begin with. */
  selected?: readonly string[];
  /** Rows on screen. Default every option, up to 10. */
  height?: number;
}

/** @since 1.14.0 */
export interface SelectionList extends Widget<readonly string[]> {
  /** The row the cursor is on, or -1 when nothing can be chosen. */
  readonly cursor: number;
  /** Tick or untick a value. Returns whether anything changed. */
  toggle(value: string): boolean;
  /** Tick everything that can be, or nothing. */
  setAll(on: boolean): void;
}

/**
 * A list of checkboxes with one cursor and one Tab stop.
 *
 * `Space` ticks, `a` ticks everything and, when everything already is, unticks
 * it. The value is in the order of the options rather than the order they were
 * ticked, so the same choices always compare equal.
 *
 * @example
 * ```js
 * import { createSelectionList } from 'ansimax';
 *
 * const targets = createSelectionList({ options: ['esm', 'cjs', 'types'], selected: ['types'] });
 * targets.handleKey({ name: 'space' });
 * targets.value;   // ['esm', 'types']
 * ```
 *
 * @since 1.14.0
 */
export const createSelectionList = (options: SelectionListOptions): SelectionList => {
  const list = optionsOf(options?.options);
  const height = Math.max(1, whole(options?.height, Math.min(10, Math.max(1, list.length))));
  const cursor = createCursor(() => list, height, 0);
  const inOrder = (on: ReadonlySet<string>): readonly string[] => (
    list.filter((o) => on.has(o.value)).map((o) => o.value)
  );
  const initial = inOrder(new Set(Array.isArray(options?.selected) ? options.selected : []));

  let value = initial;
  const set = (next: ReadonlySet<string>): boolean => {
    const was = value;
    const now = inOrder(next);
    // A fresh array with the same contents is not a change worth reporting.
    if (now.length === was.length && now.every((v, i) => v === was[i])) return false;
    value = now;
    return reportChange(was, value, options?.onChange);
  };
  const toggle = (which: string): boolean => {
    if (list.find((o) => o.value === which)?.disabled === true) return false;
    const next = new Set(value);
    if (!next.delete(which)) next.add(which);
    return set(next);
  };
  const setAll = (on: boolean): boolean => {
    // A disabled row keeps whatever it had: it is not the user's to change.
    const next = new Set(value);
    for (const option of list) {
      if (option.disabled === true) continue;
      if (on) next.add(option.value);
      else next.delete(option.value);
    }
    return set(next);
  };

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: true,
    height,
    onMouse: (event) => event.wheel !== null && cursor.scroll.scrollRows(event.wheel === 'up' ? -3 : 3),
    view: (ctx) => {
      const { start, end } = cursor.scroll.viewport;
      return list.slice(start, end).map((option, i) => {
        const on = value.includes(option.value);
        const box = on ? '[x]' : '[ ]';
        const row = exactly(`${box} ${labelOf(option)}`, ctx.width);
        if (option.disabled === true) return dimmed(ctx, row);
        return ctx.focused && start + i === cursor.at ? cursorPart(ctx, row) : ticked(ctx, row, box, on);
      });
    },
    onClick: (event: NodeGestureEvent) => {
      const row = cursor.scroll.viewport.start + event.localY;
      const option = list[row];
      if (option === undefined || option.disabled === true) return false;
      cursor.to(row);
      toggle(option.value);
      return true;
    },
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): readonly string[] {
      return value;
    },
    get cursor(): number {
      return cursor.at;
    },
    toggle,
    setAll(on: boolean): void {
      setAll(on);
    },
    handleKey(event: KeyEvent): boolean {
      if (!plainKey(event)) return false;
      if (event.name === 'space') {
        const option = list[cursor.at];
        return option !== undefined && toggle(option.value);
      }
      if (event.name === 'a') return setAll(true) || setAll(false);
      return cursor.key(event);
    },
    reset(): void {
      cursor.to(0);
      set(new Set(initial));
    },
  }, 'selection-list', options);
};

// ── select ───────────────────────────────────────────────────────────────

/** @since 1.14.0 */
export interface SelectOptions extends WidgetOptions<string | null> {
  options: readonly ListEntry[];
  /** What is chosen to begin with. Default nothing. */
  value?: string;
  /** Shown while nothing is chosen. Default `'Select…'`. */
  placeholder?: string;
  /** Rows the open list shows at once. Default 6. */
  rows?: number;
}

/** @since 1.14.0 */
export interface Select extends Widget<string | null> {
  readonly isOpen: boolean;
  open(): void;
  /** Close without choosing. */
  close(): void;
  /** Choose a value, or nothing. Unknown and disabled values are refused. */
  set(value: string | null): boolean;
}

/**
 * One choice, folded into one row until it is needed.
 *
 * The open list is a {@link SizingSpec.float}: it covers what is below rather
 * than pushing it down, and the layout moves it up when the bottom of the
 * screen is in the way. Moving through it chooses nothing — `Enter` does — so
 * `Escape` puts back exactly what was there.
 *
 * Typing a letter goes to the next option starting with it, open or not.
 *
 * @example
 * ```js
 * import { createSelect } from 'ansimax';
 *
 * const theme = createSelect({ options: ['nord', 'dracula'], value: 'nord' });
 * theme.handleKey({ name: 'down' });     // opens
 * theme.handleKey({ name: 'down' });     // moves; the value is still 'nord'
 * theme.handleKey({ name: 'return' });   // chooses
 * theme.value;   // 'dracula'
 * ```
 *
 * @since 1.14.0
 */
export const createSelect = (options: SelectOptions): Select => {
  const list = optionsOf(options?.options);
  const placeholder = typeof options?.placeholder === 'string' ? options.placeholder : 'Select…';
  const rows = Math.max(1, Math.min(whole(options?.rows, 6), Math.max(1, list.length)));
  const indexOf = (value: string | null | undefined): number => (
    list.findIndex((o) => o.value === value && o.disabled !== true)
  );
  const initial = indexOf(options?.value) >= 0 ? options.value as string : null;

  let value: string | null = initial;
  let isOpen = false;
  const cursor = createCursor(() => list, rows, Math.max(0, indexOf(value)));

  const set = (next: string | null): boolean => {
    if (next !== null && indexOf(next) < 0) return false;
    const was = value;
    value = next;
    return reportChange(was, value, options?.onChange);
  };
  const open = (): void => {
    isOpen = list.length > 0;
    cursor.to(Math.max(0, indexOf(value)));
  };
  const confirm = (): void => {
    const option = list[cursor.at];
    if (option !== undefined) set(option.value);
    isOpen = false;
  };

  const dropdown: NodeSpec = {
    type: 'menu',
    float: { x: 0, y: 1 },
    border: 'single',
    width: '1fr',
    view: (ctx) => {
      const { start, end } = cursor.scroll.viewport;
      return list.slice(start, end).map((option, i) => {
        const row = exactly(` ${labelOf(option)}`, ctx.width);
        if (option.disabled === true) return dimmed(ctx, row);
        return start + i === cursor.at ? part(ctx, 'cursor', row, (t) => highlight(t, true), ['focus']) : row;
      });
    },
    onClick: (event: NodeGestureEvent) => {
      const row = cursor.scroll.viewport.start + event.localY - 1;
      const inside = event.localY >= 1 && event.localY <= rows;
      if (inside && list[row] !== undefined && list[row]?.disabled !== true) {
        cursor.to(row);
        confirm();
      }
      // Handled either way: let through, a click on the border or on a row that
      // cannot be chosen would reach the field below and close the list.
      return true;
    },
  };

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: true,
    height: 1,
    get children() {
      return isOpen ? [dropdown] : [];
    },
    onBlur: () => {
      isOpen = false;
    },
    view: (ctx) => {
      const at = indexOf(value);
      const text = exactly(` ${at < 0 ? placeholder : labelOf(list[at] as ListOption)}`, ctx.width - 2);
      const row = `${at < 0 ? part(ctx, 'placeholder', text) : text}${isOpen ? '▴' : '▾'} `;
      return ctx.focused ? cursorPart(ctx, exactly(row, ctx.width)) : exactly(row, ctx.width);
    },
    onClick: () => {
      if (isOpen) isOpen = false;
      else open();
      return true;
    },
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): string | null {
      return value;
    },
    get isOpen(): boolean {
      return isOpen;
    },
    open,
    close(): void {
      isOpen = false;
    },
    set,
    handleKey(event: KeyEvent): boolean {
      if (!plainKey(event)) return false;
      const { name } = event;
      if (!isOpen && (name === 'return' || name === 'space' || name === 'down' || name === 'up')) {
        open();
        return isOpen;
      }
      if (isOpen && (name === 'return' || name === 'space')) {
        confirm();
        return true;
      }
      if (isOpen && name === 'escape') {
        isOpen = false;
        return true;
      }
      if ([...name].length === 1) {
        // From the one after the cursor, wrapping, so repeating a letter walks
        // through everything that starts with it.
        const letter = name.toLowerCase();
        for (let i = 1; i <= list.length; i++) {
          const row = (Math.max(0, cursor.at) + i) % list.length;
          const option = list[row] as ListOption;
          if (option.disabled === true || !labelOf(option).toLowerCase().startsWith(letter)) continue;
          cursor.to(row);
          if (!isOpen) set(option.value);
          return true;
        }
        return false;
      }
      return isOpen && cursor.key(event);
    },
    reset(): void {
      isOpen = false;
      set(initial);
    },
  }, 'select', options);
};

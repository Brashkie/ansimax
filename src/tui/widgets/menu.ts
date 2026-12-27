/**
 * ansimax/tui/widgets/menu — a bar and a context menu, Phase 17.
 *
 * A menu is a tree with two cursors: one across the top and one down inside
 * whichever top item is open. Keeping them separate is what makes Left and
 * Right move between menus while Up and Down move within one — the arrangement
 * every desktop menu has, and the one that stops working the moment a single
 * index tries to address both.
 *
 * A context menu is the same structure with no bar: one list, opened at a
 * point, closed by Escape or by choosing something.
 *
 * @module
 * @since 1.13.0
 */

import type { KeyEvent } from '../../input/index.js';
import { padEnd, truncateAnsi, visibleLen } from '../../utils/helpers.js';
import type { NodeGestureEvent, NodeSpec, ViewContext } from '../component.js';
import { part } from './shared.js';
import { wired } from '../widget.js';

const whole = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback
);

/** One entry. A separator has no label. @since 1.13.0 */
export interface MenuEntry {
  /** What it does, identified to the caller. */
  id?: string;
  label?: string;
  /** Shown right-aligned — a shortcut, usually. */
  hint?: string;
  disabled?: boolean;
  /** A rule instead of an entry. */
  separator?: boolean;
  /** Entries under this one, for a bar's top level. */
  items?: readonly MenuEntry[];
}

/** @since 1.13.0 */
export interface MenuSpec {
  /** Extra classes for the stylesheet. @since 1.14.1 */
  classes?: readonly string[];
  items: readonly MenuEntry[];
  /** Called with the chosen item's id. */
  onSelect?: (id: string, item: MenuEntry) => void;
  /** Called when it closes without a choice. */
  onCancel?: () => void;
  /** Smallest width to draw at. Default: the widest label plus its hint. */
  width?: number;
  id?: string;
}

/** @since 1.13.0 */
export interface Menu {
  readonly spec: NodeSpec;
  readonly open: boolean;
  /** Which entry the cursor is on. */
  readonly cursor: number;
  openAt(x?: number, y?: number): void;
  close(reason?: 'select' | 'cancel'): void;
  /** Choose the entry under the cursor. */
  choose(): boolean;
  /** Where it was opened, for a caller placing it. */
  readonly at: { x: number; y: number };
  /** How wide and tall it draws. */
  readonly size: { width: number; height: number };
  render(width?: number): string[];
  handleKey(event: KeyEvent): boolean;
}

const selectable = (item: MenuEntry | undefined): boolean =>
  item !== undefined && item.separator !== true && item.disabled !== true;

/** The widest entry, label and hint together. */
const naturalWidth = (items: readonly MenuEntry[]): number => {
  let widest = 0;
  for (const item of items) {
    if (item.separator === true) continue;
    const label = visibleLen(item.label ?? item.id ?? '');
    const hint = item.hint === undefined ? 0 : visibleLen(item.hint) + 2;
    widest = Math.max(widest, label + hint);
  }
  // Two cells of padding, one either side.
  return widest + 2;
};

const drawItems = (
  items: readonly MenuEntry[],
  width: number,
  cursor: number,
  rule: string,
  mark: (row: string) => string = (row) => `\x1b[7m${row}\x1b[27m`,
  dim: (row: string) => string = (row) => row,
): string[] => items.map((item, i) => {
  if (item.separator === true) return dim(rule.repeat(Math.max(0, width)));
  const label = item.label ?? item.id ?? '';
  const hint = item.hint ?? '';
  const room = Math.max(0, width - 2 - (hint === '' ? 0 : visibleLen(hint) + 1));
  const shown = visibleLen(label) > room ? truncateAnsi(label, room) : label;
  const body = hint === ''
    ? ` ${padEnd(shown, width - 2)} `
    : ` ${padEnd(shown, room)} ${hint} `;
  const row = padEnd(body, width);
  if (item.disabled === true) return dim(row);
  return i === cursor ? mark(row) : row;
});

/** How a menu draws its cursor and what cannot be chosen: always as live. */
const marksOf = (ctx: ViewContext | undefined): [
  ((row: string) => string)?, ((row: string) => string)?,
] => (ctx?.styled === true
  ? [(row) => part(ctx, 'cursor', row, undefined, ['focus']), (row) => part(ctx, 'disabled-row', row)]
  : []);

/**
 * A single menu, opened at a point.
 *
 * @example
 * ```js
 * import { createMenu } from 'ansimax';
 *
 * const menu = createMenu({
 *   items: [
 *     { id: 'copy', label: 'Copy', hint: '^C' },
 *     { separator: true },
 *     { id: 'del', label: 'Delete', disabled: true },
 *   ],
 *   onSelect: (id) => run(id),
 * });
 *
 * menu.openAt(10, 4);
 * menu.render();
 * // [ ' Copy      ^C ', '──────────────', ' Delete       ' ]
 * ```
 *
 * @since 1.13.0
 */
export const createMenu = (options: MenuSpec): Menu => {
  const items: MenuEntry[] = (Array.isArray(options?.items) ? options.items : [])
    .filter((item): item is MenuEntry => item !== null && typeof item === 'object');
  const width = Math.max(whole(options?.width, 0), naturalWidth(items));

  let open = false;
  let cursor = items.findIndex(selectable);
  let at = { x: 0, y: 0 };

  const step = (from: number, delta: number): number => {
    if (items.length === 0) return -1;
    for (let i = 1; i <= items.length; i++) {
      const next = ((from + delta * i) % items.length + items.length) % items.length;
      if (selectable(items[next])) return next;
    }
    return -1;
  };

  const close = (reason: 'select' | 'cancel' = 'cancel'): void => {
    if (!open) return;
    open = false;
    if (reason === 'cancel') options?.onCancel?.();
  };

  const choose = (): boolean => {
    const item = items[cursor];
    if (!selectable(item)) return false;
    const id = (item as MenuEntry).id;
    close('select');
    if (typeof id === 'string') options?.onSelect?.(id, item as MenuEntry);
    return true;
  };

  const render = (w = width, ctx?: ViewContext): string[] =>
    (open ? drawItems(items, Math.max(0, whole(w, width)), cursor, '─', ...marksOf(ctx)) : []);

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: true,
    // Declared, not enforced: the focus ring belongs to the application, which
    // is the same division `createModal` draws.
    get trapsFocus() {
      return open;
    },
    get width() {
      return width;
    },
    view: (ctx) => render(ctx.width, ctx).join('\n'),
    onClick: (event: NodeGestureEvent) => {
      if (!open) return false;
      const item = items[event.localY];
      if (!selectable(item)) return false;
      cursor = event.localY;
      return choose();
    },
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get open(): boolean {
      return open;
    },
    get cursor(): number {
      return cursor;
    },
    get at(): { x: number; y: number } {
      return { ...at };
    },
    get size(): { width: number; height: number } {
      return { width, height: open ? items.length : 0 };
    },

    render,

    openAt(x = 0, y = 0): void {
      at = { x: whole(x, 0), y: whole(y, 0) };
      cursor = items.findIndex(selectable);
      open = true;
    },

    close,
    choose,

    handleKey(event: KeyEvent): boolean {
      if (!open || event === null || typeof event !== 'object') return false;
      if (event.ctrl || event.meta) return false;
      switch (event.name) {
        case 'up':
          cursor = step(cursor, -1);
          return true;
        case 'down':
          cursor = step(cursor, 1);
          return true;
        case 'home':
          cursor = items.findIndex(selectable);
          return true;
        case 'end':
          cursor = step(items.findIndex(selectable), -1);
          return true;
        case 'return':
        case 'space':
          choose();
          return true;
        case 'escape':
          close('cancel');
          return true;
        default:
          // Every key is taken while a menu is open, because a menu is modal
          // and a keystroke falling through to the view behind it is the bug
          // this prevents.
          return true;
      }
    },
  }, 'menu', options);
};

// ── menu bar ─────────────────────────────────────────────────────────────

/** @since 1.13.0 */
export interface MenuBarSpec {
  /** Extra classes for the stylesheet. @since 1.14.1 */
  classes?: readonly string[];
  /** Top-level entries, each with its own `items`. */
  menus: readonly MenuEntry[];
  onSelect?: (id: string, item: MenuEntry) => void;
  id?: string;
}

/** @since 1.13.0 */
export interface MenuBar {
  readonly spec: NodeSpec;
  /** The node for the open dropdown, which the caller places under the bar. */
  readonly dropdown: NodeSpec;
  /** Which top-level menu is open, or -1. */
  readonly openIndex: number;
  /** Which entry inside it the cursor is on. */
  readonly cursor: number;
  openMenu(index: number): void;
  close(): void;
  /** The bar row at a width. */
  render(width: number): string;
  /** The open dropdown's rows. */
  renderDropdown(ctx?: ViewContext): string[];
  /** Where the open dropdown starts, in cells from the left. */
  readonly dropdownX: number;
  handleKey(event: KeyEvent): boolean;
}

/**
 * A bar of menus along the top.
 *
 * The bar and the dropdown are two nodes, because they are in two places: the
 * bar is a row in the layout and the dropdown floats over whatever is beneath
 * it. Returning them separately lets the caller composite the second without
 * the widget needing to know where the first ended up.
 *
 * @since 1.13.0
 */
export const createMenuBar = (options: MenuBarSpec): MenuBar => {
  const menus: MenuEntry[] = (Array.isArray(options?.menus) ? options.menus : [])
    .filter((m): m is MenuEntry => m !== null && typeof m === 'object');

  let openIndex = -1;
  let cursor = -1;

  const titleOf = (menu: MenuEntry): string => menu.label ?? menu.id ?? '';
  const itemsOf = (index: number): readonly MenuEntry[] => {
    const menu = menus[index];
    return Array.isArray(menu?.items) ? (menu.items as readonly MenuEntry[]) : [];
  };

  /** Where each title starts in the bar, so a click can find it. */
  const offsets = (): number[] => {
    const out: number[] = [];
    let at = 0;
    for (const menu of menus) {
      out.push(at);
      at += visibleLen(titleOf(menu)) + 2;
    }
    return out;
  };

  const stepItem = (from: number, delta: number): number => {
    const items = itemsOf(openIndex);
    if (items.length === 0) return -1;
    for (let i = 1; i <= items.length; i++) {
      const next = ((from + delta * i) % items.length + items.length) % items.length;
      if (selectable(items[next])) return next;
    }
    return -1;
  };

  const openMenu = (index: number): void => {
    if (index < 0 || index >= menus.length) return;
    openIndex = index;
    cursor = itemsOf(index).findIndex(selectable);
  };

  const close = (): void => {
    openIndex = -1;
    cursor = -1;
  };

  const choose = (): boolean => {
    const item = itemsOf(openIndex)[cursor];
    if (!selectable(item)) return false;
    const id = (item as MenuEntry).id;
    close();
    if (typeof id === 'string') options?.onSelect?.(id, item as MenuEntry);
    return true;
  };

  const render = (width: number, ctx?: ViewContext): string => {
    const w = Math.max(0, whole(width, 0));
    // With the bar focused and nothing open, the first title is where Down goes.
    const at = openIndex < 0 && ctx?.focused === true ? 0 : openIndex;
    const [mark = (t: string) => `\x1b[7m${t}\x1b[27m`] = marksOf(ctx);
    let row = '';
    for (let i = 0; i < menus.length; i++) {
      const title = ` ${titleOf(menus[i] as MenuEntry)} `;
      row += i === at ? mark(title) : title;
    }
    const bare = visibleLen(row);
    return bare >= w ? truncateAnsi(row, w) : padEnd(row, w);
  };

  const renderDropdown = (ctx?: ViewContext): string[] => {
    if (openIndex < 0) return [];
    const items = itemsOf(openIndex);
    return drawItems(items, naturalWidth(items), cursor, '─', ...marksOf(ctx));
  };

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: true,
    height: 1,
    view: (ctx) => render(ctx.width, ctx),
    onBlur: () => close(),
    onClick: (event: NodeGestureEvent) => {
      const starts = offsets();
      for (let i = menus.length - 1; i >= 0; i--) {
        if (event.localX >= (starts[i] as number)) {
          if (openIndex === i) close();
          else openMenu(i);
          return true;
        }
      }
      return false;
    },
  };

  const dropdown: NodeSpec = {
    type: 'menu',
    view: (ctx) => renderDropdown(ctx).join('\n'),
    onClick: (event: NodeGestureEvent) => {
      const item = itemsOf(openIndex)[event.localY];
      if (!selectable(item)) return false;
      cursor = event.localY;
      return choose();
    },
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get dropdown(): NodeSpec {
      return dropdown;
    },
    get openIndex(): number {
      return openIndex;
    },
    get cursor(): number {
      return cursor;
    },
    get dropdownX(): number {
      return openIndex < 0 ? 0 : (offsets()[openIndex] as number);
    },

    openMenu,
    close,
    render,
    renderDropdown,

    handleKey(event: KeyEvent): boolean {
      if (event === null || typeof event !== 'object' || event.ctrl || event.meta) return false;

      // Closed, the bar answers only for the keys that open it.
      if (openIndex < 0) {
        if (event.name === 'down' || event.name === 'return' || event.name === 'space') {
          openMenu(0);
          return true;
        }
        if (event.name === 'left' || event.name === 'right') {
          openMenu(event.name === 'right' ? 0 : menus.length - 1);
          return true;
        }
        return false;
      }

      switch (event.name) {
        // Left and right move between menus; up and down move inside one. Two
        // cursors, which is the whole reason they are two.
        case 'left':
          openMenu((openIndex - 1 + menus.length) % menus.length);
          return true;
        case 'right':
          openMenu((openIndex + 1) % menus.length);
          return true;
        case 'up':
          cursor = stepItem(cursor, -1);
          return true;
        case 'down':
          cursor = stepItem(cursor, 1);
          return true;
        case 'return':
        case 'space':
          choose();
          return true;
        case 'escape':
          close();
          return true;
        default:
          return true;
      }
    },
  }, 'menu-bar', options);
};

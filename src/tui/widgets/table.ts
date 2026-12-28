/**
 * A table you can scroll, sort, select in and resize — over a list too long
 * to render.
 *
 * The library already had {@link table}, which renders a complete bordered
 * table in one call. That is the right tool for twenty rows going into a
 * report and the wrong one for a hundred thousand rows on a screen that
 * shows forty: it formats every row to decide the column widths, and then
 * formats every row again to draw them.
 *
 * So this is not that function with scrolling bolted on. It renders the
 * window and only the window, which means:
 *
 * - **Column widths cannot come from the content**, because the content is
 *   not all available and measuring it would defeat the point. They are
 *   declared, or they are shared out from the space left over — the same
 *   water-filling the layout engine uses.
 * - **Sorting is an index permutation**, never a copy of the rows. Sorting a
 *   hundred thousand objects by moving the objects is a hundred thousand
 *   pointer writes per click; moving their indices is the same work on a
 *   typed array, and the caller's array is left alone.
 * - **The sort is stable**, because an unstable sort makes a second click on
 *   another column reshuffle rows that tied, and the eye reads that as the
 *   table losing its place.
 *
 * @module
 * @since 1.12.0
 */

import type { KeyEvent } from '../../input/index.js';
import { padEnd, padStart, truncateAnsi, visibleLen } from '../../utils/helpers.js';
import type { NodeGestureEvent, NodeSpec, ViewContext } from '../component.js';
import { createScrollable, type Scrollable } from '../scrollable.js';
import type { Widget, WidgetOptions } from '../widget.js';
import { wired } from '../widget.js';
import { cursorPart, part } from './shared.js';

/** Which way a column is sorted. @since 1.12.0 */
export type SortDirection = 'asc' | 'desc' | null;

/** One column of a {@link createDataTable}. @since 1.12.0 */
export interface TableColumn<Row> {
  /** Stable identifier, used for the sort state and for styling. */
  key: string;
  /** Header text. */
  title: string;
  /** What to show for a row. Default `String(row[key])`. */
  render?: (row: Row, index: number) => string;
  /**
   * Fixed width in cells. Columns without one share what is left.
   *
   * Nothing is measured against the content, deliberately: the content is a
   * window, and a width derived from the rows on screen would change as you
   * scroll.
   */
  width?: number;
  /** `'left'` (default) or `'right'`, which is what numbers want. */
  align?: 'left' | 'right';
  /**
   * How to order two rows. Supplying this makes the column sortable.
   *
   * A comparator rather than a key extractor, because the useful orderings
   * are not all "compare this field": a status column sorts by severity, not
   * alphabetically, and a date column sorts by instant, not by its own
   * rendering.
   */
  compare?: (a: Row, b: Row) => number;
}

/** How a {@link createDataTable} behaves. @since 1.12.0 */
export interface DataTableOptions<Row> extends WidgetOptions<TableSelection<Row>> {
  columns: readonly TableColumn<Row>[];
  rows: readonly Row[];
  /** Visible rows, header included. Default `10`. */
  height?: number;
  /** Total width in cells. Default `80`. */
  width?: number;
  /** Show the header row. Default `true`. */
  header?: boolean;
  /** Cells between columns. Default `1`. */
  gap?: number;
  /** Select a single cell rather than a whole row. Default `false`. */
  cellSelection?: boolean;
  /** Rows of context kept beyond the cursor. Default `0`. */
  margin?: number;
  /** Smallest a column may be dragged to. Default `3`. */
  minColumnWidth?: number;
  /**
   * Columns, from the left, that stay when the rest scroll sideways. When they
   * would leave no room for another, fewer are kept. Default `0`. @since 1.15.0
   */
  fixedColumns?: number;
  /**
   * Rows, the first as they were given, that stay under the header. They are
   * neither sorted nor selected: totals, or the one the rest compare with.
   * Default `0`. @since 1.15.0
   */
  fixedRows?: number;
}

/** What is selected right now. @since 1.12.0 */
export interface TableSelection<Row> {
  /** Index into the rows as the CALLER gave them, not as sorted. */
  index: number;
  /** The row itself, or `null` when the table is empty. */
  row: Row | null;
  /** The focused column's key, or `null` when selecting whole rows. */
  column: string | null;
}

/** A scrollable, sortable table. @since 1.12.0 */
export interface DataTable<Row> extends Widget<TableSelection<Row>> {
  /** Replace the rows, keeping the sort and, where it can, the selection. */
  setRows(rows: readonly Row[]): void;
  /** Sort by a column, or clear the sort with `null`. */
  sortBy(key: string | null, direction?: SortDirection): void;
  /** Which column is sorted and which way. */
  readonly sort: { key: string | null; direction: SortDirection };
  /** The rendered window, header included — one string per screen row. */
  render(): string[];
  /** The scroll state, for a scrollbar beside the table. */
  readonly scroll: Scrollable;
  /** The key of the first column after the fixed ones on screen. @since 1.15.0 */
  readonly firstColumn: string | null;
  /** Scroll sideways until a column is on screen. Returns whether it moved. @since 1.15.0 */
  scrollToColumn(key: string): boolean;
}

const whole = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback
);

/**
 * Share the width out: declared columns take theirs, the rest split what is
 * left, and the remainder goes to the leftmost so the total is exact.
 *
 * Giving the remainder away one cell at a time from the left, rather than
 * rounding each column, is what keeps the columns summing to the width they
 * were given — rounding independently loses or gains cells and the right
 * edge drifts.
 */
const shareWidths = <Row>(
  columns: readonly TableColumn<Row>[],
  total: number,
  gap: number,
  overrides: ReadonlyMap<string, number>,
  minWidth: number,
): number[] => {
  const count = columns.length;
  if (count === 0) return [];
  const gaps = gap * Math.max(0, count - 1);
  const usable = Math.max(count, total - gaps);

  const widths: number[] = [];
  let fixedTotal = 0;
  let flexible = 0;
  for (const column of columns) {
    const override = overrides.get(column.key);
    const declared = override ?? column.width;
    if (typeof declared === 'number' && Number.isFinite(declared)) {
      const value = Math.max(minWidth, Math.trunc(declared));
      widths.push(value);
      fixedTotal += value;
    } else {
      widths.push(-1);
      flexible++;
    }
  }
  if (flexible === 0) return widths;

  const spare = Math.max(flexible * minWidth, usable - fixedTotal);
  const each = Math.floor(spare / flexible);
  let remainder = spare - each * flexible;
  for (let i = 0; i < widths.length; i++) {
    if (widths[i] !== -1) continue;
    widths[i] = Math.max(minWidth, each + (remainder > 0 ? 1 : 0));
    if (remainder > 0) remainder--;
  }
  return widths;
};

const fitCell = (text: string, width: number, align: 'left' | 'right'): string => {
  // No zero-width guard: `shareWidths` floors every column at
  // `minColumnWidth`, which is itself floored at 1.
  const shown = visibleLen(text) > width ? truncateAnsi(text, width) : text;
  return align === 'right' ? padStart(shown, width) : padEnd(shown, width);
};

/**
 * A table over a list too long to draw.
 *
 * @example
 * ```js
 * import { createDataTable } from 'ansimax';
 *
 * const table = createDataTable({
 *   columns: [
 *     { key: 'name', title: 'Name' },
 *     { key: 'size', title: 'Size', width: 8, align: 'right',
 *       compare: (a, b) => a.size - b.size },
 *   ],
 *   rows: [{ name: 'index.ts', size: 4096 }, { name: 'app.ts', size: 128 }],
 *   width: 30,
 *   height: 4,
 * });
 *
 * table.sortBy('size');
 * table.render();
 * // [ 'Name                 Size ▲',
 * //   'app.ts                 128',
 * //   'index.ts              4096' ]
 * ```
 *
 * @since 1.12.0
 */
export const createDataTable = <Row>(options: DataTableOptions<Row>): DataTable<Row> => {
  const columns = Array.isArray(options?.columns) ? options.columns.slice() : [];
  const showHeader = options?.header !== false;
  const gap = Math.max(0, whole(options?.gap, 1));
  // Stated, these hold; left out, they are whatever box it is given.
  const fixedWidth = Number.isFinite(options?.width);
  const fixedHeight = Number.isFinite(options?.height);
  let width = Math.max(1, whole(options?.width, 80));
  const height = Math.max(1, whole(options?.height, 10));
  const minColumnWidth = Math.max(1, whole(options?.minColumnWidth, 3));
  const cellSelection = options?.cellSelection === true;
  const pinned = Math.max(0, Math.min(columns.length, whole(options?.fixedColumns, 0)));
  const pinnedRows = Math.max(0, whole(options?.fixedRows, 0));

  let rows: readonly Row[] = Array.isArray(options?.rows) ? options.rows.slice() : [];
  let sortKey: string | null = null;
  let sortDirection: SortDirection = null;
  // Which column the ones that scroll start at. A whole column at a time: the
  // right half of `1,009` is `09`, and that reads as a number.
  let leading = 0;
  /** How many rows are fixed, of those there are. */
  const heldRows = (): number => Math.min(pinnedRows, rows.length);
  /** Rows on screen above the ones that scroll. */
  const above = (): number => (showHeader ? 1 : 0) + heldRows();
  let order: number[] = rows.map((_, i) => i).slice(heldRows());
  let columnIndex = 0;
  const overrides = new Map<string, number>();

  const scroll = createScrollable({ rows: rows.length - heldRows() }, {
    height: Math.max(1, height - above()),
    margin: Math.max(0, whole(options?.margin, 0)),
  });

  const columnByKey = (key: string): TableColumn<Row> | undefined => (
    columns.find((column) => column.key === key)
  );

  const reorder = (): void => {
    const held = heldRows();
    const next = Array.from({ length: rows.length - held }, (_, i) => i + held);
    const column = sortKey === null ? undefined : columnByKey(sortKey);
    if (column?.compare !== undefined && sortDirection !== null) {
      const sign = sortDirection === 'asc' ? 1 : -1;
      const compare = column.compare;
      // Index as the tiebreak keeps the sort stable without depending on the
      // engine's: two rows that compare equal stay in the order they came in,
      // so sorting by a second column does not reshuffle the first's ties.
      next.sort((a, b) => {
        const result = sign * compare(rows[a] as Row, rows[b] as Row);
        return result !== 0 ? result : a - b;
      });
    }
    order = next;
  };

  const selectedIndex = (): number => {
    if (order.length === 0) return -1;
    const position = Math.min(scroll.cursor, order.length - 1);
    return order[position] ?? -1;
  };

  const currentValue = (): TableSelection<Row> => {
    const index = selectedIndex();
    return {
      index,
      row: index >= 0 ? (rows[index] as Row) : null,
      column: cellSelection ? (columns[columnIndex]?.key ?? null) : null,
    };
  };

  let lastReported = currentValue();
  const announce = (): void => {
    const next = currentValue();
    if (next.index === lastReported.index && next.column === lastReported.column) return;
    lastReported = next;
    if (typeof options.onChange === 'function') options.onChange(next);
  };

  /**
   * Where everything is across: each column's size, how many are fixed, which
   * one the rest start at, and the last they could start at.
   */
  const across = (): { sizes: number[]; held: number; first: number; most: number } => {
    const sizes = shareWidths(columns, width, gap, overrides, minColumnWidth);
    const total = sizes.reduce((sum, size) => sum + size + gap, -gap);
    if (total <= width) return { sizes, held: 0, first: 0, most: 0 };
    // Fixed columns with nothing scrolling beside them would be a table whose
    // other columns cannot be reached.
    let held = Math.min(pinned, columns.length - 1);
    const edge = (): number => sizes.slice(0, held).reduce((sum, size) => sum + size + gap, 0);
    while (held > 0 && edge() + minColumnWidth > width) held--;
    const room = width - edge();
    let most = columns.length - 1;
    let used = sizes[most] as number;
    while (most > held && used + gap + (sizes[most - 1] as number) <= room) used += gap + (sizes[--most] as number);
    return { sizes, held, first: Math.min(Math.max(leading, held), most), most };
  };
  type Across = ReturnType<typeof across>;

  /** The columns on screen, with where each starts and how much of it shows. */
  const visible = ({ sizes, held, first }: Across): { index: number; start: number; size: number }[] => {
    const out: { index: number; start: number; size: number }[] = [];
    let start = 0;
    for (let i = 0; i < sizes.length; i++) {
      if (i >= held && i < first) continue;
      const size = sizes[i] as number;
      if (start >= width && out.length > 0) break;
      out.push({ index: i, start, size: Math.max(1, Math.min(size, width - start)) });
      start += size + gap;
    }
    return out;
  };

  const line = (at: Across, cellOf: (index: number, size: number) => string, bar: string): string => {
    let out = '';
    visible(at).forEach(({ index, size }, i) => {
      if (i > 0) out += i === at.held && gap > 0 ? bar + ' '.repeat(gap - 1) : ' '.repeat(gap);
      out += cellOf(index, size);
    });
    return out;
  };

  const headerLine = (at: Across, bar: string): string => line(at, (i, size) => {
    const column = columns[i] as TableColumn<Row>;
    // The marker lives INSIDE the column's width rather than beside it, so
    // sorting a column does not shift every column to its right.
    const marker = column.key === sortKey && sortDirection !== null
      ? (sortDirection === 'asc' ? ' ▲' : ' ▼')
      : '';
    return fitCell(column.title + marker, size, column.align ?? 'left');
  }, bar);

  const bodyLine = (at: Across, rowIndex: number, bar: string, ctx?: ViewContext): string => {
    const row = rows[rowIndex] as Row;
    return line(at, (i, size) => {
      const column = columns[i] as TableColumn<Row>;
      const text = typeof column.render === 'function'
        ? column.render(row, rowIndex)
        : String((row as Record<string, unknown>)?.[column.key] ?? '');
      const cell = fitCell(text, size, column.align ?? 'left');
      return ctx !== undefined && i === columnIndex ? cursorPart(ctx, cell) : cell;
    }, bar);
  };

  /** Which column a screen column falls in, and how far into it. */
  const columnAt = (x: number): { index: number; offset: number } | null => {
    // In the gap after a column counts as its end, which is where a resize is
    // grabbed.
    const hit = visible(across()).find(({ start, size }) => x < start + size + gap);
    return hit === undefined ? null : { index: hit.index, offset: Math.min(hit.size, x - hit.start) };
  };

  const startAt = (index: number): boolean => {
    const was = across().first;
    leading = index;
    leading = across().first;
    return leading !== was;
  };
  /** Bring a column on screen, moving as little as that takes. */
  const showColumn = (index: number): boolean => {
    const at = across();
    if (index < at.held || at.most === 0) return false;
    if (index <= at.first) return startAt(index);
    let first = at.first;
    const whole = (): boolean => visible({ ...at, first })
      .some((v) => v.index === index && v.size === at.sizes[index]);
    while (first < index && !whole()) first++;
    return startAt(first);
  };

  let dragColumn: number | null = null;
  let dragStartWidth = 0;

  const spec: NodeSpec = {
    ...(typeof options.id === 'string' ? { id: options.id } : {}),
    focusable: true,
    view: (ctx) => {
      if (!fixedWidth) width = Math.max(1, ctx.width);
      return render(ctx).join('\n');
    },
    onLayout: (size) => {
      if (!fixedHeight && size.height > 0) scroll.setHeight(Math.max(1, size.height - above()));
    },
    onMouse: (event) => event.wheel !== null && scroll.scrollRows(event.wheel === 'up' ? -3 : 3),
    onClick: (event: NodeGestureEvent) => {
      if (showHeader && event.localY === 0) {
        const hit = columnAt(event.localX);
        if (hit === null) return false;
        const column = columns[hit.index];
        if (column?.compare === undefined) return false;
        // A click cycles asc → desc → unsorted, which is what every table
        // with a sortable header does; without the third state there is no
        // way back to the order the data arrived in.
        const next: SortDirection = sortKey !== column.key ? 'asc'
          : sortDirection === 'asc' ? 'desc' : null;
        api.sortBy(next === null ? null : column.key, next);
        return true;
      }
      // Not negative: the header branch above owns row 0 when there is a
      // header, and there is no row above row 0 when there is not.
      const bodyRow = event.localY - above();
      if (bodyRow < 0) return false;     // a fixed row, which is not one to choose
      const target = scroll.viewport.start + bodyRow;
      if (target >= order.length) return false;
      scroll.moveTo(target);
      if (cellSelection) {
        const hit = columnAt(event.localX);
        if (hit !== null) {
          columnIndex = hit.index;
          showColumn(columnIndex);
        }
      }
      announce();
      return true;
    },
    onDrag: (event: NodeGestureEvent) => {
      if (!showHeader) return false;
      if (event.phase === 'start') {
        if (event.from === null || event.from.y - event.at.y !== 0) return false;
        const hit = columnAt(event.localX - event.dx);
        if (hit === null) return false;
        // A drag starts a resize only near a column's trailing edge, which is
        // where the pointer already is when someone means to resize. Starting
        // one from anywhere in the header would make selecting a header
        // impossible.
        const size = across().sizes[hit.index] as number;
        if (hit.offset < size - 1) return false;
        dragColumn = hit.index;
        dragStartWidth = size;
        return true;
      }
      if (dragColumn === null) return false;
      const column = columns[dragColumn] as TableColumn<Row>;
      overrides.set(column.key, Math.max(minColumnWidth, dragStartWidth + event.dx));
      if (event.phase === 'end') dragColumn = null;
      return true;
    },
  };

  const render = (ctx?: ViewContext): string[] => {
    const out: string[] = [];
    const at = across();
    const bar = ctx === undefined ? '│' : part(ctx, 'rule', '│');
    if (showHeader) {
      out.push(ctx === undefined ? headerLine(at, bar)
        : part(ctx, 'header', padEnd(headerLine(at, bar), width), (t) => `\x1b[1m${t}\x1b[22m`));
    }
    for (let i = 0; i < heldRows(); i++) {
      const row = bodyLine(at, i, bar);
      out.push(ctx === undefined ? row : part(ctx, 'fixed', padEnd(row, width)));
    }
    const view = scroll.viewport;
    // The viewport is derived from `order.length`, so every position in it
    // indexes a row.
    for (let position = view.start; position < view.end; position++) {
      const index = order[position] as number;
      if (ctx === undefined || position !== scroll.cursor) out.push(bodyLine(at, index, bar));
      else out.push(cellSelection ? bodyLine(at, index, bar, ctx) : cursorPart(ctx, padEnd(bodyLine(at, index, bar), width)));
    }
    return out;
  };

  const api: DataTable<Row> = {
    spec,
    scroll,
    get value() { return currentValue(); },
    get firstColumn() { return columns[across().first]?.key ?? null; },
    scrollToColumn(key: string): boolean {
      const index = columns.findIndex((column) => column.key === key);
      return index >= 0 && showColumn(index);
    },
    get sort() { return { key: sortKey, direction: sortDirection }; },

    setRows(next: readonly Row[]): void {
      // The selected ROW is kept, not the selected position: a filter that
      // removes rows above the cursor would otherwise slide the selection
      // onto a different record while the user was looking at it.
      const keep = selectedIndex() >= 0 ? rows[selectedIndex()] : undefined;
      rows = Array.isArray(next) ? next.slice() : [];
      reorder();
      scroll.setContent({ rows: order.length });
      if (keep !== undefined) {
        const moved = order.indexOf(rows.indexOf(keep));
        if (moved >= 0) scroll.moveTo(moved);
      }
      announce();
    },

    sortBy(key: string | null, direction: SortDirection = 'asc'): void {
      const previous = selectedIndex() >= 0 ? rows[selectedIndex()] : undefined;
      sortKey = key;
      sortDirection = key === null ? null : direction;
      reorder();
      scroll.setContent({ rows: order.length });
      if (previous !== undefined) {
        const moved = order.indexOf(rows.indexOf(previous));
        if (moved >= 0) scroll.moveTo(moved);
      }
      announce();
    },

    handleKey(event: KeyEvent): boolean {
      if (event === null || typeof event !== 'object') return false;
      if (cellSelection && (event.name === 'left' || event.name === 'right')) {
        const before = columnIndex;
        columnIndex = Math.min(
          columns.length - 1,
          Math.max(0, columnIndex + (event.name === 'right' ? 1 : -1)),
        );
        if (columnIndex === before) return false;
        showColumn(columnIndex);
        announce();
        return true;
      }
      if (event.ctrl !== true && event.meta !== true) {
        if (event.name === 'right') return startAt(across().first + 1);
        if (event.name === 'left') return startAt(across().first - 1);
      }
      const moved = scroll.handleKey(event);
      if (moved) announce();
      return moved;
    },

    render,

    reset(): void {
      sortKey = null;
      sortDirection = null;
      columnIndex = 0;
      leading = 0;
      overrides.clear();
      reorder();
      scroll.setContent({ rows: order.length });
      scroll.reset();
      announce();
    },
  };

  reorder();
  return wired(api, 'data-table', options);
};

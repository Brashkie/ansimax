/**
 * ansimax/tui/grid — two-axis layout, for a node with `layout: 'grid'`.
 *
 * Rows of columns can fake a grid until something has to line up both ways: a
 * sidebar beside two rows, a footer under all of it. A grid says where the
 * lines are once and lets a child cover any rectangle between them.
 *
 * Three steps: decide which cells each child covers, find how big every column
 * and row is, and turn cells into boxes. Only the middle one is arithmetic, and
 * it is the same one-axis problem rows and columns already solve — a track is
 * a child with nothing in it.
 *
 * @module
 * @since 1.14.0
 */

import { _validateAreas } from '../panels/grid-areas.js';
import { codedError } from '../utils/helpers.js';
import type { Size } from './layout.js';

/** The lines of a grid. @since 1.14.0 */
export interface GridSpec {
  /**
   * How wide each column is: cells, a share (`'1fr'`) or `'auto'` for as wide
   * as what is in it. Default one `'1fr'` per column of {@link areas}, or a
   * single column.
   */
  columns?: readonly Size[];
  /**
   * How tall each row is, in the same terms. Rows past the end are `'auto'`,
   * so a grid can grow with its children.
   */
  rows?: readonly Size[];
  /**
   * Named rectangles, one string per row and one word per column, as CSS
   * writes them: `['head head', 'side main']`. A `.` is an empty cell.
   */
  areas?: readonly string[];
  /** Cells between columns. Default the node's `gap`. */
  columnGap?: number;
  /** Cells between rows. Default the node's `gap`. */
  rowGap?: number;
}

/** Which cells a child covers, 0-based. @since 1.14.0 */
export interface GridCell {
  column?: number;
  row?: number;
  columnSpan?: number;
  rowSpan?: number;
}

/** A child, as the grid sees it. */
export interface GridItem {
  area?: string;
  cell?: GridCell;
  intrinsic: { width: number; height: number };
}

/** A child's place, with every number filled in. */
export interface PlacedCell {
  column: number;
  row: number;
  columnSpan: number;
  rowSpan: number;
}

const natural = (value: unknown, fallback: number, least: number): number => (
  typeof value === 'number' && Number.isFinite(value)
    ? Math.max(least, Math.trunc(value)) : fallback
);

/** How many columns a grid has, and its named rectangles. */
const linesOf = (grid: GridSpec): { columns: number; named: Map<string, PlacedCell> } => {
  const named = new Map<string, PlacedCell>();
  let columns = Math.max(1, grid.columns?.length ?? 0);
  if (grid.areas !== undefined && grid.areas.length > 0) {
    const words = grid.areas.map((row) => String(row).trim().split(/\s+/));
    for (const area of _validateAreas(words)) {
      named.set(area.name, {
        column: area.col, row: area.row, columnSpan: area.colSpan, rowSpan: area.rowSpan,
      });
    }
    columns = Math.max(columns, (words[0] as string[]).length);
  }
  return { columns, named };
};

/**
 * Decide which cells every child covers.
 *
 * A child names an area, or says a cell, or says nothing and takes the next
 * free place it fits in, left to right and top to bottom. A child naming an
 * area the grid does not have is a typo, and is reported as one: placed
 * somewhere anyway it would look like a layout bug.
 */
export const placeCells = (grid: GridSpec, items: readonly GridItem[]): PlacedCell[] => {
  const { columns, named } = linesOf(grid);
  const taken = new Set<number>();
  const claim = (at: PlacedCell): PlacedCell => {
    for (let r = at.row; r < at.row + at.rowSpan; r++) {
      for (let c = at.column; c < at.column + at.columnSpan; c++) taken.add(r * columns + c);
    }
    return at;
  };

  const placed: (PlacedCell | null)[] = items.map((item) => {
    if (typeof item.area === 'string') {
      const area = named.get(item.area);
      if (area === undefined) {
        throw codedError(
          'ANSIMAX_GRID_AREA',
          `ANSIMAX_GRID_AREA: no area named "${item.area}" — this grid has `
          + `${[...named.keys()].join(', ') || 'none'}`,
          'range',
        );
      }
      return claim(area);
    }
    const { cell } = item;
    if (cell === undefined || (cell.column === undefined && cell.row === undefined)) return null;
    const column = Math.min(columns - 1, natural(cell.column, 0, 0));
    return claim({
      column,
      row: natural(cell.row, 0, 0),
      columnSpan: Math.min(columns - column, natural(cell.columnSpan, 1, 1)),
      rowSpan: natural(cell.rowSpan, 1, 1),
    });
  });

  // The children that said nothing flow around the ones that did.
  let at = 0;
  const free = (cell: PlacedCell): boolean => {
    if (cell.column + cell.columnSpan > columns) return false;
    for (let r = cell.row; r < cell.row + cell.rowSpan; r++) {
      for (let c = cell.column; c < cell.column + cell.columnSpan; c++) {
        if (taken.has(r * columns + c)) return false;
      }
    }
    return true;
  };
  return placed.map((cell, i) => {
    if (cell !== null) return cell;
    const wanted = (items[i] as GridItem).cell;
    const columnSpan = Math.min(columns, natural(wanted?.columnSpan, 1, 1));
    const rowSpan = natural(wanted?.rowSpan, 1, 1);
    for (;; at++) {
      const candidate = { column: at % columns, row: Math.floor(at / columns), columnSpan, rowSpan };
      if (free(candidate)) return claim(candidate);
    }
  });
};

/** One axis of a grid: every track's stated size and what is in it. */
export interface Tracks {
  sizes: Size[];
  /** The size each track's contents want, which is what `'auto'` means. */
  content: number[];
  gap: number;
}

/**
 * The columns and rows a grid needs, and how big their contents are.
 *
 * A child in one track sets that track's size outright. One spanning several
 * only asks that they add up to enough, and any shortfall goes to the last
 * `'auto'` track it covers — a fixed or shared track is not its to grow.
 */
export const tracksOf = (
  grid: GridSpec, items: readonly GridItem[], cells: readonly PlacedCell[], gap: number,
): { columns: Tracks; rows: Tracks } => {
  const { columns, named } = linesOf(grid);
  let rowCount = grid.rows?.length ?? 0;
  for (const cell of [...cells, ...named.values()]) {
    rowCount = Math.max(rowCount, cell.row + cell.rowSpan);
  }

  const axis = (
    count: number, stated: readonly Size[] | undefined, fallback: Size, between: number | undefined,
    start: 'column' | 'row', span: 'columnSpan' | 'rowSpan', measure: 'width' | 'height',
  ): Tracks => {
    const sizes = Array.from({ length: count }, (_, i) => stated?.[i] ?? fallback);
    const content = new Array<number>(count).fill(0);
    const spacing = natural(between, gap, 0);
    cells.forEach((cell, i) => {
      if (cell[span] !== 1) return;
      const at = cell[start];
      content[at] = Math.max(content[at] as number, (items[i] as GridItem).intrinsic[measure]);
    });
    cells.forEach((cell, i) => {
      if (cell[span] === 1) return;
      let has = spacing * (cell[span] - 1);
      let last = -1;
      for (let t = cell[start]; t < cell[start] + cell[span]; t++) {
        const size = sizes[t] as Size;
        has += typeof size === 'number' ? size : content[t] as number;
        if (size === 'auto') last = t;
      }
      const short = (items[i] as GridItem).intrinsic[measure] - has;
      if (short > 0 && last >= 0) content[last] = (content[last] as number) + short;
    });
    return { sizes, content, gap: spacing };
  };

  return {
    columns: axis(columns, grid.columns, '1fr', grid.columnGap, 'column', 'columnSpan', 'width'),
    rows: axis(rowCount, grid.rows, 'auto', grid.rowGap, 'row', 'rowSpan', 'height'),
  };
};

/** How big an axis is when nothing sizes it: its contents and its gaps. */
export const axisExtent = ({ sizes, content, gap }: Tracks): number => {
  let sum = gap * Math.max(0, sizes.length - 1);
  sizes.forEach((size, i) => {
    sum += typeof size === 'number' ? Math.max(0, Math.trunc(size)) : content[i] as number;
  });
  return sum;
};

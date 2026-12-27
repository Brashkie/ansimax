/**
 * ansimax/tui/layout — boxes before content, Phase 17.
 *
 * Up to v1.12.2 the component tree was content-driven: a node occupied
 * whatever its `view` happened to draw, every node was handed the *whole*
 * terminal as its size, and the arrangement was `panels.hsplit` over the
 * finished blocks. That is a block tree, and it is honest about being one.
 *
 * It is also why every widget in the gallery takes a hand-written
 * `width: 40`. Nothing could tell a table how wide it was, so the caller had
 * to, and the number was right until the pane changed.
 *
 * This module inverts the order. Boxes are solved first — as a constraint
 * system, with the solver this library already ships — and only then is each
 * node asked to draw itself *into its box*. Which is what lets a node say
 * `width: '2fr'` and mean it.
 *
 * ```
 *   content-driven (≤ 1.12.2)        box-driven (this module)
 *   view() -> block                  constraints -> box
 *   block  -> rect                   box         -> view()
 *                                    blocks      -> composite
 * ```
 *
 * **Nothing changes for a tree that does not ask for it.** A node declaring
 * none of the sizing properties lays out exactly as before, byte for byte —
 * {@link usesSizing} is the switch, and the published build is the reference
 * the suite checks against.
 *
 * ## Why a solver rather than a division
 *
 * Splitting leftover space between fractional children is arithmetic. The
 * moment one of them has a minimum it is not: giving the 20-column minimum to
 * one child takes space from the others' fractions, which can push a second
 * child under *its* minimum, and resolving that by hand is a fixpoint loop
 * with no guaranteed end. A constraint system answers it directly, says when
 * the answer is impossible instead of silently producing a wrong one, and is
 * already here.
 *
 * @module
 * @since 1.13.0
 */

import { cloneGrid, createGrid, paintRow, styleOf, type CellGrid } from '../buffer/cells.js';
import { BOX_CHARS, type BoxCharStyle } from '../utils/box-chars.js';
import { padEnd, visibleLen } from '../utils/helpers.js';
import {
  axisExtent, placeCells, tracksOf,
  type GridCell, type GridItem, type GridSpec, type Tracks,
} from './grid.js';
import { scrollbar } from './viewport.js';
import { solveSizes, type SizeItem } from '../solver/index.js';

/**
 * How big a node wants to be along one axis.
 *
 * - a number — exactly that many cells, narrowed by any min/max beside it
 * - `'<n>fr'` — a share of what is left after the fixed children, split
 *   between the fractional siblings in proportion to their numbers
 * - `'auto'` — as big as the content drew, which yields to any `fr` sibling
 *
 * @since 1.13.0
 */
export type Size = number | `${number}fr` | 'auto';

/**
 * Space inside the border, in cells.
 *
 * One number, or the CSS shorthands `[vertical, horizontal]` and
 * `[top, right, bottom, left]`, or the long form `{ left: 1 }` — which is
 * what everyone writes first, and which silently meant *no padding* until
 * 1.13.0 read it. An omitted side is zero.
 *
 * @since 1.13.0
 */
export type Padding =
  | number
  | readonly [number, number]
  | readonly [number, number, number, number]
  | Partial<Edges>;

/**
 * What a node does with content that does not fit its box.
 *
 * `'visible'` lets it spill, which is the pre-1.13 behaviour and stays the
 * default. `'hidden'` clips. `'scroll'` clips and keeps an offset, so an
 * application can move the window without the content knowing.
 *
 * @since 1.13.0
 */
export type Overflow = 'visible' | 'hidden' | 'scroll';

/** The sizing half of a {@link NodeSpec}, kept apart so the switch can test for it. @since 1.13.0 */
export interface SizingSpec {
  width?: Size;
  height?: Size;
  minWidth?: number;
  maxWidth?: number;
  minHeight?: number;
  maxHeight?: number;
  padding?: Padding;
  /** Draw a border, in the shared box style. `true` means `'single'`. */
  border?: boolean | BoxCharStyle;
  /** A title drawn into the top border. Ignored without one. */
  title?: string;
  overflow?: Overflow;
  /** Rows and columns scrolled away, for `overflow: 'scroll'`. */
  scrollTop?: number;
  scrollLeft?: number;
  /**
   * With `overflow: 'scroll'`, keep a column at the right edge for a scrollbar.
   * It is drawn when there is more than fits. @since 1.14.0
   */
  scrollbar?: boolean;
  /** The lines of the grid, for `layout: 'grid'`. @since 1.14.0 */
  grid?: GridSpec;
  /** Which named area of the parent's grid this fills. @since 1.14.0 */
  area?: string;
  /** Which cells of the parent's grid this covers. @since 1.14.0 */
  cell?: GridCell;
  /**
   * Lift this node out of the arrangement and draw it over everything else.
   *
   * What a dropdown, a tooltip or a dialog is: it takes no room, its siblings
   * are laid out as if it were not there, and it hides what is under it.
   * Placed relative to its parent's content, and moved back inside the frame
   * if it would leave it.
   *
   * @since 1.14.0
   */
  float?: FloatSpec;
}

/** Where a floating node goes, along each axis. @since 1.14.0 */
export interface FloatSpec {
  /** A column from the parent's left, or where to align. Default `0`. */
  x?: number | 'center' | 'end';
  /** A row from the parent's top, or where to align. Default `0`. */
  y?: number | 'center' | 'end';
}

/** A solved box, in cells, absolute to the frame. @since 1.13.0 */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The four edges a padding value expands to. @since 1.13.0 */
export interface Edges {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const whole = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback
);

/** `12`, `[1, 2]` or `[1, 2, 3, 4]` as four edges. */
export const edgesOf = (padding: Padding | undefined): Edges => {
  if (padding === undefined) return { top: 0, right: 0, bottom: 0, left: 0 };
  if (typeof padding === 'number') {
    const n = Math.max(0, whole(padding, 0));
    return { top: n, right: n, bottom: n, left: n };
  }
  if (!Array.isArray(padding)) {
    const sides = padding as Partial<Edges>;
    return {
      top: Math.max(0, whole(sides.top, 0)),
      right: Math.max(0, whole(sides.right, 0)),
      bottom: Math.max(0, whole(sides.bottom, 0)),
      left: Math.max(0, whole(sides.left, 0)),
    };
  }
  if (padding.length === 2) {
    const v = Math.max(0, whole(padding[0], 0));
    const h = Math.max(0, whole(padding[1], 0));
    return { top: v, right: h, bottom: v, left: h };
  }
  return {
    top: Math.max(0, whole(padding[0], 0)),
    right: Math.max(0, whole(padding[1], 0)),
    bottom: Math.max(0, whole(padding[2], 0)),
    left: Math.max(0, whole(padding[3], 0)),
  };
};

/** The style a `border` value asks for, or `null` for no border. */
export const borderStyleOf = (border: boolean | BoxCharStyle | undefined): BoxCharStyle | null => {
  if (border === undefined || border === false) return null;
  if (border === true) return 'single';
  return BOX_CHARS[border] ? border : 'single';
};

/** A `Size` as a fraction count, or `null` when it is not fractional. */
export const fractionOf = (size: Size | undefined): number | null => {
  if (typeof size !== 'string') return null;
  const match = /^(\d*\.?\d+)fr$/.exec(size);
  if (match === null) return null;
  const n = Number(match[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** A `Size` as a fixed cell count, or `null`. */
export const fixedOf = (size: Size | undefined): number | null => (
  typeof size === 'number' && Number.isFinite(size) ? Math.max(0, Math.trunc(size)) : null
);

/**
 * Whether anything in this subtree asks for the box-driven path.
 *
 * The switch that keeps every pre-1.13 tree laying out exactly as it did: no
 * sizing declared anywhere means the old block arrangement runs, unchanged and
 * un-second-guessed.
 *
 * @since 1.13.0
 */
export const usesSizing = (spec: SizingSpec & { children?: readonly unknown[] }): boolean => {
  if (spec === null || typeof spec !== 'object') return false;
  if (spec.width !== undefined || spec.height !== undefined) return true;
  if (spec.minWidth !== undefined || spec.maxWidth !== undefined) return true;
  if (spec.minHeight !== undefined || spec.maxHeight !== undefined) return true;
  if (spec.padding !== undefined || spec.border !== undefined) return true;
  if (spec.overflow !== undefined || spec.float !== undefined) return true;
  if ((spec as { layout?: string }).layout === 'grid') return true;
  const kids = Array.isArray(spec.children) ? spec.children : [];
  for (const kid of kids) {
    if (usesSizing(kid as SizingSpec & { children?: readonly unknown[] })) return true;
  }
  return false;
};

// ── solving the boxes ────────────────────────────────────────────────────

/** What a caller has to tell the layout about one node. */
export interface LayoutNodeInput {
  spec: SizingSpec & { layout?: 'rows' | 'columns' | 'grid'; gap?: number };
  /** Children, in order. */
  children: LayoutNodeInput[];
  /**
   * What the node's own content measures at when nothing sizes it.
   *
   * The chicken-and-egg of intrinsic sizing: measuring needs rendering, and
   * rendering wants the box. Measured against the space available and then
   * held only as a preference, so a fractional sibling always wins.
   */
  intrinsic: { width: number; height: number };
  /**
   * How many rows the node's *own* content takes, above its children.
   *
   * A node here can draw itself and have children, which CSS has no word for.
   * The children start below that content, so it comes off the content box
   * before they are fitted into it — without this they are composited over the
   * node's own first rows, and a header plus a body renders as one mangled
   * line.
   */
  ownRows?: number;
}

/** A solved box, in cells, absolute to the frame. @since 1.13.0 */
export interface SolvedBox {
  input: LayoutNodeInput;
  box: Box;
  /** The box minus border and padding — where children and content go. */
  content: Box;
  /** True when the children could not be fitted and had to overflow. */
  overflowed: boolean;
  /**
   * The part of the frame this node may draw in: what every ancestor that
   * clips, or has a border to keep, leaves of it. @since 1.14.0
   */
  clip: Box;
  /** How far the content is scrolled, held inside what there is. @since 1.14.0 */
  scroll: { top: number; left: number };
  /** The size of everything inside, visible or not. @since 1.14.0 */
  extent: { width: number; height: number };
}

const intersect = (a: Box, b: Box): Box => {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  return {
    x,
    y,
    width: Math.max(0, Math.min(a.x + a.width, b.x + b.width) - x),
    height: Math.max(0, Math.min(a.y + a.height, b.y + b.height) - y),
  };
};

/** The column a scrollbar keeps. @internal */
export const barWidth = (spec: SizingSpec): number => (
  spec.overflow === 'scroll' && spec.scrollbar === true ? 1 : 0
);

const chromeOf = (spec: SizingSpec): Edges => {
  const pad = edgesOf(spec.padding);
  const border = borderStyleOf(spec.border) === null ? 0 : 1;
  return {
    top: pad.top + border,
    right: pad.right + border + barWidth(spec),
    bottom: pad.bottom + border,
    left: pad.left + border,
  };
};

const sizeOn = (spec: SizingSpec, axis: 'width' | 'height'): Size | undefined =>
  (axis === 'width' ? spec.width : spec.height);

const minOn = (spec: SizingSpec, axis: 'width' | 'height'): number | undefined =>
  (axis === 'width' ? spec.minWidth : spec.minHeight);

const maxOn = (spec: SizingSpec, axis: 'width' | 'height'): number | undefined =>
  (axis === 'width' ? spec.maxWidth : spec.maxHeight);

/**
 * One child, as a question for `solveSizes`.
 *
 * The three kinds of size map onto the three things that module already
 * answers, which is why it is the right module to ask:
 *
 * - a number is a minimum and a maximum at once — stated, so it holds
 * - `<n>fr` is a weight with no preference, so it takes a share of the spare
 * - `auto` is a preference with weight `0`: it holds the size it drew at
 *   exactly as far as nothing else needs the space
 */
const itemFor = (
  kid: LayoutNodeInput,
  axis: 'width' | 'height',
  id: string,
): SizeItem => {
  const spec = kid.spec;
  const size = sizeOn(spec, axis);
  const min = minOn(spec, axis);
  const max = maxOn(spec, axis);
  const item: { -readonly [K in keyof SizeItem]: SizeItem[K] } = { id };

  if (min !== undefined) item.min = Math.max(0, whole(min, 0));
  if (max !== undefined) item.max = Math.max(0, whole(max, 0));

  const fixed = fixedOf(size);
  if (fixed !== null) {
    // A stated number, narrowed by whatever min/max was stated beside it —
    // `{ width: 10, minWidth: 20 }` resolves to 20, the reading every layout
    // engine takes, rather than reporting an impossible system.
    const low = Math.max(item.min ?? 0, Math.min(fixed, item.max ?? fixed));
    item.min = low;
    item.max = Math.max(low, item.max ?? low);
    item.weight = 0;
    return item;
  }

  const fr = fractionOf(size);
  if (fr !== null) {
    // Weight only, and deliberately no `prefer`: a preference is weighted by
    // the same number, so `prefer: 0` on a `2fr` child reads as "I would like
    // to be zero, and I mean it twice as much as my siblings" — which is how
    // the first draft of this gave a `2fr` panel one column.
    item.weight = fr;
    return item;
  }

  const intrinsic = axis === 'width' ? kid.intrinsic.width : kid.intrinsic.height;
  item.prefer = Math.max(0, whole(intrinsic, 0));
  item.weight = 0;
  return item;
};

/** Answers {@link fitTracks} already has, oldest first. */
const FITS = new Map<string, { sizes: number[]; overflowed: boolean }>();
const MAX_FITS = 1024;

/**
 * `solveSizes`, remembering its answers.
 *
 * A frame asks the same questions as the one before it: the panels are where
 * they were and only what is in them changed. The answer is a function of the
 * numbers and nothing else, so the numbers are the key — which also means a
 * resize or a new `minWidth` cannot be served a stale one.
 */
const fitTracks = (
  total: number, gap: number, items: SizeItem[],
): { sizes: number[]; overflowed: boolean } => {
  let key = `${total};${gap}`;
  for (const item of items) key += `;${item.min},${item.max},${item.prefer},${item.weight}`;
  const known = FITS.get(key);
  if (known !== undefined) return known;

  const solved = solveSizes({ total, gap, items });
  const answer = {
    sizes: items.map((item) => Math.max(0, Math.round(solved.sizes.get(item.id) ?? 0))),
    overflowed: solved.overflowed,
  };
  if (FITS.size >= MAX_FITS) FITS.delete(FITS.keys().next().value as string);
  FITS.set(key, answer);
  return answer;
};

/**
 * Children that all state their size and all fit: nothing to solve.
 *
 * What a long list is, and worth asking first — a thousand rows of height 1
 * should not become a thousand constraints.
 */
const stack = (
  total: number, gap: number, kids: readonly LayoutNodeInput[], axis: 'width' | 'height',
): { sizes: number[]; overflowed: boolean } | null => {
  let used = gap * Math.max(0, kids.length - 1);
  const sizes = new Array<number>(kids.length);
  for (let i = 0; i < kids.length; i++) {
    const { spec } = kids[i] as LayoutNodeInput;
    const size = sizeOn(spec, axis);
    if (typeof size !== 'number' || !(size >= 0) || size === Number.POSITIVE_INFINITY
      || minOn(spec, axis) !== undefined || maxOn(spec, axis) !== undefined) return null;
    sizes[i] = Math.trunc(size);
    used += sizes[i] as number;
  }
  return used <= total ? { sizes, overflowed: false } : null;
};

/** How big a child is across the axis it is not stacked along. */
const crossSize = (kid: LayoutNodeInput, axis: 'width' | 'height', available: number): number => {
  const spec = kid.spec;
  const fixed = fixedOf(sizeOn(spec, axis));
  const min = minOn(spec, axis);
  const max = maxOn(spec, axis);
  // A fraction across the axis is a share of one thing, which is the whole of
  // it. `auto` and nothing-said both fill, because a row of panels that each
  // shrink to their text is not a row of panels.
  let value = fixed ?? available;
  if (min !== undefined) value = Math.max(value, Math.max(0, whole(min, 0)));
  if (max !== undefined) value = Math.min(value, Math.max(0, whole(max, 0)));
  return Math.max(0, Math.min(value, available));
};

/** A floating node's size: as stated, as big as what is in it, or its parent's. */
const floatSize = (
  kid: LayoutNodeInput, axis: 'width' | 'height', most: number, parent: number,
): number => {
  const size = sizeOn(kid.spec, axis);
  const intrinsic = Math.max(0, whole(kid.intrinsic[axis], 0));
  let value = fixedOf(size) ?? (fractionOf(size) === null ? intrinsic : parent);
  const min = minOn(kid.spec, axis);
  const max = maxOn(kid.spec, axis);
  if (min !== undefined) value = Math.max(value, whole(min, 0));
  if (max !== undefined) value = Math.min(value, Math.max(0, whole(max, 0)));
  return Math.min(value, most);
};

const floatAt = (
  at: number | 'center' | 'end' | undefined,
  start: number, room: number, size: number, most: number,
): number => {
  const wanted = at === 'center' ? start + Math.floor((room - size) / 2)
    : at === 'end' ? start + room - size
      : start + whole(at, 0);
  return Math.max(0, Math.min(wanted, most - size));
};

/** Boxes for the children of a grid. */
const fitGrid = (
  grid: GridSpec, kids: readonly LayoutNodeInput[], room: Box, gap: number,
): { boxes: Box[]; overflowed: boolean } => {
  const items = kids.map(gridItem);
  const cells = placeCells(grid, items);
  const { columns, rows } = tracksOf(grid, items, cells, gap);

  const solve = (tracks: Tracks, total: number): { starts: number[]; ends: number[]; overflowed: boolean } => {
    // Tracks that are only as big as what is in them leave the rest empty. In a
    // row of panels the last one would stretch to the edge; a grid's lines are
    // where its author put them.
    const exact = tracks.sizes.map((size, i) => (
      typeof size === 'number' ? Math.max(0, Math.trunc(size)) : tracks.content[i] as number
    ));
    const need = exact.reduce((sum, size) => sum + size, tracks.gap * Math.max(0, exact.length - 1));
    const settled = need <= total && tracks.sizes.every((size) => fractionOf(size) === null);
    const solved = settled ? { sizes: exact, overflowed: false }
      : fitTracks(total, tracks.gap, tracks.sizes.map((size, i) => itemFor({
        spec: { width: size },
        children: [],
        intrinsic: { width: tracks.content[i] as number, height: 0 },
      }, 'width', `t${i}`)));
    const starts: number[] = [];
    const ends: number[] = [];
    let at = 0;
    for (const size of solved.sizes) {
      starts.push(at);
      ends.push(at + size);
      at += size + tracks.gap;
    }
    return { starts, ends, overflowed: solved.overflowed };
  };
  const across = solve(columns, room.width);
  const down = solve(rows, room.height);

  return {
    overflowed: across.overflowed || down.overflowed,
    boxes: cells.map((cell, i) => {
      const x = across.starts[cell.column] as number;
      const y = down.starts[cell.row] as number;
      const width = (across.ends[cell.column + cell.columnSpan - 1] as number) - x;
      const height = (down.ends[cell.row + cell.rowSpan - 1] as number) - y;
      const kid = kids[i] as LayoutNodeInput;
      // A child fills its cells unless it said a size, and never leaves them.
      return {
        x: room.x + x,
        y: room.y + y,
        width: crossSize(kid, 'width', width),
        height: crossSize(kid, 'height', height),
      };
    }),
  };
};

const gridItem = (kid: LayoutNodeInput): GridItem => ({
  intrinsic: kid.intrinsic,
  ...(kid.spec.area === undefined ? {} : { area: kid.spec.area }),
  ...(kid.spec.cell === undefined ? {} : { cell: kid.spec.cell }),
});

/** How big a grid is when nothing sizes it. @internal */
export const gridExtent = (
  grid: GridSpec, kids: readonly LayoutNodeInput[], gap: number,
): { width: number; height: number } => {
  const items = kids.map(gridItem);
  const { columns, rows } = tracksOf(grid, items, placeCells(grid, items), gap);
  return { width: axisExtent(columns), height: axisExtent(rows) };
};

/**
 * Solve every box in a tree, parents before children.
 *
 * A tree layout is hierarchical: once a parent's box is known, its children
 * are a one-axis fitting problem and nothing outside the parent can change the
 * answer. So this is a walk that calls {@link solveSizes} once per parent,
 * rather than one global constraint system — which would be the same answer
 * reached more slowly, and would make an impossible constraint anywhere
 * poison the whole frame instead of the subtree that asked for it.
 *
 * Rows scrolled out of sight that cannot take focus and have no `id` are left
 * out of the result: a list of ten thousand answers for the forty on screen.
 *
 * @since 1.13.0
 */
export const solveLayout = (
  root: LayoutNodeInput,
  viewport: { width: number; height: number },
): SolvedBox[] => {
  const out: SolvedBox[] = [];

  const place = (node: LayoutNodeInput, box: Box, clip: Box): void => {
    const chrome = chromeOf(node.spec);
    const content: Box = {
      x: box.x + chrome.left,
      y: box.y + chrome.top,
      width: Math.max(0, box.width - chrome.left - chrome.right),
      height: Math.max(0, box.height - chrome.top - chrome.bottom),
    };

    const { spec } = node;
    const kids = node.children.filter((kid) => kid.spec.float === undefined);
    const scrolls = spec.overflow === 'scroll';
    const extent = {
      width: Math.max(0, whole(node.intrinsic.width, 0) - chrome.left - chrome.right),
      height: Math.max(0, whole(node.intrinsic.height, 0) - chrome.top - chrome.bottom),
    };
    const scroll = { top: 0, left: 0 };
    if (scrolls) {
      const top = Math.max(0, whole(spec.scrollTop, 0));
      const left = Math.max(0, whole(spec.scrollLeft, 0));
      // A node that only draws itself keeps the offset it was given, as it
      // always has. One with children is held where there is something to see.
      const held = node.children.length > 0;
      scroll.top = held ? Math.min(top, Math.max(0, extent.height - content.height)) : top;
      scroll.left = held ? Math.min(left, Math.max(0, extent.width - content.width)) : left;
    }
    const report = (overflowed: boolean): void => {
      out.push({ input: node, box, content, overflowed, clip, scroll, extent });
    };
    if (node.children.length === 0) {
      report(false);
      return;
    }

    // Children stay off a border, and off whatever a clipping node cuts away.
    const kidClip = spec.border !== undefined || (spec.overflow ?? 'visible') !== 'visible'
      ? intersect(clip, content) : clip;

    // Inside a scrolling node there is as much room as the content wants, and
    // the window onto it moves. Otherwise there is the room there is.
    const columnsOf = spec.layout === 'columns';
    const inside: Box = {
      x: content.x - scroll.left,
      y: content.y - scroll.top,
      width: scrolls && columnsOf ? Math.max(content.width, extent.width) : content.width,
      height: scrolls ? Math.max(content.height, extent.height) : content.height,
    };

    // The node's own content sits above its children, so what is left for them
    // is the content box minus those rows.
    const ownRows = Math.max(0, Math.min(whole(node.ownRows, 0), inside.height));
    const forKids: Box = {
      x: inside.x,
      y: inside.y + ownRows,
      width: inside.width,
      height: inside.height - ownRows,
    };

    const gap = Math.max(0, whole(node.spec.gap, 0));

    if (node.spec.layout === 'grid') {
      const laid = fitGrid(node.spec.grid ?? {}, kids, forKids, gap);
      report(laid.overflowed);
      kids.forEach((kid, i) => {
        place(kid, laid.boxes[i] as Box, kidClip);
      });
      placeFloats(node, content);
      return;
    }

    const columns = node.spec.layout === 'columns';
    const axis: 'width' | 'height' = columns ? 'width' : 'height';
    const cross: 'width' | 'height' = columns ? 'height' : 'width';

    const solved = stack(forKids[axis], gap, kids, axis)
      ?? fitTracks(forKids[axis], gap, kids.map((kid, i) => itemFor(kid, axis, `k${i}`)));

    report(solved.overflowed);

    let offset = 0;
    for (let i = 0; i < kids.length; i++) {
      const kid = kids[i] as LayoutNodeInput;
      const along = solved.sizes[i] as number;
      // A plain row scrolled out of sight: nobody can see it, focus it or ask
      // for it by name, so where it would have been is nobody's question.
      if (scrolls && !columns && kid.children.length === 0
        && (forKids.y + offset + along <= kidClip.y || forKids.y + offset >= kidClip.y + kidClip.height)
        && (kid.spec as { focusable?: boolean }).focusable !== true
        && (kid.spec as { id?: string }).id === undefined) {
        offset += along + gap;
        continue;
      }
      const across = crossSize(kid, cross, forKids[cross]);
      const kidBox: Box = columns
        ? { x: forKids.x + offset, y: forKids.y, width: along, height: across }
        : { x: forKids.x, y: forKids.y + offset, width: across, height: along };
      offset += along + gap;
      place(kid, kidBox, kidClip);
    }
    placeFloats(node, content);
  };

  const placeFloats = (node: LayoutNodeInput, within: Box): void => {
    for (const kid of node.children) {
      if (kid.spec.float === undefined) continue;
      const width = floatSize(kid, 'width', frame.width, within.width);
      const height = floatSize(kid, 'height', frame.height, within.height);
      place(kid, {
        x: floatAt(kid.spec.float.x, within.x, within.width, width, frame.width),
        y: floatAt(kid.spec.float.y, within.y, within.height, height, frame.height),
        width,
        height,
      }, { x: 0, y: 0, ...frame });
    }
  };

  const frame = {
    width: Math.max(0, whole(viewport.width, 0)),
    height: Math.max(0, whole(viewport.height, 0)),
  };
  const screen = { x: 0, y: 0, ...frame };
  place(root, screen, screen);
  return out;
};

// ── drawing a box ────────────────────────────────────────────────────────

/**
 * Clip or pad `lines` to exactly `box.width × box.height`.
 *
 * `scroll` drops rows and columns from the front before clipping, which is
 * what makes an offset a property of the box rather than of the content: a
 * table does not have to know it is scrolled.
 *
 * @since 1.13.0
 */
export const fitToBox = (
  lines: readonly string[],
  box: { width: number; height: number },
  spec: SizingSpec = {},
): string[] => {
  const overflow = spec.overflow ?? 'visible';
  if (overflow === 'visible') return [...lines];

  const top = overflow === 'scroll' ? Math.max(0, whole(spec.scrollTop, 0)) : 0;
  const left = overflow === 'scroll' ? Math.max(0, whole(spec.scrollLeft, 0)) : 0;

  const out: string[] = [];
  for (let row = 0; row < box.height; row++) {
    const line = lines[row + top] ?? '';
    const shown = left > 0 ? sliceCells(line, left, left + box.width) : line;
    out.push(padEnd(clipCells(shown, box.width), box.width));
  }
  return out;
};

// Visible-width slicing. `truncateAnsi` adds an ellipsis, which is right for a
// label and wrong for a viewport: a clipped row is not an abbreviation.
const clipCells = (line: string, width: number): string => (
  visibleLen(line) <= width ? line : sliceCells(line, 0, width)
);

const sliceCells = (line: string, from: number, to: number): string => {
  // No empty-string guard: `''.split` yields one empty part and the loop
  // already skips those, so the answer is already `''`.
  let at = 0;
  let out = '';
  // Escape sequences are carried through without counting, so a clipped row
  // keeps the colour it was drawn in.
  const parts = line.split(/(\x1b\[[0-9;:?]*[A-Za-z])/g);
  for (const part of parts) {
    if (part === '') continue;
    if (part.charCodeAt(0) === 0x1b) {
      out += part;
      continue;
    }
    for (const ch of part) {
      const w = visibleLen(ch);
      if (at >= from && at + w <= to) out += ch;
      at += w;
      if (at >= to) break;
    }
    if (at >= to) break;
  }
  return out;
};

/** Everything that decides what a node looks like, as it was when it was drawn. */
export interface PaintedBox {
  lines: readonly string[];
  box: Box;
  content: Box;
  clip: Box;
  border: BoxCharStyle | null;
  title: string;
  /** Hides what is under it, rather than letting blanks show through. */
  opaque: boolean;
  /** Rows and columns scrolled off the front of the content. */
  top: number;
  left: number;
  /** The node's resolved style as a painted sample, `''` for none. */
  ink: string;
  /** The same for its border. */
  borderInk: string;
  /** The scrollbar's column and the rows its thumb covers, or `null`. */
  bar: { x: number; from: number; to: number } | null;
}

const barOf = (placed: SolvedBox, spec: SizingSpec): PaintedBox['bar'] => {
  if (barWidth(spec) === 0) return null;
  const { content, extent, scroll } = placed;
  const thumb = scrollbar({
    start: scroll.top,
    end: scroll.top + content.height,
    size: content.height,
    total: extent.height,
    atTop: scroll.top === 0,
    atBottom: scroll.top + content.height >= extent.height,
  }, content.height);
  return thumb === null ? null : {
    x: content.x + content.width,
    from: content.y + thumb.start,
    to: content.y + thumb.start + thumb.size,
  };
};

/** @internal */
export const paintedBox = (
  lines: readonly string[], placed: SolvedBox, spec: SizingSpec,
  ink: { text: string; border: string; fill: boolean } | null = null,
): PaintedBox => {
  const { box, content, clip, scroll } = placed;
  return {
    lines,
    box,
    content,
    clip,
    border: borderStyleOf(spec.border),
    title: typeof spec.title === 'string' ? spec.title : '',
    opaque: spec.float !== undefined || ink?.fill === true,
    ink: ink?.text ?? '',
    borderInk: ink?.border ?? '',
    top: scroll.top,
    left: scroll.left,
    bar: barOf(placed, spec),
  };
};

/**
 * Paint one row of a node — its border, title and content — into the frame.
 *
 * The same picture as {@link fitToBox} then {@link drawChrome}, without
 * building it as text first: clipping is a pair of columns rather than a
 * rewrite of every row, and padding is cells that are simply not painted.
 *
 * By the row, because a row of the frame depends on the nodes that cover it
 * and on nothing else. That is what makes repainting only the damaged ones
 * exact rather than approximate.
 *
 * @internal
 */
const paintBoxRow = (
  grid: CellGrid, node: PaintedBox, y: number, base: number, rule: number,
): void => {
  const { box, content, border, clip } = node;
  const left = clip.x;
  const right = clip.x + clip.width;
  const edge = { from: Math.max(left, box.x), to: Math.min(right, box.x + box.width), base: rule };
  if (node.opaque) paintRow(grid, ' '.repeat(box.width), box.x, y, { ...edge, base });
  if (border !== null && box.width > 0) {
    const chars = BOX_CHARS[border];
    const span = Math.max(0, box.width - 2);
    if (y === box.y || y === box.y + box.height - 1) {
      const first = y === box.y;
      paintRow(grid, `${first ? chars.tl : chars.bl}${chars.h.repeat(span)}${first ? chars.tr : chars.br}`,
        box.x, y, edge);
      if (first && node.title !== '') {
        paintRow(grid, ` ${node.title} `, box.x + 1, y, {
          from: Math.max(left, box.x + 1), to: Math.min(right, box.x + 1 + span), base: rule,
        });
      }
    } else {
      paintRow(grid, chars.v, box.x, y, edge);
      paintRow(grid, chars.v, box.x + box.width - 1, y, edge);
    }
  }

  const row = y - content.y;
  if (row < 0 || row >= content.height) return;
  const { bar } = node;
  if (bar !== null) paintRow(grid, y >= bar.from && y < bar.to ? '█' : '│', bar.x, y, edge);
  const line = node.lines[row + node.top];
  if (line === undefined || line === '') return;
  paintRow(grid, line, content.x - node.left, y, {
    from: Math.max(left, content.x),
    to: Math.min(right, content.x + content.width),
    transparent: 0x20,
    base,
  });
};

const sameBox = (a: Box, b: Box): boolean => (
  a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
);

/** A frame painted from boxes, and what it was painted from. */
export interface PaintedFrame {
  grid: CellGrid;
  /** In paint order: whatever comes later is on top. */
  nodes: readonly PaintedBox[];
  /** Per row, whether it may differ from the frame this one was built on. */
  dirty: Uint8Array;
  /** The frame this one was built on, or `null` when it was painted whole. */
  base: CellGrid | null;
}

/**
 * Paint a list of boxes, starting from the last frame when there is one.
 *
 * Every node is compared with the node that held its place in the paint order.
 * One that is the same contributes the same cells to every row; one that
 * differs only in some of its lines damages only those rows. The rest of the
 * frame is copied, and the result is cell for cell what painting it whole
 * would have given.
 *
 * @internal
 */
export const paintFrame = (
  nodes: readonly PaintedBox[],
  size: { width: number; height: number },
  last: PaintedFrame | undefined,
): PaintedFrame => {
  const dirty = new Uint8Array(size.height);
  const copy = last !== undefined && last.nodes.length === nodes.length
    && last.grid.width === size.width && last.grid.height === size.height
    ? cloneGrid(last.grid) : null;
  const grid = copy ?? createGrid(size.width, size.height);

  if (copy === null || last === undefined) dirty.fill(1);
  else {
    const mark = (box: Box): void => {
      dirty.fill(1, Math.max(0, box.y), Math.max(0, box.y + box.height));
    };
    for (let i = 0; i < nodes.length; i++) {
      const now = nodes[i] as PaintedBox;
      const was = last.nodes[i] as PaintedBox;
      if (!sameBox(now.box, was.box) || !sameBox(now.content, was.content)
        || !sameBox(now.clip, was.clip)
        || now.border !== was.border || now.title !== was.title || now.opaque !== was.opaque
        || now.ink !== was.ink || now.borderInk !== was.borderInk
        || now.top !== was.top || now.left !== was.left
        || now.bar?.from !== was.bar?.from || now.bar?.to !== was.bar?.to) {
        mark(was.box);
        mark(now.box);
        continue;
      }
      if (now.lines === was.lines) continue;
      for (let row = 0; row < now.content.height; row++) {
        if (now.lines[row + now.top] !== was.lines[row + now.top]) {
          dirty.fill(1, now.content.y + row, now.content.y + row + 1);
        }
      }
    }
    for (let y = 0; y < size.height; y++) {
      if (dirty[y] === 0) continue;
      grid.glyphs.fill(0x20, y * grid.width, (y + 1) * grid.width);
      grid.styles.fill(0, y * grid.width, (y + 1) * grid.width);
    }
  }

  for (const node of nodes) {
    const stop = Math.min(node.clip.y + node.clip.height, node.box.y + node.box.height);
    const base = node.ink === '' ? 0 : styleOf(grid.pool, node.ink);
    const rule = node.borderInk === '' ? base : styleOf(grid.pool, node.borderInk, base);
    for (let y = Math.max(node.clip.y, node.box.y); y < stop; y++) {
      if (dirty[y] === 1) paintBoxRow(grid, node, y, base, rule);
    }
  }
  return { grid, nodes, dirty, base: copy === null || last === undefined ? null : last.grid };
};

/**
 * Draw a node's border and padding around its content.
 *
 * Returns rows exactly `box.width` wide and `box.height` tall, so the result
 * can go straight to `compositeLayers` at the box's origin.
 *
 * @since 1.13.0
 */
export const drawChrome = (
  content: readonly string[],
  box: { width: number; height: number },
  spec: SizingSpec = {},
): string[] => {
  const style = borderStyleOf(spec.border);
  const pad = edgesOf(spec.padding);
  const frame = style === null ? 0 : 1;
  const innerW = Math.max(0, box.width - pad.left - pad.right - frame * 2);
  const innerH = Math.max(0, box.height - pad.top - pad.bottom - frame * 2);

  const body: string[] = [];
  for (let row = 0; row < innerH; row++) {
    const line = content[row] ?? '';
    body.push(padEnd(clipCells(line, innerW), innerW));
  }

  const padded = [
    ...Array.from({ length: pad.top }, () => ' '.repeat(innerW)),
    ...body,
    ...Array.from({ length: pad.bottom }, () => ' '.repeat(innerW)),
  ].map((line) => `${' '.repeat(pad.left)}${line}${' '.repeat(pad.right)}`);

  if (style === null) return padded;

  const chars = BOX_CHARS[style];
  const span = Math.max(0, box.width - 2);
  const title = typeof spec.title === 'string' && spec.title !== '' ? ` ${spec.title} ` : '';
  // A title longer than the edge is clipped rather than widening the box: the
  // box was already solved, and a border that grows would break the layout it
  // was solved into.
  const label = visibleLen(title) > span ? clipCells(title, span) : title;
  const rest = Math.max(0, span - visibleLen(label));
  const top = `${chars.tl}${label}${chars.h.repeat(rest)}${chars.tr}`;
  const bottom = `${chars.bl}${chars.h.repeat(span)}${chars.br}`;

  return [
    top,
    ...padded.map((line) => `${chars.v}${padEnd(clipCells(line, span), span)}${chars.v}`),
    bottom,
  ].slice(0, Math.max(0, box.height));
};

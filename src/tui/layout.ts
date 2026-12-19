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

import { BOX_CHARS, type BoxCharStyle } from '../utils/box-chars.js';
import { padEnd, visibleLen } from '../utils/helpers.js';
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
  if (spec.overflow !== undefined) return true;
  const kids = Array.isArray(spec.children) ? spec.children : [];
  for (const kid of kids) {
    if (usesSizing(kid as SizingSpec & { children?: readonly unknown[] })) return true;
  }
  return false;
};

// ── solving the boxes ────────────────────────────────────────────────────

/** What a caller has to tell the layout about one node. */
export interface LayoutNodeInput {
  spec: SizingSpec & { layout?: 'rows' | 'columns'; gap?: number };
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
}

const chromeOf = (spec: SizingSpec): Edges => {
  const pad = edgesOf(spec.padding);
  const border = borderStyleOf(spec.border) === null ? 0 : 1;
  return {
    top: pad.top + border,
    right: pad.right + border,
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
 * @since 1.13.0
 */
export const solveLayout = (
  root: LayoutNodeInput,
  viewport: { width: number; height: number },
): SolvedBox[] => {
  const out: SolvedBox[] = [];

  const place = (node: LayoutNodeInput, box: Box): void => {
    const chrome = chromeOf(node.spec);
    const content: Box = {
      x: box.x + chrome.left,
      y: box.y + chrome.top,
      width: Math.max(0, box.width - chrome.left - chrome.right),
      height: Math.max(0, box.height - chrome.top - chrome.bottom),
    };

    const kids = node.children;
    if (kids.length === 0) {
      out.push({ input: node, box, content, overflowed: false });
      return;
    }

    // The node's own content sits above its children, so what is left for them
    // is the content box minus those rows.
    const ownRows = Math.max(0, Math.min(whole(node.ownRows, 0), content.height));
    const forKids: Box = {
      x: content.x,
      y: content.y + ownRows,
      width: content.width,
      height: content.height - ownRows,
    };

    const columns = node.spec.layout === 'columns';
    const axis: 'width' | 'height' = columns ? 'width' : 'height';
    const cross: 'width' | 'height' = columns ? 'height' : 'width';
    const gap = Math.max(0, whole(node.spec.gap, 0));

    const solved = solveSizes({
      total: forKids[axis],
      gap,
      items: kids.map((kid, i) => itemFor(kid, axis, `k${i}`)),
    });

    out.push({ input: node, box, content, overflowed: solved.overflowed });

    let offset = 0;
    for (let i = 0; i < kids.length; i++) {
      const kid = kids[i] as LayoutNodeInput;
      const along = Math.max(0, Math.round(solved.sizes.get(`k${i}`) ?? 0));
      const across = crossSize(kid, cross, forKids[cross]);
      const kidBox: Box = columns
        ? { x: forKids.x + offset, y: forKids.y, width: along, height: across }
        : { x: forKids.x, y: forKids.y + offset, width: across, height: along };
      place(kid, kidBox);
      offset += along + gap;
    }
  };

  place(root, {
    x: 0,
    y: 0,
    width: Math.max(0, whole(viewport.width, 0)),
    height: Math.max(0, whole(viewport.height, 0)),
  });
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

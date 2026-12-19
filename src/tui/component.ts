/**
 * ansimax/tui/component — the component tree, Phase 9.
 *
 * A node draws a block of text and may have children, which this module
 * arranges in rows or columns. It is deliberately a *block* tree rather than
 * a constraint-solved one: ansimax already has `panels` for arrangement and
 * `compositeLayers` for overlap, so a solver would be a second way to do what
 * the library already does, not a missing piece.
 *
 * What this module adds on top of `panels` is the part a layout function
 * cannot give you: an addressable tree. Laying out also records where every
 * node landed, which is what makes focus order and mouse hit-testing possible
 * at all — a joined string has forgotten which block came from which node.
 *
 * @module
 * @since 1.10.2
 */

import { compositeLayers } from '../buffer/index.js';
import panels from '../panels/index.js';
import {
  borderStyleOf, drawChrome, edgesOf, fitToBox, solveLayout, usesSizing,
  type Box, type LayoutNodeInput, type SizingSpec,
} from './layout.js';
import { visibleLen } from '../utils/helpers.js';
import type { KeyEvent, MouseEvent } from '../input/index.js';
import type { Gesture } from './gestures.js';
import type { Dispose } from './signal.js';

/** Where a node ended up in the rendered frame, in cells from the top left. */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What a node's `view` is handed. */
export interface ViewContext {
  /** True while this node holds focus. */
  focused: boolean;
  /** The frame's size, for a view that wants to fill it. */
  width: number;
  height: number;
}

/** A mouse event, with coordinates relative to the node that received it. */
export interface NodeMouseEvent extends MouseEvent {
  /** Column within the node's own rectangle, 0-based. */
  localX: number;
  /** Row within the node's own rectangle, 0-based. */
  localY: number;
}

/**
 * A derived gesture, delivered to the node it belongs to.
 *
 * `localX`/`localY` are relative to that node — and during a drag that is
 * the node the press landed on, so they can go negative or past its width
 * once the pointer leaves. That is information, not an error: a column being
 * resized needs to know the pointer is 4 cells past its right edge.
 *
 * @since 1.12.0
 */
export interface NodeGestureEvent extends Gesture {
  /** Column within the owning node's rectangle, 0-based. */
  localX: number;
  /** Row within the owning node's rectangle, 0-based. */
  localY: number;
}

/**
 * A handler's return value decides whether the event carries on.
 *
 * `true` means handled, and the event stops there. Anything else — `false`,
 * `undefined`, no return at all — lets it bubble to the parent. Falling
 * through by default is what lets a container own the arrow keys while its
 * children own Enter, without either having to know about the other.
 */
// `boolean | undefined` would reject `() => { doWork(); }` — a function with no
// return statement is typed `void`, which is not assignable to it — and that is
// the shape most handlers have.
// biome-ignore lint/suspicious/noConfusingVoidType: `undefined` rejects `() => { work(); }`
export type EventResult = boolean | void;

/** How a node arranges its children. */
export type Layout = 'rows' | 'columns';

/** A node of the tree. */
export interface NodeSpec extends SizingSpec {
  /** For {@link TuiTree.focus} and for finding a node in a test. */
  id?: string;
  /**
   * Draws this node's own content, above its children. Reads of signals made
   * here are tracked, so writing to one of them schedules a redraw.
   */
  view?: (ctx: ViewContext) => string | string[];
  /** Children, arranged by {@link NodeSpec.layout}. */
  children?: NodeSpec[];
  /** `'rows'` stacks children top to bottom (the default), `'columns'` side by side. */
  layout?: Layout;
  /** Blank cells between children. Default `0`. */
  gap?: number;
  /** Whether this node can take focus. Default `false`. */
  focusable?: boolean;
  /**
   * Keep Tab inside this node's subtree while it is in the tree.
   *
   * This is what a modal needs, and the reason {@link createModal} only
   * *declares* `trapsFocus` rather than acting on it: the focus ring belongs
   * to the application, and a widget reaching into it is how two widgets end
   * up fighting over it. Put the declaration here and the app honours it.
   *
   * The innermost trap wins. A trap containing nothing focusable is ignored,
   * since Tab doing nothing at all is the worse failure.
   *
   * @since 1.12.1
   */
  trapsFocus?: boolean;
  /**
   * Called when this node takes focus, and when it loses it.
   *
   * A field commits on blur and shows its cursor on focus, and neither is
   * something the render pass can tell it — `focused` in {@link ViewContext}
   * says what is true now, not that it just changed.
   *
   * @since 1.12.1
   */
  onFocus?: () => void;
  /** @since 1.12.1 */
  onBlur?: () => void;
  /**
   * Called with text pasted while this node, or a descendant of it, holds
   * focus. Unhandled, it bubbles to the parent and then to the app's own
   * `onPaste`.
   *
   * The text arrives whole and is never matched against bindings, which is
   * the point of bracketed paste: a pasted newline is a newline, not Enter.
   *
   * @since 1.12.1
   */
  onPaste?: (text: string) => EventResult;
  /**
   * Key bindings while this node holds focus, as
   * `{ 'ctrl+s': save, up: previous }` — the same binding strings
   * {@link matchKey} takes. An unhandled key bubbles to the parent.
   */
  keys?: Record<string, (event: KeyEvent) => EventResult>;
  /** Called when a mouse event lands inside this node's rectangle. */
  onMouse?: (event: NodeMouseEvent) => EventResult;
  /**
   * Called when the pointer enters or leaves this node.
   *
   * Needs `mouse: 'motion'` on the app: a terminal reports motion with no
   * button held only under `?1003h`, and nothing can infer hover without it.
   *
   * @since 1.12.0
   */
  onHover?: (event: NodeGestureEvent) => EventResult;
  /**
   * Called on a press and release that land on the same cell.
   *
   * `count` is 1, 2, 3 and upwards for a run of clicks in the same place, so
   * one handler covers single, double and triple.
   *
   * @since 1.12.0
   */
  onClick?: (event: NodeGestureEvent) => EventResult;
  /**
   * Called for the whole of a drag — `start`, each `move`, then `end`.
   *
   * The node that was pressed receives all three even once the pointer has
   * left its rectangle, which is what makes dragging a divider or a column
   * edge work. Needs at least `mouse: 'drag'`.
   *
   * @since 1.12.0
   */
  onDrag?: (event: NodeGestureEvent) => EventResult;
  /** Run when the node first appears. Any function it returns is teardown. */
  // A mount hook with no teardown to register returns nothing, and that is
  // `void`, not `undefined`.
  // biome-ignore lint/suspicious/noConfusingVoidType: `undefined` rejects `() => { work(); }`
  onMount?: () => Dispose | void;
}

/** A laid-out node: the spec, where it landed, and its place in the tree. */
export interface LaidOutNode {
  spec: NodeSpec;
  rect: Rect;
  parent: LaidOutNode | null;
  children: LaidOutNode[];
  /** Depth from the root, 0 for the root itself. */
  depth: number;
  /**
   * What this node's own view drew, excluding everything its children drew.
   *
   * Already computed during the layout, and recorded because the alternative
   * is calling `view` a second time to find out — which doubles every side
   * effect in it. {@link createInspector} compares these between frames, and
   * that is the only way to tell a node that re-rendered because its content
   * changed from one that re-rendered for nothing.
   *
   * @since 1.11.0
   */
  own: string[];
}

/** The result of laying out a tree. */
export interface LayoutResult {
  /** The frame, ready for a buffer or {@link renderFrame}. */
  lines: string[];
  /** Every node, in the order they were visited (parents before children). */
  nodes: LaidOutNode[];
  /** The focusable nodes, in tree order — which is the order Tab walks. */
  focusable: LaidOutNode[];
}

const blockLines = (block: string | string[]): string[] => {
  if (Array.isArray(block)) return block.length === 0 ? [] : block;
  if (typeof block !== 'string') return [];
  return block === '' ? [] : block.split('\n');
};

const blockWidth = (lines: readonly string[]): number => {
  let widest = 0;
  for (const line of lines) {
    const w = visibleLen(line);
    if (w > widest) widest = w;
  }
  return widest;
};

/**
 * Lay a tree out, producing the frame and a rectangle per node.
 *
 * Children are arranged at the start of the cross axis — left for rows, top
 * for columns — which is what makes an offset a running sum and so a
 * rectangle exact. A view that wants its content centred wraps it in
 * `panels.center` itself; the tree then treats the result as one opaque
 * block, and says so rather than guessing where inside it things went.
 *
 * @since 1.10.2
 */
export const layoutTree = (
  root: NodeSpec,
  size: { width: number; height: number },
  focusedId: string | null,
): LayoutResult => {
  const nodes: LaidOutNode[] = [];
  const focusable: LaidOutNode[] = [];

  const walk = (
    spec: NodeSpec,
    parent: LaidOutNode | null,
    depth: number,
    originX: number,
    originY: number,
  ): { node: LaidOutNode; lines: string[] } => {
    const focused = typeof spec.id === 'string' && spec.id === focusedId;
    const own = spec.view
      ? blockLines(spec.view({ focused, width: size.width, height: size.height }))
      : [];

    const node: LaidOutNode = {
      spec,
      rect: { x: originX, y: originY, width: blockWidth(own), height: own.length },
      parent,
      children: [],
      depth,
      own,
    };
    nodes.push(node);
    if (spec.focusable === true) focusable.push(node);

    const kids = Array.isArray(spec.children) ? spec.children : [];
    if (kids.length === 0) {
      return { node, lines: own };
    }

    const layout: Layout = spec.layout === 'columns' ? 'columns' : 'rows';
    const gap = Number.isFinite(spec.gap) ? Math.max(0, Math.trunc(spec.gap as number)) : 0;
    // Children sit below the node's own content, so the first one starts
    // where that content ends.
    let cursorX = originX;
    let cursorY = originY + own.length;
    const childBlocks: string[] = [];

    for (const kid of kids) {
      const laid = walk(kid, node, depth + 1, cursorX, cursorY);
      node.children.push(laid.node);
      // A child that drew nothing occupies nothing — it is left out of the
      // arrangement *and* out of the cursor, including its gap. Keeping it
      // would be worse than cosmetic: `hsplit` renders an empty block as one
      // blank row (`vsplit` gives it no columns), so every later sibling would
      // be drawn one row below where its rectangle says it is, and a click on
      // one of them would hit nothing.
      if (laid.lines.length === 0) continue;
      childBlocks.push(laid.lines.join('\n'));
      if (layout === 'rows') {
        cursorY += laid.lines.length + gap;
      } else {
        cursorX += blockWidth(laid.lines) + gap;
      }
    }

    if (childBlocks.length === 0) {
      return { node, lines: own };
    }

    // `panels` names these for the orientation of the split *line*, not of
    // the arrangement: a vertical line gives columns, a horizontal one gives
    // rows. Getting this pair backwards is the easy mistake here.
    const arranged = layout === 'rows'
      ? panels.hsplit(childBlocks, { gap })
      : panels.vsplit(childBlocks, { gap });

    const lines = [...own, ...blockLines(arranged)];
    node.rect.width = Math.max(node.rect.width, blockWidth(lines));
    node.rect.height = lines.length;
    return { node, lines };
  };

  if (usesSizing(root)) return layoutBoxes(root, size, focusedId);

  const { lines } = walk(root, null, 0, 0, 0);
  return { lines, nodes, focusable };
};

/**
 * The box-driven path, Phase 17.
 *
 * Three passes, because intrinsic sizing is circular and something has to
 * break the circle:
 *
 *  1. **Measure**, bottom-up. Each node draws into the space its parent has
 *     available — an estimate, since the real answer is what we are solving
 *     for — and reports what it took. A container's intrinsic size is its own
 *     content plus its children's, which is what makes `height: 'auto'` on a
 *     panel mean "as tall as what is in me".
 *  2. **Solve**, top-down. {@link solveLayout} turns those measurements, plus
 *     whatever was stated, into boxes.
 *  3. **Draw**, top-down. Each node renders into its real box and is
 *     composited at it. A node that measured the same both times is not asked
 *     to draw twice.
 *
 * @since 1.13.0
 */
const layoutBoxes = (
  root: NodeSpec,
  size: { width: number; height: number },
  focusedId: string | null,
): LayoutResult => {
  const nodes: LaidOutNode[] = [];
  const focusable: LaidOutNode[] = [];

  interface Measured extends LayoutNodeInput {
    spec: NodeSpec;
    children: Measured[];
    /** What pass 1 drew, and the box it drew into, so pass 3 can reuse it. */
    drawn: string[];
    drawnIn: { width: number; height: number };
  }

  // ── pass 1: measure ──
  const measure = (spec: NodeSpec, avail: { width: number; height: number }): Measured => {
    const focused = typeof spec.id === 'string' && spec.id === focusedId;
    const pad = edgeTotal(spec);
    const inner = {
      width: Math.max(0, avail.width - pad.width),
      height: Math.max(0, avail.height - pad.height),
    };
    const own = spec.view ? blockLines(spec.view({ focused, ...inner })) : [];

    const kids = Array.isArray(spec.children) ? spec.children : [];
    const columns = spec.layout === 'columns';
    const gap = Number.isFinite(spec.gap) ? Math.max(0, Math.trunc(spec.gap as number)) : 0;
    // Children get what is left under the node's own content.
    const forKids = {
      width: inner.width,
      height: Math.max(0, inner.height - own.length),
    };
    const children = kids.map((kid) => measure(kid, forKids));

    let alongKids = 0;
    let crossKids = 0;
    for (const kid of children) {
      alongKids += columns ? kid.intrinsic.width : kid.intrinsic.height;
      crossKids = Math.max(crossKids, columns ? kid.intrinsic.height : kid.intrinsic.width);
    }
    if (children.length > 1) alongKids += gap * (children.length - 1);

    const ownWidth = blockWidth(own);
    const intrinsic = columns
      ? {
          width: Math.max(ownWidth, alongKids) + pad.width,
          height: Math.max(own.length + crossKids, own.length) + pad.height,
        }
      : {
          width: Math.max(ownWidth, crossKids) + pad.width,
          height: own.length + alongKids + pad.height,
        };

    return { spec, children, intrinsic, ownRows: own.length, drawn: own, drawnIn: inner };
  };

  const measured = measure(root, size);

  // ── pass 2: solve ──
  const solved = solveLayout(measured, size);
  const boxOf = new Map<LayoutNodeInput, { box: Box; content: Box }>();
  for (const entry of solved) boxOf.set(entry.input, { box: entry.box, content: entry.content });

  // ── pass 3: draw ──
  const layers: { content: string[]; x: number; y: number; z: number }[] = [];

  const draw = (node: Measured, parent: LaidOutNode | null, depth: number): void => {
    const spec = node.spec;
    const placed = boxOf.get(node);
    /* istanbul ignore next -- @preserve: every measured node is solved */
    if (placed === undefined) return;
    const { box, content } = placed;

    const focused = typeof spec.id === 'string' && spec.id === focusedId;
    const own = node.drawnIn.width === content.width && node.drawnIn.height === content.height
      ? node.drawn
      : spec.view
        ? blockLines(spec.view({ focused, width: content.width, height: content.height }))
        : [];

    const laid: LaidOutNode = {
      spec,
      rect: { x: box.x, y: box.y, width: box.width, height: box.height },
      parent,
      children: [],
      depth,
      own,
    };
    nodes.push(laid);
    if (spec.focusable === true) focusable.push(laid);
    if (parent !== null) parent.children.push(laid);

    // The node's own chrome and content, beneath its children.
    const body = fitToBox(own, { width: content.width, height: content.height }, spec);
    layers.push({
      content: drawChrome(body, box, spec),
      x: box.x,
      y: box.y,
      z: depth * 2,
    });

    for (const kid of node.children) draw(kid, laid, depth + 1);
  };

  draw(measured, null, 0);

  // A space is transparent, so a parent's padding shows through to whatever is
  // under it rather than erasing it — which is what lets a bordered panel hold
  // a child without punching a hole in it.
  const lines = compositeLayers(layers, size.width, size.height);
  return { lines, nodes, focusable };
};

/** How many cells a node's border and padding take, per axis. */
const edgeTotal = (spec: NodeSpec): { width: number; height: number } => {
  const pad = edgesOf(spec.padding);
  const border = borderStyleOf(spec.border) === null ? 0 : 1;
  return {
    width: pad.left + pad.right + border * 2,
    height: pad.top + pad.bottom + border * 2,
  };
};

/**
 * The deepest node whose rectangle contains a point, or `null`.
 *
 * Deepest rather than first, because a child is drawn over its parent and is
 * what the click was aimed at. Nodes are visited parents-first, so walking
 * the list backwards finds the deepest match without sorting.
 *
 * @since 1.10.2
 */
export const nodeAt = (nodes: readonly LaidOutNode[], x: number, y: number): LaidOutNode | null => {
  for (let i = nodes.length - 1; i >= 0; i--) {
    const node = nodes[i] as LaidOutNode;
    const { rect } = node;
    if (rect.width <= 0 || rect.height <= 0) continue;
    if (x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height) {
      return node;
    }
  }
  return null;
};

/**
 * Walk a tree and call `visit` on every spec, parents before children.
 *
 * Used for mounting, which has to reach every node whether or not it drew
 * anything this frame.
 *
 * @since 1.10.2
 */
export const walkSpecs = (root: NodeSpec, visit: (spec: NodeSpec) => void): void => {
  visit(root);
  const kids = Array.isArray(root.children) ? root.children : [];
  for (const kid of kids) walkSpecs(kid, visit);
};

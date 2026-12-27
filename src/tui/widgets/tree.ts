/**
 * ansimax/tui/widgets/tree — a tree over a structure too large to draw.
 *
 * The one widget in the set that needs an algorithm rather than a layout. A
 * list knows how many rows it has; a tree does not, because the answer depends
 * on what is expanded, and it changes every time a branch opens.
 *
 * So the structure is flattened to the rows that are *visible given the
 * expansion state*, once, and cached until something invalidates it. Two
 * consequences fall out of that, and both are the point:
 *
 * - A collapsed tree costs its roots, not its size. A hundred thousand nodes
 *   under one closed branch flatten to one row.
 * - Drawing costs the window, not the flattening. The render reads
 *   `viewport.start … end` out of the flat array and touches nothing else, so
 *   scrolling a huge expanded tree is the same price as scrolling a small one.
 *
 * Measured over 100 branches of 1,000 leaves: collapsed, 100,000 nodes flatten
 * to 100 rows and a 20-row window draws in 12.6 µs; fully expanded, 100,100
 * rows, the same window draws in 16.5 µs. Height 5 costs 2.5 µs and height 200
 * costs 100 µs — the window, not the tree.
 *
 * The guide lines (`├─`, `└─`, `│`) need to know, for every ancestor of a row,
 * whether that ancestor has a later sibling — otherwise a branch's vertical bar
 * either stops early or runs past its end. Each row stores its parent's index
 * and the prefix is walked at draw time: O(depth) for the rows on screen and
 * nothing at all for the rest (26.6 µs for 20 rows at depth 60). Caching the
 * prefix per row would make that a field read, and was not done on purpose:
 * it is a string per row, so the depth-60 tree above would carry 180 bytes
 * times every row it holds, to save microseconds on the twenty being looked
 * at.
 *
 * @module
 * @since 1.12.1
 */

import type { KeyEvent } from '../../input/index.js';
import { TREE_INDENT, treeChars, type TreeStyle } from '../../trees/chars.js';
import { padEnd, truncateAnsi, visibleLen } from '../../utils/helpers.js';
import type { NodeGestureEvent, NodeSpec, ViewContext } from '../component.js';
import { createScrollable, type Scrollable } from '../scrollable.js';
import { reportChange, type Widget, type WidgetOptions, wired } from '../widget.js';
import { cursorPart, part } from './shared.js';

/**
 * One node of the structure the tree draws.
 *
 * `id` has to be stable and unique: expansion and selection are remembered by
 * it, so a tree whose ids are array indices forgets what was open the moment
 * anything is inserted.
 *
 * @since 1.12.1
 */
export interface TreeItem<T = unknown> {
  id: string;
  /** What to draw. Styled text is fine; it is measured by visible width. */
  label: string;
  /** Child nodes. Absent and `expandable` set means "not loaded yet". */
  children?: readonly TreeItem<T>[];
  /**
   * Draw a twisty even with no children loaded, so a branch that loads on
   * demand can be opened at all. Expanding one calls
   * {@link TreeOptions.onExpand}; until it returns children the node draws as
   * open and empty.
   */
  expandable?: boolean;
  /** Anything the caller wants back with the selection. */
  data?: T;
  /**
   * Draw the label when it depends on how the application looks, through
   * `ctx.paint`. It has to be as wide as {@link label}. @since 1.14.1
   */
  draw?: (ctx: ViewContext) => string;
}

/** What is selected right now. @since 1.12.1 */
export interface TreeSelection<T = unknown> {
  /** The selected node's id, or `null` when the tree is empty. */
  id: string | null;
  /** The node itself, or `null`. */
  node: TreeItem<T> | null;
  /** How deep it sits, 0 for a root. */
  depth: number;
}

/** How the tree looks and behaves. @since 1.12.1 */
export interface TreeOptions<T = unknown> extends WidgetOptions<TreeSelection<T>> {
  roots: readonly TreeItem<T>[];
  /** Visible rows. Default `10`. */
  height?: number;
  /** Total width in cells. Default `40`. */
  width?: number;
  /** Cells per level when the guides are off. Default `2`. */
  indent?: number;
  /**
   * Which connectors to draw, from the same table the static `renderTree`
   * uses. Default `'normal'`.
   *
   * `'ascii'` is the one worth knowing about: a terminal with no box-drawing
   * support renders `├──` as mojibake, and this is the way out.
   *
   * @since 1.12.2
   */
  style?: TreeStyle;
  /**
   * Draw `├─`, `└─` and `│` connectors. Default `true`.
   *
   * Off gives plain indentation, which is what a tree inside a narrow pane
   * wants — the guides cost two cells a level and they are the first thing to
   * go when the labels stop fitting.
   */
  guides?: boolean;
  /** Ids open from the start. Default none. */
  expanded?: readonly string[];
  /** Rows of context kept beyond the cursor. Default `0`. */
  margin?: number;
  /**
   * Marks for an open and a closed branch. Default the style's own — `'▾'`
   * and `'▸'`, or `'v'` and `'>'` under `'ascii'`.
   */
  markers?: { readonly open?: string; readonly closed?: string };
  /** Called when a branch opens or closes. */
  onToggle?: (node: TreeItem<T>, expanded: boolean) => void;
  /**
   * Called the first time a node with `expandable` and no `children` is
   * opened, so the caller can load them and call {@link Tree.setRoots}.
   */
  onExpand?: (node: TreeItem<T>) => void;
  /** Called on Enter, and on a double click. */
  onActivate?: (node: TreeItem<T>) => void;
}

/** A scrollable, collapsible tree. @since 1.12.1 */
export interface Tree<T = unknown> extends Widget<TreeSelection<T>> {
  /** Replace the structure, keeping expansion and selection where the ids survive. */
  setRoots(roots: readonly TreeItem<T>[]): void;
  /** Open a branch. `false` when there is no such node, or it was already open. */
  expand(id: string): boolean;
  /** Close a branch. */
  collapse(id: string): boolean;
  /** Open it if closed, close it if open. */
  toggle(id: string): boolean;
  /** Whether a branch is open. */
  isExpanded(id: string): boolean;
  /** Open, or close, every branch in the structure. */
  expandAll(): void;
  collapseAll(): void;
  /** Move the selection to a node, expanding its ancestors to reveal it. */
  reveal(id: string): boolean;
  /** The ids that are open, in no particular order. */
  expandedIds(): string[];
  /** How many rows are visible given what is expanded. */
  readonly rows: number;
  /** The rows as drawn, window only. */
  render(): string[];
  /** The scroll state, for an application that wants a scrollbar. */
  readonly scroll: Scrollable;
}

const whole = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback
);

/** A row of the flattened tree. */
interface Row<T> {
  node: TreeItem<T>;
  depth: number;
  /** Index into the flat array, or -1 for a root. */
  parent: number;
  /** Whether this node is the last of its siblings — which elbow to draw. */
  last: boolean;
  /** Whether it draws a twisty at all. */
  branch: boolean;
}

const hasChildren = <T>(node: TreeItem<T>): boolean =>
  Array.isArray(node.children) && node.children.length > 0;

const isBranch = <T>(node: TreeItem<T>): boolean =>
  node.expandable === true || hasChildren(node);

/**
 * A tree over a structure too large to draw.
 *
 * @example
 * ```js
 * import { createTree } from 'ansimax';
 *
 * const tree = createTree({
 *   roots: [{
 *     id: 'src', label: 'src', children: [
 *       { id: 'src/index.ts', label: 'index.ts' },
 *       { id: 'src/tui', label: 'tui', children: [
 *         { id: 'src/tui/app.ts', label: 'app.ts' },
 *       ] },
 *     ],
 *   }],
 *   expanded: ['src'],
 *   height: 6,
 *   width: 30,
 * });
 *
 * tree.render();
 * // [ '▾ src', '  ├─ index.ts', '  └─ ▸ tui', ... ]
 *
 * tree.value.id;             // 'src'
 * tree.handleKey({ name: 'down', ctrl: false, meta: false, shift: false, sequence: '' });
 * tree.value.id;             // 'src/index.ts'
 * ```
 *
 * @since 1.12.1
 */
export const createTree = <T = unknown>(options: TreeOptions<T>): Tree<T> => {
  // Stated, these hold; left out, they are whatever box it is given.
  const fixedHeight = Number.isFinite(options?.height);
  const fixedWidth = Number.isFinite(options?.width);
  const height = Math.max(1, whole(options?.height, 10));
  let width = Math.max(1, whole(options?.width, 40));
  const guides = options?.guides !== false;
  const chars = treeChars(options?.style);
  // With guides on the indentation *is* the connector, so its width is the
  // table's and not the caller's: a narrower channel would cut `├── ` in half.
  const indent = guides ? TREE_INDENT : Math.max(1, whole(options?.indent, 2));
  const open = typeof options?.markers?.open === 'string' ? options.markers.open : chars.open;
  const closed = typeof options?.markers?.closed === 'string' ? options.markers.closed : chars.closed;

  let roots: readonly TreeItem<T>[] = Array.isArray(options?.roots) ? options.roots : [];
  const expanded = new Set<string>(
    Array.isArray(options?.expanded) ? options.expanded.filter((id) => typeof id === 'string') : [],
  );
  // The ids a lazy branch has already asked about, so `onExpand` fires once
  // per branch rather than on every open of a branch that stayed empty.
  const asked = new Set<string>();

  let flat: Row<T>[] | null = null;
  let selectedId: string | null = null;

  const build = (): Row<T>[] => {
    const out: Row<T>[] = [];
    const walk = (nodes: readonly TreeItem<T>[], depth: number, parent: number): void => {
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i] as TreeItem<T>;
        if (typeof node?.id !== 'string') continue;
        const at = out.length;
        out.push({
          node,
          depth,
          parent,
          last: i === nodes.length - 1,
          branch: isBranch(node),
        });
        // The recursion stops at a closed branch, which is what makes a
        // collapsed tree cost its roots instead of its size.
        if (expanded.has(node.id) && hasChildren(node)) {
          walk(node.children as readonly TreeItem<T>[], depth + 1, at);
        }
      }
    };
    walk(roots, 0, -1);
    return out;
  };

  const rows = (): Row<T>[] => {
    if (flat === null) flat = build();
    return flat;
  };

  const invalidate = (): void => {
    flat = null;
  };

  const scroll = createScrollable(
    { rows: rows().length },
    { height, margin: Math.max(0, whole(options?.margin, 0)) },
  );

  const sync = (): void => {
    scroll.setContent({ rows: rows().length });
  };

  const indexOfId = (id: string | null): number => {
    if (id === null) return -1;
    return rows().findIndex((row) => row.node.id === id);
  };

  const current = (): Row<T> | null => {
    const all = rows();
    if (all.length === 0) return null;
    return all[scroll.cursor] ?? null;
  };

  const selection = (): TreeSelection<T> => {
    const row = current();
    if (row === null) return { id: null, node: null, depth: 0 };
    return { id: row.node.id, node: row.node, depth: row.depth };
  };

  const announce = (): void => {
    const row = current();
    const id = row === null ? null : row.node.id;
    const previous = selectedId;
    selectedId = id;
    // Compared by id rather than by the selection object, which is rebuilt
    // every time and would never equal the last one.
    reportChange(previous, id, () => options?.onChange?.(selection()));
  };

  /** Move the cursor and report, in one place so every caller agrees. */
  const moveTo = (index: number): boolean => {
    const moved = scroll.moveTo(index);
    if (moved) announce();
    return moved;
  };

  const setExpanded = (id: string, next: boolean): boolean => {
    const at = indexOfId(id);
    if (at < 0) return false;
    const row = rows()[at] as Row<T>;
    if (!row.branch) return false;
    if (expanded.has(id) === next) return false;

    // The selected node must still be selected afterwards, and closing a
    // branch can take it off screen: remember the id, not the row number.
    const keep = selectedId;
    if (next) {
      expanded.add(id);
      if (!hasChildren(row.node) && !asked.has(id)) {
        asked.add(id);
        options?.onExpand?.(row.node);
      }
    } else {
      expanded.delete(id);
    }
    invalidate();
    sync();
    // Collapsing an ancestor of the selection swallows it, and the branch
    // that swallowed it is where the eye now is.
    const back = indexOfId(keep);
    if (back >= 0) scroll.moveTo(back);
    else scroll.moveTo(indexOfId(id));
    announce();
    options?.onToggle?.(row.node, next);
    return true;
  };

  /**
   * Rebuild the flattening after the structure changed under it, and put the
   * selection back on the same NODE rather than the same row number — which
   * is what row it was is no longer the question once rows have moved.
   */
  const restructure = (): void => {
    const keep = selectedId;
    invalidate();
    sync();
    scroll.moveTo(Math.max(indexOfId(keep), 0));
    announce();
  };

  const collectIds = (nodes: readonly TreeItem<T>[], into: Set<string>): void => {
    for (const node of nodes) {
      if (typeof node?.id !== 'string') continue;
      if (isBranch(node)) into.add(node.id);
      if (hasChildren(node)) collectIds(node.children as readonly TreeItem<T>[], into);
    }
  };

  /**
   * The guide prefix for a row, walked up through its ancestors.
   *
   * Drawn outermost first, so the bars line up with the branches they belong
   * to: an ancestor that still has siblings below continues its bar, and one
   * that was the last of its siblings leaves blank.
   */
  const prefixOf = (all: Row<T>[], at: number): string => {
    const row = all[at] as Row<T>;
    if (row.depth === 0) return '';
    if (!guides) return ' '.repeat(row.depth * indent);

    const parts: string[] = [row.last ? chars.last : chars.branch];
    let parent = row.parent;
    while (parent >= 0) {
      const up = all[parent] as Row<T>;
      if (up.depth === 0) break;
      parts.push(up.last ? chars.space : chars.vert);
      parent = up.parent;
    }
    return parts.reverse().join('');
  };

  const render = (ctx?: ViewContext): string[] => {
    const all = rows();
    const view = scroll.viewport;
    const out: string[] = [];
    // Only the window. The rest of the flat array is never touched, which is
    // the whole reason it is an array and not a walk.
    // `end` is one past the last visible row — `slice(start, end)` — so this
    // is `<`, not `<=`.
    for (let at = view.start; at < view.end && at < all.length; at++) {
      const row = all[at] as Row<T>;
      const twisty = row.branch ? `${expanded.has(row.node.id) ? open : closed} ` : '';
      const prefix = prefixOf(all, at);
      const text = `${ctx === undefined ? prefix : part(ctx, 'guide', prefix)}${twisty}${
        ctx !== undefined && typeof row.node.draw === 'function' ? row.node.draw(ctx) : row.node.label}`;
      const shown = visibleLen(text) > width ? truncateAnsi(text, width) : text;
      const line = padEnd(shown, width);
      out.push(ctx !== undefined && at === scroll.cursor ? cursorPart(ctx, padEnd(
        truncateAnsi(`${prefix}${twisty}${row.node.label}`, width), width,
      )) : line);
    }
    return out;
  };

  /** Which cell of a row the twisty occupies, for a click to land on. */
  const twistyAt = (all: Row<T>[], at: number): number =>
    visibleLen(prefixOf(all, at));

  const api: Tree<T> = {
    get spec(): NodeSpec {
      return spec;
    },
    get value(): TreeSelection<T> {
      return selection();
    },
    get rows(): number {
      return rows().length;
    },
    get scroll(): Scrollable {
      return scroll;
    },

    render,

    setRoots(next: readonly TreeItem<T>[]): void {
      roots = Array.isArray(next) ? next : [];
      restructure();
    },

    expand(id: string): boolean {
      return setExpanded(id, true);
    },
    collapse(id: string): boolean {
      return setExpanded(id, false);
    },
    toggle(id: string): boolean {
      return setExpanded(id, !expanded.has(id));
    },
    isExpanded(id: string): boolean {
      return expanded.has(id);
    },

    expandAll(): void {
      const every = new Set<string>();
      collectIds(roots, every);
      // Walking the whole structure is the one operation that has to, and the
      // caller asked for exactly that.
      for (const id of every) expanded.add(id);
      restructure();
    },

    collapseAll(): void {
      expanded.clear();
      restructure();
    },

    reveal(id: string): boolean {
      if (typeof id !== 'string') return false;
      // Find the node and the path to it, then open every branch on that path
      // — a node under three closed branches is not reachable otherwise.
      const path: string[] = [];
      const find = (nodes: readonly TreeItem<T>[]): boolean => {
        for (const node of nodes) {
          if (typeof node?.id !== 'string') continue;
          if (node.id === id) return true;
          if (hasChildren(node)) {
            path.push(node.id);
            if (find(node.children as readonly TreeItem<T>[])) return true;
            path.pop();
          }
        }
        return false;
      };
      if (!find(roots)) return false;
      for (const ancestor of path) expanded.add(ancestor);
      invalidate();
      sync();
      const at = indexOfId(id);
      // `find` only succeeds on a node with an id, every branch on the path to
      // it has children and has just been expanded, so the flattening reaches
      // it. Kept as a shape so `moveTo` is never handed a -1.
      /* istanbul ignore next -- @preserve: unreachable, see above */
      if (at < 0) return false;
      scroll.moveTo(at);
      announce();
      return true;
    },

    expandedIds(): string[] {
      return [...expanded];
    },

    handleKey(event: KeyEvent): boolean {
      if (event === null || typeof event !== 'object') return false;
      const row = current();

      if (event.name === 'right' && !event.ctrl && !event.meta) {
        if (row === null) return false;
        if (row.branch && !expanded.has(row.node.id)) return setExpanded(row.node.id, true);
        // Already open: Right walks into it, which is what every file tree
        // does and what makes Right/Left a single navigation axis.
        if (row.branch && hasChildren(row.node)) return moveTo(scroll.cursor + 1);
        return false;
      }

      if (event.name === 'left' && !event.ctrl && !event.meta) {
        if (row === null) return false;
        if (row.branch && expanded.has(row.node.id)) return setExpanded(row.node.id, false);
        if (row.parent >= 0) return moveTo(row.parent);
        return false;
      }

      if (event.name === 'space' && !event.ctrl && !event.meta) {
        if (row === null || !row.branch) return false;
        return setExpanded(row.node.id, !expanded.has(row.node.id));
      }

      if (event.name === 'return' && !event.ctrl && !event.meta) {
        if (row === null) return false;
        if (typeof options?.onActivate !== 'function') return false;
        options.onActivate(row.node);
        return true;
      }

      // Everything else — up, down, the page and home/end keys — is the
      // scrollable's, and it reports what it claimed.
      const before = scroll.cursor;
      if (!scroll.handleKey(event)) return false;
      if (scroll.cursor !== before) announce();
      return true;
    },

    reset(): void {
      expanded.clear();
      for (const id of Array.isArray(options?.expanded) ? options.expanded : []) {
        if (typeof id === 'string') expanded.add(id);
      }
      asked.clear();
      invalidate();
      sync();
      scroll.reset();
      announce();
    },
  };

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: true,
    view: (ctx) => {
      if (!fixedWidth) width = Math.max(1, ctx.width);
      return render(ctx).join('\n');
    },
    onLayout: (size) => {
      if (!fixedHeight && size.height > 0) scroll.setHeight(size.height);
    },
    onMouse: (event) => event.wheel !== null && scroll.scrollRows(event.wheel === 'up' ? -3 : 3),
    onClick: (event: NodeGestureEvent) => {
      const all = rows();
      const at = scroll.viewport.start + event.localY;
      if (event.localY < 0 || at >= all.length) return false;
      const row = all[at] as Row<T>;
      // A click on the twisty toggles; a click on the label selects. Two
      // cells, because the twisty is a mark and a space.
      const mark = twistyAt(all, at);
      if (row.branch && event.localX >= mark && event.localX < mark + 2) {
        scroll.moveTo(at);
        announce();
        setExpanded(row.node.id, !expanded.has(row.node.id));
        return true;
      }
      moveTo(at);
      if (event.count >= 2 && typeof options?.onActivate === 'function') {
        options.onActivate(row.node);
      }
      return true;
    },
  };

  // Not `announce()`: the first selection is where the tree starts, not a
  // change to it, and firing `onChange` from the factory would call back
  // before the caller holds the object it is being told about.
  selectedId = current()?.node.id ?? null;
  return wired(api, 'tree', options);
};

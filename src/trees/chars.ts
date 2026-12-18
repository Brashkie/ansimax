/**
 * ansimax/trees/chars — what a tree connector looks like.
 *
 * One table, because there is one answer. Two modules draw trees — the static
 * renderer in `trees/` and the interactive widget in `tui/widgets/tree.ts` —
 * and until v1.12.2 each carried its own glyphs. They disagreed:
 *
 * ```
 * renderTree        createTree (1.12.1)
 * ├── index.ts      ├─ index.ts
 * │   └── app.ts    │  └─ app.ts
 * ```
 *
 * Four cells against three, in the same library, for the same shape. That is
 * worse than a duplicate helper: a duplicate helper does the same thing twice,
 * while duplicate *data* can be wrong in one copy and nothing will say so.
 *
 * @module
 * @since 1.12.2
 */

/**
 * Which set of connectors to draw with.
 *
 * `ascii` is the one that earns its place: a terminal without box-drawing
 * support, or a log file someone will open in an editor that has no font for
 * them.
 *
 * @since 1.4.0
 */
export type TreeStyle = 'normal' | 'rounded' | 'heavy' | 'ascii';

/** The six pieces a tree is drawn from. @since 1.12.2 */
export interface TreeChars {
  /** Tee plus horizontal — a child with siblings after it. */
  branch: string;
  /** Corner plus horizontal — the last child. */
  last: string;
  /** Vertical continuation, for a level whose branch keeps going. */
  vert: string;
  /** Padding, for a level whose branch has ended. */
  space: string;
  /**
   * The mark on an expanded branch, for a view that can collapse one.
   *
   * Part of this table rather than the widget's own because it has to agree
   * with the connectors: a terminal that cannot draw `├──` cannot draw `▾`
   * either, so picking `ascii` has to change both or it changes nothing.
   */
  open: string;
  /** The mark on a collapsed branch. */
  closed: string;
}

/**
 * The connectors, by style. Every entry is the same width, which is what lets
 * a caller swap styles without reflowing anything.
 *
 * @since 1.12.2
 */
export const TREE_CHARS: Record<TreeStyle, TreeChars> = {
  normal: { branch: '├── ', last: '└── ', vert: '│   ', space: '    ', open: '▾', closed: '▸' },
  rounded: { branch: '├── ', last: '╰── ', vert: '│   ', space: '    ', open: '▾', closed: '▸' },
  heavy: { branch: '┣━━ ', last: '┗━━ ', vert: '┃   ', space: '    ', open: '▾', closed: '▸' },
  ascii: { branch: '+-- ', last: '`-- ', vert: '|   ', space: '    ', open: 'v', closed: '>' },
};

/** The style to use when none was asked for. @since 1.12.2 */
export const DEFAULT_TREE_STYLE: TreeStyle = 'normal';

/**
 * The connectors for a style, falling back to `normal` for anything that is
 * not one — a value off the wire, or a typo.
 *
 * @since 1.12.2
 */
export const treeChars = (style: TreeStyle | undefined): TreeChars =>
  TREE_CHARS[(style !== undefined && TREE_CHARS[style] ? style : DEFAULT_TREE_STYLE)] as TreeChars;

/** How wide one level of indentation is, in cells. @since 1.12.2 */
export const TREE_INDENT = 4;

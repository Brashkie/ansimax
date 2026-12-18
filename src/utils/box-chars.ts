/**
 * ansimax/utils/box-chars — the box-drawing glyphs, once.
 *
 * Three modules drew boxes and each carried its own table: `ascii/table.ts`
 * with five styles and eleven glyphs each, `components/index.ts` with the same
 * four of those styles under different key names (`ml` for `teeRight`, `cx`
 * for `cross`), and `ascii/shapes.ts` with six styles of six glyphs.
 *
 * The copies agreed on every glyph, which is why nothing ever broke, and
 * disagreed on which *styles* exist — `components` had no `ascii` border, so
 * the same library could draw an ASCII table and not an ASCII panel, and
 * nobody decided that. Duplicated data fails quietly in exactly this way: a
 * duplicated function does the same thing twice, while a duplicated table can
 * simply be missing a row.
 *
 * One table, every style any consumer offers, the full junction set. A
 * consumer whose own style union is narrower just indexes in with it.
 *
 * @module
 * @since 1.12.2
 */

/** Every box style this library draws in. @since 1.12.2 */
export type BoxCharStyle = 'single' | 'double' | 'rounded' | 'heavy' | 'ascii' | 'dashed';

/** Corners, edges, T-junctions and the cross. @since 1.12.2 */
export interface BoxCharSet {
  /** Corners, clockwise from the top left. */
  tl: string;
  tr: string;
  br: string;
  bl: string;
  /** Horizontal and vertical edges. */
  h: string;
  v: string;
  /** T-junctions, named for the direction the stem points. */
  teeDown: string;
  teeUp: string;
  teeLeft: string;
  teeRight: string;
  /** The four-way crossing. */
  cross: string;
}

/**
 * The glyphs, by style.
 *
 * `dashed` differs from `single` only in its edges, which is why its junctions
 * are the single ones: a dashed tee does not exist in the block, and
 * substituting one from another weight would not line up.
 *
 * @since 1.12.2
 */
export const BOX_CHARS: Record<BoxCharStyle, BoxCharSet> = {
  single: {
    tl: '┌', tr: '┐', br: '┘', bl: '└', h: '─', v: '│',
    teeDown: '┬', teeUp: '┴', teeLeft: '┤', teeRight: '├', cross: '┼',
  },
  double: {
    tl: '╔', tr: '╗', br: '╝', bl: '╚', h: '═', v: '║',
    teeDown: '╦', teeUp: '╩', teeLeft: '╣', teeRight: '╠', cross: '╬',
  },
  rounded: {
    tl: '╭', tr: '╮', br: '╯', bl: '╰', h: '─', v: '│',
    teeDown: '┬', teeUp: '┴', teeLeft: '┤', teeRight: '├', cross: '┼',
  },
  heavy: {
    tl: '┏', tr: '┓', br: '┛', bl: '┗', h: '━', v: '┃',
    teeDown: '┳', teeUp: '┻', teeLeft: '┫', teeRight: '┣', cross: '╋',
  },
  ascii: {
    tl: '+', tr: '+', br: '+', bl: '+', h: '-', v: '|',
    teeDown: '+', teeUp: '+', teeLeft: '+', teeRight: '+', cross: '+',
  },
  dashed: {
    tl: '┌', tr: '┐', br: '┘', bl: '└', h: '╌', v: '╎',
    teeDown: '┬', teeUp: '┴', teeLeft: '┤', teeRight: '├', cross: '┼',
  },
};

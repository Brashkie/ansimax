/**
 * ansimax/images/pixels — questions about a pixel grid that more than one
 * encoder asks.
 *
 * `png.ts` called it `gridHasAlpha` and `protocols.ts` called it
 * `hasTransparency`, and the two bodies were identical. Two names for one
 * question is the cheapest kind of duplication to create and the easiest to
 * leave: nothing breaks, until the day one copy learns something the other
 * does not and two encoders disagree about whether the same image is
 * transparent.
 *
 * @module
 * @since 1.12.2
 */

import type { PixelGrid } from './index.js';

/**
 * Whether the grid needs an alpha channel.
 *
 * A row shorter than the widest counts. Every writer here pads the missing
 * cells as transparent, so without that rule the pad would come back as
 * opaque black — the detection and the writer have to agree on what a missing
 * pixel means. A row that is not an array at all, or a cell that is `null` or
 * `undefined`, counts for the same reason.
 *
 * @since 1.12.2
 */
export const gridHasAlpha = (pixels: PixelGrid, width: number): boolean => {
  for (const row of pixels) {
    if (!Array.isArray(row)) return true;
    if (row.length < width) return true;
    for (const px of row) {
      if (px === null || px === undefined) return true;
      const a = (px as { a?: number }).a;
      if (typeof a === 'number' && a < 1) return true;
    }
  }
  return false;
};

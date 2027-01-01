/**
 * A grid of pixels as bytes, for the formats that are written from them.
 *
 * @module
 * @since 1.15.2
 */

import type { PixelGrid } from './index.js';

const byteOf = (v: number): number => (
  Number.isFinite(v) ? Math.min(255, Math.max(0, Math.round(v))) : 0
);

/**
 * The width of the widest row, and how many rows there are.
 *
 * @throws {TypeError} `token`, for one with nothing in it.
 */
export const gridSize = (pixels: PixelGrid, token: string): [width: number, height: number] => {
  if (!Array.isArray(pixels) || pixels.length === 0 || !Array.isArray(pixels[0])) {
    throw new TypeError(`${token}: this needs a non-empty PixelGrid`);
  }
  let width = 0;
  for (const row of pixels) if (Array.isArray(row) && row.length > width) width = row.length;
  if (width === 0) throw new TypeError(`${token}: every row of the PixelGrid is empty`);
  return [width, pixels.length];
};

/** Red, green and blue of each pixel, and alpha if asked for, row by row. */
export const rawPixels = (pixels: PixelGrid, width: number, height: number, alpha: boolean): Uint8Array => {
  const channels = alpha ? 4 : 3;
  const out = new Uint8Array(width * height * channels);
  for (let y = 0; y < height; y++) {
    const row = pixels[y];
    if (!Array.isArray(row)) continue;
    let at = y * width * channels;
    for (let x = 0; x < width; x++, at += channels) {
      const px = row[x];
      // Already zero, which is transparent black.
      if (px === null || px === undefined) continue;
      out[at] = byteOf(px.r);
      out[at + 1] = byteOf(px.g);
      out[at + 2] = byteOf(px.b);
      if (alpha) out[at + 3] = 'a' in px && Number.isFinite(px.a) ? byteOf(px.a * 255) : 255;
    }
  }
  return out;
};

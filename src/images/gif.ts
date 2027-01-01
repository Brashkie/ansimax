/**
 * ansimax/images/gif — animated GIF, from the format.
 *
 * Every frame comes out whole: a file only stores what changed since the last
 * one and how to clean up after it, and working that out here is what lets
 * whoever draws them show any frame without having drawn the ones before.
 *
 * @module
 * @since 1.15.1
 */

import { codedError } from '../utils/helpers.js';
import type { Pixel, PixelGrid } from './index.js';

/** One picture of a {@link GIFImage}. @since 1.15.1 */
export interface GIFFrame {
  /** How long to show it, in milliseconds. */
  delay: number;
  /** Red, green, blue and alpha of each pixel, row by row. Alpha is 0 or 255. */
  rgba: Uint8Array;
  /** The same as a grid, `null` where it is transparent. Made when it is read. */
  readonly pixels: PixelGrid;
}

/** What {@link decodeGIF} gives back. @since 1.15.1 */
export interface GIFImage {
  width: number;
  height: number;
  frames: GIFFrame[];
  /** Times to play it. 0 is for ever. */
  loops: number;
}

/** @since 1.15.1 */
export interface DecodeGIFOptions {
  /** Most pixels in all the frames together. Default 256 million. */
  maxPixels?: number;
}

const fail = (token: string, detail: string): never => {
  throw codedError(`ANSIMAX_GIF_${token}`, `ANSIMAX_GIF_${token}: ${detail}`, 'range');
};

/**
 * Undo LZW into `out`, and say how many pixels there were.
 *
 * Each code is a string that came before plus one pixel. Strings are kept as
 * links to their beginning, so one is written from its end backwards.
 */
const unpack = (data: Uint8Array, minBits: number, out: Uint8Array): number => {
  const clear = 1 << minBits;
  const end = clear + 1;
  const before = new Uint16Array(4096);
  const last = new Uint8Array(4096);
  const size = new Uint16Array(4096);
  for (let i = 0; i < clear; i++) {
    last[i] = i;
    size[i] = 1;
  }
  let bits = minBits + 1;
  let next = end + 1;
  let previous = -1;
  let held = 0;
  let holding = 0;
  let written = 0;
  for (const byte of data) {
    held |= byte << holding;
    holding += 8;
    while (holding >= bits) {
      const code = held & ((1 << bits) - 1);
      held >>>= bits;
      holding -= bits;
      if (code === clear) {
        bits = minBits + 1;
        next = end + 1;
        previous = -1;
        continue;
      }
      if (code === end) return written;
      if (code > next || (code === next && previous < 0)) return written;
      // The one string that can be used before it is finished: it is the last
      // one and its own first pixel.
      const whole = code < next ? code : previous;
      const long = (size[whole] as number) + (code < next ? 0 : 1);
      let at = written + (size[whole] as number) - 1;
      let link = whole;
      for (let i = size[whole] as number; i > 0; i--) {
        out[at--] = last[link] as number;
        link = before[link] as number;
      }
      const first = out[written] as number;
      if (code === next) out[written + long - 1] = first;
      written = Math.min(out.length, written + long);
      if (previous >= 0 && next < 4096) {
        before[next] = previous;
        last[next] = first;
        size[next] = (size[previous] as number) + 1;
        next++;
        if (next === 1 << bits && bits < 12) bits++;
      }
      previous = code;
      if (written === out.length) return written;
    }
  }
  return written;
};

const gridOf = (rgba: Uint8Array, width: number, height: number): PixelGrid => (
  Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_x, x): Pixel => {
    const at = (y * width + x) * 4;
    return rgba[at + 3] === 0 ? null
      : { r: rgba[at] as number, g: rgba[at + 1] as number, b: rgba[at + 2] as number };
  }))
);

/**
 * Read a GIF, animated or not.
 *
 * A file cut short gives the frames that are whole, which is what every browser
 * does. A delay of 10 ms or less becomes 100, also as they do: files that say so
 * were made for programs that could not go that fast.
 *
 * @example
 * ```js
 * import { readFileSync } from 'node:fs';
 * import { decodeGIF } from 'ansimax';
 *
 * const { frames, width, height } = decodeGIF(readFileSync('cat.gif'));
 * ```
 *
 * @throws {TypeError} `ANSIMAX_GIF_INPUT` — not a `Uint8Array`.
 * @throws {RangeError} `ANSIMAX_GIF_SIGNATURE` — not a GIF.
 * @throws {RangeError} `ANSIMAX_GIF_TOO_LARGE` — more pixels than `maxPixels`.
 * @throws {RangeError} `ANSIMAX_GIF_EMPTY` — not one whole frame.
 * @since 1.15.1
 */
export const decodeGIF = (file: Uint8Array, options: DecodeGIFOptions = {}): GIFImage => {
  if (!(file instanceof Uint8Array)) {
    throw codedError('ANSIMAX_GIF_INPUT', 'ANSIMAX_GIF_INPUT: decodeGIF needs a Uint8Array');
  }
  const signature = String.fromCharCode(...file.subarray(0, 6));
  if ((signature !== 'GIF87a' && signature !== 'GIF89a') || file.length < 13) {
    fail('SIGNATURE', 'the file does not start as a GIF does');
  }
  const u8 = (at: number): number => file[at] ?? 0;
  const u16 = (at: number): number => u8(at) | (u8(at + 1) << 8);
  const width = u16(6);
  const height = u16(8);
  const maxPixels = options?.maxPixels ?? 256_000_000;
  const area = width * height;
  const checkRoom = (count: number): void => {
    if (area * count > maxPixels) fail('TOO_LARGE', `${count} frames of ${width}x${height} are more than ${maxPixels} pixels`);
  };
  checkRoom(1);

  let at = 13;
  const table = (flags: number): Uint8Array | null => {
    if ((flags & 0x80) === 0) return null;
    const from = at;
    at += 3 << ((flags & 7) + 1);
    return file.subarray(from, at);
  };
  /** The blocks from here to the one of no length, end to end. */
  const blocks = (): Uint8Array => {
    const from = at;
    let total = 0;
    while (u8(at) !== 0) {
      total += u8(at);
      at += u8(at) + 1;
    }
    const out = new Uint8Array(total);
    let put = 0;
    for (let i = from; i < at; i += u8(i) + 1) {
      const some = file.subarray(i + 1, i + 1 + u8(i));
      out.set(some, put);
      put += some.length;
    }
    at++;
    return out.subarray(0, put);
  };

  const shared = table(u8(10));
  const canvas = new Uint8Array(area * 4);
  const dots = new Uint32Array(canvas.buffer);
  const frames: GIFFrame[] = [];
  let loops = 1;
  let delay = 100;
  let clearColor = -1;
  let disposal = 0;

  while (at < file.length) {
    const kind = u8(at++);
    if (kind === 0x21) {
      const label = u8(at++);
      if (label === 0xf9) {
        const flags = u8(at + 1);
        const hundredths = u16(at + 2);
        disposal = (flags >> 2) & 7;
        delay = hundredths <= 1 ? 100 : hundredths * 10;
        clearColor = (flags & 1) === 1 ? u8(at + 4) : -1;
        blocks();
      } else {
        const body = blocks();
        if (label === 0xff && String.fromCharCode(...body.subarray(0, 11)) === 'NETSCAPE2.0') {
          // It counts the times after the first.
          const more = (body[12] ?? 0) | ((body[13] ?? 0) << 8);
          loops = more === 0 ? 0 : more + 1;
        }
      }
      continue;
    }
    if (kind !== 0x2c) break;

    const [x0, y0, w, h, flags] = [u16(at), u16(at + 2), u16(at + 4), u16(at + 6), u8(at + 8)];
    at += 9;
    const colors = table(flags) ?? shared;
    const minBits = u8(at++);
    const data = blocks();
    if (colors === null || minBits < 1 || minBits > 8 || w * h > maxPixels) break;
    const indexes = new Uint8Array(w * h);
    const got = unpack(data, minBits, indexes);
    // Cut short by the end of the file: what is there is not a picture.
    if (got < indexes.length && at > file.length) break;
    checkRoom(frames.length + 1);

    const saved = disposal === 3 ? canvas.slice() : null;
    // Interlaced: every eighth row, then those between, then those between them.
    const order: number[] = [];
    for (const [from, step] of (flags & 0x40) === 0 ? [[0, 1]] : [[0, 8], [4, 8], [2, 4], [1, 2]]) {
      for (let y = from as number; y < h; y += step as number) order.push(y);
    }
    // Each colour as the four bytes it is written with, all at once.
    const inks = new Uint32Array(256);
    new Uint8Array(inks.buffer).set(Uint8Array.from({ length: 1024 }, (_, i) => (
      (i & 3) === 3 ? 255 : colors[(i >> 2) * 3 + (i & 3)] ?? 0
    )));
    const across = Math.min(w, width - x0);
    order.forEach((y, row) => {
      if (y0 + y >= height) return;
      const start = row * w;
      const to = (y0 + y) * width + x0;
      const n = Math.min(across, got - start);
      for (let x = 0; x < n; x++) {
        const index = indexes[start + x] as number;
        if (index !== clearColor) dots[to + x] = inks[index] as number;
      }
    });
    const rgba = canvas.slice();
    let pixels: PixelGrid | null = null;
    frames.push({
      delay,
      rgba,
      get pixels(): PixelGrid {
        pixels ??= gridOf(rgba, width, height);
        return pixels;
      },
    });
    if (saved !== null) canvas.set(saved);
    else if (disposal === 2) {
      for (let y = y0; y < Math.min(height, y0 + h); y++) {
        canvas.fill(0, (y * width + x0) * 4, (y * width + Math.min(width, x0 + w)) * 4);
      }
    }
    delay = 100;
    clearColor = -1;
    disposal = 0;
  }
  if (frames.length === 0) fail('EMPTY', 'there is not one whole frame in it');
  return { width, height, frames, loops };
};

/** Namespace form, for the default export. */
export const gif = { decode: decodeGIF };

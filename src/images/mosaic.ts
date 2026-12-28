/**
 * Pixels as rows of characters, four ways.
 *
 * What a cell can show depends on which characters it may use. `▀` holds two
 * pixels exactly. The rest hold eight, two across and four down, and choose the
 * character that loses the least of them.
 *
 * @module
 * @since 1.15.1
 */

import { adaptiveBg, adaptiveFg, colorLevel } from '../colors/internal.js';

/**
 * How pixels are drawn.
 *
 * - `'blocks'` — two to a cell, exactly.
 * - `'fine'` — eight to a cell, in the two colours and the shape closest to them.
 * - `'ascii'` — eight to a cell, as the letter whose ink falls where the light is.
 * - `'braille'` — eight to a cell, as dots.
 *
 * @since 1.15.1
 */
export type MosaicMode = 'blocks' | 'fine' | 'ascii' | 'braille';

/** Pixels a cell holds, across and down. */
export const cellSize = (mode: MosaicMode): readonly [number, number] => (mode === 'blocks' ? [1, 2] : [2, 4]);

/** `mode` if it is one, or `'blocks'`. */
export const mosaicMode = (mode: unknown): MosaicMode => (
  mode === 'fine' || mode === 'ascii' || mode === 'braille' ? mode : 'blocks'
);

/** The colours of a picture, row by row, as `0xrrggbb`. */
export interface Raster {
  readonly width: number;
  readonly height: number;
  readonly data: Uint32Array;
}

// The code of each colour, which a frame asks for thousands of times. Made anew
// when the terminal turns out to have more colours or fewer.
let codesFor = -1;
let fgCodes = new Map<number, string>();
let bgCodes = new Map<number, string>();
const code = (color: number, back: boolean): string => {
  const codes = back ? bgCodes : fgCodes;
  let known = codes.get(color);
  if (known === undefined) {
    if (codes.size > 32_768) codes.clear();
    known = (back ? adaptiveBg : adaptiveFg)(color >> 16, (color >> 8) & 255, color & 255);
    codes.set(color, known);
  }
  return known;
};

/** How light a colour is, from 0 to 1. */
const light = (color: number): number => (
  ((color >> 16) * 54 + ((color >> 8) & 255) * 183 + (color & 255) * 19) / 65_536
);

const SHADES = ' ·:-=+*#%@';

const blocksRow = ({ width, height, data }: Raster, y: number, colours: boolean): string => {
  let row = '';
  let above = -1;
  let below = -1;
  for (let x = 0; x < width; x++) {
    const a = data[y * width + x] as number;
    const b = y + 1 < height ? data[(y + 1) * width + x] as number : 0;
    if (!colours) {
      // With no colour, how light it is still says what it is.
      row += SHADES[Math.min(SHADES.length - 1, Math.floor(((light(a) + light(b)) / 2) * SHADES.length))];
      continue;
    }
    if (b !== below) {
      row += code(b, true);
      below = b;
    }
    if (a === b) {
      row += ' ';
      continue;
    }
    if (a !== above) {
      row += code(a, false);
      above = a;
    }
    row += '▀';
  }
  return row;
};

// ── eight pixels to a cell ───────────────────────────────────────────────
//
// Pixel `i` of a cell is column `i & 1` of row `i >> 1`, and bit `i` of a shape
// says whether the character's ink covers it.

/** Shapes with no more than two colours, one of each pair of opposites. */
const SHAPES: readonly (readonly [string, number])[] = [
  ['▀', 0b00001111], ['▌', 0b01010101], ['▚', 0b10100101], ['▘', 0b00000101], ['▝', 0b00001010],
  ['▖', 0b01010000], ['▗', 0b10100000], ['▂', 0b11000000], ['▆', 0b11111100],
];

/** Fill `cell` with the eight colours of the cell at `x`, `y`; past an edge is black. */
const take = ({ width, height, data }: Raster, x: number, y: number, cell: Uint32Array): void => {
  for (let i = 0; i < 8; i++) {
    const px = x + (i & 1);
    const py = y + (i >> 1);
    cell[i] = px < width && py < height ? data[py * width + px] as number : 0;
  }
};

/**
 * The shape and two colours nearest to eight pixels, by the sum of squares.
 *
 * The best colour for each side of a shape is the mean of what it covers, and
 * what is lost then is the sum of squares less each side's sum squared over its
 * count. The first part is the same for every shape, so only the second is
 * compared.
 */
const fineRow = (raster: Raster, y: number): string => {
  const cell = new Uint32Array(8);
  let row = '';
  let fg = -1;
  let bg = -1;
  for (let x = 0; x < raster.width; x += 2) {
    take(raster, x, y, cell);
    let R = 0;
    let G = 0;
    let B = 0;
    let flat = true;
    for (let i = 0; i < 8; i++) {
      const c = cell[i] as number;
      R += c >> 16;
      G += (c >> 8) & 255;
      B += c & 255;
      if (c !== cell[0]) flat = false;
    }
    let glyph = ' ';
    let ink = 0;
    let paper = (Math.round(R / 8) << 16) | (Math.round(G / 8) << 8) | Math.round(B / 8);
    // A shape has to earn its place: one colour is as good for noise this small.
    let best = (R * R + G * G + B * B) / 8 + 48;
    if (!flat) {
      for (const [char, mask] of SHAPES) {
        let r = 0;
        let g = 0;
        let b = 0;
        let n = 0;
        for (let i = 0; i < 8; i++) {
          if (((mask >> i) & 1) === 0) continue;
          const c = cell[i] as number;
          r += c >> 16;
          g += (c >> 8) & 255;
          b += c & 255;
          n++;
        }
        const m = 8 - n;
        const kept = (r * r + g * g + b * b) / n + ((R - r) ** 2 + (G - g) ** 2 + (B - b) ** 2) / m;
        if (kept <= best) continue;
        best = kept;
        glyph = char;
        ink = (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n);
        paper = (Math.round((R - r) / m) << 16) | (Math.round((G - g) / m) << 8) | Math.round((B - b) / m);
      }
    }
    if (paper !== bg) {
      row += code(paper, true);
      bg = paper;
    }
    if (glyph !== ' ' && ink !== fg) {
      row += code(ink, false);
      fg = ink;
    }
    row += glyph;
  }
  return row;
};

/**
 * Where the ink of each printable character falls: eight pixels of it, from 0
 * to f, from the space to `~`. Measured on JetBrains Mono, and near enough to
 * any other font made for terminals.
 */
const INK = '00000000005533111177000011abba1123da8f2321f77f1221c4df2110430000'
  + '0581910550181950008777000043870000002250000044000000321104199140'
  + '22bbbb1111784a23116b9722226b6a1101669b0122d76a1101a6bb11226b4510'
  + '22bbbb1111bb69100033221100332250004666000055550000646600203b7210'
  + '12adbc721188bb1121dcbc2122a5a61121baba2122d7b42222c6a21022a6bd11'
  + '11bbaa1122767622121a7a2111b9aa111090a32311ff9a1121faaf1122aaaa11'
  + '21bcb31022aaaa1721ccba1112b76c11228754101199aa111199981111eedd11'
  + '11999a1111996510224bb3224490904340911904440909440088110000000066'
  + '210100000057bd2210c7ba210077a511017cab120077da1102ba81100077bb37'
  + '10c7991112554a23034709551096ca1130c084030099dd11008799110077aa11'
  + '0087ba610078ab160078911000759b2200d593020055aa11005599110077dc11'
  + '00669911006588510058952206384806225454226074746000534600';
/**
 * The ones to choose from. Side by side, letters that are mostly a stem read as
 * rows of bars, and those that hang below the line as holes in it.
 */
const LETTERS = ' .\'`",:;-_~^=+*<>/\\()?coxsvzeanutrkXOZSCUA023456789#%&$@MWNHBRK';
const GLYPHS = [...LETTERS].map((letter) => {
  const at = (letter.charCodeAt(0) - 32) * 8;
  return { letter, ink: Float32Array.from(INK.slice(at, at + 8), (digit) => Number.parseInt(digit, 16) / 15) };
});

/** The character for eight lights of 0 to 15, by the hexadecimal digit of each. */
const letters = new Map<number, string>();
const letterFor = (key: number): string => {
  let known = letters.get(key);
  if (known === undefined) {
    if (letters.size > 65_536) letters.clear();
    let best = Infinity;
    known = ' ';
    for (const { letter, ink } of GLYPHS) {
      let off = 0;
      for (let i = 0; i < 8; i++) off += (((key >>> (i * 4)) & 15) / 15 - (ink[i] as number)) ** 2;
      if (off < best) {
        best = off;
        known = letter;
      }
    }
    letters.set(key, known);
  }
  return known;
};

/** How dark a cell full of ink is, of 15: no letter fills more of it than `@` does. */
const FULL = 11;

/** Where each pixel of a cell sits in the order dots are lit, from 0 to 1. */
const ORDER = [1, 9, 13, 5, 3, 11, 15, 7].map((n) => n / 17);
/** The bit of the dot for each pixel of a cell. */
const DOTS = [0x01, 0x08, 0x02, 0x10, 0x04, 0x20, 0x40, 0x80];

/**
 * Letters or dots, in one colour a cell.
 *
 * A letter covers a fraction of its cell, so the mean colour drawn with one is
 * darker than it was. The colour is brought up to its brightest pixel's, and
 * how much ink there is says the rest.
 */
const inkRow = (raster: Raster, y: number, mode: 'ascii' | 'braille', colours: boolean): string => {
  const cell = new Uint32Array(8);
  const lights = new Float32Array(8);
  let row = '';
  let fg = -1;
  for (let x = 0; x < raster.width; x += 2) {
    take(raster, x, y, cell);
    let r = 0;
    let g = 0;
    let b = 0;
    let top = 0;
    for (let i = 0; i < 8; i++) {
      const c = cell[i] as number;
      r += c >> 16;
      g += (c >> 8) & 255;
      b += c & 255;
      lights[i] = light(c);
      top = Math.max(top, lights[i] as number);
    }
    let glyph: string;
    if (mode === 'ascii') {
      let key = 0;
      for (let i = 0; i < 8; i++) key |= Math.round((lights[i] as number) ** 0.7 * FULL) << (i * 4);
      glyph = letterFor(key);
    } else {
      let dots = 0;
      for (let i = 0; i < 8; i++) if ((lights[i] as number) > (ORDER[i] as number) * 0.7 + 0.04) dots |= DOTS[i] as number;
      glyph = dots === 0 ? ' ' : String.fromCharCode(0x2800 + dots);
    }
    if (colours && glyph !== ' ') {
      const most = Math.max(r, g, b, 1);
      const up = Math.min(255 / most, (Math.sqrt(top) * 255) / most);
      const ink = (Math.round(r * up) << 16) | (Math.round(g * up) << 8) | Math.round(b * up);
      if (ink !== fg) {
        row += code(ink, false);
        fg = ink;
      }
    }
    row += glyph;
  }
  return row;
};

/** A picture as rows of text. With no colour, `'fine'` is drawn as `'ascii'`. */
export const mosaicRows = (raster: Raster, mode: MosaicMode): string[] => {
  const level = colorLevel();
  if (level !== codesFor) {
    codesFor = level;
    fgCodes = new Map();
    bgCodes = new Map();
  }
  const colours = level !== 0;
  const down = cellSize(mode)[1];
  const out: string[] = [];
  for (let y = 0; y < raster.height; y += down) {
    const row = mode === 'blocks' ? blocksRow(raster, y, colours)
      : mode === 'fine' && colours ? fineRow(raster, y)
        : inkRow(raster, y, mode === 'braille' ? 'braille' : 'ascii', colours);
    out.push(colours ? `${row}\x1b[0m` : row);
  }
  return out;
};

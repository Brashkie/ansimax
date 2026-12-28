/**
 * ansimax/buffer/svg — a frame as a picture.
 *
 * A screenshot of a terminal is a photograph of text: it cannot be searched,
 * blurs when it is enlarged, and looks like whoever took it. This draws the
 * frame itself, from the same cells the renderer uses, so the picture is made by
 * a script and is the same on every machine.
 *
 * @module
 * @since 1.14.1
 */

import { CONTINUATION, cellLook, createGrid, glyphText, paintRow } from './cells.js';
import { visibleLen } from '../utils/helpers.js';

/** @since 1.14.1 */
export interface SvgOptions {
  /** Drawn in a title bar above the frame. Without one there is no bar. */
  title?: string;
  /** The terminal's own colours. Default a dark grey with light text. */
  background?: string;
  foreground?: string;
  /** Height of the letters, in pixels. Default 14. */
  fontSize?: number;
  /** Fonts to try, as CSS writes them. */
  fontFamily?: string;
  /** Around the frame, in pixels. Default 12. */
  padding?: number;
}

// The 16 colours have no fixed value; these are the ones most terminals ship.
const BASIC = [
  '#1d1f21', '#cc6666', '#8abe5f', '#e6c547', '#6a9fd8', '#b77ee0', '#5fc4c0', '#c5c8c6',
  '#767876', '#ff7b72', '#a5e075', '#ffd866', '#82b8ff', '#d2a8ff', '#7ee0dc', '#ffffff',
];

const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;

/** An indexed colour's value: the 16, then a 6×6×6 cube, then greys. */
const indexed = (n: number): string => {
  if (n < 16) return BASIC[n] as string;
  if (n >= 232) return hex((8 + (n - 232) * 10) * 0x010101);
  const level = (v: number): number => (v === 0 ? 0 : 55 + v * 40);
  const i = n - 16;
  return hex((level(Math.floor(i / 36)) << 16) | (level(Math.floor(i / 6) % 6) << 8) | level(i % 6));
};

const escapeXml = (text: string): string => (
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
);

/**
 * Draw rows of a frame as an SVG document.
 *
 * Each run of cells that look alike is one piece of text with its width stated,
 * so columns line up whatever font the viewer ends up with. Lines, corners and
 * blocks are drawn as shapes: fonts leave gaps between them.
 *
 * @example
 * ```js
 * import { frameToSvg } from 'ansimax';
 *
 * const svg = frameToSvg(['\x1b[32m✓\x1b[0m built in 1.2s'], { title: 'build' });
 * svg.startsWith('<svg');   // true
 * ```
 *
 * @since 1.14.1
 */
export const frameToSvg = (rows: readonly string[], options: SvgOptions = {}): string => {
  const background = options.background ?? '#1a1b26';
  const foreground = options.foreground ?? '#d8dee9';
  const size = options.fontSize ?? 14;
  const pad = options.padding ?? 12;
  const w = Math.round(size * 6) / 10;
  const h = Math.round(size * 1.3);
  const width = Math.max(1, ...rows.map(visibleLen));
  const bar = options.title === undefined ? 0 : size * 2;
  const W = Math.round((width * w + pad * 2) * 10) / 10;
  const H = rows.length * h + pad * 2 + bar;

  const grid = createGrid(width, Math.max(1, rows.length));
  rows.forEach((row, y) => {
    paintRow(grid, row, 0, y);
  });

  const colour = (kind: number, value: number, fallback: string): string => (
    kind === 0 ? fallback : kind === 3 ? hex(value) : indexed(value)
  );
  const blocks: string[] = [];
  const texts: string[] = [];
  const n = (v: number): string => String(Math.round(v * 100) / 100);

  for (let y = 0; y < rows.length; y++) {
    const top = pad + bar + y * h;
    for (let x = 0; x < width;) {
      const style = grid.styles[y * width + x] as number;
      const from = x;
      const glyphs: string[] = [];
      while (x < width && grid.styles[y * width + x] === style) {
        const glyph = grid.glyphs[y * width + x] as number;
        if (glyph !== CONTINUATION) glyphs.push(glyphText(grid.pool, glyph));
        x++;
      }
      const look = cellLook(grid.pool, style);
      let ink = colour(look.fg.kind, look.fg.value, foreground);
      let paper = colour(look.bg.kind, look.bg.value, background);
      if (look.inverse) [ink, paper] = [paper, ink];
      const left = pad + from * w;
      const wide = (x - from) * w;
      if (paper !== background) {
        // A hair past the edge, so neighbours of one colour show no seam.
        blocks.push(`<rect x="${n(left)}" y="${n(top)}" width="${n(wide + 0.4)}" height="${n(h + 0.4)}" fill="${paper}"/>`);
      }
      const text = glyphs.join('');
      // Drawn, not asked for: a decoration stops where the words do.
      for (const [on, at] of [[look.underline, 0.88], [look.strike, 0.5]] as const) {
        if (on) texts.push(`<path d="M${n(left)} ${n(top + h * at)}h${n(wide)}" stroke="${ink}" stroke-width="${n(size / 14)}"/>`);
      }
      if (text.trim() === '') continue;

      let column = 0;
      let plain = '';
      let plainFrom = 0;
      const attrs = `fill="${ink}"${look.dim ? ' opacity="0.6"' : ''}`;
      const flush = (): void => {
        // By the word: some viewers drop spaces at the ends of a text, and
        // stretching what is left over the same width would pull it apart.
        for (const word of plain.matchAll(/[^ ]+(?: [^ ]+)*/g)) {
          const at = plainFrom + visibleLen(plain.slice(0, word.index));
          texts.push(`<text x="${n(left + at * w)}" y="${n(top + h * 0.76)}" textLength="${
            n(visibleLen(word[0]) * w)}" ${attrs}${look.bold ? ' font-weight="700"' : ''}${
            look.italic ? ' font-style="italic"' : ''}>${
            escapeXml(word[0])}</text>`);
        }
        plain = '';
      };
      for (const glyph of glyphs) {
        const shape = shapeOf(glyph, left + column * w, top, w, h);
        if (shape === null) {
          if (plain === '') plainFrom = column;
          plain += glyph;
        } else {
          flush();
          texts.push(shape.stroke
            ? `<path d="${shape.path}" fill="none" stroke="${ink}" stroke-width="${n(size / 12)}"${look.dim ? ' opacity="0.6"' : ''}/>`
            : `<path d="${shape.path}" shape-rendering="crispEdges" ${attrs}/>`);
        }
        column += visibleLen(glyph);
      }
      flush();
    }
  }

  const title = options.title === undefined ? '' : [
    ...[['#ff5f57', 0], ['#febc2e', 1], ['#28c840', 2]].map(([fill, i]) => (
      `<circle cx="${n(pad + 5 + (i as number) * size * 1.3)}" cy="${n(bar / 2 + pad / 3)}" r="${n(size * 0.38)}" fill="${fill}"/>`
    )),
    `<text x="${n(W / 2)}" y="${n(bar / 2 + pad / 3 + size * 0.32)}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${n(size * 0.93)}" fill="${foreground}" opacity="0.7">${
      escapeXml(options.title)}</text>`,
  ].join('');
  const font = options.fontFamily
    ?? "'JetBrains Mono','Cascadia Code','Fira Code',Menlo,Consolas,'DejaVu Sans Mono',monospace";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${n(W)}" height="${n(H)}" viewBox="0 0 ${n(W)} ${n(H)}">`
    + `<rect width="100%" height="100%" rx="${bar === 0 ? 0 : 8}" fill="${background}"/>${title}`
    + `<g shape-rendering="crispEdges">${blocks.join('')}</g>`
    + `<g font-family="${escapeXml(font)}" font-size="${size}" style="white-space:pre;font-variant-ligatures:none">${texts.join('')}</g></svg>`;
};

// Which of up, right, down and left a line character reaches, by bit.
const LINES: Readonly<Record<string, number>> = {
  '─': 10, '│': 5, '┌': 6, '┐': 12, '└': 3, '┘': 9, '├': 7, '┤': 13, '┬': 14, '┴': 11, '┼': 15,
  '╴': 8, '╵': 1, '╶': 2, '╷': 4,
};
const CORNERS: Readonly<Record<string, number>> = { '╭': 6, '╮': 12, '╰': 3, '╯': 9 };

// Which quarters `▖` to `▟` fill: upper left, upper right, lower left, lower right.
const QUADRANTS = [4, 8, 1, 13, 9, 7, 11, 2, 6, 14];
// Each braille dot: its bit, its column and its row.
const BRAILLE = [
  [0x01, 0, 0], [0x02, 0, 1], [0x04, 0, 2], [0x40, 0, 3], [0x08, 1, 0], [0x10, 1, 1], [0x20, 1, 2], [0x80, 1, 3],
] as const;

const shapeOf = (
  glyph: string, x: number, y: number, w: number, h: number,
): { path: string; stroke: boolean } | null => {
  const n = (v: number): string => String(Math.round(v * 100) / 100);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const ends: readonly [number, number][] = [[cx, y], [x + w, cy], [cx, y + h], [x, cy]];
  const line = LINES[glyph];
  if (line !== undefined) {
    const path = ends.filter((_, i) => ((line >> i) & 1) === 1)
      .map(([ex, ey]) => `M${n(cx)} ${n(cy)}L${n(ex)} ${n(ey)}`).join('');
    return { path, stroke: true };
  }
  const corner = CORNERS[glyph];
  if (corner !== undefined) {
    const [a, b] = ends.filter((_, i) => ((corner >> i) & 1) === 1) as [[number, number], [number, number]];
    return { path: `M${n(a[0])} ${n(a[1])}Q${n(cx)} ${n(cy)} ${n(b[0])} ${n(b[1])}`, stroke: true };
  }
  const code = glyph.codePointAt(0) as number;
  if (code > 0x2800 && code < 0x2900) {
    // Dots, which most fonts leave to another one with other widths.
    const r = Math.min(w, h / 2) * 0.17;
    const dots = BRAILLE.filter(([bit]) => (code & bit) !== 0).map(([, col, row]) => (
      `M${n(x + (0.27 + col * 0.46) * w - r)} ${n(y + (0.125 + row * 0.25) * h)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0`
    ));
    return { path: dots.join(''), stroke: false };
  }
  if (code < 0x2580 || code > 0x259f || (code > 0x2590 && code < 0x2596)) return null;
  const box = (l: number, t: number, r: number, b: number): { path: string; stroke: boolean } => ({
    path: `M${n(x + l * w)} ${n(y + t * h)}H${n(x + r * w + 0.3)}V${n(y + b * h + 0.3)}H${n(x + l * w)}Z`, stroke: false,
  });
  if (code >= 0x2596) {
    const quarters = QUADRANTS[code - 0x2596] as number;
    return {
      path: [0, 1, 2, 3].filter((i) => ((quarters >> i) & 1) === 1)
        .map((i) => box((i & 1) / 2, (i >> 1) / 2, (i & 1) / 2 + 0.5, (i >> 1) / 2 + 0.5).path).join(''),
      stroke: false,
    };
  }
  if (code === 0x2580) return box(0, 0, 1, 0.5);
  if (code <= 0x2588) return box(0, 1 - (code - 0x2580) / 8, 1, 1);
  if (code <= 0x258f) return box(0, 0, (0x2590 - code) / 8, 1);
  return box(0.5, 0, 1, 1);
};

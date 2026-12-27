/**
 * ansimax/buffer/cells — the frame as numbers.
 *
 * A row used to be a string, and a string holding colour has no columns: the
 * ten characters of `\x1b[31mok\x1b[0m` occupy two cells, so anything that
 * indexes the text is indexing the wrong thing. Here a frame is what a terminal
 * holds — one glyph and one style per cell — in two typed arrays, which makes
 * "did this cell change" two integer comparisons and makes a colour escape
 * unable to be mistaken for a column, because it is not in the grid at all.
 *
 * Styles and multi-code-point glyphs are *interned*: each distinct one is
 * stored once and a cell holds its number. Two cells look alike exactly when
 * their numbers are equal, however the escapes that produced them were spelt.
 *
 * @module
 * @since 1.14.0
 */

import { charWidth, graphemes, plainAfter } from '../utils/helpers.js';

/** The second column of a two-column glyph. */
export const CONTINUATION = 0;
/** A cell whose contents on the real screen are not known, so never equal to anything. */
export const UNKNOWN = 0xffffffff;
/** Glyph numbers from here up are interned clusters; below it they are code points. */
const CLUSTER_BASE = 0x200000;
const SPACE = 0x20;

// Attribute bits. Underline is a three-bit field because it has five shapes.
const BOLD = 1;
const DIM = 2;
const ITALIC = 4;
const BLINK = 8;
const INVERSE = 16;
const HIDDEN = 32;
const STRIKE = 64;
const OVERLINE = 128;
const UNDERLINE_SHIFT = 8;
const UNDERLINE_MASK = 7 << UNDERLINE_SHIFT;

// Colours: the top byte says which kind, the low 24 bits hold it. 0 is default.
const INDEXED_16 = 1 << 24;
const INDEXED_256 = 2 << 24;
const TRUECOLOR = 3 << 24;

interface Style {
  fg: number;
  bg: number;
  /** Underline colour. */
  ul: number;
  attrs: number;
  /** An OSC 8 hyperlink's `params;uri`, or `''`. */
  link: string;
}

/** Everything interned, shared by the grids that point into it. */
export interface CellPool {
  readonly styles: Style[];
  readonly styleIds: Map<string, number>;
  /** Per style: what an SGR sequence turns it into. */
  readonly after: (Map<string, number> | undefined)[];
  /** Per base style: what a text style looks like on top of it. */
  readonly over: (Map<number, number> | undefined)[];
  /** Per style: how a *blank* cell of it looks, so invisible ink compares equal. */
  readonly blank: number[];
  /** `from` then `to` → the cheapest escape between them. */
  readonly transitions: (Map<number, string> | undefined)[];
  readonly clusters: string[];
  readonly clusterIds: Map<string, number>;
  /** Per cluster: columns by which a terminal without grapheme support may differ. */
  readonly overhang: number[];
}

const createPool = (): CellPool => {
  const pool: CellPool = {
    styles: [], styleIds: new Map(), after: [], over: [], blank: [], transitions: [],
    clusters: [], clusterIds: new Map(), overhang: [],
  };
  internStyle(pool, { fg: 0, bg: 0, ul: 0, attrs: 0, link: '' });   // number 0
  return pool;
};

const internStyle = (pool: CellPool, s: Style): number => {
  const key = `${s.fg},${s.bg},${s.ul},${s.attrs},${s.link}`;
  const known = pool.styleIds.get(key);
  if (known !== undefined) return known;
  const id = pool.styles.length;
  pool.styles.push(s);
  pool.styleIds.set(key, id);
  // Ink on a blank is invisible unless something draws where there is no
  // glyph: a background, an underline, a strike, an overline, inverse, a link.
  const visible = s.attrs & (INVERSE | STRIKE | OVERLINE | UNDERLINE_MASK);
  const lines = visible & ~INVERSE;
  pool.blank.push(id);
  if (visible === 0 && (s.fg !== 0 || s.ul !== 0 || s.attrs !== 0)) {
    pool.blank[id] = internStyle(pool, { fg: 0, bg: s.bg, ul: 0, attrs: 0, link: s.link });
  } else if (lines === 0 && s.ul !== 0) {
    pool.blank[id] = internStyle(pool, { ...s, ul: 0 });
  }
  return id;
};

/**
 * A text style on top of a base one: what the text says wins, and what it
 * leaves alone comes from underneath. It is what makes a reset inside a panel
 * go back to the panel's colours and not to the terminal's.
 */
const composed = (within: CellPool, base: number, text: number): number => {
  if (base === 0) return text;
  let row = within.over[base];
  if (row === undefined) {
    row = new Map();
    within.over[base] = row;
  }
  const known = row.get(text);
  if (known !== undefined) return known;
  const under = within.styles[base] as Style;
  const top = within.styles[text] as Style;
  const id = internStyle(within, {
    fg: top.fg === 0 ? under.fg : top.fg,
    bg: top.bg === 0 ? under.bg : top.bg,
    ul: top.ul === 0 ? under.ul : top.ul,
    attrs: under.attrs | top.attrs,
    link: top.link === '' ? under.link : top.link,
  });
  row.set(text, id);
  return id;
};

/** A style, spelt out for something that is not a terminal. */
export const cellLook = (within: CellPool, id: number): {
  fg: { kind: number; value: number };
  bg: { kind: number; value: number };
  bold: boolean; dim: boolean; italic: boolean; underline: boolean; strike: boolean; inverse: boolean;
} => {
  const { fg, bg, attrs } = within.styles[id] as Style;
  // Kinds are 0 for the default, 1 and 2 for an index, 3 for an RGB value.
  const split = (c: number): { kind: number; value: number } => ({ kind: c >>> 24, value: c & 0xffffff });
  const has = (bits: number): boolean => (attrs & bits) !== 0;
  return {
    fg: split(fg),
    bg: split(bg),
    bold: has(BOLD),
    dim: has(DIM),
    italic: has(ITALIC),
    underline: has(UNDERLINE_MASK),
    strike: has(STRIKE),
    inverse: has(INVERSE),
  };
};

/** The number of the style `sample`'s first character is drawn in. */
export const styleOf = (within: CellPool, sample: string, base = 0): number => {
  const cell: CellGrid = {
    width: 1, height: 1, pool: within, glyphs: new Uint32Array(1).fill(SPACE), styles: new Uint32Array(1),
  };
  paintRow(cell, sample, 0, 0, { base });
  return cell.styles[0] as number;
};

/**
 * How many styles a pool may hold before new grids get a fresh one.
 *
 * An animated truecolor gradient interns new colours forever. A pool is
 * replaced rather than emptied, so a grid drawn in the old one stays readable,
 * and {@link adoptGrid} carries it across.
 */
let poolLimit = 1 << 16;
let pool = createPool();

/** Change the pool's limit, returning the old one. For tests. */
export const setPoolLimit = (limit: number): number => {
  const was = poolLimit;
  poolLimit = limit;
  return was;
};

/** A frame, as cells. Row-major; `glyphs[y * width + x]`. */
export interface CellGrid {
  readonly width: number;
  readonly height: number;
  readonly glyphs: Uint32Array;
  readonly styles: Uint32Array;
  readonly pool: CellPool;
}

/** A blank grid. */
export const createGrid = (width: number, height: number): CellGrid => {
  if (pool.styles.length > poolLimit || pool.clusters.length > poolLimit) pool = createPool();
  return {
    width,
    height,
    glyphs: new Uint32Array(width * height).fill(SPACE),
    styles: new Uint32Array(width * height),
    pool,
  };
};

// One retired frame's arrays. A typed array lives outside the heap and is dear
// to collect, and an app needs a new pair every frame and drops the old one.
let spare: { glyphs: Uint32Array; styles: Uint32Array } | null = null;

/** Give back the arrays of a grid nothing will read again. */
export const releaseGrid = (grid: CellGrid): void => {
  spare = { glyphs: grid.glyphs, styles: grid.styles };
};

/** A copy to draw the next frame on, or `null` when its pool is being retired. */
export const cloneGrid = (grid: CellGrid): CellGrid | null => {
  if (grid.pool !== pool || pool.styles.length > poolLimit || pool.clusters.length > poolLimit) return null;
  if (spare === null || spare.glyphs.length !== grid.glyphs.length) {
    return { ...grid, glyphs: grid.glyphs.slice(), styles: grid.styles.slice() };
  }
  const { glyphs, styles } = spare;
  spare = null;
  glyphs.set(grid.glyphs);
  styles.set(grid.styles);
  return { width: grid.width, height: grid.height, glyphs, styles, pool };
};

/** Re-express `grid` in `target`'s numbers, in place of its own. */
export const adoptGrid = (grid: CellGrid, target: CellPool): CellGrid => {
  if (grid.pool === target) return grid;
  const styles = grid.styles.map((id) => internStyle(target, grid.pool.styles[id] as Style));
  const glyphs = grid.glyphs.map((id) => (id === UNKNOWN || id < CLUSTER_BASE
    ? id
    : internCluster(target, grid.pool.clusters[id - CLUSTER_BASE] as string,
      grid.pool.overhang[id - CLUSTER_BASE] as number)));
  return { width: grid.width, height: grid.height, glyphs, styles, pool: target };
};

const internCluster = (into: CellPool, text: string, overhang: number): number => {
  const known = into.clusterIds.get(text);
  if (known !== undefined) return known;
  const id = CLUSTER_BASE + into.clusters.length;
  into.clusters.push(text);
  into.overhang.push(overhang);
  into.clusterIds.set(text, id);
  return id;
};

/** The text a glyph number stands for. */
export const glyphText = (from: CellPool, glyph: number): string => (
  glyph >= CLUSTER_BASE
    ? from.clusters[glyph - CLUSTER_BASE] as string
    : String.fromCodePoint(glyph)
);

/** Columns by which a terminal may disagree about where the glyph ends. */
export const glyphOverhang = (from: CellPool, glyph: number): number => (
  glyph >= CLUSTER_BASE ? from.overhang[glyph - CLUSTER_BASE] as number : 0
);

/** Bytes the glyph takes on the wire, in UTF-8. */
export const glyphBytes = (from: CellPool, glyph: number): number => {
  if (glyph < 0x80) return 1;
  if (glyph < 0x800) return 2;
  if (glyph < 0x10000) return 3;
  if (glyph < CLUSTER_BASE) return 4;
  let bytes = 0;
  for (const ch of from.clusters[glyph - CLUSTER_BASE] as string) {
    bytes += glyphBytes(from, ch.codePointAt(0) as number);
  }
  return bytes;
};

// ── SGR in ──────────────────────────────────

/**
 * Read an extended colour (`38;2;r;g;b`, `38;5;n`, or their colon forms).
 * Returns the colour and how many parameters it consumed.
 */
const extendedColour = (params: readonly string[], at: number): { colour: number; used: number } => {
  const head = params[at] as string;
  if (head.includes(':')) {
    // `38:2:r:g:b`, or `38:2:<colourspace>:r:g:b` with the slot often empty.
    const sub = head.split(':');
    if (sub[1] === '5') return { colour: INDEXED_256 | (Number(sub[2]) & 0xff), used: 1 };
    const rgb = sub.slice(-3).map((v) => Number(v) & 0xff);
    return { colour: TRUECOLOR | ((rgb[0] as number) << 16) | ((rgb[1] as number) << 8) | (rgb[2] as number), used: 1 };
  }
  const n = (offset: number): number => Number(params[at + offset] ?? 0) & 0xff;
  if (params[at + 1] === '5') return { colour: INDEXED_256 | n(2), used: 3 };
  if (params[at + 1] === '2') {
    return { colour: TRUECOLOR | (n(2) << 16) | (n(3) << 8) | n(4), used: 5 };
  }
  // Not a colour this knows. The rest of the sequence cannot be trusted.
  return { colour: 0, used: params.length };
};

const applySgr = (from: Style, body: string): Style => {
  const s: Style = { ...from };
  const params = body.split(';');
  for (let i = 0; i < params.length; i++) {
    const raw = params[i] as string;
    const code = raw === '' ? 0 : Number.parseInt(raw, 10);
    if (code === 0) {
      s.fg = 0; s.bg = 0; s.ul = 0; s.attrs = 0;
    } else if (code >= 30 && code <= 37) s.fg = INDEXED_16 | (code - 30);
    else if (code >= 40 && code <= 47) s.bg = INDEXED_16 | (code - 40);
    else if (code >= 90 && code <= 97) s.fg = INDEXED_16 | (code - 82);
    else if (code >= 100 && code <= 107) s.bg = INDEXED_16 | (code - 92);
    else if (code === 38 || code === 48 || code === 58) {
      const { colour, used } = extendedColour(params, i);
      if (code === 38) s.fg = colour;
      else if (code === 48) s.bg = colour;
      else s.ul = colour;
      i += used - 1;
    } else if (code === 39) s.fg = 0;
    else if (code === 49) s.bg = 0;
    else if (code === 59) s.ul = 0;
    else if (code === 4 || code === 21) {
      const shape = code === 21 ? 2 : raw.includes(':') ? Number(raw.split(':')[1]) & 7 : 1;
      s.attrs = (s.attrs & ~UNDERLINE_MASK) | (shape << UNDERLINE_SHIFT);
    } else {
      const bits = SGR_BITS[code];
      if (bits !== undefined) s.attrs = (s.attrs & ~bits[1]) | bits[0];
    }
  }
  return s;
};

/** Attribute codes, as `[bits to set, bits to clear]`. */
const SGR_BITS: Record<number, readonly [number, number]> = {
  1: [BOLD, 0], 2: [DIM, 0], 3: [ITALIC, 0], 5: [BLINK, 0], 6: [BLINK, 0],
  7: [INVERSE, 0], 8: [HIDDEN, 0], 9: [STRIKE, 0], 53: [OVERLINE, 0],
  22: [0, BOLD | DIM], 23: [0, ITALIC], 24: [0, UNDERLINE_MASK], 25: [0, BLINK],
  27: [0, INVERSE], 28: [0, HIDDEN], 29: [0, STRIKE], 55: [0, OVERLINE],
};

// ── SGR out ─────────────────────────────────

const colourCodes = (colour: number, base: number): string => {
  const kind = colour & 0xff000000;
  const value = colour & 0xffffff;
  if (kind === INDEXED_16) return String(value < 8 ? base + value : base + 52 + value);
  if (kind === INDEXED_256) return `${base + 8};5;${value}`;
  return `${base + 8};2;${value >> 16};${(value >> 8) & 0xff};${value & 0xff}`;
};

/** Every code needed to go from `from` to `to` without a reset. */
const codesBetween = (from: Style, to: Style): string[] => {
  const codes: string[] = [];
  let have = from.attrs;
  const want = to.attrs;
  // 22 turns off bold *and* dim, so losing either means restating the other.
  if ((have & ~want & (BOLD | DIM)) !== 0) { codes.push('22'); have &= ~(BOLD | DIM); }
  for (const [bit, on, off] of ATTRIBUTES) {
    if ((have & bit) === (want & bit)) continue;
    codes.push(String((want & bit) !== 0 ? on : off));
  }
  const shape = (want & UNDERLINE_MASK) >> UNDERLINE_SHIFT;
  if (shape !== (have & UNDERLINE_MASK) >> UNDERLINE_SHIFT) {
    // Double has a spelling from before the colon forms, which more terminals know.
    codes.push(shape === 0 ? '24' : shape === 1 ? '4' : shape === 2 ? '21' : `4:${shape}`);
  }
  if (from.fg !== to.fg) codes.push(to.fg === 0 ? '39' : colourCodes(to.fg, 30));
  if (from.bg !== to.bg) codes.push(to.bg === 0 ? '49' : colourCodes(to.bg, 40));
  if (from.ul !== to.ul) codes.push(to.ul === 0 ? '59' : ulCodes(to.ul));
  return codes;
};

// Underline colour has no short form: 58 is always spelt out.
const ulCodes = (colour: number): string => {
  const value = colour & 0xffffff;
  return (colour & 0xff000000) === INDEXED_256
    ? `58;5;${value}`
    : `58;2;${value >> 16};${(value >> 8) & 0xff};${value & 0xff}`;
};

const ATTRIBUTES: readonly (readonly [number, number, number])[] = [
  [BOLD, 1, 22], [DIM, 2, 22], [ITALIC, 3, 23], [BLINK, 5, 25], [INVERSE, 7, 27],
  [HIDDEN, 8, 28], [STRIKE, 9, 29], [OVERLINE, 53, 55],
];

const PLAIN: Style = { fg: 0, bg: 0, ul: 0, attrs: 0, link: '' };

/**
 * The shortest escape that takes the terminal from one style to another.
 *
 * There are two ways to get there — change what differs, or reset and restate
 * — and neither is always shorter. Both are written and the shorter is kept,
 * once per pair: the answer is a function of the two numbers.
 */
export const transition = (within: CellPool, from: number, to: number): string => {
  if (from === to) return '';
  let row = within.transitions[from];
  if (row === undefined) {
    row = new Map();
    within.transitions[from] = row;
  }
  const known = row.get(to);
  if (known !== undefined) return known;

  const a = within.styles[from] as Style;
  const b = within.styles[to] as Style;
  let out = '';
  const direct = codesBetween(a, b).join(';');
  if (direct !== '') {
    const rest = codesBetween(PLAIN, b).join(';');
    // `\x1b[0m` rather than `\x1b[m`: one byte more, and it is the spelling
    // everything downstream of a terminal — including this library — looks for.
    const reset = rest === '' ? '0' : `0;${rest}`;
    out = `\x1b[${reset.length <= direct.length ? reset : direct}m`;
  }
  if (a.link !== b.link) out += `\x1b]8;${b.link === '' ? ';' : b.link}\x1b\\`;
  row.set(to, out);
  return out;
};

// ── text in ─────────────────────────────────

const widthOf = (cp: number): number => charWidth(String.fromCodePoint(cp));

/**
 * Whether a code point can neither extend the one before it nor be extended
 * by another one like it — so two in a row are two glyphs, with no need to ask
 * the segmenter. Latin, Greek, Cyrillic, box drawing, braille, kana, ideographs,
 * Hangul syllables and the private-use area powerline glyphs live in.
 */
const standsAlone = (cp: number): boolean => (
  cp < 0x300
  || (cp >= 0x370 && cp <= 0x482) || (cp >= 0x48a && cp <= 0x52f)
  || (cp >= 0x2010 && cp <= 0x2027) || (cp >= 0x2030 && cp <= 0x205e)
  || (cp >= 0x20a0 && cp <= 0x20bf) || (cp >= 0x2100 && cp <= 0x2bff)
  || (cp >= 0x3001 && cp <= 0x3029) || (cp >= 0x3041 && cp <= 0x3096)
  || (cp >= 0x309b && cp <= 0x312f) || (cp >= 0x3400 && cp <= 0x9fff)
  || (cp >= 0xac00 && cp <= 0xd7a3) || (cp >= 0xe000 && cp <= 0xf8ff)
);

/** Where the escape sequence starting at `at` ends (one past its last unit). */
const escapeEnd = (text: string, at: number): number => {
  const kind = text.charCodeAt(at + 1);
  if (kind === 0x5b) {                                   // CSI … final byte
    let i = at + 2;
    while (i < text.length) {
      const c = text.charCodeAt(i++);
      if (c >= 0x40 && c <= 0x7e) break;
    }
    return i;
  }
  if (kind === 0x5d || kind === 0x50 || kind === 0x5f || kind === 0x5e) {
    // OSC, DCS, APC, PM: up to BEL or ST.
    for (let i = at + 2; i < text.length; i++) {
      const c = text.charCodeAt(i);
      if (c === 0x07) return i + 1;
      if (c === 0x1b) return Math.min(text.length, i + 2);
    }
    return text.length;
  }
  return Math.min(text.length, at + 2);
};

/** The columns a painted row may touch, and what lets the layer below through. */
export interface PaintOptions {
  /** First column that may be written. Default `0`. */
  from?: number;
  /** One past the last column that may be written. Default the grid's width. */
  to?: number;
  /**
   * The glyph treated as see-through when it is unstyled, as a code point.
   * Default none: every cell is painted.
   */
  transparent?: number;
  /** The style the text sits on: its colours wherever the text names none. */
  base?: number;
}

/**
 * Paint one row of text, escapes and all, at `(x, y)`.
 *
 * Returns the column after the last glyph, whether or not it was visible. A
 * two-column glyph that would straddle an edge is not drawn — half of one is
 * not something a terminal can show — and leaves a blank where its visible half
 * would have been.
 */
export const paintRow = (
  grid: CellGrid, text: string, x: number, y: number, opts: PaintOptions = {},
): number => {
  if (y < 0 || y >= grid.height) return x;
  const { glyphs, styles, width } = grid;
  const within = grid.pool;
  const from = Math.max(0, opts.from ?? 0);
  const to = Math.min(width, opts.to ?? width);
  const transparent = opts.transparent ?? -1;
  const base = y * width;
  const n = text.length;

  let column = x;
  const under = opts.base ?? 0;
  // What the escapes say, and what that looks like here.
  let said = 0;
  let style = under;
  // Sequences this does not model — an image, a cursor save — ride along with
  // the glyph after them, so they are neither lost nor counted as columns.
  let carried = '';
  let last = -1;

  const put = (glyph: number, w: number): void => {
    if (column >= from && column + w <= to) {
      const blank = glyph === SPACE;
      const s = blank ? within.blank[style] as number : style;
      if (glyph !== transparent || s !== 0) {
        const at = base + column;
        // Writing over half of a wide glyph destroys the other half.
        if (glyphs[at] === CONTINUATION && column > 0) glyphs[at - 1] = SPACE;
        if (column + w < width && glyphs[at + w] === CONTINUATION) glyphs[at + w] = SPACE;
        glyphs[at] = glyph;
        styles[at] = s;
        last = at;
        if (w === 2) {
          glyphs[at + 1] = CONTINUATION;
          styles[at + 1] = s;
        }
      }
    } else if (w === 2 && column + 1 >= from && Math.max(column, from) < to) {
      const at = base + Math.max(column, from);
      if (glyphs[at] === CONTINUATION && at > base) glyphs[at - 1] = SPACE;
      else if (at + 1 < base + width && glyphs[at + 1] === CONTINUATION) glyphs[at + 1] = SPACE;
      glyphs[at] = SPACE;
      styles[at] = within.blank[style] as number;
    }
    column += w;
  };

  const cluster = (piece: string): void => {
    const w = charWidth(piece);
    if (w === 0 && carried === '') {
      // A mark with nothing to sit on. Drawing it would change the glyph
      // before it, which is not this row's to change.
      return;
    }
    let sum = 0;
    for (const ch of piece) sum += widthOf(ch.codePointAt(0) as number);
    // A lone mark or selector with an escape before it would be a glyph of no
    // width; give the escape a blank to stand on instead.
    put(internCluster(within, carried + piece, Math.abs(sum - w)), Math.max(1, w));
    carried = '';
  };

  let i = 0;
  while (i < n) {
    // Nothing right of the edge can be visible, and there is no state to keep.
    if (column >= to) break;
    let cp = text.charCodeAt(i);

    if (cp === 0x1b) {
      const end = escapeEnd(text, i);
      const kind = text.charCodeAt(i + 1);
      if (kind === 0x5b && text.charCodeAt(end - 1) === 0x6d) {
        let memo = within.after[said];
        if (memo === undefined) {
          memo = new Map();
          within.after[said] = memo;
        }
        const body = text.slice(i + 2, end - 1);
        let next = memo.get(body);
        if (next === undefined) {
          next = internStyle(within, applySgr(within.styles[said] as Style, body));
          memo.set(body, next);
        }
        said = next;
        style = composed(within, under, said);
      } else if (kind === 0x5d && text.startsWith('8;', i + 2)) {
        const tail = text.charCodeAt(end - 1) === 0x07 ? 1 : 2;
        const target = text.slice(i + 4, end - tail);
        const link = target.endsWith(';') ? '' : target;
        said = internStyle(within, { ...within.styles[said] as Style, link });
        style = composed(within, under, said);
      } else {
        carried += text.slice(i, end);
      }
      i = end;
      continue;
    }

    // A control byte would move the cursor out from under the frame.
    if (cp < 0x20 || (cp >= 0x7f && cp < 0xa0)) cp = SPACE;

    const next = i + 1 < n ? text.charCodeAt(i + 1) : SPACE;
    if (carried === '' && standsAlone(cp) && (next < 0x300 || standsAlone(next))) {
      put(cp, widthOf(cp));
      i++;
      continue;
    }

    const end = plainAfter(text, i);
    const chunk = text.slice(i, end);
    const only = chunk.codePointAt(0) as number;
    if (carried === '' && chunk.length === (only > 0xffff ? 2 : 1)) {
      const w = widthOf(only);
      if (w > 0) put(only, w);
    } else {
      for (const piece of graphemes(chunk)) cluster(piece);
    }
    i = end;
  }

  // An escape after the last glyph has none to ride with but that one.
  if (carried !== '' && last >= 0) {
    glyphs[last] = internCluster(within,
      glyphText(within, glyphs[last] as number) + carried,
      glyphOverhang(within, glyphs[last] as number));
  }
  return column;
};

/** One row back as text, in the fewest style changes, ending unstyled. */
export const rowText = (grid: CellGrid, y: number): string => {
  const { glyphs, styles, width, pool: within } = grid;
  const base = y * width;
  let out = '';
  let style = 0;
  for (let x = 0; x < width; x++) {
    const glyph = glyphs[base + x] as number;
    if (glyph === CONTINUATION) continue;
    const want = styles[base + x] as number;
    if (want !== style && !(glyph === SPACE && within.blank[style] === want)) {
      out += transition(within, style, want);
      style = want;
    }
    out += glyphText(within, glyph);
  }
  return out + transition(within, style, 0);
};

/** Every row as text. */
export const gridRows = (grid: CellGrid): string[] => (
  Array.from({ length: grid.height }, (_, y) => rowText(grid, y))
);

/**
 * Widgets that move by themselves: a picture or an animation, big letters with
 * an effect, and somebody talking.
 *
 * @module
 * @since 1.15.1
 */

import { figlet } from '../../ascii/render.js';
import { adaptiveFg, colorLevel } from '../../colors/internal.js';
import { decodeGIF, type GIFImage } from '../../images/gif.js';
import type { PixelGrid } from '../../images/index.js';
import { decodeJPEG } from '../../images/jpeg.js';
import { cellSize, mosaicMode, mosaicRows, type MosaicMode } from '../../images/mosaic.js';
import { decodePNG } from '../../images/png.js';
import type { KeyEvent } from '../../input/index.js';
import { nodeReadBytes } from '../../utils/files.js';
import { codedError, hexToRgb, isHexColor, sliceAnsi, stripAnsi, visibleLen, wrapAnsi } from '../../utils/helpers.js';
import type { NodeGestureEvent, NodeSpec } from '../component.js';
import { reportChange, wake, wired, type Widget, type WidgetOptions } from '../widget.js';
import { byName, cursorPart, exactly, finite, highlight, idOf, part, plainKey, whole } from './shared.js';

/** Call `tick` with the seconds gone by, for as long as the node is in the tree. */
const whileShown = (spec: NodeSpec, fps: number, now: () => number, tick: (seconds: number) => boolean): void => {
  spec.onMount = () => {
    let last = now();
    const timer = setInterval(() => {
      const at = now();
      const passed = Math.max(0, at - last) / 1000;
      last = at;
      if (tick(passed)) wake(spec);
    }, 1000 / fps);
    (timer as unknown as { unref?: () => void }).unref?.();
    return () => clearInterval(timer);
  };
};
const clockOf = (now: unknown): (() => number) => (
  typeof now === 'function' ? now as () => number : () => performance.now()
);

// ── image ────────────────────────────────────────────────────────────────

/** A picture of an animation of your own. @since 1.15.1 */
export interface ImageFrame {
  pixels: PixelGrid;
  /** How long to show it, in milliseconds. Default 100. */
  delay?: number;
}

/**
 * Where a picture comes from: the path or the bytes of a PNG, a JPEG or a GIF,
 * a grid of pixels, or several of them.
 *
 * @since 1.15.1
 */
export type ImageSource = string | Uint8Array | PixelGrid | readonly ImageFrame[] | GIFImage;

/** @since 1.15.1 */
export interface ImageWidgetOptions extends WidgetOptions<number> {
  source: ImageSource;
  /** How it is drawn. Default `'fine'`. */
  mode?: MosaicMode;
  /** All of it, enough to fill the box, or pulled to fit it. Default `'contain'`. */
  fit?: 'contain' | 'cover' | 'stretch';
  /** What shows through where it is transparent, as `#rrggbb`. Default black. */
  background?: string;
  /** Times as fast. Default 1. */
  speed?: number;
  /** Start still. Default `false`. */
  paused?: boolean;
  /** Start again at the end. Default what the file says, and yes for the rest. */
  loop?: boolean;
  /** Called at the end, when it does not start again. */
  onEnd?: () => void;
  /** Read a file. Default `node:fs`. */
  readFile?: (path: string) => Uint8Array;
  /** The clock, in milliseconds. Default `performance.now`. */
  now?: () => number;
}

/** Its value is the frame on show, from 0. @since 1.15.1 */
export interface ImageWidget extends Widget<number> {
  readonly frames: number;
  /** The size of the picture itself, in pixels. */
  readonly size: { readonly width: number; readonly height: number };
  readonly paused: boolean;
  /** Stop, or go on. Default the other of the two. */
  pause(paused?: boolean): void;
  /** Go to a frame. Past the last is the first. */
  seek(frame: number): void;
  setSource(source: ImageSource): void;
}

interface Picture {
  width: number;
  height: number;
  loop: boolean;
  frames: { delay: number; rgba: () => Uint8Array }[];
}

/** A grid as red, green, blue and alpha, row by row. */
const flatten = (pixels: PixelGrid, width: number): Uint8Array => {
  const out = new Uint8Array(width * pixels.length * 4);
  pixels.forEach((row, y) => {
    row.forEach((pixel, x) => {
      if (pixel === null || pixel === undefined) return;
      out.set([pixel.r, pixel.g, pixel.b, 'a' in pixel ? Math.round(pixel.a * 255) : 255], (y * width + x) * 4);
    });
  });
  return out;
};
const widthOf = (grid: PixelGrid | undefined): number => Math.max(0, ...(grid ?? []).map((row) => row.length));

const open = (source: ImageSource, read: (path: string) => Uint8Array): Picture => {
  if (typeof source === 'string') return open(read(source), read);
  if (source instanceof Uint8Array) {
    if (source[0] === 0x47) return open(decodeGIF(source), read);
    if (source[0] === 0x89) return open(decodePNG(source).pixels, read);
    if (source[0] === 0xff) return open(decodeJPEG(source).pixels, read);
    throw codedError('ANSIMAX_IMAGE_FORMAT', 'ANSIMAX_IMAGE_FORMAT: it is not a PNG, a JPEG or a GIF', 'range');
  }
  if (source !== null && typeof source === 'object' && 'frames' in source) {
    const { width, height, frames, loops } = source;
    return { width, height, loop: loops !== 1, frames: frames.map((f) => ({ delay: f.delay, rgba: () => f.rgba })) };
  }
  if (!Array.isArray(source)) {
    throw codedError('ANSIMAX_IMAGE_SOURCE', 'ANSIMAX_IMAGE_SOURCE: give a path, the bytes of a file, or pixels');
  }
  const many = (source.length > 0 && !Array.isArray(source[0]) ? source : [{ pixels: source }]) as readonly ImageFrame[];
  const width = Math.max(...many.map((f) => widthOf(f.pixels)));
  const height = Math.max(...many.map((f) => f.pixels.length));
  return {
    width,
    height,
    loop: true,
    frames: many.map((frame) => {
      let flat: Uint8Array | null = null;
      return {
        delay: Math.max(1, finite(frame.delay, 100)),
        rgba: () => {
          if (flat === null) {
            flat = new Uint8Array(width * height * 4);
            flat.set(flatten(frame.pixels, width));
          }
          return flat;
        },
      };
    }),
  };
};

/** Which pixels of a line make up each of the drawn ones, and how much of each. */
interface Spans {
  /** The first and the one after the last, for each drawn. */
  from: Int32Array;
  to: Int32Array;
  /** How much of each: those of `i` begin at `share[i]` of `shares`. */
  share: Int32Array;
  shares: Float64Array;
}
const spans = (start: number, length: number, count: number, size: number): Spans => {
  const from = new Int32Array(count);
  const to = new Int32Array(count);
  const share = new Int32Array(count);
  const shares: number[] = [];
  for (let i = 0; i < count; i++) {
    const a = start + (i * length) / count;
    const b = start + ((i + 1) * length) / count;
    from[i] = Math.min(size - 1, Math.floor(a));
    share[i] = shares.length;
    let p = from[i] as number;
    for (; p < size && p < b - 1e-9; p++) shares.push(Math.min(b, p + 1) - Math.max(a, p));
    to[i] = p;
  }
  return { from, to, share, shares: Float64Array.from(shares) };
};

/**
 * A picture at another size, each pixel the mean of those it stands for.
 *
 * Across first and then down. The mean of a rectangle is the mean of the means
 * of its rows, so the two give what one pass over every pixel of every rectangle
 * would, and each source pixel is read once instead of once for each of the
 * rows drawn that touch it.
 */
const resample = (
  rgba: Uint8Array, width: number, height: number, area: readonly [number, number, number, number],
  w: number, h: number, paper: { r: number; g: number; b: number },
): Uint32Array => {
  const [x0, y0, sw, sh] = area;
  const xs = spans(x0, sw, w, width);
  const ys = spans(y0, sh, h, height);
  const data = new Uint32Array(w * h);
  // One source row, folded across: red, green, blue and how much there is.
  const line = new Float64Array(w * 4);
  const sums = new Float64Array(w * 4);
  let folded = -1;
  const all = (sw / w) * (sh / h);
  for (let y = 0; y < h; y++) {
    sums.fill(0);
    for (let sy = ys.from[y] as number; sy < (ys.to[y] as number); sy++) {
      if (sy !== folded) {
        folded = sy;
        for (let x = 0; x < w; x++) {
          let r = 0;
          let g = 0;
          let b = 0;
          let seen = 0;
          let k = xs.share[x] as number;
          const end = (sy * width + (xs.to[x] as number)) * 4;
          for (let at = (sy * width + (xs.from[x] as number)) * 4; at < end; at += 4) {
            const much = (xs.shares[k++] as number) * (rgba[at + 3] as number);
            r += (rgba[at] as number) * much;
            g += (rgba[at + 1] as number) * much;
            b += (rgba[at + 2] as number) * much;
            seen += much;
          }
          line[x * 4] = r / 255;
          line[x * 4 + 1] = g / 255;
          line[x * 4 + 2] = b / 255;
          line[x * 4 + 3] = seen / 255;
        }
      }
      const tall = ys.shares[(ys.share[y] as number) + sy - (ys.from[y] as number)] as number;
      for (let i = 0; i < sums.length; i++) sums[i] = (sums[i] as number) + (line[i] as number) * tall;
    }
    for (let x = 0; x < w; x++) {
      const under = all - (sums[x * 4 + 3] as number);
      data[y * w + x] = (Math.round(((sums[x * 4] as number) + paper.r * under) / all) << 16)
        | (Math.round(((sums[x * 4 + 1] as number) + paper.g * under) / all) << 8)
        | Math.round(((sums[x * 4 + 2] as number) + paper.b * under) / all);
    }
  }
  return data;
};

/**
 * A picture, or one that moves, as big as there is room for.
 *
 * Each pixel drawn is the mean of all those it stands for, weighed by how much
 * of them it covers, so a photograph made this small is smooth instead of
 * sparkling. A frame is worked out the first time it is shown and kept while the
 * size is the same. One with several frames plays while it is on screen; `Space`
 * stops it, and `←` and `→` go one at a time.
 *
 * @example
 * ```js
 * import { createApp, createImage } from 'ansimax';
 *
 * const cat = createImage({ source: 'cat.gif', mode: 'fine' });
 * await createApp({ root: cat.spec }).done;
 * ```
 *
 * @throws {RangeError} `ANSIMAX_IMAGE_FORMAT` — a file of another kind.
 * @throws {TypeError} `ANSIMAX_IMAGE_SOURCE` — nothing that can be a picture.
 * @since 1.15.1
 */
export const createImage = (options: ImageWidgetOptions): ImageWidget => {
  const read = typeof options?.readFile === 'function' ? options.readFile : nodeReadBytes;
  const mode = mosaicMode(options?.mode ?? 'fine');
  const [across, down] = cellSize(mode);
  const paper = typeof options?.background === 'string' && isHexColor(options.background) ? hexToRgb(options.background) : { r: 0, g: 0, b: 0 };
  const speed = Math.max(0, finite(options?.speed, 1));

  let picture: Picture = { width: 0, height: 0, loop: true, frames: [] };
  let paused = options?.paused === true;
  let at = 0;
  let shown = 0;
  let over = false;
  let kept = new Map<number, string[]>();
  let keptFor = '';

  const to = (frame: number): boolean => {
    const count = Math.max(1, picture.frames.length);
    const was = at;
    at = ((whole(frame, 0) % count) + count) % count;
    shown = 0;
    over = false;
    return reportChange(was, at, options?.onChange);
  };
  const setSource = (source: ImageSource): void => {
    picture = open(source, read);
    kept = new Map();
    at = 0;
    shown = 0;
    over = false;
    spec.focusable = picture.frames.length > 1;
  };

  const draw = (columns: number, rows: number): string[] => {
    const { width, height, frames } = picture;
    if (width === 0 || height === 0 || columns <= 0 || rows <= 0) return [];
    const [W, H] = [columns * across, rows * down];
    let [w, h] = [W, H];
    let [x0, y0, sw, sh] = [0, 0, width, height];
    if (options?.fit === 'cover') {
      const scale = Math.max(W / width, H / height);
      [sw, sh] = [W / scale, H / scale];
      [x0, y0] = [(width - sw) / 2, (height - sh) / 2];
    } else if (options?.fit !== 'stretch') {
      const scale = Math.min(W / width, H / height);
      // Whole cells, so that no edge is shared with what is around it.
      w = Math.min(W, Math.max(1, Math.round((width * scale) / across)) * across);
      h = Math.min(H, Math.max(1, Math.round((height * scale) / down)) * down);
    }
    const rgba = (frames[at] as Picture['frames'][number]).rgba();
    const data = resample(rgba, width, height, [x0, y0, sw, sh], w, h, paper);
    const left = ' '.repeat(Math.floor((columns - w / across) / 2));
    const above = new Array<string>(Math.floor((rows - h / down) / 2)).fill('');
    return [...above, ...mosaicRows({ width: w, height: h, data }, mode).map((line) => left + line)];
  };

  const spec: NodeSpec = {
    ...idOf(options),
    width: '1fr',
    height: '1fr',
    view: (ctx) => {
      const key = `${ctx.width}x${ctx.height}x${colorLevel()}`;
      if (key !== keptFor) {
        kept = new Map();
        keptFor = key;
      }
      let rows = kept.get(at);
      if (rows === undefined) {
        rows = draw(ctx.width, ctx.height);
        // A film is not kept whole.
        if (kept.size > 240) kept.clear();
        kept.set(at, rows);
      }
      return rows;
    },
    onClick: () => {
      if (picture.frames.length < 2) return false;
      paused = !paused;
      return true;
    },
  };
  setSource(options?.source);

  whileShown(spec, 60, clockOf(options?.now), (seconds) => {
    if (paused || over || picture.frames.length < 2) return false;
    shown += seconds * 1000 * speed;
    const was = at;
    // After a long sleep, go on from here instead of catching up.
    if (shown > 5000) shown = 0;
    for (;;) {
      const { delay } = picture.frames[at] as { delay: number };
      if (shown < delay) break;
      if (at === picture.frames.length - 1 && !(options?.loop ?? picture.loop)) {
        over = true;
        if (typeof options?.onEnd === 'function') options.onEnd();
        break;
      }
      shown -= delay;
      at = (at + 1) % picture.frames.length;
    }
    return reportChange(was, at, options?.onChange);
  });

  const pause = (next?: boolean): void => {
    paused = typeof next === 'boolean' ? next : !paused;
  };
  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): number {
      return at;
    },
    get frames(): number {
      return picture.frames.length;
    },
    get size(): { width: number; height: number } {
      return { width: picture.width, height: picture.height };
    },
    get paused(): boolean {
      return paused;
    },
    pause,
    seek(frame: number): void {
      to(frame);
    },
    setSource,
    handleKey: (event: KeyEvent) => {
      if (!plainKey(event) || picture.frames.length < 2) return false;
      if (event.name === 'space') pause();
      else if (event.name === 'left' || event.name === 'right') {
        paused = true;
        to(at + (event.name === 'left' ? -1 : 1));
      } else return false;
      return true;
    },
    reset(): void {
      to(0);
      paused = options?.paused === true;
    },
  }, 'image', options);
};

// ── banner ───────────────────────────────────────────────────────────────

/** @since 1.15.1 */
export type BannerEffect = 'flow' | 'shine' | 'wave' | 'decode' | 'glitch' | 'fire' | 'rain' | 'type' | 'none';

/** @since 1.15.1 */
export interface BannerWidgetOptions {
  text: string;
  /**
   * What moves. Default `'flow'`.
   *
   * - `flow` — the colours go across
   * - `shine` — a light passes over it
   * - `wave` — the letters go up and down
   * - `decode` — noise that settles into words
   * - `glitch` — a signal with interference
   * - `fire` — flames that rise from it
   * - `rain` — letters that fall into place
   * - `type` — one letter after another
   */
  effect?: BannerEffect;
  /** `'big'`, `'small'`, or one given to `registerFont`. Default `'big'`. */
  font?: string;
  /** Rows of a drawing of your own, in place of `text` in a font. */
  art?: string | readonly string[];
  /** The colours it goes through. */
  colors?: readonly string[];
  /** Times as fast. Default 1. */
  speed?: number;
  align?: 'left' | 'center' | 'right';
  id?: string;
  classes?: readonly string[];
  /** The clock, in milliseconds. Default `performance.now`. */
  now?: () => number;
}

/** @since 1.15.1 */
export interface BannerWidget {
  readonly spec: NodeSpec;
  /** The seconds gone by. */
  readonly value: number;
  readonly effect: BannerEffect;
  readonly paused: boolean;
  setText(text: string): void;
  /** Change what moves, from the start. */
  setEffect(effect: BannerEffect): void;
  pause(paused?: boolean): void;
  /** Move time on by hand, in seconds. */
  advance(seconds: number): void;
  reset(): void;
}

/** The same number for the same place, from 0 to 1, with no pattern in it. */
const noise = (x: number, y: number): number => {
  let h = (Math.floor(x) * 374761393 + Math.floor(y) * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const STATIC = '█▓▒░#%&@$*+=?!<>/\\';
const mix3 = (a: readonly number[], b: readonly number[], t: number): number[] => (
  a.map((v, i) => v + ((b[i] as number) - v) * t)
);

/** What to draw in one cell: a character and its colour. */
type Inked = readonly [char: string, color: readonly number[]];

/**
 * Big letters, or a drawing made of characters, that move.
 *
 * Each effect is a rule for what a cell looks like at a moment, worked out from
 * the time alone. So it can be stopped, moved by hand and filmed, and two of
 * them at the same time look the same.
 *
 * @example
 * ```js
 * import { createApp, createBanner } from 'ansimax';
 *
 * const title = createBanner({ text: 'hello', effect: 'fire' });
 * await createApp({ root: title.spec }).done;
 * ```
 *
 * @since 1.15.1
 */
export const createBanner = (options: BannerWidgetOptions): BannerWidget => {
  const speed = Math.max(0, finite(options?.speed, 1));
  const given = (options?.colors ?? []).filter((c) => isHexColor(c));
  const paletteFor = (effect: BannerEffect): number[][] => {
    const chosen = given.length > 0 ? given
      : effect === 'fire' ? ['#fff3b0', '#ffb52e', '#ff5a1f', '#8a1c12']
        : effect === 'rain' || effect === 'decode' ? ['#50fa7b', '#8be9fd']
          : ['#ff79c6', '#bd93f9', '#8be9fd', '#50fa7b'];
    return chosen.map((c) => {
      const { r, g, b } = hexToRgb(c);
      return [r, g, b];
    });
  };
  let effect: BannerEffect = options?.effect ?? 'flow';
  let palette = paletteFor(effect);
  let time = 0;
  let paused = false;
  let art: string[][] = [];
  let wide = 0;

  const setText = (text: string): void => {
    const { art: drawing } = options ?? {};
    const rows = typeof drawing === 'string' ? drawing.split('\n')
      : Array.isArray(drawing) ? drawing as readonly string[]
        : String(text ?? '') === '' ? [] : figlet(String(text), { font: options?.font ?? 'big' }).split('\n');
    art = rows.map((row) => [...row]);
    wide = Math.max(0, ...art.map((row) => row.length));
    spec.height = tallOf();
  };
  // Letters that go up and down, or have flames on them, need rows to do it in.
  const room = (): number => (effect === 'wave' ? 1 : effect === 'fire' ? 3 : 0);
  const tallOf = (): number => art.length + room() * (effect === 'wave' ? 2 : 1);

  /** Along the colours and back to the first. */
  const around = (t: number): number[] => {
    const at = (t - Math.floor(t)) * palette.length;
    const i = Math.floor(at) % palette.length;
    return mix3(palette[i] as number[], palette[(i + 1) % palette.length] as number[], at - Math.floor(at));
  };
  /** Along the colours, and stopping at the last. */
  const along = (t: number): number[] => {
    const at = Math.min(0.9999, Math.max(0, t)) * (palette.length - 1);
    const i = Math.floor(at);
    return mix3(palette[i] as number[], (palette[i + 1] ?? palette[i]) as number[], at - i);
  };
  const inkAt = (x: number, y: number): string => {
    const char = art[y]?.[x];
    return char === undefined ? ' ' : char;
  };

  const effects: Record<BannerEffect, (x: number, y: number) => Inked> = {
    none: (x, y) => [inkAt(x, y), along(x / Math.max(1, wide - 1))],
    flow: (x, y) => [inkAt(x, y), around(x / Math.max(24, wide) + y * 0.02 - time * 0.35)],
    shine: (x, y) => {
      // Slanted, and off the drawing for a while between one pass and the next.
      const span = wide + 24;
      const near = Math.abs(((time * 34) % (span * 1.4)) - 8 - (x + y * 1.5));
      return [inkAt(x, y), mix3(along(x / Math.max(1, wide - 1)), [255, 255, 255], Math.max(0, 1 - near / 6))];
    },
    wave: (x, y) => {
      const lift = Math.round(Math.sin(x * 0.16 - time * 4) * 1.2);
      return [inkAt(x, y - 1 - Math.max(-1, Math.min(1, lift))), around(x / Math.max(24, wide) - time * 0.25)];
    },
    decode: (x, y) => {
      const char = inkAt(x, y);
      const color = along(x / Math.max(1, wide - 1));
      if (char === ' ') return [' ', color];
      const settles = 0.3 + noise(x * 3, y + 9) * 0.9 + (x / Math.max(1, wide)) * 1.2;
      const now = time % 5;
      if (now >= settles) return [char, mix3([255, 255, 255], color, Math.min(1, (now - settles) * 3))];
      return [STATIC[Math.floor(noise(x + Math.floor(time * 18) * 31, y) * STATIC.length)] as string, mix3(color, [0, 0, 0], 0.5)];
    },
    glitch: (x, y) => {
      const beat = Math.floor(time * 12);
      const torn = noise(beat >> 2, 3) > 0.45;
      const shift = torn && noise(beat, y) > 0.55 ? Math.round((noise(beat, y + 50) - 0.5) * 10) : 0;
      const char = inkAt(x - shift, y);
      if (char === ' ') {
        // The red and the blue come apart from the rest.
        if (torn && inkAt(x - shift - 1, y) !== ' ') return ['▌', [255, 40, 90]];
        if (torn && inkAt(x - shift + 1, y) !== ' ') return ['▐', [40, 220, 255]];
        return [' ', [0, 0, 0]];
      }
      if (torn && noise(x + beat * 7, y) > 0.93) return [STATIC[beat % STATIC.length] as string, [255, 255, 255]];
      return [char, along(x / Math.max(1, wide - 1))];
    },
    fire: (x, y) => {
      const row = y - 3;
      const char = inkAt(x, row);
      if (char !== ' ') return [char, along((art.length - 1 - row) / Math.max(2, art.length) * 0.55 + noise(x + Math.floor(time * 10), row) * 0.18)];
      // How far under this cell the letters begin: flames thin out over that.
      let under = 1;
      while (under <= 4 && inkAt(x, row + under) === ' ') under++;
      if (under > 4) return [' ', [0, 0, 0]];
      const rises = noise(x + 0.5 * Math.sin(time * 5 + row), Math.floor(row + time * 9));
      const heat = 1.15 - under * 0.27 - rises * 0.75;
      return heat <= 0 ? [' ', [0, 0, 0]]
        : [heat > 0.55 ? '▓' : heat > 0.3 ? '▒' : '░', along(1 - heat)];
    },
    rain: (x, y) => {
      const now = time % 6;
      const lands = noise(x, 77) * 1.6 + 0.4;
      const head = (now - lands) * 9;
      const char = inkAt(x, y);
      const color = along(x / Math.max(1, wide - 1));
      if (head >= art.length) return [char, color];
      if (y > head) return [' ', color];
      return y > head - 1 ? [STATIC[Math.floor(noise(x, Math.floor(time * 14) + y) * STATIC.length)] as string, [235, 255, 240]] : [char, color];
    },
    type: (x, y) => {
      const now = time % (wide / 26 + 3);
      const caret = Math.floor(now * 26);
      const color = along(x / Math.max(1, wide - 1));
      if (x < caret) return [inkAt(x, y), color];
      return [x === caret && Math.floor(time * 3) % 2 === 0 ? '▌' : ' ', color];
    },
  };

  const spec: NodeSpec = {
    ...idOf(options),
    type: 'banner',
    ...(Array.isArray(options?.classes) ? { classes: options.classes } : {}),
    width: '1fr',
    view: (ctx) => {
      const left = options?.align === 'left' ? 0
        : options?.align === 'right' ? Math.max(0, ctx.width - wide)
          : Math.max(0, Math.floor((ctx.width - wide) / 2));
      const colours = colorLevel() !== 0;
      const cell = effects[effect];
      return Array.from({ length: Math.min(tallOf(), Math.max(1, ctx.height)) }, (_, y) => {
        let row = ' '.repeat(left);
        let last = '';
        for (let x = 0; x < Math.min(wide, ctx.width - left); x++) {
          const [char, [r, g, b]] = cell(x, y) as [string, [number, number, number]];
          const ink = colours && char !== ' ' ? adaptiveFg(Math.round(r), Math.round(g), Math.round(b)) : last;
          if (ink !== last) row += ink;
          last = ink;
          row += char;
        }
        return last === '' ? row : `${row}\x1b[39m`;
      });
    },
  };
  setText(options?.text);

  const advance = (seconds: number): void => {
    if (Number.isFinite(seconds) && seconds > 0) time += seconds * speed;
  };
  whileShown(spec, 24, clockOf(options?.now), (seconds) => {
    if (paused || effect === 'none') return false;
    advance(Math.min(0.2, seconds));
    return true;
  });
  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): number {
      return time;
    },
    get effect(): BannerEffect {
      return effect;
    },
    get paused(): boolean {
      return paused;
    },
    setText,
    setEffect(next: BannerEffect): void {
      if (typeof effects[next] !== 'function') return;
      effect = next;
      palette = paletteFor(next);
      time = 0;
      spec.height = tallOf();
    },
    pause(next?: boolean): void {
      paused = typeof next === 'boolean' ? next : !paused;
    },
    advance,
    handleKey: () => false,
    reset(): void {
      time = 0;
      paused = false;
    },
  });
};

// ── dialogue ─────────────────────────────────────────────────────────────

/** Something to answer. @since 1.15.1 */
export interface DialogueChoice {
  label: string;
  /** The `id` of the line to go to. Default the next one. */
  goto?: string;
}

/** One thing somebody says. @since 1.15.1 */
export interface DialogueLine {
  text: string;
  /** Who says it. */
  name?: string;
  /** For `goto`, and to tell lines apart. */
  id?: string;
  /** Shown beside the words while this is being said: a {@link createImage}, say. */
  portrait?: NodeSpec;
  /** Answers to choose from when it has been said. */
  choices?: readonly DialogueChoice[];
  /** Where to go after it: the `id` of a line, or `null` for the end. */
  goto?: string | null;
}

/** @since 1.15.1 */
export interface DialogueOptions extends WidgetOptions<number> {
  lines: readonly DialogueLine[];
  /** Letters a second. 0 says it all at once. Default 40. */
  speed?: number;
  /** Go on by itself this many milliseconds after a line without answers. */
  auto?: number;
  /** Columns for the portrait. Default 18. */
  portraitWidth?: number;
  /** Called with the answer, and the line it was to. */
  onChoice?: (choice: DialogueChoice, line: DialogueLine) => void;
  /** Called after the last line. */
  onEnd?: () => void;
  /** The clock, in milliseconds. Default `performance.now`. */
  now?: () => number;
}

/** Its value is the line being said, from 0. @since 1.15.1 */
export interface Dialogue extends Widget<number> {
  readonly line: DialogueLine | null;
  /** True once every letter of the line is out. */
  readonly said: boolean;
  /** True after the last line. */
  readonly ended: boolean;
  /** Finish the line, or go to the next. With answers, take the chosen one. */
  next(): void;
  /** Go to a line, by its number or its `id`. */
  jump(to: number | string): void;
  setLines(lines: readonly DialogueLine[]): void;
  /** Move time on by hand, in seconds. */
  advance(seconds: number): void;
}

// A breath after what ends a sentence, and half after what only joins two.
const pauseAfter = (char: string): number => (/[.!?…。！？]/.test(char) ? 9 : /[,;:、，]/.test(char) ? 4 : 0);

/**
 * Somebody talking, one line at a time, with answers to choose from.
 *
 * The words come out a letter at a time and stop for breath where they are
 * punctuated. `Enter`, `Space` or a click finishes the line and then goes on;
 * the arrows choose an answer. An answer or a line can `goto` any other, which
 * is all it takes for a story with branches.
 *
 * Words are folded before they are said, so none starts on one row and jumps to
 * the next.
 *
 * @example
 * ```js
 * import { createDialogue } from 'ansimax';
 *
 * const talk = createDialogue({
 *   speed: 0,
 *   lines: [
 *     { name: 'Kaede', text: 'You came.', choices: [{ label: 'Of course.' }, { label: 'By accident.', goto: 'end' }] },
 *     { name: 'Kaede', text: 'Then we begin.' },
 *     { id: 'end', name: 'Kaede', text: 'Go home.' },
 *   ],
 * });
 * talk.next();
 * console.log(talk.line.text);   // Then we begin.
 * ```
 *
 * @since 1.15.1
 */
export const createDialogue = (options: DialogueOptions): Dialogue => {
  const speed = Math.max(0, finite(options?.speed, 40));
  const auto = finite(options?.auto, -1);
  const portraitWidth = Math.max(1, whole(options?.portraitWidth, 18));
  let lines: readonly DialogueLine[] = [];
  let at = 0;
  let out = 0;
  let waited = 0;
  let chosen = 0;
  let ended = false;
  let long = 0;
  /** After how many beats each letter is out. */
  let beats: number[] = [];

  const line = (): DialogueLine | null => lines[at] ?? null;
  const answers = (): readonly DialogueChoice[] => line()?.choices ?? [];
  const said = (): boolean => speed === 0 || out >= long;
  const start = (index: number): void => {
    at = index;
    out = 0;
    waited = 0;
    chosen = 0;
    ended = lines.length === 0;
    let beat = 0;
    beats = [...stripAnsi(line()?.text ?? '')].map((char) => {
      const when = beat + 1;
      beat = when + pauseAfter(char);
      return when;
    });
    long = beats.at(-1) ?? 0;
  };
  const go = (index: number): void => {
    const was = at;
    start(index);
    reportChange(was, at, options?.onChange);
  };
  const find = (id: string): number => lines.findIndex((l) => l.id === id);
  const leave = (to: string | null | undefined): void => {
    const index = to === null ? -1 : to === undefined ? at + 1 : find(to);
    if (index >= 0 && index < lines.length) go(index);
    else {
      ended = true;
      if (typeof options?.onEnd === 'function') options.onEnd();
    }
  };
  const next = (): void => {
    const current = line();
    if (ended || current === null) return;
    if (!said()) {
      out = long;
      return;
    }
    const choice = answers()[chosen];
    if (choice === undefined) {
      leave(current.goto);
      return;
    }
    if (typeof options?.onChoice === 'function') options.onChoice(choice, current);
    // The answer says where to go, and if it does not the line may.
    leave(choice.goto ?? current.goto);
  };
  const choose = (index: number): boolean => {
    const count = answers().length;
    if (count === 0 || !said() || ended) return false;
    chosen = (index + count) % count;
    return true;
  };
  const advance = (seconds: number): boolean => {
    if (ended || line() === null || !Number.isFinite(seconds) || seconds <= 0) return false;
    if (!said()) {
      out += seconds * speed;
      return true;
    }
    if (auto < 0 || answers().length > 0) return false;
    waited += seconds * 1000;
    if (waited < auto) return false;
    next();
    return true;
  };

  const words: NodeSpec = {
    width: '1fr',
    height: '1fr',
    view: (ctx) => {
      const current = line();
      if (current === null) return '';
      const rows: string[] = [];
      if (typeof current.name === 'string' && current.name !== '') {
        rows.push(part(ctx, 'speaker', ` ${current.name} `, (t) => highlight(t, true)), '');
      }
      let left = said() ? Infinity : beats.filter((beat) => beat <= out).length;
      for (const row of wrapAnsi(current.text, Math.max(1, ctx.width))) {
        const length = visibleLen(row);
        rows.push(left >= length ? row : sliceAnsi(row, 0, left));
        // The space the row was folded at counts as said.
        left = Math.max(0, left - length - 1);
      }
      if (!said()) return rows;
      if (answers().length > 0) {
        rows.push('');
        answers().forEach((answer, i) => {
          const text = exactly(`${i === chosen ? '❯' : ' '} ${answer.label}`, ctx.width);
          rows.push(i === chosen ? cursorPart({ ...ctx, focused: true }, text) : text);
        });
      } else if (!ended) {
        const mark = part(ctx, 'speaker-next', '▼');
        const rest = Math.max(0, ctx.height - rows.length - 1);
        rows.push(...new Array<string>(rest).fill(''), `${' '.repeat(Math.max(0, ctx.width - 1))}${mark}`);
      }
      return rows;
    },
    onClick: (event: NodeGestureEvent) => {
      const current = line();
      if (current !== null && said() && answers().length > 0) {
        // Under the name, the words and a blank row.
        const above = (typeof current.name === 'string' && current.name !== '' ? 2 : 0) + wrapped + 1;
        if (answers()[event.localY - above] === undefined) return true;
        chosen = event.localY - above;
      }
      next();
      return true;
    },
    onLayout: ({ width }) => {
      wrapped = wrapAnsi(line()?.text ?? '', Math.max(1, width)).length;
    },
  };
  let wrapped = 0;
  const spec: NodeSpec = {
    ...idOf(options),
    focusable: true,
    width: '1fr',
    height: 8,
    layout: 'columns',
    gap: 2,
    get children(): NodeSpec[] {
      const portrait = line()?.portrait;
      return portrait === undefined ? [words] : [{ width: portraitWidth, height: '1fr', children: [portrait] }, words];
    },
  };
  whileShown(spec, 30, clockOf(options?.now), (seconds) => advance(Math.min(0.2, seconds)));

  const setLines = (next: readonly DialogueLine[]): void => {
    lines = Array.isArray(next) ? next : [];
    start(0);
  };
  setLines(options?.lines);
  const onward = (): boolean => {
    const was = ended;
    next();
    return !was;
  };
  const moves: Record<string, () => boolean> = {
    up: () => choose(chosen - 1),
    down: () => choose(chosen + 1),
    return: onward,
    space: onward,
  };
  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): number {
      return at;
    },
    get line(): DialogueLine | null {
      return ended ? null : line();
    },
    get said(): boolean {
      return said();
    },
    get ended(): boolean {
      return ended;
    },
    next,
    jump(to: number | string): void {
      const index = typeof to === 'string' ? find(to) : whole(to, -1);
      if (index >= 0 && index < lines.length) go(index);
    },
    setLines,
    advance(seconds: number): void {
      advance(seconds);
    },
    handleKey: byName(moves),
    reset(): void {
      go(0);
    },
  }, 'dialogue', options);
};

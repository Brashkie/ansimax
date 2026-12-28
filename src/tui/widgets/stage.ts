/**
 * Pixels that move: a surface to draw on, as many times a second as it takes.
 *
 * A character cell is about twice as tall as it is wide, so `▀` with one colour
 * above and another below is two square pixels. Everything here follows from
 * that. An 80 by 24 terminal is a screen of 80 by 48.
 *
 * @module
 * @since 1.15.0
 */

import { adaptiveBg, adaptiveFg, colorLevel } from '../../colors/internal.js';
import type { KeyEvent } from '../../input/index.js';
import type { NodeSpec } from '../component.js';
import { wake, wired, type Widget, type WidgetOptions } from '../widget.js';
import { whole } from './shared.js';

/** The pixels, and what draws on them. Colours are numbers: `0xff8800`. @since 1.15.0 */
export interface Pixels {
  readonly width: number;
  readonly height: number;
  /** One colour after another, row by row, for what the rest is too slow for. */
  readonly data: Uint32Array;
  /** Paint everything. */
  clear(color?: number): void;
  /** One pixel. Outside is allowed and does nothing. `alpha` mixes it in, from 0 to 1. */
  set(x: number, y: number, color: number, alpha?: number): void;
  get(x: number, y: number): number;
  rect(x: number, y: number, width: number, height: number, color: number, alpha?: number): void;
  /** A filled circle with soft edges. */
  disc(x: number, y: number, radius: number, color: number, alpha?: number): void;
  line(x0: number, y0: number, x1: number, y1: number, color: number, alpha?: number): void;
  /**
   * A drawing made of rows of characters, each looked up in `palette`. What the
   * palette does not have is transparent.
   */
  sprite(rows: readonly string[], x: number, y: number, palette: Readonly<Record<string, number>>, flip?: boolean): void;
}

/** @since 1.15.0 */
export interface StageOptions extends WidgetOptions<number> {
  /** Draw a frame. `time` and `step` are in seconds: since the start, and since the last. */
  draw: (pixels: Pixels, time: number, step: number) => void;
  /** Pixels across and down. Default as many as its box holds. */
  width?: number;
  height?: number;
  /** Frames a second, up to 60. Default 30. */
  fps?: number;
  /** A key pressed while it has focus. Return `false` to let it go on to others. */
  onKey?: (key: string, event: KeyEvent) => boolean | undefined;
  /** Start still. Default `false`. */
  paused?: boolean;
  /** The clock, in milliseconds. Default `performance.now`. */
  now?: () => number;
}

/** Its value is the time in seconds. @since 1.15.0 */
export interface PixelStage extends Widget<number> {
  readonly pixels: Pixels;
  readonly paused: boolean;
  /** Stop time, or let it go on. Default the other of the two. */
  pause(paused?: boolean): void;
  /** Move time on by hand, in seconds, whether it is paused or not. */
  advance(seconds: number): void;
}

/** `under` with `over` on it, `alpha` of the way. */
const blend = (under: number, over: number, alpha: number): number => {
  if (alpha <= 0) return under;
  const a = Math.round(alpha * 256);
  // Red and blue at once, with a byte between them for what they carry.
  const rb = under & 0xff00ff;
  const g = under & 0x00ff00;
  return (((rb + ((((over & 0xff00ff) - rb) * a) >> 8)) & 0xff00ff)
    | ((g + ((((over & 0x00ff00) - g) * a) >> 8)) & 0x00ff00)) >>> 0;
};

const createPixels = (width: number, height: number): Pixels => {
  const data = new Uint32Array(width * height);
  const set = (x: number, y: number, color: number, alpha = 1): void => {
    const px = Math.floor(x);
    const py = Math.floor(y);
    if (px < 0 || py < 0 || px >= width || py >= height) return;
    const at = py * width + px;
    data[at] = alpha >= 1 ? color : blend(data[at] as number, color, alpha);
  };
  const rect = (x: number, y: number, w: number, h: number, color: number, alpha = 1): void => {
    const x0 = Math.max(0, Math.floor(x));
    const x1 = Math.min(width, Math.floor(x + w));
    const y1 = Math.min(height, Math.floor(y + h));
    for (let py = Math.max(0, Math.floor(y)); py < y1; py++) {
      if (alpha >= 1) data.fill(color, py * width + x0, py * width + Math.max(x0, x1));
      else for (let px = x0; px < x1; px++) set(px, py, color, alpha);
    }
  };
  return {
    width,
    height,
    data,
    clear: (color = 0) => {
      data.fill(color);
    },
    set,
    get: (x, y) => data[Math.floor(y) * width + Math.floor(x)] ?? 0,
    rect,
    disc(x, y, radius, color, alpha = 1): void {
      const x1 = Math.ceil(x + radius);
      const y1 = Math.ceil(y + radius);
      for (let py = Math.max(0, Math.floor(y - radius)); py <= Math.min(height - 1, y1); py++) {
        for (let px = Math.max(0, Math.floor(x - radius)); px <= Math.min(width - 1, x1); px++) {
          // How far inside the edge the middle of the pixel is, over one pixel.
          const inside = radius + 0.5 - Math.hypot(px + 0.5 - x, py + 0.5 - y);
          if (inside > 0) set(px, py, color, Math.min(1, inside) * alpha);
        }
      }
    },
    line(x0, y0, x1, y1, color, alpha = 1): void {
      const steps = Math.min(10_000, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)));
      for (let i = 0; i <= steps; i++) set(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, color, alpha);
    },
    sprite(rows, x, y, palette, flip = false): void {
      rows.forEach((row, dy) => {
        for (let dx = 0; dx < row.length; dx++) {
          const color = palette[row[flip ? row.length - 1 - dx : dx] as string];
          if (color !== undefined) set(Math.floor(x) + dx, Math.floor(y) + dy, color);
        }
      });
    },
  };
};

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

const SHADES = ' ·:-=+*#%@';
const light = (color: number): number => (
  ((color >> 16) * 54 + ((color >> 8) & 255) * 183 + (color & 255) * 19) / 65_536
);

/** The pixels as rows of text, two of them to a character. */
const rowsOf = ({ width, height, data }: Pixels): string[] => {
  const level = colorLevel();
  if (level !== codesFor) {
    codesFor = level;
    fgCodes = new Map();
    bgCodes = new Map();
  }
  const out: string[] = [];
  for (let y = 0; y < height; y += 2) {
    let row = '';
    let above = -1;
    let below = -1;
    for (let x = 0; x < width; x++) {
      const a = data[y * width + x] as number;
      const b = y + 1 < height ? data[(y + 1) * width + x] as number : 0;
      if (level === 0) {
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
    out.push(level === 0 ? row : `${row}\x1b[0m`);
  }
  return out;
};

/**
 * A place for things that move: a game, a landscape, an effect.
 *
 * `draw` is called for every frame with the pixels as the last one left them.
 * Time only passes while the stage is in the tree, and never by more than a
 * tenth of a second at once, so nothing jumps after a pause. It is a node like
 * any other: put it in a box, float a score over it, theme what is around it.
 *
 * @example
 * ```js
 * import { createApp, createStage } from 'ansimax';
 *
 * const ball = createStage({
 *   draw(pixels, time) {
 *     pixels.clear(0x101020);
 *     const x = pixels.width / 2 + Math.cos(time * 2) * 20;
 *     pixels.disc(x, pixels.height / 2, 4, 0xffcc33);
 *   },
 * });
 * await createApp({ root: ball.spec }).done;
 * ```
 *
 * @since 1.15.0
 */
export const createStage = (options: StageOptions): PixelStage => {
  const draw = typeof options?.draw === 'function' ? options.draw : () => {};
  const clock = typeof options?.now === 'function' ? options.now : () => performance.now();
  const interval = 1000 / Math.min(60, Math.max(1, Number.isFinite(options?.fps) ? options.fps as number : 30));
  const fixedWidth = Number.isFinite(options?.width) ? Math.max(1, whole(options.width, 1)) : null;
  const fixedHeight = Number.isFinite(options?.height) ? Math.max(1, whole(options.height, 1)) : null;

  let pixels = createPixels(fixedWidth ?? 0, fixedHeight ?? 0);
  let paused = options?.paused === true;
  let time = 0;
  let last = 0;
  let step = 0;
  let stale = true;
  let rows: string[] = [];

  const advance = (seconds: number): void => {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    time += seconds;
    step += seconds;
    stale = true;
  };
  const frame = (): string[] => {
    if (stale && pixels.data.length > 0) {
      const by = step;
      stale = false;
      step = 0;
      draw(pixels, time, by);
      rows = rowsOf(pixels);
    }
    return rows;
  };

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: true,
    width: fixedWidth ?? '1fr',
    height: fixedHeight === null ? '1fr' : Math.ceil(fixedHeight / 2),
    view: () => frame(),
    onLayout: (box) => {
      const width = fixedWidth ?? box.width;
      const height = fixedHeight ?? box.height * 2;
      if (width === pixels.width && height === pixels.height) return;
      pixels = createPixels(width, height);
      rows = [];
      stale = true;
    },
    onMount: () => {
      last = clock();
      const timer = setInterval(() => {
        const now = clock();
        const passed = (now - last) / 1000;
        last = now;
        if (paused) return;
        advance(Math.min(0.1, passed));
        wake(spec);
      }, interval);
      (timer as unknown as { unref?: () => void }).unref?.();
      return () => clearInterval(timer);
    },
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): number {
      return time;
    },
    get pixels(): Pixels {
      return pixels;
    },
    get paused(): boolean {
      return paused;
    },
    pause(next?: boolean): void {
      paused = typeof next === 'boolean' ? next : !paused;
    },
    advance,
    handleKey: (event: KeyEvent) => (
      event !== null && typeof event === 'object' && typeof options?.onKey === 'function'
        && options.onKey(event.name, event) !== false
    ),
    reset(): void {
      time = 0;
      step = 0;
      stale = true;
      paused = options?.paused === true;
      pixels.clear();
    },
  }, 'stage', options);
};

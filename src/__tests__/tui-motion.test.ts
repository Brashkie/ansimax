/** v1.15.1 — pictures, animated letters, dialogue, boards, and what they stand on. */
import { deflateSync } from 'node:zlib';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  createActivity, createBanner, createDialogue, createImage, createKanban, createPilot, createStage, decodeGIF,
  encodePNG, frameToSvg, gradient, loader, resetColorSupportCache, stripAnsi, visibleLen,
  type BannerEffect, type NodeSpec, type PilotOptions, type PixelGrid, type Pixels,
} from '../index.js';
import { cellSize, mosaicMode, mosaicRows, type MosaicMode } from '../images/mosaic.js';

const colours = (level: string | undefined): void => {
  delete process.env['NO_COLOR'];
  if (level === undefined) delete process.env['FORCE_COLOR'];
  else process.env['FORCE_COLOR'] = level;
  if (level === '0') process.env['NO_COLOR'] = '1';
  resetColorSupportCache();
};
const before = process.env['FORCE_COLOR'];
beforeEach(() => colours('3'));
afterAll(() => colours(before));

const open = (spec: NodeSpec, width: number, height: number, extra: Partial<PilotOptions> = {}) => (
  createPilot({ width, height, mouse: 'motion', root: { width, height, children: [spec] }, ...extra })
);
const raster = (rows: number[][]) => ({
  width: rows[0]?.length ?? 0, height: rows.length, data: Uint32Array.from(rows.flat()),
});
const one = (spec: NodeSpec): string => String(spec.view?.({ focused: false, width: 1, height: 1 }));
const plain = (rows: string[]): string[] => rows.map(stripAnsi);

describe('pixels as characters', () => {
  it('knows its modes', () => {
    expect(['fine', 'ascii', 'braille', 'blocks', 'x', undefined].map(mosaicMode)).toEqual(['fine', 'ascii', 'braille', 'blocks', 'blocks', 'blocks']);
    expect([cellSize('blocks'), cellSize('fine')]).toEqual([[1, 2], [2, 4]]);
  });

  it('finds the shape that is there', () => {
    const [W, B] = [0xffffff, 0];
    const cell = (...rows: [number, number][]): string => plain(mosaicRows(raster(rows), 'fine'))[0] as string;
    expect(cell([W, W], [W, W], [B, B], [B, B])).toBe('▀');
    expect(cell([W, B], [W, B], [W, B], [W, B])).toBe('▌');
    expect(cell([W, B], [W, B], [B, W], [B, W])).toBe('▚');
    expect(cell([B, B], [B, B], [B, B], [W, W])).toBe('▂');
    expect(cell([B, B], [B, B], [B, W], [B, W])).toBe('▗');
    expect(cell([W, W], [W, W], [W, W], [W, W])).toBe(' ');
    // Too little apart to be worth a shape.
    expect(cell([0x808080, 0x818181], [0x808080, 0x818181], [0x808080, 0x808080], [0x808080, 0x808080])).toBe(' ');
  });

  it('never loses more than one colour would, whatever the pixels', () => {
    for (let i = 0; i < 300; i++) {
      const data = Array.from({ length: 4 }, () => [0, 1].map(() => Math.floor(Math.random() * 0x1000000)));
      const [row] = mosaicRows(raster(data), 'fine') as [string];
      const colors = [...row.matchAll(/([34])8;2;(\d+);(\d+);(\d+)/g)].map((m) => [m[1], +(m[2] as string), +(m[3] as string), +(m[4] as string)]);
      const get = (k: string) => (colors.find((c) => c[0] === k) ?? colors[0] as unknown[]).slice(1) as number[];
      const glyph = stripAnsi(row);
      const masks: Record<string, number> = { ' ': 0, '▀': 15, '▌': 85, '▚': 165, '▘': 5, '▝': 10, '▖': 80, '▗': 160, '▂': 192, '▆': 252 };
      const flat = data.flat().map((c) => [c >> 16, (c >> 8) & 255, c & 255]);
      const mean = [0, 1, 2].map((k) => flat.reduce((s, c) => s + (c[k] as number), 0) / 8);
      const off = (a: number[], b: number[]) => a.reduce((s, v, k) => s + (v - (b[k] as number)) ** 2, 0);
      const drawn = flat.reduce((s, c, k) => s + off(c, get((((masks[glyph] as number) >> k) & 1) === 1 ? '3' : '4')), 0);
      expect(drawn).toBeLessThanOrEqual(flat.reduce((s, c) => s + off(c, mean), 0) + 60);
    }
  });

  it('writes light as letters, and as dots', () => {
    const slope = raster(Array.from({ length: 4 }, () => Array.from({ length: 24 }, (_, x) => Math.floor(x / 2) * 23 * 0x010101)));
    const [letters] = plain(mosaicRows(slope, 'ascii')) as [string];
    expect(letters).toMatch(/^ [\x20-\x7e]{11}$/);
    expect(letters.at(-1)).toBe('@');
    const dots = (plain(mosaicRows(slope, 'braille')) as [string])[0];
    const lit = [...dots].map((c) => (c === ' ' ? 0 : ((c.codePointAt(0) as number) - 0x2800).toString(2).replace(/0/g, '').length));
    expect(lit).toEqual([...lit].sort((a, b) => a - b));
    expect(lit.at(-1)).toBe(8);
    // A colour is said once, and black says none.
    expect((mosaicRows(raster([[0xff0000, 0xff0000, 0xff0000, 0xff0000]]), 'braille')[0] as string).match(/38;2/g)).toHaveLength(1);
    expect(mosaicRows(raster([[0, 0]]), 'ascii')).toEqual([' \x1b[0m']);
  });

  it('has no colour where there is none, in any mode', () => {
    colours('0');
    const some = raster([[0xffffff, 0], [0xffffff, 0], [0xffffff, 0], [0xffffff, 0]]);
    for (const mode of ['blocks', 'fine', 'ascii', 'braille'] as MosaicMode[]) {
      const rows = mosaicRows(some, mode);
      expect(rows.join('')).not.toContain('\x1b');
      expect(rows.join('').trim()).not.toBe('');
    }
    expect(mosaicRows(some, 'fine')).toEqual(mosaicRows(some, 'ascii'));
  });

  it('forgets letters it has not used for long', () => {
    const data = new Uint32Array(2 * 4 * 70_000);
    for (let i = 0; i < data.length; i++) data[i] = Math.floor(Math.random() * 256) * 0x010101;
    expect(mosaicRows({ width: 2 * 1000, height: 4 * 70, data }, 'ascii')).toHaveLength(70);
  });

  it('comes out as shapes in a picture of the frame', () => {
    const paths = (text: string) => [...frameToSvg([text]).matchAll(/<path d="([^"]+)"/g)].map((m) => m[1] as string);
    expect(paths('▚')[0]?.match(/M/g)).toHaveLength(2);
    expect(paths('▙')[0]?.match(/M/g)).toHaveLength(3);
    expect(paths('⣿')[0]?.match(/M/g)).toHaveLength(8);
    expect(paths('⠁')[0]?.match(/a/g)).toHaveLength(2);
    expect(frameToSvg(['▒⠀'])).toContain('▒');
  });
});

describe('what a stage can also do', () => {
  const drawn = (draw: (p: Pixels) => void, size = 10): Pixels => {
    const stage = createStage({ width: size, height: size, paused: true, draw });
    stage.spec.view?.({ focused: false, width: size, height: size });
    return stage.pixels;
  };
  const light = (p: Pixels): number => p.data.reduce((sum, c) => sum + (c & 255) / 255, 0);

  it('has eight pixels to a cell in the finer modes', () => {
    const stage = createStage({ mode: 'fine', paused: true, draw: (p) => p.clear(0xffffff) });
    const pilot = open(stage.spec, 6, 3);
    expect([stage.pixels.width, stage.pixels.height]).toEqual([12, 12]);
    pilot.stop();
    expect([createStage({ mode: 'ascii', width: 20, height: 9, draw: () => {} }).spec].map((s) => [s.width, s.height])).toEqual([[10, 3]]);
  });

  it('fills a polygon by how much of each pixel it covers', () => {
    expect(light(drawn((p) => p.polygon([2, 2, 6, 2, 6, 5, 2, 5], 0xffffff)))).toBeCloseTo(12, 1);
    expect(light(drawn((p) => p.polygon([2.5, 2, 6, 2, 6, 5, 2.5, 5], 0xffffff)))).toBeCloseTo(10.5, 1);
    expect(light(drawn((p) => p.polygon([0, 0, 8, 0, 0, 8], 0xffffff)))).toBeCloseTo(32, 0);
    // Whichever way round it goes, and off every edge.
    expect(light(drawn((p) => p.polygon([2, 5, 6, 5, 6, 2, 2, 2], 0xffffff)))).toBeCloseTo(12, 1);
    expect(light(drawn((p) => p.polygon([-9, -9, 30, -9, 30, 30, -9, 30], 0xffffff)))).toBeCloseTo(100, 1);
    expect(light(drawn((p) => p.polygon([20, 2, 30, 2, 30, 8, 20, 8], 0xffffff)))).toBe(0);
    // Two squares, one over the other: where they meet stays full.
    expect(light(drawn((p) => p.polygon([1, 1, 5, 1, 5, 5, 1, 5, 1, 1, 3, 3, 7, 3, 7, 7, 3, 7, 3, 3], 0xffffff)))).toBeCloseTo(28, 0);
    expect(light(drawn((p) => p.polygon([1, 1, 4, 1, 4, 4, 1, 4], 0xffffff, 0.5)))).toBeCloseTo(4.5, 1);
    expect(light(drawn((p) => p.polygon([1, 1, Number.NaN, 1, 4, 4], 0xffffff)))).toBe(0);
    expect(light(drawn((p) => p.polygon([], 0xffffff)))).toBe(0);
  });
});

// ── GIF ──────────────────────────────────────────────────────────────────

/** LZW with a clear before every code would outgrow its size: valid, and easy to be sure of. */
const pack = (indexes: number[], bits: number): number[] => {
  const out: number[] = [];
  let held = 0;
  let holding = 0;
  const put = (code: number): void => {
    held |= code << holding;
    holding += bits + 1;
    while (holding >= 8) {
      out.push(held & 255);
      held >>= 8;
      holding -= 8;
    }
  };
  indexes.forEach((index, i) => {
    if (i % ((1 << bits) - 2) === 0) put(1 << bits);
    put(index);
  });
  put((1 << bits) + 1);
  if (holding > 0) out.push(held & 255);
  return out;
};
const u16 = (n: number): number[] => [n & 255, n >> 8];
const PALETTE = [0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255];
interface Frame { at?: [number, number]; size?: [number, number]; pixels: number[]; delay?: number; clear?: number; disposal?: number; interlaced?: boolean; own?: number[]; bits?: number }
const gifOf = (width: number, height: number, frames: Frame[], { loops, shared = true, tail = [0x3b] }: { loops?: number; shared?: boolean; tail?: number[] } = {}): Uint8Array => Uint8Array.from([
  ...[...'GIF89a'].map((c) => c.charCodeAt(0)), ...u16(width), ...u16(height), shared ? 0x81 : 0, 0, 0, ...(shared ? PALETTE : []),
  ...(loops === undefined ? [] : [0x21, 0xff, 11, ...[...'NETSCAPE2.0'].map((c) => c.charCodeAt(0)), 3, 1, ...u16(loops), 0]),
  0x21, 0xfe, 2, 104, 105, 0,
  ...frames.flatMap((f) => {
    const data = pack(f.pixels, 2);
    return [
      ...(f.delay === undefined && f.clear === undefined && f.disposal === undefined ? []
        : [0x21, 0xf9, 4, ((f.disposal ?? 0) << 2) | (f.clear === undefined ? 0 : 1), ...u16(f.delay ?? 0), f.clear ?? 0, 0]),
      0x2c, ...u16(f.at?.[0] ?? 0), ...u16(f.at?.[1] ?? 0), ...u16(f.size?.[0] ?? width), ...u16(f.size?.[1] ?? height),
      (f.interlaced ? 0x40 : 0) | (f.own ? 0x81 : 0), ...(f.own ?? []), f.bits ?? 2, data.length, ...data, 0,
    ];
  }),
  ...tail,
]);
const names = (image: ReturnType<typeof decodeGIF>, frame: number): string[] => (image.frames[frame]?.pixels ?? []).map((row) => (
  row.map((p) => (p === null ? '.' : p.r ? 'r' : p.g ? 'g' : p.b ? 'b' : 'k')).join('')
));

describe('decodeGIF', () => {
  it('gives every frame whole', () => {
    const image = decodeGIF(gifOf(3, 2, [
      { pixels: [1, 1, 1, 2, 2, 2], delay: 5 },
      { pixels: [3, 0], at: [1, 0], size: [2, 1], clear: 0, disposal: 2, delay: 1 },
      { pixels: [3], at: [0, 1], size: [1, 1], disposal: 3 },
      { pixels: [1], at: [2, 1], size: [1, 1] },
    ], { loops: 0 }));
    expect(image.loops).toBe(0);
    expect(image.frames.map((f) => f.delay)).toEqual([50, 100, 100, 100]);
    expect([0, 1, 2, 3].map((i) => names(image, i))).toEqual([['rrr', 'ggg'], ['rbr', 'ggg'], ['r..', 'bgg'], ['r..', 'ggr']]);
    expect(image.frames[0]?.pixels).toBe(image.frames[0]?.pixels);
  });

  it('puts interlaced rows where they go, and leaves out what is off the picture', () => {
    const rows = Array.from({ length: 9 }, (_, i) => i % 4);
    const order = [0, 8, 4, 2, 6, 1, 3, 5, 7];
    expect(names(decodeGIF(gifOf(1, 9, [{ pixels: order.map((y) => rows[y] as number), interlaced: true }])), 0)).toEqual([...'krgbkrgbk']);
    expect(names(decodeGIF(gifOf(2, 2, [{ pixels: [1, 2, 3, 1, 1, 1], at: [1, 1], size: [3, 2] }])), 0)).toEqual(['..', '.r']);
  });

  it('counts the times to play it, and uses the colours of the frame', () => {
    expect(decodeGIF(gifOf(1, 1, [{ pixels: [1] }])).loops).toBe(1);
    expect(decodeGIF(gifOf(1, 1, [{ pixels: [1] }], { loops: 3 })).loops).toBe(4);
    const own = [9, 9, 9, 0, 0, 255, 1, 1, 1, 2, 2, 2];
    expect(names(decodeGIF(gifOf(1, 1, [{ pixels: [1], own }], { shared: false })), 0)).toEqual(['b']);
  });

  it('reads codes of every length', () => {
    // From an encoder of its own: strings as long as they get, up to 12 bits.
    const n = 160;
    const pixels = Array.from({ length: n * n }, (_, i) => ((i * 7919) ^ (i >> 3)) % 251);
    const out: number[] = [];
    let [held, holding, bits, next] = [0, 0, 9, 258];
    let table = new Map<string, number>();
    const put = (code: number): void => {
      held |= code << holding;
      holding += bits;
      while (holding >= 8) {
        out.push(held & 255);
        held >>>= 8;
        holding -= 8;
      }
    };
    put(256);
    let run = '';
    const codeOf = (key: string): number => (key.includes(',') ? table.get(key) as number : Number(key));
    for (const p of pixels) {
      const longer = run === '' ? String(p) : `${run},${p}`;
      if (run === '' || table.has(longer)) {
        run = longer;
        continue;
      }
      put(codeOf(run));
      if (next < 4096) {
        table.set(longer, next++);
        if (next === (1 << bits) + 1 && bits < 12) bits++;
      } else {
        put(256);
        table = new Map();
        [bits, next] = [9, 258];
      }
      run = String(p);
    }
    put(codeOf(run));
    put(257);
    out.push(held & 255);
    const chunks: number[] = [];
    for (let i = 0; i < out.length; i += 255) chunks.push(Math.min(255, out.length - i), ...out.slice(i, i + 255));
    const file = Uint8Array.from([
      ...[...'GIF87a'].map((c) => c.charCodeAt(0)), ...u16(n), ...u16(n), 0xf7, 0, 0, ...Array.from({ length: 768 }, (_, i) => Math.floor(i / 3)),
      0x2c, 0, 0, 0, 0, ...u16(n), ...u16(n), 0, 8, ...chunks, 0, 0x3b,
    ]);
    const { rgba } = decodeGIF(file).frames[0] as { rgba: Uint8Array };
    expect(pixels.every((p, i) => rgba[i * 4] === p)).toBe(true);
  });

  it('keeps what is whole of a file cut short, and refuses what is not one', () => {
    const file = gifOf(2, 2, [{ pixels: [1, 1, 1, 1] }, { pixels: [2, 2, 2, 2] }]);
    expect(decodeGIF(file.subarray(0, file.length - 5)).frames).toHaveLength(1);
    expect(() => decodeGIF('x' as never)).toThrow(/ANSIMAX_GIF_INPUT/);
    expect(() => decodeGIF(new Uint8Array(20))).toThrow(/ANSIMAX_GIF_SIGNATURE/);
    expect(() => decodeGIF(file.subarray(0, 30))).toThrow(/ANSIMAX_GIF_EMPTY/);
    expect(() => decodeGIF(gifOf(2, 2, [{ pixels: [1], bits: 9 }]))).toThrow(/ANSIMAX_GIF_EMPTY/);
    expect(() => decodeGIF(file, { maxPixels: 3 })).toThrow(/ANSIMAX_GIF_TOO_LARGE/);
    expect(() => decodeGIF(file, { maxPixels: 4 })).toThrow(/2 frames/);
    // Codes that mean nothing yet end the picture there; what was drawn stays.
    const odd = gifOf(2, 2, [{ pixels: [1, 1, 1, 1] }]);
    // 4 clears, 1 is red, 6 is the string being made, and 7 is not there yet.
    odd.set([4 | (1 << 3) | ((7 & 3) << 6), 7 >> 2], odd.length - 5);
    expect(names(decodeGIF(odd), 0)).toEqual(['r.', '..']);
    odd.set([4 | (1 << 3) | ((6 & 3) << 6), (6 >> 2) | (5 << 1)], odd.length - 5);
    expect(names(decodeGIF(odd), 0)).toEqual(['rr', 'r.']);
  });
});

// ── image ────────────────────────────────────────────────────────────────

const solid = (color: { r: number; g: number; b: number }, w = 2, h = 2): PixelGrid => Array.from({ length: h }, () => Array.from({ length: w }, () => color));
const RED = { r: 255, g: 0, b: 0 };
const BLUE = { r: 0, g: 0, b: 255 };

describe('createImage', () => {
  it('fits the box three ways', () => {
    const seen = (fit: 'contain' | 'cover' | 'stretch'): string => {
      const p = open(createImage({ source: solid(RED, 4, 4), mode: 'blocks', fit }).spec, 8, 2);
      const marked = p.frame().map((row) => row.replace(/\x1b\[48;2;255;0;0m( +)/g, (_m, s: string) => '#'.repeat(s.length)));
      p.stop();
      return marked.map((row) => stripAnsi(row).trimEnd()).join('\n');
    };
    expect(seen('contain')).toBe('  ####\n  ####');
    expect(seen('cover')).toBe('########\n########');
    expect(seen('stretch')).toBe('########\n########');
  });

  it('takes the mean of what a pixel stands for', () => {
    const half: PixelGrid = [[RED, BLUE], [RED, BLUE]];
    const image = createImage({ source: half, mode: 'blocks', fit: 'stretch' });
    expect(one(image.spec)).toContain('48;2;128;0;128');
    const holes: PixelGrid = [[{ ...RED, a: 0.5 }, null], [null, { ...RED, a: 0.5 }]];
    const clear = createImage({ source: holes, mode: 'blocks', background: '#0000ff', fit: 'stretch' });
    expect(one(clear.spec)).toContain('48;2;64;0;191');
  });

  it('opens files by what is in them', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'ansimax-')), 'a.png');
    writeFileSync(file, encodePNG(solid(RED, 3, 5)));
    expect(createImage({ source: file }).size).toEqual({ width: 3, height: 5 });
    const animation = gifOf(2, 1, [{ pixels: [1, 1] }, { pixels: [2, 2] }]);
    expect(createImage({ source: 'x.gif', readFile: () => animation }).frames).toBe(2);
    const two = createImage({ source: decodeGIF(animation), mode: 'blocks' });
    expect([two.frames, one(two.spec).includes('48;2;')]).toEqual([2, true]);
    expect(() => createImage({ source: Uint8Array.from([0xff, 0xd8]) })).toThrow(/JPEG/);
    expect(() => createImage({ source: deflateSync('x') as Uint8Array })).toThrow(/ANSIMAX_IMAGE_FORMAT/);
    expect(() => createImage({ source: 7 as never })).toThrow(/ANSIMAX_IMAGE_SOURCE/);
    expect(() => createImage(null as never)).toThrow(/ANSIMAX_IMAGE_SOURCE/);
    const none = createImage({ source: [] });
    expect([none.size, none.spec.view?.({ focused: false, width: 4, height: 2 })]).toEqual([{ width: 0, height: 0 }, []]);
  });

  it('plays, stops, steps, and ends', async () => {
    let clock = 0;
    let ends = 0;
    const seen: number[] = [];
    const source = [{ pixels: solid(RED), delay: 100 }, { pixels: solid(BLUE), delay: 200 }, { pixels: solid(RED, 1, 1) }];
    const image = createImage({ id: 'i', source, now: () => clock, loop: false, onEnd: () => { ends++; }, onChange: (n) => seen.push(n) });
    const p = open(image.spec, 6, 3);
    const pass = async (ms: number): Promise<void> => {
      clock += ms;
      await p.settle(40);
    };
    await pass(90);
    expect(image.value).toBe(0);
    await pass(20);
    expect(image.value).toBe(1);
    await pass(320);
    expect([image.value, ends]).toEqual([2, 1]);
    await pass(500);
    expect([image.value, ends]).toEqual([2, 1]);
    p.press('left');
    expect([image.value, image.paused]).toEqual([1, true]);
    p.press('right', 'right');
    expect(image.value).toBe(0);
    await pass(500);
    expect(image.value).toBe(0);
    p.press('space', 'x');
    await pass(120);
    expect(image.value).toBe(1);
    p.click('i');
    expect(image.paused).toBe(true);
    image.pause(false);
    await pass(60_000);                 // slept: it goes on from there
    expect(image.value).toBe(1);
    image.reset();
    expect([image.value, image.paused]).toEqual([0, false]);
    image.seek(-1);
    expect(image.value).toBe(2);
    expect(seen).toEqual([1, 2, 1, 2, 0, 1, 0, 2]);
    image.setSource(solid(RED));
    expect([image.frames, image.handleKey({ name: 'space' } as never)]).toEqual([1, false]);
    p.click('i');
    await pass(50);
    p.stop();
  });

  it('goes round by itself, as fast as it is told', async () => {
    let clock = 0;
    const many = Array.from({ length: 300 }, () => ({ pixels: solid(RED), delay: 10 }));
    const image = createImage({ source: many, speed: 2, now: () => clock });
    const p = open(image.spec, 2, 1);
    clock = 1600;
    await p.settle(40);
    expect(image.value).toBe(20);
    for (let i = 0; i < 260; i++) {
      image.seek(i);
      p.app.redraw();
    }
    p.resize(3, 1);
    p.stop();
    const ends = createImage({ source: many.slice(0, 2), loop: false, now: () => clock });
    const q = open(ends.spec, 2, 1);
    clock += 100;
    await q.settle(40);
    expect(ends.value).toBe(1);
    q.stop();
  });
});

// ── banner ───────────────────────────────────────────────────────────────

describe('createBanner', () => {
  const EFFECTS: BannerEffect[] = ['none', 'flow', 'shine', 'wave', 'decode', 'glitch', 'fire', 'rain', 'type'];
  const rowsOf = (b: ReturnType<typeof createBanner>, width = 60, height = 12): string[] => b.spec.view?.({ focused: false, width, height }) as string[];

  it('moves, whichever the effect, and never past its box', () => {
    for (const effect of EFFECTS) {
      const banner = createBanner({ text: 'ab c', effect });
      const frames = new Set<string>();
      for (let i = 0; i < 90; i++) {
        const rows = rowsOf(banner, 14);
        expect(rows.every((row) => visibleLen(row) <= 14)).toBe(true);
        frames.add(rowsOf(banner).join('\n'));
        banner.advance(0.07);
      }
      if (effect === 'none') expect(frames.size).toBe(1);
      else expect(frames.size).toBeGreaterThan(8);
    }
  });

  it('settles on the words', () => {
    const still = plain(rowsOf(createBanner({ text: 'hi', effect: 'none' }))).join('\n');
    for (const effect of ['decode', 'rain', 'type'] as const) {
      const banner = createBanner({ text: 'hi', effect });
      expect(plain(rowsOf(banner)).join('\n')).not.toBe(still);
      banner.advance(3);
      expect(plain(rowsOf(banner)).join('\n').replace(/▌/g, ' ').trimEnd()).toBe(still.trimEnd());
    }
  });

  it('is put where it is told, in the colours it is given', () => {
    const art = ['ab', 'c'];
    const at = (align: 'left' | 'center' | 'right'): string => stripAnsi(rowsOf(createBanner({ text: '', art, align, effect: 'none' }), 10)[0] as string);
    expect([at('left'), at('center'), at('right')]).toEqual(['ab', '    ab', '        ab']);
    const one = createBanner({ text: 'x', colors: ['#ff0000', 'nope'], art: 'q\nr', effect: 'shine', classes: ['big'], id: 'b' });
    expect([one.spec.id, one.spec.classes, one.spec.height]).toEqual(['b', ['big'], 2]);
    expect(rowsOf(createBanner({ text: 'x', colors: ['#ff0000'], effect: 'none' }))[0]).toContain('38;2;255;0;0');
    colours('0');
    expect(rowsOf(one).join('')).not.toContain('\x1b');
    expect(rowsOf(createBanner(null as never))).toEqual([]);
  });

  it('runs while it is shown', async () => {
    let clock = 0;
    const banner = createBanner({ text: 'go', speed: 2, now: () => clock });
    const p = open(banner.spec, 40, 8);
    clock = 100;
    await p.settle(70);
    expect(banner.value).toBeCloseTo(0.2);
    banner.pause();
    clock = 200;
    await p.settle(70);
    expect([banner.value, banner.paused]).toEqual([expect.closeTo(0.2), true]);
    banner.setEffect('wave');
    expect([banner.effect, banner.value, banner.spec.height]).toEqual(['wave', 0, 7]);
    banner.setEffect('nope' as never);
    expect(banner.effect).toBe('wave');
    banner.setText('longer');
    banner.advance(-1);
    banner.advance(1);
    expect(banner.value).toBe(2);
    banner.reset();
    expect([banner.value, banner.paused]).toEqual([0, false]);
    banner.pause(true);
    p.stop();
    expect(createBanner({ text: 'z' }).spec.onKey?.({ name: 'a' } as never)).toBe(false);
  });
});

// ── dialogue ─────────────────────────────────────────────────────────────

describe('createDialogue', () => {
  const lines = [
    { name: 'Ada', text: 'One two. Three' },
    { text: 'Which?', portrait: { view: () => 'FACE' }, choices: [{ label: 'left', goto: 'l' }, { label: 'right' }] },
    { id: 'r', text: 'Right it is', goto: null },
    { id: 'l', text: 'Left it is', goto: 'r' },
  ];

  it('says a line a letter at a time, and stops for breath', () => {
    const talk = createDialogue({ id: 't', lines, speed: 10 });
    const p = open(talk.spec, 24, 8, { styles: 'dracula' });
    const said = (): string => p.text().split('\n').slice(2).join(' ').replace(/▼/, '').trim();
    talk.advance(0.35);
    p.app.redraw();
    expect([said(), talk.said]).toEqual(['One', false]);
    talk.advance(0.5);
    p.app.redraw();
    expect(said()).toBe('One two.');
    talk.advance(0.7);
    p.app.redraw();
    expect(said()).toBe('One two.');                       // still breathing
    p.press('space');
    expect([said(), talk.said, talk.value]).toEqual(['One two. Three', true, 0]);
    expect(p.text()).toContain('▼');
    p.press('return');
    expect(talk.value).toBe(1);
    expect(p.text()).toContain('FACE');
    p.stop();
  });

  it('goes where the answers say', () => {
    const seen: unknown[] = [];
    const talk = createDialogue({ id: 't', lines, speed: 0, onChange: (n) => seen.push(n), onChoice: (c, l) => seen.push(`${l.text}${c.label}`), onEnd: () => seen.push('end') });
    const p = open(talk.spec, 40, 8);
    expect(talk.handleKey({ name: 'up' } as never)).toBe(false);
    p.press('return', 'up', 'down', 'return');
    expect(talk.line?.id).toBe('l');
    p.press('return', 'return', 'return');
    expect([talk.ended, talk.line, seen]).toEqual([true, null, [1, 'Which?left', 3, 2, 'end']]);
    talk.next();
    talk.jump('l');
    talk.advance(5);                    // said, and nobody told it to go on
    expect([talk.ended, talk.value]).toEqual([false, 3]);
    talk.jump(99);
    talk.jump('nobody');
    talk.jump(1);
    expect(talk.value).toBe(1);
    talk.reset();
    expect(talk.value).toBe(0);
    p.stop();
  });

  it('answers to a click', () => {
    const talk = createDialogue({ id: 't', lines: [{ name: 'Ada', text: 'aa bb cc', choices: [{ label: 'x' }, { label: 'y', goto: 'z' }] }, { text: 'no' }, { id: 'z', text: 'yes' }], speed: 0 });
    const p = open(talk.spec, 5, 9);
    const row = p.text().split('\n').findIndex((r) => r.includes(' y'));
    p.click({ x: 2, y: 0 });
    expect(talk.value).toBe(0);
    p.click({ x: 2, y: row });
    expect(talk.value).toBe(2);
    p.click({ x: 2, y: 0 });
    expect(talk.ended).toBe(true);
    p.stop();
  });

  it('can go on by itself', async () => {
    let clock = 0;
    const talk = createDialogue({ lines: [{ text: 'a, b' }, { text: 'c' }], auto: 300, now: () => clock });
    const p = open(talk.spec, 10, 4);
    for (let i = 0; i < 4; i++) {
      clock += 200;
      await p.settle(50);
    }
    expect(talk.value).toBe(1);
    talk.advance(Number.NaN);
    talk.jump(1);
    talk.advance(0.1);
    talk.advance(0.1);
    expect(talk.ended).toBe(false);
    talk.advance(1);
    expect(talk.ended).toBe(true);
    talk.advance(1);
    talk.setLines(null as never);
    expect([talk.line, talk.ended]).toEqual([null, true]);
    p.app.redraw();
    expect(p.text().trim()).toBe('');
    p.stop();
    expect(createDialogue(null as never).handleKey(null as never)).toBe(false);
  });
});

// ── kanban ───────────────────────────────────────────────────────────────

describe('createKanban', () => {
  const columns = [
    { id: 'a', title: 'A', cards: [{ id: '1', title: 'one', note: 'n' }, { id: '2', title: 'two' }, { id: '3', title: 'three' }] },
    { id: 'b', title: 'B', cards: [] },
    { id: 'c', title: 'C', limit: 2, cards: [{ id: '4', title: 'four' }] },
  ];
  const ids = (board: ReturnType<typeof createKanban>): string => board.columns.map((c) => c.cards.map((x) => x.id).join('')).join('|');

  it('chooses with the arrows and carries with Shift or letters', () => {
    const moved: string[] = [];
    const picked: string[] = [];
    const chosen: unknown[] = [];
    const board = createKanban({ id: 'k', columns, onMove: (m) => moved.push(`${m.card.id}:${m.from}>${m.to}@${m.index}`), onSelect: (id) => picked.push(id), onChange: (id) => chosen.push(id) });
    const p = open(board.spec, 48, 12);
    p.press('down', 'right');
    expect(board.value).toBe('4');                          // past the empty one
    p.press('right', 'left', 'end', 'home', 'up', 'return');
    expect([board.value, picked]).toEqual(['1', ['1']]);
    p.press('L');
    expect(ids(board)).toBe('23|1|4');
    p.press('shift+right');
    expect(ids(board)).toBe('23||14');
    p.press('J', 'J', 'K', 'K');
    expect(ids(board)).toBe('23||14');
    p.press('L', 'left', 'L', 'L');                          // full
    expect(ids(board)).toBe('3|2|14');
    p.press('H');
    expect(ids(board)).toBe('23||14');
    expect(moved).toEqual(['1:a>b@0', '1:b>c@0', '1:c>c@1', '1:c>c@0', '2:a>b@0', '2:b>a@0']);
    expect(chosen).toEqual(['2', '4', '1', '3', '1', '2']);
    board.reset();
    expect(ids(board)).toBe('123||4');
    p.stop();
  });

  it('is worked with the mouse', () => {
    const picked: string[] = [];
    const board = createKanban({ id: 'k', columns, onSelect: (id) => picked.push(id) });
    const p = open(board.spec, 48, 12, { styles: 'dracula' });
    p.click({ x: 3, y: 4 });
    expect(board.value).toBe('2');
    p.click({ x: 3, y: 4 }, { count: 2 });
    expect(picked).toEqual(['2']);
    p.click({ x: 20, y: 4 });
    expect(board.value).toBe('2');
    p.drag({ x: 3, y: 1 }, { x: 20, y: 3 });
    expect(ids(board)).toBe('23|1|4');
    p.drag({ x: 40, y: 9 }, { x: 10, y: 9 });
    expect(ids(board)).toBe('23|1|4');
    p.stop();
    const bare = createKanban({ columns: [{ id: 'a', title: 'A', cards: [] }] });
    expect(bare.handleKey({ name: 'down' } as never)).toBe(false);
  });

  it('scrolls to the card, and with the wheel', () => {
    const cards = Array.from({ length: 12 }, (_, i) => ({ id: `${i}`, title: `card ${i}` }));
    const board = createKanban({ id: 'k', columns: [{ id: 'a', title: 'A', cards }] });
    const p = open(board.spec, 20, 8);
    p.press('end');
    expect(p.text()).toContain('card 11');
    p.press('home');
    expect(p.text()).toContain('card 0');
    p.wheel({ x: 3, y: 3 }, 'down');
    expect(p.text()).not.toContain('card 0');
    p.wheel({ x: 3, y: 3 }, 'up');
    expect(p.text()).toContain('card 0');
    p.stop();
  });

  it('is told what to do', () => {
    const board = createKanban({ columns });
    expect([board.select('4'), board.value, board.select('9')]).toEqual([true, '4', false]);
    expect([board.move('1', 'c', 0), board.move('2', 'c'), board.move('9', 'c'), board.move('1', 'z'), board.move('1', 'a', 1)]).toEqual([true, false, false, false, true]);
    expect(ids(board)).toBe('213||4');
    expect(board.columns[2]?.limit).toBe(2);
    const none = createKanban(null as never);
    expect([none.value, none.columns, none.handleKey({ name: 'L' } as never), none.handleKey({ name: 'left' } as never), none.handleKey(null as never)]).toEqual([null, [], false, false, false]);
    expect([none.handleKey({ name: 'q' } as never), none.handleKey({ name: 'down', shift: true } as never), none.handleKey({ name: 'l', shift: true } as never)]).toEqual([false, false, false]);
    expect(none.spec.onClick?.({ localX: 0, localY: 0, count: 1 } as never)).toBe(false);
  });
});

// ── activity ─────────────────────────────────────────────────────────────

describe('createActivity', () => {
  const data = { '2026-12-01': 1, '2026-12-10': 2, '2026-12-15': 4, '2026-12-27': 40, '2026-12-28': 5, '2020-01-01': 9, '2026-12-02': -3 };

  it('shows each day where it goes', () => {
    const year = createActivity({ id: 'y', data, end: '2026-12-29', weeks: 5 });
    const p = open(year.spec, 30, 9);
    const rows = p.text().split('\n');
    expect(year.total).toBe(52);
    expect(rows[0]).toContain('Dec');
    expect(rows[1]?.startsWith('Mon ')).toBe(true);
    expect(rows[2]?.slice(4).replace(/ $/, '').length).toBeLessThanOrEqual(9);
    expect(rows[3]?.slice(4)).toMatch(/^· · · · *$/);
    expect(rows[8]).toContain('2026-12-29  0');
    p.press('left', 'up', 'down', 'down', 'right', 'right');
    expect(year.value).toBe('2026-12-29');
    p.press('home', 'left');
    expect(year.value).toBe('2026-11-30');
    p.press('end', 'return');
    p.stop();
  });

  it('takes its levels from the days that have something', () => {
    const year = createActivity({ id: 'y', data, end: '2026-12-29', weeks: 5, describe: (d, n) => `${d}=${n}` });
    const p = open(year.spec, 30, 9, { styles: 'dracula' });
    expect(new Set(p.frame().join('').match(/38;2;\d+;\d+;\d+m■/g)).size).toBeGreaterThanOrEqual(4);
    expect(p.text()).toContain('2026-12-29=0');
    p.stop();
  });

  it('fits as many weeks as there is room for, and is worked with the mouse', () => {
    const picked: string[] = [];
    const seen: string[] = [];
    const year = createActivity({ id: 'y', data, end: '2026-12-29', weekStart: 0, onSelect: (d) => picked.push(d), onChange: (d) => seen.push(d) });
    const p = open(year.spec, 24, 9);
    p.press('home');
    expect(year.value).toBe('2026-10-25');
    p.click({ x: 6, y: 2 }, { count: 2 });
    expect([year.value, picked]).toEqual(['2026-11-02', ['2026-11-02']]);
    p.click({ x: 1, y: 2 });
    p.click({ x: 22, y: 7 });
    expect(year.value).toBe('2026-11-02');
    p.resize(10, 9);
    year.setData(null as never);
    expect(year.total).toBe(0);
    year.reset();
    expect(year.value).toBe('2026-12-29');
    expect(seen.length).toBeGreaterThan(1);
    p.stop();
    const now = createActivity(null as never);
    expect([now.value, now.handleKey(null as never)]).toEqual([expect.stringMatching(/^\d{4}-\d\d-\d\d$/), false]);
  });
});

describe('found while filming', () => {
  it('ends a gradient in its last colour', () => {
    expect(gradient('abcd', ['#ff0000', '#0000ff'])).toMatch(/38;2;0;0;255md/);
    expect(gradient('\x1b[1mabcd', ['#ff0000', '#0000ff'], { preserveAnsi: true })).toMatch(/38;2;0;0;255md/);
    expect(gradient('\x1b[1mab', ['#ff0000', '#0000ff'], { preserveAnsi: true, phase: 0.5 })).toMatch(/38;2;128;0;128mb|38;2;12[78];0;12[78]m/);
    expect(gradient('ab', ['#ff0000', '#0000ff'], { phase: 0.5 })).not.toBe(gradient('ab', ['#ff0000', '#0000ff']));
  });

  it('gives each task a row, and one tick', async () => {
    let out = '';
    const spy = jest.spyOn(process.stdout, 'write').mockImplementation((text) => {
      out += String(text);
      return true;
    });
    try {
      const fail = async (): Promise<never> => { throw new Error('no'); };
      await loader.tasks([{ text: 'A', fn: async () => 1 }, { text: 'B', fn: fail }], { parallel: true });
    } finally {
      spy.mockRestore();
    }
    expect(stripAnsi(out)).toBe('✓ A\n✗ B — no\n');
  });
});

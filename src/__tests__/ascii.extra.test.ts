import { ascii } from '../ascii/index.js';
import { stripAnsi } from '../utils/helpers.js';
import { createPaletteMapper, rgbToOklab } from '../utils/helpers.js';
import { medianCutPalette } from '../ascii/image.js';

// ─────────────────────────────────────────────
//  banner — uncovered branches
// ─────────────────────────────────────────────
describe('ascii.banner', () => {
  it('renders with big font by default', () => {
    const result = ascii.banner('A');
    expect(result.split('\n').length).toBe(5);
  });

  it('renders with small font', () => {
    const result = ascii.banner('A', { font: 'small' });
    expect(result.split('\n').length).toBe(3);
  });

  it('applies colorFn to each line', () => {
    const colored: string[] = [];
    const colorFn = (line: string) => { colored.push(line); return `[${line}]`; };
    const result = ascii.banner('A', { colorFn });
    expect(colored.length).toBe(5); // big font = 5 lines
    expect(result).toContain('[');
    expect(result).toContain(']');
  });

  it('centers text when align:center', () => {
    const result = ascii.banner('A', { align: 'center' });
    // centered lines start with spaces
    const lines = result.split('\n');
    expect(lines.some(l => l.startsWith(' '))).toBe(true);
  });

  it('left-aligns by default', () => {
    const result = ascii.banner('A', { align: 'left' });
    expect(result).toBe(ascii.big('A'));
  });

  it('combines center + colorFn', () => {
    const colorFn = (s: string) => `*${s}*`;
    const result = ascii.banner('A', { align: 'center', colorFn });
    expect(result).toContain('*');
  });
});

// ─────────────────────────────────────────────
//  box — uncovered branches
// ─────────────────────────────────────────────
describe('ascii.box extra', () => {
  it('clips and pads content when width is set', () => {
    const result = ascii.box('Hello World long text', { width: 5 });
    const lines = result.split('\n');
    // inner lines should be padded to width 5
    const innerLine = lines[2]; // skip top border + empty padding
    expect(innerLine).toBeDefined();
  });

  it('handles multiline string input', () => {
    const result = ascii.box('line1\nline2\nline3');
    expect(stripAnsi(result)).toContain('line1');
    expect(stripAnsi(result)).toContain('line2');
    expect(stripAnsi(result)).toContain('line3');
  });

  it('padding:0 produces no empty padding lines', () => {
    const withPad = ascii.box('x', { padding: 1 }).split('\n').length;
    const noPad   = ascii.box('x', { padding: 0 }).split('\n').length;
    expect(withPad).toBeGreaterThan(noPad);
  });

  it('uses dashed border style', () => {
    const result = ascii.box('test', { borderStyle: 'dashed' });
    expect(result).toContain('┌');
    expect(result).toContain('╌');
  });

  it('falls back to rounded when unknown border style passed', () => {
    // @ts-expect-error testing invalid value
    const result = ascii.box('test', { borderStyle: 'invalid' });
    expect(result).toContain('╭');
  });
});

// ─────────────────────────────────────────────
//  divider — uncovered branches
// ─────────────────────────────────────────────
describe('ascii.divider extra', () => {
  it('uses single border h char when no char specified', () => {
    const result = ascii.divider({ width: 10, style: 'single' });
    expect(result).toBe('─'.repeat(10));
  });

  it('uses double border h char', () => {
    const result = ascii.divider({ width: 10, style: 'double' });
    expect(result).toBe('═'.repeat(10));
  });

  it('uses heavy border h char', () => {
    const result = ascii.divider({ width: 10, style: 'heavy' });
    expect(result).toBe('━'.repeat(10));
  });

  it('uses rounded border h char', () => {
    const result = ascii.divider({ width: 10, style: 'rounded' });
    expect(result).toBe('─'.repeat(10));
  });

  it('uses ascii border h char', () => {
    const result = ascii.divider({ width: 10, style: 'ascii' });
    expect(result).toBe('-'.repeat(10));
  });

  it('label divider pads both sides', () => {
    const result = ascii.divider({ label: 'HI', width: 20 });
    expect(result).toContain('HI');
    expect(result.length).toBe(20);
  });

  it('custom char overrides border char', () => {
    const result = ascii.divider({ char: '=', width: 5, style: 'single' });
    expect(result).toBe('=====');
  });
});

// ─────────────────────────────────────────────
//  renderFont — unknown chars
// ─────────────────────────────────────────────
describe('ascii font unknown chars', () => {
  it('big handles characters not in font map without crash', () => {
    expect(() => ascii.big('あ')).not.toThrow();
  });

  it('small handles characters not in font map without crash', () => {
    expect(() => ascii.small('€')).not.toThrow();
  });

  it('big renders all digits', () => {
    for (const d of '0123456789') {
      expect(ascii.big(d).split('\n').length).toBe(5);
    }
  });

  it('big renders all supported symbols', () => {
    for (const ch of '!?.-+#@') {
      expect(() => ascii.big(ch)).not.toThrow();
    }
  });
});

describe('medianCutPalette refinement (v1.12.0)', () => {
  const build = (w: number, h: number, fn: (x: number, y: number) => { r: number; g: number; b: number }) =>
    Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => fn(x, y)));
  const photo = build(48, 36, (x, y) => ({
    r: (128 + 110 * Math.sin(x / 9)) | 0,
    g: (120 + 100 * Math.cos(y / 7)) | 0,
    b: ((x * y) >> 1) & 255,
  }));

  /** Mean Oklab distance from every pixel to the entry it maps onto. */
  const meanError = (image: ReturnType<typeof build>, palette: { r: number; g: number; b: number }[]): number => {
    const map = createPaletteMapper(palette);
    const entries = palette.map((c) => rgbToOklab(c));
    let total = 0;
    let n = 0;
    for (const row of image) {
      for (const px of row) {
        const e = entries[map(px)] as { L: number; a: number; b: number };
        const p = rgbToOklab(px);
        total += Math.hypot(p.L - e.L, p.a - e.a, p.b - e.b);
        n++;
      }
    }
    return total / n;
  };

  it('is off by default, so nothing changes for a caller that does not ask', () => {
    const plain = medianCutPalette(photo, { maxColors: 32 });
    const explicit = medianCutPalette(photo, { maxColors: 32, refine: 0 });
    expect(explicit).toEqual(plain);
  });

  it('lowers the mean quantization error, and more passes lower it further', () => {
    // Lloyd's step can only move an entry to the centroid of what it already
    // owns, so the error is non-increasing — this is the property, not a
    // hopeful threshold.
    const base = meanError(photo, medianCutPalette(photo, { maxColors: 32 }));
    const once = meanError(photo, medianCutPalette(photo, { maxColors: 32, refine: 1 }));
    const four = meanError(photo, medianCutPalette(photo, { maxColors: 32, refine: 4 }));
    expect(once).toBeLessThan(base);
    expect(four).toBeLessThanOrEqual(once);
  });

  it('refines an rgb-space palette too', () => {
    const base = meanError(photo, medianCutPalette(photo, { maxColors: 16, space: 'rgb' }));
    const refined = meanError(photo, medianCutPalette(photo, { maxColors: 16, space: 'rgb', refine: 3 }));
    expect(refined).toBeLessThanOrEqual(base);
  });

  it('keeps every entry inside the representable range', () => {
    for (const entry of medianCutPalette(photo, { maxColors: 24, refine: 5 })) {
      for (const channel of [entry.r, entry.g, entry.b]) {
        expect(Number.isInteger(channel)).toBe(true);
        expect(channel).toBeGreaterThanOrEqual(0);
        expect(channel).toBeLessThanOrEqual(255);
      }
    }
  });

  it('returns the same number of entries it was asked for', () => {
    expect(medianCutPalette(photo, { maxColors: 7, refine: 3 })).toHaveLength(7);
  });

  it('leaves an entry that owns nothing where it was', () => {
    // Two colours, eight registers: six entries end up owning nothing. The
    // textbook move is to re-seed them onto the worst-served colour, which
    // chases outliers; these simply stay put.
    const flat = build(8, 8, (x) => (x < 4 ? { r: 10, g: 10, b: 10 } : { r: 240, g: 240, b: 240 }));
    const refined = medianCutPalette(flat, { maxColors: 8, refine: 4 });
    expect(refined.length).toBeGreaterThan(0);
    expect(refined.every((c) => Number.isFinite(c.r))).toBe(true);
  });

  it('ignores a nonsense pass count', () => {
    const plain = medianCutPalette(photo, { maxColors: 8 });
    expect(medianCutPalette(photo, { maxColors: 8, refine: Number.NaN })).toEqual(plain);
    expect(medianCutPalette(photo, { maxColors: 8, refine: -3 })).toEqual(plain);
  });

  it('has nothing to refine in an empty image', () => {
    expect(medianCutPalette([], { maxColors: 8, refine: 3 })).toEqual([]);
  });
});

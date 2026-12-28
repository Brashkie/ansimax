/** `createStage`: pixels that move. */
import { createPilot, createStage, resetColorSupportCache, stripAnsi, type NodeSpec, type Pixels, type PilotOptions } from '../index.js';

const open = (spec: NodeSpec, width = 8, height = 3, extra: Partial<PilotOptions> = {}) => (
  createPilot({ width, height, root: { width, height, children: [spec] }, ...extra })
);
const cells = (spec: NodeSpec, width: number, height: number): string[] => (
  spec.view?.({ focused: false, width, height }) as string[]
);
const drawn = (draw: (p: Pixels) => void, width = 6, height = 6): Pixels => {
  const stage = createStage({ width, height, paused: true, draw });
  stage.spec.view?.({ focused: false, width, height });
  return stage.pixels;
};
const picture = (p: Pixels, on: number): string[] => Array.from({ length: p.height }, (_, y) => (
  Array.from({ length: p.width }, (_x, x) => (p.get(x, y) === on ? '#' : '.')).join('')
));

describe('the pixels of a stage (v1.15.0)', () => {
  it('draws shapes, and nothing outside', () => {
    expect(picture(drawn((p) => p.rect(-2, 1, 4, 2, 1)), 1)).toEqual(['......', '##....', '##....', '......', '......', '......']);
    expect(picture(drawn((p) => p.rect(9, 9, 4, 2, 1)), 1).join('')).not.toContain('#');
    expect(picture(drawn((p) => p.line(0, 0, 5, 5, 1)), 1).map((r) => r.indexOf('#'))).toEqual([0, 1, 2, 3, 4, 5]);
    expect(picture(drawn((p) => p.line(2, 2, 2, 2, 1)), 1)[2]).toBe('..#...');
    expect(picture(drawn((p) => { p.set(-1, 0, 1); p.set(6, 0, 1); p.set(0, 6, 1); p.set(2.9, 1.2, 1); }), 1)[1]).toBe('..#...');
    expect(drawn(() => {}).get(99, 99)).toBe(0);
  });

  it('draws sprites either way round, leaving out what has no colour', () => {
    const rows = ['ab.', '.a?'];
    expect(picture(drawn((p) => p.sprite(rows, 1, 1, { a: 1, b: 1 })), 1).slice(1, 3)).toEqual(['.##...', '..#...']);
    expect(picture(drawn((p) => p.sprite(rows, 1, 1, { a: 1, b: 1 }, true)), 1).slice(1, 3)).toEqual(['..##..', '..#...']);
  });

  it('mixes by alpha, each channel by itself', () => {
    const p = drawn((q) => {
      q.clear(0x204060);
      q.set(0, 0, 0xff0000, 0.5);
      q.set(1, 0, 0xffffff, 0);
      q.rect(2, 0, 1, 1, 0x000000, 0.5);
      q.set(3, 0, 0xffffff, 1);
      q.disc(4, 4, 1, 0xffffff);
    });
    expect(p.get(0, 0).toString(16)).toBe('8f2030');
    expect(p.get(1, 0)).toBe(0x204060);
    expect(p.get(2, 0)).toBe(0x102030);
    expect(p.get(3, 0)).toBe(0xffffff);
    expect(p.get(4, 4)).toBeGreaterThan(0xb00000);
    for (let i = 0; i < 500; i++) {
      const [a, b, t] = [Math.floor(Math.random() * 0x1000000), Math.floor(Math.random() * 0x1000000), Math.random()];
      const got = drawn((q) => { q.clear(a); q.set(0, 0, b, t); }, 1, 1).get(0, 0);
      for (const shift of [16, 8, 0]) {
        const want = ((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * t;
        expect(Math.abs(((got >> shift) & 255) - want)).toBeLessThanOrEqual(2);
      }
    }
  });
});

describe('a stage in an application', () => {
  const before = process.env['FORCE_COLOR'];
  const colours = (level: string | undefined): void => {
    if (level === undefined) delete process.env['FORCE_COLOR'];
    else process.env['FORCE_COLOR'] = level;
    resetColorSupportCache();
  };
  afterEach(() => colours(before));

  it('puts two pixels in a cell, and says a colour once', () => {
    colours('3');
    const stage = createStage({ width: 4, height: 3, paused: true, draw: (p) => { p.clear(0x010203); p.rect(1, 0, 2, 1, 0x0a0b0c); } });
    const [top, low] = cells(stage.spec, 4, 2);
    expect(top).toBe('\x1b[48;2;1;2;3m \x1b[38;2;10;11;12m▀▀ \x1b[0m');
    expect(low?.match(/▀/g)).toHaveLength(4);        // the row below the last is black
    colours('2');
    stage.advance(1);
    expect(cells(stage.spec, 4, 2)[0]).toContain('48;5;');
  });

  it('is still a picture with no colour at all', () => {
    colours('0');
    process.env['NO_COLOR'] = '1';
    resetColorSupportCache();
    try {
      const p = open(createStage({ paused: true, draw: (q) => { q.clear(0xffffff); q.rect(0, 0, 4, 6, 0); } }).spec);
      expect(stripAnsi(p.text()).split('\n')[0]).toBe('    @@@@');
      p.stop();
    } finally {
      delete process.env['NO_COLOR'];
      resetColorSupportCache();
    }
  });

  it('is as big as its box, and starts over when that changes', () => {
    const sizes: string[] = [];
    const stage = createStage({ paused: true, draw: (p) => sizes.push(`${p.width}x${p.height}`) });
    const p = open(stage.spec);
    p.resize(8, 3);
    p.app.redraw();
    expect(sizes).toEqual(['8x6']);
    p.stop();
    const q = createPilot({ width: 10, height: 4, root: createStage({ paused: true, draw: (s) => sizes.push(`${s.width}x${s.height}`) }).spec });
    q.resize(12, 5);
    expect(sizes).toEqual(['8x6', '10x8', '12x10']);
    q.stop();
  });

  it('moves while it is on screen, and not while it is paused', async () => {
    let clock = 0;
    const steps: number[] = [];
    const stage = createStage({ id: 's', fps: 60, now: () => clock, draw: (_p, _t, step) => steps.push(step) });
    const p = open(stage.spec);
    clock = 50;
    await p.settle(40);
    clock = 9000;                        // the machine slept
    await p.settle(40);
    expect(stage.value).toBeCloseTo(0.15);
    expect(steps.reduce((a, b) => a + b)).toBeCloseTo(0.15);
    stage.pause();
    clock = 9500;
    await p.settle(40);
    expect([stage.paused, stage.value]).toEqual([true, expect.closeTo(0.15)]);
    stage.pause(false);
    clock = 9550;
    await p.settle(40);
    expect(stage.value).toBeCloseTo(0.2);
    p.stop();
  });

  it('takes the keys it wants, and is moved by hand', () => {
    const keys: string[] = [];
    const stage = createStage({
      id: 's', paused: true, draw: (p, time) => p.clear(Math.round(time)),
      onKey: (key) => {
        if (key === 'x') return false;
        keys.push(key);
        return undefined;
      },
    });
    const passed: string[] = [];
    const p = open(stage.spec, 8, 3, { keys: { x: () => { passed.push('x'); } } });
    p.press('up', 'x', 'space');
    expect([keys, passed]).toEqual([['up', 'space'], ['x']]);
    stage.advance(3);
    stage.advance(Number.NaN);
    p.app.redraw();
    expect(stage.pixels.get(0, 0)).toBe(3);
    stage.reset();
    expect([stage.value, stage.pixels.get(0, 0)]).toEqual([0, 0]);
    p.stop();
    const bare = createStage(null as never);
    expect(bare.handleKey({ name: 'a' } as never)).toBe(false);
    expect(bare.handleKey(null as never)).toBe(false);
    expect(createStage({ draw: () => {}, fps: Number.NaN }).pixels.width).toBe(0);
    const blank = open(bare.spec);        // nothing to draw, and still a box
    expect(stripAnsi(blank.text()).trim()).toBe('');
    blank.stop();
  });

  it('does not keep every colour it ever drew', () => {
    colours('3');
    let n = 0;
    const stage = createStage({ width: 200, height: 200, paused: true, draw: (p) => { for (let i = 0; i < p.data.length; i++) p.data[i] = (n += 1); } });
    for (let i = 0; i < 3; i++) {
      stage.advance(1);
      expect(stage.spec.view?.({ focused: false, width: 200, height: 100 })).toHaveLength(100);
    }
  });
});

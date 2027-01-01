/** v1.15.2 — going back and writing again, and what was wrong with it. */
import { EventEmitter } from 'node:events';
import {
  animate, animateGradient, asciiTable, components, compositeLayers, createActivity, createCanvas, createLiveRegion,
  createProgressGroup, createScreenBuffer, createStopwatch, distribute, encodeSixel, formatDuration, frames, gradient,
  heatmap, histogram, loader, resetColorSupportCache, rsGeneratorPoly, stripAnsi, truncateAnsi, visibleLen, withAxes,
} from '../index.js';
import { createPainter, rowsOf } from '../utils/painter.js';
import { walkText } from '../utils/helpers.js';
import { createCooked } from './support/cooked.js';
import { seeded } from './support/terminal.js';

const before = {
  isTTY: process.stdout.isTTY, columns: process.stdout.columns, rows: process.stdout.rows, color: process.env['FORCE_COLOR'],
};
const size = (columns: number, rows: number): void => {
  Object.assign(process.stdout, { columns, rows });
};
let spy: jest.SpyInstance;
let screen: ReturnType<typeof createCooked>;
let raw = '';

/** A terminal of this size, in place of stdout. */
const terminal = (columns: number, rows: number): void => {
  size(columns, rows);
  Object.assign(process.stdout, { isTTY: true });
  screen = createCooked(columns, rows);
  raw = '';
};
beforeEach(() => {
  process.env['FORCE_COLOR'] = '3';
  resetColorSupportCache();
  spy = jest.spyOn(process.stdout, 'write').mockImplementation((text: unknown, ...rest: unknown[]) => {
    raw += String(text);
    screen.write(String(text));
    const done = rest.at(-1);
    if (typeof done === 'function') done();
    return true;
  });
  terminal(20, 8);
});
afterEach(() => {
  spy.mockRestore();
  Object.assign(process.stdout, { isTTY: before.isTTY, columns: before.columns, rows: before.rows });
  if (before.color === undefined) delete process.env['FORCE_COLOR'];
  else process.env['FORCE_COLOR'] = before.color;
  resetColorSupportCache();
});

describe('rowsOf', () => {
  it('counts rows as a terminal does', () => {
    expect(['', 'abc', 'abcde', 'abcdef', 'a'.repeat(11)].map((l) => rowsOf(l, 5))).toEqual([1, 1, 1, 2, 3]);
    expect(rowsOf('\x1b[31mabcde\x1b[0m', 5)).toBe(1);
    // Two of them fit in five cells, and the third takes a row of its own.
    expect(rowsOf('日本語', 5)).toBe(2);
    expect(rowsOf('日本語日本', 5)).toBe(3);
  });

  it('agrees with one, whatever the text', () => {
    const next = seeded(3);
    const bits = ['a', 'word ', '日', '\x1b[31mr\x1b[0m', 'xxxxxxx', 'é'];
    for (let i = 0; i < 400; i++) {
      const line = Array.from({ length: next(9) }, () => bits[next(bits.length)]).join('');
      const cols = 2 + next(12);
      const cooked = createCooked(cols, 60);
      cooked.write(line);
      expect(rowsOf(line, cols)).toBe(cooked.cursor()[1] + 1);
    }
  });
});

describe('createPainter', () => {
  it('leaves what writing the last frame once would, whatever came before', () => {
    const next = seeded(11);
    const bits = ['a', 'bc', '日', 'xxxxxxxxx', ' ', '\x1b[31mr\x1b[0m', 'word '];
    for (let i = 0; i < 600; i++) {
      const [cols, rows] = [5 + next(16), 4 + next(8)];
      terminal(cols, rows);
      screen.write('\n'.repeat(next(rows + 2)));
      const painter = createPainter();
      let last: string[] = [];
      for (let f = 0; f <= next(6); f++) {
        last = Array.from({ length: 1 + next(5) }, () => Array.from({ length: next(6) }, () => bits[next(bits.length)]).join(''));
        painter.paint(last);
      }
      const seen = [...last];
      while (seen.length > 1 && seen.reduce((sum, l) => sum + rowsOf(l, cols), 0) > rows) seen.shift();
      const once = createCooked(cols, rows);
      once.write(seen.join('\n'));
      const want = once.text().join('\n').replace(/^\n+/, '');
      expect(screen.text().join('\n').endsWith(want)).toBe(true);
      expect(screen.text().join('\n').replace(/^\n+/, '').length).toBe(want.length);
    }
  });

  it('writes only what changed, and nothing if nothing did', () => {
    const painter = createPainter();
    painter.paint(['one', 'two', 'three']);
    raw = '';
    painter.paint(['one', 'two', 'three']);
    expect(raw).toBe('');
    painter.paint(['one', 'TWO', 'three']);
    expect(raw).not.toContain('one');
    expect(raw).not.toContain('three');
    expect(screen.text()).toEqual(['one', 'TWO', 'three']);
    // One that takes two rows is stepped over whole.
    painter.paint(['x'.repeat(25), 'a']);
    painter.paint(['x'.repeat(25), 'b']);
    expect(screen.text()).toEqual(['x'.repeat(20), 'xxxxx', 'b']);
  });

  it('starts where the cursor is when told to, at the bottom of the screen too', () => {
    for (const above of [0, 7]) {
      terminal(20, 8);
      screen.write(`${'\n'.repeat(above)}Status: `);
      const painter = createPainter({ inline: true });
      painter.paint(['...']);
      painter.paint(['still', 'going']);
      painter.finish(['done', 'at last', 'yes']);
      expect(screen.text().slice(-3)).toEqual(['Status: done', 'at last', 'yes']);
    }
  });

  it('shows the end of what is too tall, and all of it to finish', () => {
    terminal(10, 4);
    const painter = createPainter();
    painter.paint(['1', '2', '3', '4', '5', '6']);
    expect(screen.text()).toEqual(['3', '4', '5', '6']);
    painter.finish(['1', '2', '3', '4', '5', '6']);
    expect([...screen.gone().slice(-2), ...screen.text()]).toEqual(['1', '2', '3', '4', '5', '6']);
  });

  it('counts again when the terminal is resized, and does not mind there being none', () => {
    const out: string[] = [];
    const painter = createPainter({ out: (text) => out.push(text) });
    painter.paint(['x'.repeat(18)]);
    size(10, 8);
    painter.paint(['y']);
    expect(out.at(-1)).toBe('\r\x1b[1A\x1b[0Jy');
    painter.paint(['x'.repeat(9)]);
    size(5, 8);
    painter.erase();
    expect(out.at(-1)).toBe('\r\x1b[1A\x1b[0J');
    painter.erase();
    painter.paint([]);
    painter.release();
    expect(() => createPainter({ out: () => { throw new Error('EPIPE'); } }).paint(['a'])).not.toThrow();
  });
});

describe('animations leave the screen as they should', () => {
  const effects = ['typewriter', 'fadeIn', 'slide', 'pulse', 'wave', 'glitch', 'reveal', 'shake'] as const;
  const quick = { duration: 40, speed: 0, times: 1, interval: 1, steps: 2 };

  it.each(effects)('%s, with several lines, a long one, and characters of every kind', async (name) => {
    for (const [text, want] of [
      ['one\ntwo', ['one', 'two']],
      [`${'z'.repeat(30)}`, ['z'.repeat(20), 'z'.repeat(10)]],
      ['日本 😀 👩‍👩‍👧', ['日本 😀 👩‍👩‍👧']],
      ['\x1b[1mbold\x1b[0m', ['bold']],
      ['tail\x1b[0m', ['tail']],
    ] as const) {
      terminal(20, 8);
      screen.write('before\n');
      await animate[name](text, quick);
      screen.write('after');
      expect(screen.text()).toEqual(['before', ...want, 'after']);
    }
  });

  it('goes on from what is on the row, and leaves the cursor at the end', async () => {
    screen.write('ok: ');
    await animate.fadeIn('yes', { ...quick, newline: false });
    screen.write('!');
    expect(screen.text()).toEqual(['ok: yes!']);
  });

  it('takes away what has faded out', async () => {
    await animate.fadeOut('gone\nall of it', quick);
    expect(screen.text()).toEqual([]);
  });

  it('counts up to several lines, and falls back when the format does not work', async () => {
    await animate.countUp(0, 5, { ...quick, format: (n) => `n\n${n}` });
    await animate.countUp(0, 5, { ...quick, format: () => { throw new Error('no'); } });
    expect(screen.text()).toEqual(['n', '5', '5']);
  });

  it('does not repeat a gradient on every row it took', async () => {
    await animateGradient('z'.repeat(30), ['#ff0000', '#0000ff'], { infinite: false, duration: 100, fps: 60 });
    expect(screen.text()).toEqual(['z'.repeat(20), 'z'.repeat(10)]);
  });
});

describe('loaders and frames, the same', () => {
  const wait = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
  const long = 'z'.repeat(30);

  it('spins over text that takes two rows', async () => {
    const stop = loader.spin(long, { interval: 16 });
    await wait(60);
    stop('done', true);
    stop('twice');
    const dots = loader.dots(long, { interval: 16 });
    await wait(40);
    dots();
    const own = loader.custom(['a', 'b'], long, { interval: 16 });
    await wait(40);
    own();
    expect(screen.text()).toEqual(['✓ done']);
  });

  it('keeps a bar on one row', () => {
    loader.progress(10, long, { width: 10 });
    loader.progress(100, long, { width: 10 });
    expect(screen.text()).toEqual(['[██████████] 100% z…']);
  });

  it('stacks several, with a long one among them', async () => {
    const many = loader.multi({ interval: 16 });
    const [a, b] = [many.add('one'), many.add(long)];
    await wait(40);
    a.succeed('one!');
    b.text = `${long}!`;
    expect(screen.text().slice(0, 1)).toEqual(['✓ one!']);
    expect(screen.text()).toHaveLength(3);
    await wait(40);
    b.stop();
    b.update('late');
    expect([many.count(), screen.text()]).toEqual([0, []]);
  });

  it('plays frames that are not of a size', async () => {
    await frames.play([long, 'a\nb\nc', 'last\n'], { fps: 60 }).done;
    expect(screen.text()).toEqual(['last']);
  });

  it('morphs characters whole, and keeps the lines', () => {
    const steps = frames.morph('😀a\nb', '日本\nc', 5);
    expect([steps[0], steps.at(-1)]).toEqual(['😀a\nb', '日本\nc']);
    expect(steps.every((s) => s.split('\n').length === 2 && !/[\ud800-\udbff](?![\udc00-\udfff])/.test(s))).toBe(true);
    expect(frames.morph('ab', 'cd', 3, '')[1]).toMatch(/^[░abcd]{2}$/);
    expect(frames.morph('a\nb', 'cdefg', 9)[1]?.length).toBe(5);
  });

  it('shrinks a region without leaving rows behind', () => {
    const region = createLiveRegion();
    region.render(['a', 'b', 'c']);
    region.render(['a']);
    region.render([]);
    region.render(['z']);
    region.done();
    expect(screen.text()).toEqual(['z']);
  });

  it('lines up the bars of a group', () => {
    const lines: string[] = [];
    const group = createProgressGroup({ out: (s) => lines.push(s), width: 4 });
    group.add('a', 'x').add('b', '日本').render();
    const rows = stripAnsi(lines.join('')).split('\n');
    expect(rows.map((r) => visibleLen(r.slice(0, r.indexOf('░'))))).toEqual([6, 6]);
  });
});

describe('components.menu', () => {
  it('fits in the terminal, and follows the choice', async () => {
    const input = Object.assign(new EventEmitter(), { isTTY: true, resume: () => {}, setRawMode: () => {} });
    const items = Array.from({ length: 30 }, (_, i) => `item ${i}`);
    const answer = components.menu(items, { title: 'pick', input, output: { write: (s) => screen.write(s) } });
    await Promise.resolve();
    expect(screen.text()).toHaveLength(7);
    for (let i = 0; i < 12; i++) input.emit('data', 'j');
    expect(screen.text()[0]).toBe('pick');
    expect(screen.text().at(-1)).toBe('▶ item 12');
    input.emit('data', '\x1b[A');
    input.emit('data', '\x01');
    input.emit('data', '\r');
    expect(await answer).toBe(11);
    expect(screen.text()).toEqual([]);
  });
});

describe('text by how wide it is, not how long', () => {
  it('knows every escape, in one place', () => {
    for (const code of ['\x1b[4:3m', '\x1b[38:2::255:0:0m', '\x1b(B', '\x1b[>1u', '\x1bPq#0\x1b\\', '\x1b]0;t\x07', '\x1bD', '\x1b7']) {
      expect([visibleLen(`${code}abc`), stripAnsi(`${code}abc`), truncateAnsi(`${code}abc`, 3)]).toEqual([3, 'abc', `${code}abc`]);
    }
  });

  it('colours a character whole', () => {
    const family = '👩‍👩‍👧';
    expect(gradient(`${family}a`, ['#ff0000', '#0000ff'])).toContain(family);
    expect(gradient('\x1b[1mab', ['#ff0000', '#0000ff'])).not.toContain('\x1b[1m');
    const pieces: [string, boolean][] = [];
    walkText(`a\x1b[1m${family}\x1b`, (piece, isEscape) => pieces.push([piece, isEscape]));
    expect(pieces).toEqual([['a', false], ['\x1b[1m', true], [family, false], ['\x1b', false]]);
  });

  it('lines up labels in any script', () => {
    const starts = (text: string, mark: RegExp): number[] => (
      stripAnsi(text).split('\n').map((row) => visibleLen(row.slice(0, row.search(mark))))
    );
    expect(new Set(starts(histogram([{ label: '日本', value: 3 }, { label: 'ab', value: 3 }]), /█/)).size).toBe(1);
    expect(new Set(starts(heatmap([[9, 0], [9, 0]], { rowLabels: ['日本', 'abc'], ramp: [' ', '#'] }), /#/)).size).toBe(1);
    const watch = createStopwatch();
    watch.lap('日本');
    watch.lap('ab');
    expect(new Set(watch.report().split('\n').map(visibleLen)).size).toBe(1);
    const framed = withAxes(['....', '....'], { min: 0, max: 1, xLabels: ['日', '', '', 'b'], format: (v) => `${v}日` });
    expect(framed.slice(0, 2).map(visibleLen)).toEqual([9, 9]);
    expect(framed.join('\n')).toContain('日 b');
    const days = createActivity({ data: {}, end: '2026-12-29', weeks: 6, locale: 'ja' });
    const rows = days.spec.view?.({ focused: false, width: 40, height: 9 }) as string[];
    expect(new Set(starts(rows.slice(1, 7).join('\n'), /·/))).toEqual(new Set([3]));
  });

  it('gives a cell of several lines its rows', () => {
    const table = asciiTable([['h', 'x'], ['one\ntwo', 'a'], ['long enough\nb', 'c']], { maxWidth: 14 });
    const rows = stripAnsi(table).split('\n');
    expect(new Set(rows.map(visibleLen)).size).toBe(1);
    expect(rows).toHaveLength(8);
    expect(stripAnsi(asciiTable([['one two three', 'a']], { maxWidth: 12, wrap: true })).split('\n').length).toBeGreaterThan(3);
  });
});

describe('numbers nobody means', () => {
  it('says so, or gives nothing, and never hangs', () => {
    expect([distribute(9, Infinity), distribute(9, Number.NaN), distribute(Number.NaN, 2)]).toEqual([[], [], [0, 0]]);
    expect(() => rsGeneratorPoly(Infinity)).toThrow(/ANSIMAX_ECC_DEGREE/);
    expect(() => createScreenBuffer(0, 1e9)).toThrow(/ANSIMAX_BUFFER_TOO_LARGE/);
    expect(() => compositeLayers([], 1e9, 1e9)).toThrow(/ANSIMAX_BUFFER_TOO_LARGE/);
    expect(compositeLayers([], Number.NaN, 2)).toEqual([]);
    expect(() => createCanvas(1e9, 1e9)).toThrow(/ANSIMAX_CANVAS_TOO_LARGE/);
  });

  it('rounds a duration before it splits it', () => {
    expect([999, 999.7, 59_940, 59_960, 119_600, 3_599_400, 3_599_999, 7_260_000].map(formatDuration))
      .toEqual(['999ms', '1.0s', '59.9s', '1m 0s', '2m 0s', '59m 59s', '1h 0m', '2h 1m']);
  });

  it('writes a colour that is only in a corner of a band', () => {
    const red = { r: 255, g: 0, b: 0 };
    const blue = { r: 0, g: 0, b: 255 };
    const row = Array.from({ length: 12 }, (_, x) => (x === 9 ? blue : red));
    const image = encodeSixel([row, [blue, ...row.slice(1)]], { maxColors: 2 });
    // Row one is bit 1, row two bit 2: the tenth is blue in both.
    expect(image).toMatch(/#\d+A!8\?B\$/);
  });
});

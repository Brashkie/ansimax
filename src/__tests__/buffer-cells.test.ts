/**
 * The cell core and the renderer, judged by what a terminal ends up showing.
 *
 * Asserting on the bytes would pin a spelling. The claim worth pinning is that
 * applying them to the old screen gives the new one, whatever they are.
 */
import {
  UNKNOWN, adoptGrid, cloneGrid, createGrid, glyphBytes, gridRows, paintRow, rowText,
  setPoolLimit, transition,
} from '../buffer/cells.js';
import { compositeLayers, createFrameRenderer, renderFrame, sliceAnsi } from '../index.js';
import { createGridRenderer, emitGrid } from '../buffer/renderer.js';
import { visibleLen } from '../utils/helpers.js';
import { createTerminal, seeded } from './support/terminal.js';

const W = 36;
const H = 6;

const WORDS = ['ok', 'fail', '99%', '───', '日本', '한글', '🚀', 'é', '✓', 'Ａ'];
const CODES = [
  '31', '92', '44', '103', '38;5;200', '48;2;10;20;30', '38;2;1;2;3', '1', '2', '3', '4', '5', '7', '8',
  '9', '21', '53', '58;5;9', '58;2;1;2;3', '22', '23', '24', '25', '27', '28', '29', '39', '49', '55', '59', '0', '',
];
const randomRow = (pick: (n: number) => number): string => {
  let out = '';
  let used = 0;
  const room = pick(4) === 0 ? pick(W) : W;
  for (;;) {
    let text = (WORDS[pick(WORDS.length)] as string) + ' '.repeat(pick(3) === 0 ? pick(14) : pick(3));
    const w = visibleLen(text);
    if (used + w > room) return `${out}\x1b[0m`;
    used += w;
    if (pick(2) === 0) text = `\x1b[${CODES[pick(CODES.length)]};${CODES[pick(CODES.length)]}m${text}`;
    out += text;
  }
};
const whole = (rows: readonly string[]): string[] => {
  const term = createTerminal(W, H);
  rows.forEach((row, y) => {
    term.write(`\x1b[${y + 1};1H${row}\x1b[0m`);
  });
  return term.cells();
};
const padded = (row: string): string => row + ' '.repeat(W - visibleLen(row));

describe('renderFrame — a colour is not a column (v1.14.0)', () => {
  it('puts a change after a colour where it belongs', () => {
    const term = createTerminal(20, 1);
    const prev = ['\x1b[32mcpu\x1b[0m 10 mem 1'];
    const next = ['\x1b[32mcpu\x1b[0m 10 mem 2'];
    term.write(`\x1b[1;1H${prev[0]}`);
    term.write(renderFrame(prev, next));
    expect(term.text()).toEqual(['cpu 10 mem 2']);
  });

  it.each([1, 2, 3])('ends on the right screen after any sequence of frames (seed %i)', (seed) => {
    const pick = seeded(seed);
    for (const opts of [{}, { relativeMoves: true }, { moveCost: 7 }, { scroll: true }]) {
      const term = createTerminal(W, H);
      let prev: string[] = [];
      for (let f = 0; f < 60; f++) {
        const next = prev.length > 0 && pick(4) === 0
          ? [...prev.slice(1), padded(randomRow(pick))]
          : Array.from({ length: H }, (_, y) => (
            prev[y] !== undefined && pick(3) !== 0 ? prev[y] as string : padded(randomRow(pick))
          ));
        term.write(renderFrame(prev, next, opts));
        expect(term.cells()).toEqual(whole(next));
        prev = next;
      }
    }
  });
});

describe('createFrameRenderer', () => {
  it.each([1, 2, 3])('keeps a screen in step, over whatever was on it (seed %i)', (seed) => {
    const pick = seeded(seed + 10);
    for (const scroll of [false, true]) {
      const term = createTerminal(W, H, '#');
      const screen = createFrameRenderer({ width: W, height: H, scroll });
      let prev = Array.from({ length: H }, () => randomRow(pick));
      for (let f = 0; f < 80; f++) {
        term.write(screen.render(prev));
        expect(term.cells()).toEqual(whole(prev));
        prev = pick(3) === 0 ? [...prev.slice(pick(3)), randomRow(pick)].slice(0, H)
          : pick(5) === 0 ? prev.slice(0, 1 + pick(H))
            : Array.from({ length: H }, (_, y) => (
              prev[y] !== undefined && pick(3) !== 0 ? prev[y] as string : randomRow(pick)
            ));
      }
    }
  });

  it('scrolls in both directions for fewer bytes than rewriting', () => {
    const rows = Array.from({ length: 12 }, (_, i) => `row number ${i} of the log`);
    for (const next of [[...rows.slice(2), 'new', 'newer'], ['new', 'newer', ...rows.slice(0, 10)]]) {
      const term = createTerminal(40, 12);
      const screen = createFrameRenderer({ width: 40, height: 12, scroll: true });
      const plain = createFrameRenderer({ width: 40, height: 12 });
      term.write(screen.render(rows));
      plain.render(rows);
      const bytes = screen.render(next);
      term.write(bytes);
      expect(term.text()).toEqual(next);
      expect(bytes.length).toBeLessThan(plain.render(next).length / 3);
    }
  });

  it('clears what got shorter and what went away, and nothing it never drew on', () => {
    const term = createTerminal(12, 4, '#');
    const screen = createFrameRenderer({ width: 12, height: 4 });
    term.write(screen.render(['count: 10', 'a', 'b']));
    term.write(screen.render(['count: 9']));
    expect(term.text()).toEqual(['count: 9', '', '', '############']);
    expect(screen.render(['count: 9'])).toBe('');
    expect(screen.rows()[0]).toBe('count: 9    ');
  });

  it('draws where it is told to', () => {
    const screen = createFrameRenderer({ width: 5, height: 1, originRow: 2, originCol: 3, scroll: true });
    screen.render(['aaaaa']);
    expect(screen.render(['aabaa'])).toBe('\x1b[3;6Hb');
  });

  it('starts over after a reset or a resize, and shrugs at nonsense', () => {
    const screen = createFrameRenderer({ width: 5, height: 1 });
    screen.render(['hello']);
    screen.reset();
    expect(screen.render(['hello'])).toBe('\x1b[1Hhello');
    screen.resize(3, 2);
    expect(screen.render(['hello', 'x'])).toContain('hel');
    expect(screen.rows()).toEqual(['hel', 'x  ']);
    expect(screen.render(null as unknown as string[])).not.toBe('');
    expect(screen.render([7 as unknown as string, 'x'])).toContain('x');
    expect(createFrameRenderer({ width: Number.NaN, height: -1 }).render(['x'])).toBe('');
  });

  it('believes a damage report only about the frame on screen', () => {
    const screen = createGridRenderer({ width: 4, height: 2 });
    const first = createGrid(4, 2);
    paintRow(first, 'one', 0, 0);
    screen.show(first);
    const next = cloneGrid(first) as ReturnType<typeof createGrid>;
    paintRow(next, 'two', 0, 1);
    // Row 1 changed and the report denies it: believed, because the base is right.
    expect(screen.show(next, 2, { base: first, dirty: new Uint8Array(2) })).toBe('');
    const third = cloneGrid(next) as ReturnType<typeof createGrid>;
    paintRow(third, 'six', 0, 1);
    // Reported against some other frame, so every row is looked at.
    expect(screen.show(third, 2, { base: first, dirty: new Uint8Array(2) })).toContain('six');
  });
});

describe('the shortest way across a gap', () => {
  it('is found by deciding each gap on its own', () => {
    // Every way of crossing every gap, against the one that was chosen.
    const pick = seeded(4);
    for (let round = 0; round < 300; round++) {
      const row = (): string => Array.from({ length: 24 }, () => (
        pick(5) === 0 ? `\x1b[3${1 + pick(3)}m${'ab'[pick(2)]}` : 'ab'[pick(2)]
      )).join('');
      const prev = createGrid(24, 1);
      const next = createGrid(24, 1);
      paintRow(prev, row(), 0, 0);
      paintRow(next, row(), 0, 0);
      const bytes = emitGrid(prev, next, {
        originRow: 0, originCol: 0, flat: null, relative: false, compact: true,
      }).length;

      const changed = [...next.glyphs].map((g, x) => (
        g !== prev.glyphs[x] || next.styles[x] !== prev.styles[x]
      ));
      // best[x][s]: fewest bytes with every change before x written, the cursor
      // at x and the pen in style s.
      let best = new Map<number, number>();
      let answer = 0;
      if (changed.includes(true)) {
        answer = Number.POSITIVE_INFINITY;
        const last = changed.lastIndexOf(true);
        const first = changed.indexOf(true);
        const at: Map<number, number>[] = Array.from({ length: 25 }, () => new Map());
        (at[first] as Map<number, number>).set(0, first === 0 ? 4 : `\x1b[1;${first + 1}H`.length);
        for (let x = first; x <= last; x++) {
          best = at[x] as Map<number, number>;
          for (const [style, cost] of best) {
            const to = next.styles[x] as number;
            const wrote = cost + transition(next.pool, style, to).length + 1;
            const here = at[x + 1] as Map<number, number>;
            here.set(to, Math.min(here.get(to) ?? Number.POSITIVE_INFINITY, wrote));
            let stop = x;
            while (!(changed[stop] as boolean)) {
              stop++;
              const jump = at[stop] as Map<number, number>;
              jump.set(style, Math.min(jump.get(style) ?? Number.POSITIVE_INFINITY, cost + `\x1b[${stop + 1}G`.length));
            }
          }
        }
        for (const [style, cost] of at[last + 1] as Map<number, number>) {
          answer = Math.min(answer, cost + transition(next.pool, style, 0).length);
        }
      }
      expect(bytes).toBe(answer);
    }
  });
});

describe('painting a row', () => {
  const paint = (text: string, width = 12, x = 0, opts = {}): string => {
    const grid = createGrid(width, 1);
    paintRow(grid, text, x, 0, opts);
    return rowText(grid, 0);
  };

  it('spells a style one way however it was written', () => {
    expect(paint('\x1b[1;31ma\x1b[1m\x1b[31mb\x1b[0;31;1mc', 3)).toBe('\x1b[1;31mabc\x1b[0m');
    expect(paint('\x1b[38:2:1:2:3ma\x1b[38:2::1:2:3mb\x1b[38;2;1;2;3mc', 3)).toBe('\x1b[38;2;1;2;3mabc\x1b[0m');
    expect(paint('\x1b[38:5:9ma\x1b[38;5;9mb', 2)).toBe('\x1b[38;5;9mab\x1b[0m');
    expect(paint('\x1b[4:3ma', 1)).toBe('\x1b[4:3ma\x1b[0m');
    expect(paint('\x1b[38;9;1ma\x1b[38;2ma', 2)).toContain('a');
    expect(paint('\x1b[999ma', 1)).toBe('a');
  });

  it('keeps links, images and other sequences with the glyph they came before', () => {
    expect(paint('\x1b]8;;http://a\x07ab\x1b]8;;\x07c', 3)).toBe('\x1b]8;;http://a\x1b\\ab\x1b]8;;\x1b\\c');
    expect(paint('\x1b]8;;http://a\x1b\\a\x1b]8;;\x1b\\', 1)).toContain('http://a');
    expect(paint('\x1b_Gx\x1b\\ab', 2)).toBe('\x1b_Gx\x1b\\ab');
    expect(paint('\x1b[2Ka\x1b7', 2)).toBe('\x1b[2Ka\x1b7 ');
    expect(paint('\x1bPunfinished', 2)).toBe('  ');
    expect(paint('\x1b[2K\u0301', 2)).toContain('\x1b[2K');
  });

  it('gives control bytes a blank and stray marks nothing', () => {
    expect(paint('a\tb\x07c', 5)).toBe('a b c');
    expect(paint('\u0301a', 2)).toBe('a ');
    expect(paint('e\u0301x', 2)).toBe('e\u0301x');
    expect(paint('\u{E0100}\u0301a', 2)).toBe('a ');
  });

  it('never draws half a wide glyph', () => {
    expect(paint('a日b', 2)).toBe('a ');
    expect(paint('日本', 4, -1)).toBe(' 本 ');
    expect(paint('日', 4, 1, { from: 2 })).toBe('    ');
    expect(paint('日', 4, 1, { from: 2, to: 2 })).toBe('    ');
    const grid = createGrid(4, 1);
    paintRow(grid, '日本', 0, 0);
    paintRow(grid, 'x', 1, 0);
    expect(rowText(grid, 0)).toBe(' x本');
    paintRow(grid, '語', 1, 0);
    expect(rowText(grid, 0)).toBe(' 語 ');
    paintRow(grid, '本', 2, 0, { to: 3 });
    expect(rowText(grid, 0)).toBe('    ');
    paintRow(grid, '日', 1, 0);
    paintRow(grid, '本', 0, 0, { from: 1 });
    expect(rowText(grid, 0)).toBe('    ');
    expect(sliceAnsi('a日b', 0, 2)).toBe('a');
    expect(paintRow(grid, 'x', 0, 5)).toBe(0);
  });

  it('counts the bytes a glyph is sent as', () => {
    const grid = createGrid(6, 1);
    paintRow(grid, 'aé日🚀', 0, 0);
    expect([0, 1, 2, 4].map((x) => glyphBytes(grid.pool, grid.glyphs[x] as number))).toEqual([1, 2, 3, 4]);
    paintRow(grid, '👨‍👩‍👧', 0, 0);
    expect(glyphBytes(grid.pool, grid.glyphs[0] as number)).toBe(18);
  });

  it('redraws what follows a glyph the terminal may size differently', () => {
    const screen = createFrameRenderer({ width: 10, height: 1 });
    screen.render(['ab cdefghi']);
    // Cleared first, then placed, then the rest from a stated column.
    expect(screen.render(['⚠️ cdefghi'])).toBe('\x1b[1H\x1b[2X⚠️\x1b[3G ');
    const wide = createFrameRenderer({ width: 10, height: 1 });
    wide.render(['ab cdefghi']);
    expect(wide.render(['👨‍👩‍👧 cdefghi'])).toBe('\x1b[1H\x1b[2X👨‍👩‍👧\x1b[3G cde');
  });
});

describe('compositing', () => {
  it('places by columns, so a wide glyph under a popup does not shift it', () => {
    expect(compositeLayers([
      { content: ['日本語日本語'] }, { content: ['[x]'], x: 3, z: 1 },
    ], 12, 1)).toEqual(['日 [x]日本語']);
  });

  it('fills, and lets the chosen character through', () => {
    expect(compositeLayers([{ content: ['a.b'] }], 4, 1, { fill: '-', transparent: '.' })).toEqual(['a-b-']);
    expect(compositeLayers([{ content: ['a b'] }], 4, 1, { fill: '-', transparent: '' })).toEqual(['a b-']);
    expect(compositeLayers([], 0, 3)).toEqual([]);
  });
});

describe('the pool', () => {
  it('is replaced when it is full, and frames cross over', () => {
    const was = setPoolLimit(3);
    try {
      const term = createTerminal(8, 1);
      const screen = createFrameRenderer({ width: 8, height: 1 });
      for (let i = 0; i < 40; i++) {
        const row = `\x1b[38;5;${i}m${i}\x1b[0m e\u0301👨‍👩‍👧`;
        term.write(screen.render([row]));
        expect(term.text()[0]).toBe(`${i} e\u0301👨‍👩‍👧`);
      }
      const old = createGrid(2, 1);
      paintRow(old, '\x1b[1ma\x1b[2mb\x1b[3mc\x1b[4md', 0, 0);
      for (let i = 0; i < 9; i++) paintRow(old, `\x1b[38;5;${100 + i}mz`, 0, 0);
      expect(cloneGrid(old)).toBeNull();
      old.glyphs[1] = UNKNOWN;
      const fresh = createGrid(2, 1);
      expect(adoptGrid(old, fresh.pool).glyphs[1]).toBe(UNKNOWN);
      expect(gridRows(fresh)).toEqual(['  ']);
    } finally {
      setPoolLimit(was);
    }
  });
});

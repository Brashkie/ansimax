import { createScreenBuffer, renderFrame, renderFrameCost, compositeLayers } from '../buffer/index.js';

describe('createScreenBuffer (v1.8.0)', () => {
  it('starts filled with the fill char and reports its dimensions', () => {
    const b = createScreenBuffer(4, 2);
    expect(b.width).toBe(4);
    expect(b.height).toBe(2);
    expect(b.rows()).toEqual(['    ', '    ']);
    expect(b.toString()).toBe('    \n    ');
  });

  it('honors a custom fill character (first code point only)', () => {
    expect(createScreenBuffer(3, 1, '.').row(0)).toBe('...');
    expect(createScreenBuffer(3, 1, 'ab').row(0)).toBe('aaa');
  });

  it('set writes one cell and ignores out-of-bounds', () => {
    const b = createScreenBuffer(3, 2);
    b.set(1, 0, 'X');
    expect(b.row(0)).toBe(' X ');
    b.set(-1, 0, 'Z');
    b.set(9, 9, 'Z');
    expect(b.rows()).toEqual([' X ', '   ']);
  });

  it('text writes a string left to right, clipped to the width', () => {
    const b = createScreenBuffer(5, 1);
    b.text(0, 0, 'hello world');
    expect(b.row(0)).toBe('hello');
  });

  it('text starting mid-row clips the tail', () => {
    const b = createScreenBuffer(6, 1);
    b.text(3, 0, 'abcd');
    expect(b.row(0)).toBe('   abc');
  });

  it('text ignores an out-of-range row', () => {
    const b = createScreenBuffer(4, 2);
    b.text(0, 9, 'abc');   // y past the bottom
    b.text(0, -1, 'abc');  // y above the top
    expect(b.rows()).toEqual(['    ', '    ']);
  });

  it('clear resets every cell', () => {
    const b = createScreenBuffer(3, 2);
    b.text(0, 0, 'xy');
    b.clear('.');
    expect(b.rows()).toEqual(['...', '...']);
    b.clear();
    expect(b.rows()).toEqual(['   ', '   ']);
  });

  it('row/toString are empty/safe out of bounds', () => {
    const b = createScreenBuffer(2, 1);
    expect(b.row(5)).toBe('');
    expect(b.row(-1)).toBe('');
  });

  it('handles zero dimensions', () => {
    const b = createScreenBuffer(0, 0);
    expect(b.rows()).toEqual([]);
    expect(b.toString()).toBe('');
  });
});

describe('renderFrame (v1.8.0)', () => {
  it('returns "" when nothing changed', () => {
    expect(renderFrame(['abc', 'def'], ['abc', 'def'])).toBe('');
  });

  it('rewrites only the changed run with a cursor move', () => {
    const out = renderFrame(['health: 100'], ['health:  90']);
    // Only cols 8–9 differ ("1 0" → " 9"); the trailing "0" is unchanged, so
    // the run is cols 8–9 (0-based) → CSI 1;9H then " 9".
    expect(out).toBe('\x1b[1;9H 9');
  });

  it('is cheaper than a full redraw', () => {
    const prev = ['health: 100', 'mana:    50'];
    const next = ['health:  90', 'mana:    50'];
    const diffBytes = renderFrameCost(prev, next);
    const fullBytes = next.join('').length;
    expect(diffBytes).toBeLessThan(fullBytes);
  });

  it('draws a grown frame\'s new rows in full', () => {
    expect(renderFrame(['a'], ['a', 'new'])).toBe('\x1b[2;1Hnew');
  });

  it('emits nothing for shrunk rows (caller clears)', () => {
    expect(renderFrame(['a', 'b'], ['a'])).toBe('');
  });

  it('applies originRow / originCol offsets', () => {
    expect(renderFrame(['xx'], ['yx'], { originRow: 5, originCol: 3 }))
      .toBe('\x1b[6;4Hy');
  });

  it('respects moveCost when merging runs on a row', () => {
    // Two 1-char changes 3 apart: merged, because crossing three unchanged
    // cells with an absolute move costs more than overwriting them.
    expect(renderFrame(['aXbcdY'], ['a_bcd_'])).toBe('\x1b[1;2H_bcd_');
    // At moveCost 0 they stay separate — two runs, two moves.
    const sep = renderFrame(['aXbcdY'], ['a_bcd_'], { moveCost: 0 });
    expect(sep).toBe('\x1b[1;2H_\x1b[1;6H_');
  });

  it('positions every run absolutely by default', () => {
    // The default restates the coordinate for each run. It costs a few bytes
    // more than a relative move and is self-correcting, which is the trade
    // this makes unless told otherwise.
    expect(renderFrame(['aXb'], ['_X_'], { moveCost: 0 }))
      .toBe('\x1b[1;1H_\x1b[1;3H_');
  });

  it('crosses a gap with a relative move when asked to', () => {
    const relative = renderFrame(
      [`a${'.'.repeat(40)}b`], [`_${'.'.repeat(40)}_`],
      { moveCost: 0, relativeMoves: true },
    );
    expect(relative).toBe('\x1b[1;1H_\x1b[40C_');
    expect(relative.length).toBeLessThan(
      renderFrame([`a${'.'.repeat(40)}b`], [`_${'.'.repeat(40)}_`], { moveCost: 0 }).length,
    );
  });

  it('uses the parameterless CUF for a gap of exactly one column', () => {
    // `ESC [ C` means one column and saves the byte `ESC [ 1 C` would spend.
    expect(renderFrame(['aXb'], ['_X_'], { moveCost: 0, relativeMoves: true }))
      .toBe('\x1b[1;1H_\x1b[C_');
  });

  it('falls back to an absolute move when the gap runs backwards', () => {
    // Rows are diffed left to right so this cannot arise from `diffRow`, but
    // the guard is what keeps the relative move honest.
    expect(renderFrame(['ab'], ['cd'], { moveCost: 0, relativeMoves: true }))
      .toBe('\x1b[1;1Hcd');
  });

  it('merges by the cost of the move it is going to emit', () => {
    // Absolute: a five-column gap is cheaper to overwrite than to jump.
    expect(renderFrame(['aXXXXXb'], ['_XXXXX_'])).toBe('\x1b[1;1H_XXXXX_');
    // Relative: the same gap is now worth jumping, and the runs stay apart.
    expect(renderFrame(['aXXXXXb'], ['_XXXXX_'], { relativeMoves: true }))
      .toBe('\x1b[1;1H_\x1b[5C_');
    // A four-column gap is a tie even relatively, and a tie goes to
    // overwriting — the same bytes, one escape sequence fewer.
    expect(renderFrame(['aXXXXb'], ['_XXXX_'], { relativeMoves: true }))
      .toBe('\x1b[1;1H_XXXX_');
  });

  it('places a run by display width, not by character index', () => {
    // A wide glyph occupies two columns, so the run after it is two columns
    // further along than its index says. Getting this wrong put every run
    // after a CJK character or an emoji in the wrong place (v1.10.3).
    expect(renderFrame([`A日${'.'.repeat(8)}B`], [`_日${'.'.repeat(8)}_`]))
      .toBe('\x1b[1;1H_\x1b[1;12H_');
    expect(renderFrame([`A🎉${'.'.repeat(8)}B`], [`_🎉${'.'.repeat(8)}_`]))
      .toBe('\x1b[1;1H_\x1b[1;12H_');
  });

  it('rewrites the rest of a row when a glyph changes width', () => {
    // 'b' is one column and '本' is two, so everything after it has moved —
    // the diff calls those cells unchanged because their characters are, but
    // they are no longer in the columns they were.
    expect(renderFrame(['ab.cd'], ['a本.cd'])).toBe('\x1b[1;2H本.cd');
    // and the other way round
    expect(renderFrame(['a本.cd'], ['ab.cd'])).toBe('\x1b[1;2Hb.cd');
  });

  it('leaves a row alone when the widths line up', () => {
    // Two wide glyphs swapped: same columns, so only the one cell is written.
    expect(renderFrame(['a本.cd'], ['a語.cd'])).toBe('\x1b[1;2H語');
  });
});

describe('compositeLayers (v1.8.1)', () => {
  it('paints a floating layer over a background', () => {
    const bg = { content: ['..........', '..........', '..........'], z: 0 };
    const card = { content: ['+--+', '|hi|', '+--+'], x: 3, y: 0, z: 1 };
    expect(compositeLayers([bg, card], 10, 3)).toEqual([
      '...+--+...',
      '...|hi|...',
      '...+--+...',
    ]);
  });

  it('higher z wins regardless of array order', () => {
    const a = { content: ['AAA'], z: 5 };
    const b = { content: ['BBB'], z: 1 };
    expect(compositeLayers([a, b], 3, 1)).toEqual(['AAA']);
  });

  it('treats a space as transparent — lower layers show through', () => {
    const base = { content: ['#####'], z: 0 };
    const top = { content: ['X X'], x: 1, z: 1 };
    expect(compositeLayers([base, top], 5, 1)).toEqual(['#X#X#']);
  });

  it('transparent:"" makes every cell opaque', () => {
    const base = { content: ['#####'], z: 0 };
    const top = { content: ['X X'], x: 1, z: 1 };
    expect(compositeLayers([base, top], 5, 1, { transparent: '' })).toEqual(['#X X#']);
  });

  it('clips layers to the frame (negative x, overflow y)', () => {
    expect(compositeLayers([{ content: ['ABCDEFG'], x: -2, y: 0 }], 4, 1)).toEqual(['CDEF']);
    expect(compositeLayers([{ content: ['a', 'b', 'c'] }, { content: ['Z'], y: 9 }], 1, 2))
      .toEqual(['a', 'b']);
  });

  it('breaks z ties by array order (painter order)', () => {
    expect(compositeLayers([{ content: ['11'] }, { content: ['22'] }], 2, 1)).toEqual(['22']);
  });

  it('uses a custom fill for uncovered cells', () => {
    expect(compositeLayers([{ content: ['X'], x: 2 }], 4, 1, { fill: '.' })).toEqual(['..X.']);
  });

  it('returns [] for zero dimensions', () => {
    expect(compositeLayers([{ content: ['x'] }], 0, 0)).toEqual([]);
  });

  it('defaults x/y/z to 0', () => {
    expect(compositeLayers([{ content: ['ab'] }], 2, 1)).toEqual(['ab']);
  });
});

// ─────────────────────────────────────────────
//  v1.9.5 — dimension guards
//
//  `Math.max(0, Math.floor(x))` did not sanitize these: `Math.max(0, NaN)` is
//  `NaN`, so `new Array(NaN)` threw a bare RangeError, and a finite-but-absurd
//  width allocated until the process died with an out-of-memory abort. Both
//  are plain `number`s, so valid types could reach either outcome.
// ─────────────────────────────────────────────
describe('createScreenBuffer dimension guards (v1.9.5)', () => {
  it('treats a non-finite dimension as 0 instead of throwing', () => {
    expect(createScreenBuffer(Number.NaN, 5).width).toBe(0);
    expect(createScreenBuffer(5, Number.NaN).height).toBe(0);
    expect(createScreenBuffer(Number.POSITIVE_INFINITY, 5).width).toBe(0);
    expect(createScreenBuffer(5, Number.POSITIVE_INFINITY).height).toBe(0);
  });

  it('keeps a non-finite width usable rather than broken', () => {
    const buf = createScreenBuffer(Number.NaN, 3);
    expect(buf.rows()).toHaveLength(3);
    expect(() => buf.set(0, 0, 'x')).not.toThrow();
    expect(buf.toString()).toBe('\n\n');
  });

  it('matches the long-standing behavior for negative dimensions', () => {
    expect(createScreenBuffer(-1, 5).width).toBe(0);
    expect(createScreenBuffer(5, -1).height).toBe(0);
  });

  it('rejects an absurd size with a readable error instead of an OOM abort', () => {
    expect(() => createScreenBuffer(1e9, 1)).toThrow(/ANSIMAX_BUFFER_TOO_LARGE/);
    expect(() => createScreenBuffer(3000, 3000)).toThrow(RangeError);
    expect(() => createScreenBuffer(1e9, 1)).toThrow(/1000000000 cells/);
  });

  it('still allows a generously large buffer', () => {
    expect(() => createScreenBuffer(1000, 1000)).not.toThrow();
    expect(createScreenBuffer(2000, 2000).width).toBe(2000);
  });

  it('truncates fractional dimensions as before', () => {
    const buf = createScreenBuffer(2.9, 2.9);
    expect(buf.width).toBe(2);
    expect(buf.height).toBe(2);
  });
});

describe('renderFrame — relative moves on the measured path (v1.10.4)', () => {
  // A row of plain ASCII takes the fast path, where a column is an index. The
  // measured path is the one that converts indices to columns by weighing
  // glyphs, and it has its own relative-move arithmetic — so it needs its own
  // test, with a row the fast path will not touch.
  const prev = `日${'a'.repeat(12)}日`;
  const next = `本${'a'.repeat(12)}本`;

  it('reaches a later run with a relative move, counting columns not characters', () => {
    // The gap is 12 *columns*: one wide glyph plus twelve narrow ones is 14
    // columns, and the second run starts at column 14 having left the cursor
    // at column 2. Counting characters would have said 13.
    expect(renderFrame([prev], [next], { relativeMoves: true }))
      .toBe('\x1b[1;1H本\x1b[12C本');
  });

  it('restates the position without relative moves', () => {
    expect(renderFrame([prev], [next])).toBe('\x1b[1;1H本\x1b[1;15H本');
  });

  it('prefers the absolute move when it is no longer', () => {
    // Column 1 is `\x1b[1;2H` at six bytes and `\x1b[C` at three, but a
    // three-digit gap costs six too — and the tie goes to the absolute one,
    // because it is self-correcting.
    const wideRow = `日${'a'.repeat(200)}日`;
    const changed = `本${'a'.repeat(200)}本`;
    const out = renderFrame([wideRow], [changed], { relativeMoves: true });
    expect(out).toContain('\x1b[1;1H本');
    expect(out.endsWith('本')).toBe(true);
  });
});

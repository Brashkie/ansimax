import {
  applySelection, clipboardEscape, isSelectionEmpty, normalizeSelection,
  selectionSpans, selectionText,
} from '../buffer/selection.js';
import { stripAnsi } from '../utils/helpers.js';

const widths = [10, 10, 10];

describe('selectionSpans (v1.12.0)', () => {
  it('fills a stream selection the way an editor does', () => {
    expect(selectionSpans({ anchor: { x: 3, y: 0 }, head: { x: 5, y: 2 } }, widths)).toEqual([
      { y: 0, start: 3, end: 10 },
      { y: 1, start: 0, end: 10 },
      { y: 2, start: 0, end: 5 },
    ]);
  });

  it('is the same selection dragged either way', () => {
    const down = selectionSpans({ anchor: { x: 3, y: 0 }, head: { x: 5, y: 2 } }, widths);
    const up = selectionSpans({ anchor: { x: 5, y: 2 }, head: { x: 3, y: 0 } }, widths);
    expect(up).toEqual(down);
  });

  it('cuts a rectangle in block mode, whichever corner it started from', () => {
    const expected = [
      { y: 0, start: 3, end: 5 },
      { y: 1, start: 3, end: 5 },
      { y: 2, start: 3, end: 5 },
    ];
    expect(selectionSpans({ anchor: { x: 3, y: 0 }, head: { x: 5, y: 2 }, mode: 'block' }, widths))
      .toEqual(expected);
    expect(selectionSpans({ anchor: { x: 5, y: 2 }, head: { x: 3, y: 0 }, mode: 'block' }, widths))
      .toEqual(expected);
  });

  it('takes whole rows in line mode', () => {
    expect(selectionSpans({ anchor: { x: 4, y: 1 }, head: { x: 7, y: 1 }, mode: 'line' }, widths))
      .toEqual([{ y: 1, start: 0, end: 10 }]);
  });

  it('stops at each row’s own width', () => {
    expect(selectionSpans({ anchor: { x: 0, y: 0 }, head: { x: 9, y: 1 } }, [3, 10]))
      .toEqual([{ y: 0, start: 0, end: 3 }, { y: 1, start: 0, end: 9 }]);
  });

  it('skips rows a block selection does not reach into', () => {
    expect(selectionSpans({ anchor: { x: 5, y: 0 }, head: { x: 8, y: 1 }, mode: 'block' }, [3, 10]))
      .toEqual([{ y: 1, start: 5, end: 8 }]);
  });

  it('clamps a selection that runs past the content', () => {
    expect(selectionSpans({ anchor: { x: 0, y: 1 }, head: { x: 99, y: 99 } }, widths))
      .toEqual([{ y: 1, start: 0, end: 10 }, { y: 2, start: 0, end: 10 }]);
  });

  it('answers nothing for an empty or out-of-range request', () => {
    expect(selectionSpans({ anchor: { x: 0, y: 0 }, head: { x: 1, y: 0 } }, [])).toEqual([]);
    expect(selectionSpans({ anchor: { x: 0, y: 5 }, head: { x: 1, y: 7 } }, widths)).toEqual([]);
    expect(selectionSpans({ anchor: { x: 0, y: 0 }, head: { x: 0, y: 0 } }, widths)).toEqual([]);
  });

  it('treats a zero-width row as contributing nothing', () => {
    expect(selectionSpans({ anchor: { x: 0, y: 0 }, head: { x: 5, y: 1 } }, [0, 10]))
      .toEqual([{ y: 1, start: 0, end: 5 }]);
  });

  it('coerces nonsense coordinates rather than throwing', () => {
    expect(selectionSpans(
      { anchor: { x: Number.NaN, y: 0 }, head: { x: 4, y: 0 } },
      widths,
    )).toEqual([{ y: 0, start: 0, end: 4 }]);
    expect(selectionSpans(
      { anchor: { x: 0, y: 0 }, head: { x: 4, y: 0 } },
      undefined as unknown as number[],
    )).toEqual([]);
    expect(selectionSpans({ anchor: { x: 0, y: 0 }, head: { x: 4, y: 0 } }, [Number.NaN]))
      .toEqual([]);
  });
});

describe('normalizeSelection and isSelectionEmpty (v1.12.0)', () => {
  it('puts the ends in reading order', () => {
    expect(normalizeSelection({ anchor: { x: 5, y: 2 }, head: { x: 1, y: 0 } }))
      .toEqual({ from: { x: 1, y: 0 }, to: { x: 5, y: 2 } });
    expect(normalizeSelection({ anchor: { x: 7, y: 1 }, head: { x: 2, y: 1 } }))
      .toEqual({ from: { x: 2, y: 1 }, to: { x: 7, y: 1 } });
  });

  it('fills in missing coordinates with zero', () => {
    expect(normalizeSelection({} as never)).toEqual({ from: { x: 0, y: 0 }, to: { x: 0, y: 0 } });
  });

  it('calls a collapsed selection empty, but not a line selection', () => {
    expect(isSelectionEmpty({ anchor: { x: 3, y: 1 }, head: { x: 3, y: 1 } })).toBe(true);
    expect(isSelectionEmpty({ anchor: { x: 3, y: 1 }, head: { x: 4, y: 1 } })).toBe(false);
    // A line selection of one row covers that row, collapsed ends or not.
    expect(isSelectionEmpty({ anchor: { x: 3, y: 1 }, head: { x: 3, y: 1 }, mode: 'line' }))
      .toBe(false);
  });
});

describe('applySelection (v1.12.0)', () => {
  it('inverts the selected run and leaves the rest alone', () => {
    const rows = ['hello world'];
    const drawn = applySelection(rows, { anchor: { x: 6, y: 0 }, head: { x: 11, y: 0 } });
    expect(drawn[0]).toBe('hello \x1b[7mworld\x1b[27m');
    expect(stripAnsi(drawn[0] as string)).toBe('hello world');
  });

  it('returns untouched rows by reference, so the differ sees no change', () => {
    const rows = ['one', 'two', 'three'];
    const drawn = applySelection(rows, { anchor: { x: 0, y: 0 }, head: { x: 2, y: 0 } });
    expect(drawn[1]).toBe(rows[1]);
    expect(drawn[2]).toBe(rows[2]);
    expect(drawn[0]).not.toBe(rows[0]);
  });

  it('keeps the colours a row already carried', () => {
    const rows = ['\x1b[31mred text\x1b[39m'];
    const drawn = applySelection(rows, { anchor: { x: 0, y: 0 }, head: { x: 3, y: 0 } });
    expect(stripAnsi(drawn[0] as string)).toBe('red text');
    expect(drawn[0]).toContain('\x1b[31m');
    expect(drawn[0]).toContain('\x1b[7m');
  });

  it('takes a different pair of escapes', () => {
    const drawn = applySelection(['abc'], { anchor: { x: 0, y: 0 }, head: { x: 2, y: 0 } }, {
      open: '<', close: '>',
    });
    expect(drawn[0]).toBe('<ab>c');
  });

  it('returns a copy when nothing is selected, and [] for no rows', () => {
    const rows = ['a', 'b'];
    const same = applySelection(rows, { anchor: { x: 0, y: 0 }, head: { x: 0, y: 0 } });
    expect(same).toEqual(rows);
    expect(same).not.toBe(rows);
    expect(applySelection(undefined as unknown as string[], { anchor: { x: 0, y: 0 }, head: { x: 1, y: 0 } }))
      .toEqual([]);
  });

  it('leaves a row that is not a string exactly as it found it', () => {
    const rows = ['ok', 42 as unknown as string];
    const drawn = applySelection(rows, { anchor: { x: 0, y: 0 }, head: { x: 2, y: 1 } });
    expect(drawn[1]).toBe(rows[1]);
    expect(drawn[0]).toBe('\x1b[7mok\x1b[27m');
  });
});

describe('selectionText (v1.12.0)', () => {
  it('reads back what was selected, without the escapes', () => {
    const rows = ['alpha beta', 'gamma delta'];
    expect(selectionText(rows, { anchor: { x: 6, y: 0 }, head: { x: 5, y: 1 } }))
      .toBe('beta\ngamma');
  });

  it('gives one line per row for a block selection', () => {
    const rows = ['abcdef', 'ghijkl', 'mnopqr'];
    expect(selectionText(rows, { anchor: { x: 2, y: 0 }, head: { x: 4, y: 2 }, mode: 'block' }))
      .toBe('cd\nij\nop');
  });

  it('strips colour from what goes on the clipboard', () => {
    expect(selectionText(['\x1b[32mgreen\x1b[39m'], { anchor: { x: 0, y: 0 }, head: { x: 5, y: 0 } }))
      .toBe('green');
  });

  it('is empty when nothing is selected', () => {
    expect(selectionText(['abc'], { anchor: { x: 1, y: 0 }, head: { x: 1, y: 0 } })).toBe('');
    expect(selectionText(undefined as unknown as string[], { anchor: { x: 0, y: 0 }, head: { x: 1, y: 0 } }))
      .toBe('');
  });

  it('skips a row that is not a string, because it measures nothing', () => {
    const rows = [1 as unknown as string, 'ok'];
    expect(selectionText(rows, { anchor: { x: 0, y: 0 }, head: { x: 2, y: 1 } })).toBe('ok');
  });
});

describe('clipboardEscape (v1.12.0)', () => {
  it('writes OSC 52 with base64 of the UTF-8 bytes', () => {
    expect(clipboardEscape('hi')).toBe('\x1b]52;c;aGk=\x07');
  });

  it('agrees with Buffer over ASCII, accents, CJK and astral characters', () => {
    const strings = ['', 'a', 'ab', 'abc', 'abcd', 'ñ', '日本語', '😀', 'mixed ñ 日 😀 text'];
    for (const text of strings) {
      const encoded = clipboardEscape(text).slice('\x1b]52;c;'.length, -1);
      expect(encoded).toBe(Buffer.from(text, 'utf8').toString('base64'));
    }
  });

  it('substitutes U+FFFD for a lone surrogate, as every UTF-8 encoder does', () => {
    // A JavaScript string may hold an unpaired surrogate; UTF-8 has no
    // encoding for one. Emitting its own value would be CESU-8, which no
    // other program decodes the same way.
    const lone = 'a\ud800b';
    const encoded = clipboardEscape(lone).slice('\x1b]52;c;'.length, -1);
    expect(encoded).toBe(Buffer.from(lone, 'utf8').toString('base64'));
    expect(Buffer.from(encoded, 'base64').toString('utf8')).toBe('a�b');
  });

  it('wraps for tmux and doubles every escape inside the wrapper', () => {
    expect(clipboardEscape('hi', { tmux: true }))
      .toBe('\x1bPtmux;\x1b\x1b]52;c;aGk=\x07\x1b\\');
  });

  it('targets the primary selection when asked', () => {
    expect(clipboardEscape('hi', { target: 'p' })).toBe('\x1b]52;p;aGk=\x07');
    expect(clipboardEscape('hi', { target: 'x' as 'c' })).toBe('\x1b]52;c;aGk=\x07');
  });

  it('coerces a non-string to empty', () => {
    expect(clipboardEscape(null as unknown as string)).toBe('\x1b]52;c;\x07');
  });
});

describe('compositeLayers — escape sequences are not cells (v1.13.0)', () => {
  it('places a styled row by its visible cells', async () => {
    const { compositeLayers } = await import('../buffer/index.js');
    const { visibleLen } = await import('../utils/helpers.js');
    // On 1.12.2 `[...row]` split this into code points, so each character of
    // the SGR sequence ate a cell and six cells composited as two.
    const styled = [{ content: ['\x1b[7mabcdef\x1b[27m'], x: 0, y: 0 }];
    const [row] = compositeLayers(styled, 6, 1);
    expect(visibleLen(row as string)).toBe(6);
    expect(row).toContain('abcdef');
  });

  it('keeps a clipped row styled, and closes the style', async () => {
    const { compositeLayers } = await import('../buffer/index.js');
    const { visibleLen } = await import('../utils/helpers.js');
    const [row] = compositeLayers([{ content: ['\x1b[31mred and long\x1b[0m'], x: 0, y: 0 }], 4, 1);
    expect(visibleLen(row as string)).toBe(4);
    expect(row).toContain('\x1b[31m');
    // The reset was attached to a cell that got clipped away, and an
    // unterminated SGR bleeds into whatever is printed next.
    expect(String(row).endsWith('\x1b[0m')).toBe(true);
  });

  it('does not add a reset to a row that has one, or to a plain row', async () => {
    const { compositeLayers } = await import('../buffer/index.js');
    expect(compositeLayers([{ content: ['\x1b[32mXY\x1b[0m'], x: 0, y: 0 }], 2, 1))
      .toEqual(['\x1b[32mXY\x1b[0m']);
    expect(compositeLayers([{ content: ['abc'], x: 0, y: 0 }], 3, 1)).toEqual(['abc']);
  });

  it('carries a style onto the cell it precedes when layers overlap', async () => {
    const { compositeLayers } = await import('../buffer/index.js');
    expect(compositeLayers([
      { content: ['......'], x: 0, y: 0, z: 0 },
      { content: ['\x1b[32mXY\x1b[0m'], x: 2, y: 0, z: 1 },
    ], 6, 1)).toEqual(['..\x1b[32mXY\x1b[0m..\x1b[0m']);
  });

  it('leaves a non-SGR escape as the cells it is', async () => {
    const { compositeLayers } = await import('../buffer/index.js');
    // Only CSI sequences are recognized; a bare ESC is content, and treating
    // it as zero-width would mean guessing where it ends.
    const [row] = compositeLayers([{ content: ['\x1bXab'], x: 0, y: 0 }], 4, 1);
    expect(row).toContain('ab');
  });
});

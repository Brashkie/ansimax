import { diffRow, diffRowCost } from '../diff/index.js';
import type { DiffRowOptions } from '../diff/index.js';

// Apply a diff back onto `prev` to confirm it reproduces `next` (in the
// overlapping region).
const applyEdits = (prev: string, edits: Array<{ col: number; text: string }>): string => {
  const a = [...prev];
  for (const { col, text } of edits) {
    const t = [...text];
    for (let k = 0; k < t.length; k++) a[col + k] = t[k] as string;
  }
  return a.join('');
};

describe('diffRow (v1.7.7)', () => {
  it('returns [] for identical rows', () => {
    expect(diffRow('abc', 'abc')).toEqual([]);
    expect(diffRow('', '')).toEqual([]);
  });

  it('emits a single run for one changed region', () => {
    expect(diffRow('the quick brown fox', 'the slow  brown fox'))
      .toEqual([{ col: 4, text: 'slow ' }]);
  });

  it('keeps two changes separate when the gap ≥ moveCost', () => {
    const edits = diffRow('aXbbbbbbbbbbY', 'a_bbbbbbbbbb_', { moveCost: 7 });
    expect(edits).toHaveLength(2);
    expect(edits[0]).toEqual({ col: 1, text: '_' });
    expect(edits[1]!.col).toBe(12);
  });

  it('merges two changes when the gap < moveCost', () => {
    expect(diffRow('aXbbY', 'a_bb_', { moveCost: 7 }))
      .toEqual([{ col: 1, text: '_bb_' }]);
  });

  it('never merges at moveCost 0', () => {
    expect(diffRow('aXbbY', 'a_bb_', { moveCost: 0 }))
      .toEqual([{ col: 1, text: '_' }, { col: 4, text: '_' }]);
  });

  it('merges the whole row at a very large moveCost', () => {
    expect(diffRow('aXbYc', 'a_b_c', { moveCost: 999 }))
      .toEqual([{ col: 1, text: '_b_' }]);
  });

  it('appends a trailing run when next is longer', () => {
    expect(diffRow('abc', 'abcdef')).toEqual([{ col: 3, text: 'def' }]);
  });

  it('emits nothing for a pure deletion tail when next is shorter', () => {
    expect(diffRow('abcdef', 'abc')).toEqual([]);
  });

  it('returns [] when next is empty', () => {
    expect(diffRow('abc', '')).toEqual([]);
  });

  it('defaults moveCost to 7 and ignores a negative moveCost', () => {
    const def = diffRow('aXbbY', 'a_bb_');
    expect(def).toEqual([{ col: 1, text: '_bb_' }]);     // gap 2 < 7 → merged
    expect(diffRow('aXbbY', 'a_bb_', { moveCost: -5 })).toEqual(def);
  });

  it('reproduces next when its edits are applied (overlap region)', () => {
    const cases: Array<[string, string]> = [
      ['the quick brown fox', 'the slow  brown fox'],
      ['aXbbbbbbbbbbY', 'a_bbbbbbbbbb_'],
      ['aXbbY', 'a_bb_'],
      ['abc', 'abcdef'],
    ];
    for (const [p, n] of cases) {
      expect(applyEdits(p, diffRow(p, n))).toBe(n);
    }
  });

  it('diffs by code point, not UTF-16 unit', () => {
    // '😀' is one code point; a change beside it reports the right column.
    const edits = diffRow('a😀b', 'a😀c');
    expect(edits).toEqual([{ col: 2, text: 'c' }]);
  });
});

describe('diffRowCost (v1.7.7)', () => {
  it('is 0 for identical rows', () => {
    expect(diffRowCost('abc', 'abc')).toBe(0);
  });

  it('charges one moveCost per run plus one byte per cell', () => {
    // One merged run '_bb_' (4 cells) + one move (7) = 11.
    expect(diffRowCost('aXbbY', 'a_bb_', { moveCost: 7 })).toBe(11);
    // Two separate runs at moveCost 0: 0 + 1 + 0 + 1 = 2.
    expect(diffRowCost('aXbbY', 'a_bb_', { moveCost: 0 })).toBe(2);
  });
});

// ─────────────────────────────────────────────
//  v1.10.3 — the exact cost model.
//
//  Omitting `moveCost` prices each gap by what crossing it would really take,
//  which is knowable because the gap is known. Passing a number keeps the
//  flat model, so a caller who tuned one is not moved underneath.
// ─────────────────────────────────────────────

describe('diffRow — the exact cost model (v1.10.3)', () => {
  it('merges a gap no dearer to overwrite than to cross', () => {
    expect(diffRow('aXb', '_X_')).toEqual([{ col: 0, text: '_X_' }]);
    expect(diffRow('aXXXXb', '_XXXX_')).toEqual([{ col: 0, text: '_XXXX_' }]);
  });

  it('keeps runs apart once the move is cheaper than the overwrite', () => {
    // Absolutely, a move runs six to ten bytes, so the trade tips at about
    // seven columns; relatively it is three or four, so it tips at four.
    expect(diffRow('aXXXXXb', '_XXXXX_')).toEqual([{ col: 0, text: '_XXXXX_' }]);
    expect(diffRow('aXXXXXb', '_XXXXX_', { relativeMoves: true })).toEqual([
      { col: 0, text: '_' }, { col: 6, text: '_' },
    ]);
    // Eight columns is past even the absolute threshold.
    expect(diffRow(`a${'X'.repeat(8)}b`, `_${'X'.repeat(8)}_`)).toEqual([
      { col: 0, text: '_' }, { col: 9, text: '_' },
    ]);
  });

  it('still honours a flat moveCost when one is given', () => {
    // The default up to v1.10.2 merged anything under seven columns.
    expect(diffRow('aXXXXXb', '_XXXXX_', { moveCost: 7 }))
      .toEqual([{ col: 0, text: '_XXXXX_' }]);
    expect(diffRow('aXb', '_X_', { moveCost: 0 }))
      .toEqual([{ col: 0, text: '_' }, { col: 2, text: '_' }]);
  });

  it('prices the first run absolutely and the rest by the chosen move', () => {
    // One run: six bytes for `ESC [ 1 ; 1 H` plus the cell.
    expect(diffRowCost('a', '_')).toBe('\x1b[1;1H'.length + 1);
    const prev = `a${'.'.repeat(10)}b`;
    const next = `_${'.'.repeat(10)}_`;
    expect(diffRow(prev, next)).toHaveLength(2);
    // Relatively, the second run is reached with `ESC [ 1 0 C` — five bytes.
    expect(diffRowCost(prev, next, { relativeMoves: true }))
      .toBe('\x1b[1;1H'.length + 1 + '\x1b[10C'.length + 1);
    // Absolutely it costs more, which is why the threshold differs.
    expect(diffRowCost(prev, next))
      .toBeGreaterThan(diffRowCost(prev, next, { relativeMoves: true }));
  });

  it('prices a one-column gap at the parameterless move', () => {
    // `ESC [ C` is three bytes, so a gap of one is cheaper to overwrite — and
    // it is, which is why this needs moveCost 0 to be observable at all.
    const cost = diffRowCost('aXb', '_X_', { moveCost: 0 });
    expect(cost).toBe(0 + 1 + 0 + 1);     // the flat model charges 0 per move
    const edits = diffRow('aXb', '_X_', { moveCost: 0 });
    expect(edits).toEqual([{ col: 0, text: '_' }, { col: 2, text: '_' }]);
  });

  it('charges nothing for a row that did not change', () => {
    expect(diffRowCost('same', 'same')).toBe(0);
    expect(diffRowCost('', '')).toBe(0);
  });

  it('counts a wide character as one cell, as the rest of the module does', () => {
    expect(diffRowCost('日', '本')).toBe('\x1b[1;1H'.length + 1);
  });

  it('leaves the default behaviour exactly where v1.10.2 had it', () => {
    // The flat 7 was tuned for absolute moves, so pricing those exactly lands
    // on the same decisions — which is the point: turning the sharper model
    // on is a choice, not something that happens to a caller.
    for (let gap = 0; gap <= 20; gap++) {
      const prev = `a${'.'.repeat(gap)}b`;
      const next = `_${'.'.repeat(gap)}_`;
      expect(diffRow(prev, next)).toEqual(diffRow(prev, next, { moveCost: 7 }));
    }
    // And the relative model cuts earlier, from five columns on.
    for (const gap of [5, 6]) {
      const prev = `a${'.'.repeat(gap)}b`;
      const next = `_${'.'.repeat(gap)}_`;
      expect(diffRow(prev, next, { relativeMoves: true })).toHaveLength(2);
      expect(diffRow(prev, next)).toHaveLength(1);
    }
  });
});

// ─────────────────────────────────────────────
//  The ASCII fast path (v1.10.4)
//
//  `diffRow` takes a different route through the function when both rows are
//  plain ASCII — reading the strings where they are instead of spreading them
//  into code-point arrays. Two routes to one answer is two chances to
//  disagree, so what these pin is that they do not: every ASCII case is run
//  again with each character mapped to a fullwidth one, which forces the
//  measured path over a row of the same shape, and the edits have to line up.
// ─────────────────────────────────────────────

describe('diffRow — the ASCII fast path agrees with the measured path (v1.10.4)', () => {
  /** Map printable ASCII to fullwidth, one code point for one code point. */
  const wide = (text: string): string => {
    let out = '';
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      out += code === 0x20 ? '　' : String.fromCodePoint(code - 0x21 + 0xff01);
    }
    return out;
  };

  const OPTS: DiffRowOptions[] = [
    {}, { relativeMoves: true }, { moveCost: 0 }, { moveCost: 1 },
    { moveCost: 3 }, { moveCost: 7 }, { moveCost: 99 },
    { moveCost: -1 }, { moveCost: Number.NaN }, { moveCost: 4, relativeMoves: true },
  ];

  it('produces the same runs for a mapped row', () => {
    let seed = 13579;
    const rnd = (): number => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    const ALPHABET = ' abcXYZ0129.-|_+#';
    const pickChar = (): string => ALPHABET[Math.floor(rnd() * ALPHABET.length)] as string;

    let checked = 0;
    for (let t = 0; t < 2500; t++) {
      const len = Math.floor(rnd() * 50);
      let prev = '';
      for (let i = 0; i < len; i++) prev += pickChar();
      // Same length, longer or shorter — all three are real cases, and the
      // shorter one is where the two paths could most easily differ.
      const shape = rnd();
      const nlen = shape < 0.6 ? len
        : shape < 0.8 ? len + Math.floor(rnd() * 8)
          : Math.max(0, len - Math.floor(rnd() * 8));
      let next = '';
      for (let i = 0; i < nlen; i++) next += rnd() < 0.35 ? pickChar() : (prev[i] ?? pickChar());

      const opts = OPTS[Math.floor(rnd() * OPTS.length)] as DiffRowOptions;
      const fast = diffRow(prev, next, opts);
      const measured = diffRow(wide(prev), wide(next), opts);
      checked++;
      expect(measured.map((e) => e.col)).toEqual(fast.map((e) => e.col));
      expect(measured.map((e) => [...e.text].length)).toEqual(fast.map((e) => e.text.length));
    }
    expect(checked).toBe(2500);
  });

  it('takes the measured path for a row holding an escape sequence', () => {
    // A control byte is not fast-pathed: an escape occupies no columns, and
    // the fast path's whole premise is that an index is a column.
    const prev = 'plain text here';
    const next = `plain \x1b[31mtext\x1b[39m here`;
    const edits = diffRow(prev, next);
    expect(edits).toHaveLength(1);
    expect(edits[0]?.col).toBe(6);
  });

  it('agrees on a row that only grew', () => {
    expect(diffRow('abc', 'abcdef')).toEqual([{ col: 3, text: 'def' }]);
    expect(diffRow('ａｂｃ', 'ａｂｃｄｅｆ'))
      .toEqual([{ col: 3, text: 'ｄｅｆ' }]);
  });

  it('agrees on a row that only shrank', () => {
    expect(diffRow('abcdef', 'abc')).toEqual([]);
    expect(diffRow('ａｂｃｄ', 'ａｂｃ')).toEqual([]);
  });

  it('agrees that an empty next row is no edit', () => {
    expect(diffRow('abc', '')).toEqual([]);
    expect(diffRow('', '')).toEqual([]);
  });

  it('merges across a short gap on the fast path, as the model says', () => {
    // Gap of 3 < 7, so the two changes become one run.
    expect(diffRow('aXbbbYc', 'a_bbb_c')).toEqual([{ col: 1, text: '_bbb_' }]);
    // Gap of 10 ≥ 7, so they stay apart.
    expect(diffRow('aXbbbbbbbbbbYc', 'a_bbbbbbbbbb_c'))
      .toEqual([{ col: 1, text: '_' }, { col: 12, text: '_' }]);
  });
});

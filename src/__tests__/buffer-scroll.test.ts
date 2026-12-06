import { applyScroll, renderFrame, scrollEscape, scrollPlan } from '../buffer/index.js';
import { charWidth } from '../utils/helpers.js';

// ─────────────────────────────────────────────
//  Phase 9 — hardware scroll detection (v1.10.4)
//
//  Two things have to be true and only one of them can be read off the code.
//  That the plan is *found* is a unit test. That the escape it produces
//  actually turns one screen into the other is not — it depends on what a
//  terminal does with DECSTBM and SU, so the bottom of this file replays the
//  emitted bytes through a VT that models them and compares the screen to the
//  frame that was asked for. Every bug this ever had was found that way.
// ─────────────────────────────────────────────

describe('scrollPlan (v1.10.4)', () => {
  it('finds a one-row shift in a log tail', () => {
    const prev = ['one', 'two', 'three', 'four'];
    const next = ['two', 'three', 'four', 'five'];
    expect(scrollPlan(prev, next)).toEqual({ shift: 1, matched: 3 });
  });

  it('finds a negative shift when content moves down', () => {
    const prev = ['one', 'two', 'three', 'four'];
    const next = ['zero', 'one', 'two', 'three'];
    expect(scrollPlan(prev, next)).toEqual({ shift: -1, matched: 3 });
  });

  it('finds a multi-row shift', () => {
    const prev = ['a', 'b', 'c', 'd', 'e', 'f'];
    const next = ['d', 'e', 'f', 'g', 'h', 'i'];
    expect(scrollPlan(prev, next)).toEqual({ shift: 3, matched: 3 });
  });

  it('returns null when nothing carries over', () => {
    expect(scrollPlan(['a', 'b', 'c'], ['x', 'y', 'z'])).toBeNull();
  });

  it('returns null for frames of different heights — a resize is not a scroll', () => {
    expect(scrollPlan(['a', 'b', 'c'], ['b', 'c'])).toBeNull();
  });

  it('returns null for a frame too short to have shifted', () => {
    expect(scrollPlan(['a'], ['a'])).toBeNull();
    expect(scrollPlan([], [])).toBeNull();
  });

  it('returns null rather than a zero shift for an unchanged frame', () => {
    expect(scrollPlan(['a', 'b', 'c'], ['a', 'b', 'c'])).toBeNull();
  });

  it('ignores rows too common to be evidence', () => {
    // Every row blank but one: the blanks nominate every shift equally, so the
    // only row that carries information is the one that moved.
    const prev = ['', '', '', 'marker', '', ''];
    const next = ['', '', 'marker', '', '', ''];
    // Five rows land in place; the sixth is the one the scroll exposed.
    expect(scrollPlan(prev, next)).toEqual({ shift: 1, matched: 5 });
  });

  it('respects maxOccurrences', () => {
    const prev = ['x', 'x', 'x', 'x', 'x', 'a'];
    const next = ['x', 'x', 'x', 'x', 'a', 'b'];
    // With the cap at 1 only unique rows vote, and 'a' moved up one.
    expect(scrollPlan(prev, next, { maxOccurrences: 1 })?.shift).toBe(1);
  });

  it('respects maxShift', () => {
    const prev = ['a', 'b', 'c', 'd', 'e', 'f'];
    const next = ['e', 'f', 'g', 'h', 'i', 'j'];
    expect(scrollPlan(prev, next)?.shift).toBe(4);
    expect(scrollPlan(prev, next, { maxShift: 2 })).toBeNull();
  });

  it('prefers the shorter shift when two match as many rows', () => {
    // 'a b' repeats, so shifts of 2 and 4 both carry two rows.
    const prev = ['a', 'b', 'a', 'b', 'a', 'b'];
    const next = ['a', 'b', 'a', 'b', 'z', 'z'];
    const plan = scrollPlan(prev, next);
    expect(plan).not.toBeNull();
    expect(Math.abs(plan?.shift ?? 0)).toBeLessThanOrEqual(2);
  });

  it('reports the rows that really land, not the nominations', () => {
    // 'dup' occurs twice, so the naive tally over-counts; `matched` is
    // confirmed by walking the shift.
    const prev = ['dup', 'dup', 'x', 'y'];
    const next = ['dup', 'x', 'y', 'z'];
    const plan = scrollPlan(prev, next);
    expect(plan?.shift).toBe(1);
    let real = 0;
    for (let j = 0; j < next.length; j++) {
      if (prev[j + (plan?.shift ?? 0)] === next[j]) real++;
    }
    expect(plan?.matched).toBe(real);
  });

  it('rejects non-array input', () => {
    expect(scrollPlan(null as unknown as string[], ['a', 'b'])).toBeNull();
    expect(scrollPlan(['a', 'b'], undefined as unknown as string[])).toBeNull();
  });
});

describe('applyScroll (v1.10.4)', () => {
  it('shifts content up and blanks what the scroll exposed', () => {
    expect(applyScroll(['a', 'b', 'c', 'd'], 1)).toEqual(['b', 'c', 'd', '']);
  });

  it('shifts content down', () => {
    expect(applyScroll(['a', 'b', 'c', 'd'], -2)).toEqual(['', '', 'a', 'b']);
  });

  it('is a copy, not the same array, for a zero shift', () => {
    const prev = ['a', 'b'];
    const out = applyScroll(prev, 0);
    expect(out).toEqual(prev);
    expect(out).not.toBe(prev);
  });

  it('treats a non-finite shift as no shift', () => {
    expect(applyScroll(['a', 'b'], Number.NaN)).toEqual(['a', 'b']);
  });

  it('blanks everything when the shift exceeds the height', () => {
    expect(applyScroll(['a', 'b'], 5)).toEqual(['', '']);
  });
});

describe('scrollEscape (v1.10.4)', () => {
  it('sets the band, pans up and puts the margins back', () => {
    expect(scrollEscape(0, 23, 1)).toBe('\x1b[1;24r\x1b[1S\x1b[r');
  });

  it('pans down for a negative shift', () => {
    expect(scrollEscape(2, 9, -3)).toBe('\x1b[3;10r\x1b[3T\x1b[r');
  });

  it('emits nothing for a zero shift', () => {
    expect(scrollEscape(0, 10, 0)).toBe('');
  });
});

describe('renderFrame with scroll (v1.10.4)', () => {
  // Rows that really differ. Consecutive lines that differ only in a counter
  // are a frame the plain diff already renders in a handful of bytes per row,
  // so the scroll loses on them — correctly, and the cost model says so. A
  // log whose lines carry different text is the case the scroll is for.
  const WORDS = ['GET /api/users', 'POST /login', 'cache miss', 'retry 2/3',
    'flush 128 rows', 'connection reset', 'warm start', 'index rebuilt'];
  const log = (n: number): string => {
    const word = WORDS[(n * 7 + (n >> 3)) % WORDS.length] as string;
    return `${String(n).padStart(4, '0')} ${word} (${(n * 37) % 900}ms)`.padEnd(40);
  };

  it('is off by default, so the output is unchanged', () => {
    const prev = Array.from({ length: 10 }, (_, i) => log(i));
    const next = prev.slice(1).concat([log(10)]);
    expect(renderFrame(prev, next)).toBe(renderFrame(prev, next, { scroll: false }));
    // Rows are rewritten in place — the run that changed, not the whole row,
    // which is why this looks for the text rather than the padded line.
    expect(renderFrame(prev, next)).toContain('index rebuilt');
    expect(renderFrame(prev, next)).not.toContain('\x1b[1S');
  });

  it('emits the scroll and only the exposed row for a log tail', () => {
    const prev = Array.from({ length: 10 }, (_, i) => log(i));
    const next = prev.slice(1).concat([log(10)]);
    const out = renderFrame(prev, next, { scroll: true });
    expect(out.startsWith('\x1b[1;10r\x1b[1S\x1b[r')).toBe(true);
    // The row that arrived is written; the nine that moved are not.
    expect(out).toContain(log(10).trimEnd());
    expect(out).not.toContain(log(5).trimEnd());
  });

  it('is an order of magnitude cheaper on a scrolling frame', () => {
    let frame = Array.from({ length: 40 }, (_, i) => log(i));
    let plain = 0;
    let scrolled = 0;
    for (let f = 0; f < 50; f++) {
      const next = frame.slice(1).concat([log(40 + f)]);
      plain += renderFrame(frame, next).length;
      scrolled += renderFrame(frame, next, { scroll: true }).length;
      frame = next;
    }
    expect(scrolled * 8).toBeLessThan(plain);
  });

  it('declines a shift that repeated rows invented', () => {
    // The case the cost model exists for, and it is not the obvious one. A
    // frame of alternating rows makes a shift of 2 look like it carries two
    // rows — it does — but only one cell actually changed, so rewriting that
    // cell is four bytes and the scroll is twelve plus two whole rows. The
    // plan is real; taking it would be a loss, so it is priced and refused.
    const prev = ['alpha', 'beta', 'alpha', 'beta'];
    const next = ['alpha', 'beta', 'alpha', 'betZ'];
    expect(scrollPlan(prev, next)).toEqual({ shift: 2, matched: 2 });
    const out = renderFrame(prev, next, { scroll: true });
    expect(out).toBe(renderFrame(prev, next));
    expect(out).not.toContain('\x1b[2S');
  });

  it('takes the scroll when the carried rows would have been expensive', () => {
    // The mirror of the test above, on the same shape of frame: rows that
    // share nothing with their neighbours cost a full rewrite each, and
    // moving them is twelve bytes.
    const prev = Array.from({ length: 8 }, (_, i) => log(i));
    const next = prev.slice(4).concat(Array.from({ length: 4 }, (_, i) => log(100 + i)));
    const out = renderFrame(prev, next, { scroll: true });
    expect(out).toContain('\x1b[4S');
    expect(out.length).toBeLessThan(renderFrame(prev, next).length);
  });

  it('never costs more than the plain rendering', () => {
    let frame = Array.from({ length: 12 }, (_, i) => log(i));
    for (let f = 0; f < 40; f++) {
      const next = f % 3 === 0
        ? frame.slice(1).concat([log(200 + f)])
        : frame.map((row, i) => (i === f % 12 ? log(300 + f) : row));
      const plain = renderFrame(frame, next);
      const withScroll = renderFrame(frame, next, { scroll: true });
      expect(withScroll.length).toBeLessThanOrEqual(plain.length);
      frame = next;
    }
  });

  it('declines the scroll when the frame does not start at column 0', () => {
    // A scroll region spans the terminal's whole width, so a frame sharing
    // its rows cannot move them.
    const prev = Array.from({ length: 10 }, (_, i) => log(i));
    const next = prev.slice(1).concat([log(10)]);
    const out = renderFrame(prev, next, { scroll: true, originCol: 4 });
    expect(out).not.toContain('\x1b[1S');
  });

  it('emits nothing at all for an unchanged frame', () => {
    const frame = Array.from({ length: 6 }, (_, i) => log(i));
    expect(renderFrame(frame, [...frame], { scroll: true })).toBe('');
  });

  it('accepts plan options through the scroll option', () => {
    const prev = Array.from({ length: 10 }, (_, i) => log(i));
    const next = prev.slice(3).concat(Array.from({ length: 3 }, (_, i) => log(10 + i)));
    expect(renderFrame(prev, next, { scroll: { maxShift: 1 } })).toBe(renderFrame(prev, next));
    expect(renderFrame(prev, next, { scroll: { maxShift: 5 } })).toContain('\x1b[3S');
  });

  it('places the band at originRow', () => {
    const prev = Array.from({ length: 5 }, (_, i) => log(i));
    const next = prev.slice(1).concat([log(5)]);
    expect(renderFrame(prev, next, { scroll: true, originRow: 10 }))
      .toContain('\x1b[11;15r');
  });
});

// ─────────────────────────────────────────────
//  The VT replay: does the emitted stream really produce the frame?
// ─────────────────────────────────────────────

interface VT {
  write(s: string): void;
  screen(): string[];
}

/**
 * Enough of a terminal to catch the renderer lying: it advances the cursor by
 * display width and implements DECSTBM + SU/SD the way a VT does, so the band
 * slides and the exposed rows come back blank.
 */
const createVT = (cols: number, rows: number): VT => {
  const blankRow = (): string[] => new Array<string>(cols).fill(' ');
  let grid: string[][] = Array.from({ length: rows }, blankRow);
  let cx = 0;
  let cy = 0;
  let top = 0;
  let bottom = rows - 1;

  const pan = (n: number, up: boolean): void => {
    const band = grid.slice(top, bottom + 1);
    const k = Math.min(n, band.length);
    const kept = up ? band.slice(k) : band.slice(0, band.length - k);
    const fresh = Array.from({ length: k }, blankRow);
    grid = grid.slice(0, top)
      .concat(up ? kept.concat(fresh) : fresh.concat(kept), grid.slice(bottom + 1));
  };

  const put = (ch: string): void => {
    const w = charWidth(ch);
    if (cy < 0 || cy >= rows || w === 0 || cx >= cols) return;
    (grid[cy] as string[])[cx] = ch;
    // A wide glyph's second cell is a placeholder, dropped when read back.
    for (let i = 1; i < w && cx + i < cols; i++) (grid[cy] as string[])[cx + i] = '';
    cx += w;
  };

  return {
    write(s) {
      const chars = [...s];
      for (let i = 0; i < chars.length; i++) {
        if (chars[i] !== '\x1b') { put(chars[i] as string); continue; }
        let j = i + 2;
        let params = '';
        while (j < chars.length && /[0-9;]/.test(chars[j] as string)) params += chars[j++];
        const final = chars[j];
        const nums = params.split(';').map((p) => (p === '' ? null : Number(p)));
        if (final === 'H') { cy = (nums[0] ?? 1) - 1; cx = (nums[1] ?? 1) - 1; }
        else if (final === 'C') cx += nums[0] ?? 1;
        else if (final === 'r') {
          top = (nums[0] ?? 1) - 1;
          bottom = (nums[1] ?? rows) - 1;
          cx = 0; cy = top;        // DECSTBM homes the cursor
        } else if (final === 'S') pan(nums[0] ?? 1, true);
        else if (final === 'T') pan(nums[0] ?? 1, false);
        else if (final === 'J' && (nums[0] ?? 0) === 2) {
          grid = Array.from({ length: rows }, blankRow);
        } else throw new Error(`unsupported CSI final byte: ${String(final)}`);
        i = j;
      }
    },
    screen() {
      return grid.map((r) => r.filter((c) => c !== '').join('').replace(/\s+$/, ''));
    },
  };
};

describe('renderFrame scroll — replayed through a VT (v1.10.4)', () => {
  const COLS = 40;
  const ROWS = 12;
  let seed = 20251206;
  const rnd = (): number => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const ALPHA = 'abcdefgh0123456789 .-|';
  const WIDE = ['日', '本', '語', '🎉', '한'];

  /** A row exactly `COLS` columns wide — which is what a real buffer gives. */
  const mkRow = (wide: boolean): string => {
    let s = '';
    let width = 0;
    while (width < COLS) {
      const ch = wide && rnd() < 0.2
        ? (WIDE[Math.floor(rnd() * WIDE.length)] as string)
        : (ALPHA[Math.floor(rnd() * ALPHA.length)] as string);
      const w = charWidth(ch);
      if (width + w > COLS) break;
      s += ch;
      width += w;
    }
    return s + ' '.repeat(COLS - width);
  };

  /** Replace one cell without changing the row's width. */
  const editCell = (row: string, at: number): string => {
    const chars = [...row];
    if (chars.length === 0) return row;
    const i = at % chars.length;
    const old = chars[i] as string;
    chars[i] = charWidth(old) === 2
      ? (WIDE[Math.floor(rnd() * WIDE.length)] as string)
      : (ALPHA[Math.floor(rnd() * ALPHA.length)] as string);
    return chars.join('');
  };

  const scenarios: Array<[string, (frame: string[], f: number, wide: boolean) => string[]]> = [
    ['log tail', (frame, _f, wide) => frame.slice(1).concat([mkRow(wide)])],
    ['scroll back', (frame, _f, wide) => [mkRow(wide)].concat(frame.slice(0, ROWS - 1))],
    ['page down', (frame, _f, wide) => frame.slice(5)
      .concat(Array.from({ length: 5 }, () => mkRow(wide)))],
    ['shift and edit', (frame, f, wide) => {
      const next = frame.slice(1).concat([mkRow(wide)]);
      next[f % ROWS] = editCell(next[f % ROWS] as string, f);
      return next;
    }],
    ['no scroll', (frame, _f, wide) => frame.map(() => mkRow(wide))],
    ['one cell', (frame, f) => frame.map((row, i) => (i === f % ROWS ? editCell(row, f) : row))],
    ['unchanged', (frame) => [...frame]],
  ];

  for (const wide of [false, true]) {
    for (const [name, gen] of scenarios) {
      for (const mode of [{ scroll: true }, { scroll: true, relativeMoves: true }]) {
        const label = `${name}${wide ? ' with wide glyphs' : ''}`
          + `${mode.relativeMoves === true ? ' (relative moves)' : ''}`;
        it(`produces the asked-for screen — ${label}`, () => {
          seed = 20251206;
          const vt = createVT(COLS, ROWS);
          let frame = Array.from({ length: ROWS }, () => mkRow(wide));
          vt.write(renderFrame(Array.from({ length: ROWS }, () => ''), frame));
          for (let f = 0; f < 25; f++) {
            const next = gen(frame, f, wide);
            vt.write(renderFrame(frame, next, mode));
            expect(vt.screen()).toEqual(next.map((r) => r.replace(/\s+$/, '')));
            frame = next;
          }
        });
      }
    }
  }
});

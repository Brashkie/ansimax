import { areaChart, axisTicks, formatTick, lineChart, scatterPlot, withAxes } from '../charts/index.js';

// ─────────────────────────────────────────────
//  Phase 10 — axis labelling (v1.10.4)
//
//  `axisTicks` is a search with pruning, and pruning is where a search goes
//  wrong: a bound that is slightly too tight cuts the branch holding the
//  answer, and the result still looks plausible. So the bottom of this file
//  re-derives the paper's score functions and walks the whole candidate box
//  with no bounds at all, then checks the pruned search found the same
//  optimum. That check caught three real bugs — a zero-bonus that floating
//  point modulo got wrong, labels rounded to too few decimals, and an
//  off-by-one in the x rule.
// ─────────────────────────────────────────────

describe('axisTicks (v1.10.4)', () => {
  it('labels a 0..82 range on twenties', () => {
    expect(axisTicks(0, 82).ticks).toEqual([0, 20, 40, 60, 80]);
  });

  it('labels a round range roundly', () => {
    expect(axisTicks(0, 100).ticks).toEqual([0, 25, 50, 75, 100]);
  });

  it('honours the requested count as a target, not a promise', () => {
    expect(axisTicks(0, 82, { count: 4 }).ticks).toEqual([0, 25, 50, 75]);
    expect(axisTicks(0, 82, { count: 10 }).ticks.length).toBeGreaterThan(6);
  });

  it('puts a label on zero when the range straddles it', () => {
    expect(axisTicks(-7, 7).ticks).toEqual([-8, -4, 0, 4, 8]);
  });

  it('works below one', () => {
    const scale = axisTicks(0, 0.07);
    expect(scale.ticks).toEqual([0, 0.02, 0.04, 0.06, 0.08]);
    expect(scale.decimals).toBe(2);
  });

  it('works far above one', () => {
    const scale = axisTicks(1000, 9412);
    expect(scale.step).toBeGreaterThanOrEqual(1000);
    expect(scale.decimals).toBe(0);
  });

  describe('bounds', () => {
    it("'free' lets the labels sit a little outside the range", () => {
      expect(axisTicks(0, 82, { bounds: 'free' }).ticks).toEqual([0, 20, 40, 60, 80]);
    });

    it("'contain' covers the range, trading the step for the coverage", () => {
      const scale = axisTicks(0, 82, { bounds: 'contain' });
      expect(scale.ticks).toEqual([0, 30, 60, 90]);
      expect(scale.min).toBeLessThanOrEqual(0);
      expect(scale.max).toBeGreaterThanOrEqual(82);
    });

    it("'inside' keeps every label within the range", () => {
      const scale = axisTicks(1000, 9412, { bounds: 'inside' });
      expect(scale.ticks).toEqual([1000, 3000, 5000, 7000, 9000]);
      for (const tick of scale.ticks) {
        expect(tick).toBeGreaterThanOrEqual(1000);
        expect(tick).toBeLessThanOrEqual(9412);
      }
    });

    it('treats an unknown bounds value as free', () => {
      expect(axisTicks(0, 82, { bounds: 'nonsense' as 'free' }).ticks)
        .toEqual(axisTicks(0, 82).ticks);
    });
  });

  it('labels a flat range once rather than inventing a span', () => {
    const scale = axisTicks(5, 5);
    expect(scale.ticks).toEqual([5]);
    expect(scale.step).toBe(0);
    expect(scale.min).toBe(5);
    expect(scale.max).toBe(5);
  });

  it('accepts its bounds in either order', () => {
    expect(axisTicks(82, 0).ticks).toEqual(axisTicks(0, 82).ticks);
  });

  it('treats non-finite bounds as zero', () => {
    expect(axisTicks(Number.NaN, Number.POSITIVE_INFINITY).ticks).toEqual([0]);
    expect(axisTicks(0, Number.NaN).ticks).toEqual([0]);
  });

  it('accepts a custom mantissa preference', () => {
    // Restricting the list changes the step the search settles on — but note
    // that it does not restrict it to the listed mantissas: the skip `j`
    // multiplies them, so a list of `[1]` still reaches a step of 20.
    expect(axisTicks(0, 82, { preferred: [3, 1], count: 5 }).ticks)
      .toEqual([0, 30, 60, 90]);
    expect(axisTicks(0, 82, { preferred: [1, 5], count: 5 }).ticks)
      .toEqual([0, 20, 40, 60, 80]);
  });

  it('ignores a preference list too short to rank', () => {
    // Ranking divides by `length - 1`, so a single-entry list would score
    // every candidate NaN and the search would pick nothing.
    expect(axisTicks(0, 82, { preferred: [7] }).ticks).toEqual(axisTicks(0, 82).ticks);
  });

  it('accepts custom weights', () => {
    // All the weight on simplicity: the step becomes the most readable one
    // available rather than the best-spaced.
    const simple = axisTicks(0, 82, { weights: [1, 0, 0, 0] });
    expect(simple.ticks).toContain(0);
  });

  it('falls back to the data bounds when the search reaches nothing', () => {
    // At 1e300 the step decades the search walks all overflow or lose every
    // digit, so no candidate survives and the fallback is two labels at the
    // data's own ends — uglier than the algorithm's answer and never wrong.
    const scale = axisTicks(1e300, 1.0000001e300, { bounds: 'inside' });
    expect(scale.score).toBe(0);
    expect(scale.ticks).toEqual([1e300, 1.0000001e300]);
    expect(scale.min).toBe(1e300);
  });

  it('keeps tiny steps distinct instead of printing one label twice', () => {
    // A span of 1e-9: the step is 5e-10, which is within 1e-7 of zero. An
    // absolute tolerance called that an integer and every label printed as
    // "1". The precision test has to be relative to the step.
    const scale = axisTicks(1, 1 + 1e-9, { bounds: 'inside', count: 3 });
    const labels = scale.ticks.map((v) => v.toFixed(scale.decimals));
    expect(new Set(labels).size).toBe(labels.length);
    expect(scale.decimals).toBeGreaterThan(6);
  });

  it('gives a step with no exact short decimal enough places to read', () => {
    // Reachable only through a custom mantissa: the built-in list is all
    // exact decimals, so `step` and the first label always are too.
    const scale = axisTicks(0, 0.004, { preferred: [1 / 7, 1], count: 3 });
    expect(scale.decimals).toBe(4);
    expect(scale.ticks.map((v) => v.toFixed(scale.decimals)))
      .toEqual(['0.0000', '0.0014', '0.0029', '0.0043']);
  });

  it('keeps the labels exact — no 0.30000000000000004', () => {
    for (const [lo, hi] of [[0, 1], [0, 0.3], [-0.9, 0.9], [0.1, 0.7]]) {
      const scale = axisTicks(lo as number, hi as number);
      for (const tick of scale.ticks) {
        expect(Number(tick.toFixed(scale.decimals))).toBe(tick);
      }
    }
  });
});

describe('formatTick (v1.10.4)', () => {
  it('prints the decimals it is given', () => {
    expect(formatTick(1.5, 2)).toBe('1.50');
    expect(formatTick(1.5, 0)).toBe('2');
  });

  it('never prints a negative zero', () => {
    expect(formatTick(-0, 1)).toBe('0.0');
  });

  it('returns empty for a non-finite value', () => {
    expect(formatTick(Number.NaN)).toBe('');
    expect(formatTick(Number.POSITIVE_INFINITY, 2)).toBe('');
  });

  it('clamps absurd decimal counts rather than throwing', () => {
    expect(formatTick(1, 500)).toBe(Number(1).toFixed(20));
    expect(formatTick(1, -5)).toBe('1');
  });
});

describe('withAxes (v1.10.4)', () => {
  const body = ['....', '....', '....', '....'];

  it('puts a gutter, a rule and labels beside the body', () => {
    const framed = withAxes(body, { min: 0, max: 30 });
    expect(framed).toHaveLength(5);
    expect(framed[0]).toBe('30 ┤....');
    expect(framed[3]).toBe(' 0 ┤....');
    // The corner sits under the y rule, and the dashes span the body.
    expect(framed[4]).toBe('   └────');
  });

  it('marks labelled rows and leaves the others plain', () => {
    const framed = withAxes(['a', 'b', 'c', 'd', 'e'], { min: 0, max: 40, yTicks: 3 });
    const marked = framed.filter((row) => row.includes('┤'));
    const plain = framed.filter((row) => row.includes('│'));
    expect(marked.length).toBe(3);
    expect(plain.length).toBe(2);
  });

  it('returns the body untouched for an empty one', () => {
    expect(withAxes([], { min: 0, max: 1 })).toEqual([]);
    expect(withAxes(null as unknown as string[], { min: 0, max: 1 })).toEqual([]);
  });

  it('skips the y axis when asked', () => {
    const framed = withAxes(body, { min: 0, max: 30, y: false });
    expect(framed[0]).toBe('....');
    expect(framed).toHaveLength(4);
  });

  it('draws gridlines behind the data, not over it', () => {
    const framed = withAxes(['█ █ ', '    ', '█  █', '    '], { min: 0, max: 3, grid: true });
    const first = framed[0] as string;
    expect(first).toContain('█');
    expect(first).toContain('·');
    // The data cells are still where they were.
    expect(first.endsWith('█·█·')).toBe(true);
  });

  it('leaves a row with no blank cells alone', () => {
    const framed = withAxes(['████', '████'], { min: 0, max: 1, grid: true });
    expect(framed[0]).toBe('1 ┤████');
    expect(framed[0]).not.toContain('·');
  });

  it('fills the empty Braille cell too, so a line chart gets gridlines', () => {
    const framed = withAxes(['⠀⠀⠙⠀'], { min: 0, max: 1, grid: true });
    expect(framed[0]).toContain('·');
    expect(framed[0]).toContain('⠙');
  });

  it('steps over escape sequences when filling', () => {
    const coloured = `\x1b[31m█\x1b[39m \x1b[32m█\x1b[39m `;
    const framed = withAxes([coloured], { min: 0, max: 1, grid: true });
    expect(framed[0]).toContain('\x1b[31m');
    expect(framed[0]).toContain('\x1b[32m');
    expect(framed[0]).not.toContain('\x1b[31·');
  });

  it('steps over an OSC payload, which does contain spaces', () => {
    const link = `\x1b]8;;https://example.com/a b\x07x\x1b]8;;\x07 `;
    const framed = withAxes([link], { min: 0, max: 1, grid: true });
    expect(framed[0]).toContain('https://example.com/a b');
  });

  it('passes a lone escape through rather than treating it as a cell', () => {
    // Not every `\x1b` starts a CSI or an OSC. A byte this does not recognize
    // is copied and the walk moves on, so an unknown escape costs a gridline
    // cell and nothing else.
    const framed = withAxes(['\x1bX  '], { min: 0, max: 1, grid: true });
    expect(framed[0]).toContain('\x1bX');
    expect(framed[0]).toContain('·');
  });

  it('lays x labels under their ticks', () => {
    const framed = withAxes(['........'], {
      min: 0, max: 1, xLabels: ['a', undefined, undefined, undefined, 'b'],
    });
    const rule = framed[framed.length - 2] as string;
    const strip = framed[framed.length - 1] as string;
    expect(rule).toContain('┬');
    expect(strip).toContain('a');
    expect(strip).toContain('b');
  });

  it('drops an x label that would collide with one already placed', () => {
    const framed = withAxes(['......'], {
      min: 0, max: 1, xLabels: ['long', 'also'],
    });
    const strip = framed[framed.length - 1] as string;
    expect(strip).toContain('long');
    expect(strip).not.toContain('also');
  });

  it('aligns the rule with the body', () => {
    const framed = withAxes(['12345678'], { min: 0, max: 9 });
    const row = framed[0] as string;
    const rule = framed[1] as string;
    // The dashes end where the body does.
    expect(rule.length).toBe(row.length);
    expect(rule.indexOf('└')).toBe(row.indexOf('┤'));
  });

  it('uses custom glyphs', () => {
    const framed = withAxes(body, {
      min: 0, max: 3, chars: { vertical: '|', corner: '+', horizontal: '-', tick: '+' },
    });
    expect(framed[framed.length - 1]).toContain('+---');
  });

  it('uses a custom label format', () => {
    const framed = withAxes(body, {
      min: 0, max: 300, format: (v) => `${v / 100}k`,
    });
    expect(framed[0]).toContain('3k');
  });

  it('maps a label to the row that holds its value', () => {
    // 11 rows spanning 0..100, so 50 belongs on the middle row.
    const rows = Array.from({ length: 11 }, (_, i) => `r${i}`);
    const framed = withAxes(rows, { min: 0, max: 100, yTicks: 3 });
    const fifty = framed.findIndex((row) => row.startsWith(' 50'));
    expect(fifty).toBe(5);
  });

  it('handles a flat range without dividing by zero', () => {
    const framed = withAxes(body, { min: 7, max: 7 });
    expect(framed.some((row) => row.includes('7'))).toBe(true);
  });

  it('takes its bounds in either order', () => {
    expect(withAxes(body, { min: 30, max: 0 })).toEqual(withAxes(body, { min: 0, max: 30 }));
  });
});

describe('charts with axis: true (v1.10.4)', () => {
  it('frames a line chart', () => {
    const data = Array.from({ length: 30 }, (_, i) => 41 + 41 * Math.sin(i / 4));
    const plain = lineChart(data, { width: 20, height: 6 });
    const framed = lineChart(data, { width: 20, height: 6, axis: true });
    expect(framed.split('\n').length).toBe(plain.split('\n').length + 1);
    expect(framed).toContain('┤');
    expect(framed).toContain('└');
  });

  it('frames an area chart and labels the bounds it drew', () => {
    const framed = areaChart([1, 4, 2, 8, 5, 9, 3], { width: 14, height: 6, axis: true });
    expect(framed).toContain('┤');
    // The area was drawn to 1..9, so the labels live in that range.
    const labels = framed.split('\n')
      .map((row) => Number.parseFloat(row))
      .filter((n) => Number.isFinite(n));
    for (const label of labels) {
      expect(label).toBeGreaterThanOrEqual(1);
      expect(label).toBeLessThanOrEqual(9);
    }
  });

  it('frames a scatter plot on both rendering paths', () => {
    const points = Array.from({ length: 60 }, (_, i) => ({ x: i, y: (i % 13) * 3 }));
    expect(scatterPlot(points, { width: 16, height: 5, axis: true })).toContain('┤');
    expect(scatterPlot(points, { width: 16, height: 5, marker: '*', axis: true }))
      .toContain('┤');
  });

  it('honours an explicit min and max in the labels', () => {
    const framed = lineChart([1, 2, 3], { width: 10, height: 5, min: 0, max: 100, axis: true });
    expect(framed).toContain('100');
  });

  it('passes axis options through', () => {
    const framed = areaChart([1, 5, 3], {
      width: 10, height: 4, axis: { yTicks: 2, grid: true },
    });
    expect(framed).toContain('·');
  });

  it('leaves the chart alone when axis is false or absent', () => {
    const data = [1, 5, 3, 8];
    expect(areaChart(data, { width: 8, height: 4, axis: false }))
      .toBe(areaChart(data, { width: 8, height: 4 }));
    expect(lineChart(data, { width: 8, height: 4, axis: false }))
      .toBe(lineChart(data, { width: 8, height: 4 }));
    expect(scatterPlot([{ x: 1, y: 1 }], { width: 8, height: 4, axis: false }))
      .toBe(scatterPlot([{ x: 1, y: 1 }], { width: 8, height: 4 }));
  });
});

// ─────────────────────────────────────────────
//  The pruned search against an exhaustive one
// ─────────────────────────────────────────────

describe('axisTicks reaches the exhaustive optimum (v1.10.4)', () => {
  // The paper's score functions, re-derived here rather than imported, so a
  // mistake in the module cannot agree with itself.
  const Q = [1, 5, 2, 2.5, 4, 3];
  const W = [0.25, 0.2, 0.5, 0.05];
  const EPS = 1e-10;

  const simplicity = (q: number, j: number, lmin: number, lmax: number, lstep: number): number => {
    const i = Q.indexOf(q) + 1;
    const mult = lmin / lstep;
    const v = Math.abs(mult - Math.round(mult)) < 1e-9 && lmin <= 0 && lmax >= 0 ? 1 : 0;
    return 1 - (i - 1) / (Q.length - 1) - j + v;
  };
  const coverage = (dmin: number, dmax: number, l: number, h: number): number => {
    const s = 0.1 * (dmax - dmin);
    return 1 - 0.5 * (((dmax - h) ** 2 + (dmin - l) ** 2) / (s * s));
  };
  const density = (
    k: number, m: number, dmin: number, dmax: number, lmin: number, lmax: number,
  ): number => {
    const r = (k - 1) / (lmax - lmin);
    const rt = (m - 1) / (Math.max(lmax, dmax) - Math.min(lmin, dmin));
    return 2 - Math.max(r / rt, rt / r);
  };

  /** Every candidate in a box wide enough to hold anything the search reaches. */
  const exhaustive = (
    dmin: number, dmax: number, m: number, mode: 'free' | 'inside' | 'contain',
  ): number => {
    let bestScore = -Infinity;
    const decade = Math.floor(Math.log10(Math.max(1e-12, dmax - dmin)));
    for (let j = 1; j <= 4; j++) {
      for (const q of Q) {
        for (let k = 2; k <= m * 3 + 2; k++) {
          for (let z = decade - 3; z <= decade + 3; z++) {
            const step = j * q * 10 ** z;
            if (!Number.isFinite(step) || step <= 0) continue;
            const lo = Math.floor(dmin / step) * j - (k + 2) * j;
            const hi = Math.ceil(dmax / step) * j + (k + 2) * j;
            if (hi - lo > 3000) continue;
            for (let start = lo; start <= hi; start++) {
              const lmin = (start * step) / j;
              const lmax = lmin + step * (k - 1);
              if (lmax - lmin <= 0) continue;
              if (mode === 'contain' && (lmin > dmin + EPS || lmax < dmax - EPS)) continue;
              if (mode === 'inside' && (lmin < dmin - EPS || lmax > dmax + EPS)) continue;
              const score = (W[0] as number) * simplicity(q, j, lmin, lmax, step)
                + (W[1] as number) * coverage(dmin, dmax, lmin, lmax)
                + (W[2] as number) * density(k, m, dmin, dmax, lmin, lmax)
                + (W[3] as number);
              if (score > bestScore) bestScore = score;
            }
          }
        }
      }
    }
    return bestScore;
  };

  const ranges: Array<[number, number]> = [
    [0, 82], [0, 100], [3.1, 17.4], [-7, 7], [0, 1], [0, 0.07], [1000, 9412],
    [-50, 50], [17, 23], [0, 7], [12, 13], [-3.3, 9.9], [-0.231, 0.224],
    [-0.81, -0.195], [0.5, 2.5], [-120, 15],
  ];

  for (const mode of ['free', 'inside', 'contain'] as const) {
    it(`matches the exhaustive optimum in '${mode}' mode`, () => {
      for (const [lo, hi] of ranges) {
        for (const count of [3, 5, 8]) {
          const got = axisTicks(lo, hi, { count, bounds: mode });
          const best = exhaustive(lo, hi, count, mode);
          if (!Number.isFinite(best)) continue;
          expect(got.score).toBeGreaterThanOrEqual(best - 1e-9);
        }
      }
    });
  }

  it('holds its invariants over a sweep', () => {
    let seed = 991;
    const rnd = (): number => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
    for (let t = 0; t < 1500; t++) {
      const exp = Math.floor(rnd() * 7) - 3;
      const lo = (rnd() * 2 - 1) * 10 ** exp * 100;
      const hi = lo + rnd() * 10 ** exp * 200 + 10 ** exp;
      const count = 2 + Math.floor(rnd() * 10);
      const modes: Array<'free' | 'inside' | 'contain'> = ['free', 'inside', 'contain'];
      const mode = modes[Math.floor(rnd() * 3)] as 'free' | 'inside' | 'contain';
      const scale = axisTicks(lo, hi, { count, bounds: mode });

      expect(scale.ticks.length).toBeGreaterThanOrEqual(1);
      for (let i = 1; i < scale.ticks.length; i++) {
        const a = scale.ticks[i - 1] as number;
        const b = scale.ticks[i] as number;
        // Ascending, evenly spaced, and every label exact at its precision.
        expect(b).toBeGreaterThan(a);
        expect(Math.abs(b - a - scale.step)).toBeLessThan(Math.abs(scale.step) * 1e-6 + 1e-9);
      }
      for (const tick of scale.ticks) {
        expect(Number(tick.toFixed(scale.decimals))).toBeCloseTo(tick, 9);
      }
      if (mode === 'contain') {
        expect(scale.min).toBeLessThanOrEqual(lo + 1e-9);
        expect(scale.max).toBeGreaterThanOrEqual(hi - 1e-9);
      }
      if (mode === 'inside' && scale.score !== 0) {
        expect(scale.min).toBeGreaterThanOrEqual(lo - 1e-9);
        expect(scale.max).toBeLessThanOrEqual(hi + 1e-9);
      }
    }
  });
});

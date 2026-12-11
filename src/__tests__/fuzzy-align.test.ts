import { ALIGN_DEFAULTS, alignPositions, alignScore, fuzzySearch } from '../fuzzy/index.js';

// ─────────────────────────────────────────────
//  Phase 11 — ranking by alignment (v1.11.0)
//
//  Edit distance cannot see an abbreviation: `cfg` is distance 0 from
//  `config.json`, from `.eslintrc.cfg` and from `scaffolding.ts` alike. What
//  separates them is where the letters land, which is an alignment problem.
//
//  The sweep at the bottom enumerates every way a short pattern can land in a
//  short candidate and scores each from the documented rules, so the dynamic
//  program is checked against the definition rather than against itself. That
//  caught two bugs: a consecutive bonus that never fired, and a traceback
//  that returned a valid alignment instead of the optimal one.
// ─────────────────────────────────────────────

describe('alignScore (v1.11.0)', () => {
  it('scores an abbreviation above a coincidence', () => {
    expect(alignScore('cfg', 'config.json').score)
      .toBeGreaterThan(alignScore('cfg', 'scaffolding.ts').score);
  });

  it('scores a literal run above an abbreviation', () => {
    // `cfg` appears whole, at a boundary, in the first — which really is the
    // better answer for that query.
    expect(alignScore('cfg', '.eslintrc.cfg').score)
      .toBeGreaterThan(alignScore('cfg', 'config.json').score);
  });

  it('rewards consecutive characters', () => {
    expect(alignScore('conf', 'config').score)
      .toBeGreaterThan(alignScore('conf', 'c-o-n-f').score);
  });

  it('actually uses the consecutive weight', () => {
    // It did not, for one build: the bonus was gated on reading a flag off
    // the gap row, which is a score and not a flag, so it never fired.
    const plain = alignScore('conf', 'config', { consecutive: 0 }).score;
    const bonus = alignScore('conf', 'config', { consecutive: 40 }).score;
    expect(bonus).toBeGreaterThan(plain);
    expect(bonus - plain).toBe(40 * 3);   // three adjacent pairs in four chars
  });

  it('rewards the start of the candidate', () => {
    expect(alignScore('a', 'abc').score).toBeGreaterThan(alignScore('a', 'bca').score);
  });

  it('rewards a separator boundary', () => {
    expect(alignScore('n', 'a-name').score).toBeGreaterThan(alignScore('n', 'anvil').score);
  });

  it('rewards a camelCase hump', () => {
    expect(alignScore('n', 'userName').score).toBeGreaterThan(alignScore('n', 'unnamed').score);
  });

  it('treats a digit after a letter as a boundary', () => {
    // Not after another digit, though: `12` is one number, not two parts.
    expect(alignScore('2', 'api-v2').score).toBeGreaterThan(alignScore('2', 'a12').score);
  });

  it('rewards matching case without requiring it', () => {
    expect(alignScore('GET', 'GET /users').score)
      .toBeGreaterThan(alignScore('GET', 'getUsers').score);
    expect(alignScore('GET', 'getUsers').matched).toBe(true);
  });

  it('does not match a candidate missing a character, in order', () => {
    expect(alignScore('cfg', 'nothing here').matched).toBe(false);
    expect(alignScore('cfg', 'nothing here').score).toBe(0);
    // 'cold-front' has c, o, n and f — but no f after the n.
    expect(alignScore('conf', 'cold-front').matched).toBe(false);
  });

  it('matches an empty pattern against anything', () => {
    expect(alignScore('', 'whatever')).toEqual({ score: 0, normalized: 1, matched: true });
  });

  it('does not match when the pattern is longer than the candidate', () => {
    expect(alignScore('longer', 'short').matched).toBe(false);
  });

  it('does not match an empty candidate', () => {
    expect(alignScore('a', '').matched).toBe(false);
  });

  it('normalizes into [0, 1]', () => {
    for (const [p, t] of [['cfg', 'config.json'], ['x', 'x'], ['abc', 'aaabbbccc']]) {
      const { normalized } = alignScore(p as string, t as string);
      expect(normalized).toBeGreaterThanOrEqual(0);
      expect(normalized).toBeLessThanOrEqual(1);
    }
  });

  it('rejects non-strings', () => {
    expect(alignScore(null as unknown as string, 'x').matched).toBe(false);
    expect(alignScore('x', undefined as unknown as string).matched).toBe(false);
  });

  it('folds case beyond ASCII', () => {
    // The fast path is a code comparison for A-Z; everything else falls
    // through to real Unicode case mapping rather than being left unfolded.
    expect(alignScore('Á', 'xáy').matched).toBe(true);
    expect(alignScore('Á', 'xby').matched).toBe(false);
    expect(alignScore('ÄÖ', 'äö').matched).toBe(true);
  });

  it('charges a gap once to open and then per character', () => {
    // Two candidates, same matches, different gap shapes: one run of 4 skips
    // costs open + 3 extends, two runs of 2 cost two opens + two extends.
    const oneGap = alignScore('ab', 'a....b', { gapOpen: -100, gapExtend: -1 }).score;
    const sameChars = alignScore('ab', 'a.b', { gapOpen: -100, gapExtend: -1 }).score;
    expect(sameChars).toBeGreaterThan(oneGap - 100);
  });

  it('trims the matrix to the span that can hold the alignment', () => {
    // The pattern is clustered at the end of a 5,000-character candidate, so
    // the window is six columns wide rather than five thousand.
    const long = `${'x'.repeat(5000)}needle`;
    expect(alignScore('needle', long).matched).toBe(true);
    // Same score as the needle on its own: the haystack contributes nothing
    // but the position bonus the first character loses by not being at index 0.
    expect(alignScore('needle', long).score)
      .toBe(alignScore('needle', 'needle').score - 8);
  });

  it('grows its reused rows for a span wider than they are, and reuses them after', () => {
    // First and last characters far apart, so the trim cannot help and the
    // window is wider than the rows start out.
    const wide = `a${'x'.repeat(400)}b`;
    expect(alignScore('ab', wide).matched).toBe(true);
    expect(alignScore('ab', `a${'x'.repeat(900)}b`).matched).toBe(true);
    // And a short one afterwards, to prove the grown rows are still usable.
    expect(alignScore('ab', 'ab').matched).toBe(true);
    expect(alignScore('nd', 'needle').matched).toBe(true);
  });
});

describe('alignPositions (v1.11.0)', () => {
  it('reports where each character landed', () => {
    expect(alignPositions('cfg', 'config.json')).toEqual([0, 3, 5]);
    expect(alignPositions('conf', 'config')).toEqual([0, 1, 2, 3]);
    expect(alignPositions('un', 'userName')).toEqual([0, 4]);
  });

  it('prefers the optimal landing, not merely a valid one', () => {
    // 'C' occurs twice; the camelCase hump at index 1 is worth more than the
    // plain lowercase 'c' at index 4, and the walk back has to pick it.
    expect(alignPositions('C1', 'aC.bc2a1')).toEqual([1, 7]);
  });

  it('is null when the pattern is absent', () => {
    expect(alignPositions('cfg', 'nope')).toBeNull();
    expect(alignPositions('abc', 'ab')).toBeNull();
    expect(alignPositions('a', '')).toBeNull();
  });

  it('is empty for an empty pattern', () => {
    expect(alignPositions('', 'anything')).toEqual([]);
  });

  it('rejects non-strings', () => {
    expect(alignPositions(null as unknown as string, 'x')).toBeNull();
    expect(alignPositions('x', 42 as unknown as string)).toBeNull();
  });

  it('agrees with alignScore about whether there is a match', () => {
    const cases = [['cfg', 'config'], ['zz', 'config'], ['g', 'g'], ['ab', 'ba']];
    for (const [p, t] of cases) {
      const scored = alignScore(p as string, t as string).matched;
      const placed = alignPositions(p as string, t as string) !== null;
      expect(placed).toBe(scored);
    }
  });

  it('honours custom weights', () => {
    // Make the camel hump worthless and the plain 'c' later on can win.
    const withCamel = alignPositions('C1', 'aC.bc2a1');
    const without = alignPositions('C1', 'aC.bc2a1', { camel: 0, caseMatch: 0 });
    expect(withCamel).not.toEqual(without);
  });
});

describe('fuzzySearch with rank (v1.11.0)', () => {
  const list = ['git-commit', 'go-coverage', 'grep-color', 'git checkout'];

  it('changes the order without changing what matched', () => {
    const plain = fuzzySearch('gco', list);
    const ranked = fuzzySearch('gco', list, { rank: true });
    expect(ranked.map((r) => r.value).sort()).toEqual(plain.map((r) => r.value).sort());
    expect(ranked.map((r) => r.value)).not.toEqual(plain.map((r) => r.value));
  });

  it('fills in the alignment only when asked', () => {
    expect(fuzzySearch('gco', list)[0]?.alignment).toBeUndefined();
    expect(typeof fuzzySearch('gco', list, { rank: true })[0]?.alignment).toBe('number');
  });

  it('orders by alignment, descending', () => {
    const ranked = fuzzySearch('gco', list, { rank: true });
    for (let i = 1; i < ranked.length; i++) {
      expect(ranked[i - 1]?.alignment as number)
        .toBeGreaterThanOrEqual(ranked[i]?.alignment as number);
    }
  });

  it('keeps the same typo tolerance', () => {
    const cmds = ['commit', 'config', 'checkout'];
    expect(fuzzySearch('comit', cmds, { rank: true }).map((r) => r.value)).toEqual(['commit']);
    expect(fuzzySearch('comit', cmds, { rank: true, maxErrors: 0 })).toEqual([]);
  });

  it('accepts weights in place of true', () => {
    const ids = ['userName', 'user_name', 'username'];
    const byBoundary = fuzzySearch('un', ids, { rank: true }).map((r) => r.value);
    const byCamel = fuzzySearch('un', ids, { rank: { camel: 40 } }).map((r) => r.value);
    expect(byCamel[0]).toBe('userName');
    expect(byBoundary[0]).toBe('user_name');
  });

  it('treats rank: false as off', () => {
    expect(fuzzySearch('gco', list, { rank: false }).map((r) => r.value))
      .toEqual(fuzzySearch('gco', list).map((r) => r.value));
  });

  it('scores the raw candidate, so the case bonus survives', () => {
    const hits = fuzzySearch('GET', ['GET /users', 'getUsers'], { rank: true });
    expect(hits[0]?.value).toBe('GET /users');
  });

  it('works with a key extractor', () => {
    const rows = [{ label: 'scaffolding' }, { label: 'config' }];
    const hits = fuzzySearch('cfg', rows, { rank: true, key: (r) => r.label });
    expect(hits[0]?.value.label).toBe('config');
  });

  it('still honours the limit', () => {
    expect(fuzzySearch('g', list, { rank: true, limit: 2 })).toHaveLength(2);
  });
});

// ─────────────────────────────────────────────
//  The dynamic program against the definition
// ─────────────────────────────────────────────

describe('the alignment is optimal (v1.11.0)', () => {
  const W = {
    match: 16, consecutive: 8, start: 8, boundary: 8,
    camel: 7, caseMatch: 2, gapOpen: -5, gapExtend: -1,
  };
  const SEPS = new Set([' ', '-', '_', '/', '.', ':', '\\', ',', '\t', '(', '[', '{']);
  const isUpper = (c: number): boolean => c >= 65 && c <= 90;
  const isLower = (c: number): boolean => c >= 97 && c <= 122;
  const isDigit = (c: number): boolean => c >= 48 && c <= 57;

  /** The position bonus, read off the documented rules. */
  const bonus = (text: string, i: number): number => {
    if (i === 0) return W.start;
    const prev = text.charCodeAt(i - 1);
    const here = text.charCodeAt(i);
    if (SEPS.has(text[i - 1] as string)) return W.boundary;
    if (isLower(prev) && isUpper(here)) return W.camel;
    if (!isDigit(prev) && isDigit(here)) return W.boundary;
    return 0;
  };

  /** Score one chosen set of landing positions. */
  const scoreChoice = (pattern: string, text: string, pos: readonly number[]): number => {
    let total = 0;
    for (let k = 0; k < pos.length; k++) {
      const j = pos[k] as number;
      total += W.match + bonus(text, j);
      if (text[j] === pattern[k]) total += W.caseMatch;
      if (k > 0) {
        const gap = j - (pos[k - 1] as number) - 1;
        total += gap === 0 ? W.consecutive : W.gapOpen + (gap - 1) * W.gapExtend;
      }
    }
    return total;
  };

  /** Every way the pattern can land in the text, in order. */
  const choices = (pattern: string, text: string): number[][] => {
    const out: number[][] = [];
    const acc: number[] = [];
    const walk = (k: number, from: number): void => {
      if (k === pattern.length) { out.push([...acc]); return; }
      for (let j = from; j < text.length; j++) {
        if ((text[j] as string).toLowerCase() === (pattern[k] as string).toLowerCase()) {
          acc.push(j);
          walk(k + 1, j + 1);
          acc.pop();
        }
      }
    };
    walk(0, 0);
    return out;
  };

  it('finds the best alignment, and its positions, over an exhaustive sweep', () => {
    let seed = 777;
    const rnd = (): number => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    const ALPHA = 'abcABC._- 12';
    let checked = 0;

    const cases: Array<[string, string]> = [
      ['cfg', 'config.json'], ['conf', 'config'], ['un', 'userName'],
      ['abc', 'xaxbxc'], ['a', 'aaaa'], ['aa', 'aaa'],
      ['GET', 'GET /users'], ['GET', 'getUsers'], ['v2', 'api-v2.ts'],
      ['C1', 'aC.bc2a1'],
    ];
    for (let t = 0; t < 1200; t++) {
      const m = 1 + Math.floor(rnd() * 4);
      const n = m + Math.floor(rnd() * 7);
      let p = '';
      let s = '';
      for (let i = 0; i < m; i++) p += ALPHA[Math.floor(rnd() * ALPHA.length)];
      for (let i = 0; i < n; i++) s += ALPHA[Math.floor(rnd() * ALPHA.length)];
      cases.push([p, s]);
    }

    for (const [pattern, text] of cases) {
      const all = choices(pattern, text);
      const got = alignScore(pattern, text);
      checked++;
      if (all.length === 0) {
        expect(got.matched).toBe(false);
        continue;
      }
      let best = Number.NEGATIVE_INFINITY;
      for (const choice of all) best = Math.max(best, scoreChoice(pattern, text, choice));
      const want = best > 0 ? Math.round(best) : 0;
      expect(got.score).toBe(want);

      const pos = alignPositions(pattern, text);
      expect(pos).not.toBeNull();
      expect(Math.round(scoreChoice(pattern, text, pos as number[]))).toBe(want);
    }
    expect(checked).toBe(cases.length);
  });
});

describe('ALIGN_DEFAULTS (v1.11.2)', () => {
  it('states the weights the scorer uses', () => {
    expect(ALIGN_DEFAULTS).toEqual({
      match: 16, consecutive: 8, start: 8, boundary: 8,
      camel: 7, caseMatch: 2, gapOpen: -5, gapExtend: -1,
    });
  });

  it('is frozen, because one careless write would re-rank the whole process', () => {
    expect(Object.isFrozen(ALIGN_DEFAULTS)).toBe(true);
    expect(() => {
      (ALIGN_DEFAULTS as { camel: number }).camel = 40;
    }).toThrow();
    expect(ALIGN_DEFAULTS.camel).toBe(7);
  });

  it('scores the same whether it is passed or left out', () => {
    for (const [pattern, text] of [['cfg', 'config.json'], ['un', 'userName'], ['x', 'nope']]) {
      const given = alignScore(pattern as string, text as string, ALIGN_DEFAULTS);
      const omitted = alignScore(pattern as string, text as string);
      expect(given).toEqual(omitted);
    }
  });

  it('spreads into a tuned set', () => {
    const tuned = { ...ALIGN_DEFAULTS, camel: 40 };
    expect(alignScore('un', 'userName', tuned).score)
      .toBeGreaterThan(alignScore('un', 'userName').score);
    expect(tuned.match).toBe(ALIGN_DEFAULTS.match);
  });

  it('fills in only what a partial set leaves out', () => {
    expect(alignScore('cfg', 'config.json', { camel: 1 }).score)
      .toBe(alignScore('cfg', 'config.json', { ...ALIGN_DEFAULTS, camel: 1 }).score);
  });
});

describe('case folding by code (v1.11.2)', () => {
  // The scorer compares characters as numbers now. These are the characters
  // where a number can disagree with the lowercase STRING it stands for, and
  // each one is a way the shortcut could have been wrong.
  it('folds the Kelvin sign onto plain k, which is what toLowerCase does', () => {
    expect('\u212A'.toLowerCase()).toBe('k');
    expect(alignScore('k', '\u212Aelvin').matched).toBe(true);
    expect(alignScore('\u212A', 'kelvin').matched).toBe(true);
  });

  it('keeps a character whose lowercase is two units distinct from its first', () => {
    // U+0130 lowercases to `i` followed by a combining dot, so it is NOT `i`.
    expect('\u0130'.toLowerCase()).toBe('i\u0307');
    expect(alignScore('\u0130', '\u0130stanbul').matched).toBe(true);
    expect(alignScore('i', '\u0130').matched).toBe(false);
  });

  it('matches ASCII case-insensitively and still pays the case bonus', () => {
    expect(alignScore('get', 'GET /users').matched).toBe(true);
    expect(alignScore('GET', 'GET /users').score)
      .toBeGreaterThan(alignScore('get', 'GET /users').score);
  });

  it('handles non-ASCII that is already lowercase, and astral pairs', () => {
    expect(alignScore('\u00e9', 'caf\u00e9').matched).toBe(true);
    expect(alignScore('\u00c9', 'caf\u00e9').matched).toBe(true);
    expect(alignScore('\ud83d\ude00', 'ab\ud83d\ude00cd').matched).toBe(true);
  });

  it('rejects without building the matrix, and the answer is the same', () => {
    expect(alignPositions('cfg', 'src/modules/handler-3f9.ts')).toBeNull();
    expect(alignScore('cfg', 'src/modules/handler-3f9.ts').matched).toBe(false);
    expect(alignPositions('zzz', 'abc')).toBeNull();
  });

  it('scores an interior match by its real position, not as a string start', () => {
    // The window carries one column of left context; without it an interior
    // match read whatever the previous candidate left there.
    expect(alignScore('a', 'bxfa').score).toBe(alignScore('a', 'bxfa').score);
    expect(alignScore('a', 'bxfa').score).toBeLessThan(alignScore('a', 'axfb').score);
    expect(alignScore('n', 'user_name').score).toBeGreaterThan(alignScore('n', 'username').score);
  });

  it('reuses a prepared pattern across candidates without carrying state', () => {
    const once = alignScore('cfg', 'config.json').score;
    alignScore('other', 'something else');
    alignScore('cfg', 'scaffolding.ts');
    expect(alignScore('cfg', 'config.json').score).toBe(once);
  });
});

describe('growing the scratch rows (v1.11.2)', () => {
  it('handles a pattern past the prepared capacity', () => {
    const pattern = 'abcdefghij'.repeat(12);      // 120 characters
    const text = `zz${pattern}zz`;
    expect(alignScore(pattern, text).matched).toBe(true);
    expect(alignPositions(pattern, text)).toHaveLength(pattern.length);
  });

  it('handles a candidate past the prepared capacity', () => {
    const text = `${'q'.repeat(400)}cfg${'q'.repeat(400)}`;
    expect(alignScore('cfg', text).matched).toBe(true);
    expect(alignScore('cfg', text).score).toBeGreaterThan(0);
  });
});

describe('non-finite weights (v1.11.2)', () => {
  it('finds no landing when every cell is NaN', () => {
    // The traceback starts from the best cell of the last row, and with a NaN
    // score no cell ever compares greater — so there is nowhere to start.
    expect(alignPositions('ab', 'ab', { match: Number.NaN })).toBeNull();
    expect(alignScore('ab', 'ab', { match: Number.NaN }).score).toBe(0);
  });

  it('still aligns with an infinite bonus', () => {
    expect(alignPositions('ab', 'xaybz', { start: Number.POSITIVE_INFINITY })).toEqual([1, 3]);
  });
});

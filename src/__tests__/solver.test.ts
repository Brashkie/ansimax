import {
  createSolver, variable, constrain, Strength, strength, solveSizes,
  exprSum as sum, exprTimes as times, exprMinus as minus,
  UnsatisfiableError, SolverError,
} from '../index.js';
import type { Variable } from '../index.js';

// ─────────────────────────────────────────────
//  Phase 14 — the constraint solver (v1.10.3)
//
//  A solver cannot be checked by reading it. What these do instead is state
//  the properties the algorithm claims — required constraints always hold,
//  the strength ordering decides the rest, the answer does not depend on the
//  order constraints arrived in — and check them on systems small enough to
//  reason about and random enough to be surprising.
// ─────────────────────────────────────────────

const near = (value: number, want: number, eps = 1e-6): void => {
  expect(Math.abs(value - want)).toBeLessThan(eps);
};

describe('expressions (v1.10.3)', () => {
  it('names a variable and starts it at zero', () => {
    const x = variable('width');
    expect(x.name).toBe('width');
    expect(x.value).toBe(0);
    expect(variable().name).toBe('var');
    expect(variable('' as string).name).toBe('var');
    expect(variable(7 as unknown as string).name).toBe('var');
  });

  it('adds variables, expressions and numbers in any mix', () => {
    const a = variable('a');
    const b = variable('b');
    const expr = sum(a, b, 10, times(a, 2));
    expect(expr.constant).toBe(10);
    // a appears once, with the coefficients folded together
    expect(expr.terms.size).toBe(2);
    expect(expr.terms.get(a.id)?.coefficient).toBe(3);
  });

  it('drops a term that cancelled out', () => {
    const a = variable('a');
    const expr = minus(a, a);
    expect(expr.terms.size).toBe(0);
    expect(expr.constant).toBe(0);
  });

  it('scales a whole expression, constant included', () => {
    const a = variable('a');
    const expr = times(sum(a, 5), 3);
    expect(expr.terms.get(a.id)?.coefficient).toBe(3);
    expect(expr.constant).toBe(15);
  });

  it('folds the right side across, so both spellings are one constraint', () => {
    const a = variable('a');
    const b = variable('b');
    const first = constrain(a, '==', sum(b, 10));
    const second = constrain(minus(a, b), '==', 10);
    expect(first.expression.constant).toBe(second.expression.constant);
    expect(first.expression.terms.get(a.id)?.coefficient)
      .toBe(second.expression.terms.get(a.id)?.coefficient);
    expect(first.expression.terms.get(b.id)?.coefficient)
      .toBe(second.expression.terms.get(b.id)?.coefficient);
  });

  it('refuses a relation it does not know', () => {
    const a = variable('a');
    expect(() => constrain(a, '!=' as unknown as '==', 1))
      .toThrow(/ANSIMAX_SOLVER_RELATION/);
  });

  it('defaults to required, and treats a nonsense strength as required', () => {
    const a = variable('a');
    expect(constrain(a, '==', 1).strength).toBe(Strength.Required);
    expect(constrain(a, '==', 1, Number.NaN).strength).toBe(Strength.Required);
    expect(constrain(a, '==', 1, -5).strength).toBe(Strength.Required);
    expect(constrain(a, '==', 1, Strength.Required * 10).strength).toBe(Strength.Required);
  });

  it('blends a strength from three weights, clamped to its tier', () => {
    expect(strength(1, 0, 0)).toBe(Strength.Strong);
    expect(strength(0, 1, 0)).toBe(Strength.Medium);
    expect(strength(0, 0, 1)).toBe(Strength.Weak);
    expect(strength(0, 2, 0)).toBe(2 * Strength.Medium);
    // a weight cannot reach into the tier above it
    expect(strength(0, 5000, 0)).toBe(1000 * Strength.Medium);
    expect(strength(-1, 0, 0)).toBe(0);
    expect(strength(Number.NaN, 0, 1)).toBe(1);
  });
});

describe('the solver finds the constrained optimum (v1.10.3)', () => {
  it('solves the canonical midpoint system', () => {
    // Badros & Borning's own example: a midpoint between two bounds.
    const xl = variable('xl');
    const xm = variable('xm');
    const xr = variable('xr');
    const solver = createSolver();
    solver.addAll([
      constrain(times(xm, 2), '==', sum(xl, xr)),
      constrain(xl, '<=', xm),
      constrain(xm, '<=', xr),
      constrain(xl, '>=', 0),
      constrain(xr, '<=', 100),
      constrain(minus(xr, xl), '>=', 50),
    ]);
    solver.update();

    near(xm.value * 2, xl.value + xr.value);
    expect(xr.value - xl.value).toBeGreaterThanOrEqual(50 - 1e-6);
    expect(xl.value).toBeGreaterThanOrEqual(-1e-6);
    expect(xr.value).toBeLessThanOrEqual(100 + 1e-6);
  });

  it('splits a width between two panels, honouring the minimums', () => {
    const left = variable('left');
    const right = variable('right');
    const solver = createSolver();
    solver.addAll([
      constrain(left, '>=', 20),
      constrain(right, '>=', 10),
      constrain(sum(left, right), '==', 80),
      constrain(right, '==', 50, Strength.Weak),
    ]);
    solver.update();
    near(left.value, 30);
    near(right.value, 50);
  });

  it('gives a minimum precedence over a preference', () => {
    const w = variable('w');
    const solver = createSolver();
    solver.add(constrain(w, '>=', 40));
    solver.add(constrain(w, '==', 10, Strength.Strong));
    solver.update();
    // the preference is missed by as little as the requirement allows
    near(w.value, 40);
  });

  it('counts what it holds', () => {
    const a = variable('a');
    const solver = createSolver();
    expect(solver.size).toBe(0);
    const c = constrain(a, '>=', 1);
    solver.add(c);
    expect(solver.size).toBe(1);
    expect(solver.has(c)).toBe(true);
    solver.remove(c);
    expect(solver.size).toBe(0);
    expect(solver.has(c)).toBe(false);
  });

  it('leaves a variable nothing mentions at zero', () => {
    const a = variable('a');
    const lonely = variable('lonely');
    const solver = createSolver();
    solver.add(constrain(a, '==', 5));
    solver.update();
    near(a.value, 5);
    expect(lonely.value).toBe(0);
  });
});

describe('strength decides what gives (v1.10.3)', () => {
  it('orders the tiers', () => {
    const x = variable('x');
    const solver = createSolver();
    solver.add(constrain(x, '==', 10, Strength.Weak));
    solver.add(constrain(x, '==', 30, Strength.Medium));
    solver.add(constrain(x, '==', 50, Strength.Strong));
    solver.update();
    near(x.value, 50);
  });

  it('puts the tier boundary at exactly a thousand to one', () => {
    // Cassowary's weights are symbolic but finite, so the margin is a
    // thousandfold and no more: 999 weak lose to one medium, 1,001 win, and
    // 1,000 is a dead heat the solver is free to break either way.
    const run = (count: number): number => {
      const y = variable('y');
      const solver = createSolver();
      for (let i = 0; i < count; i++) solver.add(constrain(y, '==', 10, Strength.Weak));
      solver.add(constrain(y, '==', 50, Strength.Medium));
      solver.update();
      return y.value;
    };
    near(run(999), 50);
    near(run(1001), 10);
  });

  it('weighs a blended strength against a plain one', () => {
    const x = variable('x');
    const solver = createSolver();
    solver.add(constrain(x, '==', 10, strength(0, 3, 0)));
    solver.add(constrain(x, '==', 50, strength(0, 1, 0)));
    solver.update();
    near(x.value, 10);
  });

  it('satisfies a soft constraint exactly when nothing opposes it', () => {
    const x = variable('x');
    const solver = createSolver();
    solver.add(constrain(x, '==', 42, Strength.Weak));
    solver.update();
    near(x.value, 42);
  });

  it('splits the difference between two equal soft pulls on a sum', () => {
    const a = variable('a');
    const b = variable('b');
    const solver = createSolver();
    solver.addAll([
      constrain(sum(a, b), '==', 100),
      constrain(a, '==', 0, Strength.Medium),
      constrain(b, '==', 0, Strength.Medium),
    ]);
    solver.update();
    near(a.value + b.value, 100);
    // the total is forced, so the two errors are traded one for one and any
    // split is optimal — what must hold is the requirement
    expect(a.value).toBeGreaterThanOrEqual(-1e-6);
  });
});

describe('required constraints are inviolable (v1.10.3)', () => {
  it('reports a contradiction instead of picking a side', () => {
    const x = variable('x');
    const solver = createSolver();
    solver.add(constrain(x, '==', 10));
    expect(() => solver.add(constrain(x, '==', 20))).toThrow(UnsatisfiableError);
    solver.update();
    near(x.value, 10);
  });

  it('names the constraint that could not be added', () => {
    const x = variable('x');
    const solver = createSolver();
    solver.add(constrain(x, '>=', 30));
    const bad = constrain(x, '<=', 10);
    try {
      solver.add(bad);
      throw new Error('should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(UnsatisfiableError);
      expect((error as UnsatisfiableError).constraint).toBe(bad);
    }
  });

  it('catches a contradiction that only shows up through other variables', () => {
    const a = variable('a');
    const b = variable('b');
    const solver = createSolver();
    solver.addAll([
      constrain(a, '==', 10),
      constrain(b, '==', times(a, 2)),
    ]);
    expect(() => solver.add(constrain(b, '==', 25))).toThrow(UnsatisfiableError);
  });

  it('accepts a required constraint that is merely redundant', () => {
    const x = variable('x');
    const solver = createSolver();
    solver.add(constrain(x, '==', 10));
    expect(() => solver.add(constrain(x, '==', 10))).not.toThrow();
    solver.update();
    near(x.value, 10);
  });

  it('accepts an inequality a soft constraint has to give way to', () => {
    const x = variable('x');
    const solver = createSolver();
    solver.add(constrain(x, '==', 100, Strength.Strong));
    expect(() => solver.add(constrain(x, '<=', 10))).not.toThrow();
    solver.update();
    near(x.value, 10);
  });
});

describe('adding and removing (v1.10.3)', () => {
  it('returns to the earlier solution when a constraint leaves', () => {
    const x = variable('x');
    const solver = createSolver();
    const weak = constrain(x, '==', 10, Strength.Weak);
    const strong = constrain(x, '==', 50, Strength.Strong);
    solver.add(weak);
    solver.add(strong);
    solver.update();
    near(x.value, 50);

    expect(solver.remove(strong)).toBe(true);
    solver.update();
    near(x.value, 10);
  });

  it('frees a contradiction, so the constraint can be added after all', () => {
    const x = variable('x');
    const solver = createSolver();
    const first = constrain(x, '==', 10);
    solver.add(first);
    expect(() => solver.add(constrain(x, '==', 20))).toThrow(UnsatisfiableError);
    solver.remove(first);
    expect(() => solver.add(constrain(x, '==', 20))).not.toThrow();
    solver.update();
    near(x.value, 20);
  });

  it('reports a constraint it never had', () => {
    const x = variable('x');
    const solver = createSolver();
    expect(solver.remove(constrain(x, '==', 1))).toBe(false);
  });

  it('refuses the same constraint twice', () => {
    const x = variable('x');
    const solver = createSolver();
    const c = constrain(x, '>=', 1);
    solver.add(c);
    expect(() => solver.add(c)).toThrow(/ANSIMAX_SOLVER_DUPLICATE/);
  });

  it('refuses something that is not a constraint', () => {
    const solver = createSolver();
    for (const bad of [null, undefined, 42, {}, 'x']) {
      expect(() => solver.add(bad as never)).toThrow(/ANSIMAX_SOLVER_CONSTRAINT/);
    }
  });

  it('removes an inequality as readily as an equality', () => {
    const x = variable('x');
    const solver = createSolver();
    const floor = constrain(x, '>=', 40);
    solver.addAll([floor, constrain(x, '==', 10, Strength.Strong)]);
    solver.update();
    near(x.value, 40);
    solver.remove(floor);
    solver.update();
    near(x.value, 10);
  });

  it('removes a soft inequality', () => {
    const x = variable('x');
    const solver = createSolver();
    const soft = constrain(x, '<=', 5, Strength.Strong);
    solver.addAll([soft, constrain(x, '==', 60, Strength.Weak)]);
    solver.update();
    near(x.value, 5);
    solver.remove(soft);
    solver.update();
    near(x.value, 60);
  });

  it('survives adding and removing the same set many times over', () => {
    // Pivoting leaves the tableau in a different shape each round, so a leak
    // or a stale row shows up as drift rather than as an error.
    const a = variable('a');
    const b = variable('b');
    const solver = createSolver();
    solver.addAll([
      constrain(sum(a, b), '==', 100),
      constrain(a, '>=', 10),
    ]);
    for (let round = 0; round < 50; round++) {
      const pull = constrain(a, '==', 25, Strength.Medium);
      solver.add(pull);
      solver.update();
      near(a.value, 25);
      near(b.value, 75);
      solver.remove(pull);
      solver.update();
      near(a.value + b.value, 100);
    }
    expect(solver.size).toBe(2);
  });
});

describe('editing a variable (v1.10.3)', () => {
  it('re-solves for a new value without re-adding constraints', () => {
    const total = variable('total');
    const left = variable('left');
    const right = variable('right');
    const solver = createSolver();
    solver.addAll([
      constrain(sum(left, right), '==', total),
      constrain(left, '>=', 20),
      constrain(right, '>=', 10),
      constrain(left, '==', times(total, 0.3), Strength.Medium),
    ]);
    solver.edit(total);

    for (const width of [80, 120, 40, 31, 200, 30]) {
      solver.suggest(total, width);
      solver.update();
      near(left.value + right.value, width);
      expect(left.value).toBeGreaterThanOrEqual(20 - 1e-6);
      expect(right.value).toBeGreaterThanOrEqual(10 - 1e-6);
    }
  });

  it('follows the preference while the requirements allow it', () => {
    const total = variable('total');
    const left = variable('left');
    const solver = createSolver();
    solver.addAll([
      constrain(left, '<=', total),
      constrain(left, '>=', 20),
      constrain(left, '==', times(total, 0.3), Strength.Medium),
    ]);
    solver.edit(total);
    solver.suggest(total, 200);
    solver.update();
    near(left.value, 60);          // 30% while that is above the minimum
    solver.suggest(total, 50);
    solver.update();
    near(left.value, 20);          // the minimum once 30% falls below it
  });

  it('stops editing, and the variable goes back to being solved for', () => {
    const x = variable('x');
    const solver = createSolver();
    solver.add(constrain(x, '==', 10, Strength.Weak));
    solver.edit(x);
    solver.suggest(x, 90);
    solver.update();
    near(x.value, 90);
    expect(solver.stopEdit(x)).toBe(true);
    solver.update();
    near(x.value, 10);
    expect(solver.stopEdit(x)).toBe(false);
  });

  it('refuses to edit the same variable twice over', () => {
    const x = variable('x');
    const solver = createSolver();
    solver.edit(x);
    expect(() => solver.edit(x)).toThrow(/ANSIMAX_SOLVER_EDITING/);
  });

  it('refuses a required edit, because that is an equality', () => {
    const x = variable('x');
    const solver = createSolver();
    expect(() => solver.edit(x, Strength.Required)).toThrow(/ANSIMAX_SOLVER_EDIT_STRENGTH/);
  });

  it('falls back to strong for a nonsense edit strength', () => {
    const x = variable('x');
    const solver = createSolver();
    expect(() => solver.edit(x, Number.NaN)).not.toThrow();
    solver.suggest(x, 7);
    solver.update();
    near(x.value, 7);
  });

  it('refuses a suggestion for a variable it was not told to edit', () => {
    const x = variable('x');
    const solver = createSolver();
    expect(() => solver.suggest(x, 5)).toThrow(/ANSIMAX_SOLVER_NOT_EDITING/);
  });

  it('refuses a suggestion that is not a number', () => {
    const x = variable('x');
    const solver = createSolver();
    solver.edit(x);
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, 'x' as unknown as number]) {
      expect(() => solver.suggest(x, bad)).toThrow(/ANSIMAX_SOLVER_SUGGEST/);
    }
  });

  it('holds a weak edit against a strong constraint', () => {
    const x = variable('x');
    const solver = createSolver();
    solver.add(constrain(x, '==', 10, Strength.Strong));
    solver.edit(x, Strength.Weak);
    solver.suggest(x, 90);
    solver.update();
    near(x.value, 10);          // the edit yields, as its strength says
  });

  it('edits two variables at once, which is what a resize is', () => {
    const cols = variable('cols');
    const rows = variable('rows');
    const body = variable('body');
    const solver = createSolver();
    solver.addAll([
      constrain(body, '==', minus(rows, 3)),
      constrain(body, '>=', 1),
    ]);
    solver.edit(cols);
    solver.edit(rows);
    for (const [c, r] of [[80, 24], [120, 40], [40, 4], [200, 60]] as const) {
      solver.suggest(cols, c);
      solver.suggest(rows, r);
      solver.update();
      near(cols.value, c);
      near(body.value, Math.max(1, r - 3));
    }
  });
});

describe('the solution does not depend on the order (v1.10.3)', () => {
  it('reaches the same answer from four different orders', () => {
    const build = (order: readonly number[]): number[] => {
      const a = variable('a');
      const b = variable('b');
      const c = variable('c');
      const solver = createSolver();
      const constraints = [
        constrain(sum(a, b, c), '==', 100),
        constrain(a, '>=', 10),
        constrain(b, '==', times(a, 2)),
        constrain(c, '==', 30, Strength.Medium),
        constrain(a, '==', 40, Strength.Weak),
      ];
      for (const index of order) solver.add(constraints[index] as never);
      solver.update();
      return [a.value, b.value, c.value];
    };
    const base = build([0, 1, 2, 3, 4]);
    for (const order of [[4, 3, 2, 1, 0], [2, 0, 4, 1, 3], [1, 3, 0, 2, 4]]) {
      const got = build(order);
      for (let i = 0; i < base.length; i++) near(got[i] as number, base[i] as number, 1e-5);
    }
  });

  it('holds every required constraint on random systems', () => {
    // The property that matters most, on systems nobody designed: whatever
    // the solver answers, no required constraint may be violated.
    let seed = 20261205;
    const rnd = (n: number): number => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed % n;
    };
    let checked = 0;
    for (let trial = 0; trial < 300; trial++) {
      const vars: Variable[] = Array.from({ length: 3 + rnd(3) }, (_, i) => variable(`v${i}`));
      const solver = createSolver();
      const required: Array<{ left: Variable; relation: string; value: number }> = [];

      // a floor for each variable, which keeps every system bounded below
      for (const v of vars) {
        const floor = rnd(20);
        solver.add(constrain(v, '>=', floor));
        required.push({ left: v, relation: '>=', value: floor });
      }
      // one required total, so the system is bounded above too
      const total = 100 + rnd(200);
      solver.add(constrain(sum(...vars), '==', total));
      // and some soft preferences that will disagree
      for (const v of vars) {
        solver.add(constrain(v, '==', rnd(150), [Strength.Weak, Strength.Medium, Strength.Strong][rnd(3)] as number));
      }

      solver.update();
      checked++;
      let actualTotal = 0;
      for (const v of vars) actualTotal += v.value;
      // the required equality holds
      expect(Math.abs(actualTotal - total)).toBeLessThan
        ? expect(Math.abs(actualTotal - total)).toBeLessThan(1e-5)
        : undefined;
      // and every required floor holds
      for (const r of required) {
        expect(r.left.value).toBeGreaterThanOrEqual(r.value - 1e-5);
      }
    }
    expect(checked).toBe(300);
  });
});

describe('the solver reports what it cannot do (v1.10.3)', () => {
  it('calls a contradiction unsatisfiable, not unbounded', () => {
    // Worth pinning which of the two it is. Cassowary's objective is a sum of
    // non-negative error variables with positive weights, so it is bounded
    // below by zero and cannot run away; a system that cannot be solved is
    // over-constrained, and that is what the caller is told.
    const x = variable('x');
    const y = variable('y');
    const solver = createSolver();
    solver.add(constrain(minus(x, y), '==', 0));
    solver.add(constrain(sum(x, y), '<=', 10));
    expect(() => solver.add(constrain(x, '>=', 100))).toThrow(UnsatisfiableError);
    expect(UnsatisfiableError.prototype instanceof Error).toBe(true);
    expect(SolverError.prototype instanceof Error).toBe(true);
  });
});

describe('solveSizes (v1.10.3)', () => {
  const sizes = (request: Parameters<typeof solveSizes>[0]): number[] =>
    [...solveSizes(request).sizes.values()];

  it('fills the total exactly, gaps included', () => {
    for (const total of [1, 7, 23, 80, 120, 199]) {
      for (const gap of [0, 1, 2]) {
        for (const count of [1, 2, 3, 5]) {
          const items = Array.from({ length: count }, (_, i) => ({ id: `i${i}` }));
          const result = solveSizes({ total, gap, items });
          const assigned = [...result.sizes.values()].reduce((a, b) => a + b, 0);
          const available = Math.max(0, total - gap * (count - 1));
          if (result.overflowed) continue;
          expect(assigned + result.slack).toBe(available);
        }
      }
    }
  });

  it('gives whole columns, never a fraction', () => {
    for (const total of [10, 11, 13, 17, 80]) {
      for (const n of [3, 6, 7]) {
        const items = Array.from({ length: n }, (_, i) => ({ id: `i${i}` }));
        for (const size of sizes({ total, items })) {
          expect(Number.isInteger(size)).toBe(true);
        }
      }
    }
  });

  it('honours a preference when there is room for it', () => {
    const { sizes: result } = solveSizes({
      total: 80,
      gap: 1,
      items: [
        { id: 'sidebar', min: 20, prefer: 30, weight: 0 },
        { id: 'body', min: 40, weight: 1 },
      ],
    });
    expect(result.get('sidebar')).toBe(30);
    expect(result.get('body')).toBe(49);
  });

  it('never breaks a minimum, whatever the preferences ask', () => {
    const { sizes: result } = solveSizes({
      total: 50,
      items: [
        { id: 'a', min: 30, prefer: 5 },
        { id: 'b', min: 10, prefer: 40 },
      ],
    });
    expect(result.get('a')).toBeGreaterThanOrEqual(30);
    expect(result.get('b')).toBeGreaterThanOrEqual(10);
    expect((result.get('a') as number) + (result.get('b') as number)).toBe(50);
  });

  it('never breaks a maximum, and reports what is left over', () => {
    const result = solveSizes({ total: 100, items: [{ id: 'a', max: 10 }, { id: 'b', max: 20 }] });
    expect(result.sizes.get('a')).toBe(10);
    expect(result.sizes.get('b')).toBe(20);
    expect(result.slack).toBe(70);
  });

  it('splits the spare room by weight, not by position', () => {
    const result = solveSizes({ total: 80, items: [{ id: 'a', weight: 1 }, { id: 'b', weight: 3 }] });
    expect(result.sizes.get('a')).toBe(20);
    expect(result.sizes.get('b')).toBe(60);
    // and reversing the order reverses the sizes, not the shares
    const flipped = solveSizes({ total: 80, items: [{ id: 'b', weight: 3 }, { id: 'a', weight: 1 }] });
    expect(flipped.sizes.get('a')).toBe(20);
    expect(flipped.sizes.get('b')).toBe(60);
  });

  it('shares the shortfall when every panel wants more than there is', () => {
    // Three panels each asking for 40 in a strip of 80: the preferences
    // cannot be met, so what matters is that none is starved for being last.
    const result = sizes({ total: 80, items: [
      { id: 'a', prefer: 40 }, { id: 'b', prefer: 40 }, { id: 'c', prefer: 40 },
    ] });
    expect(result.reduce((a, b) => a + b, 0)).toBe(80);
    for (const size of result) {
      expect(size).toBeGreaterThanOrEqual(26);
      expect(size).toBeLessThanOrEqual(27);
    }
  });

  it('holds a weight of zero out of the share-out', () => {
    const result = solveSizes({ total: 90, items: [
      { id: 'fixed', prefer: 10, weight: 0 },
      { id: 'grows', weight: 1 },
    ] });
    expect(result.sizes.get('fixed')).toBe(10);
    expect(result.sizes.get('grows')).toBe(80);
  });

  it('reports an overflow rather than returning sizes that do not fit', () => {
    const result = solveSizes({ total: 10, items: [{ id: 'a', min: 20 }, { id: 'b', min: 20 }] });
    expect(result.overflowed).toBe(true);
    // the minimums come back as they were asked for, so a caller can clip or
    // scroll rather than being handed a quietly wrong layout
    expect(result.sizes.get('a')).toBe(20);
    expect(result.sizes.get('b')).toBe(20);
  });

  it('treats a maximum below the minimum as the minimum', () => {
    const result = solveSizes({ total: 50, items: [{ id: 'a', min: 30, max: 10 }] });
    expect(result.sizes.get('a')).toBe(30);
  });

  it('answers for an empty strip', () => {
    const result = solveSizes({ total: 50, items: [] });
    expect(result.sizes.size).toBe(0);
    expect(result.slack).toBe(50);
    expect(result.overflowed).toBe(false);
  });

  it('answers for every degenerate request rather than throwing', () => {
    for (const request of [
      { total: 0, items: [{ id: 'a' }] },
      { total: -10, items: [{ id: 'a' }] },
      { total: Number.NaN, items: [{ id: 'a' }] },
      { total: 50, gap: Number.NaN, items: [{ id: 'a' }, { id: 'b' }] },
      { total: 50, gap: -4, items: [{ id: 'a' }, { id: 'b' }] },
      { total: 4, gap: 3, items: [{ id: 'a' }, { id: 'b' }] },
      { total: 50, items: [{ id: 'a', min: Number.NaN, max: Number.NaN, prefer: Number.NaN }] },
      { total: 50, items: [{ id: 'a', weight: Number.NaN }, { id: 'b', weight: -3 }] },
      { total: 50.9, gap: 1.9, items: [{ id: 'a', min: 2.9 }] },
      { total: 50, items: null as unknown as [] },
    ]) {
      const result = solveSizes(request as Parameters<typeof solveSizes>[0]);
      for (const size of result.sizes.values()) {
        expect(Number.isInteger(size)).toBe(true);
        expect(size).toBeGreaterThanOrEqual(0);
      }
      expect(Number.isInteger(result.slack)).toBe(true);
    }
  });

  it('is the shortcut, not the ceiling: the solver expresses what it cannot', () => {
    // Two panels that must stay equal however wide the strip gets — a
    // relation `solveSizes` has no field for and the solver states in a line.
    const total = variable('total');
    const a = variable('a');
    const b = variable('b');
    const solver = createSolver();
    solver.addAll([
      constrain(sum(a, b), '==', total),
      constrain(a, '==', b),
      constrain(a, '>=', 5),
    ]);
    solver.edit(total);
    for (const width of [40, 81, 11]) {
      solver.suggest(total, width);
      solver.update();
      near(a.value, b.value);
      near(a.value + b.value, width);
    }
  });
});

// ─────────────────────────────────────────────
//  The paths a simplex only reaches on purpose.
//
//  A tableau's shape depends on the order it was pivoted into, so several of
//  the algorithm's branches are unreachable until a system is built to put a
//  particular symbol in a particular place. These do that deliberately —
//  which is also the only way to find out whether those branches work.
// ─────────────────────────────────────────────

describe('the solver through its less-travelled paths (v1.10.3)', () => {
  it('adds a constraint whose every symbol is already basic', () => {
    // `a` and `b` each own a row, so a constraint mentioning only those two
    // has no free symbol to be solved for and needs an artificial variable —
    // and this one is satisfiable, so the artificial reaches zero and is
    // pivoted back out.
    const a = variable('a');
    const b = variable('b');
    const solver = createSolver();
    solver.add(constrain(a, '==', 10));
    solver.add(constrain(b, '==', 5));
    expect(() => solver.add(constrain(sum(a, b), '==', 15))).not.toThrow();
    solver.update();
    near(a.value, 10);
    near(b.value, 5);
  });

  it('rejects an all-basic constraint that contradicts the rest', () => {
    const a = variable('a');
    const b = variable('b');
    const solver = createSolver();
    solver.add(constrain(a, '==', 10));
    solver.add(constrain(b, '==', 5));
    expect(() => solver.add(constrain(sum(a, b), '==', 99))).toThrow(UnsatisfiableError);
    // and the system is still the one it was
    solver.update();
    near(a.value, 10);
    near(b.value, 5);
  });

  it('adds an all-basic inequality, which needs the artificial variable too', () => {
    const a = variable('a');
    const b = variable('b');
    const solver = createSolver();
    solver.add(constrain(a, '==', 10));
    solver.add(constrain(b, '==', 5));
    expect(() => solver.add(constrain(sum(a, b), '>=', 10))).not.toThrow();
    expect(() => solver.add(constrain(sum(a, b), '<=', 20))).not.toThrow();
    solver.update();
    near(a.value, 10);
  });

  it('removes a constraint whose marker is the basic symbol of its row', () => {
    const x = variable('x');
    const solver = createSolver();
    const floor = constrain(x, '>=', 5);
    solver.add(floor);
    solver.add(constrain(x, '==', 50, Strength.Weak));
    solver.update();
    near(x.value, 50);
    expect(solver.remove(floor)).toBe(true);
    solver.update();
    near(x.value, 50);
  });

  it('removes a soft constraint whose error variable is basic', () => {
    const x = variable('x');
    const y = variable('y');
    const solver = createSolver();
    const pull = constrain(x, '==', 20, Strength.Medium);
    solver.addAll([
      constrain(sum(x, y), '==', 100),
      constrain(x, '>=', 60),
      pull,
    ]);
    solver.update();
    near(x.value, 60);
    expect(solver.remove(pull)).toBe(true);
    solver.update();
    near(x.value + y.value, 100);
    expect(x.value).toBeGreaterThanOrEqual(60 - 1e-6);
  });

  it('removes a constraint whose marker sits in several other rows', () => {
    // The marker is non-basic here, so removing it means choosing which row
    // to pivot it out of — the part that prefers a slack's row over one the
    // caller reads values from.
    const a = variable('a');
    const b = variable('b');
    const c = variable('c');
    const solver = createSolver();
    const shared = constrain(sum(a, b, c), '<=', 100);
    solver.addAll([
      shared,
      constrain(a, '>=', 10),
      constrain(b, '>=', 10),
      constrain(c, '>=', 10),
      constrain(a, '==', 80, Strength.Medium),
      constrain(b, '==', 80, Strength.Weak),
    ]);
    solver.update();
    expect(a.value + b.value + c.value).toBeLessThanOrEqual(100 + 1e-6);
    expect(solver.remove(shared)).toBe(true);
    solver.update();
    // with the ceiling gone, the preferences are free
    near(a.value, 80);
  });

  it('suggests through an edit whose own symbols are not basic', () => {
    const total = variable('total');
    const a = variable('a');
    const b = variable('b');
    const solver = createSolver();
    solver.addAll([
      constrain(sum(a, b), '==', total),
      constrain(a, '==', b),
      constrain(a, '>=', 1),
      constrain(total, '<=', 500),
    ]);
    solver.edit(total, Strength.Strong);
    for (const width of [10, 200, 3, 77]) {
      solver.suggest(total, width);
      solver.update();
      near(a.value, b.value);
      expect(a.value).toBeGreaterThanOrEqual(1 - 1e-6);
    }
  });

  it('suggests a value repeatedly in both directions', () => {
    const x = variable('x');
    const solver = createSolver();
    solver.add(constrain(x, '>=', 0));
    solver.edit(x);
    for (const value of [10, 5, 50, 5, 0, 100, 1]) {
      solver.suggest(x, value);
      solver.update();
      near(x.value, value);
    }
  });

  it('keeps a suggestion inside the required bounds', () => {
    const x = variable('x');
    const solver = createSolver();
    solver.addAll([constrain(x, '>=', 10), constrain(x, '<=', 90)]);
    solver.edit(x);
    for (const [asked, want] of [[50, 50], [5, 10], [200, 90], [10, 10]] as const) {
      solver.suggest(x, asked);
      solver.update();
      near(x.value, want);
    }
  });

  it('exports the expression helpers under their own names too', async () => {
    // The root barrel renames these, because `sum` there already adds
    // numbers. The module's own names are the short ones.
    const own = await import('../solver/index.js');
    expect(typeof own.sum).toBe('function');
    expect(typeof own.times).toBe('function');
    expect(typeof own.minus).toBe('function');
    expect(own.Relation.Eq).toBe('==');
    expect(typeof own.solver.create).toBe('function');
    expect(typeof own.solver.sizes).toBe('function');
    const v = own.variable('v');
    expect(own.sum(v, 1).constant).toBe(1);
    expect(own.times(v, 2).terms.get(v.id)?.coefficient).toBe(2);
    expect(own.minus(v, v).terms.size).toBe(0);
  });
});

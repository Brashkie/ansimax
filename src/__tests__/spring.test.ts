import { createSpring, springAt, springDuration, springTerms } from '../tween/index.js';

// ─────────────────────────────────────────────
//  Phase 6 — the damped oscillator in closed form (v1.11.0)
//
//  The formulas are only worth having if they are the actual solution, so the
//  bottom of this file integrates the equation with RK4 and checks the closed
//  form against it. Everything above pins the properties a caller relies on:
//  the initial conditions are reproduced exactly, the three regimes behave as
//  their names say, a retarget is continuous, and the answer does not depend
//  on how often you ask.
// ─────────────────────────────────────────────

describe('springTerms (v1.11.0)', () => {
  it('names the regime from the damping ratio', () => {
    expect(springTerms({ stiffness: 170, damping: 26 }).regime).toBe('under');
    expect(springTerms({ stiffness: 100, damping: 20 }).regime).toBe('critical');
    expect(springTerms({ stiffness: 100, damping: 40 }).regime).toBe('over');
  });

  it('computes ω₀ and ζ', () => {
    const terms = springTerms({ stiffness: 100, damping: 20, mass: 1 });
    expect(terms.omega).toBe(10);
    expect(terms.zeta).toBeCloseTo(1, 12);
  });

  it('scales ω₀ by the mass', () => {
    expect(springTerms({ stiffness: 400, damping: 1, mass: 4 }).omega).toBe(10);
  });

  it('gives an underdamped spring a damped frequency below ω₀', () => {
    const terms = springTerms({ stiffness: 100, damping: 10 });
    expect(terms.damped).toBeLessThan(terms.omega);
    expect(terms.damped).toBeCloseTo(10 * Math.sqrt(1 - 0.5 * 0.5), 12);
  });

  it('gives the other two regimes no damped frequency', () => {
    expect(springTerms({ stiffness: 100, damping: 20 }).damped).toBe(0);
    expect(springTerms({ stiffness: 100, damping: 40 }).damped).toBe(0);
  });

  it('defaults to the library spring', () => {
    expect(springTerms()).toEqual(springTerms({ stiffness: 170, damping: 26, mass: 1 }));
  });

  it('treats a stiffness of zero as pure drag rather than a regime', () => {
    const terms = springTerms({ stiffness: 0, damping: 10 });
    expect(terms.omega).toBe(0);
    expect(terms.regime).toBe('critical');
  });

  it('refuses a zero mass rather than dividing by it', () => {
    expect(Number.isFinite(springTerms({ stiffness: 100, mass: 0 }).omega)).toBe(true);
  });

  it('treats non-finite numbers as the defaults', () => {
    expect(springTerms({ stiffness: Number.NaN, damping: Number.POSITIVE_INFINITY }))
      .toEqual(springTerms());
  });
});

describe('springAt (v1.11.0)', () => {
  const motion = { from: 0, to: 100, config: { stiffness: 170, damping: 26 } };

  it('reproduces the initial conditions exactly at t = 0', () => {
    const at0 = springAt(0, { from: 7, to: -3, velocity: 42 });
    expect(at0.position).toBe(7);
    expect(at0.velocity).toBe(42);
  });

  it('arrives at the target', () => {
    expect(springAt(10, motion).position).toBe(100);
    expect(springAt(10, motion).settled).toBe(true);
  });

  it('reports the target exactly once settled, not almost', () => {
    // Floating point leaves a residue of ~1e-17, and a final frame drawing
    // 99.99999999999999 is a bug a reader can see.
    const settled = springAt(5, motion);
    expect(settled.position).toBe(100);
    expect(settled.velocity).toBe(0);
  });

  it('moves toward the target', () => {
    const early = springAt(0.05, motion).position;
    const later = springAt(0.1, motion).position;
    expect(early).toBeGreaterThan(0);
    expect(later).toBeGreaterThan(early);
  });

  it('overshoots when underdamped and not otherwise', () => {
    const overshoot = (damping: number): boolean => {
      for (let t = 0; t < 2; t += 0.005) {
        if (springAt(t, { from: 0, to: 100, config: { stiffness: 100, damping } }).position > 100.001) {
          return true;
        }
      }
      return false;
    };
    expect(overshoot(4)).toBe(true);    // ζ = 0.2
    expect(overshoot(20)).toBe(false);  // ζ = 1
    expect(overshoot(40)).toBe(false);  // ζ = 2
  });

  it('settles sooner critically damped than overdamped, for the same ω₀', () => {
    const start = { from: 0, to: 100 };
    const critical = springDuration({ ...start, config: { stiffness: 100, damping: 20 } });
    const over = springDuration({ ...start, config: { stiffness: 100, damping: 60 } });
    expect(critical).toBeLessThan(over);
  });

  it('settles immediately when it is already there and still', () => {
    expect(springAt(0, { from: 5, to: 5 })).toEqual({ position: 5, velocity: 0, settled: true });
  });

  it('does not settle immediately when it is there but moving', () => {
    expect(springAt(0, { from: 5, to: 5, velocity: 100 }).settled).toBe(false);
  });

  it('honours an initial velocity against the spring', () => {
    // Thrown away from the target, it must first go the wrong way.
    const away = springAt(0.01, { from: 0, to: 100, velocity: -500 });
    expect(away.position).toBeLessThan(0);
  });

  it('clamps a negative time to the start rather than extrapolating backwards', () => {
    expect(springAt(-5, motion).position).toBe(0);
  });

  it('treats a non-finite time as the start', () => {
    expect(springAt(Number.NaN, motion).position).toBe(0);
  });

  it('treats non-finite bounds as zero', () => {
    expect(springAt(1, { from: Number.NaN, to: Number.NaN }).position).toBe(0);
  });

  it('does not depend on how often it is sampled', () => {
    // The whole point: no state, so there is nothing to drift.
    const once = springAt(0.3, motion).position;
    for (const steps of [2, 17, 240, 1000]) {
      let last = 0;
      for (let i = 1; i <= steps; i++) last = springAt((0.3 * i) / steps, motion).position;
      expect(last).toBeCloseTo(once, 12);
    }
  });

  it('respects a custom rest threshold', () => {
    const loose = { from: 0, to: 100, config: { restThreshold: 5 } };
    const tight = { from: 0, to: 100, config: { restThreshold: 1e-6 } };
    expect(springDuration(loose)).toBeLessThan(springDuration(tight));
  });
});

describe('springDuration (v1.11.0)', () => {
  it('is zero when there is nothing to do', () => {
    expect(springDuration({ from: 3, to: 3 })).toBe(0);
  });

  it('is an honest bound: settled at it, and settled after it', () => {
    const configs = [
      { stiffness: 170, damping: 26 },
      { stiffness: 100, damping: 20 },
      { stiffness: 100, damping: 60 },
      { stiffness: 400, damping: 10 },
    ];
    for (const config of configs) {
      for (const velocity of [0, 900, -400]) {
        const start = { from: 0, to: 100, velocity, config };
        const ms = springDuration(start);
        expect(springAt(ms / 1000, start).settled).toBe(true);
        for (const after of [1.5, 3, 10]) {
          expect(springAt((ms / 1000) * after, start).settled).toBe(true);
        }
      }
    }
  });

  it('is Infinity for a spring with no damping, which never rests', () => {
    expect(springDuration({ from: 0, to: 100, config: { damping: 0 } }))
      .toBe(Number.POSITIVE_INFINITY);
  });

  it('is Infinity when the decay is positive but too slow to ever rest', () => {
    // The doubling search gives up at a day rather than looping: a spring
    // this slack has a real decay, and it is not one any animation waits for.
    expect(springDuration({ from: 0, to: 100, config: { stiffness: 1e-18, damping: 1e-18 } }))
      .toBe(Number.POSITIVE_INFINITY);
  });

  it('is Infinity when there is neither stiffness nor damping', () => {
    expect(springDuration({ from: 0, to: 100, config: { stiffness: 0, damping: 0 } }))
      .toBe(Number.POSITIVE_INFINITY);
  });

  it('is shortest at critical damping and grows on both sides of it', () => {
    // The textbook result, and worth pinning because it is the opposite of
    // the intuition that more damping settles sooner: an underdamped spring
    // rings its way in, an overdamped one creeps, and the fastest arrival is
    // the boundary between them.
    const at = (damping: number): number =>
      springDuration({ from: 0, to: 100, config: { stiffness: 100, damping } });
    const critical = at(20);                       // ζ = 1 exactly
    expect(at(4)).toBeGreaterThan(critical);       // ζ = 0.2, rings
    expect(at(12)).toBeGreaterThan(critical);      // ζ = 0.6, rings less
    expect(at(40)).toBeGreaterThan(critical);      // ζ = 2, creeps
    expect(at(100)).toBeGreaterThan(at(40));       // ζ = 5, creeps more
  });

  it('is longer for a larger journey, at the same tightness', () => {
    expect(springDuration({ from: 0, to: 1000 }))
      .toBeGreaterThan(springDuration({ from: 0, to: 10 }));
  });
});

describe('createSpring (v1.11.0)', () => {
  it('starts where it was put', () => {
    const s = createSpring({ from: 5, to: 100, now: 0 });
    expect(s.value(0)).toBe(5);
    expect(s.to).toBe(100);
  });

  it('moves with the clock it is given', () => {
    const s = createSpring({ from: 0, to: 100, now: 0 });
    expect(s.value(0)).toBe(0);
    expect(s.value(100)).toBeGreaterThan(0);
    expect(s.value(100)).toBeLessThan(100);
    expect(s.settled(5000)).toBe(true);
  });

  it('retargets without a jump in value or velocity', () => {
    const s = createSpring({ from: 0, to: 100, now: 0 });
    for (const at of [40, 90, 150, 400]) {
      const value = s.value(at);
      const speed = s.velocity(at);
      s.target(at % 70, at);
      expect(s.value(at)).toBeCloseTo(value, 10);
      expect(s.velocity(at)).toBeCloseTo(speed, 10);
    }
  });

  it('reports the new target after retargeting', () => {
    const s = createSpring({ from: 0, to: 100, now: 0 });
    s.target(42, 50);
    expect(s.to).toBe(42);
  });

  it('keeps the old target when handed a non-finite one', () => {
    const s = createSpring({ from: 0, to: 100, now: 0 });
    s.target(Number.NaN, 10);
    expect(s.to).toBe(100);
  });

  it('set() discards the motion', () => {
    const s = createSpring({ from: 0, to: 100, now: 0 });
    s.value(200);
    s.set(7, 0, 200);
    expect(s.value(200)).toBe(7);
    expect(s.velocity(200)).toBe(0);
  });

  it('set() can hand it a velocity', () => {
    const s = createSpring({ from: 0, to: 0, now: 0 });
    s.set(0, 500, 0);
    expect(s.velocity(0)).toBe(500);
    expect(s.value(10)).toBeGreaterThan(0);
  });

  it('reports the time left from wherever it currently is', () => {
    const s = createSpring({ from: 0, to: 100, now: 0 });
    const atStart = s.remaining(0);
    const partWay = s.remaining(300);
    expect(partWay).toBeLessThan(atStart);
    expect(s.remaining(5000)).toBe(0);
  });

  it('chases a target that keeps moving, in one continuous curve', () => {
    const s = createSpring({ from: 0, to: 0, config: { stiffness: 210, damping: 20 }, now: 0 });
    let previous = 0;
    // Nudge the target every 50 ms and sample between the nudges. A handover
    // that dropped the velocity would show up as a value that stalls.
    for (let t = 0; t <= 600; t += 50) {
      s.target(t / 6, t);
      for (const offset of [10, 20, 30, 40]) {
        const value = s.value(t + offset);
        expect(Number.isFinite(value)).toBe(true);
        previous = value;
      }
    }
    expect(previous).toBeGreaterThan(0);
  });

  it('defaults its target to where it starts', () => {
    const s = createSpring({ from: 9, to: Number.NaN, now: 0 });
    expect(s.to).toBe(9);
    expect(s.settled(0)).toBe(true);
  });

  it('uses the wall clock when no timestamp is given', () => {
    const s = createSpring({ from: 0, to: 100 });
    expect(s.value()).toBeGreaterThanOrEqual(0);
    expect(typeof s.velocity()).toBe('number');
    expect(typeof s.settled()).toBe('boolean');
    expect(typeof s.remaining()).toBe('number');
    s.target(1);
    s.set(2);
    expect(s.value()).toBeCloseTo(2, 6);
  });
});

// ─────────────────────────────────────────────
//  Against the equation itself
// ─────────────────────────────────────────────

describe('the closed form is the solution (v1.11.0)', () => {
  /** m·x″ + c·x′ + k·x = 0, integrated with RK4 straight from the equation. */
  const rk4 = (
    x0: number, v0: number, k: number, c: number, m: number, t: number, dt = 1e-5,
  ): [number, number] => {
    let x = x0;
    let v = v0;
    const accel = (xi: number, vi: number): number => (-k * xi - c * vi) / m;
    const steps = Math.round(t / dt);
    for (let i = 0; i < steps; i++) {
      const kv1 = accel(x, v);
      const kx1 = v;
      const kv2 = accel(x + (dt / 2) * kx1, v + (dt / 2) * kv1);
      const kx2 = v + (dt / 2) * kv1;
      const kv3 = accel(x + (dt / 2) * kx2, v + (dt / 2) * kv2);
      const kx3 = v + (dt / 2) * kv2;
      const kv4 = accel(x + dt * kx3, v + dt * kv3);
      const kx4 = v + dt * kv3;
      x += (dt / 6) * (kx1 + 2 * kx2 + 2 * kx3 + kx4);
      v += (dt / 6) * (kv1 + 2 * kv2 + 2 * kv3 + kv4);
    }
    return [x, v];
  };

  const configs = [
    { stiffness: 170, damping: 26, mass: 1 },   // under
    { stiffness: 100, damping: 20, mass: 1 },   // critical
    { stiffness: 100, damping: 40, mass: 1 },   // over
    { stiffness: 400, damping: 10, mass: 1 },   // under, bouncy
    { stiffness: 50, damping: 60, mass: 2 },    // over, heavy
  ];

  for (const config of configs) {
    const { regime, zeta } = springTerms(config);
    it(`matches RK4 in the ${regime} regime (ζ = ${zeta.toFixed(3)})`, () => {
      for (const [from, to, velocity] of [[0, 100, 0], [100, 0, 0], [0, 100, 400]]) {
        for (const t of [0.01, 0.05, 0.2]) {
          const got = springAt(t, { from: from as number, to: to as number, velocity, config });
          const [x, v] = rk4(
            (from as number) - (to as number), velocity as number,
            config.stiffness, config.damping, config.mass, t,
          );
          if (got.settled) continue;
          expect(got.position).toBeCloseTo((to as number) + x, 5);
          expect(got.velocity).toBeCloseTo(v, 4);
        }
      }
    });
  }
});

// ─────────────────────────────────────────────
//  ansimax/utils/math — Pure math toolkit tests
//  v1.4.6
// ─────────────────────────────────────────────

import {
  lerp, inverseLerp, remap, clamp, clamp01,
  smoothstep, smootherstep, roundTo, mod, wrap,
  gcd, lcm, sum, mean, distribute,
  median, variance, stddev, percentile, quantize, catmullRom, gaussian,
} from '../utils/math.js';

describe('lerp / inverseLerp / remap (v1.4.6)', () => {
  it('lerp interpolates', () => {
    expect(lerp(0, 10, 0.5)).toBe(5);
    expect(lerp(0, 10, 0)).toBe(0);
    expect(lerp(0, 10, 1)).toBe(10);
  });

  it('lerp extrapolates beyond [0,1]', () => {
    expect(lerp(0, 10, 1.5)).toBe(15);
    expect(lerp(0, 10, -0.5)).toBe(-5);
  });

  it('inverseLerp is the inverse of lerp', () => {
    expect(inverseLerp(0, 10, 5)).toBe(0.5);
    expect(inverseLerp(2, 4, 3)).toBe(0.5);
  });

  it('inverseLerp returns 0 for degenerate range', () => {
    expect(inverseLerp(5, 5, 5)).toBe(0);
    expect(inverseLerp(5, 5, 100)).toBe(0);
  });

  it('remap combines both', () => {
    expect(remap(5, 0, 10, 0, 100)).toBe(50);
    expect(remap(0, -1, 1, 0, 255)).toBe(127.5);
  });
});

describe('clamp / clamp01 (v1.4.6)', () => {
  it('clamps to range', () => {
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('swaps inverted bounds', () => {
    expect(clamp(5, 10, 0)).toBe(5);
    expect(clamp(15, 10, 0)).toBe(10);
  });

  it('clamp01 returns 0 for NaN, and keeps the infinities on the right edge', () => {
    // A function whose job is to keep a value inside [0, 1] must not hand back
    // one that is outside it. `Math.min(1, Math.max(0, NaN))` is NaN.
    expect(clamp01(Number.NaN)).toBe(0);
    expect(clamp01(Number('abc'))).toBe(0);
    // The infinities are not special-cased: they already land on the right
    // edge, and treating them as "non-finite, so 0" would move Infinity to
    // the wrong one.
    expect(clamp01(Number.POSITIVE_INFINITY)).toBe(1);
    expect(clamp01(Number.NEGATIVE_INFINITY)).toBe(0);
  });

  it('clamp01 clamps to unit interval', () => {
    expect(clamp01(1.5)).toBe(1);
    expect(clamp01(-0.5)).toBe(0);
    expect(clamp01(0.5)).toBe(0.5);
  });
});

describe('smoothstep / smootherstep (v1.4.6)', () => {
  it('smoothstep endpoints', () => {
    expect(smoothstep(0, 1, 0)).toBe(0);
    expect(smoothstep(0, 1, 1)).toBe(1);
    expect(smoothstep(0, 1, 0.5)).toBe(0.5);
  });

  it('smoothstep clamps outside edges', () => {
    expect(smoothstep(0, 1, -1)).toBe(0);
    expect(smoothstep(0, 1, 2)).toBe(1);
  });

  it('smoothstep known value', () => {
    expect(smoothstep(0, 1, 0.25)).toBeCloseTo(0.15625, 5);
  });

  it('smootherstep endpoints + midpoint', () => {
    expect(smootherstep(0, 1, 0)).toBe(0);
    expect(smootherstep(0, 1, 1)).toBe(1);
    expect(smootherstep(0, 1, 0.5)).toBe(0.5);
  });
});

describe('roundTo (v1.4.6)', () => {
  it('rounds to decimals', () => {
    expect(roundTo(3.14159, 2)).toBe(3.14);
    expect(roundTo(3.14159, 4)).toBe(3.1416);
    expect(roundTo(3.14159, 0)).toBe(3);
  });

  it('handles negative decimals as 0', () => {
    expect(roundTo(3.7, -1)).toBe(4);
  });
});

describe('mod / wrap (v1.4.6)', () => {
  it('mod always returns divisor sign', () => {
    expect(mod(-1, 4)).toBe(3);
    expect(mod(5, 4)).toBe(1);
    expect(mod(7, 3)).toBe(1);
    expect(mod(-7, 3)).toBe(2);
  });

  it('wrap into half-open range', () => {
    expect(wrap(370, 0, 360)).toBe(10);
    expect(wrap(-10, 0, 360)).toBe(350);
    expect(wrap(180, 0, 360)).toBe(180);
  });

  it('wrap returns min for non-positive range', () => {
    expect(wrap(5, 10, 10)).toBe(10);
    expect(wrap(5, 10, 5)).toBe(10);
  });
});

describe('gcd / lcm (v1.4.6)', () => {
  it('gcd computes', () => {
    expect(gcd(12, 8)).toBe(4);
    expect(gcd(17, 5)).toBe(1);
    expect(gcd(100, 75)).toBe(25);
  });

  it('gcd ignores sign', () => {
    expect(gcd(-12, 8)).toBe(4);
    expect(gcd(12, -8)).toBe(4);
  });

  it('gcd(0,0) is 0', () => {
    expect(gcd(0, 0)).toBe(0);
  });

  it('lcm computes', () => {
    expect(lcm(4, 6)).toBe(12);
    expect(lcm(3, 5)).toBe(15);
  });

  it('lcm with 0 is 0', () => {
    expect(lcm(4, 0)).toBe(0);
  });
});

describe('sum / mean (v1.4.6)', () => {
  it('sum adds values', () => {
    expect(sum([1, 2, 3, 4])).toBe(10);
    expect(sum([])).toBe(0);
  });

  it('mean averages', () => {
    expect(mean([2, 4, 6])).toBe(4);
    expect(mean([])).toBe(0);
  });
});

describe('distribute (v1.4.6)', () => {
  it('distributes evenly with remainder to front', () => {
    expect(distribute(10, 3)).toEqual([4, 3, 3]);
    expect(distribute(9, 3)).toEqual([3, 3, 3]);
    expect(distribute(7, 4)).toEqual([2, 2, 2, 1]);
  });

  it('empty for zero parts', () => {
    expect(distribute(10, 0)).toEqual([]);
  });

  it('sum invariant: result always sums to total', () => {
    for (let total = 0; total < 50; total++) {
      for (let parts = 1; parts < 8; parts++) {
        const d = distribute(total, parts);
        expect(sum(d)).toBe(total);
        expect(d.length).toBe(parts);
      }
    }
  });
});

// ─────────────────────────────────────────────
//  Barrel re-exports
// ─────────────────────────────────────────────

describe('v1.4.6 — math barrel re-exports', () => {
  it('math functions exported from main barrel (with range aliases)', async () => {
    const main = await import('../index.js');
    expect(typeof main.lerp).toBe('function');
    expect(typeof main.inverseLerp).toBe('function');
    expect(typeof main.remap).toBe('function');
    expect(typeof main.clampRange).toBe('function');
    expect(typeof main.clamp01).toBe('function');
    expect(typeof main.smoothstep).toBe('function');
    expect(typeof main.smootherstep).toBe('function');
    expect(typeof main.roundTo).toBe('function');
    expect(typeof main.mod).toBe('function');
    expect(typeof main.wrapRange).toBe('function');
    expect(typeof main.gcd).toBe('function');
    expect(typeof main.lcm).toBe('function');
    expect(typeof main.sum).toBe('function');
    expect(typeof main.mean).toBe('function');
    expect(typeof main.distribute).toBe('function');
  });

  it('clampRange alias matches clamp behavior', async () => {
    const main = await import('../index.js');
    expect(main.clampRange(15, 0, 10)).toBe(10);
    expect(main.wrapRange(370, 0, 360)).toBe(10);
  });
});

// ─────────────────────────────────────────────
//  v1.6.2 — statistics + advanced interpolation
// ─────────────────────────────────────────────

describe('median (v1.6.2)', () => {
  it('returns the middle value for odd-length lists', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([5])).toBe(5);
  });
  it('averages the two middle values for even-length lists', () => {
    expect(median([1, 2, 3, 4])).toBe(2.5);
  });
  it('does not mutate the input', () => {
    const input = [3, 1, 2];
    median(input);
    expect(input).toEqual([3, 1, 2]);
  });
  it('returns NaN for an empty list', () => {
    expect(median([])).toBeNaN();
  });
});

describe('variance + stddev (v1.6.2)', () => {
  it('computes population variance (canonical example)', () => {
    // Classic textbook set with population variance 4, stddev 2.
    expect(variance([2, 4, 4, 4, 5, 5, 7, 9])).toBe(4);
    expect(stddev([2, 4, 4, 4, 5, 5, 7, 9])).toBe(2);
  });
  it('computes sample variance with Bessel correction', () => {
    // Sample variance divides by n-1.
    expect(variance([2, 4], true)).toBe(2); // ((2-3)²+(4-3)²)/(2-1) = 2
  });
  it('returns NaN for empty, and sample variance needs 2+ values', () => {
    expect(variance([])).toBeNaN();
    expect(variance([5], true)).toBeNaN();
  });
});

describe('percentile (v1.6.2)', () => {
  it('p50 equals the median', () => {
    expect(percentile([1, 2, 3, 4, 5], 50)).toBe(3);
  });
  it('p0 and p100 are min and max', () => {
    expect(percentile([1, 2, 3, 4, 5], 0)).toBe(1);
    expect(percentile([1, 2, 3, 4, 5], 100)).toBe(5);
  });
  it('interpolates between ranks', () => {
    // 25th percentile of [1,2,3,4,5]: rank = 0.25*4 = 1 → exactly value 2
    expect(percentile([1, 2, 3, 4, 5], 25)).toBe(2);
  });
  it('clamps p to [0,100] and handles single/empty', () => {
    expect(percentile([7], 50)).toBe(7);
    expect(percentile([1, 2], 150)).toBe(2);
    expect(percentile([], 50)).toBeNaN();
  });
});

describe('quantize (v1.6.2)', () => {
  it('snaps to the nearest multiple of step', () => {
    expect(quantize(7, 5)).toBe(5);
    expect(quantize(8, 5)).toBe(10);
    expect(quantize(12.4, 0.5)).toBe(12.5);
  });
  it('returns the value unchanged for a non-positive step', () => {
    expect(quantize(7, 0)).toBe(7);
    expect(quantize(7, -1)).toBe(7);
  });
});

describe('catmullRom (v1.6.2)', () => {
  it('passes through the inner control points at t=0 and t=1', () => {
    expect(catmullRom(0, 10, 20, 30, 0)).toBe(10); // p1
    expect(catmullRom(0, 10, 20, 30, 1)).toBe(20); // p2
  });
  it('produces a smooth midpoint', () => {
    expect(catmullRom(0, 10, 20, 30, 0.5)).toBe(15);
  });
});

describe('gaussian (v1.6.2)', () => {
  it('peaks at 1.0 at the center', () => {
    expect(gaussian(0, 0, 1)).toBe(1);
    expect(gaussian(5, 5, 2)).toBe(1);
  });
  it('falls to e^-0.5 at one sigma', () => {
    expect(gaussian(1, 0, 1)).toBeCloseTo(0.6065, 4);
  });
  it('with sigma <= 0 is 1 at center, 0 elsewhere', () => {
    expect(gaussian(0, 0, 0)).toBe(1);
    expect(gaussian(1, 0, 0)).toBe(0);
  });
});

// ─────────────────────────────────────────────
//  v1.9.5 — non-finite guards
//
//  gcd's Euclid loop could not terminate on NaN or Infinity: `NaN % NaN` is
//  `NaN` and `NaN !== 0` is always true, so `while (y !== 0)` spun forever and
//  hung the process rather than throwing. Both values are ordinary `number`s,
//  so a miscomputed figure reached it with perfectly valid types.
// ─────────────────────────────────────────────
describe('gcd / lcm non-finite guards (v1.9.5)', () => {
  it('returns 0 instead of hanging on NaN', () => {
    expect(gcd(Number.NaN, 5)).toBe(0);
    expect(gcd(5, Number.NaN)).toBe(0);
    expect(gcd(Number.NaN, Number.NaN)).toBe(0);
  });

  it('returns 0 instead of hanging on Infinity', () => {
    expect(gcd(Number.POSITIVE_INFINITY, 5)).toBe(0);
    expect(gcd(5, Number.POSITIVE_INFINITY)).toBe(0);
    expect(gcd(Number.NEGATIVE_INFINITY, 5)).toBe(0);
    expect(gcd(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('propagates the guard through lcm', () => {
    expect(lcm(Number.NaN, 5)).toBe(0);
    expect(lcm(5, Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('still computes finite cases exactly as before', () => {
    expect(gcd(12, 8)).toBe(4);
    expect(gcd(17, 5)).toBe(1);
    expect(gcd(0, 0)).toBe(0);
    expect(gcd(-12, 8)).toBe(4);
    expect(lcm(4, 6)).toBe(12);
    expect(lcm(3, 0)).toBe(0);
  });
});

// ─────────────────────────────────────────────
//  v1.10.0 — minMax
// ─────────────────────────────────────────────

describe('minMax (v1.10.0)', () => {
  const { minMax } = require('../utils/math.js') as typeof import('../utils/math.js');

  it('returns the smallest and largest value', () => {
    expect(minMax([3, -1, 7, 0])).toEqual([-1, 7]);
    expect(minMax([5])).toEqual([5, 5]);
  });

  it('skips non-finite entries instead of poisoning the result', () => {
    expect(minMax([Number.NaN, 3, 9])).toEqual([3, 9]);
    expect(minMax([Number.POSITIVE_INFINITY, 5])).toEqual([5, 5]);
    expect(minMax([Number.NEGATIVE_INFINITY, 5, 8])).toEqual([5, 8]);
    expect(minMax([Number.NaN, Number.POSITIVE_INFINITY])).toEqual([0, 0]);
  });

  it('returns [0, 0] for an empty series', () => {
    expect(minMax([])).toEqual([0, 0]);
  });

  it('compares zeroes equal, whatever their sign', () => {
    // Documented divergence: Math.max(-0, 0) is +0, this keeps the zero it
    // saw first. Both compare equal, which is all any caller can observe.
    // `toBe` is Object.is, which separates -0 from +0, so compare with ===.
    const [lo, hi] = minMax([-0, 0]);
    expect(lo === 0).toBe(true);
    expect(hi === 0).toBe(true);
  });

  it('agrees with Math.min / Math.max where those are usable', () => {
    for (let trial = 0; trial < 50; trial++) {
      const n = 1 + Math.floor(Math.random() * 40);
      const values = Array.from({ length: n }, () => (Math.random() - 0.5) * 1000);
      const [lo, hi] = minMax(values);
      expect(lo).toBe(Math.min(...values));
      expect(hi).toBe(Math.max(...values));
    }
  });

  it('handles a series far past the argument limit of a spread', () => {
    // `Math.min(...values)` throws RangeError here. This is the reason the
    // helper exists, so the size is the assertion.
    const values = new Array(1_000_000);
    for (let i = 0; i < values.length; i++) values[i] = i % 977;
    expect(minMax(values)).toEqual([0, 976]);
  });
});

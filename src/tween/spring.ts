/**
 * ansimax/tween/spring — the damped oscillator, solved rather than stepped.
 * Phase 6.
 *
 * A spring animation is one differential equation:
 *
 * ```
 *   m·x″ + c·x′ + k·x = 0        x = position − target
 * ```
 *
 * The usual way to animate it is to integrate: pick a small `dt`, apply
 * Hooke's law, accumulate. That is what this library did until v1.11.0, and it
 * has three costs that are invisible until you look for them.
 *
 * - **It is an approximation that drifts.** Semi-implicit Euler is first order,
 *   so the error per step is O(dt²) and it accumulates. A long, soft spring
 *   ends up somewhere the equation never said.
 * - **It is tied to a step size.** Sampling at 30 fps and at 120 fps traverse
 *   different numbers of steps, so they produce different curves for the same
 *   spring — and a dropped frame has to be made up by running extra steps,
 *   which is where the catch-up jerk in a stuttering animation comes from.
 * - **Nobody can ask it anything.** How long will this take? Where will it be
 *   in 200 ms? The only way to answer is to run the loop.
 *
 * This equation has a closed-form solution, so none of that is necessary. With
 * `ω₀ = √(k/m)` the undamped angular frequency and `ζ = c/(2√(km))` the damping
 * ratio, there are exactly three regimes, and each has an exact formula:
 *
 * ```
 *   ζ < 1   underdamped        e^(−ζω₀t)·(A cos ω_d t + B sin ω_d t)
 *   ζ = 1   critically damped  e^(−ω₀t)·(x₀ + (v₀ + ω₀x₀)t)
 *   ζ > 1   overdamped         C₁e^(r₁t) + C₂e^(r₂t)
 * ```
 *
 * So {@link springAt} answers *where is it at time t* in constant time, for any
 * `t`, with no state and no steps. A renderer then samples at whatever cadence
 * it actually achieves — a frame that arrives 3 ms late is drawn 3 ms along the
 * real curve rather than two extra ticks along an approximate one, which is
 * what makes the motion smooth under jitter instead of merely fast.
 *
 * It also makes two things possible that stepping cannot offer at all:
 * {@link springDuration} says how long the motion will take before it starts,
 * and {@link createSpring} retargets mid-flight while carrying the exact
 * velocity across, so a value chasing a moving target never jumps.
 *
 * @module
 * @since 1.11.0
 */

import type { SpringConfig } from './types.js';

/** Where a spring is, and whether it has stopped. @since 1.11.0 */
export interface SpringMotion {
  /** The value at this instant. */
  position: number;
  /** Its rate of change, in units per second. */
  velocity: number;
  /** Whether both are inside `restThreshold` of the target. */
  settled: boolean;
}

/** What a spring is made of, resolved from a {@link SpringConfig}. @since 1.11.0 */
export interface SpringTerms {
  /** Undamped angular frequency, `√(k/m)`, in radians per second. */
  omega: number;
  /**
   * Damping ratio, `c/(2√(km))` — the dimensionless number that decides the
   * regime, and the only one worth tuning by feel. Below 1 the spring
   * overshoots and rings; at 1 it arrives as fast as it can without
   * overshooting; above 1 it creeps in.
   */
  zeta: number;
  /** `'under' | 'critical' | 'over'`, from `zeta`. */
  regime: 'under' | 'critical' | 'over';
  /** Damped angular frequency `ω₀√(1−ζ²)`; `0` unless underdamped. */
  damped: number;
}

/** What a spring starts from. @since 1.11.0 */
export interface SpringStart {
  /** Where it begins. */
  from: number;
  /** Where it is heading. */
  to: number;
  /** Initial velocity in units per second. Default `0`. */
  velocity?: number;
  /** Stiffness, damping, mass and rest threshold. */
  config?: SpringConfig;
}

const DEFAULT_STIFFNESS = 170;
const DEFAULT_DAMPING = 26;
const DEFAULT_REST = 0.001;

/** A ζ this close to 1 is treated as critical: the two formulas agree there. */
const CRITICAL_EPSILON = 1e-6;

const finite = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? value : fallback
);

/**
 * Resolve a config into the two numbers the solution is written in.
 *
 * Exported because they are the useful way to talk about a spring: `stiffness`
 * and `damping` are hard to reason about together, while `omega` is how fast
 * and `zeta` is how bouncy.
 *
 * @example
 * ```js
 * import { springTerms } from 'ansimax';
 *
 * springTerms({ stiffness: 170, damping: 26 }).regime;   // 'under'
 * springTerms({ stiffness: 170, damping: 26 }).zeta;     // 0.9971
 * springTerms({ stiffness: 100, damping: 20 }).regime;   // 'critical'
 * springTerms({ stiffness: 100, damping: 40 }).regime;   // 'over'
 * ```
 *
 * @since 1.11.0
 */
export const springTerms = (config: SpringConfig = {}): SpringTerms => {
  const stiffness = Math.max(0, finite(config.stiffness, DEFAULT_STIFFNESS));
  const damping = Math.max(0, finite(config.damping, DEFAULT_DAMPING));
  const mass = Math.max(1e-4, finite(config.mass, 1));

  const omega = Math.sqrt(stiffness / mass);
  // A spring with no stiffness has no frequency, so it has no regime either —
  // it is pure drag, which the critical formula handles as the degenerate case
  // (ω₀ = 0 leaves `x₀ + v₀t`, a straight line, which is what no spring and no
  // damping actually does).
  const zeta = omega === 0 ? 1 : damping / (2 * Math.sqrt(stiffness * mass));

  const regime = Math.abs(zeta - 1) < CRITICAL_EPSILON
    ? 'critical'
    : zeta < 1 ? 'under' : 'over';
  const damped = regime === 'under' ? omega * Math.sqrt(1 - zeta * zeta) : 0;
  return { omega, zeta, regime, damped };
};

/**
 * Where the spring is `t` seconds in — the exact solution, not a simulation.
 *
 * `t` may be any non-negative number, in any order, as often or as rarely as
 * the caller likes: there is no state, so sampling at 7 ms and then at 2000 ms
 * costs the same as sampling every frame between them and gives the same
 * answers.
 *
 * @example
 * ```js
 * import { springAt } from 'ansimax';
 *
 * const motion = { from: 0, to: 100, config: { stiffness: 170, damping: 26 } };
 *
 * springAt(0, motion).position;      // 0
 * springAt(0.1, motion).position;    // 37.513
 * springAt(10, motion).settled;      // true
 * ```
 *
 * @since 1.11.0
 */
export const springAt = (t: number, start: SpringStart): SpringMotion => {
  const to = finite(start.to, 0);
  const from = finite(start.from, 0);
  const v0 = finite(start.velocity, 0);
  const rest = Math.max(0, finite(start.config?.restThreshold, DEFAULT_REST));
  const time = Math.max(0, finite(t, 0));

  // Displacement from the target is what the equation is about; the target
  // itself is a constant that comes back at the end.
  const x0 = from - to;
  if (x0 === 0 && v0 === 0) return { position: to, velocity: 0, settled: true };

  const { omega, zeta, regime, damped } = springTerms(start.config);
  const decay = zeta * omega;

  let x: number;
  let v: number;
  if (regime === 'under') {
    // e^(−ζω₀t)·(A cos ω_d t + B sin ω_d t), with A and B fixed by x₀ and v₀.
    const a = x0;
    const b = (v0 + decay * x0) / damped;
    const envelope = Math.exp(-decay * time);
    const cos = Math.cos(damped * time);
    const sin = Math.sin(damped * time);
    x = envelope * (a * cos + b * sin);
    // Differentiating and collecting terms: the cosine coefficient is v₀ and
    // the sine coefficient reduces to (ω₀²x₀ + ζω₀v₀)/ω_d, because a² + b²
    // is ω₀² once ζ is substituted.
    v = envelope * (v0 * cos - ((omega * omega * x0 + decay * v0) / damped) * sin);
  } else if (regime === 'critical') {
    // The two roots coincide, so the second solution carries a factor of t.
    const k = v0 + omega * x0;
    const envelope = Math.exp(-omega * time);
    x = envelope * (x0 + k * time);
    v = envelope * (v0 - omega * k * time);
  } else {
    // Two real roots. r1 is the slower decay and dominates the tail.
    const spread = omega * Math.sqrt(zeta * zeta - 1);
    const r1 = -decay + spread;
    const r2 = -decay - spread;
    const c1 = (v0 - r2 * x0) / (r1 - r2);
    const c2 = x0 - c1;
    const e1 = Math.exp(r1 * time);
    const e2 = Math.exp(r2 * time);
    x = c1 * e1 + c2 * e2;
    v = c1 * r1 * e1 + c2 * r2 * e2;
  }

  const settled = Math.abs(x) < rest && Math.abs(v) < rest;
  // A settled spring reports the target exactly. Floating point leaves a
  // residue of ~1e-17 that would otherwise show up as a final frame drawing
  // 99.99999999999999 instead of 100.
  if (settled) return { position: to, velocity: 0, settled: true };
  return { position: to + x, velocity: v, settled: false };
};

/**
 * How long, in milliseconds, until the spring is inside `restThreshold` and
 * stays there.
 *
 * Answerable because the solution has an envelope: every regime decays like a
 * falling exponential, so the time at which the envelope drops under the
 * threshold is an upper bound on the last crossing. That bound is found by
 * doubling and then bisecting, which is exact to a millisecond in about thirty
 * constant-time evaluations.
 *
 * `Infinity` for a spring that never settles — no damping at all keeps ringing
 * forever, and saying so is more useful than returning a number that is wrong.
 *
 * @example
 * ```js
 * import { springDuration } from 'ansimax';
 *
 * springDuration({ from: 0, to: 100 });                          // 1278
 * springDuration({ from: 0, to: 100, config: { damping: 10 } });  // 2585
 * springDuration({ from: 0, to: 100, config: { damping: 0 } });   // Infinity
 * ```
 *
 * @since 1.11.0
 */
export const springDuration = (start: SpringStart): number => {
  const x0 = finite(start.from, 0) - finite(start.to, 0);
  const v0 = finite(start.velocity, 0);
  if (x0 === 0 && v0 === 0) return 0;

  const { omega, zeta } = springTerms(start.config);
  // No decay means no settling: an undamped spring oscillates at constant
  // amplitude, and a spring with neither stiffness nor damping drifts.
  if (zeta * omega <= 0) return Number.POSITIVE_INFINITY;

  // Double until the spring is settled at `hi`, so the bisection below has a
  // bracket. The cap is a day, which no animation reaches and which keeps a
  // pathological config from looping.
  const DAY = 86_400;
  let hi = 1 / (zeta * omega);
  while (hi < DAY && !springAt(hi, start).settled) hi *= 2;
  if (!springAt(hi, start).settled) return Number.POSITIVE_INFINITY;

  // Bisect for the first settled time. The predicate is tested on the
  // envelope's behaviour rather than the oscillation's, which is why `lo` is
  // only moved when a sample is *not* settled: a sample that is settled may
  // still be a zero crossing of an unsettled spring, and keeping `hi` there
  // is safe because the envelope is monotone.
  let lo = 0;
  for (let i = 0; i < 60 && hi - lo > 1e-4; i++) {
    const mid = (lo + hi) / 2;
    if (springAt(mid, start).settled) hi = mid;
    else lo = mid;
  }
  return Math.ceil(hi * 1000);
};

/** A spring you sample by the clock and retarget while it moves. @since 1.11.0 */
export interface Spring {
  /** The value now, or at `now` milliseconds on the same clock as `createSpring`. */
  value(now?: number): number;
  /** Its velocity, in units per second. */
  velocity(now?: number): number;
  /** Whether it has come to rest. */
  settled(now?: number): boolean;
  /**
   * Aim somewhere else, carrying the current velocity across exactly.
   *
   * This is the method the closed form exists for. Retargeting a stepped
   * spring means restarting the integration from wherever the last step left
   * it, and any error in that position becomes the new starting condition; and
   * if the velocity is dropped — which is the easy mistake — the value visibly
   * stalls and sets off again. Here the handover is the analytic state at that
   * instant, so a value chasing a moving target traces one continuous curve.
   */
  target(to: number, now?: number): void;
  /** Place it somewhere, with an optional velocity, discarding the motion. */
  set(value: number, velocity?: number, now?: number): void;
  /** Where it is heading. */
  readonly to: number;
  /** Milliseconds until it rests from its current state. */
  remaining(now?: number): number;
}

/**
 * A spring with a clock: give it a target and sample it whenever you draw.
 *
 * The companion to {@link springAt} for the case a TUI actually has — a value
 * that follows something which keeps moving. A scroll offset chasing a cursor,
 * a gauge chasing a reading, a panel width chasing a drag.
 *
 * @example
 * ```js
 * import { createSpring } from 'ansimax';
 *
 * const offset = createSpring({ from: 0, to: 0, config: { stiffness: 210, damping: 20 } });
 *
 * offset.target(40, 0);           // the cursor moved
 * offset.value(0);                // 0        — at the instant it was retargeted
 * offset.value(120);              // 25.3675  — 120 ms later
 * offset.target(10, 120);         // moved again, mid-flight
 * offset.velocity(120);           // the velocity it already had, carried over
 * ```
 *
 * @since 1.11.0
 */
export const createSpring = (start: SpringStart & { now?: number }): Spring => {
  const config = start.config;
  let from = finite(start.from, 0);
  let to = finite(start.to, from);
  let velocity = finite(start.velocity, 0);
  let since = finite(start.now, Date.now());

  const at = (now?: number): SpringMotion => {
    const t = (finite(now, Date.now()) - since) / 1000;
    return springAt(t, { from, to, velocity, config });
  };

  return {
    value: (now) => at(now).position,
    velocity: (now) => at(now).velocity,
    settled: (now) => at(now).settled,
    remaining: (now) => {
      const motion = at(now);
      return springDuration({ from: motion.position, to, velocity: motion.velocity, config });
    },
    target(next, now) {
      const stamp = finite(now, Date.now());
      const motion = at(stamp);
      from = motion.position;
      velocity = motion.velocity;
      to = finite(next, to);
      since = stamp;
    },
    set(value, nextVelocity, now) {
      const stamp = finite(now, Date.now());
      from = finite(value, 0);
      velocity = finite(nextVelocity, 0);
      since = stamp;
    },
    get to() {
      return to;
    },
  };
};

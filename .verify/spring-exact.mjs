// Is the closed form actually the solution?
//
// The reference is RK4 at a very small step, written here from the equation
// itself — it shares no code with spring.ts, so an algebra slip in the
// formulas cannot agree with itself. RK4 is fourth order, so at dt = 1e-6 its
// error is far below the agreement we are checking for.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { springAt, springDuration, springTerms, createSpring } = require(join(ROOT, 'dist/index.js'));

/** m·x″ + c·x′ + k·x = 0, integrated directly. Returns [x, v] at time t. */
const rk4 = (x0, v0, k, c, m, t, dt = 1e-6) => {
  let x = x0, v = v0;
  const steps = Math.round(t / dt);
  const accel = (x, v) => (-k * x - c * v) / m;
  for (let i = 0; i < steps; i++) {
    const ax1 = accel(x, v);
    const kx1 = v, kv1 = ax1;
    const kx2 = v + (dt / 2) * kv1, kv2 = accel(x + (dt / 2) * kx1, v + (dt / 2) * kv1);
    const kx3 = v + (dt / 2) * kv2, kv3 = accel(x + (dt / 2) * kx2, v + (dt / 2) * kv2);
    const kx4 = v + dt * kv3, kv4 = accel(x + dt * kx3, v + dt * kv3);
    x += (dt / 6) * (kx1 + 2 * kx2 + 2 * kx3 + kx4);
    v += (dt / 6) * (kv1 + 2 * kv2 + 2 * kv3 + kv4);
  }
  return [x, v];
};

const configs = [
  // Named for the regime each one lands in.
  { stiffness: 170, damping: 26, mass: 1 },      // under (the library default)
  { stiffness: 210, damping: 20, mass: 1 },      // under, bouncier
  { stiffness: 100, damping: 20, mass: 1 },      // critical exactly (c = 2√(km))
  { stiffness: 100, damping: 40, mass: 1 },      // over
  { stiffness: 400, damping: 10, mass: 1 },      // under, very bouncy
  { stiffness: 50, damping: 60, mass: 2 },       // over, heavy
  { stiffness: 1200, damping: 70, mass: 0.5 },   // under, snappy and light
  { stiffness: 1, damping: 100, mass: 1 },       // over, extreme
  { stiffness: 900, damping: 60, mass: 1 },      // critical exactly
];

let checked = 0;
let worstPos = 0, worstVel = 0, worstCase = null;

for (const config of configs) {
  const { regime, zeta } = springTerms(config);
  for (const [from, to, velocity] of [[0, 100, 0], [100, 0, 0], [0, 1, 0], [0, 100, 500], [50, 50, -200], [-30, 70, 120]]) {
    for (const t of [0, 0.001, 0.01, 0.05, 0.1, 0.25, 0.5, 1, 2]) {
      const got = springAt(t, { from, to, velocity, config });
      // The reference integrates the DISPLACEMENT, so the target comes back after.
      const [x, v] = rk4(from - to, velocity, config.stiffness, config.damping, config.mass, t);
      const wantPos = to + x;
      checked++;
      // Settled samples are snapped to the target by design, so they are
      // compared against the threshold rather than against the reference.
      if (got.settled) {
        if (Math.abs(wantPos - to) > 0.01) {
          console.log(`SETTLED TOO EARLY ${regime} t=${t}: snapped to ${to}, reference at ${wantPos.toFixed(6)}`);
        }
        continue;
      }
      const scale = Math.max(1, Math.abs(to - from));
      const dp = Math.abs(got.position - wantPos) / scale;
      const dv = Math.abs(got.velocity - v) / Math.max(1, Math.abs(v));
      if (dp > worstPos) { worstPos = dp; worstCase = { regime, zeta, from, to, velocity, t, got: got.position, want: wantPos }; }
      if (dv > worstVel) worstVel = dv;
    }
  }
}

console.log(`closed form vs RK4: ${checked} samples across 9 configs and 3 regimes`);
console.log(`  worst relative position error: ${worstPos.toExponential(2)}`);
console.log(`  worst relative velocity error: ${worstVel.toExponential(2)}`);
if (worstPos > 1e-6) console.log('  worst case:', JSON.stringify(worstCase));

// The initial conditions must be reproduced exactly at t = 0.
let badStart = 0;
for (const config of configs) {
  for (const [from, to, velocity] of [[0, 100, 0], [7, -3, 42]]) {
    const m = springAt(0, { from, to, velocity, config });
    if (Math.abs(m.position - from) > 1e-12 || Math.abs(m.velocity - velocity) > 1e-12) badStart++;
  }
}
console.log(`initial conditions exact at t=0: ${badStart === 0 ? 'yes' : badStart + ' wrong'}`);

// springDuration must be an honest bound: settled at it, and settled after it.
let badDuration = 0;
for (const config of configs) {
  for (const [from, to, velocity] of [[0, 100, 0], [0, 100, 900], [100, 0, -50]]) {
    const start = { from, to, velocity, config };
    const ms = springDuration(start);
    if (!Number.isFinite(ms)) { badDuration++; continue; }
    if (!springAt(ms / 1000, start).settled) { badDuration++; console.log('not settled at duration', config, from, to, ms); continue; }
    // And it must stay settled — the envelope only decays.
    for (const after of [1.01, 1.5, 3, 10]) {
      if (!springAt((ms / 1000) * after, start).settled) { badDuration++; break; }
    }
    // Not settled meaningfully before it, either, or the bound is useless.
    if (ms > 20 && springAt((ms / 1000) * 0.5, start).settled) {
      console.log('settles much earlier than reported', config, ms);
    }
  }
}
console.log(`springDuration is a tight, honest bound: ${badDuration === 0 ? 'yes' : badDuration + ' violations'}`);

// An undamped spring never settles, and saying Infinity is the honest answer.
console.log(`undamped reports Infinity: ${springDuration({ from: 0, to: 100, config: { damping: 0 } }) === Infinity}`);

// Retargeting must be continuous: no jump in value or velocity at the handover.
let worstJump = 0;
const sp = createSpring({ from: 0, to: 100, config: configs[0], now: 0 });
for (const at of [40, 90, 150, 400]) {
  const before = { v: sp.value(at), d: sp.velocity(at) };
  sp.target(at % 80, at);
  const after = { v: sp.value(at), d: sp.velocity(at) };
  worstJump = Math.max(worstJump, Math.abs(before.v - after.v), Math.abs(before.d - after.d) / 100);
}
console.log(`retarget is continuous in value and velocity: worst jump ${worstJump.toExponential(2)}`);

// Sampling cadence must not change the curve — the whole point.
let worstCadence = 0;
for (const config of configs.slice(0, 4)) {
  const start = { from: 0, to: 100, velocity: 0, config };
  for (const t of [0.05, 0.2, 0.7]) {
    const once = springAt(t, start).position;
    // "Many samples" cannot drift, because each is computed from t directly.
    for (const steps of [3, 17, 240]) {
      let last = 0;
      for (let i = 1; i <= steps; i++) last = springAt((t * i) / steps, start).position;
      worstCadence = Math.max(worstCadence, Math.abs(last - once));
    }
  }
}
console.log(`frame-rate independent: worst difference across cadences ${worstCadence.toExponential(2)}`);

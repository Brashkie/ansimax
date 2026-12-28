/**
 * Landscapes, games and effects, drawn with `createStage`.
 *
 * `index.mjs` plays them in a terminal, and `media/capture.mjs` films them from
 * these same functions. Each returns `{ root, focus, stage, demo?, ...options }`:
 * `demo` plays the game by itself, which is how it is filmed.
 */
import { createStage, createTitleBar } from 'ansimax';

// ── a few things they all use ────────────────────────────────────────────

const { floor, sin, cos, abs, max, min, PI, hypot, exp, sqrt, atan2 } = Math;
const clamp = (v, lo = 0, hi = 1) => max(lo, min(hi, v));
const smooth = (t) => t * t * (3 - 2 * t);
/** From one colour to another. */
const mix = (a, b, t) => {
  const k = clamp(t);
  const at = (shift) => {
    const from = (a >> shift) & 255;
    return floor(from + (((b >> shift) & 255) - from) * k) << shift;
  };
  return at(16) | at(8) | at(0);
};
/** Along a list of colours. */
const ramp = (colors, t) => {
  const at = clamp(t) * (colors.length - 1);
  const i = min(colors.length - 2, floor(at));
  return mix(colors[i], colors[i + 1], at - i);
};
/** The same number for the same place, and no pattern between them. */
const hash = (x, y = 0) => {
  let h = (floor(x) * 374761393 + floor(y) * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, y = 0) => {
  const [ix, iy] = [floor(x), floor(y)];
  const [fx, fy] = [smooth(x - ix), smooth(y - iy)];
  const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * fx;
  const low = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * fx;
  return top + (low - top) * fy;
};
const fbm = (x, y = 0, octaves = 4) => {
  let sum = 0;
  let size = 0.5;
  for (let i = 0; i < octaves; i++) {
    sum += noise(x * 2 ** i, y * 2 ** i + i * 17) * size;
    size /= 2;
  }
  return sum;
};
/** A light around something, fading out. */
const glow = (p, x, y, radius, color, strength = 0.5) => {
  for (let py = max(0, floor(y - radius)); py < min(p.height, y + radius); py++) {
    for (let px = max(0, floor(x - radius)); px < min(p.width, x + radius); px++) {
      const d = hypot(px + 0.5 - x, py + 0.5 - y) / radius;
      if (d < 1) p.set(px, py, color, (1 - d) ** 2 * strength);
    }
  }
};
/** Sparks: they fly, fall and go out. */
const createSparks = () => {
  let list = [];
  return {
    burst(x, y, color, count = 14, speed = 22, life = 0.7) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * PI * 2;
        const v = speed * (0.3 + Math.random() * 0.7);
        list.push({ x, y, vx: cos(angle) * v, vy: sin(angle) * v, color, left: life * (0.5 + Math.random() / 2), life });
      }
    },
    draw(p, dt, gravity = 0) {
      list = list.filter((s) => (s.left -= dt) > 0);
      for (const s of list) {
        s.vy += gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        p.set(s.x, s.y, s.color, min(1, (s.left / s.life) * 1.6));
      }
    },
  };
};

const COLUMNS = 80;
const ROWS = 24;
/** A stage with a title over it. */
const scene = ({ title, keys = '', status, ...options }) => {
  const stage = createStage({ id: 'stage', ...options });
  // One that is drawn for a size stays that size, in the middle of what there is.
  const view = options.width === undefined ? stage.spec : {
    height: '1fr',
    children: [{ float: { x: 'center', y: 'center' }, width: options.width, height: options.height / 2, children: [stage.spec] }],
  };
  return {
    width: COLUMNS, height: ROWS, focus: 'stage', stage, title,
    root: {
      layout: 'rows',
      children: [createTitleBar({ title, right: () => status?.() ?? keys }).spec, view],
    },
  };
};

// ── landscapes ───────────────────────────────────────────────────────────

/** A day in the mountains, every half a minute. */
export const andes = () => {
  //               night     dawn      day       sunset    night
  const TOP = [0x070b1f, 0x2b3a75, 0x2f7fd0, 0x3a2f6b, 0x070b1f];
  const LOW = [0x18204a, 0xf3a683, 0xbfe3f5, 0xff8a4c, 0x18204a];
  const FAR = [0x1b2350, 0x7a6a9c, 0x7fa3c4, 0xa0567a, 0x1b2350];
  const NEAR = [0x05070f, 0x1c1a2e, 0x24452f, 0x231530, 0x05070f];
  return scene({
    title: 'andes',
    draw(p, time) {
      const day = (time / 30 + 0.2) % 1;
      const { width: w, height: h } = p;
      const shore = floor(h * 0.74);
      const night = clamp(1 - sin(day * PI) * 1.8);
      for (let y = 0; y < shore; y++) p.rect(0, y, w, 1, mix(ramp(TOP, day), ramp(LOW, day), (y / shore) ** 1.4));
      for (let i = 0; i < 90; i++) {
        const twinkle = 0.5 + 0.5 * sin(time * 3 + i * 9);
        p.set(hash(i) * w, hash(i, 7) * shore * 0.8, 0xffffff, night * twinkle);
      }
      const arc = (at) => [w * (0.1 + 0.8 * at), shore - sin(at * PI) * shore * 0.85];
      const [sx, sy] = arc((day - 0.12) / 0.76);
      if (sy < shore + 3) {
        glow(p, sx, sy, 22, ramp([0xff7733, 0xffe9a8, 0xff6a3c], (day - 0.12) / 0.76), 0.75);
        p.disc(sx, sy, 3.6, 0xfff3c4);
      }
      if (night > 0.3) {
        const [mx, my] = arc(((day + 0.5) % 1 - 0.12) / 0.76);
        glow(p, mx, my, 10, 0x9db4ff, 0.3 * night);
        p.disc(mx, my, 2.8, 0xe8edff, night);
        p.disc(mx + 1.6, my - 0.8, 2.4, ramp(TOP, day), night);
      }
      // Four ridges, each nearer, darker and faster.
      for (let layer = 0; layer < 4; layer++) {
        const k = layer / 3;
        const color = mix(ramp(FAR, day), ramp(NEAR, day), k);
        for (let x = 0; x < w; x++) {
          const at = (x + time * (1.5 + layer * layer * 2.2)) / (30 - layer * 5) + layer * 40;
          const peak = 1 - abs(noise(at) * 2 - 1);
          const tall = (peak * 0.6 + fbm(at * 2.5, layer) * 0.55) * h * (0.52 - k * 0.32);
          const top = shore - tall;
          for (let y = floor(top); y < shore; y++) {
            const snow = layer < 2 && tall > h * 0.3 && y - top < (tall - h * 0.3) * 0.7 + hash(x + floor(time * 3), y) * 1.5;
            const haze = mix(color, ramp(LOW, day), (1 - k) * 0.35 * ((y - top) / max(1, tall)));
            p.set(x, y, snow ? mix(0xffffff, ramp(LOW, day), 0.3 + night * 0.45) : haze);
          }
        }
      }
      // The lake is all of the above, upside down and unsteady.
      for (let y = shore; y < h; y++) {
        const depth = y - shore;
        for (let x = 0; x < w; x++) {
          const sway = sin(y * 1.7 + time * 3 + x * 0.12) * (0.4 + depth * 0.18);
          const color = p.get(clamp(x + sway, 0, w - 1), max(0, shore - 1 - depth * 2.2));
          p.set(x, y, mix(color, 0x0b2440, 0.28 + depth * 0.012));
        }
      }
      if (night < 0.7) {
        for (let i = 0; i < 5; i++) {
          const x = ((time * 5 + i * 5) % (w + 40)) - 15;
          const y = h * 0.2 + abs(i - 2) * 2.4 + sin(time + i) * 1.5;
          const wing = sin(time * 7 + i) > 0 ? -1 : 0;
          for (const [dx, dy] of [[-2, wing], [-1, 0], [0, 1], [1, 0], [2, wing]]) p.set(x + dx, y + dy, 0x1a1626, 0.9);
        }
      }
    },
  });
};

/** Northern lights over a cabin in the snow. */
export const aurora = () => scene({
  title: 'aurora',
  draw(p, time) {
    const { width: w, height: h } = p;
    const ground = floor(h * 0.8);
    for (let y = 0; y < h; y++) p.rect(0, y, w, 1, ramp([0x030716, 0x0a1a35, 0x14304a], y / ground));
    for (let i = 0; i < 80; i++) p.set(hash(i, 3) * w, hash(i, 4) * ground, 0xffffff, 0.3 + 0.6 * hash(i, floor(time * 2)));
    for (let band = 0; band < 3; band++) {
      for (let x = 0; x < w; x++) {
        const fold = x / 15 + band * 5;
        const foot = h * (0.4 + band * 0.08) + sin(fold + time * 0.5) * 5 + sin(fold * 2.3 - time * 0.7) * 2.5;
        const tall = h * (0.26 + 0.2 * noise(fold * 2 + time * 0.8, band));
        const bright = (0.35 + 0.65 * noise(x / 3.2 + time * 1.4, band * 9)) * (0.45 + 0.55 * noise(x / 22 - time * 0.3, band));
        for (let y = max(0, floor(foot - tall)); y < foot; y++) {
          const up = (foot - y) / tall;
          p.set(x, y, ramp([0x9dffb0, 0x2cf5a0, 0x1fc8c0, 0x7a4df0, 0xc04df0], up), bright * (1 - up) ** 0.8 * 0.85);
        }
      }
    }
    for (let x = 0; x < w; x++) {
      const top = ground + sin(x / 11) * 1.6 + sin(x / 4) * 0.5;
      for (let y = floor(top); y < h; y++) p.set(x, y, mix(0xb8d8e8, 0x2f5570, (y - top) / (h - ground) + 0.15));
    }
    for (let i = 0; i < 17; i++) {
      const x = i * 5.1 + hash(i, 1) * 4;
      if (abs(x - w * 0.62) < 9) continue;
      const tall = 7 + hash(i, 2) * 9;
      const foot = ground + 2 + hash(i, 5) * 2;
      for (let y = 0; y < tall; y++) {
        const half = (y % 3.4) * 0.55 + y * 0.2;
        p.rect(x - half, foot - tall + y, half * 2 + 1, 1, y % 3.4 < 1 ? 0x4f7f8c : 0x071c20);
      }
      p.rect(x, foot, 1, 1, 0x1a0f0a);
    }
    const cx = floor(w * 0.62);
    for (let i = 0; i < 7; i++) {
      const up = (time * 0.35 + i / 7) % 1;
      p.disc(cx + 4 + sin(time + up * 5) * up * 3 + up * 4, ground - 8 - up * 13, 0.7 + up * 2, 0xb8c4d8, (1 - up) * 0.32);
    }
    p.rect(cx - 5, ground - 4, 11, 6, 0x3a2216);
    for (let y = 0; y < 5; y++) p.rect(cx - 7 + y, ground - 5 - y, 15 - y * 2, 1, y === 0 ? 0x9fc4d6 : 0xe4f3fa);
    p.rect(cx + 3, ground - 9, 2, 3, 0x2a1810);
    const lamp = 0.85 + 0.15 * noise(time * 6);
    glow(p, cx - 1, ground - 1, 11, 0xffb347, 0.42 * lamp);
    p.rect(cx - 3, ground - 2, 3, 2, mix(0x7a4a10, 0xffd873, lamp));
    p.rect(cx + 2, ground - 2, 2, 4, 0x1c0f08);
    for (let i = 0; i < 70; i++) {
      const y = (hash(i, 8) * h + time * (4 + hash(i, 9) * 6)) % h;
      p.set((hash(i, 6) * w + sin(time + i) * 2 + time * 2) % w, y, 0xffffff, 0.35 + hash(i, 10) * 0.6);
    }
  },
});

/** A city at night, in the rain, with a train going by. */
export const city = () => scene({
  title: 'city',
  draw(p, time) {
    const { width: w, height: h } = p;
    const street = floor(h * 0.78);
    for (let y = 0; y < street; y++) p.rect(0, y, w, 1, ramp([0x0b0820, 0x2a1145, 0x7a2358], (y / street) ** 1.5));
    p.disc(w * 0.76, h * 0.2, 5, 0xffd9e8);
    glow(p, w * 0.76, h * 0.2, 19, 0xff6fae, 0.4);
    const flash = hash(floor(time * 8), 99) > 0.985 ? 0.4 : 0;
    for (let layer = 0; layer < 3; layer++) {
      const wide = 7 + layer * 2;
      const from = floor((time * layer * 0.9) / wide);
      for (let i = -1; i < w / wide + 2; i++) {
        const id = i + from;
        const x = i * wide - ((time * layer * 0.9) % wide);
        const tall = h * (0.3 + hash(id, layer * 31) * (0.42 - layer * 0.1));
        const body = [0x35184f, 0x20123a, 0x0d0a1e][layer];
        p.rect(x, street - tall, wide - 1, tall, mix(body, 0xffffff, flash));
        if (hash(id, layer + 60) > 0.6) {
          p.rect(x + wide / 2 - 1, street - tall - 4, 1, 4, body);
          if (sin(time * 4 + id) > 0) p.set(x + wide / 2 - 1, street - tall - 4, 0xff3b3b);
        }
        for (let wy = 2; wy < tall - 1; wy += 3) {
          for (let wx = 1; wx < wide - 2; wx += 2) {
            const lit = hash(id * 13 + wx, wy * 7 + layer + floor(time / 5 + hash(id, wy) * 9));
            if (lit > 0.55) p.set(x + wx, street - tall + wy, lit > 0.9 ? 0x6fe9ff : 0xffc861, 0.35 + layer * 0.3);
          }
        }
      }
    }
    // A sign that does not quite work.
    const on = hash(floor(time * 9), 5) > 0.12;
    const [nx, ny] = [floor(w * 0.18), floor(street - 17)];
    p.rect(nx - 1, ny - 1, 7, 15, 0x05040c);
    for (let i = 0; i < 4; i++) {
      const color = on ? [0xff2f92, 0x33e6ff, 0xff2f92, 0xffe14d][(i + floor(time * 2)) % 4] : 0x4a2038;
      p.sprite([['###', '#..', '###'], ['#.#', '###', '#.#'], ['###', '#.#', '###'], ['##.', '#.#', '##.']][i], nx + 1, ny + i * 3.5, { '#': color });
    }
    if (on) glow(p, nx + 2, ny + 6, 15, 0xff2f92, 0.28);
    const rail = street - 6;
    p.rect(0, rail, w, 1, 0x1a1530);
    for (let x = 4; x < w; x += 14) p.rect(x, rail, 2, 7, 0x120e24);
    const front = ((time * 26) % (w * 2.4)) - 20;
    for (let car = 0; car < 4; car++) {
      const x = front - car * 15;
      p.rect(x, rail - 5, 14, 5, 0xc8d2e8);
      p.rect(x, rail - 2, 14, 1, 0xe0306a);
      for (let i = 1; i < 13; i += 3) p.rect(x + i, rail - 4, 2, 2, 0xffeeb0);
    }
    glow(p, front + 15, rail - 2, 11, 0xfff3c0, 0.5);
    for (let y = street; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const from = p.get(clamp(x + sin(y * 2 + time * 5) * 1.3, 0, w - 1), street - 1 - (y - street) * 2.6);
        p.set(x, y, mix(from, 0x07060f, 0.42 + 0.2 * noise(x / 3, y + time * 3)));
      }
    }
    for (let i = 0; i < 70; i++) {
      const speed = 45 + hash(i, 2) * 35;
      const y = (hash(i) * h + time * speed) % h;
      const x = (hash(i, 1) * (w + 20) - y * 0.25 + w) % w;
      p.line(x, y, x - 0.5, y + 2, 0xa8c4ff, 0.08 + hash(i, 3) * 0.16);
    }
  },
});

/** A lighthouse, a boat, and weather. */
export const lighthouse = () => scene({
  title: 'lighthouse',
  draw(p, time) {
    const { width: w, height: h } = p;
    const sea = floor(h * 0.6);
    for (let y = 0; y < sea; y++) p.rect(0, y, w, 1, ramp([0x060a1c, 0x13254d, 0x3d4f7c], y / sea));
    for (let i = 0; i < 50; i++) p.set(hash(i, 21) * w, hash(i, 22) * sea * 0.8, 0xffffff, 0.2 + 0.6 * hash(i, floor(time * 3)));
    const [lx, ly] = [w * 0.8, sea - 21];
    const turn = time * 1.1;
    // The beam, by its angle to each pixel: thin when it looks away.
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = x - lx;
        const dy = (y - ly) * 1.6;
        const d = hypot(dx, dy);
        const along = cos(turn) * dx;
        if (along <= 0 || d < 2) continue;
        const spread = abs(dy) / (abs(dx) + 1);
        const light = clamp(1 - spread * (3.4 / max(0.15, abs(cos(turn))))) * abs(cos(turn)) * exp(-d / 62);
        if (light > 0.01) p.set(x, y, 0xfff1b8, light * 0.75);
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = ((i * 27 - time * (1 + i * 0.3)) % (w + 40) + w + 40) % (w + 40) - 20;
      for (let k = 0; k < 6; k++) p.disc(x + k * 3.2, h * (0.1 + 0.05 * (i % 3)) + sin(k + i) * 1.1, 2 + (k % 3), 0x4d5c86, 0.3);
    }
    const swell = (x, layer) => sin(x / (9 - layer) + time * (1.2 + layer * 0.5)) * (0.8 + layer * 0.5)
      + sin(x / 4.3 - time * 1.7 + layer * 2) * 0.6;
    const boat = 14 + ((time * 2.2) % 44);
    for (let layer = 0; layer < 4; layer++) {
      if (layer === 2) {
        const y = sea + 5 + swell(boat, 1);
        const lean = swell(boat + 2, 1) - swell(boat - 2, 1);
        p.line(boat, y - 1, boat + lean, y - 11, 0x6b4a34);
        for (let i = 0; i < 9; i++) p.rect(boat + 1 + lean * (i / 9), y - 2 - i, (9 - i) * 0.75, 1, i % 4 === 3 ? 0xe85a4f : 0xf4efe0);
        p.rect(boat - 5, y - 1, 12, 1, 0xa04a2c);
        p.rect(boat - 4, y, 10, 2, 0x7a321e);
        glow(p, boat - 4, y - 3, 5, 0xffb347, 0.6);
      }
      for (let x = 0; x < w; x++) {
        const top = sea + layer * 4.4 + swell(x, layer);
        const color = ramp([0x24508a, 0x1b3f78, 0x123060, 0x0a1f45], layer / 3);
        for (let y = max(0, floor(top)); y < h; y++) p.set(x, y, y - top < 1 && swell(x, layer) < -0.7 ? 0xb8dcf0 : color);
      }
    }
    for (let x = -11; x < 12; x++) {
      const tall = 7 - abs(x) * 0.45 + hash(x, 3) * 2;
      p.rect(lx + x, sea + 4 - tall, 1, tall + 3, mix(0x2b2433, 0x55485c, hash(x, 4)));
    }
    for (let y = 0; y < 18; y++) {
      const half = 1.8 + y * 0.09;
      for (let x = -half; x <= half; x++) {
        p.set(lx + x, ly + 2 + y, mix(floor(y / 4) % 2 === 0 ? 0xe9e4dc : 0xc8352e, 0x140f1c, clamp((x + half) / (half * 2)) * 0.6));
      }
    }
    p.rect(lx - 3, ly + 1, 7, 1, 0x1c1826);
    p.rect(lx - 2, ly - 2, 5, 1, 0x1c1826);
    p.rect(lx - 1, ly - 1, 3, 2, 0xfff6cf);
    glow(p, lx, ly, 6 + 4 * abs(cos(turn)), 0xffe7a0, 0.75);
  },
});

// ── games ────────────────────────────────────────────────────────────────

const LLAMA = { w: 0xf6efe2, s: 0xd9cbb4, e: 0x2a1c16, r: 0xe2476b, b: 0x36b3c9, y: 0xffc93c, l: 0x8a7360 };
const LLAMA_BODY = [
  '..........w.w.',
  '..........www.',
  '..........wewe',
  '..........wwww',
  '..........wws.',
  '.........rrr..',
  'w........www..',
  '.wwrbyrwwwww..',
  '.wwbyrbwwwws..',
  '.wwwwwwwwwws..',
  '..swwwwwwss...',
];
const LLAMA_LEGS = [
  ['..l..l..l..l..', '..l..l..l..l..'],
  ['.l..l....l..l.', 'l....l..l....l'],
  ['...ll....ll...', '...l.l..l.l...'],
];
const CACTUS = ['..g..', 'g.gG.', 'g.gG.', 'gggGg', '..gGg', '..gG.', '..gG.'];
const ROCK = ['..kk..', '.kkkK.', 'kkkkKK'];

/** Run, jump, and mind the cacti. */
export const llama = () => {
  let x0, y, v, score, best = 0, things, speed, over, dust;
  const start = () => {
    [x0, y, v, score, speed, over] = [0, 0, 0, 0, 34, 0];
    things = [{ x: 90, kind: 'cactus' }, { x: 135, kind: 'rock' }];
    dust = createSparks();
  };
  start();
  const jump = () => {
    if (over > 0.6) start();
    else if (y === 0 && over === 0) v = 47;
  };
  return {
    ...scene({
      title: 'llama run',
      status: () => `best ${floor(best)}   ${String(floor(score)).padStart(4, '0')}`,
      onKey: (key) => (key === 'space' || key === 'up' || key === 'return' ? jump() : false),
      draw(p, time, dt) {
        const { width: w, height: h } = p;
        const ground = h - 8;
        if (over > 0) over += dt;
        else {
          x0 += speed * dt;
          speed = min(62, speed + dt * 0.8);
          score += dt * 10;
          best = max(best, score);
          v -= 118 * dt;
          y += v * dt;
          if (y <= 0) [y, v] = [0, 0];
        }
        for (let row = 0; row < ground; row++) p.rect(0, row, w, 1, ramp([0x2a7fc4, 0x7cc4e8, 0xfbe3b5], (row / ground) ** 1.2));
        p.disc(w * 0.82, 8, 4, 0xfff4c0);
        glow(p, w * 0.82, 8, 15, 0xfff0a0, 0.5);
        for (let i = 0; i < 5; i++) {
          const cx = ((i * 31 - x0 * 0.06) % 130 + 130) % 130 - 15;
          for (let k = 0; k < 4; k++) p.disc(cx + k * 3.4, 7 + (i % 3) * 4 + (k % 2), 2.4 - abs(k - 1.5) * 0.4, 0xffffff, 0.7);
        }
        for (let layer = 0; layer < 3; layer++) {
          for (let x = 0; x < w; x++) {
            const at = (x + x0 * [0.08, 0.2, 0.4][layer]) / (17 - layer * 3) + layer * 9;
            const tall = (1 - abs(noise(at) * 2 - 1)) * (18 - layer * 5) + 2;
            p.rect(x, ground - tall, 1, tall, [0x9db7cf, 0xb98a6a, 0xc79a55][layer]);
            if (layer === 0 && tall > 13) p.rect(x, ground - tall, 1, (tall - 13) * 0.7 + 1, 0xffffff);
          }
        }
        p.rect(0, ground, w, 8, 0xd8a95c);
        p.rect(0, ground, w, 1, 0x9c7436);
        for (let i = 0; i < 40; i++) {
          p.rect(((hash(i) * 160 - x0) % 160 + 160) % 160 - 20, ground + 2 + hash(i, 1) * 5, 1 + hash(i, 2) * 3, 1, 0xb9893f);
        }
        const [lx, ly] = [12, ground - 13 - y];
        for (const thing of things) {
          const sx = thing.x - x0;
          if (thing.kind === 'cactus') p.sprite(CACTUS, sx, ground - 7, { g: 0x3f9b4f, G: 0x2a7138 });
          else p.sprite(ROCK, sx, ground - 3, { k: 0x8d8794, K: 0x645e6c });
          const tall = thing.kind === 'cactus' ? 7 : 3;
          const wide = thing.kind === 'cactus' ? 5 : 6;
          if (over === 0 && sx < lx + 11 && sx + wide > lx + 3 && y < tall - 1) {
            over = 0.01;
            dust.burst(lx + 8, ly + 8, 0xffffff, 26, 30);
          }
        }
        things = things.filter((t) => t.x - x0 > -10);
        while (things.length < 4) {
          const last = things[things.length - 1]?.x ?? x0 + 60;
          things.push({ x: last + 14 + speed * 0.95 + hash(floor(last), 5) * 38, kind: hash(floor(last)) > 0.4 ? 'cactus' : 'rock' });
        }
        if (y === 0 && over === 0 && Math.random() < 0.5) dust.burst(lx + 2, ground, 0xe8c98a, 1, 9, 0.4);
        const legs = LLAMA_LEGS[y > 0 ? 1 : over > 0 ? 0 : 1 + (floor(time * 11) % 2)];
        p.rect(lx + 1, ground, 11 - y * 0.25, 1, 0x7a5a28, 0.6);
        p.sprite([...LLAMA_BODY, ...legs], lx, ly, over > 0 ? { ...LLAMA, e: 0xe2476b } : LLAMA);
        dust.draw(p, dt, 25);
      },
    }),
    demo() {
      const next = things.find((t) => t.x - x0 > 18);
      if (next !== undefined && next.x - x0 < 24.5 + speed * 0.16) jump();
    },
  };
};

const SHIP = ['b....', 'bww..', 'rwwcw', 'bww..', 'b....'];
const SAUCER = [['..cc..', '.gggg.', 'gygygy', '..kk..'], ['..cc..', '.gggg.', 'ygygyg', '.kkkk.']];
const DRONE = ['.pp.', 'pyyp', '.pp.'];

/** Something is coming from the right, and it is not friendly. */
export const starship = () => {
  let x, y, tx, ty, score, lives, shots, foes, wave, cool, sparks, safe, shake;
  const start = () => {
    [x, y, tx, ty, score, lives, wave, cool, safe, shake] = [8, 20, 8, 20, 0, 3, 0, 0, 1, 0];
    [shots, foes, sparks] = [[], [], createSparks()];
  };
  start();
  const fire = () => {
    if (lives <= 0) start();
    else if (cool <= 0) {
      shots.push({ x: x + 5, y: y + 2 });
      cool = 0.13;
    }
  };
  return {
    ...scene({
      title: 'starship',
      status: () => `${'▲'.repeat(max(0, lives))}   ${String(score).padStart(5, '0')}`,
      onKey(key) {
        if (key === 'up') ty -= 5;
        else if (key === 'down') ty += 5;
        else if (key === 'left') tx -= 6;
        else if (key === 'right') tx += 6;
        else if (key === 'space' || key === 'return') fire();
        else return false;
      },
      draw(p, time, dt) {
        const { width: w, height: h } = p;
        p.clear(0x05040f);
        for (let py = 0; py < h; py += 1) {
          for (let px = 0; px < w; px += 1) {
            const cloud = fbm((px + time * 5) / 26, py / 15, 3);
            if (cloud > 0.45) p.set(px, py, ramp([0x2a1058, 0x7a1f78, 0x1f4f9a], noise(px / 40 + time / 9)), (cloud - 0.45) * 1.5);
          }
        }
        for (let i = 0; i < 70; i++) {
          const near = i % 9 === 0 ? 3 : 1 + (i % 2);
          p.rect(((hash(i) * w - time * near * near * 7) % w + w) % w, hash(i, 1) * h, near, 1, 0xffffff, 0.15 + near * 0.17);
        }
        cool -= dt;
        safe -= dt;
        shake = max(0, shake - dt * 3);
        tx = clamp(tx, 1, w * 0.5);
        ty = clamp(ty, 1, h - 6);
        x += (tx - x) * min(1, dt * 9);
        y += (ty - y) * min(1, dt * 9);
        wave -= dt;
        if (wave <= 0 && lives > 0) {
          wave = 1.9;
          const at = 6 + Math.random() * (h - 18);
          const drones = Math.random() > 0.55;
          for (let i = 0; i < (drones ? 5 : 3); i++) foes.push({ x: w + i * 8, y: at, at, phase: i * 0.7, hp: drones ? 1 : 2, drones });
        }
        for (const s of shots) {
          s.x += 95 * dt;
          p.rect(s.x - 4, s.y, 4, 1, 0x2a9dff, 0.5);
          p.rect(s.x, s.y, 3, 1, 0xd8f6ff);
        }
        for (const f of foes) {
          f.x -= (f.drones ? 25 : 16) * dt;
          f.y = f.at + sin(time * 2.6 + f.phase) * (f.drones ? 6 : 3);
          p.sprite(f.drones ? DRONE : SAUCER[floor(time * 5) % 2], f.x, f.y, { g: f.hit > 0 ? 0xffffff : 0x4fd6a8, c: 0xbdf5ff, k: 0x2c6f8f, p: 0xff4fa3, y: 0xffe66b });
          f.hit = (f.hit ?? 0) - dt;
          for (const s of shots) {
            if (s.x + 3 > f.x && s.x < f.x + 5 && s.y >= f.y - 1 && s.y < f.y + 5 && f.hp > 0) {
              s.x = 9999;
              f.hit = 0.06;
              if (--f.hp > 0) continue;
              score += f.drones ? 50 : 100;
              sparks.burst(f.x + 2, f.y + 2, f.drones ? 0xff7ab8 : 0x9dffb8, 18, 30);
              sparks.burst(f.x + 2, f.y + 2, 0xffe08a, 10, 16);
            }
          }
          if (lives > 0 && safe <= 0 && f.hp > 0 && abs(f.x - x) < 5 && abs(f.y - y) < 4) {
            f.hp = 0;
            lives--;
            [safe, shake] = [1.6, 1];
            sparks.burst(x + 3, y + 2, 0xff9d4a, 40, 38, 1);
          }
        }
        shots = shots.filter((s) => s.x < w + 4);
        foes = foes.filter((f) => f.hp > 0 && f.x > -8);
        if (lives > 0 && (safe <= 0 || floor(time * 14) % 2 === 0)) {
          const flame = 2 + Math.random() * 4;
          p.rect(x - flame, y + 2, flame, 1, 0xffa53a);
          p.rect(x - flame / 2, y + 1.5, flame / 2, 2, 0xfff0a0, 0.7);
          p.sprite(SHIP, x, y, { w: 0xe8eefc, b: 0x5a7bd8, r: 0xff5a4a, c: 0x58e0ff });
          if (cool > 0.06) glow(p, x + 6, y + 2, 5, 0x7fd0ff, 0.6);
        }
        sparks.draw(p, dt);
        if (shake > 0.6) p.rect(0, 0, w, h, 0xffffff, (shake - 0.6) * 0.8);
      },
    }),
    demo() {
      const foe = foes.filter((f) => f.x > x + 4).sort((a, b) => a.x - b.x)[0];
      if (foe === undefined) return;
      ty = foe.y;
      if (foe.x - x < 14) ty = foe.y > 22 ? foe.y - 12 : foe.y + 12;
      if (abs(foe.y - y) < 5 && foe.x < 78) fire();
    },
  };
};

/** Eat, grow, and do not bite yourself. */
export const snake = () => {
  const [W, H] = [40, 23];
  let body, dir, next, food, wait, score, over, sparks;
  const place = () => {
    do food = [floor(Math.random() * W), floor(Math.random() * H)]; while (body.some(([a, b]) => a === food[0] && b === food[1]));
  };
  const start = () => {
    body = Array.from({ length: 6 }, (_, i) => [12 - i, 11]);
    [dir, next, wait, score, over, sparks] = [[1, 0], [1, 0], 0, 0, 0, createSparks()];
    place();
  };
  start();
  const turn = (dx, dy) => {
    if (over > 0.5) start();
    else if (dx !== -dir[0] || dy !== -dir[1]) next = [dx, dy];
  };
  const blocked = (x, y) => x < 0 || y < 0 || x >= W || y >= H || body.slice(0, -1).some(([a, b]) => a === x && b === y);
  return {
    ...scene({
      title: 'snake',
      width: 80,
      height: 46,
      status: () => `length ${body.length}   ${score}`,
      onKey: (key) => {
        const way = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0], space: next }[key];
        return way === undefined ? false : turn(...way);
      },
      draw(p, time, dt) {
        wait += dt;
        const pace = max(0.045, 0.085 - body.length * 0.0006);
        if (over > 0) over += dt;
        else if (wait >= pace) {
          wait = 0;
          dir = next;
          const head = [body[0][0] + dir[0], body[0][1] + dir[1]];
          if (blocked(...head)) {
            over = 0.01;
            for (const [a, b] of body) sparks.burst(a * 2 + 1, b * 2 + 1, 0xff6a5a, 4, 16, 1);
          } else {
            body.unshift(head);
            if (head[0] === food[0] && head[1] === food[1]) {
              score += 10;
              sparks.burst(food[0] * 2 + 1, food[1] * 2 + 1, 0xff5a6a, 22, 26);
              place();
            } else body.pop();
          }
        }
        for (let y = 0; y < p.height; y += 2) {
          for (let x = 0; x < p.width; x += 2) p.rect(x, y, 2, 2, ((x + y) / 2) % 2 === 0 ? 0x14202b : 0x111b25);
        }
        const [fx, fy] = [food[0] * 2 + 1, food[1] * 2 + 1];
        glow(p, fx, fy, 7 + sin(time * 6), 0xff4a5a, 0.6);
        p.disc(fx, fy, 1.2, 0xff5a6a);
        p.set(fx, fy - 2, 0x6fe08a);
        body.forEach(([a, b], i) => {
          const color = over > 0 ? mix(0xff6a5a, 0x3a1a20, over) : ramp([0xb8ff7a, 0x3fe08a, 0x1f9ec0, 0x5a5ae0], i / max(12, body.length));
          p.rect(a * 2, b * 2, 2, 2, color);
        });
        if (over === 0) {
          const [a, b] = body[0];
          glow(p, a * 2 + 1, b * 2 + 1, 6, 0xb8ff7a, 0.3);
          p.set(a * 2 + (dir[0] > 0 ? 1 : 0), b * 2 + (dir[1] > 0 ? 1 : 0), 0x0b1410);
        }
        sparks.draw(p, dt);
      },
    }),
    // The way to the food, by flooding the board from it.
    demo() {
      const far = new Map([[`${food}`, 0]]);
      const queue = [food];
      for (const [a, b] of queue) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const [x, y] = [a + dx, b + dy];
          if (far.has(`${[x, y]}`) || blocked(x, y)) continue;
          far.set(`${[x, y]}`, far.get(`${[a, b]}`) + 1);
          queue.push([x, y]);
        }
      }
      const [hx, hy] = body[0];
      const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !blocked(hx + dx, hy + dy));
      const cost = ([dx, dy]) => far.get(`${[hx + dx, hy + dy]}`) ?? 999;
      ways.sort((a, b) => cost(a) - cost(b));
      if (ways[0] !== undefined) turn(...ways[0]);
    },
  };
};

/** A ball, a bat, and a wall that has to go. */
export const bricks = () => {
  const COLORS = [0xff5a6e, 0xff9548, 0xffd84d, 0x5fe08a, 0x4db8ff, 0xa57bff];
  let bat, target, ball, wall, score, sparks, trail, lives, bump;
  const build = () => {
    wall = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 10; c++) wall.push({ x: c * 8, y: 4 + r * 3, color: COLORS[r] });
  };
  const serve = () => {
    ball = { x: bat + 6, y: 36, vx: 17, vy: -31 };
    trail = [];
  };
  const start = () => {
    [bat, target, score, lives, bump, sparks] = [34, 34, 0, 3, 0, createSparks()];
    build();
    serve();
  };
  start();
  return {
    ...scene({
      title: 'bricks',
      width: 80,
      height: 46,
      status: () => `${'●'.repeat(max(0, lives))}   ${score}`,
      onKey(key) {
        if (key === 'left') target -= 9;
        else if (key === 'right') target += 9;
        else if (key === 'space' && lives <= 0) start();
        else return false;
      },
      draw(p, time, dt) {
        const { width: w, height: h } = p;
        for (let y = 0; y < h; y++) p.rect(0, y, w, 1, ramp([0x141028, 0x1d1840, 0x0e0c1e], y / h));
        for (let x = 0; x < w; x += 8) p.rect(x, 0, 1, h, 0x2a2358, 0.4);
        target = clamp(target, 0, w - 13);
        bat += (target - bat) * min(1, dt * 14);
        bump = max(0, bump - dt * 5);
        for (let i = 0; i < 4 && lives > 0; i++) {
          ball.x += (ball.vx * dt) / 4;
          ball.y += (ball.vy * dt) / 4;
          if (ball.x < 1 || ball.x > w - 1) ball.vx = abs(ball.vx) * (ball.x < 1 ? 1 : -1);
          if (ball.y < 1) ball.vy = abs(ball.vy);
          if (ball.vy > 0 && ball.y > h - 5 && ball.y < h - 2 && ball.x > bat - 1 && ball.x < bat + 14) {
            const angle = clamp((ball.x - bat - 6.5) / 7.5, -1, 1);
            const speed = min(62, hypot(ball.vx, ball.vy) * 1.02);
            [ball.vx, ball.vy, bump] = [speed * angle * 0.8, -speed * sqrt(1 - (angle * 0.8) ** 2), 1];
          }
          const hit = wall.findIndex((b) => ball.x > b.x - 0.5 && ball.x < b.x + 7.5 && ball.y > b.y - 0.5 && ball.y < b.y + 2.5);
          if (hit >= 0) {
            const [b] = wall.splice(hit, 1);
            if (ball.x < b.x + 0.2 || ball.x > b.x + 6.8) ball.vx *= -1;
            else ball.vy *= -1;
            score += 10;
            sparks.burst(b.x + 3.5, b.y + 1, b.color, 20, 24, 0.8);
          }
          if (ball.y > h + 3) {
            lives--;
            serve();
          }
        }
        if (wall.length === 0) build();
        for (const b of wall) {
          p.rect(b.x, b.y, 7, 2, b.color);
          p.rect(b.x, b.y, 7, 1, 0xffffff, 0.28);
        }
        trail.unshift([ball.x, ball.y]);
        trail.length = min(trail.length, 9);
        trail.forEach(([x, y], i) => p.disc(x, y, 1.4 - i * 0.1, 0x7fd8ff, 0.45 - i * 0.05));
        glow(p, ball.x, ball.y, 8, 0x9fe8ff, 0.4);
        p.disc(ball.x, ball.y, 1.2, 0xffffff);
        p.rect(bat, h - 3 + bump, 13, 2, mix(0xe8ecff, 0x7fd8ff, bump));
        p.rect(bat + 1, h - 2 + bump, 11, 1, 0x6a78c8);
        sparks.draw(p, dt, 40);
      },
    }),
    demo() {
      target = ball.x - 6.5 + sin(score) * 4;
    },
  };
};

const MAZE = [
  '################',
  '#..............#',
  '#.##.####.####.#',
  '#.#..#.......#.#',
  '#.#.##.##.##.#.#',
  '#......#...#...#',
  '#.##.#.#.o.#.#.#',
  '#.#..#.#...#.#.#',
  '#.#.##.##.##.#.#',
  '#..............#',
  '#.####.##.####.#',
  '#..............#',
  '################',
];

/** Walls, a torch, and a way through: a ray for every column. */
export const maze = () => {
  const ROUTE = [[1.5, 1.5], [14.5, 1.5], [14.5, 9.5], [9.5, 9.5], [9.5, 8], [9.5, 9.5], [1.5, 9.5]];
  let [x, y, angle, turning, moving, leg] = [1.5, 1.5, 0, 0, 0, 1];
  const solid = (a, b) => (MAZE[floor(b)]?.[floor(a)] ?? '#') === '#';
  const walk = (d) => {
    const [nx, ny] = [x + cos(angle) * d, y + sin(angle) * d];
    if (!solid(nx + Math.sign(nx - x) * 0.2, y)) x = nx;
    if (!solid(x, ny + Math.sign(ny - y) * 0.2)) y = ny;
  };
  return {
    ...scene({
      title: 'maze',
      keys: '← ↑ ↓ →',
      onKey(key) {
        if (key === 'left') turning -= 0.35;
        else if (key === 'right') turning += 0.35;
        else if (key === 'up') moving += 0.55;
        else if (key === 'down') moving -= 0.55;
        else return false;
      },
      draw(p, time, dt) {
        const { width: w, height: h } = p;
        const part = min(1, dt * 9);
        angle += turning * part;
        turning -= turning * part;
        walk(moving * part);
        moving -= moving * part;
        const bob = sin(time * 9) * min(1, abs(moving) * 3) * 0.8;
        const middle = h / 2 + bob;
        const torch = 0.85 + 0.15 * noise(time * 7);
        for (let py = 0; py < h; py++) {
          const near = abs(py - middle) / (h / 2);
          p.rect(0, py, w, 1, py < middle ? mix(0x05050a, 0x1c2030, near) : mix(0x080605, 0x4a3524, near * torch));
        }
        const depth = [];
        for (let px = 0; px < w; px++) {
          const across = (px / w - 0.5) * 1.15;
          const [dx, dy] = [cos(angle) - sin(angle) * across, sin(angle) + cos(angle) * across];
          // Grid line to grid line, never through a corner.
          let [mx, my] = [floor(x), floor(y)];
          const [stepX, stepY] = [abs(1 / dx), abs(1 / dy)];
          let toX = (dx < 0 ? x - mx : mx + 1 - x) * stepX;
          let toY = (dy < 0 ? y - my : my + 1 - y) * stepY;
          let side = 0;
          for (let i = 0; i < 40; i++) {
            if (toX < toY) [toX, mx, side] = [toX + stepX, mx + Math.sign(dx), 0];
            else [toY, my, side] = [toY + stepY, my + Math.sign(dy), 1];
            if (solid(mx, my)) break;
          }
          const d = max(0.05, side === 0 ? toX - stepX : toY - stepY);
          depth[px] = d;
          const tall = h / d;
          const u = side === 0 ? y + d * dy : x + d * dx;
          const light = clamp(torch * 1.3 / (1 + d * d * 0.06)) * (side === 0 ? 1 : 0.72);
          for (let py = max(0, floor(middle - tall / 2)); py < min(h, middle + tall / 2); py++) {
            const v = (py - middle + tall / 2) / tall;
            const row = floor(v * 7);
            const along = (u - floor(u)) * 3.5 + (row % 2) * 0.5;
            const mortar = v * 7 - row < 0.16 || along - floor(along) < 0.09;
            const stone = mix(0x8a4a34, 0xb56a45, hash(floor(along) + mx * 7, row + my * 13));
            p.set(px, py, mix(0x020204, mortar ? 0x4a3a34 : stone, light));
          }
        }
        // What is in the middle, drawn where it is and behind what is nearer.
        const [ox, oy] = [9.5 - x, 6.5 - y];
        const far = cos(angle) * ox + sin(angle) * oy;
        if (far > 0.2) {
          const sx = w / 2 + ((-sin(angle) * ox + cos(angle) * oy) / far / 1.15) * w;
          const r = (h / far) * 0.16;
          if (depth[clamp(floor(sx), 0, w - 1)] > far) {
            const cy = middle + sin(time * 3) * r * 0.3;
            glow(p, sx, cy, r * 4, 0x4df0ff, 0.6);
            p.disc(sx, cy, r, 0xd8fcff);
          }
        }
        for (let my = 0; my < MAZE.length; my++) {
          for (let mx = 0; mx < MAZE[0].length; mx++) p.set(w - 18 + mx, 2 + my, MAZE[my][mx] === '#' ? 0xc8b8a0 : 0x100c10, 0.62);
        }
        p.set(w - 18 + 9, 8, 0x4df0ff);
        p.set(w - 18 + x, 2 + y, 0xffe14d);
        p.set(w - 18 + x + cos(angle) * 1.4, 2 + y + sin(angle) * 1.4, 0xff8a3c);
      },
    }),
    demo(dt) {
      const [gx, gy] = ROUTE[leg];
      if (hypot(gx - x, gy - y) < 0.25) leg = (leg + 1) % ROUTE.length;
      let off = atan2(gy - y, gx - x) - angle - turning;
      while (off > PI) off -= PI * 2;
      while (off < -PI) off += PI * 2;
      turning += clamp(off, -1, 1) * dt * 5;
      if (abs(off) < 0.35) moving += dt * 3.4;
    },
  };
};

// ── effects ──────────────────────────────────────────────────────────────

/** Heat rises, cools and drifts: that is all there is to it. */
export const fire = () => {
  let heat = new Float32Array(0);
  let wait = 0;
  const COLORS = [0x050208, 0x2a0608, 0x7a1206, 0xc83a08, 0xf58a18, 0xffd24a, 0xfffbe0];
  return scene({
    title: 'fire',
    draw(p, time, dt) {
      const { width: w, height: h } = p;
      if (heat.length !== w * (h + 1)) heat = new Float32Array(w * (h + 1));
      wait += dt;
      for (; wait > 0; wait -= 1 / 40) {
        for (let x = 0; x < w; x++) heat[h * w + x] = clamp(0.72 + 0.5 * noise(x / 5, time * 4) - (abs(x / w - 0.5) * 2.5) ** 4);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const wind = floor(Math.random() * 3 - 1 + sin(time * 0.9) * 0.45);
            heat[y * w + clamp(x + wind, 0, w - 1)] = max(0, heat[(y + 1) * w + x] - Math.random() * 0.047);
          }
        }
      }
      for (let i = 0; i < w * h; i++) p.data[i] = ramp(COLORS, heat[i]);
      for (let i = 0; i < 26; i++) {
        const up = (time * (0.3 + hash(i) * 0.4) + hash(i, 1)) % 1;
        p.set(w * (0.2 + hash(i, 2) * 0.6) + sin(time * 3 + i) * 4 * up, h * (0.8 - up * 0.8), 0xffc26a, (1 - up) * 0.9);
      }
      for (let k = 0; k < 3; k++) p.rect(w * 0.22 + k * 9, h - 3 + (k % 2), w * 0.36, 2, [0x2a1510, 0x3a1d12, 0x22100c][k]);
    },
  });
};

/** A world, its clouds, its ring and its moon. */
export const planet = () => scene({
  title: 'planet',
  draw(p, time) {
    const { width: w, height: h } = p;
    p.clear(0x04040c);
    for (let i = 0; i < 140; i++) p.set(hash(i, 40) * w, hash(i, 41) * h, 0xffffff, 0.15 + 0.7 * hash(i, 42) * (0.6 + 0.4 * sin(time * 2 + i)));
    const [cx, cy, r] = [w * 0.5, h * 0.5, h * 0.33];
    glow(p, cx, cy, r * 1.75, 0x3a8cff, 0.55);
    const around = (time * 0.55) % (PI * 2);
    const moon = () => {
      const [mx, my] = [cx + cos(around) * r * 2.1, cy + sin(around) * r * 0.55 - 3];
      p.disc(mx, my, 2.6, 0xb8b4c4);
      p.disc(mx + 1.1, my + 0.7, 1.9, 0x5a566a, 0.8);
    };
    const ring = (front) => {
      for (let i = 0; i < 520; i++) {
        const a = (i / 520) * PI * 2;
        if (sin(a) > 0 !== front) continue;
        for (let k = 0; k < 7; k++) {
          const far = r * (1.42 + k * 0.085);
          const grain = noise(a * 24 + time * 1.6, k);
          p.set(cx + cos(a) * far - sin(a) * far * 0.1, cy + sin(a) * far * 0.26 + cos(a) * far * 0.2, k === 3 ? 0x3a2c20 : mix(0xb08a5a, 0xf5dcae, grain), 0.32 + grain * 0.4);
        }
      }
    };
    if (sin(around) < 0) moon();
    ring(false);
    for (let y = floor(cy - r); y <= cy + r; y++) {
      for (let x = floor(cx - r); x <= cx + r; x++) {
        const [nx, ny] = [(x + 0.5 - cx) / r, (y + 0.5 - cy) / r];
        const flat = nx * nx + ny * ny;
        if (flat > 1) continue;
        const nz = sqrt(1 - flat);
        const long = atan2(nx, nz) + time * 0.45;
        const land = fbm(long * 1.9 + 10, ny * 2.7 + 5, 5);
        const cloud = fbm(long * 2.6 - time * 0.12 + 40, ny * 5, 4);
        let color = land > 0.5 ? ramp([0xd8c88a, 0x4f9a4a, 0x2f6b35, 0x8a7a5c], (land - 0.5) * 5) : ramp([0x0b2a6a, 0x1a5aa8, 0x3aa0d0], land * 2);
        if (abs(ny) + land * 0.25 > 0.98) color = 0xf4faff;
        color = mix(color, 0xffffff, clamp((cloud - 0.5) * 5) * 0.85);
        const light = clamp(-nx * 0.62 - ny * 0.42 + nz * 0.66);
        color = mix(0x060a18, color, 0.13 + light);
        p.set(x, y, mix(color, 0x6fc0ff, (1 - nz) ** 3 * light * 1.3), clamp((1 - sqrt(flat)) * r + 0.4));
      }
    }
    ring(true);
    if (sin(around) >= 0) moon();
  },
});

/** Over the water, so that each goes off twice. */
export const fireworks = () => {
  const COLORS = [0xff4f6d, 0xffc93c, 0x4de0ff, 0x8aff6a, 0xc77dff, 0xff9f45];
  let rockets = [];
  let sparks = [];
  let wait = 0;
  let count = 0;
  return scene({
    title: 'fireworks',
    draw(p, time, dt) {
      const { width: w, height: h } = p;
      const water = floor(h * 0.76);
      for (let y = 0; y < water; y++) p.rect(0, y, w, 1, ramp([0x04040f, 0x0c0d2a, 0x241a40], y / water));
      wait -= dt;
      if (wait <= 0) {
        wait = 0.38 + hash(count, 1) * 0.35;
        count++;
        rockets.push({ x: w * (0.12 + hash(count, 2) * 0.76), y: water, vy: -38 - hash(count, 3) * 9, top: h * (0.12 + hash(count, 4) * 0.24), color: COLORS[count % 6], kind: count % 3 });
      }
      for (const r of rockets) {
        r.y += r.vy * dt;
        r.vy += 9 * dt;
        p.line(r.x, r.y, r.x, r.y + 3, 0xffe9b0, 0.8);
        if (r.y > r.top) continue;
        r.done = true;
        const total = r.kind === 1 ? 46 : 74;
        for (let i = 0; i < total; i++) {
          const a = (i / total) * PI * 2 * (r.kind === 1 ? 1 : 7.1);
          const v = r.kind === 1 ? 17 : 5 + hash(i, count) * 17;
          sparks.push({ x: r.x, y: r.y, vx: cos(a) * v * 1.25, vy: sin(a) * v, left: 1.5 + hash(i, 9) * 0.6, color: r.kind === 2 && i % 2 === 0 ? 0xffffff : r.color });
        }
        glow(p, r.x, r.y, 24, 0xffffff, 0.75);
      }
      rockets = rockets.filter((r) => !r.done);
      sparks = sparks.filter((s) => (s.left -= dt) > 0);
      for (const s of sparks) {
        s.vx *= 1 - dt * 1.3;
        s.vy = s.vy * (1 - dt * 1.3) + 7 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.y >= water) continue;
        const bright = min(1, s.left);
        p.set(s.x, s.y, mix(s.color, 0xffffff, clamp(s.left - 1.4) * 1.5), bright);
        p.set(s.x - s.vx * 0.05, s.y - s.vy * 0.05, s.color, bright * 0.55);
        p.set(s.x - s.vx * 0.1, s.y - s.vy * 0.1, s.color, bright * 0.25);
      }
      for (let x = 0; x < w; x++) {
        const tall = 2 + floor(hash(floor(x / 4), 6) * 6) + (floor(x / 4) % 7 === 0 ? 4 : 0);
        p.rect(x, water - tall, 1, tall, 0x0a0816);
        if (hash(x, 7) > 0.72) p.set(x, water - 1 - floor(hash(x, 8) * (tall - 1)), 0xffc861, 0.8);
      }
      for (let y = water; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const from = p.get(clamp(x + sin(y * 1.9 + time * 4 + x * 0.2) * 1.6, 0, w - 1), water - 1 - (y - water) * 3.1);
          p.set(x, y, mix(from, 0x060818, 0.36));
        }
      }
    },
  });
};

/** A tunnel is an angle and a distance, looked up in a picture. */
export const tunnel = () => scene({
  title: 'tunnel',
  draw(p, time) {
    const { width: w, height: h } = p;
    const [cx, cy] = [w / 2 + sin(time * 0.9) * 11, h / 2 + cos(time * 0.7) * 6];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const [dx, dy] = [x + 0.5 - cx, (y + 0.5 - cy) * 1.15];
        const d = hypot(dx, dy);
        const deep = 34 / (d + 1.2) + time * 2.6;
        const around = (atan2(dy, dx) / PI) * 8 + time * 0.8 + sin(deep * 0.35) * 1.4;
        const tile = (floor(deep * 1.5) + floor(around)) % 2 === 0;
        const edge = min(abs(deep * 1.5 - Math.round(deep * 1.5)), abs(around - Math.round(around)) * 0.8) < 0.06;
        const hue = ramp([0xff2f92, 0x7a3cff, 0x1fb8ff, 0x2cf5a0, 0xffc93c, 0xff2f92], (deep * 0.11) % 1);
        p.set(x, y, mix(0x03020a, edge ? mix(hue, 0xffffff, 0.75) : tile ? hue : mix(hue, 0x12062e, 0.6), clamp(d / 19)));
      }
    }
  },
});

/** Everything pulls on everything near it. */
export const lava = () => scene({
  title: 'lava lamp',
  draw(p, time) {
    const { width: w, height: h } = p;
    const drops = Array.from({ length: 9 }, (_, i) => ({
      x: w * (0.5 + 0.4 * sin(time * (0.23 + i * 0.037) + i * 2.1)),
      y: h * (0.5 + 0.52 * sin(time * (0.35 + i * 0.05) + i * 1.3)),
      r: 5 + (i % 4) * 1.5,
    }));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let pull = 0;
        let [gx, gy] = [0, 0];
        for (const { x: a, y: b, r } of drops) {
          const [dx, dy] = [x - a, y - b];
          const f = (r * r) / (dx * dx + dy * dy + 1);
          pull += f;
          gx += dx * f;
          gy += dy * f;
        }
        const back = ramp([0x2a0b4a, 0x5a1066, 0x1c0838], y / h);
        if (pull < 1) p.set(x, y, mix(back, 0xff4f8a, pull ** 5 * 0.65));
        else {
          const shine = clamp((-gx - gy) / (hypot(gx, gy) + 1) * 0.7) ** 3 * clamp(2.6 - pull);
          p.set(x, y, mix(ramp([0xff3d7f, 0xff8a3c, 0xffe07a], (pull - 1) / 2.2 + (1 - y / h) * 0.25), 0xffffff, shine));
        }
      }
    }
  },
});

/** Conway's rules, and a colour for how long each has lived. */
export const life = () => {
  let [w, h, cells, wait, still] = [0, 0, null, 0, 0];
  const seed = () => {
    cells = Uint16Array.from({ length: w * h }, (_, i) => (Math.random() < 0.29 && abs((i % w) - w / 2) < w * 0.42 ? 1 : 0));
    still = 0;
  };
  return scene({
    title: 'life',
    keys: 'space: again',
    onKey: (key) => (key === 'space' && cells !== null ? seed() : false),
    draw(p, time, dt) {
      if (p.width !== w || p.height !== h) {
        [w, h] = [p.width, p.height];
        seed();
      }
      wait += dt;
      if (wait > 0.07) {
        wait = 0;
        const next = new Uint16Array(w * h);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            let near = 0;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                if ((dx !== 0 || dy !== 0) && cells[((y + dy + h) % h) * w + ((x + dx + w) % w)] > 0) near++;
              }
            }
            const age = cells[y * w + x];
            next[y * w + x] = near === 3 || (near === 2 && age > 0) ? min(999, age + 1) : 0;
          }
        }
        cells = next;
        if (++still > 420) seed();
      }
      for (let i = 0; i < w * h; i++) {
        const faded = mix(p.data[i], 0x07060f, 0.16);
        p.data[i] = cells[i] > 0 ? ramp([0xffffff, 0x6fffd0, 0x2fb8ff, 0x7a5cff, 0xd04fd0], cells[i] / 26) : faded;
      }
    },
  });
};

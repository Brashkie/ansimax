/**
 * What the scenes draw with: colours in between, noise that is always the same,
 * curves through a few points, and lines with a width.
 */
import { createStage, createTitleBar } from 'ansimax';

export const { floor, sin, cos, abs, max, min, PI, hypot, exp, sqrt, atan2 } = Math;
export const clamp = (v, lo = 0, hi = 1) => max(lo, min(hi, v));
export const smooth = (t) => t * t * (3 - 2 * t);
/** From one colour to another. */
export const mix = (a, b, t) => {
  const k = clamp(t);
  const at = (shift) => {
    const from = (a >> shift) & 255;
    return floor(from + (((b >> shift) & 255) - from) * k) << shift;
  };
  return at(16) | at(8) | at(0);
};
/** Along a list of colours. */
export const ramp = (colors, t) => {
  const at = clamp(t) * (colors.length - 1);
  const i = min(colors.length - 2, floor(at));
  return mix(colors[i], colors[i + 1], at - i);
};
/** The same number for the same place, and no pattern between them. */
export const hash = (x, y = 0) => {
  let h = (floor(x) * 374761393 + floor(y) * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const noise = (x, y = 0) => {
  const [ix, iy] = [floor(x), floor(y)];
  const [fx, fy] = [smooth(x - ix), smooth(y - iy)];
  const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * fx;
  const low = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * fx;
  return top + (low - top) * fy;
};
export const fbm = (x, y = 0, octaves = 4) => {
  let sum = 0;
  let size = 0.5;
  for (let i = 0; i < octaves; i++) {
    sum += noise(x * 2 ** i, y * 2 ** i + i * 17) * size;
    size /= 2;
  }
  return sum;
};
/** A light around something, fading out. */
export const glow = (p, x, y, radius, color, strength = 0.5) => {
  for (let py = max(0, floor(y - radius)); py < min(p.height, y + radius); py++) {
    for (let px = max(0, floor(x - radius)); px < min(p.width, x + radius); px++) {
      const d = hypot(px + 0.5 - x, py + 0.5 - y) / radius;
      if (d < 1) p.set(px, py, color, (1 - d) ** 2 * strength);
    }
  }
};
/** Sparks: they fly, fall and go out. */
export const createSparks = () => {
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

export const COLUMNS = 80;
export const ROWS = 24;
/** A stage with a title over it. */
export const scene = ({ title, keys = '', status, columns = COLUMNS, rows = ROWS, ...options }) => {
  const stage = createStage({ id: 'stage', ...options });
  // One that is drawn for a size stays that size, in the middle of what there is.
  const view = options.width === undefined ? stage.spec : {
    height: '1fr',
    children: [{ float: { x: 'center', y: 'center' }, width: options.width, height: options.height / 2, children: [stage.spec] }],
  };
  return {
    width: columns, height: rows, focus: 'stage', stage, title,
    root: {
      layout: 'rows',
      children: [createTitleBar({ title, right: () => status?.() ?? keys }).spec, view],
    },
  };
};

/** A smooth closed curve through the points given, as corners for `polygon`. */
export const blob = (points, steps = 5) => {
  const n = points.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [points[(i + n - 1) % n], points[i], points[(i + 1) % n], points[(i + 2) % n]];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      for (const axis of [0, 1]) {
        out.push(0.5 * (2 * b[axis] + (c[axis] - a[axis]) * t
          + (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t
          + (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t ** 3));
      }
    }
  }
  return out;
};
export const oval = (x, y, rx, ry, tilt = 0) => Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * PI * 2;
  const [u, v] = [cos(a) * rx, sin(a) * ry];
  return [x + u * cos(tilt) - v * sin(tilt), y + u * sin(tilt) + v * cos(tilt)];
}).flat();
/** A line as wide as `width(t)` says, `t` going from 0 to 1 along it. */
export const ribbon = (points, width) => {
  const [one, other] = [[], []];
  points.forEach(([x, y], i) => {
    const [ax, ay] = points[max(0, i - 1)];
    const [bx, by] = points[min(points.length - 1, i + 1)];
    const long = hypot(bx - ax, by - ay) || 1;
    const w = (typeof width === 'function' ? width(i / (points.length - 1)) : width) / 2;
    one.push([x - ((by - ay) / long) * w, y + ((bx - ax) / long) * w]);
    other.unshift([x + ((by - ay) / long) * w, y - ((bx - ax) / long) * w]);
  });
  return [...one, ...other].flat();
};

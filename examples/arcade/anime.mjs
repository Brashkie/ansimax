/**
 * Anime, in a terminal: drawn with `createStage` in `mode: 'fine'`, where eight
 * pixels share a character and an 80 by 24 window is a picture of 160 by 92.
 *
 * Kaede and everybody else here were made for these scenes. `Kaede` draws her
 * wherever she is needed: change her eyes, her hair or the wind.
 */
import {
  PI, abs, blob, clamp, cos, exp, fbm, floor, glow, hash, max, min, mix, noise, oval, ramp, ribbon, scene,
  sin, smooth,
} from './brush.mjs';

const ease = (t) => 1 - (1 - clamp(t)) ** 3;
const between = (t, from, to) => clamp((t - from) / (to - from));
const sky = (p, colors, power = 1) => {
  for (let y = 0; y < p.height; y++) p.rect(0, y, p.width, 1, ramp(colors, (y / p.height) ** power));
};
const brighter = (c) => {
  const up = (v) => 255 - ((255 - v) ** 1.9 / 255 ** 0.9);
  return (up(c >> 16) << 16) | (up((c >> 8) & 255) << 8) | up(c & 255);
};
/** A line round a shape. */
const outline = (p, flat, color, width = 1, alpha = 1) => {
  for (let i = 0; i < flat.length; i += 2) {
    const j = (i + 2) % flat.length;
    p.polygon(ribbon([[flat[i], flat[i + 1]], [flat[j], flat[j + 1]]], width), color, alpha);
  }
};
const petals = (p, time, count, wind = 14, color = 0xffa8c5) => {
  for (let i = 0; i < count; i++) {
    const near = 0.5 + hash(i, 3) * 0.9;
    const x = (hash(i) * p.width * 1.3 + time * wind * near) % (p.width * 1.2) - p.width * 0.1;
    const y = (hash(i, 9) * p.height * 1.2 + time * 9 * near + sin(time * 2 + i) * 4) % (p.height * 1.15) - 4;
    p.polygon(oval(x, y, 2.1 * near, 0.5 + abs(sin(time * 4 + i * 2)) * near, time * 2 + i), mix(color, 0xffffff, hash(i, 5) * 0.5), 0.95);
  }
};

// ── Kaede ────────────────────────────────────────────────────────────────

const HAIR = { dark: 0x1f1436, base: 0x3b2464, light: 0x6b46a8, tip: 0xff8a3c };
const SKIN = { base: 0xffdcc2, shade: 0xe8a58f, line: 0x5a2a3c };

/**
 * Her head and shoulders, `s` pixels from the middle of the face to its side.
 * `open` is how open her eyes are, `power` how much they shine, and `talk` how
 * open her mouth is.
 */
export const Kaede = (p, cx, cy, s, { time = 0, open = 1, power = 0, talk = 0, wind = 1, look = 0 } = {}) => {
  const at = (x, y) => [cx + x * s, cy + y * s];
  const shape = (points) => blob(points.map(([x, y]) => at(x, y)));
  const flat = (points) => points.flatMap(([x, y]) => at(x, y));
  const sway = (k, by = 1) => sin(time * 2.2 * (0.6 + wind * 0.4) + k) * 0.06 * wind * by;

  // Behind: the hair that is tied, blown to one side.
  for (let i = 0; i < 7; i++) {
    const strand = Array.from({ length: 9 }, (_, k) => {
      const t = k / 8;
      return at(0.55 + t * (1.5 + i * 0.12) * (0.55 + wind * 0.45),
        -1.15 + i * 0.1 + t * t * (1.9 - wind * 0.9 + i * 0.13) + sin(time * 3 - t * 4 + i * 0.6) * 0.16 * t * wind);
    });
    p.polygon(ribbon(strand, (t) => s * (0.34 * sin((0.12 + t * 0.88) * PI) + 0.03)), i % 3 === 1 ? HAIR.base : HAIR.dark);
    p.polygon(ribbon(strand.slice(6), (t) => s * 0.2 * (1 - t)), HAIR.tip, 0.85);
  }
  p.polygon(shape([[-1.12, -0.3], [-1.02, 0.7], [-0.8, 1.5], [0.8, 1.5], [1.02, 0.7], [1.12, -0.3], [0.8, -1.3], [0, -1.62], [-0.8, -1.3]]), HAIR.dark);

  // Shoulders, neck and scarf.
  p.polygon(shape([[-0.5, 1.5], [-1.7, 1.95], [-2.2, 3.4], [2.2, 3.4], [1.7, 1.95], [0.5, 1.5]]), 0x232a4d);
  p.polygon(flat([[-0.34, 0.8], [-0.36, 1.7], [0.36, 1.7], [0.34, 0.8]]), SKIN.shade);
  const tail = Array.from({ length: 10 }, (_, k) => {
    const t = k / 9;
    return at(-0.7 + t * 3.1 * (0.4 + wind * 0.6), 1.75 + t * 0.3 + sin(time * 3.4 - t * 5) * 0.22 * t * wind + t * (1 - wind) * 1.2);
  });
  p.polygon(ribbon(tail, (t) => s * (0.42 - t * 0.12)), 0xa3202f);
  p.polygon(shape([[-0.85, 1.35], [-1.05, 1.75], [-0.5, 2.1], [0.4, 2.12], [1.05, 1.78], [0.85, 1.35], [0, 1.52]]), 0xd8323f);
  p.polygon(ribbon([at(-0.85, 1.62), at(-0.2, 1.86), at(0.5, 1.82), at(0.95, 1.58)], s * 0.07), 0x8f1a2b);

  // Face.
  const face = shape([[-0.9, -0.4], [-0.92, 0.1], [-0.8, 0.52], [-0.42, 0.98], [0, 1.2], [0.42, 0.98], [0.8, 0.52], [0.92, 0.1], [0.9, -0.4], [0.5, -1], [-0.5, -1]]);
  p.polygon(face, SKIN.base);
  outline(p, face, SKIN.line, max(0.5, s * 0.03), 0.55);
  p.polygon(shape([[-0.9, -0.5], [-0.88, -0.02], [-0.45, -0.12], [0, 0.0], [0.45, -0.12], [0.88, -0.02], [0.9, -0.5]]), SKIN.shade, 0.75);
  for (const side of [-1, 1]) p.polygon(oval(...at(side * 0.58, 0.58), s * 0.2, s * 0.08), 0xff8f8f, 0.45);
  p.polygon(flat([[-0.02, 0.5], [0.05, 0.62], [-0.05, 0.63]]), SKIN.shade);
  if (talk > 0.15) p.polygon(oval(...at(0, 0.86), s * 0.13, s * 0.11 * talk), 0x8c2f3c);
  else p.polygon(ribbon([at(-0.13, 0.84), at(0, 0.88), at(0.14, 0.83)], s * 0.045), SKIN.line);

  // Eyes: the white, the iris in three parts, the light in it, and lashes.
  for (const side of [-1, 1]) {
    const eye = (x, y) => at(side * 0.44 + side * x, 0.24 + y);
    const tall = 0.27 * open;
    if (open > 0.12) {
      p.polygon(blob([eye(-0.24, 0.03), eye(-0.12, -tall * 0.9), eye(0.1, -tall), eye(0.29, -tall * 0.35), eye(0.2, tall * 0.75), eye(-0.1, tall * 0.85)]), 0xfffaf2);
      const [ix, iy] = at(side * 0.44 + look * 0.07, 0.24);
      const ry = min(0.27, tall * 1.02) * s;
      p.polygon(oval(ix, iy, s * 0.195, ry), mix(0x6b2a10, 0x7a1408, power));
      p.polygon(oval(ix, iy + ry * 0.12, s * 0.15, ry * 0.82), mix(0xe08a1e, 0xff9d14, power));
      p.polygon(oval(ix, iy + ry * 0.42, s * 0.115, ry * 0.46), mix(0xffd766, 0xffec8a, power));
      p.polygon(oval(ix, iy, s * (0.07 - power * 0.035), ry * 0.42), 0x2a0f12);
      p.polygon(oval(ix - s * 0.07, iy - ry * 0.45, s * 0.06, s * 0.07 * open), 0xffffff);
      p.polygon(oval(ix + s * 0.08, iy + ry * 0.42, s * 0.03, s * 0.035 * open), 0xffffff, 0.9);
    }
    const lid = open > 0.12
      ? [eye(-0.27, -tall * 0.1), eye(-0.13, -tall * 0.98), eye(0.1, -tall * 1.12), eye(0.36, -tall * 0.35)]
      : [eye(-0.26, 0.04), eye(-0.08, 0.13), eye(0.14, 0.12), eye(0.34, 0.0)];
    p.polygon(ribbon(lid, (t) => s * (0.05 + t * 0.075)), 0x22101f);
    if (open > 0.4) p.polygon(ribbon([eye(-0.08, tall * 0.98), eye(0.2, tall * 0.82)], s * 0.03), SKIN.line, 0.8);
    p.polygon(ribbon([eye(-0.24, -0.33 - open * 0.05 + power * 0.07), eye(0.02, -0.42 - open * 0.05), eye(0.3, -0.36 - open * 0.03 - power * 0.05)], (t) => s * (0.07 - t * 0.04)), HAIR.dark);
  }

  // In front: a fringe, two locks, and the light along the top.
  const cap = [[-1.02, -0.1], [-1.12, -0.75], [-0.7, -1.42], [0, -1.6], [0.7, -1.42], [1.12, -0.75], [1.02, -0.1]];
  const fringe = [[0.86, 0.05], [0.74, -0.42], [0.6, 0.16], [0.4, -0.45], [0.2, 0.1], [0.06, -0.46], [-0.2, 0.2], [-0.33, -0.42], [-0.56, 0.14], [-0.7, -0.4], [-0.86, 0.08]];
  p.polygon(flat([...cap, ...fringe.map(([x, y], i) => [x + (i % 2 === 0 ? sway(i, 0.8) : 0), y])]), HAIR.base);
  for (const [x, w] of [[-0.62, 0.05], [-0.15, 0.07], [0.32, 0.05], [0.72, 0.05]]) {
    p.polygon(ribbon([at(x * 0.62, -1.42), at(x * 0.92, -0.95), at(x, -0.42)], (t) => s * w * (0.5 + t)), HAIR.dark, 0.75);
  }
  p.polygon(flat([[-0.86, -0.86], [-0.5, -1.06], [-0.4, -0.93], [-0.2, -1.12], [-0.05, -0.98], [0.15, -1.13], [0.32, -0.96], [0.5, -1.06], [0.86, -0.84], [0.5, -0.88], [0.34, -0.78], [0.14, -0.92], [-0.04, -0.8], [-0.22, -0.92], [-0.42, -0.76], [-0.5, -0.88]]), HAIR.light, 0.9);
  for (const side of [-1, 1]) {
    const lock = [at(side * 0.98, -0.62), at(side * 1.06, 0.1), at(side * 0.96 + sway(side), 0.75), at(side * 0.88 + sway(side, 2.4), 1.35)];
    p.polygon(ribbon(lock, (t) => s * (0.3 - t * 0.27)), HAIR.base);
    p.polygon(ribbon(lock.slice(2), (t) => s * (0.12 - t * 0.1)), HAIR.tip);
  }
  p.polygon(ribbon([at(0.62, -1.42), at(1.0, -1.06)], s * 0.24), 0xd8323f);
  if (power > 0) {
    for (const side of [-1, 1]) {
      const [x, y] = at(side * 0.44, 0.24);
      glow(p, x, y, s * 0.8, 0xff9a2a, power * 0.28);
      p.polygon(ribbon(Array.from({ length: 6 }, (_, k) => [x + k * s * 0.3, y - (k ** 1.6) * s * 0.05 + sin(time * 9 + k) * s * 0.03]), (t) => s * 0.1 * (1 - t)), 0xffe08a, power * 0.75);
    }
  }
};

// ── awakening ────────────────────────────────────────────────────────────

/** Her eyes are shut. Then they are not. */
export const awakening = (mode = 'fine') => scene({
  title: 'awakening', mode, columns: mode === 'fine' ? 112 : 124, rows: mode === 'fine' ? 34 : 38,
  draw(p, time) {
    const t = time % 9;
    const { width: w, height: h } = p;
    const wakes = between(t, 2.6, 2.95);
    const fades = between(t, 7.8, 8.8);
    const power = wakes * (1 - fades);
    // Letters are mostly gaps: behind them, night.
    if (mode === 'ascii') p.clear();
    else sky(p, [mix(0x0b0a1e, 0x2a0b3a, power), mix(0x1a1838, 0x8a1f4f, power), mix(0x2a2550, 0xff7a3c, power)]);
    const [cx, cy] = [w / 2 + (power > 0 ? sin(time * 50) * power * 0.7 * (1 - between(t, 3, 4)) : 0), h * 0.5];
    if (power > 0) {
      // Lines that run out from behind her, and what rises around her.
      for (let i = 0; i < 46; i++) {
        const a = hash(i, floor(time * 12)) * PI * 2;
        const from = 52 + hash(i, 5) * 30;
        p.polygon(ribbon([[cx + cos(a) * from, cy + sin(a) * from], [cx + cos(a) * 140, cy + sin(a) * 140]], (k) => k * 3.4), 0xffe3a8, power * 0.42);
      }
      for (let ring = 0; ring < 3; ring++) {
        const grown = ease(between(t, 2.7, 3.9));
        const tall = (62 - ring * 9) * grown;
        // Tongues side by side, each leaning and stretching by itself.
        for (let k = 0; k < 13; k++) {
          const u = (k + 0.5) / 13;
          const x = cx + (u - 0.5) * w * (1.02 - ring * 0.16);
          const up = (tall * 0.5 + 20) * sin(u * PI) ** 0.4 + noise(k * 3.1 + ring * 9, time * 4) * 38 * grown;
          const tongue = Array.from({ length: 8 }, (_, i) => [x + sin(time * 7 - i * 0.9 + k * 2) * i * 0.85, h + 4 - (i / 7) * up]);
          p.polygon(ribbon(tongue, (q) => (24 - ring * 4) * (1 - q) ** 0.8 * (0.75 + q * 0.6)), [0xa81e5c, 0xf0522e, 0xffb84a][ring], power * 0.62);
        }
      }
    }
    Kaede(p, cx, cy, h * 0.27, { time, open: t < 2.6 ? 0 : wakes * (1 - fades), power, wind: 0.35 + power * 1.1 });
    for (let i = 0; i < 26; i++) {
      const y = h - ((time * (14 + hash(i) * 30) + hash(i, 2) * h) % (h * 1.1));
      p.disc(hash(i, 7) * w + sin(time * 2 + i) * 3, y, 0.5 + hash(i, 4) * 0.8, 0xffd98a, (0.15 + power * 0.85) * (y / h));
    }
    if (mode === 'ascii') {
      for (let i = 0; i < p.data.length; i++) p.data[i] = brighter(p.data[i]);
    }
    if (t > 2.6) p.rect(0, 0, w, h, 0xffffff, (1 - between(t, 2.75, 3.25)) * 0.95);
  },
});

// ── duel ─────────────────────────────────────────────────────────────────

/** Somebody with a sword, all in one colour. `x` is where the feet are. */
const swordsman = (p, x, y, s, color, { way = 1, time = 0, drawn = 0, lean = 0, hat = false, scarf = 0 }) => {
  const at = (u, v) => [x + (u + lean * -v * 0.45) * s * way, y + v * s];
  const poly = (points) => p.polygon(points.flatMap(([u, v]) => at(u, v)), color);
  // The wind blows one way whichever way they face.
  const flying = (u, v, long, wide, tint, k) => {
    const [fx, fy] = at(u, v);
    const line = Array.from({ length: 10 }, (_, i) => {
      const t = i / 9;
      return [fx + t * long * s, fy + sin(time * 5 - t * 5 + k) * t * s * 0.17 - t * s * 0.12];
    });
    p.polygon(ribbon(line, (t) => wide * s * (1 - t * 0.7)), tint);
  };
  if (scarf) flying(0, -1.52, 1.5, 0.2, scarf, 0);
  if (scarf) flying(0, -1.46, 1.15, 0.15, scarf, 1.4);
  if (!hat) flying(-0.05, -1.86, 0.85, 0.2, color, 2);
  poly([[-0.12, -0.9], [-0.5, -0.45], [-0.62, -0.02], [-0.38, 0], [-0.2, -0.42], [0.08, -0.68]]);
  poly([[-0.1, -0.9], [0.22, -0.5], [0.26, 0], [0.52, 0], [0.5, -0.5], [0.2, -0.95]]);
  // The coat, open at the back and moving.
  const flap = sin(time * 4) * 0.09;
  poly([[-0.24, -1.5], [0.2, -1.5], [0.27, -0.95], [0.34, -0.5], [-0.15, -0.62], [-0.62 - flap, -0.42 + flap], [-0.3, -1]]);
  p.polygon(oval(...at(0.03, -1.72), s * 0.17, s * 0.2), color);
  if (hat) poly([[-0.52, -1.72], [0.03, -2.08], [0.58, -1.72], [0.3, -1.66], [-0.25, -1.66]]);
  else poly([[-0.2, -1.65], [-0.18, -1.98], [0.1, -1.98], [0.26, -1.72], [0.12, -1.78], [0, -1.62]]);
  const hand = [0.42 + drawn * 0.3, -1.1 - drawn * 0.12];
  p.polygon(ribbon([at(0.05, -1.4), at(0.22, -1.08), at(...hand)], s * 0.13), color);
  p.polygon(ribbon([at(-0.12, -1.38), at(0.1, -1.02), at(...hand)], s * 0.12), color);
  if (drawn > 0) p.polygon(ribbon([at(...hand), at(1.1, -1.3), at(1.95, -1.62)], (t) => s * (0.07 - t * 0.05)), 0xf4f7ff);
  else p.polygon(ribbon([at(0.5, -1.18), at(0, -0.94), at(-0.95, -0.62)], s * 0.065), color);
};

/** Two of them under a red moon, and one move. */
export const duel = (mode = 'fine') => scene({
  title: 'duel', mode, columns: 112, rows: 34,
  draw(p, time) {
    const t = time % 9;
    const { width: w, height: h } = p;
    const ground = h * 0.86;
    const dash = ease(between(t, 3.2, 3.42));
    const strike = t > 3.3 && t < 3.95;
    const after = between(t, 3.95, 4.4);
    const paint = () => {
      sky(p, [0x120a2a, 0x3a1140, 0x9c2743, 0xff8248], 1.25);
      const [mx, my] = [w * 0.5, h * 0.42];
      glow(p, mx, my, h * 0.62, 0xff5a3c, 0.55);
      p.disc(mx, my, h * 0.33, 0xffd9a0);
      p.disc(mx, my, h * 0.31, 0xffb066);
      for (const [x, y, r] of [[-9, -7, 5], [8, 4, 7], [-4, 11, 4], [12, -12, 3]]) p.disc(mx + x, my + y, r, 0xf08a4a, 0.4);
      for (let i = 0; i < 6; i++) {
        const x = ((hash(i) * w * 1.4 + time * (2 + i)) % (w * 1.4)) - w * 0.2;
        p.polygon(oval(x, h * (0.3 + i * 0.075), 26 + i * 5, 1.7), i % 2 ? 0x5a1a44 : 0x8a2a4a, 0.7);
      }
      // Hills, and a gate on one of them.
      p.polygon([[0, h], ...Array.from({ length: 21 }, (_, i) => [(i / 20) * w, ground - 5 - fbm(i * 0.35, 4) * 19]), [w, h]].flat(), 0x4a1838);
      const [gx, gy] = [w * 0.84, ground - 12];
      for (const [x, y, wide, tall] of [[-9, -17, 1.8, 22], [7, -17, 1.8, 22], [-13, -20, 26, 2.2], [-10, -14, 20, 1.6]]) p.rect(gx + x, gy + y, wide, tall, 0x2a0e2a);
      p.rect(0, ground, w, h, 0x12081a);
    };
    if (strike) {
      // Everything stops, and there is only ink and paper.
      p.clear(0xf7f2ee);
      p.disc(w * 0.5, h * 0.42, h * 0.33, 0xffb3a8);
      p.rect(0, ground, w, h, 0x0d0714);
    } else paint();
    const black = 0x0d0714;
    const hx = w * (0.24 + dash * 0.56);
    const lean = strike ? 0.85 : 0.12 + dash * 0.25;
    swordsman(p, hx, ground + 1, h * 0.245, black, { time, drawn: dash > 0 && t < 7.6 ? 1 : 0, lean, scarf: 0xd8323f });
    swordsman(p, w * 0.6, ground + 1, h * 0.25, black, { way: -1, time: time * 0.8, drawn: t < 5.6 ? 1 : 0, hat: true, lean: after * 0.14 });
    for (let i = 0; i < w * 0.9; i++) {
      const x = i * 1.12;
      const tall = 3 + hash(i) * 6;
      const bend = 1.5 + sin(time * 3 + x * 0.09) * 2 + (strike ? 4 : 0);
      p.polygon([x, h, x + 1.6, h, x + bend + 0.8, ground + 2 - tall], i % 3 ? 0x12081a : 0x2a1030);
    }
    petals(p, time * (strike ? 0.2 : 1), 34, 20);

    if (strike) {
      // Once, and not again: a screen that flickers is dangerous to some people.
      if (t > 3.6) for (let i = 0; i < p.data.length; i++) p.data[i] = 0xffffff - p.data[i];
      const reach = ease(between(t, 3.34, 3.5));
      const thin = 1 - between(t, 3.5, 3.95);
      p.polygon(ribbon([[w * 0.02, h * 0.74], [w * (0.02 + 0.5 * reach), h * (0.74 - 0.22 * reach)], [w * (0.02 + reach), h * (0.74 - 0.5 * reach)]], (k) => 5.5 * sin((0.03 + k * 0.94) * PI) * thin + 0.6), 0xff2f4f);
    }
    if (t >= 3.95 && t < 5.4) {
      // What was cut catches up: petals, thrown out of the line.
      const k = t - 3.95;
      for (let i = 0; i < 90; i++) {
        const a = hash(i) * PI * 2;
        const far = ease(k * 0.9) * (12 + hash(i, 1) * 62);
        p.polygon(oval(w * 0.58 + cos(a) * far, h * 0.52 + sin(a) * far * 0.7 + k * k * 9, 1.9, 0.9, a + time * 6), i % 4 ? 0xff5f86 : 0xffd0dd, 1 - k / 1.45);
      }
      p.polygon(ribbon([[0, h * 0.75], [w, h * 0.23]], 1.8 * (1 - k / 1.45)), 0xffffff, 1 - k / 1.45);
    }
    if (t > 8.5) p.rect(0, 0, w, h, 0x0a0612, between(t, 8.5, 9));
    if (t < 0.5) p.rect(0, 0, w, h, 0x0a0612, 1 - t * 2);
  },
});

// ── the last train ───────────────────────────────────────────────────────

/** Clouds the size of cities, a hill, two friends, and a train far below. */
export const summer = () => scene({
  title: 'summer', mode: 'fine', columns: 112, rows: 34,
  draw(p, time) {
    const { width: w, height: h } = p;
    sky(p, [0x1f3f9c, 0x3f7fd8, 0x8fc6f0, 0xffdcb0, 0xffa878], 1.15);
    glow(p, w * 0.2, h * 0.66, 60, 0xfff0c0, 0.8);
    p.disc(w * 0.2, h * 0.66, 7, 0xfffbe6);
    // Each cloud is a heap of discs: shadow first, then body, then light.
    for (const [x0, y0, size, pace, seed] of [[0.74, 0.62, 1.5, 0.9, 3], [0.3, 0.44, 0.75, 1.6, 8], [1.1, 0.4, 0.9, 1.3, 5], [0.05, 0.3, 0.45, 2.1, 11]]) {
      const cx = ((x0 * w + time * pace + 60) % (w * 1.5)) - 40;
      const puffs = Array.from({ length: 24 }, (_, i) => {
        const a = (hash(i, seed) - 0.5) * 2;
        const up = hash(i, seed + 1) * (1 - a * a);
        return [cx + a * 34 * size, y0 * h - up * 27 * size, (4.5 + hash(i, seed + 2) * 5.5) * size];
      });
      for (const [x, y, r] of puffs) p.disc(x + 1, y + 2.5 * size, r, 0x8fa4d8);
      for (const [x, y, r] of puffs) p.disc(x, y, r * 0.95, 0xe9e6f4);
      for (const [x, y, r] of puffs) p.disc(x - r * 0.22, y - r * 0.25, r * 0.66, 0xffffff);
    }
    // The town and the sea under it.
    const shore = h * 0.7;
    p.rect(0, shore, w, h, 0x4f8fc8);
    for (let i = 0; i < 60; i++) p.rect(hash(i) * w + sin(time + i) * 2, shore + 1 + hash(i, 2) * h * 0.16, 2 + hash(i, 3) * 6, 0.9, 0xffe6bc, 0.35 + 0.3 * sin(time * 3 + i));
    p.polygon([[0, h], ...Array.from({ length: 25 }, (_, i) => [(i / 24) * w, shore + 1 - fbm(i * 0.3, 7) * 13 * clamp(i / 8 - 0.7)]), [w, h]].flat(), 0x5f8fae);
    p.polygon([[0, h], ...Array.from({ length: 25 }, (_, i) => [(i / 24) * w, h * 0.8 - fbm(i * 0.4, 2) * 8]), [w, h]].flat(), 0x3f8a68);
    for (let i = 0; i < 26; i++) {
      const x = w * 0.3 + i * 4.4;
      const y = h * 0.775 - hash(i, 6) * 3;
      p.rect(x, y, 4, 3.4, i % 3 ? 0xf2e2cf : 0xe5c7a8);
      p.polygon([x - 0.8, y, x + 2, y - 2.4, x + 4.8, y], [0xc75b48, 0x6a7fa8, 0xa84a54][i % 3]);
    }
    const rail = h * 0.845;
    p.rect(0, rail + 4.4, w, 1, 0x5a5f78);
    const head = ((time * 26) % (w * 2.1)) - w * 0.55;
    for (let car = 0; car < 4; car++) {
      const x = head - car * 20;
      p.rect(x, rail - 1.5, 19, 5.6, 0xf6f4ee);
      p.rect(x, rail + 1.9, 19, 1.2, 0xe0503f);
      for (let k = 0; k < 4; k++) p.rect(x + 1.6 + k * 4.4, rail - 0.5, 2.9, 1.9, 0xffd98a);
    }
    // The hill, the wires, and the two of them.
    const hill = (x) => h * 0.99 - 18 * exp(-(((x - w * 0.3) / (w * 0.27)) ** 2)) - 2;
    p.polygon([[0, h], ...Array.from({ length: 41 }, (_, i) => [(i / 40) * w, hill((i / 40) * w)]), [w, h]].flat(), 0x1f5a4a);
    const [px, py] = [w * 0.86, h * 0.14];
    p.rect(px, py, 2, h, 0x2b2f4a);
    for (const y of [3, 9]) p.rect(px - 7, py + y, 16, 1.4, 0x2b2f4a);
    for (const y of [3, 9]) {
      for (const x of [-7, 8]) {
        p.polygon(ribbon(Array.from({ length: 13 }, (_, i) => [px + x - (i / 12) * w, py + y + sin((i / 12) * PI) * 9 - i * 0.5]), 0.6), 0x2b2f4a, 0.75);
        p.polygon(ribbon([[px + x, py + y], [w + 4, py + y + 3]], 0.6), 0x2b2f4a, 0.75);
      }
    }
    const friend = (x, s, hair, top, low, long) => {
      const y = hill(x) + 1;
      p.polygon([x - 0.2 * s, y, x - 0.22 * s, y - 0.9 * s, x + 0.22 * s, y - 0.9 * s, x + 0.2 * s, y], low);
      p.polygon(blob([[x - 0.3 * s, y - 0.75 * s], [x - 0.27 * s, y - 1.5 * s], [x, y - 1.62 * s], [x + 0.27 * s, y - 1.5 * s], [x + 0.3 * s, y - 0.75 * s]]), top);
      for (let i = 0; i < long; i++) {
        const strand = Array.from({ length: 7 }, (_, k) => [x + (k / 6) * s * 0.9, y - (1.95 - i * 0.1) * s + (k / 6) ** 1.5 * s * 0.5 + sin(time * 3 - k * 0.7 + i) * 0.5 * (k / 3)]);
        p.polygon(ribbon(strand, (k) => s * 0.17 * (1 - k * 0.8)), hair);
      }
      p.disc(x, y - 1.85 * s, 0.31 * s, hair);
    };
    friend(w * 0.265, 9.2, HAIR.dark, 0xf6f4fb, 0x39457a, 6);
    friend(w * 0.345, 10, 0x4a2f2a, 0xf6f4fb, 0x2c3150, 0);
    const scarf = Array.from({ length: 8 }, (_, k) => [w * 0.268 + k * 1.9, hill(w * 0.265) - 13.4 + sin(time * 4 - k * 0.8) * k * 0.22]);
    p.polygon(ribbon(scarf, (k) => 2.3 - k * 1.2), 0xd8323f);
    for (let i = 0; i < w * 0.7; i++) {
      const x = i * 1.45;
      p.polygon([x, hill(x) + 2, x + 1.3, hill(x) + 2, x + 1.4 + sin(time * 3 + x * 0.12) * 1.3, hill(x) - 2.4 - hash(i) * 2.4], i % 3 ? 0x2a7058 : 0x3c8a66);
    }
    petals(p, time, 12, 16, 0xfff3c8);
  },
});

// ── spell ────────────────────────────────────────────────────────────────

/** A circle that turns, letters nobody can read, and what comes out of it. */
export const spell = () => scene({
  title: 'spell', mode: 'fine', columns: 112, rows: 34,
  draw(p, time) {
    const t = time % 8;
    const { width: w, height: h } = p;
    const [cx, cy] = [w / 2, h * 0.84];
    const grown = ease(between(t, 0.2, 1.8)) * (1 - between(t, 7.3, 7.9));
    const beam = ease(between(t, 3.6, 4)) * (1 - between(t, 6.8, 7.4));
    sky(p, [0x050818, mix(0x0a1030, 0x12305c, beam), mix(0x101a44, 0x1f6a8c, beam)]);
    for (let i = 0; i < 70; i++) p.set(hash(i) * w, hash(i, 2) * h * 0.7, 0xbfd8ff, 0.25 + 0.4 * sin(time * 2 + i) ** 2);
    // Pillars of a ruin, lit from the middle.
    for (const [x, wide, top] of [[0.04, 13, 0.1], [0.17, 9, 0.32], [0.77, 9, 0.24], [0.9, 14, 0.05]]) {
      p.rect(x * w, top * h, wide, h, 0x0b1026);
      p.rect(x < 0.5 ? x * w + wide - 2 : x * w, top * h, 2, h, mix(0x18224a, 0x5fd8ff, grown * 0.35 + beam * 0.5));
    }
    p.rect(0, cy - 5, w, h, 0x080c1e);
    // Flat on the ground, so everything round is an ellipse.
    const flat = 0.24;
    const around = (r, a) => [cx + cos(a) * r, cy + sin(a) * r * flat];
    const ring = (r, wide, color, alpha = 1) => p.polygon(ribbon(Array.from({ length: 61 }, (_, i) => around(r, (i / 60) * PI * 2)), wide), color, alpha);
    glow(p, cx, cy, 70 * grown + 1, 0x3fb8ff, 0.35 + beam * 0.4);
    const R = 62 * grown;
    ring(R, 1.4, 0x9ff0ff);
    ring(R * 0.84, 0.9, 0x5fd8ff);
    ring(R * 0.5, 1.1, 0x9ff0ff);
    for (const [points, r, spin] of [[3, 0.84, 0.5], [3, 0.84, 0.5 + PI], [4, 0.5, -0.8]]) {
      const corners = Array.from({ length: points + 1 }, (_, i) => around(R * r, (i / points) * PI * 2 + (points === 3 && spin > 3 ? PI / 3 + time * 0.5 : time * spin)));
      for (let i = 0; i < points; i++) p.polygon(ribbon([corners[i], corners[i + 1]], 0.9), 0x7fe8ff, 0.9);
    }
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * PI * 2 - time * 0.4;
      const [x, y] = around(R * 0.92, a);
      for (let k = 0; k < 5; k++) if (hash(i, k) > 0.4) p.set(x + (k % 2) * 1.2 - 0.6, y + (k >> 1) - 1, 0xe8fdff, grown);
    }
    if (beam > 0) {
      for (const [wide, color, alpha] of [[34, 0x2f9fe8, 0.35], [22, 0x6fdcff, 0.5], [11, 0xffffff, 0.9]]) {
        const half = (wide * beam * (1 + sin(time * 30) * 0.06)) / 2;
        p.polygon([cx - half, cy, cx - half * 0.8, 0, cx + half * 0.8, 0, cx + half, cy], color, alpha);
      }
      for (let i = 0; i < 3; i++) {
        const up = (time * 1.4 + i / 3) % 1;
        p.polygon(ribbon(Array.from({ length: 31 }, (_, k) => [cx + cos((k / 30) * PI * 2) * (18 + up * 26), cy - up * h * 0.8 + sin((k / 30) * PI * 2) * 5]), 1.2), 0xbff6ff, beam * (1 - up));
      }
    }
    // She stands in it with her back to us, coat and hair lifted.
    const lift = 0.35 + beam * 0.65;
    const s = h * 0.27;
    const at = (u, v) => [cx + u * s, cy + 4 + v * s];
    const dark = mix(0x0c1024, 0x14284c, beam);
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) / 4;
      const strand = Array.from({ length: 8 }, (_, k) => at(u * (0.12 + (k / 7) * (0.35 + lift * 0.5)), -1.75 + (k / 7) * (0.75 - lift * 1.2) + sin(time * 5 - k * 0.6 + i) * 0.05 * k * 0.3));
      p.polygon(ribbon(strand, (k) => s * 0.17 * (1 - k * 0.8)), i % 2 ? HAIR.base : HAIR.dark);
    }
    p.polygon(blob([at(-0.24, -1.42), at(-0.34, -0.8), at(-0.75 - lift * 0.3 + sin(time * 6) * 0.05, 0.02 - lift * 0.18), at(0, -0.08), at(0.75 + lift * 0.3 + sin(time * 6 + 1) * 0.05, 0.02 - lift * 0.18), at(0.34, -0.8), at(0.24, -1.42)]), dark);
    p.polygon(oval(...at(0, -1.68), s * 0.21, s * 0.25), HAIR.dark);
    const raised = ease(between(t, 2.4, 3.4)) * (1 - between(t, 6.9, 7.4));
    for (const side of [-1, 1]) {
      const hand = at(side * (0.5 + raised * 0.28), -0.75 - raised * 0.95);
      p.polygon(ribbon([at(side * 0.2, -1.34), at(side * 0.46, -1.0 - raised * 0.2), hand], s * 0.13), dark);
      if (raised > 0.5) glow(p, ...hand, 7, 0xbff6ff, raised);
    }
    p.polygon(ribbon([at(-0.2, -1.42), at(0, -1.36), at(0.2, -1.42)], s * 0.13), 0xd8323f);
    for (let i = 0; i < 60; i++) {
      const up = (time * (0.25 + hash(i) * 0.5) + hash(i, 1)) % 1;
      const [x] = around(R * hash(i, 3), hash(i, 4) * PI * 2 + time);
      p.disc(x, cy - up * h * 0.95, 0.5 + hash(i, 6) * 0.6, 0xc8f8ff, grown * (1 - up));
    }
    if (t > 3.55 && t < 4) p.rect(0, 0, w, h, 0xe8fcff, smooth(1 - abs(t - 3.68) / 0.32));
  },
});

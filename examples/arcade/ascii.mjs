/**
 * Letters that move: solids, a face and a fight, drawn with nothing but the
 * characters of a keyboard, or with dots.
 *
 * `mode: 'ascii'` picks, for each cell, the letter whose ink falls where the
 * light is. `mode: 'braille'` lights up to eight dots in it.
 */
import { awakening, duel } from './anime.mjs';
import { PI, clamp, cos, hash, max, mix, ramp, scene, sin, sqrt } from './brush.mjs';

/** A ring with a wave running round it, turning, lit from above. */
export const ring = () => {
  let depth = new Float32Array(0);
  return scene({
    title: 'ring', mode: 'ascii', columns: 96, rows: 30,
    draw(p, time) {
      const { width: w, height: h } = p;
      if (depth.length !== w * h) depth = new Float32Array(w * h);
      depth.fill(0);
      p.clear();
      const [sa, ca, sb, cb] = [sin(time * 0.9), cos(time * 0.9), sin(time * 0.5), cos(time * 0.5)];
      for (let u = 0; u < PI * 2; u += 0.022) {
        const thick = 0.78 + sin(u * 5 + time * 3) * 0.14;
        const [su, cu] = [sin(u), cos(u)];
        for (let v = 0; v < PI * 2; v += 0.05) {
          const [sv, cv] = [sin(v), cos(v)];
          const r = 1.85 + thick * cv;
          const turn = ([x, y, z]) => {
            const [y1, z1] = [y * ca - z * sa, y * sa + z * ca];
            return [x * cb - y1 * sb, x * sb + y1 * cb, z1];
          };
          const [x, y, z] = turn([r * cu, thick * sv, r * su]);
          const [nx, ny, nz] = turn([cv * cu, sv, cv * su]);
          const near = 1 / (z + 6);
          const px = Math.floor(w / 2 + x * near * h * 1.05);
          const py = Math.floor(h / 2 - y * near * h * 1.05);
          if (px < 0 || py < 0 || px >= w || py >= h || depth[py * w + px] >= near) continue;
          depth[py * w + px] = near;
          const light = clamp((nx * 0.3 + ny * 0.75 - nz * 0.6) / sqrt(0.3 ** 2 + 0.75 ** 2 + 0.6 ** 2));
          p.set(px, py, mix(0x000000, mix(ramp([0xff5fa8, 0xb98cff, 0x5fd8ff, 0x6dffb0, 0xffd75f, 0xff5fa8], u / (PI * 2)), 0xffffff, light ** 8), 0.1 + light * 0.9));
        }
      }
    },
  });
};

/** The awakening, in letters. */
export const inked = () => ({ ...awakening('ascii'), title: 'inked' });
/** The duel, in dots. */
export const dotted = () => ({ ...duel('braille'), title: 'dotted' });

/** A tunnel of rain made of letters. */
export const downpour = () => scene({
  title: 'downpour', mode: 'ascii', columns: 96, rows: 30,
  draw(p, time) {
    const { width: w, height: h } = p;
    for (let i = 0; i < p.data.length; i++) p.data[i] = mix(p.data[i], 0x000000, 0.16);
    for (let x = 0; x < w; x += 2) {
      const speed = 22 + hash(x, 1) * 46;
      const y = (time * speed + hash(x, 2) * h * 3) % (h * 1.7);
      for (let k = 0; k < 4; k++) p.set(x + (hash(x, Math.floor(y) + k) > 0.5 ? 1 : 0), y - k, k === 0 ? 0xe8ffe8 : 0x3dff7a);
      for (let k = 0; k < 3; k++) {
        const at = hash(x + k * 7, Math.floor(time * 9)) * h;
        if (hash(x, k + 40) > 0.8) p.set(x, at, 0x1fbf55, max(0, 0.7 - k * 0.2));
      }
    }
  },
});

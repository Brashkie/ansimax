/**
 * A terminal small enough to read, for checking what bytes actually do.
 *
 * It knows the sequences the renderer emits and throws on any other, so a new
 * one cannot slip through unmodelled. Its answers were checked against
 * xterm.js on the same streams when it was written.
 */
import { charWidth, graphemes } from '../../utils/helpers.js';

interface Cell { ch: string; style: string }

export const createTerminal = (width: number, height: number, junk = ' ') => {
  const blank = (): Cell => ({ ch: ' ', style: '' });
  const grid: Cell[][] = Array.from({ length: height }, () => (
    Array.from({ length: width }, () => ({ ch: junk, style: '' }))
  ));
  let x = 0;
  let y = 0;
  let sgr = new Map<string, string>();
  let link = '';
  let top = 0;
  let bottom = height - 1;

  const GROUPS: Record<string, string> = {
    1: 'bold', 2: 'dim', 3: 'italic', 4: 'under', 21: 'under', 5: 'blink', 7: 'inverse',
    8: 'hidden', 9: 'strike', 53: 'over',
  };
  const OFF: Record<string, string[]> = {
    22: ['bold', 'dim'], 23: ['italic'], 24: ['under'], 25: ['blink'], 27: ['inverse'],
    28: ['hidden'], 29: ['strike'], 55: ['over'], 39: ['fg'], 49: ['bg'], 59: ['ul'],
  };
  const colours = (body: string): void => {
    const p = body.split(';');
    for (let i = 0; i < p.length; i++) {
      const code = p[i] === '' ? '0' : p[i] as string;
      const n = Number.parseInt(code, 10);
      if (n === 0) sgr = new Map();
      else if (OFF[n] !== undefined) for (const g of OFF[n] as string[]) sgr.delete(g);
      else if (n === 38 || n === 48 || n === 58) {
        const take = p[i + 1] === '5' ? 3 : 5;
        sgr.set(n === 38 ? 'fg' : n === 48 ? 'bg' : 'ul', p.slice(i, i + take).join(';'));
        i += take - 1;
      } else if (GROUPS[n] !== undefined) sgr.set(GROUPS[n] as string, code);
      else if ((n >= 30 && n < 38) || (n >= 90 && n < 98)) sgr.set('fg', code);
      else if ((n >= 40 && n < 48) || (n >= 100 && n < 108)) sgr.set('bg', code);
      else throw new Error(`unmodelled SGR ${code}`);
    }
  };
  const style = (ch: string): string => {
    const seen = [...sgr].filter(([k]) => (
      // Ink on a blank cannot be seen, so two blanks that differ in it agree.
      ch !== ' ' || ['bg', 'under', 'inverse', 'strike', 'over'].includes(k)
      || (k === 'fg' && sgr.has('inverse')) || (k === 'ul' && sgr.has('under'))
    ));
    return `${seen.sort().map(([k, v]) => `${k}=${v}`).join(',')}${link}`;
  };
  const put = (ch: string, w: number): void => {
    const row = grid[y] as Cell[];
    if (w === 0 || x + w > width) return;
    if ((row[x] as Cell).ch === '' && x > 0) row[x - 1] = blank();
    if (x + w < width && (row[x + w] as Cell).ch === '') row[x + w] = blank();
    row[x] = { ch, style: style(ch) };
    if (w === 2) row[x + 1] = { ch: '', style: '' };
    x += w;
  };

  const write = (text: string): void => {
    let i = 0;
    while (i < text.length) {
      const rest = text.slice(i);
      const csi = /^\x1b\[(\??)([0-9;:]*)([A-Za-z])/.exec(rest);
      const osc = /^\x1b\]8;([^\x07\x1b]*)(?:\x07|\x1b\\)/.exec(rest);
      if (csi !== null) {
        i += csi[0].length;
        const args = (csi[2] as string).split(';').map((v) => Number.parseInt(v, 10));
        const n = Number.isNaN(args[0] as number) ? 1 : args[0] as number;
        if (csi[1] === '?') continue;
        if (csi[3] === 'm') colours(csi[2] as string);
        else if (csi[3] === 'H') {
          y = n - 1;
          x = (args[1] ?? 1) - 1;
        } else if (csi[3] === 'G') x = n - 1;
        else if (csi[3] === 'C') x += n;
        else if (csi[3] === 'X') {
          for (let k = x; k < Math.min(width, x + n); k++) (grid[y] as Cell[])[k] = { ch: ' ', style: style(' ') };
        } else if (csi[3] === 'J') {
          for (const row of grid) row.fill(blank());
        } else if (csi[3] === 'r') {
          top = csi[2] === '' ? 0 : n - 1;
          bottom = csi[2] === '' ? height - 1 : (args[1] as number) - 1;
        } else if (csi[3] === 'S' || csi[3] === 'T') {
          for (let k = 0; k < n; k++) {
            const fresh = Array.from({ length: width }, blank);
            if (csi[3] === 'S') {
              grid.splice(top, 1);
              grid.splice(bottom, 0, fresh);
            } else {
              grid.splice(bottom, 1);
              grid.splice(top, 0, fresh);
            }
          }
        } else throw new Error(`unmodelled sequence ${JSON.stringify(csi[0])}`);
      } else if (osc !== null) {
        i += osc[0].length;
        link = osc[1] === ';' ? '' : `link=${osc[1]}`;
      } else if (rest.startsWith('\x1b')) {
        throw new Error(`unmodelled sequence ${JSON.stringify(rest.slice(0, 12))}`);
      } else {
        const end = rest.indexOf('\x1b');
        const run = end < 0 ? rest : rest.slice(0, end);
        for (const g of graphemes(run)) put(g, charWidth(g));
        i += run.length;
      }
    }
  };

  return {
    write,
    /** Every cell and how it looks, one string per row. */
    cells: () => grid.map((row) => row.map((c) => `${c.ch}⟨${c.style}⟩`).join('')),
    text: () => grid.map((row) => row.map((c) => c.ch).join('').trimEnd()),
  };
};

/** A generator of numbers that is the same every run. */
export const seeded = (seed: number) => {
  let s = seed;
  return (n: number): number => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return (s >> 8) % n;
  };
};

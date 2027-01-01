/**
 * A terminal as a command sees it: text runs on to the next row when a line is
 * full, and the screen scrolls when the last one is.
 *
 * `terminal.ts` is for the renderer, which never lets that happen. This one is
 * for what writes over itself without owning the screen. It throws on a sequence
 * it does not know, and its answers were checked against xterm.js.
 */
import { charWidth, graphemes } from '../../utils/helpers.js';

export const createCooked = (width: number, height: number) => {
  const blank = (): string[] => new Array<string>(width).fill(' ');
  let grid = Array.from({ length: height }, blank);
  const gone: string[] = [];
  let [x, y] = [0, 0];
  /** The last cell of the row is written, and the next character goes below. */
  let full = false;
  let saved: [number, number, boolean] = [0, 0, false];

  const down = (): void => {
    if (y < height - 1) y++;
    else {
      gone.push((grid[0] as string[]).join('').trimEnd());
      grid = [...grid.slice(1), blank()];
    }
  };
  const put = (char: string): void => {
    const w = charWidth([...char][0] as string);
    if (w === 0) return;
    if (full || x + w > width) {
      down();
      x = 0;
      full = false;
    }
    (grid[y] as string[]).splice(x, w, char, ...(w === 2 ? [''] : []));
    x += w;
    if (x >= width) {
      x = width - 1;
      full = true;
    }
  };
  const write = (text: string): void => {
    for (let rest = text; rest !== '';) {
      const [token, params, kind] = /^\x1b\[([\d;?]*)([A-Za-z])|^\x1b[78D]/.exec(rest) ?? [''];
      if (token === '') {
        if (rest.startsWith('\x1b')) throw new Error(`unmodelled sequence ${JSON.stringify(rest.slice(0, 12))}`);
        const run = /^[^\x1b\r\n]+/.exec(rest)?.[0];
        if (run !== undefined) for (const char of graphemes(run)) put(char);
        else {
          if (rest.startsWith('\n')) down();
          x = 0;
          full = false;
        }
        rest = rest.slice(run?.length ?? 1);
        continue;
      }
      rest = rest.slice(token.length);
      const n = Number.parseInt(params ?? '', 10) || 0;
      if (token === '\x1b7') saved = [x, y, full];
      else if (token === '\x1b8') [x, y, full] = saved;
      else if (token === '\x1bD') down();
      else if (kind === 'A') [y, full] = [Math.max(0, y - (n || 1)), false];
      else if (kind === 'K') (grid[y] as string[]).fill(' ', n === 2 ? 0 : x);
      else if (kind === 'J') {
        (grid[y] as string[]).fill(' ', x);
        for (let row = y + 1; row < height; row++) grid[row] = blank();
      } else if (kind !== 'm' && params !== '?25') throw new Error(`unmodelled sequence ${JSON.stringify(token)}`);
    }
  };
  const seen = (): string[] => grid.map((row) => row.join('').trimEnd());
  return {
    write,
    /** The screen, without the empty rows at the end. */
    text: (): string[] => {
      const rows = seen();
      while (rows.length > 0 && rows.at(-1) === '') rows.pop();
      return rows;
    },
    screen: seen,
    /** What has scrolled off the top. */
    gone: (): string[] => gone,
    cursor: (): [number, number] => [x, y],
  };
};

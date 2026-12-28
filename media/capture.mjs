/**
 * The pictures and films of the README, taken from `examples/gallery` and
 * `examples/arcade`.
 *
 *   npm run build && node media/capture.mjs [scene…]
 *
 * Frames come out of the library as SVG (`pilot.svg()`), Chrome turns them into
 * pixels and ffmpeg puts them together. `CHROME` says where Chrome is, and
 * `FONT` names a folder with the `@fontsource/jetbrains-mono` files, so that the
 * letters are the same whoever takes them.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createPilot } from 'ansimax';
import * as arcade from '../examples/arcade/scenes.mjs';
import * as gallery from '../examples/gallery/scenes.mjs';

// Nothing here writes to a terminal, so nobody else will say it has colours.
process.env.FORCE_COLOR ??= '3';

const OUT = dirname(fileURLToPath(import.meta.url));
const CHROME = process.env.CHROME ?? 'google-chrome';
const work = mkdtempSync(join(tmpdir(), 'ansimax-media-'));

const faces = process.env.FONT === undefined ? '' : readdirSync(process.env.FONT)
  .filter((f) => /-(400|700)-(normal|italic)\.woff2$/.test(f))
  .map((f) => {
    const [, weight, style] = /-(400|700)-(normal|italic)\.woff2$/.exec(f);
    const range = { latin: 'U+0-24F', greek: 'U+370-3FF', cyrillic: 'U+400-4FF' }[/mono-([a-z-]+?)-\d/.exec(f)?.[1]];
    const data = readFileSync(join(process.env.FONT, f)).toString('base64');
    return `@font-face{font-family:'JetBrains Mono';font-weight:${weight};font-style:${style};${
      range ? `unicode-range:${range};` : ''}src:url(data:font/woff2;base64,${data})}`;
  }).join('');

/** Draw SVGs one under another, and return the picture with where each starts. */
const shoot = (svgs, scale, name) => {
  const [, w, h] = /width="([\d.]+)" height="([\d.]+)"/.exec(svgs[0]);
  const [W, H] = [Math.ceil(w / 2) * 2, Math.ceil(h / 2) * 2];
  const page = join(work, `${name}.html`);
  const png = join(work, `${name}.png`);
  writeFileSync(page, `<meta charset="utf-8"><style>${faces}body{margin:0}div{width:${W}px;height:${H}px;overflow:hidden}svg{display:block}</style>${
    svgs.map((svg) => `<div>${svg}</div>`).join('')}`);
  execFileSync(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--default-background-color=00000000', `--force-device-scale-factor=${scale}`,
    `--window-size=${W},${H * svgs.length}`, `--screenshot=${png}`, pathToFileURL(page).href], { stdio: 'pipe' });
  return { png, W: W * scale, H: H * scale };
};
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });

const wanted = process.argv.slice(2);

/** What a game or a landscape does by itself, a frame at a time. */
const FILM = 1 / 12.5;
const reel = (made, seconds) => async function* () {
  for (let i = 0; i < seconds / FILM; i++) {
    // Twice a frame, so that what moves fast does not go through things.
    for (let half = 0; half < 2; half++) {
      made.demo?.(FILM / 2);
      made.stage.advance(FILM / 2);
      made.stage.spec.view({ width: 0, height: 0, focused: true });
    }
    yield FILM * 1000;
  }
};
// How far in to start, and how long to film.
const REELS = { andes: [0, 10], fire: [2, 3.6], life: [1, 5], llama: [2.5, 6], starship: [4, 6], snake: [24, 6], bricks: [5, 6], maze: [4.5, 8], fireworks: [3, 6], planet: [0, 6] };
/** The same accidents every time it is filmed. */
let seed = 7;
Math.random = () => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
};

const scenes = { ...gallery, ...arcade };
for (const [name, make] of Object.entries(scenes)) {
  if (typeof make !== 'function' || (wanted.length > 0 && !wanted.includes(name))) continue;
  seed = 7;
  const made = make();
  const { focus, hover, press = [], step, stage, demo, title, ...options } = made;
  void step;
  void demo;
  const [skip, length] = REELS[name] ?? [1.5, 5];
  const play = stage === undefined ? made.play : reel(made, length);
  stage?.pause(true);
  const pilot = createPilot({ styles: 'dracula', mouse: 'motion', ...options });
  await pilot.settle(20);
  if (focus) pilot.app.focus(focus);
  pilot.press(...press);
  if (hover) {
    pilot.hover(hover);
    await pilot.settle(20);
  }
  const { bg } = (await import('ansimax')).themes.get('dracula');
  const picture = () => pilot.svg({ title: name === 'theming' ? '' : `ansimax — ${title ?? name}`, background: bg });

  if (stage !== undefined) for await (const ms of reel(made, skip)()) void ms;
  await pilot.settle(20);
  if (stage === undefined) {
    const still = shoot([picture()], 2, name);
    ffmpeg('-i', still.png, '-pix_fmt', 'rgba', join(OUT, `tui-${name}.png`));
  }

  if (play !== undefined) {
    const frames = [];
    for await (const ms of play(pilot)) {
      await pilot.settle(1);
      const svg = picture();
      if (frames.at(-1)?.svg === svg) frames.at(-1).ms += ms;
      else frames.push({ svg, ms });
    }
    const BATCH = 12;
    let list = '';
    let last = '';
    for (let at = 0; at < frames.length; at += BATCH) {
      const some = frames.slice(at, at + BATCH);
      const { png, W, H } = shoot(some.map((f) => f.svg), options.width > 78 ? 1 : 1.25, `${name}-${at}`);
      some.forEach((frame, i) => {
        const file = join(work, `${name}-f${String(at + i).padStart(4, '0')}.png`);
        ffmpeg('-i', png, '-vf', `crop=${Math.floor(W / 2) * 2}:${Math.floor(H / 2) * 2}:0:${Math.round(i * H)}`, '-frames:v', '1', file);
        last = `file '${file}'\n`;
        list += `${last}duration ${frame.ms / 1000}\n`;
      });
    }
    const script = join(work, `${name}.txt`);
    writeFileSync(script, list + last);
    const input = ['-f', 'concat', '-safe', '0', '-i', script];
    ffmpeg(...input, '-vf', `fps=12.5,split[a][b];[a]palettegen=max_colors=${stage === undefined ? 96 : 160}[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`,
      join(OUT, `tui-${name}.gif`));
    ffmpeg(...input, '-vf', 'fps=30', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      join(OUT, `tui-${name}.mp4`));
    console.log(`${name}: ${frames.length} frames`);
  } else console.log(name);
  pilot.stop();
}

// A second and a bit of each, one after another: the film the README opens with.
const TRAILER = [['llama', 1], ['planet', 1], ['starship', 1.5], ['aurora', 1], ['maze', 5.5], ['fireworks', 3], ['bricks', 1], ['andes', 1.5], ['tunnel', 1], ['city', 2]];
if (wanted.length === 0 || wanted.includes('trailer')) {
  const inputs = TRAILER.flatMap(([name, from]) => ['-ss', String(from), '-t', '1.4', '-i', join(OUT, `tui-${name}.mp4`)]);
  const joined = `${TRAILER.map((_, i) => `[${i}:v]`).join('')}concat=n=${TRAILER.length}:v=1,fps=`;
  ffmpeg(...inputs, '-filter_complex', `${joined}10,scale=720:-2:flags=neighbor,split[a][b];[a]palettegen=max_colors=200[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`, join(OUT, 'tui-trailer.gif'));
  ffmpeg(...inputs, '-filter_complex', `${joined}30`, '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(OUT, 'tui-trailer.mp4'));
  console.log('trailer');
}
rmSync(work, { recursive: true, force: true });

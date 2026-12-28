/**
 * The pictures and films of the README and the guides, taken from
 * `examples/gallery`, `examples/arcade` and `prints.mjs`.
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
import { createPilot, encodePNG, frameToSvg, resetColorSupportCache, themes, visibleLen } from 'ansimax';
import * as anime from '../examples/arcade/anime.mjs';
import * as letters from '../examples/arcade/ascii.mjs';
import * as arcade from '../examples/arcade/scenes.mjs';
import * as gallery from '../examples/gallery/scenes.mjs';
import { createScreenOf, films, portrait, stills } from './prints.mjs';

// Nothing here writes to a terminal, so nobody else will say it has colours.
process.env.FORCE_COLOR ??= '3';
resetColorSupportCache();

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

/** Put frames together, as a GIF small enough for a page and as a video at full size. */
const encode = (frames, name, scale, colors, fps = 12.5) => {
  const BATCH = 12;
  let list = '';
  let last = '';
  for (let at = 0; at < frames.length; at += BATCH) {
    const some = frames.slice(at, at + BATCH);
    const { png, W, H } = shoot(some.map((f) => f.svg), scale, `${name}-${at}`);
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
  ffmpeg(...input, '-vf', `fps=${fps},${fps < 12 ? 'scale=600:-2:flags=area,' : ''}split[a][b];[a]palettegen=max_colors=${colors}:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`,
    join(OUT, `${name}.gif`));
  ffmpeg(...input, '-vf', 'fps=30', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    join(OUT, `${name}.mp4`));
};
const { bg } = themes.get('dracula');

const wanted = process.argv.slice(2);
const asked = (name) => wanted.length === 0 || wanted.includes(name);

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
const REELS = {
  awakening: [0.6, 8], duel: [0, 8.8], summer: [0, 6], spell: [0.2, 7.6], inked: [1.6, 6.4], dotted: [0, 8.8], ring: [0, 7], downpour: [2, 4],
  andes: [0, 10], fire: [2, 3.6], life: [1, 5], llama: [2.5, 6], starship: [4, 6], snake: [24, 6], bricks: [5, 6], maze: [4.5, 8], fireworks: [3, 6], planet: [0, 6],
};
/** The same accidents every time it is filmed. */
let seed = 7;
Math.random = () => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
};

const { Kaede, ...animated } = anime;
void Kaede;
const scenes = { ...gallery, ...arcade, ...animated, ...letters };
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
    encode(frames, `tui-${name}`, options.width > 100 ? 0.8 : options.width > 78 ? 1 : 1.25, stage === undefined ? 96 : options.width > 100 ? 112 : 160, options.width > 100 ? 10 : 12.5);
    console.log(`${name}: ${frames.length} frames`);
  } else console.log(name);
  pilot.stop();
}

// What the examples of the gallery guide print.
if (asked('image-ascii-original')) writeFileSync(join(OUT, 'image-ascii-original.png'), encodePNG(portrait()));
for (const [name, print] of Object.entries(stills)) {
  if (!asked(name)) continue;
  const rows = print();
  const wide = Math.max(44, ...rows.map(visibleLen));
  const svg = frameToSvg(rows.map((row) => row + ' '.repeat(wide - visibleLen(row))), { title: `ansimax — ${name.replaceAll(/[_-]/g, ' ')}`, background: bg, padding: 16 });
  ffmpeg('-i', shoot([svg], 1.5, name).png, '-pix_fmt', 'rgba', join(OUT, `${name}.png`));
  console.log(name);
}
for (const [name, { width, height, run }] of Object.entries(films)) {
  if (!asked(name)) continue;
  const screen = createScreenOf(width, height);
  const { write, isTTY, columns } = process.stdout;
  Object.assign(process.stdout, { isTTY: true, columns: width });
  process.stdout.write = (text, ...rest) => {
    screen.write(text);
    rest.findLast((r) => typeof r === 'function')?.();
    return true;
  };
  const shots = [];
  const look = () => {
    const svg = frameToSvg(screen.rows(), { title: 'ansimax', background: bg, padding: 16 });
    if (shots.at(-1)?.svg === svg) shots.at(-1).ms += 80;
    else shots.push({ svg, ms: 80 });
  };
  const camera = setInterval(look, 80);
  try {
    await run();
  } finally {
    clearInterval(camera);
    Object.assign(process.stdout, { isTTY, columns });
    process.stdout.write = write;
  }
  look();
  shots.at(-1).ms += 900;
  encode(shots, name === 'loading' ? 'loaders' : name, 1.25, 128);
  console.log(`${name}: ${shots.length} frames`);
}

// A second and a bit of each, one after another: the film the README opens with.
const TRAILER = [['awakening', 2], ['duel', 2.7], ['llama', 1], ['ring', 1], ['spell', 3.4], ['starship', 1.5], ['inked', 1.6], ['maze', 5.5], ['summer', 2], ['planet', 1], ['fireworks', 3], ['city', 2]];
if (wanted.length === 0 || wanted.includes('trailer')) {
  const inputs = TRAILER.flatMap(([name, from]) => ['-ss', String(from), '-t', '1.4', '-i', join(OUT, `tui-${name}.mp4`)]);
  // They are not all of a size: each is fitted to the same one.
  const fitted = TRAILER.map((_, i) => `[${i}:v]fps=25,scale=864:576:force_original_aspect_ratio=decrease,pad=864:576:-1:-1:0x282a36,setsar=1[v${i}]`).join(';');
  const joined = `${fitted};${TRAILER.map((_, i) => `[v${i}]`).join('')}concat=n=${TRAILER.length}:v=1,fps=`;
  ffmpeg(...inputs, '-filter_complex', `${joined}10,scale=640:-2,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`, join(OUT, 'tui-trailer.gif'));
  ffmpeg(...inputs, '-filter_complex', `${joined}30`, '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(OUT, 'tui-trailer.mp4'));
  console.log('trailer');
}
rmSync(work, { recursive: true, force: true });

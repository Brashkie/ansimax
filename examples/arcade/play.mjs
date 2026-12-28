/**
 * Your own pictures and animations, in your terminal.
 *
 *   node examples/arcade/play.mjs cat.gif
 *   node examples/arcade/play.mjs photo.png ascii
 *   node examples/arcade/play.mjs film.mp4 ascii
 *
 * PNG, JPEG or GIF; and any video, up to a minute of it, if ffmpeg is installed.
 * `m` changes how it is drawn (fine, blocks, ascii, braille), `space` stops it,
 * `←` and `→` go a frame at a time, and `ctrl+c` leaves.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createApp, createImage, createKeyHints, createScreen, createTitleBar } from 'ansimax';

const MODES = ['fine', 'blocks', 'ascii', 'braille'];
const [, , source, asked = 'fine'] = process.argv;
if (source === undefined || !MODES.includes(asked)) {
  console.error('node play.mjs <file.gif|file.png|file.jpg|file.mp4> [fine|blocks|ascii|braille]');
  process.exit(1);
}
if (!existsSync(source)) {
  console.error(`there is no file called "${source}"`);
  process.exit(1);
}

/** A video as `createImage` takes it: ffmpeg reads it, and hands over pixels. */
const FPS = 12;
const film = (path) => {
  let bytes;
  try {
    bytes = execFileSync('ffmpeg', [
      '-v', 'error', '-t', '60', '-i', path, '-vf', `fps=${FPS},scale='min(320,iw)':-2`,
      '-f', 'image2pipe', '-c:v', 'pam', '-pix_fmt', 'rgba', '-',
    ], { maxBuffer: 2 ** 30, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    console.error(error.code === 'ENOENT' ? 'a video needs ffmpeg: https://ffmpeg.org/download.html' : `ffmpeg could not read it: ${error.stderr ?? error.message}`);
    process.exit(1);
  }
  // Each frame says its size, and then its pixels follow.
  const frames = [];
  let [width, height] = [0, 0];
  for (let at = 0; at < bytes.length;) {
    const start = bytes.indexOf('ENDHDR\n', at) + 7;
    const head = bytes.toString('latin1', at, start);
    [width, height] = [/WIDTH (\d+)/, /HEIGHT (\d+)/].map((r) => Number(r.exec(head)[1]));
    at = start + width * height * 4;
    frames.push({ delay: 1000 / FPS, rgba: bytes.subarray(start, at) });
  }
  return { width, height, frames, loops: 0 };
};
const shown = /\.(gif|png|jpe?g)$/i.test(source) ? source : film(source);
const pictures = new Map();
let mode = asked;
const picture = () => {
  if (!pictures.has(mode)) pictures.set(mode, createImage({ id: mode, source: shown, mode }));
  return pictures.get(mode);
};
picture();   // before the screen, so that a file that is not there says so

const screen = createScreen();
screen.enter();
const app = createApp({
  mouse: true,
  styles: 'dracula',
  root: {
    layout: 'rows',
    get children() {
      return [
        createTitleBar({ title: source, right: () => `${mode}  ${picture().value + 1}/${picture().frames}` }).spec,
        picture().spec,
        createKeyHints({ hints: [{ key: 'm', label: 'mode' }, { key: 'space', label: 'pause' }, { key: '← →', label: 'frame' }, { key: 'ctrl+c', label: 'quit' }] }).spec,
      ];
    },
  },
  keys: {
    m: () => {
      mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
      app.redraw();
      app.focus(mode);
    },
  },
});
app.focus(mode);
await app.done;
screen.exit();

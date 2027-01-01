/**
 * What the examples of `docs/gallery.md` print, for `capture.mjs` to take.
 *
 * `stills` give back text. `films` write to the terminal as anybody would, and
 * are filmed through a screen that understands what they say to it.
 */
import {
  animate, animateGradient, ascii, center, color, components, createCanvas, createGradient, createStage, gradient,
  gradientRect, images, json, loader, panels, rainbow, reverseGradient, SPRITES, sleep, themes, tree, visibleLen,
} from 'ansimax';
import { Kaede } from '../examples/arcade/anime.mjs';

const STOPS = ['#ff79c6', '#bd93f9', '#8be9fd'];
const dim = (text) => color.dim(text);

/** The picture the image examples start from: Kaede, `size` pixels square. */
export const portrait = (size = 360) => {
  const stage = createStage({ mode: 'fine', width: size, height: size, paused: true, draw: (p) => {
    p.clear(0xf6f1ff);
    p.disc(size * 0.5, size * 0.46, size * 0.43, 0xe3d3ff);
    p.disc(size * 0.5, size * 0.46, size * 0.36, 0xffd9e6);
    Kaede(p, size * 0.46, size * 0.47, size * 0.235, { time: 1.2, wind: 0.8 });
  } });
  stage.spec.view({ width: size, height: size, focused: false });
  const { width, height, data } = stage.pixels;
  return Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_x, x) => {
    const c = data[y * width + x];
    return { r: c >> 16, g: (c >> 8) & 255, b: c & 255 };
  }));
};
const photo = portrait();

export const stills = {
  colors: () => [
    `${color.red('red')}  ${color.green('green')}  ${color.yellow('yellow')}  ${color.blue('blue')}  ${color.magenta('magenta')}  ${color.cyan('cyan')}`,
    `${color.bold('bold')}  ${color.italic('italic')}  ${color.underline('underline')}  ${color.dim('dim')}  ${color.strikethrough?.('strike') ?? ''}`,
    '',
    gradient('fire to ocean, through everything in between', ['#ff6b6b', '#feca57', '#48dbfb']),
    rainbow('and the rainbow that comes with the package '),
    '',
    ...['#ff79c6', '#bd93f9', '#8be9fd', '#50fa7b', '#ffb86c'].map((c, i, all) => gradient('█'.repeat(46), [c, all[(i + 1) % all.length]])),
  ],
  easing_curves: () => ['linear', 'ease-in', 'ease-out', 'ease-in-out', 'cubic-bezier', (t) => t * t * t].map((easing) => (
    `${dim((typeof easing === 'string' ? easing : 't => t³').padEnd(14))}${gradient('█'.repeat(48), ['#ff5555', '#f1fa8c', '#50fa7b', '#8be9fd'], { easing })}`
  )),
  conic_gradients: () => panels.vsplit([
    gradientRect({ width: 30, height: 15, colors: ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ff0000'], style: 'conic', startAngle: 0 }),
    gradientRect({ width: 30, height: 15, colors: ['#ff79c6', '#bd93f9', '#8be9fd', '#50fa7b', '#ff79c6'], style: 'conic', startAngle: 90 }),
  ], { gap: 2 }).split('\n'),
  ascii_art: () => [
    ...ascii.banner('ansimax', { font: 'big', colorFn: (t) => gradient(t, ['#ff79c6', '#bd93f9']) }).split('\n'), '',
    ...ascii.banner('small ones too', { font: 'small', colorFn: (t) => gradient(t, ['#8be9fd', '#50fa7b']) }).split('\n'), '',
    ...panels.vsplit(['single', 'double', 'rounded', 'heavy'].map((borderStyle, i) => (
      ascii.box(borderStyle, { padding: 1, borderStyle, colorFn: color[['cyan', 'magenta', 'green', 'yellow'][i]] })
    )), { gap: 2 }).split('\n'),
  ],
  'image-ascii-1': () => ascii.fromImage(photo, { width: 72, ramp: 'standard' }).split('\n'),
  'image-ascii-2': () => ascii.fromImage(photo, { width: 72, color: true, dither: 'floyd-steinberg', ramp: 'detailed' }).split('\n'),
  'image-ascii-3': () => ascii.fromImage(photo, { width: 72, edgeDetect: 'sobel', edgeThreshold: 50, ramp: 'blocks' }).split('\n'),
  'image-ascii-4': () => ascii.fromImage(photo, { width: 72, ramp: 'detailed', faceMode: true }).split('\n'),
  trees: () => {
    const root = tree({ label: 'my-app', icon: '📦', color: color.bold });
    const src = root.add({ label: 'src', icon: '📁' });
    const ui = src.add({ label: 'components', icon: '📁' });
    for (const label of ['Button.tsx', 'Card.tsx', 'Modal.tsx']) ui.addLeaf({ label, icon: '📄' });
    for (const label of ['index.ts', 'app.ts']) src.addLeaf({ label, icon: '📄' });
    const tests = root.add({ label: 'tests', icon: '🧪' });
    tests.addLeaf({ label: 'app.test.ts', icon: '📄' });
    root.addLeaf({ label: 'package.json', icon: '📄' });
    return root.render({ style: 'rounded', palette: [color.cyan, color.green, color.magenta], guideColor: color.dim }).split('\n');
  },
  pixel_art: () => {
    const night = createCanvas(48, 20);
    night.fill({ r: 22, g: 20, b: 58 });
    night.drawCircle(38, 6, 4, { r: 255, g: 226, b: 150 }, true);
    night.drawCircle(36, 5, 3, { r: 22, g: 20, b: 58 }, true);
    if (SPRITES.star) night.drawSprite(3, 2, SPRITES.star.pixels);
    if (SPRITES.heart) night.drawSprite(18, 9, SPRITES.heart.pixels);
    return [
      ...panels.vsplit(Object.keys(SPRITES).slice(0, 5).map((name) => images.sprite(name)), { gap: 3 }).split('\n'), '',
      ...gradientRect({ width: 62, height: 3, colors: ['#ff6b6b', '#feca57', '#48dbfb'] }).split('\n'), '',
      ...night.render().split('\n'),
    ];
  },
  components: () => [
    ...components.table([
      ['Module', 'Status', 'Coverage'],
      ['colors', color.green('● done'), '100%'], ['animations', color.green('● done'), '100%'],
      ['loaders', color.yellow('● in review'), '100%'], ['widgets', color.cyan('● new'), '100%'],
    ], { borderStyle: 'rounded' }).split('\n'), '',
    `${components.badge('VERSION', 'v1.15.1')}  ${components.badge('BUILD', 'passing')}`, '',
    components.status('success', 'Compiled in 1.2 s'), components.status('warn', 'Two peers are missing'),
    components.status('error', 'Cannot reach the registry'), components.status('info', 'Trying the mirror'),
  ],
  timeline: () => components.timeline([
    { label: 'Create the project', done: true, time: '10:00' }, { label: 'Build pipeline', done: true, time: '10:15' },
    { label: 'Run the tests', done: true, time: '10:32' }, { label: 'Deploy to npm', done: false, time: '10:40' },
    { label: 'Tell everybody', done: false },
  ]).split('\n'),
  loaders: () => [
    `${color.magenta('⠹')} Loading packages…`, `${color.cyan('◐')} Resolving versions…`, `${color.green('✓')} Linked 214 modules`, '',
    ...[[1, '#50fa7b', 'Downloading'], [0.72, '#8be9fd', 'Unpacking'], [0.35, '#ffb86c', 'Compiling'], [0.08, '#ff79c6', 'Testing']].map(([part, c, label]) => (
      `${label.padEnd(12)} ${gradient('█'.repeat(Math.round(part * 36)), [c, '#ffffff'], { easing: 'ease-in' })}${dim('░'.repeat(36 - Math.round(part * 36)))} ${String(Math.round(part * 100)).padStart(3)}%`
    )),
  ],
  themes: () => themes.list().map((name) => {
    const t = themes.get(name);
    const swatch = [t.primary, t.secondary, t.accent, t.success, t.warning, t.error, t.info].map((c) => color.hex(c)('███')).join(' ');
    return `${color.hex(t.primary)(name.padEnd(12))} ${swatch}  ${gradient('the quick brown fox', t.gradient ?? [t.primary, t.accent])}`;
  }),
  panels: () => {
    const middle = panels.vsplit([
      ascii.box('Inbox      12\nDrafts      3\nSent\nArchive', { width: 20, padding: 1, borderStyle: 'rounded', colorFn: color.cyan }),
      ascii.box('Hello!\n\nThis one is on the right, and\nboth are only strings.', { width: 42, padding: 1, borderStyle: 'rounded', colorFn: color.green }),
    ], { gap: 2 });
    const wide = visibleLen(middle.split('\n')[0]) - 4;
    const bar = (text, borderStyle, colorFn) => ascii.box(center(text, wide), { padding: 1, borderStyle, colorFn });
    return panels.hsplit([bar('My application', 'double', color.magenta), middle, bar('ready', 'rounded', color.yellow)]).split('\n');
  },
  json_pretty: () => json.pretty({
    name: 'ansimax', version: '1.15.1', features: ['colors', 'gradients', 'widgets', 'games'],
    stats: { tests: 5600, coverage: 1, dependencies: 0 }, repository: { type: 'git', private: false }, homepage: null, active: true,
  }).split('\n'),
};

export const films = {
  'animated-gradients': { width: 60, height: 5, run: async () => {
    for (const [text, stops] of [['Colours that never stop going round', STOPS], ['one row at a time, or as many as you like', ['#50fa7b', '#f1fa8c', '#ffb86c']]]) {
      const flow = animateGradient(text, stops, { duration: 1600, fps: 12 });
      await sleep(2600);
      flow.stop();
      process.stdout.write('\n\n');
    }
  } },
  'reusable-gradients': { width: 64, height: 11, run: async () => {
    const fire = createGradient(['#ff5555', '#ffb86c', '#f1fa8c']);
    const ice = reverseGradient(createGradient(['#bd93f9', '#8be9fd', '#ffffff']));
    for (let i = 0; i < 44; i++) {
      const phase = i / 44;
      process.stdout.write(`\x1b[H${ascii.banner('FIRE', { colorFn: (t) => fire(t, { phase }) })}\n\n${
        ice('the same gradient, made once and used everywhere', { phase })}\n${fire('═'.repeat(48), { phase })}\n`);
      await sleep(80);
    }
  } },
  'animations-1': { width: 56, height: 9, run: async () => {
    const colorFn = (t) => gradient(t, ['#bd93f9', '#ff79c6']);
    await animate.typewriter('One letter after another...', { speed: 45, colorFn });
    process.stdout.write('\n');
    await animate.fadeIn('  out of the dark', { duration: 700 });
    await animate.slide('  in from the side', { duration: 600, colorFn });
    await animate.wave('  up and down it goes', { duration: 1200 });
    await animate.glitch('  something is wrong', { duration: 900 });
    await animate.reveal('  ...and now it is not', { duration: 800 });
    await sleep(500);
  } },
  loading: { width: 56, height: 9, run: async () => {
    const stop = loader.spin('Building', { color: '#bd93f9' });
    await sleep(1200);
    stop('Built', true);
    await loader.progressAnimate(100, 'Downloading', { color: '#50fa7b', delay: 14 });
    await loader.tasks([
      { text: 'Types', fn: () => sleep(700) }, { text: 'Bundle', fn: () => sleep(1100) }, { text: 'Tests', fn: () => sleep(1600) },
    ], { parallel: true });
    await sleep(700);
  } },
  'all-ansimax': { width: 74, height: 18, run: async () => {
    const out = (text = '') => process.stdout.write(`${text}\n`);
    const wipe = () => process.stdout.write('\x1b[2J\x1b[H');
    out(ascii.banner('ansimax', { colorFn: (t) => gradient(t, STOPS) }));
    out();
    await animate.typewriter('Everything a terminal can draw.', { speed: 35, colorFn: (t) => gradient(t, ['#50fa7b', '#8be9fd']) });
    await sleep(700);
    wipe();
    out(stills.pixel_art().slice(0, 13).join('\n'));
    await sleep(1300);
    wipe();
    out(panels.vsplit([stills.trees().join('\n'), stills.components().join('\n')], { gap: 4 }));
    await sleep(1700);
    wipe();
    out(stills.themes().join('\n'));
    await sleep(1400);
    wipe();
    await films.loading.run();
    wipe();
    out(stills.json_pretty().join('\n'));
    await sleep(1400);
  } },
};

/** A screen, as much of one as the films need: a grid, a cursor, and colours. */
export const createScreenOf = (width, height) => {
  const blank = () => Array.from({ length: width }, () => ({ char: ' ', style: '' }));
  let rows = Array.from({ length: height }, blank);
  let [x, y, style] = [0, 0, ''];
  let kept = [0, 0];
  const down = () => {
    y++;
    if (y >= height) {
      rows = [...rows.slice(1), blank()];
      y = height - 1;
    }
  };
  const moves = {
    A: (n) => { y = Math.max(0, y - (n || 1)); }, B: (n) => { y = Math.min(height - 1, y + (n || 1)); },
    C: (n) => { x = Math.min(width - 1, x + (n || 1)); }, D: (n) => { x = Math.max(0, x - (n || 1)); },
    G: (n) => { x = (n || 1) - 1; }, H: (n, m) => { [x, y] = [(m || 1) - 1, (n || 1) - 1]; },
    s: () => { kept = [x, y]; }, u: () => { [x, y] = kept; },
    K: (n) => {
      for (let i = n === 0 ? x : 0; i < (n === 1 ? x : width); i++) rows[y][i] = { char: ' ', style: '' };
    },
    J: (n) => {
      if (n === 2) rows = rows.map(blank);
      else {
        moves.K(0);
        for (let i = y + 1; i < height; i++) rows[i] = blank();
      }
    },
  };
  return {
    write(text) {
      for (const [token] of String(text).matchAll(/\x1b\[[\d;?]*[A-Za-z]|\x1b.|[\s\S]/gu)) {
        if (token.startsWith('\x1b[')) {
          const kind = token.at(-1);
          if (kind === 'm') style = /^\x1b\[0?m$/.test(token) ? '' : style + token;
          else if (!token.includes('?')) moves[kind]?.(...token.slice(2, -1).split(';').map(Number));
        } else if (token === '\x1b7') kept = [x, y];
        else if (token === '\x1b8') [x, y] = kept;
        else if (token === '\x1bD') down();
        else if (token === '\n') {
          x = 0;
          down();
        } else if (token === '\r') x = 0;
        else if (!token.startsWith('\x1b')) {
          if (x >= width) {
            x = 0;
            down();
          }
          rows[y][x++] = { char: token, style };
        }
      }
    },
    rows: () => rows.map((row) => {
      let last = '';
      return `${row.map((cell) => {
        const change = cell.style === last ? '' : `\x1b[0m${cell.style}`;
        last = cell.style;
        return change + cell.char;
      }).join('')}\x1b[0m`;
    }),
  };
};

/**
 * One small application per widget, or per family of them.
 *
 * `index.mjs` shows them in a terminal, and `media/capture.mjs` takes the
 * pictures of the README from these same functions — so a picture there is of
 * code that runs, and the code is what follows.
 *
 * Each returns `{ root, focus?, press?, play?, ...options for createApp }`.
 * `press` is what a hand does before the picture, and `play` during the film: it
 * yields how many milliseconds to stay on each frame.
 */
import {
  color, createActivity, createBanner, createButton, createCalendar, createCheckbox, createCollapsible, createCommandPalette,
  createDataTable, createDialogue, createDiffView, createDigits, createDirectoryTree, createHexView, createImage, createInput, createJsonView, createKanban,
  createKeyHints, createListView, createLiveSparkline, createLogView, createMarkdownView, createMaskedInput,
  createMarkdownViewer, createMenuBar, createModal, createOptionList, createProgressBar, createRadioGroup, createSelectionList,
  createSlider, createSpinner, createStage, createStatusBar, createSwitch, createTabs, createTextArea, createTitleBar,
  createToasts, lineChart, signal, themes,
} from 'ansimax';
import { Kaede } from '../arcade/anime.mjs';

const rows = (children, more = {}) => ({ layout: 'rows', children, ...more });
const columns = (children, more = {}) => ({ layout: 'columns', children, ...more });
const field = (title, widget, more = {}) => (
  rows([widget.spec ?? widget], { border: 'rounded', title, padding: [0, 1], height: 3, ...more })
);
/** What is wrong with a field, under it. */
const problem = (input) => ({ type: 'message', height: 1, view: () => input.error ?? '' });
const text = (line, more = {}) => ({ height: 1, view: () => line, ...more });

// ── one widget each ──────────────────────────────────────────────────────

export const buttons = () => {
  const variants = ['default', 'primary', 'success', 'warning', 'error'];
  const pair = (variant, i) => columns([
    createButton({ id: `b${i}`, label: variant[0].toUpperCase() + variant.slice(1), variant, tooltip: `variant: '${variant}'` }),
    createButton({ id: `d${i}`, label: 'Disabled', variant, disabled: true }),
  ].map((button) => ({ width: '1fr', children: [button.spec] })), { gap: 3, height: 1 });
  return {
    width: 44, height: 13, focus: 'b1', hover: 'b3',
    root: rows(variants.map(pair), { padding: [1, 3], gap: 1 }),
  };
};

export const files = {
  '.': [['src', 1], ['docs', 1], ['package.json', 0, 3100], ['README.md', 0, 41_000], ['tsconfig.json', 0, 700]],
  'src': [['tui', 1], ['charts', 1], ['colors', 1], ['index.ts', 0, 52_000]],
  'src/tui': [['widgets', 1], ['app.ts', 0, 40_000], ['component.ts', 0, 30_000], ['layout.ts', 0, 38_000]],
  'src/tui/widgets': [['calendar.ts', 0, 9000], ['table.ts', 0, 21_000], ['tree.ts', 0, 18_000]],
  'docs': [['gallery.md', 0, 9000]],
  'src/charts': [], './src/colors': [],
};
const readDir = (path) => (files[path] ?? []).map(([name, directory, size]) => ({ name, directory: directory === 1, size }));

export const directory = () => {
  const tree = createDirectoryTree({ id: 'tree', path: '.', readDir, separator: '/' });
  for (const path of ['src', 'src/tui', 'src/tui/widgets']) tree.tree.expand(path);
  tree.tree.reveal('src/tui/widgets/table.ts');
  return { width: 44, height: 13, focus: 'tree', root: rows([field('files', tree, { height: '1fr' })]) };
};

const swimmers = [
  [4, 'Joseph Schooling', 'Singapore', '50.39'], [2, 'Michael Phelps', 'United States', '51.14'],
  [5, 'Chad le Clos', 'South Africa', '51.14'], [6, 'László Cseh', 'Hungary', '51.14'],
  [3, 'Li Zhuhai', 'China', '51.26'], [8, 'Mehdy Metella', 'France', '51.58'],
  [7, 'Tom Shields', 'United States', '51.73'], [1, 'Aleksandr Sadovnikov', 'Russia', '51.84'],
  [9, 'Darren Burns', 'Scotland', '51.90'], [10, 'Konrad Czerniak', 'Poland', '52.00'],
].map(([lane, swimmer, country, time]) => ({ lane, swimmer, country, time }));

export const table = () => {
  const list = createDataTable({
    id: 'table', rows: swimmers, cellSelection: true,
    columns: [
      { key: 'lane', title: 'Lane', align: 'right', width: 4 },
      { key: 'swimmer', title: 'Swimmer', width: 20 },
      { key: 'country', title: 'Country', width: 13 },
      { key: 'time', title: 'Time', align: 'right', width: 6 },
    ],
  });
  return {
    width: 54, height: 13, focus: 'table', press: ['down', 'down', 'down', 'right'],
    root: rows([field('100 m butterfly', list, { height: '1fr' })]),
  };
};

export const inputs = () => {
  const languages = createInput({ id: 'language', value: 'Typ', suggest: ['TypeScript', 'Rust', 'Python'] });
  const port = createInput({ id: 'port', value: '99999', kind: 'integer', validate: (v) => (Number(v) < 65_536 ? null : 'a port goes up to 65535') });
  const card = createMaskedInput({ id: 'card', mask: '9999-9999-9999-9999', value: '42421337' });
  const secret = createInput({ id: 'secret', value: 'hunter2!', password: true });
  return {
    width: 54, height: 13, focus: 'language',
    root: rows([field('language', languages), rows([port.spec, problem(port)], { border: 'rounded', title: 'port', padding: [0, 1], height: 4 }), field('card', card), field('password', secret)]),
  };
};

export const lists = () => {
  const digits = createListView({
    id: 'digits',
    items: ['12:30', '18:45', '21:15', '23:59'].map((time) => ({ id: time, height: 3, content: createDigits({ value: time }).spec })),
    gap: 1,
  });
  const options = createOptionList({
    id: 'planets', value: 'Tauron',
    options: ['Aerilon', 'Aquaria', 'Canceron', 'Caprica', 'Gemenon', 'Leonis', 'Libran', 'Picon', 'Sagittaron', 'Scorpia', 'Tauron', 'Virgon'],
  });
  return {
    width: 54, height: 13, focus: 'digits', press: ['down'],
    root: columns([field('times', digits, { width: '1fr', height: 'auto' }), field('colonies', options, { width: 20, height: 'auto' })], { height: '1fr' }),
  };
};

const python = `import math

class Circle:
    """A circle, by its radius."""

    def __init__(self, radius: float) -> None:
        self._radius = radius

    @property
    def area(self) -> float:
        return math.pi * self._radius ** 2
`;
export const editor = () => {
  const area = createTextArea({ id: 'editor', value: python, language: 'python', lineNumbers: true });
  return {
    width: 54, height: 13, focus: 'editor',
    root: rows([field('circle.py', area, { height: '1fr', padding: 0 })]),
    press: ['ctrl+home', 'down', 'down', 'down', 'down', 'down', 'down', 'end'],
    async *play(pilot) {
      pilot.press('ctrl+end');
      yield 700;
      for (const char of '\n    def grow(self, by: float = 1.5):\n        # a new one, not this one\n        return Circle(self._radius * by)') {
        if (char === '\n') pilot.press('return');
        else pilot.type(char);
        yield char === '\n' ? 260 : 45;
      }
      yield 500;
      for (let i = 0; i < 9; i++) {
        pilot.press('shift+up');
        yield 90;
      }
      yield 900;
      pilot.press('right');
      pilot.press('ctrl+home');
      yield 900;
    },
  };
};

// ── new in 1.14.1 ────────────────────────────────────────────────────────

const before = `export const area = (r) => {
  const pi = 3.14;
  return pi * r * r;
};

export const perimeter = (r) => {
  return 2 * 3.14 * r;
};`;
const after = `/** Of a circle, by its radius. */
export const area = (r) => {
  return Math.PI * r * r;
};

export const perimeter = (r) => {
  return 2 * Math.PI * r;
};`;
export const diff = () => ({
  width: 74, height: 13, focus: 'diff',
  root: rows([field('circle.js', createDiffView({ id: 'diff', before, after, split: true }), { height: '1fr' })]),
});

export const hex = () => {
  const data = new Uint8Array(160);
  data.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 1, 0, 0, 0, 1, 0, 8, 6, 0, 0, 0, 0x5c, 0x72, 0xa8, 0x66]);
  data.set([...'....tEXtSoftware.made with ansimax....IDATx'].map((c) => c.charCodeAt(0)), 40);
  for (let i = 88; i < 160; i++) data[i] = (i * 73 + (i >> 2) * 31) & 255;
  const view = createHexView({ id: 'hex', data });
  view.goTo(58);
  return { width: 74, height: 13, focus: 'hex', root: rows([field('logo.png', view, { height: '1fr' })]) };
};

export const calendar = () => {
  const day = createCalendar({ id: 'day', value: '2027-02-17', today: '2027-02-09' });
  return {
    width: 44, height: 13, focus: 'day',
    root: rows([
      columns([field('deliver on', day, { height: 10, width: 24 }), rows([
        text(''), text(color.dim('chosen')), text('', { view: () => day.value }), text(''), text(color.dim('page up / down')), text('other months'),
      ], { padding: [0, 2] })]),
    ], { padding: [1, 0] }),
  };
};

export const json = () => {
  const view = createJsonView({
    id: 'json', depth: 3,
    value: { name: 'ansimax', version: '1.14.1', dependencies: {}, engines: { node: '>=18' }, keywords: ['cli', 'tui', 'ansi'], private: false },
  });
  return { width: 44, height: 13, focus: 'json', press: ['down', 'down'], root: rows([field('package.json', view, { height: '1fr' })]) };
};

export const controls = () => ({
  width: 54, height: 13, focus: 'plan',
  root: columns([
    rows([
      field('plan', createRadioGroup({ id: 'plan', value: 'team', options: [{ value: 'free', label: 'Free' }, { value: 'team', label: 'Team' }, { value: 'org', label: 'Organisation' }] }), { height: 5 }),
      field('volume', createSlider({ id: 'volume', value: 65 })),
      rows([
        createSwitch({ id: 'dark', label: 'Dark mode', on: true }).spec,
        createCheckbox({ id: 'mail', label: 'Send me news', checked: true }).spec,
        createSwitch({ id: 'beta', label: 'Beta' }).spec,
      ], { padding: [0, 2] }),
    ], { width: '1fr' }),
    field('toppings', createSelectionList({ id: 'toppings', selected: ['Olives', 'Basil'], options: ['Mozzarella', 'Olives', 'Anchovies', 'Basil', 'Mushrooms', 'Peppers'] }), { width: '1fr', height: 'auto' }),
  ], { height: '1fr', gap: 1 }),
});

export const markdown = () => ({
  width: 54, height: 13, focus: 'md',
  root: rows([field('README.md', createMarkdownView({
    id: 'md',
    source: '# ansimax\n\nTerminal output **without dependencies**.\n\n- themes and _gradients_\n- charts, tables and trees\n- whole applications\n\n```js\nawait createApp({ root }).done;\n```\n',
  }), { height: '1fr' })]),
});

// ── things that move ─────────────────────────────────────────────────────

const wave = (i, k) => 50 + 30 * Math.sin(i / 5 + k) + 14 * Math.sin(i / 1.7 + k * 2);

export const dashboard = () => {
  const tick = signal(0);
  const theme = signal('dracula');
  const sparks = [0, 1, 2].map((k) => createLiveSparkline({ min: 0, max: 100, values: Array.from({ length: 80 }, (_, i) => wave(i - 80, k)) }));
  const clock = createDigits({ value: '12:00:00' });
  const progress = createProgressBar({ total: 100, value: 12 });
  const log = createLogView({ id: 'log', lines: ['started 3 workers'] });
  const toasts = createToasts({ duration: 1e9 });
  const services = createDataTable({
    id: 'services',
    rows: ['gateway', 'auth', 'billing', 'search', 'mailer', 'images', 'reports'].map((name, i) => ({ name, i })),
    columns: [
      { key: 'name', title: 'Service', width: 9 },
      { key: 'cpu', title: 'CPU', align: 'right', width: 5, render: (r) => `${Math.round(wave(tick.get(), r.i) * 0.9)}%` },
      { key: 'state', title: 'State', width: 8, render: (r) => (r.i === 4 && tick.get() > 26 ? `${color.red('●')} down` : `${color.green('●')} up`) },
    ],
  });
  const palette = createCommandPalette({
    id: 'palette', limit: 6,
    commands: [
      ...['dracula', 'nord', 'monokai', 'cyberpunk', 'ocean', 'sunset'].map((name) => ({ id: name, title: `Theme: ${name}`, run: () => theme.set(name) })),
      { id: 'restart', title: 'Restart service', hint: 'ctrl+r' }, { id: 'logs', title: 'Open the logs', hint: 'l' },
      { id: 'quit', title: 'Quit', hint: 'q' },
    ],
    onRun: () => open.set(false),
  });
  const open = signal(false);
  const step = () => {
    tick.update((n) => n + 1);
    const n = tick.get();
    sparks.forEach((spark, k) => spark.push(wave(n, k)));
    clock.set(`12:00:${String(n % 60).padStart(2, '0')}`);
    progress.set(Math.min(100, 12 + n * 2));
    if (n % 3 === 0) log.append(`${color.dim(`12:00:${String(n % 60).padStart(2, '0')}`)} ${['GET /users 200', 'POST /login 200', 'cache warmed', 'GET /search 200', 'job 4812 done'][(n / 3) % 5]}`);
    if (n === 27) {
      log.append(`${color.red('mailer stopped answering')}`);
      toasts.show('mailer is down', 'error');
    }
  };
  return {
    width: 96, height: 26, focus: 'services', styles: () => theme.get(), step,
    root: rows([
      createTitleBar({ title: 'ops', subtitle: 'eu-west', right: () => theme.get() }).spec,
      columns([
        rows([
          field('uptime', clock, { height: 5 }),
          field('services', services, { height: '1fr' }),
        ], { width: 32 }),
        rows([
          columns(['cpu', 'memory', 'network'].map((name, k) => field(name, sparks[k], { width: '1fr', height: 3 })), { height: 3 }),
          {
            border: 'rounded', title: 'requests per second', height: '1fr',
            view: ({ width, height }) => lineChart(
              Array.from({ length: width }, (_, i) => wave(tick.get() + i, 1)),
              { width, height, min: 0, max: 100, colorFn: color.cyan }),
          },
          field('deploy', progress),
          field('log', log, { height: 6 }),
        ], { width: '1fr' }),
      ], { height: '1fr' }),
      createKeyHints({ hints: [{ key: 'ctrl+p', label: 'commands' }, { key: 'tab', label: 'next' }, { key: 'q', label: 'quit' }] }).spec,
      { float: { x: 'end', y: 1 }, width: 26, height: 'auto', children: [toasts.spec] },
      {
        float: { x: 'center', y: 5 }, trapsFocus: true, width: 48,
        get children() {
          return open.get() ? [{ border: 'rounded', title: 'commands', children: [palette.spec] }] : [];
        },
      },
    ]),
    keys: { 'ctrl+p': () => { open.set(!open.get()); } },
    async *play(pilot) {
      const run = async function* (frames, ms = 90) {
        for (let i = 0; i < frames; i++) {
          step();
          yield ms;
        }
      };
      yield* run(14);
      pilot.press('down');
      yield* run(4);
      pilot.press('down');
      yield* run(22);
      toasts.clear();
      pilot.press('ctrl+p');
      pilot.app.focus('palette');
      yield* run(5);
      for (const char of 'thnord') {
        pilot.type(char);
        yield* run(2);
      }
      yield* run(4);
      pilot.press('return');
      yield* run(12);
      theme.set('cyberpunk');
      yield* run(10);
      theme.set('ocean');
      yield* run(10);
    },
  };
};

export const forms = () => {
  const name = createInput({ id: 'name', placeholder: 'project name', validate: (v) => (v === '' || /^[a-z][a-z0-9-]*$/.test(v) ? null : 'lower case, digits and dashes') });
  const language = createInput({ id: 'language', placeholder: 'language', suggest: ['typescript', 'rust', 'python'] });
  const tests = createSwitch({ id: 'tests', label: 'With tests' });
  const spinner = createSpinner({ label: 'writing files' });
  const done = signal(0);
  const toasts = createToasts({ duration: 1e9 });
  const create = createButton({ id: 'create', label: 'Create', variant: 'primary', onPress: () => done.set(1) });
  return {
    width: 54, height: 15, focus: 'name',
    root: rows([
      createTitleBar({ title: 'new project' }).spec,
      rows([field('name', name), problem(name), field('language', language), tests.spec], { height: '1fr', padding: [0, 2] }),
      { height: 1, padding: [0, 2], get children() { return done.get() === 1 ? [spinner.spec] : [create.spec]; } },
      text(''),
      { float: { x: 'end', y: 'end' }, width: 30, children: [toasts.spec] },
    ]),
    async *play(pilot) {
      const type = async function* (word, ms = 70) {
        for (const char of word) {
          pilot.type(char);
          yield ms;
        }
      };
      yield 500;
      yield* type('My');
      yield 900;
      pilot.press('backspace');
      yield 80;
      pilot.press('backspace');
      yield 80;
      yield* type('my-tool');
      pilot.press('tab');
      yield 400;
      yield* type('ty');
      yield 700;
      pilot.press('right');
      yield 500;
      pilot.press('tab');
      yield 300;
      pilot.press('space');
      yield 500;
      pilot.press('tab');
      yield 500;
      pilot.press('return');
      for (let i = 0; i < 18; i++) {
        await pilot.settle(80);
        yield 80;
      }
      done.set(0);
      toasts.show('my-tool is ready', 'success');
      yield 1500;
    },
  };
};

export const theming = () => {
  const names = ['dracula', 'nord', 'monokai', 'cyberpunk', 'ocean', 'sunset'];
  const at = signal(0);
  return {
    width: 74, height: 13, focus: 'list', styles: () => names[at.get()],
    root: rows([
      createTitleBar({ title: () => names[at.get()] }).spec,
      columns([
        field('themes', createOptionList({ id: 'list', options: themes.list().slice(0, 8), value: 'nord' }), { width: 18, height: 'auto' }),
        rows([
          columns(['primary', 'success', 'warning', 'error'].map((variant) => ({ width: '1fr', children: [createButton({ label: variant, variant }).spec] })), { gap: 1, height: 1 }),
          field('code', createTextArea({ value: 'const area = (r) => {\n  // of a circle\n  return Math.PI * r ** 2;\n};', language: 'js', lineNumbers: true, height: 4 }), { height: 6 }),
          field('volume', createSlider({ value: 60 })),
        ], { width: '1fr', gap: 0, padding: [0, 1] }),
      ], { height: '1fr' }),
      createStatusBar({ left: ['styles: () => name'], right: ['one line'] }).spec,
    ]),
    async *play() {
      for (let i = 0; i < names.length; i++) {
        at.set(i);
        yield 1100;
      }
    },
  };
};

export const overlays = () => {
  const modal = createModal({ id: 'modal', title: 'Delete', content: () => 'Delete 3 files?\nThis cannot be undone.\n\nEnter to go on, Esc to stop', width: 34, open: true });
  const bar = createMenuBar({
    id: 'menu',
    menus: [{ label: 'File', items: [{ id: 'new', label: 'New', hint: 'ctrl+n' }, { id: 'open', label: 'Open…', hint: 'ctrl+o' }] }, { label: 'Edit', items: [{ id: 'undo', label: 'Undo' }] }, { label: 'View', items: [{ id: 'zoom', label: 'Zoom' }] }],
  });
  const tabs = createTabs({ id: 'tabs', tabs: ['notes.md', 'todo.md', 'ideas.md'].map((title) => ({ id: title, title, content: () => `\n # ${title}\n\n - buy bread\n - water the plants\n - finish the release` })) });
  const more = createCollapsible({ title: 'Details', open: true, children: [text('  3 files, 41 kB')] });
  return {
    width: 54, height: 13, focus: 'modal',
    root: rows([bar.spec, tabs.spec, more.spec, bar.dropdown, { float: { x: 'center', y: 'center' }, children: [modal.spec] }]),
  };
};

// ── new in 1.15.0 ────────────────────────────────────────────────────────

const quarters = ['2024', '2025', '2026'].flatMap((year) => ['Q1', 'Q2', 'Q3', 'Q4'].map((q) => `${q} ${year}`));
const shops = ['Lima', 'Huancayo', 'Arequipa', 'Cusco', 'Trujillo', 'Piura', 'Iquitos', 'Tacna', 'Puno', 'Ica', 'Ayacucho', 'Chiclayo'];
const sales = shops.map((shop, i) => ({ shop, by: quarters.map((_, k) => 400 + ((i * 137 + k * 211) % 600) + k * 25) }));

/** Columns and rows that stay while the rest scroll. */
export const pinned = () => {
  const total = { shop: 'Total', by: quarters.map((_, k) => sales.reduce((sum, row) => sum + row.by[k], 0)) };
  const list = createDataTable({
    id: 'sales', fixedColumns: 1, fixedRows: 1, cellSelection: true, gap: 2, rows: [total, ...sales],
    columns: [
      { key: 'shop', title: 'Shop', width: 9, compare: (a, b) => a.shop.localeCompare(b.shop) },
      ...quarters.map((title, k) => ({ key: title, title, width: 9, align: 'right', render: (row) => row.by[k].toLocaleString('en') })),
    ],
  });
  return {
    width: 60, height: 13, focus: 'sales', press: [...Array(6).fill('right'), 'down', 'down', 'down'],
    root: rows([field('sales', list, { height: '1fr' })]),
    async *play(pilot) {
      pilot.press(...Array(6).fill('left'), ...Array(3).fill('up'));
      yield 700;
      for (let i = 0; i < 9; i++) {
        pilot.press('right');
        yield 170;
      }
      for (let i = 0; i < 11; i++) {
        pilot.press('down');
        yield 130;
      }
      yield 600;
      for (let i = 0; i < 9; i++) {
        pilot.press('left');
        yield 110;
      }
      yield 700;
    },
  };
};

const pages = {
  'docs/README.md': `# Handbook

Everything a new shop needs, on a few pages. Start with [the first day](first-day.md) or go straight to [closing up](first-day.md#closing-up).

## Before you open

- Count the till **twice**
- Check the \`status\` page
- Turn the sign

## During the day

| When | What |
|---|---|
| 10:00 | deliveries |
| 13:00 | swap the till |

### If something breaks

Write it down first, then call. The numbers are in [contacts](contacts.md).

## Afterwards

See [closing up](first-day.md#closing-up).`,
  'docs/first-day.md': `# The first day

Somebody will be with you. Nobody expects speed.

## Opening

1. Lights, then alarm
2. Till
3. Doors at nine

## Closing up

Doors first. Then the till, the lights and the alarm, **in that order**.

[Back to the handbook](README.md)`,
  'docs/contacts.md': '# Contacts\n\n- Ana, keys\n- Luis, tills',
};

/** Documents that link to each other. */
export const documents = () => {
  const docs = createMarkdownViewer({ id: 'docs', path: 'docs/README.md', tocWidth: 24, readFile: (path) => pages[path] });
  return {
    width: 78, height: 18, focus: 'docs', press: ['right'],
    root: rows([
      createTitleBar({ title: () => docs.value ?? '' }).spec,
      { border: 'rounded', height: '1fr', children: [docs.spec] },
      createKeyHints({ hints: [{ key: '←→', label: 'links' }, { key: 'enter', label: 'open' }, { key: 'backspace', label: 'back' }, { key: 'n p', label: 'headings' }, { key: 't', label: 'contents' }] }).spec,
    ]),
    async *play(pilot) {
      yield 900;
      for (let i = 0; i < 3; i++) {
        pilot.press('n');
        yield 600;
      }
      pilot.press('home', 'right', 'right');
      yield 900;
      pilot.press('return');
      yield 1300;
      pilot.press('backspace');
      yield 1000;
    },
  };
};

/** Pages of widgets, and a bar that says how long is left. */
export const tabs = () => {
  const jobs = [['images', 30, 2.1], ['reports', 55, 0.9], ['backup', 8, 0.35]].map(([name, value, speed]) => {
    let clock = 0;
    const bar = createProgressBar({ eta: true, now: () => clock });
    for (let i = 1; i <= 6; i++) {
      clock = i * 1000;
      bar.set(value + (i - 6) * speed);
    }
    return { name, bar, step: () => {
      clock += 1000;
      bar.advance(speed);
    } };
  });
  const files = directory().root.children[0];
  const notes = createTextArea({ value: '# to do\n- ship it\n- tell people', language: 'yaml', lineNumbers: true });
  const tabs = createTabs({
    id: 'tabs',
    tabs: [
      { id: 'jobs', title: 'Jobs', content: rows(jobs.map(({ name, bar }) => field(name, bar)), { padding: [1, 1, 0, 1] }) },
      { id: 'files', title: 'Files', content: { padding: [1, 1, 0, 1], children: [files] } },
      { id: 'notes', title: 'Notes', content: { padding: [1, 1, 0, 1], children: [field('notes', notes, { height: '1fr' })] } },
      { id: 'log', title: 'Log', content: () => '\n  nothing yet' },
    ],
  });
  const step = () => jobs.forEach((job) => job.step());
  return {
    width: 60, height: 15, focus: 'tabs', step,
    root: rows([tabs.spec], { padding: [0, 1] }),
    async *play(pilot) {
      const run = async function* (frames) {
        for (let i = 0; i < frames; i++) {
          step();
          yield 160;
        }
      };
      yield* run(9);
      pilot.press('right');
      yield 900;
      pilot.press('right', 'tab');
      yield 500;
      pilot.press('ctrl+end', 'return');
      for (const char of '- rest') {
        pilot.type(char);
        yield 80;
      }
      yield 500;
      pilot.press('ctrl+pageup', 'left');
      yield* run(9);
    },
  };
};

// ── things that move ─────────────────────────────────────────────────────

/** Big letters, eight ways. */
export const banners = () => {
  const words = [['fire', 'fire'], ['decode', 'decode'], ['glitch', 'glitch'], ['wave', 'wave'], ['shine', 'shine'], ['rain', 'rain']];
  const made = words.map(([text, effect]) => createBanner({ text, effect }));
  const cell = (banner, i) => ({
    width: '1fr', height: 10, border: 'rounded', title: `effect: '${words[i][1]}'`, layout: 'rows',
    children: [{ height: '1fr' }, banner.spec, { height: '1fr' }],
  });
  return {
    width: 92, height: 31, title: 'banners',
    root: rows([
      createTitleBar({ title: 'createBanner' }).spec,
      ...[0, 2, 4].map((i) => columns([cell(made[i], i), cell(made[i + 1], i + 1)], { height: 10 })),
    ]),
    async* play() {
      for (const banner of made) banner.pause(true);
      for (let i = 0; i < 70; i++) {
        for (const banner of made) banner.advance(0.08);
        yield 80;
      }
    },
  };
};

/** One animation, drawn four ways. */
export const picture = () => {
  const film = createStage({ mode: 'fine', width: 200, height: 150, paused: true, draw: (p, time) => {
    p.clear(0x1a1838);
    p.disc(100, 74, 70, 0x2f2a66);
    p.disc(100, 74, 58, 0x433a8c);
    const blink = Math.abs(time - 1.6) < 0.12 ? 0 : 1;
    Kaede(p, 96, 76, 43, { time: (time / 3.2) * 2 * Math.PI / 1.1, open: blink, wind: 1, look: Math.sin(time * 2) });
  } });
  const frames = Array.from({ length: 40 }, () => {
    film.advance(0.08);
    film.spec.view({ width: 100, height: 38, focused: false });
    const { width, height, data } = film.pixels;
    return {
      delay: 80,
      pixels: Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_x, x) => {
        const c = data[y * width + x];
        return { r: c >> 16, g: (c >> 8) & 255, b: c & 255 };
      })),
    };
  });
  const made = ['fine', 'blocks', 'ascii', 'braille'].map((mode) => createImage({ id: mode, source: frames, mode, fit: 'cover', paused: true }));
  const cell = (image, mode) => ({ width: '1fr', height: '1fr', border: 'rounded', title: `mode: '${mode}'`, children: [image.spec] });
  return {
    width: 116, height: 43, title: 'createImage',
    root: rows([
      createTitleBar({ title: 'createImage' }).spec,
      columns([cell(made[0], 'fine'), cell(made[1], 'blocks')], { height: '1fr' }),
      columns([cell(made[2], 'ascii'), cell(made[3], 'braille')], { height: '1fr' }),
    ]),
    async* play() {
      for (let i = 0; i < 40; i++) {
        for (const image of made) image.seek(i);
        yield 80;
      }
    },
  };
};

/** A visual novel, two answers long. */
export const story = () => {
  let mood = {};
  const portrait = createStage({ id: 'portrait', mode: 'fine', paused: true, draw: (p, time) => {
    for (let y = 0; y < p.height; y++) p.rect(0, y, p.width, 1, [0x241a4a, 0x35245f, 0x5a2f6e, 0x8a3f6c][Math.floor((y / p.height) * 4)]);
    for (let i = 0; i < 16; i++) p.disc((i * 37 + time * 9) % (p.width + 8) - 4, (i * 53 + time * 6) % p.height, 1, 0xffa8c5, 0.8);
    const talks = !talk.said;
    Kaede(p, p.width * 0.46, p.height * 0.47, p.height * 0.27, {
      time, open: time % 3.4 < 0.12 ? 0 : 1, talk: talks ? 0.5 + 0.5 * Math.sin(time * 16) : 0, wind: 0.6, ...mood,
    });
  } });
  const talk = createDialogue({
    id: 'talk',
    portraitWidth: 38,
    onChoice: (choice) => {
      mood = choice.goto === 'fight' ? { power: 1 } : {};
    },
    lines: [
      { name: 'Kaede', portrait: portrait.spec, text: 'You are late. The gate has been open since midnight, and nobody else came.' },
      { name: 'Kaede', portrait: portrait.spec, text: 'So. What do we do?', choices: [
        { label: 'Close it, quietly.', goto: 'quiet' }, { label: 'Go in.', goto: 'fight' },
      ] },
      { id: 'quiet', name: 'Kaede', portrait: portrait.spec, text: 'Quietly. You have never done anything quietly.', goto: null },
      { id: 'fight', name: 'Kaede', portrait: portrait.spec, text: '...I was hoping you would say that. Stay behind me!', goto: null },
    ],
  });
  talk.spec.height = '1fr';
  const tick = (ms) => {
    talk.advance(ms / 1000);
    portrait.advance(ms / 1000);
    return ms;
  };
  return {
    width: 92, height: 23, focus: 'talk', title: 'createDialogue',
    root: rows([
      createTitleBar({ title: 'the gate' }).spec,
      rows([talk.spec], { height: '1fr', border: 'rounded', padding: [0, 1] }),
      createKeyHints({ hints: [{ key: 'enter', label: 'next' }, { key: '↑ ↓', label: 'choose' }] }).spec,
    ]),
    async* play(pilot) {
      const run = function* (seconds) {
        for (let i = 0; i < seconds * 12.5; i++) yield tick(80);
      };
      yield* run(3.4);
      pilot.press('return');
      yield* run(1.7);
      pilot.press('down');
      yield* run(0.8);
      pilot.press('return');
      yield* run(3);
    },
  };
};

/** Cards, from one column to the next. */
export const kanban = () => {
  const card = (id, title, note) => ({ id, title, note });
  const board = createKanban({ id: 'board', columns: [
    { id: 'todo', title: 'To do', cards: [card('a', 'Dark mode', 'design'), card('b', 'Export to CSV', 'api'), card('c', 'Search as you type', 'web'), card('d', 'Fewer emails', 'talk first')] },
    { id: 'doing', title: 'Doing', limit: 2, cards: [card('e', 'Log in with a key', 'security')] },
    { id: 'review', title: 'Review', cards: [card('f', 'Faster tables', '315 to 41 µs')] },
    { id: 'done', title: 'Done', cards: [card('g', 'Tabs with widgets', 'v1.15.0'), card('h', 'Games', 'v1.15.0')] },
  ] });
  return {
    width: 88, height: 18, focus: 'board', title: 'createKanban',
    root: rows([
      createTitleBar({ title: 'this week' }).spec, board.spec,
      createKeyHints({ hints: [{ key: '← ↑ ↓ →', label: 'choose' }, { key: 'shift+arrow', label: 'move' }, { key: 'enter', label: 'open' }] }).spec,
    ]),
    async* play(pilot) {
      yield 700;
      for (const keys of ['down', 'L', 'L', 'J', 'left', 'left', 'L', 'right', 'K', 'L']) {
        pilot.press(keys);
        yield 520;
      }
      yield 900;
    },
  };
};

/** A year, a day at a time. */
export const activity = () => {
  const data = {};
  for (let i = 0; i < 371; i++) {
    const day = new Date(Date.UTC(2026, 11, 27) - i * 86_400_000);
    const busy = Math.sin(i / 23) + Math.sin(i / 7.3) * 0.7 + Math.sin(i * 12.9898) * 1.3 - (day.getUTCDay() % 6 === 0 ? 1.4 : 0);
    if (busy > -0.4) data[day.toISOString().slice(0, 10)] = Math.ceil((busy + 0.5) * 4);
  }
  const year = createActivity({ id: 'year', data, end: '2026-12-27', describe: (date, count) => `${date} · ${count === 0 ? 'nothing' : `${count} commits`}` });
  return {
    width: 116, height: 13, focus: 'year', title: 'createActivity',
    root: rows([
      createTitleBar({ title: 'a year of commits', right: () => `${year.total} in all` }).spec,
      rows([year.spec], { height: '1fr', border: 'rounded', padding: [0, 1] }),
    ]),
    async* play(pilot) {
      yield 600;
      for (const key of new Array(6).fill('left').concat('up', 'up', 'left', 'left', 'left', 'up', 'left', 'left')) {
        pilot.press(key);
        yield 160;
      }
      yield 1000;
    },
  };
};

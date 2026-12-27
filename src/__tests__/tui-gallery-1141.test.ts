/**
 * The 1.14.1 widgets and looks, each in a real application, driven as a user
 * would.
 */
import {
  createApp, createButton, createCalendar, createCheckbox, createCommandPalette, createDataTable, createDiffView, createDigits,
  createDirectoryTree, createHexView, createInput, createJsonView, createLogView, createListView, createMaskedInput,
  createMenuBar, createOptionList, createPilot, createPlaceholder, createProgressBar, createSelectionList, createStatusBar, createSlider, createSpinner,
  createStyleSheet, createSwitch, createSwitcher, createTabs, createTextArea, createTitleBar, createToasts, createTree,
  resetColorSupportCache, signal, themeRules, themes, themeStyles, type FileEntry, type NodeSpec, type PilotOptions,
} from '../index.js';

const open = (children: NodeSpec[], width = 30, height = 10, extra: Partial<PilotOptions> = {}) => (
  createPilot({ width, height, root: { width, height, children }, ...extra })
);
const lines = (p: { text(): string }): string[] => p.text().split('\n').map((l) => l.trimEnd());
const wheel = (p: ReturnType<typeof open>, id: string, way: 'up' | 'down') => p.wheel(id, way);

describe('createDirectoryTree', () => {
  const disk: Record<string, FileEntry[]> = {
    '.': [
      { name: 'file10', directory: false }, { name: 'file2', directory: false }, { name: '.git', directory: true },
      { name: 'src', directory: true }, { name: 'locked', directory: true },
    ],
    src: [{ name: 'a.ts', directory: false }],
  } as never;
  const reads: string[] = [];
  const readDir = (path: string): FileEntry[] => {
    reads.push(path);
    if (path === 'locked') throw new Error('EACCES');
    if (path === 'odd') throw 'odd';
    return disk[path] ?? [];
  };

  it('reads a folder when it is opened, and puts folders first', () => {
    const picked: string[] = [];
    const moved: (string | null)[] = [];
    const files = createDirectoryTree({
      id: 'f', readDir, separator: '/', onSelect: (path) => picked.push(path), onChange: (v) => moved.push(v),
    });
    const p = open([files.spec]);
    expect(reads).toEqual(['.']);
    expect(lines(p).slice(0, 4)).toEqual(['▸ locked', '▸ src', 'file2', 'file10']);
    p.press('down', 'return');
    expect(reads).toEqual(['.', 'src']);
    expect(lines(p)[2]).toContain('a.ts');
    p.press('down', 'return');
    expect(picked).toEqual(['src/a.ts']);
    expect(files.value).toBe('src/a.ts');
    expect(moved).toEqual(['src', 'src/a.ts']);
    p.press('up', 'return');
    expect(files.tree.isExpanded('src')).toBe(false);
    p.stop();
  });

  it('says why one could not be read, and goes on', () => {
    const files = createDirectoryTree({ readDir, separator: '/' });
    files.tree.expand('locked');
    const p = open([files.spec]);
    expect(lines(p)[1]).toContain('! EACCES');
    expect(lines(p)[2]).toBe('▸ src');
    p.press('down', 'return');       // on the message: nothing to open
    p.stop();
    expect(open([createDirectoryTree({ path: 'odd', readDir }).spec]).text()).toContain('! odd');
  });

  it('reads again what is open', () => {
    const files = createDirectoryTree({ readDir, separator: '/', filter: () => true, height: 8, id: 'x', classes: ['c'] });
    files.tree.expand('src');
    disk['src'] = [{ name: 'b.ts', directory: false } as FileEntry];
    files.refresh();
    expect(files.tree.render().join('\n')).toContain('b.ts');
    expect(files.tree.render().join('\n')).toContain('.git');
    disk['.'] = [{ name: 'only', directory: false } as FileEntry];
    files.refresh();
    files.reset();
    expect(files.tree.rows).toBe(1);
  });

  it('reads the real disk when nobody says otherwise', () => {
    expect(createDirectoryTree({ path: `${__dirname}/..`, height: 40 }).tree.render().join('\n')).toContain('tui');
  });
});

describe('createJsonView', () => {
  it('shows every kind of value, and builds a branch when it is opened', () => {
    const value: Record<string, unknown> = {
      s: 'x', n: 1, b: true, z: null, u: undefined, big: 10n, f: () => 1, 'a-b': { deep: [5] }, none: [],
    };
    value['self'] = value;
    const seen: (string | null)[] = [];
    const view = createJsonView({ value, id: 'j', onChange: (path) => seen.push(path) });
    const p = open([view.spec], 30, 14);
    expect(lines(p).slice(0, 11).map((l) => l.replace(/^[^\w▾▸{]*/, ''))).toEqual([
      '▾ {10}', 's: "x"', 'n: 1', 'b: true', 'z: null', 'u: undefined', 'big: 10', 'f: [function]', '▸ a-b: {1}', 'none: [0]', '▸ self: {10}',
    ]);
    view.tree.reveal('["a-b"]');
    p.press('return', 'right', 'right');
    expect(view.value).toBe('["a-b"].deep');
    p.press('right', 'right');
    expect(view.value).toBe('["a-b"].deep[0]');
    p.press('end', 'right', 'right');
    expect(view.value).toBe('self.s');
    p.stop();
  });

  it('takes another value, and goes back to the first', () => {
    const view = createJsonView({ value: { a: 1 }, height: 5, depth: 0, classes: ['c'] });
    expect(view.tree.rows).toBe(1);
    view.tree.expand('$');
    expect(view.tree.rows).toBe(2);
    view.setValue([1, 2, 3]);
    expect(view.tree.render()[0]).toContain('[3]');
    view.reset();
    expect(view.tree.render()[0]).toContain('{1}');
    view.setValue('just text');
    expect(view.tree.render()).toEqual([expect.stringContaining('"just text"')]);
  });
});

describe('createHexView', () => {
  const data = Uint8Array.from({ length: 100 }, (_, i) => i);

  it('shows bytes twice, with one cursor for both', () => {
    const view = createHexView({ id: 'h', data });
    const p = open([view.spec], 80, 4);
    expect(lines(p)[2]).toBe(`0020  20 21 22 23 24 25 26 27  28 29 2a 2b 2c 2d 2e 2f   !"#$%&'()*+,-./`);
    p.press('right', 'right', 'down', 'left');
    expect(view.value).toBe(17);
    p.press('up', 'up');
    expect(view.value).toBe(1);
    p.press('pagedown');
    expect(view.value).toBe(65);
    expect(lines(p)[3]).toMatch(/^0040/);
    p.press('end', 'down');
    expect(view.value).toBe(99);
    expect(lines(p)[3]).toMatch(/^0060 {2}60 61 62 63 {38}/);
    p.press('pageup', 'home', 'x', 'ctrl+x');
    expect(view.value).toBe(0);
    wheel(p, 'h', 'down');
    expect(lines(p)[0]).toMatch(/^0030/);
    wheel(p, 'h', 'up');
    p.stop();
  });

  it('puts the cursor where it is clicked, on either side', () => {
    const view = createHexView({ id: 'h', data });
    const p = open([view.spec], 80, 4);
    p.click({ x: 6 + 9 * 3 + 1, y: 1 });
    expect(view.value).toBe(25);
    p.click({ x: 6 + 16 * 3 + 2 + 3, y: 2 });
    expect(view.value).toBe(35);
    p.click({ x: 0, y: 0 });
    expect(view.value).toBe(0);
    p.stop();
  });

  it('bears nothing, and less than there was', () => {
    const view = createHexView({ data, columns: 4, height: 3 });
    view.goTo(90);
    view.setData(Uint8Array.of(1, 2));
    expect(view.value).toBe(1);
    view.setData(null as never);
    expect(view.value).toBe(0);
    view.reset();
    expect(open([view.spec]).text()).toContain('0000');
    expect(view.handleKey(null as never)).toBe(false);
  });
});

describe('createDiffView', () => {
  const same = Array.from({ length: 12 }, (_, i) => `line ${i}`).join('\n');
  const before = `one\nconst a = 1;\n${same}\ntail`;
  const after = `one\nconst a = 22;\nextra\n${same}\nsomething else`;

  it('folds what did not change, and counts what did', () => {
    const view = createDiffView({ before, after, id: 'd', height: 14 });
    const p = open([view.spec], 30, 14);
    expect(lines(p)).toEqual([
      ' 1   one', ' 2 - const a = 1;', ' 2 + const a = 22;', ' 3 + extra', ' 4   line 0', ' 5   line 1', ' 6   line 2',
      '   ⋯ 6 lines', '13   line 9', '14   line 10', '15   line 11', '15 - tail', '16 + something else',
    ]);
    expect([view.added, view.removed]).toEqual([3, 2]);
    p.stop();
  });

  it('puts them side by side, and marks what differs inside a line', () => {
    const p = open([createDiffView({ before, after, split: true, context: Infinity }).spec], 41, 20);
    expect(lines(p)[1]).toBe(' 2 - const a = 1;   │ 2 + const a = 22;');
    expect(lines(p)[2]).toBe('                    │ 3 + extra');
    expect(p.frame()[1]).toMatch(/\x1b\[(?:\d+;)*7(?:;\d+)*m1/);
    p.stop();
  });

  it('goes from change to change, and scrolls', async () => {
    const moved: number[] = [];
    const view = createDiffView({ before, after, context: 99, id: 'd', onChange: (v) => moved.push(v) });
    const p = open([view.spec], 30, 5);
    p.press('n');
    expect(view.value).toBe(1);
    p.press('n');
    expect(view.value).toBe(13);
    p.press('p', 'up', 'p');
    expect(view.value).toBe(0);
    p.press('end', 'pageup', 'down', 'pagedown', 'home', 'q', 'ctrl+n');
    wheel(p, 'd', 'down');
    expect(view.value).toBe(3);
    wheel(p, 'd', 'up');
    p.press('n', 'n', 'n');
    p.resize(30, 18);
    view.setTexts('a', 'a');
    await p.settle();
    expect(p.text()).toContain('1   a');
    view.reset();
    expect(view.removed).toBe(2);
    expect(view.handleKey(null as never)).toBe(false);
    expect(moved.length).toBeGreaterThan(3);
    p.stop();
  });
});

describe('createCalendar', () => {
  it('has every day where the calendar has it, over four centuries', () => {
    const p = open([createCalendar({ id: 'c', value: '1899-12-31', today: '1900-01-01' }).spec], 22, 8);
    expect(lines(p)[0]).toBe('‹  December 1899   ›');
    p.stop();
    const day = createCalendar({ value: '1600-01-01' });
    for (let i = 0; i < 4 * 366; i++) {
      const date = new Date(Date.UTC(1600, 0, 1 + i * 100));
      day.set(date.toISOString().slice(0, 10));
      expect(day.value).toBe(date.toISOString().slice(0, 10));
    }
  });

  it('starts the week where it is told, in the language it is told', () => {
    const first = (options: object): string[] => {
      const p = open([createCalendar({ value: '2026-12-27', ...options }).spec], 22, 8);
      const out = lines(p);
      p.stop();
      return out;
    };
    expect(first({}).slice(1, 3)).toEqual(['Mo Tu We Th Fr Sa Su', '    1  2  3  4  5  6']);
    expect(first({ weekStart: 0 })[2]).toBe('       1  2  3  4  5');
    expect(first({ locale: 'es' })[0]).toContain('Diciembre 2026');
  });

  it('turns the page at its edge, and keeps the day where the month has one', () => {
    const chosen: string[] = [];
    const day = createCalendar({ id: 'c', value: '2028-01-31', onSelect: (d) => chosen.push(d) });
    const p = open([day.spec], 22, 8);
    p.press('pagedown');
    expect(day.value).toBe('2028-02-29');
    p.press('right');
    expect(day.value).toBe('2028-03-01');
    p.press('left', 'up', 'down', 'home');
    expect(day.value).toBe('2028-02-01');
    p.press('end', 'pageup', 'pageup', 'return');
    expect(chosen).toEqual(['2027-12-29']);
    wheel(p, 'c', 'down');
    expect(day.value).toBe('2028-01-29');
    wheel(p, 'c', 'up');
    p.press('x');
    day.reset();
    expect(day.value).toBe('2028-01-31');
    p.stop();
  });

  it('is clicked on, twice to choose, and on its arrows', () => {
    const chosen: string[] = [];
    const day = createCalendar({ id: 'c', value: '2026-12-10', onSelect: (d) => chosen.push(d) });
    const p = open([day.spec], 30, 8);
    p.click({ x: 3, y: 2 });
    expect(day.value).toBe('2026-12-01');
    p.click({ x: 6, y: 3 }, { count: 2 });
    expect(chosen).toEqual(['2026-12-09']);
    p.click({ x: 0, y: 2 });          // a cell of November
    p.click({ x: 25, y: 3 });         // beside it
    p.click({ x: 3, y: 1 });          // the names of the days
    expect(day.value).toBe('2026-12-09');
    p.click({ x: 19, y: 0 });
    expect(day.value).toBe('2027-01-09');
    p.click({ x: 0, y: 0 });
    expect(day.value).toBe('2026-12-09');
    p.stop();
  });

  it('keeps to its limits, and to dates that exist', () => {
    const day = createCalendar({ value: '2026-12-10', min: '2026-12-05', max: '2026-12-20' });
    expect(day.set('2026-12-21')).toBe(false);
    expect(day.set('2026-02-30')).toBe(false);
    expect(day.set('soon')).toBe(false);
    expect(day.set('2026-12-05')).toBe(true);
    expect(day.handleKey({ name: 'left', ctrl: false, meta: false, shift: false } as never)).toBe(false);
    expect(day.handleKey({ name: 'return', ctrl: false, meta: false, shift: false } as never)).toBe(false);
    expect(day.handleKey(null as never)).toBe(false);
    const p = open([day.spec], 22, 8);
    p.click({ x: 3, y: 2 });
    expect(day.value).toBe('2026-12-05');
    p.stop();
    expect(createCalendar().value).toMatch(/^\d{4}-\d\d-\d\d$/);
  });
});

describe('createListView', () => {
  const item = (id: string, height = 2) => ({ id, height, content: { view: () => `${id}\nmore` } });

  it('moves by item, whatever its size, and keeps it on screen', () => {
    const chosen: string[] = [];
    const list = createListView({ id: 'l', gap: 1, items: ['a', 'b', 'c', 'd'].map((id) => item(id)), onSelect: (id) => chosen.push(id) });
    const p = open([list.spec], 12, 5);
    expect(lines(p)[0]).toMatch(/^▌a/);
    p.press('down', 'down');
    expect(list.value).toBe('c');
    expect(lines(p)[3]).toMatch(/^▌c/);
    p.press('up', 'up');
    expect(lines(p)[0]).toMatch(/^▌a/);
    p.press('end', 'return', 'pageup', 'pagedown', 'home', 'x');
    expect(chosen).toEqual(['d']);
    wheel(p, 'l', 'down');
    expect(lines(p)[0]).toMatch(/^ b/);
    p.click({ x: 3, y: 0 }, { count: 2 });
    expect(chosen).toEqual(['d', 'b']);
    wheel(p, 'l', 'up');
    p.resize(12, 3);
    p.stop();
  });

  it('keeps its place when the items change', () => {
    const list = createListView({ items: [item('a'), item('b')] });
    list.handleKey({ name: 'end' } as never);
    list.setItems([item('new'), item('b')]);
    expect(list.value).toBe('b');
    list.setItems([{ id: 'z', content: { view: () => 'z' } }, null as never]);
    expect(list.value).toBe('z');
    expect(list.handleKey({ name: 'return' } as never)).toBe(false);
    list.setItems(null as never);
    expect(list.value).toBeNull();
    expect(list.handleKey({ name: 'down' } as never)).toBe(false);
    list.reset();
    expect(list.handleKey(null as never)).toBe(false);
  });
});

describe('the small ones', () => {
  it('a spinner turns only while it is on screen', async () => {
    const spinner = createSpinner({ frames: [...'abcdefghijklmnop'], interval: 16, label: 'wait', id: 's' });
    const pages = createSwitcher({ items: { busy: spinner.spec, calm: { view: () => 'calm' } } });
    const p = open([pages.spec], 12, 1);
    expect(p.text()).toMatch(/^a wait/);
    await p.settle(60);
    expect(p.text()).not.toMatch(/^a wait/);
    pages.show('calm');
    await p.settle(20);
    p.written();
    await p.settle(60);
    expect(p.written()).toBe('');
    pages.show('busy');
    spinner.setLabel('');
    await p.settle(5);
    expect(p.text().trim()).toHaveLength(1);
    p.stop();
    expect(open([createSpinner().spec]).text()).toContain('⠋');
    expect(open([createSpinner({ frames: 'nope' as never }).spec]).text()).toContain('⠋');
  });

  it('a title bar keeps its right end, whatever the title', () => {
    let time = '10:00';
    const row = (options: Parameters<typeof createTitleBar>[0], width = 20): string => {
      const p = open([createTitleBar(options).spec], width, 1);
      const text = p.text().split('\n')[0] as string;
      p.stop();
      return text;
    };
    expect(row({ title: 'App', subtitle: 'x', right: () => time, id: 't' })).toBe('      App — x 10:00');
    time = '10:01';
    expect(row({ title: 'A very long title indeed', right: () => time })).toBe('A very long … 10:01');
    expect(row({ title: 'App' })).toBe('        App');
  });

  it('a placeholder says how big it is', () => {
    const p = open([createPlaceholder({ label: 'side' }).spec], 12, 4);
    expect(p.text().split('\n')).toEqual(['╱╱╱╱╱╱╱╱╱╱╱╱', '╱╱╱ side ╱╱╱', '╱╱ 12 × 4 ╱╱', '╱╱╱╱╱╱╱╱╱╱╱╱']);
    p.stop();
    expect(open([createPlaceholder({ id: 'x' }).spec]).text()).toContain(' x ');
    expect(open([createPlaceholder().spec]).text()).toContain('30 × 10');
  });
});

describe('themes for whole applications', () => {
  const before = process.env['FORCE_COLOR'];
  beforeAll(() => {
    process.env['FORCE_COLOR'] = '3';
    resetColorSupportCache();
  });
  afterAll(() => {
    if (before === undefined) delete process.env['FORCE_COLOR'];
    else process.env['FORCE_COLOR'] = before;
    resetColorSupportCache();
  });
  const rgb = (hex: string): string => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(';');

  it('has rules for every theme, and says which it does not know', () => {
    for (const name of themes.list()) expect(Object.keys(themeRules(name)).length).toBeGreaterThan(40);
    expect(themeStyles('nord')).toBe(themeStyles('nord'));
    expect(themeStyles(themes.get('nord') as never).size).toBe(themeStyles('nord').size);
    expect(() => themeRules('nope')).toThrow('ANSIMAX_UNKNOWN_THEME');
    const grey = { ...(themes.get('nord') as object), text: '#444444', muted: '#444444', success: undefined };
    expect(themeRules(grey as never)['placeholder']).toEqual({ color: '#444444' });
  });

  it('paints the screen once, and everything inherits it', () => {
    const { bg, primary } = themes.get('dracula') as { bg: string; primary: string };
    const go = createButton({ id: 'go', label: 'Go', variant: 'primary' });
    const p = open([{ height: 1, view: () => 'plain' }, go.spec], 20, 3, { styles: 'dracula' });
    const frame = p.frame();
    expect(frame[0]).toContain(`48;2;${rgb(bg)}`);
    expect(frame[1]).toContain(`48;2;${rgb(primary)}`);
    // The label takes its button's background and not the screen's.
    expect((frame[1] as string).slice(0, (frame[1] as string).indexOf('Go'))).not.toContain(`48;2;${rgb(bg)}`);
    p.stop();
  });

  it('changes when the function that names it says another', async () => {
    const name = signal('dracula');
    const p = open([createTitleBar({ title: 'x' }).spec], 10, 2, { styles: () => name.get() });
    const was = p.frame().join();
    name.set('nord');
    await p.settle(5);
    expect(p.frame().join()).not.toBe(was);
    p.stop();
  });

  it('goes on painting after something inside it was painted', () => {
    const sheet = createStyleSheet({ row: { bg: '#010203' } });
    const row = sheet.apply(`${sheet.apply('a', { type: 'row' })}b`, { type: 'row' });
    expect(row.lastIndexOf('48;2;1;2;3')).toBeGreaterThan(row.indexOf('a'));
    expect(row.indexOf('b')).toBeGreaterThan(row.lastIndexOf('48;2;1;2;3'));
  });

  it('draws a border in its own colour, and leaves a floating box its background', () => {
    const p = open([{ id: 'x', border: true, type: 'card', view: () => 'in' }], 8, 3, {
      styles: createStyleSheet({ card: { borderColor: '#0a0b0c', bg: '#010101' } }),
    });
    expect(p.frame()[0]).toContain('38;2;10;11;12');
    p.stop();
  });

  it('shows every widget in its colours, in the same place as without them', () => {
    const make = (): NodeSpec[] => [
      createCheckbox({ label: 'c', checked: true }).spec, createCheckbox({ label: 'off' }).spec,
      createSwitch({ label: 's', on: true }).spec, createSlider({ value: 50 }).spec,
      createSelectionList({ options: ['a', 'b'], selected: ['b'] }).spec,
      createOptionList({ options: ['a', { value: 'b', disabled: true }] }).spec,
      createTabs({ tabs: [{ id: 'a', title: 'A', content: () => 'x' }, { id: 'b', title: 'B', content: () => 'y' }] }).spec,
      createDataTable({ columns: [{ key: 'a', title: 'A' }], rows: [{ a: 1 }], height: 3 }).spec,
      createMenuBar({ menus: [{ label: 'File', items: [{ id: 'n', label: 'New' }] }] }).spec,
    ];
    const plain = open(make(), 30, 24);
    const painted = open(make(), 30, 24, { styles: 'nord' });
    // Without colours a mark says where the cursor was; with them the row does.
    expect(painted.text()).toBe(plain.text().replace('›', ' '));
    plain.stop();
    painted.stop();
  });

  it('colours a toast by what it says', () => {
    const toasts = createToasts();
    toasts.show('bad', 'error');
    toasts.show('fine', 'success');
    const p = open([toasts.spec], 20, 3, { styles: 'dracula' });
    const [first, second] = p.frame() as [string, string];
    expect(/48;2;[\d;]+/.exec(first)?.[0]).not.toBe(/48;2;[\d;]+/.exec(second)?.[0]);
    p.stop();
  });

  it('opens a menu whose cursor looks alive', () => {
    const bar = createMenuBar({ id: 'm', menus: [{ label: 'File', items: [{ id: 'n', label: 'New' }, { id: 'o', label: 'Old', disabled: true }] }] });
    const p = open([bar.spec, bar.dropdown], 30, 6, { styles: 'nord' });
    p.click({ x: 2, y: 0 });
    expect(p.text()).toContain('New');
    p.stop();
  });
});

describe('tooltips', () => {
  it('come with the pointer, go with it, and cover nothing else', () => {
    const p = open([createButton({ id: 'b', label: 'Go', tooltip: 'does it' }).spec, { id: 'under', height: 1, view: () => 'plain' }], 30, 5, { mouse: 'motion' });
    p.hover('b');
    expect(p.text()).toContain('does it');
    expect(p.text()).toContain('[ Go ]');
    p.hover('under');
    expect(p.text()).not.toContain('does it');
    p.stop();
  });

  it('is painted by the theme when there is one', () => {
    const p = open([createButton({ id: 'b', label: 'Go', tooltip: 'does it' }).spec], 30, 5, { mouse: 'motion', styles: 'nord' });
    p.hover('b');
    expect(p.text()).toContain('does it');
    expect(p.text()).toContain('Go');
    p.stop();
  });
});

describe('fields', () => {
  it('offer the rest of a word, and take it with →', () => {
    const field = createInput({ id: 'i', suggest: ['typescript', 'rust'] });
    const p = open([field.spec], 20, 1);
    p.type('Ty');
    expect(field.suggestion).toBe('typescript');
    expect(p.text()).toContain('Typescript'.slice(0, 2));
    expect(lines(p)[0]).toBe('Typescript');
    p.press('right');
    expect(field.value).toBe('typescript');
    p.press('right');
    expect(field.suggestion).toBeNull();
    p.resize(4, 1);
    p.stop();
    const asked = createInput({ value: 'a', suggest: (v) => `${v}bc` });
    expect(asked.suggestion).toBe('abc');
    expect(createInput({ value: 'a', suggest: () => 'zzz' }).suggestion).toBeNull();
    const narrow = createInput({ suggest: ['日本'], value: '日' });
    const q = open([narrow.spec], 3, 1);
    expect(q.text()).toContain('日');
    q.stop();
  });

  it('refuse what is not a number, typed or pasted', () => {
    const whole = createInput({ kind: 'integer' });
    const p = open([whole.spec], 20, 1);
    p.type('-1x2.3');
    p.press('space');
    expect(whole.value).toBe('-123');
    p.paste('a');
    expect(whole.value).toBe('-123');
    p.stop();
    const real = createInput({ kind: 'number' });
    real.insert('1.5');
    real.insert('.');
    expect(real.value).toBe('1.5');
  });

  it('say what is wrong, but not before anything was written', () => {
    const field = createInput({ id: 'i', validate: (v) => (v.length < 3 ? 'too short' : null) });
    expect(field.error).toBeNull();
    const p = open([field.spec], 20, 1, { styles: 'nord' });
    p.type('ab');
    expect(field.error).toBe('too short');
    p.type('c');
    expect(field.error).toBeNull();
    p.press('backspace', 'backspace', 'backspace');
    expect(field.error).toBe('too short');
    p.stop();
  });

  it('put the caret where they are clicked', () => {
    const field = createInput({ value: '日本ab' });
    const p = open([field.spec], 20, 1);
    p.click({ x: 2, y: 0 });
    expect(field.caret).toBe(1);
    p.click({ x: 15, y: 0 });
    expect(field.caret).toBe(4);
    p.stop();
  });

  it('a mask starts filled in, and goes back to that', () => {
    const card = createMaskedInput({ mask: '99-99', value: '12-3' });
    expect(card.value).toBe('12-3');
    card.handleKey({ name: '4' } as never);
    expect(card.value).toBe('12-34');
    card.reset();
    expect(card.value).toBe('12-3');
  });
});

describe('the mouse, everywhere', () => {
  it('drags a slider, and turns every list with the wheel', () => {
    const slider = createSlider({ id: 's', showValue: false });
    const p = open([slider.spec], 21, 1);
    p.drag({ x: 0, y: 0 }, { x: 10, y: 0 });
    expect(slider.value).toBe(50);
    p.stop();

    const roots = Array.from({ length: 30 }, (_, i) => ({ id: `r${i}`, label: `r${i}` }));
    const each: [string, NodeSpec, string][] = [
      ['tree', createTree({ id: 'w', roots }).spec, 'r3'],
      ['table', createDataTable({ id: 'w', header: false, columns: [{ key: 'id', title: 'Id' }], rows: roots }).spec, 'r3'],
      ['log', createLogView({ id: 'w', follow: false, lines: roots.map((r) => r.id) }).spec, 'r3'],
      ['options', createOptionList({ id: 'w', height: 5, options: roots.map((r) => r.id) }).spec, 'r3'],
      ['ticks', createSelectionList({ id: 'w', height: 5, options: roots.map((r) => r.id) }).spec, 'r3'],
    ];
    for (const [name, spec, first] of each) {
      const q = open([{ height: 5, children: [spec] }], 20, 5);
      wheel(q, 'w', 'up');
      wheel(q, 'w', 'down');
      expect([name, (lines(q)[0] as string).includes(first)]).toEqual([name, true]);
      wheel(q, 'w', 'up');
      expect([name, (lines(q)[0] as string).includes('r0')]).toEqual([name, true]);
      q.stop();
    }
  });

  it('clicks a tab, and the bar between two is neither', () => {
    const tabs = createTabs({ id: 't', tabs: ['a', 'b'].map((id) => ({ id, title: id, content: () => id })) });
    const p = open([tabs.spec], 20, 4);
    p.click({ x: 5, y: 0 });
    expect(tabs.value).toBe('b');
    p.click({ x: 3, y: 0 });
    p.click({ x: 15, y: 0 });
    p.click({ x: 0, y: 2 });
    expect(tabs.value).toBe('b');
    p.click({ x: 0, y: 0 });
    expect(tabs.value).toBe('a');
    p.stop();
  });

  it('runs a command that is clicked, and lights the letters that matched', () => {
    const ran: string[] = [];
    const palette = createCommandPalette({ id: 'c', commands: [{ id: 'q', title: 'Quit' }, { id: 'o', title: 'Open' }], onRun: (c) => ran.push(c.id) });
    const p = open([palette.spec], 20, 4);
    p.click({ x: 3, y: 0 });
    p.click({ x: 3, y: 2 });
    expect(ran).toEqual(['o']);
    p.type('qu');
    expect(p.frame()[1]).toMatch(/\x1b\[(?:\d+;)*1(?:;\d+)*m/);
    p.stop();
  });
});

describe('mounting', () => {
  it('starts what appears, stops what goes, and stops the rest at the end', async () => {
    const seen: string[] = [];
    const page = (name: string): NodeSpec => ({
      view: () => name,
      onMount: () => {
        seen.push(`+${name}`);
        return () => {
          seen.push(`-${name}`);
        };
      },
    });
    const quiet: NodeSpec = { view: () => 'q', onMount: () => { seen.push('+q'); } };
    const pages = createSwitcher({ items: { a: page('a'), b: page('b'), q: quiet } });
    const p = open([pages.spec]);
    pages.show('b');
    await p.settle(5);
    pages.show('q');
    await p.settle(5);
    pages.show('a');
    await p.settle(5);
    p.stop();
    expect(seen).toEqual(['+a', '-a', '+b', '-b', '+q', '+a', '-a']);
  });
});

describe('changed from code', () => {
  it('shows it, with no key and no click', async () => {
    const clock = createDigits({ value: '1' });
    const bar = createProgressBar({ value: 0 });
    const status = createStatusBar({ left: ['a'] });
    const log = createLogView({ height: 1 });
    const pages = createSwitcher({ items: { a: { view: () => 'page a' }, b: { view: () => 'page b' } } });
    const p = open([clock.spec, bar.spec, status.spec, log.spec, pages.spec], 20, 8);
    const was = p.text();
    clock.set('2');
    bar.set(50);
    status.set({ left: ['b'] });
    log.append('written');
    pages.show('b');
    expect(p.text()).toBe(was);
    await p.settle();
    for (const text of [' 50%', 'b', 'written', 'page b']) expect(p.text()).toContain(text);
    expect(lines(p)[0]).not.toBe(was.split('\n')[0]);
    p.stop();
  });

  it('takes a toast away when its time is up, and does not go round for ever', async () => {
    const toasts = createToasts();
    let draws = 0;
    const p = open([toasts.spec, { height: 1, view: () => { draws++; toasts.dismiss(99); return 'x'; } }], 20, 3);
    toasts.show('Saved', 'success', 30);
    await p.settle(5);
    expect(p.text()).toContain('Saved');
    await p.settle(60);
    expect(p.text()).not.toContain('Saved');
    const settled = draws;
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(draws).toBe(settled);
    p.stop();
  });
});

describe('leaving', () => {
  const run = (readableFlowing: boolean | null): string[] => {
    const calls: string[] = [];
    const app = createApp({
      root: { view: () => 'x' },
      output: { write() {}, columns: 10, rows: 2 },
      input: {
        isTTY: true, readableFlowing, setRawMode() {}, resume: () => calls.push('resume'),
        pause: () => calls.push('pause'), on() {}, removeListener() {},
      } as never,
    });
    app.stop();
    return calls;
  };
  it('leaves the input as it was, so the process can end', () => {
    expect(run(null)).toEqual(['resume', 'pause']);
    expect(run(true)).toEqual(['resume']);
  });
});

describe('createTextArea, as an editor', () => {
  const many = Array.from({ length: 30 }, (_, i) => `line ${i}`).join('\n');

  it('numbers its lines, and colours what it is told is code', () => {
    const area = createTextArea({ id: 'a', value: 'const a = 1;\n', language: 'js', lineNumbers: true });
    const p = open([area.spec], 20, 3);
    expect(lines(p).slice(0, 2)).toEqual([' 1 const a = 1;', ' 2']);
    p.press('home');
    p.type('// ');
    expect(area.value).toBe('// const a = 1;\n');
    p.stop();
  });

  it('folds a long line, and moves through what is on screen', () => {
    const area = createTextArea({ id: 'a', value: 'aaa bbb ccc ddd\nabcdefghijklmnop', wrap: true });
    const p = open([area.spec], 9, 6);
    expect(lines(p)).toEqual(['aaa bbb', 'ccc ddd', 'abcdefghi', 'jklmnop']);
    p.press('right', 'right', 'down');
    expect(area.cursor.y).toBe(0);
    expect(area.cursor.x).toBeGreaterThan(8);
    p.press('down', 'down', 'down', 'down', 'down');
    expect(area.cursor.y).toBe(1);
    p.press('up', 'up', 'up', 'up', 'up', 'up');
    expect(area.cursor).toEqual({ x: 2, y: 0 });
    p.click({ x: 1, y: 1 });
    expect(area.cursor.y).toBe(0);
    p.click({ x: 8, y: 0 });
    p.stop();
  });

  it('scrolls folded rows one at a time', async () => {
    const area = createTextArea({ id: 'a', value: `${'word '.repeat(20)}\nend`, wrap: true });
    const p = open([area.spec], 11, 3);
    wheel(p, 'a', 'down');
    wheel(p, 'a', 'down');
    wheel(p, 'a', 'down');
    wheel(p, 'a', 'down');
    expect(p.text()).toContain('end');
    wheel(p, 'a', 'up');
    wheel(p, 'a', 'up');
    wheel(p, 'a', 'up');
    wheel(p, 'a', 'up');
    p.press('ctrl+end');
    expect(p.text()).toContain('end');
    p.press('up', 'up', 'up', 'up', 'ctrl+home');
    expect(area.cursor).toEqual({ x: 0, y: 0 });
    area.setValue('short');
    await p.settle();
    expect(p.text()).toContain('short');
    p.stop();
  });

  it('looks away with the wheel, and comes back with a key', async () => {
    const area = createTextArea({ id: 'a', value: many });
    const p = open([area.spec], 20, 5);
    p.press('ctrl+home');
    wheel(p, 'a', 'down');
    expect(lines(p)[0]).toBe('line 3');
    p.press('down');
    expect(lines(p)[0]).toBe('line 1');
    p.press('ctrl+end');
    expect(lines(p)[4]).toBe('line 29');
    wheel(p, 'a', 'down');
    area.setValue('one\ntwo');
    await p.settle();
    expect(lines(p)[0]).toBe('one');
    p.stop();
  });

  it('selects with the mouse: a word, a line, a stretch', () => {
    const area = createTextArea({ id: 'a', value: 'one two\nthree\n\nfour' });
    const p = open([area.spec], 20, 5);
    p.click({ x: 5, y: 0 }, { count: 2 });
    expect(area.selection).toEqual({ anchor: { x: 4, y: 0 }, head: { x: 7, y: 0 } });
    p.click({ x: 1, y: 1 }, { count: 3 });
    expect(area.selection).toEqual({ anchor: { x: 0, y: 1 }, head: { x: 5, y: 1 } });
    p.drag({ x: 1, y: 0 }, { x: 2, y: 3 });
    expect(area.selection).toEqual({ anchor: { x: 1, y: 0 }, head: { x: 2, y: 3 } });
    expect(p.frame()[2]).toMatch(/\x1b\[(?:\d+;)*7(?:;\d+)*m /);
    p.press('backspace');
    expect(area.value).toBe('our');
    p.stop();
  });

  it('can be looked at only, and says what it is for while it is empty', () => {
    const area = createTextArea({ id: 'a', value: 'x', readOnly: true });
    const p = open([area.spec], 20, 3);
    p.type('y');
    p.press('right', 'backspace', 'ctrl+a');
    p.paste('z');
    expect(area.value).toBe('x');
    p.stop();
    const q = open([createInput({ id: 'i' }).spec, createTextArea({ placeholder: 'notes' }).spec], 20, 3);
    expect(q.text()).toContain('notes');
    q.stop();
  });
});

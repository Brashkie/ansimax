/** 1.15.0: tabs of widgets, tables that scroll sideways, documents, time left. */
import {
  createDataTable, createETA, createInput, createMarkdownView, createMarkdownViewer, createOptionList, createPilot,
  createProgressBar, createTabs, createTextArea, markdown, splitStyles, stripAnsi, visibleLen, type NodeSpec,
  type PilotOptions,
} from '../index.js';

const open = (children: NodeSpec[], width = 40, height = 10, extra: Partial<PilotOptions> = {}) => (
  createPilot({ width, height, root: { width, height, children }, ...extra })
);
const lines = (p: { text(): string }): string[] => p.text().split('\n').map((l) => l.trimEnd());

describe('createTabs, with widgets for pages (v1.15.0)', () => {
  const make = () => {
    const name = createInput({ id: 'name' });
    const list = createOptionList({ id: 'list', options: ['one', 'two'] });
    const tabs = createTabs({
      id: 'tabs',
      tabs: [
        { id: 'form', title: 'Form', content: name.spec },
        { id: 'list', title: 'List', content: { children: [list.spec] } },
        { id: 'text', title: 'Text', content: () => 'only\ntext' },
        { id: 'off', title: 'Off', content: () => '', disabled: true },
      ],
    });
    return { name, list, tabs };
  };

  it('puts the page in the tree, with its state and its keys', () => {
    const { name, list, tabs } = make();
    const p = open([tabs.spec]);
    expect(p.app.focused()).toBe('tabs');
    expect(lines(p)[0]).toBe('[Form]│ List │ Text │ ···');
    p.press('tab');
    p.type('Ada');
    expect(name.value).toBe('Ada');
    p.press('left');                       // the field's arrow, not the strip's
    expect(tabs.value).toBe('form');
    p.app.focus('tabs');
    p.press('right', 'tab', 'down');
    expect(list.value).toBe('two');
    p.click({ x: 1, y: 0 });
    expect(tabs.value).toBe('form');
    expect(lines(p)[2]).toBe('Ada');
    p.stop();
  });

  it('changes page from inside one, and leaves focus on the strip', () => {
    const { tabs } = make();
    const after = createInput({ id: 'after' });
    const p = open([createInput({ id: 'first' }).spec, tabs.spec, after.spec]);
    p.app.focus('name');
    p.press('ctrl+pagedown');
    expect([tabs.value, p.app.focused()]).toEqual(['list', 'tabs']);
    p.press('right');
    expect(lines(p).slice(3, 5)).toEqual(['only', 'text']);
    p.click({ x: 0, y: 4 });
    p.click({ x: 1, y: 2 });
    p.app.focus('tabs');
    p.press('ctrl+pageup', 'ctrl+x', 'up');
    expect(tabs.value).toBe('list');
    p.stop();
  });

  it('opens and closes tabs, staying where it was if it can', () => {
    const seen: string[] = [];
    const tabs = createTabs({ id: 't', tabs: [], onChange: (id) => seen.push(id) });
    const p = open([tabs.spec]);
    const file = (id: string) => ({ id, title: id, content: createTextArea({ value: `in ${id}` }).spec });
    const [a, b] = [file('a'), file('b')];
    tabs.setTabs([a, b]);
    tabs.select('b');
    tabs.setTabs([file('z'), b]);
    expect(tabs.value).toBe('b');
    p.app.redraw();
    expect(lines(p)[2]).toBe('in b');
    tabs.setTabs([a]);
    tabs.setTabs(null as never);
    expect(seen).toEqual(['a', 'b', 'a', '']);
    tabs.reset();
    p.stop();
    const text = createTabs({ tabs: [{ id: 'a', title: 'A', content: () => 'x' }] });
    expect(() => text.setTabs([a])).toThrow('ANSIMAX_TABS_TEXT');
    text.setTabs([{ id: 'b', title: 'B', content: () => 'y' }]);
    expect(text.render()[2]).toBe('y');
    text.reset();
    expect(text.value).toBe('b');
  });

  it('keeps the active tab on a strip that is too short, and has arrows to click', () => {
    const tabs = createTabs({ id: 't', tabs: Array.from({ length: 9 }, (_, i) => ({ id: `${i}`, title: `tab${i}`, content: () => '' })) });
    const p = open([tabs.spec], 20, 4);
    expect(lines(p)[0]).toBe('[tab0]│ tab1 │ tab2›');
    p.click({ x: 19, y: 0 });
    expect(tabs.value).toBe('1');
    p.press('left');
    for (let i = 1; i < 9; i++) {
      p.press('right');
      expect(lines(p)[0]).toContain(`[tab${i}]`);
      expect(visibleLen(lines(p)[0] as string)).toBeLessThanOrEqual(20);
    }
    p.click({ x: 0, y: 0 });
    expect(tabs.value).toBe('7');
    p.click({ x: 19, y: 0 });
    expect(tabs.value).toBe('8');
    const at = (lines(p)[0] as string).indexOf('tab7');
    p.click({ x: at, y: 0 });
    expect(tabs.value).toBe('7');
    p.press('right', 'right');
    expect(lines(p)[0]).toBe('[tab0]│ tab1 │ tab2›');
    p.stop();
    expect(open([createTabs({ tabs: [{ id: 'x', title: 'a very long title', content: () => '' }, { id: 'y', title: 'b', content: () => '' }] }).spec], 8, 3).text()).toContain('›');
  });
});

describe('createDataTable, sideways (v1.15.0)', () => {
  const columns = ['a', 'b', 'c', 'd', 'e', 'f'].map((key) => ({ key, title: key.toUpperCase(), width: 6, align: 'right' as const }));
  const rows = Array.from({ length: 8 }, (_, i) => ({ a: `r${i}`, b: 1000 + i, c: 2000 + i, d: 3000 + i, e: 4000 + i, f: 5000 + i }));

  it('reaches every column, and never shows half a number', () => {
    const table = createDataTable({ id: 't', columns, rows });
    const p = open([table.spec], 24, 5);
    expect(table.firstColumn).toBe('a');
    const seen = new Set<string>();
    for (let i = 0; i < 8; i++) {
      for (const text of lines(p).slice(1).join(' ').split(/\s+/)) seen.add(text);
      p.press('right');
    }
    for (const text of seen) expect(text).toMatch(/^(r\d|[1-5]00\d|\d*…|)$/);
    expect(seen.has('5000')).toBe(true);
    expect(table.firstColumn).toBe('d');
    p.press('left', 'left', 'left', 'left');
    expect(table.firstColumn).toBe('a');
    p.stop();
  });

  it('keeps the fixed columns, and the fixed rows under the header', () => {
    const table = createDataTable({
      id: 't', fixedColumns: 1, fixedRows: 1, cellSelection: true, rows,
      columns: columns.map((c) => ({ ...c, compare: (x: { b: number }, y: { b: number }) => x.b - y.b })),
    });
    const p = open([table.spec], 28, 5);
    expect(table.value.index).toBe(1);
    table.sortBy('b', 'desc');
    p.press('home');
    expect(lines(p)[1]).toMatch(/r0│ +1000/);
    expect(lines(p)[2]).toMatch(/r7│/);
    p.press('right', 'right', 'right', 'right', 'right');
    expect(table.value.column).toBe('f');
    expect(lines(p)[1]).toMatch(/^ +r0│ +\d000 +\d000 +5000$/);
    p.press('end');
    expect(lines(p)[4]).toMatch(/r1│/);
    expect(lines(p)[1]).toMatch(/r0│/);
    const index = table.value.index;
    p.click({ x: 3, y: 1 });
    expect(table.value.index).toBe(index);      // a fixed row is not chosen
    p.click({ x: 3, y: 2 });
    expect(table.value.column).toBe('a');
    p.click({ x: 10, y: 2 });
    expect(table.value.column).toBe('d');
    p.stop();
  });

  it('goes to a column by name', () => {
    const table = createDataTable({ columns, rows, width: 24, fixedColumns: 1 });
    expect(table.scrollToColumn('f')).toBe(true);
    expect(table.firstColumn).toBe('e');
    expect(table.scrollToColumn('b')).toBe(true);
    expect(table.firstColumn).toBe('b');
    expect(table.scrollToColumn('a')).toBe(false);
    expect(table.scrollToColumn('nope')).toBe(false);
    table.scrollToColumn('f');
    table.reset();
    expect(table.firstColumn).toBe('b');
    expect(createDataTable({ columns: [], rows: [] }).firstColumn).toBeNull();
  });

  it('keeps fewer fixed columns than it was asked rather than hide the rest', () => {
    const table = createDataTable({ columns, rows, width: 16, fixedColumns: 5 });
    table.scrollToColumn('f');
    expect(table.render()[1]).toMatch(/r0│ +5000/);
    expect((table.render()[1] as string).length).toBeLessThanOrEqual(16);
    expect(createDataTable({ columns, rows, width: 80, fixedColumns: 1 }).render()[0]).not.toContain('│');
    expect(createDataTable({ columns, rows, width: 16, gap: 0, fixedColumns: 1 }).render()[0]).toHaveLength(16);
    expect(createDataTable({ columns, rows: [], fixedRows: 3 }).value.row).toBeNull();
  });

  it('keeps the fixed rows when the rows change', () => {
    const table = createDataTable({ columns: columns.slice(0, 2), rows, width: 20, fixedRows: 2, height: 5, header: false });
    table.handleKey({ name: 'down' } as never);
    table.setRows([{ a: 'x', b: 1 }, { a: 'y', b: 2 }, rows[3]] as never);
    expect(table.value.index).toBe(2);
    expect(table.render().map((r) => r.trim().split(/ +/)[0])).toEqual(['x', 'y', 'r3']);
  });
});

describe('time left (v1.15.0)', () => {
  it('is worked out from the last steps, and counts down between them', () => {
    let clock = 0;
    const bar = createProgressBar({ eta: true, now: () => clock });
    expect(bar.remaining).toBe(Number.POSITIVE_INFINITY);
    clock = 60_000;                       // it stood still before starting
    for (let i = 1; i <= 5; i++) {
      bar.set(i * 10);
      clock += 1000;
    }
    clock -= 1000;
    expect(bar.remaining).toBeCloseTo(5000);
    clock += 1500;
    expect(bar.remaining).toBeCloseTo(3500);
    clock += 60_000;
    expect(bar.remaining).toBe(0);        // late, and not below nothing
    bar.set(100);
    expect(bar.remaining).toBe(0);
    bar.set(0);
    expect(bar.remaining).toBe(Number.POSITIVE_INFINITY);
  });

  it('says it in the bar, in a width that holds still', async () => {
    let clock = 0;
    const at = (speed: number, total: number): string => {
      const bar = createProgressBar({ total, eta: true, percent: false, now: () => clock });
      bar.set(speed);
      clock += 1000;
      bar.set(speed * 2);
      const p = open([bar.spec], 20, 1);
      const text = p.text();
      p.stop();
      return text.trim().split(/ +/).pop() as string;
    };
    expect(at(1, 10)).toBe('8s');
    expect(at(1, 67)).toBe('1:05');
    expect(at(1, 7382)).toBe('2:03:00');
    const bar = createProgressBar({ eta: true });
    const p = open([bar.spec], 20, 1);
    expect(p.text()).toMatch(/0% +--$/);
    p.stop();
  });

  it('is drawn again every second while there is work going on', async () => {
    jest.useFakeTimers();
    try {
      const bar = createProgressBar({ eta: true });
      const p = open([bar.spec], 24, 1);
      p.written();
      await jest.advanceTimersByTimeAsync(3000);
      expect(p.written()).toBe('');
      bar.set(10);
      await jest.advanceTimersByTimeAsync(1000);
      bar.set(20);
      await jest.advanceTimersByTimeAsync(1);
      expect(p.text()).toMatch(/8s$/);
      await jest.advanceTimersByTimeAsync(3000);
      expect(p.text()).toMatch(/[56]s$/);
      p.stop();
    } finally {
      jest.useRealTimers();
    }
    let t = 0;
    const eta = createETA({ total: 10, now: () => t });
    eta.update(0);
    t = 1000;
    eta.update(5);
    expect(eta.remainingMs()).toBe(1000);
  });
});

describe('splitStyles', () => {
  it('closes and opens again what goes over the end of a row', () => {
    expect(splitStyles(['\x1b[1mone', 'two\x1b[0m', 'three'])).toEqual(['\x1b[1mone\x1b[0m', '\x1b[1mtwo\x1b[0m', 'three']);
    const link = '\x1b]8;;http://a\x07';
    expect(splitStyles([`${link}one`, 'two\x1b]8;;\x07.'])).toEqual([`${link}one\x1b]8;;\x1b\\`, `${link}two\x1b]8;;\x07.`]);
  });
});

describe('Markdown that folds (v1.15.0)', () => {
  const words = 'the quick brown fox jumps over **the lazy dog and** goes on to [a page with a long name](other.md) and back home';
  const source = `# ${words}\n\n${words}\n\n- ${words}\n  - [ ] ${words}\n\n> ${words}\n\n1. ${words}\n\n\`\`\`js\nconst value = 'something rather long 日本語 indeed';\n\`\`\`\n\n| a | b |\n|---|---|\n| x | ${words} |\n\nNote[^1].\n\n<p>${words}</p>\n\n## ${words}\n\n### End\n\n[^1]: ${words}`;

  it('is no wider than it was told, and loses no word', () => {
    const plain = (text: string): string => stripAnsi(text).replace(/[\s│╭╮╰╯─├┤┬┴┼]+/g, ' ');
    for (const width of [24, 31, 50, 77]) {
      const out = markdown.render(source, { width, wrap: true });
      expect(Math.max(...out.split('\n').map(visibleLen))).toBeLessThanOrEqual(width);
      expect(plain(out).match(/quick/g)).toHaveLength(10);
      expect(plain(out).match(/home/g)).toHaveLength(10);
    }
  });

  it('is what it was when nobody asks', () => {
    expect(markdown.render(words, { width: 20 })).not.toContain('\n');
    expect(markdown.render('', { wrap: true })).toBe('');
  });

  it('knows the row of each heading, whatever the words before it', () => {
    const view = createMarkdownView({ source: 'The plan is below.\n\n# The plan\n\ntext\n\n## The plan' });
    expect(view.headings.map((h) => h.row)).toEqual([2, 6]);
  });
});

describe('links in a document (v1.15.0)', () => {
  const source = `# Top\n\nGo to [one place that is long](one.md) or [two](two.md).\n\n${'line\n\n'.repeat(12)}Last: [three](three.md)`;

  it('finds a folded link as one, and follows it from either row', () => {
    const went: string[] = [];
    const view = createMarkdownView({ id: 'v', source, onLink: (url) => went.push(url) });
    const p = open([view.spec], 24, 6);
    expect(view.links.map((l) => l.url)).toEqual(['one.md', 'two.md', 'three.md']);
    expect(view.links[0]?.parts.length).toBe(2);
    p.click({ x: 1, y: view.links[0]?.parts[1]?.row ?? -1 });
    expect(went).toEqual(['one.md']);
    expect(view.link).toBe(0);
    p.click({ x: 0, y: 0 });
    expect(went).toHaveLength(1);
    p.stop();
  });

  it('steps from link to link, bringing them into view', () => {
    const went: string[] = [];
    const view = createMarkdownView({ id: 'v', source, onLink: (url) => went.push(url) });
    const p = open([view.spec], 24, 6);
    p.press('return');
    p.press('right', 'right', 'return', 'right');
    expect(went).toEqual(['two.md']);
    expect(view.link).toBe(2);
    expect(p.text()).toContain('three');
    p.press('right');
    expect(view.link).toBe(2);
    p.press('home', 'right');
    expect(view.link).toBe(0);
    p.press('end', 'pageup', 'pageup', 'left');
    expect(view.link).toBe(1);
    p.press('end', 'left');
    expect(view.link).toBe(2);
    p.press('pageup', 'pageup', 'right');
    expect(view.link).toBe(2);
    p.press('home', 'left');
    view.reset();
    expect(view.link).toBe(-1);
    expect(view.handleKey({ name: 'left' } as never)).toBe(true);
    p.stop();
    expect(createMarkdownView({ source: 'none' }).handleKey({ name: 'right' } as never)).toBe(false);
    const quiet = createMarkdownView({ id: 'q', source: '[x](y)' });
    const q = open([quiet.spec], 10, 2);
    q.click({ x: 0, y: 0 });
    expect(quiet.link).toBe(0);
    q.stop();
  });

  it('fills its box, scrolls with the wheel, and knows what is being read', () => {
    const view = createMarkdownView({ id: 'v', source: `# A\n\n${'x\n\n'.repeat(10)}## B\n\ny\n\n## C` });
    const p = open([view.spec], 20, 8);
    expect(lines(p)).toHaveLength(7);
    p.wheel('v', 'down');
    expect(view.value).toBe(3);
    expect(view.heading).toBe(0);
    p.press('p');
    expect(view.value).toBe(0);
    p.press('n', 'n');
    expect(view.heading).toBe(2);         // too near the end to be on top, and read all the same
    p.press('n');
    expect(view.heading).toBe(2);
    p.press('p');
    expect(view.heading).toBe(1);
    p.wheel('v', 'up');
    p.resize(20, 40);
    expect(view.scrollTo(99)).toBe(false);
    p.stop();
    expect(createMarkdownView({ source: 'x' }).heading).toBe(-1);
    expect(createMarkdownView({ source: 'x', height: 3 }).spec.height).toBe(3);
  });
});

describe('createMarkdownViewer (v1.15.0)', () => {
  const files: Record<string, string> = {
    'docs/a.md': `# A page\n\nSee [b](sub/b.md#the-end), [here](#more-things), [web](https://x.org), [gone](nope.md), [bad](#nowhere).\n\n${'text\n\n'.repeat(12)}## More things!\n\n### Deep\n\n## More things!`,
    'docs/sub/b.md': `# B page\n\n[up](../a.md) [space](my%20file.md) [odd](100%.md)\n\n${'text\n\n'.repeat(12)}## The end`,
    'docs/sub/my file.md': 'no headings',
  };
  const make = (extra = {}) => {
    const seen: (string | null)[] = [];
    const opened: string[] = [];
    const docs = createMarkdownViewer({
      id: 'd', path: 'docs/a.md', tocWidth: 16,
      readFile: (path) => {
        const text = files[path];
        if (text === undefined) throw new Error(`ENOENT\n${path}`);
        return text;
      },
      onOpen: (url) => opened.push(url), onChange: (path) => seen.push(path), ...extra,
    });
    const p = open([docs.spec], 60, 10);
    p.app.focus('d');
    return { docs, seen, opened, p };
  };

  it('opens links from where the document is, and comes back to the row it left', () => {
    const { docs, seen, p } = make();
    p.press('down', 'down');
    docs.go('sub/b.md#the-end');
    p.app.redraw();
    expect(docs.value).toBe('docs/sub/b.md');
    expect(docs.view.heading).toBe(1);
    expect(docs.go('../a.md')).toBe(true);
    p.press('backspace');
    expect(docs.view.value).toBeGreaterThan(0);
    p.press('backspace');
    expect([docs.value, docs.view.value]).toEqual(['docs/a.md', 2]);
    expect(docs.back()).toBe(false);
    p.press('alt+right');
    expect(docs.value).toBe('docs/sub/b.md');
    p.press('alt+left');
    expect(docs.forward()).toBe(true);
    expect(seen).toEqual(['docs/sub/b.md', 'docs/a.md', 'docs/sub/b.md', 'docs/a.md', 'docs/sub/b.md', 'docs/a.md', 'docs/sub/b.md']);
    docs.go('my%20file.md');
    expect(docs.value).toBe('docs/sub/my file.md');
    p.app.redraw();
    expect(p.text()).toMatch(/^no headings/);
    docs.reset();
    expect([docs.value, docs.back()]).toEqual(['docs/a.md', false]);
    p.stop();
  });

  it('goes to a heading by the name GitHub gives it, and says when there is none', () => {
    const { docs, p } = make();
    expect(docs.go('#more-things-1')).toBe(true);
    expect(docs.view.heading).toBe(3);
    expect(docs.go('#More-Things')).toBe(true);
    expect(docs.view.heading).toBe(1);
    expect(docs.go('#nowhere')).toBe(false);
    expect(docs.back()).toBe(true);
    p.stop();
  });

  it('hands over what is not a document, and shows what cannot be read', () => {
    const { docs, opened, p } = make();
    p.press('right', 'right', 'right', 'return');
    expect(opened).toEqual(['https://x.org']);
    p.press('right', 'return');
    expect(docs.value).toBe('docs/nope.md');
    expect(p.text()).toContain('ENOENT docs/nope.md');
    p.press('backspace');
    expect(docs.go('100%.md')).toBe(true);
    expect(docs.value).toBe('docs/100%.md');
    expect(docs.go('/abs/x.md')).toBe(true);
    expect(docs.go('../../../y.md#z')).toBe(true);
    expect(docs.value).toBe('/y.md');
    expect(docs.go('C:\\docs\\w.md')).toBe(true);
    expect(docs.go('./v.md')).toBe(true);
    expect(docs.value).toBe('C:\\docs/v.md');
    p.stop();
    const quiet = createMarkdownViewer({ source: 'x', readFile: () => { throw 'odd'; } });
    expect(quiet.go('https://x.org')).toBe(false);
    expect(quiet.go('../up.md')).toBe(true);
    expect(quiet.value).toBe('../up.md');
    expect(quiet.view.headings).toHaveLength(1);
  });

  it('has a table of contents that follows the reading, and leads it', () => {
    const { docs, p } = make();
    expect(p.text()).toContain('▾ More things!');
    p.press('n', 'n');
    expect(docs.toc.value.id).toBe('2');
    p.app.focus(docs.toc.spec.id as string);
    p.press('down');
    expect(docs.view.heading).toBe(3);
    p.press('home', 'return');
    expect(docs.view.value).toBe(0);
    p.press('t');
    expect(p.text()).not.toContain('▾');
    expect(p.app.focused()).toBe('d');
    docs.toggleToc(true);
    docs.toggleToc();
    p.press('t', 'q');
    p.app.redraw();
    expect(p.text()).toContain('▾');
    p.stop();
  });

  it('shows a text of its own, and reads the disk by itself', () => {
    const docs = createMarkdownViewer({ path: `${__dirname}/../../README.md`, toc: false, render: { theme: 'light' } });
    expect(docs.view.headings.length).toBeGreaterThan(10);
    docs.setSource('# Mine');
    expect([docs.value, docs.view.headings.length]).toEqual([null, 1]);
    docs.setSource(1 as never);
    expect(docs.back()).toBe(true);
    expect(docs.handleKey(null as never)).toBe(false);
    expect(docs.handleKey({ name: 'up', meta: true } as never)).toBe(false);
    expect(createMarkdownViewer().value).toBeNull();
  });
});

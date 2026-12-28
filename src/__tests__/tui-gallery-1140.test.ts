/**
 * The 1.14.0 widgets, each in a real application, driven as a user would.
 */
import {
  bigDigits, createButton, createCheckbox, createCollapsible, createDigits, createInput, createKeyHints,
  createLink, createLiveSparkline, createMarkdownView, createMaskedInput, createModal, createOptionList,
  createPilot, createProgressBar, createRule, createScrollView, createSelect, createSelectionList,
  createSplit, createSwitcher, createTextArea, signal, wired, type NodeSpec, type PilotOptions,
} from '../index.js';
import { tui } from '../tui/index.js';

const open = (children: NodeSpec[], width = 30, height = 10, extra: Partial<PilotOptions> = {}) => (
  createPilot({ width, height, root: { width, height, children }, ...extra })
);
const lines = (p: { text(): string }): string[] => p.text().split('\n');

describe('widgets work by being in the tree (v1.14.0)', () => {
  it('takes keys, clicks, focus and pastes with nothing connected by hand', () => {
    const tls = createCheckbox({ label: 'TLS' });
    const name = createInput();
    const p = open([tls.spec, name.spec]);
    p.press('space');
    expect(tls.value).toBe(true);
    expect(lines(p)[0]).toBe('[x] TLS');
    p.click({ x: 1, y: 0 });
    expect(lines(p)[0]).toBe('[ ] TLS');
    p.press('tab');
    p.type('Ada');
    p.paste(' L.\nx');
    expect(name.value).toBe('Ada L. x');
    expect(lines(p)[1]).toBe('Ada L. x');
    p.click({ x: 1, y: 1 });
    p.press('X');
    expect(name.value).toBe('AXda L. x');
    p.stop();
  });

  it('does not hand a key to the widget when a binding had it, and lets the rest bubble', () => {
    const box = createCheckbox({ label: 'a', id: 'a' });
    const seen: string[] = [];
    box.spec.keys = { space: () => { seen.push('bound'); } };
    const p = createPilot({
      root: { width: 10, height: 2, children: [box.spec], onKey: (e) => { seen.push(e.name); return true; } },
    });
    p.press('space', 'x');
    expect(box.value).toBe(false);
    expect(seen).toEqual(['bound', 'space', 'x']);
    p.stop();
  });

  it('draws once for a chunk, and writes nothing when nothing changed', () => {
    let draws = 0;
    const p = open([{ view: () => { draws++; return 'still'; }, id: 'n', focusable: true, onKey: () => true }]);
    draws = 0;
    p.written();
    p.press('a');
    expect(draws).toBe(1);
    expect(p.written()).toBe('');
    p.stop();
  });

  it('does not report the pointer leaving and coming back because of a redraw', () => {
    const log: string[] = [];
    const n = signal(0);
    const p = open([{ id: 'n', height: 1, view: () => `n ${n.get()}`, onHover: (e) => { log.push(String(e.phase)); } }]);
    p.hover('n');
    n.set(1);
    p.hover('n');
    n.set(2);
    p.hover('n');
    expect(log).toEqual(['enter']);
    p.stop();
  });

  it('keeps Tab off a closed modal and inside an open one', () => {
    const modal = createModal({ content: () => 'sure?' });
    const box = createCheckbox({ label: 'a', id: 'a' });
    const p = open([box.spec, modal.spec]);
    p.press('tab');
    expect(p.app.focused()).toBe('a');
    modal.open();
    p.app.redraw();
    expect(p.app.focused()).toBe(modal.spec.id);
    p.press('escape');
    expect(p.app.focused()).toBe('a');
    p.stop();
  });
});

describe('text fields', () => {
  it('windows by columns, so wide characters stay inside', () => {
    const field = createInput({ value: '日本語日本語' });
    const p = open([field.spec], 7, 1);
    expect(p.text()).toBe('日本語');
    p.press('home');
    expect(p.text()).toBe('日本語');
    p.press('right', 'right', 'right');
    expect(p.text()).toBe('本語日');
    p.click({ x: 3, y: 0 });
    expect(field.caret).toBe(2);
    field.set('a');
    p.app.redraw();
    expect(p.text()).toBe('a');
    p.stop();
  });

  it('shows dots for a password and refuses a paste that does not fit', () => {
    const field = createInput({ password: true, maxLength: 4 });
    const p = open([field.spec], 10, 1);
    p.paste('abcde');
    expect(field.value).toBe('');
    p.paste('ab\x07');
    expect(p.text()).toBe('••');
    expect(field.insert('')).toBe(false);
    expect(createInput({ disabled: true }).insert('x')).toBe(false);
    const off = createInput({ disabled: true });
    expect(off.spec.onClick?.({ localX: 0 } as never)).toBe(false);
    p.stop();
  });

  it('takes a pasted number whatever it was separated with', () => {
    const card = createMaskedInput({ mask: '99/99' });
    const p = open([card.spec], 10, 1);
    p.paste('1 2-34 567');
    expect(card.value).toBe('12/34');
    expect(createMaskedInput({ mask: '9', disabled: true }).spec.onPaste?.('1')).toBe(false);
    p.stop();
  });

  it('pastes into a text area', () => {
    const area = createTextArea({ width: 20, height: 3 });
    const p = open([area.spec]);
    p.paste('one\ntwo');
    expect(area.value).toBe('one\ntwo');
    p.stop();
  });
});

describe('createOptionList', () => {
  const options = ['a', { value: 'b', disabled: true }, 'c', 'd', 'e', { value: 'f', disabled: true }];

  it('steps over what cannot be chosen, in both directions', () => {
    const seen: (string | null)[] = [];
    const list = createOptionList({ options, height: 3, onChange: (v) => seen.push(v) });
    const p = open([list.spec], 8, 3);
    p.press('down');
    expect(list.value).toBe('c');
    p.press('up', 'up');
    expect(list.value).toBe('a');
    p.press('end');
    expect(list.value).toBe('e');
    p.press('home', 'pagedown', 'pageup');
    expect(list.value).toBe('a');
    expect(seen).toEqual(['c', 'a', 'e', 'a', 'c', 'a']);
    p.press('down', 'down', 'down');
    expect(lines(p)).toEqual([' c', ' d', ' e']);
    list.reset();
    expect(list.value).toBe('a');
    p.stop();
  });

  it('selects on Enter and on a double click, and only when someone is listening', () => {
    const chosen: string[] = [];
    const list = createOptionList({ id: 'l', options, value: 'c', onSelect: (v) => chosen.push(v) });
    const p = open([list.spec]);
    p.press('return');
    p.click('l', { y: 3, count: 2 });
    p.click('l', { y: 1 });
    p.click('l', { y: 8 });
    expect(chosen).toEqual(['c', 'd']);
    expect(createOptionList({ options }).handleKey({ name: 'return' } as never)).toBe(false);
    expect(list.handleKey(null as never)).toBe(false);
    expect(list.handleKey({ name: 'q' } as never)).toBe(false);
    p.stop();
  });

  it('marks its row while something else has focus, and follows a value through new options', () => {
    const list = createOptionList({ options, value: 'd' });
    const p = open([createButton({ label: 'x' }).spec, list.spec]);
    expect(lines(p)[4]).toBe('›d');
    list.setOptions(['z', 'd']);
    expect([list.value, list.cursor]).toEqual(['d', 1]);
    list.setOptions([]);
    expect([list.value, list.cursor]).toEqual([null, -1]);
    list.setOptions([{ value: 'x', disabled: true }]);
    expect(list.cursor).toBe(-1);
    expect(createOptionList(null as never).value).toBeNull();
    p.stop();
  });
});

describe('createSelectionList', () => {
  it('ticks with Space, everything with a, and answers in the order of the options', () => {
    const seen: (readonly string[])[] = [];
    const list = createSelectionList({
      id: 'l', options: ['a', 'b', { value: 'c', disabled: true }], selected: ['b'], onChange: (v) => seen.push(v),
    });
    const p = open([list.spec]);
    expect(lines(p)).toEqual(['[ ] a', '[x] b', '[ ] c']);
    p.press('space');
    expect(list.value).toEqual(['a', 'b']);
    p.press('a');
    expect(list.value).toEqual([]);
    p.press('a', 'down');
    expect([list.value, list.cursor]).toEqual([['a', 'b'], 1]);
    p.click('l', { y: 1 });
    p.click('l', { y: 2 });
    p.click('l', { y: 7 });
    expect(list.value).toEqual(['a']);
    expect(list.toggle('c')).toBe(false);
    expect(list.toggle('nope')).toBe(false);
    list.setAll(true);
    list.reset();
    expect(list.value).toEqual(['b']);
    expect(seen).toHaveLength(6);
    expect(list.handleKey({ name: 'space', ctrl: true } as never)).toBe(false);
    expect(createSelectionList({ options: [] }).handleKey({ name: 'space' } as never)).toBe(false);
    p.stop();
  });
});

describe('createSelect', () => {
  const make = (extra = {}) => createSelect({
    id: 's', options: ['nord', 'dracula', { value: 'x', disabled: true }, 'day'], ...extra,
  });

  it('covers what is below without moving it, and chooses only on Enter', () => {
    const theme = make({ value: 'nord' });
    const p = open([theme.spec, { view: () => 'below' }], 14, 8);
    expect(lines(p)).toEqual([' nord       ▾', 'below']);
    p.press('down', 'down');
    expect(theme.isOpen).toBe(true);
    expect(lines(p).slice(1)).toEqual([
      '┌────────────┐', '│ nord       │', '│ dracula    │', '│ x          │', '│ day        │', '└────────────┘',
    ]);
    expect(theme.value).toBe('nord');
    p.press('escape');
    expect([theme.isOpen, theme.value]).toEqual([false, 'nord']);
    p.press('return', 'down', 'return');
    expect(theme.value).toBe('dracula');
    expect(lines(p)).toEqual([' dracula    ▾', 'below']);
    p.stop();
  });

  it('opens, chooses and closes with the mouse', () => {
    const theme = make();
    const p = open([theme.spec], 14, 8);
    expect(p.text()).toBe(' Select…    ▾');
    p.click('s');
    p.click({ x: 2, y: 4 });
    expect(theme.isOpen).toBe(true);
    p.click({ x: 2, y: 5 });
    expect([theme.isOpen, theme.value]).toEqual([false, 'day']);
    p.click('s');
    p.click('s');
    expect(theme.isOpen).toBe(false);
    p.stop();
  });

  it('finds by first letter, walking on when it is repeated', () => {
    const theme = make({ value: 'nord' });
    const p = open([theme.spec], 14, 8);
    p.press('d');
    expect(theme.value).toBe('dracula');
    p.press('d');
    expect(theme.value).toBe('day');
    p.press('space', 'n');
    expect([theme.value, theme.isOpen]).toEqual(['day', true]);
    p.press('q', 'space');
    expect(theme.value).toBe('nord');
    expect(theme.handleKey({ name: 'left' } as never)).toBe(false);
    p.stop();
  });

  it('closes when focus leaves, refuses what it does not have, and resets', () => {
    const theme = make({ value: 'nord', placeholder: '?' });
    const p = open([theme.spec, createButton({ label: 'b', id: 'b' }).spec], 14, 8);
    theme.open();
    p.press('tab');
    expect(theme.isOpen).toBe(false);
    expect([theme.set('x'), theme.set('nope'), theme.set('day'), theme.set(null)]).toEqual([false, false, true, true]);
    p.app.redraw();
    expect(lines(p)[0]).toBe(' ?          ▾');
    theme.open();
    theme.close();
    theme.reset();
    expect(theme.value).toBe('nord');
    expect(theme.handleKey(null as never)).toBe(false);
    const empty = createSelect({ options: [] });
    expect(empty.handleKey({ name: 'down' } as never)).toBe(false);
    p.stop();
  });

  it('is moved up when the bottom of the screen is in the way', () => {
    const theme = make();
    const p = open([{ height: 5 }, theme.spec], 14, 7);
    p.press('down');
    expect(lines(p)[1]).toBe('┌────────────┐');
    expect(lines(p)[6]).toBe('└────────────┘');
    p.stop();
  });
});

describe('createCollapsible', () => {
  it('has its contents in the tree only while it is open', () => {
    const inside = createButton({ label: 'in', id: 'in' });
    const seen: boolean[] = [];
    const section = createCollapsible({ id: 'c', title: 'More', children: [inside.spec], onChange: (v) => seen.push(v) });
    const p = open([section.spec, { view: () => 'after' }]);
    expect(lines(p)).toEqual(['▸ More', 'after']);
    p.press('right');
    expect(lines(p)).toEqual(['▾ More', '  [ in ]', 'after']);
    p.press('tab', 'return');
    expect(inside.value).toBe(1);
    p.click('c');
    expect(p.rectOf('in')).toBeNull();
    p.press('space', 'left');
    section.set(true);
    section.reset();
    expect(section.value).toBe(false);
    expect(seen).toEqual([true, false, true, false, true, false]);
    expect(section.handleKey({ name: 'left' } as never)).toBe(false);
    expect(section.handleKey({ name: 'return', ctrl: true } as never)).toBe(false);
    p.stop();
  });
});

describe('createScrollView', () => {
  const make = (extra = {}) => {
    const buttons = Array.from({ length: 9 }, (_, i) => createButton({ id: `b${i}`, label: String(i) }));
    const seen: number[] = [];
    const view = createScrollView({
      id: 'v', children: buttons.map((b) => b.spec), onChange: (v) => seen.push(v), ...extra,
    });
    return { buttons, seen, view, p: open([view.spec], 12, 4) };
  };

  it('scrolls by key and by wheel, and shows where it is', () => {
    const { view, p, seen } = make();
    expect(lines(p)).toEqual(['[ 0 ]      █', '[ 1 ]      █', '[ 2 ]      │', '[ 3 ]      │']);
    p.press('end');
    expect(lines(p)).toEqual(['[ 5 ]      │', '[ 6 ]      │', '[ 7 ]      █', '[ 8 ]      █']);
    p.press('home', 'pagedown', 'down', 'up', 'pageup');
    p.wheel('v', 'down');
    p.wheel('v', 'up');
    expect(seen).toEqual([5, 0, 3, 4, 3, 0, 3, 0]);
    expect(view.scrollTo(99)).toBe(true);
    view.reset();
    expect(view.value).toBe(0);
    expect(view.handleKey({ name: 'q' } as never)).toBe(false);
    p.stop();
  });

  it('brings what takes focus into view, and clicks land on what is shown', () => {
    const { buttons, view, p } = make();
    p.app.focus('b6');
    expect([view.value, lines(p)[3]?.slice(0, 5)]).toEqual([3, '[ 6 ]']);
    p.app.focus('b1');
    expect([view.value, lines(p)[0]?.slice(0, 5)]).toEqual([1, '[ 1 ]']);
    p.click({ x: 2, y: 2 });
    expect(buttons[3]?.value).toBe(1);
    p.stop();
  });

  it('needs no bar when everything fits, and none when it is told so', () => {
    const p = open([createScrollView({ children: [{ view: () => 'x' }], bar: false }).spec], 6, 3);
    expect(p.text()).toBe('x');
    p.stop();
    const q = open([createScrollView({ children: [{ view: () => 'x' }] }).spec], 6, 3);
    expect(q.text()).toBe('x');
    q.stop();
  });

  it('comes back when its content shrinks', () => {
    const rows = signal(9);
    const view = createScrollView({ children: [{ view: () => Array.from({ length: rows.get() }, (_, i) => `r${i}`) }] });
    const p = open([view.spec], 6, 3);
    p.press('end');
    rows.set(2);
    p.press('q');
    expect(p.text()).toBe('r0\nr1');
    p.stop();
  });
});

describe('createMarkdownView', () => {
  const source = '# One\n\ntext\n\n## Two\n\nmore text\n\n### Three\n\nend';

  it('scrolls, jumps between headings, and knows where they are', () => {
    const seen: number[] = [];
    const doc = createMarkdownView({ source, height: 3, onChange: (v) => seen.push(v) });
    const p = open([doc.spec], 20, 3);
    expect(doc.headings.map((h) => [h.level, h.text])).toEqual([[1, 'One'], [2, 'Two'], [3, 'Three']]);
    p.press('n');
    expect(doc.value).toBe(doc.headings[1]?.row);
    expect(lines(p)[0]).toContain('Two');
    p.press('p');
    expect(doc.value).toBe(0);
    p.press('p', 'down', 'up', 'end', 'home', 'pagedown', 'pageup', 'space', 'q');
    expect(doc.goTo(0)).toBe(true);
    expect(doc.goTo(9)).toBe(false);
    p.press('n');
    doc.reset();
    expect(doc.value).toBe(0);
    doc.setSource('short');
    expect(doc.headings).toEqual([]);
    doc.setSource(null as never);
    expect(doc.value).toBe(0);
    expect(seen.length).toBeGreaterThan(5);
    p.stop();
  });

  it('lists a heading as it is drawn, and none for no document', () => {
    expect(createMarkdownView({ source: '# <b></b>' }).headings).toEqual([{ level: 1, text: '<b></b>', row: 0 }]);
    expect(createMarkdownView(null as never).headings).toEqual([]);
  });
});

describe('what only shows', () => {
  it('draws digits from their segments', () => {
    expect(bigDigits('42')).toBe('╷ ╷╶─╮\n╰─┤╭─╯\n  ╵╰─╴');
    expect(bigDigits('80').split('\n')).toEqual(['╭─╮╭─╮', '├─┤│ │', '╰─╯╰─╯']);
    expect(bigDigits('1:0.5% x').split('\n')).toHaveLength(3);
    expect(bigDigits(7 as never)).toContain('╮');
    const clock = createDigits({ value: 1 });
    clock.set(7);
    expect(clock.value).toBe('7');
    const p = open([clock.spec]);
    expect(p.text()).toBe('╶─╮\n  │\n  ╵');
    p.stop();
  });

  it('rules across and down', () => {
    const p = open([
      createRule({ title: 'hi' }).spec, createRule({ title: 'too long for this' }).spec,
      createRule({ line: '=' }).spec,
      { layout: 'columns', height: 2, children: [createRule({ orientation: 'vertical' }).spec] },
    ], 10, 5);
    expect(lines(p)).toEqual(['─── hi ───', '──────────', '==========', '│', '│']);
    p.stop();
  });

  it('keeps the latest points of a live chart', () => {
    const chart = createLiveSparkline({ values: [1, 2, 3], capacity: 4, min: 0, max: 8 });
    const p = open([chart.spec], 6, 1);
    chart.push(8);
    chart.push(4);
    expect(chart.values).toEqual([2, 3, 8, 4]);
    p.app.redraw();
    expect(p.frame()[0]).toMatch(/^ {2}[▁-█]{4}$/);
    chart.clear();
    expect(chart.values).toEqual([]);
    p.stop();
    expect(createLiveSparkline().values).toEqual([]);
  });

  it('fills a bar by eighths', () => {
    const bar = createProgressBar({ value: 50, id: 'p' });
    const p = open([bar.spec], 10, 1);
    expect(p.text()).toBe('██▌    50%');
    bar.set(Number.NaN);
    bar.advance();
    bar.advance(200);
    expect(bar.value).toBe(100);
    p.app.redraw();
    expect(p.text()).toBe('█████ 100%');
    p.stop();
    const q = open([createProgressBar({ value: 1, total: 2, percent: false }).spec], 4, 1);
    expect(q.text()).toBe('██');
    q.stop();
  });

  it('shows the keys that fit, whole', () => {
    const hints = [{ key: 'q', label: 'quit' }, { key: '?', label: 'help' }];
    const p = open([createKeyHints({ hints }).spec, createKeyHints({ hints: () => hints.slice(0, 1) }).spec], 12, 2);
    expect(lines(p)).toEqual([' q  quit', ' q  quit']);
    p.stop();
  });

  it('links, and leaves opening to the application', () => {
    const opened: string[] = [];
    const link = createLink({ text: 'docs', url: 'https://a.b', onOpen: (u) => opened.push(u) });
    const p = open([link.spec], 3, 1);
    expect(p.frame()[0]).toContain('\x1b]8;;https://a.b');
    expect(p.text()).toBe('do…');
    p.press('return');
    expect(opened).toEqual(['https://a.b']);
    link.reset();
    expect(link.value).toBe('https://a.b');
    expect(createLink({ text: '', url: 'u' }).open()).toBe(false);
    expect(createLink(null as never).value).toBe('');
    p.stop();
  });

  it('switches between contents, which keep their state', () => {
    const field = createInput({ id: 'f' });
    const seen: string[] = [];
    const pages = createSwitcher({
      items: { one: field.spec, two: { view: () => 'two' } }, onChange: (v) => seen.push(v),
    });
    const p = open([pages.spec]);
    p.type('hi');
    expect(pages.show('two')).toBe(true);
    p.app.redraw();
    expect([p.text(), p.rectOf('f')]).toEqual(['two', null]);
    expect(pages.show('three')).toBe(false);
    pages.show('one');
    p.app.redraw();
    expect([p.text(), pages.value, seen]).toEqual(['hi', 'one', ['two', 'one']]);
    p.stop();
    const none = open([createSwitcher({ items: {}, value: 'x' }).spec]);
    expect(none.text()).toBe('');
    none.stop();
  });
});

describe('createPilot', () => {
  it('sends what a terminal would for every way of naming a key', () => {
    const seen: string[] = [];
    const p = createPilot({
      root: {
        id: 'r', focusable: true, view: () => 'x',
        onKey: (e) => {
          seen.push(`${e.ctrl ? 'ctrl+' : ''}${e.meta ? 'meta+' : ''}${e.shift ? 'shift+' : ''}${e.name}`);
          return true;
        },
      },
    });
    p.press('a', 'ctrl+s', 'alt+x', 'shift+up', 'ctrl+delete', 'f5', 'shift+tab', 'enter', 'escape');
    expect(seen).toEqual([
      'a', 'ctrl+s', 'meta+x', 'shift+up', 'ctrl+delete', 'f5', 'shift+tab', 'return', 'escape',
    ]);
    p.type('b\n');
    expect(seen.slice(-2)).toEqual(['b', 'return']);
    p.press('shift+b');
    expect(() => p.press('nokey')).toThrow('ANSIMAX_PILOT_KEY');
    expect(() => p.click('nobody')).toThrow(expect.objectContaining({ code: 'ANSIMAX_PILOT_NODE' }));
    p.stop();
    p.press('a');
  });

  it('resizes, drags, waits, and reports bytes', async () => {
    const split = createSplit({ id: 's', total: 20, at: 5 });
    const later = signal('no');
    const p = createPilot({
      width: 20, height: 3,
      root: { layout: 'columns', width: '1fr', height: '1fr', children: [
        { width: 5, view: () => later.get() }, split.spec, { width: '1fr', view: (c) => `w${c.width}` },
      ] },
    });
    expect(p.written()).toContain('w14');
    expect(p.written()).toBe('');
    p.drag('s', { x: 8, y: 0 });
    expect(split.at).toBe(8);
    p.resize(30, 4);
    expect(p.app.size()).toEqual({ width: 30, height: 4 });
    setTimeout(() => later.set('yes'), 1);
    await p.settle(5);
    expect(p.text()).toContain('yes');
    p.stop();
    const small = createPilot({ root: { view: () => 'x' }, resize: false });
    small.resize(1, 1);
    small.stop();
    expect(small.app.size()).toEqual({ width: 80, height: 24 });
  });

  it('is on the namespace with the widgets', () => {
    expect(tui.pilot).toBe(createPilot);
    const own = wired({ spec: { focusable: true } as NodeSpec, handleKey: () => true });
    expect(own.spec.id).toMatch(/^widget-/);
    expect(tui.select).toBe(createSelect);
    expect(tui.scrollView).toBe(createScrollView);
  });
});

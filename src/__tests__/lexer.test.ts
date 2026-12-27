/** The incremental lexer against reading everything again, and a slice in one pass. */
import { createDirectoryTree, createLexer, createJsonView, createListView, createLogView, createMenuBar, createPilot, createStyleSheet, createTextArea, sliceAnsi, stripAnsi, tokenColor, visibleLen } from '../index.js';
import * as markdown from '../markdown/index.js';

let seed = 11;
const random = (n: number): number => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed % n;
};

describe('createLexer (v1.14.1)', () => {
  const pieces: Record<string, string[]> = {
    js: ['const ', 'a', ' = ', '"x"', "'", '`', '/*', '*/', '// c', '\n', '1.5', '{', 'true', 'f(', '"', ' '],
    python: ['def ', 'a', '"""', "'", '#', '\n', 'self', '@p', '1', ': ', '"', "f'x'"],
    css: ['a', '{', 'color', ': ', '#fff', '/*', '*/', '\n', '}', '1px', '"'],
    sql: ['select ', '--', "'", 'x', '\n', '/*', '*/', '1'],
  };

  it('says the same as starting over, whatever the edit', () => {
    for (const [lang, parts] of Object.entries(pieces)) {
      const kept = createLexer(lang);
      let text = '';
      for (let i = 0; i < 400; i++) {
        const at = random(text.length + 1);
        const cut = random(4) === 0 ? random(12) : 0;
        text = text.slice(0, at) + (parts[random(parts.length)] as string) + text.slice(at + cut);
        kept.update(text);
        const fresh = createLexer(lang);
        fresh.update(text);
        expect([lang, text, kept.spans(0, text.length)]).toEqual([lang, text, fresh.spans(0, text.length)]);
      }
    }
  });

  it('reads a few tokens for a key in a long file, and nothing for nothing', () => {
    const lexer = createLexer('ts');
    const text = 'const value = compute(1, "two");\n'.repeat(2000);
    expect(lexer.update(text)).toBeGreaterThan(10_000);
    expect(lexer.update(text)).toBe(0);
    expect(lexer.update(`${text.slice(0, 30_000)}x${text.slice(30_000)}`)).toBeLessThan(40);
    expect(lexer.spans(0, 5)).toEqual([{ kind: 'keyword', from: 0, to: 5 }]);
  });

  it('has nothing to say of a language it does not know', () => {
    const lexer = createLexer('klingon');
    expect(lexer.update('qapla')).toBe(0);
    expect(lexer.spans(0, 5)).toEqual([]);
  });

  it('names the colour of each kind', () => {
    expect(tokenColor('keyword')).toMatch(/^#/);
    expect(tokenColor('plain')).toBeUndefined();
    expect(markdown.tokenColor('string', 'light')).toMatch(/^#/);
    expect(markdown.createLexer('js').update('1')).toBe(1);
  });
});

describe('sliceAnsi', () => {
  const parts = ['a', 'bc ', '日', '🚀', 'e\u0301', '👩‍👩‍👧', '─', '\x1b[31m', '\x1b[0m', '🇵🇪'];
  it('never gives more columns than it was asked for, nor loses any in two halves', () => {
    for (let i = 0; i < 2000; i++) {
      const text = Array.from({ length: 1 + random(9) }, () => parts[random(parts.length)]).join('');
      const wide = visibleLen(text);
      const at = random(wide + 1);
      const [left, right] = [sliceAnsi(text, 0, at), sliceAnsi(text, at, wide)];
      expect(visibleLen(left)).toBeLessThanOrEqual(at);
      const whole = stripAnsi(left) + stripAnsi(right);
      // Only a glyph the cut goes through can be in neither half, or in one.
      expect(stripAnsi(text).length - whole.length).toBeLessThanOrEqual('👩‍👩‍👧'.length);
    }
    expect(sliceAnsi('👩‍👩‍👧x', 0, 1)).toBe('');
    expect(sliceAnsi('👩‍👩‍👧x', 2, 3)).toBe('x');
  });
});

describe('driven by hand', () => {
  const key = (name: string) => ({ name, ctrl: false, meta: false, shift: false, sequence: '' }) as never;

  it('every new widget takes keys without an application', () => {
    const files = createDirectoryTree({ readDir: () => [{ name: 'a', directory: false }, { name: 'b', directory: false }] as never });
    files.handleKey(key('down'));
    expect(files.value).toBe('b');
    const json = createJsonView({ value: { a: 1 } });
    json.handleKey(key('down'));
    expect(json.value).toBe('a');
  });

  it('a list keeps its choice on screen when the screen shrinks', async () => {
    const list = createListView({ items: ['a', 'b', 'c'].map((id) => ({ id, content: { view: () => id } })) });
    const p = createPilot({ width: 10, height: 3, root: { children: [list.spec, { id: 'other', focusable: true, height: 1, view: () => '' }] }, styles: 'nord' });
    p.press('end');
    p.resize(10, 2);
    await Promise.resolve();
    await Promise.resolve();
    expect(p.text()).toContain('c');
    p.press('tab');
    expect(p.app.focused()).toBe('other');
    p.stop();
  });

  it('takes any number of looks without keeping them all', () => {
    let n = 0;
    const p = createPilot({
      width: 4, height: 1, root: { width: 4, type: 'a', view: () => 'x' },
      styles: () => createStyleSheet({ a: { color: `#${n.toString(16).padStart(6, '0')}` } }),
    });
    for (n = 1; n < 4200; n++) p.app.redraw();
    expect(p.text()).toBe('x');
    p.stop();
  });

  it('a menu closes when focus leaves it', () => {
    const bar = createMenuBar({ id: 'bar', menus: [{ label: 'File', items: [{ id: 'n', label: 'New' }] }] });
    const p = createPilot({ width: 20, height: 5, root: { children: [bar.spec, { id: 'x', focusable: true, height: 1, view: () => 'x' }, bar.dropdown] } });
    p.click({ x: 1, y: 0 });
    expect(p.text()).toContain('New');
    p.app.focus('x');
    p.app.redraw();
    expect(p.text()).not.toContain('New');
    p.stop();
  });

  it('reads a folder on a Node without getBuiltinModule', () => {
    const host = process as { getBuiltinModule?: unknown };
    const had = host.getBuiltinModule;
    host.getBuiltinModule = undefined;
    try {
      expect(createDirectoryTree({ path: __dirname }).tree.rows).toBeGreaterThan(10);
    } finally {
      host.getBuiltinModule = had;
    }
  });

  it('the last corners', () => {
    // A directory inside one that shares its beginning, asked for again.
    const files = createDirectoryTree({
      readDir: (path) => (path === '.' ? [{ name: 'a', directory: true }, { name: 'ab', directory: true }]
        : path === 'ab' ? [{ name: 'c', directory: true }] : []) as never,
      separator: '/', onChange: () => {},
    });
    files.tree.expand('ab');
    files.tree.expand('ab/c');
    files.refresh();
    expect(files.tree.isExpanded('ab/c')).toBe(true);
    const inTree = createPilot({ width: 20, height: 6, root: { children: [files.spec] } });
    inTree.press('down', 'return', 'return');
    expect(files.value).toBe('ab');
    inTree.stop();
    expect(visibleLen('\x1b[31')).toBeGreaterThan(2);

    const area = createTextArea({ value: 'let a = 1;\n'.repeat(20), language: 'js', height: 3 });
    const p = createPilot({ width: 20, height: 3, root: { children: [area.spec] } });
    p.press('ctrl+end', 'ctrl+q', 'shift+tab', 'ctrl+home');
    expect(p.text()).toMatch(/^let/);
    p.stop();
    const log = createLogView({ id: 'l', lines: ['a', 'b', 'c'], height: 2 });
    const q = createPilot({ width: 5, height: 2, root: { children: [log.spec] } });
    q.click('l');
    q.stop();
    const json = createJsonView({ value: { a: { b: 1 } } });
    const r = createPilot({ width: 20, height: 5, root: { children: [json.spec] } });
    r.app.focus(json.spec.id as string);
    r.press('return', 'return');
    r.click(json.spec.id as string, { count: 2, y: 0, x: 3 });
    r.press('return');
    json.setValue([[1], 2]);
    expect(json.tree.rows).toBe(3);
    expect(json.tree.isExpanded('$')).toBe(true);
    r.stop();
  });
});

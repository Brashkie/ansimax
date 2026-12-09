import {
  applyStyle, createInspector, createStyleSheet, INHERITED, layoutTree, signal,
} from '../tui/index.js';
import { stripAnsi } from '../utils/helpers.js';
import type { NodeSpec } from '../tui/index.js';

// ─────────────────────────────────────────────
//  Phase 14 closed — the inspector and scoped styles (v1.11.0)
//
//  The inspector's claim is that it can tell a node that re-rendered because
//  its content changed from one that re-rendered for nothing. That distinction
//  is the whole value, so most of these tests are about it: same content and a
//  rising render count is waste, different content is work.
//
//  The stylesheet's claim is the browser cascade — id over class over type
//  over `*`, ties to the last rule, and only some properties inherit. Each of
//  those is pinned separately, because a cascade that is almost right is the
//  hardest kind to debug.
// ─────────────────────────────────────────────

const tree = (count: { get(): number }): NodeSpec => ({
  layout: 'rows',
  children: [
    { id: 'header', view: () => 'Dashboard' },
    { id: 'counter', view: () => `count: ${count.get()}` },
    { id: 'footer', focusable: true, view: () => 'q to quit' },
  ],
});

const lay = (root: NodeSpec) => layoutTree(root, { width: 40, height: 10 }, null);

describe('createInspector (v1.11.0)', () => {
  it('reports nothing before the first frame', () => {
    const dev = createInspector();
    expect(dev.last).toBeNull();
    expect(dev.frames()).toEqual([]);
    expect(dev.render()).toBe('(no frames recorded)');
  });

  it('records every node, parents before children', () => {
    const count = signal(0);
    const dev = createInspector();
    const report = dev.record(lay(tree(count)));
    expect(report.frame).toBe(1);
    expect(report.nodes.map((n) => n.path)).toEqual(['root', 'header', 'counter', 'footer']);
    expect(report.nodes[0]?.depth).toBe(0);
    expect(report.nodes[1]?.depth).toBe(1);
  });

  it('calls nothing changed on the first frame — there is nothing to compare to', () => {
    const dev = createInspector();
    const report = dev.record(lay(tree(signal(0))));
    expect(report.changedNodes).toEqual([]);
    expect(report.wasted).toEqual([]);
  });

  it('separates the node whose content changed from the ones that did not', () => {
    const count = signal(0);
    const root = tree(count);
    const dev = createInspector();
    dev.record(lay(root));
    count.set(1);
    const report = dev.record(lay(root));
    expect(report.changedNodes.map((n) => n.path)).toEqual(['counter']);
    expect(report.wasted.map((n) => n.path)).toEqual(['root', 'header', 'footer']);
  });

  it('counts renders and changes separately, which is where the waste shows', () => {
    const count = signal(0);
    const root = tree(count);
    const dev = createInspector();
    for (let i = 0; i < 4; i++) {
      dev.record(lay(root));
      count.set(i + 1);
    }
    const header = dev.last?.nodes.find((n) => n.path === 'header');
    const counter = dev.last?.nodes.find((n) => n.path === 'counter');
    expect(header?.renders).toBe(4);
    expect(header?.changes).toBe(0);     // laid out four times, drew the same
    expect(counter?.renders).toBe(4);
    expect(counter?.changes).toBe(3);    // changed on every frame but the first
  });

  it('notices a change that keeps the same width', () => {
    // The point of comparing the TEXT rather than the rectangle: '0' and '1'
    // are the same size, and a size-only check would have missed every digit.
    const count = signal(0);
    const root = tree(count);
    const dev = createInspector();
    dev.record(lay(root));
    count.set(9);
    expect(dev.record(lay(root)).changedNodes.map((n) => n.path)).toEqual(['counter']);
  });

  it('does not call the views a second time', () => {
    let calls = 0;
    const root: NodeSpec = { view: () => { calls++; return 'once'; } };
    const dev = createInspector();
    const result = lay(root);
    expect(calls).toBe(1);
    dev.record(result);
    expect(calls).toBe(1);
  });

  it('names an unnamed node by its position', () => {
    const root: NodeSpec = {
      layout: 'rows',
      children: [{ view: () => 'a' }, { view: () => 'b' }],
    };
    const dev = createInspector();
    expect(dev.record(lay(root)).nodes.map((n) => n.path)).toEqual(['root', '0', '1']);
  });

  it('marks focusable nodes', () => {
    const dev = createInspector();
    const report = dev.record(lay(tree(signal(0))));
    expect(report.nodes.find((n) => n.path === 'footer')?.focusable).toBe(true);
    expect(report.nodes.find((n) => n.path === 'header')?.focusable).toBe(false);
  });

  it('records the rectangle and the frame height', () => {
    const dev = createInspector();
    const report = dev.record(lay(tree(signal(0))));
    expect(report.height).toBeGreaterThan(0);
    expect(report.nodes.find((n) => n.path === 'header')?.rect.width).toBe('Dashboard'.length);
  });

  it('times the gap between frames from an injected clock', () => {
    let now = 1000;
    const dev = createInspector({ now: () => now });
    expect(dev.record(lay(tree(signal(0)))).sinceLast).toBe(0);
    now = 1016;
    expect(dev.record(lay(tree(signal(0)))).sinceLast).toBe(16);
  });

  it('keeps a bounded history', () => {
    const dev = createInspector({ history: 3 });
    for (let i = 0; i < 10; i++) dev.record(lay(tree(signal(i))));
    expect(dev.frames()).toHaveLength(3);
    expect(dev.frames()[2]?.frame).toBe(10);
  });

  it('treats a non-finite history as the default', () => {
    const dev = createInspector({ history: Number.NaN });
    for (let i = 0; i < 3; i++) dev.record(lay(tree(signal(0))));
    expect(dev.frames()).toHaveLength(3);
  });

  it('hands back a copy of the history', () => {
    const dev = createInspector();
    dev.record(lay(tree(signal(0))));
    const frames = dev.frames();
    (frames as unknown[]).push('junk');
    expect(dev.frames()).toHaveLength(1);
  });

  it('renders the tree with a marker on what changed', () => {
    const count = signal(0);
    const root = tree(count);
    const dev = createInspector();
    dev.record(lay(root));
    count.set(1);
    dev.record(lay(root));
    const text = dev.render();
    expect(text).toContain('1 changed');
    expect(text).toContain('● ');
    const counterLine = text.split('\n').find((l) => l.includes('counter')) as string;
    expect(counterLine.startsWith('●')).toBe(true);
    const headerLine = text.split('\n').find((l) => l.includes('header')) as string;
    expect(headerLine.startsWith('●')).toBe(false);
  });

  it('can render without markers, counts or with rectangles', () => {
    const dev = createInspector();
    dev.record(lay(tree(signal(0))));
    expect(dev.render({ mark: false })).not.toContain('●');
    expect(dev.render({ counts: false })).not.toContain('0/1');
    expect(dev.render({ rects: true })).toContain('@');
  });

  it('colorizes through a callback', () => {
    const count = signal(0);
    const root = tree(count);
    const dev = createInspector();
    dev.record(lay(root));
    count.set(1);
    dev.record(lay(root));
    const text = dev.render({ colorFn: (line, changed) => (changed ? `[${line}]` : line) });
    expect(text).toContain('[● ');
  });

  it('forgets everything on reset', () => {
    const dev = createInspector();
    dev.record(lay(tree(signal(0))));
    dev.reset();
    expect(dev.last).toBeNull();
    expect(dev.frames()).toEqual([]);
    expect(dev.record(lay(tree(signal(0)))).frame).toBe(1);
  });

  it('survives a malformed layout result', () => {
    const dev = createInspector();
    const report = dev.record({} as ReturnType<typeof lay>);
    expect(report.nodes).toEqual([]);
    expect(report.height).toBe(0);
  });
});

describe('createStyleSheet (v1.11.0)', () => {
  const sheet = createStyleSheet({
    '*': { color: '#cdd6f4' },
    heading: { bold: true },
    '.muted': { dim: true },
    '#total': { color: '#a6e3a1' },
    'row:focus': { inverse: true },
  });

  it('applies the universal rule to everything', () => {
    expect(sheet.resolve({ type: 'anything' })).toEqual({ color: '#cdd6f4' });
  });

  it('applies a type rule', () => {
    expect(sheet.resolve({ type: 'heading' })).toEqual({ color: '#cdd6f4', bold: true });
  });

  it('applies a class rule', () => {
    expect(sheet.resolve({ classes: ['muted'] })).toEqual({ color: '#cdd6f4', dim: true });
  });

  it('lets an id beat a type and a class', () => {
    expect(sheet.resolve({ type: 'heading', id: 'total', classes: ['muted'] }))
      .toEqual({ color: '#a6e3a1', bold: true, dim: true });
  });

  it('applies a state rule only when the state is active', () => {
    expect(sheet.resolve({ type: 'row', state: ['focus'] }))
      .toEqual({ color: '#cdd6f4', inverse: true });
    expect(sheet.resolve({ type: 'row' })).toEqual({ color: '#cdd6f4' });
  });

  it('ranks a state-qualified selector above its unqualified one', () => {
    const states = createStyleSheet({
      'button:focus': { color: 'b' },
      button: { color: 'a' },
    });
    expect(states.resolve({ type: 'button' }).color).toBe('a');
    expect(states.resolve({ type: 'button', state: ['focus'] }).color).toBe('b');
  });

  it('ranks an id above a state-qualified class', () => {
    const mixed = createStyleSheet({
      '.row:focus': { color: 'class' },
      '#pinned': { color: 'id' },
    });
    expect(mixed.resolve({ id: 'pinned', classes: ['row'], state: ['focus'] }).color).toBe('id');
  });

  it('breaks a tie with the rule declared last', () => {
    const tie = createStyleSheet({ first: { color: 'a' }, second: { color: 'b' } });
    const both = createStyleSheet({ x: { color: 'a' }, 'x:on': { color: 'b' } });
    expect(tie.resolve({ type: 'first' }).color).toBe('a');
    expect(both.resolve({ type: 'x', state: ['on'] }).color).toBe('b');
    const sameWeight = createStyleSheet({ '.a': { color: 'first' }, '.b': { color: 'last' } });
    expect(sameWeight.resolve({ classes: ['a', 'b'] }).color).toBe('last');
  });

  it('requires every class of a multi-class selector', () => {
    const multi = createStyleSheet({ '.a.b': { bold: true } });
    expect(multi.resolve({ classes: ['a', 'b'] })).toEqual({ bold: true });
    expect(multi.resolve({ classes: ['a'] })).toEqual({});
  });

  it('matches a type carrying a class', () => {
    const scoped = createStyleSheet({ 'button.primary': { bold: true } });
    expect(scoped.resolve({ type: 'button', classes: ['primary'] })).toEqual({ bold: true });
    expect(scoped.resolve({ type: 'link', classes: ['primary'] })).toEqual({});
  });

  it('inherits only the inheritable properties', () => {
    const parent = { color: '#f38ba8', bg: '#000000', bold: true, dim: true };
    const child = createStyleSheet({}).resolve({ inherit: parent });
    expect(child).toEqual({ color: '#f38ba8', bg: '#000000', dim: true });
    expect(child.bold).toBeUndefined();
  });

  it('names which properties inherit', () => {
    expect([...INHERITED]).toEqual(['color', 'bg', 'dim']);
  });

  it('lets any rule override an inherited value', () => {
    expect(sheet.resolve({ type: 'x', inherit: { color: '#f38ba8' } }).color).toBe('#cdd6f4');
  });

  it('explains which selectors matched, least specific first', () => {
    expect(sheet.explain({ type: 'heading', id: 'total' })).toEqual(['*', 'heading', '#total']);
    expect(sheet.explain({ type: 'nothing' })).toEqual(['*']);
  });

  it('counts its rules', () => {
    expect(sheet.size).toBe(5);
  });

  it('skips a selector it cannot parse and keeps the rest', () => {
    const messy = createStyleSheet({
      '': { bold: true },
      '   ': { bold: true },
      '.': { bold: true },       // a sigil with no name behind it
      '#': { bold: true },
      ':': { bold: true },
      good: { italic: true },
    });
    expect(messy.size).toBe(1);
    expect(messy.resolve({ type: 'good' })).toEqual({ italic: true });
  });

  it('does not apply a state rule to a node in a different state', () => {
    const states = createStyleSheet({ 'row:focus': { inverse: true } });
    expect(states.resolve({ type: 'row', state: ['disabled'] })).toEqual({});
    expect(states.resolve({ type: 'row', state: ['focus'] })).toEqual({ inverse: true });
  });

  it('does not apply a class rule to a node with other classes', () => {
    const classes = createStyleSheet({ '.wanted': { bold: true } });
    expect(classes.resolve({ classes: ['other'] })).toEqual({});
  });

  it('skips a rule whose properties are not an object', () => {
    const messy = createStyleSheet({ a: null as unknown as Record<string, never>, b: { bold: true } });
    expect(messy.size).toBe(1);
  });

  it('survives being handed no sheet at all', () => {
    expect(createStyleSheet(null as unknown as Record<string, never>).size).toBe(0);
    expect(createStyleSheet({}).resolve({ type: 'x' })).toEqual({});
  });

  it('ignores undefined property values rather than writing them', () => {
    const sparse = createStyleSheet({ a: { color: undefined, bold: true } });
    expect(sparse.resolve({ type: 'a' })).toEqual({ bold: true });
  });

  it('treats `*` with a qualifier as the qualifier alone', () => {
    const star = createStyleSheet({ '*.muted': { dim: true } });
    expect(star.resolve({ classes: ['muted'] })).toEqual({ dim: true });
    expect(star.resolve({})).toEqual({});
  });

  it('paints through apply', () => {
    const painted = sheet.apply('x', { type: 'heading' });
    expect(stripAnsi(painted)).toBe('x');
  });
});

describe('applyStyle (v1.11.0)', () => {
  it('leaves text alone for an empty style', () => {
    expect(applyStyle('plain', {})).toBe('plain');
  });

  it('returns empty for an empty or non-string input', () => {
    expect(applyStyle('', { bold: true })).toBe('');
    expect(applyStyle(null as unknown as string, { bold: true })).toBe('');
  });

  it('survives a non-object style', () => {
    expect(applyStyle('x', null as unknown as Record<string, never>)).toBe('x');
  });

  it('applies every attribute, and the text survives', () => {
    const all = applyStyle('x', {
      bold: true, dim: true, italic: true, underline: true,
      strikethrough: true, inverse: true,
    });
    expect(stripAnsi(all)).toBe('x');
  });

  it('takes a colour as hex or as an ANSI-256 index', () => {
    expect(stripAnsi(applyStyle('x', { color: '#ff0000', bg: '#0000ff' }))).toBe('x');
    expect(stripAnsi(applyStyle('x', { color: 196, bg: 21 }))).toBe('x');
  });
});

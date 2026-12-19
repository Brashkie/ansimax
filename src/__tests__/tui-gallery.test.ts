import type { KeyEvent } from '../input/index.js';
import type { NodeGestureEvent } from '../tui/component.js';
import { createStatusBar, createToasts } from '../tui/widgets/chrome.js';
import { createLogView } from '../tui/widgets/log.js';
import { createMenu, createMenuBar } from '../tui/widgets/menu.js';
import { createSplit } from '../tui/widgets/split.js';

const key = (name: string, extra: Partial<KeyEvent> = {}): KeyEvent =>
  ({ name, ctrl: false, meta: false, shift: false, sequence: '', ...extra });

const click = (x: number, y: number): NodeGestureEvent =>
  ({ localX: x, localY: y, count: 1 } as unknown as NodeGestureEvent);

const drag = (phase: string, x: number, y = 0): NodeGestureEvent =>
  ({ phase, at: { x, y }, localX: x, localY: y } as unknown as NodeGestureEvent);

const plain = (text: string): string => text.replace(/\x1b\[[0-9;]*m/g, '');
const trimmed = (rows: readonly string[]): string[] => rows.map((r) => r.trimEnd());

describe('createLogView — follow mode (v1.13.0)', () => {
  it('stays pinned to the tail', () => {
    const log = createLogView({ height: 2, width: 10 });
    log.append('a', 'b', 'c');
    expect(trimmed(log.render())).toEqual(['b', 'c']);
    expect(log.following).toBe(true);
  });

  it('stops following the moment the reader scrolls up', () => {
    // Nothing is more hostile than a pane that yanks you back to the tail
    // while you are reading what just went wrong.
    const log = createLogView({ height: 2, width: 10 });
    log.append('a', 'b', 'c');
    log.scrollBy(-1);
    expect(log.following).toBe(false);
    expect(trimmed(log.render())).toEqual(['a', 'b']);
    log.append('d');
    expect(trimmed(log.render())).toEqual(['a', 'b']);
  });

  it('resumes following on reaching the bottom again, with no key for it', () => {
    const log = createLogView({ height: 2, width: 10 });
    log.append('a', 'b', 'c');
    log.scrollBy(-1);
    log.scrollBy(1);
    expect(log.following).toBe(true);
  });

  it('reports following changing', () => {
    const seen: boolean[] = [];
    const log = createLogView({ height: 2, width: 10, onFollowChange: (f) => seen.push(f) });
    log.append('a', 'b', 'c');
    log.scrollBy(-1);
    log.scrollBy(1);
    expect(seen).toEqual([false, true]);
  });

  it('can start unpinned', () => {
    const log = createLogView({ height: 2, width: 10, follow: false, lines: ['a', 'b', 'c'] });
    expect(log.following).toBe(false);
    expect(trimmed(log.render())).toEqual(['a', 'b']);
  });

  it('moves with the page and jump keys', () => {
    const log = createLogView({ height: 2, width: 10 });
    log.append('a', 'b', 'c', 'd', 'e');
    expect(log.handleKey(key('home'))).toBe(true);
    expect(log.offset).toBe(0);
    expect(log.handleKey(key('pagedown'))).toBe(true);
    expect(log.offset).toBe(2);
    expect(log.handleKey(key('pageup'))).toBe(true);
    expect(log.offset).toBe(0);
    expect(log.handleKey(key('down'))).toBe(true);
    expect(log.offset).toBe(1);
    expect(log.handleKey(key('up'))).toBe(true);
    expect(log.offset).toBe(0);
    expect(log.handleKey(key('end'))).toBe(true);
    expect(log.following).toBe(true);
    expect(log.handleKey(key('q'))).toBe(false);
    expect(log.handleKey(key('up', { ctrl: true }))).toBe(false);
    expect(log.handleKey(null as unknown as KeyEvent)).toBe(false);
  });

  it('keeps a bounded buffer', () => {
    const log = createLogView({ height: 2, width: 10, limit: 3 });
    log.append('a', 'b', 'c', 'd', 'e');
    expect(log.length).toBe(3);
    expect(log.value).toEqual(['c', 'd', 'e']);
  });

  it('does not jump the window when lines are discarded', () => {
    // The offset is an index into the buffer, so dropping from the front has
    // to move it or the view leaps by however many went.
    const log = createLogView({ height: 2, width: 10, limit: 4, follow: false });
    log.append('a', 'b', 'c', 'd');
    log.scrollTo(2);
    expect(log.offset).toBe(2);
    log.append('e');
    expect(log.offset).toBe(2);
  });

  it('splits a string containing newlines', () => {
    const log = createLogView({ height: 4, width: 10 });
    log.append('one\ntwo', 'three');
    expect(log.length).toBe(3);
  });

  it('ignores a non-string append and an empty one', () => {
    const seen: number[] = [];
    const log = createLogView({ height: 2, width: 10, onChange: (l) => seen.push(l.length) });
    log.append(7 as unknown as string);
    log.append();
    expect(log.length).toBe(0);
    expect(seen).toEqual([]);
  });

  it('wraps a long line when asked', () => {
    const log = createLogView({ height: 3, width: 6, wrap: true });
    log.append('aaa bbb ccc');
    expect(log.render().length).toBe(3);
    expect(trimmed(log.render()).join('|')).toContain('aaa');
  });

  it('cuts a long line when not', () => {
    const log = createLogView({ height: 1, width: 6 });
    log.append('aaaaaaaaaa');
    expect(plain(log.render()[0] as string)).toHaveLength(6);
  });

  it('clears, resets and draws through its node', () => {
    const log = createLogView({ height: 2, width: 8, lines: ['x'] });
    log.append('y');
    log.clear();
    expect(log.length).toBe(0);
    log.clear();
    log.reset();
    expect(log.value).toEqual(['x']);
    expect(String(log.spec.view?.({ focused: false, width: 8, height: 2 })).split('\n'))
      .toHaveLength(2);
    expect(log.spec.focusable).toBe(true);
  });

  it('takes an id and a follow toggle', () => {
    const log = createLogView({ id: 'log', height: 2, width: 8 });
    expect(log.spec.id).toBe('log');
    log.setFollow(false);
    expect(log.following).toBe(false);
    log.setFollow(false);
    log.setFollow(true);
    expect(log.following).toBe(true);
  });
});

describe('createStatusBar (v1.13.0)', () => {
  it('pins the sides and centres the middle in the bar', () => {
    // Centred in the bar, not in the gap between the sides — otherwise a clock
    // drifts as the left side changes.
    expect(createStatusBar({ left: ['L'], center: ['C'] }).render(11))
      .toBe('L    C     ');
  });

  it('joins a group with its separator', () => {
    expect(createStatusBar({ right: ['UTF-8', 'LF'] }).render(14)).toBe('    UTF-8 │ LF');
  });

  it('drops the centre before the leading edge', () => {
    // What a status bar is for is the thing pinned to the left.
    const bar = createStatusBar({ left: ['leftmost'], center: ['mid'], right: ['rgt'] });
    expect(bar.render(12)).toContain('leftmost');
  });

  it('replaces one group and leaves the others', () => {
    const bar = createStatusBar({ left: ['a'], right: ['z'] });
    bar.set({ left: ['b'] });
    expect(bar.render(6)).toBe('b    z');
    bar.set({});
    expect(bar.render(6)).toBe('b    z');
    bar.set({ center: ['m'], right: ['y'] });
    expect(bar.render(7)).toBe('b  m  y');
  });

  it('is not a focus stop', () => {
    const bar = createStatusBar({ left: ['x'] });
    expect(bar.spec.focusable).toBeUndefined();
    expect(bar.spec.height).toBe(1);
    expect(bar.spec.view?.({ focused: false, width: 4, height: 1 })).toBe('x   ');
  });

  it('takes a fill, an id and a width of nothing', () => {
    expect(createStatusBar({ left: ['x'], fill: '·' }).render(4)).toBe('x···');
    expect(createStatusBar({ left: ['x'], fill: '' }).render(2)).toBe('x ');
    expect(createStatusBar({ id: 's' }).spec.id).toBe('s');
    expect(createStatusBar({ left: ['x'] }).render(0)).toBe('');
    expect(createStatusBar({}).render(3)).toBe('   ');
  });

  it('ignores an empty or non-string segment', () => {
    expect(createStatusBar({ left: ['', 'a', null as unknown as string] }).render(4))
      .toBe('a   ');
  });
});

describe('createToasts (v1.13.0)', () => {
  it('expires on read rather than on a timer', () => {
    // No timer to clear, no callback firing into a stopped app, and a test
    // that advances the clock by a number instead of by waiting.
    let clock = 0;
    const toasts = createToasts({ duration: 1000, now: () => clock });
    toasts.show('Saved', 'success');
    expect(toasts.active()).toHaveLength(1);
    clock = 999;
    expect(toasts.active()).toHaveLength(1);
    clock = 1001;
    expect(toasts.active()).toHaveLength(0);
  });

  it('keeps the newest when there are too many', () => {
    const toasts = createToasts({ now: () => 0, max: 2 });
    toasts.show('a');
    toasts.show('b');
    toasts.show('c');
    expect(toasts.active().map((t) => t.text)).toEqual(['b', 'c']);
  });

  it('draws a mark that measures one cell', () => {
    // `✓` and `✗` are East-Asian-ambiguous and measure two here, which would
    // put a hole in every success notice.
    const toasts = createToasts({ now: () => 0, max: 4 });
    toasts.show('Saved', 'success');
    toasts.show('Careful', 'warning');
    toasts.show('Failed', 'error');
    toasts.show('Note');
    const rows = toasts.render(20);
    for (const row of rows) expect(plain(row)).toHaveLength(20);
    expect(rows.map((r) => plain(r).trimEnd())).toEqual([
      '√ Saved', '! Careful', 'x Failed', 'i Note',
    ]);
  });

  it('dismisses one early and clears them all', () => {
    const toasts = createToasts({ now: () => 0 });
    const id = toasts.show('a');
    toasts.show('b');
    expect(toasts.dismiss(id)).toBe(true);
    expect(toasts.dismiss(id)).toBe(false);
    expect(toasts.active()).toHaveLength(1);
    toasts.clear();
    expect(toasts.active()).toHaveLength(0);
  });

  it('takes a per-notice duration and custom marks', () => {
    let clock = 0;
    const toasts = createToasts({ duration: 1000, now: () => clock, marks: { info: '>' } });
    toasts.show('brief', 'info', 10);
    expect(toasts.render(10)[0]).toContain('>');
    clock = 50;
    expect(toasts.active()).toHaveLength(0);
  });

  it('falls back to info for an unknown kind, and to empty for a non-string', () => {
    const toasts = createToasts({ now: () => 0 });
    toasts.show('x', 'whatever' as 'info');
    toasts.show(7 as unknown as string);
    expect(toasts.active().map((t) => t.kind)).toEqual(['info', 'info']);
    expect(toasts.active()[1]?.text).toBe('');
  });

  it('draws through its node and takes an id', () => {
    const toasts = createToasts({ id: 't', now: () => 0 });
    expect(toasts.spec.id).toBe('t');
    toasts.show('x');
    expect(String(toasts.spec.view?.({ focused: false, width: 8, height: 1 }))).toContain('x');
    expect(toasts.render(0)).toEqual([]);
  });
});

describe('createMenu (v1.13.0)', () => {
  const items = [
    { id: 'copy', label: 'Copy', hint: '^C' },
    { id: 'paste', label: 'Paste', hint: '^V' },
    { separator: true },
    { id: 'del', label: 'Delete', disabled: true },
  ];

  it('draws nothing until it is opened', () => {
    const menu = createMenu({ items });
    expect(menu.render()).toEqual([]);
    expect(menu.open).toBe(false);
    menu.openAt(4, 2);
    expect(menu.open).toBe(true);
    expect(menu.at).toEqual({ x: 4, y: 2 });
    expect(trimmed(menu.render().map(plain))).toEqual([
      ' Copy   ^C',
      ' Paste  ^V',
      // The rule spans the menu's natural width, which the widest entry sets.
      '───────────',
      ' Delete',
    ]);
  });

  it('steps over separators and disabled entries', () => {
    const menu = createMenu({ items });
    menu.openAt();
    expect(menu.cursor).toBe(0);
    menu.handleKey(key('down'));
    expect(menu.cursor).toBe(1);
    menu.handleKey(key('down'));
    expect(menu.cursor).toBe(0);
    menu.handleKey(key('up'));
    expect(menu.cursor).toBe(1);
  });

  it('chooses with enter and reports the id', () => {
    const chosen: string[] = [];
    const menu = createMenu({ items, onSelect: (id) => chosen.push(id) });
    menu.openAt();
    expect(menu.handleKey(key('return'))).toBe(true);
    expect(chosen).toEqual(['copy']);
    expect(menu.open).toBe(false);
  });

  it('cancels on escape', () => {
    let cancelled = false;
    const menu = createMenu({ items, onCancel: () => { cancelled = true; } });
    menu.openAt();
    menu.handleKey(key('escape'));
    expect(menu.open).toBe(false);
    expect(cancelled).toBe(true);
    menu.close();
    expect(cancelled).toBe(true);
  });

  it('swallows every key while open, because it is modal', () => {
    const menu = createMenu({ items });
    menu.openAt();
    expect(menu.handleKey(key('q'))).toBe(true);
    expect(menu.handleKey(key('q', { ctrl: true }))).toBe(false);
    menu.close();
    expect(menu.handleKey(key('down'))).toBe(false);
    expect(menu.handleKey(null as unknown as KeyEvent)).toBe(false);
  });

  it('moves with home and end and chooses with space', () => {
    const chosen: string[] = [];
    const menu = createMenu({ items, onSelect: (id) => chosen.push(id) });
    menu.openAt();
    menu.handleKey(key('end'));
    expect(menu.cursor).toBe(1);
    menu.handleKey(key('home'));
    expect(menu.cursor).toBe(0);
    menu.handleKey(key('space'));
    expect(chosen).toEqual(['copy']);
  });

  it('chooses the row that was clicked, and ignores a dead one', () => {
    const chosen: string[] = [];
    const menu = createMenu({ items, onSelect: (id) => chosen.push(id) });
    menu.openAt();
    expect(menu.spec.onClick?.(click(2, 2))).toBe(false);
    expect(menu.spec.onClick?.(click(2, 3))).toBe(false);
    expect(menu.spec.onClick?.(click(2, 1))).toBe(true);
    expect(chosen).toEqual(['paste']);
    expect(menu.spec.onClick?.(click(2, 0))).toBe(false);
  });

  it('declares a focus trap while it is open', () => {
    const menu = createMenu({ items });
    expect(menu.spec.trapsFocus).toBe(false);
    menu.openAt();
    expect(menu.spec.trapsFocus).toBe(true);
  });

  it('reports its size and takes a width floor', () => {
    const menu = createMenu({ items, width: 24, id: 'm' });
    expect(menu.spec.id).toBe('m');
    expect(menu.size).toEqual({ width: 24, height: 0 });
    menu.openAt();
    expect(menu.size).toEqual({ width: 24, height: 4 });
    expect(plain(menu.render()[0] as string)).toHaveLength(24);
  });

  it('survives an empty or malformed list', () => {
    const menu = createMenu({ items: [null, 'x'] as never });
    menu.openAt();
    expect(menu.cursor).toBe(-1);
    expect(menu.choose()).toBe(false);
    expect(menu.handleKey(key('down'))).toBe(true);
    expect(menu.cursor).toBe(-1);
    expect(menu.handleKey(key('end'))).toBe(true);
  });

  it('falls back to the id when an entry has no label', () => {
    const menu = createMenu({ items: [{ id: 'bare' }] });
    menu.openAt();
    expect(plain(menu.render()[0] as string).trim()).toBe('bare');
  });

  it('does nothing when choosing an entry with no id', () => {
    const chosen: string[] = [];
    const menu = createMenu({ items: [{ label: 'no id' }], onSelect: (id) => chosen.push(id) });
    menu.openAt();
    expect(menu.choose()).toBe(true);
    expect(chosen).toEqual([]);
  });

  it('truncates an entry too long for the width', () => {
    const menu = createMenu({ items: [{ id: 'x', label: 'a very long entry indeed' }] });
    menu.openAt();
    expect(plain(menu.render(10)[0] as string)).toHaveLength(10);
  });
});

describe('createMenuBar (v1.13.0)', () => {
  const menus = [
    { id: 'file', label: 'File', items: [{ id: 'new', label: 'New', hint: '^N' }, { id: 'open', label: 'Open' }] },
    { id: 'edit', label: 'Edit', items: [{ id: 'undo', label: 'Undo' }] },
  ];

  it('moves between menus with left and right, inside one with up and down', () => {
    // Two cursors, which is the whole reason they are two.
    const bar = createMenuBar({ menus });
    bar.openMenu(0);
    expect([bar.openIndex, bar.cursor]).toEqual([0, 0]);
    bar.handleKey(key('down'));
    expect(bar.cursor).toBe(1);
    bar.handleKey(key('right'));
    expect(bar.openIndex).toBe(1);
    expect(bar.cursor).toBe(0);
    bar.handleKey(key('left'));
    expect(bar.openIndex).toBe(0);
  });

  it('wraps at both ends of the bar', () => {
    const bar = createMenuBar({ menus });
    bar.openMenu(0);
    bar.handleKey(key('left'));
    expect(bar.openIndex).toBe(1);
    bar.handleKey(key('right'));
    expect(bar.openIndex).toBe(0);
  });

  it('answers only the opening keys while closed', () => {
    const bar = createMenuBar({ menus });
    expect(bar.openIndex).toBe(-1);
    expect(bar.handleKey(key('q'))).toBe(false);
    expect(bar.handleKey(key('up'))).toBe(false);
    expect(bar.handleKey(key('down'))).toBe(true);
    expect(bar.openIndex).toBe(0);
    bar.close();
    expect(bar.handleKey(key('right'))).toBe(true);
    expect(bar.openIndex).toBe(0);
    bar.close();
    expect(bar.handleKey(key('left'))).toBe(true);
    expect(bar.openIndex).toBe(1);
    bar.close();
    expect(bar.handleKey(key('return'))).toBe(true);
    expect(bar.openIndex).toBe(0);
  });

  it('draws the bar and the dropdown as two things', () => {
    const bar = createMenuBar({ menus });
    expect(plain(bar.render(20))).toBe(' File  Edit         ');
    expect(bar.renderDropdown()).toEqual([]);
    bar.openMenu(1);
    expect(bar.dropdownX).toBe(6);
    expect(trimmed(bar.renderDropdown().map(plain))).toEqual([' Undo']);
  });

  it('chooses, cancels and swallows the rest', () => {
    const chosen: string[] = [];
    const bar = createMenuBar({ menus, onSelect: (id) => chosen.push(id) });
    bar.openMenu(0);
    bar.handleKey(key('return'));
    expect(chosen).toEqual(['new']);
    expect(bar.openIndex).toBe(-1);
    bar.openMenu(0);
    bar.handleKey(key('escape'));
    expect(bar.openIndex).toBe(-1);
    bar.openMenu(0);
    expect(bar.handleKey(key('q'))).toBe(true);
    expect(bar.handleKey(key('q', { ctrl: true }))).toBe(false);
    bar.openMenu(0);
    bar.handleKey(key('space'));
    expect(chosen).toEqual(['new', 'new']);
  });

  it('opens and closes from a click on a title', () => {
    const bar = createMenuBar({ menus, id: 'bar' });
    expect(bar.spec.id).toBe('bar');
    expect(bar.spec.onClick?.(click(7, 0))).toBe(true);
    expect(bar.openIndex).toBe(1);
    expect(bar.spec.onClick?.(click(7, 0))).toBe(true);
    expect(bar.openIndex).toBe(-1);
    expect(bar.spec.onClick?.(click(-1, 0))).toBe(false);
  });

  it('chooses from a click in the dropdown', () => {
    const chosen: string[] = [];
    const bar = createMenuBar({ menus, onSelect: (id) => chosen.push(id) });
    bar.openMenu(0);
    expect(bar.dropdown.onClick?.(click(2, 1))).toBe(true);
    expect(chosen).toEqual(['open']);
    expect(bar.dropdown.onClick?.(click(2, 9))).toBe(false);
  });

  it('ignores an index that is not there, and a menu with no items', () => {
    const bar = createMenuBar({ menus: [{ id: 'empty', label: 'Empty' }, null] as never });
    bar.openMenu(9);
    expect(bar.openIndex).toBe(-1);
    bar.openMenu(0);
    expect(bar.cursor).toBe(-1);
    expect(bar.renderDropdown()).toEqual([]);
    bar.handleKey(key('down'));
    expect(bar.cursor).toBe(-1);
    expect(bar.dropdownX).toBe(0);
  });

  it('truncates a bar too narrow for its titles', () => {
    const bar = createMenuBar({ menus });
    expect(plain(bar.render(5))).toHaveLength(5);
    expect(bar.spec.height).toBe(1);
  });

  it('falls back to the id for a title', () => {
    const bar = createMenuBar({ menus: [{ id: 'raw', items: [] }] });
    expect(plain(bar.render(8)).trim()).toBe('raw');
  });
});

describe('createSplit (v1.13.0)', () => {
  it('hands out the two pane sizes and the divider', () => {
    const split = createSplit({ total: 40, at: 12, min: 6 });
    expect(split.sizes()).toEqual({ first: 12, second: 27, divider: 1 });
    expect(split.at).toBe(12);
    expect(split.total).toBe(40);
  });

  it('clamps to the minimum rather than refusing', () => {
    const split = createSplit({ total: 40, at: 12, min: 6 });
    split.setAt(2);
    expect(split.at).toBe(6);
    split.setAt(100);
    expect(split.at).toBe(33);
  });

  it('halves a split with no room for both minimums', () => {
    const split = createSplit({ total: 10, at: 5, min: 8 });
    expect(split.at).toBe(4);
    expect(split.sizes().first + split.sizes().second + 1).toBe(10);
  });

  it('follows a drag that has left the divider', () => {
    // Every report after the first lands on a pane, not on the divider — the
    // gesture tracker's capture is what routes them here, and the reason the
    // delta has to come from where the grab began.
    const split = createSplit({ total: 40, at: 20, min: 4 });
    expect(split.divider.onDrag?.(drag('start', 20))).toBe(true);
    expect(split.divider.onDrag?.(drag('move', 28))).toBe(true);
    expect(split.at).toBe(28);
    split.divider.onDrag?.(drag('end', 24));
    expect(split.at).toBe(24);
  });

  it('reports a resize while dragging', () => {
    const seen: number[] = [];
    const split = createSplit({ total: 40, at: 20, min: 4, onResize: (at) => seen.push(at) });
    split.divider.onDrag?.(drag('start', 20));
    split.divider.onDrag?.(drag('move', 22));
    split.divider.onDrag?.(drag('move', 22));
    expect(seen).toEqual([22]);
  });

  it('keeps the divider in proportion when the space changes', () => {
    // A terminal resize should not collapse a sidebar that was comfortable.
    const split = createSplit({ total: 40, at: 10, min: 2 });
    split.setTotal(80);
    expect(split.at).toBe(20);
    split.setTotal(0);
    expect(split.at).toBe(0);
  });

  it('moves with the arrows along its own axis', () => {
    const across = createSplit({ total: 20, at: 10, min: 2, step: 2 });
    expect(across.handleKey(key('left'))).toBe(true);
    expect(across.at).toBe(8);
    expect(across.handleKey(key('right'))).toBe(true);
    expect(across.at).toBe(10);
    expect(across.handleKey(key('up'))).toBe(false);

    const down = createSplit({ layout: 'rows', total: 20, at: 10, min: 2 });
    expect(down.handleKey(key('down'))).toBe(true);
    expect(down.at).toBe(11);
    expect(down.handleKey(key('up'))).toBe(true);
    expect(down.handleKey(key('left'))).toBe(false);
  });

  it('jumps to either end', () => {
    const split = createSplit({ total: 20, at: 10, min: 3 });
    split.handleKey(key('home'));
    expect(split.at).toBe(3);
    split.handleKey(key('end'));
    expect(split.at).toBe(16);
    expect(split.handleKey(key('q'))).toBe(false);
    expect(split.handleKey(key('left', { ctrl: true }))).toBe(false);
    expect(split.handleKey(null as unknown as KeyEvent)).toBe(false);
  });

  it('draws a divider down its own axis', () => {
    const across = createSplit({ total: 20, at: 10 });
    expect(String(across.divider.view?.({ focused: false, width: 1, height: 3 })))
      .toBe('│\n│\n│');
    const down = createSplit({ layout: 'rows', total: 20, at: 10 });
    expect(String(down.divider.view?.({ focused: false, width: 4, height: 1 }))).toBe('────');
    const heavy = createSplit({ total: 20, at: 10, style: 'heavy' });
    expect(String(heavy.divider.view?.({ focused: false, width: 1, height: 1 }))).toBe('┃');
    const unknown = createSplit({ total: 20, at: 10, style: 'neon' as 'single' });
    expect(String(unknown.divider.view?.({ focused: false, width: 1, height: 1 }))).toBe('│');
  });

  it('defaults to the middle, takes an id and resets', () => {
    const split = createSplit({ total: 21, id: 'div' });
    expect(split.spec.id).toBe('div');
    expect(split.at).toBe(10);
    split.setAt(4);
    split.reset();
    expect(split.at).toBe(10);
    expect(split.value).toBe(split.at);
  });

  it('survives having no total', () => {
    const split = createSplit();
    expect(split.sizes()).toEqual({ first: 0, second: 0, divider: 1 });
    split.setAt(5);
    expect(split.at).toBe(0);
  });
});

describe('the gallery — the remaining corners (v1.13.0)', () => {
  it('a status bar segment wider than the bar is cut at the edge', () => {
    const bar = createStatusBar({ left: ['a long left segment'] });
    expect(bar.render(5)).toHaveLength(5);
    expect(createStatusBar({ center: ['wide centre text'] }).render(4)).toHaveLength(4);
  });

  it('a log clamps an offset past the end', () => {
    const log = createLogView({ height: 5, width: 10, follow: false });
    log.append('a', 'b', 'c', 'd', 'e', 'f');
    log.scrollTo(99);
    expect(log.offset).toBe(1);
    // And again after the content shrinks under it.
    log.clear();
    log.append('x');
    expect(log.render()).toHaveLength(5);
    expect(log.offset).toBe(0);
  });

  it('a log that is following ignores the discard adjustment', () => {
    const log = createLogView({ height: 2, width: 10, limit: 3 });
    log.append('a', 'b', 'c', 'd');
    expect(log.following).toBe(true);
    expect(trimmed(log.render())).toEqual(['c', 'd']);
  });

  it('a menu of only separators goes nowhere', () => {
    const menu = createMenu({ items: [{ separator: true }, { separator: true }] });
    menu.openAt();
    expect(menu.cursor).toBe(-1);
    expect(menu.handleKey(key('down'))).toBe(true);
    expect(menu.cursor).toBe(-1);
    expect(menu.size.width).toBe(2);
  });

  it('a menu bar of only disabled entries goes nowhere inside', () => {
    const bar = createMenuBar({
      menus: [{ id: 'm', label: 'M', items: [{ id: 'a', label: 'A', disabled: true }] }],
    });
    bar.openMenu(0);
    expect(bar.cursor).toBe(-1);
    bar.handleKey(key('up'));
    expect(bar.cursor).toBe(-1);
    expect(bar.handleKey(key('return'))).toBe(true);
  });

  it('a menu bar dropdown ignores a click on a separator', () => {
    const bar = createMenuBar({
      menus: [{ id: 'm', label: 'M', items: [{ separator: true }, { id: 'a', label: 'A' }] }],
    });
    bar.openMenu(0);
    expect(bar.dropdown.onClick?.(click(2, 0))).toBe(false);
  });

  it('draws the bar and the dropdown through their nodes', () => {
    const bar = createMenuBar({
      menus: [{ id: 'm', label: 'M', items: [{ id: 'a', label: 'A' }] }],
    });
    bar.openMenu(0);
    expect(String(bar.spec.view?.({ focused: false, width: 8, height: 1 }))).toContain('M');
    expect(String(bar.dropdown.view?.({ focused: false, width: 8, height: 1 }))).toContain('A');
  });

  it('a menu reports its natural width through the node spec', () => {
    const menu = createMenu({ items: [{ id: 'a', label: 'Wide label' }] });
    expect(menu.spec.width).toBe(12);
  });
});

describe('the gallery — the last corners (v1.13.0)', () => {
  it('a status bar stops at the edge when a wide glyph straddles it', () => {
    // A double-width glyph can start inside the bar and end outside it, which
    // the per-cell write has to notice rather than running off the row.
    const bar = createStatusBar({ left: ['日本語テキスト'] });
    expect(bar.render(5)).toHaveLength(5);
    expect(createStatusBar({ right: ['日本語'] }).render(5)).toHaveLength(5);
  });

  it('a log not at the bottom keeps its place when lines are discarded', () => {
    // The offset is an index into the buffer; dropping from the front moves it.
    const log = createLogView({ height: 2, width: 10, limit: 5, follow: false });
    log.append('a', 'b', 'c', 'd', 'e');
    log.scrollTo(1);
    expect(log.following).toBe(false);
    expect(log.offset).toBe(1);
    log.append('f');
    expect(log.offset).toBe(0);
    expect(trimmed(log.render())).toEqual(['b', 'c']);
  });

  it('a log clamps a stale offset when the content shrinks under it', () => {
    const log = createLogView({ height: 2, width: 10, follow: false });
    log.append('a', 'b', 'c', 'd', 'e');
    log.scrollTo(2);
    expect(log.offset).toBe(2);
    log.clear();
    log.append('x', 'y', 'z');
    log.scrollTo(1);
    expect(trimmed(log.render())).toEqual(['y', 'z']);
  });

  it('a menu draws through its node view', () => {
    const menu = createMenu({ items: [{ id: 'a', label: 'Alpha' }] });
    menu.openAt();
    expect(String(menu.spec.view?.({ focused: true, width: 9, height: 1 }))).toContain('Alpha');
  });
});

describe('createLogView — a wrapped pane changes height with its width (v1.13.0)', () => {
  it('clamps an offset that was valid at a narrower width', () => {
    // Wrapping makes the row count a function of the width, so an offset that
    // was in range when the pane was narrow is past the end once it widens.
    const log = createLogView({ height: 2, width: 6, wrap: true, follow: false });
    for (let i = 0; i < 5; i++) log.append(`line ${i} with several words`);
    // Mid-range at the narrow width, so following stays off.
    log.scrollTo(5);
    expect(log.following).toBe(false);
    expect(log.offset).toBe(5);
    // Past the end at the wide one, where every line is a single row.
    log.render(60, 2);
    expect(log.offset).toBe(3);
  });
});

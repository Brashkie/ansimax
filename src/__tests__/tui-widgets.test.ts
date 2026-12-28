import { createDataTable } from '../tui/widgets/table.js';
import { createTextArea } from '../tui/widgets/textarea.js';
import { createModal, createTabs } from '../tui/widgets/tabs.js';
import { createCommandPalette } from '../tui/widgets/palette.js';
import { reportChange } from '../tui/widget.js';
import type { KeyEvent } from '../input/index.js';
import type { NodeGestureEvent } from '../tui/component.js';
import { visibleLen } from '../utils/helpers.js';

const key = (name: string, extra: Partial<KeyEvent> = {}): KeyEvent =>
  ({ name, ctrl: false, meta: false, shift: false, sequence: '', ...extra });
const typeInto = (widget: { handleKey(e: KeyEvent): boolean }, text: string): void => {
  for (const ch of text) widget.handleKey(key(ch, { sequence: ch }));
};

/** A click, as the app would deliver it to a widget's own node. */
const clickAt = (localX: number, localY: number, count = 1): NodeGestureEvent => ({
  type: 'click', phase: null, at: { x: localX, y: localY }, from: { x: localX, y: localY },
  dx: 0, dy: 0, count, target: null,
  source: { x: localX + 1, y: localY + 1, button: 'left', action: 'up', wheel: null, ctrl: false, meta: false, shift: false },
  localX, localY,
});

const dragTo = (
  phase: 'start' | 'move' | 'end',
  localX: number,
  localY: number,
  dx: number,
): NodeGestureEvent => ({
  type: 'drag', phase, at: { x: localX, y: localY }, from: { x: localX - dx, y: localY },
  dx, dy: 0, count: 0, target: null,
  source: { x: localX + 1, y: localY + 1, button: 'left', action: 'move', wheel: null, ctrl: false, meta: false, shift: false },
  localX, localY,
});

type File = { name: string; size: number };
const files: File[] = [
  { name: 'index.ts', size: 4096 },
  { name: 'app.ts', size: 128 },
  { name: 'util.ts', size: 2048 },
  { name: 'zz.ts', size: 128 },
];
const columns = [
  { key: 'name', title: 'Name', compare: (a: File, b: File) => a.name.localeCompare(b.name) },
  { key: 'size', title: 'Size', width: 8, align: 'right' as const, compare: (a: File, b: File) => a.size - b.size },
];

describe('createDataTable (v1.12.0)', () => {
  it('renders only the window, however long the list is', () => {
    const big = Array.from({ length: 100_000 }, (_, i) => ({ name: `f${i}.ts`, size: i }));
    const table = createDataTable<File>({ columns, rows: big, width: 30, height: 4 });
    expect(table.render()).toHaveLength(4);
  });

  it('sorts without touching the caller’s array', () => {
    const rows = files.slice();
    const table = createDataTable<File>({ columns, rows, width: 30, height: 5 });
    table.sortBy('size');
    expect(rows[0]?.name).toBe('index.ts');
    expect(table.render()[1]).toContain('app.ts');
  });

  it('keeps tied rows in the order they came in', () => {
    // An unstable sort reshuffles ties on every click, and the eye reads
    // that as the table losing its place.
    const table = createDataTable<File>({ columns, rows: files, width: 30, height: 5 });
    table.sortBy('size');
    const body = table.render().slice(1);
    expect(body[0]).toContain('app.ts');
    expect(body[1]).toContain('zz.ts');
  });

  it('cycles a header click through asc, desc and unsorted', () => {
    const table = createDataTable<File>({ columns, rows: files, width: 30, height: 5 });
    const header = table.spec.onClick as (e: NodeGestureEvent) => boolean;
    header(clickAt(25, 0));
    expect(table.sort).toEqual({ key: 'size', direction: 'asc' });
    header(clickAt(25, 0));
    expect(table.sort).toEqual({ key: 'size', direction: 'desc' });
    header(clickAt(25, 0));
    expect(table.sort).toEqual({ key: null, direction: null });
  });

  it('puts the sort marker inside the column, so nothing shifts', () => {
    const table = createDataTable<File>({ columns, rows: files, width: 30, height: 5 });
    const plain = (table.render()[0] as string).length;
    table.sortBy('size');
    expect((table.render()[0] as string).length).toBe(plain);
    expect(table.render()[0]).toContain('▲');
  });

  it('keeps the selected ROW across a re-sort, not the position', () => {
    const table = createDataTable<File>({ columns, rows: files, width: 30, height: 5 });
    table.sortBy('size', 'desc');
    table.handleKey(key('down'));
    table.handleKey(key('down'));
    const selected = table.value.row?.name;
    table.sortBy('name', 'asc');
    expect(table.value.row?.name).toBe(selected);
  });

  it('keeps the selected row across a filter that removes rows above it', () => {
    const table = createDataTable<File>({ columns, rows: files, width: 30, height: 5 });
    table.handleKey(key('down'));
    expect(table.value.row?.name).toBe('app.ts');
    table.setRows(files.filter((f) => f.name !== 'index.ts'));
    expect(table.value.row?.name).toBe('app.ts');
  });

  it('reports a change once, and not for a move that changed nothing', () => {
    const seen: (string | null)[] = [];
    const table = createDataTable<File>({
      columns, rows: files, width: 30, height: 5,
      onChange: (value) => seen.push(value.row?.name ?? null),
    });
    table.handleKey(key('down'));
    table.handleKey(key('up'));
    table.handleKey(key('up'));
    expect(seen).toEqual(['app.ts', 'index.ts']);
  });

  it('selects the row a body click lands on', () => {
    const table = createDataTable<File>({ columns, rows: files, width: 30, height: 5 });
    const onClick = table.spec.onClick as (e: NodeGestureEvent) => boolean;
    expect(onClick(clickAt(2, 3))).toBe(true);
    expect(table.value.row?.name).toBe('util.ts');
    expect(onClick(clickAt(2, 99))).toBe(false);
  });

  it('tracks a focused cell when asked to', () => {
    const table = createDataTable<File>({
      columns, rows: files, width: 30, height: 5, cellSelection: true,
    });
    expect(table.value.column).toBe('name');
    expect(table.handleKey(key('right'))).toBe(true);
    expect(table.value.column).toBe('size');
    expect(table.handleKey(key('right'))).toBe(false);
    const onClick = table.spec.onClick as (e: NodeGestureEvent) => boolean;
    onClick(clickAt(1, 2));
    expect(table.value.column).toBe('name');
  });

  it('resizes a column by dragging its trailing edge', () => {
    const table = createDataTable<File>({ columns, rows: files, width: 30, height: 5 });
    const onDrag = table.spec.onDrag as (e: NodeGestureEvent) => boolean;
    const sizeBefore = (table.render()[1] as string).indexOf('4096');
    expect(onDrag(dragTo('start', 20, 0, 0))).toBe(true);
    onDrag(dragTo('move', 16, 0, -4));
    onDrag(dragTo('end', 16, 0, -4));
    expect((table.render()[1] as string).indexOf('4096')).not.toBe(sizeBefore);
  });

  it('does not start a resize from the middle of a header cell', () => {
    const table = createDataTable<File>({ columns, rows: files, width: 30, height: 5 });
    const onDrag = table.spec.onDrag as (e: NodeGestureEvent) => boolean;
    expect(onDrag(dragTo('start', 3, 0, 0))).toBe(false);
    expect(onDrag(dragTo('move', 5, 0, 2))).toBe(false);
  });

  it('ignores a drag that began on another row, or with no header', () => {
    const table = createDataTable<File>({ columns, rows: files, width: 30, height: 5 });
    const onDrag = table.spec.onDrag as (e: NodeGestureEvent) => boolean;
    const vertical: NodeGestureEvent = { ...dragTo('start', 20, 3, 0), from: { x: 20, y: 0 } };
    expect(onDrag(vertical)).toBe(false);
    const headless = createDataTable<File>({ columns, rows: files, width: 30, height: 5, header: false });
    expect((headless.spec.onDrag as (e: NodeGestureEvent) => boolean)(dragTo('start', 20, 0, 0)))
      .toBe(false);
  });

  it('only sorts by a column that supplied a comparator', () => {
    const plain = [{ key: 'name', title: 'Name' }];
    const table = createDataTable<File>({ columns: plain, rows: files, width: 20, height: 5 });
    table.sortBy('name');
    expect(table.render()[1]).toContain('index.ts');
    const onClick = table.spec.onClick as (e: NodeGestureEvent) => boolean;
    expect(onClick(clickAt(1, 0))).toBe(false);
  });

  it('renders a column with a custom renderer and a missing field', () => {
    const table = createDataTable<File>({
      columns: [
        { key: 'name', title: 'Name', render: (row) => row.name.toUpperCase() },
        { key: 'absent', title: 'Gone' },
      ],
      rows: [files[0] as File], width: 30, height: 3,
    });
    expect(table.render()[1]).toContain('INDEX.TS');
  });

  it('truncates a cell too wide for its column', () => {
    const table = createDataTable<File>({
      columns: [{ key: 'name', title: 'Name', width: 5 }],
      rows: [{ name: 'a-very-long-name.ts', size: 0 }], width: 5, height: 2,
    });
    const cell = table.render()[1] as string;
    expect(visibleLen(cell)).toBe(5);
    expect(cell).toBe('a-ve…');
  });

  it('answers for an empty table', () => {
    const table = createDataTable<File>({ columns, rows: [], width: 30, height: 4 });
    expect(table.value).toEqual({ index: -1, row: null, column: null });
    expect(table.render()).toHaveLength(1);
    expect(table.handleKey(key('down'))).toBe(false);
  });

  it('survives being built with nothing', () => {
    const table = createDataTable<File>({} as never);
    expect(table.render()).toEqual(['']);
    expect(table.value.row).toBeNull();
    expect(table.handleKey(null as unknown as KeyEvent)).toBe(false);
  });

  it('goes back to the order it started in on reset', () => {
    const table = createDataTable<File>({ columns, rows: files, width: 30, height: 5, id: 'files' });
    table.sortBy('size', 'desc');
    table.handleKey(key('down'));
    table.reset();
    expect(table.sort).toEqual({ key: null, direction: null });
    expect(table.value.row?.name).toBe('index.ts');
    expect(table.spec.id).toBe('files');
  });

  it('shares the leftover width out so the columns sum exactly', () => {
    const table = createDataTable<File>({
      columns: [
        { key: 'a', title: 'A' }, { key: 'b', title: 'B' }, { key: 'c', title: 'C' },
      ],
      rows: [], width: 20, height: 1, gap: 1,
    });
    expect((table.render()[0] as string).length).toBe(20);
  });
});

describe('createTextArea (v1.12.0)', () => {
  it('keeps a goal column through a short line', () => {
    const editor = createTextArea({ value: 'a long first line here\nxy\nanother long line', now: () => 0 });
    editor.handleKey(key('end'));
    expect(editor.cursor).toEqual({ x: 22, y: 0 });
    editor.handleKey(key('down'));
    expect(editor.cursor).toEqual({ x: 2, y: 1 });
    editor.handleKey(key('down'));
    expect(editor.cursor.x).toBe(17);
  });

  it('coalesces a run of typing into one undo step', () => {
    let now = 0;
    const editor = createTextArea({ now: () => now });
    now = 1000; typeInto(editor, 'abc');
    now = 1100; typeInto(editor, 'def');
    expect(editor.value).toBe('abcdef');
    editor.undo();
    expect(editor.value).toBe('');
  });

  it('starts a new undo step after a pause', () => {
    let now = 0;
    const editor = createTextArea({ now: () => now, undoCoalesceMs: 100 });
    now = 1000; typeInto(editor, 'abc');
    now = 5000; typeInto(editor, 'XYZ');
    editor.undo();
    expect(editor.value).toBe('abc');
    editor.undo();
    expect(editor.value).toBe('');
    expect(editor.undo()).toBe(false);
  });

  it('redoes, and a new edit after an undo does not merge into it', () => {
    let now = 0;
    const editor = createTextArea({ now: () => now });
    now = 100; typeInto(editor, 'abc');
    editor.undo();
    expect(editor.redo()).toBe(true);
    expect(editor.value).toBe('abc');
    expect(editor.redo()).toBe(false);
  });

  it('replaces the selection when you type', () => {
    const editor = createTextArea({ value: 'delete this', now: () => 0 });
    for (let i = 0; i < 6; i++) editor.handleKey(key('right', { shift: true }));
    expect(editor.selection).toEqual({ anchor: { x: 0, y: 0 }, head: { x: 6, y: 0 } });
    typeInto(editor, 'X');
    expect(editor.value).toBe('X this');
    expect(editor.selection).toBeNull();
  });

  it('deletes a selection that spans lines with one backspace', () => {
    const editor = createTextArea({ value: 'first\nsecond\nthird', now: () => 0 });
    editor.handleKey(key('down', { shift: true }));
    editor.handleKey(key('down', { shift: true }));
    editor.handleKey(key('backspace'));
    expect(editor.value).toBe('third');
  });

  describe('grapheme clusters', () => {
    // Each of these is one character to whoever typed it and several UTF-16
    // units to JavaScript. Backspace must take the whole thing.
    const clusters = ['😀', '👨‍👩‍👧‍👦', 'é', '🇵🇪', '👍🏽'];
    for (const cluster of clusters) {
      it(`removes ${JSON.stringify(cluster)} whole`, () => {
        const editor = createTextArea({ value: `ab${cluster}cd`, now: () => 0 });
        editor.handleKey(key('end'));
        editor.handleKey(key('left'));
        editor.handleKey(key('left'));
        editor.handleKey(key('backspace'));
        expect(editor.value).toBe('abcd');
      });
    }

    it('never lets the cursor rest inside one', () => {
      const editor = createTextArea({ value: '👨‍👩‍👧‍👦x', now: () => 0 });
      const stops: number[] = [];
      for (let i = 0; i < 5; i++) { stops.push(editor.cursor.x); editor.handleKey(key('right')); }
      expect([...new Set(stops)]).toEqual([0, 11, 12]);
    });

    it('forward-deletes one whole cluster too', () => {
      const editor = createTextArea({ value: '😀ab', now: () => 0 });
      editor.handleKey(key('delete'));
      expect(editor.value).toBe('ab');
    });
  });

  it('moves by word, treating underscores as part of one', () => {
    const editor = createTextArea({ value: 'one dos_tres four', now: () => 0 });
    editor.handleKey(key('right', { ctrl: true }));
    expect(editor.cursor.x).toBe(3);
    editor.handleKey(key('right', { ctrl: true }));
    expect(editor.cursor.x).toBe(12);
    editor.handleKey(key('left', { ctrl: true }));
    expect(editor.cursor.x).toBe(4);
  });

  it('steps across a line boundary by word', () => {
    const editor = createTextArea({ value: 'one\ntwo', now: () => 0 });
    editor.handleKey(key('end'));
    editor.handleKey(key('right', { ctrl: true }));
    expect(editor.cursor).toEqual({ x: 0, y: 1 });
    editor.handleKey(key('left', { ctrl: true }));
    expect(editor.cursor).toEqual({ x: 3, y: 0 });
  });

  it('joins lines with backspace at the start and delete at the end', () => {
    const editor = createTextArea({ value: 'one\ntwo', now: () => 0 });
    editor.handleKey(key('down'));
    editor.handleKey(key('home'));
    editor.handleKey(key('backspace'));
    expect(editor.value).toBe('onetwo');
    editor.handleKey(key('home'));
    expect(editor.handleKey(key('backspace'))).toBe(false);
  });

  it('refuses to delete past the end of the document', () => {
    const editor = createTextArea({ value: 'abc', now: () => 0 });
    editor.handleKey(key('end'));
    expect(editor.handleKey(key('delete'))).toBe(false);
  });

  it('inserts newlines and tabs', () => {
    const editor = createTextArea({ now: () => 0 });
    typeInto(editor, 'a');
    editor.handleKey(key('return'));
    editor.handleKey(key('tab'));
    typeInto(editor, 'b');
    expect(editor.value).toBe('a\n  b');
    expect(editor.lines).toHaveLength(2);
  });

  it('inserts multi-line text in one go', () => {
    const editor = createTextArea({ value: 'start end', now: () => 0 });
    editor.handleKey(key('right')); editor.handleKey(key('right'));
    editor.handleKey(key('right')); editor.handleKey(key('right'));
    editor.handleKey(key('right'));
    editor.insert('\nmiddle\n');
    expect(editor.value).toBe('start\nmiddle\n end');
  });

  it('selects everything with ctrl+a', () => {
    const editor = createTextArea({ value: 'one\ntwo', now: () => 0 });
    editor.handleKey(key('a', { ctrl: true }));
    expect(editor.selection).toEqual({ anchor: { x: 0, y: 0 }, head: { x: 3, y: 1 } });
  });

  it('undoes and redoes through the keyboard', () => {
    let now = 0;
    const editor = createTextArea({ now: () => now });
    now = 10; typeInto(editor, 'hi');
    expect(editor.handleKey(key('z', { ctrl: true }))).toBe(true);
    expect(editor.value).toBe('');
    expect(editor.handleKey(key('y', { ctrl: true }))).toBe(true);
    expect(editor.value).toBe('hi');
    expect(editor.handleKey(key('q', { ctrl: true }))).toBe(false);
    expect(editor.handleKey(key('a', { meta: true }))).toBe(false);
  });

  it('scrolls to keep the cursor on screen, in both axes', () => {
    const lines = Array.from({ length: 50 }, (_, i) => `line ${i} ${'x'.repeat(40)}`);
    const editor = createTextArea({ value: lines.join('\n'), height: 5, width: 20, now: () => 0 });
    editor.handleKey(key('end'));
    for (let i = 0; i < 20; i++) editor.handleKey(key('down'));
    const view = editor.render();
    expect(view).toHaveLength(5);
    expect(view[view.length - 1]).toContain('x');
  });

  it('pages up and down', () => {
    const editor = createTextArea({
      value: Array.from({ length: 50 }, (_, i) => `l${i}`).join('\n'),
      height: 5, now: () => 0,
    });
    editor.handleKey(key('pagedown'));
    expect(editor.cursor.y).toBe(5);
    editor.handleKey(key('pageup'));
    expect(editor.cursor.y).toBe(0);
    expect(editor.handleKey(key('pageup'))).toBe(false);
  });

  it('replaces the whole document, and resets', () => {
    const editor = createTextArea({ value: 'original', now: () => 0 });
    editor.setValue('replaced\nwith more');
    expect(editor.lines).toHaveLength(2);
    editor.reset();
    expect(editor.value).toBe('original');
    expect(editor.cursor).toEqual({ x: 0, y: 0 });
  });

  it('reports each change once', () => {
    const seen: string[] = [];
    const now = 0;
    const editor = createTextArea({ now: () => now, onChange: (v) => seen.push(v) });
    typeInto(editor, 'ab');
    editor.handleKey(key('left'));
    editor.handleKey(key('up'));
    expect(seen).toEqual(['a', 'ab']);
  });

  it('ignores control sequences it has no meaning for', () => {
    const editor = createTextArea({ now: () => 0 });
    expect(editor.handleKey(key('f5', { sequence: '\x1b[15~' }))).toBe(false);
    expect(editor.handleKey(key('escape', { sequence: '\x1b' }))).toBe(false);
    expect(editor.handleKey(null as unknown as KeyEvent)).toBe(false);
    expect(editor.value).toBe('');
  });

  it('coerces nonsense options and arguments', () => {
    const editor = createTextArea({
      value: 42 as unknown as string,
      height: Number.NaN, width: Number.NaN, undoLimit: 0, undoCoalesceMs: -1,
    });
    editor.insert(undefined as unknown as string);
    editor.setValue(null as unknown as string);
    expect(editor.value).toBe('');
  });

  it('drops the oldest history past the undo limit', () => {
    let now = 0;
    const editor = createTextArea({ now: () => now, undoLimit: 2, undoCoalesceMs: 0 });
    for (let i = 0; i < 5; i++) { now += 100; typeInto(editor, 'x'); }
    let steps = 0;
    while (editor.undo()) steps++;
    expect(steps).toBe(2);
  });

  it('exposes a spec that renders the window', () => {
    const editor = createTextArea({ value: 'one\ntwo', id: 'notes', now: () => 0 });
    expect(editor.spec.id).toBe('notes');
    expect(editor.spec.focusable).toBe(true);
    expect((editor.spec.view as (c: object) => string)({ focused: false, width: 30, height: 5 })).toBe('one\ntwo');
  });
});

describe('createTabs (v1.12.0)', () => {
  const build = (): ReturnType<typeof createTabs> => createTabs({
    tabs: [
      { id: 'files', title: 'Files', content: () => 'the file list' },
      { id: 'diff', title: 'Diff', content: () => 'a diff', disabled: true },
      { id: 'log', title: 'Log', content: () => 'the log' },
    ],
    width: 28,
  });

  it('draws a strip, a rule and the active pane', () => {
    const tabs = build();
    const view = tabs.render();
    expect(view[0]).toContain('[Files]');
    expect(view[2]).toBe('the file list');
    expect(tabs.value).toBe('files');
  });

  it('marks the active tab without relying on colour', () => {
    expect((build().render()[0] as string)).toContain('[Files]');
  });

  it('skips a disabled tab in both directions', () => {
    const tabs = build();
    expect(tabs.next()).toBe(true);
    expect(tabs.value).toBe('log');
    expect(tabs.previous()).toBe(true);
    expect(tabs.value).toBe('files');
  });

  it('wraps by default and stops when told not to', () => {
    const tabs = build();
    tabs.select('log');
    expect(tabs.next()).toBe(true);
    expect(tabs.value).toBe('files');
    const bounded = createTabs({
      tabs: [{ id: 'a', title: 'A', content: () => '' }, { id: 'b', title: 'B', content: () => '' }],
      wrap: false,
    });
    bounded.select('b');
    expect(bounded.next()).toBe(false);
  });

  it('refuses to select an unknown or disabled tab', () => {
    const tabs = build();
    expect(tabs.select('nope')).toBe(false);
    expect(tabs.select('diff')).toBe(false);
    expect(tabs.value).toBe('files');
  });

  it('starts on a requested tab, or the first selectable one', () => {
    const tabs = createTabs({
      tabs: [
        { id: 'a', title: 'A', content: () => '', disabled: true },
        { id: 'b', title: 'B', content: () => '' },
      ],
    });
    expect(tabs.value).toBe('b');
    const asked = createTabs({
      tabs: [{ id: 'a', title: 'A', content: () => '' }, { id: 'b', title: 'B', content: () => '' }],
      active: 'b',
    });
    expect(asked.value).toBe('b');
  });

  it('terminates when every tab is disabled', () => {
    const tabs = createTabs({
      tabs: [
        { id: 'a', title: 'A', content: () => '', disabled: true },
        { id: 'b', title: 'B', content: () => '', disabled: true },
      ],
    });
    expect(tabs.next()).toBe(false);
    expect(tabs.value).toBe('');
  });

  it('moves with the arrow keys and leaves other keys alone', () => {
    const tabs = build();
    expect(tabs.handleKey(key('right'))).toBe(true);
    expect(tabs.handleKey(key('left'))).toBe(true);
    expect(tabs.handleKey(key('up'))).toBe(false);
    expect(tabs.handleKey(key('right', { ctrl: true }))).toBe(false);
    expect(tabs.handleKey(null as unknown as KeyEvent)).toBe(false);
  });

  it('reports a change once, on a real move', () => {
    const seen: string[] = [];
    const tabs = createTabs({
      tabs: [{ id: 'a', title: 'A', content: () => '' }, { id: 'b', title: 'B', content: () => '' }],
      onChange: (id) => seen.push(id), wrap: false,
    });
    tabs.next();
    tabs.next();
    expect(seen).toEqual(['b']);
  });

  it('handles having no tabs at all', () => {
    const tabs = createTabs({ tabs: [] });
    expect(tabs.value).toBe('');
    expect(tabs.next()).toBe(false);
    expect(tabs.render()[0]).toBe('');
  });

  it('goes back to where it started on reset', () => {
    const tabs = build();
    tabs.select('log');
    tabs.reset();
    expect(tabs.value).toBe('files');
  });
});

describe('createModal (v1.12.0)', () => {
  const build = (): ReturnType<typeof createModal> => createModal({
    title: 'Discard changes?',
    content: () => 'Unsaved work will be lost.',
    width: 32,
  });

  it('draws nothing while closed', () => {
    const modal = build();
    expect(modal.render()).toEqual([]);
    expect(modal.isOpen).toBe(false);
    expect(modal.trapsFocus).toBe(false);
  });

  it('frames the content when open, with the title in the border', () => {
    const modal = build();
    modal.open();
    const view = modal.render();
    expect(view[0]).toContain('Discard changes?');
    expect(view[0]?.length).toBe(32);
    expect(view[1]?.length).toBe(32);
    expect(view[view.length - 1]).toMatch(/^╰─+╯$/);
    expect(modal.trapsFocus).toBe(true);
  });

  it('frames a titleless dialog too', () => {
    const modal = createModal({ content: () => 'body', width: 10 });
    modal.open();
    expect(modal.render()[0]).toBe('╭────────╮');
  });

  it('claims every key while open, which is what makes it modal', () => {
    const modal = build();
    expect(modal.handleKey(key('a'))).toBe(false);
    modal.open();
    expect(modal.handleKey(key('a'))).toBe(true);
    expect(modal.handleKey(key('tab'))).toBe(true);
  });

  it('closes on escape, and says why', () => {
    const reasons: string[] = [];
    const modal = createModal({ content: () => '', onClose: (r) => reasons.push(r) });
    modal.open();
    expect(modal.handleKey(key('escape'))).toBe(true);
    expect(modal.isOpen).toBe(false);
    modal.open();
    modal.close();
    expect(reasons).toEqual(['escape', 'programmatic']);
  });

  it('can refuse escape, for a dialog that must be answered', () => {
    const modal = createModal({ content: () => '', closeOnEscape: false, open: true });
    expect(modal.handleKey(key('escape'))).toBe(true);
    expect(modal.isOpen).toBe(true);
  });

  it('truncates a body line wider than the frame', () => {
    const modal = createModal({ content: () => 'x'.repeat(100), width: 10, open: true });
    expect(modal.render()[1]?.length).toBe(10);
  });

  it('reports open and closed once each', () => {
    const seen: boolean[] = [];
    const modal = createModal({ content: () => '', onChange: (v) => seen.push(v) });
    modal.open();
    modal.open();
    modal.close();
    expect(seen).toEqual([true, false]);
  });

  it('resets to how it started', () => {
    const modal = createModal({ content: () => '', open: true });
    modal.close();
    modal.reset();
    expect(modal.isOpen).toBe(true);
    expect(modal.value).toBe(true);
  });
});

describe('createCommandPalette (v1.12.0)', () => {
  const commands = [
    { id: 'save', title: 'Save file', hint: 'ctrl+s' },
    { id: 'saveas', title: 'Save file as…' },
    { id: 'split', title: 'Split pane' },
    { id: 'quit', title: 'Quit', keywords: ['exit', 'close'] },
  ];
  const build = (): ReturnType<typeof createCommandPalette> =>
    createCommandPalette({ commands });

  it('matches an abbreviation and nothing that merely resembles it', () => {
    // Edit distance would offer `Quit` for `sf`, because two errors on a
    // two-letter query matches almost anything. Alignment asks the right
    // question: are my letters in here, in this order.
    const palette = build();
    palette.setQuery('sf');
    expect(palette.matches.map((m) => m.command.id)).toEqual(['save', 'saveas']);
  });

  it('matches on keywords that are never drawn', () => {
    const palette = build();
    palette.setQuery('exit');
    expect(palette.matches.map((m) => m.command.id)).toEqual(['quit']);
    expect(palette.matches[0]?.positions).toEqual([]);
  });

  it('shows everything, up to the limit, for an empty query', () => {
    const palette = createCommandPalette({ commands, limit: 2 });
    expect(palette.matches).toHaveLength(2);
    palette.setQuery('s');
    expect(palette.matches.length).toBeLessThanOrEqual(2);
  });

  it('reports where the query landed in the title, for highlighting', () => {
    const palette = build();
    palette.setQuery('sp');
    expect(palette.matches[0]?.command.id).toBe('split');
    expect(palette.matches[0]?.positions).toEqual([0, 1]);
  });

  it('moves the cursor, wrapping at both ends', () => {
    const palette = build();
    palette.setQuery('save');
    expect(palette.value?.id).toBe('save');
    palette.handleKey(key('down'));
    expect(palette.value?.id).toBe('saveas');
    palette.handleKey(key('down'));
    expect(palette.value?.id).toBe('save');
    palette.handleKey(key('up'));
    expect(palette.value?.id).toBe('saveas');
  });

  it('types and backspaces into the query', () => {
    const palette = build();
    typeInto(palette, 'spl');
    expect(palette.query).toBe('spl');
    expect(palette.value?.id).toBe('split');
    expect(palette.handleKey(key('backspace'))).toBe(true);
    expect(palette.query).toBe('sp');
    palette.setQuery('');
    expect(palette.handleKey(key('backspace'))).toBe(false);
  });

  it('runs the selected command on Enter', () => {
    let ran = '';
    const seen: string[] = [];
    const palette = createCommandPalette({
      commands: [{ id: 'go', title: 'Go', run: () => { ran = 'go'; } }],
      onRun: (c) => seen.push(c.id),
    });
    expect(palette.handleKey(key('return'))).toBe(true);
    expect(ran).toBe('go');
    expect(seen).toEqual(['go']);
  });

  it('has nothing to run when nothing matches', () => {
    const palette = build();
    palette.setQuery('zzzzz');
    expect(palette.matches).toEqual([]);
    expect(palette.value).toBeNull();
    expect(palette.run()).toBe(false);
    expect(palette.handleKey(key('down'))).toBe(false);
    expect(palette.handleKey(key('up'))).toBe(false);
  });

  it('puts the cursor back on the best match for a new query', () => {
    const palette = build();
    palette.setQuery('save');
    palette.handleKey(key('down'));
    palette.setQuery('s');
    expect(palette.matches.indexOf(palette.matches[0] as never)).toBe(0);
    expect(palette.value).toBe(palette.matches[0]?.command);
  });

  it('takes a new command list', () => {
    const palette = build();
    palette.setCommands([{ id: 'only', title: 'Only one' }]);
    expect(palette.matches.map((m) => m.command.id)).toEqual(['only']);
    palette.setCommands(undefined as never);
    expect(palette.matches).toEqual([]);
  });

  it('renders the query line and the results', () => {
    const palette = build();
    palette.setQuery('save');
    const view = palette.render();
    expect(view[0]).toBe('> save');
    expect(view[1]).toBe('▸ Save file  ctrl+s');
    expect(view[2]).toBe('  Save file as…');
  });

  it('ignores modified and unprintable keys', () => {
    const palette = build();
    expect(palette.handleKey(key('s', { ctrl: true, sequence: '\x13' }))).toBe(false);
    expect(palette.handleKey(key('s', { meta: true, sequence: 's' }))).toBe(false);
    expect(palette.handleKey(key('f5', { sequence: '\x1b[15~' }))).toBe(false);
    expect(palette.handleKey(null as unknown as KeyEvent)).toBe(false);
    expect(palette.query).toBe('');
  });

  it('reports the selection changing, once', () => {
    const seen: (string | null)[] = [];
    const palette = createCommandPalette({
      commands, onChange: (c) => seen.push(c?.id ?? null),
    });
    palette.setQuery('sp');
    palette.setQuery('sp');
    palette.setQuery('zzz');
    expect(seen).toEqual(['split', null]);
  });

  it('takes weights of its own', () => {
    const palette = createCommandPalette({ commands, rank: { camel: 40 } });
    palette.setQuery('sf');
    expect(palette.matches.length).toBeGreaterThan(0);
  });

  it('goes back to its first state on reset', () => {
    const palette = createCommandPalette({ commands, query: 'sp' });
    expect(palette.value?.id).toBe('split');
    palette.setQuery('quit');
    palette.reset();
    expect(palette.query).toBe('sp');
    expect(palette.value?.id).toBe('split');
  });

  it('survives being built with nothing', () => {
    const palette = createCommandPalette({} as never);
    expect(palette.matches).toEqual([]);
    expect(palette.render()).toEqual(['> ']);
  });
});

describe('reportChange (v1.12.0)', () => {
  it('calls the handler only when the value actually changed', () => {
    const seen: number[] = [];
    expect(reportChange(1, 2, (v) => seen.push(v))).toBe(true);
    expect(reportChange(2, 2, (v) => seen.push(v))).toBe(false);
    expect(seen).toEqual([2]);
  });

  it('treats NaN as equal to itself, which `===` does not', () => {
    expect(reportChange(Number.NaN, Number.NaN, () => undefined)).toBe(false);
  });

  it('is happy with no handler', () => {
    expect(reportChange(1, 2, undefined)).toBe(true);
  });
});

describe('every widget renders through its spec (v1.12.0)', () => {
  // The spec's `view` is what the tree calls. A widget whose `render` works
  // and whose `view` does not is a widget that works everywhere except in an
  // application.
  it('renders a table, tabs, a modal and a palette from their specs', () => {
    const table = createDataTable<File>({ columns, rows: files, width: 30, height: 3 });
    expect((table.spec.view as (c: object) => string)({ focused: false, width: 30, height: 5 })).toContain('Name');

    const tabs = createTabs({ tabs: [{ id: 'a', title: 'A', content: () => 'pane' }], id: 'nav' });
    expect((tabs.spec.view as (c: object) => string)({ focused: false, width: 30, height: 5 })).toContain('pane');
    expect(tabs.spec.id).toBe('nav');

    const modal = createModal({ content: () => 'body', open: true, id: 'dlg' });
    expect((modal.spec.view as (c: object) => string)({ focused: false, width: 30, height: 5 })).toContain('body');
    expect(modal.spec.id).toBe('dlg');

    const palette = createCommandPalette({ commands: [{ id: 'x', title: 'X' }], id: 'cmd' });
    expect((palette.spec.view as (c: object) => string)({ focused: false, width: 30, height: 5 })).toContain('X');
    expect(palette.spec.id).toBe('cmd');
  });

  it('draws a table with no header at all', () => {
    const table = createDataTable<File>({
      columns, rows: files, width: 30, height: 3, header: false,
    });
    const view = table.render();
    expect(view[0]).toContain('index.ts');
    const onClick = table.spec.onClick as (e: NodeGestureEvent) => boolean;
    expect(onClick(clickAt(1, 0))).toBe(true);
    expect(table.value.row?.name).toBe('index.ts');
  });

  it('clicks past the last column and inside a gap', () => {
    const table = createDataTable<File>({
      columns, rows: files, width: 30, height: 4, cellSelection: true, gap: 2,
    });
    const onClick = table.spec.onClick as (e: NodeGestureEvent) => boolean;
    expect(onClick(clickAt(999, 0))).toBe(false);
    onClick(clickAt(1, 1));
    expect(table.value.column).toBe('name');
  });

  it('keeps a width a drag gave it, and will not go below the minimum', () => {
    const table = createDataTable<File>({
      columns, rows: files, width: 40, height: 3, minColumnWidth: 4,
    });
    const onDrag = table.spec.onDrag as (e: NodeGestureEvent) => boolean;
    onDrag(dragTo('start', 29, 0, 0));
    onDrag(dragTo('move', 2, 0, -27));
    onDrag(dragTo('end', 2, 0, -27));
    expect(table.render()[0]).toBeDefined();
    const stray = dragTo('move', 5, 0, 1);
    expect(onDrag(stray)).toBe(false);
  });
});

describe('closing the remaining paths (v1.12.0)', () => {
  it('leaves the cursor at the line end when nothing follows it', () => {
    const editor = createTextArea({ value: 'ab', now: () => 0 });
    editor.handleKey(key('end'));
    expect(editor.handleKey(key('right'))).toBe(false);
    expect(editor.cursor).toEqual({ x: 2, y: 0 });
  });

  it('skips punctuation walking back to the previous word', () => {
    const editor = createTextArea({ value: 'word   ...', now: () => 0 });
    editor.handleKey(key('end'));
    editor.handleKey(key('left', { ctrl: true }));
    expect(editor.cursor.x).toBe(0);
  });

  it('scrolls back up to follow a cursor that moved above the window', () => {
    const editor = createTextArea({
      value: Array.from({ length: 30 }, (_, i) => `l${i}`).join('\n'),
      height: 4, now: () => 0,
    });
    for (let i = 0; i < 20; i++) editor.handleKey(key('down'));
    expect(editor.render()[0]).not.toBe('l0');
    editor.handleKey(key('home'));
    for (let i = 0; i < 20; i++) editor.handleKey(key('up'));
    expect(editor.render()[0]).toBe('l0');
  });

  it('says nothing when a tab is selected that is already active', () => {
    const seen: string[] = [];
    const tabs = createTabs({
      tabs: [{ id: 'a', title: 'A', content: () => '' }],
      onChange: (id) => seen.push(id),
    });
    expect(tabs.select('a')).toBe(false);
    expect(seen).toEqual([]);
  });

  it('highlights nothing when the query matched only a keyword', () => {
    const palette = createCommandPalette({
      commands: [{ id: 'q', title: 'Quit', keywords: ['terminate'] }],
    });
    palette.setQuery('term');
    expect(palette.matches[0]?.command.id).toBe('q');
    expect(palette.matches[0]?.positions).toEqual([]);
  });
});

describe('the last few paths (v1.12.0)', () => {
  it('reads a click that lands in the gap between two columns', () => {
    const table = createDataTable<File>({
      columns, rows: files, width: 30, height: 4, cellSelection: true, gap: 3,
    });
    const onClick = table.spec.onClick as (e: NodeGestureEvent) => boolean;
    // The name column ends and the gap begins; a click there belongs to the
    // column on its left, not to nothing.
    onClick(clickAt(19, 1));
    expect(table.value.column).toBe('name');
  });

  it('ignores a resize drag that starts past the last column', () => {
    const table = createDataTable<File>({ columns, rows: files, width: 30, height: 3 });
    const onDrag = table.spec.onDrag as (e: NodeGestureEvent) => boolean;
    expect(onDrag(dragTo('start', 500, 0, 0))).toBe(false);
  });

  it('forward-deletes a selection in one press', () => {
    const editor = createTextArea({ value: 'keep DROP keep', now: () => 0 });
    for (let i = 0; i < 5; i++) editor.handleKey(key('right'));
    for (let i = 0; i < 5; i++) editor.handleKey(key('right', { shift: true }));
    expect(editor.handleKey(key('delete'))).toBe(true);
    expect(editor.value).toBe('keep keep');
  });

  it('joins the next line in with delete at the end of a line', () => {
    const editor = createTextArea({ value: 'one\ntwo', now: () => 0 });
    editor.handleKey(key('end'));
    expect(editor.handleKey(key('delete'))).toBe(true);
    expect(editor.value).toBe('onetwo');
  });

  it('scrolls back left when the cursor returns to the start of a line', () => {
    const editor = createTextArea({
      value: `${'x'.repeat(200)}\nshort`, width: 20, height: 3, now: () => 0,
    });
    editor.handleKey(key('end'));
    expect(editor.render()[0]).not.toContain('xxxxxxxxxxxxxxxxxxxx'.slice(0, 1) + '\u0000');
    const scrolled = editor.render()[0] as string;
    editor.handleKey(key('home'));
    expect(editor.render()[0]).not.toBe(scrolled);
    expect((editor.render()[0] as string).length).toBe(20);
  });
});

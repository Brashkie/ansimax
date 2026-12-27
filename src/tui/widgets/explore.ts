/**
 * Widgets for looking into things: folders, JSON, bytes, and what changed.
 *
 * Each is a view onto something that may be far larger than the screen, so each
 * works out only the rows that are on it.
 *
 * @module
 * @since 1.14.1
 */

import color from '../../colors/index.js';
import { diffText, type DiffLine } from '../../diff/lines.js';
import type { KeyEvent } from '../../input/index.js';
import { tokenColor, type TokenKind } from '../../markdown/syntax.js';
import { joinPath, nodeReadDir, platformSeparator, type FileEntry, type ReadDir } from '../../utils/files.js';
import { visibleLen } from '../../utils/helpers.js';
import type { NodeGestureEvent, NodeSpec, ViewContext } from '../component.js';
import { reportChange, wired, type Widget, type WidgetOptions } from '../widget.js';
import { cursorPart, exactly, highlight, part, whole } from './shared.js';
import { createTree, type Tree, type TreeItem } from './tree.js';

const syntax = (ctx: ViewContext, kind: TokenKind, text: string): string => (
  part(ctx, `syntax-${kind}`, text, (t) => color.hex(tokenColor(kind) ?? '#ffffff')(t))
);

// ── directory tree ───────────────────────────────────────────────────────

/** @since 1.14.1 */
export interface DirectoryTreeOptions extends WidgetOptions<string | null> {
  /** Where it starts. Default the working directory, `'.'`. */
  path?: string;
  /** Called on `Enter` and on a double click on a file. */
  onSelect?: (path: string) => void;
  /** Leave entries out. Default keeps everything but names starting with a dot. */
  filter?: (entry: FileEntry, path: string) => boolean;
  /** Read a directory some other way. Default `node:fs`. */
  readDir?: ReadDir;
  /** Between the parts of a path. Default the platform's. */
  separator?: string;
  height?: number;
}

/** Its value is the path the cursor is on. @since 1.14.1 */
export interface DirectoryTree extends Widget<string | null> {
  /** The tree underneath, for expanding and revealing by path. */
  readonly tree: Tree<FileEntry>;
  /** Read every open directory again. */
  refresh(): void;
}

/**
 * The files under a folder.
 *
 * A directory is read when it is opened and not before, so starting at `/` costs
 * one listing. One that cannot be read says why, on a row of its own where its
 * contents would have been, and the rest of the tree goes on working.
 *
 * @since 1.14.1
 */
export const createDirectoryTree = (options: DirectoryTreeOptions = {}): DirectoryTree => {
  const root = typeof options?.path === 'string' && options.path !== '' ? options.path : '.';
  const separator = options?.separator ?? platformSeparator();
  const readDir = options?.readDir ?? nodeReadDir;
  const keep = options?.filter ?? ((entry: FileEntry) => !entry.name.startsWith('.'));

  const read = (path: string): TreeItem<FileEntry>[] => {
    try {
      return [...readDir(path)]
        .filter((entry) => keep(entry, joinPath(path, entry.name, separator)))
        // Folders first, then by name as a person sorts them: file2 before file10.
        .sort((a, b) => Number(b.directory) - Number(a.directory)
          || a.name.localeCompare(b.name, undefined, { numeric: true }))
        .map((entry) => ({
          id: joinPath(path, entry.name, separator),
          label: entry.name,
          data: entry,
          expandable: entry.directory,
          draw: (ctx) => (entry.directory ? syntax(ctx, 'property', entry.name) : entry.name),
        }));
    } catch (error) {
      return [{ id: `${path}\0error`, label: `! ${error instanceof Error ? error.message : String(error)}` }];
    }
  };

  let roots = read(root);
  const find = (id: string, items: readonly TreeItem<FileEntry>[] = roots): TreeItem<FileEntry> | null => {
    for (const item of items) {
      if (item.id === id) return item;
      const below = item.children === undefined || !id.startsWith(item.id) ? null : find(id, item.children);
      if (below !== null) return below;
    }
    return null;
  };

  const tree = createTree<FileEntry>({
    roots,
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    ...(Number.isFinite(options?.height) ? { height: options.height as number } : {}),
    onChange: (selection) => options?.onChange?.(selection.id),
    onExpand: (node) => {
      (node as { children?: TreeItem<FileEntry>[] }).children = read(node.id);
      tree.setRoots(roots);
    },
    onActivate: (node) => {
      if (node.data?.directory === true) tree.toggle(node.id);
      else if (node.data !== undefined) options?.onSelect?.(node.id);
    },
  });

  const widget = wired({
    get spec(): NodeSpec {
      return tree.spec;
    },
    tree,
    get value(): string | null {
      return tree.value.id;
    },
    refresh(): void {
      roots = read(root);
      for (const id of tree.expandedIds().sort((a, b) => a.length - b.length)) {
        const item = find(id);
        if (item !== null) (item as { children?: TreeItem<FileEntry>[] }).children = read(id);
      }
      tree.setRoots(roots);
    },
    handleKey: (event: KeyEvent) => tree.handleKey(event),
    reset(): void {
      roots = read(root);
      tree.setRoots(roots);
      tree.reset();
    },
  });
  widget.spec.classes = [...(widget.spec.classes ?? []), 'directory', ...(options?.classes ?? [])];
  return widget;
};

// ── json ─────────────────────────────────────────────────────────────────

/** @since 1.14.1 */
export interface JsonViewOptions extends WidgetOptions<string | null> {
  value: unknown;
  /** Levels open to begin with. Default 1. */
  depth?: number;
  height?: number;
}

/** Its value is the path the cursor is on: `users[0].name`. @since 1.14.1 */
export interface JsonView extends Widget<string | null> {
  readonly tree: Tree<unknown>;
  setValue(value: unknown): void;
}

/**
 * A value to open and close.
 *
 * Branches are built when they are opened. A value that contains itself is
 * therefore no trouble: it goes as deep as somebody is willing to open it.
 *
 * @since 1.14.1
 */
export const createJsonView = (options: JsonViewOptions): JsonView => {
  const depth = Math.max(0, whole(options?.depth, 1));

  const entriesOf = (value: object): [string, unknown][] => (
    Array.isArray(value) ? value.map((v, i) => [String(i), v]) : Object.entries(value)
  );
  const pathOf = (parent: string, key: string, inArray: boolean): string => {
    if (inArray) return `${parent}[${key}]`;
    if (!/^[A-Za-z_$][\w$]*$/.test(key)) return `${parent}[${JSON.stringify(key)}]`;
    return parent === '' ? key : `${parent}.${key}`;
  };
  const leaf = (value: unknown): { text: string; kind: TokenKind } => {
    if (value === null || value === undefined) return { text: String(value), kind: 'null' };
    if (typeof value === 'string') return { text: JSON.stringify(value), kind: 'string' };
    if (typeof value === 'boolean') return { text: String(value), kind: 'boolean' };
    if (typeof value === 'number' || typeof value === 'bigint') return { text: String(value), kind: 'number' };
    return { text: `[${typeof value}]`, kind: 'comment' };
  };

  const item = (path: string, key: string, value: unknown): TreeItem<unknown> => {
    const label = key === '' ? '' : `${key}: `;
    if (value !== null && typeof value === 'object') {
      const count = entriesOf(value).length;
      const size = Array.isArray(value) ? `[${count}]` : `{${count}}`;
      return {
        id: path === '' ? '$' : path,
        label: label + size,
        data: value,
        expandable: count > 0,
        draw: (ctx) => syntax(ctx, 'property', label) + syntax(ctx, 'comment', size),
      };
    }
    const { text, kind } = leaf(value);
    return {
      id: path === '' ? '$' : path,
      label: label + text,
      data: value,
      draw: (ctx) => syntax(ctx, 'property', label) + syntax(ctx, kind, text),
    };
  };
  const childrenOf = (path: string, value: object): TreeItem<unknown>[] => (
    entriesOf(value).map(([key, inner]) => item(pathOf(path, key, Array.isArray(value)), key, inner))
  );

  let roots: TreeItem<unknown>[] = [];
  let open: string[] = [];
  const build = (value: unknown): void => {
    const top = item('', '', value);
    open = [];
    const fill = (node: TreeItem<unknown>, level: number): void => {
      if (level >= depth || node.expandable !== true) return;
      const children = childrenOf(node.id === '$' ? '' : node.id, node.data as object);
      (node as { children?: TreeItem<unknown>[] }).children = children;
      open.push(node.id);
      for (const child of children) fill(child, level + 1);
    };
    fill(top, 0);
    roots = [top];
  };
  build(options?.value);

  const tree = createTree<unknown>({
    roots,
    expanded: open,
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    ...(Number.isFinite(options?.height) ? { height: options.height as number } : {}),
    onChange: (selection) => options?.onChange?.(selection.id),
    onExpand: (node) => {
      (node as { children?: TreeItem<unknown>[] }).children = (
        childrenOf(node.id === '$' ? '' : node.id, node.data as object)
      );
      tree.setRoots(roots);
    },
    onActivate: (node) => tree.toggle(node.id),
  });
  const setValue = (value: unknown): void => {
    build(value);
    tree.collapseAll();
    tree.setRoots(roots);
    for (const id of open) tree.expand(id);
  };

  const widget = wired({
    get spec(): NodeSpec {
      return tree.spec;
    },
    tree,
    get value(): string | null {
      return tree.value.id;
    },
    setValue,
    handleKey: (event: KeyEvent) => tree.handleKey(event),
    reset(): void {
      setValue(options?.value);
    },
  });
  widget.spec.classes = [...(widget.spec.classes ?? []), 'json', ...(options?.classes ?? [])];
  return widget;
};

// ── bytes ────────────────────────────────────────────────────────────────

/** @since 1.14.1 */
export interface HexViewOptions extends WidgetOptions<number> {
  data: Uint8Array;
  /** Bytes on a row. Default 16. */
  columns?: number;
  height?: number;
}

/** Its value is the offset the cursor is on. @since 1.14.1 */
export interface HexView extends Widget<number> {
  setData(data: Uint8Array): void;
  goTo(offset: number): boolean;
}

/**
 * Bytes, as numbers and as text, with one cursor in both.
 *
 * Opening a gigabyte costs what opening a kilobyte does: rows are read off the
 * array when they come on screen, and nothing is made of the rest.
 *
 * @since 1.14.1
 */
export const createHexView = (options: HexViewOptions): HexView => {
  const asBytes = (data: unknown): Uint8Array => (data instanceof Uint8Array ? data : new Uint8Array(0));
  let data = asBytes(options?.data);
  const columns = Math.max(1, whole(options?.columns, 16));
  const fixed = Number.isFinite(options?.height);
  let height = Math.max(1, whole(options?.height, 10));
  let at = 0;
  let top = 0;

  const goTo = (offset: number): boolean => {
    const was = at;
    at = Math.min(Math.max(0, whole(offset, 0)), Math.max(0, data.length - 1));
    const row = Math.floor(at / columns);
    if (row < top) top = row;
    else if (row >= top + height) top = row - height + 1;
    return reportChange(was, at, options?.onChange);
  };
  const scroll = (by: number): boolean => {
    const was = top;
    top = Math.min(Math.max(0, top + by), Math.max(0, Math.ceil(data.length / columns) - height));
    return top !== was;
  };

  const digits = (): number => Math.max(4, (Math.max(1, data.length) - 1).toString(16).length);
  // A wider gap every eight, which is how anyone finds the eleventh byte.
  const column = (i: number): number => digits() + 2 + i * 3 + Math.floor(i / 8);
  const textAt = (): number => column(columns - 1) + 4;

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: true,
    ...(fixed ? { height } : {}),
    view: (ctx) => {
      const rows: string[] = [];
      for (let row = top; row < top + height && row * columns < Math.max(1, data.length); row++) {
        const from = row * columns;
        let hex = '';
        let text = '';
        for (let i = 0; i < columns; i++) {
          const byte = data[from + i];
          const here = from + i === at && byte !== undefined;
          const shown = byte === undefined ? '  ' : byte.toString(16).padStart(2, '0');
          const char = byte === undefined ? ' ' : byte >= 0x20 && byte < 0x7f ? String.fromCharCode(byte) : '·';
          // Zeroes fade, printable bytes stand out: structure shows by itself.
          const kind = byte === 0 ? 'comment' : char === '·' ? 'number' : 'string';
          const paint = (t: string): string => (
            here ? cursorPart(ctx, t) : byte === undefined ? t : syntax(ctx, kind, t)
          );
          hex += `${i > 0 && i % 8 === 0 ? ' ' : ''}${paint(shown)} `;
          text += paint(char);
        }
        const offset = from.toString(16).padStart(digits(), '0');
        rows.push(`${part(ctx, 'line-number', offset, (t) => `\x1b[2m${t}\x1b[22m`)}  ${hex} ${text}`);
      }
      return rows;
    },
    onLayout: (size) => {
      if (!fixed && size.height > 0) height = size.height;
    },
    onMouse: (event) => event.wheel !== null && scroll(event.wheel === 'up' ? -3 : 3),
    onClick: (event: NodeGestureEvent) => {
      const row = (top + event.localY) * columns;
      if (event.localX >= textAt()) goTo(row + Math.min(columns - 1, event.localX - textAt()));
      else {
        let i = 0;
        while (i + 1 < columns && column(i + 1) <= event.localX) i++;
        goTo(row + i);
      }
      return true;
    },
  };

  const moves: Record<string, () => boolean> = {
    left: () => goTo(at - 1),
    right: () => goTo(at + 1),
    up: () => at >= columns && goTo(at - columns),
    down: () => at + columns < data.length && goTo(at + columns),
    pageup: () => goTo(at - columns * height),
    pagedown: () => goTo(at + columns * height),
    home: () => goTo(0),
    end: () => goTo(data.length - 1),
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): number {
      return at;
    },
    setData(next: Uint8Array): void {
      data = asBytes(next);
      top = 0;
      goTo(at);
    },
    goTo,
    handleKey: (event: KeyEvent) => (
      event !== null && typeof event === 'object' && !event.ctrl && !event.meta
        && (moves[event.name]?.() ?? false)
    ),
    reset(): void {
      goTo(0);
    },
  }, 'hex-view', options);
};

// ── diff ─────────────────────────────────────────────────────────────────

/** @since 1.14.1 */
export interface DiffViewOptions extends WidgetOptions<number> {
  before: string;
  after: string;
  /** Old and new next to each other. Default `false`, one under the other. */
  split?: boolean;
  /** Unchanged lines kept around each change; `Infinity` keeps all. Default 3. */
  context?: number;
  height?: number;
}

/** Its value is the first visible row. @since 1.14.1 */
export interface DiffView extends Widget<number> {
  readonly added: number;
  readonly removed: number;
  setTexts(before: string, after: string): void;
}

type DiffRow = { fold: number } | { left: DiffLine | null; right: DiffLine | null };

/**
 * What changed between two texts.
 *
 * Where a line was replaced, the part of it that differs is marked on both
 * sides, since "this line changed" is rarely the question. Long unchanged
 * stretches are folded to one row that says how many lines it stands for.
 *
 * `n` and `p` go from change to change.
 *
 * @since 1.14.1
 */
export const createDiffView = (options: DiffViewOptions): DiffView => {
  const split = options?.split === true;
  const context = options?.context === Number.POSITIVE_INFINITY
    ? Number.POSITIVE_INFINITY : Math.max(0, whole(options?.context, 3));
  const fixed = Number.isFinite(options?.height);
  let height = Math.max(1, whole(options?.height, 20));
  let rows: DiffRow[] = [];
  let marks = new Map<DiffLine, readonly [number, number]>();
  let changes: number[] = [];
  let numbers = 1;
  let added = 0;
  let removed = 0;
  let top = 0;

  /** The stretch of `a` and of `b` that differs, once what they share is off both ends. */
  const pair = (a: DiffLine, b: DiffLine): void => {
    let head = 0;
    const most = Math.min(a.text.length, b.text.length);
    while (head < most && a.text[head] === b.text[head]) head++;
    let tail = 0;
    while (tail < most - head && a.text[a.text.length - 1 - tail] === b.text[b.text.length - 1 - tail]) tail++;
    // Two lines with little in common were not one line edited.
    if ((head + tail) * 3 < most) return;
    marks.set(a, [head, a.text.length - tail]);
    marks.set(b, [head, b.text.length - tail]);
  };

  const setTexts = (before: string, after: string): void => {
    const lines = diffText(String(before ?? ''), String(after ?? ''));
    rows = [];
    marks = new Map();
    changes = [];
    added = 0;
    removed = 0;
    numbers = String(Math.max(1, ...[lines.length])).length;
    for (let i = 0; i < lines.length;) {
      const from = i;
      if (lines[i]?.kind === 'same') {
        while (lines[i]?.kind === 'same') i++;
        const first = from === 0 ? 0 : context;
        const last = i === lines.length ? 0 : context;
        const folded = i - from - first - last;
        const keepAll = folded <= 1;
        for (let j = from; j < i; j++) {
          if (!keepAll && j === from + first) {
            rows.push({ fold: folded });
            j += folded - 1;
            continue;
          }
          const line = lines[j] as DiffLine;
          rows.push({ left: line, right: line });
        }
        continue;
      }
      changes.push(rows.length);
      const gone: DiffLine[] = [];
      const come: DiffLine[] = [];
      while (i < lines.length && lines[i]?.kind !== 'same') {
        const line = lines[i++] as DiffLine;
        (line.kind === 'removed' ? gone : come).push(line);
      }
      added += come.length;
      removed += gone.length;
      for (let j = 0; j < Math.min(gone.length, come.length); j++) pair(gone[j] as DiffLine, come[j] as DiffLine);
      if (split) {
        for (let j = 0; j < Math.max(gone.length, come.length); j++) {
          rows.push({ left: gone[j] ?? null, right: come[j] ?? null });
        }
      } else {
        for (const line of gone) rows.push({ left: line, right: null });
        for (const line of come) rows.push({ left: null, right: line });
      }
    }
    to(top);
  };

  const to = (row: number): boolean => {
    const was = top;
    top = Math.min(Math.max(0, row), Math.max(0, rows.length - height));
    return reportChange(was, top, options?.onChange);
  };

  const side = (ctx: ViewContext, line: DiffLine | null, number: number | null, width: number): string => {
    if (line === null) return ' '.repeat(width);
    const sign = line.kind === 'added' ? '+' : line.kind === 'removed' ? '-' : ' ';
    const label = `${number === null ? ' '.repeat(numbers) : String(number).padStart(numbers)} ${sign} `;
    const text = exactly(line.text, Math.max(0, width - visibleLen(label)));
    const gutter = part(ctx, 'line-number', label, (t) => t);
    if (line.kind === 'same') return gutter + text;
    const paint = (t: string): string => part(ctx, line.kind, t, line.kind === 'added' ? color.green : color.red);
    const mark = marks.get(line);
    if (mark === undefined) return gutter + paint(text);
    return gutter + paint(text.slice(0, mark[0]))
      + highlight(paint(text.slice(mark[0], mark[1])), true) + paint(text.slice(mark[1]));
  };

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: true,
    ...(fixed ? { height } : {}),
    view: (ctx) => rows.slice(top, top + height).map((row) => {
      if ('fold' in row) {
        return part(ctx, 'guide', exactly(`${' '.repeat(numbers)} ⋯ ${row.fold} lines`, ctx.width), (t) => `\x1b[2m${t}\x1b[22m`);
      }
      if (split) {
        const half = Math.floor((ctx.width - 1) / 2);
        return `${side(ctx, row.left, row.left?.before ?? null, half)}${part(ctx, 'rule', '│')}${
          side(ctx, row.right, row.right?.after ?? null, ctx.width - 1 - half)}`;
      }
      const line = row.right ?? row.left;
      return side(ctx, line, line?.after ?? line?.before ?? null, ctx.width);
    }),
    onLayout: (size) => {
      if (!fixed && size.height > 0) height = size.height;
      top = Math.min(top, Math.max(0, rows.length - height));
    },
    onMouse: (event) => event.wheel !== null && to(top + (event.wheel === 'up' ? -3 : 3)),
  };
  setTexts(options?.before, options?.after);

  const moves: Record<string, () => boolean> = {
    up: () => to(top - 1),
    down: () => to(top + 1),
    pageup: () => to(top - Math.max(1, height - 1)),
    pagedown: () => to(top + Math.max(1, height - 1)),
    home: () => to(0),
    end: () => to(rows.length),
    n: () => to(changes.find((row) => row > top) ?? top),
    p: () => to([...changes].reverse().find((row) => row < top) ?? top),
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): number {
      return top;
    },
    get added(): number {
      return added;
    },
    get removed(): number {
      return removed;
    },
    setTexts,
    handleKey: (event: KeyEvent) => (
      event !== null && typeof event === 'object' && !event.ctrl && !event.meta
        && (moves[event.name]?.() ?? false)
    ),
    reset(): void {
      setTexts(options?.before, options?.after);
      to(0);
    },
  }, 'diff-view', options);
};

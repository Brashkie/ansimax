/**
 * Widgets that mostly show something: a section that folds, a link, large
 * digits, a rule, a live chart, a progress bar, the keys that work right now,
 * a Markdown reader, and a place where one of several things is shown.
 *
 * @module
 * @since 1.14.0
 */

import { sparkline } from '../../charts/index.js';
import type { KeyEvent } from '../../input/index.js';
import { parseBlocks } from '../../markdown/block-parser.js';
import { render as renderMarkdown } from '../../markdown/renderer.js';
import type { MarkdownOptions } from '../../markdown/types.js';
import { link as hyperlink } from '../../utils/ansi.js';
import { stripAnsi, visibleLen } from '../../utils/helpers.js';
import type { NodeSpec } from '../component.js';
import type { Size } from '../layout.js';
import { alive, reportChange, wired, type Widget, type WidgetOptions } from '../widget.js';
import { cursorPart, exactly, highlight, part, whole } from './shared.js';

const idOf = (options: { id?: string } | undefined): { id?: string } => (
  typeof options?.id === 'string' ? { id: options.id } : {}
);

// ── collapsible ──────────────────────────────────────────────────────────

/** @since 1.14.0 */
export interface CollapsibleOptions extends WidgetOptions<boolean> {
  title: string;
  /** What is shown while it is open. */
  children: NodeSpec[];
  /** Start open. Default `false`. */
  open?: boolean;
}

/** @since 1.14.0 */
export interface Collapsible extends Widget<boolean> {
  set(open: boolean): void;
}

/**
 * A titled section that folds.
 *
 * Closed, the children are not in the tree at all — not drawn, not measured,
 * and not on the way when Tab goes past — rather than being there at height
 * zero. The title is a node of its own, so focus rests on it and not on the
 * section around it.
 *
 * @since 1.14.0
 */
export const createCollapsible = (options: CollapsibleOptions): Collapsible => {
  const title = typeof options?.title === 'string' ? options.title : '';
  const inside: NodeSpec[] = Array.isArray(options?.children) ? options.children : [];
  const initial = options?.open === true;
  let open = initial;
  const set = (next: boolean): void => {
    const was = open;
    open = next;
    reportChange(was, open, options?.onChange);
  };

  const handleKey = (event: KeyEvent): boolean => {
    if (event === null || typeof event !== 'object' || event.ctrl || event.meta) return false;
    if (event.name === 'return' || event.name === 'space') {
      set(!open);
      return true;
    }
    // Right opens and left closes, as in a tree; in the other direction there
    // is nothing to do and the key is somebody else's.
    if (event.name === (open ? 'left' : 'right')) {
      set(!open);
      return true;
    }
    return false;
  };

  const head = wired({
    spec: {
      ...idOf(options),
      focusable: true,
      height: 1,
      view: (ctx) => {
        const row = exactly(`${open ? '▾' : '▸'} ${title}`, ctx.width);
        return ctx.focused ? cursorPart(ctx, row) : row;
      },
      onClick: () => {
        set(!open);
        return true;
      },
    } as NodeSpec,
    handleKey,
  }, 'collapsible', options);
  const body: NodeSpec = { padding: [0, 0, 0, 2], children: inside };
  const spec: NodeSpec = {
    height: 'auto',
    get children() {
      return open ? [head.spec, body] : [head.spec];
    },
  };

  return alive({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): boolean {
      return open;
    },
    set,
    handleKey,
    reset(): void {
      set(initial);
    },
  });
};

// ── link ─────────────────────────────────────────────────────────────────

/** @since 1.14.0 */
export interface LinkOptions {
  text: string;
  url: string;
  /** Called on `Enter`. The terminal opens a click by itself. */
  onOpen?: (url: string) => void;
  id?: string;
  classes?: readonly string[];
}

/** @since 1.14.0 */
export interface Link extends Widget<string> {
  open(): boolean;
}

/**
 * Text the terminal knows is a link.
 *
 * Opening it is the terminal's job when it is clicked and the application's
 * when `Enter` is pressed: this never starts a browser, because running a
 * program is not something a widget should decide to do.
 *
 * @since 1.14.0
 */
export const createLink = (options: LinkOptions): Link => {
  const url = typeof options?.url === 'string' ? options.url : '';
  const text = typeof options?.text === 'string' && options.text !== '' ? options.text : url;
  const open = (): boolean => {
    if (url === '' || typeof options?.onOpen !== 'function') return false;
    options.onOpen(url);
    return true;
  };
  const spec: NodeSpec = {
    ...idOf(options),
    focusable: true,
    height: 1,
    view: (ctx) => {
      const shown = visibleLen(text) > ctx.width ? exactly(text, ctx.width) : text;
      return hyperlink(`\x1b[4m${ctx.focused ? cursorPart(ctx, shown) : shown}\x1b[24m`, url);
    },
  };
  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): string {
      return url;
    },
    open,
    handleKey: (event: KeyEvent) => (
      event !== null && typeof event === 'object' && event.name === 'return' && open()
    ),
    reset(): void { /* a link has nothing to put back */ },
  }, 'link', options);
};

// ── digits ───────────────────────────────────────────────────────────────

// Seven segments, as bits: a top, b and c right, d bottom, e and f left, g middle.
//    ─a─
//   f   b
//    ─g─
//   e   c
//    ─d─
const [A, B, C, D, E, F, G] = [1, 2, 4, 8, 16, 32, 64] as const;
const SEGMENTS: Readonly<Record<string, number>> = {
  0: A | B | C | D | E | F, 1: B | C, 2: A | B | G | E | D, 3: A | B | G | C | D,
  4: F | G | B | C, 5: A | F | G | C | D, 6: A | F | G | E | C | D, 7: A | B | C,
  8: 127, 9: A | B | C | D | F | G, A: A | B | C | E | F | G, B: C | D | E | F | G,
  C: A | D | E | F, D: B | C | D | E | G, E: A | D | E | F | G, F: A | E | F | G, '-': G,
};

// A corner of the figure as the segments that meet there: up, down, left, right.
const JOINTS: readonly (readonly [number, number, number, number])[][] = [
  [[0, F, 0, A], [0, 0, A, A], [0, B, A, 0]],
  [[F, E, 0, G], [0, 0, G, G], [B, C, G, 0]],
  [[E, 0, 0, D], [0, 0, D, D], [C, 0, D, 0]],
];
/** Box drawing by which of up, down, left and right are lit. */
const STROKES = ' ╵╷│╴╯╮┤╶╰╭├─┴┬┼';

const PUNCTUATION: Readonly<Record<string, readonly [string, string, string]>> = {
  '.': [' ', ' ', '.'], ',': [' ', ' ', ','], ':': [' ', ':', ' '], ' ': ['  ', '  ', '  '],
  '+': ['   ', '╶┼╴', '   '], '%': ['o ╱', ' ╱ ', '╱ o'], '/': ['  ╱', ' ╱ ', '╱  '],
};

const glyphRow = (char: string, row: number): string => {
  const lit = SEGMENTS[char.toUpperCase()];
  if (lit === undefined) return PUNCTUATION[char]?.[row] ?? (row === 1 ? char : ' '.repeat(visibleLen(char)));
  return (JOINTS[row] as (readonly [number, number, number, number])[])
    .map((joint) => {
      let bits = 0;
      joint.forEach((segment, i) => {
        if ((lit & segment) !== 0) bits |= 1 << i;
      });
      return STROKES[bits];
    })
    .join('');
};

/**
 * Text as three rows of large digits.
 *
 * The figures are not drawn anywhere: each is seven segments, and what goes in
 * a cell follows from which segments meet there. Digits, `A`–`F` and `. , : + -
 * % /` have large forms; anything else is shown as it is, on the middle row.
 *
 * @example
 * ```js
 * import { bigDigits } from 'ansimax';
 *
 * bigDigits('42');
 * // ╷ ╷╶─╮
 * // ╰─┤╭─╯
 * //   ╵╰─╴
 * ```
 *
 * @since 1.14.0
 */
export const bigDigits = (text: string): string => {
  const chars = [...(typeof text === 'string' ? text : String(text))];
  return [0, 1, 2].map((row) => chars.map((c) => glyphRow(c, row)).join('')).join('\n');
};

/** @since 1.14.0 */
export interface Digits {
  readonly spec: NodeSpec;
  readonly value: string;
  set(value: string | number): void;
}

/** A large readout: a clock, a score, a total. Not focusable. @since 1.14.0 */
export const createDigits = (options: { value?: string | number; id?: string } = {}): Digits => {
  let value = String(options?.value ?? '');
  const spec: NodeSpec = { ...idOf(options), type: 'digits', height: 3, view: () => bigDigits(value) };
  return alive({
    spec,
    get value(): string {
      return value;
    },
    set(next: string | number): void {
      value = String(next);
    },
  });
};

// ── rule ─────────────────────────────────────────────────────────────────

/** @since 1.14.0 */
export interface RuleOptions {
  /** Set into the line, centred. Horizontal rules only. */
  title?: string;
  orientation?: 'horizontal' | 'vertical';
  /** The character it is drawn with. Default `─` or `│`. */
  line?: string;
  id?: string;
}

/** A line between things, as long as there is room for. @since 1.14.0 */
export const createRule = (options: RuleOptions = {}): { readonly spec: NodeSpec } => {
  const vertical = options?.orientation === 'vertical';
  const line = typeof options?.line === 'string' && options.line !== ''
    ? [...options.line][0] as string : vertical ? '│' : '─';
  const title = typeof options?.title === 'string' && options.title !== '' ? ` ${options.title} ` : '';
  return {
    spec: vertical
      ? { ...idOf(options), type: 'rule', width: 1, view: (ctx) => new Array<string>(Math.max(1, ctx.height)).fill(line) }
      : {
          ...idOf(options),
          type: 'rule',
          height: 1,
          view: (ctx) => {
            const room = ctx.width - visibleLen(title);
            if (title === '' || room < 0) return line.repeat(ctx.width);
            const before = Math.floor(room / 2);
            return line.repeat(before) + title + line.repeat(room - before);
          },
        },
  };
};

// ── live chart ───────────────────────────────────────────────────────────

/** @since 1.14.0 */
export interface LiveSparklineOptions {
  values?: readonly number[];
  /** Points kept. Default 512, which is wider than any terminal it is drawn in. */
  capacity?: number;
  /** Fix the scale. Without them it follows what is visible. */
  min?: number;
  max?: number;
  id?: string;
}

/** @since 1.14.0 */
export interface LiveSparkline {
  readonly spec: NodeSpec;
  readonly values: readonly number[];
  /** Add a point at the right-hand end, dropping the oldest when full. */
  push(value: number): void;
  clear(): void;
}

/**
 * A chart one row tall that new points arrive in.
 *
 * Points live in a ring, so adding one costs the same with a thousand kept as
 * with ten: the array is never shifted along.
 *
 * @since 1.14.0
 */
export const createLiveSparkline = (options: LiveSparklineOptions = {}): LiveSparkline => {
  const capacity = Math.max(1, whole(options?.capacity, 512));
  const ring = new Float64Array(capacity);
  let count = 0;
  let next = 0;
  const push = (value: number): void => {
    ring[next] = value;
    next = (next + 1) % capacity;
    if (count < capacity) count++;
  };
  /** The last `n` points, oldest first. */
  const tail = (n: number): number[] => {
    const size = Math.min(n, count);
    return Array.from({ length: size }, (_, i) => (
      ring[(next - size + i + capacity) % capacity] as number
    ));
  };
  for (const value of options?.values ?? []) push(value);

  return alive({
    spec: {
      ...idOf(options),
      type: 'chart',
      height: 1,
      view: (ctx) => {
        const shown = tail(ctx.width);
        return ' '.repeat(ctx.width - shown.length) + sparkline(shown, {
          ...(options?.min === undefined ? {} : { min: options.min }),
          ...(options?.max === undefined ? {} : { max: options.max }),
        });
      },
    },
    get values(): readonly number[] {
      return tail(count);
    },
    push,
    clear(): void {
      count = 0;
      next = 0;
    },
  });
};

// ── progress ─────────────────────────────────────────────────────────────

/** @since 1.14.0 */
export interface ProgressBarSpec {
  /** How far along, from 0 to `total`. */
  value?: number;
  total?: number;
  /** Show the percentage after the bar. Default `true`. */
  percent?: boolean;
  id?: string;
}

/** @since 1.14.0 */
export interface ProgressBar {
  readonly spec: NodeSpec;
  readonly value: number;
  set(value: number): void;
  advance(by?: number): void;
}

const EIGHTHS = ' ▏▎▍▌▋▊▉';

/** A bar that fills an eighth of a cell at a time. @since 1.14.0 */
export const createProgressBar = (options: ProgressBarSpec = {}): ProgressBar => {
  const total = typeof options?.total === 'number' && options.total > 0 ? options.total : 100;
  const clamp = (n: number): number => (Number.isFinite(n) ? Math.min(total, Math.max(0, n)) : 0);
  let value = clamp(options?.value ?? 0);
  return alive({
    spec: {
      ...idOf(options),
      type: 'progress',
      height: 1,
      view: (ctx) => {
        const done = value / total;
        const label = options?.percent === false ? '' : ` ${String(Math.floor(done * 100)).padStart(3)}%`;
        const room = Math.max(0, ctx.width - label.length);
        const eighths = Math.floor(done * room * 8);
        const full = Math.floor(eighths / 8);
        const tip = full < room ? EIGHTHS[eighths % 8] as string : '';
        const rest = Math.max(0, room - full - (tip === '' ? 0 : 1));
        return part(ctx, 'fill', '█'.repeat(full) + tip) + ' '.repeat(rest) + label;
      },
    },
    get value(): number {
      return value;
    },
    set(next: number): void {
      value = clamp(next);
    },
    advance(by = 1): void {
      value = clamp(value + by);
    },
  });
};

// ── key hints ────────────────────────────────────────────────────────────

/** A binding and what it does. @since 1.14.0 */
export interface KeyHint {
  key: string;
  label: string;
}

/**
 * One row saying which keys do what.
 *
 * `hints` may be a function, read on every draw, so the row can follow what
 * has focus. Hints that do not fit are left out whole, last first: half a hint
 * is worse than none.
 *
 * @since 1.14.0
 */
export const createKeyHints = (options: {
  hints: readonly KeyHint[] | (() => readonly KeyHint[]);
  id?: string;
}): { readonly spec: NodeSpec } => ({
  spec: {
    ...idOf(options),
    type: 'key-hints',
    height: 1,
    view: (ctx) => {
      const hints = typeof options.hints === 'function' ? options.hints() : options.hints;
      let out = '';
      let used = 0;
      for (const { key, label } of hints) {
        const width = visibleLen(key) + visibleLen(label) + (used === 0 ? 3 : 5);
        if (used + width > ctx.width) break;
        out += `${used === 0 ? '' : '  '}${part(ctx, 'key', ` ${key} `, (t) => highlight(t, true))} ${label}`;
        used += width;
      }
      return out;
    },
  },
});

// ── markdown ─────────────────────────────────────────────────────────────

/** A heading of a document, and the row it is on. @since 1.14.0 */
export interface MarkdownHeading {
  level: number;
  text: string;
  row: number;
}

/** @since 1.14.0 */
export interface MarkdownViewOptions extends WidgetOptions<number> {
  source: string;
  /** Rows on screen. Default 20. */
  height?: number;
  /** Passed to the renderer. The width is the node's own. */
  render?: Omit<MarkdownOptions, 'width'>;
}

/** Its value is the first visible row. @since 1.14.0 */
export interface MarkdownView extends Widget<number> {
  /** The table of contents, at the width last drawn. */
  readonly headings: readonly MarkdownHeading[];
  setSource(source: string): void;
  /** Scroll so that a heading, by its position in {@link headings}, is on top. */
  goTo(heading: number): boolean;
}

/**
 * A Markdown document to scroll through.
 *
 * It is rendered again only when the text or the width changes, so scrolling a
 * long one costs the rows on screen and not the document. `n` and `p` jump
 * between headings.
 *
 * @since 1.14.0
 */
export const createMarkdownView = (options: MarkdownViewOptions): MarkdownView => {
  const height = Math.max(1, whole(options?.height, 20));
  let source = typeof options?.source === 'string' ? options.source : '';
  let width = 80;
  let rows: string[] | null = null;
  let headings: MarkdownHeading[] = [];
  let top = 0;

  const document = (): string[] => {
    if (rows !== null) return rows;
    rows = renderMarkdown(source, { ...options?.render, width }).split('\n');
    // Headings are found by walking the output once, in order: each is the
    // first row past the last one that carries its text.
    const plain = rows.map((row) => stripAnsi(row).trim());
    headings = [];
    let from = 0;
    for (const block of parseBlocks(source)) {
      if (block.type !== 'heading') continue;
      const text = stripAnsi(renderMarkdown(block.text, { width: 10_000 })).trim();
      const start = text.slice(0, Math.max(1, width - 8)).split(/\s+/)[0] as string;
      const row = plain.findIndex((line, i) => i >= from && line !== '' && line.includes(start));
      if (row < 0 || start === '') continue;
      headings.push({ level: block.level, text, row });
      from = row + 1;
    }
    return rows;
  };

  const to = (row: number): boolean => {
    const was = top;
    top = Math.min(Math.max(0, row), Math.max(0, document().length - height));
    return reportChange(was, top, options?.onChange);
  };

  const spec: NodeSpec = {
    ...idOf(options),
    focusable: true,
    height,
    view: (ctx) => {
      if (ctx.width !== width) {
        width = ctx.width;
        rows = null;
      }
      return document().slice(top, top + height);
    },
  };

  const moves: Record<string, () => boolean> = {
    up: () => to(top - 1),
    down: () => to(top + 1),
    pageup: () => to(top - height + 1),
    pagedown: () => to(top + height - 1),
    space: () => to(top + height - 1),
    home: () => to(0),
    end: () => to(Number.MAX_SAFE_INTEGER),
    n: () => jump(headings.findIndex((h) => h.row > top)),
    p: () => jump(headings.filter((h) => h.row < top).length - 1),
  };
  const jump = (index: number): boolean => {
    document();
    const heading = headings[index];
    return heading !== undefined && to(heading.row);
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): number {
      return top;
    },
    get headings(): readonly MarkdownHeading[] {
      document();
      return headings;
    },
    setSource(next: string): void {
      source = typeof next === 'string' ? next : '';
      rows = null;
      to(top);
    },
    goTo: jump,
    handleKey: (event: KeyEvent) => (
      event !== null && typeof event === 'object' && !event.ctrl && !event.meta
        && (moves[event.name]?.() ?? false)
    ),
    reset(): void {
      to(0);
    },
  }, 'markdown', options);
};

// ── scroll view ──────────────────────────────────────────────────────────

/** @since 1.14.0 */
export interface ScrollViewOptions extends WidgetOptions<number> {
  children: NodeSpec[];
  /** How the children are arranged. Default `'rows'`. */
  layout?: 'rows' | 'columns' | 'grid';
  gap?: number;
  /** The view's own size. Default all there is. */
  width?: Size;
  height?: Size;
  /** Draw a scrollbar when there is more than fits. Default `true`. */
  bar?: boolean;
}

/** Its value is the first visible row. @since 1.14.0 */
export interface ScrollView extends Widget<number> {
  scrollTo(row: number): boolean;
}

/**
 * A window onto more than fits.
 *
 * The children are laid out as tall as they want to be and the window moves
 * over them, so they need know nothing about it. Tab into something out of
 * sight and it is brought into view; keys a child does not use, and the wheel
 * anywhere over it, scroll.
 *
 * @since 1.14.0
 */
export const createScrollView = (options: ScrollViewOptions): ScrollView => {
  let top = 0;
  let room = 0;
  let extent = 0;

  const to = (row: number): boolean => {
    const was = top;
    top = Math.min(Math.max(0, whole(row, 0)), Math.max(0, extent - room));
    return reportChange(was, top, options?.onChange);
  };

  const spec: NodeSpec = {
    ...idOf(options),
    focusable: true,
    width: options?.width ?? '1fr',
    height: options?.height ?? '1fr',
    overflow: 'scroll',
    scrollbar: options?.bar !== false,
    layout: options?.layout ?? 'rows',
    gap: whole(options?.gap, 0),
    children: Array.isArray(options?.children) ? options.children : [],
    get scrollTop() {
      return top;
    },
    onLayout: ({ height, contentHeight }) => {
      room = height;
      extent = contentHeight;
      // Content that shrank leaves the window past its end.
      top = Math.min(top, Math.max(0, extent - room));
    },
    onReveal: ({ y, height }) => {
      // `y` is where it is on screen, which already has the offset in it.
      if (y < 0) to(top + y);
      else if (y + height > room) to(top + Math.min(y, y + height - room));
    },
    onMouse: (event) => event.wheel !== null && to(top + (event.wheel === 'up' ? -3 : 3)),
  };

  const moves: Record<string, () => boolean> = {
    up: () => to(top - 1),
    down: () => to(top + 1),
    pageup: () => to(top - Math.max(1, room - 1)),
    pagedown: () => to(top + Math.max(1, room - 1)),
    home: () => to(0),
    end: () => to(extent),
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): number {
      return top;
    },
    scrollTo: to,
    handleKey: (event: KeyEvent) => (
      event !== null && typeof event === 'object' && !event.ctrl && !event.meta
        && (moves[event.name]?.() ?? false)
    ),
    reset(): void {
      to(0);
    },
  }, 'scroll-view', options);
};

// ── switcher ─────────────────────────────────────────────────────────────

/** @since 1.14.0 */
export interface Switcher {
  readonly spec: NodeSpec;
  /** Which one is shown. */
  readonly value: string;
  /** Show another. Returns `false` for a name there is none of. */
  show(name: string): boolean;
}

/**
 * Several contents in one place, one at a time.
 *
 * Only the one shown is in the tree, so the others cannot take focus, and each
 * keeps its state while it is away because its widgets still exist.
 *
 * @since 1.14.0
 */
export const createSwitcher = (options: {
  items: Readonly<Record<string, NodeSpec>>;
  /** Which is shown first. Default the first. */
  value?: string;
  onChange?: (name: string) => void;
  id?: string;
}): Switcher => {
  const items = new Map(Object.entries(options?.items ?? {}));
  let current = items.has(options?.value ?? '')
    ? options.value as string : [...items.keys()][0] ?? '';
  const spec: NodeSpec = {
    ...idOf(options),
    height: '1fr',
    get children() {
      const shown = items.get(current);
      return shown === undefined ? [] : [shown];
    },
  };
  return alive({
    spec,
    get value(): string {
      return current;
    },
    show(name: string): boolean {
      if (!items.has(name)) return false;
      const was = current;
      current = name;
      reportChange(was, current, options?.onChange);
      return true;
    },
  });
};

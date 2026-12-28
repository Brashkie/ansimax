/**
 * Two ways to see work: a board of cards that go from column to column, and a
 * year of days by how much was done in each.
 *
 * @module
 * @since 1.15.1
 */

import { colorLevel } from '../../colors/internal.js';
import type { KeyEvent } from '../../input/index.js';
import { civilFrom, daysFrom, isoOf, parseIso } from '../../utils/dates.js';
import type { NodeGestureEvent, NodeSpec, ViewContext } from '../component.js';
import { reportChange, wired, type Widget, type WidgetOptions } from '../widget.js';
import { announce, cursorPart, exactly, part, whole } from './shared.js';

const idOf = (options: { id?: string } | undefined): { id?: string } => (
  typeof options?.id === 'string' ? { id: options.id } : {}
);

// ── kanban ───────────────────────────────────────────────────────────────

/** @since 1.15.1 */
export interface KanbanCard {
  id: string;
  title: string;
  /** A second line, quieter. */
  note?: string;
}

/** @since 1.15.1 */
export interface KanbanColumn {
  id: string;
  title: string;
  cards: readonly KanbanCard[];
  /** The most cards it takes. */
  limit?: number;
}

/** What happened to a card. @since 1.15.1 */
export interface KanbanMove {
  card: KanbanCard;
  /** The ids of the columns, and the place in the second one. */
  from: string;
  to: string;
  index: number;
}

/** @since 1.15.1 */
export interface KanbanOptions extends WidgetOptions<string | null> {
  columns: readonly KanbanColumn[];
  /** Called when a card has moved. */
  onMove?: (move: KanbanMove) => void;
  /** Called on `Enter` and on a double click. */
  onSelect?: (id: string) => void;
}

/** Its value is the chosen card's id. @since 1.15.1 */
export interface Kanban extends Widget<string | null> {
  /** The columns as they are now. */
  readonly columns: readonly KanbanColumn[];
  setColumns(columns: readonly KanbanColumn[]): void;
  /** Choose a card. */
  select(id: string): boolean;
  /** Put a card in a column, last unless told where. `false` if it is full. */
  move(card: string, column: string, index?: number): boolean;
}

/**
 * Cards in columns.
 *
 * The arrows choose one, and with `Shift` they take it along; so do `H`, `J`,
 * `K` and `L`, since many terminals keep `Shift` with an arrow for themselves.
 * With the mouse, drag it. A column with a `limit` says how many it holds, and
 * takes no more.
 *
 * @example
 * ```js
 * import { createKanban } from 'ansimax';
 *
 * const board = createKanban({
 *   columns: [
 *     { id: 'todo', title: 'To do', cards: [{ id: 'a', title: 'Write it' }] },
 *     { id: 'done', title: 'Done', cards: [] },
 *   ],
 * });
 * board.move('a', 'done');
 * console.log(board.columns[1].cards.length);   // 1
 * ```
 *
 * @since 1.15.1
 */
export const createKanban = (options: KanbanOptions): Kanban => {
  interface Lane { id: string; title: string; cards: KanbanCard[]; limit: number; top: number; room: number }
  let lanes: Lane[] = [];
  let column = 0;
  let row = 0;
  let width = 0;
  /** The column a card is being dragged over, or -1. */
  let over = -1;

  const card = (): KanbanCard | undefined => lanes[column]?.cards[row];
  const value = (): string | null => card()?.id ?? null;
  const tall = (c: KanbanCard): number => (typeof c.note === 'string' && c.note !== '' ? 2 : 1);
  const startOf = (lane: Lane, index: number): number => lane.cards.slice(0, index).reduce((sum, c) => sum + tall(c) + 1, 0);
  const follow = (): void => {
    const lane = lanes[column];
    const chosen = card();
    if (lane === undefined || chosen === undefined) return;
    const start = startOf(lane, row);
    lane.top = Math.max(Math.min(lane.top, start), start + tall(chosen) - lane.room);
  };
  const place = (toColumn: number, toRow: number): boolean => {
    const was = value();
    column = Math.min(Math.max(0, toColumn), Math.max(0, lanes.length - 1));
    row = Math.min(Math.max(0, toRow), Math.max(0, (lanes[column]?.cards.length ?? 0) - 1));
    follow();
    return reportChange(was, value(), options?.onChange);
  };
  /** The nearest column that way with something in it to choose. */
  const across = (way: number): boolean => {
    for (let c = column + way; c >= 0 && c < lanes.length; c += way) {
      if ((lanes[c] as Lane).cards.length > 0) return place(c, row);
    }
    return false;
  };
  const shift = (from: Lane, at: number, to: Lane, index: number): boolean => {
    if (from !== to && to.cards.length >= to.limit) return false;
    const [taken] = from.cards.splice(at, 1) as [KanbanCard];
    const put = Math.min(Math.max(0, index), to.cards.length);
    to.cards.splice(put, 0, taken);
    column = lanes.indexOf(to);
    row = put;
    follow();
    if ((from !== to || put !== at) && typeof options?.onMove === 'function') {
      options.onMove({ card: taken, from: from.id, to: to.id, index: put });
    }
    return true;
  };
  const carry = (dx: number, dy: number): boolean => {
    const from = lanes[column];
    const to = lanes[column + dx];
    if (from === undefined || to === undefined || card() === undefined) return false;
    if (dy !== 0 && (row + dy < 0 || row + dy >= from.cards.length)) return false;
    return shift(from, row, to, row + dy);
  };
  const setColumns = (next: readonly KanbanColumn[]): void => {
    lanes = (Array.isArray(next) ? next as readonly KanbanColumn[] : []).map((lane) => ({
      id: lane.id, title: lane.title, cards: [...lane.cards], limit: Math.max(0, whole(lane.limit, Infinity)), top: 0, room: 1,
    }));
    column = Math.max(0, lanes.findIndex((lane) => lane.cards.length > 0));
    row = 0;
  };
  setColumns(options?.columns);

  const columnAt = (x: number): number => (
    Math.min(lanes.length - 1, Math.max(0, Math.floor((x * lanes.length) / Math.max(1, width + 1))))
  );
  /** The card on a row of the board, or how many there are if it is below them. */
  const rowAt = (lane: Lane, y: number): number => {
    // The border is the first row.
    const at = y - 1 + lane.top;
    const found = lane.cards.findIndex((c, i) => at < startOf(lane, i) + tall(c));
    return found < 0 ? lane.cards.length : found;
  };
  const pick = (x: number, y: number): boolean => {
    const c = columnAt(x);
    const lane = lanes[c];
    const index = lane === undefined ? 0 : rowAt(lane, y);
    if (lane === undefined || index >= lane.cards.length) return false;
    place(c, index);
    return true;
  };

  const drawCard = (c: KanbanCard, chosen: boolean): NodeSpec => ({
    type: 'kanban-card',
    state: chosen ? ['current'] : [],
    height: tall(c),
    padding: [0, 1],
    view: (ctx: ViewContext) => {
      const rows = [exactly(c.title, ctx.width)];
      if (tall(c) === 2) rows.push(exactly(String(c.note), ctx.width).replace(/^(.*)$/, '\x1b[2m$1\x1b[22m'));
      return chosen && ctx.styled !== true ? rows.map((text) => cursorPart({ ...ctx, focused: true }, text)) : rows;
    },
  });
  const spec: NodeSpec = {
    ...idOf(options),
    focusable: true,
    width: '1fr',
    height: '1fr',
    layout: 'columns',
    gap: 1,
    get children(): NodeSpec[] {
      return lanes.map((lane, c) => ({
        type: 'kanban-column',
        state: c === over ? ['over'] : [],
        width: '1fr',
        height: '1fr',
        border: 'rounded',
        title: `${lane.title} ${lane.cards.length}${lane.limit === Infinity ? '' : `/${lane.limit}`}`,
        overflow: 'scroll',
        scrollTop: lane.top,
        gap: 1,
        children: lane.cards.map((each, i) => drawCard(each, c === column && i === row)),
        onLayout: ({ height, contentHeight }) => {
          lane.room = height;
          lane.top = Math.max(0, Math.min(lane.top, contentHeight - height));
        },
        onMouse: (event) => {
          if (event.wheel === null) return false;
          const was = lane.top;
          const all = startOf(lane, lane.cards.length) - 1;
          lane.top = Math.max(0, Math.min(all - lane.room, lane.top + (event.wheel === 'up' ? -2 : 2)));
          return lane.top !== was;
        },
      }));
    },
    onLayout: (box) => {
      width = box.width;
    },
    onClick: (event: NodeGestureEvent) => {
      if (!pick(event.localX, event.localY)) return false;
      if (event.count === 2) announce(value(), options?.onSelect);
      return true;
    },
    onDrag: (event: NodeGestureEvent) => {
      if (event.phase === 'start') over = pick(event.localX - event.dx, event.localY - event.dy) ? column : -1;
      if (over < 0) return false;
      over = columnAt(event.localX);
      if (event.phase === 'end') {
        const to = lanes[over] as Lane;
        over = -1;
        shift(lanes[column] as Lane, row, to, rowAt(to, event.localY));
      }
      return true;
    },
  };

  const moves: Record<string, () => boolean> = {
    left: () => across(-1),
    right: () => across(1),
    up: () => place(column, row - 1),
    down: () => place(column, row + 1),
    home: () => place(column, 0),
    end: () => place(column, Infinity),
    return: () => announce(value(), options?.onSelect),
  };
  const carries: Record<string, () => boolean> = {
    left: () => carry(-1, 0), right: () => carry(1, 0), up: () => carry(0, -1), down: () => carry(0, 1),
  };
  const letters: Record<string, string> = { H: 'left', L: 'right', K: 'up', J: 'down' };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): string | null {
      return value();
    },
    get columns(): readonly KanbanColumn[] {
      return lanes.map(({ id, title, cards, limit }) => ({
        id, title, cards: [...cards], ...(limit === Infinity ? {} : { limit }),
      }));
    },
    setColumns,
    select(id: string): boolean {
      const c = lanes.findIndex((lane) => lane.cards.some((each) => each.id === id));
      if (c < 0) return false;
      place(c, (lanes[c] as Lane).cards.findIndex((each) => each.id === id));
      return true;
    },
    move(id: string, to: string, index?: number): boolean {
      const from = lanes.find((lane) => lane.cards.some((each) => each.id === id));
      const target = lanes.find((lane) => lane.id === to);
      if (from === undefined || target === undefined) return false;
      return shift(from, from.cards.findIndex((each) => each.id === id), target, index ?? target.cards.length);
    },
    handleKey: (event: KeyEvent) => {
      if (event === null || typeof event !== 'object' || event.ctrl || event.meta) return false;
      const letter = letters[event.name] ?? (event.shift ? letters[event.name.toUpperCase()] : undefined);
      if (letter !== undefined) return (carries[letter] as () => boolean)();
      return ((event.shift ? carries[event.name] : undefined) ?? moves[event.name])?.() ?? false;
    },
    reset(): void {
      setColumns(options?.columns);
    },
  }, 'kanban', options);
};

// ── activity ─────────────────────────────────────────────────────────────

/** @since 1.15.1 */
export interface ActivityOptions extends WidgetOptions<string> {
  /** How much there was on each day, by `YYYY-MM-DD`. */
  data: Readonly<Record<string, number>>;
  /** The last day shown, as `YYYY-MM-DD`. Default today. */
  end?: string;
  /** How many weeks, or as many as fit. */
  weeks?: number;
  /** 0 for Sunday, 1 for Monday. Default 1. */
  weekStart?: number;
  /** For the names of the months and days. Default `'en'`. */
  locale?: string;
  /** What is said of the chosen day. Default the day and its number. */
  describe?: (date: string, count: number) => string;
  /** Called on `Enter` and on a double click. */
  onSelect?: (date: string) => void;
}

/** Its value is the chosen day. @since 1.15.1 */
export interface Activity extends Widget<string> {
  /** The sum of the days shown. */
  readonly total: number;
  setData(data: Readonly<Record<string, number>>): void;
}

/** What each of the five levels is drawn with when there is no colour. */
const LEVELS = ['·', '░', '▒', '▓', '█'];

/**
 * A year of days as squares, a week to a column, darker where there was more.
 *
 * The levels are quarters of the days that had something, not of the largest
 * number: one enormous day would leave all the rest looking empty.
 *
 * @example
 * ```js
 * import { createActivity } from 'ansimax';
 *
 * const commits = createActivity({
 *   end: '2026-12-31', weeks: 4,
 *   data: { '2026-12-24': 1, '2026-12-28': 9 },
 * });
 * console.log(commits.total);   // 10
 * ```
 *
 * @since 1.15.1
 */
export const createActivity = (options: ActivityOptions): Activity => {
  const now = new Date();
  const end = parseIso(options?.end) ?? daysFrom(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const weekStart = ((whole(options?.weekStart, 1) % 7) + 7) % 7;
  const locale = options?.locale ?? 'en';
  const monthName = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' });
  const dayName = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
  // Day 0 was a Thursday.
  const weekday = (day: number): number => (((day + 4 - weekStart) % 7) + 7) % 7;
  const asked = whole(options?.weeks, 0);
  const lastWeek = end - weekday(end);
  const names = Array.from({ length: 7 }, (_, i) => dayName.format(new Date((lastWeek + i) * 86_400_000)));
  const gutter = Math.max(...names.map((name) => name.length)) + 1;

  let data: Readonly<Record<string, number>> = {};
  let cuts: number[] = [];
  let weeks = asked > 0 ? asked : 53;
  let at = end;

  const count = (day: number): number => {
    const n = data[isoOf(day)];
    return typeof n === 'number' && n > 0 ? n : 0;
  };
  const first = (): number => lastWeek - (weeks - 1) * 7;
  const setData = (next: Readonly<Record<string, number>>): void => {
    data = next !== null && typeof next === 'object' ? next : {};
    const some = Object.values(data).filter((n) => n > 0).sort((a, b) => a - b);
    cuts = [0.25, 0.5, 0.75].map((q) => some[Math.floor(q * some.length)] ?? 0);
  };
  const levelOf = (n: number): number => (n === 0 ? 0 : 1 + cuts.filter((cut) => n > cut).length);
  const to = (day: number): boolean => {
    const was = isoOf(at);
    at = Math.min(end, Math.max(first(), day));
    return reportChange(was, isoOf(at), options?.onChange);
  };
  setData(options?.data);

  const spec: NodeSpec = {
    ...idOf(options),
    focusable: true,
    width: '1fr',
    height: 9,
    onLayout: ({ width }) => {
      if (asked <= 0) weeks = Math.min(53, Math.max(1, Math.floor((width - gutter + 1) / 2)));
      at = Math.max(at, first());
    },
    view: (ctx) => {
      const from = first();
      let months = ' '.repeat(gutter);
      for (let w = 0; w < weeks; w++) {
        // Named over the week its first day falls in, if there is room.
        const { month, day } = civilFrom(from + w * 7 + 6);
        const column = gutter + w * 2;
        if (day > 7 || months.length > column) continue;
        const name = monthName.format(new Date(Date.UTC(2026, month - 1, 1)));
        if (column + name.length <= ctx.width) months = `${months.padEnd(column)}${name} `;
      }
      const plain = ctx.styled !== true || colorLevel() === 0;
      const rows = [part(ctx, 'activity-label', months)];
      for (let d = 0; d < 7; d++) {
        let row = part(ctx, 'activity-label', (d % 2 === 0 ? names[d] as string : '').padEnd(gutter));
        for (let w = 0; w < weeks; w++) {
          const day = from + w * 7 + d;
          const level = levelOf(count(day));
          const square = day > end ? ' '
            : day === at && ctx.focused ? cursorPart(ctx, plain ? LEVELS[level] as string : '■')
              : plain ? LEVELS[level] as string : part(ctx, `activity-${level}`, '■');
          row += w === weeks - 1 ? square : `${square} `;
        }
        rows.push(row);
      }
      const date = isoOf(at);
      const said = typeof options?.describe === 'function' ? options.describe(date, count(at)) : `${date}  ${count(at)}`;
      rows.push(part(ctx, 'activity-label', ' '.repeat(gutter)) + said);
      return rows;
    },
    onClick: (event: NodeGestureEvent) => {
      const day = first() + Math.floor((event.localX - gutter) / 2) * 7 + event.localY - 1;
      if (event.localX < gutter || event.localY < 1 || event.localY > 7 || day > end) return false;
      to(day);
      if (event.count === 2) announce(isoOf(at), options?.onSelect);
      return true;
    },
  };
  const moves: Record<string, () => boolean> = {
    left: () => to(at - 7),
    right: () => to(at + 7),
    up: () => to(at - 1),
    down: () => to(at + 1),
    home: () => to(first()),
    end: () => to(end),
    return: () => announce(isoOf(at), options?.onSelect),
  };
  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): string {
      return isoOf(at);
    },
    get total(): number {
      let sum = 0;
      for (let day = first(); day <= end; day++) sum += count(day);
      return sum;
    },
    setData,
    handleKey: (event: KeyEvent) => (
      event !== null && typeof event === 'object' && !event.ctrl && !event.meta && (moves[event.name]?.() ?? false)
    ),
    reset(): void {
      to(end);
    },
  }, 'activity', options);
};

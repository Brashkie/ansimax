/**
 * The rest: a list of anything, a calendar, something that says it is working,
 * a title along the top, and a stand-in for what is not written yet.
 *
 * @module
 * @since 1.14.1
 */

import type { KeyEvent } from '../../input/index.js';
import { SPINNERS } from '../../loaders/index.js';
import type { SpinnerType } from '../../loaders/index.js';
import { visibleLen } from '../../utils/helpers.js';
import type { NodeGestureEvent, NodeSpec, ViewContext } from '../component.js';
import { signal } from '../signal.js';
import { reportChange, wake, wired, type Widget, type WidgetOptions } from '../widget.js';
import { announce, cursorPart, exactly, part, whole } from './shared.js';

const idOf = (options: { id?: string } | undefined): { id?: string } => (
  typeof options?.id === 'string' ? { id: options.id } : {}
);

// ── list of anything ─────────────────────────────────────────────────────

/** One row of a {@link createListView}: any node, and how tall it is. @since 1.14.1 */
export interface ListViewItem {
  id: string;
  content: NodeSpec;
  /** Rows it takes. Default 1. */
  height?: number;
}

/** @since 1.14.1 */
export interface ListViewOptions extends WidgetOptions<string | null> {
  items: readonly ListViewItem[];
  /** Rows between items. Default 0. */
  gap?: number;
  /** Called on `Enter` and on a double click. */
  onSelect?: (id: string) => void;
}

/** Its value is the chosen item's id. @since 1.14.1 */
export interface ListView extends Widget<string | null> {
  setItems(items: readonly ListViewItem[]): void;
}

/**
 * A list whose rows are nodes rather than text.
 *
 * `createOptionList` is for strings and is lighter. This is for when a row is a
 * picture of something: two lines, a chart, digits three rows tall.
 *
 * @since 1.14.1
 */
export const createListView = (options: ListViewOptions): ListView => {
  const gap = Math.max(0, whole(options?.gap, 0));
  let items: readonly ListViewItem[] = [];
  let at = 0;
  let top = 0;
  let room = 1;
  let rows: NodeSpec[] = [];

  const tall = (item: ListViewItem): number => Math.max(1, whole(item.height, 1));
  const startOf = (index: number): number => (
    items.slice(0, index).reduce((sum, item) => sum + tall(item) + gap, 0)
  );
  const value = (): string | null => items[at]?.id ?? null;
  const to = (index: number): boolean => {
    const was = value();
    at = Math.min(Math.max(0, index), Math.max(0, items.length - 1));
    follow();
    return reportChange(was, value(), options?.onChange);
  };
  const follow = (): void => {
    const item = items[at];
    if (item === undefined) return;
    const start = startOf(at);
    if (start < top) top = start;
    else if (start + tall(item) > top + room) top = Math.min(start, start + tall(item) - room);
  };
  const select = (): boolean => announce(value(), options?.onSelect);

  let focused = false;
  const setItems = (next: readonly ListViewItem[]): void => {
    const keep = value();
    items = Array.isArray(next) ? next.filter((item) => typeof item?.id === 'string') : [];
    rows = items.map((item, i): NodeSpec => ({
      layout: 'columns',
      height: tall(item),
      type: 'list-item',
      get state() {
        return i === at ? ['current', ...(focused ? ['live'] : [])] : [];
      },
      children: [
        {
          width: 1,
          // Without a stylesheet the bar is the only thing that says which.
          view: (ctx) => new Array<string>(tall(item)).fill(i === at ? part(ctx, 'fill', '▌') : ' '),
        },
        { width: '1fr', height: tall(item), children: [item.content] },
      ],
      onClick: (event: NodeGestureEvent) => {
        to(i);
        if (event.count === 2) select();
        return true;
      },
    }));
    at = Math.max(0, items.findIndex((item) => item.id === keep));
  };
  setItems(options?.items);

  const spec: NodeSpec = {
    ...idOf(options),
    focusable: true,
    width: '1fr',
    height: '1fr',
    overflow: 'scroll',
    scrollbar: true,
    gap,
    get children() {
      return rows;
    },
    get scrollTop() {
      return top;
    },
    onFocus: () => {
      focused = true;
    },
    onBlur: () => {
      focused = false;
    },
    onLayout: ({ height, contentHeight }) => {
      const was = top;
      if (height !== room) {
        room = height;
        follow();
      }
      top = Math.min(top, Math.max(0, contentHeight - height));
      // This frame was laid out before knowing: another shows where it moved to.
      if (top !== was) queueMicrotask(() => wake(spec));
    },
    onMouse: (event) => {
      if (event.wheel === null) return false;
      const was = top;
      top = Math.min(Math.max(0, top + (event.wheel === 'up' ? -3 : 3)), Math.max(0, startOf(items.length) - gap - room));
      return top !== was;
    },
  };

  const moves: Record<string, () => boolean> = {
    up: () => to(at - 1),
    down: () => to(at + 1),
    pageup: () => to(at - 5),
    pagedown: () => to(at + 5),
    home: () => to(0),
    end: () => to(items.length - 1),
    return: select,
  };
  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): string | null {
      return value();
    },
    setItems,
    handleKey: (event: KeyEvent) => (
      event !== null && typeof event === 'object' && !event.ctrl && !event.meta
        && (moves[event.name]?.() ?? false)
    ),
    reset(): void {
      to(0);
    },
  }, 'list-view', options);
};

// ── calendar ─────────────────────────────────────────────────────────────

/*
 * Dates as a count of days, after Howard Hinnant's `days_from_civil`. The year
 * is taken to start in March, which puts the leap day at the end of it and makes
 * the length of every month before it a straight line. No `Date` and so no time
 * zone: the 31st here is the 31st everywhere.
 */
const daysFrom = (year: number, month: number, day: number): number => {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yearOfEra = y - era * 400;
  const dayOfYear = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  return era * 146097 + yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear - 719468;
};
const civilFrom = (days: number): { year: number; month: number; day: number } => {
  const z = days + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const month = mp < 10 ? mp + 3 : mp - 9;
  return { year: yoe + era * 400 + (month <= 2 ? 1 : 0), month, day: doy - Math.floor((153 * mp + 2) / 5) + 1 };
};
const monthLength = (year: number, month: number): number => (
  daysFrom(month === 12 ? year + 1 : year, month === 12 ? 1 : month + 1, 1) - daysFrom(year, month, 1)
);
const isoOf = (days: number): string => {
  const { year, month, day } = civilFrom(days);
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};
/** `'2026-12-27'` as a count of days, or `null` for what is not a real date. */
const parseIso = (text: unknown): number | null => {
  const match = typeof text === 'string' ? /^(\d{4})-(\d\d)-(\d\d)$/.exec(text) : null;
  if (match === null) return null;
  const days = daysFrom(Number(match[1]), Number(match[2]), Number(match[3]));
  return isoOf(days) === text ? days : null;
};

/** @since 1.14.1 */
export interface CalendarOptions extends WidgetOptions<string> {
  /** The day chosen to begin with, as `YYYY-MM-DD`. Default today. */
  value?: string;
  /** The first and last days that can be chosen. */
  min?: string;
  max?: string;
  /** 0 for Sunday, 1 for Monday. Default 1. */
  weekStart?: number;
  /** For the names of the months and days. Default `'en'`. */
  locale?: string;
  /** Called on `Enter` and on a double click. */
  onSelect?: (date: string) => void;
  /** What day it is. Default the system's. */
  today?: string;
}

/** Its value is the chosen day. @since 1.14.1 */
export interface Calendar extends Widget<string> {
  set(date: string): boolean;
}

/**
 * A month, to pick a day from.
 *
 * The arrows move by days and weeks and turn the page when they cross its edge;
 * `Page Up` and `Page Down` turn it by themselves, keeping the day where the
 * other month has one.
 *
 * @since 1.14.1
 */
export const createCalendar = (options: CalendarOptions = {}): Calendar => {
  const now = new Date();
  const today = parseIso(options?.today) ?? daysFrom(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const min = parseIso(options?.min) ?? Number.NEGATIVE_INFINITY;
  const max = parseIso(options?.max) ?? Number.POSITIVE_INFINITY;
  const weekStart = ((whole(options?.weekStart, 1) % 7) + 7) % 7;
  const clamp = (days: number): number => Math.min(max, Math.max(min, days));
  const initial = clamp(parseIso(options?.value) ?? today);
  let at = initial;

  const locale = options?.locale ?? 'en';
  const monthName = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' });
  const dayName = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
  // Day 0 was a Thursday, so day 3 was a Sunday.
  const heads = Array.from({ length: 7 }, (_, i) => (
    exactly([...dayName.format((3 + weekStart + i) * 86_400_000)].slice(0, 2).join(''), 2)
  ));

  const to = (days: number): boolean => {
    const was = isoOf(at);
    at = clamp(days);
    return reportChange(was, isoOf(at), options?.onChange);
  };
  const turn = (months: number): boolean => {
    const { year, month, day } = civilFrom(at);
    const index = year * 12 + month - 1 + months;
    const y = Math.floor(index / 12);
    const m = index - y * 12 + 1;
    return to(daysFrom(y, m, Math.min(day, monthLength(y, m))));
  };
  const weekday = (days: number): number => (((days + 4) % 7) + 7) % 7;
  /** The day the top left cell shows. */
  const origin = (): number => {
    const { year, month } = civilFrom(at);
    const first = daysFrom(year, month, 1);
    return first - ((weekday(first) - weekStart + 7) % 7);
  };
  const select = (): boolean => announce(isoOf(at), options?.onSelect);

  const spec: NodeSpec = {
    ...idOf(options),
    focusable: true,
    height: 8,
    minWidth: 20,
    view: (ctx) => {
      const { year, month } = civilFrom(at);
      const name = monthName.format(daysFrom(year, month, 1) * 86_400_000);
      const title = `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`;
      const room = Math.max(0, 16 - visibleLen(title));
      const head = `‹ ${' '.repeat(Math.floor(room / 2))}${title}${' '.repeat(Math.ceil(room / 2))} ›`;
      const out = [
        part(ctx, 'header', head, (t) => `\x1b[1m${t}\x1b[22m`),
        part(ctx, 'weekend', heads.join(' '), (t) => `\x1b[2m${t}\x1b[22m`),
      ];
      const from = origin();
      for (let week = 0; week < 6; week++) {
        const cells: string[] = [];
        for (let i = 0; i < 7; i++) {
          const days = from + week * 7 + i;
          const date = civilFrom(days);
          const text = String(date.day).padStart(2);
          if (date.month !== month) cells.push('  ');
          else if (days === at) cells.push(cursorPart(ctx, text));
          else if (days < min || days > max) cells.push(part(ctx, 'disabled-row', text, (t) => `\x1b[2m${t}\x1b[22m`));
          else if (days === today) cells.push(part(ctx, 'today', text, (t) => `\x1b[4m${t}\x1b[24m`));
          else if (weekday(days) % 6 === 0) cells.push(part(ctx, 'weekend', text));
          else cells.push(text);
        }
        out.push(cells.join(' '));
      }
      return out;
    },
    onMouse: (event) => event.wheel !== null && turn(event.wheel === 'up' ? -1 : 1),
    onClick: (event: NodeGestureEvent) => {
      if (event.localY === 0) return turn(event.localX < 10 ? -1 : 1);
      if (event.localY < 2 || event.localX >= 20) return false;
      const days = origin() + (event.localY - 2) * 7 + Math.floor(event.localX / 3);
      if (days < min || days > max || civilFrom(days).month !== civilFrom(at).month) return false;
      to(days);
      if (event.count === 2) select();
      return true;
    },
  };

  const moves: Record<string, () => boolean> = {
    left: () => to(at - 1),
    right: () => to(at + 1),
    up: () => to(at - 7),
    down: () => to(at + 7),
    pageup: () => turn(-1),
    pagedown: () => turn(1),
    home: () => to(at - civilFrom(at).day + 1),
    end: () => {
      const { year, month, day } = civilFrom(at);
      return to(at - day + monthLength(year, month));
    },
    return: select,
  };
  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): string {
      return isoOf(at);
    },
    set(date: string): boolean {
      const days = parseIso(date);
      return days !== null && days >= min && days <= max && to(days);
    },
    handleKey: (event: KeyEvent) => (
      event !== null && typeof event === 'object' && !event.ctrl && !event.meta
        && (moves[event.name]?.() ?? false)
    ),
    reset(): void {
      to(initial);
    },
  }, 'calendar', options);
};

// ── spinner ──────────────────────────────────────────────────────────────

/** @since 1.14.1 */
export interface SpinnerOptions {
  /** One of the {@link SPINNERS}, or frames of your own. Default `'dots'`. */
  frames?: SpinnerType | readonly string[];
  /** Beside it. */
  label?: string;
  /** Milliseconds a frame lasts. Default 80. */
  interval?: number;
  id?: string;
}

/**
 * Something is going on.
 *
 * It turns only while it is in the tree: the timer starts when the node appears
 * and stops when it goes, so a spinner on a page nobody is looking at does not
 * keep the application drawing.
 *
 * @since 1.14.1
 */
export const createSpinner = (options: SpinnerOptions = {}): {
  readonly spec: NodeSpec; setLabel(label: string): void;
} => {
  const frames = typeof options?.frames === 'object' && options.frames.length > 0
    ? options.frames : SPINNERS[(options?.frames ?? 'dots') as SpinnerType] ?? SPINNERS.dots;
  const interval = Math.max(16, whole(options?.interval, 80));
  const frame = signal(0);
  const label = signal(typeof options?.label === 'string' ? options.label : '');
  return {
    spec: {
      ...idOf(options),
      type: 'loading',
      height: 1,
      view: (ctx: ViewContext) => {
        const mark = part(ctx, 'spinner', frames[frame.get() % frames.length] as string);
        return label.get() === '' ? mark : `${mark} ${label.get()}`;
      },
      onMount: () => {
        const timer = setInterval(() => frame.update((n) => n + 1), interval);
        (timer as unknown as { unref?: () => void }).unref?.();
        return () => clearInterval(timer);
      },
    },
    setLabel(text: string): void {
      label.set(String(text));
    },
  };
};

// ── title bar ────────────────────────────────────────────────────────────

/**
 * A title across the top, and something at the right-hand end of it.
 *
 * `right` may be a function, read on every draw: a clock, a count, a name.
 *
 * @since 1.14.1
 */
export const createTitleBar = (options: {
  title: string | (() => string);
  subtitle?: string | (() => string);
  right?: string | (() => string);
  id?: string;
}): { readonly spec: NodeSpec } => {
  const read = (value: string | (() => string) | undefined): string => (
    typeof value === 'function' ? value() : value ?? ''
  );
  return {
    spec: {
      ...idOf(options),
      type: 'title-bar',
      height: 1,
      view: (ctx) => {
        const subtitle = read(options?.subtitle);
        const middle = `${read(options?.title)}${subtitle === '' ? '' : ` — ${subtitle}`}`;
        const right = read(options?.right);
        const room = ctx.width - visibleLen(right) - (right === '' ? 0 : 2);
        // Centred in the bar while that leaves the right end alone.
        const start = Math.max(0, Math.min(Math.floor((ctx.width - visibleLen(middle)) / 2), room - visibleLen(middle)));
        const row = exactly(' '.repeat(start) + middle, Math.max(0, room)) + (right === '' ? '' : ` ${right} `);
        return ctx.styled === true ? row : `\x1b[7m${exactly(row, ctx.width)}\x1b[27m`;
      },
    },
  };
};

// ── placeholder ──────────────────────────────────────────────────────────

/**
 * A box that says how big it is, for laying a screen out before it exists.
 *
 * @since 1.14.1
 */
export const createPlaceholder = (options: { label?: string; id?: string } = {}): { readonly spec: NodeSpec } => ({
  spec: {
    ...idOf(options),
    type: 'placeholder-box',
    width: '1fr',
    height: '1fr',
    view: (ctx) => {
      const lines = [options?.label ?? options?.id ?? '', `${ctx.width} × ${ctx.height}`].filter((l) => l !== '');
      const above = Math.max(0, Math.floor((ctx.height - lines.length) / 2));
      return Array.from({ length: ctx.height }, (_, y) => {
        const line = lines[y - above] ?? '';
        const room = Math.max(0, ctx.width - visibleLen(line) - (line === '' ? 0 : 2));
        const left = '╱'.repeat(Math.floor(room / 2));
        const right = '╱'.repeat(room - Math.floor(room / 2));
        return line === '' ? part(ctx, 'guide', left + right)
          : `${part(ctx, 'guide', left)} ${line} ${part(ctx, 'guide', right)}`;
      });
    },
  },
});

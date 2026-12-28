/**
 * Tabs and modals — the two widgets that are mostly about focus.
 *
 * Both were already half-possible: the router switches panes and
 * `compositeLayers` gives z-order. What neither had was the part that is
 * actually hard, and it is the same part for both — deciding who may be
 * focused while they are on screen.
 *
 * A modal that only *looks* like a modal is the classic bug. It draws over
 * the page, and Tab walks straight out of it into the form underneath,
 * where the user edits fields they cannot see. Trapping focus is what makes
 * it a modal rather than a rectangle.
 *
 * And both need an escape path that is defined rather than improvised. A
 * dialog you cannot leave with Escape is a dialog people force-quit.
 *
 * @module
 * @since 1.12.0
 */

import type { KeyEvent } from '../../input/index.js';
import { codedError, padBoth, sliceAnsi, visibleLen } from '../../utils/helpers.js';
import type { NodeGestureEvent, NodeSpec, ViewContext } from '../component.js';
import type { Widget, WidgetOptions } from '../widget.js';
import { wired } from '../widget.js';
import { cursorPart, exactly, part } from './shared.js';

/** One tab. @since 1.12.0 */
export interface TabItem {
  /** Stable identifier — what `value` reports and what styling addresses. */
  id: string;
  /** The label on the tab strip. */
  title: string;
  /**
   * The pane: text built when the tab is shown, or, from 1.15.0, a node — the
   * `spec` of a widget, or a layout full of them. A node keeps its state while
   * another tab is on show, and takes no focus meanwhile.
   */
  content: (() => string) | NodeSpec;
  /** A disabled tab is drawn dimmed and cannot be selected. */
  disabled?: boolean;
}

/** How a {@link createTabs} behaves. @since 1.12.0 */
export interface TabsOptions extends WidgetOptions<string> {
  tabs: readonly TabItem[];
  /** Which tab starts active. Default the first that is not disabled. */
  active?: string;
  /** Total width. Default `80`. */
  width?: number;
  /** Wrap from the last tab to the first. Default `true` — a strip is short. */
  wrap?: boolean;
}

/** A tab strip with a pane under it. @since 1.12.0 */
export interface Tabs extends Widget<string> {
  /** Show a tab by id. Returns `false` if it is unknown or disabled. */
  select(id: string): boolean;
  /** Move to the next selectable tab. */
  next(): boolean;
  /** Move to the previous one. */
  previous(): boolean;
  /** Replace the tabs, staying on the one shown if it is still there. @since 1.15.0 */
  setTabs(tabs: readonly TabItem[]): void;
  /** The strip and the pane, one string per screen row. A pane that is a node has no text here. */
  render(): string[];
}

const whole = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback
);

/**
 * A tab strip.
 *
 * @example
 * ```js
 * import { createTabs } from 'ansimax';
 *
 * const tabs = createTabs({
 *   tabs: [
 *     { id: 'files', title: 'Files', content: () => 'the file list' },
 *     { id: 'log', title: 'Log', content: () => 'the log' },
 *   ],
 *   width: 28,
 * });
 *
 * tabs.render();
 * // [ ' Files │ Log ', '──────────────', 'the file list' ]
 * tabs.next();
 * tabs.value;   // 'log'
 * ```
 *
 * @since 1.12.0
 */
export const createTabs = (options: TabsOptions): Tabs => {
  let tabs: TabItem[] = Array.isArray(options?.tabs) ? options.tabs.slice() : [];
  const fixedWidth = Number.isFinite(options?.width);
  let width = Math.max(1, whole(options?.width, 80));
  const wrap = options?.wrap !== false;

  const selectable = (index: number): boolean => (
    tabs[index] !== undefined && tabs[index]?.disabled !== true
  );
  const firstSelectable = (): number => {
    for (let i = 0; i < tabs.length; i++) if (selectable(i)) return i;
    return -1;
  };

  const wanted = typeof options?.active === 'string'
    ? tabs.findIndex((tab) => tab.id === options.active)
    : -1;
  const initial = wanted >= 0 && selectable(wanted) ? wanted : firstSelectable();
  const initialId = tabs[initial]?.id;
  let active = initial;

  const announce = (previous: number): void => {
    if (previous === active) return;
    if (typeof options.onChange === 'function') options.onChange(tabs[active]?.id ?? '');
  };

  /** Step `delta` tabs, skipping disabled ones. */
  const step = (delta: number): boolean => {
    if (tabs.length === 0) return false;
    const previous = active;
    let index = active;
    // Bounded by the number of tabs, so a strip where every other tab is
    // disabled still terminates — and so does one where ALL are.
    for (let tried = 0; tried < tabs.length; tried++) {
      index += delta;
      if (index < 0 || index >= tabs.length) {
        if (!wrap) return false;
        index = ((index % tabs.length) + tabs.length) % tabs.length;
      }
      if (selectable(index)) {
        active = index;
        announce(previous);
        return true;
      }
    }
    return false;
  };

  /** Where each label starts and ends on the strip, before it is scrolled. */
  const places = (): { from: number; to: number }[] => {
    let at = 0;
    return tabs.map((tab) => {
      const from = at;
      const to = from + visibleLen(tab.title) + 2;
      at = to + 1;       // the bar between two tabs belongs to neither
      return { from, to };
    });
  };

  // How far the strip has moved to keep the active tab on it.
  let shift = 0;
  const follow = (room: number): void => {
    const all = places();
    const end = all[all.length - 1]?.to ?? 0;
    const { from, to } = all[active] ?? { from: 0, to: 0 };
    // A column each side for the arrows, except at the ends, which have none.
    if (from - (active > 0 ? 1 : 0) < shift) shift = from - (active > 0 ? 1 : 0);
    if (to + (active < all.length - 1 ? 1 : 0) > shift + room) shift = to + (active < all.length - 1 ? 1 : 0) - room;
    shift = Math.max(0, Math.min(shift, end - room));
  };

  const strip = (ctx?: ViewContext): string => {
    const parts: string[] = [];
    for (let i = 0; i < tabs.length; i++) {
      const tab = tabs[i] as TabItem;
      // The active tab is marked by brackets rather than only by colour,
      // because a terminal without colour is a terminal someone is using.
      const label = i === active ? `[${tab.title}]` : ` ${tab.title} `;
      const text = tab.disabled === true ? label.replace(/\S/g, '·') : label;
      if (ctx === undefined) parts.push(text);
      else if (i !== active) parts.push(part(ctx, 'tab', text));
      else if (ctx.focused) parts.push(cursorPart(ctx, text));
      else parts.push(part(ctx, 'tab', text, undefined, ['active']));
    }
    const whole = parts.join('│');
    const wide = places().pop()?.to ?? 0;
    if (ctx === undefined || wide <= width) {
      shift = 0;
      return whole;
    }
    follow(width);
    const before = shift > 0 ? 1 : 0;
    const after = shift + width < wide ? 1 : 0;
    return (before === 1 ? part(ctx, 'tab', '‹') : '')
      + sliceAnsi(whole, shift + before, shift + width - after)
      + (after === 1 ? part(ctx, 'tab', '›') : '');
  };

  const headRows = (ctx?: ViewContext): string[] => {
    const head = strip(ctx);
    const line = '─'.repeat(Math.max(0, ctx === undefined ? Math.min(width, visibleLen(head)) : width));
    return [head, ctx === undefined ? line : part(ctx, 'rule', line)];
  };
  const pane = (): string[] => {
    const content = tabs[active]?.content;
    return typeof content === 'function' ? String(content()).split('\n') : [''];
  };
  const render = (ctx?: ViewContext): string[] => [...headRows(ctx), ...pane()];

  const press = (event: NodeGestureEvent): boolean => {
    if (event.localY !== 0) return false;
    if (shift > 0 && event.localX === 0) return api.previous();
    const wide = places().pop()?.to ?? 0;
    if (shift + width < wide && event.localX === width - 1) return api.next();
    const at = event.localX + shift;
    const hit = places().findIndex(({ from, to }) => at >= from && at < to);
    if (hit < 0) return false;
    api.select((tabs[hit] as TabItem).id);
    return true;
  };

  const strips = (event: KeyEvent): boolean => {
    if (event === null || typeof event !== 'object') return false;
    if (event.ctrl === true || event.meta === true) return pages(event);
    if (event.name === 'right') return api.next();
    if (event.name === 'left') return api.previous();
    return false;
  };
  // From inside a page the arrows are the page's, so changing page needs keys
  // of its own: the ones a browser has for it.
  const pages = (event: KeyEvent): boolean => {
    if (event.ctrl !== true || event.meta === true) return false;
    if (event.name === 'pagedown') return api.next();
    if (event.name === 'pageup') return api.previous();
    return false;
  };

  // With a node for a page the strip is a node of its own, since focus is on it
  // or on something in the page and never on both.
  const head: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    type: 'tabs',
    ...(Array.isArray(options?.classes) ? { classes: options.classes } : {}),
    focusable: true,
    height: 2,
    view: (ctx) => {
      if (!fixedWidth) width = Math.max(1, ctx.width);
      return headRows(ctx);
    },
    onClick: (event) => press(event),
  };
  // Decided once, because the node handed to the tree is. Starting with no tabs
  // leaves it open, which is how something that opens files starts.
  const nested = tabs.length === 0 || tabs.some((tab) => typeof tab.content !== 'function');
  const flat: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: true,
    view: (ctx) => {
      if (!fixedWidth) width = Math.max(1, ctx.width);
      return render(ctx).join('\n');
    },
    onClick: (event) => press(event),
  };
  const tree: NodeSpec = {
    layout: 'rows',
    height: '1fr',
    keepsFocus: true,
    get children(): NodeSpec[] {
      const content = tabs[active]?.content;
      return [head, typeof content === 'function' || content === undefined
        ? { height: '1fr', view: () => pane() }
        : { height: '1fr', children: [content] }];
    },
    onKey: (event) => pages(event),
  };
  if (nested) wired({ spec: head, handleKey: strips });

  const api: Tabs = {
    spec: nested ? tree : flat,

    get value() { return tabs[active]?.id ?? ''; },

    setTabs(next: readonly TabItem[]): void {
      if (!nested && Array.isArray(next) && next.some((tab) => typeof tab?.content === 'object')) {
        throw codedError('ANSIMAX_TABS_TEXT',
          'ANSIMAX_TABS_TEXT: these tabs were created with text only; start with a node, or with no tabs', 'type');
      }
      const was = tabs[active]?.id;
      tabs = Array.isArray(next) ? next.slice() : [];
      const kept = tabs.findIndex((tab) => tab.id === was);
      active = kept >= 0 && selectable(kept) ? kept : firstSelectable();
      const now = tabs[active]?.id;
      if (now !== was && typeof options?.onChange === 'function') options.onChange(now ?? '');
    },

    select(id: string): boolean {
      const index = tabs.findIndex((tab) => tab.id === id);
      if (index < 0 || !selectable(index)) return false;
      const previous = active;
      active = index;
      announce(previous);
      return previous !== active;
    },

    next(): boolean { return step(1); },
    previous(): boolean { return step(-1); },

    handleKey: (event: KeyEvent) => strips(event),

    render,

    reset(): void {
      const previous = active;
      const first = tabs.findIndex((tab) => tab.id === initialId);
      active = first >= 0 ? first : firstSelectable();
      announce(previous);
    },
  };

  return nested ? wired(api) : wired(api, 'tabs', options);
};

/** How a {@link createModal} behaves. @since 1.12.0 */
export interface ModalOptions extends WidgetOptions<boolean> {
  /** Title bar text. */
  title?: string;
  /** The body, built each render. */
  content: () => string;
  /** Inner width. Default `40`. */
  width?: number;
  /** Start open. Default `false`. */
  open?: boolean;
  /**
   * Let Escape close it. Default `true`.
   *
   * Turn it off only for a dialog that must be answered — and then give the
   * answer a key, because a dialog with no way out is one people kill the
   * terminal to escape.
   */
  closeOnEscape?: boolean;
  /** Called when it closes, with how. */
  onClose?: (reason: 'escape' | 'programmatic') => void;
}

/** A dialog that holds focus while it is open. @since 1.12.0 */
export interface Modal extends Widget<boolean> {
  readonly isOpen: boolean;
  open(): void;
  close(reason?: 'escape' | 'programmatic'): void;
  /**
   * Whether focus is trapped right now.
   *
   * An application reads this before moving focus: while it is `true`, Tab
   * must stay inside the modal's subtree. This is a statement the modal
   * makes rather than an effect it causes, because the focus ring belongs to
   * the application and a widget reaching into it is how two widgets end up
   * fighting over it.
   */
  readonly trapsFocus: boolean;
  /** The framed dialog, one string per screen row, or `[]` when closed. */
  render(): string[];
}

/**
 * A modal dialog.
 *
 * @example
 * ```js
 * import { createModal } from 'ansimax';
 *
 * const dialog = createModal({
 *   title: 'Discard changes?',
 *   content: () => 'Unsaved work will be lost.',
 *   width: 30,
 * });
 *
 * dialog.render();        // [] — closed
 * dialog.open();
 * dialog.trapsFocus;      // true
 * ```
 *
 * @since 1.12.0
 */
export const createModal = (options: ModalOptions): Modal => {
  const width = Math.max(3, whole(options?.width, 40));
  const closeOnEscape = options?.closeOnEscape !== false;
  const initial = options?.open === true;
  let open = initial;

  const setOpen = (next: boolean, reason: 'escape' | 'programmatic'): void => {
    if (open === next) return;
    open = next;
    if (typeof options.onChange === 'function') options.onChange(open);
    if (!open && typeof options.onClose === 'function') options.onClose(reason);
  };

  const render = (): string[] => {
    if (!open) return [];
    const inner = width - 2;
    const out: string[] = [];
    const title = typeof options.title === 'string' ? options.title : '';
    out.push(`╭${title === '' ? '─'.repeat(inner) : padBoth(` ${title} `, inner, '─')}╮`);
    const body = String(typeof options.content === 'function' ? options.content() : '');
    for (const line of body.split('\n')) {
      out.push(`│${exactly(line, inner)}│`);
    }
    out.push(`╰${'─'.repeat(inner)}╯`);
    return out;
  };

  const api: Modal = {
    spec: {
      ...(typeof options.id === 'string' ? { id: options.id } : {}),
      // A closed modal draws nothing, and Tab must not stop on nothing.
      get focusable() { return open; },
      get trapsFocus() { return open; },
      view: () => render().join('\n'),
    } satisfies NodeSpec,

    get value() { return open; },
    get isOpen() { return open; },
    get trapsFocus() { return open; },

    open(): void { setOpen(true, 'programmatic'); },
    close(reason: 'escape' | 'programmatic' = 'programmatic'): void { setOpen(false, reason); },

    handleKey(event: KeyEvent): boolean {
      if (!open || event === null || typeof event !== 'object') return false;
      if (closeOnEscape && event.name === 'escape') {
        setOpen(false, 'escape');
        return true;
      }
      // While open, the modal claims every key it is offered. That is what
      // "modal" means: the thing underneath is not reachable, and letting a
      // key fall through to it is the bug this widget exists to prevent.
      return true;
    },

    render,

    reset(): void { setOpen(initial, 'programmatic'); },
  };

  return wired(api, 'modal', options);
};

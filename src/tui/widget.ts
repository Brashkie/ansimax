/**
 * What every widget agrees to.
 *
 * This is written before the gallery grows rather than after, and that order
 * is the point. A widget set assembled first and reconciled later is how you
 * end up with a table whose Enter key selects, an editor whose Enter key
 * inserts a newline, and a list whose Enter key does nothing — each
 * defensible alone, incoherent together. The contract is small on purpose:
 * it fixes the four things that have to agree and leaves everything else to
 * the widget.
 *
 * **1. A widget is a factory that returns state plus a `spec`.** It does not
 * render itself to the terminal and it does not own a frame loop. `spec` is
 * an ordinary {@link NodeSpec}, so a widget drops into a tree beside
 * hand-written nodes and the layout engine cannot tell the difference.
 *
 * **2. Focus is the application's to give.** A widget never takes focus; it
 * is told it has it, through the `focusable` flag the tree already uses.
 * This is why a modal can trap focus without every widget knowing modals
 * exist.
 *
 * **3. Keys bubble unless claimed.** A handler returns `true` only when it
 * genuinely acted. Returning `true` unconditionally is the single most
 * common widget bug: it silently eats the application's quit key, and the
 * symptom shows up nowhere near the cause. A widget claims the keys it
 * documents and lets everything else past.
 *
 * **4. A change is reported once, through `onChange`.** Not through a
 * mutation the caller is expected to notice, and not through a second
 * callback per field. One signal per widget keeps a form's wiring linear.
 *
 * Styling is the fifth thing, and it comes free: a widget's node says its
 * `type` and takes the caller's `classes`, and its view draws the parts that
 * matter — the cursor, a header — through `ctx.paint`. {@link createStyleSheet}
 * then addresses it as `data-table`, `.mine` or `cursor.data-table:focus`, and
 * the widget knows nothing about colours.
 *
 * @module
 * @since 1.12.0
 */

import type { KeyEvent } from '../input/index.js';
import type { NodeSpec } from './component.js';
import { observing, signal, type Signal } from './signal.js';

/**
 * The shape every widget in this library returns.
 *
 * `T` is whatever the widget's value is — the selected row of a table, the
 * text of an editor, the active tab.
 *
 * @since 1.12.0
 */
export interface Widget<T> {
  /** Drop this into a component tree. */
  readonly spec: NodeSpec;
  /** The widget's current value. */
  readonly value: T;
  /**
   * Feed a key directly. The tree does this by itself while the widget has
   * focus; call it to drive the widget from somewhere else. Returns `true`
   * only if the widget acted on it.
   */
  handleKey(event: KeyEvent): boolean;
  /** Put the widget back to the state it was created in. */
  reset(): void;
}

/** Options every widget accepts. @since 1.12.0 */
export interface WidgetOptions<T> {
  /** Called once per change, with the new value. */
  onChange?: (value: T) => void;
  /** The node's `id`, for styling and for `explain`. */
  id?: string;
  /** Extra classes for the stylesheet, beside the widget's own type. */
  classes?: readonly string[];
}

// What is read to draw each widget, and written when it is changed from code.
const beats = new WeakMap<NodeSpec, Signal<number>>();

/** Have whatever shows this node draw again. @internal */
export const wake = (spec: NodeSpec): void => {
  // Not from inside a draw: what is being drawn already has the change, and
  // asking for another from there would never end.
  if (!observing()) beats.get(spec)?.update((n) => n + 1);
};

/** Methods that only look. Anything else a widget has may change it. */
const READS: ReadonlySet<string> = new Set([
  'render', 'renderDropdown', 'sizes', 'active', 'isExpanded', 'expandedIds',
]);

/**
 * Make a widget draw itself again when one of its methods is called.
 *
 * A key or a click redraws the application, so a widget that is only used never
 * needed this. One that is told something does: `clock.set('12:01')` from a
 * timer changed the clock and nobody saw it until the next key was pressed.
 *
 * @internal
 */
export const alive = <W extends { readonly spec: NodeSpec }>(widget: W): W => {
  const { spec } = widget;
  if (!beats.has(spec)) {
    const beat = signal(0);
    beats.set(spec, beat);
    const { view } = spec;
    if (view !== undefined) {
      spec.view = (ctx) => {
        beat.get();
        return view(ctx);
      };
    } else {
      const own = Object.getOwnPropertyDescriptor(spec, 'children');
      Object.defineProperty(spec, 'children', {
        configurable: true,
        enumerable: true,
        get: () => {
          beat.get();
          return own?.get === undefined ? own?.value : own.get.call(spec);
        },
      });
    }
  }
  const methods = widget as unknown as Record<string, unknown>;
  for (const name of Object.keys(widget)) {
    if (READS.has(name) || typeof Object.getOwnPropertyDescriptor(widget, name)?.value !== 'function') continue;
    const method = methods[name] as (...args: unknown[]) => unknown;
    methods[name] = (...args: unknown[]) => {
      const result = method.apply(widget, args);
      wake(spec);
      return result;
    };
  }
  return widget;
};

let unnamed = 0;

/**
 * Connect a widget's `spec` to its `handleKey`, and give it an id if it has
 * none, so putting the spec in a tree is all it takes for it to work.
 *
 * Until 1.14.0 a spec carried no key handler: a checkbox in a tree could be
 * focused and drawn and did nothing when `Space` was pressed, unless the
 * application forwarded each key by hand. The id is there because focus is
 * held by id, and a node without one could never be given it.
 *
 * From 1.14.1 it also draws again when one of its methods is called.
 *
 * @since 1.14.0
 */
export const wired = <W extends { readonly spec: NodeSpec; handleKey(event: KeyEvent): boolean }>(
  widget: W,
  type?: string,
  options?: { classes?: readonly string[] } | null,
): W => {
  const spec = widget.spec;
  if (type !== undefined && spec.type === undefined) spec.type = type;
  if (Array.isArray(options?.classes)) spec.classes = [...(spec.classes ?? []), ...options.classes];
  if (spec.onKey === undefined) spec.onKey = (event) => widget.handleKey(event);
  if (spec.id === undefined) spec.id = `widget-${++unnamed}`;
  return alive(widget);
};

/**
 * Report a change, once, and never for a value that did not change.
 *
 * A widget that fires `onChange` on every keystroke that *might* have changed
 * something makes a form re-validate on arrow keys. Comparing first is one
 * line and it is the difference.
 *
 * @since 1.12.0
 */
export const reportChange = <T>(
  previous: T,
  next: T,
  onChange: ((value: T) => void) | undefined,
): boolean => {
  if (Object.is(previous, next)) return false;
  if (typeof onChange === 'function') onChange(next);
  return true;
};

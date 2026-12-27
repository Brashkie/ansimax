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
 * Styling is the fifth thing, and it comes free: a widget sets `type` and
 * optional `classes` on its nodes, so {@link createStyleSheet} addresses it
 * with `table`, `.selected`, `row:focus` and so on without the widget
 * importing anything about styling.
 *
 * @module
 * @since 1.12.0
 */

import type { KeyEvent } from '../input/index.js';
import type { NodeSpec } from './component.js';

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
 * @since 1.14.0
 */
export const wired = <W extends { readonly spec: NodeSpec; handleKey(event: KeyEvent): boolean }>(
  widget: W,
): W => {
  const spec = widget.spec;
  if (spec.onKey === undefined) spec.onKey = (event) => widget.handleKey(event);
  if (spec.id === undefined) spec.id = `widget-${++unnamed}`;
  return widget;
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

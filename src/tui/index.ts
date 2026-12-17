/**
 * ansimax/tui — the reactive TUI framework, Phase 9's last item.
 *
 * Two layers, and neither of them is large, because the primitives were
 * already here. `signal.ts` is state that knows when it changed. `app.ts` is
 * a loop that redraws when it does, on top of `createScreenBuffer`,
 * `renderFrame`, `panels`, `parseKeys` and `matchKey` — none of which this
 * module reimplements.
 *
 * ```js
 * import { createApp, signal } from 'ansimax';
 *
 * const items = ['build', 'test', 'publish'];
 * const selected = signal(0);
 *
 * const app = createApp({
 *   root: {
 *     layout: 'rows',
 *     gap: 1,
 *     children: [
 *       { view: () => 'Pick a step' },
 *       {
 *         id: 'list',
 *         focusable: true,
 *         view: ({ focused }) => items.map((item, i) =>
 *           `${i === selected.get() ? '▸' : ' '} ${focused ? item : item.toLowerCase()}`),
 *         keys: {
 *           up: () => { selected.update((n) => Math.max(0, n - 1)); return true; },
 *           down: () => { selected.update((n) => Math.min(items.length - 1, n + 1)); return true; },
 *         },
 *       },
 *     ],
 *   },
 *   keys: { q: () => app.stop(items[selected.peek()]) },
 * });
 *
 * console.log(await app.done);   // the chosen step, or undefined on Ctrl+C
 * ```
 *
 * @module
 * @since 1.10.2
 */

export {
  signal, computed, effect, onCleanup, untrack, batch, flushEffects,
} from './signal.js';
export type { Signal, Readable, Dispose, SignalOptions } from './signal.js';

export { layoutTree, nodeAt, walkSpecs } from './component.js';
export type {
  NodeSpec, LaidOutNode, LayoutResult, Rect, ViewContext,
  NodeMouseEvent, EventResult, Layout,
} from './component.js';

export { createApp } from './app.js';
export type { App, AppOptions, AppInput, AppOutput } from './app.js';

export { viewport, scrollbar } from './viewport.js';
export type { Viewport, ViewportRequest, ScrollbarThumb } from './viewport.js';

export { createEventBus, BUS_ABORTED } from './bus.js';
export type { EventBus, EventBusOptions, EventMap } from './bus.js';

export { createInspector } from './inspector.js';
export type {
  Inspector, InspectorOptions, NodeReport, FrameReport, RenderInspectorOptions,
} from './inspector.js';

export { createStyleSheet, applyStyle, INHERITED } from './styles.js';
export type {
  StyleSheet, StyleProps, StyleRules, StyleQuery, ResolvedStyle,
} from './styles.js';

export { createRouter } from './router.js';
export type { Router, RouterOptions, Route, RouteMatch, RouteGuard } from './router.js';

import {
  signal as _signal, computed as _computed, effect as _effect,
  onCleanup as _onCleanup, untrack as _untrack, batch as _batch,
  flushEffects as _flushEffects,
} from './signal.js';
import { layoutTree as _layoutTree, nodeAt as _nodeAt, walkSpecs as _walkSpecs } from './component.js';
import { createApp as _createApp } from './app.js';
import { viewport as _viewport, scrollbar as _scrollbar } from './viewport.js';
import { createEventBus as _createEventBus } from './bus.js';
import { createRouter as _createRouter } from './router.js';
import { createInspector as _createInspector } from './inspector.js';
import { createStyleSheet as _createStyleSheet, applyStyle as _applyStyle } from './styles.js';

// ── v1.12.0 — Phase 15: interaction and widgets ────────────────────────
export { createGestureTracker } from './gestures.js';
export type {
  Gesture, GestureOptions, GesturePhase, GesturePoint, GestureTracker, GestureType,
} from './gestures.js';
export { createScrollable } from './scrollable.js';
export type { Scrollable, ScrollableContent, ScrollableOptions } from './scrollable.js';
export { reportChange } from './widget.js';
export type { Widget, WidgetOptions } from './widget.js';
export { createDataTable } from './widgets/table.js';
export type {
  DataTable, DataTableOptions, SortDirection, TableColumn, TableSelection,
} from './widgets/table.js';
export { createTextArea } from './widgets/textarea.js';
export type { TextArea, TextAreaOptions } from './widgets/textarea.js';
export { createModal, createTabs } from './widgets/tabs.js';
export type { Modal, ModalOptions, TabItem, Tabs, TabsOptions } from './widgets/tabs.js';
export { createCommandPalette } from './widgets/palette.js';
export type {
  Command, CommandPalette, CommandPaletteOptions, PaletteMatch,
} from './widgets/palette.js';

// ── v1.12.1 — the tree, and the input layer the widgets sit on ─────────
export { createTree } from './widgets/tree.js';
export type { Tree, TreeItem, TreeOptions, TreeSelection } from './widgets/tree.js';
export type { MouseMode } from './app.js';
export type { NodeGestureEvent } from './component.js';

import { createGestureTracker as _gestures } from './gestures.js';
import { createScrollable as _scrollable } from './scrollable.js';
import { createDataTable as _dataTable } from './widgets/table.js';
import { createTextArea as _textArea } from './widgets/textarea.js';
import { createModal as _modal, createTabs as _tabs } from './widgets/tabs.js';
import { createCommandPalette as _palette } from './widgets/palette.js';
import { createTree as _tree } from './widgets/tree.js';

/** Namespace form, for the default export. */
export const tui = {
  app: _createApp,
  signal: _signal,
  computed: _computed,
  effect: _effect,
  onCleanup: _onCleanup,
  untrack: _untrack,
  batch: _batch,
  flush: _flushEffects,
  layout: _layoutTree,
  nodeAt: _nodeAt,
  walk: _walkSpecs,
  viewport: _viewport,
  scrollbar: _scrollbar,
  bus: _createEventBus,
  router: _createRouter,
  // v1.11.0 — Phase 14 closed
  inspector: _createInspector,
  styles: _createStyleSheet,
  applyStyle: _applyStyle,
  // v1.12.0 — Phase 15 closed
  gestures: _gestures,
  scrollable: _scrollable,
  table: _dataTable,
  textarea: _textArea,
  tabs: _tabs,
  modal: _modal,
  palette: _palette,
  // v1.12.1
  tree: _tree,
};

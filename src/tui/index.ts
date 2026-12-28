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

// ── v1.13.0 — Phase 17: the rest of the gallery ───────────────────────
export { createLogView } from './widgets/log.js';
export type { LogView, LogViewOptions } from './widgets/log.js';
export { createSplit } from './widgets/split.js';
export type { Split, SplitOptions, SplitSizes } from './widgets/split.js';
export { createStatusBar, createToasts } from './widgets/chrome.js';
export type {
  StatusBar, StatusBarOptions, Toast, ToastKind, Toasts, ToastsOptions,
} from './widgets/chrome.js';
export { createMenu, createMenuBar } from './widgets/menu.js';
export type { Menu, MenuBar, MenuBarSpec, MenuEntry, MenuSpec } from './widgets/menu.js';

// ── v1.13.0 — Phase 17: controls and forms ────────────────────────────
export { createButton, createInput, createMaskedInput } from './widgets/inputs.js';
export type {
  Button,
  ButtonOptions,
  ButtonVariant,
  Input,
  InputOptions,
  MaskedInput,
  MaskedInputOptions,
} from './widgets/inputs.js';
export { createCheckbox, createSwitch, createRadioGroup, createSlider } from './widgets/controls.js';
export type {
  Checkbox, CheckboxOptions, Switch, SwitchOptions,
  RadioGroup, RadioGroupOptions, RadioOption, Slider, SliderOptions,
} from './widgets/controls.js';
export { createForm, validators } from './form.js';
export type { Form, FieldSpec, FormOptions, FieldError, FieldCheck } from './form.js';

// ── v1.13.0 — Phase 17: boxes before content ──────────────────────────
export {
  solveLayout, drawChrome, fitToBox, usesSizing, edgesOf, borderStyleOf,
  fixedOf, fractionOf,
} from './layout.js';
export type {
  Box, Edges, LayoutNodeInput, Overflow, Padding, SizingSpec, Size, SolvedBox,
} from './layout.js';

// ── v1.12.1 — the tree, and the input layer the widgets sit on ─────────
export { createTree } from './widgets/tree.js';
export type { Tree, TreeItem, TreeOptions, TreeSelection } from './widgets/tree.js';
export type { MouseMode } from './app.js';
export type { NodeGestureEvent } from './component.js';

// ── v1.14.0 — the rest of the gallery, two-axis layout, and a test driver ──
export {
  createOptionList, createSelect, createSelectionList,
} from './widgets/lists.js';
export type {
  ListEntry, ListOption, OptionList, OptionListOptions, Select, SelectOptions, SelectionList, SelectionListOptions,
} from './widgets/lists.js';
export {
  bigDigits, createCollapsible, createDigits, createKeyHints, createLink, createLiveSparkline, createMarkdownView, createProgressBar, createRule, createScrollView, createSwitcher,
} from './widgets/display.js';
export type {
  Collapsible, CollapsibleOptions, Digits, KeyHint, Link, LinkOptions, LiveSparkline, LiveSparklineOptions, MarkdownHeading, MarkdownLink, MarkdownView, MarkdownViewOptions, ProgressBar, ProgressBarSpec, RuleOptions, ScrollView, ScrollViewOptions, Switcher,
} from './widgets/display.js';
export { wired } from './widget.js';
export type { GridCell, GridSpec } from './grid.js';
export type { FloatSpec } from './layout.js';
export { createPilot } from './pilot.js';
export type { Pilot, PilotOptions, PilotTarget } from './pilot.js';

import {
  createOptionList as _createOptionList,
  createSelect as _createSelect,
  createSelectionList as _createSelectionList,
} from './widgets/lists.js';
import {
  bigDigits as _bigDigits,
  createCollapsible as _createCollapsible,
  createDigits as _createDigits,
  createKeyHints as _createKeyHints,
  createLink as _createLink,
  createLiveSparkline as _createLiveSparkline,
  createMarkdownView as _createMarkdownView,
  createProgressBar as _createProgressBar,
  createRule as _createRule,
  createScrollView as _createScrollView,
  createSwitcher as _createSwitcher,
} from './widgets/display.js';
import { createPilot as _createPilot } from './pilot.js';
import { createGestureTracker as _gestures } from './gestures.js';
import { createScrollable as _scrollable } from './scrollable.js';
import { createDataTable as _dataTable } from './widgets/table.js';
import { createTextArea as _textArea } from './widgets/textarea.js';
import { createModal as _modal, createTabs as _tabs } from './widgets/tabs.js';
import { createCommandPalette as _palette } from './widgets/palette.js';
import { createTree as _tree } from './widgets/tree.js';
import {
  createCheckbox as _checkbox, createRadioGroup as _radioGroup,
  createSlider as _slider, createSwitch as _switch,
} from './widgets/controls.js';
import { createForm as _form, validators as _validators } from './form.js';
import { createLogView as _logView } from './widgets/log.js';
import { createSplit as _split } from './widgets/split.js';
import { createStatusBar as _statusBar, createToasts as _toasts } from './widgets/chrome.js';
import { createMenu as _menu, createMenuBar as _menuBar } from './widgets/menu.js';
import {
  createButton as _button, createInput as _input,
  createMaskedInput as _maskedInput,
} from './widgets/inputs.js';
import {
  borderStyleOf as _borderStyleOf, drawChrome as _drawChrome, edgesOf as _edgesOf,
  fitToBox as _fitToBox, fixedOf as _fixedOf, fractionOf as _fractionOf,
  solveLayout as _solveLayout, usesSizing as _usesSizing,
} from './layout.js';

// ── v1.14.1 — styles wired in, and the last of the gallery ─────────────
export { themeRules, themeStyles } from './theme-styles.js';
export type { LayoutExtras } from './component.js';
export {
  createDiffView, createDirectoryTree, createHexView, createJsonView,
} from './widgets/explore.js';
export type {
  DiffView, DiffViewOptions, DirectoryTree, DirectoryTreeOptions,
  HexView, HexViewOptions, JsonView, JsonViewOptions,
} from './widgets/explore.js';
export {
  createCalendar, createListView, createPlaceholder, createSpinner, createTitleBar,
} from './widgets/extras.js';
export type {
  Calendar, CalendarOptions, ListViewItem, ListView, ListViewOptions, SpinnerOptions,
} from './widgets/extras.js';

import { themeRules as _themeRules, themeStyles as _themeStyles } from './theme-styles.js';
import {
  createDiffView as _diffView, createDirectoryTree as _directoryTree,
  createHexView as _hexView, createJsonView as _jsonView,
} from './widgets/explore.js';
import {
  createCalendar as _calendar, createListView as _listView, createPlaceholder as _placeholder,
  createSpinner as _spinner, createTitleBar as _titleBar,
} from './widgets/extras.js';

// ── v1.15.0 — documents that link to each other ─────────────────────────
export { createMarkdownViewer } from './widgets/document.js';
export type { MarkdownViewer, MarkdownViewerOptions } from './widgets/document.js';

export { createStage } from './widgets/stage.js';
export type { Pixels, PixelStage, StageOptions } from './widgets/stage.js';

// ── v1.15.1 — pictures, letters and people that move, and two boards ────
export { createBanner, createDialogue, createImage } from './widgets/motion.js';
export type {
  BannerEffect, BannerWidget, BannerWidgetOptions, Dialogue, DialogueChoice, DialogueLine, DialogueOptions,
  ImageFrame, ImageSource, ImageWidget, ImageWidgetOptions,
} from './widgets/motion.js';
export { createActivity, createKanban } from './widgets/boards.js';
export type {
  Activity, ActivityOptions, Kanban, KanbanCard, KanbanColumn, KanbanMove, KanbanOptions,
} from './widgets/boards.js';
export type { MosaicMode } from '../images/mosaic.js';

import { createActivity as _activity, createKanban as _kanban } from './widgets/boards.js';
import { createBanner as _banner, createDialogue as _dialogue, createImage as _image } from './widgets/motion.js';
import { createMarkdownViewer as _markdownViewer } from './widgets/document.js';
import { createStage as _stage } from './widgets/stage.js';

/** Namespace form, for the default export. */
export const tui = {
  app: _createApp,
  image: _image,
  banner: _banner,
  dialogue: _dialogue,
  kanban: _kanban,
  activity: _activity,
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
  // v1.13.0 — Phase 17
  logView: _logView,
  split: _split,
  statusBar: _statusBar,
  toasts: _toasts,
  menu: _menu,
  menuBar: _menuBar,
  button: _button,
  checkbox: _checkbox,
  switch: _switch,
  radioGroup: _radioGroup,
  input: _input,
  maskedInput: _maskedInput,
  slider: _slider,
  form: _form,
  validators: _validators,
  solveLayout: _solveLayout,
  drawChrome: _drawChrome,
  fitToBox: _fitToBox,
  usesSizing: _usesSizing,
  edgesOf: _edgesOf,
  borderStyleOf: _borderStyleOf,
  fixedOf: _fixedOf,
  fractionOf: _fractionOf,
  // v1.14.0
  optionList: _createOptionList,
  select: _createSelect,
  selectionList: _createSelectionList,
  bigDigits: _bigDigits,
  collapsible: _createCollapsible,
  digits: _createDigits,
  keyHints: _createKeyHints,
  link: _createLink,
  liveSparkline: _createLiveSparkline,
  markdownView: _createMarkdownView,
  progressBar: _createProgressBar,
  rule: _createRule,
  scrollView: _createScrollView,
  switcher: _createSwitcher,
  pilot: _createPilot,
  // v1.14.1
  themeRules: _themeRules,
  themeStyles: _themeStyles,
  diffView: _diffView,
  directoryTree: _directoryTree,
  hexView: _hexView,
  jsonView: _jsonView,
  calendar: _calendar,
  listView: _listView,
  placeholder: _placeholder,
  spinner: _spinner,
  titleBar: _titleBar,
  // v1.15.0
  markdownViewer: _markdownViewer,
  stage: _stage,
};

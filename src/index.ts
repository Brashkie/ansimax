// ─────────────────────────────────────────────
//  ANSIMAX  v1.1.2
//  The ultimate CLI rendering library for Node.js
//
//  Re-exports the public API of every module:
//    - Named exports for individual functions/classes/types
//    - Default export `ansimax` aggregating module namespaces
//
//  All types are re-exported with their canonical names. Some legacy
//  aliases (e.g. `stripAnsiColors`, `stripAnsiCodes`) point to the same
//  underlying `stripAnsi` function and are kept for backwards-compat;
//  prefer `stripAnsi` (imported from `'ansimax'`) in new code.
// ─────────────────────────────────────────────

// ── Core modules ──
export {
  color, gradient, rainbow, presets as colorPresets, presetNames,
  // v1.2.4 — also expose as `presets` (canonical, matches the docs)
  presets,
  compose, chain, colorLevel,
  setNoColor, isNoColor, resetNoColor,
  registerPreset, listPresets, clearColorCache,
  // v1.6.1 — preset utilities
  presetStops, hasPreset,
  // v1.6.3 — sampled gradient palette
  gradientScale,
  stripAnsi as stripAnsiColors,
  // v1.2.0 — Phase 2 completion
  animateGradient,
  // v1.2.3 — gradient factory
  createGradient,
  // v1.2.4 — gradient utilities
  reverseGradient,
  // v1.4.13 — Phase 2 improvements
  mirrorStops,
} from './colors/index.js';
export type {
  ColorFn, PresetName, ColorChain, GradientOptions,
  // v1.2.0 — Phase 2 completion
  EasingName, EasingFn, AnimateGradientOptions, AnimateGradientController,
  // v1.2.4 — gradient utilities
  ReusableGradient,
} from './colors/index.js';

export { animate, canAnimate, resetCursorRefCount } from './animations/index.js';
export type {
  TypewriterOptions, FadeOptions, SlideOptions,
  PulseOptions, WaveOptions, GlitchOptions, RevealOptions,
  ParallelStep, ParallelOptions, AnimationHooks,
} from './animations/index.js';

export {
  ascii, registerFont, listFonts, hasFont, clearRenderCache, getRenderCacheSize,
  // v1.2.5 — Phase 3 closure
  fromImage, figletText, parseFiglet, ASCII_RAMPS,
  // v1.6.2 — dithering algorithm names
  DITHER_ALGORITHMS,
  // v1.7.4 — perceptual color dithering (Phase 12)
  ditherColor,
  // v1.10.0 — adaptive palette by median cut in Oklab (Phase 12)
  medianCutPalette,
  // v1.4.8 — auto-layout tables
  table as asciiTable,
  // v1.4.13 — ASCII ramp registry
  registerAsciiRamp, unregisterAsciiRamp, listAsciiRamps, hasAsciiRamp, clearAsciiRamps,
} from './ascii/index.js';
export type {
  BoxStyle, BoxOptions, BannerOptions, DividerOptions, LogoOptions,
  Glyph, FontMap, FontName, RegisterFontOptions, StreamOptions, Dimensions,
  // v1.2.5 — Phase 3 closure
  AsciiRamp, FromImageOptions, FigletFont, FigletOptions,
  // v1.7.4 — perceptual color dithering
  DitherColorOptions,
  // v1.10.0 — adaptive palette
  MedianCutOptions,
  // v1.4.8 — auto-layout tables (aliased to avoid clash with components.table)
  TableOptions as AsciiTableOptions,
  TableAlign as AsciiTableAlign,
  TableBorderStyle as AsciiTableBorderStyle,
} from './ascii/index.js';

export { loader, resetLoaderCursorCount } from './loaders/index.js';
// v1.7.0 — Phase 5: managed alternate screen (TUI foundation)
export { createScreen, SCREEN_SEQUENCES } from './screen/index.js';
export type { Screen, ScreenOptions } from './screen/index.js';
// v1.6.6 — Phase 10: inline mini-charts
export { sparkline, bar, histogram } from './charts/index.js';
// v1.7.1 — Phase 10: Braille line chart
export { lineChart } from './charts/index.js';
// v1.10.0 — Phase 10 chart types
export {
  barChart, areaChart, heatmap, pieChart, scatterPlot,
  boxPlot, boxStats, candlestick, createStreamChart, composePlots,
} from './charts/index.js';
export type {
  ChartColorFn, ChartSeries, BarChartOptions, AreaChartOptions, HeatmapOptions,
  PieSlice, PieChartOptions, ScatterPoint, ScatterOptions,
  BoxPlotOptions, BoxStats, Candle, CandlestickOptions,
  StreamChartOptions, StreamChart, PlotPanel, ComposePlotsOptions,
} from './charts/index.js';
export type {
  SparklineOptions, BarOptions, HistogramRow, HistogramOptions,
  LineChartSeries, LineChartOptions,
} from './charts/index.js';
// v1.10.4 — Phase 10: axis labelling (extended Wilkinson)
export { axisTicks, formatTick, withAxes } from './charts/index.js';
export type {
  TickScale, AxisTicksOptions, AxisChars, AxisOptions, AxisFrame,
} from './charts/index.js';
// v1.7.2 — Phase 11: fuzzy matching & ranking (Myers bit-parallel)
export {
  fuzzyDistance, fuzzyMatch, fuzzyScore, fuzzySearch,
  // v1.11.0 — ranking by alignment, so an abbreviation beats a coincidence
  alignScore, alignPositions,
  // v1.11.2 — the weights themselves, to read or to spread from
  ALIGN_DEFAULTS,
} from './fuzzy/index.js';
export type {
  AlignWeights, AlignResult,
  FuzzyOptions, FuzzyResult, FuzzySearchOptions,
} from './fuzzy/index.js';
export type {
  SpinnerType, SpinOptions, ProgressOptions, ProgressAnimateOptions,
  Task, TaskResult, TasksOptions,
  DotsOptions, CustomOptions, CountdownOptions,
  MultiLoader, MultiLoaderItem,
  StopFn,
} from './loaders/index.js';
export { SPINNERS } from './loaders/index.js';
// v1.6.0 — Phase 7 meters
export {
  createETA, createThroughput, createLiveRegion,
  formatBytes, formatCount, formatDuration,
  formatPercent, formatRate,
  // v1.6.1 — Phase 7 progress groups
  createProgressGroup,
  // v1.6.4 — elapsed-time timer
  createTimer, createCounter, createStopwatch,
} from './loaders/index.js';
export type {
  ETA, ETAOptions, Throughput, ThroughputOptions,
  LiveRegion, LiveRegionOptions,
  // v1.6.1
  ProgressGroup, ProgressGroupOptions, ProgressGroupItemOptions,
  Timer, Counter, CounterOptions, Stopwatch, Lap,
} from './loaders/index.js';

export { frames, resetFramesCursorCount } from './frames/index.js';
export type {
  PlayOptions, PlayController, LiveOptions, LiveController, FrameCallback,
  LoadingBarOptions, BallOptions, BreatheOptions, TypeDeleteOptions,
} from './frames/index.js';

export { components, box, MENU_CANCELLED } from './components/index.js';
export type {
  TableOptions, TableBorderStyle,
  BadgeOptions, ProgressBarOptions,
  StatusType, StatusOptions,
  SectionOptions, ColumnsOptions,
  TimelineEvent, TimelineOptions,
  MenuOptions, MenuResult, MenuInput, MenuOutput,
} from './components/index.js';

export {
  trees, tree, renderTree, renderTreeStream, measureTree, walkTree,
  findInTree, countNodes, mapTree, filterTree,
} from './trees/index.js';
export type {
  TreeStyle, TreeData, TreeNode, RenderOptions as TreeRenderOptions,
  TreeDimensions, WalkVisitor,
} from './trees/index.js';

export { themes, createTheme, clearThemeColorCache } from './themes/index.js';
export type { Theme, ThemeInstance, ThemeStyleName, ThemeChangeListener, BannerOpts as ThemeBannerOpts } from './themes/index.js';

export { images, createCanvas, renderPixelArt, gradientRect, SPRITES, clearAnsiCache, flipHorizontal, flipVertical, rotate90 } from './images/index.js';
// v1.6.7 — universal auto-render (half-block / ASCII by capability)
export { renderImageAuto } from './images/index.js';
export type { RenderMethod, RenderImageAutoOptions, RenderImageAutoResult } from './images/index.js';
// v1.7.5 — Phase 12: Reed-Solomon error correction over GF(2^8)
export { reedSolomonEncode, rsGeneratorPoly, gfMul, gfPow } from './ecc/index.js';
// v1.10.0 — Phase 12: QR symbols on top of the Reed-Solomon layer
export { encodeQR, renderQR, qrCapacity } from './qr/index.js';
export type { QRCode, QROptions, QRRenderOptions, QRErrorLevel, QRMode } from './qr/index.js';
// v1.10.0 — Phase 12: DEFLATE / zlib and the two checksums, from scratch
export { deflate, deflateRaw, inflate, inflateRaw, crc32, adler32 } from './deflate/index.js';
export type { DeflateOptions, InflateOptions } from './deflate/index.js';
// v1.10.0 — Phase 12: PNG, decoded to a pixel grid and encoded back
export { decodePNG, encodePNG } from './images/png.js';
export type { PNGImage, DecodePNGOptions, EncodePNGOptions } from './images/png.js';
// v1.10.0 — Phase 12: vendor inline-image protocols (opt-in, never default)
export { encodeKittyImage, encodeITerm2Image, base64Encode } from './images/protocols.js';
export type { KittyImageOptions, ITerm2ImageOptions } from './images/protocols.js';
// v1.10.0 — Phase 11: interactive prompts
export {
  PROMPT_CANCELLED, PROMPT_BACK, wasCancelled, wasBack, runSession,
  textPrompt, passwordPrompt, numberPrompt, passwordStrength, confirmPrompt,
  datePrompt, formatISODate, formatTime, filePrompt, formPrompt, wizardPrompt,
} from './prompts/index.js';
export type {
  PromptInput, PromptOutput, PromptBaseOptions, SessionSpec, Validator,
  TextPromptOptions, PasswordPromptOptions, NumberPromptOptions, PasswordStrength,
  ConfirmPromptOptions, DatePromptOptions, FilePromptOptions, FileEntry, ReadDir,
  FormPromptOptions, WizardPromptOptions, FormField, FormFieldSpec,
  FormAnswers, FieldValue, WizardStep,
} from './prompts/index.js';
// v1.10.2 — Phase 9: the reactive TUI framework
// v1.15.1 — pictures, letters and people that move, and two boards
export { createActivity, createBanner, createDialogue, createImage, createKanban } from './tui/index.js';
export type {
  Activity, ActivityOptions, Kanban, KanbanCard, KanbanColumn, KanbanMove, KanbanOptions,
  BannerEffect, BannerWidget, BannerWidgetOptions, Dialogue, DialogueChoice, DialogueLine, DialogueOptions,
  ImageFrame, ImageSource, ImageWidget, ImageWidgetOptions, MosaicMode,
} from './tui/index.js';
export { decodeGIF } from './images/gif.js';
export type { DecodeGIFOptions, GIFFrame, GIFImage } from './images/gif.js';
// v1.15.0 — documents that link to each other, and rows that stand alone
export { createMarkdownViewer, createStage } from './tui/index.js';
export type {
  MarkdownLink, MarkdownViewer, MarkdownViewerOptions, Pixels, PixelStage, StageOptions,
} from './tui/index.js';
export { splitStyles } from './utils/helpers.js';

// v1.14.1 — themes for the TUI, the last widgets, and frames as pictures
export {
  createCalendar, createDiffView, createDirectoryTree, createHexView, createJsonView,
  createListView, createPlaceholder, createSpinner, createTitleBar, themeRules, themeStyles,
} from './tui/index.js';
export type {
  Calendar, CalendarOptions, DiffView, DiffViewOptions, DirectoryTree, DirectoryTreeOptions,
  HexView, HexViewOptions, JsonView, JsonViewOptions, ListViewItem, ListView, ListViewOptions,
  LayoutExtras, SpinnerOptions as TuiSpinnerOptions,
} from './tui/index.js';
export { frameToSvg } from './buffer/index.js';
export type { SvgOptions } from './buffer/index.js';
export { diffText } from './diff/lines.js';
export type { DiffLine } from './diff/lines.js';
export { createLexer, tokenColor } from './markdown/index.js';
export type { Lexer, LineSpan } from './markdown/index.js';

// v1.14.0 — the rest of the gallery, grids and floats, and a test driver
export {
  bigDigits,
  createCollapsible,
  createDigits,
  createKeyHints,
  createLink,
  createLiveSparkline,
  createMarkdownView,
  createOptionList,
  createPilot,
  createProgressBar,
  createRule,
  createScrollView,
  createSelect,
  createSelectionList,
  createSwitcher,
  wired,
} from './tui/index.js';
export type {
  Collapsible,
  CollapsibleOptions,
  Digits,
  FloatSpec,
  GridCell,
  GridSpec,
  KeyHint,
  Link,
  LinkOptions,
  ListEntry,
  ListOption,
  LiveSparkline,
  LiveSparklineOptions,
  MarkdownHeading,
  MarkdownView,
  MarkdownViewOptions,
  OptionList,
  OptionListOptions,
  Pilot,
  PilotOptions,
  PilotTarget,
  ProgressBar,
  ProgressBarSpec,
  RuleOptions,
  ScrollView,
  ScrollViewOptions,
  Select,
  SelectOptions,
  SelectionList,
  SelectionListOptions,
  Switcher,
} from './tui/index.js';

export {
  signal, computed, effect, onCleanup, untrack, batch, flushEffects,
  layoutTree, nodeAt, walkSpecs, createApp,
  // v1.10.3 — windowing, so a long list costs its window and not its length
  viewport, scrollbar,
  // v1.10.4 — Phase 14: the event bus and the router
  createEventBus, BUS_ABORTED, createRouter,
  // v1.11.0 — Phase 14 closed: devtools and scoped styling
  createInspector, createStyleSheet, applyStyle, INHERITED,
  // v1.12.0 — Phase 15: interaction and the widget gallery
  createGestureTracker, createScrollable, reportChange,
  createDataTable, createTextArea, createTabs, createModal, createCommandPalette,
  // v1.12.1 — the tree
  createTree,
  // v1.13.0 — Phase 17: boxes before content
  solveLayout, drawChrome, fitToBox, usesSizing, edgesOf, borderStyleOf,
  fixedOf, fractionOf,
  // v1.13.0 — Phase 17: controls and forms
  createCheckbox, createSwitch, createRadioGroup, createSlider, createForm, validators,
  // v1.13.0 — Phase 17: the rest of the gallery
  createLogView, createSplit, createStatusBar, createToasts, createMenu, createMenuBar,
  // v1.14.0 — the text-entry family
  createButton, createInput, createMaskedInput,
} from './tui/index.js';
export type {
  Signal, Readable, Dispose, SignalOptions,
  NodeSpec, LaidOutNode, LayoutResult, Rect, ViewContext,
  NodeMouseEvent, NodeGestureEvent, EventResult, Layout,
  App, AppOptions, AppInput, AppOutput,
  Viewport, ViewportRequest, ScrollbarThumb,
  EventBus, EventBusOptions, EventMap,
  Router, RouterOptions, Route, RouteMatch, RouteGuard,
  Inspector, InspectorOptions, NodeReport, FrameReport, RenderInspectorOptions,
  StyleSheet, StyleProps, StyleRules, StyleQuery, ResolvedStyle,
  // v1.12.0 — Phase 15
  Gesture, GestureOptions, GesturePhase, GesturePoint, GestureTracker, GestureType,
  Scrollable, ScrollableContent, ScrollableOptions, MouseMode,
  Widget, WidgetOptions,
  DataTable, DataTableOptions, SortDirection, TableColumn, TableSelection,
  TextArea, TextAreaOptions,
  Tabs, TabsOptions, TabItem, Modal, ModalOptions,
  Command, CommandPalette, CommandPaletteOptions, PaletteMatch,
  // v1.12.1
  Tree, TreeItem, TreeOptions, TreeSelection,
  // v1.13.0
  Box, Edges, Overflow, Padding, Size, SizingSpec, SolvedBox,
  Checkbox, CheckboxOptions, Switch, SwitchOptions,
  RadioGroup, RadioGroupOptions, RadioOption, Slider, SliderOptions,
  Form, FieldSpec, FormOptions, FieldError, FieldCheck,
  LogView, LogViewOptions, Split, SplitOptions, SplitSizes,
  StatusBar, StatusBarOptions, Toast, ToastKind, Toasts, ToastsOptions,
  Menu, MenuBar, MenuBarSpec, MenuEntry, MenuSpec,
  // v1.14.0
  Button, ButtonOptions, ButtonVariant,
  Input, InputOptions, MaskedInput, MaskedInputOptions,
} from './tui/index.js';
// v1.10.3 — Phase 14: constraint-based layout
export {
  variable, constrain, Relation, Strength, strength,
  createSolver, UnsatisfiableError, SolverError, solveSizes,
  // `sum` is already taken by the math toolkit, which adds numbers; these add
  // linear expressions, which is a different thing wearing the same word.
  sum as exprSum, times as exprTimes, minus as exprMinus,
} from './solver/index.js';
export type {
  Variable, Expression, Term, Constraint, Solver,
  SizeItem, SizeRequest, SizeResult,
} from './solver/index.js';
// v1.10.3 — Phase 13: what a package may contribute
export {
  createRegistry, LOCAL_SCOPE, applyPlugin,
  fonts, animations, themes as pluginThemes,
  registerCapabilityProvider, capabilityProviders, clearCapabilityProviders,
  resolveCapabilities, withCapabilities,
  streamRenderer, stringRenderer,
} from './plugins/index.js';
// v1.11.0 — Phase 13 closed: plugin discovery
export { discoverPlugins, loadPlugin, PLUGIN_KEYWORD } from './plugins/index.js';
export type {
  Discovery, PluginManifest, PluginProblem, DiscoverOptions,
  ListDir, ReadText, LoadModule,
} from './plugins/index.js';
export type {
  Registry, RegistryEntry, RegistryOptions, RegisterOptions,
  Plugin, InstalledPlugin, FontContribution, AnimationContribution,
  CapabilityProvider, Renderer, WritableLike,
  StreamRendererOptions, StringRenderer, StringRendererOptions,
} from './plugins/index.js';
// v1.10.0 — Phase 12: baseline JPEG decoding
export { decodeJPEG } from './images/jpeg.js';
export type { JPEGImage, DecodeJPEGOptions } from './images/jpeg.js';
// v1.10.0 — Phase 12: Sixel, the open inline-image format
export { encodeSixel, encodeSixelDetailed } from './sixel/index.js';
export type { SixelOptions, SixelResult } from './sixel/index.js';
// v1.10.0 — Phase 12: linear symbols (Code 128, EAN-13)
export {
  encodeBarcode, encodeCode128, encodeEAN13, renderBarcode, ean13CheckDigit,
  FNC1, FNC2, FNC3, FNC4,
} from './barcode/index.js';
export type {
  Barcode, BarcodeFormat, Code128Options, EncodeBarcodeOptions, RenderBarcodeOptions,
} from './barcode/index.js';
// v1.7.6 — Phase 13: dependency ordering (topological sort)
export { topoSort, tryTopoSort, CycleError } from './dag/index.js';
export type { DagEdge } from './dag/index.js';
// v1.7.7 — Phase 9: intra-row damage diff (ANSI byte-cost model)
export { diffRow, diffRowCost } from './diff/index.js';
export type { RowEdit, DiffRowOptions } from './diff/index.js';
// v1.8.0 — Phase 9: virtual screen buffer + minimal-ANSI frame diff
export { renderFrame, renderFrameCost, createScreenBuffer } from './buffer/index.js';
export { createFrameRenderer } from './buffer/index.js';
export type { FrameRenderer, FrameRendererOptions } from './buffer/index.js';
export type { RenderFrameOptions, ScreenBuffer } from './buffer/index.js';
// v1.8.1 — Phase 9: z-index layer compositing
export { compositeLayers } from './buffer/index.js';
export type { Layer, CompositeOptions } from './buffer/index.js';
// v1.10.4 — Phase 9: hardware scroll detection
export { scrollPlan, applyScroll, scrollEscape } from './buffer/index.js';
export type { ScrollPlan, ScrollPlanOptions } from './buffer/index.js';
// v1.12.0 — Phase 15: a selected region of the screen, as a value
export {
  applySelection, clipboardEscape, isSelectionEmpty, normalizeSelection,
  selectionSpans, selectionText,
} from './buffer/index.js';
export type {
  ApplySelectionOptions, Selection, SelectionMode, SelectionPoint, SelectionSpan,
} from './buffer/index.js';
// v1.9.0 — Phase 9: keyboard & mouse input parsing
export { parseKey, parseMouse } from './input/index.js';
export type { KeyEvent, MouseEvent, MouseButton, MouseAction } from './input/index.js';
export type { KeyKind } from './input/index.js';
// v1.9.1 — Phase 9: keybinding matcher
export { matchKey } from './input/index.js';
// v1.9.3 — Phase 9: chunk splitting + keymap dispatcher
export { splitSequences, parseKeys, createKeymap } from './input/index.js';
export type { KeyHandler, Keymap } from './input/index.js';

// v1.12.1 — stateful reading: chunk boundaries, bracketed paste, focus reports
export { createInputReader } from './input/index.js';
export type { InputEvent, InputReader, InputReaderOptions } from './input/index.js';
// v1.8.0 — Phase 13: ordered plugin pipeline
export { createPipeline } from './pipeline/index.js';
export type { Stage, Pipeline } from './pipeline/index.js';
export type { Canvas, CanvasRenderOptions, RenderOptions, GradientRectOptions, RGBA, Pixel, PixelGrid } from './images/index.js';

// v1.3.0 — Phase 4 progress: Panels (split layouts) + JSON pretty-print
// v1.3.1 — panels.center + panels.frame, json sortKeys + inline arrays
// v1.3.3 — panels.grid + ascii.box title/titleAlign + ascii.divider align
// v1.4.4 — panels.gridAreas + AreaRect
export { panels, vsplit, hsplit, center as centerBlock, frame, grid, gridAreas, flex, wrap } from './panels/index.js';
export type { Alignment, VsplitOptions, HsplitOptions, CenterOptions, FrameOptions, GridOptions, GridAreasOptions, AreaRect, FlexOptions, FlexJustify, WrapOptions } from './panels/index.js';

export { json, pretty as jsonPretty } from './json/index.js';
export type { PrettyOptions as JsonPrettyOptions } from './json/index.js';

// v1.4.12 — Logging integration
export {
  createLogger, prettyTransport, jsonTransport,
  asConsole, pinoShim, winstonTransport, LEVEL_WEIGHT,
} from './logger/index.js';
export type {
  LogLevel, EmitLevel, LogRecord, Transport, Logger, LoggerOptions,
} from './logger/index.js';

// v1.4.0 — Phase 4 closure: Markdown rendering
export { markdown, render as renderMarkdown, parseBlocks as parseMarkdownBlocks, parseInline as parseMarkdownInline } from './markdown/index.js';
export type { MarkdownOptions, MarkdownTheme, ListItem } from './markdown/index.js';
// v1.4.11 — markdown theme registry + footnotes
export {
  registerMarkdownTheme, unregisterMarkdownTheme, listMarkdownThemes,
  hasMarkdownTheme, clearMarkdownThemes, collectFootnotes,
} from './markdown/index.js';
export type { MarkdownPalette, FootnoteState } from './markdown/index.js';
// v1.4.5 — syntax highlighting
export { highlight as highlightCode, tokenize as tokenizeCode, isHighlightSupported } from './markdown/index.js';
export type { TokenKind, Token } from './markdown/index.js';

export {
  configure, getConfig, getSpeedMultiplier, resetConfig,
  onConfigChange, onConfigKeyChange, getConfigValue,
  pauseListeners, resumeListeners, withConfig,
  DEFAULTS as CONFIG_DEFAULTS,
  // v1.3.4 — DX shortcuts
  setConfigValue, subscribeConfig,
} from './configure.js';
export type {
  AnsimaxConfig, ColorMode, AnimationSpeed, ConfigChangeListener,
  ConfigKey, ConfigKeyListener, ConfigureOptions,
} from './configure.js';

// ── Utils (public) ──
export {
  sleep, sleepFrame, FRAME_MS,
  write, writeAsync, writeln, writeErr, writelnErr,
  cursor, screen, hideCursor, showCursor,
  getTerminalWidth, getTerminalHeight,
  DEFAULT_TERM_COLS, DEFAULT_TERM_ROWS,
  supportsColor, supportsColorLevel, resetColorSupportCache,
  stripAnsi as stripAnsiCodes,
  fgRgb, bgRgb, fg256, bg256, sgr, reset,
  ESC, CSI, OSC, ST, BEL, FG, BG, STYLE,
  createOutputBuffer,
  // OSC primitives
  setTitle, link, bell,
  // v1.3.4
  hyperlink, clearLine,
} from './utils/ansi.js';
export type {
  ColorSupport, ColorLevel, AnsiCode, EraseMode, SleepOptions,
  OutputBuffer, WriteAsyncOptions,
} from './utils/ansi.js';
// v1.6.4 — Phase 8: image protocol detection
export {
  detectImageProtocol, supportsInlineImages,
  supportsKittyGraphics, supportsITermImages, supportsSixel,
} from './utils/capabilities.js';
export type { ImageProtocol } from './utils/capabilities.js';
// v1.9.1 — Phase 8: OSC 8 hyperlink detection
export { supportsHyperlinks } from './utils/capabilities.js';
// v1.7.1 — Phase 8: font cell aspect ratio
export {
  cellAspectRatio, aspectScale, DEFAULT_CELL_ASPECT,
} from './utils/capabilities.js';
export type {
  CellAspectOptions, AspectScale,
} from './utils/capabilities.js';
// v1.8.1 — Phase 8: consolidated terminal capability database
export { detectCapabilities } from './utils/capabilities.js';
export type { TerminalCapabilities, ColorDepth } from './utils/capabilities.js';
export {
  termSize, hexToRgb, rgbToHex, stripAnsi, visibleLen, clamp, lerpColor,
  isHexColor, truncateAnsi, repeatVisible, padEnd, padStart, padBoth, center, wordWrap, lerp, rgbTo256,
  // Unicode-aware width
  charWidth, graphemes,
  // v1.6.5 — public Unicode width detection (Phase 8)
  stringWidth, isFullWidth, isCombining, isEmoji,
  // ANSI-safe slicing + wrapping
  sliceAnsi, wrapAnsi,
  // v1.6.2 — balanced (minimum-raggedness) word wrap
  balancedWrap,
  // Multi-stop gradient
  gradientColor,
  // v1.7.0 — Catmull-Rom spline gradient
  gradientColorSpline,
  // Resize listener
  onResize,
  // Frame-rate helpers
  debounce, throttle,
  requestTerminalFrame, cancelTerminalFrame, nextTick,
  // Memoization
  memoize,
  // Frame diffing
  diffLines,
  // New utilities
  once, escapeRegex, safeJson,
  // v1.3.4
  gradientStops, escapeForRegex, measureBlock,
  // v1.3.5 — color science + numeric helpers
  isFiniteNumber, safeInt, clampByte,
  rgbToHsl, hslToRgb, rgbToOklab, oklabToRgb,
  // v1.6.3 — contrast + accessibility
  relativeLuminance, contrastRatio, readableTextColor, meetsContrast,
  // v1.7.0 — perceptual quantization (Oklab ΔE)
  oklabDistance, rgbTo256Perceptual, nearestPerceptual,
  // v1.10.0 — reusable palette mapper: palette precomputed once, memoized
  createPaletteMapper,
  mixColors, quantizeColor,
  // v1.3.7 — consolidated clamp helpers
  clampPercent, clampInt,
  // v1.4.2 — further consolidation
  ensureString, clampNonNeg, clampPositiveInt,
} from './utils/helpers.js';
// v1.4.6 — pure math toolkit (lerp already exported above from helpers)
export {
  inverseLerp, remap, clamp as clampRange, clamp01,
  smoothstep, smootherstep, roundTo, mod, wrap as wrapRange,
  gcd, lcm, sum, mean, distribute,
  // v1.6.2 — statistics + advanced interpolation
  median, variance, stddev, percentile, quantize, catmullRom, gaussian,
  // v1.10.0 — allocation-free extent (no spread, so it survives huge series)
  minMax,
} from './utils/math.js';
export type {
  RGB, ResizeListener, OnResizeOptions, FrameHandle,
  LineDiff, DiffType, DebounceOptions, MemoizeOptions,
  // v1.3.5
  HSL, Oklab, ColorSpace,
  // v1.10.0
  PaletteMapper, PaletteMapperOptions,
} from './utils/helpers.js';

// v1.3.5 — Easing curves (Robert Penner library)
export { easings, resolveEasingByName } from './utils/easing.js';
// v1.6.6 — stepped + preset easings
export { steps, stepStart, stepEnd, smoothStep, smootherStep } from './utils/easing.js';
// v1.6.7 — cubic-bezier factory
export { cubicBezier } from './utils/easing.js';
export type { EasingFunction, EasingLibraryName, StepPosition } from './utils/easing.js';

// v1.5.0 — Phase 6 closure: tween engine, spring physics, composition DSL
export {
  tween, spring, interpolate, sequence, parallel, stagger, delay,
  tweenStep, springStep, tweenEngine,
} from './tween/index.js';
// v1.7.3 — Phase 6 improvement: Catmull-Rom keyframe spline tween
export {
  keyframes, interpolateSpline, keyframeStep,
} from './tween/index.js';
// v1.11.0 — Phase 6: the damped oscillator in closed form
export {
  springAt, springDuration, springTerms, createSpring,
} from './tween/index.js';
export type {
  Tweenable, TweenOptions, TweenOnUpdate,
  SpringConfig, SpringOptions, AnimationStep,
  KeyframesOptions,
  Spring, SpringMotion, SpringStart, SpringTerms,
} from './tween/index.js';

// ── Default export: full API object ──
import { color }      from './colors/index.js';
import { animate }    from './animations/index.js';
import { ascii }      from './ascii/index.js';
import { loader }     from './loaders/index.js';
import { frames }     from './frames/index.js';
import { components } from './components/index.js';
import { trees }      from './trees/index.js';
import { themes }     from './themes/index.js';
import { images }     from './images/index.js';
import { configure }  from './configure.js';
import { panels as panelsNs }       from './panels/index.js';
import { json as jsonNs }           from './json/index.js';
import { markdown as markdownNs }   from './markdown/index.js';
import {
  createLogger as _createLogger, prettyTransport as _prettyT,
  jsonTransport as _jsonT, asConsole as _asConsole,
  pinoShim as _pinoShim, winstonTransport as _winstonT,
} from './logger/index.js';
import { tweenEngine as _tweenNs } from './tween/index.js';
// v1.6.6 — Phase 10 charts namespace
import {
  sparkline as _spark, bar as _bar, histogram as _histo,
  lineChart as _line,
  barChart as _barChart, areaChart as _areaChart, heatmap as _heatmap,
  pieChart as _pieChart, scatterPlot as _scatter, boxPlot as _boxPlot,
  boxStats as _boxStats, candlestick as _candle,
  createStreamChart as _streamChart, composePlots as _compose,
  axisTicks as _axisTicks, formatTick as _formatTick, withAxes as _withAxes,
} from './charts/index.js';
const chartNs = {
  sparkline: _spark, bar: _bar, histogram: _histo, lineChart: _line,
  // v1.10.0 — Phase 10
  barChart: _barChart, areaChart: _areaChart, heatmap: _heatmap,
  pieChart: _pieChart, scatterPlot: _scatter, boxPlot: _boxPlot,
  boxStats: _boxStats, candlestick: _candle,
  createStreamChart: _streamChart, composePlots: _compose,
  // v1.10.4 — Phase 10
  axisTicks: _axisTicks, formatTick: _formatTick, withAxes: _withAxes,
};

// v1.7.2 — Phase 11 fuzzy namespace
import {
  fuzzyDistance as _fd, fuzzyMatch as _fm, fuzzyScore as _fs, fuzzySearch as _fsearch,
  alignScore as _align, alignPositions as _alignPos, ALIGN_DEFAULTS as _alignDefaults,
} from './fuzzy/index.js';
const fuzzyNs = {
  distance: _fd, match: _fm, score: _fs, search: _fsearch,
  // v1.11.0
  align: _align, alignPositions: _alignPos, alignDefaults: _alignDefaults,
};

// v1.7.5 — Phase 12 error-correction namespace
import {
  reedSolomonEncode as _rsEnc, rsGeneratorPoly as _rsGen,
  gfMul as _gfMul, gfPow as _gfPow,
} from './ecc/index.js';
const eccNs = { reedSolomonEncode: _rsEnc, rsGeneratorPoly: _rsGen, gfMul: _gfMul, gfPow: _gfPow };

// v1.10.0 — Phase 12 QR namespace
import { encodeQR as _encodeQR, renderQR as _renderQR, qrCapacity as _qrCapacity } from './qr/index.js';
const qrNs = { encode: _encodeQR, render: _renderQR, capacity: _qrCapacity };

// v1.10.0 — Phase 12 vendor-protocol namespace
import { protocols as _protocolsNs } from './images/protocols.js';
const protocolsNs = _protocolsNs;

// v1.10.0 — Phase 11 prompts namespace
import { prompts as _promptsNs } from './prompts/index.js';
const promptsNs = _promptsNs;

// v1.10.2 — Phase 9 TUI namespace
import { tui as _tuiNs } from './tui/index.js';
import { plugins as _pluginsNs } from './plugins/index.js';
import { solver as _solverNs } from './solver/index.js';
const tuiNs = _tuiNs;
const pluginsNs = _pluginsNs;
const solverNs = _solverNs;

// v1.10.0 — Phase 12 JPEG namespace
import { jpeg as _jpegNs } from './images/jpeg.js';
const jpegNs = _jpegNs;
import { gif as _gifNs } from './images/gif.js';
const gifNs = _gifNs;

// v1.10.0 — Phase 12 PNG namespace
import { png as _pngNs } from './images/png.js';
const pngNs = _pngNs;

// v1.10.0 — Phase 12 compression namespace
import { compress as _compressNs } from './deflate/index.js';
const compressNs = _compressNs;

// v1.10.0 — Phase 12 Sixel namespace
import { sixel as _sixelNs } from './sixel/index.js';
const sixelNs = _sixelNs;

// v1.10.0 — Phase 12 linear-barcode namespace
import { barcode as _barcodeNs } from './barcode/index.js';
const barcodeNs = _barcodeNs;

// v1.7.6 — Phase 13 dependency-ordering namespace
import { topoSort as _topo, tryTopoSort as _tryTopo } from './dag/index.js';
const dagNs = { topoSort: _topo, tryTopoSort: _tryTopo };

// v1.7.7 — Phase 9 intra-row diff namespace
import { diffRow as _diffRow, diffRowCost as _diffRowCost } from './diff/index.js';
const diffNs = { diffRow: _diffRow, diffRowCost: _diffRowCost };

// v1.8.0 — Phase 9 screen-buffer namespace
import {
  renderFrame as _renderFrame, renderFrameCost as _renderFrameCost,
  createScreenBuffer as _createScreenBuffer, compositeLayers as _compositeLayers,
  scrollPlan as _scrollPlan, applyScroll as _applyScroll, scrollEscape as _scrollEscape,
} from './buffer/index.js';
const bufferNs = {
  renderFrame: _renderFrame, renderFrameCost: _renderFrameCost,
  createScreenBuffer: _createScreenBuffer, compositeLayers: _compositeLayers,
  scrollPlan: _scrollPlan, applyScroll: _applyScroll, scrollEscape: _scrollEscape,
};

// v1.8.0 — Phase 13 pipeline namespace
import { createPipeline as _createPipeline } from './pipeline/index.js';
const pipelineNs = { create: _createPipeline };

// v1.9.0 — Phase 9 input namespace
import {
  parseKey as _parseKey, parseMouse as _parseMouse, matchKey as _matchKey,
  splitSequences as _splitSequences, parseKeys as _parseKeys, createKeymap as _createKeymap,
  createInputReader as _createInputReader,
} from './input/index.js';
const inputNs = {
  parseKey: _parseKey, parseMouse: _parseMouse, matchKey: _matchKey,
  splitSequences: _splitSequences, parseKeys: _parseKeys, createKeymap: _createKeymap,
  reader: _createInputReader,
};

// v1.4.12 — logger namespace, mirroring the other feature namespaces
const loggerNs = {
  create: _createLogger,
  prettyTransport: _prettyT,
  jsonTransport: _jsonT,
  asConsole: _asConsole,
  pinoShim: _pinoShim,
  winstonTransport: _winstonT,
};

// v1.5.0 — tween namespace
const ansimax = {
  color, animate, ascii, loader, frames, components, trees, themes, images, configure,
  // v1.3.0+
  panels: panelsNs,
  json: jsonNs,
  // v1.4.0
  markdown: markdownNs,
  // v1.4.12
  logger: loggerNs,
  // v1.5.0
  tween: _tweenNs,
  // v1.6.6
  chart: chartNs,
  // v1.7.2
  fuzzy: fuzzyNs,
  // v1.7.5
  ecc: eccNs,
  qr: qrNs,
  barcode: barcodeNs,
  sixel: sixelNs,
  compress: compressNs,
  png: pngNs,
  jpeg: jpegNs,
  gif: gifNs,
  prompts: promptsNs,
  protocols: protocolsNs,
  // v1.7.6
  dag: dagNs,
  // v1.7.7
  diff: diffNs,
  // v1.8.0
  buffer: bufferNs,
  pipeline: pipelineNs,
  // v1.9.0
  input: inputNs,
  // v1.10.2
  tui: tuiNs,
  // v1.10.3
  plugins: pluginsNs,
  solver: solverNs,
};
export default ansimax;

// v1.4.12 — also export the logger namespace as a named binding
export const logger = loggerNs;

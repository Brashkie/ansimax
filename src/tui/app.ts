/**
 * ansimax/tui/app — the render loop and event routing, Phase 9.
 *
 * This is the piece that was left for last, and it is deliberately thin:
 * every hard part already existed. `createScreenBuffer` composes off-screen,
 * `renderFrame` turns two frames into the minimal cursor moves and runs of
 * text between them, `parseKeys` tokenizes a stdin chunk losslessly, and
 * `matchKey` tests a binding string. What was missing was the thing that ties
 * them to state: a loop that redraws when state changes, and a tree that says
 * where an event should go.
 *
 * Same two rules as the prompts module, for the same reason:
 *
 * - **The library never calls `process.exit()`.** Ctrl+C resolves the app's
 *   promise. What that means — save and quit, ask first, ignore — is the
 *   caller's to decide, and an application that exits the process makes that
 *   decision for every program that embeds it.
 * - **I/O is injected.** An app takes `input` and `output`, which is why the
 *   whole module is tested by driving a fake stdin and reading a string, with
 *   no terminal anywhere.
 *
 * @module
 * @since 1.10.2
 */

import { releaseGrid } from '../buffer/cells.js';
import { createGridRenderer } from '../buffer/renderer.js';
import { createInputReader, matchKey } from '../input/index.js';
import { cursor } from '../utils/ansi.js';
import { padEnd, pickSize, wrapAnsi } from '../utils/helpers.js';
import type { InputEvent, KeyEvent, MouseEvent } from '../input/index.js';
import { effect, flushEffects } from './signal.js';
import type { StyleSheet } from './styles.js';
import { themeStyles } from './theme-styles.js';
import { layoutTree, nodeAt, walkSpecs } from './component.js';
import { createGestureTracker, type Gesture, type GestureOptions } from './gestures.js';
import type { Dispose } from './signal.js';
import type { LaidOutNode, LayoutResult, Rect, NodeSpec, NodeMouseEvent, EventResult } from './component.js';

/** Where an app reads its keys from. */
export interface AppInput {
  isTTY?: boolean;
  setRawMode?: (mode: boolean) => void;
  resume?: () => void;
  /** Called when the app stops, if it was not flowing before. @since 1.14.1 */
  pause?: () => void;
  /** Node's own: whether something was already reading. @since 1.14.1 */
  readonly readableFlowing?: boolean | null;
  setEncoding?: (encoding: string) => void;
  on(event: string, listener: (...args: unknown[]) => void): void;
  removeListener(event: string, listener: (...args: unknown[]) => void): void;
}

/** Where an app writes its frames. */
export interface AppOutput {
  write(chunk: string): void;
  columns?: number;
  rows?: number;
}

/** Options for {@link createApp}. */
/**
 * Which mouse reports the terminal is asked for.
 *
 * @since 1.12.0
 */
export type MouseMode = 'click' | 'drag' | 'motion';

export interface AppOptions {
  /** The root of the component tree. */
  root: NodeSpec;
  /** Where keys come from. Default `process.stdin`. */
  input?: AppInput;
  /** Where frames go. Default `process.stdout`. */
  output?: AppOutput;
  /** Frame width. Default the output's `columns`, else 80. */
  width?: number;
  /** Frame height. Default the output's `rows`, else 24. */
  height?: number;
  /**
   * Bindings that run before the focused node sees a key, for the things an
   * application owns rather than a widget — quit, help, a command palette.
   */
  // A handler that just does its work and returns nothing is `() => void`, which
  // is not assignable to `boolean | undefined`, so the suggested fix would
  // reject the common case.
  // biome-ignore lint/suspicious/noConfusingVoidType: `undefined` rejects `() => { work(); }`
  keys?: Record<string, (event: KeyEvent) => boolean | void>;
  /**
   * How everything looks, by what it is: a {@link createStyleSheet}, or the
   * name of a built-in theme for one that covers every widget. A function is
   * asked on every draw, and the signals it reads redraw the app, which is how
   * to switch themes while it runs.
   *
   * @since 1.14.1
   */
  styles?: StyleSheet | string | (() => StyleSheet | string);
  /**
   * Let Tab and Shift+Tab move focus. Default `true`. Turn it off for an app
   * that wants Tab for something else.
   */
  tabFocus?: boolean;
  /**
   * Have Ctrl+C stop the app. Default `true`. With it off, Ctrl+C reaches
   * `keys` and the tree like any other key — and if nothing handles it, the
   * app keeps running, which is the caller's choice to make.
   */
  exitOnCtrlC?: boolean;
  /**
   * Decode SGR mouse reports and route them to the tree. Default `false`.
   *
   * Which reports a terminal sends is a choice, and it is a trade:
   *
   * - `'click'` (or `true`) — presses, releases and the wheel. The quietest,
   *   and enough for buttons and selecting a row.
   * - `'drag'` — the above plus motion WHILE A BUTTON IS DOWN, which is what
   *   `onDrag` needs. Costs nothing while the mouse is idle.
   * - `'motion'` — every movement, which is what `onHover` needs. The
   *   terminal then sends a report per cell crossed, so an idle hand moving
   *   across an 80-column terminal is 80 reports; over a slow link that is
   *   worth asking for deliberately rather than getting by default.
   *
   * @since 1.12.0 — `'drag'` and `'motion'`; earlier versions had `'click'`
   *   behaviour only.
   */
  mouse?: boolean | MouseMode;
  /**
   * How a run of presses becomes a double click, and how far the pointer may
   * move before a press becomes a drag.
   *
   * @since 1.12.0
   */
  gestures?: GestureOptions;
  /**
   * Where the clock comes from, in milliseconds. Default `Date.now`.
   *
   * Injected for the same reason input and output are: a double click is a
   * statement about time, and a test should be able to make time pass
   * without waiting for it.
   *
   * @since 1.12.0
   */
  now?: () => number;
  /** Leave the last frame on screen instead of erasing it. Default `false`. */
  keep?: boolean;
  /**
   * Follow the terminal when it is resized. Default `true`.
   *
   * Only has an effect on the dimensions the caller did *not* pin: a `width`
   * given explicitly stays that width, because the caller said so. When the
   * size does change, the frame is repainted whole rather than diffed — a
   * resize reflows and scrolls what is already on screen, so the previous
   * frame stops being a description of it and makes a useless baseline.
   *
   * The listener goes on the output stream, not on `process.stdout`, so an
   * injected stream can drive it and a test can emit `'resize'` by hand.
   */
  resize?: boolean;
  /**
   * With no TTY, draw one frame and resolve {@link App.done} rather than wait.
   * Default `true`.
   *
   * This is the prompts' rule, for the prompts' reason (see `runSession`):
   * with no terminal there is nothing to type on the app, so waiting for a
   * keypress that cannot come is a hang, and the same script then runs in CI.
   * The frame it drew stays in the output — a redirected stdout gets the
   * rendering, not a rendering followed by the escapes that erase it.
   *
   * Set it to `false` to keep the app running and drive it yourself, which is
   * what a harness holding a non-TTY stream wants.
   */
  stopWithoutTTY?: boolean;
  /**
   * Let the terminal scroll rows that only changed position, instead of
   * rewriting them. Default `false`.
   *
   * This is {@link renderFrame}'s `scroll`, and it is the option a scrolling
   * list wants: when a frame is the last one shifted by a row, the rows that
   * moved are moved rather than redrawn — on a 40-row log that is an order of
   * magnitude fewer bytes a frame. A frame that did not scroll is unaffected,
   * because both renderings are priced and the shorter one is emitted.
   *
   * Off by default because a scroll region spans the terminal's full width.
   * An app drawing to the whole terminal is exactly the case it is safe for;
   * an app sharing the screen with something else is the case it is not.
   *
   * @since 1.10.4
   */
  scroll?: boolean;
  /**
   * Ask the terminal to wrap pasted text in markers, and deliver a paste as
   * one event instead of as the keys it looks like. Default `true`.
   *
   * Without this a 50-line paste arrives as 50 Enter presses and an app runs
   * them as 50 commands — the reason the protocol exists. The text reaches
   * `onPaste` on the focused node, then {@link AppOptions.onPaste}, and is
   * never matched against bindings, so a pasted `\x03` stays text.
   *
   * @since 1.12.1
   */
  paste?: boolean;
  /**
   * Called with pasted text that no node handled.
   *
   * The focused node's `onPaste` is offered the text first and bubbles to the
   * root; this is the fallback, not a filter, because the common case is a
   * focused text field and an app-level handler that ran first would swallow
   * every paste before it got there.
   *
   * @since 1.12.1
   */
  // biome-ignore lint/suspicious/noConfusingVoidType: `undefined` rejects `() => { work(); }`
  onPaste?: (text: string) => boolean | void;
  /**
   * Ask the terminal to report when its window gains or loses focus, and call
   * this when it does. Default off — enabling it costs nothing, but an app
   * that does not ask for it should not have `\x1b[I` land in its key stream.
   *
   * This is what lets an app stop animating what nobody is looking at.
   *
   * @since 1.12.1
   */
  onFocusChange?: (focused: boolean) => void;
  /**
   * How long to wait, in milliseconds, before deciding that a lone `ESC` was
   * the Escape key and not the start of a sequence still arriving. Default 25.
   *
   * A terminal usually writes a whole sequence at once, but it does not
   * promise to: hold an arrow key and the stream can split after the `ESC`.
   * Guessing immediately turns that into Escape followed by a literal `[A`.
   * Set it to `0` to decide immediately and accept that — which is what a test
   * driving the app chunk by chunk wants, since it needs no timer to fire.
   *
   * @since 1.12.1
   */
  escapeDelay?: number;
  /**
   * Wrap each frame in the synchronized-output markers (`?2026`), so a
   * terminal that supports them shows the frame whole instead of mid-redraw.
   * Default `true`.
   *
   * Terminals that do not support it ignore the markers, which is why this is
   * on: the cost is four bytes a frame and the alternative is tearing on a
   * full repaint.
   *
   * @since 1.12.1
   */
  synchronized?: boolean;
  /**
   * Ask the terminal for the kitty keyboard protocol. Default `false`.
   *
   * Every terminal before it had the same hole: `Ctrl+Shift+K` and `Ctrl+K`
   * send identical bytes, `Ctrl+Enter` sends nothing at all, and a lone `ESC`
   * is indistinguishable from the start of a sequence. With this on, a key
   * arrives as `CSI code ; modifiers : event u` and every one of those is
   * answerable — which also makes {@link AppOptions.escapeDelay} pointless,
   * since Escape arrives as `CSI 27u`.
   *
   * `true` asks for flag 1, *disambiguate escape codes*, which is the one
   * worth having and the one that changes nothing else. Pass a number for
   * the full flag set: `1` disambiguate, `2` report press/repeat/release,
   * `4` alternate keys, `8` report every key as an escape code, `16` report
   * the text a key produced. `3` is the usual choice for an editor that
   * wants key releases.
   *
   * Off by default because it changes what a terminal sends: with it on,
   * `Ctrl+I` stops arriving as Tab and `Ctrl+M` stops arriving as Enter,
   * which is correct and is still a change. A terminal that does not know
   * the protocol ignores the request, so asking costs nothing.
   *
   * @since 1.12.1
   */
  keyboard?: boolean | number;
}

/** A running application. */
export interface App<T = void> {
  /** Resolves when the app stops, with whatever was passed to {@link App.stop}. */
  readonly done: Promise<T | undefined>;
  /** Stop the app, restore the terminal, and resolve `done`. Idempotent. */
  stop(value?: T): void;
  /** Redraw now, without waiting for the next microtask. */
  redraw(): void;
  /** Move focus to a node by id. Returns `false` if there is no such node. */
  focus(id: string): boolean;
  /** The id of the focused node, or `null`. */
  focused(): string | null;
  /** Move focus to the next focusable node, wrapping. */
  focusNext(): void;
  /** Move focus to the previous focusable node, wrapping. */
  focusPrevious(): void;
  /** The last frame, as lines. For tests, and for a screenshot. */
  frame(): string[];
  /** Where a node was last drawn, or `null` when it is not in the tree. @since 1.14.0 */
  rectOf(id: string): Rect | null;
  /**
   * The size the views are currently being laid out at.
   *
   * Follows the terminal unless the caller pinned a dimension or turned
   * {@link AppOptions.resize} off.
   */
  size(): { width: number; height: number };
}

const DEFAULT_WIDTH = 80;
const DEFAULT_HEIGHT = 24;

// The "given, else the stream's, else nothing" rule is shared with the plugin
// renderer — see `pickSize`. All this adds is what "nothing" means here.
const dimension = (
  given: number | undefined, fromStream: number | undefined, fallback: number,
): number => pickSize(given, fromStream) ?? fallback;

/**
 * Mount a component tree, draw it, and keep it in step with its state.
 *
 * The loop is one {@link effect} around the layout pass: every signal the
 * views read becomes a dependency of the frame, so writing to one schedules
 * exactly one redraw, and a write to something nothing draws schedules none.
 * Each redraw goes through {@link renderFrame}, so a frame that changed one
 * row emits one row.
 *
 * @example
 * ```js
 * import { createApp, signal } from 'ansimax';
 *
 * const count = signal(0);
 * const app = createApp({
 *   root: {
 *     layout: 'rows',
 *     children: [
 *       { view: () => `count: ${count.get()}` },
 *       { view: () => 'j/k to change, q to quit' },
 *     ],
 *   },
 *   keys: {
 *     j: () => count.update((n) => n + 1),
 *     k: () => count.update((n) => n - 1),
 *     q: () => app.stop(),
 *   },
 * });
 *
 * await app.done;
 * ```
 *
 * @since 1.10.2
 */
export const createApp = <T = void>(opts: AppOptions): App<T> => {
  const input = (opts.input ?? (process.stdin as unknown as AppInput));
  const output = (opts.output ?? (process.stdout as unknown as AppOutput));
  let width = dimension(opts.width, output.columns, DEFAULT_WIDTH);
  let height = dimension(opts.height, output.rows, DEFAULT_HEIGHT);
  const tabFocus = opts.tabFocus !== false;
  const exitOnCtrlC = opts.exitOnCtrlC !== false;
  const mouseMode: MouseMode | null = opts.mouse === true ? 'click'
    : opts.mouse === false || opts.mouse === undefined ? null
    : (opts.mouse as MouseMode);
  const wantsMouse = mouseMode !== null;
  // `?1006h` is the SGR encoding and is orthogonal to which reports arrive;
  // the tracking mode is one of three and they are not cumulative, so only
  // the one asked for is enabled and only it is turned off.
  const trackingMode = mouseMode === 'motion' ? '1003' : mouseMode === 'drag' ? '1002' : '1000';
  const gestures = createGestureTracker(opts.gestures ?? {});
  const clock = typeof opts.now === 'function' ? opts.now : Date.now;
  const wantsPaste = opts.paste !== false;
  const wantsFocusReports = typeof opts.onFocusChange === 'function';
  const synchronized = opts.synchronized !== false;
  const escapeDelay = Number.isFinite(opts.escapeDelay)
    ? Math.max(0, opts.escapeDelay as number)
    : 25;
  const reader = createInputReader();
  // The flags are pushed onto the terminal's own stack and popped on the way
  // out, so an app that embeds another does not clobber its settings.
  const keyboardFlags = opts.keyboard === true ? 1
    : opts.keyboard === false || opts.keyboard === undefined ? 0
    : Math.max(0, Math.floor(opts.keyboard as number));
  const interactive = input.isTTY === true;
  // With no terminal the app renders once and finishes, so the escapes that
  // hide the cursor, enable mouse reporting and erase the frame have nothing
  // to act on and would only be noise in a redirected stream.
  const snapshot = !interactive && opts.stopWithoutTTY !== false;

  const sheet = (): StyleSheet | undefined => {
    const given = typeof opts.styles === 'function' ? opts.styles() : opts.styles;
    return typeof given === 'string' ? themeStyles(given) : given;
  };
  let styles: StyleSheet | undefined;
  let focusedId: string | null = null;
  // The tooltip on screen, and the node it belongs to.
  let hint: NodeSpec | null = null;
  let hinted: NodeSpec | null = null;
  // What the terminal shows. It holds the last frame as cells, so a colour is
  // never a column and a row that shrank is cleared rather than left behind.
  const screen = createGridRenderer({ width, height, scroll: opts.scroll === true });
  let latest: LayoutResult | null = null;
  const rowsShown = (): number => (
    latest === null ? 0 : latest.painted?.grid.height ?? Math.min(height, latest.lines.length)
  );
  let laidOut: LaidOutNode[] = [];
  let focusableNodes: LaidOutNode[] = [];
  let settled = false;
  // Whether anything acted on the input now being handled, and how many times
  // the frame has been laid out: together, whether a redraw is still owed.
  let acted = false;
  let frames = 0;
  let stopRender: Dispose | null = null;
  let listener: ((...args: unknown[]) => void) | null = null;
  let resizeListener: (() => void) | null = null;
  let escapeTimer: ReturnType<typeof setTimeout> | null = null;
  // The focus ring as it was last frame, by id. When the focused node leaves
  // the tree, this is the only record of where it stood.
  let focusOrder: string[] = [];
  // The trap holding the ring right now, and what held focus when each one
  // opened, so closing one puts focus back rather than leaving it inside.
  let trapNow: NodeSpec | null = null;
  const trapStack: { spec: NodeSpec; focus: string | null }[] = [];
  const mounted = new Map<NodeSpec, Dispose | null>();
  // Assigned by the executor below, which `new Promise` runs synchronously —
  // so this is assigned before anything can reach it, and a placeholder
  // function here would only be dead code pretending otherwise.
  let resolveDone!: (value: T | undefined) => void;
  const done = new Promise<T | undefined>((resolve) => {
    resolveDone = resolve;
  });

  const emit = (text: string): void => {
    if (text === '') return;
    try {
      output.write(text);
    } catch {
      /* the stream went away; there is nothing useful left to do about it */
    }
  };

  /**
   * Lay the tree out and emit only what changed.
   *
   * Reads made by the views happen inside the surrounding effect, so this is
   * also where the frame's dependencies are collected.
   */
  const draw = (): void => {
    frames++;
    // Kept before the layout replaces it: a node that has just left the tree
    // is not in the new one, and it is the node whose `onBlur` is owed.
    const before = laidOut;
    styles = sheet();
    let result = layoutTree(opts.root, { width, height }, focusedId, latest, {
      ...(styles === undefined ? {} : { styles }), overlay: hint,
    });
    laidOut = result.nodes;
    const narrowed = withinTrap(result.nodes, result.focusable);
    focusableNodes = narrowed.ring;
    const restore = trackTrap(narrowed.trap);

    // Focus has to land somewhere, and the tree is the only thing that knows
    // where. Three cases need it moved: nothing is focused yet; the focused
    // node has left the tree; or a trap opened and focus is outside it.
    const next = resolveFocus(restore, before);
    if (next !== focusedId) {
      const leaving = before.find((n) => n.spec.id === focusedId) ?? nodeById(focusedId);
      const arriving = focusableNodes.find((n) => n.spec.id === next) ?? null;
      focusedId = next;
      if (leaving && typeof leaving.spec.onBlur === 'function') leaving.spec.onBlur();
      if (arriving && typeof arriving.spec.onFocus === 'function') arriving.spec.onFocus();
      // Re-lay out, so the node that just took focus draws as focused.
      const refocused = layoutTree(opts.root, { width, height }, focusedId, latest, {
      ...(styles === undefined ? {} : { styles }), overlay: hint,
    });
      laidOut = refocused.nodes;
      focusableNodes = withinTrap(refocused.nodes, refocused.focusable).ring;
      result = refocused;
    }

    syncMounts();
    focusOrder = focusableNodes
      .map((n) => n.spec.id)
      .filter((id): id is string => typeof id === 'string');

    // In snapshot mode the frame is text in a file, not an update to a
    // screen: `renderFrame` would emit cursor moves to place each row, which
    // mean nothing to a stream and everything to whoever reads it back.
    if (snapshot) {
      emit(result.lines.join('\n'));
    } else {
      const body = result.painted === undefined
        ? screen.render(result.lines)
        : screen.show(result.painted.grid, height, result.painted);
      // A frame that changed nothing emits nothing, and wrapping nothing in
      // the synchronized markers is two escapes asking the terminal to hold
      // still while we do not draw.
      emit(synchronized && body !== '' ? `\x1b[?2026h${body}\x1b[?2026l` : body);
    }
    // The frame before this one is off the screen and out of reach: its lines
    // were never handed out, only copies of them.
    if (latest?.painted !== undefined && latest !== result) releaseGrid(latest.painted.grid);
    latest = result;
  };

  const mount = (spec: NodeSpec): void => {
    if (typeof spec.onMount !== 'function' || mounted.has(spec)) return;
    mounted.set(spec, spec.onMount() ?? null);
  };
  /**
   * Mount what has come into the tree and take down what has left it: a page
   * that is switched to starts its timers then, and stops them when it goes.
   */
  const syncMounts = (): void => {
    if (mounted.size > 0) {
      const here = new Set(laidOut.map((n) => n.spec));
      for (const [spec, dispose] of mounted) {
        if (here.has(spec)) continue;
        mounted.delete(spec);
        dispose?.();
      }
    }
    for (const { spec } of laidOut) mount(spec);
  };

  /** Whether it was this app that set the input flowing. */
  let woken = false;

  const teardown = (): void => {
    clearEscapeTimer();
    if (stopRender) {
      stopRender();
      stopRender = null;
    }
    if (listener) {
      input.removeListener('data', listener);
      listener = null;
      // An input left flowing keeps the process alive: the application would be
      // over, the terminal back to normal, and the prompt would not return.
      if (woken) input.pause?.();
    }
    if (resizeListener) {
      const stream = output as unknown as {
        removeListener?: (event: string, fn: () => void) => void;
      };
      try {
        stream.removeListener?.('resize', resizeListener);
      } catch {
        /* a stream that will not give the listener back is not worth failing over */
      }
      resizeListener = null;
    }
    for (const dispose of mounted.values()) {
      try {
        dispose?.();
      } catch {
        /* one component's teardown must not block the rest */
      }
    }
    mounted.clear();
    if (snapshot) {
      // The frame is the output. Leave it, and touch nothing that only means
      // something to a terminal — raw mode was never set here either.
      if (rowsShown() > 0) emit('\n');
      return;
    }
    if (wantsMouse) emit(`\x1b[?${trackingMode}l\x1b[?1006l`);
    // Leaving bracketed paste on would have the next program's shell receive
    // markers it does not understand, which is how a terminal ends up typing
    // `[200~` at a prompt.
    if (wantsPaste) emit('\x1b[?2004l');
    if (wantsFocusReports) emit('\x1b[?1004l');
    // Pop rather than clear: the flags came off a stack that may not have
    // been empty, and whatever pushed before us expects its own back.
    if (keyboardFlags > 0) emit('\x1b[<u');
    try {
      input.setRawMode?.(false);
    } catch {
      /* not a TTY, or already restored */
    }
    // The cursor is wherever the last change was, so both of these say where
    // they mean rather than counting from there.
    if (rowsShown() > 0) {
      emit(opts.keep === true ? `\x1b[${rowsShown()};1H\r\n` : '\x1b[H\x1b[J');
    }
    emit(cursor.show());
  };

  const settle = (value: T | undefined): void => {
    if (settled) return;
    settled = true;
    teardown();
    resolveDone(value);
  };

  /** Walk a node and its ancestors, giving each a chance to handle the key. */
  const routeKey = (event: KeyEvent): boolean => {
    let node: LaidOutNode | null = focusedId === null
      ? null
      : (laidOut.find((n) => n.spec.id === focusedId) ?? null);
    while (node !== null) {
      const bindings = node.spec.keys;
      let bound = false;
      if (bindings) {
        for (const binding of Object.keys(bindings)) {
          if (!matchKey(event, binding)) continue;
          const handler = bindings[binding];
          if (typeof handler !== 'function') continue;
          bound = true;
          if (handler(event) === true) return true;
        }
      }
      // A binding that matched has had its say, even if it let the key go on:
      // it may already have passed it to the widget itself.
      if (!bound && typeof node.spec.onKey === 'function' && node.spec.onKey(event) === true) {
        return true;
      }
      node = node.parent;
    }
    return false;
  };

  /** Walk from a node to the root, offering each the event. */
  const bubble = (
    start: LaidOutNode | null,
    pick: (node: LaidOutNode) => ((event: never) => EventResult) | undefined,
    build: (node: LaidOutNode) => unknown,
  ): boolean => {
    let node = start;
    while (node !== null) {
      const handler = pick(node);
      if (typeof handler === 'function') {
        if ((handler as (event: unknown) => EventResult)(build(node)) === true) return true;
      }
      node = node.parent;
    }
    return false;
  };

  // The tracker compares targets to tell a move from an enter, and a laid-out
  // node is a new object every frame: compared by that, any redraw between two
  // reports read as leaving and coming back. The spec is what stays the same.
  const touched = new WeakMap<NodeSpec, LaidOutNode>();

  const deliverGesture = (gesture: Gesture): boolean => {
    // The target was recorded when the gesture began, which for a drag is
    // the node the press landed on rather than whatever is under the pointer
    // now. Finding it again by coordinates would undo the capture.
    const spec = gesture.target as NodeSpec | null;
    if (spec === null) return false;
    const owner = laidOut.find((n) => n.spec === spec) ?? touched.get(spec) as LaidOutNode;
    const pick = gesture.type === 'hover' ? (node: LaidOutNode) => node.spec.onHover
      : gesture.type === 'click' ? (node: LaidOutNode) => node.spec.onClick
      : gesture.type === 'drag' ? (node: LaidOutNode) => node.spec.onDrag
      : null;
    if (pick === null) return false;
    return bubble(owner, pick as never, (node) => ({
      ...gesture,
      target: owner,
      localX: gesture.at.x - node.rect.x,
      localY: gesture.at.y - node.rect.y,
    }));
  };

  /** Show, move on from, or drop the tooltip. Returns whether it changed. */
  const pointAt = (under: LaidOutNode | null, x: number, y: number): boolean => {
    let owner = under;
    while (owner !== null && owner.spec.tooltip === undefined) owner = owner.parent;
    const spec = owner?.spec ?? null;
    if (spec === hinted) return false;
    hinted = spec;
    hint = spec === null ? null : {
      type: 'tooltip',
      // Under the pointer rather than on it, and moved back on screen by the
      // layout when there is no room there.
      float: { x: x + 1, y: y + 1 },
      padding: [0, 1],
      maxWidth: Math.max(10, Math.min(40, width - 2)),
      view: (ctx) => {
        const text = wrapAnsi(String(spec.tooltip), Math.min(38, width - 4)).join('\n');
        return ctx.styled === true ? text : text.split('\n').map((l) => `\x1b[7m${padEnd(l, ctx.width)}\x1b[27m`);
      },
    };
    return true;
  };

  const routeMouse = (event: MouseEvent): boolean => {
    // Mouse reports are 1-based, and everything here is 0-based.
    const x = event.x - 1;
    const y = event.y - 1;
    const under = nodeAt(laidOut, x, y);

    // The raw report first, so a node that wants the unfiltered stream still
    // gets it and nothing that worked before this version stops working.
    let handled = bubble(under, (node) => node.spec.onMouse, (node) => ({
      ...event,
      localX: x - node.rect.x,
      localY: y - node.rect.y,
    } satisfies NodeMouseEvent));

    // Pressing something focusable focuses it, which is what a press on a text
    // field means everywhere else. Inside an open trap only what is in it can.
    if (event.action === 'down' && event.button === 'left') {
      let node = under;
      while (node !== null && !focusableNodes.includes(node)) node = node.parent;
      if (node !== null && typeof node.spec.id === 'string') setFocus(node.spec.id);
    }

    if (pointAt(under, x, y)) handled = true;
    if (under !== null) touched.set(under.spec, under);
    for (const gesture of gestures.feed(event, under?.spec ?? null, clock())) {
      if (deliverGesture(gesture)) handled = true;
    }
    return handled;
  };

  const nodeById = (id: string | null): LaidOutNode | null =>
    id === null ? null : (laidOut.find((n) => n.spec.id === id) ?? null);

  /**
   * Follow traps opening and closing, and say where focus is owed back.
   *
   * Opening a dialog moves focus into it; closing one should put focus back
   * where it was, not leave it on the dialog's last button. So each trap that
   * opens records what held focus at that moment, and the stack unwinds in
   * order — which is what makes a dialog inside a dialog return through both.
   */
  const trackTrap = (trap: NodeSpec | null): string | null => {
    if (trap === trapNow) return null;
    const previously = trapNow;
    trapNow = trap;

    if (trap !== null) {
      const already = trapStack.findIndex((entry) => entry.spec === trap);
      if (already >= 0) {
        // Back to a trap further out: what is owed is the focus saved by the
        // trap just *inside* this one — the one that has closed — not this
        // one's own, which is owed only when this one closes too.
        const owed = trapStack[already + 1]?.focus ?? null;
        trapStack.length = already + 1;
        return owed;
      }
      trapStack.push({ spec: trap, focus: focusedId });
      return null;
    }

    // Every trap released. The outermost one holds the focus that existed
    // before any of this opened.
    //
    // Both halves of the guard are unreachable and kept as a shape rather
    // than a check: `trap` differing from `trapNow` while `trap` is null
    // means `trapNow` was not, and a trap being tracked at all means
    // something was pushed for it.
    /* istanbul ignore next -- @preserve: unreachable, see above */
    if (previously === null || trapStack.length === 0) return null;
    const outermost = trapStack[0] as { spec: NodeSpec; focus: string | null };
    trapStack.length = 0;
    return outermost.focus;
  };

  /**
   * Where focus belongs this frame.
   *
   * Returns the current holder when it is still in the ring. Otherwise it
   * resumes from where that node *stood*, walking forward through the previous
   * order and then backward — closing a row should leave focus on its
   * neighbour, not back at the first field — and falls back to the first node
   * in the ring when nothing survives. A node that `keepsFocus` comes first.
   */
  const resolveFocus = (restore: string | null, before: readonly LaidOutNode[]): string | null => {
    if (focusableNodes.length === 0) return null;
    const ids = focusableNodes.map((n) => n.spec.id);
    // A trap has just released: focus goes back where it was before the trap
    // took it, which is what closing a dialog is expected to do.
    if (restore !== null && ids.includes(restore)) return restore;
    if (focusedId !== null && ids.includes(focusedId)) return focusedId;

    const left = before.find((n) => n.spec.id === focusedId && focusedId !== null);
    for (let node = left?.parent ?? null; node !== null; node = node.parent) {
      if (node.spec.keepsFocus !== true) continue;
      const { spec } = node;
      const inside = focusableNodes.find((n) => {
        for (let up = n.parent; up !== null; up = up.parent) if (up.spec === spec) return true;
        return false;
      });
      if (typeof inside?.spec.id === 'string') return inside.spec.id;
    }

    const was = focusedId === null ? -1 : focusOrder.indexOf(focusedId);
    if (was >= 0) {
      for (let i = was + 1; i < focusOrder.length; i++) {
        if (ids.includes(focusOrder[i])) return focusOrder[i] as string;
      }
      for (let i = was - 1; i >= 0; i--) {
        if (ids.includes(focusOrder[i])) return focusOrder[i] as string;
      }
    }
    const first = focusableNodes[0] as LaidOutNode;
    return typeof first.spec.id === 'string' ? first.spec.id : null;
  };

  // Fire onBlur on the node losing focus and onFocus on the one taking it. A
  // text field needs the second to show a cursor and the first to commit.
  const setFocus = (id: string | null): void => {
    if (id === focusedId) return;
    const leaving = nodeById(focusedId);
    focusedId = id;
    const arriving = nodeById(id);
    if (leaving && typeof leaving.spec.onBlur === 'function') leaving.spec.onBlur();
    if (arriving && typeof arriving.spec.onFocus === 'function') arriving.spec.onFocus();
    for (let node = arriving?.parent ?? null; node !== null && arriving !== null; node = node.parent) {
      node.spec.onReveal?.({
        ...arriving.rect, x: arriving.rect.x - node.rect.x, y: arriving.rect.y - node.rect.y,
      });
    }
    redraw();
  };

  const focusAt = (index: number): void => {
    if (focusableNodes.length === 0) return;
    const count = focusableNodes.length;
    const wrapped = ((index % count) + count) % count;
    const target = focusableNodes[wrapped] as LaidOutNode;
    const id = target.spec.id;
    if (typeof id !== 'string') return;
    setFocus(id);
  };

  const currentFocusIndex = (): number =>
    focusableNodes.findIndex((n) => n.spec.id === focusedId);

  const routePaste = (text: string): void => {
    const handled = bubble(
      nodeById(focusedId),
      (node) => node.spec.onPaste as ((event: never) => EventResult) | undefined,
      () => text,
    );
    if (handled) {
      acted = true;
      return;
    }
    const fallback = opts.onPaste;
    if (typeof fallback === 'function') {
      fallback(text);
      acted = true;
    }
  };

  const handleKey = (event: KeyEvent): void => {
    if (exitOnCtrlC && event.ctrl && event.name === 'c') {
      settle(undefined);
      return;
    }
    // The application's own bindings come first: a quit key has to work
    // even when a widget would otherwise swallow it.
    const appKeys = opts.keys;
    if (appKeys) {
      for (const binding of Object.keys(appKeys)) {
        if (!matchKey(event, binding)) continue;
        const handler = appKeys[binding];
        if (typeof handler !== 'function') continue;
        handler(event); // an app binding that matched consumed the key
        acted = true;
        return;
      }
    }
    if (routeKey(event)) {
      acted = true;
      return;
    }
    if (tabFocus && event.name === 'tab') {
      if (event.shift) focusPrevious();
      else focusNext();
    }
  };

  const drain = (events: InputEvent[]): void => {
    for (const event of events) {
      if (settled) return;
      if (event.type === 'mouse') {
        if (wantsMouse && routeMouse(event.mouse)) acted = true;
      } else if (event.type === 'paste') {
        routePaste(event.text);
      } else if (event.type === 'focus') {
        opts.onFocusChange?.(event.focused);
      } else {
        handleKey(event.key);
      }
    }
  };

  /**
   * Run the effects a batch of input queued, and redraw if none of them did.
   *
   * A widget keeps its state in plain variables, not signals, so a handler
   * that acted may have changed the frame without anything reactive knowing.
   * One draw per chunk however many keys were in it, and a draw that finds
   * nothing different writes nothing.
   */
  const settleFrame = (): void => {
    const before = frames;
    flushEffects();
    if (acted && !settled && frames === before) draw();
    acted = false;
  };

  // A lone trailing ESC is held by the reader because it may be the first byte
  // of a sequence still arriving. Only time can tell the two apart.
  const clearEscapeTimer = (): void => {
    if (escapeTimer !== null) {
      clearTimeout(escapeTimer);
      escapeTimer = null;
    }
  };

  const scheduleFlush = (): void => {
    clearEscapeTimer();
    // Only a lone ESC is ambiguous. Anything longer that is still held — half
    // a CSI, half a mouse report — is not waiting on time but on bytes, and
    // flushing it would decode it as `unknown` and then take the rest of the
    // sequence for typing: `\x1b[` + `A` would become Escape and a capital A.
    // The reader gives up on its own if one never finishes (`maxPending`).
    if (reader.pending() !== '\x1b') return;
    if (escapeDelay === 0) {
      drain(reader.flush());
      settleFrame();
      return;
    }
    // No `settled` check in here: `teardown` clears the timer before anything
    // else, so a stopped app has no callback left to run.
    const timer = setTimeout(() => {
      escapeTimer = null;
      drain(reader.flush());
      settleFrame();
    }, escapeDelay);
    // A key that was never finished must not be a reason for the process to
    // stay alive.
    (timer as unknown as { unref?: () => void }).unref?.();
    escapeTimer = timer;
  };

  const handleChunk = (chunk: string): void => {
    if (settled) return;
    drain(reader.feed(chunk));
    if (!settled) scheduleFlush();
    settleFrame();
  };

  const redraw = (): void => {
    if (settled) return;
    draw();
  };

  const focusNext = (): void => {
    const at = currentFocusIndex();
    focusAt(at < 0 ? 0 : at + 1);
  };

  const focusPrevious = (): void => {
    const at = currentFocusIndex();
    focusAt(at < 0 ? focusableNodes.length - 1 : at - 1);
  };

  // ── mount ──
  walkSpecs(opts.root, (spec) => mount(spec));

  if (!snapshot) {
    emit(cursor.hide());
    if (wantsMouse) emit(`\x1b[?${trackingMode}h\x1b[?1006h`);
    if (wantsPaste) emit('\x1b[?2004h');
    if (wantsFocusReports) emit('\x1b[?1004h');
    if (keyboardFlags > 0) emit(`\x1b[>${keyboardFlags}u`);
  }

  // One effect around the whole layout pass: the frame's dependencies are
  // whatever the views read, so a write schedules exactly one redraw and a
  // write to something nothing draws schedules none.
  stopRender = effect(draw);

  // Follow the terminal's size. Only the dimensions the caller left to the
  // stream are allowed to move; one given explicitly was a decision.
  const followsWidth = !(Number.isFinite(opts.width) && (opts.width as number) > 0);
  const followsHeight = !(Number.isFinite(opts.height) && (opts.height as number) > 0);
  if (opts.resize !== false && !snapshot && (followsWidth || followsHeight)) {
    const stream = output as unknown as {
      on?: (event: string, fn: () => void) => void;
    };
    if (typeof stream.on === 'function') {
      resizeListener = (): void => {
        if (settled) return;
        const nextWidth = followsWidth
          ? dimension(undefined, output.columns, DEFAULT_WIDTH) : width;
        const nextHeight = followsHeight
          ? dimension(undefined, output.rows, DEFAULT_HEIGHT) : height;
        if (nextWidth === width && nextHeight === height) return;
        width = nextWidth;
        height = nextHeight;
        // The screen has reflowed, so the previous frame no longer describes
        // it: erase and repaint whole rather than diff against a lie. A shrunk
        // terminal would otherwise keep whatever rows fell off the bottom.
        emit('\x1b[2J');
        screen.resize(width, height);
        draw();
      };
      try {
        stream.on('resize', resizeListener);
      } catch {
        /* a stream that refuses listeners simply does not follow resizes */
        resizeListener = null;
      }
    }
  }

  if (input.isTTY === true) {
    try {
      input.setRawMode?.(true);
      woken = input.readableFlowing !== true;
      input.resume?.();
      input.setEncoding?.('utf8');
      listener = (...args: unknown[]): void => handleChunk(String(args[0] ?? ''));
      input.on('data', listener);
    } catch {
      // A stdin that refuses raw mode cannot drive an app. Undo what was set
      // up rather than waiting for a key that will never arrive.
      settle(undefined);
    }
  } else if (snapshot) {
    // No terminal, no interaction — the same rule the prompts follow, for the
    // same reason: there is nothing to type on this app, so waiting for a
    // keypress that cannot come is a hang, not patience. The frame it just
    // drew stays in the output.
    settle(undefined);
  } else {
    // The caller asked to drive it themselves: the first frame is drawn and
    // the app waits for `stop`, which is what a non-TTY harness wants.
  }

  return {
    done,
    stop(value?: T): void {
      settle(value);
    },
    redraw,
    focus(id: string): boolean {
      const at = focusableNodes.findIndex((n) => n.spec.id === id);
      if (at < 0) return false;
      focusAt(at);
      return true;
    },
    focused(): string | null {
      return focusedId;
    },
    focusNext,
    focusPrevious,
    frame(): string[] {
      return latest === null ? [] : [...latest.lines];
    },
    rectOf(id: string): Rect | null {
      const node = laidOut.find((n) => n.spec.id === id);
      return node === undefined ? null : { ...node.rect };
    },
    size(): { width: number; height: number } {
      return { width, height };
    },
  };
};

const isDescendant = (node: LaidOutNode, ancestor: LaidOutNode): boolean => {
  let at: LaidOutNode | null = node;
  while (at !== null) {
    if (at === ancestor) return true;
    at = at.parent;
  }
  return false;
};

/**
 * Narrow the focus ring to an open trap.
 *
 * A modal that declares `trapsFocus` is saying Tab must not reach the form
 * behind it. The innermost trap wins, so a confirmation inside a dialog keeps
 * focus to itself; on a tie the later one does, which is the one drawn on top.
 *
 * A trap with nothing focusable inside is ignored rather than honoured: Tab
 * doing nothing at all is a worse failure than focus escaping, and the trap is
 * reported as absent so focus is not saved and restored around nothing.
 */
const withinTrap = (
  nodes: LaidOutNode[],
  focusable: LaidOutNode[],
): { ring: LaidOutNode[]; trap: NodeSpec | null } => {
  let trap: LaidOutNode | null = null;
  for (const node of nodes) {
    if (node.spec.trapsFocus !== true) continue;
    if (trap === null || node.depth >= trap.depth) trap = node;
  }
  if (trap === null) return { ring: focusable, trap: null };
  const inside = focusable.filter((n) => isDescendant(n, trap as LaidOutNode));
  return inside.length > 0
    ? { ring: inside, trap: trap.spec }
    : { ring: focusable, trap: null };
};

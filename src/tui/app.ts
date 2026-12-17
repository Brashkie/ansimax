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

import { renderFrame } from '../buffer/index.js';
import { matchKey, parseKeys, parseMouse } from '../input/index.js';
import { cursor } from '../utils/ansi.js';
import type { KeyEvent } from '../input/index.js';
import { effect, flushEffects } from './signal.js';
import { layoutTree, nodeAt, walkSpecs } from './component.js';
import { createGestureTracker, type Gesture, type GestureOptions } from './gestures.js';
import type { Dispose } from './signal.js';
import type { LaidOutNode, NodeSpec, NodeMouseEvent, EventResult } from './component.js';

/** Where an app reads its keys from. */
export interface AppInput {
  isTTY?: boolean;
  setRawMode?: (mode: boolean) => void;
  resume?: () => void;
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

const dimension = (
  given: number | undefined, fromStream: number | undefined, fallback: number,
): number => {
  for (const candidate of [given, fromStream]) {
    if (Number.isFinite(candidate) && (candidate as number) > 0) {
      return Math.trunc(candidate as number);
    }
  }
  return fallback;
};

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
  const interactive = input.isTTY === true;
  // With no terminal the app renders once and finishes, so the escapes that
  // hide the cursor, enable mouse reporting and erase the frame have nothing
  // to act on and would only be noise in a redirected stream.
  const snapshot = !interactive && opts.stopWithoutTTY !== false;

  let focusedId: string | null = null;
  let previous: string[] = [];
  let laidOut: LaidOutNode[] = [];
  let focusableNodes: LaidOutNode[] = [];
  let settled = false;
  let stopRender: Dispose | null = null;
  let listener: ((...args: unknown[]) => void) | null = null;
  let resizeListener: (() => void) | null = null;
  const mountTeardowns: Dispose[] = [];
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
    const result = layoutTree(opts.root, { width, height }, focusedId);
    laidOut = result.nodes;
    focusableNodes = result.focusable;

    // Focus has to land somewhere before the first key arrives, and the tree
    // is the only thing that knows what is focusable.
    if (focusedId === null && focusableNodes.length > 0) {
      const first = focusableNodes[0] as LaidOutNode;
      if (typeof first.spec.id === 'string') {
        focusedId = first.spec.id;
        // Re-lay out, so the node that just took focus draws as focused.
        const refocused = layoutTree(opts.root, { width, height }, focusedId);
        laidOut = refocused.nodes;
        focusableNodes = refocused.focusable;
        result.lines = refocused.lines;
      }
    }

    // In snapshot mode the frame is text in a file, not an update to a
    // screen: `renderFrame` would emit cursor moves to place each row, which
    // mean nothing to a stream and everything to whoever reads it back.
    emit(snapshot
      ? result.lines.join('\n')
      : renderFrame(previous, result.lines, { scroll: opts.scroll === true }));
    previous = result.lines;
  };

  const teardown = (): void => {
    if (stopRender) {
      stopRender();
      stopRender = null;
    }
    if (listener) {
      input.removeListener('data', listener);
      listener = null;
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
    for (const fn of mountTeardowns.splice(0)) {
      try {
        fn();
      } catch {
        /* one component's teardown must not block the rest */
      }
    }
    if (snapshot) {
      // The frame is the output. Leave it, and touch nothing that only means
      // something to a terminal — raw mode was never set here either.
      if (previous.length > 0) emit('\n');
      return;
    }
    if (wantsMouse) emit(`\x1b[?${trackingMode}l\x1b[?1006l`);
    try {
      input.setRawMode?.(false);
    } catch {
      /* not a TTY, or already restored */
    }
    if (opts.keep !== true && previous.length > 0) {
      // Walk back up over the frame and clear it, so the shell prompt returns
      // to where it was rather than below a wall of text.
      emit(`\r${cursor.up(previous.length - 1)}\x1b[J`);
    } else if (previous.length > 0) {
      emit('\n');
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
      if (bindings) {
        for (const binding of Object.keys(bindings)) {
          if (!matchKey(event, binding)) continue;
          const handler = bindings[binding];
          if (typeof handler !== 'function') continue;
          if (handler(event) === true) return true;
        }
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

  const deliverGesture = (gesture: Gesture): boolean => {
    // The target was recorded when the gesture began, which for a drag is
    // the node the press landed on rather than whatever is under the pointer
    // now. Finding it again by coordinates would undo the capture.
    const owner = gesture.target as LaidOutNode | null;
    if (owner === null) return false;
    const pick = gesture.type === 'hover' ? (node: LaidOutNode) => node.spec.onHover
      : gesture.type === 'click' ? (node: LaidOutNode) => node.spec.onClick
      : gesture.type === 'drag' ? (node: LaidOutNode) => node.spec.onDrag
      : null;
    if (pick === null) return false;
    return bubble(owner, pick as never, (node) => ({
      ...gesture,
      localX: gesture.at.x - node.rect.x,
      localY: gesture.at.y - node.rect.y,
    }));
  };

  const routeMouse = (sequence: string): boolean => {
    const event = parseMouse(sequence);
    if (event === null) return false;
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

    for (const gesture of gestures.feed(event, under, clock())) {
      if (deliverGesture(gesture)) handled = true;
    }
    return handled;
  };

  const focusAt = (index: number): void => {
    if (focusableNodes.length === 0) return;
    const count = focusableNodes.length;
    const wrapped = ((index % count) + count) % count;
    const target = focusableNodes[wrapped] as LaidOutNode;
    const id = target.spec.id;
    if (typeof id !== 'string' || id === focusedId) return;
    focusedId = id;
    redraw();
  };

  const currentFocusIndex = (): number =>
    focusableNodes.findIndex((n) => n.spec.id === focusedId);

  const handleChunk = (chunk: string): void => {
    if (settled) return;
    for (const sequence of splitForMouse(chunk)) {
      if (settled) return;
      if (wantsMouse && isMouseReport(sequence)) {
        routeMouse(sequence);
        continue;
      }
      for (const event of parseKeys(sequence)) {
        if (settled) return;
        if (exitOnCtrlC && event.ctrl && event.name === 'c') {
          settle(undefined);
          return;
        }
        // The application's own bindings come first: a quit key has to work
        // even when a widget would otherwise swallow it.
        let handled = false;
        const appKeys = opts.keys;
        if (appKeys) {
          for (const binding of Object.keys(appKeys)) {
            if (!matchKey(event, binding)) continue;
            const handler = appKeys[binding];
            if (typeof handler !== 'function') continue;
            if (handler(event) === true) {
              handled = true;
              break;
            }
            handled = true; // an app binding that matched consumed the key
            break;
          }
        }
        if (handled) continue;
        if (routeKey(event)) continue;
        if (tabFocus && event.name === 'tab') {
          if (event.shift) focusPrevious();
          else focusNext();
        }
      }
    }
    flushEffects();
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
  walkSpecs(opts.root, (spec) => {
    if (typeof spec.onMount !== 'function') return;
    const result = spec.onMount();
    if (typeof result === 'function') mountTeardowns.push(result);
  });

  if (!snapshot) {
    emit(cursor.hide());
    if (wantsMouse) emit(`\x1b[?${trackingMode}h\x1b[?1006h`);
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
        previous = [];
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
      return [...previous];
    },
    size(): { width: number; height: number } {
      return { width, height };
    },
  };
};

/** `\x1b[<` starts an SGR mouse report; `M` or `m` ends it. */
const isMouseReport = (sequence: string): boolean =>
  sequence.startsWith('\x1b[<') && /[Mm]$/.test(sequence);

/**
 * Split a chunk so mouse reports come out whole.
 *
 * `splitSequences` already keeps a CSI sequence intact, and an SGR mouse
 * report is one. Routing wants them separated from key sequences, so this
 * reuses that tokenizer and lets the caller tell the two apart.
 */
const splitForMouse = (chunk: string): string[] => {
  if (!chunk.includes('\x1b[<')) return [chunk];
  const out: string[] = [];
  let at = 0;
  while (at < chunk.length) {
    const start = chunk.indexOf('\x1b[<', at);
    if (start < 0) {
      out.push(chunk.slice(at));
      break;
    }
    if (start > at) out.push(chunk.slice(at, start));
    const match = /^\x1b\[<[0-9;]*[Mm]/.exec(chunk.slice(start));
    if (match === null) {
      out.push(chunk.slice(start));
      break;
    }
    out.push(match[0]);
    at = start + match[0].length;
  }
  return out.filter((part) => part !== '');
};

/**
 * ansimax/tui/pilot — driving an application from a test.
 *
 * An app takes its input and output as arguments, so testing one was always
 * possible; it took thirty lines of fake streams and knowing that Up is
 * `\x1b[A`. This is those thirty lines. It types, clicks and pastes through the
 * real decoder and the real router, and reads back the real frame, so a test
 * that passes here has gone through everything a user would.
 *
 * @module
 * @since 1.14.0
 */

import { frameToSvg, type SvgOptions } from '../buffer/svg.js';
import { codedError, stripAnsi } from '../utils/helpers.js';
import { createApp, type App, type AppOptions } from './app.js';
import type { Rect } from './component.js';
import { flushEffects } from './signal.js';

/** @since 1.14.0 */
export interface PilotOptions extends Omit<AppOptions, 'input' | 'output'> {
  /** The terminal's size. Default 80 × 24. */
  width?: number;
  height?: number;
}

/** Where to click: a node by id, or a cell of the screen. @since 1.14.0 */
export type PilotTarget = string | { x: number; y: number };

/** @since 1.14.0 */
export interface Pilot<T = void> {
  readonly app: App<T>;
  /** Press keys, by the names bindings use: `'tab'`, `'ctrl+s'`, `'down'`, `'a'`. */
  press(...keys: string[]): void;
  /** Type text, one key per character. */
  type(text: string): void;
  /** Paste text, as a terminal with bracketed paste does. */
  paste(text: string): void;
  /**
   * Click a node or a cell. A node is clicked at its top left unless an
   * offset says otherwise.
   */
  click(target: PilotTarget, offset?: { x?: number; y?: number; count?: number }): void;
  /** Move the pointer over a node or a cell, with no button down. */
  hover(target: PilotTarget): void;
  /** Press on one cell, move to another and let go. */
  drag(from: PilotTarget, to: { x: number; y: number }): void;
  /** Turn the wheel over a node or a cell. */
  wheel(target: PilotTarget, direction: 'up' | 'down'): void;
  /** Resize the terminal. */
  resize(width: number, height: number): void;
  /** Let promises and timers that are due run, then draw. */
  settle(ms?: number): Promise<void>;
  /** The screen as text, without colours or trailing blanks. */
  text(): string;
  /** The screen as rows, colours included. */
  frame(): string[];
  /** The screen as an SVG picture, for a README or to compare with the last one. @since 1.14.1 */
  svg(options?: SvgOptions): string;
  /** Where a node is, or `null` when it is not in the tree. */
  rectOf(id: string): Rect | null;
  /** The bytes written since this was last called. */
  written(): string;
  stop(): void;
}

const NAMED: Readonly<Record<string, string>> = {
  up: '\x1b[A', down: '\x1b[B', right: '\x1b[C', left: '\x1b[D',
  home: '\x1b[H', end: '\x1b[F', insert: '\x1b[2~', delete: '\x1b[3~',
  pageup: '\x1b[5~', pagedown: '\x1b[6~',
  return: '\r', enter: '\r', tab: '\t', space: ' ', escape: '\x1b', backspace: '\x7f',
  f1: '\x1bOP', f2: '\x1bOQ', f3: '\x1bOR', f4: '\x1bOS', f5: '\x1b[15~', f6: '\x1b[17~',
  f7: '\x1b[18~', f8: '\x1b[19~', f9: '\x1b[20~', f10: '\x1b[21~', f11: '\x1b[23~', f12: '\x1b[24~',
};

/** What a terminal sends for a key, by the name a binding would use. */
const bytesFor = (binding: string): string => {
  const parts = binding.length === 1 ? [binding] : binding.split('+');
  const name = parts[parts.length - 1] as string;
  const mods = new Set(parts.slice(0, -1).map((m) => m.toLowerCase()));
  const plain = NAMED[name.toLowerCase()];
  if (plain === undefined && [...name].length !== 1) {
    throw codedError('ANSIMAX_PILOT_KEY', `ANSIMAX_PILOT_KEY: no key is called "${name}"`, 'range');
  }
  const shift = mods.has('shift');
  const ctrl = mods.has('ctrl');
  const meta = mods.has('meta') || mods.has('alt');

  if (plain?.startsWith('\x1b[') === true && mods.size > 0) {
    // xterm's modified form: `CSI 1 ; m A`, with one bit per modifier.
    const code = 1 + (shift ? 1 : 0) + (meta ? 2 : 0) + (ctrl ? 4 : 0);
    const body = plain.slice(2, -1);
    return `\x1b[${body === '' ? '1' : body};${code}${plain.slice(-1)}`;
  }
  if (shift && name === 'tab') return '\x1b[Z';
  let out = plain ?? (shift ? name.toUpperCase() : name);
  if (ctrl && out === name) out = String.fromCharCode(name.toUpperCase().charCodeAt(0) & 0x1f);
  return meta ? `\x1b${out}` : out;
};

/**
 * Run an application with no terminal, and act on it as a user would.
 *
 * Input takes effect before the call returns: signals are flushed and the
 * frame drawn, so the next line of the test can look at the screen. Only work
 * the application itself put off — a timer, a promise — needs {@link
 * Pilot.settle}.
 *
 * @example
 * ```js
 * import { createPilot, createInput, createButton } from 'ansimax';
 *
 * const name = createInput({ id: 'name' });
 * let greeting = '';
 * const greet = createButton({ id: 'go', label: 'Greet', onPress: () => {
 *   greeting = `Hello, ${name.value}`;
 * } });
 *
 * const pilot = createPilot({
 *   width: 30, height: 3,
 *   root: { width: 30, height: 3, children: [name.spec, greet.spec, { view: () => greeting }] },
 * });
 *
 * pilot.type('Ada');
 * pilot.click('go');
 * pilot.text();   // 'Ada\n[ Greet ]\nHello, Ada'
 * pilot.stop();
 * ```
 *
 * @since 1.14.0
 */
export const createPilot = <T = void>(options: PilotOptions): Pilot<T> => {
  const { width = 80, height = 24, ...rest } = options;
  let written = '';
  let feed: ((chunk: string) => void) | null = null;
  let resized: (() => void) | null = null;
  let clock = 0;

  const output = {
    columns: width,
    rows: height,
    write(chunk: string): void {
      written += chunk;
    },
    on(_event: string, listener: () => void): void {
      resized = listener;
    },
  };
  const input = {
    isTTY: true,
    on(_event: string, listener: (chunk: string) => void): void {
      feed = listener;
    },
    removeListener(): void {
      feed = null;
    },
  };

  const app = createApp<T>({
    // A lone ESC is a key here, not the start of something still arriving, and
    // time passes only when the test says so: two clicks are never a double
    // click by accident.
    escapeDelay: 0,
    mouse: 'motion',
    now: () => clock,
    ...rest,
    input: input as unknown as NonNullable<AppOptions['input']>,
    output: output as unknown as NonNullable<AppOptions['output']>,
  });

  const send = (bytes: string): void => {
    feed?.(bytes);
    flushEffects();
  };

  const pointAt = (target: PilotTarget, offset: { x?: number; y?: number } = {}): { x: number; y: number } => {
    let origin: { x: number; y: number };
    if (typeof target === 'string') {
      const rect = app.rectOf(target);
      if (rect === null) {
        throw codedError('ANSIMAX_PILOT_NODE', `ANSIMAX_PILOT_NODE: no node has the id "${target}"`, 'range');
      }
      origin = rect;
    } else origin = target;
    return { x: origin.x + (offset.x ?? 0), y: origin.y + (offset.y ?? 0) };
  };
  const mouse = (button: number, at: { x: number; y: number }, up = false): void => {
    send(`\x1b[<${button};${at.x + 1};${at.y + 1}${up ? 'm' : 'M'}`);
  };

  return {
    app,
    press(...keys: string[]): void {
      for (const key of keys) send(bytesFor(key));
    },
    type(text: string): void {
      for (const char of text) send(char === '\n' ? '\r' : char);
    },
    paste(text: string): void {
      send(`\x1b[200~${text}\x1b[201~`);
    },
    click(target, offset = {}): void {
      const at = pointAt(target, offset);
      clock += 1000;
      for (let i = 0; i < Math.max(1, offset.count ?? 1); i++) {
        mouse(0, at);
        mouse(0, at, true);
        clock += 10;
      }
    },
    hover(target): void {
      mouse(35, pointAt(target));
    },
    drag(from, to): void {
      clock += 1000;
      mouse(0, pointAt(from));
      mouse(32, to);
      mouse(0, to, true);
    },
    wheel(target, direction): void {
      mouse(direction === 'up' ? 64 : 65, pointAt(target));
    },
    resize(columns: number, rows: number): void {
      output.columns = columns;
      output.rows = rows;
      resized?.();
    },
    async settle(ms = 0): Promise<void> {
      await new Promise((resolve) => setTimeout(resolve, ms));
      flushEffects();
      app.redraw();
    },
    text: () => app.frame().map((row) => stripAnsi(row).trimEnd()).join('\n').trimEnd(),
    frame: () => app.frame(),
    svg: (svgOptions) => frameToSvg(app.frame(), svgOptions),
    rectOf: (id) => app.rectOf(id),
    written(): string {
      const out = written;
      written = '';
      return out;
    },
    stop: () => app.stop(),
  };
};

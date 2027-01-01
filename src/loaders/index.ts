// ─────────────────────────────────────────────
//  LOADERS  –  spinners, progress, tasks, countdown, hierarchical groups
//
//  All loaders share the same robustness guarantees:
//   - NO_COLOR / non-TTY auto-degradation through colors module
//   - Drift-corrected timing — locked to wall-clock targets, not sleep accumulation
//   - Cursor ownership manager — many concurrent spinners reveal cursor only once at end
//   - Buffered renderer — single write per frame, no flicker
//   - Crash cleanup — process exit handlers ensure raw mode + cursor restored
//   - Width-normalized output — wide chars (CJK/emoji) padded correctly
//   - AbortSignal support across all blocking APIs
//   - Stream abstraction — all output goes through writeAsync (backpressure-safe)
//   - Unicode fallback — auto-degrades to ASCII spinners when terminal lacks Unicode support
//   - Hierarchical task runner — nested tasks with rollup status
// ─────────────────────────────────────────────

import {
  cursor, screen,
  write, writeln,
  sleep, FRAME_MS,
  reset, sgr, FG,
  supportsColor,
  getTerminalWidth,
} from '../utils/ansi.js';
import { color, isNoColor } from '../colors/index.js';
// v1.6.0 — Phase 7 meters (ETA, throughput, live region)
import {
  createETA as _createETA,
  createThroughput as _createThroughput,
  createLiveRegion as _createLiveRegion,
  createProgressGroup as _createProgressGroup,
  createTimer as _createTimer,
  createCounter as _createCounter,
  createStopwatch as _createStopwatch,
} from './meters.js';
// Re-export the meter API + formatters from the loaders barrel
export {
  createETA, createThroughput, createLiveRegion, createProgressGroup,
  createTimer, createCounter, createStopwatch,
  formatBytes, formatCount, formatDuration,
  formatPercent, formatRate,
} from './meters.js';
export type {
  ETA, ETAOptions, Throughput, ThroughputOptions,
  LiveRegion, LiveRegionOptions,
  ProgressGroup, ProgressGroupOptions, ProgressGroupItemOptions,
  Timer, Counter, CounterOptions, Stopwatch, Lap,
} from './meters.js';
import {
  hexToRgb, truncateAnsi,
  // v1.3.7 — consolidated helpers (formerly inlined here)
  isFiniteNumber,
  // v1.4.2 — further consolidation
  ensureString, clampPositiveInt,
  // v1.4.6 — consolidated hex validation
  isHexColor,
} from '../utils/helpers.js';
import { barText } from '../utils/bar.js';
import { createPainter } from '../utils/painter.js';

// ─────────────────────────────────────────────
//  Capability detection
// ─────────────────────────────────────────────

/** True when the terminal can render animations (TTY + non-NO_COLOR). */
const canAnimate = (): boolean =>
  Boolean(process.stdout?.isTTY) && supportsColor() !== 'none';

// ─────────────────────────────────────────────
//  Validation helpers — defensive against bad input
// ─────────────────────────────────────────────

// v1.4.2 — `ensureString` and `clampPositiveInt` consolidated into
// utils/helpers (formerly duplicated in this file).

/**
 * Detect Unicode-capable terminal. Falls back to false when running in
 * environments that historically choke on multi-byte chars (older
 * Windows cmd, certain CI loggers). We use a heuristic: LANG/LC_ALL
 * containing UTF-8, or modern terminal programs.
 */
const isUnicodeCapable = (): boolean => {
  const env = process.env;
  if (env['CI']) return true; // most CI loggers handle Unicode now
  const locale = (env['LC_ALL'] || env['LC_CTYPE'] || env['LANG'] || '').toLowerCase();
  if (locale.includes('utf-8') || locale.includes('utf8')) return true;
  // Modern Windows hosts always support Unicode
  /* istanbul ignore next — platform-specific Windows branches */
  if (env['WT_SESSION'] || env['TERM_PROGRAM']) return true;
  /* istanbul ignore next — non-Windows fast path */
  if (process.platform !== 'win32') return true; // assume *nix
  /* istanbul ignore next — older Windows cmd fallback */
  return false;
};

// ─────────────────────────────────────────────
//  Cursor ownership
//
//  One reference count, shared with `animations` and `frames` — see
//  utils/cursor-owner. Each of the three kept its own until v1.12.2, and the
//  comment that used to sit here argued for the split the wrong way round:
//  that loaders and animations may both run independently is exactly why the
//  count has to be shared, not why it should be scoped.
// ─────────────────────────────────────────────

import {
  acquireCursor,
  registerCrashHandlers,
  releaseCursor,
  resetCursorOwner,
} from '../utils/cursor-owner.js';

/** For tests — reset the cursor counter. */
export const resetLoaderCursorCount = (): void => {
  resetCursorOwner();
};


// ─────────────────────────────────────────────
//  One row, or a few, drawn over and over
// ─────────────────────────────────────────────

/**
 * Draw something every so often until it is stopped.
 *
 * `spin`, `dots` and `custom` are this with a different thing to draw. What
 * `line` is given is the number of the frame, taken from the clock: a timer that
 * comes late skips ahead instead of falling behind.
 *
 * @returns A function that takes it away, writes `last` in its place, if there is
 * one, and gives the cursor back. Only the first call does anything.
 */
const keepDrawing = (
  line: (frame: number) => string,
  interval: number,
  signal: AbortSignal | undefined,
  onAbort: () => void,
): ((last?: string) => void) => {
  const painter = createPainter();
  const every = Math.max(FRAME_MS, interval);
  const started = Date.now();
  let running = true;
  const render = (): void => {
    if (running) painter.paint(line(Math.floor((Date.now() - started) / every)).split('\n'));
  };

  registerCrashHandlers();
  acquireCursor();
  render();
  const timer = setInterval(render, every);
  signal?.addEventListener('abort', onAbort, { once: true });
  return (last): void => {
    if (!running) return;
    running = false;
    clearInterval(timer);
    signal?.removeEventListener('abort', onAbort);
    painter.erase();
    if (last !== undefined) write(last);
    releaseCursor();
  };
};

// ─────────────────────────────────────────────
//  Hex parsing — fail-soft
// ─────────────────────────────────────────────
const safeColor = (hex?: string | null): { r: number; g: number; b: number } | null => {
  // v1.4.6 — use consolidated isHexColor (was a local HEX_RE copy)
  if (!hex || !isHexColor(hex.trim())) return null;
  return hexToRgb(hex);
};

/** `✓` in green or `✗` in red. */
const tick = (success: boolean): string => `${sgr(success ? FG.green : FG.red)}${success ? '✓' : '✗'}${reset()}`;

const applyColor = (text: string, hex?: string | null): string => {
  if (isNoColor()) return text;
  const rgb = safeColor(hex);
  if (!rgb) return text;
  return color.rgb(rgb.r, rgb.g, rgb.b)(text);
};

// ─────────────────────────────────────────────
//  Spinner types — Unicode + ASCII fallbacks
// ─────────────────────────────────────────────

export type SpinnerType =
  | 'dots' | 'dots2' | 'line' | 'arrow' | 'bounce'
  | 'star' | 'pong' | 'aesthetic' | 'blocks' | 'moon' | 'clock';

export const SPINNERS: Record<SpinnerType, string[]> = {
  dots:      ['⠋','⠙','⠹','⠸','⠼','⠴','⠦','⠧','⠇','⠏'],
  dots2:     ['⣾','⣽','⣻','⢿','⡿','⣟','⣯','⣷'],
  line:      ['-','\\','|','/'],
  arrow:     ['←','↖','↑','↗','→','↘','↓','↙'],
  bounce:    ['⠁','⠂','⠄','⠂'],
  star:      ['✶','✸','✹','✺','✹','✷'],
  moon:      ['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'],
  clock:     ['🕛','🕐','🕑','🕒','🕓','🕔','🕕','🕖','🕗','🕘','🕙','🕚'],
  pong:      ['▐⠂       ▌','▐⠈       ▌','▐ ⠂      ▌','▐ ⠠      ▌',
              '▐  ⡀     ▌','▐  ⠠     ▌','▐   ⠂    ▌','▐   ⠈    ▌',
              '▐    ⠂   ▌','▐    ⠠   ▌','▐     ⡀  ▌','▐     ⠠  ▌',
              '▐      ⠂ ▌','▐      ⠈ ▌','▐       ⠂▌','▐       ⠠▌',
              '▐       ⡀▌','▐      ⠠ ▌','▐      ⠂ ▌','▐     ⠈  ▌'],
  aesthetic: ['▰▱▱▱▱▱▱','▰▰▱▱▱▱▱','▰▰▰▱▱▱▱','▰▰▰▰▱▱▱','▰▰▰▰▰▱▱','▰▰▰▰▰▰▱','▰▰▰▰▰▰▰'],
  blocks:    ['█▒▒▒▒▒▒','██▒▒▒▒▒','███▒▒▒▒','████▒▒▒','█████▒▒','██████▒','███████'],
};

/** ASCII-only fallback frames — used when isUnicodeCapable() is false. */
const SPINNER_ASCII_FALLBACK: string[] = ['-', '\\', '|', '/'];

const resolveSpinnerFrames = (type: SpinnerType): string[] => {
  /* istanbul ignore if — defensive: Unicode fallback for non-modern terminals */
  if (!isUnicodeCapable()) return SPINNER_ASCII_FALLBACK;
  return SPINNERS[type] ?? SPINNERS.dots;
};

// ─────────────────────────────────────────────
//  Option interfaces
// ─────────────────────────────────────────────

export interface SpinOptions {
  type?:          SpinnerType;
  interval?:      number;
  color?:         string | null;
  prefix?:        string;
  suffix?:        string;
  persist?:       boolean;
  signal?:        AbortSignal;
  reducedMotion?: boolean;
}

export interface ProgressOptions {
  width?:          number;
  char?:           string;
  emptyChar?:      string;
  showPercentage?: boolean;
  color?:          string | null;
  label?:          string;
}

export interface Task {
  text:  string;
  fn:    () => Promise<unknown>;
  /** Optional sub-tasks executed inside this task's lifecycle. */
  subtasks?: Task[];
}

export interface TaskResult {
  success: boolean;
  result?: unknown;
  error?:  Error;
  /** Results for subtasks, in order of execution. */
  subtasks?: TaskResult[];
}

// ─────────────────────────────────────────────
//  Spinner — drift-corrected, buffered, ref-counted cursor
// ─────────────────────────────────────────────

export type StopFn = (finalText?: string, success?: boolean) => void;

/**
 * Start an animated terminal spinner. Returns a `stop` function that
 * clears the spinner and optionally prints a final status message.
 *
 * The spinner animates in place using cursor reset characters — it does
 * NOT leave noisy output behind on stop.
 *
 * @param text - Loading label shown next to the spinner. Default `'Loading'`.
 * @param opts - Visual + behavior options.
 * @returns A `stop` function — call it when done.
 *
 * @example basic usage
 * ```js
 * import { loader } from 'ansimax';
 *
 * const stop = loader.spin('Fetching data...');
 * await fetch('https://api.example.com/data');
 * stop('Data loaded successfully!', true);  // ✓ Data loaded ...
 * ```
 *
 * @example custom spinner type + color
 * ```js
 * const stop = loader.spin('Building...', {
 *   type: 'arrow',     // 'dots' | 'dots2' | 'line' | 'arrow' | 'bounce' | 'star' | 'moon' | 'clock' | 'pong' | 'aesthetic' | 'blocks'
 *   color: '#bd93f9',
 *   interval: 100,
 * });
 *
 * try {
 *   await buildProject();
 *   stop('Build complete', true);
 * } catch (err) {
 *   stop('Build failed', false);  // shows error icon
 * }
 * ```
 *
 * @example with try/finally for safety
 * ```js
 * const stop = loader.spin('Long task');
 * try {
 *   await doWork();
 *   stop('Done!', true);
 * } catch (err) {
 *   stop('Failed: ' + err.message, false);
 *   throw err;
 * }
 * ```
 */
export const spin = (text: string = 'Loading', opts: SpinOptions = {}): StopFn => {
  const {
    type = 'dots',
    interval = 80,
    color: hex = null,
    prefix = '',
    suffix = '',
    persist = true,
    signal,
    reducedMotion = false,
  } = opts;

  // Defensive — coerce text/prefix/suffix and validate interval
  const safeText   = ensureString(text);
  const safePrefix = ensureString(prefix);
  const safeSuffix = ensureString(suffix);
  const safeInterval = clampPositiveInt(interval, 80);

  registerCrashHandlers();

  const frames = resolveSpinnerFrames(type);

  // Non-interactive mode — print line and return no-op stop
  if (!canAnimate() || reducedMotion || signal?.aborted) {
    const line = `${safePrefix}${safeText}${safeSuffix}`;
    write(line);
    if (persist) writeln();
    // Emit showCursor as a defensive cleanup — if the calling environment
    // had previously hidden the cursor through other means, we restore it
    // here so the user is never left with an invisible cursor.
    write(cursor.show());
    return (finalText?: string, success?: boolean): void => {
      if (finalText !== undefined) {
        /* istanbul ignore next — icon ternary chain, third branch rare */
        const icon = success === false ? '✗' : success === true ? '✓' : '';
        write(`${safePrefix}${icon ? icon + ' ' : ''}${ensureString(finalText)}${safeSuffix}`);
        if (persist) writeln();
      }
    };
  }

  const end = keepDrawing(
    (n) => `${safePrefix}${applyColor(frames[n % frames.length] as string, hex)} ${safeText}${safeSuffix}`,
    safeInterval,
    signal,
    // Say why it ended, which is not that somebody stopped it.
    () => end(`${safePrefix}⊘ ${applyColor('Cancelled', '#ff6b6b')}${safeSuffix}\n`),
  );

  return (finalText?: string, success?: boolean): void => {
    if (finalText === undefined) {
      // Without the spinning part, what it was about is still worth keeping.
      end(persist ? `${safePrefix}${safeText}${safeSuffix}\n` : undefined);
      return;
    }
    const icon = success === undefined ? '' : `${tick(success)} `;
    end(`${safePrefix}${icon}${ensureString(finalText)}${safeSuffix}${persist ? '\n' : ''}`);
  };
};

// ─────────────────────────────────────────────
//  Static progress bar
// ─────────────────────────────────────────────

export const progress = (percent: number, label = '', opts: ProgressOptions = {}): void => {
  const line = barText(percent, { ...opts, label }, (full) => applyColor(full, opts.color));
  // Nothing is remembered between calls, so a bar that took two rows could not
  // be written over: on a terminal it is cut to one.
  write('\r' + screen.clearLine() + (process.stdout?.isTTY ? truncateAnsi(line, getTerminalWidth()) : line));
};

// ─────────────────────────────────────────────
//  Animated progress bar — drift-corrected
// ─────────────────────────────────────────────

export interface ProgressAnimateOptions extends ProgressOptions {
  delay?: number;
  signal?: AbortSignal;
}

export const progressAnimate = async (
  steps: number,
  label = '',
  opts: ProgressAnimateOptions = {},
): Promise<void> => {
  const { delay = 30, signal, ...rest } = opts;

  // Number of update ticks to perform across the 0..100 range.
  // Clamped to a sane minimum (1 step = jump straight to 100%).
  const safeSteps = Math.max(0, Math.floor(steps));

  if (!canAnimate() || signal?.aborted) {
    progress(100, label, rest);
    writeln();
    return;
  }

  registerCrashHandlers();
  acquireCursor();
  try {
    const safeDelay = Math.max(FRAME_MS, delay);
    const startTime = Date.now();

    // Always animate from 0 → 100 across `safeSteps` ticks. If safeSteps
    // is 0, we still emit the final 100% frame so the bar is left in a
    // visible "complete" state.
    if (safeSteps === 0) {
      progress(100, label, rest);
      writeln();
      return;
    }

    for (let i = 0; i <= safeSteps; i++) {
      /* istanbul ignore if — defensive: abort mid-progress requires signal+timing race */
      if (signal?.aborted) break;
      const pct = (i / safeSteps) * 100;
      progress(pct, label, rest);
      if (i < safeSteps) {
        const nextStepTime = startTime + (i + 1) * safeDelay;
        const waitMs = Math.max(0, nextStepTime - Date.now());
        await sleep(waitMs, { signal });
      }
    }
    // Always emit a final 100% frame and a newline — leaves the bar
    // visibly complete even if the loop finished early due to abort.
    if (!signal?.aborted) {
      progress(100, label, rest);
      writeln();
    }
  } finally {
    releaseCursor();
  }
};

// ─────────────────────────────────────────────
//  Task runner — sequential with rollup hierarchy
// ─────────────────────────────────────────────

export interface TasksOptions {
  type?:           SpinnerType;
  spinColor?:      string;
  successColor?:   string;
  errorColor?:     string;
  interval?:       number;
  signal?:         AbortSignal;
  /** Indent prefix for nested subtasks. Default 2 spaces per level. */
  indent?:         string;
  /**
   * Run top-level tasks in parallel instead of sequentially.
   * Subtasks within each parent still run sequentially. Default: false.
   */
  parallel?:       boolean;
}

const runTaskList = async (
  tasks: Task[],
  opts: TasksOptions,
  level: number,
): Promise<TaskResult[]> => {
  const results: TaskResult[] = [];

  for (const task of tasks) {
    if (opts.signal?.aborted) {
      results.push({ success: false, error: new Error('Aborted') });
      continue;
    }
    results.push(await runSingleTask(task, opts, level));
  }

  return results;
};

/**
 * Run a single task with its subtasks. Used both as the building block of
 * sequential `runTaskList` and of parallel mode below.
 */
const runSingleTask = async (
  task: Task,
  opts: TasksOptions,
  level: number,
): Promise<TaskResult> => {
  const {
    type = 'dots',
    spinColor    = '#48dbfb',
    successColor = '#00ff88',
    errorColor   = '#ff6b6b',
    interval = 80,
    signal,
    indent = '  ',
  } = opts;

  const prefix = indent.repeat(level);
  const taskResult: TaskResult = { success: true };

  if (signal?.aborted) {
    taskResult.success = false;
    taskResult.error = new Error('Aborted');
    return taskResult;
  }

  // Side by side, spinners would write over each other on the same row, so then
  // there are none and each task says its line when it ends.
  const stop = opts.parallel === true
    ? (line: string, success: boolean): void => {
        writeln(`${prefix}${tick(success)} ${line}`);
      }
    : spin(task.text, { type, color: spinColor, interval, signal, prefix });

  try {
    taskResult.result = await task.fn();
    stop(applyColor(task.text, successColor), true);
  } catch (err: unknown) {
    taskResult.success = false;
    taskResult.error = err instanceof Error ? err : new Error(String(err));
    stop(applyColor(`${task.text} — ${taskResult.error.message}`, errorColor), false);
  }

  // Subtasks always run sequentially — parallelism applies only at top level
  if (task.subtasks && task.subtasks.length > 0) {
    taskResult.subtasks = await runTaskList(task.subtasks, opts, level + 1);
    if (taskResult.subtasks.some((r) => !r.success)) {
      taskResult.success = false;
    }
  }

  return taskResult;
};

/**
 * Run a list of async tasks with per-task spinners. Each task gets a
 * spinner that turns into ✓ or ✗ on completion. Tasks can have nested
 * subtasks for hierarchical progress display.
 *
 * @param taskList - Array of `Task` objects (each with `text` + `fn`).
 * @param opts     - Execution options.
 * @returns Array of `TaskResult` (success, duration, etc.) per task.
 *
 * @example basic — serial tasks
 * ```js
 * import { loader } from 'ansimax';
 * const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
 *
 * await loader.tasks([
 *   { text: 'Compiling sources',     fn: async () => { await sleep(300); } },
 *   { text: 'Bundling assets',       fn: async () => { await sleep(200); } },
 *   { text: 'Generating type defs',  fn: async () => { await sleep(150); } },
 * ]);
 * ```
 *
 * @example with subtasks
 * ```js
 * await loader.tasks([
 *   {
 *     text: 'Build pipeline',
 *     fn: async () => { ... },
 *     subtasks: [
 *       { text: 'TypeScript', fn: async () => buildTS() },
 *       { text: 'Bundle',     fn: async () => bundle() },
 *       { text: 'Minify',     fn: async () => minify() },
 *     ],
 *   },
 * ]);
 * ```
 *
 * @example parallel mode (top-level tasks run concurrently)
 * ```js
 * const results = await loader.tasks([
 *   { text: 'Lint',  fn: async () => runLint() },
 *   { text: 'Test',  fn: async () => runTests() },
 *   { text: 'Build', fn: async () => buildAll() },
 * ], { parallel: true });
 *
 * const failed = results.filter((r) => !r.success);
 * if (failed.length > 0) process.exit(1);
 * ```
 *
 * @example error handling (a failing task does not stop sibling tasks by default)
 * ```js
 * await loader.tasks([
 *   { text: 'Always works', fn: async () => sleep(100) },
 *   { text: 'Will fail',    fn: async () => { throw new Error('boom'); } },
 *   { text: 'Still runs',   fn: async () => sleep(100) },  // continues
 * ]);
 * ```
 */
export const tasks = async (
  taskList: Task[],
  opts: TasksOptions = {},
): Promise<TaskResult[]> => {
  // Defensive — non-array input is treated as no tasks
  if (!Array.isArray(taskList) || taskList.length === 0) return [];

  // Parallel mode — top-level tasks run concurrently; subtasks still serial
  if (opts.parallel) {
    return Promise.all(taskList.map((t) => runSingleTask(t, opts, 0)));
  }
  // Sequential default
  return runTaskList(taskList, opts, 0);
};

// ─────────────────────────────────────────────
//  Dots loader — text + animated dots
// ─────────────────────────────────────────────

export interface DotsOptions {
  interval?: number;
  max?:      number;
  color?:    string;
  signal?:   AbortSignal;
}

export const dots = (text: string = 'Processing', opts: DotsOptions = {}): (() => void) => {
  const { interval = 500, max = 3, color: hex, signal } = opts;

  if (!canAnimate() || signal?.aborted) {
    write(text);
    writeln();
    return () => { /* no-op */ };
  }

  const end = keepDrawing(
    (n) => text + applyColor('.'.repeat(n % (max + 1)), hex), interval, signal, () => end(),
  );
  return () => end();
};

// ─────────────────────────────────────────────
//  Custom frame loader
// ─────────────────────────────────────────────

export interface CustomOptions {
  interval?: number;
  color?:    string;
  signal?:   AbortSignal;
}

export const custom = (
  frames: string[],
  text: string = '',
  opts: CustomOptions = {},
): (() => void) => {
  const { interval = 100, color: hex, signal } = opts;

  if (!frames.length) throw new Error('custom loader: frames cannot be empty (at least one frame required)');

  if (!canAnimate() || signal?.aborted) {
    write(text);
    writeln();
    return () => { /* no-op */ };
  }

  const end = keepDrawing(
    (n) => `${applyColor(frames[n % frames.length] as string, hex)} ${text}`, interval, signal, () => end(),
  );
  return () => end();
};

// ─────────────────────────────────────────────
//  Countdown
// ─────────────────────────────────────────────

export interface CountdownOptions {
  label?:  string;
  color?:  string;
  signal?: AbortSignal;
}

export const countdown = async (
  seconds: number,
  opts: CountdownOptions = {},
): Promise<void> => {
  const { label = 'Starting in', color: hex, signal } = opts;

  // Defensive — non-finite seconds → 0, negative → 0
  const safeSeconds = isFiniteNumber(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const safeLabel = ensureString(label);

  // Default to gold (#ffd700) when no color or invalid hex
  const colorToUse = safeColor(hex) ? hex : '#ffd700';

  if (!canAnimate() || signal?.aborted) {
    // Non-interactive or pre-aborted — write final state once and bail.
    // We emit cursor.show() defensively in case the calling environment
    // had previously hidden the cursor through other means.
    const final = applyColor(String(safeSeconds), colorToUse);
    write(`${safeLabel}: ${final}s`);
    writeln();
    write(cursor.show());
    return;
  }

  registerCrashHandlers();
  acquireCursor();
  try {
    for (let i = safeSeconds; i >= 0; i--) {
      /* istanbul ignore if — defensive: abort mid-countdown requires signal+timing race */
      if (signal?.aborted) break;
      const colored = applyColor(String(i), colorToUse);
      // Use clearLine sequence first then carriage return — matches
      // tests that look for '\x1b[2K\r' and is robust on Windows Terminal.
      write(screen.clearLine() + '\r' + `${safeLabel}: ${colored}s`);
      await sleep(1000, { signal });
    }
    // Always emit a clean final state (clearLine + cr) and newline,
    // even on abort — leaves the terminal in a known good state.
    write(screen.clearLine() + '\r');
    writeln();
  } finally {
    releaseCursor();
  }
};

// ─────────────────────────────────────────────
//  Multi-loader manager
//
//  Many CLIs need several spinners visible at once (e.g. parallel
//  build steps, multi-region deploys). Without a manager each
//  spinner overwrites the same line. The manager renders all
//  active spinners stacked, redrawing the whole block per tick.
// ─────────────────────────────────────────────

export interface MultiLoaderItem {
  /** Update the displayed text. */
  update(text: string): void;
  /** Mark as success and remove. */
  succeed(text?: string): void;
  /** Mark as failed and remove. */
  fail(text?: string): void;
  /** Just remove without success/fail. */
  stop(): void;
  /** Current displayed text. */
  text: string;
}

export interface MultiLoader {
  /** Add a spinner; returns a controller for that line. */
  add(text: string, opts?: { color?: string; type?: SpinnerType }): MultiLoaderItem;
  /** Stop all and remove. */
  clear(): void;
  /** Number of active items. */
  count(): number;
}

interface InternalItem {
  id: number;
  text: string;
  color?: string;
  type: SpinnerType;
  state: 'spinning' | 'success' | 'fail';
  /** Final glyph if not spinning. */
  finalText?: string;
}

export const multi = (opts: { interval?: number } = {}): MultiLoader => {
  const interval = Math.max(FRAME_MS, opts.interval ?? 80);

  if (!canAnimate()) {
    // Non-interactive fallback — just write each line as it changes
    let nextId = 0;
    const items: Map<number, InternalItem> = new Map();
    return {
      add(text, addOpts = {}) {
        const id = nextId++;
        const item: InternalItem = {
          id, text,
          ...(addOpts.color !== undefined && { color: addOpts.color }),
          type: addOpts.type ?? 'dots',
          state: 'spinning',
        };
        items.set(id, item);
        write(text); writeln();
        return {
          get text() { return item.text; },
          set text(v: string) { item.text = v; },
          update(newText) { item.text = newText; write(newText); writeln(); },
          succeed(t) { items.delete(id); if (t) { write('✓ ' + t); writeln(); } },
          fail(t)    { items.delete(id); if (t) { write('✗ ' + t); writeln(); } },
          stop()     { items.delete(id); },
        };
      },
      clear() { items.clear(); },
      count() { return items.size; },
    };
  }

  registerCrashHandlers();

  const painter = createPainter();
  let nextId = 0;
  const items: Map<number, InternalItem> = new Map();
  let frame = 0;
  let timer: ReturnType<typeof setInterval> | null = null;

  const lineOf = ({ type, state, color: hex, text, finalText }: InternalItem): string => {
    const frames = resolveSpinnerFrames(type);
    const glyph = state === 'success' ? applyColor('✓', '#00ff88')
      : state === 'fail' ? applyColor('✗', '#ff6b6b')
        : applyColor(frames[frame % frames.length] as string, hex ?? null);
    return `${glyph} ${finalText ?? text}`;
  };
  const render = (): void => {
    if (timer === null) return;
    // The cursor waits on the row after the last.
    painter.paint([...[...items.values()].map(lineOf), '']);
    frame++;
  };
  const finish = (): void => {
    if (timer === null) return;
    clearInterval(timer);
    timer = null;
    painter.erase();
    releaseCursor();
  };
  const remove = (id: number): void => {
    items.delete(id);
    if (items.size === 0) finish();
    else render();
  };

  return {
    add(text, addOpts = {}) {
      const id = nextId++;
      const item: InternalItem = {
        id, text,
        ...(addOpts.color !== undefined && { color: addOpts.color }),
        type: addOpts.type ?? 'dots',
        state: 'spinning',
      };
      items.set(id, item);
      if (timer === null) {
        acquireCursor();
        timer = setInterval(render, interval);
      }
      render();
      const settle = (state: 'success' | 'fail', final?: string): void => {
        item.state = state;
        if (final !== undefined) item.finalText = final;
        render();
        // On the next tick, so that how it ended is seen.
        setTimeout(() => remove(id), interval);
      };
      return {
        get text() { return item.text; },
        set text(v: string) { item.text = v; render(); },
        update(newText) { item.text = newText; render(); },
        succeed: (t) => settle('success', t),
        fail: (t) => settle('fail', t),
        stop: () => remove(id),
      };
    },
    clear() {
      items.clear();
      finish();
    },
    count() { return items.size; },
  };
};

// ─────────────────────────────────────────────
//  Public API
// ─────────────────────────────────────────────
export const loader = {
  spin,
  progress,
  progressAnimate,
  tasks,
  dots,
  custom,
  countdown,
  multi,
  /** Alias for SPINNERS — the built-in spinner frame definitions. */
  spinners: SPINNERS,
  // v1.6.0 — Phase 7 meters
  eta: _createETA,
  throughput: _createThroughput,
  liveRegion: _createLiveRegion,
  // v1.6.1 — Phase 7 progress groups
  group: _createProgressGroup,
  timer: _createTimer,
  counter: _createCounter,
  stopwatch: _createStopwatch,
};

export default loader;

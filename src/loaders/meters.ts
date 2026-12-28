// ─────────────────────────────────────────────
//  ansimax/loaders/meters — Phase 7 additions
//
//  v1.6.0 — three progress-ecosystem tools:
//    - createETA()        rolling-average time-remaining estimator
//    - createThroughput() bytes/sec or ops/sec with auto-scaling units
//    - createLiveRegion() flicker-free multi-line region (redraw only
//                          the lines that changed)
//
//  All are pure/testable: they compute strings and expose small control
//  surfaces; they do not own timers. The caller drives them.
// ─────────────────────────────────────────────

import { write } from '../utils/ansi.js';
import { clamp01 } from '../utils/math.js';

// ─────────────────────────────────────────────
//  Unit formatting
// ─────────────────────────────────────────────

const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'] as const;
const SI_UNITS = ['', 'K', 'M', 'B', 'T'] as const;

/**
 * Format a byte count with an auto-scaled binary unit (1024-based).
 * `1536` → `"1.5 KB"`, `0` → `"0 B"`.
 *
 * @since 1.6.0
 */
export const formatBytes = (bytes: number, decimals = 1): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const k = 1024;
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), BYTE_UNITS.length - 1);
  const value = bytes / Math.pow(k, i);
  // Whole bytes never show decimals.
  const d = i === 0 ? 0 : decimals;
  return `${value.toFixed(d)} ${BYTE_UNITS[i]}`;
};

/**
 * Format a plain count with an auto-scaled SI-style suffix (1000-based).
 * `1500` → `"1.5K"`, `2_000_000` → `"2.0M"`.
 *
 * @since 1.6.0
 */
export const formatCount = (n: number, decimals = 1): string => {
  if (!Number.isFinite(n) || n <= 0) return '0';
  const k = 1000;
  const i = Math.min(Math.floor(Math.log(n) / Math.log(k)), SI_UNITS.length - 1);
  if (i === 0) return String(Math.round(n));
  return `${(n / Math.pow(k, i)).toFixed(decimals)}${SI_UNITS[i]}`;
};

/**
 * Format a duration in milliseconds as a compact human string.
 * `1500` → `"1.5s"`, `65000` → `"1m 5s"`, `3_600_000` → `"1h 0m"`.
 *
 * @since 1.6.0
 */
export const formatDuration = (ms: number): string => {
  if (!Number.isFinite(ms) || ms < 0) return '—';
  const s = ms / 1000;
  if (s < 1) return `${Math.round(ms)}ms`;
  if (s < 60) return `${s.toFixed(1)}s`;
  const m = Math.floor(s / 60);
  const rs = Math.round(s % 60);
  if (m < 60) return `${m}m ${rs}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
};

/**
 * Format a `[0,1]` fraction as a percentage string. `0.5` → `"50%"`,
 * `0.1234` → `"12.3%"` at `decimals = 1`. Values are clamped to `[0,1]`;
 * non-finite input returns `"—"`.
 *
 * @since 1.6.5
 */
export const formatPercent = (fraction: number, decimals = 0): string => {
  if (!Number.isFinite(fraction)) return '—';
  const clamped = Math.max(0, Math.min(1, fraction));
  return `${(clamped * 100).toFixed(decimals)}%`;
};

/**
 * Format a per-second rate with an auto-scaled unit and a `/s` suffix.
 * `unit: 'bytes'` (default) → `"1.5 MB/s"`; `unit: 'count'` → `"1.5K/s"`;
 * a custom `unit` string is appended verbatim → `formatRate(1200, 'req')`
 * → `"1.2K req/s"`. Non-finite or negative input returns `"—"`.
 *
 * @since 1.6.5
 */
export const formatRate = (perSecond: number, unit: 'bytes' | 'count' | string = 'bytes'): string => {
  if (!Number.isFinite(perSecond) || perSecond < 0) return '—';
  if (unit === 'bytes') return `${formatBytes(perSecond)}/s`;
  if (unit === 'count') return `${formatCount(perSecond)}/s`;
  return `${formatCount(perSecond)} ${unit}/s`;
};

// ─────────────────────────────────────────────
//  ETA estimator — rolling average of recent rate
// ─────────────────────────────────────────────

export interface ETAOptions {
  /** Total work units to complete (e.g. total bytes, total items). */
  total: number;
  /**
   * How many recent samples to average over. Larger = smoother but slower
   * to react to speed changes. Default `10`. (Used by the `'window'`
   * smoothing mode.)
   */
  window?: number;
  /**
   * Rate-smoothing strategy:
   * - `'window'` (default) — simple rolling average over `window` samples;
   *   robust to short spikes but slow to react to sustained speed changes.
   * - `'ema'` — exponential moving average of the instantaneous rate;
   *   reacts faster to real speed changes while still filtering jitter.
   * - `'linear'` — least-squares linear regression over the `window` samples;
   *   the fitted slope is the rate. Uses every sample (not just the endpoints
   *   like `'window'`), so it rides through jitter and noisy mid-samples while
   *   still tracking a sustained trend. (v1.7.6)
   *
   * @since 1.6.5
   */
  smoothing?: 'window' | 'ema' | 'linear';
  /**
   * EMA smoothing factor in `(0,1]`, used when `smoothing: 'ema'`. Higher =
   * more responsive (weights recent samples more); lower = smoother. Default
   * `0.3`.
   *
   * @since 1.6.5
   */
  alpha?: number;
  /** The clock, in milliseconds. Default `Date.now`. @since 1.15.0 */
  now?: () => number;
}

export interface ETA {
  /** Record progress: `current` is the absolute completed amount so far. */
  update(current: number): void;
  /** Estimated milliseconds remaining, or `Infinity` if not yet estimable. */
  remainingMs(): number;
  /** Human-readable remaining time (`formatDuration`), or `"—"`. */
  eta(): string;
  /** Current smoothed rate in units/second. */
  rate(): number;
  /** Fraction complete in `[0,1]`. */
  progress(): number;
  /** Reset all samples (e.g. to reuse the estimator). */
  reset(): void;
}

/**
 * A rolling-average ETA estimator. Feed it the absolute completed amount
 * over time; it estimates the remaining time from the average rate across
 * the last `window` samples (robust to short spikes).
 *
 * @example
 * ```js
 * import { createETA } from 'ansimax';
 *
 * const eta = createETA({ total: 1000 });
 * // ...on each tick:
 * eta.update(downloadedSoFar);
 * process.stdout.write(`\rETA: ${eta.eta()} (${(eta.progress() * 100).toFixed(0)}%)`);
 * ```
 *
 * @since 1.6.0
 */
export const createETA = (opts: ETAOptions): ETA => {
  const total = Math.max(0, opts.total);
  const clock = typeof opts.now === 'function' ? opts.now : Date.now;
  const window = Math.max(2, Math.floor(opts.window ?? 10));
  const mode = opts.smoothing ?? 'window';
  // Clamp alpha into (0,1]; default 0.3 is a good responsiveness/smoothness balance.
  const alpha = Math.max(0.01, Math.min(1, opts.alpha ?? 0.3));
  // Ring buffer of { t: ms timestamp, value: absolute completed }.
  let samples: Array<{ t: number; value: number }> = [];
  let current = 0;
  // EMA state — the smoothed rate, and the previous sample for instantaneous rate.
  let emaRate = 0;
  let emaStarted = false;
  let prev: { t: number; value: number } | null = null;

  // Simple rolling-average rate over the sample window.
  const windowRate = (): number => {
    if (samples.length < 2) return 0;
    const first = samples[0]!;
    const last = samples[samples.length - 1]!;
    const dt = (last.t - first.t) / 1000; // seconds
    const dv = last.value - first.value;
    if (dt <= 0 || dv <= 0) return 0;
    return dv / dt;
  };

  // Least-squares regression rate: fit value = a + b·t over the window and
  // return the slope b (units/second). Uses every sample, so a noisy middle
  // point can't swing the estimate the way the endpoint-only window rate can.
  const linearRate = (): number => {
    const n = samples.length;
    if (n < 2) return 0;
    const t0 = samples[0]!.t;
    let sumT = 0, sumV = 0, sumTT = 0, sumTV = 0;
    for (const s of samples) {
      const t = (s.t - t0) / 1000; // seconds, relative for numeric stability
      sumT += t;
      sumV += s.value;
      sumTT += t * t;
      sumTV += t * s.value;
    }
    const denom = n * sumTT - sumT * sumT;
    if (denom <= 0) return 0;         // all samples at the same instant
    const slope = (n * sumTV - sumT * sumV) / denom;
    // Math.max(NaN, 0) is NaN, while this ternary yields 0. The guard is
    // deliberate: a non-finite slope must degrade to a zero rate rather
    // than poison every ETA downstream with NaN.
    // biome-ignore lint/complexity/useMathMinMax: Math.max is not equivalent on NaN
    return slope > 0 ? slope : 0;
  };

  const rate = (): number =>
    mode === 'ema' ? emaRate : mode === 'linear' ? linearRate() : windowRate();

  return {
    update(value: number): void {
      current = value;
      const now = clock();
      samples.push({ t: now, value });
      if (samples.length > window) samples = samples.slice(-window);

      // EMA: fold the instantaneous rate since the previous sample into the
      // smoothed estimate. Skip non-positive intervals/deltas (no progress).
      if (mode === 'ema' && prev) {
        const dt = (now - prev.t) / 1000;
        const dv = value - prev.value;
        if (dt > 0 && dv >= 0) {
          const instant = dv / dt;
          if (!emaStarted) { emaRate = instant; emaStarted = true; }
          else emaRate = alpha * instant + (1 - alpha) * emaRate;
        }
      }
      prev = { t: now, value };
    },
    remainingMs(): number {
      const r = rate();
      if (r <= 0) return Infinity;
      const remaining = Math.max(0, total - current);
      return (remaining / r) * 1000;
    },
    eta(): string {
      const ms = this.remainingMs();
      return Number.isFinite(ms) ? formatDuration(ms) : '—';
    },
    rate,
    progress(): number {
      if (total <= 0) return 0;
      return Math.max(0, Math.min(1, current / total));
    },
    reset(): void {
      samples = [];
      current = 0;
      emaRate = 0;
      emaStarted = false;
      prev = null;
    },
  };
};

// ─────────────────────────────────────────────
//  Throughput meter — rate with auto-scaling units
// ─────────────────────────────────────────────

export interface ThroughputOptions {
  /** `'bytes'` → B/s, KB/s… · `'ops'` → plain SI /s. Default `'bytes'`. */
  unit?: 'bytes' | 'ops';
  /** Samples to average over. Default `10`. */
  window?: number;
  /** Label for `'ops'` mode, e.g. `'req'` → `"1.2K req/s"`. Default `'ops'`. */
  opsLabel?: string;
}

export interface Throughput {
  /** Record the absolute cumulative amount processed so far. */
  update(cumulative: number): void;
  /** Current rate in units/second (raw number). */
  rate(): number;
  /** Formatted rate, e.g. `"1.5 MB/s"` or `"2.0K req/s"`. */
  format(): string;
  reset(): void;
}

/**
 * A throughput meter that reports a smoothed rate with auto-scaled units.
 * Feed it the cumulative amount processed; read `format()` for a display
 * string like `"1.5 MB/s"`.
 *
 * @example
 * ```js
 * import { createThroughput } from 'ansimax';
 *
 * const tp = createThroughput({ unit: 'bytes' });
 * // on each chunk:
 * tp.update(totalBytesReceived);
 * process.stdout.write(`\r${tp.format()}`);
 * ```
 *
 * @since 1.6.0
 */
export const createThroughput = (opts: ThroughputOptions = {}): Throughput => {
  const unit = opts.unit ?? 'bytes';
  const opsLabel = opts.opsLabel ?? 'ops';
  const window = Math.max(2, Math.floor(opts.window ?? 10));
  let samples: Array<{ t: number; value: number }> = [];

  const rate = (): number => {
    if (samples.length < 2) return 0;
    const first = samples[0]!;
    const last = samples[samples.length - 1]!;
    const dt = (last.t - first.t) / 1000;
    const dv = last.value - first.value;
    if (dt <= 0 || dv < 0) return 0;
    return dv / dt;
  };

  return {
    update(cumulative: number): void {
      samples.push({ t: Date.now(), value: cumulative });
      if (samples.length > window) samples = samples.slice(-window);
    },
    rate,
    format(): string {
      const r = rate();
      if (unit === 'bytes') return `${formatBytes(r)}/s`;
      return `${formatCount(r)} ${opsLabel}/s`;
    },
    reset(): void { samples = []; },
  };
};

// ─────────────────────────────────────────────
//  Live region — flicker-free multi-line redraw
// ─────────────────────────────────────────────

export interface LiveRegion {
  /**
   * Set the full list of lines. Only the lines that actually changed since
   * the last render are rewritten, avoiding a full-region flicker.
   */
  render(lines: string[]): void;
  /** Clear the region (erase all rendered lines). */
  clear(): void;
  /** Stop managing the region, leaving the last frame in place. */
  done(): void;
}

export interface LiveRegionOptions {
  /** Sink for output. Default writes to stdout. */
  out?: (s: string) => void;
}

/**
 * A flicker-free live region for multi-line progress output. Instead of
 * clearing and rewriting every line each frame, it diffs against the last
 * frame and only redraws the lines whose text changed — moving the cursor
 * up to each changed line, rewriting it, and returning to the bottom.
 *
 * @example
 * ```js
 * import { createLiveRegion } from 'ansimax';
 *
 * const region = createLiveRegion();
 * region.render(['task A: 10%', 'task B: 0%']);
 * // later — only the changed line is rewritten:
 * region.render(['task A: 100%', 'task B: 0%']);
 * region.done();
 * ```
 *
 * @since 1.6.0
 */
export const createLiveRegion = (opts: LiveRegionOptions = {}): LiveRegion => {
  const out = opts.out ?? ((s: string) => write(s));
  let prev: string[] = [];

  const moveUp = (n: number) => (n > 0 ? `\x1b[${n}A` : '');
  const moveDown = (n: number) => (n > 0 ? `\x1b[${n}B` : '');
  const clearLine = '\x1b[2K';
  const toCol0 = '\r';

  return {
    render(lines: string[]): void {
      const next = lines.slice();

      // First frame (or grew): print everything from the current cursor.
      if (prev.length === 0) {
        out(next.join('\n'));
        prev = next;
        return;
      }

      const maxLen = Math.max(prev.length, next.length);
      // We are positioned just after the last previously-printed line.
      // Cursor is on the line *after* the block (we ended with the last
      // line's text, no trailing newline), so line index `prev.length-1`
      // is where the cursor currently sits.
      const bottom = prev.length - 1;

      let buf = '';
      for (let i = 0; i < maxLen; i++) {
        const oldLine = prev[i];
        const newLine = next[i] ?? '';
        if (oldLine === newLine) continue; // unchanged → skip (no flicker)

        // Move from the bottom line up to line i, rewrite it, move back.
        const up = bottom - i;
        buf += moveUp(up) + toCol0 + clearLine + newLine + moveDown(up) + toCol0;
      }

      // If the new frame has more lines than before, append the extras.
      if (next.length > prev.length) {
        for (let i = prev.length; i < next.length; i++) {
          buf += '\n' + next[i];
        }
      }

      if (buf) out(buf);
      prev = next;
    },
    clear(): void {
      if (prev.length === 0) return;
      const bottom = prev.length - 1;
      let buf = moveUp(bottom) + toCol0;
      for (let i = 0; i < prev.length; i++) {
        buf += clearLine;
        if (i < prev.length - 1) buf += moveDown(1);
      }
      buf += moveUp(prev.length - 1) + toCol0;
      out(buf);
      prev = [];
    },
    done(): void {
      out('\n');
      prev = [];
    },
  };
};

// ─────────────────────────────────────────────
//  Progress groups — named bars under a shared theme (v1.6.1)
//
//  A container that tracks several named progress items and renders them
//  together as a flicker-free block (built on createLiveRegion). Each item
//  has its own label + [0,1] value; the group draws one line per item plus
//  an optional title. This is the culmination of the Phase 7 tools: the
//  live region handles the redraw, this adds the multi-item model on top.
// ─────────────────────────────────────────────

export interface ProgressGroupItemOptions {
  /** Initial value in [0,1]. Default 0. */
  value?: number;
  /** Extra text shown after the bar (e.g. an ETA or throughput string). */
  suffix?: string;
}

export interface ProgressGroupOptions {
  /** Optional title line shown above the items. */
  title?: string;
  /** Bar width in characters. Default 24. */
  width?: number;
  /** Character for the filled portion. Default '█'. */
  fillChar?: string;
  /** Character for the empty portion. Default '░'. */
  emptyChar?: string;
  /** Colorize a line — receives the composed line, returns a styled line. */
  theme?: (line: string, item: { id: string; value: number }) => string;
  /** Output sink (mainly for testing). Defaults to stdout via live region. */
  out?: (s: string) => void;
}

export interface ProgressGroup {
  /** Add (or reset) a named item. Returns the group for chaining. */
  add(id: string, label: string, opts?: ProgressGroupItemOptions): ProgressGroup;
  /** Update an item's value in [0,1] (and optionally its suffix). */
  update(id: string, value: number, suffix?: string): void;
  /** Mark an item complete (value = 1). */
  complete(id: string): void;
  /** Redraw the whole group (only changed lines are rewritten). */
  render(): void;
  /** True when every item is at value >= 1. */
  isComplete(): boolean;
  /** Finish: final render + release the region. */
  done(): void;
}

interface GroupItem {
  id: string;
  label: string;
  value: number;
  suffix: string;
}

/**
 * Create a progress group: several named bars rendered together under one
 * title and theme, redrawn without flicker via a live region.
 *
 * @example
 * ```js
 * import { createProgressGroup } from 'ansimax';
 *
 * const group = createProgressGroup({ title: 'Deploying' });
 * group.add('api', 'API server').add('web', 'Web bundle');
 *
 * group.update('api', 0.4, '12 MB/s');
 * group.update('web', 1.0);
 * group.render();
 * // ...later
 * group.done();
 * ```
 *
 * @since 1.6.1
 */
export const createProgressGroup = (opts: ProgressGroupOptions = {}): ProgressGroup => {
  const width = Math.max(1, Math.floor(opts.width ?? 24));
  const fillChar = opts.fillChar ?? '█';
  const emptyChar = opts.emptyChar ?? '░';
  const theme = opts.theme;
  const items: GroupItem[] = [];
  const index = new Map<string, GroupItem>();
  const region = createLiveRegion(opts.out ? { out: opts.out } : {});

  const composeLine = (item: GroupItem): string => {
    const filled = Math.round(item.value * width);
    const track = fillChar.repeat(filled) + emptyChar.repeat(Math.max(0, width - filled));
    const pct = `${Math.round(item.value * 100)}%`.padStart(4);
    const suffix = item.suffix ? `  ${item.suffix}` : '';
    const line = `${item.label}  ${track} ${pct}${suffix}`;
    return theme ? theme(line, { id: item.id, value: item.value }) : line;
  };

  const buildLines = (): string[] => {
    const lines = items.map(composeLine);
    return opts.title !== undefined ? [opts.title, ...lines] : lines;
  };

  const api: ProgressGroup = {
    add(id, label, itemOpts = {}) {
      const existing = index.get(id);
      if (existing) {
        existing.label = label;
        existing.value = clamp01(itemOpts.value ?? 0);
        existing.suffix = itemOpts.suffix ?? '';
      } else {
        const item: GroupItem = {
          id, label,
          value: clamp01(itemOpts.value ?? 0),
          suffix: itemOpts.suffix ?? '',
        };
        items.push(item);
        index.set(id, item);
      }
      return api;
    },
    update(id, value, suffix) {
      const item = index.get(id);
      if (!item) return;
      item.value = clamp01(value);
      if (suffix !== undefined) item.suffix = suffix;
    },
    complete(id) {
      const item = index.get(id);
      if (item) item.value = 1;
    },
    render() {
      region.render(buildLines());
    },
    isComplete() {
      return items.length > 0 && items.every((it) => it.value >= 1);
    },
    done() {
      region.render(buildLines());
      region.done();
    },
  };

  return api;
};

// ─────────────────────────────────────────────
//  Elapsed-time timer (v1.6.4)
//
//  A tiny stopwatch: start/stop/reset with an elapsed() read and a
//  formatted() helper. Timer-free like the other meters — it reads the
//  clock on demand rather than owning an interval. Pauses accumulate, so
//  stop()/start() cycles sum only the running spans.
// ─────────────────────────────────────────────

export interface Timer {
  /** Start (or resume) timing. No-op if already running. */
  start(): void;
  /** Pause timing, accumulating the elapsed span. No-op if not running. */
  stop(): void;
  /** Reset to zero and stop. */
  reset(): void;
  /** Total elapsed milliseconds across all running spans. */
  elapsed(): number;
  /** Elapsed time as a human string via `formatDuration`. */
  formatted(): string;
  /** True while the timer is actively running. */
  isRunning(): boolean;
}

/**
 * Create an elapsed-time timer (stopwatch). Accumulates only the spans
 * during which it was running, so stop/start pairs behave like pause/resume.
 *
 * @example
 * ```js
 * import { createTimer } from 'ansimax';
 *
 * const t = createTimer();
 * t.start();
 * // ...work...
 * t.stop();
 * console.log(t.formatted());   // e.g. "1.5s"
 * ```
 *
 * @param autoStart start immediately on creation (default `false`)
 * @since 1.6.4
 */
export const createTimer = (autoStart = false): Timer => {
  let accumulated = 0;      // ms banked from completed spans
  let startedAt: number | null = null; // timestamp of the current running span

  const now = (): number => Date.now();

  const api: Timer = {
    start(): void {
      if (startedAt !== null) return; // already running
      startedAt = now();
    },
    stop(): void {
      if (startedAt === null) return; // not running
      accumulated += now() - startedAt;
      startedAt = null;
    },
    reset(): void {
      accumulated = 0;
      startedAt = null;
    },
    elapsed(): number {
      return startedAt === null ? accumulated : accumulated + (now() - startedAt);
    },
    formatted(): string {
      return formatDuration(api.elapsed());
    },
    isRunning(): boolean {
      return startedAt !== null;
    },
  };

  if (autoStart) api.start();
  return api;
};

// ─────────────────────────────────────────────
//  Event counter with rate (v1.6.7)
//
//  Counts discrete events and reports a smoothed events-per-second rate
//  (EMA of inter-event intervals). Timer-free — reads the clock on tick()
//  and on the getters. Complements createThroughput (which tracks a
//  cumulative amount) by tracking discrete counts.
// ─────────────────────────────────────────────

export interface CounterOptions {
  /** EMA smoothing factor in (0,1] for the rate. Default 0.3. */
  alpha?: number;
}

export interface Counter {
  /** Record `n` events (default 1). */
  tick(n?: number): void;
  /** Total events counted. */
  total(): number;
  /** Smoothed events-per-second rate. */
  rate(): number;
  /** Formatted rate string, e.g. "1.2K/s". */
  formatRate(): string;
  /** Milliseconds since the counter was created (or last reset). */
  elapsed(): number;
  /** Average events-per-second over the whole lifetime. */
  average(): number;
  /** Reset the count, rate, and clock. */
  reset(): void;
}

/**
 * Create an event counter that tracks a total and a smoothed rate. Call
 * `tick()` whenever an event happens; read `rate()` for the current
 * events-per-second (EMA-smoothed) or `average()` for the lifetime mean.
 *
 * @example
 * ```js
 * import { createCounter } from 'ansimax';
 *
 * const c = createCounter();
 * onRequest(() => c.tick());
 * setInterval(() => process.stdout.write(`\r${c.formatRate()} (${c.total()})`), 500);
 * ```
 *
 * @since 1.6.7
 */
export const createCounter = (opts: CounterOptions = {}): Counter => {
  const alpha = Math.max(0.01, Math.min(1, opts.alpha ?? 0.3));
  let count = 0;
  let started = Date.now();
  let lastTick: number | null = null;
  let emaRate = 0;
  let emaStarted = false;
  // Events that arrived inside the same millisecond as the last one, waiting
  // for an interval long enough to measure them against.
  let pending = 0;

  return {
    tick(n = 1): void {
      const add = Number.isFinite(n) ? Math.max(0, n) : 0;
      count += add;
      const now = Date.now();
      if (lastTick === null) {
        lastTick = now;
        return;
      }
      const dt = (now - lastTick) / 1000;
      if (dt <= 0) {
        // `Date.now()` has millisecond resolution, so a fast loop fires many
        // ticks with no measurable gap. Dropping those from the rate made a
        // counter doing thousands of events per millisecond report `0/s` —
        // exactly the case the rate is wanted for. They are held instead, and
        // counted against the next interval that can actually time them.
        pending += add;
        return;
      }
      const instant = (add + pending) / dt; // events/sec since the last tick
      pending = 0;
      if (!emaStarted) {
        emaRate = instant;
        emaStarted = true;
      } else {
        emaRate = alpha * instant + (1 - alpha) * emaRate;
      }
      lastTick = now;
    },
    total(): number { return count; },
    rate(): number { return emaRate; },
    formatRate(): string { return `${formatCount(emaRate)}/s`; },
    elapsed(): number { return Date.now() - started; },
    average(): number {
      const secs = (Date.now() - started) / 1000;
      return secs > 0 ? count / secs : 0;
    },
    reset(): void {
      count = 0;
      started = Date.now();
      lastTick = null;
      emaRate = 0;
      emaStarted = false;
      pending = 0;
    },
  };
};

// ─────────────────────────────────────────────
//  Lap stopwatch (v1.7.0)
//
//  A stopwatch that records intermediate splits ("laps"), each with a label,
//  its own duration, and the cumulative time. Handy for profiling the stages
//  of a pipeline — start it, call lap('stage name') after each phase, read
//  the table at the end. Timer-free (reads the clock on lap()).
// ─────────────────────────────────────────────

export interface Lap {
  /** Label for this lap. */
  label: string;
  /** Duration of this lap alone, in ms (since the previous lap or start). */
  duration: number;
  /** Cumulative time from start to this lap, in ms. */
  total: number;
}

export interface Stopwatch {
  /** Record a lap with an optional label. Returns the recorded lap. */
  lap(label?: string): Lap;
  /** All laps recorded so far. */
  laps(): Lap[];
  /** Total elapsed time from start to now, in ms. */
  elapsed(): number;
  /** The slowest lap, or null if none recorded. */
  slowest(): Lap | null;
  /** Reset to a fresh start with no laps. */
  reset(): void;
  /** A formatted multi-line report of all laps (label, duration, cumulative). */
  report(): string;
}

/**
 * Create a lap stopwatch for profiling sequential stages. Call `lap()` after
 * each stage to record its split; `report()` renders an aligned table.
 *
 * @example
 * ```js
 * import { createStopwatch } from 'ansimax';
 *
 * const sw = createStopwatch();
 * await loadData();   sw.lap('load');
 * await transform();  sw.lap('transform');
 * await save();       sw.lap('save');
 * console.log(sw.report());
 * ```
 *
 * @since 1.7.0
 */
export const createStopwatch = (): Stopwatch => {
  let start = Date.now();
  let lastLap = start;
  const recorded: Lap[] = [];

  const api: Stopwatch = {
    lap(label?: string): Lap {
      const now = Date.now();
      const lap: Lap = {
        label: label ?? `lap ${recorded.length + 1}`,
        duration: now - lastLap,
        total: now - start,
      };
      recorded.push(lap);
      lastLap = now;
      return lap;
    },
    laps(): Lap[] {
      return recorded.slice();
    },
    elapsed(): number {
      return Date.now() - start;
    },
    slowest(): Lap | null {
      if (recorded.length === 0) return null;
      return recorded.reduce((max, l) => (l.duration > max.duration ? l : max));
    },
    reset(): void {
      start = Date.now();
      lastLap = start;
      recorded.length = 0;
    },
    report(): string {
      if (recorded.length === 0) return '(no laps)';
      const labelWidth = Math.max(...recorded.map((l) => l.label.length));
      return recorded
        .map((l) => {
          const label = l.label.padEnd(labelWidth);
          return `${label}  ${formatDuration(l.duration).padStart(7)}  (${formatDuration(l.total)})`;
        })
        .join('\n');
    },
  };

  return api;
};

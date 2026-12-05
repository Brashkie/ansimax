/**
 * ansimax/plugins/renderer — where output goes, Phase 13.
 *
 * Every interactive part of ansimax already takes its output as a parameter,
 * because the alternative — reaching for `process.stdout` — is what makes a
 * library untestable and unusable anywhere but a terminal. This gives that
 * parameter a name, a size, and two implementations worth having: one that
 * writes to any stream, and one that writes to a string.
 *
 * The string renderer is the interesting one. It makes a rendering into a
 * value: assert on it, snapshot it, diff two of them, send one over a socket.
 * Nothing in the library has to know, because it is the same shape the
 * terminal was.
 *
 * @module
 * @since 1.10.3
 */

/** Somewhere a frame can be written. */
export interface Renderer {
  /** Write a chunk. */
  write(chunk: string): void;
  /** Columns available, or `undefined` when the target has no size. */
  columns?: number;
  /** Rows available, or `undefined` when the target has no size. */
  rows?: number;
  /** Flush anything buffered. A no-op for targets that do not buffer. */
  flush?(): void;
}

/** The subset of a writable stream a renderer needs. */
export interface WritableLike {
  write(chunk: string): unknown;
  columns?: number;
  rows?: number;
}

/** Options for {@link streamRenderer}. */
export interface StreamRendererOptions {
  /**
   * Collect writes and send them in one call to the stream on
   * {@link Renderer.flush}. Default `false`.
   *
   * Worth turning on for a frame emitted as many small runs — the damage
   * tracker's whole point is to write little and often, and over a socket
   * that is many packets where one would do.
   */
  buffer?: boolean;
  /** Columns to report, when the stream does not know its own size. */
  columns?: number;
  /** Rows to report, when the stream does not know its own size. */
  rows?: number;
}

const size = (
  given: number | undefined, fromStream: number | undefined,
): number | undefined => {
  for (const candidate of [given, fromStream]) {
    if (Number.isFinite(candidate) && (candidate as number) > 0) {
      return Math.trunc(candidate as number);
    }
  }
  return undefined;
};

/**
 * A renderer that writes to any writable-like target.
 *
 * The target's own `columns` / `rows` are read on every access rather than
 * captured, so a renderer over `process.stdout` reports the terminal's
 * current size and not the size it had when it was created — which is the
 * difference between following a resize and lying about one.
 *
 * @example
 * ```js
 * import { streamRenderer } from 'ansimax';
 *
 * const renderer = streamRenderer(process.stdout);
 * renderer.write('hello');
 *
 * // Over a socket, where many small writes are many packets:
 * const buffered = streamRenderer(socket, { buffer: true });
 * buffered.write('\x1b[1;1H');
 * buffered.write('frame');
 * buffered.flush();                  // one write
 * ```
 *
 * @since 1.10.3
 */
export const streamRenderer = (
  target: WritableLike, opts: StreamRendererOptions = {},
): Renderer => {
  if (target === null || typeof target !== 'object' || typeof target.write !== 'function') {
    throw new TypeError('ANSIMAX_RENDERER_TARGET: a renderer target needs a write() method');
  }
  const buffered = opts.buffer === true;
  let pending = '';

  const renderer: Renderer = {
    write(chunk: string): void {
      const text = typeof chunk === 'string' ? chunk : String(chunk);
      if (text.length === 0) return;
      if (buffered) {
        pending += text;
        return;
      }
      target.write(text);
    },
    flush(): void {
      if (pending.length === 0) return;
      const text = pending;
      pending = '';
      target.write(text);
    },
    get columns(): number | undefined {
      return size(opts.columns, target.columns);
    },
    get rows(): number | undefined {
      return size(opts.rows, target.rows);
    },
  };
  return renderer;
};

/** A renderer that keeps what was written. */
export interface StringRenderer extends Renderer {
  /** Everything written so far. */
  text(): string;
  /** Everything written so far, split on newlines. */
  lines(): string[];
  /** Discard it and start over. Returns what was discarded. */
  reset(): string;
}

/** Options for {@link stringRenderer}. */
export interface StringRendererOptions {
  /** Columns to report. Default `80`. */
  columns?: number;
  /** Rows to report. Default `24`. */
  rows?: number;
  /**
   * Stop growing past this many characters, keeping the most recent.
   * Default unlimited.
   *
   * A renderer left attached to a long-running app accumulates every frame it
   * ever drew, which is a leak with a friendly face. A limit turns it into a
   * window on the recent output.
   */
  limit?: number;
}

/**
 * A renderer that collects output instead of showing it.
 *
 * @example
 * ```js
 * import { stringRenderer, createApp } from 'ansimax';
 *
 * const screen = stringRenderer({ columns: 40, rows: 10 });
 * const app = createApp({ output: screen, root: { view: () => 'hello' } });
 * await app.done;
 * screen.lines();          // → ['hello']
 * ```
 *
 * @since 1.10.3
 */
export const stringRenderer = (opts: StringRendererOptions = {}): StringRenderer => {
  const columns = size(opts.columns, undefined) ?? 80;
  const rows = size(opts.rows, undefined) ?? 24;
  const limit = Number.isFinite(opts.limit) && (opts.limit as number) > 0
    ? Math.trunc(opts.limit as number)
    : null;
  let buffer = '';

  return {
    columns,
    rows,
    write(chunk: string): void {
      const text = typeof chunk === 'string' ? chunk : String(chunk);
      if (text.length === 0) return;
      buffer += text;
      if (limit !== null && buffer.length > limit) {
        buffer = buffer.slice(buffer.length - limit);
      }
    },
    flush(): void {
      /* nothing is held back */
    },
    text(): string {
      return buffer;
    },
    lines(): string[] {
      return buffer.split('\n');
    },
    reset(): string {
      const had = buffer;
      buffer = '';
      return had;
    },
  };
};

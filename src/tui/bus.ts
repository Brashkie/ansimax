/**
 * ansimax/tui/bus — the event bus, Phase 14.
 *
 * Keys and mouse reports already travel through the tree: an event starts at
 * the focused node and bubbles up through its ancestors until something
 * handles it. That is *routing*, and it is the right model for input, because
 * input has a place it came from.
 *
 * It is the wrong model for everything else. A status bar that wants to know
 * when a save finished is not an ancestor of the thing that saved, and making
 * it one — threading a callback down through four layers of component, or
 * hoisting the state to the common parent — is how a component tree turns
 * into a tangle. A bus is the other shape: a publisher that does not know who
 * is listening, and a listener that does not know who published.
 *
 * Three things here are decisions rather than details, and each of them is a
 * bug this would otherwise have:
 *
 * - **Dispatch works from a snapshot.** A handler that subscribes or
 *   unsubscribes during an `emit` does not change *that* emit. Without it,
 *   a handler that removes itself shifts the list under the loop and the next
 *   handler is skipped — the oldest bug in every hand-rolled emitter.
 * - **A throwing handler is isolated.** The rest still run and `emit` still
 *   returns, because one broken listener must not silently cost another one
 *   its event. Failures go to `onError`, and with no `onError` they are
 *   rethrown once the dispatch is over rather than swallowed.
 * - **Recursion is bounded.** Emitting from a handler is the point of a bus,
 *   so it is allowed; two handlers that emit each other's event forever is a
 *   hang, so the depth is capped and the cap raises a readable error naming
 *   the chain.
 *
 * @module
 * @since 1.10.4
 */

import type { Dispose } from './signal.js';

/** Payloads keyed by event name. The default is an untyped bus. @since 1.10.4 */
export type EventMap = Record<string, unknown>;

/** Options for {@link createEventBus}. @since 1.10.4 */
export interface EventBusOptions {
  /**
   * Where a handler's exception goes. Called once per failure, with the error
   * and the event that was being delivered.
   *
   * With no `onError`, the first failure of a dispatch is rethrown after every
   * handler has had its turn — so a bug is loud, but not at the cost of the
   * listeners that come after it.
   */
  onError?: (error: unknown, type: string) => void;
  /**
   * How deep an emit may nest before it is treated as a loop. Default `64`.
   *
   * A handler emitting another event is normal. A handler emitting an event
   * whose handler emits the first one is a stack overflow with a traceback
   * nobody can read, which is why this fails at a depth a real application
   * never reaches and says which events were in the chain.
   */
  maxDepth?: number;
}

/** A bus any two parts of an application can talk over. @since 1.10.4 */
export interface EventBus<E extends EventMap = EventMap> {
  /**
   * Subscribe to `type`. Returns the unsubscribe function — the same shape as
   * {@link effect}, so a component's `onCleanup` takes it directly.
   *
   * Subscribing the same function twice subscribes it twice, and it will be
   * called twice: deduplicating would make "add a listener" sometimes mean
   * "do nothing", which is worse than the duplicate.
   */
  on<K extends keyof E & string>(type: K, handler: (payload: E[K], type: K) => void): Dispose;
  /** Subscribe for one delivery. Unsubscribed before the handler runs, so a throw still ends it. */
  once<K extends keyof E & string>(type: K, handler: (payload: E[K], type: K) => void): Dispose;
  /**
   * Subscribe to every event. Runs after the handlers for the specific type,
   * so a logger sees what the application saw, in that order.
   */
  any(handler: (payload: unknown, type: string) => void): Dispose;
  /** Deliver `payload` to every handler of `type`. Returns how many ran. */
  emit<K extends keyof E & string>(type: K, payload: E[K]): number;
  /** Drop every handler of `type`, or every handler of every type. */
  off(type?: keyof E & string): void;
  /**
   * The next `type` to be emitted, as a promise.
   *
   * The bridge between a bus and `async`/`await`: a wizard step that waits for
   * a confirmation, a test that waits for the frame it asserted on. Honours an
   * `AbortSignal` like the rest of the library, and a `filter` so a handler
   * can wait for a *particular* one of an event rather than the next.
   */
  waitFor<K extends keyof E & string>(
    type: K,
    opts?: { signal?: AbortSignal; timeout?: number; filter?: (payload: E[K]) => boolean },
  ): Promise<E[K]>;
  /** How many handlers are subscribed, in all, `any` handlers included. */
  readonly size: number;
  /** The event types with at least one handler, in subscription order. */
  types(): string[];
}

/** The sentinel a {@link EventBus.waitFor} rejects with when aborted. @since 1.10.4 */
export const BUS_ABORTED = Symbol.for('ansimax.bus.aborted');

const DEFAULT_MAX_DEPTH = 64;

/**
 * Create an event bus.
 *
 * Typed by an event map, so a payload is checked at the call rather than cast
 * at the handler:
 *
 * @example
 * ```js
 * import { createEventBus } from 'ansimax';
 *
 * const bus = createEventBus();
 *
 * const off = bus.on('saved', ({ file }) => console.log('wrote', file));
 * bus.emit('saved', { file: 'notes.md' });    // → wrote notes.md ; returns 1
 * off();
 * bus.emit('saved', { file: 'notes.md' });    // → returns 0
 *
 * // Await an event instead of subscribing to it
 * setTimeout(() => bus.emit('ready', 7), 10);
 * const value = await bus.waitFor('ready');   // 7
 * ```
 *
 * ```ts
 * // TypeScript: the map names the payloads
 * const bus = createEventBus<{ saved: { file: string }; ready: number }>();
 * bus.emit('ready', 7);          // ok
 * bus.emit('ready', 'seven');    // error
 * ```
 *
 * @since 1.10.4
 */
export const createEventBus = <E extends EventMap = EventMap>(
  opts: EventBusOptions = {},
): EventBus<E> => {
  type Handler = (payload: never, type: string) => void;
  const handlers = new Map<string, Handler[]>();
  const wildcard: Array<(payload: unknown, type: string) => void> = [];
  const maxDepth = Number.isFinite(opts.maxDepth)
    ? Math.max(1, Math.floor(opts.maxDepth as number))
    : DEFAULT_MAX_DEPTH;
  // The chain of types currently being delivered, for the loop error's message.
  const chain: string[] = [];

  const add = (type: string, handler: Handler): Dispose => {
    const list = handlers.get(type);
    if (list === undefined) handlers.set(type, [handler]);
    else list.push(handler);
    let live = true;
    return (): void => {
      // Idempotent: calling the unsubscribe twice must not remove whatever
      // took the slot in between, which is why this is a flag and not a
      // bare `indexOf` + `splice`.
      if (!live) return;
      live = false;
      const current = handlers.get(type);
      if (current === undefined) return;
      const i = current.indexOf(handler);
      if (i >= 0) current.splice(i, 1);
      if (current.length === 0) handlers.delete(type);
    };
  };

  const bus: EventBus<E> = {
    on(type, handler) {
      return add(type, handler as unknown as Handler);
    },

    once(type, handler) {
      const off = add(type, ((payload: never, emitted: string): void => {
        // Unsubscribe *first*. A handler that throws has still had its one
        // delivery, and leaving it subscribed would hand it a second.
        off();
        (handler as unknown as Handler)(payload, emitted);
      }) as Handler);
      return off;
    },

    any(handler) {
      wildcard.push(handler);
      let live = true;
      return (): void => {
        if (!live) return;
        live = false;
        const i = wildcard.indexOf(handler);
        if (i >= 0) wildcard.splice(i, 1);
      };
    },

    emit(type, payload) {
      if (chain.length >= maxDepth) {
        throw new RangeError(
          `ANSIMAX_BUS_LOOP: '${type}' is ${maxDepth} emits deep — ${chain.slice(-6).join(' → ')} → ${type}`,
        );
      }
      // Snapshot both lists. A handler is free to subscribe or unsubscribe
      // while this runs; what it cannot do is change who gets *this* event.
      const specific = handlers.get(type);
      const targeted = specific === undefined ? [] : specific.slice();
      const watchers = wildcard.slice();
      if (targeted.length === 0 && watchers.length === 0) return 0;

      chain.push(type);
      let ran = 0;
      let failure: { error: unknown } | null = null;
      const report = (error: unknown): void => {
        if (typeof opts.onError === 'function') opts.onError(error, type);
        else if (failure === null) failure = { error };
      };
      try {
        for (const handler of targeted) {
          ran++;
          try {
            handler(payload as never, type);
          } catch (error) {
            report(error);
          }
        }
        for (const watcher of watchers) {
          ran++;
          try {
            watcher(payload, type);
          } catch (error) {
            report(error);
          }
        }
      } finally {
        chain.pop();
      }
      // With no `onError` the first failure surfaces — after everyone has had
      // their event, which is the part that matters.
      if (failure !== null) throw (failure as { error: unknown }).error;
      return ran;
    },

    off(type) {
      if (type === undefined) {
        handlers.clear();
        wildcard.length = 0;
        return;
      }
      handlers.delete(type);
    },

    waitFor(type, waitOpts = {}) {
      return new Promise((resolve, reject) => {
        const signal = waitOpts.signal;
        if (signal?.aborted === true) {
          reject(BUS_ABORTED);
          return;
        }
        let timer: ReturnType<typeof setTimeout> | null = null;
        // `null` rather than a no-op placeholder: `settle` has to be defined
        // before the subscription it tears down, and a placeholder function
        // that is replaced one line later is a function that never runs.
        let off: Dispose | null = null;
        const settle = (): void => {
          if (off !== null) off();
          if (timer !== null) clearTimeout(timer);
          if (signal !== undefined) signal.removeEventListener('abort', onAbort);
        };
        const onAbort = (): void => {
          settle();
          reject(BUS_ABORTED);
        };
        off = bus.on(type, (payload) => {
          // A filtered wait stays subscribed through the events it does not
          // want, which is why this cannot be built on `once`.
          if (typeof waitOpts.filter === 'function' && !waitOpts.filter(payload)) return;
          settle();
          resolve(payload);
        });
        if (signal !== undefined) signal.addEventListener('abort', onAbort, { once: true });
        if (Number.isFinite(waitOpts.timeout) && (waitOpts.timeout as number) >= 0) {
          timer = setTimeout(() => {
            settle();
            reject(new Error(`ANSIMAX_BUS_TIMEOUT: no '${type}' within ${waitOpts.timeout}ms`));
          }, waitOpts.timeout as number);
          // A pending wait must not be the reason a CLI refuses to exit.
          if (typeof timer === 'object' && timer !== null && 'unref' in timer) timer.unref();
        }
      });
    },

    get size() {
      let total = wildcard.length;
      for (const list of handlers.values()) total += list.length;
      return total;
    },

    types() {
      return [...handlers.keys()];
    },
  };

  return bus;
};

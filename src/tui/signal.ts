/**
 * ansimax/tui/signal — fine-grained reactive state, Phase 9.
 *
 * A terminal application redraws when its state changes, and the hard part is
 * knowing *that* it changed without being told. These primitives do it by
 * watching reads: whatever a computation reads while it runs becomes what it
 * depends on, so a dependency list is never written by hand and never goes
 * stale. A body that reads `b` only when `a` is true stops depending on `b`
 * the moment `a` turns false.
 *
 * The design is **pull for values, push for work**. A {@link signal} holds a
 * value and a version counter. A {@link computed} caches its result together
 * with the versions of everything it read, and re-derives on read only if one
 * of those moved — which makes it glitch-free by construction, since it
 * cannot hand back a value from a half-updated graph when it derives the
 * value at the moment it is asked. An {@link effect} has no value to hand
 * back, so it is the one thing that must be pushed: it is queued when a
 * dependency changes and run once per batch.
 *
 * Nothing here touches a terminal. It is state, and it is tested as state.
 *
 * @module
 * @since 1.10.2
 */

/** Anything that can be read with dependency tracking. */
export interface Readable<T> {
  /** The current value. Reading inside a `computed` or `effect` subscribes. */
  get(): T;
}

/** A piece of state that can be written. */
export interface Signal<T> extends Readable<T> {
  /** Replace the value. An equal value (by `equals`) changes nothing. */
  set(next: T): void;
  /** Replace the value, derived from the current one. */
  update(fn: (current: T) => T): void;
  /** Read without subscribing, for where a dependency would be wrong. */
  peek(): T;
}

/** What {@link effect} hands back, to stop it. */
export type Dispose = () => void;

/** Options for {@link signal} and {@link computed}. */
export interface SignalOptions<T> {
  /**
   * When two values count as the same, so a write is a no-op. Default
   * `Object.is`, which counts `NaN` as equal to itself and `-0` as distinct
   * from `0` — both of which are what a renderer wants.
   */
  equals?: (a: T, b: T) => boolean;
}

/**
 * Something an observer can depend on.
 *
 * A signal is only a source. A computed is a source *and* an observer, and
 * the two halves point at each other through `owner` / `product` so the graph
 * holds one node per computed rather than two that have to be kept in step.
 */
interface Source {
  version: number;
  observers: Set<Observer>;
  /** A computed brings itself up to date on read; a signal has nothing to do. */
  validate: (() => void) | null;
  /** The observer half, when this source is a computed. */
  owner: Observer | null;
}

/** Something that reads, and can be re-run when what it read changes. */
interface Observer {
  /** The sources this run read, in read order. */
  deps: Source[];
  /** Their versions at the time, so a re-read can tell what moved. */
  versions: number[];
  body: () => void;
  /** Teardown registered by the body, run before a re-run and on dispose. */
  cleanups: Dispose[];
  disposed: boolean;
  /** The source half, when this observer is a computed. `null` for an effect. */
  product: Source | null;
}

/** The observer currently running, or `null` outside any tracked computation. */
let current: Observer | null = null;

/** Effects waiting to run, in the order they were queued. */
let queue: Observer[] = [];
let queued = false;
let batchDepth = 0;

/**
 * How many times the queue may refill before this is called a loop.
 *
 * An effect that writes a signal another effect reads is legitimate and
 * settles in a pass or two. One that writes a signal *it* reads does not
 * settle at all, and without a ceiling that is a hung process rather than an
 * error — the same failure mode as the `gcd` NaN loop fixed in v1.9.5.
 */
const MAX_FLUSH_PASSES = 100;

const track = (source: Source): void => {
  if (current === null) return;
  // Reading the same source twice in one run is ordinary (`a.get() + a.get()`)
  // and must not register it twice, or the parallel version list stops
  // lining up with the dependency list.
  const at = current.deps.indexOf(source);
  if (at >= 0) {
    current.versions[at] = source.version;
    return;
  }
  current.deps.push(source);
  current.versions.push(source.version);
  source.observers.add(current);
};

/** Whether something is being worked out right now: a draw, an effect, a computed. */
export const observing = (): boolean => current !== null;

const notifyObservers = (source: Source): void => {
  if (source.observers.size === 0) return;
  // Copied, because a notified observer re-subscribes while it runs, which
  // would otherwise mutate the set being walked.
  for (const observer of [...source.observers]) {
    if (observer.disposed) continue;
    if (observer.product !== null) {
      // A computed has no work of its own — it will re-derive when something
      // reads it. But its own observers cache *its* version, which has not
      // moved yet, so the news has to carry past it to reach any effect.
      notifyObservers(observer.product);
      continue;
    }
    if (!queue.includes(observer)) queue.push(observer);
  }
  scheduleFlush();
};

const scheduleFlush = (): void => {
  if (batchDepth > 0 || queued || queue.length === 0) return;
  queued = true;
  // A microtask, so a run of writes in one function body produces one pass of
  // effects rather than one pass per write.
  void Promise.resolve().then(flush);
};

const runCleanups = (observer: Observer): void => {
  if (observer.cleanups.length === 0) return;
  const pending = observer.cleanups;
  observer.cleanups = [];
  for (const fn of pending) {
    try {
      fn();
    } catch {
      /* a teardown that throws must not stop the others from running */
    }
  }
};

const unsubscribe = (observer: Observer): void => {
  for (const source of observer.deps) source.observers.delete(observer);
  observer.deps = [];
  observer.versions = [];
};

/**
 * Has anything this observer read actually changed since it last ran?
 *
 * Both halves of the system need this. A computed asks it on read, to decide
 * whether to re-derive. An effect asks it before a queued run, because being
 * queued only means *something upstream* moved: when that something is a
 * computed whose own result came out the same, the effect has nothing to do
 * and must not run. Without the check, "a derivation whose output did not
 * change stops the propagation" is not true, which is most of the reason to
 * have computeds at all.
 *
 * Validating each dependency first is what makes the answer trustworthy: a
 * dependency that is itself a computed re-derives here, so the version being
 * compared is the one after its own inputs settled.
 */
const dependenciesMoved = (observer: Observer): boolean => {
  for (let i = 0; i < observer.deps.length; i++) {
    const dep = observer.deps[i] as Source;
    dep.validate?.();
    if (dep.version !== observer.versions[i]) return true;
  }
  return false;
};

const runObserver = (observer: Observer): void => {
  runCleanups(observer);
  unsubscribe(observer);
  const previous = current;
  current = observer;
  try {
    observer.body();
  } finally {
    current = previous;
  }
};

const flush = (): void => {
  queued = false;
  let passes = 0;
  while (queue.length > 0) {
    if (++passes > MAX_FLUSH_PASSES) {
      queue = [];
      throw new RangeError(
        'ANSIMAX_TUI_EFFECT_LOOP: effects were still rescheduling each other after '
        + `${MAX_FLUSH_PASSES} passes. An effect that writes a signal it also reads `
        + 'cannot settle — read it with peek(), or put the write behind a guard.',
      );
    }
    const pass = queue;
    queue = [];
    for (const observer of pass) {
      if (observer.disposed) continue;
      if (!dependenciesMoved(observer)) continue;
      runObserver(observer);
    }
  }
};

/**
 * A piece of writable state.
 *
 * @example
 * ```js
 * import { signal, computed, effect, flushEffects } from 'ansimax';
 *
 * const count = signal(0);
 * const label = computed(() => `count: ${count.get()}`);
 * const seen = [];
 * const stop = effect(() => seen.push(label.get()));   // runs now
 *
 * count.set(1);
 * flushEffects();
 * count.set(1);              // Object.is-equal, so nothing happens
 * flushEffects();
 * stop();
 * // seen → ['count: 0', 'count: 1']
 * ```
 *
 * @since 1.10.2
 */
export const signal = <T>(initial: T, opts: SignalOptions<T> = {}): Signal<T> => {
  const equals = typeof opts.equals === 'function' ? opts.equals : Object.is;
  let value = initial;
  const source: Source = { version: 0, observers: new Set(), validate: null, owner: null };

  const set = (next: T): void => {
    if (equals(value, next)) return;
    value = next;
    source.version++;
    notifyObservers(source);
  };

  return {
    get(): T {
      track(source);
      return value;
    },
    peek(): T {
      return value;
    },
    set,
    update(fn: (currentValue: T) => T): void {
      set(fn(value));
    },
  };
};

/**
 * A value derived from other reactive values, cached until one of them moves.
 *
 * The body runs lazily — never until something reads the computed — and after
 * that only when a dependency's version has changed since the last read. The
 * computed's own version moves only when its *result* changes, so a
 * derivation whose inputs moved but whose output did not stops the
 * invalidation there rather than passing it on.
 *
 * @since 1.10.2
 */
export const computed = <T>(body: () => T, opts: SignalOptions<T> = {}): Readable<T> => {
  const equals = typeof opts.equals === 'function' ? opts.equals : Object.is;
  let value: T;
  let evaluated = false;

  const product: Source = {
    version: 0,
    observers: new Set(),
    validate: null,
    owner: null,
  };
  const observer: Observer = {
    deps: [],
    versions: [],
    cleanups: [],
    disposed: false,
    product,
    body: (): void => {
      const next = body();
      if (!evaluated || !equals(value, next)) {
        value = next;
        product.version++;
      }
      evaluated = true;
    },
  };
  product.owner = observer;

  const stale = (): boolean => !evaluated || dependenciesMoved(observer);
  product.validate = (): void => {
    if (stale()) runObserver(observer);
  };

  return {
    get(): T {
      if (stale()) runObserver(observer);
      track(product);
      return value;
    },
  };
};

/**
 * Run a body now, and again whenever anything it read changes.
 *
 * The body may register teardown with {@link onCleanup}, which runs before
 * each re-run and once more when the returned function is called. Writes are
 * batched: a function that sets three signals produces one re-run, not three.
 *
 * @since 1.10.2
 */
export const effect = (body: () => void): Dispose => {
  const observer: Observer = {
    deps: [],
    versions: [],
    cleanups: [],
    disposed: false,
    product: null,
    body,
  };
  runObserver(observer);
  return (): void => {
    if (observer.disposed) return;
    observer.disposed = true;
    runCleanups(observer);
    unsubscribe(observer);
  };
};

/**
 * Register teardown for the current {@link effect} run.
 *
 * Outside an effect it does nothing, which is deliberate: a component body
 * that registers cleanup should not have to know whether it is being rendered
 * reactively or just once.
 *
 * @since 1.10.2
 */
export const onCleanup = (fn: Dispose): void => {
  if (current === null || typeof fn !== 'function') return;
  current.cleanups.push(fn);
};

/**
 * Run `body` without subscribing to anything it reads.
 *
 * For where an effect needs a value but must not wake when it moves — a log
 * line that mentions the count without depending on it.
 *
 * @since 1.10.2
 */
export const untrack = <T>(body: () => T): T => {
  const previous = current;
  current = null;
  try {
    return body();
  } finally {
    current = previous;
  }
};

/**
 * Apply several writes as one, so effects run once, at the end.
 *
 * Writes are already batched to a microtask, so this is for where the effects
 * must have run by the time the next line executes.
 *
 * @since 1.10.2
 */
export const batch = <T>(body: () => T): T => {
  batchDepth++;
  try {
    return body();
  } finally {
    batchDepth--;
    if (batchDepth === 0 && queue.length > 0) {
      queued = false;
      flush();
    }
  }
};

/**
 * Run every pending effect now.
 *
 * Effects are queued on a microtask, which is right for an application and
 * awkward for a test that wants to assert on the result of a write. This
 * drains the queue synchronously.
 *
 * @since 1.10.2
 */
export const flushEffects = (): void => {
  if (queue.length > 0) {
    queued = false;
    flush();
  }
};

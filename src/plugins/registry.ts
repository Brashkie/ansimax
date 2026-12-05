/**
 * ansimax/plugins/registry — one namespaced registry, Phase 13.
 *
 * Themes, fonts and animations all want the same thing: a place to put named
 * contributions, a rule for what happens when two of them pick the same name,
 * and a way to hand back only what belongs to one contributor. Written three
 * times that would be three sets of near-identical bugs, so it is written
 * once and typed by what it holds.
 *
 * The naming rule is the part that earns its place. A contribution is stored
 * under `scope/name`, and a bare `name` belongs to the scope `'local'` — so
 * two packages that both ship a `dracula` theme are `acme/dracula` and
 * `other/dracula` and neither can take the other's slot, while a user's own
 * `dracula` stays reachable as just `dracula`. Collisions within a scope are
 * an error rather than a silent overwrite, because a package that quietly
 * replaces another's work is the thing a registry exists to prevent.
 *
 * @module
 * @since 1.10.3
 */

/** The scope a bare name belongs to. */
export const LOCAL_SCOPE = 'local';

/** A validated entry, with its name split out. */
export interface RegistryEntry<T> {
  /** The full `scope/name` key. */
  key: string;
  /** The contributing scope — `'local'` for a bare name. */
  scope: string;
  /** The name within the scope. */
  name: string;
  value: T;
}

/** Options for {@link createRegistry}. */
export interface RegistryOptions<T> {
  /**
   * What this registry holds, for error messages: `'theme'`, `'font'`. Shows
   * up in every throw, which is the difference between a usable error and a
   * puzzle.
   */
  kind: string;
  /**
   * Checked before anything is stored. Return a string to reject with that
   * reason; return nothing to accept. A registry that accepts a malformed
   * contribution fails later, somewhere else, in the renderer.
   */
  // A validator that just checks and returns nothing is `() => void`, which
  // is not assignable to `string | undefined`.
  // biome-ignore lint/suspicious/noConfusingVoidType: `undefined` rejects `() => { check(); }`
  validate?: (value: T, key: string) => string | void;
  /** Entries present from the start, by full key. */
  initial?: Record<string, T>;
}

/** Options for {@link Registry.register}. */
export interface RegisterOptions {
  /** Replace an existing entry instead of throwing. Default `false`. */
  replace?: boolean;
}

/** A named collection of contributions. */
export interface Registry<T> {
  /** What this registry holds, as given to {@link createRegistry}. */
  readonly kind: string;
  /**
   * Add a contribution under `name`, which may be `scope/name`.
   *
   * Throws `TypeError` (`ANSIMAX_REGISTRY_NAME`) for a name that is not a
   * usable key, `TypeError` (`ANSIMAX_REGISTRY_INVALID`) when `validate`
   * rejects the value, and `Error` (`ANSIMAX_REGISTRY_DUPLICATE`) when the
   * key is taken and `replace` was not asked for.
   */
  register(name: string, value: T, opts?: RegisterOptions): string;
  /** Register several at once. All are validated before any is stored. */
  registerAll(entries: Record<string, T>, opts?: RegisterOptions): string[];
  /** The value under `name`, or `undefined`. A bare name means `local/name`. */
  get(name: string): T | undefined;
  /** Whether `name` is registered. */
  has(name: string): boolean;
  /** Remove `name`. Returns whether there was anything there. */
  unregister(name: string): boolean;
  /** Every key, in registration order. */
  keys(): string[];
  /** Every entry, in registration order. */
  entries(): RegistryEntry<T>[];
  /** The entries contributed by one scope, in registration order. */
  byScope(scope: string): RegistryEntry<T>[];
  /** Remove everything, or just one scope's contributions. */
  clear(scope?: string): number;
  /** How many entries there are. */
  readonly size: number;
}

/** A name is `scope/name` or a bare `name`; both parts must be usable. */
const PART = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/** `a` or `an`, so an error about an 'entry' or an 'animation' reads right. */
const article = (word: string): string => ('aeiou'.includes(word[0] ?? '') ? 'an' : 'a');

const splitKey = (raw: string, kind: string): { scope: string; name: string } => {
  if (typeof raw !== 'string' || raw.length === 0) {
    throw new TypeError(
      `ANSIMAX_REGISTRY_NAME: ${article(kind)} ${kind} name must be a non-empty string`,
    );
  }
  const slash = raw.indexOf('/');
  const scope = slash < 0 ? LOCAL_SCOPE : raw.slice(0, slash);
  const name = slash < 0 ? raw : raw.slice(slash + 1);
  if (raw.indexOf('/', slash + 1) >= 0) {
    throw new TypeError(
      `ANSIMAX_REGISTRY_NAME: ${article(kind)} ${kind} name holds at most one '/' `
      + `(got ${JSON.stringify(raw)})`,
    );
  }
  if (!PART.test(scope) || !PART.test(name)) {
    throw new TypeError(
      `ANSIMAX_REGISTRY_NAME: ${JSON.stringify(raw)} is not a usable ${kind} name — `
      + "use letters, digits, '.', '_' or '-', optionally as 'scope/name'",
    );
  }
  return { scope, name };
};

/**
 * A registry of named contributions of one kind.
 *
 * @example
 * ```js
 * import { createRegistry } from 'ansimax';
 *
 * const fonts = createRegistry({
 *   kind: 'font',
 *   validate: (f) => (typeof f.height === 'number' ? undefined : 'needs a height'),
 * });
 *
 * fonts.register('big', { height: 8 });              // → 'local/big'
 * fonts.register('acme/slant', { height: 6 });       // → 'acme/slant'
 * fonts.get('big').height;                           // → 8
 * fonts.byScope('acme').map((e) => e.name);           // → ['slant']
 *
 * fonts.register('big', { height: 9 });
 * // throws ANSIMAX_REGISTRY_DUPLICATE — say { replace: true } to mean it
 * ```
 *
 * @since 1.10.3
 */
export const createRegistry = <T>(opts: RegistryOptions<T>): Registry<T> => {
  const kind = typeof opts.kind === 'string' && opts.kind.length > 0 ? opts.kind : 'entry';
  const validate = typeof opts.validate === 'function' ? opts.validate : null;
  const store = new Map<string, RegistryEntry<T>>();

  const fullKey = (raw: string): string => {
    const { scope, name } = splitKey(raw, kind);
    return `${scope}/${name}`;
  };

  const put = (raw: string, value: T, replace: boolean): RegistryEntry<T> => {
    const { scope, name } = splitKey(raw, kind);
    const key = `${scope}/${name}`;
    if (validate) {
      const reason = validate(value, key);
      if (typeof reason === 'string' && reason.length > 0) {
        throw new TypeError(`ANSIMAX_REGISTRY_INVALID: ${kind} ${JSON.stringify(key)} — ${reason}`);
      }
    }
    if (!replace && store.has(key)) {
      throw new Error(
        `ANSIMAX_REGISTRY_DUPLICATE: ${article(kind)} ${kind} named ${JSON.stringify(key)} `
        + 'is already registered — pass { replace: true } to take its place on purpose',
      );
    }
    return { key, scope, name, value };
  };

  const registry: Registry<T> = {
    kind,
    register(name: string, value: T, options: RegisterOptions = {}): string {
      const entry = put(name, value, options.replace === true);
      // Delete first so a replacement moves to the end of the order, which is
      // what "registered last" should mean when the entries are listed.
      store.delete(entry.key);
      store.set(entry.key, entry);
      return entry.key;
    },
    registerAll(entries: Record<string, T>, options: RegisterOptions = {}): string[] {
      if (entries === null || typeof entries !== 'object') {
        throw new TypeError(`ANSIMAX_REGISTRY_NAME: ${kind} entries must be an object`);
      }
      // Validated as a set before anything is stored, so a bad entry halfway
      // through cannot leave the registry half-updated.
      const prepared = Object.keys(entries).map(
        (name) => put(name, entries[name] as T, options.replace === true),
      );
      for (const entry of prepared) {
        store.delete(entry.key);
        store.set(entry.key, entry);
      }
      return prepared.map((entry) => entry.key);
    },
    get(name: string): T | undefined {
      try {
        return store.get(fullKey(name))?.value;
      } catch {
        // An unusable name is simply not registered; asking is not an error.
        return undefined;
      }
    },
    has(name: string): boolean {
      try {
        return store.has(fullKey(name));
      } catch {
        return false;
      }
    },
    unregister(name: string): boolean {
      try {
        return store.delete(fullKey(name));
      } catch {
        return false;
      }
    },
    keys(): string[] {
      return [...store.keys()];
    },
    entries(): RegistryEntry<T>[] {
      return [...store.values()].map((entry) => ({ ...entry }));
    },
    byScope(scope: string): RegistryEntry<T>[] {
      return [...store.values()]
        .filter((entry) => entry.scope === scope)
        .map((entry) => ({ ...entry }));
    },
    clear(scope?: string): number {
      if (scope === undefined) {
        const had = store.size;
        store.clear();
        return had;
      }
      let removed = 0;
      for (const [key, entry] of [...store.entries()]) {
        if (entry.scope === scope) {
          store.delete(key);
          removed++;
        }
      }
      return removed;
    },
    get size(): number {
      return store.size;
    },
  };

  if (opts.initial !== undefined && opts.initial !== null) {
    registry.registerAll(opts.initial);
  }
  return registry;
};

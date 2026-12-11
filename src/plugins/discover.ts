/**
 * ansimax/plugins/discover — finding the plugins that are installed, Phase 13.
 *
 * The roadmap's last Phase 13 item was a "theme marketplace", and most of what
 * that phrase means is not a library's job: a place to browse and a reason to
 * trust what is there is npm's work, not ours, and building a second registry
 * would be inventing a problem.
 *
 * What *is* a library's job is the half npm cannot do: given a project that
 * has installed some plugins, find them, read what they contribute, check that
 * it is well formed, and load it. That is this module, and it closes the item
 * honestly — the discovery is real, the marketplace stays npm's.
 *
 * A plugin declares itself in its own `package.json`:
 *
 * ```json
 *   {
 *     "name": "ansimax-plugin-dracula",
 *     "keywords": ["ansimax-plugin"],
 *     "ansimax": { "plugin": "./dist/plugin.js" }
 *   }
 * ```
 *
 * Two decisions worth stating, because both are about not surprising anyone:
 *
 * - **Discovery reads, it does not execute.** {@link discoverPlugins} returns
 *   what it found and where; loading is {@link loadPlugin}, a separate call
 *   the caller makes deliberately. A function that scanned `node_modules` and
 *   ran whatever it found would be a supply-chain hazard dressed as a
 *   convenience.
 * - **The filesystem is injected.** The directory reader and the manifest
 *   reader are both parameters, defaulting to `node:fs` lazily — the same rule
 *   the file prompt follows. So this is testable without a filesystem, and it
 *   works over anything that can list names and return text: a bundle
 *   manifest, a lockfile, a remote index.
 *
 * @module
 * @since 1.11.0
 */

import type { CycleError, DagEdge } from '../dag/index.js';
import { topoSort } from '../dag/index.js';

/** The marker a package uses to say it is an ansimax plugin. @since 1.11.0 */
export const PLUGIN_KEYWORD = 'ansimax-plugin';

/** What a discovered package declares. @since 1.11.0 */
export interface PluginManifest {
  /** The package name, which is also the scope its contributions land in. */
  name: string;
  /** Its version, when the manifest states one. */
  version: string | null;
  /** Its description, when it states one. */
  description: string | null;
  /** The entry point its `ansimax.plugin` field names, relative to the package. */
  entry: string | null;
  /** Where the package was found. */
  dir: string;
  /** What it says it contributes — `themes`, `fonts`, `animations`. */
  contributes: readonly string[];
  /**
   * The plugins it declares it must be applied after, from `ansimax.after`.
   *
   * A plugin that extends another's theme, or that refines a capability the
   * other registers, has to go second — and the order a scan happens to find
   * packages in is alphabetical, which says nothing about that.
   */
  after: readonly string[];
  /**
   * The names in {@link PluginManifest.after} that are not installed.
   *
   * Not a reason to reject the plugin: a dependency may be optional, and a
   * plugin that works better alongside another still works alone. It is
   * reported because "I installed it and nothing happened" usually has its
   * answer here.
   */
  missing: readonly string[];
}

/** A package that declared itself but could not be accepted. @since 1.11.0 */
export interface PluginProblem {
  /** Where it was found. */
  dir: string;
  /** The package name, when it had a readable one. */
  name: string | null;
  /** What is wrong, in a sentence a user can act on. */
  reason: string;
}

/** What a scan found. @since 1.11.0 */
export interface Discovery {
  /** The plugins that are well formed, sorted by name for a stable order. */
  plugins: PluginManifest[];
  /** The packages that declared themselves but are not usable. */
  problems: PluginProblem[];
  /** Directories that were scanned. */
  scanned: readonly string[];
}

/** Lists the entries of a directory. @since 1.11.0 */
export type ListDir = (dir: string) => readonly string[];
/** Reads a file as text, or returns `null` when it is not there. @since 1.11.0 */
export type ReadText = (path: string) => string | null;

/** Options for {@link discoverPlugins}. @since 1.11.0 */
export interface DiscoverOptions {
  /** Where to look. Default `['node_modules']`. */
  roots?: readonly string[];
  /** Directory lister. Default a lazy `node:fs.readdirSync`. */
  listDir?: ListDir;
  /** Text reader. Default a lazy `node:fs.readFileSync`. */
  readText?: ReadText;
  /**
   * Accept a package whose name matches this prefix even without the keyword.
   * Default `'ansimax-plugin-'`.
   *
   * The keyword is the contract; the prefix is a courtesy, because a package
   * called `ansimax-plugin-dracula` that forgot the keyword is obviously
   * trying to be one and saying so is more useful than ignoring it.
   */
  prefix?: string;
  /** Require the keyword, ignoring the prefix. Default `false`. */
  strict?: boolean;
}

/** `'/'`-joined, which is what both platforms accept in a require path. */
const join = (...parts: string[]): string => parts
  .filter((p) => p.length > 0)
  .join('/')
  .replace(/\/{2,}/g, '/');

const lazyFs = (): { listDir: ListDir; readText: ReadText } => {
  // Required lazily and inside a guard for the same reason the file prompt
  // does it: importing this module must not require a filesystem to exist.
  let fs: typeof import('node:fs') | null = null;
  try {
    fs = require('node:fs') as typeof import('node:fs');
  } catch {
    // A runtime with no node:fs at all. Unreachable from a Node test, which
    // is why the guards below exist and why they are marked: the hint covers
    // only the statement directly after it, so each one sits on its own line.
    // istanbul ignore next
    fs = null;
  }
  return {
    listDir: (dir) => {
      // istanbul ignore next
      if (fs === null) return [];
      try {
        return fs.readdirSync(dir);
      } catch {
        // A root that is not there is not an error: nothing is installed.
        return [];
      }
    },
    readText: (path) => {
      // istanbul ignore next
      if (fs === null) return null;
      try {
        return fs.readFileSync(path, 'utf8');
      } catch {
        return null;
      }
    },
  };
};

/** The contribution keys a plugin object may carry, for the manifest summary. */
const CONTRIBUTION_KEYS = ['themes', 'fonts', 'animations'] as const;

/**
 * Read one package directory as a plugin manifest.
 *
 * Returns the manifest, a problem, or `null` when the package simply is not a
 * plugin — which is the overwhelmingly common case and is not an error.
 */
const readManifest = (
  dir: string,
  read: ReadText,
  prefix: string,
  strict: boolean,
): PluginManifest | PluginProblem | null => {
  const text = read(join(dir, 'package.json'));
  if (text === null) return null;

  let pkg: Record<string, unknown>;
  try {
    pkg = JSON.parse(text) as Record<string, unknown>;
  } catch {
    // A package.json that does not parse is npm's problem, not a plugin
    // problem — this only reports it when the directory looked like a plugin.
    const looksLikeOne = prefix.length > 0 && dir.includes(prefix);
    return looksLikeOne
      ? { dir, name: null, reason: 'its package.json is not valid JSON' }
      : null;
  }

  const name = typeof pkg.name === 'string' ? pkg.name : null;
  const keywords = Array.isArray(pkg.keywords) ? pkg.keywords : [];
  const tagged = keywords.includes(PLUGIN_KEYWORD);
  const prefixed = !strict && prefix.length > 0 && name?.startsWith(prefix) === true;
  if (!tagged && !prefixed) return null;

  if (name === null) return { dir, name: null, reason: 'its package.json has no name' };

  const config = pkg.ansimax;
  if (config === undefined || config === null || typeof config !== 'object') {
    return {
      dir,
      name,
      reason: `it declares the "${PLUGIN_KEYWORD}" keyword but has no "ansimax" field`,
    };
  }
  const entry = (config as Record<string, unknown>).plugin;
  if (entry !== undefined && typeof entry !== 'string') {
    return { dir, name, reason: 'its "ansimax.plugin" field is not a path' };
  }

  const declared = (config as Record<string, unknown>).contributes;
  const contributes: string[] = [];
  if (Array.isArray(declared)) {
    for (const key of declared) if (typeof key === 'string') contributes.push(key);
  } else {
    for (const key of CONTRIBUTION_KEYS) {
      if ((config as Record<string, unknown>)[key] !== undefined) contributes.push(key);
    }
  }

  const declaredAfter = (config as Record<string, unknown>).after;
  const after: string[] = [];
  if (Array.isArray(declaredAfter)) {
    for (const dep of declaredAfter) {
      if (typeof dep === 'string' && dep.length > 0 && dep !== name) after.push(dep);
    }
  }

  return {
    name,
    version: typeof pkg.version === 'string' ? pkg.version : null,
    description: typeof pkg.description === 'string' ? pkg.description : null,
    entry: typeof entry === 'string' ? entry : null,
    dir,
    contributes,
    after,
    missing: [],
  };
};

/**
 * Put the plugins in dependency order, in place.
 *
 * The sort itself is Phase 13's own `topoSort` — the machinery for exactly
 * this was built in v1.7.6 for pipeline stages and had nothing to order but
 * stages. Ties keep the alphabetical order they arrive in, so the result is
 * the same from one run to the next.
 *
 * A declared dependency that is not installed is recorded on the manifest and
 * otherwise ignored, because `topoSort` ignores an edge naming a node it does
 * not have and an optional dependency is a real thing.
 *
 * A CYCLE IS REPORTED, NOT THROWN. Discovery's whole contract is that it
 * tells you what it found and what is wrong with it; throwing from a scan
 * would mean one bad package in `node_modules` takes down a program that
 * never asked for it. The plugins in the loop stay in alphabetical order and
 * each gets a problem naming the loop, which is the actionable error this
 * phase promised.
 */
const orderByDependencies = (
  plugins: PluginManifest[],
  problems: PluginProblem[],
): void => {
  const names = new Set(plugins.map((plugin) => plugin.name));
  const edges: DagEdge[] = [];
  for (const plugin of plugins) {
    const missing: string[] = [];
    for (const dep of plugin.after) {
      if (names.has(dep)) edges.push({ before: dep, after: plugin.name });
      else missing.push(dep);
    }
    (plugin as { missing: readonly string[] }).missing = missing;
  }
  if (edges.length === 0) return;

  let order: string[];
  try {
    order = topoSort(plugins.map((plugin) => plugin.name), edges);
  } catch (error) {
    // `topoSort` throws `CycleError` and nothing else — its own non-throwing
    // companion documents that and rethrows anything else, so a guard here
    // would be a branch that cannot be taken.
    const { cycle } = error as CycleError;
    const inCycle = new Set(cycle);
    for (const plugin of plugins) {
      if (!inCycle.has(plugin.name)) continue;
      problems.push({
        dir: plugin.dir,
        name: plugin.name,
        reason: `its "ansimax.after" is part of a dependency cycle: ${cycle.join(' -> ')}`,
      });
    }
    return;
  }

  const rank = new Map(order.map((name, index) => [name, index]));
  plugins.sort((a, b) => (rank.get(a.name) as number) - (rank.get(b.name) as number));
};

const isProblem = (
  value: PluginManifest | PluginProblem,
): value is PluginProblem => 'reason' in value;

/**
 * Find the installed packages that declare themselves ansimax plugins.
 *
 * Scoped packages are followed one level down, because `@acme/ansimax-theme`
 * lives at `node_modules/@acme/ansimax-theme` and a scan that stopped at the
 * top would miss every scoped plugin.
 *
 * Nothing is executed. The result says what is there; {@link loadPlugin} is
 * the separate, deliberate step that runs it.
 *
 * @example
 * ```js
 * import { discoverPlugins } from 'ansimax';
 *
 * // Against a real node_modules:
 * const found = discoverPlugins();
 * found.plugins.map((p) => p.name);
 *
 * // Or against anything that can list names and return text:
 * const files = {
 *   'mods/ansimax-plugin-neon/package.json': JSON.stringify({
 *     name: 'ansimax-plugin-neon',
 *     version: '1.0.0',
 *     keywords: ['ansimax-plugin'],
 *     ansimax: { plugin: './plugin.js', contributes: ['themes'] },
 *   }),
 * };
 * const scan = discoverPlugins({
 *   roots: ['mods'],
 *   listDir: () => ['ansimax-plugin-neon'],
 *   readText: (path) => files[path] ?? null,
 * });
 * scan.plugins[0].name;          // 'ansimax-plugin-neon'
 * scan.plugins[0].contributes;   // ['themes']
 * ```
 *
 * @since 1.11.0
 */
export const discoverPlugins = (opts: DiscoverOptions = {}): Discovery => {
  const fallback = opts.listDir === undefined || opts.readText === undefined
    ? lazyFs()
    : null;
  const listDir = opts.listDir ?? (fallback as { listDir: ListDir }).listDir;
  const readText = opts.readText ?? (fallback as { readText: ReadText }).readText;
  const roots = Array.isArray(opts.roots) && opts.roots.length > 0
    ? opts.roots
    : ['node_modules'];
  const prefix = typeof opts.prefix === 'string' ? opts.prefix : 'ansimax-plugin-';
  const strict = opts.strict === true;

  const plugins: PluginManifest[] = [];
  const problems: PluginProblem[] = [];
  const scanned: string[] = [];
  // A package can be reachable through more than one root; the first wins,
  // which matches how a resolver would find it.
  const seen = new Set<string>();

  const consider = (dir: string): void => {
    const result = readManifest(dir, readText, prefix, strict);
    if (result === null) return;
    if (isProblem(result)) { problems.push(result); return; }
    if (seen.has(result.name)) return;
    seen.add(result.name);
    plugins.push(result);
  };

  for (const root of roots) {
    if (typeof root !== 'string' || root.length === 0) continue;
    scanned.push(root);
    for (const entry of listDir(root)) {
      if (typeof entry !== 'string' || entry.startsWith('.')) continue;
      const dir = join(root, entry);
      if (entry.startsWith('@')) {
        // A scope is a directory of packages, not a package.
        for (const inner of listDir(dir)) {
          if (typeof inner === 'string' && !inner.startsWith('.')) consider(join(dir, inner));
        }
        continue;
      }
      consider(dir);
    }
  }

  // Alphabetical first, so the dependency sort has a deterministic input and
  // two plugins with no relation between them always come out the same way.
  plugins.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  orderByDependencies(plugins, problems);
  problems.sort((a, b) => (a.dir < b.dir ? -1 : a.dir > b.dir ? 1 : 0));
  return { plugins, problems, scanned };
};

/** Loads a module by path. Injected so loading is testable. @since 1.11.0 */
export type LoadModule = (path: string) => unknown;

/**
 * Load what a discovered plugin exports.
 *
 * Separate from discovery on purpose: finding a package is reading, running it
 * is not, and the second should be a decision rather than a side effect of the
 * first. Pass the manifests you have chosen to trust.
 *
 * Returns the plugin object the package exports — `default` when it has one,
 * since both module systems are in use — ready for `applyPlugin`. Throws with
 * a named error when the manifest has no entry or the module does not export
 * an object, because a caller that asked for this one plugin wants to know it
 * failed rather than get `undefined`.
 *
 * @example
 * ```js
 * import { discoverPlugins, loadPlugin, applyPlugin } from 'ansimax';
 *
 * for (const manifest of discoverPlugins().plugins) {
 *   const installed = applyPlugin(loadPlugin(manifest));
 *   // installed.remove() takes it back out again
 * }
 * ```
 *
 * @since 1.11.0
 */
export const loadPlugin = (
  manifest: PluginManifest,
  load?: LoadModule,
): Record<string, unknown> => {
  if (manifest === null || typeof manifest !== 'object' || typeof manifest.name !== 'string') {
    throw new TypeError('ANSIMAX_PLUGIN_MANIFEST: expected a manifest from discoverPlugins');
  }
  if (typeof manifest.entry !== 'string' || manifest.entry.length === 0) {
    throw new TypeError(
      `ANSIMAX_PLUGIN_ENTRY: ${manifest.name} declares no "ansimax.plugin" entry to load`,
    );
  }
  const path = manifest.entry.startsWith('.')
    ? join(manifest.dir, manifest.entry.replace(/^\.\/?/, ''))
    : manifest.entry;

  const loader: LoadModule = load ?? ((target) => {
    const req = require as (id: string) => unknown;
    return req(target);
  });

  const loaded = loader(path);
  const value = loaded !== null && typeof loaded === 'object' && 'default' in loaded
    ? (loaded as { default: unknown }).default
    : loaded;
  if (value === null || typeof value !== 'object') {
    throw new TypeError(
      `ANSIMAX_PLUGIN_EXPORT: ${manifest.name} at ${path} does not export a plugin object`,
    );
  }
  // The package's own name is the scope its contributions land in, which is
  // what keeps two packages shipping a `dracula` theme from colliding.
  const plugin = { ...(value as Record<string, unknown>) };
  if (typeof plugin.name !== 'string' || plugin.name.length === 0) plugin.name = manifest.name;
  return plugin;
};

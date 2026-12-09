/**
 * ansimax/plugins — what a package may contribute, Phase 13.
 *
 * A plugin is a plain object. Not a class to extend, not a lifecycle to
 * implement, not a base to import — an object a package exports, which this
 * module validates and applies. That shape is deliberate: a package that
 * contributes two themes should not have to depend on ansimax to do it, and
 * an object it can write by hand means it does not.
 *
 * ```js
 * // the package
 * export default {
 *   name: 'acme-terminal',
 *   themes: { midnight: { ... } },
 *   fonts: { slab: { ... } },
 *   capabilities: (caps) => (caps.program === 'acme' ? { colorDepth: 'truecolor' } : undefined),
 * };
 *
 * // the program
 * import { applyPlugin } from 'ansimax';
 * import acme from 'acme-terminal';
 *
 * const installed = applyPlugin(acme);
 * installed.keys;      // → ['acme-terminal/midnight', 'acme-terminal/slab']
 * installed.remove();  // every contribution, taken back out
 * ```
 *
 * Contributions land under the plugin's own name as their scope, which is
 * what makes two packages shipping a `dracula` theme a non-event. Applying a
 * plugin hands back a function that removes exactly what it added, so a host
 * can load and unload one without the registries slowly filling with things
 * nobody can name.
 *
 * What this is not: a marketplace. Fetching, trust, versions and discovery
 * belong to npm, which already does them. The part that belongs in a library
 * is the contract a contribution is held to, and that is what is here.
 *
 * @module
 * @since 1.10.3
 */

import { createRegistry } from './registry.js';
import type { Registry } from './registry.js';
import { registerCapabilityProvider } from './capabilities.js';
import type { CapabilityProvider } from './capabilities.js';
import type { Renderer } from './renderer.js';

export { createRegistry, LOCAL_SCOPE } from './registry.js';
import { discoverPlugins as _discoverPlugins, loadPlugin as _loadPlugin } from './discover.js';
export type {
  Registry, RegistryEntry, RegistryOptions, RegisterOptions,
} from './registry.js';
export {
  registerCapabilityProvider, capabilityProviders, clearCapabilityProviders,
  resolveCapabilities, withCapabilities,
} from './capabilities.js';
export type { CapabilityProvider } from './capabilities.js';
export { streamRenderer, stringRenderer } from './renderer.js';
// v1.11.0 — Phase 13 closed: finding what is installed (see ./discover.ts)
export { discoverPlugins, loadPlugin, PLUGIN_KEYWORD } from './discover.js';
export type {
  Discovery, PluginManifest, PluginProblem, DiscoverOptions,
  ListDir, ReadText, LoadModule,
} from './discover.js';
export type {
  Renderer, WritableLike, StreamRendererOptions, StringRenderer, StringRendererOptions,
} from './renderer.js';

/** A contributed figlet-style font. Shape is the contributor's; this is the floor. */
export interface FontContribution {
  /** Rows per glyph. */
  height: number;
  /** Glyph rows by character. */
  glyphs: Record<string, string[]>;
  /** What to draw for a character the font does not have. */
  fallback?: string[];
}

/** A contributed animation: the frames, and how fast to show them. */
export interface AnimationContribution {
  /** The frames, in order. */
  frames: string[];
  /** Milliseconds per frame. Default is the consumer's. */
  interval?: number;
}

/**
 * Fonts contributed by plugins, by `scope/name`.
 *
 * Separate from the renderer's own built-in font handling: this is where
 * *contributed* fonts live, so a consumer can list what is available without
 * the built-ins and a plugin's font can be removed again.
 *
 * @since 1.10.3
 */
export const fonts: Registry<FontContribution> = createRegistry<FontContribution>({
  kind: 'font',
  validate: (font) => {
    if (font === null || typeof font !== 'object') return 'must be an object';
    if (!Number.isFinite(font.height) || font.height < 1) return 'needs a height of at least 1';
    if (font.glyphs === null || typeof font.glyphs !== 'object') return 'needs a glyphs object';
    return undefined;
  },
});

/**
 * Animations contributed by plugins, by `scope/name`.
 *
 * @since 1.10.3
 */
export const animations: Registry<AnimationContribution> = createRegistry<AnimationContribution>({
  kind: 'animation',
  validate: (animation) => {
    if (animation === null || typeof animation !== 'object') return 'must be an object';
    if (!Array.isArray(animation.frames) || animation.frames.length === 0) {
      return 'needs a non-empty frames array';
    }
    if (animation.frames.some((frame) => typeof frame !== 'string')) {
      return 'every frame must be a string';
    }
    if (animation.interval !== undefined
      && (!Number.isFinite(animation.interval) || animation.interval <= 0)) {
      return 'interval must be a positive number of milliseconds';
    }
    return undefined;
  },
});

/**
 * Themes contributed by plugins, by `scope/name`.
 *
 * Deliberately not the same store as a `createTheme()` instance's own
 * registry, which is per-instance and seeded from the built-ins. A plugin
 * contributes *here*, and a host decides which contributions to hand to which
 * theme instance — rather than a package reaching into an instance it has
 * never seen.
 *
 * @since 1.10.3
 */
export const themes: Registry<Record<string, unknown>> = createRegistry<Record<string, unknown>>({
  kind: 'theme',
  validate: (theme) => (
    theme === null || typeof theme !== 'object' ? 'must be an object' : undefined
  ),
});

/** What a package may contribute. Every field is optional. */
export interface Plugin {
  /**
   * The plugin's name, which becomes the scope of everything it contributes.
   * Letters, digits, `.`, `_` and `-`.
   */
  name: string;
  /** Free-form, for a host that wants to show what is loaded. */
  version?: string;
  description?: string;
  /** Themes, by name within this plugin's scope. */
  themes?: Record<string, Record<string, unknown>>;
  /** Fonts, by name within this plugin's scope. */
  fonts?: Record<string, FontContribution>;
  /** Animations, by name within this plugin's scope. */
  animations?: Record<string, AnimationContribution>;
  /** A capability provider, registered for as long as the plugin is applied. */
  capabilities?: CapabilityProvider;
  /** A renderer the host may choose to use. Registering it does not install it. */
  renderer?: Renderer;
  /** Run once when the plugin is applied. Anything it returns is teardown. */
  // A setup with no teardown to register returns nothing, and that is
  // `void`, not `undefined`.
  // biome-ignore lint/suspicious/noConfusingVoidType: `undefined` rejects `() => { work(); }`
  setup?: () => (() => void) | void;
}

/** What {@link applyPlugin} hands back. */
export interface InstalledPlugin {
  name: string;
  /** Every registry key this plugin added, in the order they were added. */
  keys: string[];
  /** The renderer it offered, if any. */
  renderer: Renderer | null;
  /** Take every contribution back out. Idempotent. */
  remove(): void;
}

const PLUGIN_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * Validate a plugin and apply its contributions.
 *
 * Everything is checked before anything is registered, so a plugin with one
 * malformed font does not get half-installed — which would leave a host with
 * contributions it cannot name and cannot remove.
 *
 * @example
 * ```js
 * import { applyPlugin, fonts, resolveCapabilities } from 'ansimax';
 *
 * const installed = applyPlugin({
 *   name: 'acme',
 *   fonts: { slab: { height: 5, glyphs: { A: ['###', '# #', '###', '# #', '# #'] } } },
 *   capabilities: () => ({ colorDepth: 'truecolor' }),
 * });
 *
 * fonts.get('acme/slab').height;        // → 5
 * resolveCapabilities().colorDepth;      // → 'truecolor'
 * installed.remove();
 * fonts.has('acme/slab');                // → false
 * ```
 *
 * @since 1.10.3
 */
export const applyPlugin = (plugin: Plugin): InstalledPlugin => {
  if (plugin === null || typeof plugin !== 'object') {
    throw new TypeError('ANSIMAX_PLUGIN_SHAPE: a plugin must be an object');
  }
  const { name } = plugin;
  if (typeof name !== 'string' || !PLUGIN_NAME.test(name)) {
    throw new TypeError(
      `ANSIMAX_PLUGIN_NAME: ${JSON.stringify(name)} is not a usable plugin name — `
      + "use letters, digits, '.', '_' or '-'",
    );
  }

  // Scope every contribution to the plugin, then validate the lot through the
  // registries themselves before a single entry is stored.
  const scoped = <T>(
    source: Record<string, T> | undefined, registry: Registry<T>,
  ): Record<string, T> => {
    if (source === undefined || source === null) return {};
    if (typeof source !== 'object') {
      throw new TypeError(
        `ANSIMAX_PLUGIN_SHAPE: ${name}'s ${registry.kind}s must be an object`,
      );
    }
    const out: Record<string, T> = {};
    for (const key of Object.keys(source)) {
      out[`${name}/${key}`] = source[key] as T;
    }
    return out;
  };

  const themeEntries = scoped(plugin.themes, themes);
  const fontEntries = scoped(plugin.fonts, fonts);
  const animationEntries = scoped(plugin.animations, animations);

  if (plugin.capabilities !== undefined && typeof plugin.capabilities !== 'function') {
    throw new TypeError(`ANSIMAX_PLUGIN_SHAPE: ${name}'s capabilities must be a function`);
  }
  if (plugin.setup !== undefined && typeof plugin.setup !== 'function') {
    throw new TypeError(`ANSIMAX_PLUGIN_SHAPE: ${name}'s setup must be a function`);
  }

  const keys: string[] = [];
  const undo: Array<() => void> = [];
  try {
    for (const [source, registry] of [
      [themeEntries, themes],
      [fontEntries, fonts],
      [animationEntries, animations],
    ] as const) {
      if (Object.keys(source).length === 0) continue;
      const added = (registry as Registry<unknown>).registerAll(source as Record<string, unknown>);
      keys.push(...added);
      undo.push(() => {
        for (const key of added) (registry as Registry<unknown>).unregister(key);
      });
    }
    if (plugin.capabilities) {
      undo.push(registerCapabilityProvider(plugin.capabilities, name));
    }
    if (plugin.setup) {
      const teardown = plugin.setup();
      if (typeof teardown === 'function') undo.push(teardown);
    }
  } catch (error) {
    // Half an installation is worse than none: unwind what did land.
    for (const fn of undo.reverse()) {
      try {
        fn();
      } catch {
        /* a failing undo must not hide the error that caused it */
      }
    }
    throw error;
  }

  let removed = false;
  return {
    name,
    keys,
    renderer: plugin.renderer ?? null,
    remove(): void {
      if (removed) return;
      removed = true;
      for (const fn of undo.reverse()) {
        try {
          fn();
        } catch {
          /* one contribution refusing to leave must not keep the others in */
        }
      }
    },
  };
};

/** Namespace form, for the default export. */
export const plugins = {
  registry: createRegistry,
  apply: applyPlugin,
  fonts,
  animations,
  themes,
  // v1.11.0
  discover: _discoverPlugins,
  load: _loadPlugin,
};

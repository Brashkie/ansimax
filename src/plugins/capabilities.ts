/**
 * ansimax/plugins/capabilities — pluggable terminal detection, Phase 13.
 *
 * `detectCapabilities` reads the environment and answers as well as the
 * environment allows, which is not always well: a terminal that supports
 * truecolor but sets no variable saying so, a CI provider nobody has heard
 * of, a test that wants to know what the library does on a 16-color terminal
 * without being on one.
 *
 * A provider is a function that sees what detection concluded and returns the
 * parts it knows better. Providers run in registration order and each sees
 * the result of the ones before it, so a later provider can refine an earlier
 * one's answer rather than having to restate the whole thing.
 *
 * Detection itself is untouched: this wraps it. Nothing that calls
 * `detectCapabilities` directly changes behaviour, which matters because
 * overriding what a terminal can do is a decision a program makes about
 * itself and not something a library should arrange behind its back.
 *
 * @module
 * @since 1.10.3
 */

import { detectCapabilities } from '../utils/capabilities.js';
import type { TerminalCapabilities } from '../utils/capabilities.js';

/**
 * Refines what detection concluded.
 *
 * Return only the fields this provider knows about, or nothing at all to
 * leave the answer as it stands. A provider that throws is skipped — a
 * detector is a guess by nature and one bad guess should not take down the
 * program it was meant to help.
 */
// A provider that inspects and returns nothing is `() => void`, which is not
// assignable to `Partial<T> | undefined` — so the suggested fix would reject
// the simplest provider there is.
export type CapabilityProvider = (
  current: TerminalCapabilities,
  // biome-ignore lint/suspicious/noConfusingVoidType: `undefined` rejects `() => { look(); }`
) => Partial<TerminalCapabilities> | void;

/** A registered provider, with the handle that removes it. */
interface Registered {
  name: string;
  provider: CapabilityProvider;
}

const providers: Registered[] = [];

/** Fields a provider may set, so a stray key cannot invent a capability. */
const FIELDS: ReadonlyArray<keyof TerminalCapabilities> = [
  'isTTY', 'isCI', 'ciProvider', 'colorDepth', 'forceColor', 'noColor',
  'program', 'isWindowsTerminal', 'imageProtocol', 'hyperlinks', 'cellAspect',
  'columns', 'rows',
];

/**
 * Add a capability provider. Returns a function that removes it again.
 *
 * @example
 * ```js
 * import { registerCapabilityProvider, resolveCapabilities } from 'ansimax';
 *
 * // A terminal that supports truecolor without advertising it.
 * const off = registerCapabilityProvider((caps) => (
 *   caps.program === 'my-terminal' ? { colorDepth: 'truecolor' } : undefined
 * ), 'my-terminal');
 *
 * resolveCapabilities().colorDepth;   // → 'truecolor' under that terminal
 * off();                              // and back to plain detection
 * ```
 *
 * @since 1.10.3
 */
export const registerCapabilityProvider = (
  provider: CapabilityProvider,
  name = 'anonymous',
): (() => void) => {
  if (typeof provider !== 'function') {
    throw new TypeError('ANSIMAX_CAPABILITY_PROVIDER: a provider must be a function');
  }
  const entry: Registered = { name: typeof name === 'string' ? name : 'anonymous', provider };
  providers.push(entry);
  return (): void => {
    const at = providers.indexOf(entry);
    if (at >= 0) providers.splice(at, 1);
  };
};

/** The names of the registered providers, in the order they run. @since 1.10.3 */
export const capabilityProviders = (): string[] => providers.map((entry) => entry.name);

/** Remove every registered provider. Returns how many there were. @since 1.10.3 */
export const clearCapabilityProviders = (): number => providers.splice(0).length;

/**
 * Terminal capabilities with every registered provider applied.
 *
 * With no providers this is {@link detectCapabilities} and nothing else, so
 * it is always safe to prefer over the raw detector.
 *
 * Only the known capability fields are taken from a provider's answer, and
 * only when it actually supplied them: a provider cannot invent a field, and
 * returning `undefined` for one means "no opinion" rather than "unset".
 *
 * @since 1.10.3
 */
export const resolveCapabilities = (): TerminalCapabilities => {
  let current = detectCapabilities();
  for (const { provider } of providers) {
    // biome-ignore lint/suspicious/noConfusingVoidType: holds what a CapabilityProvider returns
    let patch: Partial<TerminalCapabilities> | void;
    try {
      patch = provider(current);
    } catch {
      continue;   // a detector's guess failing is not the program's problem
    }
    if (patch === null || typeof patch !== 'object') continue;
    const next = { ...current };
    for (const field of FIELDS) {
      const value = patch[field];
      if (value !== undefined) {
        (next as Record<string, unknown>)[field] = value;
      }
    }
    // `isCI` follows from `ciProvider` unless the provider spoke about it
    // directly, so a provider naming a CI system does not have to say twice
    // that it is one.
    if (patch.ciProvider !== undefined && patch.isCI === undefined) {
      next.isCI = patch.ciProvider !== null;
    }
    current = next;
  }
  return current;
};

/**
 * Run `body` with `patch` forced on top of detection, then restore.
 *
 * For a test that wants to know what the library does on a 16-color terminal,
 * or in CI, without being there. Restores on the way out even if `body`
 * throws, and works for an async `body` because the provider is removed when
 * the promise settles rather than when the call returns.
 *
 * @example
 * ```js
 * import { withCapabilities, resolveCapabilities } from 'ansimax';
 *
 * withCapabilities({ colorDepth: '16', isTTY: true }, () => {
 *   resolveCapabilities().colorDepth;   // → '16'
 * });
 * ```
 *
 * @since 1.10.3
 */
export const withCapabilities = <T>(
  patch: Partial<TerminalCapabilities>, body: () => T,
): T => {
  const off = registerCapabilityProvider(() => patch, 'withCapabilities');
  let settled = false;
  try {
    const result = body();
    if (result !== null && typeof (result as { then?: unknown })?.then === 'function') {
      settled = true;
      return (result as unknown as Promise<unknown>).finally(off) as unknown as T;
    }
    return result;
  } finally {
    if (!settled) off();
  }
};

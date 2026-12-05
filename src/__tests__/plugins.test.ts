import {
  createRegistry, LOCAL_SCOPE, applyPlugin,
  fonts, animations, pluginThemes,
  registerCapabilityProvider, capabilityProviders, clearCapabilityProviders,
  resolveCapabilities, withCapabilities,
  streamRenderer, stringRenderer,
} from '../index.js';
import { detectCapabilities } from '../utils/capabilities.js';
import type { Plugin } from '../plugins/index.js';

// ─────────────────────────────────────────────
//  Phase 13 — what a package may contribute (v1.10.3)
//
//  The registries are module state shared by the whole process, so every test
//  here leaves them as it found them. A test that does not is a test that
//  breaks a later one for reasons that look unrelated.
// ─────────────────────────────────────────────

afterEach(() => {
  fonts.clear();
  animations.clear();
  pluginThemes.clear();
  clearCapabilityProviders();
});

describe('createRegistry (v1.10.3)', () => {
  interface Thing { size: number }
  const make = (): ReturnType<typeof createRegistry<Thing>> => createRegistry<Thing>({
    kind: 'thing',
    validate: (thing) => (Number.isFinite(thing?.size) ? undefined : 'needs a size'),
  });

  it('puts a bare name in the local scope', () => {
    const registry = make();
    expect(registry.register('big', { size: 8 })).toBe('local/big');
    expect(registry.get('big')).toEqual({ size: 8 });
    expect(registry.get('local/big')).toEqual({ size: 8 });
    expect(registry.entries()[0]).toEqual({
      key: 'local/big', scope: LOCAL_SCOPE, name: 'big', value: { size: 8 },
    });
  });

  it('keeps two scopes from colliding on the same name', () => {
    const registry = make();
    registry.register('acme/slant', { size: 6 });
    registry.register('other/slant', { size: 7 });
    expect(registry.get('acme/slant')).toEqual({ size: 6 });
    expect(registry.get('other/slant')).toEqual({ size: 7 });
    expect(registry.keys()).toEqual(['acme/slant', 'other/slant']);
    expect(registry.byScope('acme').map((e) => e.name)).toEqual(['slant']);
    expect(registry.byScope('nobody')).toEqual([]);
  });

  it('refuses a duplicate rather than overwriting it quietly', () => {
    const registry = make();
    registry.register('x', { size: 1 });
    expect(() => registry.register('x', { size: 2 }))
      .toThrow(/ANSIMAX_REGISTRY_DUPLICATE/);
    expect(registry.get('x')).toEqual({ size: 1 });
  });

  it('replaces on request, and the replacement is registered last', () => {
    const registry = make();
    registry.register('a', { size: 1 });
    registry.register('b', { size: 2 });
    registry.register('a', { size: 9 }, { replace: true });
    expect(registry.get('a')).toEqual({ size: 9 });
    expect(registry.keys()).toEqual(['local/b', 'local/a']);
  });

  it('rejects a value its validator turns down', () => {
    const registry = make();
    expect(() => registry.register('x', {} as Thing)).toThrow(/ANSIMAX_REGISTRY_INVALID/);
    expect(() => registry.register('x', {} as Thing)).toThrow(/needs a size/);
    expect(registry.size).toBe(0);
  });

  it('accepts anything without a validator', () => {
    const open = createRegistry<unknown>({ kind: 'open' });
    expect(open.register('x', null)).toBe('local/x');
    expect(open.get('x')).toBeNull();
  });

  it('rejects a name that is not usable', () => {
    const registry = make();
    for (const bad of ['', ' ', '/x', 'x/', 'a/b/c', 'has space', '-leading', 'ü']) {
      expect(() => registry.register(bad, { size: 1 })).toThrow(/ANSIMAX_REGISTRY_NAME/);
    }
    expect(() => registry.register(null as unknown as string, { size: 1 }))
      .toThrow(/ANSIMAX_REGISTRY_NAME/);
    expect(registry.size).toBe(0);
  });

  it('names what it holds in its errors', () => {
    const registry = make();
    expect(() => registry.register('', { size: 1 })).toThrow(/a thing name/);
  });

  it('treats an unusable name as simply not registered when asked about it', () => {
    const registry = make();
    // Asking is not an error — only claiming a slot is.
    expect(registry.get('a/b/c')).toBeUndefined();
    expect(registry.has('a/b/c')).toBe(false);
    expect(registry.unregister('a/b/c')).toBe(false);
  });

  it('registers a batch, validating all of it first', () => {
    const registry = make();
    expect(registry.registerAll({ a: { size: 1 }, b: { size: 2 } }))
      .toEqual(['local/a', 'local/b']);
    expect(() => registry.registerAll({ c: { size: 3 }, d: {} as Thing }))
      .toThrow(/ANSIMAX_REGISTRY_INVALID/);
    // the good half of a bad batch must not have landed
    expect(registry.has('c')).toBe(false);
    expect(registry.size).toBe(2);
  });

  it('rejects a batch that is not an object', () => {
    const registry = make();
    expect(() => registry.registerAll(null as unknown as Record<string, Thing>))
      .toThrow(/ANSIMAX_REGISTRY_NAME/);
  });

  it('removes one entry, one scope, or everything', () => {
    const registry = make();
    registry.registerAll({ 'a/one': { size: 1 }, 'a/two': { size: 2 }, 'b/one': { size: 3 } });
    expect(registry.unregister('a/one')).toBe(true);
    expect(registry.unregister('a/one')).toBe(false);
    expect(registry.size).toBe(2);
    expect(registry.clear('a')).toBe(1);
    expect(registry.keys()).toEqual(['b/one']);
    expect(registry.clear()).toBe(1);
    expect(registry.size).toBe(0);
    expect(registry.clear()).toBe(0);
  });

  it('seeds from initial entries', () => {
    const registry = createRegistry<Thing>({
      kind: 'thing', initial: { 'seed/a': { size: 1 }, b: { size: 2 } },
    });
    expect(registry.keys()).toEqual(['seed/a', 'local/b']);
  });

  it('validates the initial entries too', () => {
    expect(() => createRegistry<Thing>({
      kind: 'thing',
      validate: () => 'never good',
      initial: { a: { size: 1 } },
    })).toThrow(/ANSIMAX_REGISTRY_INVALID/);
  });

  it('falls back to a generic kind when none is given', () => {
    const registry = createRegistry<unknown>({} as { kind: string });
    expect(registry.kind).toBe('entry');
    expect(() => registry.register('', 1)).toThrow(/an entry name/);
  });

  it('hands out copies, so a caller cannot edit the registry through them', () => {
    const registry = make();
    registry.register('a', { size: 1 });
    const entry = registry.entries()[0] as { key: string };
    entry.key = 'tampered';
    expect(registry.keys()).toEqual(['local/a']);
  });
});

describe('capability providers (v1.10.3)', () => {
  it('is plain detection with no providers', () => {
    expect(resolveCapabilities()).toEqual(detectCapabilities());
    expect(capabilityProviders()).toEqual([]);
  });

  it('lets a provider refine one field and leave the rest', () => {
    const base = detectCapabilities();
    const off = registerCapabilityProvider(() => ({ colorDepth: 'truecolor' }), 'mine');
    const resolved = resolveCapabilities();
    expect(resolved.colorDepth).toBe('truecolor');
    expect(resolved.columns).toBe(base.columns);
    expect(capabilityProviders()).toEqual(['mine']);
    off();
    expect(resolveCapabilities().colorDepth).toBe(base.colorDepth);
  });

  it('runs providers in order, each seeing the one before it', () => {
    const seen: string[] = [];
    registerCapabilityProvider((caps) => {
      seen.push(`first:${caps.colorDepth}`);
      return { colorDepth: '256' };
    });
    registerCapabilityProvider((caps) => {
      seen.push(`second:${caps.colorDepth}`);
      return { colorDepth: 'truecolor' };
    });
    expect(resolveCapabilities().colorDepth).toBe('truecolor');
    expect(seen[1]).toBe('second:256');
  });

  it('treats a missing field as no opinion, not as unset', () => {
    const base = detectCapabilities();
    registerCapabilityProvider(() => ({ colorDepth: undefined, isTTY: true }));
    const resolved = resolveCapabilities();
    expect(resolved.colorDepth).toBe(base.colorDepth);
    expect(resolved.isTTY).toBe(true);
  });

  it('ignores a provider that returns nothing, or something that is not an object', () => {
    const base = detectCapabilities();
    registerCapabilityProvider(() => undefined);
    registerCapabilityProvider(() => null as unknown as Record<string, never>);
    registerCapabilityProvider(() => 42 as unknown as Record<string, never>);
    expect(resolveCapabilities()).toEqual(base);
  });

  it('ignores a key that is not a capability', () => {
    registerCapabilityProvider(() => ({ invented: true } as unknown as { isTTY: boolean }));
    expect('invented' in resolveCapabilities()).toBe(false);
  });

  it('skips a provider that throws, and keeps the others', () => {
    registerCapabilityProvider(() => { throw new Error('boom'); }, 'broken');
    registerCapabilityProvider(() => ({ colorDepth: '256' }), 'fine');
    expect(resolveCapabilities().colorDepth).toBe('256');
  });

  it('infers isCI from a named provider, unless it said otherwise', () => {
    const off = registerCapabilityProvider(() => ({ ciProvider: 'jenkins' }));
    expect(resolveCapabilities()).toMatchObject({ ciProvider: 'jenkins', isCI: true });
    off();
    registerCapabilityProvider(() => ({ ciProvider: 'jenkins', isCI: false }));
    expect(resolveCapabilities()).toMatchObject({ ciProvider: 'jenkins', isCI: false });
  });

  it('clears isCI when a provider says there is no CI', () => {
    registerCapabilityProvider(() => ({ ciProvider: null }));
    expect(resolveCapabilities().isCI).toBe(false);
  });

  it('refuses a provider that is not a function', () => {
    expect(() => registerCapabilityProvider(null as unknown as () => void))
      .toThrow(/ANSIMAX_CAPABILITY_PROVIDER/);
  });

  it('names an anonymous provider', () => {
    registerCapabilityProvider(() => undefined);
    registerCapabilityProvider(() => undefined, 42 as unknown as string);
    expect(capabilityProviders()).toEqual(['anonymous', 'anonymous']);
  });

  it('removing a provider twice is harmless', () => {
    const off = registerCapabilityProvider(() => ({ isTTY: true }));
    off();
    expect(() => off()).not.toThrow();
    expect(capabilityProviders()).toEqual([]);
  });

  it('counts what it cleared', () => {
    registerCapabilityProvider(() => undefined);
    registerCapabilityProvider(() => undefined);
    expect(clearCapabilityProviders()).toBe(2);
    expect(clearCapabilityProviders()).toBe(0);
  });
});

describe('withCapabilities (v1.10.3)', () => {
  it('forces capabilities for the body and restores after', () => {
    const base = detectCapabilities();
    const inside = withCapabilities({ colorDepth: '256', isTTY: true }, () => resolveCapabilities());
    expect(inside.colorDepth).toBe('256');
    expect(inside.isTTY).toBe(true);
    expect(resolveCapabilities().colorDepth).toBe(base.colorDepth);
    expect(capabilityProviders()).toEqual([]);
  });

  it('restores even when the body throws', () => {
    expect(() => withCapabilities({ isTTY: true }, () => { throw new Error('nope'); }))
      .toThrow('nope');
    expect(capabilityProviders()).toEqual([]);
  });

  it('holds the override until an async body settles', async () => {
    const promise = withCapabilities({ colorDepth: '256' }, async () => {
      await Promise.resolve();
      // still in force inside the awaited body, which is the whole point
      return resolveCapabilities().colorDepth;
    });
    expect(capabilityProviders()).toEqual(['withCapabilities']);
    await expect(promise).resolves.toBe('256');
    expect(capabilityProviders()).toEqual([]);
  });

  it('restores after a rejected async body', async () => {
    await expect(withCapabilities({ isTTY: true }, async () => {
      await Promise.resolve();
      throw new Error('async nope');
    })).rejects.toThrow('async nope');
    expect(capabilityProviders()).toEqual([]);
  });

  it('hands back whatever the body returned', () => {
    expect(withCapabilities({ isTTY: true }, () => 7)).toBe(7);
    expect(withCapabilities({ isTTY: true }, () => null)).toBeNull();
  });
});

describe('streamRenderer (v1.10.3)', () => {
  const target = (): { write: (s: string) => void; chunks: string[]; columns?: number } => {
    const chunks: string[] = [];
    return { chunks, write: (s: string): void => { chunks.push(s); } };
  };

  it('writes straight through by default', () => {
    const out = target();
    const renderer = streamRenderer(out);
    renderer.write('a');
    renderer.write('b');
    expect(out.chunks).toEqual(['a', 'b']);
  });

  it('collects and sends once when buffering', () => {
    const out = target();
    const renderer = streamRenderer(out, { buffer: true });
    renderer.write('\x1b[1;1H');
    renderer.write('frame');
    expect(out.chunks).toEqual([]);
    renderer.flush?.();
    expect(out.chunks).toEqual(['\x1b[1;1Hframe']);
    // and flushing again sends nothing
    renderer.flush?.();
    expect(out.chunks).toHaveLength(1);
  });

  it('ignores an empty write', () => {
    const out = target();
    streamRenderer(out).write('');
    expect(out.chunks).toEqual([]);
  });

  it('coerces a non-string chunk', () => {
    const out = target();
    streamRenderer(out).write(42 as unknown as string);
    expect(out.chunks).toEqual(['42']);
  });

  it('reads the stream’s size on every access, not at creation', () => {
    const out = target() as { write: (s: string) => void; columns?: number; rows?: number };
    out.columns = 40;
    const renderer = streamRenderer(out);
    expect(renderer.columns).toBe(40);
    out.columns = 120;
    // following a resize rather than reporting the size it had once
    expect(renderer.columns).toBe(120);
    expect(renderer.rows).toBeUndefined();
  });

  it('prefers a size it was given, and ignores an unusable one', () => {
    const out = target() as { write: (s: string) => void; columns?: number };
    out.columns = 40;
    expect(streamRenderer(out, { columns: 100 }).columns).toBe(100);
    expect(streamRenderer(out, { columns: 0 }).columns).toBe(40);
    expect(streamRenderer(out, { columns: Number.NaN }).columns).toBe(40);
    expect(streamRenderer(out, { rows: 33.9 }).rows).toBe(33);
  });

  it('refuses a target it cannot write to', () => {
    for (const bad of [null, undefined, 42, {}, { write: 'no' }]) {
      expect(() => streamRenderer(bad as unknown as { write: (s: string) => void }))
        .toThrow(/ANSIMAX_RENDERER_TARGET/);
    }
  });
});

describe('stringRenderer (v1.10.3)', () => {
  it('keeps what was written', () => {
    const screen = stringRenderer();
    screen.write('one\n');
    screen.write('two');
    expect(screen.text()).toBe('one\ntwo');
    expect(screen.lines()).toEqual(['one', 'two']);
    expect(screen.columns).toBe(80);
    expect(screen.rows).toBe(24);
  });

  it('reports the size it was given', () => {
    const screen = stringRenderer({ columns: 40, rows: 10 });
    expect(screen.columns).toBe(40);
    expect(screen.rows).toBe(10);
  });

  it('falls back on an unusable size', () => {
    const screen = stringRenderer({ columns: 0, rows: Number.NaN });
    expect(screen.columns).toBe(80);
    expect(screen.rows).toBe(24);
  });

  it('resets, handing back what it had', () => {
    const screen = stringRenderer();
    screen.write('gone');
    expect(screen.reset()).toBe('gone');
    expect(screen.text()).toBe('');
  });

  it('keeps only the most recent output past a limit', () => {
    // A renderer left on a long-running app otherwise accumulates every frame
    // it ever drew, which is a leak with a friendly face.
    const screen = stringRenderer({ limit: 5 });
    screen.write('abcdefgh');
    expect(screen.text()).toBe('defgh');
    screen.write('ij');
    expect(screen.text()).toBe('fghij');
  });

  it('ignores an empty write and coerces a non-string one', () => {
    const screen = stringRenderer();
    screen.write('');
    screen.write(7 as unknown as string);
    expect(screen.text()).toBe('7');
    expect(() => screen.flush?.()).not.toThrow();
  });
});

describe('applyPlugin (v1.10.3)', () => {
  const sample = (): Plugin => ({
    name: 'acme',
    version: '1.0.0',
    themes: { midnight: { bg: 'black' } },
    fonts: { slab: { height: 3, glyphs: { A: ['###', '# #', '###'] } } },
    animations: { pulse: { frames: ['·', 'o'], interval: 90 } },
  });

  it('registers every contribution under the plugin’s own scope', () => {
    const installed = applyPlugin(sample());
    expect(installed.keys).toEqual(['acme/midnight', 'acme/slab', 'acme/pulse']);
    expect(pluginThemes.get('acme/midnight')).toEqual({ bg: 'black' });
    expect(fonts.get('acme/slab')?.height).toBe(3);
    expect(animations.get('acme/pulse')?.interval).toBe(90);
    expect(installed.name).toBe('acme');
    expect(installed.renderer).toBeNull();
  });

  it('takes every contribution back out, idempotently', () => {
    const installed = applyPlugin(sample());
    installed.remove();
    expect(fonts.size).toBe(0);
    expect(animations.size).toBe(0);
    expect(pluginThemes.size).toBe(0);
    expect(() => installed.remove()).not.toThrow();
  });

  it('lets two packages ship the same name', () => {
    applyPlugin({ name: 'acme', themes: { dracula: { from: 'acme' } } });
    applyPlugin({ name: 'other', themes: { dracula: { from: 'other' } } });
    expect(pluginThemes.get('acme/dracula')).toEqual({ from: 'acme' });
    expect(pluginThemes.get('other/dracula')).toEqual({ from: 'other' });
  });

  it('registers a capability provider for as long as it is applied', () => {
    const installed = applyPlugin({
      name: 'acme', capabilities: () => ({ colorDepth: 'truecolor' }),
    });
    expect(resolveCapabilities().colorDepth).toBe('truecolor');
    expect(capabilityProviders()).toEqual(['acme']);
    installed.remove();
    expect(capabilityProviders()).toEqual([]);
  });

  it('runs setup, and its teardown on removal', () => {
    const order: string[] = [];
    const installed = applyPlugin({
      name: 'acme',
      setup: () => { order.push('setup'); return () => order.push('teardown'); },
    });
    expect(order).toEqual(['setup']);
    installed.remove();
    expect(order).toEqual(['setup', 'teardown']);
  });

  it('accepts a setup that registers no teardown', () => {
    const installed = applyPlugin({ name: 'acme', setup: () => undefined });
    expect(() => installed.remove()).not.toThrow();
  });

  it('carries a renderer without installing it', () => {
    const renderer = stringRenderer();
    const installed = applyPlugin({ name: 'acme', renderer });
    // Offering output is not the same as taking it over: the host decides.
    expect(installed.renderer).toBe(renderer);
  });

  it('does not half-install a plugin with one bad contribution', () => {
    expect(() => applyPlugin({
      name: 'broken',
      fonts: {
        good: { height: 2, glyphs: {} },
        bad: { height: 0, glyphs: {} },
      },
    })).toThrow(/ANSIMAX_REGISTRY_INVALID/);
    expect(fonts.size).toBe(0);
  });

  it('unwinds the registries when a later contribution fails', () => {
    // Themes land first, so a bad font has to take the themes back out.
    expect(() => applyPlugin({
      name: 'broken',
      themes: { fine: { ok: true } },
      fonts: { bad: { height: Number.NaN, glyphs: {} } },
    })).toThrow(/ANSIMAX_REGISTRY_INVALID/);
    expect(pluginThemes.size).toBe(0);
    expect(fonts.size).toBe(0);
  });

  it('unwinds when setup itself throws', () => {
    expect(() => applyPlugin({
      name: 'broken',
      themes: { fine: { ok: true } },
      setup: () => { throw new Error('setup failed'); },
    })).toThrow('setup failed');
    expect(pluginThemes.size).toBe(0);
    expect(capabilityProviders()).toEqual([]);
  });

  it('keeps going when one teardown throws on removal', () => {
    const order: string[] = [];
    const installed = applyPlugin({
      name: 'acme',
      themes: { a: { ok: true } },
      setup: () => () => { order.push('threw'); throw new Error('no'); },
    });
    expect(() => installed.remove()).not.toThrow();
    expect(order).toEqual(['threw']);
    expect(pluginThemes.size).toBe(0);
  });

  it('refuses a plugin that is not an object', () => {
    for (const bad of [null, undefined, 42, 'acme']) {
      expect(() => applyPlugin(bad as unknown as Plugin)).toThrow(/ANSIMAX_PLUGIN_SHAPE/);
    }
  });

  it('refuses a name it cannot scope with', () => {
    for (const name of ['', 'has space', 'a/b', '-lead', 'ü']) {
      expect(() => applyPlugin({ name } as Plugin)).toThrow(/ANSIMAX_PLUGIN_NAME/);
    }
    expect(() => applyPlugin({} as Plugin)).toThrow(/ANSIMAX_PLUGIN_NAME/);
  });

  it('refuses a contribution field of the wrong shape', () => {
    expect(() => applyPlugin({ name: 'acme', fonts: 'no' as unknown as never }))
      .toThrow(/ANSIMAX_PLUGIN_SHAPE/);
    expect(() => applyPlugin({ name: 'acme', capabilities: 'no' as unknown as never }))
      .toThrow(/ANSIMAX_PLUGIN_SHAPE/);
    expect(() => applyPlugin({ name: 'acme', setup: 'no' as unknown as never }))
      .toThrow(/ANSIMAX_PLUGIN_SHAPE/);
  });

  it('accepts a plugin that contributes nothing at all', () => {
    const installed = applyPlugin({ name: 'empty' });
    expect(installed.keys).toEqual([]);
    expect(() => installed.remove()).not.toThrow();
  });
});

describe('the contribution registries validate what they hold (v1.10.3)', () => {
  it('checks a font', () => {
    for (const bad of [null, {}, { height: 3 }, { height: 0, glyphs: {} },
      { height: Number.NaN, glyphs: {} }, { height: 3, glyphs: 'no' }]) {
      expect(() => fonts.register('x', bad as never)).toThrow(/ANSIMAX_REGISTRY_INVALID/);
    }
    expect(fonts.register('x', { height: 1, glyphs: {} })).toBe('local/x');
  });

  it('checks an animation', () => {
    for (const bad of [null, {}, { frames: [] }, { frames: 'no' },
      { frames: [1] }, { frames: ['a'], interval: 0 },
      { frames: ['a'], interval: Number.NaN }]) {
      expect(() => animations.register('x', bad as never)).toThrow(/ANSIMAX_REGISTRY_INVALID/);
    }
    expect(animations.register('x', { frames: ['a'] })).toBe('local/x');
    expect(animations.register('y', { frames: ['a'], interval: 30 })).toBe('local/y');
  });

  it('checks a theme', () => {
    expect(() => pluginThemes.register('x', null as never))
      .toThrow(/ANSIMAX_REGISTRY_INVALID/);
    expect(pluginThemes.register('x', { any: 'shape' })).toBe('local/x');
  });
});

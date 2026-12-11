import { PLUGIN_KEYWORD, discoverPlugins, loadPlugin } from '../plugins/index.js';
import type { ListDir, PluginManifest, ReadText } from '../plugins/index.js';

// ─────────────────────────────────────────────
//  Phase 13 closed — plugin discovery (v1.11.0)
//
//  The filesystem is injected, which is why every one of these runs without
//  touching a disk: the directory lister and the text reader are parameters.
//  That is the same rule the file prompt follows, and for the same reason —
//  what is being browsed need not be a filesystem.
//
//  The other thing pinned here is that discovery does not EXECUTE anything.
//  A function that scanned node_modules and ran what it found would be a
//  supply-chain hazard dressed as a convenience, so loading is a separate
//  call and these tests prove the scan never reaches for one.
// ─────────────────────────────────────────────

/** A tiny in-memory package tree. */
const fixture = (files: Record<string, string>): { listDir: ListDir; readText: ReadText } => {
  const dirs = new Map<string, Set<string>>();
  for (const path of Object.keys(files)) {
    const parts = path.split('/');
    for (let i = 0; i < parts.length - 1; i++) {
      const dir = parts.slice(0, i).join('/');
      const entry = parts[i] as string;
      const set = dirs.get(dir) ?? new Set<string>();
      set.add(entry);
      dirs.set(dir, set);
    }
  }
  return {
    listDir: (dir) => [...(dirs.get(dir) ?? [])],
    readText: (path) => files[path] ?? null,
  };
};

const pkg = (body: Record<string, unknown>): string => JSON.stringify(body);

const TREE = {
  'node_modules/ansimax-plugin-neon/package.json': pkg({
    name: 'ansimax-plugin-neon',
    version: '1.2.0',
    description: 'Neon themes',
    keywords: [PLUGIN_KEYWORD],
    ansimax: { plugin: './dist/plugin.js', contributes: ['themes'] },
  }),
  'node_modules/@acme/ansimax-fonts/package.json': pkg({
    name: '@acme/ansimax-fonts',
    keywords: [PLUGIN_KEYWORD],
    ansimax: { fonts: {} },
  }),
  'node_modules/ansimax-plugin-untagged/package.json': pkg({
    name: 'ansimax-plugin-untagged',
    ansimax: { plugin: './p.js' },
  }),
  'node_modules/lodash/package.json': pkg({ name: 'lodash', version: '4.17.21' }),
  'node_modules/ansimax-plugin-nofield/package.json': pkg({
    name: 'ansimax-plugin-nofield',
    keywords: [PLUGIN_KEYWORD],
  }),
  'node_modules/ansimax-plugin-badjson/package.json': '{ not json',
  'node_modules/ansimax-plugin-badentry/package.json': pkg({
    name: 'ansimax-plugin-badentry',
    keywords: [PLUGIN_KEYWORD],
    ansimax: { plugin: 42 },
  }),
};

describe('discoverPlugins (v1.11.0)', () => {
  const io = fixture(TREE);
  const scan = (extra = {}) => discoverPlugins({ ...io, ...extra });

  it('finds a package that declares the keyword', () => {
    expect(scan().plugins.map((p) => p.name)).toContain('ansimax-plugin-neon');
  });

  it('follows a scope one level down', () => {
    // `@acme/ansimax-fonts` lives two directories in, and a scan that stopped
    // at the top would miss every scoped plugin.
    expect(scan().plugins.map((p) => p.name)).toContain('@acme/ansimax-fonts');
  });

  it('reads the version, description and entry', () => {
    const neon = scan().plugins.find((p) => p.name === 'ansimax-plugin-neon') as PluginManifest;
    expect(neon.version).toBe('1.2.0');
    expect(neon.description).toBe('Neon themes');
    expect(neon.entry).toBe('./dist/plugin.js');
    expect(neon.dir).toBe('node_modules/ansimax-plugin-neon');
  });

  it('takes the declared contributions when they are declared', () => {
    const neon = scan().plugins.find((p) => p.name === 'ansimax-plugin-neon') as PluginManifest;
    expect(neon.contributes).toEqual(['themes']);
  });

  it('infers the contributions from the fields when they are not', () => {
    const fonts = scan().plugins.find((p) => p.name === '@acme/ansimax-fonts') as PluginManifest;
    expect(fonts.contributes).toEqual(['fonts']);
  });

  it('accepts the name prefix as a courtesy when the keyword is missing', () => {
    expect(scan().plugins.map((p) => p.name)).toContain('ansimax-plugin-untagged');
  });

  it('refuses the prefix in strict mode', () => {
    expect(scan({ strict: true }).plugins.map((p) => p.name))
      .not.toContain('ansimax-plugin-untagged');
  });

  it('honours a different prefix', () => {
    expect(scan({ prefix: 'nothing-matches-' }).plugins.map((p) => p.name))
      .not.toContain('ansimax-plugin-untagged');
  });

  it('ignores a package that is not a plugin at all, without complaining', () => {
    const found = scan();
    expect(found.plugins.map((p) => p.name)).not.toContain('lodash');
    expect(found.problems.map((p) => p.name)).not.toContain('lodash');
  });

  it('reports a plugin with no ansimax field, with a reason a user can act on', () => {
    const problem = scan().problems.find((p) => p.name === 'ansimax-plugin-nofield');
    expect(problem?.reason).toContain(PLUGIN_KEYWORD);
    expect(problem?.reason).toContain('"ansimax" field');
  });

  it('reports a package.json that does not parse', () => {
    const problem = scan().problems.find((p) => p.dir.endsWith('badjson'));
    expect(problem?.reason).toContain('not valid JSON');
    expect(problem?.name).toBeNull();
  });

  it('reports an entry that is not a path', () => {
    const problem = scan().problems.find((p) => p.name === 'ansimax-plugin-badentry');
    expect(problem?.reason).toContain('not a path');
  });

  it('sorts both lists, so the order does not depend on the directory', () => {
    const found = scan();
    const names = found.plugins.map((p) => p.name);
    expect([...names].sort()).toEqual(names);
    const dirs = found.problems.map((p) => p.dir);
    expect([...dirs].sort()).toEqual(dirs);
  });

  it('says where it looked', () => {
    expect(scan().scanned).toEqual(['node_modules']);
    expect(scan({ roots: ['a', 'b'] }).scanned).toEqual(['a', 'b']);
  });

  it('skips dotted entries', () => {
    const io2 = fixture({
      ...TREE,
      'node_modules/.cache/ansimax-plugin-x/package.json': pkg({
        name: 'cached', keywords: [PLUGIN_KEYWORD], ansimax: {},
      }),
    });
    expect(discoverPlugins(io2).plugins.map((p) => p.name)).not.toContain('cached');
  });

  it('takes the first of two roots offering the same package', () => {
    const io2 = fixture({
      'first/ansimax-plugin-dup/package.json': pkg({
        name: 'ansimax-plugin-dup', version: '1.0.0', keywords: [PLUGIN_KEYWORD], ansimax: {},
      }),
      'second/ansimax-plugin-dup/package.json': pkg({
        name: 'ansimax-plugin-dup', version: '2.0.0', keywords: [PLUGIN_KEYWORD], ansimax: {},
      }),
    });
    const found = discoverPlugins({ ...io2, roots: ['first', 'second'] });
    expect(found.plugins).toHaveLength(1);
    expect(found.plugins[0]?.version).toBe('1.0.0');
  });

  it('reports a plugin whose package.json has no name', () => {
    const io2 = fixture({
      'node_modules/weird/package.json': pkg({ keywords: [PLUGIN_KEYWORD], ansimax: {} }),
    });
    expect(discoverPlugins(io2).problems[0]?.reason).toContain('no name');
  });

  it('ignores a root that is not a usable string', () => {
    expect(discoverPlugins({ ...io, roots: ['', 7 as unknown as string] }).scanned).toEqual([]);
  });

  it('ignores a directory with no package.json in it at all', () => {
    const found = discoverPlugins({
      roots: ['x'],
      listDir: () => ['empty-dir'],
      readText: () => null,
    });
    expect(found.plugins).toEqual([]);
    expect(found.problems).toEqual([]);
  });

  it('ignores a scope directory holding nothing', () => {
    const found = discoverPlugins({
      roots: ['x'],
      listDir: (dir) => (dir === 'x' ? ['@scope'] : []),
      readText: () => null,
    });
    expect(found.plugins).toEqual([]);
  });

  it('ignores a dotted entry inside a scope', () => {
    const found = discoverPlugins({
      roots: ['x'],
      listDir: (dir) => (dir === 'x' ? ['@scope'] : ['.bin', 7 as unknown as string]),
      readText: () => null,
    });
    expect(found.plugins).toEqual([]);
  });

  it('ignores a directory entry that is not a string', () => {
    const found = discoverPlugins({
      roots: ['x'],
      listDir: () => [42 as unknown as string, 'ansimax-plugin-ok'],
      readText: (path) => (path === 'x/ansimax-plugin-ok/package.json'
        ? pkg({ name: 'ansimax-plugin-ok', keywords: [PLUGIN_KEYWORD], ansimax: {} })
        : null),
    });
    expect(found.plugins.map((p) => p.name)).toEqual(['ansimax-plugin-ok']);
  });

  it('runs against the real filesystem without throwing', () => {
    // No injection at all: it must fall back to node:fs and come back with
    // something, even in a directory with no plugins in it.
    const found = discoverPlugins();
    expect(Array.isArray(found.plugins)).toBe(true);
    expect(found.scanned).toEqual(['node_modules']);
  });

  it('survives a root that does not exist, against the real filesystem', () => {
    // readdirSync throws for a missing directory; nothing installed is not an
    // error, so the scan comes back empty rather than failing.
    expect(discoverPlugins({ roots: ['no-such-directory-here'] }).plugins).toEqual([]);
  });

  it('survives an unreadable package.json, against the real filesystem', () => {
    // The lister is injected and names a directory that is not there, so the
    // real reader is the one that has to cope with the missing file.
    const found = discoverPlugins({
      roots: ['src'],
      listDir: () => ['definitely-not-a-package'],
    });
    expect(found.plugins).toEqual([]);
    expect(found.problems).toEqual([]);
  });

  it('uses the real lister when only the reader is injected', () => {
    const found = discoverPlugins({
      roots: ['no-such-root'],
      readText: () => null,
    });
    expect(found.plugins).toEqual([]);
  });
});

describe('loadPlugin (v1.11.0)', () => {
  const manifest: PluginManifest = {
    name: 'ansimax-plugin-neon',
    version: '1.0.0',
    description: null,
    entry: './dist/plugin.js',
    dir: 'node_modules/ansimax-plugin-neon',
    contributes: ['themes'],
    after: [],
    missing: [],
  };

  it('resolves the entry against the package directory', () => {
    let asked = '';
    loadPlugin(manifest, (path) => { asked = path; return { themes: {} }; });
    expect(asked).toBe('node_modules/ansimax-plugin-neon/dist/plugin.js');
  });

  it('unwraps a default export, since both module systems are in use', () => {
    const plugin = loadPlugin(manifest, () => ({ default: { themes: { neon: {} } } }));
    expect(plugin.themes).toEqual({ neon: {} });
  });

  it('takes a plain export too', () => {
    expect(loadPlugin(manifest, () => ({ fonts: { a: {} } })).fonts).toEqual({ a: {} });
  });

  it("names the plugin after the package, which is the scope its work lands in", () => {
    expect(loadPlugin(manifest, () => ({ themes: {} })).name).toBe('ansimax-plugin-neon');
  });

  it('keeps a name the plugin chose for itself', () => {
    expect(loadPlugin(manifest, () => ({ name: 'neon', themes: {} })).name).toBe('neon');
  });

  it('does not mutate what the module exported', () => {
    const exported = { themes: {} };
    loadPlugin(manifest, () => exported);
    expect('name' in exported).toBe(false);
  });

  it('refuses a manifest with no entry, rather than returning nothing', () => {
    expect(() => loadPlugin({ ...manifest, entry: null }))
      .toThrow(/ANSIMAX_PLUGIN_ENTRY/);
  });

  it('refuses something that is not a manifest', () => {
    expect(() => loadPlugin(null as unknown as PluginManifest))
      .toThrow(/ANSIMAX_PLUGIN_MANIFEST/);
    expect(() => loadPlugin({ entry: './x' } as unknown as PluginManifest))
      .toThrow(/ANSIMAX_PLUGIN_MANIFEST/);
  });

  it('refuses a module that does not export an object', () => {
    expect(() => loadPlugin(manifest, () => 'a string'))
      .toThrow(/ANSIMAX_PLUGIN_EXPORT/);
    expect(() => loadPlugin(manifest, () => null))
      .toThrow(/ANSIMAX_PLUGIN_EXPORT/);
  });

  it('takes an absolute or bare entry as written', () => {
    let asked = '';
    loadPlugin({ ...manifest, entry: 'ansimax-plugin-neon/plugin.js' }, (p) => {
      asked = p;
      return { themes: {} };
    });
    expect(asked).toBe('ansimax-plugin-neon/plugin.js');
  });

  it('reaches for a real require when no loader is given', () => {
    // The module does not exist, so this proves the default loader was used
    // and let its own error through rather than swallowing it.
    expect(() => loadPlugin({ ...manifest, entry: './definitely-not-here.js' })).toThrow();
  });
});

describe('dependency ordering (v1.11.2)', () => {
  const pkg = (name: string, after?: string[]): string => JSON.stringify({
    name,
    keywords: ['ansimax-plugin'],
    ansimax: { plugin: './p.js', contributes: ['themes'], ...(after === undefined ? {} : { after }) },
  });

  const scan = (files: Record<string, string>, names: string[]) => discoverPlugins({
    roots: ['mods'],
    listDir: (dir) => (dir === 'mods' ? names : []),
    readText: (path) => files[path] ?? null,
  });

  it('puts a plugin after the one it declares it follows', () => {
    const files = {
      'mods/b-theme/package.json': pkg('b-theme', ['z-late']),
      'mods/z-late/package.json': pkg('z-late', ['a-base']),
      'mods/a-base/package.json': pkg('a-base'),
    };
    const found = scan(files, ['b-theme', 'z-late', 'a-base']);
    expect(found.plugins.map((p) => p.name)).toEqual(['a-base', 'z-late', 'b-theme']);
    expect(found.problems).toEqual([]);
  });

  it('keeps alphabetical order where nothing relates them', () => {
    const files = {
      'mods/c-one/package.json': pkg('c-one'),
      'mods/a-two/package.json': pkg('a-two'),
      'mods/b-three/package.json': pkg('b-three'),
    };
    expect(scan(files, ['c-one', 'a-two', 'b-three']).plugins.map((p) => p.name))
      .toEqual(['a-two', 'b-three', 'c-one']);
  });

  it('reports a dependency that is not installed without rejecting the plugin', () => {
    const files = { 'mods/solo/package.json': pkg('solo', ['never-installed', 'also-absent']) };
    const found = scan(files, ['solo']);
    expect(found.plugins).toHaveLength(1);
    expect(found.plugins[0]?.missing).toEqual(['never-installed', 'also-absent']);
    expect(found.problems).toEqual([]);
  });

  it('reports a cycle instead of throwing, and names the loop', () => {
    const files = { 'mods/x/package.json': pkg('x', ['y']), 'mods/y/package.json': pkg('y', ['x']) };
    const found = scan(files, ['x', 'y']);
    expect(found.plugins.map((p) => p.name)).toEqual(['x', 'y']);
    expect(found.problems).toHaveLength(2);
    expect(found.problems[0]?.reason).toContain('dependency cycle');
    expect(found.problems[0]?.reason).toContain('x -> y');
  });

  it('leaves a plugin outside the cycle alone', () => {
    const files = {
      'mods/x/package.json': pkg('x', ['y']),
      'mods/y/package.json': pkg('y', ['x']),
      'mods/fine/package.json': pkg('fine'),
    };
    const found = scan(files, ['x', 'y', 'fine']);
    expect(found.problems.map((p) => p.name)).toEqual(['x', 'y']);
    expect(found.plugins.map((p) => p.name)).toEqual(['fine', 'x', 'y']);
  });

  it('ignores a self-reference and a malformed after list', () => {
    const files = {
      'mods/selfie/package.json': pkg('selfie', ['selfie']),
      'mods/junk/package.json': JSON.stringify({
        name: 'junk',
        keywords: ['ansimax-plugin'],
        ansimax: { plugin: './p.js', after: 'not-an-array' },
      }),
      'mods/empties/package.json': pkg('empties', ['', 'real']),
      'mods/real/package.json': pkg('real'),
    };
    const found = scan(files, ['selfie', 'junk', 'empties', 'real']);
    expect(found.problems).toEqual([]);
    expect(found.plugins.find((p) => p.name === 'selfie')?.after).toEqual([]);
    expect(found.plugins.find((p) => p.name === 'junk')?.after).toEqual([]);
    expect(found.plugins.find((p) => p.name === 'empties')?.after).toEqual(['real']);
    const names = found.plugins.map((p) => p.name);
    expect(names.indexOf('real')).toBeLessThan(names.indexOf('empties'));
  });

  it('leaves order alone when nothing declares a dependency', () => {
    const files = { 'mods/one/package.json': pkg('one'), 'mods/two/package.json': pkg('two') };
    const found = scan(files, ['two', 'one']);
    expect(found.plugins.map((p) => p.name)).toEqual(['one', 'two']);
    expect(found.plugins.every((p) => p.missing.length === 0)).toBe(true);
  });
});

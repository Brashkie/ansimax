/**
 * Reading a directory, for whoever has to show one.
 *
 * The file prompt has done this since 1.10; the directory tree needs the same,
 * so it lives where both can reach it.
 *
 * @module
 * @since 1.14.1
 */

import { codedError } from './helpers.js';

/** One entry in a directory listing. */
export interface FileEntry {
  /** The entry's own name, with no path. */
  name: string;
  /** Whether it can be descended into. */
  directory: boolean;
  /** Size in bytes, if known. Shown beside the name. */
  size?: number;
}

/** Reads one directory. May throw; the prompt shows the message. */
export type ReadDir = (path: string) => readonly FileEntry[];

/**
 * A module of Node's own, from either build.
 *
 * `require` is not there in an ES module, and a static import would make a
 * bundle for the browser fail over a feature it never calls.
 */
const builtin = (name: string): unknown => {
  const host = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown } }).process;
  const found = host?.getBuiltinModule?.(name);
  if (found !== undefined) return found;
  /* istanbul ignore else — only a runtime that is neither recent Node nor CommonJS gets past this */
  if (typeof require === 'function') return require(name);
  /* istanbul ignore next */
  throw codedError('ANSIMAX_FILE_NO_FS', `ANSIMAX_FILE_NO_FS: pass a reader of your own — ${name} is not reachable here`, 'plain');
};

/**
 * The default lister, over `node:fs`.
 *
 * Loaded lazily and inside a try/catch, so importing this module never
 * requires a filesystem to exist. A browser bundle that never calls
 * {@link filePrompt} without its own `readDir` pays nothing for this.
 */
export const nodeReadDir = (path: string): readonly FileEntry[] => {
  const fs = builtin('node:fs') as {
    readdirSync: (p: string, o: { withFileTypes: true }) => Array<{
      name: string;
      isDirectory: () => boolean;
    }>;
    statSync: (p: string) => { size: number };
  };
  return fs.readdirSync(path, { withFileTypes: true }).map((entry) => {
    const directory = entry.isDirectory();
    let size: number | undefined;
    if (!directory) {
      try {
        size = fs.statSync(`${path}${platformSeparator()}${entry.name}`).size;
      } catch {
        // A broken symlink or a file that vanished between listing and
        // stat-ing: the entry is still worth showing, just without a size.
      }
    }
    return size === undefined ? { name: entry.name, directory } : { name: entry.name, directory, size };
  });
};

/**
 * `'\\'` on Windows, `'/'` everywhere else — read from `node:path`, which is
 * the only authority on it, and cached because it cannot change at runtime.
 */
let PLATFORM_SEP: string | null = null;
export const platformSeparator = (): string => {
  if (PLATFORM_SEP !== null) return PLATFORM_SEP;
  /* istanbul ignore next — the catch needs node:path itself to be missing. */
  try {
    const { sep } = builtin('node:path') as { sep?: unknown };
    PLATFORM_SEP = typeof sep === 'string' && sep.length > 0 ? sep : '/';
  } catch {
    PLATFORM_SEP = '/';
  }
  return PLATFORM_SEP;
};

/** A text file, over `node:fs`. As lazy as {@link nodeReadDir}, and for the same reason. */
export const nodeReadFile = (path: string): string => (
  (builtin('node:fs') as { readFileSync: (p: string, encoding: string) => string }).readFileSync(path, 'utf8')
);

/** Any file, as it is. */
export const nodeReadBytes = (path: string): Uint8Array => (
  (builtin('node:fs') as { readFileSync: (p: string) => Uint8Array }).readFileSync(path)
);

/** Join without doubling or dropping the separator. */
export const joinPath = (base: string, name: string, sep: string): string => {
  if (base.length === 0 || base === '.') return name;
  return base.endsWith(sep) ? `${base}${name}` : `${base}${sep}${name}`;
};

/**
 * Documents that link to each other: a Markdown viewer with a table of contents
 * and a way back.
 *
 * @module
 * @since 1.15.0
 */

import type { KeyEvent } from '../../input/index.js';
import type { MarkdownOptions } from '../../markdown/types.js';
import { nodeReadFile } from '../../utils/files.js';
import type { NodeSpec } from '../component.js';
import { reportChange, wired, type Widget, type WidgetOptions } from '../widget.js';
import { createMarkdownView, createRule, type MarkdownHeading, type MarkdownView } from './display.js';
import { whole } from './shared.js';
import { createTree, type Tree, type TreeItem } from './tree.js';

/** @since 1.15.0 */
export interface MarkdownViewerOptions extends WidgetOptions<string | null> {
  /** The document to start with. Read when no `source` is given. */
  path?: string;
  /** Its text, when there is no file or it has been read already. */
  source?: string;
  /** Read a document some other way. Default `node:fs`. */
  readFile?: (path: string) => string;
  /** Called for a link that is not a document: `https:`, `mailto:`. */
  onOpen?: (url: string) => void;
  /** Start with the table of contents on show. Default `true`. */
  toc?: boolean;
  /** Columns the table of contents takes. Default 28. */
  tocWidth?: number;
  /** Passed to the renderer. */
  render?: Omit<MarkdownOptions, 'width'>;
}

/** Its value is the path of the document on show, or `null`. @since 1.15.0 */
export interface MarkdownViewer extends Widget<string | null> {
  /** The document, for scrolling it or reading its headings. */
  readonly view: MarkdownView;
  /** The table of contents. */
  readonly toc: Tree;
  /**
   * Go where a link would: `other.md`, `../other.md#a-heading`, `#a-heading`.
   * Returns `false` for a heading there is none of, and for an address nobody
   * asked to be told of.
   */
  go(target: string): boolean;
  /** To where it was before the last link, and forward again. */
  back(): boolean;
  forward(): boolean;
  /** Show a text of your own, as another step to come back from. */
  setSource(source: string): void;
  /** Show the table of contents, or put it away. Default the other of the two. */
  toggleToc(shown?: boolean): void;
}

/** What GitHub makes of each heading for a link to name it by. */
const slugsOf = (headings: readonly MarkdownHeading[]): string[] => {
  const seen = new Map<string, number>();
  return headings.map(({ text }) => {
    const slug = text.toLowerCase().replace(/[^\p{L}\p{N}\p{M}_ -]/gu, '').trim().replace(/ /g, '-');
    const times = seen.get(slug) ?? 0;
    seen.set(slug, times + 1);
    return times === 0 ? slug : `${slug}-${times}`;
  });
};

/** A link's path, from the document it is written in. Links use `/` everywhere. */
const resolveFrom = (from: string | null, target: string): string => {
  if (/^(?:[/\\]|[a-z]:[/\\])/i.test(target)) return target;
  const folder = from === null ? '' : from.slice(0, Math.max(from.lastIndexOf('/'), from.lastIndexOf('\\')) + 1);
  const root = /^(?:[a-z]:)?[/\\]/i.exec(folder)?.[0] ?? '';
  const parts: string[] = [];
  for (const piece of (folder.slice(root.length) + target).split(/[/\\]/)) {
    if (piece === '' || piece === '.') continue;
    if (piece === '..' && parts.length > 0 && parts[parts.length - 1] !== '..') parts.pop();
    else if (piece !== '..' || root === '') parts.push(piece);
  }
  return root + parts.join('/');
};

const decoded = (text: string): string => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;      // a `%` that was only a `%`
  }
};

/** Headings as a tree: each under the last one of a lower level. */
const contentsOf = (headings: readonly MarkdownHeading[]): TreeItem[] => {
  const roots: TreeItem[] = [];
  const open: { level: number; children: TreeItem[] }[] = [];
  headings.forEach(({ level, text }, i) => {
    while (open.length > 0 && (open[open.length - 1] as { level: number }).level >= level) open.pop();
    const item = { id: String(i), label: text, children: [] as TreeItem[] };
    (open[open.length - 1]?.children ?? roots).push(item);
    open.push({ level, children: item.children });
  });
  return roots;
};

/**
 * Markdown documents, read the way pages are.
 *
 * Links to other documents open them, from where the document is; `Backspace` or
 * `Alt+←` goes back to the row it was left at, and `Alt+→` forward. The table of
 * contents follows the reading, and choosing in it moves the text; `t` puts it
 * away. A document that cannot be read says so in its place, so there is still a
 * way back.
 *
 * The table of contents comes first when moving with Tab; `app.focus(id)` with the
 * `id` given here puts focus on the text.
 *
 * Nothing is ever run or fetched: a web address is handed to `onOpen`.
 *
 * @example
 * ```js
 * import { createApp, createMarkdownViewer } from 'ansimax';
 *
 * const docs = createMarkdownViewer({ id: 'docs', path: 'README.md' });
 * const app = createApp({ styles: 'nord', mouse: true, root: docs.spec });
 * app.focus('docs');
 * await app.done;
 * ```
 *
 * @since 1.15.0
 */
export const createMarkdownViewer = (options: MarkdownViewerOptions = {}): MarkdownViewer => {
  const readFile = typeof options?.readFile === 'function' ? options.readFile : nodeReadFile;
  const tocWidth = Math.max(8, whole(options?.tocWidth, 28));

  interface Stop { path: string | null; source: string; top: number }
  let stops: Stop[] = [];
  let at = -1;
  let slugs: string[] = [];
  let shown = options?.toc !== false;
  const current = (): Stop => stops[at] as Stop;

  const view = createMarkdownView({
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    source: '',
    ...(options?.render === undefined ? {} : { render: options.render }),
    onLink: (url) => {
      go(url);
    },
  });
  const toc = createTree({
    roots: [],
    guides: false,
    indent: 2,
    onChange: (selection) => {
      // Following the reading is not choosing.
      if (selection.id !== null && Number(selection.id) !== Math.max(0, view.heading)) view.goTo(Number(selection.id));
    },
    onActivate: (node) => {
      view.goTo(Number(node.id));
    },
  });

  /** Put a stop on screen. The text is only read again when it is another. */
  const show = (index: number, was: string | null): void => {
    at = index;
    const { path, source, top } = current();
    view.setSource(source);
    const { headings } = view;
    slugs = slugsOf(headings);
    toc.setRoots(contentsOf(headings));
    toc.expandAll();
    view.scrollTo(top);
    reportChange(was, path, options?.onChange);
  };
  const add = (stop: Stop): void => {
    const was = at < 0 ? null : current().path;
    if (at >= 0) current().top = view.value;
    stops = [...stops.slice(0, at + 1), stop];
    show(at + 1, was);
  };
  const move = (by: 1 | -1): boolean => {
    if (stops[at + by] === undefined) return false;
    const was = current().path;
    current().top = view.value;
    show(at + by, was);
    return true;
  };

  const read = (path: string): string => {
    try {
      return String(readFile(path));
    } catch (error) {
      const why = error instanceof Error ? error.message : String(error);
      return `# ${path}\n\n> ${why.replace(/\n/g, ' ')}`;
    }
  };

  const go = (target: string): boolean => {
    // One letter before the colon is a Windows drive and not a protocol.
    if (/^[a-z][a-z\d+.-]+:/i.test(target)) {
      if (typeof options?.onOpen !== 'function') return false;
      options.onOpen(target);
      return true;
    }
    const cut = target.indexOf('#');
    const file = decoded(cut < 0 ? target : target.slice(0, cut));
    const anchor = cut < 0 ? '' : decoded(target.slice(cut + 1)).toLowerCase();
    if (file === '') {
      const heading = slugs.indexOf(anchor);
      if (heading < 0) return false;
      add({ ...current() });
      view.goTo(heading);
      return true;
    }
    const path = resolveFrom(at < 0 ? null : current().path, file);
    add({ path, source: read(path), top: 0 });
    if (anchor !== '') view.goTo(slugs.indexOf(anchor));
    return true;
  };

  const start = (): void => {
    const path = typeof options?.path === 'string' ? options.path : null;
    const source = typeof options?.source === 'string' ? options.source : path === null ? '' : read(path);
    const was = at < 0 ? path : current().path;
    stops = [{ path, source, top: 0 }];
    show(0, was);
  };
  start();

  const rule = createRule({ orientation: 'vertical' });
  const page: NodeSpec = { width: '1fr', height: '1fr', children: [view.spec] };
  const side: NodeSpec = { width: tocWidth, height: '1fr', children: [toc.spec] };
  const spec: NodeSpec = {
    layout: 'columns',
    height: '1fr',
    keepsFocus: true,
    get children() {
      if (!shown || slugs.length === 0) return [page];
      // Here rather than on every scroll: once a frame is as often as it shows.
      toc.reveal(String(Math.max(0, view.heading)));
      return [side, rule.spec, page];
    },
  };

  const viewer = wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): string | null {
      return current().path;
    },
    view,
    toc,
    go,
    back: () => move(-1),
    forward: () => move(1),
    setSource(source: string): void {
      add({ path: null, source: typeof source === 'string' ? source : '', top: 0 });
    },
    toggleToc(next?: boolean): void {
      shown = typeof next === 'boolean' ? next : !shown;
    },
    handleKey(event: KeyEvent): boolean {
      if (event === null || typeof event !== 'object' || event.ctrl) return false;
      if (event.meta) {
        return (event.name === 'left' && move(-1)) || (event.name === 'right' && move(1));
      }
      if (event.name === 'backspace') return move(-1);
      if (event.name !== 't') return false;
      shown = !shown;
      return true;
    },
    reset(): void {
      start();
    },
  }, 'markdown-viewer', options);
  return viewer;
};

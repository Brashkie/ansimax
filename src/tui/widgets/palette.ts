/**
 * A command palette: type a few letters, get the command you meant.
 *
 * The matching half shipped in 1.11.0. `fuzzySearch({ rank: true })` already
 * understands that `gco` means "git checkout" and not "go compile" — it
 * scores how the letters *line up*, so an abbreviation beats a coincidence.
 * What was missing was the twenty lines around it that make a palette: a
 * query, a cursor over the results, and the discipline to re-rank only when
 * the query actually changed.
 *
 * That last one is the whole performance story. A palette re-ranks on every
 * keystroke, and ranking is the expensive part of a search — so it is done
 * once per query, not once per render. A palette that re-ranks when the
 * selection moves is one that stutters on the arrow keys, and the cause
 * looks nothing like the symptom.
 *
 * @module
 * @since 1.12.0
 */

import type { KeyEvent } from '../../input/index.js';
import { ALIGN_DEFAULTS, alignScore } from '../../fuzzy/index.js';
import type { AlignWeights } from '../../fuzzy/index.js';
import type { NodeSpec, ViewContext } from '../component.js';
import { reportChange, type Widget, type WidgetOptions, wired } from '../widget.js';
import { cursorPart, exactly, part } from './shared.js';

/** Something the palette can run. @since 1.12.0 */
export interface Command {
  /** Stable identifier. */
  id: string;
  /** What the user reads and what is matched against. */
  title: string;
  /** Shown on the right — a key binding, a category. */
  hint?: string;
  /** Extra words that should match but are not shown, like aliases. */
  keywords?: readonly string[];
  /** Run it. */
  run?: () => void;
}

/** One result, with where the query matched. @since 1.12.0 */
export interface PaletteMatch {
  command: Command;
  /** Indices into `title` that matched, for highlighting. */
  positions: readonly number[];
}

/** How a {@link createCommandPalette} behaves. @since 1.12.0 */
export interface CommandPaletteOptions extends WidgetOptions<Command | null> {
  commands: readonly Command[];
  /** Results shown at once. Default `10`. */
  limit?: number;
  /** Starting query. Default `''`. */
  query?: string;
  /** Alignment weights, to tune what counts as a good match. */
  rank?: AlignWeights;
  /** Called when a command is chosen. */
  onRun?: (command: Command) => void;
}

/** A searchable list of commands. @since 1.12.0 */
export interface CommandPalette extends Widget<Command | null> {
  /** What has been typed. */
  readonly query: string;
  /** The current results, best first. */
  readonly matches: readonly PaletteMatch[];
  /** Replace the query and re-rank. */
  setQuery(query: string): void;
  /** Replace the command list. */
  setCommands(commands: readonly Command[]): void;
  /** Run the selected command. Returns `false` when there is none. */
  run(): boolean;
  /** The query line and the results, one string per screen row. */
  render(): string[];
}

const whole = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : fallback
);

/**
 * A command palette over a list of commands.
 *
 * @example
 * ```js
 * import { createCommandPalette } from 'ansimax';
 *
 * const palette = createCommandPalette({
 *   commands: [
 *     { id: 'save', title: 'Save file', hint: 'ctrl+s' },
 *     { id: 'saveas', title: 'Save file as…' },
 *     { id: 'split', title: 'Split pane' },
 *   ],
 * });
 *
 * palette.setQuery('sf');
 * palette.matches.map((m) => m.command.id);   // [ 'save', 'saveas' ]
 * ```
 *
 * @since 1.12.0
 */
export const createCommandPalette = (options: CommandPaletteOptions): CommandPalette => {
  let commands = Array.isArray(options?.commands) ? options.commands.slice() : [];
  const limit = Math.max(1, whole(options?.limit, 10));
  const initialQuery = typeof options?.query === 'string' ? options.query : '';

  let query = initialQuery;
  let cursor = 0;
  let matches: PaletteMatch[] = [];

  /**
   * The text a command is matched against: its title plus anything it listed
   * as a keyword, joined so one search covers both. The keywords sit after
   * the title, so a match in the title — which is what the user can see —
   * scores higher through the position bonus without needing a second pass.
   */
  const haystack = (command: Command): string => (
    Array.isArray(command.keywords) && command.keywords.length > 0
      ? `${command.title} ${command.keywords.join(' ')}`
      : command.title
  );

  const rerank = (): void => {
    if (query === '') {
      matches = commands.slice(0, limit).map((command) => ({ command, positions: [] }));
      cursor = Math.min(cursor, Math.max(0, matches.length - 1));
      return;
    }
    // Alignment, not edit distance.
    //
    // `fuzzySearch`'s filter tolerates typos — `comit` finds `commit` — and
    // that is right for searching text. It is wrong for a palette: with two
    // errors allowed, a two-letter query matches almost every command, and
    // `sf` offered `Quit`. A palette's question is not "is this close to
    // what I typed" but "are my letters in here, in this order", which is
    // exactly what the aligner answers. It is also cheaper, since nothing
    // runs the bit-vector matcher at all.
    const weights = options.rank ?? ALIGN_DEFAULTS;
    const scored: { command: Command; score: number; order: number }[] = [];
    for (let i = 0; i < commands.length; i++) {
      const command = commands[i] as Command;
      const result = alignScore(query, haystack(command), weights);
      if (!result.matched) continue;
      scored.push({ command, score: result.score, order: i });
    }
    // Registration order as the tiebreak keeps the sort stable, so two
    // equally good matches do not swap places between keystrokes.
    scored.sort((a, b) => b.score - a.score || a.order - b.order);
    matches = scored.slice(0, limit).map((entry) => ({
      command: entry.command,
      // Positions are reported against the TITLE, because that is what gets
      // drawn. A keyword match therefore highlights nothing, which is
      // honest: there is nothing on screen that it lit up.
      positions: alignIn(query, entry.command.title),
    }));
    cursor = Math.min(cursor, Math.max(0, matches.length - 1));
  };

  const selected = (): Command | null => matches[cursor]?.command ?? null;
  let lastReported = selected();

  // `reportChange` is the widget contract's own answer to this — these two
  // widgets each wrote it out instead of calling it, which is the kind of
  // duplication that makes a contract advisory.
  const announce = (): void => {
    const next = selected();
    if (reportChange(lastReported, next, options.onChange)) lastReported = next;
  };

  const render = (ctx?: ViewContext): string[] => {
    const caret = ctx?.focused === true ? '\x1b[7m \x1b[27m' : '';
    const out = [`> ${query}${caret}`];
    for (let i = 0; i < matches.length; i++) {
      const entry = matches[i] as PaletteMatch;
      const mark = i === cursor ? '▸ ' : '  ';
      const hint = typeof entry.command.hint === 'string' && entry.command.hint !== ''
        ? `  ${entry.command.hint}`
        : '';
      if (ctx === undefined) {
        out.push(`${mark}${entry.command.title}${hint}`);
        continue;
      }
      // The letters that matched, so it is plain why a command is in the list.
      const lit = new Set(entry.positions);
      const title = [...entry.command.title].reduce(({ text, at }, char) => ({
        text: text + (lit.has(at) ? part(ctx, 'match', char, (t) => `\x1b[1m${t}\x1b[22m`) : char),
        at: at + char.length,
      }), { text: '', at: 0 }).text;
      const row = exactly(`${mark}${title}${hint}`, ctx.width);
      out.push(i === cursor ? cursorPart(ctx, row) : row);
    }
    return out;
  };

  const api: CommandPalette = {
    spec: {
      ...(typeof options.id === 'string' ? { id: options.id } : {}),
      focusable: true,
      view: (ctx) => render(ctx).join('\n'),
      onClick: (event) => {
        if (event.localY < 1 || event.localY > matches.length) return false;
        cursor = event.localY - 1;
        announce();
        return api.run();
      },
    } satisfies NodeSpec,

    get value() { return selected(); },
    get query() { return query; },
    get matches() { return matches.slice(); },

    setQuery(next: string): void {
      const value = typeof next === 'string' ? next : '';
      if (value === query) return;
      query = value;
      // A new query starts at the best match. Keeping the old cursor would
      // leave the selection on whatever happens to be third now.
      cursor = 0;
      rerank();
      announce();
    },

    setCommands(next: readonly Command[]): void {
      commands = Array.isArray(next) ? next.slice() : [];
      rerank();
      announce();
    },

    run(): boolean {
      const command = selected();
      if (command === null) return false;
      if (typeof command.run === 'function') command.run();
      if (typeof options.onRun === 'function') options.onRun(command);
      return true;
    },

    handleKey(event: KeyEvent): boolean {
      if (event === null || typeof event !== 'object') return false;
      if (event.meta === true) return false;
      if (event.ctrl === true) return false;
      switch (event.name) {
        case 'up':
          if (matches.length === 0) return false;
          cursor = cursor > 0 ? cursor - 1 : matches.length - 1;
          announce();
          return true;
        case 'down':
          if (matches.length === 0) return false;
          cursor = cursor < matches.length - 1 ? cursor + 1 : 0;
          announce();
          return true;
        case 'return':
          return api.run();
        case 'backspace':
          if (query === '') return false;
          api.setQuery(query.slice(0, -1));
          return true;
        default:
          break;
      }
      const typed = event.sequence;
      if (typeof typed === 'string' && typed.length > 0 && !/[\x00-\x1f\x7f]/.test(typed)) {
        api.setQuery(query + typed);
        return true;
      }
      return false;
    },

    render,

    reset(): void {
      query = initialQuery;
      cursor = 0;
      rerank();
      announce();
    },
  };

  rerank();
  lastReported = selected();
  return wired(api, 'palette', options);
};

/**
 * Where each of the query's characters landed in the title, in order.
 *
 * All of them or none: a command that matched on a keyword has a title the
 * query does not fit into, and returning the letters that happened to line
 * up before it gave out would highlight characters that are not part of any
 * match. Nothing is the honest answer there.
 */
const alignIn = (query: string, title: string): number[] => {
  const out: number[] = [];
  const haystackLower = title.toLowerCase();
  const needle = query.toLowerCase();
  let at = 0;
  for (const char of needle) {
    const found = haystackLower.indexOf(char, at);
    if (found < 0) return [];
    out.push(found);
    at = found + 1;
  }
  return out;
};

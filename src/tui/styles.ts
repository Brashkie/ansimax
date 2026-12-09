/**
 * ansimax/tui/styles — scoped styling for a component tree, Phase 14.
 *
 * A view that colours its own text works until there are twenty views. Then
 * the colour of a heading is decided in twenty places, a theme change means
 * twenty edits, and the only way to know what a node will look like is to read
 * its function.
 *
 * The answer the web settled on is a stylesheet: say what a *kind* of node
 * looks like, let a node say what kinds it is, and resolve the two. That is
 * all this is — with the cascade done by the same rules a browser uses, and
 * nothing that depends on a browser.
 *
 * ```js
 *   const sheet = createStyleSheet({
 *     '*':            { color: '#cdd6f4' },     // every node
 *     heading:        { bold: true },           // a type
 *     '.muted':       { dim: true },            // a class
 *     '#total':       { color: '#a6e3a1' },     // one node
 *     'button:focus': { bg: '#45475a' },        // a state
 *   });
 * ```
 *
 * Three things make it worth having rather than a lookup table.
 *
 * - **Specificity, resolved once.** `id` beats `class` beats `type` beats `*`,
 *   and a tie goes to the rule declared last — the browser rule, because it is
 *   the one every reader already knows. Resolution is a sort at sheet-creation
 *   time and a merge per node, not a search per property.
 * - **Inheritance, where it makes sense.** `color`, `bg` and `dim` flow down
 *   from an ancestor unless a node overrides them; `bold`, `italic` and
 *   `underline` do not, because a bold panel should not make every label
 *   inside it bold. Which properties inherit is part of the contract, not an
 *   accident of the implementation.
 * - **A flattened result.** {@link resolveStyle} hands back one plain object,
 *   so a view asks what it looks like and gets an answer, with no sheet to
 *   consult and nothing to recompute per character.
 *
 * This is deliberately the same vocabulary as the AXSS design in Phase 15 —
 * type, id, class and state selectors, a compile-time cascade, a flattened
 * state handed to the renderer. A stylesheet written here is the shape AXSS
 * compiles to, so this is the layer that will consume it.
 *
 * @module
 * @since 1.11.0
 */

import { color as colorApi } from '../colors/index.js';

/** The properties a style can set. @since 1.11.0 */
export interface StyleProps {
  /** Foreground, as a hex string, a named ansi colour, or an ANSI-256 index. */
  color?: string | number;
  /** Background, same forms. */
  bg?: string | number;
  bold?: boolean;
  dim?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  inverse?: boolean;
}

/** A fully resolved style: every property decided. @since 1.11.0 */
export type ResolvedStyle = Readonly<StyleProps>;

/**
 * A stylesheet, as selectors to properties.
 *
 * A selector is one of `*`, a bare type name (`heading`), `.class`, `#id`, or
 * any of those followed by `:state` — and a type may carry a class or id, as
 * in `button.primary` or `input#search`. Nothing else: there are no
 * descendant combinators, because inheritance already covers the case they
 * are usually reached for and the rest would need a tree walk per property.
 *
 * @since 1.11.0
 */
export type StyleRules = Record<string, StyleProps>;

/** What a node says it is, for the sheet to match against. @since 1.11.0 */
export interface StyleQuery {
  /** The node's kind, matched by a bare selector. */
  type?: string;
  /** Its unique name, matched by `#id`. */
  id?: string;
  /** Its classes, matched by `.class`. */
  classes?: readonly string[];
  /** Active states, matched by `:state` — `focus`, `disabled`, anything. */
  state?: readonly string[];
  /** The resolved style of its parent, for the inherited properties. */
  inherit?: ResolvedStyle;
}

/** Properties that flow down to descendants unless overridden. @since 1.11.0 */
export const INHERITED: readonly (keyof StyleProps)[] = ['color', 'bg', 'dim'];

interface Parsed {
  type: string | null;
  id: string | null;
  classes: string[];
  states: string[];
  /** `id`, `class`, `type`, `*` — in that order of weight, plus state count. */
  specificity: number;
  order: number;
  props: StyleProps;
}

/**
 * Specificity as one comparable number.
 *
 * The browser's own weighting, in the same order and for the same reason: an
 * id names one node, a class names a set, a type names a kind, and `*` names
 * everything. A state is a qualifier on whichever of those it attaches to, so
 * it adds to the weight rather than replacing it — `button:focus` is more
 * specific than `button`, and less than `#save`.
 */
const weigh = (parsed: Omit<Parsed, 'specificity' | 'order' | 'props'>): number => (
  (parsed.id !== null ? 1_000_000 : 0)
  + parsed.classes.length * 10_000
  + parsed.states.length * 100
  + (parsed.type !== null ? 1 : 0)
);

/** Split one selector into its parts. */
const parseSelector = (selector: string): Omit<Parsed, 'order' | 'props'> | null => {
  // Always a string: these come from `Object.keys`.
  const text = selector.trim();
  if (text.length === 0) return null;

  const states: string[] = [];
  const classes: string[] = [];
  let id: string | null = null;
  let type: string | null = null;

  // One pass, splitting on the sigils. A universal selector is only universal
  // on its own — `*.muted` is just `.muted`, so `*` contributes nothing.
  let token = '';
  let kind: '' | '.' | '#' | ':' = '';
  const flush = (): void => {
    if (token.length === 0) return;
    if (kind === '.') classes.push(token);
    else if (kind === '#') id = token;
    else if (kind === ':') states.push(token);
    else if (token !== '*') type = token;
    token = '';
  };
  for (const ch of text) {
    if (ch === '.' || ch === '#' || ch === ':') { flush(); kind = ch; continue; }
    token += ch;
  }
  flush();

  if (type === null && id === null && classes.length === 0 && states.length === 0) {
    // A bare `*` parses to nothing above, which is exactly right — it matches
    // everything at the lowest weight.
    if (text === '*') return { type: null, id: null, classes: [], states: [], specificity: 0 };
    return null;
  }
  const parts = { type, id, classes, states };
  return { ...parts, specificity: weigh(parts) };
};

/** Whether a parsed selector applies to a node. */
const applies = (rule: Parsed, query: StyleQuery): boolean => {
  if (rule.type !== null && rule.type !== query.type) return false;
  if (rule.id !== null && rule.id !== query.id) return false;
  if (rule.classes.length > 0) {
    const have = query.classes;
    if (!Array.isArray(have)) return false;
    for (const needed of rule.classes) if (!have.includes(needed)) return false;
  }
  if (rule.states.length > 0) {
    const have = query.state;
    if (!Array.isArray(have)) return false;
    for (const needed of rule.states) if (!have.includes(needed)) return false;
  }
  return true;
};

/** A compiled stylesheet. @since 1.11.0 */
export interface StyleSheet {
  /** The style for a node, with the cascade and inheritance applied. */
  resolve(query: StyleQuery): ResolvedStyle;
  /** Style `text` with whatever `resolve` returns for that node. */
  apply(text: string, query: StyleQuery): string;
  /** The selectors that matched, most specific last — for debugging a cascade. */
  explain(query: StyleQuery): string[];
  /** How many rules the sheet holds. */
  readonly size: number;
}

/**
 * Compile a stylesheet.
 *
 * Selectors are parsed and sorted once, so resolving a node is a walk down a
 * fixed list rather than a parse per lookup. An unparseable selector is
 * skipped rather than thrown on: one typo in a theme should cost that rule,
 * not the application.
 *
 * @example
 * ```js
 * import { createStyleSheet } from 'ansimax';
 *
 * const sheet = createStyleSheet({
 *   '*': { color: '#cdd6f4' },
 *   heading: { bold: true },
 *   '.muted': { dim: true },
 *   '#total': { color: '#a6e3a1' },
 *   'row:focus': { inverse: true },
 * });
 *
 * sheet.resolve({ type: 'heading' });
 * // { color: '#cdd6f4', bold: true }
 *
 * sheet.resolve({ type: 'heading', id: 'total', classes: ['muted'] });
 * // { color: '#a6e3a1', bold: true, dim: true }   — the id wins the colour
 *
 * sheet.resolve({ type: 'row', state: ['focus'] });
 * // { color: '#cdd6f4', inverse: true }
 *
 * sheet.explain({ type: 'heading', id: 'total' });
 * // ['*', 'heading', '#total']
 * ```
 *
 * @since 1.11.0
 */
export const createStyleSheet = (rules: StyleRules): StyleSheet => {
  const compiled: Parsed[] = [];
  const entries = rules !== null && typeof rules === 'object' ? Object.entries(rules) : [];
  for (let i = 0; i < entries.length; i++) {
    const [selector, props] = entries[i] as [string, StyleProps];
    const parsed = parseSelector(selector);
    if (parsed === null || props === null || typeof props !== 'object') continue;
    compiled.push({ ...parsed, order: i, props });
  }
  // Least specific first, so a later merge simply overwrites. Declaration
  // order breaks a tie, which is the rule a browser uses.
  compiled.sort((a, b) => a.specificity - b.specificity || a.order - b.order);

  const matching = (query: StyleQuery): Parsed[] => {
    const out: Parsed[] = [];
    for (const rule of compiled) if (applies(rule, query)) out.push(rule);
    return out;
  };

  const resolve = (query: StyleQuery): ResolvedStyle => {
    const out: StyleProps = {};
    // Inherited properties come first, so any rule can override them.
    const parent = query.inherit;
    if (parent !== undefined && parent !== null) {
      for (const key of INHERITED) {
        const value = parent[key];
        if (value !== undefined) (out as Record<string, unknown>)[key] = value;
      }
    }
    for (const rule of matching(query)) {
      for (const [key, value] of Object.entries(rule.props)) {
        if (value !== undefined) (out as Record<string, unknown>)[key] = value;
      }
    }
    return out;
  };

  const selectorOf = (rule: Parsed): string => {
    const [selector] = entries[rule.order] as [string, StyleProps];
    return selector;
  };

  return {
    resolve,
    apply: (text, query) => applyStyle(text, resolve(query)),
    explain: (query) => matching(query).map(selectorOf),
    get size() {
      return compiled.length;
    },
  };
};

/**
 * Paint `text` with a resolved style.
 *
 * Attributes are applied before colour, so the colour's reset does not cut an
 * attribute short — the order escape sequences nest in is not a detail a
 * caller should have to know.
 *
 * @example
 * ```js
 * import { applyStyle } from 'ansimax';
 *
 * applyStyle('total', { color: '#a6e3a1', bold: true });
 * applyStyle('skip', {});     // unchanged — an empty style costs nothing
 * ```
 *
 * @since 1.11.0
 */
export const applyStyle = (text: string, style: ResolvedStyle): string => {
  if (typeof text !== 'string' || text.length === 0) return '';
  if (style === null || typeof style !== 'object') return text;
  let out = text;
  if (style.bold === true) out = colorApi.bold(out);
  if (style.dim === true) out = colorApi.dim(out);
  if (style.italic === true) out = colorApi.italic(out);
  if (style.underline === true) out = colorApi.underline(out);
  if (style.strikethrough === true) out = colorApi.strikethrough(out);
  if (style.inverse === true) out = colorApi.inverse(out);
  // `hex` and `color256` are builders — they take the colour and return the
  // function that paints, so the colour is bound first and the text passed to
  // the result.
  if (style.color !== undefined) {
    out = typeof style.color === 'number'
      ? colorApi.color256(style.color)(out)
      : colorApi.hex(style.color)(out);
  }
  if (style.bg !== undefined) {
    out = typeof style.bg === 'number'
      ? colorApi.bgColor256(style.bg)(out)
      : colorApi.bgHex(style.bg)(out);
  }
  return out;
};

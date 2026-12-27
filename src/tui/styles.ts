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
  /**
   * The colour of the node's border and title. Default its text colour.
   * @since 1.14.1
   */
  borderColor?: string | number;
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

/** One selector, taken apart. */
interface Selector {
  type: string | null;
  id: string | null;
  classes: string[];
  states: string[];
  /** `id`, `class`, `type`, `*` — in that order of weight, plus state count. */
  specificity: number;
}

interface Parsed extends Selector {
  order: number;
  props: StyleProps;
  /** Position in the cascade once sorted — what a candidate set re-sorts by. */
  rank: number;
  /** `props` flattened at compile time, so applying it allocates nothing. */
  keys: string[];
  values: unknown[];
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
const weigh = (parsed: Omit<Selector, 'specificity'>): number => (
  (parsed.id !== null ? 1_000_000 : 0)
  + parsed.classes.length * 10_000
  + parsed.states.length * 100
  + (parsed.type !== null ? 1 : 0)
);

/** Split one selector into its parts. */
const parseSelector = (selector: string): Selector | null => {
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
// Called only with candidates the index already narrowed, which is why there
// is no id test: a rule naming an id is filed under that id and reaches this
// only for the node that has it. A type still has to be checked — a rule can
// name a class AND a type, and it is filed under the class.
const applies = (rule: Parsed, query: StyleQuery): boolean => {
  if (rule.type !== null && rule.type !== query.type) return false;
  if (rule.classes.length > 0) {
    // No array check: a rule naming classes lives in the class index, and the
    // index is only consulted for a query whose `classes` IS an array. The
    // states below are not indexed, so that one keeps its check.
    const have = query.classes as readonly string[];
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
    const keys: string[] = [];
    const values: unknown[] = [];
    for (const [key, value] of Object.entries(props)) {
      if (value === undefined) continue;
      keys.push(key);
      values.push(value);
    }
    compiled.push({ ...parsed, order: i, props, rank: 0, keys, values });
  }
  // Least specific first, so a later merge simply overwrites. Declaration
  // order breaks a tie, which is the rule a browser uses.
  compiled.sort((a, b) => a.specificity - b.specificity || a.order - b.order);
  for (let i = 0; i < compiled.length; i++) (compiled[i] as Parsed).rank = i;

  // Rules indexed by the part of them that is hardest to satisfy.
  //
  // Testing every rule against every node is what a stylesheet costs when it
  // is a list, and it grows with the sheet: a node pays for rules that name a
  // type it is not and ids it does not have. A browser does not do that, and
  // the reason it does not is cheap to copy — a rule naming `#total` can only
  // ever match the node with that id, so file it under the id and a node with
  // another id never looks at it. Classes and types the same; what is left is
  // genuinely universal and short. A rule naming several classes is filed
  // under the first, because the node must have them ALL, so lacking that one
  // is enough to rule it out.
  const byId = new Map<string, Parsed[]>();
  const byClass = new Map<string, Parsed[]>();
  const byType = new Map<string, Parsed[]>();
  const universal: Parsed[] = [];
  const fileUnder = (index: Map<string, Parsed[]>, key: string, rule: Parsed): void => {
    const bucket = index.get(key);
    if (bucket === undefined) index.set(key, [rule]);
    else bucket.push(rule);
  };
  for (const rule of compiled) {
    if (rule.id !== null) fileUnder(byId, rule.id, rule);
    else if (rule.classes.length > 0) fileUnder(byClass, rule.classes[0] as string, rule);
    else if (rule.type !== null) fileUnder(byType, rule.type, rule);
    else universal.push(rule);
  }

  // One scratch array for the candidates, refilled per query. `matching` is
  // only ever read before the next call — `resolve` and `explain` consume it
  // synchronously — so a fresh array per node would be an allocation per node
  // for nothing.
  const scratch: Parsed[] = [];

  const consider = (bucket: Parsed[] | undefined, query: StyleQuery, count: number): number => {
    if (bucket === undefined) return count;
    let n = count;
    for (const rule of bucket) {
      if (!applies(rule, query)) continue;
      // Insertion by rank: a node matches a handful of rules, and keeping
      // them ordered as they arrive beats sorting with a comparator.
      let k = n;
      while (k > 0 && (scratch[k - 1] as Parsed).rank > rule.rank) {
        scratch[k] = scratch[k - 1] as Parsed;
        k--;
      }
      scratch[k] = rule;
      n++;
    }
    return n;
  };

  const matching = (query: StyleQuery): number => {
    let count = consider(universal, query, 0);
    if (typeof query.type === 'string') count = consider(byType.get(query.type), query, count);
    if (Array.isArray(query.classes)) {
      for (const cls of query.classes) count = consider(byClass.get(cls), query, count);
    }
    if (typeof query.id === 'string') count = consider(byId.get(query.id), query, count);
    return count;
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
    const count = matching(query);
    for (let i = 0; i < count; i++) {
      const rule = scratch[i] as Parsed;
      const { keys, values } = rule;
      for (let k = 0; k < keys.length; k++) {
        (out as Record<string, unknown>)[keys[k] as string] = values[k];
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
    explain: (query) => {
      const count = matching(query);
      const out: string[] = [];
      for (let i = 0; i < count; i++) out.push(selectorOf(scratch[i] as Parsed));
      return out;
    },
    get size() {
      return compiled.length;
    },
  };
};

const RESET = '\x1b[0m';

const paintStyle = (text: string, style: ResolvedStyle): string => {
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
  if (typeof text !== 'string' || !text.includes(RESET)) return paintStyle(text, style);
  // Something inside is already painted, and what ends it ends everything: the
  // rest of the text would go on without this style unless it began again.
  const probe = paintStyle('x', style);
  const open = probe.slice(0, probe.indexOf('x'));
  return paintStyle(text.split(RESET).join(RESET + open), style);
};

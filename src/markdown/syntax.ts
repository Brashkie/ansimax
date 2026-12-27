// ─────────────────────────────────────────────
//  ansimax/markdown — Basic syntax highlighter
//
//  v1.4.5 — Regex-based tokenizer for code blocks.
//
//  Supported languages: js, ts, json, bash (with aliases).
//  Unknown languages fall back to plain rendering.
//
//  Design constraints:
//   • Zero external dependencies
//   • Non-nested tokenization (no full parser)
//   • Preserve original text length + newlines exactly
//   • ANSI codes wrap each token
//
//  This is intentionally simple — perfect for CLIs, sufficient for
//  most terminal code blocks. Full-parser highlighting (like shiki)
//  is out of scope.
// ─────────────────────────────────────────────

import { color } from '../colors/index.js';
import type { MarkdownTheme } from './types.js';

/** Named token classes shared across languages. */
export type TokenKind =
  | 'keyword'
  | 'string'
  | 'number'
  | 'comment'
  | 'operator'
  | 'punctuation'
  | 'boolean'
  | 'null'
  | 'property'
  | 'plain';

/** Colors per theme and token kind. */
interface HighlightPalette {
  keyword: string;
  string: string;
  number: string;
  comment: string;
  operator: string;
  punctuation: string;
  boolean: string;
  null: string;
  property: string;
}

const DARK_PALETTE: HighlightPalette = {
  keyword: '#ff79c6',       // pink
  string:  '#f1fa8c',       // yellow
  number:  '#bd93f9',       // purple
  comment: '#6272a4',       // gray-blue
  operator: '#ff79c6',      // pink
  punctuation: '#f8f8f2',   // near-white
  boolean: '#bd93f9',       // purple
  null:    '#bd93f9',       // purple
  property: '#8be9fd',      // cyan
};

const LIGHT_PALETTE: HighlightPalette = {
  keyword: '#d63384',
  string:  '#664d03',
  number:  '#6f42c1',
  comment: '#6c757d',
  operator: '#d63384',
  punctuation: '#212529',
  boolean: '#6f42c1',
  null:    '#6f42c1',
  property: '#0d6efd',
};

const _paletteFor = (theme: MarkdownTheme): HighlightPalette =>
  theme === 'light' ? LIGHT_PALETTE : DARK_PALETTE;

// ─────────────────────────────────────────────
//  Language grammars
//
//  Each grammar is a list of ordered rules. First matching rule wins
//  per position, so more-specific rules (comments, strings) must
//  precede more-general ones (identifiers, operators).
// ─────────────────────────────────────────────

interface Rule {
  kind: TokenKind;
  match: RegExp;   // sticky ('y' flag) — anchored at lastIndex
}

interface Grammar {
  rules: Rule[];
  keywordSet?: Set<string>;
}

/** JS/TS grammar. TypeScript adds a few more keywords. */
const JS_KEYWORDS = new Set([
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do',
  'switch', 'case', 'break', 'continue', 'default', 'try', 'catch', 'finally',
  'throw', 'new', 'class', 'extends', 'super', 'this', 'import', 'export', 'from',
  'as', 'async', 'await', 'yield', 'typeof', 'instanceof', 'in', 'of', 'delete',
  'void', 'null', 'undefined',
]);
const TS_KEYWORDS = new Set([
  ...JS_KEYWORDS,
  'interface', 'type', 'enum', 'namespace', 'abstract', 'public', 'private',
  'protected', 'readonly', 'implements', 'declare', 'is', 'keyof', 'infer',
  'satisfies', 'unknown', 'any', 'never', 'string', 'number', 'boolean', 'object',
]);

const JS_RULES: Rule[] = [
  { kind: 'comment',     match: /\/\/[^\n]*/y },
  { kind: 'comment',     match: /\/\*[\s\S]*?\*\//y },
  // Quotes close on their own line: one left open while typing should not turn
  // the rest of the file into a string.
  { kind: 'string',      match: /"(?:[^"\\\n]|\\[\s\S])*"/y },
  { kind: 'string',      match: /'(?:[^'\\\n]|\\[\s\S])*'/y },
  { kind: 'string',      match: /`(?:[^`\\]|\\.)*`/y },
  { kind: 'number',      match: /-?\b\d+(?:\.\d+)?(?:[eE][-+]?\d+)?\b/y },
  { kind: 'boolean',     match: /\b(?:true|false)\b/y },
  { kind: 'null',        match: /\b(?:null|undefined)\b/y },
  { kind: 'keyword',     match: /\b[a-zA-Z_$][a-zA-Z0-9_$]*\b/y },   // resolved below
  { kind: 'operator',    match: /[=+\-*/%<>!&|^~?]+/y },
  { kind: 'punctuation', match: /[{}[\]().,;:]/y },
];

/** JSON grammar — strict subset of JS. */
const JSON_RULES: Rule[] = [
  { kind: 'string',      match: /"(?:[^"\\]|\\.)*"/y },
  { kind: 'number',      match: /-?\b\d+(?:\.\d+)?(?:[eE][-+]?\d+)?\b/y },
  { kind: 'boolean',     match: /\b(?:true|false)\b/y },
  { kind: 'null',        match: /\bnull\b/y },
  { kind: 'punctuation', match: /[{}[\]:,]/y },
];

/** Bash grammar — commands, strings, comments, variables. */
const BASH_KEYWORDS = new Set([
  'if', 'then', 'else', 'elif', 'fi', 'for', 'while', 'do', 'done', 'case',
  'esac', 'in', 'function', 'return', 'break', 'continue', 'echo', 'exit',
]);
const BASH_RULES: Rule[] = [
  { kind: 'comment',     match: /#[^\n]*/y },
  { kind: 'string',      match: /"(?:[^"\\]|\\.)*"/y },
  { kind: 'string',      match: /'[^']*'/y },
  { kind: 'property',    match: /\$\{[^}]+\}/y },              // ${VAR}
  { kind: 'property',    match: /\$[a-zA-Z_][a-zA-Z0-9_]*/y }, // $VAR
  { kind: 'number',      match: /-?\b\d+\b/y },
  { kind: 'keyword',     match: /\b[a-zA-Z_][a-zA-Z0-9_-]*\b/y },
  { kind: 'operator',    match: /[|&<>=!]+/y },
  { kind: 'punctuation', match: /[{}();,]/y },
];

/**
 * The languages that are a comment style, some quotes and a list of words.
 *
 * `extra` goes first, for what a language has that the others do not.
 */
const family = (
  words: string, comment: readonly RegExp[], extra: readonly Rule[] = [],
): Grammar => ({
  keywordSet: new Set(words.split(' ')),
  rules: [
    ...comment.map((match): Rule => ({ kind: 'comment', match })),
    ...extra,
    { kind: 'string', match: /"(?:[^"\\\n]|\\[\s\S])*"/y },
    { kind: 'string', match: /'(?:[^'\\\n]|\\.)*'/y },
    { kind: 'number', match: /\b(?:0[xX][\da-fA-F_]+|0[bB][01_]+|\d[\d_]*(?:\.\d+)?(?:[eE][-+]?\d+)?)\w*/y },
    { kind: 'boolean', match: /\b(?:true|false|True|False)\b/y },
    { kind: 'null', match: /\b(?:null|None|nil|undefined|NULL|nullptr)\b/y },
    { kind: 'keyword', match: /[a-zA-Z_][a-zA-Z0-9_]*/y },
    { kind: 'operator', match: /[=+\-*/%<>!&|^~?]+/y },
    { kind: 'punctuation', match: /[{}[\]().,;:]/y },
  ],
});
const SLASHES = [/\/\/[^\n]*/y, /\/\*[\s\S]*?\*\//y];
const HASH = [/#[^\n]*/y];

const PYTHON = family(
  'and as assert async await break class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise return self try while with yield',
  HASH,
  [
    { kind: 'string', match: /[rbfuRBFU]{0,2}"""[\s\S]*?"""/y },
    { kind: 'string', match: /[rbfuRBFU]{0,2}'''[\s\S]*?'''/y },
    { kind: 'property', match: /@[a-zA-Z_][\w.]*/y },
  ],
);
const RUST = family(
  'as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait type unsafe use where while bool char str i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64',
  SLASHES,
  // A lifetime is a quote that never closes.
  [{ kind: 'property', match: /'[a-z_]\w*\b(?!')/y }, { kind: 'property', match: /#!?\[[^\]\n]*\]/y }],
);
const GO = family(
  'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var bool byte error float32 float64 int int8 int16 int32 int64 rune string uint uint8 uint16 uint32 uint64',
  SLASHES, [{ kind: 'string', match: /`[^`]*`/y }],
);
const C = family(
  'auto break case char class const constexpr continue default delete do double else enum extern float for friend goto if inline int long namespace new operator private protected public register return short signed sizeof static struct switch template this throw try typedef typename union unsigned using virtual void volatile while bool size_t',
  SLASHES, [{ kind: 'property', match: /#[a-z]+[^\n]*/y }],
);
const ZIG = family(
  'align allowzero and anyframe anytype asm break callconv catch comptime const continue defer else enum errdefer error export extern fn for if inline noalias opaque or orelse packed pub resume return struct suspend switch test threadlocal try union unreachable usingnamespace var volatile while bool void type u8 u16 u32 u64 usize i8 i16 i32 i64 isize f32 f64',
  [/\/\/[^\n]*/y], [{ kind: 'property', match: /@[a-zA-Z_]\w*/y }],
);
const SQL = family(
  'select from where insert into values update set delete create table drop alter add index view join left right inner outer full on as and or not in is like between order by group having limit offset union all distinct case when then else end primary key foreign references default unique check with SELECT FROM WHERE INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE DROP ALTER ADD INDEX VIEW JOIN LEFT RIGHT INNER OUTER FULL ON AS AND OR NOT IN IS LIKE BETWEEN ORDER BY GROUP HAVING LIMIT OFFSET UNION ALL DISTINCT CASE WHEN THEN ELSE END PRIMARY KEY FOREIGN REFERENCES DEFAULT UNIQUE CHECK WITH',
  [/--[^\n]*/y, /\/\*[\s\S]*?\*\//y],
);
const YAML = family('yes no on off', HASH, [{ kind: 'property', match: /[\w.-]+(?=[^\S\n]*:(?:\s|$))/y }]);
const TOML = family('', HASH, [
  { kind: 'keyword', match: /\[\[?[\w.-]+\]\]?(?=[^\S\n]*(?:#|\n|$))/y },
  { kind: 'property', match: /[\w.-]+(?=[^\S\n]*=)/y },
]);
const CSS = family('', [/\/\*[\s\S]*?\*\//y], [
  { kind: 'keyword', match: /@[\w-]+/y },
  { kind: 'number', match: /#[\da-fA-F]{3,8}\b/y },
  { kind: 'property', match: /[\w-]+(?=[^\S\n]*:[^{\n]*;?)/y },
]);

// ─────────────────────────────────────────────
//  Language resolution
// ─────────────────────────────────────────────

const _grammars: Record<string, Grammar> = {
  js:         { rules: JS_RULES,   keywordSet: JS_KEYWORDS },
  javascript: { rules: JS_RULES,   keywordSet: JS_KEYWORDS },
  jsx:        { rules: JS_RULES,   keywordSet: JS_KEYWORDS },
  ts:         { rules: JS_RULES,   keywordSet: TS_KEYWORDS },
  typescript: { rules: JS_RULES,   keywordSet: TS_KEYWORDS },
  tsx:        { rules: JS_RULES,   keywordSet: TS_KEYWORDS },
  json:       { rules: JSON_RULES },
  bash:       { rules: BASH_RULES, keywordSet: BASH_KEYWORDS },
  sh:         { rules: BASH_RULES, keywordSet: BASH_KEYWORDS },
  shell:      { rules: BASH_RULES, keywordSet: BASH_KEYWORDS },
  zsh:        { rules: BASH_RULES, keywordSet: BASH_KEYWORDS },
  // v1.14.1
  python: PYTHON, py: PYTHON,
  rust: RUST, rs: RUST,
  go: GO, golang: GO,
  c: C, h: C, cpp: C, 'c++': C, cc: C, hpp: C,
  zig: ZIG,
  sql: SQL,
  yaml: YAML, yml: YAML,
  toml: TOML,
  css: CSS,
};

/**
 * Returns true when the language has a highlighter grammar.
 *
 * @since 1.4.5
 */
export const isHighlightSupported = (lang: string): boolean =>
  typeof lang === 'string' && _grammars[lang.toLowerCase()] !== undefined;

// ─────────────────────────────────────────────
//  Tokenizer
// ─────────────────────────────────────────────

/**
 * A single token from the syntax highlighter — kind + the exact source
 * text that produced it. Exposed for tests and advanced consumers.
 *
 * @since 1.4.5
 */
export interface Token {
  kind: TokenKind;
  text: string;
}

/**
 * Tokenize `code` using the grammar for `lang`. Returns a flat token
 * stream. Unmatched positions become `plain` tokens (fallback for
 * whitespace and characters no rule captures).
 *
 * @since 1.4.5
 */
export const tokenize = (code: string, lang: string): Token[] => {
  const grammar = _grammars[lang.toLowerCase()];
  if (!grammar) return [{ kind: 'plain', text: code }];

  const tokens: Token[] = [];
  let pos = 0;
  while (pos < code.length) {
    const kind = lexAt(code, pos, grammar);
    tokens.push({ kind, text: code.slice(pos, lexEnd) });
    pos = lexEnd;
  }
  return tokens;
};

/** Where the token {@link lexAt} last found ends. Beside it, not in an object per token. */
let lexEnd = 0;

/** The kind of the token at `pos`. Whatever no rule takes is one plain character. */
const lexAt = (code: string, pos: number, grammar: Grammar): TokenKind => {
  for (const rule of grammar.rules) {
    rule.match.lastIndex = pos;
    if (!rule.match.test(code)) continue;
    lexEnd = rule.match.lastIndex;
    if (rule.kind !== 'keyword' || grammar.keywordSet === undefined) return rule.kind;
    // An identifier: a keyword if it is one, and a property before a colon.
    if (grammar.keywordSet.has(code.slice(pos, lexEnd))) return 'keyword';
    return code[lexEnd] === ':' ? 'property' : 'plain';
  }
  lexEnd = pos + 1;
  return 'plain';
};

/** A run of one kind on one line, as offsets into that line. @since 1.14.1 */
export interface LineSpan {
  kind: TokenKind;
  from: number;
  to: number;
}

/** Tokens for a text that is being edited. @since 1.14.1 */
export interface Lexer {
  /** Take the text as it is now. Returns how many tokens had to be read again. */
  update(code: string): number;
  /** What is coloured between two offsets, plain runs left out. */
  spans(from: number, to: number): LineSpan[];
}

// Two versions of a file agree almost everywhere, and comparing them a character
// at a time was nine tenths of a keystroke. Whole blocks compare as memory.
const BLOCK = 512;

const sharedHead = (a: string, b: string, most: number): number => {
  let n = 0;
  while (n + BLOCK <= most && a.slice(n, n + BLOCK) === b.slice(n, n + BLOCK)) n += BLOCK;
  while (n < most && a.charCodeAt(n) === b.charCodeAt(n)) n++;
  return n;
};
const sharedTail = (a: string, b: string, most: number): number => {
  const x = a.length;
  const y = b.length;
  let n = 0;
  while (n + BLOCK <= most && a.slice(x - n - BLOCK, x - n) === b.slice(y - n - BLOCK, y - n)) n += BLOCK;
  while (n < most && a.charCodeAt(x - 1 - n) === b.charCodeAt(y - 1 - n)) n++;
  return n;
};

/** `into` with `[from, to)` replaced. In place for an edit, where it is a nudge. */
const splice = <T>(into: T[], from: number, to: number, items: T[]): T[] => {
  // Spread into arguments, which has a limit a whole file goes past.
  if (items.length > 1000) return into.slice(0, from).concat(items, into.slice(to));
  into.splice(from, to - from, ...items);
  return into;
};

/**
 * Keep a text tokenized while it changes.
 *
 * Reading a thousand lines again for every key is what makes an editor lag. A
 * token depends only on the text from where it starts, so after an edit the
 * reading starts a little before it and stops at the first place past it where
 * a new token begins exactly where an old one did: from there on everything is
 * what it was, moved along.
 *
 * One thing reaches further back. A quote nobody closed is read as a plain
 * character *because* nothing after it closes it, so an edit anywhere later can
 * turn it into a string. The first of those is where reading starts, if there
 * is one before the edit.
 *
 * @since 1.14.1
 */
export const createLexer = (lang: string): Lexer => {
  const grammar = _grammars[lang.toLowerCase()];
  let code = '';
  let starts: number[] = [];
  let kinds: TokenKind[] = [];

  /** The last token starting at or before `at`. */
  const indexAt = (at: number): number => {
    let low = 0;
    let high = starts.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if ((starts[mid] as number) <= at) low = mid + 1;
      else high = mid;
    }
    return low - 1;
  };
  /** Whether the token at `from` is an opener that went without its closer. */
  const unclosed = (text: string, from: number, to: number, kind: TokenKind): boolean => {
    if (kind === 'operator') return text.slice(from, to).includes('/*');
    // `""` with a third quote after it is a triple quote that found no end.
    if (kind === 'string') return to - from < 6 && /^\w{0,2}(?:"""|''')/.test(text.slice(from, from + 5));
    return kind === 'plain' && /[^\s\w]/.test(text[from] as string);
  };
  // Where the openers are, so finding the first is not a search of the file.
  let openers: number[] = [];

  return {
    update(next: string): number {
      if (grammar === undefined || next === code) return 0;
      const least = Math.min(code.length, next.length);
      const head = sharedHead(code, next, least);
      const tail = sharedTail(code, next, least - head);

      // Back to the start of the line, which is as far as any rule looks ahead.
      let first = Math.max(0, indexAt(code.lastIndexOf('\n', head - 1)) - 2);
      const opener = openers[0];
      if (opener !== undefined && opener < (starts[first] ?? 0)) first = Math.max(0, indexAt(opener) - 1);
      const moved = next.length - code.length;
      const settled = next.length - tail;

      const newStarts: number[] = [];
      const newKinds: TokenKind[] = [];
      const opened: number[] = [];
      let pos = starts[first] ?? 0;
      let old = first;
      while (pos < next.length) {
        if (pos > settled) {
          while (old < starts.length && (starts[old] as number) + moved < pos) old++;
          if ((starts[old] ?? -1) + moved === pos) break;
        }
        const kind = lexAt(next, pos, grammar);
        newStarts.push(pos);
        newKinds.push(kind);
        if (unclosed(next, pos, lexEnd, kind)) opened.push(pos);
        pos = lexEnd;
      }
      if (pos >= next.length) old = starts.length;
      const kept = starts[old] ?? Number.POSITIVE_INFINITY;
      const begin = starts[first] ?? 0;
      openers = [
        ...openers.filter((at) => at < begin), ...opened,
        ...openers.filter((at) => at >= kept).map((at) => at + moved),
      ];
      if (moved !== 0) for (let i = old; i < starts.length; i++) starts[i] = (starts[i] as number) + moved;
      starts = splice(starts, first, old, newStarts);
      kinds = splice(kinds, first, old, newKinds);
      code = next;
      return newStarts.length;
    },
    spans(from: number, to: number): LineSpan[] {
      const out: LineSpan[] = [];
      for (let i = Math.max(0, indexAt(from)); i < starts.length && (starts[i] as number) < to; i++) {
        const kind = kinds[i] as TokenKind;
        if (kind === 'plain') continue;
        const end = Math.min(to, starts[i + 1] ?? code.length);
        if (end > from) out.push({ kind, from: Math.max(from, starts[i] as number) - from, to: end - from });
      }
      return out;
    },
  };
};

/** The colour a kind of token has, or `undefined` for plain. @since 1.14.1 */
export const tokenColor = (kind: TokenKind, theme: MarkdownTheme = 'dark'): string | undefined => (
  kind === 'plain' ? undefined : _paletteFor(theme)[kind]
);

// ─────────────────────────────────────────────
//  Colorizer
// ─────────────────────────────────────────────

/**
 * Highlight `code` using the grammar for `lang`. Returns a string with
 * ANSI color escapes applied to each token. If `lang` is unsupported,
 * returns the code unchanged.
 *
 * @since 1.4.5
 */
export const highlight = (code: string, lang: string, theme: MarkdownTheme = 'dark'): string => {
  if (!isHighlightSupported(lang)) return code;

  const palette = _paletteFor(theme);
  const tokens = tokenize(code, lang);
  const out: string[] = [];

  for (const tok of tokens) {
    if (tok.kind === 'plain') {
      out.push(tok.text);
      continue;
    }
    const hex = palette[tok.kind as keyof HighlightPalette];
    /* istanbul ignore next — TokenKind ⊆ HighlightPalette keys by construction */
    if (!hex) {
      out.push(tok.text);
      continue;
    }
    // Comments get dim + color; keywords get bold
    if (tok.kind === 'comment') {
      out.push(color.dim(color.hex(hex)(tok.text)));
    } else if (tok.kind === 'keyword') {
      out.push(color.bold(color.hex(hex)(tok.text)));
    } else {
      out.push(color.hex(hex)(tok.text));
    }
  }

  return out.join('');
};

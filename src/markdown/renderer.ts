// ─────────────────────────────────────────────
//  ansimax/markdown — Block → terminal renderer
//
//  v1.4.1 — Split out from index.ts.
//
//  Consumes block tokens from `block-parser.ts` and inline-parses each
//  block's text via `inline-parser.ts`. Dispatches each block type to
//  the appropriate ansimax primitive:
//
//    heading  → gradient (h1) / color.hex (h2-h6) + bold/underline
//    paragraph → parseInline only
//    codeblock → ascii.box OR indented dim
//    list     → indented bullets with parseInline on each item
//    blockquote → │ prefix + dim + parseInline
//    table    → components.table with styled headers/cells
//    hr       → ascii.divider tinted with theme.hr
// ─────────────────────────────────────────────

import { color, gradient } from '../colors/index.js';
import { ascii } from '../ascii/index.js';
import { components } from '../components/index.js';
import { isFiniteNumber, sliceAnsi, splitStyles, stripAnsi, visibleLen, wrapAnsi } from '../utils/helpers.js';
import type { DocumentHeading, MarkdownOptions, InlineOptions, ListItem, FootnoteState } from './types.js';
import { resolveTheme } from './theme.js';
import type { MarkdownPalette } from './types.js';
import { parseBlocks, collectLinkRefs, collectFootnotes } from './block-parser.js';
import { parseInline } from './inline-parser.js';
import { highlight, isHighlightSupported } from './syntax.js';

/** Try to get terminal width; fall back to 80. */
/* istanbul ignore next — process.stdout.columns is environment-dependent
   and never deterministic in test runners */
const _detectWidth = (): number => {
  const w = process.stdout?.columns;
  return isFiniteNumber(w) && w > 10 ? w : 80;
};

/**
 * Render a markdown source string to a terminal-ready string with ANSI
 * styling. Handles headings, paragraphs, code blocks, lists, blockquotes,
 * tables, inline emphasis, links, and horizontal rules.
 *
 * @example
 * ```ts
 * import { markdown } from 'ansimax';
 *
 * const out = markdown.render(`
 * # Welcome
 *
 * This is **bold** with \`inline code\` and [a link](https://example.com).
 *
 * - First item
 * - Second item
 *
 * \`\`\`js
 * const x = 42;
 * \`\`\`
 * `);
 *
 * console.log(out);
 * ```
 *
 * @since 1.4.0
 */
export const render = (source: string, opts: MarkdownOptions = {}): string => (
  renderDocument(source, opts).text
);

/** {@link render}, and which row each heading came out on. @internal */
export const renderDocument = (
  source: string, opts: MarkdownOptions = {},
): { text: string; headings: DocumentHeading[] } => {
  if (typeof source !== 'string' || source.length === 0) return { text: '', headings: [] };

  const {
    width = _detectWidth(),
    theme = 'dark',
    headingGradient,
    boxCodeBlocks = true,
    htmlMode = 'strip',
    inlineCodeBackground = true,
    wrap = false,
  } = opts;

  const safeWidth = isFiniteNumber(width) && width > 4 ? Math.floor(width) : 80;
  // v1.4.11 — resolveTheme also honors runtime-registered themes
  const t = resolveTheme(theme);
  const h1Colors = headingGradient && headingGradient.length >= 2 ? headingGradient : t.h1;

  // v1.4.11 — collect footnote definitions FIRST. Both footnote and
  // link-reference definitions end in `]:`, so stripping footnotes up front
  // keeps the two passes independent.
  const { defs: footnoteDefs, cleaned: withoutFootnotes } = collectFootnotes(source);

  // v1.4.7 — collect reference-link definitions and strip them from the
  // source before block parsing, so `[ref]: url` lines don't render.
  const { refs, cleaned } = collectLinkRefs(withoutFootnotes);

  // Shared numbering state — the inline parser appends to `order` as it
  // meets each `[^label]`, which is what fixes the printed numbers.
  const footnotes: FootnoteState = { defs: footnoteDefs, order: [] };

  const blocks = parseBlocks(cleaned);
  const inlineOpts: InlineOptions = {
    theme, inlineCodeBackground, linkRefs: refs, footnotes,
  };

  const out: string[] = [];
  const headings: { level: number; text: string; at: number }[] = [];
  /** `text` in rows no wider than `room`, each complete by itself. */
  const fold: Fold = (text, room) => (
    wrap ? splitStyles(wrapAnsi(text, Math.max(1, room))).join('\n') : text
  );

  for (const block of blocks) {
    switch (block.type) {
      case 'blank':
        out.push('');
        break;

      case 'hr':
        out.push(color.hex(t.hr)(ascii.divider({ width: safeWidth, char: '─' })));
        break;

      // v1.4.11 — Raw HTML block. A terminal has no HTML engine, so the
      // block is stripped (default), printed verbatim, or dropped.
      case 'html': {
        if (htmlMode === 'hide') break;
        if (htmlMode === 'raw') {
          out.push(color.dim(block.content));
          break;
        }
        // 'strip' — drop tags and comments, keep the readable text.
        const stripped = block.content
          .replace(/<!--[\s\S]*?-->/g, '')   // comments first (may span lines)
          .replace(/<[^>]*>/g, '')            // then tags
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => l.length > 0)
          .join('\n');
        if (stripped.length > 0) out.push(fold(parseInline(stripped, inlineOpts), safeWidth));
        break;
      }

      case 'heading': {
        const inline = parseInline(block.text, inlineOpts);
        headings.push({ level: block.level, text: stripAnsi(inline).trim(), at: out.length });
        if (block.level === 1) {
          // h1: gradient + bold
          out.push(fold(color.bold(gradient(inline, h1Colors)), safeWidth));
        } else if (block.level === 2) {
          // h2: solid color + underline
          out.push(fold(color.bold(color.underline(color.hex(t.h2)(inline))), safeWidth));
        } else {
          // h3-h6: solid color + bold
          const colorKey = (`h${block.level}` as 'h3' | 'h4' | 'h5' | 'h6');
          const hex = t[colorKey];
          out.push(fold(color.bold(color.hex(hex)(inline)), safeWidth));
        }
        break;
      }

      case 'paragraph': {
        out.push(fold(parseInline(block.text, inlineOpts), safeWidth));
        break;
      }

      case 'codeblock': {
        // v1.4.5: apply syntax highlighting if language is supported.
        // Highlighting happens BEFORE ascii.box wraps it, so ANSI escapes
        // for tokens live inside the box border.
        const rawCode = block.code.length > 0 ? block.code : ' ';
        const coloured = block.lang && isHighlightSupported(block.lang)
          ? highlight(rawCode, block.lang, theme)
          : rawCode;
        // Cut, not folded at spaces: where a line of code breaks is part of it.
        const codeText = wrap ? cutRows(coloured, Math.max(1, safeWidth - 4)) : coloured;

        if (boxCodeBlocks) {
          const labeled = block.lang ? ` ${block.lang} ` : null;
          const box = ascii.box(codeText, {
            borderStyle: 'rounded',
            padding: 1,
            title: labeled,
          });
          out.push(color.hex(t.codeBlockBorder)(box));
        } else {
          // Indented variant — no border tinting, but keep highlight colors
          const indented = codeText.split('\n').map((l) => '    ' + l).join('\n');
          // Only dim when NOT highlighted (dim would wash out our token colors)
          out.push(block.lang && isHighlightSupported(block.lang)
            ? indented
            : color.dim(indented));
        }
        break;
      }

      case 'list': {
        // v1.4.3: recursive renderer with depth-based indentation.
        out.push(_renderList(block, inlineOpts, t, 0, wrap ? fold : null, safeWidth));
        break;
      }

      case 'blockquote': {
        const rendered = fold(parseInline(block.text, inlineOpts), safeWidth - 2);
        const quoted = rendered
          .split('\n')
          .map((l) => color.hex(t.blockquote)('│ ') + color.dim(l))
          .join('\n');
        out.push(quoted);
        break;
      }

      case 'table': {
        // Reuse components.table — but apply inline markup to every cell
        const styledHeaders = block.headers.map((h) =>
          color.bold(color.hex(t.tableHeader)(parseInline(h, inlineOpts))),
        );
        const styledRows = block.rows.map((row) =>
          row.map((cell) => parseInline(cell, inlineOpts)),
        );
        const cells = [styledHeaders, ...styledRows];
        const drawn = components.table(cells, { borderStyle: 'rounded', padding: 1 });
        const wide = wrap && drawn.split('\n').some((row) => visibleLen(row) > safeWidth);
        out.push(wide
          ? splitStyles(ascii.table(cells, { borderStyle: 'rounded', padding: 1, maxWidth: safeWidth, wrap: true }).split('\n')).join('\n')
          : drawn);
        break;
      }
    }
  }

  // v1.4.11 — Footnote section. `footnotes.order` was populated by the
  // inline parser in first-reference order, so indices here match the
  // markers printed in the body. Only referenced footnotes are listed;
  // a definition nobody cites is silently dropped (GFM does the same).
  //
  // Note the loop re-reads `order.length` each pass on purpose: rendering a
  // footnote can cite another one, which appends to `order` and gets picked
  // up in a later iteration. This terminates because a label is appended
  // only the first time it is seen, so `order.length <= defs.size`; a cycle
  // (`[^a]: see [^b]` / `[^b]: see [^a]`) resolves both and stops.
  if (footnotes.order.length > 0) {
    while (out.length > 0 && out[out.length - 1] === '') out.pop();
    out.push('');
    out.push(color.hex(t.hr)('─'.repeat(Math.min(safeWidth, 40))));
    for (let i = 0; i < footnotes.order.length; i++) {
      const label = footnotes.order[i] as string;
      const text = footnotes.defs.get(label) ?? '';
      const marker = color.hex(t.link)(`[${i + 1}]`);
      out.push(`${marker} ${fold(parseInline(text, inlineOpts), safeWidth - 4).replace(/\n/g, '\n    ')}`);
    }
  }

  // Collapse trailing blanks, preserve internal structure
  while (out.length > 0 && out[out.length - 1] === '') out.pop();

  // Rows before each heading: those of every piece pushed ahead of it.
  const rows: number[] = [];
  let row = 0;
  for (const piece of out) {
    rows.push(row);
    row += piece.split('\n').length;
  }
  return {
    text: out.join('\n'),
    headings: headings.map(({ level, text, at }) => ({ level, text, row: rows[at] as number })),
  };
};

/** Folds text to a number of columns, or leaves it. */
type Fold = (text: string, room: number) => string;

/** Rows cut at a column, each complete by itself. */
const cutRows = (text: string, room: number): string => splitStyles(text.split('\n')).flatMap((line) => {
  const wide = visibleLen(line);
  if (wide <= room) return [line];
  const pieces: string[] = [];
  for (let at = 0; at < wide;) {
    const piece = sliceAnsi(line, at, at + room);
    pieces.push(piece);
    // A wide character that does not fit is left for the next row.
    at += Math.max(1, visibleLen(piece));
  }
  return pieces;
}).join('\n');

// ─────────────────────────────────────────────
//  v1.4.3 — Recursive nested list renderer
// ─────────────────────────────────────────────

/** Indent unit per nesting depth (2 spaces). */
const _LIST_INDENT = '  ';

/** Bullet rotation per depth: cycles through 4 distinct shapes. */
const BULLETS: readonly [string, string, string, string] = ['•', '◦', '▪', '▫'];

/**
 * Recursively render a list and its sublists with depth-aware indentation
 * and marker rotation. Outer level uses solid markers; deeper levels
 * cycle through alternating characters so visual grouping is clear.
 *
 * @since 1.4.3
 */
const _renderList = (
  block: { ordered: boolean; items: ListItem[] },
  inlineOpts: InlineOptions,
  t: MarkdownPalette,
  depth: number,
  fold: Fold | null,
  width: number,
): string => {
  const indent = _LIST_INDENT.repeat(depth + 1);

  const lines: string[] = [];
  for (let idx = 0; idx < block.items.length; idx++) {
    const item = block.items[idx] as ListItem;
    // BULLETS has length 4 → `depth % 4` ∈ [0,3] → tuple index always valid.
    const bulletIdx = (depth % 4) as 0 | 1 | 2 | 3;

    // v1.4.4: Task-list items get a checkbox instead of a bullet.
    // Rendered with a bright color for [x] to signal completion.
    let marker: string;
    if (item.checked === true) {
      marker = color.hex(t.h4)('[✓]');   // green-ish "done"
    } else if (item.checked === false) {
      marker = color.hex(t.blockquote)('[ ]');   // dim "pending"
    } else if (block.ordered) {
      marker = `${idx + 1}.`;
    } else {
      marker = BULLETS[bulletIdx];
    }

    const rendered = parseInline(item.text, inlineOpts);
    // Non-task items get the theme color on the marker; task items
    // already have their color baked in from above.
    const styledMarker = item.checked === undefined
      ? color.hex(t.h3)(marker)
      : marker;
    // Under the text and not under the marker, which is what makes it an item.
    const hang = indent.length + visibleLen(marker) + 1;
    const text = fold === null ? rendered : fold(rendered, width - hang).replace(/\n/g, `\n${' '.repeat(hang)}`);
    lines.push(`${indent}${styledMarker} ${text}`);

    // Recurse into children if present
    if (item.children && item.children.items.length > 0) {
      lines.push(_renderList(item.children, inlineOpts, t, depth + 1, fold, width));
    }
  }
  return lines.join('\n');
};

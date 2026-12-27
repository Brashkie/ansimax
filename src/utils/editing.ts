/**
 * One line of editable text, and the keys that edit it.
 *
 * This is the core three things needed before this module existed: the text
 * prompts in `prompts`, the multi-line editor in `tui/widgets/textarea`, and
 * now the single-line `Input` widget. Two copies were already one too many —
 * a library whose prompt accepts `Ctrl+W` and whose input widget does not is
 * a library that behaves differently depending on which of its own doors you
 * came through.
 *
 * Deliberately small: a caret, a string, and a key. No rendering, no focus,
 * no validation, no history. Those differ between a prompt and a widget and
 * belong to whichever is asking; what does *not* differ is where the caret
 * lands when you press `End`.
 *
 * Everything is counted in **code points**, not UTF-16 units, so an emoji is
 * one character to the caret rather than two.
 *
 * @module
 * @since 1.14.0
 */

import type { KeyEvent } from '../input/index.js';
import { sgr, FG, STYLE, reset } from './ansi.js';

/** The placeholder's colour: dim enough to read as not-yet-typed. */
const GREY = FG.brightBlack;

/**
 * A line being edited: its text and where the caret sits in it.
 *
 * `caret` is an index between characters — `0` is before the first, and
 * `value.length` counted in code points is after the last. {@link editLine}
 * keeps it in range; a caller that sets it directly should not.
 *
 * @since 1.14.0
 */
export interface LineEditor {
  value: string;
  caret: number;
}

/**
 * Apply one key to a line, in place.
 *
 * Returns `true` only when the key did something — which is what lets a
 * widget bubble the rest instead of eating the application's quit key. A
 * caret already at the start returns `false` for `Backspace` rather than
 * `true` for having done nothing, because a parent that sees `true` stops
 * looking.
 *
 * The keys, and the reason for the ones that are not obvious:
 *
 * - `Backspace`, `Delete`, `Left`, `Right`
 * - `Home` / `Ctrl+A`, `End` / `Ctrl+E` — both spellings, because a terminal
 *   user reaches for the shell's and a GUI user for the other
 * - `Ctrl+U` kills to the start, `Ctrl+K` to the end — as a shell does
 * - `Ctrl+W` kills the word behind the caret: the run of spaces *then* the
 *   run of non-spaces, which is what makes it feel right when the caret sits
 *   after a trailing space
 * - `Space` and any single printable code point insert
 *
 * @since 1.14.0
 */
export const editLine = (ed: LineEditor, key: KeyEvent): boolean => {
  if (ed === null || typeof ed !== 'object') return false;
  if (key === null || typeof key !== 'object') return false;

  const chars = [...ed.value];

  if (key.name === 'backspace') {
    if (ed.caret === 0) return false;
    chars.splice(ed.caret - 1, 1);
    ed.value = chars.join('');
    ed.caret--;
    return true;
  }
  if (key.name === 'delete') {
    if (ed.caret >= chars.length) return false;
    chars.splice(ed.caret, 1);
    ed.value = chars.join('');
    return true;
  }
  if (key.name === 'left') {
    ed.caret = Math.max(0, ed.caret - 1);
    return true;
  }
  if (key.name === 'right') {
    ed.caret = Math.min(chars.length, ed.caret + 1);
    return true;
  }
  if (key.name === 'home' || (key.ctrl && key.name === 'a')) {
    ed.caret = 0;
    return true;
  }
  if (key.name === 'end' || (key.ctrl && key.name === 'e')) {
    ed.caret = chars.length;
    return true;
  }
  if (key.ctrl && key.name === 'u') {
    // Kill to the start of the line, as a shell does.
    ed.value = chars.slice(ed.caret).join('');
    ed.caret = 0;
    return true;
  }
  if (key.ctrl && key.name === 'k') {
    ed.value = chars.slice(0, ed.caret).join('');
    return true;
  }
  if (key.ctrl && key.name === 'w') {
    // Kill the word behind the caret: the run of spaces, then the run of
    // non-spaces, which is what makes it feel right on a trailing space.
    let at = ed.caret;
    while (at > 0 && chars[at - 1] === ' ') at--;
    while (at > 0 && chars[at - 1] !== ' ') at--;
    chars.splice(at, ed.caret - at);
    ed.value = chars.join('');
    ed.caret = at;
    return true;
  }
  if (key.name === 'space') {
    chars.splice(ed.caret, 0, ' ');
    ed.value = chars.join('');
    ed.caret++;
    return true;
  }
  // A printable key is one code point with no modifier that changes it.
  if (!key.ctrl && !key.meta && [...key.name].length === 1 && key.name >= ' ') {
    chars.splice(ed.caret, 0, key.name);
    ed.value = chars.join('');
    ed.caret++;
    return true;
  }
  return false;
};

/**
 * Draw the line with the character under the caret inverted.
 *
 * Called on every keystroke, so it does not build an array of characters to
 * find three substrings. The caret is counted in code points, which is only
 * different from UTF-16 units when something outside the BMP is present — an
 * emoji, an astral-plane symbol. One scan settles which case this is, and
 * both paths then allocate nothing but the pieces that go into the output.
 */
export const renderCaret = (text: string, caret: number, placeholder: string): string => {
  if (text.length === 0 && placeholder.length > 0) {
    return sgr(GREY) + placeholder + reset();
  }

  let astral = false;
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) >= 0xd800) {
      astral = true;
      break;
    }
  }

  let at: number;
  if (astral) {
    // Walk code points up to the caret to find where it sits in UTF-16 terms.
    at = 0;
    for (let cp = 0; cp < caret && at < text.length; cp++) {
      at += (text.codePointAt(at) as number) > 0xffff ? 2 : 1;
    }
  } else {
    // `Math.min` would return NaN for a NaN caret, which `at >= text.length`
    // then reads as false and the slices below turn into nonsense. The ternary
    // clamps it to the end of the line, the same as any caret past the end.
    // biome-ignore lint/complexity/useMathMinMax: Math.min is not equivalent on NaN
    at = caret < text.length ? caret : text.length;
  }

  if (at >= text.length) {
    // The caret is past the end: it shows as an inverted space.
    return `${text}${sgr(STYLE.inverse)} ${reset()}`;
  }
  const next = at + ((text.codePointAt(at) as number) > 0xffff ? 2 : 1);
  return `${text.slice(0, at)}${sgr(STYLE.inverse)}${text.slice(at, next)}`
    + `${reset()}${text.slice(next)}`;
};

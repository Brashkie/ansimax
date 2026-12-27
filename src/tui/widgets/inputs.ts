/**
 * The text-entry family: a button, a single-line field, and a masked field.
 *
 * These are the widgets the gallery was missing, and the reason they were
 * missing is worth stating: the editing logic has existed since 1.10.0, in
 * `prompts`, where it is *blocking* — a prompt owns the terminal, runs its
 * own key loop and resolves a promise. A widget cannot do any of that. It is
 * a node in somebody else's tree, told when it has focus and handed one key
 * at a time.
 *
 * So the move is the same one `TextArea` made: lift the editing half out and
 * leave the session half behind. {@link LineEditor} and {@link editLine} now
 * live in `utils/editing`, and a prompt and a widget share them rather than
 * each having an opinion about where `End` goes.
 *
 * @module
 * @since 1.14.0
 */

import type { KeyEvent } from '../../input/index.js';
import { editLine, renderCaret, type LineEditor } from '../../utils/editing.js';
import { visibleLen } from '../../utils/helpers.js';
import type { NodeGestureEvent, NodeSpec } from '../component.js';
import { reportChange, type Widget, type WidgetOptions, wired } from '../widget.js';
import { exactly, highlight } from './shared.js';

// ── button ───────────────────────────────────────────────────────────────

/**
 * How a button reads. The names are the semantic ones a stylesheet will
 * address — `button.primary`, `button.error` — not colours, because which
 * colour "error" is belongs to the sheet.
 *
 * @since 1.14.0
 */
export type ButtonVariant = 'default' | 'primary' | 'success' | 'warning' | 'error';

/** @since 1.14.0 */
export interface ButtonOptions extends WidgetOptions<number> {
  label: string;
  /** Called on each press. The press count also arrives through `onChange`. */
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
}

/**
 * A button's value is how many times it has been pressed.
 *
 * That reads oddly for a second and then stops: the contract says a widget
 * reports change through `onChange`, and the only thing about a button that
 * changes is that it has been pressed again. Giving it a `void` value would
 * have meant a special case in the contract for one widget, and `onPress` is
 * still there for callers who do not care about the count.
 *
 * @since 1.14.0
 */
export interface Button extends Widget<number> {
  readonly disabled: boolean;
  /**
   * Which semantic variant this is.
   *
   * Reported rather than rendered. Colour belongs to the stylesheet, and the
   * tree does not read styling off a node, so the widget's part is to say
   * what it is and let the application ask the sheet about it. Accepting the
   * option and doing nothing visible with it, which is where this started,
   * is a documented feature that does nothing.
   */
  readonly variant: ButtonVariant;
  /** Press it, as a key or a click would. */
  press(): void;
}

/**
 * A focusable, pressable label.
 *
 * Claims `Space` and `Enter` and nothing else — in particular it does not
 * claim `Enter` when disabled, so a disabled button inside a form does not
 * swallow the form's submit.
 *
 * @since 1.14.0
 */
export const createButton = (options: ButtonOptions): Button => {
  const label = typeof options?.label === 'string' ? options.label : '';
  const disabled = options?.disabled === true;
  const variant: ButtonVariant = options?.variant ?? 'default';

  let presses = 0;

  const press = (): void => {
    if (disabled) return;
    const was = presses;
    presses++;
    if (typeof options?.onPress === 'function') options.onPress();
    reportChange(was, presses, options?.onChange);
  };

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: !disabled,
    height: 1,
    view: (ctx) => {
      const face = `[ ${label} ]`;
      return highlight(exactly(face, ctx.width), ctx.focused && !disabled);
    },
    onClick: () => {
      if (disabled) return false;
      press();
      return true;
    },
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): number {
      return presses;
    },
    get disabled(): boolean {
      return disabled;
    },
    get variant(): ButtonVariant {
      return variant;
    },
    press,
    handleKey(event: KeyEvent): boolean {
      if (disabled || event === null || typeof event !== 'object') return false;
      if (event.ctrl || event.meta) return false;
      if (event.name !== 'space' && event.name !== 'return') return false;
      press();
      return true;
    },
    reset(): void {
      const was = presses;
      presses = 0;
      reportChange(was, presses, options?.onChange);
    },
  });
};

// ── input ────────────────────────────────────────────────────────────────

/** @since 1.14.0 */
export interface InputOptions extends WidgetOptions<string> {
  /** Starting text. The caret lands after it. */
  value?: string;
  /** Shown dimmed while the field is empty. */
  placeholder?: string;
  /** Render every character as a dot. The caret still counts code points. */
  password?: boolean;
  /** Refuse insertions past this many code points. */
  maxLength?: number;
  /** Called on `Enter`. Returning nothing still claims the key. */
  onSubmit?: (value: string) => void;
  disabled?: boolean;
}

/** @since 1.14.0 */
export interface Input extends Widget<string> {
  readonly disabled: boolean;
  /** Where the caret sits, in code points. */
  readonly caret: number;
  /** Replace the text; the caret lands at the end. */
  set(value: string): void;
  /** Move the caret, clamped into the text. */
  moveCaret(to: number): void;
  /**
   * Put text in at the caret, as a paste does. Line breaks become spaces, and
   * text that would pass `maxLength` is refused whole. Returns whether it went in.
   */
  insert(text: string): boolean;
}

/**
 * One line of editable text.
 *
 * The part worth reading is the **horizontal window**. A field narrower than
 * its content has to decide which slice to show, and the naive answer — slice
 * from zero — puts the caret off the right edge the moment you type past the
 * width, which looks exactly like the widget has stopped responding. The
 * window follows the caret and only when it has to: it shifts left when the
 * caret falls behind it and right when the caret reaches its far edge, so
 * typing in the middle of a long value does not scroll the text under you.
 *
 * `password` swaps the characters for dots *before* the caret is drawn, so
 * the caret still lands between the right two dots.
 *
 * `Enter` is claimed only when `onSubmit` is given. A field in a form whose
 * form handles submit should let the key past, and a widget that claims a key
 * it does nothing with is the bug the contract calls out by name.
 *
 * @since 1.14.0
 */
export const createInput = (options: InputOptions = {}): Input => {
  const placeholder = typeof options?.placeholder === 'string' ? options.placeholder : '';
  const password = options?.password === true;
  const disabled = options?.disabled === true;
  const maxLength = Number.isFinite(options?.maxLength)
    ? Math.max(0, Math.trunc(options?.maxLength as number))
    : Number.POSITIVE_INFINITY;

  const initial = typeof options?.value === 'string' ? options.value : '';
  const ed: LineEditor = { value: initial, caret: [...initial].length };

  /** First visible character, in code points. */
  let window = 0;

  const length = (): number => [...ed.value].length;

  // Columns, not characters: `日` moves the caret two cells, and a window
  // measured in characters let a line of them run off the edge.
  const glyphs = (): string[] => {
    const chars = [...ed.value];
    return password ? chars.map(() => '•') : chars;
  };

  const follow = (chars: readonly string[], room: number): void => {
    if (ed.caret < window) window = ed.caret;
    // The caret sits *between* characters, so one at the far edge needs the
    // width of the character under it — or a cell of its own past the end.
    let need = visibleLen(chars[ed.caret] ?? ' ');
    for (let i = ed.caret - 1; i >= window; i--) {
      need += visibleLen(chars[i] as string);
      if (need > room) {
        window = i + 1;
        break;
      }
    }
    // A window left behind by a shortened value would show blank space with
    // text off to the left of it.
    let tail = 1;
    let from = chars.length;
    while (from > 0 && tail + visibleLen(chars[from - 1] as string) <= room) {
      from--;
      tail += visibleLen(chars[from] as string);
    }
    if (window > from) window = from;
  };

  const visible = (chars: readonly string[], room: number): string => {
    let used = 0;
    let end = window;
    while (end < chars.length) {
      used += visibleLen(chars[end] as string);
      if (used > room) break;
      end++;
    }
    return chars.slice(window, end).join('');
  };

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: !disabled,
    height: 1,
    view: (ctx) => {
      const room = Math.max(0, ctx.width);
      if (room === 0) return '';
      const chars = glyphs();
      follow(chars, room);
      if (ed.value === '' && placeholder !== '' && !ctx.focused) {
        return exactly(renderCaret('', 0, placeholder), room);
      }
      const text = visible(chars, room);
      // Only a focused field draws a caret; an unfocused one showing an
      // inverted cell reads as the thing you are typing into.
      const body = ctx.focused && !disabled ? renderCaret(text, ed.caret - window, '') : text;
      return exactly(body, room);
    },
    onPaste: (text) => insert(text),
    onClick: (event: NodeGestureEvent) => {
      if (disabled) return false;
      const chars = glyphs();
      let at = window;
      let column = 0;
      while (at < chars.length) {
        column += visibleLen(chars[at] as string);
        if (column > event.localX) break;
        at++;
      }
      ed.caret = at;
      return true;
    },
  };

  const insert = (text: string): boolean => {
    if (disabled || typeof text !== 'string') return false;
    const clean = [...text.replace(/[\r\n\t]+/g, ' ').replace(/[\x00-\x1f\x7f]/g, '')];
    if (clean.length === 0 || length() + clean.length > maxLength) return false;
    change(() => {
      const chars = [...ed.value];
      chars.splice(ed.caret, 0, ...clean);
      ed.value = chars.join('');
      ed.caret += clean.length;
    });
    return true;
  };

  const change = (run: () => void): boolean => {
    const was = ed.value;
    run();
    return reportChange(was, ed.value, options?.onChange);
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): string {
      return ed.value;
    },
    get caret(): number {
      return ed.caret;
    },
    get disabled(): boolean {
      return disabled;
    },
    set(value: string): void {
      if (disabled) return;
      change(() => {
        ed.value = typeof value === 'string' ? value : '';
        ed.caret = [...ed.value].length;
      });
    },
    moveCaret(to: number): void {
      const at = Number.isFinite(to) ? Math.trunc(to) : 0;
      ed.caret = Math.min(length(), Math.max(0, at));
    },
    insert,
    handleKey(event: KeyEvent): boolean {
      if (disabled || event === null || typeof event !== 'object') return false;

      if (event.name === 'return' && !event.ctrl && !event.meta) {
        if (typeof options?.onSubmit !== 'function') return false;
        options.onSubmit(ed.value);
        return true;
      }

      // An insertion that would pass the limit is refused rather than
      // truncated: silently dropping the tail of a paste is worse than not
      // taking it.
      const inserts = event.name === 'space'
        || (!event.ctrl && !event.meta && [...event.name].length === 1 && event.name >= ' ');
      if (inserts && length() >= maxLength) return true;

      const before = ed.value;
      const acted = editLine(ed, event);
      if (!acted) return false;
      reportChange(before, ed.value, options?.onChange);
      return true;
    },
    reset(): void {
      change(() => {
        ed.value = initial;
        ed.caret = [...initial].length;
        window = 0;
      });
    },
  });
};

// ── masked input ─────────────────────────────────────────────────────────

/**
 * What a mask slot accepts. Anything not one of these is a literal that the
 * field types for you.
 *
 * - `9` — a digit
 * - `A` — a letter
 * - `*` — a letter or a digit
 *
 * @since 1.14.0
 */
const SLOTS: Readonly<Record<string, RegExp>> = {
  '9': /\p{Nd}/u,
  A: /\p{L}/u,
  '*': /[\p{L}\p{Nd}]/u,
};

/** @since 1.14.0 */
export interface MaskedInputOptions extends WidgetOptions<string> {
  /** For example `9999-9999-9999-9999` or `AA-99`. */
  mask: string;
  /** Drawn in the empty slots. One character. */
  prompt?: string;
  onSubmit?: (value: string) => void;
  disabled?: boolean;
}

/** @since 1.14.0 */
export interface MaskedInput extends Widget<string> {
  readonly disabled: boolean;
  /** Just the characters typed, without the mask's literals. */
  readonly raw: string;
  /** True when every slot is filled. */
  readonly complete: boolean;
}

/**
 * A field shaped by a template.
 *
 * The literals in the mask are not typed by the user and cannot be deleted —
 * which is the whole point, and also the thing that makes the caret
 * arithmetic worth being careful about. Two rules settle it:
 *
 * - **Typing skips forward over literals.** After filling the last slot
 *   before a `-`, the caret lands after the `-`, so the next keystroke goes
 *   where the user is looking.
 * - **Backspace skips back over them.** Otherwise deleting across a
 *   separator takes two presses, the first of which appears to do nothing.
 *
 * `value` is the whole field as displayed, literals included, with unfilled
 * slots left out — so a half-typed card number reads `4242-42` rather than
 * `4242-42__-____-____`. `raw` is just what was typed.
 *
 * @since 1.14.0
 */
export const createMaskedInput = (options: MaskedInputOptions): MaskedInput => {
  const mask = typeof options?.mask === 'string' ? options.mask : '';
  const promptChar = typeof options?.prompt === 'string' && options.prompt.length > 0
    ? [...options.prompt][0] as string
    : '_';
  const disabled = options?.disabled === true;

  const cells = [...mask];
  const isSlot = (i: number): boolean => SLOTS[cells[i] ?? ''] !== undefined;
  const slotCount = cells.reduce((n, _, i) => (isSlot(i) ? n + 1 : n), 0);

  /** One entry per mask cell; a literal's entry is the literal itself. */
  let filled: (string | null)[] = cells.map((c, i) => (isSlot(i) ? null : c));
  let at = 0;

  const skipForward = (from: number): number => {
    let i = from;
    while (i < cells.length && !isSlot(i)) i++;
    return i;
  };
  const skipBack = (from: number): number => {
    let i = from - 1;
    while (i >= 0 && !isSlot(i)) i--;
    return i;
  };

  at = skipForward(0);

  const text = (): string => {
    // Up to the last filled slot, then stop — a field does not advertise how
    // much more it wants by drawing the rest of the template into the value.
    let last = -1;
    for (let i = 0; i < cells.length; i++) if (isSlot(i) && filled[i] !== null) last = i;
    if (last < 0) return '';
    return filled.slice(0, last + 1).map((c) => c ?? '').join('');
  };

  const raw = (): string => filled
    .map((c, i) => (isSlot(i) ? c ?? '' : ''))
    .join('');

  const complete = (): boolean => cells.every((_, i) => !isSlot(i) || filled[i] !== null);

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: !disabled,
    height: 1,
    view: (ctx) => {
      const room = Math.max(0, ctx.width);
      if (room === 0) return '';
      const shown = cells
        .map((c, i) => (isSlot(i) ? filled[i] ?? promptChar : c))
        .join('');
      const caret = Math.min(at, cells.length);
      const body = ctx.focused && !disabled ? renderCaret(shown, caret, '') : shown;
      return exactly(body, room);
    },
    // Whatever fits goes in and the rest is skipped, so a number pasted with
    // its separators, or with the wrong ones, lands the same.
    onPaste: (pasted) => {
      if (disabled) return false;
      for (const char of pasted) put(char);
      return true;
    },
  };

  /** Fill the slot at the caret, if the character is one it takes. */
  const put = (char: string): void => {
    if (at >= cells.length || !(SLOTS[cells[at] as string] as RegExp).test(char)) return;
    change(() => {
      filled[at] = char;
      at = skipForward(at + 1);
    });
  };

  const change = (run: () => void): void => {
    const was = text();
    run();
    reportChange(was, text(), options?.onChange);
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): string {
      return text();
    },
    get raw(): string {
      return raw();
    },
    get complete(): boolean {
      return complete();
    },
    get disabled(): boolean {
      return disabled;
    },
    handleKey(event: KeyEvent): boolean {
      if (disabled || event === null || typeof event !== 'object') return false;
      if (slotCount === 0) return false;

      if (event.name === 'return' && !event.ctrl && !event.meta) {
        if (typeof options?.onSubmit !== 'function') return false;
        options.onSubmit(text());
        return true;
      }
      if (event.name === 'left') {
        const back = skipBack(at);
        if (back >= 0) at = back;
        return true;
      }
      if (event.name === 'right') {
        const next = skipForward(at + 1);
        if (next < cells.length) at = next;
        return true;
      }
      if (event.name === 'home') {
        at = skipForward(0);
        return true;
      }
      if (event.name === 'end') {
        at = skipForward(0);
        for (let i = 0; i < cells.length; i++) if (isSlot(i) && filled[i] !== null) {
          at = skipForward(i + 1) < cells.length ? skipForward(i + 1) : i;
        }
        return true;
      }
      if (event.name === 'backspace') {
        const back = skipBack(at);
        if (back < 0) return false;
        change(() => {
          filled[back] = null;
          at = back;
        });
        return true;
      }
      if (event.name === 'delete') {
        if (at >= cells.length || !isSlot(at) || filled[at] === null) return false;
        change(() => {
          filled[at] = null;
        });
        return true;
      }

      const printable = !event.ctrl && !event.meta && [...event.name].length === 1;
      if (!printable) return false;
      put(event.name);
      return true;
    },
    reset(): void {
      change(() => {
        filled = cells.map((c, i) => (isSlot(i) ? null : c));
        at = skipForward(0);
      });
    },
  });
};

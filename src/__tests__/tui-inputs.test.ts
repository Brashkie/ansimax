/**
 * The text-entry widgets, driven the way a tree drives them: one key at a
 * time, with the rendered line read back.
 *
 * Nothing here asserts on internals the widget could change — every check
 * goes through `handleKey`, `value` and what `view` draws, which is all an
 * application can see.
 */

import { createButton, createInput, createMaskedInput } from '../tui/widgets/inputs.js';
import { editLine } from '../utils/editing.js';
import type { KeyEvent } from '../input/index.js';
import type { ViewContext } from '../tui/component.js';

const key = (name: string, mods: Partial<KeyEvent> = {}): KeyEvent => ({
  name,
  ctrl: false,
  meta: false,
  shift: false,
  sequence: name,
  ...mods,
} as KeyEvent);

const ctx = (width: number, focused = true): ViewContext => ({ width, height: 1, focused });

/** What the user sees, with the escape sequences stripped. */
const plain = (text: string | string[]): string => {
  const one = Array.isArray(text) ? text.join('') : text;
  return one.replace(/\x1b\[[0-9;]*m/g, '');
};

const draw = (
  spec: { view?: (c: ViewContext) => string | string[] },
  width: number,
  focused = true,
): string => plain((spec.view as (c: ViewContext) => string)(ctx(width, focused)));

/** Where the inverted cell sits, in visible characters, or -1. */
const caretAt = (rendered: string): number => {
  const at = rendered.indexOf('\x1b[7m');
  if (at < 0) return -1;
  return plain(rendered.slice(0, at)).length;
};

const type = (w: { handleKey(e: KeyEvent): boolean }, text: string): void => {
  for (const ch of text) w.handleKey(key(ch === ' ' ? 'space' : ch));
};

describe('createButton', () => {
  it('counts presses and reports each one once', () => {
    const seen: number[] = [];
    const pressed: number[] = [];
    const button = createButton({
      label: 'Save',
      onChange: (v) => seen.push(v),
      onPress: () => pressed.push(1),
    });

    expect(button.value).toBe(0);
    expect(button.handleKey(key('space'))).toBe(true);
    expect(button.handleKey(key('return'))).toBe(true);
    expect(button.value).toBe(2);
    expect(seen).toEqual([1, 2]);
    expect(pressed).toHaveLength(2);
  });

  it('claims only space and enter, so the quit key still bubbles', () => {
    const button = createButton({ label: 'Save' });
    expect(button.handleKey(key('q'))).toBe(false);
    expect(button.handleKey(key('escape'))).toBe(false);
    expect(button.handleKey(key('c', { ctrl: true }))).toBe(false);
    // Ctrl+Space is not a press: the modifier changes the key.
    expect(button.handleKey(key('space', { ctrl: true }))).toBe(false);
  });

  it('when disabled it claims nothing and cannot be pressed', () => {
    const button = createButton({ label: 'Save', disabled: true });
    expect(button.handleKey(key('return'))).toBe(false);
    expect(button.spec.focusable).toBe(false);
    button.press();
    expect(button.value).toBe(0);
  });

  it('reports its variant rather than drawing it', () => {
    expect(createButton({ label: 'x' }).variant).toBe('default');
    expect(createButton({ label: 'x', variant: 'error' }).variant).toBe('error');
  });

  it('fills its width and inverts only when focused', () => {
    const button = createButton({ label: 'Ok' });
    expect(draw(button.spec, 10, false)).toBe('[ Ok ]    ');
    expect(draw(button.spec, 10, false)).toHaveLength(10);
    expect((button.spec.view as (c: ViewContext) => string)(ctx(10, false))).not.toContain('\x1b[7m');
    expect((button.spec.view as (c: ViewContext) => string)(ctx(10, true))).toContain('\x1b[7m');
  });
});

describe('createInput', () => {
  it('edits through the shared line editor', () => {
    const input = createInput();
    type(input, 'hola mundo');
    expect(input.value).toBe('hola mundo');

    input.handleKey(key('home'));
    expect(input.caret).toBe(0);
    input.handleKey(key('end'));
    expect(input.caret).toBe(10);

    // Ctrl+W kills the word behind the caret, as a shell does.
    expect(input.handleKey(key('w', { ctrl: true }))).toBe(true);
    expect(input.value).toBe('hola ');
  });

  it('reports a change once, and not for a caret move', () => {
    const seen: string[] = [];
    const input = createInput({ onChange: (v) => seen.push(v) });
    type(input, 'ab');
    input.handleKey(key('left'));
    input.handleKey(key('home'));
    expect(seen).toEqual(['a', 'ab']);
  });

  it('refuses an insertion past maxLength instead of truncating it', () => {
    const input = createInput({ maxLength: 3 });
    type(input, 'abcdef');
    expect(input.value).toBe('abc');
    // The key is still claimed: the field is full, not uninterested.
    expect(input.handleKey(key('g'))).toBe(true);
    expect(input.value).toBe('abc');
    // Deleting makes room again.
    input.handleKey(key('backspace'));
    expect(input.handleKey(key('g'))).toBe(true);
    expect(input.value).toBe('abg');
  });

  it('claims Enter only when there is a submit handler to claim it for', () => {
    const bare = createInput();
    expect(bare.handleKey(key('return'))).toBe(false);

    const submitted: string[] = [];
    const form = createInput({ value: 'x', onSubmit: (v) => submitted.push(v) });
    expect(form.handleKey(key('return'))).toBe(true);
    expect(submitted).toEqual(['x']);
  });

  it('keeps the caret inside a window narrower than the text', () => {
    const input = createInput();
    type(input, 'abcdefghij');
    // Ten characters into six cells: the window has to have moved.
    const shown = draw(input.spec, 6);
    expect(shown).toHaveLength(6);
    expect(shown.trimEnd()).toBe('fghij');

    // The caret is drawn, and inside the box rather than off its edge.
    const raw = (input.spec.view as (c: ViewContext) => string)(ctx(6, true));
    expect(caretAt(raw)).toBeGreaterThanOrEqual(0);
    expect(caretAt(raw)).toBeLessThan(6);
  });

  it('does not scroll the text while the caret is in the middle', () => {
    const input = createInput({ value: 'abcdefghij' });
    draw(input.spec, 6);
    for (let i = 0; i < 4; i++) input.handleKey(key('left'));
    const shown = draw(input.spec, 6);
    // The caret moved left but is still inside the window, so the window
    // stayed where it was.
    expect(shown.trimEnd()).toBe('fghij');
  });

  it('shifts the window back when the caret overtakes it', () => {
    const input = createInput({ value: 'abcdefghij' });
    draw(input.spec, 6);
    input.handleKey(key('home'));
    expect(draw(input.spec, 6).trimEnd()).toBe('abcdef');
  });

  it('does not strand the window past a shortened value', () => {
    const input = createInput({ value: 'abcdefghij' });
    draw(input.spec, 4);
    input.set('ab');
    expect(draw(input.spec, 4).trimEnd()).toBe('ab');
  });

  it('hides a password but keeps the caret between the right two dots', () => {
    const input = createInput({ password: true });
    type(input, 'secret');
    input.handleKey(key('left'));
    input.handleKey(key('left'));
    const shown = draw(input.spec, 10);
    expect(shown.startsWith('••••••')).toBe(true);
    expect(shown).not.toContain('s');
    const raw = (input.spec.view as (c: ViewContext) => string)(ctx(10, true));
    expect(caretAt(raw)).toBe(4);
  });

  it('shows the placeholder only while empty and unfocused', () => {
    const input = createInput({ placeholder: 'name' });
    expect(draw(input.spec, 10, false).trimEnd()).toBe('name');
    expect(draw(input.spec, 10, true).trimEnd()).not.toBe('name');
    type(input, 'a');
    expect(draw(input.spec, 10, false).trimEnd()).toBe('a');
  });

  it('counts astral characters as one', () => {
    const input = createInput();
    type(input, '🎉');
    expect(input.value).toBe('🎉');
    expect(input.caret).toBe(1);
    input.handleKey(key('backspace'));
    expect(input.value).toBe('');
  });

  it('resets to what it was created with', () => {
    const input = createInput({ value: 'start' });
    type(input, '!');
    input.reset();
    expect(input.value).toBe('start');
    expect(input.caret).toBe(5);
  });

  it('when disabled it claims nothing and cannot be set', () => {
    const input = createInput({ value: 'x', disabled: true });
    expect(input.handleKey(key('a'))).toBe(false);
    input.set('y');
    expect(input.value).toBe('x');
    expect(input.spec.focusable).toBe(false);
  });

  it('draws nothing in no room rather than throwing', () => {
    const input = createInput({ value: 'abc' });
    expect(draw(input.spec, 0)).toBe('');
  });
});

describe('createMaskedInput', () => {
  const card = (): ReturnType<typeof createMaskedInput> =>
    createMaskedInput({ mask: '9999-9999' });

  it('types forward over the literals', () => {
    const field = card();
    type(field, '1234');
    // The caret has already crossed the dash, so the next digit lands after it.
    type(field, '5');
    expect(field.value).toBe('1234-5');
    expect(field.raw).toBe('12345');
  });

  it('refuses a character the slot does not accept, and claims the key', () => {
    const field = card();
    expect(field.handleKey(key('a'))).toBe(true);
    expect(field.value).toBe('');
    expect(field.handleKey(key('7'))).toBe(true);
    expect(field.value).toBe('7');
  });

  it('never lets the user type or delete a literal', () => {
    const field = card();
    type(field, '1234');
    // A dash is not accepted even where the mask has one.
    expect(field.handleKey(key('-'))).toBe(true);
    expect(field.raw).toBe('1234');
  });

  it('backspaces across a literal in one press', () => {
    const field = card();
    type(field, '12345');
    expect(field.value).toBe('1234-5');
    field.handleKey(key('backspace'));
    expect(field.value).toBe('1234');
    // The next press takes the 4, not the dash.
    field.handleKey(key('backspace'));
    expect(field.value).toBe('123');
  });

  it('stops the value at the last filled slot', () => {
    const field = card();
    type(field, '12');
    expect(field.value).toBe('12');
    expect(field.complete).toBe(false);
    type(field, '345678');
    expect(field.value).toBe('1234-5678');
    expect(field.complete).toBe(true);
  });

  it('draws the prompt character in the empty slots', () => {
    const field = createMaskedInput({ mask: 'AA-99', prompt: '_' });
    expect(draw(field.spec, 10, false).trimEnd()).toBe('__-__');
    type(field, 'ab');
    expect(draw(field.spec, 10, false).trimEnd()).toBe('ab-__');
  });

  it('accepts letters only where the mask says A', () => {
    const field = createMaskedInput({ mask: 'A9' });
    field.handleKey(key('1'));
    expect(field.raw).toBe('');
    field.handleKey(key('x'));
    field.handleKey(key('y'));
    expect(field.raw).toBe('x');
    field.handleKey(key('7'));
    expect(field.value).toBe('x7');
  });

  it('reports a change once per filled slot', () => {
    const seen: string[] = [];
    const field = createMaskedInput({ mask: '99', onChange: (v) => seen.push(v) });
    type(field, '1');
    field.handleKey(key('a'));
    type(field, '2');
    expect(seen).toEqual(['1', '12']);
  });

  it('resets every slot', () => {
    const field = card();
    type(field, '12345678');
    field.reset();
    expect(field.value).toBe('');
    expect(field.raw).toBe('');
    expect(field.complete).toBe(false);
  });

  it('a mask with no slots claims nothing', () => {
    const field = createMaskedInput({ mask: '----' });
    expect(field.handleKey(key('1'))).toBe(false);
    expect(field.complete).toBe(true);
  });
});

describe('the corners of the three', () => {
  it('a button resets its count, and says whether it is disabled', () => {
    const button = createButton({ label: 'x' });
    button.press();
    button.reset();
    expect([button.value, button.disabled]).toEqual([0, false]);
    expect(button.spec.onClick?.({} as never)).toBe(true);
    expect(createButton({ label: 'x', disabled: true }).spec.onClick?.({} as never)).toBe(false);
  });

  it('a field moves its caret only where there is text', () => {
    const field = createInput({ value: 'abc' });
    field.moveCaret(-4);
    expect(field.caret).toBe(0);
    field.moveCaret(Number.NaN);
    expect(field.caret).toBe(0);
    field.moveCaret(99);
    expect([field.caret, field.disabled]).toEqual([3, false]);
    expect(field.handleKey(key('escape'))).toBe(false);
    expect(field.handleKey(key('delete'))).toBe(false);
  });

  it('a mask moves between slots and fills them again', () => {
    const seen: string[] = [];
    const card = createMaskedInput({ mask: '(99) 9', onSubmit: (v) => seen.push(v) });
    type(card, '123');
    expect([card.value, card.raw, card.complete, card.disabled]).toEqual(['(12) 3', '123', true, false]);
    expect(card.handleKey(key('4'))).toBe(true);
    card.handleKey(key('home'));
    expect(card.handleKey(key('delete'))).toBe(true);
    expect(card.handleKey(key('delete'))).toBe(false);
    card.handleKey(key('right'));
    card.handleKey(key('9'));
    card.handleKey(key('end'));
    card.handleKey(key('right'));
    card.handleKey(key('left'));
    card.handleKey(key('left'));
    card.handleKey(key('left'));
    card.handleKey(key('7'));
    expect(card.raw).toBe('793');
    expect(card.handleKey(key('return'))).toBe(true);
    expect(seen).toEqual(['(79) 3']);
    expect(createMaskedInput({ mask: '9' }).handleKey(key('return'))).toBe(false);
    expect(card.handleKey(key('f5'))).toBe(false);
    card.handleKey(key('home'));
    expect(card.handleKey(key('backspace'))).toBe(false);
    const short = createMaskedInput({ mask: '99' });
    type(short, '1');
    short.handleKey(key('end'));
    type(short, '2');
    expect(short.value).toBe('12');
    expect(draw(short.spec, 0)).toBe('');
    expect(createMaskedInput({ mask: '9', disabled: true }).handleKey(key('1'))).toBe(false);
  });

  it('the line editor refuses what is not a line or a key', () => {
    expect(editLine(null as never, key('a'))).toBe(false);
    expect(editLine({ value: '', caret: 0 }, null as never)).toBe(false);
  });
});

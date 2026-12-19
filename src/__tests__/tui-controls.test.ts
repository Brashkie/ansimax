import type { KeyEvent } from '../input/index.js';
import type { NodeGestureEvent } from '../tui/component.js';
import { createForm, validators } from '../tui/form.js';
import {
  createCheckbox, createRadioGroup, createSlider, createSwitch,
} from '../tui/widgets/controls.js';

const key = (name: string, extra: Partial<KeyEvent> = {}): KeyEvent =>
  ({ name, ctrl: false, meta: false, shift: false, sequence: '', ...extra });

const click = (x: number, y: number): NodeGestureEvent =>
  ({ localX: x, localY: y, count: 1 } as unknown as NodeGestureEvent);

const draw = (
  widget: { spec: { view?: (ctx: { focused: boolean; width: number; height: number }) => unknown } },
  width = 24,
  focused = false,
): string[] => {
  const out = widget.spec.view?.({ focused, width, height: 1 });
  return String(out).split('\n');
};

const plain = (text: string): string => text.replace(/\x1b\[[0-9;]*m/g, '');

describe('createCheckbox (v1.13.0)', () => {
  it('draws into the width it is given', () => {
    // The point of the phase: a control reads its box instead of being handed
    // a number by the caller.
    expect(plain(draw(createCheckbox({ label: 'Agree' }), 12)[0] as string)).toBe('[ ] Agree   ');
    expect(plain(draw(createCheckbox({ label: 'Agree', checked: true }), 12)[0] as string))
      .toBe('[x] Agree   ');
  });

  it('truncates a label that does not fit rather than wrapping it', () => {
    // A two-row checkbox breaks the row of fields it sits in.
    const rows = draw(createCheckbox({ label: 'a very long label indeed' }), 12);
    expect(rows).toHaveLength(1);
    expect(plain(rows[0] as string)).toHaveLength(12);
  });

  it('toggles on space and enter', () => {
    const box = createCheckbox({ label: 'x' });
    expect(box.handleKey(key('space'))).toBe(true);
    expect(box.value).toBe(true);
    expect(box.handleKey(key('return'))).toBe(true);
    expect(box.value).toBe(false);
  });

  it('ignores a key it does not use', () => {
    const box = createCheckbox({ label: 'x' });
    expect(box.handleKey(key('a'))).toBe(false);
    expect(box.handleKey(key('space', { ctrl: true }))).toBe(false);
    expect(box.handleKey(null as unknown as KeyEvent)).toBe(false);
  });

  it('toggles on a click anywhere on the row', () => {
    // Hitting a one-cell target with a mouse is a game, not an interface.
    const box = createCheckbox({ label: 'x' });
    expect(box.spec.onClick?.(click(14, 0))).toBe(true);
    expect(box.value).toBe(true);
  });

  it('reports a change once', () => {
    const seen: boolean[] = [];
    const box = createCheckbox({ label: 'x', onChange: (v) => seen.push(v) });
    box.set(true);
    box.set(true);
    box.toggle();
    expect(seen).toEqual([true, false]);
  });

  it('refuses everything while disabled', () => {
    const box = createCheckbox({ label: 'x', disabled: true, checked: false });
    expect(box.spec.focusable).toBe(false);
    expect(box.handleKey(key('space'))).toBe(false);
    expect(box.spec.onClick?.(click(0, 0))).toBe(false);
    box.toggle();
    expect(box.value).toBe(false);
  });

  it('takes custom marks and an id', () => {
    const box = createCheckbox({ id: 'c', label: 'x', marks: { on: '*', off: '-' } });
    expect(box.spec.id).toBe('c');
    expect(plain(draw(box, 8)[0] as string)).toBe('[-] x   ');
    box.toggle();
    expect(plain(draw(box, 8)[0] as string)).toBe('[*] x   ');
  });

  it('goes back to how it started', () => {
    const box = createCheckbox({ label: 'x', checked: true });
    box.set(false);
    box.reset();
    expect(box.value).toBe(true);
  });

  it('survives a missing label', () => {
    const box = createCheckbox({ label: undefined as unknown as string });
    expect(plain(draw(box, 5)[0] as string)).toBe('[ ]  ');
    // Never wider than the box it was given, even when the box cannot hold the
    // mark: the rectangle in the node tree and the row have to agree.
    expect(plain(draw(box, 2)[0] as string)).toHaveLength(2);
  });
});

describe('createSwitch (v1.13.0)', () => {
  it('puts the state at the right edge so a column lines up', () => {
    expect(plain(draw(createSwitch({ label: 'Dark mode' }), 20)[0] as string))
      .toBe('Dark mode      [off]');
    expect(plain(draw(createSwitch({ label: 'Dark mode', on: true }), 20)[0] as string))
      .toBe('Dark mode      [on ]');
  });

  it('pads both state names to the same width', () => {
    const s = createSwitch({ label: 'x', labels: { on: 'yes', off: 'n' } });
    expect(plain(draw(s, 12)[0] as string)).toBe('x      [n  ]');
    s.toggle();
    expect(plain(draw(s, 12)[0] as string)).toBe('x      [yes]');
  });

  it('sets rather than toggles on left and right', () => {
    // Holding one of them should not flicker.
    const s = createSwitch({ label: 'x', on: true });
    expect(s.handleKey(key('right'))).toBe(true);
    expect(s.value).toBe(true);
    expect(s.handleKey(key('left'))).toBe(true);
    expect(s.value).toBe(false);
    expect(s.handleKey(key('left'))).toBe(true);
    expect(s.value).toBe(false);
  });

  it('toggles on space and enter', () => {
    const s = createSwitch({ label: 'x' });
    s.handleKey(key('space'));
    expect(s.value).toBe(true);
    s.handleKey(key('return'));
    expect(s.value).toBe(false);
    expect(s.handleKey(key('q'))).toBe(false);
  });

  it('clicks, reports, resets and disables like the rest', () => {
    const seen: boolean[] = [];
    const s = createSwitch({ id: 's', label: 'x', onChange: (v) => seen.push(v) });
    expect(s.spec.id).toBe('s');
    expect(s.spec.onClick?.(click(2, 0))).toBe(true);
    expect(seen).toEqual([true]);
    s.reset();
    expect(s.value).toBe(false);

    const off = createSwitch({ label: 'x', disabled: true });
    expect(off.handleKey(key('space'))).toBe(false);
    expect(off.spec.onClick?.(click(0, 0))).toBe(false);
    off.set(true);
    expect(off.value).toBe(false);
    expect(off.disabled).toBe(true);
  });
});

describe('createRadioGroup (v1.13.0)', () => {
  const three = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
    { value: 'c', label: 'Gamma' },
  ];

  it('is one focus stop with its own cursor', () => {
    // Tab leaves the group, the arrows move inside it. One stop per option
    // makes a form with three groups a dozen keystrokes instead of a few.
    const group = createRadioGroup({ options: three });
    expect(group.spec.focusable).toBe(true);
    expect(group.spec.height).toBe(3);
  });

  it('selects as the cursor moves, because a group always has an answer', () => {
    const group = createRadioGroup({ options: three });
    expect(group.value).toBe('a');
    group.handleKey(key('down'));
    expect(group.value).toBe('b');
    expect(group.cursor).toBe(1);
    group.handleKey(key('up'));
    expect(group.value).toBe('a');
  });

  it('wraps at both ends', () => {
    const group = createRadioGroup({ options: three });
    group.handleKey(key('up'));
    expect(group.value).toBe('c');
    group.handleKey(key('down'));
    expect(group.value).toBe('a');
  });

  it('steps over a disabled option', () => {
    const group = createRadioGroup({
      options: [three[0], { value: 'b', label: 'Beta', disabled: true }, three[2]] as never,
    });
    group.handleKey(key('down'));
    expect(group.value).toBe('c');
  });

  it('starts on the first option that can be chosen', () => {
    const group = createRadioGroup({
      options: [{ value: 'a', label: 'A', disabled: true }, { value: 'b', label: 'B' }],
    });
    expect(group.value).toBe('b');
  });

  it('takes a starting value, and ignores one it cannot use', () => {
    expect(createRadioGroup({ options: three, value: 'c' }).value).toBe('c');
    expect(createRadioGroup({ options: three, value: 'nope' }).value).toBe('a');
    expect(createRadioGroup({
      options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B', disabled: true }],
      value: 'b',
    }).value).toBe('a');
  });

  it('moves with home and end', () => {
    const group = createRadioGroup({ options: three });
    group.handleKey(key('end'));
    expect(group.value).toBe('c');
    group.handleKey(key('home'));
    expect(group.value).toBe('a');
  });

  it('selects the row that was clicked', () => {
    const group = createRadioGroup({ options: three });
    expect(group.spec.onClick?.(click(3, 2))).toBe(true);
    expect(group.value).toBe('c');
    expect(group.spec.onClick?.(click(3, 9))).toBe(false);
  });

  it('draws a dot on the selected row', () => {
    const group = createRadioGroup({ options: three, value: 'b' });
    expect(group.render(12).map(plain)).toEqual([
      '( ) Alpha   ',
      '(•) Beta    ',
      '( ) Gamma   ',
    ]);
  });

  it('marks the cursor when focused', () => {
    const group = createRadioGroup({ options: three });
    const [first] = group.render(10, true);
    expect(first).toContain('\x1b[7m');
  });

  it('handles an empty or malformed list', () => {
    const empty = createRadioGroup({ options: [] });
    expect(empty.value).toBeNull();
    expect(empty.handleKey(key('down'))).toBe(false);
    expect(empty.render(5)).toEqual([]);
    expect(empty.spec.height).toBe(1);

    const junk = createRadioGroup({ options: [null, { label: 'no value' }] as never });
    expect(junk.value).toBeNull();
  });

  it('sets by value and refuses an unknown one', () => {
    const group = createRadioGroup({ options: three });
    expect(group.set('c')).toBe(true);
    expect(group.set('nope')).toBe(false);
    expect(group.value).toBe('c');
  });

  it('reports, resets and disables', () => {
    const seen: (string | null)[] = [];
    const group = createRadioGroup({ options: three, onChange: (v) => seen.push(v) });
    group.set('b');
    group.set('b');
    expect(seen).toEqual(['b']);
    group.reset();
    expect(group.value).toBe('a');

    const off = createRadioGroup({ options: three, disabled: true });
    expect(off.spec.focusable).toBe(false);
    expect(off.handleKey(key('down'))).toBe(false);
    expect(off.spec.onClick?.(click(0, 1))).toBe(false);
    expect(off.set('b')).toBe(false);
    expect(off.disabled).toBe(true);
  });

  it('falls back to the value when an option has no label', () => {
    const group = createRadioGroup({ options: [{ value: 'raw' }] as never });
    expect(plain(group.render(10)[0] as string)).toBe('(•) raw   ');
  });
});

describe('createSlider (v1.13.0)', () => {
  it('quantizes to the step', () => {
    const s = createSlider({ min: 0, max: 100, step: 7 });
    s.set(50);
    expect(s.value).toBe(49);
  });

  it('reaches both ends whatever the step lands on', () => {
    // 0 to 100 in sevens ends at 98; an End that stops there is a slider that
    // cannot be turned all the way up.
    const s = createSlider({ min: 0, max: 100, step: 7 });
    s.handleKey(key('end'));
    expect(s.value).toBe(100);
    s.handleKey(key('home'));
    expect(s.value).toBe(0);
  });

  it('moves by a step and by a page', () => {
    const s = createSlider({ min: 0, max: 100, step: 2, pageStep: 20, value: 50 });
    s.handleKey(key('right'));
    expect(s.value).toBe(52);
    s.handleKey(key('left'));
    expect(s.value).toBe(50);
    s.handleKey(key('up'));
    expect(s.value).toBe(52);
    s.handleKey(key('down'));
    expect(s.value).toBe(50);
    s.handleKey(key('pageup'));
    expect(s.value).toBe(70);
    s.handleKey(key('pagedown'));
    expect(s.value).toBe(50);
    expect(s.handleKey(key('q'))).toBe(false);
  });

  it('clamps to its range', () => {
    const s = createSlider({ min: 5, max: 9, value: 100 });
    expect(s.value).toBe(9);
    s.set(-100);
    expect(s.value).toBe(5);
    expect(s.min).toBe(5);
    expect(s.max).toBe(9);
  });

  it('draws a track that fills the width', () => {
    const s = createSlider({ min: 0, max: 10, value: 5, label: 'Vol' });
    const [row] = draw(s, 20);
    expect(plain(row as string)).toHaveLength(20);
    expect(plain(row as string).startsWith('Vol ')).toBe(true);
    expect(plain(row as string).endsWith(' 5')).toBe(true);
    expect(plain(row as string)).toContain('●');
  });

  it('puts the thumb at the end when the value is at the end', () => {
    const s = createSlider({ min: 0, max: 10, value: 10, showValue: false });
    expect(plain(draw(s, 6)[0] as string)).toBe('━━━━━●');
    s.set(0);
    expect(plain(draw(s, 6)[0] as string)).toBe('●─────');
  });

  it('formats the value and can hide it', () => {
    const pct = createSlider({ min: 0, max: 1, step: 0.5, value: 0.5, format: (v) => `${v * 100}%` });
    expect(plain(draw(pct, 14)[0] as string).endsWith(' 50%')).toBe(true);
    const bare = createSlider({ min: 0, max: 10, value: 5, showValue: false });
    expect(plain(draw(bare, 6)[0] as string)).toHaveLength(6);
  });

  it('degrades to a label when there is no room for a track', () => {
    const s = createSlider({ min: 0, max: 10, value: 5, label: 'Volume' });
    const [row] = draw(s, 6);
    expect(plain(row as string)).toHaveLength(6);
  });

  it('survives a range of nothing', () => {
    const s = createSlider({ min: 5, max: 5, value: 5, showValue: false });
    expect(s.value).toBe(5);
    expect(plain(draw(s, 4)[0] as string)).toBe('━━━●');
  });

  it('sets the value from a click on the track', () => {
    const s = createSlider({ min: 0, max: 10, label: 'V', showValue: false });
    draw(s, 12); // the view runs before any click, which is where the width comes from
    expect(s.spec.onClick?.(click(11, 0))).toBe(true);
    expect(s.value).toBe(10);
    s.spec.onClick?.(click(2, 0));
    expect(s.value).toBe(0);
    expect(s.spec.onClick?.(click(0, 0))).toBe(false);
  });

  it('ignores a click before it has ever been drawn', () => {
    const s = createSlider({ min: 0, max: 10 });
    expect(s.spec.onClick?.(click(3, 0))).toBe(false);
  });

  it('nudges, reports, resets and disables', () => {
    const seen: number[] = [];
    const s = createSlider({ id: 'v', min: 0, max: 10, value: 5, onChange: (v) => seen.push(v) });
    expect(s.spec.id).toBe('v');
    s.nudge(2);
    s.nudge(0);
    expect(seen).toEqual([7]);
    s.nudge(Number.NaN);
    expect(s.value).toBe(7);
    s.reset();
    expect(s.value).toBe(5);

    const off = createSlider({ min: 0, max: 10, value: 5, disabled: true });
    expect(off.spec.focusable).toBe(false);
    expect(off.handleKey(key('right'))).toBe(false);
    expect(off.spec.onClick?.(click(2, 0))).toBe(false);
    off.set(9);
    expect(off.value).toBe(5);
    expect(off.disabled).toBe(true);
  });

  it('takes its defaults', () => {
    const s = createSlider();
    expect(s.min).toBe(0);
    expect(s.max).toBe(100);
    expect(s.value).toBe(0);
  });

  it('refuses a backwards range and a zero step', () => {
    expect(createSlider({ min: 10, max: 2 }).max).toBe(10);
    const s = createSlider({ min: 0, max: 10, step: 0, value: 3 });
    expect(s.value).toBe(3);
  });

  it('takes custom marks', () => {
    const s = createSlider({
      min: 0, max: 10, value: 5, showValue: false,
      marks: { track: '.', thumb: 'O', fill: '=' },
    });
    expect(plain(draw(s, 5)[0] as string)).toBe('==O..');
  });
});

describe('createForm (v1.13.0)', () => {
  const build = (): { form: ReturnType<typeof createForm>; agree: ReturnType<typeof createCheckbox>; vol: ReturnType<typeof createSlider> } => {
    const agree = createCheckbox({ label: 'Agree' });
    const vol = createSlider({ min: 0, max: 20, value: 5 });
    const form = createForm({
      fields: [
        { name: 'agree', widget: agree, validate: (v) => (v ? null : 'You must agree') },
        { name: 'vol', widget: vol, validate: validators.range(0, 10, 'At most 10') },
      ],
    });
    return { form, agree, vol };
  };

  it('collects every value under its name', () => {
    const { form } = build();
    expect(form.values()).toEqual({ agree: false, vol: 5 });
  });

  it('has no errors until something validated', () => {
    const { form } = build();
    expect(form.errors()).toEqual({});
    expect(form.valid).toBe(false);
  });

  it('reports which field to send focus to', () => {
    const { form } = build();
    expect(form.validate()).toBe(false);
    expect(form.firstInvalid()).toBe('agree');
    expect(form.errorOf('agree')).toBe('You must agree');
    expect(form.errorOf('vol')).toBeNull();
  });

  it('names the first invalid field in field order, not in error order', () => {
    const a = createCheckbox({ label: 'a' });
    const b = createCheckbox({ label: 'b' });
    const form = createForm({
      fields: [
        { name: 'first', widget: a, validate: () => 'no' },
        { name: 'second', widget: b, validate: () => 'no' },
      ],
    });
    form.validate();
    expect(form.firstInvalid()).toBe('first');
  });

  it('passes once the fields are right', () => {
    const { form, agree, vol } = build();
    agree.set(true);
    vol.set(9);
    expect(form.validate()).toBe(true);
    expect(form.valid).toBe(true);
    expect(form.errors()).toEqual({});
    expect(form.firstInvalid()).toBeNull();
  });

  it('submits only when it passed', () => {
    const submitted: Record<string, unknown>[] = [];
    const refused: Record<string, string>[] = [];
    const agree = createCheckbox({ label: 'a' });
    const form = createForm({
      fields: [{ name: 'agree', widget: agree, validate: (v) => (v ? null : 'nope') }],
      onSubmit: (v) => submitted.push(v),
      onInvalid: (e) => refused.push(e),
    });
    expect(form.submit()).toBe(false);
    expect(submitted).toEqual([]);
    expect(refused).toEqual([{ agree: 'nope' }]);
    agree.set(true);
    expect(form.submit()).toBe(true);
    expect(submitted).toEqual([{ agree: true }]);
  });

  it('runs a field through every validator, first complaint winning', () => {
    const vol = createSlider({ min: 0, max: 100, value: 0 });
    const form = createForm({
      fields: [{
        name: 'vol',
        widget: vol,
        validate: [validators.range(1, 100, 'too low'), validators.range(0, 50, 'too high')],
      }],
    });
    expect(form.validateField('vol')).toBe('too low');
    vol.set(80);
    expect(form.validateField('vol')).toBe('too high');
    vol.set(20);
    expect(form.validateField('vol')).toBeNull();
  });

  it('checks the form as a whole, only once the fields agree', () => {
    const asked: number[] = [];
    const lo = createSlider({ min: 0, max: 10, value: 8 });
    const hi = createSlider({ min: 0, max: 10, value: 2 });
    const form = createForm({
      fields: [
        { name: 'lo', widget: lo, validate: validators.range(0, 10) },
        { name: 'hi', widget: hi },
      ],
      validate: (values) => {
        asked.push(1);
        return (values['lo'] as number) > (values['hi'] as number)
          ? { lo: 'cannot exceed the maximum' }
          : null;
      },
    });
    expect(form.validate()).toBe(false);
    expect(form.errorOf('lo')).toBe('cannot exceed the maximum');
    expect(asked).toHaveLength(1);

    // A field-level failure short-circuits it: a cross-field rule is never
    // asked about values already known to be wrong.
    lo.set(11);
    form.validate();
    expect(asked).toHaveLength(2);
  });

  it('attaches a bare form-level message to the first field', () => {
    const a = createCheckbox({ label: 'a' });
    const form = createForm({
      fields: [{ name: 'a', widget: a }],
      validate: () => 'something is off',
    });
    expect(form.validate()).toBe(false);
    expect(form.errorOf('a')).toBe('something is off');
  });

  it('takes an error from outside, and drops it', () => {
    const { form } = build();
    form.setError('agree', 'the server said no');
    expect(form.errorOf('agree')).toBe('the server said no');
    expect(form.valid).toBe(false);
    form.setError('agree', null);
    expect(form.errorOf('agree')).toBeNull();
    form.setError('nothing', 'ignored');
    expect(form.errorOf('nothing')).toBeNull();
    form.clearErrors();
    expect(form.errors()).toEqual({});
    expect(form.valid).toBe(false);
  });

  it('resets every field and forgets the errors', () => {
    const { form, agree, vol } = build();
    agree.set(true);
    vol.set(18);
    form.validate();
    form.reset();
    expect(form.values()).toEqual({ agree: false, vol: 5 });
    expect(form.errors()).toEqual({});
  });

  it('ignores a malformed field and an unknown name', () => {
    const form = createForm({ fields: [null, { name: 'x' }, { widget: {} }] as never });
    expect(form.fields).toHaveLength(0);
    expect(form.values()).toEqual({});
    expect(form.validateField('x')).toBeNull();
    expect(form.validate()).toBe(true);
  });

  it('survives having no fields at all', () => {
    const form = createForm({ fields: undefined as never });
    expect(form.submit()).toBe(true);
    expect(form.firstInvalid()).toBeNull();
  });
});

describe('validators (v1.13.0)', () => {
  const none = {};

  it('required', () => {
    const check = validators.required();
    expect(check('', none)).toBe('Required');
    expect(check('   ', none)).toBe('Required');
    expect(check(null, none)).toBe('Required');
    expect(check(undefined, none)).toBe('Required');
    expect(check(false, none)).toBe('Required');
    expect(check([], none)).toBe('Required');
    expect(check('x', none)).toBeNull();
    expect(check(true, none)).toBeNull();
    expect(check(0, none)).toBeNull();
    expect(validators.required('Hace falta')('', none)).toBe('Hace falta');
  });

  it('minLength and maxLength count code points', () => {
    expect(validators.minLength(3)('ab', none)).toBe('At least 3 characters');
    expect(validators.minLength(3)('abc', none)).toBeNull();
    expect(validators.minLength(2)('😀😀', none)).toBeNull();
    expect(validators.minLength(3)(42, none)).toBe('At least 3 characters');
    expect(validators.maxLength(2)('abc', none)).toBe('At most 2 characters');
    expect(validators.maxLength(2)('ab', none)).toBeNull();
    expect(validators.maxLength(1)('😀', none)).toBeNull();
    expect(validators.minLength(1, 'mas')('', none)).toBe('mas');
    expect(validators.maxLength(1, 'menos')('ab', none)).toBe('menos');
  });

  it('range', () => {
    expect(validators.range(1, 10)(0, none)).toBe('Between 1 and 10');
    expect(validators.range(1, 10)(1, none)).toBeNull();
    expect(validators.range(1, 10)(10, none)).toBeNull();
    expect(validators.range(1, 10)('x', none)).toBe('Must be a number');
    expect(validators.range(1, 10, 'fuera')(99, none)).toBe('fuera');
  });

  it('pattern', () => {
    expect(validators.pattern(/^\d+$/)('123', none)).toBeNull();
    expect(validators.pattern(/^\d+$/)('12a', none)).toBe('Invalid');
    expect(validators.pattern(/^\d+$/)(123, none)).toBe('Invalid');
    expect(validators.pattern(/^a/, 'con a')('b', none)).toBe('con a');
  });
});

describe('controls — the remaining corners (v1.13.0)', () => {
  it('reports disabled on every control', () => {
    expect(createCheckbox({ label: 'x', disabled: true }).disabled).toBe(true);
    expect(createCheckbox({ label: 'x' }).disabled).toBe(false);
  });

  it('a switch too narrow for its label and state is cut, not overflowed', () => {
    const s = createSwitch({ label: 'A very long switch label', on: true });
    expect(plain(draw(s, 8)[0] as string)).toHaveLength(8);
    // Narrower than the state itself, where the label has no room at all and
    // the assembled row would still be wider than the box.
    for (const width of [1, 3, 5]) {
      expect(plain(draw(createSwitch({ label: 'Label', on: true }), width)[0] as string))
        .toHaveLength(width);
    }
  });

  it('ignores a modified key on each control', () => {
    expect(createCheckbox({ label: 'x' }).handleKey(key('space', { meta: true }))).toBe(false);
    expect(createSwitch({ label: 'x' }).handleKey(key('space', { ctrl: true }))).toBe(false);
    expect(createRadioGroup({ options: [{ value: 'a', label: 'a' }] })
      .handleKey(key('down', { ctrl: true }))).toBe(false);
    expect(createSlider({ min: 0, max: 5 }).handleKey(key('right', { meta: true }))).toBe(false);
  });

  it('a radio group of only disabled options goes nowhere', () => {
    // The step walk has to terminate even when nothing is usable.
    const group = createRadioGroup({
      options: [
        { value: 'a', label: 'a', disabled: true },
        { value: 'b', label: 'b', disabled: true },
      ],
    });
    expect(group.value).toBeNull();
    expect(group.handleKey(key('down'))).toBe(false);
    expect(group.handleKey(key('up'))).toBe(false);
    expect(group.handleKey(key('home'))).toBe(false);
    expect(group.handleKey(key('end'))).toBe(false);
    expect(group.handleKey(key('q'))).toBe(false);
  });

  it('draws a radio group through its node view', () => {
    const group = createRadioGroup({
      options: [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }],
    });
    const drawn = group.spec.view?.({ focused: true, width: 12, height: 2 });
    expect(String(drawn).split('\n')).toHaveLength(2);
    expect(plain(String(drawn).split('\n')[1] as string)).toBe('( ) Beta    ');
  });

  it('a slider ignores a key it does not use', () => {
    expect(createSlider({ min: 0, max: 5 }).handleKey(key('tab'))).toBe(false);
    expect(createSlider({ min: 0, max: 5 }).handleKey(null as unknown as KeyEvent)).toBe(false);
  });
});

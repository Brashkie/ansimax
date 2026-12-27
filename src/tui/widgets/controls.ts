/**
 * ansimax/tui/widgets/controls — the small inputs, Phase 17.
 *
 * A checkbox is half an hour of work. Four of them are an afternoon. What took
 * until Phase 17 is not the controls, it is that before the layout engine
 * there was nothing to put them *in*: every widget had to be handed a
 * `width: 40` by hand, and a form is precisely a set of controls that have to
 * agree about their widths without anyone writing numbers.
 *
 * So these read `ctx.width` and draw into it. A label that does not fit is
 * truncated, not wrapped — a control is one row, and a two-row checkbox
 * breaks the row of fields it sits in.
 *
 * Each returns the same {@link Widget} contract as the larger widgets, so the
 * focus ring, `reportChange` and {@link createForm} treat them identically.
 *
 * @module
 * @since 1.13.0
 */

import type { KeyEvent } from '../../input/index.js';
import { padEnd, visibleLen } from '../../utils/helpers.js';
import type { NodeGestureEvent, NodeSpec } from '../component.js';
import { reportChange, type Widget, type WidgetOptions, wired } from '../widget.js';
import { cursorPart, exactly, fitLabel, highlight, part, ticked } from './shared.js';

const real = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? value : fallback
);

// ── checkbox ─────────────────────────────────────────────────────────────

/** @since 1.13.0 */
export interface CheckboxOptions extends WidgetOptions<boolean> {
  label: string;
  /** Starting state. Default `false`. */
  checked?: boolean;
  /** Marks for the box. Default `'x'` and `' '`. */
  marks?: { readonly on?: string; readonly off?: string };
  /** Refuse input and draw dimmed. */
  disabled?: boolean;
}

/** @since 1.13.0 */
export interface Checkbox extends Widget<boolean> {
  /** Set the state directly, reporting a change if there is one. */
  set(checked: boolean): void;
  toggle(): void;
  readonly disabled: boolean;
}

/**
 * A box that is ticked or not.
 *
 * Space and Enter toggle it; a click anywhere on the row toggles it, because
 * the row *is* the control and hitting a one-cell target with a mouse is a
 * game, not an interface.
 *
 * @example
 * ```js
 * import { createCheckbox } from 'ansimax';
 *
 * const agree = createCheckbox({ label: 'I agree', checked: false });
 * agree.toggle();
 * agree.value;   // true
 * ```
 *
 * @since 1.13.0
 */
export const createCheckbox = (options: CheckboxOptions): Checkbox => {
  const on = typeof options?.marks?.on === 'string' ? options.marks.on : 'x';
  const off = typeof options?.marks?.off === 'string' ? options.marks.off : ' ';
  const label = typeof options?.label === 'string' ? options.label : '';
  const disabled = options?.disabled === true;

  let checked = options?.checked === true;

  const set = (next: boolean): void => {
    if (disabled) return;
    const was = checked;
    checked = next === true;
    reportChange(was, checked, options?.onChange);
  };

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: !disabled,
    ...(disabled ? { state: ['disabled'] } : {}),
    height: 1,
    view: (ctx) => {
      const box = `[${checked ? on : off}]`;
      const room = Math.max(0, ctx.width - visibleLen(box) - 1);
      const text = fitLabel(label, room);
      const body = exactly(text === '' ? box : `${box} ${text}`, ctx.width);
      return ctx.focused && !disabled ? cursorPart(ctx, body) : ticked(ctx, body, box, checked);
    },
    onClick: () => {
      if (disabled) return false;
      set(!checked);
      return true;
    },
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): boolean {
      return checked;
    },
    get disabled(): boolean {
      return disabled;
    },
    set,
    toggle(): void {
      set(!checked);
    },
    handleKey(event: KeyEvent): boolean {
      if (disabled || event === null || typeof event !== 'object') return false;
      if (event.ctrl || event.meta) return false;
      if (event.name !== 'space' && event.name !== 'return') return false;
      set(!checked);
      return true;
    },
    reset(): void {
      const was = checked;
      checked = options?.checked === true;
      reportChange(was, checked, options?.onChange);
    },
  }, 'checkbox', options);
};

// ── switch ───────────────────────────────────────────────────────────────

/** @since 1.13.0 */
export interface SwitchOptions extends WidgetOptions<boolean> {
  label: string;
  /** Starting state. Default `false`. */
  on?: boolean;
  /** What the two states are called. Default `'on'` and `'off'`. */
  labels?: { readonly on?: string; readonly off?: string };
  disabled?: boolean;
}

/** @since 1.13.0 */
export interface Switch extends Widget<boolean> {
  set(on: boolean): void;
  toggle(): void;
  readonly disabled: boolean;
}

/**
 * A two-state toggle that says which state it is in.
 *
 * The difference from a checkbox is not cosmetic. A checkbox answers *is this
 * true* and reads fine unticked; a switch answers *which of these two*, and
 * naming both states is the point — `[ ] Dark mode` is ambiguous about what
 * unticked does, `Dark mode  [off]` is not.
 *
 * The state sits at the right edge, so a column of switches lines up without
 * anyone measuring the labels.
 *
 * @since 1.13.0
 */
export const createSwitch = (options: SwitchOptions): Switch => {
  const onText = typeof options?.labels?.on === 'string' ? options.labels.on : 'on';
  const offText = typeof options?.labels?.off === 'string' ? options.labels.off : 'off';
  const label = typeof options?.label === 'string' ? options.label : '';
  const disabled = options?.disabled === true;
  const span = Math.max(visibleLen(onText), visibleLen(offText));

  let on = options?.on === true;

  const set = (next: boolean): void => {
    if (disabled) return;
    const was = on;
    on = next === true;
    reportChange(was, on, options?.onChange);
  };

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: !disabled,
    ...(disabled ? { state: ['disabled'] } : {}),
    height: 1,
    view: (ctx) => {
      const state = `[${padEnd(on ? onText : offText, span)}]`;
      const room = Math.max(0, ctx.width - visibleLen(state) - 1);
      const text = padEnd(fitLabel(label, room), room);
      // Highlighted after fitting, so the escape bytes never count as cells.
      if (visibleLen(`${text} ${state}`) > ctx.width) {
        return exactly(`${text} ${state}`, ctx.width);
      }
      return `${text} ${ctx.focused && !disabled ? cursorPart(ctx, state) : ticked(ctx, state, state, on)}`;
    },
    onClick: () => {
      if (disabled) return false;
      set(!on);
      return true;
    },
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): boolean {
      return on;
    },
    get disabled(): boolean {
      return disabled;
    },
    set,
    toggle(): void {
      set(!on);
    },
    handleKey(event: KeyEvent): boolean {
      if (disabled || event === null || typeof event !== 'object') return false;
      if (event.ctrl || event.meta) return false;
      if (event.name === 'space' || event.name === 'return') {
        set(!on);
        return true;
      }
      // Left and right are the natural keys for a thing with two sides, and
      // they set rather than toggle so holding one does not flicker.
      if (event.name === 'left') {
        set(false);
        return true;
      }
      if (event.name === 'right') {
        set(true);
        return true;
      }
      return false;
    },
    reset(): void {
      const was = on;
      on = options?.on === true;
      reportChange(was, on, options?.onChange);
    },
  }, 'switch', options);
};

// ── radio group ──────────────────────────────────────────────────────────

/** One choice in a {@link RadioGroup}. @since 1.13.0 */
export interface RadioOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/** @since 1.13.0 */
export interface RadioGroupOptions extends WidgetOptions<string | null> {
  options: readonly RadioOption[];
  /** Which value starts selected. Default the first that is not disabled. */
  value?: string;
  /** Marks for the dot. Default `'•'` and `' '`. */
  marks?: { readonly on?: string; readonly off?: string };
  disabled?: boolean;
}

/** @since 1.13.0 */
export interface RadioGroup extends Widget<string | null> {
  set(value: string): boolean;
  /** Which option the cursor is on, which is not always the selection. */
  readonly cursor: number;
  readonly disabled: boolean;
  render(width: number, focused?: boolean): string[];
}

/**
 * One of several, which is a different question from several of many.
 *
 * A group is a single focus stop with its own cursor, not one stop per
 * option — Tab leaves the group, the arrows move inside it. That is what every
 * desktop toolkit does and it is the only arrangement that makes a form with
 * three groups navigable in a few keystrokes rather than a dozen.
 *
 * Moving the cursor selects as it goes, which is also the platform behaviour:
 * a radio group always has an answer, so "moved but did not choose" is not a
 * state it can be in.
 *
 * @since 1.13.0
 */
export const createRadioGroup = (options: RadioGroupOptions): RadioGroup => {
  const list: RadioOption[] = (Array.isArray(options?.options) ? options.options : [])
    .filter((o) => o !== null && typeof o === 'object' && typeof o.value === 'string');
  const on = typeof options?.marks?.on === 'string' ? options.marks.on : '•';
  const off = typeof options?.marks?.off === 'string' ? options.marks.off : ' ';
  const disabled = options?.disabled === true;

  const usable = (i: number): boolean => {
    const option = list[i];
    return option !== undefined && option.disabled !== true;
  };

  const firstUsable = (): number => {
    for (let i = 0; i < list.length; i++) if (usable(i)) return i;
    return -1;
  };

  const indexOfValue = (value: string | undefined): number =>
    list.findIndex((o) => o.value === value);

  const start = typeof options?.value === 'string' && usable(indexOfValue(options.value))
    ? indexOfValue(options.value)
    : firstUsable();

  let cursor = start;
  let selected: string | null = start >= 0 ? (list[start] as RadioOption).value : null;

  const moveTo = (next: number): boolean => {
    if (disabled || next < 0 || next >= list.length || !usable(next) || next === cursor) {
      return false;
    }
    cursor = next;
    const was = selected;
    selected = (list[next] as RadioOption).value;
    reportChange(was, selected, options?.onChange);
    return true;
  };

  /** The next usable option in a direction, wrapping, or -1. */
  const step = (from: number, delta: number): number => {
    if (list.length === 0) return -1;
    for (let i = 1; i <= list.length; i++) {
      const at = ((from + delta * i) % list.length + list.length) % list.length;
      if (usable(at)) return at;
    }
    return -1;
  };

  const render = (
    width: number, focused = false, mark: (row: string) => string = (row) => highlight(row, true),
    tint: (row: string, dot: string, chosen: boolean) => string = (row) => row,
  ): string[] =>
    list.map((option, i) => {
      const dot = `(${option.value === selected ? on : off})`;
      const room = Math.max(0, width - visibleLen(dot) - 1);
      const text = fitLabel(option.label ?? option.value, room);
      const body = exactly(`${dot} ${text}`, width);
      return focused && i === cursor && !disabled ? mark(body) : tint(body, dot, option.value === selected);
    });

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: !disabled,
    ...(disabled ? { state: ['disabled'] } : {}),
    height: Math.max(1, list.length),
    view: (ctx) => render(ctx.width, ctx.focused, (row) => cursorPart(ctx, row),
      (row, dot, chosen) => ticked(ctx, row, dot, chosen)).join('\n'),
    onClick: (event: NodeGestureEvent) => {
      if (disabled) return false;
      return moveTo(event.localY);
    },
  };

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): string | null {
      return selected;
    },
    get cursor(): number {
      return cursor;
    },
    get disabled(): boolean {
      return disabled;
    },
    render,
    set(value: string): boolean {
      return moveTo(indexOfValue(value));
    },
    handleKey(event: KeyEvent): boolean {
      if (disabled || event === null || typeof event !== 'object') return false;
      if (event.ctrl || event.meta) return false;
      if (event.name === 'up' || event.name === 'left') return moveTo(step(cursor, -1));
      if (event.name === 'down' || event.name === 'right') return moveTo(step(cursor, 1));
      if (event.name === 'home') return moveTo(firstUsable());
      if (event.name === 'end') return moveTo(step(firstUsable(), -1));
      return false;
    },
    reset(): void {
      const was = selected;
      cursor = start;
      selected = start >= 0 ? (list[start] as RadioOption).value : null;
      reportChange(was, selected, options?.onChange);
    },
  }, 'radio-group', options);
};

// ── slider ───────────────────────────────────────────────────────────────

/** @since 1.13.0 */
export interface SliderOptions extends WidgetOptions<number> {
  /** Ends of the range. Default `0` and `100`. */
  min?: number;
  max?: number;
  /** How far one key press moves it. Default `1`. */
  step?: number;
  /** How far Page Up and Page Down move it. Default ten steps. */
  pageStep?: number;
  /** Starting value. Default `min`. */
  value?: number;
  /** An optional label, drawn before the track. */
  label?: string;
  /** Show the value after the track. Default `true`. */
  showValue?: boolean;
  /** How to render the value. Default `String`. */
  format?: (value: number) => string;
  /** Track, thumb and filled-track characters. */
  marks?: { readonly track?: string; readonly thumb?: string; readonly fill?: string };
  disabled?: boolean;
}

/** @since 1.13.0 */
export interface Slider extends Widget<number> {
  set(value: number): void;
  nudge(by: number): void;
  readonly min: number;
  readonly max: number;
  readonly disabled: boolean;
}

/**
 * A number chosen by sliding, not typing.
 *
 * The value is quantized to `step` from `min`, so a slider from 0 to 100 in
 * steps of 7 can be 98 but never 99 — and the ends are always reachable, which
 * is the part that is easy to get wrong: clamping after quantizing can leave a
 * slider that cannot reach its own maximum.
 *
 * @example
 * ```js
 * import { createSlider } from 'ansimax';
 *
 * const volume = createSlider({ label: 'Volume', min: 0, max: 11, value: 7 });
 * volume.nudge(+2);
 * volume.value;   // 9
 * ```
 *
 * @since 1.13.0
 */
export const createSlider = (options: SliderOptions = {}): Slider => {
  const min = real(options?.min, 0);
  const max = Math.max(min, real(options?.max, 100));
  const step = Math.max(Number.EPSILON, Math.abs(real(options?.step, 1)));
  const pageStep = Math.max(step, Math.abs(real(options?.pageStep, step * 10)));
  const label = typeof options?.label === 'string' ? options.label : '';
  const showValue = options?.showValue !== false;
  const format = typeof options?.format === 'function' ? options.format : String;
  const track = typeof options?.marks?.track === 'string' ? options.marks.track : '─';
  const thumb = typeof options?.marks?.thumb === 'string' ? options.marks.thumb : '●';
  const fill = typeof options?.marks?.fill === 'string' ? options.marks.fill : '━';
  const disabled = options?.disabled === true;

  /**
   * Snap to the grid, then clamp. In that order, and never the reverse: the
   * grid does not always land on `max`, so rounding after clamping walks the
   * value back off the end and the slider can never reach it.
   */
  const quantize = (value: number): number => {
    // The ends are reachable whatever the step lands on. A slider from 0 to
    // 100 in steps of 7 has 98 as its last grid point, and `End` that stops at
    // 98 is a slider that cannot be turned all the way up.
    if (value >= max) return max;
    if (value <= min) return min;
    const stepped = min + Math.round((value - min) / step) * step;
    const clamped = Math.min(max, Math.max(min, stepped));
    // Floating steps accumulate; round to the precision the step implies.
    const places = Math.min(12, Math.max(0, -Math.floor(Math.log10(step)) + 2));
    return Number(clamped.toFixed(places));
  };

  let current = quantize(real(options?.value, min));
  // The track's width as it was last drawn. A click can only land on a row
  // that has been rendered, so the view has always run first — which is the
  // only honest source for this, since a gesture carries a position and not
  // the box it landed in.
  let trackRoom = 0;

  const set = (next: number): void => {
    if (disabled) return;
    const was = current;
    current = quantize(real(next, current));
    reportChange(was, current, options?.onChange);
  };

  const spec: NodeSpec = {
    ...(typeof options?.id === 'string' ? { id: options.id } : {}),
    focusable: !disabled,
    ...(disabled ? { state: ['disabled'] } : {}),
    height: 1,
    view: (ctx) => {
      const shown = showValue ? format(current) : '';
      const prefix = label === '' ? '' : `${label} `;
      const suffix = shown === '' ? '' : ` ${shown}`;
      const room = Math.max(0, ctx.width - visibleLen(prefix) - visibleLen(suffix));
      trackRoom = room;
      if (room <= 0) return exactly(`${prefix}${shown}`, ctx.width);

      const span = max - min;
      // With no range at all there is one position, and it is the end.
      const ratio = span === 0 ? 1 : (current - min) / span;
      const at = Math.round(ratio * Math.max(0, room - 1));
      const rest = track.repeat(Math.max(0, room - at - 1));
      const bar = ctx.styled === true
        ? `${part(ctx, 'fill', fill.repeat(at) + thumb)}${part(ctx, 'track', rest)}`
        : highlight(`${fill.repeat(at)}${thumb}${rest}`, ctx.focused && !disabled);
      return `${prefix}${bar}${suffix}`;
    },
    onDrag: (event: NodeGestureEvent) => pointAt(event.localX, true),
    onClick: (event: NodeGestureEvent) => pointAt(event.localX, false),
  };

  /** Put the thumb where the pointer is. A drag may run past either end. */
  function pointAt(x: number, drag: boolean): boolean {
      if (disabled) return false;
      const prefix = label === '' ? 0 : visibleLen(label) + 1;
      const at = drag ? Math.max(0, x - prefix) : x - prefix;
      if (at < 0 || trackRoom <= 0) return false;
      // The clicked cell's position in the range, with the last cell meaning
      // the maximum — so a click on the right end reaches it exactly.
      const furthest = Math.max(1, trackRoom - 1);
      set(min + ((max - min) * Math.min(at, furthest)) / furthest);
      return true;
  }

  return wired({
    get spec(): NodeSpec {
      return spec;
    },
    get value(): number {
      return current;
    },
    get min(): number {
      return min;
    },
    get max(): number {
      return max;
    },
    get disabled(): boolean {
      return disabled;
    },
    set,
    nudge(by: number): void {
      set(current + real(by, 0));
    },
    handleKey(event: KeyEvent): boolean {
      if (disabled || event === null || typeof event !== 'object') return false;
      if (event.ctrl || event.meta) return false;
      switch (event.name) {
        case 'left':
        case 'down':
          set(current - step);
          return true;
        case 'right':
        case 'up':
          set(current + step);
          return true;
        case 'pageup':
          set(current + pageStep);
          return true;
        case 'pagedown':
          set(current - pageStep);
          return true;
        case 'home':
          set(min);
          return true;
        case 'end':
          set(max);
          return true;
        default:
          return false;
      }
    },
    reset(): void {
      const was = current;
      current = quantize(real(options?.value, min));
      reportChange(was, current, options?.onChange);
    },
  }, 'slider', options);
};

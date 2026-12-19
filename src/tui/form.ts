/**
 * ansimax/tui/form — what turns a column of controls into a form, Phase 17.
 *
 * The controls were the easy half. A form is the other one, and it is made of
 * three things none of the widgets can own alone:
 *
 * - **An answer.** `values()` collects every field's value under its name, so
 *   a submit handler reads one object rather than six widget references.
 * - **A verdict.** Validation runs per field and then across the whole form,
 *   because "this date is before that one" belongs to neither field.
 * - **A place to put the bad news.** An error is a *state of a field*, not a
 *   message printed somewhere, which is what lets the field draw itself
 *   differently and lets `firstInvalid()` send focus to it.
 *
 * What a form deliberately does **not** own is layout. Before Phase 17 it
 * would have had to — somebody has to decide how wide the fields are — and
 * that is exactly the coupling that makes form libraries hard to leave. The
 * sizing engine decides widths now, so this module never touches a column
 * count.
 *
 * Validation is synchronous on purpose. An async validator (checking a name
 * against a server) belongs in the application, which can show a pending state
 * and cancel it; a form that awaits inside `validate()` either blocks the
 * frame or silently finishes after the user moved on.
 *
 * @module
 * @since 1.13.0
 */

import type { Widget } from './widget.js';

/**
 * A field's verdict: `null` when it is fine, otherwise what is wrong with it.
 *
 * A message rather than a boolean, because every caller that wanted a boolean
 * then needed the message anyway.
 *
 * @since 1.13.0
 */
export type FieldError = string | null;

/** Checks one field's value. @since 1.13.0 */
export type FieldCheck<T = unknown> = (value: T, values: Record<string, unknown>) => FieldError;

/** One named field of a form. @since 1.13.0 */
export interface FieldSpec<T = unknown> {
  /** The key this field's value appears under. */
  name: string;
  /** The widget itself — anything with the widget contract. */
  widget: Widget<T>;
  /** Run in order; the first that complains wins. */
  validate?: FieldCheck<T> | readonly FieldCheck<T>[];
  /** Shown beside the field rather than the name, when it has an error. */
  label?: string;
}

/** @since 1.13.0 */
export interface FormOptions {
  /**
   * The fields, in the order they are shown.
   *
   * Typed at `unknown` rather than per field: a form holds a checkbox beside a
   * slider beside a text area, so there is no one `T`, and `value` is read-only
   * on the widget contract — which is what makes a `Widget<boolean>` acceptable
   * where a `Widget<unknown>` is asked for without any cast at the call site.
   */
  fields: readonly FieldSpec<unknown>[];
  /**
   * Checks the form as a whole, after every field passed. Returns errors by
   * field name, so a cross-field problem can be attached to the field the user
   * should go fix.
   */
  validate?: (values: Record<string, unknown>) => Record<string, FieldError> | FieldError;
  /** Called by {@link Form.submit} when, and only when, validation passed. */
  onSubmit?: (values: Record<string, unknown>) => void;
  /** Called with the errors when it did not. */
  onInvalid?: (errors: Record<string, string>) => void;
}

/** @since 1.13.0 */
export interface Form {
  /** Every field's value, by name. */
  values(): Record<string, unknown>;
  /** The errors as they stand. Empty until something validated. */
  errors(): Record<string, string>;
  /** Whether the last validation found nothing wrong. */
  readonly valid: boolean;
  /** Check one field. Returns its error, and records it. */
  validateField(name: string): FieldError;
  /** Check every field and then the form. Returns whether it passed. */
  validate(): boolean;
  /** Validate, then call `onSubmit` or `onInvalid`. Returns whether it passed. */
  submit(): boolean;
  /** The name of the first field with an error, for sending focus there. */
  firstInvalid(): string | null;
  /** The error on one field, or `null`. */
  errorOf(name: string): FieldError;
  /** Put an error on a field by hand — a server said no, say. */
  setError(name: string, error: FieldError): void;
  /** Drop every error without touching any value. */
  clearErrors(): void;
  /** Reset every field to how it started, and drop the errors. */
  reset(): void;
  /** The fields, in the order they were given. */
  readonly fields: readonly FieldSpec<unknown>[];
}

/** Every validator a field has, as a list. */
const validatorsOf = (field: FieldSpec<unknown>): readonly FieldCheck<unknown>[] => {
  const v = field.validate;
  if (v === undefined) return [];
  return Array.isArray(v) ? v : [v as FieldCheck<unknown>];
};

/**
 * Collect controls into a form.
 *
 * @example
 * ```js
 * import { createForm, createCheckbox, createTextArea } from 'ansimax';
 *
 * const name = createTextArea({ value: '', width: 30, height: 1 });
 * const agree = createCheckbox({ label: 'I agree' });
 *
 * const form = createForm({
 *   fields: [
 *     { name: 'name', widget: name, validate: (v) => (v.trim() === '' ? 'Required' : null) },
 *     { name: 'agree', widget: agree, validate: (v) => (v ? null : 'You must agree') },
 *   ],
 *   onSubmit: (values) => save(values),
 * });
 *
 * form.submit();          // false — nothing is filled in
 * form.errorOf('name');   // 'Required'
 * form.firstInvalid();    // 'name' — where to send focus
 * ```
 *
 * @since 1.13.0
 */
export const createForm = (options: FormOptions): Form => {
  const fields: FieldSpec<unknown>[] = (Array.isArray(options?.fields) ? options.fields : [])
    .filter((f): f is FieldSpec<unknown> => (
      f !== null && typeof f === 'object'
      && typeof f.name === 'string'
      && f.widget !== null && typeof f.widget === 'object'
    ));

  const errors = new Map<string, string>();
  let checked = false;

  const fieldOf = (name: string): FieldSpec<unknown> | undefined =>
    fields.find((f) => f.name === name);

  const values = (): Record<string, unknown> => {
    const out: Record<string, unknown> = {};
    for (const field of fields) out[field.name] = field.widget.value;
    return out;
  };

  const runField = (field: FieldSpec<unknown>, all: Record<string, unknown>): FieldError => {
    for (const check of validatorsOf(field)) {
      const problem = check(field.widget.value, all);
      if (typeof problem === 'string' && problem !== '') return problem;
    }
    return null;
  };

  const record = (name: string, error: FieldError): void => {
    if (typeof error === 'string' && error !== '') errors.set(name, error);
    else errors.delete(name);
  };

  const validate = (): boolean => {
    const all = values();
    errors.clear();
    for (const field of fields) record(field.name, runField(field, all));
    checked = true;

    // The form-level check runs only once the fields agree, so a cross-field
    // rule is never asked about values that are already known to be wrong.
    if (errors.size === 0 && typeof options?.validate === 'function') {
      const verdict = options.validate(all);
      if (typeof verdict === 'string' && verdict !== '') {
        // A bare message with no field to blame goes on the first field, which
        // is where focus will land and where the user can see it.
        record(fields[0]?.name ?? '', verdict);
      } else if (verdict !== null && typeof verdict === 'object') {
        for (const [name, error] of Object.entries(verdict)) record(name, error);
      }
    }
    return errors.size === 0;
  };

  return {
    get fields(): readonly FieldSpec<unknown>[] {
      return fields;
    },
    get valid(): boolean {
      return checked && errors.size === 0;
    },

    values,

    errors(): Record<string, string> {
      return Object.fromEntries(errors);
    },

    errorOf(name: string): FieldError {
      return errors.get(name) ?? null;
    },

    validateField(name: string): FieldError {
      const field = fieldOf(name);
      if (field === undefined) return null;
      const problem = runField(field, values());
      record(name, problem);
      return problem;
    },

    validate,

    submit(): boolean {
      const ok = validate();
      if (ok) options?.onSubmit?.(values());
      else options?.onInvalid?.(Object.fromEntries(errors));
      return ok;
    },

    firstInvalid(): string | null {
      // In field order, not in the order the errors were found: the user reads
      // the form top to bottom and expects to be sent to the first problem.
      for (const field of fields) if (errors.has(field.name)) return field.name;
      return null;
    },

    setError(name: string, error: FieldError): void {
      if (fieldOf(name) === undefined) return;
      record(name, error);
      checked = true;
    },

    clearErrors(): void {
      errors.clear();
      checked = false;
    },

    reset(): void {
      for (const field of fields) field.widget.reset();
      errors.clear();
      checked = false;
    },
  };
};

// ── the validators everybody writes ──────────────────────────────────────

/**
 * Ready-made checks, because every form needs these four and writing them
 * again per project is how they end up subtly different.
 *
 * @since 1.13.0
 */
export const validators = {
  /** Rejects an empty string, an empty array, `null`, `undefined` and `false`. */
  required: (message = 'Required'): FieldCheck<unknown> => (value) => {
    if (value === null || value === undefined || value === false) return message;
    if (typeof value === 'string' && value.trim() === '') return message;
    if (Array.isArray(value) && value.length === 0) return message;
    return null;
  },

  /** A string no shorter than `n` characters, counted as code points. */
  minLength: (n: number, message?: string): FieldCheck<unknown> => (value) => {
    const text = typeof value === 'string' ? value : '';
    return [...text].length >= n ? null : (message ?? `At least ${n} characters`);
  },

  /** A string no longer than `n`. */
  maxLength: (n: number, message?: string): FieldCheck<unknown> => (value) => {
    const text = typeof value === 'string' ? value : '';
    return [...text].length <= n ? null : (message ?? `At most ${n} characters`);
  },

  /** A number inside a range, ends included. */
  range: (low: number, high: number, message?: string): FieldCheck<unknown> => (value) => {
    const n = typeof value === 'number' ? value : Number.NaN;
    if (!Number.isFinite(n)) return message ?? 'Must be a number';
    return n >= low && n <= high ? null : (message ?? `Between ${low} and ${high}`);
  },

  /** Matches a pattern. A non-string never matches. */
  pattern: (re: RegExp, message = 'Invalid'): FieldCheck<unknown> => (value) => (
    typeof value === 'string' && re.test(value) ? null : message
  ),
} as const;

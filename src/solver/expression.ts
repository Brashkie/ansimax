/**
 * ansimax/solver/expression — variables, linear expressions, strengths,
 * constraints. Phase 14.
 *
 * What a caller writes. The solver works on rows of symbols; this is the
 * layer where a layout is still stated in its own terms — `sidebar.width`,
 * `panel.left`, `total === 80` — and a constraint is a sentence about them.
 *
 * Expressions are strictly linear: a sum of variables with coefficients, plus
 * a constant. That is not a simplification, it is the hypothesis the whole
 * algorithm rests on — linearity is what makes an optimum findable by pivots
 * instead of by search, and it is why `a * b` is not expressible here while
 * `a === b * 2 + 1` is.
 *
 * @module
 * @since 1.10.3
 */

/** A named unknown the solver will assign a value to. */
export interface Variable {
  readonly name: string;
  /** The value from the last solve. Read-only to the caller. */
  readonly value: number;
  /** Internal: identity for the tableau. */
  readonly id: number;
}

/** Internal shape, so the solver can write a value back. */
export interface MutableVariable {
  name: string;
  value: number;
  id: number;
}

let variableCounter = 0;

/**
 * A new unknown, starting at zero.
 *
 * @example
 * ```js
 * import { variable } from 'ansimax';
 *
 * const width = variable('sidebar.width');
 * width.name;    // 'sidebar.width'
 * width.value;   // 0 until a solve assigns one
 * ```
 *
 * @since 1.10.3
 */
export const variable = (name = 'var'): Variable => {
  variableCounter += 1;
  const v: MutableVariable = {
    name: typeof name === 'string' && name.length > 0 ? name : 'var',
    value: 0,
    id: variableCounter,
  };
  return v as Variable;
};

/** A linear expression: `Σ coefficient × variable + constant`. */
export interface Expression {
  /** Coefficient per variable, by variable id. Zero coefficients are dropped. */
  readonly terms: ReadonlyMap<number, { variable: Variable; coefficient: number }>;
  readonly constant: number;
}

const build = (
  terms: Map<number, { variable: Variable; coefficient: number }>, constant: number,
): Expression => {
  // A term that cancelled out is not a term. Keeping it would make two equal
  // expressions compare unequal and leave empty columns in the tableau.
  for (const [id, term] of [...terms]) {
    if (term.coefficient === 0) terms.delete(id);
  }
  return { terms, constant };
};

/** What can stand in for an expression. */
export type Term = Expression | Variable | number;

const asExpression = (value: Term): Expression => {
  if (typeof value === 'number') return build(new Map(), value);
  if ('terms' in value) return value as Expression;
  const v = value as Variable;
  return build(new Map([[v.id, { variable: v, coefficient: 1 }]]), 0);
};

/**
 * Add terms together: variables, expressions and numbers in any mix.
 *
 * @example
 * ```js
 * import { variable, sum, times } from 'ansimax';
 *
 * const a = variable('a');
 * const b = variable('b');
 * sum(a, b, 10);            // a + b + 10
 * sum(times(a, 2), b, -1);  // 2a + b - 1
 * ```
 *
 * @since 1.10.3
 */
export const sum = (...parts: Term[]): Expression => {
  const terms = new Map<number, { variable: Variable; coefficient: number }>();
  let constant = 0;
  for (const part of parts) {
    const expr = asExpression(part);
    constant += expr.constant;
    for (const [id, term] of expr.terms) {
      const existing = terms.get(id);
      if (existing) existing.coefficient += term.coefficient;
      else terms.set(id, { variable: term.variable, coefficient: term.coefficient });
    }
  }
  return build(terms, constant);
};

/** Scale an expression. @since 1.10.3 */
export const times = (value: Term, factor: number): Expression => {
  const expr = asExpression(value);
  const terms = new Map<number, { variable: Variable; coefficient: number }>();
  for (const [id, term] of expr.terms) {
    terms.set(id, { variable: term.variable, coefficient: term.coefficient * factor });
  }
  return build(terms, expr.constant * factor);
};

/** `a - b`, for any mix of terms. @since 1.10.3 */
export const minus = (a: Term, b: Term): Expression => sum(a, times(b, -1));

/** How the two sides of a constraint relate. */
export const Relation = {
  /** The two sides are equal. */
  Eq: '==',
  /** The left side is at most the right. */
  Le: '<=',
  /** The left side is at least the right. */
  Ge: '>=',
} as const;

/** One of {@link Relation}'s values. */
export type Relation = (typeof Relation)[keyof typeof Relation];

/**
 * How hard a constraint pulls, as a single weight.
 *
 * Cassowary's trick is that priorities are *numbers*, not tiers the solver
 * branches on: a constraint's error enters one objective function multiplied
 * by its strength, so the simplex that minimizes that objective is already
 * honouring the ordering. The three decimal places are what keep the tiers
 * from mixing — a thousand weak constraints still cannot outweigh one medium
 * one, because `1000 × 1 < 1000`... which is exactly on the boundary, and
 * the reason `strong` is a million rather than a thousand: it leaves a
 * thousandfold margin at every step.
 *
 * `required` is different in kind, not just in degree. A required constraint
 * gets no error variable at all, so it cannot be traded against anything; the
 * solver either satisfies every required constraint or reports the set
 * unsatisfiable.
 *
 * @since 1.10.3
 */
export const Strength = {
  /** Must hold. Unsatisfiable if it cannot. */
  Required: 1001001000,
  /** Yields only to required. */
  Strong: 1000000,
  Medium: 1000,
  Weak: 1,
} as const;

/** One of {@link Strength}'s values, or any weight in between. */
export type Strength = number;

/**
 * Blend a strength from three weights, as Cassowary defines it.
 *
 * `strength(1, 0, 0)` is strong, `strength(0, 1, 0)` medium, `strength(0, 0,
 * 1)` weak, and anything between is a mix — `strength(0, 2, 0)` is twice as
 * insistent as medium but still yields to strong. Each weight is clamped to
 * `[0, 1000]`, which is what keeps a tier from reaching into the one above.
 *
 * @since 1.10.3
 */
export const strength = (strong: number, medium: number, weak: number): Strength => {
  const clamp = (value: number): number => {
    // NaN first, because Math.min/max would carry it through.
    if (!Number.isFinite(value)) return 0;
    return Math.min(1000, Math.max(0, value));
  };
  return clamp(strong) * 1000000 + clamp(medium) * 1000 + clamp(weak);
};

/** A statement the solver must or should make true. */
export interface Constraint {
  /** `expression RELATION 0`, with the right side already folded in. */
  readonly expression: Expression;
  readonly relation: Relation;
  readonly strength: Strength;
  /** Internal identity, so a constraint can be removed. */
  readonly id: number;
}

let constraintCounter = 0;

/**
 * State a constraint between two sides.
 *
 * The right side is moved across, so `constrain(a, '==', sum(b, 10))` and
 * `constrain(minus(a, b), '==', 10)` are the same constraint — which is worth
 * knowing, because the solver only ever sees the difference.
 *
 * @example
 * ```js
 * import { variable, constrain, sum, times, Strength } from 'ansimax';
 *
 * const left = variable('left');
 * const width = variable('width');
 *
 * constrain(width, '>=', 20);                        // required by default
 * constrain(sum(left, width), '<=', 80);
 * constrain(width, '==', 30, Strength.Weak);          // a preference
 * constrain(left, '==', times(width, 0.5), Strength.Medium);
 * ```
 *
 * @since 1.10.3
 */
export const constrain = (
  left: Term,
  relation: Relation,
  right: Term = 0,
  constraintStrength: Strength = Strength.Required,
): Constraint => {
  if (relation !== Relation.Eq && relation !== Relation.Le && relation !== Relation.Ge) {
    throw new TypeError(
      `ANSIMAX_SOLVER_RELATION: ${JSON.stringify(relation)} is not one of '==', '<=', '>='`,
    );
  }
  const weight = Number.isFinite(constraintStrength) && constraintStrength > 0
    ? Math.min(constraintStrength, Strength.Required)
    : Strength.Required;
  constraintCounter += 1;
  return {
    expression: minus(left, right),
    relation,
    strength: weight,
    id: constraintCounter,
  };
};

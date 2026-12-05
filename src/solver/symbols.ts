/**
 * ansimax/solver/symbols — the four kinds of unknown, Phase 14.
 *
 * Cassowary is simplex, and simplex works on equalities over non-negative
 * variables. Everything else — inequalities, soft constraints, the fact that
 * a layout variable can be negative — is encoded by introducing extra
 * unknowns of three kinds, and almost every subtlety of the algorithm is
 * really a statement about which kind a symbol is.
 *
 * - **External** — a variable the caller named and will read back.
 * - **Slack** — takes up the difference in an inequality. `x ≥ 10` becomes
 *   `x - s = 10` with `s ≥ 0`, so the equality holds exactly while the
 *   inequality holds loosely. A slack may leave the basis, which is how an
 *   inequality can go from slack to tight as other constraints arrive.
 * - **Error** — the amount by which a *soft* constraint is missed, weighted
 *   by its strength in the objective. A soft constraint is never violated
 *   silently: it is satisfied with an error of zero, or missed by an amount
 *   the solver minimizes and the caller could read.
 * - **Dummy** — a marker with no effect on the solution, carried in a row so
 *   that a required equality can be found and removed again later. It never
 *   enters the basis and never leaves it, which is exactly what makes it
 *   usable as a tag.
 *
 * Symbols are integers. Not objects: the tableau indexes them in hot maps
 * millions of times for a layout of any size, and an integer key is a hash of
 * itself.
 *
 * @module
 * @since 1.10.3
 */

/**
 * What a symbol stands for.
 *
 * A frozen object rather than an `enum`, because the project compiles with
 * `erasableSyntaxOnly` — the type has to be erasable, so the values live in
 * an ordinary constant.
 */
export const Kind = {
  /** A variable the caller named. */
  External: 0,
  /** The slack in an inequality. */
  Slack: 1,
  /** How far a soft constraint is from being met. */
  Error: 2,
  /** A marker that never moves, used to find a row again. */
  Dummy: 3,
} as const;

/** One of {@link Kind}'s values. */
export type Kind = (typeof Kind)[keyof typeof Kind];

/**
 * A symbol: its kind in the low two bits, its serial number above them.
 *
 * Packing them into one integer means the tableau's maps are keyed by a
 * number — and that asking what kind a symbol is costs a mask rather than a
 * lookup, which matters because the simplex's entry and exit rules are both
 * written in terms of kind.
 */
export type Symbol = number;

const KIND_BITS = 2;
const KIND_MASK = 0b11;

let counter = 0;

/** Mint a fresh symbol of `kind`. @since 1.10.3 */
export const newSymbol = (kind: Kind): Symbol => {
  counter += 1;
  return (counter << KIND_BITS) | kind;
};

/** What kind of unknown `symbol` is. @since 1.10.3 */
export const kindOf = (symbol: Symbol): Kind => (symbol & KIND_MASK) as Kind;

/** Whether `symbol` may be chosen to enter or leave the basis. @since 1.10.3 */
export const isPivotable = (symbol: Symbol): boolean => {
  const kind = kindOf(symbol);
  return kind === Kind.Slack || kind === Kind.Error;
};

/**
 * Whether `symbol` can take any value without changing the solution.
 *
 * True only for dummies, which is why a row made entirely of them is already
 * satisfied and a row with one in it can be identified later.
 */
export const isDummy = (symbol: Symbol): boolean => kindOf(symbol) === Kind.Dummy;

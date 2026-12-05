/**
 * ansimax/solver/solver — the incremental simplex, Phase 14.
 *
 * A layout is a set of statements about numbers: this panel is at least
 * twenty columns, those two are equal, the sidebar would *like* to be a
 * third of the width. Some must hold and some merely should, and the ones
 * that merely should disagree with each other. Finding the assignment that
 * satisfies all of the first kind while missing the second kind by as little
 * as possible is a linear program, and this is Cassowary: simplex, kept
 * incremental so that adding one constraint or dragging one edge costs a few
 * pivots rather than a fresh solve.
 *
 * ## How it works, in the order the code does it
 *
 * A **constraint** becomes a **row**: an equality over symbols, with the
 * inequality absorbed by a slack variable and the softness absorbed by a pair
 * of error variables whose sum the objective minimizes. `x ≥ 10` becomes
 * `x - s - 10 = 0`; `x == 30` at weak strength becomes
 * `x - e⁺ + e⁻ - 30 = 0` with `e⁺ + e⁻` added to the objective at weight 1.
 *
 * The **tableau** holds those rows in solved form: each row is owned by one
 * *basic* symbol and expresses it in terms of the others. That is the whole
 * data structure — a basic symbol's value is its row's constant, and every
 * non-basic symbol is zero. Reading the solution is therefore free; the work
 * is all in keeping the form.
 *
 * Adding a row means **substituting** the existing rows into it so it speaks
 * only of non-basic symbols, then picking a symbol to be its subject and
 * pivoting it in. If the row's constant comes out negative, the solution is
 * infeasible and the **dual simplex** restores it: while some basic symbol
 * holds a negative value, pivot it out in favour of the entering symbol that
 * damages the objective least.
 *
 * **Optimizing** is the primal simplex on the objective row: while some
 * symbol has a negative coefficient there, bringing it into the basis lowers
 * the objective, so bring in the one that can move furthest before a basic
 * variable would go negative. When no coefficient is negative the objective
 * is at its minimum — which is to say the strong constraints are satisfied as
 * far as the required ones allow, and the weak ones as far as the strong ones
 * allow.
 *
 * **Editing** a variable is the reason any of this is incremental. An edit
 * installs a medium-strength equality holding the variable at a value;
 * suggesting a new value changes that row's constant and re-runs only the
 * dual simplex. A terminal resize is one suggestion per dimension, not a
 * rebuild — which is what makes a constraint-solved layout usable at the
 * speed a window actually gets dragged.
 *
 * @module
 * @since 1.10.3
 */

import {
  Kind, isDummy, isPivotable, kindOf, newSymbol,
} from './symbols.js';
import type { Symbol as Sym } from './symbols.js';
import { Relation, Strength } from './expression.js';
import type { Constraint, Expression, MutableVariable, Variable } from './expression.js';

/**
 * Below this, a coefficient is zero.
 *
 * Simplex on floating point accumulates: a pivot divides a whole row by one
 * coefficient, and a term that should have cancelled exactly comes out at
 * 1e-17 instead. Carrying those is worse than dropping them — they make a row
 * look like it still mentions a symbol it does not, and the entry rule then
 * chooses a pivot that moves nothing and the loop never ends.
 */
const EPSILON = 1e-8;

const nearZero = (value: number): boolean => (value < 0 ? -value < EPSILON : value < EPSILON);

/** A row of the tableau: `Σ coefficient × symbol + constant = 0`, solved for its basic symbol. */
interface Row {
  constant: number;
  cells: Map<Sym, number>;
}

const newRow = (constant = 0): Row => ({ constant, cells: new Map() });

const copyRow = (row: Row): Row => ({ constant: row.constant, cells: new Map(row.cells) });

/** Add `other × coefficient` into `row`, dropping terms that cancel. */
const addRow = (row: Row, other: Row, coefficient: number): void => {
  row.constant += other.constant * coefficient;
  for (const [symbol, value] of other.cells) {
    const next = (row.cells.get(symbol) ?? 0) + value * coefficient;
    if (nearZero(next)) row.cells.delete(symbol);
    else row.cells.set(symbol, next);
  }
};

const insertSymbol = (row: Row, symbol: Sym, coefficient: number): void => {
  const next = (row.cells.get(symbol) ?? 0) + coefficient;
  if (nearZero(next)) row.cells.delete(symbol);
  else row.cells.set(symbol, next);
};

/**
 * Rearrange `row` to be an expression for `symbol`.
 *
 * `a·x + rest = 0` becomes `x = -rest / a`, which is the one operation the
 * whole tableau is built out of: a row is only ever *solved form* for one
 * symbol, and pivoting is solving for a different one.
 */
const solveForSymbol = (row: Row, symbol: Sym): void => {
  const coefficient = -1 / (row.cells.get(symbol) as number);
  row.cells.delete(symbol);
  row.constant *= coefficient;
  for (const [other, value] of row.cells) row.cells.set(other, value * coefficient);
};

/** Solve `row` for `lhs` given that it currently mentions both `lhs` and `rhs`. */
const solveForPair = (row: Row, lhs: Sym, rhs: Sym): void => {
  insertSymbol(row, lhs, -1);
  solveForSymbol(row, rhs);
};

/** Replace `symbol` in `row` with the expression `other`. */
const substituteOut = (row: Row, symbol: Sym, other: Row): void => {
  const coefficient = row.cells.get(symbol);
  if (coefficient === undefined) return;
  row.cells.delete(symbol);
  addRow(row, other, coefficient);
};

/** What the solver remembers about a constraint, so it can be removed again. */
interface Tag {
  marker: Sym;
  other: Sym | null;
}

/** An edit in progress on one variable. */
interface EditInfo {
  tag: Tag;
  constraint: Constraint;
  constant: number;
}

/** Thrown when the required constraints contradict each other. */
export class UnsatisfiableError extends Error {
  readonly constraint: Constraint;

  constructor(constraint: Constraint) {
    super(
      'ANSIMAX_SOLVER_UNSATISFIABLE: this required constraint contradicts the ones '
      + 'already added — one of them has to give, or one of them has to be made soft',
    );
    this.name = 'UnsatisfiableError';
    this.constraint = constraint;
  }
}

/** Thrown when a constraint or edit is used in a way the solver cannot make sense of. */
export class SolverError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SolverError';
  }
}

/** A live constraint system. */
export interface Solver {
  /**
   * Add a constraint.
   *
   * Throws {@link UnsatisfiableError} when a *required* constraint cannot hold
   * alongside the ones already added; a soft one never fails, it is simply
   * missed by as little as the solver can manage.
   */
  add(constraint: Constraint): void;
  /** Add several, in order. */
  addAll(constraints: readonly Constraint[]): void;
  /** Remove a constraint added earlier. Returns whether it was there. */
  remove(constraint: Constraint): boolean;
  /** Whether this constraint is currently in the system. */
  has(constraint: Constraint): boolean;
  /**
   * Mark a variable as editable at `strength`, so its value can be suggested
   * repeatedly without re-adding constraints.
   *
   * Required strength is refused: an edit that cannot yield is not an edit,
   * it is an equality, and `add` already says that.
   */
  edit(target: Variable, editStrength?: Strength): void;
  /** Stop editing a variable. Returns whether it was being edited. */
  stopEdit(target: Variable): boolean;
  /** Suggest a value for an edited variable and re-solve. */
  suggest(target: Variable, value: number): void;
  /** Write the current solution into every variable's `value`. */
  update(): void;
  /** How many constraints are in the system. */
  readonly size: number;
}

/**
 * A constraint solver.
 *
 * @example
 * ```js
 * import { createSolver, variable, constrain, sum, Strength } from 'ansimax';
 *
 * // Two panels side by side in 80 columns, the left at least 20 wide,
 * // the right preferring 50.
 * const left = variable('left');
 * const right = variable('right');
 * const solver = createSolver();
 *
 * solver.addAll([
 *   constrain(left, '>=', 20),
 *   constrain(right, '>=', 10),
 *   constrain(sum(left, right), '==', 80),
 *   constrain(right, '==', 50, Strength.Weak),
 * ]);
 * solver.update();
 *
 * left.value;    // 30
 * right.value;   // 50
 * ```
 *
 * @since 1.10.3
 */
export const createSolver = (): Solver => {
  /** Every row, by the symbol that owns it. */
  const rows = new Map<Sym, Row>();
  /** What each constraint introduced, so it can be taken back out. */
  const tags = new Map<number, Tag>();
  /** The symbol standing for each external variable. */
  const symbols = new Map<number, Sym>();
  /** Which variable each external symbol belongs to, for writing values back. */
  const variables = new Map<Sym, MutableVariable>();
  /** Edits in progress. */
  const edits = new Map<number, EditInfo>();
  /** The objective: what the simplex minimizes. */
  const objective: Row = newRow();
  /** Set while a constraint is being removed, to hold the pieces to re-minimize. */
  let artificial: Row | null = null;

  const symbolFor = (target: Variable): Sym => {
    const existing = symbols.get(target.id);
    if (existing !== undefined) return existing;
    const symbol = newSymbol(Kind.External);
    symbols.set(target.id, symbol);
    variables.set(symbol, target as unknown as MutableVariable);
    return symbol;
  };

  /**
   * Turn a constraint into a row, already expressed in non-basic symbols.
   *
   * This is where the encoding happens: the slack for an inequality, the
   * error pair for a soft equality, the dummy marker for a required one.
   */
  const createRow = (constraint: Constraint): { row: Row; tag: Tag } => {
    const expression: Expression = constraint.expression;
    const row = newRow(expression.constant);

    // No zero-coefficient terms to skip: building an expression drops them,
    // which is the one place that invariant is worth relying on.
    for (const term of expression.terms.values()) {
      const symbol = symbolFor(term.variable);
      const existing = rows.get(symbol);
      // A symbol that already owns a row is basic, so substitute its row in
      // rather than mentioning it — the new row must speak only of non-basic
      // symbols for the tableau to stay in solved form.
      if (existing) addRow(row, existing, term.coefficient);
      else insertSymbol(row, symbol, term.coefficient);
    }

    const tag: Tag = { marker: 0, other: null };

    if (constraint.relation !== Relation.Eq) {
      // `≤` takes a positive slack, `≥` a negative one: either way the
      // equality becomes exact and the slack carries the difference.
      const coefficient = constraint.relation === Relation.Le ? 1 : -1;
      const slack = newSymbol(Kind.Slack);
      tag.marker = slack;
      insertSymbol(row, slack, coefficient);
      if (constraint.strength < Strength.Required) {
        // A soft inequality can also be *missed*, not merely slack, so it
        // gets one error variable in the objective.
        const error = newSymbol(Kind.Error);
        tag.other = error;
        insertSymbol(row, error, -coefficient);
        insertSymbol(objective, error, constraint.strength);
      }
    } else if (constraint.strength < Strength.Required) {
      // A soft equality can be missed in either direction, so it needs both.
      const plus = newSymbol(Kind.Error);
      const minus = newSymbol(Kind.Error);
      tag.marker = plus;
      tag.other = minus;
      insertSymbol(row, plus, -1);
      insertSymbol(row, minus, 1);
      insertSymbol(objective, plus, constraint.strength);
      insertSymbol(objective, minus, constraint.strength);
    } else {
      // A required equality has nothing to minimize, but still needs a symbol
      // that can be found again when it is removed. A dummy never pivots, so
      // it stays exactly where it was put.
      const dummy = newSymbol(Kind.Dummy);
      tag.marker = dummy;
      insertSymbol(row, dummy, 1);
    }

    // Keep the constant non-negative, which is what the feasibility test and
    // the dual simplex both assume.
    if (row.constant < 0) {
      row.constant = -row.constant;
      for (const [symbol, value] of row.cells) row.cells.set(symbol, -value);
    }
    return { row, tag };
  };

  /**
   * Which symbol of `row` should become basic.
   *
   * An external variable first — a row that can be solved for one of the
   * caller's own unknowns needs no artificial variable at all. Otherwise a
   * slack or error with a negative coefficient, which is the one that can
   * grow from zero without making the row's constant negative.
   */
  const chooseSubject = (row: Row, tag: Tag): Sym => {
    for (const symbol of row.cells.keys()) {
      if (kindOf(symbol) === Kind.External) return symbol;
    }
    if (isPivotable(tag.marker) && (row.cells.get(tag.marker) ?? 0) < 0) return tag.marker;
    if (tag.other !== null && isPivotable(tag.other)
      && (row.cells.get(tag.other) ?? 0) < 0) return tag.other;
    return 0;
  };

  /** Substitute `row` for `symbol` everywhere, including the objective. */
  const substituteEverywhere = (symbol: Sym, row: Row): void => {
    // A substitution can leave a basic variable holding a negative value,
    // which `dualOptimize` finds by scanning — so nothing is recorded here.
    for (const other of rows.values()) substituteOut(other, symbol, row);
    substituteOut(objective, symbol, row);
    if (artificial !== null) substituteOut(artificial, symbol, row);
  };

  /**
   * Add a row that cannot be solved for any of its own symbols, by minimizing
   * an artificial variable and checking it reaches zero.
   *
   * This is the case where the new constraint says something about symbols
   * that are all already basic — the row has no free symbol to own it. If the
   * artificial variable can be driven to zero the constraint is consistent;
   * if it cannot, the required set contradicts itself.
   */
  const addWithArtificialVariable = (row: Row): boolean => {
    const art = newSymbol(Kind.Slack);
    rows.set(art, copyRow(row));
    artificial = copyRow(row);

    optimize(artificial);
    const success = nearZero(artificial.constant);
    artificial = null;

    const owned = rows.get(art);
    if (owned !== undefined) {
      rows.delete(art);
      /* istanbul ignore next — a guard from the canonical algorithm. No system
         reachable through this API has produced an empty row here: `add`
         intercepts an all-marker row at `chooseSubject` before the artificial
         variable is ever introduced. Kept rather than deleted, because
         removing a guard on the strength of not having reached it is how a
         solver acquires a silent wrong answer. */
      if (owned.cells.size === 0) return success;
      const entering = anyPivotable(owned);
      /* istanbul ignore next — same: an all-dummy row is caught earlier, so
         this is the published algorithm's belt to its own braces. */
      if (entering === 0) return false;
      solveForPair(owned, art, entering);
      substituteEverywhere(entering, owned);
      rows.set(entering, owned);
    }

    // The artificial variable is gone from the basis; strip it from every row.
    for (const other of rows.values()) other.cells.delete(art);
    objective.cells.delete(art);
    return success;
  };

  const anyPivotable = (row: Row): Sym => {
    for (const symbol of row.cells.keys()) {
      if (isPivotable(symbol)) return symbol;
    }
    /* istanbul ignore next — only reached from the all-dummy case above,
       which `add` intercepts first. */
    return 0;
  };

  /**
   * The primal simplex: drive `target` to its minimum.
   *
   * While some symbol has a negative coefficient in the objective, bringing
   * it into the basis lowers the objective. Which basic symbol leaves is
   * decided by the ratio test — the one that would hit zero first, because
   * going past it would make a value negative and the solution infeasible.
   */
  const optimize = (target: Row): void => {
    for (let guard = 0; ; guard++) {
      /* istanbul ignore next — a pivot that neither lowers the objective nor
         changes the basis cannot happen with Bland-style tie-breaking; the
         ceiling is here so a float pathology is an error and not a hang, the
         same lesson as the NaN loop in v1.9.5. */
      if (guard > 100000) {
        throw new SolverError('ANSIMAX_SOLVER_CYCLE: the simplex did not converge');
      }
      const entering = enteringSymbol(target);
      if (entering === 0) return;
      const leaving = leavingSymbol(entering);
      /* istanbul ignore next — unreachable, and provably so rather than
         merely untested: the objective is a sum of error variables with
         positive weights, and an error variable is never negative, so the
         objective is bounded below by zero and cannot run away. A system that
         cannot be solved is over-constrained, which `add` reports as
         unsatisfiable. The throw stands in case a future change puts a
         negative weight in the objective, which would make this reachable
         and would want saying out loud. */
      if (leaving === 0) {
        throw new SolverError(
          'ANSIMAX_SOLVER_UNBOUNDED: the objective can be lowered without limit — '
          + 'something is missing an upper bound',
        );
      }
      const row = rows.get(leaving) as Row;
      rows.delete(leaving);
      solveForPair(row, leaving, entering);
      substituteEverywhere(entering, row);
      rows.set(entering, row);
    }
  };

  /** The first symbol whose coefficient in `target` is negative. */
  const enteringSymbol = (target: Row): Sym => {
    for (const [symbol, value] of target.cells) {
      if (!isDummy(symbol) && value < -EPSILON) return symbol;
    }
    return 0;
  };

  /** The basic symbol that `entering` would push to zero first. */
  const leavingSymbol = (entering: Sym): Sym => {
    let ratio = Number.POSITIVE_INFINITY;
    let found: Sym = 0;
    for (const [basic, row] of rows) {
      if (kindOf(basic) === Kind.External) continue;
      const coefficient = row.cells.get(entering);
      if (coefficient === undefined || coefficient >= 0) continue;
      const candidate = -row.constant / coefficient;
      if (candidate < ratio) {
        ratio = candidate;
        found = basic;
      }
    }
    return found;
  };

  /**
   * The dual simplex: restore feasibility after a constant changed.
   *
   * A suggestion or a removal can leave a basic symbol holding a negative
   * value, which is not a solution at all. For each such row, bring in the
   * symbol that raises the objective least per unit — the dual of the primal
   * ratio test, and the step that makes an edit cost a few pivots instead of
   * a solve.
   */
  const dualOptimize = (): void => {
    for (let guard = 0; ; guard++) {
      /* istanbul ignore next — same ceiling, same reason as in `optimize`. */
      if (guard > 100000) {
        throw new SolverError('ANSIMAX_SOLVER_CYCLE: the dual simplex did not converge');
      }
      let leaving: Sym = 0;
      let row: Row | undefined;
      for (const [basic, candidate] of rows) {
        if (kindOf(basic) !== Kind.External && candidate.constant < -EPSILON) {
          leaving = basic;
          row = candidate;
          break;
        }
      }
      if (leaving === 0 || row === undefined) return;

      const entering = dualEnteringSymbol(row);
      /* istanbul ignore next — a negative row with no admissible entering
         symbol would mean the tableau is inconsistent, which `add` has
         already ruled out before any suggestion can reach here. */
      if (entering === 0) {
        throw new SolverError('ANSIMAX_SOLVER_INFEASIBLE: the system cannot be made feasible');
      }
      rows.delete(leaving);
      solveForPair(row, leaving, entering);
      substituteEverywhere(entering, row);
      rows.set(entering, row);
    }
  };

  /** Of the symbols in an infeasible row, the cheapest to bring in. */
  const dualEnteringSymbol = (row: Row): Sym => {
    let ratio = Number.POSITIVE_INFINITY;
    let found: Sym = 0;
    for (const [symbol, value] of row.cells) {
      if (isDummy(symbol) || value <= 0) continue;
      const candidate = (objective.cells.get(symbol) ?? 0) / value;
      if (candidate < ratio) {
        ratio = candidate;
        found = symbol;
      }
    }
    return found;
  };

  const add = (constraint: Constraint): void => {
    if (constraint === null || typeof constraint !== 'object' || !('expression' in constraint)) {
      throw new SolverError('ANSIMAX_SOLVER_CONSTRAINT: not a constraint');
    }
    if (tags.has(constraint.id)) {
      throw new SolverError(
        'ANSIMAX_SOLVER_DUPLICATE: this constraint is already in the system',
      );
    }
    const { row, tag } = createRow(constraint);
    let subject = chooseSubject(row, tag);

    if (subject === 0 && allDummies(row)) {
      // Nothing but markers left. The constraint is either trivially true or
      // flatly false, and the constant says which.
      if (!nearZero(row.constant)) throw new UnsatisfiableError(constraint);
      subject = tag.marker;
    }

    if (subject === 0) {
      if (!addWithArtificialVariable(row)) throw new UnsatisfiableError(constraint);
    } else {
      solveForSymbol(row, subject);
      substituteEverywhere(subject, row);
      rows.set(subject, row);
    }

    tags.set(constraint.id, tag);
    optimize(objective);
  };

  const allDummies = (row: Row): boolean => {
    for (const symbol of row.cells.keys()) {
      if (!isDummy(symbol)) return false;
    }
    return true;
  };

  const remove = (constraint: Constraint): boolean => {
    const tag = tags.get(constraint.id);
    if (tag === undefined) return false;
    tags.delete(constraint.id);

    // Take the constraint's error variables out of the objective, so what is
    // minimized from here on no longer mentions it.
    //
    // Only the *error* symbols: a required inequality's marker is a slack,
    // which was never weighted in the objective at all, and subtracting a
    // weight for it leaves a coefficient so negative that the simplex drives
    // that slack up without bound and reports the system unbounded. Which
    // kind a symbol is, is the whole answer here.
    if (kindOf(tag.marker) === Kind.Error) {
      removeFromObjective(tag.marker, constraint.strength);
    }
    if (tag.other !== null && kindOf(tag.other) === Kind.Error) {
      removeFromObjective(tag.other, constraint.strength);
    }

    const owned = rows.get(tag.marker);
    if (owned !== undefined) {
      rows.delete(tag.marker);
    } else {
      // The marker is non-basic, so it appears in other rows. Pivot it out of
      // the one where doing so is most numerically stable: the row whose
      // ratio is smallest, preferring an external variable's row last since
      // those are the values the caller reads.
      const leaving = markerLeavingSymbol(tag.marker);
      /* istanbul ignore next — a tagged constraint always leaves its marker
         somewhere in the tableau, so this cannot be reached from `add`. */
      if (leaving === 0) {
        throw new SolverError('ANSIMAX_SOLVER_MARKER: the constraint left no trace to remove');
      }
      const row = rows.get(leaving) as Row;
      rows.delete(leaving);
      solveForPair(row, leaving, tag.marker);
      substituteEverywhere(tag.marker, row);
    }

    optimize(objective);
    return true;
  };

  const removeFromObjective = (symbol: Sym, weight: number): void => {
    const row = rows.get(symbol);
    if (row !== undefined) addRow(objective, row, -weight);
    else insertSymbol(objective, symbol, -weight);
  };

  /**
   * Which row to pivot a marker out of.
   *
   * The first two passes prefer rows owned by a slack or error variable,
   * because pivoting there does not disturb a value the caller reads. Only if
   * there is no such row does an external variable's row get used.
   */
  const markerLeavingSymbol = (marker: Sym): Sym => {
    let firstRatio = Number.POSITIVE_INFINITY;
    let secondRatio = Number.POSITIVE_INFINITY;
    let first: Sym = 0;
    let second: Sym = 0;
    let third: Sym = 0;

    for (const [basic, row] of rows) {
      const coefficient = row.cells.get(marker);
      if (coefficient === undefined) continue;
      if (kindOf(basic) === Kind.External) {
        third = basic;
      } else if (coefficient < 0) {
        const ratio = -row.constant / coefficient;
        if (ratio < firstRatio) {
          firstRatio = ratio;
          first = basic;
        }
      } else {
        const ratio = row.constant / coefficient;
        if (ratio < secondRatio) {
          secondRatio = ratio;
          second = basic;
        }
      }
    }
    if (first !== 0) return first;
    if (second !== 0) return second;
    return third;
  };

  const edit = (target: Variable, editStrength: Strength = Strength.Strong): void => {
    if (edits.has(target.id)) {
      throw new SolverError('ANSIMAX_SOLVER_EDITING: that variable is already being edited');
    }
    const weight = Number.isFinite(editStrength) && editStrength > 0
      ? editStrength
      : Strength.Strong;
    if (weight >= Strength.Required) {
      throw new SolverError(
        'ANSIMAX_SOLVER_EDIT_STRENGTH: an edit cannot be required — a value that may not '
        + 'yield is an equality, which `add` already expresses',
      );
    }
    // An edit is an equality at the given strength, held in the system so its
    // constant can be changed without touching anything else.
    const constraint = {
      expression: {
        terms: new Map([[target.id, { variable: target, coefficient: 1 }]]),
        constant: 0,
      },
      relation: Relation.Eq,
      strength: weight,
      id: -target.id - 1,
    } as Constraint;
    add(constraint);
    edits.set(target.id, {
      tag: tags.get(constraint.id) as Tag,
      constraint,
      constant: 0,
    });
  };

  const stopEdit = (target: Variable): boolean => {
    const info = edits.get(target.id);
    if (info === undefined) return false;
    remove(info.constraint);
    edits.delete(target.id);
    return true;
  };

  const suggest = (target: Variable, value: number): void => {
    const info = edits.get(target.id);
    if (info === undefined) {
      throw new SolverError(
        'ANSIMAX_SOLVER_NOT_EDITING: call edit() before suggesting a value for a variable',
      );
    }
    if (!Number.isFinite(value)) {
      throw new SolverError('ANSIMAX_SOLVER_SUGGEST: a suggested value must be finite');
    }
    const delta = value - info.constant;
    info.constant = value;

    // Moving the edit's target means shifting its row's constant — and the
    // constants of every row that still mentions its error variables. That is
    // the whole of an edit: no row is rebuilt, only re-balanced.
    const marker = rows.get(info.tag.marker);
    if (marker !== undefined) {
      marker.constant -= delta;
    } else {
      const other = info.tag.other === null ? undefined : rows.get(info.tag.other);
      if (other !== undefined) {
        other.constant += delta;
      } else {
        // Neither of the edit's own symbols is basic, so the shift has to be
        // pushed through every row that still mentions the marker.
        for (const row of rows.values()) {
          const coefficient = row.cells.get(info.tag.marker);
          if (coefficient === undefined) continue;
          row.constant += coefficient * delta;
        }
      }
    }
    dualOptimize();
  };

  const update = (): void => {
    for (const [symbol, target] of variables) {
      const row = rows.get(symbol);
      target.value = row === undefined ? 0 : row.constant;
    }
  };

  return {
    add,
    addAll(constraints: readonly Constraint[]): void {
      for (const constraint of constraints) add(constraint);
    },
    remove,
    has(constraint: Constraint): boolean {
      return tags.has(constraint.id);
    },
    edit,
    stopEdit,
    suggest,
    update,
    get size(): number {
      return tags.size;
    },
  };
};

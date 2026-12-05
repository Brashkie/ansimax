/**
 * ansimax/solver — constraint-based layout, Phase 14.
 *
 * @module
 * @since 1.10.3
 */

export { variable, sum, times, minus, constrain, Relation, Strength, strength } from './expression.js';
export type { Variable, Expression, Term, Constraint } from './expression.js';
export { createSolver, UnsatisfiableError, SolverError } from './solver.js';
export type { Solver } from './solver.js';
export { solveSizes } from './layout.js';
export type { SizeItem, SizeRequest, SizeResult } from './layout.js';

import { variable as _variable, sum as _sum, times as _times, minus as _minus, constrain as _constrain, strength as _strength } from './expression.js';
import { createSolver as _createSolver } from './solver.js';
import { solveSizes as _solveSizes } from './layout.js';

/** Namespace form, for the default export. */
export const solver = {
  create: _createSolver,
  variable: _variable,
  constrain: _constrain,
  sum: _sum,
  times: _times,
  minus: _minus,
  strength: _strength,
  sizes: _solveSizes,
};

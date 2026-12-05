/**
 * ansimax/solver/layout — sizing a strip of panels, Phase 14.
 *
 * The common case, so that reaching for the solver directly is a choice
 * rather than a tax. Give it a total, a gap and a list of items with minimums,
 * maximums and preferences, and it answers with a size for each.
 *
 * What this buys over dividing the width by hand is not arithmetic, it is
 * *arbitration*. Three panels that each want 40 columns in a terminal 80 wide
 * cannot all have what they want, and the interesting question is which of
 * them gives and by how much. Expressed as constraints, that question has one
 * answer and the solver finds it: minimums are required and therefore never
 * violated, preferences are weighted and therefore missed in proportion, and
 * the leftover is distributed by weight rather than by position in the array.
 *
 * Anything this does not express — a panel that must be exactly twice
 * another, two panels that must stay equal however the window moves, a
 * sidebar pinned to a third of the width but never past 30 columns — is
 * `createSolver` with three lines of {@link constrain}. This is the shortcut,
 * not the ceiling.
 *
 * @module
 * @since 1.10.3
 */

import { constrain, sum, times, variable, Strength } from './expression.js';
import type { Variable } from './expression.js';
import { createSolver } from './solver.js';

/** One panel to size. */
export interface SizeItem {
  /** How the result names this item. */
  id: string;
  /** Never smaller than this. Required, so it always holds. Default `0`. */
  min?: number;
  /** Never larger than this. Required when given. */
  max?: number;
  /** The size it would like. A preference, weighted by `weight`. */
  prefer?: number;
  /**
   * Share of the leftover space, and how hard `prefer` pulls. Default `1`.
   *
   * Two items with weights 1 and 3 split what is spare one part to three.
   * A weight of `0` means the item takes none of the spare room and holds its
   * preference only as far as nothing else needs the space.
   */
  weight?: number;
}

/** What to fit them into. */
export interface SizeRequest {
  /** Columns (or rows) available in all, gaps included. */
  total: number;
  /** Blank cells between items. Default `0`. */
  gap?: number;
  items: readonly SizeItem[];
}

/** The size settled on for each item. */
export interface SizeResult {
  /** Size per item id, in the order they were given. */
  sizes: Map<string, number>;
  /** Space not handed to any item — zero unless every item hit its maximum. */
  slack: number;
  /** True when the minimums and gaps alone do not fit in `total`. */
  overflowed: boolean;
}

const whole = (value: number | undefined, fallback: number): number => (
  Number.isFinite(value) ? Math.trunc(value as number) : fallback
);

/**
 * Size a strip of panels to fit a total.
 *
 * Minimums are required, so they hold or the request `overflowed`. Maximums
 * are required too. Preferences are weighted and the spare room is split by
 * the same weights, which is how two panels asking for more than there is end
 * up giving ground in proportion rather than in order.
 *
 * Sizes come back whole: a terminal has no half columns, and the rounding is
 * done so the parts still add to the total rather than each being rounded on
 * its own and leaving a column unaccounted for.
 *
 * @example
 * ```js
 * import { solveSizes } from 'ansimax';
 *
 * // A sidebar that would like 30 but will take 20, and a body that takes
 * // the rest.
 * const { sizes } = solveSizes({
 *   total: 80,
 *   gap: 1,
 *   items: [
 *     { id: 'sidebar', min: 20, prefer: 30, weight: 0 },
 *     { id: 'body', min: 40, weight: 1 },
 *   ],
 * });
 * sizes.get('sidebar');   // 30
 * sizes.get('body');      // 49   — 80 less the sidebar and the gap
 * ```
 *
 * @since 1.10.3
 */
export const solveSizes = (request: SizeRequest): SizeResult => {
  const items = Array.isArray(request.items) ? request.items : [];
  const total = Math.max(0, whole(request.total, 0));
  const gap = Math.max(0, whole(request.gap, 0));
  const sizes = new Map<string, number>();

  if (items.length === 0) {
    return { sizes, slack: total, overflowed: false };
  }

  const gaps = gap * (items.length - 1);
  const available = total - gaps;

  // The minimums are required, so a total that cannot hold them is not a
  // tight fit — it is a different question, and the honest answer is to say
  // so rather than to return sizes that do not fit.
  let floor = 0;
  for (const item of items) floor += Math.max(0, whole(item.min, 0));
  if (available < floor) {
    for (const item of items) sizes.set(item.id, Math.max(0, whole(item.min, 0)));
    return { sizes, slack: 0, overflowed: true };
  }

  const solver = createSolver();
  const vars: Variable[] = [];

  for (const item of items) {
    const v = variable(item.id);
    vars.push(v);
    const min = Math.max(0, whole(item.min, 0));
    solver.add(constrain(v, '>=', min));
    if (item.max !== undefined && Number.isFinite(item.max)) {
      solver.add(constrain(v, '<=', Math.max(min, Math.trunc(item.max))));
    }
  }

  // The sizes fill what is available, less the gaps. `<=` rather than `==`
  // so that a set of maximums smaller than the total is a slack result
  // instead of an unsatisfiable one.
  solver.add(constrain(sum(...vars), '<=', available));

  // Fill the space: a strong pull on the total, so the panels take all of it
  // unless their maximums forbid it.
  solver.add(constrain(sum(...vars), '==', available, Strength.Strong));

  for (let i = 0; i < items.length; i++) {
    const item = items[i] as SizeItem;
    const v = vars[i] as Variable;
    const weight = Number.isFinite(item.weight) ? Math.max(0, item.weight as number) : 1;
    if (item.prefer !== undefined && Number.isFinite(item.prefer)) {
      // A preference is medium, so it yields to filling the strip but beats
      // the weighted share below.
      solver.add(constrain(v, '==', Math.trunc(item.prefer), Strength.Medium * (weight + 1)));
    }
    if (weight > 0) {
      // The share of the spare room: each item is weakly pulled towards its
      // slice of what is available, in proportion to its weight.
      let weightTotal = 0;
      for (const other of items) {
        weightTotal += Number.isFinite(other.weight) ? Math.max(0, other.weight as number) : 1;
      }
      const share = weightTotal > 0 ? weight / weightTotal : 0;
      solver.add(constrain(v, '==', times(available, share), Strength.Weak));
    }
  }

  solver.update();

  // Round so the parts still add up. Taking the floor of each and handing the
  // remainder out largest-fraction-first keeps the total exact, which
  // rounding each size on its own does not.
  const raw = vars.map((v) => Math.max(0, v.value));
  const floors = raw.map((value) => Math.floor(value));
  let assigned = floors.reduce((a, b) => a + b, 0);
  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  let spare = Math.min(available, Math.max(0, available - assigned));
  for (const { index } of order) {
    if (spare <= 0) break;
    const item = items[index] as SizeItem;
    const max = item.max !== undefined && Number.isFinite(item.max)
      ? Math.trunc(item.max) : Number.POSITIVE_INFINITY;
    if ((floors[index] as number) + 1 > max) continue;
    floors[index] = (floors[index] as number) + 1;
    assigned++;
    spare--;
  }

  for (let i = 0; i < items.length; i++) {
    sizes.set((items[i] as SizeItem).id, floors[i] as number);
  }
  return { sizes, slack: Math.max(0, available - assigned), overflowed: false };
};

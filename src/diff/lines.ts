/**
 * ansimax/diff/lines — which lines were added and which were taken away.
 *
 * Myers' greedy algorithm (1986): think of the two texts as the sides of a
 * grid, where a diagonal step keeps a line and the other two add or remove one.
 * A diff is a path from corner to corner, and the shortest diff the path with
 * the fewest steps that are not diagonal. Searching by number of those steps,
 * and following diagonals for free, finds it in time proportional to how much
 * changed and not to how much there is.
 *
 * @module
 * @since 1.14.1
 */

/** One line of a diff. @since 1.14.1 */
export interface DiffLine {
  kind: 'same' | 'added' | 'removed';
  text: string;
  /** Its number in the old text, from 1, or `null` when it was not there. */
  before: number | null;
  /** Its number in the new text, from 1, or `null` when it is gone. */
  after: number | null;
}

/** Past this many changes the answer is a rewrite, and is not worth finding. */
const MOST_CHANGES = 4000;

/**
 * The shortest way from one list to another, as the pairs that were kept.
 *
 * `null` when the two differ by more than {@link MOST_CHANGES}.
 */
const kept = (a: readonly string[], b: readonly string[]): [number, number][] | null => {
  const n = a.length;
  const m = b.length;
  const most = Math.min(MOST_CHANGES, n + m);
  const offset = most + 1;
  // reach[k]: how far along `a` the best path on diagonal k has come.
  const reach = new Int32Array(2 * most + 3);
  const trail: Int32Array[] = [];
  for (let d = 0; d <= most; d++) {
    trail.push(reach.slice(offset - d - 1, offset + d + 2));
    for (let k = -d; k <= d; k += 2) {
      const down = k === -d
        || (k !== d && (reach[offset + k - 1] as number) < (reach[offset + k + 1] as number));
      let x = down ? reach[offset + k + 1] as number : (reach[offset + k - 1] as number) + 1;
      while (x < n && x - k < m && a[x] === b[x - k]) x++;
      reach[offset + k] = x;
      if (x < n || x - k < m) continue;

      // Back along the trail: each step says which diagonal it came from.
      const pairs: [number, number][] = [];
      let at = n;
      let diagonal = n - m;
      for (let step = d; step >= 0; step--) {
        const was = trail[step] as Int32Array;
        const seen = (j: number): number => was[j + step + 1] as number;
        const fell = diagonal === -step
          || (diagonal !== step && seen(diagonal - 1) < seen(diagonal + 1));
        const from = step === 0 ? 0 : fell ? seen(diagonal + 1) : seen(diagonal - 1) + 1;
        while (at > from) {
          at--;
          pairs.push([at, at - diagonal]);
        }
        if (step > 0) {
          if (fell) diagonal++;
          else {
            diagonal--;
            at--;
          }
        }
      }
      return pairs.reverse();
    }
  }
  return null;
};

/**
 * The difference between two texts, line by line and in reading order.
 *
 * Unlike `diffLines`, which compares line 5 with line 5, this knows that a line
 * put in at the top moved the rest down and changed none of them.
 *
 * @example
 * ```js
 * import { diffText } from 'ansimax';
 *
 * diffText('a\nb\nc', 'a\nc\nd').map((l) => `${l.kind[0]} ${l.text}`);
 * // ['s a', 'r b', 's c', 'a d']
 * ```
 *
 * @since 1.14.1
 */
export const diffText = (before: string, after: string): DiffLine[] => {
  const a = String(before).split('\n');
  const b = String(after).split('\n');
  // What is alike at both ends takes no part in the search.
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (tail < a.length - head && tail < b.length - head
    && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;

  const out: DiffLine[] = [];
  let x = 0;
  let y = 0;
  const upTo = (toA: number, toB: number): void => {
    for (; x < toA; x++) out.push({ kind: 'removed', text: a[x] as string, before: x + 1, after: null });
    for (; y < toB; y++) out.push({ kind: 'added', text: b[y] as string, before: null, after: y + 1 });
  };
  const keep = (): void => {
    out.push({ kind: 'same', text: a[x] as string, before: x + 1, after: y + 1 });
    x++;
    y++;
  };

  while (x < head) keep();
  const middle = kept(a.slice(head, a.length - tail), b.slice(head, b.length - tail)) ?? [];
  for (const [i, j] of middle) {
    upTo(head + i, head + j);
    keep();
  }
  upTo(a.length - tail, b.length - tail);
  while (x < a.length) keep();
  return out;
};

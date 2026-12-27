/** `diffText`: applied it gives the new text, and no diff is shorter. */
import { diffText } from '../index.js';

/** The longest common subsequence, by the table: slow, and beyond doubt. */
const longest = (a: string[], b: string[]): number => {
  const row = new Array<number>(b.length + 1).fill(0);
  for (const x of a) {
    let before = 0;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j] as number;
      row[j] = x === b[j - 1] ? before + 1 : Math.max(above, row[j - 1] as number);
      before = above;
    }
  }
  return row[b.length] as number;
};

describe('diffText (v1.14.1)', () => {
  it('knows that a line put in at the top changed none of the rest', () => {
    expect(diffText('a\nb', 'new\na\nb')).toEqual([
      { kind: 'added', text: 'new', before: null, after: 1 },
      { kind: 'same', text: 'a', before: 1, after: 2 },
      { kind: 'same', text: 'b', before: 2, after: 3 },
    ]);
    expect(diffText('same', 'same').every((l) => l.kind === 'same')).toBe(true);
  });

  it('is the shortest there is, over random texts', () => {
    let seed = 7;
    const random = (n: number): number => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed % n;
    };
    for (let round = 0; round < 400; round++) {
      const make = (): string[] => Array.from({ length: 1 + random(14) }, () => 'abcd'[random(4)] as string);
      const [a, b] = [make(), make()];
      const diff = diffText(a.join('\n'), b.join('\n'));
      expect(diff.filter((l) => l.kind !== 'added').map((l) => l.text)).toEqual(a);
      expect(diff.filter((l) => l.kind !== 'removed').map((l) => l.text)).toEqual(b);
      expect(diff.filter((l) => l.kind === 'same')).toHaveLength(longest(a, b));
    }
  });

  it('calls two texts with nothing in common a rewrite, without looking for more', () => {
    const many = (mark: string): string => Array.from({ length: 2600 }, (_, i) => mark + i).join('\n');
    const diff = diffText(many('a'), many('b'));
    expect(diff).toHaveLength(5200);
    expect(diff[0]?.kind).toBe('removed');
    expect(diff[5199]?.kind).toBe('added');
  });
});

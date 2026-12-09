import { layoutTree, nodeAt, walkSpecs } from '../tui/index.js';
import { stripAnsi } from '../utils/helpers.js';
import type { LaidOutNode, NodeSpec } from '../tui/index.js';

// ─────────────────────────────────────────────
//  Phase 9 — the component tree (v1.10.2)
//
//  Every assertion here is about the relationship between two things the
//  module produces at once: the frame it draws, and the rectangle it claims
//  each node landed in. Either alone is easy to get right; it is the agreement
//  between them that mouse hit-testing depends on, and the only bug this
//  module has had so far was exactly that agreement breaking.
// ─────────────────────────────────────────────

const size = { width: 20, height: 8 };

const ids = (nodes: readonly LaidOutNode[]): (string | undefined)[] =>
  nodes.map((n) => n.spec.id);

const rectOf = (
  result: { nodes: LaidOutNode[] }, id: string,
): { x: number; y: number; width: number; height: number } => {
  const found = result.nodes.find((n) => n.spec.id === id);
  if (!found) throw new Error(`no node ${id}`);
  return found.rect;
};

/**
 * Read the frame back at a node's rectangle.
 *
 * This is the check that matters: a rectangle is only correct if the text it
 * names is actually there, so the tests compare against the frame rather than
 * against arithmetic they repeat from the implementation.
 */
const textAt = (lines: readonly string[], rect: { x: number; y: number; width: number; height: number }): string[] => {
  const out: string[] = [];
  for (let row = rect.y; row < rect.y + rect.height; row++) {
    const line = stripAnsi(lines[row] ?? '');
    out.push(line.slice(rect.x, rect.x + rect.width));
  }
  return out;
};

describe('layoutTree (v1.10.2)', () => {
  it('draws a lone node and reports its own box', () => {
    const result = layoutTree({ id: 'solo', view: () => ['ab', 'cde'] }, size, null);
    expect(result.lines).toEqual(['ab', 'cde']);
    expect(rectOf(result, 'solo')).toEqual({ x: 0, y: 0, width: 3, height: 2 });
    expect(result.focusable).toEqual([]);
  });

  it('stacks children top to bottom for rows, with the gap', () => {
    const result = layoutTree({
      id: 'root', view: () => 'HEAD', layout: 'rows', gap: 1,
      children: [
        { id: 'a', view: () => ['aa', 'aa'] },
        { id: 'b', view: () => 'bbbb' },
      ],
    }, size, null);

    expect(result.lines).toEqual(['HEAD', 'aa  ', 'aa  ', '    ', 'bbbb']);
    expect(rectOf(result, 'a')).toEqual({ x: 0, y: 1, width: 2, height: 2 });
    expect(rectOf(result, 'b')).toEqual({ x: 0, y: 4, width: 4, height: 1 });
    // the rectangles name the right text
    expect(textAt(result.lines, rectOf(result, 'a'))).toEqual(['aa', 'aa']);
    expect(textAt(result.lines, rectOf(result, 'b'))).toEqual(['bbbb']);
  });

  it('places children side by side for columns, with the gap', () => {
    const result = layoutTree({
      id: 'root', layout: 'columns', gap: 2,
      children: [
        { id: 'a', view: () => ['aa', 'aa'] },
        { id: 'b', view: () => 'bbbb' },
      ],
    }, size, null);

    expect(result.lines).toEqual(['aa  bbbb', 'aa      ']);
    expect(rectOf(result, 'a').x).toBe(0);
    expect(rectOf(result, 'b').x).toBe(4);
    expect(textAt(result.lines, rectOf(result, 'b'))).toEqual(['bbbb']);
  });

  it('defaults to rows, and treats an unknown layout as rows', () => {
    const children: NodeSpec[] = [{ view: () => 'one' }, { view: () => 'two' }];
    const implicit = layoutTree({ children }, size, null);
    const bogus = layoutTree(
      { children, layout: 'diagonal' as unknown as 'rows' }, size, null,
    );
    expect(implicit.lines).toEqual(['one', 'two']);
    expect(bogus.lines).toEqual(implicit.lines);
  });

  it('measures by visible width, not by string length', () => {
    const result = layoutTree({
      layout: 'columns',
      children: [
        { id: 'colored', view: () => '\x1b[31mred\x1b[39m' },
        { id: 'after', view: () => 'X' },
      ],
    }, size, null);

    // 'red' is three cells however many bytes of SGR wrap it
    expect(rectOf(result, 'colored').width).toBe(3);
    expect(rectOf(result, 'after').x).toBe(3);
    expect(stripAnsi(result.lines[0] as string)).toBe('redX');
  });

  it('gives a node that drew nothing no space at all, in either axis', () => {
    // The regression: `hsplit` renders an empty block as one blank row while
    // `vsplit` gives it no columns, so a child that drew nothing used to push
    // every later sibling one row down from its own rectangle.
    const rows = layoutTree({
      layout: 'rows',
      children: [
        { id: 'top', view: () => 'TOP' },
        { id: 'hidden', view: () => '' },
        { id: 'bottom', view: () => 'BOT' },
      ],
    }, size, null);

    expect(rows.lines).toEqual(['TOP', 'BOT']);
    expect(rectOf(rows, 'hidden')).toEqual({ x: 0, y: 1, width: 0, height: 0 });
    expect(rectOf(rows, 'bottom').y).toBe(1);
    expect(textAt(rows.lines, rectOf(rows, 'bottom'))).toEqual(['BOT']);
    // and the click lands on the node the text belongs to
    expect(nodeAt(rows.nodes, 1, 1)?.spec.id).toBe('bottom');

    const columns = layoutTree({
      layout: 'columns',
      children: [
        { id: 'l', view: () => 'LL' },
        { id: 'gone', view: () => [] },
        { id: 'r', view: () => 'RR' },
      ],
    }, size, null);
    expect(columns.lines).toEqual(['LLRR']);
    expect(rectOf(columns, 'r').x).toBe(2);
    expect(nodeAt(columns.nodes, 3, 0)?.spec.id).toBe('r');
  });

  it('eats the gap of a child that drew nothing', () => {
    const result = layoutTree({
      layout: 'rows', gap: 1,
      children: [
        { id: 'a', view: () => 'A' },
        { id: 'skip', view: () => '' },
        { id: 'b', view: () => 'B' },
      ],
    }, size, null);
    // one gap, not two: the invisible child brings no blank row of its own
    expect(result.lines).toEqual(['A', ' ', 'B']);
    expect(rectOf(result, 'b').y).toBe(2);
  });

  it('falls back to no gap for a gap that is not a number, and clamps a negative one', () => {
    const run = (gap: unknown): string[] => layoutTree({
      layout: 'rows', gap: gap as number,
      children: [{ view: () => 'A' }, { view: () => 'B' }],
    }, size, null).lines;

    expect(run(Number.NaN)).toEqual(['A', 'B']);
    expect(run(Number.POSITIVE_INFINITY)).toEqual(['A', 'B']);
    expect(run('2')).toEqual(['A', 'B']);
    expect(run(undefined)).toEqual(['A', 'B']);
    expect(run(-5)).toEqual(['A', 'B']);
    expect(run(1.9)).toEqual(['A', ' ', 'B']);   // truncated, not rounded
  });

  it('ignores a view that returns neither a string nor an array', () => {
    const result = layoutTree({
      layout: 'rows',
      children: [
        { id: 'junk', view: () => 42 as unknown as string },
        { id: 'real', view: () => 'ok' },
      ],
    }, size, null);
    expect(result.lines).toEqual(['ok']);
    expect(rectOf(result, 'junk')).toEqual({ x: 0, y: 0, width: 0, height: 0 });
  });

  it('draws children of a node that has no view of its own', () => {
    const result = layoutTree({
      id: 'bare', children: [{ id: 'kid', view: () => 'hi' }],
    }, size, null);
    expect(result.lines).toEqual(['hi']);
    expect(rectOf(result, 'bare')).toEqual({ x: 0, y: 0, width: 2, height: 1 });
  });

  it('reports an empty tree as an empty frame', () => {
    const result = layoutTree({ id: 'nothing' }, size, null);
    expect(result.lines).toEqual([]);
    expect(rectOf(result, 'nothing')).toEqual({ x: 0, y: 0, width: 0, height: 0 });
    expect(nodeAt(result.nodes, 0, 0)).toBeNull();
  });

  it('treats a children value that is not an array as no children', () => {
    const result = layoutTree(
      { view: () => 'alone', children: 'nope' as unknown as NodeSpec[] }, size, null,
    );
    expect(result.lines).toEqual(['alone']);
  });

  it('hands each view its focus state and the frame size', () => {
    const seen: string[] = [];
    const spy = (id: string): NodeSpec => ({
      id,
      focusable: true,
      view: (ctx) => {
        seen.push(`${id}:${ctx.focused}:${ctx.width}x${ctx.height}`);
        return id;
      },
    });
    layoutTree({ children: [spy('a'), spy('b')] }, { width: 11, height: 4 }, 'b');
    expect(seen).toEqual(['a:false:11x4', 'b:true:11x4']);
  });

  it('never calls a node focused when it has no id', () => {
    let focused: boolean | null = null;
    layoutTree(
      { focusable: true, view: (ctx) => { focused = ctx.focused; return 'x'; } },
      size,
      null,
    );
    expect(focused).toBe(false);
  });

  it('collects focusable nodes in tree order, parents before children', () => {
    const result = layoutTree({
      id: 'root', focusable: true,
      children: [
        { id: 'a', focusable: true },
        { id: 'plain' },
        {
          id: 'b', focusable: true,
          children: [{ id: 'b1', focusable: true }, { id: 'b2', focusable: false }],
        },
      ],
    }, size, null);

    expect(ids(result.focusable)).toEqual(['root', 'a', 'b', 'b1']);
    expect(ids(result.nodes)).toEqual(['root', 'a', 'plain', 'b', 'b1', 'b2']);
  });

  it('records the parent link and the depth of every node', () => {
    const result = layoutTree({
      id: 'root', children: [{ id: 'mid', children: [{ id: 'leaf', view: () => 'l' }] }],
    }, size, null);

    const leaf = result.nodes.find((n) => n.spec.id === 'leaf') as LaidOutNode;
    expect(leaf.depth).toBe(2);
    expect(leaf.parent?.spec.id).toBe('mid');
    expect(leaf.parent?.parent?.spec.id).toBe('root');
    expect(result.nodes[0]?.parent).toBeNull();
    expect(result.nodes[0]?.children.map((c) => c.spec.id)).toEqual(['mid']);
  });

  it('grows a parent box to hold its children', () => {
    const result = layoutTree({
      id: 'root', view: () => 'hi',
      children: [{ view: () => 'a much longer child line' }],
    }, size, null);
    expect(rectOf(result, 'root')).toEqual({
      x: 0, y: 0, width: 'a much longer child line'.length, height: 2,
    });
  });

  it('nests three levels and keeps every rectangle honest', () => {
    const result = layoutTree({
      id: 'root', layout: 'columns', gap: 1,
      children: [
        { id: 'left', view: () => ['L1', 'L2'] },
        {
          id: 'right', layout: 'rows',
          children: [
            { id: 'r-top', view: () => 'TOP' },
            { id: 'r-bottom', view: () => 'BTM' },
          ],
        },
      ],
    }, size, null);

    for (const id of ['left', 'right', 'r-top', 'r-bottom']) {
      const rect = rectOf(result, id);
      const expected: Record<string, string[]> = {
        left: ['L1', 'L2'],
        right: ['TOP', 'BTM'],
        'r-top': ['TOP'],
        'r-bottom': ['BTM'],
      };
      expect(textAt(result.lines, rect)).toEqual(expected[id]);
    }
  });
});

describe('nodeAt (v1.10.2)', () => {
  const tree = layoutTree({
    id: 'root', layout: 'rows',
    children: [
      { id: 'a', view: () => 'aaaa' },
      { id: 'b', view: () => ['bb', 'bb'] },
    ],
  }, size, null);

  it('finds the deepest node under a point', () => {
    expect(nodeAt(tree.nodes, 0, 0)?.spec.id).toBe('a');
    expect(nodeAt(tree.nodes, 1, 1)?.spec.id).toBe('b');
    expect(nodeAt(tree.nodes, 1, 2)?.spec.id).toBe('b');
  });

  it('falls back to a parent where no child covers the point', () => {
    // row 0 is 'aaaa' (4 wide); 'b' is only 2 wide, so x=3 on row 1 is the
    // root's box and nothing narrower
    expect(nodeAt(tree.nodes, 3, 1)?.spec.id).toBe('root');
  });

  it('returns null outside the frame, including on the exclusive edge', () => {
    expect(nodeAt(tree.nodes, 4, 0)).toBeNull();   // width 4 → last column is 3
    expect(nodeAt(tree.nodes, 0, 3)).toBeNull();   // height 3 → last row is 2
    expect(nodeAt(tree.nodes, -1, 0)).toBeNull();
    expect(nodeAt(tree.nodes, 0, -1)).toBeNull();
    expect(nodeAt([], 0, 0)).toBeNull();
  });

  it('skips a node with an empty box even when the point is at its origin', () => {
    const result = layoutTree({
      id: 'root', layout: 'rows',
      children: [{ id: 'ghost', view: () => '' }, { id: 'real', view: () => 'x' }],
    }, size, null);
    expect(nodeAt(result.nodes, 0, 0)?.spec.id).toBe('real');
  });
});

describe('walkSpecs (v1.10.2)', () => {
  it('visits every spec, parents before children', () => {
    const seen: (string | undefined)[] = [];
    walkSpecs({
      id: 'root',
      children: [
        { id: 'a' },
        { id: 'b', children: [{ id: 'b1' }, { id: 'b2' }] },
        { id: 'c' },
      ],
    }, (spec) => seen.push(spec.id));
    expect(seen).toEqual(['root', 'a', 'b', 'b1', 'b2', 'c']);
  });

  it('visits a lone spec, and one whose children is not an array', () => {
    const seen: (string | undefined)[] = [];
    walkSpecs({ id: 'only' }, (s) => seen.push(s.id));
    walkSpecs({ id: 'odd', children: null as unknown as NodeSpec[] }, (s) => seen.push(s.id));
    expect(seen).toEqual(['only', 'odd']);
  });

  it('reaches a node that draws nothing, which is why mounting uses it', () => {
    const seen: (string | undefined)[] = [];
    walkSpecs({ children: [{ id: 'invisible', view: () => '' }] }, (s) => seen.push(s.id));
    expect(seen).toEqual([undefined, 'invisible']);
  });
});

describe('layoutTree — a node records what it drew (v1.11.0)', () => {
  // Recorded during the layout rather than recoverable afterwards, because
  // the alternative is calling `view` a second time — which doubles every
  // side effect inside it. `createInspector` reads this to tell a node that
  // re-rendered with new content from one that re-rendered for nothing.
  it('carries the node own lines, excluding its children', () => {
    const result = layoutTree({
      layout: 'rows',
      view: () => 'parent',
      children: [{ view: () => 'child' }],
    }, { width: 20, height: 10 }, null);
    expect(result.nodes[0]?.own).toEqual(['parent']);
    expect(result.nodes[1]?.own).toEqual(['child']);
  });

  it('is empty for a node with no view', () => {
    const result = layoutTree({ children: [{ view: () => 'x' }] }, { width: 20, height: 4 }, null);
    expect(result.nodes[0]?.own).toEqual([]);
  });

  it('splits a multi-line view into its lines', () => {
    const result = layoutTree({ view: () => 'a\nb\nc' }, { width: 20, height: 4 }, null);
    expect(result.nodes[0]?.own).toEqual(['a', 'b', 'c']);
  });

  it('agrees with the rectangle it produced', () => {
    const result = layoutTree({ view: () => 'hello' }, { width: 20, height: 4 }, null);
    const node = result.nodes[0];
    expect(node?.own).toHaveLength(node?.rect.height as number);
  });

  it('records what the view returned, not what the frame shows', () => {
    // A node's own lines are its own: a sibling drawn beside it does not
    // appear in them.
    const result = layoutTree({
      layout: 'columns',
      children: [{ view: () => 'left' }, { view: () => 'right' }],
    }, { width: 40, height: 4 }, null);
    expect(result.nodes[1]?.own).toEqual(['left']);
    expect(result.nodes[2]?.own).toEqual(['right']);
  });
});

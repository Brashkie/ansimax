import { layoutTree, type NodeSpec } from '../tui/component.js';
import {
  borderStyleOf, drawChrome, edgesOf, fitToBox, fixedOf, fractionOf, solveLayout, usesSizing,
  type LayoutNodeInput,
} from '../tui/layout.js';

const rows = (spec: NodeSpec, width = 40, height = 10): string[] =>
  layoutTree(spec, { width, height }, null).lines.map((line) => line.trimEnd());

const boxesOf = (spec: NodeSpec, width = 40, height = 10): string[] =>
  layoutTree(spec, { width, height }, null).nodes
    .map((n) => `${n.spec.id ?? '-'} ${n.rect.x},${n.rect.y} ${n.rect.width}x${n.rect.height}`);

const node = (
  spec: LayoutNodeInput['spec'],
  children: LayoutNodeInput[] = [],
  intrinsic = { width: 0, height: 0 },
): LayoutNodeInput => ({ spec, children, intrinsic });

describe('usesSizing — the switch (v1.13.0)', () => {
  it('is false for a tree that declares none of it', () => {
    // The guarantee: a pre-1.13 tree takes the old path, so its output cannot
    // have changed.
    expect(usesSizing({ children: [{ children: [{}] }] })).toBe(false);
    expect(usesSizing({})).toBe(false);
    expect(usesSizing(null as unknown as Record<string, never>)).toBe(false);
  });

  it('is true for any of the sizing properties, at any depth', () => {
    for (const spec of [
      { width: 10 }, { height: '1fr' as const }, { minWidth: 2 }, { maxWidth: 2 },
      { minHeight: 2 }, { maxHeight: 2 }, { padding: 1 }, { border: true },
      { overflow: 'hidden' as const },
    ]) {
      expect(usesSizing(spec)).toBe(true);
      expect(usesSizing({ children: [{ children: [spec] }] })).toBe(true);
    }
  });
});

describe('size values (v1.13.0)', () => {
  it('reads a fixed size', () => {
    expect(fixedOf(10)).toBe(10);
    expect(fixedOf(10.7)).toBe(10);
    expect(fixedOf(-5)).toBe(0);
    expect(fixedOf('2fr')).toBeNull();
    expect(fixedOf('auto')).toBeNull();
    expect(fixedOf(undefined)).toBeNull();
    expect(fixedOf(Number.NaN)).toBeNull();
  });

  it('reads a fraction', () => {
    expect(fractionOf('1fr')).toBe(1);
    expect(fractionOf('2fr')).toBe(2);
    expect(fractionOf('0.5fr')).toBe(0.5);
    expect(fractionOf('0fr')).toBeNull();
    expect(fractionOf('fr' as '1fr')).toBeNull();
    expect(fractionOf('2' as '1fr')).toBeNull();
    expect(fractionOf(10)).toBeNull();
    expect(fractionOf(undefined)).toBeNull();
  });

  it('expands padding to four edges', () => {
    expect(edgesOf(undefined)).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
    expect(edgesOf(2)).toEqual({ top: 2, right: 2, bottom: 2, left: 2 });
    expect(edgesOf([1, 3])).toEqual({ top: 1, right: 3, bottom: 1, left: 3 });
    expect(edgesOf([1, 2, 3, 4])).toEqual({ top: 1, right: 2, bottom: 3, left: 4 });
    expect(edgesOf(-4)).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
    expect(edgesOf('x' as unknown as number)).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
  });

  it('reads a border style', () => {
    expect(borderStyleOf(undefined)).toBeNull();
    expect(borderStyleOf(false)).toBeNull();
    expect(borderStyleOf(true)).toBe('single');
    expect(borderStyleOf('heavy')).toBe('heavy');
    expect(borderStyleOf('neon' as 'single')).toBe('single');
  });
});

describe('solveLayout (v1.13.0)', () => {
  it('gives the root the viewport', () => {
    const [root] = solveLayout(node({}), { width: 30, height: 8 });
    expect(root?.box).toEqual({ x: 0, y: 0, width: 30, height: 8 });
  });

  it('splits a row between fractional children in proportion', () => {
    const solved = solveLayout(
      node({ layout: 'columns' }, [
        node({ width: '1fr' }),
        node({ width: '2fr' }),
        node({ width: '1fr' }),
      ]),
      { width: 40, height: 5 },
    );
    const widths = solved.slice(1).map((entry) => entry.box.width);
    expect(widths.reduce((a, b) => a + b, 0)).toBe(40);
    expect(widths[1]).toBeGreaterThan(widths[0] as number);
    expect(widths[1]).toBeGreaterThan(widths[2] as number);
  });

  it('gives a fixed child its size and the fraction the rest', () => {
    const solved = solveLayout(
      node({ layout: 'columns' }, [node({ width: 12 }), node({ width: '1fr' })]),
      { width: 40, height: 5 },
    );
    expect(solved[1]?.box.width).toBe(12);
    expect(solved[2]?.box.width).toBe(28);
  });

  it('lets a minimum win over a fraction', () => {
    const solved = solveLayout(
      node({ layout: 'columns' }, [
        node({ width: '1fr', minWidth: 30 }),
        node({ width: '1fr' }),
      ]),
      { width: 40, height: 5 },
    );
    expect(solved[1]?.box.width).toBeGreaterThanOrEqual(30);
  });

  it('reads a fixed size narrowed by a minimum beside it', () => {
    // `{ width: 10, minWidth: 20 }` is contradictory as written. Reporting it
    // as impossible would be defensible and useless; every layout engine takes
    // the minimum, so this does too.
    const solved = solveLayout(
      node({ layout: 'columns' }, [node({ width: 10, minWidth: 20 }), node({ width: '1fr' })]),
      { width: 40, height: 5 },
    );
    expect(solved[1]?.box.width).toBe(20);
  });

  it('honours a maximum', () => {
    const solved = solveLayout(
      node({ layout: 'columns' }, [node({ width: '1fr', maxWidth: 8 }), node({ width: '1fr' })]),
      { width: 40, height: 5 },
    );
    expect(solved[1]?.box.width).toBeLessThanOrEqual(8);
  });

  it('counts the gaps', () => {
    const solved = solveLayout(
      node({ layout: 'columns', gap: 2 }, [node({ width: '1fr' }), node({ width: '1fr' })]),
      { width: 22, height: 5 },
    );
    expect(solved[1]?.box.width).toBe(10);
    expect(solved[2]?.box.width).toBe(10);
    expect(solved[2]?.box.x).toBe(12);
  });

  it('reads padding written as named sides, which is what everyone tries first', () => {
    // Until 1.13.0 an object fell through to the array branch and meant *no*
    // padding at all — the worst kind of wrong, because nothing says so.
    expect(edgesOf({ left: 1 })).toEqual({ top: 0, right: 0, bottom: 0, left: 1 });
    expect(edgesOf({ top: 1, bottom: 2 })).toEqual({ top: 1, right: 0, bottom: 2, left: 0 });
    expect(edgesOf({})).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });

    // Same flooring and rounding as every other form.
    expect(edgesOf({ left: -3 })).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
    expect(edgesOf({ left: 1.7 })).toEqual({ top: 0, right: 0, bottom: 0, left: 1 });

    // And it reaches the drawing, not just the arithmetic.
    expect(layoutTree(
      { id: 'r', border: true, padding: { left: 2 }, view: () => ['xy'] },
      { width: 10, height: 4 },
      null,
    ).lines).toEqual([
      '\u250c\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2510',
      '\u2502  xy    \u2502',
      '\u2502        \u2502',
      '\u2514\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2518',
    ]);
  });

  it('shrinks the content box by border and padding', () => {
    const [root] = solveLayout(node({ border: true, padding: 2 }), { width: 20, height: 10 });
    expect(root?.box).toEqual({ x: 0, y: 0, width: 20, height: 10 });
    expect(root?.content).toEqual({ x: 3, y: 3, width: 14, height: 4 });
  });

  it('gives an auto child the size it measured', () => {
    const solved = solveLayout(
      node({}, [
        node({ height: 'auto' }, [], { width: 5, height: 3 }),
        node({ height: '1fr' }),
      ]),
      { width: 20, height: 10 },
    );
    expect(solved[1]?.box.height).toBe(3);
    expect(solved[2]?.box.height).toBe(7);
  });

  it('fills the cross axis unless told otherwise', () => {
    const solved = solveLayout(
      node({ layout: 'columns' }, [node({ width: '1fr' }), node({ width: '1fr', height: 3 })]),
      { width: 20, height: 10 },
    );
    expect(solved[1]?.box.height).toBe(10);
    expect(solved[2]?.box.height).toBe(3);
  });

  it('reports a row that could not be fitted', () => {
    const solved = solveLayout(
      node({ layout: 'columns' }, [node({ width: 30 }), node({ width: 30 })]),
      { width: 20, height: 5 },
    );
    expect(solved[0]?.overflowed).toBe(true);
  });

  it('survives a viewport of nothing', () => {
    const solved = solveLayout(node({}, [node({ width: '1fr' })]), { width: 0, height: 0 });
    expect(solved[0]?.box).toEqual({ x: 0, y: 0, width: 0, height: 0 });
    expect(solved[1]?.box.width).toBe(0);
  });
});

describe('fitToBox (v1.13.0)', () => {
  const lines = ['one', 'two', 'three', 'four'];

  it('leaves content alone when overflow is visible', () => {
    expect(fitToBox(lines, { width: 2, height: 2 })).toEqual(lines);
    expect(fitToBox(lines, { width: 2, height: 2 }, { overflow: 'visible' })).toEqual(lines);
  });

  it('clips to the box when hidden', () => {
    expect(fitToBox(lines, { width: 3, height: 2 }, { overflow: 'hidden' }))
      .toEqual(['one', 'two']);
  });

  it('pads a box taller than the content', () => {
    expect(fitToBox(['a'], { width: 3, height: 3 }, { overflow: 'hidden' }))
      .toEqual(['a  ', '   ', '   ']);
  });

  it('scrolls by rows and columns', () => {
    expect(fitToBox(lines, { width: 5, height: 2 }, { overflow: 'scroll', scrollTop: 2 }))
      .toEqual(['three', 'four ']);
    expect(fitToBox(['abcdef'], { width: 3, height: 1 }, { overflow: 'scroll', scrollLeft: 2 }))
      .toEqual(['cde']);
  });

  it('treats a negative or missing offset as none', () => {
    expect(fitToBox(lines, { width: 3, height: 1 }, { overflow: 'scroll', scrollTop: -5 }))
      .toEqual(['one']);
    expect(fitToBox(lines, { width: 3, height: 1 }, { overflow: 'scroll' })).toEqual(['one']);
  });

  it('keeps the colour a clipped row was drawn in', () => {
    const coloured = `\x1b[31mredredred\x1b[0m`;
    const [clipped] = fitToBox([coloured], { width: 3, height: 1 }, { overflow: 'hidden' });
    expect(clipped).toContain('\x1b[31m');
    expect(clipped).toContain('red');
    expect(clipped).not.toContain('redred');
  });

  it('clips by visible width, not by code units', () => {
    const [clipped] = fitToBox(['日本語です'], { width: 4, height: 1 }, { overflow: 'hidden' });
    expect(clipped).toBe('日本');
  });
});

describe('drawChrome (v1.13.0)', () => {
  it('draws nothing but the content without a border', () => {
    // Padded to the box, because the result goes straight to a compositor and
    // a short row would let whatever is under it show through.
    expect(drawChrome(['hi'], { width: 4, height: 1 })).toEqual(['hi  ']);
  });

  it('frames the content', () => {
    expect(drawChrome(['hi'], { width: 6, height: 3 }, { border: true })).toEqual([
      '┌────┐',
      '│hi  │',
      '└────┘',
    ]);
  });

  it('takes the style from the shared table', () => {
    expect(drawChrome([''], { width: 4, height: 3 }, { border: 'heavy' })[0]).toBe('┏━━┓');
    expect(drawChrome([''], { width: 4, height: 3 }, { border: 'ascii' })[0]).toBe('+--+');
  });

  it('writes a title into the top edge', () => {
    expect(drawChrome([''], { width: 12, height: 3 }, { border: true, title: 'logs' })[0])
      .toBe('┌ logs ────┐');
  });

  it('clips a title too long for the edge rather than widening the box', () => {
    // The box was already solved; a border that grew would break the layout it
    // was solved into.
    const [top] = drawChrome([''], { width: 8, height: 3 }, { border: true, title: 'a very long title' });
    expect(top).toHaveLength(8);
  });

  it('pads inside the border', () => {
    expect(drawChrome(['x'], { width: 7, height: 5 }, { border: true, padding: 1 })).toEqual([
      '┌─────┐',
      '│     │',
      '│ x   │',
      '│     │',
      '└─────┘',
    ]);
  });

  it('never returns more rows than the box', () => {
    expect(drawChrome(['a', 'b', 'c'], { width: 5, height: 3 }, { border: true })).toHaveLength(3);
    expect(drawChrome([], { width: 5, height: 0 }, { border: true })).toHaveLength(0);
  });
});

describe('layoutTree — the box-driven path (v1.13.0)', () => {
  it('hands a node its own box, not the terminal', () => {
    // The thing the whole phase is for: before this, every node was told the
    // size of the whole terminal and a widget had to be given its width by
    // hand.
    const seen: { width: number; height: number }[] = [];
    layoutTree(
      {
        layout: 'columns',
        children: [
          { width: 12, view: (ctx) => { seen.push({ width: ctx.width, height: ctx.height }); return 'a'; } },
          { width: '1fr', view: () => 'b' },
        ],
      },
      { width: 40, height: 6 },
      null,
    );
    expect(seen.at(-1)).toEqual({ width: 12, height: 6 });
  });

  it('subtracts the chrome from what the view is told', () => {
    const seen: { width: number; height: number }[] = [];
    layoutTree(
      { border: true, padding: 1, view: (ctx) => { seen.push({ width: ctx.width, height: ctx.height }); return ''; } },
      { width: 20, height: 10 },
      null,
    );
    expect(seen.at(-1)).toEqual({ width: 16, height: 6 });
  });

  it('places a sidebar beside a main pane', () => {
    expect(rows({
      layout: 'columns',
      children: [
        { width: 10, border: true, view: () => 'nav' },
        { width: '1fr', border: true, view: () => 'main' },
      ],
    }, 24, 4)).toEqual([
      '┌────────┐┌────────────┐',
      '│nav     ││main        │',
      '│        ││            │',
      '└────────┘└────────────┘',
    ]);
  });

  it('records the solved box as the node rectangle', () => {
    expect(boxesOf({
      layout: 'columns',
      children: [
        { id: 'l', width: 10, view: () => 'l' },
        { id: 'r', width: '1fr', view: () => 'r' },
      ],
    }, 30, 4)).toEqual([
      '- 0,0 30x4',
      'l 0,0 10x4',
      'r 10,0 20x4',
    ]);
  });

  it('stacks rows and gives each its share', () => {
    expect(rows({
      children: [
        { height: 1, view: () => 'top' },
        { height: '1fr', border: true, view: () => 'middle' },
        { height: 1, view: () => 'bottom' },
      ],
    }, 12, 6)).toEqual([
      'top',
      '┌──────────┐',
      '│middle    │',
      '│          │',
      '└──────────┘',
      'bottom',
    ]);
  });

  it('keeps focus and hit-testing working on the new path', () => {
    const result = layoutTree(
      {
        layout: 'columns',
        children: [
          { id: 'a', width: 10, focusable: true, view: () => 'a' },
          { id: 'b', width: '1fr', focusable: true, view: () => 'b' },
        ],
      },
      { width: 30, height: 4 },
      'b',
    );
    expect(result.focusable.map((n) => n.spec.id)).toEqual(['a', 'b']);
    expect(result.nodes.find((n) => n.spec.id === 'b')?.rect).toEqual({
      x: 10, y: 0, width: 20, height: 4,
    });
  });

  it('draws a node with both its own content and children', () => {
    expect(rows({
      height: 4,
      view: () => 'header',
      children: [{ height: '1fr', view: () => 'body' }],
      // The frame is the viewport, so the rows nothing drew into stay blank.
    }, 10, 4)).toEqual(['header', 'body', '', '']);
  });

  it('clips a child that overflows its box', () => {
    expect(rows({
      children: [{ height: 2, overflow: 'hidden', view: () => 'one\ntwo\nthree\nfour' }],
    }, 8, 4)).toEqual(['one', 'two', '', '']);
  });

  it('lays out an empty tree', () => {
    expect(rows({ border: true }, 4, 2)).toEqual(['┌──┐', '└──┘']);
    expect(layoutTree({ width: 0, height: 0 }, { width: 0, height: 0 }, null).lines).toEqual([]);
  });

  it('nests boxes inside boxes', () => {
    expect(rows({
      border: true,
      padding: 1,
      children: [{
        layout: 'columns',
        height: '1fr',
        children: [
          { width: '1fr', border: 'ascii', view: () => 'x' },
          { width: '1fr', border: 'ascii', view: () => 'y' },
        ],
      }],
    }, 16, 7)).toEqual([
      '┌──────────────┐',
      '│              │',
      '│ +----++----+ │',
      '│ |x   ||y   | │',
      '│ +----++----+ │',
      '│              │',
      '└──────────────┘',
    ]);
  });
});

describe('solveLayout — the cross axis (v1.13.0)', () => {
  it('honours a minimum across the axis', () => {
    const solved = solveLayout(
      node({ layout: 'columns' }, [node({ width: '1fr', minHeight: 8 })]),
      { width: 20, height: 4 },
    );
    // Clamped to what there is: a minimum cannot make a child taller than the
    // box it sits in, so it asks for 8 and gets the 4 that exist.
    expect(solved[1]?.box.height).toBe(4);
  });

  it('honours a maximum across the axis', () => {
    const solved = solveLayout(
      node({ layout: 'columns' }, [node({ width: '1fr', maxHeight: 3 })]),
      { width: 20, height: 10 },
    );
    expect(solved[1]?.box.height).toBe(3);
  });

  it('takes a fixed size across the axis', () => {
    const solved = solveLayout(
      node({}, [node({ height: '1fr', width: 6 })]),
      { width: 20, height: 10 },
    );
    expect(solved[1]?.box.width).toBe(6);
  });
});

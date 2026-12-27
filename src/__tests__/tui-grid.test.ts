/**
 * Two-axis layout, floating nodes, clipping, scrolling — and the claim the
 * incremental painter rests on: it draws what painting from nothing would.
 */
import {
  createApp, createPilot, encodeQR, layoutTree, nodeAt, signal, solveSizes, type NodeSpec, type SizingSpec,
} from '../index.js';
import { createTerminal, seeded } from './support/terminal.js';

const lay = (root: NodeSpec, width: number, height: number) => (
  layoutTree({ width, height, ...root }, { width, height }, null)
);
const rects = (root: NodeSpec, width: number, height: number): Record<string, number[]> => (
  Object.fromEntries(lay(root, width, height).nodes
    .filter((n) => n.spec.id !== undefined)
    .map((n) => [n.spec.id, [n.rect.x, n.rect.y, n.rect.width, n.rect.height]]))
);

describe('sharing space in proportion (v1.14.0)', () => {
  const sizes = (total: number, items: object[], gap = 0): number[] => (
    [...solveSizes({ total, gap, items: items.map((item, i) => ({ id: String(i), ...item })) }).sizes.values()]
  );

  it('gives equal shares beside a fixed one', () => {
    expect(sizes(72, [{ min: 22, max: 22, weight: 0 }, {}, {}])).toEqual([22, 25, 25]);
    expect(sizes(60, [{ prefer: 10, weight: 0 }, { weight: 1 }, { weight: 4 }])).toEqual([10, 10, 40]);
  });

  it('is the weighted level, whatever the limits', () => {
    const pick = seeded(2);
    for (let round = 0; round < 2000; round++) {
      const items = Array.from({ length: 2 + pick(4) }, () => {
        const min = pick(3) === 0 ? 0 : pick(20);
        return { weight: 1 + pick(4), min, max: pick(3) === 0 ? 1e6 : min + pick(30) };
      });
      const least = items.reduce((a, i) => a + i.min, 0);
      const most = items.reduce((a, i) => a + i.max, 0);
      const total = least + pick(80);
      const room = Math.min(total, most);
      const at = (level: number): number[] => (
        items.map((i) => Math.min(i.max, Math.max(i.min, i.weight * level)))
      );
      let lo = 0;
      let hi = 1000;
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (at(mid).reduce((a, b) => a + b, 0) < room) lo = mid;
        else hi = mid;
      }
      const got = sizes(total, items);
      expect(got.reduce((a, b) => a + b, 0)).toBe(room);
      at(hi).forEach((want, i) => {
        expect(Math.abs((got[i] as number) - want)).toBeLessThan(1.001);
      });
    }
  });

  it('still splits evenly what a conflict leaves', () => {
    const [auto, a, b] = sizes(20, [{ prefer: 30, weight: 0 }, { min: 4 }, { min: 4 }]) as [number, number, number];
    expect(auto + a + b).toBe(20);
    expect(Math.abs(a - b)).toBeLessThanOrEqual(1);
  });
});

describe('layout: grid', () => {
  it('fills named areas', () => {
    expect(rects({
      layout: 'grid', gap: 1,
      grid: { columns: [10, '1fr'], rows: [2, '1fr', 1], areas: ['head head', 'side main', '. foot'] },
      children: [{ id: 'h', area: 'head' }, { id: 's', area: 'side' }, { id: 'm', area: 'main' }, { id: 'f', area: 'foot' }],
    }, 31, 12)).toEqual({
      h: [0, 0, 31, 2], s: [0, 3, 10, 7], m: [11, 3, 20, 7], f: [11, 11, 20, 1],
    });
  });

  it('puts children in cells, lets them span, and flows the rest around them', () => {
    expect(rects({
      layout: 'grid', grid: { columns: ['1fr', '1fr', '1fr'], rows: [1, 1, 1], columnGap: 0, rowGap: 0 },
      children: [
        { id: 'a', cell: { column: 1, row: 0, columnSpan: 9, rowSpan: 2 } }, { id: 'b' }, { id: 'c' },
        { id: 'd', cell: { columnSpan: 2 } }, { id: 'e', cell: { row: 1 } },
      ],
    }, 9, 3)).toEqual({
      a: [3, 0, 6, 2], b: [0, 0, 3, 1], c: [0, 2, 3, 1], d: [3, 2, 6, 1], e: [0, 1, 3, 1],
    });
  });

  it('sizes auto tracks by what is in them, spans included, and grows rows as needed', () => {
    const text = (n: number): NodeSpec => ({ view: () => 'x'.repeat(n) });
    expect(rects({
      layout: 'grid', grid: { columns: ['auto', 'auto', '1fr'] },
      children: [
        { id: 'a', ...text(3) }, { id: 'b', ...text(4) }, { id: 'c' },
        { id: 'd', ...text(12), cell: { columnSpan: 2 } }, { id: 'e' },
        { id: 'f', width: 2, cell: { row: 4, rowSpan: 2 }, view: () => 'p\nq\nr' },
      ],
    }, 20, 12)).toEqual({
      a: [0, 0, 3, 1], b: [3, 0, 9, 1], c: [12, 0, 8, 1], d: [0, 1, 12, 1], e: [12, 1, 8, 1], f: [0, 2, 2, 3],
    });
  });

  it('is as big as its tracks when nothing sizes it', () => {
    expect(rects({
      children: [{
        id: 'g', layout: 'grid', height: 'auto', grid: { columns: [4, 'auto'], rowGap: 1 },
        children: [{ view: () => 'a' }, { view: () => 'bb' }, { view: () => 'c\nc' }],
      }, { id: 'after', height: 1 }, { height: '1fr' }],
    }, 10, 9)).toMatchObject({ g: [0, 0, 10, 4], after: [0, 4, 10, 1] });
    expect(rects({ layout: 'grid', children: [{ id: 'only' }] }, 5, 2)).toMatchObject({ only: [0, 0, 5, 0] });
  });

  it('is enough on its own to lay the tree out as boxes', () => {
    const root: NodeSpec = { layout: 'grid', grid: { columns: [2, 2] }, children: [{ view: () => 'a' }, { view: () => 'b' }] };
    expect(layoutTree(root, { width: 4, height: 1 }, null).lines).toEqual(['a b ']);
  });

  it('answers the same after it has forgotten having been asked', () => {
    const at = (width: number) => rects({ layout: 'columns', children: [{ id: 'a', width: '1fr' }, { id: 'b', width: '3fr' }] }, width, 1);
    const first = at(40);
    for (let width = 41; width < 1200; width++) at(width);
    expect(at(40)).toEqual(first);
  });

  it('says so when an area does not exist or is not a rectangle', () => {
    expect(() => lay({ layout: 'grid', grid: { areas: ['a b'] }, children: [{ area: 'c' }] }, 9, 3))
      .toThrow('ANSIMAX_GRID_AREA: no area named "c" — this grid has a, b');
    expect(() => lay({ layout: 'grid', children: [{ area: 'c' }] }, 9, 3)).toThrow('has none');
    expect(() => lay({ layout: 'grid', grid: { areas: ['a b', 'b a'] }, children: [{}] }, 9, 3)).toThrow('rectangle');
  });
});

describe('floating nodes', () => {
  it('cover what is under them, take no room, and are what a click finds', () => {
    const box: NodeSpec = { id: 'box', float: { x: 'center', y: 'center' }, border: true, view: () => 'hi' };
    const root: NodeSpec = { children: [box, { id: 'under', height: '1fr', view: () => Array(5).fill('.'.repeat(10)) }] };
    const result = lay(root, 10, 5);
    expect(result.lines).toEqual(['..........', '...┌──┐...', '...│hi│...', '...└──┘...', '..........']);
    expect(nodeAt(result.nodes, 4, 2)?.spec.id).toBe('box');
    expect(nodeAt(result.nodes, 0, 0)?.spec.id).toBe('under');
  });

  it('hide even with blanks, and line up with any side', () => {
    expect(lay({
      view: () => ['......', '......'],
      children: [{ float: { x: 'end', y: 1 }, width: 2, height: 1 }],
    }, 6, 2).lines).toEqual(['......', '....  ']);
  });

  it('stay on the screen, inside their limits, and may be as wide as their parent', () => {
    expect(rects({
      children: [
        { id: 'a', float: { x: 50, y: 50 }, width: 4, height: 2 },
        { id: 'b', float: {}, width: '1fr', height: 1, maxWidth: 6 },
        { id: 'c', float: {}, minWidth: 3, view: () => 'x' },
        { width: 5, children: [{ id: 'd', float: { x: 1, y: 0 }, width: '1fr', height: 1 }] },
      ],
    }, 12, 6)).toEqual({ a: [8, 4, 4, 2], b: [0, 0, 6, 1], c: [0, 0, 3, 1], d: [1, 0, 5, 1] });
  });

  it('are not cut by the panel they came from', () => {
    expect(lay({
      children: [{ border: true, height: 3, width: 5, children: [{ float: { x: 0, y: 0 }, view: () => 'longer' }] }],
    }, 9, 3).lines[1]).toBe('│longer  ');
  });
});

describe('clipping and scrolling containers', () => {
  const rows = (n: number): NodeSpec[] => Array.from({ length: n }, (_, i) => ({ id: `r${i}`, height: 1, view: () => `row ${i}` }));

  it('keeps children off a border and inside a clipping parent', () => {
    expect(lay({ border: true, children: [{ height: 5, width: 9, view: () => Array(5).fill('123456789') }] }, 6, 4).lines)
      .toEqual(['┌────┐', '│1234│', '│1234│', '└────┘']);
    const hidden = lay({ children: [{ height: 1, overflow: 'hidden', children: rows(3) }, { height: 1, view: () => 'next' }] }, 6, 3);
    expect(hidden.lines).toEqual(['row 0 ', 'next  ', '      ']);
    expect(nodeAt(hidden.nodes, 0, 1)?.spec.id).toBeUndefined();
    const alone = lay({ id: 'root', children: [{ height: 1, overflow: 'hidden', children: rows(3) }, { height: '1fr', width: 0 }] }, 6, 3);
    expect(nodeAt(alone.nodes, 0, 1)?.spec.id).toBe('root');
    expect(nodeAt(alone.nodes, 0, 0)?.spec.id).toBe('r0');
  });

  it('moves the content, holds it at its ends, and reports the sizes', () => {
    const seen: object[] = [];
    const view = (top: number, extra: SizingSpec = {}): string[] => lay({
      overflow: 'scroll', scrollTop: top, scrollLeft: 0, children: rows(6), onLayout: (s) => seen.push(s), ...extra,
    }, 7, 3).lines;
    expect(view(2)).toEqual(['row 2  ', 'row 3  ', 'row 4  ']);
    expect(view(99)).toEqual(['row 3  ', 'row 4  ', 'row 5  ']);
    expect(view(2, { scrollbar: true })).toEqual(['row 2 │', 'row 3 █', 'row 4 █']);
    expect(seen[0]).toEqual({ width: 7, height: 3, contentWidth: 0, contentHeight: 6 });
  });

  it('neither draws nor lays out plain rows nobody can see', () => {
    const drawn = new Set<number>();
    const list: NodeSpec[] = Array.from({ length: 500 }, (_, i) => ({
      height: 1, view: () => { drawn.add(i); return `row ${i}`; },
    }));
    list[400] = { id: 'far', height: 1, focusable: true };
    const result = lay({ overflow: 'scroll', scrollTop: 100, children: list }, 9, 3);
    expect(result.lines).toEqual(['row 100  ', 'row 101  ', 'row 102  ']);
    expect([...drawn]).toEqual([100, 101, 102]);
    // The one that can be asked for is still there to be found.
    expect(result.nodes.map((n) => n.spec.id).filter(Boolean)).toEqual(['far']);
    expect(result.focusable[0]?.rect.y).toBe(300);
    expect(result.nodes).toHaveLength(5);
  });

  it('scrolls sideways', () => {
    expect(lay({
      layout: 'columns', overflow: 'scroll', scrollLeft: 3,
      children: [{ width: 6, view: () => 'abcdef' }, { width: 6, view: () => 'ghijkl' }],
    }, 5, 1).lines).toEqual(['defgh']);
  });
});

describe('repainting only what changed', () => {
  const TEXT = ['ok', '日本', '✓ done', '🚀 go', '\x1b[31mred\x1b[0m', '\x1b[44m bg \x1b[0m', 'a long line that is cut', ''];

  it.each([1, 2, 3, 4])('draws what painting from nothing would (seed %i)', (seed) => {
    const pick = seeded(seed);
    const text = (): string => Array.from({ length: 1 + pick(4) }, () => (
      Array.from({ length: 1 + pick(3) }, () => TEXT[pick(TEXT.length)]).join(' ')
    )).join('\n');
    for (let tree = 0; tree < 12; tree++) {
      const cells: ReturnType<typeof signal<string>>[] = [];
      const build = (depth: number): NodeSpec => {
        const content = signal(text());
        cells.push(content);
        const size = () => ([8 + pick(12), '1fr', '2fr', 'auto'] as const)[pick(4)] ?? 'auto';
        const node: NodeSpec = { view: () => content.get(), width: size(), height: pick(2) ? size() : '1fr' };
        if (pick(2)) node.border = 'rounded';
        if (pick(3) === 0) node.title = `t${pick(9)}`;
        if (pick(3) === 0) {
          node.overflow = 'scroll';
          node.scrollTop = pick(5);
          node.scrollbar = pick(2) === 0;
        }
        if (depth > 0 && pick(6) === 0) node.float = { x: pick(20), y: 'center' };
        if (depth < 3 && pick(3)) {
          node.layout = (['rows', 'columns', 'grid'] as const)[pick(3)] ?? 'rows';
          node.gap = pick(2);
          if (node.layout === 'grid') node.grid = { columns: ['1fr', 'auto'] };
          node.children = Array.from({ length: 1 + pick(3) }, () => build(depth + 1));
        }
        return node;
      };
      const W = 44;
      const H = 12;
      const root = { ...build(0), width: W, height: H };
      const pilot = createPilot({ root, width: W, height: H });
      const term = createTerminal(W, H, '#');
      term.write(pilot.written());
      for (let step = 0; step < 12; step++) {
        for (let i = 0; i <= pick(3); i++) (cells[pick(cells.length)] as (typeof cells)[number]).set(text());
        if (pick(4) === 0 && root.children?.[0] !== undefined) {
          Object.assign(root.children[0], [{ title: `n${step}` }, { scrollTop: pick(6) }, { border: 'double' }][pick(3)]);
        }
        pilot.app.redraw();
        term.write(pilot.written());
        const fresh = lay(root, W, H).lines;
        expect(pilot.frame()).toEqual(fresh);
        const whole = createTerminal(W, H);
        fresh.forEach((row, y) => {
          whole.write(`\x1b[${y + 1};1H${row}`);
        });
        expect(term.cells()).toEqual(whole.cells());
      }
      pilot.stop();
    }
  });
});

it('does not compare rows it was handed the same array for', () => {
  const rows = ['one', 'two'];
  const n = signal(0);
  const p = createPilot({ width: 6, height: 3, root: { width: 6, height: 3, children: [{ view: () => rows, height: 2 }, { view: () => String(n.get()), height: 1 }] } });
  p.written();
  n.set(1);
  p.app.redraw();
  expect(p.written()).toBe('\x1b[?2026h\x1b[3H1\x1b[?2026l');
  p.stop();
});

describe('the app and the screen', () => {
  const run = (root: NodeSpec, extra = {}) => {
    let out = '';
    const app = createApp({
      root, width: 12, height: 4, stopWithoutTTY: false,
      input: { on() {}, removeListener() {} }, output: { write: (s: string) => { out += s; } }, ...extra,
    });
    return { app, take: () => { const was = out; out = ''; return was; } };
  };

  it('clears a row that got shorter and rows that went away', () => {
    const rows = signal(['count: 10', 'a', 'b']);
    const term = createTerminal(12, 4);
    const { app, take } = run({ view: () => rows.get() });
    term.write(take());
    rows.set(['count: 9']);
    app.redraw();
    term.write(take());
    expect(term.text()).toEqual(['count: 9', '', '', '']);
    app.stop();
  });

  it('leaves the cursor under a frame it keeps, wherever the last change was', () => {
    const { app, take } = run({ view: () => ['a', 'b', 'c'] }, { keep: true });
    take();
    app.stop();
    expect(take()).toContain('\x1b[3;1H\r\n');
    const empty = run({ view: () => [] }, { keep: true });
    empty.take();
    empty.app.stop();
    expect(empty.take()).not.toContain('\n');
  });

  it('knows where a node is', () => {
    const { app } = run({ width: 12, height: 4, children: [{ height: 1 }, { id: 'x', height: 2 }] });
    expect(app.rectOf('x')).toEqual({ x: 0, y: 1, width: 12, height: 2 });
    expect(app.rectOf('y')).toBeNull();
    app.stop();
  });
});

describe('choosing a QR mask by the word', () => {
  // The rules as the standard words them, one module at a time.
  const penalty = (m: boolean[][]): number => {
    const n = m.length;
    let points = 0;
    let dark = 0;
    for (const line of [...m, ...m.map((_, x) => m.map((row) => row[x] as boolean))]) {
      const runs: number[] = [];
      let shade = false;
      let run = n;
      for (const cell of line) {
        if (cell === shade) run++;
        else {
          runs.push(run);
          shade = cell;
          run = 1;
        }
      }
      runs.push(run);
      if (shade) runs.push(0);
      runs[runs.length - 1] = (runs[runs.length - 1] as number) + n;
      runs.forEach((r, i) => {
        const real = r - (i === 0 ? n : 0) - (i === runs.length - 1 ? n : 0);
        if (real >= 5) points += real - 2;
        // Odd entries are dark: r r 3r r r with light around it.
        const [a, b, c, d, e, f, g] = runs.slice(i - 3, i + 4) as [number, number, number, number, number, number, number];
        if (i % 2 === 1 && i >= 3 && g !== undefined && d === 3 * c && b === c && e === c && f === c) {
          if (a >= 4 * c && g >= c) points += 40;
          if (g >= 4 * c && a >= c) points += 40;
        }
      });
    }
    for (const [y, row] of m.entries()) for (const [x, cell] of row.entries()) {
      if (cell) dark++;
      if (x + 1 < n && y + 1 < n && row[x + 1] === cell && m[y + 1]?.[x] === cell && m[y + 1]?.[x + 1] === cell) points += 3;
    }
    return points + (Math.ceil(Math.abs(dark * 20 - n * n * 10) / (n * n)) - 1) * 10;
  };

  it('picks the lowest of the eight, the first on a tie', () => {
    const pick = seeded(8);
    for (const version of [1, 2, 4, 6, 7, 11, 18, 27, 40]) {
      for (const text of ['', '0'.repeat(20), Array.from({ length: 14 }, () => String.fromCharCode(33 + pick(90))).join('')]) {
        const scores = Array.from({ length: 8 }, (_, mask) => penalty(encodeQR(text, { version, mask, level: 'L' }).modules));
        expect(encodeQR(text, { version, level: 'L' }).mask).toBe(scores.indexOf(Math.min(...scores)));
      }
    }
  });
});


import type { KeyEvent } from '../input/index.js';
import type { NodeGestureEvent } from '../tui/component.js';
import { createTree, type TreeItem } from '../tui/widgets/tree.js';

const key = (name: string, extra: Partial<KeyEvent> = {}): KeyEvent =>
  ({ name, ctrl: false, meta: false, shift: false, sequence: '', ...extra });

const click = (x: number, y: number, count = 1): NodeGestureEvent => ({
  type: 'click',
  phase: 'end',
  at: { x, y },
  origin: { x, y },
  target: null,
  button: 'left',
  count,
  localX: x,
  localY: y,
} as unknown as NodeGestureEvent);

const fileTree = (): TreeItem[] => [
  {
    id: 'src',
    label: 'src',
    children: [
      { id: 'src/index.ts', label: 'index.ts' },
      {
        id: 'src/tui',
        label: 'tui',
        children: [
          { id: 'src/tui/app.ts', label: 'app.ts' },
          { id: 'src/tui/widgets', label: 'widgets', children: [{ id: 'w/tree.ts', label: 'tree.ts' }] },
        ],
      },
      { id: 'src/utils', label: 'utils', children: [{ id: 'src/utils/helpers.ts', label: 'helpers.ts' }] },
    ],
  },
  { id: 'docs', label: 'docs', children: [{ id: 'docs/readme', label: 'README.md' }] },
];

describe('createTree — flattening (v1.12.1)', () => {
  it('costs its roots when collapsed, not its size', () => {
    // The reason the structure is flattened to the *visible* rows: a hundred
    // thousand nodes under one closed branch is one row.
    const roots: TreeItem[] = [{
      id: 'big',
      label: 'big',
      children: Array.from({ length: 100_000 }, (_, i) => ({ id: `n${i}`, label: `n${i}` })),
    }];
    const tree = createTree({ roots, height: 10, width: 20 });
    expect(tree.rows).toBe(1);
    tree.expand('big');
    expect(tree.rows).toBe(100_001);
  });

  it('draws the window and nothing else', () => {
    const roots: TreeItem[] = [{
      id: 'big',
      label: 'big',
      children: Array.from({ length: 10_000 }, (_, i) => ({ id: `n${i}`, label: `n${i}` })),
    }];
    const tree = createTree({ roots, expanded: ['big'], height: 5, width: 20 });
    expect(tree.render()).toHaveLength(5);
    tree.scroll.moveTo(9_000);
    expect(tree.render()).toHaveLength(5);
    // Row 0 is the branch itself, so the flat row 9,000 is the 9,000th leaf.
    expect(tree.render()[4]).toContain('n8999');
  });

  it('counts only what is expanded', () => {
    expect(createTree({ roots: fileTree(), height: 10, width: 20 }).rows).toBe(2);
    expect(createTree({ roots: fileTree(), expanded: ['src'], height: 10, width: 20 }).rows).toBe(5);
    expect(createTree({ roots: fileTree(), expanded: ['src', 'src/tui'], height: 10, width: 20 }).rows)
      .toBe(7);
  });

  it('skips a node with no id, since expansion is remembered by id', () => {
    const tree = createTree({
      roots: [{ label: 'nameless' } as unknown as TreeItem, { id: 'ok', label: 'ok' }],
      height: 5,
      width: 20,
    });
    expect(tree.rows).toBe(1);
    expect(tree.value.id).toBe('ok');
  });
});

describe('createTree — guides (v1.12.1)', () => {
  it('runs a branch bar down past its siblings and stops it at the last', () => {
    const tree = createTree({
      roots: fileTree(),
      expanded: ['src', 'src/tui', 'src/tui/widgets'],
      height: 12,
      width: 24,
    });
    expect(tree.render().map((r) => r.trimEnd())).toEqual([
      '▾ src',
      '├── index.ts',
      '├── ▾ tui',
      '│   ├── app.ts',
      '│   └── ▾ widgets',
      '│       └── tree.ts',
      '└── ▸ utils',
      '▸ docs',
    ]);
  });

  it('indents plainly with the guides off', () => {
    const tree = createTree({
      roots: fileTree(), expanded: ['src', 'src/tui'], height: 10, width: 24, guides: false,
    });
    expect(tree.render().slice(0, 4).map((r) => r.trimEnd())).toEqual([
      '▾ src', '  index.ts', '  ▾ tui', '    app.ts',
    ]);
  });

  it('takes the indent width when the guides are off', () => {
    const tree = createTree({
      roots: fileTree(), expanded: ['src'], height: 10, width: 24, guides: false, indent: 4,
    });
    expect(tree.render()[1]).toMatch(/^ {4}index\.ts/);
  });

  it('takes custom markers', () => {
    const tree = createTree({
      roots: fileTree(), height: 5, width: 20, markers: { open: '-', closed: '+' },
    });
    expect(tree.render()[0]).toMatch(/^\+ src/);
    tree.expand('src');
    expect(tree.render()[0]).toMatch(/^- src/);
  });

  it('pads and truncates to the width it was given', () => {
    const tree = createTree({ roots: [{ id: 'a', label: 'x'.repeat(50) }], height: 3, width: 12 });
    const [row] = tree.render();
    expect(row).toHaveLength(12);
    const short = createTree({ roots: [{ id: 'a', label: 'ab' }], height: 3, width: 12 });
    expect(short.render()[0]).toHaveLength(12);
  });
});

describe('createTree — keys (v1.12.1)', () => {
  it('moves with up and down', () => {
    const tree = createTree({ roots: fileTree(), expanded: ['src'], height: 10, width: 20 });
    expect(tree.value.id).toBe('src');
    expect(tree.handleKey(key('down'))).toBe(true);
    expect(tree.value.id).toBe('src/index.ts');
    tree.handleKey(key('up'));
    expect(tree.value.id).toBe('src');
  });

  it('opens with Right, then walks into what it opened', () => {
    // Right/Left is one navigation axis: open, descend, ascend, close.
    const tree = createTree({ roots: fileTree(), height: 10, width: 20 });
    expect(tree.handleKey(key('right'))).toBe(true);
    expect(tree.isExpanded('src')).toBe(true);
    expect(tree.value.id).toBe('src');
    tree.handleKey(key('right'));
    expect(tree.value.id).toBe('src/index.ts');
  });

  it('closes with Left, then climbs to the parent', () => {
    const tree = createTree({ roots: fileTree(), expanded: ['src'], height: 10, width: 20 });
    tree.handleKey(key('down'));
    expect(tree.value.id).toBe('src/index.ts');
    tree.handleKey(key('left'));
    expect(tree.value.id).toBe('src');
    expect(tree.isExpanded('src')).toBe(true);
    tree.handleKey(key('left'));
    expect(tree.isExpanded('src')).toBe(false);
  });

  it('toggles with Space', () => {
    const tree = createTree({ roots: fileTree(), height: 10, width: 20 });
    expect(tree.handleKey(key('space'))).toBe(true);
    expect(tree.isExpanded('src')).toBe(true);
    tree.handleKey(key('space'));
    expect(tree.isExpanded('src')).toBe(false);
  });

  it('activates with Enter', () => {
    const opened: string[] = [];
    const tree = createTree({
      roots: fileTree(), height: 10, width: 20, onActivate: (n) => opened.push(n.id),
    });
    expect(tree.handleKey(key('return'))).toBe(true);
    expect(opened).toEqual(['src']);
  });

  it('lets a key it does not use bubble', () => {
    const tree = createTree({ roots: fileTree(), height: 10, width: 20 });
    expect(tree.handleKey(key('q'))).toBe(false);
    expect(tree.handleKey(key('return'))).toBe(false);
    expect(tree.handleKey(key('right', { ctrl: true }))).toBe(false);
    expect(tree.handleKey(key('left', { meta: true }))).toBe(false);
    expect(tree.handleKey(key('space', { ctrl: true }))).toBe(false);
    expect(tree.handleKey(null as unknown as KeyEvent)).toBe(false);
  });

  it('does nothing with Left or Right on a leaf at the top level', () => {
    const tree = createTree({ roots: [{ id: 'a', label: 'a' }], height: 5, width: 20 });
    expect(tree.handleKey(key('right'))).toBe(false);
    expect(tree.handleKey(key('left'))).toBe(false);
  });

  it('does nothing on an empty tree', () => {
    const tree = createTree({ roots: [], height: 5, width: 20 });
    expect(tree.rows).toBe(0);
    expect(tree.render()).toEqual([]);
    expect(tree.value).toEqual({ id: null, node: null, depth: 0 });
    expect(tree.handleKey(key('down'))).toBe(false);
    expect(tree.handleKey(key('right'))).toBe(false);
    expect(tree.handleKey(key('left'))).toBe(false);
    expect(tree.handleKey(key('space'))).toBe(false);
    expect(tree.handleKey(key('return'))).toBe(false);
  });

  it('opens an expanded branch with no children without walking anywhere', () => {
    const tree = createTree({
      roots: [{ id: 'lazy', label: 'lazy', expandable: true }], height: 5, width: 20,
    });
    tree.handleKey(key('right'));
    expect(tree.isExpanded('lazy')).toBe(true);
    expect(tree.handleKey(key('right'))).toBe(false);
  });
});

describe('createTree — selection (v1.12.1)', () => {
  it('keeps the selection when a branch above it closes', () => {
    // Closing an ancestor swallows the selection, and the branch that
    // swallowed it is where the eye now is.
    const tree = createTree({ roots: fileTree(), expanded: ['src', 'src/tui'], height: 10, width: 20 });
    tree.reveal('src/tui/app.ts');
    expect(tree.value.id).toBe('src/tui/app.ts');
    tree.collapse('src');
    expect(tree.value.id).toBe('src');
  });

  it('reveals a node by opening every branch on the way to it', () => {
    const tree = createTree({ roots: fileTree(), height: 10, width: 20 });
    expect(tree.reveal('w/tree.ts')).toBe(true);
    expect(tree.value.id).toBe('w/tree.ts');
    expect(tree.expandedIds().sort()).toEqual(['src', 'src/tui', 'src/tui/widgets']);
  });

  it('reveals a root without opening anything', () => {
    const tree = createTree({ roots: fileTree(), height: 10, width: 20 });
    expect(tree.reveal('docs')).toBe(true);
    expect(tree.value.id).toBe('docs');
    expect(tree.expandedIds()).toEqual([]);
  });

  it('refuses to reveal what is not there', () => {
    const tree = createTree({ roots: fileTree(), height: 5, width: 20 });
    expect(tree.reveal('nope')).toBe(false);
    expect(tree.reveal(null as unknown as string)).toBe(false);
  });

  it('keeps the selected node across setRoots', () => {
    const tree = createTree({ roots: fileTree(), expanded: ['src'], height: 10, width: 20 });
    tree.handleKey(key('down'));
    expect(tree.value.id).toBe('src/index.ts');
    tree.setRoots(fileTree());
    expect(tree.value.id).toBe('src/index.ts');
  });

  it('falls back to the top when the selected node is gone', () => {
    const tree = createTree({ roots: fileTree(), expanded: ['src'], height: 10, width: 20 });
    tree.handleKey(key('down'));
    tree.setRoots([{ id: 'other', label: 'other' }]);
    expect(tree.value.id).toBe('other');
  });

  it('survives setRoots with nothing', () => {
    const tree = createTree({ roots: fileTree(), height: 5, width: 20 });
    tree.setRoots(null as unknown as TreeItem[]);
    expect(tree.rows).toBe(0);
    expect(tree.value.id).toBeNull();
  });

  it('reports the depth of what is selected', () => {
    const tree = createTree({ roots: fileTree(), height: 10, width: 20 });
    tree.reveal('w/tree.ts');
    expect(tree.value.depth).toBe(3);
  });
});

describe('createTree — callbacks (v1.12.1)', () => {
  it('reports a change once, and not on construction', () => {
    // A factory that calls back before returning hands the caller a change to
    // a thing they do not hold yet.
    const seen: (string | null)[] = [];
    const tree = createTree({
      roots: fileTree(), expanded: ['src'], height: 10, width: 20,
      onChange: (v) => seen.push(v.id),
    });
    expect(seen).toEqual([]);
    tree.handleKey(key('down'));
    tree.handleKey(key('down'));
    tree.handleKey(key('up'));
    expect(seen).toEqual(['src/index.ts', 'src/tui', 'src/index.ts']);
  });

  it('does not report a move that went nowhere', () => {
    const seen: (string | null)[] = [];
    const tree = createTree({
      roots: fileTree(), height: 10, width: 20, onChange: (v) => seen.push(v.id),
    });
    tree.handleKey(key('up'));
    expect(seen).toEqual([]);
  });

  it('reports every toggle', () => {
    const seen: string[] = [];
    const tree = createTree({
      roots: fileTree(), height: 10, width: 20, onToggle: (n, open) => seen.push(`${n.id}:${open}`),
    });
    tree.expand('src');
    tree.collapse('src');
    tree.toggle('src');
    expect(seen).toEqual(['src:true', 'src:false', 'src:true']);
  });

  it('asks a lazy branch for its children once', () => {
    const asked: string[] = [];
    const tree = createTree({
      roots: [{ id: 'lazy', label: 'lazy', expandable: true }],
      height: 5, width: 20,
      onExpand: (n) => asked.push(n.id),
    });
    tree.expand('lazy');
    tree.collapse('lazy');
    tree.expand('lazy');
    expect(asked).toEqual(['lazy']);
    expect(tree.rows).toBe(1);
  });

  it('draws the children of a lazy branch once they arrive', () => {
    const tree = createTree({
      roots: [{ id: 'lazy', label: 'lazy', expandable: true }],
      height: 5, width: 20,
      onExpand: () => {
        tree.setRoots([{
          id: 'lazy', label: 'lazy', expandable: true,
          children: [{ id: 'lazy/a', label: 'a' }],
        }]);
      },
    });
    tree.expand('lazy');
    expect(tree.rows).toBe(2);
  });
});

describe('createTree — expansion (v1.12.1)', () => {
  it('opens and closes everything', () => {
    const tree = createTree({ roots: fileTree(), height: 30, width: 20 });
    tree.expandAll();
    expect(tree.rows).toBe(10);
    tree.collapseAll();
    expect(tree.rows).toBe(2);
  });

  it('keeps the selection through expandAll and collapseAll', () => {
    const tree = createTree({ roots: fileTree(), height: 30, width: 20 });
    tree.reveal('docs');
    tree.expandAll();
    expect(tree.value.id).toBe('docs');
    tree.collapseAll();
    expect(tree.value.id).toBe('docs');
  });

  it('refuses to toggle a leaf or a node that is not there', () => {
    const tree = createTree({ roots: fileTree(), expanded: ['src'], height: 10, width: 20 });
    expect(tree.expand('src/index.ts')).toBe(false);
    expect(tree.expand('nope')).toBe(false);
    expect(tree.collapse('nope')).toBe(false);
    expect(tree.expand('src')).toBe(false);
    expect(tree.collapse('docs')).toBe(false);
  });

  it('ignores a non-string id in the initial expansion', () => {
    const tree = createTree({
      roots: fileTree(), expanded: ['src', 7 as unknown as string], height: 10, width: 20,
    });
    expect(tree.rows).toBe(5);
  });

  it('goes back to how it started', () => {
    const tree = createTree({ roots: fileTree(), expanded: ['src'], height: 10, width: 20 });
    tree.expandAll();
    tree.handleKey(key('down'));
    tree.reset();
    expect(tree.expandedIds()).toEqual(['src']);
    expect(tree.value.id).toBe('src');
  });

  it('goes back to nothing expanded when it started that way', () => {
    const tree = createTree({ roots: fileTree(), height: 10, width: 20 });
    tree.expandAll();
    tree.reset();
    expect(tree.expandedIds()).toEqual([]);
  });
});

describe('createTree — in a tree of nodes (v1.12.1)', () => {
  it('is a focusable node that draws itself', () => {
    const tree = createTree({ roots: fileTree(), expanded: ['src'], id: 'files', height: 6, width: 20 });
    expect(tree.spec.id).toBe('files');
    expect(tree.spec.focusable).toBe(true);
    const drawn = tree.spec.view?.({ focused: true, width: 20, height: 6 });
    expect(String(drawn).split('\n')).toHaveLength(5);
  });

  it('makes up an id when it was not given one, so it can take focus', () => {
    const tree = createTree({ roots: fileTree(), height: 6, width: 20 });
    expect(tree.spec.id).toMatch(/^widget-\d+$/);
  });

  it('selects the row that was clicked', () => {
    const tree = createTree({ roots: fileTree(), expanded: ['src'], height: 10, width: 20 });
    expect(tree.spec.onClick?.(click(10, 2))).toBe(true);
    expect(tree.value.id).toBe('src/tui');
  });

  it('toggles when the twisty itself is clicked', () => {
    const tree = createTree({ roots: fileTree(), expanded: ['src'], height: 10, width: 20 });
    // Row 2 is `├── ▸ tui`: the mark sits right after the four-cell connector.
    tree.spec.onClick?.(click(4, 2));
    expect(tree.isExpanded('src/tui')).toBe(true);
    tree.spec.onClick?.(click(4, 2));
    expect(tree.isExpanded('src/tui')).toBe(false);
  });

  it('activates on a double click', () => {
    const opened: string[] = [];
    const tree = createTree({
      roots: fileTree(), expanded: ['src'], height: 10, width: 20,
      onActivate: (n) => opened.push(n.id),
    });
    tree.spec.onClick?.(click(10, 1, 2));
    expect(opened).toEqual(['src/index.ts']);
    tree.spec.onClick?.(click(10, 1, 1));
    expect(opened).toEqual(['src/index.ts']);
  });

  it('ignores a click past the last row', () => {
    const tree = createTree({ roots: fileTree(), height: 10, width: 20 });
    expect(tree.spec.onClick?.(click(2, 9))).toBe(false);
    expect(tree.spec.onClick?.(click(2, -1))).toBe(false);
  });

  it('does not toggle on a click beside the twisty', () => {
    const tree = createTree({ roots: fileTree(), height: 10, width: 20 });
    tree.spec.onClick?.(click(8, 0));
    expect(tree.isExpanded('src')).toBe(false);
  });
});

describe('createTree — corners (v1.12.1)', () => {
  it('takes roots after starting with none', () => {
    const tree = createTree({ roots: [], height: 5, width: 20 });
    expect(tree.value.id).toBeNull();
    tree.setRoots(fileTree());
    expect(tree.value.id).toBe('src');
  });

  it('skips an id-less node when expanding everything', () => {
    const tree = createTree({
      roots: [
        { label: 'nameless', children: [{ id: 'hidden', label: 'hidden' }] } as unknown as TreeItem,
        { id: 'real', label: 'real', children: [{ id: 'real/a', label: 'a' }] },
      ],
      height: 10,
      width: 20,
    });
    tree.expandAll();
    expect(tree.expandedIds()).toEqual(['real']);
    expect(tree.rows).toBe(2);
  });

  it('will not reveal a node under an id-less branch', () => {
    // The flattening skips a node with no id, so a path through one cannot be
    // drawn and must not be claimed as revealed.
    const tree = createTree({
      roots: [{ label: 'nameless', children: [{ id: 'buried', label: 'buried' }] } as unknown as TreeItem],
      height: 5,
      width: 20,
    });
    expect(tree.reveal('buried')).toBe(false);
  });
});

describe('createTree — one table of connectors (v1.12.2)', () => {
  it('draws the same connectors the static renderer does', () => {
    // Two modules drew trees and each carried its own glyphs: four cells in
    // `renderTree`, three in the widget, in the same library.
    const tree = createTree({
      roots: [{ id: 'r', label: 'r', children: [
        { id: 'a', label: 'a' },
        { id: 'b', label: 'b', children: [{ id: 'c', label: 'c' }] },
      ] }],
      expanded: ['r', 'b'],
      height: 6,
      width: 20,
    });
    expect(tree.render().map((r) => r.trimEnd())).toEqual([
      '▾ r',
      '├── a',
      '└── ▾ b',
      '    └── c',
    ]);
  });

  it('takes every style the static renderer takes', () => {
    const roots = [{ id: 'r', label: 'r', children: [{ id: 'a', label: 'a' }] }];
    const rows = (style: 'normal' | 'rounded' | 'heavy' | 'ascii'): string[] =>
      createTree({ roots, expanded: ['r'], height: 4, width: 14, style })
        .render().map((r) => r.trimEnd());

    expect(rows('normal')).toEqual(['▾ r', '└── a']);
    expect(rows('rounded')).toEqual(['▾ r', '╰── a']);
    expect(rows('heavy')).toEqual(['▾ r', '┗━━ a']);
    // The markers follow the style: a terminal that cannot draw `└──` cannot
    // draw `▾` either, so `ascii` has to change both or it changes nothing.
    expect(rows('ascii')).toEqual(['v r', '`-- a']);
  });

  it('falls back to normal for a style it does not know', () => {
    const tree = createTree({
      roots: [{ id: 'r', label: 'r', children: [{ id: 'a', label: 'a' }] }],
      expanded: ['r'],
      height: 4,
      width: 14,
      style: 'neon' as unknown as 'normal',
    });
    expect(tree.render().map((r) => r.trimEnd())).toEqual(['▾ r', '└── a']);
  });

  it('still lets a caller override the markers', () => {
    const tree = createTree({
      roots: [{ id: 'r', label: 'r', children: [{ id: 'a', label: 'a' }] }],
      height: 4,
      width: 14,
      style: 'ascii',
      markers: { open: '-', closed: '+' },
    });
    expect(tree.render()[0]?.trimEnd()).toBe('+ r');
  });
});

import { createApp, signal, computed, viewport, flushEffects, createModal } from '../tui/index.js';
import { stripAnsi } from '../utils/helpers.js';
import type { AppInput, AppOutput, NodeSpec } from '../tui/index.js';

// ─────────────────────────────────────────────
//  Phase 9 — the application loop (v1.10.2)
//
//  The whole module is driven here by a fake stdin and read back as a string:
//  no terminal, no raw mode, no real process. That is the point of injecting
//  I/O, and it is why an app can be asserted on the way a pure function can.
// ─────────────────────────────────────────────

const { EventEmitter } = require('node:events') as typeof import('node:events');

interface Harness {
  input: AppInput & { emit: (event: string, ...args: unknown[]) => void };
  output: AppOutput;
  type: (...chunks: string[]) => void;
  written: () => string;
  clear: () => void;
  rawModes: boolean[];
  listeners: () => number;
}

const harness = (
  opts: { isTTY?: boolean; columns?: number; rows?: number; failRawMode?: boolean } = {},
): Harness => {
  const emitter = new EventEmitter();
  const input = emitter as unknown as Harness['input'];
  const rawModes: boolean[] = [];
  input.isTTY = opts.isTTY !== false;
  input.setRawMode = (mode: boolean): void => {
    rawModes.push(mode);
    if (opts.failRawMode === true && mode === true) throw new Error('not a tty');
  };
  input.resume = (): void => {};
  input.setEncoding = (): void => {};

  let buffer = '';
  const output: AppOutput = { write: (s: string): void => { buffer += s; } };
  if (opts.columns !== undefined) output.columns = opts.columns;
  if (opts.rows !== undefined) output.rows = opts.rows;

  return {
    input,
    output,
    type: (...chunks: string[]): void => {
      for (const chunk of chunks) emitter.emit('data', chunk);
    },
    written: (): string => buffer,
    clear: (): void => { buffer = ''; },
    rawModes,
    listeners: (): number => emitter.listenerCount('data'),
  };
};

/** Let the microtask queue drain, for the paths that do not flush by hand. */
const tick = (): Promise<void> => new Promise((resolve) => { setImmediate(resolve); });

describe('createApp — drawing (v1.10.2)', () => {
  it('draws the first frame on creation and exposes it', () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output, width: 10, height: 4,
      root: { layout: 'rows', children: [{ view: () => 'one' }, { view: () => 'two' }] },
    });
    expect(app.frame()).toEqual(['one', 'two']);
    expect(stripAnsi(h.written())).toContain('one');
    app.stop();
  });

  it('hides the cursor on start and shows it again on stop', () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output, root: { view: () => 'x' },
    });
    expect(h.written()).toContain('\x1b[?25l');
    expect(h.written()).not.toContain('\x1b[?25h');
    app.stop();
    expect(h.written()).toContain('\x1b[?25h');
  });

  it('redraws when a signal a view read changes, and only then', async () => {
    const h = harness();
    const count = signal(0);
    const unread = signal('nobody reads me');
    let draws = 0;
    const app = createApp({
      input: h.input, output: h.output, width: 12, height: 3,
      root: { view: () => { draws++; return `count: ${count.get()}`; } },
    });
    expect(draws).toBe(1);

    count.set(1);
    await tick();
    expect(draws).toBe(2);
    expect(app.frame()).toEqual(['count: 1']);

    unread.set('still nobody');
    await tick();
    expect(draws).toBe(2);           // nothing drawn from it, nothing to redraw

    count.set(1);                    // Object.is-equal
    await tick();
    expect(draws).toBe(2);
    app.stop();
  });

  it('batches a run of writes into one redraw', async () => {
    const h = harness();
    const a = signal(0);
    const b = signal(0);
    let draws = 0;
    const app = createApp({
      input: h.input, output: h.output,
      root: { view: () => { draws++; return `${a.get()}-${b.get()}`; } },
    });
    a.set(1);
    b.set(2);
    a.set(3);
    await tick();
    expect(draws).toBe(2);
    expect(app.frame()).toEqual(['3-2']);
    app.stop();
  });

  it('does not redraw when a computed the view reads comes out the same', async () => {
    const h = harness();
    const n = signal(2);
    const parity = computed(() => (n.get() % 2 === 0 ? 'even' : 'odd'));
    let draws = 0;
    const app = createApp({
      input: h.input, output: h.output,
      root: { view: () => { draws++; return parity.get(); } },
    });
    expect(draws).toBe(1);
    n.set(4);                        // still even
    await tick();
    expect(draws).toBe(1);
    n.set(5);
    await tick();
    expect(draws).toBe(2);
    expect(app.frame()).toEqual(['odd']);
    app.stop();
  });

  it('emits only what changed between frames', async () => {
    const h = harness();
    const line = signal('before');
    const app = createApp({
      input: h.input, output: h.output, width: 20, height: 3,
      root: {
        layout: 'rows',
        children: [
          { view: () => 'a stable header line' },
          { view: () => line.get() },
        ],
      },
    });
    h.clear();
    line.set('after');
    await tick();
    const delta = h.written();
    expect(stripAnsi(delta)).toContain('after');
    expect(stripAnsi(delta)).not.toContain('a stable header line');
    app.stop();
  });

  it('redraws on demand', () => {
    const h = harness();
    let n = 0;
    const app = createApp({
      input: h.input, output: h.output, root: { view: () => `n=${n}` },
    });
    n = 7;
    app.redraw();
    expect(app.frame()).toEqual(['n=7']);
    app.stop();
  });

  it('is a no-op to redraw after stopping', () => {
    const h = harness();
    let n = 0;
    const app = createApp({
      input: h.input, output: h.output, root: { view: () => `n=${n}` },
    });
    app.stop();
    n = 7;
    app.redraw();
    expect(app.frame()).toEqual(['n=0']);
  });

  it('hands back a copy of the frame, not the frame itself', () => {
    const h = harness();
    const app = createApp({ input: h.input, output: h.output, root: { view: () => 'x' } });
    const frame = app.frame();
    frame.push('vandalism');
    expect(app.frame()).toEqual(['x']);
    app.stop();
  });

  it('survives an output that throws', () => {
    const h = harness();
    const output: AppOutput = { write: (): void => { throw new Error('EPIPE'); } };
    const app = createApp({ input: h.input, output, root: { view: () => 'x' } });
    expect(app.frame()).toEqual(['x']);
    expect(() => app.stop()).not.toThrow();
  });
});

describe('createApp — size (v1.10.2)', () => {
  const sizeSeenBy = (opts: Parameters<typeof createApp>[0]): string => {
    let seen = '';
    const app = createApp({
      ...opts,
      root: { view: (ctx) => { seen = `${ctx.width}x${ctx.height}`; return 'x'; } },
    });
    app.stop();
    return seen;
  };

  it('prefers the explicit size', () => {
    const h = harness({ columns: 100, rows: 40 });
    expect(sizeSeenBy({
      input: h.input, output: h.output, width: 30, height: 9, root: { view: () => '' },
    })).toBe('30x9');
  });

  it('falls back to the stream size, then to 80x24', () => {
    const withStream = harness({ columns: 100, rows: 40 });
    expect(sizeSeenBy({
      input: withStream.input, output: withStream.output, root: { view: () => '' },
    })).toBe('100x40');

    const bare = harness();
    expect(sizeSeenBy({
      input: bare.input, output: bare.output, root: { view: () => '' },
    })).toBe('80x24');
  });

  it('ignores a size that is not a usable number', () => {
    const h = harness({ columns: 0, rows: Number.NaN });
    expect(sizeSeenBy({
      input: h.input, output: h.output,
      width: Number.NaN, height: Number.POSITIVE_INFINITY,
      root: { view: () => '' },
    })).toBe('80x24');
  });

  it('truncates a fractional size', () => {
    const h = harness();
    expect(sizeSeenBy({
      input: h.input, output: h.output, width: 33.9, height: 7.2, root: { view: () => '' },
    })).toBe('33x7');
  });
});

describe('createApp — focus (v1.10.2)', () => {
  const tree = (): NodeSpec => ({
    layout: 'rows',
    children: [
      { view: () => 'header' },
      { id: 'a', focusable: true, view: ({ focused }) => (focused ? '[a]' : ' a ') },
      { id: 'b', focusable: true, view: ({ focused }) => (focused ? '[b]' : ' b ') },
      { id: 'c', focusable: true, view: ({ focused }) => (focused ? '[c]' : ' c ') },
    ],
  });

  it('lands on the first focusable node and draws it as focused', () => {
    const h = harness();
    const app = createApp({ input: h.input, output: h.output, root: tree() });
    expect(app.focused()).toBe('a');
    expect(app.frame()).toEqual(['header', '[a]   ', ' b    ', ' c    ']);
    app.stop();
  });

  it('takes no focus when nothing is focusable', () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output, root: { view: () => 'static' },
    });
    expect(app.focused()).toBeNull();
    app.stop();
  });

  it('skips a focusable node that has no id, since focus is addressed by id', () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output,
      root: { children: [{ focusable: true, view: () => 'anon' }] },
    });
    expect(app.focused()).toBeNull();
    app.stop();
  });

  it('walks forward and wraps with Tab', () => {
    const h = harness();
    const app = createApp({ input: h.input, output: h.output, root: tree() });
    h.type('\t');
    expect(app.focused()).toBe('b');
    h.type('\t', '\t');
    expect(app.focused()).toBe('a');
    expect(app.frame()).toEqual(['header', '[a]   ', ' b    ', ' c    ']);
    app.stop();
  });

  it('walks backward and wraps with Shift+Tab', () => {
    const h = harness();
    const app = createApp({ input: h.input, output: h.output, root: tree() });
    h.type('\x1b[Z');
    expect(app.focused()).toBe('c');
    h.type('\x1b[Z');
    expect(app.focused()).toBe('b');
    app.stop();
  });

  it('leaves Tab to the tree when tabFocus is off', () => {
    const h = harness();
    const tabs: string[] = [];
    const app = createApp({
      input: h.input, output: h.output, tabFocus: false,
      root: {
        children: [{
          id: 'a', focusable: true, view: () => 'a',
          keys: { tab: () => { tabs.push('tab'); return true; } },
        }, { id: 'b', focusable: true, view: () => 'b' }],
      },
    });
    h.type('\t');
    expect(app.focused()).toBe('a');
    expect(tabs).toEqual(['tab']);
    app.stop();
  });

  it('moves focus by id, and reports an unknown id', () => {
    const h = harness();
    const app = createApp({ input: h.input, output: h.output, root: tree() });
    expect(app.focus('c')).toBe(true);
    expect(app.focused()).toBe('c');
    expect(app.frame()).toEqual(['header', ' a    ', ' b    ', '[c]   ']);
    expect(app.focus('nope')).toBe(false);
    expect(app.focused()).toBe('c');
    app.stop();
  });

  it('is a no-op to focus the node that already has focus', () => {
    const h = harness();
    const app = createApp({ input: h.input, output: h.output, root: tree() });
    h.clear();
    expect(app.focus('a')).toBe(true);
    expect(h.written()).toBe('');
    app.stop();
  });

  it('moves focus through the api as well as the keyboard', () => {
    const h = harness();
    const app = createApp({ input: h.input, output: h.output, root: tree() });
    app.focusNext();
    expect(app.focused()).toBe('b');
    app.focusPrevious();
    expect(app.focused()).toBe('a');
    app.focusPrevious();
    expect(app.focused()).toBe('c');
    app.stop();
  });

  it('does nothing when asked to move focus with nothing focusable', () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output, root: { view: () => 'static' },
    });
    expect(() => { app.focusNext(); app.focusPrevious(); }).not.toThrow();
    expect(app.focused()).toBeNull();
    app.stop();
  });

  it('starts from the first node when focus is not on the focusable list', () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output,
      root: { children: [{ id: 'only', focusable: true, view: () => 'o' }] },
    });
    expect(app.focused()).toBe('only');
    // one focusable node: Tab keeps it, both ways
    h.type('\t');
    expect(app.focused()).toBe('only');
    h.type('\x1b[Z');
    expect(app.focused()).toBe('only');
    app.stop();
  });
});

describe('createApp — keys (v1.10.2)', () => {
  it('routes a key to the focused node', () => {
    const h = harness();
    const hits: string[] = [];
    const app = createApp({
      input: h.input, output: h.output,
      root: {
        children: [
          {
            id: 'a', focusable: true, view: () => 'a',
            keys: { enter: () => { hits.push('a:enter'); return true; } },
          },
          {
            id: 'b', focusable: true, view: () => 'b',
            keys: { enter: () => { hits.push('b:enter'); return true; } },
          },
        ],
      },
    });
    h.type('\r');
    app.focus('b');
    h.type('\r');
    expect(hits).toEqual(['a:enter', 'b:enter']);
    app.stop();
  });

  it('bubbles an unhandled key to the ancestors, nearest first', () => {
    const h = harness();
    const order: string[] = [];
    const app = createApp({
      input: h.input, output: h.output,
      root: {
        keys: { x: () => { order.push('root'); return true; } },
        children: [{
          keys: { x: () => { order.push('middle'); } },     // no return → bubbles
          children: [{
            id: 'leaf', focusable: true, view: () => 'leaf',
            keys: { x: () => { order.push('leaf'); return false; } },
          }],
        }],
      },
    });
    h.type('x');
    expect(order).toEqual(['leaf', 'middle', 'root']);
    app.stop();
  });

  it('stops bubbling at the first handler that returns true', () => {
    const h = harness();
    const order: string[] = [];
    const app = createApp({
      input: h.input, output: h.output,
      root: {
        keys: { x: () => { order.push('root'); return true; } },
        children: [{
          id: 'leaf', focusable: true, view: () => 'leaf',
          keys: { x: () => { order.push('leaf'); return true; } },
        }],
      },
    });
    h.type('x');
    expect(order).toEqual(['leaf']);
    app.stop();
  });

  it('runs the app bindings before the tree sees the key', () => {
    const h = harness();
    const order: string[] = [];
    const app = createApp({
      input: h.input, output: h.output,
      keys: { q: () => { order.push('app'); return true; } },
      root: {
        children: [{
          id: 'leaf', focusable: true, view: () => 'leaf',
          keys: { q: () => { order.push('leaf'); return true; } },
        }],
      },
    });
    h.type('q');
    expect(order).toEqual(['app']);
    app.stop();
  });

  it('counts an app binding that matched as consuming the key, whatever it returns', () => {
    const h = harness();
    const order: string[] = [];
    const app = createApp({
      input: h.input, output: h.output,
      keys: { q: () => { order.push('app'); } },      // no return
      root: {
        children: [{
          id: 'leaf', focusable: true, view: () => 'leaf',
          keys: { q: () => { order.push('leaf'); return true; } },
        }],
      },
    });
    h.type('q');
    expect(order).toEqual(['app']);
    app.stop();
  });

  it('ignores a binding whose handler is not a function', () => {
    const h = harness();
    const hits: string[] = [];
    const app = createApp({
      input: h.input, output: h.output,
      keys: { x: 'not a function' as unknown as () => void },
      root: {
        children: [{
          id: 'leaf', focusable: true, view: () => 'leaf',
          keys: {
            x: null as unknown as () => boolean,
            y: () => { hits.push('y'); return true; },
          },
        }],
      },
    });
    expect(() => h.type('x', 'y')).not.toThrow();
    expect(hits).toEqual(['y']);
    app.stop();
  });

  it('ignores keys with nothing focused and no app bindings', () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output, root: { view: () => 'static' },
    });
    expect(() => h.type('abc')).not.toThrow();
    expect(app.frame()).toEqual(['static']);
    app.stop();
  });

  it('applies the writes a handler made before the next assertion', () => {
    const h = harness();
    const n = signal(0);
    const app = createApp({
      input: h.input, output: h.output,
      keys: { j: () => { n.update((v) => v + 1); return true; } },
      root: { view: () => `n=${n.get()}` },
    });
    h.type('j');
    expect(app.frame()).toEqual(['n=1']);      // no await: handleChunk flushes
    h.type('jj');
    expect(app.frame()).toEqual(['n=3']);
    app.stop();
  });

  it('handles several keys in one chunk', () => {
    const h = harness();
    const typed: string[] = [];
    const app = createApp({
      input: h.input, output: h.output,
      root: {
        children: [{
          id: 'leaf', focusable: true, view: () => 'leaf',
          keys: {
            a: () => { typed.push('a'); return true; },
            b: () => { typed.push('b'); return true; },
            up: () => { typed.push('up'); return true; },
          },
        }],
      },
    });
    h.type('ab\x1b[A');
    expect(typed).toEqual(['a', 'b', 'up']);
    app.stop();
  });

  it('ignores input that arrives after stopping', () => {
    const h = harness();
    const hits: string[] = [];
    const app = createApp({
      input: h.input, output: h.output,
      keys: { x: () => { hits.push('x'); return true; } },
      root: { view: () => 'x' },
    });
    app.stop();
    h.type('x');
    expect(hits).toEqual([]);
  });

  it('stops processing the rest of a chunk once a handler stopped the app', () => {
    const h = harness();
    const hits: string[] = [];
    const app = createApp({
      input: h.input, output: h.output,
      keys: {
        q: () => { hits.push('q'); app.stop(); return true; },
        x: () => { hits.push('x'); return true; },
      },
      root: { view: () => 'x' },
    });
    h.type('qxxx');
    expect(hits).toEqual(['q']);
  });
});

describe('createApp — Ctrl+C (v1.10.2)', () => {
  it('stops the app and resolves with undefined', async () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output, root: { view: () => 'x' },
    });
    h.type('\x03');
    await expect(app.done).resolves.toBeUndefined();
    expect(h.rawModes).toEqual([true, false]);
  });

  it('never calls process.exit', () => {
    const h = harness();
    const exit = jest.spyOn(process, 'exit').mockImplementation(((): never => {
      throw new Error('process.exit was called');
    }) as never);
    try {
      const app = createApp({
        input: h.input, output: h.output, root: { view: () => 'x' },
      });
      h.type('\x03');
      expect(exit).not.toHaveBeenCalled();
      app.stop();
    } finally {
      exit.mockRestore();
    }
  });

  it('lets Ctrl+C reach the bindings when exitOnCtrlC is off', async () => {
    const h = harness();
    const hits: string[] = [];
    const app = createApp({
      input: h.input, output: h.output, exitOnCtrlC: false,
      keys: { 'ctrl+c': () => { hits.push('asked first'); return true; } },
      root: { view: () => 'x' },
    });
    h.type('\x03');
    expect(hits).toEqual(['asked first']);
    app.stop('still here' as never);
    await expect(app.done).resolves.toBe('still here');
  });

  it('keeps running with exitOnCtrlC off and nothing bound to it', () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output, exitOnCtrlC: false, root: { view: () => 'alive' },
    });
    h.type('\x03');
    expect(app.frame()).toEqual(['alive']);
    app.stop();
  });
});

describe('createApp — stopping (v1.10.2)', () => {
  it('resolves done with the value it was stopped with', async () => {
    const h = harness();
    const app = createApp<string>({
      input: h.input, output: h.output, root: { view: () => 'x' },
    });
    app.stop('chosen');
    await expect(app.done).resolves.toBe('chosen');
  });

  it('is idempotent, and the first value wins', async () => {
    const h = harness();
    const app = createApp<string>({
      input: h.input, output: h.output, root: { view: () => 'x' },
    });
    app.stop('first');
    app.stop('second');
    await expect(app.done).resolves.toBe('first');
    expect(h.rawModes).toEqual([true, false]);      // restored once, not twice
  });

  it('removes its stdin listener', () => {
    const h = harness();
    const app = createApp({ input: h.input, output: h.output, root: { view: () => 'x' } });
    expect(h.listeners()).toBe(1);
    app.stop();
    expect(h.listeners()).toBe(0);
  });

  it('erases the frame by default, and keeps it with keep', () => {
    const erase = harness();
    const a = createApp({
      input: erase.input, output: erase.output,
      root: { layout: 'rows', children: [{ view: () => '1' }, { view: () => '2' }] },
    });
    erase.clear();
    a.stop();
    expect(erase.written()).toContain('\x1b[J');

    const keep = harness();
    const b = createApp({
      input: keep.input, output: keep.output, keep: true,
      root: { layout: 'rows', children: [{ view: () => '1' }, { view: () => '2' }] },
    });
    keep.clear();
    b.stop();
    expect(keep.written()).not.toContain('\x1b[J');
    expect(keep.written()).toContain('\n');
  });

  it('writes no frame-clearing escape when nothing was ever drawn', () => {
    const h = harness();
    const app = createApp({ input: h.input, output: h.output, root: {} });
    expect(app.frame()).toEqual([]);
    h.clear();
    app.stop();
    // Bracketed paste is on by default, so leaving it enabled for whatever
    // runs next is the one other thing stopping has to undo.
    expect(h.written()).toBe('\x1b[?2004l\x1b[?25h');
  });

  it('survives a stdin that refuses to restore cooked mode', () => {
    const h = harness();
    const app = createApp({ input: h.input, output: h.output, root: { view: () => 'x' } });
    h.input.setRawMode = (): void => { throw new Error('gone'); };
    expect(() => app.stop()).not.toThrow();
  });

  it('stops redrawing once stopped', async () => {
    const h = harness();
    const n = signal(0);
    let draws = 0;
    const app = createApp({
      input: h.input, output: h.output,
      root: { view: () => { draws++; return `n=${n.get()}`; } },
    });
    app.stop();
    n.set(1);
    await tick();
    expect(draws).toBe(1);
  });
});

describe('createApp — mounting (v1.10.2)', () => {
  it('mounts every node once, parents before children, and tears down on stop', () => {
    const h = harness();
    const events: string[] = [];
    const node = (id: string, children?: NodeSpec[]): NodeSpec => ({
      id,
      view: () => id,
      onMount: () => {
        events.push(`mount:${id}`);
        return () => events.push(`unmount:${id}`);
      },
      ...(children ? { children } : {}),
    });

    const app = createApp({
      input: h.input, output: h.output,
      root: node('root', [node('a'), node('b', [node('b1')])]),
    });
    expect(events).toEqual(['mount:root', 'mount:a', 'mount:b', 'mount:b1']);
    app.stop();
    expect(events.slice(4)).toEqual([
      'unmount:root', 'unmount:a', 'unmount:b', 'unmount:b1',
    ]);
  });

  it('mounts a node that draws nothing', () => {
    const h = harness();
    const mounted: string[] = [];
    const app = createApp({
      input: h.input, output: h.output,
      root: {
        children: [
          { id: 'ghost', view: () => '', onMount: () => { mounted.push('ghost'); } },
        ],
      },
    });
    expect(mounted).toEqual(['ghost']);
    expect(app.frame()).toEqual([]);
    app.stop();
  });

  it('accepts an onMount that returns nothing', () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output,
      root: { view: () => 'x', onMount: () => undefined },
    });
    expect(() => app.stop()).not.toThrow();
  });

  it('runs the rest of the teardowns when one throws', () => {
    const h = harness();
    const ran: string[] = [];
    const app = createApp({
      input: h.input, output: h.output,
      root: {
        children: [
          { onMount: () => () => { ran.push('first'); throw new Error('boom'); } },
          { onMount: () => () => { ran.push('second'); } },
        ],
      },
    });
    expect(() => app.stop()).not.toThrow();
    expect(ran).toEqual(['first', 'second']);
  });
});

describe('createApp — gestures (v1.12.0)', () => {
  const gestureTree = (log: string[]): NodeSpec => ({
    id: 'root', layout: 'rows',
    children: [
      {
        id: 'top', view: () => 'aaaaa',
        onHover: (ev) => { log.push(`hover:${ev.phase}`); return true; },
        onClick: (ev) => { log.push(`click×${ev.count}@${ev.localX},${ev.localY}`); return true; },
        onDrag: (ev) => { log.push(`drag:${ev.phase}:${ev.dx},${ev.dy}`); return true; },
      },
      { id: 'bottom', view: () => 'bbbbb' },
    ],
  });

  it('asks the terminal for the reports the chosen mode needs', () => {
    for (const [mode, code] of [['click', '1000'], ['drag', '1002'], ['motion', '1003']] as const) {
      const h = harness();
      const app = createApp({
        input: h.input, output: h.output, mouse: mode, root: { view: () => 'x' },
      });
      expect(h.written()).toContain(`\x1b[?${code}h`);
      app.stop();
      expect(h.written()).toContain(`\x1b[?${code}l`);
    }
  });

  it('derives a click, a double click and a hover', () => {
    const h = harness();
    const log: string[] = [];
    let now = 0;
    const app = createApp({
      input: h.input, output: h.output, mouse: 'motion', now: () => now,
      root: gestureTree(log),
    });
    h.type('\x1b[<35;3;1M');                 // motion, no button → hover
    now = 50; h.type('\x1b[<0;3;1M');
    now = 70; h.type('\x1b[<0;3;1m');        // press + release in place → click
    now = 120; h.type('\x1b[<0;3;1M');
    now = 150; h.type('\x1b[<0;3;1m');       // again, inside the window → double
    expect(log).toEqual(['hover:enter', 'click×1@2,0', 'click×2@2,0']);
    app.stop();
  });

  it('keeps delivering a drag to the node it began on', () => {
    // The pointer leaves 'top' on the second report; without pointer capture
    // the drag would stop arriving exactly when it became useful.
    const h = harness();
    const log: string[] = [];
    let now = 0;
    const app = createApp({
      input: h.input, output: h.output, mouse: 'drag', now: () => now,
      root: gestureTree(log),
    });
    h.type('\x1b[<0;3;1M');
    now = 10; h.type('\x1b[<32;6;2M');
    now = 20; h.type('\x1b[<0;6;2m');
    expect(log).toEqual(['hover:enter', 'drag:start:3,1', 'drag:move:3,1', 'drag:end:3,1']);
    app.stop();
  });

  it('still delivers the raw report to onMouse alongside the gestures', () => {
    const h = harness();
    const log: string[] = [];
    const app = createApp({
      input: h.input, output: h.output, mouse: 'click', now: () => 0,
      root: {
        id: 'root', layout: 'rows',
        children: [{
          id: 'top', view: () => 'aaaaa',
          onMouse: (ev) => { log.push(`raw:${ev.action}`); return false; },
          onClick: () => { log.push('click'); return true; },
        }],
      },
    });
    h.type('\x1b[<0;3;1M');
    h.type('\x1b[<0;3;1m');
    expect(log).toEqual(['raw:down', 'raw:up', 'click']);
    app.stop();
  });

  it('ignores a gesture on a node with no handler for it', () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output, mouse: 'motion', now: () => 0,
      root: { id: 'root', view: () => 'plain' },
    });
    expect(() => h.type('\x1b[<35;2;1M')).not.toThrow();
    expect(() => h.type('\x1b[<64;2;1M')).not.toThrow();
    app.stop();
  });

  it('drops a gesture whose target left the tree', () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output, mouse: 'motion', now: () => 0,
      root: { id: 'root', view: () => 'x' }, width: 10, height: 3,
    });
    // Row 2 is outside the single-line root, so nothing is under the pointer.
    expect(() => h.type('\x1b[<35;9;3M')).not.toThrow();
    app.stop();
  });
});

describe('createApp — mouse (v1.10.2)', () => {
  const clickTree = (log: string[]): NodeSpec => ({
    id: 'root', layout: 'rows',
    onMouse: (ev) => { log.push(`root:${ev.localX},${ev.localY}`); return true; },
    children: [
      {
        id: 'top', view: () => 'aaaaa',
        onMouse: (ev) => { log.push(`top:${ev.action}:${ev.localX},${ev.localY}`); return true; },
      },
      { id: 'bottom', view: () => 'bbbbb' },
    ],
  });

  it('enables and disables mouse reporting only when asked', () => {
    const off = harness();
    const a = createApp({ input: off.input, output: off.output, root: { view: () => 'x' } });
    expect(off.written()).not.toContain('\x1b[?1000h');
    a.stop();
    expect(off.written()).not.toContain('\x1b[?1000l');

    const on = harness();
    const b = createApp({
      input: on.input, output: on.output, mouse: true, root: { view: () => 'x' },
    });
    expect(on.written()).toContain('\x1b[?1000h');
    expect(on.written()).toContain('\x1b[?1006h');
    b.stop();
    expect(on.written()).toContain('\x1b[?1000l');
    expect(on.written()).toContain('\x1b[?1006l');
  });

  it('routes a click to the node under it, in that node’s own coordinates', () => {
    const h = harness();
    const log: string[] = [];
    const app = createApp({
      input: h.input, output: h.output, mouse: true, root: clickTree(log),
    });
    h.type('\x1b[<0;3;1M');      // 1-based column 3, row 1 → (2,0) → 'top'
    expect(log).toEqual(['top:down:2,0']);
    app.stop();
  });

  it('bubbles a click past a node that did not handle it', () => {
    const h = harness();
    const log: string[] = [];
    const app = createApp({
      input: h.input, output: h.output, mouse: true, root: clickTree(log),
    });
    h.type('\x1b[<0;2;2M');      // row 2 → 'bottom', which has no handler
    expect(log).toEqual(['root:1,1']);
    app.stop();
  });

  it('bubbles when a handler declines by returning false', () => {
    const h = harness();
    const log: string[] = [];
    const app = createApp({
      input: h.input, output: h.output, mouse: true,
      root: {
        id: 'root',
        onMouse: () => { log.push('root'); return true; },
        children: [{
          id: 'kid', view: () => 'kid',
          onMouse: () => { log.push('kid'); return false; },
        }],
      },
    });
    h.type('\x1b[<0;1;1M');
    expect(log).toEqual(['kid', 'root']);
    app.stop();
  });

  it('drops a click that lands on nothing', () => {
    const h = harness();
    const log: string[] = [];
    const app = createApp({
      input: h.input, output: h.output, mouse: true, root: clickTree(log),
    });
    h.type('\x1b[<0;40;20M');
    expect(log).toEqual([]);
    app.stop();
  });

  it('reports the release and the wheel as well as the press', () => {
    const h = harness();
    const seen: string[] = [];
    const app = createApp({
      input: h.input, output: h.output, mouse: true,
      root: {
        id: 'pad', view: () => 'pad',
        onMouse: (ev) => { seen.push(`${ev.action}:${ev.button}:${ev.wheel ?? '-'}`); return true; },
      },
    });
    h.type('\x1b[<0;1;1M', '\x1b[<0;1;1m', '\x1b[<64;1;1M', '\x1b[<65;1;1M');
    expect(seen).toEqual(['down:left:-', 'up:left:-', 'wheel:none:up', 'wheel:none:down']);
    app.stop();
  });

  it('treats a mouse report as keys when mouse is off', () => {
    const h = harness();
    const clicks: string[] = [];
    const app = createApp({
      input: h.input, output: h.output,                   // mouse not enabled
      root: {
        id: 'pad', view: () => 'pad',
        onMouse: () => { clicks.push('click'); return true; },
      },
    });
    expect(() => h.type('\x1b[<0;1;1M')).not.toThrow();
    expect(clicks).toEqual([]);
    app.stop();
  });

  it('separates a mouse report from the keys around it in one chunk', () => {
    const h = harness();
    const log: string[] = [];
    const app = createApp({
      input: h.input, output: h.output, mouse: true,
      root: {
        id: 'pad', focusable: true, view: () => 'pad',
        keys: { a: () => { log.push('key:a'); return true; }, b: () => { log.push('key:b'); return true; } },
        onMouse: () => { log.push('click'); return true; },
      },
    });
    h.type('a\x1b[<0;1;1Mb');
    expect(log).toEqual(['key:a', 'click', 'key:b']);
    app.stop();
  });

  it('ignores a malformed mouse report without losing the chunk', () => {
    const h = harness();
    const log: string[] = [];
    const app = createApp({
      input: h.input, output: h.output, mouse: true,
      root: {
        id: 'pad', focusable: true, view: () => 'pad',
        keys: { a: () => { log.push('key:a'); return true; } },
        onMouse: () => { log.push('click'); return true; },
      },
    });
    // the broken tail is handed to the key parser rather than dropped, so it
    // is chosen here to contain no bound key of its own
    expect(() => h.type('a\x1b[<;;;')).not.toThrow();
    expect(log).toEqual(['key:a']);
    expect(() => h.type('\x1b[<9999')).not.toThrow();
    app.stop();
  });

  it('ignores a node whose onMouse is not a function', () => {
    const h = harness();
    const log: string[] = [];
    const app = createApp({
      input: h.input, output: h.output, mouse: true,
      root: {
        id: 'root',
        onMouse: () => { log.push('root'); return true; },
        children: [{
          id: 'kid', view: () => 'kid',
          onMouse: 'nope' as unknown as () => boolean,
        }],
      },
    });
    h.type('\x1b[<0;1;1M');
    expect(log).toEqual(['root']);
    app.stop();
  });
});

describe('createApp — without a TTY (v1.10.2)', () => {
  it('draws one frame and resolves, as the prompts do', async () => {
    const h = harness({ isTTY: false });
    const app = createApp<string>({
      input: h.input, output: h.output, width: 10, height: 2,
      root: { view: () => 'headless' },
    });
    expect(app.frame()).toEqual(['headless']);
    expect(h.rawModes).toEqual([]);
    expect(h.listeners()).toBe(0);
    await expect(app.done).resolves.toBeUndefined();
    // the frame is the output: no cursor escapes, no erase
    expect(h.written()).toBe('headless\n');
  });

  it('leaves the frame alone when it was asked to keep it, too', async () => {
    const h = harness({ isTTY: false });
    const app = createApp({
      input: h.input, output: h.output, keep: true,
      root: { layout: 'rows', children: [{ view: () => 'one' }, { view: () => 'two' }] },
    });
    await app.done;
    expect(h.written()).toBe('one\ntwo\n');
  });

  it('emits nothing at all for an empty frame with no TTY', async () => {
    const h = harness({ isTTY: false });
    const app = createApp({ input: h.input, output: h.output, root: {} });
    await app.done;
    expect(h.written()).toBe('');
  });

  it('skips the mouse escapes with no TTY, since nothing can send a report', async () => {
    const h = harness({ isTTY: false });
    const app = createApp({
      input: h.input, output: h.output, mouse: true, root: { view: () => 'x' },
    });
    await app.done;
    expect(h.written()).not.toContain('\x1b[?1000');
  });

  it('keeps running with stopWithoutTTY off, for a harness that drives it', async () => {
    const h = harness({ isTTY: false });
    const app = createApp<string>({
      input: h.input, output: h.output, stopWithoutTTY: false,
      root: { view: () => 'headless' },
    });
    expect(app.frame()).toEqual(['headless']);
    expect(h.listeners()).toBe(0);
    h.type('x');                              // nothing is listening
    let settled = false;
    void app.done.then(() => { settled = true; });
    await tick();
    expect(settled).toBe(false);
    app.stop('done');
    await expect(app.done).resolves.toBe('done');
    // and it restores the terminal as usual, because it was told to behave
    // like a running app
    expect(h.written()).toContain('\x1b[?25h');
  });

  it('stops itself when stdin refuses raw mode', async () => {
    const h = harness({ failRawMode: true });
    const app = createApp({
      input: h.input, output: h.output, root: { view: () => 'x' },
    });
    await expect(app.done).resolves.toBeUndefined();
    expect(h.listeners()).toBe(0);
  });

  it('runs on an input that offers none of the optional TTY methods', () => {
    const emitter = new EventEmitter();
    const input = emitter as unknown as AppInput;
    (input as { isTTY: boolean }).isTTY = true;
    let buffer = '';
    const app = createApp({
      input, output: { write: (s: string): void => { buffer += s; } },
      root: { view: () => 'minimal' },
    });
    expect(app.frame()).toEqual(['minimal']);
    expect(() => app.stop()).not.toThrow();
    expect(stripAnsi(buffer)).toContain('minimal');
  });
});

// ─────────────────────────────────────────────
//  The edges: the process defaults, a listener called after the app settled,
//  a focused node that is no longer in the tree, and a mouse report the
//  splitter accepts but the parser rejects.
// ─────────────────────────────────────────────

describe('createApp — edges (v1.10.2)', () => {
  it('defaults to the process streams', () => {
    const write = jest.spyOn(process.stdout, 'write').mockImplementation(() => true);
    try {
      const app = createApp({ width: 6, height: 2, root: { view: () => 'stdio' } });
      expect(app.frame()).toEqual(['stdio']);
      app.stop();
      expect(write).toHaveBeenCalled();
    } finally {
      write.mockRestore();
    }
  });

  it('ignores a data event carrying nothing', () => {
    const h = harness();
    const hits: string[] = [];
    const app = createApp({
      input: h.input, output: h.output,
      keys: { x: () => { hits.push('x'); return true; } },
      root: { view: () => 'x' },
    });
    expect(() => h.input.emit('data')).not.toThrow();
    expect(() => h.input.emit('data', undefined)).not.toThrow();
    expect(hits).toEqual([]);
    h.type('x');
    expect(hits).toEqual(['x']);
    app.stop();
  });

  it('drops a chunk that arrives after settling, listener or not', () => {
    const h = harness();
    const hits: string[] = [];
    const app = createApp({
      input: h.input, output: h.output,
      keys: { x: () => { hits.push('x'); return true; } },
      root: { view: () => 'x' },
    });
    // keep the listener the app installed, so it can be called after the app
    // stopped — which is what a stdin chunk already in flight does
    const listener = (h.input as unknown as {
      listeners: (event: string) => ((...args: unknown[]) => void)[];
    }).listeners('data')[0] as (...args: unknown[]) => void;
    app.stop();
    expect(() => listener('xxx')).not.toThrow();
    expect(hits).toEqual([]);
  });

  it('stops reading a chunk the moment a key stopped the app, mouse mode included', () => {
    const h = harness();
    const hits: string[] = [];
    const app = createApp({
      input: h.input, output: h.output, mouse: true,
      keys: { q: () => { hits.push('q'); app.stop(); return true; } },
      root: {
        id: 'pad', view: () => 'pad',
        onMouse: () => { hits.push('click'); return true; },
      },
    });
    h.type('q\x1b[<0;1;1M');
    expect(hits).toEqual(['q']);
  });

  it('routes nothing when the focused node has left the tree', () => {
    const h = harness();
    const hits: string[] = [];
    const children: NodeSpec[] = [
      {
        id: 'a', focusable: true, view: () => 'a',
        keys: { x: () => { hits.push('a:x'); return true; } },
      },
    ];
    const app = createApp({
      input: h.input, output: h.output, root: { children },
    });
    expect(app.focused()).toBe('a');
    h.type('x');
    expect(hits).toEqual(['a:x']);

    // A real app rebuilds its own tree, and v1.12.0 left focus pointing at a
    // node that was no longer there: `focused()` kept naming it and the next
    // Tab started over from the top. Focus now moves to a surviving node, and
    // to nothing at all when — as here — there is none.
    children.length = 0;
    app.redraw();
    expect(app.focused()).toBeNull();
    expect(() => h.type('x')).not.toThrow();
    expect(hits).toEqual(['a:x']);
    app.stop();
  });

  it('drops a mouse report that is shaped like one but says nothing', () => {
    const h = harness();
    const clicks: string[] = [];
    const app = createApp({
      input: h.input, output: h.output, mouse: true,
      root: {
        id: 'pad', view: () => 'pad',
        onMouse: () => { clicks.push('click'); return true; },
      },
    });
    h.type('\x1b[<M', '\x1b[<;;M', '\x1b[<0;1M');
    expect(clicks).toEqual([]);
    h.type('\x1b[<0;1;1M');
    expect(clicks).toEqual(['click']);
    app.stop();
  });
});

// ─────────────────────────────────────────────
//  Following the terminal (v1.10.3)
//
//  The listener goes on the output stream rather than on `process.stdout`,
//  which is the only reason these can drive a resize at all.
// ─────────────────────────────────────────────

interface SizedOutput extends AppOutput {
  emit(event: string): void;
  listenerCount(event: string): number;
}

const resizable = (columns: number, rows: number): {
  output: SizedOutput; written: () => string; clear: () => void;
  resizeTo: (c: number, r: number) => void;
} => {
  const emitter = new EventEmitter();
  let buffer = '';
  const output = emitter as unknown as SizedOutput;
  output.write = (chunk: string): void => { buffer += chunk; };
  output.columns = columns;
  output.rows = rows;
  return {
    output,
    written: () => buffer,
    clear: () => { buffer = ''; },
    resizeTo: (c: number, r: number): void => {
      output.columns = c;
      output.rows = r;
      emitter.emit('resize');
    },
  };
};

describe('createApp — following the terminal (v1.10.3)', () => {
  it('lays the views out at the new size after a resize', () => {
    const h = harness();
    const out = resizable(40, 10);
    const seen: string[] = [];
    const app = createApp({
      input: h.input, output: out.output,
      root: { view: (ctx) => { seen.push(`${ctx.width}x${ctx.height}`); return 'x'; } },
    });
    expect(app.size()).toEqual({ width: 40, height: 10 });
    out.resizeTo(100, 30);
    expect(app.size()).toEqual({ width: 100, height: 30 });
    expect(seen).toEqual(['40x10', '100x30']);
    app.stop();
  });

  it('repaints whole rather than diffing against a frame that has reflowed', () => {
    const h = harness();
    const out = resizable(40, 10);
    const app = createApp({
      input: h.input, output: out.output,
      root: { layout: 'rows', children: [{ view: () => 'one' }, { view: () => 'two' }] },
    });
    out.clear();
    out.resizeTo(60, 20);
    // the screen is erased first: the previous frame no longer describes it
    expect(out.written()).toContain('\x1b[2J');
    expect(stripAnsi(out.written())).toContain('one');
    expect(stripAnsi(out.written())).toContain('two');
    app.stop();
  });

  it('ignores a resize that did not change the size', () => {
    const h = harness();
    const out = resizable(40, 10);
    let draws = 0;
    const app = createApp({
      input: h.input, output: out.output,
      root: { view: () => { draws++; return 'x'; } },
    });
    expect(draws).toBe(1);
    out.resizeTo(40, 10);
    expect(draws).toBe(1);
    app.stop();
  });

  it('leaves a pinned dimension alone and follows the other', () => {
    const h = harness();
    const out = resizable(40, 10);
    const app = createApp({
      input: h.input, output: out.output, width: 25,
      root: { view: () => 'x' },
    });
    expect(app.size()).toEqual({ width: 25, height: 10 });
    out.resizeTo(100, 30);
    // the width was a decision, the height was not
    expect(app.size()).toEqual({ width: 25, height: 30 });
    app.stop();
  });

  it('does not listen at all when both dimensions are pinned', () => {
    const h = harness();
    const out = resizable(40, 10);
    const app = createApp({
      input: h.input, output: out.output, width: 25, height: 8,
      root: { view: () => 'x' },
    });
    expect(out.output.listenerCount('resize')).toBe(0);
    out.resizeTo(100, 30);
    expect(app.size()).toEqual({ width: 25, height: 8 });
    app.stop();
  });

  it('does not listen when resize is turned off', () => {
    const h = harness();
    const out = resizable(40, 10);
    const app = createApp({
      input: h.input, output: out.output, resize: false, root: { view: () => 'x' },
    });
    expect(out.output.listenerCount('resize')).toBe(0);
    out.resizeTo(100, 30);
    expect(app.size()).toEqual({ width: 40, height: 10 });
    app.stop();
  });

  it('stops listening when the app stops', () => {
    const h = harness();
    const out = resizable(40, 10);
    const app = createApp({
      input: h.input, output: out.output, root: { view: () => 'x' },
    });
    expect(out.output.listenerCount('resize')).toBe(1);
    app.stop();
    expect(out.output.listenerCount('resize')).toBe(0);
    // and a resize that arrives afterwards changes nothing
    out.clear();
    out.resizeTo(100, 30);
    expect(out.written()).toBe('');
  });

  it('ignores a resize that arrives after settling but before teardown ran', () => {
    const h = harness();
    const out = resizable(40, 10);
    const app = createApp({
      input: h.input, output: out.output, root: { view: () => 'x' },
    });
    const listener = (out.output as unknown as {
      listeners: (e: string) => (() => void)[];
    }).listeners('resize')[0] as () => void;
    app.stop();
    out.output.columns = 100;
    out.clear();
    expect(() => listener()).not.toThrow();
    expect(out.written()).toBe('');
  });

  it('does not follow resizes in snapshot mode', () => {
    const emitter = new EventEmitter();
    const input = emitter as unknown as AppInput;
    (input as { isTTY: boolean }).isTTY = false;
    const out = resizable(40, 10);
    const app = createApp({ input, output: out.output, root: { view: () => 'x' } });
    expect(out.output.listenerCount('resize')).toBe(0);
    return app.done;
  });

  it('survives an output stream that refuses listeners', () => {
    const h = harness();
    let buffer = '';
    const output = {
      write: (chunk: string): void => { buffer += chunk; },
      columns: 40,
      rows: 10,
      on: (): void => { throw new Error('no listeners here'); },
    } as unknown as AppOutput;
    const app = createApp({ input: h.input, output, root: { view: () => 'alive' } });
    expect(app.frame()).toEqual(['alive']);
    expect(stripAnsi(buffer)).toContain('alive');
    expect(() => app.stop()).not.toThrow();
  });

  it('redraws a windowed list at the new height', () => {
    const h = harness();
    const out = resizable(40, 6);
    const rows = Array.from({ length: 100 }, (_, i) => `row ${i}`);
    const cursor = signal(0);
    const app = createApp({
      input: h.input, output: out.output,
      root: {
        id: 'list', focusable: true,
        view: ({ height }) => {
          const win = viewport({ total: rows.length, height, cursor: cursor.get() });
          return rows.slice(win.start, win.end);
        },
      },
    });
    expect(app.frame()).toHaveLength(6);
    out.resizeTo(40, 15);
    expect(app.frame()).toHaveLength(15);
    expect(app.frame()[14]).toBe('row 14');
    app.stop();
  });
});

describe('createApp — scrolling (v1.10.4)', () => {
  /** A list that scrolls: the window follows the cursor, so a keypress shifts every row. */
  const scrollingApp = (h: Harness, scroll: boolean) => {
    const cursor = signal(0);
    const items = Array.from({ length: 200 }, (_, i) => `${i} — ${'entry'.repeat(3)} ${i * 7}`);
    const root: NodeSpec = {
      id: 'list',
      focusable: true,
      view: () => {
        const window = viewport({ total: items.length, height: 10, cursor: cursor.get() });
        return items.slice(window.start, window.end).map((row) => row.padEnd(40));
      },
      keys: { down: () => { cursor.update((n) => Math.min(items.length - 1, n + 1)); return true; } },
    };
    return createApp({
      root, input: h.input, output: h.output, width: 40, height: 10,
      stopWithoutTTY: false, resize: false, scroll,
    });
  };

  it('is off by default', async () => {
    const h = harness({ columns: 40, rows: 10 });
    const app = scrollingApp(h, false);
    for (let i = 0; i < 12; i++) h.type('\x1b[B');
    await tick();
    expect(h.written()).not.toContain('\x1b[1S');
    app.stop();
    await app.done;
  });

  it('emits a scroll when the window moves', async () => {
    const h = harness({ columns: 40, rows: 10 });
    const app = scrollingApp(h, true);
    for (let i = 0; i < 12; i++) h.type('\x1b[B');
    await tick();
    // The window only starts moving once the cursor reaches the bottom, and
    // from then on every frame is the last one shifted by a row.
    expect(h.written()).toContain('\x1b[1S');
    app.stop();
    await app.done;
  });

  it('writes far fewer bytes for the same keystrokes', async () => {
    const plain = harness({ columns: 40, rows: 10 });
    const scrolled = harness({ columns: 40, rows: 10 });
    const a = scrollingApp(plain, false);
    const b = scrollingApp(scrolled, true);
    for (let i = 0; i < 40; i++) { plain.type('\x1b[B'); scrolled.type('\x1b[B'); }
    await tick();
    expect(scrolled.written().length).toBeLessThan(plain.written().length / 2);
    a.stop(); b.stop();
    await Promise.all([a.done, b.done]);
  });

  it('draws the same frames either way', async () => {
    const plain = harness({ columns: 40, rows: 10 });
    const scrolled = harness({ columns: 40, rows: 10 });
    const a = scrollingApp(plain, false);
    const b = scrollingApp(scrolled, true);
    for (let i = 0; i < 15; i++) { plain.type('\x1b[B'); scrolled.type('\x1b[B'); }
    await tick();
    // Different bytes, same content: whatever the escapes, the text written
    // is the text of the frames.
    const text = (s: string): string => stripAnsi(s).replace(/\s+/g, ' ').trim();
    expect(text(scrolled.written()).length).toBeLessThanOrEqual(text(plain.written()).length);
    expect(text(scrolled.written())).toContain('14 —');
    a.stop(); b.stop();
    await Promise.all([a.done, b.done]);
  });
});

// ── v1.12.1 — the input layer, and focus that survives the tree changing ──

describe('createApp — bracketed paste (v1.12.1)', () => {
  it('asks for the mode, and gives it back on the way out', () => {
    const h = harness();
    const app = createApp({ input: h.input, output: h.output, root: { view: () => 'x' } });
    expect(h.written()).toContain('\x1b[?2004h');
    h.clear();
    app.stop();
    // Left enabled, the next program's shell receives markers it does not
    // understand and types `[200~` at a prompt.
    expect(h.written()).toContain('\x1b[?2004l');
  });

  it('does not ask when it was told not to', () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output, root: { view: () => 'x' }, paste: false,
    });
    expect(h.written()).not.toContain('\x1b[?2004h');
    app.stop();
  });

  it('delivers a paste to the focused node, whole', () => {
    const h = harness();
    const got: string[] = [];
    const app = createApp({
      input: h.input,
      output: h.output,
      root: { id: 'f', focusable: true, view: () => 'f', onPaste: (t) => { got.push(t); return true; } },
    });
    h.type('\x1b[200~one\rtwo\x1b[201~');
    expect(got).toEqual(['one\ntwo']);
    app.stop();
  });

  it('does not run a pasted newline as Enter', () => {
    // The bug the protocol exists for: three lines pasted into a list used to
    // be three Enter presses, so three rows were activated.
    const h = harness();
    let enters = 0;
    const app = createApp({
      input: h.input,
      output: h.output,
      root: {
        id: 'f', focusable: true, view: () => 'f',
        keys: { return: () => { enters += 1; return true; } },
      },
    });
    h.type('\x1b[200~a\rb\rc\x1b[201~');
    expect(enters).toBe(0);
    app.stop();
  });

  it('does not quit on a pasted Ctrl+C', () => {
    const h = harness();
    let alive = true;
    const app = createApp({
      input: h.input,
      output: h.output,
      root: { id: 'f', focusable: true, view: () => 'f', onPaste: () => true },
    });
    void app.done.then(() => { alive = false; });
    h.type('\x1b[200~\x03\x1b[201~');
    expect(alive).toBe(true);
    app.stop();
  });

  it('bubbles an unhandled paste to the parent and then to the app', () => {
    const h = harness();
    const seen: string[] = [];
    const app = createApp({
      input: h.input,
      output: h.output,
      root: {
        onPaste: (t) => { seen.push(`parent:${t}`); return true; },
        children: [{ id: 'f', focusable: true, view: () => 'f' }],
      },
    });
    h.type('\x1b[200~hi\x1b[201~');
    expect(seen).toEqual(['parent:hi']);
    app.stop();

    const i = harness();
    const fallback: string[] = [];
    const second = createApp({
      input: i.input,
      output: i.output,
      root: { id: 'f', focusable: true, view: () => 'f' },
      onPaste: (t) => { fallback.push(t); },
    });
    i.type('\x1b[200~hi\x1b[201~');
    expect(fallback).toEqual(['hi']);
    second.stop();
  });

  it('drops a paste that nothing wants', () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output, root: { id: 'f', focusable: true, view: () => 'f' },
    });
    expect(() => h.type('\x1b[200~hi\x1b[201~')).not.toThrow();
    app.stop();
  });
});

describe('createApp — split sequences (v1.12.1)', () => {
  it('completes a key split across two chunks', () => {
    // v1.12.0 reported `unknown` for the `\x1b[` half and then the letter `A`.
    const h = harness();
    const hits: string[] = [];
    const app = createApp({
      input: h.input,
      output: h.output,
      root: {
        id: 'f', focusable: true, view: () => 'f',
        keys: { up: () => { hits.push('up'); return true; }, A: () => { hits.push('A'); return true; } },
      },
    });
    h.type('\x1b[', 'A');
    expect(hits).toEqual(['up']);
    app.stop();
  });

  it('resolves a lone Escape once the delay passes', async () => {
    const h = harness();
    const hits: string[] = [];
    const app = createApp({
      input: h.input,
      output: h.output,
      escapeDelay: 1,
      root: {
        id: 'f', focusable: true, view: () => 'f',
        keys: { escape: () => { hits.push('escape'); return true; } },
      },
    });
    h.type('\x1b');
    expect(hits).toEqual([]);
    await new Promise((resolve) => { setTimeout(resolve, 10); });
    expect(hits).toEqual(['escape']);
    app.stop();
  });

  it('resolves it at once when the delay is zero', () => {
    const h = harness();
    const hits: string[] = [];
    const app = createApp({
      input: h.input,
      output: h.output,
      escapeDelay: 0,
      root: {
        id: 'f', focusable: true, view: () => 'f',
        keys: { escape: () => { hits.push('escape'); return true; } },
      },
    });
    h.type('\x1b');
    expect(hits).toEqual(['escape']);
    app.stop();
  });

  it('still holds half a sequence when the delay is zero', () => {
    // A lone ESC is ambiguous; half a CSI is merely unfinished. Flushing the
    // second would decode `unknown` and then take `A` for typing.
    const h = harness();
    const hits: string[] = [];
    const app = createApp({
      input: h.input,
      output: h.output,
      escapeDelay: 0,
      root: {
        id: 'f', focusable: true, view: () => 'f',
        keys: { up: () => { hits.push('up'); return true; } },
      },
    });
    h.type('\x1b[');
    expect(hits).toEqual([]);
    h.type('A');
    expect(hits).toEqual(['up']);
    app.stop();
  });

  it('does not fire a held Escape after the app has stopped', async () => {
    const h = harness();
    const hits: string[] = [];
    const app = createApp({
      input: h.input,
      output: h.output,
      escapeDelay: 1,
      root: {
        id: 'f', focusable: true, view: () => 'f',
        keys: { escape: () => { hits.push('escape'); return true; } },
      },
    });
    h.type('\x1b');
    app.stop();
    await new Promise((resolve) => { setTimeout(resolve, 10); });
    expect(hits).toEqual([]);
  });
});

describe('createApp — terminal focus and synchronized output (v1.12.1)', () => {
  it('asks for focus reports only when something is listening', () => {
    const quiet = harness();
    const a = createApp({ input: quiet.input, output: quiet.output, root: { view: () => 'x' } });
    expect(quiet.written()).not.toContain('\x1b[?1004h');
    a.stop();

    const loud = harness();
    const seen: boolean[] = [];
    const b = createApp({
      input: loud.input, output: loud.output, root: { view: () => 'x' },
      onFocusChange: (f) => seen.push(f),
    });
    expect(loud.written()).toContain('\x1b[?1004h');
    loud.type('\x1b[I\x1b[O');
    expect(seen).toEqual([true, false]);
    loud.clear();
    b.stop();
    expect(loud.written()).toContain('\x1b[?1004l');
  });

  it('wraps a frame in the synchronized markers', () => {
    const h = harness();
    const text = signal('a');
    const app = createApp({ input: h.input, output: h.output, root: { view: () => text.get() } });
    h.clear();
    text.set('b');
    flushEffects();
    expect(h.written().startsWith('\x1b[?2026h')).toBe(true);
    expect(h.written().endsWith('\x1b[?2026l')).toBe(true);
    app.stop();
  });

  it('wraps nothing when nothing changed', () => {
    const h = harness();
    const text = signal('a');
    const app = createApp({ input: h.input, output: h.output, root: { view: () => text.get() } });
    h.clear();
    text.set('a');
    flushEffects();
    expect(h.written()).toBe('');
    app.stop();
  });

  it('leaves the markers off when asked', () => {
    const h = harness();
    const text = signal('a');
    const app = createApp({
      input: h.input, output: h.output, synchronized: false, root: { view: () => text.get() },
    });
    h.clear();
    text.set('b');
    flushEffects();
    expect(h.written()).not.toContain('\x1b[?2026');
    app.stop();
  });
});

describe('createApp — the kitty keyboard protocol (v1.12.1)', () => {
  it('pushes the flags and pops them again', () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output, root: { view: () => 'x' }, keyboard: true,
    });
    expect(h.written()).toContain('\x1b[>1u');
    h.clear();
    app.stop();
    // Pop, not clear: the flags came off a stack that may not have been empty.
    expect(h.written()).toContain('\x1b[<u');
  });

  it('takes a flag set', () => {
    const h = harness();
    const app = createApp({
      input: h.input, output: h.output, root: { view: () => 'x' }, keyboard: 3,
    });
    expect(h.written()).toContain('\x1b[>3u');
    app.stop();
  });

  it('asks for nothing by default', () => {
    const h = harness();
    const app = createApp({ input: h.input, output: h.output, root: { view: () => 'x' } });
    expect(h.written()).not.toContain('u');
    app.stop();
  });

  it('routes a key reported in the new form', () => {
    const h = harness();
    const hits: string[] = [];
    const app = createApp({
      input: h.input,
      output: h.output,
      keyboard: 3,
      root: {
        id: 'f', focusable: true, view: () => 'f',
        keys: { 'ctrl+shift+a': () => { hits.push('hit'); return true; } },
      },
    });
    h.type('\x1b[97;6u');
    expect(hits).toEqual(['hit']);
    // The matching release must not fire it a second time.
    h.type('\x1b[97;6:3u');
    expect(hits).toEqual(['hit']);
    app.stop();
  });
});

describe('createApp — focus traps (v1.12.1)', () => {
  const focusable = (id: string): NodeSpec => ({ id, focusable: true, view: () => id });

  it('keeps Tab inside an open trap', () => {
    const h = harness();
    const app = createApp({
      input: h.input,
      output: h.output,
      root: {
        children: [
          focusable('a'),
          focusable('b'),
          { id: 'dialog', trapsFocus: true, children: [focusable('ok'), focusable('cancel')] },
        ],
      },
    });
    const seen = [app.focused()];
    for (let i = 0; i < 3; i++) {
      h.type('\t');
      seen.push(app.focused());
    }
    expect(seen).toEqual(['ok', 'cancel', 'ok', 'cancel']);
    app.stop();
  });

  it('moves focus into a trap when it opens, and out when it closes', () => {
    const h = harness();
    const open = signal(false);
    const app = createApp({
      input: h.input,
      output: h.output,
      root: {
        children: [
          focusable('a'),
          { id: 'dialog', get trapsFocus() { return open.get(); }, children: [focusable('ok')] },
        ],
      },
    });
    expect(app.focused()).toBe('a');
    open.set(true);
    flushEffects();
    expect(app.focused()).toBe('ok');
    // Closing it puts focus back where it was, rather than leaving it on the
    // dialog's last button.
    open.set(false);
    flushEffects();
    expect(app.focused()).toBe('a');
    app.stop();
  });

  it('gives the innermost trap the ring', () => {
    const h = harness();
    const app = createApp({
      input: h.input,
      output: h.output,
      root: {
        children: [{
          id: 'outer',
          trapsFocus: true,
          children: [
            focusable('a'),
            { id: 'inner', trapsFocus: true, children: [focusable('yes'), focusable('no')] },
          ],
        }],
      },
    });
    const seen = [app.focused()];
    h.type('\t');
    seen.push(app.focused());
    h.type('\t');
    seen.push(app.focused());
    expect(seen).toEqual(['yes', 'no', 'yes']);
    app.stop();
  });

  it('ignores a trap with nothing focusable inside it', () => {
    // Tab doing nothing at all is a worse failure than focus escaping.
    const h = harness();
    const app = createApp({
      input: h.input,
      output: h.output,
      root: {
        children: [
          focusable('a'),
          focusable('b'),
          { id: 'empty', trapsFocus: true, view: () => 'nothing here' },
        ],
      },
    });
    expect(app.focused()).toBe('a');
    h.type('\t');
    expect(app.focused()).toBe('b');
    app.stop();
  });

  it('honours what createModal declares, without the modal touching focus', () => {
    const h = harness();
    const dialog = createModal({ width: 20, title: 'Delete?', content: () => 'Sure?' });
    const open = signal(false);
    const app = createApp({
      input: h.input,
      output: h.output,
      root: {
        children: [
          focusable('background'),
          {
            id: 'modal',
            get trapsFocus() { return open.get() && dialog.trapsFocus; },
            children: [focusable('yes'), focusable('no')],
          },
        ],
      },
    });
    expect(app.focused()).toBe('background');
    dialog.open();
    open.set(true);
    flushEffects();
    expect(app.focused()).toBe('yes');
    h.type('\t');
    expect(app.focused()).toBe('no');
    dialog.close();
    open.set(false);
    flushEffects();
    expect(app.focused()).toBe('background');
    app.stop();
  });
});

describe('createApp — focus when the tree changes (v1.12.1)', () => {
  const focusable = (id: string): NodeSpec => ({ id, focusable: true, view: () => id });

  it('moves focus to the next survivor when the focused node leaves', () => {
    // v1.12.0 kept naming a node that was no longer there, and the next Tab
    // started over from the top.
    const h = harness();
    const kids: (NodeSpec | null)[] = [focusable('a'), focusable('b'), focusable('c')];
    const app = createApp({
      input: h.input,
      output: h.output,
      root: { get children() { return kids.filter((k): k is NodeSpec => k !== null); } },
    });
    h.type('\t');
    expect(app.focused()).toBe('b');
    kids[1] = null;
    app.redraw();
    expect(app.focused()).toBe('c');
    app.stop();
  });

  it('walks backward when there is nothing after it', () => {
    const h = harness();
    const kids: (NodeSpec | null)[] = [focusable('a'), focusable('b'), focusable('c')];
    const app = createApp({
      input: h.input,
      output: h.output,
      root: { get children() { return kids.filter((k): k is NodeSpec => k !== null); } },
    });
    h.type('\t', '\t');
    expect(app.focused()).toBe('c');
    kids[2] = null;
    app.redraw();
    expect(app.focused()).toBe('b');
    app.stop();
  });

  it('tells a node it took focus, and that it lost it', () => {
    const h = harness();
    const log: string[] = [];
    const watched = (id: string): NodeSpec => ({
      id, focusable: true, view: () => id,
      onFocus: () => log.push(`+${id}`),
      onBlur: () => log.push(`-${id}`),
    });
    const app = createApp({
      input: h.input, output: h.output, root: { children: [watched('a'), watched('b')] },
    });
    expect(log).toEqual(['+a']);
    h.type('\t');
    expect(log).toEqual(['+a', '-a', '+b']);
    app.focus('a');
    expect(log).toEqual(['+a', '-a', '+b', '-b', '+a']);
    app.stop();
  });

  it('tells a node it lost focus when it leaves the tree', () => {
    const h = harness();
    const log: string[] = [];
    const kids: (NodeSpec | null)[] = [
      { id: 'a', focusable: true, view: () => 'a', onBlur: () => log.push('-a') },
      { id: 'b', focusable: true, view: () => 'b', onFocus: () => log.push('+b') },
    ];
    const app = createApp({
      input: h.input,
      output: h.output,
      root: { get children() { return kids.filter((k): k is NodeSpec => k !== null); } },
    });
    kids[0] = null;
    app.redraw();
    expect(log).toEqual(['-a', '+b']);
    app.stop();
  });
});

describe('createApp — focus restored when a trap closes (v1.12.1)', () => {
  const focusable = (id: string): NodeSpec => ({ id, focusable: true, view: () => id });

  it('returns focus through nested traps in order', () => {
    const h = harness();
    const outer = signal(false);
    const inner = signal(false);
    const app = createApp({
      input: h.input,
      output: h.output,
      root: {
        children: [
          focusable('a'),
          focusable('b'),
          {
            id: 'dialog',
            get trapsFocus() { return outer.get(); },
            children: [
              focusable('ok'),
              { id: 'confirm', get trapsFocus() { return inner.get(); }, children: [focusable('sure')] },
            ],
          },
        ],
      },
    });
    app.focus('b');
    expect(app.focused()).toBe('b');

    outer.set(true);
    flushEffects();
    expect(app.focused()).toBe('ok');

    inner.set(true);
    flushEffects();
    expect(app.focused()).toBe('sure');

    // The inner dialog closes: focus goes back to the outer one's own node,
    // not all the way out.
    inner.set(false);
    flushEffects();
    expect(app.focused()).toBe('ok');

    outer.set(false);
    flushEffects();
    expect(app.focused()).toBe('b');
    app.stop();
  });

  it('does not restore focus to a node that has gone', () => {
    const h = harness();
    const open = signal(false);
    const present = signal(true);
    const app = createApp({
      input: h.input,
      output: h.output,
      root: {
        get children() {
          return [
            ...(present.get() ? [focusable('a')] : []),
            focusable('b'),
            // A closed dialog draws nothing, so its buttons leave the tree
            // with it — which is what leaves focus with nowhere to go back to.
            {
              id: 'dialog',
              get trapsFocus() { return open.get(); },
              get children() { return open.get() ? [focusable('ok')] : []; },
            },
          ];
        },
      },
    });
    expect(app.focused()).toBe('a');
    open.set(true);
    flushEffects();
    expect(app.focused()).toBe('ok');
    present.set(false);
    open.set(false);
    flushEffects();
    expect(app.focused()).toBe('b');
    app.stop();
  });

  it('does not save focus around a trap it ignored', () => {
    const h = harness();
    const open = signal(false);
    const app = createApp({
      input: h.input,
      output: h.output,
      root: {
        children: [
          focusable('a'),
          focusable('b'),
          { id: 'empty', get trapsFocus() { return open.get(); }, view: () => 'nothing' },
        ],
      },
    });
    app.focus('b');
    open.set(true);
    flushEffects();
    expect(app.focused()).toBe('b');
    open.set(false);
    flushEffects();
    expect(app.focused()).toBe('b');
    app.stop();
  });
});

describe('createApp — a focusable node with no id (v1.12.1)', () => {
  it('leaves focus on nothing rather than inventing an id', () => {
    // Focus is addressed by id, so a node that is focusable and nameless can
    // be in the ring and still not be focusable in practice.
    const h = harness();
    const app = createApp({
      input: h.input,
      output: h.output,
      root: { children: [{ focusable: true, view: () => 'nameless' }] },
    });
    expect(app.focused()).toBeNull();
    h.type('\t');
    expect(app.focused()).toBeNull();
    app.focusNext();
    app.focusPrevious();
    expect(app.focused()).toBeNull();
    app.stop();
  });

  it('skips past one to reach a node that can hold focus', () => {
    const h = harness();
    const app = createApp({
      input: h.input,
      output: h.output,
      root: {
        children: [
          { focusable: true, view: () => 'nameless' },
          { id: 'named', focusable: true, view: () => 'named' },
        ],
      },
    });
    expect(app.focused()).toBeNull();
    expect(app.focus('named')).toBe(true);
    expect(app.focused()).toBe('named');
    app.stop();
  });
});

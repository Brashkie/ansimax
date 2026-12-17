import { createPipeline } from '../pipeline/index.js';
import { CycleError } from '../dag/index.js';

describe('createPipeline (v1.8.0)', () => {
  it('runs stages in dependency order regardless of registration order', async () => {
    const p = createPipeline<string>()
      .use({ name: 'upper', after: ['trim'], run: (s) => s.toUpperCase() })
      .use({ name: 'trim', run: (s) => s.trim() });
    expect(p.order()).toEqual(['trim', 'upper']);
    expect(await p.run('  hi  ')).toBe('HI');
  });

  it('threads the value through each stage', async () => {
    const p = createPipeline<number>()
      .use({ name: 'inc', run: (n) => n + 1 })
      .use({ name: 'double', after: ['inc'], run: (n) => n * 2 });
    expect(await p.run(5)).toBe(12); // (5+1)*2
  });

  it('awaits async stages', async () => {
    const p = createPipeline<number>()
      .use({ name: 'a', run: async (n) => n + 1 })
      .use({ name: 'b', after: ['a'], run: (n) => n * 10 });
    expect(await p.run(0)).toBe(10);
  });

  it('replaces a stage when its name is reused, keeping one slot', async () => {
    const p = createPipeline<number>()
      .use({ name: 'x', run: () => 1 })
      .use({ name: 'x', run: () => 2 });
    expect(p.stages()).toEqual(['x']);
    expect(await p.run(0)).toBe(2);
  });

  it('ignores after references to unregistered stages', async () => {
    const p = createPipeline<string>()
      .use({ name: 'only', after: ['ghost'], run: (s) => `${s}!` });
    expect(p.order()).toEqual(['only']);
    expect(await p.run('hi')).toBe('hi!');
  });

  it('breaks ties by registration order', () => {
    const p = createPipeline<number>()
      .use({ name: 'a', run: (n) => n })
      .use({ name: 'b', run: (n) => n })
      .use({ name: 'c', run: (n) => n });
    expect(p.order()).toEqual(['a', 'b', 'c']);
  });

  it('throws CycleError (naming the loop) on a dependency cycle', () => {
    const p = createPipeline<number>()
      .use({ name: 'a', after: ['b'], run: (n) => n })
      .use({ name: 'b', after: ['a'], run: (n) => n });
    expect(() => p.order()).toThrow(CycleError);
  });

  it('is a passthrough when empty', async () => {
    expect(await createPipeline<number>().run(42)).toBe(42);
    expect(createPipeline<number>().order()).toEqual([]);
  });

  it('resolves a diamond of stages', async () => {
    const p = createPipeline<string[]>()
      .use({ name: 'a', run: (x) => [...x, 'a'] })
      .use({ name: 'b', after: ['a'], run: (x) => [...x, 'b'] })
      .use({ name: 'c', after: ['a'], run: (x) => [...x, 'c'] })
      .use({ name: 'd', after: ['b', 'c'], run: (x) => [...x, 'd'] });
    const out = await p.run([]);
    expect(out[0]).toBe('a');
    expect(out[out.length - 1]).toBe('d');
    expect(out).toHaveLength(4);
  });
});

describe('pipeline caching and awaiting (v1.12.0)', () => {
  it('resolves the order once and reuses it', () => {
    const p = createPipeline<number>();
    p.use({ name: 'b', after: ['a'], run: (v) => v + 1 });
    p.use({ name: 'a', run: (v) => v * 2 });
    const first = p.order();
    expect(p.order()).toEqual(first);
    expect(p.order()).not.toBe(first);
  });

  it('hands out a copy, so a caller cannot reorder the pipeline', () => {
    const p = createPipeline<number>();
    p.use({ name: 'a', run: (v) => v });
    p.use({ name: 'b', after: ['a'], run: (v) => v });
    const order = p.order();
    order.reverse();
    expect(p.order()).toEqual(['a', 'b']);
  });

  it('throws the cached order away when a stage is registered', () => {
    const p = createPipeline<number>();
    p.use({ name: 'a', run: (v) => v });
    expect(p.order()).toEqual(['a']);
    p.use({ name: 'z', after: [], run: (v) => v });
    expect(p.order()).toEqual(['a', 'z']);
    p.use({ name: 'a', after: ['z'], run: (v) => v });
    expect(p.order()).toEqual(['z', 'a']);
  });

  it('runs synchronous stages without a microtask each', async () => {
    // The observable consequence of not awaiting a plain value: a fully
    // synchronous pipeline finishes before a promise queued beforehand.
    const p = createPipeline<number>();
    for (let i = 0; i < 5; i++) p.use({ name: `s${i}`, run: (v) => v + 1 });
    const seen: string[] = [];
    const run = p.run(0).then((v) => { seen.push(`run:${v}`); });
    Promise.resolve().then(() => seen.push('tick1'));
    await run;
    expect(seen[0]).toBe('run:5');
  });

  it('still awaits a stage that returns a promise', async () => {
    const p = createPipeline<number>();
    p.use({ name: 'sync', run: (v) => v + 1 });
    p.use({ name: 'async', after: ['sync'], run: async (v) => { await Promise.resolve(); return v * 10; } });
    p.use({ name: 'after', after: ['async'], run: (v) => v + 2 });
    expect(await p.run(1)).toBe(22);
  });

  it('a cycle is still reported, and reported again on the next call', () => {
    const p = createPipeline<number>();
    p.use({ name: 'a', after: ['b'], run: (v) => v });
    p.use({ name: 'b', after: ['a'], run: (v) => v });
    expect(() => p.order()).toThrow();
    expect(() => p.order()).toThrow();
  });
});

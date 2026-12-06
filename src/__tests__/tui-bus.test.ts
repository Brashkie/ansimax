import { BUS_ABORTED, createEventBus } from '../tui/index.js';

// ─────────────────────────────────────────────
//  Phase 14 — the event bus (v1.10.4)
//
//  Three of these tests are the reason the module is written the way it is:
//  dispatch from a snapshot, isolate a throwing handler, bound the recursion.
//  Each is a bug every hand-rolled emitter has, and none of them is visible
//  by reading the happy path.
// ─────────────────────────────────────────────

describe('createEventBus — delivery (v1.10.4)', () => {
  it('delivers a payload to a handler and counts it', () => {
    const bus = createEventBus();
    const seen: unknown[] = [];
    bus.on('saved', (payload) => seen.push(payload));
    expect(bus.emit('saved', { file: 'a.md' })).toBe(1);
    expect(seen).toEqual([{ file: 'a.md' }]);
  });

  it('passes the type as the second argument', () => {
    const bus = createEventBus();
    let type = '';
    bus.on('tick', (_payload, emitted) => { type = emitted; });
    bus.emit('tick', 1);
    expect(type).toBe('tick');
  });

  it('returns zero when nobody is listening', () => {
    expect(createEventBus().emit('nothing', 1)).toBe(0);
  });

  it('delivers in subscription order', () => {
    const bus = createEventBus();
    const order: number[] = [];
    bus.on('go', () => order.push(1));
    bus.on('go', () => order.push(2));
    bus.on('go', () => order.push(3));
    bus.emit('go', null);
    expect(order).toEqual([1, 2, 3]);
  });

  it('subscribes the same function twice and calls it twice', () => {
    const bus = createEventBus();
    let calls = 0;
    const handler = (): void => { calls++; };
    bus.on('go', handler);
    bus.on('go', handler);
    expect(bus.emit('go', null)).toBe(2);
    expect(calls).toBe(2);
  });

  it('unsubscribes', () => {
    const bus = createEventBus();
    const off = bus.on('go', () => undefined);
    expect(bus.emit('go', null)).toBe(1);
    off();
    expect(bus.emit('go', null)).toBe(0);
  });

  it('survives an unsubscribe after the whole type was dropped', () => {
    const bus = createEventBus();
    const off = bus.on('go', () => undefined);
    bus.off('go');
    expect(() => off()).not.toThrow();
    expect(bus.size).toBe(0);
  });

  it('is idempotent on unsubscribe, so it cannot remove someone else', () => {
    const bus = createEventBus();
    const first = bus.on('go', () => undefined);
    first();
    const second = bus.on('go', () => undefined);
    first();          // again — must not touch the handler that took the slot
    expect(bus.emit('go', null)).toBe(1);
    second();
    expect(bus.emit('go', null)).toBe(0);
  });
});

describe('createEventBus — once and any (v1.10.4)', () => {
  it('delivers once and then stops', () => {
    const bus = createEventBus();
    let calls = 0;
    bus.once('go', () => { calls++; });
    bus.emit('go', null);
    bus.emit('go', null);
    expect(calls).toBe(1);
  });

  it('unsubscribes a once handler before running it, so a throw still ends it', () => {
    const bus = createEventBus();
    let calls = 0;
    bus.once('go', () => { calls++; throw new Error('boom'); });
    expect(() => bus.emit('go', null)).toThrow('boom');
    expect(bus.emit('go', null)).toBe(0);
    expect(calls).toBe(1);
  });

  it('can cancel a once handler before it fires', () => {
    const bus = createEventBus();
    const off = bus.once('go', () => { throw new Error('should not run'); });
    off();
    expect(bus.emit('go', null)).toBe(0);
  });

  it('delivers every event to an any handler, after the specific ones', () => {
    const bus = createEventBus();
    const order: string[] = [];
    bus.on('a', () => order.push('specific'));
    bus.any((_payload, type) => order.push(`any:${type}`));
    bus.emit('a', 1);
    bus.emit('b', 2);
    expect(order).toEqual(['specific', 'any:a', 'any:b']);
  });

  it('unsubscribes an any handler', () => {
    const bus = createEventBus();
    const off = bus.any(() => undefined);
    expect(bus.emit('x', 1)).toBe(1);
    off();
    off();                 // idempotent
    expect(bus.emit('x', 1)).toBe(0);
  });
});

describe('createEventBus — re-entrancy (v1.10.4)', () => {
  it('dispatches from a snapshot, so a handler removing itself skips nobody', () => {
    const bus = createEventBus();
    const ran: number[] = [];
    const offFirst = bus.on('go', () => { ran.push(1); offFirst(); });
    bus.on('go', () => ran.push(2));
    bus.on('go', () => ran.push(3));
    bus.emit('go', null);
    // Without the snapshot, removing handler 1 shifts the list and 2 is
    // skipped — the oldest bug in every emitter written by hand.
    expect(ran).toEqual([1, 2, 3]);
  });

  it('does not deliver this event to a handler subscribed during it', () => {
    const bus = createEventBus();
    const ran: string[] = [];
    bus.on('go', () => {
      ran.push('first');
      bus.on('go', () => ran.push('late'));
    });
    bus.emit('go', null);
    expect(ran).toEqual(['first']);
    bus.emit('go', null);
    expect(ran).toEqual(['first', 'first', 'late']);
  });

  it('allows a handler to emit another event', () => {
    const bus = createEventBus();
    const ran: string[] = [];
    bus.on('a', () => { ran.push('a'); bus.emit('b', null); });
    bus.on('b', () => ran.push('b'));
    bus.emit('a', null);
    expect(ran).toEqual(['a', 'b']);
  });

  it('bounds mutual recursion instead of overflowing the stack', () => {
    const bus = createEventBus({ maxDepth: 8 });
    bus.on('ping', () => bus.emit('pong', null));
    bus.on('pong', () => bus.emit('ping', null));
    expect(() => bus.emit('ping', null)).toThrow(/ANSIMAX_BUS_LOOP/);
  });

  it('names the chain in the loop error', () => {
    const bus = createEventBus({ maxDepth: 4 });
    bus.on('ping', () => bus.emit('pong', null));
    bus.on('pong', () => bus.emit('ping', null));
    expect(() => bus.emit('ping', null)).toThrow(/ping → pong/);
  });

  it('recovers after a loop, rather than staying wedged', () => {
    const bus = createEventBus({ maxDepth: 4, onError: () => undefined });
    bus.on('ping', () => bus.emit('ping', null));
    bus.emit('ping', null);
    // The chain has to unwind even though the inner emit threw, or every
    // later emit would see a depth that never came back down.
    let ran = 0;
    bus.on('other', () => { ran++; });
    bus.emit('other', null);
    expect(ran).toBe(1);
  });

  it('treats a non-finite maxDepth as the default', () => {
    const bus = createEventBus({ maxDepth: Number.NaN });
    bus.on('go', () => undefined);
    expect(bus.emit('go', null)).toBe(1);
  });
});

describe('createEventBus — failures (v1.10.4)', () => {
  it('runs the handlers after a throwing one', () => {
    const bus = createEventBus({ onError: () => undefined });
    const ran: number[] = [];
    bus.on('go', () => { throw new Error('boom'); });
    bus.on('go', () => ran.push(2));
    expect(bus.emit('go', null)).toBe(2);
    expect(ran).toEqual([2]);
  });

  it('reports failures to onError with the event type', () => {
    const failures: Array<[unknown, string]> = [];
    const bus = createEventBus({ onError: (error, type) => failures.push([error, type]) });
    bus.on('go', () => { throw new Error('one'); });
    bus.on('go', () => { throw new Error('two'); });
    bus.emit('go', null);
    expect(failures).toHaveLength(2);
    expect((failures[0] as [unknown, string])[0]).toBeInstanceOf(Error);
    expect(((failures[0] as [Error, string])[0]).message).toBe('one');
    expect((failures[0] as [unknown, string])[1]).toBe('go');
  });

  it('rethrows the first failure with no onError — after everyone has run', () => {
    const bus = createEventBus();
    const ran: number[] = [];
    bus.on('go', () => { throw new Error('first'); });
    bus.on('go', () => { ran.push(2); throw new Error('second'); });
    expect(() => bus.emit('go', null)).toThrow('first');
    expect(ran).toEqual([2]);
  });

  it('isolates a throwing any handler too', () => {
    const bus = createEventBus({ onError: () => undefined });
    const ran: number[] = [];
    bus.any(() => { throw new Error('boom'); });
    bus.any(() => ran.push(2));
    bus.emit('go', null);
    expect(ran).toEqual([2]);
  });
});

describe('createEventBus — introspection and clearing (v1.10.4)', () => {
  it('counts handlers, any handlers included', () => {
    const bus = createEventBus();
    expect(bus.size).toBe(0);
    bus.on('a', () => undefined);
    bus.on('a', () => undefined);
    bus.on('b', () => undefined);
    bus.any(() => undefined);
    expect(bus.size).toBe(4);
  });

  it('lists the types with handlers', () => {
    const bus = createEventBus();
    bus.on('a', () => undefined);
    bus.on('b', () => undefined);
    expect(bus.types()).toEqual(['a', 'b']);
  });

  it('forgets a type once its last handler goes', () => {
    const bus = createEventBus();
    const off = bus.on('a', () => undefined);
    off();
    expect(bus.types()).toEqual([]);
  });

  it('drops every handler of one type', () => {
    const bus = createEventBus();
    bus.on('a', () => undefined);
    bus.on('b', () => undefined);
    bus.off('a');
    expect(bus.types()).toEqual(['b']);
  });

  it('drops everything, any handlers too', () => {
    const bus = createEventBus();
    bus.on('a', () => undefined);
    bus.any(() => undefined);
    bus.off();
    expect(bus.size).toBe(0);
    expect(bus.emit('a', null)).toBe(0);
  });
});

describe('createEventBus — waitFor (v1.10.4)', () => {
  it('resolves with the next payload', async () => {
    const bus = createEventBus();
    const pending = bus.waitFor('ready');
    bus.emit('ready', 7);
    await expect(pending).resolves.toBe(7);
  });

  it('unsubscribes once it resolves', async () => {
    const bus = createEventBus();
    const pending = bus.waitFor('ready');
    bus.emit('ready', 1);
    await pending;
    expect(bus.size).toBe(0);
  });

  it('stays subscribed through events its filter rejects', async () => {
    const bus = createEventBus();
    const pending = bus.waitFor('tick', { filter: (n) => (n as number) > 2 });
    bus.emit('tick', 1);
    bus.emit('tick', 2);
    bus.emit('tick', 9);
    await expect(pending).resolves.toBe(9);
  });

  it('rejects with the sentinel when aborted', async () => {
    const bus = createEventBus();
    const controller = new AbortController();
    const pending = bus.waitFor('ready', { signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.toBe(BUS_ABORTED);
    expect(bus.size).toBe(0);
  });

  it('rejects immediately for a signal already aborted', async () => {
    const bus = createEventBus();
    const controller = new AbortController();
    controller.abort();
    await expect(bus.waitFor('ready', { signal: controller.signal })).rejects.toBe(BUS_ABORTED);
    expect(bus.size).toBe(0);
  });

  it('times out', async () => {
    const bus = createEventBus();
    await expect(bus.waitFor('never', { timeout: 5 })).rejects.toThrow(/ANSIMAX_BUS_TIMEOUT/);
    expect(bus.size).toBe(0);
  });

  it('clears the timer when the event arrives first', async () => {
    const bus = createEventBus();
    const pending = bus.waitFor('ready', { timeout: 1000 });
    bus.emit('ready', 'ok');
    await expect(pending).resolves.toBe('ok');
    expect(bus.size).toBe(0);
  });

  it('ignores a non-finite timeout', async () => {
    const bus = createEventBus();
    const pending = bus.waitFor('ready', { timeout: Number.NaN });
    bus.emit('ready', 'ok');
    await expect(pending).resolves.toBe('ok');
  });
});

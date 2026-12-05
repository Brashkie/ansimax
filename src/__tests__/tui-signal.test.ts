import {
  signal, computed, effect, onCleanup, untrack, batch, flushEffects,
} from '../tui/index.js';

// ─────────────────────────────────────────────
//  The reactive core (v1.10.2, Phase 9)
//
//  These are the cases a reactive graph gets wrong: a diamond that runs the
//  bottom node twice, a conditional read that keeps a dependency it no longer
//  has, cleanup that does not run, and an effect that feeds itself and hangs
//  the process instead of failing.
// ─────────────────────────────────────────────

describe('signal', () => {
  it('holds a value and hands it back', () => {
    const n = signal(1);
    expect(n.get()).toBe(1);
    n.set(2);
    expect(n.get()).toBe(2);
    n.update((v) => v + 10);
    expect(n.get()).toBe(12);
  });

  it('treats an equal write as no change', () => {
    const n = signal(1);
    let runs = 0;
    const stop = effect(() => {
      n.get();
      runs++;
    });
    n.set(1);
    flushEffects();
    expect(runs).toBe(1);
    stop();
  });

  it('compares with Object.is, so NaN equals itself and -0 does not equal 0', () => {
    const n = signal(Number.NaN);
    let runs = 0;
    const stop = effect(() => {
      n.get();
      runs++;
    });
    n.set(Number.NaN);
    flushEffects();
    expect(runs).toBe(1); // NaN === NaN under Object.is, unlike ===

    const z = signal(0);
    let zeroRuns = 0;
    const stopZero = effect(() => {
      z.get();
      zeroRuns++;
    });
    z.set(-0);
    flushEffects();
    expect(zeroRuns).toBe(2); // -0 is a different value, and a renderer may care

    stop();
    stopZero();
  });

  it('takes a custom equality', () => {
    const point = signal({ x: 1, y: 1 }, {
      equals: (a, b) => a.x === b.x && a.y === b.y,
    });
    let runs = 0;
    const stop = effect(() => {
      point.get();
      runs++;
    });
    point.set({ x: 1, y: 1 }); // a different object, the same point
    flushEffects();
    expect(runs).toBe(1);
    point.set({ x: 2, y: 1 });
    flushEffects();
    expect(runs).toBe(2);
    stop();
  });

  it('reads without subscribing through peek', () => {
    const n = signal(0);
    let runs = 0;
    const stop = effect(() => {
      n.peek();
      runs++;
    });
    n.set(1);
    flushEffects();
    expect(runs).toBe(1);
    stop();
  });
});

describe('computed', () => {
  it('derives a value and caches it', () => {
    const n = signal(2);
    let runs = 0;
    const doubled = computed(() => {
      runs++;
      return n.get() * 2;
    });
    expect(doubled.get()).toBe(4);
    expect(doubled.get()).toBe(4);
    expect(runs).toBe(1); // the second read came from the cache
    n.set(3);
    expect(doubled.get()).toBe(6);
    expect(runs).toBe(2);
  });

  it('never runs until something reads it', () => {
    const n = signal(1);
    let runs = 0;
    computed(() => {
      runs++;
      return n.get();
    });
    n.set(2);
    n.set(3);
    expect(runs).toBe(0);
  });

  it('runs the bottom of a diamond once per change, not once per path', () => {
    // `sum` reads two derivations of the same signal. A graph that pushes
    // invalidation without care runs `sum` twice for one write, and briefly
    // with one branch updated and the other not.
    const n = signal(1);
    const twice = computed(() => n.get() * 2);
    const thrice = computed(() => n.get() * 3);
    let runs = 0;
    const sum = computed(() => {
      runs++;
      return twice.get() + thrice.get();
    });

    expect(sum.get()).toBe(5);
    expect(runs).toBe(1);
    n.set(2);
    expect(sum.get()).toBe(10); // never 7 or 8, which a glitch would give
    expect(runs).toBe(2);
  });

  it('drops a dependency it stopped reading', () => {
    const useX = signal(true);
    const x = signal(10);
    const out = computed(() => (useX.get() ? x.get() : -1));

    expect(out.get()).toBe(10);
    useX.set(false);
    expect(out.get()).toBe(-1);

    let runs = 0;
    const stop = effect(() => {
      out.get();
      runs++;
    });
    x.set(99); // `out` no longer reads x
    flushEffects();
    expect(runs).toBe(1);

    useX.set(true); // and now it does again
    flushEffects();
    expect(runs).toBe(2);
    expect(out.get()).toBe(99);
    stop();
  });

  it('stops the propagation when its own result is unchanged', () => {
    const n = signal(1);
    const isEven = computed(() => n.get() % 2 === 0);
    let runs = 0;
    const stop = effect(() => {
      isEven.get();
      runs++;
    });

    n.set(3); // still odd, so `isEven` is still false
    flushEffects();
    expect(runs).toBe(1);

    n.set(4);
    flushEffects();
    expect(runs).toBe(2);
    stop();
  });

  it('chains through several levels', () => {
    const n = signal(1);
    const a = computed(() => n.get() + 1);
    const b = computed(() => a.get() * 10);
    const c = computed(() => `${b.get()}!`);
    expect(c.get()).toBe('20!');
    n.set(4);
    expect(c.get()).toBe('50!');
  });

  it('handles a source read twice in one body', () => {
    // The dependency list and the version list run in parallel, so a repeated
    // read must not push a second entry into one of them.
    const n = signal(3);
    const out = computed(() => n.get() + n.get());
    expect(out.get()).toBe(6);
    n.set(5);
    expect(out.get()).toBe(10);
  });
});

describe('effect', () => {
  it('runs once immediately, then on every change', () => {
    const n = signal(0);
    const seen: number[] = [];
    const stop = effect(() => seen.push(n.get()));
    expect(seen).toEqual([0]);
    n.set(1);
    flushEffects();
    n.set(2);
    flushEffects();
    expect(seen).toEqual([0, 1, 2]);
    stop();
  });

  it('stops when disposed', () => {
    const n = signal(0);
    let runs = 0;
    const stop = effect(() => {
      n.get();
      runs++;
    });
    stop();
    n.set(1);
    flushEffects();
    expect(runs).toBe(1);
    stop(); // disposing twice is not an error
  });

  it('runs cleanup before each re-run and once on dispose', () => {
    const n = signal(0);
    const events: string[] = [];
    const stop = effect(() => {
      const at = n.get();
      events.push(`run ${at}`);
      onCleanup(() => events.push(`clean ${at}`));
    });
    n.set(1);
    flushEffects();
    n.set(2);
    flushEffects();
    stop();
    expect(events).toEqual([
      'run 0', 'clean 0', 'run 1', 'clean 1', 'run 2', 'clean 2',
    ]);
  });

  it('keeps going when one cleanup throws', () => {
    const n = signal(0);
    const ran: string[] = [];
    const stop = effect(() => {
      n.get();
      onCleanup(() => { throw new Error('first'); });
      onCleanup(() => ran.push('second'));
    });
    n.set(1);
    flushEffects();
    expect(ran).toEqual(['second']);
    stop();
  });

  it('settles when one effect writes what another reads', () => {
    const a = signal(0);
    const b = signal(0);
    const seen: number[] = [];
    const stopA = effect(() => b.set(a.get() * 2));
    const stopB = effect(() => seen.push(b.get()));
    a.set(5);
    flushEffects();
    expect(seen).toEqual([0, 10]);
    stopA();
    stopB();
  });

  it('throws rather than hanging when an effect feeds itself', () => {
    // Without a ceiling this is a hung process, which is the failure mode the
    // gcd/lcm NaN loop had in v1.9.5 — an error names the problem instead.
    const n = signal(0);
    const stop = effect(() => n.set(n.get() + 1));
    expect(() => flushEffects()).toThrow(/ANSIMAX_TUI_EFFECT_LOOP/);
    stop();
  });

  it('runs on a microtask when nothing drains it', async () => {
    const n = signal(0);
    const seen: number[] = [];
    const stop = effect(() => seen.push(n.get()));
    n.set(1);
    expect(seen).toEqual([0]); // not yet
    await Promise.resolve();
    await Promise.resolve();
    expect(seen).toEqual([0, 1]);
    stop();
  });

  it('coalesces several writes in one turn into one run', async () => {
    const a = signal(0);
    const b = signal(0);
    let runs = 0;
    const stop = effect(() => {
      a.get();
      b.get();
      runs++;
    });
    a.set(1);
    b.set(1);
    a.set(2);
    await Promise.resolve();
    await Promise.resolve();
    expect(runs).toBe(2); // the first run, then one for all three writes
    stop();
  });
});

describe('untrack and batch', () => {
  it('untrack reads without subscribing', () => {
    const tracked = signal(0);
    const hidden = signal(0);
    let runs = 0;
    const stop = effect(() => {
      tracked.get();
      untrack(() => hidden.get());
      runs++;
    });
    hidden.set(1);
    flushEffects();
    expect(runs).toBe(1);
    tracked.set(1);
    flushEffects();
    expect(runs).toBe(2);
    stop();
  });

  it('untrack hands back the body result and restores tracking after', () => {
    const n = signal(7);
    const m = signal(1);
    let runs = 0;
    let captured = 0;
    const stop = effect(() => {
      captured = untrack(() => n.get());
      m.get(); // still tracked, after the untracked read
      runs++;
    });
    expect(captured).toBe(7);
    m.set(2);
    flushEffects();
    expect(runs).toBe(2);
    stop();
  });

  it('batch applies writes as one and has run the effects on return', () => {
    const a = signal(0);
    const b = signal(0);
    let runs = 0;
    const stop = effect(() => {
      a.get();
      b.get();
      runs++;
    });
    batch(() => {
      a.set(1);
      b.set(1);
      a.set(2);
      expect(runs).toBe(1); // nothing has run yet, inside the batch
    });
    expect(runs).toBe(2); // and exactly one run after it
    stop();
  });

  it('batch nests', () => {
    const n = signal(0);
    let runs = 0;
    const stop = effect(() => {
      n.get();
      runs++;
    });
    batch(() => {
      n.set(1);
      batch(() => n.set(2));
      expect(runs).toBe(1); // the inner batch did not flush
    });
    expect(runs).toBe(2);
    stop();
  });

  it('batch hands back the body result and flushes when it throws', () => {
    expect(batch(() => 42)).toBe(42);
    const n = signal(0);
    let runs = 0;
    const stop = effect(() => {
      n.get();
      runs++;
    });
    expect(() => batch(() => {
      n.set(1);
      throw new Error('inside');
    })).toThrow('inside');
    expect(runs).toBe(2); // the write still took effect
    stop();
  });

  it('onCleanup outside an effect does nothing', () => {
    expect(() => onCleanup(() => {})).not.toThrow();
    expect(() => onCleanup(undefined as unknown as () => void)).not.toThrow();
  });

  it('flushEffects with nothing pending does nothing', () => {
    expect(() => flushEffects()).not.toThrow();
  });
});

// ─────────────────────────────────────────────
//  The edges the first pass of these tests did not reach: an observer that is
//  disposed between being notified and being run, and a custom equality.
// ─────────────────────────────────────────────

describe('signal — disposal races (v1.10.2)', () => {
  it('skips an observer disposed by another observer in the same notification', () => {
    const n = signal(0);
    const ran: string[] = [];
    let stopSecond: () => void = () => {};
    const stopFirst = effect(() => {
      n.get();
      ran.push('first');
      stopSecond();                 // disposes the next observer of the same signal
    });
    stopSecond = effect(() => { n.get(); ran.push('second'); });
    expect(ran).toEqual(['first', 'second']);

    ran.length = 0;
    n.set(1);
    flushEffects();
    expect(ran).toEqual(['first']);
    stopFirst();
  });

  it('skips an effect disposed after it was queued', () => {
    const n = signal(0);
    const ran: string[] = [];
    const stop = effect(() => { n.get(); ran.push('run'); });
    expect(ran).toEqual(['run']);

    n.set(1);                       // queued, not yet run
    stop();                         // disposed while it sits in the queue
    flushEffects();
    expect(ran).toEqual(['run']);
  });
});

describe('computed — custom equality (v1.10.2)', () => {
  it('uses the comparison it was given to decide whether its result moved', () => {
    const point = signal({ x: 0, y: 0 });
    const label = computed(
      () => ({ text: `${point.get().x},${point.get().y}` }),
      { equals: (a, b) => a.text === b.text },
    );
    const seen: string[] = [];
    const stop = effect(() => seen.push(label.get().text));
    expect(seen).toEqual(['0,0']);

    point.set({ x: 0, y: 0 });      // a new object, the same text
    flushEffects();
    expect(seen).toEqual(['0,0']);  // the custom equality stopped it here

    point.set({ x: 1, y: 0 });
    flushEffects();
    expect(seen).toEqual(['0,0', '1,0']);
    stop();
  });

  it('ignores an equals option that is not a function', () => {
    const n = signal(1);
    const double = computed(
      () => n.get() * 2, { equals: 'nope' as unknown as (a: number, b: number) => boolean },
    );
    expect(double.get()).toBe(2);
    n.set(3);
    expect(double.get()).toBe(6);
  });
});

describe('signal — a cleanup that writes (v1.10.2)', () => {
  it('ignores an observer that its own teardown woke while being disposed', () => {
    // Cleanups run before the observer unsubscribes, so a cleanup that writes
    // a signal this observer reads notifies a subscriber that is already
    // disposed. The write must still reach everyone else.
    const shared = signal(0);
    const runs: string[] = [];
    const other = effect(() => { shared.get(); runs.push('other'); });
    const stop = effect(() => {
      shared.get();
      runs.push('self');
      onCleanup(() => shared.set(shared.peek() + 1));
    });
    expect(runs).toEqual(['other', 'self']);

    runs.length = 0;
    stop();              // the cleanup writes `shared` while this one is disposed
    flushEffects();
    expect(runs).toEqual(['other']);
    expect(shared.peek()).toBe(1);
    other();
  });
});

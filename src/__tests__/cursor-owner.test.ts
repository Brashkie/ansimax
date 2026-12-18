import { hideCursorSafe, showCursorSafe } from '../animations/internal.js';
import { frames, resetFramesCursorCount } from '../frames/index.js';
import { spin, resetLoaderCursorCount } from '../loaders/index.js';
import { acquireCursor, cursorClaims, releaseCursor, resetCursorOwner } from '../utils/cursor-owner.js';

/** Capture what reaches stdout, with a TTY so the loaders take the live path. */
const record = (): { writes: string[]; done: () => void } => {
  const writes: string[] = [];
  const wasTTY = process.stdout.isTTY;
  Object.defineProperty(process.stdout, 'isTTY', { value: true, configurable: true });
  const spy = jest.spyOn(process.stdout, 'write')
    .mockImplementation((chunk: unknown) => { writes.push(String(chunk)); return true; });
  return {
    writes,
    done: (): void => {
      spy.mockRestore();
      Object.defineProperty(process.stdout, 'isTTY', { value: wasTTY, configurable: true });
    },
  };
};

const trace = (writes: readonly string[]): string[] => {
  const out: string[] = [];
  for (const chunk of writes) {
    if (chunk.includes('\x1b[?25l')) out.push('HIDE');
    if (chunk.includes('\x1b[?25h')) out.push('SHOW');
  }
  return out;
};

describe('the cursor has one owner (v1.12.2)', () => {
  beforeEach(() => { resetCursorOwner(); });
  afterEach(() => { resetCursorOwner(); });

  it('hides on the first claim and shows on the last', () => {
    const tap = record();
    acquireCursor();
    acquireCursor();
    acquireCursor();
    expect(cursorClaims()).toBe(3);
    releaseCursor();
    releaseCursor();
    const midway = trace(tap.writes);
    releaseCursor();
    const after = trace(tap.writes);
    tap.done();

    expect(midway).toEqual(['HIDE']);
    expect(after).toEqual(['HIDE', 'SHOW']);
    expect(cursorClaims()).toBe(0);
  });

  it('does not let a spinner reveal the cursor an animation still wants hidden', () => {
    // Measured on 1.12.1, with three separate counters:
    //   HIDE (animation), HIDE (spinner), SHOW (spinner stops), SHOW
    // The third of those was the bug: the cursor came back mid-animation.
    const tap = record();
    hideCursorSafe();
    const stop = spin('working', { interval: 10_000 });
    stop();
    const beforeRelease = trace(tap.writes);
    showCursorSafe();
    const atEnd = trace(tap.writes);
    tap.done();

    expect(beforeRelease).toEqual(['HIDE']);
    expect(atEnd).toEqual(['HIDE', 'SHOW']);
  });

  it('restores defensively on a release with nothing outstanding', () => {
    // All three copies behaved this way and it is kept: showing a cursor that
    // is already visible costs an escape, and swallowing the release would
    // leave an unbalanced hide invisible until someone noticed their cursor
    // was gone.
    const tap = record();
    releaseCursor();
    releaseCursor();
    tap.done();
    expect(trace(tap.writes)).toEqual(['SHOW', 'SHOW']);
    expect(cursorClaims()).toBe(0);
  });

  it('answers every module through the same count', () => {
    // The three public reset helpers are separate names for one counter now,
    // which is what makes them agree.
    acquireCursor();
    expect(cursorClaims()).toBe(1);
    resetFramesCursorCount();
    expect(cursorClaims()).toBe(0);
    acquireCursor();
    resetLoaderCursorCount();
    expect(cursorClaims()).toBe(0);
  });

  it('survives a stdout that throws', () => {
    const wasTTY = process.stdout.isTTY;
    Object.defineProperty(process.stdout, 'isTTY', { value: true, configurable: true });
    const spy = jest.spyOn(process.stdout, 'write').mockImplementation(() => {
      throw new Error('EPIPE');
    });
    expect(() => { acquireCursor(); releaseCursor(); }).not.toThrow();
    spy.mockRestore();
    Object.defineProperty(process.stdout, 'isTTY', { value: wasTTY, configurable: true });
  });

  it('keeps the frames playback path working', async () => {
    const tap = record();
    await frames.play(['a', 'b'], { interval: 0, repeat: 1, clearOnFinish: false });
    // The restore is written asynchronously, so it lands after the await
    // resolves — as it did in 1.12.1, where capturing without this wait
    // showed a HIDE with no SHOW and looked like a leak.
    await new Promise((resolve) => { setTimeout(resolve, 60); });
    tap.done();
    expect(trace(tap.writes)).toEqual(['HIDE', 'SHOW']);
  });
});

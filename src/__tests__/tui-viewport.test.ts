import { viewport, scrollbar } from '../tui/index.js';
import type { Viewport } from '../tui/index.js';

// ─────────────────────────────────────────────
//  Phase 9 — windowing (v1.10.3)
//
//  The window is derived from the cursor rather than stored, so what these
//  tests pin is the *relationship* between the two: the cursor is always
//  inside the window, the window never moves more than it has to, and the
//  margin gives way at the ends rather than leaving a gap. Those three hold
//  for every small case in the sweep at the bottom; the cases above are the
//  ones worth being able to read.
// ─────────────────────────────────────────────

describe('viewport (v1.10.3)', () => {
  it('shows the head of the list when the cursor is at the top', () => {
    expect(viewport({ total: 100, height: 10, cursor: 0 })).toEqual({
      start: 0, end: 10, size: 10, total: 100, atTop: true, atBottom: false,
    });
  });

  it('shows the tail when the cursor is at the end', () => {
    expect(viewport({ total: 100, height: 10, cursor: 99 })).toEqual({
      start: 90, end: 100, size: 10, total: 100, atTop: false, atBottom: true,
    });
  });

  it('scrolls by one row at a time, and only when it must', () => {
    // Walking down inside the window moves nothing; the window follows only
    // once the cursor would leave it.
    const starts: number[] = [];
    for (let cursor = 0; cursor < 14; cursor++) {
      starts.push(viewport({ total: 100, height: 10, cursor }).start);
    }
    expect(starts).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4]);
  });

  it('keeps the margin clear of the edge in the direction of travel', () => {
    expect(viewport({ total: 100, height: 10, cursor: 50, margin: 3 }).start).toBe(44);
    // going up, the margin is kept above instead
    expect(viewport({ total: 100, height: 10, cursor: 50, margin: 3 }).end).toBe(54);
  });

  it('gives the margin up at the ends rather than leaving a gap', () => {
    const top = viewport({ total: 100, height: 10, cursor: 1, margin: 4 });
    expect(top.start).toBe(0);
    expect(top.atTop).toBe(true);
    const bottom = viewport({ total: 100, height: 10, cursor: 98, margin: 4 });
    expect(bottom.end).toBe(100);
    expect(bottom.atBottom).toBe(true);
  });

  it('clamps a margin too large for the window to hold', () => {
    // A margin on both sides needs 2·margin + 1 rows; anything more could
    // never settle, so it is capped rather than allowed to oscillate.
    const huge = viewport({ total: 100, height: 5, cursor: 50, margin: 99 });
    expect(huge.size).toBe(5);
    expect(huge.start).toBe(48);          // margin clamped to 2
    expect(huge.end).toBe(53);
  });

  it('shows the whole list when it fits', () => {
    expect(viewport({ total: 4, height: 10, cursor: 2 })).toEqual({
      start: 0, end: 4, size: 4, total: 4, atTop: true, atBottom: true,
    });
  });

  it('reports an empty window for an empty list or no height', () => {
    expect(viewport({ total: 0, height: 10 })).toEqual({
      start: 0, end: 0, size: 0, total: 0, atTop: true, atBottom: true,
    });
    // No height means nothing visible — which is the top of the list, but not
    // the bottom of one that has rows in it.
    expect(viewport({ total: 5, height: 0 })).toEqual({
      start: 0, end: 0, size: 0, total: 5, atTop: true, atBottom: false,
    });
  });

  it('clamps a cursor outside the list instead of scrolling past it', () => {
    expect(viewport({ total: 10, height: 3, cursor: 999 }).start).toBe(7);
    expect(viewport({ total: 10, height: 3, cursor: -999 }).start).toBe(0);
  });

  it('answers for every degenerate input rather than throwing', () => {
    for (const request of [
      {} as unknown as { total: number; height: number },
      { total: Number.NaN, height: 10 },
      { total: 10, height: Number.NaN },
      { total: -5, height: -5 },
      { total: 10, height: 3, margin: Number.NaN },
      { total: 10, height: 3, margin: -4 },
      { total: 10.9, height: 3.9, cursor: 2.9 },
      { total: Number.POSITIVE_INFINITY, height: 3 },
    ]) {
      const window = viewport(request);
      expect(Number.isInteger(window.start)).toBe(true);
      expect(Number.isInteger(window.end)).toBe(true);
      expect(window.start).toBeGreaterThanOrEqual(0);
      expect(window.end - window.start).toBe(window.size);
    }
  });

  it('truncates a fractional request', () => {
    expect(viewport({ total: 10.9, height: 3.9, cursor: 2.9 }))
      .toEqual({ start: 0, end: 3, size: 3, total: 10, atTop: true, atBottom: false });
  });

  it('holds its invariants across every small shape', () => {
    // The real specification. If any of these can be broken, the window can
    // disagree with the selection, which is the whole bug class this replaces
    // a stored scroll offset to avoid.
    let checked = 0;
    for (let total = 0; total <= 24; total++) {
      for (let height = 0; height <= 14; height++) {
        for (const margin of [0, 1, 3, 7]) {
          let previousStart = -1;
          for (let cursor = 0; cursor < Math.max(1, total); cursor++) {
            const window = viewport({ total, height, cursor, margin });
            checked++;
            expect(window.size).toBe(Math.min(total, height));
            expect(window.end - window.start).toBe(window.size);
            expect(window.start).toBeGreaterThanOrEqual(0);
            expect(window.end).toBeLessThanOrEqual(total);
            expect(window.atTop).toBe(window.start === 0);
            expect(window.atBottom).toBe(window.end === total);
            if (window.size > 0) {
              // the cursor is always on screen
              expect(cursor).toBeGreaterThanOrEqual(window.start);
              expect(cursor).toBeLessThan(window.end);
            }
            if (previousStart >= 0) {
              // one step of the cursor scrolls at most one row, never backwards
              const moved = window.start - previousStart;
              expect(moved).toBeGreaterThanOrEqual(0);
              expect(moved).toBeLessThanOrEqual(1);
            }
            previousStart = window.start;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(4000);
  });
});

describe('scrollbar (v1.10.3)', () => {
  const window = (total: number, height: number, cursor: number): Viewport =>
    viewport({ total, height, cursor });

  it('returns nothing when the list fits', () => {
    expect(scrollbar(window(5, 10, 0), 10)).toBeNull();
    expect(scrollbar(window(10, 10, 0), 10)).toBeNull();
  });

  it('returns nothing without a track, or with nothing visible', () => {
    expect(scrollbar(window(100, 10, 0), 0)).toBeNull();
    expect(scrollbar(window(100, 0, 0), 10)).toBeNull();
  });

  it('puts the thumb at the top only when the window is at the top', () => {
    expect(scrollbar(window(100, 10, 0), 10)).toEqual({ start: 0, size: 1 });
    expect(scrollbar(window(100, 10, 10), 10)?.start).toBeGreaterThan(0);
  });

  it('puts the thumb against the bottom only when the window is', () => {
    const thumb = scrollbar(window(100, 10, 99), 10);
    expect(thumb).not.toBeNull();
    expect((thumb as { start: number; size: number }).start
      + (thumb as { start: number; size: number }).size).toBe(10);
    const mid = scrollbar(window(100, 10, 50), 10) as { start: number; size: number };
    expect(mid.start + mid.size).toBeLessThan(10);
  });

  it('sizes the thumb in proportion, never smaller than one row', () => {
    expect(scrollbar(window(20, 10, 5), 10)?.size).toBe(5);
    expect(scrollbar(window(1000, 10, 500), 10)?.size).toBe(1);
  });

  it('keeps a mid-list thumb off both extremes', () => {
    // On a ten-row track over a thousand rows, each track row stands for a
    // hundred: row 5 would round to the very top, and saying "at the top"
    // when the list has scrolled is worse than being a row out.
    // Row 15 of 1000 has scrolled the window by six, which the proportion
    // rounds to zero track rows.
    const scrolled = window(1000, 10, 15);
    expect(scrolled.atTop).toBe(false);
    const thumb = scrollbar(scrolled, 10) as { start: number; size: number };
    expect(thumb.start).toBe(1);
    expect(thumb.start + thumb.size).toBeLessThan(10);
    // And a cursor that has NOT scrolled still reads as the top.
    expect(scrollbar(window(1000, 10, 7), 10)).toEqual({ start: 0, size: 1 });
  });

  it('fills the track when the thumb is as tall as it', () => {
    expect(scrollbar(window(11, 10, 0), 1)).toEqual({ start: 0, size: 1 });
  });

  it('stays inside the track for every shape', () => {
    for (let total = 1; total <= 30; total++) {
      for (let height = 1; height <= 20; height++) {
        for (const track of [1, 2, 3, 10, 40]) {
          for (let cursor = 0; cursor < total; cursor++) {
            const win = viewport({ total, height, cursor });
            const thumb = scrollbar(win, track);
            if (thumb === null) {
              expect(win.size).toBeGreaterThanOrEqual(total);
              continue;
            }
            expect(thumb.size).toBeGreaterThanOrEqual(1);
            expect(thumb.start).toBeGreaterThanOrEqual(0);
            expect(thumb.start + thumb.size).toBeLessThanOrEqual(track);
            if (win.atTop) expect(thumb.start).toBe(0);
            if (win.atBottom) expect(thumb.start + thumb.size).toBe(track);
          }
        }
      }
    }
  });
});

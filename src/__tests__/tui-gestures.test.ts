import { createGestureTracker } from '../tui/gestures.js';
import { parseMouse } from '../input/index.js';
import type { MouseEvent } from '../input/index.js';

const press = (x: number, y: number, button = 0): MouseEvent =>
  parseMouse(`\x1b[<${button};${x};${y}M`) as MouseEvent;
const release = (x: number, y: number, button = 0): MouseEvent =>
  parseMouse(`\x1b[<${button};${x};${y}m`) as MouseEvent;
/** Motion with a button held — what `?1002h` reports. */
const dragTo = (x: number, y: number): MouseEvent =>
  parseMouse(`\x1b[<32;${x};${y}M`) as MouseEvent;
/** Motion with no button — what only `?1003h` reports. */
const moveTo = (x: number, y: number): MouseEvent =>
  parseMouse(`\x1b[<35;${x};${y}M`) as MouseEvent;
const wheel = (x: number, y: number, up = true): MouseEvent =>
  parseMouse(`\x1b[<${up ? 64 : 65};${x};${y}M`) as MouseEvent;

const types = (gestures: readonly { type: string; phase: string | null }[]): string[] =>
  gestures.map((g) => (g.phase === null ? g.type : `${g.type}:${g.phase}`));

describe('createGestureTracker (v1.12.0)', () => {
  describe('clicks', () => {
    it('reports a click for a press and release on the same cell', () => {
      const t = createGestureTracker();
      expect(types(t.feed(press(10, 5), 'row', 0))).toEqual(['hover:enter', 'press']);
      expect(types(t.feed(release(10, 5), 'row', 90))).toEqual(['release', 'click']);
    });

    it('does NOT report a click when the release lands elsewhere', () => {
      // The bug this prevents: a list selecting whatever row the pointer
      // slid onto between press and release.
      const t = createGestureTracker();
      t.feed(press(10, 5), 'row-3', 0);
      expect(types(t.feed(release(11, 5), 'row-4', 50))).toEqual(['release']);
    });

    it('counts a run of presses as double and triple', () => {
      const t = createGestureTracker();
      const click = (at: number): number => {
        const down = t.feed(press(10, 5), 'row', at);
        t.feed(release(10, 5), 'row', at + 20);
        return (down[down.length - 1] as { count: number }).count;
      };
      expect(click(0)).toBe(1);
      expect(click(100)).toBe(2);
      expect(click(200)).toBe(3);
      expect(click(300)).toBe(4);
    });

    it('starts the count over once the window lapses', () => {
      const t = createGestureTracker({ doubleClickMs: 100 });
      t.feed(press(10, 5), 'row', 0);
      t.feed(release(10, 5), 'row', 10);
      const again = t.feed(press(10, 5), 'row', 500);
      expect((again[0] as { count: number }).count).toBe(1);
    });

    it('starts the count over when the second press is elsewhere', () => {
      // Time alone is not enough: two quick clicks on different rows are two
      // clicks, not a double.
      const t = createGestureTracker();
      t.feed(press(10, 5), 'row', 0);
      t.feed(release(10, 5), 'row', 10);
      const other = t.feed(press(10, 9), 'row', 50);
      expect((other[0] as { count: number }).count).toBe(1);
    });

    it('accepts a cell of drift when asked to', () => {
      const t = createGestureTracker({ doubleClickSlop: 1 });
      t.feed(press(10, 5), 'row', 0);
      t.feed(release(10, 5), 'row', 10);
      const near = t.feed(press(11, 5), 'row', 50);
      expect((near[0] as { count: number }).count).toBe(2);
    });

    it('does not invent a click for a release it never saw the press of', () => {
      const t = createGestureTracker();
      expect(types(t.feed(release(4, 4), 'row', 0))).toEqual(['release']);
    });
  });

  describe('drag', () => {
    it('keeps delivering to the node the press landed on', () => {
      // Without pointer capture a divider stops receiving its own drag the
      // moment the pointer crosses its edge, which is immediately.
      const t = createGestureTracker();
      t.feed(press(10, 5), 'divider', 0);
      const moved = t.feed(dragTo(20, 9), 'something-else', 10);
      expect(types(moved)).toEqual(['drag:start', 'drag:move']);
      for (const gesture of moved) expect(gesture.target).toBe('divider');
      const ended = t.feed(release(30, 12), 'far-away', 20);
      expect(types(ended)).toEqual(['drag:end']);
      expect(ended[0]?.target).toBe('divider');
    });

    it('reports how far the pointer has travelled from the press', () => {
      const t = createGestureTracker();
      t.feed(press(10, 5), 'divider', 0);
      const moved = t.feed(dragTo(16, 8), 'divider', 10);
      const last = moved[moved.length - 1] as { dx: number; dy: number; from: unknown };
      expect(last.dx).toBe(6);
      expect(last.dy).toBe(3);
      expect(last.from).toEqual({ x: 9, y: 4 });
    });

    it('holds motion under the threshold back from becoming a drag', () => {
      const t = createGestureTracker({ dragThreshold: 2 });
      t.feed(press(10, 5), 'row', 0);
      expect(types(t.feed(dragTo(11, 5), 'row', 10))).toEqual([]);
      expect(types(t.feed(dragTo(14, 5), 'row', 20))).toEqual(['drag:start', 'drag:move']);
    });

    it('a drag that ends is not also a click', () => {
      const t = createGestureTracker();
      t.feed(press(10, 5), 'row', 0);
      t.feed(dragTo(14, 5), 'row', 10);
      expect(types(t.feed(release(14, 5), 'row', 20))).toEqual(['drag:end']);
    });

    it('a drag clears the click run, so the next press starts at one', () => {
      const t = createGestureTracker();
      t.feed(press(10, 5), 'row', 0);
      t.feed(dragTo(14, 5), 'row', 10);
      t.feed(release(14, 5), 'row', 20);
      const next = t.feed(press(14, 5), 'row', 40);
      expect((next[0] as { count: number }).count).toBe(1);
    });
  });

  describe('hover', () => {
    it('pairs a leave with an enter when the pointer crosses nodes', () => {
      const t = createGestureTracker();
      expect(types(t.feed(moveTo(3, 3), 'a', 0))).toEqual(['hover:enter']);
      expect(types(t.feed(moveTo(9, 3), 'b', 10))).toEqual(['hover:leave', 'hover:enter']);
      expect(t.hovered).toBe('b');
    });

    it('leaves without entering when the pointer lands on nothing', () => {
      const t = createGestureTracker();
      t.feed(moveTo(3, 3), 'a', 0);
      expect(types(t.feed(moveTo(40, 40), null, 10))).toEqual(['hover:leave']);
      expect(t.hovered).toBeNull();
    });

    it('says nothing while the pointer stays put', () => {
      const t = createGestureTracker();
      t.feed(moveTo(3, 3), 'a', 0);
      expect(types(t.feed(moveTo(4, 3), 'a', 10))).toEqual([]);
    });

    it('leaves the old node when a press lands on a different one', () => {
      // Under `?1002h` there is motion only while a button is down, so the
      // first report on a new node can be the press itself — and the node
      // the pointer was over still has to be told it was left.
      const t = createGestureTracker();
      t.feed(moveTo(3, 3), 'a', 0);
      expect(types(t.feed(press(9, 9), 'b', 10)))
        .toEqual(['hover:leave', 'hover:enter', 'press']);
    });

    it('enters on a press that arrives without any prior motion', () => {
      // Under `?1000h` there is no motion at all, so the first the tracker
      // hears of a node is the press on it.
      const t = createGestureTracker();
      expect(types(t.feed(press(2, 2), 'button', 0))).toEqual(['hover:enter', 'press']);
    });
  });

  describe('wheel and housekeeping', () => {
    it('passes the wheel through to whatever is under it', () => {
      const t = createGestureTracker();
      const up = t.feed(wheel(5, 5), 'list', 0);
      expect(types(up)).toEqual(['wheel']);
      expect(up[0]?.source.wheel).toBe('up');
      expect(t.feed(wheel(5, 5, false), 'list', 10)[0]?.source.wheel).toBe('down');
    });

    it('sends the wheel to the captured node mid-drag', () => {
      const t = createGestureTracker();
      t.feed(press(5, 5), 'canvas', 0);
      expect(t.feed(wheel(40, 40), 'elsewhere', 10)[0]?.target).toBe('canvas');
    });

    it('exposes what it is holding', () => {
      const t = createGestureTracker();
      expect(t.pressed).toBe(false);
      expect(t.captured).toBeNull();
      t.feed(press(5, 5), 'node', 0);
      expect(t.pressed).toBe(true);
      expect(t.captured).toBe('node');
      t.feed(release(5, 5), 'node', 10);
      expect(t.pressed).toBe(false);
      expect(t.captured).toBeNull();
    });

    it('forgets everything on reset', () => {
      const t = createGestureTracker();
      t.feed(press(5, 5), 'node', 0);
      t.reset();
      expect(t.pressed).toBe(false);
      expect(t.hovered).toBeNull();
      expect(types(t.feed(release(5, 5), 'node', 10))).toEqual(['release']);
    });

    it('falls back to the defaults for nonsense options', () => {
      const t = createGestureTracker({
        doubleClickMs: Number.NaN,
        doubleClickSlop: -5,
        dragThreshold: Number.POSITIVE_INFINITY,
      });
      t.feed(press(10, 5), 'row', 0);
      t.feed(release(10, 5), 'row', 10);
      const second = t.feed(press(10, 5), 'row', 300);
      expect((second[0] as { count: number }).count).toBe(2);
    });
  });
});

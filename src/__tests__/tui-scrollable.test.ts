import { createScrollable } from '../tui/scrollable.js';
import type { KeyEvent } from '../input/index.js';

const key = (name: string, extra: Partial<KeyEvent> = {}): KeyEvent =>
  ({ name, ctrl: false, meta: false, shift: false, sequence: '', ...extra });

describe('createScrollable (v1.12.0)', () => {
  it('keeps the margin of context it was asked for', () => {
    const list = createScrollable({ rows: 500 }, { height: 10, margin: 2 });
    list.moveTo(20);
    expect(list.cursor).toBe(20);
    expect(list.viewport.start).toBe(13);
    expect(list.viewport.end).toBe(23);
  });

  it('clamps the cursor when the content shrinks underneath it', () => {
    // Content changes between frames — a filter narrows a table, a log
    // rotates — and a cursor stored as "row 90" would be out of range before
    // anything had the chance to fix it.
    const table = createScrollable({ rows: 100, width: 80 }, { height: 6, viewWidth: 20 });
    table.moveTo(90);
    table.scrollTo(60);
    expect(table.cursor).toBe(90);
    expect(table.column).toBe(60);
    table.setContent({ rows: 5, width: 10 });
    expect(table.cursor).toBe(4);
    expect(table.column).toBe(0);
    expect(table.viewport.end).toBe(5);
  });

  it('scrolls sideways within the content’s width and no further', () => {
    const wide = createScrollable({ rows: 3, width: 100 }, { height: 3, viewWidth: 40 });
    expect(wide.scrollBy(30)).toBe(true);
    expect(wide.column).toBe(30);
    expect(wide.scrollBy(999)).toBe(true);
    expect(wide.column).toBe(60);
    expect(wide.scrollBy(999)).toBe(false);
    expect(wide.scrollTo(-5)).toBe(true);
    expect(wide.column).toBe(0);
  });

  it('does not scroll sideways at all without a view width', () => {
    const list = createScrollable({ rows: 3, width: 100 }, { height: 3 });
    expect(list.scrollBy(10)).toBe(false);
    expect(list.column).toBe(0);
  });

  describe('the wheel moves the window, not the cursor', () => {
    it('leaves the cursor where it was', () => {
      const log = createScrollable({ rows: 100 }, { height: 5 });
      log.moveTo(50);
      const before = log.cursor;
      expect(log.scrollRows(-20)).toBe(true);
      expect(log.cursor).toBe(before);
      expect(log.viewport.start).toBe(26);
    });

    it('snaps back to the cursor the moment the cursor moves', () => {
      const log = createScrollable({ rows: 100 }, { height: 5 });
      log.moveTo(50);
      log.scrollRows(-20);
      log.moveBy(1);
      expect(log.viewport.start).toBe(47);
    });

    it('stops at the ends', () => {
      const log = createScrollable({ rows: 20 }, { height: 5 });
      expect(log.scrollRows(-5)).toBe(false);
      expect(log.scrollRows(100)).toBe(true);
      expect(log.viewport.start).toBe(15);
      expect(log.scrollRows(100)).toBe(false);
    });

    it('keeps a detached window inside content that shrank', () => {
      const log = createScrollable({ rows: 100 }, { height: 5 });
      log.scrollRows(80);
      log.setContent({ rows: 10 });
      expect(log.viewport.start).toBe(5);
      expect(log.viewport.end).toBe(10);
    });
  });

  describe('keys', () => {
    const list = (): ReturnType<typeof createScrollable> =>
      createScrollable({ rows: 100, width: 60 }, { height: 10, viewWidth: 20 });

    it('moves by row, by page and to the ends', () => {
      const s = list();
      expect(s.handleKey(key('down'))).toBe(true);
      expect(s.cursor).toBe(1);
      expect(s.handleKey(key('pagedown'))).toBe(true);
      expect(s.cursor).toBe(10);
      expect(s.handleKey(key('pageup'))).toBe(true);
      expect(s.cursor).toBe(1);
      expect(s.handleKey(key('end'))).toBe(true);
      expect(s.cursor).toBe(99);
      expect(s.handleKey(key('home'))).toBe(true);
      expect(s.cursor).toBe(0);
      expect(s.handleKey(key('up'))).toBe(false);
    });

    it('scrolls sideways with left and right', () => {
      const s = list();
      expect(s.handleKey(key('right'))).toBe(true);
      expect(s.column).toBe(1);
      expect(s.handleKey(key('left'))).toBe(true);
      expect(s.column).toBe(0);
    });

    it('leaves modified keys and unknown keys to the application', () => {
      const s = list();
      expect(s.handleKey(key('down', { ctrl: true }))).toBe(false);
      expect(s.handleKey(key('down', { meta: true }))).toBe(false);
      expect(s.handleKey(key('f5'))).toBe(false);
      expect(s.handleKey(null as unknown as KeyEvent)).toBe(false);
      expect(s.cursor).toBe(0);
    });

    it('overlaps a page by one row, as a pager does', () => {
      const s = createScrollable({ rows: 100 }, { height: 10 });
      s.handleKey(key('pagedown'));
      expect(s.cursor).toBe(9);
    });

    it('takes a page size of its own', () => {
      const s = createScrollable({ rows: 100 }, { height: 10, pageSize: 3 });
      s.handleKey(key('pagedown'));
      expect(s.cursor).toBe(3);
    });
  });

  describe('wrapping', () => {
    it('is off by default, because a long list should not loop silently', () => {
      const s = createScrollable({ rows: 3 }, { height: 3 });
      s.moveTo(2);
      expect(s.moveBy(1)).toBe(false);
      expect(s.cursor).toBe(2);
    });

    it('wraps both ways when asked', () => {
      const s = createScrollable({ rows: 3 }, { height: 3, wrap: true });
      s.moveTo(2);
      s.moveBy(1);
      expect(s.cursor).toBe(0);
      s.moveBy(-1);
      expect(s.cursor).toBe(2);
    });
  });

  it('answers sensibly for empty content', () => {
    const s = createScrollable({ rows: 0 }, { height: 5 });
    expect(s.cursor).toBe(0);
    expect(s.moveBy(3)).toBe(false);
    expect(s.viewport.size).toBe(0);
    expect(s.handleKey(key('end'))).toBe(false);
    const wrapped = createScrollable({ rows: 0 }, { height: 5, wrap: true });
    expect(wrapped.moveBy(1)).toBe(false);
  });

  it('coerces nonsense dimensions instead of trusting them', () => {
    const s = createScrollable(
      { rows: Number.NaN, width: -4 },
      { height: Number.NaN, viewWidth: Number.NaN, margin: -1, pageSize: 0 },
    );
    expect(s.cursor).toBe(0);
    expect(s.viewport.total).toBe(0);
    expect(s.moveBy(Number.NaN)).toBe(false);
    expect(s.scrollBy(Number.NaN)).toBe(false);
    expect(s.setContent(undefined as never)).toBeUndefined();
  });

  it('goes back to the top-left on reset', () => {
    const s = createScrollable({ rows: 100, width: 100 }, { height: 5, viewWidth: 20 });
    s.moveTo(40);
    s.scrollTo(30);
    s.scrollRows(2);
    s.reset();
    expect(s.cursor).toBe(0);
    expect(s.column).toBe(0);
    expect(s.viewport.start).toBe(0);
  });
});

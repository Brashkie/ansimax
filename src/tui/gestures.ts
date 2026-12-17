/**
 * Gestures, derived from the reports a terminal actually sends.
 *
 * A terminal reports presses, releases, motion and the wheel. It does not
 * report a click, a double click, a drag or a hover — those are *inferences*
 * about a sequence of reports, and every program that wants them re-derives
 * them, usually slightly wrong.
 *
 * The three that are easy to get wrong, and what this does about each:
 *
 * - **A click is not a press.** A press that moves and releases somewhere
 *   else is a drag, and treating it as a click on the release target makes a
 *   list select whatever the pointer slid onto. A click is reported only when
 *   the release lands on the cell the press did.
 * - **A drag must not change target.** Press on a divider, drag it, and the
 *   pointer leaves the divider's own rectangle within a cell or two. Without
 *   pointer capture, the drag stops being delivered exactly when it starts
 *   being useful. The target is fixed at press and held until release.
 * - **A double click is not two clicks.** It is two presses on the same cell
 *   inside a time window, and the count has to keep climbing — a triple click
 *   selects a line in every editor there is.
 *
 * Everything here is a pure function of the events fed to it and the clock
 * reading supplied with each, which is what lets the whole gesture layer be
 * tested without a terminal: no timers, no `Date.now()`, nothing to stub.
 *
 * @module
 * @since 1.12.0
 */

import type { MouseEvent } from '../input/index.js';

/** What a {@link Gesture} is. @since 1.12.0 */
export type GestureType = 'hover' | 'press' | 'release' | 'click' | 'drag' | 'wheel';

/** Where a `hover` or `drag` is in its lifetime. @since 1.12.0 */
export type GesturePhase = 'enter' | 'leave' | 'start' | 'move' | 'end';

/** A point on the screen, 0-based. @since 1.12.0 */
export interface GesturePoint {
  x: number;
  y: number;
}

/**
 * One derived gesture.
 *
 * `target` is whatever the caller handed in as the thing under the pointer —
 * a node path, an id, an object. This module never looks inside it; it only
 * compares it with `===`, so anything stable works.
 *
 * @since 1.12.0
 */
export interface Gesture {
  type: GestureType;
  /** `enter`/`leave` for hover, `start`/`move`/`end` for drag, else `null`. */
  phase: GesturePhase | null;
  /** Where the pointer is now, 0-based. */
  at: GesturePoint;
  /** Where the press that began this gesture landed, for `drag` and `click`. */
  from: GesturePoint | null;
  /** How far the pointer has moved since `from`, for `drag`. */
  dx: number;
  dy: number;
  /** 1 for a click, 2 for a double, 3 for a triple, and upwards. */
  count: number;
  /** The target the gesture belongs to — captured at press for a drag. */
  target: unknown;
  /** The report this was derived from, so modifiers and the button survive. */
  source: MouseEvent;
}

/** How to read a sequence of reports. @since 1.12.0 */
export interface GestureOptions {
  /**
   * How long after a press a second press still counts as a double, in
   * milliseconds. Default `400`.
   *
   * The usual desktop default is between 400 and 500 ms. Shorter makes a
   * deliberate double click fail for a slow hand; longer makes two unrelated
   * clicks on the same cell merge, which is worse because it is silent.
   */
  doubleClickMs?: number;
  /**
   * How far the pointer may drift between the two presses of a double click
   * and still count, in cells. Default `0` — the same cell.
   *
   * A mouse does not drift on a character grid the way it does on pixels, so
   * the strict default is right for a mouse. A trackpad tap can land a cell
   * over, and `1` covers that.
   */
  doubleClickSlop?: number;
  /**
   * How far the pointer must move after a press before it is a drag rather
   * than a click, in cells. Default `0` — any motion starts a drag.
   */
  dragThreshold?: number;
}

/** Reads reports, returns gestures. @since 1.12.0 */
export interface GestureTracker {
  /**
   * Feed one report and get back what it means.
   *
   * Returns an array because one report can mean two things: moving from one
   * node to another is a `leave` and an `enter`, and a release that completes
   * a drag is an `end` and nothing else, while a release in place is a
   * `release` and a `click`.
   *
   * `now` is the caller's clock reading in milliseconds. It is a parameter
   * rather than a call to `Date.now()` so a test can drive time directly.
   */
  feed(event: MouseEvent, target: unknown, now: number): Gesture[];
  /** The target a drag is currently captured by, or `null`. */
  readonly captured: unknown;
  /** The target the pointer is over, or `null`. */
  readonly hovered: unknown;
  /** True while a button is down. */
  readonly pressed: boolean;
  /** Forget everything — for a resize, a redraw, or a lost terminal. */
  reset(): void;
}

const DEFAULTS: Required<GestureOptions> = {
  doubleClickMs: 400,
  doubleClickSlop: 0,
  dragThreshold: 0,
};

const whole = (value: number | undefined, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : fallback
);

/**
 * Read a stream of mouse reports as gestures.
 *
 * @example
 * ```js
 * import { createGestureTracker, parseMouse } from 'ansimax';
 *
 * const gestures = createGestureTracker();
 *
 * // A press and a release on the same cell is a click.
 * gestures.feed(parseMouse('\x1b[<0;10;5M'), 'row-3', 0).map((g) => g.type);
 * // [ 'hover', 'press' ]
 * gestures.feed(parseMouse('\x1b[<0;10;5m'), 'row-3', 90).map((g) => g.type);
 * // [ 'release', 'click' ]
 * ```
 *
 * @since 1.12.0
 */
export const createGestureTracker = (options: GestureOptions = {}): GestureTracker => {
  const opts: Required<GestureOptions> = {
    doubleClickMs: whole(options.doubleClickMs, DEFAULTS.doubleClickMs),
    doubleClickSlop: whole(options.doubleClickSlop, DEFAULTS.doubleClickSlop),
    dragThreshold: whole(options.dragThreshold, DEFAULTS.dragThreshold),
  };

  let hovered: unknown = null;
  let captured: unknown = null;
  let pressOrigin: GesturePoint | null = null;
  let dragging = false;
  let lastClickAt: GesturePoint | null = null;
  let lastClickTime = Number.NEGATIVE_INFINITY;
  let clickCount = 0;

  const reset = (): void => {
    hovered = null;
    captured = null;
    pressOrigin = null;
    dragging = false;
    lastClickAt = null;
    lastClickTime = Number.NEGATIVE_INFINITY;
    clickCount = 0;
  };

  const make = (
    type: GestureType,
    phase: GesturePhase | null,
    at: GesturePoint,
    source: MouseEvent,
    target: unknown,
    count = 0,
  ): Gesture => ({
    type,
    phase,
    at,
    from: pressOrigin === null ? null : { ...pressOrigin },
    dx: pressOrigin === null ? 0 : at.x - pressOrigin.x,
    dy: pressOrigin === null ? 0 : at.y - pressOrigin.y,
    count,
    target,
    source,
  });

  return {
    get captured() { return captured; },
    get hovered() { return hovered; },
    get pressed() { return pressOrigin !== null; },
    reset,

    feed(event: MouseEvent, target: unknown, now: number): Gesture[] {
      const out: Gesture[] = [];
      // Reports are 1-based; everything downstream of here is 0-based, and
      // mixing the two is the oldest bug in terminal mouse handling.
      const at: GesturePoint = { x: event.x - 1, y: event.y - 1 };

      // While a button is down the gesture belongs to whoever it started on,
      // whatever the pointer is over now. Without this a divider stops
      // receiving its own drag the moment the pointer crosses its edge.
      const owner = captured === null ? target : captured;

      if (event.action === 'wheel') {
        out.push(make('wheel', null, at, event, owner));
        return out;
      }

      if (event.action === 'down') {
        // A second press close enough in time AND space continues the run;
        // anything else starts a new one. Both conditions matter: time alone
        // merges two clicks on different rows, space alone merges clicks a
        // minute apart.
        const soonEnough = now - lastClickTime <= opts.doubleClickMs;
        const closeEnough = lastClickAt !== null
          && Math.abs(at.x - lastClickAt.x) <= opts.doubleClickSlop
          && Math.abs(at.y - lastClickAt.y) <= opts.doubleClickSlop;
        clickCount = soonEnough && closeEnough ? clickCount + 1 : 1;

        pressOrigin = { ...at };
        captured = target;
        dragging = false;
        if (hovered !== target) {
          if (hovered !== null) out.push(make('hover', 'leave', at, event, hovered));
          hovered = target;
          out.push(make('hover', 'enter', at, event, target));
        }
        out.push(make('press', null, at, event, target, clickCount));
        return out;
      }

      if (event.action === 'up') {
        const origin = pressOrigin;
        const releasedOn = captured;
        const wasDragging = dragging;
        pressOrigin = null;
        captured = null;
        dragging = false;

        if (origin === null) {
          // A release with no press — the press happened before the program
          // started listening, or the terminal dropped it. Reporting a click
          // for it would invent one.
          out.push(make('release', null, at, event, target));
          return out;
        }

        pressOrigin = origin;
        if (wasDragging) {
          out.push(make('drag', 'end', at, event, releasedOn));
          pressOrigin = null;
          lastClickAt = null;
          lastClickTime = Number.NEGATIVE_INFINITY;
          clickCount = 0;
          return out;
        }

        out.push(make('release', null, at, event, releasedOn));
        // A click is a press and a release on the SAME cell. A release that
        // landed elsewhere was a small drag, and calling it a click on the
        // release target is how a list selects the row the pointer slid to.
        if (at.x === origin.x && at.y === origin.y) {
          out.push(make('click', null, at, event, releasedOn, clickCount));
          lastClickAt = { ...at };
          lastClickTime = now;
        } else {
          clickCount = 0;
          lastClickAt = null;
          lastClickTime = Number.NEGATIVE_INFINITY;
        }
        pressOrigin = null;
        return out;
      }

      // Motion. With a button down it is a drag; without one it is a hover,
      // and the terminal only reports it at all under `?1003h`.
      if (pressOrigin !== null) {
        const movedFar = Math.abs(at.x - pressOrigin.x) > opts.dragThreshold
          || Math.abs(at.y - pressOrigin.y) > opts.dragThreshold;
        if (!dragging && movedFar) {
          dragging = true;
          out.push(make('drag', 'start', at, event, owner));
        }
        if (dragging) out.push(make('drag', 'move', at, event, owner));
        return out;
      }

      if (hovered !== target) {
        if (hovered !== null) out.push(make('hover', 'leave', at, event, hovered));
        hovered = target;
        if (target !== null) out.push(make('hover', 'enter', at, event, target));
      }
      return out;
    },
  };
};

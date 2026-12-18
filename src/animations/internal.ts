// ─────────────────────────────────────────────
//  animations/internal — shared helpers
//
//  v1.6.3 — extracted from the former monolithic animations/index.ts so
//  each concern lives in its own file. This module holds the private
//  predicates, cursor ref-counting, crash handlers, math helpers, safe
//  writes, and hook plumbing that the effect modules share. Public API is
//  unchanged — the barrel re-exports canAnimate/resetCursorRefCount.
// ─────────────────────────────────────────────

import {
  write, writeAsync,
  FRAME_MS,
  supportsColor,
} from '../utils/ansi.js';
import { hexToRgb, type RGB } from '../utils/helpers.js';

// ─────────────────────────────────────────────
//  Single-responsibility predicates
//
//  Each helper checks ONE thing. Composing them produces clear guards
//  and makes failures easy to debug — instead of "shouldSkip returned
//  true, why?" you can see exactly which condition fired.
// ─────────────────────────────────────────────

/** True when stdout is a real interactive TTY. */
export const isNonInteractive = (): boolean => !process.stdout?.isTTY;

/** True when the user requested no motion (accessibility). */
export const isReduced = (reduced?: boolean): boolean => Boolean(reduced);

/** True when the abort signal is already triggered. */
export const isAborted = (signal?: AbortSignal): boolean => Boolean(signal?.aborted);

/** True when colors are not supported in the current terminal. */
export const isColorless = (): boolean => supportsColor() === 'none';

/**
 * Skip guard for **motion** animations — typewriter, slide, glitch, reveal.
 * These work in B&W as long as we have a TTY for cursor control.
 */
export const shouldSkip = (signal?: AbortSignal, reduced?: boolean): boolean =>
  isNonInteractive() || isReduced(reduced) || isAborted(signal);

/**
 * Skip guard for **color-dependent** animations — fadeIn, fadeOut, pulse, wave.
 * Adds a color requirement on top of the motion guard.
 */
export const shouldSkipColor = (signal?: AbortSignal, reduced?: boolean): boolean =>
  shouldSkip(signal, reduced) || isColorless();

/**
 * True when colors AND TTY are both available.
 * Public predicate — useful for callers that want to gate features.
 */
export const canAnimate = (): boolean =>
  !isNonInteractive() && !isColorless();

// ─────────────────────────────────────────────
//  Cursor visibility
//
//  One reference count, shared with `frames` and `loaders` — see
//  utils/cursor-owner. Each of the three kept its own until v1.12.2, which
//  meant a spinner finishing revealed the cursor an animation still wanted
//  hidden.
// ─────────────────────────────────────────────

export {
  acquireCursor as hideCursorSafe,
  releaseCursor as showCursorSafe,
  resetCursorOwner as resetCursorRefCount,
  registerCrashHandlers,
} from '../utils/cursor-owner.js';

// ─────────────────────────────────────────────
//  Shared helpers
// ─────────────────────────────────────────────

export const resolveRgb = (c: string | RGB): RGB =>
  typeof c === 'string' ? hexToRgb(c) : c;

export const safeSteps = (n: number): number => Math.max(1, Math.round(n));
export const safeDuration = (n: number): number => Math.max(0, Math.round(n));

/**
 * Compute a frame interval that's never below FRAME_MS.
 * Caps the requested rate at ~60fps to avoid CPU saturation.
 */
export const frameInterval = (duration: number, steps: number): number =>
  Math.max(FRAME_MS, duration / Math.max(1, steps));

/** Compute total frames for a fixed-duration animation. */
export const totalFrames = (duration: number): number =>
  Math.max(1, Math.ceil(duration / FRAME_MS));

/**
 * Safe writeAsync — never throws. If stdout is gone (broken pipe,
 * stream destroyed mid-animation), we silently swallow and let the
 * animation continue its loop. The next isAborted check or natural
 * end will resolve the promise.
 */
export const safeWriteAsync = async (data: string): Promise<void> => {
  try { await writeAsync(data); }
  catch { /* stdout torn down — best-effort */ }
};

export const safeWrite = (data: string): void => {
  try { write(data); }
  catch { /* stdout torn down — best-effort */ }
};

// ─────────────────────────────────────────────
//  Hook callbacks — errors never propagate
// ─────────────────────────────────────────────

export interface AnimationHooks {
  /** Called after each frame is written. Receives 0-based frame index. */
  onFrame?: (frame: number) => void;
  /** Called when the animation completes naturally. */
  onDone?: () => void;
  /** Called when the signal aborts the animation. */
  onAbort?: () => void;
}

export const fireFrame = (hooks: AnimationHooks | undefined, frame: number): void => {
  try { hooks?.onFrame?.(frame); }
  catch { /* user errors don't break the animation */ }
};

export const fireDone = (hooks: AnimationHooks | undefined, aborted: boolean): void => {
  try {
    if (aborted) hooks?.onAbort?.();
    else         hooks?.onDone?.();
  } catch { /* user errors don't break the animation */ }
};

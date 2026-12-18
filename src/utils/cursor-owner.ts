/**
 * ansimax/utils/cursor-owner — who is allowed to show the cursor again.
 *
 * Hiding the cursor is not an operation, it is a *claim*. Several parts of
 * this library hide it — an animation, a frame sequence, a spinner — and the
 * one that finishes first must not reveal it while another still wants it
 * hidden. The answer is a reference count: hide on the first claim, show on
 * the last release.
 *
 * Three modules each worked that out and each kept **their own** counter,
 * which solved the problem inside one module and created it between them.
 * Measured on 1.12.1, with an animation and a spinner running together:
 *
 * ```
 * animation hides      HIDE   ← animations' counter 0 -> 1
 * spinner starts       HIDE   ← loaders' counter 0 -> 1, hides again
 * spinner stops        SHOW   ← and reveals it, mid-animation
 * animation releases   SHOW
 * ```
 *
 * The comment left beside one of those copies argued for itself the wrong way
 * round — "scoped here since loaders and animations may both run
 * independently" — when running independently is exactly why the count has to
 * be shared. One counter lives here, and those three modules call it.
 *
 * The crash handlers are shared for the same reason, and for one more: three
 * modules each registering `exit`, `SIGINT` and `SIGTERM` listeners is nine
 * listeners restoring the same cursor, and Node warns past ten.
 *
 * @module
 * @since 1.12.2
 */

import { hideCursor, registerCursorRestore, showCursor } from './ansi.js';

let claims = 0;

/**
 * Claim the cursor hidden. The first claim emits the escape; the rest only
 * count, so overlapping claims cannot each hide it.
 *
 * @since 1.12.2
 */
export const acquireCursor = (): void => {
  if (claims === 0) {
    try {
      hideCursor();
    } catch {
      /* stdout may be torn down — best-effort */
    }
  }
  claims++;
};

/**
 * Give up a claim. Only the last one emits the escape.
 *
 * @since 1.12.2
 */
export const releaseCursor = (): void => {
  if (claims > 0) claims--;
  if (claims === 0) {
    try {
      showCursor();
    } catch {
      /* best-effort */
    }
  }
};

/**
 * Drop every claim without emitting anything, for a test that wants a known
 * starting point.
 *
 * @since 1.12.2
 */
export const resetCursorOwner = (): void => {
  claims = 0;
};

/** How many claims are outstanding. For tests and for `explain`-style output. */
export const cursorClaims = (): number => claims;

// ── crash safety ─────────────────────────────────────────────────────────

/**
 * Make sure the cursor comes back even if the process dies mid-animation.
 *
 * This installs nothing of its own: `utils/ansi` already registers
 * `exit`, `SIGINT` and `SIGTERM` handlers the first time anything hides the
 * cursor, and until v1.12.2 three modules each added a second, identical set
 * on top of those — twelve listeners restoring one cursor, where Node starts
 * warning at eleven.
 *
 * Kept as a name because three public modules call it, and because "make sure
 * the handlers are in place" is a thing a caller should be able to say.
 *
 * @since 1.12.2
 */
export const registerCrashHandlers = (): void => {
  registerCursorRestore();
};

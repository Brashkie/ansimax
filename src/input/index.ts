// ─────────────────────────────────────────────
//  ansimax/input — Keyboard & mouse sequence parsing (Phase 9)
//
//  v1.9.0 — Phase 9. Turning raw terminal input bytes into structured events.
//  A TTY in raw mode delivers keystrokes as escape sequences — `\x1b[A` for Up,
//  `\x1b[1;5C` for Ctrl+Right, `\x03` for Ctrl+C, `\x1b[<0;10;5M` for a left
//  click — and an app has to decode them. `parseKey` and `parseMouse` do that
//  decoding as *pure functions*: give them the sequence string, get back a
//  normalized event. No stdin, no raw-mode toggling, no listeners — so they are
//  fully testable off a TTY and the caller owns the I/O loop.
//
//  The CSI modifier convention is the xterm one: a trailing `;m` parameter
//  where `m - 1` is a bitmask (bit0 shift, bit1 alt/meta, bit2 ctrl). Mouse is
//  the SGR protocol (`\x1b[<b;x;yM|m`), the modern, unambiguous one. Zero deps.
// ─────────────────────────────────────────────

/**
 * Whether a key was pressed, auto-repeated by holding it, or let go.
 *
 * Only a terminal speaking the kitty keyboard protocol with event reporting
 * turned on says which; everywhere else every event is a press.
 *
 * @since 1.12.1
 */
export type KeyKind = 'press' | 'repeat' | 'release';

/** A decoded key press. @since 1.9.0 */
export interface KeyEvent {
  /**
   * Canonical key name: a printable character (`'a'`, `'7'`), or a named key
   * (`'up'`, `'return'`, `'escape'`, `'backspace'`, `'tab'`, `'space'`,
   * `'home'`, `'end'`, `'pageup'`, `'pagedown'`, `'insert'`, `'delete'`,
   * `'f1'`…`'f12'`), or `'unknown'` for an unrecognized sequence.
   */
  name: string;
  /** Ctrl was held. */
  ctrl: boolean;
  /** Alt/Meta was held. */
  meta: boolean;
  /** Shift was held (only reliably reported for modified special keys). */
  shift: boolean;
  /** The raw input sequence this event was parsed from. */
  sequence: string;
  /**
   * The Super key — Command on a Mac, Windows elsewhere. Only a terminal
   * speaking the kitty protocol reports it; absent means it was not held, or
   * that the terminal could not say.
   *
   * @since 1.12.1
   */
  super?: boolean;
  /** The Hyper key, where a layout has one. @since 1.12.1 */
  hyper?: boolean;
  /**
   * Caps Lock and Num Lock were *on*. These are states, not keys being held,
   * so {@link matchKey} ignores them — a binding should not stop working
   * because Caps Lock is on.
   *
   * @since 1.12.1
   */
  capsLock?: boolean;
  /** @since 1.12.1 */
  numLock?: boolean;
  /**
   * Press, repeat or release. Absent means the terminal did not say, which
   * is the same as a press.
   *
   * @since 1.12.1
   */
  kind?: KeyKind;
  /**
   * The text this key produced, when the terminal reported it separately
   * from the key itself (kitty's associated-text flag).
   *
   * @since 1.12.1
   */
  text?: string;
}

// CSI final letter → arrow/home/end name.
const CSI_LETTER: Record<string, string> = {
  A: 'up', B: 'down', C: 'right', D: 'left', H: 'home', F: 'end',
};
// CSI `[n~` numeric → name.
const CSI_TILDE: Record<string, string> = {
  '1': 'home', '2': 'insert', '3': 'delete', '4': 'end',
  '5': 'pageup', '6': 'pagedown', '7': 'home', '8': 'end',
  '11': 'f1', '12': 'f2', '13': 'f3', '14': 'f4', '15': 'f5',
  '17': 'f6', '18': 'f7', '19': 'f8', '20': 'f9', '21': 'f10',
  '23': 'f11', '24': 'f12',
};
// SS3 final letter (`\x1bO…`) → name (application cursor mode, F1–F4).
const SS3_LETTER: Record<string, string> = {
  A: 'up', B: 'down', C: 'right', D: 'left', H: 'home', F: 'end',
  P: 'f1', Q: 'f2', R: 'f3', S: 'f4',
};

// ── the kitty keyboard protocol ──
//
// Every terminal before it had the same hole: `Ctrl+Shift+K` and `Ctrl+K`
// send the same bytes, `Ctrl+Enter` sends nothing at all, and `ESC` is
// indistinguishable from the start of a sequence. The protocol closes it by
// reporting a key as `CSI code ; modifiers : event u`, where the code is the
// *unshifted* code point — so Ctrl+Shift+A is `CSI 97;6u`, never `CSI 65`.
//
// Numbers from the specification's functional-key table, not from memory:
// they are not guessable, and F13 starting at 57376 rather than following
// the previous block is exactly the kind of thing a reasonable guess gets
// wrong.
const KITTY_FUNCTIONAL: Record<number, string> = {
  27: 'escape', 13: 'return', 9: 'tab', 127: 'backspace', 32: 'space',
  57358: 'capslock', 57359: 'scrolllock', 57360: 'numlock',
  57361: 'printscreen', 57362: 'pause', 57363: 'menu',
  57414: 'kpenter', 57415: 'kpequal', 57416: 'kpseparator',
  57417: 'kpleft', 57418: 'kpright', 57419: 'kpup', 57420: 'kpdown',
  57421: 'kppageup', 57422: 'kppagedown', 57423: 'kphome', 57424: 'kpend',
  57425: 'kpinsert', 57426: 'kpdelete', 57427: 'kpbegin',
  57441: 'leftshift', 57442: 'leftctrl', 57443: 'leftalt', 57444: 'leftsuper',
  57445: 'lefthyper', 57446: 'leftmeta',
  57447: 'rightshift', 57448: 'rightctrl', 57449: 'rightalt', 57450: 'rightsuper',
  57451: 'righthyper', 57452: 'rightmeta',
  57453: 'isolevel3shift', 57454: 'isolevel5shift',
};
// F13–F35 and KP_0–KP_9 are consecutive runs, so a table of them would be
// 33 lines saying the same thing.
for (let i = 0; i <= 22; i++) KITTY_FUNCTIONAL[57376 + i] = `f${13 + i}`;
for (let i = 0; i <= 9; i++) KITTY_FUNCTIONAL[57399 + i] = `kp${i}`;
for (const [at, name] of [
  [57409, 'kpdecimal'], [57410, 'kpdivide'], [57411, 'kpmultiply'],
  [57412, 'kpsubtract'], [57413, 'kpadd'],
] as const) KITTY_FUNCTIONAL[at] = name;
for (const [i, name] of [
  'mediaplay', 'mediapause', 'mediaplaypause', 'mediareverse', 'mediastop',
  'mediafastforward', 'mediarewind', 'medianext', 'mediaprevious',
  'mediarecord', 'volumedown', 'volumeup', 'volumemute',
].entries()) KITTY_FUNCTIONAL[57428 + i] = name;

/** Every modifier a key event can carry. */
interface Mods {
  ctrl: boolean;
  meta: boolean;
  shift: boolean;
  super?: boolean;
  hyper?: boolean;
  capsLock?: boolean;
  numLock?: boolean;
}

const noMods = (): Mods => ({ ctrl: false, meta: false, shift: false });

// The string as a single code point, or null when it is anything else. An
// emoji is one keypress and two UTF-16 units, so a `length === 1` test calls
// it an unrecognized sequence and a text field silently drops it.
const singleCodePoint = (s: string): string | null => {
  const cp = s.codePointAt(0);
  // Only an empty string has no first code point, and `parseKey` returns on
  // one before reaching here; the `slice(1)` call site is guarded by a length
  // check of its own.
  /* istanbul ignore next -- @preserve: unreachable, see above */
  if (cp === undefined) return null;
  const char = String.fromCodePoint(cp);
  return char.length === s.length ? char : null;
};

// Decode an xterm modifier parameter (the `m` in `CSI 1;m X`): m-1 is a
// bitmask — bit0 shift, bit1 alt, bit2 ctrl. The kitty protocol extends the
// same parameter upwards: super, hyper, meta, caps lock, num lock.
//
// Bit 32 is X11's Meta, which is not Alt. This library's `meta` has always
// meant Alt, so renaming it now would quietly change what every existing
// binding matches; the bit is read and dropped rather than conflated.
const decodeModifier = (m: number): Mods => {
  const bits = Math.max(0, m - 1);
  const mods: Mods = {
    shift: (bits & 1) !== 0,
    meta: (bits & 2) !== 0,
    ctrl: (bits & 4) !== 0,
  };
  if ((bits & 8) !== 0) mods.super = true;
  if ((bits & 16) !== 0) mods.hyper = true;
  if ((bits & 64) !== 0) mods.capsLock = true;
  if ((bits & 128) !== 0) mods.numLock = true;
  return mods;
};

const KITTY_EVENT: Record<string, KeyKind> = { '1': 'press', '2': 'repeat', '3': 'release' };

// CSI code[:shifted[:base]] [; mods[:event]] [; text] u
const KITTY_U = /^(\d+)(?::\d*)?(?::\d*)?(?:;(\d*)(?::(\d+))?)?(?:;([\d:]+))?u$/;

// The text a key produced, as the colon-separated code points the terminal
// reported. Only sent when the associated-text flag is on.
const kittyText = (field: string | undefined): string | undefined => {
  if (field === undefined || field === '') return undefined;
  let out = '';
  for (const part of field.split(':')) {
    const code = Number(part);
    if (!Number.isInteger(code) || code < 0 || code > 0x10ffff) return undefined;
    out += String.fromCodePoint(code);
  }
  return out === '' ? undefined : out;
};

// A functional key's name, or the character the code stands for. Codes in the
// private use area that the table does not name are left `unknown` rather
// than turned into a PUA character nobody can type.
const kittyName = (code: number): string | null => {
  const known = KITTY_FUNCTIONAL[code];
  if (known !== undefined) return known;
  if (code >= 0xe000 && code <= 0xf8ff) return null;
  if (code < 0 || code > 0x10ffff) return null;
  if (code < 0x20) return null;
  return String.fromCodePoint(code);
};

/**
 * Parse one terminal input sequence into a normalized {@link KeyEvent}.
 * Handles printable characters, Ctrl+letter control codes, Alt/Meta-prefixed
 * keys, the arrow/navigation/function keys (both CSI `\x1b[` and SS3 `\x1bO`
 * forms), and xterm modified sequences like `\x1b[1;5C` (Ctrl+Right). An
 * unrecognized sequence yields `{ name: 'unknown' }`.
 *
 * @example
 * ```js
 * import { parseKey } from 'ansimax';
 *
 * parseKey('\x1b[A');     // { name: 'up',     ctrl: false, ... }
 * parseKey('\x1b[1;5C');  // { name: 'right',  ctrl: true,  ... }
 * parseKey('\x03');       // { name: 'c',      ctrl: true,  ... }  (Ctrl+C)
 * parseKey('q');          // { name: 'q',      ctrl: false, ... }
 * ```
 *
 * @since 1.9.0
 */
export const parseKey = (sequence: string): KeyEvent => {
  const ev = (name: string, mods = noMods(), kind?: KeyKind, text?: string): KeyEvent => {
    const event: KeyEvent = { name, ...mods, sequence };
    if (kind !== undefined) event.kind = kind;
    if (text !== undefined) event.text = text;
    return event;
  };

  if (sequence === '') return ev('unknown');

  // Single-byte keys and control codes.
  if (sequence.length === 1) {
    const code = sequence.charCodeAt(0);
    if (sequence === '\r' || sequence === '\n') return ev('return');
    if (sequence === '\t') return ev('tab');
    if (sequence === '\x7f' || sequence === '\b') return ev('backspace');
    if (sequence === '\x1b') return ev('escape');
    if (sequence === ' ') return ev('space');
    // Ctrl+letter: 0x01–0x1a map to a–z (0x09/0x0d/0x08 handled above).
    if (code >= 1 && code <= 26) {
      return ev(String.fromCharCode(code + 96), { ctrl: true, meta: false, shift: false });
    }
    // Any other printable single char.
    return ev(sequence);
  }

  // A printable key that is one code point but more than one UTF-16 unit —
  // an emoji, a rarer CJK ideograph, a musical symbol.
  const astral = singleCodePoint(sequence);
  if (astral !== null) return ev(astral);

  // Alt/Meta-prefixed printable (ESC + char), e.g. Alt+a → "\x1ba". The key
  // may itself be astral, so this is ESC plus one code point, not ESC plus
  // one unit.
  if (sequence[0] === '\x1b') {
    const rest = singleCodePoint(sequence.slice(1));
    if (rest !== null && rest !== '[' && rest !== 'O') {
      return ev(rest, { ctrl: false, meta: true, shift: false });
    }
  }

  // Shift+Tab (back-tab).
  if (sequence === '\x1b[Z') return ev('tab', { ctrl: false, meta: false, shift: true });

  // SS3 sequences: \x1bO<letter> (application cursor mode, F1–F4).
  if (sequence.length === 3 && sequence[0] === '\x1b' && sequence[1] === 'O') {
    const name = SS3_LETTER[sequence[2] as string];
    return name ? ev(name) : ev('unknown');
  }

  // CSI sequences: \x1b[ … final.
  if (sequence[0] === '\x1b' && sequence[1] === '[') {
    const body = sequence.slice(2);
    const final = body[body.length - 1] as string;

    // Plain letter form: \x1b[A .. also \x1b[H / \x1b[F.
    if (body.length === 1 && CSI_LETTER[final]) {
      return ev(CSI_LETTER[final] as string);
    }
    // Modified letter form: \x1b[1;5C → ctrl+right. The kitty protocol adds
    // an event type on the same parameter: \x1b[1;5:3C is a release.
    const modLetter = /^1;(\d+)(?::(\d+))?([A-Z])$/.exec(body);
    if (modLetter && CSI_LETTER[modLetter[3] as string]) {
      return ev(
        CSI_LETTER[modLetter[3] as string] as string,
        decodeModifier(Number(modLetter[1])),
        KITTY_EVENT[modLetter[2] as string],
      );
    }
    // Tilde form: \x1b[3~ (delete), with optional modifier \x1b[3;5~ and
    // optional event type \x1b[3;5:3~.
    const tilde = /^(\d+)(?:;(\d+)(?::(\d+))?)?~$/.exec(body);
    if (tilde && CSI_TILDE[tilde[1] as string]) {
      const mods = tilde[2] ? decodeModifier(Number(tilde[2])) : noMods();
      return ev(CSI_TILDE[tilde[1] as string] as string, mods, KITTY_EVENT[tilde[3] as string]);
    }
    // The kitty form: \x1b[97;6u is Ctrl+Shift+A, reported as the unshifted
    // code point so a binding does not have to know the layout.
    if (final === 'u') {
      const kitty = KITTY_U.exec(body);
      if (kitty) {
        const name = kittyName(Number(kitty[1]));
        if (name !== null) {
          const mods = kitty[2] ? decodeModifier(Number(kitty[2])) : noMods();
          return ev(name, mods, KITTY_EVENT[kitty[3] as string], kittyText(kitty[4]));
        }
      }
    }
    return ev('unknown');
  }

  return ev('unknown');
};

/** The button a mouse event concerns. @since 1.9.0 */
export type MouseButton = 'left' | 'middle' | 'right' | 'none';
/** What the mouse did. @since 1.9.0 */
export type MouseAction = 'down' | 'up' | 'move' | 'wheel';

/** A decoded SGR mouse event. @since 1.9.0 */
export interface MouseEvent {
  /** 1-based column. */
  x: number;
  /** 1-based row. */
  y: number;
  /** Which button (`'none'` for motion-only and wheel). */
  button: MouseButton;
  /** Press, release, drag/move, or wheel. */
  action: MouseAction;
  /** Wheel direction when `action === 'wheel'`, else `null`. */
  wheel: 'up' | 'down' | null;
  ctrl: boolean;
  meta: boolean;
  shift: boolean;
}

const SGR_MOUSE = /^\x1b\[<(\d+);(\d+);(\d+)([Mm])$/;
const MOUSE_BUTTONS: readonly MouseButton[] = ['left', 'middle', 'right', 'none'];

/**
 * Parse an SGR mouse sequence (`\x1b[<b;x;yM` press / `…m` release) into a
 * normalized {@link MouseEvent}, or `null` when the string isn't one. Decodes
 * the button, wheel (button bit 64, direction in bit 0), drag (bit 32), and the
 * shift/alt/ctrl modifier bits (4 / 8 / 16). Coordinates are 1-based, as the
 * terminal reports them.
 *
 * @example
 * ```js
 * import { parseMouse } from 'ansimax';
 *
 * parseMouse('\x1b[<0;10;5M');  // { x:10, y:5, button:'left',  action:'down', ... }
 * parseMouse('\x1b[<0;10;5m');  // { x:10, y:5, button:'left',  action:'up',   ... }
 * parseMouse('\x1b[<64;3;3M');  // { x:3,  y:3, button:'none',  action:'wheel', wheel:'up' }
 * parseMouse('q');              // null
 * ```
 *
 * @since 1.9.0
 */
export const parseMouse = (sequence: string): MouseEvent | null => {
  const m = SGR_MOUSE.exec(sequence);
  if (!m) return null;
  const cb = Number(m[1]);
  const x = Number(m[2]);
  const y = Number(m[3]);
  const final = m[4];

  const isWheel = (cb & 64) !== 0;
  const isMove = (cb & 32) !== 0;
  const shift = (cb & 4) !== 0;
  const meta = (cb & 8) !== 0;
  const ctrl = (cb & 16) !== 0;

  let button: MouseButton;
  let action: MouseAction;
  let wheel: 'up' | 'down' | null = null;

  if (isWheel) {
    button = 'none';
    action = 'wheel';
    wheel = (cb & 1) ? 'down' : 'up';
  } else {
    button = MOUSE_BUTTONS[cb & 3] as MouseButton;
    action = isMove ? 'move' : final === 'M' ? 'down' : 'up';
  }

  return { x, y, button, action, wheel, ctrl, meta, shift };
};

// Short aliases accepted in a keybinding's key part → canonical KeyEvent name.
const KEY_ALIAS: Record<string, string> = {
  esc: 'escape', del: 'delete', ins: 'insert',
  pgup: 'pageup', pgdn: 'pagedown', pgdown: 'pagedown',
  enter: 'return', ret: 'return', cr: 'return',
  spacebar: 'space', bs: 'backspace', bksp: 'backspace',
};
const isCtrlToken = (p: string): boolean => p === 'ctrl' || p === 'control' || p === 'ctl';
const isMetaToken = (p: string): boolean => p === 'alt' || p === 'meta' || p === 'option' || p === 'opt';
// Super is Command on a Mac and Windows elsewhere; `meta` is deliberately not
// one of these, because in this library it has always meant Alt.
const isSuperToken = (p: string): boolean =>
  p === 'super' || p === 'cmd' || p === 'command' || p === 'win' || p === 'windows';

/** A keybinding string, taken apart. `null` when it names no single key. */
interface ParsedBinding {
  key: string;
  ctrl: boolean;
  meta: boolean;
  shift: boolean;
  super: boolean;
  hyper: boolean;
}

// One parser for both `matchKey` and the keymap's canonical form: two copies
// of this drifted apart the moment one of them learned a new modifier.
const parseBinding = (binding: string): ParsedBinding | null => {
  if (typeof binding !== 'string') return null;
  const b = binding.trim().toLowerCase();
  if (b === '') return null;
  const parts = b === '+' ? ['+'] : b.split('+').map((s) => s.trim()).filter((s) => s !== '');

  const out: ParsedBinding = {
    key: '', ctrl: false, meta: false, shift: false, super: false, hyper: false,
  };
  const names: string[] = [];
  for (const p of parts) {
    if (isCtrlToken(p)) out.ctrl = true;
    else if (isMetaToken(p)) out.meta = true;
    else if (isSuperToken(p)) out.super = true;
    else if (p === 'hyper') out.hyper = true;
    else if (p === 'shift') out.shift = true;
    else names.push(KEY_ALIAS[p] ?? p);
  }
  if (names.length !== 1) return null;
  out.key = names[0] as string;
  return out;
};

/**
 * Test whether a parsed {@link KeyEvent} matches a human-written keybinding
 * string like `'ctrl+c'`, `'shift+tab'`, `'alt+x'`, `'ctrl+shift+up'`, or a
 * bare key (`'up'`, `'enter'`, `'q'`). Case-insensitive. Modifier aliases:
 * `ctrl`/`control`/`ctl`, `alt`/`meta`/`option`/`opt`, `shift`. Key aliases:
 * `esc`→`escape`, `del`→`delete`, `pgup`→`pageup`, `enter`/`ret`→`return`, etc.
 *
 * The match is exact on all three modifiers: `'up'` matches only an Up with no
 * modifiers, while `'shift+up'` matches only a shifted Up. Use `'+'` for the
 * plus key. A binding with no key part (just modifiers) never matches.
 *
 * @example
 * ```js
 * import { parseKey, matchKey } from 'ansimax';
 *
 * const key = parseKey(chunk);
 * if (matchKey(key, 'ctrl+c')) quit();
 * if (matchKey(key, 'shift+tab')) focusPrev();
 * ```
 *
 * @since 1.9.1
 */
export const matchKey = (event: KeyEvent, binding: string): boolean => {
  if (!event) return false;
  const want = parseBinding(binding);
  if (want === null) return false;
  // A release is not a press. With kitty event reporting on, every key
  // produces both, and matching the release too would fire every binding
  // twice — quitting on the Ctrl+C that was already handled on the way down.
  if (event.kind === 'release') return false;

  return event.name.toLowerCase() === want.key
    && event.ctrl === want.ctrl && event.meta === want.meta && event.shift === want.shift
    && (event.super === true) === want.super
    && (event.hyper === true) === want.hyper;
};

// ─────────────────────────────────────────────
//  Chunk splitting (v1.9.3)
// ─────────────────────────────────────────────

// A CSI sequence ends at the first "final byte" in the range 0x40–0x7E (@ … ~).
// Parameter bytes (0x30–0x3F, which includes the `<` of SGR mouse reports) and
// intermediate bytes (0x20–0x2F) come before it.
const isFinalByte = (ch: string): boolean => {
  const n = ch.codePointAt(0) ?? 0;
  return n >= 0x40 && n <= 0x7e;
};

/**
 * Split one raw stdin chunk into individual terminal sequences.
 *
 * A single `data` event often carries several keypresses — held arrow keys,
 * a fast typist, a paste, or a mouse report arriving mid-typing — and
 * {@link parseKey} expects exactly one sequence, so feeding it a whole chunk
 * yields `'unknown'`. This splits the chunk first, losslessly: joining the
 * result always reproduces the input.
 *
 * Recognizes CSI (`\x1b[…` up to its final byte, so SGR mouse reports stay
 * whole), SS3 (`\x1bO` + one char), Alt-prefixed keys (`\x1b` + one char),
 * a lone trailing `\x1b`, and otherwise one code point at a time (so an
 * astral-plane emoji is never split into surrogate halves). A truncated
 * sequence at the end of the chunk is returned as-is rather than dropped.
 *
 * @example
 * ```js
 * import { splitSequences, parseKey, parseMouse } from 'ansimax';
 *
 * splitSequences('\x1b[A\x1b[B');   // ['\x1b[A', '\x1b[B']
 * splitSequences('hi\r');            // ['h', 'i', '\r']
 *
 * // Keyboard and mouse from the same chunk:
 * for (const seq of splitSequences(chunk)) {
 *   const event = parseMouse(seq) ?? parseKey(seq);
 *   handle(event);
 * }
 * ```
 *
 * @since 1.9.3
 */
export const splitSequences = (chunk: string): string[] => {
  if (typeof chunk !== 'string' || chunk === '') return [];

  const out: string[] = [];
  let i = 0;

  while (i < chunk.length) {
    // Plain key: consume one whole code point.
    if (chunk[i] !== '\x1b') {
      const cp = String.fromCodePoint(chunk.codePointAt(i) ?? 0);
      out.push(cp);
      i += cp.length;
      continue;
    }

    const next = chunk[i + 1];

    // Lone ESC at the very end of the chunk.
    if (next === undefined) {
      out.push('\x1b');
      i += 1;
      continue;
    }

    // CSI — run to the final byte, keeping mouse reports in one piece.
    if (next === '[') {
      let j = i + 2;
      while (j < chunk.length && !isFinalByte(chunk[j] as string)) j++;
      if (j < chunk.length) {
        out.push(chunk.slice(i, j + 1));
        i = j + 1;
      } else {
        out.push(chunk.slice(i)); // truncated: hand it back intact
        i = chunk.length;
      }
      continue;
    }

    // SS3 — ESC O plus exactly one character.
    if (next === 'O') {
      if (i + 2 < chunk.length) {
        out.push(chunk.slice(i, i + 3));
        i += 3;
      } else {
        out.push(chunk.slice(i)); // truncated
        i = chunk.length;
      }
      continue;
    }

    // ESC ESC — the first one is a standalone Escape.
    if (next === '\x1b') {
      out.push('\x1b');
      i += 1;
      continue;
    }

    // Alt/Meta-prefixed key.
    const cp = String.fromCodePoint(chunk.codePointAt(i + 1) ?? 0);
    out.push(`\x1b${cp}`);
    i += 1 + cp.length;
  }

  return out;
};

/**
 * Decode a raw stdin chunk into every {@link KeyEvent} it contains —
 * {@link splitSequences} followed by {@link parseKey} on each piece.
 *
 * This is the function to wire to a raw-mode `data` listener; `parseKey`
 * alone only handles a chunk that holds exactly one sequence.
 *
 * @example
 * ```js
 * import { parseKeys, matchKey } from 'ansimax';
 *
 * process.stdin.setRawMode(true);
 * process.stdin.on('data', (buf) => {
 *   for (const key of parseKeys(buf.toString())) {
 *     if (matchKey(key, 'ctrl+c')) process.exit();
 *   }
 * });
 * ```
 *
 * @since 1.9.3
 */
export const parseKeys = (chunk: string): KeyEvent[] =>
  splitSequences(chunk).map(parseKey);

// ─────────────────────────────────────────────
//  Stateful reading (v1.12.1)
// ─────────────────────────────────────────────

/** Bracketed paste: what the terminal wraps pasted text in. */
const PASTE_START = '\x1b[200~';
const PASTE_END = '\x1b[201~';

/**
 * One decoded input event.
 *
 * A discriminated union rather than four callbacks, so a reader can hand back
 * a whole chunk's worth in order and the caller decides what to do with each.
 *
 * @since 1.12.1
 */
export type InputEvent =
  | { readonly type: 'key'; readonly key: KeyEvent }
  | { readonly type: 'mouse'; readonly mouse: MouseEvent }
  /** Pasted text, already stripped of its markers and newline-normalized. */
  | { readonly type: 'paste'; readonly text: string }
  /** The terminal window gained or lost focus (needs `?1004h`). */
  | { readonly type: 'focus'; readonly focused: boolean };

/** Options for {@link createInputReader}. @since 1.12.1 */
export interface InputReaderOptions {
  /**
   * How many characters of one paste to hold before delivering it in pieces.
   * Default 1 MiB. A paste larger than this arrives as several `paste` events
   * rather than growing the buffer without bound.
   */
  maxPaste?: number;
  /**
   * How long an unterminated escape sequence may get before it is given up on
   * and reported as `unknown`. Default 64 — longer than any sequence a
   * terminal sends, short enough that a stuck byte does not swallow typing.
   */
  maxPending?: number;
}

/**
 * A decoder that holds state between chunks.
 *
 * @since 1.12.1
 */
export interface InputReader {
  /** Decode a chunk, returning every event it completed, in order. */
  feed(chunk: string): InputEvent[];
  /** Whatever is held back waiting for more bytes. `''` when nothing is. */
  pending(): string;
  /**
   * Give up waiting and decode what is held as-is.
   *
   * This is what resolves a lone trailing `ESC`: held, it may be the start of
   * an arrow key; flushed, it is the Escape key. Wire it to a short timer.
   */
  flush(): InputEvent[];
  /** Drop all held state. For a stream that was reset under you. */
  reset(): void;
  /** True between a paste's start and end markers. */
  readonly pasting: boolean;
}

// A high surrogate with nothing after it is half a code point: the other half
// is in the next chunk, and splitting there would emit two replacement
// characters instead of one emoji.
const endsWithLoneHighSurrogate = (s: string): boolean => {
  // No empty-string guard: `''.charCodeAt(-1)` is NaN and every comparison
  // against NaN is false, so the answer is already the right one.
  const last = s.charCodeAt(s.length - 1);
  return last >= 0xd800 && last <= 0xdbff;
};

// Classify one complete sequence. Mouse first: an SGR report is a CSI too, and
// `parseKey` would call it `unknown`.
const classify = (sequence: string): InputEvent => {
  // Only a sequence that starts `\x1b[<` can be a mouse report, and checking
  // for that beats running the SGR regex on every keystroke — which is the
  // one thing this does that the stateless `parseKeys` did not.
  if (sequence.charCodeAt(0) === 0x1b && sequence.charCodeAt(1) === 0x5b) {
    if (sequence.length === 3) {
      const final = sequence.charCodeAt(2);
      if (final === 0x49) return { type: 'focus', focused: true };   // CSI I
      if (final === 0x4f) return { type: 'focus', focused: false };  // CSI O
    }
    if (sequence.charCodeAt(2) === 0x3c) {
      const mouse = parseMouse(sequence);
      if (mouse !== null) return { type: 'mouse', mouse };
    }
  }
  return { type: 'key', key: parseKey(sequence) };
};

// Inside a paste the terminal sends the newline it has, which on most of them
// is CR. A consumer inserting the text wants LF.
const normalizeNewlines = (text: string): string =>
  text.indexOf('\r') === -1 ? text : text.replace(/\r\n?/g, '\n');

/**
 * Create a reader that decodes stdin across chunk boundaries.
 *
 * {@link parseKeys} is stateless, and a terminal does not promise that one
 * `data` event holds whole sequences. Hold an arrow key and the stream can
 * split mid-sequence: `parseKeys` then reports `unknown` for the `\x1b[` half
 * and **the letter `A`** for the rest, so a text field gets a stray capital A
 * in it. This reader holds the incomplete tail instead and completes it when
 * the next chunk arrives.
 *
 * It also handles the two things a chunk-at-a-time decoder cannot:
 *
 * - **Bracketed paste.** With `?2004h` enabled the terminal wraps pasted text
 *   in `\x1b[200~`…`\x1b[201~`. Without that, a 50-line paste arrives as 50
 *   Enter presses and an editor runs them as 50 commands. Here it arrives as
 *   one `paste` event whose text is never parsed as keys — which is the whole
 *   point of the protocol, so a pasted `\x03` stays text instead of quitting.
 * - **Focus reporting.** With `?1004h`, `\x1b[I` and `\x1b[O` say the window
 *   gained or lost focus, so an app can stop animating what nobody is looking
 *   at.
 *
 * A lone trailing `ESC` is ambiguous — the Escape key, or the first byte of a
 * sequence still arriving — so it is held rather than guessed at. Call
 * {@link InputReader.flush} on a short timer (25 ms is the usual choice) to
 * resolve it as Escape; {@link createApp} does this for you.
 *
 * The pasted text is handed over raw apart from newline normalization. Do not
 * re-interpret it as input: a paste that contains `\x1b[201~` ends early, and
 * one that contains escapes is content, not commands.
 *
 * @example
 * ```js
 * import { createInputReader } from 'ansimax';
 *
 * const reader = createInputReader();
 *
 * // A held arrow key, split across two chunks by the OS:
 * reader.feed('\x1b[');          // []           — held, not guessed at
 * reader.feed('A');              // [{ type: 'key', key: { name: 'up' } }]
 *
 * // A paste is one event, whatever it contains:
 * reader.feed('\x1b[200~a\rb\x1b[201~');
 * // [{ type: 'paste', text: 'a\nb' }]
 * ```
 *
 * @since 1.12.1
 */
export const createInputReader = (options: InputReaderOptions = {}): InputReader => {
  const maxPaste = Math.max(1, Math.floor(options?.maxPaste ?? 1024 * 1024));
  const maxPending = Math.max(8, Math.floor(options?.maxPending ?? 64));

  let buf = '';
  let paste: string | null = null;

  const emit = (out: InputEvent[], text: string): void => {
    out.push({ type: 'paste', text: normalizeNewlines(text) });
  };

  // Deliver whole pieces while the held text is over the cap, so one enormous
  // paste cannot be held in memory in full. A CR at a cut might be the first
  // half of a CRLF, so the cut moves back a character rather than letting the
  // pair normalize to two newlines instead of one.
  const spill = (out: InputEvent[]): void => {
    while ((paste as string).length >= maxPaste) {
      const text = paste as string;
      let cut = maxPaste;
      if (cut > 1 && text.charCodeAt(cut - 1) === 13) cut -= 1;
      paste = text.slice(cut);
      emit(out, text.slice(0, cut));
    }
  };

  const drainPaste = (out: InputEvent[]): boolean => {
    const at = buf.indexOf(PASTE_END);
    if (at !== -1) {
      const text = (paste as string) + buf.slice(0, at);
      buf = buf.slice(at + PASTE_END.length);
      paste = text;
      spill(out);
      const rest = paste as string;
      paste = null;
      emit(out, rest);
      return true;
    }
    // The end marker may be split across chunks, so keep back enough of the
    // tail that it can still be recognized once the rest arrives.
    const hold = PASTE_END.length - 1;
    if (buf.length > hold) {
      paste = (paste as string) + buf.slice(0, buf.length - hold);
      buf = buf.slice(buf.length - hold);
    }
    spill(out);
    return false;
  };

  // Take one complete sequence off the front of `buf`. Returns false when what
  // is there is a prefix of something longer and we should wait.
  const step = (out: InputEvent[], forced: boolean): boolean => {
    if (buf === '') return false;

    if (buf[0] !== '\x1b') {
      if (!forced && endsWithLoneHighSurrogate(buf) && buf.length === 1) return false;
      const cp = String.fromCodePoint(buf.codePointAt(0) ?? 0);
      buf = buf.slice(cp.length);
      out.push(classify(cp));
      return true;
    }

    // A lone ESC is either the Escape key or the first byte of a sequence that
    // has not finished arriving. Only a flush can tell them apart.
    if (buf.length === 1) {
      if (!forced) return false;
      buf = '';
      out.push(classify('\x1b'));
      return true;
    }

    const next = buf[1] as string;

    if (next === '\x1b') {
      buf = buf.slice(1);
      out.push(classify('\x1b'));
      return true;
    }

    if (next === '[') {
      let j = 2;
      while (j < buf.length && !isFinalByte(buf[j] as string)) j++;
      if (j >= buf.length) {
        // Unterminated. Wait for the rest, unless it has grown past anything a
        // terminal would send, or a flush says to stop waiting.
        if (!forced && buf.length <= maxPending) return false;
        out.push({ type: 'key', key: parseKey(buf) });
        buf = '';
        return true;
      }
      const sequence = buf.slice(0, j + 1);
      buf = buf.slice(j + 1);
      if (sequence === PASTE_START) {
        paste = '';
        return true;
      }
      out.push(classify(sequence));
      return true;
    }

    if (next === 'O') {
      if (buf.length < 3) {
        if (!forced) return false;
        out.push({ type: 'key', key: parseKey(buf) });
        buf = '';
        return true;
      }
      const sequence = buf.slice(0, 3);
      buf = buf.slice(3);
      out.push(classify(sequence));
      return true;
    }

    // Alt/Meta-prefixed key: ESC plus one whole code point.
    if (!forced && endsWithLoneHighSurrogate(buf)) return false;
    const cp = String.fromCodePoint(buf.codePointAt(1) ?? 0);
    const sequence = `\x1b${cp}`;
    buf = buf.slice(sequence.length);
    out.push(classify(sequence));
    return true;
  };

  const run = (forced: boolean): InputEvent[] => {
    const out: InputEvent[] = [];
    for (;;) {
      if (paste !== null) {
        if (!drainPaste(out)) {
          if (!forced) break;
          // A flush mid-paste: the terminal will not be sending the end
          // marker, so hand over what there is rather than holding it.
          const text = (paste as string) + buf;
          buf = '';
          paste = null;
          emit(out, text);
          break;
        }
        continue;
      }
      if (!step(out, forced)) break;
    }
    return out;
  };

  return {
    feed(chunk: string): InputEvent[] {
      if (typeof chunk !== 'string' || chunk === '') return [];
      buf += chunk;
      return run(false);
    },

    pending(): string {
      return paste !== null ? (paste as string) + buf : buf;
    },

    flush(): InputEvent[] {
      return run(true);
    },

    reset(): void {
      buf = '';
      paste = null;
    },

    get pasting(): boolean {
      return paste !== null;
    },
  };
};

// ─────────────────────────────────────────────
//  Keymap (v1.9.3)
// ─────────────────────────────────────────────

/** Called with the event that matched a binding. @since 1.9.3 */
export type KeyHandler = (event: KeyEvent) => void;

/** A set of keybindings that dispatches {@link KeyEvent}s. @since 1.9.3 */
export interface Keymap {
  /** Register a handler for one binding or several. Chainable. */
  bind(binding: string | string[], handler: KeyHandler): Keymap;
  /** Remove one binding or several. Chainable. */
  unbind(binding: string | string[]): Keymap;
  /** Dispatch an event; `true` when a handler ran. */
  handle(event: KeyEvent): boolean;
  /** Registered bindings in canonical form, in registration order. */
  bindings(): string[];
}

// Canonical form so 'shift+ctrl+up', 'Ctrl+Shift+Up' and 'ctrl+shift+up' all
// land in the same slot instead of silently registering three times.
// Returns null when the binding has no single key part.
const normalizeBinding = (binding: string): string | null => {
  const parsed = parseBinding(binding);
  if (parsed === null) return null;
  const mods: string[] = [];
  if (parsed.ctrl) mods.push('ctrl');
  if (parsed.meta) mods.push('meta');
  if (parsed.super) mods.push('super');
  if (parsed.hyper) mods.push('hyper');
  if (parsed.shift) mods.push('shift');
  return [...mods, parsed.key].join('+');
};

/**
 * Create a keymap: bind shortcut strings to handlers and dispatch key events
 * at them, instead of hand-writing `if (matchKey(...))` chains.
 *
 * Bindings use the {@link matchKey} syntax and are stored in canonical form,
 * so `'shift+ctrl+up'` and `'Ctrl+Shift+Up'` are the same binding and the
 * second `bind` replaces the first. Matching is exact on all three modifiers:
 * `'up'` fires only on an unmodified Up. {@link Keymap.handle} tries bindings
 * in registration order, runs the first match and returns `true`; `false`
 * means nothing matched, which is the hook for treating the key as text.
 *
 * An invalid binding (no key part, such as `'ctrl+shift'`) throws a
 * `TypeError` rather than failing silently, since a typo'd shortcut that
 * never fires is hard to notice.
 *
 * @example
 * ```js
 * import { createKeymap, parseKeys } from 'ansimax';
 *
 * const keys = createKeymap()
 *   .bind(['ctrl+c', 'q'], () => process.exit())
 *   .bind('shift+tab', focusPrev)
 *   .bind('tab', focusNext);
 *
 * process.stdin.on('data', (buf) => {
 *   for (const key of parseKeys(buf.toString())) {
 *     if (!keys.handle(key)) insertText(key.sequence);
 *   }
 * });
 * ```
 *
 * @since 1.9.3
 */
export const createKeymap = (initial?: Record<string, KeyHandler>): Keymap => {
  const map = new Map<string, KeyHandler>();

  const resolve = (binding: string): string => {
    const key = normalizeBinding(binding);
    if (key === null) {
      throw new TypeError(
        `ANSIMAX_KEYMAP_BINDING: invalid keybinding ${JSON.stringify(binding)} — it needs exactly one key part, e.g. 'ctrl+c'`,
      );
    }
    return key;
  };

  const keymap: Keymap = {
    bind(binding, handler) {
      if (typeof handler !== 'function') {
        throw new TypeError('ANSIMAX_KEYMAP_HANDLER: handler must be a function');
      }
      for (const b of Array.isArray(binding) ? binding : [binding]) {
        map.set(resolve(b), handler);
      }
      return keymap;
    },

    unbind(binding) {
      for (const b of Array.isArray(binding) ? binding : [binding]) {
        map.delete(resolve(b));
      }
      return keymap;
    },

    handle(event) {
      if (!event) return false;
      for (const [binding, handler] of map) {
        if (matchKey(event, binding)) {
          handler(event);
          return true;
        }
      }
      return false;
    },

    bindings() {
      return [...map.keys()];
    },
  };

  if (initial) {
    for (const [binding, handler] of Object.entries(initial)) keymap.bind(binding, handler);
  }

  return keymap;
};

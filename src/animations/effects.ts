// ─────────────────────────────────────────────
//  animations/effects — the animation implementations
//
//  Each effect says what its text looks like at a moment. Going back, writing
//  over it, hiding the cursor, stopping and telling whoever is listening are the
//  same for all of them, and live in `perform`.
// ─────────────────────────────────────────────

import { writeln, sleep, FRAME_MS, fgRgb, reset } from '../utils/ansi.js';
import {
  hexToRgb, lerpColor, sliceAnsi, splitStyles, visibleLen, walkText, type RGB,
} from '../utils/helpers.js';
import { createPainter } from '../utils/painter.js';
import {
  isAborted, isReduced,
  shouldSkip, shouldSkipColor,
  hideCursorSafe, showCursorSafe,
  registerCrashHandlers,
  resolveRgb, safeSteps, safeDuration,
  frameInterval, totalFrames,
  safeWriteAsync, safeWrite,
  fireFrame, fireDone,
  type AnimationHooks,
} from './internal.js';
import type {
  TypewriterOptions, FadeOptions, SlideOptions, PulseOptions,
  WaveOptions, GlitchOptions, RevealOptions, ShakeOptions, CountUpOptions,
} from './types.js';

interface CommonOptions extends AnimationHooks {
  newline?: boolean;
  signal?: AbortSignal;
  reducedMotion?: boolean;
}

/** Lines that can each be written alone, whatever colour runs across them. */
const linesOf = (text: string): string[] => splitStyles(text.split('\n'));

/** A character, and the escapes written before it. */
interface Unit { style: string; char: string }

/** A line a character at a time, never in the middle of one or of an escape. */
const unitsOf = (line: string): Unit[] => {
  const units: Unit[] = [];
  let style = '';
  walkText(line, (piece, isEscape) => {
    if (isEscape) {
      style += piece;
      return;
    }
    units.push({ style, char: piece });
    style = '';
  });
  if (style !== '') units.push({ style, char: '' });
  return units;
};

/** Show the text as it is, with nothing moving. */
const showStill = (text: string, opts: CommonOptions): void => {
  safeWrite(text);
  if (opts.newline ?? true) writeln();
  fireDone(opts, isAborted(opts.signal));
};

/** What {@link perform} needs to know of an effect. */
interface Performance {
  frames: number;
  /** Milliseconds between one and the next. */
  interval: number;
  frame: (index: number) => readonly string[];
  /** What is left at the end. Default the last frame. */
  settle?: readonly string[];
}

const perform = async (opts: CommonOptions, { frames, interval, frame, settle }: Performance): Promise<void> => {
  const { signal, newline = true } = opts;
  let pending = '';
  const painter = createPainter({ inline: true, out: (text) => { pending += text; } });
  const flush = async (): Promise<void> => {
    const text = pending;
    pending = '';
    if (text !== '') await safeWriteAsync(text);
  };

  registerCrashHandlers();
  hideCursorSafe();
  let aborted = false;
  try {
    for (let i = 0; i < frames; i++) {
      if (isAborted(signal)) {
        aborted = true;
        break;
      }
      painter.paint(frame(i));
      await flush();
      fireFrame(opts, i);
      await sleep(interval, { signal });
    }
    if (!aborted && settle !== undefined) {
      painter.finish(settle);
      await flush();
    }
  } finally {
    showCursorSafe();
    if (newline) writeln();
    fireDone(opts, aborted);
  }
};

const paintLines = (lines: readonly string[], { r, g, b }: RGB): string[] => (
  lines.map((line) => `${fgRgb(Math.round(r), Math.round(g), Math.round(b))}${line}${reset()}`)
);

/**
 * Print text one character at a time, like an old typewriter. Resolves
 * when the full text has been printed. Aborts cleanly via AbortSignal.
 *
 * @example basic
 * ```js
 * import { animate } from 'ansimax';
 *
 * await animate.typewriter('Hello, world!');
 * // Prints "Hello, world!" character by character at default speed
 * ```
 *
 * @example faster + colored
 * ```js
 * import { gradient } from 'ansimax';
 *
 * await animate.typewriter('Loading...', {
 *   speed: 30,     // ms per character
 *   colorFn: (t) => gradient(t, ['#ff79c6', '#bd93f9']),
 * });
 * ```
 *
 * @example abortable
 * ```js
 * const ctrl = new AbortController();
 * setTimeout(() => ctrl.abort(), 500);
 *
 * await animate.typewriter('Very long text...', { signal: ctrl.signal });
 * // Stops printing as soon as ctrl.abort() is called
 * ```
 *
 * @example respect accessibility (reduced motion)
 * ```js
 * await animate.typewriter('Hello!', { reducedMotion: true });
 * // Prints instantly — no character-by-character animation
 * ```
 */
export const typewriter = async (text: string, opts: TypewriterOptions = {}): Promise<void> => {
  const { speed = 50, newline = true, colorFn = null, signal, reducedMotion = false } = opts;
  const units = text.split('\n').flatMap((line, i) => (
    i === 0 ? unitsOf(line) : [{ style: '', char: '\n' }, ...unitsOf(line)]
  ));
  const drawn = ({ style, char }: Unit): string => (
    style + (colorFn && char.trim() !== '' ? colorFn(char) : char)
  );

  if (shouldSkip(signal, reducedMotion)) {
    showStill(units.map(drawn).join(''), opts);
    return;
  }

  registerCrashHandlers();
  hideCursorSafe();
  let aborted = false;
  let frame = 0;
  try {
    for (const unit of units) {
      if (isAborted(signal)) {
        aborted = true;
        break;
      }
      await safeWriteAsync(drawn(unit));
      fireFrame(opts, frame++);
      // Spaces use 30% of the letter delay for natural rhythm
      await sleep(unit.char === ' ' ? speed * 0.3 : speed, { signal });
    }
  } finally {
    showCursorSafe();
    if (newline) writeln();
    fireDone(opts, aborted);
  }
};

/** From black to a colour, or the other way. */
const fade = (text: string, opts: FadeOptions, out: boolean): Promise<void> => {
  const { duration = 800, steps = 16, color = { r: 255, g: 255, b: 255 } } = opts;
  const base = resolveRgb(color);
  const n = safeSteps(steps);
  const lines = linesOf(text);
  return perform(opts, {
    frames: n + 1,
    interval: frameInterval(safeDuration(duration), n),
    frame: (i) => {
      const t = (out ? n - i : i) / n;
      return paintLines(lines, { r: base.r * t, g: base.g * t, b: base.b * t });
    },
    // Black is not gone on a terminal that is not black.
    ...(out ? { settle: [''] } : {}),
  });
};

/**
 * Fade text in from invisible to full color over time.
 *
 * @example basic
 * ```js
 * await animate.fadeIn('Hello world!');  // default 800ms fade
 * ```
 *
 * @example slower with custom color
 * ```js
 * await animate.fadeIn('Welcome', {
 *   duration: 2000,
 *   color: '#bd93f9',
 *   steps: 30,
 * });
 * ```
 *
 * @example abortable + reduced-motion safe
 * ```js
 * await animate.fadeIn('Loaded', {
 *   signal: AbortSignal.timeout(1000),
 *   reducedMotion: prefersReducedMotion,
 * });
 * ```
 */
export const fadeIn = async (text: string, opts: FadeOptions = {}): Promise<void> => {
  if (shouldSkipColor(opts.signal, opts.reducedMotion)) showStill(text, opts);
  else await fade(text, opts, false);
};

/** Fade text out until there is nothing, and take it away. */
export const fadeOut = async (text: string, opts: FadeOptions = {}): Promise<void> => {
  if (shouldSkipColor(opts.signal, opts.reducedMotion)) showStill('', opts);
  else await fade(text, opts, true);
};

/** Text that comes in from one side. */
export const slide = async (text: string, opts: SlideOptions = {}): Promise<void> => {
  const { direction = 'left', duration = 400, signal, reducedMotion = false } = opts;
  if (!text || shouldSkip(signal, reducedMotion)) {
    showStill(text, opts);
    return;
  }
  const lines = linesOf(text).map((line) => ({ line, wide: visibleLen(line) }));
  const steps = Math.min(Math.max(1, ...lines.map(({ wide }) => wide)), 40);
  await perform(opts, {
    frames: steps + 1,
    interval: frameInterval(safeDuration(duration), steps),
    frame: (i) => lines.map(({ line, wide }) => {
      const seen = Math.round((i / steps) * wide);
      return direction === 'left' ? sliceAnsi(line, 0, seen) : sliceAnsi(line, wide - seen);
    }),
    settle: linesOf(text),
  });
};

/** Text that goes from one colour to another and back. */
export const pulse = async (text: string, opts: PulseOptions = {}): Promise<void> => {
  const {
    times = 3, interval = 300,
    color1 = { r: 255, g: 255, b: 255 },
    color2 = { r: 100, g: 100, b: 100 },
  } = opts;
  if (shouldSkipColor(opts.signal, opts.reducedMotion)) {
    showStill(text, opts);
    return;
  }
  const lines = linesOf(text);
  const both = [paintLines(lines, resolveRgb(color1)), paintLines(lines, resolveRgb(color2))] as const;
  await perform(opts, {
    frames: safeSteps(times) * 2,
    interval: Math.max(FRAME_MS, interval),
    frame: (i) => both[(i % 2) as 0 | 1],
    settle: both[0],
  });
};

/** Colours that run along the text. */
export const wave = async (text: string, opts: WaveOptions = {}): Promise<void> => {
  const {
    duration = 2000, steps = 30,
    colors = ['#ff0000', '#ff7f00', '#ffff00', '#00ff00', '#0000ff', '#8b00ff'],
  } = opts;
  const palette = (colors ?? []).map(hexToRgb);
  if (!text || palette.length === 0 || shouldSkipColor(opts.signal, opts.reducedMotion)) {
    showStill(text, opts);
    return;
  }
  if (palette.length === 1) {
    showStill(paintLines(linesOf(text), palette[0] as RGB).join('\n'), opts);
    return;
  }
  const lines = text.split('\n').map((line) => unitsOf(line).filter(({ char }) => char !== ''));
  const long = Math.max(1, ...lines.map((line) => line.length));
  const n = safeSteps(steps);
  await perform(opts, {
    frames: n,
    interval: frameInterval(safeDuration(duration), n),
    frame: (s) => lines.map((line) => `${line.map(({ char }, i) => {
      const phase = ((i + s) / long) * (palette.length - 1);
      const at = Math.floor(phase);
      const c = lerpColor(
        palette[at % palette.length] as RGB, palette[(at + 1) % palette.length] as RGB, phase - at,
      );
      return fgRgb(c.r, c.g, c.b) + char;
    }).join('')}${reset()}`),
  });
};

/** The text with some of its characters changed, as `change` says for each. */
const disturb = (lines: readonly Unit[][], change: (index: number, char: string) => string): string[] => {
  let index = 0;
  return lines.map((line) => line.map(({ style, char }) => (
    style + (char.trim() === '' ? char : change(index++, char))
  )).join(''));
};
const anyOf = (chars: string): string => chars[Math.floor(Math.random() * chars.length)] as string;

/** A bad signal, and then the text. */
export const glitch = async (text: string, opts: GlitchOptions = {}): Promise<void> => {
  const { duration = 800, intensity = 3, signal, reducedMotion = false } = opts;
  if (shouldSkip(signal, reducedMotion)) {
    showStill(text, opts);
    return;
  }
  const often = Math.max(0, Math.min(10, intensity)) / 10;
  const units = linesOf(text).map(unitsOf);
  await perform(opts, {
    frames: totalFrames(safeDuration(duration)),
    interval: FRAME_MS,
    frame: () => disturb(units, (_i, char) => (Math.random() < often ? anyOf('!@#$%^&*[]{}|<>/\\~`\xb1\xa7') : char)),
    settle: linesOf(text),
  });
};

/** Noise that settles into the text, from the start to the end. */
export const reveal = async (text: string, opts: RevealOptions = {}): Promise<void> => {
  const {
    duration = 1000,
    charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    signal, reducedMotion = false, steps,
  } = opts;
  if (!text || shouldSkip(signal, reducedMotion)) {
    showStill(text, opts);
    return;
  }
  const units = linesOf(text).map(unitsOf);
  const long = units.reduce((sum, line) => sum + line.length, 0);
  // Longer text gets more frames, so that each character is seen changing.
  const n = safeSteps(steps ?? Math.min(60, Math.max(10, long * 2)));
  await perform(opts, {
    frames: n,
    interval: frameInterval(safeDuration(duration), n),
    frame: (step) => {
      const solved = Math.round((step / n) * long);
      return disturb(units, (i, char) => (i < solved || charset === '' ? char : anyOf(charset)));
    },
    settle: linesOf(text),
  });
};

/**
 * Text that trembles from side to side: an error, or something to look at.
 *
 * @since 1.3.4
 */
export const shake = async (text: string, opts: ShakeOptions = {}): Promise<void> => {
  const { times = 5, intensity = 2, interval = 50, signal, reducedMotion = false } = opts;
  if (isReduced(reducedMotion) || isAborted(signal)) {
    showStill(text, opts);
    return;
  }
  const lines = linesOf(typeof text === 'string' ? text : '');
  const aside = lines.map((line) => ' '.repeat(safeSteps(intensity)) + line);
  await perform(opts, {
    frames: safeSteps(times) * 4,
    interval: Math.max(FRAME_MS, interval),
    // There is nowhere further left to go, so it rests, goes right, and rests.
    frame: (i) => (i % 4 === 1 ? aside : lines),
    settle: lines,
  });
};

/**
 * A number that goes from one value to another.
 *
 * @since 1.3.4
 */
export const countUp = async (from: number, to: number, opts: CountUpOptions = {}): Promise<void> => {
  const {
    duration = 1500, steps = 60, decimals = 0, format, easing, signal, reducedMotion = false,
  } = opts;
  const start = Number.isFinite(from) ? from : 0;
  const end = Number.isFinite(to) ? to : 0;
  const digits = Math.max(0, Math.min(20, Math.floor(decimals)));
  const ease = typeof easing === 'function' ? easing : (t: number): number => t;
  const say = (value: number): string => {
    const rounded = Number.parseFloat(value.toFixed(digits));
    try {
      return typeof format === 'function' ? format(rounded) : String(rounded);
    } catch {
      return String(rounded);
    }
  };
  if (isReduced(reducedMotion) || isAborted(signal)) {
    showStill(say(end), opts);
    return;
  }
  const n = safeSteps(steps);
  await perform(opts, {
    frames: n,
    interval: Math.max(FRAME_MS, Math.round(duration / n)),
    frame: (i) => linesOf(say(start + (end - start) * ease(i / n))),
    settle: linesOf(say(end)),
  });
};

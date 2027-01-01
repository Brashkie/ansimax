// ─────────────────────────────────────────────
//  GENERAL HELPERS
//
//  Production-grade terminal utilities:
//   - Unicode-aware width (CJK + emoji + grapheme clusters)
//   - ANSI-safe string ops (slice, wrap, truncate, pad)
//   - Multi-stop gradient interpolation
//   - Frame-rate helpers (debounce, throttle, requestTerminalFrame)
//   - Resize-aware termSize (reads live process.stdout)
//   - Memoization helper
// ─────────────────────────────────────────────

export interface RGB { r: number; g: number; b: number }

// ─────────────────────────────────────────────
//  v1.3.5 — Numeric helpers (advanced)
// ─────────────────────────────────────────────

/**
 * Type guard: true when `n` is a finite number (rejects NaN, ±Infinity,
 * non-numbers). Useful for input validation.
 *
 * @since 1.3.5
 */
export const isFiniteNumber = (n: unknown): n is number =>
  typeof n === 'number' && Number.isFinite(n);

/**
 * Coerce any value to a safe integer. Handles non-numbers, NaN, Infinity,
 * and floats. Consolidates the `Math.max(0, Math.floor(Number(x) || 0))`
 * pattern that appears across the codebase.
 *
 * @param value    - Any value (will be coerced via `Number()`).
 * @param fallback - Returned when `value` is non-finite. Default `0`.
 * @param min      - Lower bound (inclusive). Default `-Infinity`.
 * @param max      - Upper bound (inclusive). Default `Infinity`.
 *
 * @example
 * ```ts
 * safeInt('abc')                  // → 0
 * safeInt(3.7)                    // → 3
 * safeInt(-5, 0, 0, 100)          // → 0  (clamped to min)
 * safeInt(NaN, 50)                // → 50 (fallback)
 * safeInt(null, 1)                // → 1  (fallback — null is not a real number)
 * ```
 *
 * @since 1.3.5
 */
export const safeInt = (
  value: unknown,
  fallback = 0,
  min = -Infinity,
  max = Infinity,
): number => {
  // null, undefined, booleans, and empty strings should fall back —
  // `Number()` coerces them to 0/1 which would silently mask invalid input.
  const isRealNumeric = (typeof value === 'number')
    || (typeof value === 'string' && value.trim().length > 0
        && Number.isFinite(Number(value)));
  if (!isRealNumeric) {
    return Math.max(min, Math.min(max, Math.floor(fallback)));
  }
  const n = Number(value);
  if (!Number.isFinite(n)) return Math.max(min, Math.min(max, Math.floor(fallback)));
  return Math.max(min, Math.min(max, Math.floor(n)));
};

// ─────────────────────────────────────────────
//  Numeric helpers
// ─────────────────────────────────────────────
export const clamp = (n: number, min: number, max: number): number =>
  Math.min(Math.max(n, min), max);

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * Clamp + round a number to the 0–255 byte range. Exported as of v1.3.5.
 *
 * Non-finite input returns `0`. That guard matters because `NaN` is an
 * ordinary `number` and slips through a comparison clamp untouched — every
 * comparison against it is false — so without it a single bad channel would
 * come back out of this function as `NaN`.
 *
 * @since 1.3.5
 */
export const clampByte = (v: number): number =>
  Number.isFinite(v) ? clamp(Math.round(v), 0, 255) : 0;

/**
 * Clamp + coerce a number to the 0–100 percentage range. Returns `0` for
 * non-finite input. Consolidates duplicate `clampPercent` definitions
 * previously living in `components/index.ts` and `loaders/index.ts`.
 *
 * @example
 * ```ts
 * clampPercent(50)     // → 50
 * clampPercent(150)    // → 100
 * clampPercent(-5)     // → 0
 * clampPercent(NaN)    // → 0
 * clampPercent('abc')  // → 0
 * ```
 *
 * @since 1.3.7
 */
export const clampPercent = (p: unknown): number => {
  if (!isFiniteNumber(p)) return 0;
  return Math.max(0, Math.min(100, p));
};

/**
 * Coerce any value to an integer clamped between `[min, max]`. Returns
 * `fallback` (which is also clamped) when input is non-finite.
 *
 * More flexible than `safeInt` for the common pattern
 * `Math.max(min, Math.min(max, Math.floor(n)))` that appears 30+ times
 * across the codebase.
 *
 * @example
 * ```ts
 * clampInt(50, 0, 100)             // → 50
 * clampInt(150, 0, 100)            // → 100
 * clampInt(NaN, 0, 100, 25)        // → 25 (fallback)
 * clampInt('abc', 0, 100, 25)      // → 25 (fallback)
 * ```
 *
 * @since 1.3.7
 */
export const clampInt = (
  value: unknown,
  min: number,
  max: number,
  fallback = 0,
): number => {
  if (!isFiniteNumber(value)) {
    return Math.max(min, Math.min(max, Math.floor(fallback)));
  }
  return Math.max(min, Math.min(max, Math.floor(value)));
};

/**
 * Coerce any value to a string. Non-strings go through `String()`. `null`
 * and `undefined` become `''` (not `'null'`/`'undefined'`). Consolidates
 * the `typeof v === 'string' ? v : String(v ?? '')` pattern previously
 * duplicated across 5 modules (components, frames, loaders, trees, ansi).
 *
 * @example
 * ```ts
 * ensureString('hello')      // → 'hello'
 * ensureString(42)           // → '42'
 * ensureString(null)         // → ''
 * ensureString(undefined)    // → ''
 * ensureString({})           // → '[object Object]'
 * ```
 *
 * @since 1.4.2
 */
export const ensureString = (v: unknown): string =>
  typeof v === 'string' ? v : String(v ?? '');

/**
 * Coerce to a non-negative integer (≥ 0). Falls back to `fallback` for
 * non-finite input. Floors fractional values.
 *
 * Consolidates the `Math.max(0, Math.floor(n))` pattern previously
 * duplicated as a private `clampNonNeg` in components + trees.
 *
 * @example
 * ```ts
 * clampNonNeg(5.7)            // → 5
 * clampNonNeg(-3)             // → 0
 * clampNonNeg(NaN, 10)        // → 10
 * clampNonNeg('abc', 5)       // → 5
 * ```
 *
 * @since 1.4.2
 */
export const clampNonNeg = (n: unknown, fallback = 0): number => {
  if (!isFiniteNumber(n)) return Math.max(0, Math.floor(fallback));
  return Math.max(0, Math.floor(n));
};

/**
 * Coerce to a positive integer (≥ 1). Falls back to `fallback` for
 * non-finite input. Floors fractional values.
 *
 * Consolidates the `Math.max(1, Math.floor(n))` pattern previously
 * duplicated as private `clampPositive` / `clampPositiveInt` in
 * components + loaders.
 *
 * @example
 * ```ts
 * clampPositiveInt(5.7)       // → 5
 * clampPositiveInt(0)         // → 1 (clamped up)
 * clampPositiveInt(NaN, 10)   // → 10
 * ```
 *
 * @since 1.4.2
 */
export const clampPositiveInt = (n: unknown, fallback = 1): number => {
  if (!isFiniteNumber(n)) return Math.max(1, Math.floor(fallback));
  return Math.max(1, Math.floor(n));
};

// ─────────────────────────────────────────────
//  Hex / RGB
// ─────────────────────────────────────────────
const HEX_RE = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/** Returns true when a string is a valid 3- or 6-digit hex color. */
export const isHexColor = (hex: string): boolean =>
  typeof hex === 'string' && HEX_RE.test(hex.trim());

/**
 * Parses a hex color string to RGB. Throws on invalid input.
 * Use isHexColor() first if you need fail-soft behaviour.
 */
export const hexToRgb = (hex: string): RGB => {
  if (!isHexColor(hex)) {
    throw new Error(`Invalid hex color: "${hex}"`);
  }
  const clean = hex.trim().replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  const int = parseInt(full, 16);
  return { r: (int >> 16) & 0xff, g: (int >> 8) & 0xff, b: int & 0xff };
};

/** Converts R, G, B values to a hex string. Values are clamped to 0–255. */
export const rgbToHex = (r: number, g: number, b: number): string =>
  '#' + [clampByte(r), clampByte(g), clampByte(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('');

// ─────────────────────────────────────────────
//  v1.3.5 — HSL color space
//
//  HSL (Hue, Saturation, Lightness) is useful for color manipulation:
//  rotating hues, adjusting saturation, building palettes. Conversions
//  follow the standard formulae (https://www.w3.org/TR/css-color-3/).
// ─────────────────────────────────────────────

export interface HSL {
  /** Hue in degrees, 0–360 (wraps; 360 ≡ 0). */
  h: number;
  /** Saturation in [0, 1] (0 = grayscale, 1 = pure color). */
  s: number;
  /** Lightness in [0, 1] (0 = black, 0.5 = pure, 1 = white). */
  l: number;
}

/**
 * Convert RGB (0–255) to HSL.
 *
 * @example
 * rgbToHsl({ r: 255, g: 0, b: 0 })  // → { h: 0,   s: 1, l: 0.5 }
 * rgbToHsl({ r: 0, g: 255, b: 0 })  // → { h: 120, s: 1, l: 0.5 }
 *
 * @since 1.3.5
 */
export const rgbToHsl = (rgb: RGB): HSL => {
  const r = clamp(rgb.r, 0, 255) / 255;
  const g = clamp(rgb.g, 0, 255) / 255;
  const b = clamp(rgb.b, 0, 255) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;

  if (max === min) {
    return { h: 0, s: 0, l };   // achromatic
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

  let h: number;
  if (max === r) {
    h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  } else if (max === g) {
    h = ((b - r) / d + 2) * 60;
  } else {
    h = ((r - g) / d + 4) * 60;
  }

  return { h, s, l };
};

/**
 * Convert HSL to RGB (0–255). Hue wraps modulo 360.
 *
 * @example
 * hslToRgb({ h: 0,   s: 1, l: 0.5 })  // → { r: 255, g: 0,   b: 0   }
 * hslToRgb({ h: 240, s: 1, l: 0.5 })  // → { r: 0,   g: 0,   b: 255 }
 *
 * @since 1.3.5
 */
export const hslToRgb = (hsl: HSL): RGB => {
  // Normalize hue to [0, 360)
  const h = ((hsl.h % 360) + 360) % 360 / 360;
  const s = clamp(hsl.s, 0, 1);
  const l = clamp(hsl.l, 0, 1);

  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }

  const hue2rgb = (p: number, q: number, t: number): number => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;

  return {
    r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, h) * 255),
    b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  };
};

// ─────────────────────────────────────────────
//  v1.3.5 — Oklab color space (perceptually uniform)
//
//  Oklab is a modern perceptual color space — interpolating in Oklab
//  produces smoother, more natural-looking gradients than naive RGB.
//  Reference: https://bottosson.github.io/posts/oklab/
//
//  RGB ⇄ Oklab via linear sRGB intermediate. Values:
//    L ∈ [0, 1]  (perceptual lightness)
//    a ∈ ~[-0.4, 0.4]  (green ↔ red axis)
//    b ∈ ~[-0.4, 0.4]  (blue ↔ yellow axis)
// ─────────────────────────────────────────────

export interface Oklab {
  /** Perceptual lightness in [0, 1]. */
  L: number;
  /** Green↔Red axis, roughly [-0.4, 0.4]. */
  a: number;
  /** Blue↔Yellow axis, roughly [-0.4, 0.4]. */
  b: number;
}

/** sRGB byte → linear sRGB (gamma-decoded). */
/**
 * Gamma decode for the 256 byte values, built on first use.
 *
 * The transfer function's `Math.pow(x, 2.4)` is the expensive part of every
 * conversion into a linear or perceptual space, and the input is a byte — so
 * there are exactly 256 answers. Tabulating them is not an approximation: an
 * integer channel gets the identical double it would have computed. Measured
 * on `medianCutPalette` over 12,288 distinct colours, this took the Oklab
 * conversion from 5.8 ms to 1.3 ms.
 */
let SRGB_LINEAR: Float64Array | null = null;

const _srgbToLinearExact = (x: number): number =>
  (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));

const _srgbToLinear = (c: number): number => {
  // Non-integer or out-of-range input is rare but legal, and the table has
  // no entry for it, so it goes the long way round.
  if (c >= 0 && c <= 255 && (c | 0) === c) {
    if (!SRGB_LINEAR) {
      const table = new Float64Array(256);
      for (let i = 0; i < 256; i++) table[i] = _srgbToLinearExact(i / 255);
      SRGB_LINEAR = table;
    }
    return SRGB_LINEAR[c] as number;
  }
  return _srgbToLinearExact(c / 255);
};

/** Linear sRGB → sRGB byte (gamma-encoded). */
const _linearToSrgb = (c: number): number => {
  const x = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return clampByte(x * 255);
};

/**
 * Convert RGB (0–255) to Oklab. Perceptually uniform — interpolating in
 * this space produces smoother gradients than naive RGB.
 *
 * @since 1.3.5
 */
export const rgbToOklab = (rgb: RGB): Oklab => {
  rgbToOklabInto(rgb.r, rgb.g, rgb.b, _OKLAB_SCRATCH, 0);
  return {
    L: _OKLAB_SCRATCH[0] as number,
    a: _OKLAB_SCRATCH[1] as number,
    b: _OKLAB_SCRATCH[2] as number,
  };
};

/** Somewhere for {@link rgbToOklab} to put its three numbers before boxing them. */
const _OKLAB_SCRATCH = new Float64Array(3);

/**
 * The Oklab conversion itself, writing `L`, `a`, `b` into `out[at..at+2]`.
 *
 * Internal: {@link rgbToOklab} is the shape to use, and this is the one to
 * call from a loop over thousands of colours. Quantizing an image converts
 * every distinct colour exactly once, and the two objects per call that the
 * public shape allocates — the argument and the result — cost more than the
 * arithmetic does. Not re-exported from the package barrel.
 *
 * @internal
 * @since 1.10.1
 */
export const rgbToOklabInto = (
  red: number, green: number, blue: number, out: Float64Array, at: number,
): void => {
  const r = _srgbToLinear(red);
  const g = _srgbToLinear(green);
  const b = _srgbToLinear(blue);

  // Linear sRGB → LMS (long, medium, short cone responses)
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  // Non-linear compression
  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  // LMS → Oklab
  out[at] = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
  out[at + 1] = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
  out[at + 2] = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;
};

/**
 * Convert Oklab back to RGB (0–255). Out-of-gamut values are clamped.
 *
 * @since 1.3.5
 */
export const oklabToRgb = (oklab: Oklab): RGB => {
  const l_ = oklab.L + 0.3963377774 * oklab.a + 0.2158037573 * oklab.b;
  const m_ = oklab.L - 0.1055613458 * oklab.a - 0.0638541728 * oklab.b;
  const s_ = oklab.L - 0.0894841775 * oklab.a - 1.2914855480 * oklab.b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  // LMS → linear sRGB
  const r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const b = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

  return {
    r: _linearToSrgb(r),
    g: _linearToSrgb(g),
    b: _linearToSrgb(b),
  };
};

// ─────────────────────────────────────────────
//  Color interpolation (v1.3.5: multi-space)
// ─────────────────────────────────────────────

/** Color space to interpolate in. Default `'rgb'` for backward compatibility. */
export type ColorSpace = 'rgb' | 'hsl' | 'oklab';

/**
 * Linearly interpolate between two RGB colors. `t` is clamped to [0, 1].
 *
 * **v1.3.5+**: Accepts an optional 4th argument `space` to control which
 * color space the interpolation happens in. `'oklab'` produces the
 * smoothest, most perceptually uniform gradients but is ~3× slower than
 * naive RGB. `'hsl'` is useful for hue rotation.
 *
 * @param a     - Start color (RGB, 0–255).
 * @param b     - End color (RGB, 0–255).
 * @param t     - Mixing factor in [0, 1] (clamped).
 * @param space - Interpolation space. Default `'rgb'` (backward-compat).
 *
 * @example
 * ```ts
 * lerpColor(red, blue, 0.5);                   // naive RGB midpoint
 * lerpColor(red, blue, 0.5, 'oklab');          // perceptual midpoint
 * lerpColor(red, blue, 0.5, 'hsl');            // through purple via hue
 * ```
 */
export const lerpColor = (a: RGB, b: RGB, t: number, space: ColorSpace = 'rgb'): RGB => {
  const ct = clamp(t, 0, 1);

  if (space === 'oklab') {
    const la = rgbToOklab(a);
    const lb = rgbToOklab(b);
    return oklabToRgb({
      L: lerp(la.L, lb.L, ct),
      a: lerp(la.a, lb.a, ct),
      b: lerp(la.b, lb.b, ct),
    });
  }

  if (space === 'hsl') {
    const ha = rgbToHsl(a);
    const hb = rgbToHsl(b);
    // Hue interpolation along the SHORTER arc on the color wheel.
    // Standard practice — avoids weird detours when going 350° → 10°.
    let dh = hb.h - ha.h;
    if (dh > 180) dh -= 360;
    else if (dh < -180) dh += 360;
    const h = ha.h + dh * ct;
    return hslToRgb({
      h,
      s: lerp(ha.s, hb.s, ct),
      l: lerp(ha.l, hb.l, ct),
    });
  }

  // Default — naive RGB lerp (preserves pre-v1.3.5 behavior)
  return {
    r: Math.round(lerp(a.r, b.r, ct)),
    g: Math.round(lerp(a.g, b.g, ct)),
    b: Math.round(lerp(a.b, b.b, ct)),
  };
};

/**
 * Semantic alias for `lerpColor`. Reads more naturally for the "blend
 * two colors" use case, especially with a named color space.
 *
 * @example
 * ```ts
 * mixColors('#ff0000', '#0000ff', 0.5, 'oklab');
 * // Accepts hex strings OR RGB objects
 * ```
 *
 * @since 1.3.5
 */
export const mixColors = (
  a: RGB | string,
  b: RGB | string,
  t: number,
  space: ColorSpace = 'rgb',
): RGB => {
  const ra = typeof a === 'string' ? hexToRgb(a) : a;
  const rb = typeof b === 'string' ? hexToRgb(b) : b;
  return lerpColor(ra, rb, t, space);
};

/**
 * Quantize a color to N levels per channel. Useful for palette
 * reduction, posterization effects, or matching a constrained color
 * palette (e.g., 16-color terminals).
 *
 * Mathematically: maps each channel to the nearest of `levels` evenly
 * spaced values in [0, 255]. With `levels=2` you get pure on/off per
 * channel (8 colors total). With `levels=4` you get a 64-color palette.
 *
 * @param color  - Input RGB (0–255).
 * @param levels - Number of discrete levels per channel (≥2, default `4`).
 *
 * @example
 * ```ts
 * quantizeColor({ r: 100, g: 150, b: 200 }, 4);
 * // → snaps each channel to nearest of [0, 85, 170, 255]
 * ```
 *
 * @since 1.3.5
 */
export const quantizeColor = (color: RGB, levels = 4): RGB => {
  const safeLevels = Math.max(2, Math.floor(levels));
  const step = 255 / (safeLevels - 1);
  return {
    r: Math.round(clampByte(color.r) / step) * step | 0,
    g: Math.round(clampByte(color.g) / step) * step | 0,
    b: Math.round(clampByte(color.b) / step) * step | 0,
  };
};

/**
 * Multi-stop gradient interpolation. Given a list of color stops and t in [0, 1],
 * returns the interpolated RGB. Equivalent to a CSS `linear-gradient` sampler.
 *
 * Defensive: empty colors throws (no sensible default), single color returns
 * that color regardless of t, t outside [0,1] is clamped automatically.
 *
 * @example
 * gradientColor([red, yellow, green], 0.5) → yellow
 * gradientColor([red, blue], 0.0) → red
 * gradientColor([red, blue], -1)  → red (t clamped to 0)
 * gradientColor([red, blue], 99)  → blue (t clamped to 1)
 */
export const gradientColor = (colors: RGB[], t: number, space: ColorSpace = 'rgb'): RGB => {
  if (!Array.isArray(colors) || colors.length === 0) {
    throw new Error('gradientColor requires at least one color stop');
  }
  if (colors.length === 1) return colors[0] as RGB;
  // Defensive — NaN/non-finite t falls back to 0
  const safeT = isFiniteNumber(t) ? t : 0;
  const ct = clamp(safeT, 0, 1);
  const scaled = ct * (colors.length - 1);
  const lo = Math.floor(scaled);
  const hi = Math.min(lo + 1, colors.length - 1);
  return lerpColor(colors[lo] as RGB, colors[hi] as RGB, scaled - lo, space);
};

/**
 * **v1.7.0** — Sample a multi-stop gradient using a Catmull-Rom spline
 * instead of piecewise-linear interpolation. Where `gradientColor` produces
 * a visible "kink" (a discontinuous first derivative) at every stop, the
 * spline passes smoothly *through* each stop with C¹ continuity — the color
 * velocity has no sudden direction changes, so long multi-stop gradients look
 * noticeably smoother. Interpolates each RGB channel independently.
 *
 * With fewer than 3 stops there's nothing to curve, so it defers to the
 * linear `gradientColor`.
 *
 * @since 1.7.0
 */
export const gradientColorSpline = (colors: RGB[], t: number): RGB => {
  if (!Array.isArray(colors) || colors.length === 0) {
    throw new Error('gradientColorSpline requires at least one color stop');
  }
  if (colors.length < 3) return gradientColor(colors, t, 'rgb');

  const safeT = isFiniteNumber(t) ? t : 0;
  const ct = clamp(safeT, 0, 1);
  const n = colors.length;
  const scaled = ct * (n - 1);
  const i = Math.min(Math.floor(scaled), n - 2);
  const localT = scaled - i;

  // Catmull-Rom needs P0..P3 around the [P1,P2] segment; clamp at the ends
  // (duplicate the boundary stop) so the spline stays inside the palette.
  const at = (idx: number): RGB => colors[Math.max(0, Math.min(n - 1, idx))] as RGB;
  const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);

  const ch = (a: number, b: number, c: number, d: number): number => {
    // Catmull-Rom (tension 0.5), inlined to avoid a helpers↔math import cycle.
    const t2 = localT * localT;
    const t3 = t2 * localT;
    const v = 0.5 * (
      2 * b
      + (-a + c) * localT
      + (2 * a - 5 * b + 4 * c - d) * t2
      + (-a + 3 * b - 3 * c + d) * t3
    );
    // Clamp the spline output to a valid byte (Catmull-Rom can overshoot).
    return Math.max(0, Math.min(255, Math.round(v)));
  };
  return {
    r: ch(p0.r, p1.r, p2.r, p3.r),
    g: ch(p0.g, p1.g, p2.g, p3.g),
    b: ch(p0.b, p1.b, p2.b, p3.b),
  };
};

// Maps a 24-bit RGB value to the nearest xterm-256 palette index.
// Grayscale ramp: indices 232–255. Color cube: 16–231 (6×6×6).
export const rgbTo256 = (r: number, g: number, b: number): number => {
  const cr = clampByte(r), cg = clampByte(g), cb = clampByte(b);
  if (cr === cg && cg === cb) {
    if (cr < 8)   return 16;
    if (cr > 248) return 231;
    return Math.round((cr - 8) / 247 * 24) + 232;
  }
  return 16
    + 36 * Math.round(cr / 255 * 5)
    +  6 * Math.round(cg / 255 * 5)
    +      Math.round(cb / 255 * 5);
};

// ─────────────────────────────────────────────
//  v1.7.0 — Perceptual color quantization (Oklab ΔE)
//
//  Quantizing in RGB with Euclidean distance (L2) produces hue shifts and
//  contrast loss, because RGB distance ≠ perceived distance. Oklab is a
//  perceptually-uniform space: equal ΔE ≈ equal perceived difference. These
//  helpers pick the nearest palette color by ΔE_OK instead of RGB L2.
// ─────────────────────────────────────────────

/**
 * Perceptual color distance (ΔE) between two colors in Oklab space.
 * `√((L1-L2)² + (a1-a2)² + (b1-b2)²)`. Lower = more perceptually similar.
 * This is the metric a good quantizer minimizes, unlike raw RGB distance.
 *
 * @since 1.7.0
 */
export const oklabDistance = (c1: RGB, c2: RGB): number => {
  const o1 = rgbToOklab(c1);
  const o2 = rgbToOklab(c2);
  const dL = o1.L - o2.L;
  const da = o1.a - o2.a;
  const db = o1.b - o2.b;
  return Math.sqrt(dL * dL + da * da + db * db);
};

// Build the xterm-256 palette as RGB once (indices 16..255: 6×6×6 cube +
// grayscale ramp). Indices 0..15 (system colors) are terminal-defined and
// omitted from perceptual matching.
const CUBE_STEPS = [0, 95, 135, 175, 215, 255];
let _palette256: RGB[] | null = null;
let _paletteOklab: Oklab[] | null = null;

const buildPalette256 = (): void => {
  const pal: RGB[] = [];
  // 6×6×6 color cube (indices 16..231)
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        pal.push({
          r: CUBE_STEPS[r] as number,
          g: CUBE_STEPS[g] as number,
          b: CUBE_STEPS[b] as number,
        });
      }
    }
  }
  // Grayscale ramp (indices 232..255): 8, 18, ... 238
  for (let i = 0; i < 24; i++) {
    const v = 8 + i * 10;
    pal.push({ r: v, g: v, b: v });
  }
  _palette256 = pal;
  _paletteOklab = pal.map((c) => rgbToOklab(c));
};

/**
 * Map a 24-bit RGB color to the nearest xterm-256 palette index using
 * **perceptual** distance (Oklab ΔE) rather than the fast 6×6×6 cube rounding
 * of {@link rgbTo256}. Slower (searches the palette) but visibly better on
 * gradients and skin tones — less hue drift, better contrast. The returned
 * index is in `16..255` (the cube + grayscale ramp; system colors 0–15 are
 * terminal-defined and excluded).
 *
 * @since 1.7.0
 */
export const rgbTo256Perceptual = (r: number, g: number, b: number): number => {
  if (!_palette256 || !_paletteOklab) buildPalette256();
  const pal = _paletteOklab as Oklab[];
  const target = rgbToOklab({ r: clampByte(r), g: clampByte(g), b: clampByte(b) });
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < pal.length; i++) {
    const o = pal[i] as Oklab;
    const dL = target.L - o.L;
    const da = target.a - o.a;
    const db = target.b - o.b;
    const dist = dL * dL + da * da + db * db; // squared ΔE — monotonic, no sqrt
    if (dist < bestDist) { bestDist = dist; best = i; }
  }
  return best + 16; // palette array starts at xterm index 16
};

/**
 * Find the nearest color in a custom palette by perceptual (Oklab ΔE)
 * distance, returning its index. Useful for mapping an image to a fixed
 * set of ANSI/theme colors while preserving perceived hue and contrast.
 *
 * @since 1.7.0
 */
export const nearestPerceptual = (color: RGB, palette: RGB[]): number => {
  if (!Array.isArray(palette) || palette.length === 0) return -1;
  const target = rgbToOklab(color);
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const o = rgbToOklab(palette[i] as RGB);
    const dL = target.L - o.L;
    const da = target.a - o.a;
    const db = target.b - o.b;
    const dist = dL * dL + da * da + db * db;
    if (dist < bestDist) { bestDist = dist; best = i; }
  }
  return best;
};

/** A reusable colour→palette-index mapper. @since 1.10.0 */
export interface PaletteMapper {
  /** The nearest palette entry's index, or `-1` for an empty palette. */
  (color: RGB): number;
  /** How many entries the palette has. */
  readonly size: number;
  /** Drop the memo table (after mapping an unrelated image, say). */
  clear(): void;
}

/** Options for {@link createPaletteMapper}. @since 1.10.0 */
export interface PaletteMapperOptions {
  /** `'oklab'` (default) for perceptual distance, `'rgb'` for squared Euclidean. */
  metric?: 'oklab' | 'rgb';
  /**
   * Memoize by colour. Default `true` — an image repeats colours constantly,
   * so this is what makes mapping one linear in *distinct* colours.
   */
  cache?: boolean;
}

/**
 * Build a mapper that answers "which palette entry is this colour" without
 * re-deriving the palette every call.
 *
 * {@link nearestPerceptual} takes the palette as an argument, so it must
 * convert all of it to Oklab on *every* call — each conversion carrying three
 * cube roots. Mapping a 320x240 image onto 256 colours that way is 19.7
 * million cube roots and takes seconds. This precomputes the palette once and
 * memoizes by colour, which is the same answer in a fraction of the time.
 *
 * @example
 * ```js
 * import { createPaletteMapper, medianCutPalette } from 'ansimax';
 *
 * const palette = medianCutPalette(pixels, { maxColors: 64 });
 * const map = createPaletteMapper(palette);
 * const index = map({ r: 12, g: 200, b: 90 });   // → entry number
 * ```
 *
 * @since 1.10.0
 */
export const createPaletteMapper = (
  palette: readonly RGB[],
  opts: PaletteMapperOptions = {},
): PaletteMapper => {
  const entries = Array.isArray(palette) ? palette : [];
  const n = entries.length;
  const perceptual = opts.metric !== 'rgb';
  const useCache = opts.cache !== false;

  // Palette coordinates, converted once.
  const p0 = new Float64Array(n);
  const p1 = new Float64Array(n);
  const p2 = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const c = entries[i] as RGB;
    if (perceptual) {
      const o = rgbToOklab(c);
      p0[i] = o.L; p1[i] = o.a; p2[i] = o.b;
    } else {
      p0[i] = c.r; p1[i] = c.g; p2[i] = c.b;
    }
  }

  const cache = new Map<number, number>();

  const map = ((color: RGB): number => {
    if (n === 0) return -1;
    const r = clampByte(color?.r as number);
    const g = clampByte(color?.g as number);
    const b = clampByte(color?.b as number);
    const key = (r << 16) | (g << 8) | b;
    if (useCache) {
      const hit = cache.get(key);
      if (hit !== undefined) return hit;
    }

    let t0: number;
    let t1: number;
    let t2: number;
    if (perceptual) {
      // Tried and reverted in v1.10.2: routing this through `rgbToOklabInto`
      // with a scratch buffer, to drop the object for the argument and the
      // one for the result, measured between 0.91x and 1.24x across runs —
      // which is to say it measured nothing. V8 already escape-analyzes both
      // objects away here, so the scratch buffer bought only more code.
      const o = rgbToOklab({ r, g, b });
      t0 = o.L; t1 = o.a; t2 = o.b;
    } else {
      t0 = r; t1 = g; t2 = b;
    }

    // One pass over the palette. A bound on the first coordinate — sort the
    // entries by it, start at the nearest and stop when its square exceeds
    // the best distance so far — is exact and asymptotically better, and it
    // was measured and rejected in v1.11.2: the binary search and the
    // outward walk cost more than they save until about 192 entries, and a
    // Sixel palette tops out at 256. It lost 20-40% over the sizes anyone
    // actually uses. Do not re-plan it without a palette far larger than
    // this function is for.
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < n; i++) {
      const d0 = t0 - (p0[i] as number);
      const d1 = t1 - (p1[i] as number);
      const d2 = t2 - (p2[i] as number);
      const dist = d0 * d0 + d1 * d1 + d2 * d2;
      if (dist < bestDist) { bestDist = dist; best = i; }
    }
    if (useCache) cache.set(key, best);
    return best;
  }) as PaletteMapper;

  Object.defineProperty(map, 'size', { value: n, enumerable: true });
  map.clear = (): void => { cache.clear(); };
  return map;
};


// ─────────────────────────────────────────────
//  ANSI string utilities
// ─────────────────────────────────────────────

// Every escape there is, not only the ones this library writes: text comes from
// other programs too. There were two lists of them, this one and one in `ansi`,
// and they did not agree. This one did not know `4:3`, a curly underline, so
// text with one was measured six columns too wide.
const ANSI_SOURCE = [
  '\\x1b\\[[0-?]*[ -/]*[@-~]',                       // CSI: colours, moves, clears
  '\\x1b\\][^\\x07\\x1b]*(?:\\x07|\\x1b\\\\)',      // OSC: titles, links
  '\\x1b[PX^_][\\s\\S]*?\\x1b\\\\',                  // DCS, SOS, PM, APC: images
  '\\x1b[()][A-Za-z0-9]',                            // which characters are in use
  '\\x1b[@-Z\\\\^_=>78c]',                          // those of a single letter
].join('|');
export const ANSI_RE = new RegExp(ANSI_SOURCE, 'g');

// Sticky variant for safe forward-from-position parsing
const ANSI_RE_STICKY = new RegExp(ANSI_SOURCE, 'y');

/** The escape that starts at `at`, or `''` if none does. */
const escapeAt = (text: string, at: number): string => {
  ANSI_RE_STICKY.lastIndex = at;
  return ANSI_RE_STICKY.exec(text)?.[0] ?? '';
};

/**
 * Go through a text a piece at a time: an escape, or a character as it is seen,
 * with whatever joins it. Neither is ever cut in two.
 *
 * @since 1.15.2
 */
export const walkText = (text: string, visit: (piece: string, isEscape: boolean) => void): void => {
  const table = simpleTable();
  for (let i = 0; i < text.length;) {
    if (text.charCodeAt(i) === 0x1b) {
      const found = escapeAt(text, i);
      if (found !== '') {
        visit(found, true);
        i += found.length;
        continue;
      }
    }
    // One that stands alone, before another that does.
    const next = i + 1 < text.length ? text.charCodeAt(i + 1) : 0x20;
    if (table[text.charCodeAt(i)] !== 0 && (next === 0x1b || table[next] !== 0)) {
      visit(text[i++] as string, false);
      continue;
    }
    const end = plainAfter(text, i);
    for (const char of graphemes(text.slice(i, end))) visit(char, false);
    i = end;
  }
};

export const stripAnsi = (str: string): string => {
  if (typeof str !== 'string') return '';
  return str.replace(ANSI_RE, '');
};

// ─────────────────────────────────────────────
//  Unicode-aware width measurement
//
//  Real terminals do not give every codepoint a width of 1. CJK,
//  fullwidth Latin, hangul, kana, and most emoji take 2 cells.
//  Combining marks take 0.
//
//  This implementation uses a curated set of ranges for "wide"
//  chars plus an emoji presentation regex. It's not as exhaustive
//  as `wcwidth` but covers >99% of real-world terminal content.
// ─────────────────────────────────────────────

// Two columns: East Asian Width W or F, which since Unicode 9 includes exactly
// the emoji that are drawn as emoji without being asked (`Emoji_Presentation`).
//
// The distinction is the whole point. `✓ ✔ ✗ ★ ⚠ ❯ ❤` sit in the same blocks as
// `✨ ⚡ ☕` and are *text*: terminals draw them in one column. Until v1.14.0
// both blocks counted as two wholesale, so a table cell holding a `✓` came out
// one column short. Checked code point by code point against a terminal.
const WIDE_RE = /^[\p{Emoji_Presentation}\u1100-\u115F\u2329\u232A\u2630-\u2637\u268A-\u268F\u2E80-\u3029\u302E-\u303E\u3041-\u3247\u3250-\uA4CF\uA960-\uA97C\uAC00-\uD7A3\uF900-\uFAFF\uFE10-\uFE19\uFE30-\uFE6F\uFF01-\uFF60\uFFE0-\uFFE6\u{16FE0}-\u{16FF1}\u{17000}-\u{18CFF}\u{18D00}-\u{18D1E}\u{1AFF0}-\u{1B2FB}\u{1D300}-\u{1D356}\u{1D360}-\u{1D376}\u{1F200}-\u{1F265}\u{20000}-\u{3FFFD}]/u;

// Emoji and pictographic symbols, for `isEmoji`. Not a width: see above.
const EMOJI_RE = /^[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{1F300}-\u{1F9FF}]/u;

// Combining marks + zero-width format characters (all render at width 0).
//
// eslint no-misleading-character-class is a FALSE POSITIVE here: the rule
// warns when a character class contains combining marks that could merge
// with a base character. But matching combining marks is precisely the
// INTENT — we detect them to assign width 0 in visibleLen(). The ranges
// are deliberate and exhaustively tested against Unicode data.
//
// We keep explicit ranges (not \p{Mn}\p{Cf}) because the property escapes
// exclude a handful of unassigned code points inside \u2060-\u206F that the
// original ranges include; preserving byte-exact behavior matters more than
// satisfying the linter's heuristic.
//
// This class matches ONLY combining marks and zero-width controls, which is
// exactly the intent: each must contribute 0 columns on its own. There is no
// base character in the set for them to be wrongly combined with.
// biome-ignore lint/suspicious/noMisleadingCharacterClass: only combining marks, by design
const COMBINING_RE = /^[\u0300-\u036F\u0483-\u0489\u0591-\u05BD\u05BF\u05C1-\u05C2\u05C4-\u05C5\u05C7\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7-\u06E8\u06EA-\u06ED\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFE00-\uFE0F\uFEFF\u1160-\u11FF\p{Mn}\p{Me}]/u;

// Variation selectors and zero-width joiner
const ZWJ = '\u200D';
const VS16 = '\uFE0F';

/**
 * Width of a single character (or grapheme) in terminal cells.
 *  - 0 for combining marks, ZWJ, VS, BOM
 *  - 2 for wide CJK / emoji presentation
 *  - 1 for everything else
 */
/**
 * Whether every character of `text` is printable ASCII (`0x20`–`0x7e`).
 *
 * The question behind this one is "can I treat an index as a column": in
 * plain ASCII no glyph is two cells wide and none is zero, so a string's
 * character indices and its terminal columns are the same numbers and the
 * whole of Unicode width measurement can be skipped. Control bytes are
 * excluded deliberately — an embedded escape sequence occupies no columns at
 * all, and a caller who put one in a row is exactly the case that must take
 * the slow, measured path.
 *
 * One pass over a string V8 stores as one byte per character, against the
 * array allocations and per-character classification the measured path needs.
 *
 * @since 1.10.4
 */
export const isAsciiText = (text: string): boolean => {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x20 || code > 0x7e) return false;
  }
  return true;
};

export const charWidth = (char: string): number => {
  if (!char) return 0;
  // v1.9.4 fast path: every code point below U+0300 is plain width-1. The
  // lowest code point any table below can match is U+0300 (COMBINING_RE), and
  // ZWJ (U+200D) / VS16 (U+FE0F) are both above it, so this skips four regex
  // tests for ASCII and Latin-1 — the overwhelming majority of real text.
  // Width is unchanged; only the work to reach it is.
  const cp = char.codePointAt(0) as number;
  // A trailing VS16 asks for the emoji form of a symbol that is text by
  // default: `⚠` is one column, `⚠️` is two.
  if (char.length > 1 && char.includes(VS16, 1)) return 2;
  if (cp < 0x300) return 1;
  if (cp > 0xffff) return classWidth(char);
  // Remembered per code point: a table is a load, and the classes are two
  // regular expressions over a few hundred ranges.
  const known = WIDTHS[cp] as number;
  if (known !== 0) return known - 1;
  const width = classWidth(char);
  WIDTHS[cp] = width + 1;
  return width;
};

const WIDTHS = new Uint8Array(0x10000);

const classWidth = (char: string): number => (
  COMBINING_RE.test(char) ? 0 : WIDE_RE.test(char) ? 2 : 1
);

/**
 * Try to use Intl.Segmenter for grapheme clusters when available
 * (Node 16+). Falls back to codepoint iteration for older runtimes.
 */
// Intl.Segmenter exists at runtime in Node 16+ but isn't always in TS lib —
// use a feature-detected `any` cast for portability.
interface SegmenterLike {
  segment(input: string): Iterable<{ segment: string }>;
}
const _segmenter: SegmenterLike | null = (() => {
  /* istanbul ignore next — defensive: Intl.Segmenter not available */
  try {
    const I = Intl as unknown as { Segmenter?: new (locale?: string, opts?: { granularity: string }) => SegmenterLike };
    if (typeof I.Segmenter === 'function') {
      return new I.Segmenter(undefined, { granularity: 'grapheme' });
    }
  }
  catch { /* not supported — fall back below */ }
  /* istanbul ignore next — Intl.Segmenter always exists in Node 18+ */
  return null;
})();

/**
 * Iterate grapheme clusters in a string. A grapheme is a user-perceived
 * character — e.g. '👨‍👩‍👧‍👦' is one grapheme even though it's 7 codepoints.
 *
 * Uses Intl.Segmenter when available, otherwise falls back to Unicode
 * codepoint iteration via [...str].
 */
export const graphemes = function* (str: string): Generator<string, void, unknown> {
  if (_segmenter) {
    for (const seg of _segmenter.segment(str)) yield seg.segment;
    return;
  }
  /* istanbul ignore next — defensive: fallback only fires when Intl.Segmenter unavailable */
  // Fallback: iterate codepoints (won't merge ZWJ sequences perfectly,
  // but gives correct surrogate-pair handling for most text)
  for (const ch of str) yield ch;
};

/**
 * Visible terminal width of a string.
 *
 * Strips ANSI escapes first, then sums grapheme cluster widths using
 * the Unicode-aware `charWidth()`. This is the function every layout
 * helper (padding, centering, table columns) should use.
 */
// v1.9.4 — width of a printable-ASCII string, or -1 when it isn't one.
//
// Every code point in U+0020–U+007E is exactly one cell wide and is its own
// grapheme, so such a string's visible width is simply its length. Proving
// that with a charCode scan costs a fraction of what ICU grapheme
// segmentation does, and it is the overwhelmingly common case.
//
// v1.9.5 tried replacing the stripAnsi-then-rescan pair below with a single
// pass that skipped escapes in place via ANSI_RE_STICKY, on the theory that
// avoiding the allocated copy would win. It measured 0.7x — SLOWER. A coloured
// 1 KB line holds ~500 escape sequences, so that pass costs ~500 regex exec
// calls from JS, while `str.replace(ANSI_RE, '')` does the whole thing in one
// native call. Keeping the two-step version; don't retry this without a
// fundamentally cheaper scanner (e.g. charCode-only escape skipping with no
// regex at all).
/**
 * Code-unit ranges where one unit is reliably one grapheme of width one.
 *
 * The v1.9.4 fast path stopped at printable ASCII, and the cost of that
 * showed up in v1.12.0's layout profile: **62.7%** of laying out a frame was
 * `Intl.Segmenter`, because one `─` in a footer takes the whole row off the
 * fast path. Box drawing, block elements, Braille, arrows and accented
 * Latin are what a TUI is MADE of — borders, rules, charts, spinners — so
 * stopping at `~` meant the common case never used the shortcut.
 *
 * A range may be listed only if every code point in it is width one, is not
 * a combining mark, and cannot join its neighbours into a cluster. That is
 * not a judgement: `.verify/fast-path-exact.mjs` walks all 63,488 code
 * points these ranges cover and checks each against `Intl.Segmenter` and
 * `charWidth`, so a range that is wrong by one fails loudly rather than
 * quietly mismeasuring a frame.
 *
 * Deliberately absent: U+0300–U+036F and the other combining blocks (they
 * merge backwards), U+1100–U+11FF Hangul jamo and the Indic blocks (they
 * compose), the emoji scattered through the symbol blocks — `⌚ ⏩ ⭐ ✨` — which
 * is why those blocks are listed in pieces, and everything astral or wide.
 */
const SIMPLE_RANGES: readonly (readonly [number, number])[] = [
  [0x0020, 0x007e],   // printable ASCII
  [0x00a0, 0x00ac],   // Latin-1 punctuation and symbols (U+00AD is a soft hyphen: format)
  [0x00ae, 0x02ff],   // Latin-1 letters, Latin Extended A/B, IPA, spacing modifiers
  [0x0370, 0x0482],   // Greek and the start of Cyrillic
  [0x048a, 0x058f],   // Cyrillic after its combining block, Armenian
  [0x1e00, 0x200a],   // Latin Extended Additional, Greek Extended, fixed-width spaces
  [0x2010, 0x2027],   // dashes, quotes, bullets, the ellipsis
  [0x2030, 0x205e],   // per mille through fraction slash
  [0x2070, 0x209f],   // superscripts and subscripts
  [0x20a0, 0x20bf],   // currency
  [0x2100, 0x2319],   // letterlike, arrows, maths — up to the watch emoji
  [0x231c, 0x2328],   // technical, around the wide angle brackets
  [0x232b, 0x23e8],
  [0x23ed, 0x23ef],
  [0x23f1, 0x23f2],
  [0x23f4, 0x25fc],   // the rest of technical, box drawing, blocks, shapes
  [0x25ff, 0x25ff],
  [0x270c, 0x2727],   // check marks, crosses, stars — the ones that are text
  [0x2729, 0x274b],
  [0x2758, 0x2794],   // heavy arrows, `❯`, `❤`
  [0x2798, 0x27af],
  [0x2800, 0x28ff],   // Braille, which every chart in this library draws with
  [0x2900, 0x2b1a],   // supplemental arrows and mathematical operators
  [0x2b1d, 0x2b4f],
  [0x2b51, 0x2b54],
  [0x2b56, 0x2bff],
  [0xe000, 0xf8ff],   // private use: Powerline and icon fonts
];

// NOT claimed, on purpose: U+E000–U+F8FF, the private use area. Every code
// point in it segments and measures as width one, so the checker offers it —
// but a terminal with a Nerd Font patched in renders many of those glyphs
// two columns wide, and no property of the code point says so. Trusting the
// checker here would measure right in Node and wrong on screen.

/**
 * The same promise at two columns: one unit, one grapheme, width two, joining
 * nothing. A line of Japanese or Chinese is made of these and cost 25 µs to
 * measure while they went through the segmenter (v1.14.1).
 *
 * Hangul syllables qualify because what could extend one, a trailing jamo, is
 * itself in no range here and sends the string down the exact path.
 */
const WIDE_RANGES: readonly (readonly [number, number])[] = [
  [0x3001, 0x3029],   // CJK punctuation and brackets
  [0x3041, 0x3096],   // hiragana, up to its combining voice marks
  [0x309b, 0x30ff],   // the rest of hiragana, katakana
  [0x3105, 0x312f],   // bopomofo
  [0x3400, 0x9fff],   // ideographs
  [0xac00, 0xd7a3],   // Hangul syllables
  [0xff01, 0xff60],   // fullwidth forms
];

/** Lazily built on first use, because filling it costs 64 KB of writes. */
let SIMPLE_TABLE: Uint8Array | null = null;

/**
 * Where the next plain ASCII character or escape after `from` is.
 *
 * Either always starts a new glyph, so what comes before can be segmented by
 * itself instead of along with the rest of the text.
 */
export const plainAfter = (text: string, from: number): number => {
  let at = from + 1;
  while (at < text.length) {
    const c = text.charCodeAt(at);
    if (c === 0x1b || (c >= 0x20 && c < 0x7f)) break;
    at++;
  }
  return at;
};

/** Per code unit: 1 or 2 columns when it always stands alone, else 0. */
const simpleTable = (): Uint8Array => {
  if (SIMPLE_TABLE !== null) return SIMPLE_TABLE;
  const table = new Uint8Array(0x10000);
  for (const [lo, hi] of SIMPLE_RANGES) table.fill(1, lo, hi + 1);
  for (const [lo, hi] of WIDE_RANGES) table.fill(2, lo, hi + 1);
  SIMPLE_TABLE = table;
  return table;
};

// Per code point from U+1F000: 1 for an emoji that is a grapheme by itself.
let EMOJI_TABLE: Uint8Array | null = null;
const EMOJI_FROM = 0x1f000;
const EMOJI_TO = 0x1fb00;

/**
 * Whether the pair at `at` is an emoji that nothing around it joins.
 *
 * Skin tones and flag letters are left out, since they exist to join, and what
 * follows has to be something that stands alone: a joiner, a selector or a
 * tone after it makes one glyph of both.
 */
const loneEmoji = (s: string, at: number, table: Uint8Array): boolean => {
  const cp = s.codePointAt(at) as number;
  if (cp < EMOJI_FROM || cp >= EMOJI_TO) return false;
  if (EMOJI_TABLE === null) {
    EMOJI_TABLE = new Uint8Array(EMOJI_TO - EMOJI_FROM);
    for (let c = EMOJI_FROM; c < EMOJI_TO; c++) {
      const joins = (c >= 0x1f1e6 && c <= 0x1f1ff) || (c >= 0x1f3fb && c <= 0x1f3ff);
      if (!joins && /^\p{Emoji_Presentation}$/u.test(String.fromCodePoint(c))) EMOJI_TABLE[c - EMOJI_FROM] = 1;
    }
  }
  if (EMOJI_TABLE[cp - EMOJI_FROM] === 0) return false;
  if (at + 2 >= s.length) return true;
  const next = s.charCodeAt(at + 2);
  if (table[next] !== 0) return true;
  const after = s.codePointAt(at + 2) as number;
  return after >= EMOJI_FROM && after < EMOJI_TO && EMOJI_TABLE[after - EMOJI_FROM] === 1;
};

/**
 * The width of a string made only of simple characters, or `-1`.
 *
 * ASCII is answered without touching the table at all, so the case that was
 * already fast does not get slower to make another case fast.
 */
const simpleWidth = (s: string, escapes: boolean): number => {
  // First pass: exactly the ASCII loop this replaced, so the case that was
  // already fast does not pay a single extra instruction to make another
  // case fast. Measured: folding the two passes into one with a lazy table
  // lookup inside cost 9% on pure ASCII.
  let i = 0;
  for (; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (code < 0x20 || code > 0x7e) break;
  }
  if (i === s.length) return s.length;

  const table = simpleTable();
  let extra = 0;       // columns beyond one per code unit
  for (; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (code >= 0x20 && code <= 0x7e) continue;
    // `charCodeAt` never returns above 0xFFFF, so the table always covers it.
    const columns = table[code] as number;
    if (columns === 1) continue;
    if (columns === 2) extra++;
    else if (escapes && code === 0x1b && s.charCodeAt(i + 1) === 0x5b) {
      // `ESC [ parameters letter`, which is every colour there is. Stepping
      // over it here saves writing the text out again without it. What it
      // separates stands alone on both sides, so nothing joins across it.
      let end = i + 2;
      let c = s.charCodeAt(end);
      while ((c >= 0x30 && c <= 0x39) || c === 0x3b || c === 0x3f) c = s.charCodeAt(++end);
      if (!((c >= 0x61 && c <= 0x7a) || (c >= 0x41 && c <= 0x5a))) return -1;
      extra -= end + 1 - i;
      i = end;
    } else if (loneEmoji(s, i, table)) i++;   // two units, two columns: even
    else return -1;
  }
  return s.length + extra;
};

export const visibleLen = (str: string): number => {
  if (typeof str !== 'string' || !str) return 0;

  // v1.9.4 fast path — printable-ASCII strings.
  //
  // `Intl.Segmenter` dominates this function: measuring an 11-character word
  // costs ~8.2 µs, of which ~7.8 µs is the ICU grapheme segmentation and only
  // ~0.6 µs is the actual width lookup. But a string made purely of printable
  // ASCII (U+0020–U+007E) has no ANSI escapes to strip, one grapheme per code
  // unit, and width 1 for every one of them — so its visible width is exactly
  // `str.length`. Scanning char codes to prove that is far cheaper than
  // segmenting, and this is the common case for virtually all real text.
  //
  // Anything else (control chars, any code point above U+007E) falls through
  // to the exact path below, so the result is always identical.
  const fast = simpleWidth(str, true);
  if (fast >= 0) return fast;

  const clean = stripAnsi(str);
  // Coloured text is the common case in this library — a table cell or panel
  // title is usually ASCII wrapped in escapes. Once the escapes are gone the
  // same shortcut applies, so check again rather than segmenting.
  // What is left of a broken one is text by now, and is not looked at again.
  const fastClean = simpleWidth(clean, false);
  if (fastClean >= 0) return fastClean;

  let width = 0;
  for (const g of graphemes(clean)) {
    // For multi-codepoint graphemes, take the first codepoint's width —
    // a single emoji cluster (e.g. family) renders as one wide cell.
    width += charWidth(g);
  }
  return width;
};

// ─────────────────────────────────────────────
//  v1.6.5 — public Unicode width detection (Phase 8)
//
//  These expose the width machinery that `charWidth`/`visibleLen` already
//  use internally, plus per-character classifiers. Same tables — nothing
//  is duplicated; this is the public "width detection" surface.
// ─────────────────────────────────────────────




/**
 * Public alias for the ANSI-aware, grapheme-aware display width of a string
 * (the number of terminal cells it occupies). Wide CJK and emoji count as 2,
 * combining marks and zero-width joiners as 0. ANSI escapes are ignored.
 *
 * @since 1.6.5
 */
export const stringWidth = (str: string): number => visibleLen(str);

/**
 * True when the first character of `char` is East-Asian fullwidth / wide
 * (CJK ideographs, Hangul, fullwidth forms) — i.e. occupies 2 cells.
 *
 * @since 1.6.5
 */
export const isFullWidth = (char: string): boolean => {
  if (!char) return false;
  const c = [...char][0] ?? '';
  return charWidth(c) === 2;
};

/**
 * True when the first character of `char` is a zero-width combining mark,
 * joiner, or variation selector (occupies 0 cells).
 *
 * @since 1.6.5
 */
export const isCombining = (char: string): boolean => {
  if (!char) return false;
  const c = [...char][0] ?? '';
  return c === ZWJ || c === VS16 || COMBINING_RE.test(c);
};

/**
 * True when the first character of `char` is an emoji or a pictographic symbol.
 *
 * This says what it is, not how wide it is: `⚠` is one column and `⚡` is two.
 * For the width, ask {@link stringWidth}.
 *
 * @since 1.6.5
 */
export const isEmoji = (char: string): boolean => {
  if (!char) return false;
  const c = [...char][0] ?? '';
  return EMOJI_RE.test(c);
};

// ─────────────────────────────────────────────
//  ANSI-safe slicing
//
//  sliceAnsi(str, start, end) returns the substring spanning visible
//  positions [start, end) while preserving every ANSI sequence that
//  was active at any point inside the slice. Output ends with a reset.
// ─────────────────────────────────────────────

export const sliceAnsi = (str: string, start: number, end?: number): string => {
  if (!str) return '';
  const sStart = Math.max(0, start);
  const sEnd = end === undefined ? Number.POSITIVE_INFINITY : Math.max(sStart, end);
  const table = simpleTable();
  const n = str.length;

  let out = '';
  let visible = 0;
  let i = 0;
  let hasAnsi = false;

  // Once through, taking a character at a time where it can be taken alone and
  // asking the segmenter only about the stretches where it cannot. It used to
  // re-segment the whole remainder for every character, which made cutting a
  // long line quadratic (v1.14.1).
  scan: while (i < n) {
    const code = str.charCodeAt(i);
    if (code === 0x1b) {
      const found = escapeAt(str, i);
      if (found !== '') {
        // Always preserve ANSI codes — they may have started before the slice
        // but still need to be applied to chars within it
        out += found;
        hasAnsi = true;
        i += found.length;
        continue;
      }
    }
    if (visible >= sEnd) break;

    const width = table[code] as number;
    const next = i + 1 < n ? str.charCodeAt(i + 1) : 0x20;
    if (width !== 0 && (next === 0x1b || table[next] !== 0)) {
      if (visible + width > sEnd) break;
      if (visible + width > sStart) out += str[i];
      visible += width;
      i++;
      continue;
    }

    for (const g of graphemes(str.slice(i, plainAfter(str, i)))) {
      if (visible >= sEnd) break scan;
      const w = charWidth(g);
      // A wide glyph that would cross the end is left out, not let through: the
      // caller asked for these columns and no others.
      if (visible + w > sEnd) break scan;
      if (visible + w > sStart) out += g;
      visible += w;
      i += g.length;
    }
  }
  if (i >= n && visible <= sStart) return '';

  // Add a closing reset if we emitted any ANSI code
  if (hasAnsi) out += '\x1b[0m';
  return out;
};

/**
 * Truncates a string with ANSI escapes to a max visible width.
 * Preserves color codes that started before the cut and emits a final reset.
 * Now Unicode-aware (handles CJK, emoji, graphemes correctly).
 */
export const truncateAnsi = (str: string, width: number, ellipsis = '…'): string => {
  const total = visibleLen(str);
  if (total <= width) return str;
  const ellipsisLen = visibleLen(ellipsis);
  const target = Math.max(0, width - ellipsisLen);
  const head = sliceAnsi(str, 0, target);
  // The reset closes a colour run the cut may have left open — so it is
  // needed only when the cut text HAS one. Appending it unconditionally put
  // four bytes on every truncated plain-text cell, which a table pays once
  // per cell per frame.
  const needsReset = head.includes('\x1b');
  return head + ellipsis + (needsReset ? '\x1b[0m' : '');
};

// ─────────────────────────────────────────────
//  Padding & alignment — Unicode-aware
// ─────────────────────────────────────────────
export const padEnd = (str: string, width: number, ch = ' '): string => {
  const pad = width - visibleLen(str);
  return pad > 0 ? str + ch.repeat(pad) : str;
};

export const padStart = (str: string, width: number, ch = ' '): string => {
  const pad = width - visibleLen(str);
  return pad > 0 ? ch.repeat(pad) + str : str;
};

export const center = (str: string, width: number, ch = ' '): string => {
  const pad = width - visibleLen(str);
  if (pad <= 0) return str;
  const l = Math.floor(pad / 2);
  const r = pad - l;
  return ch.repeat(l) + str + ch.repeat(r);
};

/** Repeats a string until its visible length reaches the target width. */
export const repeatVisible = (str: string, width: number): string => {
  if (!str || width <= 0) return '';
  const unit = visibleLen(str);
  if (unit === 0) return '';
  const times = Math.ceil(width / unit);
  return truncateAnsi(str.repeat(times), width, '');
};

// ─────────────────────────────────────────────
//  Terminal info — resize-aware
// ─────────────────────────────────────────────

/**
 * Current terminal size. Reads from process.stdout each call so callers
 * always get up-to-date dimensions after a resize.
 *
 * Falls back to 80×24 (classic VT100 default) if stdout doesn't expose
 * dimensions. Negative or non-number values are also handled.
 */
export const termSize = (): { cols: number; rows: number } => {
  const cols = process.stdout?.columns;
  const rows = process.stdout?.rows;
  return {
    cols: typeof cols === 'number' && cols > 0 ? cols : 80,
    rows: typeof rows === 'number' && rows > 0 ? rows : 24,
  };
};

export type ResizeListener = (size: { cols: number; rows: number }) => void;

export interface OnResizeOptions {
  /**
   * Throttle interval in ms. Coalesces rapid resize events (which can
   * fire dozens per second during active drag-resize). Default: 50ms.
   * Pass 0 to disable throttling.
   */
  throttle?: number;
}

/**
 * Subscribe to terminal resize events. Returns a function that unsubscribes.
 * Useful for dashboards and live UIs that need responsive re-layout.
 *
 * By default coalesces rapid resize events at ~20fps (50ms throttle) to
 * avoid flooding the redraw path.
 *
 * @example
 * const off = onResize(({ cols, rows }) => redraw(cols, rows));
 * // Later: off();
 */
export const onResize = (
  listener: ResizeListener,
  opts: OnResizeOptions = {},
): (() => void) => {
  const stdoutWithOn = process.stdout as unknown as {
    on?: (event: string, listener: () => void) => void;
  };
  if (!process.stdout || typeof stdoutWithOn.on !== 'function') {
    return () => { /* no-op for non-TTY environments */ };
  }

  const safeCall = (): void => {
    try { listener(termSize()); }
    catch { /* user errors don't propagate */ }
  };

  const throttleMs = opts.throttle ?? 50;
  const handler = throttleMs > 0
    ? throttle(safeCall as (...args: never[]) => void, throttleMs)
    : safeCall;

  /* istanbul ignore next — defensive: resize listener registration failed */
  try { stdoutWithOn.on('resize', handler); }
  catch { return () => { /* registration failed */ }; }

  return () => {
    try {
      const stdoutWithRemove = process.stdout as unknown as {
        removeListener?: (event: string, listener: () => void) => void;
        off?: (event: string, listener: () => void) => void;
      };
      /* istanbul ignore else — modern Node always has .off(); removeListener is legacy */
      if (typeof stdoutWithRemove.off === 'function') {
        stdoutWithRemove.off('resize', handler);
      } else if (typeof stdoutWithRemove.removeListener === 'function') {
        stdoutWithRemove.removeListener('resize', handler);
      }
      // Also cancel any pending throttled call
      if ('cancel' in handler && typeof (handler as { cancel?: () => void }).cancel === 'function') {
        (handler as { cancel: () => void }).cancel();
      }
    } catch { /* ignore */ }
  };
};

// ─────────────────────────────────────────────
//  Word wrap — ANSI-aware via wrapAnsi
// ─────────────────────────────────────────────

/**
 * ANSI-aware word wrap. Tokens are split by whitespace, but ANSI escape
 * sequences within tokens are preserved verbatim. Visible width is
 * computed Unicode-correctly. Tokens longer than `width` are soft-broken
 * into chunks that respect ANSI boundaries.
 *
 * With `{ hyphenate: true }` (v1.7.7), an over-long word is broken with a
 * trailing `-` on every chunk but the last, so each piece still fits `width`
 * (the hyphen counts toward the width). Requires `width ≥ 2`; at `width < 2`
 * hyphenation is skipped (there is no room for a hyphen) and the default hard
 * split is used. The default (`hyphenate` off) is unchanged.
 */
export const wrapAnsi = (
  text: string,
  width: number,
  opts: { hyphenate?: boolean } = {},
): string[] => {
  if (width <= 0) return [text];
  if (!text) return [];

  // Normalize line breaks to single \n (treat \r\n and \r as breaks)
  const normalizedLines = text.replace(/\r\n?/g, '\n').split('\n');

  const result: string[] = [];

  for (const paragraph of normalizedLines) {
    if (!paragraph) {
      result.push('');
      continue;
    }
    // Tokenize on whitespace but keep word-internal ANSI intact
    const words = paragraph.split(' ');
    let current = '';
    let currentWidth = 0;

    const hyphenate = opts.hyphenate === true && width >= 2;
    const breakLong = (word: string): string[] => {
      const wordLen = visibleLen(word);
      // The next piece from column `at`, and where it really ends: a wide glyph
      // that does not fit is left for the next line, so a piece can be a column
      // short. Stepping by `width` regardless repeated that glyph on both lines.
      const piece = (at: number, room: number): { text: string; end: number } => {
        const text = sliceAnsi(word, at, at + room);
        const used = visibleLen(text);
        // One column cannot hold a wide glyph at all. Over the edge beats never.
        return used > 0 ? { text, end: at + used } : { text: sliceAnsi(word, at, at + 2), end: at + 2 };
      };
      if (!hyphenate) {
        const chunks: string[] = [];
        let i = 0;
        while (i < wordLen) {
          const { text, end } = piece(i, width);
          chunks.push(text);
          i = end;
        }
        return chunks;
      }
      // Hyphenated: every chunk but the last takes `width - 1` cells plus a '-'.
      const chunks: string[] = [];
      const step = width - 1;
      let i = 0;
      while (wordLen - i > width) {
        const { text, end } = piece(i, step);
        chunks.push(`${text}-`);
        i = end;
      }
      chunks.push(sliceAnsi(word, i, wordLen));
      return chunks;
    };

    for (const raw of words) {
      const wWidth = visibleLen(raw);
      const split = wWidth > width;
      const tokens = split ? breakLong(raw) : [raw];

      for (const word of tokens) {
        // v1.9.4: when the word wasn't split, `tokens` is `[raw]` and its width
        // is the `wWidth` just measured — re-measuring the same string doubled
        // the cost of this loop, and measuring widths is ~all of wrapAnsi's work.
        const tw = split ? visibleLen(word) : wWidth;
        const sepW = current ? 1 : 0;
        if (currentWidth + tw + sepW <= width) {
          current += (current ? ' ' : '') + word;
          currentWidth += tw + sepW;
        } else {
          if (current) result.push(current);
          current = word;
          currentWidth = tw;
        }
      }
    }
    if (current) result.push(current);
  }

  return result;
};

/**
 * Make each row stand on its own.
 *
 * A style or a link opened on one row and closed on another is fine in a stream
 * and wrong anywhere rows are drawn one by one: the second is plain, and the
 * link of the first swallows what comes after it. This closes what is open at
 * the end of a row and opens it again on the next.
 *
 * @example
 * ```js
 * import { splitStyles } from 'ansimax';
 *
 * splitStyles(['\x1b[1mone', 'two\x1b[0m']);
 * // ['\x1b[1mone\x1b[0m', '\x1b[1mtwo\x1b[0m']
 * ```
 *
 * @since 1.15.0
 */
export const splitStyles = (rows: readonly string[]): string[] => {
  let styles = '';
  let link = '';
  return rows.map((row) => {
    const opening = styles + link;
    for (const [code] of row.matchAll(/\x1b\[[\d;:]*m|\x1b\]8;[^\x07\x1b]*(?:\x07|\x1b\\)/g)) {
      if (code.startsWith('\x1b]')) link = /^\x1b\]8;[^;]*;(?:\x07|\x1b\\)$/.test(code) ? '' : code;
      else if (/^\x1b\[0*m$/.test(code)) styles = '';
      else styles += code;
    }
    return opening + row + (link === '' ? '' : '\x1b]8;;\x1b\\') + (styles === '' ? '' : '\x1b[0m');
  });
};

/**
 * Backwards-compat alias. Newer code should use `wrapAnsi`.
 * Identical behavior — wrapAnsi is the same algorithm but ANSI-aware.
 */
export const wordWrap = wrapAnsi;

/**
 * **v1.6.2** — Balanced word wrap (minimum-raggedness). Where `wrapAnsi` is
 * greedy — it packs each line as full as possible, which can leave a very
 * short last line — this distributes words so the lines are as *even* as
 * possible.
 *
 * It minimizes the sum over all lines (except the last) of the squared
 * trailing slack `(width - lineWidth)²`, the classic Knuth–Plass "badness"
 * cost, via dynamic programming in O(n²) over the word count. The result
 * uses the same number of lines the greedy algorithm would need (it never
 * makes text taller), but spreads words to avoid a lonely final word.
 *
 * ANSI-aware and long-word-safe (words wider than `width` are hard-split,
 * matching `wrapAnsi`). Explicit line breaks are preserved per paragraph.
 *
 * @param text  the text to wrap (may contain ANSI + line breaks)
 * @param width target line width in visible columns
 * @since 1.6.2
 */
export const balancedWrap = (text: string, width: number): string[] => {
  if (width <= 0) return [text];
  if (!text) return [];

  const normalizedLines = text.replace(/\r\n?/g, '\n').split('\n');
  const result: string[] = [];

  const breakLong = (word: string): string[] => {
    const chunks: string[] = [];
    let i = 0;
    const wordLen = visibleLen(word);
    while (i < wordLen) {
      chunks.push(sliceAnsi(word, i, i + width));
      i += width;
    }
    return chunks;
  };

  for (const paragraph of normalizedLines) {
    if (!paragraph) {
      result.push('');
      continue;
    }

    // Tokenize, hard-splitting any word wider than the target width.
    const words: string[] = [];
    for (const raw of paragraph.split(' ')) {
      if (visibleLen(raw) > width) words.push(...breakLong(raw));
      else words.push(raw);
    }
    const n = words.length;
    /* istanbul ignore next — defensive: a non-empty paragraph always yields ≥1 token (split(' ') never returns []); empty paragraphs are handled by the !paragraph guard above */
    if (n === 0) { result.push(''); continue; }

    const widths = words.map((w) => visibleLen(w));

    // lineWidth(i, j): visible width of words[i..j] joined by single spaces.
    // Prefix sums make this O(1).
    const prefix: number[] = [0];
    for (let k = 0; k < n; k++) prefix.push((prefix[k] as number) + (widths[k] as number));
    const lineWidth = (i: number, j: number): number => {
      const wordsW = (prefix[j + 1] as number) - (prefix[i] as number);
      const spaces = j - i; // single space between adjacent words
      return wordsW + spaces;
    };

    // cost[i]: minimum badness to lay out words[i..n-1].
    // The last line contributes no badness (trailing slack is free).
    const INF = Number.POSITIVE_INFINITY;
    const cost: number[] = new Array(n + 1).fill(INF);
    const nextBreak: number[] = new Array(n + 1).fill(n);
    cost[n] = 0;

    for (let i = n - 1; i >= 0; i--) {
      for (let j = i; j < n; j++) {
        const lw = lineWidth(i, j);
        if (lw > width && j > i) break; // adding more only overflows further
        const isLastLine = j === n - 1;
        const slack = width - lw;
        // Overflow (single word wider than width shouldn't happen post-split,
        // but guard anyway): treat as high but finite badness.
        const badness = isLastLine ? 0 : (slack < 0 ? (slack * slack) + 1e6 : slack * slack);
        const total = badness + (cost[j + 1] as number);
        if (total < (cost[i] as number)) {
          cost[i] = total;
          nextBreak[i] = j + 1;
        }
      }
    }

    // Reconstruct the chosen line breaks.
    let i = 0;
    while (i < n) {
      const j = nextBreak[i] as number;
      result.push(words.slice(i, j).join(' '));
      i = j;
    }
  }

  return result;
};

// ─────────────────────────────────────────────
//  Frame-rate helpers
// ─────────────────────────────────────────────

export interface DebounceOptions {
  /**
   * Maximum time (ms) to wait before forcing invocation, even if calls
   * keep arriving. Useful for resize handlers — without maxWait, an
   * actively-resized window never fires its handler.
   */
  maxWait?: number;
}

/**
 * Debounce a function: delay invocation until `ms` have passed since the
 * last call. Optional `maxWait` guarantees invocation within that window
 * even if calls keep coming.
 */
export const debounce = <T extends (...args: never[]) => unknown>(
  fn: T,
  ms: number,
  opts: DebounceOptions = {},
): T & { cancel(): void; flush(): void } => {
  let timer:    ReturnType<typeof setTimeout> | null = null;
  let maxTimer: ReturnType<typeof setTimeout> | null = null;
  let lastArgs: unknown[] | null = null;
  const { maxWait } = opts;

  const invoke = (): void => {
    if (timer)    { clearTimeout(timer);    timer    = null; }
    if (maxTimer) { clearTimeout(maxTimer); maxTimer = null; }
    const a = lastArgs;
    lastArgs = null;
    if (a) fn(...(a as never[]));
  };

  const wrapped = ((...args: unknown[]): void => {
    lastArgs = args;
    if (timer) clearTimeout(timer);
    timer = setTimeout(invoke, ms);

    if (maxWait !== undefined && maxWait > 0 && !maxTimer) {
      maxTimer = setTimeout(invoke, maxWait);
    }
  }) as unknown as T & { cancel(): void; flush(): void };

  wrapped.cancel = (): void => {
    if (timer)    { clearTimeout(timer);    timer    = null; }
    if (maxTimer) { clearTimeout(maxTimer); maxTimer = null; }
    lastArgs = null;
  };

  wrapped.flush = (): void => {
    if ((timer || maxTimer) && lastArgs) invoke();
  };

  return wrapped;
};

/**
 * Throttle a function: invoke at most once per `ms` window. The first
 * call fires immediately; subsequent calls inside the window are
 * coalesced and the last one fires when the window expires.
 */
export const throttle = <T extends (...args: never[]) => unknown>(
  fn: T,
  ms: number,
): T & { cancel(): void } => {
  let lastCall = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pendingArgs: unknown[] | null = null;

  const wrapped = ((...args: unknown[]): void => {
    const now = Date.now();
    const elapsed = now - lastCall;

    if (elapsed >= ms) {
      lastCall = now;
      fn(...(args as never[]));
    } else {
      pendingArgs = args;
      if (!timer) {
        timer = setTimeout(() => {
          timer = null;
          if (pendingArgs) {
            lastCall = Date.now();
            const a = pendingArgs;
            pendingArgs = null;
            fn(...(a as never[]));
          }
        }, ms - elapsed);
      }
    }
  }) as unknown as T & { cancel(): void };

  wrapped.cancel = (): void => {
    if (timer) { clearTimeout(timer); timer = null; }
    pendingArgs = null;
  };

  return wrapped;
};

/**
 * Schedules a callback for the next animation frame (~16ms).
 * Inspired by browser `requestAnimationFrame` — useful for coalescing
 * multiple render requests into a single paint.
 *
 * Returns a handle that can be passed to `cancelTerminalFrame()`.
 */
export type FrameHandle = ReturnType<typeof setTimeout>;

const FRAME_MS_HELPERS = 16;

export const requestTerminalFrame = (cb: () => void): FrameHandle =>
  setTimeout(cb, FRAME_MS_HELPERS);

export const cancelTerminalFrame = (handle: FrameHandle): void => {
  clearTimeout(handle);
};

/**
 * Coalesce sync work to the next event loop turn (microtask + I/O).
 * Falls back to setTimeout(0) in environments without setImmediate.
 */
export const nextTick = (cb: () => void): void => {
  const g = globalThis as unknown as { setImmediate?: (cb: () => void) => void };
  /* istanbul ignore else — setImmediate always exists in Node, setTimeout is browser/edge fallback */
  if (typeof g.setImmediate === 'function') {
    g.setImmediate(cb);
  } else {
    setTimeout(cb, 0);
  }
};

// ─────────────────────────────────────────────
//  Memoization
// ─────────────────────────────────────────────

export interface MemoizeOptions<A extends unknown[]> {
  /** Max cached entries before FIFO eviction. Default: 100. */
  max?: number;
  /**
   * Key extractor — given the args, returns the cache key.
   * Use to memoize multi-arg fns: `keyFn: (a, b) => a + ':' + b`.
   * Default: first arg.
   */
  keyFn?: (...args: A) => unknown;
}

/**
 * Memoize a function with bounded FIFO cache.
 *
 * Single-arg simple form (passes the arg as cache key):
 *   memoize((n: number) => expensive(n))
 *
 * Multi-arg with key extractor:
 *   memoize((a, b, c) => f(a,b,c), { keyFn: (a, b, c) => `${a}:${b}:${c}` })
 *
 * Returns the memoized fn with `clear()` and `size()` methods.
 */
export const memoize = <A extends unknown[], V>(
  fn: (...args: A) => V,
  optsOrMax: number | MemoizeOptions<A> = 100,
): ((...args: A) => V) & { clear(): void; size(): number } => {
  const opts: MemoizeOptions<A> = typeof optsOrMax === 'number'
    ? { max: optsOrMax }
    : optsOrMax;
  const max = opts.max ?? 100;
  const keyFn = opts.keyFn ?? ((...args: A) => args[0]);
  const cache = new Map<unknown, V>();

  const wrapped = ((...args: A): V => {
    const key = keyFn(...args);
    if (cache.has(key)) return cache.get(key) as V;
    const value = fn(...args);
    if (cache.size >= max) {
      const first = cache.keys().next().value;
      if (first !== undefined) cache.delete(first);
    }
    cache.set(key, value);
    return value;
  }) as ((...args: A) => V) & { clear(): void; size(): number };

  wrapped.clear = (): void => { cache.clear(); };
  wrapped.size = (): number => cache.size;

  return wrapped;
};

// ─────────────────────────────────────────────
//  Frame diffing — line-level damage tracking
// ─────────────────────────────────────────────

export type DiffType = 'added' | 'removed' | 'changed';

export interface LineDiff {
  /** Index of the line that changed. */
  index: number;
  /** New content of that line (empty string for 'removed'). */
  line:  string;
  /** What kind of change this line represents. */
  type:  DiffType;
}

/**
 * Compute line-level differences between two multi-line frames.
 * Returns only the lines that changed, with their indices and type.
 *
 * Useful for damage-tracked redraws: instead of clearing and re-rendering
 * the full frame, redraw only the changed lines.
 */
export const diffLines = (oldFrame: string, newFrame: string): LineDiff[] => {
  const oldLines = oldFrame.split('\n');
  const newLines = newFrame.split('\n');
  const diffs: LineDiff[] = [];
  const max = Math.max(oldLines.length, newLines.length);
  for (let i = 0; i < max; i++) {
    const o = oldLines[i];
    const n = newLines[i];
    if (o === n) continue;

    let type: DiffType;
    if (o === undefined)      type = 'added';
    else if (n === undefined) type = 'removed';
    else                      type = 'changed';

    diffs.push({ index: i, line: n ?? '', type });
  }
  return diffs;
};

// ─────────────────────────────────────────────
//  Additional utilities — once, escapeRegex, safeJson, padBoth
// ─────────────────────────────────────────────

/**
 * Wraps a function so it only invokes the underlying fn ONCE.
 * Subsequent calls return the cached first result. Useful for one-time
 * setup / lazy initialization that must not run twice.
 */
export const once = <T extends (...args: never[]) => unknown>(
  fn: T,
): T => {
  let called = false;
  let result: unknown;
  return ((...args: unknown[]): unknown => {
    if (!called) {
      called = true;
      result = fn(...(args as never[]));
    }
    return result;
  }) as unknown as T;
};

/**
 * Escape a string for safe use inside a regex literal. Escapes
 * `.`, `*`, `+`, `?`, `^`, `$`, `(`, `)`, `[`, `]`, `{`, `}`, `|`,
 * `\`, `/`.
 *
 * @example
 *   new RegExp(escapeRegex('a.b+c')); // matches "a.b+c" literally
 */
export const escapeRegex = (str: string): string => {
  if (typeof str !== 'string') return '';
  return str.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
};

/**
 * JSON.stringify replacement that handles BigInt and circular refs.
 * BigInt is serialized as its string form. Circular references emit
 * `"[Circular]"` placeholder instead of throwing.
 *
 * @example
 *   safeJson({ n: 1n, ref: obj });  // never throws
 */
export const safeJson = (value: unknown, indent?: number): string => {
  const seen = new WeakSet();
  return JSON.stringify(value, (_key, val) => {
    if (typeof val === 'bigint') return val.toString();
    if (typeof val === 'object' && val !== null) {
      if (seen.has(val as object)) return '[Circular]';
      seen.add(val as object);
    }
    return val;
  }, indent);
};

/**
 * Pad a string equally on both sides until it reaches `width`.
 * If the padding can't be split evenly, the right side gets the extra char.
 *
 * @example
 *   padBoth('hi', 6) → '  hi  '
 *   padBoth('hi', 5) → ' hi  '
 */
export const padBoth = (str: string, width: number, ch = ' '): string => {
  const pad = width - visibleLen(str);
  if (pad <= 0) return str;
  const l = Math.floor(pad / 2);
  const r = pad - l;
  return ch.repeat(l) + str + ch.repeat(r);
};

// ─────────────────────────────────────────────
//  v1.3.4 — Additional utility helpers
// ─────────────────────────────────────────────

/**
 * Interpolate a sequence of N colors between two endpoint hex colors.
 * Useful for procedurally generating gradient stops without calling the
 * full gradient pipeline.
 *
 * @param start - Start hex color (e.g. `'#ff0000'`).
 * @param end   - End hex color (e.g. `'#0000ff'`).
 * @param count - Number of stops (>= 2; clamped if smaller).
 * @param space - **v1.3.5+** Color space for interpolation:
 *                `'rgb'` (default, fast), `'hsl'` (hue rotation),
 *                or `'oklab'` (perceptually uniform).
 * @returns Array of hex strings, including both endpoints.
 *
 * @example
 * ```ts
 * import { gradientStops } from 'ansimax';
 *
 * // Naive RGB (default)
 * const stops = gradientStops('#ff0000', '#0000ff', 5);
 *
 * // Perceptually uniform (smoother visual transition)
 * const smooth = gradientStops('#ff0000', '#0000ff', 5, 'oklab');
 * ```
 */
export const gradientStops = (
  start: string,
  end: string,
  count: number,
  space: ColorSpace = 'rgb',
): string[] => {
  const safeCount = Math.max(2, Math.floor(Number.isFinite(count) ? count : 2));
  if (!isHexColor(start) || !isHexColor(end)) return [];
  const a = hexToRgb(start);
  const b = hexToRgb(end);
  const result: string[] = [];
  for (let i = 0; i < safeCount; i++) {
    const t = i / (safeCount - 1);
    const c = lerpColor(a, b, t, space);
    result.push(rgbToHex(c.r, c.g, c.b));
  }
  return result;
};

/**
 * Escape a string for safe use inside a regular expression literal.
 * Escapes all 12 regex meta-characters: `. * + ? ^ $ { } ( ) | [ ] \`.
 *
 * @example
 * ```ts
 * import { escapeForRegex } from 'ansimax';
 *
 * const userInput = 'hello.world+code';
 * const re = new RegExp(escapeForRegex(userInput));
 * // Matches the literal string, not as a regex pattern
 * ```
 */
export const escapeForRegex = (str: string): string => {
  if (typeof str !== 'string') return '';
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Measure a pre-rendered string block's dimensions: width (max visible
 * width of any line) and height (line count). ANSI escapes are ignored.
 *
 * @example
 * ```ts
 * import { measureBlock } from 'ansimax';
 *
 * const box = ascii.box('Hello world!');
 * const { width, height } = measureBlock(box);
 * // → { width: 15, height: 3 }
 * ```
 */
export const measureBlock = (block: string): { width: number; height: number } => {
  if (typeof block !== 'string' || block.length === 0) {
    return { width: 0, height: 0 };
  }
  const lines = block.split('\n');
  let width = 0;
  for (const line of lines) {
    const w = visibleLen(line);
    if (w > width) width = w;
  }
  return { width, height: lines.length };
};

// ─────────────────────────────────────────────
//  v1.6.3 — Color contrast + accessibility (Phase 1)
// ─────────────────────────────────────────────

/**
 * WCAG relative luminance of an sRGB color, in `[0, 1]`. Uses the standard
 * linearization (gamma expansion) and Rec. 709 coefficients. `0` is black,
 * `1` is white. This is the basis for contrast-ratio math.
 *
 * @since 1.6.3
 */
export const relativeLuminance = (rgb: RGB): number => {
  const chan = (v: number): number => {
    const s = Math.max(0, Math.min(255, v)) / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * chan(rgb.r) + 0.7152 * chan(rgb.g) + 0.0722 * chan(rgb.b);
};

/**
 * WCAG contrast ratio between two colors, from `1` (identical) to `21`
 * (black vs white). The order of arguments does not matter.
 *
 * WCAG thresholds: `4.5` for normal text (AA), `7` for AAA, `3` for large
 * text or UI components.
 *
 * @since 1.6.3
 */
export const contrastRatio = (a: RGB, b: RGB): number => {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
};

/**
 * Pick the more readable of black or white text for a given background,
 * whichever yields the higher WCAG contrast ratio. Returns an `RGB`.
 *
 * @since 1.6.3
 */
export const readableTextColor = (background: RGB): RGB => {
  const black: RGB = { r: 0, g: 0, b: 0 };
  const white: RGB = { r: 255, g: 255, b: 255 };
  return contrastRatio(background, black) >= contrastRatio(background, white)
    ? black
    : white;
};

/**
 * True when two colors meet a WCAG contrast threshold. Defaults to `4.5`
 * (AA normal text); pass `3` for large text / UI, or `7` for AAA.
 *
 * @since 1.6.3
 */
export const meetsContrast = (a: RGB, b: RGB, threshold = 4.5): boolean =>
  contrastRatio(a, b) >= threshold;

/**
 * The size a caller gave, else the one the stream reports, else nothing.
 *
 * The rule two places needed and each wrote out: an explicit value wins, a
 * stream that knows its own width comes second, and anything that is not a
 * finite positive number is not an answer. `createApp` wants a fallback after
 * that and the plugin renderer wants `undefined`, which is the only way the
 * two ever differed — so this answers the shared question and each caller
 * says what "nothing" means for it.
 *
 * @example
 * ```js
 * import { pickSize } from 'ansimax';
 *
 * pickSize(100, 80);          // 100 — the caller decided
 * pickSize(undefined, 80);    // 80  — the stream knows
 * pickSize(undefined, 0);     // undefined — a zero-column stream knows nothing
 * pickSize(12.7, 80);         // 12  — truncated, never rounded up past the edge
 * ```
 *
 * @since 1.12.2
 */
export const pickSize = (
  given: number | undefined,
  fromStream: number | undefined,
): number | undefined => {
  for (const candidate of [given, fromStream]) {
    if (Number.isFinite(candidate) && (candidate as number) > 0) {
      return Math.trunc(candidate as number);
    }
  }
  return undefined;
};

/**
 * An unsubscribe function that removes an item from a list, once.
 *
 * The three parts that matter and that three call sites each wrote out: it is
 * idempotent, so calling it twice does not remove a later identical handler;
 * it looks the index up at call time, so handlers registered after it still
 * detach correctly; and it does nothing when the item has already gone.
 *
 * @since 1.12.2
 */
export const detachOnce = <T>(list: T[], item: T): (() => void) => {
  let live = true;
  return (): void => {
    if (!live) return;
    live = false;
    const at = list.indexOf(item);
    if (at >= 0) list.splice(at, 1);
  };
};

/**
 * An error carrying one of this library's `ANSIMAX_*` codes.
 *
 * The three lines this replaces — build it, cast it, attach the code, throw —
 * were written out at five call sites, and the cast is the part worth having
 * in one place: `Error` has no `code` in the DOM lib, so every site had to
 * widen the type itself and every site did it slightly differently.
 *
 * `kind` picks the constructor, so a bad argument stays a `TypeError` and a
 * refused operation stays an `Error`. Both are what a caller already catches.
 *
 * @since 1.12.2
 */
export const codedError = (
  code: string,
  message: string,
  kind: 'type' | 'range' | 'plain' = 'type',
): Error => {
  const err = kind === 'type' ? new TypeError(message)
    : kind === 'range' ? new RangeError(message) : new Error(message);
  (err as Error & { code?: string }).code = code;
  return err;
};

/**
 * Refuse a size nobody means.
 *
 * A finite but absurd one, say 1e9 from a parse gone wrong, would otherwise take
 * the process down for lack of memory, with no stack and nothing worth reading.
 * 4 million is about 2000x2000, far past any terminal.
 *
 * @throws {RangeError} `ANSIMAX_<what>_TOO_LARGE`
 */
export const checkCells = (width: number, height: number, what: string, limit = 4_000_000): void => {
  // An empty row still costs a row.
  if (Math.max(1, width) * height > limit) {
    const code = `ANSIMAX_${what}_TOO_LARGE`;
    throw codedError(code, `${code}: ${width}x${height} is ${width * height} cells, over the ${limit} limit`, 'range');
  }
};

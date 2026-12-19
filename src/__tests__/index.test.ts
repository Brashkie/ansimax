// ─────────────────────────────────────────────
//  src/index.ts  –  entry point coverage
// ─────────────────────────────────────────────

// Test named exports from main entry point
import ansimax, {
  color, gradient, rainbow, colorPresets,
  animate,
  ascii,
  loader, SPINNERS,
  frames,
  components,
  themes,
  images, createCanvas, renderPixelArt, gradientRect, SPRITES,
  configure, getConfig, getSpeedMultiplier,
  sleep, write, writeln, cursor, screen, supportsColor, fgRgb, bgRgb, sgr, reset,
  termSize, hexToRgb, rgbToHex, stripAnsi, visibleLen, clamp, lerpColor,
  isHexColor, truncateAnsi, repeatVisible, padEnd, padStart, center, wordWrap, lerp, rgbTo256,
  compose, setNoColor, isNoColor, resetNoColor,
  // v1.4.13 — Phase 2 & 3 improvements
  mirrorStops,
  registerAsciiRamp, unregisterAsciiRamp, listAsciiRamps, hasAsciiRamp, clearAsciiRamps,
} from '../index.js';
import type { RGB } from '../index.js';

describe('default export', () => {
  it('exports ansimax object with all modules', () => {
    expect(ansimax).toBeDefined();
    expect(ansimax.color).toBeDefined();
    expect(ansimax.animate).toBeDefined();
    expect(ansimax.ascii).toBeDefined();
    expect(ansimax.loader).toBeDefined();
    expect(ansimax.frames).toBeDefined();
    expect(ansimax.components).toBeDefined();
    expect(ansimax.themes).toBeDefined();
    expect(ansimax.images).toBeDefined();
    expect(ansimax.configure).toBeDefined();
  });
});

describe('named exports — modules', () => {
  it('color is exported', () => {
    expect(typeof color.red).toBe('function');
  });

  it('gradient is exported', () => {
    expect(typeof gradient).toBe('function');
    expect(stripAnsi(gradient('hi', ['#ff0000', '#0000ff']))).toBe('hi');
  });

  it('rainbow is exported', () => {
    expect(typeof rainbow).toBe('function');
    expect(stripAnsi(rainbow('abc'))).toBe('abc');
  });

  it('colorPresets is exported', () => {
    expect(typeof colorPresets.sunset).toBe('function');
    expect(typeof colorPresets.ocean).toBe('function');
  });

  it('animate is exported', () => {
    expect(typeof animate.typewriter).toBe('function');
    expect(typeof animate.fadeIn).toBe('function');
    expect(typeof animate.glitch).toBe('function');
  });

  it('ascii is exported', () => {
    expect(typeof ascii.big).toBe('function');
    expect(typeof ascii.box).toBe('function');
    expect(typeof ascii.divider).toBe('function');
  });

  it('loader is exported', () => {
    expect(typeof loader.spin).toBe('function');
    expect(typeof loader.progress).toBe('function');
    expect(typeof loader.tasks).toBe('function');
  });

  it('SPINNERS is exported', () => {
    expect(SPINNERS).toBeDefined();
    expect(Array.isArray(SPINNERS.dots)).toBe(true);
  });

  it('frames is exported', () => {
    expect(typeof frames.play).toBe('function');
    expect(typeof frames.live).toBe('function');
    expect(typeof frames.generate).toBe('function');
  });

  it('components is exported', () => {
    expect(typeof components.table).toBe('function');
    expect(typeof components.badge).toBe('function');
    expect(typeof components.status).toBe('function');
  });

  it('themes is exported', () => {
    expect(typeof themes.use).toBe('function');
    expect(typeof themes.list).toBe('function');
  });

  it('images is exported', () => {
    expect(typeof images.sprite).toBe('function');
    expect(typeof images.gradientRect).toBe('function');
    expect(typeof images.createCanvas).toBe('function');
  });

  it('createCanvas is exported directly', () => {
    const canvas = createCanvas(3, 3);
    expect(canvas.width).toBe(3);
  });

  it('renderPixelArt is exported directly', () => {
    expect(typeof renderPixelArt).toBe('function');
  });

  it('gradientRect is exported directly', () => {
    expect(typeof gradientRect).toBe('function');
  });

  it('SPRITES is exported', () => {
    expect(SPRITES).toBeDefined();
    expect(SPRITES).toHaveProperty('heart');
  });
});

describe('named exports — configure', () => {
  it('configure is exported and callable', () => {
    expect(typeof configure).toBe('function');
    expect(() => configure({ theme: 'nord' })).not.toThrow();
    configure({ theme: 'dracula' }); // reset
  });

  it('getConfig returns config object', () => {
    const cfg = getConfig();
    expect(cfg).toHaveProperty('colorMode');
    expect(cfg).toHaveProperty('animationSpeed');
    expect(cfg).toHaveProperty('theme');
  });

  it('getSpeedMultiplier returns a number', () => {
    expect(typeof getSpeedMultiplier()).toBe('number');
  });
});

describe('named exports — utils', () => {
  it('sleep is exported', () => {
    expect(typeof sleep).toBe('function');
  });

  it('cursor is exported with all methods', () => {
    expect(typeof cursor.up).toBe('function');
    expect(typeof cursor.hide).toBe('function');
    expect(cursor.hide()).toBe('\x1b[?25l');
  });

  it('screen is exported with all methods', () => {
    expect(typeof screen.clear).toBe('function');
    expect(screen.clearLine()).toBe('\x1b[2K');
  });

  it('supportsColor returns a valid value', () => {
    const result = supportsColor();
    expect(['none', 'basic', '256', 'truecolor']).toContain(result);
  });

  it('fgRgb generates correct escape', () => {
    expect(fgRgb(255, 0, 0)).toBe('\x1b[38;2;255;0;0m');
  });

  it('bgRgb generates correct escape', () => {
    expect(bgRgb(0, 0, 255)).toBe('\x1b[48;2;0;0;255m');
  });

  it('sgr generates escape sequence', () => {
    expect(sgr(1, 31)).toBe('\x1b[1;31m');
  });

  it('reset generates reset sequence', () => {
    expect(reset()).toBe('\x1b[0m');
  });

  it('termSize returns cols and rows', () => {
    const { cols, rows } = termSize();
    expect(typeof cols).toBe('number');
    expect(typeof rows).toBe('number');
  });

  it('hexToRgb converts hex to rgb', () => {
    expect(hexToRgb('#ff0000')).toEqual({ r: 255, g: 0, b: 0 });
  });

  it('rgbToHex converts rgb to hex', () => {
    expect(rgbToHex(255, 0, 0)).toBe('#ff0000');
  });

  it('stripAnsi removes escape codes', () => {
    expect(stripAnsi('\x1b[31mhello\x1b[0m')).toBe('hello');
  });

  it('visibleLen ignores ansi codes', () => {
    expect(visibleLen('\x1b[31mhello\x1b[0m')).toBe(5);
  });

  it('clamp works correctly', () => {
    expect(clamp(150, 0, 100)).toBe(100);
    expect(clamp(-5, 0, 100)).toBe(0);
  });

  it('lerpColor interpolates correctly', () => {
    const result = lerpColor({ r: 0, g: 0, b: 0 }, { r: 100, g: 100, b: 100 }, 0.5);
    expect(result).toEqual({ r: 50, g: 50, b: 50 });
  });

  it('write and writeln are exported', () => {
    const spy = jest.spyOn(process.stdout, 'write').mockReturnValue(true);
    write('test');
    writeln('line');
    expect(spy).toHaveBeenCalledTimes(2);
    spy.mockRestore();
  });
});

// ─────────────────────────────────────────────
//  New utility re-exports
// ─────────────────────────────────────────────
describe('utility re-exports from main entry', () => {
  it('isHexColor is exported and works', () => {
    expect(isHexColor('#ff0000')).toBe(true);
    expect(isHexColor('banana')).toBe(false);
  });

  it('truncateAnsi is exported and works', () => {
    const result = truncateAnsi('hello world', 5);
    expect(result.length).toBeGreaterThan(0);
  });

  it('repeatVisible is exported and works', () => {
    expect(repeatVisible('-', 5)).toBe('-----');
  });

  it('padEnd is exported and works', () => {
    expect(padEnd('hi', 5)).toBe('hi   ');
  });

  it('padStart is exported and works', () => {
    expect(padStart('hi', 5)).toBe('   hi');
  });

  it('center is exported and works', () => {
    expect(center('hi', 6)).toBe('  hi  ');
  });

  it('wordWrap is exported and works', () => {
    expect(wordWrap('hello world foo bar', 10)).toEqual(['hello', 'world foo', 'bar']);
  });

  it('lerp is exported and works', () => {
    expect(lerp(0, 10, 0.5)).toBe(5);
  });

  it('rgbTo256 is exported and works', () => {
    expect(typeof rgbTo256(128, 128, 128)).toBe('number');
  });

  it('RGB type is exported (compile-time check)', () => {
    const rgb: RGB = { r: 255, g: 0, b: 0 };
    expect(rgb.r).toBe(255);
  });
});

// ─────────────────────────────────────────────
//  Color utilities re-exports
// ─────────────────────────────────────────────
describe('color utility re-exports', () => {
  afterEach(() => resetNoColor());

  it('compose is exported and works', () => {
    setNoColor(false);
    const styled = compose(color.bold, color.red);
    const result = styled('hi');
    expect(result).toContain('hi');
    expect(result).toContain('\x1b[');
  });

  it('setNoColor is exported and toggles suppression', () => {
    setNoColor(true);
    expect(isNoColor()).toBe(true);
    setNoColor(false);
    expect(isNoColor()).toBe(false);
  });

  it('isNoColor is exported and returns boolean', () => {
    setNoColor(false);
    expect(typeof isNoColor()).toBe('boolean');
  });

  it('resetNoColor is exported and clears override', () => {
    setNoColor(true);
    resetNoColor();
    // After reset, isNoColor returns auto-detect value (likely true in Jest, no TTY)
    expect(typeof isNoColor()).toBe('boolean');
  });
});

// ─────────────────────────────────────────────
//  Coverage: barrel exercise for v1.1.0 additions
//
//  The barrel file (src/index.ts) re-exports many functions. Each
//  re-exported arrow function counts as a separate function for
//  Jest coverage. This block invokes every v1.1.0 addition at least
//  once to lift the funcs % closer to 100.
// ─────────────────────────────────────────────
describe('barrel coverage — v1.1.0 additions', () => {
  it('imports and invokes new tree algorithms', async () => {
    const {
      tree, renderTree, findInTree, countNodes, mapTree, filterTree, walkTree,
    } = await import('../index.js');

    const t = tree({ label: 'r' });
    t.add('a').addLeaf('a1');
    t.add('b');
    expect(typeof renderTree(t)).toBe('string');
    expect(countNodes(t)).toBeGreaterThan(0);
    expect(findInTree(t, (n) => n.label === 'a')?.label).toBe('a');
    walkTree(t, () => { /* noop */ });
    expect(mapTree(t, (n) => n)).toBeTruthy();
    expect(filterTree(t, () => true)).toBeTruthy();
  });

  it('imports and invokes new configure helpers', async () => {
    const {
      configure, getConfig, onConfigKeyChange, withConfig,
      pauseListeners, resumeListeners, CONFIG_DEFAULTS, resetConfig,
    } = await import('../index.js');

    expect(CONFIG_DEFAULTS).toBeDefined();
    expect(getConfig()).toBeDefined();

    const off = onConfigKeyChange('theme', () => { /* noop */ });
    off();

    pauseListeners();
    resumeListeners();

    await withConfig({ animationSpeed: 'fast' }, () => 'ok');
    expect(getConfig()).toBeDefined();
    configure({}); // exercise no-op path

    // Invoke resetConfig to cover its barrel re-export
    configure({ theme: 'nord' });
    resetConfig();
    expect(getConfig().theme).toBe('dracula');
  });

  it('imports and invokes new ANSI utilities', async () => {
    const {
      setTitle, link, bell,
      DEFAULT_TERM_COLS, DEFAULT_TERM_ROWS,
      OSC, ST, BEL,
    } = await import('../index.js');

    expect(typeof setTitle('test')).toBe('string');
    expect(typeof link('text', 'url')).toBe('string');
    expect(bell()).toBe('\x07');
    expect(DEFAULT_TERM_COLS).toBe(80);
    expect(DEFAULT_TERM_ROWS).toBe(24);
    expect(OSC).toBeDefined();
    expect(ST).toBeDefined();
    expect(BEL).toBe('\x07');
  });

  it('imports and invokes new helpers', async () => {
    const {
      once, escapeRegex, safeJson, padBoth, nextTick,
    } = await import('../index.js');

    expect(once(() => 'x')()).toBe('x');
    expect(escapeRegex('a.b')).toBe('a\\.b');
    expect(safeJson({ a: 1 })).toBe('{"a":1}');
    expect(padBoth('x', 5)).toBe('  x  ');
    nextTick(() => { /* noop */ });
  });

  it('imports new image transforms', async () => {
    const { flipHorizontal, flipVertical, rotate90 } = await import('../index.js');
    const grid = [
      [{ r: 255, g: 0, b: 0 }, { r: 0, g: 255, b: 0 }],
      [{ r: 0, g: 0, b: 255 }, null],
    ];
    expect(flipHorizontal(grid)).toBeDefined();
    expect(flipVertical(grid)).toBeDefined();
    expect(rotate90(grid)).toBeDefined();
  });

  it('imports new color helpers', async () => {
    const { registerPreset, listPresets, clearColorCache } = await import('../index.js');

    registerPreset('barrel-test-preset', ['#ff0000', '#0000ff']);
    expect(listPresets()).toContain('barrel-test-preset');
    clearColorCache();
  });

  it('imports new theme helpers', async () => {
    const { createTheme, clearThemeColorCache } = await import('../index.js');

    const t = createTheme();
    expect(typeof t.use).toBe('function');
    clearThemeColorCache();
  });

  it('imports frames + cursor reset helpers', async () => {
    const { resetFramesCursorCount, frames } = await import('../index.js');
    expect(typeof resetFramesCursorCount).toBe('function');
    resetFramesCursorCount();
    expect(typeof frames.play).toBe('function');
  });

  it('imports MENU_CANCELLED symbol', async () => {
    const { MENU_CANCELLED } = await import('../index.js');
    expect(typeof MENU_CANCELLED).toBe('symbol');
  });

  it('imports new helper utilities', async () => {
    const {
      memoize, debounce, throttle, onResize,
      requestTerminalFrame, cancelTerminalFrame,
      diffLines, gradientColor, charWidth, graphemes,
      sliceAnsi, wrapAnsi,
    } = await import('../index.js');

    const m = memoize((n: number) => n * 2);
    expect(m(5)).toBe(10);
    expect(m.size()).toBe(1);
    m.clear();

    const d = debounce(() => { /* noop */ }, 10);
    d.cancel();

    const t = throttle(() => { /* noop */ }, 10);
    t.cancel();

    const off = onResize(() => { /* noop */ });
    off();

    const handle = requestTerminalFrame(() => { /* noop */ });
    cancelTerminalFrame(handle);

    expect(diffLines('a', 'b').length).toBe(1);
    expect(gradientColor([{ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }], 0.5)).toBeDefined();
    expect(charWidth('x')).toBe(1);
    expect([...graphemes('ab')].length).toBe(2);
    expect(sliceAnsi('hello', 0, 3)).toBe('hel');
    expect(wrapAnsi('hello world', 5)).toBeDefined();
  });

  it('imports ascii helpers', async () => {
    const {
      ascii, registerFont, listFonts, hasFont, clearRenderCache, getRenderCacheSize,
    } = await import('../index.js');

    expect(listFonts().length).toBeGreaterThan(0);
    expect(hasFont('big')).toBe(true);
    expect(hasFont('not-a-font')).toBe(false);
    clearRenderCache();
    expect(getRenderCacheSize()).toBe(0);
    expect(typeof ascii.banner).toBe('function');
    expect(typeof registerFont).toBe('function');
  });

  it('imports loaders namespace', async () => {
    const { loader, SPINNERS } = await import('../index.js');
    expect(typeof loader.spin).toBe('function');
    expect(typeof loader.progress).toBe('function');
    expect(SPINNERS).toBeDefined();
  });

  it('imports animate namespace', async () => {
    const { animate } = await import('../index.js');
    expect(typeof animate.typewriter).toBe('function');
    expect(typeof animate.delay).toBe('function');
    expect(typeof animate.parallel).toBe('function');
  });

  it('imports components namespace', async () => {
    const { components, box } = await import('../index.js');
    expect(typeof components.table).toBe('function');
    expect(typeof components.badge).toBe('function');
    expect(typeof box).toBe('function');
  });

  it('imports images helpers', async () => {
    const { images, clearAnsiCache } = await import('../index.js');
    expect(typeof images.render).toBe('function');
    expect(typeof images.sprite).toBe('function');
    clearAnsiCache();
  });

  it('imports trees namespace', async () => {
    const { trees } = await import('../index.js');
    expect(typeof trees.tree).toBe('function');
    expect(typeof trees.render).toBe('function');
    expect(typeof trees.walk).toBe('function');
    expect(typeof trees.find).toBe('function');
    expect(typeof trees.count).toBe('function');
    expect(typeof trees.map).toBe('function');
    expect(typeof trees.filter).toBe('function');
  });

  it('imports terminal width/height helpers', async () => {
    const {
      getTerminalWidth, getTerminalHeight,
      supportsColor, supportsColorLevel, resetColorSupportCache,
    } = await import('../index.js');

    expect(typeof getTerminalWidth()).toBe('number');
    expect(typeof getTerminalHeight()).toBe('number');
    expect(typeof supportsColor()).toBe('string');
    expect(typeof supportsColorLevel()).toBe('number');
    resetColorSupportCache();
  });

  it('imports OutputBuffer', async () => {
    const { createOutputBuffer } = await import('../index.js');
    const buf = createOutputBuffer();
    buf.push('a').pushln('b').pushIf(true, 'c').reset().push('d');
    expect(buf.length()).toBe(1);
    expect(buf.flush()).toBe(true);
  });

  it('imports sleep + writeAsync + sleepFrame + FRAME_MS', async () => {
    const { sleep, writeAsync, sleepFrame, FRAME_MS } = await import('../index.js');
    await sleep(0);
    await sleepFrame(0);
    await writeAsync('');
    expect(typeof FRAME_MS).toBe('number');
  });
});

// ─────────────────────────────────────────────
//  Coverage: every named re-export from src/index.ts
//
//  The barrel re-exports many functions. Each named arrow function
//  counts as a separate function for Jest coverage. This block
//  invokes every named re-export at least once.
// ─────────────────────────────────────────────
describe('barrel coverage — every named re-export', () => {
  it('colors re-exports — presetNames, chain, colorLevel, stripAnsiColors', async () => {
    const {
      presetNames, chain, colorLevel, stripAnsiColors,
    } = await import('../index.js');

    expect(Array.isArray(presetNames)).toBe(true);
    expect(presetNames.length).toBeGreaterThan(0);

    // chain — fluent style builder (methods are functions, not getters)
    const c = chain().red().bold();
    expect(typeof c.apply).toBe('function');
    expect(typeof c.apply('test')).toBe('string');

    // colorLevel — function returning numeric support level (0-3)
    expect(typeof colorLevel()).toBe('number');

    expect(typeof stripAnsiColors('\x1b[31mhi\x1b[0m')).toBe('string');
  });

  it('animations re-exports — canAnimate, resetCursorRefCount', async () => {
    const { canAnimate, resetCursorRefCount } = await import('../index.js');
    expect(typeof canAnimate()).toBe('boolean');
    resetCursorRefCount();
  });

  it('loaders re-exports — resetLoaderCursorCount', async () => {
    const { resetLoaderCursorCount } = await import('../index.js');
    expect(typeof resetLoaderCursorCount).toBe('function');
    resetLoaderCursorCount();
  });

  it('trees re-exports — renderTreeStream, measureTree', async () => {
    const { tree, renderTreeStream, measureTree } = await import('../index.js');
    const t = tree('root');
    t.add('child');

    // Generator
    const gen = renderTreeStream(t);
    const first = gen.next();
    expect(typeof first.value).toBe('string');

    // Measure
    const dim = measureTree(t);
    expect(dim.width).toBeGreaterThan(0);
    expect(dim.height).toBeGreaterThan(0);
  });

  it('configure re-exports — onConfigChange, getConfigValue', async () => {
    const { onConfigChange, getConfigValue } = await import('../index.js');

    const off = onConfigChange(() => { /* noop */ });
    off();

    expect(getConfigValue('theme')).toBeDefined();
    expect(getConfigValue('colorMode')).toBeDefined();
  });

  it('ansi re-exports — writeErr, writelnErr, hideCursor, showCursor', async () => {
    const { writeErr, writelnErr, hideCursor, showCursor } = await import('../index.js');

    // These write to stderr / stdout — just verify they exist + return boolean
    expect(typeof writeErr).toBe('function');
    expect(typeof writelnErr).toBe('function');
    expect(typeof hideCursor).toBe('function');
    expect(typeof showCursor).toBe('function');

    // Invoke them harmlessly (writes are best-effort, no-op without TTY)
    writeErr('');
    writelnErr('');
    // showCursor + hideCursor are reference-counted, balanced calls
    hideCursor();
    showCursor();
  });

  it('ansi re-exports — fg256, bg256, ESC, CSI, FG, BG, STYLE', async () => {
    const { fg256, bg256, ESC, CSI, FG, BG, STYLE } = await import('../index.js');

    expect(fg256(15)).toContain('38;5;15');
    expect(bg256(15)).toContain('48;5;15');
    expect(ESC).toBe('\x1b');
    expect(CSI).toBe('\x1b[');
    expect(FG.red).toBe(31);
    expect(BG.red).toBe(41);
    expect(STYLE.bold).toBe(1);
  });

  it('utils re-exports — stripAnsiCodes alias', async () => {
    const { stripAnsiCodes } = await import('../index.js');
    expect(stripAnsiCodes('\x1b[31mhi\x1b[0m')).toBe('hi');
  });

  it('default export is the ansimax namespace', async () => {
    const mod = await import('../index.js');
    expect(mod.default).toBeDefined();
  });
});

// ─────────────────────────────────────────────
//  v1.2.0 — Phase 2 additions in barrel
// ─────────────────────────────────────────────
import { animateGradient } from '../index.js';
import type {
  EasingName, EasingFn,
  AnimateGradientOptions, AnimateGradientController,
} from '../index.js';

describe('v1.2.0 barrel exports', () => {
  it('animateGradient is exported from main entry', () => {
    expect(typeof animateGradient).toBe('function');
  });

  it('animateGradient returns a working controller', () => {
    const ctrl = animateGradient('hi', ['#ff0000', '#0000ff'], {
      onFrame: () => { /* noop */ },
    });
    expect(ctrl).toBeDefined();
    expect(typeof ctrl.stop).toBe('function');
    expect(ctrl.done).toBeInstanceOf(Promise);
    ctrl.stop();
  });

  it('exports Phase 2 types (compile-time check)', () => {
    // These references force TS to resolve the type exports
    const _easings: EasingName[] = ['linear', 'ease-in', 'ease-out', 'ease-in-out', 'cubic-bezier'];
    const _custom: EasingFn = (t) => t;
    const _opts: AnimateGradientOptions = { duration: 100 };
    const _ctrl: AnimateGradientController | null = null;
    // Runtime smoke
    expect(_easings.length).toBe(5);
    expect(_custom(0.5)).toBe(0.5);
    expect(_opts.duration).toBe(100);
    expect(_ctrl).toBeNull();
  });
});


// ─────────────────────────────────────────────
//  Coverage: barrel exercise for v1.3.x re-exports
// ─────────────────────────────────────────────
//
//  Many symbols are re-exported from index.ts but never imported by the
//  module-specific tests (which import directly from src/<module>/index.js).
//  These tests exercise the barrel re-export lines so coverage reflects
//  their use.
// ─────────────────────────────────────────────

describe('barrel coverage — re-exports', () => {
  it('reverseGradient is exported from main barrel', async () => {
    const main = await import('../index.js');
    expect(typeof main.reverseGradient).toBe('function');
    // Smoke: reverseGradient flips an array of stops
    const reversed = main.reverseGradient(['#000000', '#ffffff']);
    expect(Array.isArray(reversed)).toBe(true);
    expect(reversed.length).toBe(2);
    expect(reversed[0]).toBe('#ffffff');
  });

  it('figletText, parseFiglet, fromImage are exported from main barrel', async () => {
    const main = await import('../index.js');
    expect(typeof main.figletText).toBe('function');
    expect(typeof main.parseFiglet).toBe('function');
    expect(typeof main.fromImage).toBe('function');
  });

  it('ASCII_RAMPS is exported from main barrel', async () => {
    const main = await import('../index.js');
    expect(typeof main.ASCII_RAMPS).toBe('object');
    expect(main.ASCII_RAMPS).not.toBeNull();
  });

  it('panels exports are accessible from main barrel (v1.3.0–v1.3.3)', async () => {
    const main = await import('../index.js');
    // v1.3.0
    expect(typeof main.panels).toBe('object');
    expect(typeof main.vsplit).toBe('function');
    expect(typeof main.hsplit).toBe('function');
    // v1.3.1 (centerBlock = panels.center renamed at barrel)
    expect(typeof main.centerBlock).toBe('function');
    expect(typeof main.frame).toBe('function');
    // v1.3.3
    expect(typeof main.grid).toBe('function');
  });

  it('centerBlock from barrel === panels.center', async () => {
    const main = await import('../index.js');
    // Same function, just exposed under a non-conflicting name at the barrel
    const r1 = main.centerBlock('X', { width: 5 });
    const r2 = main.panels.center('X', { width: 5 });
    expect(r1).toBe(r2);
  });

  it('grid from barrel produces same output as panels.grid', async () => {
    const main = await import('../index.js');
    const r1 = main.grid(['A', 'B', 'C', 'D'], { columns: 2 });
    const r2 = main.panels.grid(['A', 'B', 'C', 'D'], { columns: 2 });
    expect(r1).toBe(r2);
  });

  it('json + jsonPretty are exported from main barrel', async () => {
    const main = await import('../index.js');
    expect(typeof main.json).toBe('object');
    expect(typeof main.jsonPretty).toBe('function');
    // jsonPretty is the same as json.pretty
    expect(main.jsonPretty({ a: 1 })).toBe(main.json.pretty({ a: 1 }));
  });
});

// ─────────────────────────────────────────────
//  Coverage: barrel exercise for v1.3.4 additions
// ─────────────────────────────────────────────

describe('barrel coverage — v1.3.4 re-exports', () => {
  it('setConfigValue + subscribeConfig are exported from main barrel', async () => {
    const main = await import('../index.js');
    expect(typeof main.setConfigValue).toBe('function');
    expect(typeof main.subscribeConfig).toBe('function');
  });

  it('hyperlink + clearLine are exported from main barrel', async () => {
    const main = await import('../index.js');
    expect(typeof main.hyperlink).toBe('function');
    expect(typeof main.clearLine).toBe('function');
    // Smoke: hyperlink produces OSC 8 wrapper
    const result = main.hyperlink('https://example.com', 'link');
    expect(result).toContain('https://example.com');
    expect(result).toContain('link');
    // Smoke: clearLine produces expected escape sequence
    expect(main.clearLine()).toBe('\x1b[2K\r');
  });

  it('gradientStops + escapeForRegex + measureBlock are exported from main barrel', async () => {
    const main = await import('../index.js');
    expect(typeof main.gradientStops).toBe('function');
    expect(typeof main.escapeForRegex).toBe('function');
    expect(typeof main.measureBlock).toBe('function');
    // Smoke: gradientStops produces valid hex array
    const stops = main.gradientStops('#ff0000', '#0000ff', 3);
    expect(stops.length).toBe(3);
    expect(stops[0]).toBe('#ff0000');
    expect(stops[2]).toBe('#0000ff');
    // Smoke: escapeForRegex escapes meta chars
    expect(main.escapeForRegex('a.b')).toBe('a\\.b');
    // Smoke: measureBlock returns dimensions
    expect(main.measureBlock('hello')).toEqual({ width: 5, height: 1 });
  });
});

// ─────────────────────────────────────────────
//  Coverage: barrel exercise for v1.3.5 additions
// ─────────────────────────────────────────────

describe('barrel coverage — v1.3.5 re-exports', () => {
  it('numeric helpers exported from main barrel', async () => {
    const main = await import('../index.js');
    expect(typeof main.isFiniteNumber).toBe('function');
    expect(typeof main.safeInt).toBe('function');
    expect(typeof main.clampByte).toBe('function');
    // Smoke tests
    expect(main.isFiniteNumber(42)).toBe(true);
    expect(main.safeInt('abc', 99)).toBe(99);
    expect(main.clampByte(300)).toBe(255);
  });

  it('color space functions exported from main barrel', async () => {
    const main = await import('../index.js');
    expect(typeof main.rgbToHsl).toBe('function');
    expect(typeof main.hslToRgb).toBe('function');
    expect(typeof main.rgbToOklab).toBe('function');
    expect(typeof main.oklabToRgb).toBe('function');
    // Smoke: HSL roundtrip for red
    const hsl = main.rgbToHsl({ r: 255, g: 0, b: 0 });
    expect(hsl.h).toBe(0);
    expect(hsl.s).toBe(1);
    // Oklab smoke
    const o = main.rgbToOklab({ r: 0, g: 0, b: 0 });
    expect(o.L).toBeCloseTo(0, 2);
  });

  it('mixColors + quantizeColor exported from main barrel', async () => {
    const main = await import('../index.js');
    expect(typeof main.mixColors).toBe('function');
    expect(typeof main.quantizeColor).toBe('function');
    // Smoke
    const m = main.mixColors('#ff0000', '#0000ff', 0.5);
    expect(m).toEqual({ r: 128, g: 0, b: 128 });
    const q = main.quantizeColor({ r: 0, g: 0, b: 0 }, 4);
    expect(q).toEqual({ r: 0, g: 0, b: 0 });
  });

  it('easings + resolveEasingByName exported from main barrel', async () => {
    const main = await import('../index.js');
    expect(typeof main.easings).toBe('object');
    expect(typeof main.easings.linear).toBe('function');
    expect(typeof main.easings.easeInOutCubic).toBe('function');
    expect(typeof main.resolveEasingByName).toBe('function');
    // Smoke — strongly typed (Record<EasingName, ...>) so no optional chaining needed
    expect(main.easings.linear(0.5)).toBe(0.5);
    expect(main.resolveEasingByName('linear')).toBe(main.easings.linear);
  });
});

// ─────────────────────────────────────────────
//  Coverage: barrel re-exports for v1.4.4
// ─────────────────────────────────────────────

describe('barrel coverage — v1.4.4 re-exports', () => {
  it('gridAreas is exported from main barrel', async () => {
    const main = await import('../index.js');
    expect(typeof main.gridAreas).toBe('function');
    // Smoke: minimal valid input
    const result = main.gridAreas(
      { a: 'A' },
      { areas: [['a']] },
    );
    expect(result).toContain('A');
  });

  it('gridAreas is also accessible on the panels namespace', async () => {
    const main = await import('../index.js');
    expect(typeof main.panels.gridAreas).toBe('function');
    expect(main.panels.gridAreas).toBe(main.gridAreas);
  });
});

// ─────────────────────────────────────────────
//  Coverage: barrel re-exports for v1.4.7
// ─────────────────────────────────────────────

describe('barrel coverage — v1.4.7 re-exports', () => {
  it('flex is exported from main barrel', async () => {
    const main = await import('../index.js');
    expect(typeof main.flex).toBe('function');
    const result = main.flex(['A', 'B'], { width: 20, justify: 'between' });
    expect(result).toContain('A');
    expect(result).toContain('B');
  });

  it('flex is on the panels namespace', async () => {
    const main = await import('../index.js');
    expect(typeof main.panels.flex).toBe('function');
    expect(main.panels.flex).toBe(main.flex);
  });

  it('collectLinkRefs + normalizeRefLabel exported from markdown', async () => {
    const md = await import('../markdown/index.js');
    expect(typeof md.collectLinkRefs).toBe('function');
    expect(typeof md.normalizeRefLabel).toBe('function');
  });
});

// ─────────────────────────────────────────────
//  Coverage: barrel re-exports for v1.4.8
// ─────────────────────────────────────────────

describe('barrel coverage — v1.4.8 re-exports', () => {
  it('wrap is exported from main barrel + panels namespace', async () => {
    const main = await import('../index.js');
    expect(typeof main.wrap).toBe('function');
    expect(typeof main.panels.wrap).toBe('function');
    expect(main.panels.wrap).toBe(main.wrap);
  });

  it('asciiTable is exported from main barrel', async () => {
    const main = await import('../index.js');
    expect(typeof main.asciiTable).toBe('function');
    // Also on the ascii namespace as `table`
    expect(typeof main.ascii.table).toBe('function');
    expect(main.ascii.table).toBe(main.asciiTable);
  });

  it('cursor.scrollRegion + batch on ansi namespace', async () => {
    const { cursor } = await import('../utils/ansi.js');
    expect(typeof cursor.scrollRegion).toBe('function');
    expect(typeof cursor.batch).toBe('function');
  });
});

// ─────────────────────────────────────────────
//  v1.4.13 — Phase 2 & 3 re-exports from the main barrel
//
//  These are re-exported by name from src/index.ts. Importing them by name
//  from the package root (above) and exercising them here is what covers
//  those re-export lines — using them via a submodule import does not.
// ─────────────────────────────────────────────

describe('v1.4.13 re-exports from main entry', () => {
  afterEach(() => clearAsciiRamps());

  it('mirrorStops is exported and reflects a palette', () => {
    expect(mirrorStops(['#111', '#222', '#333'])).toEqual(['#111', '#222', '#333', '#222', '#111']);
  });

  it('the ASCII ramp registry is exported and works end-to-end', () => {
    expect(typeof registerAsciiRamp).toBe('function');
    expect(typeof unregisterAsciiRamp).toBe('function');
    expect(typeof listAsciiRamps).toBe('function');
    expect(typeof hasAsciiRamp).toBe('function');
    expect(typeof clearAsciiRamps).toBe('function');

    registerAsciiRamp('barrel-ramp', ' .oO0');
    expect(hasAsciiRamp('barrel-ramp')).toBe(true);
    expect(listAsciiRamps()).toContain('barrel-ramp');
    expect(unregisterAsciiRamp('barrel-ramp')).toBe(true);
    expect(hasAsciiRamp('barrel-ramp')).toBe(false);
  });

  it('mirror + interpolation flow through gradient from the barrel', () => {
    setNoColor(false);
    const mirrored = gradient('ABCDEF', ['#ff0000', '#0000ff'], { mirror: true });
    const hsl = gradient('ABCDEF', ['#ff0000', '#0000ff'], { interpolation: 'hsl' });
    expect(stripAnsi(mirrored)).toBe('ABCDEF');
    expect(stripAnsi(hsl)).toBe('ABCDEF');
    resetNoColor();
  });
});

describe('barrel coverage — v1.6.0 re-exports', () => {
  it('exposes the Phase 7 meters + formatters from the main entry', async () => {
    const main = await import('../index.js');
    expect(typeof main.createETA).toBe('function');
    expect(typeof main.createThroughput).toBe('function');
    expect(typeof main.createLiveRegion).toBe('function');
    expect(typeof main.formatBytes).toBe('function');
    expect(typeof main.formatCount).toBe('function');
    expect(typeof main.formatDuration).toBe('function');

    // Exercise them so the re-export lines are covered at runtime.
    expect(main.formatBytes(1536)).toBe('1.5 KB');
    expect(main.formatCount(1500)).toBe('1.5K');
    expect(main.formatDuration(1500)).toBe('1.5s');

    const eta = main.createETA({ total: 10 });
    eta.update(5);
    expect(eta.progress()).toBe(0.5);

    const tp = main.createThroughput({ unit: 'ops' });
    tp.update(0);
    expect(typeof tp.format()).toBe('string');

    const region = main.createLiveRegion({ out: () => {} });
    region.render(['x']);
    region.done();
  });

  it('exposes the meters on the loader namespace', async () => {
    const main = await import('../index.js');
    expect(typeof main.loader.eta).toBe('function');
    expect(typeof main.loader.throughput).toBe('function');
    expect(typeof main.loader.liveRegion).toBe('function');
    expect(main.loader.eta).toBe(main.createETA);
  });

  it('exposes the new v1.6.0 gradient presets', async () => {
    const main = await import('../index.js');
    for (const name of ['viridis', 'plasma', 'pastel', 'cyberpunk', 'mono', 'mint', 'dusk', 'cotton']) {
      expect(typeof main.presets[name]).toBe('function');
    }
  });
});

describe('barrel coverage — v1.6.1 re-exports', () => {
  it('exposes progress groups + preset utilities from the main entry', async () => {
    const main = await import('../index.js');
    expect(typeof main.createProgressGroup).toBe('function');
    expect(typeof main.presetStops).toBe('function');
    expect(typeof main.hasPreset).toBe('function');

    // Exercise them so the re-export lines are covered.
    expect(main.hasPreset('viridis')).toBe(true);
    expect(Array.isArray(main.presetStops('plasma'))).toBe(true);

    const out: string[] = [];
    const g = main.createProgressGroup({ out: (s: string) => out.push(s) });
    g.add('x', 'X').update('x', 0.5);
    g.render();
    expect(out.length).toBeGreaterThan(0);
  });

  it('exposes the progress group on the loader namespace', async () => {
    const main = await import('../index.js');
    expect(typeof main.loader.group).toBe('function');
    expect(main.loader.group).toBe(main.createProgressGroup);
  });
});

describe('barrel coverage — v1.6.2 re-exports', () => {
  it('exposes dithering, balanced wrap, and math helpers from the main entry', async () => {
    const main = await import('../index.js');
    // Fase 3
    expect(Array.isArray(main.DITHER_ALGORITHMS)).toBe(true);
    expect(main.DITHER_ALGORITHMS).toContain('atkinson');
    // Fase 4
    expect(typeof main.balancedWrap).toBe('function');
    expect(main.balancedWrap('one two three four', 8).length).toBeGreaterThan(1);
    // Math helpers
    expect(typeof main.median).toBe('function');
    expect(typeof main.variance).toBe('function');
    expect(typeof main.stddev).toBe('function');
    expect(typeof main.percentile).toBe('function');
    expect(typeof main.quantize).toBe('function');
    expect(typeof main.catmullRom).toBe('function');
    expect(typeof main.gaussian).toBe('function');
    // Exercise them so the re-export lines are covered
    expect(main.median([1, 2, 3])).toBe(2);
    expect(main.variance([2, 4, 4, 4, 5, 5, 7, 9])).toBe(4);
    expect(main.stddev([2, 4, 4, 4, 5, 5, 7, 9])).toBe(2);
    expect(main.percentile([1, 2, 3, 4, 5], 50)).toBe(3);
    expect(main.quantize(7, 5)).toBe(5);
    expect(main.catmullRom(0, 10, 20, 30, 0)).toBe(10);
    expect(main.gaussian(0, 0, 1)).toBe(1);
  });
});

describe('barrel coverage — v1.6.3 re-exports', () => {
  it('exposes contrast/a11y helpers and gradientScale from the main entry', async () => {
    const main = await import('../index.js');
    // Fase 1 — contrast
    expect(typeof main.relativeLuminance).toBe('function');
    expect(typeof main.contrastRatio).toBe('function');
    expect(typeof main.readableTextColor).toBe('function');
    expect(typeof main.meetsContrast).toBe('function');
    // Fase 2 — gradientScale
    expect(typeof main.gradientScale).toBe('function');
    // Exercise them so the re-export lines are covered
    expect(main.contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(21, 1);
    expect(main.gradientScale(['#ff0000', '#0000ff'], 3)).toHaveLength(3);
  });

  it('animations refactor preserves the public API (v1.6.3 split)', async () => {
    const anim = await import('../animations/index.js');
    // Public exports unchanged after the internal/types/effects/composition split
    expect(typeof anim.canAnimate).toBe('function');
    expect(typeof anim.resetCursorRefCount).toBe('function');
    expect(typeof anim.animate).toBe('object');
    expect(typeof anim.default).toBe('object');
    // The 14 namespace methods still present
    const methods = [
      'typewriter', 'fadeIn', 'fadeOut', 'slide', 'pulse', 'wave', 'glitch',
      'reveal', 'sequence', 'chain', 'parallel', 'delay', 'shake', 'countUp',
    ];
    for (const m of methods) {
      expect(typeof (anim.animate as Record<string, unknown>)[m]).toBe('function');
    }
  });
});

describe('barrel coverage — v1.6.4 re-exports', () => {
  it('exposes createTimer and image protocol detection from the main entry', async () => {
    const main = await import('../index.js');
    // Fase 7 — timer
    expect(typeof main.createTimer).toBe('function');
    const t = main.createTimer();
    expect(t.elapsed()).toBe(0);
    expect(typeof main.loader.timer).toBe('function');
    expect(main.loader.timer).toBe(main.createTimer);
    // Fase 8 — image protocol
    expect(typeof main.detectImageProtocol).toBe('function');
    expect(typeof main.supportsInlineImages).toBe('function');
    expect(typeof main.supportsKittyGraphics).toBe('function');
    expect(typeof main.supportsITermImages).toBe('function');
    expect(typeof main.supportsSixel).toBe('function');
    // Exercise so the re-export lines are covered
    expect(typeof main.detectImageProtocol()).toBe('string');
    expect(typeof main.supportsInlineImages()).toBe('boolean');
  });

  it('colors refactor preserves the public API (v1.6.4 internal split)', async () => {
    const colors = await import('../colors/index.js');
    // The suppression/level/cache API still comes through after moving the
    // shared core into ./internal
    for (const name of ['setNoColor', 'resetNoColor', 'isNoColor', 'colorLevel', 'clearColorCache', 'color', 'gradient', 'rainbow', 'presets', 'chain', 'compose', 'createGradient', 'animateGradient', 'gradientScale']) {
      expect((colors as Record<string, unknown>)[name]).toBeDefined();
    }
  });
});

describe('barrel coverage — v1.6.5 re-exports', () => {
  it('exposes new formatters and width detection from the main entry', async () => {
    const main = await import('../index.js');
    // Fase 7 — formatters
    expect(typeof main.formatPercent).toBe('function');
    expect(typeof main.formatRate).toBe('function');
    expect(main.formatPercent(0.5)).toBe('50%');
    expect(main.formatRate(1024 * 1024)).toBe('1.0 MB/s');
    // Fase 8 — width detection
    expect(typeof main.stringWidth).toBe('function');
    expect(typeof main.isFullWidth).toBe('function');
    expect(typeof main.isCombining).toBe('function');
    expect(typeof main.isEmoji).toBe('function');
    expect(main.stringWidth('中')).toBe(2);
    expect(main.isFullWidth('中')).toBe(true);
    expect(main.isEmoji('😀')).toBe(true);
    expect(main.isCombining('\u200D')).toBe(true);
  });

  it('exposes EMA smoothing on createETA', async () => {
    const main = await import('../index.js');
    const eta = main.createETA({ total: 100, smoothing: 'ema' });
    expect(typeof eta.rate).toBe('function');
    expect(eta.progress()).toBe(0);
  });
});

describe('barrel coverage — v1.6.6 re-exports', () => {
  it('exposes charts and new easings from the main entry', async () => {
    const main = await import('../index.js');
    // Fase 10 — charts
    expect(typeof main.sparkline).toBe('function');
    expect(typeof main.bar).toBe('function');
    expect(typeof main.histogram).toBe('function');
    expect([...main.sparkline([0, 4, 8], { min: 0, max: 8 })]).toHaveLength(3);
    expect(main.bar(1, { width: 4 })).toBe('████');
    // Fase 6 — easings
    expect(typeof main.steps).toBe('function');
    expect(typeof main.stepStart).toBe('function');
    expect(typeof main.stepEnd).toBe('function');
    expect(typeof main.smoothStep).toBe('function');
    expect(typeof main.smootherStep).toBe('function');
    expect(main.steps(4)(0.5)).toBe(0.5);
    expect(main.smoothStep(0.5)).toBeCloseTo(0.5, 10);
  });

  it('exposes the chart namespace on the default export', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { chart: Record<string, unknown> }).chart;
    expect(typeof ns.sparkline).toBe('function');
    expect(typeof ns.bar).toBe('function');
    expect(typeof ns.histogram).toBe('function');
  });
});

describe('barrel coverage — v1.6.7 re-exports', () => {
  it('exposes renderImageAuto, cubicBezier, and createCounter from the main entry', async () => {
    const main = await import('../index.js');
    // Universal image render
    expect(typeof main.renderImageAuto).toBe('function');
    const px = [[{ r: 10, g: 20, b: 30 }, { r: 40, g: 50, b: 60 }]];
    const r = main.renderImageAuto(px, { method: 'ascii', asciiWidth: 4 });
    expect(r.method).toBe('ascii');
    // Fase 6 — cubicBezier
    expect(typeof main.cubicBezier).toBe('function');
    expect(main.cubicBezier(0, 0, 1, 1)(0.5)).toBeCloseTo(0.5, 3);
    // Fase 7 — counter
    expect(typeof main.createCounter).toBe('function');
    const c = main.createCounter();
    c.tick(3);
    expect(c.total()).toBe(3);
  });
});

describe('barrel coverage — v1.7.0 re-exports', () => {
  it('exposes perceptual quantization, spline gradient, screen, and stopwatch', async () => {
    const main = await import('../index.js');
    // Fase 12 — perceptual quantizer
    expect(typeof main.oklabDistance).toBe('function');
    expect(typeof main.rgbTo256Perceptual).toBe('function');
    expect(typeof main.nearestPerceptual).toBe('function');
    expect(main.rgbTo256Perceptual(128, 64, 32)).toBeGreaterThanOrEqual(16);
    // Fase 6 — spline gradient
    expect(typeof main.gradientColorSpline).toBe('function');
    const stops = [{ r: 255, g: 0, b: 0 }, { r: 0, g: 255, b: 0 }, { r: 0, g: 0, b: 255 }];
    expect(main.gradientColorSpline(stops, 0)).toEqual({ r: 255, g: 0, b: 0 });
    // Fase 5 — managed screen
    expect(typeof main.createScreen).toBe('function');
    expect(main.SCREEN_SEQUENCES.enterAlt).toContain('1049h');
    const scr = main.createScreen({ out: () => {}, installSignalHandlers: false });
    expect(scr.isActive()).toBe(false);
    // Fase 7 — stopwatch
    expect(typeof main.createStopwatch).toBe('function');
    const sw = main.createStopwatch();
    sw.lap('x');
    expect(sw.laps()).toHaveLength(1);
    expect(typeof main.loader.stopwatch).toBe('function');
  });
});

describe('barrel coverage — v1.7.1 re-exports', () => {
  it('exposes lineChart from the main entry (Fase 10)', async () => {
    const main = await import('../index.js');
    expect(typeof main.lineChart).toBe('function');
    // Exercise so the re-export line is covered, not just referenced.
    const out = main.lineChart([0, 1, 2, 3], { width: 6, height: 3 });
    expect(typeof out).toBe('string');
    expect(out.split('\n')).toHaveLength(3);
  });

  it('exposes lineChart on the chart namespace of the default export', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { chart: Record<string, unknown> }).chart;
    expect(typeof ns.lineChart).toBe('function');
    expect((ns.lineChart as typeof main.lineChart)([0, 5, 2])).toEqual(
      main.lineChart([0, 5, 2]),
    );
  });

  it('exposes font cell-aspect helpers from the main entry (Fase 8)', async () => {
    const main = await import('../index.js');
    expect(typeof main.cellAspectRatio).toBe('function');
    expect(typeof main.aspectScale).toBe('function');
    expect(main.DEFAULT_CELL_ASPECT).toBe(0.5);
    // Exercise so the re-export lines are covered.
    expect(main.cellAspectRatio()).toBe(0.5);
    expect(main.cellAspectRatio({ ratio: 0.6 })).toBe(0.6);
    expect(main.aspectScale(0.5)).toEqual({ sx: 1, sy: 2 });
  });
});

describe('barrel coverage — v1.7.2 re-exports', () => {
  it('exposes the fuzzy matchers from the main entry (Fase 11)', async () => {
    const main = await import('../index.js');
    expect(typeof main.fuzzyDistance).toBe('function');
    expect(typeof main.fuzzyMatch).toBe('function');
    expect(typeof main.fuzzyScore).toBe('function');
    expect(typeof main.fuzzySearch).toBe('function');
    // Exercise so the re-export lines are covered, not just referenced.
    expect(main.fuzzyDistance('confg', 'config file')).toBe(1);
    expect(main.fuzzyMatch('comit', 'commit')).toBe(true);
    expect(main.fuzzyScore('git', 'github')).toBe(1);
    expect(main.fuzzySearch('comit', ['commit', 'config']).map((r) => r.value)).toEqual(['commit']);
  });

  it('exposes the fuzzy namespace on the default export', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { fuzzy: Record<string, unknown> }).fuzzy;
    expect(typeof ns.distance).toBe('function');
    expect(typeof ns.match).toBe('function');
    expect(typeof ns.score).toBe('function');
    expect(typeof ns.search).toBe('function');
    expect((ns.distance as typeof main.fuzzyDistance)('git', 'github')).toBe(0);
  });

  it('exposes lineChart antialias through the main entry (Fase 10 improvement)', async () => {
    const main = await import('../index.js');
    const aa = main.lineChart([0, 1, 2, 3, 4], { width: 8, height: 4, antialias: true });
    expect(typeof aa).toBe('string');
    expect(aa.split('\n')).toHaveLength(4);
  });
});

describe('barrel coverage — v1.7.3 re-exports', () => {
  it('exposes keyframes, interpolateSpline, keyframeStep from the main entry (Fase 6)', async () => {
    const main = await import('../index.js');
    expect(typeof main.keyframes).toBe('function');
    expect(typeof main.interpolateSpline).toBe('function');
    expect(typeof main.keyframeStep).toBe('function');
    // Exercise so the re-export lines are covered, not just referenced.
    expect(main.interpolateSpline([0, 100, 0], 0.5)).toBeCloseTo(100, 9);
    const updates: number[] = [];
    await main.keyframes({ frames: [0, 50, 100], reducedMotion: true, onUpdate: (v) => updates.push(v as number) });
    expect(updates).toEqual([100]);
  });

  it('exposes keyframe helpers on the tween namespace of the default export', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { tween: Record<string, unknown> }).tween;
    expect(typeof ns.keyframes).toBe('function');
    expect(typeof ns.interpolateSpline).toBe('function');
    expect(typeof ns.keyframeStep).toBe('function');
    expect((ns.interpolateSpline as typeof main.interpolateSpline)([10, 20], 0.5)).toBe(15);
  });
});

describe('barrel coverage — v1.7.4 re-exports', () => {
  it('exposes ditherColor from the main entry (Fase 12)', async () => {
    const main = await import('../index.js');
    expect(typeof main.ditherColor).toBe('function');
    const pal = [{ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }];
    const img = [[{ r: 128, g: 128, b: 128 }, { r: 200, g: 200, b: 200 }]];
    const out = main.ditherColor(img, pal, { metric: 'rgb' });
    expect(out).toHaveLength(1);
    expect(out[0]).toHaveLength(2);
  });

  it('registers stucki and burkes in DITHER_ALGORITHMS (Fase 3)', async () => {
    const main = await import('../index.js');
    expect(main.DITHER_ALGORITHMS).toContain('stucki');
    expect(main.DITHER_ALGORITHMS).toContain('burkes');
  });
});

describe('barrel coverage — v1.7.5 re-exports', () => {
  it('exposes the ecc / Reed-Solomon API from the main entry (Fase 12)', async () => {
    const main = await import('../index.js');
    expect(typeof main.reedSolomonEncode).toBe('function');
    expect(typeof main.rsGeneratorPoly).toBe('function');
    expect(typeof main.gfMul).toBe('function');
    expect(typeof main.gfPow).toBe('function');
    // Exercise so the re-export lines are covered.
    const data = [0x10, 0x20, 0x0c, 0x56, 0x61, 0x80,
      0xec, 0x11, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11];
    expect(main.reedSolomonEncode(data, 10)).toEqual(
      [0xa5, 0x24, 0xd4, 0xc1, 0xed, 0x36, 0xc7, 0x87, 0x2c, 0x55],
    );
    expect(main.gfMul(1, 42)).toBe(42);
  });

  it('exposes the ecc namespace on the default export', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { ecc: Record<string, unknown> }).ecc;
    expect(typeof ns.reedSolomonEncode).toBe('function');
    expect(typeof ns.rsGeneratorPoly).toBe('function');
    expect(typeof ns.gfMul).toBe('function');
    expect(typeof ns.gfPow).toBe('function');
    expect((ns.gfPow as typeof main.gfPow)(2, 8)).toBe(0x1d);
  });
});

describe('barrel coverage — v1.7.6 re-exports', () => {
  it('exposes topoSort / tryTopoSort / CycleError from the main entry (Fase 13)', async () => {
    const main = await import('../index.js');
    expect(typeof main.topoSort).toBe('function');
    expect(typeof main.tryTopoSort).toBe('function');
    expect(typeof main.CycleError).toBe('function');
    // Exercise so the re-export lines are covered.
    expect(main.topoSort(['render', 'layout'], [{ before: 'layout', after: 'render' }]))
      .toEqual(['layout', 'render']);
    expect(main.tryTopoSort(['x', 'y'], [{ before: 'x', after: 'y' }, { before: 'y', after: 'x' }]))
      .toBeNull();
  });

  it('exposes the dag namespace on the default export', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { dag: Record<string, unknown> }).dag;
    expect(typeof ns.topoSort).toBe('function');
    expect(typeof ns.tryTopoSort).toBe('function');
    expect((ns.topoSort as typeof main.topoSort)(['a', 'b'], [])).toEqual(['a', 'b']);
  });

  it('exposes createETA linear smoothing through the main entry (Fase 7)', async () => {
    const main = await import('../index.js');
    const eta = main.createETA({ total: 100, smoothing: 'linear' });
    eta.update(10);
    expect(eta.rate()).toBe(0); // one sample → 0
  });
});

describe('barrel coverage — v1.7.7 re-exports', () => {
  it('exposes diffRow / diffRowCost from the main entry (Fase 9)', async () => {
    const main = await import('../index.js');
    expect(typeof main.diffRow).toBe('function');
    expect(typeof main.diffRowCost).toBe('function');
    // Exercise so the re-export lines are covered.
    expect(main.diffRow('the quick brown fox', 'the slow  brown fox'))
      .toEqual([{ col: 4, text: 'slow ' }]);
    expect(main.diffRowCost('aXbbY', 'a_bb_', { moveCost: 7 })).toBe(11);
  });

  it('exposes the diff namespace on the default export', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { diff: Record<string, unknown> }).diff;
    expect(typeof ns.diffRow).toBe('function');
    expect(typeof ns.diffRowCost).toBe('function');
    expect((ns.diffRow as typeof main.diffRow)('abc', 'abc')).toEqual([]);
  });

  it('exposes wrapAnsi hyphenation through the main entry (Fase 4)', async () => {
    const main = await import('../index.js');
    expect(main.wrapAnsi('superlongword', 6, { hyphenate: true }))
      .toEqual(['super-', 'longw-', 'ord']);
  });
});

describe('barrel coverage — v1.8.0 re-exports', () => {
  it('exposes the screen buffer API from the main entry (Fase 9)', async () => {
    const main = await import('../index.js');
    expect(typeof main.createScreenBuffer).toBe('function');
    expect(typeof main.renderFrame).toBe('function');
    expect(typeof main.renderFrameCost).toBe('function');
    const b = main.createScreenBuffer(4, 1);
    b.text(0, 0, 'abcd');
    expect(main.renderFrame(['    '], b.rows())).toBe('\x1b[1;1Habcd');
    expect(main.renderFrameCost(['abcd'], ['abcd'])).toBe(0);
  });

  it('exposes the pipeline API from the main entry (Fase 13)', async () => {
    const main = await import('../index.js');
    expect(typeof main.createPipeline).toBe('function');
    const out = await main.createPipeline<number>()
      .use({ name: 'x', run: (n: number) => n + 1 })
      .run(1);
    expect(out).toBe(2);
  });

  it('exposes buffer and pipeline namespaces on the default export', async () => {
    const main = await import('../index.js');
    const d = main.default as { buffer: Record<string, unknown>; pipeline: Record<string, unknown> };
    expect(typeof d.buffer.renderFrame).toBe('function');
    expect(typeof d.buffer.createScreenBuffer).toBe('function');
    expect(typeof d.pipeline.create).toBe('function');
  });

  it('registers sierra-lite in the dither set (Fase 3)', async () => {
    const main = await import('../index.js');
    expect(main.DITHER_ALGORITHMS).toContain('sierra-lite');
  });
});

describe('barrel coverage — v1.8.1 re-exports', () => {
  it('exposes detectCapabilities from the main entry (Fase 8)', async () => {
    const main = await import('../index.js');
    expect(typeof main.detectCapabilities).toBe('function');
    const caps = main.detectCapabilities();
    expect(['none', 'basic', '256', 'truecolor']).toContain(caps.colorDepth);
    expect(typeof caps.isTTY).toBe('boolean');
  });

  it('exposes compositeLayers from the main entry (Fase 9)', async () => {
    const main = await import('../index.js');
    expect(typeof main.compositeLayers).toBe('function');
    expect(main.compositeLayers([{ content: ['ab'] }], 2, 1)).toEqual(['ab']);
  });

  it('exposes compositeLayers on the buffer namespace', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { buffer: Record<string, unknown> }).buffer;
    expect(typeof ns.compositeLayers).toBe('function');
  });
});

describe('barrel coverage — v1.9.0 re-exports', () => {
  it('exposes parseKey / parseMouse from the main entry (Fase 9)', async () => {
    const main = await import('../index.js');
    expect(typeof main.parseKey).toBe('function');
    expect(typeof main.parseMouse).toBe('function');
    expect(main.parseKey('\x1b[1;5C')).toMatchObject({ name: 'right', ctrl: true });
    expect(main.parseMouse('\x1b[<0;10;5M')).toMatchObject({ x: 10, y: 5, button: 'left', action: 'down' });
    expect(main.parseMouse('q')).toBeNull();
  });

  it('exposes the input namespace on the default export', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { input: Record<string, unknown> }).input;
    expect(typeof ns.parseKey).toBe('function');
    expect(typeof ns.parseMouse).toBe('function');
  });

  it('detectCapabilities reports terminal columns/rows (Fase 8 complete)', async () => {
    const main = await import('../index.js');
    const caps = main.detectCapabilities();
    expect(caps.columns).toBeGreaterThan(0);
    expect(caps.rows).toBeGreaterThan(0);
  });
});

describe('barrel coverage — v1.9.1 re-exports', () => {
  it('exposes matchKey from the main entry and input namespace (Fase 9)', async () => {
    const main = await import('../index.js');
    expect(typeof main.matchKey).toBe('function');
    expect(main.matchKey(main.parseKey('\x03'), 'ctrl+c')).toBe(true);
    expect(main.matchKey(main.parseKey('q'), 'ctrl+c')).toBe(false);
    const ns = (main.default as { input: Record<string, (...a: unknown[]) => unknown> }).input;
    expect(typeof ns.matchKey).toBe('function');
  });

  it('exposes supportsHyperlinks and the hyperlinks capability (Fase 8)', async () => {
    const main = await import('../index.js');
    expect(typeof main.supportsHyperlinks).toBe('function');
    expect(typeof main.supportsHyperlinks()).toBe('boolean');
    expect(typeof main.detectCapabilities().hyperlinks).toBe('boolean');
  });
});

describe('barrel coverage — v1.9.3 re-exports', () => {
  it('exposes splitSequences, parseKeys and createKeymap from the main entry', async () => {
    const main = await import('../index.js');

    expect(main.splitSequences('\x1b[A\x1b[B')).toEqual(['\x1b[A', '\x1b[B']);
    expect(main.parseKeys('\x1b[A\x03').map((k) => k.name)).toEqual(['up', 'c']);

    let hit = 0;
    const keys = main.createKeymap().bind('ctrl+c', () => hit++);
    expect(keys.handle(main.parseKey('\x03'))).toBe(true);
    expect(hit).toBe(1);
  });

  it('exposes them on the input namespace too', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { input: Record<string, unknown> }).input;
    expect(typeof ns.splitSequences).toBe('function');
    expect(typeof ns.parseKeys).toBe('function');
    expect(typeof ns.createKeymap).toBe('function');
  });
});

describe('barrel coverage — v1.10.0 re-exports', () => {
  it('exposes the QR API from the main entry (Fase 12)', async () => {
    const main = await import('../index.js');
    expect(typeof main.encodeQR).toBe('function');
    expect(typeof main.renderQR).toBe('function');
    expect(typeof main.qrCapacity).toBe('function');
    // Exercise so the re-export lines are covered.
    const qr = main.encodeQR('HELLO', { level: 'L', mask: 2 });
    expect(qr.size).toBe(21);
    expect(qr.version).toBe(1);
    expect(main.qrCapacity(1, 'L', 'byte')).toBe(17);
    expect(main.renderQR(qr).length).toBeGreaterThan(0);
  });

  it('exposes the qr namespace on the default export', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { qr: Record<string, unknown> }).qr;
    expect(typeof ns.encode).toBe('function');
    expect(typeof ns.render).toBe('function');
    expect(typeof ns.capacity).toBe('function');
    expect((ns.capacity as typeof main.qrCapacity)(2, 'M', 'numeric')).toBe(63);
  });

  it('exposes the barcode API from the main entry (Fase 12)', async () => {
    const main = await import('../index.js');
    expect(typeof main.encodeBarcode).toBe('function');
    expect(typeof main.encodeCode128).toBe('function');
    expect(typeof main.encodeEAN13).toBe('function');
    expect(typeof main.renderBarcode).toBe('function');
    expect(typeof main.ean13CheckDigit).toBe('function');
    expect(typeof main.FNC1).toBe('string');
    // Exercise so the re-export lines are covered.
    expect(main.encodeCode128('A').width).toBe(3 * 11 + 13);
    expect(main.encodeEAN13('978020137962').text).toBe('9780201379624');
    expect(main.ean13CheckDigit('400638133393')).toBe(1);
    expect(main.encodeBarcode('4006381333931', { format: 'ean13' }).width).toBe(95);
    expect(main.renderBarcode('A', { height: 2, text: false }).split('\n')).toHaveLength(2);
    expect([main.FNC1, main.FNC2, main.FNC3, main.FNC4].join('')).toHaveLength(4);
  });

  it('exposes the barcode namespace on the default export', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { barcode: Record<string, unknown> }).barcode;
    expect(typeof ns.encode).toBe('function');
    expect(typeof ns.code128).toBe('function');
    expect(typeof ns.ean13).toBe('function');
    expect(typeof ns.render).toBe('function');
    expect(typeof ns.checkDigit).toBe('function');
    expect((ns.checkDigit as typeof main.ean13CheckDigit)('978020137962')).toBe(4);
  });

  it('exposes the Sixel encoder from the main entry (Fase 12)', async () => {
    const main = await import('../index.js');
    expect(typeof main.encodeSixel).toBe('function');
    expect(typeof main.encodeSixelDetailed).toBe('function');
    // Exercise so the re-export lines are covered.
    const grid = [[{ r: 255, g: 0, b: 0 }, { r: 0, g: 0, b: 255 }]];
    const out = main.encodeSixel(grid);
    expect(out.startsWith('\x1bP')).toBe(true);
    expect(out.endsWith('\x1b\\')).toBe(true);
    const detail = main.encodeSixelDetailed(grid);
    expect(detail.width).toBe(2);
    expect(detail.bands).toBe(1);
    expect(detail.palette).toHaveLength(2);
  });

  it('exposes the sixel namespace on the default export', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { sixel: Record<string, unknown> }).sixel;
    expect(typeof ns.encode).toBe('function');
    expect(typeof ns.encodeDetailed).toBe('function');
    expect((ns.encode as typeof main.encodeSixel)([[{ r: 0, g: 0, b: 0 }]])).toContain('\x1bP');
  });

  it('exposes medianCutPalette and createPaletteMapper (Fase 12)', async () => {
    const main = await import('../index.js');
    expect(typeof main.medianCutPalette).toBe('function');
    expect(typeof main.createPaletteMapper).toBe('function');
    const grid = [[{ r: 255, g: 0, b: 0 }, { r: 0, g: 255, b: 0 }, { r: 0, g: 0, b: 255 }]];
    const palette = main.medianCutPalette(grid, { maxColors: 2 });
    expect(palette.length).toBeLessThanOrEqual(2);
    const map = main.createPaletteMapper(main.medianCutPalette(grid, { maxColors: 3 }));
    expect(map.size).toBe(3);
    expect(map({ r: 250, g: 5, b: 5 })).toBeGreaterThanOrEqual(0);
  });

  it('exposes medianCutPalette on the ascii namespace', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { ascii: Record<string, unknown> }).ascii;
    expect(typeof ns.medianCutPalette).toBe('function');
  });

  it('exposes DEFLATE and the checksums from the main entry (Fase 12)', async () => {
    const main = await import('../index.js');
    for (const name of ['deflate', 'deflateRaw', 'inflate', 'inflateRaw', 'crc32', 'adler32']) {
      expect(typeof (main as unknown as Record<string, unknown>)[name]).toBe('function');
    }
    const data = new TextEncoder().encode('barrel coverage'.repeat(20));
    expect([...main.inflate(main.deflate(data))]).toEqual([...data]);
    expect([...main.inflateRaw(main.deflateRaw(data))]).toEqual([...data]);
    expect(main.crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
    expect(main.adler32(new TextEncoder().encode('abc'))).toBe(0x024d0127);
  });

  it('exposes the compress namespace on the default export', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { compress: Record<string, unknown> }).compress;
    for (const name of ['deflate', 'deflateRaw', 'inflate', 'inflateRaw', 'crc32', 'adler32']) {
      expect(typeof ns[name]).toBe('function');
    }
    expect((ns.crc32 as typeof main.crc32)(new Uint8Array(0))).toBe(0);
  });

  it('exposes PNG and the vendor protocols from the main entry (Fase 12)', async () => {
    const main = await import('../index.js');
    expect(typeof main.encodePNG).toBe('function');
    expect(typeof main.decodePNG).toBe('function');
    expect(typeof main.encodeKittyImage).toBe('function');
    expect(typeof main.encodeITerm2Image).toBe('function');
    expect(typeof main.base64Encode).toBe('function');
    const grid = [[{ r: 10, g: 20, b: 30 }, { r: 200, g: 100, b: 0 }]];
    const file = main.encodePNG(grid);
    const back = main.decodePNG(file);
    expect(back.width).toBe(2);
    expect(back.pixels[0]?.[1]).toEqual({ r: 200, g: 100, b: 0 });
    expect(main.encodeKittyImage(grid).startsWith('\x1b_G')).toBe(true);
    expect(main.encodeITerm2Image(grid).startsWith('\x1b]1337;File=')).toBe(true);
    expect(main.base64Encode(new TextEncoder().encode('ab'))).toBe('YWI=');
  });

  it('exposes the png and protocols namespaces on the default export', async () => {
    const main = await import('../index.js');
    const dflt = main.default as {
      png: Record<string, unknown>;
      protocols: Record<string, unknown>;
    };
    expect(typeof dflt.png.encode).toBe('function');
    expect(typeof dflt.png.decode).toBe('function');
    expect(typeof dflt.protocols.kitty).toBe('function');
    expect(typeof dflt.protocols.iterm2).toBe('function');
    expect(typeof dflt.protocols.base64).toBe('function');
    expect((dflt.protocols.base64 as typeof main.base64Encode)(new Uint8Array([97]))).toBe('YQ==');
  });

  it('exposes the JPEG decoder from the main entry (Fase 12)', async () => {
    const main = await import('../index.js');
    expect(typeof main.decodeJPEG).toBe('function');
    const ns = (main.default as { jpeg: Record<string, unknown> }).jpeg;
    expect(typeof ns.decode).toBe('function');
    // Exercise the re-export: a file with no SOI must be named as such.
    expect(() => main.decodeJPEG(new Uint8Array([1, 2, 3, 4])))
      .toThrow(/ANSIMAX_JPEG_SIGNATURE/);
    expect(() => (ns.decode as typeof main.decodeJPEG)(new Uint8Array([1, 2])))
      .toThrow(/ANSIMAX_JPEG_SIGNATURE/);
  });

  it('exposes the Fase 10 chart types from the main entry', async () => {
    const main = await import('../index.js');
    expect(typeof main.barChart).toBe('function');
    expect(typeof main.areaChart).toBe('function');
    expect(typeof main.heatmap).toBe('function');
    expect(typeof main.pieChart).toBe('function');
    expect(typeof main.scatterPlot).toBe('function');
    expect(typeof main.boxPlot).toBe('function');
    expect(typeof main.boxStats).toBe('function');
    expect(typeof main.candlestick).toBe('function');
    expect(typeof main.createStreamChart).toBe('function');
    expect(typeof main.composePlots).toBe('function');
    // Exercise so the re-export lines are covered.
    expect(main.barChart([1, 2], { height: 2, gap: 0 }).split('\n')).toHaveLength(2);
    expect(main.areaChart([1, 2], { width: 2, height: 2 }).split('\n')).toHaveLength(2);
    expect(main.heatmap([[0, 1]], { cellWidth: 1 })).toHaveLength(2);
    expect(main.pieChart([{ value: 1 }], { radius: 5, legend: false }).split('\n')).toHaveLength(5);
    expect(main.scatterPlot([[0, 0], [1, 1]], { width: 4, height: 2 }).split('\n')).toHaveLength(2);
    expect(main.boxStats([1, 2, 3]).median).toBe(2);
    expect(main.boxPlot([1, 2, 3], { width: 10 })).toHaveLength(10);
    expect(main.candlestick([{ open: 1, high: 2, low: 0, close: 2 }], { height: 3 }))
      .toHaveLength(3 + 2); // 3 rows, 2 newlines, 1 column
    expect(main.createStreamChart({ width: 3 }).push(1).length).toBe(1);
    expect(main.composePlots([{ content: 'a' }, { content: 'b' }], { gap: 1 })).toBe('a b');
  });

  it('exposes minMax from the main entry', async () => {
    // Reading a re-export is what runs its getter, so a symbol nothing reads
    // through the barrel is a symbol nothing proves is wired up.
    const main = await import('../index.js');
    expect(typeof main.minMax).toBe('function');
    expect(main.minMax([3, -1, 7, 2])).toEqual([-1, 7]);
    // Non-finite values are skipped, and an all-non-finite series is [0, 0].
    expect(main.minMax([Number.NaN, 5, Number.POSITIVE_INFINITY, 1])).toEqual([1, 5]);
    expect(main.minMax([Number.NaN])).toEqual([0, 0]);
    expect(main.minMax([])).toEqual([0, 0]);
    // The whole point of it: no spread, so a series far past the argument
    // limit does not blow the stack the way Math.min(...values) does.
    const huge = new Array(400_000);
    for (let i = 0; i < huge.length; i++) huge[i] = (i % 977) - 400;
    expect(main.minMax(huge)).toEqual([-400, 576]);

    // The math helpers are named exports only — the default export carries
    // feature namespaces (color, chart, prompts, …), not a math one.
    expect(main.minMax([2, 2, 2])).toEqual([2, 2]);
  });

  it('exposes the Fase 11 prompts from the main entry', async () => {
    const main = await import('../index.js');
    for (const name of ['textPrompt', 'passwordPrompt', 'numberPrompt', 'confirmPrompt',
      'datePrompt', 'filePrompt', 'formPrompt', 'wizardPrompt', 'runSession',
      'passwordStrength', 'formatISODate', 'formatTime', 'wasCancelled', 'wasBack'] as const) {
      expect(typeof main[name]).toBe('function');
    }
    expect(typeof main.PROMPT_CANCELLED).toBe('symbol');
    expect(typeof main.PROMPT_BACK).toBe('symbol');
    expect(main.PROMPT_BACK).not.toBe(main.PROMPT_CANCELLED);
    // Exercise the re-exports rather than only asserting their type.
    expect(main.formatISODate(new Date(2026, 10, 28))).toBe('2026-11-28');
    expect(main.formatTime(new Date(2026, 10, 28, 7, 5))).toBe('07:05');
    expect(main.passwordStrength('aaa').score).toBeLessThan(2);
    expect(main.wasCancelled(main.PROMPT_CANCELLED)).toBe(true);
    expect(main.wasBack(main.PROMPT_BACK)).toBe(true);
    // The composers resolve without I/O when there is nothing to ask.
    await expect(main.formPrompt([])).resolves.toEqual({});
    await expect(main.wizardPrompt([])).resolves.toEqual({});
  });

  it('exposes the Fase 11 prompts on the prompts namespace of the default export', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { prompts: Record<string, unknown> }).prompts;
    for (const name of ['text', 'password', 'number', 'confirm', 'date', 'file',
      'form', 'wizard', 'strength', 'formatISODate', 'formatTime',
      'wasCancelled', 'wasBack']) {
      expect(typeof ns[name]).toBe('function');
    }
    expect(ns.CANCELLED).toBe(main.PROMPT_CANCELLED);
    expect(ns.BACK).toBe(main.PROMPT_BACK);
    expect((ns.formatISODate as typeof main.formatISODate)(new Date(2024, 1, 29)))
      .toBe('2024-02-29');
    expect((ns.strength as typeof main.passwordStrength)('Tr0ub4dor&3xyz').score)
      .toBeGreaterThan(2);
    await expect((ns.form as typeof main.formPrompt)([])).resolves.toEqual({});
  });

  it('exposes the Fase 10 charts on the chart namespace of the default export', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { chart: Record<string, unknown> }).chart;
    for (const name of ['barChart', 'areaChart', 'heatmap', 'pieChart', 'scatterPlot',
      'boxPlot', 'boxStats', 'candlestick', 'createStreamChart', 'composePlots']) {
      expect(typeof ns[name]).toBe('function');
    }
    expect((ns.boxStats as typeof main.boxStats)([1, 2, 3, 4, 5]).q3).toBe(4);
  });
});

describe('barrel coverage — v1.10.2 re-exports (Phase 9, the TUI framework)', () => {
  it('exports every reactive primitive and tree function by name', async () => {
    const main = await import('../index.js');
    for (const name of ['signal', 'computed', 'effect', 'onCleanup', 'untrack',
      'batch', 'flushEffects', 'layoutTree', 'nodeAt', 'walkSpecs', 'createApp']) {
      expect(typeof (main as unknown as Record<string, unknown>)[name]).toBe('function');
    }
  });

  it('runs a whole reactive round trip through the barrel', async () => {
    const main = await import('../index.js');
    const n = main.signal(1);
    const doubled = main.computed(() => n.get() * 2);
    const seen: number[] = [];
    const stop = main.effect(() => { seen.push(doubled.get()); });
    main.batch(() => { n.set(2); n.set(3); });
    expect(seen).toEqual([2, 6]);
    main.untrack(() => n.get());
    main.flushEffects();
    stop();

    const laid = main.layoutTree(
      { id: 'root', view: () => 'hi' }, { width: 4, height: 2 }, null,
    );
    expect(laid.lines).toEqual(['hi']);
    expect(main.nodeAt(laid.nodes, 0, 0)?.spec.id).toBe('root');
    const visited: (string | undefined)[] = [];
    main.walkSpecs({ id: 'root' }, (spec) => visited.push(spec.id));
    expect(visited).toEqual(['root']);
  });

  it('exposes the Fase 9 framework on the tui namespace of the default export', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { tui: Record<string, unknown> }).tui;
    for (const name of ['app', 'signal', 'computed', 'effect', 'onCleanup', 'untrack',
      'batch', 'flush', 'layout', 'nodeAt', 'walk']) {
      expect(typeof ns[name]).toBe('function');
    }
    expect(ns.app).toBe(main.createApp);
    expect(ns.layout).toBe(main.layoutTree);
    expect(ns.flush).toBe(main.flushEffects);

    // and it actually runs an app, with no terminal in sight: with no TTY it
    // renders one frame and resolves, the way the prompts resolve a default
    let written = '';
    const app = (ns.app as typeof main.createApp)({
      input: { isTTY: false, on: () => {}, removeListener: () => {} },
      output: { write: (chunk: string) => { written += chunk; } },
      width: 20, height: 2,
      root: { view: () => 'from the namespace' },
    });
    expect(app.frame()).toEqual(['from the namespace']);
    await expect(app.done).resolves.toBeUndefined();
    expect(written).toBe('from the namespace\n');
  });

  it('exports the onCleanup hook so a component can register teardown', async () => {
    const main = await import('../index.js');
    const n = main.signal(0);
    const torn: number[] = [];
    const stop = main.effect(() => {
      const value = n.get();
      main.onCleanup(() => torn.push(value));
    });
    n.set(1);
    main.flushEffects();
    expect(torn).toEqual([0]);
    stop();
    expect(torn).toEqual([0, 1]);
  });
});

describe('barrel coverage — v1.10.3 re-exports', () => {
  it('exports the windowing helpers by name and on the tui namespace', async () => {
    const main = await import('../index.js');
    expect(typeof main.viewport).toBe('function');
    expect(typeof main.scrollbar).toBe('function');

    const window = main.viewport({ total: 100, height: 10, cursor: 50 });
    expect(window).toMatchObject({ start: 41, end: 51, size: 10, total: 100 });
    expect(main.scrollbar(window, 10)).toEqual({ start: 4, size: 1 });

    const ns = (main.default as { tui: Record<string, unknown> }).tui;
    expect(ns.viewport).toBe(main.viewport);
    expect(ns.scrollbar).toBe(main.scrollbar);
  });

  it('exposes the Fase 13 plugin surface on the plugins namespace', async () => {
    const main = await import('../index.js');
    const ns = (main.default as { plugins: Record<string, unknown> }).plugins;
    expect(Object.keys(ns).sort()).toEqual(
      // v1.11.0 added discover/load, which closed the phase.
      ['animations', 'apply', 'discover', 'fonts', 'load', 'registry', 'themes'],
    );
    expect(ns.apply).toBe(main.applyPlugin);
    expect(ns.registry).toBe(main.createRegistry);
    expect(ns.fonts).toBe(main.fonts);
    expect(ns.animations).toBe(main.animations);
    expect(ns.themes).toBe(main.pluginThemes);
  });
});

describe('barrel coverage — v1.10.3 Phase 14', () => {
  it('exports the solver surface, including the relation names', async () => {
    const main = await import('../index.js');
    expect(main.Relation).toEqual({ Eq: '==', Le: '<=', Ge: '>=' });
    expect(main.Strength.Required).toBeGreaterThan(main.Strength.Strong);
    expect(main.Strength.Strong).toBeGreaterThan(main.Strength.Medium);
    expect(main.Strength.Medium).toBeGreaterThan(main.Strength.Weak);

    const width = main.variable('width');
    const solver = main.createSolver();
    solver.add(main.constrain(width, main.Relation.Ge, 20));
    solver.add(main.constrain(width, main.Relation.Eq, 5, main.strength(0, 0, 1)));
    solver.update();
    expect(width.value).toBe(20);

    const ns = (main.default as { solver: Record<string, unknown> }).solver;
    expect(Object.keys(ns).sort()).toEqual(
      ['constrain', 'create', 'minus', 'sizes', 'strength', 'sum', 'times', 'variable'],
    );
    expect(ns.create).toBe(main.createSolver);
    expect(ns.sizes).toBe(main.solveSizes);
    expect(ns.sum).toBe(main.exprSum);
  });
});

describe('barrel coverage — v1.10.4', () => {
  it('exports the Phase 9 scroll surface', async () => {
    const main = await import('../index.js');
    const prev = ['one', 'two', 'three', 'four'];
    const next = ['two', 'three', 'four', 'five'];
    expect(main.scrollPlan(prev, next)).toEqual({ shift: 1, matched: 3 });
    expect(main.applyScroll(prev, 1)).toEqual(['two', 'three', 'four', '']);
    expect(main.scrollEscape(0, 3, 1)).toBe('\x1b[1;4r\x1b[1S\x1b[r');

    const ns = (main.default as { buffer: Record<string, unknown> }).buffer;
    expect(ns.scrollPlan).toBe(main.scrollPlan);
    expect(ns.applyScroll).toBe(main.applyScroll);
    expect(ns.scrollEscape).toBe(main.scrollEscape);
  });

  it('exports the Phase 10 axis surface', async () => {
    const main = await import('../index.js');
    expect(main.axisTicks(0, 82).ticks).toEqual([0, 20, 40, 60, 80]);
    expect(main.formatTick(1.5, 2)).toBe('1.50');
    expect(main.withAxes(['..'], { min: 0, max: 1 })[0]).toBe('1 ┤..');

    const ns = (main.default as { chart: Record<string, unknown> }).chart;
    expect(ns.axisTicks).toBe(main.axisTicks);
    expect(ns.formatTick).toBe(main.formatTick);
    expect(ns.withAxes).toBe(main.withAxes);
  });

  it('exports the Phase 14 bus and router', async () => {
    const main = await import('../index.js');
    const bus = main.createEventBus();
    let got: unknown = null;
    bus.on('ping', (payload) => { got = payload; });
    expect(bus.emit('ping', 42)).toBe(1);
    expect(got).toBe(42);
    expect(typeof main.BUS_ABORTED).toBe('symbol');

    const router = main.createRouter([{ path: '/' }, { path: '/a/:id' }]);
    expect(router.push('/a/7')).toBe(true);
    expect(router.current.get()?.params).toEqual({ id: '7' });

    const ns = (main.default as { tui: Record<string, unknown> }).tui;
    expect(ns.bus).toBe(main.createEventBus);
    expect(ns.router).toBe(main.createRouter);
  });
});

describe('barrel coverage — v1.11.0', () => {
  it('exports the closed-form spring', async () => {
    const main = await import('../index.js');
    expect(main.springTerms({ stiffness: 100, damping: 20 }).regime).toBe('critical');
    expect(main.springAt(0, { from: 7, to: 100 }).position).toBe(7);
    expect(main.springDuration({ from: 3, to: 3 })).toBe(0);
    const s = main.createSpring({ from: 0, to: 10, now: 0 });
    expect(s.value(0)).toBe(0);

    const ns = (main.default as { tween: Record<string, unknown> }).tween;
    expect(ns.springAt).toBe(main.springAt);
    expect(ns.springDuration).toBe(main.springDuration);
    expect(ns.springTerms).toBe(main.springTerms);
    expect(ns.createSpring).toBe(main.createSpring);
  });

  it('exports alignment ranking', async () => {
    const main = await import('../index.js');
    expect(main.alignScore('cfg', 'config.json').matched).toBe(true);
    expect(main.alignPositions('cfg', 'config.json')).toEqual([0, 3, 5]);

    const ns = (main.default as { fuzzy: Record<string, unknown> }).fuzzy;
    expect(ns.align).toBe(main.alignScore);
    expect(ns.alignPositions).toBe(main.alignPositions);
    // v1.11.2 — the weights, on the named export and on the namespace
    expect(main.ALIGN_DEFAULTS.match).toBe(16);
    expect(Object.isFrozen(main.ALIGN_DEFAULTS)).toBe(true);
    expect(ns.alignDefaults).toBe(main.ALIGN_DEFAULTS);

    // v1.12.0 — Phase 15: interaction and the widget gallery
    for (const name of [
      'createGestureTracker', 'createScrollable', 'reportChange',
      'createDataTable', 'createTextArea', 'createTabs', 'createModal',
      'createCommandPalette',
      'applySelection', 'clipboardEscape', 'isSelectionEmpty',
      'normalizeSelection', 'selectionSpans', 'selectionText',
    ] as const) {
      expect(typeof (main as Record<string, unknown>)[name]).toBe('function');
    }
    const tui = main.default.tui as Record<string, unknown>;
    expect(tui.gestures).toBe(main.createGestureTracker);
    expect(tui.scrollable).toBe(main.createScrollable);
    expect(tui.table).toBe(main.createDataTable);
    expect(tui.textarea).toBe(main.createTextArea);
    expect(tui.tabs).toBe(main.createTabs);
    expect(tui.modal).toBe(main.createModal);
    expect(tui.palette).toBe(main.createCommandPalette);
  });

  it('exports the v1.12.1 input layer and the tree widget', async () => {
    const main = await import('../index.js');
    for (const name of ['createInputReader', 'createTree'] as const) {
      expect(typeof (main as Record<string, unknown>)[name]).toBe('function');
    }
    const tui = main.default.tui as Record<string, unknown>;
    expect(tui.tree).toBe(main.createTree);
    const input = main.default.input as Record<string, unknown>;
    expect(input.reader).toBe(main.createInputReader);

    // And they work through the barrel, not merely exist on it.
    const reader = main.createInputReader();
    expect(reader.feed('\x1b[')).toEqual([]);
    expect(reader.feed('A')).toEqual([{ type: 'key', key: expect.objectContaining({ name: 'up' }) }]);

    const tree0 = main.createTree({
      roots: [{ id: 'a', label: 'a', children: [{ id: 'a/b', label: 'b' }] }],
      height: 4,
      width: 12,
    });
    expect(tree0.value.id).toBe('a');
    tree0.expand('a');
    expect(tree0.rows).toBe(2);
  });

  it('exports the v1.13.0 layout engine', async () => {
    const main = await import('../index.js');
    for (const name of ['solveLayout', 'drawChrome', 'fitToBox'] as const) {
      expect(typeof (main as Record<string, unknown>)[name]).toBe('function');
    }
    const tui = main.default.tui as Record<string, unknown>;
    expect(tui.solveLayout).toBe(main.solveLayout);
    expect(tui.drawChrome).toBe(main.drawChrome);
    expect(tui.fitToBox).toBe(main.fitToBox);
    expect(typeof tui.usesSizing).toBe('function');
    expect(typeof tui.edgesOf).toBe('function');
    expect(typeof tui.borderStyleOf).toBe('function');
    expect(typeof tui.fixedOf).toBe('function');
    expect(typeof tui.fractionOf).toBe('function');

    // And they work through the barrel, not merely exist on it.
    const solved = main.solveLayout(
      {
        spec: { layout: 'columns' },
        children: [
          { spec: { width: 10 }, children: [], intrinsic: { width: 0, height: 0 } },
          { spec: { width: '1fr' }, children: [], intrinsic: { width: 0, height: 0 } },
        ],
        intrinsic: { width: 0, height: 0 },
      },
      { width: 30, height: 4 },
    );
    expect(solved[1]?.box.width).toBe(10);
    expect(solved[2]?.box.width).toBe(20);
    expect(main.drawChrome(['hi'], { width: 6, height: 3 }, { border: true })[0]).toBe('┌────┐');
    expect(main.fitToBox(['a', 'b', 'c'], { width: 1, height: 2 }, { overflow: 'hidden' }))
      .toEqual(['a', 'b']);
  });

  it('exports the v1.13.0 controls and form', async () => {
    const main = await import('../index.js');
    for (const name of [
      'createCheckbox', 'createSwitch', 'createRadioGroup', 'createSlider', 'createForm',
    ] as const) {
      expect(typeof (main as Record<string, unknown>)[name]).toBe('function');
    }
    expect(typeof main.validators.required).toBe('function');

    const tui = main.default.tui as Record<string, unknown>;
    expect(tui.checkbox).toBe(main.createCheckbox);
    expect(tui.switch).toBe(main.createSwitch);
    expect(tui.radioGroup).toBe(main.createRadioGroup);
    expect(tui.slider).toBe(main.createSlider);
    expect(tui.form).toBe(main.createForm);
    expect(tui.validators).toBe(main.validators);

    // And they work through the barrel.
    const agree = main.createCheckbox({ label: 'Agree' });
    const form = main.createForm({
      fields: [{ name: 'agree', widget: agree, validate: main.validators.required('Needed') }],
    });
    expect(form.submit()).toBe(false);
    expect(form.errorOf('agree')).toBe('Needed');
    agree.set(true);
    expect(form.submit()).toBe(true);
  });

  it('exports the layout primitives from the main barrel too', async () => {
    // The tui barrel has had these since 1.13.0; the main barrel re-exports
    // them so `import { edgesOf } from 'ansimax'` works, which is where anyone
    // writing a custom container reaches first.
    const main = await import('../index.js');
    expect(main.usesSizing({ width: 4 })).toBe(true);
    expect(main.usesSizing({ padding: 1, children: [{}] })).toBe(true);
    expect(main.usesSizing({})).toBe(false);
    expect(main.edgesOf(1)).toEqual({ top: 1, right: 1, bottom: 1, left: 1 });
    expect(main.borderStyleOf(true)).toBe('single');
    expect(main.fixedOf(7)).toBe(7);
    expect(main.fractionOf('2fr')).toBe(2);
  });

  it('exports the v1.13.0 gallery', async () => {
    const main = await import('../index.js');
    for (const name of [
      'createLogView', 'createSplit', 'createStatusBar', 'createToasts',
      'createMenu', 'createMenuBar',
    ] as const) {
      expect(typeof (main as Record<string, unknown>)[name]).toBe('function');
    }
    const tui = main.default.tui as Record<string, unknown>;
    expect(tui.logView).toBe(main.createLogView);
    expect(tui.split).toBe(main.createSplit);
    expect(tui.statusBar).toBe(main.createStatusBar);
    expect(tui.toasts).toBe(main.createToasts);
    expect(tui.menu).toBe(main.createMenu);
    expect(tui.menuBar).toBe(main.createMenuBar);

    // And they work through the barrel.
    const log = main.createLogView({ height: 2, width: 8 });
    log.append('one', 'two', 'three');
    expect(log.render().map((r) => r.trimEnd())).toEqual(['two', 'three']);
    expect(main.createSplit({ total: 20, at: 8, min: 2 }).sizes())
      .toEqual({ first: 8, second: 11, divider: 1 });
    expect(main.createStatusBar({ left: ['a'] }).render(3)).toBe('a  ');
    expect(main.createToasts({ now: () => 0 }).show('hi')).toBe(1);
    const menu = main.createMenu({ items: [{ id: 'a', label: 'A' }] });
    menu.openAt();
    expect(menu.open).toBe(true);
    expect(main.createMenuBar({ menus: [{ id: 'm', label: 'M' }] }).render(4)).toBe(' M  ');
  });

  it('exports the layout helpers from the tui barrel and its namespace', async () => {
    const mod = await import('../tui/index.js');
    // Both ways in: the named re-export and the namespace object.
    expect(mod.usesSizing({ width: 4 })).toBe(true);
    expect(mod.usesSizing({})).toBe(false);
    expect(mod.edgesOf([1, 2])).toEqual({ top: 1, right: 2, bottom: 1, left: 2 });
    expect(mod.borderStyleOf(true)).toBe('single');
    expect(mod.fixedOf(12)).toBe(12);
    expect(mod.fractionOf('3fr')).toBe(3);
    expect(mod.tui.usesSizing).toBe(mod.usesSizing);
    expect(mod.tui.solveLayout).toBe(mod.solveLayout);
    expect(mod.tui.drawChrome).toBe(mod.drawChrome);
    expect(mod.tui.fitToBox).toBe(mod.fitToBox);

    // The gallery's named re-exports, which are a separate binding from the
    // namespace object's.
    expect(typeof mod.createLogView).toBe('function');
    expect(typeof mod.createSplit).toBe('function');
    expect(typeof mod.createStatusBar).toBe('function');
    expect(typeof mod.createToasts).toBe('function');
    expect(typeof mod.createMenu).toBe('function');
    expect(typeof mod.createMenuBar).toBe('function');
    expect(typeof mod.createCheckbox).toBe('function');
    expect(typeof mod.createSwitch).toBe('function');
    expect(typeof mod.createRadioGroup).toBe('function');
    expect(typeof mod.createSlider).toBe('function');
    expect(typeof mod.createForm).toBe('function');
    expect(typeof mod.validators.required).toBe('function');
  });

  it('exports the Phase 14 devtools and stylesheet', async () => {
    const main = await import('../index.js');
    const dev = main.createInspector();
    expect(dev.last).toBeNull();
    const sheet = main.createStyleSheet({ '*': { bold: true } });
    expect(sheet.resolve({ type: 'x' })).toEqual({ bold: true });
    expect(main.applyStyle('x', {})).toBe('x');
    expect([...main.INHERITED]).toEqual(['color', 'bg', 'dim']);

    const ns = (main.default as { tui: Record<string, unknown> }).tui;
    expect(ns.inspector).toBe(main.createInspector);
    expect(ns.styles).toBe(main.createStyleSheet);
    expect(ns.applyStyle).toBe(main.applyStyle);
  });

  it('exports plugin discovery', async () => {
    const main = await import('../index.js');
    expect(main.PLUGIN_KEYWORD).toBe('ansimax-plugin');
    const found = main.discoverPlugins({
      roots: ['mods'],
      listDir: () => ['ansimax-plugin-x'],
      readText: () => JSON.stringify({
        name: 'ansimax-plugin-x',
        keywords: ['ansimax-plugin'],
        ansimax: { plugin: './p.js' },
      }),
    });
    const manifest = found.plugins[0];
    expect(manifest?.name).toBe('ansimax-plugin-x');
    expect(main.loadPlugin(manifest as NonNullable<typeof manifest>, () => ({ themes: {} })).name)
      .toBe('ansimax-plugin-x');

    const ns = (main.default as { plugins: Record<string, unknown> }).plugins;
    expect(ns.discover).toBe(main.discoverPlugins);
    expect(ns.load).toBe(main.loadPlugin);
  });
});

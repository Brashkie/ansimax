# Ansimax — Configuration and errors

[← Back to the README](../README.md)

---

## ⚙️ Configuration

Global config affects every module that respects it (colors, themes, animation speed, etc.):

```js
import { configure, getConfig, withConfig, onConfigKeyChange } from 'ansimax';

configure({
  colorMode:      'auto',     // 'none' | 'basic' | '256' | 'truecolor' | 'auto'
  animationSpeed: 'normal',   // 'slow' | 'normal' | 'fast' | 'instant'
  theme:          'dracula',  // any registered theme
  reducedMotion:  false,
});

// Listen for changes (per-key — avoids over-firing)
const off = onConfigKeyChange('theme', (newTheme, oldTheme) => {
  console.log(`Theme: ${oldTheme} → ${newTheme}`);
});

// Temporary override + auto-restore on completion or throw
await withConfig({ animationSpeed: 'fast' }, async () => {
  // ...your fast-mode code here...
});

// Strict mode catches config typos
// configure({ unknwnKey: 'x' }, { strict: true });  // throws RangeError
```

---

## ⚠️ Error codes

Several ansimax functions throw `Error` / `TypeError` / `RangeError` for invalid input.
Catching by error code is the **stable, recommended** way to handle them programmatically — message text may evolve, but `.code` values are guaranteed semver-stable.

```js
import { themes, ascii, parseFiglet } from 'ansimax';

try {
  themes.use('inexistent-theme');
} catch (e) {
  if (e.code === 'ANSIMAX_UNKNOWN_THEME') {
    themes.use('dracula');  // fallback
  } else {
    throw e;  // re-throw unexpected errors
  }
}
```

### All error codes

| Code | Thrown by | Type | When |
|---|---|---|---|
| `ANSIMAX_INVALID_THEME` | `themes.register` | `TypeError` | Theme value is not a plain object |
| `ANSIMAX_INVALID_THEME_NAME` | `themes.register` | `TypeError` | Theme has missing/empty `name` |
| `ANSIMAX_UNKNOWN_THEME` | `themes.use`, `themeRules`, `createApp` | `RangeError` | Requested theme name not registered |
| `ANSIMAX_INVALID_FONT_NAME` | `ascii.registerFont` | `TypeError` | Empty or non-string font name |
| `ANSIMAX_RESERVED_FONT_NAME` | `ascii.registerFont` | `Error` | Overwriting built-in font without `{ force: true }` |
| `ANSIMAX_INVALID_FIGLET_INPUT` | `parseFiglet` | `TypeError` | Non-string or empty `.flf` content |
| `ANSIMAX_INVALID_FIGLET_HEADER` | `parseFiglet` | `TypeError` | First line is not a valid FIGfont header |
| `ANSIMAX_INVALID_FIGLET_HEIGHT` | `parseFiglet` | `TypeError` | Header declared zero/negative height |
| `ANSIMAX_GRID_AREA` | `layoutTree`, `createApp` | `RangeError` | A child names a grid area its parent does not have |
| `ANSIMAX_GIF_INPUT` | `decodeGIF` | `TypeError` | Not a `Uint8Array` |
| `ANSIMAX_GIF_SIGNATURE` | `decodeGIF` | `RangeError` | The file is not a GIF |
| `ANSIMAX_GIF_EMPTY` | `decodeGIF` | `RangeError` | There is not one whole frame in it |
| `ANSIMAX_GIF_TOO_LARGE` | `decodeGIF` | `RangeError` | More pixels in all than `maxPixels` |
| `ANSIMAX_IMAGE_SOURCE` | `createImage` | `TypeError` | Neither a path, nor bytes, nor pixels |
| `ANSIMAX_IMAGE_FORMAT` | `createImage` | `RangeError` | A file that is not a PNG, a JPEG or a GIF |
| `ANSIMAX_PILOT_KEY` | `createPilot` | `RangeError` | `press` was given a name that is no key |
| `ANSIMAX_PILOT_NODE` | `createPilot` | `RangeError` | A click names a node that is not in the tree |
| `ANSIMAX_TABS_TEXT` | `createTabs().setTabs` | `TypeError` | A node was added to tabs that were created with text only |
| `ANSIMAX_FILE_NO_FS` | `filePrompt`, `createDirectoryTree` | `Error` | There is no `node:fs` here and no `readDir` was given |

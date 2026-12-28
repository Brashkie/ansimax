# Ansimax — Examples

[← Back to the README](../README.md)

---

## 📚 Examples

These examples ship in the npm package and are runnable directly. Find them in [`/examples`](../examples) once you install:

| File | What it demonstrates |
|---|---|
| `01-quick-smoke.ts` | Quick smoke test — verifies every major import works |
| `02-colors-gradients.ts` | Every color fn, gradient types, presets, compose, chain API |
| `03-ascii-banners.ts` | Banners (`big`/`small`), 6 box styles, dividers, logo composer |
| `04-trees.ts` | Tree builder + plain-data API, 4 styles, palettes, algorithms (walk/find/map/filter) |
| `05-components.ts` | Tables, badges, status, sections, columns, timelines, progress bars |
| `06-pixel-art.ts` | Sprites, custom canvas, gradient rects with dither, transforms (flip/rotate) |
| `07-animations.ts` | typewriter, fadeIn/Out, slide, pulse, wave, glitch, reveal |
| `08-loaders.ts` | spinner styles, animated progress, hierarchical tasks, countdown |
| `09-themes.ts` | All 8 built-in themes, listeners, custom theme registration, per-instance isolation |
| `10-everything.ts` | Comprehensive showcase — every module exercised in one cohesive demo |
| `gallery/index.mjs` | Every widget, live, with the mouse and every theme |
| `gallery/scenes.mjs` | The code of each of those screens |
| `arcade/index.mjs` | Anime, games, landscapes, effects and letters that move — [see them](arcade.md) |
| `arcade/play.mjs` | Your own PNG, JPEG, GIF or video, playing in the terminal |
| `arcade/anime.mjs` | Four pieces of anime, and a character to draw with |
| `arcade/ascii.mjs` | Four animations made of letters and dots |
| `arcade/scenes.mjs` | The code of each one, drawn with `createStage` |
| `all-in-one.mjs` | Full demo in **ESM** (plain JS with `import`) — no TypeScript needed |
| `all-in-one.cjs` | Full demo in **CommonJS** (plain JS with `require`) — no TypeScript needed |

Run any example with:
```bash
# TypeScript examples
npx tsx examples/10-everything.ts

# Plain JS — ESM
node examples/all-in-one.mjs

# Plain JS — CommonJS
node examples/all-in-one.cjs
```

Snippets by module, to copy: [TypeScript](examples-ts.md) · [ESM](examples-mjs.md) · [CommonJS](examples-cjs.md) · [a complete app](showcase.md).

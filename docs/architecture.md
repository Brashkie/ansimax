# Ansimax — Architecture and ecosystem

How the package is laid out, and the companion packages planned around it.
Moved out of the README in v1.11.0 so the front page stays readable; nothing
here changed.

[← Back to the README](../README.md)

---

## 🏗️ Project Structure

```
ansimax/
├── src/
│   ├── animations/     Typewriter, fade, slide, pulse, wave, glitch, reveal
│   ├── ascii/          Banners, boxes, figlet fonts
│   ├── barcode/        Code 128 and EAN-13
│   ├── buffer/         Virtual screen buffer + z-index layer compositing
│   ├── charts/         Sparklines, bars, braille lines, and the Phase 10 set
│   ├── colors/         Color rendering + gradient engine + Oklab
│   ├── components/     Tables, badges, status, timelines, menus
│   ├── dag/            Topological sort (Kahn) + cycle diagnostics
│   ├── deflate/        DEFLATE, zlib, CRC-32 and Adler-32, from scratch
│   ├── diff/           Line and intra-row damage diffing, under a byte-cost model
│   ├── ecc/            Reed-Solomon over GF(2^8)
│   ├── frames/         Sequenced playback + live renderer + morph
│   ├── fuzzy/          Myers bit-parallel Levenshtein + Gotoh alignment ranking
│   ├── images/         Sprites, canvas, dithering, PNG, JPEG, protocols
│   ├── input/          Key/mouse sequence parsing + keymap dispatch
│   ├── json/           Pretty-printer with cycle handling
│   ├── loaders/        Spinners, progress, tasks, meters, ETA
│   ├── logger/         Levelled logger with themed output
│   ├── markdown/       Terminal markdown + syntax highlighting
│   ├── panels/         Split layouts
│   ├── pipeline/       Plugin stages run in dependency order
│   ├── plugins/        Contribution registries + discovery + capability providers
│   ├── prompts/        Text, password, number, confirm, date, file, forms
│   ├── qr/             QR encoder (all 40 versions, 4 ECC levels, 8 masks)
│   ├── screen/         Cursor and screen control
│   ├── solver/         Cassowary constraint solver + panel sizing
│   ├── sixel/          Sixel encoder (the open DEC inline-image format)
│   ├── themes/         Theme system + 8 built-ins
│   ├── trees/          Tree builder + algorithms
│   ├── tui/            Signals, component tree, app loop, router, bus, inspector, styles
│   ├── tween/          Easings, keyframe splines, the closed-form spring
│   ├── utils/          ANSI primitives, width machinery, the painter, math toolkit
│   └── configure.ts    Global config + subscribers
├── bench/              Zero-dependency benchmark harness + baseline
├── examples/           24 examples (TS) + 2 (JS — ESM & CJS)
└── src/__tests__/      80 test suites, 5,633 tests
```

---

## 🧩 Ecosystem packages

The **ansimax ecosystem** is structured in two tiers — companion packages that extend the core, and independent evolutions that target different platforms.

### `@ansimax/*` — Companion packages

Scoped packages that extend `ansimax` without breaking its zero-dependency promise. Each is published independently but shares ansimax's philosophy and naming.

| Package | Status | Description |
|---|:-:|---|
| `ansimax` | ✅ stable | Terminal-rendering core. Zero dependencies. |
| `@ansimax/image` | 🟡 planned | Image-to-ASCII loader — PNG/JPEG/WebP from file/buffer/URL |
| `@ansimax/cli` | 🟡 planned | Standalone binary — `npx @ansimax/cli demo`, font browser, image converter |
| `@ansimax/fonts` | 🟡 planned | 250+ figlet `.flf` fonts pre-bundled, ready to use |
| `@ansimax/sprites` | 🔴 future | Curated sprite library (animals, UI icons, technical diagrams) |
| `@ansimax/video` | 🔴 future | Video frame extraction → ASCII playback |
| `@ansimax/themes-extra` | 🔴 future | Community-contributed themes pack |

**How they connect:**

```
                ┌─────────────────────────────┐
                │   ansimax  (zero deps)      │  ← core, you always install
                │   • colors, ASCII, panels   │
                │   • types: PixelGrid, etc.  │
                └────────────┬────────────────┘
                             │ peer dependency
        ┌────────────────────┼────────────────────┐
        ▼                    ▼                    ▼
  @ansimax/image      @ansimax/cli         @ansimax/fonts
  (deps: jimp)        (binary)             (data only)
```

Each companion declares `"ansimax": "^X.Y.Z"` as `peerDependency` — semver-coordinated, never duplicated, never out of sync.

### `ansimax-*` — Independent evolutions

Standalone projects that build **alongside** ansimax for different platforms. Not companions — these are separate identities with their own scope and release cycle.

| Package | Status | Description |
|---|:-:|---|
| `ansimax-engine` | 🔴 future | **Rust + TS rewrite** of the rendering hot path. Native performance via napi-rs. Same API surface as `ansimax`. Named for what it is rather than where it sits: `-native` reads as mobile after React Native, and a name that ranks (`-pro`, `-advanced`) ages backwards the day the faster one becomes the normal one. |
| `ansimax-web` | 🔴 future | **Browser rendering** layer. ANSI → HTML/CSS conversion + canvas rendering. For demos, docs sites, web terminals. |

**Sub-ecosystems**: each of these can have their own scoped sub-packages (`@ansimax-engine/image`, `@ansimax-web/canvas`, etc.) over time.

### Why two naming conventions?

Industry convention used by many mature ecosystems (Babel, Vue, Webpack, etc.):

- **`@scope/*`** = "same project family, coordinated release, same team"
- **`name-*`** = "inspired by / works alongside, independent identity"

By using both, ansimax signals:
- The **core** (`ansimax`) stays small, zero-dep, focused on terminal rendering
- The **ecosystem** (`@ansimax/*`) grows around it as opt-in extensions
- **Evolutions** (`ansimax-engine`, `ansimax-web`) explore different platforms without compromising the core

> 💡 **Coming soon**: When `@ansimax/image` or similar packages are released, this section will link to them. Want one of these built sooner? [Open an issue](https://github.com/Brashkie/ansimax/issues) to vote.

---


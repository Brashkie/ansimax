# Ansimax — Roadmap

Every phase, item by item, with the version each one shipped in.

[← Back to the README](../README.md)

---


Ansimax is being built toward a **full terminal rendering platform** — a Node-native answer to what Python developers get from `rich` + `textual` combined, with Node-specific improvements where it matters.

The roadmap intentionally targets — and aims to surpass — gaps that even mature Python TUI libraries haven't fully solved: live-diff renderers, animated gradients, terminal image protocols, and a true reactive layer.

It is worth naming where the comparison cuts the other way. Phase 15 closed in v1.12.0 — full mouse reporting, gestures, a selection model, and a data table, text area, tabs, modal and command palette — so the gap is no longer that the furniture does not exist. It is that **Textual's gallery is still far broader**, and that Textual can serve the same application to a browser, which ansimax cannot do at all. v1.12.1 added a tree view, which was the most conspicuous omission, and brought the input layer up to the kitty keyboard protocol and bracketed paste — but a tree is one widget, not a gallery. The second of those is an ecosystem package rather than a phase, for the reason given under Phase 15.

### ✅ Phase 1 — Core foundation
- [x] Styling engine — ANSI 16 / 256 / truecolor with adaptive fallback
- [x] Hex + RGB helpers with clamping and validation
- [x] `NO_COLOR` / `FORCE_COLOR` env support + non-TTY auto-detection
- [x] `AbortSignal` integration across animations and loaders
- [x] `compose()` style stacking with single-reset emission
- [x] Bounded LRU escape cache (512 entries, packed-RGB keyed)
- [x] Custom preset registry (`registerPreset`, `listPresets`)

### ✅ Phase 2 — Gradient engine
- [x] Linear gradients (multi-stop)
- [x] Rainbow + 6 built-in presets
- [x] Radial gradients (in `gradientRect`)
- [x] Diagonal gradients
- [x] Arbitrary-angle gradients
- [x] Bayer 4×4 dithering for smooth tonal transitions; **Bayer 8×8** (`dither: 'bayer8'`) for finer-grain banding control (v1.7.5)
- [x] Single-stop UX (CSS-style behavior)
- [x] **Animated gradients** — color flow over time with `animateGradient()` (v1.2.0)
- [x] **Gradient interpolation curves** — `linear` / `ease-in` / `ease-out` / `ease-in-out` / `cubic-bezier` / custom (v1.2.0)
- [x] **Conic gradients** — radial sweep with `style: 'conic'` (v1.2.0)
- [x] **Mirror gradients** — symmetric `A→B→C→B→A` fill via `mirror` (v1.4.13)
- [x] **Interpolation space** — `rgb` / `hsl` / `oklab` color-space blending (v1.4.13)
- [x] **16 named gradient presets** — `viridis`, `plasma`, `pastel`, `cyberpunk`, and more (v1.6.0)
- [x] **`presetStops()` + `gradientRect({ preset })`** — reuse named preset colors anywhere (v1.6.1)
- [x] **`gradientScale()`** — sample a gradient into N discrete palette colors (v1.6.3)

### ✅ Phase 3 — ASCII engine
- [x] Block fonts (`big`, `small`)
- [x] Banner with gradient + alignment + per-char coloring
- [x] Box drawing (6 border styles)
- [x] Divider with style variants
- [x] Logo composer (gradient + box wrapping)
- [x] Custom font registry (`registerFont`, `hasFont`, `listFonts`)
- [x] Stream API (`ascii.stream()` with AbortSignal)
- [x] **Image → ASCII** converter — `ascii.fromImage()` with luminance mapping (v1.2.5)
- [x] **Color ASCII** rendering — preserve image colors via `color: true` (v1.2.5)
- [x] **Image dithering** — Floyd-Steinberg error diffusion (v1.2.5)
- [x] **7 dithering algorithms** — Floyd-Steinberg, Atkinson, JJN, Sierra (v1.6.2); Stucki, Burkes (v1.7.4); Sierra-Lite (v1.8.0)
- [x] **Face-optimized ASCII** — histogram stretching for portraits (v1.2.5)
- [x] **Figlet font support** — `.flf` parser + renderer (`parseFiglet` + `ascii.figletText`) (v1.2.5)
- [x] **Edge detection** — Sobel operator integrated in `fromImage` (v1.2.5, bonus)
- [x] **ASCII ramp registry** — `registerAsciiRamp` + named presets (v1.4.13)

### ✅ Phase 4 — Terminal UI primitives
- [x] Tables (irregular rows, multi-line cells, ANSI-aware)
- [x] Boxes with multiple styles
- [x] Status messages + badges (with border option)
- [x] Timelines with done/pending states
- [x] Interactive menus (single + multi-select)
- [x] Columns layout (truncate/wrap overflow)
- [x] Sections (gradient headers with auto-width)
- [x] Trees (collapsible, max-depth, cycle-safe)
- [x] **Panels** — split layouts: `hsplit`, `vsplit` with alignment + nesting (v1.3.0)
- [x] **Balanced table wrap** — minimum-raggedness word wrap for even cell lines (v1.6.2); **hyphenated wrap** for over-long words (`wrapAnsi(text, width, { hyphenate: true })`) (v1.7.7)
- [x] **JSON/YAML pretty-printing** — colored, depth-limit, circular-safe (v1.3.0)
- [x] **Grid system** — CSS Grid-inspired: `colSpan`, `rowSpan` (mark-and-pack), `flow`, `cellWidth`/`cellHeight`, and `gridAreas` template areas (v1.4.1–v1.4.4)
- [x] **Markdown rendering** — headings (ATX + setext), lists (nested + task lists), code blocks, tables, blockquotes, inline styles, CommonMark escapes, autolinks, reference links, footnotes, HTML blocks (v1.4.0–v1.4.11)
- [x] **Markdown theme registry** — custom palettes via `registerMarkdownTheme` (v1.4.11)
- [x] **Syntax highlighting** — built-in grammars for JS/TS/JSON/Bash with aliases (v1.4.5)
- [x] **Constraint-based layout** — `createSolver`: Cassowary's incremental simplex, with required / strong / medium / weak strengths as symbolic weights. Declare relations (`a == b`, `sidebar >= 20`, `left == total × 0.3`) and the solver finds the assignment that holds every required one and misses the soft ones by as little as it can; `edit` + `suggest` make a resize a few pivots rather than a re-solve. `solveSizes` is the shortcut for a strip of panels. Validated against brute-force linear optimization on 120 random systems (v1.10.3)
- [x] **Layouts** — CSS Grid (`grid`/`gridAreas`) + flexbox-style flow (`flex` with justify + grow, v1.4.7)
- [x] **Logging integration** — createLogger with levels, fields, child loggers, transports + console/pino/winston shims (v1.4.12)

### ✅ Phase 5 — Cursor & screen control
- [x] Cursor visibility, save/restore, positioning, line navigation
- [x] Screen clearing (line, area, full)
- [x] Reference-counted cursor (overlapping calls safe)
- [x] Crash-safe restore (exit/SIGINT/SIGTERM handlers)
- [x] Terminal hyperlinks (OSC 8)
- [x] Window title (OSC 2)
- [x] Bell (BEL)
- [x] **Managed alternate screen** — `createScreen` (alt buffer, guaranteed restore on crash) — TUI foundation (v1.7.0)

### ✅ Phase 6 — Animation engine
- [x] Typewriter, fadeIn, fadeOut, slide, pulse, wave, glitch, reveal
- [x] All `AbortSignal`-aware
- [x] `reducedMotion` mode for accessibility
- [x] Frame morph (text → text interpolation, cinematic decryption)
- [x] `parallel()` with timeout
- [x] Signal propagation to nested animations
- [x] **Easing functions library** (31 standard easings: cubic, elastic, bounce, back) (v1.3.5)
- [x] **Animation composition** (`parallel + sequence + delay` DSL) (v1.5.0)
- [x] **Spring physics** animations (`react-spring` style) (v1.5.0)
- [x] **Tween engine** (interpolate any value type) (v1.5.0)
- [x] **Springs solved rather than stepped** — `springAt` is the closed form of `m·x″ + c·x′ + k·x = 0`: three regimes by damping ratio, each with its own exact formula, so motion is frame-rate independent and answerable. The integrator it replaced had a defect no tuning would have found — the frame interval never divides a fixed 1/240 s timestep, so the accumulator over-ran by a different amount at each rate and **every spring ran 22.5% fast at the default 60 fps**. Checked against RK4 integration of the same equation: agreement to 2.8e-13 relative. `springDuration` says how long before it starts, `createSpring` retargets mid-flight carrying the exact velocity, `springTerms` exposes ω₀ and ζ (v1.11.0)
- [x] **Keyframe spline tween** — `keyframes` / `interpolateSpline` glide through N waypoints on a Catmull-Rom C¹ spline (continuous velocity across every frame) (v1.7.3)

### ✅ Phase 7 — Progress ecosystem
- [x] Spinners (11 styles) with color + AbortSignal
- [x] Animated progress bars
- [x] Multi-task runners (sequential + parallel)
- [x] Countdown timers
- [x] Multi-spinner manager (stacked concurrent spinners)
- [x] Hierarchical tasks (parent + subtasks rollup)
- [x] **Live ETA estimation** — rolling average (v1.6.0); EMA smoothing (v1.6.5); least-squares **linear regression** smoothing (`smoothing: 'linear'`) (v1.7.6)
- [x] **Live refresh diff renderer** (no flicker, only redraw changed lines) (v1.6.0)
- [x] **Progress groups** (named groups with shared theme) (v1.6.1)
- [x] **Throughput meters** (bytes/sec, ops/sec with auto-scaling units) (v1.6.0)

### ✅ Phase 8 — Capability detection
- [x] TTY detection (auto-disable in pipes/CI)
- [x] `NO_COLOR` / `FORCE_COLOR` env support
- [x] Color depth detection (16 / 256 / truecolor)
- [x] CI provider detection (GitHub Actions, CircleCI, GitLab, Buildkite, Drone, Travis)
- [x] Terminal program detection (iTerm, vscode, WezTerm, Hyper, Apple_Terminal)
- [x] Windows Terminal detection (`WT_SESSION`)
- [x] **Unicode width detection** (CJK halfwidth/fullwidth, emoji clusters, ZWJ sequences) (v1.6.5)
- [x] **Image protocol detection** — *detection only*, not an encoder: reports which protocol the terminal advertises so callers can plug in their own; ansimax itself renders via the universal path (v1.6.4)
- [x] **Terminal capability database** — `detectCapabilities()` one consolidated snapshot (TTY, CI + provider, colorDepth, program, Windows Terminal, image protocol, cell aspect, **columns/rows** v1.9.0, **hyperlinks** v1.9.1); env-only, side-effect-free (v1.8.1)
- [x] **Hyperlink detection** — `supportsHyperlinks()` reports OSC 8 clickable-link support (iTerm2, WezTerm, VS Code, kitty, VTE ≥ 0.50, Windows Terminal); env-only (v1.9.1)
- [x] **Font metrics detection** — cell aspect ratio (`cellAspectRatio`, `aspectScale`) for pixel-accurate sub-cell layouts; overridable, defaults to the near-universal 0.5 (v1.7.1)

### ✅ Phase 9 — Advanced rendering
- [x] Dirty-rectangle canvas (only redraw changed pixels)
- [x] Bounded LRU caches (escape sequences, render cache, ANSI cache)
- [x] Drift-corrected timing (animations stay locked to wall-clock)
- [x] **Diff renderer** — line-level (`diffLines`, v1.6.0), **column-level** `diffRow` with an ANSI byte-cost merge (v1.7.7), and **`renderFrame`** emitting the minimal cursor-move + run ANSI for a full frame transition (v1.8.0)
- [x] **Virtual buffer** — `createScreenBuffer` composes a frame off-screen; `renderFrame` damage-tracks it to stdout (v1.8.0)
- [x] **Z-index / layering** — `compositeLayers` flattens layers by z priority with per-cell transparency (popups over a background) (v1.8.1)
- [x] **Mouse event support** — `parseMouse` decodes the SGR protocol (button, drag, wheel, modifiers, 1-based coords) (v1.9.0)
- [x] **Keyboard event abstraction** — `parseKey` normalizes arrows, modifiers (Ctrl/Alt/Shift), function/navigation keys, and Ctrl-letter codes into `{ name, ctrl, meta, shift }` (v1.9.0); **`matchKey`** tests an event against a keybinding string like `'ctrl+c'` / `'shift+tab'` (v1.9.1)
- [x] **Multi-sequence chunk decoding** — `splitSequences` tokenizes one raw stdin chunk losslessly (mouse reports and astral-plane code points stay whole); `parseKeys` decodes every key in it (v1.9.3)
- [x] **Keymap dispatcher** — `createKeymap()` binds shortcuts to handlers with canonical dedup and exact modifier matching; `handle` returns `false` so unmatched keys fall through as text (v1.9.3)
- [x] **Hardware scroll detection** — `renderFrame({ scroll: true })` recognizes that a frame is the previous one shifted and has the terminal move those rows (`DECSTBM` + `SU`/`SD`) instead of rewriting them: 11.6x fewer bytes over 200 frames of an 80×40 log. The shift is found by a vote — every row of the new frame that also occurs in the old one nominates the shift that would carry it there, and rows too common to be evidence abstain — and then *priced*, so a frame where half the rows are new is rendered the plain way instead. `scrollPlan` / `applyScroll` / `scrollEscape` are exported for a renderer that wants the decision without this one's emitter (v1.10.4)
- [x] **ASCII fast path** — a row of plain ASCII has no wide glyph and no zero-width one, so a character index already is a terminal column and the whole width measurement is skippable. `diffRow` and `renderFrame` detect it in one pass: 2.7x faster than v1.10.3 and *faster than the pre-v1.10.3 code that was wrong*, byte-identical over 90,000 random rows and 48,000 frames. The greedy run merge was separately proven optimal against brute force over all 2ⁿ merge choices (v1.10.4)
- [x] **Full TUI framework** — `createApp`: a reactive component tree on top of the pieces above. `signal` / `computed` / `effect` track dependencies by watching reads, so the frame's dependencies are whatever the views read and a write schedules exactly one redraw — a derivation whose result did not change stops the propagation. `layoutTree` arranges nodes in rows or columns and records a rectangle per node, which is what makes Tab focus order and mouse hit-testing possible; each redraw goes through `renderFrame`, so a frame that changed one row emits one row. I/O is injected and the library never calls `process.exit` (v1.10.2)

### ✅ Phase 10 — Terminal charts
- [x] Bar charts (horizontal + vertical, grouped, stacked) — horizontal bar + histogram (v1.6.6); **`barChart`** adds vertical/horizontal × grouped/stacked, eighth-block sub-cell precision, centred labels and a legend; stacked series are shaded `█▓▒░` so they read without color (v1.10.0)
- [x] Line charts (with braille for sub-character resolution) — `lineChart`, 8× sub-pixel, multi-series, per-cell coverage color (v1.7.1); **Xiaolin Wu anti-aliasing** via `antialias` — fractional edge weights projected onto coverage (v1.7.2)
- [x] Sparklines (inline mini-charts for status bars) (v1.6.6)
- [x] **Area charts** — `areaChart`: filled to the curve with eighth-blocks, resampled to any width, the row fraction passed to `colorFn` so a vertical gradient is one line (v1.10.0)
- [x] **Heatmaps** — `heatmap`: any 2D grid, ragged rows and holes allowed, custom ramp, row labels, cell fraction passed to `colorFn`; each ramp step is widened once instead of per cell (1.66x) (v1.10.0)
- [x] **Pie / donut charts** — `pieChart`: wedge angles from `atan2` clockwise from 12 o'clock, horizontal distance divided by the cell aspect ratio so the circle reads round in a terminal, per-wedge characters, percentage legend (v1.10.0)
- [x] **Scatter plots** — `scatterPlot`: a Braille canvas at 2×4 sub-cells, so one cell carries up to 8 points; optional plain marker, dot coverage passed to `colorFn` (v1.10.0)
- [x] **Box plots / candlesticks** — `boxPlot` + `boxStats` (five-number summary with interpolated quartiles) and `candlestick` (body between open and close, wick to the extremes, doji rule, separate up/down color hooks) (v1.10.0)
- [x] **Real-time streaming charts** — `createStreamChart`: a bounded rolling window with `push`/`pushAll`/`clear` chaining, auto-scaling to the window or a pinned scale, rendered as an area or bars (v1.10.0)
- [x] **Axes and tick selection** — `axisTicks` is Talbot, Lin & Hanrahan's *extended Wilkinson algorithm* (2010), the labelling R's `pretty`, ggplot and d3 all reach for: each candidate label set is scored on simplicity, coverage, density and legibility, and the search is ordered so that each component's maximum is known before descending, which is what makes an exhaustive criterion run in 2.7 µs. Three bound modes, because they answer different questions — labels free, labels containing the range, labels inside it. `withAxes` frames a plot body with a labelled y axis, an x rule and gridlines that fill only blank cells, so they pass behind the data; `axis: true` wires it into `lineChart`, `areaChart` and `scatterPlot`. Validated against an exhaustive walk of the whole candidate box in all three modes (v1.10.4)
- [x] **Plot composer** — `composePlots`: panels into a grid with titles, padded to a common width with ANSI escapes discounted when measuring, so coloured charts align with plain ones (v1.10.0)

### ✅ Phase 11 — Forms & Input

**Philosophy:** every prompt takes its I/O as options and resolves a promise.
The library **never calls `process.exit()`** — Ctrl+C resolves the
`PROMPT_CANCELLED` sentinel, so the caller decides what cancelling means.
Raw mode, the key listener, wrap-aware redrawing and teardown live in one
session core, which means there is a single place where a terminal could be
left without its cursor, and a single place that fixes it. With no TTY each
prompt resolves its default instead of hanging, so the same script works in CI.

- [x] **Fuzzy matcher** — Myers bit-parallel Levenshtein (`fuzzyDistance`, `fuzzyMatch`, `fuzzyScore`, `fuzzySearch`); typo-tolerant, end-free substring search, `O(m·⌈n/32⌉)`, zero deps (v1.7.2)
- [x] **Text input prompts** — `textPrompt`: a full line editor over **code points** (so an emoji deletes as one character), shell keys (`←`/`→`, Home/End, Ctrl+A/E/U/K/W), `placeholder`, and `history` walked with the arrows. Autocomplete runs through the v1.7.2 fuzzy engine with the error budget scaled to the query length — a 3-character query is matched exactly, `comit` still finds `commit` (v1.10.0)
- [x] **Password prompts** — `passwordPrompt`: configurable `mask` (empty hides the length), optional `confirm` round that requires a match, and a live strength meter. `passwordStrength` scores by `log2(pool) · min(length, distinct · 2)` — repeating a character cannot buy entropy it does not carry — and returns the bits, a label and the one change that would help most (v1.10.0)
- [x] **Confirm dialogs** — `confirmPrompt`: arrows/Tab/Space to switch, Enter takes the highlighted side, `y`/`n` (or the first letter of custom labels) answer immediately — and `deliberate: true` drops the shortcuts, so a destructive action cannot be a stray keystroke (v1.10.0)
- [x] **Numeric input** — `numberPrompt`: `min`/`max`/`step`/`integer`, arrows nudge, and non-numeric characters are refused at the keystroke rather than at submit. An empty field nudges to the minimum, not from zero (`Number('')` is `0`, which would land one keypress short) (v1.10.0)
- [x] **Date/time pickers** — `datePrompt`: a month grid with arrows for days and weeks, PageUp/PageDown for months, Shift for years, `t` for today, `weekStart`, localizable day and month names. All arithmetic is calendar-aware, so 31 Jan + 1 month is 28/29 Feb and never 3 Mar; out-of-range days are dimmed and the cursor **refuses** the move rather than sliding somewhere else. `time: true` adds a clock on Tab (v1.10.0)
- [x] **File picker** — `filePrompt`: the directory lister is **injectable**, so the thing being browsed can be an archive, a bucket or a remote host, and `node:fs` is only a lazy fallback. Fuzzy filter as you type, directories first, human sizes, `directories: true` to pick a folder, and a file `filter` that never hides the way through the tree (v1.10.0)
- [x] **Form composer** — `formPrompt`: a discriminated union of the six field types, answers keyed by `name`, `when` predicates for conditional fields (a field that stops applying drops its stale answer), per-field validation, and a `✔ label value` line per answer with passwords masked (v1.10.0)
- [x] **Ranking by alignment** — edit distance cannot see an abbreviation: `cfg` is distance 0 from `config.json`, `.eslintrc.cfg` and `scaffolding.ts` alike. `alignScore` is Gotoh's affine-gap sequence alignment — consecutive characters, word starts, separators and camelCase humps all score, a gap costs more to open than to extend — and `fuzzySearch({ rank: true })` orders by it while still filtering on edit distance, so typo tolerance is not traded away. `alignPositions` gives the matched indices for highlighting. Validated against exhaustive enumeration of every possible landing: 4,010 cases, every score exact and every position optimal (v1.11.0)
- [x] **Wizard flows** — `wizardPrompt`: steps with their own titles and `when` conditions, answers accumulating so a later step can depend on an earlier one, and a progress bar across the flow. **Shift+Tab steps back**, re-running the previous field seeded with what it answered before — and it lands on the last field actually *shown*, not the previous index, so a skipped field is never somewhere the user gets sent (v1.10.0)

- [x] **Ranking at a keystroke's budget** — the scorer folded characters to lowercase *strings* and asked for a position's bonus inside the matrix, and both depend only on the candidate, so both ran once per pattern character per position. A fold is a number now and the bonus is computed once per position, which is `O(n)` ahead of `O(n·m)` instead of inside it. `alignPositions` also rejects a candidate the pattern does not occur in before allocating anything, which is where its 95x comes from. `ALIGN_DEFAULTS` is exported, frozen, and is the sentinel `rank: true` passes so the weights are not merged per candidate — freezing it is also what made the merge 4.5x slower until the fields were read explicitly. 1.46x on a ranked search of 20,000, identical over 120,000 comparisons against the published build (v1.11.2)

### ✅ Phase 12 — Image & media

**Philosophy:** ansimax renders images through *universal, self-generated*
methods that work in any terminal — never by depending on a proprietary
protocol. Kitty/iTerm/Sixel are treated as *detection* (Phase 8); emitting
them is optional and left to the caller. `renderImageAuto` already picks the
best portable method automatically.

- [x] **Universal auto-render** — `renderImageAuto` picks half-blocks (color) or ASCII (no color) by capability (v1.6.7)
- [x] **Half-block rendering** — `▀`/`▄` with fg/bg color, double vertical resolution, any truecolor terminal
- [x] **Sixel encoder** — `encodeSixel` / `encodeSixelDetailed`: palette derived by median cut in Oklab (or supplied, so an animation can share one), optional error-diffusion mapping, transparency, RLE, one pass per colour per six-row band. Verified by decoding 400 random images with an external Sixel decoder — every pixel came back as exactly the palette entry the encoder chose (v1.10.0)
- [x] **Perceptual quantization** — `rgbTo256Perceptual` / `nearestPerceptual` via Oklab ΔE (kills banding vs RGB L2) (v1.7.0)
- [x] **Perceptual color dithering** — `ditherColor` error-diffuses to a palette choosing by Oklab ΔE, across any of the 6 kernels (v1.7.4)
- [x] **Adaptive palette** — `medianCutPalette`: Heckbert's median cut with the splits taken in Oklab and the cut at the pixel-weighted median, plus `createPaletteMapper` for mapping an image without re-deriving the palette per pixel (v1.10.0)
- [x] **DEFLATE / zlib from scratch** — `deflate` / `inflate` / `crc32` / `adler32` (RFC 1950 and 1951): LZ77 over a hash chain, fixed *and* dynamic Huffman, and block boundaries chosen by measurement rather than a constant. Compresses at or better than zlib level 6 across the corpus; 2,500 random inputs validated both ways against `node:zlib` (v1.10.0)
- [x] **PNG/JPEG decode → pixel grid** — `decodePNG` (every non-animated form: colour types 0/2/3/4/6, bit depths 1–16, `tRNS`, Adam7 interlacing) and `decodeJPEG` (baseline sequential, any sampling factors, restart intervals, greyscale/YCbCr/CMYK/YCCK, interpolated chroma upsampling). Plus `encodePNG`, on a from-scratch DEFLATE. Verified against libjpeg, Pillow, pngjs and UPNG (v1.10.0)
- [x] **QR code generation** — `encodeQR` / `renderQR` / `qrCapacity`: all 40 versions, all 4 ECC levels, numeric/alphanumeric/UTF-8 byte modes, block interleaving, every function pattern, format and version info (BCH), and all 8 masks scored by the standard's penalty rules. Rendered with half-blocks, so a symbol is half as tall as it is wide. Built on the v1.7.5 Reed-Solomon layer; verified by decoding every symbol with an external decoder and comparing matrices module-by-module against a reference (v1.10.0)
- [x] **Bar code generation** — `encodeCode128` (all three code sets with automatic switching and shifts, FNC1–FNC4, mod-103 checksum) and `encodeEAN13` (parity-table first digit, check digit), plus `renderBarcode`. All 107 Code 128 patterns diffed against a reference encoder, and 4,000 random payloads round-tripped through an independent decoder at identical module width (v1.10.0)
- [x] **DEFLATE's bit writer** — a profile contradicted the recorded plan again: LZ77 was 11% and the block planner 13%, while `bytes.push` into a JS array plus the `new Uint8Array(array)` conversion at the end came to ~29% with the collector included. The sink is a growable typed array sized at a quarter of the input, and Huffman codes are stored bit-reversed so a nine-bit code is one write rather than nine. 1.78x-2.28x, byte-identical over 6,419 streams against the published build and every one accepted by `node:zlib` (v1.11.0)
- [x] **iTerm2 / Kitty encoders** — `encodeKittyImage` (raw RGB/RGBA or PNG, 4096-byte base64 chunking) and `encodeITerm2Image` (OSC 1337, optional tmux passthrough), on a from-scratch `base64Encode`. **Still opt-in: `renderImageAuto` never emits a vendor protocol** (v1.10.0)

- [x] **The masks are a search** — all eight were scored in full to keep the lowest. Every penalty rule adds a non-negative amount and nothing subtracts, so a partial score that has reached the best complete score cannot come down and its mask cannot win: scoring stops there, with a `>=` cut so a tie still goes to the mask tried first. Rule 2 moved to the front for the same reason — the rules are a sum, so their order cannot change a complete score, and the 2x2-block rule is the largest contributor on most symbols. 1.10x–1.34x, and 1,076 symbols identical module by module across all four levels (v1.11.2)

### ✅ Phase 13 — Plugin system
- [x] **Pipeline ordering** — `topoSort` / `tryTopoSort` (Kahn's algorithm): deterministic stage order + actionable cycle error naming the loop (v1.7.6)
- [x] **Plugin pipeline** — `createPipeline`: register named stages with `after` deps, run them in dependency order threading the value (sync or async) (v1.8.0)
- [x] **Contribution registries** — `createRegistry`: one namespaced, validated store, used for the `themes`, `fonts` and `animations` a plugin contributes. A contribution lives at `scope/name`, so two packages shipping a `dracula` theme are `acme/dracula` and `other/dracula` and neither can take the other's slot; a name taken twice in one scope is an error rather than a silent overwrite (v1.10.3)
- [x] **Custom font registration via npm packages** — `applyPlugin` reads a plain object a package exports, validates its fonts and registers them under the package's own scope; `installed.remove()` takes them back out (v1.10.3)
- [x] **Community animations registry** — the same, for frame sequences, with the frames and interval validated before anything is stored (v1.10.3)
- [x] **Capability provider interface** — `registerCapabilityProvider` plugs a detector in front of `detectCapabilities`; providers run in order, each refining the last, a provider that throws is skipped, and `withCapabilities` forces a profile for a test and restores it afterwards (v1.10.3)
- [x] **Renderer plugins** — `streamRenderer` writes a frame to any writable-like target, optionally buffering a frame's many small runs into one call; `stringRenderer` makes a rendering into a value to assert on, snapshot or send (v1.10.3)
- [x] **Theme marketplace** — closed as the half a library can honestly own. A place to browse and a reason to trust what is there is npm's job, and building a second registry would be inventing a problem; what npm cannot do is tell a program what it has installed. `discoverPlugins` scans for packages declaring the `ansimax-plugin` keyword (following scopes one level down, since a scoped plugin lives two directories in), reads what each contributes, and reports the ones that are not usable with a reason. **Discovery reads; it does not execute** — `loadPlugin` is a separate deliberate call, because a function that scanned `node_modules` and ran what it found would be a supply-chain hazard dressed as a convenience. The filesystem is injected, defaulting to `node:fs` lazily, so it is testable without a disk and works over anything that can list names and return text (v1.11.0)

- [x] **Plugins declare their order** — `topoSort` was built here in v1.7.6 with nothing but pipeline stages to order, while a plugin extending another's theme depended on the alphabetical order a scan happened to produce. A manifest's `ansimax.after` now names the plugins it follows and `discoverPlugins` returns them in dependency order, ties keeping alphabetical so a scan is still reproducible. A dependency that is not installed is reported in the manifest's `missing` rather than treated as fatal, because an optional dependency is a real thing; a cycle is reported as a problem naming the loop rather than thrown, because one bad package in `node_modules` should not take down a program that never asked for it (v1.11.2)

### ✅ Phase 14 — Reactivity layer (TUI framework)

The first four shipped in v1.10.2 as Phase 9's last item, which is why that
item and this phase describe the same work — the roadmap grew the duplication
over time, and these entries are where it actually landed. The bus and the
router followed in v1.10.4, and the last two in v1.11.0.

- [x] **Component lifecycle** (mount/unmount/update hooks) — `onMount` returns its own teardown, `onCleanup` registers teardown per effect run, and stopping the app unmounts the whole tree (v1.10.2)
- [x] **Reactive state** (auto re-render on data change, signals or hooks) — `signal` / `computed` / `effect`, tracking dependencies by watching reads (v1.10.2)
- [x] **Virtual DOM diffing** (line-level updates) — every redraw goes through `renderFrame`, which emits only the rows that changed (v1.10.2)
- [x] **Application loop** (single render tree with full lifecycle) — `createApp`: one effect around the layout pass, so a write schedules exactly one redraw (v1.10.2)
- [x] **Event bus** (component communication) — `createEventBus`: typed publish/subscribe for the messages a tree cannot route, since a status bar that wants to know when a save finished is not an ancestor of the thing that saved. Dispatch works from a snapshot, so a handler that unsubscribes mid-`emit` does not make the loop skip the next one; a throwing handler is isolated and its failure reported rather than swallowed; recursion is bounded and the bound names the chain. `once`, `any`, and `waitFor` with an `AbortSignal`, a timeout and a filter (v1.10.4)
- [x] **Routing** (multi-screen apps with history) — `createRouter`: `:param` and `*catch-all` patterns ranked by **specificity rather than declaration order**, so `/users/new` cannot be shadowed by `/users/:id`; query parsing, named routes with `href`, a history that drops its forward entries when you navigate from the middle, and guards that may refuse or redirect — including refusing a `back()`, which is what an unsaved form needs. The current route is a signal, so navigating redraws the components that render it and nothing else (v1.10.4)
- [x] **DevTools integration** (inspect component tree, mark changed nodes) — `createInspector` makes the reactive layer's promise checkable. It keeps, per node, what the node drew and how often that changed, so a node whose render count climbs while its change count does not is re-rendering for nothing — which is almost always one `signal.get()` in the wrong place. It observes rather than instruments: no hooks into `signal`, no proxy around the views, nothing that changes what it measures. "Changed" means the node's own *lines* changed rather than its rectangle, which needed `layoutTree` to record what each view returned — `count: 0` and `count: 1` are the same width, and a size-only check would have missed every digit (v1.11.0)
- [x] **CSS-in-TS styling** (scoped styles per component) — `createStyleSheet` with the browser's own cascade: `#id` over `.class` over `type` over `*`, a state qualifier adding to whichever it attaches to, and a tie going to the rule declared last. `color`, `bg` and `dim` inherit; `bold`, `italic` and `underline` do not, because a bold panel should not make every label inside it bold. `resolve` hands back one flattened object so a view asks what it looks like and gets an answer; `explain` lists the selectors that matched, for when a cascade is not doing what it appears to. Deliberately the same vocabulary as Phase 16's AXSS design, so this is the layer that will consume it (v1.11.0)

- [x] **The cascade stopped being a list** — `resolve` tested every rule against every node, so a node paid for rules naming types it is not and ids it does not have, and the cost grew with the sheet. Rules are indexed by their most selective part the way a browser does it: a rule naming `#total` can only match the node with that id, so a node with another id never looks at it, and what is left universal is short. Each rule's properties are flattened at compile time too, which removes an `Object.entries` allocation per rule per node. The curve went flat rather than shifting — 2.63x at 12 rules, 23.58x at 804 — and `explain` reports the same selectors in the same order (v1.11.2)

### ✅ Phase 15 — Interaction & widget library

Phases 1 to 14 built the engine: a component tree, signals, constraint
layout, hit testing, windowing over long lists, a cascade. What is missing is
the furniture that sits on it, and the input fidelity a widget needs to feel
finished. This is the phase where ansimax stops being a rendering library you
can build an app with and becomes one you can build an app *in*.

The order matters, because the first three items unlock the rest. A table
nobody can drag, hover or select from is a picture of a table.

- [x] **Full mouse reporting** — `?1002h` (button-event tracking, so a drag is reported) and `?1003h` (any-event tracking, so hover is), opt-in per mode because any-event floods a slow link. Today `createApp({ mouse: true })` enables `?1000h` + SGR, which reports press, release and wheel but no motion
- [x] **Gesture semantics over raw reports** — double click as two presses on the same cell inside a window, drag as press-move-release with pointer capture on the originating node so leaving its rect does not end the gesture, hover enter/leave as a diff of `nodeAt` between reports
- [x] **A selection model in the buffer** — a region of cells as a first-class thing, so it can be drawn by inversion, participate in damage tracking, survive a reflow, and be read back as text. Copy needs OSC 52 for the clipboard, with the fallback of saying plainly when the terminal refuses it
- [x] **A stateful scrollable container** — the primitive `DataTable` and `TextArea` both need: focus, an internal cursor, two-axis scrolling, key navigation, and a defined answer for what happens when the content changes underneath. `viewport` already supplies the windowing arithmetic; this is the state around it
- [x] **`DataTable`** — sortable columns, virtual scroll over the viewport primitive, row and cell selection, column resize by drag
- [x] **`TextArea`** — multi-line editing with a cursor, selection, word motions, and undo; the editing half of `prompts` lifted into a component
- [x] **`Tabs` and `Modal`** — both are mostly already possible: the router switches panes and `compositeLayers` gives z-order. What is missing is focus trapping, a defined escape path, and the layering being declarative rather than assembled by hand
- [x] **Command palette** — fuzzy search over registered commands, which is `fuzzySearch({ rank: true })` plus a component; the matching half shipped in 1.11.0
- [x] **A widget contract** — what every widget agrees to: how it takes focus, which keys it claims, how it reports a change, how a stylesheet addresses it. Written before the gallery grows, not after, because retrofitting one is how a widget set becomes inconsistent (v1.12.0)

**Improved in v1.12.1.** Three defects in this phase's own input layer, found
by running it rather than reading it: a paste arrived as the keys it looks
like, a sequence split across chunks reported `unknown` and then typed a
literal letter, and no emoji parsed at all. `createInputReader` holds state
between chunks and fixes all three. `trapsFocus`, declared by `createModal`
in v1.12.0, is now honoured by the application — innermost trap first, with
focus restored to where it was when the trap closes. The kitty keyboard
protocol is available with `createApp({ keyboard: true })`, which is what
makes `Ctrl+Shift+K`, `Ctrl+Enter` and key releases answerable at all. And
the gallery gained `createTree`, the one widget here that needed an algorithm
rather than a layout.

**Cleaned up in v1.12.2.** The widget's tree connectors are the renderer's
connectors now — `trees/chars.ts` holds the one table, so `createTree` draws
four cells wide and gains the `rounded`, `heavy` and `ascii` styles with it.
Three box-drawing tables across `ascii/table`, `components` and `ascii/shapes`
became one in `utils/box-chars.ts`; two of them had held the same glyphs under
different key names and disagreed on which styles exist. And
`createCommandPalette` and `createTextArea` now call the `reportChange` this
phase's own widget contract exports, instead of each writing it out.

> **On the web target.** `textual serve` runs the same app in a browser, and
> ansimax can get there: an app is already a pure function from state to
> frame, and `renderFrame` emits ANSI with damage tracking, which is exactly
> what a browser-side emulator consumes. The obstacle is not architectural,
> it is the zero-dependency rule — the obvious route is xterm.js. So this
> belongs in an ecosystem package (`ansimax-web`) that may either take that
> dependency or render to canvas directly, and not in the core.

---

### ✅ Phase 17 — Layout engine, forms, and the rest of the gallery

Shipped in **v1.13.0**. The phase that answers the question Phase 15 left
open: the widgets existed, and every one of them had to be handed a
`width: 40` by hand, because nothing in the tree could tell a table how wide it
was.

Up to v1.12.2 the component tree was *content-driven* — a node occupied
whatever its `view` drew, and every node was handed the whole terminal as its
size. This phase inverts it. Boxes are solved first, then each node draws into
its box.

- [x] **Sizing on the node** — `width` / `height` taking a number, `'<n>fr'` or
      `'auto'`, with `minWidth` / `maxWidth` / `minHeight` / `maxHeight`
- [x] **Padding and borders** — per node, in the shared box-drawing table, with
      an optional title in the top edge
- [x] **Overflow** — `'visible'`, `'hidden'`, `'scroll'` with an offset the
      content never has to know about
- [x] **Solved by `solveSizes`**, not by a second constraint system — a tree
      layout is hierarchical, so each parent is a one-axis fitting problem and
      nothing outside it can change the answer
- [x] **Backward compatible** — a tree declaring no sizing lays out exactly as
      it did, byte for byte, verified against the published 1.12.2
- [x] **Form controls** — `createCheckbox`, `createSwitch`, `createRadioGroup`,
      `createSlider`, each reading `ctx.width` instead of being handed a number
- [x] **A form contract** — `createForm` with per-field and whole-form
      validation, an error as a *state of a field*, and `firstInvalid()` to
      send focus there. It owns no layout, which before this phase it would
      have had to
- [x] **`createLogView`** — follow mode that lets go when the reader scrolls up
      and resumes at the bottom, over a bounded ring buffer
- [x] **`createSplit`** — a divider dragged with pointer capture, which changes
      a box size rather than pixels
- [x] **`createStatusBar`, `createToasts`, `createMenu`, `createMenuBar`**

> **What is still Textual's.** A gallery is more than a dozen widgets, and
> `textual serve` has no answer here yet. What this phase changes is that the
> next widget is an afternoon rather than an argument about who decides its
> width.

---

### ✅ Phase 18 — Cell renderer, grids, and a test driver

Shipped in **v1.14.0**. Started as "finish what is missing" and turned into the
floor under it: checking the renderer against a real terminal showed it was
wrong on almost any coloured frame.

- [x] **A frame is cells** — one glyph and one interned style each, in typed
      arrays, so a colour cannot be mistaken for a column
- [x] **Fewest bytes between two frames**, styles priced in, decided gap by gap
- [x] **Row-exact damage** — only rows a changed node covers are painted again
- [x] **Widths from Unicode's data** — `✓ ★ ⚠ ❯` are one column
- [x] **`layout: 'grid'`** with named areas, spans and `auto` tracks; **`float`**
- [x] **Containers that clip and scroll**, bringing what takes focus into view
- [x] **Widgets connected by being in the tree** — keys, clicks, focus, redraw
- [x] **Sixteen more widgets**, from `createSelect` to `createMarkdownView`
- [x] **`createPilot`** — an application driven from a test, end to end

> **What is still Textual's:** a directory tree, highlighting inside an editor,
> and `textual serve`.

---

### 🔵 Phase 16 — AXSS / AXB styling pipeline (separate project)

A dedicated stylesheet language for terminal UIs (**AXSS** — *Ansi eXtended
Style Sheets*) that compiles to a portable binary format (**AXB** — *Ansi
Binary*) consumed by `ansimax-engine`. The design is **frozen**;
implementation waits on `ansimax-engine` (there is no engine to consume AXB
yet, so this is deliberately not rushed).

**This is a separate project, not a release of this package.** AXB is a
compiled binary artifact — compact, compressed and not meant to be read by a
person — and the compiler that emits it has no reason to be TypeScript. The
implementation language is open: assembly, C, OCaml and Zig are all on the
table, and the choice will be made when there is an engine to measure it
against rather than now. What belongs *here* is the specification: the
format, the ID tables and the guarantees, so that whatever writes AXB and
whatever reads it agree without sharing a line of code. That is also why the
phase is listed last — nothing in the npm package blocks on it, and it does
not block on anything in the npm package either.

- [ ] **AXSS language** — high-level terminal stylesheets (`Button { color: yellow; padding: 1 2; }`) with type / id / multi-class / state selectors
- [ ] **AXB binary format** — portable, versioned, little-endian bytecode; magic + format version + minimum engine version + CRC; extensible sections
- [ ] **Declarative model** — AXB describes *state per selector*, not imperative instructions; the engine decides when each state applies
- [ ] **Compile-time cascade & specificity** — resolved by the compiler (`id > class > type`, ties → last rule wins); the runtime receives flattened `StyleState`s
- [ ] **Stable ID tables** — `PropertyId` / `StateId` / `ColorKind` are part of the spec with explicit values, never reordered or recycled
- [ ] **Color encoding** — named / ANSI-256 / RGB tri-form with a discriminant byte
- [ ] **`ansimax axb inspect`** — a disassembler/debugger born alongside the compiler (with optional debug metadata: `background: BLUE ← inherited from Button`)
- [ ] **Multiple frontends** (later) — CSS / TOML / YAML / JSON / XML all producing the same AST → the same AXB, making AXB the engine's universal format

> **Note:** AXSS is the human-readable frontend; AXB is the compact binary
> the engine consumes. `.axb` is *bytecode* — low-level relative to AXSS, but
> high-level relative to the hardware (closer to WASM/SPIR-V than to machine
> code). It is designed to be shipped with your app, like a compiled shader.

**Legend:** ✅ Complete · 🟡 Partial · 🔴 Planned · 🔵 Designed (awaiting `ansimax-engine`)

---

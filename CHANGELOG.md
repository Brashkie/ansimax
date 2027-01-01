# Changelog

All notable changes to **ansimax** are documented in this file.
This project follows [Semantic Versioning](https://semver.org/).

## [1.15.2] — One way to draw again, and a deep clean

### Fixed — published in 1.15.1 and before

- **Animations broke with several lines, or with a line wider than the terminal.** All but
  `typewriter` wrote each frame below the last, or let what came next write over them.
- **Spinners, `loader.multi`, `frames.play`, `frames.live` and `animateGradient`** left a
  copy of themselves behind for every frame when the text took more than one row.
- **`createLiveRegion`** left blank rows when it shrank.
- **`components.menu` taller than the terminal** scrolled it at each key. It now shows the
  part that has the choice.
- **Two versions of `stripAnsi` did not agree**, and escapes with colons (`\x1b[4:3m`, the
  wavy underline) were counted as text by `visibleLen`.
- **Gradients took emoji apart** when they are made of several, such as families and flags.
  So did `frames.morph`, which also lost the line breaks.
- **`asciiTable` with a line break in a cell** came out broken. Such a cell now has its rows.
- **Labels in Chinese, Japanese or Korean** pushed charts, heatmaps, `createActivity`, laps
  and progress groups out of line.
- **`formatDuration(3599999)`** was `59m 60s`. It is `1h 0m`.
- **Sizes nobody means could hang the process or run it out of memory**: `distribute`,
  `rsGeneratorPoly`, `createScreenBuffer`, `compositeLayers` and `createCanvas`. They return
  nothing, or throw `ANSIMAX_ECC_DEGREE`, `ANSIMAX_BUFFER_TOO_LARGE` or
  `ANSIMAX_CANVAS_TOO_LARGE`.

### Changed

- **Everything that draws over itself outside an application shares one painter**, in place
  of the seven ways there were. It counts rows as the terminal folds them, writes only the
  lines that changed, and starts at the column where the cursor is.
- `animate.fadeOut` takes its text away when it ends.
- `loader.progress` stays on one row of a terminal, cut if it does not fit.
- `gradient` without `preserveAnsi` drops the escapes of its text, which it used to colour
  as if they were letters.
- The bars of `createProgressGroup` start in the same column.

### Performance

Milliseconds, the best of four runs, 112 × 36 cells for the images:

```
                         1.15.1    1.15.2
createImage, fine          10.1       2.6
createImage, blocks         6.9       1.5
createImage, ascii         11.1       3.8
createImage, braille        8.9       2.4
decodeGIF, 110 frames       182       136
```

### Internal

- 36 repeated blocks of code are now 10. `src/` is 630 lines shorter without its tests, and
  the bundle 2% smaller.

```
painter against xterm.js   6,000 random sequences, 1 different (3 rows by 7 columns)
against 1.15.1             300 sixel, 401 GIF frames and 150,000 texts, 0 different
                           300 images, 20 with a glyph of another choice, by rounding
jest                       5,633 tests / 80 suites
coverage                   100% statements · functions · lines
```

## [1.15.1] — Anime, letters that move, and five new widgets

### Added

- **`createImage`** — a PNG, a JPEG, an animated GIF or pixels of your own, scaled to its
  box by the mean of what each pixel stands for. Plays, pauses and steps.
- **`createBanner`** — big letters, or a drawing in characters, with an effect: `flow`,
  `shine`, `wave`, `decode`, `glitch`, `fire`, `rain` or `type`.
- **`createDialogue`** — lines said a letter at a time, with pauses where they are
  punctuated, portraits, answers to choose, and `goto` for branches.
- **`createKanban`** — cards in columns, carried with the keyboard or dragged, with limits.
- **`createActivity`** — a year of days as squares, a week to a column.
- **`decodeGIF`** — animated GIF, from the format: every frame whole, whatever its
  disposal, interlacing or transparency.
- **`createStage({ mode })`** — `'fine'`, `'ascii'` and `'braille'` hold eight pixels to a
  character. `pixels.polygon` fills any shape with smooth edges.
- **`frameToSvg`** draws quadrants and braille as shapes, not as whatever a font has.
- **`examples/arcade`** — four pieces of anime, four animations made of letters, and
  `play.mjs`, which plays any GIF, PNG or JPEG of yours, and any video if ffmpeg is
  installed.

### Fixed — published in 1.15.0 and before

- **The last letter of a `gradient` came out in its first colour.** The shift that makes it
  go round was applied when there was none, and the end wrapped to the beginning.
- **`loader.tasks` wiped each task it finished** when the next began, and put its tick
  twice. With `parallel: true` every task was written on the same row.

### Changed

- `loader.tasks({ parallel: true })` writes each task when it ends, and not also when it
  begins.
- Every picture of the guides is new, and taken by `media/capture.mjs`.

```
decodeGIF against Pillow   514 frames, 0 different
jest                       5,599 tests / 79 suites
coverage                   100% statements · functions · lines
```

## [1.15.0] — Games, pages of widgets, tables that scroll sideways, and documents

### Added

- **`createStage`** — pixels that move: `draw(pixels, time, step)` up to 60 times a second,
  two pixels to a character. `clear`, `set`, `rect`, `disc`, `line` and `sprite`, with
  `alpha`; keys through `onKey`; `pause`, `advance` and `reset`. With no colour it draws
  by how light each pixel is.
- **`examples/arcade`** — five games, four landscapes and six effects made with it, to
  play from a menu. See [docs/arcade.md](docs/arcade.md).
- **`createTabs` takes nodes.** A tab's `content` may be the `spec` of a widget or a
  layout of them. Each page keeps its state while another is on show, and only the
  one on show is in the tree. `Ctrl+PageUp` and `Ctrl+PageDown` change page from
  inside one. `setTabs` opens and closes them, and a strip that does not fit follows
  the active tab.
- **`createDataTable` scrolls sideways**, with `←` and `→` or after the chosen cell.
  `fixedColumns` keeps the first ones in place and `fixedRows` keeps rows under the
  header, out of the sort. `scrollToColumn(key)`, `firstColumn`.
- **`createMarkdownViewer`** — documents that link to each other. Links open from
  where the document is, `Backspace` goes back to the row it was left at, and a table
  of contents follows the reading. Web addresses are handed to `onOpen`; nothing is
  run or fetched.
- **`createProgressBar({ eta: true })`** — how long is left, from a line fitted through
  the last steps, counting down between them. `bar.remaining` has it in milliseconds.
- **`createMarkdownView`** — links to step through and follow (`onLink`), the heading
  being read, `scrollTo`, and the wheel.
- **`markdown.render(text, { wrap: true })`** folds to `width`: lists under their own
  marker, tables shrunk to it, code cut into rows. Off by default.
- **`splitStyles`** makes each row of a text complete by itself, colours and links
  included. `keepsFocus` on a node keeps focus inside it when what had it goes.
  `createETA` takes a clock.

### Fixed — published in 1.14.1

- **Columns past the edge of a `createDataTable` could not be reached.** Nothing
  scrolled sideways. One cut by the edge now ends in `…`, so that half a number does
  not read as one.
- **`createMarkdownView` cut paragraphs at its edge** instead of folding them, though
  the guide said it did.
- **A heading was placed by its first word**, so one that repeated a word of the text
  before it was given the row of that text. The renderer now says where each one is.

### Faster

```
                                            1.14.1     1.15.0
createDataTable, 60 columns, one frame      315 µs      41 µs
createDataTable, 2 of 100,000 rows         13.0 µs    10.8 µs
```

Only the columns on screen are drawn. 4,000 random tables that fit their width, and
296 documents rendered without `wrap`, came out identical to 1.14.1.

### Changed

- With no `height`, `createMarkdownView` is as tall as its box rather than 20 rows.
- `createMarkdownView` folds text. `render: { wrap: false }` leaves it as it was.
- In a `createDataTable` wider than its box, `←` and `→` scroll it instead of going to
  its parent.

```
jest               5,563 tests / 78 suites
coverage           100% statements · functions · lines
```

## [1.14.1] — Every widget, in colour, and pictures to prove it

The gallery is complete: 41 widgets, every one of them drawn by a theme. Taking
its pictures for the README found more bugs than the tests had.

### Fixed — published in 1.14.0

- **A widget changed from code was not redrawn.** `clock.set('12:01')`,
  `log.append(…)` or `bar.advance()` from a timer changed the widget, and nobody
  saw it until the next key or click. Calling a method now draws again.
- **The process stayed alive after `app.done`, and after the last prompt.** Input
  was set flowing and never paused, so the shell prompt did not come back without
  `process.exit()`. It is left as it was found.
- **`createDataTable`, `createTree` and `createTextArea` showed no cursor**, and the
  editor no selection. `createTabs` ignored clicks.
- **None of them took the size of its box**: ten rows, whatever there was. Without
  a `height` or a `width` they now fill it. `createLogView` ignored the `height`
  it was given.
- **`onMount` ran only for what was in the tree at the start.** It now runs when a
  node comes in, and its teardown when it leaves.
- **A toast stayed until something else redrew.** It goes when its time is up.
- **`createTextArea` had no `Ctrl+Home` or `Ctrl+End`**, and after a paste that
  shortened the text the view could be left below its end.
- **A style over text that was already painted stopped at the first reset** inside
  it. `applyStyle` goes on.
- **`npm run verify` failed on Windows** with `spawnSync npm.cmd EINVAL`: Node no
  longer starts a `.cmd` without a shell. npm is run by its own script now.

### Added

- **`createApp({ styles })`** — the name of a theme, a stylesheet, or a function
  that answers either and is asked on every draw. Every widget has a type, classes
  and states (`focus`, `focus-within`, `hover`, `disabled`, `invalid`) to style.
  `themeRules(name)` gives a theme's rules to extend; `borderColor` is a property.
- **Widgets:** `createDirectoryTree`, `createJsonView`, `createHexView`,
  `createDiffView`, `createCalendar`, `createListView`, `createSpinner`,
  `createTitleBar`, `createPlaceholder`.
- **`createTextArea`** — `language` (js, ts, json, bash, python, rust, go, c, c++,
  zig, sql, yaml, toml, css), `lineNumbers`, `wrap`, `readOnly`, `placeholder`, and
  the mouse: double click for a word, triple for a line, drag, wheel.
- **`createInput`** — `suggest`, `validate` with `.error`, and `kind: 'integer' |
  'number'`. `createMaskedInput` takes a `value`.
- **`tooltip`** on any node (needs `mouse: 'motion'`), and `contentWidth` for a view
  that fills what it is given.
- **`frameToSvg`** and **`pilot.svg()`** — a frame as a picture, from its cells.
- **`diffText`** — the shortest line diff (Myers), checked against the longest
  common subsequence. `diffLines` still compares line 5 with line 5.
- **`createLexer`** — tokens that follow an edit, and `tokenColor`.
- `examples/gallery` — every widget, live: `node examples/gallery/index.mjs`.

### Faster

Against 1.14.0, same machine, median of 15 alternating runs.

```
                                   1.14.0     1.14.1
sliceAnsi, a coloured line         119 µs     3.3 µs
visibleLen, CJK                   25.6 µs     0.4 µs
visibleLen, coloured cell         0.21 µs    0.14 µs
one of 200 rows changes            246 µs     209 µs
```

- **Width in one pass.** Escapes, CJK, lone emoji and icon fonts no longer need
  `Intl.Segmenter`: 49,936 characters checked one by one against it, 0 wrong.
- **A key in the editor reads again only the tokens it can have changed**: 32 µs in
  a file of 1,056 lines, where reading it all takes 2,237. 0 of 28,800 random edits
  differed from reading everything.

### Changed

- With no `height`, `createDataTable`, `createTree` and `createTextArea` are as tall
  as their box rather than ten rows. Give a `height` to keep it.
- The README is a third of what it was. Configuration, error codes, examples and
  development moved to `docs/`, and there is a [widgets guide](docs/widgets.md).

```
jest               5,530 tests / 76 suites
coverage           100% statements · functions · lines
```

## [1.14.0] — Cells, grids, and widgets that work where you put them

A frame used to be strings, and a string that holds colour has no columns. It is
now one glyph and one style per cell, in typed arrays (`src/buffer/cells.ts`,
`src/buffer/renderer.ts`). Every claim below about what a terminal shows was
checked by feeding the bytes to one (xterm.js, in a sandbox — not a dependency).

### Fixed — published in 1.13.0

- **`renderFrame` counted escape sequences as columns.** Any change after a
  colour on the same row was written to the right of where it belonged: 385 of
  400 random coloured frames ended on the wrong screen. Now 0 of 18,000, with
  wide glyphs, clusters, styles, scrolling and shrinking rows.
- **`createApp` never cleared what a frame stopped drawing.** `count: 10` →
  `count: 9` showed `count: 90`; rows that went away stayed.
- **Widgets in a tree ignored the keyboard.** The router read `spec.keys`, which
  no widget set. A click did change a widget's value, and nothing redrew. Every
  widget now sets the new `onKey`, input that was acted on redraws, pressing
  something focusable focuses it, and a widget with no `id` is given one, since
  focus is held by id.
- **`✓ ✔ ✗ ★ ⚠ ❯ ❤` were measured as two columns.** Whole symbol blocks were
  taken for emoji. Width now follows East Asian Width and `Emoji_Presentation`:
  11,185 disagreements with a terminal over 84,522 characters are down to 1,172,
  nearly all of them newer than the Unicode version that terminal implements. A symbol
  followed by VS16 (`⚠️`) is still two.
- **Fractions beside a fixed size were not shared in proportion.** `[22, '1fr',
  '1fr']` in 72 gave 35 and 13. A linear solver minimises the sum of the errors,
  where taking ten from one panel costs the same as five from each of two.
- **`wrapAnsi` repeated wide characters** at a break inside a word, and
  **`sliceAnsi`** could return one column more than it was asked for.
- **`compositeLayers` gave a wide glyph one cell**, shifting the rest of the row.
- **`createSplit` lost the first step of a drag**, measuring from where the
  pointer already was.
- **Any redraw between two mouse reports read as the pointer leaving and coming
  back**, because targets were compared by an object made anew each frame.
- A closed `createModal` was still a Tab stop. `keep: true` left the shell prompt
  wherever the last change had been.

### Added

- **`layout: 'grid'`** — `grid: { columns, rows, areas, columnGap, rowGap }`, with
  children placed by `area`, by `cell` (with spans), or by flowing into what is
  free. A name the grid does not have throws `ANSIMAX_GRID_AREA`.
- **`float: { x, y }`** — takes no room, covers what is under it, stays on screen,
  and is what a click there finds.
- **Containers that clip and scroll.** `overflow: 'hidden' | 'scroll'` applies to
  children, `scrollbar: true` draws one, and children stay off their parent's
  border. `onLayout` reports sizes, `onReveal` where focus went.
- **Widgets:** `createButton`, `createInput`, `createMaskedInput`, `createSelect`,
  `createOptionList`, `createSelectionList`, `createCollapsible`,
  `createScrollView`, `createSwitcher`, `createMarkdownView`, `createLink`,
  `createDigits` (and `bigDigits`), `createRule`, `createProgressBar`,
  `createLiveSparkline`, `createKeyHints`. `wired` connects one of your own.
- **`createPilot`** — run an app with no terminal and press, type, click, drag,
  hover, wheel, paste and resize it. **`App.rectOf(id)`**.
- **`createFrameRenderer`** — `renderFrame` for a sequence of frames, clearing
  included.
- `createTextArea` takes pastes.

### Faster

Microseconds, median, each build in its own process
(`bench/compare/dashboard-ansimax.mjs`).

```
                                1.13.0     1.14.0    1.14.0 (Bun)
one of 40 panels changes           964      49-63           41-44
all 40 change                    1,209     96-102           91-94
list of 200, scrolling               -      94-96           76-77
list of 2,000, scrolling             -    284-295         197-202
bytes, one / all              38 / 810   58 / 852        58 / 852
solveSizes                        30.4        1.3
encodeQR, version 2 / 40    128 / 6,574  29 / 1,727
```

1.13.0's byte counts are lower because it was not writing everything it should.

- **Rewriting.** Cells compare as integers; each unchanged gap is written over or
  jumped by exact cost, styles included, which is optimal gap by gap (checked
  against a dynamic program). Blanks are erased with `ECH` when that is shorter.
- **Repainting.** Only rows a changed node covers are painted again. 40,000
  random frames matched painting from nothing, cell for cell.
- **Solving.** Water-filling, in O(n log n), with the simplex kept for real
  conflicts; answers are remembered by their numbers.
- **Lists.** Rows out of sight are not drawn, and a leaf that states its size is
  not measured.
- **QR masks** are scored 32 modules at a time (`src/qr/mask.ts`): 1,920 symbols,
  22,911,360 modules, 0 different from 1.13.0.

### Changed

- Rows from `compositeLayers` no longer end in a second, redundant reset.
- `isEmoji` says what a character is and no longer implies its width.
- In a `layout: 'grid'`, `'auto'` tracks are exactly as big as their contents.
- `verify:algos` explains each difference it now expects from 1.12.2, rather than
  requiring identity from functions that were wrong.

```
jest               5,460 tests / 72 suites
coverage           100% statements · functions · lines
```

## [1.13.0] — Boxes first, then content

The release that answers what 1.12.x left open. The widgets existed; every one
of them had to be handed a `width: 40` by hand, because nothing in the tree
could tell a table how wide it was.

Up to 1.12.2 `layoutTree` was a **block tree**: `layout: 'rows' | 'columns'`
plus a `gap`, every node handed the whole terminal as its size, and a node's
rect taken from *whatever its `view` happened to draw*. That is backwards for
anything with a sidebar. This release inverts it — boxes are solved first, then
each node draws into its box.

```js
const { layoutTree } = require('ansimax');

layoutTree({
  id: 'root', layout: 'columns', gap: 1,
  children: [
    { id: 'side', width: 14, border: 'rounded', title: 'Files', view: () => ['a.ts', 'b.ts'] },
    { id: 'main', width: '1fr', border: 'rounded', title: 'Editor', view: () => ['const x = 1;'] },
  ],
}, { width: 40, height: 4 }, null).lines.join('\n');
```

```
╭ Files ─────╮ ╭ Editor ───────────────╮
│a.ts        │ │const x = 1;           │
│b.ts        │ │                       │
╰────────────╯ ╰───────────────────────╯
```

The sidebar asked for 14 and the editor for the rest; the gap came out of the
middle, not out of either.

### Added — sizing on the node

`width` and `height` take a number, a fraction (`'2fr'`), or `'auto'`, with
`minWidth` / `maxWidth` / `minHeight` / `maxHeight`, `padding`, `border` with
an optional `title`, and `overflow: 'visible' | 'hidden' | 'scroll'`.

**No second constraint system.** `src/solver/` has had a Cassowary
implementation since phase 11 and this does not use it. A tree layout is
*hierarchical* — once a parent's box is known its children are a one-axis
fitting problem, and nothing outside that parent can change the answer. So
`solveLayout` walks parents-first and calls the existing `solveSizes` once per
parent. A global system would re-derive the same numbers and charge for the
privilege of being able to express constraints a tree cannot have.

The one thing that bit, and it is worth writing down: `solveSizes` weights
`prefer` by `weight`, so a fractional child must pass **weight only**. The
first draft passed `prefer: 0` as well, which reads as *"I would like to be
zero, and I mean it twice as much as my siblings"* — and gave a `2fr` panel
one column. Measured directly: `[9, 0, 27]` with the preference, `[9, 18, 9]`
without.

### Added — form controls and a validation contract

`createCheckbox`, `createSwitch`, `createRadioGroup`, `createSlider`. Each one
reads `ctx.width` rather than taking a number, which is only possible now that
something upstream knows the width.

```
checkbox  "[x] Ship it           "
switch    "Dark mode        [off]"
slider    "Vol ━━━━━━━●─────── 50"
radio     "( ) Fast              "
          "(•) Small             "
```

`createForm` holds the fields and the errors and no layout at all — before
this phase it would have had to own the layout too, because nothing else could
have measured a field.

```js
const form = createForm({
  fields: [{ name: 'tls', widget: tls, validate: (v) => (v ? null : 'TLS is required') }],
});
form.validate();      // false
form.errors();        // { tls: 'TLS is required' }
form.errorOf('tls');  // 'TLS is required'
form.firstInvalid();  // 'tls'  ← in field order, so focus lands top-most
```

An error is **a state of a field**, not a thrown exception and not a list
returned on the side. `validators` ships `required`, `minLength`, `maxLength`,
`range` and `pattern`; a form-level `validate` runs only once every field has
passed, so a cross-field rule is never asked about values already known to be
wrong.

### Added — the rest of the gallery

- **`createLogView`** — follow mode that lets go when the reader scrolls up and
  resumes on its own at the bottom, over a bounded ring buffer. The offset is
  an index into that buffer, so discarding from the front moves it; without
  that the view jumps a line every time the buffer wraps.
- **`createSplit`** — a divider dragged with **pointer capture**, because the
  pointer leaves a one-cell divider on the first movement and every report
  after that lands on a pane. What a drag changes is a box size, which is why
  it needed this release's other half.
- **`createStatusBar`** — left / centre / right, with the centre centred *in
  the bar* rather than in the gap between the sides. They are different things
  the moment the two sides differ, and centring in the gap is what makes a
  clock drift as it ticks.
- **`createToasts`** — expiring **on read** instead of on a timer: nothing to
  clear, no callback firing into a stopped app, and a test that advances a
  number instead of waiting.
- **`createMenu` / `createMenuBar`** — two cursors, one along the bar and one
  inside the open menu, which is the only thing that makes Left/Right change
  menu while Up/Down move within it.

Default toast marks are `i √ ! x` and not `ℹ ✓ ⚠ ✗`, because `✓` (U+2713) and
`✗` (U+2717) are East-Asian **ambiguous** and this library's own `charWidth`
resolves ambiguous to 2 — the conservative answer. As marks they left a hole
in every notice.

### Fixed — `compositeLayers` counted escape bytes as cells

Compositing split rows with `[...row]`, so each character of an SGR sequence
consumed a cell: `\x1b[7mabcdef\x1b[27m` composited as **2 visible cells of
6**. The new `toCells` attaches a pending CSI sequence to the cell that
follows it, and a row left with an open style now ends with `\x1b[0m`.

This is the one deliberate output change in the release. `verify:algos`
asserts it rather than comparing it: 45 unstyled inputs stay byte-identical,
and the 2 styled cases are pinned to the corrected output.

### Fixed — `padding: { left: 1 }` silently meant no padding

`Padding` was the CSS shorthand only — a number, `[v, h]`, or
`[t, r, b, l]` — and an object fell through to a guard that returned four
zeros. TypeScript rejected it; plain JavaScript got no padding and no
complaint, which is the worst of both. Named sides are now a fourth accepted
form, with the same flooring and rounding as the rest.

`usesSizing`, `edgesOf`, `borderStyleOf`, `fixedOf` and `fractionOf` are now
re-exported from the package root as well as from `ansimax/tui`, which is
where anyone writing a container reaches first.

### Compatibility

A tree that declares no sizing lays out exactly as it did. That is not an
argument, it is `usesSizing` walking the tree for any sizing property and
handing anything without one to the original code path — and **66
`layoutTree` comparisons against the published 1.12.2** in
`.verify/identical-to-published.mjs`, which runs **1,718,737** comparisons in
total and reports zero differing.

```
jest               5,341 tests / 68 suites
coverage           100% statements · functions · lines
verify:algos       1,718,737 comparisons vs 1.12.2, 0 differing
find-duplication   4 repeated bodies, 4 triaged, 0 to answer for
```

### Measured and rejected — five regressions that were not there

`npm run bench:check` flagged `visibleLen` (2 cases) and `renderFrame` (3
cases) between 1.61x and 1.85x slower. Both functions are **byte-identical**
to the published 1.12.2 in the compiled bundle, and timed alone, each build in
its own process:

```
visibleLen/ascii-1kb      new 3.10-3.22 µs   published 3.16-3.21 µs
renderFrame/80x24-1-edit  new 1.042-1.065    published 1.062-1.075
```

The baseline was **not** re-saved. Moving it to match a noisy run is how the
next real regression gets hidden. The reasoning is recorded in
`bench/bench.mjs` beside the megamorphic-A/B finding from 1.12.2, so it is not
re-planned next release.

### Renamed — `ansimax-native` is `ansimax-engine`

The planned sibling project — same API, Rust engine underneath — is
`ansimax-engine` in the architecture and roadmap documents. `-native` reads as
*mobile* after React Native, and a name that marks rank (`-pro`,
`-advanced`) ages backwards the day the faster one becomes the normal one.
Entries in this file and in the release notes keep the old name where they
were written with it.

## [1.12.2] — One cursor, one box, one tree

A cleanup release. No new API, no new behaviour — except where two copies of
the same thing disagreed, which turned out to be the interesting part.

The duplications were found by measuring rather than by reading:
`.verify/find-duplication.mjs` normalizes every function body to its shape and
hashes it, compares literal tables, and compares a table's *values* ignoring
its keys. **17 cross-file duplications** at the start, **4** at the end, and
those four are triaged in the checker itself with the reason each one stays.

`npm run verify:algos` compares this build against the published **1.12.1**
over **1,718,624** inputs and reports zero differing — with new sections for
every module the cleanup touched: `ascii.box` in all six styles,
`ascii.table` in all six borders, `components.table`, `renderTree` in all four
styles over five shapes, and `encodePNG` over ragged and transparent grids.

### Fixed — a spinner revealed the cursor an animation still wanted hidden

Three modules each kept their own reference count for cursor visibility.
Inside one module that works. Between them it does not, and `loaders` carried
a comment arguing for the split the wrong way round: *"scoped here since
loaders and animations may both run independently"* — which is the argument
for sharing the count, not for copying it.

Measured on 1.12.1, an animation and a spinner running together:

```
animation hides      HIDE   ← animations' counter 0 -> 1
spinner starts       HIDE   ← loaders' counter 0 -> 1, hides again
spinner stops        SHOW   ← and reveals it, mid-animation
animation releases   SHOW
```

With one owner that is `HIDE`, nothing, nothing, `SHOW`.

`utils/cursor-owner.ts` holds the count. `resetCursorRefCount`,
`resetFramesCursorCount` and `resetLoaderCursorCount` all still exist and all
now reset the one counter, which is what makes them agree.

### Fixed — nine process listeners restoring one cursor

A fourth copy of the crash-handler block lived in `utils/ansi.ts`, and that
one already runs on the first `hideCursor()`. So the three modules were
installing a second, identical set on top of handlers that were already there.
Measured, after a spinner and a frame playback:

```
1.12.1   exit=3  SIGINT=3  SIGTERM=3
1.12.2   exit=1  SIGINT=1  SIGTERM=1
```

Node starts warning at eleven.

### Changed — the tree widget draws the connectors the renderer draws

`renderTree` and `createTree` both drew trees and each carried its own glyphs.
They disagreed:

```
renderTree        createTree (1.12.1)
├── index.ts      ├─ index.ts
│   └── app.ts    │  └─ app.ts
```

Four cells against three, in one library, for one shape. `trees/chars.ts` now
holds the table and both read it, so **`createTree` renders four cells wide**
— a visible change, and the reason it lands one release after the widget
shipped rather than later.

The widget gains the other three styles with it:

```js
createTree({ roots, style: 'ascii' });
// v src
// +-- index.ts
// `-- > tui
```

The markers follow the style, because a terminal that cannot draw `├──`
cannot draw `▾` either: `ascii` gives `v` and `>`. An unknown style falls back
to `normal` rather than drawing nothing.

### Changed — one box-drawing table, not three

`ascii/table.ts`, `components/index.ts` and `ascii/shapes.ts` each carried the
glyphs. The first two held the same four styles under different key names
(`ml` for `teeRight`, `cx` for `cross`), which is why the literal comparison
could not see it and the value comparison could. They also **disagreed on
which styles exist**: `components` had no `ascii` border, so the same library
could draw an ASCII table and not an ASCII panel, and nobody decided that.

`utils/box-chars.ts` holds all six styles and the full junction set. Every
module's own style union is unchanged — widening a public surface is a
decision for another release, not a side effect of removing a copy.

### Cleaned up

- `gridHasAlpha` and `hasTransparency` were the same function under two names,
  in the two encoders that have to agree about what a missing pixel means.
  One of them now, in `images/pixels.ts`.
- `createCommandPalette` and `createTextArea` each wrote out the change-report
  logic that `widget.ts` already exports as `reportChange` — the duplication
  that makes a contract advisory. Both call it now.
- The idempotent unsubscribe closure in `tui/bus.ts` and `tui/router.ts` is
  `detachOnce`. The bus keeps a Map-of-lists variant and says why.
- `dimension` in `tui/app.ts` and `size` in `plugins/renderer.ts` were one
  rule with two answers for "nothing". `pickSize` answers the shared part.
- The coded-error pattern — build, cast, attach `code`, throw — was written
  out at five call sites. `codedError` does it.

### Verification

```
tsc, biome                 clean, 177 files
jest                       5,143 tests / 65 suites
coverage                   100% statements, functions, lines
verify:docs                examples, links, documented outputs, claims
find-duplication           17 -> 4, all four triaged with a reason
verify:algos               1,718,624 comparisons vs 1.12.1, 0 differing
```

## [1.12.1] — The input layer: three bugs, and the protocol that ends them

A patch release that began as "add the kitty keyboard protocol" and turned up
three defects in 1.12.0 on the way. Each was found by *running* the thing
rather than reading it, and each had been shipped.

`npm run verify:algos` compares this build against the published **1.12.0**
over **1,696,960** inputs and reports zero differing — including every key
the old build recognized, and every one of 18 bindings against each of them.
It also reports the fix as a number: **1,127 inputs that 1.12.0 called
`unknown` now parse.**

### Fixed — a 50-line paste ran as 50 commands

`splitSequences` is stateless, and a terminal does not promise that one
`data` event holds whole sequences. Nothing asked for bracketed paste, so
pasted text arrived as the keys it looks like:

```
paste 3 lines, before   unknown, l,i,n,e,a,1, return, ..., unknown   (3x Enter)
paste 3 lines, after    one paste event, text 'linea1\nlinea2\nlinea3'
```

In a list that activated three rows. In an editor it ran three commands.

### Fixed — a held arrow key typed a capital A into your document

The same statelessness, and the worse of the two. Split a sequence across
chunks — a held arrow, a fast drag, a full pipe buffer — and the old decoder
reported `unknown` for the `\x1b[` half and then **the letter `A`** for the
rest:

```
chunk '\x1b['  ->  unknown        chunk 'A'  ->  the letter A
```

### Fixed — no emoji could be typed at all

`parseKey` tested `sequence.length === 1`, and an astral code point is two
UTF-16 units. Every emoji, every rarer CJK ideograph and every musical
symbol parsed as `unknown`, so a text field silently dropped it. Verified
against 1.12.0: `parseKey('😀').name` was `'unknown'`, and is now `'😀'`.

### `createInputReader` — the piece all three needed

One decoder that holds state between chunks. It completes a split sequence
when the rest arrives, delivers a paste as a single `paste` event whose text
is never matched against bindings — so a pasted `\x03` stays text — and
decodes the focus reports `\x1b[I` and `\x1b[O`.

A lone trailing `ESC` is genuinely ambiguous: the Escape key, or the first
byte of something still arriving. It is held rather than guessed at, and
`flush()` resolves it; `createApp` wires that to a 25 ms timer you can change
with `escapeDelay`. Half a CSI is *not* ambiguous — merely unfinished — so it
is never flushed on a timer, which was a bug in this release's own first
draft: `escapeDelay: 0` reintroduced the stray capital A.

Statefulness came out free. The reader was 19% slower per arrow key than the
stateless path until the cause showed up in a profile — `classify` was
running the SGR mouse regex on every keystroke — and a two-byte prefix check
removed it:

```
                        parseKeys   createInputReader
typing                  0.125 µs    0.121 µs
arrow keys              0.154 µs    0.147 µs
paste, 50 lines                 —   2.24 µs
```

Parity, within noise, and correct across a chunk boundary.

### Added — the kitty keyboard protocol

The hole every terminal had before it: `Ctrl+Shift+K` and `Ctrl+K` send
identical bytes, `Ctrl+Enter` sends nothing, and `ESC` cannot be told from
the start of a sequence. `createApp({ keyboard: true })` asks for it and
pops the flags off the terminal's own stack on the way out.

`parseKey` reads the full form — `CSI code:alternates ; modifiers:event ;
text u` — and `KeyEvent` gains `super`, `hyper`, `capsLock`, `numLock`,
`kind` (`'press' | 'repeat' | 'release'`) and `text`, all optional, so no
existing type breaks. The functional key numbers come from the
specification, not from memory: F13 starts at **57376** rather than
continuing the previous block, which is exactly what a reasonable guess gets
wrong.

Two consequences worth knowing. `matchKey` never matches a release — with
event reporting on, every key produces both, and matching each would fire
every binding twice. And it *ignores* Caps Lock and Num Lock, which are
states rather than held keys: a binding must not stop working because Caps
Lock is on.

Off by default, because it changes what the terminal sends: with it on,
`Ctrl+I` stops arriving as Tab and `Ctrl+M` stops arriving as Enter. Correct,
and still a change.

### Fixed — `trapsFocus` was a declaration nobody read

`createModal` has declared `trapsFocus` since 1.12.0 on the stated grounds
that the focus ring belongs to the application. The application never looked
at it: `grep trapsFocus src/tui/app.ts` returned nothing, so Tab inside an
open dialog walked straight into the form behind it.

The app now honours it, innermost trap first, and ignores a trap with nothing
focusable inside — Tab doing nothing at all is the worse failure. Closing a
trap **puts focus back where it was**, through nested dialogs in order, which
is what every toolkit does and what 1.12.0 did not.

### Fixed — focus pointed at nodes that had left the tree

`app.focused()` kept naming a node after it was gone, and the next Tab
started over from the top. Focus now moves to the nearest survivor, forward
through the previous ring and then backward, so closing a row leaves focus
on its neighbour. `NodeSpec` gains `onFocus` and `onBlur`, which the render
pass cannot replace: `focused` in `ViewContext` says what is true now, not
that it just changed.

### Added — `createTree`

The widget the gallery was most obviously missing, and the only one in the
set that needs an algorithm rather than a layout: how many rows a tree has
depends on what is expanded.

The structure is flattened to the rows visible under the current expansion,
cached until something invalidates it, and the render reads only the window
out of that array.

```
100 branches x 1,000 leaves       collapsed    expanded
rows                                     100     100,100
render a 20-row window              12.6 µs     16.5 µs
render height 5 / height 200          2.5 µs      100 µs
```

The window, not the tree. Guide lines (`├─ └─ │`) are walked from each row's
parent at draw time — O(depth) for the rows on screen, 26.6 µs for 20 rows at
depth 60 — rather than cached per row, which would be a string per row and
180 bytes times every row at that depth to save microseconds on the twenty
being looked at.

Keys are one navigation axis: Right opens then descends, Left closes then
climbs. Space toggles, Enter activates, a click on the twisty toggles and a
double click activates. `reveal(id)` opens every branch on the way to a node.
Lazy branches declare `expandable` and are asked for their children once.

### Added — synchronized output and focus reporting

Each frame is wrapped in `?2026` so a terminal that supports it shows the
frame whole instead of mid-redraw; one that does not ignores the markers.
A frame that changed nothing emits nothing, markers included.
`onFocusChange` asks for `?1004` and tells an app when its window lost focus,
so it can stop animating what nobody is looking at.

### Cleaned up

`splitForMouse` and `isMouseReport` are gone from `app.ts` — the reader
classifies a mouse report itself, so the app no longer re-tokenizes the chunk
to find them. `matchKey` and the keymap's canonical form now share one
binding parser instead of two copies that drifted the moment one learned a
new modifier. `createTree` grew the same three-line "put the selection back"
block in three methods and it is one `restructure()` now.

### Verification

```
tsc, biome                 clean, 172 files
jest                       5,133 tests / 64 suites
coverage                   100% statements, functions, lines
verify:docs                example blocks, links, claims
verify:algos               1,696,960 comparisons vs 1.12.0, 0 differing
```

## [1.12.0] — Phase 15 closed: interaction, widgets, and a 64x frame

The release that makes ansimax something you build an app *in* rather than
with. Phase 15's nine items are done, and the measurement that mattered most
was not in any of them.

Every figure below was taken in one process with the two builds interleaved,
best of five, against the published **1.11.2**. `npm run verify:algos`
compares the two over **422,923** inputs — every code point in the BMP
through seven width functions, alignment, palettes, Sixel, QR symbols module
by module, stylesheet resolution, pipeline order — and reports zero
differing.

### A single `─` was costing 62.7% of every frame

Profiling a 40-panel layout to find out what Phase 14 should improve next
gave an answer that was not about layout at all: **62.7% of the time was
`Intl.Segmenter`**, with another 15% in the garbage it produced.

The width fast path, added in v1.9.4, stopped at printable ASCII. Every row
with a border, a rule, a Braille chart or an accented word fell off it and
went through full grapheme segmentation. That is not an edge case — it is
what a terminal UI is made of.

The fast path now covers the ranges where one code unit is reliably one
grapheme of width one: box drawing, block elements, Braille, arrows,
mathematical operators, Latin Extended, Greek, Cyrillic.

```
visibleLen/box-rule         22.6 ->  0.151 µs   149.58x
visibleLen/box-row          11.4 ->  0.110 µs   103.50x
visibleLen/braille          22.1 ->  0.184 µs   120.13x
visibleLen/accents          20.0 ->  0.289 µs    69.27x
wrapAnsi/box-row            14.0 ->  0.963 µs    14.50x
padEnd/box-row              10.8 ->  0.193 µs    56.14x

layoutTree, 40 bordered panels   8,436 -> 131 µs    64.33x
```

At 60 fps that last line is 506 ms of CPU per second before, and 7.9 ms
after — the difference between a TUI that cannot hold a frame rate and one
that barely notices.

Two things kept this honest. The ASCII path is a **separate first pass**, so
the case that was already fast pays nothing: folding both into one loop with
a lazy table lookup inside measured 9% slower on pure ASCII, which is the
version that was almost shipped. And the ranges are not a judgement —
`.verify/fast-path-exact.mjs` walks all **4,217** code points they claim and
checks each against `Intl.Segmenter` and `charWidth`, in isolation and
between two neighbours, so a range wrong by one fails loudly.

The private use area, U+E000–U+F8FF, is deliberately **not** claimed. Every
code point in it segments and measures as width one, so the checker offers
it — but a terminal with a Nerd Font patched in draws many of those glyphs
two columns wide, and nothing about the code point says so.

### Phase 15 — interaction

Three items, and the first three because the rest need them.

**Full mouse reporting.** `mouse` takes a mode now: `'click'` (`?1000h`, what
1.11.2 did), `'drag'` (`?1002h`, motion while a button is down), `'motion'`
(`?1003h`, every movement). Motion floods a slow link, so it is asked for
rather than assumed.

**Gestures, derived from reports.** A terminal reports presses, releases and
motion; it does not report clicks, double clicks, drags or hovers. Every
program re-derives those, usually slightly wrong, so `createGestureTracker`
does it once:

- A **click is not a press** — a press that moves and releases elsewhere is a
  drag, and calling it a click on the release target is how a list selects
  the row the pointer slid onto.
- A **drag does not change target.** The node that was pressed keeps
  receiving the whole gesture, which is what makes dragging a divider work
  past its own edge — without capture the drag stops arriving exactly when it
  becomes useful.
- A **double click is not two clicks**, it is two presses on the same cell
  inside a window, and the count keeps climbing because a triple click
  selects a line everywhere.

It is pure: a clock reading comes in with each report, so the whole gesture
layer is tested with no terminal and no timers.

**A selection, as a value.** `selectionSpans` turns one into per-row column
ranges (`stream`, `block`, `line`), `applySelection` draws it by inversion
over whatever colours a row already has, `selectionText` reads it back, and
`clipboardEscape` writes OSC 52 — the only way a program over SSH reaches the
clipboard of the machine the human is at. Rows the selection does not touch
come back by reference, so the frame differ sees no change where there is
none.

The base64 is written out rather than taken from `Buffer`, and comparing it
against `Buffer` over 4,000 strings found the bug worth having: a lone
surrogate was being encoded as its own value, which is CESU-8 and not UTF-8.
It substitutes U+FFFD now, as every conforming encoder does.

### Phase 15 — the widgets

`createScrollable` holds the state the rest share: cursor, two-axis scroll,
keys, and a defined answer for content that changes underneath. The cursor
is clamped **on read**, so a filter that shrinks a table cannot leave it
pointing past the end; the wheel moves the window **without dragging the
cursor**, and snaps back the moment the cursor moves.

- **`createDataTable`** — sortable columns, row and cell selection, column
  resize by dragging a header edge, over a list too long to draw. Sorting
  permutes an index array rather than the rows, so the caller's array is
  untouched and 100,000 objects do not move. The sort is stable, because an
  unstable one reshuffles ties on the second click and the eye reads that as
  the table losing its place. The selected **row** survives a re-sort or a
  filter, not the selected position. Rendering the window of a 100,000-row
  table: 5.7 µs.
- **`createTextArea`** — multi-line editing with selection, word motions and
  undo. The **goal column survives vertical motion**, so passing through a
  short line and back returns to the column you left. **Undo coalesces** a
  run of typing into one step, because undo that steps back one character is
  undo nobody uses. And the cursor moves and deletes by **grapheme cluster**:
  one Backspace removes `👨‍👩‍👧‍👦` whole, all eleven code units of it, and the
  cursor can never come to rest inside one.
- **`createTabs` and `createModal`** — mostly about focus, which is the part
  that is actually hard. A modal that only looks like one lets Tab walk into
  the form underneath, where the user edits fields they cannot see;
  `trapsFocus` is a statement the modal makes for the application to honour,
  rather than an effect it causes behind the application's back.
- **`createCommandPalette`** — `fuzzySearch`'s ranking already knew that
  `gco` means "git checkout". What it could not do was filter like a palette:
  edit distance allows two errors, so a two-letter query matched almost
  everything and `sf` offered `Quit`. The palette filters by **alignment**
  instead — are my letters in here, in this order — which is both the right
  question and cheaper, since the bit-vector matcher never runs.

**A widget contract**, written before the gallery grew rather than after:
a widget is a factory returning state plus a `spec`, focus is the
application's to give, keys bubble unless genuinely claimed, and a change is
reported once through `onChange`.

### Phase 13 — a pipeline was re-deriving its own order every run

`createPipeline` rebuilt the edge list and ran Kahn's algorithm on **every
`run()`**, to arrive at the answer it had last time. It only changes when a
stage is registered. Cached, and invalidated by `use`.

While there: `await` on a plain value still costs a microtask turn, so a
pipeline of ten synchronous stages paid ten of them per run. Only something
thenable is waited on now.

```
pipeline, 3 stages      0.683 -> 0.097 µs     7.07x
pipeline, 10 stages     2.528 -> 0.170 µs    14.85x
pipeline, 30 stages     7.278 -> 0.458 µs    15.89x
```

`order()` returns a copy, because a caller that sorted the array it was
handed would otherwise quietly reorder the pipeline.

### Phase 12 — Lloyd refinement for the palette

Median cut is a *construction*, not an optimum: it stops when the boxes run
out, and each entry sits at the centre of whatever box it was handed.
`medianCutPalette(image, { refine: n })` asks the better question afterwards
— reassign every colour to the nearest entry it actually has, move each
entry to the weighted centroid of what it now owns, repeat.

```
mean Oklab error per pixel, 64 colours

image        refine:0   refine:2   refine:8
gradient       0.0235     0.0225     0.0221      -6%
photo          0.0405     0.0387     0.0380      -6%
skin           0.0103     0.0098     0.0095      -8%
noise          0.0469     0.0455     0.0446      -5%
```

Off by default, because a pass costs about what mapping the image costs:
2.12x at `refine: 2`. An entry that ends up owning nothing stays where it is
rather than being re-seeded onto the worst-served colour — the textbook move
chases outliers, and on a photograph it spends a register on one stray pixel.

### Measured and REJECTED — do not retry

- **Averaging the palette entry in the split space.** Cutting boxes in Oklab
  and then averaging in RGB looks obviously wrong, so it was changed and
  measured across five images at three sizes: the same, or a shade worse
  (0.0406 against 0.0405 on a photograph). The perceptual centroid gains what
  the trip back through sRGB and the rounding to eight bits takes away. The
  reasoning is in the source so it is not re-planned.
- **Running independent pipeline stages concurrently.** The DAG is right
  there and the idea does not survive contact with the contract: a stage
  transforms the value the previous one returned, so two stages with no
  declared dependency are still sequential in their data. Parallelising them
  would mean inventing a merge the contract cannot express.

### Cleanup

- `truncateAnsi` appended a reset escape unconditionally. It closes a colour
  run the cut may have left open, so it is needed only when the cut text has
  one — four bytes on every truncated plain cell, which a table pays once per
  cell per frame.
- `alignIn` in the palette returned the positions that happened to line up
  before a partial match gave out, which would highlight characters that are
  not part of any match. All of them or none.
- Five guards removed as unreachable, each replaced by the comment saying
  why: a zero-width table column (`shareWidths` floors them), a negative body
  row (the header branch owns row 0), a missing column mid-drag, a viewport
  position past the rows it was derived from, and two non-string row checks
  in the selection (a non-string row measures zero and never yields a span).
- The data table was assigning its node's `view` twice, and re-exporting
  `reportChange` from a second path.

### Tests

5,006 tests across 62 suites, 100% of statements, functions and lines.

---

## [1.11.2] — Phases 11 to 14 improved, and three plans the profile refused

Every figure was measured in one process with the two builds interleaved,
best of five, against the **published 1.11.1**. Nothing here changes an
answer: `npm run verify:algos` compares the two builds over **149,425**
inputs — alignment scores and positions, palettes, Sixel streams, palette
mappings, QR symbols module by module, and every shape of styled node — and
reports zero differing.

### Phase 11 — the ranking was doing the candidate's work once per pattern character

`alignScore` folded characters to lowercase STRINGS and asked
`positionBonus` for a position's bonus inside the matrix. Both depend only on
the candidate, and the matrix has `m` rows, so both ran `m` times for every
position. The fold is now a number and the bonus is computed once per
position, which leaves the inner loop reading typed arrays and doing
arithmetic.

```
fuzzySearch/20k-ranked      21,503 -> 14,706 µs     1.46x
align/score                  0.144 ->   0.080 µs    1.80x
alignPositions/rejected      7,391 ->      78 ns    95.34x
```

That last one is not a speedup, it is a missing check: `alignPositions`
allocated four `(m+1)·(n+1)` matrices and ran the whole recurrence before
discovering that the pattern did not occur in the candidate at all. It now
answers that first, the same way the scorer does.

Representing a folded character as a number is only sound if two characters
get the same number exactly when their folded strings match, and two
characters make that subtle. U+212A KELVIN SIGN lowercases to plain ASCII
`k`, so it has to collide with `k` deliberately; U+0130 LATIN CAPITAL I WITH
DOT lowercases to `i` plus a combining dot, two units, so it must NOT collide
with `i`. A fold one unit long is that unit's code and a longer one is
interned above the code-point range, which gets both right.

**`ALIGN_DEFAULTS` is now exported** — frozen, so no caller can re-rank the
whole process with one assignment, and readable, so tuning one weight does
not mean guessing the other seven.

```js
import { ALIGN_DEFAULTS, alignScore } from 'ansimax';

ALIGN_DEFAULTS.camel;                                                   // 7
alignScore('un', 'userName', { ...ALIGN_DEFAULTS, camel: 40 }).score;   // 75
```

It is also the sentinel `fuzzySearch({ rank: true })` passes, and that
mattered more than it looks. The weights were merged with
`{ ...DEFAULTS, ...weights }`, which allocated a merged object per candidate
— twenty thousand per search. Worse, freezing the defaults made that spread
**4.5x slower**: 85 ns against 19 ns for an ordinary object. Reading the eight
fields explicitly keeps the freeze and skips the slow path, and an identity
check means a call that passes no weights does neither.

### Phase 12 — the eight QR masks are a search, so it can be bounded

Only the lowest-scoring mask is kept, every penalty rule adds a non-negative
amount, and nothing ever subtracts — so a partial score that has already
reached the best complete score cannot come down, and the mask it belongs to
cannot win. Scoring stops there. The cut is `>=`, which keeps a tie going to
the mask tried first, exactly as scoring all eight and keeping a strict
improvement did.

Rule 2 also moved to the front. The rules are a sum, so their order cannot
change a complete score, and the 2x2-block rule is the largest contributor on
most symbols — which makes it the one that puts a losing mask over the bound
soonest. That reordering alone took v10 from 1.07x to 1.23x.

```
qr/encode-url                  229 ->    208 µs      1.10x
qr/encode-v10                  909 ->    738 µs      1.23x
qr/encode-large (1.2 kB)     4,480 ->  3,334 µs      1.34x
```

1,076 symbols compared module by module against the published build, across
all four error-correction levels: identical.

### Phase 13 — plugins can say which order they go in

Phase 13 built `topoSort` in v1.7.6 and gave it pipeline stages to order.
Plugins had no way to use it, so a plugin that extends another's theme, or
refines a capability the other registers, depended on the alphabetical order
a scan happened to produce.

```json
{
  "name": "ansimax-plugin-neon-dark",
  "keywords": ["ansimax-plugin"],
  "ansimax": { "plugin": "./plugin.js", "after": ["ansimax-plugin-neon"] }
}
```

`discoverPlugins` returns them in dependency order now, ties keeping the
alphabetical order so a scan is still the same from one run to the next. Two
decisions are worth stating:

- **A missing dependency is reported, not fatal.** It lands in the manifest's
  new `missing` field, because an optional dependency is a real thing and a
  plugin that works better alongside another still works alone — and
  "I installed it and nothing happened" usually has its answer there.
- **A cycle is reported, not thrown.** Discovery's contract is that it tells
  you what it found and what is wrong with it. Throwing from a scan would let
  one bad package in `node_modules` take down a program that never asked for
  it. The plugins in the loop stay in alphabetical order and each gets a
  problem naming the loop.

### Phase 14 — a stylesheet stopped being a list

`resolve` tested every rule against every node, so a node paid for rules
naming types it is not and ids it does not have, and the cost grew with the
sheet. A browser does not do that, and the reason is cheap to copy: a rule
naming `#total` can only match the node with that id, so file it under the
id and a node with another id never looks at it. Classes and types the same;
what is left is genuinely universal and short. A rule naming several classes
is filed under the first, since the node must have them all.

The point is not the constant factor, it is that the curve went flat:

```
rules in sheet      1.11.1        1.11.2     ratio
    12              0.301 µs      0.115 µs    2.63x
    44              0.465 µs      0.115 µs    4.06x
   204              1.164 µs      0.129 µs    9.02x
   804              3.343 µs      0.142 µs   23.58x
```

Each rule's properties are also flattened at compile time, which removes an
`Object.entries` allocation per rule per node. `explain` reports the same
selectors in the same order, verified over every shape of node a sheet with
ids, classes, types, states and multi-class rules can be asked about.

### Measured and REJECTED — do not retry these

Three plans, two of them mine from this release and one from the notes. The
rule that caught all three is the same one: profile, then measure the change
against the published build.

- **Carrying the partition key beside the index in `medianCutPalette`.** The
  quickselect reads `arr[order[k]]`, an indirect load per element, and
  gathering the range once to partition both arrays in lockstep should have
  turned every level after the first into a sequential read. It measured
  0.96x–0.99x. `order` is 48 KB and sits in L2, so the gather was never a
  cache miss — one extra load, against extra stores on every swap.
- **Bounding the palette mapper's nearest-entry search on the first
  coordinate.** Sort the entries by lightness, start at the nearest and stop
  when its square exceeds the best distance: exact, and asymptotically
  better. The crossover is at about 192 entries and a Sixel palette tops out
  at 256, so the whole useful range sits at or below it — 0.59x–0.80x from 8
  to 96 entries. The reasoning is recorded in the source so the next reader
  does not re-plan it.
- **`adler32`.** A profile put it at **31.6%** of a deflate, the largest item
  in it. Timed on its own it runs at 1,200 MB/s and is **2.2%**. V8's
  sampling profiler misattributes a tight numeric loop badly, and the check
  is to time the function alone before believing its share. It was already
  blocked at NMAX and already carries a note that zlib's DO16 unrolling
  measured slower here. Nothing to fix.

A fourth plan was dropped rather than rejected: optimal mixed-mode
segmentation for QR, which would shrink some payloads by a version. It is a
dynamic program whose cost model has to agree with the bit counter exactly,
and this project's standard for codec work is verification against an
external decoder. It stays open, with that standard attached.

### Fixed

- A profile of `encodeSixel` reported `partition3` at **78.5%**, which sent
  the first hour of this release at the wrong function. The harness was
  calling `medianCutPalette(img, 64)` — the second argument is an *options
  object*, so it silently ran 256 colours and 255 splits. At the real 64 it
  is 5.9%. Three ad-hoc harnesses had the same mistake, and the tell was
  three "different" cases reporting identical times.
- `.verify/`'s harnesses each hard-coded an absolute path to the machine they
  were written on, so committing them would have shipped scripts nobody else
  could run. They derive the repository root from their own location now, and
  the deflate harness fetches its reference build from the registry instead
  of expecting an unpacked copy. `npm run verify` runs all of them.
- `llms.txt` was listed in `package.json`'s `files` but never committed, so
  it reached neither the repository nor the 1.11.1 tarball — the release it
  was published for. It has since been dropped from the project entirely.
- A `.d.ts` subpath entry in a v1.0.x changelog entry advertised an import
  the package has never supported; the documentation checker verifies
  documented subpaths against `package.json` now, which is what found it.

### Tests

4,806 tests across 58 suites, 100% of statements, functions and lines.
Three guards were deleted rather than covered, each because this release made
it unreachable and each replaced by the comment saying why: the position
bonus no longer needs its own check for position zero, and the cascade no
longer needs to re-test an id or a class list that the index already
guaranteed.

---

## [1.11.0] — Phases 13 and 14 closed, springs solved instead of stepped

Every figure here was measured in one process with the two builds interleaved,
median of seven or more, against the **published 1.10.4**. Two regressions were
flagged by `bench:check`; both were in code nobody touched and both measured
faster when checked properly.

4,767 tests across 58 suites, 100% of statements, functions and lines,
`biome ci` at zero warnings. 432 named exports.

### Phase 14 closed — devtools and scoped styling

**`createInspector`** makes the reactive layer's promise checkable. "A write
redraws exactly what it should" is a claim about something invisible: the
dependency graph lives in closures, and when a frame redraws more than it
needed there is nothing to look at. The inspector keeps, per node, what the
node drew and how often that changed — so a node whose `renders` keeps
climbing while its `changes` does not is re-rendering for nothing, which is
almost always one `signal.get()` in the wrong place.

- It **observes rather than instruments**: no hooks into `signal`, no proxy
  around the views, nothing that changes what it measures. It compares
  successive layouts, which the app already produced.
- "Changed" means **the node's own lines changed**, not that its rectangle did.
  That distinction needed `layoutTree` to record what each view returned —
  otherwise the only way to find out is to call the view again, which doubles
  every side effect in it. `'count: 0'` and `'count: 1'` are the same width,
  and a size-only check would have missed every digit.

**`createStyleSheet`** is the stylesheet a component tree was missing. A view
that colours its own text works until there are twenty views; then the colour
of a heading is decided in twenty places.

```js
const sheet = createStyleSheet({
  '*': { color: '#cdd6f4' },      // every node
  heading: { bold: true },         // a type
  '.muted': { dim: true },         // a class
  '#total': { color: '#a6e3a1' },  // one node
  'row:focus': { inverse: true },  // a state
});
```

The cascade is the browser's, in the same order and for the same reason: an id
names one node, a class names a set, a type names a kind, `*` names
everything, and a tie goes to the rule declared last. `color`, `bg` and `dim`
inherit; `bold`, `italic` and `underline` do not, because a bold panel should
not make every label inside it bold. `explain()` lists which selectors matched,
for when a cascade is not doing what it looks like it should.

It is deliberately the same vocabulary as Phase 15's AXSS design — type, id,
class and state selectors, a compile-time cascade, a flattened state handed to
the renderer — so this is the layer that will consume it.

### Phase 13 closed — plugin discovery

The last item was a "theme marketplace", and most of what that phrase means is
not a library's job: a place to browse and a reason to trust what is there is
npm's work. What *is* a library's job is the half npm cannot do, and that is
what shipped.

`discoverPlugins` finds installed packages that declare themselves, reads what
they contribute, and says which ones are not usable and why. Two decisions:

- **Discovery reads, it does not execute.** `loadPlugin` is a separate call the
  caller makes deliberately. A function that scanned `node_modules` and ran
  whatever it found would be a supply-chain hazard dressed as a convenience.
- **The filesystem is injected**, defaulting to `node:fs` lazily — the same
  rule the file picker follows. So it is testable without a disk, and it works
  over anything that can list names and return text.

Scoped packages are followed one level down, because `@acme/ansimax-theme`
lives two directories in and a scan that stopped at the top would miss every
scoped plugin.

### Phase 6 — the spring was running 22% fast, and nobody could have seen it

A spring animation is one differential equation, `m·x″ + c·x′ + k·x = 0`, and
until now this library integrated it: a fixed `dt` of 1/240, advanced by
however many steps fit each frame. That loop had a defect worse than drift.

The frame interval never divides the fixed timestep, so the accumulator always
over-ran — by a different amount at each frame rate:

```
fps   frame   steps   simulated   real    speed
30     33ms       8     33.33ms   33ms   1.010x
48     21ms       6     25.00ms   21ms   1.190x
60     17ms       5     20.83ms   17ms   1.225x
120     8ms       2      8.33ms    8ms   1.042x
```

**At the default 60 fps every spring in the library ran 22.5% fast**, and the
error was not monotone in the frame rate, so no amount of tuning the config
would have found it. Peak deviation from the true curve reached 31% of the
travel on a springy config.

This equation has a closed-form solution, so none of that was necessary.
`springAt(t, motion)` is the exact state at time `t` — three regimes, each with
its own formula, chosen by the damping ratio `ζ`:

```
ζ < 1   underdamped        e^(−ζω₀t)·(A cos ω_d t + B sin ω_d t)
ζ = 1   critically damped  e^(−ω₀t)·(x₀ + (v₀ + ω₀x₀)t)
ζ > 1   overdamped         C₁e^(r₁t) + C₂e^(r₂t)
```

Checked against RK4 integration of the same equation at `dt = 1e-5`, written
from the equation rather than from the formulas: **agreement to 2.8e-13
relative**, which is floating-point equality. It *is* the solution.

What that buys, beyond being right:

- **Frame-rate independence.** A frame that arrives 3 ms late is drawn 3 ms
  along the real curve instead of two extra ticks along an approximate one.
  That is the difference between a stutter and a lurch, and it is why the
  motion is smoother rather than merely more accurate.
- **`springDuration`** says how long the motion will take *before* it starts,
  found by solving the decay envelope. `Infinity` for an undamped spring,
  because that is the honest answer rather than a number that is wrong.
- **`createSpring`** retargets mid-flight carrying the exact velocity across,
  so a value chasing a moving target traces one continuous curve. Verified
  continuous to 3.6e-15 in both value and velocity at the handover.
- **`springTerms`** exposes `ω₀` and `ζ`, which are the numbers worth tuning —
  "how fast" and "how bouncy" — rather than stiffness and damping together.

0.069 µs a sample, 14.5 million a second.

### Phase 11 — ranking by alignment, because edit distance cannot see an abbreviation

Type `cfg` against a list of files and every candidate containing those three
letters ties at distance 0, so the order is whatever the array happened to be.
`config.json`, `.eslintrc.cfg` and `scaffolding.ts` are indistinguishable to
Myers, and they are obviously not equally good answers.

What distinguishes them is not *whether* the letters occur but *where*:
consecutively, at the start of a word, after a separator, at a camelCase hump.
That is an alignment problem, and the algorithm for it is **Gotoh's affine-gap
sequence alignment** — the same shape of dynamic program as the edit distance
next door, scored to a different question, charging more to open a gap than to
extend one.

`fuzzySearch(pattern, candidates, { rank: true })` keeps the filtering exactly
as it was — a candidate is kept when its edit distance is within `maxErrors`,
so typo tolerance is not traded away — and orders what survived by alignment.
`alignScore` and `alignPositions` are exported on their own, the second for
highlighting what matched.

Validated against exhaustive enumeration: every way a short pattern can land
in a short candidate, each scored from the documented rules by code that
shares nothing with the implementation. **4,010 cases, every score exact and
every reported position optimal.** That check found two bugs that reading the
code did not:

- The **consecutive bonus never fired**. It was gated on reading a flag off the
  gap row, which holds a score and not a flag, so `{ consecutive: 0 }` and
  `{ consecutive: 40 }` produced identical output. Fixing it needed Gotoh's
  actual two-matrix formulation — one for alignments ending in a match, one for
  alignments ending in a gap — because a single matrix cannot tell them apart,
  and telling them apart is the whole mechanism.
- The **traceback returned a valid alignment rather than the optimal one** on 7
  of 4,010 cases. The scores were right and the highlights were wrong, which is
  the kind of bug that ships.

0.613 µs a score. **Ranking costs about 4x the search**, which is the honest
number: 25 ms against 6.3 ms over 20,000 candidates. It is opt-in for that
reason. The matrix is trimmed to the span that can hold the alignment, which
on a clustered match — a path, an identifier, the common shape — is most of the
columns: 0.463 µs against 3.618 µs for the same candidate length with the
pattern spread across it.

### Phase 12 — the compressor's bottleneck was the bit writer

`deflate/scanlines-48k` was the largest number left in the benchmark, and the
recorded plan said to look at LZ77 and the block planner. A profile said
otherwise, which is the rule this project keeps relearning: **LZ77 was 11%, the
planner 13%, and `bytes.push` plus the `new Uint8Array(array)` conversion at
the end came to about 29% with the collector included.**

Two changes, neither allowed to move a byte on the wire:

- **The sink is a growable `Uint8Array`**, not a `number[]`. `finish` hands back
  a view rather than converting a million boxed elements. Sized at a quarter of
  the input and doubled as needed — sizing it to the input's full length would
  never need to grow and would ask for 50 MB to hold the 2 MB a 50 MB log
  compresses to.
- **Huffman codes are stored bit-reversed**, so a nine-bit code is one `bits()`
  call rather than nine. A code goes out most-significant-bit first, unlike
  every other field in the format; reversing it once per symbol per block
  instead of once per token is how zlib does it too.

```
deflate/scanlines-48k   1321 → 744 µs   1.78x
deflate/text-18k         550 → 255 µs   2.16x
deflate/level-9         1561 → 685 µs   2.28x
```

**Byte-identical over 6,419 streams** against the published 1.10.4 — every
level, `deflate` and `deflateRaw`, text, gradients, noise, long runs around the
match limits — and every one of them accepted by `node:zlib` and by our own
inflate.

### Context for a reader that is not a person

A new `llms.txt` at the repository root (removed in December 2026): what the library is, how
it is arranged, what it believes, the algorithms it is built on, and where to
look — the whole shape at once, for an AI reading the repository rather than a
person scrolling a page. It ships in the package too, so a tool reading
`node_modules/ansimax/` finds it without cloning the repository.

### Fixed — the published types lied to ESM TypeScript consumers

`exports` carried one shared `"types"` pointing at `dist/index.d.ts`. A `.d.ts`
without `"type": "module"` is a *CommonJS* declaration, so TypeScript typed a
default import from an ESM file as the whole module namespace rather than the
default export. The consequence type-checked and then failed at run time:

```ts
import ansimax from 'ansimax';

typeof ansimax.springAt;         // 'undefined' — yet tsc accepted calling it
typeof ansimax.tween.springAt;   // 'function'  — the real path, which tsc rejected
```

`dist/index.d.mts` was already being built — byte-identical to `index.d.ts`,
and never consulted, because nothing in `exports` pointed at it. The fix is to
give each condition its own `types`, so the ESM entry resolves through the
`.mts` declaration and gets `export default` semantics:

```json
"exports": {
  ".": {
    "import":  { "types": "./dist/index.d.mts", "default": "./dist/index.mjs" },
    "require": { "types": "./dist/index.d.ts",  "default": "./dist/index.js" }
  }
}
```

Verified by compiling a consumer under `moduleResolution: "node16"` both ways:
`ansimax.springAt` is now rejected and names the default object's real shape,
`ansimax.tween.springDuration` and `ansimax.fuzzy.align` resolve, and the CJS
side (`import ansimax = require('ansimax')`) is unchanged. No runtime change —
the same two bundles ship.

### Verification is a command now

The harnesses written across the last releases moved into `.verify/` and run as
`npm run verify`. Each derived its repo root from a hard-coded absolute path,
which meant they only ran on the machine that wrote them; they now resolve it
from their own location, and the deflate harness fetches the published
reference build from the registry instead of expecting an unpacked copy.

```
npm run verify:docs    every code block executed, every link and anchor
                       resolved, every documented number re-derived
npm run verify:algos   the closed-form spring against RK4, the alignment
                       against exhaustive enumeration, the compressor
                       against the previous published build, byte for byte
```

A documented subpath is checked against `package.json` now too, which is what
caught a v1.0.x entry advertising `ansimax/markdown/block-parser` — the package
has only ever published a single entry point.

### Cleanup

- `layoutTree` records each node's own lines, which the inspector needs and
  which no longer requires calling a view twice to recover.
- The byte-cost model in `diff` moved into one shared function so the ASCII
  fast path and the measured path cannot disagree about it.
- Two unreachable guards removed rather than covered — one in the alignment
  traceback, one in the stylesheet's selector parser — each replaced by the
  comment that explains why it cannot fire.
- `BitWriter`'s three capacity checks became one `ensure`, because three copies
  of the same arithmetic are three places for it to be subtly different.
- `.npmignore`'s header documented behaviour it does not have. Packing with it
  and without it produces the same 49 files: while `"files"` exists in
  `package.json` every rule in it is inert, inside the whitelisted directories
  included — `examples/tsconfig.json` ships despite a `tsconfig*.json` rule.
  The file is kept for the one thing it does do, now written down: its mere
  existence stops npm falling back to `.gitignore`, which excludes `dist/`.
- `.gitignore` now covers profiler output (`.prof/`, `*.cpuprofile`,
  `isolate-*.log`), which every release produces because every release starts
  by profiling. It no longer ignores `__snapshots__/`: an uncommitted jest
  snapshot is written on first run and matches forever after, so ignoring that
  directory would turn any snapshot test added later into one that cannot
  fail.
- Measured and rejected: nothing this release. Measured and *kept* against a
  benchmark that showed no gain: the alignment matrix trim, because the
  benchmark's pool has the pattern spanning the candidate and the clustered
  case is 7.8x.

## [1.10.4] — Scrolling, axes, and the correctness fix that stopped costing anything

Every figure here was measured in one process with the two builds interleaved,
median of nine, against the **published 1.10.3** — not against this repo's
`HEAD`, which is a release behind, and not across separate `npm run bench`
runs, which on this machine swing far enough to invent regressions in code
nobody touched. Five did get flagged that way; all five were faster or level
when measured properly.

4,585 tests green across 54 suites, 100% of statements, functions and lines,
`biome ci` at zero warnings.

### Phase 9 — let the terminal do the scrolling

A damage-tracked redraw emits the rows that changed, which is right for a
dashboard and wrong for a log. Scroll a 40-row list by one line and *every*
row differs: the diff rewrites all forty, and thirty-nine of them are already
on screen one row up.

`renderFrame(prev, next, { scroll: true })` recognizes that and moves them
instead. `DECSTBM` names a band of rows and `SU`/`SD` slides its contents
within it, for about a dozen bytes however tall the band is.

```
200 frames of an 80x40 log:   228,922 → 19,800 bytes   (11.6x fewer)
```

- **Recognition is a vote.** Every row of `next` that also occurs in `prev`
  nominates the shift that would carry it there, and the shift with the most
  nominations wins. Rows too common to be evidence — a blank line, a repeated
  separator — abstain, because they would nominate every shift equally, which
  is the same as nominating none. One linear pass; `ncurses`' hashmap idea
  without its scored alignment.
- **The decision is a byte count, not an argument.** A frame where half the
  rows are genuinely new has to be written either way, and there the scroll is
  *worse* — so both renderings are priced and the shorter one is returned. A
  frame that did not scroll is never made larger. The case that proves the
  model earns its keep is not the obvious one: a frame of alternating rows
  makes a two-row shift look like it carries two rows, which it does, while
  only one cell actually changed — the plan is real and taking it would be a
  loss, so it is refused.
- **Off by default**, because a scroll region spans the terminal's *full
  width*. An app drawing to the whole terminal is what it is safe for; a frame
  sharing its rows with something else is not, which is why an `originCol`
  other than `0` declines it outright rather than corrupting the screen.
- **`scrollPlan` / `applyScroll` / `scrollEscape`** are exported on their own,
  for a renderer that wants the decision without this one's emitter.
- **`createApp({ scroll: true })`** passes it through, which is what a
  scrolling list wants.

Verified by replaying the emitted bytes through a VT that models DECSTBM and
SU/SD: 4,320 frame transitions across seven scenarios, with and without CJK
and emoji, in both move modes — the screen equalled the frame that was asked
for every time.

### Phase 9 — the width fix now costs less than nothing

v1.10.3 fixed a real bug: a run after a wide glyph landed in the wrong column,
because an edit's index was being used as a terminal column. The fix measures
display width, and measuring cost 1.75x.

It does not have to. In a row of plain ASCII no glyph is two columns wide and
none is zero, so an index already *is* a column and the whole measurement is
skippable — and that is not a rare case, it is the common one: a status bar, a
table of numbers, a log, a progress line. Both `diffRow` and `renderFrame` now
test for it in one pass over a string V8 holds as one byte per character,
against the two array allocations and per-character classification the
measured path needs.

```
renderFrame, 24x78:   1.10.2 (wrong)  29.1 µs
                      1.10.3 (right)  51.1 µs   1.75x
                      1.10.4 (right)  18.9 µs   0.37x of 1.10.3, 0.65x of 1.10.2
diffRow, 48 chars:                              0.61x of 1.10.3
```

Faster than the version that was broken. Byte-identical to 1.10.3 over 90,000
random rows and 48,000 frames, across ten option combinations and three
character mixes — the published build was the reference, so the two paths were
compared against something neither of them is.

- **The greedy merge was already optimal.** `diffRow` folds a changed run into
  the previous one when the gap between them is cheaper to overwrite than to
  jump, left to right, one gap at a time. Brute force over all 2ⁿ merge
  choices on 24,000 random rows in four cost models: not one case where the
  greedy answer cost a byte more than the best one. So the code did not
  change — the cost model moved into one shared function, which is what keeps
  the fast and measured paths from disagreeing about it, and the proof is
  recorded beside it.

### Phase 10 — an axis, and the algorithm that chooses its numbers

Every chart in the module drew its data and left the reader to guess the
scale. The interesting half of closing that is not drawing the axis, it is
choosing the numbers on it.

"Round numbers near the data" sounds like one rule and is four in competition.
A label set should be *simple* (1, 2, 5 read better than 3.7), should *cover*
the data without stranding it in the middle of the axis, should be *dense*
enough to read and no denser, and should stay legible — and 0, 25, 50, 75, 100
is simpler than 0, 20, 40, 60, 80, 100 and worse if the data stops at 82.

`axisTicks` is **Talbot, Lin & Hanrahan's extended Wilkinson algorithm**
(2010), the labelling R's `pretty`, ggplot and d3 all reach for. Each
candidate is scored `w·(simplicity, coverage, density, legibility)` and the
best wins; the candidate space is infinite, so the search is ordered so that
each component's *maximum possible* value is known before descending and a
branch that cannot beat the incumbent is cut. The bound is the algorithm.

```js
axisTicks(0, 82).ticks                            // [ 0, 20, 40, 60, 80 ]
axisTicks(0, 82, { bounds: 'contain' }).ticks      // [ 0, 30, 60, 90 ]
axisTicks(1000, 9412, { bounds: 'inside' }).ticks  // [ 1000, 3000, 5000, 7000, 9000 ]
```

Those three are not settings, they are three different questions. `free` lets
the labels fall where they score best. `contain` makes them *define* the
range, so they have to cover it — and overshooting to 100 when the data stops
at 82 strands it in the lower four fifths of the axis, which the coverage term
punishes harder than an awkward step of 30. `inside` keeps every label within
the range, which is what annotating an already-drawn plot needs.

- **`withAxes`** frames a plot body with a labelled y axis, an x rule with
  ticks under the labelled columns, and optional gridlines. Gridlines fill only
  blank cells — a space, or the empty Braille cell a line chart leaves — so
  they pass *behind* the data, and escape sequences are stepped over rather
  than written into, so a coloured chart keeps its colours.
- **`axis: true`** on `lineChart`, `areaChart` and `scatterPlot`. The chart
  already knows the bounds it drew to, which is why the option belongs there
  and not in a wrapper.
- **`formatTick`** is the one piece whose right answer depends on the domain —
  bytes want `1.2 MB`, money wants `$1.20` — so it is replaceable.

`axisTicks` runs in 2.7 µs. Validated against an exhaustive walk of the whole
candidate box, with no bounds and no cuts, in all three modes over 48 ranges
and three label counts: the pruned search reached the exhaustive optimum every
time. Plus an invariant sweep over 1,500 random ranges — ascending, evenly
spaced, exact at the precision printed.

That verification found three real bugs, none of them visible by reading the
code. The zero bonus is a quarter of the whole score and it was being decided
with a floating-point modulo, so `-0.25 % 0.05` came out as
`-0.049999999999999996` and a labelling that *does* pass through zero scored as
one that does not. Labels were rounded to the step's precision, but a skip of
`j` lets a sequence start at `step / j`, so a first label of `-0.825` needs
three decimals and got one — duplicate labels with uneven gaps. And the
precision test used an absolute tolerance, so a step of `5e-10` looked like an
integer at *no* decimal places and every label on a 1e-9 span printed the same
number.

### Phase 14 — the event bus and the router

Two of the four items left open.

**`createEventBus`** — keys and mouse reports already travel through the tree:
an event starts at the focused node and bubbles up until something handles it.
That is routing, and it is right for input, because input has a place it came
from. It is wrong for everything else: a status bar that wants to know when a
save finished is not an ancestor of the thing that saved, and making it one is
how a component tree turns into a tangle.

Three things in it are decisions rather than details, and each is a bug this
would otherwise have.

- **Dispatch works from a snapshot.** A handler that subscribes or
  unsubscribes during an `emit` does not change *that* emit. Without it, a
  handler that removes itself shifts the list under the loop and the next
  handler is skipped — the oldest bug in every hand-rolled emitter.
- **A throwing handler is isolated.** The rest still run and `emit` still
  returns. Failures go to `onError`; with no `onError` the first one is
  rethrown once the dispatch is over, so a bug is loud but not at the cost of
  the listeners after it.
- **Recursion is bounded.** Emitting from a handler is the point of a bus, so
  it is allowed; two handlers emitting each other's event forever is a hang,
  so the depth is capped and the cap names the chain.

Plus `once`, `any`, and `waitFor` — the bridge to `async`/`await`, with an
`AbortSignal`, a timeout and a `filter`, so a wait can hold out for a
*particular* one of an event. 0.06 µs an emit with four handlers.

**`createRouter`** — a current match, a history stack, and guards. The current
route is a **signal**, which is why it belongs beside `createApp`: a view that
reads `router.current.get()` is subscribed to it, so navigating redraws the
components that render the route and nothing else. There is no
`router.onChange(() => app.redraw())` to forget.

- **Routes are ranked by specificity, not declaration order.** `/users/new`
  beats `/users/:id` whichever order they were registered in. Order-dependent
  matching lets a route be shadowed by one declared above it, and the symptom —
  a screen that never appears — is nowhere near the cause.
- **A guard may refuse or redirect**, and a `back()` is a navigation like any
  other, so an unsaved form can refuse it. A chain of guards redirecting into
  each other is a hang, so it is capped and the cap names the loop.
- `:param`, `*catch-all`, query strings, named routes with `href`, and a
  history that drops its forward entries when you navigate from the middle.
  0.45 µs a resolve.

One bug found by using it: the default initial path was the first route *as
ranked*, and ranking puts the narrowest pattern first — so a router declared
with `/` at the top started on `/users/new`.

### Cleanup

- Two unreachable guards removed from `scrollPlan` rather than covered: the
  shift is non-zero by construction and a vote exists only because a row
  really does land in place, and the comment now says why instead of the code
  pretending otherwise.
- A tick landing a row past the end of a plot is clamped to the nearest row
  rather than dropped — on a span of 1e-9 the `inside` tolerance is most of
  the span, and losing a label to a rounding error of 1e-10 is the wrong
  trade.
- `withAxes` walks its ticks top-down, matching the direction the rows run.
  Ascending with first-wins put the *lowest* label on the top row of a
  one-row chart.
- The x rule was a column short of the plot it sat under.
- `isAsciiText` is shared from `utils/helpers` rather than written twice.

## [1.10.3] — Phase 9 sharpened, Phase 13 nearly closed

Four pieces of work, each measured against v1.10.2 in one process with the
two builds interleaved — not across separate `npm run bench` runs, which on
this machine swing far enough to invent regressions in code that was never
touched.

4,293 tests green across 49 suites, 100% of statements, functions and lines,
`biome ci` at zero warnings.

### Phase 14 — a constraint solver

`panels` splits a block in two. This answers a different question: given a set
of *relations* between sizes, what assignment satisfies them? Three panels that
each want 40 columns in a terminal 80 wide cannot all have what they want, and
the interesting part is which gives and by how much.

`createSolver` is Cassowary — the incremental simplex Apple's Auto Layout
uses, and the hardest item in the algorithm catalogue this project keeps.
Constraints are linear relations over named variables; strengths are symbolic
weights, so the ordering is arithmetic rather than a tier the solver branches
on. A required constraint gets no error variable at all and therefore cannot
be traded against anything; a soft one is missed in proportion to how hard it
pulls.

- **`add` / `remove`** are incremental. Adding a constraint substitutes the
  existing rows into the new one, picks a subject and pivots; removing one
  pivots its marker out and re-optimizes. Neither re-solves.
- **`edit` / `suggest`** are why this is usable at the speed a window gets
  dragged. An edit installs an equality whose constant can move; suggesting a
  value changes that constant and re-runs only the dual simplex. A terminal
  resize is one suggestion per dimension.
- **`solveSizes`** is the shortcut for a strip of panels with minimums,
  maximums and preferences, handing back whole columns that still add to the
  total — the rounding distributes the remainder largest-fraction-first rather
  than rounding each size alone and losing a column.

**How it was verified, since a solver cannot be checked by reading it.** The
canonical midpoint system from Badros & Borning. The strength ordering, pinned
on both sides of its boundary: Cassowary's weights are symbolic but finite, so
the margin is exactly a thousandfold — 999 weak constraints lose to one
medium, 1,001 win, and 1,000 is a dead heat. Order independence, from four
different insertion orders. 300 random systems, checking that no required
constraint is ever violated. And 120 more against a **brute-force grid search
over the same linear program**, which shares no code with the solver: it
reaches the true optimum on every one.

**The bug that found.** `remove` subtracted a constraint's weight from the
objective for *any* marker symbol, but a required inequality's marker is a
slack and slacks are never weighted in the objective — only error variables
are. Subtracting a weight for one left a coefficient so negative that the
simplex drove that slack up without limit and reported the system unbounded.
Which kind a symbol is turns out to be the whole answer; three tests were
failing on it and all three were the same cause.

Three guards in the artificial-variable path are marked unreachable rather
than tested, and the comments say which kind of unreachable each is: the
unbounded throw is *provably* dead, because the objective is a sum of
non-negative error variables with positive weights and so is bounded below by
zero; the other two are the published algorithm's own belt-and-braces, which
no system reachable through this API has exercised. They are kept rather than
deleted, because removing a guard on the strength of not having reached it is
how a solver acquires a silent wrong answer.

Not in any roadmap phase — the solver lives in the algorithm catalogue, and
the word "Cassowary" appears nowhere in the roadmap. It is recorded as an
improvement to Phase 4, which is where the layout work lives, and moving it is
a one-line edit if that is the wrong home.

### Phase 9 — the cursor costs what it costs

`diffRow` priced every cursor move at a flat seven bytes. The real cost
depends on the jump: `ESC [ 1 ; 1 H` is six bytes and `ESC [ 24 ; 120 H` is
ten — and after writing a run the cursor is *already on that row*, so the
next run is reached with a relative `CUF` for three or four. Priced properly,
the point at which overwriting an unchanged gap stops being worth it arrives
at four columns rather than seven, and the moves themselves are shorter.

**It is opt-in, and the default is byte-identical to v1.10.2.** An absolute
move re-states the coordinate, so any disagreement between what the renderer
believes about the cursor and where the terminal actually put it is corrected
at the next run instead of carried forward — and the saving is nothing at all
on a frame where one run changed, since a row's first move is absolute either
way. That trade is worth taking knowingly, not by default, so it lives behind
`relativeMoves: true`.

| frame | default | `relativeMoves` | |
| --- | --: | --: | --: |
| a 24×8 table where every cell shifted | 1,362 B | **1,042 B** | 23% less |
| a dashboard where three numbers tick | 25 B | **19 B** | 24% less |
| 3,000 random frames | 492,623 B | **427,785 B** | 13% less |
| a list whose cursor moves one line | 14 B | 14 B | — |

The merge threshold follows the move that will actually be emitted, which is
the part that keeps the default identical: an absolute `CUP` runs six to ten
bytes, so a gap of up to about seven columns is cheaper to overwrite — exactly
the flat `7` this module has used since v1.7.7 — while a relative `CUF` is
three or four and the same trade tips at four.

Verified by replaying the escapes through a small VT and comparing the result
to the target frame cell by cell: 19,224 rows over 3,000 random frames, in
both modes, all identical.

### Phase 9 — a long list costs its window, not its length

`viewport` decides which slice of a list is on screen, in constant time, so a
view can slice its data and draw only that.

| list | full redraw | windowed | |
| --- | --: | --: | --: |
| 100 rows, 200 frames | 145 ms | **33 ms** | 4x |
| 1,000 rows, 200 frames | 2,766 ms | **107 ms** | 26x |
| 10,000 rows, 200 frames | 26,016 ms | **70 ms** | **371x** |

The windowed column barely moves with the list's length, which is the point:
the frame costs the window.

It holds no state. The window is *derived* from where the cursor is, which is
what makes it impossible for the two to drift apart — the bug every stored
scroll offset eventually has. The window scrolls by the least that keeps the
cursor inside it, so walking through the middle of one scrolls nothing, and
`margin` keeps context ahead of the cursor, giving way at the ends rather
than leaving a gap. `scrollbar` turns a window into a thumb position, and
answers `null` when the list fits rather than drawing a full-height thumb
that says nothing.

149,432 cases check the invariants that matter: the cursor is always inside
the window, one step of the cursor scrolls at most one row and never
backwards, the margin holds wherever the list has room for it, and the thumb
stays in its track and touches an end only when the window does.

### Phase 9 — the app follows the terminal

`createApp` took a size once and kept it, so a resized terminal left a frame
that no longer fitted. It now follows `resize` on the output stream — not on
`process.stdout`, which is what lets a test drive one — and repaints whole
rather than diffing, because a resize reflows and scrolls what is on screen
and the previous frame stops describing it. A dimension given explicitly
stays put: that was a decision. `app.size()` reports what the views are being
laid out at.

### Myers across two registers

A pattern of 33 characters used to fall off a cliff: past one 32-bit register
it dropped to the O(m·n) table, and the cost then tracked the pattern's
length. The recurrence is bitwise except for one addition, and an addition is
the only place the low word has anything to say to the high one — which
JavaScript makes easy to get right, since the sum of two 32-bit values is
exact as a double and testing it against `0xFFFFFFFF` reads the carry out
directly. Not `BigInt`: that allocates per operation, millions of times per
search.

| `fuzzyDistance` | v1.10.2 | v1.10.3 | |
| --- | --: | --: | --: |
| 33-character pattern | 16 µs | **3.6 µs** | 4.55x |
| 40-character pattern | 17 µs | **3.2 µs** | 5.35x |
| 48-character pattern | 21 µs | **3.3 µs** | 6.29x |
| 64-character pattern | 36 µs | **4.4 µs** | 8.37x |

**`fuzzySearch` is unchanged (0.99x)**, and that is worth stating rather than
burying: its cost is the prefilter and the loop, not the comparison, so a
faster comparison buys it nothing. The gain is for code that calls
`fuzzyDistance` or `fuzzyMatch` on a long pattern directly.

7,589 comparisons against a plain DP agree exactly, concentrated on both word
boundaries, on the first and last pattern positions, and on the `Map` path
that non-ASCII takes in both words.

Two costs found and paid while doing it, both measured rather than reasoned
about. Folding the short-pattern and long-pattern table builds into one loop
put a branch in a loop that runs once per pattern character per candidate:
**7% off a 20,000-candidate search**, so the two are separate loops again.
And choosing the implementation per candidate cost another call frame per
candidate; the choice depends only on the pattern, so `fuzzySearch` now makes
it once and calls directly.

### Phase 13 — what a package may contribute

Five items were open. Four are done, and the fifth is honestly not a
library's job.

A plugin is a plain object a package exports — not a class to extend, not a
lifecycle to implement. That shape is deliberate: a package contributing two
themes should not have to depend on ansimax to do it.

- **`createRegistry`** — one namespaced, validated store, used for themes,
  fonts and animations rather than written three times. A contribution lives
  at `scope/name`, so two packages shipping a `dracula` theme are
  `acme/dracula` and `other/dracula` and neither can take the other's slot. A
  name taken twice *within* a scope is an error, not a silent overwrite,
  because quietly replacing another package's work is the thing a registry
  exists to prevent.
- **`applyPlugin`** — validates everything before registering anything, so a
  plugin with one malformed font does not half-install and leave a host with
  contributions it can neither name nor remove. Hands back a `remove()` that
  takes back exactly what it added.
- **`registerCapabilityProvider`** — a detector in front of
  `detectCapabilities`. Providers run in order, each refining the last; one
  that throws is skipped, because a detector is a guess and one bad guess
  should not take down the program. `withCapabilities` forces a profile for a
  test and restores it after, including when the body is async.
- **`streamRenderer` / `stringRenderer`** — output as a parameter, given a
  name. The stream renderer can buffer a frame's many small runs into one
  write, which is the difference between one packet and twenty over a socket.
  The string renderer makes a rendering into a *value*: assert on it,
  snapshot it, diff two. Reading the target's size on every access rather
  than capturing it is what lets a renderer over `process.stdout` follow a
  resize instead of reporting the size it had once.

Not done: a theme **marketplace**. The library half is here — the
contribution contract and loading from a package. What is missing is
discovery and trust, and npm already does both. The item is left open rather
than ticked, and may be better closed than built.

### Fixed

**`renderFrame` placed every run after a wide glyph in the wrong column.**
The worst of the three, and present since v1.8.0 rather than new here. An
edit's `col` is an index into the row's characters, and the module treated it
as a terminal column — but a terminal advances by how wide a glyph *draws*, so
a CJK ideograph or an emoji puts everything after it two columns along instead
of one. Converting an index into a column is a measurement, not a cast, and it
is one now.

Worse, a run that *changes* a glyph's width moves every cell after it on that
row: the diff calls them unchanged because their characters are, but they are
no longer in the columns they were. So a row whose edit changes the display
width is now rewritten from that edit to its end.

Found by building a VT that advances the cursor by display width rather than by
code points and replaying frames through it. On 17,558 rows of mixed CJK, emoji
and ASCII the old renderer got 5,113 wrong and the new one gets none. It also
settles a question worth recording: with wide characters, the absolute `CUP`
was broken in exactly the same way and by exactly the same amount as a relative
`CUF` would have been — the error was in the column model, not in the choice of
escape.

**Phase 14 was described as a Cassowary constraint solver in three changelog
entries and in `src/tui/component.ts`.** That word appears nowhere in the
roadmap; Phase 14 is the reactivity layer, which is what v1.10.2 shipped.
Four of its eight items were already complete and recorded as zero. The
claim is corrected and the four are ticked: component lifecycle, reactive
state, line-level diffing and the application loop.

**A zero-height window reported `atBottom: true` over a list with rows in
it.** Caught by the invariant sweep, not by inspection: `atBottom` means the
window reaches the end of the list, and an empty window over five rows
plainly does not.

**`a entry` in registry errors.** The article is picked from the kind's first
letter now, so an error about an `entry` or an `animation` reads like English.

### Removed

- `_distanceWith` in `fuzzy` — its two guards moved into the search loop when
  the matcher was hoisted, leaving the function with nothing to do.
- The `gap === 0` case in `diffRowCost` — runs that survive the merge are at
  least one column apart, so it could never happen.

### Changed

The README was 153 KB, which GitHub defers to a client-side fetch — an AI or
any reader without JavaScript got a `Loading` placeholder instead of the
content — and which npm truncated at 64 KB, mid-sentence. The showcase, the
roadmap and the per-release notes now live in `docs/`, bilingual, and the
README keeps a phase status table and the latest release: **31 KB, nothing
dropped**.

## [1.10.2] — Phase 9 closed: the reactive TUI framework

The last item on Phase 9 is done, which closes the phase. Everything else in
this release is measured faster or measured equal, and the three rewrites that
touch output were proved byte-identical against v1.10.1 before being believed.

4,175 tests green across 47 suites, 100% of statements, functions and lines,
`biome ci` at zero warnings.

### Phase 9 complete — `createApp`

A reactive component tree, built on the pieces the previous phases left here
rather than reimplementing any of them. Three new modules under `tui/`:

- **`signal` / `computed` / `effect`** — fine-grained reactive state.
  Dependencies are discovered by watching reads, so a dependency list is never
  written by hand and never goes stale: a body that reads `b` only when `a` is
  true stops depending on `b` the moment `a` turns false. The design is pull
  for values, push for work — a `computed` caches its result with the versions
  of everything it read and re-derives on read, which makes it glitch-free by
  construction, while an `effect` has no value to hand back and so is the one
  thing that must be queued. A derivation whose inputs moved but whose result
  did not stops the propagation, which is most of the reason to have computeds
  at all. Writes batch to a microtask; `batch` and `flushEffects` drain
  synchronously for a test. An effect that feeds itself throws
  `ANSIMAX_TUI_EFFECT_LOOP` after 100 passes rather than hanging the process.
- **`layoutTree` / `nodeAt` / `walkSpecs`** — the component tree. Deliberately
  a *block* tree composed with `panels` rather than a constraint-solved one,
  because `panels` and `compositeLayers` already arrange and overlap blocks —
  a solver would be a second way to do what the library does, not a missing
  piece. What this adds over a layout function is an
  **addressable** tree — laying out also records where every node landed,
  which is what makes Tab focus order and mouse hit-testing possible at all.
- **`createApp`** — the loop. One `effect` around the whole layout pass, so
  the frame's dependencies are whatever the views read: a write schedules
  exactly one redraw, and a write to something nothing draws schedules none.
  Each redraw goes through `renderFrame`, so a frame that changed one row
  emits one row. Keys route app-bindings first, then the focused node and its
  ancestors, with an unhandled key bubbling; mouse events arrive in the
  receiving node's own coordinates.

Same two rules as the prompts module, for the same reasons: **the library
never calls `process.exit()`** — Ctrl+C resolves the app's promise and what
that means is the caller's to decide — and **I/O is injected**, which is why
all 116 tests for this module drive a fake stdin and read a string, with no
terminal anywhere.

### Fixed

**A node that drew nothing moved every node after it.** `panels.hsplit`
renders an empty block as one blank row while `vsplit` gives it no columns, so
in a `rows` layout a child whose `view` returned `''` left a blank row in the
frame that the tree's own arithmetic did not account for. Every later sibling
was then drawn one row below the rectangle it reported, and a click on one of
them hit nothing. A node that draws nothing now occupies nothing, in either
axis, gap included.

### Faster

Measured A/B in one process, interleaved, median of seven runs each — not
across separate `npm run bench` invocations, which on this machine swing ±15%
and would have made at least two of these rows meaningless.

| case | v1.10.1 | v1.10.2 | |
| --- | --: | --: | --: |
| `scatterPlot/2k-tuples` | 291 µs | **104 µs** | 2.79x |
| `scatterPlot/2k-marker` | 164 µs | **85 µs** | 1.93x |
| `heatmap/40x20` | 44 µs | **23 µs** | 1.91x |
| `scatterPlot/2k-braille` | 198 µs | **105 µs** | 1.89x |
| `deflate/scanlines-48k` (level 9) | 8,473 µs | **4,506 µs** | 1.88x |
| `deflate/scanlines-48k` (level 6) | 8,214 µs | **4,736 µs** | 1.73x |
| `areaChart/200x80x20` | 44 µs | **26 µs** | 1.71x |
| `passwordStrength/6-32-chars` | 0.807 µs | **0.552 µs** | 1.46x |
| `barChart/horizontal` | 1.70 µs | **1.21 µs** | 1.40x |
| `barChart/3x24-stacked` | 6.71 µs | **4.86 µs** | 1.38x |
| `barChart/labels` | 5.06 µs | **3.98 µs** | 1.27x |
| `barChart/60-grouped` | 41 µs | **33 µs** | 1.26x |
| `textPrompt/43-keystrokes` | 146 µs | **116 µs** | 1.26x |
| `png/encode-128x96` | 3,798 µs | **3,130 µs** | 1.21x |
| `deflate/prose-120k` | 5,135 µs | **4,614 µs** | 1.11x |

**The deflate profile said the opposite of what a plan would have guessed.**
The note carried into this release said to profile the encoder before touching
it, and that is what saved the work: LZ77 match-finding — the obvious suspect,
and the thing every article about DEFLATE is about — was **4.5%** of the time.
The block planner was 42%. It cuts the token stream fine and then tests merging
adjacent blocks, and every test re-derived its candidate's symbol frequencies
and bit cost by walking the tokens again, three times per candidate, for every
merge of every sweep.

Three changes, all exact, which is why the output did not move by a byte:

- A block's **bit cost is priced from its frequency tables** instead of by a
  second walk over the tokens. The cost of a stream is `Σ freq[sym] × (len[sym]
  + extra[sym])`, and the frequencies had to be gathered anyway to build the
  tables — so the walk was re-deriving what the caller already held. Pricing a
  candidate now costs the size of the alphabet (318 symbols) rather than the
  number of tokens it covers, which is what stops the planner scaling with the
  input.
- **Merge candidates sum their halves' frequencies.** Two adjacent blocks
  describe disjoint ranges, so the joined range's frequencies are the sum of
  theirs. A merge test is an addition over 318 slots, whatever it covers.
- **Length and distance symbols come from flat tables**, replacing a backwards
  scan over the RFC base arrays — which cost the most for the *common* small
  distances, since those sit at the far end of the scan. Verified exhaustively
  against the scans they replace: all 256 lengths and all 32,768 distances.

The Huffman builder also stopped allocating. It was called three times per
candidate and each call built nine structures — a copy of the frequencies, two
symbol lists, three node arrays, two depth arrays, and a stack of pairs — plus
an object per merge, 287 of them. It now reuses module-level scratch, inlines
the queue take, and replaces the stack-based depth walk with one backwards
pass over the node array, which is correct because a node's children are
always built before it.

The charts stopped copying and re-deriving:

- `scatterPlot` read the caller's points where they are, twice, instead of
  copying them into an array of `{x, y}` objects and then mapping that into
  two more arrays to find the extent. A cloud of a few thousand points is the
  normal case for this chart, and the copy was the largest thing it allocated.
  The cell masks became one flat `Uint8Array`, and the per-cell dot count a
  256-entry table instead of eight shifts.
- `areaChart` settles each column's height once. The height of a column does
  not depend on which row is being drawn, so computing it inside the row loop
  did the same division, clamp and floor `height` times over — 1,600 times for
  an 80×20 chart where 80 would do.
- `heatmap` measures its range in place. `flatMap` + `filter` built one array
  per row and then one holding every finite value: for a 40×20 grid, 21 arrays
  and 800 numbers, thrown away immediately, to find two of them.
- `barChart` no longer deep-copies its input. It copied every series object and
  every value on entry — on a function a live dashboard calls once per frame —
  and nothing downstream writes to them. Labels are also measured once rather
  than twice.

`passwordStrength` answers in one pass. It took two spreads into arrays, a
`Set` of single-character strings and four separate regex scans of the whole
string — five passes and three allocations — where one pass settles the code
point count, the distinct count, which character classes appear and which is
the first one missing. `withCaret`, which runs on every keystroke, stopped
building an array of characters to find three substrings; one scan decides
whether anything outside the BMP is present, and both paths then allocate only
the pieces that go into the output. Checked against the old implementation at
every caret position of 14 strings, emoji ZWJ sequences and combining marks
included.

**The `barChart` regression from v1.10.1 is paid back.** That release listed a
row going the wrong way — 27 → 38 µs, the price of measuring labels by their
visible width instead of their UTF-16 length — rather than burying it. The
correctness fix stays; the cost is gone. `barChart/3x24-stacked` now benches at
**20 µs**, below where it was before the fix, because the copies it was making
of its input turned out to be worth more than the measurement ever cost.

### Measured and rejected

Both of these are recorded in the source so they are not tried again:

- **zlib's DO16 unrolling for `adler32`: 0.83x**, i.e. slower. V8 optimizes
  the tight, obviously-bounded loop better than the hand-unrolled form.
- **Routing `createPaletteMapper` through `rgbToOklabInto`** with a scratch
  buffer, to drop the object for the argument and the one for the result,
  measured between 0.91x and 1.24x across runs — which is to say it measured
  nothing. V8 already escape-analyzes both objects away there, so the scratch
  buffer bought only more code. Reverted.

### Removed

- `lengthCode` and `distanceCode` in `deflate` — the flat tables replaced
  them, and two ways to classify the same thing is one too many.
- `CLASSES` in `prompts` — the four regexes the single pass replaced.
- A placeholder `() => {}` for `createApp`'s promise resolver, which the
  `Promise` executor overwrites synchronously and so could never be called.

### Changed

`extent` in `charts` was split: the rule for a pinned or constant range now
lives in `bounds`, which both the array path and the three charts that measure
in place share. One rule, written once.

## [1.10.1] — Phases 11 and 12 faster, five clamps become one

Patch release. No new features, no API changes, no behaviour changes except
the three bug fixes below. Everything here is either measured faster or
measured equal, and the two rewrites that touch output were checked
module-by-module against v1.10.0 before being believed.

4,023 tests green across 44 suites, 100% coverage, `biome ci` at zero
warnings.

### Faster

| case | v1.10.0 | v1.10.1 | |
| --- | --: | --: | --: |
| `medianCut/128x96-64` | 12,570 µs | **3,497 µs** | 3.59x |
| `qr/encode-url` | 549 µs | **193 µs** | 2.84x |
| `qr/render-url` | 586 µs | **212 µs** | 2.77x |
| `qr/encode-v10` | 2,773 µs | **1,029 µs** | 2.69x |
| `sixel/encode-128x96` | 18,434 µs | **8,517 µs** | 2.16x |
| `fuzzySearch/1k-candidates` | 273 µs | **151 µs** | 1.81x |
| `fuzzySearch/20k-candidates` | 5,071 µs | **3,082 µs** | 1.65x |
| `png/decode-128x96` | 812 µs | **528 µs** | 1.54x |
| `jpeg/decode-64x48` | 614 µs | **524 µs** | 1.17x |
| `fuzzySearch/20k-diverse` | 1,962 µs | **1,689 µs** | 1.16x |
| `inflate/scanlines-48k` | 723 µs | **629 µs** | 1.15x |
| `png/encode-128x96` | 3,388 µs | **3,081 µs** | 1.10x |
| `fuzzySearch/20k-no-match` | 999 µs | **918 µs** | 1.09x |
| `barChart/3x24-stacked` | 27 µs | 38 µs | 0.71x |

The last row is the price of a correctness fix, and it is listed here rather
than buried: see "A chart's labels were measured wrong" below.

**Two of the three optimizations this release were planned from the wrong
premise, and measuring first is what caught it.** The notes carried over from
v1.10.0 said QR's cost was rebuilding the symbol once per mask, and that
`fuzzySearch`'s was the width of the Myers bit register. A CPU profile put
`buildCanvas` at **1.5%** of QR's time and `_myers` at **4.6%** of the
search's. Both recorded plans would have optimized almost nothing.

### Changed — `medianCutPalette` (Phase 12)

The split loop allocated three arrays and ran a comparator sort per split:
73,344 items passed through `Array.prototype.sort` to produce 64 colours.

- Every bucket is now a half-open range into one shared `Int32Array`, so a
  split partitions in place — no slicing, no copying.
- The weighted median comes from a **three-way partition** rather than a sort.
  Three ways and not two because of the `rgb` space: there a coordinate is a
  channel over 255, so an axis holds at most 256 distinct values and a group
  of equal ones can run to thousands of colours. A two-way partition sends
  that whole group to one side, which is quickselect's quadratic case —
  measured as a hang, not a slowdown.
- Colours that share the split axis are ordered by the box's **next-widest**
  axis, then by index. This was the interesting part: ordering them
  arbitrarily measured up to **10% worse** than the sort, ordering them by
  index 3.6% worse, and ordering them by the next axis **0.94% better** than
  the sort — across six images, both spaces and two palette sizes. The next
  axis is the one that actually tells those colours apart; the sort's implicit
  order was image order, which never described the colours at all.
- `rgbToOklab` allocated an argument object and a result object per colour,
  which is 24,576 short-lived objects for a 128x96 image and costs more than
  the cube roots do. The conversion now has an internal entry point that
  writes into a caller's array; the public shape calls it.

Output: **byte-identical in the default `oklab` space** across every image
tested, and in the `rgb` space equal or better everywhere but one synthetic
gradient at 16 colours (+2.4%), with one case 6.4% better.

Also fixed on the way through: the partition reported its two group
boundaries packed into a single number, 21 bits each. A photograph can hold
more than 2,097,152 distinct colours, and past that the boundaries came apart
**silently** — no error, just a palette built from the wrong ranges. There is
a test for it now, and it is the slow one in the suite because the grid has to
be that big to cross the line.

### Changed — QR mask selection (Phase 12)

`penaltyScore` is 54% of encoding a symbol, and it ran eight times to pick a
mask. What made it slow was not the arithmetic:

- It took each line as a `get(i)` **callback**, so reading a module cost an
  indirect call — for every module, of every line, of every mask. The grid is
  now a flat `Uint8Array` and a line is a start offset and a stride, so a
  module read is one typed-array lookup.
- Rule 3's seven-slot run history was an array shifted with
  `pop()`/`unshift()` on every run. It is seven locals now.
- The symbol is also built once instead of once per mask, and each mask is
  scored on a scratch copy — one typed-array memcpy, with the function-module
  array shared rather than copied. This part was worth about 1.5%, which is
  why it is listed last.

Output: byte-identical across 244 cases — twelve payloads x four levels x
four mask settings, all forty versions, and the rendered strings.

### Changed — `fuzzySearch` (Phase 11)

`Peq`, the table of pattern positions per character, was a
`Map<string, number>`. The inner loop looked a character up once per text
position with `peq.get(text[j])`, and `text[j]` **allocates a fresh
one-character string** every time — 200,000 of them for a 20,000-entry search
over ten-character words, each then hashed to probe the Map. It is now an
`Int32Array` indexed by character code, with a `Map<number, number>` for the
codes from 128 up, which are rare enough not to deserve a million array slots.

Verified across 69,600 comparisons against v1.10.0 — random pools over Latin,
Latin-1, Greek, CJK, surrogate pairs and the awkward case pairs (`İ`, `ß`),
both case modes, four error budgets, and patterns on both sides of the 32-bit
register — with zero differences.

**Measured and rejected**, recorded in the source so it is not tried again:
folding `A-Z` at the point of comparison instead of lowercasing each
candidate. It looks like it saves 20,000 string allocations per search, but
V8's `toLowerCase` returns the original string when nothing changes, so an
already-lowercase candidate list never allocated. The extra scan to find out
whether a candidate needed real Unicode case mapping, plus a branch per
character in the prefilter, cost **27%** on the case where the prefilter
rejects nearly everything.

### Fixed

- **A chart's labels were measured wrong.** `plots.ts` had its own SGR-only
  regex and measured width with `.length`, on the reasoning that a chart only
  ever sees the colour escapes its own `colorFn` emits and that `visibleLen`
  was too slow to call per label. Both had stopped being true: labels, row
  labels and `composePlots` blocks come from the caller and can hold anything,
  and v1.9.4 gave `visibleLen` a printable-ASCII fast path. A CJK or emoji
  label was being laid out at half the width it occupies, so the chart came
  out misaligned. `heatmap` with the row labels `温度` and `湿度` now produces
  rows of equal visible width. The cost is the `barChart` row in the table
  above, and it is worth it.
- **`decodeJPEG` could put NaN in a channel.** Its colour conversions clamped
  with `Math.min(255, Math.max(0, Math.round(v)))`, which passes NaN straight
  through: NaN is an ordinary `number`, and both comparisons against it are
  false. A corrupt scan could then poison everything downstream. It now uses
  the shared `clampByte`, which has been NaN-safe since v1.3.5.
- **`clamp01(NaN)` returned NaN**, from the function whose only job is to keep
  a value inside `[0, 1]`. Only NaN is special-cased: the infinities already
  land on the right edge, and a blanket finite check would have quietly moved
  `Infinity` from `1` to `0` — which the first attempt at this fix did, and
  its own test caught.

### Changed — less duplication

| was | now |
| --- | --- |
| `clampByte` in `utils/helpers`, `utils/ansi`, `images/index`; `clamp255` in `images/jpeg`; `_clamp255` in `ascii/image` | one `clampByte`, in `utils/helpers` |
| `clamp01` in `utils/math` and in `loaders/meters` | one `clamp01`, in `utils/math` |
| an SGR regex in `charts/plots` and another inline in `json/index` | `stripAnsi` and `visibleLen`, from `utils/helpers` |

Four of the five byte clamps were the same function written four ways; the
fifth was the JPEG NaN bug above. `plots.ts` keeps its own `clamp01`, which is
branches rather than `Math.min`/`Math.max` because it runs once per rendered
cell — that one has a reason, and the reason is in the source next to it.

`utils/helpers.ts` imports nothing, so none of this risks a cycle.

### Still open

- `deflate/scanlines-48k` is 8,065 µs and untouched this release — the next
  place to look, and a profile should come before a plan.
- `sixel/encode` is 8,517 µs, of which 3,497 is the palette. The remaining
  ~5,000 is Sixel's own banding and is now the larger half.
- Phase 9's reactive TUI framework and Phase 14's Cassowary solver remain the
  only open roadmap items, and they pair.

---

## [1.10.0] — Phases 10, 11 and 12 complete, fuzzy prefilter

Minor release, and by a wide margin the largest so far: **Phases 10, 11 and 12
are all closed**. Six new modules (`qr`, `barcode`, `sixel`, `deflate`,
`prompts`, plus PNG and JPEG under `images`), seven chart types, eight
interactive controls, a compression layer written from scratch, and a crash
fixed in every chart that existed. No breaking changes, nothing removed.
4,020 tests green across 44 suites, `biome ci` at zero warnings, and **100%
statement, line and function coverage** across the whole library.

Everything in Phase 12 was checked against an outside implementation before it
was believed — the table under "Verification" at the end of this entry says
how each one.

Phase 11 carries two design rules of its own, both about *not* taking over the
host program:

- **The library never calls `process.exit()`.** Ctrl+C resolves the
  `PROMPT_CANCELLED` sentinel, so a caller can roll back, ask again, or exit —
  its choice. A library that exits on Ctrl+C makes that decision for every
  program that imports it, including the ones running inside a build.
- **I/O is injected, never reached for.** Every prompt takes `input` and
  `output`. That is what makes the whole module testable without a terminal
  — all 187 prompt tests drive a fake stdin — and what lets a prompt run over
  a socket or a pty instead of `process.stdin`.

### Added — Phase 12, closed (`src/barcode`, `src/sixel`, `src/deflate`, `src/images/{png,jpeg,protocols}.ts`)

```js
import {
  encodeCode128, encodeEAN13, renderBarcode, ean13CheckDigit,
  encodeSixel, encodeSixelDetailed, medianCutPalette, createPaletteMapper,
  decodePNG, encodePNG, decodeJPEG,
  encodeKittyImage, encodeITerm2Image, base64Encode,
  deflate, deflateRaw, inflate, inflateRaw, crc32, adler32,
} from 'ansimax';
```

| Area | What landed |
| --- | --- |
| **Bar codes** | `encodeCode128` — all three code sets with automatic switching and shifts, `FNC1`–`FNC4`, mod-103 checksum. `encodeEAN13` — the first digit carried in the left-half parity pattern, check digit computed or verified. `renderBarcode` for both. |
| **Sixel** | `encodeSixel` / `encodeSixelDetailed` — palette by median cut in Oklab or supplied (so an animation shares one), optional error-diffusion mapping, transparency, RLE, one pass per colour per six-row band. |
| **PNG** | `decodePNG` — colour types 0/2/3/4/6, bit depths 1/2/4/8/16, `tRNS` in all three forms, Adam7 interlacing, all five scanline filters. `encodePNG` — 8-bit RGB/RGBA with per-row adaptive filtering. |
| **JPEG** | `decodeJPEG` — baseline sequential, any sampling factors, multiple tables, restart intervals, greyscale / YCbCr / CMYK / YCCK, with interpolated chroma upsampling. Progressive is refused **by name** rather than decoded wrong. |
| **Vendor protocols** | `encodeKittyImage` (raw RGB/RGBA or PNG, 4096-byte base64 chunking, `m=1`/`m=0` continuation) and `encodeITerm2Image` (OSC 1337, optional tmux passthrough). Still **opt-in**: `renderImageAuto` never emits one. |
| **Compression** | `deflate` / `inflate` / `deflateRaw` / `inflateRaw` / `crc32` / `adler32` — RFC 1950 and 1951, written out because PNG needs them and an import of `node:zlib` would tie every consumer of the image code to a Node-shaped runtime. |
| **Palettes** | `medianCutPalette` (Heckbert's median cut, splits in Oklab, cut at the pixel-weighted median) and `createPaletteMapper` (palette precomputed once, memoized by colour). |

Four things worth recording, because each one was a wrong first answer that
only measuring exposed:

- **DEFLATE needs dynamic Huffman, and then it needs block splitting.** With
  fixed Huffman only, a 64×64 gradient's scanlines came out *larger* than the
  input (12,363 bytes from 12,352) — a gradient's channel values are a handful
  of multiples and fixed codes spend 8 or 9 bits on each regardless. Dynamic
  tables fixed that case; then a 256×256 one still fell back to stored where
  zlib compressed 5%, and the reason turned out to be **block boundaries**,
  not Huffman: one set of tables over a whole image averages statistics that
  are locally very skewed. The encoder now cuts every 2 KB and merges adjacent
  blocks while merging measurably costs fewer bits, which lets text settle
  into one block and an image stay fine-grained. Result: at or better than
  zlib level 6 on every corpus entry (0.92x–1.00x of its output size).
- **JPEG chroma must be interpolated, not repeated.** Replication averaged
  21.0 levels of error per channel against libjpeg on 4:2:0 and 13.3 on 4:2:2.
  Sampling at pixel centres — output `x` at source `(x + 0.5) / shift - 0.5` —
  reproduces libjpeg's "fancy upsampling" weights of 3/4 and 1/4 as a
  consequence of the geometry, and takes those errors to **0.73 and 0.58**. At
  4:4:4, where no upsampling happens, the error is **0.02**.
- **A Sixel palette has to be snapped to the format's grid before mapping.**
  Sixel states colour registers as percentages, so a terminal shows 101 levels
  per channel. Mapping against unsnapped palette entries stacked the mapping
  error on top of the percent rounding and made the reported palette a thing
  that never appears on screen.
- **`Number.isFinite` beats a hand-rolled finiteness test by 1.30x.** The
  `v === v && v !== Infinity && v !== -Infinity` form looks cheaper and is
  slower; V8 lowers the builtin to a single check. Recorded in `minMax` so it
  is not "optimized" back.

### Added — seven chart types, Phase 10 complete (`src/charts/plots.ts`)

Every one is a pure function from data to a string: no I/O, no terminal
queries, no dependencies.

```js
import {
  barChart, areaChart, heatmap, pieChart, scatterPlot,
  boxPlot, boxStats, candlestick, createStreamChart, composePlots,
} from 'ansimax';
```

| Function | What it does |
| --- | --- |
| `barChart` | Vertical or horizontal, grouped or stacked. Eighth-block sub-cell precision, centred labels, legend. |
| `areaChart` | Filled to the curve, resampled to any width, row fraction passed to `colorFn`. |
| `heatmap` | Any 2D grid — ragged rows and holes allowed. Custom ramp, row labels, cell fraction passed to `colorFn`. |
| `pieChart` | Wedges by `atan2` clockwise from 12 o'clock, horizontal distance divided by the cell aspect ratio so the circle reads round. `donut: true` hollows the middle. |
| `scatterPlot` | Braille canvas at 2×4 sub-cells, so one cell carries up to 8 points. Optional plain marker. |
| `boxPlot` / `boxStats` | Five-number summary with interpolated quartiles; whisker–box–median glyphs. |
| `candlestick` | Body between open and close, wick to the extremes, doji rule, separate up/down colour hooks. |
| `createStreamChart` | Bounded rolling window; `push`/`pushAll`/`clear` chain. Auto-scales to the window or honours a pinned scale. |
| `composePlots` | Panels into a grid with titles, padded to a common width with ANSI discounted when measuring. |

Three design decisions worth recording, because the first draft got each wrong
and rendering the output is what exposed it:

- **Stacked series are shaded, not all solid.** Without a `colorFn` every
  series drew `█`, so a stacked bar was one indistinguishable block. Series
  now cycle `█▓▒░▚▞`; supplying a `colorFn` restores solid blocks.
- **A constant series is centred, not floored.** A flat series widened its
  band upwards, which put every sample at the bottom and rendered an empty
  canvas — identical to having no data. With neither bound pinned the band is
  now centred; with one pinned, it widens away from it, so `min: 0` still
  means "the floor is zero".
- **Braille bottom-row bits are 6 and 7**, not 3 and 7. The naive mapping
  silently plots the bottom row of every cell in the wrong place.

### Added — `minMax` (`src/utils/math.ts`)

Smallest and largest finite value in one pass, allocating nothing.

```js
import { minMax } from 'ansimax';

minMax([3, -1, 7, Number.NaN]); // [-1, 7]  (non-finite entries skipped)
minMax([]);                     // [0, 0]
```

### Fixed — every chart crashed on a large series

`Math.min(...values)` passes one argument per element, so a series past a few
hundred thousand samples threw `RangeError: Maximum call stack size exceeded`
instead of returning a number. `areaChart`, `heatmap`, `sparkline`,
`lineChart` and `histogram` all took their scale that way. They now use
`minMax` and render a million samples. Six regression tests pin this at
400k–1M samples.

### Performance

- **`heatmap` 1.66x** (66.7 → 40.2 µs for a 40×20 grid) — each ramp step is
  widened to the cell width once instead of calling `repeat` per cell: 800
  allocations become 8.
- Taking the extent in one pass also removes the `filter` copy and the two
  spread walks every chart did over its whole series.

A measurement that went the other way, recorded in the source so it is not
retried: the hand-rolled `v === v && v !== Infinity && v !== -Infinity`
finiteness test inside `minMax` is **1.30x slower** than plain
`Number.isFinite(v)`, which V8 lowers to a single check.

### Added — QR code generation (Phase 12)

The Reed–Solomon layer from v1.7.5 finally has the symbol built on top of it.
`src/qr` is a complete encoder — still zero dependencies.

```js
import { encodeQR, renderQR, qrCapacity } from 'ansimax';

console.log(renderQR('https://npmjs.com/package/ansimax'));

const qr = encodeQR('hello', { level: 'H' });
qr.version;  // → 1
qr.size;     // → 21   (version * 4 + 17)
qr.mask;     // → the lowest-penalty mask of the eight

qrCapacity(10, 'L', 'byte');  // → 271 bytes
```

What is implemented: all 40 versions and all four error-correction levels;
numeric, alphanumeric and UTF-8 byte modes with automatic selection; block
splitting with interleaving; finder, separator, timing and alignment patterns;
format information (BCH 15,5) and version information (BCH 18,6); zigzag data
placement; and all eight mask patterns scored by the standard's four penalty
rules.

`renderQR` packs two module rows into each character cell with half-blocks, so
a symbol is **half as tall as it is wide** in the terminal. It draws the light
modules by default, which is what a dark terminal needs — the background then
supplies the dark ones. Pass `invert: true` on a light background.

**How this was verified.** Correctness here is not something tests of my own
design can establish, so two independent external checks were used while
building it:

- Every symbol was rendered to a bitmap and read back by a real QR decoder
  (jsQR): 67 payloads across all four levels decoded to exactly the input,
  including UTF-8, emoji, 500-character strings and numeric-only data.
- Each matrix was compared **module by module** against a reference encoder
  with the mask forced on both sides: 504 of 536 identical. The 32 that differ
  are one input where the reference splits the text into mixed-mode segments
  while this encoder uses a single mode — a compaction difference, not an
  encoding error, and both decode correctly.
- `qrCapacity` was checked against the reference for every version, level and
  mode: **480/480 identical**.

Two of the 320 hand-written table entries were wrong (`ECC_PER_BLOCK.L[35]`
and `NUM_BLOCKS.H[8]`) and were caught by that comparison, which is why
nothing in the tables is trusted without an external check.

### Added — Phase 11, closed (`src/prompts`)

```js
import {
  textPrompt, passwordPrompt, numberPrompt, confirmPrompt,
  datePrompt, filePrompt, formPrompt, wizardPrompt,
  passwordStrength, formatISODate, formatTime,
  PROMPT_CANCELLED, PROMPT_BACK, wasCancelled, wasBack, runSession,
} from 'ansimax';
```

| Area | What landed |
| --- | --- |
| **Session core** | `runSession` — raw mode, the `parseKeys` listener, wrap-aware line counting (a line wider than the terminal occupies several rows, and erasing one row per line would leave the overflow on screen), idempotent teardown, SIGINT/SIGTERM/exit handlers that restore the cursor, and a non-TTY fallback. One place a terminal can be left without its cursor, and one place that fixes it. |
| **Text** | `textPrompt` — a line editor over **code points**, so an emoji deletes as one character. Shell keys (`←`/`→`, Home/End, Ctrl+A/E/U/K/W), `placeholder`, `history` on the arrows, and fuzzy autocomplete through the v1.7.2 engine with Tab to accept. |
| **Password** | `passwordPrompt` — configurable `mask` (empty hides the length), optional `confirm` round requiring a match, live strength meter. `passwordStrength` is a pure function: `log2(pool) · min(length, distinct · 2)`, bucketed at 24/40/60/90 bits. |
| **Confirm** | `confirmPrompt` — arrows/Tab/Space to switch sides, `y`/`n` or the first letter of custom labels as immediate answers, and `deliberate: true` to drop the shortcuts for anything destructive. |
| **Number** | `numberPrompt` — `min`/`max`/`step`/`integer`/`nudge`, arrows to nudge, and characters a number cannot contain refused at the keystroke rather than at submit. |
| **Date / time** | `datePrompt` — a month grid, arrows for days and weeks, PageUp/PageDown for months, Shift for years, `t` for today, `weekStart`, localizable names, and `time: true` for a clock on Tab. `formatISODate` and `formatTime` exported alongside. |
| **File** | `filePrompt` — an **injectable** directory lister, so what is browsed need not be a filesystem; `node:fs` is a lazy fallback inside a try/catch. Fuzzy filter as you type, directories first, human sizes, `directories: true`, and a file `filter` that never hides the way through the tree. |
| **Forms** | `formPrompt` — a discriminated union over the six field types, answers keyed by `name`, `when` predicates for conditional fields, per-field validation, and a `✔ label value` summary line with passwords masked. |
| **Wizards** | `wizardPrompt` — titled steps with their own `when`, answers accumulating across steps, a progress bar, and **Shift+Tab to step back** (resolved as the `PROMPT_BACK` sentinel by the session core, so no individual prompt knows about it). |

Four things in here were wrong first and only fixed because the output was
*looked at* or the arithmetic was *run*, not reasoned about:

- **Autocomplete was far too permissive.** The fuzzy matcher is end-free
  (`curr[0] = 0`), so it finds the pattern *inside* a candidate — which is the
  behaviour you want, but it means an error budget of 2 on a 3-character query
  matches almost anything. `"fea"` matched `"develop"` through `vel`, by two
  substitutions. The budget now scales with the query:
  `min(2, floor(length / 4))`. A 3-character query is exact, `comit` still
  finds `commit`.
- **`Number('')` is `0`, not `NaN`.** So pressing Up on an empty numeric field
  with `min: 1024` nudged from zero to `step`, got clamped up to 1024, and
  left the user one keypress short of where they expected. An empty field now
  lands *on* the minimum.
- **The file picker's `..` entry fought the filter.** With a query active,
  `..` sat at the top of the list unmatched *and* selected, so typing a filter
  and pressing Enter went **up a level** instead of into what was found. `..`
  is now dropped while a query is active.
- **A filesystem root was its own parent.** `/` is its own last separator, so
  the parent of `/` came back as `/`: the listing offered `..` at the root and
  following it reloaded `/` for ever. Roots — `/`, `C:`, `C:\` — now report no
  parent at all. Found by running the documented example, not by reading the
  function.

### Changed — scatter plots and dead code

- `src/charts/plots.ts` — `scatterPlot` now **drops** a point outside a
  pinned window instead of clamping it to the edge. Both the marker path and
  the Braille path took `Math.min(width - 1, ...)`, which meant a point to the
  right of `xMax` was drawn *on* the right edge and a point below `yMin` on the
  bottom row: a mark where there is no sample, which reads as data. Points to
  the left or above were already dropped, so the behaviour was not even
  symmetric. A point sitting exactly on a bound is still drawn — the window is
  inclusive at both ends.
- `src/charts/plots.ts` — `pieChart`'s last slice boundary is now
  `+Infinity`. The slice fractions are floats and do not always sum to 1 (six
  equal slices reach 0.9999999999999999), which left a sliver of the circle
  past the last boundary and needed a fallback to patch it. Opening the last
  boundary makes every angle land in a slice by construction.
- `src/prompts/file.ts` — `separator` now defaults to the **platform's** when
  the built-in `node:fs` lister is in use, so a Windows user no longer reads
  `C:\Users\me/Documents/notes.txt`. With a custom `readDir` it still
  defaults to `/`, because a tree that is not a filesystem — an archive, a
  bucket — has its own convention. An explicit `separator` wins over both.
- `src/prompts/file.ts` — a filesystem or drive root now reports **no**
  parent. `/` is its own last separator, so `parentPath('/')` came back as
  `/`: the listing offered `..` at the root and following it reloaded `/` for
  ever. A name ending in `:` is treated as a top too, so a Windows navigator
  no longer offers `..` from `C:\` and land in the process cwd.
- `src/deflate/index.ts` — removed two pieces of dead code: a `get offset()`
  with no callers anywhere, and a zlib header correction term that could never
  fire. RFC 1950 wants `CMF * 256 + FLG` to be a multiple of 31, and `0x7801`
  is `31 * 991` exactly, so there was no correction to apply — and none left
  to get wrong.

### Changed — coverage

Statement, line and function coverage are now **100%** across the library,
up from ~98%. Getting there
turned up the three behaviour bugs above; the rest of the work was reaching
error paths that need malformed input, which is worth recording because the
inputs are not obvious:

| path | how it is reached |
| --- | --- |
| DEFLATE's seven decoder errors | byte sequences recorded from a 60,000-case fuzz over random short inputs, each kept in the test with the error it causes |
| `distance symbol is out of range` | no fuzz reaches it — the fixed table holds exactly the 30 legal distance codes, so the test **builds** a dynamic block whose HDIST declares 32 and then uses symbol 30 |
| JPEG's `ZRL` (sixteen zero coefficients) | no file libjpeg produces reaches it: a run of sixteen zeros needs a block holding the DC term plus one coefficient past zigzag 16, and the integer DCT spreads even a perfect checkerboard across enough coefficients that the longest run over eight candidate images was nine. The test writes a JPEG byte by byte with a three-symbol AC table |
| JPEG's `a run points past the block` | same hand-built file, with run-15/size-1 added to the table: three ZRLs reach coefficient 49, then fifteen more point at 64 |
| JPEG's `0xFF` with nothing after it | the same file truncated so the scan's last byte is a lone `0xFF` |
| PNG's five malformed-file errors | files assembled chunk by chunk rather than patched — a patched file needs its CRC recomputed anyway, and building it states what is wrong instead of hiding it in an offset |
| the `node:fs` fallback in `filePrompt` | a real temp directory, since the point of that path is that it is the one place the module touches a filesystem |

Four `/* istanbul ignore */` markers were **removed** as wrong and replaced
with real tests, and six were added where a guard is genuinely unreachable
from its callers — each naming the caller that makes it so, rather than
saying "defensive". The removed ones are listed under the session core below;
the two in `deflate`'s `tokenCost` are the clearest of the added ones: both
call sites pass a table built over the range being costed, so a symbol with
no code cannot occur, but a future caller would get `Infinity` rather than a
stream it cannot write.

### Fixed — a counter reporting zero at speed

`createCounter`'s rate is measured between ticks, and `Date.now()` has
millisecond resolution. Ticks that landed inside the same millisecond had
`dt === 0`, and those events were **dropped from the rate entirely** — never
counted, not deferred. A counter doing thousands of events per millisecond, the
one case a rate meter is wanted for, reported `0/s`.

Events with no measurable gap are now held and counted against the next
interval that can time them. A loop of 150 ticks inside one millisecond
followed by a tick 100 ms later now reads about `1.5K/s` instead of `0/s`;
`reset()` clears the held count. Slow ticking is unchanged.

Found by running a README example rather than by reading the code: the
documented output was `"1.2K/s"` and the snippet produced `0/s`.

### Changed — every example in both READMEs is now executed

The 170 JavaScript blocks across `README.md` and `README.es.md` are extracted
and run against the built package, and their imports checked against the
package's real exports. 164 now run with nothing but `ansimax` installed; the
remaining 6 need either `sharp` or a figlet `.flf` file, both of which the
surrounding text names and links. That pass found, besides the counter bug:

- **Three missing imports.** The Phase 12 example called `renderImageAuto` and
  `encodeSixelDetailed` without importing either, and a v1.6.x example called
  `gradient` the same way. Pasting any of them threw.
- **Output comments that the code does not produce.** `createETA`,
  `createThroughput` and `createCounter` are all rate meters: one `update` or
  one `tick` has no interval to measure, so the promised `"3.2s"` and
  `"1.5 MB/s"` came out as `"—"` and `"0 B/s"`. Those examples now take two
  samples with a delay between them, and say why.
- **Wrong argument shapes.** `gradientColorSpline` was shown with hex strings
  and takes `RGB` objects — it returned `{r: null, g: null, b: null}` as
  written. `compositeLayers` was shown with layers whose `content` was a
  string, and it takes one string per row.
- **33 blocks that referenced undefined variables** (`pixels`, `rows`,
  `cards`, `draw`, `stops`, `sleep`, …). Each now defines what it uses.
- **A README.es.md that had drifted.** Ten blocks were missing setup lines
  their English counterparts already had.

### Changed — the session core

- `src/prompts/file.ts` — `parentPath` now returns `null` for a filesystem or
  drive root, and treats a name ending in `:` as a top rather than a relative
  name (a Windows navigator was offering `..` from `C:\` and landing in the
  process cwd).
- `src/prompts/session.ts` — three `/* istanbul ignore next */` markers
  removed. They were placed *inside* the `catch` blocks, where the hint only
  covers the next statement, so they were hiding nothing and marking paths as
  unreachable that are not. All three — a `render()` that throws, an `onKey()`
  that throws, and a stdin that refuses raw mode — now have real tests, and
  each one hands the terminal back before resolving `PROMPT_CANCELLED`.

### Benchmarks — Phase 11

Only the pure parts of a prompt can be measured without a terminal, and they
happen to be the ones in the hot path — the strength meter is recomputed on
every keystroke:

| case | µs/op | ops/sec |
| --- | --: | --: |
| `passwordStrength/6-32-chars` | 0.530 | 1,888,218 |
| `formatISODate` | 0.086 | 11,600,928 |
| `formatTime` | 0.061 | 16,313,214 |

### Added — character prefilter for `fuzzySearch` (Phase 11)

A pattern position whose character is absent from the candidate costs at least
one error, so summing those gives a lower bound: a candidate over `maxErrors`
is skipped without running Myers at all. Characters hash into 64 buckets, so a
collision can only make the filter miss a rejection, never make a wrong one —
results stay exact (600-comparison equivalence proof).

```
pool                    v1.9.5     v1.10.0   change
homogeneous 1,500      319.8 µs    322.6 µs   0.99x   (filter disables itself)
diverse 1,600          167.5 µs    123.9 µs   1.35x
diverse, no matches    152.5 µs     66.2 µs   2.30x
```

The filter is pure overhead when every candidate shares the pattern's
characters, so it watches its own rejection rate over the first 256 candidates
and **switches itself off** below 10% — which is why the homogeneous case
costs nothing rather than regressing.

### Not done, and why

**The trie + Levenshtein automaton** that the roadmap has listed for Phase 11
since v1.7.2 cannot work here, and that is now settled rather than deferred.
`fuzzyDistance` is an *end-free* search: `curr[0] = 0` makes starting a match
at any position free, so the pattern is sought *inside* the candidate. The
automaton's pruning needs full edit distance — with end-free matching, any
subtree may still contain an occurrence further along, so a prefix's minimum
row value never licenses cutting it. The prefilter above is the structure that
does apply, because it reasons about the candidate as a whole.

### Verification

Nothing in Phase 12 was believed on the strength of its own tests. Reference
implementations were installed in the sandbox only — none of them is a
dependency, and none ships. The reference fixtures are embedded in the suite
as base64, so what was checked once against an outside implementation stays
checked on every run.

One of those checks was wrong at first and is worth recording: the PNG
fixtures labelled "interlaced" were not. Pillow accepts `interlace=True` on a
PNG save and silently ignores it, so for a while the Adam7 path was reported
as verified while never being exercised at all. ImageMagick does write them,
and against pngjs the path turns out to be correct — but the lesson is that a
fixture has to be checked for the property it is supposed to carry, not
trusted because of how it was asked for.

| Piece | Oracle | Result |
| --- | --- | --- |
| Code 128 | a reference encoder, plus an independent decoder | all 107 symbol patterns identical; 4,000 random payloads round-tripped exactly, at identical module width |
| EAN-13 | a reference encoder | 3,000 codes byte-identical, all ten first-digit parity rows covered |
| DEFLATE | `node:zlib` (C) | 2,500 random inputs across nine shapes and all ten levels, both directions: zlib accepted every stream we wrote and we read back every stream it wrote. CRC-32 matches its own |
| PNG decode | Pillow (libpng), plus pngjs on ImageMagick's interlaced files | 15 non-interlaced variants decoded pixel-exact — RGB, grey, palette, bilevel, grey+alpha, RGBA, 16-bit, palette+`tRNS` — and 6 genuinely Adam7-interlaced ones, at depths 1, 2, 4 and 8. Pillow silently ignores `interlace=True`, so the interlaced files had to come from ImageMagick; until they did, that path was never exercised |
| PNG encode | pngjs, UPNG **and** Pillow | every file read back exactly by all three, at levels 0, 6 and 9 |
| JPEG | libjpeg via Pillow, with jpeg-js as a control | 124 files: average error per channel 0.02 (4:4:4), 0.58 (4:2:2), 0.73 (4:2:0). jpeg-js on the same files: 0.85 / 13.33 / 21.25 |
| Sixel | an external Sixel decoder | 400 random images, transparency and odd dimensions included: every pixel came back as exactly the palette entry the encoder chose |
| base64 | Node's `Buffer` | identical over 3,000 random buffers |
| QR | an external decoder, plus a reference encoder | 67 payloads × 4 levels decoded exactly; matrices compared module-by-module with the mask forced on both sides |

### Still open

- QR encoding costs ~652 µs per URL because all eight masks each rebuild the
  full matrix. Building the unmasked canvas once and re-masking a copy would
  cut most of that.
- Mixed-mode segmentation would let some QR payloads use a smaller version.
- `medianCutPalette` is 14.5 ms for a 128×96 image at 64 colours, most of it
  the per-split sorts. Holding every bucket as a range in one shared
  `Int32Array` and splitting with a weighted quickselect would drop both the
  allocation and the sort — left alone for now because the cut point has to
  come out identical to the sort-based weighted median, and that needs
  verifying against the current output first.
- `inflate` is 3.6x slower than `node:zlib` and `deflate` 4.5x; the JPEG IDCT
  is the direct cosine form, 1.7x slower than jpeg-js's butterfly and about
  40x more accurate. Each of those trades is deliberate and noted at the code.
- `fuzzySearch` is still linear in the homogeneous case; widening Myers from
  32 to 64 bits with two registers remains the next idea there.
- Nothing is left in Phase 11. What remains on the roadmap is Phase 9's
  reactive TUI framework (a component tree) and Phase 14's Cassowary solver —
  and those two pair, since a solver with no component tree to consume it is
  power with nowhere to apply it.

## [1.9.5] — Two hangs fixed, lint clean, fuzzySearch 2.7x

Bug fixes, cleanup and optimization. No API change; 3,382 tests green and
`biome ci` reports zero warnings for the first time.

### Fixed — `gcd`/`lcm` hung the process on non-finite input

Euclid's loop could not terminate: `NaN % NaN` is `NaN` and `NaN !== 0` is
always true, so `while (y !== 0)` spun forever. `Infinity` reached the same
state on its first modulo (`Infinity % 5` is `NaN`). It did not throw — it
**hung**, which is far worse to diagnose.

This needed no type abuse to trigger. `NaN` and `Infinity` are ordinary
`number`s, so a figure computed upstream — a division by zero, a failed parse,
an unset terminal dimension — reached `gcd` with perfectly valid types and took
the process down.

```js
gcd(NaN, 5)       // was: infinite loop      now: 0
gcd(Infinity, 5)  // was: infinite loop      now: 0
lcm(NaN, 5)       // was: infinite loop      now: 0
```

`0` matches the already-documented `gcd(0, 0)` result and keeps `lcm`
returning `0`. Found by fuzzing the public API, not by inspection.

### Fixed — `createScreenBuffer` crashed or ran out of memory

`Math.max(0, Math.floor(width))` looks like it sanitizes the dimensions, but
`Math.max(0, NaN)` is `NaN`, so `new Array(NaN)` threw a bare `RangeError`.
Worse, a finite-but-absurd size passed every check and then allocated until
the process died with an out-of-memory abort — no message worth reading.

There was also an asymmetry: an invalid *height* silently degraded to zero
rows, while an invalid *width* exploded.

```js
createScreenBuffer(NaN, 5)       // was: RangeError          now: width 0
createScreenBuffer(Infinity, 5)  // was: RangeError          now: width 0
createScreenBuffer(1e9, 1)       // was: OOM, process dies   now: RangeError
```

A non-finite dimension is now treated as `0`, matching what a negative one
already did, and a size past 4,000,000 cells (~2000x2000, orders of magnitude
beyond any real terminal) raises `ANSIMAX_BUFFER_TOO_LARGE` naming the size.
`createScreenBuffer(2000, 2000)` still works.

### Changed — `fuzzySearch` is 2.7x faster (identical results)

Two pieces of repeated work, both outside the algorithm:

- Myers' bitmask table (`peq`) depends only on the pattern, but it was rebuilt
  inside every `_myers` call — so a 20,000-candidate search constructed the
  identical `Map` 20,000 times. It is now built once per search.
- The result comparator derived each candidate's length with
  `key(value).length`, re-running the accessor on **every comparison**
  (O(n log n) times) instead of once per candidate. Lengths are now carried
  alongside the hits and the sort permutes an index array.

```
candidates          v1.9.4      v1.9.5   change
100                  52.8 µs     20.4 µs   2.59x
1,000               485.5 µs    171.7 µs   2.83x
5,000              2552.3 µs    945.5 µs   2.70x
20,000            12902.4 µs   5524.8 µs   2.34x
5,000 with key()   3033.4 µs   1051.3 µs   2.89x
```

Verified identical across 4,932 comparisons against the v1.9.4 build — every
combination of pattern, `caseSensitive`, `maxErrors`, `limit` and `key`.

It remains linear, so it still misses the roadmap's "<1 ms per keystroke" at
20k candidates. See below for why the planned fix does not apply.

### Changed — lint is clean: 41 warnings to 0

`biome ci` now passes with no warnings. Real cleanup was applied (unused
imports and variables, `node:` protocol, optional chaining), and the genuine
domain false positives are suppressed **in place** with the reason, rather than
globally: the `COMBINING_RE` character class, the explicit `case 'start'` in
`panels/flex.ts`, and the `Math.max` note below. Ambient Node declarations and
test mocks get file-scoped overrides in `biome.json`.

One autofix was **rejected**: Biome rewrote `slope > 0 ? slope : 0` as
`Math.max(slope, 0)` in `loaders/meters.ts`. Those are not equivalent —
`Math.max(NaN, 0)` is `NaN` while the ternary yields `0` — so accepting it
would have introduced exactly the class of NaN bug this release fixes in
`gcd`. The ternary stays, with a `biome-ignore` explaining why.

### Not done, and why

- **Trie + Levenshtein automaton for `fuzzySearch`** (long-standing roadmap
  item): it does not apply to this matcher. `fuzzyDistance` is an *end-free*
  search — `curr[0] = 0` makes starting a match at any position free, so it
  finds the pattern *inside* a candidate. The automaton's pruning needs full
  edit distance: with end-free matching any subtree may still contain an
  occurrence further along, so a prefix's minimum row value never licenses
  cutting it. Speeding this up requires a different structure (an n-gram or
  character-bitmap prefilter), not a trie.
- **Single-pass `visibleLen` for coloured text**: tried and reverted. The idea
  was to skip escapes in place with the sticky matcher instead of allocating a
  stripped copy. It measured **0.7x — slower**. A coloured 1 KB line holds
  ~500 escape sequences, so the scan costs ~500 regex `exec` calls from JS,
  while `str.replace(ANSI_RE, '')` does the whole job in one native call. The
  reasoning is recorded in the source so it isn't retried blindly.

### Added — more benchmark coverage

`fuzzySearch/20k-candidates` joined the harness, and `bench/baseline.json` was
re-recorded. `npm run bench -- --check` reports the 2.9x as an improvement
rather than a regression.

## [1.9.4] — Width fast paths: wrapAnsi is 168x faster

Pure optimization. **No API change and no behavioral change** — every width and
every wrap is byte-identical to v1.9.3, verified by 39,663 direct comparisons
between the two builds (every code point from U+0000 to U+3000, astral-plane
samples, ZWJ emoji, flags, combining marks, CJK, fullwidth, ANSI, and 4,000
randomized strings) before the suite was even run. 3,364 tests green.

### The measurement

`visibleLen` was the single hot spot of the whole library — every layout
helper (padding, centering, table columns, wrapping) goes through it. Measuring
an 11-character ASCII word cost **8.2 µs**, of which **7.8 µs was
`Intl.Segmenter`**: ICU grapheme segmentation, 96% of the time, to establish
that eleven Latin letters are one cell each.

`wrapAnsi` on 1 KB was 2.1 ms, and it turned out to be *exactly* two passes of
`visibleLen` (931 µs × 2) — choosing break points and concatenating was free.

### Changed — `visibleLen` (src/utils/helpers.ts)

Two shortcuts, both exact rather than approximate:

- A printable-ASCII string (U+0020–U+007E) has no escapes to strip, one
  grapheme per code unit, and width 1 for each — so its visible width *is*
  `str.length`. A `charCodeAt` scan proves that far more cheaply than
  segmenting.
- Coloured ASCII — a table cell or panel title wrapped in escapes, the common
  case in this library — takes the same shortcut after `stripAnsi`.

Anything else (control characters, CJK, emoji, combining marks) falls through
to the original exact path untouched.

### Changed — `charWidth` (src/utils/helpers.ts)

The lowest code point any width table can match is U+0300, and ZWJ (U+200D)
and VS16 (U+FE0F) are both above it, so a code point below U+0300 is width 1
without running four regex tests.

### Changed — `wrapAnsi` (src/utils/helpers.ts)

When a word isn't wider than the line — the normal path — `tokens` is `[raw]`
and its width is the `wWidth` already measured, so re-measuring the same string
was pure duplicate work. Since measuring widths was ~100% of this function's
cost, reusing it is a straight 2x on top of the `visibleLen` gain.

### Results (same harness, same machine, best of 3, rotated inputs)

```
case                           v1.9.3      v1.9.4    change
wrapAnsi/1kb-80             2110.489      12.567     167.9x
balancedWrap/1kb-80         2314.826      30.573      75.7x
visibleLen/ascii-word          9.090       0.059     154.6x
visibleLen/ascii-1kb         427.416       2.944     145.2x
wrapAnsi/colored-1kb-80     2327.029     106.072      21.9x
visibleLen/colored-1kb       502.462      77.062       6.5x
charWidth/ascii                0.073       0.039       1.9x
visibleLen/cjk                44.395      45.438        1.0x
visibleLen/emoji              51.909      52.731        1.0x
renderFrame/80x24-1-edit       1.950       1.897        1.0x
fuzzySearch/1k-candidates    752.314     721.554        1.0x
```

CJK and emoji strings are unchanged by design — they need real grapheme
segmentation, and no shortcut can be exact for them. No case regressed.

### Added — benchmark harness

```bash
npm run bench                  # table of µs/op and ops/sec
npm run bench -- --json        # machine-readable
npm run bench -- --save        # record bench/baseline.json
npm run bench -- --check       # fail on a regression beyond 1.5x
npm run bench -- --filter=wrap # one area
```

Zero dependencies, like the library. It enforces the two rules that make
timings meaningful, both of which produced nonsense numbers while this release
was being measured: results are **consumed** (otherwise V8 deletes the work —
an early run had cache *misses* beating cache *hits*) and inputs are
**rotated** across 16 variants (otherwise V8 hoists a pure call out of the
loop — that produced an impossible "0.03 µs" grapheme segmentation).

CI runs it informationally, publishing the table to the job summary and the
JSON as an artifact. It deliberately does not gate on `--check`: the baseline
is recorded on a developer machine, and absolute timings on a shared runner
differ enough that it would fail on noise. Use `--check` locally against your
own baseline to gate a specific optimization.

### Still open

`fuzzySearch` is unchanged at 0.78 µs per candidate — linear, so 20,000
candidates cost 15.6 ms per keystroke against the roadmap's own "<1 ms"
target. The trie + Levenshtein automaton is the fix, with before/after numbers
from this harness.

## [1.9.3] — Chunk decoding + keymap dispatcher (Phase 9)

Additive only; the public API is unchanged and every existing function behaves
identically. 3,354 tests green.

### Added — `splitSequences` / `parseKeys` (Phase 9 improvement)

`parseKey` decodes exactly one sequence, but a single stdin `data` event often
carries several — a held arrow key, a fast typist, a paste, or a mouse report
arriving mid-typing. Feeding it a whole chunk returned `'unknown'`.

```js
import { parseKeys, splitSequences, parseKey, parseMouse } from 'ansimax';

parseKeys('\x1b[A\x03').map((k) => k.name);  // ['up', 'c']
splitSequences('\x1b[A\x1b[B');              // ['\x1b[A', '\x1b[B']

// Keyboard and mouse out of the same chunk
for (const seq of splitSequences(chunk)) {
  const event = parseMouse(seq) || parseKey(seq);
}
```

- `splitSequences(chunk)` → `string[]`. Lossless: joining the result always
  reproduces the input (verified over 20,000 random chunks). Recognizes CSI up
  to its final byte (0x40–0x7E), so SGR mouse reports stay whole; SS3; Alt
  prefixes; a lone trailing `\x1b`; and otherwise one **code point** at a time,
  so astral-plane emoji are never split into surrogate halves. A sequence
  truncated at the chunk boundary is returned intact rather than dropped.
- `parseKeys(chunk)` → `KeyEvent[]`, i.e. `splitSequences` + `parseKey`.
- Non-string or empty input returns `[]`.

### Added — `createKeymap` (Phase 9 advance)

The first building block of the reactive TUI layer: bind shortcuts to handlers
instead of maintaining an `if (matchKey(...))` chain.

```js
import { createKeymap, parseKeys } from 'ansimax';

const keys = createKeymap()
  .bind(['ctrl+c', 'q'], () => process.exit())
  .bind('shift+tab', focusPrev)
  .bind('tab', focusNext);

process.stdin.on('data', (buf) => {
  for (const key of parseKeys(buf.toString())) {
    if (!keys.handle(key)) insertText(key.sequence);
  }
});
```

- `createKeymap(initial?)` → `Keymap` with chainable `bind`/`unbind`, plus
  `handle(event)` and `bindings()`.
- `bind` takes one binding or an array of them, in `matchKey` syntax.
- Bindings are stored in **canonical form**, so `'shift+ctrl+up'`,
  `'Ctrl+Shift+Up'` and `'ctrl+shift+up'` are one binding rather than three
  silent duplicates; aliases are folded too (`'ESC'` → `escape`, `'Alt+A'` →
  `meta+a`). `bindings()` reports the canonical strings in registration order.
- `handle` tries bindings in registration order, runs the first match and
  returns `true`. `false` means nothing matched — the hook for treating the
  keypress as text input.
- Matching is exact on all three modifiers: `'up'` fires only on an unmodified
  Up, never on Shift+Up.
- An invalid binding (no key part, e.g. `'ctrl+shift'`) throws a `TypeError`
  tagged `ANSIMAX_KEYMAP_BINDING`, and a non-function handler throws
  `ANSIMAX_KEYMAP_HANDLER` — a typo'd shortcut that never fires is hard to
  notice otherwise.

Remaining Phase 9 item: the full reactive component framework.

## [1.9.2] — Tooling: Biome, tag-driven releases, trusted publishing

Infrastructure only — **no runtime code changed**, the public API is identical
and `dist/` output is byte-for-byte equivalent. All 3,328 tests stay green.

### Changed — Biome replaces ESLint + Prettier

One Rust-powered tool instead of six dev dependencies, with the same command
locally (`npm run ci`) and in CI.

- Added `biome.json`, tuned for this codebase. Rules that fight the domain are
  off: `noControlCharactersInRegex` (ansimax *is* ANSI escape sequences),
  `noRedundantUseStrict` (a `'use strict'` in `colors.test.ts` is load-bearing),
  `noNonNullAssertion`, `useLiteralKeys`, `useTemplate`, `useExponentiationOperator`.
- The **formatter is configured but disabled** — enabling it would reformat
  almost every file at once. Flip `formatter.enabled` when you want that commit.
- Removed `eslint`, `@typescript-eslint/*`, `eslint-config-prettier`,
  `eslint-plugin-prettier` and `prettier` from devDependencies, plus the stale
  `.eslintrc.json`, `.prettierrc`, `.prettierignore`, `tsconfig.eslint.json`
  and their extension-less duplicates (`eslintrc.cjs`, `prettierrc.json`, …).
- Scripts: `lint`, `lint:fix`, `check`, `check:fix`, `ci` now run Biome.
- The CI lint job no longer uses `continue-on-error` — lint is a real gate.
- Biome's safe fixes were applied: 9 `import` → `import type` conversions,
  a clearer `/ {2}/` regex, and `WalkVisitor` as a type alias.

### Fixed — releases never published

Two independent faults, both fixed by collapsing release + publish into one
tag-driven workflow:

1. `publish.yml` listened for `release: published`, but that release was
   created by `release.yml` using the default `GITHUB_TOKEN` — and GitHub
   **does not trigger workflows from events raised by that token**. The publish
   job simply never ran. Chaining the two could not have worked.
2. It authenticated with an `NPM_TOKEN` secret, which 2FA blocks.

`release.yml` now verifies the tag matches `package.json`, runs lint +
typecheck + tests + build, publishes to npm, and opens the GitHub Release.
`publish.yml` is gone.

### Changed — publishing moved into the tag workflow

`release.yml` publishes to npm using the `NPM_TOKEN` repository secret. npm
revoked all classic tokens on 2025-12-09, so this must be a **granular access
token** with *Bypass 2FA* enabled; write tokens are capped at 90 days, so an
`E401` on release normally means the token expired. Releases carry a signed
**provenance attestation** (`--provenance`, which needs the `id-token: write`
permission). Prereleases (`-alpha`/`-beta`/`-rc`/`-next`) publish under the
`next` dist-tag instead of `latest`.

Swapping to [Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)
(OIDC) later removes the secret and the 90-day renewal entirely — the steps
are documented at the top of `release.yml`.

Release flow:

```bash
npm version patch          # bumps package.json + creates the tag
git push --follow-tags     # publishes
```

### Fixed — docs

- `README.md` badges: npm version and downloads are now live shields (the old
  one was pinned at `v1.7.0`), plus CI status and provenance.
- Testing tables were frozen at v1.3.0 (“2,000+ tests, 27 suites”) — now the
  verified 3,328 tests across 35 suites, in both languages.
- Broken link to `CONTRIBUTING.md` (it lives in `.github/`).
- Removed a reference to `media/figlet_fonts.png`, which does not exist.
- New **Development / Releasing** section in both READMEs.

### Changed — misc

- `.npmignore` documented the wrong `files` whitelist and tried to exclude
  `examples/` and `docs/`, which `files` publishes anyway — corrected, and it
  still shields `dist/` from npm's `.gitignore` fallback.
- VS Code now recommends `biomejs.biome`; husky `pre-commit` runs `npm run ci`.
- Dependabot groups `@biomejs/biome` instead of the ESLint family.

## [1.9.1] — Keybinding matcher + hyperlink detection

A small, additive release polishing the Phase 8 and Phase 9 layers. Zero
breaking changes.

### Added — `matchKey` keybinding matcher (Phase 9)

Pairs with `parseKey`: test a decoded key event against a human-written
keybinding string, so an app can map shortcuts without hand-comparing modifier
flags.

```js
import { parseKey, matchKey } from 'ansimax';

const key = parseKey(chunk);
if (matchKey(key, 'ctrl+c'))    quit();
if (matchKey(key, 'shift+tab'))  focusPrev();
if (matchKey(key, 'alt+enter'))  submit();
```

- `matchKey(event, binding)` → `boolean`. Case-insensitive. Modifier aliases:
  `ctrl`/`control`/`ctl`, `alt`/`meta`/`option`/`opt`, `shift`. Key aliases:
  `esc`→`escape`, `del`→`delete`, `pgup`→`pageup`, `enter`/`ret`→`return`, …
- Exact on all three modifiers: `'up'` matches only an unmodified Up; `'shift+up'`
  only a shifted Up. Use `'+'` for the plus key. A binding with no key part never
  matches.
- Also exposed on the `input` namespace.

### Added — OSC 8 hyperlink detection (Phase 8)

```js
import { supportsHyperlinks, detectCapabilities } from 'ansimax';

supportsHyperlinks();                 // true on iTerm2, WezTerm, VS Code, kitty, …
detectCapabilities().hyperlinks;      // same flag, folded into the snapshot
```

- `supportsHyperlinks()` → `boolean`. Env-only (no terminal query), matching the
  rest of the module. Signals: `FORCE_HYPERLINK` override, DomTerm, Windows
  Terminal, kitty, VTE ≥ 0.50.0 (`VTE_VERSION`), and known `TERM_PROGRAM`s
  (iTerm2, WezTerm, VS Code, Hyper, Ghostty).
- `TerminalCapabilities` gains a `hyperlinks: boolean` field.

## [1.9.0] — Input parsing (Phase 9) + Phase 8 complete

A larger minor. **Phase 8 — Capability detection is now complete**, and Phase 9
gains the input layer: keyboard and mouse sequence parsing. Zero breaking
changes.

### Added — Keyboard & mouse input parsing (Phase 9)

A new `input` module. A TTY in raw mode delivers keystrokes and clicks as
escape sequences; `parseKey` and `parseMouse` decode them into structured
events — as **pure functions**, so they're fully testable off a TTY and the
caller owns the I/O loop.

```js
import { parseKey, parseMouse } from 'ansimax';

parseKey('\x1b[A');     // { name: 'up',    ctrl: false, meta: false, shift: false, sequence: '\x1b[A' }
parseKey('\x1b[1;5C');  // { name: 'right', ctrl: true,  ... }   (Ctrl+Right)
parseKey('\x03');       // { name: 'c',     ctrl: true,  ... }   (Ctrl+C)

parseMouse('\x1b[<0;10;5M');  // { x: 10, y: 5, button: 'left', action: 'down', ... }
parseMouse('\x1b[<64;3;3M');  // { x: 3,  y: 3, button: 'none', action: 'wheel', wheel: 'up', ... }
```

- `parseKey(seq)` → `KeyEvent { name, ctrl, meta, shift, sequence }`. Handles
  printables, Ctrl-letter codes, Alt/Meta-prefixed keys, arrows + navigation +
  function keys (CSI and SS3 forms), and xterm modified sequences (`\x1b[1;5C`).
  Unknown input → `{ name: 'unknown' }`.
- `parseMouse(seq)` → `MouseEvent { x, y, button, action, wheel, ctrl, meta,
  shift }` for the SGR protocol (`\x1b[<b;x;yM|m`), or `null` when it isn't one.
- Also the `input` namespace.

### Improved — Terminal size closes Phase 8

`detectCapabilities()` now also reports `columns` and `rows` (from
`process.stdout`, with the classic 80×24 fallback when unknown). With that, the
**capability database is complete and Phase 8 is done**.

```js
import { detectCapabilities } from 'ansimax';

const { columns, rows } = detectCapabilities();   // e.g. 120 × 30
```

### Docs

- **README showcase** — added a Keyboard & Mouse Input block and the terminal
  size field, verified copy-paste against current signatures.

---

## [1.8.1] — Capability database (Phase 8) + z-index layering (Phase 9)

Two phase advances, plus a refreshed README showcase. Zero breaking changes.

### Added — Terminal capability database (Phase 8)

`detectCapabilities()` returns one consolidated, side-effect-free snapshot of
what the terminal can do — so a caller branches on one object instead of
calling six probes.

```js
import { detectCapabilities } from 'ansimax';

const caps = detectCapabilities();
// { isTTY, isCI, ciProvider, colorDepth, forceColor, noColor,
//   program, isWindowsTerminal, imageProtocol, cellAspect }
if (caps.colorDepth === 'truecolor') useRichGradient();
```

Folds together the existing probes (image protocol, cell aspect) and the env
signals ansimax already uses (`NO_COLOR`/`FORCE_COLOR`, CI providers, terminal
program, `WT_SESSION`, TTY). Env-only — no terminal queries, safe in pipes/CI.

### Added — Z-index layer compositing (Phase 9)

`compositeLayers(layers, width, height, opts?)` flattens overlapping layers by
z priority — higher paints on top, a transparent cell (a space by default)
lets lower layers show through — so a popup can float over a background without
erasing it. Painter's algorithm, ties keep array order, cells clipped to frame.

```js
import { compositeLayers } from 'ansimax';

const bg   = { content: ['..........', '..........', '..........'], z: 0 };
const card = { content: ['+--+', '|hi|', '+--+'], x: 3, y: 0, z: 1 };
compositeLayers([bg, card], 10, 3);
// ['...+--+...', '...|hi|...', '...+--+...']
```

### Docs

- **README showcase expanded** — added copy-paste examples for inline charts,
  fuzzy matching, the virtual buffer + z-layers, the plugin pipeline, and
  capability detection, all against verified current signatures.

---

## [1.8.0] — Virtual screen buffer, plugin pipeline, Sierra-Lite dither

A larger minor release. Two phases close on the foundations laid in the 1.7.x
line — the virtual screen buffer consumes the intra-row diff (v1.7.7), and the
plugin pipeline consumes the topological sort (v1.7.6) — plus a seventh
dithering kernel and a bandwidth-optimal frame renderer. All additive, zero
breaking changes.

### Added — Virtual screen buffer + minimal-ANSI frame diff (Phase 9)

A new `buffer` module. Compose a frame off-screen in a grid of cells, then emit
only the escape sequences needed to turn the last shown frame into the new one.

```js
import { createScreenBuffer, renderFrame } from 'ansimax';

const buf = createScreenBuffer(40, 10);
buf.text(0, 0, 'health: 100');
const prev = buf.rows();
buf.text(8, 0, ' 90');                 // damage one run
process.stdout.write(renderFrame(prev, buf.rows()));
// only the changed "100"→" 90" run is rewritten — a cursor move + 3 bytes,
// not a full-screen redraw
```

- `renderFrame(prev, next, { moveCost, originRow, originCol })` — pure; returns
  the minimal ANSI (a cursor move per changed run, via `diffRow`), `''` when
  nothing changed. A grown frame's new rows are fully drawn; shrunk rows are
  left for the caller to clear.
- `renderFrameCost(prev, next, opts)` — the byte length that transition emits,
  for asserting a damage-tracked redraw beats a full one.
- `createScreenBuffer(width, height, fill?)` — mutable cell grid with `set`,
  `text`, `clear`, `row`, `rows`, `toString`.
- Also the `buffer` namespace.

### Added — Ordered plugin pipeline (Phase 13)

A new `pipeline` module: register named stages that declare which others they
run *after*, then run them in dependency order (resolved by `topoSort`), each
transforming the value the previous one returned.

```js
import { createPipeline } from 'ansimax';

const p = createPipeline()
  .use({ name: 'upper', after: ['trim'], run: (s) => s.toUpperCase() })
  .use({ name: 'trim', run: (s) => s.trim() });   // any registration order

await p.run('  hi  ');   // 'HI'
p.order();               // ['trim', 'upper']
```

- `use(stage)` registers or replaces by name (chainable); `order()` resolves
  the run sequence; `run(input)` threads the value through (awaiting async
  stages); `stages()` lists registration order.
- Unknown `after` references are ignored; a cycle throws `CycleError` naming
  the loop. Also the `pipeline` namespace.

### Improved — Sierra-Lite dithering kernel (Phase 3)

`DITHER_ALGORITHMS` now also offers **`'sierra-lite'`** — the cheapest 3-tap
error-diffusion kernel (divisor 4), fast and a touch grainier, a good default
for very large images. The dither set is now 7. Usable in `fromImage({ dither })`
and `ditherColor({ algorithm })`.

---

## [1.7.7] — Intra-row damage diff (Phase 9) + hyphenated word wrap

Two things, zero breaking changes: a new Phase 9 capability (column-level
damage diffing with an ANSI byte-cost model) and an improvement to completed
Phase 4 (hyphenated long-word wrapping).

### Added — Intra-row diff with an ANSI byte-cost model (Phase 9)

`diffLines` already says *which rows* changed. The new `diff` module goes
finer: given the previous and next contents of one row, `diffRow` returns the
minimal set of runs to rewrite — merging two changed runs when the unchanged
gap between them is shorter than a cursor move (cheaper to overwrite than to
jump). Cost-based interval merging, O(N) over the row width.

```js
import { diffRow, diffRowCost } from 'ansimax';

diffRow('the quick brown fox', 'the slow  brown fox');
// → [{ col: 4, text: 'slow ' }]

diffRow('aXbbY', 'a_bb_', { moveCost: 7 });   // gap 2 < 7 → merged
// → [{ col: 1, text: '_bb_' }]
diffRow('aXbbY', 'a_bb_', { moveCost: 0 });   // never merge
// → [{ col: 1, text: '_' }, { col: 4, text: '_' }]
```

- `diffRow(prev, next, { moveCost = 7 })` — equal rows → `[]`; a longer `next`
  appends a tail run; a shorter `next` leaves the clear to the caller.
- `diffRowCost(prev, next, opts)` — the byte cost those edits would incur under
  the same model (one `moveCost` per run + one byte per cell).
- Also exposed as the `diff` namespace (`diff.diffRow`, `diff.diffRowCost`).

### Improved — Hyphenated word wrap (Phase 4)

`wrapAnsi` / `wordWrap` take `{ hyphenate: true }`: an over-long word is broken
with a trailing `-` on every chunk but the last, so each piece still fits
`width` (the hyphen counts). Requires `width ≥ 2`; below that the default hard
split is used. Default (off) is byte-for-byte unchanged.

```js
import { wrapAnsi } from 'ansimax';

wrapAnsi('superlongword', 6, { hyphenate: true });
// → ['super-', 'longw-', 'ord']
```

---

## [1.7.6] — Topological sort (Phase 13) + linear-regression ETA

Two things, zero breaking changes: a new Phase 13 capability (dependency
ordering for a plugin/render pipeline) and an improvement to completed Phase 7
(a third ETA smoothing mode).

### Added — Dependency ordering via topological sort (Phase 13)

A new `dag` module. Give it stages and their "run after" edges and it returns a
linear order honouring every dependency, via Kahn's algorithm (`O(V+E)`). The
value is the contract: a **deterministic** order (ties keep input order) and an
**actionable cycle error** that names the offending stages.

```js
import { topoSort, tryTopoSort } from 'ansimax';

topoSort(
  ['render', 'layout', 'pack'],
  [{ before: 'layout', after: 'render' }, { before: 'render', after: 'pack' }],
);
// → ['layout', 'render', 'pack']

tryTopoSort(['x', 'y'], [{ before: 'x', after: 'y' }, { before: 'y', after: 'x' }]);
// → null  (cycle)
```

- `topoSort(nodes, edges)` — throws `CycleError` (whose `.cycle` lists the loop
  members; message carries the `ANSIMAX_PLUGIN_CYCLE` token) when no order
  exists. Edges referencing unknown nodes, self-edges and duplicates are
  ignored; duplicate node names are de-duped.
- `tryTopoSort(nodes, edges)` — the non-throwing companion; returns `null` on a
  cycle.
- Also exposed as the `dag` namespace (`dag.topoSort`, `dag.tryTopoSort`).

### Improved — Linear-regression ETA smoothing (Phase 7)

`createETA` gains `smoothing: 'linear'` — a least-squares regression over the
sample window whose fitted slope is the rate. Unlike `'window'` (which only
looks at the first and last sample), it uses every sample, so a noisy middle
reading can't swing the estimate while a sustained trend still comes through.
`'window'` (default) and `'ema'` are unchanged.

```js
import { createETA } from 'ansimax';

const eta = createETA({ total: 1000, smoothing: 'linear', window: 12 });
```

---

## [1.7.5] — Reed-Solomon (GF 2^8) + Bayer 8×8 dithering

Two things, zero breaking changes: a new Phase 12 capability (Reed-Solomon error
correction — the math backbone for QR) and an improvement to completed Phase 2
(a finer ordered-dither matrix).

### Added — Reed-Solomon over GF(2^8) (Phase 12)

A new `ecc` module: the Galois-field arithmetic and Reed-Solomon coding that
QR, Data Matrix, PDF417 and Aztec all build on. The field is GF(256) with the
primitive polynomial `0x11D`; multiplication is table-driven (exp/log of
α = 2), and the ECC codewords are the remainder of the message polynomial
divided by `g(x) = ∏(x − α^i)`.

```js
import { reedSolomonEncode } from 'ansimax';

// Canonical QR example: 16 data codewords → 10 ECC codewords
const data = [0x10, 0x20, 0x0c, 0x56, 0x61, 0x80,
              0xec, 0x11, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11, 0xec, 0x11];
reedSolomonEncode(data, 10);
// → [0xa5, 0x24, 0xd4, 0xc1, 0xed, 0x36, 0xc7, 0x87, 0x2c, 0x55]
```

- `reedSolomonEncode(data, eccLength)` — returns exactly `eccLength` ECC bytes.
- `rsGeneratorPoly(degree)` — the generator polynomial, leading coefficient first.
- `gfMul(a, b)` / `gfPow(x, n)` — GF(256) primitives.
- Verified byte-for-byte against the canonical QR tutorial vector. Also exposed
  as the `ecc` namespace. (This is the math layer; a full QR matrix — finder/
  timing/alignment patterns, masking — builds on top of it later.)

### Improved — Bayer 8×8 ordered dithering (Phase 2)

`gradientRect` gains `dither: 'bayer8'` — an 8×8 ordered-dither matrix (64
thresholds vs the 4×4's 16), breaking gradient banding at a finer grain. The
existing `'bayer'` (4×4) and `'none'` are unchanged.

```js
import { gradientRect } from 'ansimax';

gradientRect({ width: 60, height: 20, preset: 'viridis', dither: 'bayer8' });
```

---

## [1.7.4] — Perceptual color dithering + Stucki/Burkes kernels

Two things, zero breaking changes: a new Phase 12 capability (perceptual color
dithering) and an improvement to completed Phase 3 (two more diffusion kernels).

### Added — Perceptual color dithering (Phase 12)

`ditherColor` quantizes a color image to a palette with error-diffusion
dithering, but picks each pixel's replacement by **Oklab ΔE** — the way the eye
judges closeness — instead of raw RGB distance. It pairs ansimax's perceptual
color metric (v1.7.0) with the classic diffusion kernels (v1.6.2), so gradients
and skin tones keep their shape instead of banding or drifting hue.

```js
import { ditherColor } from 'ansimax';

const palette = [
  { r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 },
  { r: 255, g: 0, b: 0 }, { r: 0, g: 128, b: 255 },
];
const out = ditherColor(pixels, palette, { algorithm: 'stucki', metric: 'oklab' });
```

- Pure — returns a fresh `RGB[][]` of the same shape; `null`/transparent pixels
  are treated as black. `metric: 'oklab'` (default) or `'rgb'`; `algorithm` is
  any of `DITHER_ALGORITHMS`. Unknown algorithm → Floyd–Steinberg; empty palette
  → the input coerced to RGB, unchanged.
- Also on the `ascii` namespace as `ascii.ditherColor`.

### Improved — Two more diffusion kernels (Phase 3)

`DITHER_ALGORITHMS` now also offers **`'stucki'`** (a JJN refinement — very
smooth, slightly sharper) and **`'burkes'`** (Stucki's faster two-row cousin).
Both are available wherever a dither algorithm is named — `fromImage({ dither })`
and `ditherColor({ algorithm })`.

```js
import { fromImage } from 'ansimax';

fromImage(pixels, { dither: 'stucki' });   // smoother tonal range
```

---

## [1.7.3] — Catmull-Rom keyframe spline tween

One focused improvement to a completed phase (Phase 6 — animation), zero
breaking changes. Chaining linear tweens kinks the velocity at every junction;
`keyframes` glides through a whole series of waypoints on a Catmull-Rom C¹
spline, so motion (and color, and layout) stays smooth across each one.

### Added — `keyframes` + `interpolateSpline` (Phase 6)

```js
import { keyframes, interpolateSpline } from 'ansimax';

// Pure, shape-aware spline interpolation through N waypoints.
interpolateSpline([0, 100, 0], 0.5);                    // 100 (through the peak)
interpolateSpline([[0, 0], [50, 80], [100, 0]], 0.5);   // [50, 80]

// Animated — the multi-frame sibling of tween().
await keyframes({
  frames: [0, 100, 60, 80],
  duration: 1200,
  onUpdate: (v) => drawBar(v),
});
```

- `interpolateSpline(frames, t)` — pure Catmull-Rom through the series; `t ∈
  [0,1]` spans all frames, passes **exactly** through `frames[k]` at
  `t = k/(n-1)`, and keeps velocity continuous (C¹) across every waypoint.
  Shape-aware (numbers, flat numeric arrays, flat numeric records), like
  `interpolate`. One frame is constant; two fall back to a straight line.
- `keyframes(opts)` — animated, sharing `tween`'s whole contract: AbortSignal,
  `reducedMotion`, drift-corrected timing, `repeat`/`yoyo` (yoyo reverses the
  frame order), and `onStart`/`onComplete`.
- `keyframeStep(opts)` — composable `AnimationStep` for `sequence()` /
  `parallel()`.

All three are also on the `tween` namespace (`tween.keyframes`,
`tween.interpolateSpline`, `tween.keyframeStep`). Reuses the `catmullRom`
helper (v1.6.2) — the same math already behind `gradientColorSpline` (v1.7.0),
now wired into the motion engine.

---

## [1.7.2] — Wu anti-aliased lines + fuzzy matching

Two roadmap items, zero breaking changes: Xiaolin Wu anti-aliasing for the
Braille line chart (Phase 10 improvement) and a typo-tolerant fuzzy matcher
(Phase 11 begins).

### Added — Wu anti-aliased Braille lines (Phase 10)

`lineChart` gains an `antialias` option. A Braille dot can't be half-lit, so
instead of smoothing the glyphs, Wu's algorithm splits each step's intensity
between the two nearest sub-pixels (`I₁ = 1 − frac`, `I₂ = frac`) and preserves
those fractional weights in the per-cell coverage handed to `colorFn`. Drive
truecolor opacity from that coverage and the line's edge reads visibly smoother.

```js
import { lineChart } from 'ansimax';

const wave = Array.from({ length: 80 }, (_, i) => Math.sin(i / 8));
// Coverage now carries Wu's fractional edge weights:
lineChart(wave, { width: 40, height: 8, antialias: true, colorFn: fade });
```

The default (`antialias: false`) is byte-for-byte unchanged — the coverage of a
hard line is still exactly `lit / 8`.

### Added — Fuzzy matching & ranking (Phase 11)

A new `fuzzy` module built on **Myers' bit-parallel Levenshtein** algorithm.
The edit-distance DP matrix only ever changes by `{-1, 0, +1}` between adjacent
cells, so Myers packs a whole column into bit-vectors and advances one text
character per handful of AND/OR/shift ops — `O(m·⌈n/32⌉)`, fast enough to
re-rank an autocomplete list on every keystroke. The search is end-free
(the pattern may match any substring), so `confg` still finds `config file`.

```js
import { fuzzyDistance, fuzzyMatch, fuzzyScore, fuzzySearch } from 'ansimax';

fuzzyDistance('confg', 'config file');   // 1
fuzzyMatch('comit', 'commit');           // true (within 2 edits)
fuzzyScore('color', 'colour');           // 0.8

const cmds = ['commit', 'config', 'checkout', 'clone', 'clean'];
fuzzySearch('comit', cmds).map((r) => r.value);  // ['commit']
```

- `fuzzyDistance(pattern, text)` — min edit distance to the best substring.
- `fuzzyMatch(pattern, text, { maxErrors })` — boolean, default 2 errors.
- `fuzzyScore(pattern, text, { maxErrors })` — `[0,1]` relevance (0 past the cap).
- `fuzzySearch(pattern, candidates, { maxErrors, limit, key, caseSensitive })` —
  ranked `{ value, distance, score, index }[]`; ties break by shorter candidate,
  then original order. Patterns over 32 chars use an equivalent DP fallback.

Also exposed as the `fuzzy` namespace (`fuzzy.distance`, `fuzzy.match`,
`fuzzy.score`, `fuzzy.search`).

---

## [1.7.1] — Braille line charts + font cell aspect ratio

Two roadmap items, zero breaking changes: a Braille line chart (Phase 10) and
font cell-aspect detection (Phase 8).

### Added — Braille line chart (Phase 10)

`lineChart` renders a numeric series — or several overlaid — as a multi-line
Braille string. Each cell packs a 2×4 sub-pixel block, so lines are drawn at
**8× the resolution** of a sparkline and joined with a Bresenham segment for a
continuous curve at any data density.

```js
import { lineChart } from 'ansimax';

const wave = Array.from({ length: 60 }, (_, i) => Math.sin(i / 6));
console.log(lineChart(wave, { width: 40, height: 8 }));

// Several series on shared axes:
console.log(lineChart([{ data: cpu }, { data: mem }]));
```

- Larger values sit higher (inverted y); a flat series draws along the center.
- Non-finite points break the line into a gap; no finite data returns `''`.
- Optional `colorFn(cell, coverage)` — the honest Braille analogue of Wu
  anti-aliasing. You can't half-light a dot, so per-cell intensity (lit
  sub-pixels / 8) is projected onto the cell's color instead.
- `min` / `max` clamp the axis; `width` / `height` set the cell grid.

Also in the `chart` namespace as `chart.lineChart`.

### Added — Font cell aspect ratio (Phase 8)

Terminal cells are ~2× taller than wide, so a naive sub-pixel canvas draws
circles as ellipses. `cellAspectRatio` resolves `R = cell_width / cell_height`
and `aspectScale` builds the `S(1, 1/R)` scale matrix to correct raster y.

```js
import { cellAspectRatio, aspectScale, DEFAULT_CELL_ASPECT } from 'ansimax';

const r = cellAspectRatio();     // explicit → measured → env → 0.5
const { sy } = aspectScale(r);   // multiply raster-y by sy (≈ 2)
```

Resolution order: an explicit `ratio` → measured `cellWidth`/`cellHeight` →
the `ANSIMAX_CELL_ASPECT` env override → `DEFAULT_CELL_ASPECT` (0.5). A true
cell-metrics query (CSI 16 t) is async and unsupported on many terminals, so R
is exposed as a plain, overridable value — never a blocking probe. Pathological
inputs fall back rather than throw.

---

## [1.7.0] — Perceptual color, managed screen, spline gradients, lap timing

A larger minor release. Adds a perceptually-accurate color quantizer (the
Oklab ΔE upgrade), a managed alternate-screen session (the TUI foundation), a
Catmull-Rom spline gradient sampler, and a lap stopwatch. All additive — zero
breaking changes.

### Added — Perceptual color quantization (Oklab ΔE)

Quantizing in RGB with Euclidean distance shifts hues and flattens contrast,
because RGB distance ≠ perceived distance. These pick the nearest color by
**Oklab ΔE** — a perceptually-uniform metric — instead:

```js
import { rgbTo256Perceptual, nearestPerceptual, oklabDistance } from 'ansimax';

rgbTo256Perceptual(128, 64, 32);            // nearest xterm-256 by ΔE (16..255)
nearestPerceptual(color, myPalette);        // nearest index in a custom palette
oklabDistance(a, b);                        // perceptual distance
```

The result has noticeably less banding and hue drift on gradients and skin
tones than the fast 6×6×6 cube rounding of `rgbTo256` (which stays available
for speed). Reuses the existing `rgbToOklab` transform (v1.3.5).

### Added — Managed alternate screen (Phase 5, TUI foundation)

`createScreen()` runs a full-screen session like vim/htop/less — it switches
to the terminal's alternate buffer (so scrollback is untouched), hides the
cursor, and **guarantees restoration** on exit, throw, or crash
(exit/SIGINT/SIGTERM):

```js
import { createScreen } from 'ansimax';

const screen = createScreen();
await screen.run((s) => {
  s.moveTo(1, 1);
  s.write('Full-screen app');
  // ...draw loop...
}); // terminal restored no matter how the block ends
```

`enter` / `exit` / `clear` / `write` / `moveTo` / `isActive` / `run`. Pure
ANSI, synchronous, zero deps. This is the building block for TUI apps.

### Added — Catmull-Rom spline gradients (Phase 6)

`gradientColorSpline(colors, t)` samples a multi-stop gradient with a
Catmull-Rom C¹ spline instead of piecewise-linear interpolation. It passes
*through* each stop but with no derivative "kink" at the stops, so long
multi-stop gradients look smoother. Falls back to linear for < 3 stops; clamps
channel overshoot. Wires in the `catmullRom` math from v1.6.2.

### Added — Lap stopwatch (Phase 7)

`createStopwatch()` records labelled splits for profiling sequential stages:

```js
import { createStopwatch } from 'ansimax';

const sw = createStopwatch();
await loadData();   sw.lap('load');
await transform();  sw.lap('transform');
console.log(sw.report());   // aligned table: label, duration, cumulative
sw.slowest();               // the slowest lap
```

Available as `loader.stopwatch`.

### Fixed

- `cubicBezier` — added a test for the `x'(t)=12(t-½)²` double-root curve
  (`cubicBezier(1,0,0,1)` at `0.5`), which lands exactly on the
  zero-derivative vertex; documents why the divide-by-zero guard's specific
  branch is intercepted by the convergence return above it

### Notes

- Perceptual quantizer reuses `rgbToOklab`; spline reuses the `catmullRom`
  basis — both wire existing math into higher-level API
- `+60` tests. **Zero breaking changes.**

---

## [1.6.7] — Universal image auto-render + cubic-bezier easing + event counter

Advances the image phase with a *portable* auto-renderer (no proprietary
protocol encoders), adds a cubic-bezier easing factory to Phase 6, and an
event counter to Phase 7. All additive — zero breaking changes.

### Added — Universal image auto-render (Phase 12)

`renderImageAuto(pixels)` picks the best **portable** rendering method for the
current terminal — half-blocks when color is available (double vertical
resolution, works in any truecolor/256 terminal), ASCII when it isn't. It
returns the string plus which method ran and which inline-image protocol the
terminal advertises:

```js
import { renderImageAuto } from 'ansimax';

const { output, method, detectedProtocol } = renderImageAuto(pixels);
// method: 'halfblock' | 'ascii'
// detectedProtocol: 'kitty' | 'iterm' | 'sixel' | 'none'  (detection only)
```

**On protocols:** ansimax renders images through methods it generates itself
and that work everywhere — it never emits Sixel/Kitty/iTerm. Those remain
*detection only* (`detectImageProtocol`, from v1.6.4), surfaced via
`detectedProtocol` so a caller can plug in their own encoder if they want; the
default output is always portable. The roadmap (Phase 12) now states this
explicitly.

### Added — Cubic-bezier easing (Phase 6)

```js
import { cubicBezier } from 'ansimax';

const ease = cubicBezier(0.25, 0.1, 0.25, 1);       // CSS "ease"
const snap = cubicBezier(0.68, -0.55, 0.27, 1.55);  // anticipation + overshoot
```

`cubicBezier(x1, y1, x2, y2)` builds an easing from a cubic Bézier curve, just
like CSS. It solves the curve parameter for each time input via Newton–Raphson
with a bisection fallback; `y` may overshoot `[0,1]` for anticipation/overshoot
motion. Covers every curve the 31 named presets sit on.

### Added — Event counter (Phase 7)

```js
import { createCounter } from 'ansimax';

const c = createCounter();
onRequest(() => c.tick());
c.formatRate();   // "1.2K/s"  (EMA-smoothed events/sec)
c.total();        // lifetime count
c.average();      // lifetime events/sec
```

`createCounter({ alpha })` tracks a total and a smoothed events-per-second
rate (EMA), complementing `createThroughput` (which tracks a cumulative
amount). Available as `loader.counter`.

### Notes

- Image auto-render reuses the existing half-block renderer — no duplication
- `+50` tests. **Zero breaking changes.**

---

## [1.6.6] — Inline charts (Phase 10 begins) + stepped easings

Opens Phase 10 (terminal charts) with inline mini-charts, and adds stepped +
smoothstep easings to Phase 6. All additive — zero breaking changes.

### Added — Inline mini-charts (Phase 10)

A new `charts` module (also the `chart` namespace on the default export). Each
function returns a string — no stdout ownership — so you can drop them into
status bars, table cells, or log lines:

```js
import { sparkline, bar, histogram } from 'ansimax';

sparkline([1, 5, 2, 8, 3, 7, 9, 4]);        // '▁▅▂▇▃▆█▄'
bar(0.66, { width: 12 });                    // eighth-cell precision
histogram([
  { label: 'GET',  value: 1240 },
  { label: 'POST', value: 430 },
]);                                          // aligned, scaled bars
```

- `sparkline(values, { min, max, colorFn })` — one line of `▁▂▃▄▅▆▇█`;
  non-finite entries render as gaps, flat series sit at the lowest tick
- `bar(fraction, { width, emptyChar, colorFn })` — horizontal bar with
  eighth-cell (`▏▎▍▌▋▊▉`) sub-character precision; clamps to `[0,1]`
- `histogram(rows, { width, showValue, colorFn })` — labelled rows scaled to
  the max value, with aligned labels and optional value readouts
- All accept an optional `colorFn` so color stays opt-in and the module
  itself is dependency-free

### Added — Stepped + smoothstep easings (Phase 6)

```js
import { steps, stepStart, stepEnd, smoothStep, smootherStep } from 'ansimax';

steps(4);            // staircase easing, CSS steps(4, end)
steps(5, 'start');   // jump at the start of each step
smoothStep;          // 3t² − 2t³ Hermite S-curve
smootherStep;        // 6t⁵ − 15t⁴ + 10t³ (Perlin)
```

- `steps(n, position)` — discrete staircase easing (retro/mechanical motion),
  mirroring CSS `steps()`; `stepStart` / `stepEnd` are the single-jump presets
- `smoothStep` / `smootherStep` — the classic shader S-curves, joining the
  31-easing library

### Notes

- Charts are pure string builders — compose them anywhere, color them with
  your own `color`/`gradient`
- `+45` tests. **Zero breaking changes.**

---

## [1.6.5] — Unicode width detection + ETA smoothing + numeric table alignment

Advances Phase 8 (Unicode width detection), improves Phase 7 (rate formatters +
an EMA ETA mode), and refines Phase 4 (auto-aligned numeric columns). All
additive — zero breaking changes.

### Added — Public Unicode width detection (Phase 8)

Exposes the width machinery `charWidth`/`visibleLen` already use internally,
plus per-character classifiers (same tables, nothing duplicated):

```js
import { stringWidth, isFullWidth, isEmoji, isCombining } from 'ansimax';

stringWidth('中文');     // 4 (wide chars = 2 cells each, ANSI ignored)
isFullWidth('가');       // true  (CJK / Hangul / fullwidth)
isEmoji('😀');           // true
isCombining('\u200D');   // true  (ZWJ, combining marks, VS16)
```

### Added — Rate formatters (Phase 7)

- `formatPercent(fraction, decimals=0)` — `0.5` → `"50%"`; clamps to `[0,1]`
- `formatRate(perSecond, unit='bytes')` — `"1.5 MB/s"`, `"1.5K/s"`, or a
  custom unit like `"1.2K req/s"`

### Added — EMA smoothing for ETA (Phase 7)

`createETA` gains a `smoothing` option. The default `'window'` (simple rolling
average) is unchanged; the new `'ema'` mode uses an exponential moving average
of the instantaneous rate, which reacts faster to sustained speed changes
while still filtering jitter:

```js
createETA({ total: 1000, smoothing: 'ema', alpha: 0.3 });
```

`alpha` (default `0.3`, clamped to `(0,1]`) tunes responsiveness — higher
weights recent samples more.

### Added — Auto-aligned numeric table columns (Phase 4)

`ascii.table({ autoAlignNumbers: true })` right-aligns columns whose body
cells are all numeric, so figures line up by their units. Recognizes signed,
decimal, thousands-separated, currency, and percent values. Explicit
`align[c]` always wins; the header row is excluded from the check.

### Notes

- Width detection reuses the existing width tables — no duplication
- Default ETA behavior unchanged (opt into `'ema'`); table alignment is opt-in
- `+40` tests. **Zero breaking changes.**

---

## [1.6.4] — Image protocol detection + elapsed timer + colors refactor

Advances Phase 8 (capability detection) with inline-image protocol detection,
adds an elapsed-time timer to Phase 7, and splits the shared core out of the
colors module. No behavior changed — colors' public API is byte-for-byte
identical (verified against an export snapshot).

### Added — Image protocol detection (Phase 8)

Synchronous, env-var-based detection of which inline-image protocol the
terminal supports — the approach mature tools use (no stdout/stdin probing
that would hang in pipes or CI):

```js
import { detectImageProtocol, supportsInlineImages } from 'ansimax';

detectImageProtocol();     // 'kitty' | 'iterm' | 'sixel' | 'none'
supportsInlineImages();    // boolean
```

- `detectImageProtocol()` — best protocol in preference order (Kitty → iTerm → SIXEL → none)
- `supportsInlineImages()` — quick boolean
- `supportsKittyGraphics()`, `supportsITermImages()`, `supportsSixel()` — individual checks
- Detects Kitty (`KITTY_WINDOW_ID`, `TERM`), iTerm (`TERM_PROGRAM`, `ITERM_SESSION_ID`),
  SIXEL (`mlterm`, `foot`, `contour`, …), and Kitty-compatible terminals (Ghostty, WezTerm)

### Added — Elapsed-time timer (Phase 7)

```js
import { createTimer } from 'ansimax';

const t = createTimer();
t.start();
// ...work...
t.stop();
t.formatted();   // "1.5s"  (for 1.5s of work)
```

A stopwatch with `start`/`stop`/`reset`/`elapsed`/`formatted`/`isRunning`.
Timer-free (reads the clock on demand); stop/start pairs behave like
pause/resume, summing only the running spans. Available as `loader.timer`.

### Changed — colors shared core extracted (internal)

The former ~1,180-line `colors/index.ts` had its shared primitives —
suppression state, color-level resolution, numeric clamps, the fail-soft hex
parser, level-downgrade math, the adaptive escape cache, and `wrap()` — moved
into `colors/internal.ts`. The barrel re-exports `setNoColor`, `resetNoColor`,
`isNoColor`, `colorLevel`, and `clearColorCache` exactly as before. Purely
internal organization; nothing external changed.

### Notes

- colors API verified identical before/after via export snapshot diff (24 exports)
- `+40` tests. **Zero breaking changes.**

---

## [1.6.3] — Refactor: split animations + contrast/a11y + gradient scale

A cleanup release. The animations module — which had grown past 1,100 lines —
was split into focused files, and Phase 1/2 gained small, additive helpers.
**No behavior changed**: the public API is byte-for-byte identical (verified
against an export snapshot).

### Changed — animations split into focused modules (internal)

The former monolithic `animations/index.ts` (~1,114 lines) is now:

- `animations/internal.ts` — private helpers (guards, cursor ref-counting,
  crash handlers, math, safe writes, hooks)
- `animations/types.ts` — the public option interfaces
- `animations/effects.ts` — the effect implementations (typewriter, fade,
  slide, pulse, wave, glitch, reveal, shake, countUp)
- `animations/composition.ts` — sequence / parallel / chain / delay
- `animations/index.ts` — a thin barrel that re-exports the same public API

The `animate` namespace, `canAnimate`, `resetCursorRefCount`, and all option
types export exactly as before. This is purely internal organization —
nothing external needs to change.

### Added — WCAG contrast + accessibility (Phase 1)

```js
import { contrastRatio, readableTextColor, meetsContrast } from 'ansimax';

contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }); // 21 (max)
readableTextColor({ r: 255, g: 235, b: 59 });                    // black (on yellow)
meetsContrast(fg, bg, 4.5);                                       // WCAG AA?
```

- `relativeLuminance(rgb)` — WCAG relative luminance in `[0,1]`
- `contrastRatio(a, b)` — `1`–`21`, order-independent
- `readableTextColor(bg)` — black or white, whichever contrasts better
- `meetsContrast(a, b, threshold=4.5)` — WCAG AA/AAA check

### Added — Sampled gradient palette (Phase 2)

```js
import { gradientScale, presetStops } from 'ansimax';

gradientScale(['#ff0000', '#0000ff'], 3);        // ['#ff0000','#800080','#0000ff']
gradientScale(presetStops('viridis'), 5, 'oklab');
```

`gradientScale(colors, steps, space?)` samples a gradient into N discrete hex
colors — handy for chart series, category colors, or heatmap legends. The
endpoints match the input stops exactly; interpolation runs in the chosen
color space.

### Notes

- Animations API verified identical before/after via an export snapshot diff
- `+30` tests (contrast, gradientScale, animations API preservation)
- **Zero breaking changes.**

---

## [1.6.2] — Advanced algorithms: dithering, balanced wrap, statistics

Algorithmic quality refinements across Phase 3 (ASCII), Phase 4 (tables), and
the math toolkit. Everything is additive — zero breaking changes.

### Added — More dithering algorithms (Phase 3)

The image-to-ASCII dithering step was refactored into a generic
error-diffusion engine driven by kernels, adding three classic algorithms
next to Floyd–Steinberg:

```js
ascii.fromImage(pixels, { dither: 'atkinson' });  // higher contrast
ascii.fromImage(pixels, { dither: 'jjn' });       // smoothest gradients
ascii.fromImage(pixels, { dither: 'sierra' });    // balanced
```

- `floyd-steinberg` (classic), `atkinson` (6/8 diffusion → crisp, high
  contrast), `jjn` (Jarvis–Judice–Ninke, widest kernel → smoothest),
  `sierra` (a balance of the two)
- Exported `DITHER_ALGORITHMS` name list (also `ascii.ditherAlgorithms`)
- Each algorithm is just a different diffusion kernel over one shared,
  well-tested implementation

### Added — Balanced table wrap (Phase 4)

`ascii.table({ wrap: true, balancedWrap: true })` wraps cells with a
**minimum-raggedness** algorithm (simplified Knuth–Plass) instead of greedy
fill, so wrapped cells have even line lengths with no lonely last word — same
line count as greedy, never taller. Also exported standalone as
`balancedWrap(text, width)`. It minimizes the sum of squared trailing slack
via O(n²) dynamic programming, is ANSI-aware, and hard-splits over-long words.

### Added — Statistics + advanced interpolation (math toolkit)

Seven new pure functions:

- `median(values)`, `variance(values, sample?)`, `stddev(values, sample?)`
- `percentile(values, p)` — linear-interpolation method; `p=50` is the median
- `quantize(value, step)` — snap to the nearest grid multiple
- `catmullRom(p0, p1, p2, p3, t)` — smooth spline through waypoints
- `gaussian(x, center?, sigma?)` — bell-curve falloff, peaks at 1.0

### Notes

- The dithering refactor keeps Floyd–Steinberg's output identical; the other
  three kernels conserve error (Atkinson intentionally diffuses 6/8 for
  contrast)
- `+45` tests. **Zero breaking changes.**

---

## [1.6.1] — Phase 7 complete (progress groups) + gradient preset reuse

Closes Phase 7 with progress groups, and adds two Phase 2 conveniences for
reusing named gradient presets. Zero breaking changes.

### Added — Progress groups (Phase 7, completes the phase)

Several named progress bars rendered together under one title and theme,
redrawn without flicker (built on the v1.6.0 live region):

```js
import { createProgressGroup, createThroughput } from 'ansimax';

const group = createProgressGroup({ title: 'Deploying' });
group.add('api', 'API server').add('web', 'Web bundle');

group.update('api', 0.4, '12 MB/s');   // value + optional suffix
group.complete('web');                  // → 100%
group.render();                         // only changed lines redraw
if (group.isComplete()) group.done();
```

- `add(id, label, { value, suffix })` — chainable; re-adding an id updates it
- `update(id, value, suffix?)` — clamps value to `[0,1]`; unknown id is a no-op
- `complete(id)`, `isComplete()`, `render()`, `done()`
- Optional `theme(line, item)` to colorize each row; custom `fillChar` /
  `emptyChar` / `width`
- Available standalone and as `loader.group(...)`
- **Phase 7 is now fully complete.**

### Added — Gradient preset reuse (Phase 2)

- **`presetStops(name)`** — return a named preset's hex stops as a fresh
  array to pass to `gradient()`, edit, or reuse anywhere; `undefined` for an
  unknown name
- **`hasPreset(name)`** — check whether a preset name resolves
- **`gradientRect({ preset })`** — fill a rectangle from a named preset
  instead of passing `colors` (explicit `colors` wins; unknown preset falls
  back to the default gradient)

```js
import { presetStops, gradient, gradientRect } from 'ansimax';

const stops = presetStops('viridis');
gradient('text', stops, { mirror: true });
gradientRect({ width: 40, height: 10, preset: 'plasma' });
```

### Notes

- `presetStops` is a distinct API from the existing `gradientStops(start,
  end, count)` helper (which interpolates N stops between two colors) — named
  to avoid the collision
- `+45` tests. **Zero breaking changes.**

---

## [1.6.0] — Phase 7 progress meters + more gradient presets

Advances Phase 7 (progress ecosystem) with three composable measurement
tools, and expands Phase 2 with eight new curated gradient presets. A minor
bump — new API surface, zero breaking changes.

### Added — ETA estimator (Phase 7)

A rolling-average time-remaining estimator:

```js
import { createETA } from 'ansimax';

const eta = createETA({ total: 1000 });
// on each tick:
eta.update(downloadedSoFar);
process.stdout.write(`\rETA: ${eta.eta()} (${(eta.progress() * 100).toFixed(0)}%)`);
```

- Averages the rate over the last `window` samples (robust to spikes)
- `remainingMs()`, `eta()` (human string), `rate()`, `progress()`, `reset()`
- Reports `Infinity` / `"—"` until it has enough samples; reaches 0 at
  completion; never divides by zero

### Added — Throughput meter (Phase 7)

Auto-scaling rate display for bytes or operations:

```js
import { createThroughput } from 'ansimax';

const tp = createThroughput({ unit: 'bytes' });
tp.update(totalBytesReceived);   // on each chunk
console.log(tp.format());        // e.g. "1.5 MB/s"

const ops = createThroughput({ unit: 'ops', opsLabel: 'req' });
// ops.format() → "2.0K req/s"
```

### Added — Live region diff renderer (Phase 7)

A flicker-free multi-line region that redraws **only the lines that
changed**, instead of clearing and rewriting the whole block each frame:

```js
import { createLiveRegion } from 'ansimax';

const region = createLiveRegion();
region.render(['task A: 10%', 'task B: 0%']);
region.render(['task A: 100%', 'task B: 0%']); // only line A is rewritten
region.done();
```

### Added — Formatting helpers

`formatBytes` (1024-based, `"1.5 KB"`), `formatCount` (SI, `"1.5K"`), and
`formatDuration` (`"1m 5s"`) — exported standalone and used by the meters.

### Added — 8 new gradient presets (Phase 2)

`viridis`, `plasma`, `pastel`, `cyberpunk`, `mono`, `mint`, `dusk`, and
`cotton` join the built-in preset palette (now 16 total), usable via
`presets.viridis(text)` or `gradient(text, [...])`.

### Notes

- The meters are timer-free and pure: they compute strings and expose small
  control surfaces; the caller drives them (easy to test, easy to embed)
- All new API is exported both standalone and on the `loader` namespace
  (`loader.eta`, `loader.throughput`, `loader.liveRegion`)
- `+35` tests. **Zero breaking changes.**

---

## [1.5.2] — Documentation audit: every example verified copy-paste-runnable

A quality release focused entirely on documentation correctness. Every code
example in the README and the docs was **executed against the real compiled
package** (or type-checked, for the TypeScript examples) and fixed until it
runs clean. No library code changed.

### Fixed — README examples (ESM)

Audited all 52 code blocks by running each one against the built package:

- Added a missing `ascii` import in the centered-box example
- Added a missing `sleep` import in the `animateGradient` example
- Made several illustrative snippets fully self-contained (tween/spring,
  `frames.play`, `ascii.table`, `panels.flex`/`grid`/`wrap`, `fromImage`) so
  they run as-is instead of referencing undefined placeholders
- Corrected a `figletText(...)` call that needed a parsed font to use
  `ascii.figlet(text, { font })` instead

The three examples that legitimately need an external resource (`sharp` for
image decoding, `.flf` font files from figlet.org) are clearly documented as
such.

### Fixed — docs/examples-{mjs,cjs,ts}.md

Ran every block in all three files against the real package:

- **mjs / cjs**: replaced a non-existent `canvas.drawLine` with a pixel-set
  loop (the canvas API is `set`/`drawRect`/`drawCircle`/`drawSprite`)
- **ts**: fixed 8 real type errors —
  - `TreeNode` → `TreeData` for plain-data tree literals
  - `trees.tree(data, opts)` → `trees.render(data, opts)` (2-arg form)
  - invalid `TreeStyle` value `'unicode'` → `'rounded'`
  - `animateGradient` `interval` option removed (use `duration`/`fps`)
  - `frames.play` `loop: true|false` → `repeat: 0|1`
  - controller `.promise` → `.done` (both `animateGradient` and `frames.play`)

All three files: **33/33 blocks pass**.

### Changed — docs/showcase.md rewritten as one enterprise app

The showcase is no longer a tour of isolated snippets. It's now a single
cohesive program — **"Stardust Deploy"**, a fictional release pipeline — that
combines every module in one realistic flow: gradient/figlet banner, JSON
config, spinner health checks, a `loader.tasks` build pipeline, `tween` +
`spring` + `stagger` rollout animations, an `ascii.table` dashboard, a
`trees` artifact view, `markdown` release notes, a `components.timeline`, and
a `createCanvas` + `frames.morph` finale. Verified end-to-end against the
built package.

### Changed — docs index

`docs/README.md` now lists all modules through v1.5.1 (added `logger` and the
`tween` engine) and drops the stale "not yet covered" section — every module
is now covered in the example files and the showcase.

### Notes

- **No library code changed** — this release only touches documentation
- Method: each example was extracted and executed (ESM/CJS) or type-checked
  (TS) against the compiled `dist/`, then fixed until green

---

## [1.5.1] — Tween/spring quality-of-life: repeat, yoyo, callbacks, stagger

Refinements to the Phase 6 animation engine. Also declares the AXSS/AXB
styling pipeline as a designed (but not-yet-implemented) roadmap phase. Zero
breaking changes.

### Added — `repeat` and `yoyo` for tweens

```js
// Pulse three times
await tween({ from: 0, to: 1, duration: 200, repeat: 2, onUpdate: draw });

// Bounce back and forth forever (until aborted)
await tween({ from: 0, to: 10, duration: 300, repeat: Infinity, yoyo: true, onUpdate: draw, signal });
```

- `repeat` — extra passes after the first (`0` = once, `Infinity` = loop)
- `yoyo` — alternate direction each pass (`from→to`, then `to→from`, …)
- Negative `repeat` is treated as a single pass; an infinite repeat stops
  cleanly on abort

### Added — `onStart` / `onComplete` callbacks

Both `tween()` and `spring()` now accept lifecycle callbacks:

```js
await tween({
  from: 0, to: 100, duration: 500,
  onStart: () => showSpinner(),
  onUpdate: draw,
  onComplete: () => hideSpinner(),
});
```

- `onStart` fires once before the first frame (after any `delay`)
- `onComplete` fires once after full completion — **not** called on abort
- `reducedMotion` still fires both (start → single settle → complete)

### Added — `stagger()` for cascading list animations

```js
// Fade in rows, each 80ms after the previous
await stagger(rows.map((row) => (s) =>
  tween({ from: 0, to: 1, duration: 200, onUpdate: (v) => row.setOpacity(v), signal: s })
), 80);
```

- Runs steps concurrently but offsets each by `gap × index`
- Resolves when the last (most-delayed) step finishes; abort-aware

### Added — Roadmap: AXSS / AXB styling pipeline (Phase 15, designed)

Documented the frozen design for a terminal stylesheet language (**AXSS**)
that compiles to a portable binary format (**AXB**) for a future
`ansimax-native` engine. Implementation is intentionally deferred until the
native engine exists. See the roadmap in the README for the full design.

### Improved — Tests

`+22` tests covering repeat/yoyo passes, callback ordering + abort behavior
(tween and spring), and stagger offsets/edge cases.

### Notes

- **Zero breaking changes** — all new options are optional and default to
  prior behavior (`repeat: 0`, no callbacks)
- `stagger` is exported both as a named export and on the `tween` namespace

---

## [1.5.0] — Phase 6 closure: tween engine, spring physics, composition DSL

Closes the remaining Phase 6 animation-engine items. A **minor** bump
because it adds substantial new surface area (a whole `tween` module). Zero
breaking changes.

### Added — Tween engine

Interpolate any numeric shape over time with easing:

```js
import { tween } from 'ansimax';

// A number
await tween({
  from: 0, to: 100, duration: 1000, easing: 'easeOutCubic',
  onUpdate: (v) => process.stdout.write(`\r${v.toFixed(0)}%`),
});

// A point (array)
await tween({ from: [0, 0], to: [80, 24], duration: 500, onUpdate: ([x, y]) => moveCursor(x, y) });

// An object
await tween({ from: { x: 0, opacity: 0 }, to: { x: 10, opacity: 1 }, onUpdate: draw });
```

- Interpolates numbers, flat numeric arrays, and flat numeric records via
  the exported `interpolate(from, to, t)` helper
- Uses the full 31-easing library (`easeOutCubic`, `easeInOutElastic`, …) or
  a custom `(t) => number` function
- `AbortSignal`-aware (resolves immediately when aborted) and
  `reducedMotion`-aware (jumps straight to the end)
- Emits the `from` value on the first frame and lands exactly on `to`

### Added — Spring physics

A react-spring-style damped harmonic oscillator:

```js
import { spring } from 'ansimax';

await spring({
  from: 0, to: 100,
  config: { stiffness: 210, damping: 20 },
  onUpdate: (value, velocity) => drawBar(value),
});
```

- `stiffness` / `damping` / `mass` / `restThreshold` config
- Fixed-timestep integration (stable regardless of frame rate)
- Snaps exactly to the target on settle; a `maxDuration` safety cap
  force-settles a mis-tuned (under-damped) spring

### Added — Composition DSL

Compose animations with `sequence`, `parallel`, and `delay`:

```js
import { sequence, parallel, delay, tweenStep, springStep } from 'ansimax';

await sequence([
  tweenStep({ from: 0, to: 100, duration: 300, onUpdate: draw }),
  delay(200),
  parallel([
    springStep({ from: 0, to: 50, onUpdate: drawA }),
    tweenStep({ from: 1, to: 0, duration: 300, onUpdate: drawB }),
  ]),
]);
```

- `sequence(steps, signal?)` — run steps one after another, stopping early
  on abort
- `parallel(steps, signal?)` — run concurrently, resolve when all settle
  (Promise.all semantics)
- `delay(ms)` — a cancellable wait step
- `tweenStep` / `springStep` — wrap a tween/spring as a composable step; the
  composer's signal threads through

### Notes

- All three tools reuse ansimax's existing easing library, `sleep`
  (AbortSignal-aware), and math helpers — no new dependencies
- The 31-easing library itself shipped in v1.3.5; this release exposes it
  through the tween engine and marks the roadmap item complete
- **Zero breaking changes** — everything is additive
- **Phase 6 is now fully closed**

### Improved — Tests

`+40` tests covering interpolation (all shapes + mismatch), tween
(lifecycle, easing, abort, reducedMotion), spring (settle, velocity, abort,
force-settle), and the composition DSL (order, abort, concurrency, step
wrappers), plus namespace + barrel re-exports.

---

## [1.4.13] — Phase 2 & 3 improvements: mirror gradients, HSL interpolation, ramp registry

Additive improvements to the gradient engine (Phase 2) and the ASCII engine
(Phase 3). Zero breaking changes.

### Added — Mirror gradients (Phase 2)

A `mirror` option that reflects the palette so the gradient runs out and
back (`A → B → C → B → A`), giving a symmetric effect with the first color
at both ends:

```js
gradient('symmetric text', ['#ff0000', '#00ff00', '#0000ff'], { mirror: true });
gradientRect({ colors: ['#ff0000', '#0000ff'], mirror: true, style: 'radial' });
```

- Works on `gradient()`, `createGradient()`, and `gradientRect()` (every
  style, including radial/conic)
- Implemented by reflecting the stop list before the pipeline, so it
  composes with `easing` and `phase` unchanged
- New exported helper `mirrorStops(stops)` — `[A,B,C]` → `[A,B,C,B,A]`
  (the peak color is not duplicated)

### Added — Gradient interpolation space (Phase 2)

An `interpolation` option choosing the color space used between stops:

```js
gradient('vivid', ['#ff0000', '#0000ff'], { interpolation: 'hsl' });
```

- `'rgb'` (default) — linear RGB, fast
- `'hsl'` — interpolates hue, giving more vivid transitions (a red→blue
  blend travels through magenta rather than a muddy gray midpoint)
- `'oklab'` — perceptually uniform, the smoothest option
- Honored per-call and as a `createGradient` default (with per-call override)

### Added — ASCII ramp registry + new presets (Phase 3)

A named ramp registry mirroring the font and markdown-theme registries:

```js
import { registerAsciiRamp, ascii } from 'ansimax';

registerAsciiRamp('retro', ' .oO0');
ascii.fromImage(pixels, { ramp: 'retro' });
```

- `registerAsciiRamp`, `unregisterAsciiRamp`, `listAsciiRamps`,
  `hasAsciiRamp`, `clearAsciiRamps` (plus `ascii.registerRamp` etc. on the
  namespace)
- Registered ramps take precedence over built-ins; literal custom ramp
  strings still work unchanged
- Validation: a `TypeError` for an empty name or a ramp under 2 characters
- **3 new preset ramps**: `minimal` (` .oO@`), `thermal`, `hearts`

### Improved — Tests

`+27` tests: `mirrorStops`, gradient mirror + interpolation (rgb/hsl/oklab),
`gradientRect` mirror across styles, and the ramp registry (registration,
normalization, validation, namespace, use in `fromImage`).

### Notes

- **Zero breaking changes** — everything is additive and defaults preserve
  prior behavior (`mirror` off, `interpolation: 'rgb'`)
- Brightness/contrast controls for `fromImage` already shipped in v1.2.6

---

## [1.4.12] — Logging integration + Phase 4/2 improvements

Closes the last Phase 4 roadmap item (logging) and adds two smaller
improvements to the markdown (Phase 4) and ascii (Phase 2) modules. Zero
breaking changes.

### Added — Logging integration

A dependency-free structured logger whose output matches the rest of your
CLI's styling, plus drop-in shims for `console`, `pino`, and `winston`.

```js
import { createLogger } from 'ansimax';

const log = createLogger({ level: 'debug', name: 'api' });
log.info('server started', { port: 3000 });
log.error(new Error('boom'));

const reqLog = log.child({ reqId: 'abc123' });
reqLog.debug('handling request');
```

- **7 levels** — `silent` < `fatal` < `error` < `warn` < `info` < `debug`
  < `trace`, gated by weight; `warn`+ go to stderr, the rest to stdout
- **Structured fields** — a trailing plain object becomes `key=value`
  metadata (an `Error` or array stays a positional arg, not fields)
- **Child loggers** — `log.child({ reqId })` inherits level, name and
  bound fields and adds its own
- **Pluggable transports** — `prettyTransport` (colored, human-readable)
  and `jsonTransport` (one pino-shaped JSON object per line); a throwing
  transport can never break logging
- **Runtime control** — `setLevel`, `getLevel`, `isLevelEnabled`

**Drop-in shims:**
- `asConsole(logger)` — a `console`-compatible object (`console.log` →
  `info`, etc.) so existing call sites gain colored, level-aware output
- `pinoShim(logger)` — pino's `(mergingObject, message)` calling convention
- `winstonTransport(logger)` — accepts winston `{ level, message, ...meta }`
  log objects, mapping winston levels (`verbose`→`debug`, `silly`→`trace`, …)

API: `createLogger`, `prettyTransport`, `jsonTransport`, `asConsole`,
`pinoShim`, `winstonTransport`, plus the `logger` namespace
(`logger.create`, …) and types `Logger`, `LogLevel`, `LogRecord`,
`Transport`, `LoggerOptions`.

### Added — Markdown highlight `==text==` (Phase 4)

GFM/Obsidian-style highlight marks are now rendered as dark text on a
colored background (the theme's `tableHeader` color):

```js
markdown.render('This is ==important==.');
```

Runs before bold/italic, so `==**strong**==` still emphasizes the inner
text. A lone `=` is left untouched.

### Added — `ascii.table` caption (Phase 2)

An optional caption printed below the table, dimmed and centered to the
table width:

```js
ascii.table(rows, { caption: 'Table 1: Q3 results' });
```

### Improved — Tests

`+40` tests: logger (levels, fields, children, transports, the three
shims, barrel), markdown highlight, and table caption.

### Notes

- **Zero breaking changes** — everything is additive
- The logger reuses ansimax's color + stream primitives, so its output
  honors the global no-color / color detection
- **Phase 4 is fully closed**; Phase 2 gains a table caption

### Roadmap

- ✅ v1.4.12 — Logging integration + markdown highlight + table caption — **done**
- ✅ **Phase 4 complete** (logging was the final item)

---

## [1.4.11] — Phase 4 closure: theme registry, footnotes, HTML blocks

Closes the two remaining Phase 4 roadmap items. Zero breaking changes.

### Added — Custom markdown theme registry

Register your own palette and pass its name as `theme`:

```js
import { registerMarkdownTheme, markdown } from 'ansimax';

registerMarkdownTheme('solarized', {
  h1: ['#b58900', '#cb4b16'],
  h2: '#cb4b16', h3: '#d33682', h4: '#6c71c4',
  h5: '#268bd2', h6: '#2aa198',
  code: '#b58900', codeBlockBorder: '#586e75',
  link: '#268bd2', blockquote: '#586e75',
  hr: '#586e75', tableHeader: '#cb4b16',
});

console.log(markdown.render('# Hello', { theme: 'solarized' }));
```

- **Validated at registration** — a `TypeError` naming the offending key is
  thrown for a non-hex color or an `h1` gradient with fewer than 2 stops,
  so a broken theme fails at setup instead of rendering wrong colors
- **Names are normalized** (trim + lowercase), so `'MyTheme'` and
  `'  mytheme '` are the same theme
- **Built-ins are protected** — overriding `dark`/`light` requires
  `{ force: true }`
- **Unknown names fall back to `dark`** rather than throwing: a typo in a
  theme name should never break rendering
- `MarkdownTheme` widened from `'dark' | 'light'` to accept registered
  names while keeping autocomplete for the built-ins

API: `registerMarkdownTheme`, `unregisterMarkdownTheme`, `listMarkdownThemes`,
`hasMarkdownTheme`, `clearMarkdownThemes` (plus `markdown.registerTheme` etc.
on the namespace) and the `MarkdownPalette` type.

### Added — Footnotes (`[^label]`)

```js
markdown.render(`
Newton stood on shoulders[^giants], as did others[^giants].

[^giants]: Letter to Robert Hooke, 1675.
`);
```

- **Numbered by first reference, not by definition order** (GFM behavior).
  A document defining `[^z]` before `[^a]` but citing `[^a]` first still
  prints `a` as `[1]` — the inline parser appends to a shared `order` array
  the first time it meets each label, and reuses that index afterwards
- **Repeated references reuse the same number**
- **A footnote section** is appended after a rule, listing only the
  footnotes actually cited (an uncited definition is dropped, as in GFM)
- **Undefined references stay literal** — `[^nope]` renders as text
- Definitions are stripped from the body before block parsing

**Parser fix**: `[^1]: Note` used to be captured by the reference-link
definition pattern whenever the note text was a single word (yielding a
bogus link ref). `LINK_REF_DEF_RE` now excludes `^`-prefixed labels, and
footnote definitions are collected in an earlier pass, so the two forms are
independent.

API: `collectFootnotes` and the `FootnoteState` type.

### Added — HTML blocks (`htmlMode`)

Raw HTML blocks (CommonMark §4.6) are now recognized as their own block
type instead of leaking into paragraphs:

```js
markdown.render('<div>hello</div>');                    // → hello
markdown.render('<div>x</div>', { htmlMode: 'raw' });   // → <div>x</div> (dim)
markdown.render('<div>x</div>', { htmlMode: 'hide' });  // → (nothing)
```

- `'strip'` (default) — removes comments and tags, keeps the readable text,
  which is the only sensible default for a terminal
- `'raw'` — prints the markup verbatim, dimmed
- `'hide'` — drops the block
- Detection covers tags, closing tags, comments, declarations and
  processing instructions at line start; inline `5 < 6` and `<div>` inside a
  fenced code block are correctly left alone

**Autolink disambiguation**: the start condition requires a tag name to be
followed by whitespace, `>` or `/`. Without that lookahead `<https://…>` on
its own line matches `<tag` and an autolink from v1.4.6 would silently
become an HTML block. `<div>`, `<br/>` and `<p class="x">` still qualify;
`<https://example.com>` does not.

**Paragraph interruption**: per CommonMark, a *block-level* tag (type 6 —
`div`, `p`, `table`, `details`, …) interrupts an open paragraph, while an
inline or unknown tag (type 7 — `<span>`, `<b>`, `<custom-el>`) does not.
Both cases are covered, so `text\n<div>x</div>` splits into a paragraph plus
an HTML block, but `text\n<span>x</span>` stays a single paragraph.

### Improved — Internal cleanup

- `syntax.ts` no longer imports `THEMES` just to `void` it (dead code left
  over from v1.4.5)
- Theme lookup moved from direct `THEMES[name]` indexing to `resolveTheme()`
  in both the renderer and the inline parser, so registered themes work
  everywhere the built-ins do

### Improved — Tests

`+38` tests: theme registry (registration, normalization, protection,
validation errors, fallback), footnotes (collection, first-reference
numbering, reuse, section, undefined refs, link-ref coexistence), HTML
blocks (all three modes, comments, multi-line, inline `<`, fenced code),
and barrel re-exports.

### Notes

- **Zero breaking changes** — `MarkdownTheme` was widened, not narrowed;
  `htmlMode` defaults to the closest thing to the old behavior
- **Phase 4 is now fully closed**

### Roadmap

- ✅ v1.4.11 — Custom theme registry + footnotes + HTML blocks — **done**
- ✅ **Phase 4 complete** — markdown rendering, CommonMark coverage,
  syntax highlighting, theming

---

## [1.4.10] — ascii module split + table minColWidth

Splits the 1575-line `ascii/index.ts` into focused modules and adds a
minimum-column-width control to `ascii.table`. Zero breaking changes.

### Improved — `ascii/` module split (1575 → 9 files)

Following the pattern of markdown (v1.4.1) and panels (v1.4.5), the
monolithic `src/ascii/index.ts` is split into focused modules:

```
src/ascii/
├── types.ts    (231 lines)  ← public types (Glyph, FontMap, all Options)
├── fonts.ts    (388 lines)  ← BLOCK/SMALL fonts, LRU cache, renderFont, registry
├── render.ts   (127 lines)  ← big/small/figlet + banner pipeline (stages)
├── shapes.ts   (209 lines)  ← box/divider/logo/measure
├── image.ts    (368 lines)  ← fromImage + luminance/sobel/dither/resize
├── figlet.ts   (179 lines)  ← parseFiglet + figletText (.flf support)
├── stream.ts   (42 lines)   ← streaming async-iterator render
├── table.ts    (276 lines)  ← auto-layout tables
└── index.ts    (98 lines)   ← barrel + `ascii` namespace
```

**Zero API changes** — the barrel re-exports everything that was public
before, and the `ascii` namespace is identical. Internal symbols
(`renderFont`, `BLOCK`, `SMALL`, `FONTS`, `ensureString`, `RenderOptions`)
are now shared across modules via explicit exports rather than closure
scope. The dependency graph is strictly layered and acyclic:
`types ← fonts ← render ← {shapes, stream}`, with `image`/`figlet`/`table`
depending only on `types`.

### Added — `ascii.table` minimum column width (`minColWidth`)

The water-filling shrink now respects a per-column floor, so narrow-but-
important columns (ids, flags) stay legible under a tight `maxWidth`:

```js
ascii.table(rows, { maxWidth: 30, minColWidth: 4 });
// No column is shrunk below 4 visible chars
```

The content budget is floored at `cols × minColWidth`, so columns stop
shrinking at the floor rather than collapsing to a single character.

**Invariant update**: v1.4.9 documented the water-fill break guard as
unreachable because `contentBudget >= cols`. With `minColWidth` the floor
becomes `cols × minColWidth`, so the guard's `istanbul ignore` comment was
updated to reflect the new (still unreachable) invariant:
`contentBudget >= cols × minColWidth`.

### Notes

- **Zero breaking changes** — split is pure rearrangement; `minColWidth`
  is opt-in (default `1`)
- New tests: `minColWidth` behavior + ascii module-split verification
  (direct submodule imports, namespace↔submodule identity, main barrel intact)

### Roadmap

- ✅ v1.4.10 — ascii module split + table minColWidth — **done**
- ⏳ CommonMark strict mode (footnotes, HTML blocks) — pending
- ⏳ Custom markdown theme registry — pending

---

## [1.4.9] — Table cell wrapping + coverage hardening

A focused release: extends `ascii.table` with multi-line cell wrapping and
closes the remaining coverage gaps from v1.4.8. Zero breaking changes.

### Added — `ascii.table` cell wrapping (`wrap: true`)

Long cells can now word-wrap to multiple lines instead of being truncated
with an ellipsis:

```js
import { ascii } from 'ansimax';

console.log(ascii.table([
  ['id', 'description'],
  ['1', 'a fairly long description that wraps neatly across several lines'],
], { maxWidth: 40, wrap: true }));
```

Behavior:
- **Column sizing runs first** (the v1.4.8 water-filling algorithm), then
  overflowing cells wrap *within* the resulting column widths
- **Rows grow taller** to fit their tallest wrapped cell; shorter cells in
  the same row are padded with blank lines and stay aligned
- **Long unbreakable words** (longer than the column) are chunked so every
  visual line still fits the column width — via the ANSI-aware `wrapAnsi`
- **ANSI-safe** — color codes are preserved across wrap boundaries
- `wrap: false` (the default) keeps the v1.4.8 ellipsis-truncation behavior

Implemented by making `renderRow` return a multi-line block: each cell is
wrapped to its column width, the row height becomes the max cell height,
and lines are assembled top-to-bottom with per-column alignment applied to
each visual line.

### Improved — Coverage hardening

Closed the remaining branch-coverage gaps flagged after v1.4.8, applying
the project's standard discipline (test the reachable, `istanbul ignore`
the provably-unreachable):

**New tests** (reachable branches):
- `table` center alignment, non-array rows, null/undefined cells, empty
  data (`cols === 0`)
- `box` padding fallback for non-numeric input
- `fromImage` default width (80) and `invert` ramp mapping
- `figletText` all-blank trim fallback + characters absent from the font

**`istanbul ignore` with documented invariants** (unreachable branches):
- `table` water-fill break — `contentBudget >= cols` by construction, so
  the loop always exits before the "can't shrink below 1" guard fires
- `_sobelEdges` empty-grid width — callers always pass a resized non-empty grid
- `figletText` `codePointAt(0) ?? 32` — `for…of` always yields valid chars
- `figletText` glyph-row `?? ''` — well-formed glyphs always have `font.height` rows

### Notes

- **Zero breaking changes** — `wrap` is opt-in; default table behavior is
  identical to v1.4.8
- Cell wrapping reuses the existing `wrapAnsi` helper (no new wrapping logic)
- Every unreachable branch is documented with the invariant that makes it so

### Roadmap

- ✅ v1.4.9 — Table cell wrapping + coverage hardening — **done**
- ⏳ CommonMark strict mode (footnotes, HTML blocks) — pending
- ⏳ Custom markdown theme registry — pending

---

## [1.4.8] — Grids, tables, wrapping + scroll regions

Four additive features spanning layouts, ascii, and Phase 5 (cursor &
screen control). Zero breaking changes.

### Added — `cursor.scrollRegion` + `cursor.batch` (Phase 5)

Two additions to the cursor toolkit:

**`cursor.scrollRegion(top?, bottom?)`** — set the vertical scroll region
(DECSTBM). Rows outside `[top, bottom]` stay fixed while text inside
scrolls — perfect for a pinned header/footer with a scrolling body:

```js
import { cursor, screen } from 'ansimax';

process.stdout.write(cursor.scrollRegion(2, 23)); // rows 2..23 scroll
// ... write log lines that scroll within the region ...
process.stdout.write(cursor.scrollRegion());      // reset to full screen
```

Inverted regions are swapped automatically so the emitted sequence is
always valid; values are clamped to positive.

**`cursor.batch(...parts)`** — concatenate several sequences into one
string for a single atomic `write`, reducing flicker:

```js
process.stdout.write(cursor.batch(
  cursor.to(1, 1),
  screen.clearDown(),
  'Header',
));
```

### Added — `grid` per-cell alignment (`cellAlign`)

Grid blocks can now be aligned individually, overriding the grid-wide
`alignX`:

```js
panels.grid([a, b, c], {
  columns: 3,
  cellWidth: 12,
  cellAlign: ['start', 'center', 'end'], // left, center, right
});
```

`cellAlign[i]` applies to block `i`; missing entries fall back to `alignX`.
Implemented by pre-padding each block's lines to its cell width before the
`vsplit` merge, so it composes cleanly with vertical alignment and spans.

### Added — `ascii.table` (auto-layout tables)

Render 2D data as a box-drawing table with automatic column sizing:

```js
import { ascii } from 'ansimax';

console.log(ascii.table([
  ['Name', 'Role', 'Commits'],
  ['Ada', 'Author', '1200'],
  ['Linus', 'Maintainer', '45000'],
], { align: ['left', 'left', 'right'] }));
```

Features:
- **6 border styles** — `single`, `double`, `rounded`, `heavy`, `ascii`,
  `none` (space-separated) — with proper T-junctions and crosses
- **Automatic column sizing** — each column is sized to its widest cell
- **Header separator** — the first row is treated as a header by default
- **Per-column alignment** — `align: ['left', 'right', 'center']`
- **ANSI-aware** — colored cells are measured by visible width so
  alignment stays correct
- **Width budget** (`maxWidth`) — when the natural table overflows, columns
  are shrunk **widest-first** (water-filling) and text truncated with `…`

The water-filling shrink is the algorithmic heart: instead of scaling all
columns proportionally (which over-shrinks narrow columns like ids/flags),
it repeatedly trims the single widest column by one until the table fits.
Short columns stay readable; only genuinely wide columns absorb the loss.

Exposed as `ascii.table` and as the top-level `asciiTable` export. Types:
`TableOptions`, `TableAlign`, `TableBorderStyle` (aliased to
`AsciiTableOptions` etc. at the top level to avoid clashing with the
existing `components.table`).

### Added — `panels.wrap` (wrapping block flow)

Flow blocks left-to-right, wrapping to a new row when they'd overflow —
like `flex-wrap: wrap`:

```js
const cards = items.map((it) => ascii.box(it, { borderStyle: 'rounded' }));

console.log(panels.wrap(cards, { maxWidth: 60, gapX: 2, gapY: 1 }));
```

Uses greedy first-fit bin-packing (O(n)): each block joins the current row
if it fits (accounting for the gap), else starts a new row. A block wider
than `maxWidth` gets its own row (it can't be split). Rows are merged with
`vsplit` and stacked with `hsplit`, inheriting their alignment + ANSI
handling. The internal `_packRows` is exported for testing.

### Improved — Tests

- `+9` cursor tests (scrollRegion top/bottom/reset/swap/clamp, batch)
- `+4` grid cellAlign tests (per-cell, fallback, defensive, center)
- `+8` wrap tests (fit, overflow, gapY, `_packRows` first-fit + oversized)
- `+12` ascii.table tests (borders, header, styles, none, align, ragged,
  coercion, maxWidth truncation, ANSI width, padding)
- `+3` barrel re-export tests

Total: **+36 tests**.

### Notes

- **Zero breaking changes** — all new exports
- `wrap` reuses `vsplit`/`hsplit`; `grid cellAlign` reuses `_padLinesAligned`
- Both the table water-filling and wrap bin-packing are validated against
  their invariants (short-column preservation; per-row width ≤ maxWidth)
- New modules: `src/ascii/table.ts` (221 lines), `src/panels/wrap.ts` (108 lines)

### Roadmap

- ✅ v1.4.8 — Grid per-cell align, ascii tables, wrapping layout, scroll regions — **done**
- ⏳ CommonMark strict mode (footnotes, HTML blocks) — pending
- ⏳ Custom markdown theme registry — pending

---

## [1.4.7] — Reference links + flexbox layout

Two roadmap items land together, both building on v1.4.6 foundations
(link placeholders + the `distribute` helper). Zero breaking changes.

### Added — Markdown reference-style links

Full CommonMark reference-link support:

```js
import { markdown } from 'ansimax';

markdown.render(`
See [the docs][docs] and [Google][].

You can also use a [shortcut].

[docs]: https://docs.example.com "Documentation"
[Google]: https://google.com
[shortcut]: https://example.com
`);
```

Three reference forms are supported:
- **Full** — `[text][ref]`
- **Collapsed** — `[text][]` (uses `text` as the label)
- **Shortcut** — `[ref]` (label doubles as the display text)

Details:
- **Definitions** (`[label]: url "title"`) are collected in a pre-pass and
  stripped from the output — they never render as text
- **Case-insensitive** — labels are normalized (lowercase + whitespace
  collapse) per CommonMark §4.7, so `[Docs][REF]` matches `[ref]:`
- **First definition wins** on duplicate labels
- **Forward references** work — a link may reference a definition that
  appears later in the document
- **Inline links take priority** — `[text](url)` is resolved before
  reference forms, and unresolved references stay as literal text

New exports: `collectLinkRefs`, `normalizeRefLabel`, and the `LinkRef` type.

### Added — `panels.flex` (flexbox-style layout)

Horizontal layout with CSS `justify-content` semantics, powered by the
`distribute()` helper from v1.4.6 (integer gap distribution with no
rounding drift):

```js
import { panels, ascii } from 'ansimax';

const a = ascii.box('A');
const b = ascii.box('B');
const c = ascii.box('C');

// Spread three boxes across 60 columns
console.log(panels.flex([a, b, c], { width: 60, justify: 'between' }));
```

**Justify strategies** (`justify`):
- `start` (default) — blocks left, free space trails right
- `end` — blocks pushed right
- `center` — balanced leading/trailing space
- `between` — equal gaps between items, none at the edges
- `around` — half-size gaps at the edges, full gaps between
- `evenly` — equal gaps everywhere including the edges

**Flex-grow** (`grow: number[]`) — distribute leftover width to blocks in
proportion to their weights (largest-remainder method for exact integer
allocation):

```js
// Block A grows 3× as much as B to fill the row
panels.flex([a, b], { width: 40, grow: [3, 1] });
```

Also supports `gap` (minimum inter-block spacing) and `align` (vertical
alignment of shorter blocks). **Every justify strategy is space-conserving**
— the output width always equals `width` exactly (property-tested across
900 input combinations).

### Improved — Tests

- `+6` `collectLinkRefs` tests (definitions, titles, cleaning, normalization, first-wins, empty)
- `+2` `normalizeRefLabel` tests
- `+6` reference-link rendering tests (full, shortcut, collapsed, unresolved, case-insensitive, inline-priority)
- `+13` `flex` tests (all justify strategies, grow, gap, vertical align, width-conservation, single block)
- `+3` barrel re-export tests

Total: **+30 tests**.

### Notes

- **Zero breaking changes** — new exports only (`flex`, `collectLinkRefs`,
  `normalizeRefLabel`, `FlexOptions`, `FlexJustify`, `LinkRef`)
- Both features reuse v1.4.6 infrastructure: reference links use the link
  placeholder system; `flex` uses `distribute()` for gap allocation
- `flex` width-conservation and `distribute` sum-invariant are both
  property-tested

### Roadmap

- ✅ v1.4.7 — Reference links + flexbox layout — **done**
- ⏳ CommonMark strict mode (footnotes, HTML blocks) — pending
- ⏳ Custom markdown theme registry — pending

---

## [1.4.6] — Consolidation v4 + math toolkit + autolinks

Maintenance + feature release. Continues the DRY work of v1.3.7/v1.4.2,
adds a reusable math module, and closes another markdown roadmap item.

### Improved — Internal consolidation (`HEX_RE`)

The hex-color validation regex `HEX_RE` was duplicated **5 times**
(colors, images, loaders, themes, helpers). All 4 non-canonical copies
now delegate to the existing `isHexColor()` helper — single source of
truth:

| Module | Before | After |
|---|---|---|
| colors | local `HEX_RE` | `isHexColor()` |
| images | local `HEX_RE` | `isHexColor()` |
| loaders | local `HEX_RE` | `isHexColor()` |
| themes | local `HEX_RE` (×3 uses) | `isHexColor()` |
| helpers | canonical | unchanged |

`isHexColor()` is a strict superset of the inline checks — it includes
the `typeof` guard and `.trim()`, so behavior is byte-identical.

### Added — `utils/math` pure numeric toolkit

A small, dependency-free math module for the rendering engine and
downstream consumers:

```js
import {
  lerp, inverseLerp, remap, clampRange, clamp01,
  smoothstep, smootherstep, roundTo, mod, wrapRange,
  gcd, lcm, sum, mean, distribute,
} from 'ansimax';
```

Highlights:

- **`lerp` / `inverseLerp` / `remap`** — the interpolation trio.
  `remap(5, 0, 10, 0, 100) → 50`.
- **`smoothstep` / `smootherstep`** — Hermite (3t²−2t³) and Perlin's
  improved (6t⁵−15t⁴+10t³) easing curves, clamped to the edges.
- **`mod` / `wrapRange`** — true modulo (sign of divisor) and range
  wrapping. `mod(-1, 4) → 3`, `wrapRange(370, 0, 360) → 10`.
- **`gcd` / `lcm`** — Euclid's algorithm, sign-agnostic.
- **`distribute(total, parts)`** — split an integer across N buckets with
  the remainder to the front. **Guarantees the result sums exactly to
  `total`** — no rounding drift. `distribute(10, 3) → [4, 3, 3]`.

Exported under range-suffixed aliases (`clampRange`, `wrapRange`) to
avoid collision with existing string-`center`/`clamp` helpers. `lerp`
was already exported since v1.3.x — `math.ts` re-uses it rather than
redefining, keeping one source of truth.

Every function is pure, total, and deterministic. The `distribute` sum
invariant is property-tested across hundreds of input combinations.

### Added — Markdown autolinks

Bare URLs and angle-bracket autolinks now render as clickable terminal
hyperlinks (OSC 8):

```js
markdown.render('Visit https://example.com for docs');
markdown.render('Or <https://example.com/path>');
```

Details:
- **Angle-bracket form** `<https://…>` — explicit autolink
- **Bare URL form** `https://…` — detected in running text
- **Trailing punctuation** (`.,;:!?`) is excluded from the link so
  `see https://example.com.` keeps the period outside the URL
- **URL-safe** — underscores in the path (`/foo_bar_baz`) are not mangled
  by the emphasis passes (URLs are stashed before emphasis processing)
- `[label](url)` links still take priority — bare-URL detection runs
  after and won't double-process them

### Improved — Tests

- `+37` math toolkit tests (interpolation, easing, mod/wrap, gcd/lcm,
  distribute sum-invariant property test, barrel re-exports)
- `+7` autolink tests (angle-bracket, bare, punctuation, URL-safety,
  http/https, no double-processing)

Total: **+44 tests**.

### Notes

- **Zero behavior changes** — HEX_RE consolidation is byte-identical
- **Zero dependencies added**
- **Zero breaking changes** — only additions (15 math exports + autolinks)
- `distribute` is designed for future flexbox-style layout distribution

### Roadmap

- ✅ v1.4.6 — Autolinks (`<url>` + bare URLs) — **done**
- ⏳ CommonMark strict mode (reference links, footnotes) — pending
- ⏳ Custom markdown theme registry — pending
- ⏳ Flexbox-style layout (the `distribute` helper lays groundwork) — pending

---

## [1.4.5] — Panels refactor + syntax highlighting

Two substantial improvements. Both **fully backward-compatible**:

### Improved — `panels` module refactored (1116 → 993 lines, 7 files)

Following the same pattern as v1.4.1 for markdown, the monolithic
`src/panels/index.ts` splits into 7 focused files:

```
src/panels/
├── types.ts        (127 lines)  ← public types (Alignment, Options, GridCell)
├── helpers.ts      (101 lines)  ← internal string manipulation
├── split.ts        (110 lines)  ← vsplit + hsplit
├── layout.ts       (128 lines)  ← center + frame
├── grid.ts         (322 lines)  ← grid (3-phase algorithm)
├── grid-areas.ts   (145 lines)  ← gridAreas + _validateAreas
└── index.ts        (60 lines)   ← barrel + panels namespace
```

**The 250-line `grid` monolith is decomposed into 3 pure phases**:

```typescript
export const grid = (blocks, opts) => {
  // Phase 1: resolve + validate options
  const resolved = _resolveOptions(blocks, opts);

  // Phase 2: pack blocks into rows (mark-and-pack, column, or row flow)
  const cellRows = _packCells(blocks, resolved);

  // Phase 3: compute widths + render
  const widths = _computeWidths(cellRows, resolved);
  const renderedRows = cellRows.map(row => _renderRow(row, widths, resolved));

  return hsplit(renderedRows, { gap: resolved.gapY, align: resolved.alignX });
};
```

Each phase is a pure function testable in isolation:
- `_resolveOptions`: normalizes options + pre-computes `hasSpans` flags
- `_packCells`: dispatches to `_packMarkAndFill`, `_packColumnFlow`, or `_packRowFlow`
- `_computeWidths` + `_renderRow`: independent width calculation and row rendering

**Zero API changes** — the barrel re-exports everything that was public before.

### Added — Syntax highlighting for code blocks

Basic tokenizer + colorizer for 4 languages:

```js
import { markdown } from 'ansimax';

console.log(markdown.render(`
\`\`\`js
const greet = (name) => {
  // wave to the world
  return \`Hello, \${name}!\`;
};
\`\`\`

\`\`\`json
{
  "name": "ansimax",
  "version": "1.4.5"
}
\`\`\`

\`\`\`bash
# deploy the app
export NODE_ENV=production
echo "Deploying \${NODE_ENV}"
\`\`\`
`));
```

**Supported languages** (with aliases):
- **JavaScript** — `js`, `javascript`, `jsx`
- **TypeScript** — `ts`, `typescript`, `tsx`
- **JSON** — `json`
- **Bash** — `bash`, `sh`, `shell`, `zsh`

Unknown languages fall back to the plain (uncolored) code block — no
errors, just no highlighting.

**Token classes**: `keyword`, `string`, `number`, `comment`, `operator`,
`punctuation`, `boolean`, `null`, `property`, `plain`.

**Public API** (3 new functions + 2 types):

```js
import { highlightCode, tokenizeCode, isHighlightSupported } from 'ansimax';

// Direct highlighting
highlightCode('const x = 42;', 'js', 'dark');
//   → 'const x = 42;' with ANSI escapes for each token

// Access individual tokens (for custom rendering)
tokenizeCode('const x = 42;', 'js');
//   → [{ kind: 'keyword', text: 'const' }, ...]

// Check support before highlighting
isHighlightSupported('cobol');   // false
isHighlightSupported('js');     // true
```

Also accessible on the `markdown` namespace as
`markdown.highlight()`, `markdown.tokenize()`, `markdown.isHighlightSupported()`.

**Design constraints** (intentionally simple):
- Zero external dependencies
- Regex-based tokenizer (no full parser)
- Preserve original text length + newlines exactly (round-trippable)
- ANSI codes wrap each individual token

For advanced highlighting needs (nested syntax, dozens of languages,
TextMate grammars), stick with `shiki` or similar. This module targets
CLI tools that want reasonable highlighting for the most common
languages without pulling in megabytes of dependencies.

### Improved — Tests

- `+7` panels refactor tests (submodule direct imports, barrel identity)
- `+35` syntax tokenizer tests across all 4 languages + fallbacks
- `+6` markdown integration tests (highlighting inside code blocks)
- `+2` barrel re-export tests

Total: **+50 tests**.

### Notes

- **Zero API changes** — all existing v1.4.4 code paths work unchanged
- **Zero dependencies added**
- Round-trip guarantee: `tokenize(x, lang).map(t => t.text).join('') === x`
- Highlighting is applied only when the code fence includes a supported language tag
- The tokenizer's grammar rules use sticky regex (`y` flag) for O(n) tokenization

### Roadmap

Progress on the post-Phase-4 items listed in v1.4.4:

- ✅ v1.4.5 — Syntax highlighting for code blocks (JS/TS/JSON/Bash) — **done**
- ⏳ CommonMark strict mode (reference links, autolinks, footnotes) — pending
- ⏳ Custom markdown theme registry — pending

Possible directions for v1.4.6+:
- Autolinks (`<https://…>` and bare URLs) — smaller, self-contained
- More highlighter languages (python, yaml, css) — additive to `_grammars`
- Reference-style links (`[label][ref]` + `[ref]: url`)

---

## [1.4.4] — Grid areas + task lists + setext headings

Patch release finishing the roadmap planned in v1.4.3. Four features
that build on top of the v1.4.3 foundation:

### Added — `panels.gridAreas` (CSS Grid template areas)

Symbolic layouts using a matrix of names — the same mental model as
CSS `grid-template-areas`:

```js
import { panels, ascii } from 'ansimax';

console.log(panels.gridAreas(
  {
    header:  ascii.box('HEADER'),
    sidebar: ascii.box('SIDE'),
    main:    ascii.box('MAIN CONTENT'),
    footer:  ascii.box('FOOTER'),
  },
  {
    areas: [
      ['header',  'header', 'header'],
      ['sidebar', 'main',   'main'  ],
      ['footer',  'footer', 'footer'],
    ],
    cellHeight: 3,
  },
));
```

Use `'.'` for gap cells:

```js
areas: [
  ['a', '.', 'b'],
  ['a', '.', 'b'],
]
```

**Rectangle validation** — every name must form a contiguous rectangle.
Non-rectangular layouts throw with a helpful message:

```
Error: areas: "foo" is not a rectangle — cells at [0,0]..[1,1]
       have 3 occurrences, expected 4
```

**Overlap detection** — same-name cells inside a bounding box are
verified; other names inside violate the constraint:

```
Error: areas: "a" overlaps or is interrupted by "b" at [1,1]
```

**Algorithm**: For each unique name, compute the bounding box
`[minR,minC]..[maxR,maxC]`. Then verify:
1. Occurrence count equals `rowSpan × colSpan` (rectangle-fill check)
2. Every cell in the bounding box holds the same name (overlap check)

Complexity: `O(rows × cols × names)`.

Internally, `gridAreas` derives `colSpan`/`rowSpan` per rect and delegates
to `panels.grid` with the mark-and-pack algorithm from v1.4.3.

### Added — Task lists (GFM syntax)

GitHub-flavored `- [ ]` and `- [x]` task items are now recognized:

```js
markdown.render(`
- [ ] pending task
- [x] completed task
- [X] uppercase X also works
- regular non-task item
`);
```

Rendered output uses `[ ]` for pending (dim) and `[✓]` for done (green).

The `Block.type === 'list'` items now carry an optional `checked?: boolean`:
- `undefined` — regular item (no task syntax)
- `false` — pending (`[ ]`)
- `true` — done (`[x]` or `[X]`)

Works with nesting from v1.4.3:

```markdown
- [ ] Outer task
  - [x] Nested subtask
  - [ ] Another subtask
```

### Added — Setext headings

Alternative CommonMark heading syntax with underlines:

```markdown
Title
=====

Subtitle
--------
```

- `===` (2+ chars) → `h1`
- `---` (2+ chars) → `h2`

Priority is handled correctly:
- `Title\n===` → h1 heading
- `---` alone → HR (unchanged)
- `\n---` → blank + HR (unchanged)
- `foo\n\n---` → paragraph + HR (blank line breaks the pair)
- `- item\n---` → list + HR (list takes priority over paragraph)

Renders identically to the equivalent ATX syntax (`# Title` / `## Sub`).

### Improved — Tests

- `+7` tests for `_validateAreas` rectangle detection (valid, gaps, L-shape rejection, interrupted, empty, uneven rows, zero-width)
- `+4` tests for `gridAreas` rendering (simple layout, missing name defensive, invalid throws)
- `+8` tests for task lists (pending, done, uppercase, mixed, nested, rendering)
- `+8` tests for setext headings (h1, h2, extended underlines, whitespace, HR-standalone, blank+HR, blank-between, list priority, render match)

Total: **+27 tests**.

### Notes

- **No breaking changes** — new exports (`gridAreas`, `GridAreasOptions`,
  `AreaRect`), new optional `checked?` on `ListItem`
- `panels.gridAreas` internally delegates to `panels.grid` → same
  packing behavior as v1.4.3
- Task list rendering respects theme colors
- Setext heading detection has correct CommonMark priority vs HR

### Roadmap

Phase 4 features from the original v1.4.0 roadmap are now complete:

- ✅ v1.4.0 — Markdown module (Phase 4 closure)
- ✅ v1.4.1 — Grid v2 (colSpan, cellHeight, flow) + markdown refactor
- ✅ v1.4.2 — Internal consolidation v3
- ✅ v1.4.3 — Grid rowSpan (mark-and-pack) + CommonMark escapes + nested lists
- ✅ v1.4.4 — Grid areas + task lists + setext headings

Next up (v1.4.5+):
- Syntax highlighting for code blocks (basic JS/TS/JSON/Bash)
- CommonMark strict mode (reference links, autolinks, footnotes)
- Custom markdown theme registry

---

## [1.4.3] — Grid rowSpan + markdown escapes + nested lists

Patch release adding **3 substantial features** across grid layouts and
markdown. Zero behavior changes for existing v1.4.2 code paths — all
new behavior opt-in.

### Added — `panels.grid` rowSpan with mark-and-pack algorithm

CSS Grid-style multi-row layouts now work with a proper packing algorithm:

```js
import { panels, ascii } from 'ansimax';

// Sidebar spans 2 rows, content blocks fill around it
panels.grid([sidebar, top, footer, top2, footer2], {
  columns: 3,
  colSpan: [1, 2, 2, 1, 1],
  rowSpan: [2, 1, 1, 1, 1],
  cellHeight: 4,
});

//  ┌────────────┬─────────────────────────┐
//  │            │                         │
//  │   SIDEBAR  │      TOP CONTENT        │
//  │            │                         │
//  │            ├────────┬────────────────┤
//  │            │  TOP2  │     FOOTER     │
//  └────────────┴────────┴────────────────┘
```

**Algorithm**: mark-and-pack (the same technique CSS Grid uses):

1. Maintain a 2D `occupancy[row][col]` boolean matrix
2. For each block in source order, scan row-by-row, column-by-column
3. Place the block at the first `(row, col)` where its full `colSpan × rowSpan` rectangle fits
4. Mark those cells occupied and move on

Time complexity: `O(blocks × rows × cols)` — fine for typical terminal grids.

When `rowSpan > 1` is used, `flow` is forced to `'row'` (column-flow + multi-axis spans requires deferred logic).

### Added — CommonMark backslash escapes in markdown

Literal markdown characters now work via `\X`:

```js
markdown.render('Show \\*literal asterisks\\* and \\_underscores\\_')
// Renders: Show *literal asterisks* and _underscores_

markdown.render('Use \\`code\\` for inline code')
// Renders: Use `code` for inline code (no actual code span)
```

Escapable characters (CommonMark spec §6.1 subset):

```
\\  \`  \*  \_  \~  \[  \]
```

Non-escapable characters pass through unchanged: `\.` → `\.`, `\?` → `\?` (matches behavior of most markdown renderers).

Escapes inside code spans are restored literally — `\`a \\* b\`` renders as ` a * b ` inside the code span.

### Added — Nested lists in markdown

Indented list items now create proper sublists, recursively:

```markdown
- Outer item
  - Nested item
    - Deep item
  - Back to nested
- Another outer
  1. Ordered sublist
  2. Second numbered
```

**Indentation rules** (CommonMark §5.2):
- 2 or more spaces of indent (relative to parent) = sublist
- Tabs count as 4 spaces with tab stops
- Sublist can be ordered (`1.`) or unordered (`-`/`*`/`+`) independently from parent
- Lower indent than parent = end of nesting

**Depth-aware bullets**: outer level uses `•`, then `◦`, `▪`, `▫` cycling per depth.

**Breaking detail**: `Block` type for lists changed from `items: string[]` to `items: ListItem[]` where `ListItem = { text: string; children?: { ordered: boolean; items: ListItem[] } }`. **External code that reads `parseBlocks()` output and treated `items` as strings must access `item.text` per entry.**

If you were only using `markdown.render(source)`, no changes needed — the rendering pipeline handles the new type internally.

### Improved — Tests

- `+8` tests for `rowSpan` (packing, combined with colSpan, invalid input, deterministic)
- `+10` tests for CommonMark escapes (each escapable char, mixed, inside code/links, non-escapable passthrough)
- `+9` tests for nested lists (2-level, 3-level, mixed ordered, tabs, orphan, rendering depth)

Total: **+27 tests**.

### Notes

- **No behavior changes** for v1.4.2 code paths
- `Block` type changed for `list` items (see above) — backward compatible if
  you only use `render`, breaking if you use `parseBlocks` directly
- Packing algorithm is `O(n × rows × cols)` — fine for typical grids
- All 3 features fully covered by tests; matched against CommonMark spec
  where applicable

---

## [1.4.2] — Internal consolidation v3

Patch release continuing the DRY work from v1.3.7. Three more helper
patterns that were duplicated across modules are now consolidated into
`utils/helpers` and exported. **Zero behavior changes** — the
consolidated implementations are byte-identical to the inline copies
they replace.

### Added — Three new exported helpers

**`ensureString(value)`** — coerce any value to a string, with `null`
and `undefined` becoming `''` (not `'null'`/`'undefined'`):

```js
import { ensureString } from 'ansimax';

ensureString('hello')      // → 'hello'
ensureString(42)           // → '42'
ensureString(null)         // → ''
ensureString(undefined)    // → ''
ensureString({})           // → '[object Object]'
```

**`clampNonNeg(value, fallback?)`** — coerce to a non-negative integer
(≥ 0), with floor and fallback for non-finite input:

```js
import { clampNonNeg } from 'ansimax';

clampNonNeg(5.7)            // → 5
clampNonNeg(-3)             // → 0
clampNonNeg(NaN, 10)        // → 10
clampNonNeg('abc', 5)       // → 5
```

**`clampPositiveInt(value, fallback?)`** — coerce to a positive integer
(≥ 1), with floor and fallback. Default fallback is `1`:

```js
import { clampPositiveInt } from 'ansimax';

clampPositiveInt(5.7)       // → 5
clampPositiveInt(0)         // → 1 (clamped up)
clampPositiveInt(NaN, 10)   // → 10
```

### Improved — Internal consolidation

Removed **10 duplicate inline implementations** across modules:

| Helper | Was duplicated in | Now imported from |
|---|---|---|
| `ensureString` | components, frames, loaders, trees (×4 identical) | `utils/helpers` |
| `clampNonNeg` | components, trees (×2 identical) | `utils/helpers` |
| `clampPositive` / `clampPositiveInt` | components, loaders (×3 identical) | `utils/helpers` |

What's left intentionally:
- `utils/ansi.ts` keeps its own private versions (architectural choice
  from v1.3.7 — `ansi` and `helpers` stay at the bottom of the
  dependency graph with no cross-imports)
- `ascii/index.ts` keeps a distinct `ensureString(value, paramName)`
  variant that throws with parameter info (different semantics, not a
  duplicate)

### Improved — Tests

- `+5` tests for `ensureString` (string/number/boolean/null/object)
- `+6` tests for `clampNonNeg` (range, floor, fallback, default, clamp)
- `+6` tests for `clampPositiveInt` (clamp-up, range, floor, fallback)
- `+1` test for barrel re-exports

Total: **+18 tests**.

### Notes

- **Zero behavior changes** — drop-in replacement for `1.4.1`
- **Zero API changes** — only additions (3 new exports)
- All call sites use explicit `fallback` arguments → compatible with
  default-arg signatures of the exported helpers
- ~30 lines of duplicated source removed across 4 modules

---

## [1.4.1] — Grid v2 + markdown internal refactor

Patch release with two improvements: **grid** gains CSS Grid-style
column spans + uniform row heights + flow direction control, and the
**markdown** module is internally refactored from a 522-line monolith
into 4 focused files (no API changes).

### Added — `panels.grid` v2

**`colSpan: number[]`** — per-block column span (CSS Grid-style):

```js
import { panels, ascii } from 'ansimax';

const header   = ascii.box('Dashboard', { borderStyle: 'rounded' });
const sidebar  = ascii.box('Sidebar', { borderStyle: 'rounded' });
const content  = ascii.box('Main content area', { borderStyle: 'rounded' });
const footer   = ascii.box('Footer', { borderStyle: 'rounded' });

// 2 columns, header + footer span the full width
console.log(panels.grid([header, sidebar, content, footer], {
  columns: 2,
  colSpan: [2, 1, 1, 2],
}));
```

Auto-flow: each block consumes its `span` columns. If a row's remaining
capacity can't fit the next block, the layout wraps to a new row.
Invalid spans (NaN, negative, > columns) are normalized to safe values.

**`cellHeight: number | null`** — uniform vertical sizing per row:

```js
// All rows exactly 5 lines tall — short blocks padded, tall blocks truncated
panels.grid(blocks, { columns: 3, cellHeight: 5 });
```

Complements the existing `cellWidth` option for fully uniform grids.

**`flow: 'row' | 'column'`** — auto-flow direction:

```js
// Default: row flow (left-to-right, then wrap down)
panels.grid([1, 2, 3, 4, 5, 6], { columns: 3, flow: 'row' });
//   1 2 3
//   4 5 6

// Column flow (top-to-bottom, then wrap right)
panels.grid([1, 2, 3, 4, 5, 6], { columns: 3, flow: 'column' });
//   1 3 5
//   2 4 6
```

When `colSpan` contains values > 1, flow is forced to `'row'` (the
column-flow + spans combination requires a full packing algorithm,
deferred to a later release).

### Improved — `markdown` module refactored

The single-file `src/markdown/index.ts` (522 lines) split into 5 files
of focused responsibility — **zero API changes, fully backward compatible**:

```
src/markdown/
├── types.ts          — Public types (MarkdownTheme, Block, …)
├── theme.ts          — Color palettes (THEMES record, private)
├── block-parser.ts   — parseBlocks + line regexes
├── inline-parser.ts  — parseInline + protected-code placeholders
├── renderer.ts       — render (dispatches blocks → ansimax primitives)
└── index.ts          — Re-exports + `markdown` namespace
```

External imports keep working unchanged:

```js
import { markdown, parseMarkdownBlocks, parseMarkdownInline, renderMarkdown }
  from 'ansimax';
```

The internals are split into their own modules, so a bundler can drop the
parts a program never touches:

```js
import { parseMarkdownBlocks } from 'ansimax';   // tree-shake friendly
```

> **Corrected in v1.11.0.** This entry originally advertised subpath imports
> such as `ansimax/markdown/block-parser`. The package publishes a single
> entry point (`exports` has only `"."`), so that import never resolved for
> an installed copy. The named import above is the supported form, and the
> doc example checker now verifies every documented subpath against
> `package.json`.

### Improved — Tests

- `+18` tests for `colSpan` (defaults, clamping, wrapping, invalid input)
- `+4` tests for `cellHeight` (pad, truncate, null, zero clamp)
- `+5` tests for `flow` (row, column, non-multiples, fallback with colSpan)
- `+1` integration test (colSpan + cellHeight together)
- `+4` tests verifying submodule imports work after refactor

Total: **+32 tests** in `panels.test.ts` and `markdown.test.ts`.

### Notes

- **Zero behavior changes** for v1.4.0 users — `panels.grid` without the
  new options produces byte-identical output
- **Zero breaking changes** — `markdown` API surface unchanged
- Submodule imports enabled (`ansimax/markdown/block-parser`) for
  tree-shaking-friendly bundling

---

## [1.4.0] — Phase 4 closure: Markdown rendering

**Minor release** introducing the long-planned `markdown` module — the
final piece of Phase 4 (after `panels` v1.3.0 and `json` v1.3.0).

Renders standard Markdown to ANSI-styled terminal output using the
existing ansimax primitives (`color`, `gradient`, `ascii.box`,
`components.table`, `hyperlink`). **Zero new runtime dependencies.**

### Added — `markdown` module

```js
import { markdown } from 'ansimax';

console.log(markdown.render(`
# Welcome

This is **bold** and *italic* with \`code\` and [a link](https://example.com).

- Item 1
- Item 2

\`\`\`js
const x = 42;
\`\`\`

> Quoted wisdom

---

| Name | Value |
|---|---|
| foo | 1 |
| bar | 2 |
`));
```

### Supported markdown

| Markdown | Rendered using |
|---|---|
| `#` to `######` headings | `gradient` (h1) + `color.hex` (h2–h6) |
| **Bold** (`**` or `__`) | `color.bold` |
| *Italic* (`*` or `_`) | `color.italic` |
| ~~Strikethrough~~ (`~~`) | `color.strikethrough` |
| `Inline code` (``` ` ```) | dim + tinted background |
| ```` ```code blocks``` ```` | `ascii.box` with language label as title |
| `- item` / `* item` / `1.` lists | indented bullets |
| `> blockquote` | `│` prefix + dim |
| `--- / *** / ___` HRs | `ascii.divider` |
| `[label](url)` | `hyperlink` (OSC 8) |
| `\| a \| b \|` tables | `components.table` |

### API

```ts
// Main entry — high-level render
markdown.render(source: string, opts?: MarkdownOptions): string

// Lower-level helpers (advanced use)
markdown.parseBlocks(source: string): Block[]
markdown.parseInline(text: string, opts?): string
```

### Options

```ts
interface MarkdownOptions {
  width?: number;                     // default: terminal width or 80
  theme?: 'dark' | 'light';           // default 'dark'
  headingGradient?: string[];         // override h1 gradient colors
  boxCodeBlocks?: boolean;            // default true; false = indented dim
  inlineCodeBackground?: boolean;     // default true
}
```

### Design notes

- **Pure functions** — `parseBlocks` and `parseInline` are deterministic
- **No regex backtracking** — all patterns are anchored, single-pass
- **Code blocks protect contents** — `**bold**` inside `` ` `` stays literal
- **Inline parser precedence**: code > links > strikethrough > bold > italic
- **Graceful degradation** — malformed markdown renders as plain text
  rather than throwing

### Tests

- `+18` tests for `parseBlocks` (headings, lists, code, tables, blockquotes, HRs, edge cases)
- `+13` tests for `parseInline` (bold/italic/code/links/strikethrough, precedence, protection)
- `+19` tests for `render` (full pipeline, integration, options, theming)
- `+2` tests for namespace + `+2` for barrel re-exports

Total: **+54 tests** in a new `markdown.test.ts` file.

### Roadmap note

Phase 4 of the project is now closed. Future v1.4.x patches will refine
the markdown module:
- v1.4.1+ — CommonMark spec strict mode (escapes, reference links, setext headings)
- v1.4.2+ — Optional syntax highlighting for code blocks (basic JS/TS/JSON/Bash)
- v1.4.3+ — Nested lists (currently flat)
- v1.4.4+ — Custom themes / theme registry

### Notes

- **No breaking changes** — new module, all existing APIs unchanged
- **Drop-in replacement** for `1.3.7`
- Zero runtime dependencies maintained
- All markdown features implemented in ~450 lines of source

---

## [1.3.7] — Internal consolidation + new clamp helpers

Maintenance release focused on code cleanup. Zero behavior changes —
internal duplications consolidated into the existing `utils/helpers`
module, plus two new exported helpers that codify the most common
defensive patterns.

### Added — New exported helpers

**`clampPercent(value)`** — clamp + coerce to 0–100 range, with 0 fallback
for non-finite input. Previously duplicated as a private function in
`components/index.ts` and `loaders/index.ts`:

```js
import { clampPercent } from 'ansimax';

clampPercent(50)      // → 50
clampPercent(150)     // → 100
clampPercent(-5)      // → 0
clampPercent(NaN)     // → 0
clampPercent('abc')   // → 0
```

**`clampInt(value, min, max, fallback?)`** — coerce to integer clamped
between `[min, max]`. Falls back (and clamps) when input is non-finite:

```js
import { clampInt } from 'ansimax';

clampInt(50.7, 0, 100)         // → 50  (floored)
clampInt(150, 0, 100)          // → 100 (clamped)
clampInt(NaN, 0, 100, 25)      // → 25  (fallback, also clamped)
clampInt(NaN, 10, 20, 999)     // → 20  (fallback clamped to range)
```

### Improved — Internal consolidation (DRY)

Removed 5 copies of the inline `isFiniteNumber` definition that were
duplicated across modules. They now all import the canonical version
from `utils/helpers` (exported since v1.3.5):

- `components/index.ts` — was 1 inline copy + 1 inline `clampPercent`
- `frames/index.ts` — was 1 inline copy
- `images/index.ts` — was 1 inline copy + 1 inline `clampInt`
- `loaders/index.ts` — was 1 inline copy + 1 inline `clampPercent`
- `trees/index.ts` — was 1 inline copy

`utils/ansi.ts` intentionally keeps its private copy to avoid creating a
dependency on `utils/helpers` (the two modules are deliberately
independent at the bottom of the dependency graph).

### Improved — Tests

- `+6` tests for `clampPercent` (range, fallback, fractional values, non-numeric input)
- `+6` tests for `clampInt` (clamping, fallback behavior, edge cases)
- `+1` test for barrel re-exports

Total: **+13 tests**.

### Notes

- **No behavior changes** — the consolidated helpers are byte-identical
  to the inline copies they replaced
- **No API changes** — only additions (`clampPercent`, `clampInt`)
- **No breaking changes** — drop-in replacement for `1.3.6`
- Smaller bundle output expected as TypeScript can dedupe the
  consolidated implementations

---

## [1.3.6] — Branch coverage improvements

Maintenance release. Zero behavior changes — only adds tests covering
defensive branches and adjusts `istanbul ignore` comments where branches
are genuinely unreachable in normal usage.

### Improved — Tests

**panels (`+7` tests):**
- `vsplit` default `gap = 1` when option omitted
- `vsplit` handles columns of unequal heights (triggers `block[r] ?? ''` fallback)
- `centerBlock` default `align = 'center'` with `height` (vertical centering branch)
- `centerBlock` with explicit `align='start'` (alternative branch)
- `frame` fallback `'─'` when `topChar=''` or non-string
- `grid` default `columns = 1` when option omitted/undefined

**frames (`+7` tests):**
- `ensureString` handles `null`/`undefined` via `?? ''` fallback
- `presets.loadingBar` fallback `'░'` for invalid `empty` (`''` or non-string)
- `presets.ball` fallback `width = 20` for `NaN`/non-number input
- `presets.breathe` fallback `steps = 8` for `NaN`/non-number input

**loaders (`+5` tests):**
- `loader.bar` fallback `'░'` for invalid `emptyChar`
- `loader.spin` finalText with all three success states (`undefined`, `true`, `false`)
  — exercises icon ternary chain branches

### Improved — `istanbul ignore` comments

Some `??` and conditional-spread branches are unreachable in real usage
(e.g. `frames[frame] ?? ''` after `frame = i % frames.length` with a non-empty
array). Marked with explanatory `istanbul ignore next` comments instead of
chasing coverage with synthetic tests:

- `loaders:376` — `frames[frame] ?? ''` (frame index always in bounds)
- `loaders:997` — second instance of `addOpts.color !== undefined` spread

Total: **+19 tests** added across panels, frames, loaders.

### Notes

- No runtime changes — drop-in replacement for `1.3.5`
- No new exports, no API surface changes
- Same `dist/` output as `1.3.5` would have produced

---

## [1.3.5] — Mathematical color science + cleanup

Patch release focused on mathematical depth: perceptually-uniform color
spaces (Oklab/HSL), comprehensive easing library, and removing duplicate
defensive patterns. **Zero breaking changes** — `lerpColor` and
`gradientColor` accept a new optional `space` parameter that defaults to
`'rgb'` (the previous behavior).

### Added — Perceptually-uniform color spaces

**Oklab** — modern perceptual color space. Interpolating in Oklab produces
smoother, more natural-looking gradients than naive RGB:

```js
import { lerpColor, mixColors, gradientStops } from 'ansimax';

const red  = { r: 255, g: 0, b: 0   };
const blue = { r: 0,   g: 0, b: 255 };

lerpColor(red, blue, 0.5);            // → { r: 128, g: 0,  b: 128 } (RGB midpoint — muddy)
lerpColor(red, blue, 0.5, 'oklab');   // → { r: 140, g: 83, b: 162 } (perceptual midpoint — vibrant)

// Or with hex inputs:
mixColors('#ff0000', '#0000ff', 0.5, 'oklab');

// Multi-stop gradients:
gradientStops('#ff0000', '#0000ff', 5, 'oklab');
```

**HSL** — useful for hue rotation and color manipulation:

```js
import { rgbToHsl, hslToRgb, lerpColor } from 'ansimax';

const hsl = rgbToHsl({ r: 255, g: 100, b: 50 });   // → { h: 12, s: 1, l: 0.598 }

// hslToRgb wraps hue automatically:
hslToRgb({ h: -120, s: 1, l: 0.5 });   // → { r: 0, g: 0, b: 255 }
hslToRgb({ h: 720,  s: 1, l: 0.5 });   // → { r: 255, g: 0, b: 0 }

// Interpolation through HSL takes the shorter arc on the color wheel:
lerpColor(red, blue, 0.5, 'hsl');
```

### Added — `easings` library (Robert Penner library)

Comprehensive easing curve library:

```js
import { easings, resolveEasingByName, animate } from 'ansimax';

// All curves: in/out/inOut variants of:
// quad, cubic, quart, quint, sine, expo, circ, back, elastic, bounce
// Plus linear.

await animate.countUp(0, 1000, {
  duration: 2000,
  easing: easings.easeOutBounce,    // bouncing ball deceleration
});

// Resolve by name:
const fn = resolveEasingByName('easeInElastic');
```

### Added — Color utilities

**`mixColors(a, b, t, space?)`** — semantic alias accepting hex or RGB:

```js
mixColors('#ff0000', { r: 0, g: 0, b: 255 }, 0.5, 'oklab');
```

**`quantizeColor(color, levels)`** — palette reduction (posterize effect):

```js
quantizeColor({ r: 100, g: 150, b: 200 }, 4);
// Snaps each channel to nearest of [0, 85, 170, 255] → 64-color palette
```

### Added — Numeric helpers

**`isFiniteNumber(n)`** — type guard, previously internal:

```js
isFiniteNumber(42);         // → true
isFiniteNumber(NaN);        // → false
isFiniteNumber('5');        // → false
```

**`safeInt(value, fallback?, min?, max?)`** — consolidates the
`Math.max(0, Math.floor(Number(x) || 0))` pattern that appeared 25+
times across the codebase:

```js
safeInt('abc')                 // → 0
safeInt(3.7)                   // → 3
safeInt(NaN, 50)               // → 50  (fallback)
safeInt(500, 0, 0, 100)        // → 100 (clamped to max)
```

**`clampByte(v)`** — previously private, now exported.

### Improved — `gradientStops` accepts `space` parameter

```js
gradientStops('#ff0000', '#0000ff', 5);          // RGB (default, fast)
gradientStops('#ff0000', '#0000ff', 5, 'oklab'); // perceptually uniform
```

### Improved — Code cleanliness

- Replaced internal duplicate `typeof n === 'number' && Number.isFinite(n)`
  checks with `isFiniteNumber()` calls
- `gradientColor` now uses `isFiniteNumber` instead of inline check

### Improved — Tests

- `+18` tests for color spaces (rgbToHsl, hslToRgb, rgbToOklab, oklabToRgb)
- `+9` tests for `lerpColor` with spaces + `mixColors`
- `+6` tests for `quantizeColor`
- `+10` tests for numeric helpers (`isFiniteNumber`, `safeInt`, `clampByte`)
- `+30` tests for `easings` library (every curve + endpoint preservation)
- `+5` tests for `resolveEasingByName`
- `+4` tests for v1.3.5 barrel re-exports

Total: **+82 tests** added.

### Notes

- No runtime dependencies — still zero
- **No breaking changes** — `lerpColor(a, b, t)` defaults to `'rgb'` and
  produces identical output to v1.3.4
- Oklab math validated via roundtrip identity tests (±1 byte tolerance
  for floating-point through linear sRGB intermediate)
- All easing curves verified to map `f(0) ≈ 0` and `f(1) ≈ 1`

---

## [1.3.4] — Feature additions across animations, configure, utils

Patch release adding small but useful features to several modules. No
breaking changes — every addition is opt-in.

### Added — `animations` module

**`animate.shake(text, opts)`** — horizontal tremble effect for errors or alerts:

```js
import { animate } from 'ansimax';

await animate.shake('Connection failed', {
  times: 5,
  intensity: 2,
  interval: 50,
});
```

**`animate.countUp(from, to, opts)`** — numeric animation for counters:

```js
await animate.countUp(0, 100, {
  duration: 1500,
  decimals: 0,
  format: (n) => `$${n.toLocaleString()}`,
  easing: (t) => 1 - (1 - t) ** 3,   // ease-out cubic
});
// Animates from "$0" → "$100" over 1.5 seconds
```

Both functions support the standard animation pattern: `signal`, `reducedMotion`,
`onFrame`, `onDone`, `onAbort`.

### Added — `configure` module

**`setConfigValue(key, value)`** — single-key shortcut:

```js
import { setConfigValue } from 'ansimax';

setConfigValue('theme', 'dracula');
setConfigValue('animationSpeed', 'fast');
// equivalent to: configure({ theme: 'dracula' })
```

**`subscribeConfig(listener)`** — alias for `onConfigChange` matching the
naming convention used by `themes.onChange`:

```js
import { subscribeConfig } from 'ansimax';

const unsubscribe = subscribeConfig((newCfg, oldCfg) => {
  console.log('Config changed:', newCfg);
});
```

### Added — `utils/ansi` module

**`hyperlink(url, label?)`** — OSC 8 escape sequence for clickable terminal links:

```js
import { hyperlink } from 'ansimax';

console.log(`Visit ${hyperlink('https://github.com/Brashkie/ansimax', 'the repo')}`);
console.log(`Email: ${hyperlink('mailto:hi@example.com')}`);
```

Supported terminals: VS Code, iTerm2, WezTerm, Kitty, Hyper, Alacritty, modern
Windows Terminal. Terminals without support just show the label text.

**`clearLine()`** — convenience for clearing current line + carriage return:

```js
import { clearLine } from 'ansimax';

for (let i = 0; i <= 100; i++) {
  process.stdout.write(clearLine() + `Progress: ${i}%`);
  await sleep(30);
}
```

### Added — `utils/helpers` module

**`gradientStops(start, end, count)`** — interpolate N hex stops between two colors:

```js
import { gradientStops } from 'ansimax';

const stops = gradientStops('#ff0000', '#0000ff', 5);
// → ['#ff0000', '#bf003f', '#7f007f', '#3f00bf', '#0000ff']
```

**`escapeForRegex(str)`** — escape regex meta-characters in user input:

```js
import { escapeForRegex } from 'ansimax';

const userInput = 'hello.world+code';
const re = new RegExp(escapeForRegex(userInput));
// Matches the literal string, not as a regex pattern
```

**`measureBlock(block)`** — get dimensions of a multi-line string (ANSI-aware):

```js
import { measureBlock, ascii } from 'ansimax';

const box = ascii.box('Hello world!');
const { width, height } = measureBlock(box);
// → { width: 15, height: 3 }
```

### Improved — `node-globals.d.ts`

Added ambient declarations for `AsyncIterator`, `AsyncIterable`, `AsyncGenerator`,
and `Symbol.asyncIterator`. Lets code using `for await...of` type-check without
needing `@types/node` installed at consumer projects.

### Improved — Tests

- `+6` tests for `gradientStops`
- `+5` tests for `escapeForRegex`
- `+7` tests for `measureBlock`
- `+5` tests for `hyperlink`
- `+2` tests for `clearLine`
- `+4` tests for `setConfigValue`
- `+3` tests for `subscribeConfig`
- `+5` tests for `animate.shake`
- `+8` tests for `animate.countUp`

Total: **+45 tests** across utils, ansi, configure, animations.

### Notes

- No runtime dependencies — still zero
- No breaking changes — drop-in replacement for `1.3.3`
- All new exports backward-compatible by default

---

## [1.3.3] — Feature additions to panels, json, ascii

Patch release adding new functionality to three modules. No breaking changes —
all additions are opt-in via new options/exports.

### Added — `panels.grid(blocks, opts)`

N-column grid layout with auto-flow (reading order). Each row auto-sizes to
the tallest block; each column auto-sizes to its widest member.

```js
import { panels, ascii } from 'ansimax';

const cards = [
  ascii.box('FILES\n42',   { padding: 1 }),
  ascii.box('LINES\n1247', { padding: 1 }),
  ascii.box('TESTS\n38',   { padding: 1 }),
  ascii.box('COV\n98%',    { padding: 1 }),
];

// 2×2 grid
console.log(panels.grid(cards, { columns: 2, gapX: 2, gapY: 1 }));

// 3-column with auto-flow (7 items → 3 rows: [3, 3, 1])
console.log(panels.grid(items, { columns: 3, gapX: 4 }));

// Fixed cell width for uniform appearance
console.log(panels.grid(blocks, {
  columns: 4,
  cellWidth: 15,
  alignX: 'center',
}));
```

Options: `columns` (required), `gapX`, `gapY`, `alignX`, `alignY`, `cellWidth`.

### Added — `panels.frame` option `titleAlign`

Frame titles can now be aligned `'left'`, `'center'` (default), or `'right'`.

```js
panels.frame('Body', { title: 'Section', titleAlign: 'left' });
// ─ Section ───────────
//
// Body
// ────────────────────

panels.frame('Body', { title: 'Section', titleAlign: 'right' });
// ─────────── Section ─
//
// Body
// ────────────────────
```

### Added — `ascii.box` options `title` + `titleAlign`

Boxes can now have a title in the top border. When the title is wider than the
content, the box expands to fit it.

```js
console.log(ascii.box('Body content', {
  title: 'Header',
  titleAlign: 'left',     // 'left' | 'center' (default) | 'right'
  borderStyle: 'rounded',
}));

// ╭─ Header ──────╮
// │ Body content  │
// ╰───────────────╯
```

### Added — `ascii.divider` option `align`

Divider labels can now be aligned similar to box titles.

```js
ascii.divider({ label: 'Section', align: 'left',   width: 40 });
// ─ Section ──────────────────────────────
ascii.divider({ label: 'Section', align: 'center', width: 40 });
// ─────────────── Section ────────────────
ascii.divider({ label: 'Section', align: 'right',  width: 40 });
// ────────────────────────────── Section ─
```

### Added — `json.pretty` native types support: `Map`, `Set`, `Date`

```js
import { json } from 'ansimax';

const data = {
  created: new Date('2026-06-13'),
  cache: new Map([['user1', 'Alice'], ['user2', 'Bob']]),
  tags: new Set(['frontend', 'react']),
};

console.log(json.pretty(data));
// {
//   "created": Date(2026-06-13T00:00:00.000Z),
//   "cache": Map(2) [...],
//   "tags": Set(2) ["frontend", "react"]
// }
```

### Added — `json.pretty` option `mode: 'json'`

Produces **strict, parseable JSON** instead of display-only output. Useful
for piping to files, scripts, or other tools.

```js
const out = json.pretty(myData, { mode: 'json' });
const parsed = JSON.parse(out);   // ✓ works
```

In `'json'` mode:
- Colors are forced off (output is always plain text)
- `undefined` / functions / symbols are dropped from objects, become `null` in arrays
- `NaN` / `Infinity` / `-Infinity` become `null`
- `BigInt` becomes a number (if safe) or a string (if out of safe range)
- `Date` becomes its ISO string
- `Map` becomes a plain object (string-keys only)
- `Set` becomes an array
- Circular references throw `TypeError` (matches `JSON.stringify` behavior)

Default `'display'` mode preserves all v1.3.2 behavior. **No breaking changes.**

### Improved — Tests

- `+8` tests for `panels.grid`
- `+3` tests for `panels.frame` titleAlign
- `+5` tests for `ascii.box` title/titleAlign
- `+4` tests for `ascii.divider` align
- `+18` tests for `json` Map/Set/Date/mode

### Notes

- No runtime dependencies — still zero
- No breaking changes — drop-in replacement for `1.3.2`
- All new options have backward-compatible defaults

---

## [1.3.2] — Documentation polish for frames + images

Patch release improving JSDoc + IntelliSense coverage for the two largest
modules that were under-documented. No code changes — pure DX upgrade.

### Improved — JSDoc with runnable examples

**`frames` module (previously 0 examples → now 17):**
- `frames.play` — 5 examples (basic loop, play-once, abortable, pause/resume, custom onFrame)
- `frames.generate` — 3 examples (pulsing dot, progress bar, error tolerance)
- `frames.live` — 3 examples (reactive counter, async data stream, FPS clamping)
- `frames.morph` — 3 examples (basic, custom charset, chained sequences)
- `frames.presets` — 3 examples (loadingBar, pulse, wave with custom rendering)

**`images` module (previously 0 examples → now 18):**
- `renderPixelArt` — 4 examples (heart sprite, scaling, background, sprite lookup)
- `gradientRect` — 7 examples (horizontal, vertical, diagonal, radial, conic, dithered, braille)
- `createCanvas` — 4 examples (basic scene, animated frame, sprite composition, resize)
- `SPRITES` — 3 examples (render single, list all, compose on canvas)

### Why this matters

Before v1.3.2, users hovering `frames.play(...)` in their editor saw just
the signature `(frames: string[], opts?: PlayOptions): PlayController`.
Now they see 5 runnable examples showing pause/resume patterns, AbortSignal
integration, custom rendering callbacks — significantly reducing the
"what do I pass here?" friction for new users.

### Notes

- No code changes — pure documentation
- No runtime dependencies — still zero
- No new tests required — existing test coverage unchanged
- Drop-in replacement for `1.3.1`

---

## [1.3.1] — Polish for panels + json

Patch release improving the two modules introduced in v1.3.0 — adds layout
helpers, JSON readability options, and tests. No breaking changes.

### Added — `panels.center(block, opts)`

Center a multi-line block horizontally (and optionally vertically) within
a fixed width/height. Useful for centering boxes, banners, or any pre-rendered
block in a known terminal width.

```js
import { panels, ascii } from 'ansimax';

// Horizontal centering only
console.log(panels.center('Hello!', { width: 30 }));
//   "            Hello!            "

// Vertical too — content fits in 5 rows
console.log(panels.center('X', { width: 5, height: 5, align: 'center' }));

// Combine with box for a centered card
console.log(panels.center(ascii.box('Hello'), { width: 80 }));
```

Exported as `centerBlock` from the main barrel (to avoid colliding with the
existing `center` text helper). The namespaced form `panels.center` works
identically.

### Added — `panels.frame(block, opts)`

Lighter alternative to `ascii.box`: draws only top/bottom decorative rules
(not full sides). Supports a centered title, padding, and custom characters.

```js
import { panels } from 'ansimax';

// Simple rules
console.log(panels.frame('Hello world!'));
// ─────────────
// Hello world!
// ─────────────

// With title + padding
console.log(panels.frame('Body content\nMore content', {
  title: 'Header',
  padding: 1,
}));
// ───── Header ─────
//
//  Body content
//  More content
//
// ──────────────────

// Custom decoration chars
console.log(panels.frame('Important!', {
  topChar: '═',
  padding: 2,
}));
```

### Added — `json.pretty` option `sortKeys`

Sort object keys alphabetically for deterministic output. Useful for diffs,
snapshots, and visual scanning of large objects.

```js
import { json } from 'ansimax';

console.log(json.pretty({ zebra: 1, apple: 2, mango: 3 }, { sortKeys: true }));
// {
//   "apple": 2,
//   "mango": 3,
//   "zebra": 1
// }
```

Recursive — applies to all nested objects. Default `false` (preserves
insertion order).

### Added — `json.pretty` option `inlineArrayMaxLength`

Arrays of primitives now render on a single line when their rendered length
is short enough (default threshold: 60 visible characters). This improves
readability significantly for typical configs:

```js
// Before v1.3.1:
{
  "tags": [
    "frontend",
    "react",
    "typescript"
  ]
}

// In v1.3.1 (default behavior):
{
  "tags": ["frontend", "react", "typescript"]
}
```

Arrays containing objects/arrays never inline regardless of length. Set
`inlineArrayMaxLength: 0` to restore the v1.3.0 always-expand behavior.

### Improved — Tests

- `+11` tests for `panels.center` + `panels.frame`
- `+15` tests for `json.pretty` `sortKeys` + `inlineArrayMaxLength`
- Total tests: 2,000+ → **~2,026** across 18 suites

### Notes

- No runtime dependencies — still zero
- No breaking changes — drop-in replacement for `1.3.0`
- `panels.center` is exposed as `centerBlock` at the top level to avoid
  conflict with the existing `center` text helper; both `panels.center` and
  `centerBlock` reference the same function

---

## [1.3.0] — Phase 4 progress: Panels + JSON pretty-print

Minor release adding **split layout primitives** and **JSON pretty-printing**.
Two new top-level modules, zero breaking changes — every 1.2.x program runs
identically.

### Added — `panels` module (split layouts)

Two composition primitives for combining already-rendered blocks:

- **`panels.vsplit(blocks, opts)`** — joins blocks side-by-side (columns).
  ANSI-aware width measurement, variable height handling, alignment, gap,
  fixed-width mode.

- **`panels.hsplit(blocks, opts)`** — stacks blocks vertically (rows).
  Width alignment, vertical gap.

```js
import { panels, ascii } from 'ansimax';

// Two columns side-by-side
console.log(panels.vsplit([
  ascii.box('Left side',  { borderStyle: 'rounded' }),
  ascii.box('Right side', { borderStyle: 'rounded' }),
], { gap: 2 }));

// Three rows stacked vertically
console.log(panels.hsplit([
  '── Header ──',
  ascii.box('Body content'),
  '── Footer ──',
], { align: 'center' }));

// Nested — sidebar + main in an app shell
const sidebar = ascii.box('Sidebar', { width: 20 });
const main    = ascii.box('Main',    { width: 40 });

console.log(panels.hsplit([
  '── Application ──',
  panels.vsplit([sidebar, main], { gap: 2 }),
]));
```

**Both functions:**
- Preserve ANSI escapes from input blocks
- Handle multi-line blocks of variable height
- Coerce invalid inputs (`gap: -5` → `0`, empty arrays → `''`)
- Compose freely with each other (panels-in-panels)

Three alignment modes (`'start'` / `'center'` / `'end'`) for both axes.

### Added — `json` module (pretty-printer)

Color-coded JSON pretty-printer for terminal display:

```js
import { json } from 'ansimax';

// Basic — colored output
console.log(json.pretty({
  name: 'ansimax',
  version: '1.3.0',
  features: ['colors', 'gradients', 'panels'],
  stats: { tests: 2000, coverage: 0.98 },
}));

// With depth limit — deep nesting collapses to {...}
console.log(json.pretty(deeplyNested, { maxDepth: 2 }));

// Limit array display — huge arrays show "... (N more)"
console.log(json.pretty(bigArray, { maxItems: 10 }));

// Monochrome for log files
console.log(json.pretty(data, { colors: false }));

// Handles circular refs gracefully
const obj = { name: 'foo' };
obj.self = obj;
console.log(json.pretty(obj));   // → { "name": "foo", "self": [Circular] }
```

**Features:**
- Color-coded by type: cyan (keys), green (strings), yellow (numbers), magenta (booleans), gray (null/undefined)
- Circular reference detection
- Depth limit with `{...}` / `[...]` collapse markers
- Array length limit with `... (N more)` marker
- String length limit with `...` truncation
- BigInt, function, symbol rendering
- ANSI auto-disabled in `NO_COLOR` / non-TTY environments
- Configurable indent (default `2`)

### Roadmap impact — Phase 4 progress

Phase 4 (Terminal UI primitives) advances from 8/15 → **10/15**:

- [x] Panels (split layouts: hsplit, vsplit) ← **v1.3.0**
- [x] JSON/YAML pretty-printing (with depth limit + collapse) ← **v1.3.0**

Still pending in Phase 4: Layouts (flexbox-style), Grid system, Markdown
rendering, Syntax highlighting, Logging integration. These come in later
1.3.x / 1.4.x releases.

### Notes

- 2 new test files: `panels.test.ts` (~25 tests), `json.test.ts` (~30 tests)
- No runtime dependencies — still zero
- No breaking API changes — pure additions
- Drop-in replacement for `1.2.8`

---

## [1.2.8] — Documentation polish

Patch release improving JSDoc and IntelliSense coverage across previously
under-documented modules. No code changes — pure documentation upgrade.

### Improved — JSDoc with runnable examples

The following functions now have full JSDoc with `@example` blocks visible
in editor IntelliSense (VS Code, IntelliJ, etc.):

**`components/` (previously 0 examples → now 4):**
- `components.table` — 3 examples (basic, custom borders, colored cells)
- `components.badge` — 3 examples (basic, custom colors, inline composition)
- `components.status` — 3 examples (basic, multiline, custom icons)
- `components.timeline` — 3 examples (basic, done/pending, custom symbols)

**`loaders/` (previously 0 examples → now 2):**
- `loader.spin` — 3 examples (basic, custom type/color, try/finally pattern)
- `loader.tasks` — 4 examples (serial, subtasks, parallel mode, error handling)

**`themes/` (previously 0 examples → now 4):**
- `themes` object — 4 examples (switching, registering, subscribing, fallback)

**`animations/` (previously 1 example → now 6):**
- `animate.typewriter` — 4 examples (basic, colored, abortable, reduced-motion)
- `animate.fadeIn` — 3 examples (basic, custom timing, abortable)

**`ascii/`:**
- `ascii.box` — 4 examples (basic, multiline, fixed-width, with color)

### Notes

- No new tests required — pure documentation changes
- No runtime dependencies — still zero
- No API changes — drop-in replacement for `1.2.7`
- IntelliSense quality dramatically improved for new users

---

## [1.2.7] — Bug fixes + robustness

Patch release focused on edge case handling, better error messages, and
defensive coding. No breaking changes — every 1.2.x program runs identically.

### Fixed

- **`ascii.fromImage()` silently accepted `width: 0`, `NaN`, `Infinity`** —
  now returns an empty string explicitly. Previously it would clamp to 1
  and produce a single-character-wide output, which was confusing:

  ```js
  // Before (v1.2.6 and earlier):
  ascii.fromImage(pixels, { width: 0 });      // → 1-char-wide output 😞
  ascii.fromImage(pixels, { width: NaN });    // → 1-char-wide output 😞

  // Now (v1.2.7):
  ascii.fromImage(pixels, { width: 0 });      // → '' (explicit)
  ascii.fromImage(pixels, { width: NaN });    // → ''
  ascii.fromImage(pixels, { width: -10 });    // → ''
  ascii.fromImage(pixels, { width: 1 });      // → still works, 1-char wide
  ```

  Same validation applies to `height` when explicitly set.

- **`ascii.figletText('', font)` returned `font.height - 1` empty lines**
  instead of an empty string. Now returns `''` immediately.

- **`ascii.fromImage()` could crash on non-rectangular grids** (rows of
  different widths) because `_resizePixels` assumed all rows had the same
  length as the first row. Now each row is sampled by its actual width,
  with missing pixels coalesced to `null` (the standard "transparent"
  marker).

### Improved — Error codes everywhere

Errors thrown by the ASCII module now carry stable `.code` properties for
programmatic catching:

| Function | Error condition | `.code` |
|---|---|---|
| `parseFiglet` | non-string / empty input | `ANSIMAX_INVALID_FIGLET_INPUT` |
| `parseFiglet` | unrecognized header | `ANSIMAX_INVALID_FIGLET_HEADER` |
| `parseFiglet` | non-positive height | `ANSIMAX_INVALID_FIGLET_HEIGHT` |
| `ascii.registerFont` | empty name | `ANSIMAX_INVALID_FONT_NAME` |
| `ascii.registerFont` | reserved name without `force` | `ANSIMAX_RESERVED_FONT_NAME` |

Error messages also include a debug snippet for `parseFiglet` header
errors (truncated at 60 chars), so you immediately see what was wrong.

### Notes

- Error message text may have changed slightly — if you were matching exact
  strings in tests, switch to `.code` checks (which are stable forever)
- All 1983 + 17 new tests pass
- No new runtime dependencies — still zero

---

## [1.2.6] — ASCII module improvements

Patch release focused on ASCII module quality and feature additions. No
breaking changes — every 1.2.x program runs identically.

### Added — 4 new built-in ramps

`ASCII_RAMPS` now includes 4 additional ramps for different aesthetic styles:

```js
import { ASCII_RAMPS, ascii } from 'ansimax';

ASCII_RAMPS.binary    // ' █'         — pure 2-char ramp
ASCII_RAMPS.dots      // ' ⠁⠃⠇⠧⠷⡷⣷⣿' — Unicode braille (sparse aesthetic)
ASCII_RAMPS.shades    // ' ⠁⠃⠇⠧⠷⡷⣷⣿█' — combined shading
ASCII_RAMPS.ascii64   // 64-char printable ASCII — non-Unicode terminals

ascii.fromImage(pixels, { ramp: 'shades' });
ascii.fromImage(pixels, { ramp: 'binary', bgColor: true });  // photo-like effect
```

### Added — `bgColor` option in `fromImage`

Render the source pixel's color as the **background** instead of the foreground.
Pairs especially well with `ramp: 'binary'` for a photo-like effect where each
character cell becomes a colored block:

```js
ascii.fromImage(pixels, {
  width: 80,
  bgColor: true,        // colors go on background
  ramp: 'binary',       // chars are spaces/blocks
});
```

Implies `color: true` — no need to set both.

### Added — `brightness` and `contrast` in `fromImage`

Pre-adjust the image's tonal range without modifying the source pixels:

```js
ascii.fromImage(pixels, {
  width: 80,
  brightness: 0.2,    // [-1, 1] — positive = lighter, negative = darker
  contrast: 0.3,      // [-1, 1] — positive = boosted, negative = flattened
});
```

Useful for tuning hard-to-read photos without re-processing the source.
Values are clamped to `[-1, 1]`. Default `0` (no change, identical to v1.2.5).

### Added — `kerning` option in `figletText`

Control horizontal spacing between FIGfont glyphs:

```js
ascii.figletText('HELLO', font, {
  kerning: 1,    // 1-space gap between each character glyph
});
```

Default `0` (touching glyphs, matches previous behavior).

### Added — Multi-line `figletText`

`figletText` now handles `\n` in input — each line renders as a separate
FIGfont block:

```js
ascii.figletText('LINE 1\nLINE 2', font, {
  lineSpacing: 1,   // 1 blank line between rendered lines
});
```

Single-line text takes a fast path (no behavior change for v1.2.5 callers).

### Improved

- Better JSDoc on `ASCII_RAMPS` with `@example` showing every ramp
- Brightness/contrast use standard photo-editing formulas (linear stretch around midpoint)
- All 1958 + 25 new tests pass

### Notes

- No new runtime dependencies — still zero
- Drop-in replacement for `1.2.5`

---

## [1.2.5] — Phase 3 closure: image-to-ASCII engine

Minor release closing the **ASCII engine roadmap (Phase 3)** with five
new capabilities. All additions are fully backwards-compatible — existing
code runs identically.

### Added — `ascii.fromImage(pixels, opts)` — image-to-ASCII converter

Convert a `PixelGrid` (from `ansimax.images`) into ASCII art. Five
features in one call:

```ts
import { ascii } from 'ansimax';

console.log(ascii.fromImage(pixels, {
  width: 80,
  ramp: 'detailed',          // 'standard' | 'detailed' | 'blocks' | 'simple' | custom string
  invert: false,
  dither: 'floyd-steinberg', // 'none' | 'floyd-steinberg'
  edgeDetect: 'sobel',       // 'none' | 'sobel'
  edgeThreshold: 40,
  color: true,               // preserve source colors
  faceMode: false,           // histogram stretch for portraits
}));
```

**Aspect-ratio aware**: terminal cells are ~2× as tall as wide, so the
output height is auto-halved to maintain visual proportion (override
with `height`).

**Zero-dependency**: input is a `PixelGrid` (one Pixel per cell). Users
of `sharp`, `jimp`, or any decoder convert their output to `PixelGrid`
once, then call `ascii.fromImage()`.

### Added — `ASCII_RAMPS` — pre-built character ramps

Four curated character ramps, ordered dark → light, exported as a
read-only object:

```ts
ASCII_RAMPS.standard   // ' .:-=+*#%@'           — balanced 10-char (default)
ASCII_RAMPS.detailed   // 70-char Paul Bourke    — max detail
ASCII_RAMPS.blocks     // ' ░▒▓█'                — looks like a real photo
ASCII_RAMPS.simple     // ' .+#'                 — minimal 4-char
```

Or pass any custom string as the `ramp` option for full control.

### Added — Sobel edge detection

Set `edgeDetect: 'sobel'` to render edges instead of luminance. Useful
for line-art effects or technical diagrams:

```ts
console.log(ascii.fromImage(pixels, {
  width: 100,
  edgeDetect: 'sobel',
  edgeThreshold: 50,    // tune for noise/detail balance
  ramp: 'blocks',
}));
```

### Added — Floyd-Steinberg dithering

Set `dither: 'floyd-steinberg'` for error-diffusion dithering. Produces
smoother tonal gradients in photos. Most useful with shorter ramps:

```ts
ascii.fromImage(pixels, {
  width: 80,
  ramp: 'simple',
  dither: 'floyd-steinberg',
});
```

### Added — Face mode

Set `faceMode: true` to apply histogram stretching ([10%, 90%] percentile
remap to [0, 255]). Boosts midtone contrast where facial features live,
producing better results on portraits:

```ts
ascii.fromImage(portraitPixels, {
  width: 60,
  ramp: 'detailed',
  faceMode: true,
});
```

### Added — Figlet (.flf) font support

Parse and render with community FIGfonts (250+ available at
[figlet.org](http://www.figlet.org/fontdb.cgi)):

```ts
import { readFileSync } from 'node:fs';
import { parseFiglet, ascii } from 'ansimax';

const fontStr = readFileSync('./standard.flf', 'utf8');
const font = parseFiglet(fontStr);

console.log(ascii.figletText('Hello!', font, {
  trim: true,
  colorFn: (t) => t,  // optional colorize
}));
```

Returns a `FigletFont` object containing the parsed glyphs. Renders
ASCII 32-126; unknown chars fall back to space.

### Added — Type exports

`AsciiRamp`, `FromImageOptions`, `FigletFont`, `FigletOptions` — all
exported from the main barrel.

### Notes

- Phase 3 of the [roadmap](docs/roadmap.md) is now **fully complete**.
- Image decoding (PNG/JPEG → PixelGrid) is intentionally **not** included;
  users pair ansimax with `sharp`/`jimp`/`pngjs` to keep zero deps.
- 1914 + 30 new tests pass.
- No new runtime dependencies — still zero.

---

## [1.2.4] — Gradient utilities + inspectability

Patch release adding gradient inspection and manipulation utilities.
No breaking changes — `createGradient()` callers from 1.2.3 continue
to work, but now have access to metadata.

### Added — `ReusableGradient` metadata

`createGradient()` now returns a `ReusableGradient` — still callable
like before, but with frozen metadata for inspection and debugging:

```ts
const fire = createGradient(['#ff5555', '#ffb86c', '#f1fa8c'], {
  easing: 'ease-in',
});

// All still callable
console.log(fire('hello'));

// New: read-only inspection
fire.stops;            // → ['#ff5555', '#ffb86c', '#f1fa8c']
fire.resolvedStops;    // → [{r:255,g:85,b:85}, {r:255,g:184,b:108}, ...]
fire.defaultOptions;   // → { easing: 'ease-in' }
```

All three properties are frozen — attempting to mutate them throws in
strict mode and silently fails in sloppy mode.

### Added — `reverseGradient()` helper

Returns a new gradient with stops in reverse order. Works with both
plain arrays and `ReusableGradient` instances. Default options are
preserved when reversing a `ReusableGradient`:

```ts
const fire = createGradient(['#ff5555', '#ffb86c', '#f1fa8c']);
const ice  = reverseGradient(fire);  // → '#f1fa8c' → '#ffb86c' → '#ff5555'

console.log(fire('warm side'));
console.log(ice('cool side'));

// Also works with plain arrays
reverseGradient(['#f00', '#0f0', '#00f']);  // → ['#00f', '#0f0', '#f00']
```

The original array / gradient is never mutated.

### Added — `presets` alias (canonical name)

Previously `presets` was exported only as `colorPresets`. Many users
referenced `presets` based on docs and got `ReferenceError`. Now both
names point to the same object:

```ts
import { presets, colorPresets } from 'ansimax';

presets === colorPresets;  // → true
```

`colorPresets` remains for backwards compatibility; new code can use
either name.

### Notes

- Coverage holds steady at ~98%.
- No new runtime dependencies — still zero.
- All 1892 + 22 new tests pass.

---

## [1.2.3] — Gradient factory + performance

Patch release adding a new performance-oriented API and refinements. No
breaking changes — every 1.2.x program runs identically.

### Added — `createGradient()` factory

A pre-resolved gradient that can be applied repeatedly to different
strings without re-parsing hex stops on every call. Significantly
faster for animation loops, frame-based rendering, and bulk colorizing:

```ts
import { createGradient } from 'ansimax';

const fire = createGradient(['#ff5555', '#ffb86c', '#f1fa8c']);

// Reuse — hex stops are pre-resolved
console.log(fire('first line'));
console.log(fire('second line'));

// Use as colorFn for ascii.banner (matches the ColorFn signature)
console.log(ascii.banner('FIRE', { colorFn: fire }));

// Per-call options still work (especially useful for animation)
for (let p = 0; p < 1; p += 0.05) {
  process.stdout.write('\r' + fire('flowing', { phase: p }));
}
```

**Performance**: hex→RGB conversion happens once at factory time. For
loops calling `gradient()` hundreds of times per frame, this can cut
gradient overhead by ~40–60% (depending on stop count).

**API surface**:
- `createGradient(stops, defaultOpts?)` returns `(text, opts?) => string`
- The returned function matches the `ColorFn` shape (compatible with
  `ascii.banner({ colorFn })`, `themes.gradient`, etc.)
- Per-call `opts` override defaults; useful for varying `phase` per frame
  while keeping the same colors/easing

### Improved

- **More JSDoc on `createGradient`** with three runnable `@example` blocks.
- All 1880 + 12 new tests pass.
- No new runtime dependencies — still zero.

---

## [1.2.2] — Quality polish

Patch release focused on API ergonomics and robustness refinements. No
breaking changes — every 1.2.x program runs identically.

### Improved

- **`animateGradient` controller is now thenable** — you can `await` it
  directly instead of `await ctrl.done`:

  ```ts
  // Before (v1.2.0)
  const ctrl = animateGradient(text, stops, { infinite: false, cycles: 1 });
  await ctrl.done;

  // After (v1.2.2) — both still work
  await animateGradient(text, stops, { infinite: false, cycles: 1 });

  // Also supports .then() / .catch() / .finally()
  animateGradient(text, stops, opts).finally(() => cleanup());
  ```

  The `.done` property remains for backwards compatibility.

- **Stable error codes for programmatic catch.** Errors thrown by the
  theme system now carry a `.code` property with the `ANSIMAX_*` prefix
  for stable programmatic filtering:

  ```ts
  try {
    themes.use('not-a-real-theme');
  } catch (e) {
    if ((e as { code?: string }).code === 'ANSIMAX_UNKNOWN_THEME') {
      // handle gracefully
    }
  }
  ```

  New codes: `ANSIMAX_INVALID_THEME`, `ANSIMAX_INVALID_THEME_NAME`,
  `ANSIMAX_UNKNOWN_THEME`. Error messages and types
  (`TypeError` / `RangeError`) are unchanged.

- **`animateGradient` is safer in sandboxed environments.** The default
  stdout-write path now checks `process?.stdout?.write` before calling
  it, so the function no longer crashes in workers, Edge runtimes, or
  embedded sandboxes that lack a writable stdout.

- **Better JSDoc on the `gradient()` function.** IntelliSense now shows
  parameter descriptions, return semantics, and three runnable
  `@example` blocks (basic, with easing, with phase animation).

- **README fix: `Easing Curves` snippet.** The v1.2.0 snippet was missing
  the `stops` variable declaration. Now copy-paste runnable.

### Notes

- 1880 + 7 new tests pass.
- No new dependencies — still zero runtime deps.
- All API additions are non-breaking and side-effect-free for existing code.

---

## [1.2.0] — Phase 2 complete: animated, eased & conic gradients

Minor release closing the **gradient engine roadmap (Phase 2)** with three
long-awaited capabilities. All additions are fully backwards-compatible —
existing `gradient()` calls work identically.

### Added — Easing curves

`gradient()` now accepts an `easing` option to control how colors are
distributed along the text. Five built-in curves plus custom functions:

```ts
gradient('hello world', ['#ff0000', '#0000ff'], { easing: 'ease-in' });
gradient('hello world', ['#ff0000', '#0000ff'], { easing: 'ease-out' });
gradient('hello world', ['#ff0000', '#0000ff'], { easing: 'ease-in-out' });
gradient('hello world', ['#ff0000', '#0000ff'], { easing: 'cubic-bezier' });

// Or pass a custom EasingFn (t → eased t, both in [0,1])
gradient('hello world', ['#ff0000', '#0000ff'], { easing: (t) => t * t * t });
```

- `linear` — even distribution (default, identical to pre-1.2.0 behavior)
- `ease-in` — concentrates colors at the end (quadratic)
- `ease-out` — concentrates colors at the start (quadratic)
- `ease-in-out` — slow at both ends, fast in middle
- `cubic-bezier` — CSS-style `ease` curve (Newton-Raphson approximated)
- Out-of-range custom easings are clamped to `[0, 1]` automatically

### Added — Phase offset (flowing colors)

`gradient()` now accepts a `phase` parameter `[0, 1)` that shifts the
gradient along the text. Combined with an animation loop, this produces
a flowing color effect:

```ts
gradient('hello', ['#ff0000', '#0000ff'], { phase: 0.5 });
// negative values wrap forward; NaN/Infinity falls back to 0
```

### Added — `animateGradient()` API

High-level API for animated gradients with proper lifecycle management:

```ts
import { animateGradient } from 'ansimax';

const ctrl = animateGradient('Loading...', ['#ff79c6', '#bd93f9', '#8be9fd'], {
  duration: 2000,
  fps: 30,
  direction: 'forward',  // or 'reverse'
  infinite: true,
});

// Later
ctrl.stop();
// Or via AbortController
const abort = new AbortController();
animateGradient('hi', stops, { signal: abort.signal });
abort.abort();
```

Returns an `AnimateGradientController` with `.stop()` and `.done` (Promise).
Supports `AbortSignal`, custom render via `onFrame`, fps cap at 60,
and direction reversal.

### Added — Conic gradients

`gradientRect()` now supports `style: 'conic'` for radial sweeps around
the center point:

```ts
import { gradientRect } from 'ansimax';

console.log(gradientRect({
  width: 30, height: 15,
  colors: ['#ff0000', '#00ff00', '#0000ff', '#ff0000'],
  style: 'conic',
  startAngle: 0,  // rotation in degrees
  dither: 'bayer',
}));
```

- `startAngle` (degrees) rotates the sweep
- Non-finite `startAngle` falls back to `0`
- Compatible with all existing options (`dither`, `braille`, `width`, `height`)

### Added — New exports

- `animateGradient` — function
- `AnimateGradientOptions` / `AnimateGradientController` — types
- `EasingName` — union type of built-in curve names
- `EasingFn` — `(t: number) => number` curve type

### Notes

- All 1848 + 30 new tests pass.
- Backwards-compatible: existing `gradient()` calls work identically.
- No new runtime dependencies.
- Phase 2 of the [roadmap](docs/roadmap.md) is now **fully complete**.

---

## [1.1.2] — maturity & robustness

Patch release focused on maturity: better error semantics, defensive
defaults, and cleaner type re-exports. No API breaking changes — every
1.1.1 program runs identically.

### Fixed

- **CI: `jest.config.js` syntax error.** The config file used `export default {}`
  (ESM syntax), which crashed in Node CommonJS context — including in
  GitHub Actions runners. Fixed by switching to `module.exports = {}` to
  match `useESM: false` in the ts-jest configuration. Tests now run
  correctly across Linux, macOS, and Windows runners.

### Improved

- **`process.setMaxListeners` defensive bump.** Ansimax modules
  (`animations`, `frames`, `loaders`, `utils/ansi`) each register
  `SIGINT` / `SIGTERM` / `exit` handlers for crash-safe cursor
  restoration. With Node's default cap of 10, hot-reload setups
  (Vite HMR, nodemon, ts-node-dev) could occasionally emit
  `MaxListenersExceededWarning`. We now bump the cap to 20 on first
  install — silently and safely, only if the current limit is lower.
  Production apps unaffected.
- **Uniform `TypeError` for theme validation.** `themes.register()`
  now throws `TypeError` for any structural / type issue (missing
  fields, non-string `name`, invalid hex), matching the rest of the
  validation surface. Previously it threw a mix of `Error` and
  `TypeError`, which made `try / catch` filtering inconsistent.
- **`themes.use()` throws `RangeError`** for unknown theme names
  (was `Error`). `RangeError` better reflects "value out of allowed
  set" semantics — same standard library convention as `Array(-1)`.
  Error message now also says "Available themes:" instead of
  "Available:" for clarity.
- **Cleaner type re-exports in the barrel.** Added a header comment
  explaining the legacy aliases (`stripAnsiColors`, `stripAnsiCodes`)
  and recommending `stripAnsi` for new code. Version string in the
  barrel header updated from the stale `v1.0.0` to `v1.1.2`.

### Notes

- All 1848 tests pass; 4 new tests cover the error-type guarantees.
- The error-type changes are technically observable via `instanceof`
  checks, but `RangeError` and `TypeError` both extend `Error`, so any
  `catch (e: Error)` block keeps working. We classify this as a
  non-breaking quality-of-life improvement.
- No new dependencies — still zero runtime deps.

---

## [1.1.1] — bug fixes + improved examples

Patch release with two bug fixes from real-world testing of v1.1.0, plus
a cleaner set of examples covering every public API.

### Fixed

- **`box()` no longer crashes with object padding.** Previously, calling
  `box(text, { padding: { x: 2, y: 1 } })` threw `RangeError: Invalid
  array length` because the code assumed `padding` was always a number.
  Now non-numeric padding falls back to the default (`1`) gracefully.
  The fix also covers `NaN`, `Infinity`, strings, and other malformed
  input.
- **`components.menu()` cursor restoration on abrupt exit.** Previously,
  killing the process while a menu was active (Ctrl+C, kill signal)
  left the terminal cursor hidden because the cleanup handler only ran
  through the normal menu lifecycle. Now `SIGINT`, `SIGTERM`, and
  `exit` events trigger an emergency cursor restoration, so the terminal
  is always left in a sane state.

### Changed — Examples

- Replaced all examples in `/examples` with a clean set covering every
  public API:
  - `01-quick-smoke.ts` — verifies major imports
  - `02-colors-gradients.ts` — color fns, gradients, `colorPresets`
  - `03-ascii-banners.ts` — banners + 6 box styles + dividers
  - `04-trees.ts` — builder + plain-data + 4 styles + algorithms
  - `05-components.ts` — tables, badges, status, timeline, etc.
  - `06-pixel-art.ts` — sprites + canvas + transforms
  - `07-animations.ts` — typewriter, fade, slide, pulse, wave, glitch
  - `08-loaders.ts` — spinners + tasks + countdown
  - `09-themes.ts` — 8 themes + listeners + isolation
  - `10-everything.ts` — comprehensive showcase
  - `all-in-one.mjs` — ESM (`import`) version, no TypeScript
  - `all-in-one.cjs` — CommonJS (`require`) version, no TypeScript
- All examples now import from `'ansimax'` (npm registry) instead of
  `'../src/index.js'`, making them copy-pasteable into user projects.
- READMEs updated with animations + loaders preview GIFs in the
  header, and an `all-ansimax.gif` showcase near the footer.

### Notes

- No API changes — `1.1.1` is a drop-in replacement for `1.1.0`.
- No new dependencies — still zero runtime deps.
- All 1848 tests still pass.

---

## [1.1.0] — comprehensive hardening + new features

A massive robustness pass across every module, plus a new `trees` module,
new API surfaces, and broader test coverage (~1700+ tests across 16 suites).

**Backwards compatibility:** 100% preserved. All existing APIs work
identically — only defensive validation, new features, and bug fixes.

---

### Added — Trees (`trees/index.ts`) — NEW MODULE

Hierarchical text renderer inspired by Rich's `Tree`.

- **Builder API** — `tree('root').add('child').add('grandchild')`. `addLeaf()` returns the parent for fluent sibling-adds.
- **Plain-data API** — `renderTree({ label, children: [...] })` accepts any plain JS object.
- **4 visual styles** — `'normal'`, `'rounded'` (╰─), `'heavy'` (┣━), `'ascii'` (`+--`). Per-node `style` override mixes styles in one tree.
- **Per-node colors** — `color: ColorFn` colorizes the label.
- **Depth-based palette** — `palette: [color1, color2, ...]` cycles colors per depth level. Per-node `color` overrides.
- **Guide-line colors** — `guideColor` colorizes the `├──`/`│`/`└──` chars separately from labels.
- **Per-node icons** — `icon: '📁'` renders before the label.
- **Multi-line labels** — extra lines align with proper continuation glyph. CRLF normalized to LF.
- **Collapsed subtrees** — `collapse: N` hides the first N children, shows `[+N hidden]`.
- **Max depth truncation** — `maxDepth` truncates deep trees, shows `[+N more]` markers.
- **Indent option** — pad the entire tree with N leading spaces.
- **`renderTreeStream(root, opts)`** — generator that yields one rendered line at a time.
- **`measureTree(root, opts)`** — `{ width, height }` for layout decisions.
- **`walkTree(root, visitor)`** — depth-first traversal with cycle detection.
- **`findInTree(root, predicate)`** — locate first matching node.
- **`countNodes(root)`** — total node count.
- **`mapTree(root, fn)`** — transform every node, returns new tree (input untouched).
- **`filterTree(root, predicate, opts?)`** — keep matching nodes with optional `prune` mode.
- **Cycle detection** — `walkTree` / `mapTree` throw a clear error on circular references instead of stack overflow.
- **Strict validation** — non-string labels coerced, null/array root rejected.

### Added — Configuration (`configure.ts`)

- **`onConfigKeyChange(key, listener)`** — subscribe to changes of a specific config key only. Listener fires with `(newValue, oldValue)`.
- **`pauseListeners()`/`resumeListeners()`** — batch multiple updates without flooding subscribers; resume flushes a single notification.
- **`withConfig(overrides, fn)`** — temporarily override config for a sync or async block, restoring previous state automatically (even on throw).
- **`strict` mode** — `configure(opts, { strict: true })` rejects unknown keys with `RangeError`; useful for catching typos in config files.
- **`DEFAULTS` exported** — `Object.freeze`d, accessible to consumers as `CONFIG_DEFAULTS`.
- **No-op detection** — `configure({})` or setting unchanged values no longer fires listeners.
- **Soft theme fallback** — uses `themes.tryUse` instead of `themes.use` so configure() doesn't throw on themes registered later.
- **Validation hardening** — `null`/array opts rejected, empty-string `theme`/`locale`/`asciiFont` rejected.

### Added — Colors (`colors/index.ts`)

- **Adaptive escape cache** — `_fgEscCache` / `_bgEscCache` packed-RGB keyed, bounded LRU (512 entries). Gradient animations now 10–50× faster on repeated colors.
- **`clearColorCache()`** exported for tests and post-level-change cleanup.
- **`registerPreset(name, stops)`** — register custom gradient presets accessible via `color.<name>`.
- **`listPresets()`** — runtime list of available presets.
- **Reserved-preset guard** — registering presets with names like `bold`, `red`, `gradient` throws with a clear conflict message.
- **Text coercion** — `color.red(42)` now returns `"\x1b[31m42\x1b[0m"` (chalk/kleur compatibility).
- **NaN/Infinity-safe RGB** — `Infinity → 255`, `-Infinity → 0`, `NaN → 0` in `clampRgb`/`clamp256`.
- **`compose` filters non-functions** — `compose(red, null, bold)` works (null silently ignored).
- **`compose` swallows extractor errors** — user fns that throw on `extractOpen` skipped.
- **`gradient` single-stop colors statically** — consistent with CSS `linear-gradient` UX.
- **`gradient` defensive** — null/undefined/empty stops return text unchanged. Non-string text coerced. Grapheme iteration preserves emoji.
- **Bare `\x1b` literal in gradient** — malformed ANSI doesn't corrupt output.

### Added — Themes (`themes/index.ts`)

- **Per-instance isolation** — `createTheme()` instances have their own registry. Registering a theme on one no longer leaks into others. Critical for multi-tenant SSR.
- **`tryUse(name)`** — tolerant theme switch returning `boolean` instead of throwing.
- **`onChange(listener)`** — subscribe to theme changes, returns unsubscribe. Errors swallowed.
- **`unregister(name)`** — remove themes, throws if removing the active one.
- **Background color helpers** — `bgPrimary`, `bgSecondary`, `bgAccent`, `bgSuccess`, `bgWarning`, `bgError`, `bgInfo`, `bgMuted`, `bgSurface`.
- **`success` color with fallback** — built-ins define it; user themes without `success` fall back to `accent`.
- **`style(name)` dynamic accessor** — `theme.style('primary')(text)` for config-driven styling. Identity fn for unknown names (no throw).
- **HEX_RE consistent** — `#` optional, matches colors module.
- **Strict validation** — `register()` rejects non-string/empty names, null/array defs, non-array gradient, short gradient (< 2 stops).
- **`BannerOpts` interface** — explicit type instead of fragile `Omit<Parameters<...>>` derivation.

### Added — Animations (`animations/index.ts`)

- **Crash-safe cursor restore** — `exit/SIGINT/SIGTERM` handlers force-restore cursor even on uncaught exceptions.
- **Reference-counted `hideCursor`/`showCursor`** — concurrent animations don't reveal the cursor early.
- **`animate.delay(ms)` helper** — compatible with `sequence`/`chain`. Pause respecting signal.
- **`animate.parallel({ timeout })`** — race steps against a timeout to prevent hangs.
- **`animate.parallel` swallows per-step errors** — one failing step doesn't reject the whole Promise.all.
- **Signal propagation** — parallel steps receive the parent signal.
- **`wave` with single color** — renders statically with that color (better UX than skip).
- **`wave` with empty palette** — renders plain.
- **`reveal` with `steps` option** — scales with text length by default (`Math.min(60, Math.max(10, len*2))`).
- **`pulse`/`glitch` final write use `safeWriteAsync`** — backpressure-aware.
- **`safeWriteAsync`/`safeWrite`** wrappers swallow stream errors.
- **Hooks errors swallowed** — `onFrame`/`onDone`/`onAbort` errors don't break the loop.

### Added — ASCII (`ascii/index.ts`)

- **Strict input validation** — `ensureString()` throws `TypeError` with clear messages for non-string text.
- **`ensureFontMap` validates type** — rejects null/array/non-object font maps.
- **`hasFont(name)`** — check if a font is registered without throwing.
- **`measure(text, font?, letterSpacing?)`** — get `{ width, height }` without paying full render cost.
- **`stream(text, { signal })`** — pre-aborted yields nothing; aborted mid-stream stops at next poll.
- **Cache key uses `\u0001` separator** — eliminates collision risk from font names containing `|`.
- **Grapheme iteration** in `renderFont` — preserves surrogate pairs and emoji.
- **`box`/`divider`/`logo` defensive** against -Infinity from `Math.max([])`, width 0, empty text.
- **`colorEachVisibleChar` bare `\x1b` literal** — non-CSI escapes emitted instead of consumed.

### Added — Loaders (`loaders/index.ts`)

- **`spin` coerces non-string text/prefix/suffix**.
- **`spin` clamps NaN interval** to default 80.
- **`progress` clamps NaN/Infinity percent** to 0.
- **`progress` empty-char fallback**.
- **`countdown(NaN)` → 0**, negative → 0.
- **`tasks(non-array)` → `[]`** instead of crash.

### Added — Frames (`frames/index.ts`)

- **Reference-counted cursor** — concurrent `play()` + `live()` + animations safe.
- **`registerCrashHandlers()`** — restore cursor on exit/SIGINT/SIGTERM.
- **`resetFramesCursorCount()`** exported for tests.
- **`play(non-array)`** — no-op controller instead of crash.
- **`play({ repeat: 0 })`** — explicit infinite loop.
- **`play({ repeat: -N })`** — negative now falls back to 1 (was infinite — dangerous on bad input).
- **`fps` capped at 60** — prevents CPU saturation with `fps: 9999`.
- **`generate` swallows per-frame errors** — one bad frame doesn't poison the sequence.
- **`generate` coerces non-string returns**.
- **`morph(steps=1)` clamps to 2** — avoids division by zero.
- **All presets defensive** — width=0 OK, NaN fallback, empty char fallback.
- **`live` with stop() idempotent** — multiple stops safe via `wasRunning` flag.

### Added — Components (`components/index.ts`)

- **`progressBar(NaN/Infinity)` → 0%** — defensive numeric inputs.
- **`progressBar` with single-stop gradient** — colors statically (consistent with `gradient()` UX).
- **`badge` SGR codes validated** — NaN fg/bg falls back to defaults.
- **`table(non-array)` → `''`**, filters non-array rows, coerces non-string cells.
- **`columns(cols<1)` clamps to default** — no longer throws.
- **`columns(non-array)` → `''`**.
- **`timeline(non-array)` → `''`**, coerces event labels.
- **`section(NaN width)` falls back to terminal cols**.
- **`status({ icon: '' })` omits icon** — coherent with `icon: null`.
- **`menu([])` returns `MENU_CANCELLED`** instead of throwing (safer for runtime data).
- **`menu(non-array)` → `MENU_CANCELLED`**.
- **`menu` cleanup symmetric** — every path that hides cursor also restores it.
- **`menu` `safeResolve` prevents double-resolve** races.

### Added — Images (`images/index.ts`)

- **All numeric inputs clamped** — `MAX_DIMENSION = 10000` prevents OOM on `Infinity`.
- **`renderPixelArt(non-array)` → `''`** instead of crash.
- **`ensurePixelGrid`** filters malformed rows.
- **`flipHorizontal`/`flipVertical`/`rotate90` defensive** — non-array input returns `[]`.
- **`gradientRect` validates colors array** — clear errors for empty/all-invalid.
- **`gradientRect` single-stop renders solid fill** — better UX.
- **`gradientRect(Infinity width)` clamps** to MAX_DIMENSION.
- **`createCanvas(NaN/0)` → 1×1**.
- **`createCanvas(Infinity)`** clamps to MAX_DIMENSION.
- **`canvas.set/get` reject non-finite coords** as no-op.
- **`canvas.drawRect/Circle/Sprite` defensive** against NaN, negative dims, non-array sprites.
- **`canvas.pixels` getter returns deep clone** — callers can't mutate canvas state.
- **`canvas.print` with try/catch** — stream torn down doesn't crash.
- **ANSI cache LRU bounded** at 1024 entries — survives massive color counts.
- **`Pixel` and `PixelGrid` exported** for typed consumers.

### Added — Utils (`utils/ansi.ts`)

- **`OSC`, `ST`, `BEL` constants** exported.
- **`setTitle(text)`** — set terminal window title (OSC 2). Control chars stripped.
- **`link(text, url)`** — clickable hyperlink (OSC 8). Supported in iTerm2, Terminal.app, WezTerm, Kitty, modern xterm.
- **`bell()`** — terminal bell.
- **`cursor.position()`** — query position (CSI 6n).
- **`cursor.nextLine()`/`prevLine()`** — line-aware navigation.
- **`screen.clearAll()`** — alias for `clear()`.
- **`DEFAULT_TERM_COLS = 80`, `DEFAULT_TERM_ROWS = 24`** exported.
- **`writeAsync({ timeout })`** option — prevents infinite hangs on broken streams.
- **`OutputBuffer.pushIf(cond, str)`** — conditional append.
- **`detectColorSupport`** improved — TERM truecolor/24bit detection, 256 substring match, rxvt support, try/catch around `os.release()`.
- **All numeric inputs clamped** — `cursor.up(NaN)` → min=1, `fgRgb(Infinity, ...)` → 0.
- **`ensureString` coercion** — all writes accept any input.
- **`sleep(NaN/negative)` clamped** to 0.

### Added — Utils (`utils/helpers.ts`)

- **`once(fn)`** — invoke a function exactly once.
- **`escapeRegex(str)`** — escape regex metacharacters.
- **`safeJson(value, indent?)`** — JSON.stringify handling BigInt and circular references.
- **`padBoth(str, width, ch?)`** — pad both sides equally, Unicode-aware.
- **`nextTick(cb)`** — `setImmediate` fallback to `setTimeout(0)`.
- **`memoize` with `{ keyFn }` option** — multi-argument memoization.
- **`onResize` with implicit throttle (50ms default)** — coalesces rapid resize events.
- **`debounce` with `maxWait` option** — guarantees invocation within window.
- **`diffLines` with `type: 'added' | 'removed' | 'changed'`** — richer damage tracking.
- **`gradientColor` auto-clamps `t`** — values outside [0,1] clamped automatically. NaN → 0.
- **`stripAnsi`/`visibleLen` defensive** against non-string inputs.
- **`termSize` validates** cols/rows > 0.

---

### Test infrastructure

- **~1700+ tests across 16 suites**, all green.
- Coverage: ~98% statements, ~95% branches, ~99% functions, ~99% lines.
- All test files use `FORCE_COLOR=3` + `resetColorSupportCache()` in `beforeEach` for isolation.
- New test isolation helpers exported: `resetCursorRefCount`, `resetFramesCursorCount`, `resetLoaderCursorCount`, `clearAnsiCache`, `clearThemeColorCache`, `clearColorCache`, `clearRenderCache`, `resetConfig`.

### Examples

6 production-grade examples in `/examples`:

- `01-cli-installer.ts` — npm-create style installer (banner + hierarchical tasks + status icons + summary box).
- `02-live-dashboard.ts` — real-time dashboard (frames.live + service table + gradient bars + onResize + SIGINT cleanup).
- `03-pixel-art-game.ts` — bouncing rocket sprite (canvas + alpha blending + sunset gradient + FPS counter + drift-corrected loop).
- `04-interactive-deploy.ts` — interactive menu + multi-select + loader.multi + createTheme + onConfigChange.
- `05-tree-visualizations.ts` — filesystem + dependency + JSON + decision trees (4 scenarios, walk + measure bonus).
- `06-everything-together.ts` — comprehensive showcase touching every module (NEW).

---

## [1.0.0] — initial release

- Core modules: `color`, `animate`, `ascii`, `loader`, `frames`, `components`, `themes`, `images`, `configure`.
- TypeScript types exported.
- Adaptive color rendering (NO_COLOR / FORCE_COLOR / TTY detection).
- AbortSignal support across all blocking APIs.
- 750+ tests, 85%+ coverage.

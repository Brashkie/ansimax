# Ansimax — Release notes

Every release, with the worked examples that came with it. The terse,
machine-readable history is in [CHANGELOG.md](../CHANGELOG.md).

[← Back to the README](../README.md)

---


### v1.15.2 — One way to draw again, and a deep clean

The first phases were gone through again, by running them on a simulated terminal with text
of every kind. What draws over itself was where most of it was wrong: each animation, loader
and prompt had its own way of going back to the start, and most counted lines and not rows.
They share one now.

```js
import { animate, asciiTable } from 'ansimax';

await animate.fadeIn('Two lines,\nand both of them fade in', { duration: 300 });
console.log(asciiTable([
  ['Step', 'Notes'],
  ['Build', 'compiles\nand bundles'],
  ['日本語', 'lines up too'],
]));
```

**Fixed, all published before.** Animations and spinners with several lines, or wider than
the terminal. Menus taller than it. Line breaks in the cells of a table. Emoji taken apart by
gradients. Labels in Chinese, Japanese or Korean out of line. Sizes that hung the process.
The whole list is in the [CHANGELOG](../CHANGELOG.md).

**Faster.** `createImage` draws between 2.9 and 4.7 times faster, by how it is drawn, and
`decodeGIF` takes a quarter less.

**To watch when upgrading.**

- `animate.fadeOut` takes its text away when it ends. It used to leave it there, dim.
- With `newline: false`, an animation leaves the cursor at the end of its text.
- `loader.progress` is cut to the width of the terminal.
- `gradient` drops the escapes of its text unless `preserveAnsi` is `true`.

---

### v1.15.1 — Anime, letters that move, and five new widgets

<img src="../media/tui-awakening.gif" alt="Kaede opens her eyes" width="640"/>

Everything `createStage` draws can have eight pixels to a character instead of two. The same
scene, sharper, or made of letters:

```js
import { createStage } from 'ansimax';

const moon = createStage({
  mode: 'ascii',           // blocks · fine · ascii · braille
  width: 24,
  height: 24,
  draw: (pixels) => pixels.disc(12, 12, 9, 0xffd9a0),
});
console.log(moon.spec.view({ width: 12, height: 6 }).join('\n'));
```

Five widgets that were not there, each with its picture and its code in **[the widgets guide](widgets.md)**:
`createImage`, `createBanner`, `createDialogue`, `createKanban` and `createActivity`.

Your own animations play with one line:

```bash
node node_modules/ansimax/examples/arcade/play.mjs cat.gif             # PNG, JPEG or GIF
node node_modules/ansimax/examples/arcade/play.mjs photo.png ascii
node node_modules/ansimax/examples/arcade/play.mjs film.mp4 ascii         # any video, if ffmpeg is installed
```

**Fixed, all published before.** The last letter of a `gradient` came out in its first
colour. `loader.tasks` wiped each task as the next one began, put its tick twice, and with
`parallel: true` wrote them all on one row. All of it turned up when the old captures were
taken again.

**To watch when upgrading.** `loader.tasks({ parallel: true })` says each task when it ends,
and no longer when it begins.

---

### v1.15.0 — Games, pages of widgets, tables that scroll sideways, and documents

<img src="../media/tui-trailer.gif" alt="Games, landscapes and effects in a terminal" width="640"/>

`createStage` puts pixels that move in an application: thirty frames a second, with keys.
Five games, four landscapes and six effects made with it come in the package:

```bash
node node_modules/ansimax/examples/arcade/index.mjs
```

How to write one is in **[arcade.md](arcade.md)**.

<img src="../media/tui-documents.gif" alt="Reading documents that link to each other" width="640"/>

A tab can hold widgets now, not only text:

```js
import { createInput, createProgressBar, createTabs } from 'ansimax';

const name = createInput({ placeholder: 'name' });
const upload = createProgressBar({ total: 200, eta: true });

const tabs = createTabs({
  tabs: [
    { id: 'form', title: 'Form', content: name.spec },
    { id: 'jobs', title: 'Jobs', content: { padding: 1, children: [upload.spec] } },
    { id: 'help', title: 'Help', content: () => 'plain text works too' },
  ],
});
tabs.select('jobs');
console.log(tabs.value);   // jobs
```

A table wider than the screen scrolls, and what matters stays in place:

```js
import { createDataTable } from 'ansimax';

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const table = createDataTable({
  width: 40,
  fixedColumns: 1,
  fixedRows: 1,
  columns: [
    { key: 'shop', title: 'Shop', width: 8 },
    ...months.map((m) => ({ key: m, title: m, width: 8, align: 'right' })),
  ],
  rows: [
    { shop: 'Total', Jan: 900, Feb: 950, Mar: 990, Apr: 1010, May: 1100, Jun: 1200 },
    { shop: 'Lima', Jan: 500, Feb: 520, Mar: 550, Apr: 560, May: 600, Jun: 650 },
  ],
});
table.scrollToColumn('Jun');
console.log(table.firstColumn);   // Apr
```

And `createMarkdownViewer` reads documents that link to each other, with a way back
and a table of contents. All of it, with pictures, is in
**[the widgets guide](widgets.md)**.

**Fixed.** In 1.14.1, columns past the edge of a table could not be reached at all;
`createMarkdownView` cut paragraphs at its edge instead of folding them; and a heading
that repeated a word of the text before it was given the wrong row.

**Faster.** A table of 60 columns draws in 41 µs, from 315: only the columns on screen
are worked out.

**To watch when upgrading.** With no `height`, `createMarkdownView` fills its box
instead of taking 20 rows, and it folds text; `render: { wrap: false }` leaves it as it
was. In a table that does not fit, `←` and `→` now scroll it.

---

### v1.14.1 — Every widget, in colour, and pictures to prove it

<img src="../media/tui-dashboard.gif" alt="A dashboard in the terminal" width="720"/>

A theme is one word now, and it reaches every widget:

```js
import { createApp, createDirectoryTree } from 'ansimax';

const files = createDirectoryTree({ path: '.' });
await createApp({ styles: 'nord', root: files.spec }).done;
```

A widget that is told something draws itself again, so this works with no key
pressed in between:

```js
import { createDigits, createPilot } from 'ansimax';

const clock = createDigits({ value: '1' });
const pilot = createPilot({ width: 10, height: 3, root: clock.spec });
const before = pilot.text();
clock.set('2');
await pilot.settle();
console.log(pilot.text() !== before);   // true
pilot.stop();
```

**If you use the TUI or the prompts, upgrade for the fixes.** These were in 1.14.0:

| in 1.14.0 | now |
|---|---|
| a widget changed from a timer was seen at the next key | it is drawn |
| the process stayed alive after the application or the last prompt | it ends |
| tables, trees and the editor showed no cursor | they do |
| they were ten rows tall, whatever their box | they fill it |
| `onMount` ran only for what was there at the start | it runs when a node comes and goes |
| a toast stayed until something redrew | it goes when its time is up |
| `npm run verify` failed on Windows | it runs |

New: folders, JSON, bytes, differences, a calendar, lists of any node, a spinner, a
title bar and a placeholder; an editor that highlights 14 languages; fields that
suggest and validate; tooltips; and `frameToSvg`, which turns a frame into a
picture. Each with its image and code in **[the widgets guide](widgets.md)**.

Measured against 1.14.0: `sliceAnsi` on a coloured line 119 → 3.3 µs, and the width
of CJK text 25.6 → 0.4 µs. A key in a highlighted file of 1,056 lines costs 32 µs;
reading the file again would cost 2,237.

---

### v1.14.0 — Cells, grids, and widgets that work where you put them

The base of the renderer is new. A frame used to be strings, and a string that
holds colour has no columns; now it is one glyph and one style per cell, in
typed arrays. That made it correct, and then it made it fast.

**If you use the TUI, upgrade for the fixes.** These were in 1.13.0:

| in 1.13.0 | now |
|---|---|
| a change after a colour landed in the wrong column — 385 of 400 random coloured frames came out wrong on a real terminal | 0 wrong in 18,000 |
| `count: 10` → `count: 9` left `count: 90` on screen, and rows that went away stayed | cleared |
| a widget in the tree ignored the keyboard, and a click changed its value but not the screen | works by being in the tree |
| `✓ ✔ ✗ ★ ⚠ ❯ ❤` measured two columns; terminals draw one, so every table with a `✓` was crooked | measured from Unicode's own data |
| two `'1fr'` panels beside a fixed one came out 35 and 13 | 24 and 24 |
| wrapping Japanese or Chinese repeated characters at the line break | does not |
| dragging a `createSplit` divider lost the first step of the drag | does not |

```js
import { createPilot, createSelect, createInput } from 'ansimax';

const theme = createSelect({ id: 'theme', options: ['nord', 'dracula'], value: 'nord' });
const name = createInput({ id: 'name', placeholder: 'name' });

const pilot = createPilot({
  width: 40, height: 6,
  root: {
    layout: 'grid', width: 40, height: 6, gap: 1,
    grid: { columns: [16, '1fr'], rows: ['1fr'], areas: ['side main'] },
    children: [
      { area: 'side', border: 'rounded', title: 'theme', children: [theme.spec] },
      { area: 'main', border: 'rounded', title: 'you', children: [name.spec] },
    ],
  },
});

pilot.press('down', 'down', 'return');
pilot.click('name');
pilot.type('Ada ✓');
console.log(pilot.text());
pilot.stop();
```

```
╭ theme ───────╮ ╭ you ────────────────╮
│ dracula    ▾ │ │Ada ✓                │
│              │ │                     │
│              │ │                     │
│              │ │                     │
╰──────────────╯ ╰─────────────────────╯
```

**Layout.** `layout: 'grid'` with named areas, spans and `auto` tracks;
`float`, for what goes over the rest; containers that clip and scroll, with a
scrollbar. **Widgets.** `createButton`, `createInput`, `createMaskedInput`,
`createSelect`, `createOptionList`, `createSelectionList`, `createCollapsible`,
`createScrollView`, `createSwitcher`, `createMarkdownView`, `createLink`,
`createDigits`, `createRule`, `createProgressBar`, `createLiveSparkline`,
`createKeyHints`. **Testing.** `createPilot` types, clicks, drags and pastes
through the real input path, and reads back the real frame.

**Speed**, against 1.13.0. Forty bordered panels on 200×50, microseconds a
frame, median, each in its own process:

| | 1.13.0, Node | **1.14.0, Node** | 1.14.0, Bun |
|---|--:|--:|--:|
| one panel changes | 964 | **49–63** | 41–44 |
| every panel changes | 1,209 | **96–102** | 91–94 |
| list of 200 rows, scrolling | — | **94–96** | 76–77 |
| list of 2,000 rows, scrolling | — | **284–295** | 197–202 |
| bytes, one panel | 38 (and wrong) | **58** | 58 |
| bytes, every panel | 810 (and wrong) | **852** | 852 |

The script is `bench/compare/dashboard-ansimax.mjs`.

**The algorithms behind it**

- *Which cells to rewrite.* Crossing an unchanged gap by writing or by moving
  looks like a shortest-path problem once styles have a price. It is not: the
  run after a gap ends in its own style whichever way the gap was crossed, so
  each gap can be decided alone. The tests check it against a dynamic program.
- *Which rows to repaint.* A row depends on the nodes that cover it and nothing
  else, so repainting only damaged rows is exact. 40,000 random frames, grids
  and scrolling included, were cell for cell what painting from nothing gives.
- *Sharing space.* Water-filling, which is exact, in place of a simplex, which
  minimises the wrong thing. 30.4 → 1.3 µs.
- *QR masks.* Thirty-two modules at a time: 3.8x to 4.9x faster, and 0 of
  22,911,360 modules different from 1.13.0.

```
jest               5,460 tests / 72 suites
coverage           100% statements · functions · lines
verify:algos       1,718,728 comparisons vs 1.12.2, 0 unexplained
```


### v1.13.0 — Boxes first, then content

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

---

### v1.12.2 — One cursor, one box, one tree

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

#### Fixed — a spinner revealed the cursor an animation still wanted hidden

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

#### Fixed — nine process listeners restoring one cursor

A fourth copy of the crash-handler block lived in `utils/ansi.ts`, and that
one already runs on the first `hideCursor()`. So the three modules were
installing a second, identical set on top of handlers that were already there.
Measured, after a spinner and a frame playback:

```
1.12.1   exit=3  SIGINT=3  SIGTERM=3
1.12.2   exit=1  SIGINT=1  SIGTERM=1
```

Node starts warning at eleven.

#### Changed — the tree widget draws the connectors the renderer draws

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

#### Changed — one box-drawing table, not three

`ascii/table.ts`, `components/index.ts` and `ascii/shapes.ts` each carried the
glyphs. The first two held the same four styles under different key names
(`ml` for `teeRight`, `cx` for `cross`), which is why the literal comparison
could not see it and the value comparison could. They also **disagreed on
which styles exist**: `components` had no `ascii` border, so the same library
could draw an ASCII table and not an ASCII panel, and nobody decided that.

`utils/box-chars.ts` holds all six styles and the full junction set. Every
module's own style union is unchanged — widening a public surface is a
decision for another release, not a side effect of removing a copy.

#### Cleaned up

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

#### Verification

```
tsc, biome                 clean, 177 files
jest                       5,143 tests / 65 suites
coverage                   100% statements, functions, lines
verify:docs                examples, links, documented outputs, claims
find-duplication           17 -> 4, all four triaged with a reason
verify:algos               1,718,624 comparisons vs 1.12.1, 0 differing
```

---

### v1.12.1 — The input layer: three bugs, and the protocol that ends them

A patch release that began as "add the kitty keyboard protocol" and turned up
three defects in 1.12.0 on the way. Each was found by *running* the thing
rather than reading it, and each had been shipped.

`npm run verify:algos` compares this build against the published **1.12.0**
over **1,696,960** inputs and reports zero differing — including every key
the old build recognized, and every one of 18 bindings against each of them.
It also reports the fix as a number: **1,127 inputs that 1.12.0 called
`unknown` now parse.**

#### Fixed — a 50-line paste ran as 50 commands

`splitSequences` is stateless, and a terminal does not promise that one
`data` event holds whole sequences. Nothing asked for bracketed paste, so
pasted text arrived as the keys it looks like:

```
paste 3 lines, before   unknown, l,i,n,e,a,1, return, ..., unknown   (3x Enter)
paste 3 lines, after    one paste event, text 'linea1\nlinea2\nlinea3'
```

In a list that activated three rows. In an editor it ran three commands.

#### Fixed — a held arrow key typed a capital A into your document

The same statelessness, and the worse of the two. Split a sequence across
chunks — a held arrow, a fast drag, a full pipe buffer — and the old decoder
reported `unknown` for the `\x1b[` half and then **the letter `A`** for the
rest:

```
chunk '\x1b['  ->  unknown        chunk 'A'  ->  the letter A
```

#### Fixed — no emoji could be typed at all

`parseKey` tested `sequence.length === 1`, and an astral code point is two
UTF-16 units. Every emoji, every rarer CJK ideograph and every musical
symbol parsed as `unknown`, so a text field silently dropped it. Verified
against 1.12.0: `parseKey('😀').name` was `'unknown'`, and is now `'😀'`.

#### `createInputReader` — the piece all three needed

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

#### Added — the kitty keyboard protocol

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

#### Fixed — `trapsFocus` was a declaration nobody read

`createModal` has declared `trapsFocus` since 1.12.0 on the stated grounds
that the focus ring belongs to the application. The application never looked
at it: `grep trapsFocus src/tui/app.ts` returned nothing, so Tab inside an
open dialog walked straight into the form behind it.

The app now honours it, innermost trap first, and ignores a trap with nothing
focusable inside — Tab doing nothing at all is the worse failure. Closing a
trap **puts focus back where it was**, through nested dialogs in order, which
is what every toolkit does and what 1.12.0 did not.

#### Fixed — focus pointed at nodes that had left the tree

`app.focused()` kept naming a node after it was gone, and the next Tab
started over from the top. Focus now moves to the nearest survivor, forward
through the previous ring and then backward, so closing a row leaves focus
on its neighbour. `NodeSpec` gains `onFocus` and `onBlur`, which the render
pass cannot replace: `focused` in `ViewContext` says what is true now, not
that it just changed.

#### Added — `createTree`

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

#### Added — synchronized output and focus reporting

Each frame is wrapped in `?2026` so a terminal that supports it shows the
frame whole instead of mid-redraw; one that does not ignores the markers.
A frame that changed nothing emits nothing, markers included.
`onFocusChange` asks for `?1004` and tells an app when its window lost focus,
so it can stop animating what nobody is looking at.

#### Cleaned up

`splitForMouse` and `isMouseReport` are gone from `app.ts` — the reader
classifies a mouse report itself, so the app no longer re-tokenizes the chunk
to find them. `matchKey` and the keymap's canonical form now share one
binding parser instead of two copies that drifted the moment one learned a
new modifier. `createTree` grew the same three-line "put the selection back"
block in three methods and it is one `restructure()` now.

#### Verification

```
tsc, biome                 clean, 172 files
jest                       5,133 tests / 64 suites
coverage                   100% statements, functions, lines
verify:docs                example blocks, links, claims
verify:algos               1,696,960 comparisons vs 1.12.0, 0 differing
```

---

### v1.12.0 — Phase 15 closed: interaction, widgets, and a 64x frame

The release that makes ansimax something you build an app *in* rather than
with. Phase 15's nine items are done, and the measurement that mattered most
was not in any of them.

Every figure below was taken in one process with the two builds interleaved,
best of five, against the published **1.11.2**. `npm run verify:algos`
compares the two over **422,923** inputs — every code point in the BMP
through seven width functions, alignment, palettes, Sixel, QR symbols module
by module, stylesheet resolution, pipeline order — and reports zero
differing.

#### A single `─` was costing 62.7% of every frame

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

#### Phase 15 — interaction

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

#### Phase 15 — the widgets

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

#### Phase 13 — a pipeline was re-deriving its own order every run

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

#### Phase 12 — Lloyd refinement for the palette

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

#### Measured and REJECTED — do not retry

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

#### Cleanup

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

#### Tests

5,006 tests across 62 suites, 100% of statements, functions and lines.

---

### v1.11.2 — Phases 11 to 14 improved, and three plans the profile refused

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

### v1.11.0 — Phases 13 and 14 closed, springs solved instead of stepped

> The full entry, with every measurement, is in
> **[the release notes](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.md)**.

<details open>
<summary><strong>🌊 The spring was running 22% fast — and nobody could have seen it</strong></summary>

A spring is one differential equation, and this library used to integrate it
at a fixed 1/240 s step, advanced by however many steps fit each frame. The
frame interval never divides the timestep, so the accumulator always over-ran —
by a different amount at each frame rate:

```
fps   frame   steps   simulated   real    speed
30     33ms       8     33.33ms   33ms   1.010x
60     17ms       5     20.83ms   17ms   1.225x   ← the default
120     8ms       2      8.33ms    8ms   1.042x
```

The error was not monotone in the frame rate, so no amount of tuning the
config would have found it. `springAt` is the closed form instead — three
regimes by damping ratio, each exact — checked against RK4 integration of the
same equation at `dt = 1e-5` and agreeing to **2.8e-13 relative**.

```js
import { springAt, springDuration, createSpring, springTerms } from 'ansimax';

const motion = { from: 0, to: 100, config: { stiffness: 170, damping: 26 } };

springAt(0.1, motion).position;   // 37.513   — the exact state at 100 ms
springDuration(motion);           // 1278     — known before it starts
springTerms(motion.config);       // { regime: 'under', zeta: 0.9971, ... }

// A value chasing a target that keeps moving, in one continuous curve
const offset = createSpring({ from: 0, to: 0, config: { stiffness: 210, damping: 20 } });
offset.target(40, 0);
offset.value(120);                // 25.3675  — velocity carried across a retarget
```

A frame that arrives 3 ms late is now drawn 3 ms along the real curve instead
of two extra ticks along an approximate one. That is the difference between a
stutter and a lurch.

</details>

<details>
<summary><strong>🔎 Ranking that can see an abbreviation</strong></summary>

`cfg` is edit distance 0 from `config.json`, from `.eslintrc.cfg` **and** from
`scaffolding.ts`, so the order was whatever the array happened to be. What
separates them is where the letters land — consecutively, at a word start,
after a separator, at a camelCase hump — which is an alignment problem, solved
by Gotoh's affine-gap dynamic program.

```js
import { fuzzySearch, alignScore, alignPositions } from 'ansimax';

const files = ['scaffolding.ts', '.eslintrc.cfg', 'config.json', 'src/configure.ts'];

fuzzySearch('cfg', files).map((r) => r.value);
// ['.eslintrc.cfg', 'config.json', 'scaffolding.ts', 'src/configure.ts']

fuzzySearch('cfg', files, { rank: true }).map((r) => r.value);
// ['.eslintrc.cfg', 'config.json', 'src/configure.ts', 'scaffolding.ts']

alignScore('cfg', 'config.json').score;      // 51
alignScore('cfg', 'scaffolding.ts').score;   // 39
alignPositions('cfg', 'config.json');        // [0, 3, 5]  — for highlighting
```

Filtering is unchanged: a candidate is kept on edit distance, so typo
tolerance is not traded for this. Validated against exhaustive enumeration of
every possible landing — **4,010 cases, every score exact and every position
optimal** — which found a consecutive bonus that never fired and a traceback
that returned a valid alignment instead of the best one.

</details>

<details>
<summary><strong>🔧 Devtools: which nodes redrew for nothing</strong></summary>

"A write redraws exactly what it should" is a claim about something invisible.
`createInspector` compares successive layouts and counts, per node, renders
against *changes* — the gap between them is the waste.

```js
import { createInspector, layoutTree, signal } from 'ansimax';

const count = signal(0);
const root = {
  layout: 'rows',
  children: [
    { id: 'header', view: () => 'Dashboard' },
    { id: 'counter', view: () => `count: ${count.get()}` },
  ],
};

const devtools = createInspector();
devtools.record(layoutTree(root, { width: 40, height: 10 }, null));
count.set(1);
const report = devtools.record(layoutTree(root, { width: 40, height: 10 }, null));

report.changedNodes.map((n) => n.path);   // ['counter']
report.wasted.map((n) => n.path);         // ['root', 'header']
console.log(devtools.render());
```

```
frame 2 · 3 nodes · 1 changed · 2 redrew the same
  root  0/2
    header  0/2
●   counter  1/2
```

It observes rather than instruments: no hooks into `signal`, nothing that
changes what it measures. "Changed" means the node's own text changed, not its
size — `count: 0` and `count: 1` are the same width, and a size-only check
would have missed every digit.

</details>

<details>
<summary><strong>🎨 Scoped styles with the browser cascade</strong></summary>

```js
import { createStyleSheet } from 'ansimax';

const sheet = createStyleSheet({
  '*': { color: '#cdd6f4' },       // every node
  heading: { bold: true },          // a type
  '.muted': { dim: true },          // a class
  '#total': { color: '#a6e3a1' },   // one node
  'row:focus': { inverse: true },   // a state
});

sheet.resolve({ type: 'heading' });
// { color: '#cdd6f4', bold: true }

sheet.resolve({ type: 'heading', id: 'total', classes: ['muted'] });
// { color: '#a6e3a1', bold: true, dim: true }   — the id wins the colour

sheet.explain({ type: 'heading', id: 'total' });
// ['*', 'heading', '#total']   — for when the cascade surprises you
```

`id` over class over type over `*`, ties to the rule declared last. `color`,
`bg` and `dim` inherit; `bold`, `italic` and `underline` do not, because a bold
panel should not make every label inside it bold.

</details>

<details>
<summary><strong>🧩 Plugin discovery, and ⚡ a 2x faster compressor</strong></summary>

`discoverPlugins` finds installed packages that declare themselves, reads what
they contribute, and says which are unusable and why. **Discovery reads; it
does not execute** — `loadPlugin` is a separate, deliberate call, because a
function that scanned `node_modules` and ran what it found would be a
supply-chain hazard dressed as a convenience. The filesystem is injected, so it
works over anything that can list names and return text.

The compressor's bottleneck turned out not to be where the notes said. A
profile put LZ77 at 11% and the block planner at 13%, while `bytes.push` and
the final `new Uint8Array(array)` conversion came to about **29% with the
collector included**. The sink is a growable typed array now, and Huffman codes
are stored bit-reversed so a nine-bit code is one call instead of nine:

```
deflate/scanlines-48k   1321 → 744 µs   1.78x
deflate/text-18k         550 → 255 µs   2.16x
deflate/level-9         1561 → 685 µs   2.28x
```

**Byte-identical over 6,419 streams** against the published 1.10.4, every one
accepted by `node:zlib`.

</details>

<details>
<summary><strong>📄 Context for a reader that is not a person</strong></summary>

A new **`llms.txt`** at the repository root (removed in December 2026): what the library is,
how it is arranged, what it believes, the algorithms it is built on, and where
to look — the whole shape at once, for an AI reading the repository rather than
a person scrolling a page.

</details>

4,767 tests across 58 suites, 100% of statements, functions and lines,
`biome ci` at zero warnings.

---

### v1.10.4 — Scrolling, axes, and a correctness fix that stopped costing anything

- 🖥️ **Phase 9: let the terminal do the scrolling** — a damage-tracked redraw
  emits the rows that changed, which is right for a dashboard and wrong for a
  log: scroll a 40-row list by one line and *every* row differs, so the diff
  rewrites all forty while thirty-nine are already on screen one row up.
  `renderFrame(prev, next, { scroll: true })` recognizes that and has the
  terminal move them — **228,922 → 19,800 bytes over 200 frames of an 80x40
  log, 11.6x fewer**. Recognition is a vote: every row of `next` that also
  occurs in `prev` nominates the shift that would carry it there, and rows too
  common to be evidence abstain. The decision is a byte count, not an
  argument — both renderings are priced and the shorter one is returned, so a
  frame that did not scroll is never made larger. Verified by replaying the
  emitted bytes through a VT that models `DECSTBM` and `SU`/`SD`: 4,320 frame
  transitions, with and without CJK and emoji, every screen equal to the frame
  asked for

```js
import { renderFrame } from 'ansimax';

const prev = Array.from({ length: 6 }, (_, i) => `line ${i} — something different ${i * 31}`);
const next = prev.slice(1).concat(['line 6 — something different 186']);

renderFrame(prev, next).length;                   // 97 bytes — six rows rewritten
renderFrame(prev, next, { scroll: true }).length; // 51 bytes — one row and a scroll
// \x1b[1;6r\x1b[1S\x1b[r … the band, the slide, the margins back
```

- ⚡ **Phase 9: the v1.10.3 width fix now costs less than nothing** — v1.10.3
  fixed a real bug (a run after a wide glyph landed a column out) and the fix
  measured display width, which cost 1.75x. It does not have to: in a row of
  plain ASCII no glyph is two columns wide and none is zero, so an index
  already *is* a column — and that is the common case, not a rare one. Both
  `diffRow` and `renderFrame` now test for it in one pass. **18.9 µs against
  51.1 µs in v1.10.3, and 29.1 µs in the v1.10.2 that was wrong** — faster
  than the broken version, and byte-identical to v1.10.3 over 90,000 random
  rows and 48,000 frames
- 🧮 **Phase 9: the greedy run merge was already optimal** — brute force over
  all 2ⁿ merge choices on 24,000 random rows in four cost models found not one
  case where the greedy answer cost a byte more than the best one, so the code
  did not change. The cost model moved into one shared function, which is what
  keeps the fast and measured paths from disagreeing, and the proof is recorded
  beside it
- 📊 **Phase 10: an axis, and the algorithm that chooses its numbers** — every
  chart drew its data and left the reader to guess the scale. The interesting
  half of closing that is choosing the numbers: "round numbers near the data"
  is four rules in competition, because `0 25 50 75 100` is simpler than
  `0 20 40 60 80 100` and worse if the data stops at 82. `axisTicks` is
  **Talbot, Lin & Hanrahan's extended Wilkinson algorithm** (2010) — the
  labelling R's `pretty`, ggplot and d3 all reach for. Each candidate is scored
  `w·(simplicity, coverage, density, legibility)`; the candidate space is
  infinite, so the search is ordered so each component's maximum is known
  before descending and a branch that cannot win is cut. 2.7 µs, and validated
  against an exhaustive walk of the whole candidate box in all three modes

```js
import { axisTicks, lineChart } from 'ansimax';

axisTicks(0, 82).ticks;                            // [ 0, 20, 40, 60, 80 ]
axisTicks(0, 82, { bounds: 'contain' }).ticks;     // [ 0, 30, 60, 90 ]
axisTicks(1000, 9412, { bounds: 'inside' }).ticks; // [ 1000, 3000, 5000, 7000, 9000 ]

const data = Array.from({ length: 30 }, (_, i) => 50 + 40 * Math.sin(i / 4));
console.log(lineChart(data, { width: 30, height: 6, axis: true }));
```

```
   │⠀⠀⠀⢀⠤⠒⠉⠉⠢⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡠
80 ┤⠀⢀⠔⠁⠀⠀⠀⠀⠀⠈⠢⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡠⠊⠀
60 ┤⡠⠊⠀⠀⠀⠀⠀⠀⠀⠀⠀⠘⢄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡔⠁⠀⠀
40 ┤⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⢢⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⠎⠀⠀⠀⠀
20 ┤⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠑⠢⡀⠀⠀⠀⠀⠀⠀⡔⠁⠀⠀⠀⠀⠀
   │⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠢⢄⣀⣀⠔⠊⠀⠀⠀⠀⠀⠀⠀
   └──────────────────────────────
```

  `withAxes` frames any plot body, with an x rule and optional gridlines that
  fill only blank cells — a space, or the empty Braille cell above — so they
  pass *behind* the data, stepping over escape sequences so a coloured chart
  keeps its colours. `axis: true` is wired into `lineChart`, `areaChart` and
  `scatterPlot`, which already know the bounds they drew to

- 📡 **Phase 14: the event bus** — keys and mouse reports bubble through the
  tree, which is right for input because input has a place it came from, and
  wrong for everything else: a status bar that wants to know when a save
  finished is not an ancestor of the thing that saved. `createEventBus`
  dispatches **from a snapshot**, so a handler that unsubscribes during an
  `emit` does not make the loop skip the next one; **isolates a throwing
  handler**, so one broken listener does not cost another its event; and
  **bounds recursion**, so two handlers emitting each other's event name the
  chain instead of overflowing the stack. Plus `once`, `any` and `waitFor` —
  the bridge to `await`, with an `AbortSignal`, a timeout and a filter. 0.06 µs
  an emit

```js
import { createEventBus } from 'ansimax';

const bus = createEventBus();
const off = bus.on('saved', ({ file }) => console.log('wrote', file));

bus.emit('saved', { file: 'notes.md' });   // → wrote notes.md ; returns 1
off();
bus.emit('saved', { file: 'notes.md' });   // → returns 0

setTimeout(() => bus.emit('ready', 7), 10);
await bus.waitFor('ready');                // 7
```

- 🧭 **Phase 14: the router** — a current match, a history stack and guards,
  with the current route as a **signal**, so a view that reads it is subscribed
  and navigating redraws only what renders the route. Routes are ranked by
  **specificity rather than declaration order**, so `/users/new` beats
  `/users/:id` whichever came first — order-dependent matching lets a route be
  shadowed by one above it, and the symptom is a screen that never appears. A
  guard may refuse or redirect, and a `back()` is a navigation like any other,
  so an unsaved form can refuse it. 0.45 µs a resolve

```js
import { createRouter } from 'ansimax';

const router = createRouter([
  { path: '/', name: 'home' },
  { path: '/users/:id', name: 'user' },
  { path: '/users/new', name: 'new-user' },
]);

router.current.get().route.name;     // 'home'
router.push('/users/new');
router.current.get().route.name;     // 'new-user'  — not 'user'

router.push('/users/42?tab=logs');
router.current.get().params;         // { id: '42' }
router.current.get().query;          // { tab: 'logs' }

router.back();
router.current.get().pathname;       // '/users/new'
```

- 🐛 **Fixed: the extended Wilkinson search scored a labelling that passes
  through zero as one that does not** — the zero bonus is a quarter of the whole
  score and it was decided with a floating-point modulo, so `-0.25 % 0.05` came
  out as `-0.049999999999999996`. Found by checking the pruned search against
  an exhaustive walk of the same candidate box
- 🐛 **Fixed: axis labels rounded to the step's precision** — a skip of `j`
  lets a sequence start at `step / j`, so a first label of `-0.825` needs three
  decimals and got one: duplicate labels with uneven gaps. And the precision
  test used an absolute tolerance, so a step of `5e-10` looked like an integer
  at *no* decimal places and every label on a 1e-9 span printed the same number
- 🐛 **Fixed: a router's default initial path was the first route *as ranked***
  — and ranking puts the narrowest pattern first, so a router declared with
  `/` at the top started on `/users/new`
- 🧹 **Cleanup** — two unreachable guards removed from `scrollPlan` rather than
  covered, with the comment now saying why instead of the code pretending
  otherwise; a tick landing a row past the end of a plot clamped to the nearest
  row rather than dropped; `withAxes` walking its ticks top-down, since
  ascending-with-first-wins put the lowest label on the top row of a one-row
  chart; an x rule that was a column short of the plot above it; and
  `isAsciiText` shared from `utils/helpers` rather than written twice

4,585 tests green across 54 suites, 100% of statements, functions and lines,
`biome ci` at zero warnings.

---

### v1.10.3 — Phase 9 sharpened, Phase 13 nearly closed

- ⚡ **A long list now costs its window, not its length** — `viewport` decides
  which slice is on screen in constant time, so a view slices its data and
  draws only that. A 10,000-row list over 200 frames went from **26,016 ms to
  70 ms (371x)**, and the windowed figure barely moves with the list's length,
  which is the point. It holds no state: the window is *derived* from the
  cursor, so the two cannot drift apart — the bug every stored scroll offset
  eventually has. 149,432 cases check that the cursor is always inside the
  window, that one step scrolls at most one row, and that the margin gives way
  at the ends rather than leaving a gap
- ⚡ **Every frame emits fewer bytes** — `diffRow` priced a cursor move at a
  flat seven bytes; the real cost depends on the jump, and after writing a run
  the cursor is already on that row, so the next one is reached with a relative
  `CUF` for three or four. A 24×8 table where every cell shifted: **1,362 → 1,042
  bytes (23% less)**; a dashboard where three numbers tick: **24% less**. It is
  **0%** where only one run changed, because the first move of a row has to be
  absolute whatever the model — worth saying plainly. Verified by replaying the
  escapes through a VT and comparing 19,224 rows cell by cell
- 🖥️ **The app follows the terminal** — `createApp` took its size once and kept
  it, so a resize left a frame that no longer fitted. It now listens on the
  *output stream* rather than `process.stdout`, which is what lets a test drive
  one, and repaints whole rather than diffing against a frame the reflow
  invalidated. A pinned dimension stays pinned: that was a decision
- ⚡ **Myers across two registers: `fuzzyDistance` up to 8.37x** — a 33-character
  pattern used to fall off a cliff into the O(m·n) table. The recurrence is
  bitwise but for one addition, and the carry is the only thing the low word
  has to say to the high one. 33 chars **16 → 3.6 µs**, 64 chars **36 → 4.4 µs**,
  and the cost stops tracking the pattern's length. **`fuzzySearch` is
  unchanged (0.99x)** — its cost is the prefilter, not the comparison, and that
  belongs in the open rather than buried. 7,589 comparisons against a plain DP
  agree exactly
- 🧩 **Phase 13: four of its five open items** — a plugin is a plain object a
  package exports, so contributing two themes needs no dependency on ansimax.
  `createRegistry` gives themes, fonts and animations one namespaced, validated
  store instead of three near-copies, with contributions at `scope/name` so two
  packages shipping a `dracula` theme cannot take each other's slot;
  `applyPlugin` validates everything before registering anything and hands back
  a `remove()` that takes back exactly what it added;
  `registerCapabilityProvider` plugs a detector in front of
  `detectCapabilities`, with `withCapabilities` forcing a profile for a test;
  `streamRenderer` and `stringRenderer` give output-as-a-parameter a name, the
  second turning a rendering into a value to assert on or snapshot
- 🐛 **Fixed: Phase 14 was described as a Cassowary constraint solver** in three
  changelog entries and in the source. That word is nowhere in the roadmap —
  Phase 14 is the reactivity layer, which v1.10.2 shipped, and four of its eight
  items were complete while recorded as zero. Corrected and ticked
- 🐛 **Fixed: a zero-height window claimed to be at the bottom** of a list with
  rows in it. Caught by the invariant sweep, not by reading the code
- 🧹 **Removed** — `_distanceWith` in `fuzzy`, left with nothing to do once the
  matcher was hoisted out of the search loop, and an unreachable `gap === 0`
  case in `diffRowCost`
- 📄 **The README is 31 KB instead of 153 KB** — GitHub defers a README that
  large to a client-side fetch, so an AI or any reader without JavaScript got a
  `Loading` placeholder, and npm truncated it at 64 KB mid-sentence. The
  showcase, roadmap and per-release notes moved to `docs/`, bilingual, with
  nothing dropped
- 🧪 **4,293 tests** across 49 suites, 100% of statements, functions and lines,
  `biome ci` at zero warnings

### v1.10.2 — Phase 9 closed: the reactive TUI framework

- 🧬 **Phase 9 complete — `createApp`** — a reactive component tree built on
  the pieces the earlier phases left here, not on new ones. `signal` /
  `computed` / `effect` track dependencies by watching reads, so a body that
  reads `b` only when `a` is true stops depending on `b` the moment `a` turns
  false; a derivation whose inputs moved but whose result did not stops the
  propagation. `layoutTree` arranges nodes in rows or columns and records a
  rectangle per node — the part a layout function cannot give you, and what
  makes focus order and hit-testing possible at all. The loop is one `effect`
  around the layout pass, so a write schedules exactly one redraw and each
  redraw goes through `renderFrame`. Keys route app-first, then the focused
  node and its ancestors, bubbling. 116 tests, no terminal anywhere
- 🐛 **Fixed: a node that drew nothing moved every node after it** —
  `panels.hsplit` renders an empty block as one blank row while `vsplit` gives
  it no columns, so in a `rows` layout a child whose `view` returned `''`
  pushed every later sibling one row below the rectangle it reported, and a
  click on one of them hit nothing. A node that draws nothing now occupies
  nothing, in either axis, gap included
- ⚡ **`deflate` up to 1.88x** — and the profile said the opposite of what a
  plan would have guessed: LZ77 match-finding, the obvious suspect, was 4.5%
  of the time and the **block planner was 42%**. A block's bit cost is now
  priced from its frequency tables (`Σ freq × (len + extra)`) instead of a
  second walk over the tokens, merge candidates sum their two halves'
  frequencies instead of rescanning, and length/distance symbols come from
  flat tables instead of a backwards scan over the RFC bases. All three are
  exact, so the output is byte-identical across 55 corpus cases and 16,000
  conformance checks against `node:zlib`, both directions
- ⚡ **`scatterPlot` up to 2.79x, `heatmap` 1.91x, `areaChart` 1.71x,
  `barChart` up to 1.40x** — the charts stopped copying their input and
  re-deriving what they already had. `scatterPlot` reads the caller's points
  where they are instead of copying them into `{x, y}` objects and then into
  two more arrays to find the extent; `areaChart` settles each column's height
  once instead of `height` times; `heatmap` measures its grid in place;
  `barChart` no longer deep-copies every series on entry. Output identical
  across 556 option combinations, stateful `colorFn`s included
- ⚡ **`passwordStrength` 1.46x, typing 1.26x** — the strength estimate took
  two spreads into arrays, a `Set` of one-character strings and four regex
  scans of the whole string where one pass answers all four questions.
  `withCaret`, which runs on every keystroke, stopped building an array of
  characters to find three substrings — checked at every caret position of 14
  strings, emoji ZWJ sequences and combining marks included
- 🧹 **Removed** — `lengthCode` / `distanceCode` (the flat tables replaced
  them), the four `CLASSES` regexes, and a placeholder resolver the `Promise`
  executor could never leave callable. `extent` in `charts` was split so the
  rule for a pinned or constant range lives in one place
- ↩️ **The `barChart` regression from v1.10.1 is paid back** — that release
  listed a row going the wrong way (27 → 38 µs, the price of measuring labels
  by visible width rather than UTF-16 length) instead of burying it. The
  correctness fix stays and the cost is gone: `barChart/3x24-stacked` now
  benches at **20 µs**, below where it was before the fix, because the copies
  it was making of its input were worth more than the measurement ever cost
- 🔬 **Measured and rejected, recorded in the source** — zlib's DO16
  unrolling for `adler32` is **0.83x**, i.e. slower, because V8 optimizes the
  tight loop better than the hand-unrolled form; routing the palette mapper
  through `rgbToOklabInto` measured between 0.91x and 1.24x across runs, which
  is to say it measured nothing
- 🧪 **4,175 tests** across 47 suites, 100% of statements, functions and
  lines, `biome ci` at zero warnings

### v1.10.1 — Phases 11 and 12 faster, five clamps become one

- ⚡ **`medianCutPalette` 3.59x** — every bucket is a range into one shared
  `Int32Array`, the weighted median comes from a three-way partition instead
  of a comparator sort, and the Oklab conversion stopped allocating two
  objects per colour. Byte-identical output in the default `oklab` space
- ⚡ **QR 2.69x–2.84x** — `penaltyScore` took each line as a `get(i)`
  callback, so reading a module cost an indirect call for every module of
  every mask. Flat `Uint8Array` grid, seven locals instead of a shifted array
  for rule 3's run history, and the symbol built once rather than once per
  mask. Byte-identical across 244 cases
- ⚡ **`fuzzySearch` up to 1.81x** — the pattern table was a
  `Map<string, number>`, and `peq.get(text[j])` allocated a fresh
  one-character string per text position: 200,000 per search over a
  20,000-entry pool. Now an `Int32Array` indexed by character code. Verified
  over 69,600 comparisons with zero differences
- 🎯 **Two of the three plans were wrong, and measuring first caught it** —
  the notes from v1.10.0 said QR's cost was rebuilding the symbol per mask and
  that `fuzzySearch`'s was the Myers register width. A CPU profile put
  `buildCanvas` at 1.5% of QR's time and `_myers` at 4.6% of the search's
- 🐛 **A chart's labels were measured wrong** — `plots.ts` stripped only
  colour escapes and measured width with `.length`, so a CJK or emoji label
  was laid out at half the width it occupies and the chart came out
  misaligned. `heatmap` with `温度` and `湿度` row labels now produces rows of
  equal visible width. It costs `barChart` 27 → 38 µs, which is listed in the
  changelog rather than buried
- 🐛 **`decodeJPEG` could put NaN in a channel** — its clamp was
  `Math.min(255, Math.max(0, Math.round(v)))`, and both comparisons against
  NaN are false, so a corrupt scan poisoned everything downstream
- 🐛 **`clamp01(NaN)` returned NaN**, from the function whose only job is to
  keep a value inside `[0, 1]`. Only NaN is special-cased — a blanket finite
  check would have moved `Infinity` from `1` to `0`, which the first attempt
  did and its own test caught
- 🐛 **A palette silently broke past 2,097,152 distinct colours** — the split
  packed its two group boundaries into one number, 21 bits each. No error,
  just the wrong ranges
- 🧹 **Five byte clamps become one, three SGR regexes become none** — four of
  the five were the same function written four ways and the fifth was the JPEG
  bug above; the chart and JSON modules now use the library's own `stripAnsi`
  and `visibleLen`
- 🧪 **4,023 tests**, 100% coverage, lint at zero warnings

### v1.10.0 — Phases 10, 11 and 12 complete, fuzzy prefilter

- 🖼️ **Phase 12 closed** — five new modules and the last of the image work:
  `encodeCode128` / `encodeEAN13` / `renderBarcode` (Code 128's three code
  sets with automatic switching, EAN-13's parity-table first digit),
  `encodeSixel` (the open DEC format, palette by median cut in Oklab),
  `decodePNG` / `encodePNG` (every non-animated PNG form, Adam7 included),
  `decodeJPEG` (baseline sequential, any subsampling, restart intervals), and
  `encodeKittyImage` / `encodeITerm2Image` — those two still **opt-in**, since
  `renderImageAuto` never emits a vendor protocol
- 🗜️ **DEFLATE and zlib, written out** — `deflate` / `inflate` / `crc32` /
  `adler32`. PNG needs them and importing `node:zlib` would tie every consumer
  of the image code to a Node-shaped runtime. Compresses at or better than
  zlib level 6 on every corpus entry, after two findings: fixed Huffman alone
  could not compress PNG scanlines *at all*, and once dynamic tables fixed
  that, the remaining gap turned out to be **block boundaries** rather than
  Huffman — so the encoder now cuts fine and merges adjacent blocks while
  merging measurably costs fewer bits
- 🎨 **`medianCutPalette` and `createPaletteMapper`** — Heckbert's median cut
  with the splits taken in Oklab and the cut at the pixel-weighted median,
  plus a mapper that precomputes the palette instead of re-deriving it per
  pixel. That mapper took Sixel encoding of a 320×240 image from 3,448 ms to
  71 ms (**48.6x**): `nearestPerceptual` was converting all 256 palette
  entries to Oklab for *every pixel*, 19.7 million cube roots
- ⚡ **sRGB gamma decode tabulated** — the transfer function's `Math.pow` is
  the expensive part of every conversion into Oklab, and the input is a byte,
  so there are exactly 256 answers. Not an approximation: an integer channel
  gets the identical double. Oklab conversion of 12,288 colours went from
  5.8 ms to 2.2 ms, and `medianCutPalette` is 1.28x faster
- 🧪 **Phase 12 verified against outside implementations**, never its own
  tests: all 107 Code 128 patterns and 4,000 round-tripped payloads; 3,000
  EAN-13 codes; 2,500 DEFLATE inputs both ways against `node:zlib`; 15 PNG
  variants from Pillow decoded pixel-exact and our files read back by pngjs,
  UPNG *and* Pillow; 124 JPEGs against libjpeg (average channel error 0.02 at
  4:4:4 against jpeg-js's 0.85); 400 Sixel images through an external decoder

- 🧾 **Phase 11 closed** — eight interactive controls in a new `prompts`
  module: `textPrompt` (line editor over code points, shell keys, history,
  fuzzy autocomplete), `passwordPrompt` (+ `passwordStrength`),
  `numberPrompt`, `confirmPrompt`, `datePrompt` (calendar + clock),
  `filePrompt`, `formPrompt` and `wizardPrompt`
- 🚪 **The library never calls `process.exit()`** — Ctrl+C resolves the
  `PROMPT_CANCELLED` sentinel, so the caller decides what cancelling means. A
  library that exits on Ctrl+C makes that choice for every program that
  imports it, including the ones running inside a build
- 🔌 **I/O is injected, never reached for** — every prompt takes `input` and
  `output`, which is what makes the module testable without a terminal (all
  187 prompt tests drive a fake stdin) and what lets a prompt run over a
  socket or a pty. With no TTY each one resolves its default instead of
  hanging, so the same script works in CI
- 🧩 **One session core** — `runSession` owns raw mode, the `parseKeys`
  listener, wrap-aware redrawing, idempotent teardown and the signal handlers
  that restore the cursor. One place a terminal can be left without its
  cursor, and one place that fixes it
- 📅 **Calendar arithmetic, not date arithmetic** — 31 Jan + 1 month is
  28/29 Feb and never 3 Mar, and a day outside `min`/`max` is dimmed and
  **refuses** the move rather than sliding somewhere else
- 🗂️ **The file picker's lister is injectable** — so what is browsed need not
  be a filesystem (an archive, a bucket, a remote host); `node:fs` is only a
  lazy fallback inside a try/catch
- 🔙 **Shift+Tab steps back through a wizard**, re-running the previous field
  seeded with what it answered before — and landing on the last field actually
  *shown*, so a field that `when` skipped is never somewhere the user gets sent
- 🐛 **Four bugs found by running the code, not reading it** — autocomplete
  matched `"develop"` for `"fea"` (the matcher is end-free, so 2 errors on a
  3-character query matches almost anything; the budget now scales with the
  query); `Number('')` is `0`, so an empty numeric field nudged from zero and
  got clamped, landing one keypress short of the minimum; a filter plus Enter
  in the file picker went **up a level** because `..` sat selected and
  unmatched; and `/` was its own parent, so following `..` at the root
  reloaded `/` for ever
- 🧹 **Three `istanbul ignore` markers removed** from the session core — they
  sat *inside* their `catch` blocks, where the hint only covers the next
  statement, so they hid nothing and marked reachable paths as unreachable. A
  `render()` that throws, an `onKey()` that throws and a stdin that refuses
  raw mode now have real tests, and each hands the terminal back before
  resolving

- 📊 **Phase 10 closed** — seven new chart types, all pure functions from data
  to a string: `barChart` (vertical/horizontal × grouped/stacked), `areaChart`,
  `heatmap`, `pieChart` (donut too), `scatterPlot` (Braille, 8 points per
  cell), `boxPlot` + `boxStats`, `candlestick`, `createStreamChart` (rolling
  window) and `composePlots` (dashboard grid)
- 🧮 **`minMax`** — smallest and largest finite value in one pass. This is not
  a convenience: `Math.min(...values)` spreads one argument per element, so
  every chart threw `RangeError: Maximum call stack size exceeded` past a few
  hundred thousand samples. `areaChart`, `heatmap`, `sparkline` and `lineChart`
  all crashed on a 300k-sample series and now render a million
- ⚡ **`heatmap` 1.66x** — each ramp step is widened once instead of calling
  `repeat` per cell (a 40×20 grid: 800 allocations → 8)
- 🎨 **Stacked bars readable without color** — stacked series without a
  `colorFn` were all drawn as `█` and indistinguishable; they are now shaded
  `█▓▒░▚▞`, and a caller who supplies a `colorFn` still gets solid blocks
- 📐 **Constant series no longer render blank** — a flat series widened its
  band upwards, putting every sample on the floor: an empty canvas that looked
  like no data. The band is now centred when neither bound is pinned, and
  widened away from a bound the caller did pin
- 🔳 **QR code generation** — `encodeQR`, `renderQR`, `qrCapacity`. All 40
  versions, 4 ECC levels, numeric/alphanumeric/UTF-8 modes, every function
  pattern, BCH format and version info, and all 8 masks scored by the
  standard's penalty rules. Built on the v1.7.5 Reed-Solomon layer, still zero
  dependencies. Rendered with half-blocks, so a symbol is half as tall as wide
- 🔎 **`fuzzySearch` character prefilter** — a candidate missing more than
  `maxErrors` of the pattern's characters is skipped without running Myers:
  **2.3x** when nothing matches, 1.35x on diverse pools, and 0.99x on
  homogeneous ones because the filter switches itself off when it isn't paying
- 🧹 **Three `istanbul ignore` markers removed** from the prompt session core
  — they sat *inside* their `catch` blocks, where the hint only covers the
  next statement, so they hid nothing and marked reachable paths as
  unreachable. A `render()` that throws, an `onKey()` that throws and a stdin
  that refuses raw mode now have real tests, and each hands the terminal back
  before resolving
- 🎯 **`scatterPlot` drops out-of-window points instead of clamping them** —
  a point to the right of `xMax` was being drawn *on* the right edge and one
  below `yMin` on the bottom row, which puts a mark where there is no sample.
  Points to the left or above were already dropped, so it was not even
  symmetric. A point sitting exactly on a bound is still drawn
- 🥧 **`pieChart`'s last boundary is now open** — slice fractions are floats
  and six equal slices sum to 0.9999999999999999, leaving a sliver of the
  circle unassigned; opening the boundary makes every angle land in a slice by
  construction rather than by fallback
- 🗂️ **A filesystem or drive root reports no parent** — `/` is its own last
  separator, so `..` appeared at the root and following it reloaded `/` for
  ever. `C:` and `C:\` are tops too
- 🧹 **Dead code removed from `deflate`** — a `get offset()` nothing called,
  and a zlib header correction term that could never fire: RFC 1950 wants
  `CMF * 256 + FLG` divisible by 31, and `0x7801` is `31 * 991` exactly
- 🪟 **The file picker's separator now defaults to the platform's** when the
  built-in `node:fs` lister is in use — a Windows user was reading
  `C:\Users\me/Documents/notes.txt`. With a custom `readDir` it stays `/`,
  since an archive or a bucket has its own convention
- 🔢 **`createCounter` reported `0/s` at speed** — the rate is measured
  between ticks and `Date.now()` has millisecond resolution, so ticks inside
  the same millisecond had `dt === 0` and were **dropped from the rate
  entirely**. A counter doing thousands of events per millisecond — the one
  case a rate meter is for — read zero. Those events are now held and counted
  against the next interval that can time them: 150 ticks in one millisecond
  then one 100 ms later reads about `1.5K/s`
- 📄 **Every example in both READMEs is now executed** — all 170 JavaScript
  blocks are extracted and run against the built package, with their imports
  checked against the real exports. 164 run with nothing but `ansimax`
  installed; the 6 that need `sharp` or a figlet `.flf` say so. The pass found
  three **missing imports** (`renderImageAuto`, `encodeSixelDetailed`,
  `gradient` were called without being imported), output comments the code
  never produced, two wrong argument shapes, 33 blocks using undefined
  variables, and ten Spanish blocks missing setup their English counterparts
  already had
- 🧪 **4,020 tests** across 44 suites, **100% statement, line and function
  coverage**, lint at zero warnings.
  `passwordStrength` runs at 1.89 M/s, `formatISODate` at 11.6 M/s

Verification worth noting: every QR was decoded back by an **external** decoder
and each matrix compared module-by-module against a reference encoder — which
caught two wrong entries in the 320 hand-written version-table values. The
chart suite asserts geometry (row counts, where the ink lands, degenerate
input) rather than snapshots, and six cases render series of 400k–1M samples
purely to keep the spread-overflow bug from coming back.

One measurement went against intuition and is recorded in the source: the
hand-rolled `v === v && v !== Infinity && v !== -Infinity` finiteness check
inside `minMax` is **1.30x slower** than plain `Number.isFinite(v)`, which V8
lowers to a single check. The clever version was removed.

### v1.9.5 — Two hangs fixed, lint clean, `fuzzySearch` 2.7x

Bug fixes, cleanup and optimization. No API change; 3,419 tests green and
`biome ci` at **zero warnings** for the first time.

- 🐛 **`gcd`/`lcm` hung the process** on `NaN` or `Infinity` — Euclid's loop
  can't terminate when `NaN % NaN` is `NaN` and `NaN !== 0` is always true. It
  didn't throw, it spun. No type abuse needed: both are ordinary `number`s, so
  a miscomputed figure reached it with valid types. Now returns `0`.
- 🐛 **`createScreenBuffer` crashed or ran out of memory** — `Math.max(0, NaN)`
  is `NaN`, so `new Array(NaN)` threw, and `createScreenBuffer(1e9, 1)`
  allocated until the process died. Non-finite dimensions are now `0`, and an
  absurd size raises a readable `ANSIMAX_BUFFER_TOO_LARGE`.
- ⚡ **`fuzzySearch` 2.7x faster**, identical results — the Myers bitmask was
  rebuilt for every candidate (20,000 identical `Map`s per search) and the
  comparator re-ran `key()` on every comparison.
- 🧹 **41 lint warnings → 0.** One autofix was rejected: rewriting
  `slope > 0 ? slope : 0` as `Math.max(slope, 0)` is **not** equivalent
  (`Math.max(NaN, 0)` is `NaN`) and would have added the same class of bug.

Both bugs were found by fuzzing the public API, not by reading it.

### v1.9.4 — Width fast paths: `wrapAnsi` 168x faster

Pure optimization — **no API change, no behavioral change**. Every width and
wrap is byte-identical to v1.9.3, verified by 39,663 direct comparisons between
the two builds before the suite was run. 3,419 tests green.

`visibleLen` was the hot spot of the entire library, and `Intl.Segmenter` was
96% of its cost: 7.8 of 8.2 µs doing ICU grapheme segmentation to establish
that eleven Latin letters are one cell each. Printable ASCII — and ASCII
wrapped in escapes, the common case here — now takes an exact shortcut, and
`wrapAnsi` stopped measuring every unsplit word twice.

```
wrapAnsi/1kb-80          2110.489 → 12.567 µs   167.9x
balancedWrap/1kb-80      2314.826 → 30.573 µs    75.7x
visibleLen/ascii-1kb      427.416 →  2.944 µs   145.2x
wrapAnsi/colored-1kb     2327.029 → 106.072 µs    21.9x
visibleLen/colored-1kb    502.462 → 77.062 µs     6.5x
```

CJK and emoji are unchanged by design — they need real grapheme segmentation.
No case regressed. Also adds `npm run bench`, a zero-dependency harness.

### v1.9.3 — Chunk decoding + keymap dispatcher

Additive only; nothing existing changed behavior. 3,419 tests green.

- ⌨️ **`parseKeys` / `splitSequences`** — one stdin `data` event often carries
  several keypresses; `parseKey` handles exactly one, so a whole chunk used to
  come back as `'unknown'`. The splitter is lossless, keeps SGR mouse reports
  whole and never breaks an emoji into surrogate halves — Phase 9
- 🗺️ **`createKeymap()`** — bind shortcuts to handlers instead of an
  `if (matchKey(...))` chain; canonical dedup (`'shift+ctrl+up'` ≡
  `'Ctrl+Shift+Up'`), exact modifier matching, and `handle` returns `false` so
  unmatched keys fall through as text — first brick of the TUI layer
- 🧪 **+26 tests**

```js
import { parseKeys, createKeymap } from 'ansimax';

parseKeys('\x1b[A\x03').map((k) => k.name);  // ['up', 'c']

const keys = createKeymap().bind(['ctrl+c', 'q'], () => process.exit());
keys.handle(parseKeys('\x03')[0]);  // true
```

### v1.9.2 — Biome, tag-driven releases, trusted publishing

Infrastructure only — **no runtime code changed** and the public API is
identical. All 3,419 tests stay green.

- 🧹 **Biome replaces ESLint + Prettier** — one tool, six fewer dev deps,
  `npm run ci` locally and in CI; lint is now a real gate
- 🏷️ **Releases run off tags** — `npm version patch && git push --follow-tags`
  publishes; the old release → publish chain could never fire, because GitHub
  does not trigger workflows from `GITHUB_TOKEN` events
- 🔐 **Publishing moved into the tag workflow** — authenticates with the
  `NPM_TOKEN` secret (granular token, *Bypass 2FA*) and ships a signed
  provenance attestation; OIDC is a one-line switch away
- 📖 **Docs** — live npm/CI badges, corrected test counts (the tables were
  frozen at v1.3.0), fixed `CONTRIBUTING.md` link, removed a missing image,
  and a new Development / Releasing section

### v1.9.1 — Keybinding matcher + hyperlink detection

- ⌨️ **`matchKey`** — tests a decoded key event against a keybinding string
  (`'ctrl+c'`, `'shift+tab'`, `'alt+enter'`); modifier/key aliases, exact on
  modifiers — Phase 9
- 🔗 **`supportsHyperlinks`** — env-only OSC 8 clickable-link detection; also
  folded into `detectCapabilities()` as a `hyperlinks` flag — Phase 8
- 🧪 **+15 tests**

```js
import { parseKey, matchKey, supportsHyperlinks } from 'ansimax';

matchKey(parseKey('\x03'), 'ctrl+c');   // true   (Ctrl+C)
supportsHyperlinks();                    // true on iTerm2, WezTerm, VS Code, kitty, …
```

### v1.9.0 — Input parsing (Phase 9) + Phase 8 complete

- ⌨️ **`input` module** — `parseKey` / `parseMouse`: pure parsers that turn raw escape sequences into structured key/mouse events (arrows, modifiers, function keys, SGR mouse) — Phase 9
- 📐 **Terminal size** — `detectCapabilities()` now reports `columns`/`rows` (80×24 fallback) — **Phase 8 complete** ✅
- 📓 **Showcase** — added a Keyboard & Mouse Input example
- 🧪 **+40 tests**

```js
import { parseKey, parseMouse } from 'ansimax';

parseKey('\x1b[1;5C');        // { name: 'right', ctrl: true, ... }  (Ctrl+Right)
parseMouse('\x1b[<0;10;5M');  // { x: 10, y: 5, button: 'left', action: 'down', ... }
```

Drop-in replacement for `1.8.1`.

### v1.8.1 — Capability database (Phase 8) + z-index layering (Phase 9)

- 🧭 **`detectCapabilities()`** — one consolidated, side-effect-free snapshot (TTY, CI + provider, colorDepth, program, Windows Terminal, image protocol, cell aspect) — Phase 8
- 🗂️ **`compositeLayers()`** — flatten overlapping layers by z priority with per-cell transparency (popups over a background) — Phase 9
- 📓 **Showcase refreshed** — copy-paste examples for charts, fuzzy, buffer + layers, pipeline, and capability detection
- 🧪 **+25 tests**

```js
import { detectCapabilities, compositeLayers } from 'ansimax';

detectCapabilities().colorDepth;   // 'none' | 'basic' | '256' | 'truecolor'

// A layer's `content` is one string per row, so a block is an array of lines.
const bg = { content: Array.from({ length: 4 }, () => '·'.repeat(20)), z: 0 };
const popup = { content: ['┌────────┐', '│ Saved! │', '└────────┘'], x: 5, y: 1, z: 1 };
console.log(compositeLayers([bg, popup], 20, 4).join('\n'));
// ····················
// ·····┌────────┐·····
// ·····│·Saved!·│·····
// ·····└────────┘·····
```

Drop-in replacement for `1.8.0`.

### v1.8.0 — Virtual screen buffer, plugin pipeline, Sierra-Lite dither

A larger minor. Two phases close on 1.7.x foundations, plus a 7th dither kernel.

- 🖥️ **`buffer` module** — `createScreenBuffer` composes a frame off-screen; `renderFrame` / `renderFrameCost` emit the minimal cursor-move + run ANSI to update it (consumes `diffRow`) — Phase 9
- 🔌 **`pipeline` module** — `createPipeline`: named stages with `after` deps, run in dependency order threading the value, sync or async (consumes `topoSort`) — Phase 13
- 🎞️ **Sierra-Lite dither** — cheapest 3-tap kernel; the set is now 7 — Phase 3 improvement
- 🧪 **+45 tests**

```js
import { createScreenBuffer, renderFrame, createPipeline } from 'ansimax';

const buf = createScreenBuffer(40, 10);
buf.text(0, 0, 'health: 100');
const prev = buf.rows();
buf.text(8, 0, ' 90');
process.stdout.write(renderFrame(prev, buf.rows())); // only the changed run

await createPipeline()
  .use({ name: 'upper', after: ['trim'], run: (s) => s.toUpperCase() })
  .use({ name: 'trim', run: (s) => s.trim() })
  .run('  hi  ');                                     // 'HI'
```

Drop-in replacement for `1.7.7`.

### v1.7.7 — Intra-row damage diff (Phase 9) + hyphenated wrap

- 🩹 **`diff` module** — `diffRow` / `diffRowCost`: column-level damage diff with an ANSI byte-cost merge (short unchanged gaps are overwritten instead of jumped), O(N) — Phase 9
- ✂️ **Hyphenated wrap** — `wrapAnsi(text, width, { hyphenate: true })` breaks over-long words with a trailing `-` — Phase 4 improvement
- 🧪 **+35 tests**

```js
import { diffRow, wrapAnsi } from 'ansimax';

diffRow('the quick brown fox', 'the slow  brown fox'); // [{ col: 4, text: 'slow ' }]
wrapAnsi('superlongword', 6, { hyphenate: true });     // ['super-','longw-','ord']
```

Drop-in replacement for `1.7.6`.

### v1.7.6 — Topological sort (Phase 13) + linear-regression ETA

- 🔗 **`dag` module** — `topoSort` / `tryTopoSort` (Kahn's algorithm): deterministic dependency ordering with an actionable `CycleError` naming the loop — Phase 13
- 📈 **ETA linear smoothing** — `createETA({ smoothing: 'linear' })` fits a least-squares line over the window; rides through noisy mid-samples — Phase 7 improvement
- 🧪 **+35 tests**

```js
import { topoSort, createETA } from 'ansimax';

topoSort(['render', 'layout'], [{ before: 'layout', after: 'render' }]); // ['layout','render']
createETA({ total: 1000, smoothing: 'linear' });
```

Drop-in replacement for `1.7.5`.

### v1.7.5 — Reed-Solomon (GF 2^8) + Bayer 8×8 dithering

- 🧮 **`ecc` module** — Reed-Solomon error correction over GF(2^8): `reedSolomonEncode`, `rsGeneratorPoly`, `gfMul`, `gfPow` (the math backbone for QR) — Phase 12; verified against the canonical QR vector
- 🎞️ **Bayer 8×8** — `gradientRect({ dither: 'bayer8' })` for finer-grain banding control — Phase 2 improvement
- 🧪 **+30 tests**

```js
import { reedSolomonEncode, gradientRect } from 'ansimax';

reedSolomonEncode([0x10, 0x20, 0x0c, 0x56], 10);   // 10 ECC bytes
gradientRect({ width: 60, height: 20, preset: 'viridis', dither: 'bayer8' });
```

Drop-in replacement for `1.7.4`.

### v1.7.4 — Perceptual color dithering + Stucki/Burkes kernels

- 🎨 **`ditherColor`** — error-diffusion color quantization that picks each pixel by Oklab ΔE, not RGB distance — Phase 12 (pairs the v1.7.0 metric with the v1.6.2 kernels)
- 🧩 **2 more kernels** — `'stucki'` and `'burkes'` join the dither set (now 6), usable in both `fromImage` and `ditherColor` — Phase 3 improvement
- 🧪 **+30 tests**

```js
import { ditherColor } from 'ansimax';

const palette = [{ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }, { r: 255, g: 0, b: 0 }];
const pixels = Array.from({ length: 2 }, (_, y) =>
  Array.from({ length: 4 }, (_, x) => ({ r: x * 60, g: y * 120, b: 128 })));
const dithered = ditherColor(pixels, palette, { algorithm: 'stucki', metric: 'oklab' });
// Every pixel that comes back is one of the three palette entries.
console.log(dithered[0][0]);   // { r: 0, g: 0, b: 0 }
```

Drop-in replacement for `1.7.3`.

### v1.7.3 — Catmull-Rom keyframe spline tween

- 〰️ **Keyframe spline** — `keyframes` eases through N waypoints on a Catmull-Rom C¹ spline (continuous velocity across every frame, no kinks) — Phase 6 improvement
- 🧮 **`interpolateSpline`** — pure, shape-aware spline sampling; passes exactly through each waypoint, falls back to linear for two frames
- 🧩 **`keyframeStep`** — composable `AnimationStep`; all three also on the `tween` namespace
- 🧪 **+35 tests**

```js
import { keyframes, interpolateSpline } from 'ansimax';

console.log(interpolateSpline([0, 100, 0], 0.5));   // 100 — through the peak

const drawBar = (v) => process.stdout.write(`\r${'█'.repeat(Math.round(v / 5))} ${Math.round(v)}%  `);
await keyframes({ frames: [0, 100, 60, 80], duration: 1200, onUpdate: drawBar });
process.stdout.write('\n');
```

Drop-in replacement for `1.7.2`.

### v1.7.2 — Wu anti-aliased lines + fuzzy matching

- 〰️ **Wu anti-aliasing** — `lineChart(..., { antialias: true })` splits each step's intensity across the two nearest sub-pixels; fractional edge weights ride the per-cell `colorFn` coverage (Phase 10 improvement)
- 🔎 **Fuzzy matching** — new `fuzzy` module: `fuzzyDistance`, `fuzzyMatch`, `fuzzyScore`, `fuzzySearch` (Myers bit-parallel Levenshtein, typo-tolerant, `O(m·⌈n/32⌉)`) — Phase 11 begins
- 📓 **Showcase** — added live-metrics (sparkline + Wu lineChart) and a fuzzy command-palette step
- 🧪 **+40 tests**

```js
import { lineChart, fuzzySearch } from 'ansimax';

const latency = Array.from({ length: 60 }, (_, i) => 40 + Math.sin(i / 6) * 18);
const fade = (t) => ({ r: 40 + Math.round(t * 200), g: 120, b: 255 - Math.round(t * 120) });
console.log(lineChart(latency, { width: 40, height: 6, antialias: true, colorFn: fade }));

const cmds = ['rollback', 'restart', 'rollout', 'scale', 'status'];
console.log(fuzzySearch('rollbck', cmds, { limit: 3 }).map((r) => r.value));
// [ 'rollback', 'rollout' ]
```

Drop-in replacement for `1.7.1`.

### v1.7.1 — Braille line charts + font cell aspect ratio

- 📈 **Braille line chart** — `lineChart` renders a series (or several) as a 2×4 sub-pixel braille canvas, 8× a sparkline's resolution, joined with Bresenham (Phase 10)
- 📐 **Font cell aspect ratio** — `cellAspectRatio` / `aspectScale` resolve `R = cell_width/cell_height` so sub-pixel canvases keep circles round; sync, overridable, defaults to 0.5 (Phase 8)
- 🧪 **+30 tests**

```js
import { lineChart, cellAspectRatio, aspectScale } from 'ansimax';

const wave = Array.from({ length: 60 }, (_, i) => Math.sin(i / 6));
lineChart(wave, { width: 40, height: 8 });
const { sy } = aspectScale(cellAspectRatio());  // multiply raster-y by sy (≈ 2)
```

Drop-in replacement for `1.7.0`.

### v1.7.0 — Perceptual color, managed screen, spline gradients, lap timing

A larger minor. Highlights:

- 🎨 **Perceptual quantization** — `rgbTo256Perceptual`, `nearestPerceptual`, `oklabDistance` (Oklab ΔE — kills banding vs RGB L2)
- 🖥️ **Managed alternate screen** — `createScreen` (vim/htop-style full-screen with guaranteed restore) — TUI foundation
- 🌈 **Spline gradients** — `gradientColorSpline` (Catmull-Rom C¹, smooth through multi-stops)
- ⏱️ **Lap stopwatch** — `createStopwatch` (labelled splits, `report()`, `slowest()`)
- 🧪 **+60 tests**

```js
import { createScreen, rgbTo256Perceptual, gradientColorSpline, createStopwatch } from 'ansimax';

await createScreen().run((s) => { s.moveTo(1, 1); s.write('Full-screen app'); });

console.log(rgbTo256Perceptual(128, 64, 32));   // nearest xterm-256 by perceptual ΔE

// The stops are RGB objects, not hex strings.
const stops = [{ r: 255, g: 0, b: 0 }, { r: 0, g: 255, b: 0 }, { r: 0, g: 0, b: 255 }];
console.log(gradientColorSpline(stops, 0.25));  // { r: 128, g: 143, b: 0 }

const sw = createStopwatch();
sw.lap('load');
console.log(sw.laps());                         // [ { label: 'load', duration: …, total: … } ]
```

Drop-in replacement for `1.6.7`.

### v1.6.7 — Universal image auto-render + cubic-bezier easing + event counter

- 🖼️ **`renderImageAuto`** — picks half-blocks (color) or ASCII (no color) by capability; portable, no proprietary encoders
- 📐 **`cubicBezier(x1,y1,x2,y2)`** — CSS-style easing factory (Newton–Raphson solve; supports overshoot)
- 🔢 **`createCounter`** — event counter with EMA rate, total, and lifetime average
- 🧪 **+50 tests**

```js
import { renderImageAuto, cubicBezier, createCounter } from 'ansimax';

const pixels = Array.from({ length: 4 }, (_, y) =>
  Array.from({ length: 8 }, (_, x) => ({ r: x * 30, g: y * 60, b: 140 })));
const { output, method } = renderImageAuto(pixels);
console.log(method);                           // 'halfblock' | 'ascii'
console.log(output.split('\n').length);         // 2 rows of half-blocks

console.log(cubicBezier(0.25, 0.1, 0.25, 1)(0.5));   // CSS "ease", ~0.8

// The rate is measured between ticks, so it needs two of them with time in
// between — a single tick has no interval to measure yet.
const c = createCounter();
c.tick();
await new Promise((r) => setTimeout(r, 100));
c.tick(120);
console.log(c.formatRate());                   // "1.2K/s"
```

> **On image protocols:** ansimax renders via universal, self-generated methods (half-blocks / ASCII) that work in any terminal. Sixel/Kitty/iTerm are *detection only* — surfaced so callers can plug in their own encoder, never emitted by default.

Drop-in replacement for `1.6.6`.

### v1.6.6 — Inline charts (Phase 10 begins) + stepped easings

- 📊 **Inline charts** — `sparkline`, `bar`, `histogram` (also the `chart` namespace)
- 🪜 **Stepped easings** — `steps(n, position)`, `stepStart`, `stepEnd` (CSS `steps()` style)
- 〰️ **Smoothstep easings** — `smoothStep`, `smootherStep` (shader S-curves)
- 🧪 **+45 tests**

```js
import { sparkline, bar, histogram, steps } from 'ansimax';

sparkline([1, 5, 2, 8, 3, 7, 9, 4]);   // '▁▅▂▇▃▆█▄'
bar(0.66, { width: 12 });               // eighth-cell precision
histogram([{ label: 'GET', value: 1240 }, { label: 'POST', value: 430 }]);
steps(4);                               // staircase easing
```

Drop-in replacement for `1.6.5`.

### v1.6.5 — Unicode width detection + ETA smoothing + numeric table alignment

- 📏 **Unicode width detection** — `stringWidth`, `isFullWidth`, `isEmoji`, `isCombining`
- 📊 **Rate formatters** — `formatPercent`, `formatRate` (`"1.5 MB/s"`, `"1.2K req/s"`)
- 📈 **ETA EMA smoothing** — `createETA({ smoothing: 'ema' })` reacts faster to speed changes
- 🔢 **Auto-aligned numeric columns** — `ascii.table({ autoAlignNumbers: true })`
- 🧪 **+40 tests**

```js
import { stringWidth, formatRate, createETA, ascii } from 'ansimax';

console.log(stringWidth('中文'));                      // 4
console.log(formatRate(1572864));                    // "1.5 MB/s"
console.log(createETA({ total: 1000, smoothing: 'ema' }).eta());  // "—" until it has samples

const rows = [['Region', 'Requests'], ['us-east', '1200'], ['eu-west', '840']];
console.log(ascii.table(rows, { autoAlignNumbers: true }));  // numbers right-aligned
```

Drop-in replacement for `1.6.4`.

### v1.6.4 — Image protocol detection + elapsed timer + colors refactor

- 🖼️ **Image protocol detection** — `detectImageProtocol()` → `'kitty'` / `'iterm'` / `'sixel'` / `'none'`
- ⏱️ **`createTimer`** — elapsed-time stopwatch (start/stop/reset, pause-aware)
- 🧹 **Colors refactor** — shared core moved to `colors/internal.ts`; public API byte-for-byte identical
- 🧪 **+40 tests**

```js
import { detectImageProtocol, supportsInlineImages, createTimer } from 'ansimax';

detectImageProtocol();     // 'kitty' | 'iterm' | 'sixel' | 'none'
supportsInlineImages();    // boolean

const t = createTimer();
t.start(); /* ...work... */ t.stop();
t.formatted();             // "1.5s"
```

Drop-in replacement for `1.6.3`.

### v1.6.3 — Refactor: split animations + contrast/a11y + gradient scale

- 🧹 **Animations split** — the ~1,100-line module is now 5 focused files; public API byte-for-byte identical
- ♿ **WCAG contrast helpers** — `relativeLuminance`, `contrastRatio`, `readableTextColor`, `meetsContrast`
- 🎨 **`gradientScale()`** — sample a gradient into N discrete palette colors
- 🧪 **+30 tests**

```js
import { contrastRatio, readableTextColor, gradientScale } from 'ansimax';

contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }); // 21 (max)
readableTextColor({ r: 255, g: 235, b: 59 });                    // black on yellow
gradientScale(['#ff0000', '#0000ff'], 3);      // ['#ff0000','#800080','#0000ff']
```

Drop-in replacement for `1.6.2`.

### v1.6.2 — Advanced algorithms: dithering, balanced wrap, statistics

- 🖼️ **4 dithering algorithms** — `floyd-steinberg`, `atkinson`, `jjn`, `sierra` (error-diffusion kernels)
- 📐 **Balanced table wrap** — minimum-raggedness word wrap (`balancedWrap: true`) for even cell lines
- 🧮 **7 math helpers** — `median`, `variance`, `stddev`, `percentile`, `quantize`, `catmullRom`, `gaussian`
- 🧪 **+45 tests**

```js
import { ascii, balancedWrap, catmullRom, percentile } from 'ansimax';

const pixels = Array.from({ length: 8 }, (_, y) =>
  Array.from({ length: 16 }, (_, x) => ({ r: x * 16, g: y * 30, b: 90 })));
console.log(ascii.fromImage(pixels, { width: 16, dither: 'atkinson' }));  // crisp, high contrast

const rows = [['Note'], ['a long cell that has to wrap somewhere sensible']];
console.log(ascii.table(rows, { maxWidth: 24, wrap: true, balancedWrap: true }));

console.log(balancedWrap('I am a very long sentence here', 11));  // minimum raggedness
console.log(catmullRom(0, 10, 20, 30, 0.5));             // → 15 (smooth spline)
console.log(percentile([1, 2, 3, 4, 5], 50));            // → 3
```

Drop-in replacement for `1.6.1`.

### v1.6.1 — Phase 7 complete (progress groups) + gradient preset reuse

- 📊 **`createProgressGroup`** — several named bars under one title/theme, flicker-free (completes **Phase 7**)
- 🎨 **`presetStops(name)`** + **`hasPreset(name)`** — reuse a preset's colors anywhere
- 🖼️ **`gradientRect({ preset })`** — fill a rectangle from a named preset
- 🧪 **+45 tests**

```js
import { createProgressGroup, gradient, presetStops, gradientRect } from 'ansimax';

const group = createProgressGroup({ title: 'Deploying' });
group.add('api', 'API').add('web', 'Web');
group.update('api', 0.4, '12 MB/s');
group.complete('web');
group.render();

console.log(gradient('text', presetStops('viridis'), { mirror: true }));
console.log(gradientRect({ width: 40, height: 10, preset: 'plasma' }));
```

Drop-in replacement for `1.6.0`.

### v1.6.0 — Phase 7 progress meters + more gradient presets

- ⏱️ **`createETA`** — rolling-average time-remaining estimator (`eta()`, `rate()`, `progress()`)
- 📊 **`createThroughput`** — bytes/sec or ops/sec with auto-scaling units (`"1.5 MB/s"`)
- 🖥️ **`createLiveRegion`** — flicker-free multi-line region: redraws only changed lines
- 🎨 **8 new gradient presets** — `viridis`, `plasma`, `pastel`, `cyberpunk`, `mono`, `mint`, `dusk`, `cotton` (16 total)
- 🧪 **+35 tests**

```js
import { createETA, createThroughput, createLiveRegion } from 'ansimax';

// Both are rate meters, so they need two samples with time in between: one
// `update` has no interval to measure against and reports nothing yet.
const eta = createETA({ total: 1000 });
eta.update(0);
await new Promise((r) => setTimeout(r, 100));
eta.update(250);
console.log(eta.eta());              // "300ms" — 750 left at 2500/s

const tp = createThroughput({ unit: 'bytes' });
tp.update(0);
await new Promise((r) => setTimeout(r, 100));
tp.update(1572864);
console.log(tp.format());            // "15 MB/s"

const region = createLiveRegion();
region.render(['A: 10%', 'B: 0%']);
region.render(['A: 100%', 'B: 0%']); // only line A rewritten
```

Drop-in replacement for `1.5.2`.

### v1.5.2 — Documentation audit: every example verified copy-paste-runnable

- ✅ **All 52 README examples** executed against the real package and fixed (missing imports, self-contained snippets)
- ✅ **docs/examples-{mjs,cjs,ts}.md** — 33/33 blocks each pass (ran ESM/CJS, type-checked TS); fixed 8 real TS API/type bugs
- 🎬 **showcase.md rewritten** as one cohesive enterprise app ("Stardust Deploy") combining every module — not isolated snippets
- 📝 **No library code changed** — documentation-only quality release

Drop-in replacement for `1.5.1`.

### v1.5.1 — Tween/spring quality-of-life: repeat, yoyo, callbacks, stagger

- 🔁 **`repeat` + `yoyo`** — loop a tween N times (or `Infinity`), alternating direction
- 📣 **`onStart` / `onComplete`** — lifecycle callbacks on `tween` and `spring` (not fired on abort)
- 🎞️ **`stagger()`** — cascade a list of animations, each offset by `gap × index`
- 🧪 **+22 tests**
- 🔵 **Roadmap**: declared the frozen **AXSS → AXB** styling pipeline (Phase 15, awaiting `ansimax-native`)

```js
import { tween, stagger } from 'ansimax';

const draw = (v) => process.stdout.write(`\r${v.toFixed(2)}`);
const ctrl = new AbortController();
setTimeout(() => ctrl.abort(), 1500);
await tween({ from: 0, to: 1, duration: 200, repeat: Infinity, yoyo: true, onUpdate: draw, signal: ctrl.signal });

// stagger a list — each row's animation starts 80ms after the previous
const rows = [{ setOpacity(v) {} }, { setOpacity(v) {} }, { setOpacity(v) {} }];
await stagger(rows.map((row) => (s) =>
  tween({ from: 0, to: 1, duration: 200, onUpdate: (v) => row.setOpacity(v), signal: s })
), 80);
```

Drop-in replacement for `1.5.0`.

### v1.5.0 — Phase 6 closure: tween engine, spring physics, composition DSL

- 🎬 **Tween engine** — `tween()` interpolates numbers, arrays, and objects over time with easing
- 🌱 **Spring physics** — `spring()` react-spring-style (stiffness/damping/mass)
- 🔗 **Composition DSL** — `sequence`, `parallel`, `delay`, `tweenStep`, `springStep`
- 🧪 **+40 tests** · **Phase 6 complete**

```js
import { tween, spring, sequence, delay } from 'ansimax';

// `draw` is your render callback — here it just prints the current value
const draw = (v) => process.stdout.write(`\r${Math.round(v)}   `);

await tween({ from: 0, to: 100, duration: 1000, easing: 'easeOutCubic', onUpdate: draw });
await spring({ from: 0, to: 100, config: { stiffness: 210, damping: 20 }, onUpdate: draw });

await sequence([
  (s) => tween({ from: 0, to: 100, duration: 300, onUpdate: draw, signal: s }),
  delay(200),
  (s) => tween({ from: 100, to: 0, duration: 300, onUpdate: draw, signal: s }),
]);
```

All `AbortSignal`- and `reducedMotion`-aware. Drop-in replacement for `1.4.13`.

### v1.4.13 — Phase 2 & 3 improvements: mirror gradients, HSL interpolation, ramp registry

- 🔁 **Mirror gradients** — `mirror: true` reflects the palette (`A→B→C→B→A`) on `gradient`, `createGradient`, `gradientRect`
- 🎨 **Interpolation space** — `interpolation: 'rgb' | 'hsl' | 'oklab'` for vivid or perceptually-smooth blends
- 🖼️ **ASCII ramp registry** — `registerAsciiRamp` + 3 new presets (`minimal`, `thermal`, `hearts`)
- 🧪 **+27 tests**

```js
import { gradient, registerAsciiRamp, ascii } from 'ansimax';

gradient('symmetric', ['#ff0000', '#00ff00', '#0000ff'], { mirror: true });
gradient('vivid', ['#ff0000', '#0000ff'], { interpolation: 'hsl' });

registerAsciiRamp('retro', ' .oO0');
// `pixels` is a 2D array of { r, g, b } — here a tiny 2×2 sample
const pixels = [
  [{ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }],
  [{ r: 128, g: 128, b: 128 }, { r: 0, g: 0, b: 0 }],
];
console.log(ascii.fromImage(pixels, { ramp: 'retro' }));
```

Drop-in replacement for `1.4.12`.

### v1.4.12 — Logging integration + Phase 4/2 improvements

- 🪵 **Logging** — `createLogger()` with 7 levels, structured fields, child loggers, pluggable transports
- 🔌 **Drop-in shims** — `asConsole`, `pinoShim`, `winstonTransport`
- 🖊️ **Markdown `==highlight==`** — GFM/Obsidian mark support
- 📋 **`ascii.table` caption** — dimmed, centered note below the table
- 🧪 **+40 tests**

```js
import { createLogger } from 'ansimax';

const log = createLogger({ level: 'debug', name: 'api' });
log.info('server started', { port: 3000 });
log.child({ reqId: 'abc' }).debug('handling request');
```

**Phase 4 is now complete** (logging was the final item). Drop-in replacement for `1.4.11`.

### v1.4.11 — Phase 4 closure: theme registry, footnotes, HTML blocks

- 🎨 **Custom markdown themes** — `registerMarkdownTheme(name, palette)`, validated at registration
- 📌 **Footnotes** — `[^label]` + `[^label]: text`, numbered by first reference (GFM behavior)
- 🏷️ **HTML blocks** — `htmlMode: 'strip' | 'raw' | 'hide'` (CommonMark §4.6)
- 🧪 **+38 tests**

```js
import { registerMarkdownTheme, markdown } from 'ansimax';

registerMarkdownTheme('solarized', {
  h1: ['#b58900', '#cb4b16'], h2: '#cb4b16', h3: '#d33682',
  h4: '#6c71c4', h5: '#268bd2', h6: '#2aa198',
  code: '#b58900', codeBlockBorder: '#586e75', link: '#268bd2',
  blockquote: '#586e75', hr: '#586e75', tableHeader: '#cb4b16',
});

markdown.render('# Title\n\nCited[^a].\n\n[^a]: The note.', { theme: 'solarized' });
```

**Phase 4 is now complete.** Drop-in replacement for `1.4.10`.

### v1.4.10 — ascii module split + table minColWidth

- 🧩 **`ascii/` module split** — 1575-line `index.ts` → 9 focused modules (types/fonts/render/shapes/image/figlet/stream/table/index)
- 📏 **`ascii.table` `minColWidth`** — floor on column shrinking so narrow columns stay legible

```js
import { ascii } from 'ansimax';

const rows = [
  ['Name', 'Role', 'Location'],
  ['Ada Lovelace', 'Engineer', 'London'],
  ['Alan Turing', 'Researcher', 'Manchester'],
];
console.log(ascii.table(rows, { maxWidth: 30, minColWidth: 4 }));
// No column shrinks below 4 visible chars
```

The module split is pure rearrangement — the `ascii` namespace and all exports are 100% backward-compatible. The dependency graph is strictly layered and acyclic. Drop-in replacement for `1.4.9`.

### v1.4.9 — Table cell wrapping + coverage hardening

- 📝 **`ascii.table` cell wrapping** — `wrap: true` word-wraps long cells to multiple lines instead of truncating
- 🧪 **Coverage hardening** — closed remaining v1.4.8 branch gaps (reachable → tests, unreachable → documented `istanbul ignore`)

```js
import { ascii } from 'ansimax';

ascii.table([
  ['id', 'description'],
  ['1', 'a fairly long description that wraps neatly across several lines'],
], { maxWidth: 40, wrap: true });
```

Column sizing runs first (water-filling), then cells wrap within the resulting widths. Rows grow to fit their tallest cell. `wrap: false` (default) keeps v1.4.8 ellipsis behavior.

Drop-in replacement for `1.4.8`.

### v1.4.8 — Grids, tables, wrapping + scroll regions

Four additive features, zero breaking changes:

- 📊 **`ascii.table`** — auto-layout tables with 6 border styles + water-filling column sizing
- 🔲 **`panels.wrap`** — flex-wrap-style block flow (greedy bin-packing)
- 📐 **`grid` per-cell align** — `cellAlign: ['start', 'center', 'end']`
- 🖥️ **`cursor.scrollRegion` + `cursor.batch`** — DECSTBM scroll regions + atomic writes (Phase 5)
- 🧪 **+36 tests**

```js
import { ascii, panels, cursor } from 'ansimax';

// Auto-sized table (widest column shrinks first when over budget)
console.log(ascii.table([
  ['Name', 'Role', 'Commits'],
  ['Ada', 'Author', '1200'],
], { align: ['left', 'left', 'right'], maxWidth: 40 }));

// Wrap cards to fit the terminal width
const cards = ['A', 'B', 'C', 'D'].map((c) => ascii.box(c, { padding: 1 }));
console.log(panels.wrap(cards, { maxWidth: 60, gapX: 2, gapY: 1 }));

// Pinned header/footer with a scrolling body
process.stdout.write(cursor.scrollRegion(2, 23));
```

Drop-in replacement for `1.4.7`.

### v1.4.7 — Reference links + flexbox layout

Two roadmap items, zero breaking changes:

- 🔗 **Markdown reference links** — `[text][ref]`, `[text][]`, `[shortcut]` + `[ref]: url "title"` definitions
- 📐 **`panels.flex`** — flexbox-style layout with `justify` (start/end/center/between/around/evenly) + `grow` weights
- 🧪 **+30 tests**

```js
import { panels, ascii, markdown } from 'ansimax';

const [boxA, boxB, boxC] = ['A', 'B', 'C'].map((c) => ascii.box(c, { padding: 1 }));

// Flexbox layout
console.log(panels.flex([boxA, boxB, boxC], { width: 60, justify: 'between' }));
console.log(panels.flex([boxA, boxB], { width: 40, grow: [3, 1] }));  // A grows 3× as much

// Reference links
markdown.render(`
See [the docs][docs] and [shortcut].

[docs]: https://docs.example.com "Documentation"
[shortcut]: https://example.com
`);
```

Both build on v1.4.6 foundations (link placeholders + `distribute`). Every `flex` justify strategy conserves total width exactly.

Drop-in replacement for `1.4.6`.

### v1.4.6 — Consolidation v4 + math toolkit + autolinks

Maintenance + feature release. Zero breaking changes:

- 🧹 **`HEX_RE` consolidated** — 5 duplicate copies → 1 (`isHexColor`)
- 🔢 **New `utils/math` toolkit** — `lerp`, `smoothstep`, `mod`, `gcd`, `distribute`, and more (15 pure functions)
- 🔗 **Markdown autolinks** — `<https://…>` and bare URLs render as terminal hyperlinks
- 🧪 **+44 tests**

```js
import { smoothstep, distribute, mod } from 'ansimax';

smoothstep(0, 1, 0.25);      // → 0.15625 (Hermite easing)
distribute(10, 3);           // → [4, 3, 3] (sums exactly to 10)
mod(-1, 4);                  // → 3 (true modulo)

import { markdown } from 'ansimax';
markdown.render('Docs at https://example.com');  // clickable link
```

Drop-in replacement for `1.4.5`.

### v1.4.5 — Panels refactor + syntax highlighting

Two big improvements, zero breaking changes:

- 🎨 **Syntax highlighting** for code blocks (js/ts/json/bash with aliases)
- 📁 **Panels module refactored** from 1116-line monolith → 7 focused submodules
- 🧩 **`grid` decomposed** into 3 pure phases (resolve → pack → render)
- ➕ **3 new exports**: `highlightCode`, `tokenizeCode`, `isHighlightSupported`
- 🧪 **+50 tests**

```js
import { markdown } from 'ansimax';

console.log(markdown.render(`
\`\`\`js
const greet = (name) => \`Hello, \${name}!\`;
\`\`\`
`));
// Renders with keyword highlighting (const), string coloring, etc.
```

Supported languages: **js/javascript/jsx**, **ts/typescript/tsx**, **json**, **bash/sh/shell/zsh**.

Direct API:

```js
import { highlightCode, tokenizeCode, isHighlightSupported } from 'ansimax';

highlightCode('const x = 42;', 'js');    // ANSI-colored string
tokenizeCode('const x = 42;', 'js');     // [{ kind, text }, ...]
isHighlightSupported('cobol');            // false
```

Drop-in replacement for `1.4.4`.

### v1.4.4 — Grid areas + task lists + setext headings

Patch release finishing the Phase 4 roadmap:

- 🎨 **`panels.gridAreas`** — CSS Grid-style template areas with rectangle validation
- ✅ **Task lists** in markdown: `- [ ]` and `- [x]` (GFM syntax)
- 📄 **Setext headings** in markdown: `text\n===` (h1) and `text\n---` (h2)
- 🧪 **+27 tests** for all new features

```js
import { panels, markdown, ascii } from 'ansimax';

// CSS Grid template areas
panels.gridAreas(
  { header: 'HEAD', sidebar: 'SIDE', main: 'MAIN', footer: 'FOOT' },
  {
    areas: [
      ['header',  'header', 'header'],
      ['sidebar', 'main',   'main'  ],
      ['footer',  'footer', 'footer'],
    ],
  }
);

// Task lists render as [ ] / [✓]
markdown.render(`
- [ ] pending
- [x] done
- regular item
`);

// Setext headings work identically to # H1 / ## H2
markdown.render(`
Title
=====

Subtitle
--------
`);
```

Rectangle validation catches non-contiguous areas at compile time:
```
Error: areas: "foo" is not a rectangle — cells at [0,0]..[1,1]
       have 3 occurrences, expected 4
```

Drop-in replacement for `1.4.3`.

### v1.4.3 — Grid rowSpan + markdown escapes + nested lists

Patch release with 3 substantial new features:

- 🎯 **`panels.grid` rowSpan** — CSS Grid-style multi-row layouts using mark-and-pack algorithm
- ⛓️ **CommonMark escapes** in markdown: `\*`, `\_`, `\`, `\\`, `\[`, `\]`, `\~`
- 🌳 **Nested lists** in markdown — recursive indentation-based sublists with depth-aware bullets
- 🧪 **+27 tests** for all new features

```js
import { panels, ascii, markdown } from 'ansimax';

const [sidebar, top, bottom, side2] = ['nav', 'top', 'bottom', 'aside']
  .map((c) => ascii.box(c, { padding: 1 }));

// CSS Grid-style layout
console.log(panels.grid([sidebar, top, bottom, side2], {
  columns: 3,
  colSpan: [1, 2, 2, 1],
  rowSpan: [2, 1, 1, 1],
  cellHeight: 4,
}));

// Escape literal markdown characters
markdown.render('Show \\*literal asterisks\\*');

// Nested lists
markdown.render(`
- Outer
  - Nested
    - Deep
`);
```

**Note**: `Block.type === 'list'` items are now `ListItem[]` (was `string[]`).
Only affects external code using `parseBlocks` directly; `markdown.render` users are unaffected.

### v1.4.2 — Internal consolidation v3

Patch release continuing v1.3.7's DRY work. Zero behavior changes:

- ➕ **`ensureString(value)`** — coerce to string (null/undefined → '')
- ➕ **`clampNonNeg(n, fallback?)`** — non-negative integer with safe fallback
- ➕ **`clampPositiveInt(n, fallback?)`** — positive integer (≥ 1) with safe fallback
- 🧹 Removed **10 duplicate inline implementations** across components, frames, loaders, trees
- 🧪 **+18 tests** for the consolidated helpers

```js
import { ensureString, clampNonNeg, clampPositiveInt } from 'ansimax';

ensureString(null)              // → ''
clampNonNeg(-3)                 // → 0
clampPositiveInt(0)             // → 1  (clamped up)
clampPositiveInt(NaN, 10)       // → 10 (fallback)
```

Drop-in replacement for `1.4.1`.

### v1.4.1 — Grid v2 + markdown refactor

Patch release. Zero breaking changes:

- 🎯 **`panels.grid` — colSpan**: per-block column span (CSS Grid-style auto-flow)
- 📏 **`panels.grid` — cellHeight**: uniform row heights (complements `cellWidth`)
- 🔀 **`panels.grid` — flow**: `'row'` (default) or `'column'` auto-flow direction
- 📁 **`markdown` refactored** from 522-line monolith → 5 focused submodules (API unchanged)
- 🌳 Submodule imports enabled: `import { parseBlocks } from 'ansimax/markdown/block-parser'`
- 🧪 **+32 tests**

```js
import { panels, ascii } from 'ansimax';

const [header, sidebar, content] = ['Header', 'Nav', 'Content']
  .map((c) => ascii.box(c, { padding: 1 }));

// Header spans both columns, then sidebar + content side by side
console.log(panels.grid([header, sidebar, content], {
  columns: 2,
  colSpan: [2, 1, 1],
  cellHeight: 10,    // uniform row height
}));
```

Drop-in replacement for `1.4.0`.

### v1.4.0 — Phase 4 closure: Markdown rendering 🎉

**Minor release** completing Phase 4 with the new `markdown` module:

- 📝 **`markdown.render(source, opts?)`** — full markdown → terminal pipeline
- 🧩 **`markdown.parseBlocks` + `markdown.parseInline`** — low-level helpers
- 🎨 **Themes**: `'dark'` (default) and `'light'`
- 📐 Renders headings (h1–h6), bold/italic/strikethrough/code, lists, tables, blockquotes, HRs, links
- 🔗 Links use OSC 8 hyperlinks (clickable in modern terminals)
- 📦 Code blocks rendered in `ascii.box` with language label
- 🚀 **Zero new dependencies** — reuses existing `color`, `gradient`, `ascii`, `components`, `hyperlink`
- 🧪 **+54 tests** for parser + renderer

```js
import { markdown } from 'ansimax';

console.log(markdown.render(`
# Welcome

This is **bold** with \`code\` and [a link](https://example.com).

- Feature one
- Feature two

\`\`\`js
const x = 42;
\`\`\`
`));
```

Phase 4 is now complete. Later v1.4.x refinements: nested lists + task lists (v1.4.3–v1.4.4) ✅, syntax highlighting (v1.4.5) ✅, autolinks (v1.4.6) ✅. Still pending: CommonMark strict (reference links, footnotes).

### v1.3.7 — Internal consolidation + clamp helpers

Maintenance release focused on code cleanup. Zero behavior changes:

- ➕ **`clampPercent(value)`** — clamp + coerce to 0–100 range (NaN/non-numeric → 0)
- ➕ **`clampInt(value, min, max, fallback?)`** — integer clamp with safe fallback
- 🧹 Removed 5 duplicate copies of `isFiniteNumber` across modules (now imported from `utils/helpers`)
- 🧹 Removed 2 duplicate copies of `clampPercent` (components + loaders)
- 🧹 Removed 1 duplicate `clampInt` from images
- 🧪 **+13 tests** for the consolidated helpers

```js
import { clampPercent, clampInt } from 'ansimax';

clampPercent(150)              // → 100  (clamped)
clampPercent(NaN)              // → 0    (safe fallback)
clampInt(50.7, 0, 100)         // → 50   (floored + clamped)
clampInt(NaN, 0, 100, 25)      // → 25   (fallback when invalid)
```

Drop-in replacement for `1.3.6`.

### v1.3.6 — Branch coverage improvements

Maintenance release. Zero behavior changes:

- 🧪 **+19 tests** covering defensive branches in panels, frames, loaders
- 🧹 Improved `istanbul ignore` comments for genuinely unreachable branches
- ✅ Drop-in replacement for `1.3.5` — same `dist/` output

### v1.3.5 — Mathematical color science + cleanup

Patch release focused on math depth and code cleanliness. Zero breaking changes:

- 🎨 **Oklab color space** — `rgbToOklab` / `oklabToRgb`. Perceptually uniform gradients
- 🌈 **HSL color space** — `rgbToHsl` / `hslToRgb`. Hue rotation, color manipulation
- 🎯 **`lerpColor` / `gradientColor` / `gradientStops`** all accept `space: 'rgb' | 'hsl' | 'oklab'` (default `'rgb'`, retro-compatible)
- 🥄 **`mixColors(a, b, t, space)`** — semantic alias, accepts hex strings or RGB
- 📐 **`quantizeColor(color, levels)`** — palette reduction (posterize effect)
- ⚡ **`easings` library** — full Robert Penner set (quad/cubic/quart/quint/sine/expo/circ/back/elastic/bounce in/out/inOut)
- 🧮 **`isFiniteNumber` + `safeInt` + `clampByte`** — exported numeric helpers (consolidates 25+ duplicate defensive patterns)
- 🧪 **+82 tests** including math correctness validation

```js
import { lerpColor, easings, animate, mixColors } from 'ansimax';

// Perceptually-uniform gradient midpoint
mixColors('#ff0000', '#0000ff', 0.5, 'oklab');
// → { r: 140, g: 83, b: 162 } — vibrant magenta
// (vs naive RGB: { r: 128, g: 0, b: 128 } — muddy purple)

// Bouncing counter animation
await animate.countUp(0, 1000, {
  duration: 2000,
  easing: easings.easeOutBounce,
});
```

Drop-in replacement for `1.3.4`.

### v1.3.4 — Feature additions across animations, configure, utils

Patch release with opt-in additions to several modules. Zero breaking changes:

- 🎬 **`animate.shake(text, opts)`** — horizontal tremble effect for error feedback
- 🔢 **`animate.countUp(from, to, opts)`** — animated numeric counters with format/easing
- ⚙️ **`setConfigValue(key, value)`** — single-key config shortcut + `subscribeConfig` alias
- 🔗 **`hyperlink(url, label)`** — OSC 8 clickable terminal links (VS Code, iTerm2, WezTerm, Kitty...)
- 🧹 **`clearLine()`** — convenience helper for render loops
- 🎨 **`gradientStops(start, end, count)`** — procedural N-color stops
- 🛡️ **`escapeForRegex(str)`** — escape user input for regex literals
- 📏 **`measureBlock(block)`** — get ANSI-aware dimensions of multi-line text
- 📐 **`node-globals.d.ts`** — added `AsyncIterator`/`AsyncIterable`/`AsyncGenerator` ambient types
- 🧪 **+45 tests** across animations, configure, utils

```js
import { animate, hyperlink } from 'ansimax';

await animate.countUp(0, 1000, {
  duration: 1500,
  format: (n) => `$${n.toLocaleString()}`,
});

console.log(`See ${hyperlink('https://npmjs.com/ansimax', 'the npm page')}`);
```

Drop-in replacement for `1.3.3`.

### v1.3.3 — Features for panels, json, ascii

Patch release with new opt-in features. Zero breaking changes:

- 📐 **`panels.grid(blocks, opts)`** — N-column grid layout with auto-flow, gaps, alignment, and optional uniform cell width
- 🎯 **`panels.frame` + `ascii.box` + `ascii.divider`** all get a `titleAlign` (or `align`) option: `'left'`, `'center'` (default), `'right'`
- 🏷️ **`ascii.box` new `title` option** — show a label in the top border (expands box if title is wider than content)
- 📅 **`json.pretty` supports Map / Set / Date natively** — `Date(...)`, `Map(N) [...]`, `Set(N) [...]` in display mode
- 📤 **`json.pretty` new `mode: 'json'`** — produces strict, parseable JSON (no colors, drops undefined/functions/symbols, throws on circular)
- 🧪 **+38 tests** across panels + json + ascii

```js
import { panels, json, ascii } from 'ansimax';

const cards = ['Users: 1.2k', 'Revenue: $4.5k', 'Errors: 3', 'Uptime: 99.9%']
  .map((c) => ascii.box(c, { padding: 1 }));
const data = { users: 1200, revenue: 4500 };

// 2×2 grid of metric cards
console.log(panels.grid(cards, { columns: 2, gapX: 2 }));

// Title in box top border
console.log(ascii.box('content', { title: 'Section', titleAlign: 'left' }));

// Strict JSON output (parseable)
const out = json.pretty(data, { mode: 'json' });
JSON.parse(out);   // ✓ works
```

Drop-in replacement for `1.3.2`.

### v1.3.2 — Documentation polish for frames + images

Patch release with significantly improved JSDoc + IntelliSense coverage:

- 📝 **`frames` module** — `play`, `generate`, `live`, `morph`, `presets` now have full JSDoc with 17 runnable examples
- 📝 **`images` module** — `renderPixelArt`, `gradientRect`, `createCanvas`, `SPRITES` now have 18 runnable examples
- 🎯 **Total**: +35 new `@example` blocks visible in your editor

```js
import { frames, color } from 'ansimax';

const myFrames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧'];
const ctrl = new AbortController();
setTimeout(() => ctrl.abort(), 2000); // stop after 2s

await frames.play(myFrames, {
  interval: 80,
  loop: true,
  signal: ctrl.signal,
  onFrame: (f, i) => color.cyan(`[${i}] ${f}`),
}).promise;
```

Pure documentation release — no code, API, or test changes.
Drop-in replacement for `1.3.1`.

### v1.3.1 — Polish for panels + json

Patch release improving the modules from v1.3.0 with quality-of-life additions:

- 🎯 **`panels.center(block, opts)`** — center a block horizontally (and optionally vertically) in a known width
- 🖼️ **`panels.frame(block, opts)`** — lighter alternative to `ascii.box`: top/bottom rules only, with optional title + padding
- 📋 **`json.pretty` option `sortKeys`** — alphabetic key order for deterministic diffs
- 📐 **`json.pretty` option `inlineArrayMaxLength`** — short arrays of primitives now render as `[1, 2, 3]` on one line (default threshold: 60 chars)
- 🧪 **+26 tests** across panels + json modules

```js
import { panels, json, ascii } from 'ansimax';

// Center a box inside the terminal
console.log(panels.center(ascii.box('Hello'), { width: 80 }));

// Lighter decorative frame
console.log(panels.frame('Body', { title: 'Header', padding: 1 }));

// Sorted, with inline arrays
console.log(json.pretty({ zebra: [1, 2, 3], apple: 'A' }, { sortKeys: true }));
// {
//   "apple": "A",
//   "zebra": [1, 2, 3]
// }
```

Drop-in replacement for `1.3.0`.

### v1.3.0 — Phase 4 progress: Panels + JSON pretty-print

Minor release adding two new top-level modules — split layouts and JSON pretty-printing:

- 🪟 **`panels` module** — `vsplit` (columns) + `hsplit` (rows) with ANSI-aware width, alignment (`start`/`center`/`end`), gap, fixed-width mode, nesting
- 🎨 **`json` module** — colored JSON pretty-printer with depth limit, item limit, string truncation, circular reference detection
- 🛣️ **Phase 4 roadmap**: 8/15 → **10/15** complete

```js
import { panels, json, ascii } from 'ansimax';

// Side-by-side columns
console.log(panels.vsplit([
  ascii.box('Sidebar', { width: 20 }),
  ascii.box('Main',    { width: 40 }),
], { gap: 2 }));

// Pretty-print JSON
console.log(json.pretty({ name: 'app', tests: 2000 }, { maxDepth: 3 }));
```

Drop-in replacement for `1.2.8`. Two new modules, zero breaking changes.

### v1.2.8 — Documentation polish

Patch release with massively improved JSDoc + IntelliSense coverage:

- 📝 **`components` module** — `table`, `badge`, `status`, `timeline` now have full JSDoc with runnable examples
- 📝 **`loaders` module** — `loader.spin` and `loader.tasks` now show usage patterns in IntelliSense
- 📝 **`themes` module** — full JSDoc with switching, registering, subscribing examples
- 📝 **`animations` module** — `animate.typewriter` and `animate.fadeIn` show how to use abort signals, reduced-motion, custom colors
- 📝 **`ascii.box`** — 4 examples (basic, multiline, fixed-width, colored content)
- 📖 **Error codes section** in README — all 8 `ANSIMAX_*` codes documented

Total: ~30 new `@example` blocks visible in your editor. No code changes —
your existing programs run identically.

Drop-in replacement for `1.2.7`.

### v1.2.7 — Bug fixes + robustness

Patch release focused on edge case handling and better DX:

- 🐛 **`fromImage` rejects invalid dimensions explicitly** — `width: 0`, `NaN`, `Infinity` now return `''` instead of clamping silently
- 🐛 **`figletText('')` returns `''`** — previously returned empty rows
- 🛡️ **Non-rectangular grids handled gracefully** — rows of different widths no longer crash `fromImage`
- 🎯 **Error codes added throughout ASCII module** — `ANSIMAX_INVALID_FIGLET_HEADER`, `ANSIMAX_INVALID_FONT_NAME`, etc. for programmatic catch
- 📝 **Better error messages** — `parseFiglet` now includes a snippet of the problematic input

```js
try {
  ascii.registerFont('big', myFont);  // 'big' is reserved
} catch (e) {
  if (e.code === 'ANSIMAX_RESERVED_FONT_NAME') {
    ascii.registerFont('big', myFont, { force: true });  // override
  }
}
```

Drop-in replacement for `1.2.6`.

### v1.2.6 — ASCII module improvements

Patch release with ASCII engine improvements:

- 🎨 **4 new built-in ramps** — `binary`, `dots`, `shades`, `ascii64`
- 🖼️ **`bgColor` option** in `fromImage` — colors go on background (great with `ramp: 'binary'` for photo effect)
- 🔆 **`brightness` and `contrast`** pre-adjustment in `fromImage` — tune tonal range without re-processing
- 📏 **`kerning` option** in `figletText` — control space between glyphs
- 📄 **Multi-line `figletText`** — input with `\n` renders multiple FIGfont blocks with optional `lineSpacing`

```js
import { ascii } from 'ansimax';

// `pixels` is a 2D array of { r, g, b }
const pixels = Array.from({ length: 8 }, (_, y) =>
  Array.from({ length: 8 }, (_, x) => ({ r: x * 32, g: y * 32, b: 128 })),
);

// Photo-like rendering with colored background blocks
console.log(ascii.fromImage(pixels, {
  width: 80,
  bgColor: true,
  ramp: 'binary',
  brightness: 0.1,
  contrast: 0.2,
}));

// Multi-line banner with a built-in font (use ascii.figlet for built-ins)
console.log(ascii.figlet('TITLE', { font: 'big' }));
```

Drop-in replacement for `1.2.5`.

### v1.2.5 — Phase 3 complete: image-to-ASCII engine

Minor release closing the ASCII engine roadmap with 5 new features:

- 🖼️ **`ascii.fromImage(pixels, opts)`** — Image → ASCII converter (input: `PixelGrid`)
- 🎨 **Color ASCII rendering** — `color: true` preserves source colors
- 📐 **Floyd-Steinberg dithering** — `dither: 'floyd-steinberg'` for smoother tonal gradients
- 👤 **Face-optimized mode** — `faceMode: true` boosts midtone contrast for portraits
- 🔠 **Figlet (.flf) support** — `parseFiglet()` + `ascii.figletText()` for 250+ community fonts
- ⚡ **Bonus: Sobel edge detection** — `edgeDetect: 'sobel'` for line-art effects

```js
import { readFileSync } from 'node:fs';
import { ascii, parseFiglet } from 'ansimax';

// Build a small PixelGrid by hand (use sharp/jimp/etc for real images —
// see Image → ASCII section above)
const pixels = [
  [{ r: 255, g: 0, b: 0 }, { r: 0, g: 255, b: 0 }],
  [{ r: 0, g: 0, b: 255 }, { r: 255, g: 255, b: 0 }],
];

// Image to ASCII (input from sharp/jimp/etc, no decoder dependency)
console.log(ascii.fromImage(pixels, {
  width: 80,
  color: true,
  dither: 'floyd-steinberg',
  ramp: 'detailed',
}));

// Figlet rendering
const font = parseFiglet(readFileSync('./standard.flf', 'utf8'));
console.log(ascii.figletText('Hello!', font));
```

Drop-in replacement for `1.2.4`.

### v1.2.4 — Gradient utilities + inspectability

Patch release adding inspection metadata and a `reverseGradient()` helper:

- 🔍 **`ReusableGradient` exposes `.stops`, `.resolvedStops`, `.defaultOptions`** — all frozen, all read-only
- 🔄 **`reverseGradient()` helper** — flips a gradient's stop order (works with arrays or `ReusableGradient`)
- 🎯 **`presets` exported as canonical name** — alongside the existing `colorPresets` alias

```js
import { createGradient, reverseGradient } from 'ansimax';

const fire = createGradient(['#ff5555', '#ffb86c', '#f1fa8c']);
const ice  = reverseGradient(fire);

console.log(fire.stops);  // ['#ff5555', '#ffb86c', '#f1fa8c']  — read-only
console.log(fire('warm'));
console.log(ice('cool'));
```

Drop-in replacement for `1.2.3`.

### v1.2.3 — Gradient factory + performance

Patch release adding a performance-oriented API:

- ⚡ **`createGradient()` factory** — pre-resolves hex stops once for reuse, ~40-60% faster for animation loops and bulk colorizing
- 📖 More JSDoc with runnable examples
- 🎯 Matches the `ColorFn` signature — works as `colorFn` in `ascii.banner`, themes, etc.

```js
import { createGradient, ascii } from 'ansimax';

const fire = createGradient(['#ff5555', '#ffb86c', '#f1fa8c']);
console.log(fire('Reused colors!'));
console.log(ascii.banner('FIRE', { colorFn: fire }));
```

Drop-in replacement for `1.2.2`.

### v1.2.2 — Quality polish

Patch release focused on API ergonomics and robustness refinements.

- ✨ **`animateGradient` is now thenable** — `await animateGradient(...)` directly without `.done`
- 🎯 **Stable error codes** — theme errors carry `.code` properties (`ANSIMAX_UNKNOWN_THEME`, etc.) for programmatic catch
- 🛡️ **Sandbox safety** — `animateGradient` no longer crashes when `process.stdout` is unavailable (workers, edge runtimes)
- 📖 **Better JSDoc** — `gradient()` now shows full IntelliSense with examples
- 🐛 **README fix** — Easing Curves snippet now copy-paste runnable

Drop-in replacement for `1.2.0`.

### v1.2.0 — Phase 2 complete: animated, eased & conic gradients

Minor release closing the gradient engine roadmap with three powerful features:

- 🌊 **`animateGradient()`** — color flow over time with proper lifecycle (Promise, signal, fps, direction)
- 📐 **Easing curves** — `linear` / `ease-in` / `ease-out` / `ease-in-out` / `cubic-bezier` / custom functions
- ⭕ **Conic gradients** — `gradientRect({ style: 'conic', startAngle })` for radial sweeps

```js
import { animateGradient, sleep } from 'ansimax';

const ctrl = animateGradient('Loading...', ['#ff79c6', '#bd93f9', '#8be9fd']);
await sleep(3000);
ctrl.stop();
```

Fully backwards-compatible — every 1.1.x program runs identically.

### v1.1.2 — Maturity & robustness

Patch release focused on quality refinements — no API changes.

- 🛡️ **`process.setMaxListeners` defensive bump** — prevents `MaxListenersExceededWarning` in HMR / nodemon / ts-node-dev setups where ansimax modules re-register cursor-restore handlers
- 🧪 **Uniform `TypeError` for theme validation** — `themes.register()` now consistently throws `TypeError` for structural / type errors (was a mix of `Error` and `TypeError`)
- 🎯 **`themes.use()` throws `RangeError`** for unknown theme names (was `Error`) — better semantic match for "value out of allowed set"
- 📝 **Cleaner barrel re-exports** — header comment now documents legacy aliases and recommends canonical names

Drop-in replacement for `1.1.1`.

### v1.1.1 — Bug fixes + cleaner examples

Patch release fixing two bugs from real-world v1.1.0 testing, plus a refreshed examples folder.

- 🐛 **Fixed `box()` crash** with `padding: { x, y }` — now gracefully falls back to default for non-numeric padding (also handles NaN, Infinity, strings)
- 🐛 **Fixed `components.menu()` cursor leak** on abrupt exit (Ctrl+C, SIGTERM) — emergency cleanup handlers now restore the cursor even when the process is killed mid-menu
- 📚 **New examples** — 10 TypeScript examples + 2 plain JS variants (`all-in-one.mjs` for ESM, `all-in-one.cjs` for CommonJS)
- 📖 **READMEs updated** — preview GIFs in the header, comprehensive showcase GIF in the footer

No API changes — drop-in replacement for `1.1.0`.

### v1.1.0 — Comprehensive hardening + new features

A massive robustness pass across every module, plus a new `trees` module. **100% backward compatible** — every existing API works identically.

**Highlights:**

- 🌳 **New `trees` module** — builder API + plain-data API, 4 styles, cycle detection, algorithms (`walk`, `find`, `count`, `map`, `filter`)
- ⚙️ **`configure.ts` upgrades** — `onConfigKeyChange`, `pauseListeners` / `resumeListeners`, `withConfig()`, strict mode
- 🎨 **Themes** — per-instance isolation (multi-tenant safe), `tryUse`, `onChange` listeners, `unregister`, `bg*` helpers, dynamic `style(name)` accessor
- 🌈 **Colors** — `registerPreset` / `listPresets`, bounded LRU escape cache, NaN/Infinity-safe RGB, single-stop gradient UX
- 🖼️ **Images** — `Pixel` / `PixelGrid` exported, deep-clone `canvas.pixels`, defensive coords, ANSI cache LRU bounded
- 🔠 **ASCII** — `hasFont`, `measure`, `stream` with AbortSignal, grapheme-aware
- 🎞️ **Frames** — ref-counted cursor, crash-safe restore, `repeat: 0` = infinite, fps cap at 60, drift correction
- 🧱 **Components** — `menu([])` returns `MENU_CANCELLED` (no throw), defensive numeric inputs everywhere
- 🛠️ **Utils** — `setTitle`, `link` (OSC 8 hyperlinks), `bell`, `safeJson` (BigInt + circular), `once`, `escapeRegex`, `padBoth`, `nextTick`, `memoize` with custom keyFn, `debounce` with `maxWait`, throttled `onResize`
- 🧪 **Tests** — 4,023 tests across 44 suites, all green, 100% coverage

See [CHANGELOG.md](../CHANGELOG.md) for the complete version history with per-module breakdowns.

### v1.0.0 — Initial release

- Core modules: `color`, `animate`, `ascii`, `loader`, `frames`, `components`, `themes`, `images`, `configure`
- TypeScript types exported, ESM + CJS dual build
- Adaptive color rendering (NO_COLOR / FORCE_COLOR / TTY detection)
- `AbortSignal` support across all blocking APIs
- 750+ tests, 85%+ coverage

---

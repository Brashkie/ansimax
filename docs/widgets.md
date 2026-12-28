<div align="center">

# 🧩 Widgets

Every widget with its picture and its code.

**English** · [Español](widgets.es.md) · [← README](../README.md)

</div>

The pictures are not screenshots: the library draws them, from the same scenes you
can run. To see them live, with the mouse and every theme:

```bash
node examples/gallery/index.mjs            # all of them
node examples/gallery/index.mjs editor     # one
```

## In one minute

A widget is an object with a `spec`. Put the `spec` in the tree and it takes
keys, clicks, the wheel and the focus; call a method and it draws itself again.

```js
import { createApp, createDigits, createInput, createTitleBar } from 'ansimax';

const clock = createDigits({ value: '12:00' });
const name = createInput({ placeholder: 'your name' });

const app = createApp({
  styles: 'dracula',                       // any theme, or a function that names one
  root: {
    layout: 'rows',
    children: [
      createTitleBar({ title: 'hello' }).spec,
      { border: 'rounded', title: 'time', children: [clock.spec] },
      { border: 'rounded', title: 'name', children: [name.spec] },
    ],
  },
});

const timer = setInterval(() => clock.set(new Date().toTimeString().slice(0, 5)), 1000);
await app.done;                            // Ctrl+C
clearInterval(timer);
```

## Buttons

`createButton`

Five variants, a disabled state, and a tooltip under the pointer.

<img src="../media/tui-buttons.png" alt="Buttons" width="560"/>

```js
import { createApp, createButton } from 'ansimax';

const save = createButton({
  label: 'Save',
  variant: 'primary',               // default · primary · success · warning · error
  tooltip: 'Write it to disk',      // needs mouse: 'motion'
  onPress: () => app.stop('saved'),
});

const app = createApp({ styles: 'dracula', mouse: 'motion', root: save.spec });
await app.done;
```

## Fields

`createInput` · `createMaskedInput`

The rest of a word on offer (`→` takes it), numbers only, what is wrong and a mask.

<img src="../media/tui-inputs.png" alt="Fields" width="560"/>

```js
import { createInput, createMaskedInput } from 'ansimax';

const language = createInput({ suggest: ['TypeScript', 'Rust', 'Python'] });
const port = createInput({
  kind: 'integer',
  validate: (v) => (Number(v) < 65536 ? null : 'a port goes up to 65535'),
});
const card = createMaskedInput({ mask: '9999-9999', value: '42421337' });

port.set('99999');
console.log(port.error);      // 'a port goes up to 65535'
console.log(card.value);      // '4242-1337'
```

## Choices

`createCheckbox` · `createSwitch` · `createRadioGroup` · `createSlider` · `createSelectionList` · `createSelect`

One of many, several of many, yes or no, and how much. The slider can be dragged.

<img src="../media/tui-controls.png" alt="Choices" width="560"/>

```js
import { createRadioGroup, createSelectionList, createSlider, createSwitch } from 'ansimax';

const plan = createRadioGroup({
  value: 'team',
  options: [{ value: 'free', label: 'Free' }, { value: 'team', label: 'Team' }],
});
const volume = createSlider({ value: 65, onChange: (v) => console.log(v) });
const dark = createSwitch({ label: 'Dark mode', on: true });
const toppings = createSelectionList({ options: ['Olives', 'Basil'], selected: ['Basil'] });

volume.set(70);                                     // prints 70
console.log(plan.value, dark.value, toppings.value); // team true [ 'Basil' ]
```

## Data table

`createDataTable`

Sorts, scrolls and resizes its columns. It draws the rows on screen, so a hundred thousand cost what twenty do.

<img src="../media/tui-table.png" alt="Data table" width="560"/>

```js
import { createDataTable } from 'ansimax';

const table = createDataTable({
  cellSelection: true,
  columns: [
    { key: 'lane', title: 'Lane', align: 'right', width: 4 },
    { key: 'name', title: 'Swimmer', width: 20 },
  ],
  rows: [{ lane: 4, name: 'Joseph Schooling' }, { lane: 2, name: 'Michael Phelps' }],
});
table.sortBy('lane', 'asc');
console.log(table.sort);   // { key: 'lane', direction: 'asc' }
```

### Wider than the screen

`←` and `→` scroll it a column at a time. `fixedColumns` stay where they are, and
`fixedRows` stay under the header and out of the sort: totals, for instance.

<img src="../media/tui-pinned.gif" alt="A table with a fixed column and a fixed row" width="560"/>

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

## Trees and folders

`createTree` · `createDirectoryTree`

A folder is read when it is opened. One that cannot be read says why, in its place.

<img src="../media/tui-directory.png" alt="Trees and folders" width="560"/>

```js
import { createApp, createDirectoryTree } from 'ansimax';

const files = createDirectoryTree({
  path: '.',
  filter: (entry) => entry.name !== 'node_modules' && !entry.name.startsWith('.'),
  onSelect: (path) => app.stop(path),
});

const app = createApp({ styles: 'dracula', root: files.spec });
await app.done;
```

## Editor

`createTextArea`

Colours 14 languages as you type: an edit reads again the few tokens it can have changed. Line numbers, folding, undo, and selection with the mouse.

<img src="../media/tui-editor.png" alt="Editor" width="560"/>

<img src="../media/tui-editor.gif" alt="Typing in the editor" width="560"/>

```js
import { createTextArea } from 'ansimax';

const editor = createTextArea({
  value: 'def area(r):\n    return 3.14 * r ** 2',
  language: 'python',
  lineNumbers: true,
  onChange: (text) => console.log(text.length),
});
editor.insert('# circles\n');       // prints how long it is now
editor.undo();
```

## Lists

`createOptionList` · `createListView` · `createDigits`

`createOptionList` is for text; in `createListView` a row can be any node, as tall as it likes.

<img src="../media/tui-lists.png" alt="Lists" width="560"/>

```js
import { createDigits, createListView } from 'ansimax';

const times = createListView({
  gap: 1,
  items: ['12:30', '18:45'].map((time) => ({
    id: time, height: 3, content: createDigits({ value: time }).spec,
  })),
  onSelect: (id) => console.log(id),
});
console.log(times.value);   // 12:30
```

## Differences

`createDiffView` · `diffText`

The shortest diff there is (Myers), side by side or one under the other, with what changed inside each line marked and the rest folded. `n` and `p` go from change to change.

<img src="../media/tui-diff.png" alt="Differences" width="560"/>

```js
import { createDiffView, diffText } from 'ansimax';

const view = createDiffView({
  before: 'const pi = 3.14;\nrun();',
  after: '// circles\nconst pi = Math.PI;\nrun();',
  split: true,
});
console.log(view.added, view.removed);   // 2 1

console.log(diffText('a\nb', 'a\nc').map((l) => l.kind).join(' '));   // same removed added
```

## Bytes

`createHexView`

Numbers and text with one cursor for both. Opening a gigabyte costs what opening a kilobyte does.

<img src="../media/tui-hex.png" alt="Bytes" width="560"/>

```js
import { readFileSync } from 'node:fs';
import { createHexView } from 'ansimax';

const view = createHexView({ data: readFileSync('package.json') });
view.goTo(0x20);
console.log(view.value);   // 32
```

## JSON

`createJsonView`

Branches are built when they are opened, so a value that contains itself is no trouble. Its value is the path the cursor is on.

<img src="../media/tui-json.png" alt="JSON" width="560"/>

```js
import { createJsonView } from 'ansimax';

const view = createJsonView({ value: { users: [{ name: 'Ada' }] }, depth: 3 });
view.tree.reveal('users[0].name');
console.log(view.value);   // users[0].name
```

## Calendar

`createCalendar`

Days, weeks and months with the arrows, in any language, with no time zone to go wrong.

<img src="../media/tui-calendar.png" alt="Calendar" width="560"/>

```js
import { createCalendar } from 'ansimax';

const day = createCalendar({
  value: '2027-02-17',
  min: '2027-02-01',
  locale: 'es',
  weekStart: 1,
  onSelect: (date) => console.log(date),
});
console.log(day.set('2027-02-30'), day.value);   // false 2027-02-17
```

## Markdown

`createMarkdownView`

Headings, lists, tables and code, scrolled and folded to its box.

<img src="../media/tui-markdown.png" alt="Markdown" width="560"/>

```js
import { createMarkdownView } from 'ansimax';

const readme = createMarkdownView({ source: '# Hello\n\n- one\n- **two**' });
readme.setSource('# Another');
```

## Documents

`createMarkdownViewer`

Markdown files read the way pages are. `←` `→` choose a link and `Enter` opens it, from
where the document is; `Backspace` goes back to the row it was left at. The table of
contents follows the reading, and `t` puts it away.

<img src="../media/tui-documents.gif" alt="Reading documents that link to each other" width="640"/>

```js
import { createApp, createMarkdownViewer } from 'ansimax';

const docs = createMarkdownViewer({
  id: 'docs',
  path: 'README.md',
  onOpen: (url) => app.stop(url),      // https:, mailto:
});

const app = createApp({ styles: 'dracula', mouse: true, root: docs.spec });
app.focus('docs');
await app.done;
```

## Pages of widgets

`createTabs` · `createProgressBar`

A tab holds text, a widget, or a whole layout, and keeps its state while another is on
show. From inside a page, `Ctrl+PageUp` and `Ctrl+PageDown` change it. With `eta: true` a
bar says how long is left.

<img src="../media/tui-tabs.gif" alt="Tabs that hold widgets" width="560"/>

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

## Menus, tabs and dialogs

`createMenuBar` · `createTabs` · `createModal` · `createCollapsible` · `createToasts`

A dialog holds the focus until it closes and then gives it back. Anything can float over the rest with `float`.

<img src="../media/tui-overlays.png" alt="Menus, tabs and dialogs" width="560"/>

```js
import { createModal, createToasts } from 'ansimax';

const confirm = createModal({ title: 'Delete', content: () => 'Delete 3 files?' });
confirm.open();
console.log(confirm.isOpen);   // true

const toasts = createToasts();
toasts.show('Saved', 'success');   // goes away by itself after 4 s
```

## Pixels that move

`createStage`

A surface to draw on, thirty times a second: a game, a landscape, an effect.

<img src="../media/tui-llama.gif" alt="A llama jumping cacti" width="560"/>

```js
import { createApp, createStage } from 'ansimax';

const radar = createStage({
  width: 40,
  height: 40,
  draw(pixels, time) {
    pixels.rect(0, 0, 40, 40, 0x03140a, 0.12);         // what was there fades
    pixels.line(20, 20, 20 + Math.cos(time * 2) * 18, 20 + Math.sin(time * 2) * 18, 0x50fa7b);
  },
});
await createApp({ root: { border: 'rounded', title: 'radar', children: [radar.spec] } }).done;
```

Twenty-three made with it, and everything it can do: **[arcade.md](arcade.md)**.

## Pictures and animations

`createImage`

A PNG, a JPEG, a GIF or your own pixels, as big as there is room for. One with several
frames plays while it is on screen; `Space` stops it, and `←` and `→` go one at a time.

<img src="../media/tui-picture.gif" alt="One animation, four ways" width="760"/>

```js
import { createApp, createImage } from 'ansimax';

const cat = createImage({
  source: 'cat.gif',       // a path, the bytes of a file, a grid of pixels, or several
  mode: 'fine',            // fine · blocks · ascii · braille
  fit: 'contain',          // contain · cover · stretch
});
await createApp({ root: { border: 'rounded', title: 'cat', children: [cat.spec] } }).done;
```

`pause`, `seek`, `setSource`, `loop`, `speed` and `onEnd` do what they say.

## Titles with effects

`createBanner`

Big letters, or a drawing of your own in characters, that move.

<img src="../media/tui-banners.gif" alt="Six of the effects" width="640"/>

```js
import { createApp, createBanner } from 'ansimax';

const title = createBanner({
  text: 'hello',
  effect: 'fire',          // flow · shine · wave · decode · glitch · fire · rain · type · none
});
const cat = createBanner({ text: '', effect: 'wave', art: [' /\\_/\\ ', '( o.o )', ' > ^ < '] });

await createApp({ root: { layout: 'rows', children: [title.spec, cat.spec] } }).done;
```

## Somebody who talks

`createDialogue`

One line at a time, a letter at a time, with a portrait beside it if there is one. `Enter`
finishes the line and then goes on, and the arrows choose an answer. With `goto`, a story
has branches.

<img src="../media/tui-story.gif" alt="A conversation with two answers" width="640"/>

```js
import { createDialogue } from 'ansimax';

const talk = createDialogue({
  lines: [
    { name: 'Kaede', text: 'So. What do we do?', choices: [
      { label: 'Close it, quietly.' },
      { label: 'Go in.', goto: 'fight' },
    ] },
    { name: 'Kaede', text: 'You have never done anything quietly.', goto: null },
    { id: 'fight', name: 'Kaede', text: 'I was hoping you would say that.' },
  ],
  onEnd: () => console.log('the end'),
});

talk.next();                     // says the rest of the line
talk.handleKey({ name: 'down' });
talk.next();
console.log(talk.line.id);       // fight
```

A `portrait` is any node: a `createImage`, or a `createStage` that moves its mouth.

## Cards in columns

`createKanban`

The arrows choose a card and `Shift` takes it along; so do `H`, `J`, `K` and `L`, for the
terminals that keep `Shift` with an arrow for themselves. With the mouse, drag it.

<img src="../media/tui-kanban.gif" alt="A board with four columns" width="640"/>

```js
import { createKanban } from 'ansimax';

const board = createKanban({
  columns: [
    { id: 'todo', title: 'To do', cards: [{ id: 'csv', title: 'Export to CSV', note: 'api' }] },
    { id: 'doing', title: 'Doing', limit: 2, cards: [] },
    { id: 'done', title: 'Done', cards: [] },
  ],
  onMove: ({ card, from, to }) => console.log(`${card.title}: ${from} > ${to}`),
});
board.move('csv', 'doing');                    // Export to CSV: todo > doing
console.log(board.columns[1].cards.length);    // 1
```

## A year of days

`createActivity`

How much there was on each day, a week to a column. As many weeks as fit, up to a year. The
levels come from the days that had something, so one enormous day does not dim the rest.

<img src="../media/tui-activity.gif" alt="A year of commits" width="760"/>

```js
import { createActivity } from 'ansimax';

const commits = createActivity({
  end: '2026-12-31',
  data: { '2026-12-24': 1, '2026-12-27': 14, '2026-12-28': 9 },
  describe: (date, count) => `${count} commits on ${date}`,
});
console.log(commits.total);      // 24
```

## Themes

`styles` takes the name of a theme, a stylesheet of your own, or a function that
answers either: change what it reads and the whole application changes.

<img src="../media/tui-theming.gif" alt="The same screen in six themes" width="640"/>

```js
import { createApp, createButton, createStyleSheet, signal, themeRules } from 'ansimax';

const styles = createStyleSheet({
  ...themeRules('nord'),
  'button.primary': { bg: '#ff8800', color: '#000000' },
  '*:focus-within': { borderColor: '#ff8800' },
});
const go = createButton({ label: 'Go', variant: 'primary' });
await createApp({ styles, root: go.spec }).done;

const name = signal('nord');
const app = createApp({ styles: () => name.get(), root: go.spec });
name.set('ocean');
await app.done;
```

## The rest

| Widget | What it is |
|---|---|
| `createTitleBar` | a title across the top, and something at its right end |
| `createStatusBar` | three groups along the bottom |
| `createKeyHints` | which keys do what |
| `createCommandPalette` | every command, found by a few letters |
| `createSpinner` | something is going on; it stops when it leaves the screen |
| `createProgressBar` | how far along, and with `eta: true` how long is left |
| `createLiveSparkline` | the last values of something, on one row |
| `createLogView` | lines that arrive, followed until you scroll up |
| `createScrollView` | anything taller than its box |
| `createSplit` | two panes and a divider to drag |
| `createSwitcher` | several pages in one place |
| `createSelect` | a list that opens under its value |
| `createMenu` | a menu where you clicked |
| `createLink` | something to open |
| `createRule` | a line between things |
| `createPlaceholder` | a box that says how big it is |

## Testing one

`createPilot` runs an application with no terminal. `pilot.svg()` is how the
pictures on this page were taken.

```js
import { createInput, createPilot } from 'ansimax';

const name = createInput({ id: 'name' });
const pilot = createPilot({ width: 20, height: 1, root: name.spec });
pilot.type('Ada');
console.log(name.value);                      // Ada
console.log(pilot.svg().startsWith('<svg'));  // true
pilot.stop();
```

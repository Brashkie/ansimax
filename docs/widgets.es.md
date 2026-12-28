<div align="center">

# 🧩 Widgets

Cada widget con su imagen y su código.

[English](widgets.md) · **Español** · [← README](../README.es.md)

</div>

Las imágenes no son capturas: las dibuja la librería, a partir de las mismas
escenas que puedes ejecutar. Para verlas en vivo, con ratón y todos los temas:

```bash
node examples/gallery/index.mjs            # todas
node examples/gallery/index.mjs editor     # una
```

## En un minuto

Un widget es un objeto con un `spec`. Pon el `spec` en el árbol y recibe teclas,
clics, la rueda y el foco; llama a un método y se vuelve a dibujar.

```js
import { createApp, createDigits, createInput, createTitleBar } from 'ansimax';

const clock = createDigits({ value: '12:00' });
const name = createInput({ placeholder: 'tu nombre' });

const app = createApp({
  styles: 'dracula',                       // cualquier tema, o una función que lo nombre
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

## Botones

`createButton`

Cinco variantes, un estado deshabilitado, y un tooltip bajo el puntero.

<img src="../media/tui-buttons.png" alt="Botones" width="560"/>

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

## Campos

`createInput` · `createMaskedInput`

El resto de la palabra ofrecido (`→` lo acepta), solo números, qué está mal y una máscara.

<img src="../media/tui-inputs.png" alt="Campos" width="560"/>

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

## Opciones

`createCheckbox` · `createSwitch` · `createRadioGroup` · `createSlider` · `createSelectionList` · `createSelect`

Uno de varios, varios de varios, sí o no, y cuánto. El slider se arrastra.

<img src="../media/tui-controls.png" alt="Opciones" width="560"/>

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

## Tabla de datos

`createDataTable`

Ordena, hace scroll y cambia el ancho de sus columnas. Dibuja las filas en pantalla, así que cien mil cuestan lo que veinte.

<img src="../media/tui-table.png" alt="Tabla de datos" width="560"/>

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

### Más ancha que la pantalla

`←` y `→` la mueven de columna en columna. `fixedColumns` se quedan en su sitio, y
`fixedRows` se quedan bajo la cabecera y fuera del orden: los totales, por ejemplo.

<img src="../media/tui-pinned.gif" alt="Una tabla con una columna y una fila fijas" width="560"/>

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

## Árboles y carpetas

`createTree` · `createDirectoryTree`

Una carpeta se lee al abrirla. La que no se puede leer dice por qué, en su lugar.

<img src="../media/tui-directory.png" alt="Árboles y carpetas" width="560"/>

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

Colorea 14 lenguajes mientras escribes: una edición relee los pocos tokens que pudo cambiar. Números de línea, plegado, deshacer y selección con el ratón.

<img src="../media/tui-editor.png" alt="Editor" width="560"/>

<img src="../media/tui-editor.gif" alt="Escribiendo en el editor" width="560"/>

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

## Listas

`createOptionList` · `createListView` · `createDigits`

`createOptionList` es para texto; en `createListView` una fila puede ser cualquier nodo, del alto que quiera.

<img src="../media/tui-lists.png" alt="Listas" width="560"/>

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

## Diferencias

`createDiffView` · `diffText`

El diff más corto que hay (Myers), lado a lado o uno bajo otro, con lo que cambió dentro de cada línea marcado y el resto plegado. `n` y `p` van de cambio en cambio.

<img src="../media/tui-diff.png" alt="Diferencias" width="560"/>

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

Números y texto con un solo cursor para los dos. Abrir un gigabyte cuesta lo que abrir un kilobyte.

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

Las ramas se construyen al abrirlas, así que un valor que se contiene a sí mismo no da problemas. Su valor es la ruta donde está el cursor.

<img src="../media/tui-json.png" alt="JSON" width="560"/>

```js
import { createJsonView } from 'ansimax';

const view = createJsonView({ value: { users: [{ name: 'Ada' }] }, depth: 3 });
view.tree.reveal('users[0].name');
console.log(view.value);   // users[0].name
```

## Calendario

`createCalendar`

Días, semanas y meses con las flechas, en cualquier idioma, sin zona horaria que falle.

<img src="../media/tui-calendar.png" alt="Calendario" width="560"/>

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

Títulos, listas, tablas y código, con scroll y ajustado a su caja.

<img src="../media/tui-markdown.png" alt="Markdown" width="560"/>

```js
import { createMarkdownView } from 'ansimax';

const readme = createMarkdownView({ source: '# Hello\n\n- one\n- **two**' });
readme.setSource('# Another');
```

## Documentos

`createMarkdownViewer`

Archivos Markdown leídos como páginas. `←` `→` eligen un enlace y `Enter` lo abre, desde
donde está el documento; `Backspace` vuelve a la fila en que lo dejaste. El índice sigue
la lectura, y `t` lo esconde.

<img src="../media/tui-documents.gif" alt="Leyendo documentos enlazados entre sí" width="640"/>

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

## Páginas de widgets

`createTabs` · `createProgressBar`

Una pestaña contiene texto, un widget o un layout entero, y conserva su estado mientras
se ve otra. Desde dentro de una página, `Ctrl+PageUp` y `Ctrl+PageDown` la cambian. Con
`eta: true`, una barra dice cuánto falta.

<img src="../media/tui-tabs.gif" alt="Pestañas con widgets dentro" width="560"/>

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

## Menús, pestañas y diálogos

`createMenuBar` · `createTabs` · `createModal` · `createCollapsible` · `createToasts`

Un diálogo retiene el foco hasta que se cierra y luego lo devuelve. Cualquier cosa puede flotar sobre el resto con `float`.

<img src="../media/tui-overlays.png" alt="Menús, pestañas y diálogos" width="560"/>

```js
import { createModal, createToasts } from 'ansimax';

const confirm = createModal({ title: 'Delete', content: () => 'Delete 3 files?' });
confirm.open();
console.log(confirm.isOpen);   // true

const toasts = createToasts();
toasts.show('Saved', 'success');   // goes away by itself after 4 s
```

## Píxeles que se mueven

`createStage`

Una superficie donde dibujar, treinta veces por segundo: un juego, un paisaje, un efecto.

<img src="../media/tui-llama.gif" alt="Una llama saltando cactus" width="560"/>

```js
import { createApp, createStage } from 'ansimax';

const radar = createStage({
  width: 40,
  height: 40,
  draw(pixels, time) {
    pixels.rect(0, 0, 40, 40, 0x03140a, 0.12);         // lo que había se desvanece
    pixels.line(20, 20, 20 + Math.cos(time * 2) * 18, 20 + Math.sin(time * 2) * 18, 0x50fa7b);
  },
});
await createApp({ root: { border: 'rounded', title: 'radar', children: [radar.spec] } }).done;
```

Veintitrés hechas con él, y todo lo que sabe hacer: **[arcade.es.md](arcade.es.md)**.

## Imágenes y animaciones

`createImage`

Un PNG, un JPEG, un GIF o tus propios píxeles, tan grande como haya sitio. Si tiene varios
cuadros, se reproduce mientras está en pantalla; `Espacio` lo detiene, y `←` y `→` van de uno
en uno.

<img src="../media/tui-picture.gif" alt="Una animación, de cuatro formas" width="760"/>

```js
import { createApp, createImage } from 'ansimax';

const cat = createImage({
  source: 'cat.gif',       // una ruta, los bytes de un archivo, una grilla de píxeles, o varias
  mode: 'fine',            // fine · blocks · ascii · braille
  fit: 'contain',          // contain · cover · stretch
});
await createApp({ root: { border: 'rounded', title: 'cat', children: [cat.spec] } }).done;
```

`pause`, `seek`, `setSource`, `loop`, `speed` y `onEnd` hacen lo que dicen.

## Títulos con efectos

`createBanner`

Letras grandes, o un dibujo tuyo hecho de caracteres, que se mueven.

<img src="../media/tui-banners.gif" alt="Seis de los efectos" width="640"/>

```js
import { createApp, createBanner } from 'ansimax';

const title = createBanner({
  text: 'hello',
  effect: 'fire',          // flow · shine · wave · decode · glitch · fire · rain · type · none
});
const cat = createBanner({ text: '', effect: 'wave', art: [' /\\_/\\ ', '( o.o )', ' > ^ < '] });

await createApp({ root: { layout: 'rows', children: [title.spec, cat.spec] } }).done;
```

## Alguien que habla

`createDialogue`

Una línea a la vez, letra por letra, con un retrato al lado si lo hay. `Enter` termina la
línea y luego sigue, y las flechas eligen una respuesta. Con `goto`, una historia tiene
ramas.

<img src="../media/tui-story.gif" alt="Una conversación con dos respuestas" width="640"/>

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

talk.next();                     // dice lo que falta de la línea
talk.handleKey({ name: 'down' });
talk.next();
console.log(talk.line.id);       // fight
```

Un `portrait` es cualquier nodo: un `createImage`, o un `createStage` que mueve la boca.

## Tarjetas en columnas

`createKanban`

Las flechas eligen una tarjeta y `Shift` se la lleva; también `H`, `J`, `K` y `L`, para las
terminales que se guardan `Shift` con una flecha. Con el ratón, arrástrala.

<img src="../media/tui-kanban.gif" alt="Un tablero con cuatro columnas" width="640"/>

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

## Un año de días

`createActivity`

Cuánto hubo cada día, una semana por columna. Tantas semanas como quepan, hasta un año. Los
niveles salen de los días que tuvieron algo, así que un día enorme no apaga a los demás.

<img src="../media/tui-activity.gif" alt="Un año de commits" width="760"/>

```js
import { createActivity } from 'ansimax';

const commits = createActivity({
  end: '2026-12-31',
  data: { '2026-12-24': 1, '2026-12-27': 14, '2026-12-28': 9 },
  describe: (date, count) => `${count} commits on ${date}`,
});
console.log(commits.total);      // 24
```

## Temas

`styles` recibe el nombre de un tema, una hoja de estilos tuya, o una función que
devuelva cualquiera de los dos: cambia lo que lee y cambia toda la aplicación.

<img src="../media/tui-theming.gif" alt="La misma pantalla en seis temas" width="640"/>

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

## El resto

| Widget | Qué es |
|---|---|
| `createTitleBar` | un título arriba, y algo en su extremo derecho |
| `createStatusBar` | tres grupos a lo largo de la parte baja |
| `createKeyHints` | qué hace cada tecla |
| `createCommandPalette` | todos los comandos, encontrados con unas letras |
| `createSpinner` | algo está pasando; se detiene al salir de pantalla |
| `createProgressBar` | cuánto va, y con `eta: true` cuánto falta |
| `createLiveSparkline` | los últimos valores de algo, en una fila |
| `createLogView` | líneas que llegan, seguidas hasta que subes |
| `createScrollView` | cualquier cosa más alta que su caja |
| `createSplit` | dos paneles y un divisor que se arrastra |
| `createSwitcher` | varias páginas en un mismo lugar |
| `createSelect` | una lista que se abre bajo su valor |
| `createMenu` | un menú donde hiciste clic |
| `createLink` | algo que abrir |
| `createRule` | una línea entre cosas |
| `createPlaceholder` | una caja que dice cuánto mide |

## Probar uno

`createPilot` ejecuta una aplicación sin terminal. Con `pilot.svg()` se hicieron
las imágenes de esta página.

```js
import { createInput, createPilot } from 'ansimax';

const name = createInput({ id: 'name' });
const pilot = createPilot({ width: 20, height: 1, root: name.spec });
pilot.type('Ada');
console.log(name.value);                      // Ada
console.log(pilot.svg().startsWith('<svg'));  // true
pilot.stop();
```

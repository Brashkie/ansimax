# Ansimax — Notas de release

Cada release, con los ejemplos que vinieron con él. El historial escueto y
legible por máquina está en [CHANGELOG.md](../CHANGELOG.md).

[← Volver al README](../README.es.md)

---


### v1.15.2 — Una sola forma de redibujar, y una limpieza a fondo

Las primeras fases se revisaron de nuevo, corriéndolas en una terminal simulada con textos de
todo tipo. Lo que se dibuja sobre sí mismo era lo que más fallaba: cada animación, loader y
prompt tenía su propia forma de volver al inicio, y casi todas contaban líneas y no filas.
Ahora comparten una.

```js
import { animate, asciiTable } from 'ansimax';

await animate.fadeIn('Dos líneas,\ny aparecen las dos', { duration: 300 });
console.log(asciiTable([
  ['Paso', 'Notas'],
  ['Build', 'compila\ny empaqueta'],
  ['日本語', 'también se alinea'],
]));
```

**Corregido, todo publicado antes.** Animaciones y spinners con varias líneas, o más anchos
que la terminal. Menús más altos que ella. Saltos de línea en las celdas de una tabla. Emoji
partidos por los gradientes. Etiquetas en chino, japonés o coreano desalineadas. Tamaños que
colgaban el proceso. La lista completa está en el [CHANGELOG](../CHANGELOG.md).

**Más rápido.** `createImage` dibuja entre 2,9 y 4,7 veces más rápido, según el modo, y
`decodeGIF` tarda una cuarta parte menos.

**Qué mirar al actualizar.**

- `animate.fadeOut` quita su texto al terminar. Antes lo dejaba ahí, atenuado.
- Con `newline: false`, una animación deja el cursor al final de su texto.
- `loader.progress` se corta al ancho de la terminal.
- `gradient` descarta los escapes de su texto salvo que `preserveAnsi` sea `true`.

---

### v1.15.1 — Anime, letras que se mueven, y cinco widgets nuevos

<img src="../media/tui-awakening.gif" alt="Kaede abre los ojos" width="640"/>

Todo lo que dibuja `createStage` puede tener ocho píxeles por carácter en vez de dos. La
misma escena, más nítida, o hecha de letras:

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

Cinco widgets que no existían, cada uno con su imagen y su código en **[la guía de widgets](widgets.es.md)**:
`createImage`, `createBanner`, `createDialogue`, `createKanban` y `createActivity`.

Tus propias animaciones se ven con una línea:

```bash
node node_modules/ansimax/examples/arcade/play.mjs gato.gif             # PNG, JPEG o GIF
node node_modules/ansimax/examples/arcade/play.mjs foto.png ascii
node node_modules/ansimax/examples/arcade/play.mjs video.mp4 ascii        # cualquier video, si tienes ffmpeg
```

**Arreglado, todo publicado antes.** La última letra de un `gradient` salía con su primer
color. `loader.tasks` borraba cada tarea cuando empezaba la siguiente, ponía su marca dos
veces, y con `parallel: true` las escribía todas en una fila. Todo apareció al volver a hacer
las capturas antiguas.

**Qué mirar al actualizar.** `loader.tasks({ parallel: true })` nombra cada tarea cuando
termina, y ya no cuando empieza.

---

### v1.15.0 — Videojuegos, páginas de widgets, tablas con scroll horizontal, y documentos

<img src="../media/tui-trailer.gif" alt="Videojuegos, paisajes y efectos en una terminal" width="640"/>

`createStage` pone píxeles que se mueven dentro de una aplicación: treinta cuadros por
segundo, con teclas. En el paquete vienen cinco juegos, cuatro paisajes y seis efectos hechos
con él:

```bash
node node_modules/ansimax/examples/arcade/index.mjs
```

Cómo escribir uno está en **[arcade.es.md](arcade.es.md)**.

<img src="../media/tui-documents.gif" alt="Leyendo documentos enlazados entre sí" width="640"/>

Una pestaña ya puede contener widgets, no solo texto:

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

Una tabla más ancha que la pantalla se mueve, y lo que importa se queda en su sitio:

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

Y `createMarkdownViewer` lee documentos enlazados entre sí, con vuelta atrás e índice.
Todo, con imágenes, está en **[la guía de widgets](widgets.es.md)**.

**Arreglado.** En 1.14.1 no había forma de llegar a las columnas que quedaban fuera de
una tabla; `createMarkdownView` cortaba los párrafos en su borde en vez de plegarlos; y a
un título que repetía una palabra del texto anterior se le asignaba otra fila.

**Más rápido.** Una tabla de 60 columnas se dibuja en 41 µs, antes 315: solo se calculan
las columnas en pantalla.

**Qué mirar al actualizar.** Sin `height`, `createMarkdownView` llena su caja en vez de
ocupar 20 filas, y pliega el texto; `render: { wrap: false }` lo deja como antes. En una
tabla que no cabe, `←` y `→` ahora la mueven.

---

### v1.14.1 — Todos los widgets, en color, e imágenes que lo prueban

<img src="../media/tui-dashboard.gif" alt="Un panel en la terminal" width="720"/>

Un tema es ahora una palabra, y llega a todos los widgets:

```js
import { createApp, createDirectoryTree } from 'ansimax';

const files = createDirectoryTree({ path: '.' });
await createApp({ styles: 'nord', root: files.spec }).done;
```

Un widget al que le dices algo se vuelve a dibujar, así que esto funciona sin
ninguna tecla de por medio:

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

**Si usas el TUI o los prompts, actualiza por los arreglos.** Esto estaba en 1.14.0:

| en 1.14.0 | ahora |
|---|---|
| un widget cambiado desde un temporizador se veía en la siguiente tecla | se dibuja |
| el proceso seguía vivo tras la aplicación o el último prompt | termina |
| tablas, árboles y el editor no mostraban cursor | lo muestran |
| medían diez filas, fuera cual fuera su caja | la llenan |
| `onMount` corría solo para lo que estaba al inicio | corre cuando un nodo entra y sale |
| un toast se quedaba hasta que algo redibujara | se va cuando se cumple su tiempo |
| `npm run verify` fallaba en Windows | corre |

Nuevo: carpetas, JSON, bytes, diferencias, un calendario, listas de cualquier nodo,
un spinner, una barra de título y un placeholder; un editor que resalta 14
lenguajes; campos que sugieren y validan; tooltips; y `frameToSvg`, que convierte un
cuadro en imagen. Cada uno con su imagen y su código en
**[la guía de widgets](widgets.es.md)**.

Medido contra 1.14.0: `sliceAnsi` sobre una línea con color 119 → 3,3 µs, y el ancho
de texto CJK 25,6 → 0,4 µs. Una tecla en un archivo resaltado de 1.056 líneas cuesta
32 µs; releer el archivo costaría 2.237.

---

### v1.14.0 — Celdas, grids, y widgets que funcionan donde los pones

La base del renderer es nueva. Un cuadro eran strings, y un string con color no
tiene columnas; ahora es un glifo y un estilo por celda, en arrays tipados. Eso
lo volvió correcto, y después lo volvió rápido.

**Si usas la TUI, actualiza por los arreglos.** Esto estaba en la 1.13.0:

| en la 1.13.0 | ahora |
|---|---|
| un cambio después de un color caía en otra columna: 385 de 400 cuadros con color al azar salían mal en un terminal real | 0 mal en 18.000 |
| `count: 10` → `count: 9` dejaba `count: 90` en pantalla, y las filas que desaparecían se quedaban | se limpian |
| un widget en el árbol ignoraba el teclado, y un clic cambiaba su valor pero no la pantalla | funciona con solo estar en el árbol |
| `✓ ✔ ✗ ★ ⚠ ❯ ❤` medían dos columnas; el terminal dibuja una, así que toda tabla con un `✓` salía torcida | se mide con los datos de Unicode |
| dos paneles `'1fr'` junto a uno fijo salían 35 y 13 | 24 y 24 |
| partir texto en japonés o chino repetía caracteres en el salto de línea | ya no |
| arrastrar el divisor de `createSplit` perdía el primer paso | ya no |

```js
import { createPilot, createSelect, createInput } from 'ansimax';

const theme = createSelect({ id: 'theme', options: ['nord', 'dracula'], value: 'nord' });
const name = createInput({ id: 'name', placeholder: 'nombre' });

const pilot = createPilot({
  width: 40, height: 6,
  root: {
    layout: 'grid', width: 40, height: 6, gap: 1,
    grid: { columns: [16, '1fr'], rows: ['1fr'], areas: ['side main'] },
    children: [
      { area: 'side', border: 'rounded', title: 'tema', children: [theme.spec] },
      { area: 'main', border: 'rounded', title: 'tú', children: [name.spec] },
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
╭ tema ────────╮ ╭ tú ─────────────────╮
│ dracula    ▾ │ │Ada ✓                │
│              │ │                     │
│              │ │                     │
│              │ │                     │
╰──────────────╯ ╰─────────────────────╯
```

**Layout.** `layout: 'grid'` con áreas con nombre, spans y pistas `auto`;
`float`, para lo que va encima del resto; contenedores que recortan y hacen
scroll, con su barra. **Widgets.** `createButton`, `createInput`,
`createMaskedInput`, `createSelect`, `createOptionList`, `createSelectionList`,
`createCollapsible`, `createScrollView`, `createSwitcher`, `createMarkdownView`,
`createLink`, `createDigits`, `createRule`, `createProgressBar`,
`createLiveSparkline`, `createKeyHints`. **Tests.** `createPilot` escribe, hace
clic, arrastra y pega por el camino real de entrada, y lee el cuadro real.

**Velocidad**, contra la 1.13.0. Cuarenta paneles con borde en 200×50,
microsegundos por cuadro, mediana, cada uno en su propio proceso:

| | 1.13.0, Node | **1.14.0, Node** | 1.14.0, Bun |
|---|--:|--:|--:|
| cambia un panel | 964 | **49–63** | 41–44 |
| cambian todos | 1.209 | **96–102** | 91–94 |
| lista de 200 filas, con scroll | — | **94–96** | 76–77 |
| lista de 2.000 filas, con scroll | — | **284–295** | 197–202 |
| bytes, un panel | 38 (y mal) | **58** | 58 |
| bytes, todos | 810 (y mal) | **852** | 852 |

El script es `bench/compare/dashboard-ansimax.mjs`.

**Los algoritmos que hay detrás**

- *Qué celdas reescribir.* Cruzar un tramo sin cambios escribiendo o moviendo el
  cursor parece un problema de camino mínimo cuando los estilos cuestan. No lo
  es: el tramo que sigue termina en su propio estilo de cualquier forma, así que
  cada hueco se decide solo. Los tests lo comprueban contra programación dinámica.
- *Qué filas repintar.* Una fila depende de los nodos que la cubren y de nada
  más, así que repintar solo las dañadas es exacto. 40.000 cuadros al azar, con
  grids y scroll, dieron celda por celda lo mismo que pintar desde cero.
- *Repartir el espacio.* Water-filling, que es exacto, en lugar de un simplex,
  que minimiza otra cosa. 30,4 → 1,3 µs.
- *Máscaras del QR.* Treinta y dos módulos a la vez: entre 3,8 y 4,9 veces más
  rápido, y 0 de 22.911.360 módulos distintos de la 1.13.0.

```
jest               5.460 tests / 72 suites
cobertura          100% statements · functions · lines
verify:algos       1.718.728 comparaciones vs 1.12.2, 0 sin explicar
```


### v1.13.0 — Primero las cajas, después el contenido

Hasta la 1.12.2 el árbol de componentes era *dirigido por el contenido*:
`layout: 'rows' | 'columns'` más un `gap`, cada nodo recibiendo la terminal
entera como tamaño, y el rect de un nodo sacado de lo que su `view` hubiera
dibujado. Esta release lo invierte — primero se resuelven las cajas, después
cada nodo dibuja dentro de la suya.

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

`width` / `height` aceptan un número, una fracción (`'2fr'`) o `'auto'`, con
`minWidth` / `maxWidth` / `minHeight` / `maxHeight`, `padding`, `border` con
`title`, y `overflow: 'visible' | 'hidden' | 'scroll'`.

**Sin un segundo sistema de restricciones.** `src/solver/` tiene Cassowary
desde la fase 11 y esto no lo usa. Un layout en árbol es jerárquico —una vez
que se conoce la caja del padre, sus hijos son un problema de ajuste de un
eje, y nada de fuera de ese padre puede cambiar la respuesta— así que
`solveLayout` recorre padres primero y llama al `solveSizes` que ya existía,
una vez por padre.

Con la medición en su sitio, los controles pueden leer su propio ancho:

```
checkbox  "[x] Ship it           "
switch    "Dark mode        [off]"
slider    "Vol ━━━━━━━●─────── 50"
radio     "( ) Fast              "
          "(•) Small             "
```

y `createForm` puede guardar campos y errores sin saber nada de layout:

```js
form.validate();      // false
form.errors();        // { tls: 'TLS is required' }
form.firstInvalid();  // 'tls'  ← en orden de campo, el foco cae en el de arriba
```

También entran en esta release: `createLogView` (follow mode que se suelta
cuando el lector sube), `createSplit` (un divisor arrastrado con captura de
puntero), `createStatusBar`, `createToasts` (expiran al leer, no por
temporizador) y `createMenu` / `createMenuBar`.

Dos arreglos que vale la pena nombrar. `compositeLayers` partía las filas con
`[...row]`, así que cada carácter de una secuencia SGR consumía una celda y
`\x1b[7mabcdef\x1b[27m` componía como **2 celdas visibles de 6**. Y
`padding: { left: 1 }` —la forma larga, que es lo primero que escribe
cualquiera— caía en una guarda y significaba *sin padding* en silencio; los
lados con nombre son ahora una cuarta forma aceptada junto a los atajos CSS.

Un árbol que no declara sizing se dispone exactamente como antes: `usesSizing`
manda cualquier cosa sin propiedad de sizing al camino original, y **66
comparaciones de `layoutTree` contra la 1.12.2 publicada** lo dicen.

```
jest               5.341 tests / 68 suites
coverage           100% sentencias · funciones · líneas
verify:algos       1.718.737 comparaciones vs 1.12.2, 0 diferencias
find-duplication   4 cuerpos repetidos, 4 triados, 0 de los que responder
```

### Medido y descartado — cinco regresiones que no estaban

`npm run bench:check` marcó `visibleLen` (2 casos) y `renderFrame` (3 casos)
entre 1.61x y 1.85x más lentos. Las dos funciones son **byte-idénticas** a la
1.12.2 publicada en el bundle compilado, y medidas solas, cada build en su
propio proceso:

```
visibleLen/ascii-1kb      new 3.10-3.22 µs   published 3.16-3.21 µs
renderFrame/80x24-1-edit  new 1.042-1.065    published 1.062-1.075
```

El baseline **no** se regrabó. Moverlo para que cuadre con una corrida ruidosa
es justo la forma de esconder la próxima regresión de verdad. El razonamiento
queda en `bench/bench.mjs` junto al hallazgo del A/B megamórfico de la 1.12.2,
para que no se vuelva a planificar la release que viene.


---

### v1.12.2 — Un cursor, una caja, un árbol

Una release de limpieza. Sin API nueva, sin comportamiento nuevo — salvo donde
dos copias de la misma cosa no coincidían, que resultó ser la parte
interesante.

Las duplicaciones se encontraron midiendo y no leyendo:
`.verify/find-duplication.mjs` normaliza cada cuerpo de función a su forma y lo
hashea, compara tablas literales, y compara los *valores* de una tabla
ignorando sus claves. **17 duplicaciones entre archivos** al empezar, **4** al
terminar, y esas cuatro están triadas en el propio checker con la razón por la
que cada una se queda.

`npm run verify:algos` compara este build contra la **1.12.1** publicada sobre
**1.718.624** entradas y reporta cero diferencias — con secciones nuevas para
cada módulo que la limpieza tocó: `ascii.box` en los seis estilos,
`ascii.table` en los seis bordes, `components.table`, `renderTree` en los
cuatro estilos sobre cinco formas, y `encodePNG` sobre rejillas irregulares y
transparentes.

#### Arreglado — un spinner mostraba el cursor que una animación quería escondido

Tres módulos tenían cada uno su propio contador de referencias para la
visibilidad del cursor. Dentro de un módulo eso funciona. Entre ellos no, y
`loaders` llevaba un comentario que argumentaba la separación al revés:
*"scoped here since loaders and animations may both run independently"* — que
es el argumento para compartir el contador, no para copiarlo.

Medido en la 1.12.1, una animación y un spinner corriendo a la vez:

```
animación esconde     HIDE   ← contador de animations 0 -> 1
spinner arranca       HIDE   ← contador de loaders 0 -> 1, esconde otra vez
spinner para          SHOW   ← y lo muestra, a mitad de la animación
animación suelta      SHOW
```

Con un solo dueño eso es `HIDE`, nada, nada, `SHOW`.

`utils/cursor-owner.ts` tiene el contador. `resetCursorRefCount`,
`resetFramesCursorCount` y `resetLoaderCursorCount` siguen existiendo los tres
y los tres resetean el único contador, que es lo que los hace coincidir.

#### Arreglado — nueve listeners de proceso restaurando un cursor

Una cuarta copia del bloque de handlers vivía en `utils/ansi.ts`, y esa ya
corre en el primer `hideCursor()`. Así que los tres módulos instalaban un
segundo juego idéntico encima de handlers que ya estaban puestos. Medido, tras
un spinner y una reproducción de frames:

```
1.12.1   exit=3  SIGINT=3  SIGTERM=3
1.12.2   exit=1  SIGINT=1  SIGTERM=1
```

Node empieza a avisar a los once.

#### Cambiado — el widget de árbol dibuja los conectores del renderizador

`renderTree` y `createTree` dibujaban árboles los dos y cada uno llevaba sus
propios glifos. No coincidían:

```
renderTree        createTree (1.12.1)
├── index.ts      ├─ index.ts
│   └── app.ts    │  └─ app.ts
```

Cuatro celdas contra tres, en una librería, para una forma. `trees/chars.ts`
tiene ahora la tabla y los dos la leen, así que **`createTree` dibuja cuatro
celdas de ancho** — un cambio visible, y la razón por la que cae una release
después de que el widget salió y no más tarde.

Con eso el widget gana los otros tres estilos:

```js
createTree({ roots, style: 'ascii' });
// v src
// +-- index.ts
// `-- > tui
```

Los marcadores siguen al estilo, porque una terminal que no puede dibujar
`├──` tampoco dibuja `▾`: `ascii` da `v` y `>`. Un estilo desconocido cae a
`normal` en vez de no dibujar nada.

#### Cambiado — una tabla de bordes, no tres

`ascii/table.ts`, `components/index.ts` y `ascii/shapes.ts` llevaban cada uno
los glifos. Los dos primeros tenían los mismos cuatro estilos bajo nombres de
clave distintos (`ml` por `teeRight`, `cx` por `cross`), que es por qué la
comparación de literales no lo veía y la de valores sí. Y además **no
coincidían en qué estilos existen**: `components` no tenía borde `ascii`, así
que la misma librería podía dibujar una tabla ASCII y no un panel ASCII, y eso
no lo decidió nadie.

`utils/box-chars.ts` tiene los seis estilos y el juego completo de uniones. La
unión de estilos pública de cada módulo queda igual — ensanchar una superficie
pública es una decisión para otra release, no un efecto secundario de quitar
una copia.

#### Limpieza

- `gridHasAlpha` y `hasTransparency` eran la misma función con dos nombres, en
  los dos codificadores que tienen que coincidir sobre qué significa un píxel
  ausente. Ahora una sola, en `images/pixels.ts`.
- `createCommandPalette` y `createTextArea` escribían cada uno la lógica de
  reportar cambios que `widget.ts` ya exporta como `reportChange` — la
  duplicación que vuelve orientativo a un contrato. Los dos lo llaman.
- El cierre de desuscripción idempotente de `tui/bus.ts` y `tui/router.ts` es
  `detachOnce`. El bus conserva una variante sobre Map de listas y dice por qué.
- `dimension` en `tui/app.ts` y `size` en `plugins/renderer.ts` eran una regla
  con dos respuestas para "nada". `pickSize` responde la parte compartida.
- El patrón de error con código —construir, castear, poner `code`, lanzar—
  estaba escrito en cinco sitios. `codedError` lo hace.

#### Verificación

```
tsc, biome                 limpios, 177 archivos
jest                       5.143 tests / 65 suites
coverage                   100% sentencias, funciones, líneas
verify:docs                ejemplos, enlaces, salidas documentadas, claims
find-duplication           17 -> 4, las cuatro triadas con su razón
verify:algos               1.718.624 comparaciones vs 1.12.1, 0 diferencias
```

---

### v1.12.1 — La capa de entrada: tres bugs, y el protocolo que los termina

Una release de parche que empezó como "agregar el protocolo de teclado de
Kitty" y en el camino destapó tres defectos de la 1.12.0. Cada uno apareció
por *ejecutar* la cosa y no por leerla, y los tres estaban publicados.

`npm run verify:algos` compara este build contra la **1.12.0** publicada sobre
**1.696.960** entradas y reporta cero diferencias — incluyendo cada tecla que
el build viejo reconocía, y cada uno de 18 bindings contra cada una de ellas.
También reporta el arreglo como número: **1.127 entradas que la 1.12.0 llamaba
`unknown` ahora se interpretan.**

#### Arreglado — pegar 50 líneas ejecutaba 50 comandos

`splitSequences` no guarda estado, y una terminal no promete que un evento
`data` traiga secuencias enteras. Nada pedía bracketed paste, así que el texto
pegado llegaba como las teclas a las que se parece:

```
pegar 3 líneas, antes     unknown, l,i,n,e,a,1, return, ..., unknown   (3x Enter)
pegar 3 líneas, después   un evento paste, texto 'linea1\nlinea2\nlinea3'
```

En una lista eso activaba tres filas. En un editor ejecutaba tres comandos.

#### Arreglado — una flecha mantenida escribía una A mayúscula en tu documento

La misma falta de estado, y el peor de los dos. Parte una secuencia entre
chunks —una flecha mantenida, un arrastre rápido, un buffer de tubería lleno— y
el decodificador viejo devolvía `unknown` por la mitad `\x1b[` y después **la
letra `A`** por el resto:

```
chunk '\x1b['  ->  unknown        chunk 'A'  ->  la letra A
```

#### Arreglado — ningún emoji se podía escribir

`parseKey` probaba `sequence.length === 1`, y un code point astral son dos
unidades UTF-16. Todo emoji, todo ideograma CJK raro y todo símbolo musical se
interpretaba como `unknown`, así que un campo de texto lo descartaba en
silencio. Verificado contra la 1.12.0: `parseKey('😀').name` era `'unknown'`, y
ahora es `'😀'`.

#### `createInputReader` — la pieza que los tres necesitaban

Un decodificador que guarda estado entre chunks. Completa una secuencia partida
cuando llega el resto, entrega un pegado como un solo evento `paste` cuyo texto
nunca se compara contra los bindings —así que un `\x03` pegado sigue siendo
texto— y decodifica los reportes de foco `\x1b[I` y `\x1b[O`.

Un `ESC` solo al final es genuinamente ambiguo: la tecla Escape, o el primer
byte de algo que todavía está llegando. Se retiene en vez de adivinarse, y
`flush()` lo resuelve; `createApp` engancha eso a un temporizador de 25 ms que
cambias con `escapeDelay`. Media CSI **no** es ambigua —solo está incompleta—
así que nunca se descarga por tiempo, lo cual fue un bug del primer borrador de
esta misma release: `escapeDelay: 0` reintroducía la A mayúscula.

Guardar estado salió gratis. El lector era 19% más lento por flecha que el
camino sin estado hasta que la causa apareció en un perfil —`classify` corría
la regex del ratón SGR en cada tecla— y una comprobación de dos bytes la quitó:

```
                        parseKeys   createInputReader
escribir                0.125 µs    0.121 µs
flechas                 0.154 µs    0.147 µs
pegado, 50 líneas               —   2,24 µs
```

Paridad, dentro del ruido, y correcto a través de un corte de chunk.

#### Agregado — el protocolo de teclado de Kitty

El hueco que tenía toda terminal antes de él: `Ctrl+Shift+K` y `Ctrl+K` mandan
los mismos bytes, `Ctrl+Enter` no manda nada, y `ESC` no se distingue del
principio de una secuencia. `createApp({ keyboard: true })` lo pide y saca los
flags de la pila de la propia terminal al salir.

`parseKey` lee la forma completa —`CSI code:alternas ; modificadores:evento ;
texto u`— y `KeyEvent` gana `super`, `hyper`, `capsLock`, `numLock`, `kind`
(`'press' | 'repeat' | 'release'`) y `text`, todos opcionales, así que ningún
tipo existente se rompe. Los números de las teclas funcionales vienen de la
especificación y no de la memoria: F13 empieza en **57376** en vez de seguir el
bloque anterior, que es exactamente lo que una conjetura razonable falla.

Dos consecuencias que vale conocer. `matchKey` nunca empareja un release —con
el reporte de eventos activo, cada tecla produce los dos, y emparejar ambos
dispararía cada binding dos veces. E **ignora** Bloq Mayús y Bloq Num, que son
estados y no teclas mantenidas: un binding no debe dejar de funcionar porque
Bloq Mayús esté puesto.

Apagado por defecto, porque cambia lo que manda la terminal: con él, `Ctrl+I`
deja de llegar como Tab y `Ctrl+M` deja de llegar como Enter. Correcto, y aun
así un cambio.

#### Arreglado — `trapsFocus` era una declaración que nadie leía

`createModal` declara `trapsFocus` desde la 1.12.0 con el argumento explícito
de que el anillo de foco le pertenece a la aplicación. La aplicación nunca lo
miró: `grep trapsFocus src/tui/app.ts` no devolvía nada, así que el Tab dentro
de un diálogo abierto se iba directo al formulario de atrás.

Ahora la app lo obedece, el trap más interno primero, e ignora un trap sin nada
enfocable dentro — que el Tab no haga nada es el fallo peor. Cerrar un trap
**devuelve el foco a donde estaba**, y a través de diálogos anidados en orden,
que es lo que hace cualquier toolkit y lo que la 1.12.0 no hacía.

#### Arreglado — el foco apuntaba a nodos que se habían ido del árbol

`app.focused()` seguía nombrando un nodo después de que desapareciera, y el
siguiente Tab empezaba de nuevo desde arriba. Ahora el foco se mueve al vecino
superviviente más cercano, hacia adelante por el anillo anterior y después
hacia atrás, así que cerrar una fila deja el foco en la de al lado. `NodeSpec`
gana `onFocus` y `onBlur`, que el paso de render no puede reemplazar: `focused`
en `ViewContext` dice qué es cierto ahora, no que acaba de cambiar.

#### Agregado — `createTree`

El widget que más obviamente le faltaba a la galería, y el único del conjunto
que necesita un algoritmo en vez de un layout: cuántas filas tiene un árbol
depende de qué está expandido.

La estructura se aplana a las filas visibles bajo la expansión actual, se
cachea hasta que algo la invalida, y el render lee solo la ventana de ese
arreglo.

```
100 ramas x 1.000 hojas           colapsado   expandido
filas                                   100     100.100
render de una ventana de 20        12,6 µs     16,5 µs
render altura 5 / altura 200        2,5 µs      100 µs
```

La ventana, no el árbol. Las guías (`├─ └─ │`) se caminan desde el padre de
cada fila al dibujar —O(profundidad) para las filas en pantalla, 26,6 µs para
20 filas a profundidad 60— en vez de cachearse por fila, que serían una cadena
por fila y 180 bytes por cada fila a esa profundidad para ahorrar microsegundos
en las veinte que se están mirando.

Las teclas son un solo eje de navegación: Right abre y después baja, Left
cierra y después sube. Space alterna, Enter activa, un clic en el twisty
alterna y un doble clic activa. `reveal(id)` abre cada rama del camino hasta un
nodo. Las ramas perezosas declaran `expandable` y se les piden los hijos una
sola vez.

#### Agregado — salida sincronizada y reporte de foco

Cada frame va envuelto en `?2026` para que una terminal que lo soporta muestre
el frame entero en vez de a medio redibujar; una que no, ignora los marcadores.
Un frame que no cambió nada no emite nada, marcadores incluidos.
`onFocusChange` pide `?1004` y le dice a una app cuándo su ventana perdió el
foco, para que deje de animar lo que nadie está mirando.

#### Limpieza

`splitForMouse` e `isMouseReport` se fueron de `app.ts` — el lector clasifica
un reporte de ratón por su cuenta, así que la app ya no re-tokeniza el chunk
para encontrarlos. `matchKey` y la forma canónica del keymap ahora comparten un
solo parser de bindings en vez de dos copias que se separaron en cuanto una
aprendió un modificador nuevo. `createTree` tenía el mismo bloque de tres
líneas de "devolver la selección" en tres métodos y ahora es un
`restructure()`.

#### Verificación

```
tsc, biome                 limpios, 173 archivos
jest                       5.133 tests / 64 suites
coverage                   100% sentencias, funciones, líneas
verify:docs                bloques de ejemplo, enlaces, salidas, claims
verify:algos               1.696.960 comparaciones vs 1.12.0, 0 diferencias
```

---

### v1.12.0 — Fase 15 cerrada: interacción, widgets, y un frame 64x

La release que convierte a ansimax en algo con lo que se construye una app
*adentro* y no sólo *con*. Los nueve ítems de la fase 15 están hechos, y la
medición que más importó no estaba en ninguno de ellos.

Cada cifra se tomó en un proceso con las dos builds intercaladas, mejor de
cinco, contra la **1.11.2 publicada**. `npm run verify:algos` compara las dos
sobre **422.923** entradas —cada code point del BMP por siete funciones de
ancho, alineación, paletas, Sixel, símbolos QR módulo por módulo, resolución
de hojas de estilo, orden de pipeline— y reporta cero diferencias.

#### Un solo `─` costaba el 62,7% de cada frame

Perfilar un layout de 40 paneles para averiguar qué debía mejorar la fase 14
dio una respuesta que no era sobre layout: **el 62,7% del tiempo era
`Intl.Segmenter`**, con otro 15% en la basura que generaba.

El camino rápido de ancho, agregado en la v1.9.4, se detenía en ASCII
imprimible. Toda fila con un borde, una regla, un chart Braille o una palabra
acentuada se caía de él y pasaba por segmentación de grafemas completa. Eso
no es un caso borde — es de lo que está hecha una interfaz de terminal.

El camino rápido ahora cubre los rangos donde una unidad de código es
confiablemente un grafema de ancho uno: dibujo de caja, elementos de bloque,
Braille, flechas, operadores matemáticos, Latin Extended, griego y cirílico.

```
visibleLen/box-rule         22,6 ->  0,151 µs   149,58x
visibleLen/box-row          11,4 ->  0,110 µs   103,50x
visibleLen/braille          22,1 ->  0,184 µs   120,13x
visibleLen/accents          20,0 ->  0,289 µs    69,27x
wrapAnsi/box-row            14,0 ->  0,963 µs    14,50x
padEnd/box-row              10,8 ->  0,193 µs    56,14x

layoutTree, 40 paneles con bordes   8.436 -> 131 µs    64,33x
```

A 60 fps esa última línea son 506 ms de CPU por segundo antes, y 7,9 ms
después — la diferencia entre una TUI que no puede sostener un frame rate y
una que apenas lo nota.

Dos cosas mantuvieron esto honesto. El camino ASCII es una **primera pasada
separada**, para que el caso que ya era rápido no pague nada: fundir las dos
en un solo bucle con la búsqueda en tabla adentro midió 9% más lento sobre
ASCII puro, y esa fue la versión que casi se envía. Y los rangos no son una
opinión — `.verify/fast-path-exact.mjs` recorre los **4.217** code points que
reclaman y comprueba cada uno contra `Intl.Segmenter` y `charWidth`, aislado
y entre dos vecinos, así que un rango equivocado por uno falla ruidosamente.

El área de uso privado, U+E000–U+F8FF, queda deliberadamente **fuera**. Cada
code point ahí segmenta y mide como ancho uno, así que el checker la ofrece —
pero una terminal con una Nerd Font parcheada dibuja muchos de esos glifos a
dos columnas, y nada del code point lo dice.

#### Fase 15 — interacción

Tres ítems, y los tres primeros porque el resto los necesita.

**Reporte de ratón completo.** `mouse` ahora toma un modo: `'click'`
(`?1000h`, lo que hacía la 1.11.2), `'drag'` (`?1002h`, movimiento con un
botón apretado), `'motion'` (`?1003h`, todo movimiento). El movimiento inunda
un enlace lento, así que se pide en vez de asumirse.

**Gestos, derivados de los reportes.** Una terminal reporta presiones,
sueltas y movimiento; no reporta clics, dobles clics, arrastres ni hover.
Cada programa los deriva de nuevo, casi siempre un poco mal, así que
`createGestureTracker` lo hace una vez:

- Un **clic no es una presión** — una presión que se mueve y suelta en otro
  lado es un arrastre, y llamarla clic sobre el objetivo de la suelta es cómo
  una lista selecciona la fila a la que el puntero se deslizó.
- Un **arrastre no cambia de objetivo.** El nodo presionado sigue recibiendo
  el gesto entero, que es lo que hace que arrastrar un divisor funcione más
  allá de su propio borde — sin captura el arrastre deja de llegar justo
  cuando se vuelve útil.
- Un **doble clic no son dos clics**, son dos presiones en la misma celda
  dentro de una ventana, y la cuenta sigue subiendo porque un triple clic
  selecciona una línea en todas partes.

Es puro: con cada reporte entra una lectura de reloj, así que toda la capa de
gestos se prueba sin terminal y sin temporizadores.

**Una selección, como valor.** `selectionSpans` la convierte en rangos de
columnas por fila (`stream`, `block`, `line`), `applySelection` la dibuja por
inversión sobre los colores que la fila ya tenga, `selectionText` la lee de
vuelta, y `clipboardEscape` escribe OSC 52 — la única manera de que un
programa por SSH llegue al portapapeles de la máquina donde está la persona.
Las filas que la selección no toca vuelven por referencia, así que el differ
no ve cambio donde no lo hay.

El base64 está escrito a mano en vez de tomado de `Buffer`, y compararlo
contra `Buffer` sobre 4.000 cadenas encontró el bug que valía la pena: un
surrogate suelto se codificaba con su propio valor, que es CESU-8 y no UTF-8.
Ahora sustituye U+FFFD, como todo codificador conforme.

#### Fase 15 — los widgets

`createScrollable` guarda el estado que el resto comparte: cursor, scroll en
dos ejes, teclas, y una respuesta definida para el contenido que cambia
debajo. El cursor se recorta **al leerlo**, así que un filtro que encoge una
tabla no puede dejarlo apuntando fuera de rango; la rueda mueve la ventana
**sin arrastrar el cursor**, y vuelve en cuanto el cursor se mueve.

- **`createDataTable`** — columnas ordenables, selección por fila y por
  celda, redimensionar columnas arrastrando el borde de un encabezado, sobre
  una lista demasiado larga para dibujar. Ordenar permuta un array de índices
  en vez de las filas, así que el array del caller queda intacto y 100.000
  objetos no se mueven. El orden es estable, porque uno inestable rebaraja
  los empates en el segundo clic y el ojo lee eso como que la tabla perdió el
  lugar. La **fila** seleccionada sobrevive a un reordenamiento o a un
  filtro, no la posición. Renderizar la ventana de una tabla de 100.000
  filas: 5,7 µs.
- **`createTextArea`** — edición multilínea con selección, movimientos por
  palabra y undo. La **columna objetivo sobrevive al movimiento vertical**,
  así que atravesar una línea corta y volver regresa a la columna que
  dejaste. El **undo agrupa** una ráfaga de tecleo en un paso, porque un undo
  que retrocede un carácter es un undo que nadie usa. Y el cursor se mueve y
  borra por **clúster de grafema**: un Backspace se lleva `👨‍👩‍👧‍👦` entero,
  sus once unidades, y el cursor nunca puede quedar dentro de uno.
- **`createTabs` y `createModal`** — sobre todo foco, que es la parte
  realmente difícil. Un modal que sólo lo parece deja que Tab entre al
  formulario de abajo, donde el usuario edita campos que no ve; `trapsFocus`
  es una declaración que el modal hace para que la aplicación la respete, en
  vez de un efecto que causa a sus espaldas.
- **`createCommandPalette`** — el ranking de `fuzzySearch` ya sabía que `gco`
  significa "git checkout". Lo que no podía era filtrar como una paleta: la
  distancia de edición permite dos errores, así que una consulta de dos
  letras matcheaba casi todo y `sf` ofrecía `Quit`. La paleta filtra por
  **alineación** — ¿están mis letras acá, en este orden— que es la pregunta
  correcta y además más barata, porque el matcher de vectores de bits no
  corre nunca.

**Un contrato de widget**, escrito antes de que la galería creciera y no
después: un widget es una factory que devuelve estado más un `spec`, el foco
lo da la aplicación, las teclas burbujean salvo que se reclamen de verdad, y
un cambio se reporta una vez por `onChange`.

#### Fase 13 — un pipeline rederivaba su propio orden en cada corrida

`createPipeline` reconstruía la lista de aristas y corría el algoritmo de
Kahn en **cada `run()`**, para llegar a la respuesta que ya tenía. Sólo
cambia cuando se registra una etapa. Cacheado, e invalidado por `use`.

De paso: un `await` sobre un valor plano igual cuesta un turno de microtask,
así que un pipeline de diez etapas síncronas pagaba diez por corrida. Ahora
sólo se espera algo thenable.

```
pipeline, 3 etapas      0,683 -> 0,097 µs     7,07x
pipeline, 10 etapas     2,528 -> 0,170 µs    14,85x
pipeline, 30 etapas     7,278 -> 0,458 µs    15,89x
```

`order()` devuelve una copia, porque un caller que ordenara el array que
recibió reordenaría el pipeline en silencio.

#### Fase 12 — refinamiento de Lloyd para la paleta

El median cut es una *construcción*, no un óptimo: termina cuando se acaban
las cajas, y cada entrada queda en el centro de la caja que le tocó.
`medianCutPalette(image, { refine: n })` hace la pregunta mejor después —
reasignar cada color a la entrada más cercana que realmente tiene, mover cada
entrada al centroide ponderado de lo que ahora posee, repetir.

```
error Oklab medio por píxel, 64 colores

imagen       refine:0   refine:2   refine:8
gradiente      0,0235     0,0225     0,0221      -6%
foto           0,0405     0,0387     0,0380      -6%
piel           0,0103     0,0098     0,0095      -8%
ruido          0,0469     0,0455     0,0446      -5%
```

Apagado por defecto, porque una pasada cuesta más o menos lo que cuesta
mapear la imagen: 2,12x con `refine: 2`. Una entrada que termina sin poseer
nada se queda donde está en vez de re-sembrarse sobre el color peor servido —
la jugada de manual persigue outliers, y en una fotografía gasta un registro
en un píxel suelto.

#### Medido y RECHAZADO — no reintentar

- **Promediar la entrada de paleta en el espacio del corte.** Cortar las
  cajas en Oklab y después promediar en RGB parece obviamente mal, así que se
  cambió y se midió sobre cinco imágenes en tres tamaños: igual, o un pelo
  peor (0,0406 contra 0,0405 en una fotografía). El centroide perceptual gana
  lo que la vuelta por sRGB y el redondeo a ocho bits le quitan. El
  razonamiento quedó en el código para que no se replanifique.
- **Correr etapas independientes del pipeline en paralelo.** El DAG está ahí
  mismo y la idea no sobrevive al contacto con el contrato: una etapa
  transforma el valor que devolvió la anterior, así que dos etapas sin
  dependencia declarada siguen siendo secuenciales en sus datos.
  Paralelizarlas significaría inventar una fusión que el contrato no puede
  expresar.

#### Limpieza

- `truncateAnsi` agregaba un escape de reset sin condición. Cierra una serie
  de color que el corte pueda haber dejado abierta, así que hace falta sólo
  cuando el texto cortado tiene una — cuatro bytes en cada celda de texto
  plano truncada, que una tabla paga una vez por celda y por frame.
- `alignIn` en la paleta devolvía las posiciones que casualmente se alinearon
  antes de que un match parcial fallara, lo que resaltaría caracteres que no
  son parte de ningún match. Todas o ninguna.
- Cinco guardas borradas por inalcanzables, cada una reemplazada por el
  comentario que dice por qué.
- La tabla de datos asignaba el `view` de su nodo dos veces, y re-exportaba
  `reportChange` por un segundo camino.

#### Tests

5.006 tests en 62 suites, 100% de statements, functions y lines.

---

### v1.11.2 — Fases 11 a 14 mejoradas, y tres planes que el perfil rechazó

Cada cifra se midió en un proceso con las dos builds intercaladas, mejor de
cinco, contra la **1.11.1 publicada**. Nada acá cambia una respuesta:
`npm run verify:algos` compara las dos builds sobre **149.425** entradas
—puntajes y posiciones de alineación, paletas, streams Sixel, mapeos de
paleta, símbolos QR módulo por módulo, y cada forma de nodo con estilo— y
reporta cero diferencias.

#### Fase 11 — el ranking hacía el trabajo del candidato una vez por carácter del patrón

`alignScore` plegaba caracteres a **strings** en minúscula y le pedía a
`positionBonus` el bonus de una posición dentro de la matriz. Las dos cosas
dependen sólo del candidato, y la matriz tiene `m` filas, así que las dos
corrían `m` veces por cada posición. El plegado ahora es un número y el bonus
se calcula una vez por posición, lo que deja el bucle interno leyendo arrays
tipados y haciendo aritmética.

```
fuzzySearch/20k-ranked      21.503 -> 14.706 µs     1,46x
align/score                  0,144 ->   0,080 µs    1,80x
alignPositions/rejected      7.391 ->      78 ns   95,34x
```

El último no es una optimización, es un chequeo que faltaba: `alignPositions`
asignaba cuatro matrices de `(m+1)·(n+1)` y corría la recurrencia completa
antes de descubrir que el patrón no aparecía en el candidato. Ahora responde
eso primero, igual que el scorer.

Representar un carácter plegado como número sólo es correcto si dos caracteres
obtienen el mismo número exactamente cuando sus strings plegados coinciden, y
dos caracteres hacen eso sutil. U+212A SIGNO KELVIN baja a la `k` ASCII, así
que tiene que colisionar con `k` deliberadamente; U+0130 I LATINA MAYÚSCULA
CON PUNTO baja a `i` más un punto combinante, dos unidades, así que NO debe
colisionar con `i`. Un plegado de una unidad es el código de esa unidad y uno
más largo se internaliza por encima del rango de code points, lo que acierta
los dos.

**`ALIGN_DEFAULTS` ahora se exporta** — congelado, para que ningún caller
re-ordene todo el proceso con una asignación, y legible, para que ajustar un
peso no signifique adivinar los otros siete.

```js
import { ALIGN_DEFAULTS, alignScore } from 'ansimax';

ALIGN_DEFAULTS.camel;                                                   // 7
alignScore('un', 'userName', { ...ALIGN_DEFAULTS, camel: 40 }).score;   // 75
```

Es además el centinela que pasa `fuzzySearch({ rank: true })`, y eso importó
más de lo que parece. Los pesos se fusionaban con `{ ...DEFAULTS, ...weights }`,
que asignaba un objeto por candidato — veinte mil por búsqueda. Peor: congelar
los defaults hizo ese spread **4,5x más lento**, 85 ns contra 19 ns de un
objeto normal. Leer los ocho campos explícitamente conserva el congelado y
evita el camino lento, y un chequeo de identidad hace que una llamada sin
pesos no haga ninguna de las dos cosas.

#### Fase 12 — las ocho máscaras del QR son una búsqueda, así que se puede acotar

Sólo se conserva la máscara de menor puntaje, cada regla de penalización suma
una cantidad no negativa, y nada resta nunca — así que un puntaje parcial que
ya alcanzó al mejor completo no puede bajar, y la máscara a la que pertenece
no puede ganar. La puntuación se corta ahí. El corte es `>=`, que mantiene el
empate a favor de la máscara probada primero, exactamente como hacía puntuar
las ocho y quedarse con una mejora estricta.

La regla 2 también pasó al frente. Las reglas son una suma, así que su orden no
puede cambiar un puntaje completo, y la de bloques 2x2 es la que más aporta en
la mayoría de los símbolos — la que empuja a una máscara perdedora sobre la
cota antes. Ese reordenamiento solo llevó la v10 de 1,07x a 1,23x.

```
qr/encode-url                  229 ->    208 µs      1,10x
qr/encode-v10                  909 ->    738 µs      1,23x
qr/encode-large (1,2 kB)     4.480 ->  3.334 µs      1,34x
```

1.076 símbolos comparados módulo por módulo contra la build publicada, en los
cuatro niveles de corrección de errores: idénticos.

#### Fase 13 — los plugins pueden decir en qué orden van

La fase 13 construyó `topoSort` en la v1.7.6 y le dio etapas de pipeline para
ordenar. Los plugins no tenían manera de usarlo, así que un plugin que extiende
el tema de otro, o que refina una capacidad que el otro registra, dependía del
orden alfabético que un escaneo produjera.

```json
{
  "name": "ansimax-plugin-neon-dark",
  "keywords": ["ansimax-plugin"],
  "ansimax": { "plugin": "./plugin.js", "after": ["ansimax-plugin-neon"] }
}
```

`discoverPlugins` ahora los devuelve en orden de dependencia, con los empates
conservando el orden alfabético para que un escaneo siga siendo el mismo de una
corrida a otra. Dos decisiones vale enunciarlas:

- **Una dependencia ausente se reporta, no es fatal.** Cae en el nuevo campo
  `missing` del manifiesto, porque una dependencia opcional es algo real y un
  plugin que funciona mejor al lado de otro igual funciona solo — y "lo instalé
  y no pasó nada" normalmente tiene su respuesta ahí.
- **Un ciclo se reporta, no se lanza.** El contrato del descubrimiento es que
  te dice qué encontró y qué está mal con eso. Lanzar desde un escaneo dejaría
  que un paquete malo en `node_modules` tumbe un programa que nunca lo pidió.
  Los plugins del bucle conservan su orden alfabético y cada uno recibe un
  problema que nombra el bucle.

#### Fase 14 — una hoja de estilos dejó de ser una lista

`resolve` probaba cada regla contra cada nodo, así que un nodo pagaba por
reglas que nombran tipos que no es e ids que no tiene, y el costo crecía con la
hoja. Un navegador no hace eso, y la razón es barata de copiar: una regla que
nombra `#total` sólo puede matchear al nodo con ese id, así que se archiva bajo
el id y un nodo con otro id nunca la mira. Clases y tipos, igual; lo que queda
es genuinamente universal y corto. Una regla que nombra varias clases se
archiva bajo la primera, ya que el nodo debe tenerlas todas.

Lo importante no es el factor constante, es que la curva se aplanó:

```
reglas en la hoja    1.11.1        1.11.2     ratio
    12              0,301 µs      0,115 µs    2,63x
    44              0,465 µs      0,115 µs    4,06x
   204              1,164 µs      0,129 µs    9,02x
   804              3,343 µs      0,142 µs   23,58x
```

Las propiedades de cada regla además se aplanan en compilación, lo que quita
una asignación de `Object.entries` por regla y por nodo. `explain` reporta los
mismos selectores en el mismo orden, verificado sobre cada forma de nodo que
una hoja con ids, clases, tipos, estados y reglas multi-clase pueda recibir.

#### Medido y RECHAZADO — no reintentar esto

Tres planes, dos míos de esta versión y uno de las notas. La regla que cazó a
los tres es la misma: perfilar, y después medir el cambio contra la build
publicada.

- **Llevar la clave de partición al lado del índice en `medianCutPalette`.** El
  quickselect lee `arr[order[k]]`, una carga indirecta por elemento, y juntar
  el rango una vez para particionar los dos arrays en paralelo debería haber
  vuelto secuencial cada nivel después del primero. Midió 0,96x–0,99x. `order`
  son 48 KB y vive en L2, así que la indirección nunca fue un fallo de caché:
  una carga extra, contra stores extra en cada swap.
- **Acotar la búsqueda del vecino más cercano del mapeador de paleta sobre la
  primera coordenada.** Ordenar las entradas por luminosidad, arrancar en la
  más cercana y detenerse cuando su cuadrado supera la mejor distancia: exacto,
  y asintóticamente mejor. El cruce está cerca de 192 entradas y una paleta
  Sixel tope en 256, así que todo el rango útil queda en el cruce o por debajo
  — 0,59x–0,80x de 8 a 96 entradas. El razonamiento quedó en el código para que
  el próximo lector no lo replanifique.
- **`adler32`.** Un perfil lo puso en el **31,6%** de un deflate, el ítem más
  grande. Medido solo corre a 1.200 MB/s y es el **2,2%**. El profiler de
  muestreo de V8 atribuye muy mal un bucle numérico apretado, y el chequeo es
  medir la función sola antes de creerle su porcentaje. Ya estaba bloqueado a
  NMAX y ya trae una nota de que el desenrollado DO16 de zlib midió más lento
  acá. Nada que arreglar.

Un cuarto plan se descartó en vez de rechazarse: la segmentación óptima de
modos mixtos para QR, que encogería algunos payloads una versión. Es un
programa dinámico cuyo modelo de costo tiene que coincidir exactamente con el
contador de bits, y el estándar de este proyecto para trabajo de códecs es
verificar contra un decodificador externo. Queda abierto, con ese estándar
adjunto.

#### Corregido

- Un perfil de `encodeSixel` reportó `partition3` en el **78,5%**, lo que mandó
  la primera hora de esta versión a la función equivocada. El harness llamaba
  `medianCutPalette(img, 64)` — el segundo argumento es un *objeto de
  opciones*, así que corría 256 colores y 255 cortes en silencio. A los 64
  reales es el 5,9%. Tres harnesses ad-hoc tenían el mismo error, y la señal
  fueron tres casos "distintos" reportando tiempos idénticos.
- Los harnesses de `.verify/` tenían cada uno una ruta absoluta de la máquina
  donde se escribieron, así que commitearlos habría enviado scripts que nadie
  más podía correr. Ahora derivan la raíz del repo de su propia ubicación, y el
  de deflate baja su build de referencia del registry en vez de esperar una
  copia desempaquetada. `npm run verify` los corre todos.
- `llms.txt` estaba listado en el `files` de `package.json` pero nunca se
  commiteó, así que no llegó ni al repositorio ni al tarball de la 1.11.1 — la
  release que se publicó por él. Desde entonces se retiró del proyecto.

#### Tests

4.806 tests en 58 suites, 100% de statements, functions y lines. Tres guardas
se borraron en vez de cubrirse, cada una porque esta versión la volvió
inalcanzable y cada una reemplazada por el comentario que dice por qué: el
bonus de posición ya no necesita su propio chequeo de la posición cero, y la
cascada ya no necesita re-probar un id ni una lista de clases que el índice ya
garantizó.


---

### v1.11.0 — Fases 13 y 14 cerradas, y springs resueltos en vez de integrados

> La entrada completa, con cada medición, está en
> **[las notas de release](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.es.md)**.

<details open>
<summary><strong>🌊 El spring corría 22% rápido — y era imposible de ver</strong></summary>

Un spring es una sola ecuación diferencial, y esta librería la integraba con
un paso fijo de 1/240 s, avanzando tantos pasos como entraran en cada frame.
El intervalo de frame nunca divide al paso, así que el acumulador siempre se
pasaba — por una cantidad distinta en cada tasa:

```
fps   frame   pasos   simulado   real    velocidad
30     33ms       8    33.33ms   33ms     1.010x
60     17ms       5    20.83ms   17ms     1.225x   ← el default
120     8ms       2     8.33ms    8ms     1.042x
```

El error no era monótono en los fps, así que ningún ajuste de la config lo
habría encontrado. `springAt` es la forma cerrada en su lugar — tres regímenes
según la razón de amortiguamiento, cada uno exacto — comprobada contra
integración RK4 de la misma ecuación a `dt = 1e-5` y coincidiendo a
**2,8e-13 relativo**.

```js
import { springAt, springDuration, createSpring, springTerms } from 'ansimax';

const motion = { from: 0, to: 100, config: { stiffness: 170, damping: 26 } };

springAt(0.1, motion).position;   // 37.513   — el estado exacto a los 100 ms
springDuration(motion);           // 1278     — se sabe antes de empezar
springTerms(motion.config);       // { regime: 'under', zeta: 0.9971, ... }

// Un valor persiguiendo un objetivo que se mueve, en una sola curva continua
const offset = createSpring({ from: 0, to: 0, config: { stiffness: 210, damping: 20 } });
offset.target(40, 0);
offset.value(120);                // 25.3675  — la velocidad cruza el reapunte
```

Un frame que llega 3 ms tarde ahora se dibuja 3 ms adelante en la curva real
en vez de dos ticks extra sobre una aproximada. Esa es la diferencia entre un
tirón y un hipo.

</details>

<details>
<summary><strong>🔎 Un ranking que puede ver una abreviatura</strong></summary>

`cfg` está a distancia de edición 0 de `config.json`, de `.eslintrc.cfg` **y**
de `scaffolding.ts`, así que el orden era el que el array tuviera. Lo que las
separa es dónde caen las letras — consecutivas, al inicio de una palabra,
después de un separador, en una joroba camelCase — que es un problema de
alineación, resuelto por el programa dinámico de hueco afín de Gotoh.

```js
import { fuzzySearch, alignScore, alignPositions } from 'ansimax';

const files = ['scaffolding.ts', '.eslintrc.cfg', 'config.json', 'src/configure.ts'];

fuzzySearch('cfg', files).map((r) => r.value);
// ['.eslintrc.cfg', 'config.json', 'scaffolding.ts', 'src/configure.ts']

fuzzySearch('cfg', files, { rank: true }).map((r) => r.value);
// ['.eslintrc.cfg', 'config.json', 'src/configure.ts', 'scaffolding.ts']

alignScore('cfg', 'config.json').score;      // 51
alignScore('cfg', 'scaffolding.ts').score;   // 39
alignPositions('cfg', 'config.json');        // [0, 3, 5]  — para resaltar
```

El filtrado no cambia: un candidato se queda por distancia de edición, así que
la tolerancia a typos no se cambia por esto. Validado contra la enumeración
exhaustiva de cada forma posible de caer — **4.010 casos, cada score exacto y
cada posición óptima** — que encontró un bonus de consecutividad que nunca se
disparaba y un backtrack que devolvía una alineación válida en vez de la mejor.

</details>

<details>
<summary><strong>🔧 Devtools: qué nodos redibujaron para nada</strong></summary>

"Una escritura redibuja exactamente lo que debe" es una afirmación sobre algo
invisible. `createInspector` compara layouts sucesivos y cuenta, por nodo,
renders contra *cambios* — la brecha entre los dos es el desperdicio.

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

Observa en vez de instrumentar: sin hooks en `signal`, nada que cambie lo que
mide. "Cambió" significa que cambió el texto propio del nodo, no su tamaño —
`count: 0` y `count: 1` miden lo mismo, y un chequeo sólo de tamaño se habría
perdido cada dígito.

</details>

<details>
<summary><strong>🎨 Estilos con scope y la cascada del navegador</strong></summary>

```js
import { createStyleSheet } from 'ansimax';

const sheet = createStyleSheet({
  '*': { color: '#cdd6f4' },       // cada nodo
  heading: { bold: true },          // un tipo
  '.muted': { dim: true },          // una clase
  '#total': { color: '#a6e3a1' },   // un nodo
  'row:focus': { inverse: true },   // un estado
});

sheet.resolve({ type: 'heading' });
// { color: '#cdd6f4', bold: true }

sheet.resolve({ type: 'heading', id: 'total', classes: ['muted'] });
// { color: '#a6e3a1', bold: true, dim: true }   — el id gana el color

sheet.explain({ type: 'heading', id: 'total' });
// ['*', 'heading', '#total']   — para cuando la cascada sorprende
```

`id` sobre clase sobre tipo sobre `*`, y el empate a la regla declarada
última. `color`, `bg` y `dim` heredan; `bold`, `italic` y `underline` no,
porque un panel en negrita no debería poner en negrita cada etiqueta adentro.

</details>

<details>
<summary><strong>🧩 Descubrimiento de plugins, y ⚡ un compresor 2x más rápido</strong></summary>

`discoverPlugins` encuentra los paquetes instalados que se declaran, lee qué
aportan, y dice cuáles no sirven y por qué. **El descubrimiento lee; no
ejecuta** — `loadPlugin` es una llamada aparte y deliberada, porque una función
que escanea `node_modules` y corre lo que encuentra es un riesgo de cadena de
suministro disfrazado de comodidad. El filesystem se inyecta, así que funciona
sobre cualquier cosa que pueda listar nombres y devolver texto.

El cuello del compresor no estaba donde decían las notas. Un perfil puso LZ77
en 11% y el planner de bloques en 13%, mientras que `bytes.push` y la
conversión final `new Uint8Array(array)` sumaban cerca del **29% con el
recolector incluido**. El sink ahora es un array tipado que crece, y los
códigos Huffman se guardan con los bits invertidos así un código de nueve bits
es una llamada en vez de nueve:

```
deflate/scanlines-48k   1321 → 744 µs   1.78x
deflate/text-18k         550 → 255 µs   2.16x
deflate/level-9         1561 → 685 µs   2.28x
```

**Byte-idéntico en 6.419 streams** contra el 1.10.4 publicado, y cada uno
aceptado por `node:zlib`.

</details>

<details>
<summary><strong>📄 Contexto para un lector que no es una persona</strong></summary>

Un **`llms.txt`** nuevo en la raíz del repo (retirado en diciembre de 2026): qué es la librería,
cómo está armada, qué cree, los algoritmos sobre los que está construida, y
dónde mirar — la forma completa de una sola pasada, para una IA leyendo el
repositorio en vez de una persona scrolleando una página.

</details>

4.767 tests verdes en 58 suites, 100% de statements, functions y lines,
`biome ci` con cero warnings.

---

### v1.10.4 — Scroll, ejes, y una corrección que dejó de costar

- 🖥️ **Fase 9: que la terminal haga el scroll** — un redibujado con damage
  tracking emite las filas que cambiaron, lo cual es correcto para un dashboard
  y equivocado para un log: desplazá una lista de 40 filas una línea y *todas*
  difieren, así que el diff reescribe las cuarenta mientras treinta y nueve ya
  están en pantalla una fila más arriba. `renderFrame(prev, next, { scroll:
  true })` lo detecta y hace que la terminal las mueva — **228.922 → 19.800
  bytes en 200 frames de un log de 80x40, 11,6x menos**. La detección es una
  votación: cada fila de `next` que también aparece en `prev` nomina el
  desplazamiento que la llevaría ahí, y las filas demasiado comunes para ser
  evidencia se abstienen. La decisión es una cuenta de bytes, no un argumento —
  se cotizan los dos renderizados y se devuelve el más corto, así que un frame
  que no scrolleó nunca sale más grande. Verificado replayando los bytes
  emitidos en un VT que modela `DECSTBM` y `SU`/`SD`: 4.320 transiciones de
  frame, con y sin CJK y emoji, cada pantalla igual al frame pedido

```js
import { renderFrame } from 'ansimax';

const prev = Array.from({ length: 6 }, (_, i) => `line ${i} — something different ${i * 31}`);
const next = prev.slice(1).concat(['line 6 — something different 186']);

renderFrame(prev, next).length;                   // 97 bytes — seis filas reescritas
renderFrame(prev, next, { scroll: true }).length; // 51 bytes — una fila y un scroll
// \x1b[1;6r\x1b[1S\x1b[r … la banda, el desplazamiento, los márgenes de vuelta
```

- ⚡ **Fase 9: la corrección de ancho de v1.10.3 ya cuesta menos que nada** —
  v1.10.3 arregló un bug real (un run después de un glifo ancho caía una
  columna corrido) y la corrección medía el ancho de display, lo que costaba
  1,75x. No tiene por qué: en una fila de ASCII plano ningún glifo mide dos
  columnas y ninguno mide cero, así que un índice *ya es* una columna — y ese
  es el caso común, no uno raro. `diffRow` y `renderFrame` ahora lo detectan en
  una pasada. **18,9 µs contra 51,1 µs en v1.10.3, y 29,1 µs en la v1.10.2 que
  estaba mal** — más rápido que la versión rota, y byte-idéntico a v1.10.3 en
  90.000 filas aleatorias y 48.000 frames
- 🧮 **Fase 9: el merge greedy de runs ya era óptimo** — fuerza bruta sobre
  todas las 2ⁿ combinaciones de merge en 24.000 filas aleatorias y cuatro
  modelos de costo no encontró un solo caso donde la respuesta greedy costara
  un byte más que la mejor, así que el código no cambió. El modelo de costo
  pasó a una función compartida, que es lo que evita que el camino rápido y el
  medido discrepen, y la prueba quedó anotada al lado
- 📊 **Fase 10: un eje, y el algoritmo que elige sus números** — todos los
  charts dibujaban sus datos y dejaban al lector adivinar la escala. La mitad
  interesante de cerrar eso es elegir los números: "números redondos cerca de
  los datos" son cuatro reglas en competencia, porque `0 25 50 75 100` es más
  simple que `0 20 40 60 80 100` y peor si los datos topan en 82. `axisTicks`
  es el **algoritmo extendido de Wilkinson de Talbot, Lin & Hanrahan** (2010) —
  el etiquetado que usan `pretty` de R, ggplot y d3. Cada candidato se puntúa
  `w·(simplicidad, cobertura, densidad, legibilidad)`; el espacio de candidatos
  es infinito, así que la búsqueda se ordena para conocer el máximo de cada
  componente antes de descender y cortar la rama que no puede ganar. 2,7 µs, y
  validado contra un recorrido exhaustivo de toda la caja de candidatos en los
  tres modos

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

  `withAxes` enmarca cualquier cuerpo de plot, con una regla en X y gridlines
  opcionales que rellenan sólo celdas vacías — un espacio, o la celda Braille
  vacía de arriba — así que pasan *por detrás* de los datos, saltando las
  secuencias de escape para que un chart con color conserve sus colores.
  `axis: true` está cableado en `lineChart`, `areaChart` y `scatterPlot`, que
  ya conocen los límites con los que dibujaron

- 📡 **Fase 14: el bus de eventos** — las teclas y los reportes de mouse
  burbujean por el árbol, lo cual es correcto para el input porque el input
  tiene un lugar de origen, y equivocado para todo lo demás: una barra de
  estado que quiere saber cuándo terminó un guardado no es ancestro de lo que
  guardó. `createEventBus` despacha **desde un snapshot**, así que un handler
  que se desuscribe durante un `emit` no hace que el loop se salte al
  siguiente; **aísla un handler que lanza**, así que un listener roto no le
  cuesta su evento a otro; y **acota la recursión**, así que dos handlers que
  se emiten el evento del otro nombran la cadena en vez de desbordar el stack.
  Más `once`, `any` y `waitFor` — el puente al `await`, con `AbortSignal`,
  timeout y filtro. 0,06 µs por emit

```js
import { createEventBus } from 'ansimax';

const bus = createEventBus();
const off = bus.on('saved', ({ file }) => console.log('wrote', file));

bus.emit('saved', { file: 'notes.md' });   // → wrote notes.md ; devuelve 1
off();
bus.emit('saved', { file: 'notes.md' });   // → devuelve 0

setTimeout(() => bus.emit('ready', 7), 10);
await bus.waitFor('ready');                // 7
```

- 🧭 **Fase 14: el router** — un match actual, una pila de historial y guards,
  con la ruta actual como **señal**, así que una vista que la lee queda
  suscripta y navegar redibuja sólo lo que renderiza la ruta. Las rutas se
  ordenan por **especificidad y no por orden de declaración**, así que
  `/users/new` le gana a `/users/:id` sin importar cuál vino primero — el
  matching dependiente del orden deja que una ruta quede tapada por otra de
  arriba, y el síntoma es una pantalla que nunca aparece. Un guard puede
  rechazar o redirigir, y un `back()` es una navegación como cualquier otra,
  así que un formulario sin guardar puede rechazarlo. 0,45 µs por resolve

```js
import { createRouter } from 'ansimax';

const router = createRouter([
  { path: '/', name: 'home' },
  { path: '/users/:id', name: 'user' },
  { path: '/users/new', name: 'new-user' },
]);

router.current.get().route.name;     // 'home'
router.push('/users/new');
router.current.get().route.name;     // 'new-user'  — no 'user'

router.push('/users/42?tab=logs');
router.current.get().params;         // { id: '42' }
router.current.get().query;          // { tab: 'logs' }

router.back();
router.current.get().pathname;       // '/users/new'
```

- 🐛 **Arreglado: la búsqueda de Wilkinson extendido puntuaba un etiquetado que
  pasa por cero como uno que no** — el bonus del cero es un cuarto de la
  puntuación entera y se decidía con un módulo de punto flotante, así que
  `-0.25 % 0.05` salía `-0.049999999999999996`. Encontrado comparando la
  búsqueda podada contra un recorrido exhaustivo de la misma caja de candidatos
- 🐛 **Arreglado: las etiquetas del eje se redondeaban a la precisión del
  paso** — un salto de `j` permite que una secuencia *empiece* en `step / j`,
  así que una primera etiqueta de `-0.825` necesita tres decimales y tenía uno:
  etiquetas duplicadas con huecos desiguales. Y el test de precisión usaba una
  tolerancia absoluta, así que un paso de `5e-10` parecía entero con *cero*
  decimales y todas las etiquetas de un span de 1e-9 imprimían el mismo número
- 🐛 **Arreglado: la ruta inicial por defecto de un router era la primera ruta
  *ya ordenada*** — y el orden pone primero el patrón más estrecho, así que un
  router declarado con `/` arriba arrancaba en `/users/new`
- 🧹 **Limpieza** — dos guards inalcanzables eliminados de `scrollPlan` en vez
  de cubiertos, con el comentario diciendo por qué en lugar de código que
  finge lo contrario; un tick que cae una fila más allá del final del plot se
  clampea a la fila más cercana en vez de descartarse; `withAxes` recorre sus
  ticks de arriba hacia abajo, porque ascendente-y-gana-el-primero ponía la
  etiqueta más baja en la fila de arriba de un chart de una fila; una regla en
  X que quedaba una columna corta del plot de arriba; y `isAsciiText`
  compartido desde `utils/helpers` en vez de escrito dos veces

4.585 tests verdes en 54 suites, 100% de statements, functions y lines,
`biome ci` con cero warnings.

---

### v1.10.3 — Fase 9 afilada, Fase 13 casi cerrada

- ⚡ **Una lista larga ahora cuesta su ventana, no su largo** — `viewport`
  decide qué porción está en pantalla en tiempo constante, así que una vista
  rebana sus datos y dibuja solo eso. Una lista de 10.000 filas en 200 frames
  pasó de **26.016 ms a 70 ms (371x)**, y el número con ventana casi no se
  mueve con el largo de la lista, que es justamente el punto. No guarda estado:
  la ventana se *deriva* del cursor, así que no pueden desincronizarse — el bug
  que termina teniendo todo offset de scroll guardado. 149.432 casos verifican
  que el cursor siempre está dentro de la ventana, que un paso scrollea como
  máximo una fila, y que el margen cede en los extremos en lugar de dejar un
  hueco
- ⚡ **Cada frame emite menos bytes** — `diffRow` cobraba siete bytes planos por
  mover el cursor; el costo real depende del salto, y después de escribir un run
  el cursor ya está en esa fila, así que al siguiente se llega con un `CUF`
  relativo de tres o cuatro. Una tabla de 24×8 con todas las celdas desplazadas:
  **1.362 → 1.042 bytes (23% menos)**; un dashboard donde cambian tres números:
  **24% menos**. Es **0%** cuando cambió un solo run, porque el primer salto de
  una fila tiene que ser absoluto con cualquier modelo — y eso conviene decirlo
  sin vueltas. Verificado replayando los escapes en un VT y comparando 19.224
  filas celda por celda
- 🖥️ **La app sigue a la terminal** — `createApp` tomaba su tamaño una vez y lo
  conservaba, así que un resize dejaba un frame que ya no entraba. Ahora escucha
  en el *stream de salida* y no en `process.stdout`, que es lo que permite que un
  test lo maneje, y repinta completo en lugar de diffear contra un frame que el
  reflow invalidó. Una dimensión fijada queda fijada: eso fue una decisión
- ⚡ **Myers sobre dos registros: `fuzzyDistance` hasta 8,37x** — un patrón de 33
  caracteres se caía por un acantilado a la tabla O(m·n). La recurrencia es
  bitwise salvo una suma, y el acarreo es lo único que la palabra baja tiene que
  decirle a la alta. 33 caracteres **16 → 3,6 µs**, 64 caracteres **36 → 4,4 µs**,
  y el costo deja de seguir al largo del patrón. **`fuzzySearch` no cambia
  (0,99x)** — su costo es el prefiltro, no la comparación, y eso va a la vista en
  lugar de escondido. 7.589 comparaciones contra un DP plano coinciden exactamente
- 🧩 **Fase 13: cuatro de sus cinco ítems abiertos** — un plugin es un objeto
  plano que exporta un paquete, así que aportar dos temas no requiere depender de
  ansimax. `createRegistry` le da a temas, fuentes y animaciones un único almacén
  validado y con namespaces en vez de tres casi-copias, con los aportes en
  `scope/nombre` para que dos paquetes que traen un tema `dracula` no puedan
  quedarse con el lugar del otro; `applyPlugin` valida todo antes de registrar
  nada y devuelve un `remove()` que saca exactamente lo que puso;
  `registerCapabilityProvider` enchufa un detector delante de
  `detectCapabilities`, con `withCapabilities` forzando un perfil para un test;
  `streamRenderer` y `stringRenderer` le dan nombre a la salida como parámetro, y
  el segundo convierte un renderizado en un valor para verificar o snapshotear
- 🐛 **Corregido: la Fase 14 estaba descrita como un solver Cassowary** en tres
  entradas del changelog y en el código. Esa palabra no aparece en ningún lugar
  del roadmap — la Fase 14 es la capa de reactividad, que salió en v1.10.2, y
  cuatro de sus ocho ítems estaban completos pero anotados como cero. Corregido y
  marcado
- 🐛 **Corregido: una ventana de altura cero decía estar al fondo** de una lista
  con filas. Lo encontró el barrido de invariantes, no la lectura del código
- 🧹 **Eliminado** — `_distanceWith` en `fuzzy`, que quedó sin nada que hacer al
  sacar la elección del algoritmo del bucle de búsqueda, y un caso `gap === 0`
  inalcanzable en `diffRowCost`
- 📄 **El README mide 31 KB en lugar de 153 KB** — GitHub difiere a un fetch del
  cliente un README de ese tamaño, así que una IA o cualquier lector sin
  JavaScript recibía un placeholder `Loading`, y npm lo truncaba a 64 KB a mitad
  de una frase. El showcase, el roadmap y las notas por release se mudaron a
  `docs/`, bilingües, sin perder nada
- 🧪 **4.293 tests** en 49 suites, 100% de statements, functions y lines, `biome
  ci` sin warnings

### v1.10.2 — Fase 9 cerrada: el framework TUI reactivo

- 🧬 **Fase 9 completa — `createApp`** — un árbol de componentes reactivo
  construido sobre las piezas que dejaron las fases anteriores, no sobre
  piezas nuevas. `signal` / `computed` / `effect` rastrean dependencias
  observando las lecturas, así que un cuerpo que lee `b` solo cuando `a` es
  verdadero deja de depender de `b` en el momento en que `a` se vuelve falso;
  una derivación cuyas entradas se movieron pero cuyo resultado no, detiene la
  propagación. `layoutTree` acomoda nodos en filas o columnas y registra un
  rectángulo por nodo — la parte que una función de layout no puede darte, y
  lo que hace posible el orden de foco y el hit-testing. El loop es un único
  `effect` alrededor del layout, así que una escritura programa exactamente un
  redibujado y cada redibujado pasa por `renderFrame`. Las teclas se enrutan
  primero a la app, después al nodo con foco y sus ancestros, burbujeando.
  116 tests, sin ninguna terminal de por medio
- 🐛 **Corregido: un nodo que no dibujaba nada movía todos los de después** —
  `panels.hsplit` renderiza un bloque vacío como una fila en blanco mientras
  `vsplit` no le da columnas, así que en un layout `rows` un hijo cuyo `view`
  devolvía `''` empujaba a todos los hermanos siguientes una fila debajo del
  rectángulo que ellos mismos reportaban, y un clic sobre uno de ellos no
  acertaba nada. Un nodo que no dibuja nada ahora no ocupa nada, en ninguno de
  los dos ejes, gap incluido
- ⚡ **`deflate` hasta 1.88x** — y el perfil dijo lo contrario de lo que
  habría adivinado un plan: el matching LZ77, el sospechoso obvio, era el 4.5%
  del tiempo y el **planificador de bloques el 42%**. El costo en bits de un
  bloque ahora se calcula desde sus tablas de frecuencias (`Σ freq × (len +
  extra)`) en lugar de una segunda pasada por los tokens, los candidatos a
  fusión suman las frecuencias de sus dos mitades en vez de re-escanear, y los
  símbolos de longitud y distancia salen de tablas planas en lugar de un
  escaneo hacia atrás sobre las bases del RFC. Los tres son exactos, así que
  la salida es byte-idéntica en 55 casos de corpus y 16.000 verificaciones de
  conformidad contra `node:zlib`, en las dos direcciones
- ⚡ **`scatterPlot` hasta 2.79x, `heatmap` 1.91x, `areaChart` 1.71x,
  `barChart` hasta 1.40x** — los charts dejaron de copiar su entrada y de
  re-derivar lo que ya tenían. `scatterPlot` lee los puntos del llamador donde
  están en vez de copiarlos a objetos `{x, y}` y después a dos arrays más para
  encontrar el extent; `areaChart` resuelve la altura de cada columna una vez
  en lugar de `height` veces; `heatmap` mide su grid en el lugar; `barChart` ya
  no copia en profundidad cada serie al entrar. Salida idéntica en 556
  combinaciones de opciones, `colorFn` con estado incluidas
- ⚡ **`passwordStrength` 1.46x, tipear 1.26x** — la estimación de fortaleza
  hacía dos spreads a arrays, un `Set` de strings de un carácter y cuatro
  escaneos regex de todo el string donde una sola pasada responde las cuatro
  preguntas. `withCaret`, que corre en cada pulsación, dejó de construir un
  array de caracteres para obtener tres substrings — verificado en todas las
  posiciones del caret de 14 strings, con secuencias emoji ZWJ y marcas
  combinantes incluidas
- 🧹 **Eliminado** — `lengthCode` / `distanceCode` (las tablas planas los
  reemplazaron), los cuatro regex de `CLASSES`, y un resolver placeholder que
  el ejecutor de la `Promise` nunca podía dejar invocable. `extent` en
  `charts` se partió para que la regla de un rango fijado o constante viva en
  un solo lugar
- ↩️ **La regresión de `barChart` de v1.10.1 quedó pagada** — esa release
  listó una fila que iba para el lado equivocado (27 → 38 µs, el precio de
  medir las etiquetas por ancho visible en lugar de longitud UTF-16) en vez
  de esconderla. La corrección se queda y el costo se fue:
  `barChart/3x24-stacked` ahora mide **20 µs**, por debajo de donde estaba
  antes de la corrección, porque las copias que hacía de su entrada valían
  más de lo que la medición costó nunca
- 🔬 **Medido y descartado, anotado en el código** — el unrolling DO16 de
  zlib para `adler32` da **0.83x**, o sea más lento, porque V8 optimiza mejor
  el bucle tenso que la forma desenrollada a mano; pasar el mapeador de paleta
  por `rgbToOklabInto` midió entre 0.91x y 1.24x entre corridas, que es decir
  que no midió nada
- 🧪 **4.175 tests** en 47 suites, 100% de statements, functions y lines,
  `biome ci` sin warnings

### v1.10.1 — Fases 11 y 12 más rápidas, cinco clamps en uno

- ⚡ **`medianCutPalette` 3,59x** — cada bucket es un rango sobre un único
  `Int32Array` compartido, la mediana ponderada sale de una partición de tres
  vías en vez de un sort con comparador, y la conversión Oklab dejó de asignar
  dos objetos por color. Salida byte-idéntica en el espacio `oklab` por defecto
- ⚡ **QR 2,69x–2,84x** — `penaltyScore` recibía cada línea como un callback
  `get(i)`, así que leer un módulo costaba una llamada indirecta por cada
  módulo de cada máscara. Grid plano `Uint8Array`, siete variables locales en
  vez de un array desplazado para el historial de la regla 3, y el símbolo
  construido una vez en lugar de una por máscara. Byte-idéntico en 244 casos
- ⚡ **`fuzzySearch` hasta 1,81x** — la tabla del patrón era un
  `Map<string, number>`, y `peq.get(text[j])` asignaba un string de un
  carácter por posición de texto: 200.000 por búsqueda sobre un pool de
  20.000. Ahora es un `Int32Array` indexado por código de carácter. Verificado
  en 69.600 comparaciones sin una sola diferencia
- 🎯 **Dos de los tres planes estaban mal, y medir primero lo detectó** — las
  notas de v1.10.0 decían que el costo de QR era reconstruir el símbolo por
  máscara y que el de `fuzzySearch` era el ancho del registro de Myers. El
  perfil de CPU puso `buildCanvas` en el 1,5% del tiempo de QR y `_myers` en
  el 4,6% del de la búsqueda
- 🐛 **Las etiquetas de un chart se medían mal** — `plots.ts` quitaba sólo los
  escapes de color y medía el ancho con `.length`, así que una etiqueta CJK o
  emoji quedaba dispuesta a la mitad del ancho que ocupa y el chart salía
  desalineado. `heatmap` con etiquetas `温度` y `湿度` ahora produce filas del
  mismo ancho visible. Cuesta 27 → 38 µs en `barChart`, y está en el changelog
  en vez de escondido
- 🐛 **`decodeJPEG` podía poner NaN en un canal** — su clamp era
  `Math.min(255, Math.max(0, Math.round(v)))`, y las dos comparaciones contra
  NaN son falsas, así que un scan corrupto envenenaba todo lo que venía detrás
- 🐛 **`clamp01(NaN)` devolvía NaN**, desde la función cuyo único trabajo es
  mantener un valor dentro de `[0, 1]`. Sólo NaN es caso especial — un chequeo
  de finitud a secas habría movido `Infinity` de `1` a `0`, que es lo que hizo
  el primer intento y lo detectó su propio test
- 🐛 **Una paleta se rompía en silencio pasados 2.097.152 colores distintos** —
  el split empaquetaba sus dos límites de grupo en un número, 21 bits cada
  uno. Sin error, sólo los rangos equivocados
- 🧹 **Cinco clamps de byte en uno, tres regex SGR en ninguno** — cuatro de
  los cinco eran la misma función escrita de cuatro maneras y el quinto era el
  bug de JPEG; los módulos de charts y JSON ahora usan el `stripAnsi` y el
  `visibleLen` de la propia librería
- 🧪 **4.023 tests**, 100% de cobertura, lint en cero warnings

### v1.10.0 — Fases 10, 11 y 12 completas, prefiltro fuzzy

- 🖼️ **Fase 12 cerrada** — cinco módulos nuevos y lo que faltaba de imagen:
  `encodeCode128` / `encodeEAN13` / `renderBarcode` (los tres code sets de
  Code 128 con cambio automático, el primer dígito de EAN-13 en la tabla de
  paridad), `encodeSixel` (el formato abierto de DEC, paleta por median cut en
  Oklab), `decodePNG` / `encodePNG` (todas las formas no animadas de PNG,
  Adam7 incluido), `decodeJPEG` (baseline secuencial, cualquier submuestreo,
  intervalos de restart), y `encodeKittyImage` / `encodeITerm2Image` — esos
  dos siguen siendo **opt-in**, porque `renderImageAuto` nunca emite un
  protocolo propietario
- 🗜️ **DEFLATE y zlib, escritos desde cero** — `deflate` / `inflate` /
  `crc32` / `adler32`. PNG los necesita e importar `node:zlib` ataría a
  cualquiera que use el código de imagen a un runtime con forma de Node.
  Comprime igual o mejor que zlib nivel 6 en todo el corpus, tras dos
  hallazgos: el Huffman fijo por sí solo no comprimía las scanlines de PNG
  **en absoluto**, y una vez resuelto con tablas dinámicas, lo que quedaba de
  diferencia eran los **límites de bloque** y no el Huffman — así que el
  encoder corta fino y fusiona bloques adyacentes mientras fusionar cueste
  medidamente menos bits
- 🎨 **`medianCutPalette` y `createPaletteMapper`** — median cut de Heckbert
  con los cortes en Oklab y la mediana ponderada por píxeles, más un mapper
  que precalcula la paleta en vez de rederivarla en cada píxel. Ese mapper
  llevó el encode Sixel de una imagen 320×240 de 3.448 ms a 71 ms (**48.6x**):
  `nearestPerceptual` estaba convirtiendo las 256 entradas de paleta a Oklab
  **por cada píxel**, 19,7 millones de raíces cúbicas
- ⚡ **Gamma sRGB tabulada** — el `Math.pow` de la función de transferencia es
  la parte cara de cualquier conversión a Oklab, y la entrada es un byte, así
  que hay exactamente 256 respuestas. No es una aproximación: un canal entero
  recibe el mismo double. Convertir 12.288 colores a Oklab pasó de 5,8 ms a
  2,2 ms, y `medianCutPalette` es 1,28x más rápido
- 🧪 **Fase 12 verificada contra implementaciones externas**, nunca contra sus
  propios tests: los 107 patrones de Code 128 y 4.000 payloads ida y vuelta;
  3.000 códigos EAN-13; 2.500 entradas DEFLATE en ambos sentidos contra
  `node:zlib`; 15 variantes de PNG de Pillow decodificadas píxel a píxel y
  nuestros archivos releídos por pngjs, UPNG *y* Pillow; 124 JPEG contra
  libjpeg (error medio por canal 0,02 en 4:4:4 frente a 0,85 de jpeg-js); 400
  imágenes Sixel por un decoder externo

- 🧾 **Fase 11 cerrada** — ocho controles interactivos en un módulo `prompts`
  nuevo: `textPrompt` (editor de línea sobre code points, teclas de shell,
  historial, autocomplete fuzzy), `passwordPrompt` (+ `passwordStrength`),
  `numberPrompt`, `confirmPrompt`, `datePrompt` (calendario + reloj),
  `filePrompt`, `formPrompt` y `wizardPrompt`
- 🚪 **La librería nunca llama a `process.exit()`** — Ctrl+C resuelve el
  centinela `PROMPT_CANCELLED`, así que quien llama decide qué significa
  cancelar. Una librería que sale en Ctrl+C toma esa decisión por todo
  programa que la importe, incluidos los que corren dentro de un build
- 🔌 **La I/O se inyecta, nunca se va a buscar** — cada prompt recibe `input`
  y `output`, y eso es lo que hace al módulo testeable sin terminal (los 187
  tests de prompts manejan un stdin falso) y lo que permite correr un prompt
  sobre un socket o una pty. Sin TTY cada uno resuelve su default en vez de
  colgarse, así el mismo script funciona en CI
- 🧩 **Un solo núcleo de sesión** — `runSession` es dueño del modo raw, del
  listener de `parseKeys`, del redibujado consciente del wrap, del teardown
  idempotente y de los handlers de señales que restauran el cursor. Un solo
  lugar donde una terminal puede quedarse sin cursor, y un solo lugar que lo
  arregla
- 📅 **Aritmética de calendario, no de fechas** — 31 ene + 1 mes es 28/29 feb
  y nunca 3 mar, y un día fuera de `min`/`max` se atenúa y **rechaza** el
  movimiento en lugar de deslizarse a otro
- 🗂️ **El listador del picker de archivos es inyectable** — así lo que se
  navega no tiene que ser un filesystem (un archivo comprimido, un bucket, un
  host remoto); `node:fs` es solo un fallback perezoso dentro de un try/catch
- 🔙 **Shift+Tab retrocede en un wizard**, re-ejecutando el campo anterior con
  lo que había respondido — y aterrizando en el último campo realmente
  *mostrado*, así un campo que `when` salteó nunca es un lugar al que mandar
  al usuario
- 🐛 **Cuatro bugs encontrados ejecutando el código, no leyéndolo** — el
  autocomplete daba `"develop"` para `"fea"` (el matcher no está anclado, así
  que 2 errores sobre una consulta de 3 caracteres matchea casi todo; el
  presupuesto ahora escala con la consulta); `Number('')` es `0`, así que un
  campo numérico vacío empujaba desde cero y quedaba clampeado, a una tecla
  del mínimo; un filtro más Enter en el picker **subía un nivel** porque `..`
  quedaba seleccionado y sin matchear; y `/` era su propio padre, así que
  seguir `..` en la raíz recargaba `/` para siempre
- 🧹 **Tres marcas `istanbul ignore` eliminadas** del núcleo de sesión —
  estaban *dentro* de sus bloques `catch`, donde la marca solo cubre la
  sentencia siguiente, así que no ocultaban nada y marcaban como inalcanzables
  caminos que no lo son. Un `render()` que lanza, un `onKey()` que lanza y un
  stdin que rechaza el modo raw ahora tienen tests reales, y cada uno devuelve
  la terminal antes de resolver

- 📊 **Fase 10 cerrada** — siete tipos de chart nuevos, todos funciones puras
  de datos a string: `barChart` (vertical/horizontal × agrupadas/apiladas),
  `areaChart`, `heatmap`, `pieChart` (y donut), `scatterPlot` (braille, 8
  puntos por celda), `boxPlot` + `boxStats`, `candlestick`,
  `createStreamChart` (ventana móvil) y `composePlots` (grid de dashboard)
- 🧮 **`minMax`** — mínimo y máximo finitos en una pasada. No es una
  comodidad: `Math.min(...valores)` pasa un argumento por elemento, así que
  **todos** los charts lanzaban `RangeError: Maximum call stack size exceeded`
  pasadas unos cientos de miles de muestras. `areaChart`, `heatmap`,
  `sparkline` y `lineChart` reventaban con una serie de 300k y ahora renderizan
  un millón
- ⚡ **`heatmap` 1.66x** — cada paso del ramp se ensancha una vez en lugar de
  llamar a `repeat` por celda (un grid 40×20: 800 allocations → 8)
- 🎨 **Barras apiladas legibles sin color** — sin `colorFn` todas las series
  apiladas se dibujaban con `█` y eran indistinguibles; ahora se sombrean
  `█▓▒░▚▞`, y quien pasa un `colorFn` sigue recibiendo bloques sólidos
- 📐 **Una serie constante ya no sale en blanco** — una serie plana ensanchaba
  su banda hacia arriba, dejando todas las muestras en el suelo: un canvas
  vacío que parecía falta de datos. Ahora la banda se centra cuando no hay
  límite fijado, y se ensancha alejándose del límite que sí fijó quien llama
- 🔳 **Generación de códigos QR** — `encodeQR`, `renderQR`, `qrCapacity`. Las
  40 versiones, 4 niveles ECC, modos numérico/alfanumérico/UTF-8, todos los
  patrones de función, format y version info con BCH, y las 8 máscaras
  puntuadas con las reglas del estándar. Construido sobre la capa Reed-Solomon
  de v1.7.5, sin dependencias. Con half-blocks, mitad de alto que de ancho
- 🔎 **Prefiltro de caracteres en `fuzzySearch`** — un candidato al que le
  faltan más de `maxErrors` caracteres del patrón se descarta sin correr Myers:
  **2.3x** cuando nada matchea, 1.35x en conjuntos diversos, y 0.99x en los
  homogéneos porque el filtro se autodesactiva cuando no rinde
- 🧹 **Tres marcas `istanbul ignore` eliminadas** del núcleo de sesión de los
  prompts — estaban *dentro* de sus bloques `catch`, donde la marca solo cubre
  la sentencia siguiente, así que no ocultaban nada y marcaban como
  inalcanzables caminos que no lo son. Un `render()` que lanza, un `onKey()`
  que lanza y un stdin que rechaza el modo raw ahora tienen tests reales, y
  cada uno devuelve la terminal antes de resolver
- 🎯 **`scatterPlot` descarta los puntos fuera de la ventana en vez de pegarlos
  al borde** — un punto a la derecha de `xMax` se dibujaba *sobre* el borde
  derecho, y uno debajo de `yMin` en la fila de abajo: una marca donde no hay
  muestra. Los puntos a la izquierda o arriba ya se descartaban, así que ni
  siquiera era simétrico. Un punto exactamente sobre un límite sigue dibujándose
- 🥧 **El último límite de `pieChart` ahora es abierto** — las fracciones son
  floats y seis porciones iguales suman 0,9999999999999999, dejando una astilla
  del círculo sin asignar; abriendo el límite, todo ángulo cae en una porción
  por construcción y no por un fallback
- 🗂️ **Una raíz de filesystem o de unidad no tiene padre** — `/` es su propio
  último separador, así que `..` aparecía en la raíz y seguirlo recargaba `/`
  para siempre. `C:` y `C:\` también son tope
- 🧹 **Código muerto eliminado de `deflate`** — un `get offset()` que nadie
  llamaba, y un término de corrección del header zlib que nunca podía dispararse:
  RFC 1950 pide que `CMF * 256 + FLG` sea múltiplo de 31, y `0x7801` es
  exactamente `31 * 991`
- 🪟 **El separador del picker de archivos ahora usa el de la plataforma** por
  defecto cuando se usa el lister de `node:fs` — en Windows se leía
  `C:\Users\me/Documents/notes.txt`. Con un `readDir` propio sigue siendo
  `/`, porque un archivo comprimido o un bucket tienen su propia convención
- 🔢 **`createCounter` reportaba `0/s` a alta velocidad** — la tasa se mide
  entre ticks y `Date.now()` tiene resolución de milisegundo, así que los
  ticks dentro del mismo milisegundo daban `dt === 0` y **se descartaban de la
  tasa por completo**. Un contador con miles de eventos por milisegundo — el
  único caso para el que existe un medidor de tasa — marcaba cero. Ahora esos
  eventos se retienen y se cuentan contra el próximo intervalo que sí se puede
  medir: 150 ticks en un milisegundo y uno 100 ms después da ~`1.5K/s`
- 📄 **Todos los ejemplos de ambos READMEs ahora se ejecutan** — los 170
  bloques de JavaScript se extraen y se corren contra el paquete compilado, y
  sus imports se verifican contra los exports reales. 164 corren con sólo
  `ansimax` instalado; los 6 que necesitan `sharp` o un `.flf` de figlet lo
  dicen. El pase encontró tres **imports faltantes** (`renderImageAuto`,
  `encodeSixelDetailed` y `gradient` se llamaban sin importarlos), comentarios
  de salida que el código nunca producía, dos formas de argumento equivocadas,
  33 bloques con variables sin definir, y diez bloques en español a los que
  les faltaba el setup que el inglés ya tenía
- 🧪 **4.020 tests** en 44 suites, **100% de cobertura de statements, líneas
  y funciones**, lint en cero warnings.
  `passwordStrength` corre a 1,89 M/s y `formatISODate` a 11,6 M/s

```js
import { renderQR, encodeQR, qrCapacity } from 'ansimax';

console.log(renderQR('https://npmjs.com/package/ansimax'));

const qr = encodeQR('https://example.com', { level: 'Q' });
qr.version;  // → 2
qr.size;     // → 25   (version * 4 + 17)

qrCapacity(40, 'L', 'byte');  // → 2953
```

Salida de la primera línea:

```
█████████████████████████████████
██ ▄▄▄▄▄ █▀▄▄▄▀▀▄██▀▄ ▀█ ▄▄▄▄▄ ██
██ █   █ ██▀▀ █▀█▄▀█▀▄▄█ █   █ ██
██ █▄▄▄█ █▄▀▀█ ▄▀▀ █  ▀█ █▄▄▄█ ██
██▄▄▄▄▄▄▄█▄█▄▀▄█▄▀▄▀ █▄█▄▄▄▄▄▄▄██
██ ▀▄█ █▄▀▀██▀▄▀█▀  ██ █▀█▄▀█▄▀██
██▀▄  ▄▄▄▀█ ▄  ▀ ▄ ▀▀▀██ ▀▀█▄ ▄██
██▀ ▄██▄▄█▀▄▀▀██  ▄▄▄█ ▀ ██ █▄ ██
██ ▀▀ ██▄█▄▄█ ▄▄█▀▄ ▀▀▄ ▀▄  █ ▄██
██▄▀ ▀▄█▄▀█▄▄ ▄▀█▄▀ ██▀  ██ ▀▄ ██
██▄▀  ▄▄▄ ▄█▄▀ ▀ ▀█▀ █▀█ ▀▄▀█ ▄██
██▄█▄▄██▄█▀ ▄███ █ ▄█  ▄▄▄ █▀▀▀██
██ ▄▄▄▄▄ ██  ▄ ▄█▀▀ █  █▄█  █▄▄██
██ █   █ █▄ ▀▀ ▀█▄  ▀█▄▄▄▄ █▀▀ ██
██ █▄▄▄█ █▄   ▄  ▀█   ▀█▀  ▄█▀▄██
██▄▄▄▄▄▄▄█▄▄██▄██▄▄▄█▄▄▄█▄███▄▄██
▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀
```

Vale señalar la verificación: cada QR se decodificó con un decoder **externo**
y cada matriz se comparó módulo a módulo contra un encoder de referencia — eso
detectó dos entradas erróneas en los 320 valores de las tablas de versión. La
suite de charts verifica geometría (cuántas filas, dónde cae la tinta, entrada
degenerada) en lugar de snapshots, y seis casos renderizan series de 400k–1M
muestras solo para que el desborde de pila no vuelva.

Una medición salió al revés de lo esperado y quedó anotada en el código: el
chequeo de finitud hecho a mano `v === v && v !== Infinity && v !== -Infinity`
dentro de `minMax` es **1.30x más lento** que `Number.isFinite(v)`, que V8
compila a una sola comprobación. La versión "lista" se eliminó.

### v1.9.5 — Dos cuelgues corregidos, lint limpio, `fuzzySearch` 2.7x

Corrección de bugs, limpieza y optimización. Sin cambios de API; 3.382 tests
verdes y `biome ci` en **cero warnings** por primera vez.

- 🐛 **`gcd`/`lcm` colgaban el proceso** con `NaN` o `Infinity` — el bucle de
  Euclides no puede terminar porque `NaN % NaN` es `NaN` y `NaN !== 0` siempre
  es verdadero. No lanzaba, se quedaba girando. Y no hace falta abusar de los
  tipos: ambos son `number` normales, así que un valor mal calculado llegaba
  con tipos válidos. Ahora devuelve `0`.
- 🐛 **`createScreenBuffer` crasheaba o se quedaba sin memoria** —
  `Math.max(0, NaN)` es `NaN`, así que `new Array(NaN)` lanzaba, y
  `createScreenBuffer(1e9, 1)` allocaba hasta matar el proceso. Las dimensiones
  no finitas ahora son `0`, y un tamaño absurdo lanza un
  `ANSIMAX_BUFFER_TOO_LARGE` legible.
- ⚡ **`fuzzySearch` 2.7x más rápido**, resultados idénticos — el bitmask de
  Myers se reconstruía por cada candidato (20.000 `Map` idénticos por búsqueda)
  y el comparador re-ejecutaba `key()` en cada comparación.
- 🧹 **41 warnings de lint → 0.** Se rechazó un autofix: reescribir
  `slope > 0 ? slope : 0` como `Math.max(slope, 0)` **no** es equivalente
  (`Math.max(NaN, 0)` es `NaN`) y habría añadido la misma clase de bug.

Los dos bugs se encontraron haciendo fuzzing de la API pública, no leyéndola.

### v1.9.4 — Fast paths de ancho: `wrapAnsi` 168x más rápido

Optimización pura — **sin cambios de API ni de comportamiento**. Cada ancho y
cada wrap es idéntico byte a byte a v1.9.3, verificado con 39.663 comparaciones
directas entre ambos builds antes de correr la suite. 3.364 tests verdes.

`visibleLen` era el cuello de toda la librería, y `Intl.Segmenter` era el 96%
de su coste: 7,8 de 8,2 µs haciendo segmentación de grafemas con ICU para
establecer que once letras latinas ocupan una celda cada una. El ASCII
imprimible — y el ASCII envuelto en escapes, que es el caso común aquí — ahora
toma un atajo exacto, y `wrapAnsi` dejó de medir dos veces cada palabra que no
se parte.

```
wrapAnsi/1kb-80          2110.489 → 12.567 µs   167.9x
balancedWrap/1kb-80      2314.826 → 30.573 µs    75.7x
visibleLen/ascii-1kb      427.416 →  2.944 µs   145.2x
wrapAnsi/colored-1kb     2327.029 → 106.072 µs    21.9x
visibleLen/colored-1kb    502.462 → 77.062 µs     6.5x
```

CJK y emoji no cambian por diseño — necesitan segmentación real de grafemas.
Ningún caso empeoró. Añade también `npm run bench`, un harness sin dependencias.

### v1.9.3 — Decodificación de chunks + dispatcher de atajos

Solo aditivo; nada existente cambió de comportamiento. 3.419 tests verdes.

- ⌨️ **`parseKeys` / `splitSequences`** — un solo evento `data` de stdin suele
  traer varias teclas; `parseKey` procesa exactamente una, así que un chunk
  completo devolvía `'unknown'`. El splitter no pierde nada, mantiene enteros
  los reportes de mouse SGR y nunca parte un emoji en mitades surrogate — Fase 9
- 🗺️ **`createKeymap()`** — asocia atajos a handlers en vez de una cadena de
  `if (matchKey(...))`; dedup canónico (`'shift+ctrl+up'` ≡ `'Ctrl+Shift+Up'`),
  match exacto de modificadores, y `handle` devuelve `false` para que las teclas
  no mapeadas pasen como texto — primer ladrillo de la capa TUI
- 🧪 **+26 tests**

```js
import { parseKeys, createKeymap } from 'ansimax';

parseKeys('\x1b[A\x03').map((k) => k.name);  // ['up', 'c']

const keys = createKeymap().bind(['ctrl+c', 'q'], () => process.exit());
keys.handle(parseKeys('\x03')[0]);  // true
```

### v1.9.2 — Biome, releases por tag, trusted publishing

Solo infraestructura — **no cambió código de runtime** y la API pública es
idéntica. Los 3.419 tests siguen verdes.

- 🧹 **Biome reemplaza ESLint + Prettier** — una sola herramienta, seis dev
  deps menos, `npm run ci` en local y en CI; el lint ahora sí bloquea
- 🏷️ **Las releases se disparan por tag** — `npm version patch && git push
  --follow-tags` publica; la cadena release → publish anterior nunca podía
  dispararse, porque GitHub no lanza workflows desde eventos del `GITHUB_TOKEN`
- 🔐 **El publish ahora vive en el workflow del tag** — se autentica con el
  secret `NPM_TOKEN` (token granular, *Bypass 2FA*) y lleva una attestation de
  provenance firmada; pasar a OIDC es cambiar una línea
- 📖 **Docs** — badges de npm/CI en vivo, conteos de tests corregidos (las
  tablas seguían en v1.3.0), link a `CONTRIBUTING.md` arreglado, imagen
  inexistente eliminada y nueva sección de Desarrollo / Publicar

### v1.9.1 — Matcher de atajos + detección de hyperlinks

- ⌨️ **`matchKey`** — compara un evento de tecla decodificado contra un string
  de atajo (`'ctrl+c'`, `'shift+tab'`, `'alt+enter'`); alias de modificador/tecla,
  exacto en modificadores — Fase 9
- 🔗 **`supportsHyperlinks`** — detección de enlaces clicables OSC 8 (solo env);
  también integrado en `detectCapabilities()` como el flag `hyperlinks` — Fase 8
- 🧪 **+15 tests**

```js
import { parseKey, matchKey, supportsHyperlinks } from 'ansimax';

matchKey(parseKey('\x03'), 'ctrl+c');   // true   (Ctrl+C)
supportsHyperlinks();                    // true en iTerm2, WezTerm, VS Code, kitty, …
```

### v1.9.0 — Parsing de input (Fase 9) + Fase 8 completada

- ⌨️ **Módulo `input`** — `parseKey` / `parseMouse`: parsers puros que convierten secuencias de escape crudas en eventos estructurados de teclado/mouse (flechas, modificadores, teclas de función, mouse SGR) — Fase 9
- 📐 **Tamaño del terminal** — `detectCapabilities()` ahora reporta `columns`/`rows` (fallback 80×24) — **Fase 8 completada** ✅
- 📓 **Showcase** — añadido un ejemplo de teclado y mouse
- 🧪 **+40 tests**

```js
import { parseKey, parseMouse } from 'ansimax';

parseKey('\x1b[1;5C');        // { name: 'right', ctrl: true, ... }  (Ctrl+Right)
parseMouse('\x1b[<0;10;5M');  // { x: 10, y: 5, button: 'left', action: 'down', ... }
```

Reemplazo directo de `1.8.1`.

### v1.8.1 — Base de capacidades (Fase 8) + layering z-index (Fase 9)

- 🧭 **`detectCapabilities()`** — un snapshot consolidado y sin efectos secundarios (TTY, CI + proveedor, colorDepth, programa, Windows Terminal, protocolo de imagen, aspecto de celda) — Fase 8
- 🗂️ **`compositeLayers()`** — aplana capas superpuestas por prioridad z con transparencia por celda (popups sobre un fondo) — Fase 9
- 📓 **Showcase actualizado** — ejemplos copy-paste de charts, fuzzy, buffer + capas, pipeline y detección de capacidades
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

Reemplazo directo de `1.8.0`.

### v1.8.0 — Buffer de pantalla virtual, pipeline de plugins, dither Sierra-Lite

Un minor grande. Dos fases cierran sobre las bases de 1.7.x, más un 7º kernel de dithering.

- 🖥️ **Módulo `buffer`** — `createScreenBuffer` compone el frame fuera de pantalla; `renderFrame` / `renderFrameCost` emiten el ANSI mínimo (cursor-move + runs) para actualizarlo (usa `diffRow`) — Fase 9
- 🔌 **Módulo `pipeline`** — `createPipeline`: etapas con nombre y deps `after`, ejecutadas en orden de dependencias pasando el valor, sync o async (usa `topoSort`) — Fase 13
- 🎞️ **Dither Sierra-Lite** — el kernel de 3 taps más barato; el set ahora es 7 — mejora de la Fase 3
- 🧪 **+45 tests**

```js
import { createScreenBuffer, renderFrame, createPipeline } from 'ansimax';

const buf = createScreenBuffer(40, 10);
buf.text(0, 0, 'health: 100');
const prev = buf.rows();
buf.text(8, 0, ' 90');
process.stdout.write(renderFrame(prev, buf.rows())); // solo el run cambiado

await createPipeline()
  .use({ name: 'upper', after: ['trim'], run: (s) => s.toUpperCase() })
  .use({ name: 'trim', run: (s) => s.trim() })
  .run('  hi  ');                                     // 'HI'
```

Reemplazo directo de `1.7.7`.

### v1.7.7 — Diff intra-línea (Fase 9) + wrap con guionado

- 🩹 **Módulo `diff`** — `diffRow` / `diffRowCost`: diff de daño a nivel de columna con fusión por costo en bytes ANSI (los huecos cortos se sobrescriben en vez de saltar), O(N) — Fase 9
- ✂️ **Wrap con guionado** — `wrapAnsi(text, width, { hyphenate: true })` corta palabras largas con un `-` final — mejora de la Fase 4
- 🧪 **+35 tests**

```js
import { diffRow, wrapAnsi } from 'ansimax';

diffRow('the quick brown fox', 'the slow  brown fox'); // [{ col: 4, text: 'slow ' }]
wrapAnsi('superlongword', 6, { hyphenate: true });     // ['super-','longw-','ord']
```

Reemplazo directo de `1.7.6`.

### v1.7.6 — Orden topológico (Fase 13) + ETA por regresión lineal

- 🔗 **Módulo `dag`** — `topoSort` / `tryTopoSort` (algoritmo de Kahn): orden de dependencias determinista con un `CycleError` accionable que nombra el bucle — Fase 13
- 📈 **ETA suavizado lineal** — `createETA({ smoothing: 'linear' })` ajusta una recta de mínimos cuadrados sobre la ventana; aguanta muestras intermedias ruidosas — mejora de la Fase 7
- 🧪 **+35 tests**

```js
import { topoSort, createETA } from 'ansimax';

topoSort(['render', 'layout'], [{ before: 'layout', after: 'render' }]); // ['layout','render']
createETA({ total: 1000, smoothing: 'linear' });
```

Reemplazo directo de `1.7.5`.

### v1.7.5 — Reed-Solomon (GF 2^8) + dithering Bayer 8×8

- 🧮 **Módulo `ecc`** — corrección Reed-Solomon sobre GF(2^8): `reedSolomonEncode`, `rsGeneratorPoly`, `gfMul`, `gfPow` (el núcleo matemático de QR) — Fase 12; verificado contra el vector canónico de QR
- 🎞️ **Bayer 8×8** — `gradientRect({ dither: 'bayer8' })` para control de banding más fino — mejora de la Fase 2
- 🧪 **+30 tests**

```js
import { reedSolomonEncode, gradientRect } from 'ansimax';

reedSolomonEncode([0x10, 0x20, 0x0c, 0x56], 10);   // 10 bytes de ECC
gradientRect({ width: 60, height: 20, preset: 'viridis', dither: 'bayer8' });
```

Reemplazo directo de `1.7.4`.

### v1.7.4 — Dithering de color perceptual + kernels Stucki/Burkes

- 🎨 **`ditherColor`** — cuantización de color con difusión de error que elige cada pixel por ΔE de Oklab, no por distancia RGB — Fase 12 (combina la métrica de v1.7.0 con los kernels de v1.6.2)
- 🧩 **2 kernels más** — `'stucki'` y `'burkes'` se suman al set de dithering (ahora 6), usables en `fromImage` y `ditherColor` — mejora de la Fase 3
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

Reemplazo directo de `1.7.3`.

### v1.7.3 — Tween spline por keyframes (Catmull-Rom)

- 〰️ **Spline por keyframes** — `keyframes` recorre N waypoints con un spline Catmull-Rom C¹ (velocidad continua en cada frame, sin quiebres) — mejora de la Fase 6
- 🧮 **`interpolateSpline`** — muestreo spline puro y consciente de forma; pasa exactamente por cada waypoint, cae a lineal con dos frames
- 🧩 **`keyframeStep`** — `AnimationStep` componible; los tres también en el namespace `tween`
- 🧪 **+35 tests**

```js
import { keyframes, interpolateSpline } from 'ansimax';

console.log(interpolateSpline([0, 100, 0], 0.5));   // 100 — a través del pico

const drawBar = (v) => process.stdout.write(`\r${'█'.repeat(Math.round(v / 5))} ${Math.round(v)}%  `);
await keyframes({ frames: [0, 100, 60, 80], duration: 1200, onUpdate: drawBar });
process.stdout.write('\n');
```

Reemplazo directo de `1.7.2`.

### v1.7.2 — Líneas Wu anti-aliased + matching fuzzy

- 〰️ **Anti-aliasing Wu** — `lineChart(..., { antialias: true })` reparte la intensidad de cada paso entre los dos sub-píxeles más cercanos; los pesos fraccionales viajan en la cobertura por celda del `colorFn` (mejora de la Fase 10)
- 🔎 **Matching fuzzy** — nuevo módulo `fuzzy`: `fuzzyDistance`, `fuzzyMatch`, `fuzzyScore`, `fuzzySearch` (Levenshtein bit-paralelo de Myers, tolerante a typos, `O(m·⌈n/32⌉)`) — comienza la Fase 11
- 📓 **Showcase** — pasos de métricas en vivo (sparkline + lineChart Wu) y paleta de comandos fuzzy
- 🧪 **+40 tests**

Reemplazo directo de `1.7.1`.

### v1.7.1 — Gráficos de línea braille + relación de aspecto de celda

- 📈 **Gráfico de línea braille** — `lineChart` renderiza una serie (o varias) como canvas braille 2×4 sub-pixel, 8× la resolución de un sparkline, unido con Bresenham (Fase 10)
- 📐 **Relación de aspecto de celda** — `cellAspectRatio` / `aspectScale` resuelven `R = cell_width/cell_height` para que los canvas sub-pixel mantengan círculos redondos; sync, sobreescribible, por defecto 0.5 (Fase 8)
- 🧪 **+30 tests**

Reemplazo directo de `1.7.0`.

### v1.7.0 — Color perceptual, pantalla gestionada, gradientes spline, cronómetro de vueltas

Un minor grande. Destacados:

- 🎨 **Cuantización perceptual** — `rgbTo256Perceptual`, `nearestPerceptual`, `oklabDistance` (ΔE de Oklab — mata el banding vs RGB L2)
- 🖥️ **Pantalla alternativa gestionada** — `createScreen` (pantalla completa estilo vim/htop con restauración garantizada) — fundación TUI
- 🌈 **Gradientes spline** — `gradientColorSpline` (Catmull-Rom C¹, suave a través de multi-stops)
- ⏱️ **Cronómetro de vueltas** — `createStopwatch` (splits con etiqueta, `report()`, `slowest()`)
- 🧪 **+60 tests**

```js
import { createScreen, rgbTo256Perceptual, gradientColorSpline, createStopwatch } from 'ansimax';

await createScreen().run((s) => { s.moveTo(1, 1); s.write('App pantalla completa'); });

console.log(rgbTo256Perceptual(128, 64, 32));   // xterm-256 más cercano por ΔE perceptual

// Los stops son objetos RGB, no strings hex.
const stops = [{ r: 255, g: 0, b: 0 }, { r: 0, g: 255, b: 0 }, { r: 0, g: 0, b: 255 }];
console.log(gradientColorSpline(stops, 0.25));  // { r: 128, g: 143, b: 0 }

const sw = createStopwatch();
sw.lap('load');
console.log(sw.laps());                         // [ { label: 'load', duration: …, total: … } ]
```

Drop-in replacement para `1.6.7`.

### v1.6.7 — Auto-render universal de imagen + easing cubic-bezier + contador de eventos

- 🖼️ **`renderImageAuto`** — elige half-blocks (color) o ASCII (sin color) según capacidad; portable, sin encoders propietarios
- 📐 **`cubicBezier(x1,y1,x2,y2)`** — factory de easing estilo CSS (resolución Newton–Raphson; admite overshoot)
- 🔢 **`createCounter`** — contador de eventos con tasa EMA, total y promedio de vida
- 🧪 **+50 tests**

```js
import { renderImageAuto, cubicBezier, createCounter } from 'ansimax';

const pixels = Array.from({ length: 4 }, (_, y) =>
  Array.from({ length: 8 }, (_, x) => ({ r: x * 30, g: y * 60, b: 140 })));
const { output, method } = renderImageAuto(pixels);
console.log(method);                           // 'halfblock' | 'ascii'
console.log(output.split('\n').length);         // 2 filas de medios bloques

console.log(cubicBezier(0.25, 0.1, 0.25, 1)(0.5));   // "ease" de CSS, ~0.8

// La tasa se mide entre ticks, así que necesita dos con tiempo en medio — un
// solo tick todavía no tiene intervalo que medir.
const c = createCounter();
c.tick();
await new Promise((r) => setTimeout(r, 100));
c.tick(120);
console.log(c.formatRate());                   // "1.2K/s"
```

> **Sobre protocolos de imagen:** ansimax renderiza con métodos universales que genera él mismo (half-blocks / ASCII) y funcionan en cualquier terminal. Sixel/Kitty/iTerm son *solo detección* — se exponen para que quien quiera conecte su propio encoder, nunca se emiten por defecto.

Drop-in replacement para `1.6.6`.

### v1.6.6 — Charts inline (comienza Fase 10) + easings escalonados

- 📊 **Charts inline** — `sparkline`, `bar`, `histogram` (además del namespace `chart`)
- 🪜 **Easings escalonados** — `steps(n, position)`, `stepStart`, `stepEnd` (estilo CSS `steps()`)
- 〰️ **Easings smoothstep** — `smoothStep`, `smootherStep` (curvas S de shader)
- 🧪 **+45 tests**

```js
import { sparkline, bar, histogram, steps } from 'ansimax';

sparkline([1, 5, 2, 8, 3, 7, 9, 4]);   // '▁▅▂▇▃▆█▄'
bar(0.66, { width: 12 });               // precisión de octavos de celda
histogram([{ label: 'GET', value: 1240 }, { label: 'POST', value: 430 }]);
steps(4);                               // easing escalonado
```

Drop-in replacement para `1.6.5`.

### v1.6.5 — Detección de ancho Unicode + suavizado de ETA + alineación numérica

- 📏 **Detección de ancho Unicode** — `stringWidth`, `isFullWidth`, `isEmoji`, `isCombining`
- 📊 **Formatters de tasa** — `formatPercent`, `formatRate` (`"1.5 MB/s"`, `"1.2K req/s"`)
- 📈 **Suavizado EMA en ETA** — `createETA({ smoothing: 'ema' })` reacciona más rápido a cambios de velocidad
- 🔢 **Columnas numéricas auto-alineadas** — `ascii.table({ autoAlignNumbers: true })`
- 🧪 **+40 tests**

```js
import { stringWidth, formatRate, createETA, ascii } from 'ansimax';

console.log(stringWidth('中文'));                      // 4
console.log(formatRate(1572864));                    // "1.5 MB/s"
console.log(createETA({ total: 1000, smoothing: 'ema' }).eta());  // "—" hasta tener muestras

const rows = [['Región', 'Pedidos'], ['us-east', '1200'], ['eu-west', '840']];
console.log(ascii.table(rows, { autoAlignNumbers: true }));  // números a la derecha
```

Drop-in replacement para `1.6.4`.

### v1.6.4 — Detección de protocolo de imagen + timer + refactor de colors

- 🖼️ **Detección de protocolo de imagen** — `detectImageProtocol()` → `'kitty'` / `'iterm'` / `'sixel'` / `'none'`
- ⏱️ **`createTimer`** — cronómetro de tiempo transcurrido (start/stop/reset, con pausa)
- 🧹 **Refactor de colors** — núcleo compartido movido a `colors/internal.ts`; API pública idéntica byte a byte
- 🧪 **+40 tests**

```js
import { detectImageProtocol, supportsInlineImages, createTimer } from 'ansimax';

detectImageProtocol();     // 'kitty' | 'iterm' | 'sixel' | 'none'
supportsInlineImages();    // boolean

const t = createTimer();
t.start(); /* ...trabajo... */ t.stop();
t.formatted();             // "1.5s"  (for 1.5s of work)
```

Drop-in replacement para `1.6.3`.

### v1.6.3 — Refactor: separar animations + contraste/a11y + escala de gradiente

- 🧹 **Animations separado** — el módulo de ~1.100 líneas ahora son 5 archivos enfocados; API pública idéntica byte a byte
- ♿ **Helpers de contraste WCAG** — `relativeLuminance`, `contrastRatio`, `readableTextColor`, `meetsContrast`
- 🎨 **`gradientScale()`** — muestrea un gradiente en N colores de paleta discretos
- 🧪 **+30 tests**

```js
import { contrastRatio, readableTextColor, gradientScale } from 'ansimax';

contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }); // 21 (máx)
readableTextColor({ r: 255, g: 235, b: 59 });                    // negro sobre amarillo
gradientScale(['#ff0000', '#0000ff'], 3);      // ['#ff0000','#800080','#0000ff']
```

Drop-in replacement para `1.6.2`.

### v1.6.2 — Algoritmos avanzados: dithering, wrap balanceado, estadística

- 🖼️ **4 algoritmos de dithering** — `floyd-steinberg`, `atkinson`, `jjn`, `sierra` (kernels de difusión de error)
- 📐 **Wrap balanceado en tablas** — word wrap de mínima irregularidad (`balancedWrap: true`) para líneas parejas
- 🧮 **7 helpers matemáticos** — `median`, `variance`, `stddev`, `percentile`, `quantize`, `catmullRom`, `gaussian`
- 🧪 **+45 tests**

```js
import { ascii, balancedWrap, catmullRom, percentile } from 'ansimax';

const pixels = Array.from({ length: 8 }, (_, y) =>
  Array.from({ length: 16 }, (_, x) => ({ r: x * 16, g: y * 30, b: 90 })));
console.log(ascii.fromImage(pixels, { width: 16, dither: 'atkinson' }));  // nítido, alto contraste

const rows = [['Nota'], ['una celda larga que tiene que cortarse en algún lado']];
console.log(ascii.table(rows, { maxWidth: 24, wrap: true, balancedWrap: true }));

console.log(balancedWrap('I am a very long sentence here', 11));  // mínima irregularidad
console.log(catmullRom(0, 10, 20, 30, 0.5));             // → 15 (spline suave)
console.log(percentile([1, 2, 3, 4, 5], 50));            // → 3
```

Drop-in replacement para `1.6.1`.

### v1.6.1 — Fase 7 completa (grupos de progreso) + reuso de presets de gradiente

- 📊 **`createProgressGroup`** — varias barras con nombre bajo un título/tema, sin parpadeo (completa la **Fase 7**)
- 🎨 **`presetStops(name)`** + **`hasPreset(name)`** — reutiliza los colores de un preset en cualquier parte
- 🖼️ **`gradientRect({ preset })`** — rellena un rectángulo desde un preset con nombre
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

Drop-in replacement para `1.6.0`.

### v1.6.0 — Medidores de progreso de Fase 7 + más presets de gradiente

- ⏱️ **`createETA`** — estimador de tiempo restante por promedio móvil (`eta()`, `rate()`, `progress()`)
- 📊 **`createThroughput`** — bytes/seg u ops/seg con unidades auto-escaladas (`"1.5 MB/s"`)
- 🖥️ **`createLiveRegion`** — región multi-línea sin parpadeo: redibuja solo las líneas que cambiaron
- 🎨 **8 presets de gradiente nuevos** — `viridis`, `plasma`, `pastel`, `cyberpunk`, `mono`, `mint`, `dusk`, `cotton` (16 en total)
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
region.render(['A: 100%', 'B: 0%']); // solo se reescribe la línea A
```

Drop-in replacement para `1.5.2`.

### v1.5.2 — Auditoría de documentación: cada ejemplo verificado copy-paste-funcional

- ✅ **Los 52 ejemplos del README** ejecutados contra el paquete real y corregidos (imports faltantes, snippets autocontenidos)
- ✅ **docs/examples-{mjs,cjs,ts}.md** — 33/33 bloques pasan cada uno (ejecutados ESM/CJS, type-check en TS); corregidos 8 bugs reales de API/tipos en TS
- 🎬 **showcase.md reescrito** como una app enterprise cohesiva ("Stardust Deploy") que combina todos los módulos — no snippets aislados
- 📝 **Sin cambios en el código** — versión de calidad, solo documentación

Drop-in replacement para `1.5.1`.

### v1.5.1 — Mejoras de tween/spring: repeat, yoyo, callbacks, stagger

- 🔁 **`repeat` + `yoyo`** — repite un tween N veces (o `Infinity`), alternando dirección
- 📣 **`onStart` / `onComplete`** — callbacks de ciclo de vida en `tween` y `spring` (no se disparan al abortar)
- 🎞️ **`stagger()`** — anima una lista en cascada, cada una desfasada por `gap × índice`
- 🧪 **+22 tests**
- 🔵 **Roadmap**: se declaró el pipeline de estilos **AXSS → AXB** con diseño congelado (Fase 15, esperando `ansimax-native`)

```js
import { tween, stagger } from 'ansimax';

const draw = (v) => process.stdout.write(`\r${'▁▂▃▄▅▆▇█'[Math.round(v * 7)]} `);

// `repeat: Infinity` necesita un AbortSignal, o no termina nunca.
const forever = new AbortController();
setTimeout(() => forever.abort(), 600);
await tween({
  from: 0, to: 1, duration: 200, repeat: Number.POSITIVE_INFINITY,
  yoyo: true, onUpdate: draw, signal: forever.signal,
});

const rows = Array.from({ length: 3 }, () => ({ setOpacity: (v) => draw(v) }));
await stagger(rows.map((row) => (s) =>
  tween({ from: 0, to: 1, duration: 200, onUpdate: (v) => row.setOpacity(v), signal: s })
), 80);
process.stdout.write('\n');
```

Drop-in replacement para `1.5.0`.

### v1.5.0 — Cierre de Fase 6: motor de tween, física de spring, DSL de composición

- 🎬 **Motor de tween** — `tween()` interpola números, arrays y objetos en el tiempo con easing
- 🌱 **Física de spring** — `spring()` estilo react-spring (stiffness/damping/mass)
- 🔗 **DSL de composición** — `sequence`, `parallel`, `delay`, `tweenStep`, `springStep`
- 🧪 **+40 tests** · **Fase 6 completa**

```js
import { tween, spring, sequence, delay } from 'ansimax';

const draw = (v) => process.stdout.write(`\r${'█'.repeat(Math.round(v / 5))} ${Math.round(v)}%  `);

await tween({ from: 0, to: 100, duration: 1000, easing: 'easeOutCubic', onUpdate: draw });
await spring({ from: 0, to: 100, config: { stiffness: 210, damping: 20 }, onUpdate: draw });

await sequence([
  (s) => tween({ from: 0, to: 100, duration: 300, onUpdate: draw, signal: s }),
  delay(200),
  (s) => tween({ from: 100, to: 0, duration: 300, onUpdate: draw, signal: s }),
]);
```

Todo consciente de `AbortSignal` y `reducedMotion`. Drop-in replacement para `1.4.13`.

### v1.4.13 — Mejoras de Fase 2 y 3: gradientes espejo, interpolación HSL, registry de ramplas

- 🔁 **Gradientes espejo** — `mirror: true` refleja la paleta (`A→B→C→B→A`) en `gradient`, `createGradient`, `gradientRect`
- 🎨 **Espacio de interpolación** — `interpolation: 'rgb' | 'hsl' | 'oklab'` para mezclas vívidas o perceptualmente suaves
- 🖼️ **Registry de ramplas ASCII** — `registerAsciiRamp` + 3 presets nuevos (`minimal`, `thermal`, `hearts`)
- 🧪 **+27 tests**

```js
import { gradient, registerAsciiRamp, ascii } from 'ansimax';

gradient('simétrico', ['#ff0000', '#00ff00', '#0000ff'], { mirror: true });
gradient('vívido', ['#ff0000', '#0000ff'], { interpolation: 'hsl' });

registerAsciiRamp('retro', ' .oO0');
const pixels = Array.from({ length: 6 }, (_, y) =>
  Array.from({ length: 12 }, (_, x) => ({ r: x * 20, g: y * 40, b: 100 })));
console.log(ascii.fromImage(pixels, { width: 12, ramp: 'retro' }));
```

Drop-in replacement para `1.4.12`.

### v1.4.12 — Integración de logging + mejoras de Fase 4/2

- 🪵 **Logging** — `createLogger()` con 7 niveles, campos estructurados, child loggers, transports intercambiables
- 🔌 **Shims drop-in** — `asConsole`, `pinoShim`, `winstonTransport`
- 🖊️ **`==highlight==` en markdown** — soporte de marca GFM/Obsidian
- 📋 **Caption en `ascii.table`** — nota atenuada y centrada bajo la tabla
- 🧪 **+40 tests**

```js
import { createLogger } from 'ansimax';

const log = createLogger({ level: 'debug', name: 'api' });
log.info('server started', { port: 3000 });
log.child({ reqId: 'abc' }).debug('handling request');
```

**La Fase 4 queda completa** (logging era el último item). Drop-in replacement para `1.4.11`.

### v1.4.11 — Cierre de Fase 4: registry de temas, footnotes, bloques HTML

- 🎨 **Temas markdown personalizados** — `registerMarkdownTheme(name, palette)`, validado al registrar
- 📌 **Footnotes** — `[^label]` + `[^label]: texto`, numeradas por primera referencia (comportamiento GFM)
- 🏷️ **Bloques HTML** — `htmlMode: 'strip' | 'raw' | 'hide'` (CommonMark §4.6)
- 🧪 **+38 tests**

```js
import { registerMarkdownTheme, markdown } from 'ansimax';

registerMarkdownTheme('solarized', {
  h1: ['#b58900', '#cb4b16'], h2: '#cb4b16', h3: '#d33682',
  h4: '#6c71c4', h5: '#268bd2', h6: '#2aa198',
  code: '#b58900', codeBlockBorder: '#586e75', link: '#268bd2',
  blockquote: '#586e75', hr: '#586e75', tableHeader: '#cb4b16',
});

markdown.render('# Título\n\nCitado[^a].\n\n[^a]: La nota.', { theme: 'solarized' });
```

**La Fase 4 queda completa.** Drop-in replacement para `1.4.10`.

### v1.4.10 — Split del módulo ascii + minColWidth en tablas

- 🧩 **Split del módulo `ascii/`** — `index.ts` de 1575 líneas → 9 módulos enfocados (types/fonts/render/shapes/image/figlet/stream/table/index)
- 📏 **`minColWidth` en `ascii.table`** — piso para el encogimiento de columnas, mantiene columnas angostas legibles

```js
import { ascii } from 'ansimax';

const rows = [['ID', 'Descripción muy larga'], ['1', 'algo que hay que cortar']];
console.log(ascii.table(rows, { maxWidth: 30, minColWidth: 4 }));
// Ninguna columna baja de 4 chars visibles
```

El split es puro reordenamiento — el namespace `ascii` y todos los exports son 100% backward-compatible. El grafo de dependencias es estrictamente en capas y acíclico. Drop-in replacement para `1.4.9`.

### v1.4.9 — Wrapping de celdas en tablas + coverage hardening

- 📝 **Wrapping de celdas en `ascii.table`** — `wrap: true` envuelve celdas largas a múltiples líneas en vez de truncar
- 🧪 **Coverage hardening** — cerrados los gaps de branches de v1.4.8 (alcanzables → tests, inalcanzables → `istanbul ignore` documentado)

```js
import { ascii } from 'ansimax';

ascii.table([
  ['id', 'descripción'],
  ['1', 'una descripción bastante larga que se envuelve limpiamente en varias líneas'],
], { maxWidth: 40, wrap: true });
```

El column sizing corre primero (water-filling), luego las celdas se envuelven dentro de los anchos resultantes. Las filas crecen para caber su celda más alta. `wrap: false` (default) mantiene el comportamiento de ellipsis de v1.4.8.

Drop-in replacement para `1.4.8`.

### v1.4.8 — Grids, tablas, wrapping + scroll regions

Cuatro features aditivas, cero breaking changes:

- 📊 **`ascii.table`** — tablas auto-layout con 6 estilos de borde + column sizing water-filling
- 🔲 **`panels.wrap`** — flujo de blocks estilo flex-wrap (bin-packing greedy)
- 📐 **`grid` align per-cell** — `cellAlign: ['start', 'center', 'end']`
- 🖥️ **`cursor.scrollRegion` + `cursor.batch`** — scroll regions DECSTBM + writes atómicos (Fase 5)
- 🧪 **+36 tests**

```js
import { ascii, panels, cursor } from 'ansimax';

// Tabla auto-dimensionada (la columna más ancha se encoge primero al exceder el budget)
ascii.table([
  ['Nombre', 'Rol', 'Commits'],
  ['Ada', 'Autora', '1200'],
], { align: ['left', 'left', 'right'], maxWidth: 40 });

// Wrap de cards para caber en el ancho del terminal
const cards = ['A', 'B', 'C', 'D'].map((c) => ascii.box(c, { padding: 1 }));
console.log(panels.wrap(cards, { maxWidth: 60, gapX: 2, gapY: 1 }));

// Header/footer fijo con body scrolleable
process.stdout.write(cursor.scrollRegion(2, 23));
```

Drop-in replacement para `1.4.7`.

### v1.4.7 — Reference links + layout flexbox

Dos items del roadmap, cero breaking changes:

- 🔗 **Reference links en markdown** — `[text][ref]`, `[text][]`, `[shortcut]` + definiciones `[ref]: url "title"`
- 📐 **`panels.flex`** — layout estilo flexbox con `justify` (start/end/center/between/around/evenly) + pesos `grow`
- 🧪 **+30 tests**

```js
import { panels, markdown, ascii } from 'ansimax';

const [boxA, boxB, boxC] = ['A', 'B', 'C'].map((c) => ascii.box(c, { padding: 1 }));

// Layout flexbox
console.log(panels.flex([boxA, boxB, boxC], { width: 60, justify: 'between' }));
console.log(panels.flex([boxA, boxB], { width: 40, grow: [3, 1] }));  // A crece 3× más

// Reference links
markdown.render(`
Ver [la docs][docs] y [shortcut].

[docs]: https://docs.example.com "Documentación"
[shortcut]: https://example.com
`);
```

Ambos construyen sobre las bases de v1.4.6 (placeholders de links + `distribute`). Cada estrategia justify de `flex` conserva el ancho total exactamente.

Drop-in replacement para `1.4.6`.

### v1.4.6 — Consolidación v4 + toolkit matemático + autolinks

Release de mantenimiento + feature. Cero breaking changes:

- 🧹 **`HEX_RE` consolidado** — 5 copias duplicadas → 1 (`isHexColor`)
- 🔢 **Nuevo toolkit `utils/math`** — `lerp`, `smoothstep`, `mod`, `gcd`, `distribute`, y más (15 funciones puras)
- 🔗 **Autolinks en markdown** — `<https://…>` y URLs bare renderizan como hyperlinks de terminal
- 🧪 **+44 tests**

```js
import { smoothstep, distribute, mod } from 'ansimax';

smoothstep(0, 1, 0.25);      // → 0.15625 (easing Hermite)
distribute(10, 3);           // → [4, 3, 3] (suma exactamente 10)
mod(-1, 4);                  // → 3 (módulo verdadero)

import { markdown } from 'ansimax';
markdown.render('Docs en https://example.com');  // link clickeable
```

Drop-in replacement para `1.4.5`.

### v1.4.5 — Refactor panels + resaltado de sintaxis

Dos grandes mejoras, cero breaking changes:

- 🎨 **Resaltado de sintaxis** para code blocks (js/ts/json/bash con aliases)
- 📁 **Módulo panels refactorizado** de monolito de 1116 líneas → 7 submódulos enfocados
- 🧩 **`grid` descompuesto** en 3 fases puras (resolve → pack → render)
- ➕ **3 nuevos exports**: `highlightCode`, `tokenizeCode`, `isHighlightSupported`
- 🧪 **+50 tests**

```js
import { markdown } from 'ansimax';

console.log(markdown.render(`
\`\`\`js
const greet = (name) => \`Hola, \${name}!\`;
\`\`\`
`));
// Renderiza con highlighting de keywords (const), colores en strings, etc.
```

Lenguajes soportados: **js/javascript/jsx**, **ts/typescript/tsx**, **json**, **bash/sh/shell/zsh**.

API directa:

```js
import { highlightCode, tokenizeCode, isHighlightSupported } from 'ansimax';

highlightCode('const x = 42;', 'js');    // String con ANSI codes
tokenizeCode('const x = 42;', 'js');     // [{ kind, text }, ...]
isHighlightSupported('cobol');            // false
```

Drop-in replacement para `1.4.4`.

### v1.4.4 — Grid areas + task lists + setext headings

Release patch finalizando el roadmap de Fase 4:

- 🎨 **`panels.gridAreas`** — template areas estilo CSS Grid con validación matemática de rectángulos
- ✅ **Task lists** en markdown: `- [ ]` y `- [x]` (sintaxis GFM)
- 📄 **Setext headings** en markdown: `text\n===` (h1) y `text\n---` (h2)
- 🧪 **+27 tests** para todas las features nuevas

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

// Task lists renderizan como [ ] / [✓]
markdown.render(`
- [ ] pendiente
- [x] hecho
- item regular
`);

// Setext headings funcionan igual que # H1 / ## H2
markdown.render(`
Título
======

Subtítulo
---------
`);
```

Validación de rectángulos detecta áreas no-contiguas al compilar:
```
Error: areas: "foo" is not a rectangle — cells at [0,0]..[1,1]
       have 3 occurrences, expected 4
```

Drop-in replacement para `1.4.3`.

### v1.4.3 — Grid rowSpan + escapes markdown + listas anidadas

Release patch con 3 features nuevas significativas:

- 🎯 **`panels.grid` rowSpan** — layouts multi-fila estilo CSS Grid usando algoritmo mark-and-pack
- ⛓️ **Escapes CommonMark** en markdown: `\*`, `\_`, `\``, `\\`, `\[`, `\]`, `\~`
- 🌳 **Listas anidadas** en markdown — sublistas recursivas por indentación con bullets por profundidad
- 🧪 **+27 tests** para todas las features nuevas

```js
import { panels, markdown, ascii } from 'ansimax';

const [sidebar, top, bottom, side2] = ['nav', 'top', 'bottom', 'aside']
  .map((c) => ascii.box(c, { padding: 1 }));

// Layout estilo CSS Grid
console.log(panels.grid([sidebar, top, bottom, side2], {
  columns: 3,
  colSpan: [1, 2, 2, 1],
  rowSpan: [2, 1, 1, 1],
  cellHeight: 4,
}));

// Escapar caracteres literales de markdown
markdown.render('Mostrar \\*asteriscos literales\\*');

// Listas anidadas
markdown.render(`
- Exterior
  - Anidado
    - Profundo
`);
```

**Nota**: items de `Block.type === 'list'` ahora son `ListItem[]` (antes `string[]`).
Solo afecta código externo que use `parseBlocks` directamente; usuarios de `markdown.render` no requieren cambios.

### v1.4.2 — Consolidación interna v3

Release patch continuando el trabajo DRY de v1.3.7. Cero cambios de comportamiento:

- ➕ **`ensureString(value)`** — coerce a string (null/undefined → '')
- ➕ **`clampNonNeg(n, fallback?)`** — entero no-negativo con fallback seguro
- ➕ **`clampPositiveInt(n, fallback?)`** — entero positivo (≥ 1) con fallback seguro
- 🧹 Removidas **10 implementaciones inline duplicadas** entre components, frames, loaders, trees
- 🧪 **+18 tests** para los helpers consolidados

```js
import { ensureString, clampNonNeg, clampPositiveInt } from 'ansimax';

ensureString(null)              // → ''
clampNonNeg(-3)                 // → 0
clampPositiveInt(0)             // → 1  (clamped up)
clampPositiveInt(NaN, 10)       // → 10 (fallback)
```

Drop-in replacement para `1.4.1`.

### v1.4.1 — Grid v2 + refactor markdown

Release patch. Cero breaking changes:

- 🎯 **`panels.grid` — colSpan**: span de columnas por bloque (auto-flow estilo CSS Grid)
- 📏 **`panels.grid` — cellHeight**: alturas de fila uniformes (complementa `cellWidth`)
- 🔀 **`panels.grid` — flow**: dirección de auto-flow `'row'` (default) o `'column'`
- 📁 **`markdown` refactorizado** de monolito de 522 líneas → 5 submódulos enfocados (API sin cambios)
- 🌳 Imports de submódulo habilitados: `import { parseBlocks } from 'ansimax/markdown/block-parser'`
- 🧪 **+32 tests**

```js
import { panels, ascii } from 'ansimax';

const [header, sidebar, content] = ['Header', 'Nav', 'Contenido']
  .map((c) => ascii.box(c, { padding: 1 }));

// Header span ambas columnas, luego sidebar + content lado a lado
console.log(panels.grid([header, sidebar, content], {
  columns: 2,
  colSpan: [2, 1, 1],
  cellHeight: 10,    // altura de fila uniforme
}));
```

Drop-in replacement para `1.4.0`.

### v1.4.0 — Cierre de Fase 4: Renderizado Markdown 🎉

**Release minor** completando la Fase 4 con el nuevo módulo `markdown`:

- 📝 **`markdown.render(source, opts?)`** — pipeline completo markdown → terminal
- 🧩 **`markdown.parseBlocks` + `markdown.parseInline`** — helpers de bajo nivel
- 🎨 **Temas**: `'dark'` (default) y `'light'`
- 📐 Renderiza headings (h1–h6), bold/italic/strikethrough/code, listas, tablas, blockquotes, HRs, links
- 🔗 Links usan hyperlinks OSC 8 (clickables en terminales modernos)
- 📦 Bloques de código renderizados en `ascii.box` con label de lenguaje
- 🚀 **Cero dependencias nuevas** — reusa `color`, `gradient`, `ascii`, `components`, `hyperlink`
- 🧪 **+54 tests** para parser + renderer

```js
import { markdown } from 'ansimax';

console.log(markdown.render(`
# Bienvenido

Esto es **bold** con \`code\` y [un link](https://example.com).

- Feature uno
- Feature dos

\`\`\`js
const x = 42;
\`\`\`
`));
```

La Fase 4 está completa. Refinamientos posteriores en v1.4.x: listas anidadas + task lists (v1.4.3–v1.4.4) ✅, syntax highlighting (v1.4.5) ✅, autolinks (v1.4.6) ✅. Pendiente: CommonMark estricto (reference links, footnotes).

### v1.3.7 — Consolidación interna + helpers clamp

Release de mantenimiento enfocado en limpieza de código. Cero cambios de comportamiento:

- ➕ **`clampPercent(value)`** — clamp + coerce a rango 0–100 (NaN/no-numérico → 0)
- ➕ **`clampInt(value, min, max, fallback?)`** — clamp de enteros con fallback seguro
- 🧹 Removidas 5 copias duplicadas de `isFiniteNumber` entre módulos (ahora importadas desde `utils/helpers`)
- 🧹 Removidas 2 copias duplicadas de `clampPercent` (components + loaders)
- 🧹 Removida 1 copia duplicada de `clampInt` en images
- 🧪 **+13 tests** para los helpers consolidados

```js
import { clampPercent, clampInt } from 'ansimax';

clampPercent(150)              // → 100  (clamped)
clampPercent(NaN)              // → 0    (fallback seguro)
clampInt(50.7, 0, 100)         // → 50   (floored + clamped)
clampInt(NaN, 0, 100, 25)      // → 25   (fallback con inválidos)
```

Drop-in replacement para `1.3.6`.

### v1.3.6 — Mejoras de branch coverage

Release de mantenimiento. Cero cambios de comportamiento:

- 🧪 **+19 tests** cubriendo branches defensivos en panels, frames, loaders
- 🧹 Mejorados comentarios `istanbul ignore` para branches genuinamente inalcanzables
- ✅ Drop-in replacement para `1.3.5` — mismo `dist/` output

### v1.3.5 — Color science matemático + limpieza

Release patch enfocado en profundidad matemática y limpieza de código. Cero breaking changes:

- 🎨 **Espacio de color Oklab** — `rgbToOklab` / `oklabToRgb`. Gradientes perceptualmente uniformes
- 🌈 **Espacio de color HSL** — `rgbToHsl` / `hslToRgb`. Rotación de matiz, manipulación de color
- 🎯 **`lerpColor` / `gradientColor` / `gradientStops`** ahora aceptan `space: 'rgb' | 'hsl' | 'oklab'` (default `'rgb'`, retro-compatible)
- 🥄 **`mixColors(a, b, t, space)`** — alias semántico, acepta hex strings o RGB
- 📐 **`quantizeColor(color, levels)`** — reducción de paleta (efecto posterize)
- ⚡ **Librería `easings`** — set completo de Robert Penner (quad/cubic/quart/quint/sine/expo/circ/back/elastic/bounce en in/out/inOut)
- 🧮 **`isFiniteNumber` + `safeInt` + `clampByte`** — helpers numéricos exportados (consolida 25+ patrones defensivos duplicados)
- 🧪 **+82 tests** incluyendo validación de correctitud matemática

```js
import { lerpColor, easings, animate, mixColors } from 'ansimax';

// Midpoint de gradiente perceptualmente uniforme
mixColors('#ff0000', '#0000ff', 0.5, 'oklab');
// → { r: 140, g: 83, b: 162 } — magenta vibrante
// (vs RGB naive: { r: 128, g: 0, b: 128 } — púrpura turbio)

// Contador con animación bouncing
await animate.countUp(0, 1000, {
  duration: 2000,
  easing: easings.easeOutBounce,
});
```

Drop-in replacement para `1.3.4`.

### v1.3.4 — Features para animations, configure, utils

Release patch con features opt-in en varios módulos. Cero breaking changes:

- 🎬 **`animate.shake(text, opts)`** — efecto tremor horizontal para errores
- 🔢 **`animate.countUp(from, to, opts)`** — contadores numéricos animados con format/easing
- ⚙️ **`setConfigValue(key, value)`** — atajo single-key + alias `subscribeConfig`
- 🔗 **`hyperlink(url, label)`** — links clickables vía OSC 8 (VS Code, iTerm2, WezTerm, Kitty...)
- 🧹 **`clearLine()`** — helper conveniente para render loops
- 🎨 **`gradientStops(start, end, count)`** — N stops procedurales entre dos colores
- 🛡️ **`escapeForRegex(str)`** — escapa input de usuario para regex literals
- 📏 **`measureBlock(block)`** — dimensiones ANSI-aware de texto multi-línea
- 📐 **`node-globals.d.ts`** — añadidos tipos `AsyncIterator`/`AsyncIterable`/`AsyncGenerator`
- 🧪 **+45 tests** entre animations, configure, utils

```js
import { animate, hyperlink } from 'ansimax';

await animate.countUp(0, 1000, {
  duration: 1500,
  format: (n) => `$${n.toLocaleString()}`,
});

console.log(`Ver ${hyperlink('https://npmjs.com/ansimax', 'la página de npm')}`);
```

Drop-in replacement para `1.3.3`.

### v1.3.3 — Features para panels, json, ascii

Release patch con nuevas features opt-in. Cero breaking changes:

- 📐 **`panels.grid(blocks, opts)`** — layout de grid en N columnas con auto-flow, gaps, alineación, y opción de ancho uniforme de celda
- 🎯 **`panels.frame` + `ascii.box` + `ascii.divider`** todos reciben opción `titleAlign` (o `align`): `'left'`, `'center'` (default), `'right'`
- 🏷️ **`ascii.box` nueva opción `title`** — muestra un label en el borde superior (expande el box si el title es más ancho que el contenido)
- 📅 **`json.pretty` soporta Map / Set / Date nativamente** — `Date(...)`, `Map(N) [...]`, `Set(N) [...]` en modo display
- 📤 **`json.pretty` nueva opción `mode: 'json'`** — produce JSON estricto y parseable (sin colores, descarta undefined/functions/symbols, lanza en circulares)
- 🧪 **+38 tests** entre panels + json + ascii

```js
import { panels, json, ascii } from 'ansimax';

const cards = ['Usuarios: 1.2k', 'Ingresos: $4.5k', 'Errores: 3', 'Uptime: 99.9%']
  .map((c) => ascii.box(c, { padding: 1 }));
const data = { users: 1200, revenue: 4500 };

// Grid de 2×2 con metric cards
console.log(panels.grid(cards, { columns: 2, gapX: 2 }));

// Title en el borde del box
console.log(ascii.box('content', { title: 'Section', titleAlign: 'left' }));

// Output JSON estricto (parseable)
const out = json.pretty(data, { mode: 'json' });
JSON.parse(out);   // ✓ funciona
```

Drop-in replacement para `1.3.2`.

### v1.3.2 — Pulido de documentación para frames + images

Release patch con cobertura JSDoc + IntelliSense significativamente mejorada:

- 📝 **Módulo `frames`** — `play`, `generate`, `live`, `morph`, `presets` ahora tienen JSDoc completo con 17 ejemplos ejecutables
- 📝 **Módulo `images`** — `renderPixelArt`, `gradientRect`, `createCanvas`, `SPRITES` ahora tienen 18 ejemplos ejecutables
- 🎯 **Total**: +35 nuevos bloques `@example` visibles en tu editor

```js
// Pasando el cursor sobre frames.play() en VS Code ahora muestra patrones de uso:
import { frames, color } from 'ansimax';

const myFrames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧'];
const ctrl = new AbortController();
setTimeout(() => ctrl.abort(), 2000);   // para a los 2s

await frames.play(myFrames, {
  interval: 80,
  loop: true,
  signal: ctrl.signal,
  onFrame: (f, i) => color.cyan(`[${i}] ${f}`),
}).promise;
```

Release puramente de documentación — cero cambios en código, API o tests.
Drop-in replacement para `1.3.1`.

### v1.3.1 — Pulido de panels + json

Release patch que mejora los módulos de v1.3.0 con quality-of-life:

- 🎯 **`panels.center(block, opts)`** — centra un block horizontalmente (y opcionalmente verticalmente) en un ancho conocido
- 🖼️ **`panels.frame(block, opts)`** — alternativa más ligera a `ascii.box`: solo top/bottom con title + padding opcionales
- 📋 **`json.pretty` opción `sortKeys`** — orden alfabético de keys para diffs deterministas
- 📐 **`json.pretty` opción `inlineArrayMaxLength`** — arrays cortos de primitivos ahora se renderizan como `[1, 2, 3]` en una línea (threshold default: 60 chars)
- 🧪 **+26 tests** entre panels + json

```js
import { panels, json, ascii } from 'ansimax';

// Centrar un box dentro de la terminal
console.log(panels.center(ascii.box('Hello'), { width: 80 }));

// Frame decorativo más ligero
console.log(panels.frame('Body', { title: 'Header', padding: 1 }));

// Sorted, con inline arrays
console.log(json.pretty({ zebra: [1, 2, 3], apple: 'A' }, { sortKeys: true }));
// {
//   "apple": "A",
//   "zebra": [1, 2, 3]
// }
```

Drop-in replacement para `1.3.0`.

### v1.3.0 — Avance Fase 4: Panels + JSON pretty-print

Release minor que añade dos nuevos módulos top-level — split layouts y pretty-print de JSON:

- 🪟 **Módulo `panels`** — `vsplit` (columnas) + `hsplit` (filas) con consciencia ANSI, alineación (`start`/`center`/`end`), gap, modo ancho fijo, anidamiento
- 🎨 **Módulo `json`** — pretty-printer coloreado con límite de profundidad, límite de items, truncamiento de strings, detección de referencias circulares
- 🛣️ **Fase 4 del roadmap**: 8/15 → **10/15** completo

```js
import { panels, json, ascii } from 'ansimax';

// Columnas lado a lado
console.log(panels.vsplit([
  ascii.box('Sidebar', { width: 20 }),
  ascii.box('Main',    { width: 40 }),
], { gap: 2 }));

// Pretty-print JSON
console.log(json.pretty({ name: 'app', tests: 2000 }, { maxDepth: 3 }));
```

Drop-in replacement para `1.2.8`. Dos módulos nuevos, cero breaking changes.

### v1.2.8 — Pulido de documentación

Release patch con cobertura JSDoc + IntelliSense masivamente mejorada:

- 📝 **Módulo `components`** — `table`, `badge`, `status`, `timeline` ahora tienen JSDoc completo con ejemplos ejecutables
- 📝 **Módulo `loaders`** — `loader.spin` y `loader.tasks` ahora muestran patrones de uso en IntelliSense
- 📝 **Módulo `themes`** — JSDoc completo con ejemplos de cambio, registro y suscripción
- 📝 **Módulo `animations`** — `animate.typewriter` y `animate.fadeIn` muestran cómo usar abort signals, reduced-motion, colores custom
- 📝 **`ascii.box`** — 4 ejemplos (básico, multilínea, ancho fijo, con color)
- 📖 **Sección Códigos de error** en README — los 8 códigos `ANSIMAX_*` documentados

Total: ~30 nuevos bloques `@example` visibles en tu editor. Cero cambios en código —
tus programas existentes corren idéntico.

Drop-in replacement para `1.2.7`.

### v1.2.7 — Correcciones + robustez

Release patch enfocado en manejo de edge cases y mejor DX:

- 🐛 **`fromImage` rechaza dimensiones inválidas explícitamente** — `width: 0`, `NaN`, `Infinity` ahora retornan `''` en vez de clampear silenciosamente
- 🐛 **`figletText('')` retorna `''`** — antes retornaba filas vacías
- 🛡️ **Grids no-rectangulares manejados con gracia** — filas de distinto largo ya no crashean `fromImage`
- 🎯 **Códigos de error añadidos en todo el módulo ASCII** — `ANSIMAX_INVALID_FIGLET_HEADER`, `ANSIMAX_INVALID_FONT_NAME`, etc. para `catch` programático
- 📝 **Mejores mensajes de error** — `parseFiglet` ahora incluye snippet del input problemático

```js
try {
  ascii.registerFont('big', myFont);  // 'big' está reservado
} catch (e) {
  if (e.code === 'ANSIMAX_RESERVED_FONT_NAME') {
    ascii.registerFont('big', myFont, { force: true });  // override
  }
}
```

Drop-in replacement para `1.2.6`.

### v1.2.6 — Mejoras del módulo ASCII

Release patch con mejoras al motor ASCII:

- 🎨 **4 ramps built-in nuevos** — `binary`, `dots`, `shades`, `ascii64`
- 🖼️ **Opción `bgColor`** en `fromImage` — colores van al background (excelente con `ramp: 'binary'` para efecto foto)
- 🔆 **`brightness` y `contrast`** pre-ajuste en `fromImage` — afina el rango tonal sin re-procesar
- 📏 **Opción `kerning`** en `figletText` — controla el espacio entre glyphs
- 📄 **`figletText` multi-línea** — input con `\n` renderiza múltiples bloques FIGfont con `lineSpacing` opcional

```js
import { ascii, ASCII_RAMPS } from 'ansimax';

const pixels = Array.from({ length: 40 }, (_, y) =>
  Array.from({ length: 80 }, (_, x) => ({ r: x * 3, g: y * 6, b: 160 })));

// Renderizado tipo-foto con bloques coloreados en background
console.log(ascii.fromImage(pixels, {
  width: 80,
  bgColor: true,
  ramp: 'binary',
  brightness: 0.1,
  contrast: 0.2,
}));

console.log(Object.keys(ASCII_RAMPS));   // las rampas disponibles

// Figlet multi-línea con espaciado — `font` sale de ascii.parseFlfFont(...),
// así que este trozo necesita un .flf cargado antes.
```

Drop-in replacement para `1.2.5`.

### v1.2.5 — Fase 3 completa: motor de imagen-a-ASCII

Release minor que cierra el roadmap del motor ASCII con 5 features nuevas:

- 🖼️ **`ascii.fromImage(pixels, opts)`** — Conversor Imagen → ASCII (input: `PixelGrid`)
- 🎨 **Renderizado ASCII en color** — `color: true` preserva los colores fuente
- 📐 **Dithering Floyd-Steinberg** — `dither: 'floyd-steinberg'` para gradientes tonales más suaves
- 👤 **Modo optimizado para rostros** — `faceMode: true` mejora contraste de tonos medios en retratos
- 🔠 **Soporte Figlet (.flf)** — `parseFiglet()` + `ascii.figletText()` para 250+ fuentes de comunidad
- ⚡ **Bonus: detección de bordes Sobel** — `edgeDetect: 'sobel'` para efectos line-art

```js
import { readFileSync } from 'node:fs';
import { ascii, parseFiglet } from 'ansimax';

// Construye un PixelGrid pequeño a mano (usa sharp/jimp/etc para imágenes
// reales — ver sección Imagen → ASCII arriba)
const pixels = [
  [{ r: 255, g: 0, b: 0 }, { r: 0, g: 255, b: 0 }],
  [{ r: 0, g: 0, b: 255 }, { r: 255, g: 255, b: 0 }],
];

// Imagen a ASCII (input desde sharp/jimp/etc, sin dependencia de decoder)
console.log(ascii.fromImage(pixels, {
  width: 80,
  color: true,
  dither: 'floyd-steinberg',
  ramp: 'detailed',
}));

// Renderizado Figlet
const font = parseFiglet(readFileSync('./standard.flf', 'utf8'));
console.log(ascii.figletText('¡Hola!', font));
```

Drop-in replacement para `1.2.4`.

### v1.2.4 — Utilidades de gradiente + inspectabilidad

Release patch añadiendo metadata de inspección y un helper `reverseGradient()`:

- 🔍 **`ReusableGradient` expone `.stops`, `.resolvedStops`, `.defaultOptions`** — todos congelados, todos de solo lectura
- 🔄 **Helper `reverseGradient()`** — invierte el orden de stops de un gradiente (funciona con arrays o `ReusableGradient`)
- 🎯 **`presets` exportado con su nombre canónico** — junto al alias existente `colorPresets`

```js
import { createGradient, reverseGradient } from 'ansimax';

const fire = createGradient(['#ff5555', '#ffb86c', '#f1fa8c']);
const ice  = reverseGradient(fire);

console.log(fire.stops);  // ['#ff5555', '#ffb86c', '#f1fa8c']  — read-only
console.log(fire('cálido'));
console.log(ice('frío'));
```

Drop-in replacement para `1.2.3`.

### v1.2.3 — Factory de gradientes + performance

Release patch añadiendo una API orientada a performance:

- ⚡ **Factory `createGradient()`** — pre-resuelve los stops de hex una vez para reuso, ~40-60% más rápido en loops de animación y colorizado en bulk
- 📖 Más JSDoc con ejemplos ejecutables
- 🎯 Coincide con la firma `ColorFn` — funciona como `colorFn` en `ascii.banner`, themes, etc.

```js
import { createGradient, ascii } from 'ansimax';

const fire = createGradient(['#ff5555', '#ffb86c', '#f1fa8c']);
console.log(fire('¡Colores reusados!'));
console.log(ascii.banner('FIRE', { colorFn: fire }));
```

Drop-in replacement para `1.2.2`.

### v1.2.2 — Pulido de calidad

Release patch enfocado en ergonomía de API y refinamientos de robustez.

- ✨ **`animateGradient` ahora es thenable** — `await animateGradient(...)` directo sin `.done`
- 🎯 **Códigos de error estables** — los errores de tema llevan propiedad `.code` (`ANSIMAX_UNKNOWN_THEME`, etc.) para `catch` programático
- 🛡️ **Seguridad en sandboxes** — `animateGradient` ya no crashea cuando `process.stdout` no está disponible (workers, edge runtimes)
- 📖 **Mejor JSDoc** — `gradient()` ahora muestra IntelliSense completo con ejemplos
- 🐛 **Fix de README** — snippet de Easing Curves ahora es ejecutable copy-paste

Drop-in replacement para `1.2.0`.

### v1.2.0 — Fase 2 completa: gradientes animados, easing y cónicos

Release minor que cierra el roadmap del motor de gradientes con tres features potentes:

- 🌊 **`animateGradient()`** — flujo de color en el tiempo con ciclo de vida apropiado (Promise, signal, fps, direction)
- 📐 **Curvas de interpolación** — `linear` / `ease-in` / `ease-out` / `ease-in-out` / `cubic-bezier` / funciones personalizadas
- ⭕ **Gradientes cónicos** — `gradientRect({ style: 'conic', startAngle })` para barridos radiales

```js
import { animateGradient } from 'ansimax';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ctrl = animateGradient('Cargando...', ['#ff79c6', '#bd93f9', '#8be9fd']);
await sleep(3000);
ctrl.stop();
```

Totalmente retrocompatible — todo programa 1.1.x corre idénticamente.

### v1.1.2 — Madurez y robustez

Release patch enfocado en refinamientos de calidad — sin cambios en la API.

- 🛡️ **Bump defensivo de `process.setMaxListeners`** — previene `MaxListenersExceededWarning` en setups con HMR / nodemon / ts-node-dev donde los módulos de ansimax re-registran handlers de restauración de cursor
- 🧪 **`TypeError` uniforme para validación de themes** — `themes.register()` ahora arroja consistentemente `TypeError` para errores estructurales / de tipo (antes era mezcla de `Error` y `TypeError`)
- 🎯 **`themes.use()` arroja `RangeError`** para nombres de tema desconocidos (antes `Error`) — mejor match semántico con "valor fuera del set permitido"
- 📝 **Re-exports más limpios en el barrel** — comentario de header ahora documenta aliases legacy y recomienda nombres canónicos

Drop-in replacement para `1.1.1`.

### v1.1.1 — Fixes de bugs + ejemplos limpios

Release patch que arregla dos bugs encontrados en testing real de v1.1.0, más una carpeta de ejemplos refrescada.

- 🐛 **Fix de crash en `box()`** con `padding: { x, y }` — ahora cae graciosamente al default para padding no-numérico (también maneja NaN, Infinity, strings)
- 🐛 **Fix de leak de cursor en `components.menu()`** al salir abruptamente (Ctrl+C, SIGTERM) — handlers de cleanup de emergencia ahora restauran el cursor incluso cuando el proceso se mata mid-menu
- 📚 **Nuevos ejemplos** — 10 ejemplos en TypeScript + 2 variantes en JS puro (`all-in-one.mjs` para ESM, `all-in-one.cjs` para CommonJS)
- 📖 **READMEs actualizados** — GIFs de preview en el header, GIF de showcase completo en el footer

Sin cambios en la API — drop-in replacement para `1.1.0`.

### v1.1.0 — Hardening exhaustivo + nuevas features

Una pasada masiva de robustez sobre todo módulo, más un nuevo módulo `trees`. **100% retrocompatible** — toda API existente funciona idéntica.

**Highlights:**

- 🌳 **Nuevo módulo `trees`** — API builder + API data-plana, 4 estilos, detección de ciclos, algoritmos (`walk`, `find`, `count`, `map`, `filter`)
- ⚙️ **Mejoras de `configure.ts`** — `onConfigKeyChange`, `pauseListeners` / `resumeListeners`, `withConfig()`, modo strict
- 🎨 **Themes** — aislamiento por instancia (multi-tenant safe), `tryUse`, listeners `onChange`, `unregister`, helpers `bg*`, accesor dinámico `style(name)`
- 🌈 **Colors** — `registerPreset` / `listPresets`, caché LRU acotada, RGB safe ante NaN/Infinity, UX de gradient single-stop
- 🖼️ **Images** — `Pixel` / `PixelGrid` exportados, deep-clone en `canvas.pixels`, coords defensivas, caché ANSI LRU acotada
- 🔠 **ASCII** — `hasFont`, `measure`, `stream` con AbortSignal, grapheme-aware
- 🎞️ **Frames** — cursor con conteo de refs, restauración crash-safe, `repeat: 0` = infinito, fps cap a 60, corrección de drift
- 🧱 **Components** — `menu([])` retorna `MENU_CANCELLED` (no throw), inputs numéricos defensivos en todas partes
- 🛠️ **Utils** — `setTitle`, `link` (hyperlinks OSC 8), `bell`, `safeJson` (BigInt + circular), `once`, `escapeRegex`, `padBoth`, `nextTick`, `memoize` con keyFn personalizado, `debounce` con `maxWait`, `onResize` con throttle
- 🧪 **Tests** — 4.023 tests en 44 suites, todos verdes, 100% de cobertura

Ver [CHANGELOG.md](../CHANGELOG.md) para el historial completo de versiones con desglose por módulo.

### v1.0.0 — Release inicial

- Módulos core: `color`, `animate`, `ascii`, `loader`, `frames`, `components`, `themes`, `images`, `configure`
- Tipos TypeScript exportados, build dual ESM + CJS
- Renderizado de color adaptativo (detección NO_COLOR / FORCE_COLOR / TTY)
- Soporte de `AbortSignal` en todas las APIs bloqueantes
- 750+ tests, 85%+ cobertura

---

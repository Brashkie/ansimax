# Ansimax — Galería

Cada característica, con su captura y un ejemplo ejecutable. Cada bloque de código de acá se ejecuta antes de cada release.

[← Volver al README](../README.es.md)

---


### Colores y Gradientes

<img src="../media/colors.png" alt="Colores y gradientes" />

```js
import { color, gradient, rainbow } from 'ansimax';

// Colores básicos
console.log(color.red('rojo'), color.green('verde'), color.blue('azul'));

// Modificadores de estilo
console.log(color.bold('negrita'), color.italic('itálica'), color.underline('subrayado'));

// Gradiente multi-stop
console.log(gradient('fuego a océano', ['#ff6b6b', '#feca57', '#48dbfb']));

// Preset rainbow integrado
console.log(rainbow('preset rainbow integrado'));
```

### Gradientes animados (v1.2.0)

<img src="../media/animated-gradients.gif" alt="Vista previa de gradientes animados" />

```js
import { animateGradient, sleep } from 'ansimax';

// Animación de flujo de color — corre hasta llamar stop()
const ctrl = animateGradient('Cargando...', ['#ff79c6', '#bd93f9', '#8be9fd'], {
  duration: 2000,    // ms por ciclo
  fps: 30,
  direction: 'forward',  // o 'reverse'
});

await sleep(3000);
ctrl.stop();

// v1.2.2: await directo (no se necesita .done)
await animateGradient('¡Listo!', ['#50fa7b', '#bd93f9'], {
  infinite: false, cycles: 2, duration: 800,
});
```

### Curvas de interpolación (v1.2.0)

<img src="../media/easing_curves.png" alt="Vista previa de curvas de easing" />

```js
import { gradient } from 'ansimax';

const stops = ['#ff79c6', '#bd93f9', '#8be9fd'];

// Cinco easings built-in + soporte para funciones personalizadas
console.log(gradient('hola mundo', stops, { easing: 'linear' }));
console.log(gradient('hola mundo', stops, { easing: 'ease-in' }));
console.log(gradient('hola mundo', stops, { easing: 'ease-out' }));
console.log(gradient('hola mundo', stops, { easing: 'ease-in-out' }));
console.log(gradient('hola mundo', stops, { easing: 'cubic-bezier' }));

// O tu propia función de easing (t → t suavizado, ambos en [0,1])
console.log(gradient('hola mundo', stops, { easing: (t) => t * t * t }));
```

### Gradientes cónicos (v1.2.0)

<img src="../media/conic_gradients.png" alt="Vista previa de gradientes cónicos" />

```js
import { gradientRect } from 'ansimax';

// Barrido radial alrededor del centro — rueda arcoíris
console.log(gradientRect({
  width: 30, height: 15,
  colors: ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ff0000'],
  style: 'conic',
  startAngle: 0,   // ángulo de rotación en grados
  dither: 'bayer',
}));
```

### Gradientes reusables (v1.2.3)

<img src="../media/reusable-gradients.gif" alt="Vista previa de gradientes reusables" />

```js
import { createGradient, reverseGradient, ascii } from 'ansimax';

// Pre-resuelve los stops de hex una vez — significativamente más rápido para uso repetido
const fire = createGradient(['#ff5555', '#ffb86c', '#f1fa8c']);

console.log(fire('Primera línea'));
console.log(fire('Segunda línea'));
console.log(fire('Tercera línea'));

// Úsalo como colorFn para banners — misma firma de ColorFn
console.log(ascii.banner('FIRE', { colorFn: fire }));

// v1.2.4: inspecciona metadata
console.log('Stops:', fire.stops);             // → ['#ff5555', '#ffb86c', '#f1fa8c']
console.log('Resolved:', fire.resolvedStops);  // → [{r:255,g:85,b:85}, ...]

// v1.2.4: invierte un gradiente (preserva las opciones por defecto)
const ice = reverseGradient(fire);
console.log(ice('Lado frío'));

// Las opciones por-llamada aún funcionan — perfecto para animación
for (let p = 0; p < 1; p += 0.05) {
  process.stdout.write('\r' + fire('fluyendo', { phase: p }));
  await new Promise((r) => setTimeout(r, 50));
}
```

### ASCII Art

<img src="../media/ascii_art.png" alt="ASCII art" />

```js
import { ascii, gradient } from 'ansimax';

console.log(ascii.banner('HOLA', {
  font: 'big',
  align: 'center',
  colorFn: (t) => gradient(t, ['#ff79c6', '#bd93f9']),
}));

console.log(ascii.box('¡Caja arcoiris!', { padding: 1, borderStyle: 'rounded' }));
```

### Imagen → ASCII (v1.2.5)

<div align="center">
  <img src="../media/image-ascii-original.png" alt="Foto original" width="40%" />
</div>

<table>
  <tr>
    <td align="center">
      <img src="../media/image-ascii-1.png" alt="Modo monocromo" /><br/>
      <sub><b>1. Monocromo</b></sub>
    </td>
    <td align="center">
      <img src="../media/image-ascii-2.png" alt="Color + dithering Floyd-Steinberg" /><br/>
      <sub><b>2. Color + Floyd-Steinberg</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="../media/image-ascii-3.png" alt="Detección de bordes (Sobel)" /><br/>
      <sub><b>3. Detección de bordes (Sobel)</b></sub>
    </td>
    <td align="center">
      <img src="../media/image-ascii-4.png" alt="Modo rostro para retratos" /><br/>
      <sub><b>4. Modo rostro (retratos)</b></sub>
    </td>
  </tr>
</table>

```js
import { ascii } from 'ansimax';
import sharp from 'sharp';

// Obtén píxeles RGB raw de cualquier librería de imágenes — ejemplo con `sharp`.
// Puedes usar jimp, pngjs, canvas, o cualquier decoder. Ansimax sigue sin deps.
const { data, info } = await sharp('./foto.png')
  .raw()
  .toBuffer({ resolveWithObject: true });

// Convierte el buffer RGB raw → PixelGrid (un array 2D de objetos { r, g, b })
const pixels = [];
for (let y = 0; y < info.height; y++) {
  const row = [];
  for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * info.channels;
    row.push({ r: data[i], g: data[i + 1], b: data[i + 2] });
  }
  pixels.push(row);
}

// Ahora usa ansimax — varias formas:

// 1. Monocromo
console.log(ascii.fromImage(pixels, { width: 80 }));

// 2. Color + dithering Floyd-Steinberg + ramp detallado
console.log(ascii.fromImage(pixels, {
  width: 100,
  color: true,
  dither: 'floyd-steinberg',
  ramp: 'detailed',
}));

// 3. Modo detección de bordes (line art)
console.log(ascii.fromImage(pixels, {
  width: 80,
  edgeDetect: 'sobel',
  edgeThreshold: 50,
  ramp: 'blocks',
}));

// 4. Modo rostro para retratos (mejora contraste de tonos medios)
console.log(ascii.fromImage(pixels, {
  width: 60,
  ramp: 'detailed',
  faceMode: true,
}));
```

### Fuentes Figlet (v1.2.5)

```js
import { readFileSync } from 'node:fs';
import { parseFiglet, ascii, gradient } from 'ansimax';

// Descarga fuentes desde http://www.figlet.org/fontdb.cgi
const font = parseFiglet(readFileSync('./standard.flf', 'utf8'));

console.log(ascii.figletText('¡Hola!', font));

// Con color
console.log(ascii.figletText('STYLE', font, {
  colorFn: (t) => gradient(t, ['#ff79c6', '#bd93f9', '#8be9fd']),
}));
```

### Árboles

<img src="../media/trees.png" alt="Árboles" />

```js
import { tree, color } from 'ansimax';

const proyecto = tree({ label: 'mi-app', icon: '📦', color: color.bold });
const src = proyecto.add({ label: 'src', icon: '📁' });
src.addLeaf({ label: 'index.ts', icon: '📄' });
src.addLeaf({ label: 'app.ts',   icon: '📄' });

console.log(proyecto.render({
  style: 'rounded',
  palette: [color.cyan, color.green, color.magenta],
  guideColor: color.dim,
}));
```

### Pixel Art y Canvas

<img src="../media/pixel_art.png" alt="Pixel art" />

```js
import { images, createCanvas, gradientRect, SPRITES } from 'ansimax';

// Sprite integrado
console.log(images.sprite('heart'));

// Gradiente suave con dither Bayer
console.log(gradientRect({
  width: 50, height: 4,
  colors: ['#ff6b6b', '#feca57', '#48dbfb'],
  dither: 'bayer',
}));

// Canvas personalizado
const c = createCanvas(40, 10);
c.fill({ r: 18, g: 18, b: 38 });
c.drawCircle(20, 5, 4, { r: 255, g: 200, b: 0 }, true);
const starSprite = SPRITES.star;
if (starSprite) c.drawSprite(2, 2, starSprite.pixels);
c.print();
```

### Componentes

<img src="../media/components.png" alt="Componentes" />

```js
import { components, color } from 'ansimax';

console.log(components.table([
  ['Módulo',     'Estado',                'Cobertura'],
  ['colors',     color.green('● listo'),  '100%'],
  ['animations', color.green('● listo'),  '100%'],
  ['loaders',    color.green('● listo'),  '100%'],
], { borderStyle: 'rounded' }));

console.log(components.badge('VERSION', 'v1.7.0'));
console.log(components.badge('BUILD',   'passing'));
```

### Timeline

<img src="../media/timeline.png" alt="Timeline" />

```js
import { components } from 'ansimax';

console.log(components.timeline([
  { label: 'Init del proyecto', done: true,  time: '10:00' },
  { label: 'Pipeline de build', done: true,  time: '10:15' },
  { label: 'Correr tests',      done: false, time: '10:32' },
  { label: 'Deploy a npm',      done: false },
]));
```

### Loaders y Progreso

<img src="../media/loaders.png" alt="Vista previa de loaders y barras de progreso" />

```js
import { loader, sleep } from 'ansimax';

// Spinner con éxito/fallo
const stop = loader.spin('Cargando...', { color: '#bd93f9' });
await sleep(1500);
stop('¡Listo!', true);   // ✓ ícono verde

// Barra de progreso animada
await loader.progressAnimate(100, 'Descargando', {
  color: '#50fa7b', delay: 25,
});

// Tareas jerárquicas con ejecución paralela
await loader.tasks([
  {
    text: 'Build',
    fn: async () => await sleep(500),
    subtasks: [
      { text: 'TypeScript', fn: async () => await sleep(800) },
      { text: 'Bundle',     fn: async () => await sleep(600) },
    ],
  },
  { text: 'Test', fn: async () => await sleep(700) },
], { parallel: true });
```

### Animaciones

<img src="../media/animations-1.gif" alt="Vista previa de animaciones" />

```js
import { animate, gradient, sleep } from 'ansimax';

await animate.typewriter('Bienvenido al wizard de deployment...', {
  speed: 30,
  colorFn: (t) => gradient(t, ['#bd93f9', '#ff79c6']),
});

await animate.fadeIn('Carga completa', { duration: 600 });

// Carrera de pasos contra timeout — nunca se cuelga
await animate.parallel([
  async () => await sleep(500),   // simulación de chequeo de red
  async () => await sleep(700),   // simulación de chequeo de base de datos
  async () => await sleep(400),   // simulación de chequeo de auth
], { timeout: 5000 });
```

### Temas

<img src="../media/themes.png" alt="Temas" />

```js
import { themes, createTheme } from 'ansimax';

// Temas built-in
themes.use('dracula');
console.log(themes.primary('hola'));

// Escuchar cambios
const off = themes.onChange((nuevo, anterior) => {
  console.log(`Tema: ${anterior.name} → ${nuevo.name}`);
});

// Multi-tenant: cada instancia totalmente aislada
const tenantA = createTheme('nord');
const tenantB = createTheme('matrix');

// Definir un tema personalizado y registrarlo SÓLO en tenantA
tenantA.register('custom', {
  name: 'Custom',
  primary:   '#ff5e5e',
  secondary: '#5e5eff',
  accent:    '#5eff5e',
  success:   '#10b981',
  warning:   '#fbbf24',
  error:     '#ef4444',
  info:      '#06b6d4',
  muted:     '#6b7280',
  bg:        '#1e293b',
  surface:   '#334155',
  text:      '#f1f5f9',
  gradient:  ['#ff5e5e', '#5eff5e', '#5e5eff'],
});

console.log('tenantA incluye custom?', tenantA.list().includes('custom'));
console.log('tenantB incluye custom?', tenantB.list().includes('custom'));
//                                     ↑ false — aislamiento total
```

### Panels — Layouts divididos (v1.3.0)

<img src="../media/panels.png" alt="Vista previa de panels y layouts divididos" />

```js
import { panels, ascii } from 'ansimax';

// Columnas lado a lado
const left  = ascii.box('Sidebar',  { borderStyle: 'rounded' });
const right = ascii.box('Vista principal', { borderStyle: 'rounded' });

console.log(panels.vsplit([left, right], { gap: 2, align: 'center' }));

// Apilado vertical
console.log(panels.hsplit([
  '── Aplicación ──',
  ascii.box('Contenido'),
  '── Pie ──',
], { gap: 1, align: 'center' }));

// Anidado — sidebar + main dentro de un shell de aplicación
console.log(panels.hsplit([
  '── Mi App ──',
  panels.vsplit([
    ascii.box('Sidebar', { width: 20 }),
    ascii.box('Main',    { width: 40 }),
  ], { gap: 2 }),
  '── Fin ──',
]));
```

### JSON Pretty-print (v1.3.0)

<img src="../media/json_pretty.png" alt="Vista previa de JSON pretty-print" />

```js
import { json } from 'ansimax';

// Pretty-print coloreado y consciente de profundidad
console.log(json.pretty({
  name: 'ansimax',
  version: '1.3.0',
  features: ['colors', 'gradients', 'panels'],
  stats: { tests: 2000, coverage: 0.98 },
  active: true,
}));

// Límite de profundidad — colapsa objetos profundos a {...}
const deeplyNested = { a: { b: { c: { d: { e: 'muy profundo' } } } } };
console.log(json.pretty(deeplyNested, { maxDepth: 2 }));

// Límite de items — arrays grandes muestran "... (N more)"
const largeArray = Array.from({ length: 50 }, (_, i) => `item_${i}`);
console.log(json.pretty(largeArray, { maxItems: 5 }));

// Referencias circulares manejadas con gracia
const obj = { name: 'foo' };
obj.self = obj;
console.log(json.pretty(obj));   // → "self": [Circular]
```

### Tipos de chart (v1.10.0 — Fase 10 completa)

```js
import {
  barChart, areaChart, heatmap, pieChart, scatterPlot,
  boxPlot, candlestick, createStreamChart, composePlots,
} from 'ansimax';

// Barras agrupadas o apiladas, verticales u horizontales. Las series apiladas
// se sombrean (█▓▒░) cuando no hay colorFn, así se distinguen sin color.
console.log(barChart([
  { name: 'pass', values: [42, 38, 55] },
  { name: 'fail', values: [3, 9, 2] },
], { mode: 'stacked', height: 10, labels: ['v1', 'v2', 'v3'] }));

// Área — octavos de bloque para precisión sub-celda, colorFn recibe la fracción
const onda = Array.from({ length: 120 }, (_, i) => Math.sin(i / 9) * 40 + 50);
console.log(areaChart(onda, { width: 60, height: 10 }));

// Heatmap — cualquier grid 2D, admite filas desiguales y huecos
console.log(heatmap([[0, 3, 9], [5, 5, 1], [2, 8, 4]], { cellWidth: 3 }));

// Pie / donut — divide la distancia horizontal por el aspecto de celda,
// así el círculo se ve redondo en una terminal
console.log(pieChart([
  { label: 'cache', value: 61 },
  { label: 'disco', value: 27 },
  { label: 'red',   value: 12 },
], { radius: 9, donut: true }));

// Scatter — canvas braille, una celda sostiene hasta 8 puntos
console.log(scatterPlot(
  Array.from({ length: 400 }, (_, i) => [i, Math.random() * i]),
  { width: 60, height: 14 },
));

// Box plot y candlestick
console.log(boxPlot([12, 15, 19, 22, 24, 31, 48], { label: 'p95', width: 44 }));
console.log(candlestick([
  { open: 11, high: 14, low: 10, close: 13 },
  { open: 13, high: 13, low: 9,  close: 10 },
], { height: 10 }));

// Ventana móvil para un feed en vivo — push y volver a renderizar
const stream = createStreamChart({ width: 60, height: 8 });
stream.push(42).push(51);
console.log(stream.render());

// Dashboard — paneles alineados a un ancho común, descontando los escapes ANSI
console.log(composePlots([
  { title: 'latencia', content: areaChart(onda, { width: 28, height: 6 }) },
  { title: 'errores',  content: barChart([3, 9, 2, 7], { height: 6 }) },
], { columns: 2, gap: 3 }));
```

Todos son funciones puras de datos a string: sin I/O, sin consultar la
terminal, sin dependencias. Toman la escala en una sola pasada (`minMax`), así
que una serie de un millón de muestras se renderiza en vez de desbordar la
pila.

### Códigos de barras, Sixel y códecs de imagen (v1.10.0 — Fase 12 completa)

```js
import {
  encodeCode128, encodeEAN13, renderBarcode, ean13CheckDigit,
  encodeSixel, encodeSixelDetailed, medianCutPalette,
  decodePNG, encodePNG, renderImageAuto,
  encodeKittyImage, encodeITerm2Image,
  deflate, inflate, crc32, adler32,
  detectCapabilities,
} from 'ansimax';

// ── Códigos de barras lineales ──────────────────────────
console.log(renderBarcode('ANSIMAX-1.10', { height: 6 }));
console.log(renderBarcode('978020137962', { format: 'ean13', height: 6 }));

console.log(ean13CheckDigit('978020137962'));   // → 4
console.log(encodeEAN13('978020137962').text);  // → '9780201379624'
console.log(encodeEAN13('978020137962').width); // → 95  (always)
console.log(encodeCode128('1234').values);      // start C, 12, 34, checksum, stop

// ── Codificar y decodificar una imagen ──────────────────
// Un programa real leería un archivo acá; esto arma un grid para que el
// snippet corra solo. `encodePNG` y `decodePNG` son un viaje de ida y vuelta.
const grid = Array.from({ length: 24 }, (_, y) =>
  Array.from({ length: 48 }, (_, x) => ({ r: x * 5, g: y * 10, b: 160 })));

const file = encodePNG(grid);                   // un PNG completo, en bytes
const { pixels, width, height } = decodePNG(file);
console.log(width, height);                     // 48 24

// …y después se renderiza con lo que la terminal acepte. renderImageAuto
// devuelve { output, method, detectedProtocol }, no un string pelado.
console.log(renderImageAuto(pixels, { asciiWidth: 60 }).output);

// ── Sixel, donde la terminal lo soporte ─────────────────
if (detectCapabilities().imageProtocol === 'sixel') {
  process.stdout.write(encodeSixel(pixels, { maxColors: 64 }));
}

// Una sola paleta para todos los frames de una animación, así la terminal no
// redefine 64 registros de color en cada frame:
const animation = [grid, grid.slice().reverse()];
const first = encodeSixelDetailed(animation[0], { maxColors: 64 });
for (const frame of animation.slice(1)) {
  encodeSixel(frame, { palette: first.palette });
}

// ── Protocolos propietarios: opt-in, nunca automáticos ──
const caps = detectCapabilities();
if (caps.imageProtocol === 'kitty') {
  process.stdout.write(encodeKittyImage(pixels, { png: true }));
} else if (caps.imageProtocol === 'iterm2') {
  process.stdout.write(encodeITerm2Image(pixels, { width: 40 }));
}

// ── La capa de compresión, usable por sí sola ───────────
const packed = deflate(new TextEncoder().encode('...'), { level: 9 });
console.log(inflate(packed).length);            // → los bytes de vuelta
console.log(crc32(new TextEncoder().encode('123456789')).toString(16));  // → 'cbf43926'
console.log(adler32(new TextEncoder().encode('abc')));                   // → 38600999

// ── Trabajo de paleta ───────────────────────────────────
const palette = medianCutPalette(pixels, { maxColors: 32 });
console.log(palette.length);                    // 32

// …and escribirlo de vuelta
import { writeFileSync } from 'node:fs';
writeFileSync('out.png', encodePNG(pixels, { level: 9 }));
```

Cada códec está escrito desde cero en vez de depender de algo, y ninguno se
dio por bueno sin compararlo contra una implementación externa:

| Pieza | Cómo se verificó |
| --- | --- |
| Code 128 | los 107 patrones comparados módulo a módulo contra un encoder de referencia; 4.000 payloads aleatorios ida y vuelta por un decoder independiente, con el mismo ancho en módulos |
| EAN-13 | 3.000 códigos byte a byte idénticos a un encoder de referencia, cubriendo las diez filas de paridad del primer dígito |
| DEFLATE | 2.500 entradas aleatorias de nueve formas y los diez niveles, en ambos sentidos, contra `node:zlib` |
| PNG | 15 variantes no entrelazadas de Pillow decodificadas píxel a píxel, más 6 realmente entrelazadas con Adam7 hechas con ImageMagick y contrastadas con pngjs (Pillow ignora `interlace=True`, así que ese camino quedó sin ejercitar hasta traer los archivos de otra parte); nuestros propios archivos releídos exactamente por pngjs, UPNG *y* Pillow |
| JPEG | 124 archivos contra libjpeg: error medio por canal 0.02 en 4:4:4, 0.58 en 4:2:2, 0.73 en 4:2:0 (jpeg-js, como control sobre los mismos archivos: 0.85 / 13.33 / 21.25) |
| Sixel | 400 imágenes aleatorias decodificadas con un decoder externo — cada píxel volvió exactamente como la entrada de paleta que el encoder eligió |
| base64 | idéntico al `Buffer` de Node sobre 3.000 buffers aleatorios |

---

### Prompts y formularios (v1.10.0 — Fase 11 completa)

Cada prompt recibe su I/O por opciones y resuelve una promesa. La librería
**nunca llama a `process.exit()`** — Ctrl+C resuelve `PROMPT_CANCELLED`, así
que quien llama decide qué significa cancelar. Sin TTY cada prompt resuelve su
default en vez de colgarse, así el mismo script corre en CI.

```js
import {
  textPrompt, passwordPrompt, numberPrompt, confirmPrompt, wasCancelled,
} from 'ansimax';

// El autocomplete usa el motor fuzzy de v1.7.2, así que un typo igual acierta:
// escribir `comit` ofrece `commit`, y Tab acepta la sugerencia resaltada.
const cmd = await textPrompt({
  message: 'Command',
  placeholder: 'commit',
  suggestions: ['commit', 'checkout', 'cherry-pick'],
  history: ['commit -a', 'checkout main'],   // se recorre con ↑ / ↓
});
// ? Command comit
// ▶ commit
//                                              → 'commit'

const port = await numberPrompt({ message: 'Port', initial: 8080, min: 1024, max: 65535 });
// ? Port 8080  (1024–65535)        ↑ empuja   → 8081

// `deliberate` quita los atajos y/n, para que una acción destructiva no sea
// una tecla suelta — exige las flechas y Enter.
const go = await confirmPrompt({
  message: 'Deploy to production?',
  initial: false,
  deliberate: true,
});
// ? Deploy to production?     Yes   ▸ No

const token = await passwordPrompt({ message: 'Token', confirm: true });
// ? Token ••••••••••••
//   ████░ strong — add uppercase

if (wasCancelled(cmd)) console.log('cancelado — no se cambió nada');
```

`passwordStrength` es una función pura, así que puede puntuar un campo en
cualquier parte. Usa `log2(pool) · min(largo, distintos · 2)`, y por eso la
repetición no compra entropía que no aporta:

```js
import { passwordStrength } from 'ansimax';

passwordStrength('hunter2');
// { score: 1, label: 'weak', bits: 36, hint: 'longer is the easiest win' }

passwordStrength('aaaaaaaaaaaaaaaa');   // 16 caracteres, uno solo distinto
// { score: 0, label: 'very weak', bits: 9, hint: 'add uppercase' }

passwordStrength('Tr0ub4dor&3');
// { score: 3, label: 'strong', bits: 72, hint: 'longer is the easiest win' }

passwordStrength('correct horse battery staple');
// { score: 4, label: 'very strong', bits: 153, hint: null }
```

El calendario se mueve por días con `←`/`→`, por semanas con `↑`/`↓`, por meses
con PageUp/PageDown y por años con Shift. Toda la aritmética es consciente del
calendario — 31 ene + 1 mes es 28/29 feb, nunca 3 mar — y un día fuera de
`min`/`max` se atenúa y **rechaza** el movimiento en lugar de deslizarse a otro:

```js
import { datePrompt, formatISODate, formatTime } from 'ansimax';

const when = await datePrompt({
  message: 'Release',
  initial: new Date(2026, 11, 1, 9, 0),
  min: new Date(2026, 10, 28),
  weekStart: 1,            // lunes
  time: true,              // Tab cambia al reloj
  minuteStep: 30,
});
// ? Release  2026-12-01 09:00
//   December 2026
//   Mo Tu We Th Fr Sa Su
//       1  2  3  4  5  6
//    7  8  9 10 11 12 13
//   14 15 16 17 18 19 20
//   21 22 23 24 25 26 27
//   28 29 30 31
//   09:00  tab

formatISODate(when);   // '2026-12-03'
formatTime(when);      // '10:00'
```

El listador de directorios del picker es **inyectable**, y ahí está el punto:
lo que se navega no tiene que ser un filesystem. `node:fs` es solo un fallback
perezoso, cargado dentro de un try/catch, así que importar el módulo nunca
exige que exista un filesystem.

```js
import { filePrompt } from 'ansimax';

// Un directorio real, filtrado — los directorios siempre se muestran, así que
// un filtro pensado para archivos nunca oculta el camino por el árbol
const config = await filePrompt({
  message: 'Config',
  cwd: './src',
  filter: (entry) => entry.name.endsWith('.json'),
});

// …o algo que no es un filesystem en absoluto
const entry = await filePrompt({
  message: 'Entry in the archive',
  cwd: '/',
  readDir: (path) => archive.list(path),   // → [{ name, directory, size? }]
});
// ? Entry in the archive  /
// ▶ 📁 assets/
//      manifest.json 412 B
//                                         → '/assets/logo.png'
```

`formPrompt` compone los prompts individuales en vez de redibujarlos, así cada
campo conserva sus propias teclas de edición, su validación y su fallback sin
TTY. Un predicado `when` hace condicional un campo, y un campo que deja de
aplicar descarta su respuesta vieja en lugar de dejarla en el resultado:

```js
import { formPrompt } from 'ansimax';

const answers = await formPrompt([
  { name: 'name',    type: 'text',    message: 'Project name', allowEmpty: false },
  { name: 'private', type: 'confirm', message: 'Private?', initial: false },
  { name: 'org',     type: 'text',    message: 'Organisation',
    when: (a) => a.private === true },
  { name: 'port',    type: 'number',  message: 'Port', min: 1024, max: 65535 },
], { title: 'New project' });

// New project
// ✔ Project name ansimax
// ✔ Private? yes
// ✔ Organisation brashkie
// ✔ Port 8080
//
// → { name: 'ansimax', private: true, org: 'brashkie', port: 8080 }
```

Un wizard agrega pasos y una barra de progreso. **Shift+Tab retrocede**,
re-ejecutando el campo anterior con lo que había respondido — y aterriza en el
último campo realmente *mostrado*, así un campo que `when` salteó nunca es un
lugar al que mandar al usuario:

```js
import { wizardPrompt } from 'ansimax';

const answers = await wizardPrompt([
  { title: 'Identity', fields: [
    { name: 'name',  type: 'text', message: 'Your name', allowEmpty: false },
    { name: 'email', type: 'text', message: 'Email' },
  ] },
  { title: 'Deployment', fields: [
    { name: 'deploy', type: 'confirm', message: 'Deploy on push?' },
    { name: 'target', type: 'text', message: 'Target host',
      when: (a) => a.deploy === true },
  ] },
], { title: 'Setup' });

// Setup
// ░░░░░░░░ 0/2 Identity
// ✔ Your name Moises
// ✔ Email m@example.com
// ████░░░░ 1/2 Deployment
// ✔ Deploy on push? yes
// ✔ Target host prod.example.com
// ████████ 2/2
//
// → { name: 'Moises', email: 'm@example.com',
//     deploy: true, target: 'prod.example.com' }
```

---

### Framework TUI (v1.10.2 — Fase 9 completa)

Un árbol de componentes reactivo sobre todo lo anterior. El estado son
`signal` / `computed` / `effect`, que descubren de qué dependen observando las
lecturas — así que las dependencias del frame son lo que leen las vistas, una
escritura programa exactamente un redibujado, y una escritura a algo que nadie
dibuja no programa ninguno. Cada redibujado pasa por `renderFrame`, así que un
frame que cambió una fila emite una fila.

Las mismas dos reglas que los prompts: **la librería nunca llama
`process.exit()`** — Ctrl+C resuelve `app.done` — y **la I/O se inyecta**, que
es por lo que una app se puede manejar con un stdin falso y verificar como
string.

```js
import { createApp, signal, computed } from 'ansimax';

const steps = ['build', 'test', 'publish'];
const picked = signal(0);
const log = signal([]);
const status = computed(() => `${log.get().length}/${steps.length} done`);

const app = createApp({
  width: 34,
  height: 9,
  root: {
    layout: 'rows',
    gap: 1,
    children: [
      { view: () => `ansimax  ${status.get()}` },
      {
        id: 'steps',
        focusable: true,
        view: ({ focused }) => steps.map((step, i) => {
          const cursor = i === picked.get() ? (focused ? '▸' : '·') : ' ';
          const done = log.get().includes(step) ? '✓' : ' ';
          return `${cursor} ${done} ${step}`;
        }),
        keys: {
          up: () => { picked.update((n) => Math.max(0, n - 1)); return true; },
          down: () => { picked.update((n) => Math.min(steps.length - 1, n + 1)); return true; },
          enter: () => { log.update((l) => [...l, steps[picked.peek()]]); return true; },
        },
        // El árbol registra un rectángulo por nodo, que es lo que hace esto
        // posible: la fila es la de este nodo, no la de la pantalla.
        onMouse: (ev) => { if (ev.action === 'down') { picked.set(ev.localY); return true; } },
      },
      { view: () => 'enter runs · q quits' },
    ],
  },
  keys: { q: () => app.stop(log.peek()) },
  mouse: true,
});

console.log(await app.done);
```

```text
ansimax  0/3 done                 después de ↓ y dos Enter:
                                  ansimax  2/3 done
▸   build                 →
    test                            ✓ build
    publish                       ▸ ✓ test
                                      publish
enter runs · q quits
                                  enter runs · q quits
```

El foco se mueve con Tab y Shift+Tab, con wrap; una tecla que el nodo con foco
no maneja sube a sus ancestros, así que un contenedor puede quedarse con las
flechas mientras sus hijos se quedan con Enter sin que ninguno sepa del otro.
`app.frame()` devuelve el último frame como líneas — para un test, o una
captura.

| | |
|---|---|
| `signal(v, { equals })` | estado escribible; `get` suscribe, `peek` no |
| `computed(fn, { equals })` | derivación cacheada, sin glitches, perezosa |
| `effect(fn)` | corre ahora y en cada cambio; devuelve su disposer |
| `onCleanup(fn)` | teardown para la corrida actual del effect |
| `batch(fn)` / `flushEffects()` | aplicar escrituras como una / vaciar la cola ya |
| `untrack(fn)` | leer sin suscribirse |
| `createApp(opts)` | montar un árbol: `done`, `stop`, `redraw`, `focus`, `frame` |
| `layoutTree(root, size, id)` | las líneas más un rectángulo por nodo |
| `nodeAt(nodes, x, y)` | el nodo más profundo bajo un punto |

---

## Ventanas sobre una lista larga (v1.10.3)

`viewport` decide en tiempo constante qué porción de una lista está en
pantalla, así que una vista rebana sus datos y dibuja solo eso — una lista de
10.000 filas cuesta la ventana, no el largo. No guarda estado: la ventana se
deriva del cursor, así que no pueden desincronizarse.

```js
import { createApp, signal, viewport, scrollbar } from 'ansimax';

const rows = Array.from({ length: 10_000 }, (_, i) => `row ${String(i).padStart(5)}`);
const cursor = signal(0);

const app = createApp({
  width: 24,
  height: 8,
  root: {
    id: 'list',
    focusable: true,
    view: ({ height }) => {
      const win = viewport({ total: rows.length, height, cursor: cursor.get(), margin: 2 });
      const bar = scrollbar(win, win.size);
      return rows.slice(win.start, win.end).map((row, i) => {
        const here = win.start + i === cursor.get();
        const thumb = bar && i >= bar.start && i < bar.start + bar.size ? '█' : '│';
        return `${here ? '▸' : ' '} ${row} ${thumb}`;
      });
    },
    keys: {
      down: () => { cursor.update((n) => Math.min(rows.length - 1, n + 1)); return true; },
      up: () => { cursor.update((n) => Math.max(0, n - 1)); return true; },
    },
  },
});

await app.done;
```

```text
▸ row     0 █            después de 40 ↓:
  row     1 │              row    35 │
  row     2 │              row    36 █
  row     3 │              row    37 │
  row     4 │              row    38 │
  row     5 │              row    39 │
  row     6 │            ▸ row    40 │
  row     7 │              row    41 │
                           row    42 │
```

`margin: 2` es por qué el cursor se detiene dos filas antes del borde. El thumb
queda una fila más abajo en vez de arriba del todo porque la ventana **sí**
scrolleó — en un track de ocho filas sobre diez mil, la proporción redondea al
tope, y un scrollbar que dice "arriba del todo" cuando no lo está es peor que
uno corrido una fila.

---

## Plugins (v1.10.3 — Fase 13)

Un plugin es un objeto plano que exporta un paquete. Sin clase que extender,
sin ciclo de vida que implementar — lo que significa que un paquete que aporta
dos temas no necesita depender de ansimax para hacerlo.

```js
import {
  applyPlugin, fonts, stringRenderer, withCapabilities, resolveCapabilities, createApp,
} from 'ansimax';

const installed = applyPlugin({
  name: 'acme',
  fonts: { slab: { height: 3, glyphs: { A: ['###', '# #', '###'] } } },
  animations: { pulse: { frames: ['·', 'o', 'O', 'o'], interval: 90 } },
  capabilities: (caps) => (caps.isCI ? { colorDepth: 'none' } : undefined),
});

console.log(installed.keys);                      // ['acme/slab', 'acme/pulse']
console.log(fonts.get('acme/slab').glyphs.A.join('\n'));

// La salida como valor: verificarla, snapshotearla, enviarla.
const screen = stringRenderer({ columns: 20, rows: 3 });
const app = createApp({
  input: { isTTY: false, on: () => {}, removeListener: () => {} },
  output: screen,
  root: { view: () => 'rendered to a string' },
});
await app.done;
console.log(screen.lines());                      // ['rendered to a string', '']

// Forzar un perfil para un test, y recuperar el real al salir.
console.log(withCapabilities({ colorDepth: 'none', isCI: true },
  () => resolveCapabilities().colorDepth));       // 'none'

installed.remove();
console.log(fonts.has('acme/slab'));              // false
```

Los aportes viven en `scope/nombre`, así que dos paquetes que traen un tema
`dracula` son `acme/dracula` y `other/dracula` y ninguno puede quedarse con el
lugar del otro. Un nombre repetido *dentro* de un scope lanza en vez de
sobrescribir, porque reemplazar en silencio el trabajo de otro paquete es
justamente lo que un registro existe para evitar. Todo se valida antes de
registrar nada, así que un plugin con una fuente mal formada no se instala a
medias.

---

## Layout por restricciones (v1.10.3)

`panels` parte un bloque en dos. Esto responde otra pregunta: dado un conjunto
de *relaciones* entre tamaños, ¿qué asignación las cumple? Tres paneles que
quieren 40 columnas cada uno en una terminal de 80 no pueden tener todos lo
que piden, y lo interesante es cuál cede y cuánto.

`createSolver` es Cassowary — el simplex incremental que usa Auto Layout de
Apple. Las fuerzas son pesos simbólicos, así que el orden es aritmética y no
una jerarquía que el solver ramifique: una restricción obligatoria nunca se
viola, y las blandas se incumplen en proporción a cuánto tiran.

```js
import { createSolver, variable, constrain, exprSum as sum, exprTimes as times, Strength } from 'ansimax';

const total = variable('total');
const sidebar = variable('sidebar');
const body = variable('body');

const solver = createSolver();
solver.addAll([
  constrain(sum(sidebar, body), '==', total),                     // llenan el ancho
  constrain(sidebar, '>=', 12),                                   // nunca colapsa
  constrain(body, '>=', 20),
  constrain(sidebar, '==', times(total, 0.25), Strength.Medium),  // un cuarto, idealmente
]);

solver.edit(total);            // se marca editable una vez...
solver.suggest(total, 80);     // ...y después un resize es una sugerencia
solver.update();

sidebar.value;   // 20
body.value;      // 60
```

```text
 80 → sidebar 20  body 60     un cuarto exacto
 40 → sidebar 12  body 28     el cuarto daría 10, así que gana el mínimo
 28 → sidebar 12  body 20     los mínimos lo llenan justo
```

`edit` y `suggest` son por lo que esto sirve a la velocidad a la que alguien
arrastra una ventana: una sugerencia cambia la constante de una fila y vuelve
a correr el simplex dual, en lugar de reconstruir el sistema. Un resize de
terminal es una sugerencia por dimensión.

Para el caso común — una tira de paneles con mínimos, máximos y preferencias —
`solveSizes` lo dice en una llamada y devuelve columnas enteras que siguen
sumando el total:

```js
import { solveSizes } from 'ansimax';

const { sizes, slack } = solveSizes({
  total: 80,
  gap: 1,
  items: [
    { id: 'nav', min: 10, prefer: 18, weight: 0 },
    { id: 'main', min: 15, weight: 2 },
    { id: 'aside', min: 8, weight: 1 },
  ],
});
// nav 18 · main 52 · aside 8 · slack 0
// con total 50: nav 18 · main 22 · aside 8 — el sobrante se parte 2:1
```

Todo lo que `solveSizes` no tiene campo para expresar son tres líneas de
`constrain`: dos paneles que deben quedar iguales como sea que se mueva la
ventana, uno fijado a un tercio del ancho pero nunca más de 30 columnas, un
canal que es lo que sobre. Es el atajo, no el techo.

---

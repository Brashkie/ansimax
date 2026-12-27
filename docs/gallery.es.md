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

formatISODate(when);   // '2026-12-01'
formatTime(when);      // '09:00'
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

## Ejes, y los números que van en ellos (v1.10.4)

Todos los charts del módulo dibujaban sus datos y dejaban al lector adivinar
la escala. `axis: true` cierra eso — y la mitad interesante no es la regla ni
las marcas, es elegir los números.

"Números redondos cerca de los datos" suena como una regla y son cuatro en
competencia. Un conjunto de etiquetas debería ser *simple* (1, 2, 5 se leen
mejor que 3,7), debería *cubrir* los datos sin dejarlos varados en el medio
del eje, debería ser lo bastante *denso* para leerse y no más, y debería
seguir siendo legible. Y tiran unas contra otras: `0 25 50 75 100` es más
simple que `0 20 40 60 80 100` y es peor si los datos topan en 82.

`axisTicks` es el algoritmo extendido de Wilkinson de Talbot, Lin & Hanrahan —
el etiquetado que usan `pretty` de R, ggplot y d3. Cada candidato se puntúa y
gana el mejor, y la búsqueda se ordena para cortar una rama que no puede
ganarle al titular antes de explorarla.

```js
import { axisTicks } from 'ansimax';

axisTicks(0, 82).ticks;                            // [ 0, 20, 40, 60, 80 ]
axisTicks(0, 82, { bounds: 'contain' }).ticks;     // [ 0, 30, 60, 90 ]
axisTicks(1000, 9412, { bounds: 'inside' }).ticks; // [ 1000, 3000, 5000, 7000, 9000 ]
```

Esos tres no son configuraciones, son tres preguntas. `free` deja que las
etiquetas caigan donde mejor puntúan. `contain` hace que *definan* el rango,
así que tienen que cubrirlo — y pasarse a 100 cuando los datos topan en 82
deja los datos en los cuatro quintos de abajo del eje, que el término de
cobertura castiga más fuerte que un paso incómodo de 30. `inside` mantiene
cada etiqueta dentro del rango, que es lo que necesita anotar un plot ya
dibujado, y es lo que usan los charts.

Un área con eje Y y etiquetas trimestrales. `xLabels` se indexa por **columna
del cuerpo**, así que 36 columnas de doce meses son nueve columnas por
trimestre:

```js
import { areaChart } from 'ansimax';

const sales = [12, 19, 14, 27, 33, 25, 41, 38, 52, 47, 61, 58];
const months = [];
['Jan', 'Apr', 'Jul', 'Oct'].forEach((m, q) => { months[q * 9] = m; });

console.log(areaChart(sales, { width: 36, height: 9, axis: { xLabels: months } }));
```

```
60 ┤                               ███▄▄
   │                        ▃▃▃▃   █████
50 ┤                        ████▃▃▃█████
40 ┤                  ▃▃▃   ████████████
   │                  ███▆▆▆████████████
30 ┤            ▇▇▇   ██████████████████
   │        ▆▆▆▆███▃▃▃██████████████████
20 ┤  ▂▂▂   ████████████████████████████
   │  ███▃▃▃████████████████████████████
   └┬────────┬────────┬────────┬────────
    Jan     Apr      Jul      Oct
```

Una etiqueta que choca con otra ya puesta se descarta en vez de superponerse:
una etiqueta pisada es peor que ninguna.

Las gridlines rellenan sólo celdas vacías — un espacio, o la celda Braille
vacía que deja un chart de líneas — así que pasan *por detrás* de los datos en
vez de borrarlos. Las secuencias de escape se saltean en vez de escribirse
encima, así que un chart con color conserva sus colores:

```js
import { lineChart } from 'ansimax';

const latency = Array.from({ length: 48 }, (_, i) => 120 + 70 * Math.sin(i / 6) + (i % 5) * 4);
console.log(lineChart(latency, { width: 48, height: 6, axis: { grid: true, yTicks: 4 } }));
```

```
200 ┤······⣀⠤⠒⠑⠤⠤⠤⠤⡀····························⢀⠔⢄⡠⠔
160 ┤··⢀⠔⠉⠊········⠱⣀⡀························⢀⠔⠁····
    │⠀⡰⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠒⠤⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⠎⠑⠁⠀⠀⠀⠀⠀⠀
120 ┤⠊··················⠱⣀···············⢀⠔⠁·········
 80 ┤·····················⠉⠒⠤⢤········⢀⠔⠒⠁···········
    │⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠣⠤⠤⠤⠔⢄⡠⠊⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
    └────────────────────────────────────────────────
```

`withAxes` hace lo mismo con cualquier bloque de filas que ya tengas, chart o
no, y `formatTick` se puede reemplazar — el formato correcto de una etiqueta es
lo único que depende del dominio, ya que los bytes quieren `1.2 MB` y el dinero
quiere `$1.20`.

---

## Scroll sin redibujar (v1.10.4)

Un redibujado con damage tracking emite las filas que cambiaron. Para un
dashboard eso es exactamente correcto. Para un log es la respuesta equivocada
a la pregunta correcta: desplazá una lista de cuarenta filas una línea y
*todas* difieren, así que el diff reescribe las cuarenta — y treinta y nueve de
ellas ya están en pantalla, una fila más arriba.

Las terminales pueden hacer ese movimiento solas. `DECSTBM` nombra una banda
de filas y `SU`/`SD` desplaza su contenido dentro de ella, lo que cuesta una
docena de bytes sin importar cuán alta sea la banda.

```js
import { renderFrame, scrollPlan } from 'ansimax';

const prev = Array.from({ length: 6 }, (_, i) => `line ${i} — something different ${i * 31}`);
const next = prev.slice(1).concat(['line 6 — something different 186']);

scrollPlan(prev, next);                            // { shift: 1, matched: 5 }

renderFrame(prev, next).length;                    // 97 bytes — seis filas reescritas
renderFrame(prev, next, { scroll: true }).length;  // 51 bytes — una fila y un scroll
```

En una corrida más larga la brecha se ensancha, porque el costo del scroll no
crece con el frame:

```
200 frames de un log de 80x40:   228.922 → 19.800 bytes   (11,6x menos)
```

Encontrar el desplazamiento es una votación. Cada fila de `next` que también
aparece en `prev` nomina el desplazamiento que la llevaría ahí, gana el que
más nominaciones tiene, y las filas demasiado comunes para ser evidencia — una
línea en blanco, un separador repetido — se abstienen, porque nominarían todos
los desplazamientos por igual, que es lo mismo que no nominar ninguno.

Después se **cotiza**. Un frame donde la mitad de las filas son genuinamente
nuevas hay que escribirlo igual, y ahí el scroll no compra nada, así que se
calculan los dos renderizados y se devuelve el más corto. El caso que muestra
que el modelo se gana el lugar no es el obvio:

```js
// Un frame de filas alternadas hace que un shift de 2 parezca cargar dos
// filas — y las carga — pero sólo cambió una celda.
const prev = ['alpha', 'beta', 'alpha', 'beta'];
const next = ['alpha', 'beta', 'alpha', 'betZ'];

scrollPlan(prev, next);                            // { shift: 2, matched: 2 }
renderFrame(prev, next, { scroll: true })
  === renderFrame(prev, next);                     // true — el plan se rechaza
```

Está **apagado por defecto**, por una razón: una región de scroll abarca el
ancho completo de la terminal. Una app que dibuja en toda la terminal es
justo el caso para el que es seguro; un frame que comparte sus filas con algo
a la izquierda o la derecha no lo es, y por eso un `originCol` distinto de `0`
rechaza la optimización de plano en vez de corromper la pantalla.
`createApp({ scroll: true })` lo pasa, que es lo que quiere una lista
scrolleable.

---

## Hablar a través del árbol (v1.10.4)

Las teclas y los reportes de mouse ya viajan por el árbol de componentes: un
evento arranca en el nodo con foco y burbujea por sus ancestros hasta que algo
lo maneja. Eso es *ruteo*, y es el modelo correcto para el input, porque el
input tiene un lugar de origen.

Es el modelo equivocado para todo lo demás. Una barra de estado que quiere
saber cuándo terminó un guardado no es ancestro de lo que guardó, y hacerla
uno — pasando un callback cuatro capas hacia abajo, o subiendo el estado al
padre común — es cómo un árbol de componentes se convierte en una maraña.

```js
import { createEventBus } from 'ansimax';

const bus = createEventBus();

const off = bus.on('saved', ({ file }) => console.log('wrote', file));
bus.emit('saved', { file: 'notes.md' });   // → wrote notes.md ; devuelve 1
off();
bus.emit('saved', { file: 'notes.md' });   // → devuelve 0

// Esperar un evento en vez de suscribirse a él
setTimeout(() => bus.emit('ready', 7), 10);
const value = await bus.waitFor('ready');  // 7
```

Tres cosas son decisiones y no detalles, y cada una es un bug que esto tendría
si no. **El despacho trabaja desde un snapshot**, así que un handler que se
desuscribe durante un `emit` no cambia *ese* emit — sin eso, un handler que se
remueve corre la lista debajo del loop y el siguiente handler se saltea. **Un
handler que lanza queda aislado**, así que un listener roto no le cuesta su
evento a otro; las fallas van a `onError`, y sin `onError` la primera se
re-lanza una vez que todos tuvieron su turno. **La recursión está acotada**,
porque emitir desde un handler es el punto de un bus y dos handlers emitiéndose
el evento del otro para siempre es un cuelgue — así que la profundidad tiene
tope y el tope nombra la cadena.

---

## Apps multi-pantalla (v1.10.4)

Una aplicación con más de una pantalla tiene que responder tres preguntas, y
responderlas a mano es donde viven los bugs: en qué pantalla estoy, cómo
llegué acá, y si puedo irme.

```js
import { createRouter } from 'ansimax';

const router = createRouter([
  { path: '/', name: 'home', meta: { title: 'Dashboard' } },
  { path: '/users/:id', name: 'user' },
  { path: '/users/new', name: 'new-user' },
  { path: '/files/*rest', name: 'file' },
]);

router.current.get().route.name;     // 'home'

router.push('/users/new');
router.current.get().route.name;     // 'new-user'  — no 'user'

router.push('/users/42?tab=logs');
router.current.get().params;         // { id: '42' }
router.current.get().query;          // { tab: 'logs' }

router.push('/files/a/b/c.txt');
router.current.get().params;         // { rest: 'a/b/c.txt' }

router.back();
router.current.get().pathname;       // '/users/42'
```

Las rutas se ordenan por **especificidad, no por orden de declaración**:
`/users/new` le gana a `/users/:id` sin importar en qué orden se registraron.
El matching dependiente del orden significa que una ruta puede quedar tapada
por otra declarada arriba, y el síntoma — una pantalla que nunca aparece — está
en otra parte que la causa.

La ruta actual es una **señal**, que es toda la razón por la que esto vive al
lado de `createApp`: una vista que lee `router.current.get()` queda suscripta,
así que navegar redibuja exactamente los componentes que renderizan la ruta y
nada más. No hay un `router.onChange(() => app.redraw())` que olvidarse de
llamar.

Los guards pueden rechazar una navegación o redirigirla, y un `back()` es una
navegación como cualquier otra — que es lo que le permite a un formulario sin
guardar rechazar uno:

```js
router.beforeEach((to) => to.pathname !== '/admin');            // rechazar
router.beforeEach((to) => (to.pathname === '/old' ? '/' : undefined));  // redirigir
```

Una cadena de guards que se redirigen entre sí es un cuelgue, así que la cadena
tiene tope y el tope nombra el loop.

---

## Springs resueltos, no simulados (v1.11.0)

Una animación de spring es una sola ecuación diferencial:

```
m·x″ + c·x′ + k·x = 0        x = posición − objetivo
```

La forma habitual de animarla es integrar — elegir un `dt` chico, aplicar la
ley de Hooke, acumular. Eso es lo que hacía esta librería hasta la v1.11.0, y
tenía tres costos invisibles hasta que los buscás: deriva, depende del tamaño
del paso, y nadie le puede preguntar nada.

El tercero es el más fácil de sentir. *¿Cuánto va a tardar? ¿Dónde va a estar
en 200 ms?* Con un integrador la única manera de responder es correr el loop.

Esta ecuación tiene solución en forma cerrada, así que nada de eso es
necesario. Con `ω₀ = √(k/m)` la frecuencia sin amortiguar y `ζ = c/(2√(km))`
la razón de amortiguamiento hay exactamente tres regímenes, cada uno con su
fórmula exacta:

```
ζ < 1   subamortiguado      e^(−ζω₀t)·(A cos ω_d t + B sin ω_d t)
ζ = 1   crítico             e^(−ω₀t)·(x₀ + (v₀ + ω₀x₀)t)
ζ > 1   sobreamortiguado    C₁e^(r₁t) + C₂e^(r₂t)
```

Así que `springAt` responde *dónde está en el instante t* en tiempo constante,
para cualquier `t`, sin estado y sin pasos. Acá están los tres, muestreados de
a un frame y dibujados — el subamortiguado pasándose y oscilando, el default
llegando una vez, el sobreamortiguado entrando de a poco:

```js
import { springAt, springDuration, lineChart } from 'ansimax';

const trajectory = (config) =>
  Array.from({ length: 60 }, (_, i) => springAt(i / 60, { from: 0, to: 100, config }).position);

console.log(lineChart([
  { data: trajectory({ stiffness: 170, damping: 10 }) },   // ζ = 0,38, oscila
  { data: trajectory({ stiffness: 170, damping: 26 }) },   // ζ = 1,00, el default
  { data: trajectory({ stiffness: 170, damping: 60 }) },   // ζ = 2,30, se arrastra
], { width: 54, height: 9, min: 0, max: 130, axis: { yTicks: 4 } }));
```

```
    │⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⠔⠒⠒⠒⠢⠤⣀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
120 ┤⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⠊⠀⠀⠀⠀⠀⠀⠀⠀⠉⠒⠤⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
    │⠀⠀⠀⠀⠀⠀⠀⠀⡔⠁⠀⠀⠀⠀⠀⢀⣀⠤⠤⠤⠒⠒⠚⠛⠓⠚⠫⠭⠭⠭⠭⠭⠝⠛⠛⠛⠋⠉⠉⣉⣉⣉⣉⣉⣉⡩⠭⠭⠭⠭⠭⠭⠭⠭
 80 ┤⠀⠀⠀⠀⠀⠀⠀⡜⠀⠀⠀⣀⠔⠊⠉⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣀⠤⠤⠤⠤⠒⠒⠒⠊⠉⠉⠉⠉⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
    │⠀⠀⠀⠀⠀⠀⡜⠀⣀⠔⠉⠀⠀⠀⠀⠀⠀⣀⣀⠤⠤⠒⠊⠉⠉⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
    │⠀⠀⠀⠀⢀⠎⢀⠜⠀⠀⠀⠀⡠⠤⠔⠊⠉⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
 40 ┤⠀⠀⠀⢀⢎⠔⠁⢀⠤⠒⠒⠉⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
    │⠀⠀⢠⢗⡡⠔⠊⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
  0 ┤⣀⣤⠏⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
    └──────────────────────────────────────────────────────
```

Y como el decaimiento tiene una envolvente, la duración se resuelve en vez de
descubrirse:

```js
springDuration({ from: 0, to: 100, config: { stiffness: 170, damping: 10 } });   // 2585
springDuration({ from: 0, to: 100, config: { stiffness: 170, damping: 26 } });   // 1278
springDuration({ from: 0, to: 100, config: { stiffness: 170, damping: 60 } });   // 4246
```

Lo que muestra el resultado de libro y lo contrario de la intuición de que más
amortiguamiento asienta más rápido: **el amortiguamiento crítico es la llegada
más rápida**, y la duración crece a los dos lados.

### Qué estaba haciendo el integrador en realidad

No derivando — corriendo rápido. El loop viejo avanzaba un paso fijo de
1/240 s tantas veces como entraran en cada frame, y el intervalo de frame nunca
lo divide:

```
fps   frame   pasos   simulado   real    velocidad
24     42ms      11    45.83ms   42ms     1.091x
30     33ms       8    33.33ms   33ms     1.010x
48     21ms       6    25.00ms   21ms     1.190x
60     17ms       5    20.83ms   17ms     1.225x   ← el default
120     8ms       2     8.33ms    8ms     1.042x
144     7ms       2     8.33ms    7ms     1.190x
```

Todos los springs de la librería corrían 22,5% rápido a 60 fps, y como el
error no es monótono en los fps, ajustar la config nunca lo habría encontrado.
La desviación pico de la curva verdadera llegaba al 31% del recorrido.

La forma cerrada se comprobó contra integración RK4 de la misma ecuación,
escrita desde la ecuación y no desde las fórmulas, a `dt = 1e-5`:
**coincidencia a 2,8e-13 relativo**, que es igualdad en punto flotante.

### Perseguir un objetivo que se sigue moviendo

El método por el que existe la forma cerrada. Un offset de scroll siguiendo un
cursor, un medidor siguiendo una lectura, el ancho de un panel siguiendo un
arrastre — el objetivo se mueve antes de que termine el movimiento, y el relevo
tiene que ser continuo en valor *y* en velocidad o el valor se queda visiblemente
parado y arranca de nuevo.

```js
import { createSpring } from 'ansimax';

const offset = createSpring({ from: 0, to: 0, config: { stiffness: 210, damping: 20 } });

offset.target(40, 0);        // el cursor se movió
offset.value(0);             // 0         — en el instante del reapunte
offset.value(120);           // 25.3675   — 120 ms después
offset.target(10, 120);      // se movió otra vez, en vuelo
offset.velocity(120);        // la velocidad que ya tenía, cruzada
offset.remaining(120);       // ms hasta descansar desde acá
```

Verificado continuo a 3,6e-15 en valor y en velocidad cruzando un reapunte.

---

## Rankear un match por cómo se alinea (v1.11.0)

El matcher de Myers responde "¿está el patrón en este candidato, con hasta k
typos?". Esa es la pregunta correcta para tolerar un resbalón de dedo, y la
equivocada para rankear, porque **la distancia de edición no puede ver una
abreviatura**:

```js
import { fuzzySearch, alignScore, alignPositions } from 'ansimax';

const files = ['scaffolding.ts', '.eslintrc.cfg', 'config.json', 'src/configure.ts'];

// Todos están a distancia de edición 0 de 'cfg', así que el orden es
// el que tuviera el array:
fuzzySearch('cfg', files).map((r) => r.value);
// ['.eslintrc.cfg', 'config.json', 'scaffolding.ts', 'src/configure.ts']

fuzzySearch('cfg', files, { rank: true }).map((r) => r.value);
// ['.eslintrc.cfg', 'config.json', 'src/configure.ts', 'scaffolding.ts']
```

Lo que las distingue no es *si* las letras aparecen sino **dónde**:
consecutivas, al inicio de una palabra, después de un separador, en una joroba
camelCase. Eso es un problema de alineación, y el algoritmo es alineación de
secuencias con penalidad de hueco afín — el refinamiento de Gotoh sobre
Smith–Waterman, que cobra más por abrir un hueco que por extenderlo.

```js
alignScore('cfg', '.eslintrc.cfg').score;    // 78  — el run completo, en un borde
alignScore('cfg', 'config.json').score;      // 51  — una abreviatura
alignScore('cfg', 'scaffolding.ts').score;   // 39  — una coincidencia
alignScore('cfg', 'nothing here').matched;   // false

// Consecutivo le gana a desparramado, que es casi toda la señal en una
// consulta corta:
alignScore('conf', 'config').score;          // 104
alignScore('conf', 'cold-front').matched;    // false — no hay f después de la n
```

`alignPositions` da los índices para resaltar lo que matcheó:

```js
alignPositions('cfg', 'config.json');   // [0, 3, 5]
alignPositions('conf', 'config');       // [0, 1, 2, 3]
alignPositions('un', 'userName');       // [0, 4]
```

Los pesos son tuyos. `un` prefiere `user_name` por defecto, porque un borde de
separador puntúa 8 y una joroba camelCase puntúa 7 — dalo vuelta y prefiere
`userName`:

```js
fuzzySearch('un', ['userName', 'user_name', 'username'], { rank: true })
  .map((r) => r.value);                              // ['user_name', 'userName', 'username']
fuzzySearch('un', ['userName', 'user_name', 'username'], { rank: { camel: 40 } })
  .map((r) => r.value);                              // ['userName', 'user_name', 'username']
```

Dos cosas que conviene saber antes de encenderlo. **El filtrado no cambia**: un
candidato se queda cuando su distancia de edición está dentro de `maxErrors`,
así que la tolerancia a typos no se cambia por el orden según intención — sólo
cambia el orden. Y **rankear cuesta como 4x la búsqueda**: 25 ms contra 6,3 ms
sobre 20.000 candidatos, que es por qué es opt-in. La matriz se recorta al
tramo que puede contener la alineación, así que un match agrupado — un path, un
identificador, la forma común — es mucho más barato que un patrón desparramado
por el candidato: 0,463 µs contra 3,618 µs con el mismo largo de candidato.

---

## Averiguar qué redibujó para nada (v1.11.0)

Toda la promesa de la capa reactiva es que una escritura redibuja exactamente
lo que debe. Eso es una afirmación sobre algo invisible: el grafo de
dependencias vive en clausuras, y cuando un frame redibuja más de lo necesario
no hay nada que mirar — sólo la sospecha de que algo lee más de lo que usa.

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

Los números después de cada nodo son `cambios/renders`. Un nodo cuyo contador
de renders sigue subiendo mientras el de cambios no, está re-renderizando para
nada, y eso casi siempre es un `signal.get()` en el lugar equivocado.

Dos límites deliberados, porque la versión honesta es más útil que una
impresionante. **Observa en vez de instrumentar** — sin hooks en `signal`, sin
proxy alrededor de las vistas, nada que cambie el comportamiento que está
midiendo; compara layouts sucesivos, que la app ya produjo. Y **"cambió"
significa que cambiaron las líneas propias del nodo**, no su rectángulo:
`count: 0` y `count: 1` miden lo mismo, y un chequeo sólo de tamaño se habría
perdido cada dígito.

---

## Una hoja de estilos para un árbol de componentes (v1.11.0)

Una vista que colorea su propio texto funciona hasta que hay veinte vistas.
Ahí el color de un título se decide en veinte lugares, un cambio de tema son
veinte ediciones, y la única manera de saber cómo se va a ver un nodo es leer
su función.

```js
import { createStyleSheet } from 'ansimax';

const sheet = createStyleSheet({
  '*': { color: '#cdd6f4' },        // cada nodo
  heading: { bold: true },           // un tipo
  '.muted': { dim: true },           // una clase
  '#total': { color: '#a6e3a1' },    // un nodo
  'row:focus': { bg: '#45475a' },    // un estado
  'button.primary': { bold: true },  // un tipo con una clase
});

sheet.resolve({ type: 'heading' });
// { color: '#cdd6f4', bold: true }

sheet.resolve({ type: 'heading', id: 'total', classes: ['muted'] });
// { color: '#a6e3a1', bold: true, dim: true }   — el id gana el color

sheet.resolve({ type: 'row', state: ['focus'] });
// { color: '#cdd6f4', bg: '#45475a' }

sheet.apply('Total', { type: 'heading', id: 'total' });   // con estilo, listo para imprimir
```

La cascada es la del navegador, en el mismo orden y por la misma razón: un
`id` nombra un nodo, una `.clase` nombra un conjunto, un `tipo` nombra una
especie, y `*` nombra todo; un calificador de estado suma a aquello a lo que se
pega, así que `button:focus` es más específico que `button` y menos que
`#save`. Un empate va a la regla declarada última.

La herencia es parte del contrato y no un accidente:

```js
import { INHERITED } from 'ansimax';

INHERITED;   // ['color', 'bg', 'dim']
```

`color`, `bg` y `dim` bajan desde un ancestro; `bold`, `italic` y `underline`
no, porque un panel en negrita no debería poner en negrita cada etiqueta
adentro.

Y cuando una cascada no hace lo que parece que debería, preguntale:

```js
sheet.explain({ type: 'heading', id: 'total' });   // ['*', 'heading', '#total']
sheet.explain({ type: 'nothing' });                // ['*']
```

Esto es deliberadamente el mismo vocabulario que el diseño de AXSS de la Fase
15 — selectores de tipo, id, clase y estado, una cascada en compilación, un
estado aplanado entregado al renderizador — así que una hoja escrita acá es la
forma a la que AXSS compila.

---

## Encontrar los plugins que están instalados (v1.11.0)

Un plugin se declara en su propio `package.json`:

```json
{
  "name": "ansimax-plugin-dracula",
  "keywords": ["ansimax-plugin"],
  "ansimax": { "plugin": "./dist/plugin.js", "contributes": ["themes"] }
}
```

```js
import { discoverPlugins, loadPlugin, applyPlugin } from 'ansimax';

const found = discoverPlugins();

found.plugins.map((p) => p.name);       // qué está instalado y es usable
found.problems;                          // qué se declaró y no sirve, con un motivo

for (const manifest of found.plugins) {
  const installed = applyPlugin(loadPlugin(manifest));
  // installed.remove() saca sus aportes de nuevo
}
```

Dos decisiones, las dos sobre no sorprender a nadie. **El descubrimiento lee;
no ejecuta** — `loadPlugin` es una llamada aparte que el caller hace
deliberadamente, porque una función que escanea `node_modules` y corre lo que
encuentra es un riesgo de cadena de suministro disfrazado de comodidad. Y **el
filesystem se inyecta**, con `node:fs` como fallback lazy, que es la misma
regla que sigue el file prompt: lo que se navega no tiene que ser un
filesystem.

```js
// Así que se testea sin disco, y funciona sobre un manifiesto de bundle,
// un lockfile, o un índice remoto:
const files = {
  'mods/ansimax-plugin-neon/package.json': JSON.stringify({
    name: 'ansimax-plugin-neon',
    keywords: ['ansimax-plugin'],
    ansimax: { plugin: './plugin.js', contributes: ['themes'] },
  }),
};
const scan = discoverPlugins({
  roots: ['mods'],
  listDir: () => ['ansimax-plugin-neon'],
  readText: (path) => files[path] ?? null,
});
scan.plugins[0].name;          // 'ansimax-plugin-neon'
scan.plugins[0].contributes;   // ['themes']
```

Los paquetes con scope se siguen un nivel más abajo, ya que
`@acme/ansimax-theme` vive dos directorios adentro y un escaneo que se
detuviera arriba se perdería cada plugin con scope. El nombre propio del
paquete pasa a ser el scope donde caen sus aportes, que es lo que evita que dos
paquetes que traen un tema `dracula` colisionen.

---

## Ajustar cuánto vale un match (v1.11.2)

`fuzzySearch({ rank: true })` ordena por cómo se alinea el patrón, y ese orden
es una suma de bonificaciones con nombre. Esos números ahora se pueden leer:

```js
import { ALIGN_DEFAULTS } from 'ansimax';

ALIGN_DEFAULTS;
// {
//   match: 16, consecutive: 8, start: 8, boundary: 8,
//   camel: 7, caseMatch: 2, gapOpen: -5, gapExtend: -1
// }
```

Que importa porque el ranking por defecto toma una decisión de criterio, y
puede no ser la tuya. `un` contra tres escrituras del mismo nombre:

```js
import { ALIGN_DEFAULTS, fuzzySearch } from 'ansimax';

const names = ['userName', 'user_name', 'username'];

fuzzySearch('un', names, { rank: true }).map((r) => r.value);
// [ 'user_name', 'userName', 'username' ]

fuzzySearch('un', names, { rank: { ...ALIGN_DEFAULTS, camel: 40 } }).map((r) => r.value);
// [ 'userName', 'user_name', 'username' ]
```

Un borde de separador puntúa 8 y una joroba camelCase puntúa 7, así que
`user_name` gana por un punto. Subí la joroba por encima del separador y el
orden se invierte. Ninguno es correcto en general; lo que los defaults pueden
hacer es ser visibles.

El objeto está congelado, y a propósito:

```js
Object.isFrozen(ALIGN_DEFAULTS);   // true
```

Un solo `ALIGN_DEFAULTS.camel = 40` re-ordenaría todas las búsquedas del
proceso, desde cualquier parte de él, sin nada en el stack trace que apunte de
vuelta. Hacer spread es la manera de cambiar un peso, y no cuesta nada: un
conjunto ajustado es un objeto nuevo y el compartido sigue siendo lo que dice.

Congelarlo tuvo un costo que nadie adivinaría, y vale conocerlo: **hacer
spread de un objeto congelado es 4,5x más lento** que de uno normal (85 ns
contra 19 ns). Fusionar los ocho campos leyéndolos explícitamente es la manera
de conservar el congelado y la velocidad, y es lo que hace `alignScore` ahora
—más un chequeo de identidad, así que pasar `ALIGN_DEFAULTS` mismo no hace
trabajo alguno. Ese chequeo es además cómo una búsqueda rankeada evita asignar
un objeto fusionado por candidato: veinte mil por búsqueda, para nada.

---

## Plugins que van en orden (v1.11.2)

Dos plugins, uno extendiendo el tema del otro. Alfabéticamente la extensión va
segunda, lo cual es suerte y no especificación — renombrá cualquiera de los dos
paquetes y carga primero y no encuentra nada que extender.

```json
{
  "name": "ansimax-plugin-neon-dark",
  "keywords": ["ansimax-plugin"],
  "ansimax": { "plugin": "./plugin.js", "after": ["ansimax-plugin-neon"] }
}
```

```js
import { discoverPlugins } from 'ansimax';

const found = discoverPlugins();

found.plugins.map((p) => p.name);
// [ 'ansimax-plugin-neon', 'ansimax-plugin-solo', 'ansimax-plugin-neon-dark' ]
```

`neon-dark` queda último a pesar de su nombre, porque dijo que sigue a `neon`.
`solo` no declara nada relevante y conserva su lugar alfabético — los empates
no se revuelven, así que un escaneo sigue dando la misma respuesta siempre.

El ordenamiento es el `topoSort` de la propia fase 13, construido en la v1.7.6
para etapas de pipeline. Tenía la maquinaria exacta para esto y nada a lo que
apuntarla.

Dos cosas que un escaneo tiene que decidir, y las respuestas no son simétricas:

```js
// Una dependencia que no está instalada: registrada, no fatal.
found.plugins.find((p) => p.name.endsWith('solo')).missing;
// [ 'ansimax-plugin-absent' ]
found.problems.length;   // 0
```

Una dependencia opcional es algo real, y un plugin que funciona mejor al lado
de otro igual funciona solo — así que esto se reporta en vez de rechazarse. Se
reporta porque "lo instalé y no pasó nada" normalmente tiene su respuesta justo
ahí.

Un ciclo es al revés:

```js
// Dos plugins declarando cada uno que sigue al otro.
scan.problems[0].reason;
// 'its "ansimax.after" is part of a dependency cycle: x -> y'
```

Reportado, no lanzado. Todo el contrato del descubrimiento es que te dice qué
encontró y qué está mal con eso; lanzar desde un escaneo dejaría que un paquete
malo en `node_modules` tumbe un programa que nunca lo pidió. Los plugins del
bucle conservan su orden alfabético y cada uno recibe un problema que nombra el
bucle, que es el error accionable que esta fase prometió.

---

## Una cascada que no crece con la hoja (v1.11.2)

`createStyleSheet` resuelve un nodo fusionando cada regla que aplica, de la
menos específica a la más. La pregunta es cuánto cuesta averiguar cuáles
aplican.

```js
import { createStyleSheet } from 'ansimax';

const sheet = createStyleSheet({
  '*': { color: '#cdd6f4' },
  heading: { bold: true },
  '.muted': { dim: true },
  '#total': { color: '#a6e3a1' },
  'row:focus': { bg: '#45475a' },
  'button.primary': { bold: true },
});

sheet.explain({ type: 'heading', id: 'total', classes: ['muted'] });
// [ '*', 'heading', '.muted', '#total' ]
```

Hasta esta versión, responder eso significaba probar las seis reglas contra el
nodo — y las seiscientas, en una hoja que había crecido. Un nodo pagaba por
reglas que nombran tipos que no es e ids que no tiene.

Un navegador no hace eso, y la razón es barata de copiar. Una regla que nombra
`#total` sólo puede matchear al nodo con ese id, así que se archiva bajo el id
y un nodo con otro id nunca la mira. Clases y tipos, igual. Lo que queda es
genuinamente universal, y corto.

El resultado no es una constante más chica, es una línea plana:

| reglas en la hoja | antes | después | ratio |
|:-:|--:|--:|--:|
| 12 | 0,301 µs | 0,115 µs | 2,63x |
| 44 | 0,465 µs | 0,115 µs | 4,06x |
| 204 | 1,164 µs | 0,129 µs | 9,02x |
| 804 | 3,343 µs | 0,142 µs | 23,58x |

Una hoja puede crecer con la app ahora sin que cada nodo lo pague.

Dos detalles que el índice tiene que acertar, y los dos son una forma de perder
una regla:

```js
// Una regla que nombra varias clases se archiva bajo la PRIMERA, porque el
// nodo debe tenerlas todas — así que no tener esa alcanza para descartarla.
// Se encuentra igual si el nodo lista sus clases en otro orden:
sheet.explain({ type: 'button', classes: ['primary'] });
// [ '*', 'button.primary' ]

// Y una regla archivada bajo una clase puede nombrar además un tipo, así que
// un nodo con la clase y otro tipo hay que rechazarlo:
sheet.explain({ type: 'link', classes: ['primary'] });
// [ '*' ]
```

`explain` es la misma respuesta que siempre: los selectores que matchearon, el
más específico al final. Verificado contra resolver con un barrido liso sobre
todas las reglas, para cada forma de nodo que una hoja con ids, clases, tipos,
estados y reglas multi-clase pueda recibir.

---

## Una tabla sobre una lista demasiado larga para dibujar (v1.12.0)

La librería ya tenía `table()`, que renderiza una tabla completa con bordes
en una llamada. Esa es la herramienta correcta para veinte filas que van a un
reporte y la equivocada para cien mil en una pantalla que muestra cuarenta:
formatea cada fila para calcular los anchos de columna, y después formatea
cada fila otra vez para dibujarlas.

```js
import { createDataTable } from 'ansimax';

const table = createDataTable({
  columns: [
    { key: 'name', title: 'File', compare: (a, b) => a.name.localeCompare(b.name) },
    { key: 'size', title: 'Size', width: 8, align: 'right', compare: (a, b) => a.size - b.size },
  ],
  rows: [
    { name: 'index.ts', size: 4096 },
    { name: 'app.ts', size: 128 },
    { name: 'util.ts', size: 2048 },
    { name: 'parser.ts', size: 9001 },
  ],
  width: 32,
  height: 5,
});

console.log(table.render().join('\n'));
```

```
File                        Size
index.ts                    4096
app.ts                       128
util.ts                     2048
parser.ts                   9001
```

```js
table.sortBy('size');            // sigue del snippet de arriba
console.log(table.render().join('\n'));
```

```
File                      Size ▲
app.ts                       128
util.ts                     2048
index.ts                    4096
parser.ts                   9001
```

El marcador vive **dentro** del ancho de la columna, así que ordenar no
desplaza dos celdas a todas las columnas de su derecha.

Tres decisiones que sólo se notan a escala:

- **Los anchos de columna no pueden venir del contenido**, porque el
  contenido es una ventana y un ancho medido sobre las filas en pantalla
  cambiaría al scrollear. Se declaran, o se reparten lo que sobra.
- **Ordenar permuta un array de índices**, nunca las filas. Cien mil objetos
  se quedan donde están, y el array que pasaste queda intacto.
- **El orden es estable.** Uno inestable rebaraja las filas empatadas cada vez
  que ordenás por una segunda columna, y el ojo lee eso como que la tabla
  perdió el lugar.

La ventana de una tabla de 100.000 filas se renderiza en **5,7 µs**, porque
sólo se renderiza la ventana.

Un clic en un encabezado cicla ascendente → descendente → sin ordenar; un
arrastre sobre el borde final de un encabezado redimensiona esa columna; y la
**fila** seleccionada sobrevive a un reordenamiento o a un filtro, en vez de
la posición seleccionada — si no, quitar una fila por encima del cursor
desliza la selección a otro registro mientras lo estás mirando.

---

## Editar texto, un grafema a la vez (v1.12.0)

```js
import { createTextArea } from 'ansimax';

const editor = createTextArea({ value: 'hello world', width: 40, height: 10 });

editor.insert('!');
editor.value;        // '!hello world'
editor.undo();
editor.value;        // 'hello world'
```

Tres cosas que acierta y que un primer intento normalmente no.

**La columna objetivo sobrevive al movimiento vertical.** Bajá desde la
columna 24 atravesando una línea de dos caracteres y volvé a una larga: el
cursor regresa a la columna 24 en vez de quedarse donde la línea corta lo
recortó. Todos los editores hacen esto, y nadie lo nota hasta que falta.

**El undo agrupa.** Una pulsación no es un paso de undo; una ráfaga de tecleo
sí. Un undo que retrocede carácter por carácter es un undo que nadie usa.

**El cursor se mueve y borra por clúster de grafema.** Este es el que muerde,
porque la idea de carácter que tiene JavaScript es una unidad UTF-16 y la del
usuario no:

| lo que se ve | unidades |
|---|:-:|
| `😀` | 2 |
| `👨‍👩‍👧‍👦` | 11 |
| `é` escrito como `e` + acento combinante | 2 |
| `🇵🇪` | 4 |
| `👍🏽` | 4 |

Un Backspace se lleva cualquiera de ellos entero, y el cursor nunca puede
quedar dentro de uno — caminando a la derecha por `👨‍👩‍👧‍👦x` sólo para en los
desplazamientos 0, 11 y 12.

---

## Una paleta de comandos que entiende lo que quisiste decir (v1.12.0)

```js
import { createCommandPalette } from 'ansimax';

const palette = createCommandPalette({
  commands: [
    { id: 'save', title: 'Save file', hint: 'ctrl+s' },
    { id: 'saveas', title: 'Save file as…' },
    { id: 'split', title: 'Split pane', hint: 'ctrl+\\' },
    { id: 'quit', title: 'Quit', keywords: ['exit'] },
  ],
});

palette.setQuery('sf');
console.log(palette.render().join('\n'));
```

```
> sf
▸ Save file  ctrl+s
  Save file as…
```

El ranking es el scorer de alineación de la v1.11.0, que entiende que una
abreviatura le gana a una coincidencia. Lo que cambió es el *filtro*.

El filtro de `fuzzySearch` tolera typos —`comit` encuentra `commit`— que es
correcto para buscar texto y equivocado para una paleta. Con dos errores
permitidos, una consulta de dos letras matchea casi todos los comandos, y
`sf` ofrecía `Quit`. La pregunta de una paleta no es "¿esto se parece a lo
que tecleé?" sino **"¿están mis letras acá, en este orden?"**, que es
exactamente lo que responde el alineador. Y es más barato: el matcher de
vectores de bits no corre nunca.

Las keywords matchean sin dibujarse:

```js
palette.setQuery('exit');                    // sigue del snippet de arriba
palette.matches.map((m) => m.command.id);    // [ 'quit' ]
palette.matches[0].positions;                // [] — nada en pantalla se encendió
```

Ese array vacío es deliberado. Devolver las letras que casualmente se
alinearon en `Quit` antes de que el match fallara resaltaría caracteres que
no son parte de ningún match.

---

## Pestañas y modales, que son sobre todo foco (v1.12.0)

```js
import { createTabs } from 'ansimax';

const tabs = createTabs({
  tabs: [
    { id: 'files', title: 'Files', content: () => '  src/\n  docs/' },
    { id: 'diff', title: 'Diff', content: () => 'a diff', disabled: true },
    { id: 'log', title: 'Log', content: () => '  12:04 built' },
  ],
  width: 28,
});

console.log(tabs.render().join('\n'));
```

```
[Files]│ ···· │ Log 
────────────────────
  src/
  docs/
```

La pestaña activa se marca con corchetes y no sólo con color, porque una
terminal sin color es una terminal que alguien está usando. Una pestaña
deshabilitada se puntea y se saltea en ambas direcciones, así que avanzar con
la flecha aterriza en `Log`.

```js
import { createModal } from 'ansimax';

const dialog = createModal({
  title: 'Discard changes?',
  content: () => 'Unsaved work will be lost.',
  width: 32,
});

dialog.render();     // [] — cerrado
dialog.open();
console.log(dialog.render().join('\n'));
```

```
╭────── Discard changes? ──────╮
│Unsaved work will be lost.    │
╰──────────────────────────────╯
```

```js
dialog.trapsFocus;   // true — sigue del snippet de arriba
```

Esa propiedad es todo el widget. Un modal que sólo lo *parece* dibuja sobre la
página y deja que Tab entre directo al formulario de abajo, donde el usuario
edita campos que no puede ver. `trapsFocus` es una declaración que el modal
hace para que la aplicación la respete — no un efecto que causa a espaldas de
la aplicación, porque el anillo de foco es de la aplicación y un widget
metiéndole mano es cómo dos widgets terminan peleándoselo.

---

## Lo que la terminal reporta, y lo que vos quisiste (v1.12.0)

Una terminal reporta presiones, sueltas y movimiento. No reporta un clic, un
doble clic, un arrastre ni un hover — eso son *inferencias* sobre una
secuencia de reportes, y cada programa las deriva de nuevo, casi siempre un
poco mal.

```js
import { createGestureTracker, parseMouse } from 'ansimax';

const gestures = createGestureTracker();
const at = (seq, target, now) =>
  gestures.feed(parseMouse(seq), target, now).map((g) => g.type);

at('\x1b[<0;10;5M', 'row', 0);      // [ 'hover', 'press' ]
at('\x1b[<0;10;5m', 'row', 80);     // [ 'release', 'click' ]
at('\x1b[<0;10;5M', 'row', 200);    // [ 'press' ]   — count es 2
at('\x1b[<0;10;5m', 'row', 260);    // [ 'release', 'click' ]   — count es 2
```

**Un clic no es una presión.** Una presión que se mueve y suelta en otro lado
es un arrastre, y tratarla como clic sobre el objetivo de la suelta es cómo
una lista selecciona la fila a la que el puntero se deslizó.

**Un arrastre no debe cambiar de objetivo.** Presioná sobre un divisor y el
puntero sale de su rectángulo en una o dos celdas; sin captura de puntero el
arrastre deja de entregarse justo cuando empieza a ser útil. El nodo
presionado se queda con el gesto entero:

```js
import { createGestureTracker, parseMouse } from 'ansimax';

const drag = createGestureTracker();
drag.feed(parseMouse('\x1b[<0;10;5M'), 'divider', 0);
drag.feed(parseMouse('\x1b[<32;20;9M'), 'some-other-node', 10)
  .map((g) => [g.phase, g.target, g.dx, g.dy]);
// [ [ 'start', 'divider', 9, 4 ], [ 'move', 'divider', 9, 4 ] ]
```

**Un doble clic no son dos clics.** Son dos presiones en la misma celda
dentro de una ventana, y la cuenta sigue subiendo, porque un triple clic
selecciona una línea en todos los editores que existen.

En una aplicación son tres handlers, y `mouse` elige qué manda la terminal:
`'click'` son presiones y rueda, `'drag'` agrega movimiento con un botón
apretado, `'motion'` agrega todo movimiento — que inunda un enlace lento, así
que se pide en vez de asumirse.

```js
import { createApp } from 'ansimax';

createApp({
  mouse: 'motion',
  root: {
    id: 'row', focusable: true, view: () => 'una fila clickeable',
    onHover: (e) => { console.log(e.phase); return true; },   // 'enter' | 'leave'
    onClick: (e) => { console.log(e.count); return true; },   // 1, 2, 3 …
    onDrag:  (e) => { console.log(e.phase, e.dx, e.dy); return true; },
  },
});
```

El reloj es un parámetro —`now: () => number`— así que un doble clic, que es
una afirmación sobre el tiempo, se prueba haciendo pasar el tiempo en vez de
esperándolo.

---

## Seleccionar texto, y llevarlo al portapapeles (v1.12.0)

Copiar desde una TUI es la interacción que los usuarios esperan que funcione
sin que nadie se la explique, y la que un programa de pantalla completa les
quita: la selección propia de la terminal deja de servir en cuanto el
programa redibuja debajo.

```js
import { applySelection, selectionSpans, selectionText } from 'ansimax';

const rows = ['alpha beta', 'gamma delta'];
const selection = { anchor: { x: 6, y: 0 }, head: { x: 5, y: 1 } };

selectionText(rows, selection);
// 'beta\ngamma'

selectionSpans(selection, rows.map((r) => r.length));
// [ { y: 0, start: 6, end: 10 }, { y: 1, start: 0, end: 5 } ]
```

Tres modos, y son tres preguntas distintas. `stream` es lo que hace un
editor. `block` es un rectángulo, que es lo que quiere sacar una columna de
una tabla. `line` son filas enteras, que es lo que da un triple clic.

```js
import { selectionText } from 'ansimax';

const grid = ['abcdef', 'ghijkl', 'mnopqr'];
selectionText(grid, { anchor: { x: 2, y: 0 }, head: { x: 4, y: 2 }, mode: 'block' });
// 'cd\nij\nop'
```

Dibujar está separado de la geometría, y esa separación es la que permite que
una selección participe del damage tracking:

```js
import { applySelection } from 'ansimax';

const rows = ['alpha beta', 'gamma delta'];
const selection = { anchor: { x: 6, y: 0 }, head: { x: 5, y: 1 } };

const drawn = applySelection(rows, selection);
drawn[0];                 // 'alpha \x1b[7mbeta\x1b[27m'
```

Las filas que la selección no toca vuelven **por referencia**, así que el
differ no ve cambio donde no lo hay — una selección que se mueve una celda
redibuja dos filas, no la pantalla.

Sacarlo es OSC 52, que es la única manera de que un programa corriendo por
SSH llegue al portapapeles de la máquina donde está sentada la persona: la
copia ocurre en el emulador de terminal, no en el host.

```js
import { clipboardEscape } from 'ansimax';

clipboardEscape('hi');                    // '\x1b]52;c;aGk=\x07'
clipboardEscape('hi', { tmux: true });    // envuelto, con cada ESC duplicado
```

No hay respuesta, así que un programa no puede saber si funcionó. Decí qué se
intentó en vez de afirmar que se copió.

---


## Leer una terminal que no manda secuencias enteras (v1.12.1)

Una terminal escribe secuencias de escape a una tubería, y una tubería parte
donde se le antoja. `parseKeys` tokeniza un chunk a la vez, lo cual es correcto
exactamente cuando el chunk trae secuencias enteras — y nada lo promete. Mantén
una flecha, arrastra el ratón rápido, o pega más de lo que entra en el buffer, y
el corte cae a mitad de secuencia.

```js
import { createInputReader, parseKeys } from 'ansimax';

// Sin estado: las dos mitades de una flecha son dos respuestas equivocadas.
console.log(parseKeys('\x1b[').map((k) => k.name));   // [ 'unknown' ]
console.log(parseKeys('A').map((k) => k.name));       // [ 'A' ]  ← escrita en tu documento

// Con estado: la primera mitad se retiene hasta que llega el resto.
const reader = createInputReader();
console.log(reader.feed('\x1b['));
console.log(reader.feed('A').map((e) => e.key.name));
```

```
[ 'unknown' ]
[ 'A' ]
[]
[ 'up' ]
```

El lector también se queda con las dos cosas que un decodificador por chunks no
puede hacer: bracketed paste y el reporte de foco.

```js
import { createInputReader } from 'ansimax';

const reader = createInputReader();

// Un pegado es un solo evento, y su texto nunca se compara contra los
// bindings — que es el motivo entero del protocolo.
console.log(reader.feed('\x1b[200~linea uno\rlinea dos\x1b[201~'));

// Foco entra, foco sale.
console.log(reader.feed('\x1b[I\x1b[O').map((e) => e.focused));
```

```
[ { type: 'paste', text: 'linea uno\nlinea dos' } ]
[ true, false ]
```

Un `ESC` solo al final es la única entrada genuinamente ambigua: la tecla
Escape, o el primer byte de una secuencia que todavía está llegando. El lector
lo retiene en vez de adivinar, y `flush()` es cómo el tiempo lo resuelve.

```js
import { createInputReader } from 'ansimax';

const reader = createInputReader();
console.log(reader.feed('\x1b'), reader.pending().length);
console.log(reader.flush().map((e) => e.key.name));
```

```
[] 1
[ 'escape' ]
```

`createApp` engancha ese flush a un temporizador de 25 ms, que `escapeDelay`
cambia y `escapeDelay: 0` quita. Media CSI nunca se descarga por tiempo, porque
no es ambigua — solo está incompleta.

---

## Distinguir Ctrl+Shift+K de Ctrl+K (v1.12.1)

Antes del protocolo de teclado de Kitty no se podía. `Ctrl+K` y `Ctrl+Shift+K`
mandan el mismo byte, `Ctrl+Enter` no manda nada, y un `ESC` solo no se
distingue del principio de una secuencia. Todo editor que quiere esas teclas ha
tenido que elegir una terminal y cruzar los dedos.

```js
import { parseKey } from 'ansimax';

// El code point es siempre la tecla SIN shift, así que un binding no tiene
// que conocer el layout: Ctrl+Shift+A es `CSI 97;6u`, nunca `CSI 65`.
console.log(parseKey('\x1b[97;6u'));
console.log(parseKey('\x1b[13;5u').name, parseKey('\x1b[13;5u').ctrl);
console.log(parseKey('\x1b[97;1:3u').kind);
console.log(parseKey('\x1b[57376u').name);
```

```
{
  name: 'a',
  shift: true,
  meta: false,
  ctrl: true,
  sequence: '\x1B[97;6u'
}
return true
release
f13
```

Pídelo en la app, que empuja los flags y los saca de vuelta al salir:

```js
import { createApp } from 'ansimax';

createApp({
  root: { view: () => 'presiona algo' },
  // 1 desambiguar, 2 press/repeat/release, 4 teclas alternativas,
  // 8 toda tecla como escape, 16 el texto que produjo la tecla.
  keyboard: 3,
  stopWithoutTTY: true,
});
```

Dos reglas hacen seguro encenderlo. `matchKey` nunca empareja un release —con
el reporte de eventos activo, cada tecla produce una pulsación *y* un release, y
emparejar los dos dispara cada binding dos veces. Y ignora Bloq Mayús y Bloq
Num, que son estados y no teclas mantenidas:

```js
import { matchKey, parseKey } from 'ansimax';

console.log(matchKey(parseKey('\x1b[97;1:3u'), 'a'));   // un release
console.log(matchKey(parseKey('\x1b[97;1:2u'), 'a'));   // un repeat
console.log(matchKey(parseKey('\x1b[97;65u'), 'a'));    // Bloq Mayús puesto
console.log(matchKey(parseKey('\x1b[97;9u'), 'cmd+a')); // Super mantenido
```

```
false
true
true
true
```

---

## Un árbol cuyo costo es la ventana, no el árbol (v1.12.1)

Cualquier otro widget sabe cuántas filas tiene. Un árbol no: la respuesta
depende de qué está expandido, y cambia cada vez que se abre una rama. Así que
la estructura se aplana a las filas visibles bajo la expansión actual, se
cachea, y el render lee solo la ventana de ese arreglo.

```js
import { createTree } from 'ansimax';

const files = createTree({
  roots: [
    {
      id: 'src',
      label: 'src',
      children: [
        { id: 'src/index.ts', label: 'index.ts' },
        {
          id: 'src/tui',
          label: 'tui',
          children: [{ id: 'src/tui/app.ts', label: 'app.ts' }],
        },
        { id: 'src/utils', label: 'utils', children: [{ id: 'src/utils/h.ts', label: 'h.ts' }] },
      ],
    },
    { id: 'docs', label: 'docs', children: [{ id: 'docs/readme', label: 'README.md' }] },
  ],
  expanded: ['src', 'src/tui'],
  height: 10,
  width: 26,
});

console.log(files.render().map((row) => row.trimEnd()).join('\n'));
```

```
▾ src
├── index.ts
├── ▾ tui
│   └── app.ts
└── ▸ utils
▸ docs
```

Las guías tienen que saber, por cada ancestro de una fila, si ese ancestro
tiene un hermano posterior — si no, la barra vertical de una rama se corta
antes o se pasa de largo. Cada fila guarda el índice de su padre y el prefijo
se camina al dibujar, que es O(profundidad) para las filas en pantalla y nada
para el resto.

Right abre una rama y después baja a ella; Left la cierra y después sube al
padre. Un eje, cuatro operaciones.

```js
import { createTree } from 'ansimax';

const tree = createTree({
  roots: [{ id: 'a', label: 'a', children: [{ id: 'a/b', label: 'b' }] }],
  height: 5,
  width: 20,
});
const key = (name) => ({ name, ctrl: false, meta: false, shift: false, sequence: '' });

console.log(tree.rows, tree.value.id);
tree.handleKey(key('right'));             // abre
console.log(tree.rows, tree.value.id);
tree.handleKey(key('right'));             // baja
console.log(tree.value.id);
tree.handleKey(key('left'));              // sube
console.log(tree.value.id);
```

```
1 a
2 a
a/b
a
```

`reveal(id)` abre cada rama del camino hasta un nodo, que es lo que necesita un
comando de "saltar a este archivo":

```js
import { createTree } from 'ansimax';

const tree = createTree({
  roots: [{
    id: 'a', label: 'a',
    children: [{ id: 'a/b', label: 'b', children: [{ id: 'a/b/c', label: 'c' }] }],
  }],
  height: 6,
  width: 20,
});

console.log(tree.reveal('a/b/c'), tree.value.id, tree.expandedIds().sort());
```

```
true a/b/c [ 'a', 'a/b' ]
```

---

## Un diálogo del que el Tab no puede escapar (v1.12.1)

`createModal` declara `trapsFocus` y deliberadamente no hace nada con él: el
anillo de foco le pertenece a la aplicación, y que un widget meta mano ahí es
cómo dos widgets terminan peleándose por él. Pon esa declaración en un nodo y
la aplicación la obedece.

```js
import { createApp, signal } from 'ansimax';

const open = signal(false);
const field = (id) => ({ id, focusable: true, view: () => id });

const app = createApp({
  root: {
    children: [
      field('nombre'),
      field('email'),
      {
        id: 'dialogo',
        get trapsFocus() { return open.get(); },
        get children() { return open.get() ? [field('ok'), field('cancelar')] : []; },
      },
    ],
  },
  width: 20,
  height: 6,
  stopWithoutTTY: false,
  // El frame no es el punto aquí, así que va a ninguna parte: pega esto tal
  // cual y lo único en tu terminal son las cinco líneas de abajo.
  output: { write() {} },
});

console.log(app.focused());
app.focusNext();
console.log(app.focused());

open.set(true);
app.redraw();
console.log(app.focused());      // el foco entró al diálogo
app.focusNext();
app.focusNext();
console.log(app.focused());      // y el Tab no puede salir

open.set(false);
app.redraw();
console.log(app.focused());      // cerrarlo lo devuelve a donde estaba
app.stop();
```

```
nombre
email
ok
ok
email
```

Gana el trap más interno, así que una confirmación dentro de un diálogo se
queda el foco y se lo devuelve al diálogo y no hasta afuera del todo. Un trap
sin nada enfocable dentro se ignora: que el Tab no haga nada es el fallo peor.

---

## Una tabla de conectores, cuatro estilos (v1.12.2)

Dos módulos dibujan árboles: el estático `renderTree` y el interactivo
`createTree`. Hasta la v1.12.2 cada uno llevaba sus propios glifos, y no
coincidían — cuatro celdas contra tres, en la misma librería, para la misma
forma. Los *datos* duplicados fallan exactamente así: una función duplicada
hace lo mismo dos veces, mientras que dos copias de una tabla pueden estar
simplemente mal en una de ellas, y nada lo dice.

```js
import { createTree, renderTree } from 'ansimax';

const data = {
  label: 'src',
  children: [
    { label: 'index.ts' },
    { label: 'tui', children: [{ label: 'app.ts' }] },
  ],
};

const roots = [{
  id: 'src',
  label: 'src',
  children: [
    { id: 'a', label: 'index.ts' },
    { id: 'b', label: 'tui', children: [{ id: 'c', label: 'app.ts' }] },
  ],
}];

console.log(renderTree(data).trimEnd());
console.log('—');
console.log(createTree({ roots, expanded: ['src', 'b'], height: 6, width: 24 })
  .render().map((row) => row.trimEnd()).join('\n'));
```

```
src
├── index.ts
└── tui
    └── app.ts
—
▾ src
├── index.ts
└── ▾ tui
    └── app.ts
```

El widget agrega el twisty, que es lo que lo vuelve interactivo. Todo lo demás
son los mismos glifos de la misma tabla.

Compartir la tabla le dio al widget los otros tres estilos gratis, y uno de
ellos se gana su lugar: una terminal sin soporte de box drawing dibuja `├──`
como mojibake.

```js
import { createTree } from 'ansimax';

const roots = [{
  id: 'r',
  label: 'proyecto',
  children: [{ id: 'a', label: 'src' }, { id: 'b', label: 'docs' }],
}];

for (const style of ['normal', 'rounded', 'heavy', 'ascii']) {
  const tree = createTree({ roots, expanded: ['r'], height: 4, width: 20, style });
  console.log(`${style}:`);
  console.log(tree.render().map((row) => `  ${row.trimEnd()}`).join('\n'));
}
```

```
normal:
  ▾ proyecto
  ├── src
  └── docs
rounded:
  ▾ proyecto
  ├── src
  ╰── docs
heavy:
  ▾ proyecto
  ┣━━ src
  ┗━━ docs
ascii:
  v proyecto
  +-- src
  `-- docs
```

Fíjate en que `ascii` cambió también el twisty. Una terminal que no puede
dibujar `├──` tampoco dibuja `▾`, así que un estilo que cambiara solo los
conectores habría dejado el mojibake un carácter a la izquierda — y por eso los
marcadores viven en la misma tabla que los conectores y no en el widget.

---

## Un sidebar que se queda quieto mientras todo lo demás refluye (v1.13.0)

Hasta la v1.12.2 esto no se podía expresar. `layoutTree` aceptaba `rows` o
`columns` y un `gap`, le entregaba a cada nodo la terminal entera como tamaño,
y sacaba el rect de un nodo de lo que su `view` hubiera dibujado. La fase 17
lo invierte: primero se resuelven las cajas, después cada nodo dibuja dentro
de la suya.

```js
import { layoutTree } from 'ansimax';

const ide = {
  id: 'root', layout: 'columns', gap: 1,
  children: [
    { id: 'files', width: 16, border: 'rounded', title: 'Files',
      view: () => ['src/', '  app.ts', '  tui/'] },
    { id: 'right', width: '1fr', layout: 'rows', children: [
      { id: 'editor', height: '2fr', border: 'rounded', title: 'editor.ts',
        view: () => ['const x = 1;', 'export { x };'] },
      { id: 'term', height: '1fr', border: 'rounded', title: 'Terminal',
        view: () => ['$ npm test', 'ok'] },
    ] },
  ],
};

console.log(layoutTree(ide, { width: 52, height: 12 }, null).lines.join('\n'));
```

```
╭ Files ───────╮ ╭ editor.ts ──────────────────────╮
│src/          │ │const x = 1;                     │
│  app.ts      │ │export { x };                    │
│  tui/        │ │                                 │
│              │ │                                 │
│              │ │                                 │
│              │ │                                 │
│              │ ╰─────────────────────────────────╯
│              │ ╭ Terminal ───────────────────────╮
│              │ │$ npm test                       │
│              │ │ok                               │
╰──────────────╯ ╰─────────────────────────────────╯
```

El mismo árbol en una terminal más angosta:

```js
console.log(layoutTree(ide, { width: 36, height: 12 }, null).lines.join('\n'));
```

```
╭ Files ───────╮ ╭ editor.ts ──────╮
│src/          │ │const x = 1;     │
│  app.ts      │ │export { x };    │
│  tui/        │ │                 │
│              │ │                 │
│              │ │                 │
│              │ │                 │
│              │ ╰─────────────────╯
│              │ ╭ Terminal ───────╮
│              │ │$ npm test       │
│              │ │ok               │
╰──────────────╯ ╰─────────────────╯
```

La lista de archivos pidió 16 columnas y se las quedó. Todo lo demás tomó lo
que sobraba, en el 2:1 que pidieron el editor y la terminal, y el gap de una
celda salió del medio y no de ninguno de los dos paneles.

La aritmética es el `solveSizes` que está en `src/solver/layout.ts` desde la
fase 11 — llamado una vez por padre, padres primero. Un layout en árbol es
jerárquico: una vez que se conoce la caja del padre, sus hijos son un problema
de ajuste de un eje, y nada de fuera de ese padre puede cambiar la respuesta.
El solver Cassowary del mismo directorio se queda sin usar aquí, porque
volvería a derivar estos mismos números y cobraría por poder expresar
restricciones que un árbol no puede tener.

---

## Un formulario que sabe a qué campo culpar (v1.13.0)

Un error es un *estado de un campo* — no una excepción lanzada, ni una lista
devuelta al lado de los valores. `createForm` guarda los campos y sus errores
y no sabe nada de layout, cosa que solo es posible ahora que algo más arriba
mide.

```js
import { createForm, validators, createCheckbox, createRadioGroup, createSlider } from 'ansimax';

const tls = createCheckbox({ label: 'Use TLS', checked: false });
const mode = createRadioGroup({
  options: [{ value: 'fast', label: 'Fast' }, { value: 'small', label: 'Small' }],
  value: 'fast',
});
const level = createSlider({ label: 'Level', value: 6, min: 0, max: 9 });

const form = createForm({
  fields: [
    { name: 'tls', widget: tls, label: 'TLS', validate: (v) => (v ? null : 'TLS is required') },
    { name: 'mode', widget: mode },
    { name: 'level', widget: level, validate: validators.range(1, 9) },
  ],
  validate: (values) => (values.mode === 'small' && values.level < 6
    ? { level: 'Small mode needs level 6 or more' }
    : null),
});

console.log('values   ', JSON.stringify(form.values()));
console.log('validate ', form.validate());
console.log('errors   ', JSON.stringify(form.errors()));
console.log('first    ', form.firstInvalid());
```

```
values    {"tls":false,"mode":"fast","level":6}
validate  false
errors    {"tls":"TLS is required"}
first     tls
```

Marcá la casilla y el formulario está de acuerdo:

```
validate  true   errors {}
```

Pasá a modo small con nivel 3 y habla la regla **de formulario**, que se
quedó callada hasta que cada campo pasó por su cuenta:

```
validate  false
errors    {"level":"Small mode needs level 6 or more"}
first     level
```

`firstInvalid()` responde en *orden de campo*, no en el orden en que se
registraron los errores, así que el foco cae en el problema de más arriba y no
en el del check que corrió último.

Los controles leen `ctx.width` en vez de recibir un número — justo lo que era
imposible antes de esta fase:

```
checkbox  "[x] Ship it           "
switch    "Dark mode        [off]"
slider    "Vol ━━━━━━━●─────── 50"
radio     "( ) Fast              "
          "(•) Small             "
```

Un radio group es **una sola parada de foco con su propio cursor**, no una
parada por opción: así tres grupos son unas pocas teclas y no una docena.
Mover el cursor selecciona sobre la marcha, porque un radio group siempre
tiene una respuesta — "me moví pero no elegí" no es un estado en el que pueda
estar.

---

## Un log que te suelta cuando subís (v1.13.0)

Hacer tail es fácil. Hacer tail que deje de ser útil en cuanto alguien está
leyendo es la parte que vale la pena escribir: nada es más hostil que un panel
que te arrastra al fondo mientras leés la línea que acaba de fallar.

```js
import { createLogView } from 'ansimax';

const log = createLogView({ height: 4, width: 22, limit: 100 });
const show = () => log.render().map((r) => r.trimEnd()).join('\n');

for (let i = 1; i <= 6; i++) log.append(`line ${i}`);
console.log('following:', log.following);
console.log(show());

log.scrollBy(-2);
console.log('\nafter scrolling up 2 — following:', log.following);
console.log(show());

log.append('line 7');   // llega mientras el lector está arriba
console.log('\na new line arrives while scrolled up (the view holds still):');
console.log(show());

log.setFollow(true);
console.log('\nback at the bottom — following:', log.following);
console.log(show());
```

```
following: true
line 3
line 4
line 5
line 6

after scrolling up 2 — following: false
line 1
line 2
line 3
line 4

a new line arrives while scrolled up (the view holds still):
line 1
line 2
line 3
line 4

back at the bottom — following: true
line 4
line 5
line 6
line 7
```

No hay tecla para el follow mode ni flag que poner: subir lo suelta, llegar al
fondo lo recupera. El offset es un índice en un buffer circular acotado, así
que descartar por delante tiene que moverlo — sin eso la vista se corre una
línea cada vez que el buffer da la vuelta, que es la clase de bug que recién
aparece después de una hora de logs.

---

## Un divisor, una barra, y avisos que expiran al leerlos (v1.13.0)

```js
import { createSplit, createStatusBar, createToasts } from 'ansimax';

const split = createSplit({ total: 30, at: 10, min: 4 });
console.log(JSON.stringify(split.sizes()));
split.setAt(17);
console.log('after dragging to 17:', JSON.stringify(split.sizes()));
split.setTotal(60);
console.log('after the terminal doubles:', JSON.stringify(split.sizes()));
```

```
{"first":10,"second":19,"divider":1}
after dragging to 17: {"first":17,"second":12,"divider":1}
after the terminal doubles: {"first":35,"second":24,"divider":1}
```

Redimensionar la terminal mantiene el divisor *en proporción* y no donde
estaba en celdas, que es lo que quiso decir quien lo arrastró hasta
más-o-menos la mitad. Arrastrarlo siquiera necesita la **captura de puntero**
de la v1.12.0: el puntero abandona un divisor de una celda en el primer
movimiento, y todo reporte posterior cae sobre un panel.

```js
createStatusBar({ left: ['main'], center: ['editor.ts'], right: ['12:4'] }).render(34);
```

```
"main        editor.ts         12:4"
```

El centro va centrado **en la barra**, no en el hueco entre los dos lados. Son
cosas distintas en cuanto los lados miden distinto, y centrar en el hueco es
lo que hace que un reloj se desplace de costado a cada tic.

```js
let now = 0;
const toasts = createToasts({ now: () => now, duration: 1000 });
toasts.show('Saved', 'success');
toasts.show('Disk almost full', 'warning');
console.log(toasts.render(24).map((r) => r.trimEnd()).join('\n'));
now = 1200;
console.log('after the duration:', JSON.stringify(toasts.render(24)));
```

```
√ Saved
! Disk almost full
after the duration: []
```

Expiran **al leerlos**, no por temporizador. Nada que limpiar al desmontar,
ningún callback disparando en una app que ya paró, y un test que adelanta un
número en vez de esperar un segundo.

Las marcas son `i √ ! x` y no `ℹ ✓ ⚠ ✗` porque hasta la 1.14.0 esta librería
medía `✓` y `✗` como dos columnas, y como marcas dejaban un hueco en cada aviso.
El hueco era culpa de la medida: el terminal los dibuja en una.

---

## Una lista que sigue al foco, y un test que la maneja (v1.14.0)

```js
import { createPilot, createScrollView, createButton } from 'ansimax';

const items = Array.from({ length: 30 }, (_, i) => createButton({ id: `b${i}`, label: `item ${i}` }));
const list = createScrollView({ children: items.map((b) => b.spec) });
const pilot = createPilot({
  width: 24, height: 6,
  root: { width: 24, height: 6, border: 'rounded', children: [list.spec] },
});

pilot.app.focus('b17');
console.log(pilot.text());
pilot.press('return');
console.log('pressed:', items[17].value);
pilot.stop();
```

```
╭──────────────────────╮
│[ item 14 ]          ││
│[ item 15 ]          ││
│[ item 16 ]          █│
│[ item 17 ]          ││
╰──────────────────────╯
pressed: 1
```

En ese test nada es un mock. `createPilot` mete los bytes que mandaría un
terminal por el decodificador y el router de verdad, y `text()` es el cuadro que
dibujó la app. El foco cayó en una fila que no se veía y la vista se movió hasta
ella; a las filas que siguen fuera de la vista nunca se les pidió dibujar.

## Los bytes entre dos cuadros (v1.14.0)

```js
import { createFrameRenderer } from 'ansimax';

const screen = createFrameRenderer({ width: 20, height: 2 });
screen.render(['\x1b[32mcpu\x1b[0m 10%', 'ready']);
console.log(JSON.stringify(screen.render(['\x1b[32mcpu\x1b[0m 9%', 'ready'])));
console.log(JSON.stringify(screen.render(['\x1b[32mcpu\x1b[0m 9%', 'ready'])));
```

```
"\u001b[1;5H9% "
""
```

Cambiaron tres celdas y se escribieron tres, en la columna correcta aunque antes
haya un color. Los cuadros se comparan como celdas: `\x1b[32m` es un estilo, y
los estilos no ocupan lugar.

## Dígitos que nadie dibujó (v1.14.0)

```js
import { bigDigits } from 'ansimax';

console.log(bigDigits('12:45'));
```

```
  ╷╶─╮ ╷ ╷╭─╴
  │╭─╯:╰─┤╰─╮
  ╵╰─╴   ╵╶─╯
```

No hay tabla de fuente. Cada cifra son siete segmentos, y el carácter de una
celda sale de cuáles se juntan ahí.

---

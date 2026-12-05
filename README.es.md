<div align="center">

<img src="media/ansimax.png" alt="Logo de Ansimax" width="380"/>

### La librería definitiva de renderizado CLI para Node.js

_Colores • Gradientes • Animaciones • ASCII Art • Pixel Art • Árboles • Componentes • Temas_

[![npm](https://img.shields.io/npm/v/ansimax.svg?style=flat-square&color=cb3837)](https://www.npmjs.com/package/ansimax)
[![Downloads](https://img.shields.io/npm/dm/ansimax.svg?style=flat-square&color=cb3837)](https://www.npmjs.com/package/ansimax)
[![CI](https://img.shields.io/github/actions/workflow/status/Brashkie/ansimax/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/Brashkie/ansimax/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg?style=flat-square)](tsconfig.json)
[![Coverage](https://img.shields.io/badge/coverage-98%25-brightgreen.svg?style=flat-square)](#testing)
[![Tests](https://img.shields.io/badge/tests-4175%20passing-brightgreen.svg?style=flat-square)](#testing)
[![Zero deps](https://img.shields.io/badge/dependencies-0-brightgreen.svg?style=flat-square)](#)
[![Node](https://img.shields.io/badge/Node-%3E%3D18-43853d.svg?style=flat-square)](#requirements)
[![ESM + CJS](https://img.shields.io/badge/ESM%20%2B%20CJS-dual-blueviolet.svg?style=flat-square)](#)
[![Provenance](https://img.shields.io/badge/npm-provenance%20firmada-2ea44f.svg?style=flat-square)](https://docs.npmjs.com/trusted-publishers/)

[English](README.md) · **Español**

</div>

---

<div align="center">

### 🎬 Vista previa

<table>
  <tr>
    <td align="center">
      <strong>Animaciones</strong><br/>
      <img src="media/animations.gif" alt="Demo de animaciones de Ansimax" width="420"/>
    </td>
    <td align="center">
      <strong>Loaders</strong><br/>
      <img src="media/loaders.gif" alt="Demo de loaders de Ansimax" width="420"/>
    </td>
  </tr>
</table>

</div>

---

## 🌟 ¿Qué es Ansimax?

Ansimax es una **librería de renderizado todo-en-uno** para construir interfaces de terminal hermosas en Node.js. Un solo paquete reemplaza un stack de más de 8 dependencias — colores, gradientes, ASCII art, spinners, barras de progreso, tablas, menús, árboles, temas, pixel art — combinadas en una única API coherente de TypeScript con **cero dependencias en runtime**.

```bash
npm install ansimax
```

```js
import { color, gradient, ascii, loader, sleep } from 'ansimax';

console.log(ascii.banner('hola', {
  colorFn: (t) => gradient(t, ['#ff79c6', '#bd93f9', '#8be9fd']),
}));

const stop = loader.spin('Construyendo proyecto', { color: '#bd93f9' });
await sleep(1500);
stop('Build completado', true);
```

---

## 💡 ¿Por qué Ansimax?

| Sin Ansimax | Con Ansimax |
|---|---|
| Instalar 8+ paquetes: `chalk`, `gradient-string`, `figlet`, `ora`, `cli-progress`, `cli-table3`, `boxen`, `inquirer` | Una sola instalación: `ansimax` |
| Mezclar APIs incompatibles, paradigmas diferentes, tipos en conflicto | API funcional consistente, fuente única de verdad |
| Sin sistema de temas coherente entre paquetes | Temas integrados (Dracula, Nord, Matrix, Cyberpunk, +5) |
| Limpieza manual del cursor, sin protección ante crashes | Cursor con conteo de referencias + handlers de crash integrados |
| Sin soporte de `AbortSignal` en la mayoría de libs CLI | Toda animación, loader y prompt es abortable |
| Cada lib trae su propia lógica de fallback en runtime | `NO_COLOR` / `FORCE_COLOR` / detección de TTY unificada |
| Sin límites de memoria en cachés de color | Cachés LRU acotadas en todo el código (sin fugas bajo carga) |

---

## 🆚 Comparación con el ecosistema Node.js

Ansimax reemplaza un stack de librerías populares de Node.js con **un solo paquete coherente, tipado y de cero dependencias**:

| Característica | chalk | gradient-string | ora | cli-progress | figlet | boxen | inquirer | cli-table3 | **Ansimax** |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Colores básicos + 256 | ✅ | — | — | — | — | — | — | — | ✅ |
| Truecolor con fallback adaptativo | ✅ | ✅ | — | — | — | — | — | — | ✅ |
| Gradientes multi-stop | — | ✅ | — | — | — | — | — | — | ✅ |
| **Gradientes animados** | — | — | — | — | — | — | — | — | ✅ |
| **Curvas de easing (5 presets + custom)** | — | — | — | — | — | — | — | — | ✅ |
| **Gradientes cónicos (barrido radial)** | — | — | — | — | — | — | — | — | ✅ |
| Banners ASCII | — | — | — | — | ✅ | — | — | — | ✅ |
| **Conversor Imagen → ASCII** | — | — | — | — | — | — | — | — | ✅ |
| **Parser figlet `.flf`** | — | — | — | — | ✅ (propio) | — | — | — | ✅ (250+ fuentes) |
| Registro de fuentes personalizadas | — | — | — | — | parcial | — | — | — | ✅ |
| Cajas con múltiples estilos | — | — | — | — | — | ✅ | — | — | ✅ (6 estilos) |
| Spinners (varios estilos) | — | — | ✅ | — | — | — | — | — | ✅ (11 estilos) |
| Barras de progreso animadas | — | — | — | ✅ | — | — | — | — | ✅ |
| **Tareas jerárquicas/paralelas** | — | — | — | — | — | — | — | — | ✅ |
| Tablas (multi-línea, conscientes de ANSI) | — | — | — | — | — | — | — | ✅ | ✅ |
| Menús interactivos + multi-select | — | — | — | — | — | — | ✅ | — | ✅ |
| **Árboles con detección de ciclos** | — | — | — | — | — | — | — | — | ✅ |
| **Layouts divididos (vsplit/hsplit)** | — | — | — | — | — | — | — | — | ✅ (v1.3.0) |
| **Pretty-printer JSON coloreado** | — | — | — | — | — | — | — | — | ✅ (v1.3.0) |
| **CSS Grid (colSpan/rowSpan/areas)** | — | — | — | — | — | — | — | — | ✅ (v1.4.1–v1.4.4) |
| **Renderizador Markdown → terminal** | — | — | — | — | — | — | — | — | ✅ (v1.4.0–v1.4.4) |
| **Resaltado de sintaxis (js/ts/json/bash)** | — | — | — | — | — | — | — | — | ✅ (v1.4.5) |
| **Pixel art + canvas + sprites** | — | — | — | — | — | — | — | — | ✅ |
| **Sistema de temas + aislamiento por instancia** | — | — | — | — | — | — | — | — | ✅ |
| `AbortSignal` en todas partes | — | — | parcial | — | — | — | parcial | — | ✅ |
| Soporte `NO_COLOR` | ✅ | parcial | parcial | — | — | — | — | — | ✅ |
| Códigos de error estables (`ANSIMAX_*`) | — | — | — | — | — | — | — | — | ✅ |
| TypeScript-first (strict mode) | parcial | parcial | ✅ | parcial | parcial | ✅ | parcial | parcial | ✅ |
| **Cero dependencias en runtime** | ✅ | — | — | — | — | — | — | — | ✅ |
| Export dual ESM + CJS | parcial | parcial | ✅ | ✅ | parcial | ✅ | parcial | parcial | ✅ |
| **Cobertura de tests** | ~95% | parcial | parcial | parcial | parcial | parcial | parcial | parcial | **100% (4.175 tests)** |

> La comparación refleja lo que cada librería soporta oficialmente al momento de escribir esto. Algunas librerías pueden combinarse para acercarse al conjunto de features de ansimax, pero al costo de tamaño de bundle, bugs de version-skew, y APIs inconsistentes.

---

## 📦 Instalación

```bash
npm install ansimax
# o
pnpm add ansimax
# o
yarn add ansimax
```

**Requisitos:** Node.js ≥ 18. Soporta ESM y CJS. Los ejemplos se publican junto con el paquete — ver [`/examples`](./examples).

---

## ⚡ Ejemplo en 30 segundos

```js
import { color, gradient, loader, ascii, sleep } from 'ansimax';

console.log(ascii.banner('deploy', {
  colorFn: (t) => gradient(t, ['#ff6b6b', '#feca57', '#48dbfb']),
}));

const stop = loader.spin('Construyendo proyecto', { color: '#bd93f9' });
await sleep(1500);             // simula trabajo asíncrono
stop('Build completado', true);  // ✓ + color de éxito

console.log(color.green('✓') + ' Listo en ' + color.bold('1.4s'));
```

---

## 🚀 Inicio rápido

```js
import { configure, color, themes, gradient } from 'ansimax';

// Configuración global
configure({ theme: 'dracula', animationSpeed: 'normal' });

// Estilos básicos
console.log(color.red('error'));
console.log(color.bold(color.cyan('importante')));

// Gradiente multi-stop
console.log(gradient('texto arcoiris', [
  '#ff5555', '#ffaa00', '#ffff00',
  '#00ff00', '#0099ff', '#cc44ff',
]));

// Cambiar tema — dispara los subscribers
themes.use('cyberpunk');
console.log(themes.primary('primary de cyberpunk'));
```

---

## ✨ Características

- 🎨 **Colores** — Truecolor / 256 / básico con fallback adaptativo. Detección de NO_COLOR / FORCE_COLOR / TTY
- 🌈 **Gradientes** — Lineales multi-stop, radiales, diagonales, ángulo arbitrario. Presets personalizados vía `registerPreset`
- 🔠 **ASCII Art** — Banners (fuentes `big`/`small`), cajas (6 estilos), divisores, logos. API de stream + registro de fuentes
- 🖼️ **Pixel Art** — Sprites, alpha blending, gradientes con dithering, canvas con renderizado dirty-rect, modo braille (sub-pixel 2×4)
- 🌳 **Árboles** — API builder + data plana, 4 estilos, colores/iconos por nodo, max-depth, detección de ciclos, algoritmos walk/find/map/filter
- 🎞️ **Animaciones** — Typewriter, fade, slide, pulse, wave, glitch, reveal. Conscientes de AbortSignal, modo reducedMotion
- ⏳ **Loaders** — 11 estilos de spinner, barras animadas, tareas jerárquicas/paralelas, cuentas regresivas, gestor multi-spinner
- 🎬 **Frames** — Reproducción secuenciada con pause/resume/seek, renderizador live push-based, timing con corrección de drift, morph
- 🧱 **Componentes** — Tablas (conscientes de ANSI, celdas multi-línea), badges, líneas de estado, secciones, columnas, timelines, menús interactivos
- 🎨 **Temas** — 8 built-in (Dracula, Nord, Monokai, Cyberpunk, Pastel, Matrix, Ocean, Sunset). Aislamiento por instancia, listeners `onChange`, helpers `bg*`
- ⚙️ **Configure** — Config centralizada con subscribers, updates batched, overrides temporales con `withConfig()`, modo strict
- 🧾 **Prompts** — Texto (autocomplete fuzzy + historial), password (medidor de fortaleza), número, confirm, calendario, picker de archivos, formularios multi-campo y wizards con back/forward. La I/O se inyecta y Ctrl+C nunca mata el proceso
- 🧬 **Framework TUI** — `createApp`: un árbol de componentes reactivo. `signal` / `computed` / `effect` descubren sus dependencias observando las lecturas, así que una escritura redibuja exactamente lo que debe; un árbol de nodos con un rectángulo cada uno da el orden de foco con Tab y el hit-testing del mouse. La I/O se inyecta y nunca llama `process.exit`
- 🛠️ **Utils** — Primitivas ANSI, control del cursor, hyperlinks de terminal (OSC 8), `setTitle`, `safeJson`, `onResize`, debounce/throttle/memoize

---

## 📸 Showcase

### Colores y Gradientes

<img src="media/colors.png" alt="Colores y gradientes" />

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

<img src="media/animated-gradients.gif" alt="Vista previa de gradientes animados" />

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

<img src="media/easing_curves.png" alt="Vista previa de curvas de easing" />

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

<img src="media/conic_gradients.png" alt="Vista previa de gradientes cónicos" />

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

<img src="media/reusable-gradients.gif" alt="Vista previa de gradientes reusables" />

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

<img src="media/ascii_art.png" alt="ASCII art" />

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
  <img src="media/image-ascii-original.png" alt="Foto original" width="40%" />
</div>

<table>
  <tr>
    <td align="center">
      <img src="media/image-ascii-1.png" alt="Modo monocromo" /><br/>
      <sub><b>1. Monocromo</b></sub>
    </td>
    <td align="center">
      <img src="media/image-ascii-2.png" alt="Color + dithering Floyd-Steinberg" /><br/>
      <sub><b>2. Color + Floyd-Steinberg</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="media/image-ascii-3.png" alt="Detección de bordes (Sobel)" /><br/>
      <sub><b>3. Detección de bordes (Sobel)</b></sub>
    </td>
    <td align="center">
      <img src="media/image-ascii-4.png" alt="Modo rostro para retratos" /><br/>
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

<img src="media/trees.png" alt="Árboles" />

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

<img src="media/pixel_art.png" alt="Pixel art" />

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

<img src="media/components.png" alt="Componentes" />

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

<img src="media/timeline.png" alt="Timeline" />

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

<img src="media/loaders.png" alt="Vista previa de loaders y barras de progreso" />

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

<img src="media/animations-1.gif" alt="Vista previa de animaciones" />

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

<img src="media/themes.png" alt="Temas" />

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

<img src="media/panels.png" alt="Vista previa de panels y layouts divididos" />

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

<img src="media/json_pretty.png" alt="Vista previa de JSON pretty-print" />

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

## 📖 Documentación

La carpeta [`docs/`](./docs) contiene ejemplos completos para cada módulo:

| Documento | Descripción |
|---|---|
| [`docs/README.md`](./docs/README.md) | Índice de documentación — empieza aquí |
| [`docs/examples-ts.md`](./docs/examples-ts.md) | 33 ejemplos en TypeScript (3 por módulo × 11 módulos) |
| [`docs/examples-mjs.md`](./docs/examples-mjs.md) | 33 ejemplos en JavaScript ESM |
| [`docs/examples-cjs.md`](./docs/examples-cjs.md) | 33 ejemplos en JavaScript CommonJS |
| [`docs/showcase.md`](./docs/showcase.md) | App completa que combina todos los módulos |

Cada ejemplo es **copy-paste ejecutable** con escenarios realistas de complejidad media — no solo one-liners.

---

## 📚 Ejemplos

Once ejemplos de calidad de producción se publican en el paquete npm y son ejecutables directamente. Los encuentras en [`/examples`](./examples) después de instalar:

| Archivo | Qué demuestra |
|---|---|
| `01-quick-smoke.ts` | Test rápido de humo — verifica que cada import principal funciona |
| `02-colors-gradients.ts` | Toda función de color, tipos de gradiente, presets, compose, API chain |
| `03-ascii-banners.ts` | Banners (`big`/`small`), 6 estilos de caja, divisores, compositor de logos |
| `04-trees.ts` | Tree builder + API data-plana, 4 estilos, palettes, algoritmos (walk/find/map/filter) |
| `05-components.ts` | Tablas, badges, status, secciones, columnas, timelines, barras de progreso |
| `06-pixel-art.ts` | Sprites, canvas personalizado, gradient rects con dither, transforms (flip/rotate) |
| `07-animations.ts` | typewriter, fadeIn/Out, slide, pulse, wave, glitch, reveal |
| `08-loaders.ts` | Estilos de spinner, progreso animado, tareas jerárquicas, cuenta regresiva |
| `09-themes.ts` | Los 8 temas integrados, listeners, registro de temas personalizados, aislamiento por instancia |
| `10-everything.ts` | Showcase completo — cada módulo ejercitado en un demo cohesivo |
| `all-in-one.mjs` | Demo completo en **ESM** (JS puro con `import`) — sin necesidad de TypeScript |
| `all-in-one.cjs` | Demo completo en **CommonJS** (JS puro con `require`) — sin necesidad de TypeScript |

Ejecuta cualquier ejemplo con:
```bash
# Ejemplos en TypeScript
npx tsx examples/10-everything.ts

# JS puro — ESM
node examples/all-in-one.mjs

# JS puro — CommonJS
node examples/all-in-one.cjs
```

---

## 🎯 Casos de uso

- **Instaladores y scaffolders CLI** — hermosa experiencia de primer arranque (estilo create-react-app, create-next-app)
- **Herramientas DevOps** — dashboards de deployment, pipelines de build, monitores de salud
- **Dev experience** — mejores test runners, output de lint, formateo de errores
- **Prompts interactivos** — menús, confirmaciones, wizards multi-select
- **Exploración de datos** — tablas, árboles, charts para workflows terminal-first
- **Reportes de estado** — progreso en tiempo real, orquestación multi-tarea
- **Intros ASCII** — launchers de juego, splash screens, banners de login

---

## ⚙️ Configuración

La config global afecta cada módulo que la respeta (colores, temas, velocidad de animación, etc.):

```js
import { configure, getConfig, withConfig, onConfigKeyChange } from 'ansimax';

configure({
  colorMode:      'auto',     // 'none' | 'basic' | '256' | 'truecolor' | 'auto'
  animationSpeed: 'normal',   // 'slow' | 'normal' | 'fast' | 'instant'
  theme:          'dracula',  // cualquier tema registrado
  reducedMotion:  false,
});

// Escuchar cambios (por-key — evita disparos excesivos)
const off = onConfigKeyChange('theme', (nuevo, anterior) => {
  console.log(`Tema: ${anterior} → ${nuevo}`);
});

// Override temporal + restauración automática al completar o lanzar
await withConfig({ animationSpeed: 'fast' }, async () => {
  // ...tu código en modo fast aquí...
});

// Modo strict captura typos en config
// configure({ unknwnKey: 'x' }, { strict: true });  // lanza RangeError
```

---

## ⚠️ Códigos de error

Varias funciones de ansimax lanzan `Error` / `TypeError` / `RangeError` para inputs inválidos.
Hacer `catch` por código de error es la forma **estable y recomendada** para manejarlos programáticamente — el texto del mensaje puede cambiar, pero los valores `.code` están garantizados como semver-estables.

```js
import { themes, ascii, parseFiglet } from 'ansimax';

try {
  themes.use('tema-inexistente');
} catch (e) {
  if (e.code === 'ANSIMAX_UNKNOWN_THEME') {
    themes.use('dracula');  // fallback
  } else {
    throw e;  // re-lanzar errores inesperados
  }
}
```

### Todos los códigos de error

| Código | Lanzado por | Tipo | Cuándo |
|---|---|---|---|
| `ANSIMAX_INVALID_THEME` | `themes.register` | `TypeError` | El valor del tema no es un objeto plano |
| `ANSIMAX_INVALID_THEME_NAME` | `themes.register` | `TypeError` | El tema tiene `name` vacío o ausente |
| `ANSIMAX_UNKNOWN_THEME` | `themes.use` | `RangeError` | El nombre del tema solicitado no está registrado |
| `ANSIMAX_INVALID_FONT_NAME` | `ascii.registerFont` | `TypeError` | Nombre de fuente vacío o no string |
| `ANSIMAX_RESERVED_FONT_NAME` | `ascii.registerFont` | `Error` | Sobrescribir fuente built-in sin `{ force: true }` |
| `ANSIMAX_INVALID_FIGLET_INPUT` | `parseFiglet` | `TypeError` | Contenido `.flf` vacío o no string |
| `ANSIMAX_INVALID_FIGLET_HEADER` | `parseFiglet` | `TypeError` | La primera línea no es un header FIGfont válido |
| `ANSIMAX_INVALID_FIGLET_HEIGHT` | `parseFiglet` | `TypeError` | El header declara altura cero o negativa |

---

## 🧩 Paquetes del ecosistema

El **ecosistema ansimax** se estructura en dos niveles — paquetes companion que extienden el core, y evoluciones independientes que apuntan a diferentes plataformas.

### `@ansimax/*` — Paquetes companion

Paquetes con scope que extienden `ansimax` sin romper su promesa de cero dependencias. Cada uno se publica de forma independiente pero comparte la filosofía y nombrado de ansimax.

| Paquete | Estado | Descripción |
|---|:-:|---|
| `ansimax` | ✅ estable | Core de renderizado terminal. Cero dependencias. |
| `@ansimax/image` | 🟡 planeado | Cargador imagen-a-ASCII — PNG/JPEG/WebP desde archivo/buffer/URL |
| `@ansimax/cli` | 🟡 planeado | Binario standalone — `npx @ansimax/cli demo`, explorador de fuentes, conversor de imágenes |
| `@ansimax/fonts` | 🟡 planeado | 250+ fuentes figlet `.flf` pre-empacadas, listas para usar |
| `@ansimax/sprites` | 🔴 futuro | Librería curada de sprites (animales, iconos UI, diagramas técnicos) |
| `@ansimax/video` | 🔴 futuro | Extracción de frames de video → reproducción ASCII |
| `@ansimax/themes-extra` | 🔴 futuro | Pack de themes contribuidos por la comunidad |

**Cómo se conectan:**

```
                ┌─────────────────────────────┐
                │   ansimax  (cero deps)      │  ← core, siempre lo instalas
                │   • colors, ASCII, panels   │
                │   • types: PixelGrid, etc.  │
                └────────────┬────────────────┘
                             │ peer dependency
        ┌────────────────────┼────────────────────┐
        ▼                    ▼                    ▼
  @ansimax/image      @ansimax/cli         @ansimax/fonts
  (deps: jimp)        (binario)            (solo datos)
```

Cada companion declara `"ansimax": "^X.Y.Z"` como `peerDependency` — coordinado por semver, nunca duplicado, nunca desincronizado.

### `ansimax-*` — Evoluciones independientes

Proyectos standalone que se construyen **al lado de** ansimax para diferentes plataformas. No son companions — son identidades separadas con su propio scope y ciclo de release.

| Paquete | Estado | Descripción |
|---|:-:|---|
| `ansimax-native` | 🔴 futuro | **Reescritura Rust + TS** del hot path de renderizado. Performance nativa via napi-rs. Misma superficie de API que `ansimax`. |
| `ansimax-web` | 🔴 futuro | **Capa de renderizado para browser**. Conversión ANSI → HTML/CSS + renderizado a canvas. Para demos, sitios de docs, terminales web. |

**Sub-ecosistemas**: cada uno de estos puede tener sus propios sub-paquetes con scope (`@ansimax-native/image`, `@ansimax-web/canvas`, etc.) con el tiempo.

### ¿Por qué dos convenciones de nombrado?

Convención de la industria usada por muchos ecosistemas maduros (Babel, Vue, Webpack, etc.):

- **`@scope/*`** = "misma familia del proyecto, release coordinado, mismo equipo"
- **`name-*`** = "inspirado en / trabaja junto con, identidad independiente"

Al usar ambos, ansimax señala:
- El **core** (`ansimax`) se mantiene pequeño, cero-deps, enfocado en renderizado terminal
- El **ecosistema** (`@ansimax/*`) crece a su alrededor como extensiones opt-in
- Las **evoluciones** (`ansimax-native`, `ansimax-web`) exploran diferentes plataformas sin comprometer el core

> 💡 **Próximamente**: cuando se publiquen `@ansimax/image` o paquetes similares, esta sección incluirá enlaces. ¿Quieres que uno de estos se construya antes? [Abre un issue](https://github.com/Brashkie/ansimax/issues) para votar.

---

## 🛣️ Roadmap

Ansimax se está construyendo hacia una **plataforma completa de renderizado de terminal** — una respuesta nativa de Node a lo que los desarrolladores de Python obtienen de `rich` + `textual` combinados, con mejoras específicas de Node donde importa.

El roadmap apunta intencionalmente — y busca superar — gaps que ni siquiera librerías TUI maduras de Python han resuelto completamente: renderers live-diff, gradientes animados, protocolos de imágenes en terminal, y una verdadera capa reactiva.

### ✅ Fase 1 — Fundamento core
- [x] Motor de estilos — ANSI 16 / 256 / truecolor con fallback adaptativo
- [x] Helpers Hex + RGB con clamping y validación
- [x] Soporte `NO_COLOR` / `FORCE_COLOR` + auto-detección no-TTY
- [x] Integración de `AbortSignal` en animaciones y loaders
- [x] Stacking de estilos `compose()` con emisión single-reset
- [x] Caché LRU acotada de escapes (512 entradas, key packed-RGB)
- [x] Registro de presets personalizados (`registerPreset`, `listPresets`)

### ✅ Fase 2 — Motor de gradientes
- [x] Gradientes lineales (multi-stop)
- [x] Rainbow + 6 presets built-in
- [x] Gradientes radiales (en `gradientRect`)
- [x] Gradientes diagonales
- [x] Gradientes a ángulo arbitrario
- [x] Dithering Bayer 4×4 para transiciones tonales suaves; **Bayer 8×8** (`dither: 'bayer8'`) para control de banding más fino (v1.7.5)
- [x] UX single-stop (comportamiento estilo CSS)
- [x] **Gradientes animados** — flujo de color en el tiempo con `animateGradient()` (v1.2.0)
- [x] **Curvas de interpolación** — `linear` / `ease-in` / `ease-out` / `ease-in-out` / `cubic-bezier` / personalizado (v1.2.0)
- [x] **Gradientes cónicos** — barrido radial con `style: 'conic'` (v1.2.0)

### ✅ Fase 3 — Motor ASCII
- [x] Fuentes de bloque (`big`, `small`)
- [x] Banner con gradiente + alineación + coloreado por carácter
- [x] Dibujo de cajas (6 estilos de borde)
- [x] Divisores con variantes de estilo
- [x] Compositor de logos (gradiente + box wrapping)
- [x] Registro de fuentes personalizadas (`registerFont`, `hasFont`, `listFonts`)
- [x] API de stream (`ascii.stream()` con AbortSignal)
- [x] **Conversor Imagen → ASCII** — `ascii.fromImage()` con mapeo de luminancia (v1.2.5)
- [x] **Renderizado ASCII en color** — preserva colores de imagen con `color: true` (v1.2.5)
- [x] **Dithering de imágenes** — error diffusion Floyd-Steinberg (v1.2.5)
- [x] **7 algoritmos de dithering** — Floyd-Steinberg, Atkinson, JJN, Sierra (v1.6.2); Stucki, Burkes (v1.7.4); Sierra-Lite (v1.8.0)
- [x] **ASCII optimizado para rostros** — histogram stretching para retratos (v1.2.5)
- [x] **Soporte de fuentes figlet** — parser + renderer `.flf` (`parseFiglet` + `ascii.figletText`) (v1.2.5)
- [x] **Detección de bordes** — operador Sobel integrado en `fromImage` (v1.2.5, bonus)

### ✅ Fase 4 — Primitivas TUI
- [x] Tablas (filas irregulares, celdas multi-línea, conscientes de ANSI)
- [x] Cajas con múltiples estilos
- [x] Mensajes de estado + badges (con opción de borde)
- [x] Timelines con estados done/pending
- [x] Menús interactivos (single + multi-select)
- [x] Layout de columnas (overflow truncate/wrap)
- [x] **Wrap balanceado** — word wrap de mínima irregularidad (v1.6.2); **wrap con guionado** para palabras largas (`wrapAnsi(text, width, { hyphenate: true })`) (v1.7.7)
- [x] Secciones (cabeceras con gradiente, ancho automático)
- [x] Árboles (colapsables, max-depth, cycle-safe)
- [x] **Panels** — split layouts: `hsplit`, `vsplit` con alineación + anidamiento (v1.3.0)
- [x] **Pretty-printing JSON/YAML** — coloreado, depth-limit, cycle-safe (v1.3.0)
- [x] **Sistema de grid** — inspirado en CSS Grid: `colSpan`, `rowSpan` (mark-and-pack), `flow`, `cellWidth`/`cellHeight`, y template areas con `gridAreas` (v1.4.1–v1.4.4)
- [x] **Renderizado de Markdown** — headings (ATX + setext), listas (anidadas + task lists), code blocks, tablas, blockquotes, estilos inline, escapes CommonMark, autolinks, reference links, footnotes, bloques HTML (v1.4.0–v1.4.11)
- [x] **Registry de temas markdown** — paletas personalizadas con `registerMarkdownTheme` (v1.4.11)
- [x] **Syntax highlighting** — gramáticas integradas para JS/TS/JSON/Bash con aliases (v1.4.5)
- [x] **Layouts** — CSS Grid (`grid`/`gridAreas`) + flow estilo flexbox (`flex` con justify + grow, v1.4.7)
- [x] **Integración de logging** — createLogger con niveles, campos, child loggers, transports + shims console/pino/winston (v1.4.12)

### ✅ Fase 5 — Control de cursor y pantalla
- [x] Visibilidad de cursor, save/restore, posicionamiento, navegación por líneas
- [x] Limpieza de pantalla (línea, área, completa)
- [x] Cursor con conteo de referencias (calls superpuestas son seguras)
- [x] Restauración crash-safe (handlers de exit/SIGINT/SIGTERM)
- [x] Hyperlinks de terminal (OSC 8)
- [x] Título de ventana (OSC 2)
- [x] Bell (BEL)
- [x] **Managed alternate screen** — `createScreen` (alt buffer, guaranteed restore on crash) — TUI foundation (v1.7.0)

### ✅ Fase 6 — Motor de animaciones
- [x] Typewriter, fadeIn, fadeOut, slide, pulse, wave, glitch, reveal
- [x] Conscientes de `AbortSignal`
- [x] Modo `reducedMotion` para accesibilidad
- [x] Frame morph (interpolación texto → texto, descifrado cinematográfico)
- [x] `parallel()` con timeout
- [x] Propagación de signal a animaciones anidadas
- [x] **Librería de funciones easing** (31 easings estándar: cubic, elastic, bounce, back) (v1.3.5)
- [x] **Composición de animaciones** (DSL `parallel + sequence + delay`) (v1.5.0)
- [x] **Animaciones con física de spring** (estilo `react-spring`) (v1.5.0)
- [x] **Motor de tween** (interpolar cualquier tipo de valor) (v1.5.0)
- [x] **Tween spline por keyframes** — `keyframes` / `interpolateSpline` recorren N waypoints con un spline Catmull-Rom C¹ (velocidad continua en cada frame) (v1.7.3)

### ✅ Fase 7 — Ecosistema de progreso
- [x] Spinners (11 estilos) con color + AbortSignal
- [x] Barras de progreso animadas
- [x] Runners multi-tarea (secuencial + paralelo)
- [x] Cuentas regresivas
- [x] Manager multi-spinner (spinners concurrentes apilados)
- [x] Tareas jerárquicas (rollup padre + subtareas)
- [x] **Estimación live de ETA** — rolling average (v1.6.0); suavizado EMA (v1.6.5); suavizado por **regresión lineal** de mínimos cuadrados (`smoothing: 'linear'`) (v1.7.6)
- [x] **Refresh live con diff renderer** (sin flicker, solo redibujar líneas cambiadas) (v1.6.0)
- [x] **Grupos de progreso** (grupos con nombre y tema compartido) (v1.6.1)
- [x] **Medidores de throughput** (bytes/s, ops/s con unidades auto-escaladas) (v1.6.0)

### ✅ Fase 8 — Detección de capacidades
- [x] Detección de TTY (auto-desactivar en pipes/CI)
- [x] Soporte de env `NO_COLOR` / `FORCE_COLOR`
- [x] Detección de profundidad de color (16 / 256 / truecolor)
- [x] Detección de proveedor CI (GitHub Actions, CircleCI, GitLab, Buildkite, Drone, Travis)
- [x] Detección de programa de terminal (iTerm, vscode, WezTerm, Hyper, Apple_Terminal)
- [x] Detección de Windows Terminal (`WT_SESSION`)
- [x] **Detección de ancho Unicode** (CJK halfwidth/fullwidth, clusters de emoji, ZWJ) (v1.6.5)
- [x] **Detección de protocolos de imagen** (Sixel, imágenes inline de iTerm, protocolo de Kitty) (v1.6.4)
- [x] **Base de datos de capacidades de terminal** — `detectCapabilities()` un snapshot consolidado (TTY, CI + proveedor, colorDepth, programa, Windows Terminal, protocolo de imagen, aspecto de celda, **columns/rows** v1.9.0, **hyperlinks** v1.9.1); solo env, sin efectos secundarios (v1.8.1)
- [x] **Detección de hyperlinks** — `supportsHyperlinks()` reporta soporte de enlaces clicables OSC 8 (iTerm2, WezTerm, VS Code, kitty, VTE ≥ 0.50, Windows Terminal); solo env (v1.9.1)
- [x] **Detección de métricas de fuente** — relación de aspecto de celda (`cellAspectRatio`, `aspectScale`) para layouts sub-celda pixel-accurate; sobreescribible, por defecto el casi-universal 0.5 (v1.7.1)

### ✅ Fase 9 — Renderizado avanzado
- [x] Canvas dirty-rectangle (solo redibujar píxeles cambiados)
- [x] Cachés LRU acotadas (escape sequences, render cache, ANSI cache)
- [x] Timing con corrección de drift (animaciones permanecen pegadas al reloj)
- [x] **Diff renderer** — nivel de línea (`diffLines`, v1.6.0), **nivel de columna** `diffRow` con costo en bytes ANSI (v1.7.7), y **`renderFrame`** que emite el ANSI mínimo (cursor-move + runs) para una transición de frame completa (v1.8.0)
- [x] **Buffer virtual** — `createScreenBuffer` compone el frame fuera de pantalla; `renderFrame` lo vuelca a stdout con damage-tracking (v1.8.0)
- [x] **Z-index / layering** — `compositeLayers` aplana capas por prioridad z con transparencia por celda (popups sobre un fondo) (v1.8.1)
- [x] **Soporte de eventos de mouse** — `parseMouse` decodifica el protocolo SGR (botón, drag, rueda, modificadores, coords 1-based) (v1.9.0)
- [x] **Abstracción de eventos de teclado** — `parseKey` normaliza flechas, modificadores (Ctrl/Alt/Shift), teclas de función/navegación y códigos Ctrl-letra en `{ name, ctrl, meta, shift }` (v1.9.0); **`matchKey`** compara un evento contra un atajo tipo `'ctrl+c'` / `'shift+tab'` (v1.9.1)
- [x] **Decodificación de chunks multi-secuencia** — `splitSequences` tokeniza un chunk crudo de stdin sin pérdida (los reportes de mouse y los code points astrales quedan enteros); `parseKeys` decodifica todas las teclas que contiene (v1.9.3)
- [x] **Dispatcher de atajos** — `createKeymap()` asocia atajos a handlers, con dedup canónico y match exacto de modificadores; `handle` devuelve `false` para que las teclas no mapeadas pasen como texto (v1.9.3)
- [x] **Framework TUI completo** — `createApp`: un árbol de componentes reactivo sobre las piezas de arriba. `signal` / `computed` / `effect` rastrean dependencias observando las lecturas, así que las dependencias del frame son lo que leen las vistas y una escritura programa exactamente un redibujado — una derivación cuyo resultado no cambió detiene la propagación. `layoutTree` acomoda los nodos en filas o columnas y registra un rectángulo por nodo, que es lo que hace posible el orden de foco con Tab y el hit-testing del mouse; cada redibujado pasa por `renderFrame`, así que un frame que cambió una fila emite una fila. El I/O se inyecta y la librería nunca llama `process.exit` (v1.10.2)

### ✅ Fase 10 — Charts de terminal
- [x] Barras (horizontal + vertical, agrupadas, apiladas) — **`barChart`**: vertical/horizontal × agrupadas/apiladas, precisión sub-celda con octavos de bloque, etiquetas centradas y leyenda; las series apiladas se sombrean `█▓▒░` para leerse sin color (v1.10.0)
- [x] Líneas (con braille para resolución sub-carácter) — `lineChart`, sub-pixel 8×, multi-serie, color por cobertura de celda (v1.7.1); **anti-aliasing Xiaolin Wu** vía `antialias` — pesos fraccionales de borde proyectados sobre la cobertura (v1.7.2)
- [x] Sparklines (mini-charts inline para status bars) (v1.6.6)
- [x] **Áreas** — `areaChart`: relleno hasta la curva con octavos de bloque, remuestreo a cualquier ancho, la fracción de fila llega al `colorFn` para un gradiente vertical en una línea (v1.10.0)
- [x] **Heatmaps** — `heatmap`: cualquier grid 2D, filas desiguales y huecos, ramp personalizable, etiquetas de fila, la fracción de celda llega al `colorFn`; cada paso del ramp se ensancha una vez en lugar de por celda (1.66x) (v1.10.0)
- [x] **Pie / donut** — `pieChart`: ángulos por `atan2` en sentido horario desde las 12, distancia horizontal dividida por el aspecto de celda para que el círculo se vea redondo, carácter propio por porción, leyenda con porcentajes (v1.10.0)
- [x] **Scatter plots** — `scatterPlot`: canvas braille a 2×4 sub-celdas, una celda carga hasta 8 puntos; marcador plano opcional, la cobertura de puntos llega al `colorFn` (v1.10.0)
- [x] **Box plots / candlestick** — `boxPlot` + `boxStats` (resumen de cinco números con cuartiles interpolados) y `candlestick` (cuerpo entre apertura y cierre, mecha a los extremos, regla doji, hooks de color up/down separados) (v1.10.0)
- [x] **Streaming en tiempo real** — `createStreamChart`: ventana móvil acotada con `push`/`pushAll`/`clear` encadenables, auto-escala a la ventana o escala fija, renderizado como área o barras (v1.10.0)
- [x] **Compositor de plots** — `composePlots`: paneles en grid con títulos, alineados a un ancho común descontando los escapes ANSI, así los charts con color cuadran con los planos (v1.10.0)

### ✅ Fase 11 — Formularios e input

**Filosofía:** cada prompt recibe su I/O por opciones y resuelve una promesa.
La librería **nunca llama a `process.exit()`** — Ctrl+C resuelve el centinela
`PROMPT_CANCELLED`, así que quien llama decide qué significa cancelar. El modo
raw, el listener de teclas, el redibujado consciente del wrap y el teardown
viven en un único núcleo de sesión: hay un solo lugar donde una terminal podría
quedarse sin cursor, y un solo lugar que lo arregla. Sin TTY cada prompt
resuelve su default en vez de colgarse, así el mismo script corre en CI.

- [x] **Matcher fuzzy** — Levenshtein bit-paralelo de Myers (`fuzzyDistance`, `fuzzyMatch`, `fuzzyScore`, `fuzzySearch`); tolerante a typos, búsqueda de subcadena sin anclaje, `O(m·⌈n/32⌉)`, cero deps (v1.7.2)
- [x] **Prompts de texto** — `textPrompt`: editor de línea completo sobre **code points** (así un emoji se borra como un solo carácter), teclas de shell (`←`/`→`, Home/End, Ctrl+A/E/U/K/W), `placeholder` e `history` recorrido con las flechas. El autocomplete usa el motor fuzzy de v1.7.2 con el presupuesto de errores escalado al largo de la consulta — una consulta de 3 caracteres se compara exacta, y `comit` igual encuentra `commit` (v1.10.0)
- [x] **Prompts de password** — `passwordPrompt`: `mask` configurable (vacío oculta el largo), ronda `confirm` opcional que exige coincidencia, y medidor de fortaleza en vivo. `passwordStrength` puntúa con `log2(pool) · min(largo, distintos · 2)` — repetir un carácter no compra entropía que no aporta — y devuelve los bits, una etiqueta y el único cambio que más ayudaría (v1.10.0)
- [x] **Diálogos de confirmación** — `confirmPrompt`: flechas/Tab/Espacio para cambiar, Enter toma el lado resaltado, `y`/`n` (o la primera letra de etiquetas propias) responden de inmediato — y `deliberate: true` quita los atajos, para que una acción destructiva no sea una tecla suelta (v1.10.0)
- [x] **Input numérico** — `numberPrompt`: `min`/`max`/`step`/`integer`, las flechas empujan el valor, y los caracteres no numéricos se rechazan en la tecla, no al enviar. Un campo vacío empuja hasta el mínimo, no desde cero (`Number('')` es `0`, lo que dejaría al usuario a una tecla de donde espera) (v1.10.0)
- [x] **Pickers de fecha/hora** — `datePrompt`: grid del mes con flechas para días y semanas, PageUp/PageDown para meses, Shift para años, `t` para hoy, `weekStart`, nombres de días y meses localizables. Toda la aritmética es consciente del calendario: 31 ene + 1 mes es 28/29 feb y nunca 3 mar; los días fuera de rango se atenúan y el cursor **rechaza** el movimiento en lugar de deslizarse a otro día. `time: true` agrega un reloj en Tab (v1.10.0)
- [x] **Picker de archivos** — `filePrompt`: el listador de directorios es **inyectable**, así lo que se navega puede ser un archivo comprimido, un bucket o un host remoto, y `node:fs` es solo un fallback perezoso. Filtro fuzzy al escribir, directorios primero, tamaños legibles, `directories: true` para elegir carpeta, y un `filter` de archivos que nunca oculta el camino por el árbol (v1.10.0)
- [x] **Compositor de formularios** — `formPrompt`: unión discriminada de los seis tipos de campo, respuestas indexadas por `name`, predicados `when` para campos condicionales (un campo que deja de aplicar descarta su respuesta vieja), validación por campo, y una línea `✔ etiqueta valor` por respuesta con los passwords mascarados (v1.10.0)
- [x] **Flujos de wizard** — `wizardPrompt`: pasos con título propio y condiciones `when`, respuestas que se acumulan para que un paso posterior dependa de uno anterior, y una barra de progreso del flujo. **Shift+Tab retrocede**, re-ejecutando el campo anterior con lo que había respondido — y aterriza en el último campo realmente *mostrado*, no en el índice previo, así un campo salteado nunca es un lugar al que mandar al usuario (v1.10.0)

### ✅ Fase 12 — Imagen y media

**Filosofía:** ansimax renderiza imágenes con métodos *universales y propios*
que funcionan en cualquier terminal — nunca dependiendo de un protocolo
propietario. Kitty/iTerm/Sixel se tratan como *detección* (Fase 8); emitirlos
es opcional y queda en manos de quien llama. `renderImageAuto` ya elige
automáticamente el mejor método portable.

- [x] **Auto-render universal** — `renderImageAuto` elige half-blocks (con color) o ASCII (sin color) según la capacidad detectada (v1.6.7)
- [x] **Renderizado con half-blocks** — `▀`/`▄` con color de fondo y de frente, doble resolución vertical, en cualquier terminal truecolor
- [x] **Cuantización perceptual** — `rgbTo256Perceptual` / `nearestPerceptual` por ΔE de Oklab (mata el banding frente a L2 en RGB) (v1.7.0)
- [x] **Dithering de color perceptual** — `ditherColor` difunde el error hacia una paleta eligiendo por ΔE de Oklab, sobre cualquiera de los 6 kernels (v1.7.4)
- [x] **Paleta adaptativa** — `medianCutPalette`: median cut de Heckbert con los cortes en Oklab y mediana ponderada por píxeles, más `createPaletteMapper` para mapear una imagen sin reconvertir la paleta en cada píxel (v1.10.0)
- [x] **Encoder Sixel** — `encodeSixel` / `encodeSixelDetailed`: paleta derivada por median cut en Oklab (o suministrada, para que una animación comparta una sola), mapeo con dithering opcional, transparencia, RLE, una pasada por color y banda de seis filas. Verificado decodificando 400 imágenes aleatorias con un decoder Sixel externo — cada píxel volvió exactamente como la entrada de paleta que el encoder eligió (v1.10.0)
- [x] **Decode PNG/JPEG → pixel grid** — `decodePNG` (todas las formas no animadas: tipos de color 0/2/3/4/6, profundidades de 1 a 16 bits, `tRNS`, entrelazado Adam7) y `decodeJPEG` (baseline secuencial, cualquier factor de submuestreo, intervalos de restart, gris/YCbCr/CMYK/YCCK, croma interpolado). Más `encodePNG`, sobre un DEFLATE propio. Verificado contra libjpeg, Pillow, pngjs y UPNG (v1.10.0)
- [x] **DEFLATE / zlib propios** — `deflate` / `inflate` / `crc32` / `adler32` (RFC 1950 y 1951): LZ77 sobre cadena hash, Huffman fijo y dinámico, y los límites de bloque elegidos midiendo en vez de adivinando. Comprime igual o mejor que zlib nivel 6 en todo el corpus; 2.500 entradas aleatorias validadas en ambos sentidos contra `node:zlib` (v1.10.0)
- [x] **Generación de códigos QR** — `encodeQR` / `renderQR` / `qrCapacity`: las 40 versiones, los 4 niveles ECC, modos numérico/alfanumérico/byte UTF-8, interleaving de bloques, todos los patrones de función, format y version info (BCH), y las 8 máscaras puntuadas con las reglas de penalización del estándar. Renderizado con half-blocks, así que el símbolo mide la mitad de alto que de ancho. Construido sobre la capa Reed-Solomon de v1.7.5; verificado decodificando cada símbolo con un decoder externo y comparando matrices módulo a módulo contra una referencia (v1.10.0)
- [x] **Generación de códigos de barras** — `encodeCode128` (los tres code sets con cambio automático y shifts, FNC1–FNC4, checksum mod 103) y `encodeEAN13` (primer dígito en la tabla de paridad, dígito de control), más `renderBarcode`. Los 107 patrones de Code 128 comparados contra un encoder de referencia, y 4.000 payloads aleatorios ida y vuelta por un decoder independiente con el mismo ancho en módulos (v1.10.0)
- [x] **Encoders iTerm2 / Kitty** — `encodeKittyImage` (RGB/RGBA crudo o PNG, troceado base64 de 4096 bytes) y `encodeITerm2Image` (OSC 1337, passthrough de tmux opcional), sobre un `base64Encode` propio. **Siguen siendo opt-in: `renderImageAuto` nunca emite un protocolo propietario** (v1.10.0)

### 🟡 Fase 13 — Sistema de plugins
- [x] **Ordenamiento del pipeline** — `topoSort` / `tryTopoSort` (algoritmo de Kahn): orden de etapas determinista + error de ciclo accionable que nombra el bucle (v1.7.6)
- [x] **Pipeline de plugins** — `createPipeline`: registra etapas con nombre y deps `after`, las ejecuta en orden de dependencias pasando el valor (sync o async) (v1.8.0)
- [ ] API de plugins para componentes personalizados
- [ ] Marketplace de temas
- [ ] Registro de fuentes personalizadas vía paquetes npm
- [ ] Registro de animaciones de la comunidad
- [ ] Interfaz de proveedor de capabilities (plug-in para detectores propios)
- [ ] Plugins de renderer (cambiar stdout por cualquier writable stream)

### 🔴 Fase 14 — Capa reactiva (framework TUI)
- [ ] **Ciclo de vida de componentes** (hooks mount/unmount/update)
- [ ] **Estado reactivo** (auto re-render al cambiar data, signals o hooks)
- [ ] **Diffing de Virtual DOM** (updates a nivel de línea)
- [ ] **Event bus** (comunicación entre componentes)
- [ ] **Loop de aplicación** (árbol de render único con ciclo de vida completo)
- [ ] **Routing** (apps multi-pantalla con historial)
- [ ] **Integración DevTools** (inspector de árbol de componentes, mark de nodos cambiados)
- [ ] **CSS-in-TS styling** (estilos con scope por componente)

### 🔵 Fase 15 — Pipeline de estilos AXSS / AXB (ecosistema)

Un lenguaje de hojas de estilo dedicado para interfaces de terminal
(**AXSS** — *Ansi eXtended Style Sheets*) que compila a un formato binario
portable (**AXB** — *Ansi Binary*) consumido por `ansimax-native`. El diseño
está **congelado**; la implementación espera a `ansimax-native` (todavía no
hay motor que consuma AXB, así que deliberadamente no se apresura).

- [ ] **Lenguaje AXSS** — hojas de estilo de terminal de alto nivel (`Button { color: yellow; padding: 1 2; }`) con selectores de tipo / id / multi-clase / estado
- [ ] **Formato binario AXB** — bytecode portable, versionado, little-endian; magic + versión de formato + versión mínima de motor + CRC; secciones extensibles
- [ ] **Modelo declarativo** — AXB describe *el estado por selector*, no instrucciones imperativas; el motor decide cuándo aplica cada estado
- [ ] **Cascada y especificidad en compilación** — resueltas por el compilador (`id > clase > tipo`, empate → gana la última regla); el runtime recibe `StyleState`s ya aplanados
- [ ] **Tablas de IDs estables** — `PropertyId` / `StateId` / `ColorKind` son parte de la especificación con valores explícitos, nunca reordenados ni reciclados
- [ ] **Codificación de color** — tri-forma named / ANSI-256 / RGB con un byte discriminante
- [ ] **`ansimax axb inspect`** — un disassembler/depurador que nace junto al compilador (con metadata de debug opcional: `background: BLUE ← heredado de Button`)
- [ ] **Múltiples frontends** (después) — CSS / TOML / YAML / JSON / XML produciendo todos el mismo AST → el mismo AXB, haciendo de AXB el formato universal del motor

> **Nota:** AXSS es el frontend legible por humanos; AXB es el binario compacto
> que consume el motor. `.axb` es *bytecode* — de bajo nivel respecto a AXSS,
> pero de alto nivel respecto al hardware (más cerca de WASM/SPIR-V que del
> código máquina). Está diseñado para distribuirse junto a tu aplicación, como
> un shader compilado.

**Leyenda:** ✅ Completo · 🟡 Parcial · 🔴 Planeado · 🔵 Diseñado (esperando `ansimax-native`)

---

## 🧪 Testing

```bash
npm test              # Correr los 4.175 tests
npm run test:watch    # Modo watch
npm run test:coverage # Reporte de cobertura
```

Cobertura (a v1.10.2):

| Métrica | Score |
|---|:-:|
| **Statements** | 100% |
| **Branches** | ~97% |
| **Functions** | 100% |
| **Lines** | 100% |
| **Tests totales** | **4.175** |
| **Test suites** | 47 |
| **Matrix CI** | Node 18, 20, 22 |
| **Plataformas probadas** | Linux, macOS, Windows |

---

## 🧰 Desarrollo

Ansimax usa [Biome](https://biomejs.dev) para linting — una sola herramienta en
Rust en lugar de ESLint + Prettier, y el mismo comando en local y en CI.

```bash
npm ci                # Instalar (cero deps de runtime, solo dev)

npm run lint          # Lint con Biome
npm run lint:fix      # Lint aplicando fixes seguros
npm run ci            # Exactamente lo que corre el CI
npm run typecheck     # tsc --noEmit
npm test              # Jest
npm run build         # tsup → dist/ (CJS + ESM + .d.ts)
npm run bench         # Benchmark de las rutas calientes
```

### Benchmarks

El rendimiento es un objetivo de diseño, así que se mide en lugar de suponerse:

```bash
npm run bench                  # tabla de µs/op y ops/sec
npm run bench -- --save        # graba bench/baseline.json
npm run bench -- --check       # falla si hay regresión > 1.5x
npm run bench -- --filter=wrap # solo un área
```

Cero dependencias, como la librería. El harness impone las dos reglas que hacen
que una medición en JavaScript signifique algo: los resultados se **consumen**,
o V8 elimina el trabajo que mides, y los inputs **rotan** entre 16 variantes, o
V8 saca la llamada pura del bucle y acabas midiendo una sola llamada amortizada
entre N iteraciones. Las dos cosas dieron números falsos mientras se medía v1.9.4.

El CI publica la tabla en el summary y el JSON como artifact, pero no bloquea
con ella: `bench/baseline.json` se graba en una máquina de desarrollo y los
tiempos absolutos de un runner compartido difieren lo suficiente como para que
`--check` falle por ruido. Usa `--check` en local contra tu propio baseline.

El **formatter de Biome está desactivado a propósito** en `biome.json`:
activarlo reformatearía casi todos los archivos de golpe. La configuración ya
está puesta (2 espacios, comillas simples, punto y coma, 100 columnas) — cambia
`formatter.enabled` a `true` y corre `npm run format` cuando quieras dar el salto.

### Publicar una versión

Las releases se **disparan por tag** — nada se publica desde una laptop:

```bash
npm version patch          # sube package.json + crea el tag v*
git push --follow-tags     # ← esto publica
```

Hacer push de un tag `v*.*.*` ejecuta [`release.yml`](.github/workflows/release.yml),
que verifica que el tag coincida con `package.json`, corre lint + typecheck +
tests + build, publica en npm y abre el GitHub Release.

El publish se autentica con el secret `NPM_TOKEN` del repositorio. Como npm
revocó todos los tokens classic el 2025-12-09, tiene que ser un **granular
access token** con *Bypass 2FA* activado — y los tokens de escritura caducan a
los **90 días**, así que un `E401` al publicar casi siempre significa que el
token venció. Cada release sigue llevando una **attestation de provenance**
firmada (`--provenance`) que enlaza el paquete con el commit y el workflow
exactos que lo construyeron.

Se pueden eliminar los tokens pasando a
[npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) (OIDC):
sin secret y sin caducidad. Ver los comentarios al inicio de `release.yml`.

---

## 🛠️ Requisitos

- **Node.js** ≥ 18
- **TypeScript** ≥ 5.0 (para consumo tipado — opcional)
- **Terminal** con soporte truecolor recomendado (Windows Terminal, iTerm2, WezTerm, Kitty, xterm moderno). Degrada gracefully a 256 / 16 / sin-color.

---

## 🏗️ Estructura del proyecto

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
│   ├── diff/           Line and intra-row damage diffing
│   ├── ecc/            Reed-Solomon over GF(2^8)
│   ├── frames/         Sequenced playback + live renderer + morph
│   ├── fuzzy/          Myers bit-parallel Levenshtein + adaptive prefilter
│   ├── images/         Sprites, canvas, dithering, PNG, JPEG, protocols
│   ├── input/          Key/mouse sequence parsing + keymap dispatch
│   ├── json/           Pretty-printer with cycle handling
│   ├── loaders/        Spinners, progress, tasks, meters, ETA
│   ├── logger/         Levelled logger with themed output
│   ├── markdown/       Terminal markdown + syntax highlighting
│   ├── panels/         Split layouts
│   ├── pipeline/       Plugin stages run in dependency order
│   ├── prompts/        Text, password, number, confirm, date, file, forms
│   ├── qr/             QR encoder (all 40 versions, 4 ECC levels, 8 masks)
│   ├── screen/         Cursor and screen control
│   ├── sixel/          Sixel encoder (the open DEC inline-image format)
│   ├── themes/         Theme system + 8 built-ins
│   ├── trees/          Tree builder + algorithms
│   ├── tui/            Signals reactivas + árbol de componentes + loop de app
│   ├── tween/          Easings, springs, timelines
│   ├── utils/          ANSI primitives, width machinery, math toolkit
│   └── configure.ts    Global config + subscribers
├── bench/              Harness de benchmark sin dependencias + baseline
├── examples/           24 ejemplos (TS) + 2 (JS — ESM y CJS)
└── src/__tests__/      47 suites de test, 4.175 tests
```

---

## 📝 Changelog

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
qr.version;  // → 3
qr.size;     // → 29   (version * 4 + 17)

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
t.formatted();             // "1.5s"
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
isHighlightSupported('rust');            // false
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

Ver [CHANGELOG.md](CHANGELOG.md) para el historial completo de versiones con desglose por módulo.

### v1.0.0 — Release inicial

- Módulos core: `color`, `animate`, `ascii`, `loader`, `frames`, `components`, `themes`, `images`, `configure`
- Tipos TypeScript exportados, build dual ESM + CJS
- Renderizado de color adaptativo (detección NO_COLOR / FORCE_COLOR / TTY)
- Soporte de `AbortSignal` en todas las APIs bloqueantes
- 750+ tests, 85%+ cobertura

---

## 🤝 Contribuir

¡Las contribuciones son bienvenidas! Áreas donde la ayuda es especialmente apreciada:

- Nuevos presets de animación (easings, física spring)
- Fuentes ASCII adicionales (parser de figlet `.flf`)
- Entradas en la base de capacidades de terminal
- Traducciones (fr, de, ja, ...)
- Apps de ejemplo del mundo real
- Implementaciones de charts (Fase 10)

Por favor lee [CONTRIBUTING.md](.github/CONTRIBUTING.md) para las guías.

---

## 🐛 Reportar issues

¿Encontraste un bug? ¿Tienes una sugerencia? [Abre un issue](https://github.com/Brashkie/ansimax/issues/new).

Para divulgaciones de seguridad, envía un email a [security@brashkie.dev](mailto:security@brashkie.dev) en lugar de abrir un issue público.

---

## ⭐ Apoyo

Si Ansimax te ahorra tiempo, por favor dale estrella al repo en [GitHub](https://github.com/Brashkie/ansimax) — ayuda al proyecto a crecer y acelera el roadmap.

---

## 👨‍💻 Autor

**Brashkie** · [@Brashkie](https://github.com/Brashkie)

---

## 🎬 Showcase completo

<div align="center">

<img src="media/all-ansimax.gif" alt="Showcase completo de Ansimax — todo en acción" width="720"/>

_Todas las funciones en acción — typewriter, gradientes, banners ASCII, árboles, tablas, spinners, temas y pixel art_

</div>

---

## 📜 Licencia

[Apache License 2.0](LICENSE) © 2026 Brashkie

Ansimax está licenciada bajo **Apache License, Version 2.0** — una licencia permisiva que permite uso comercial, modificación, distribución, e incluye un grant explícito de patentes. Ver el archivo [LICENSE](LICENSE) para el texto completo.

---

**Keywords:** cli, terminal, ansi, colors, gradients, animation, spinner, ascii, ascii-art, pixel-art, progress-bar, loader, components, table, banner, theme, tree, trees, tui, typescript, nodejs, zero-dependencies, chalk, ora, boxen, figlet, inquirer

---

<div align="center">

**Construido con ❤️ y TypeScript**

Si Ansimax te ayuda a hacer mejores CLIs, ¡dale ⭐ en [GitHub](https://github.com/Brashkie/ansimax)!

</div>

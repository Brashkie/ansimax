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
[![Tests](https://img.shields.io/badge/tests-4365%20passing-brightgreen.svg?style=flat-square)](#testing)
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
| **Cobertura de tests** | ~95% | parcial | parcial | parcial | parcial | parcial | parcial | parcial | **100% (4.365 tests)** |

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
- 📐 **Layout por restricciones** — `createSolver`: el simplex incremental de Cassowary con fuerzas required / strong / medium / weak. Declarás relaciones entre tamaños y el solver encuentra la asignación; `edit` + `suggest` hacen de un resize unos pocos pivots. `solveSizes` es el atajo de una llamada para una tira de paneles
- 🧩 **Plugins** — `createRegistry` para aportes validados y con namespaces (temas, fuentes, animaciones); `applyPlugin` para cargar un objeto plano que exporta un paquete y `remove()` para sacarlo; `registerCapabilityProvider` para enchufar un detector delante de la detección de terminal; `streamRenderer` / `stringRenderer` para que la salida sea un parámetro
- 🧬 **Framework TUI** — `createApp`: un árbol de componentes reactivo. `signal` / `computed` / `effect` descubren sus dependencias observando las lecturas, así que una escritura redibuja exactamente lo que debe; un árbol de nodos con un rectángulo cada uno da el orden de foco con Tab y el hit-testing del mouse. La I/O se inyecta y nunca llama `process.exit`
- 🛠️ **Utils** — Primitivas ANSI, control del cursor, hyperlinks de terminal (OSC 8), `setTitle`, `safeJson`, `onResize`, debounce/throttle/memoize

---

## 📸 Showcase

Cada característica con su captura y un ejemplo ejecutable — colores y
gradientes, banners ASCII, cajas, tablas, árboles, spinners y progreso,
charts, diffs, markdown, imágenes, QR y códigos de barras, prompts y el
framework TUI — está en **[el showcase](https://github.com/Brashkie/ansimax/blob/main/docs/gallery.es.md)**.

Cada bloque de código de ahí se ejecuta antes de cada release, así que se
puede copiar sin miedo.

## 📖 Documentación

La carpeta [`docs/`](./docs) contiene ejemplos completos para cada módulo:

| Documento | Descripción |
|---|---|
| [`docs/README.md`](./docs/README.md) | Índice de documentación — empieza aquí |
| [`docs/examples-ts.md`](./docs/examples-ts.md) | 33 ejemplos en TypeScript (3 por módulo × 11 módulos) |
| [`docs/examples-mjs.md`](./docs/examples-mjs.md) | 33 ejemplos en JavaScript ESM |
| [`docs/examples-cjs.md`](./docs/examples-cjs.md) | 33 ejemplos en JavaScript CommonJS |
| [`docs/showcase.md`](./docs/gallery.md) | App completa que combina todos los módulos |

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

| | # | Fase | Hechos |
|:-:|:-:|---|:-:|
| ✅ | **1** | Fundamento core | 7/7 |
| ✅ | **2** | Motor de gradientes | 10/10 |
| ✅ | **3** | Motor ASCII | 14/14 |
| ✅ | **4** | Primitivas TUI | 18/18 |
| ✅ | **5** | Control de cursor y pantalla | 8/8 |
| ✅ | **6** | Motor de animaciones | 11/11 |
| ✅ | **7** | Ecosistema de progreso | 10/10 |
| ✅ | **8** | Detección de capacidades | 11/11 |
| ✅ | **9** | Renderizado avanzado | 11/11 |
| ✅ | **10** | Charts de terminal | 10/10 |
| ✅ | **11** | Formularios e input | 9/9 |
| ✅ | **12** | Imagen y media | 11/11 |
| 🟡 | **13** | Sistema de plugins | 7/8 |
| 🟡 | **14** | Capa de reactividad (framework TUI) | 4/8 |
| 🔵 | **15** | Pipeline de estilos AXSS / AXB (ecosistema) | 0/8 |

Cada ítem, con lo que abarca y la versión en que salió, está en
**[el roadmap completo](https://github.com/Brashkie/ansimax/blob/main/docs/roadmap.es.md)**.

## 🧪 Testing

```bash
npm test              # Correr los 4.365 tests
npm run test:watch    # Modo watch
npm run test:coverage # Reporte de cobertura
```

Cobertura (a v1.10.3):

| Métrica | Score |
|---|:-:|
| **Statements** | 100% |
| **Branches** | ~97% |
| **Functions** | 100% |
| **Lines** | 100% |
| **Tests totales** | **4.365** |
| **Test suites** | 50 |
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
│   ├── plugins/        Registros de aportes + proveedores de capacidades + renderers
│   ├── prompts/        Text, password, number, confirm, date, file, forms
│   ├── qr/             QR encoder (all 40 versions, 4 ECC levels, 8 masks)
│   ├── screen/         Cursor and screen control
│   ├── solver/         Solver de restricciones Cassowary + dimensionado de paneles
│   ├── sixel/          Sixel encoder (the open DEC inline-image format)
│   ├── themes/         Theme system + 8 built-ins
│   ├── trees/          Tree builder + algorithms
│   ├── tui/            Signals reactivas + árbol de componentes + loop de app
│   ├── tween/          Easings, springs, timelines
│   ├── utils/          ANSI primitives, width machinery, math toolkit
│   └── configure.ts    Global config + subscribers
├── bench/              Harness de benchmark sin dependencias + baseline
├── examples/           24 ejemplos (TS) + 2 (JS — ESM y CJS)
└── src/__tests__/      50 suites de test, 4.365 tests
```

---

## 📝 Changelog

Abajo va el release más reciente. Todos los anteriores, con los ejemplos que
vinieron con cada uno, están en **[las notas de release](https://github.com/Brashkie/ansimax/blob/main/docs/release-notes.es.md)**; el
historial escueto está en **[CHANGELOG.md](https://github.com/Brashkie/ansimax/blob/main/CHANGELOG.md)**.

### v1.10.3 — Fase 9 afilada, Fase 13 casi cerrada

- 📐 **Fase 14: un solver de restricciones** — `createSolver` es Cassowary, el
  simplex incremental que usa Auto Layout de Apple, y el ítem más difícil del
  catálogo de algoritmos de este proyecto. Declarás relaciones entre tamaños
  (`a == b`, `sidebar >= 20`, `left == total × 0.3`) con fuerzas required /
  strong / medium / weak, y el solver encuentra la asignación que cumple todas
  las obligatorias y se aparta de las blandas en proporción a cuánto tiran.
  `edit` + `suggest` hacen de un resize unos pocos pivots en lugar de resolver
  de nuevo, y `solveSizes` es el atajo de una llamada para una tira de paneles.
  **Validado contra una búsqueda por fuerza bruta sobre el mismo programa
  lineal** — 120 sistemas aleatorios, el óptimo real en todos — más el caso
  canónico del punto medio, el límite de fuerzas fijado en sus dos lados,
  independencia del orden desde cuatro órdenes de inserción, y 300 sistemas
  aleatorios verificando que ninguna restricción obligatoria se viole nunca
- 🐛 **Corregido: `renderFrame` ubicaba en la columna equivocada todo run
  después de un glifo ancho** — presente desde v1.8.0, no nuevo de acá. La
  columna de un edit es un índice sobre los caracteres de la fila, y una
  terminal avanza por lo *ancho que dibuja* un glifo, así que un ideograma CJK
  o un emoji corría todo lo siguiente una columna. Peor: un run que *cambia* el
  ancho de un glifo mueve todas las celdas que siguen, que el diff llama
  iguales porque sus caracteres lo son. Encontrado replayando frames en un VT
  que avanza por ancho de display: de 17.558 filas con CJK, emoji y ASCII
  mezclados el renderer viejo erraba **5.113 y el nuevo ninguna**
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
- ⚡ **Cada frame puede emitir menos bytes, si lo pedís** — `diffRow` cobraba siete bytes planos por
  mover el cursor; el costo real depende del salto, y después de escribir un run
  el cursor ya está en esa fila, así que al siguiente se llega con un `CUF`
  relativo de tres o cuatro. Detrás de `relativeMoves: true`, porque un salto absoluto
  reafirma la coordenada y corrige cualquier desacuerdo sobre dónde está el
  cursor, mientras el relativo lo arrastra — y el **default es byte-idéntico a
  v1.10.2**. Activado: una tabla de 24×8 con todas las celdas desplazadas emite
  **1.362 → 1.042 bytes (23% menos)**, un dashboard **24% menos**, y una lista
  cuyo cursor baja una fila **0%**, porque el primer salto de una fila es
  absoluto igual. Verificado replayando los escapes en un VT y comparando
  19.224 filas celda por celda en los dos modos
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

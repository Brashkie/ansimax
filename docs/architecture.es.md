# Ansimax — Arquitectura y ecosistema

Cómo está dispuesto el paquete, y los paquetes compañeros planeados a su
alrededor. Sacado del README en la v1.11.0 para que la portada se lea bien;
nada de acá cambió.

[← Volver al README](../README.es.md)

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
│   ├── fuzzy/          Levenshtein bit-paralelo de Myers + ranking por alineación
│   ├── images/         Sprites, canvas, dithering, PNG, JPEG, protocols
│   ├── input/          Key/mouse sequence parsing + keymap dispatch
│   ├── json/           Pretty-printer with cycle handling
│   ├── loaders/        Spinners, progress, tasks, meters, ETA
│   ├── logger/         Levelled logger with themed output
│   ├── markdown/       Terminal markdown + syntax highlighting
│   ├── panels/         Split layouts
│   ├── pipeline/       Plugin stages run in dependency order
│   ├── plugins/        Registros de aportes + descubrimiento + proveedores de capacidades
│   ├── prompts/        Text, password, number, confirm, date, file, forms
│   ├── qr/             QR encoder (all 40 versions, 4 ECC levels, 8 masks)
│   ├── screen/         Cursor and screen control
│   ├── solver/         Solver de restricciones Cassowary + dimensionado de paneles
│   ├── sixel/          Sixel encoder (the open DEC inline-image format)
│   ├── themes/         Theme system + 8 built-ins
│   ├── trees/          Tree builder + algorithms
│   ├── tui/            Señales, árbol de componentes, loop, router, bus, inspector, estilos
│   ├── tween/          Easings, splines por keyframes, el spring en forma cerrada
│   ├── utils/          Primitivas ANSI, medidas de ancho, el motor de redibujo, matemáticas
│   └── configure.ts    Global config + subscribers
├── bench/              Harness de benchmark sin dependencias + baseline
├── examples/           24 ejemplos (TS) + 2 (JS — ESM y CJS)
└── src/__tests__/      80 suites de test, 5.633 tests
```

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
| `ansimax-engine` | 🔴 futuro | **Reescritura Rust + TS** del hot path de renderizado. Performance nativa via napi-rs. Misma superficie de API que `ansimax`. Nombrado por lo que es y no por dónde se sienta: `-native` se lee como móvil después de React Native, y un nombre que marca rango (`-pro`, `-advanced`) envejece al revés el día que el rápido pasa a ser el normal. |
| `ansimax-web` | 🔴 futuro | **Capa de renderizado para browser**. Conversión ANSI → HTML/CSS + renderizado a canvas. Para demos, sitios de docs, terminales web. |

**Sub-ecosistemas**: cada uno de estos puede tener sus propios sub-paquetes con scope (`@ansimax-engine/image`, `@ansimax-web/canvas`, etc.) con el tiempo.

### ¿Por qué dos convenciones de nombrado?

Convención de la industria usada por muchos ecosistemas maduros (Babel, Vue, Webpack, etc.):

- **`@scope/*`** = "misma familia del proyecto, release coordinado, mismo equipo"
- **`name-*`** = "inspirado en / trabaja junto con, identidad independiente"

Al usar ambos, ansimax señala:
- El **core** (`ansimax`) se mantiene pequeño, cero-deps, enfocado en renderizado terminal
- El **ecosistema** (`@ansimax/*`) crece a su alrededor como extensiones opt-in
- Las **evoluciones** (`ansimax-engine`, `ansimax-web`) exploran diferentes plataformas sin comprometer el core

> 💡 **Próximamente**: cuando se publiquen `@ansimax/image` o paquetes similares, esta sección incluirá enlaces. ¿Quieres que uno de estos se construya antes? [Abre un issue](https://github.com/Brashkie/ansimax/issues) para votar.

---


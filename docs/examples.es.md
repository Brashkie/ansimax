# Ansimax — Ejemplos

[← Volver al README](../README.es.md)

---

## 📚 Ejemplos

Estos ejemplos se publican en el paquete npm y son ejecutables directamente. Los encuentras en [`/examples`](../examples) después de instalar:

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
| `gallery/index.mjs` | Cada widget, en vivo, con ratón y todos los temas |
| `gallery/scenes.mjs` | El código de cada una de esas pantallas |
| `arcade/index.mjs` | Anime, juegos, paisajes, efectos y letras que se mueven — [verlos](arcade.es.md) |
| `arcade/play.mjs` | Tu propio PNG, JPEG, GIF o video, corriendo en la terminal |
| `arcade/anime.mjs` | Cuatro escenas de anime, y un personaje para dibujar |
| `arcade/ascii.mjs` | Cuatro animaciones hechas de letras y puntos |
| `arcade/scenes.mjs` | El código de cada uno, dibujado con `createStage` |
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

Fragmentos por módulo, para copiar: [TypeScript](examples-ts.md) · [ESM](examples-mjs.md) · [CommonJS](examples-cjs.md) · [una app completa](showcase.md).

# Ansimax — Desarrollo

[← Volver al README](../README.es.md)

---

## 🧪 Testing

```bash
npm test              # Correr los 5.633 tests
npm run test:watch    # Modo watch
npm run test:coverage # Reporte de cobertura
```

Cobertura (a v1.15.2):

| Métrica | Score |
|---|:-:|
| **Statements** | 100% |
| **Branches** | ~97% |
| **Functions** | 100% |
| **Lines** | 100% |
| **Tests totales** | **5.633** |
| **Test suites** | 80 |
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

Hacer push de un tag `v*.*.*` ejecuta [`release.yml`](../.github/workflows/release.yml),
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

## 📷 Imágenes y videos

Las capturas del README y de [la guía de widgets](widgets.es.md) las hace un
script, a partir de las escenas de `examples/gallery` y `examples/arcade`. Las de
[la galería](gallery.es.md) salen de `media/prints.mjs`, que corre los ejemplos y filma lo
que imprimen:

```bash
npm run build && node media/capture.mjs            # todas
node media/capture.mjs editor llama                # algunas
node media/capture.mjs trailer                     # el video que abre el README
```

Necesita Chrome y ffmpeg. `CHROME` dice dónde está el primero, y `FONT` nombra una
carpeta con los archivos de `@fontsource/jetbrains-mono`.

# Ansimax — Roadmap

Cada fase, ítem por ítem, con la versión en que salió cada uno.

[← Volver al README](../README.es.md)

---


Ansimax se está construyendo hacia una **plataforma completa de renderizado de terminal** — una respuesta nativa de Node a lo que los desarrolladores de Python obtienen de `rich` + `textual` combinados, con mejoras específicas de Node donde importa.

El roadmap apunta intencionalmente — y busca superar — gaps que ni siquiera librerías TUI maduras de Python han resuelto completamente: renderers live-diff, gradientes animados, protocolos de imágenes en terminal, y una verdadera capa reactiva.

Vale nombrar dónde la comparación corta para el otro lado. La fase 15 cerró en la v1.12.0 —reporte de ratón completo, gestos, modelo de selección, y una tabla de datos, un editor, pestañas, modal y paleta de comandos— así que el hueco ya no es que los muebles no existan. Es que **la galería de Textual sigue siendo mucho más amplia**, y que Textual puede servir la misma aplicación a un navegador, cosa que ansimax no puede hacer en absoluto. La v1.12.1 agregó una vista de árbol, que era la ausencia más llamativa, y puso la capa de entrada a la altura del protocolo de teclado de Kitty y de bracketed paste — pero un árbol es un widget, no una galería. Lo segundo es un paquete del ecosistema y no una fase, por la razón que da la fase 15.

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
- [x] **Gradientes espejo** — relleno simétrico `A→B→C→B→A` vía `mirror` (v1.4.13)
- [x] **Espacio de interpolación** — mezcla en `rgb` / `hsl` / `oklab` (v1.4.13)
- [x] **16 presets de gradiente con nombre** — `viridis`, `plasma`, `pastel`, `cyberpunk` y más (v1.6.0)
- [x] **`presetStops()` + `gradientRect({ preset })`** — reutilizar los colores de un preset en cualquier parte (v1.6.1)
- [x] **`gradientScale()`** — muestrear un gradiente en N colores discretos de paleta (v1.6.3)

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
- [x] **Registro de ramps ASCII** — `registerAsciiRamp` + presets con nombre (v1.4.13)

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
- [x] **Layout por restricciones** — `createSolver`: el simplex incremental de Cassowary, con fuerzas required / strong / medium / weak como pesos simbólicos. Declarás relaciones (`a == b`, `sidebar >= 20`, `left == total × 0.3`) y el solver encuentra la asignación que cumple todas las obligatorias y se aparta lo menos posible de las blandas; `edit` + `suggest` hacen de un resize unos pocos pivots en lugar de resolver de nuevo. `solveSizes` es el atajo para una tira de paneles. Validado contra optimización lineal por fuerza bruta en 120 sistemas aleatorios (v1.10.3)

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
- [x] **Springs resueltos en vez de integrados** — `springAt` es la forma cerrada de `m·x″ + c·x′ + k·x = 0`: tres regímenes según la razón de amortiguamiento, cada uno con su fórmula exacta, así que el movimiento es independiente del frame rate y además se puede preguntar. El integrador que reemplaza tenía un defecto que ningún ajuste de config habría encontrado — el intervalo de frame nunca divide a un paso fijo de 1/240 s, así que el acumulador se pasaba por una cantidad distinta en cada tasa y **todos los springs corrían 22,5% rápido a los 60 fps por defecto**. Comprobado contra integración RK4 de la misma ecuación: coincidencia a 2,8e-13 relativo. `springDuration` dice cuánto tardará antes de empezar, `createSpring` reapunta en vuelo llevándose la velocidad exacta, `springTerms` expone ω₀ y ζ (v1.11.0)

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
- [x] **Detección de scroll por hardware** — `renderFrame({ scroll: true })` detecta que un frame es el anterior desplazado y hace que la terminal mueva esas filas (`DECSTBM` + `SU`/`SD`) en vez de reescribirlas: 11,6x menos bytes en 200 frames de un log de 80×40. El desplazamiento se encuentra por votación — cada fila del frame nuevo que también aparece en el viejo nomina el desplazamiento que la llevaría ahí, y las filas demasiado comunes para ser evidencia se abstienen — y después se *cotiza*, así que un frame donde la mitad de las filas son nuevas se renderiza del modo plano. `scrollPlan` / `applyScroll` / `scrollEscape` se exportan para un renderizador que quiera la decisión sin este emisor (v1.10.4)
- [x] **Camino rápido ASCII** — una fila de ASCII plano no tiene glifos anchos ni de ancho cero, así que un índice de carácter ya es una columna de terminal y toda la medición de ancho se puede saltear. `diffRow` y `renderFrame` lo detectan en una pasada: 2,7x más rápido que v1.10.3 y *más rápido que el código previo a v1.10.3 que estaba mal*, byte-idéntico en 90.000 filas aleatorias y 48.000 frames. El merge greedy de runs se probó óptimo por separado contra fuerza bruta sobre todas las 2ⁿ combinaciones (v1.10.4)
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
- [x] **Ejes y selección de ticks** — `axisTicks` es el *algoritmo extendido de Wilkinson* de Talbot, Lin & Hanrahan (2010), el etiquetado que usan `pretty` de R, ggplot y d3: cada conjunto candidato de etiquetas se puntúa por simplicidad, cobertura, densidad y legibilidad, y la búsqueda se ordena para conocer el máximo de cada componente antes de descender, que es lo que hace que un criterio exhaustivo corra en 2,7 µs. Tres modos de límite, porque responden preguntas distintas — etiquetas libres, etiquetas que contienen el rango, etiquetas dentro de él. `withAxes` enmarca un cuerpo de plot con un eje Y etiquetado, una regla en X y gridlines que rellenan sólo celdas vacías, así que pasan por detrás de los datos; `axis: true` lo cablea en `lineChart`, `areaChart` y `scatterPlot`. Validado contra un recorrido exhaustivo de toda la caja de candidatos en los tres modos (v1.10.4)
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
- [x] **Ranking por alineación** — la distancia de edición no puede ver una abreviatura: `cfg` está a distancia 0 de `config.json`, `.eslintrc.cfg` y `scaffolding.ts` por igual. `alignScore` es la alineación de secuencias con hueco afín de Gotoh — caracteres consecutivos, inicios de palabra, separadores y jorobas camelCase puntúan, y un hueco cuesta más abrirlo que extenderlo — y `fuzzySearch({ rank: true })` ordena por eso mientras sigue filtrando por distancia de edición, así que la tolerancia a typos no se cambia por esto. `alignPositions` da los índices que matchearon, para resaltar. Validado contra la enumeración exhaustiva de todas las formas posibles de caer: 4.010 casos, cada score exacto y cada posición óptima (v1.11.0)

- [x] **Ranking dentro del presupuesto de una pulsación** — el scorer plegaba caracteres a *strings* en minúscula y pedía el bonus de una posición dentro de la matriz, y las dos cosas dependen sólo del candidato, así que corrían una vez por carácter del patrón y por posición. Un plegado ahora es un número y el bonus se calcula una vez por posición: `O(n)` antes de `O(n·m)` en vez de adentro. `alignPositions` además rechaza un candidato donde el patrón no está antes de asignar nada, y de ahí sale su 95x. `ALIGN_DEFAULTS` se exporta, congelado, y es el centinela que pasa `rank: true` para no fusionar los pesos por candidato — congelarlo fue también lo que hizo la fusión 4,5x más lenta hasta leer los campos explícitamente. 1,46x en una búsqueda rankeada de 20.000, idéntico en 120.000 comparaciones contra la build publicada (v1.11.2)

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
- [x] **El bit writer de DEFLATE** — otra vez un perfil contradijo el plan anotado: LZ77 era 11% y el planner de bloques 13%, mientras que `bytes.push` sobre un array JS más la conversión `new Uint8Array(array)` del final sumaban ~29% con el recolector incluido. El sink ahora es un array tipado que crece, dimensionado a un cuarto del input, y los códigos Huffman se guardan con los bits invertidos así un código de nueve bits es una escritura y no nueve. 1,78x-2,28x, byte-idéntico en 6.419 streams contra el build publicado y cada uno aceptado por `node:zlib` (v1.11.0)
- [x] **Encoders iTerm2 / Kitty** — `encodeKittyImage` (RGB/RGBA crudo o PNG, troceado base64 de 4096 bytes) y `encodeITerm2Image` (OSC 1337, passthrough de tmux opcional), sobre un `base64Encode` propio. **Siguen siendo opt-in: `renderImageAuto` nunca emite un protocolo propietario** (v1.10.0)

- [x] **Las máscaras son una búsqueda** — las ocho se puntuaban enteras para quedarse con la menor. Cada regla de penalización suma una cantidad no negativa y nada resta, así que un puntaje parcial que ya alcanzó al mejor completo no puede bajar y su máscara no puede ganar: ahí se corta, con un `>=` para que un empate siga yendo a la máscara probada primero. La regla 2 pasó al frente por lo mismo — las reglas son una suma, su orden no cambia un puntaje completo, y la de bloques 2x2 es la que más aporta en la mayoría de los símbolos. 1,10x–1,34x, y 1.076 símbolos idénticos módulo por módulo en los cuatro niveles (v1.11.2)

### ✅ Fase 13 — Sistema de plugins
- [x] **Orden del pipeline** — `topoSort` / `tryTopoSort` (algoritmo de Kahn): orden de etapas determinista + error de ciclo accionable que nombra el bucle (v1.7.6)
- [x] **Pipeline de plugins** — `createPipeline`: registrar etapas con nombre y dependencias `after`, correrlas en orden de dependencias hilando el valor (sync o async) (v1.8.0)
- [x] **Registros de aportes** — `createRegistry`: un único almacén validado y con namespaces, usado para los `themes`, `fonts` y `animations` que aporta un plugin. Un aporte vive en `scope/nombre`, así que dos paquetes que traen un tema `dracula` son `acme/dracula` y `other/dracula` y ninguno puede quedarse con el lugar del otro; un nombre repetido dentro de un scope es un error, no un reemplazo silencioso (v1.10.3)
- [x] **Registro de fuentes desde paquetes npm** — `applyPlugin` lee un objeto plano que exporta un paquete, valida sus fuentes y las registra bajo el scope del propio paquete; `installed.remove()` las vuelve a sacar (v1.10.3)
- [x] **Registro de animaciones de la comunidad** — lo mismo, para secuencias de frames, con los frames y el intervalo validados antes de guardar nada (v1.10.3)
- [x] **Interfaz de proveedores de capacidades** — `registerCapabilityProvider` enchufa un detector delante de `detectCapabilities`; los proveedores corren en orden refinando cada uno al anterior, uno que lanza se saltea, y `withCapabilities` fuerza un perfil para un test y lo restaura al salir (v1.10.3)
- [x] **Plugins de renderer** — `streamRenderer` escribe un frame a cualquier destino con `write`, con la opción de juntar los muchos runs chicos de un frame en una sola llamada; `stringRenderer` convierte un renderizado en un valor para verificar, snapshotear o enviar (v1.10.3)
- [x] **Marketplace de temas** — cerrado como la mitad que una librería puede sostener honestamente. Un lugar donde mirar y una razón para confiar en lo que se encuentra es trabajo de npm, y construir un segundo registro sería inventarse un problema; lo que npm no puede hacer es decirle a un programa qué tiene instalado. `discoverPlugins` escanea paquetes que declaran el keyword `ansimax-plugin` (siguiendo los scopes un nivel más abajo, ya que un plugin con scope vive dos directorios adentro), lee qué aporta cada uno, y reporta los que no sirven con un motivo. **El descubrimiento lee; no ejecuta** — `loadPlugin` es una llamada aparte y deliberada, porque una función que escanea `node_modules` y corre lo que encuentra es un riesgo de cadena de suministro disfrazado de comodidad. El filesystem se inyecta, con `node:fs` como fallback lazy, así que se testea sin disco y funciona sobre cualquier cosa que pueda listar nombres y devolver texto (v1.11.0)

- [x] **Los plugins declaran su orden** — `topoSort` se construyó acá en la v1.7.6 sin nada más que etapas de pipeline que ordenar, mientras un plugin que extiende el tema de otro dependía del orden alfabético que el escaneo produjera. El `ansimax.after` de un manifiesto ahora nombra los plugins a los que sigue y `discoverPlugins` los devuelve en orden de dependencia, con los empates en alfabético para que un escaneo siga siendo reproducible. Una dependencia no instalada se reporta en el `missing` del manifiesto en vez de ser fatal, porque una dependencia opcional es algo real; un ciclo se reporta como problema nombrando el bucle en vez de lanzarse, porque un paquete malo en `node_modules` no debería tumbar un programa que nunca lo pidió (v1.11.2)

### ✅ Fase 14 — Capa de reactividad (framework TUI)

Los primeros cuatro salieron en v1.10.2 como el último ítem de la Fase 9, que
es por qué ese ítem y esta fase describen el mismo trabajo — el roadmap fue
acumulando la duplicación con el tiempo, y estas entradas son donde realmente
cayó. El bus y el router siguieron en v1.10.4, y los dos últimos en v1.11.0.

- [x] **Ciclo de vida de componentes** (hooks de mount/unmount/update) — `onMount` devuelve su propio teardown, `onCleanup` registra teardown por corrida del effect, y detener la app desmonta todo el árbol (v1.10.2)
- [x] **Estado reactivo** (re-render automático al cambiar los datos, signals o hooks) — `signal` / `computed` / `effect`, rastreando dependencias al observar las lecturas (v1.10.2)
- [x] **Diffing de DOM virtual** (updates a nivel de línea) — cada redibujado pasa por `renderFrame`, que emite solo las filas que cambiaron (v1.10.2)
- [x] **Loop de aplicación** (un árbol de render con ciclo de vida completo) — `createApp`: un effect alrededor del layout, así que una escritura programa exactamente un redibujado (v1.10.2)
- [x] **Event bus** (comunicación entre componentes) — `createEventBus`: publish/subscribe tipado para los mensajes que un árbol no puede rutear, ya que una barra de estado que quiere saber cuándo terminó un guardado no es ancestro de lo que guardó. El despacho trabaja desde un snapshot, así que un handler que se desuscribe en medio de un `emit` no hace que el loop se saltee al siguiente; un handler que lanza queda aislado y su falla se reporta en vez de tragarse; la recursión está acotada y la cota nombra la cadena. `once`, `any` y `waitFor` con `AbortSignal`, timeout y filtro (v1.10.4)
- [x] **Routing** (apps multi-pantalla con historial) — `createRouter`: patrones `:param` y `*catch-all` ordenados por **especificidad y no por orden de declaración**, así que `/users/new` no puede quedar tapada por `/users/:id`; parseo de query, rutas con nombre vía `href`, un historial que descarta sus entradas hacia adelante cuando navegás desde el medio, y guards que pueden rechazar o redirigir — incluido rechazar un `back()`, que es lo que necesita un formulario sin guardar. La ruta actual es una señal, así que navegar redibuja los componentes que la renderizan y nada más (v1.10.4)
- [x] **Integración con DevTools** (inspeccionar el árbol, marcar nodos cambiados) — `createInspector` hace comprobable la promesa de la capa reactiva. Guarda, por nodo, qué dibujó y cuántas veces eso cambió, así que un nodo cuyo contador de renders sube mientras el de cambios no, está re-renderizando para nada — que casi siempre es un `signal.get()` en el lugar equivocado. Observa en vez de instrumentar: sin hooks en `signal`, sin proxy alrededor de las vistas, nada que cambie lo que mide. "Cambió" significa que cambiaron las *líneas propias* del nodo y no su rectángulo, lo que requirió que `layoutTree` registre lo que devolvió cada vista — `count: 0` y `count: 1` miden lo mismo, y un chequeo solo de tamaño se habría perdido cada dígito (v1.11.0)
- [x] **Estilos CSS-in-TS** (estilos con scope por componente) — `createStyleSheet` con la cascada propia del navegador: `#id` sobre `.clase` sobre `tipo` sobre `*`, un calificador de estado sumando a aquello a lo que se pega, y un empate yendo a la regla declarada última. `color`, `bg` y `dim` heredan; `bold`, `italic` y `underline` no, porque un panel en negrita no debería poner en negrita cada etiqueta adentro. `resolve` devuelve un objeto plano, así que una vista pregunta cómo se ve y recibe una respuesta; `explain` lista los selectores que matchearon, para cuando una cascada no hace lo que parece. Deliberadamente el mismo vocabulario que el diseño de AXSS en la Fase 16, así que esta es la capa que lo va a consumir (v1.11.0)

- [x] **La cascada dejó de ser una lista** — `resolve` probaba cada regla contra cada nodo, así que un nodo pagaba por reglas que nombran tipos que no es e ids que no tiene, y el costo crecía con la hoja. Las reglas se indexan por su parte más selectiva como lo hace un navegador: una regla que nombra `#total` sólo puede matchear al nodo con ese id, así que un nodo con otro id nunca la mira, y lo que queda universal es corto. Las propiedades de cada regla además se aplanan en compilación, lo que quita una asignación de `Object.entries` por regla y por nodo. La curva se aplanó en vez de desplazarse — 2,63x con 12 reglas, 23,58x con 804 — y `explain` reporta los mismos selectores en el mismo orden (v1.11.2)

### ✅ Fase 15 — Interacción y librería de widgets

Las fases 1 a 14 construyeron el motor: árbol de componentes, señales, layout
por restricciones, hit-testing, ventanas sobre listas largas, una cascada. Lo
que falta son los muebles que van encima, y la fidelidad de entrada que un
widget necesita para sentirse terminado. Esta es la fase donde ansimax deja
de ser una librería de renderizado con la que podés construir una app y pasa
a ser una en la que la construís.

El orden importa, porque los tres primeros ítems habilitan el resto. Una
tabla que nadie puede arrastrar, sobrevolar ni seleccionar es un dibujo de
una tabla.

- [x] **Reporte de ratón completo** — `?1002h` (seguimiento por botón, para que un arrastre se reporte) y `?1003h` (seguimiento de cualquier evento, para que el hover se reporte), opt-in por modo porque el de cualquier evento inunda un enlace lento. Hoy `createApp({ mouse: true })` habilita `?1000h` + SGR, que reporta presión, suelta y rueda pero no movimiento
- [x] **Semántica de gestos sobre los reportes crudos** — doble clic como dos presiones en la misma celda dentro de una ventana de tiempo, arrastre como presión-movimiento-suelta con captura del puntero en el nodo de origen para que salir de su rectángulo no termine el gesto, hover enter/leave como diff de `nodeAt` entre reportes
- [x] **Un modelo de selección en el buffer** — una región de celdas como cosa de primera clase, para que pueda dibujarse por inversión, participar del damage tracking, sobrevivir a un reflow y leerse de vuelta como texto. Copiar necesita OSC 52 para el portapapeles, con el respaldo de decir claramente cuando la terminal lo rechaza
- [x] **Un contenedor scrolleable con estado** — el primitivo que `DataTable` y `TextArea` necesitan los dos: foco, un cursor interno, scroll en dos ejes, navegación por teclado, y una respuesta definida para qué pasa cuando el contenido cambia debajo. `viewport` ya aporta la aritmética de la ventana; esto es el estado alrededor
- [x] **`DataTable`** — columnas ordenables, scroll virtual sobre el primitivo de viewport, selección por fila y por celda, redimensionar columnas arrastrando
- [x] **`TextArea`** — edición multilínea con cursor, selección, movimientos por palabra y deshacer; la mitad de edición de `prompts` levantada a componente
- [x] **`Tabs` y `Modal`** — los dos ya son casi posibles: el router cambia paneles y `compositeLayers` da orden z. Lo que falta es atrapar el foco, un camino de escape definido, y que la superposición sea declarativa en vez de ensamblada a mano
- [x] **Paleta de comandos** — búsqueda difusa sobre comandos registrados, que es `fuzzySearch({ rank: true })` más un componente; la mitad del matching salió en la 1.11.0
- [x] **Un contrato de widget** — a qué se compromete cada widget: cómo toma el foco, qué teclas reclama, cómo reporta un cambio, cómo lo direcciona una hoja de estilos. Escrito antes de que la galería crezca, no después, porque adaptarlo a posteriori es como un conjunto de widgets se vuelve inconsistente (v1.12.0)

**Mejorado en v1.12.1.** Tres defectos en la capa de entrada de esta misma
fase, encontrados ejecutándola y no leyéndola: un pegado llegaba como las
teclas a las que se parece, una secuencia partida entre chunks devolvía
`unknown` y después escribía una letra literal, y ningún emoji se
interpretaba. `createInputReader` guarda estado entre chunks y arregla los
tres. `trapsFocus`, que `createModal` declaraba desde v1.12.0, ahora lo
obedece la aplicación — el trap más interno primero, y el foco vuelve a donde
estaba al cerrarlo. El protocolo de teclado de Kitty está disponible con
`createApp({ keyboard: true })`, que es lo que hace respondibles a
`Ctrl+Shift+K`, `Ctrl+Enter` y los releases. Y la galería ganó `createTree`,
el único widget de aquí que necesitaba un algoritmo en vez de un layout.

**Limpiado en v1.12.2.** Los conectores del widget son los del renderizador —
`trees/chars.ts` tiene la única tabla, así que `createTree` dibuja cuatro
celdas de ancho y con eso gana los estilos `rounded`, `heavy` y `ascii`. Tres
tablas de bordes repartidas entre `ascii/table`, `components` y `ascii/shapes`
quedaron en una sola en `utils/box-chars.ts`; dos de ellas tenían los mismos
glifos bajo nombres de clave distintos y no coincidían en qué estilos existen.
Y `createCommandPalette` y `createTextArea` ahora llaman al `reportChange` que
exporta el contrato de widgets de esta misma fase, en vez de escribirlo cada
uno.

> **Sobre el objetivo web.** `textual serve` corre la misma app en un
> navegador, y ansimax puede llegar ahí: una app ya es una función pura de
> estado a frame, y `renderFrame` emite ANSI con damage tracking, que es
> exactamente lo que consume un emulador del lado del navegador. El obstáculo
> no es arquitectónico, es la regla de cero dependencias — la ruta obvia es
> xterm.js. Así que esto pertenece a un paquete del ecosistema
> (`ansimax-web`) que puede tomar esa dependencia o renderizar a canvas
> directamente, y no al core.

---

### ✅ Fase 17 — Motor de layout, formularios y el resto de la galería

Enviada en **v1.13.0**. La fase que responde lo que la fase 15 dejó abierto:
los widgets existían, y a cada uno había que pasarle un `width: 40` a mano,
porque nada en el árbol podía decirle a una tabla cuánto medía.

Hasta la v1.12.2 el árbol de componentes era *dirigido por el contenido* — un
nodo ocupaba lo que su `view` dibujara, y a cada nodo se le entregaba la
terminal entera como tamaño. Esta fase lo invierte. Primero se resuelven las
cajas, después cada nodo dibuja dentro de la suya.

- [x] **Sizing en el nodo** — `width` / `height` aceptando un número, `'<n>fr'`
      o `'auto'`, con `minWidth` / `maxWidth` / `minHeight` / `maxHeight`
- [x] **Padding y bordes** — por nodo, con la tabla de box-drawing compartida y
      un título opcional en el borde superior
- [x] **Overflow** — `'visible'`, `'hidden'`, `'scroll'` con un offset del que
      el contenido nunca se entera
- [x] **Resuelto con `solveSizes`**, no con un segundo sistema de restricciones
      — un layout en árbol es jerárquico, así que cada padre es un problema de
      un eje y nada de afuera cambia la respuesta
- [x] **Compatible hacia atrás** — un árbol sin sizing se dispone exactamente
      como antes, byte a byte, verificado contra la 1.12.2 publicada
- [x] **Controles de formulario** — `createCheckbox`, `createSwitch`,
      `createRadioGroup`, `createSlider`, cada uno leyendo `ctx.width` en vez
      de recibir un número
- [x] **Un contrato de formulario** — `createForm` con validación por campo y
      de todo el formulario, el error como *estado de un campo*, y
      `firstInvalid()` para mandar el foco ahí. No sabe de layout, cosa que
      antes de esta fase habría tenido que saber
- [x] **`createLogView`** — follow mode que se suelta cuando el lector sube y
      se reanuda al volver al fondo, sobre un buffer circular acotado
- [x] **`createSplit`** — un divisor arrastrado con captura de puntero, que
      cambia el tamaño de una caja y no píxeles
- [x] **`createStatusBar`, `createToasts`, `createMenu`, `createMenuBar`**

> **Lo que sigue siendo de Textual.** Una galería es más que una docena de
> widgets, y `textual serve` todavía no tiene respuesta aquí. Lo que cambia
> esta fase es que el siguiente widget es una tarde y no una discusión sobre
> quién decide su ancho.

---

### ✅ Fase 18 — Renderer de celdas, grids y un piloto para tests

Enviada en **v1.14.0**. Empezó como «terminar lo que falta» y acabó siendo el
piso de abajo: al comprobar el renderer contra un terminal real, estaba mal en
casi cualquier cuadro con color.

- [x] **Un cuadro son celdas** — un glifo y un estilo internado cada una, en
      arrays tipados: un color ya no puede confundirse con una columna
- [x] **Los menos bytes entre dos cuadros**, con el precio de los estilos,
      decidido hueco por hueco
- [x] **Daño exacto por fila** — solo se repintan las filas que cubre un nodo
      que cambió
- [x] **Anchos desde los datos de Unicode** — `✓ ★ ⚠ ❯` son una columna
- [x] **`layout: 'grid'`** con áreas con nombre, spans y pistas `auto`; **`float`**
- [x] **Contenedores que recortan y hacen scroll**, y traen a la vista lo que
      toma el foco
- [x] **Widgets conectados con solo estar en el árbol** — teclas, clics, foco y
      redibujado
- [x] **Dieciséis widgets más**, de `createSelect` a `createMarkdownView`
- [x] **`createPilot`** — una aplicación manejada desde un test, de punta a punta

> **Lo que sigue siendo de Textual:** un árbol de directorios, resaltado dentro
> del editor, y `textual serve`.

---

### 🔵 Fase 16 — Pipeline de estilos AXSS / AXB (proyecto aparte)

Un lenguaje de hojas de estilo dedicado para interfaces de terminal
(**AXSS** — *Ansi eXtended Style Sheets*) que compila a un formato binario
portable (**AXB** — *Ansi Binary*) consumido por `ansimax-engine`. El diseño
está **congelado**; la implementación espera a `ansimax-engine` (todavía no
hay motor que consuma AXB, así que deliberadamente no se apresura).

**Esto es un proyecto aparte, no una release de este paquete.** AXB es un
artefacto binario compilado —compacto, comprimido y no pensado para que lo
lea una persona— y el compilador que lo emite no tiene por qué ser
TypeScript. El lenguaje de implementación está abierto: ensamblador, C, OCaml
y Zig están todos sobre la mesa, y la elección se hará cuando haya un motor
contra el cual medirla, no ahora. Lo que corresponde *acá* es la
especificación: el formato, las tablas de IDs y las garantías, para que lo
que escriba AXB y lo que lo lea coincidan sin compartir una línea de código.
Por eso también la fase va última: nada del paquete npm depende de ella, y
ella tampoco depende de nada del paquete npm.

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

**Leyenda:** ✅ Completo · 🟡 Parcial · 🔴 Planeado · 🔵 Diseñado (esperando `ansimax-engine`)

---

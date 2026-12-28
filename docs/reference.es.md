# Ansimax — Configuración y errores

[← Volver al README](../README.es.md)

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
| `ANSIMAX_UNKNOWN_THEME` | `themes.use`, `themeRules`, `createApp` | `RangeError` | El nombre del tema solicitado no está registrado |
| `ANSIMAX_INVALID_FONT_NAME` | `ascii.registerFont` | `TypeError` | Nombre de fuente vacío o no string |
| `ANSIMAX_RESERVED_FONT_NAME` | `ascii.registerFont` | `Error` | Sobrescribir fuente built-in sin `{ force: true }` |
| `ANSIMAX_INVALID_FIGLET_INPUT` | `parseFiglet` | `TypeError` | Contenido `.flf` vacío o no string |
| `ANSIMAX_INVALID_FIGLET_HEADER` | `parseFiglet` | `TypeError` | La primera línea no es un header FIGfont válido |
| `ANSIMAX_INVALID_FIGLET_HEIGHT` | `parseFiglet` | `TypeError` | El header declara altura cero o negativa |
| `ANSIMAX_GRID_AREA` | `layoutTree`, `createApp` | `RangeError` | Un hijo nombra un área que la grid de su padre no tiene |
| `ANSIMAX_GIF_INPUT` | `decodeGIF` | `TypeError` | No es un `Uint8Array` |
| `ANSIMAX_GIF_SIGNATURE` | `decodeGIF` | `RangeError` | El archivo no es un GIF |
| `ANSIMAX_GIF_EMPTY` | `decodeGIF` | `RangeError` | No tiene ni un cuadro completo |
| `ANSIMAX_GIF_TOO_LARGE` | `decodeGIF` | `RangeError` | Más píxeles en total que `maxPixels` |
| `ANSIMAX_IMAGE_SOURCE` | `createImage` | `TypeError` | Ni una ruta, ni bytes, ni píxeles |
| `ANSIMAX_IMAGE_FORMAT` | `createImage` | `RangeError` | Un archivo que no es PNG, JPEG ni GIF |
| `ANSIMAX_PILOT_KEY` | `createPilot` | `RangeError` | A `press` se le dio un nombre que no es ninguna tecla |
| `ANSIMAX_PILOT_NODE` | `createPilot` | `RangeError` | Un clic nombra un nodo que no está en el árbol |
| `ANSIMAX_TABS_TEXT` | `createTabs().setTabs` | `TypeError` | Se añadió un nodo a pestañas creadas solo con texto |
| `ANSIMAX_FILE_NO_FS` | `filePrompt`, `createDirectoryTree` | `Error` | Aquí no hay `node:fs` y no se dio `readDir` |

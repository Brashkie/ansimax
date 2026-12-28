<div align="center">

# 🕹️ Videojuegos, paisajes y efectos

Todo esto es texto en una terminal.

[English](arcade.md) · **Español** · [← README](../README.es.md)

<img src="../media/tui-trailer.gif" alt="Diez escenas, una tras otra" width="720"/>

</div>

Cinco juegos para jugar, cuatro paisajes y seis efectos. Vienen con el paquete, así que
no hay nada más que instalar:

```bash
npm install ansimax
node node_modules/ansimax/examples/arcade/index.mjs            # un menú
node node_modules/ansimax/examples/arcade/index.mjs llama      # directo a uno
```

| Tecla | |
|---|---|
| `esc` | volver al menú |
| `p` | parar el tiempo, o dejarlo seguir |
| `d` | que el juego se juegue solo |
| `ctrl+c` | salir |

Un píxel es medio carácter: cuanto más grande la ventana y más chica la letra, más se ve.
Lucen mejor en una terminal con color de 24 bits.

## Videojuegos

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>Carrera de llamas</strong><br/><img src="../media/tui-llama.gif" alt="Carrera de llamas" width="420"/><br/><sub>Salta los cactus y las piedras camino a la sierra. Cada vez va más rápido. <kbd>espacio</kbd>, <kbd>↑</kbd> o <kbd>enter</kbd> salta, y otra vez en el aire.</sub></td>
<td align="center" width="50%" valign="top"><strong>Laberinto</strong><br/><img src="../media/tui-maze.gif" alt="Laberinto" width="420"/><br/><sub>Un laberinto en 3D: un rayo por cada columna de píxeles, ladrillo por ladrillo, con un mapa en la esquina. Las flechas caminan y giran.</sub></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Nave</strong><br/><img src="../media/tui-starship.gif" alt="Nave" width="420"/><br/><sub>Tres capas de estrellas, platillos que llegan en oleadas y explosiones. Las flechas vuelan y <kbd>espacio</kbd> dispara.</sub></td>
<td align="center" width="50%" valign="top"><strong>Ladrillos</strong><br/><img src="../media/tui-bricks.gif" alt="Ladrillos" width="420"/><br/><sub>Una paleta, una pelota que deja estela y un muro por derribar. <kbd>←</kbd> y <kbd>→</kbd>; <kbd>espacio</kbd> empieza de nuevo.</sub></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Serpiente</strong><br/><img src="../media/tui-snake.gif" alt="Serpiente" width="420"/><br/><sub>La que todos conocen, con un cuerpo que cambia de color al crecer. Flechas; <kbd>espacio</kbd> gira a la derecha.</sub></td>
</tr>
</table>

## Paisajes

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>Andes</strong><br/><img src="../media/tui-andes.gif" alt="Andes" width="420"/><br/><sub>Un día entero en la sierra: amanecer, mediodía, atardecer y estrellas, con niebla entre los cerros y una laguna que los refleja.</sub></td>
<td align="center" width="50%" valign="top"><strong>Ciudad con lluvia</strong><br/><img src="../media/tui-city.gif" alt="Ciudad con lluvia" width="420"/><br/><sub>Ventanas que se prenden y apagan, un tren, y neón sobre la calle mojada.</sub></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Aurora</strong><br/><img src="../media/tui-aurora.gif" alt="Aurora" width="420"/><br/><sub>Luces del norte sobre un lago helado.</sub></td>
<td align="center" width="50%" valign="top"><strong>Faro</strong><br/><img src="../media/tui-lighthouse.gif" alt="Faro" width="420"/><br/><sub>Un haz que da vueltas, olas, y un bote en camino.</sub></td>
</tr>
</table>

## Efectos

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>Planeta</strong><br/><img src="../media/tui-planet.gif" alt="Planeta" width="420"/><br/><sub>Una esfera iluminada con continentes y nubes que giran, un anillo que pasa por detrás, y una luna.</sub></td>
<td align="center" width="50%" valign="top"><strong>Fuego</strong><br/><img src="../media/tui-fire.gif" alt="Fuego" width="420"/><br/><sub>Calor que sube, se reparte y se enfría.</sub></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Fuegos artificiales</strong><br/><img src="../media/tui-fireworks.gif" alt="Fuegos artificiales" width="420"/><br/><sub>Chispas con gravedad, dos veces: en el cielo y en el agua.</sub></td>
<td align="center" width="50%" valign="top"><strong>Túnel</strong><br/><img src="../media/tui-tunnel.gif" alt="Túnel" width="420"/><br/><sub>Uno sin fin, con un ángulo y una distancia por cada píxel.</sub></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Lava</strong><br/><img src="../media/tui-lava.gif" alt="Lava" width="420"/><br/><sub>Burbujas que se unen y se separan.</sub></td>
<td align="center" width="50%" valign="top"><strong>Vida</strong><br/><img src="../media/tui-life.gif" alt="Vida" width="420"/><br/><sub>El juego de la vida de Conway, donde lo que acaba de morir todavía brilla. <kbd>espacio</kbd> vuelve a sembrarlo.</sub></td>
</tr>
</table>

## Haz el tuyo

`createStage` es un widget como cualquier otro, y lo que tiene dentro son píxeles. `draw`
se llama en cada cuadro.

```js
import { createApp, createStage } from 'ansimax';

const ball = createStage({
  draw(pixels, time) {
    const { width, height } = pixels;
    pixels.clear(0x101020);
    const x = width / 2 + Math.cos(time * 2) * width * 0.3;
    const y = height - 5 - Math.abs(Math.sin(time * 3)) * height * 0.6;
    pixels.disc(x, height - 2, 5, 0x000000, 0.4);      // su sombra
    pixels.disc(x, y, 4, 0xffcc33);
  },
});

await createApp({ root: ball.spec }).done;             // Ctrl+C
```

Un juego es eso más `onKey`. Este está completo:

```js
import { createApp, createStage } from 'ansimax';

const BASKET = ['b.....b', 'bbbbbbb', '.bbbbb.'];
const colors = { b: 0xd19a4a };
let x = 20;
let score = 0;
let fruit = { x: 30, y: 0 };

const game = createStage({
  id: 'game',
  onKey(key) {
    if (key === 'left') x -= 4;
    else if (key === 'right') x += 4;
    else return false;                                 // no es para nosotros
  },
  draw(pixels, time, step) {
    const { width, height } = pixels;
    x = Math.max(0, Math.min(width - 7, x));
    fruit.y += step * 22;                              // la misma velocidad en cualquier máquina
    if (fruit.y > height - 4 && fruit.x > x - 2 && fruit.x < x + 8) {
      score++;
      fruit = { x: Math.random() * (width - 4) + 2, y: 0 };
    } else if (fruit.y > height) {
      score = 0;
      fruit = { x: Math.random() * (width - 4) + 2, y: 0 };
    }
    pixels.clear(0x1b2a41);
    pixels.rect(0, height - 1, width, 1, 0x4c956c);
    pixels.disc(fruit.x, fruit.y, 2, 0xff5555);
    pixels.sprite(BASKET, x, height - 4, colors);
  },
});

const app = createApp({
  root: {
    layout: 'rows',
    children: [
      { height: 1, view: () => ` fruta: ${score}` },
      { height: '1fr', children: [game.spec] },
    ],
  },
});
app.focus('game');
await app.done;
```

Lo que sabe hacer `pixels`. Los colores son números, y lo que cae fuera se ignora:

| | |
|---|---|
| `clear(color)` | pintar todo |
| `set(x, y, color, alpha)` · `get(x, y)` | un píxel; `alpha` lo mezcla con lo que hay |
| `rect(x, y, width, height, color, alpha)` | un rectángulo lleno |
| `disc(x, y, radius, color, alpha)` | un círculo lleno de bordes suaves |
| `line(x0, y0, x1, y1, color, alpha)` | una línea |
| `sprite(rows, x, y, palette, flip)` | un dibujo hecho de caracteres; el que no tiene color es transparente |
| `width` · `height` · `data` | el tamaño, y los colores mismos como `Uint32Array` |

Y lo que un stage recibe y hace:

| | |
|---|---|
| `fps` | cuadros por segundo: 30 si no dices nada, 60 como máximo |
| `width` · `height` | un tamaño fijo en píxeles; sin ellos llena su caja |
| `onKey(key)` | devuelve `false` para que la tecla siga hacia otros |
| `stage.pause()` · `stage.paused` | parar el tiempo, o dejarlo seguir |
| `stage.advance(seconds)` | moverlo a mano, para un test o un video |
| `stage.reset()` | volver a cero |

El tiempo solo pasa mientras el stage está en pantalla, y nunca más de una décima de
segundo de golpe, así que nada salta después de una pausa. Con `NO_COLOR` dibuja con
caracteres según lo claro que sea cada píxel.

El código de los quince está en [`examples/arcade/scenes.mjs`](../examples/arcade/scenes.mjs),
para leerlo y copiar de ahí.

<div align="center">

# 🕹️ Anime, videojuegos, paisajes y letras

Todo esto es texto en una terminal.

[English](arcade.md) · **Español** · [← README](../README.es.md)

<img src="../media/tui-trailer.gif" alt="Doce escenas, una tras otra" width="720"/>

</div>

Cuatro escenas de anime, cinco juegos para jugar, cuatro paisajes, seis efectos y cuatro
hechas de letras. Vienen con el paquete, así que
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

## Anime

Kaede y los demás se crearon para esto. Ella es una función: `Kaede(pixels, x, y, size,
{ open, power, talk, wind })` la dibuja donde haga falta, con los ojos cerrados o en llamas.

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>Despertar</strong><br/><img src="../media/tui-awakening.gif" alt="Despertar" width="420"/><br/><sub>Tiene los ojos cerrados. Y de pronto no: luz, fuego y líneas que salen de detrás de ella.</sub></td>
<td align="center" width="50%" valign="top"><strong>Duelo</strong><br/><img src="../media/tui-duel.gif" alt="Duelo" width="420"/><br/><sub>Dos espadas bajo una luna roja, y un solo movimiento. Mientras dura, la imagen se vuelve tinta y papel.</sub></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Hechizo</strong><br/><img src="../media/tui-spell.gif" alt="Hechizo" width="420"/><br/><sub>Un círculo que gira, letras que nadie sabe leer, y lo que sale de ahí.</sub></td>
<td align="center" width="50%" valign="top"><strong>Verano</strong><br/><img src="../media/tui-summer.gif" alt="Verano" width="420"/><br/><sub>Nubes del tamaño de ciudades, dos amigos en un cerro, y el último tren allá abajo.</sub></td>
</tr>
</table>

## Letras que se mueven

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>En tinta</strong><br/><img src="../media/tui-inked.gif" alt="En tinta" width="420"/><br/><sub>El despertar, en ASCII. Cada letra es la que tiene la tinta donde está la luz.</sub></td>
<td align="center" width="50%" valign="top"><strong>Anillo</strong><br/><img src="../media/tui-ring.gif" alt="Anillo" width="420"/><br/><sub>Un sólido que gira, iluminado desde arriba, hecho solo de letras.</sub></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>En puntos</strong><br/><img src="../media/tui-dotted.gif" alt="En puntos" width="420"/><br/><sub>El duelo, en puntos braille.</sub></td>
<td align="center" width="50%" valign="top"><strong>Aguacero</strong><br/><img src="../media/tui-downpour.gif" alt="Aguacero" width="420"/><br/><sub>Llueven caracteres.</sub></td>
</tr>
</table>

## Tus propias animaciones

Cualquier PNG, JPEG, GIF o video se reproduce en la terminal. `m` cambia la forma de dibujarlo,
`espacio` lo detiene, y `←` y `→` van cuadro por cuadro:

```bash
node node_modules/ansimax/examples/arcade/play.mjs gato.gif             # PNG, JPEG o GIF
node node_modules/ansimax/examples/arcade/play.mjs foto.png ascii
node node_modules/ansimax/examples/arcade/play.mjs video.mp4 ascii        # cualquier video, si tienes ffmpeg
```

<img src="../media/tui-picture.gif" alt="Una animación, de cuatro formas" width="860"/>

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

La forma de dibujar es una palabra, `mode`:

| `mode` | |
|---|---|
| `'blocks'` | dos píxeles por carácter, exactos. Es el de siempre |
| `'fine'` | ocho por carácter, con la forma y los dos colores más cercanos |
| `'ascii'` | ocho por carácter, con la letra que tiene la tinta donde está la luz |
| `'braille'` | ocho por carácter, como puntos |

Los tres últimos tienen el doble de píxeles en cada sentido, así que el mismo dibujo sale
más nítido sin cambiar nada más.

Lo que sabe hacer `pixels`. Los colores son números, y lo que cae fuera se ignora:

| | |
|---|---|
| `clear(color)` | pintar todo |
| `set(x, y, color, alpha)` · `get(x, y)` | un píxel; `alpha` lo mezcla con lo que hay |
| `rect(x, y, width, height, color, alpha)` | un rectángulo lleno |
| `disc(x, y, radius, color, alpha)` | un círculo lleno de bordes suaves |
| `polygon([x, y, x, y, …], color, alpha)` | cualquier forma llena, de bordes suaves |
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

El código de todas está en `examples/arcade`, para leerlo y copiar de ahí:
[`anime.mjs`](../examples/arcade/anime.mjs), [`ascii.mjs`](../examples/arcade/ascii.mjs),
[`scenes.mjs`](../examples/arcade/scenes.mjs), y las curvas y colores que comparten en
[`brush.mjs`](../examples/arcade/brush.mjs).

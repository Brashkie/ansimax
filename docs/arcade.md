<div align="center">

# 🕹️ Games, landscapes and effects

All of it is text in a terminal.

**English** · [Español](arcade.es.md) · [← README](../README.md)

<img src="../media/tui-trailer.gif" alt="Ten scenes, one after another" width="720"/>

</div>

Five games to play, four landscapes and six effects. They come with the package, so
there is nothing else to install:

```bash
npm install ansimax
node node_modules/ansimax/examples/arcade/index.mjs            # a menu
node node_modules/ansimax/examples/arcade/index.mjs llama      # straight to one
```

| Key | |
|---|---|
| `esc` | back to the menu |
| `p` | stop time, or let it go on |
| `d` | let a game play itself |
| `ctrl+c` | leave |

A pixel is half a character, so the bigger the window and the smaller the font, the more
there is to see. They look best in a terminal with 24-bit colour.

## Games

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>Llama run</strong><br/><img src="../media/tui-llama.gif" alt="Llama run" width="420"/><br/><sub>Jump the cacti and the stones on the way to the mountains. It gets faster. <kbd>space</kbd>, <kbd>↑</kbd> or <kbd>enter</kbd> jumps, and jumps again in the air.</sub></td>
<td align="center" width="50%" valign="top"><strong>Maze</strong><br/><img src="../media/tui-maze.gif" alt="Maze" width="420"/><br/><sub>A labyrinth in 3D: one ray for each column of pixels, brick by brick, with a map in the corner. The arrows walk and turn.</sub></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Starship</strong><br/><img src="../media/tui-starship.gif" alt="Starship" width="420"/><br/><sub>Three layers of stars, saucers that come in waves, and explosions. The arrows fly and <kbd>space</kbd> fires.</sub></td>
<td align="center" width="50%" valign="top"><strong>Bricks</strong><br/><img src="../media/tui-bricks.gif" alt="Bricks" width="420"/><br/><sub>A paddle, a ball that leaves a trail, and a wall to take down. <kbd>←</kbd> and <kbd>→</kbd>; <kbd>space</kbd> starts again.</sub></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Snake</strong><br/><img src="../media/tui-snake.gif" alt="Snake" width="420"/><br/><sub>The one everybody knows, with a body that changes colour as it grows. Arrows; <kbd>space</kbd> turns to the right.</sub></td>
</tr>
</table>

## Landscapes

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>Andes</strong><br/><img src="../media/tui-andes.gif" alt="Andes" width="420"/><br/><sub>A whole day in the mountains: dawn, noon, sunset and stars, with mist between the ridges and a lake that reflects them.</sub></td>
<td align="center" width="50%" valign="top"><strong>City in the rain</strong><br/><img src="../media/tui-city.gif" alt="City in the rain" width="420"/><br/><sub>Windows that go on and off, a train, and neon on the wet street.</sub></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Aurora</strong><br/><img src="../media/tui-aurora.gif" alt="Aurora" width="420"/><br/><sub>Northern lights over a frozen lake.</sub></td>
<td align="center" width="50%" valign="top"><strong>Lighthouse</strong><br/><img src="../media/tui-lighthouse.gif" alt="Lighthouse" width="420"/><br/><sub>A beam that goes round, waves, and a boat on its way.</sub></td>
</tr>
</table>

## Effects

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>Planet</strong><br/><img src="../media/tui-planet.gif" alt="Planet" width="420"/><br/><sub>A lit sphere with continents and clouds that turn, a ring that passes behind it, and a moon.</sub></td>
<td align="center" width="50%" valign="top"><strong>Fire</strong><br/><img src="../media/tui-fire.gif" alt="Fire" width="420"/><br/><sub>Heat that rises, spreads and cools.</sub></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Fireworks</strong><br/><img src="../media/tui-fireworks.gif" alt="Fireworks" width="420"/><br/><sub>Sparks with gravity, twice: in the sky and in the water.</sub></td>
<td align="center" width="50%" valign="top"><strong>Tunnel</strong><br/><img src="../media/tui-tunnel.gif" alt="Tunnel" width="420"/><br/><sub>An endless one, from an angle and a distance for each pixel.</sub></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Lava</strong><br/><img src="../media/tui-lava.gif" alt="Lava" width="420"/><br/><sub>Blobs that join and part.</sub></td>
<td align="center" width="50%" valign="top"><strong>Life</strong><br/><img src="../media/tui-life.gif" alt="Life" width="420"/><br/><sub>Conway's game of life, where what has just died still glows. <kbd>space</kbd> sows it again.</sub></td>
</tr>
</table>

## Make your own

`createStage` is a widget like any other, and what it holds is pixels. `draw` is called
for each frame.

```js
import { createApp, createStage } from 'ansimax';

const ball = createStage({
  draw(pixels, time) {
    const { width, height } = pixels;
    pixels.clear(0x101020);
    const x = width / 2 + Math.cos(time * 2) * width * 0.3;
    const y = height - 5 - Math.abs(Math.sin(time * 3)) * height * 0.6;
    pixels.disc(x, height - 2, 5, 0x000000, 0.4);      // its shadow
    pixels.disc(x, y, 4, 0xffcc33);
  },
});

await createApp({ root: ball.spec }).done;             // Ctrl+C
```

A game is that and `onKey`. This one is whole:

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
    else return false;                                 // not for us
  },
  draw(pixels, time, step) {
    const { width, height } = pixels;
    x = Math.max(0, Math.min(width - 7, x));
    fruit.y += step * 22;                              // the same speed on any machine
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
      { height: 1, view: () => ` fruit: ${score}` },
      { height: '1fr', children: [game.spec] },
    ],
  },
});
app.focus('game');
await app.done;
```

What `pixels` can do. Colours are numbers, and what falls outside is left out:

| | |
|---|---|
| `clear(color)` | paint everything |
| `set(x, y, color, alpha)` · `get(x, y)` | one pixel; `alpha` mixes it with what is there |
| `rect(x, y, width, height, color, alpha)` | a filled rectangle |
| `disc(x, y, radius, color, alpha)` | a filled circle with soft edges |
| `line(x0, y0, x1, y1, color, alpha)` | a line |
| `sprite(rows, x, y, palette, flip)` | a drawing made of characters; one with no colour is transparent |
| `width` · `height` · `data` | the size, and the colours themselves as a `Uint32Array` |

And what a stage takes and does:

| | |
|---|---|
| `fps` | frames a second, 30 unless you say, 60 at most |
| `width` · `height` | a fixed size in pixels; without them it fills its box |
| `onKey(key)` | return `false` to let a key go on to others |
| `stage.pause()` · `stage.paused` | stop time, or let it go on |
| `stage.advance(seconds)` | move it by hand, for a test or a film |
| `stage.reset()` | back to zero |

Time only passes while the stage is on screen, and never by more than a tenth of a second
at once, so nothing jumps after a pause. With `NO_COLOR` it draws with characters by how
light each pixel is.

The code of all fifteen is in [`examples/arcade/scenes.mjs`](../examples/arcade/scenes.mjs),
to read and to take from.

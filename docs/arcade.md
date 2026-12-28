<div align="center">

# 🕹️ Anime, games, landscapes and letters

All of it is text in a terminal.

**English** · [Español](arcade.es.md) · [← README](../README.md)

<img src="../media/tui-trailer.gif" alt="Twelve scenes, one after another" width="720"/>

</div>

Four pieces of anime, five games to play, four landscapes, six effects and four made of
letters. They come with the package, so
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

## Anime

Kaede and the rest were made for this. She is a function: `Kaede(pixels, x, y, size, { open,
power, talk, wind })` draws her wherever she is needed, with her eyes shut or on fire.

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>Awakening</strong><br/><img src="../media/tui-awakening.gif" alt="Awakening" width="420"/><br/><sub>Her eyes are shut. Then they are not: light, fire and lines that run out from behind her.</sub></td>
<td align="center" width="50%" valign="top"><strong>Duel</strong><br/><img src="../media/tui-duel.gif" alt="Duel" width="420"/><br/><sub>Two swords under a red moon, and one move. The picture turns into ink and paper for as long as it lasts.</sub></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Spell</strong><br/><img src="../media/tui-spell.gif" alt="Spell" width="420"/><br/><sub>A circle that turns, letters nobody can read, and what comes out of it.</sub></td>
<td align="center" width="50%" valign="top"><strong>Summer</strong><br/><img src="../media/tui-summer.gif" alt="Summer" width="420"/><br/><sub>Clouds the size of cities, two friends on a hill, and the last train far below.</sub></td>
</tr>
</table>

## Letters that move

<table>
<tr>
<td align="center" width="50%" valign="top"><strong>Inked</strong><br/><img src="../media/tui-inked.gif" alt="Inked" width="420"/><br/><sub>The awakening, in ASCII. Each letter is the one whose ink falls where the light is.</sub></td>
<td align="center" width="50%" valign="top"><strong>Ring</strong><br/><img src="../media/tui-ring.gif" alt="Ring" width="420"/><br/><sub>A solid, turning and lit from above, made of nothing but letters.</sub></td>
</tr>
<tr>
<td align="center" width="50%" valign="top"><strong>Dotted</strong><br/><img src="../media/tui-dotted.gif" alt="Dotted" width="420"/><br/><sub>The duel, in braille dots.</sub></td>
<td align="center" width="50%" valign="top"><strong>Downpour</strong><br/><img src="../media/tui-downpour.gif" alt="Downpour" width="420"/><br/><sub>It rains characters.</sub></td>
</tr>
</table>

## Your own animations

Any PNG, JPEG, GIF or video plays in the terminal. `m` changes how it is drawn, `space` stops it,
and `←` and `→` go a frame at a time:

```bash
node node_modules/ansimax/examples/arcade/play.mjs cat.gif             # PNG, JPEG or GIF
node node_modules/ansimax/examples/arcade/play.mjs photo.png ascii
node node_modules/ansimax/examples/arcade/play.mjs film.mp4 ascii         # any video, if ffmpeg is installed
```

<img src="../media/tui-picture.gif" alt="One animation, four ways" width="860"/>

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

How it is drawn is one word, `mode`:

| `mode` | |
|---|---|
| `'blocks'` | two pixels to a character, exact. The default |
| `'fine'` | eight to a character, in the shape and the two colours closest to them |
| `'ascii'` | eight to a character, as the letter whose ink falls where the light is |
| `'braille'` | eight to a character, as dots |

The last three have twice the pixels each way, so the same drawing comes out sharper with
nothing else to change.

What `pixels` can do. Colours are numbers, and what falls outside is left out:

| | |
|---|---|
| `clear(color)` | paint everything |
| `set(x, y, color, alpha)` · `get(x, y)` | one pixel; `alpha` mixes it with what is there |
| `rect(x, y, width, height, color, alpha)` | a filled rectangle |
| `disc(x, y, radius, color, alpha)` | a filled circle with soft edges |
| `polygon([x, y, x, y, …], color, alpha)` | any filled shape, with smooth edges |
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

The code of all of them is in `examples/arcade`, to read and to take from:
[`anime.mjs`](../examples/arcade/anime.mjs), [`ascii.mjs`](../examples/arcade/ascii.mjs),
[`scenes.mjs`](../examples/arcade/scenes.mjs), and the curves and colours they share in
[`brush.mjs`](../examples/arcade/brush.mjs).

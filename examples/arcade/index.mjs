/**
 * Games, anime, landscapes, effects and letters that move, in your terminal.
 *
 *   node examples/arcade/index.mjs             a menu
 *   node examples/arcade/index.mjs llama       straight to one
 *
 * `esc` goes back to the menu, `p` stops time, `d` lets a game play itself, and
 * `ctrl+c` leaves. The bigger the window, the more there is to see.
 */
import { createApp, createKeyHints, createOptionList, createScreen, createTitleBar } from 'ansimax';
import * as anime from './anime.mjs';
import * as letters from './ascii.mjs';
import * as drawn from './scenes.mjs';

const scenes = { ...drawn, ...anime, ...letters };

const ABOUT = {
  llama: 'jump the cacti: space', starship: 'arrows to fly, space to fire', snake: 'arrows', bricks: '← →', maze: 'arrows to walk',
  awakening: 'her eyes are shut', duel: 'two swords and a red moon', summer: 'the last train', spell: 'a circle that turns',
  andes: 'a day in the mountains', aurora: 'northern lights', city: 'rain and a train', lighthouse: 'a boat at night',
  fire: 'heat rises', planet: 'with a ring and a moon', fireworks: 'over the water', tunnel: 'do not look too long', lava: 'slow and warm', life: "Conway's",
  ring: 'a solid made of letters', inked: 'the awakening, in letters', dotted: 'the duel, in dots', downpour: 'it rains characters',
};
const names = Object.keys(ABOUT);
const asked = process.argv[2];
if (asked !== undefined && !names.includes(asked)) {
  console.error(`nothing is called "${asked}". There are: ${names.join(', ')}`);
  process.exit(1);
}

let playing = null;
let alone = false;
const play = (name) => {
  playing = scenes[name]();
  alone = false;
  app.redraw();
  app.focus('stage');
};
const leave = () => {
  if (playing === null) return false;
  playing = null;
  app.redraw();
  app.focus('menu');
};

const menu = createOptionList({
  id: 'menu', height: '1fr', onSelect: (name) => play(name),
  options: names.map((name) => ({ value: name, label: `${name.padEnd(12)}${ABOUT[name]}` })),
});
const front = {
  layout: 'rows',
  children: [
    createTitleBar({ title: 'ansimax arcade' }).spec,
    { height: '1fr', children: [{ float: { x: 'center', y: 'center' }, width: 46, height: Math.min(names.length + 2, Math.max(8, (process.stdout.rows ?? 24) - 4)), border: 'rounded', title: 'choose', children: [menu.spec] }] },
  ],
};
const hints = createKeyHints({
  hints: () => (playing === null ? [{ key: 'enter', label: 'play' }, { key: 'ctrl+c', label: 'quit' }]
    : [{ key: 'esc', label: 'menu' }, { key: 'p', label: 'pause' }, ...(playing.demo ? [{ key: 'd', label: alone ? 'play it yourself' : 'let it play' }] : []), { key: 'ctrl+c', label: 'quit' }]),
});

const screen = createScreen();
screen.enter();
const app = createApp({
  mouse: true,
  styles: 'dracula',
  root: {
    layout: 'rows',
    get children() {
      return [playing === null ? front : { height: '1fr', children: [playing.root] }, hints.spec];
    },
  },
  keys: {
    escape: leave,
    p: () => (playing === null ? false : playing.stage.pause()),
    d: () => {
      if (!playing?.demo) return false;
      alone = !alone;
    },
  },
});
const hand = setInterval(() => {
  if (alone && playing !== null && !playing.stage.paused) playing.demo(0.03);
}, 30);
if (asked === undefined) app.focus('menu');
else play(asked);
await app.done;
clearInterval(hand);
screen.exit();

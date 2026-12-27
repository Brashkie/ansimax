/**
 * Every widget, in your terminal.
 *
 *   node examples/gallery/index.mjs            one after another
 *   node examples/gallery/index.mjs editor     only that one
 *
 * `ctrl+n` and `ctrl+b` go to the next and the one before, `ctrl+t` changes the
 * theme, `ctrl+c` leaves. The mouse works everywhere.
 */
import { createApp, createKeyHints, createScreen, createSwitcher, createTitleBar, signal, themes } from 'ansimax';
import * as scenes from './scenes.mjs';

const asked = process.argv[2];
const all = Object.entries(scenes).filter(([, make]) => typeof make === 'function');
const names = all.map(([name]) => name).filter((name) => asked === undefined || name === asked);
if (names.length === 0) {
  console.error(`no scene is called "${asked}". There are: ${all.map(([name]) => name).join(', ')}`);
  process.exit(1);
}

const made = Object.fromEntries(names.map((name) => [name, scenes[name]()]));
const at = signal(0);
const theme = signal('dracula');
const switcher = createSwitcher({
  items: Object.fromEntries(names.map((name) => [name, {
    width: '1fr', height: '1fr', children: [{ width: made[name].width, height: made[name].height, float: { x: 'center', y: 'center' }, children: [made[name].root] }],
  }])),
});

const go = (by) => {
  at.set((at.get() + by + names.length) % names.length);
  const name = names[at.get()];
  switcher.show(name);
  app.focus(made[name].focus);
};
const nextTheme = () => {
  const list = themes.list();
  theme.set(list[(list.indexOf(theme.get()) + 1) % list.length]);
};

const screen = createScreen();
screen.enter();

// A scene may answer keys of its own, but only while it is the one on screen.
const own = [...new Set(names.flatMap((name) => Object.keys(made[name].keys ?? {})))];
const app = createApp({
  mouse: 'motion',
  styles: () => theme.get(),
  root: {
    layout: 'rows',
    children: [
      createTitleBar({ title: 'ansimax', subtitle: () => names[at.get()], right: () => `${at.get() + 1}/${names.length}  ${theme.get()}` }).spec,
      switcher.spec,
      createKeyHints({ hints: [{ key: 'ctrl+n', label: 'next' }, { key: 'ctrl+b', label: 'back' }, { key: 'ctrl+t', label: 'theme' }, { key: 'tab', label: 'move' }, { key: 'ctrl+c', label: 'quit' }] }).spec,
    ],
  },
  keys: {
    ...Object.fromEntries(own.map((key) => [key, (event) => made[names[at.get()]].keys?.[key]?.(event) ?? false])),
    'ctrl+n': () => go(1),
    'ctrl+b': () => go(-1),
    'ctrl+t': nextTheme,
  },
});
const clock = setInterval(() => made[names[at.get()]].step?.(), 250);
app.focus(made[names[0]].focus);
await app.done;
clearInterval(clock);
screen.exit();

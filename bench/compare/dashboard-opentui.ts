// The same dashboard as dashboard-ansimax.mjs, on OpenTUI. Not a dependency:
// run it from a directory of its own.
//
//   mkdir /tmp/otui && cd /tmp/otui && bun add @opentui/core
//   cp <repo>/bench/compare/dashboard-opentui.ts . && bun dashboard-opentui.ts one
//
// Times the renderer's own test harness, which lays out, draws and diffs in the
// native core and writes nowhere.
import { BoxRenderable, ScrollBoxRenderable, TextRenderable, fg, t } from '@opentui/core';
import { createTestRenderer } from '@opentui/core/testing';

const mode = process.argv[2] ?? 'one';
const rows = mode.startsWith('list-') ? Number(mode.slice(5)) : 0;
const { renderer, renderOnce } = await createTestRenderer(rows > 0 ? { width: 100, height: 40 } : { width: 200, height: 50 });
const content = (v: number) => t`${fg('#00aa00')('cpu')} ${v}\nmemory ${fg('#c87828')(String((v * 7) % 1000))} MB\nstatus ok`;

const list = new ScrollBoxRenderable(renderer, { width: 100, height: 40 });
if (rows > 0) renderer.root.add(list);
for (let i = 0; i < rows; i++) list.add(new TextRenderable(renderer, { content: `row ${i} of the long list with some text` }));

const texts: TextRenderable[] = [];
const root = new BoxRenderable(renderer, { flexDirection: 'column', width: 200, height: 50 });
if (rows === 0) renderer.root.add(root);
for (let r = 0; r < 10; r++) {
  const row = new BoxRenderable(renderer, { flexDirection: 'row', height: 5, width: 200 });
  root.add(row);
  for (let c = 0; c < 4; c++) {
    const box = new BoxRenderable(renderer, { width: 50, height: 5, border: true, title: `panel ${r * 4 + c}` });
    const text = new TextRenderable(renderer, { content: content(0) });
    box.add(text);
    row.add(box);
    texts.push(text);
  }
}

let n = 0;
const step = async () => {
  n++;
  if (rows > 0) list.scrollTop = n % (rows - 40);
  else if (mode === 'one') (texts[n % 40] as TextRenderable).content = content(n);
  else for (const text of texts) text.content = content(n);
  await renderOnce();
};
const FRAMES = mode === 'one' ? 1500 : 800;
for (let i = 0; i < FRAMES; i++) await step();
const times: number[] = [];
for (let round = 0; round < 9; round++) {
  const start = process.hrtime.bigint();
  for (let i = 0; i < FRAMES; i++) await step();
  times.push(Number(process.hrtime.bigint() - start) / FRAMES / 1000);
}
times.sort((a, b) => a - b);
console.log(`${mode}: ${times[0]!.toFixed(1)}-${times[8]!.toFixed(1)} µs a frame, median ${times[4]!.toFixed(1)}`);
renderer.destroy();
process.exit(0);

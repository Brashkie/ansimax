/** A frame as a picture. */
import { createButton, createPilot, frameToSvg } from '../index.js';

describe('frameToSvg (v1.14.1)', () => {
  it('states where every run starts and how wide it is', () => {
    const svg = frameToSvg(['ab  cd'], { fontSize: 10, padding: 0 });
    expect(svg).toContain('width="36" height="13"');
    expect(svg).toContain('<text x="0" y="9.88" textLength="12" fill="#d8dee9">ab</text>');
    expect(svg).toContain('<text x="24" y="9.88" textLength="12" fill="#d8dee9">cd</text>');
  });

  it('gives wide text two columns', () => {
    expect(frameToSvg(['日本'], { fontSize: 10, padding: 0 })).toContain('textLength="24"');
  });

  it('draws colours of every kind, and what each attribute looks like', () => {
    const svg = frameToSvg([
      '\x1b[31mr\x1b[0m\x1b[38;5;196mc\x1b[0m\x1b[38;5;240mg\x1b[0m\x1b[38;2;1;2;3mt\x1b[0m',
      '\x1b[1mb\x1b[0m\x1b[3mi\x1b[0m\x1b[2md\x1b[0m\x1b[4mu\x1b[0m\x1b[9ms\x1b[0m\x1b[7mv\x1b[0m\x1b[44m \x1b[0m',
    ]);
    for (const part of ['#cc6666', '#ff0000', '#585858', '#010203', 'font-weight="700"', 'font-style="italic"',
      'opacity="0.6"', 'stroke="#d8dee9"', 'fill="#6a9fd8"', 'fill="#1a1b26">v<']) expect(svg).toContain(part);
  });

  it('draws lines and blocks as shapes, and leaves other symbols to the font', () => {
    const svg = frameToSvg(['╭─┼┐', '▀▃█▌▐', '\x1b[2m│\x1b[0m▒'], { padding: 0 });
    expect(svg.match(/fill="none"/g)).toHaveLength(5);
    expect(svg.match(/<path[^>]*crispEdges/g)).toHaveLength(5);
    expect(svg).toContain('Q');
    expect(svg).toContain('>▒</text>');
  });

  it('puts a title above, and never lets text become markup', () => {
    const svg = frameToSvg(['<b> & "c"'], { title: '<x>', background: '#000000', foreground: '#ffffff', fontFamily: 'A"B' });
    expect(svg).toContain('&lt;x&gt;');
    expect(svg).toContain('&lt;b&gt; &amp; &quot;c&quot;');
    expect(svg).toContain('A&quot;B');
    expect(svg.match(/<circle/g)).toHaveLength(3);
    expect(frameToSvg([])).toContain('<svg');
  });

  it('is what a pilot sees', () => {
    const p = createPilot({ width: 12, height: 1, root: createButton({ label: 'Go' }).spec });
    expect(p.svg()).toContain('>[ Go ]</text>');
    p.stop();
  });
});

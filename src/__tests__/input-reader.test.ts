import {
  createInputReader, createKeymap, matchKey, parseKey, parseKeys, type InputEvent,
} from '../input/index.js';

const names = (events: readonly InputEvent[]): string[] =>
  events.map((e) => (
    e.type === 'key' ? e.key.name
      : e.type === 'paste' ? `paste:${e.text}`
      : e.type === 'focus' ? `focus:${e.focused}`
      : `mouse:${e.mouse.action}`
  ));

describe('createInputReader — chunk boundaries (v1.12.1)', () => {
  it('completes a sequence split across two chunks', () => {
    // The bug this exists for: `parseKeys` is stateless, so a held arrow key
    // split by the OS reported `unknown` for the `\x1b[` half and the LETTER
    // `A` for the rest — a stray capital A in whatever was focused.
    expect(parseKeys('\x1b[').map((k) => k.name)).toEqual(['unknown']);
    expect(parseKeys('A').map((k) => k.name)).toEqual(['A']);

    const reader = createInputReader();
    expect(names(reader.feed('\x1b['))).toEqual([]);
    expect(names(reader.feed('A'))).toEqual(['up']);
  });

  it('completes one split three ways', () => {
    const reader = createInputReader();
    expect(names(reader.feed('\x1b'))).toEqual([]);
    expect(names(reader.feed('[1;5'))).toEqual([]);
    expect(names(reader.feed('C'))).toEqual(['right']);
  });

  it('keeps a mouse report whole across a split', () => {
    const reader = createInputReader();
    expect(names(reader.feed('\x1b[<0;10'))).toEqual([]);
    const events = reader.feed(';5M');
    expect(names(events)).toEqual(['mouse:down']);
    expect(events[0]).toMatchObject({ type: 'mouse', mouse: { x: 10, y: 5, button: 'left' } });
  });

  it('holds a lone ESC rather than guessing, and a flush resolves it', () => {
    const reader = createInputReader();
    expect(names(reader.feed('\x1b'))).toEqual([]);
    expect(reader.pending()).toBe('\x1b');
    expect(names(reader.flush())).toEqual(['escape']);
    expect(reader.pending()).toBe('');
  });

  it('does not turn a split arrow into Escape and a bracket', () => {
    const reader = createInputReader();
    expect(names(reader.feed('a\x1b'))).toEqual(['a']);
    expect(names(reader.feed('[B'))).toEqual(['down']);
  });

  it('treats ESC ESC as an Escape and holds the second', () => {
    const reader = createInputReader();
    expect(names(reader.feed('\x1b\x1b'))).toEqual(['escape']);
    expect(names(reader.flush())).toEqual(['escape']);
  });

  it('holds half an astral code point instead of splitting it', () => {
    const reader = createInputReader();
    expect(names(reader.feed('\ud83d'))).toEqual([]);
    expect(names(reader.feed('\ude00'))).toEqual(['😀']);
  });

  it('holds half an astral code point after an Alt prefix', () => {
    const reader = createInputReader();
    expect(names(reader.feed('\x1b\ud83d'))).toEqual([]);
    const events = reader.feed('\ude00');
    expect(names(events)).toEqual(['😀']);
    expect(events[0]).toMatchObject({ type: 'key', key: { meta: true } });
  });

  it('gives up on a sequence that never finishes', () => {
    const reader = createInputReader({ maxPending: 8 });
    expect(names(reader.feed(`\x1b[${'9'.repeat(20)}`))).toEqual(['unknown']);
    expect(reader.pending()).toBe('');
  });

  it('gives up on a truncated SS3 only when forced', () => {
    const reader = createInputReader();
    expect(names(reader.feed('\x1bO'))).toEqual([]);
    expect(names(reader.flush())).toEqual(['unknown']);
  });

  it('ignores an empty or non-string chunk', () => {
    const reader = createInputReader();
    expect(reader.feed('')).toEqual([]);
    expect(reader.feed(null as unknown as string)).toEqual([]);
  });

  it('forgets everything on reset', () => {
    const reader = createInputReader();
    reader.feed('\x1b[200~half');
    expect(reader.pasting).toBe(true);
    reader.reset();
    expect(reader.pasting).toBe(false);
    expect(reader.pending()).toBe('');
  });
});

describe('createInputReader — bracketed paste (v1.12.1)', () => {
  it('delivers a multi-line paste as one event, not as Enter presses', () => {
    // Without this a 50-line paste is 50 Enter presses and an editor runs
    // them as 50 commands. That is the whole reason the protocol exists.
    expect(parseKeys('\x1b[200~a\rb\x1b[201~').map((k) => k.name))
      .toEqual(['unknown', 'a', 'return', 'b', 'unknown']);

    const reader = createInputReader();
    expect(names(reader.feed('\x1b[200~one\rtwo\r\nthree\x1b[201~')))
      .toEqual(['paste:one\ntwo\nthree']);
  });

  it('does not interpret control characters inside a paste', () => {
    const reader = createInputReader();
    const events = reader.feed('\x1b[200~a\x03b\x1b[201~');
    expect(events).toEqual([{ type: 'paste', text: 'a\x03b' }]);
  });

  it('recognizes a start marker split across chunks', () => {
    const reader = createInputReader();
    expect(names(reader.feed('\x1b[200'))).toEqual([]);
    expect(names(reader.feed('~ab\x1b[201~'))).toEqual(['paste:ab']);
  });

  it('recognizes an end marker split across chunks', () => {
    const reader = createInputReader();
    expect(names(reader.feed('\x1b[200~hello\x1b[20'))).toEqual([]);
    expect(names(reader.feed('1~'))).toEqual(['paste:hello']);
  });

  it('carries on with the keys that follow a paste', () => {
    const reader = createInputReader();
    expect(names(reader.feed('\x1b[200~ab\x1b[201~\x1b[A'))).toEqual(['paste:ab', 'up']);
  });

  it('delivers an oversized paste in pieces rather than holding it all', () => {
    const reader = createInputReader({ maxPaste: 4 });
    expect(names(reader.feed('\x1b[200~abcdefghij\x1b[201~')))
      .toEqual(['paste:abcd', 'paste:efgh', 'paste:ij']);
  });

  it('does not split a CRLF across two pieces', () => {
    // Cut between the CR and the LF and the pair normalizes to two newlines
    // instead of one, so the cut moves back a character.
    const reader = createInputReader({ maxPaste: 4 });
    const texts = reader.feed('\x1b[200~abc\r\nxyz\x1b[201~')
      .map((e) => (e.type === 'paste' ? e.text : ''));
    expect(texts.join('')).toBe('abc\nxyz');
    expect(texts.join('')).not.toContain('\n\n');
  });

  it('hands over what it has when flushed mid-paste', () => {
    const reader = createInputReader();
    reader.feed('\x1b[200~ab');
    expect(names(reader.flush())).toEqual(['paste:ab']);
    expect(reader.pasting).toBe(false);
  });

  it('reports what is held mid-paste', () => {
    const reader = createInputReader();
    reader.feed('\x1b[200~abcdefgh');
    expect(reader.pending()).toContain('abc');
  });

  it('holds a megabyte-sized paste in bounded pieces', () => {
    const reader = createInputReader({ maxPaste: 1024 });
    const events = reader.feed(`\x1b[200~${'x'.repeat(4096)}\x1b[201~`);
    expect(events).toHaveLength(5);
    for (const event of events) {
      if (event.type === 'paste') expect(event.text.length).toBeLessThanOrEqual(1024);
    }
  });
});

describe('createInputReader — focus reporting (v1.12.1)', () => {
  it('decodes focus in and focus out', () => {
    const reader = createInputReader();
    expect(names(reader.feed('\x1b[I\x1b[O'))).toEqual(['focus:true', 'focus:false']);
  });

  it('does not confuse CSI O with SS3 O', () => {
    const reader = createInputReader();
    expect(names(reader.feed('\x1bOA'))).toEqual(['up']);
  });
});

describe('parseKey — astral keys (v1.12.1)', () => {
  it('reads an emoji as the key it is', () => {
    // Up to 1.12.0 every astral code point parsed as `unknown`, so a text
    // field could not accept one at all.
    expect(parseKey('😀').name).toBe('😀');
    expect(parseKey('𝄞').name).toBe('𝄞');
    expect(parseKey('\x1b😀')).toMatchObject({ name: '😀', meta: true });
  });

  it('still reads the keys it always did', () => {
    expect(parseKey('ñ').name).toBe('ñ');
    expect(parseKey('a').name).toBe('a');
    expect(parseKey('\x1b').name).toBe('escape');
    expect(parseKey('\x1b[').name).toBe('unknown');
    expect(parseKey('\x1b[A').name).toBe('up');
    expect(parseKey('\x1bOA').name).toBe('up');
  });
});

describe('parseKey — the kitty keyboard protocol (v1.12.1)', () => {
  it('reads a key as its unshifted code point', () => {
    // Ctrl+Shift+A is `CSI 97;6u`, never `CSI 65`, so a binding does not have
    // to know the layout.
    expect(parseKey('\x1b[97u')).toMatchObject({ name: 'a', ctrl: false, shift: false });
    expect(parseKey('\x1b[97;5u')).toMatchObject({ name: 'a', ctrl: true, shift: false });
    expect(parseKey('\x1b[97;6u')).toMatchObject({ name: 'a', ctrl: true, shift: true });
  });

  it('tells Ctrl+Enter from Enter, which no legacy terminal could', () => {
    expect(parseKey('\x1b[13;5u')).toMatchObject({ name: 'return', ctrl: true });
    expect(parseKey('\x1b[27u').name).toBe('escape');
    expect(parseKey('\x1b[9;2u')).toMatchObject({ name: 'tab', shift: true });
    expect(parseKey('\x1b[127u').name).toBe('backspace');
  });

  it('decodes super, hyper and the lock states', () => {
    expect(parseKey('\x1b[97;9u')).toMatchObject({ name: 'a', super: true });
    expect(parseKey('\x1b[97;17u')).toMatchObject({ name: 'a', hyper: true });
    expect(parseKey('\x1b[97;65u')).toMatchObject({ name: 'a', capsLock: true });
    expect(parseKey('\x1b[97;129u')).toMatchObject({ name: 'a', numLock: true });
  });

  it('leaves a modifier it cannot report absent rather than false', () => {
    expect(parseKey('\x1b[97u').super).toBeUndefined();
    expect(parseKey('a').capsLock).toBeUndefined();
  });

  it('decodes press, repeat and release', () => {
    expect(parseKey('\x1b[97;1:1u').kind).toBe('press');
    expect(parseKey('\x1b[97;1:2u').kind).toBe('repeat');
    expect(parseKey('\x1b[97;1:3u').kind).toBe('release');
    expect(parseKey('\x1b[97u').kind).toBeUndefined();
  });

  it('decodes an event type on the legacy forms too', () => {
    expect(parseKey('\x1b[1;5:3C')).toMatchObject({ name: 'right', ctrl: true, kind: 'release' });
    expect(parseKey('\x1b[3;5:3~')).toMatchObject({ name: 'delete', ctrl: true, kind: 'release' });
    expect(parseKey('\x1b[1;5C')).toMatchObject({ name: 'right', ctrl: true });
  });

  it('reports the text a key produced, when the terminal sends it', () => {
    expect(parseKey('\x1b[97;2;65u')).toMatchObject({ name: 'a', shift: true, text: 'A' });
    expect(parseKey('\x1b[97;1;104:105u').text).toBe('hi');
    expect(parseKey('\x1b[97u').text).toBeUndefined();
  });

  it('ignores a text field that is not code points', () => {
    expect(parseKey('\x1b[97;1;99999999u').text).toBeUndefined();
  });

  it('names the functional keys from the specification, not from a guess', () => {
    // F13 starts at 57376 rather than continuing the previous block, which is
    // exactly the number a reasonable guess gets wrong.
    expect(parseKey('\x1b[57376u').name).toBe('f13');
    expect(parseKey('\x1b[57398u').name).toBe('f35');
    expect(parseKey('\x1b[57358u').name).toBe('capslock');
    expect(parseKey('\x1b[57363u').name).toBe('menu');
    expect(parseKey('\x1b[57399u').name).toBe('kp0');
    expect(parseKey('\x1b[57408u').name).toBe('kp9');
    expect(parseKey('\x1b[57409u').name).toBe('kpdecimal');
    expect(parseKey('\x1b[57414u').name).toBe('kpenter');
    expect(parseKey('\x1b[57428u').name).toBe('mediaplay');
    expect(parseKey('\x1b[57440u').name).toBe('volumemute');
    expect(parseKey('\x1b[57441u').name).toBe('leftshift');
    expect(parseKey('\x1b[57454u').name).toBe('isolevel5shift');
  });

  it('refuses to invent a name for an unassigned private-use code', () => {
    expect(parseKey('\x1b[57344u').name).toBe('unknown');
    expect(parseKey('\x1b[99999999u').name).toBe('unknown');
    expect(parseKey('\x1b[u').name).toBe('unknown');
    expect(parseKey('\x1b[1u').name).toBe('unknown');
  });

  it('reads the alternate key codes without tripping over them', () => {
    expect(parseKey('\x1b[97:65u').name).toBe('a');
    expect(parseKey('\x1b[97:65:97;2u')).toMatchObject({ name: 'a', shift: true });
    expect(parseKey('\x1b[97::97u').name).toBe('a');
  });

  it('reads a kitty sequence through the reader as well', () => {
    const reader = createInputReader();
    expect(names(reader.feed('\x1b[97;5u'))).toEqual(['a']);
  });
});

describe('matchKey — with the protocol on (v1.12.1)', () => {
  it('never matches a release', () => {
    // With event reporting on, every key produces a press and a release.
    // Matching both fires every binding twice.
    expect(matchKey(parseKey('\x1b[97;1:3u'), 'a')).toBe(false);
    expect(matchKey(parseKey('\x1b[97;1:2u'), 'a')).toBe(true);
    expect(matchKey(parseKey('\x1b[97;1:1u'), 'a')).toBe(true);
  });

  it('matches super and hyper exactly', () => {
    expect(matchKey(parseKey('\x1b[97;9u'), 'super+a')).toBe(true);
    expect(matchKey(parseKey('\x1b[97;9u'), 'cmd+a')).toBe(true);
    expect(matchKey(parseKey('\x1b[97;9u'), 'win+a')).toBe(true);
    expect(matchKey(parseKey('\x1b[97;9u'), 'a')).toBe(false);
    expect(matchKey(parseKey('\x1b[97u'), 'super+a')).toBe(false);
    expect(matchKey(parseKey('\x1b[97;17u'), 'hyper+a')).toBe(true);
  });

  it('ignores the lock states, so Caps Lock does not break every binding', () => {
    expect(matchKey(parseKey('\x1b[97;65u'), 'a')).toBe(true);
    expect(matchKey(parseKey('\x1b[97;129u'), 'a')).toBe(true);
    expect(matchKey(parseKey('\x1b[97;69u'), 'ctrl+a')).toBe(true);
  });

  it('keeps meaning Alt by `meta`, and Super by `super`', () => {
    // Kitty reports an X11 Meta of its own on bit 32. This library's `meta`
    // has always meant Alt, so the two must not be conflated.
    expect(matchKey(parseKey('\x1b[97;3u'), 'alt+a')).toBe(true);
    expect(matchKey(parseKey('\x1b[97;3u'), 'meta+a')).toBe(true);
    expect(matchKey(parseKey('\x1b[97;33u'), 'a')).toBe(true);
  });

  it('still matches everything it matched before', () => {
    expect(matchKey(parseKey('\x03'), 'ctrl+c')).toBe(true);
    expect(matchKey(parseKey('\x1b[Z'), 'shift+tab')).toBe(true);
    expect(matchKey(parseKey('\x1b[3~'), 'del')).toBe(true);
    expect(matchKey(parseKey('q'), 'q')).toBe(true);
    expect(matchKey(parseKey('q'), 'ctrl+q')).toBe(false);
    expect(matchKey(parseKey('q'), '')).toBe(false);
    expect(matchKey(parseKey('q'), 'ctrl+shift')).toBe(false);
    expect(matchKey(null as unknown as never, 'q')).toBe(false);
    expect(matchKey(parseKey('q'), null as unknown as string)).toBe(false);
  });
});

describe('createKeymap — the new modifiers (v1.12.1)', () => {
  it('canonicalizes super and hyper the way it does the rest', () => {
    const keys = createKeymap();
    keys.bind('cmd+k', () => {});
    keys.bind('Hyper+Shift+X', () => {});
    expect(keys.bindings()).toEqual(['super+k', 'hyper+shift+x']);
    // The same binding written another way is the same slot, not a second one.
    keys.bind('win+k', () => {});
    expect(keys.bindings()).toHaveLength(2);
  });

  it('dispatches on them', () => {
    const hits: string[] = [];
    const keys = createKeymap({ 'super+k': () => hits.push('super') });
    expect(keys.handle(parseKey('\x1b[107;9u'))).toBe(true);
    expect(keys.handle(parseKey('\x1b[107u'))).toBe(false);
    expect(hits).toEqual(['super']);
  });
});

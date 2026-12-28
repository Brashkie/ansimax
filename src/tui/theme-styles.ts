/**
 * ansimax/tui/theme-styles — a stylesheet for every widget, from a theme.
 *
 * A theme is twelve colours; a gallery is thirty-odd widgets with cursors,
 * headers, placeholders and borders. This is the one place that says which goes
 * where, so an application gets a finished look by naming a theme and changes
 * any of it by adding a rule.
 *
 * Text placed on a coloured block is black or white, whichever reads better on
 * it, worked out from the two colours' luminance instead of being chosen by eye
 * for one theme and wrong on the next.
 *
 * @module
 * @since 1.14.1
 */

import { themes, type Theme } from '../themes/index.js';
import { codedError, contrastRatio, hexToRgb, mixColors, rgbToHex } from '../utils/helpers.js';
import { createStyleSheet, type StyleRules, type StyleSheet } from './styles.js';

const on = (bg: string, theme: Theme): string => {
  const back = hexToRgb(bg);
  return contrastRatio(back, hexToRgb(theme.bg)) >= contrastRatio(back, hexToRgb(theme.text))
    ? theme.bg : theme.text;
};

/**
 * The rules a theme gives every widget.
 *
 * Plain rules rather than a finished sheet, so they can be spread into your
 * own: a later rule wins a tie, which is all overriding takes.
 *
 * @example
 * ```js
 * import { createStyleSheet, themeRules } from 'ansimax';
 *
 * const styles = createStyleSheet({
 *   ...themeRules('nord'),
 *   'button.primary': { bg: '#ff8800' },
 * });
 * ```
 *
 * @since 1.14.1
 */
export const themeRules = (theme: string | Theme): StyleRules => {
  const t = typeof theme === 'string' ? themes.get(theme) : theme;
  if (t === null || typeof t !== 'object') {
    throw codedError('ANSIMAX_UNKNOWN_THEME', `ANSIMAX_UNKNOWN_THEME: no theme is called "${String(theme)}"`, 'range');
  }
  const mix = (a: string, b: string, amount: number): string => {
    const { r, g, b: blue } = mixColors(a, b, amount);
    return rgbToHex(r, g, blue);
  };
  // A theme's quiet colours are often too quiet for text: nudged towards the
  // text colour until they can be read, and left alone when they already can.
  const legible = (colour: string): string => {
    for (let step = 0; step < 10; step++) {
      const tried = mix(colour, t.text, step / 10);
      if (contrastRatio(hexToRgb(tried), hexToRgb(t.bg)) >= 3.2) return tried;
    }
    return t.text;
  };
  const muted = legible(t.muted);
  const info = legible(t.info);
  const field = mix(t.bg, t.text, 0.07);
  const raised = mix(t.bg, t.text, 0.14);
  const success = t.success ?? t.accent;
  const block = (bg: string) => ({ bg, color: on(bg, t) });

  return {
    screen: { color: t.text, bg: t.bg },
    '*': { borderColor: mix(t.bg, t.text, 0.35) },
    '*:focus-within': { borderColor: t.primary },
    '*:focus': { borderColor: t.accent },

    button: { bg: raised },
    'button.primary': block(t.primary),
    'button.success': block(success),
    'button.warning': block(t.warning),
    'button.error': block(t.error),
    'button:hover': { bold: true },
    'button:disabled': { dim: true },
    'label.button:focus': { bold: true, underline: true },

    input: { bg: field },
    'masked-input': { bg: field },
    select: { bg: field },
    'text-area': { bg: field },
    placeholder: { color: muted },
    suggestion: { color: muted },
    message: { color: t.error },
    selection: { bg: mix(t.bg, t.primary, 0.45) },
    'line-number': { color: muted },
    'line-number:current': { color: t.text, bold: true },
    current: { bg: mix(t.bg, t.text, 0.12) },

    // What is chosen: loud where the keyboard is, quiet where it is not.
    cursor: { bg: mix(t.bg, t.primary, 0.3) },
    'cursor:focus': block(t.primary),
    header: { bold: true, color: t.accent },
    'disabled-row': { color: muted },
    match: { bold: true, color: t.warning },
    guide: { color: mix(t.bg, t.text, 0.35) },

    'data-table': { bg: field },
    fixed: { bg: raised, bold: true },
    tree: { bg: field },
    'option-list': { bg: field },
    'selection-list': { bg: field },
    'list-view': { bg: field },
    'list-item:current': { bg: mix(t.bg, t.primary, 0.2) },
    'list-item:live': { bg: mix(t.bg, t.primary, 0.38) },
    log: { bg: field },

    tab: { color: muted },
    'tab:active': { bold: true, color: t.accent },
    rule: { color: mix(t.bg, t.text, 0.35) },
    'title-bar': { ...block(t.primary), bold: true },
    'status-bar': { bg: raised },
    'key-hints': { bg: raised },
    key: { bold: true, color: t.accent },
    menu: { bg: raised },
    'menu-bar': { bg: raised },
    modal: { bg: raised, borderColor: t.accent },
    palette: { bg: raised },
    tooltip: { bg: mix(t.bg, t.info, 0.25) },

    'toast-info': { bg: mix(t.bg, t.info, 0.25) },
    'toast-success': { bg: mix(t.bg, success, 0.25) },
    'toast-warning': { bg: mix(t.bg, t.warning, 0.25) },
    'toast-error': { bg: mix(t.bg, t.error, 0.3) },

    link: { color: info },
    digits: { color: t.accent },
    chart: { color: info },
    fill: { color: t.primary },
    track: { color: mix(t.bg, t.text, 0.3) },
    spinner: { color: t.accent },
    speaker: { ...block(t.primary), bold: true },
    'speaker-next': { color: t.accent },
    'kanban-card': { bg: raised },
    'kanban-card:current': block(mix(t.bg, t.primary, 0.75)),
    'kanban-column:over': { borderColor: t.accent },
    'activity-label': { color: muted },
    'activity-0': { color: mix(t.bg, t.text, 0.13) },
    'activity-1': { color: mix(t.bg, success, 0.35) },
    'activity-2': { color: mix(t.bg, success, 0.55) },
    'activity-3': { color: mix(t.bg, success, 0.78) },
    'activity-4': { color: success },
    today: { bold: true, underline: true },
    weekend: { color: muted },
    added: { bg: mix(t.bg, success, 0.25) },
    removed: { bg: mix(t.bg, t.error, 0.25) },

    'syntax-keyword': { color: t.primary },
    'syntax-string': { color: t.warning },
    'syntax-number': { color: t.accent },
    'syntax-boolean': { color: t.accent },
    'syntax-null': { color: t.accent },
    'syntax-comment': { color: muted, italic: true },
    'syntax-operator': { color: t.secondary },
    'syntax-property': { color: info },
  };
};

const SHEETS = new Map<string, StyleSheet>();

/** {@link themeRules}, compiled. What naming a theme in `styles` does. @since 1.14.1 */
export const themeStyles = (theme: string | Theme): StyleSheet => {
  if (typeof theme !== 'string') return createStyleSheet(themeRules(theme));
  let sheet = SHEETS.get(theme);
  if (sheet === undefined) {
    sheet = createStyleSheet(themeRules(theme));
    SHEETS.set(theme, sheet);
  }
  return sheet;
};

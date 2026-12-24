/**
 * How a method is named where a text prints it (docs/design/features/legible-drawings/, LD-005 and LD-007): a label that is
 * never cut, and a statement of the artifact with each internal arm id replaced by the method's name when the page prints
 * it. The artifact is not changed: its statements stay the engine's word for word.
 */

import { textWidth } from '@fasl-work/caos-app-shell';

import { ARM_BY_ID, ARMS } from './artifacts';
import type { Lang } from './contract.types';

const QUOTE: Record<Lang, [string, string]> = { en: ['"', '"'], es: ['«', '»'] };

// The longest first (`shrunk-anchor-imputed` before `shrunk-anchor`). An id without a hyphen is an ordinary word ("null",
// "oracle", "stacking") and is replaced only as a whole comparator field.
const IDS = ARMS.map((a) => a.id)
  .filter((id) => id.includes('-'))
  .sort((a, b) => b.length - a.length);
// A whole word: no letter, digit, underscore or hyphen beside it, no path before it and no file extension after it.
const PATTERN = new RegExp(`(?<![\\p{L}\\p{N}_/-])(${IDS.join('|')})(?![\\p{L}\\p{N}_-]|\\.[a-z]{2,5}(?![\\p{L}\\p{N}]))`, 'gu');

export function nameArms(text: string, lang: Lang): string {
  const exact = ARM_BY_ID.get(text);
  if (exact) return exact.label[lang];
  const [open, close] = QUOTE[lang];
  return text.replace(PATTERN, (id: string) => `${open}${ARM_BY_ID.get(id)!.label[lang]}${close}`);
}

/** The fewest lines (up to `maxLines`) that hold the text within the width, split so the widest line is narrowest. */
export function splitLines(text: string, width: number, px: number, maxLines = 2): string[] {
  const words = text.split(' ');
  if (textWidth(text, px) <= width || words.length < 2) return [text];
  const best = (from: number, parts: number): { wide: number; lines: string[] } => {
    const rest = words.slice(from).join(' ');
    let found = { wide: textWidth(rest, px), lines: [rest] };
    if (parts === 1) return found;
    for (let end = from + 1; end < words.length; end += 1) {
      const head = words.slice(from, end).join(' ');
      const tail = best(end, parts - 1);
      const wide = Math.max(textWidth(head, px), tail.wide);
      if (wide < found.wide) found = { wide, lines: [head, ...tail.lines] };
    }
    return found;
  };
  let split = best(0, 2);
  for (let parts = 3; parts <= maxLines && split.wide > width; parts += 1) split = best(0, parts);
  return split.lines;
}

export interface NameLines {
  lines: string[];
  /** The full name, where the lines show the short one. */
  title?: string;
}

/** The full name on one line, else on two where the caller has room for two, else the short one on one line. */
export function armLabelLines(id: string, lang: Lang, width: number, px: number, maxLines: number): NameLines {
  const arm = ARM_BY_ID.get(id);
  if (!arm) return { lines: [id] };
  const full = arm.label[lang];
  const lines = splitLines(full, width, px, Math.min(2, maxLines)).slice(0, maxLines);
  const whole = maxLines > 1 ? lines : [full];
  if (whole.every((line) => textWidth(line, px) <= width)) return { lines: whole };
  return { lines: [arm.short[lang]], title: full };
}

/** The label of a row: an arm's by the rule above, any other row's whole on one or two lines. */
export function rowLabelLines(id: string, label: string, lang: Lang, width: number, px: number, maxLines = 2): NameLines {
  if (ARM_BY_ID.get(id)?.label[lang] === label) return armLabelLines(id, lang, width, px, maxLines);
  return { lines: splitLines(label, width, px, 2) };
}

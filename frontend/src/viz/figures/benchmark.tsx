/**
 * The Benchmark page's own figure: one hand-authored, theme-aware horizontal bar drawing at the measured width of its box, every label inside
 * the drawing and in the language of the page, the caption outside the SVG in the shell's `Figure`. The page feeds it
 * rows read from the committed benchmark: the campaigns of the corpus, the published models on their hold-out. The browser
 * gate measures the text overprint of every figure on every documentation sub-tab.
 */

import { Figure, textWidth, useShellLang } from '@fasl-work/caos-app-shell';
import type { ReactNode } from 'react';

import { rowLabelLines, splitLines } from '../../lib/armNames';
import { rowLayout, thinTicks, useDrawnWidth } from '../drawing';

const FG = 'var(--color-fg, #222)';
const MUTED = 'var(--color-fg-subtle, #8892a4)';
const BORDER = 'var(--color-border, rgba(128,128,128,0.3))';
const ACCENT = 'var(--color-accent, #4f8ef7)';
const GOOD = 'var(--color-good, #3aa675)';
const BAD = 'var(--color-bad, #cc4b4b)';

const TOP = 10;
const FONT = 11.5;

const TONE = { accent: ACCENT, good: GOOD, bad: BAD, muted: MUTED } as const;

export interface BarRow {
  id: string;
  label: string;
  value: number;
  /** What the row reads out to the right of its bar, already formatted for the language. */
  text: string;
  tone?: keyof typeof TONE;
}

/**
 * Horizontal bars on a linear axis. The labels are a column on the left, or, on a narrow box, a line above each bar; the
 * readout of each row sits in a column to the right of the plot, past the last grid line, so no text meets a bar or a grid
 * line; a row below zero extends left of the zero line.
 */
export function BarsFigure({
  rows,
  domain,
  ticks,
  tickText,
  caption,
  ariaLabel,
  axisLabel,
}: {
  rows: BarRow[];
  domain: [number, number];
  ticks: number[];
  tickText: (value: number) => string;
  caption: ReactNode;
  ariaLabel: string;
  axisLabel: string;
}) {
  const lang = useShellLang();
  const [ref, W] = useDrawnWidth();
  // A wider face than the one measured (the runner's DejaVu Sans) must still fit: every room carries a tenth of slack.
  const valueRoom = Math.ceil(Math.max(0, ...rows.map((r) => textWidth(r.text, FONT) * 1.1))) + 14;
  const labelsAt = (room: number) => rows.map((row) => rowLabelLines(row.id, row.label, lang, room / 1.1, FONT));
  const columned = labelsAt(Math.min(250, W * 0.36));
  const widest = Math.max(0, ...columned.flatMap((l) => l.lines.map((line) => textWidth(line, FONT) * 1.1)));
  const { above, left, right } = rowLayout(W, widest, valueRoom + 4);
  const names = above ? labelsAt(W - 16) : columned;
  let at = TOP;
  const slots = names.map((name) => {
    const head = above ? name.lines.length * 14 + 4 : 0;
    const height = above ? head + 24 : 30;
    const slot = { y: at, cy: at + head + (height - head) / 2 };
    at += height;
    return slot;
  });
  const bottom = at;
  const axis = splitLines(axisLabel, W - 24, 12, 3);
  const total = bottom + 30 + axis.length * 15;
  const x = (v: number) => left + ((Math.min(Math.max(v, domain[0]), domain[1]) - domain[0]) / (domain[1] - domain[0])) * (right - left);
  const zero = x(0);
  // With the labels above their rows a grid line is cut to the bar of each row, so it never runs through a label.
  const spans: [number, number][] = above ? slots.map((s) => [s.cy - 11, s.cy + 11]) : [[TOP - 4, bottom]];
  return (
    <Figure caption={caption}>
      <div ref={ref} className="fr-drawn">
        <svg width={W} height={total} viewBox={`0 0 ${W} ${total}`} role="img" aria-label={ariaLabel} data-figure="">
          {spans.map(([y1, y2]) => (
            <g key={y1}>
              {ticks.map((tick) => (
                <line key={tick} x1={x(tick)} y1={y1} x2={x(tick)} y2={y2} stroke={BORDER} strokeDasharray={tick === 0 ? undefined : '2 4'} />
              ))}
              <line x1={zero} y1={y1} x2={zero} y2={y2} stroke={FG} strokeWidth={1.2} />
            </g>
          ))}
          {thinTicks(ticks, x, tickText, 11).map((tick) => (
            <text key={tick} x={x(tick)} y={bottom + 16} fill={MUTED} fontSize={11} textAnchor="middle">
              {tickText(tick)}
            </text>
          ))}
          {rows.map((row, i) => {
            const { y, cy } = slots[i];
            const name = names[i];
            const end = x(row.value);
            const tx = above ? 4 : left - 12;
            return (
              <g key={row.id} data-row={row.id}>
                <text x={tx} y={above ? y + 13 : cy + 4 - (name.lines.length - 1) * 7} fill={FG} fontSize={FONT} textAnchor={above ? 'start' : 'end'}>
                  {name.title ? <title>{name.title}</title> : null}
                  {name.lines.map((line, k) => (
                    <tspan key={line} x={tx} dy={k === 0 ? 0 : 14}>
                      {line}
                    </tspan>
                  ))}
                </text>
                <rect x={Math.min(zero, end)} y={cy - 8} width={Math.max(2, Math.abs(end - zero))} height={16} fill={TONE[row.tone ?? 'accent']} opacity={0.8} rx={2} />
                <text x={right + 14} y={cy + 4} fill={MUTED} fontSize={FONT}>
                  {row.text}
                </text>
              </g>
            );
          })}
          {axis.map((line, k) => (
            <text key={line} x={W / 2} y={bottom + 34 + k * 15} fill={MUTED} fontSize={11} textAnchor="middle">
              {line}
            </text>
          ))}
        </svg>
      </div>
    </Figure>
  );
}

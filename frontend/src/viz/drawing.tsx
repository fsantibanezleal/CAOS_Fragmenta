/**
 * What the drawings share (docs/design/features/legible-drawings/): the measured width a chart of data is laid out at, the
 * scrolling box of an explanatory drawing, and the readout that shows every value it is given.
 *
 * A chart of data is redrawn at the width of its box, so its text keeps its size. A drawing of boxes and arrows is
 * two-dimensional and is not re-stacked: it keeps its design width and scrolls inside its own box (ADR-0071 rule 3 allows
 * a wide drawing to scroll in its own box; a layout container may not).
 */

import { textWidth, useShellLang } from '@fasl-work/caos-app-shell';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

/** Under this width a row's label goes on its own line above its marks. */
export const NARROW_PX = 560;

/**
 * The width of a box in whole pixels. The box takes its width from the page (`min-width: 0`), never from the drawing inside
 * it, so measuring it cannot loop. Before a width is known (first render, no ResizeObserver) it is the fallback.
 */
export function useDrawnWidth(fallback = 900): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const w = Math.floor(el.clientWidth);
      if (w > 0) setWidth(w);
    };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

/** The height of a line chart at a width: its 330 px at 900, never under 240. */
export function chartHeight(width: number): number {
  return Math.min(330, Math.max(240, Math.round((width * 330) / 900)));
}

/**
 * The columns of a chart of rows: the labels at the left and the plot after them, or, on a narrow box or with labels that
 * would take over half of it, each label above its row's marks and the plot across the whole width.
 */
export function rowLayout(width: number, labelWidth: number, rightPad = 16): { above: boolean; left: number; right: number } {
  const above = width < NARROW_PX || labelWidth + 14 > width * 0.5;
  return { above, left: above ? 16 : Math.ceil(labelWidth) + 14, right: width - rightPad };
}

/** The axis ticks whose centred labels do not touch at these positions, the first kept, in order. */
export function thinTicks(ticks: number[], x: (tick: number) => number, label: (tick: number) => string, px: number, gap = 8): number[] {
  const out: number[] = [];
  let edge = -Infinity;
  for (const tick of ticks) {
    // A wider face than the one measured (the runner's DejaVu Sans) must still fit: a tenth of slack.
    const half = (textWidth(label(tick), px) * 1.1) / 2;
    if (x(tick) - half >= edge + gap) {
      out.push(tick);
      edge = x(tick) + half;
    }
  }
  return out;
}

type Hidden = 'left' | 'right' | 'both' | undefined;

/** The box of an explanatory drawing: it scrolls sideways where the drawing is wider, and says so while it does. */
export function ScrollFigure({ label, children }: { label: string; children: ReactNode }) {
  const es = useShellLang() === 'es';
  const ref = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState<Hidden>(undefined);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const left = el.scrollLeft > 1;
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      setHidden(left && right ? 'both' : left ? 'left' : right ? 'right' : undefined);
    };
    read();
    el.addEventListener('scroll', read, { passive: true });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read);
    observer?.observe(el);
    if (el.firstElementChild) observer?.observe(el.firstElementChild);
    return () => {
      el.removeEventListener('scroll', read);
      observer?.disconnect();
    };
  }, []);
  return (
    <>
      <div ref={ref} className="fr-scrollfig" data-more={hidden} tabIndex={0} role="region" aria-label={label}>
        {children}
      </div>
      {hidden ? <p className="fr-scrollhint">{es ? 'Desplace el dibujo hacia el lado para ver el resto.' : 'Scroll the drawing sideways to see the rest.'}</p> : null}
    </>
  );
}

/**
 * The readout of a chart of data: every content it can show sits in the same grid cell and all but the active one are
 * invisible, so it is as tall as its tallest content at the current width, in any language and font, and the page does not
 * move while the pointer does.
 */
export function FittedReadout({ contents, active, idle }: { contents: ReactNode[]; active: number | null; idle: ReactNode }) {
  const shown = active === null ? 0 : active + 1;
  return (
    <div className="fr-readout fr-readout-fitted" aria-live="polite">
      {[idle, ...contents].map((content, i) => (
        <div key={i} data-shown={i === shown ? true : undefined} aria-hidden={i === shown ? undefined : true}>
          {content}
        </div>
      ))}
    </div>
  );
}

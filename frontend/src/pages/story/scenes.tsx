/**
 * The four stages of the story, drawn in pixels of the size they are given (so a callout's anchor is the point the
 * object is drawn at, not a fraction of a viewBox that may have been letterboxed). `layoutOf` is the geometry, pure and
 * shared by the drawing and by the callouts' anchors; `StoryScene` is the drawing.
 *
 * Every drawn object is a linked object (ADR-0082 section 6): it carries `data-linked-id` and `data-linked-view="scene"`,
 * and the panel carries the same ids, so selecting one highlights the other on both sides. The cursor marker carries
 * `data-linked-cursor-marker` and the position the scrub control holds.
 */

import type { KeyboardEvent, ReactNode } from 'react';

import type { Lang } from '../../lib/contract.types';
import { num } from '../../lib/format';
import { armLabel, curveShort, cursorCount, orderedArms, resolveCursor, resolveSelection, type CurveId, type StepId, type StoryData } from './model';

export interface Size {
  width: number;
  height: number;
}
interface Point {
  x: number;
  y: number;
}
interface Plot {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
export interface Layout {
  plot: Plot;
  /** The point each subject of a callout is drawn at. */
  anchors: Record<string, Point>;
  /** The point each linked object is drawn at (a blast, the label end of a curve, a row of the arms). */
  objects: Record<string, Point>;
  xOf: (value: number) => number;
  yOf: (value: number) => number;
}

/** Pixels between two points of the prediction scene that would otherwise lie on each other. */
const NUDGE = 20;
const cm = (m: number) => m * 100;
/** A coordinate of an SVG path: one decimal, always a point (a path is not read in a locale). */
const pt = (v: number) => String(Math.round(v * 10) / 10);
const t = (lang: Lang, en: string, es: string) => (lang === 'es' ? es : en);

/** Round a maximum up to a tick step of 1, 2 or 5 times a power of ten. */
export function niceMax(value: number): number {
  const power = 10 ** Math.floor(Math.log10(value));
  const base = value / power;
  return (base <= 1 ? 1 : base <= 2 ? 2 : base <= 5 ? 5 : 10) * power;
}

export const margins = (width: number) => (width < 420 ? { l: 42, r: 12, t: 14, b: 44 } : { l: 58, r: 24, t: 14, b: 46 });

/** The top of the measure step's axis: the largest of the measured sizes and the null model's level, with room above. */
const measureTop = (data: StoryData): number => niceMax(Math.max(...data.blasts.map((b) => cm(b.measuredM)), data.nullMeanM === null ? 0 : cm(data.nullMeanM)) * 1.1);
const meanMeasured = (data: StoryData): number => data.blasts.reduce((sum, b) => sum + b.measuredM, 0) / data.blasts.length;

const SCORE_DOMAIN: [number, number] = [-1.2, 1];
const LOG_TICKS_MM = [0.1, 1, 10, 100, 1000];

/** The score axis: values below its left end are drawn at the end, with an arrow, and say so in the panel. */
export const clampScore = (value: number): number => Math.max(SCORE_DOMAIN[0], Math.min(SCORE_DOMAIN[1], value));

export function layoutOf(step: StepId, data: StoryData, selected: string, cursor: number, size: Size): Layout {
  const m = margins(size.width);
  const width = Math.max(120, size.width);
  const height = Math.max(120, size.height);
  const anchors: Record<string, Point> = {};
  const objects: Record<string, Point> = {};
  const index = resolveCursor(step, data, cursor);

  if (step === 'measure') {
    const plot = { x0: m.l, x1: width - m.r, y0: m.t, y1: height - m.b };
    const top = measureTop(data);
    const xOf = (i: number) => plot.x0 + ((i + 0.5) / data.blasts.length) * (plot.x1 - plot.x0);
    const yOf = (v: number) => plot.y1 - (v / top) * (plot.y1 - plot.y0);
    data.blasts.forEach((b, i) => {
      objects[b.id] = { x: xOf(i), y: yOf(cm(b.measuredM)) };
      anchors[b.id] = objects[b.id];
    });
    // the two reference lines are anchored at their ends, clear of the dots (which sit in the middle of their slots)
    anchors.mean = { x: plot.x1 - 6, y: yOf(cm(meanMeasured(data))) };
    anchors.null = { x: plot.x0 + 6, y: data.nullMeanM === null ? plot.y0 : yOf(cm(data.nullMeanM)) };
    return { plot, anchors, objects, xOf, yOf };
  }

  if (step === 'predict') {
    const plot = { x0: m.l, x1: width - m.r, y0: m.t, y1: height - m.b };
    const values = data.blasts.flatMap((b) => [cm(b.measuredM), ...(b.predictedM === null ? [] : [cm(b.predictedM)])]);
    const lo = Math.floor(Math.min(...values) * 0.85 / 5) * 5;
    const hi = Math.ceil(Math.max(...values) * 1.08 / 5) * 5;
    const xOf = (v: number) => plot.x0 + ((v - lo) / (hi - lo)) * (plot.x1 - plot.x0);
    const yOf = (v: number) => plot.y1 - ((v - lo) / (hi - lo)) * (plot.y1 - plot.y0);
    const placed: Point[] = [];
    data.blasts.forEach((b) => {
      const home = { x: xOf(cm(b.measuredM)), y: b.predictedM === null ? plot.y1 - 8 : yOf(cm(b.predictedM)) };
      // two blasts can have the same measured and predicted size: the second is drawn a few pixels aside, so both can be pointed at
      let p = home;
      for (let k = 1; placed.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < NUDGE); k += 1) {
        p = { x: home.x + (k % 2 === 1 ? 1 : -1) * Math.ceil(k / 2) * NUDGE, y: home.y };
      }
      placed.push(p);
      objects[b.id] = p;
      anchors[`${b.id}:point`] = p;
      // the error is the distance from the point to the diagonal: its callout is anchored where the point's measured size meets it
      anchors[`${b.id}:foot`] = { x: xOf(cm(b.measuredM)), y: yOf(cm(b.measuredM)) };
    });
    return { plot, anchors, objects, xOf, yOf };
  }

  if (step === 'distribute') {
    const plot = { x0: m.l, x1: width - m.r, y0: m.t, y1: height - m.b };
    const curve = data.curves[0];
    const lo = Math.log10(Math.max(1e-4, curve.sizesM[0] * 1000));
    const hi = Math.log10(curve.sizesM[curve.sizesM.length - 1] * 1000);
    const xOf = (mm: number) => plot.x0 + ((Math.log10(Math.max(mm, 1e-4)) - lo) / (hi - lo)) * (plot.x1 - plot.x0);
    const yOf = (percent: number) => plot.y1 - (percent / 100) * (plot.y1 - plot.y0);
    data.curves.forEach((c, k) => {
      anchors[`${c.id}:x50`] = { x: xOf(c.x50M * 1000), y: yOf(50) };
      anchors[`${c.id}:p80`] = { x: xOf(c.p80M * 1000), y: yOf(80) };
      anchors[`${c.id}:cursor`] = { x: xOf(c.sizesM[index] * 1000), y: yOf(c.passing[index] * 100) };
      // the label end of the curve is where its legend sits and where a reader can aim at it
      // one place per curve, at a different share of the way along it, so the three targets never overlap where the curves nearly coincide
      const last = Math.round(c.sizesM.length * [0.4, 0.62, 0.84][k % 3]);
      objects[c.id] = { x: xOf(c.sizesM[last] * 1000), y: yOf(c.passing[last] * 100) };
    });
    // the measured median stands on the size axis, a diamond clear of the curves' own median at the same size
    if (data.repMeasuredM !== null) anchors.measured = { x: xOf(data.repMeasuredM * 1000), y: plot.y1 - 12 };
    return { plot, anchors, objects, xOf, yOf };
  }

  const rows = orderedArms(data);
  const labelW = Math.min(168, Math.round(width * 0.3));
  // a long ladder gives up its top margin so that no two rows sit closer than the 18 px a pointer needs (G5), at the smallest size too
  const plot = { x0: labelW + 10, x1: width - 28, y0: rows.length > 13 ? 4 : 22, y1: height - 62 };
  const xOf = (v: number) => plot.x0 + ((clampScore(v) - SCORE_DOMAIN[0]) / (SCORE_DOMAIN[1] - SCORE_DOMAIN[0])) * (plot.x1 - plot.x0);
  const yOf = (i: number) => plot.y0 + ((i + 0.5) / rows.length) * (plot.y1 - plot.y0);
  rows.forEach((row, i) => {
    objects[row.id] = { x: xOf(row.site ?? SCORE_DOMAIN[0]), y: yOf(i) };
    anchors[`${row.id}:site`] = { x: xOf(row.site ?? SCORE_DOMAIN[0]), y: yOf(i) };
    anchors[`${row.id}:random`] = { x: xOf(row.random ?? SCORE_DOMAIN[0]), y: yOf(i) };
  });
  anchors.null = { x: xOf(data.verdict.nullSite), y: plot.y0 + 6 };
  void selected;
  return { plot, anchors, objects, xOf, yOf };
}

/* ------------------------------------------------------------------------------------------- */
/* The drawing                                                                                    */
/* ------------------------------------------------------------------------------------------- */

const CURVE_COLOUR: Record<CurveId, string> = { 'kuz-ram': 'var(--color-accent-2)', swebrec: 'var(--color-accent)', 'crush-zone': 'var(--color-warn)' };

export interface SceneProps {
  step: StepId;
  data: StoryData;
  selected: string;
  cursor: number;
  size: Size;
  lang: Lang;
  onSelect: (id: string) => void;
}

function keyActivate(act: () => void) {
  return (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      act();
    }
  };
}

/** A row name cut to what its column holds (about 6.4 px a character at 12 px), with an ellipsis; the full name stays in the label. */
const fitName = (name: string, width: number) => {
  const room = Math.max(4, Math.floor(width / 6.4));
  return name.length <= room ? name : `${name.slice(0, room - 1).trimEnd()}…`;
};

/** The attributes of one linked object of the scene. */
function linked(id: string, chosen: boolean, label: string, onSelect: (id: string) => void) {
  return {
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': label,
    'aria-pressed': chosen,
    'data-linked-id': id,
    'data-linked-view': 'scene',
    'data-linked-selected': chosen ? 'true' : 'false',
    onClick: () => onSelect(id),
    onKeyDown: keyActivate(() => onSelect(id)),
  };
}

/**
 * The interactive layer: one transparent target per object, drawn after every visual so a neighbour's picture never covers it.
 * The target is the whole of the linked element, so its centre is a point a pointer reaches (G5); the picture is a sibling.
 */
function Hit({ id, chosen, label, onSelect, x, y, r = 9, w, h }: { id: string; chosen: boolean; label: string; onSelect: (id: string) => void; x: number; y: number; r?: number; w?: number; h?: number }) {
  return (
    <g {...linked(id, chosen, label, onSelect)} className="fr-story-object">
      {w !== undefined && h !== undefined ? <rect className="fr-story-hit" x={x - w / 2} y={y - h / 2} width={w} height={h} rx={4} /> : <circle className="fr-story-hit" cx={x} cy={y} r={r} />}
    </g>
  );
}

const marker = (position: number) => ({ 'data-linked-cursor-marker': '', 'data-linked-cursor-position': position });

function Ticks({ ticks, axis, plot, fmt, xOf, yOf }: { ticks: number[]; axis: 'x' | 'y'; plot: Plot; fmt: (v: number) => string; xOf: (v: number) => number; yOf: (v: number) => number }) {
  return (
    <g aria-hidden="true">
      {ticks.map((v) =>
        axis === 'y' ? (
          <g key={v}>
            <line className="fr-story-grid" x1={plot.x0} x2={plot.x1} y1={yOf(v)} y2={yOf(v)} />
            <text className="fr-story-tick" x={plot.x0 - 6} y={yOf(v) + 4} textAnchor="end">
              {fmt(v)}
            </text>
          </g>
        ) : (
          <g key={v}>
            <line className="fr-story-grid" x1={xOf(v)} x2={xOf(v)} y1={plot.y0} y2={plot.y1} />
            <text className="fr-story-tick" x={xOf(v)} y={plot.y1 + 16} textAnchor="middle">
              {fmt(v)}
            </text>
          </g>
        ),
      )}
    </g>
  );
}

const AxisTitle = ({ plot, x, y, children, rotate = false }: { plot: Plot; x?: string; y?: string; children: string; rotate?: boolean }) =>
  rotate ? (
    <text className="fr-story-axis" transform={`translate(12 ${(plot.y0 + plot.y1) / 2}) rotate(-90)`} textAnchor="middle" aria-hidden="true">
      {children}
    </text>
  ) : (
    <text className="fr-story-axis" x={x === undefined ? (plot.x0 + plot.x1) / 2 : Number(x)} y={y === undefined ? plot.y1 + 36 : Number(y)} textAnchor="middle" aria-hidden="true">
      {children}
    </text>
  );

export function StoryScene({ step, data, selected, cursor, size, lang, onSelect }: SceneProps) {
  const at = resolveCursor(step, data, cursor);
  const choice = resolveSelection(step, data, selected);
  const layout = layoutOf(step, data, choice, at, size);
  const { plot, xOf, yOf, objects } = layout;
  const width = Math.max(120, size.width);
  const height = Math.max(120, size.height);
  const frame = (label: string, body: ReactNode) => (
    <svg className="fr-story-svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="group" aria-label={label} data-story-scene={step}>
      {body}
    </svg>
  );

  if (step === 'measure') {
    const top = measureTop(data);
    const ticks = [0, top / 4, top / 2, (3 * top) / 4, top];
    const nullY = data.nullMeanM === null ? null : yOf(cm(data.nullMeanM));
    const meanY = yOf(cm(meanMeasured(data)));
    const cursorBlast = data.blasts[at];
    const every = data.blasts.length > 12 ? 2 : 1;
    return frame(
      t(lang, `Measured mean size of the ${data.blasts.length} blasts of ${data.site}, in centimetres, one dot per blast. Select a blast to read it.`, `Tamaño medio medido de las ${data.blasts.length} voladuras de ${data.site}, en centímetros, un punto por voladura. Elija una voladura para leerla.`),
      <>
        <Ticks ticks={ticks} axis="y" plot={plot} xOf={xOf} yOf={yOf} fmt={(v) => num(v, 0, lang)} />
        <line className="fr-story-base" x1={plot.x0} x2={plot.x1} y1={plot.y1} y2={plot.y1} />
        {nullY !== null && nullY >= plot.y0 ? (
          <g aria-hidden="true">
            <line className="fr-story-ref" x1={plot.x0} x2={plot.x1} y1={nullY} y2={nullY} />
            <text className="fr-story-note" x={plot.x1} y={nullY + (nullY >= meanY ? 14 : -5)} textAnchor="end">
              {t(lang, 'Null model: the training mean', 'Modelo nulo: la media de entrenamiento')} {num(cm(data.nullMeanM as number), 0, lang)} cm
            </text>
          </g>
        ) : null}
        <g aria-hidden="true">
          <line className="fr-story-mean" x1={plot.x0} x2={plot.x1} y1={meanY} y2={meanY} />
          <text className="fr-story-note" x={plot.x1} y={meanY + (nullY !== null && nullY >= meanY ? -5 : 14)} textAnchor="end">
            {t(lang, 'Campaign mean', 'Media de la campaña')}
          </text>
        </g>
        <g {...marker(at)} aria-hidden="true">
          <line className="fr-story-cursor" x1={objects[cursorBlast.id].x} x2={objects[cursorBlast.id].x} y1={plot.y0} y2={plot.y1} />
        </g>
        <g aria-hidden="true">
          {data.blasts.map((b, i) => (
            <g key={b.id}>
              <circle className={b.id === choice ? 'fr-story-dot on' : 'fr-story-dot'} cx={objects[b.id].x} cy={objects[b.id].y} r={b.id === choice ? 8 : 6} />
              {i % every === 0 ? (
                <text className="fr-story-tick" x={objects[b.id].x} y={plot.y1 + 16} textAnchor="middle">
                  {b.id}
                </text>
              ) : null}
            </g>
          ))}
        </g>
        {data.blasts.map((b) => (
          <Hit key={b.id} id={b.id} chosen={b.id === choice} label={`${b.id}: ${num(cm(b.measuredM), 1, lang)} cm`} onSelect={onSelect} x={objects[b.id].x} y={objects[b.id].y} />
        ))}
        <AxisTitle plot={plot} rotate>
          {t(lang, 'Mean fragment size (cm)', 'Tamaño medio de fragmento (cm)')}
        </AxisTitle>
        <AxisTitle plot={plot}>{t(lang, 'Blast', 'Voladura')}</AxisTitle>
      </>,
    );
  }

  if (step === 'predict') {
    const values = data.blasts.flatMap((b) => [cm(b.measuredM), ...(b.predictedM === null ? [] : [cm(b.predictedM)])]);
    const lo = Math.floor((Math.min(...values) * 0.85) / 5) * 5;
    const hi = Math.ceil((Math.max(...values) * 1.08) / 5) * 5;
    const ticks = [0, 1, 2, 3, 4].map((k) => lo + ((hi - lo) * k) / 4);
    const cursorBlast = data.blasts[at];
    const cp = objects[cursorBlast.id];
    const nullY = data.nullMeanM === null ? null : yOf(cm(data.nullMeanM));
    return frame(
      t(lang, `Kuznetsov predicted mean size against the measured one for the ${data.blasts.length} blasts of ${data.site}, in centimetres. The diagonal is a perfect prediction.`, `Tamaño medio predicho por Kuznetsov contra el medido en las ${data.blasts.length} voladuras de ${data.site}, en centímetros. La diagonal es una predicción perfecta.`),
      <>
        <Ticks ticks={ticks} axis="y" plot={plot} xOf={xOf} yOf={yOf} fmt={(v) => num(v, 0, lang)} />
        <Ticks ticks={ticks} axis="x" plot={plot} xOf={xOf} yOf={yOf} fmt={(v) => num(v, 0, lang)} />
        <line className="fr-story-diagonal" x1={xOf(lo)} y1={yOf(lo)} x2={xOf(hi)} y2={yOf(hi)} aria-hidden="true" />
        {nullY !== null && nullY >= plot.y0 && nullY <= plot.y1 ? (
          <g aria-hidden="true">
            <line className="fr-story-ref" x1={plot.x0} x2={plot.x1} y1={nullY} y2={nullY} />
            <text className="fr-story-note" x={plot.x0 + 6} y={nullY - 5}>
              {t(lang, 'Null model', 'Modelo nulo')}
            </text>
          </g>
        ) : null}
        {data.blasts.some((b) => Math.abs(objects[b.id].x - xOf(cm(b.measuredM))) > 0.5) ? (
          <text className="fr-story-note" x={plot.x1} y={plot.y0 - 8} textAnchor="end" aria-hidden="true">
            {t(lang, 'Blasts with the same sizes are drawn a few pixels apart', 'Las voladuras con los mismos tamaños se dibujan algo separados')}
          </text>
        ) : null}
        <g {...marker(at)} aria-hidden="true">
          <line className="fr-story-cursor" x1={cp.x} x2={cp.x} y1={cp.y} y2={plot.y1} />
          <line className="fr-story-cursor" x1={plot.x0} x2={cp.x} y1={cp.y} y2={cp.y} />
        </g>
        <g aria-hidden="true">
          {data.blasts.map((b) => {
            const p = objects[b.id];
            const on = b.id === choice;
            return (
              <g key={b.id}>
                {b.predictedM === null ? (
                  <path className="fr-story-miss" d={`M${p.x - 5} ${p.y - 5}L${p.x + 5} ${p.y + 5}M${p.x + 5} ${p.y - 5}L${p.x - 5} ${p.y + 5}`} />
                ) : (
                  <circle className={on ? 'fr-story-dot on' : 'fr-story-dot'} cx={p.x} cy={p.y} r={on ? 8 : 6} />
                )}
                {on ? (
                  <text className="fr-story-label" x={p.x + 12} y={p.y - 10}>
                    {b.id}
                  </text>
                ) : null}
              </g>
            );
          })}
        </g>
        {data.blasts.map((b) => {
          const label = b.predictedM === null ? `${b.id}: ${t(lang, 'no prediction', 'sin predicción')}` : `${b.id}: ${t(lang, 'measured', 'medido')} ${num(cm(b.measuredM), 1, lang)} cm, ${t(lang, 'predicted', 'predicho')} ${num(cm(b.predictedM), 1, lang)} cm`;
          return <Hit key={b.id} id={b.id} chosen={b.id === choice} label={label} onSelect={onSelect} x={objects[b.id].x} y={objects[b.id].y} />;
        })}
        <AxisTitle plot={plot} rotate>
          {t(lang, 'Predicted mean size (cm)', 'Tamaño medio predicho (cm)')}
        </AxisTitle>
        <AxisTitle plot={plot}>{t(lang, 'Measured mean size (cm)', 'Tamaño medio medido (cm)')}</AxisTitle>
      </>,
    );
  }

  if (step === 'distribute') {
    const yTicks = [0, 25, 50, 75, 100];
    const path = (c: (typeof data.curves)[number]) => c.sizesM.map((s, k) => `${k === 0 ? 'M' : 'L'}${pt(xOf(s * 1000))} ${pt(yOf(c.passing[k] * 100))}`).join('');
    const spots = data.curves.map((c) => layout.anchors[`${c.id}:cursor`]);
    return frame(
      t(lang, `Cumulative size distribution of blast ${data.repBlastId}: the percent of the muckpile passing each size, in millimetres on a log axis, for three curve shapes.`, `Distribución acumulada de tamaños de la voladura ${data.repBlastId}: el porcentaje del material que pasa cada tamaño, en milímetros en eje logarítmico, para tres formas de curva.`),
      <>
        <Ticks ticks={yTicks} axis="y" plot={plot} xOf={xOf} yOf={yOf} fmt={(v) => num(v, 0, lang)} />
        <Ticks ticks={LOG_TICKS_MM} axis="x" plot={plot} xOf={xOf} yOf={yOf} fmt={(v) => num(v, v < 1 ? 1 : 0, lang)} />
        <g {...marker(at)} aria-hidden="true">
          <line className="fr-story-cursor" x1={spots[0].x} x2={spots[0].x} y1={plot.y0} y2={plot.y1} />
        </g>
        <g aria-hidden="true">
          {data.curves.map((c, k) => {
            const on = c.id === choice;
            return (
              <g key={c.id}>
                <path className={on ? 'fr-story-curve on' : 'fr-story-curve'} d={path(c)} stroke={CURVE_COLOUR[c.id]} />
                <circle {...marker(at)} className="fr-story-curvedot" cx={spots[k].x} cy={spots[k].y} r={on ? 6 : 4} fill={CURVE_COLOUR[c.id]} />
                <text className="fr-story-label" x={objects[c.id].x + 8} y={objects[c.id].y - 8} fill={CURVE_COLOUR[c.id]}>
                  {curveShort(c.id, lang)}
                </text>
              </g>
            );
          })}
        </g>
        {data.repMeasuredM === null ? null : (
          <g aria-hidden="true">
            <path className="fr-story-measured" d={`M${layout.anchors.measured.x} ${layout.anchors.measured.y - 8}l7 8l-7 8l-7 -8z`} />
          </g>
        )}
        {data.curves.map((c) => (
          <Hit key={c.id} id={c.id} chosen={c.id === choice} label={`${curveShort(c.id, lang)}: ${t(lang, 'half passes', 'la mitad pasa')} ${num(cm(c.x50M), 1, lang)} cm`} onSelect={onSelect} x={objects[c.id].x} y={objects[c.id].y} r={10} />
        ))}
        <AxisTitle plot={plot} rotate>
          {t(lang, 'Passing (%)', 'Pasante (%)')}
        </AxisTitle>
        <AxisTitle plot={plot}>{t(lang, 'Fragment size (mm, log scale)', 'Tamaño de fragmento (mm, escala log)')}</AxisTitle>
      </>,
    );
  }

  const rows = orderedArms(data);
  const ticks = [-1, -0.5, 0, 0.5, 1];
  const labelW = plot.x0 - 10;
  const short = (id: string) => armLabel(id, lang).split(/[,:(]/)[0].trim();
  return frame(
    t(lang, `Variance explained by each learned model and by the methods this product proposes, in their own colour: a random split of blasts, and the whole site held out. The null model is the dashed line.`, `Varianza explicada por cada modelo aprendido y por los métodos que propone este producto, en su propio color: una partición al azar de voladuras, y el sitio completo retenido. El modelo nulo es la línea discontinua.`),
    <>
      <Ticks ticks={ticks} axis="x" plot={plot} xOf={xOf} yOf={yOf} fmt={(v) => num(v, 1, lang)} />
      <line className="fr-story-zero" x1={xOf(0)} x2={xOf(0)} y1={plot.y0} y2={plot.y1} aria-hidden="true" />
      <g aria-hidden="true">
        <line className="fr-story-ref" x1={xOf(data.verdict.nullSite)} x2={xOf(data.verdict.nullSite)} y1={plot.y0} y2={plot.y1} />
        <text className="fr-story-note" x={xOf(data.verdict.nullSite) - 5} y={plot.y1 - 6} textAnchor="end">
          {t(lang, 'Null', 'Nulo')}
        </text>
      </g>
      <g {...marker(at)} aria-hidden="true">
        <rect className="fr-story-band" x={plot.x0} width={plot.x1 - plot.x0} y={yOf(at) - 13} height={26} />
      </g>
      <g aria-hidden="true">
        {rows.map((row, i) => {
          const on = row.id === choice;
          const y = yOf(i);
          const off = row.site !== null && row.site < SCORE_DOMAIN[0];
          const name = fitName(short(row.id), labelW - 4);
          return (
            <g key={row.id}>
              <text className={`fr-story-rowlabel${on ? ' on' : ''}${row.proposed ? ' proposed' : ''}`} x={labelW} y={y + 4} textAnchor="end">
                {name}
              </text>
              <line className="fr-story-link" x1={xOf(row.site ?? SCORE_DOMAIN[0])} x2={xOf(row.random ?? SCORE_DOMAIN[0])} y1={y} y2={y} />
              <circle className="fr-story-open" cx={xOf(row.random ?? SCORE_DOMAIN[0])} cy={y} r={on ? 7 : 5} />
              <circle className={`fr-story-dot${on ? ' on' : ''}${row.proposed ? ' proposed' : ''}`} cx={xOf(row.site ?? SCORE_DOMAIN[0])} cy={y} r={on ? 8 : 6} />
              {off ? (
                <text className="fr-story-note" x={xOf(SCORE_DOMAIN[0]) + 10} y={y - 8}>
                  {t(lang, `off scale: ${num(row.site, 1, lang)}`, `fuera de escala: ${num(row.site, 1, lang)}`)}
                </text>
              ) : null}
            </g>
          );
        })}
      </g>
      {rows.map((row, i) => {
        const label = `${armLabel(row.id, lang)}${row.proposed ? t(lang, ', proposed by this product', ', propuesto por este producto') : ''}: ${t(lang, 'random split', 'partición al azar')} ${num(row.random, 2, lang)}, ${t(lang, 'held out by site', 'sitio retenido')} ${num(row.site, 2, lang)}`;
        const pitch = (plot.y1 - plot.y0) / rows.length;
        return <Hit key={row.id} id={row.id} chosen={row.id === choice} label={label} onSelect={onSelect} x={(plot.x0 + plot.x1) / 2} y={yOf(i)} w={plot.x1 - plot.x0 - 8} h={Math.max(10, Math.min(24, pitch - 2))} />;
      })}
      <g aria-hidden="true" className="fr-story-key">
        <circle className="fr-story-dot" cx={plot.x0 + 8} cy={plot.y1 + 36} r={5} />
        <text className="fr-story-note" x={plot.x0 + 18} y={plot.y1 + 40}>
          {t(lang, 'site held out', 'sitio retenido')}
        </text>
        <circle className="fr-story-open" cx={plot.x0 + 112} cy={plot.y1 + 36} r={5} />
        <text className="fr-story-note" x={plot.x0 + 122} y={plot.y1 + 40}>
          {t(lang, 'random split', 'partición al azar')}
        </text>
        {rows.some((row) => row.proposed) ? (
          <>
            <circle className="fr-story-dot proposed" cx={plot.x0 + 226} cy={plot.y1 + 36} r={5} />
            <text className="fr-story-note" x={plot.x0 + 236} y={plot.y1 + 40}>
              {t(lang, 'proposed here', 'propuesto aquí')}
            </text>
          </>
        ) : null}
      </g>
      <AxisTitle plot={plot} y={String(plot.y1 + 56)}>
        {t(lang, 'Variance explained about the identity line', 'Varianza explicada respecto a la identidad')}
      </AxisTitle>
    </>,
  );
}

/** The scrub control's range for the step, for the panel: [0, n - 1]. */
export const scrubRange = (step: StepId, data: StoryData): [number, number] => [0, cursorCount(step, data) - 1];


/**
 * The figures of the four methods of engine 0.5.0: the k-shot curve, the coverage of the 90 percent intervals, the slice of a
 * fitted model along one input, the pooled rock factor against the modulus, and the partial dependence of the residual
 * learner. Every point is read from the committed benchmark or computed by the browser engine from the shipped models file;
 * nothing is typed. Theme-aware SVG at the measured width of its box: every tick and axis title sits in a reserved margin, no text sits on a mark, and
 * the legend and the readout are HTML under the drawing (the same rules as ../Evidence.tsx and ../Diagrams.tsx, which the
 * browser gate measures).
 */

import { textWidth, useShellLang } from '@fasl-work/caos-app-shell';
import { useState, type ReactNode } from 'react';

import { fittedArms, predictModel, FEATURE_ORDER } from '../../engine/learned';
import type { BenchmarkArtifact, ModelsFile } from '../../lib/contract.types';
import { coord, notAvailable, num } from '../../lib/format';
import { FEATURE_LABEL } from '../../lib/artifacts';
import { splitLines } from '../../lib/armNames';
import { chartHeight, FittedReadout, thinTicks, useDrawnWidth } from '../drawing';

const FG = 'var(--color-fg, #222)';
const MUTED = 'var(--color-fg-subtle, #8892a4)';
const BORDER = 'var(--color-border, rgba(128,128,128,0.3))';

export const COLOURS = {
  accent: 'var(--color-accent, #4f8ef7)',
  good: 'var(--color-good, #3aa675)',
  warn: 'var(--color-warn, #d19a2b)',
  bad: 'var(--color-bad, #cc4b4b)',
  second: 'var(--color-accent-2, #8f6be0)',
  muted: MUTED,
};

export interface ChartSeries {
  id: string;
  label: string;
  colour: string;
  dash?: string;
  /** One value per x; null leaves a gap. */
  values: (number | null)[];
  /** Draw a dot at every x (a curve of a few points). */
  dots?: boolean;
}

export interface ChartBand {
  id: string;
  label: string;
  colour: string;
  lo: (number | null)[];
  hi: (number | null)[];
}

export interface ChartPoint {
  id: string;
  label: string;
  x: number;
  y: number;
  lo?: number | null;
  hi?: number | null;
  colour: string;
}

export interface ChartLine {
  id: string;
  label: string;
  y: number;
  colour: string;
  dash?: string;
}


/** Round tick values spanning [lo, hi]. */
export function niceTicks(lo: number, hi: number, n = 5): number[] {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / n;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(Math.round(v / step) * step);
  return out;
}

/**
 * A line chart with bands, reference lines and points with whiskers, over a numeric x (linear or logarithmic). The pointer reads
 * the nearest x in a readout under the drawing; a legend above names every mark.
 */
export function LineBandChart({
  xs,
  xLabel,
  yLabel,
  series = [],
  bands = [],
  points = [],
  lines = [],
  xLog = false,
  xTicks,
  digits = 3,
  xDigits = 2,
  ariaLabel,
  yDomain,
}: {
  xs: number[];
  xLabel: string;
  yLabel: string;
  series?: ChartSeries[];
  bands?: ChartBand[];
  points?: ChartPoint[];
  lines?: ChartLine[];
  xLog?: boolean;
  xTicks?: number[];
  digits?: number;
  xDigits?: number;
  ariaLabel: string;
  yDomain?: [number, number];
}) {
  const es = useShellLang() === 'es';
  const [hover, setHover] = useState<number | null>(null);
  const [ref, W] = useDrawnWidth();
  const H = chartHeight(W);
  const fx = (v: number) => (xLog ? Math.log(v) : v);
  const xmin = Math.min(...xs, ...points.map((p) => p.x));
  const xmax = Math.max(...xs, ...points.map((p) => p.x));
  const finite = (v: number | null | undefined): v is number => v !== null && v !== undefined && Number.isFinite(v);
  const ys: number[] = [
    ...series.flatMap((s) => s.values.filter(finite)),
    ...bands.flatMap((b) => [...b.lo.filter(finite), ...b.hi.filter(finite)]),
    ...points.flatMap((p) => [p.y, ...(finite(p.lo) ? [p.lo] : []), ...(finite(p.hi) ? [p.hi] : [])]),
    ...lines.map((l) => l.y),
  ];
  const [ylo, yhi] = yDomain ?? [Math.min(...ys), Math.max(...ys)];
  const pad = (yhi - ylo) * 0.06 || 0.1;
  const y0 = yDomain ? ylo : ylo - pad;
  const y1 = yDomain ? yhi : yhi + pad;
  const yTicks = niceTicks(y0, y1, 5);
  const yText = (t: number) => num(t, Math.abs(t) >= 10 ? 0 : t % 1 === 0 ? 0 : 2);
  const xText = (t: number) => num(t, xDigits);
  // The margins hold what they label: the y title, broken where the plot is shorter than it, beside the widest tick.
  const xLines = splitLines(xLabel, W - 24, 13, 3);
  const bottom = 38 + 15 * xLines.length;
  const yLines = splitLines(yLabel, H - 14 - bottom, 13, 3);
  const tickRoom = Math.max(...yTicks.map((t) => textWidth(yText(t), 11) * 1.1));
  const M = { l: Math.ceil(tickRoom) + 15 * yLines.length + 18, r: 22, t: 14, b: bottom };
  const sx = (v: number) => M.l + ((fx(v) - fx(xmin)) / (fx(xmax) - fx(xmin) || 1)) * (W - M.l - M.r);
  const sy = (v: number) => H - M.b - ((v - y0) / (y1 - y0 || 1)) * (H - M.t - M.b);
  const xt = thinTicks(xTicks ?? (xLog ? niceTicks(xmin, xmax, 5) : xs.length <= 8 ? xs : niceTicks(xmin, xmax, 6)), sx, xText, 11);
  const xTitleHalf = Math.max(...xLines.map((line) => textWidth(line, 12) * 1.1)) / 2;
  const xTitleAt = Math.min(W - 4 - xTitleHalf, Math.max(4 + xTitleHalf, (M.l + W - M.r) / 2));
  const path = (vals: (number | null)[]) => {
    let d = '';
    let pen = false;
    vals.forEach((v, i) => {
      if (!finite(v)) {
        pen = false;
        return;
      }
      d += `${pen ? 'L' : 'M'}${coord(sx(xs[i]))},${coord(sy(v))}`;
      pen = true;
    });
    return d;
  };
  const bandPath = (b: ChartBand) => {
    const idx = xs.map((_, i) => i).filter((i) => finite(b.lo[i]) && finite(b.hi[i]));
    if (idx.length < 2) return '';
    const top = idx.map((i, k) => `${k ? 'L' : 'M'}${coord(sx(xs[i]))},${coord(sy(b.hi[i] as number))}`).join('');
    const bottom = [...idx].reverse().map((i) => `L${coord(sx(xs[i]))},${coord(sy(b.lo[i] as number))}`).join('');
    return `${top}${bottom}Z`;
  };
  const onMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * W;
    let best = 0;
    xs.forEach((x, i) => {
      if (Math.abs(sx(x) - px) < Math.abs(sx(xs[best]) - px)) best = i;
    });
    setHover(best);
  };
  const v = (value: number | null | undefined) => (finite(value) ? num(value, digits) : notAvailable());
  return (
    <div className="fr-evidence">
      <ul className="fr-legend">
        {bands.map((b) => (
          <li key={b.id}>
            <svg width="22" height="12" aria-hidden="true">
              <rect x="1" y="2" width="20" height="8" fill={b.colour} opacity="0.25" />
            </svg>
            {b.label}
          </li>
        ))}
        {series.map((s) => (
          <li key={s.id}>
            <svg width="22" height="12" aria-hidden="true">
              <line x1="1" y1="6" x2="21" y2="6" stroke={s.colour} strokeWidth="2" strokeDasharray={s.dash} />
            </svg>
            {s.label}
          </li>
        ))}
        {lines.map((l) => (
          <li key={l.id}>
            <svg width="22" height="12" aria-hidden="true">
              <line x1="1" y1="6" x2="21" y2="6" stroke={l.colour} strokeWidth="1.5" strokeDasharray={l.dash ?? '5 3'} />
            </svg>
            {l.label}
          </li>
        ))}
        {points.length ? (
          <li>
            <svg width="22" height="12" aria-hidden="true">
              <circle cx="11" cy="6" r="3.5" fill={points[0].colour} />
            </svg>
            {points[0].label}
          </li>
        ) : null}
      </ul>
      <div ref={ref} className="fr-drawn">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        {yTicks.map((t) => (
          <g key={`y${t}`}>
            <line x1={M.l} y1={sy(t)} x2={W - M.r} y2={sy(t)} stroke={BORDER} strokeDasharray="2 4" />
            <text x={M.l - 8} y={sy(t) + 4} fill={MUTED} fontSize={11} textAnchor="end">
              {yText(t)}
            </text>
          </g>
        ))}
        {xt.map((t) => (
          <g key={`x${t}`}>
            <line x1={sx(t)} y1={H - M.b} x2={sx(t)} y2={H - M.b + 5} stroke={MUTED} />
            <text x={sx(t)} y={H - M.b + 19} fill={MUTED} fontSize={11} textAnchor="middle">
              {xText(t)}
            </text>
          </g>
        ))}
        <line x1={M.l} y1={H - M.b} x2={W - M.r} y2={H - M.b} stroke={FG} strokeWidth={1} />
        <line x1={M.l} y1={M.t} x2={M.l} y2={H - M.b} stroke={FG} strokeWidth={1} />
        {xLines.map((line, i) => (
          <text key={line} x={xTitleAt} y={H - 8 - (xLines.length - 1 - i) * 15} fill={MUTED} fontSize={12} textAnchor="middle">
            {line}
          </text>
        ))}
        {yLines.map((line, i) => (
          <text key={line} transform={`translate(${15 + i * 15} ${(M.t + H - M.b) / 2}) rotate(-90)`} fill={MUTED} fontSize={12} textAnchor="middle">
            {line}
          </text>
        ))}
        {bands.map((b) => (
          <path key={b.id} d={bandPath(b)} fill={b.colour} opacity={0.2} stroke="none" />
        ))}
        {lines.map((l) => (
          <line key={l.id} x1={M.l} y1={sy(l.y)} x2={W - M.r} y2={sy(l.y)} stroke={l.colour} strokeWidth={1.5} strokeDasharray={l.dash ?? '5 3'} />
        ))}
        {series.map((s) => (
          <g key={s.id}>
            <path d={path(s.values)} fill="none" stroke={s.colour} strokeWidth={2} strokeDasharray={s.dash} />
            {s.dots
              ? s.values.map((val, i) => (finite(val) ? <circle key={i} cx={sx(xs[i])} cy={sy(val)} r={3.5} fill={s.colour} /> : null))
              : null}
          </g>
        ))}
        {points.map((p) => (
          <g key={p.id}>
            {finite(p.lo) && finite(p.hi) ? <line x1={sx(p.x)} y1={sy(p.lo)} x2={sx(p.x)} y2={sy(p.hi)} stroke={p.colour} strokeWidth={1.4} opacity={0.8} /> : null}
            <circle cx={sx(p.x)} cy={sy(p.y)} r={4} fill={p.colour} />
          </g>
        ))}
        {hover !== null ? <line x1={sx(xs[hover])} y1={M.t} x2={sx(xs[hover])} y2={H - M.b} stroke={FG} strokeWidth={1} opacity={0.35} /> : null}
      </svg>
      </div>
      <FittedReadout
        active={hover}
        idle={<span className="fr-fine">{es ? 'Pase el puntero sobre el gráfico para leer los valores.' : 'Point at the chart to read the values.'}</span>}
        contents={xs.map((at, k) => (
          <>
            <b>
              {xLabel}: {num(at, xDigits)}
            </b>
            {series.map((s) => (
              <span key={s.id}>
                {' · '}
                {s.label}: {v(s.values[k])}
              </span>
            ))}
            {bands.map((b) => (
              <span key={b.id}>
                {' · '}
                {b.label}: {v(b.lo[k])} {es ? 'a' : 'to'} {v(b.hi[k])}
              </span>
            ))}
          </>
        ))}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------- */
/* The k-shot curve                                                                              */
/* ------------------------------------------------------------------------------------------- */

type Pooled = NonNullable<BenchmarkArtifact['extensions']>['pooled_rock_factor'];

/** The sites a k-shot point is absent for, and why: fewer than k plus one resolvable blasts. */
export function skippedByK(kShot: NonNullable<Pooled>['k_shot']): { k: number; sites: string[] }[] {
  return kShot.by_k.filter((row) => row.skipped_sites.length).map((row) => ({ k: row.k, sites: row.skipped_sites }));
}

/**
 * The pooled rock factor held out by site, k blasts of the new site revealed: the measured score per k with the 5th to 95th
 * percentile of the 100 draws, the same equation with the factor back-solved from the revealed blasts alone, and the two
 * references a reader compares against (the transfer arm, which is the back-solved one at k = 0, and the capped Kuznetsov
 * predictor).
 */
export function KShotScoreChart({ pooled, capped, transfer }: { pooled: NonNullable<Pooled>; capped: number | null; transfer: number | null }) {
  const es = useShellLang() === 'es';
  const t = (en: string, sp: string) => (es ? sp : en);
  const rows = pooled.k_shot.by_k;
  const xs = rows.map((r) => r.k);
  return (
    <LineBandChart
      ariaLabel={t('Score of the pooled rock factor against the number of blasts of the new site revealed', 'Puntaje del factor de roca agrupado frente al número de voladuras del sitio nuevo reveladas')}
      xs={xs}
      xTicks={xs}
      xDigits={0}
      xLabel={t('blasts of the new site revealed, k', 'voladuras del sitio nuevo reveladas, k')}
      yLabel={t('variance explained', 'varianza explicada')}
      bands={[{ id: 'p', label: t('pooled, 5th to 95th percentile of the draws', 'agrupado, percentil 5 a 95 de los sorteos'), colour: COLOURS.accent, lo: rows.map((r) => r.pooled.r2_identity_p05), hi: rows.map((r) => r.pooled.r2_identity_p95) }]}
      series={[
        { id: 'pooled', label: t('partially pooled rock factor, median', 'factor de roca parcialmente agrupado, mediana'), colour: COLOURS.accent, values: rows.map((r) => r.pooled.r2_identity), dots: true },
        { id: 'comp', label: t('factor back-solved from the revealed blasts alone', 'factor despejado solo de las voladuras reveladas'), colour: COLOURS.warn, dash: '6 3', values: rows.map((r) => r.comparator.r2_identity), dots: true },
      ]}
      lines={[
        ...(capped !== null ? [{ id: 'cap', label: t('Kuznetsov mean size capped at the in-situ block', 'tamaño medio de Kuznetsov limitado al bloque in situ'), y: capped, colour: COLOURS.good }] : []),
        ...(transfer !== null ? [{ id: 'tr', label: t('Kuznetsov mean size, transferred rock factor', 'tamaño medio de Kuznetsov, factor de roca transferido'), y: transfer, colour: COLOURS.bad, dash: '2 4' }] : []),
      ]}
    />
  );
}

/** The median site error in log size per k: measured, against the same equation back-solved, and against the exact model curve. */
export function KShotErrorChart({ pooled }: { pooled: NonNullable<Pooled> }) {
  const es = useShellLang() === 'es';
  const t = (en: string, sp: string) => (es ? sp : en);
  const ks = pooled.k_shot.ks;
  const fit = pooled.full_corpus_fit;
  const tau = fit.posterior_mean_tau;
  const sigma = fit.posterior_mean_sigma;
  // Eq. (k-shot) of the Methodology: E|e| = sqrt(2/pi) sqrt(sigma^2 + tau^2 sigma^2 / (k tau^2 + sigma^2)), at the posterior means of the two spreads.
  const theory = ks.map((k) => Math.sqrt(2 / Math.PI) * Math.sqrt(sigma ** 2 + (tau ** 2 * sigma ** 2) / (k * tau ** 2 + sigma ** 2)));
  return (
    <LineBandChart
      ariaLabel={t('Median absolute log error per site against the number of blasts revealed', 'Error logarítmico absoluto mediano por sitio frente al número de voladuras reveladas')}
      xs={ks}
      xTicks={ks}
      xDigits={0}
      xLabel={t('blasts of the new site revealed, k', 'voladuras del sitio nuevo reveladas, k')}
      yLabel={t('median absolute error in ln size', 'error absoluto mediano en ln del tamaño')}
      series={[
        { id: 'pooled', label: t('partially pooled rock factor', 'factor de roca parcialmente agrupado'), colour: COLOURS.accent, values: ks.map((k) => pooled.k_shot.median_site_mae_log[String(k)]?.pooled ?? null), dots: true },
        { id: 'comp', label: t('factor back-solved from the revealed blasts alone', 'factor despejado solo de las voladuras reveladas'), colour: COLOURS.warn, dash: '6 3', values: ks.map((k) => pooled.k_shot.median_site_mae_log[String(k)]?.comparator ?? null), dots: true },
        { id: 'theory', label: t('the model’s own curve at the posterior spreads', 'la curva del propio modelo con las dispersiones posteriores'), colour: COLOURS.good, dash: '2 4', values: theory },
      ]}
    />
  );
}

/* ------------------------------------------------------------------------------------------- */
/* A slice of a fitted model, run by the browser engine                                          */
/* ------------------------------------------------------------------------------------------- */

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

/**
 * One input varied over its range in the shipped blasts while the six others sit at their medians, the fitted arm re-scored by the
 * browser engine at every step: the point and, for an interval arm, its 90 percent band.
 */
export function ModelSliceChart({ corpus, arm, feature = 'Pf_kg_m3' }: { corpus: ModelsFile | null; arm: 'gaussian-process' | 'quantile-boosting'; feature?: (typeof FEATURE_ORDER)[number] }) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = (en: string, sp: string) => (es ? sp : en);
  if (!corpus || !corpus.arms[arm]) {
    return <div className="fr-loading">{notAvailable()}</div>;
  }
  const model = fittedArms(corpus)[arm];
  const inputs = corpus.fixtures.inputs.map((i) => i.features);
  const base = FEATURE_ORDER.map((_, j) => median(inputs.map((row) => row[j])));
  const j = FEATURE_ORDER.indexOf(feature);
  const lo = Math.min(...inputs.map((r) => r[j]));
  const hi = Math.max(...inputs.map((r) => r[j]));
  const n = 41;
  const xs = Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1));
  const answers = xs.map((x) => predictModel(model, base.map((b, k) => (k === j ? x : b)), lang));
  return (
    <LineBandChart
      ariaLabel={t('The fitted model along one input, the others at their medians', 'El modelo ajustado a lo largo de una entrada, las demás en sus medianas')}
      xs={xs}
      xDigits={2}
      xLabel={FEATURE_LABEL[feature][lang]}
      yLabel={t('mean fragment size, m', 'tamaño medio de fragmento, m')}
      bands={[{ id: 'band', label: t('90 percent interval', 'intervalo del 90 por ciento'), colour: COLOURS.accent, lo: answers.map((a) => a.interval?.[0] ?? null), hi: answers.map((a) => a.interval?.[1] ?? null) }]}
      series={[{ id: 'pt', label: t('the arm’s point (the median)', 'el punto del predictor (la mediana)'), colour: COLOURS.accent, values: answers.map((a) => a.value) }]}
    />
  );
}

/**
 * The pooled rock factor of a site with no data against its Young modulus, run by the browser engine at every modulus, with the nine
 * sites' own posteriors from the benchmark: the factor recovered from each site's blasts, its 90 percent posterior interval.
 */
export function PooledLineChart({ corpus, b }: { corpus: ModelsFile | null; b: BenchmarkArtifact | null }) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = (en: string, sp: string) => (es ? sp : en);
  if (!corpus || !corpus.arms['pooled-rock-factor']) return <div className="fr-loading">{notAvailable()}</div>;
  const model = fittedArms(corpus)['pooled-rock-factor'];
  const sites = b ? Object.entries(b.site_meta).filter(([, m]) => m.rock_factor_pooled) : [];
  const moduli = sites.map(([, m]) => m.E_GPa[0]);
  const lo = Math.min(...moduli, ...corpus.fixtures.inputs.map((i) => i.features[6]));
  const hi = Math.max(...moduli, ...corpus.fixtures.inputs.map((i) => i.features[6]));
  const n = 33;
  const xs = Array.from({ length: n }, (_, i) => Math.exp(Math.log(lo) + ((Math.log(hi) - Math.log(lo)) * i) / (n - 1)));
  const answers = xs.map((e) => predictModel(model, [1, 1, 1, 1, 1, 1, e], lang));
  return (
    <LineBandChart
      ariaLabel={t('The rock factor the pooled model predicts for a site with no data, against Young’s modulus, and the rock factor of each site', 'El factor de roca que predice el modelo agrupado para un sitio sin datos, frente al módulo de Young, y el factor de roca de cada sitio')}
      xs={xs}
      xLog
      xTicks={niceTicks(lo, hi, 5).filter((v) => v >= lo && v <= hi)}
      xDigits={0}
      xLabel={t('Young’s modulus of the site, GPa (logarithmic axis)', 'módulo de Young del sitio, GPa (eje logarítmico)')}
      yLabel={t('Kuznetsov rock factor', 'factor de roca de Kuznetsov')}
      bands={[{ id: 'band', label: t('90 percent predictive interval of a blast at a site with no data', 'intervalo predictivo del 90 por ciento de una voladura en un sitio sin datos'), colour: COLOURS.accent, lo: answers.map((a) => a.interval?.[0] ?? null), hi: answers.map((a) => a.interval?.[1] ?? null) }]}
      series={[{ id: 'pt', label: t('median rock factor of a site with no data', 'factor de roca mediano de un sitio sin datos'), colour: COLOURS.accent, values: answers.map((a) => a.value) }]}
      points={sites.map(([site, m]) => ({
        id: site,
        label: t('the site’s own posterior: median and 90 percent interval', 'la posterior propia del sitio: mediana e intervalo del 90 por ciento'),
        x: m.E_GPa[0],
        y: m.rock_factor_pooled!.median,
        lo: m.rock_factor_pooled!.low_90,
        hi: m.rock_factor_pooled!.high_90,
        colour: COLOURS.warn,
      }))}
    />
  );
}

/** The partial dependence of the residual correction along each input, at the positions of its training range, read from the benchmark. */
export function PartialDependenceChart({ b }: { b: BenchmarkArtifact | null }) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = (en: string, sp: string) => (es ? sp : en);
  const pd = b?.extensions?.site_centred_residual?.partial_dependence;
  if (!pd) return <div className="fr-loading">{notAvailable()}</div>;
  const names = Object.keys(pd);
  const n = Math.max(...names.map((k) => pd[k].grid.length));
  const xs = Array.from({ length: n }, (_, i) => i / (n - 1));
  const colours = [COLOURS.accent, COLOURS.good, COLOURS.warn, COLOURS.bad, COLOURS.second, COLOURS.muted];
  const sign = (s: number) => (s > 0 ? t('increasing', 'creciente') : s < 0 ? t('decreasing', 'decreciente') : t('free', 'libre'));
  return (
    <LineBandChart
      ariaLabel={t('Partial dependence of the residual correction on each input', 'Dependencia parcial de la corrección del residuo en cada entrada')}
      xs={xs}
      xDigits={2}
      xLabel={t('position within the training range of the centred input', 'posición dentro del rango de entrenamiento de la entrada centrada')}
      yLabel={t('correction to ln size', 'corrección a ln del tamaño')}
      series={names.map((k, i) => ({
        id: k,
        label: `${FEATURE_LABEL[k]?.[lang] ?? k} (${sign(pd[k].sign)})`,
        colour: colours[i % colours.length],
        dash: i % 2 ? '6 3' : undefined,
        values: pd[k].g.map((v) => v),
      }))}
    />
  );
}

export function Caption({ children }: { children: ReactNode }) {
  return <p className="fr-fine">{children}</p>;
}

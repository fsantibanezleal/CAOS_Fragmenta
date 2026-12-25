/**
 * The whole size curve of the next blast of a mine that has measured a few, ported from `blastfrag` 0.14.0
 * (`blastfrag/sizecurve.py` and `blastfrag/partial.py`, docs/methods/25_whole-size-curve.md).
 *
 * The size that a share p of the pile passes is ln x_p = ln x50 + v g(p), with g(p) = ln(-ln(1 - p) / ln 2) and one spread v
 * on each side of the mean size, because no single line follows both the blocks and the fines of a photographed pile. The mean
 * size is the answer of the mine hypotheses, unchanged (`./mineHypotheses`). Each spread is drawn from the mean of the other
 * mines towards what the measured curves show, by k b2 / (k b2 + w2), and what they leave unknown stays in the answer.
 *
 * The eight numbers of the two spreads and the usual ratios are read from the benchmark's `size_curve`, never typed here, and
 * its fixtures hold this port to the engine (`frontend/test/sizeCurve.test.ts`). Shares run from 0 to 1 and sizes are in metres.
 */

import type { CurveShape, MinePrior, SideSpread, UsualRatios } from '../lib/contract.types';
import {
  chanceBelow,
  LENGTH_KEYS,
  percent,
  positive,
  predictNext,
  quantileM,
  ROCK_KEYS,
  ROW_KEYS,
  type LengthKey,
  type MineBlast,
  type MineFacts,
  type MineState,
  type Mixture,
} from './mineHypotheses';

/** One point of a curve: the share of the pile that passes, and the size in metres. */
export type CurvePoint = readonly [share: number, sizeM: number];

/** One measured blast: its pattern, and the points of its curve in order of share. */
export interface CurveBlast {
  blast: MineBlast;
  curve: readonly CurvePoint[];
}

/** One spread of this mine: its value, the variance of the next blast's around it, and how many curves say something of it. */
export interface Spread {
  value: number;
  variance: number;
  curves: number;
}

export type NextCurve =
  | { ok: true; x50_m: number; mixture: Mixture; coarse: Spread; fine: Spread; shape: CurveShape; nMeasured: number }
  | { ok: false; kind: 'range'; value_m: number; nMeasured: number };
export type AnsweredCurve = Extract<NextCurve, { ok: true }>;

/** Why a curve cannot be read, or null when it can. The view says it in the reader's language. */
export type CurveFault = 'points' | 'order' | 'half';

const FLOOR = 1e-4;
const EDGE = 1e-6;

/** g(p): where a share sits on the line, 0 at half the pile. */
export const position = (share: number): number => Math.log(-Math.log1p(-share) / Math.LN2);

const usable = (shape: CurveShape, curve: readonly CurvePoint[]) =>
  curve.filter(([p]) => p >= shape.read[0] && p <= shape.read[1]).sort((a, b) => a[0] - b[0]);

export function curveFault(shape: CurveShape, curve: readonly CurvePoint[]): CurveFault | null {
  const q = usable(shape, curve);
  if (q.length < 2) return 'points';
  if (q.some(([, x], i) => i > 0 && x <= q[i - 1][1])) return 'order';
  return q[0][0] <= 0.5 && q[q.length - 1][0] >= 0.5 ? null : 'half';
}

/** The logarithm of the size at a position, on the line between the two points around it. */
function lnAt(points: readonly { g: number; ln: number }[], g: number): number {
  if (g <= points[0].g) return points[0].ln;
  for (let i = 1; i < points.length; i += 1) {
    const [a, b] = [points[i - 1], points[i]];
    if (g <= b.g) return a.ln + ((g - a.g) * (b.ln - a.ln)) / (b.g - a.g);
  }
  return points[points.length - 1].ln;
}

const dotted = (a: readonly number[], b: readonly number[]) => a.reduce((s, v, i) => s + v * b[i], 0);

/** The mean size of a measured curve, and its least-squares slope through it on each side; null where it says nothing. */
export function readCurve(shape: CurveShape, curve: readonly CurvePoint[]): { x50_m: number; coarse: number | null; fine: number | null } {
  const points = usable(shape, curve).map(([p, x]) => ({ g: position(p), ln: Math.log(x) }));
  const half = lnAt(points, 0);
  const at = shape.shares.filter((p) => p !== 0.5).map(position).filter((g) => g >= points[0].g - EDGE && g <= points[points.length - 1].g + EDGE);
  const slope = (side: number[]) => (side.length ? dotted(side, side.map((g) => lnAt(points, g) - half)) / dotted(side, side) : null);
  return { x50_m: Math.exp(half), coarse: slope(at.filter((g) => g > 0)), fine: slope(at.filter((g) => g < 0)) };
}

function learned(prior: SideSpread, slopes: readonly (number | null)[]): Spread {
  const seen = slopes.filter((s): s is number => s !== null);
  const k = seen.length;
  if (!k) return { value: prior.mean, variance: prior.between + prior.within, curves: 0 };
  const known = k * prior.between + prior.within;
  const mean = seen.reduce((s, v) => s + v, 0) / k;
  return { value: prior.mean + ((mean - prior.mean) * k * prior.between) / known, variance: prior.within + (prior.between * prior.within) / known, curves: k };
}

/** The curve of the planned blast. Every measured curve must be readable (`curveFault`). */
export function predictNextCurve(prior: MinePrior, shape: CurveShape, facts: MineFacts, plan: MineBlast, measured: readonly CurveBlast[]): NextCurve {
  const read = measured.map((m) => readCurve(shape, m.curve));
  const answer = predictNext(prior, facts, { ...plan, x50_m: null }, measured.map((m, i) => ({ ...m.blast, x50_m: read[i].x50_m })));
  if (!answer.ok) return { ok: false, kind: 'range', value_m: answer.value_m, nMeasured: answer.nMeasured };
  return {
    ok: true,
    x50_m: answer.x50_m,
    mixture: answer.mixture,
    coarse: learned(shape.coarse, read.map((r) => r.coarse)),
    fine: learned(shape.fine, read.map((r) => r.fine)),
    shape,
    nMeasured: answer.nMeasured,
  };
}

/** The distribution of the logarithm of the size that a share of the pile passes. */
export function sizeMixture(answer: AnsweredCurve, share: number): Mixture {
  const g = position(share);
  const [spread, side] = g > 0 ? [answer.coarse, answer.shape.coarse] : [answer.fine, answer.shape.fine];
  const added = g * g * spread.variance + 2 * g * side.covariance;
  return {
    weights: answer.mixture.weights,
    means: answer.mixture.means.map((m) => m + spread.value * g),
    sds: answer.mixture.sds.map((sd) => Math.sqrt(Math.max(sd * sd + added, FLOOR))),
  };
}

export const sizeAt = (answer: AnsweredCurve, share: number): number => {
  const m = sizeMixture(answer, share);
  return Math.exp(dotted(m.weights, m.means));
};

/** The sizes that leave 5 percent of the chance on each side. */
export function intervalAt(answer: AnsweredCurve, share: number): [number, number] {
  const m = sizeMixture(answer, share);
  return [quantileM(m, 0.05), quantileM(m, 0.95)];
}

/** The chance that a share of the pile, or more, passes a size. */
export const chanceOfShare = (answer: AnsweredCurve, share: number, sizeM: number): number => chanceBelow(sizeMixture(answer, share), sizeM);

/** The shares a curve is drawn at, evenly spaced on the line, from the first the method answers to the last. */
export function curveGrid(shape: CurveShape, n = 33): number[] {
  const [a, b] = [position(shape.shares[0]), position(shape.shares[shape.shares.length - 1])];
  return Array.from({ length: n }, (_, i) => -Math.expm1(-Math.LN2 * Math.exp(a + ((b - a) * i) / (n - 1))));
}

/** The mean of the measured curves at a share, in logarithms; null where none of them reaches it. The usual practice. */
export function meanCurveAt(shape: CurveShape, measured: readonly CurveBlast[], share: number): number | null {
  const g = position(share);
  const ln = measured
    .map((m) => usable(shape, m.curve).map(([p, x]) => ({ g: position(p), ln: Math.log(x) })))
    .filter((q) => g >= q[0].g - EDGE && g <= q[q.length - 1].g + EDGE)
    .map((q) => lnAt(q, g));
  return ln.length ? Math.exp(ln.reduce((s, v) => s + v, 0) / ln.length) : null;
}

/* ------------------------------------------------------------------------------------------- */
/* A length nobody wrote down                                                                    */
/* ------------------------------------------------------------------------------------------- */

const LENGTHS = ['burden_m', 'spacing_m', 'bench_height_m', 'hole_diameter_mm', 'stemming_m'] as const;
type Length = (typeof LENGTHS)[number];
/** A design with any of its lengths missing. */
export type PartialBlast = Omit<MineBlast, 'burden_m' | 'spacing_m' | 'bench_height_m'> & Record<'burden_m' | 'spacing_m' | 'bench_height_m', number | null>;

const given = (v: number | null): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
}

/**
 * The blasts of one mine from whatever lengths each gives, or null when the mine gives none of its burden, spacing, bench
 * height and hole diameter. What is missing is one number for the mine, by the usual ratios of the others, and its name goes
 * with the blast (`imputed`), so the method uses it in the design term and never reads it as measured.
 */
export function wholeBlasts(usual: UsualRatios, designs: readonly PartialBlast[]): MineBlast[] | null {
  const typical = Object.fromEntries(LENGTHS.map((k) => [k, median(designs.map((d) => d[k]).filter(given))])) as Record<Length, number | null>;
  if (LENGTHS.slice(0, 4).every((k) => typical[k] === null)) return null;
  const halfWay = (from: number, ratio: number) => Math.sqrt((usual.burden_m * from) / ratio);
  const burden =
    typical.burden_m ??
    (typical.spacing_m !== null
      ? typical.spacing_m / usual.spacing_over_burden
      : typical.hole_diameter_mm !== null
        ? (typical.hole_diameter_mm / 1000) * usual.burden_over_diameter
        : typical.stemming_m !== null
          ? halfWay(typical.stemming_m, usual.stemming_over_burden)
          : halfWay(typical.bench_height_m as number, usual.bench_height_over_burden));
  const bench = typical.bench_height_m ?? usual.bench_height_over_burden * burden;
  return designs.map((d) => {
    const [b, s, h] = [d.burden_m, d.spacing_m, d.bench_height_m].map((v) => (given(v) ? v : null));
    const imputed = [...(b ? [] : ['burden', 'B_over_D', 'T_over_B']), ...(b && s ? [] : ['S_over_B']), ...(b && h ? [] : ['H_over_B'])];
    const width = b ?? burden;
    return { ...d, burden_m: width, spacing_m: s ?? usual.spacing_over_burden * width, bench_height_m: h ?? bench, ...(imputed.length ? { imputed } : {}) };
  });
}

/* ------------------------------------------------------------------------------------------- */
/* What the reader typed                                                                         */
/* ------------------------------------------------------------------------------------------- */

/** What stops an answer: the plan's powder factor, a length of any blast of the mine, or one of the two percents of the curves. */
export type CurveLack = 'powder_factor_kg_m3' | 'length' | 'percents';
/** Why a typed blast is not used: no powder factor, fewer than two sizes, or sizes that do not grow with the percent. */
export type CurveRowFault = 'powder_factor_kg_m3' | 'sizes' | 'order';

export interface CurveInputs {
  facts: MineFacts;
  /** The planned blast, whole; null while something is lacking. */
  plan: MineBlast | null;
  lacks: CurveLack[];
  measured: CurveBlast[];
  leftOut: { row: number; fault: CurveRowFault }[];
  /** The lengths the plan or the measured blasts lack, filled from what was typed and from the usual ratios. */
  filled: LengthKey[];
  /** The two percents, besides half the pile, each blast gives a size for; as shares. */
  shares: { fine: number | null; coarse: number | null };
  /** The percent the reader asks for and the size it should pass, in metres. */
  target: { share: number | null; sizeM: number | null };
}

/** A percent under a half, or over it, that a curve is read at; null for any other. */
export function sidePercent(shape: CurveShape, text: string, side: 'fine' | 'coarse'): number | null {
  const share = percent(text);
  if (share === null || share < shape.read[0] || share > shape.read[1]) return null;
  return (side === 'fine' ? share < 0.5 : share > 0.5) ? share : null;
}

/** The percent the method is asked for; null outside those it answers. */
export function askedPercent(shape: CurveShape, text: string): number | null {
  const share = percent(text);
  return share !== null && share >= shape.shares[0] - 1e-9 && share <= shape.shares[shape.shares.length - 1] + 1e-9 ? share : null;
}

/**
 * The typed state of a mine that reports curves. The pattern is typed once for its measured blasts, the plan takes from it what
 * the reader left blank there, and a length nobody typed is filled and named. A blast needs its powder factor and two of its
 * three sizes.
 */
export function readCurveMine(state: MineState, shape: CurveShape, usual: UsualRatios): CurveInputs {
  const rock = Object.fromEntries(ROCK_KEYS.map((k) => [k, positive(state.rock[k])])) as Record<(typeof ROCK_KEYS)[number], number | null>;
  const typed = Object.fromEntries(LENGTH_KEYS.map((k) => [k, positive(state.pattern[k])])) as Record<LengthKey, number | null>;
  const planned = Object.fromEntries(LENGTH_KEYS.map((k) => [k, positive(state.plan[k]) ?? typed[k]])) as Record<LengthKey, number | null>;
  const design = (lengths: Record<LengthKey, number | null>, q: number): PartialBlast => ({ ...lengths, powder_factor_kg_m3: q, ...rock, x50_m: null });
  const shares = { fine: sidePercent(shape, state.finePct, 'fine'), coarse: sidePercent(shape, state.coarsePct, 'coarse') };
  const rows: { q: number; curve: CurvePoint[] }[] = [];
  const leftOut: CurveInputs['leftOut'] = [];
  state.blasts.forEach((b, i) => {
    if (ROW_KEYS.curve.every((k) => b[k].trim() === '')) return;
    const q = positive(b.powder_factor_kg_m3);
    const points: [number | null, number | null][] = [[shares.fine, positive(b.fine_cm)], [0.5, positive(b.x50_cm)], [shares.coarse, positive(b.coarse_cm)]];
    const curve = points.filter((p): p is [number, number] => p[0] !== null && p[1] !== null).map(([p, cm]): CurvePoint => [p, cm / 100]);
    const fault = q === null ? 'powder_factor_kg_m3' : curve.length < 2 ? 'sizes' : curveFault(shape, curve) ? 'order' : null;
    if (fault) leftOut.push({ row: i + 1, fault });
    else rows.push({ q: q as number, curve });
  });
  const q = positive(state.plan.powder_factor_kg_m3);
  const whole = wholeBlasts(usual, [...rows.map((r) => design(typed, r.q)), design(planned, q ?? 1)]);
  const lacks: CurveLack[] = [...(q === null ? (['powder_factor_kg_m3'] as const) : []), ...(whole ? [] : (['length'] as const)), ...(shares.fine === null || shares.coarse === null ? (['percents'] as const) : [])];
  const cm = positive(state.curveCm);
  return {
    facts: { deposit: state.deposit || null, country: state.country || null, size_class: state.sizeClass },
    plan: lacks.length || !whole ? null : whole[whole.length - 1],
    lacks,
    measured: whole ? rows.map((r, i) => ({ blast: whole[i], curve: r.curve })) : [],
    leftOut,
    filled: LENGTH_KEYS.filter((k) => planned[k] === null || (rows.length > 0 && typed[k] === null)),
    shares,
    target: { share: askedPercent(shape, state.curvePct), sizeM: cm === null ? null : cm / 100 },
  };
}

/** The percents the answer lists: those the blasts give, half the pile and the last the method answers, inside what it answers. */
export function listedShares(shape: CurveShape, shares: CurveInputs['shares']): number[] {
  const [first, last] = [shape.shares[0], shape.shares[shape.shares.length - 1]];
  const all = [shares.fine ?? 0.2, 0.5, shares.coarse ?? 0.8, last].map((p) => Math.min(Math.max(p, first), last));
  return [...new Set(all)].sort((a, b) => a - b);
}

/** Lines of size against share, turned into the share under each size of one grid; null where a line does not reach. */
export function sharesUnder(sizesM: readonly number[], shares: readonly number[], line: readonly number[]): (number | null)[] {
  // The ends of the intervals are distributions of their own at each percent and can cross at very steep fines: the envelope is drawn.
  const rising: number[] = [];
  line.forEach((x) => rising.push(Math.max(x, rising[rising.length - 1] ?? 0)));
  return sizesM.map((s) => {
    const i = rising.findIndex((x) => x >= s);
    if (i < 0 || (i === 0 && rising[0] > s)) return null;
    if (i === 0) return shares[0];
    const [a, b] = [rising[i - 1], rising[i]];
    const t = a === b ? 1 : (Math.log(s) - Math.log(a)) / (Math.log(b) - Math.log(a));
    const g = position(shares[i - 1]) + t * (position(shares[i]) - position(shares[i - 1]));
    return -Math.expm1(-Math.LN2 * Math.exp(g));
  });
}

export interface CurveDrawing {
  sizesM: number[];
  own: (number | null)[];
  low: (number | null)[];
  high: (number | null)[];
  none: (number | null)[];
}

/** What the chart draws: the predicted curve, the two ends of its interval and the curve with nothing measured, on one log grid of sizes. */
export function curveDrawing(own: AnsweredCurve, none: AnsweredCurve, n = 241): CurveDrawing {
  const shares = curveGrid(own.shape);
  const ends = shares.map((p) => intervalAt(own, p));
  const lines = { own: shares.map((p) => sizeAt(own, p)), low: ends.map((e) => e[0]), high: ends.map((e) => e[1]), none: shares.map((p) => sizeAt(none, p)) };
  const all = Object.values(lines).flat();
  const [lo, hi] = [Math.log(Math.min(...all)), Math.log(Math.max(...all))];
  // A tenth of a centimetre is what a size is read to, so no two steps of the crosshair read the same one.
  const sizesM = [...new Set(Array.from({ length: n }, (_, i) => Math.round(Math.exp(lo + ((hi - lo) * i) / (n - 1)) * 1000)))].map((mm) => mm / 1000);
  const under = (line: number[]) => sharesUnder(sizesM, shares, line);
  return { sizesM, own: under(lines.own), low: under(lines.low), high: under(lines.high), none: under(lines.none) };
}

/**
 * The next blast of one mine, ported from `blastfrag` 0.12.0 (`blastfrag/minehypotheses.py`, docs/methods/23_mine-hypotheses.md).
 *
 * A mine is one of 450 hypotheses: how far its level sits from the other mines, how strongly its sizes answer to
 * Kuznetsov's design term, what blasts of like design share, and how much single blasts scatter. Under a hypothesis the
 * logarithms of its sizes are jointly Gaussian. The measured blasts reweigh the hypotheses, each hypothesis predicts the
 * plan by conditioning on them, and the answer is the mixture.
 *
 * The product's science lives in the engine (ADR-0057): this file transcribes its prediction, learns nothing and is held to
 * it by the fixtures of `mine_hypotheses` in the benchmark artifact (`frontend/test/mineHypotheses.test.ts`). What the other
 * mines taught (`prior`) is read from that artifact, never typed here. The browser computes because a reader's mine is in
 * no artifact.
 *
 * Units, as in the engine: metres, millimetres for the hole, kg/m3, GPa; sizes in metres.
 *
 * The state of the sub-tab is here too, for the three things a mine can report of a blast: its mean size; the percent of its
 * pile under one size, which `./sharePassing` answers (docs/design/features/share-passing/); or three sizes of its curve, which
 * `./sizeCurve` answers (docs/design/features/size-curve/).
 */

import type { CurveReport, MineHypothesesReport, MinePrior, ShareReport } from '../lib/contract.types';
import { isPlausible, PLAUSIBLE_X50_M } from './live';

/** One blast as the engine's `blast_from_dimensions` takes it; what is not known is null and stays unknown. */
export interface MineBlast {
  burden_m: number;
  spacing_m: number;
  bench_height_m: number;
  powder_factor_kg_m3: number;
  hole_diameter_mm: number | null;
  stemming_m: number | null;
  in_situ_block_m: number | null;
  E_GPa: number | null;
  x50_m: number | null;
  /** The inputs that were filled because nobody wrote them down (`./sizeCurve`): used in the design term, never read as measured. */
  imputed?: readonly string[];
}

export type SizeClass = 'photographs' | 'fines-counted';

/** What a planner knows of the mine: the two facts, and how its sizes are measured. */
export interface MineFacts {
  deposit: string | null;
  country: string | null;
  size_class: SizeClass;
}

/** The names of the four tables, in the order of the hypotheses (`FACTORS` of the engine). */
export const FACTORS = ['level', 'strength', 'like design', 'scatter'] as const;
export type Factor = (typeof FACTORS)[number];
export type Beliefs = Record<Factor, number[]>;

/** Components with a smaller weight are left out of the mixture (`_NEGLIGIBLE`). */
const NEGLIGIBLE = 1e-4;
const BISECTIONS = 60;

/* ------------------------------------------------------------------------------------------- */
/* The mixture of ln x50                                                                         */
/* ------------------------------------------------------------------------------------------- */

/** The error function: the series of positive terms 2/sqrt(pi) exp(-x2) sum 2^n x^(2n+1) / (2n+1)!!, exact to the last digits. */
export function erf(x: number): number {
  const a = Math.abs(x);
  if (a > 6) return Math.sign(x);
  let term = a;
  let sum = a;
  for (let n = 1; term > sum * 1e-17 && n < 400; n += 1) {
    term *= (2 * a * a) / (2 * n + 1);
    sum += term;
  }
  return Math.sign(x) * (2 / Math.sqrt(Math.PI)) * Math.exp(-a * a) * sum;
}

/** The predictive distribution of ln x50: a weighted sum of Gaussians, weights adding to one. */
export interface Mixture {
  weights: number[];
  means: number[];
  sds: number[];
}

/** The chance of a mean size below `sizeM`. */
export function chanceBelow(m: Mixture, sizeM: number): number {
  const x = Math.log(sizeM);
  return m.weights.reduce((s, w, i) => s + w * 0.5 * (1 + erf((x - m.means[i]) / (m.sds[i] * Math.SQRT2))), 0);
}

/** The density of ln x50 at `sizeM`. */
export function densityAt(m: Mixture, sizeM: number): number {
  const x = Math.log(sizeM);
  return m.weights.reduce((s, w, i) => s + (w * Math.exp(-0.5 * ((x - m.means[i]) / m.sds[i]) ** 2)) / (m.sds[i] * Math.sqrt(2 * Math.PI)), 0);
}

/** The size with a chance `p` of not being passed, by bisection on the distribution function. */
export function quantileM(m: Mixture, p: number): number {
  const span = 10 * Math.max(...m.sds);
  let lo = Math.min(...m.means) - span;
  let hi = Math.max(...m.means) + span;
  for (let i = 0; i < BISECTIONS; i += 1) {
    const mid = 0.5 * (lo + hi);
    if (chanceBelow(m, Math.exp(mid)) < p) lo = mid;
    else hi = mid;
  }
  return Math.exp(0.5 * (lo + hi));
}

/* ------------------------------------------------------------------------------------------- */
/* The prior, unpacked                                                                           */
/* ------------------------------------------------------------------------------------------- */

interface Hypothesis {
  lnWeight: number;
  level2: number;
  strength2: number;
  like2: number;
  reach2: number;
  scatter2: number;
  /** The place of the hypothesis in each of the four tables. */
  at: [number, number, number, number];
}

interface Unpacked {
  hypotheses: Hypothesis[];
  /** The covariance of the coefficients, a full matrix. */
  V: number[][];
}

const cache = new WeakMap<MinePrior, Unpacked>();

function unpack(prior: MinePrior): Unpacked {
  const kept = cache.get(prior);
  if (kept) return kept;
  const [wl, ws, wd, wn] = FACTORS.map((f) => prior.weights[f]);
  const hypotheses: Hypothesis[] = [];
  prior.levels.forEach((level, a) =>
    prior.strengths.forEach((strength, b) =>
      prior.like_designs.forEach(([like, reach], c) =>
        prior.scatters.forEach((scatter, d) => {
          hypotheses.push({
            lnWeight: Math.log(wl[a]) + Math.log(ws[b]) + Math.log(wd[c]) + Math.log(wn[d]),
            level2: level ** 2,
            strength2: strength ** 2,
            like2: like ** 2,
            reach2: reach ** 2,
            scatter2: scatter ** 2,
            at: [a, b, c, d],
          });
        }),
      ),
    ),
  );
  const n = prior.coefficients.length;
  const V = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  let k = 0;
  for (let i = 0; i < n; i += 1)
    for (let j = i; j < n; j += 1) {
      V[i][j] = prior.covariance_upper[k];
      V[j][i] = prior.covariance_upper[k];
      k += 1;
    }
  const out = { hypotheses, V };
  cache.set(prior, out);
  return out;
}

/* ------------------------------------------------------------------------------------------- */
/* One blast as the model reads it                                                               */
/* ------------------------------------------------------------------------------------------- */

const known = (v: number | null | undefined): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

interface Row {
  /** Kuznetsov's design term, centred on the mines. */
  z: number;
  /** The eight logged inputs from the mean of the mines; an unknown one sits at the mean. */
  d: number[];
  /** The row of the design matrix. */
  f: number[];
  y: number;
}

function row(prior: MinePrior, b: MineBlast, facts: MineFacts): Row {
  const ln = (v: number | null) => (known(v) ? Math.log(v) : Number.NaN);
  const S = b.spacing_m / b.burden_m;
  const H = b.bench_height_m / b.burden_m;
  const kz = -0.8 * Math.log(b.powder_factor_kg_m3) + Math.log(b.powder_factor_kg_m3 * b.burden_m ** 3 * S * H) / 6;
  const z = kz - prior.kz_mean;
  const written = (name: string, v: number) => (b.imputed?.includes(name) ? Number.NaN : v);
  const inputs = [
    written('burden', ln(b.burden_m)),
    written('S_over_B', ln(S)),
    written('H_over_B', ln(H)),
    known(b.hole_diameter_mm) ? written('B_over_D', ln((1000 * b.burden_m) / b.hole_diameter_mm)) : Number.NaN,
    known(b.stemming_m) ? written('T_over_B', ln(b.stemming_m / b.burden_m)) : Number.NaN,
    ln(b.powder_factor_kg_m3),
    ln(b.in_situ_block_m),
    ln(b.E_GPa),
  ];
  const d = inputs.map((v, i) => (Number.isNaN(v) ? 0 : v - prior.ln_mean[i]));
  const u = d.map((v, i) => v / prior.ln_sd[i]);
  const fines = facts.size_class === 'fines-counted' ? 1 : 0;
  const photo = 1 - fines;
  const own = { deposit: facts.deposit, country: facts.country } as Record<string, string | null>;
  const f = [
    1, fines, z * photo, z * fines, u[6], u[7], u[1] * photo, u[2] * photo, u[3] * photo, u[4] * photo,
    ...prior.groups.map(([kind, name]) => (own[kind] === name ? 1 : 0)),
  ];
  return { z, d, f, y: known(b.x50_m) ? Math.log(b.x50_m) : Number.NaN };
}

const dot = (a: readonly number[], b: readonly number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
const distance2 = (a: Row, b: Row) => a.d.reduce((s, v, i) => s + (v - b.d[i]) ** 2, 0);

/** What a family or a country no mine of the prior has adds to the variance; no family adds none, no country is one nobody has seen. */
function unseenVariance(prior: MinePrior, facts: MineFacts): number {
  const seen = (kind: string, name: string | null) => prior.groups.some(([k, n]) => k === kind && n === name);
  let v = 0;
  if (facts.deposit !== null && !seen('deposit', facts.deposit)) v += prior.spreads.deposit ** 2;
  if (facts.country === null || !seen('country', facts.country)) v += prior.spreads.country ** 2;
  return v;
}

/* ------------------------------------------------------------------------------------------- */
/* The prediction                                                                                */
/* ------------------------------------------------------------------------------------------- */

export type NextBlast =
  | { ok: true; x50_m: number; interval_90_m: [number, number]; mixture: Mixture; beliefs: Beliefs; nMeasured: number }
  | { ok: false; kind: 'range'; value_m: number; beliefs: Beliefs; nMeasured: number };

/** The lower Cholesky factor of a positive definite matrix, row by row. */
function cholesky(K: number[][]): number[][] {
  const L: number[][] = [];
  for (let i = 0; i < K.length; i += 1) {
    L.push(new Array<number>(K.length).fill(0));
    for (let j = 0; j <= i; j += 1) {
      let s = K[i][j];
      for (let k = 0; k < j; k += 1) s -= L[i][k] * L[j][k];
      L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j];
    }
  }
  return L;
}

/** L^-1 b, forward substitution. */
function forward(L: number[][], b: number[]): number[] {
  const x: number[] = [];
  for (let i = 0; i < b.length; i += 1) {
    let s = b[i];
    for (let k = 0; k < i; k += 1) s -= L[i][k] * x[k];
    x.push(s / L[i][i]);
  }
  return x;
}

/**
 * The size of the planned blast, with its 90 percent interval, its distribution and what the measured blasts said about the
 * mine. `measured` holds blasts of the same mine whose size is known; with none the answer is that of the other mines.
 */
export function predictNext(prior: MinePrior, facts: MineFacts, plan: MineBlast, measured: MineBlast[]): NextBlast {
  const { hypotheses, V } = unpack(prior);
  const rows = measured.map((b) => row(prior, b, facts));
  const p = row(prior, plan, facts);
  const extra = unseenVariance(prior, facts);
  const Vp = V.map((r) => dot(r, p.f));
  const shared = rows.map((a) => {
    const Va = V.map((r) => dot(r, a.f));
    return rows.map((b) => dot(Va, b.f) + extra);
  });
  const crossShared = rows.map((a) => dot(a.f, Vp) + extra);
  const ownShared = dot(p.f, Vp) + extra;
  const residual = rows.map((a) => a.y - dot(a.f, prior.coefficients));
  const mean0 = dot(p.f, prior.coefficients);
  const d2 = rows.map((a) => rows.map((b) => distance2(a, b)));
  const d2p = rows.map((a) => distance2(a, p));

  const lnW: number[] = [];
  const means: number[] = [];
  const variances: number[] = [];
  for (const h of hypotheses) {
    const L = cholesky(
      rows.map((a, i) =>
        rows.map((b, j) => h.level2 + h.strength2 * a.z * b.z + h.like2 * Math.exp((-0.5 * d2[i][j]) / h.reach2) + shared[i][j] + (i === j ? h.scatter2 : 0)),
      ),
    );
    const r = forward(L, residual);
    const c = forward(L, rows.map((a, i) => h.level2 + h.strength2 * a.z * p.z + h.like2 * Math.exp((-0.5 * d2p[i]) / h.reach2) + crossShared[i]));
    lnW.push(h.lnWeight - L.reduce((s, line, i) => s + Math.log(line[i]), 0) - 0.5 * dot(r, r));
    means.push(mean0 + dot(c, r));
    variances.push(h.level2 + h.strength2 * p.z ** 2 + h.like2 + h.scatter2 + ownShared - dot(c, c));
  }
  const top = Math.max(...lnW);
  const raw = lnW.map((v) => Math.exp(v - top));
  const total = raw.reduce((s, v) => s + v, 0);
  const w = raw.map((v) => v / total);

  const beliefs = Object.fromEntries(FACTORS.map((f, j) => {
    const out = new Array<number>(prior.weights[f].length).fill(0);
    hypotheses.forEach((h, i) => { out[h.at[j]] += w[i]; });
    return [f, out];
  })) as Beliefs;

  const keep = w.map((v, i) => (v > NEGLIGIBLE ? i : -1)).filter((i) => i >= 0);
  const kept = keep.reduce((s, i) => s + w[i], 0);
  const mixture: Mixture = {
    weights: keep.map((i) => w[i] / kept),
    means: keep.map((i) => means[i]),
    sds: keep.map((i) => Math.sqrt(variances[i])),
  };
  const x50 = Math.exp(dot(mixture.weights, mixture.means));
  if (!isPlausible(x50)) return { ok: false, kind: 'range', value_m: x50, beliefs, nMeasured: rows.length };
  return { ok: true, x50_m: x50, interval_90_m: [quantileM(mixture, 0.05), quantileM(mixture, 0.95)], mixture, beliefs, nMeasured: rows.length };
}

/* ------------------------------------------------------------------------------------------- */
/* The sub-tab's state                                                                           */
/* ------------------------------------------------------------------------------------------- */

/** The four inputs every blast needs, and the four facts of the mine that may stay unknown. */
export const PATTERN_KEYS = ['burden_m', 'spacing_m', 'bench_height_m', 'powder_factor_kg_m3'] as const;
export type PatternKey = (typeof PATTERN_KEYS)[number];
export const LENGTH_KEYS = ['burden_m', 'spacing_m', 'bench_height_m'] as const;
export type LengthKey = (typeof LENGTH_KEYS)[number];
export const ROCK_KEYS = ['hole_diameter_mm', 'stemming_m', 'in_situ_block_m', 'E_GPa'] as const;
export type RockKey = (typeof ROCK_KEYS)[number];
/** The most measured blasts the sub-tab holds; the engine takes any number. */
export const MOST_BLASTS = 8;

/** What each measured blast of the mine reports: its mean size, the percent of its pile under one size, or three sizes of its curve. */
export type Reported = 'size' | 'share' | 'curve';
/** The fields that hold it, in the units a planner types: centimetres, or percent. */
export type ResultKey = 'x50_cm' | 'passing_pct' | 'fine_cm' | 'coarse_cm';
/** The columns of the table of blasts. A mine that reports curves types its pattern once, so its rows hold the powder factor and the sizes. */
export const ROW_KEYS = {
  size: [...PATTERN_KEYS, 'x50_cm'],
  share: [...PATTERN_KEYS, 'passing_pct'],
  curve: ['powder_factor_kg_m3', 'fine_cm', 'x50_cm', 'coarse_cm'],
} as const satisfies Record<Reported, readonly (PatternKey | ResultKey)[]>;

/** One measured blast as typed: its pattern, and what it reports. Every column is kept, so changing the choice loses nothing. */
export type BlastText = Record<PatternKey | ResultKey, string>;

export type SizeExample = 'three-alike' | 'three-that-differ';
export type ShareExample = 'shares-alike' | 'shares-that-differ';
export type CurveExample = 'curves-alike' | 'curves-that-differ';

/** Everything the reader typed, as typed, so a half-typed number is not rewritten under the cursor. */
export interface MineState {
  /** Which example or blast is loaded and untouched; null once the reader edits anything. */
  loaded: SizeExample | ShareExample | CurveExample | 'case' | null;
  reports: Reported;
  /** The size the percents are of, in centimetres: the crusher's opening, or what the loader takes. */
  sieveCm: string;
  /** The two percents, besides half the pile, a mine that reports curves gives a size for. */
  finePct: string;
  coarsePct: string;
  /** The pattern of its measured blasts, typed once; what stays blank is filled and named. */
  pattern: Record<LengthKey, string>;
  /** Some of these numbers still come from an example, whose blasts are invented; Clear, a case or a paste over every row ends it. */
  invented: boolean;
  deposit: string;
  country: string;
  sizeClass: SizeClass;
  rock: Record<RockKey, string>;
  plan: Record<PatternKey, string>;
  blasts: BlastText[];
  /** The largest mean size the reader accepts, and the smallest percent under the size. */
  targetCm: string;
  targetPct: string;
  /** The percent of the pile a mine that reports curves asks for, and the size it should pass. */
  curvePct: string;
  curveCm: string;
}

const blankPattern = (): Record<PatternKey, string> => ({ burden_m: '', spacing_m: '', bench_height_m: '', powder_factor_kg_m3: '' });
export const blankBlast = (): BlastText => ({ ...blankPattern(), x50_cm: '', passing_pct: '', fine_cm: '', coarse_cm: '' });

export const emptyMine = (reports: Reported = 'size'): MineState => ({
  loaded: null,
  reports,
  sieveCm: '',
  finePct: '20',
  coarsePct: '80',
  pattern: { burden_m: '', spacing_m: '', bench_height_m: '' },
  invented: false,
  deposit: '',
  country: '',
  sizeClass: 'photographs',
  rock: { hole_diameter_mm: '', stemming_m: '', in_situ_block_m: '', E_GPa: '' },
  plan: blankPattern(),
  blasts: [blankBlast()],
  targetCm: '',
  targetPct: '',
  curvePct: '80',
  curveCm: '',
});

/** A number as a field shows it: at most four significant decimals, no trailing zeros. */
const shown = (v: number | null | undefined, decimals = 3): string => (known(v) ? String(Number(v.toFixed(decimals))) : '');

type Fixture = { deposit: string | null; country: string | null; size_class: SizeClass; plan: Record<PatternKey | RockKey, number | null> };
const patternText = (b: Record<PatternKey, number | null>) => Object.fromEntries(PATTERN_KEYS.map((k) => [k, shown(b[k])])) as Record<PatternKey, string>;
/** The mine and the plan of a fixture, as the fields show them. */
const fixtureMine = (f: Fixture) => ({
  invented: true,
  deposit: f.deposit ?? '',
  country: f.country ?? '',
  sizeClass: f.size_class,
  rock: Object.fromEntries(ROCK_KEYS.map((k) => [k, shown(f.plan[k])])) as Record<RockKey, string>,
  plan: patternText(f.plan),
});

/** An example of the benchmark's fixtures, or null where the benchmark carries none. */
export function exampleState(report: MineHypothesesReport | null | undefined, name: SizeExample): MineState | null {
  const f = report?.fixtures.find((x) => x.name === name);
  if (!f) return null;
  const blasts = f.measured.map((b) => ({ ...blankBlast(), ...patternText(b), x50_cm: shown((b.x50_m ?? 0) * 100, 1) }));
  return { ...emptyMine('size'), ...fixtureMine(f), loaded: name, blasts, targetCm: '40' };
}

/** The same for a mine that reports the percent under one size. */
export function shareExampleState(report: ShareReport | null | undefined, name: ShareExample): MineState | null {
  const f = report?.fixtures.find((x) => x.name === name);
  if (!f) return null;
  const blasts = f.measured.map((b) => ({ ...blankBlast(), ...patternText(b), passing_pct: shown(b.passing * 100, 1) }));
  return { ...emptyMine('share'), ...fixtureMine(f), loaded: name, sieveCm: shown(f.size_m * 100, 1), blasts, targetPct: '80' };
}

/** The same for a mine that reports three sizes of its curves; its pattern is that of the plan. */
export function curveExampleState(report: CurveReport | null | undefined, name: CurveExample): MineState | null {
  const f = report?.fixtures.find((x) => x.name === name);
  if (!f) return null;
  const at = (curve: readonly (readonly number[])[], share: number) => shown((curve.find(([p]) => p === share)?.[1] ?? 0) * 100, 1);
  const lengths = Object.fromEntries(LENGTH_KEYS.map((k) => [k, shown(f.plan[k])])) as Record<LengthKey, string>;
  const blasts = f.measured.map((b) => ({ ...blankBlast(), powder_factor_kg_m3: shown(b.powder_factor_kg_m3), fine_cm: at(b.curve, 0.2), x50_cm: at(b.curve, 0.5), coarse_cm: at(b.curve, 0.8) }));
  return { ...emptyMine('curve'), ...fixtureMine(f), loaded: name, pattern: lengths, blasts, curveCm: '80' };
}

export interface Reports {
  mines: MineHypothesesReport | null | undefined;
  shares: ShareReport | null | undefined;
  curves: CurveReport | null | undefined;
}

/** The two examples of each kind: three blasts that agree, and three that differ. */
export const EXAMPLES = {
  size: { alike: 'three-alike', differ: 'three-that-differ' },
  share: { alike: 'shares-alike', differ: 'shares-that-differ' },
  curve: { alike: 'curves-alike', differ: 'curves-that-differ' },
} as const satisfies Record<Reported, Record<'alike' | 'differ', string>>;

/** The example of one kind, or null where the benchmark carries none. */
export function exampleOf(reports: Reported, which: 'alike' | 'differ', from: Reports): MineState | null {
  if (reports === 'share') return shareExampleState(from.shares, EXAMPLES.share[which]);
  if (reports === 'curve') return curveExampleState(from.curves, EXAMPLES.curve[which]);
  return exampleState(from.mines, EXAMPLES.size[which]);
}

/** The lengths every typed blast shares, for the pattern a mine that reports curves types once. */
function sharedPattern(state: MineState): Record<LengthKey, string> {
  if (LENGTH_KEYS.some((k) => state.pattern[k].trim() !== '')) return state.pattern;
  const typed = (k: LengthKey) => [...new Set(state.blasts.map((b) => b[k].trim()).filter((v) => v !== ''))];
  return Object.fromEntries(LENGTH_KEYS.map((k) => [k, typed(k).length === 1 ? typed(k)[0] : ''])) as Record<LengthKey, string>;
}

/**
 * The reader says what their blasts report. An example nobody touched gives way to the example of the other kind; anything the
 * reader typed stays, the patterns with it, and each kind of number keeps its own column.
 */
export function reporting(state: MineState, reports: Reported, from: Reports): MineState {
  if (state.reports === reports) return state;
  const which = (['alike', 'differ'] as const).find((w) => Object.values(EXAMPLES).some((names) => names[w] === state.loaded));
  const example = which && exampleOf(reports, which, from);
  return example ?? edited(state, { reports, ...(reports === 'curve' ? { pattern: sharedPattern(state) } : {}) });
}

interface CaseBlast {
  blast_id: string;
  site: string;
  x50_measured_m?: number | null;
  pattern?: { burden_m: number; spacing_m: number; bench_height_m: number; hole_diameter_mm: number; stemming_m: number } | null;
  features: { Pf_kg_m3: number; XB_m: number; E_GPa: number };
}

/**
 * The open case as a mine: its selected blast is the plan and its other measured blasts are the measured ones, at most
 * eight. Null where the case is not a real mine of the report or the selected blast has no absolute pattern.
 */
export function caseState(report: MineHypothesesReport | null | undefined, blasts: readonly CaseBlast[], selected: CaseBlast): MineState | null {
  const facts = (report?.sites as Record<string, { deposit: string | null; country: string | null }> | undefined)?.[selected.site];
  if (!facts || !selected.pattern) return null;
  // A pattern in metres is rebuilt from published ratios, so it is shown to the three figures those carry.
  const three = (v: number | null | undefined): string => (known(v) ? String(Number(v.toPrecision(3))) : '');
  const pattern = (b: CaseBlast) => ({
    burden_m: three(b.pattern?.burden_m),
    spacing_m: three(b.pattern?.spacing_m),
    bench_height_m: three(b.pattern?.bench_height_m),
    powder_factor_kg_m3: three(b.features.Pf_kg_m3),
  });
  const others = blasts.filter((b) => b.blast_id !== selected.blast_id && b.site === selected.site && b.pattern && known(b.x50_measured_m));
  return {
    ...emptyMine('size'),
    loaded: 'case',
    deposit: facts.deposit ?? '',
    country: facts.country ?? '',
    rock: {
      hole_diameter_mm: three(selected.pattern.hole_diameter_mm),
      stemming_m: three(selected.pattern.stemming_m),
      in_situ_block_m: shown(selected.features.XB_m),
      E_GPa: shown(selected.features.E_GPa),
    },
    plan: pattern(selected),
    blasts: others.slice(0, MOST_BLASTS).map((b) => ({ ...blankBlast(), ...pattern(b), x50_cm: shown((b.x50_measured_m as number) * 100, 1) })),
  };
}

/** What a field holds: a positive number, or null when it is empty, not a number or not positive (a decimal comma is read as a point). */
export function positive(text: string): number | null {
  const v = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(v) && v > 0 ? v : null;
}

/** A percent as a share, 0 to 1; both ends are answers, a pile without blocks and one of blocks alone. Null when it is no percent. */
export function percent(text: string): number | null {
  const v = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(v) && v >= 0 && v <= 100 ? v / 100 : null;
}

const PERCENTS = new Set<string>(['passing_pct', 'target_pct', 'fine_pct', 'coarse_pct', 'curve_pct']);
/** Whether a field holds something it cannot take, so the reader is told instead of the value being dropped. */
export const isWrong = (text: string, key = ''): boolean => text.trim() !== '' && (PERCENTS.has(key) ? percent(text) : positive(text)) === null;

export interface MineInputs {
  facts: MineFacts;
  plan: MineBlast | null;
  /** The keys the plan still lacks. */
  planLacks: PatternKey[];
  /** The whole blasts; a mean size is null where the mine reports the percent under one size. */
  measured: MineBlast[];
  /** The share of each of those piles under the size, in the same order; empty where the mine reports mean sizes. */
  passing: number[];
  /** The rows that hold something but not everything, with what each lacks: they are not used. */
  incomplete: { row: number; lacks: (PatternKey | ResultKey)[] }[];
  /** The size the percents are of, in metres; null until it is typed. */
  sieveM: number | null;
  targetM: number | null;
  targetShare: number | null;
}

/** The typed state as the method takes it. A row is used only when it is whole; nothing is filled in for the reader. */
export function readMine(state: MineState): MineInputs {
  const rock = Object.fromEntries(ROCK_KEYS.map((k) => [k, positive(state.rock[k])])) as Record<RockKey, number | null>;
  const blast = (text: Record<PatternKey, string>, x50_m: number | null): MineBlast => ({
    burden_m: positive(text.burden_m) as number,
    spacing_m: positive(text.spacing_m) as number,
    bench_height_m: positive(text.bench_height_m) as number,
    powder_factor_kg_m3: positive(text.powder_factor_kg_m3) as number,
    ...rock,
    x50_m,
  });
  const planLacks = PATTERN_KEYS.filter((k) => positive(state.plan[k]) === null);
  const measured: MineBlast[] = [];
  const passing: number[] = [];
  const incomplete: MineInputs['incomplete'] = [];
  const share = state.reports === 'share';
  const keys = share ? ROW_KEYS.share : ROW_KEYS.size;
  const value = (b: BlastText, k: PatternKey | ResultKey) => (k === 'passing_pct' ? percent(b[k]) : positive(b[k]));
  state.blasts.forEach((b, i) => {
    if (keys.every((k) => b[k].trim() === '')) return;
    const lacks = keys.filter((k) => value(b, k) === null);
    if (lacks.length) incomplete.push({ row: i + 1, lacks });
    else {
      measured.push(blast(b, share ? null : (positive(b.x50_cm) as number) / 100));
      if (share) passing.push(percent(b.passing_pct) as number);
    }
  });
  const inMetres = (text: string) => {
    const cm = positive(text);
    return cm === null ? null : cm / 100;
  };
  return {
    facts: { deposit: state.deposit || null, country: state.country || null, size_class: state.sizeClass },
    plan: planLacks.length ? null : blast(state.plan, null),
    planLacks,
    measured,
    passing,
    incomplete,
    sieveM: inMetres(state.sieveCm),
    targetM: inMetres(state.targetCm),
    targetShare: percent(state.targetPct),
  };
}

/** The mean of the measured blasts as the usual practice takes it: the exponential of the mean logarithm; null with none. */
export function meanMeasuredM(measured: readonly MineBlast[]): number | null {
  const sizes = measured.map((b) => b.x50_m).filter(known);
  return sizes.length ? Math.exp(sizes.reduce((s, v) => s + Math.log(v), 0) / sizes.length) : null;
}

/** The sizes the density is drawn at: a log grid that holds both distributions out to their far tails, in metres. */
export function densityGridM(mixtures: readonly Mixture[], n = 321): number[] {
  const lo = Math.log(Math.min(...mixtures.map((m) => quantileM(m, 0.001))));
  const hi = Math.log(Math.max(...mixtures.map((m) => quantileM(m, 0.999))));
  return Array.from({ length: n }, (_, i) => Math.exp(lo + ((hi - lo) * i) / (n - 1)));
}

/** An edit ends the example or the case that was loaded: the sentences that belong to it go with it. The blasts of an example stay invented. */
export const edited = (state: MineState, patch: Partial<MineState>): MineState => ({ ...state, ...patch, loaded: null });

/** Rows pasted from row `i` on. Pasted over every row, they end the example they replace. */
export const withPasted = (state: MineState, i: number, rows: readonly BlastText[]): MineState =>
  edited(state, { blasts: [...state.blasts.slice(0, i), ...rows].slice(0, MOST_BLASTS), ...(i === 0 ? { invented: false } : {}) });

/** Whose numbers the answer rests on: measured blasts of a case or of the reader are observed; an example's are invented, and a plan alone is not a blast. */
export const provenanceOfMine = (state: MineState, measured: number): 'real' | 'synthetic' => (!state.invented && measured > 0 ? 'real' : 'synthetic');

/**
 * Rows pasted from a spreadsheet: one blast per line, its values split by tabs, semicolons or spaces, in the order of the columns;
 * null when the text is one value.
 */
export function pastedBlasts(text: string, reports: Reported = 'size'): BlastText[] | null {
  const lines = text.trim().split(/\r?\n/).filter((l) => l.trim() !== '');
  const cells = lines.map((l) => l.trim().split(/\t|;|\s+/).filter((c) => c !== ''));
  if (lines.length === 1 && cells[0].length === 1) return null;
  return cells.slice(0, MOST_BLASTS).map((row) => ({ ...blankBlast(), ...Object.fromEntries(ROW_KEYS[reports].map((k, i) => [k, row[i] ?? ''])) }));
}

export { PLAUSIBLE_X50_M };

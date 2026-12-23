/**
 * What the product reads from `external_methods`, the engine's report of every benchmark arm at quarries outside the corpus
 * whose fines were counted (docs/design/features/external-quarries/). Pure functions: only ratios of two artifact numbers,
 * exponentials of a mean log error, counts, minima and maxima. A positive mean log error is too coarse. The one sentence the
 * Design group and the Introduction share is built here, each clause with the branch for the opposite result.
 */

import { ARM_BY_ID } from './artifacts';
import type { ExternalArm, ExternalCase, ExternalMethods, Lang } from './contract.types';
import { num } from './format';
import { countWord } from './predictive';

/** The arm that answers every design, the one the sentence is about. */
export const EXTERNAL_ARM = 'shrunk-anchor-imputed';

/** The share inside the 90 percent interval below which a quarry is named as staying low. */
export const LOW_COVERAGE = 0.8;

export type Diameter = 'printed' | 'withheld';

export const externalCase = (em: ExternalMethods | undefined, diameter: Diameter): ExternalCase | null => em?.cases.find((c) => c.diameter === diameter) ?? null;

export const externalArm = (c: ExternalCase | null, arm: string): ExternalArm | null => c?.arms.find((a) => a.arm === arm) ?? null;

/** An arm's answer in a diameter case: the withheld case lists only the arms whose answers differ from the printed one. */
const answerOf = (em: ExternalMethods | undefined, arm: string, diameter: Diameter): ExternalArm | null =>
  externalArm(externalCase(em, diameter), arm) ?? externalArm(externalCase(em, 'printed'), arm);

export function factorOf(meanLogError: number): { times: number; direction: 'coarse' | 'fine' } {
  return { times: Math.exp(Math.abs(meanLogError)), direction: meanLogError < 0 ? 'fine' : 'coarse' };
}

export interface ExternalSummary {
  /** The quarries the arm answers. */
  n: number;
  coarse: string[];
  fine: string[];
  /** The factors and the coverage over the quarries where it is too coarse; null where there is none. */
  minTimes: number | null;
  maxTimes: number | null;
  minCoverage: number | null;
  maxCoverage: number | null;
}

const least = (xs: number[]) => (xs.length ? Math.min(...xs) : null);
const most = (xs: number[]) => (xs.length ? Math.max(...xs) : null);

export function externalSummary(em: ExternalMethods | undefined, arm: string, diameter: Diameter): ExternalSummary | null {
  const answer = answerOf(em, arm, diameter);
  if (!answer) return null;
  const sites = answer.sites.filter((s) => s.mean_log_error !== null);
  const coarse = sites.filter((s) => (s.mean_log_error as number) > 0);
  const fine = sites.filter((s) => (s.mean_log_error as number) < 0);
  const times = coarse.map((s) => factorOf(s.mean_log_error as number).times);
  const coverage = coarse.flatMap((s) => (s.coverage_90 === null ? [] : [s.coverage_90]));
  return {
    n: sites.length,
    coarse: coarse.map((s) => s.site),
    fine: fine.map((s) => s.site),
    minTimes: least(times),
    maxTimes: most(times),
    minCoverage: least(coverage),
    maxCoverage: most(coverage),
  };
}

export interface CalibrationRow {
  k: number;
  mae: number | null;
  maeRevealed: number | null;
  coverage: number | null;
}

export interface CalibrationSummary {
  /** The means over the quarries, one row per count of measured blasts. */
  rows: CalibrationRow[];
  /** The quarries whose share inside the interval stays below `LOW_COVERAGE` after one measured blast. */
  lowSites: { site: string; coverage: number }[];
  /** The counts at which the mean of the measured sizes is closer than the calibrated arm. */
  revealedCloser: number[];
}

export function calibrationSummary(em: ExternalMethods | undefined, arm: string, diameter: Diameter): CalibrationSummary | null {
  const byK = externalCase(em, diameter)?.calibration.find((c) => c.arm === arm)?.by_k;
  if (!byK) return null;
  const rows = byK.map((r) => ({ k: r.k, mae: r.mean.mae_log, maeRevealed: r.mean.mae_log_revealed_mean, coverage: r.mean.coverage_90 }));
  const lowSites = (byK.find((r) => r.k === 1)?.sites ?? []).flatMap((s) =>
    s.coverage_90 !== null && s.coverage_90 < LOW_COVERAGE ? [{ site: s.site, coverage: s.coverage_90 }] : [],
  );
  const revealedCloser = rows.filter((r) => r.k > 0 && r.mae !== null && r.maeRevealed !== null && r.maeRevealed < r.mae).map((r) => r.k);
  return { rows, lowSites, revealedCloser };
}

/** A count of quarries in words; Spanish quarries are feminine, so one is "una". */
export const quarries = (n: number, lang: Lang) => (lang === 'es' && n === 1 ? 'una' : countWord(n, lang));

/** "2.3 to 2.5", or one figure where both ends round to it; two decimals where one would read as no difference ("1.0 times"). */
export function timesRange(lo: number, hi: number, lang: Lang): string {
  const digits = hi < 1.05 ? 2 : 1;
  const a = num(lo, digits, lang);
  const b = num(hi, digits, lang);
  if (a === b) return a;
  return `${a} ${lang === 'es' ? 'y' : 'to'} ${b}`;
}

/** What the interval held of the blasts: "about half" only where the whole range rounds to 45 to 55 percent. */
function held(lo: number, hi: number, lang: Lang): string {
  const a = Math.round(lo * 100);
  const b = Math.round(hi * 100);
  if (a >= 45 && b <= 55) return lang === 'es' ? 'cerca de la mitad' : 'about half';
  if (lang === 'es') return a === b ? `el ${a} por ciento` : `entre el ${a} y el ${b} por ciento`;
  return a === b ? `${a} percent` : `${a} to ${b} percent`;
}

/** What one measured blast does to the mean error, as its clause; `coarse` says the sentence has an offset to call "it". */
function oneBlast(em: ExternalMethods, diameter: Diameter, coarse: boolean, lang: Lang): string | null {
  const rows = calibrationSummary(em, EXTERNAL_ARM, diameter)?.rows;
  const before = rows?.find((r) => r.k === 0)?.mae;
  const after = rows?.find((r) => r.k === 1)?.mae;
  if (before === null || before === undefined || after === null || after === undefined) return null;
  const most = (before - after) / before > 0.5;
  if (lang === 'es') {
    const it = coarse ? 'lo' : 'el error';
    if (most) return 'una voladura medida corrige la mayor parte';
    if (after < before) return 'una voladura medida corrige una parte';
    return coarse ? `una voladura medida no ${it} corrige` : `una voladura medida no corrige ${it}`;
  }
  const it = coarse ? 'it' : 'the error';
  if (most) return `one measured blast corrects most of ${it}`;
  if (after < before) return `one measured blast corrects part of ${it}`;
  return `one measured blast does not correct ${it}`;
}

/** The sentence about the arm that answers every design, or null where the benchmark carries no report of it. */
export function armSentence(em: ExternalMethods | undefined, diameter: Diameter, lang: Lang): string | null {
  const s = externalSummary(em, EXTERNAL_ARM, diameter);
  if (!em || !s || !s.n) return null;
  const es = lang === 'es';
  const label = ARM_BY_ID.get(EXTERNAL_ARM)?.label[lang] ?? EXTERNAL_ARM;
  const name = label.charAt(0).toLowerCase() + label.slice(1);
  const count = (n: number) => (n === s.n ? (es ? `las ${quarries(n, lang)}` : `all ${quarries(n, lang)}`) : quarries(n, lang));
  const lead = es
    ? `En ${quarries(em.sites.length, lang)} canteras fuera del corpus y sin ninguna voladura medida allí${diameter === 'withheld' ? ', con el diámetro desconocido' : ''},`
    : `At ${quarries(em.sites.length, lang)} quarries outside the corpus and with no blast measured there${diameter === 'withheld' ? ', with the hole diameter unknown' : ''},`;
  let body: string;
  if (s.coarse.length && s.minTimes !== null && s.maxTimes !== null) {
    const range = timesRange(s.minTimes, s.maxTimes, lang);
    const where = count(s.coarse.length);
    const between = range.includes(' ') ? 'de entre' : 'de';
    const share = s.minCoverage !== null && s.maxCoverage !== null ? held(s.minCoverage, s.maxCoverage, lang) : null;
    const of = s.coarse.length === s.n ? (es ? `en ${where}` : `at ${where}`) : es ? `en ${where} de ellas` : `at ${where}`;
    body = es
      ? `el ${name} dio ${of} tamaños ${between} ${range} veces los medidos${share ? `, y su intervalo contuvo ${share} de sus voladuras` : ''}`
      : `the ${name} was ${range} times too coarse ${of}${share ? `, and its interval held ${share} of their blasts` : ''}`;
  } else {
    const times = em.cases
      .find((c) => c.diameter === diameter)
      ?.arms.find((a) => a.arm === EXTERNAL_ARM)
      ?.sites.flatMap((x) => (x.mean_log_error !== null && x.mean_log_error < 0 ? [factorOf(x.mean_log_error).times] : []));
    const range = times?.length ? timesRange(Math.min(...times), Math.max(...times), lang) : null;
    const between = range?.includes(' ') ? 'entre ' : '';
    body = es
      ? `el ${name} no dio tamaños demasiado gruesos en ninguna${range ? `; en ${count(s.fine.length)} dio tamaños ${between}${range} veces menores que los medidos` : ''}`
      : `the ${name} was not too coarse at any of them${range ? `; it was ${range} times too fine at ${count(s.fine.length)}` : ''}`;
  }
  const after = oneBlast(em, diameter, s.coarse.length > 0, lang);
  return `${lead} ${body}${after ? `; ${after}` : ''}.`;
}

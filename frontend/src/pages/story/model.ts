/**
 * The guided story's data and words (ADR-0082 section 3): four steps on one real campaign, read from the committed
 * artifacts of the case and of the benchmark. Everything here is pure, so a test holds each number against its artifact
 * and a missing number is a missing number: a case with no measured blast has no story, nothing is invented.
 *
 *   measure     the measured mean size of each blast of the campaign
 *   predict     the Kuznetsov mean size against the measured one, blast by blast
 *   distribute  the size distribution of the representative blast, three curve shapes on one axis
 *   decide      the learned models under two protocols: a random split, and the whole site held out
 */

import type { SceneCalloutDef } from '@fasl-work/caos-app-shell';

import { ARM_BY_ID } from '../../lib/artifacts';
import type { BenchmarkArtifact, CaseArtifact, Lang, Text } from '../../lib/contract.types';
import { facts } from '../../lib/facts';
import { num, signed } from '../../lib/format';

export const STORY_STEPS = ['measure', 'predict', 'distribute', 'decide'] as const;
export type StepId = (typeof STORY_STEPS)[number];

/** The arm the predict step draws: the classical mean size, whose rock factor is recovered from the published predictions. */
export const STORY_ARM = 'kuznetsov';
/** The curve shapes the distribute step draws, in the order of their legend. */
export const CURVE_IDS = ['kuz-ram', 'swebrec', 'crush-zone'] as const;
export type CurveId = (typeof CURVE_IDS)[number];

export interface StoryBlast {
  id: string;
  site: string;
  measuredM: number;
  /** The Kuznetsov mean size; null where the arm abstains (its reason is the artifact's). */
  predictedM: number | null;
  reason: Text | null;
}

export interface StoryCurve {
  id: CurveId;
  sizesM: number[];
  /** Fraction passing, 0 to 1. */
  passing: number[];
  x50M: number;
  p20M: number;
  p80M: number;
}

export interface ArmRow {
  id: string;
  /** Variance explained about the identity line, median of the random 80/20 draws. */
  random: number | null;
  /** The same statistic with every blast of the site held out. */
  site: number | null;
  interval: [number, number] | null;
  /** One of the two methods this product proposes (drawn in its own colour), not a reproduced arm. */
  proposed: boolean;
}

/** The two methods this product proposes; the pooled rock factor is not a learned arm, so the last step adds it to the learned ones. */
export const PROPOSED_ARMS = ['pooled-rock-factor', 'site-centred-residual', 'shrunk-anchor', 'shrunk-anchor-transfer', 'scale-free-anchor', 'shrunk-anchor-imputed'] as const;
export const isProposed = (id: string): boolean => (PROPOSED_ARMS as readonly string[]).includes(id);

export interface StoryData {
  caseId: string;
  title: Text;
  site: string;
  blasts: StoryBlast[];
  nullMeanM: number | null;
  curves: StoryCurve[];
  repBlastId: string;
  repMeasuredM: number | null;
  score: { r2: number | null; rmseM: number | null; nScored: number } | null;
  arms: ArmRow[];
  /** The verdict label each proposed method carries on its declared criterion, from the artifact, in both languages. */
  proposedVerdicts: Record<string, Text>;
  verdict: { bestLearned: string; bestSite: number; bestInterval: [number, number] | null; nullSite: number; margin: number; generalises: boolean; nullCorrelation: number | null; cappedSite: number | null; cappedArm: string };
}

const t = (lang: Lang, en: string, es: string) => (lang === 'es' ? es : en);
const bi = (en: string, es: string): Text => ({ en, es });
const cm = (m: number) => m * 100;

/** The story of a case, or null when the case has fewer than two measured blasts or the arm scores none of them. */
export function buildStory(a: CaseArtifact, b: BenchmarkArtifact): StoryData | null {
  const prediction = a.predictions[STORY_ARM] ?? {};
  const blasts: StoryBlast[] = a.blasts
    .filter((row) => typeof row.x50_measured_m === 'number')
    .map((row) => {
      const cell = prediction[row.blast_id];
      return {
        id: row.blast_id,
        site: row.site ?? a.case.site ?? '',
        measuredM: row.x50_measured_m as number,
        predictedM: cell && !cell.abstained && typeof cell.x50_m === 'number' ? cell.x50_m : null,
        reason: cell?.abstained && cell.reason ? cell.reason : null,
      };
    });
  if (blasts.length < 2 || blasts.every((blast) => blast.predictedM === null)) return null;
  const curves: StoryCurve[] = CURVE_IDS.flatMap((id) => {
    const source = a.distributions?.[id];
    return source ? [{ id, sizesM: source.sizes_m, passing: source.passing, x50M: source.x50_m, p20M: source.p20_m, p80M: source.p80_m }] : [];
  });
  const score = a.scores[STORY_ARM];
  const rep = a.representative_blast_id;
  const f = facts(b);
  const ids = [...f.learned, ...PROPOSED_ARMS.filter((id) => !f.learned.includes(id) && f.grouped(id))];
  const arms: ArmRow[] = ids.map((id) => ({
    id,
    random: f.random(id)?.r2_identity ?? null,
    site: f.site(id),
    interval: f.interval(id),
    proposed: isProposed(id),
  }));
  const v = b.verdict;
  const proposedVerdicts: Record<string, Text> = {};
  for (const id of PROPOSED_ARMS) {
    const verdict = v.proposed_methods?.[id];
    if (verdict && 'verdict_label' in verdict) proposedVerdicts[id] = verdict.verdict_label;
  }
  return {
    caseId: a.case.id,
    title: a.case.title,
    site: blasts[0].site,
    blasts,
    nullMeanM: typeof a.null_mean_m === 'number' ? a.null_mean_m : null,
    curves,
    repBlastId: rep ?? blasts[0].id,
    repMeasuredM: blasts.find((blast) => blast.id === (rep ?? blasts[0].id))?.measuredM ?? null,
    score: score ? { r2: score.r2_identity ?? null, rmseM: score.rmse_m ?? null, nScored: score.n_scored ?? 0 } : null,
    arms,
    proposedVerdicts,
    verdict: {
      bestLearned: v.best_learned_arm,
      bestSite: v.best_learned_r2_identity,
      bestInterval: v.best_learned_interval_95 ?? null,
      nullSite: v.null_r2_identity,
      margin: v.margin_over_null,
      generalises: v.generalises_across_sites,
      nullCorrelation: v.null_pearson_r,
      cappedSite: f.site('kuznetsov-capped'),
      cappedArm: 'kuznetsov-capped',
    },
  };
}

/* ------------------------------------------------------------------------------------------- */
/* The cursor and the selection                                                                  */
/* ------------------------------------------------------------------------------------------- */

/** How many positions the step's scrub control has: the blasts, the sieve sizes of the curves, the learned models. */
export function cursorCount(step: StepId, data: StoryData): number {
  if (step === 'distribute') return data.curves[0]?.sizesM.length ?? 0;
  if (step === 'decide') return data.arms.length;
  return data.blasts.length;
}

/** The positions the step opens on: the representative blast, the sieve size of the median of the selected curve, the best learned model. */
export function defaultCursor(step: StepId, data: StoryData): number {
  if (step === 'distribute') {
    const curve = data.curves.find((c) => c.id === 'swebrec') ?? data.curves[0];
    return curve ? nearestIndex(curve.sizesM, curve.x50M) : 0;
  }
  if (step === 'decide') return Math.max(0, orderedArms(data).findIndex((arm) => arm.id === data.verdict.bestLearned));
  return Math.max(0, data.blasts.findIndex((blast) => blast.id === data.repBlastId));
}

/** The scrub position for a value the store holds, which may come from another step's range or be out of it. */
export function resolveCursor(step: StepId, data: StoryData, raw: number | null): number {
  const n = cursorCount(step, data);
  if (raw === null || !Number.isFinite(raw)) return defaultCursor(step, data);
  return Math.max(0, Math.min(n - 1, Math.round(raw)));
}

export function nearestIndex(values: readonly number[], target: number): number {
  let best = 0;
  for (let i = 1; i < values.length; i += 1) if (Math.abs(values[i] - target) < Math.abs(values[best] - target)) best = i;
  return best;
}

/** The learned models and the two proposed methods in the order of their drawing: by the score held out by site, highest first. */
export function orderedArms(data: StoryData): ArmRow[] {
  return [...data.arms].sort((x, y) => (y.site ?? -Infinity) - (x.site ?? -Infinity) || x.id.localeCompare(y.id));
}

/** The ids of the objects a step links between its scene and its panel. */
export function linkedIds(step: StepId, data: StoryData): string[] {
  if (step === 'distribute') return data.curves.map((c) => c.id);
  if (step === 'decide') return orderedArms(data).map((arm) => arm.id);
  return data.blasts.map((blast) => blast.id);
}

export function defaultSelection(step: StepId, data: StoryData): string {
  if (step === 'distribute') return (data.curves.find((c) => c.id === 'swebrec') ?? data.curves[0]).id;
  if (step === 'decide') return data.verdict.bestLearned;
  return data.blasts[defaultCursor(step, data)]?.id ?? data.blasts[0].id;
}

/** The selection a step shows: the stored id when this step has it, else the step's own default. */
export function resolveSelection(step: StepId, data: StoryData, stored: string | null): string {
  return stored !== null && linkedIds(step, data).includes(stored) ? stored : defaultSelection(step, data);
}

/* ------------------------------------------------------------------------------------------- */
/* The words                                                                                      */
/* ------------------------------------------------------------------------------------------- */

export const armLabel = (id: string, lang: Lang): string => ARM_BY_ID.get(id)?.label[lang] ?? id;

const CURVE_SHORT: Record<CurveId, Text> = {
  'kuz-ram': bi('Kuz-Ram', 'Kuz-Ram'),
  swebrec: bi('Swebrec', 'Swebrec'),
  'crush-zone': bi('Crush zone', 'Zona triturada'),
};
export const curveShort = (id: string, lang: Lang): string => CURVE_SHORT[id as CurveId]?.[lang] ?? id;

const SUMMARY: Record<StepId, Text> = {
  measure: bi('Each dot is one blast of the campaign, its mean fragment size read from the sieved muckpile.', 'Cada punto es una voladura de la campaña, con su tamaño medio de fragmento leído del material tamizado.'),
  predict: bi('The Kuznetsov equation predicts each blast from its own design; the line marks a perfect prediction.', 'La ecuación de Kuznetsov predice cada voladura desde su propio diseño; la recta marca una predicción perfecta.'),
  distribute: bi('One blast, three published curve shapes on the same sieve axis: they agree in the middle and part in the tails.', 'Una voladura, tres formas de curva publicadas sobre el mismo eje de tamices: coinciden al centro y difieren en las colas.'),
  decide: bi('The same models scored twice: on a random split of blasts, and with the whole site held out.', 'Los mismos modelos puntuados dos veces: con una partición al azar de voladuras, y con el sitio completo retenido.'),
};
export const summary = (step: StepId, lang: Lang): string => SUMMARY[step][lang];

export const VERB: Record<StepId, Text> = {
  measure: bi('Measure', 'Medir'),
  predict: bi('Predict', 'Predecir'),
  distribute: bi('Size the muckpile', 'Dimensionar la pila'),
  decide: bi('Decide', 'Decidir'),
};

export const sizeCm = (m: number | null, lang: Lang, decimals = 0): string => (m === null ? t(lang, 'not available', 'no disponible') : num(cm(m), decimals, lang));
export const score = (value: number | null, lang: Lang, decimals = 2): string => (value === null ? t(lang, 'not available', 'no disponible') : num(value, decimals, lang));

/** The step's headline: a finding with its number, at most twelve words, for the selected object. */
export function headline(step: StepId, data: StoryData, selected: string, lang: Lang): string {
  if (step === 'measure') {
    const sizes = data.blasts.map((b) => b.measuredM);
    return t(
      lang,
      `${data.blasts.length} blasts at ${data.site} measured between ${sizeCm(Math.min(...sizes), lang)} and ${sizeCm(Math.max(...sizes), lang)} cm`,
      `${data.blasts.length} voladuras en ${data.site} medidas entre ${sizeCm(Math.min(...sizes), lang)} y ${sizeCm(Math.max(...sizes), lang)} cm`,
    );
  }
  if (step === 'predict') {
    const r2 = data.score?.r2 ?? null;
    return t(
      lang,
      `Kuznetsov explains ${score(r2, lang)} of the size variance on ${data.score?.nScored ?? 0} blasts`,
      `Kuznetsov explica ${score(r2, lang)} de la varianza del tamaño en ${data.score?.nScored ?? 0} voladuras`,
    );
  }
  if (step === 'distribute') {
    const curve = data.curves.find((c) => c.id === selected) ?? data.curves[0];
    return t(
      lang,
      `${curveShort(curve.id, 'en')}: half passes ${sizeCm(curve.x50M, lang)} cm, 80 percent passes ${sizeCm(curve.p80M, lang)} cm`,
      `${curveShort(curve.id, 'es')}: mitad bajo ${sizeCm(curve.x50M, lang)} cm, 80 % bajo ${sizeCm(curve.p80M, lang)} cm`,
    );
  }
  return t(
    lang,
    `Held out by site, the best learned model explains ${score(data.verdict.bestSite, lang)}`,
    `Con el sitio retenido, el mejor modelo aprendido explica ${score(data.verdict.bestSite, lang)}`,
  );
}

/** A callout with the id of the scene object it points at: the layout of the scene turns the subject into a point. */
export interface StoryCallout extends Omit<SceneCalloutDef, 'anchor'> {
  subject: string;
}

const unit = (en: string, es: string): Text => bi(en, es);
const R2 = unit('variance explained', 'varianza explicada');
const CM = unit('cm', 'cm');

/** The three callouts of a step, with their values computed from the artifacts at the selection and the cursor. */
export function callouts(step: StepId, data: StoryData, selected: string, cursor: number, lang: Lang): StoryCallout[] {
  const caseSource = bi(`Case artifact ${data.caseId}, sieved muckpile`, `Artefacto del caso ${data.caseId}, material tamizado`);
  if (step === 'measure') {
    const at = data.blasts[resolveCursor(step, data, cursor)];
    const mean = data.blasts.reduce((sum, blast) => sum + blast.measuredM, 0) / data.blasts.length;
    return [
      { id: 'at', eyebrow: bi(`BLAST ${at.id}`, `VOLADURA ${at.id}`), value: sizeCm(at.measuredM, lang, 1), unit: CM, state: 'selected', source: caseSource, subject: at.id },
      { id: 'mean', eyebrow: bi(`MEAN OF ${data.blasts.length} BLASTS`, `MEDIA DE ${data.blasts.length} VOLADURAS`), value: sizeCm(mean, lang, 1), unit: CM, state: 'normal', source: bi(`Mean of the measured sizes of ${data.caseId}`, `Media de los tamaños medidos de ${data.caseId}`), subject: 'mean' },
      data.nullMeanM === null
        ? { id: 'null', eyebrow: bi('NULL MODEL', 'MODELO NULO'), value: t(lang, 'not available', 'no disponible'), unit: CM, state: 'inactive', source: bi('The training mean is absent from the artifact', 'La media de entrenamiento falta en el artefacto'), subject: 'null' }
        : { id: 'null', eyebrow: bi('NULL MODEL', 'MODELO NULO'), value: sizeCm(data.nullMeanM, lang, 1), unit: CM, state: 'warning', source: bi('Training mean of the other sites, the prediction of the null model', 'Media de entrenamiento de los otros sitios, la predicción del modelo nulo'), subject: 'null' },
    ];
  }
  if (step === 'predict') {
    const at = data.blasts[resolveCursor(step, data, cursor)];
    const error = at.predictedM === null ? null : cm(at.predictedM - at.measuredM);
    const worst = data.blasts.filter((b) => b.predictedM !== null).reduce((x, y) => (Math.abs((y.predictedM as number) - y.measuredM) > Math.abs((x.predictedM as number) - x.measuredM) ? y : x));
    const engine = bi('Engine blastfrag, Kuznetsov mean size', 'Motor blastfrag, tamaño medio de Kuznetsov');
    return [
      { id: 'predicted', eyebrow: bi(`PREDICTED, ${at.id}`, `PREDICHO, ${at.id}`), value: sizeCm(at.predictedM, lang, 1), unit: CM, state: at.predictedM === null ? 'inactive' : 'selected', source: engine, subject: `${at.id}:point` },
      { id: 'error', eyebrow: bi(`ERROR, ${at.id}`, `ERROR, ${at.id}`), value: error === null ? t(lang, 'not available', 'no disponible') : signed(error, 1, lang), unit: CM, state: error === null ? 'inactive' : Math.abs(error) > 5 ? 'warning' : 'normal', source: bi('Predicted minus measured, same blast', 'Predicho menos medido, la misma voladura'), subject: `${at.id}:foot`, trend: error === null ? 'flat' : error > 0 ? 'up' : 'down' },
      { id: 'worst', eyebrow: bi('LARGEST MISS', 'MAYOR DESVÍO'), value: sizeCm(Math.abs((worst.predictedM as number) - worst.measuredM), lang, 1), unit: CM, state: 'warning', source: bi(`Blast ${worst.id}, absolute error`, `Voladura ${worst.id}, error absoluto`), subject: `${worst.id}:point` },
    ];
  }
  if (step === 'distribute') {
    const curve = data.curves.find((c) => c.id === selected) ?? data.curves[0];
    const index = resolveCursor(step, data, cursor);
    const engine = bi(`Engine blastfrag, ${curveShort(curve.id, 'en')} curve of blast ${data.repBlastId}`, `Motor blastfrag, curva ${curveShort(curve.id, 'es')} de la voladura ${data.repBlastId}`);
    const measuredNote = data.repMeasuredM === null ? null : data.repMeasuredM;
    return [
      { id: 'x50', eyebrow: bi('MEDIAN SIZE', 'TAMAÑO MEDIANO'), value: sizeCm(curve.x50M, lang, 1), unit: CM, state: 'selected', source: engine, subject: `${curve.id}:x50` },
      { id: 'p80', eyebrow: bi('P80, 80 PERCENT PASS', 'P80, PASA EL 80 %'), value: sizeCm(curve.p80M, lang, 1), unit: CM, state: 'normal', source: engine, subject: `${curve.id}:p80` },
      measuredNote === null
        ? { id: 'cursor', eyebrow: bi('PASSING AT CURSOR', 'PASA EN EL CURSOR'), value: num(curve.passing[index] * 100, 0, lang), unit: bi('percent', 'por ciento'), state: 'inactive', source: engine, subject: `${curve.id}:cursor` }
        : { id: 'measured', eyebrow: bi('MEASURED MEDIAN', 'MEDIANA MEDIDA'), value: sizeCm(measuredNote, lang, 1), unit: CM, state: 'warning', source: caseSource, subject: 'measured' },
    ];
  }
  const rows = orderedArms(data);
  const at = rows.find((r) => r.id === resolveSelection(step, data, selected)) ?? rows[0];
  const benchmarkSource = bi('benchmark.json, 100 draws per protocol', 'benchmark.json, 100 repeticiones por protocolo');
  return [
    { id: 'site', eyebrow: bi('HELD OUT BY SITE', 'SITIO RETENIDO'), value: score(at.site, lang), unit: R2, state: (at.site ?? -1) > 0 ? 'normal' : 'alarm', source: benchmarkSource, subject: `${at.id}:site` },
    { id: 'random', eyebrow: bi('RANDOM SPLIT', 'PARTICIÓN AL AZAR'), value: score(at.random, lang), unit: R2, state: 'selected', source: benchmarkSource, subject: `${at.id}:random` },
    { id: 'null', eyebrow: bi('NULL MODEL', 'MODELO NULO'), value: score(data.verdict.nullSite, lang), unit: R2, state: 'inactive', source: bi('benchmark.json, the training mean as the prediction', 'benchmark.json, la media de entrenamiento como predicción'), subject: 'null' },
  ];
}

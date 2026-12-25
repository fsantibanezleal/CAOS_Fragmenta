/**
 * The words of the mine that measures the whole size curve of its blasts, in both languages: what the declared test found for the
 * number of curves measured, and what the pages say of it (docs/design/features/size-curve/). Every outcome and every figure is
 * read from the benchmark's `size_curve`; none is written here. The scores are of the logarithm of the size, so an error is told
 * as the factor by which a size is missed.
 */

import type { CurveClaim, CurveReport, CurveTest, Lang } from './contract.types';
import { num } from './format';
import type { CurveDrawing, CurveLack, CurveRowFault } from '../engine/sizeCurve';
import { type Bi, INPUT, listed } from './mineText';

export const curveClaim = (test: CurveTest, id: CurveClaim['id']): CurveClaim => test.claims.find((c) => c.id === id) as CurveClaim;

/** The factor an error of the logarithm of a size stands for: 0.33 is 1.39 times too large or too small. */
export const factorOf = (error: number, lang: Lang): string => num(Math.exp(error), 2, lang);
export const score = (v: number, lang: Lang): string => num(v, 3, lang);
/** A difference of two scores: three decimals, and more where three would hide on which side of zero it lies. */
export function gap(v: number, lang: Lang): string {
  const size = Math.abs(v);
  return num(v, size === 0 || size >= 0.0005 ? 3 : size >= 0.00005 ? 4 : 5, lang);
}
/** An interval of such a difference. */
export const gaps = (v: readonly number[], lang: Lang): string => `${gap(v[0], lang)} ${lang === 'es' ? 'a' : 'to'} ${gap(v[1], lang)}`;
export const held = (coverage: number, lang: Lang): string => num(coverage * 100, 0, lang);

/** What each claim says, in the order the pages list them. */
export const CURVE_CLAIMS: { id: CurveClaim['id']; title: Bi }[] = [
  { id: 'predictive', title: { en: 'the size at every percent, with its uncertainty', es: 'el tamaño en cada porcentaje, con su incertidumbre' } },
  { id: 'coarse-end', title: { en: 'the same at 80 and 90 percent alone', es: 'lo mismo solo en 80 y 90 por ciento' } },
  { id: 'size', title: { en: 'the size itself, without its uncertainty', es: 'el tamaño mismo, sin su incertidumbre' } },
];

const COMPARED_CURVES: Record<string, Bi> = {
  'size-curve': { en: 'this method', es: 'este método' },
  'mean-of-measured-curves': { en: 'the mean of the measured curves', es: 'la media de las curvas medidas' },
  'back-solved-rock-factor-cunningham': { en: 'a rock factor solved backwards, with Cunningham’s uniformity index', es: 'un factor de roca despejado, con el índice de uniformidad de Cunningham' },
  'back-solved-rock-factor-measured-index': { en: 'the same rock factor with the uniformity measured on the curves', es: 'el mismo factor de roca con la uniformidad medida en las curvas' },
  'mean-rock-factor': { en: 'the same rock factor with the mean shape of the measured curves', es: 'el mismo factor de roca con la forma media de las curvas medidas' },
  'random-forest': { en: 'random forest', es: 'bosque aleatorio' },
  'random-forest-third': { en: 'random forest, a third of the inputs per split', es: 'bosque aleatorio, un tercio de las entradas por división' },
  'gradient-boosting': { en: 'gradient boosting', es: 'gradient boosting' },
};
export const curveCompared = (id: string, lang: Lang): string => COMPARED_CURVES[id]?.[lang] ?? id;

export const CLAIM_OUTCOME: Record<CurveClaim['outcome'], Bi> = {
  supported: { en: 'supported', es: 'sostenida' },
  partial: { en: 'partly supported', es: 'sostenida en parte' },
  'not supported': { en: 'not supported', es: 'no sostenida' },
};

/** The outcome of a claim in one phrase, with both resamplings where they differ. */
export function curveOutcomeText(c: CurveClaim, lang: Lang): string {
  const [mine, paper] = [CLAIM_OUTCOME[c.outcome][lang], CLAIM_OUTCOME[c.outcome_by_paper][lang]];
  if (mine === paper) return lang === 'es' ? `${mine}, se remuestreen minas o artículos` : `${mine}, whether mines or papers are resampled`;
  return lang === 'es' ? `${mine} al remuestrear minas, ${paper} al remuestrear artículos` : `${mine} with mines resampled, ${paper} with papers resampled`;
}

const countries = (test: CurveTest) => Object.keys(test.declared.test.countries).length;

/** What the declared test says of an answer that rests on `n` measured curves. It asked about one to three, and nothing else. */
export function curveTestSentence(report: CurveReport, n: number, lang: Lang): string {
  const { test } = report;
  const es = lang === 'es';
  if (n === 0)
    return es
      ? 'La prueba declarada de esta curva preguntó por una a tres curvas medidas. Sin ninguna, la respuesta se apoya solo en las otras minas y nada la ha puesto a prueba.'
      : 'The declared test of this curve asked about one to three measured curves. With none, the answer rests on the other mines alone and nothing has tested it.';
  if (n > 3)
    return es
      ? 'La prueba declarada de esta curva preguntó por una a tres curvas medidas. Con más de tres, nada la ha puesto a prueba.'
      : 'The declared test of this curve asked about one to three measured curves. Beyond three nothing has tested it.';
  const { sites } = test.declared.test;
  const whole = curveClaim(test, 'predictive');
  const size = curveClaim(test, 'size');
  const rival = test.after_the_test.fourth_practice.comparisons.find((c) => c.id === 'whole');
  const inside = held(whole.coverage as number, lang);
  const first =
    whole.outcome === 'supported'
      ? es
        ? `En ${sites} minas de ${countries(test)} países que el método no había visto, esta curva con su intervalo quedó algo más cerca que tres prácticas usuales tras una a tres curvas medidas; el intervalo contuvo el ${inside} por ciento de los tamaños, no el 90.`
        : `On ${sites} mines of ${countries(test)} countries the method had not seen, this curve with its interval came somewhat closer than three usual practices after one to three measured curves; the interval held ${inside} percent of the sizes, not 90.`
      : es
        ? `La prueba declarada en ${sites} minas no sostuvo que esta curva con su intervalo sea mejor que las prácticas usuales; el intervalo contuvo el ${inside} por ciento de los tamaños.`
        : `The declared test on ${sites} mines did not support that this curve with its interval is better than the usual practices; the interval held ${inside} percent of the sizes.`;
  const papers =
    whole.outcome === 'supported' && whole.outcome_by_paper !== 'supported'
      ? es
        ? ' La ventaja es estrecha: no se sostiene si se remuestrean los artículos en vez de las minas.'
        : ' The gain is narrow: it is not supported when papers are resampled instead of mines.'
      : '';
  const second = size.outcome === 'supported' ? '' : es ? ' Que el tamaño mismo quede más cerca solo se sostuvo en parte, y no al remuestrear artículos.' : ' That the size itself is closer was supported only in part, and not with papers resampled.';
  const sieved = test.after_the_test.fourth_practice.at_sieved_quarries;
  const ahead = sieved.error['mean-rock-factor'] < sieved.error['size-curve'];
  const third =
    rival && rival.interval[1] >= 0
      ? es
        ? ` Puntuada después, una cuarta práctica queda a la par en esas minas${ahead ? `, y sus tamaños quedaron más cerca en ${sieved.sites} canteras que tamizaron sus finos` : ''}: el factor de roca despejado de sus voladuras con la forma media de sus curvas.`
        : ` Scored afterwards, a fourth practice is level with it at those mines${ahead ? `, and its sizes came closer at ${sieved.sites} quarries that sieved their fines` : ''}: the rock factor solved from your blasts with the mean shape of their curves.`
      : '';
  return `${first}${papers}${second}${third}`;
}

/* ------------------------------------------------------------------------------------------- */
/* What stops an answer, and what was filled                                                      */
/* ------------------------------------------------------------------------------------------- */

const LACK: Record<CurveLack, Bi> = {
  powder_factor_kg_m3: { en: 'the powder factor of the plan, in the rail under Plan', es: 'el factor de carga del plan, en el panel, en Plan' },
  length: { en: 'one length of the pattern at least, under Mine or under Plan', es: 'al menos una longitud de la malla, en Mina o en Plan' },
  percents: { en: 'the two percents of your curves, one under half the pile and one over it, under Blasts', es: 'los dos porcentajes de sus curvas, uno bajo la mitad de la pila y otro sobre ella, en Medidas' },
};
/** Why there is no answer yet, in one sentence. */
export const curveLacks = (lacks: readonly CurveLack[], lang: Lang): string => `${lang === 'es' ? 'Falta' : 'Still missing:'}${lang === 'es' ? ': ' : ' '}${lacks.map((k) => LACK[k][lang]).join('; ')}.`;

const FAULT: Record<CurveRowFault, { one: Bi; many: Bi }> = {
  powder_factor_kg_m3: { one: { en: 'it lacks its powder factor', es: 'le falta su factor de carga' }, many: { en: 'they lack their powder factor', es: 'les falta su factor de carga' } },
  sizes: { one: { en: 'it needs two sizes at least', es: 'necesita al menos dos tamaños' }, many: { en: 'they need two sizes at least', es: 'necesitan al menos dos tamaños' } },
  order: {
    one: { en: 'its sizes must grow with the percent and enclose half the pile', es: 'sus tamaños deben crecer con el porcentaje y encerrar la mitad de la pila' },
    many: { en: 'their sizes must grow with the percent and enclose half the pile', es: 'sus tamaños deben crecer con el porcentaje y encerrar la mitad de la pila' },
  },
};
/** The typed blasts that are not used, those with the same fault in one sentence. */
export function curveLeftOut(rows: readonly { row: number; fault: CurveRowFault }[], lang: Lang): { rows: number[]; text: string }[] {
  const faults = [...new Set(rows.map((r) => r.fault))];
  return faults.map((fault) => {
    const of = rows.filter((r) => r.fault === fault).map((r) => r.row);
    const which = listed(of.map(String), lang);
    if (of.length === 1) return { rows: of, text: lang === 'es' ? `La voladura ${which} no se usa: ${FAULT[fault].one.es}.` : `Blast ${which} is not used: ${FAULT[fault].one.en}.` };
    return { rows: of, text: lang === 'es' ? `Las voladuras ${which} no se usan: ${FAULT[fault].many.es}.` : `Blasts ${which} are not used: ${FAULT[fault].many.en}.` };
  });
}

/** The lengths nobody typed, and where their values come from. */
export function filledText(keys: readonly ('burden_m' | 'spacing_m' | 'bench_height_m')[], lang: Lang): string {
  const names = listed(keys.map((k) => INPUT[k].label[lang]), lang);
  return lang === 'es'
    ? `No está escrito para todas las voladuras: ${names}. Lo completan las longitudes que sí escribió y las proporciones usuales de las otras minas, y no cuenta como medido.`
    : `Not typed for every blast: ${names}. The lengths you did type and the usual proportions of the other mines fill it, and it does not count as measured.`;
}

/** One step of the drawing: the size and the percent of the pile under it, with the two ends of the interval; a dash where the answer ends. */
export function curveReadout(d: Pick<CurveDrawing, 'sizesM' | 'own' | 'low' | 'high'>, i: number, lang: Lang): string {
  const at = (v: number | null) => (v === null ? '-' : `${num(v * 100, 1, lang)} %`);
  const size = `${num(d.sizesM[i] * 100, 1, lang)} cm`;
  return lang === 'es'
    ? `${size}: ${at(d.own[i])} de la pila debajo (en los extremos, ${at(d.high[i])} y ${at(d.low[i])})`
    : `${size}: ${at(d.own[i])} of the pile under it (at the two ends, ${at(d.high[i])} and ${at(d.low[i])})`;
}

/* ------------------------------------------------------------------------------------------- */
/* What the pages say of the test                                                                 */
/* ------------------------------------------------------------------------------------------- */

/** How much lower the score of the main claim is than that of a practice, as a percent of the practice's. */
const lowerBy = (test: CurveTest, method: string, lang: Lang): string => {
  const c = curveClaim(test, 'predictive').comparisons.find((x) => x.method === method);
  return c ? num((-c.difference / test.crps[method].curve) * 100, 0, lang) : '';
};

/** What the test supports and what it does not, in one paragraph: the statement the Introduction and the pages share. */
export function curveStatement(report: CurveReport, lang: Lang): string {
  const { test } = report;
  const es = lang === 'es';
  const { sites, blasts } = test.declared.test;
  const [whole, coarse, size] = (['predictive', 'coarse-end', 'size'] as const).map((id) => curveClaim(test, id));
  const mean = whole.comparisons.find((c) => c.method === 'mean-of-measured-curves');
  const rival = test.after_the_test.fourth_practice.comparisons.find((c) => c.id === 'whole');
  const gain =
    whole.outcome === 'supported' && mean
      ? es
        ? `: su puntaje de error, donde menos es mejor, queda un ${lowerBy(test, mean.method, lang)} por ciento por debajo del de la media de las curvas medidas, y es menor en ${mean.lower_at} de las ${mean.sites} minas`
        : `: its error score, where less is better, is ${lowerBy(test, mean.method, lang)} percent below that of the mean of the measured curves, and lower at ${mean.lower_at} of the ${mean.sites} mines`
      : '';
  const level = rival && rival.interval[0] < 0 && rival.interval[1] >= 0;
  const sieved = test.after_the_test.fourth_practice.at_sieved_quarries;
  const ahead = sieved.error['mean-rock-factor'] < sieved.error['size-curve'];
  return (
    es
      ? [
          `En una prueba declarada antes de puntuarla, sobre ${blasts} voladuras de ${sites} minas de ${countries(test)} países que el método no había visto, el tamaño que predice en cada porcentaje con su incertidumbre, tras una a tres curvas medidas y frente a tres prácticas usuales, quedó ${curveOutcomeText(whole, lang)}${gain}.`,
          `Lo mismo solo en 80 y 90 por ciento quedó ${curveOutcomeText(coarse, lang)}.`,
          `El tamaño mismo, sin su incertidumbre, quedó ${curveOutcomeText(size, lang)}.`,
          `Sus intervalos de 90 por ciento contuvieron el ${held(whole.coverage as number, lang)} por ciento de los tamaños.`,
          level ? `Una cuarta práctica, puntuada como distribución solo después de la prueba, queda a la par en esas minas${ahead ? `, y sus tamaños quedaron más cerca en ${sieved.sites} canteras que tamizaron sus finos` : ''}: el factor de roca despejado de las voladuras medidas con la forma media de sus curvas.` : '',
        ]
      : [
          `In a test declared before it was scored, on ${blasts} blasts of ${sites} mines of ${countries(test)} countries the method had not seen, the size it predicts at every percent with its uncertainty, after one to three measured curves and against three usual practices, was ${curveOutcomeText(whole, lang)}${gain}.`,
          `The same at 80 and 90 percent alone was ${curveOutcomeText(coarse, lang)}.`,
          `The size itself, without its uncertainty, was ${curveOutcomeText(size, lang)}.`,
          `Its 90 percent intervals held ${held(whole.coverage as number, lang)} percent of the sizes.`,
          level ? `A fourth practice, scored as a distribution only after the test, is level with it at those mines${ahead ? `, and its sizes came closer at ${sieved.sites} quarries that sieved their fines` : ''}: the rock factor solved from the measured blasts with the mean shape of their curves.` : '',
        ]
  )
    .filter(Boolean)
    .join(' ');
}

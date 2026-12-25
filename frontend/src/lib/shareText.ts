/**
 * The words of the mine that measures only the percent of its pile under one size, in both languages: what the declared test
 * found for the number of blasts measured, and what the pages say of it (docs/design/features/share-passing/). Every outcome
 * and every figure is read from the benchmark's `share_passing`; none is written here. The benchmark holds shares, 0 to 1;
 * a reader sees percent, and differences of a percent in points.
 */

import type { Lang, ShareQuestion, ShareReport, ShareTest } from './contract.types';
import { num } from './format';
import { type Bi, COMPARED, countryName, OUTCOME } from './mineText';

export const shareQuestion = (test: ShareTest, id: ShareQuestion['id']): ShareQuestion => test.questions.find((q) => q.id === id) as ShareQuestion;

/** A share or a difference of shares as the pages print it. */
export const points = (share: number, lang: Lang, digits = 1): string => num(share * 100, digits, lang);

/** What the crosshair reads at one percent of the chart: with a decimal, because the chart steps by less than one percent and two steps must not read the same. */
export const chanceReadout = (share: number, chance: number, lang: Lang): string =>
  lang === 'es'
    ? `${points(share, lang)} % o más de la pila bajo el tamaño: ${num(chance * 100, 0, lang)} % de probabilidad`
    : `${points(share, lang)} % or more of the pile under the size: ${num(chance * 100, 0, lang)} % chance`;

/** What each question asked, in the order the pages list them. */
export const SHARE_QUESTIONS: { id: ShareQuestion['id']; title: Bi }[] = [
  { id: 'share', title: { en: 'the percent under the size, after one to three measured blasts', es: 'el porcentaje bajo el tamaño, tras una a tres voladuras medidas' } },
  { id: 'predictive', title: { en: 'the uncertainty as it was tested', es: 'la incertidumbre tal como se probó' } },
];

const SHARE_COMPARED: Record<string, Bi> = {
  'mine-hypotheses': { en: 'this method', es: 'este método' },
  'mean-of-measured': { en: 'the mean of the measured percents', es: 'la media de los porcentajes medidos' },
  'back-solved-rock-factor': { en: 'a rock factor solved backwards from them, on the same line', es: 'un factor de roca despejado de ellos, sobre la misma recta' },
  'back-solved-rock-factor-cunningham': { en: 'the same rock factor with Cunningham’s uniformity index', es: 'el mismo factor de roca con el índice de uniformidad de Cunningham' },
};
export const shareCompared = (id: string, lang: Lang): string => (SHARE_COMPARED[id] ?? COMPARED[id])?.[lang] ?? id;

const comparison = (q: ShareQuestion, method: string) => q.comparisons.find((c) => c.method === method) as ShareQuestion['comparisons'][number];
/** The error of another method over the same blasts: this method's less the difference the test reports. */
const errorOf = (test: ShareTest, method: string): number => test.error - comparison(shareQuestion(test, 'share'), method).difference;

/** The country most of the mines of the test are in, and how many. */
function mostly(test: ShareTest, lang: Lang): { n: number; country: string } {
  const [name, n] = Object.entries(test.declared.test.countries).sort((a, b) => b[1] - a[1])[0];
  return { n, country: countryName(name, lang) };
}
const afterwards = (test: ShareTest) => test.after_the_test.where.find((w) => w.id === 'test');

/** What the declared test says of an answer that rests on `n` measured blasts. It asked about one to three, and nothing else. */
export function shareTestSentence(report: ShareReport, n: number, lang: Lang): string {
  const { test } = report;
  const es = lang === 'es';
  if (n === 0)
    return es
      ? 'La prueba declarada de este porcentaje preguntó por una a tres voladuras medidas. Sin ninguna, la respuesta se apoya solo en las otras minas y nada la ha puesto a prueba.'
      : 'The declared test of this percent asked about one to three measured blasts. With none, the answer rests on the other mines alone and nothing has tested it.';
  if (n > 3)
    return es
      ? 'La prueba declarada de este porcentaje preguntó por una a tres voladuras medidas. Con más de tres, nada lo ha puesto a prueba.'
      : 'The declared test of this percent asked about one to three measured blasts. Beyond three nothing has tested it.';
  const { sites } = test.declared.test;
  const { n: there, country } = mostly(test, lang);
  const p = (v: number) => points(v, lang);
  const share = shareQuestion(test, 'share');
  const spread = shareQuestion(test, 'predictive');
  const held = p(spread.coverage as number);
  const wide = afterwards(test);
  const first =
    share.outcome === 'supported'
      ? es
        ? `En ${sites} minas que el método no había visto, ${there} de ellas en ${country}, la prueba declarada sostiene este porcentaje tras una a tres voladuras medidas: yerra en ${p(test.error)} puntos en promedio, frente a ${p(errorOf(test, 'mean-of-measured'))} de la media de los porcentajes medidos.`
        : `On ${sites} mines the method had not seen, ${there} of them in ${country}, the declared test supports this percent after one to three measured blasts: it misses by ${p(test.error)} points on average, against ${p(errorOf(test, 'mean-of-measured'))} for the mean of the measured percents.`
      : es
        ? `La prueba declarada en ${sites} minas no sostuvo que este porcentaje sea mejor que las prácticas usuales.`
        : `The declared test on ${sites} mines did not support that this percent is better than the usual practices.`;
  const second =
    spread.outcome === 'supported'
      ? es
        ? `También sostuvo su intervalo, que contuvo el ${held} por ciento de las voladuras.`
        : `It also supported its interval, which held ${held} percent of the blasts.`
      : es
        ? `Refutó el intervalo de entonces, que contuvo el ${held} por ciento de las voladuras.`
        : `It refuted the interval of that day, which held ${held} percent of the blasts.`;
  const third =
    wide && spread.outcome !== 'supported'
      ? es
        ? ` El que se muestra es más ancho y después contuvo el ${p(wide.coverage)} por ciento en esas mismas minas; ninguna prueba declarada lo cubre.`
        : ` The one shown is wider and held ${p(wide.coverage)} percent at the same mines afterwards; no declared test covers it.`
      : '';
  return `${first} ${second}${third}`;
}

/** The outcome of a question in one phrase, with both resamplings where they differ. */
export function shareOutcomeText(q: ShareQuestion, lang: Lang): string {
  const byMine = OUTCOME[q.outcome][lang];
  const byCluster = OUTCOME[q.outcome_by_cluster][lang];
  if (byMine === byCluster) return lang === 'es' ? `${byMine}, se remuestreen minas o grupos de minas` : `${byMine}, whether mines or clusters of mines are resampled`;
  return lang === 'es' ? `${byMine} al remuestrear minas, ${byCluster} al remuestrear grupos de minas` : `${byMine} with mines resampled, ${byCluster} with clusters of mines resampled`;
}

/** What the test supports and what it does not, in one paragraph: the statement the Introduction and the pages share. */
export function shareStatement(report: ShareReport, lang: Lang): string {
  const { test } = report;
  const es = lang === 'es';
  const { sites, blasts } = test.declared.test;
  const { n: there, country } = mostly(test, lang);
  const p = (v: number) => points(v, lang);
  const share = shareQuestion(test, 'share');
  const spread = shareQuestion(test, 'predictive');
  const gain = (method: string) => p(-comparison(share, method).difference);
  const cunningham = comparison(share, 'back-solved-rock-factor-cunningham');
  /** The comparison the rule did not decide on: said when its interval includes zero, since the statement counts the two that did. */
  const open = share.outcome === 'supported' && cunningham.interval[1] >= 0;
  const held = p(spread.coverage as number);
  const floor = p((spread.coverage_rule as number[])[0]).replace(/[.,]0$/, '');
  const wide = afterwards(test);
  const parts = es
    ? [
        `En una prueba declarada antes de puntuarla, sobre ${blasts} voladuras de ${sites} minas que el método no había visto, ${there} de ellas en ${country}, la pregunta por el porcentaje que predice tras una a tres voladuras medidas quedó ${shareOutcomeText(share, lang)}${share.outcome === 'supported' ? `: yerra en ${p(test.error)} puntos en promedio, ${gain('mean-of-measured')} menos que la media de los porcentajes medidos y ${gain('back-solved-rock-factor')} menos que un factor de roca despejado de ellos` : ''}.`,
        open ? `Frente a ese factor de roca con el índice de uniformidad de Cunningham, la ganancia, ${p(-cunningham.difference)} puntos, no es segura.` : '',
        `La pregunta por su incertidumbre, la principal de la declaración, tal como se probó, quedó ${shareOutcomeText(spread, lang)}: su intervalo contuvo el ${held} por ciento de las voladuras y la regla pedía al menos ${floor}.`,
        wide ? `El intervalo que responde ahora es más ancho; después de la prueba contuvo el ${p(wide.coverage)} por ciento en esas mismas minas, y ninguna prueba declarada lo cubre.` : '',
      ]
    : [
        `In a test declared before it was scored, on ${blasts} blasts of ${sites} mines the method had not seen, ${there} of them in ${country}, the question on the percent it predicts after one to three measured blasts was ${shareOutcomeText(share, lang)}${share.outcome === 'supported' ? `: it misses by ${p(test.error)} points on average, ${gain('mean-of-measured')} less than the mean of the measured percents and ${gain('back-solved-rock-factor')} less than a rock factor solved from them` : ''}.`,
        open ? `Against that rock factor with Cunningham’s uniformity index the gain, ${p(-cunningham.difference)} points, is not certain.` : '',
        `The question on its uncertainty, the main one of the declaration, as it was tested, was ${shareOutcomeText(spread, lang)}: its interval held ${held} percent of the blasts and the rule asked for at least ${floor}.`,
        wide ? `The interval that answers now is wider; it held ${p(wide.coverage)} percent at the same mines after the test, and no declared test covers it.` : '',
      ];
  return parts.filter(Boolean).join(' ');
}

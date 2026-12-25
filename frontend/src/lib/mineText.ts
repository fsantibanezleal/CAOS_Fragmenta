/**
 * The words of the next-blast view, in both languages: the names of the families, the countries and the inputs, what each
 * hypothesis means to a planner, and the sentence that says what the declared test found for the number of blasts measured.
 * Every outcome and every figure is read from the benchmark's `mine_hypotheses.test`; none is written here.
 */

import { type Beliefs, type PatternKey, type ResultKey, type RockKey } from '../engine/mineHypotheses';
import type { Lang, MineHypothesesReport, MinePrior, MineQuestion, MineTest } from './contract.types';
import { num } from './format';

export interface Bi {
  en: string;
  es: string;
}

/** The five families of `DEPOSITS` in the engine; a mine of none of them has no family. */
export const FAMILIES: Record<string, Bi> = {
  altered: { en: 'Copper, gold, silver: porphyry, skarn, epithermal', es: 'Cobre, oro, plata: pórfido, skarn, epitermal' },
  carbonate: { en: 'Limestone, dolomite, marble', es: 'Caliza, dolomita, mármol' },
  clastic: { en: 'Sandstone, siltstone, coal overburden', es: 'Arenisca, limolita, estéril de carbón' },
  crystalline: { en: 'Granite, gneiss, basalt, andesite', es: 'Granito, gneis, basalto, andesita' },
  iron: { en: 'Iron ore', es: 'Mineral de hierro' },
};
export const NO_FAMILY: Bi = { en: 'Another rock, or not known', es: 'Otra roca, o no se sabe' };
export const NO_COUNTRY: Bi = { en: 'Another country', es: 'Otro país' };

const COUNTRY_ES: Record<string, string> = {
  Algeria: 'Argelia', Belgium: 'Bélgica', Brazil: 'Brasil', Cameroon: 'Camerún', Finland: 'Finlandia', France: 'Francia', Greece: 'Grecia', Iran: 'Irán',
  Japan: 'Japón', Kazakhstan: 'Kazajistán', Lesotho: 'Lesoto', Malaysia: 'Malasia', 'Papua New Guinea': 'Papúa Nueva Guinea', Peru: 'Perú', Philippines: 'Filipinas',
  Russia: 'Rusia', 'South Africa': 'Sudáfrica', 'South Korea': 'Corea del Sur', Spain: 'España', Sweden: 'Suecia', Turkey: 'Turquía', USA: 'Estados Unidos',
};
export const countryName = (name: string, lang: Lang): string => (lang === 'es' ? (COUNTRY_ES[name] ?? name) : name === 'USA' ? 'United States' : name);

/** The families and the countries the prior has seen, the countries sorted in the reader's language. */
export const familiesOf = (prior: MinePrior): string[] => prior.groups.filter(([kind]) => kind === 'deposit').map(([, name]) => name);
export const countriesOf = (prior: MinePrior, lang: Lang): string[] =>
  prior.groups.filter(([kind]) => kind === 'country').map(([, name]) => name).sort((a, b) => countryName(a, lang).localeCompare(countryName(b, lang), lang));

/** What a reader calls an input, its unit and its short head in the table of blasts. */
export const INPUT: Record<PatternKey | RockKey | ResultKey, { label: Bi; unit: string; head: string }> = {
  burden_m: { label: { en: 'Burden', es: 'Bordo' }, unit: 'm', head: 'B' },
  spacing_m: { label: { en: 'Spacing', es: 'Espaciamiento' }, unit: 'm', head: 'S' },
  bench_height_m: { label: { en: 'Bench height', es: 'Altura de banco' }, unit: 'm', head: 'H' },
  powder_factor_kg_m3: { label: { en: 'Powder factor', es: 'Factor de carga' }, unit: 'kg/m³', head: 'q' },
  x50_cm: { label: { en: 'Measured mean size', es: 'Tamaño medio medido' }, unit: 'cm', head: 'x50' },
  fine_cm: { label: { en: 'Size at the lower percent', es: 'Tamaño en el porcentaje menor' }, unit: 'cm', head: 'fine' },
  coarse_cm: { label: { en: 'Size at the higher percent', es: 'Tamaño en el porcentaje mayor' }, unit: 'cm', head: 'coarse' },
  passing_pct: { label: { en: 'Percent under the size', es: 'Porcentaje bajo el tamaño' }, unit: '%', head: 'p' },
  hole_diameter_mm: { label: { en: 'Hole diameter', es: 'Diámetro del barreno' }, unit: 'mm', head: 'D' },
  stemming_m: { label: { en: 'Stemming', es: 'Taco' }, unit: 'm', head: 'T' },
  in_situ_block_m: { label: { en: 'In-situ block', es: 'Bloque in situ' }, unit: 'm', head: 'XB' },
  E_GPa: { label: { en: 'Young’s modulus', es: 'Módulo de Young' }, unit: 'GPa', head: 'E' },
};

/** "a", "a and b", "a, b and c" in the reader's language, lower case. */
export function listed(names: readonly string[], lang: Lang): string {
  const low = names.map((n) => n.charAt(0).toLowerCase() + n.slice(1));
  if (low.length < 2) return low.join('');
  const last = low[low.length - 1];
  const and = lang === 'es' ? (/^h?i(?!e)/i.test(last) ? 'e' : 'y') : 'and';
  return `${low.slice(0, -1).join(', ')} ${and} ${last}`;
}
export const lacksText = (keys: readonly (PatternKey | ResultKey)[], lang: Lang): string => listed(keys.map((k) => INPUT[k].label[lang]), lang);

/** One line of what the measured blasts say of the mine: a figure in words, and its value under a set of beliefs. */
export interface MineReading {
  id: 'scatter' | 'level';
  label: Bi;
  value: (b: Beliefs) => number;
}

/** The standard deviation of ln x50 a table of beliefs expects (the root of the mean variance), as the percentage a size moves by. */
const percentOf = (sds: readonly number[], weights: readonly number[]): number => (Math.exp(Math.sqrt(sds.reduce((s, sd, i) => s + weights[i] * sd * sd, 0))) - 1) * 100;

/** What the method takes from the measured blasts, in a planner's words and in the order it changes a plan. */
export const readings = (prior: MinePrior): MineReading[] => [
  { id: 'scatter', label: { en: 'gap between two like blasts, %', es: 'diferencia entre dos voladuras iguales, %' }, value: (b) => percentOf(prior.scatters, b.scatter) },
  { id: 'level', label: { en: 'gap from the other mines, %', es: 'diferencia con las otras minas, %' }, value: (b) => percentOf(prior.levels, b.level) },
];

export const question = (test: MineTest, id: MineQuestion['id']): MineQuestion => test.questions.find((q) => q.id === id) as MineQuestion;
/** The outcome of a comparison's question as a reader's word. */
export const OUTCOME: Record<MineQuestion['outcome'], Bi> = {
  supported: { en: 'supported', es: 'sostenida' },
  partial: { en: 'partly supported', es: 'sostenida en parte' },
  refuted: { en: 'refuted', es: 'refutada' },
};

/**
 * What the declared test says of an answer that rests on `n` measured blasts. The three cases read three different
 * questions, and a case the test did not support is said as such.
 */
export function testSentence(report: MineHypothesesReport, n: number, lang: Lang): string {
  const { test } = report;
  const es = lang === 'es';
  const sites = test.declared.test.sites;
  const pct = (v: number) => num(v * 100, 1, lang);
  const meanOf = n === 1 ? (es ? 'el tamaño medido' : 'the measured size') : es ? 'la media de los tamaños medidos' : 'the mean of the measured sizes';
  if (n === 0) {
    const q = question(test, 'none');
    const c = q.comparisons.find((x) => x.method === 'mine-hypotheses-without-the-facts');
    const fromTo = c ? `${num(test.errors['mine-hypotheses-without-the-facts'][0], 2, lang)} ${es ? 'a' : 'to'} ${num(test.errors['mine-hypotheses'][0], 2, lang)}` : '';
    if (q.outcome !== 'supported') return es ? `La prueba declarada en ${sites} minas no sostuvo que la roca y el país mejoren esta respuesta.` : `The declared test on ${sites} mines did not support that the rock and the country improve this answer.`;
    return es
      ? `Sin ninguna voladura medida, la roca y el país bajan el error de ${fromTo} en las ${sites} minas de la prueba declarada${q.outcome_by_paper === 'supported' ? '' : '; al remuestrear por artículo en vez de por mina, esa mejora no se sostiene'}. Con la primera voladura medida, la respuesta pasa a apoyarse en su mina.`
      : `With nothing measured, the rock and the country lower the error from ${fromTo} on the ${sites} mines of the declared test${q.outcome_by_paper === 'supported' ? '' : '; with papers resampled instead of mines, that gain does not hold'}. From the first measured blast on, the answer leans on your own mine.`;
  }
  const few = n <= 3;
  const point = question(test, few ? 'few' : 'many');
  const spread = question(test, 'predictive');
  const better = point.outcome === 'supported';
  const size = es
    ? better ? `y el tamaño, mejor que ${meanOf}` : `No mostró que el tamaño sea mejor que ${meanOf}`
    : better ? `and the size, better than ${meanOf}` : `It did not show the size to be better than ${meanOf}`;
  if (few) {
    const held = spread.coverage === undefined ? '' : es ? `: contuvo el ${pct(spread.coverage)} por ciento de las voladuras` : `: it held ${pct(spread.coverage)} percent of the blasts`;
    if (spread.outcome !== 'supported') return es ? `La prueba declarada en ${sites} minas no sostuvo el intervalo tras una a tres voladuras medidas.` : `The declared test on ${sites} mines did not support the interval after one to three measured blasts.`;
    return es
      ? `En ${spread.sites} minas que el método no había visto, la prueba declarada sostiene el intervalo tras una a tres voladuras medidas${held}. ${size}.`
      : `On ${spread.sites} mines the method had not seen, the declared test supports the interval after one to three measured blasts${held}. ${size}.`;
  }
  const i = test.measured.indexOf(5);
  return es
    ? `Con más de tres voladuras medidas la prueba declarada solo preguntó por el tamaño, desde cinco. ${size}. El intervalo contuvo el ${pct(test.coverage[i])} por ciento de las voladuras tras cinco.`
    : `Beyond three measured blasts the declared test asked only about the size, from five on. ${size}. The interval held ${pct(test.coverage[i])} percent of the blasts after five.`;
}

/* ------------------------------------------------------------------------------------------- */
/* The declared test, question by question, for the pages                                         */
/* ------------------------------------------------------------------------------------------- */

/** What each question asked, in the order the pages list them. */
export const QUESTIONS: { id: MineQuestion['id']; title: Bi }[] = [
  { id: 'predictive', title: { en: 'the stated uncertainty, after one to three measured blasts', es: 'la incertidumbre declarada, tras una a tres voladuras medidas' } },
  { id: 'none', title: { en: 'the rock and the country, with nothing measured', es: 'la roca y el país, sin nada medido' } },
  { id: 'few', title: { en: 'the size, after one to three measured blasts', es: 'el tamaño, tras una a tres voladuras medidas' } },
  { id: 'many', title: { en: 'the size, after five to twenty measured blasts', es: 'el tamaño, tras cinco a veinte voladuras medidas' } },
];

/** The methods of the test in words; a method without a name here would print its id, which a test refuses. */
export const COMPARED: Record<string, Bi> = {
  'mine-hypotheses': { en: 'the mine hypotheses', es: 'las hipótesis de mina' },
  'mine-hypotheses-without-the-facts': { en: 'the same method without the rock and the country', es: 'el mismo método sin la roca ni el país' },
  'mean-of-measured': { en: 'the mean of the measured sizes', es: 'la media de los tamaños medidos' },
  'back-solved-rock-factor': { en: 'a rock factor solved backwards from the measured blasts', es: 'un factor de roca despejado de las voladuras medidas' },
  'shrunk-anchor-imputed': { en: 'the shrunk Kuznetsov anchor with an imputed diameter', es: 'el ancla de Kuznetsov contraída con diámetro imputado' },
  'random-forest': { en: 'a random forest', es: 'un bosque aleatorio' },
  'random-forest-third': { en: 'a random forest that tries a third of the inputs per split', es: 'un bosque aleatorio que prueba un tercio de las entradas por corte' },
  'gradient-boosting': { en: 'gradient boosting', es: 'la potenciación de gradiente' },
  'gaussian-process': { en: 'a Gaussian process', es: 'un proceso gaussiano' },
  'mean-rock-factor': { en: 'the mean rock factor of the other mines', es: 'el factor de roca medio de las otras minas' },
  'random-forest-own-blasts': { en: 'a random forest that also trains on the measured blasts', es: 'un bosque aleatorio que también entrena con las voladuras medidas' },
  'gaussian-process-own-blasts': { en: 'a Gaussian process that also trains on the measured blasts', es: 'un proceso gaussiano que también entrena con las voladuras medidas' },
};
export const compared = (id: string, lang: Lang): string => COMPARED[id]?.[lang] ?? id;

/** The comparisons that decide a question: those whose interval has to sit below zero. */
export const deciding = (q: MineQuestion) => q.comparisons.filter((c) => c.rule === 'interval below zero');

/** The outcome of a question in one phrase, with both resamplings where they differ. */
export function outcomeText(q: MineQuestion, lang: Lang): string {
  const bySite = OUTCOME[q.outcome][lang];
  const byPaper = OUTCOME[q.outcome_by_paper][lang];
  if (bySite === byPaper) return lang === 'es' ? `${bySite}, se remuestreen minas o artículos` : `${bySite}, whether mines or papers are resampled`;
  return lang === 'es' ? `${bySite} al remuestrear minas, ${byPaper} al remuestrear artículos` : `${bySite} with mines resampled, ${byPaper} with papers resampled`;
}

/** The methods that, told the same two facts and nothing measured, had a lower error than this one, lowest first. */
export function betterWithNothing(test: MineTest): { id: string; error: number }[] {
  const own = test.errors['mine-hypotheses'][0] as number;
  return Object.entries(test.errors)
    .map(([id, values]) => ({ id, error: values[0] }))
    .filter((x): x is { id: string; error: number } => typeof x.error === 'number' && x.error < own)
    .sort((a, b) => a.error - b.error);
}

/** What the test supports and what it does not, in one paragraph: the statement the Introduction and the pages share. */
export function testStatement(report: MineHypothesesReport, lang: Lang): string {
  const { test } = report;
  const es = lang === 'es';
  const { sites, blasts } = test.declared.test;
  const q = (id: MineQuestion['id']) => question(test, id);
  const held = q('predictive').coverage;
  const refuted = q('few').outcome !== 'supported' && q('many').outcome !== 'supported';
  const parts = es
    ? [
        `En una prueba declarada antes de puntuarla, sobre ${blasts} voladuras de ${sites} minas que el método no había visto, ${q('predictive').sites} de ellas con las tres voladuras que esta pregunta necesita, la incertidumbre que declara tras una a tres voladuras medidas quedó ${outcomeText(q('predictive'), lang)}${held === undefined ? '' : `, y sus intervalos contuvieron el ${num(held * 100, 1, lang)} por ciento de las voladuras`}.`,
        `La mejora por conocer la roca y el país sin nada medido quedó ${outcomeText(q('none'), lang)}.`,
        refuted ? 'Que su tamaño sea mejor que la media de los tamaños medidos quedó refutado: sirve por su intervalo, no por su punto.' : `Que su tamaño sea mejor que la media de los tamaños medidos quedó ${OUTCOME[q('few').outcome].es} tras una a tres voladuras y ${OUTCOME[q('many').outcome].es} tras cinco o más.`,
      ]
    : [
        `In a test declared before it was scored, on ${blasts} blasts of ${sites} mines the method had not seen, ${q('predictive').sites} of them with the three blasts this question needs, the uncertainty it states after one to three measured blasts was ${outcomeText(q('predictive'), lang)}${held === undefined ? '' : `, and its intervals held ${num(held * 100, 1, lang)} percent of the blasts`}.`,
        `The gain from knowing the rock and the country with nothing measured was ${outcomeText(q('none'), lang)}.`,
        refuted ? 'That its size is better than the mean of the measured sizes was refuted: it is of use for its interval, not for its point.' : `That its size is better than the mean of the measured sizes was ${OUTCOME[q('few').outcome].en} after one to three blasts and ${OUTCOME[q('many').outcome].en} after five or more.`,
      ];
  return parts.join(' ');
}

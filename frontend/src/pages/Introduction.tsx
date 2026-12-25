/**
 * Introduction (shell 0.15.0, ADR-0017 section 2.1, `conventions/problem-context-first.md`): a documentation page with two
 * views. The executive view is first and open on load; the shell's `ExecutiveView` renders it from `content/executive.json`
 * (boundary B10) and the product never designs it. The technical view carries the five areas of the page (the problem, the
 * principles, the mathematics, the pipeline, what is exact or absent) and where the data come from.
 *
 * Every corpus-level figure is read from the committed benchmark through `lib/facts`, never typed.
 */

import { Callout, Cite, DocPage, DocSection, Equation, ExecutiveView, Glossary, Tabs, useShellLang } from '@fasl-work/caos-app-shell';
import { Link } from 'react-router';

import { nameArms } from '../lib/armNames';
import executive from '../../../content/executive.json';
import { SECTION_REFS } from '../data/citations';
import { manuscripts } from '../data/manuscripts';
import { ARM_BY_ID } from '../lib/artifacts';
import type { BenchmarkArtifact } from '../lib/contract.types';
import { f, facts, iv, useBenchmark } from '../lib/facts';
import { notAvailable } from '../lib/format';
import { PROPOSED_ARMS, siteIntervalScore } from '../lib/intervals';
import { testStatement } from '../lib/mineText';
import { curveStatement } from '../lib/curveText';
import { shareStatement } from '../lib/shareText';
import { PREDICTIVE_ID, countWord, proposedMethodCount } from '../lib/predictive';
import { useFieldConfirmation } from '../lib/fieldConfirmation';
import { FieldConfirmationLimit } from './benchmark/ScaleFreeVerdict';
import { armSentence } from '../lib/external';
import { topicPath } from '../lib/topic';
import { BenchSectionDiagram, OverviewDiagram } from '../viz/Diagrams';

export default function Introduction() {
  return <IntroductionPage data={executive} base={import.meta.env.BASE_URL} />;
}

/** The page for a given data file (the contract test passes its own `base`, and may open the technical view). */
export function IntroductionPage({ data, base, initial, benchmark }: { data: unknown; base: string; initial?: 'executive' | 'technical'; benchmark?: BenchmarkArtifact | null }) {
  const es = useShellLang() === 'es';
  const t = (en: string, sp: string) => (es ? sp : en);
  return (
    <DocPage
      title={{ en: 'Introduction', es: 'Introducción' }}
      lede={t(
        'This page frames the problem in two views. The executive view, first, sets out the industry problem for a decision maker: what goes wrong and for whom, what keeps it going, how it is handled today, what is changing, and a proposal. The technical view gives the method, the data, the pipeline and the limits of what the benchmark proves.',
        'Esta página enmarca el problema en dos vistas. La vista ejecutiva, primero, expone el problema de la industria para quien decide: qué falla y a quién afecta, qué lo mantiene, cómo se aborda hoy, qué está cambiando y una propuesta. La vista técnica da el método, los datos, el flujo de procesamiento y los límites de lo que el banco de pruebas demuestra.',
      )}
    >
      <Tabs
        ariaLabel={t('Introduction views', 'Vistas de la introducción')}
        initial={initial}
        tabs={[
          { id: 'executive', label: t('Executive', 'Ejecutiva'), content: <ExecutiveView data={data} base={base} /> },
          { id: 'technical', label: t('Technical', 'Técnica'), content: <TechnicalView given={benchmark} /> },
        ]}
      />
    </DocPage>
  );
}

function TechnicalView({ given }: { given?: BenchmarkArtifact | null }) {
  const es = useShellLang() === 'es';
  const loaded = useBenchmark();
  // The contract test passes the committed benchmark; the app reads it through the hook.
  const benchmark = given === undefined ? loaded : given;
  const F = benchmark ? facts(benchmark) : null;
  const label = (arm: string) => ARM_BY_ID.get(arm)?.label[es ? 'es' : 'en'] ?? arm;
  const pm = benchmark?.verdict.proposed_methods;
  const pooledRaw = pm?.['pooled-rock-factor'];
  const residualRaw = pm?.['site-centred-residual'];
  const pooledPm = pooledRaw && 'clauses' in pooledRaw ? pooledRaw : null;
  const residualPm = residualRaw && 'supports' in residualRaw ? residualRaw : null;
  const residualGeo = residualPm && 'score' in residualPm.supports.geometry ? residualPm.supports.geometry : null;
  const anchorRaw = pm?.['shrunk-anchor'];
  const anchorTransferRaw = pm?.['shrunk-anchor-transfer'];
  const anchorPm = anchorRaw && 'clauses' in anchorRaw ? anchorRaw : null;
  const anchorTransferPm = anchorTransferRaw && 'clauses' in anchorTransferRaw ? anchorTransferRaw : null;
  const field = useFieldConfirmation();
  const scaleFreeRaw = pm?.['scale-free-anchor'];
  const scaleFreePm = scaleFreeRaw && 'clauses' in scaleFreeRaw ? scaleFreeRaw : null;
  const imputedRaw = pm?.['shrunk-anchor-imputed'];
  const imputedPm = imputedRaw && 'clauses' in imputedRaw ? imputedRaw : null;
  const predictiveRaw = pm?.[PREDICTIVE_ID];
  const predictivePm = predictiveRaw && 'clauses' in predictiveRaw ? predictiveRaw : null;
  const nMethods = proposedMethodCount(benchmark);
  // The imputed anchor supersedes the scale-free one when the engine's unchanged rule picked it as that anchor's comparator.
  const strongest =
    !!imputedPm && !!F && PROPOSED_ARMS.every((arm) => arm === 'shrunk-anchor-imputed' || (F.grouped(arm)?.supports.all.score.r2_identity ?? -Infinity) <= imputedPm.score);
  const supersedes = imputedPm && scaleFreePm && scaleFreePm.comparator === 'shrunk-anchor-imputed';
  const cover = (arm: string) => (benchmark ? siteIntervalScore(benchmark, arm, 'geometry')?.coverage_90 ?? null : null);
  // The highest whole-site score on the blasts with geometry among the arms their source did not fit on this corpus.
  const best =
    benchmark && F
      ? Object.keys(benchmark.provenance)
          .filter((arm) => !benchmark.provenance[arm]?.in_sample_corpus && F.grouped(arm)?.supports.geometry.score.r2_identity != null)
          .map((arm) => ({ arm, score: F.grouped(arm)!.supports.geometry.score.r2_identity as number }))
          .reduce<{ arm: string; score: number } | null>((a, c) => (a && a.score >= c.score ? a : c), null)
      : null;
  const v = benchmark?.verdict;
  const learnedAll = v?.supports.all;
  const reading = (lang: 'en' | 'es') =>
    v && learnedAll
      ? lang === 'es'
        ? `El criterio declarado para el nivel aprendido ${v.generalises_across_sites ? 'se cumple' : 'no se cumple'} tal como está escrito: ${label(learnedAll.best_learned_arm)} explica ${f(learnedAll.best_learned_r2_identity)} y supera al nulo por ${f(learnedAll.margin_over_null)}, pero las predicciones del nulo con el sitio excluido se correlacionan con lo medido en ${f(learnedAll.null_pearson_r, 2)}, así que ese margen es mayor que la destreza que mide; ${v.depends_on_support ? 'el veredicto depende de si se puntúan las seis voladuras de Miami' : 'el veredicto es el mismo en los dos conjuntos de filas'}.`
        : `The declared criterion for the learned tier is ${v.generalises_across_sites ? 'met' : 'not met'} as written: ${label(learnedAll.best_learned_arm)} explains ${f(learnedAll.best_learned_r2_identity)} and exceeds the null by ${f(learnedAll.margin_over_null)}, but the null’s held-out predictions correlate with the measurements at ${f(learnedAll.null_pearson_r, 2)}, so that margin is larger than the skill it measures; ${v.depends_on_support ? 'the verdict depends on whether the six Miami blasts are scored' : 'the verdict is the same on both row sets'}.`
      : notAvailable();
  const verdictEn = reading('en');
  const verdictEs = reading('es');

  return (
    <>
      <DocSection title={{ en: 'The problem: why the size of broken rock matters', es: 'El problema: por qué importa el tamaño de la roca tronada' }} area="problem" refs={SECTION_REFS['intro-problem']}>
        <p>
          {es
            ? 'La voladura es el principal medio de fragmentación en minería y la primera etapa de reducción de tamaño. Hudaverdi, Kulatilake y Kuzu escriben que la voladura tiene un impacto significativo en los procesos aguas abajo, carguío, chancado y molienda: una mejor fragmentación aumenta la productividad de cargadores y excavadoras por una mayor excavabilidad y mejores factores de llenado de balde y de camión, y una distribución de tamaños adecuada y uniforme aumenta el rendimiento de chancadoras y molinos y reduce la energía de reducción de tamaño.'
            : 'Blasting is the primary means of fragmentation in mining and the first stage of size reduction. Hudaverdi, Kulatilake and Kuzu write that blasting has a significant impact on the downstream processes of loading, crushing and grinding: better fragmentation raises loader and excavator productivity through greater diggability and higher bucket and truck fill factors, and a suitable, uniform size distribution raises crusher and mill throughput and lowers the energy spent on size reduction.'}{' '}
          <Cite id="hudaverdi2010" />
        </p>
        <p>
          {es
            ? 'El mismo artículo describe el enfoque de mina a planta como la optimización del diseño de voladura para maximizar la rentabilidad global en vez de la de cada operación por separado, y agrega que una distribución uniforme elimina la voladura secundaria de bolones. Amoako, Jha y Zhong dicen lo mismo desde el otro extremo: una buena voladura ahorra lo que se gastaría en voladura secundaria y en el chancado y la molienda posteriores.'
            : 'The same paper describes the mine-to-mill approach as optimising the blast design for overall profitability rather than for each operation on its own, and adds that a uniform distribution removes the need to re-blast oversize boulders. Amoako, Jha and Zhong say the same from the other end: an efficient blast saves what would otherwise be spent on secondary blasting and on the crushing and grinding that follow.'}{' '}
          <Cite id="amoako2022" />
        </p>
        <p>
          {es
            ? 'Por eso la pregunta práctica tiene números: para esta roca y este banco, qué malla entrega el tamaño que pide la chancadora primaria sin exceso de finos ni de sobretamaño, y cuánto puede equivocarse la predicción. Esta aplicación trabaja sobre el primer número de esa cadena, el tamaño medio, y sobre la curva que lo rodea.'
            : 'That is why the practical question has numbers in it: for this rock and this bench, which pattern delivers the size the primary crusher is specified for without excess fines or oversize, and how wrong could the prediction be. This application works on the first number in that chain, the mean size, and on the curve around it.'}
        </p>
        <p>
          {es
            ? 'La familia de Kuznetsov se ha extendido muchas veces y una revisión de 2019 recorre esas extensiones. Desde 2012, además, una serie de modelos aprendidos se ha ajustado sobre el mismo corpus de 97 voladuras: una red neuronal publicada con su especificación completa, regresión por vectores de soporte, bosques, potenciación y, en 2025, un ensamble apilado que reporta 0,943 de una sola partición aleatoria 80/20.'
            : 'The Kuznetsov family has been extended many times, and a 2019 review surveys those extensions. Since 2012, a series of learned models has also been fitted to the same 97-blast corpus: a published neural network with its full specification, support-vector regression, forests, boosting and, in 2025, a stacked ensemble that reports 0.943 from one random 80/20 split.'}{' '}
          <Cite id="ouchterlony2019" />{' '}
          <Cite id="kulatilake2012" />{' '}
          <Cite id="sui2025" />
        </p>
        <p>
          {es
            ? 'Las filas de una misma campaña comparten roca, equipo de perforación, explosivo y método de medición, y una sola cantera aporta 22 de las 97. Con datos agrupados así, una partición aleatoria deja filas de la misma campaña a ambos lados, y un modelo puede puntuar alto reconociendo la campaña en vez de modelar la voladura. Este producto pone todos los predictores bajo tres protocolos, repite cien veces los aleatorios y retiene campañas completas en el tercero, y reporta un intervalo por remuestreo de sitios en cada puntaje.'
            : 'Rows from one campaign share a rock, a drilling rig, an explosive and a measurement method, and one quarry supplies 22 of the 97. With data grouped like that, a random split leaves rows of the same campaign on both sides, and a model can score well by recognising the campaign rather than by modelling the blast. This product runs every predictor under three protocols, repeats the random ones a hundred times, holds out whole campaigns in the third, and reports a site-resampled interval on every score.'}{' '}
          <Cite id="roberts2017" />
        </p>
        {F ? (
          <Callout variant="note" title={es ? 'Lo que el benchmark sostiene, y lo que no' : 'What the benchmark supports, and what it does not'}>
            <ul className="fr-list">
              <li>
                {es
                  ? `Sobre cien particiones aleatorias, los predictores aprendidos explican una mediana de ${f(F.learnedRandomRange[0], 2)} a ${f(F.learnedRandomRange[1], 2)} de la varianza. Al retener cada campaña completa, cada uno pierde entre ${f(F.learnedGapRange[0], 2)} y ${f(F.learnedGapRange[1], 2)}.`
                  : `Over a hundred random splits, the learned arms explain a median of ${f(F.learnedRandomRange[0], 2)} to ${f(F.learnedRandomRange[1], 2)} of the variance. With each whole campaign held out, every one of them loses between ${f(F.learnedGapRange[0], 2)} and ${f(F.learnedGapRange[1], 2)}.`}
              </li>
              <li>
                {es
                  ? `El 0,943 publicado para el ensamble apilado queda por encima de ${Math.round((benchmark?.verdict.published_random_split_figures.stacking?.share_of_draws_below ?? 0) * 100)} de cada 100 reproducciones de su propio protocolo, cuya mediana es ${f(benchmark?.verdict.published_random_split_figures.stacking?.median_draw)}.`
                  : `The 0.943 published for the stacked ensemble lies above ${Math.round((benchmark?.verdict.published_random_split_figures.stacking?.share_of_draws_below ?? 0) * 100)} of 100 reproductions of its own protocol, whose median is ${f(benchmark?.verdict.published_random_split_figures.stacking?.median_draw)}.`}
              </li>
              <li>
                {es
                  ? `La ecuación de Kuznetsov puntúa ${f(F.random('kuznetsov')?.r2_identity)} en la partición aleatoria mediana y ${f(F.site('kuznetsov'))} con el sitio excluido, y ${f(F.site('kuznetsov-transfer'))} cuando su factor de roca se predice desde el módulo con los otros sitios; limitada al bloque in situ puntúa ${f(F.site('kuznetsov-capped'))}. Con el sitio excluido, sobre las voladuras con geometría, el predictor que no se ajustó sobre el propio corpus y puntúa más alto es ${best ? label(best.arm) : notAvailable()} con ${f(best?.score)}.`
                  : `The Kuznetsov equation scores ${f(F.random('kuznetsov')?.r2_identity)} at the median random split and ${f(F.site('kuznetsov'))} with its site held out, and ${f(F.site('kuznetsov-transfer'))} when its rock factor is predicted from the modulus using the other sites; capped at the in-situ block it scores ${f(F.site('kuznetsov-capped'))}. Held out by site, over the blasts with geometry, the arm that was not fitted on the corpus itself and scores highest is ${best ? label(best.arm) : notAvailable()} at ${f(best?.score)}.`}
              </li>
              <li>
                {es
                  ? `Con diez sitios, ningún predictor que no se haya ajustado sobre el propio corpus tiene un intervalo por encima de cero: el predictor de Kuznetsov va de ${iv(F.interval('kuznetsov'), 2, true)}, el mejor aprendido de ${iv(F.interval(benchmark?.verdict.supports.all.best_learned_arm ?? 'xgboost'), 2, true)}. ${verdictEs}`
                  : `With ten sites, no arm that was not fitted on the corpus itself has an interval above zero: the Kuznetsov predictor runs ${iv(F.interval('kuznetsov'))}, the best learned arm ${iv(F.interval(benchmark?.verdict.supports.all.best_learned_arm ?? 'xgboost'))}. ${verdictEn}`}
              </li>
              <li>
                {es
                  ? `Cuatro predictores devuelven un intervalo del 90 por ciento. Con el sitio excluido, el proceso gaussiano cubre ${f(cover('gaussian-process'))} de las voladuras y el potenciado por cuantiles ${f(cover('quantile-boosting'))}; el factor de roca parcialmente agrupado cubre ${f(cover('pooled-rock-factor'))} y el aprendiz de residuos centrado en el sitio ${f(cover('site-centred-residual'))}, sobre las voladuras con geometría.`
                  : `Four arms return a 90 percent interval. Held out by site, the Gaussian process covers ${f(cover('gaussian-process'))} of the blasts and quantile boosting ${f(cover('quantile-boosting'))}; the partially pooled rock factor covers ${f(cover('pooled-rock-factor'))} and the site-centred residual learner ${f(cover('site-centred-residual'))}, over the blasts with geometry.`}
              </li>
              {pooledPm && residualPm ? (
                <li>
                  {es
                    ? `Los ${countWord(nMethods, 'es')} métodos que propone este producto, el tercero en dos formas, se midieron contra criterios declarados. ${anchorPm && anchorTransferPm ? `El ancla de Kuznetsov contraída con el factor de roca publicado del sitio queda ${anchorPm.verdict_label.es}: puntúa ${f(anchorPm.score)} frente a ${f(anchorPm.comparator_score)} de ${label(anchorPm.comparator)}, una diferencia de ${f(anchorPm.difference)} con intervalo de 90 por ciento de ${f(anchorPm.interval_90[0])} a ${f(anchorPm.interval_90[1])}; con el factor predicho desde el módulo queda ${anchorTransferPm.verdict_label.es}: ${f(anchorTransferPm.score)} frente a ${f(anchorTransferPm.comparator_score)} de ${label(anchorTransferPm.comparator)}. ` : ''}${scaleFreePm ? `El ancla de Kuznetsov sin escala, que no necesita el diámetro del barreno y responde en Miami, queda ${scaleFreePm.verdict_label.es}: sobre todas las voladuras puntúa ${f(scaleFreePm.score)} frente a ${f(scaleFreePm.comparator_score)} de ${label(scaleFreePm.comparator)}, y en las voladuras sin geometría su error logarítmico absoluto medio es ${f(scaleFreePm.no_geometry_mae_log)} frente a ${f(scaleFreePm.comparator_no_geometry_mae_log)}${field ? `; su confirmación declarada en una mina fuera del corpus (${field.site}) ${field.passes ? 'se cumplió' : 'no se cumplió'}: ${f(field.anchor.mae)} frente a ${f(field.bestLearned.mae)} de ${label(field.bestLearned.arm)}` : ''}. ` : ''}${imputedPm ? `El ancla de Kuznetsov contraída con diámetro de barreno imputado, que también responde en Miami, queda ${imputedPm.verdict_label.es}: sobre todas las voladuras puntúa ${f(imputedPm.score)} frente a ${f(imputedPm.comparator_score)} de ${label(imputedPm.comparator)}, una diferencia de ${f(imputedPm.difference)} con intervalo de 90 por ciento de ${f(imputedPm.interval_90[0])} a ${f(imputedPm.interval_90[1])}${imputedPm.twin_interval_90 ? `, y sin el gemelo de cada sitio reservado la diferencia es ${f(imputedPm.twin_difference)} (de ${f(imputedPm.twin_interval_90[0])} a ${f(imputedPm.twin_interval_90[1])})` : ''}${strongest ? '; es el método de este producto de mayor puntaje sobre todas las voladuras' : ''}${supersedes ? ' y reemplaza al ancla sin escala, cuyo propio criterio, sin cambios, lo toma ahora como comparador' : ''}. ` : ''}${predictivePm ? `El intervalo de las tres anclas, un predictivo t de Student censurado en el bloque in situ, queda ${predictivePm.verdict_label.es}: su CRPS medio sobre todas las voladuras es ${f(predictivePm.score, 4)} frente a ${f(predictivePm.comparator_score, 4)} de ${label(predictivePm.comparator)}, una diferencia de ${f(predictivePm.difference, 4)} con intervalo de 90 por ciento de ${f(predictivePm.interval_90[0], 4)} a ${f(predictivePm.interval_90[1], 4)}, y sin ninguna voladura de la mina revelada cubre ${f(predictivePm.coverage_k0)} de las voladuras. ` : ''}Los dos métodos declarados antes de su primera corrida: el factor parcialmente agrupado queda ${pooledPm.verdict_label.es}: sin voladuras reveladas puntúa ${f(pooledPm.clauses.k0_score.value)} frente a un piso de ${f(pooledPm.clauses.k0_score.floor)}, y su cobertura es ${f(pooledPm.clauses.coverage_90.value)}. El aprendiz de residuos queda ${residualPm.verdict_label.es}${residualGeo ? `: puntúa ${f(residualGeo.score)} frente a ${f(residualGeo.best_family_score)} de ${label(residualGeo.best_family_arm)}` : ''}.`
                    : `The ${countWord(nMethods, 'en')} methods this product proposes, the third in two forms, were measured against declared criteria. ${anchorPm && anchorTransferPm ? `The shrunk Kuznetsov anchor with the site’s published rock factor is ${anchorPm.verdict_label.en}: it scores ${f(anchorPm.score)} against ${f(anchorPm.comparator_score)} for ${label(anchorPm.comparator)}, a difference of ${f(anchorPm.difference)} with a 90 percent interval of ${f(anchorPm.interval_90[0])} to ${f(anchorPm.interval_90[1])}; with the rock factor predicted from the modulus it is ${anchorTransferPm.verdict_label.en}: ${f(anchorTransferPm.score)} against ${f(anchorTransferPm.comparator_score)} for ${label(anchorTransferPm.comparator)}. ` : ''}${scaleFreePm ? `The scale-free Kuznetsov anchor, which needs no hole diameter and answers on Miami, is ${scaleFreePm.verdict_label.en}: over all blasts it scores ${f(scaleFreePm.score)} against ${f(scaleFreePm.comparator_score)} for ${label(scaleFreePm.comparator)}, and on the blasts without geometry its mean absolute log error is ${f(scaleFreePm.no_geometry_mae_log)} against ${f(scaleFreePm.comparator_no_geometry_mae_log)}${field ? `; its declared confirmation on a mine outside the corpus (${field.site}) ${field.passes ? 'passed' : 'failed'}: ${f(field.anchor.mae)} against ${f(field.bestLearned.mae)} for ${label(field.bestLearned.arm)}` : ''}. ` : ''}${imputedPm ? `The shrunk Kuznetsov anchor with an imputed hole diameter, which answers Miami too, is ${imputedPm.verdict_label.en}: over all blasts it scores ${f(imputedPm.score)} against ${f(imputedPm.comparator_score)} for ${label(imputedPm.comparator)}, a difference of ${f(imputedPm.difference)} with a 90 percent interval of ${f(imputedPm.interval_90[0])} to ${f(imputedPm.interval_90[1])}${imputedPm.twin_interval_90 ? `, and with the twin of each held-out site removed the difference is ${f(imputedPm.twin_difference)} (${f(imputedPm.twin_interval_90[0])} to ${f(imputedPm.twin_interval_90[1])})` : ''}${strongest ? '; it is the method of this product with the highest score over all blasts' : ''}${supersedes ? ' and it supersedes the scale-free anchor, whose own criterion, unchanged, now takes it as its comparator' : ''}. ` : ''}${predictivePm ? `The interval of the three anchors, a Student-t predictive censored at the in-situ block, is ${predictivePm.verdict_label.en}: its mean CRPS over all blasts is ${f(predictivePm.score, 4)} against ${f(predictivePm.comparator_score, 4)} for ${label(predictivePm.comparator)}, a difference of ${f(predictivePm.difference, 4)} with a 90 percent interval of ${f(predictivePm.interval_90[0], 4)} to ${f(predictivePm.interval_90[1], 4)}, and with no blast of the mine revealed it covers ${f(predictivePm.coverage_k0)} of the blasts. ` : ''}The two methods declared before their first run: the partially pooled factor is ${pooledPm.verdict_label.en}: with no blast revealed it scores ${f(pooledPm.clauses.k0_score.value)} against a floor of ${f(pooledPm.clauses.k0_score.floor)}, and its coverage is ${f(pooledPm.clauses.coverage_90.value)}. The residual learner is ${residualPm.verdict_label.en}${residualGeo ? `: it scores ${f(residualGeo.score)} against ${f(residualGeo.best_family_score)} for ${label(residualGeo.best_family_arm)}` : ''}.`}
                </li>
              ) : null}
            </ul>
          </Callout>
        ) : null}
        <p>
          {es ? 'El detalle está en ' : 'The detail is on '}
          <Link to="/benchmark">{es ? 'Benchmark' : 'Benchmark'}</Link>
          {es ? ' y el diseño de los experimentos en ' : ', and the design of the experiments on '}
          <Link to="/experiments">{es ? 'Experimentos' : 'Experiments'}</Link>.
          {F ? (es ? ` El mejor predictor aprendido con todas las voladuras es ${label(benchmark?.verdict.supports.all.best_learned_arm ?? '')}.` : ` The best learned arm over every blast is ${label(benchmark?.verdict.supports.all.best_learned_arm ?? '')}.`) : null}
        </p>
      </DocSection>

      <ProposedSection benchmark={benchmark} />

      <DocSection title={{ en: 'The principles: what the designer controls, and what the rock decides', es: 'Los principios: lo que controla el diseñador y lo que decide la roca' }} area="principles" refs={SECTION_REFS['intro-principles']}>
        <p>
          {es
            ? 'Las dos fuentes dividen los parámetros de una voladura en controlables y no controlables. Los controlables los fija el ingeniero: la geometría (diámetro de perforación, bordo, espaciamiento, altura de banco, taco, pasadura), el explosivo (tipo, potencia, factor de carga) y el tiempo (retardos y secuencia de iniciación). Los no controlables son la roca y el macizo: resistencia, módulo elástico, densidad, número, orientación y espaciamiento de las discontinuidades.'
            : 'Both sources divide the parameters of a blast into controllable and uncontrollable. The engineer sets the controllable ones: the geometry (hole diameter, burden, spacing, bench height, stemming, subdrill), the explosive (type, strength, powder factor) and the timing (delays and initiation sequence). The uncontrollable ones are the rock and the rock mass: strength, elastic modulus, density, and the number, orientation and spacing of the discontinuities.'}{' '}
          <Cite id="hudaverdi2010" />{' '}
          <Cite id="amoako2022" />
        </p>
        <BenchSectionDiagram />
        <p>
          {es
            ? 'El corpus con el que trabaja este producto registra cinco parámetros de diseño como razones adimensionales (S/B, H/B, B/D, T/B y el factor de carga) y dos de roca: el módulo de Young E y el tamaño de bloque in situ XB. Hudaverdi y colegas explican la elección: eran los dos parámetros de roca disponibles para toda la base, el módulo para representar las propiedades mecánicas y el tamaño de bloque para la estructura del macizo. Todas las voladuras de la base usaron ANFO, así que el tipo de explosivo no es una variable.'
            : 'The corpus this product works on records five design parameters as dimensionless ratios (S/B, H/B, B/D, T/B and the powder factor) and two rock parameters: the Young modulus E and the in-situ block size XB. Hudaverdi and colleagues explain the choice: those were the two rock parameters available for the whole database, the modulus to represent mechanical properties and the block size to represent the rock-mass structure. Every blast in the database used ANFO, so the explosive type is not a variable.'}{' '}
          <Cite id="hudaverdi2010" />
        </p>
      </DocSection>

      <DocSection title={{ en: 'The mathematics: the relations the other pages use', es: 'La matemática: las relaciones que usan las demás páginas' }} area="math" refs={SECTION_REFS['intro-math']}>
        <p>
          {es
            ? 'Tres relaciones recorren todo el producto. La primera es la ecuación de tamaño medio de Kuznetsov, con la corrección de Cunningham por potencia del explosivo, tal como la imprimen las fuentes:'
            : 'Three relations run through the whole product. The first is the Kuznetsov mean-size equation, with Cunningham’s explosive-strength correction, as the sources print it:'}{' '}
          <Cite id="kuznetsov1973" />{' '}
          <Cite id="hudaverdi2010" />
        </p>
        <Equation
          tex={String.raw`x_{50} = A\left(\frac{V}{Q}\right)^{0.8} Q^{1/6}\left(\frac{\mathrm{RWS}}{115}\right)^{-19/30}`}
          caption={es ? 'Tamaño medio de fragmento x50, en centímetros en la ecuación original: A es el factor de roca, V el volumen de roca por barreno en m³, Q la masa de explosivo por barreno en kg y RWS la potencia relativa en peso del explosivo (ANFO 100, TNT 115).' : 'Mean fragment size x50, in centimetres in the original equation: A is the rock factor, V the rock volume per hole in m³, Q the explosive mass per hole in kg and RWS the explosive’s weight strength relative to ANFO (ANFO 100, TNT 115).'}
        />
        <p>
          {es
            ? 'La segunda convierte un tamaño medio en una curva: la fracción que pasa una malla de tamaño x, con un índice de uniformidad n que fija qué tan concentrada está la curva alrededor de su mediana.'
            : 'The second turns a mean size into a curve: the fraction passing a mesh of size x, with a uniformity index n that sets how tightly the curve gathers around its median.'}{' '}
          <Cite id="amoako2022" />
        </p>
        <Equation
          tex={String.raw`P(x) = 1 - \exp\!\left[-\ln 2\left(\frac{x}{x_{50}}\right)^{n}\right]`}
          caption={es ? 'Curva Rosin-Rammler escrita sobre el tamaño medio: P(x) es la fracción que pasa una malla de tamaño x, x50 el tamaño medio, de modo que P(x50) = 0,5, y n el índice de uniformidad.' : 'Rosin-Rammler curve written on the mean size: P(x) is the fraction passing a mesh of size x, x50 the mean size, so that P(x50) = 0.5, and n the uniformity index.'}
        />
        <p>
          {es
            ? 'La tercera es la vara con que se mide toda predicción en este sitio: la varianza explicada respecto de la línea de identidad, sobre las filas puntuadas. Es negativa cuando una predicción lo hace peor que el promedio de esas filas, y no es el cuadrado de la correlación, que es lo que la literatura suele llamar R2.'
            : 'The third is the yardstick every prediction on this site is measured with: variance explained about the identity line, over the scored rows. It is negative when a prediction does worse than the mean of those rows, and it is not the squared correlation, which is what the literature usually calls R2.'}
        </p>
        <Equation
          tex={String.raw`R^2_{\mathrm{id}} = 1 - \frac{\sum_i (y_i - \hat y_i)^2}{\sum_i (y_i - \bar y)^2}`}
          caption={es ? 'Varianza explicada respecto de la línea 1:1, sobre las filas puntuadas i: yᵢ es el valor medido, ŷᵢ el predicho y ȳ el promedio de los medidos.' : 'Variance explained about the 1:1 line, over the scored rows i: yᵢ is the measured value, ŷᵢ the predicted one and ȳ the mean of the measured values.'}
        />
        <Glossary
          entries={[
            { term: 'x50', definition: { en: 'mean size, the mesh 50 percent passes', es: 'tamaño medio, la malla que pasa el 50 por ciento' } },
            { term: 'P80', definition: { en: 'mesh 80 percent passes, what a crusher is specified against', es: 'malla que pasa el 80 por ciento, la que se especifica para una chancadora' } },
            { term: 'B', definition: { en: 'burden, distance from the hole to the free face, m', es: 'bordo, distancia del barreno a la cara libre, m' } },
            { term: 'S', definition: { en: 'spacing between holes in a row, m', es: 'espaciamiento entre barrenos de una fila, m' } },
            { term: 'H', definition: { en: 'bench height, m', es: 'altura de banco, m' } },
            { term: 'T', definition: { en: 'stemming, the inert plug at the collar, m', es: 'taco, el tapón inerte del collar, m' } },
            { term: 'D', definition: { en: 'hole diameter, mm', es: 'diámetro de perforación, mm' } },
            { term: 'Pf', definition: { en: 'powder factor, kg of explosive per m³ of rock', es: 'factor de carga, kg de explosivo por m³ de roca' } },
            { term: 'V', definition: { en: 'rock volume per hole, m³', es: 'volumen de roca por barreno, m³' } },
            { term: 'Q', definition: { en: 'explosive mass per hole, kg', es: 'masa de explosivo por barreno, kg' } },
            { term: 'A', definition: { en: 'rock factor, dimensionless, 0.8 to 22', es: 'factor de roca, adimensional, 0,8 a 22' } },
            { term: 'RWS', definition: { en: 'weight strength relative to ANFO; ANFO 100, TNT 115', es: 'potencia relativa en peso; ANFO 100, TNT 115' } },
            { term: 'E', definition: { en: 'Young modulus of the rock, GPa', es: 'módulo de Young de la roca, GPa' } },
            { term: 'XB', definition: { en: 'in-situ block size, m', es: 'tamaño de bloque in situ, m' } },
            { term: 'n', definition: { en: 'uniformity index of the curve', es: 'índice de uniformidad de la curva' } },
          ]}
        />
      </DocSection>

      <DocSection title={{ en: 'The pipeline: from a published table to a scored number', es: 'El pipeline: de una tabla publicada a un número puntuado' }} area="pipeline" refs={SECTION_REFS['intro-pipeline']}>
        <OverviewDiagram />
        <ol className="fr-list">
          <li>{es ? 'Se cargan las 97 voladuras y se comprueba que reproducen la tabla de estadísticas descriptivas del propio artículo; esa comprobación encontró cinco errores de transcripción.' : 'Load the 97 blasts and check that they reproduce the source paper’s own descriptive-statistics table; that check found five transcription errors.'}</li>
          <li>{es ? 'Se recupera la malla en metros desde las razones y los diámetros que declara la prosa de la fuente, y se verifica contra quince restricciones que esa prosa también declara.' : 'Recover the pattern in metres from the ratios and the hole diameters the source prose states, and verify it against fifteen constraints the same prose states.'}</li>
          <li>{es ? 'Se recupera un factor de roca por sitio invirtiendo la ecuación de Kuznetsov sobre las predicciones publicadas.' : 'Recover a rock factor per site by inverting the Kuznetsov equation on the published predictions.'}</li>
          <li>{es ? 'Se parte la tabla de tres formas: cien particiones aleatorias, cien deduplicadas y diez retenciones de sitio completo.' : 'Split the table three ways: a hundred random splits, a hundred deduplicated ones, and ten whole-site hold-outs.'}</li>
          <li>{es ? 'Se ajusta cada predictor solo con las filas de entrenamiento de cada partición, y se predice cada fila de prueba o se registra por qué el predictor se abstiene.' : 'Fit each arm on each split’s training rows only, and predict each test row or record why the arm abstains.'}</li>
          <li>{es ? 'Se puntúa con la varianza explicada y con la correlación, con un modelo nulo al lado, sobre dos conjuntos de filas, con un intervalo por remuestreo de sitios.' : 'Score with variance explained and with correlation, with a null model beside each arm, on two row sets, with a site-resampled interval.'}</li>
          <li>{es ? 'Se escriben artefactos direccionados por contenido y se vuelven a leer y verificar antes de publicarlos.' : 'Write content-addressed artifacts, then re-read and re-check them before they are published.'}</li>
          <li>{es ? 'En el navegador se reproducen esos artefactos, y las ecuaciones y los modelos ajustados se recalculan en vivo cuando usted cambia un diseño.' : 'In the browser, replay those artifacts, and recompute the equations and the fitted models live when you change a design.'}</li>
        </ol>
      </DocSection>

      <DocSection title={{ en: 'Where the data come from', es: 'De dónde vienen los datos' }} refs={SECTION_REFS['intro-data']}>
        <p>
          {es
            ? 'Noventa y siete voladuras de banco en diez campañas de cinco países: España (Enusa, Reocin a cielo abierto y subterránea), Turquía (Murgul, Soma, Akdaglar y Ozmert), India (Dongri-Buzurg), Indonesia (Mrica) y Estados Unidos (Miami, Arizona). Hudaverdi y colegas reunieron los datos de estudios anteriores con los de las canteras de Estambul. El método de medición se declara solo para algunas campañas: análisis de imágenes con Wipfrag en Akdaglar y Ozmert, y software de análisis de imágenes en Soma; para las demás, el corpus reutiliza los tamaños de los estudios originales sin repetir el método.'
            : 'Ninety-seven bench blasts in ten campaigns across five countries: Spain (Enusa, and Reocin open pit and underground), Turkey (Murgul, Soma, Akdaglar and Ozmert), India (Dongri-Buzurg), Indonesia (Mrica) and the United States (Miami, Arizona). Hudaverdi and colleagues assembled the data from earlier studies together with blasts from the Istanbul quarries. The measurement method is stated only for some campaigns: Wipfrag image analysis at Akdaglar and Ozmert, and image analysis software at Soma; for the others the corpus reuses the sizes of the original studies without restating the method.'}{' '}
          <Cite id="hudaverdi2010" />
        </p>
        <p>
          {es
            ? 'Dos conjuntos de prueba publicados acompañan al corpus, 14 voladuras en total de los mismos sitios, uno de ellos con las predicciones de tres modelos impresas en la misma tabla. Un tercero son cinco voladuras de producción en una mina de granito del noreste de China, de un artículo de acceso abierto, con un módulo de 5,6 GPa, por debajo del mínimo del corpus. Los valores numéricos son hechos experimentales reutilizados con cita; los artículos no se redistribuyen. El escaneo tridimensional es una alternativa al análisis de imágenes para medir un montón tronado, y se menciona como el canal de medición que mejoraría un corpus futuro.'
            : 'Two published hold-outs accompany the corpus, 14 blasts in all from the same sites, one of them with three models’ predictions printed in the same table. A third set is five production blasts at a granite mine in north-east China, from an open-access paper, with a modulus of 5.6 GPa, below the corpus minimum. The numeric values are experimental facts reused with citation; the articles are not redistributed. Three-dimensional scanning is an alternative to image analysis for measuring a muckpile and is noted as the measurement channel a future corpus could use.'}{' '}
          <Cite id="kulatilake2012" />{' '}
          <Cite id="sui2025" />{' '}
          <Cite id="li2023" />
        </p>
      </DocSection>

      <DocSection title={{ en: 'What is exact, what is modelled and what is absent', es: 'Qué es exacto, qué es modelado y qué está ausente' }} area="honesty" refs={SECTION_REFS['intro-honesty']}>
        <p>
          {es
            ? 'Cada cifra de este sitio es de una de tres clases, y las páginas dicen cuál. Lo exacto es lo publicado y la aritmética que se comprueba contra la fuente; lo modelado es lo que se recupera o se predice con un supuesto declarado; lo ausente es lo que este producto no calcula y no finge calcular. Leer una cifra sin saber su clase es leerla mal, y por eso cada resultado trae su incertidumbre a la vista.'
            : 'Every figure on this site is one of three kinds, and the pages say which. The exact is what was published and the arithmetic that is checked against the source; the modelled is what is recovered or predicted under a stated assumption; the absent is what this product does not compute and does not pretend to. Reading a figure without knowing its kind is reading it wrong, which is why every result carries its uncertainty in view.'}
        </p>
        <div className="fr-scope-grid">
          <div>
            <h3>{es ? 'Exacto' : 'Exact'}</h3>
            <p>
              {es
                ? 'Los datos tal como se publicaron, con cinco correcciones documentadas; la geometría en metros, que es aritmética verificada contra la prosa de la fuente; y las ecuaciones publicadas, aplicadas tal como se imprimieron.'
                : 'The data as published, with five documented corrections; the geometry in metres, which is arithmetic checked against the source prose; and the published equations, applied as printed.'}
            </p>
          </div>
          <div>
            <h3>{es ? 'Modelado' : 'Modelled'}</h3>
            <p>
              {es
                ? 'Los factores de roca, recuperados de predicciones publicadas o predichos desde el módulo; la forma de las curvas, que ninguna curva medida valida aquí; y los modelos aprendidos, reproducidos con sus parámetros publicados.'
                : 'The rock factors, recovered from published predictions or predicted from the modulus; the shape of the curves, which no measured curve validates here; and the learned models, reproduced with their published parameters.'}
            </p>
          </div>
          <div>
            <h3>{es ? 'Ausente' : 'Absent'}</h3>
            <p>
              {es
                ? 'Simulación mecanicista por elementos discretos o modelos híbridos, detonación no ideal, proyección de rocas, vibración y modelo de conminución aguas abajo. La secuencia de iniciación se dibuja pero no entra en ninguna predicción.'
                : 'Mechanistic simulation by discrete elements or hybrid stress models, non-ideal detonation, flyrock, vibration and a downstream comminution model. The initiation sequence is drawn but enters no prediction.'}
            </p>
          </div>
        </div>
        <Callout variant="honest" title={es ? 'Lo que no se reproduce, y por qué' : 'What is not reproduced, and why'}>
          {es
            ? 'Un híbrido de 2025 que combina una red convolucional, una máquina de vectores de soporte por mínimos cuadrados y un optimizador tipo Newton-Raphson reporta cifras fuertes sobre un superconjunto de este corpus. No se reproduce porque la regla de actualización del optimizador no se puede transcribir con confianza desde la copia disponible; se cita con sus cifras, no como un modelo de este producto. Las constantes que ninguna fuente imprime, como el factor de tiempo del modelo de Kuznetsov modificado o las de la rama de finos, se exponen como parámetros del usuario.'
            : 'A 2025 hybrid combining a convolutional network, a least-squares support-vector machine and a Newton-Raphson-based optimiser reports strong figures on a superset of this corpus. It is not reproduced, because the optimiser’s update rule cannot be transcribed with confidence from the copy available; it is cited with its figures, not as a model of this product. Constants that no source prints, such as the timing factor of the modified Kuznetsov model or those of the fines branch, are exposed as user parameters.'}{' '}
          <Cite id="huan2025" />
        </Callout>
      </DocSection>
      {manuscripts().length ? (
        <div className="fr-manuscripts" data-block="manuscripts">
          <h3>{es ? 'Manuscritos' : 'Manuscripts'}</h3>
          <p>
            {es
              ? 'El informe técnico y el manuscrito de los métodos que propone este producto están publicados en Zenodo, versionados con sus lanzamientos; cada título lleva a su registro de concepto, que siempre resuelve a la versión vigente. Los títulos son los de la publicación y van en inglés.'
              : 'The technical report and the manuscript of the methods this product proposes are published on Zenodo, versioned with its releases; each title links to its concept record, which always resolves to the current version. The titles are the publication titles.'}
          </p>
          <ul className="fr-list">
            {manuscripts().map((m) => (
              <li key={m.doi}>
                <a href={m.url} lang="en" rel="noopener noreferrer">{m.title}</a>{' '}
                <span className="fr-fine">({m.doi})</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}

/**
 * The methods this product proposes, counted from the artifact (the third in two forms), right after the problem they answer: what each does, its model, the verdict the
 * artifact writes on its declared criterion, and links to its method topic, its verdict on Benchmark and its manuscript. The
 * statements are the artifact's own, in both languages; nothing here is typed.
 */
function ProposedSection({ benchmark }: { benchmark: BenchmarkArtifact | null | undefined }) {
  const es = useShellLang() === 'es';
  const lang = es ? 'es' : 'en';
  const pm = benchmark?.verdict.proposed_methods;
  const nMethods = proposedMethodCount(benchmark);
  const statement = (id: 'pooled-rock-factor' | 'site-centred-residual' | 'shrunk-anchor' | 'shrunk-anchor-transfer' | 'shrunk-anchor-calibration' | 'scale-free-anchor' | 'shrunk-anchor-imputed' | typeof PREDICTIVE_ID): string => {
    const v = pm?.[id];
    return v && 'statement' in v ? nameArms(v.statement[lang], lang) : notAvailable();
  };
  const manuscript = manuscripts().find((m) => m.kind !== 'technical-report');
  const links = (
    <p className="fr-proposed-links">
      <Link to={topicPath('/methodology', 'pooling')}>{es ? 'El método, término a término' : 'The method, term by term'}</Link>
      {' · '}
      <Link to={topicPath('/benchmark', 'verdict')}>{es ? 'Los veredictos, cláusula a cláusula' : 'The verdicts, clause by clause'}</Link>
      {' · '}
      <Link to={topicPath('/experiments', 'transfer')}>{es ? 'La curva con voladuras reveladas' : 'The curve with blasts revealed'}</Link>
      {manuscript ? (
        <>
          {' · '}
          {es ? 'El manuscrito: ' : 'The manuscript: '}
          <a href={manuscript.url} lang="en" rel="noopener noreferrer">{manuscript.title}</a>
        </>
      ) : null}
    </p>
  );
  return (
    <DocSection title={{ en: `The ${countWord(nMethods, 'en')} methods this product proposes`, es: `Los ${countWord(nMethods, 'es')} métodos que propone este producto` }} refs={SECTION_REFS['intro-methods']}>
      <p>
        {es
          ? `Los demás predictores de este sitio son métodos publicados por otros, reproducidos. Este producto propone además ${countWord(nMethods, 'es')} métodos propios, el tercero en dos formas, para la pregunta que el benchmark deja abierta, una mina que ningún modelo ha visto. Todos están implementados en el motor blastfrag y se juzgan con un criterio que cada uno declaró como datos; todos menos los dos últimos corren en los tres protocolos junto a los demás predictores, y los dos últimos, que piden voladuras medidas de la mina, tuvieron cada uno una prueba propia en minas fuera del corpus; los dos primeros entregan además un intervalo del 90 por ciento y declararon su criterio antes de su primera corrida puntuada, y las anclas de Kuznetsov, la tercera, la cuarta y la quinta, el suyo después de la exploración que las encontró, por lo que su resguardo es el protocolo anidado. Una prueba fija el resumen criptográfico de cada declaración, así que un umbral editado después hace fallar el conjunto de pruebas.`
          : `The other predictors on this site are methods published by others, reproduced. This product also proposes ${countWord(nMethods, 'en')} methods of its own, the third in two forms, for the question the benchmark leaves open, a mine no model has seen. All are implemented in the engine blastfrag and are judged by a criterion each declared as data; all but the last two run in the three protocols beside the other arms, and the last two, which ask for measured blasts of the mine, each had a test of its own on mines outside the corpus; the first two also return a 90 percent interval and declared theirs before their first scored run, and the Kuznetsov anchors, the third, the fourth and the fifth, declared theirs after the exploration that found each, so their guard is the nested protocol. A test pins the hash of each declaration, so a threshold edited afterward fails the suite.`}{' '}
        <Cite id="gelman2006" />
      </p>
      <div className="fr-scope-grid fr-proposed" data-block="proposed-methods">
        <div data-method="shrunk-anchor">
          <h3>{es ? 'El ancla de Kuznetsov contraída' : 'The shrunk Kuznetsov anchor'}</h3>
          <p>
            {es
              ? 'Conserva de la ecuación de Kuznetsov lo que acierta, el nivel de cada mina, y reemplaza lo que no acierta, el sentido dentro de una mina. El factor de roca entra solo en el nivel del sitio, la media sobre sus voladuras del logaritmo del factor más el término de diseño; dentro del sitio el tamaño responde al tamaño de bloque in situ y a la razón altura de banco a bordo mediante pendientes ajustadas dentro de los sitios, y la predicción se contrae hacia la media global con un peso elegido dentro de los sitios de entrenamiento de cada pliegue. Tiene dos formas: con el factor de roca publicado del sitio, que le da algo del sitio objetivo que los predictores ajustados nunca reciben, y con el factor predicho desde el módulo de Young, que no lee del sitio nada más allá de sus datos de entrada.'
              : 'It keeps what the Kuznetsov equation gets right, the level of each mine, and replaces what it gets wrong, the direction inside a mine. The rock factor enters only the level of the site, the mean over its blasts of the logarithm of the factor plus the design term; inside the site the size responds to the in-situ block size and the bench-to-burden ratio through slopes fitted within sites, and the prediction is shrunk toward the grand mean by a weight chosen inside the training sites of each fold. It has two forms: with the site’s published rock factor, which gives it something of the target site that the fitted arms never get, and with the rock factor predicted from Young’s modulus, which reads nothing of the target site beyond its inputs.'}{' '}
            <Cite id="kuznetsov1973" />
          </p>
          <Equation
            tex={String.raw`\ln\hat x_{50,i}=(1-w)\Big(\overline{\ln A_j+\ln k}_{\,j}+\boldsymbol\gamma^{\top}(\mathbf z_i-\bar{\mathbf z}_j)\Big)+w\,\bar m,\qquad \mathbf z=(\ln X_B,\ \ln H/B)`}
            caption={es ? 'La barra sobre el nivel es la media sobre las voladuras del sitio j; γ son pendientes dentro del sitio, z̄_j la media de las entradas del diseño planificado de su propio sitio, que se conoce antes de la voladura, m̄ la media global de las medias de los sitios y w el peso de la contracción. El tamaño se limita al bloque in situ.' : 'The bar over the level is the mean over the blasts of site j; γ are within-site slopes, z̄_j the mean of the inputs of the planned design of its own site, which is known before the blast, m̄ the grand mean of the site means and w the weight of the shrinkage. The size is capped at the in-situ block.'}
          />
          <p className="fr-proposed-verdict">{statement('shrunk-anchor')}</p>
          <div data-method="shrunk-anchor-transfer">
            <p className="fr-proposed-verdict">{statement('shrunk-anchor-transfer')}</p>
          </div>
          <div data-method="shrunk-anchor-calibration">
            <h4>{es ? 'Calibración de una mina nueva con sus primeras voladuras' : 'Calibrating a new mine with its first blasts'}</h4>
            <p>
              {es
                ? 'Una mina que ya disparó y midió unas pocas voladuras sabe más que sus entradas. La calibración mueve el nivel del ancla con esas voladuras, en proporción a cuánto dicen k voladuras frente a cuánto puede alejarse el nivel de un sitio nuevo de la predicción, sin que las voladuras reveladas entren al ajuste.'
                : 'A mine that has already fired and measured a few blasts knows more than its inputs. The calibration moves the anchor’s level with those blasts, in proportion to how much k blasts say against how far the level of a new site can sit from the prediction, without the revealed blasts entering the fit.'}
            </p>
            <p className="fr-proposed-verdict">{statement('shrunk-anchor-calibration')}</p>
          </div>
        </div>
        <div data-method="scale-free-anchor">
          <h3>{es ? 'El ancla de Kuznetsov sin escala' : 'The scale-free Kuznetsov anchor'}</h3>
          <p>
            {es
              ? 'Responde a las voladuras que no traen el diámetro del barreno. Con las razones del patrón fijas el tamaño medio de Kuznetsov crece como la raíz cuadrada del burden, y el burden es la razón burden a diámetro por el diámetro, así que el diámetro entra solo como una constante del sitio: el método evalúa la ecuación con un diámetro de un metro, reemplaza la constante desconocida por una aprendida sobre los sitios de entrenamiento, suma el tamaño de bloque in situ como segunda escala de longitud y contrae ambos niveles hacia la media global con pesos elegidos por dejar un sitio fuera interno. Nunca lee un diámetro, así que responde Miami, que no publica ninguno, y entrega un intervalo de 90 por ciento.'
              : 'It answers the blasts that carry no hole diameter. With the pattern ratios fixed the mean Kuznetsov size grows as the square root of the burden, and the burden is the burden-to-diameter ratio times the diameter, so the diameter enters only as a constant of the site: the method evaluates the equation at a hole diameter of one metre, replaces the unknown constant by one learned over the training sites, adds the in-situ block size as a second length scale and shrinks both levels toward the grand mean by weights chosen by an inner leave-one-site-out. It never reads a diameter, so it answers Miami, which publishes none, and it returns a 90 percent interval.'}{' '}
            <Cite id="kuznetsov1973" />
          </p>
          <Equation
            tex={String.raw`\ln\hat x_{50,i}=w_d L^{d}_j+w_x L^{x}_j+(1-w_d-w_x)\,\bar m+(w_d+w_x)\,\boldsymbol\gamma^{\top}(\mathbf z_i-\bar{\mathbf z}_j),\qquad L^{d}_j=\overline{a+b\ln E+s}_{\,j}+c_d,\quad L^{x}_j=\overline{\ln X_B}_{\,j}+c_x`}
            caption={es ? 's es el logaritmo del tamaño de Kuznetsov con A = 1 y un diámetro de un metro, que depende solo de las razones y del factor de carga; a + b ln E es la recta del factor de roca; c_d y c_x son constantes aprendidas sobre los sitios de entrenamiento (c_d reemplaza al diámetro desconocido); m̄ es la media global y los pesos w_d y w_x los elige un dejar-un-sitio-fuera interno. El tamaño se limita al bloque in situ.' : 's is the logarithm of the Kuznetsov size at A = 1 and a hole diameter of one metre, which depends on the ratios and the powder factor alone; a + b ln E is the rock-factor line; c_d and c_x are constants learned over the training sites (c_d stands in for the unknown diameter); m̄ is the grand mean and the weights w_d and w_x are chosen by an inner leave-one-site-out. The size is capped at the in-situ block.'}
          />
          <p className="fr-proposed-verdict">{statement('scale-free-anchor')}</p>
          <FieldConfirmationLimit />
        </div>
        <div data-method="shrunk-anchor-imputed">
          <h3>{es ? 'El ancla de Kuznetsov contraída con diámetro imputado' : 'The shrunk Kuznetsov anchor with an imputed diameter'}</h3>
          <p>
            {es
              ? 'Pone de vuelta el único número que le falta a una voladura sin diámetro de barreno. Con las razones del patrón fijas el tamaño de Kuznetsov es el término sin escala más la mitad del logaritmo del diámetro, así que un diámetro faltante es exactamente una constante por sitio. El método la reemplaza por la media, sobre los sitios de entrenamiento que publican un diámetro, de la mitad del logaritmo del diámetro, cada sitio con peso uno, y deja que la voladura entre como cualquier otra al ancla contraída con factor desde módulo: una voladura con geometría se resuelve como antes, una sin ella, como las de Miami, se responde también y ahí manda el tamaño de bloque in situ.'
              : 'It puts back the one number a blast without a hole diameter lacks. With the pattern ratios fixed the Kuznetsov size is the scale-free term plus half the logarithm of the diameter, so a missing diameter is exactly one constant per site. The method replaces it by the mean, over the training sites that publish a diameter, of half the log diameter, each site weighing one, and lets the blast enter the modulus-factor shrunk anchor like any other: a blast with geometry is resolved as before, one without it, such as those of Miami, is answered too and there the in-situ block size binds.'}{' '}
            <Cite id="kuznetsov1973" />
          </p>
          <Equation
            tex={String.raw`\ln k_{1,i}=s_i+\tfrac12\,\overline{\ln D},\qquad \overline{\ln D}=\frac1{|\mathcal S_D|}\sum_{j\in\mathcal S_D}\ln D_j`}
            caption={es ? 's_i es el término sin escala de la voladura i (el logaritmo del tamaño de Kuznetsov con A = 1 y un diámetro de un metro); S_D son los sitios de entrenamiento que publican un diámetro D_j en metros. Ese ln k_1 reemplaza al calculado con el diámetro real solo en una voladura sin geometría absoluta, y el resto es el ancla contraída con factor desde módulo.' : 's_i is the scale-free term of blast i (the logarithm of the Kuznetsov size at A = 1 and a hole diameter of one metre); S_D are the training sites that publish a diameter D_j in metres. This ln k_1 replaces the one computed with the real diameter only for a blast without absolute geometry, and the rest is the modulus-factor shrunk anchor.'}
          />
          <p className="fr-proposed-verdict">{statement('shrunk-anchor-imputed')}</p>
          <QuarriesLimit benchmark={benchmark} es={es} />
        </div>
        <div data-method="anchor-predictive">
          <h3>{es ? 'El predictivo censurado de las anclas contraídas' : 'The censored predictive of the shrunk anchors'}</h3>
          <p>
            {es
              ? 'Las tres anclas de Kuznetsov contraídas responden ahora con una distribución y no solo con un punto. El logaritmo del tamaño medio es una t de Student centrada en el logaritmo del punto, de modo que su mediana es el punto, y censurada en el logaritmo del tamaño de bloque in situ: la masa que superaría al bloque es un átomo en el bloque. Su escala sale de dos dispersiones que el ajuste del ancla ya mide fuera del sitio, la que hay entre sitios y la de una voladura alrededor de su sitio, más la incertidumbre del propio nivel y, solo en una voladura sin diámetro de barreno, la varianza de imputarlo; los grados de libertad son reales y los da la fórmula de Welch y Satterthwaite. Ningún punto cambia, y el navegador calcula el intervalo con la misma t del motor.'
              : 'The three shrunk Kuznetsov anchors now answer with a distribution and not only a point. The logarithm of the mean size is a Student-t centred on the logarithm of the point, so its median is the point, and censored at the logarithm of the in-situ block size: the mass that would exceed the block is an atom at the block. Its scale comes from two spreads the anchor’s own fit already measures out of site, the one between sites and the one of a blast around its site, plus the uncertainty of its own level and, only on a blast without a hole diameter, the variance of imputing it; the degrees of freedom are real and follow the Welch and Satterthwaite formula. No point changes, and the browser computes the interval with the engine’s own t.'}{' '}
            <Cite id="gneiting2007" />
          </p>
          <Equation
            tex={String.raw`Y=\min\!\big(c+s\,T_\nu,\ \ln X_B\big),\qquad s^2=v_k+\frac{\tau^2}{S}+\sigma^2,\qquad \nu=\frac{s^4}{\dfrac{(v_k+\tau^2/S)^2}{S-1}+\dfrac{\sigma^4}{N-S}}`}
            caption={es ? 'c es el logaritmo del punto del ancla (desplazado por la calibración tras k voladuras reveladas), T_ν una t de Student estándar de ν grados de libertad, X_B el tamaño de bloque in situ, τ² la varianza entre sitios y σ² la de una voladura alrededor de su sitio, ambas de los errores del ajuste interno dejando un sitio fuera, S los sitios y N las filas de entrenamiento, y v_k la varianza del nivel del sitio tras k voladuras reveladas (τ² más la varianza de imputación en una voladura sin diámetro).' : 'c is the logarithm of the anchor’s point (shifted by the calibration after k revealed blasts), T_ν a standard Student-t of ν degrees of freedom, X_B the in-situ block size, τ² the between-site variance and σ² the variance of a blast around its site, both of the errors of the inner leave-one-site-out fit, S the sites and N the training rows, and v_k the variance of the site level after k revealed blasts (τ² plus the imputation variance on a blast without a diameter).'}
          />
          <p className="fr-proposed-verdict">{statement('anchor-predictive')}</p>
        </div>
        <div data-method="mine-hypotheses">
          <h3>{es ? 'Las hipótesis de mina' : 'The mine hypotheses'}</h3>
          <p>
            {es
              ? 'Responde por la próxima voladura de una mina que ya midió unas pocas, y dice qué tan segura es la respuesta según lo que esas pocas mostraron. Guarda una lista de ideas de cómo se comporta una mina, cuánto se aparta de las otras, cuánto responde al diseño, cuánto difieren dos voladuras iguales; las pondera con lo que enseñaron otras minas y las vuelve a ponderar con las voladuras medidas. Tres tamaños que coinciden angostan el intervalo y tres que difieren lo dejan ancho. Corre en la App, en el grupo Diseño, con las voladuras de quien lee.'
              : 'It answers for the next blast of a mine that has measured a few, and says how sure the answer is from what those few showed. It holds a list of ideas of how a mine behaves, how far it sits from the others, how much it answers to the design, how much two like blasts differ; it weighs them by what other mines taught it and weighs them again with the measured blasts. Three sizes that agree narrow the interval and three that differ keep it wide. It runs in the App, in the Design group, on the reader’s own blasts.'}{' '}
            <Cite id="kuznetsov1973" />
          </p>
          <Equation
            tex={String.raw`w^{(h)}\propto\pi^{(h)}\,\mathcal N\!\big(\mathbf y_R;\,F_R\boldsymbol\beta,\,C^{(h)}_{RR}\big),\qquad p(\ln x_{50,*})=\sum_h w^{(h)}\,\mathcal N\!\big(\mu^{(h)},v^{(h)}\big)`}
            caption={es ? 'π es el peso que las otras minas dan a la hipótesis h, y_R los logaritmos de los tamaños medidos, F_R β lo que se espera de ellos y C su covarianza bajo h; w es el peso después de las voladuras medidas, y la respuesta es la mezcla de lo que predice cada hipótesis para la voladura planificada, con media μ y varianza v.' : 'π is the weight the other mines give hypothesis h, y_R the logs of the measured sizes, F_R β what is expected of them and C their covariance under h; w is the weight after the measured blasts, and the answer is the mixture of what each hypothesis predicts for the planned blast, with mean μ and variance v.'}
          />
          <p className="fr-proposed-verdict">{benchmark?.mine_hypotheses ? testStatement(benchmark.mine_hypotheses, lang) : notAvailable()}</p>
        </div>
        <div data-method="share-passing">
          <h3>{es ? 'El porcentaje bajo un tamaño' : 'The percent under one size'}</h3>
          <p>
            {es
              ? 'Responde a la mina que no mide un tamaño medio sino un solo número por voladura, el porcentaje de la pila que admite su chancadora o su equipo de carga. Convierte ese porcentaje en un tamaño medio con la dispersión promedio de las curvas de otras minas, pregunta a las hipótesis de mina y convierte la respuesta de vuelta: el porcentaje que dará la próxima voladura, su intervalo y la probabilidad de alcanzar una meta. Como una sola cifra no dice qué tan empinada es la curva, el intervalo se ensancha en lo que varía esa dispersión. Corre en la App, en la misma vista que las hipótesis de mina.'
              : 'It answers the mine that measures no mean size but one number per blast, the percent of the pile its crusher or its loader takes. It turns that percent into a mean size with the average spread of the curves of other mines, asks the mine hypotheses, and turns the answer back: the percent the next blast will give, its interval and the chance of reaching a target. Because one number does not say how steep the curve is, the interval is widened by what that spread varies. It runs in the App, in the same view as the mine hypotheses.'}{' '}
            <Cite id="kuznetsov1973" />
          </p>
          <Equation
            tex={String.raw`\begin{gathered}\ln x_{50}=\ln s-\psi\,g(p)\\[4pt] g(p)=\ln\frac{-\ln(1-p)}{\ln 2}\\[4pt] v^{(h)}_{\text{answer}}=v^{(h)}\\ {}+\big(\sigma_b^2+\sigma_w^2\big)\,g(\hat p)^2\end{gathered}`}
            caption={es ? 'p es la parte de la pila bajo el tamaño s y ψ la dispersión de la curva, la media de las otras minas; la varianza v de cada hipótesis h crece en la varianza de esa dispersión entre minas, σ_b², y entre las voladuras de una mina, σ_w², por el cuadrado de g en la parte predicha.' : 'p is the share of the pile under the size s and ψ the spread of the curve, the mean of the other mines; the variance v of each hypothesis h grows by the variance of that spread between mines, σ_b², and between the blasts of one mine, σ_w², times the square of g at the predicted share.'}
          />
          <p className="fr-proposed-verdict">{benchmark?.share_passing ? shareStatement(benchmark.share_passing, lang) : notAvailable()}</p>
        </div>
        <div data-method="size-curve">
          <h3>{es ? 'La curva de tamaños completa' : 'The whole size curve'}</h3>
          <p>
            {es
              ? 'Responde a la mina que fotografía sus pilas y guarda la curva de cada una. Toma el tamaño medio de las hipótesis de mina y le da dos dispersiones, una para los bloques y otra para los finos, que parten de lo que muestran otras minas y se mueven hacia las curvas propias a medida que se miden: el tamaño bajo el que quedará cada porcentaje de la próxima pila, un intervalo en cada uno y la probabilidad de cumplir un tamaño. Si falta una longitud de la malla la completa con las proporciones usuales, y lo dice. Corre en la App, en la misma vista que las hipótesis de mina.'
              : 'It answers the mine that photographs its piles and keeps the curve of each one. It takes the mean size from the mine hypotheses and gives it two spreads, one for the blocks and one for the fines, which start from what other mines show and move towards the mine’s own curves as they are measured: the size every percent of the next pile will pass, an interval at each and the chance of meeting a size. Where a length of the pattern is missing it fills it from the usual proportions, and says so. It runs in the App, in the same view as the mine hypotheses.'}{' '}
            <Cite id="kuznetsov1973" />
          </p>
          <Equation
            tex={String.raw`\begin{gathered}\ln x_p=\ln x_{50}+\psi\,g(p)\\[4pt] \hat\psi=m+(\bar\psi-m)\,\frac{k\,\sigma_b^2}{k\,\sigma_b^2+\sigma_w^2}\end{gathered}`}
            caption={es ? 'x_p es el tamaño bajo el que queda la parte p de la pila, y g(p) el logaritmo de -ln(1 - p)/ln 2. La dispersión ψ, una sobre el tamaño medio y otra bajo él, parte de m, la media de las otras minas, y tras k curvas medidas se acerca a la media ψ̄ de las propias, tanto más cuanto más difieren las minas entre sí, σ_b², que las voladuras de una mina, σ_w².' : 'x_p is the size that a share p of the pile passes, and g(p) the logarithm of -ln(1 - p)/ln 2. The spread ψ, one over the mean size and one under it, starts at m, the mean of the other mines, and after k measured curves moves towards the mean ψ̄ of the mine’s own, the further the more mines differ from each other, σ_b², than the blasts of one mine, σ_w².'}
          />
          <p className="fr-proposed-verdict">{benchmark?.size_curve ? curveStatement(benchmark.size_curve, lang) : notAvailable()}</p>
        </div>
        <div data-method="pooled-rock-factor">
          <h3>{es ? 'El factor de roca parcialmente agrupado' : 'The partially pooled rock factor'}</h3>
          <p>
            {es
              ? 'Conserva la ecuación de Kuznetsov y trata los factores de roca de los sitios como una muestra de una población: el factor de cada sitio se contrae hacia una recta en el logaritmo del módulo de Young en la medida en que los datos lo justifican, la inferencia es exacta sobre una grilla, sin muestreo, y cada predicción es una distribución con su intervalo. Con k voladuras reveladas de una mina nueva, el factor de esa mina se actualiza.'
              : 'It keeps the Kuznetsov equation and treats the rock factors of the sites as a sample from a population: the factor of each site is shrunk toward a line in the logarithm of Young’s modulus by as much as the data justify, the inference is exact on a grid, with no sampling, and each prediction is a distribution with its interval. With k blasts of a new mine revealed, the factor of that mine updates.'}{' '}
            <Cite id="kuznetsov1973" />
          </p>
          <Equation
            tex={String.raw`\ln x_{50,ij}=k_{ij}+\theta_j+\varepsilon_{ij},\qquad \theta_j=a+b\ln E_j+\eta_j`}
            caption={es ? 'k_ij es el logaritmo del tamaño de Kuznetsov con A = 1 para el diseño de la voladura i en el sitio j, θ_j = ln A_j el factor del sitio y E_j su módulo; η_j ~ N(0, τ²) es la dispersión entre sitios que el módulo no explica y ε_ij ~ N(0, σ²) la dispersión dentro del sitio.' : 'k_ij is the logarithm of the Kuznetsov size at A = 1 for the design of blast i at site j, θ_j = ln A_j the factor of the site and E_j its modulus; η_j ~ N(0, τ²) is the between-site spread the modulus does not explain and ε_ij ~ N(0, σ²) the within-site scatter.'}
          />
          <p className="fr-proposed-verdict">{statement('pooled-rock-factor')}</p>
        </div>
        <div data-method="site-centred-residual">
          <h3>{es ? 'El aprendiz de residuo centrado por sitio' : 'The site-centred residual learner'}</h3>
          <p>
            {es
              ? 'Deja que un aprendiz vea solo lo que varía dentro de una mina. El tamaño es el ancla del sitio, tomada del factor agrupado, más el término de diseño de Kuznetsov, más una corrección por potenciación monótona de las seis entradas que no son el módulo, cada una centrada en la media del diseño planificado de su propio sitio, de modo que ninguna entrada puede actuar como etiqueta del sitio.'
              : 'It lets a learner see only what varies inside a mine. The size is the anchor of the site, taken from the pooled factor, plus the Kuznetsov design term, plus a monotone boosted correction of the six inputs that are not the modulus, each centred on the mean of the planned design of its own site, so that no input can act as a site label.'}{' '}
            <Cite id="friedman2001" />
          </p>
          <Equation
            tex={String.raw`\ln x_{50,ij}=\hat\theta_j+k(\text{design}_{ij})+g(\mathbf z_{ij}),\qquad \mathbf z_{ij}=\mathbf u_{ij}-\bar{\mathbf u}_j`}
            caption={es ? 'θ̂_j es la mediana posterior del factor agrupado del sitio, k el término de diseño de Kuznetsov con A = 1, g un regresor de potenciación con restricciones monótonas y z las seis entradas centradas en la media de su sitio.' : 'θ̂_j is the posterior median of the pooled factor of the site, k the Kuznetsov design term at A = 1, g a boosted regressor with monotone constraints and z the six inputs centred on the mean of their site.'}
          />
          <p className="fr-proposed-verdict">{statement('site-centred-residual')}</p>
        </div>
      </div>
      {links}
    </DocSection>
  );
}

/** How the arm that answers every design did at the quarries outside the corpus, with the link to the section. */
function QuarriesLimit({ benchmark, es }: { benchmark?: BenchmarkArtifact | null; es: boolean }) {
  const sentence = armSentence(benchmark?.external_methods, 'printed', es ? 'es' : 'en');
  return sentence ? (
    <p className="fr-proposed-verdict">
      {sentence} <Link to={topicPath('/benchmark', 'arms')}>{es ? 'Las cinco canteras, predictor por predictor' : 'The five quarries, predictor by predictor'}</Link>
    </p>
  ) : null;
}

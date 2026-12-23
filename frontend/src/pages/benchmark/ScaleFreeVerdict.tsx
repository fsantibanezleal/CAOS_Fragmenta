/**
 * The verdict of the scale-free Kuznetsov anchor (engine 0.7.0) on its declared criterion, read from the benchmark: its
 * statement and label (the artifact's own, in both languages), the figures against the comparator the engine chose, the
 * mean absolute log error on the blasts without absolute geometry (Miami), the weights of the fit on the whole corpus, the
 * result of the run with the twin of each held-out site removed, the interval coverage, and the limits: the score on the blasts
 * with geometry, where the anchor that reads the diameter is better, the cap at the in-situ block that does the work on Miami,
 * and the sealed confirmation on Granite-NE that failed. Shown on the Benchmark page and in the methodology topic of the anchor.
 */

import { useShellLang } from '@fasl-work/caos-app-shell';

import { nameArms } from '../../lib/armNames';
import type { BenchmarkArtifact } from '../../lib/contract.types';
import { isGrouped } from '../../lib/contract.types';
import { FIELD_ARM, useFieldConfirmation, useMiamiCap } from '../../lib/fieldConfirmation';
import { f, iv } from '../../lib/facts';
import { PROPOSED_ARMS, siteIntervalScore } from '../../lib/intervals';
import { notAvailable } from '../../lib/format';
import { label, tr } from './shared';

/** The id of the verdict in `verdict.proposed_methods`. */
export const SCALE_FREE_ID = FIELD_ARM;

/** The arm that reads the real hole diameter and is the better predictor where the diameter is known. */
const GEOMETRY_ARM = 'shrunk-anchor-transfer';

/** An arm's score held out by site on a row set, from the plain run and from the run with the twin of each site removed. */
function twinScores(b: BenchmarkArtifact, arm: string, support: 'all' | 'geometry') {
  const block = b.protocols['leave-one-site-out'].arms[arm];
  const plain = isGrouped(block) ? block.supports[support].score.r2_identity : null;
  const run = b.extensions?.twin_excluded?.arms[arm]?.supports[support].score.r2_identity;
  return { plain, twin: run ?? null };
}

/** The failed confirmation on a mine outside the corpus, stated as a limit, with every figure read from the baked case. */
export function FieldConfirmationLimit() {
  const lang = useShellLang();
  const t = tr(lang === 'es');
  const field = useFieldConfirmation();
  if (!field) {
    return (
      <p data-limit="field-confirmation">
        {t('The confirmation on a mine outside the corpus is computed from the baked case of that mine, which is loading.', 'La confirmación en una mina fuera del corpus se calcula del caso horneado de esa mina, que se está cargando.')}
      </p>
    );
  }
  const others = field.rows.filter((r) => r.arm !== field.anchor.arm).slice(0, 4);
  return (
    <p data-limit="field-confirmation" data-passes={field.passes ? 'yes' : 'no'}>
      <b>{field.passes ? t('The confirmation on a mine outside the corpus passed.', 'La confirmación en una mina fuera del corpus se cumplió.') : t('The confirmation on a mine outside the corpus failed.', 'La confirmación en una mina fuera del corpus no se cumplió.')}</b>{' '}
      {t(
        `It was declared in writing before the method was implemented: fitted on every corpus blast, the anchor predicts the ${field.nBlasts} blasts of ${field.site} (a mine outside the corpus, with no published rock factor and a Young's modulus below the corpus range), and it passes if its mean absolute log error is below that of the best learned arm. The anchor's is ${f(field.anchor.mae)} (signed mean ${f(field.anchor.bias)}, an underprediction) against ${f(field.bestLearned.mae)} for ${label(field.bestLearned.arm, 'en')}. Next on the list: ${others.map((r) => `${label(r.arm, 'en')} ${f(r.mae)}`).join(', ')}. The learned diameter constant stands in for a hole larger than the corpus typical and the rock-factor line is extrapolated below the corpus range of the modulus; the anchor is for records that lack the diameter, not a replacement for it. It is one site and does not decide the criterion; it is reported because it was declared.`,
        `Se declaró por escrito antes de implementar el método: ajustado con todas las voladuras del corpus, el ancla predice las ${field.nBlasts} voladuras de ${field.site} (una mina fuera del corpus, sin factor de roca publicado y con un módulo de Young bajo el rango del corpus), y se cumple si su error logarítmico absoluto medio es menor que el del mejor predictor aprendido. El del ancla es ${f(field.anchor.mae)} (media con signo ${f(field.anchor.bias)}, una subpredicción) frente a ${f(field.bestLearned.mae)} de ${label(field.bestLearned.arm, 'es')}. Siguen en la lista: ${others.map((r) => `${label(r.arm, 'es')} ${f(r.mae)}`).join(', ')}. La constante de diámetro aprendida hace las veces de una voladura mayor que la típica del corpus y la recta del factor de roca se extrapola bajo el rango del módulo del corpus; el ancla es para registros que no traen el diámetro, no un reemplazo de él. Es un solo sitio y no decide el criterio; se informa porque se declaró.`,
      )}
    </p>
  );
}

/** The verdict of the scale-free anchor with its figures and its limits. */
export function ScaleFreeVerdict({ b }: { b: BenchmarkArtifact }) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = tr(es);
  const cap = useMiamiCap();
  const v = b.verdict.proposed_methods?.[SCALE_FREE_ID];
  if (!v) {
    return <p>{notAvailable()}: {t(`the benchmark carries no verdict for ${label(SCALE_FREE_ID, 'en')}`, `el benchmark no trae un veredicto para ${label(SCALE_FREE_ID, 'es')}`)}.</p>;
  }
  if (!('statement' in v)) {
    return (
      <div data-method={SCALE_FREE_ID}>
        <h4>{label(SCALE_FREE_ID, lang)}</h4>
        <p>{v.reason[lang]}</p>
      </div>
    );
  }
  const fit = b.extensions?.scale_free_anchor?.full_corpus_fit;
  const own = twinScores(b, SCALE_FREE_ID, 'all');
  const comparator = twinScores(b, v.comparator, 'all');
  const onGeometry = twinScores(b, SCALE_FREE_ID, 'geometry');
  const reader = twinScores(b, GEOMETRY_ARM, 'geometry');
  const cover = siteIntervalScore(b, SCALE_FREE_ID, 'all');
  const geo = v.clauses.geometry_free;
  // The engine's unchanged rule picked a method of this product as the comparator: the anchor is superseded, said from the artifact.
  const successor = (PROPOSED_ARMS as readonly string[]).includes(v.comparator) ? v.comparator : null;
  return (
    <div data-method={SCALE_FREE_ID}>
      <h4>{label(SCALE_FREE_ID, lang)}</h4>
      <p>
        <b>{v.verdict_label[lang]}.</b> {nameArms(v.statement[lang], lang)}
      </p>
      <div className="fr-scroll-x">
        <table className="fr-table">
          <thead>
            <tr>
              <th>{t('comparator (the engine’s choice)', 'comparador (la elección del motor)')}</th>
              <th>{t('its score', 'su puntaje')}</th>
              <th>{t('comparator score', 'puntaje del comparador')}</th>
              <th>{t('difference', 'diferencia')}</th>
              <th>{t('site-resampled 90 percent interval of the difference', 'intervalo 90 por ciento de la diferencia por remuestreo de sitios')}</th>
              <th>{t('margin met', 'margen cumplido')}</th>
              <th>{t('interval above zero', 'intervalo sobre cero')}</th>
              <th>{t('lower error without geometry', 'menor error sin geometría')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{label(v.comparator, lang)}</td>
              <td>{f(v.score)}</td>
              <td>{f(v.comparator_score)}</td>
              <td>{f(v.difference)}</td>
              <td>{iv(v.interval_90, 2, es)}</td>
              <td className={v.clauses.score_margin.passes ? 'fr-ok' : 'fr-bad'}>{v.clauses.score_margin.passes ? t('yes', 'sí') : 'no'}</td>
              <td className={v.clauses.interval_above_zero.passes ? 'fr-ok' : 'fr-bad'}>{v.clauses.interval_above_zero.passes ? t('yes', 'sí') : 'no'}</td>
              <td className={geo.passes ? 'fr-ok' : 'fr-bad'}>{geo.passes ? t('yes', 'sí') : 'no'}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p data-limit="no-geometry">
        {t(
          `On the ${v.n_no_geometry} blasts of the sites without absolute geometry (Miami, which publishes no hole diameter) its mean absolute log error is ${f(geo.value)} against ${f(geo.comparator_value)} for ${label(v.comparator, 'en')}; every arm that reads the diameter abstains there.`,
          `En las ${v.n_no_geometry} voladuras de los sitios sin geometría absoluta (Miami, que no publica el diámetro del barreno) su error logarítmico absoluto medio es ${f(geo.value)} frente a ${f(geo.comparator_value)} de ${label(v.comparator, 'es')}; todo predictor que lee el diámetro se abstiene allí.`,
        )}{' '}
        {cap
          ? t(
              `The cap does this work, not the levels: ${cap.capped} of the ${cap.n} Miami predictions are the in-situ block size itself. What the anchor adds there is that it answers at all, capped by construction; the learned arms are not.`,
              `El tope hace este trabajo, no los niveles: ${cap.capped} de las ${cap.n} predicciones de Miami son el tamaño de bloque in situ mismo. Lo que el ancla agrega allí es que responde, limitada por construcción; los predictores aprendidos no lo están.`,
            )
          : null}
      </p>
      <p data-limit="geometry-rows">
        {t(
          `Where the diameter is known it is not the better predictor: on the blasts with resolvable geometry it scores ${f(onGeometry.plain)}, below ${f(reader.plain)} for ${label(GEOMETRY_ARM, 'en')}, which reads the real diameter. Its gain is that it answers every blast.`,
          `Donde se conoce el diámetro no es el mejor predictor: en las voladuras con geometría resoluble puntúa ${f(onGeometry.plain)}, bajo ${f(reader.plain)} de ${label(GEOMETRY_ARM, 'es')}, que lee el diámetro real. Su ganancia es que responde a todas las voladuras.`,
        )}
      </p>
      <p>
        {own.twin !== null
          ? t(
              `With the twin of each held-out site removed from training (Reocin and Reocin-UG are two views of one deposit) it scores ${f(own.twin)} over all blasts, where with the twin kept it scored ${f(own.plain)}${comparator.twin !== null ? `, against ${f(comparator.twin)} for ${label(v.comparator, 'en')}` : ''}.`,
              `Con el gemelo de cada sitio retenido fuera del entrenamiento (Reocin y Reocin-UG son dos vistas de un mismo yacimiento) puntúa ${f(own.twin)} sobre todas las voladuras, donde con el gemelo puntuaba ${f(own.plain)}${comparator.twin !== null ? `, frente a ${f(comparator.twin)} de ${label(v.comparator, 'es')}` : ''}.`,
            )
          : t('The run with the twin removed is not in this artifact.', 'La corrida sin el gemelo no está en este artefacto.')}{' '}
        {fit
          ? t(
              `Fitted on the whole corpus its weights are ${f(fit.weights.diameter_free, 1)} on the diameter-free level, ${f(fit.weights.block, 1)} on the block-size level and ${f(fit.weights.grand_mean, 1)} on the grand mean.`,
              `Ajustado sobre todo el corpus sus pesos son ${f(fit.weights.diameter_free, 1)} en el nivel sin diámetro, ${f(fit.weights.block, 1)} en el nivel del tamaño de bloque y ${f(fit.weights.grand_mean, 1)} en la media global.`,
            )
          : null}{' '}
        {cover
          ? t(
              `Its 90 percent interval covers ${f(cover.coverage_90)} of the measurements at a mine it has not seen.`,
              `Su intervalo de 90 por ciento cubre ${f(cover.coverage_90)} de las mediciones en una mina que no ha visto.`,
            )
          : null}
      </p>
      {successor ? (
        <p data-limit="superseded">
          <b>{t('Superseded.', 'Reemplazada.')}</b>{' '}
          {t(
            `The comparator the engine chose for this anchor is ${label(successor, 'en')}, another method of this product that answers every blast too, and the verdict above is computed against it: it scores ${f(v.comparator_score)} to this anchor's ${f(v.score)}. The anchor is kept, measured and stated, but ${label(successor, 'en')} is the method to use.`,
            `El comparador que eligió el motor para esta ancla es ${label(successor, 'es')}, otro método de este producto que también responde a todas las voladuras, y el veredicto de arriba se calcula frente a él: puntúa ${f(v.comparator_score)} frente a ${f(v.score)} de esta ancla. El ancla se conserva, medida y declarada, pero el método que conviene usar es ${label(successor, 'es')}.`,
          )}
        </p>
      ) : null}
      <FieldConfirmationLimit />
      <p className="fr-fine">
        {t('Declared criterion, SHA-256', 'Criterio declarado, SHA-256')}: <code className="fr-digest">{v.criterion_digest}</code>
      </p>
    </div>
  );
}

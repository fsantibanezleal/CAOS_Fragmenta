/**
 * The verdicts of the methods this product proposes, each against the criterion it declared as data (area `results`): the pooled
 * rock factor, clause by clause with its measured value and its floor, the site-centred residual learner on both row sets, and
 * the shrunk Kuznetsov anchor in its two forms against the comparator each names, with the site-resampled interval of the
 * difference and the result of the run that removes the twin of each held-out site, and the scale-free Kuznetsov anchor against
 * the comparator the engine chose, with its answer on Miami and the confirmation on a mine outside the corpus that failed, and the
 * shrunk Kuznetsov anchor with an imputed hole diameter, which supersedes it when the engine's rule picks it as the comparator, and the
 * censored predictive of the three anchors (engine 0.8.0), judged by the score of its distribution. The statements, the readings and the verdict
 * labels are the artifact's own, in its two languages; every figure is read from `verdict.proposed_methods` and `extensions`.
 * Where the artifact carries none, the section says so.
 */

import { Callout, Cite, DocSection, useShellLang } from '@fasl-work/caos-app-shell';

import { nameArms } from '../../lib/armNames';
import { SECTION_REFS } from '../../data/citations';
import type { BenchmarkArtifact } from '../../lib/contract.types';
import { f, iv } from '../../lib/facts';
import { notAvailable } from '../../lib/format';
import { isGrouped } from '../../lib/contract.types';
import { Calibration } from './Calibration';
import { label, tr } from './shared';
import { ImputedVerdict } from './ImputedVerdict';
import { MineVerdict } from './MineVerdict';
import { PredictiveVerdict } from './PredictiveVerdict';
import { ScaleFreeVerdict } from './ScaleFreeVerdict';
import { CurveVerdict } from './CurveVerdict';
import { ShareVerdict } from './ShareVerdict';

/** The two forms of the shrunk Kuznetsov anchor, in the order the page lists them (engine 0.6.0). */
const ANCHORS = ['shrunk-anchor', 'shrunk-anchor-transfer'] as const;

/** An arm's score held out by site on the blasts with geometry: from the twin-excluded run when the arm is in it, else from the plain run. */
function twinScore(b: BenchmarkArtifact, arm: string): { plain: number | null; twin: number | null } {
  const plainBlock = b.protocols['leave-one-site-out'].arms[arm];
  const plain = isGrouped(plainBlock) ? plainBlock.supports.geometry.score.r2_identity : null;
  const run = b.extensions?.twin_excluded?.arms[arm]?.supports.geometry.score.r2_identity;
  // an arm the run does not re-fit (the capped equation fits nothing) keeps its plain score
  return { plain, twin: run === undefined ? plain : run };
}

/** One shrunk-anchor verdict: its statement, the figures against its comparator, the interval and the twin-excluded result. */
function AnchorVerdict({ b, arm }: { b: BenchmarkArtifact; arm: (typeof ANCHORS)[number] }) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = tr(es);
  const v = b.verdict.proposed_methods?.[arm];
  if (!v) {
    return <p>{notAvailable()}: {t(`the benchmark carries no verdict for ${label(arm, 'en')}`, `el benchmark no trae un veredicto para ${label(arm, 'es')}`)}.</p>;
  }
  if (!('statement' in v)) {
    return (
      <>
        <h4>{label(arm, lang)}</h4>
        <p>{v.reason[lang]}</p>
      </>
    );
  }
  const own = twinScore(b, arm);
  const comparator = twinScore(b, v.comparator);
  const fit = b.extensions?.shrunk_anchor?.full_corpus_fit[arm];
  return (
    <div data-method={arm}>
      <h4>{label(arm, lang)}</h4>
      <p>
        <b>{v.verdict_label[lang]}.</b> {nameArms(v.statement[lang], lang)}
      </p>
      <div className="fr-scroll-x">
        <table className="fr-table">
          <thead>
            <tr>
              <th>{t('comparator', 'comparador')}</th>
              <th>{t('its score', 'su puntaje')}</th>
              <th>{t('comparator score', 'puntaje del comparador')}</th>
              <th>{t('difference', 'diferencia')}</th>
              <th>{t('site-resampled 90 percent interval of the difference', 'intervalo 90 por ciento de la diferencia por remuestreo de sitios')}</th>
              <th>{t('margin met', 'margen cumplido')}</th>
              <th>{t('interval above zero', 'intervalo sobre cero')}</th>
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
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        {own.twin !== null && comparator.twin !== null
          ? t(
              `With the twin of each held-out site removed from training (Reocin and Reocin-UG are two views of one deposit), it scores ${f(own.twin)} against ${f(comparator.twin)} for ${label(v.comparator, 'en')}, where with the twin kept it scored ${f(own.plain)} against ${f(comparator.plain)}.`,
              `Con el gemelo de cada sitio retenido fuera del entrenamiento (Reocin y Reocin-UG son dos vistas de un mismo yacimiento), puntúa ${f(own.twin)} frente a ${f(comparator.twin)} de ${label(v.comparator, 'es')}, donde con el gemelo puntuaba ${f(own.plain)} frente a ${f(comparator.plain)}.`,
            )
          : t('The run with the twin removed is not in this artifact.', 'La corrida sin el gemelo no está en este artefacto.')}
        {fit
          ? ' ' +
            t(
              `Fitted on the whole corpus the shrinkage toward the grand mean is ${f(fit.w, 1)}.`,
              `Ajustado sobre todo el corpus, la contracción hacia la media global es ${f(fit.w, 1)}.`,
            )
          : null}
      </p>
      <p className="fr-fine">
        {t('Declared criterion, SHA-256', 'Criterio declarado, SHA-256')}: <code className="fr-digest">{v.criterion_digest}</code>
      </p>
    </div>
  );
}

export function ProposedMethods({ b }: { b: BenchmarkArtifact }) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = tr(es);
  const pm = b.verdict.proposed_methods;
  const pooled = pm?.['pooled-rock-factor'];
  const residual = pm?.['site-centred-residual'];
  const yes = (ok: boolean) => (ok ? t('passes', 'cumple') : t('fails', 'no cumple'));
  // Miami publishes no hole diameter: the arms abstain there, and the artifact says why, in both languages.
  const miamiBlock = b.protocols['leave-one-site-out'].arms['pooled-rock-factor'];
  const miamiReason = isGrouped(miamiBlock) ? miamiBlock.per_site.Miami?.abstain_reason?.[lang] : undefined;
  return (
    <DocSection
      title={{ en: 'The methods of this product, against their declared criteria', es: 'Los métodos de este producto, frente a sus criterios declarados' }}
      area="results"
      refs={SECTION_REFS['b-methods']}
    >
      <p>
        {t(
          'Each method declared its criterion as data, and a test pins the hash of that declaration; the first two were declared before their first scored run, and the shrunk, the scale-free and the imputed-diameter Kuznetsov anchors after the exploration that found each, so their guard is the protocol: the quantities they tune are chosen inside the training sites of each fold. A threshold edited afterward changes the hash and fails the suite. The verdicts below are computed from the measured numbers and written whatever they are: a refuted method is reported as refuted and is not retuned. The first four are measured with the site held out over the blasts whose geometry can be resolved, because they need an absolute geometry; the scale-free anchor and the anchor with an imputed diameter need none and are measured over every blast, Miami included. The sixth method is not a new predictor but the interval of the three anchors, a Student-t predictive censored at the in-situ block, and it is judged by the score of its distribution, not of its point. The seventh, the mine hypotheses, asks for measured blasts of the mine it predicts, which the protocols of this benchmark give to no predictor, so it was judged by a test of its own on mines outside the corpus. The eighth, the percent under one size, puts the same question for a mine that measures only that percent, and had a second test of its own, on other mines.',
          'Cada método declaró su criterio como datos, y una prueba fija el resumen criptográfico de esa declaración; los dos primeros se declararon antes de su primera corrida puntuada, y las anclas de Kuznetsov contraída, sin escala y con diámetro imputado después de la exploración que encontró a cada una, así que su resguardo es el protocolo: las cantidades que ajustan se eligen dentro de los sitios de entrenamiento de cada pliegue. Un umbral editado después cambia el resumen y hace fallar el conjunto de pruebas. Los veredictos de abajo se calculan con los números medidos y se escriben sean cuales sean: un método refutado se informa como refutado y no se reajusta. Los cuatro primeros se miden con el sitio excluido sobre las voladuras cuya geometría se puede resolver, porque necesitan una geometría absoluta; el ancla sin escala y el ancla con diámetro imputado no necesitan ninguna y se miden sobre todas las voladuras, Miami incluido. El sexto método no es un predictor nuevo sino el intervalo de las tres anclas, un predictivo t de Student censurado en el bloque in situ, y se juzga por la puntuación de su distribución, no por la de su punto. El séptimo, las hipótesis de mina, pide voladuras medidas de la mina que predice, que los protocolos de este benchmark no dan a ningún predictor, así que se juzgó con una prueba propia en minas fuera del corpus. El octavo, el porcentaje bajo un tamaño, hace la misma pregunta para una mina que mide solo ese porcentaje, y tuvo una segunda prueba propia, en otras minas.',
        )}{' '}
        <Cite id="gelman2006" />
      </p>
      {pm ? (
        <>
          {ANCHORS.map((arm) => (
            <AnchorVerdict key={arm} b={b} arm={arm} />
          ))}
          <Calibration b={b} />
          <ScaleFreeVerdict b={b} />
          <ImputedVerdict b={b} />
          <PredictiveVerdict b={b} />
          <MineVerdict b={b} />
          <ShareVerdict b={b} />
          <CurveVerdict b={b} />
          {pooled ? (
            <>
              <h4>{label('pooled-rock-factor', lang)}</h4>
              {pooled.verdict === 'not evaluated' ? (
                <p>{pooled.reason[lang]}</p>
              ) : (
                <>
                  <p>
                    <b>{pooled.verdict_label[lang]}.</b> {nameArms(pooled.statement[lang], lang)}
                  </p>
                  <div className="fr-scroll-x">
                    <table className="fr-table">
                      <thead>
                        <tr>
                          <th>{t('clause', 'cláusula')}</th>
                          <th>{t('measured', 'medido')}</th>
                          <th>{t('threshold', 'umbral')}</th>
                          <th>{t('result', 'resultado')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>{t('coverage of the 90 percent interval', 'cobertura del intervalo del 90 por ciento')}</td>
                          <td>{f(pooled.clauses.coverage_90.value)}</td>
                          <td>{t('at least', 'al menos')} {f(pooled.clauses.coverage_90.floor, 2)}</td>
                          <td className={pooled.clauses.coverage_90.passes ? 'fr-ok' : 'fr-bad'}>{yes(pooled.clauses.coverage_90.passes)}</td>
                        </tr>
                        <tr>
                          <td>{t('score with no blast of the site revealed', 'puntaje sin ninguna voladura del sitio revelada')}</td>
                          <td>{f(pooled.clauses.k0_score.value)}</td>
                          <td>{t('at least', 'al menos')} {f(pooled.clauses.k0_score.floor)}</td>
                          <td className={pooled.clauses.k0_score.passes ? 'fr-ok' : 'fr-bad'}>{yes(pooled.clauses.k0_score.passes)}</td>
                        </tr>
                        <tr>
                          <td>
                            {t('gain at three revealed blasts, in median site error', 'ganancia con tres voladuras reveladas, en error mediano por sitio')}
                            <span className="fr-fine">
                              {' '}
                              ({f(pooled.clauses.k3_gain.k3_median_site_mae_log)} {t('against', 'frente a')} {f(pooled.clauses.k3_gain.transfer_k0_median_site_mae_log)})
                            </span>
                          </td>
                          <td>{f(pooled.clauses.k3_gain.value)}</td>
                          <td>{t('at least', 'al menos')} {f(pooled.clauses.k3_gain.floor, 2)}</td>
                          <td className={pooled.clauses.k3_gain.passes ? 'fr-ok' : 'fr-bad'}>{yes(pooled.clauses.k3_gain.passes)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <p className="fr-fine">
                    {t('Declared criterion, SHA-256', 'Criterio declarado, SHA-256')}: <code className="fr-digest">{pooled.criterion_digest}</code>
                  </p>
                </>
              )}
            </>
          ) : (
            <p>{notAvailable()}: {t('the benchmark carries no verdict for the pooled rock factor', 'el benchmark no trae un veredicto para el factor de roca agrupado')}.</p>
          )}
          {residual && !('supports' in residual) ? (
            <>
              <h4>{label('site-centred-residual', lang)}</h4>
              <p>{residual.reason[lang]}</p>
            </>
          ) : residual ? (
            <>
              <h4>{label('site-centred-residual', lang)}</h4>
              <p>
                <b>{residual.verdict_label[lang]}.</b> {nameArms(residual.statement[lang], lang)}
              </p>
              <div className="fr-scroll-x">
                <table className="fr-table">
                  <thead>
                    <tr>
                      <th>{t('row set', 'conjunto de filas')}</th>
                      <th>{t('its score', 'su puntaje')}</th>
                      <th>{t('best Kuznetsov arm on the same blasts', 'mejor predictor de Kuznetsov sobre las mismas voladuras')}</th>
                      <th>{t('difference', 'diferencia')}</th>
                      <th>{t('site-resampled 95 percent interval of the difference', 'intervalo 95 por ciento de la diferencia por remuestreo de sitios')}</th>
                      <th>{t('margin met', 'margen cumplido')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(['all', 'geometry'] as const).map((key) => {
                      const s = residual.supports[key];
                      return (
                        <tr key={key}>
                          <td>{key === 'all' ? t('every blast', 'todas las voladuras') : t('blasts with geometry', 'voladuras con geometría')}</td>
                          {s.evaluated ? (
                            <>
                              <td>{f(s.score)}</td>
                              <td>
                                {label(s.best_family_arm, lang)}: {f(s.best_family_score)}
                              </td>
                              <td>{f(s.difference)}</td>
                              <td>{iv(s.interval_95, 2, es)}</td>
                              <td className={s.margin_met ? 'fr-ok' : 'fr-bad'}>{s.margin_met ? t('yes', 'sí') : 'no'}</td>
                            </>
                          ) : (
                            <td colSpan={5}>{t('not evaluated on this row set', 'no se evaluó sobre este conjunto de filas')}</td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {residual.supports.all.evaluated ? <p>{nameArms(residual.supports.all.reading[lang], lang)}</p> : null}
              <p className="fr-fine">
                {t('Declared criterion, SHA-256', 'Criterio declarado, SHA-256')}: <code className="fr-digest">{residual.criterion_digest}</code>
              </p>
            </>
          ) : (
            <p>{notAvailable()}: {t('the benchmark carries no verdict for the site-centred residual learner', 'el benchmark no trae un veredicto para el aprendiz de residuo centrado por sitio')}.</p>
          )}
        </>
      ) : (
        <p>
          {notAvailable()}: {t('this benchmark carries no verdict for the methods of this product (an artifact written before engine 0.5.0)', 'este benchmark no trae un veredicto para los métodos de este producto (un artefacto escrito antes del motor 0.5.0)')}.
        </p>
      )}
      <Callout variant="note" title={t('Where the methods abstain', 'Dónde se abstienen los métodos')}>
        {miamiReason
          ? t(`Miami: ${miamiReason.replace(/\.?$/, '.')} The scale-free Kuznetsov anchor and the anchor with an imputed diameter need no hole diameter and answer there.`, `Miami: ${miamiReason.replace(/\.?$/, '.')} El ancla de Kuznetsov sin escala y el ancla con diámetro imputado no necesitan el diámetro del barreno y responden allí.`)
          : t('Every method here but the scale-free anchor and the anchor with an imputed diameter answers only where the absolute geometry of the pattern can be resolved; the benchmark gives no reason for an abstention it did not record.', 'Todos los métodos de aquí salvo el ancla sin escala y el ancla con diámetro imputado responden solo donde se puede resolver la geometría absoluta del patrón; el benchmark no da razón para una abstención que no registró.')}
      </Callout>
    </DocSection>
  );
}

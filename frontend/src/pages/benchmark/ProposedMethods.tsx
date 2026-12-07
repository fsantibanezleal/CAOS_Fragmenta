/**
 * The verdicts of the two methods this product proposes, each against the criterion it declared as data before its first scored
 * run (area `results`): the pooled rock factor, clause by clause with its measured value and its floor, and the site-centred
 * residual learner on both row sets. The statements, the readings and the verdict labels are the artifact's own, in its two
 * languages; every figure is read from `verdict.proposed_methods`. Where the artifact carries none, the section says so.
 */

import { Callout, Cite, DocSection, useShellLang } from '@fasl-work/caos-app-shell';

import { SECTION_REFS } from '../../data/citations';
import type { BenchmarkArtifact } from '../../lib/contract.types';
import { f, iv } from '../../lib/facts';
import { notAvailable } from '../../lib/format';
import { isGrouped } from '../../lib/contract.types';
import { label, tr } from './shared';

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
      title={{ en: 'The two methods of this product, against their declared criteria', es: 'Los dos métodos de este producto, frente a sus criterios declarados' }}
      area="results"
      refs={SECTION_REFS['b-methods']}
    >
      <p>
        {t(
          'Each method declared its criterion as data, and a test pins the hash of that declaration, before its first scored run; a threshold edited afterward changes the hash and fails the suite. Both verdicts below are computed from the measured numbers and written whatever they are: a refuted method is reported as refuted and is not retuned. They are measured with the site held out, over the blasts whose geometry can be resolved, because both methods need an absolute geometry.',
          'Cada método declaró su criterio como datos, y una prueba fija el resumen criptográfico de esa declaración, antes de su primera corrida puntuada; un umbral editado después cambia el resumen y hace fallar el conjunto de pruebas. Los dos veredictos de abajo se calculan con los números medidos y se escriben sean cuales sean: un método refutado se informa como refutado y no se reajusta. Se miden con el sitio excluido, sobre los tiros cuya geometría se puede resolver, porque ambos métodos necesitan una geometría absoluta.',
        )}{' '}
        <Cite id="gelman2006" />
      </p>
      {pm ? (
        <>
          {pooled ? (
            <>
              <h4>{label('pooled-rock-factor', lang)}</h4>
              {pooled.verdict === 'not evaluated' ? (
                <p>{pooled.reason[lang]}</p>
              ) : (
                <>
                  <p>
                    <b>{pooled.verdict_label[lang]}.</b> {pooled.statement[lang]}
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
                          <td>{t('score with no blast of the site revealed', 'puntaje sin ningún tiro del sitio revelado')}</td>
                          <td>{f(pooled.clauses.k0_score.value)}</td>
                          <td>{t('at least', 'al menos')} {f(pooled.clauses.k0_score.floor)}</td>
                          <td className={pooled.clauses.k0_score.passes ? 'fr-ok' : 'fr-bad'}>{yes(pooled.clauses.k0_score.passes)}</td>
                        </tr>
                        <tr>
                          <td>
                            {t('gain at three revealed blasts, in median site error', 'ganancia con tres tiros revelados, en error mediano por sitio')}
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
                <b>{residual.verdict_label[lang]}.</b> {residual.statement[lang]}
              </p>
              <div className="fr-scroll-x">
                <table className="fr-table">
                  <thead>
                    <tr>
                      <th>{t('row set', 'conjunto de filas')}</th>
                      <th>{t('its score', 'su puntaje')}</th>
                      <th>{t('best Kuznetsov arm on the same blasts', 'mejor predictor de Kuznetsov sobre los mismos tiros')}</th>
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
                          <td>{key === 'all' ? t('every blast', 'todos los tiros') : t('blasts with geometry', 'tiros con geometría')}</td>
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
              {residual.supports.all.evaluated ? <p>{residual.supports.all.reading[lang]}</p> : null}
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
          {notAvailable()}: {t('this benchmark carries no verdict for the two methods of this product (an artifact written before engine 0.5.0)', 'este benchmark no trae un veredicto para los dos métodos de este producto (un artefacto escrito antes del motor 0.5.0)')}.
        </p>
      )}
      <Callout variant="note" title={t('Where the two methods abstain', 'Dónde se abstienen los dos métodos')}>
        {miamiReason
          ? t(`Miami: ${miamiReason}`, `Miami: ${miamiReason}`)
          : t('Both methods answer only where the absolute geometry of the pattern can be resolved; the benchmark gives no reason for an abstention it did not record.', 'Ambos métodos responden solo donde se puede resolver la geometría absoluta del patrón; el benchmark no da razón para una abstención que no registró.')}
      </Callout>
    </DocSection>
  );
}

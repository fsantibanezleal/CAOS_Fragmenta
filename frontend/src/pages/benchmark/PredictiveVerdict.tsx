/**
 * The outcome of the censored predictive of the three shrunk anchors (engine 0.8.0) on its declared criterion, read from the
 * benchmark: the statement and label the artifact carries in both languages, the figures against the comparator the engine's rule
 * chose, the three clauses with their measured values and floors, the coverage and the width of the 90 percent intervals by number of
 * revealed blasts, the interval score against quantile boosting, the coverage by site at zero revealed blasts (computed from the
 * intervals and the measured sizes), and where the gain sits. Shown on the Benchmark page and in the methodology topic of the method.
 * The comparator, the outcome and every figure are read from the artifact; a planted outcome changes the text.
 */

import { useShellLang } from '@fasl-work/caos-app-shell';

import { nameArms } from '../../lib/armNames';
import type { BenchmarkArtifact } from '../../lib/contract.types';
import { f, iv } from '../../lib/facts';
import { notAvailable } from '../../lib/format';
import { PREDICTIVE_ARM, PREDICTIVE_ID, gainSplit, shotRows, siteCoverage } from '../../lib/predictive';
import { label, tr } from './shared';

/** The outcome of the censored predictive with its figures and its limits. */
export function PredictiveVerdict({ b }: { b: BenchmarkArtifact }) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = tr(es);
  const v = b.verdict.proposed_methods?.[PREDICTIVE_ID];
  if (!v) {
    return <p>{notAvailable()}: {t('the benchmark carries no outcome for the censored predictive of the shrunk anchors', 'el benchmark no trae un resultado para el predictivo censurado de las anclas contraídas')}.</p>;
  }
  const title = t('The censored predictive of the shrunk anchors', 'El predictivo censurado de las anclas contraídas');
  if (!('statement' in v)) {
    return (
      <div data-method={PREDICTIVE_ID}>
        <h4>{title}</h4>
        <p>{v.reason[lang]}</p>
      </div>
    );
  }
  const ext = b.extensions?.anchor_predictive ?? null;
  const rows = ext ? shotRows(ext) : [];
  const sites = siteCoverage(b);
  const split = ext ? gainSplit(b, ext) : null;
  const floor = v.clauses.coverage_floor_k0_and_k3.floor;
  const yes = (ok: boolean) => (ok ? t('passes', 'cumple') : t('fails', 'no cumple'));
  const crps = v.clauses.crps_margin_and_interval_both_runs;
  const below = v.clauses.below_pooled_at_k3;
  const cov = v.clauses.coverage_floor_k0_and_k3;
  const interval = ext?.interval_score ?? null;
  return (
    <div data-method={PREDICTIVE_ID} data-outcome={v.verdict}>
      <h4>{title}</h4>
      <p>
        <b>{v.verdict_label[lang]}.</b> {nameArms(v.statement[lang], lang)}
      </p>
      <div className="fr-scroll-x">
        <table className="fr-table">
          <thead>
            <tr>
              <th>{t('run', 'corrida')}</th>
              <th>{t('comparator (the engine’s choice)', 'comparador (la elección del motor)')}</th>
              <th>{t('anchor, mean CRPS', 'ancla, CRPS medio')}</th>
              <th>{t('comparator, mean CRPS', 'comparador, CRPS medio')}</th>
              <th>{t('difference', 'diferencia')}</th>
              <th>{t('site-resampled 90 percent interval of the difference', 'intervalo 90 por ciento de la diferencia por remuestreo de sitios')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('each site held out', 'cada sitio retenido')}</td>
              <td>{label(v.comparator, lang)}</td>
              <td>{f(v.score, 4)}</td>
              <td>{f(v.comparator_score, 4)}</td>
              <td>{f(v.difference, 4)}</td>
              <td className={v.interval_90[1] < 0 ? 'fr-ok' : 'fr-bad'}>{iv(v.interval_90, 4, es)}</td>
            </tr>
            <tr>
              <td>{t('twin of each site removed', 'gemelo de cada sitio retirado')}</td>
              <td>{label(v.comparator, lang)}</td>
              <td>{f(ext?.twin_score, 4)}</td>
              <td>{f(ext?.twin_comparator_score, 4)}</td>
              <td>{f(v.twin_difference, 4)}</td>
              <td className={v.twin_interval_90 && v.twin_interval_90[1] < 0 ? 'fr-ok' : 'fr-bad'}>{iv(v.twin_interval_90, 4, es)}</td>
            </tr>
          </tbody>
        </table>
      </div>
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
              <td>{t('score gain over the comparator, and an interval below zero in both runs', 'ganancia de puntaje sobre el comparador, y un intervalo bajo cero en ambas corridas')}</td>
              <td>
                {f(-crps.value, 4)} ({t('upper ends', 'extremos superiores')} {f(crps.high, 4)} {t('and', 'y')} {f(crps.twin_high, 4)})
              </td>
              <td>{t('at least', 'al menos')} {f(crps.floor, 2)} {t('lower, and both below zero', 'menor, y ambos bajo cero')}</td>
              <td className={crps.passes ? 'fr-ok' : 'fr-bad'}>{yes(crps.passes)}</td>
            </tr>
            <tr>
              <td>{t('coverage of the 90 percent interval, with no blast revealed and with three', 'cobertura del intervalo de 90 por ciento, sin ninguna voladura revelada y con tres')}</td>
              <td>{f(cov.k0)} {t('and', 'y')} {f(cov.k3)}</td>
              <td>{t('at least', 'al menos')} {f(cov.floor, 2)} {t('at both', 'en ambos')}</td>
              <td className={cov.passes ? 'fr-ok' : 'fr-bad'}>{yes(cov.passes)}</td>
            </tr>
            <tr>
              <td>{t('score against the pooled rock factor at three revealed blasts, blasts with a hole diameter', 'puntaje frente al factor de roca agrupado con tres voladuras reveladas, voladuras con diámetro')}</td>
              <td>{f(v.k3_geometry_score, 4)} {t('against', 'frente a')} {f(v.k3_pooled_score, 4)}</td>
              <td>{t('at least', 'al menos')} {f(below.floor, 2)} {t('lower', 'menor')}</td>
              <td className={below.passes ? 'fr-ok' : 'fr-bad'}>{yes(below.passes)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      {rows.length ? (
        <div className="fr-scroll-x" data-table="predictive-by-k">
          <table className="fr-table">
            <caption>{t('The 90 percent intervals by number of revealed blasts of the new mine (median over the seeded draws)', 'Los intervalos de 90 por ciento según el número de voladuras reveladas de la mina nueva (mediana sobre los sorteos con semilla)')}</caption>
            <thead>
              <tr>
                <th>{t('revealed blasts', 'voladuras reveladas')}</th>
                <th>{t('coverage, every blast', 'cobertura, todas las voladuras')}</th>
                <th>{t('mean log width, every blast', 'ancho logarítmico medio, todas las voladuras')}</th>
                <th>{t('CRPS, every blast', 'CRPS, todas las voladuras')}</th>
                <th>{t('CRPS, blasts with a hole diameter', 'CRPS, voladuras con diámetro')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.k}>
                  <td>{r.k}</td>
                  <td className={r.coverage !== null && r.coverage < floor ? 'fr-bad' : undefined}>{f(r.coverage)}</td>
                  <td>{f(r.width, 2)}</td>
                  <td>{f(r.crpsAll, 4)}</td>
                  <td>{f(r.crpsGeometry, 4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {interval && interval.difference !== null ? (
        <p data-limit="interval-score">
          {t(
            `Reported beside the criterion and never deciding it: the interval score of the 90 percent intervals (alpha ${f(interval.alpha, 2)}, log scale) is ${f(interval.score)} against ${f(interval.comparator_score)} for ${label(interval.comparator, 'en')}, a difference of ${f(interval.difference)}${interval.difference_interval_90 ? ` (90 percent site-resampled interval ${iv(interval.difference_interval_90, 3, false)})` : ''}.`,
            `Se informa junto al criterio y nunca lo decide: el puntaje de intervalo de los intervalos de 90 por ciento (alfa ${f(interval.alpha, 2)}, escala logarítmica) es ${f(interval.score)} frente a ${f(interval.comparator_score)} de ${label(interval.comparator, 'es')}, una diferencia de ${f(interval.difference)}${interval.difference_interval_90 ? ` (intervalo de 90 por ciento por remuestreo de sitios ${iv(interval.difference_interval_90, 3, true)})` : ''}.`,
          )}
        </p>
      ) : null}
      {sites ? (
        <div className="fr-scroll-x" data-table="predictive-by-site">
          <table className="fr-table">
            <caption>
              {t(
                `Coverage of the intervals of ${label(PREDICTIVE_ARM, 'en')} at each site held out whole, computed from the baked intervals and the measured sizes`,
                `Cobertura de los intervalos del ${label(PREDICTIVE_ARM, 'es')} en cada sitio retenido completo, calculada desde los intervalos horneados y los tamaños medidos`,
              )}
            </caption>
            <thead>
              <tr>
                <th>{t('site', 'sitio')}</th>
                <th>{t('blasts', 'voladuras')}</th>
                <th>{t('inside the interval', 'dentro del intervalo')}</th>
                <th>{t('share', 'proporción')}</th>
              </tr>
            </thead>
            <tbody>
              {sites.map((s) => (
                <tr key={s.site}>
                  <td>{s.site}</td>
                  <td>{s.n}</td>
                  <td>{s.inside}</td>
                  <td className={s.share < floor ? 'fr-bad' : 'fr-ok'}>{f(s.share, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {sites && sites.some((s) => s.share < floor) ? (
        <p data-limit="site-coverage">
          {t(
            `The pooled coverage hides where the level is wrong: ${sites.filter((s) => s.share < floor).map((s) => `${s.site} (${s.inside} of ${s.n})`).join(' and ')} fall below the floor of ${f(floor, 2)}, and every other site is at ${f(Math.min(...sites.filter((s) => s.share >= floor).map((s) => s.share)), 2)} or above. A mine like those is mispriced by the point and by the interval together.`,
            `La cobertura agrupada oculta dónde el nivel es erróneo: ${sites.filter((s) => s.share < floor).map((s) => `${s.site} (${s.inside} de ${s.n})`).join(' y ')} quedan bajo el piso de ${f(floor, 2)}, y todo otro sitio está en ${f(Math.min(...sites.filter((s) => s.share >= floor).map((s) => s.share)), 2)} o más. Una mina como esas queda mal valuada por el punto y por el intervalo a la vez.`,
          )}
        </p>
      ) : null}
      {split && split.rest ? (
        <p data-limit="gain-sits">
          {t(
            `The gain over ${label(split.comparator, 'en')} is not spread evenly: it is ${f(split.all.difference, 4)} over the ${split.all.n} blasts, ${f(split.geometry.difference, 4)} over the ${split.geometry.n} blasts with a hole diameter, and ${f(split.rest.difference, 3)} over the ${split.rest.n} blasts without one, where the imputed diameter and the cap at the in-situ block decide the answer.`,
            `La ganancia sobre ${label(split.comparator, 'es')} no se reparte parejo: es ${f(split.all.difference, 4)} sobre las ${split.all.n} voladuras, ${f(split.geometry.difference, 4)} sobre las ${split.geometry.n} voladuras con diámetro de barreno y ${f(split.rest.difference, 3)} sobre las ${split.rest.n} sin él, donde el diámetro imputado y el tope en el bloque in situ deciden la respuesta.`,
          )}
        </p>
      ) : null}
      <p className="fr-fine">
        {t('Declared criterion, SHA-256', 'Criterio declarado, SHA-256')}: <code className="fr-digest">{v.criterion_digest}</code>
      </p>
    </div>
  );
}

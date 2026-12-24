/**
 * The question of the intervals (area `question`): does an arm's 90 percent interval cover 90 percent of the blasts it did not
 * see, how wide is it, and does the partially pooled rock factor's coverage survive a change of its prior and a check against the
 * sites' own data? Every figure is read from the committed benchmark; an arm without an interval, or an artifact without the
 * pooled extension, says so.
 */

import { Callout, Cite, DocSection, Figure } from '@fasl-work/caos-app-shell';

import { EXPERIMENTS_REFS } from '../../data/citations/experiments';
import { f } from '../../lib/facts';
import { INTERVAL_ARMS, randomIntervalScore, siteIntervalScore } from '../../lib/intervals';
import { notAvailable } from '../../lib/format';
import { IntervalChart, type IntervalRow } from '../../viz/Evidence';
import { armLabel, Loading, tr, type TopicProps } from './shared';

export function Intervals({ es, b }: TopicProps) {
  const t = tr(es);
  const lang = es ? 'es' : 'en';
  const pooled = b?.extensions?.pooled_rock_factor;
  const sweep = pooled?.prior_sensitivity ?? [];
  const check = pooled?.posterior_predictive_check ?? [];
  const geo = sweep.map((r) => r.r2_identity_geometry).filter((v): v is number => v !== null);
  const cov = sweep.map((r) => r.coverage_90).filter((v): v is number => v !== null);
  const inside = check.filter((row) => row.inside).length;
  const miamiReason = b?.protocols['leave-one-site-out'].arms['pooled-rock-factor'];
  const reason = miamiReason && 'per_site' in miamiReason ? miamiReason.per_site.Miami?.abstain_reason?.[lang] : undefined;
  const pf = b ? siteIntervalScore(b, 'pooled-rock-factor', 'geometry') : null;
  const gp = b ? siteIntervalScore(b, 'gaussian-process', 'geometry') : null;
  const gpScore = gp?.r2_identity ?? null;
  const rows: IntervalRow[] = b
    ? INTERVAL_ARMS.map((arm) => {
        const all = siteIntervalScore(b, arm, 'all');
        const geometry = siteIntervalScore(b, arm, 'geometry');
        const random = randomIntervalScore(b, 'random-8020', arm);
        const dedup = randomIntervalScore(b, 'dedup-random', arm);
        return {
          id: arm,
          label: armLabel(arm, lang),
          marks: [
            { kind: 'random' as const, value: random?.coverage ?? null },
            { kind: 'dedup' as const, value: dedup?.coverage ?? null },
            { kind: 'site' as const, value: all?.coverage_90 ?? null },
            { kind: 'site-geometry' as const, value: geometry?.coverage_90 ?? null },
          ],
        };
      })
    : [];
  const labels = {
    random: t('random 80/20 draws, median', 'sorteos aleatorios 80/20, mediana'),
    dedup: t('deduplicated draws, median', 'sorteos deduplicados, mediana'),
    site: t('held out by site, every blast', 'sitio excluido, todas las voladuras'),
    'site-geometry': t('held out by site, blasts with geometry', 'sitio excluido, voladuras con geometría'),
  };
  return (
    <DocSection
      title={{ en: 'Do the intervals cover what they promise?', es: '¿Cubren los intervalos lo que prometen?' }}
      area="question"
      refs={EXPERIMENTS_REFS['e-intervals']}
    >
      <p>
        {t(
          'Four arms return a 90 percent interval with their point: the Gaussian process, quantile gradient boosting, the partially pooled rock factor and the site-centred residual learner. A point is judged by its error; an interval is judged by two numbers that pull against each other, the share of held-out blasts it contains, which should be near 0.90, and its mean width in log size, which an interval can always buy back by growing. An interval that covers 0.90 by being wide enough to hold any size is calibrated and of little use, so both are shown. The score that combines them, the continuous ranked probability score in log size, is read from the same artifact.',
          'Cuatro predictores devuelven un intervalo del 90 por ciento junto con su punto: el proceso gaussiano, el potenciado de gradiente por cuantiles, el factor de roca parcialmente agrupado y el aprendiz de residuos centrado en el sitio. Un punto se juzga por su error; un intervalo se juzga por dos números que tiran en sentidos contrarios, la parte de las voladuras retenidas que contiene, que debería estar cerca de 0,90, y su ancho medio en tamaño logarítmico, que un intervalo siempre puede comprar creciendo. Un intervalo que cubre 0,90 por ser lo bastante ancho para contener cualquier tamaño está calibrado y sirve poco, así que se muestran ambos. El puntaje que los combina, la puntuación de probabilidad ordenada continua en tamaño logarítmico, se lee del mismo artefacto.',
        )}{' '}
        <Cite id="gneiting2007" />
      </p>
      {b ? (
        <Figure
          caption={t(
            'The share of held-out blasts inside the 90 percent interval, per arm and protocol; the line is the nominal 0.90. The random draws score rows from campaigns the model trained on, so only the two site marks answer the question of a new mine.',
            'La parte de las voladuras retenidas dentro del intervalo del 90 por ciento, por predictor y protocolo; la línea es el 0,90 nominal. Los sorteos aleatorios puntúan filas de campañas con las que el modelo se entrenó, así que solo las dos marcas de sitio responden la pregunta de una mina nueva.',
          )}
        >
          <IntervalChart
            rows={rows}
            labels={labels}
            range={[0.5, 1]}
            ticks={[0.5, 0.6, 0.7, 0.8, 0.9, 1]}
            reference={0.9}
            decimals={2}
            measure={t('share of the blasts inside the 90 percent interval', 'proporción de las voladuras dentro del intervalo del 90 por ciento')}
            ariaLabel={t('Coverage of the 90 percent intervals of the four interval arms under four protocols', 'Cobertura de los intervalos del 90 por ciento de los cuatro predictores con intervalo bajo cuatro protocolos')}
          />
        </Figure>
      ) : (
        <Loading es={es} />
      )}
      {b ? (
        <div className="fr-scroll-x">
          <table className="fr-table">
            <thead>
              <tr>
                <th>{t('arm', 'predictor')}</th>
                <th>{t('blasts scored', 'voladuras puntuadas')}</th>
                <th>{t('coverage, every blast', 'cobertura, todas las voladuras')}</th>
                <th>{t('coverage, blasts with geometry', 'cobertura, voladuras con geometría')}</th>
                <th>{t('mean width in ln size', 'ancho medio en ln del tamaño')}</th>
                <th>{t('ranked probability score, ln size', 'puntuación de probabilidad ordenada, ln del tamaño')}</th>
              </tr>
            </thead>
            <tbody>
              {INTERVAL_ARMS.map((arm) => {
                const all = siteIntervalScore(b, arm, 'all');
                const geometry = siteIntervalScore(b, arm, 'geometry');
                return (
                  <tr key={arm}>
                    <td>{armLabel(arm, lang)}</td>
                    <td>{all ? f(all.n_scored, 0) : notAvailable()}</td>
                    <td>{all ? f(all.coverage_90) : notAvailable()}</td>
                    <td>{geometry ? f(geometry.coverage_90) : notAvailable()}</td>
                    <td>{geometry ? f(geometry.mean_log_width_90) : notAvailable()}</td>
                    <td>{geometry ? f(geometry.crps_ln) : notAvailable()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      <p>
        {t(
          `Read the table against the figure. The two methods that need an absolute geometry score ${f(pf?.n_scored, 0)} blasts because the Miami campaign publishes no hole diameter${reason ? `; the artifact’s own reason is: ${reason}` : ''}. The pooled factor and the residual learner share one mean width, ${f(pf?.mean_log_width_90)}, because the residual interval is the pooled factor interval moved so that its median is the point; the interval is wide, about ${f(pf?.mean_log_width_90 === null || pf?.mean_log_width_90 === undefined ? null : Math.exp(pf.mean_log_width_90), 1)} times from its lower to its upper end, and it is that width that buys the coverage.`,
          `Lea la tabla junto a la figura. Los dos métodos que necesitan una geometría absoluta puntúan ${f(pf?.n_scored, 0)} voladuras porque la campaña de Miami no publica el diámetro de perforación${reason ? `; la razón del propio artefacto es: ${reason}` : ''}. El factor agrupado y el aprendiz de residuos comparten un ancho medio, ${f(pf?.mean_log_width_90)}, porque el intervalo del residuo es el del factor agrupado movido para que su mediana sea el punto; el intervalo es ancho, unas ${f(pf?.mean_log_width_90 === null || pf?.mean_log_width_90 === undefined ? null : Math.exp(pf.mean_log_width_90), 1)} veces de su extremo inferior al superior, y es ese ancho el que compra la cobertura.`,
        )}
      </p>
      <h4>{t('Does the pooled coverage survive a change of prior?', '¿Sobrevive la cobertura agrupada a un cambio de la distribución a priori?')}</h4>
      {pooled ? (
        <>
          <p>
            {t(
              `The pooled factor puts a half-normal prior on the spread between sites. The sweep refits it with the prior scale at ${sweep.map((row) => f(row.s_tau, 2)).join(', ')} and scores it again held out by site; the coverage runs from ${f(Math.min(...cov))} to ${f(Math.max(...cov))} and the score on the blasts with geometry from ${f(Math.min(...geo))} to ${f(Math.max(...geo))}, so the verdict does not hang on the one prior the method uses.`,
              `El factor agrupado pone una distribución a priori seminormal sobre la dispersión entre sitios. El barrido lo reajusta con la escala a priori en ${sweep.map((row) => f(row.s_tau, 2)).join('; ')} y lo puntúa de nuevo con el sitio excluido; la cobertura va de ${f(Math.min(...cov))} a ${f(Math.max(...cov))} y el puntaje sobre las voladuras con geometría de ${f(Math.min(...geo))} a ${f(Math.max(...geo))}, así que el veredicto no depende de la única distribución a priori que usa el método.`,
            )}{' '}
            <Cite id="gelman2006" />
          </p>
          <div className="fr-scroll-x">
            <table className="fr-table">
              <thead>
                <tr>
                  <th>{t('prior scale on the between-site spread', 'escala a priori de la dispersión entre sitios')}</th>
                  <th>{t('posterior mean between-site spread', 'media posterior de la dispersión entre sitios')}</th>
                  <th>{t('posterior mean within-site spread', 'media posterior de la dispersión dentro del sitio')}</th>
                  <th>{t('coverage of the 90 percent interval', 'cobertura del intervalo del 90 por ciento')}</th>
                  <th>{t('ranked probability score, ln size', 'puntuación de probabilidad ordenada, ln del tamaño')}</th>
                  <th>{t('score, blasts with geometry', 'puntaje, voladuras con geometría')}</th>
                  <th>{t('median site error at three blasts', 'error del sitio mediano con tres voladuras')}</th>
                </tr>
              </thead>
              <tbody>
                {sweep.map((row) => (
                  <tr key={row.s_tau}>
                    <td>{f(row.s_tau, 2)}</td>
                    <td>{f(row.posterior_mean_tau)}</td>
                    <td>{f(row.posterior_mean_sigma)}</td>
                    <td>{f(row.coverage_90)}</td>
                    <td>{f(row.crps_ln)}</td>
                    <td>{f(row.r2_identity_geometry)}</td>
                    <td>{f(row.k3_median_site_mae_log)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h4>{t('Does the model reproduce each site’s own data?', '¿Reproduce el modelo los datos propios de cada sitio?')}</h4>
          <p>
            {t(
              `A posterior predictive check asks of each site whether the mean of its observed log deviations, drawn from the fitted model, falls inside the model’s own 90 percent interval; the probability integral transform is the quantile of the observation within that predictive distribution, and a value near 0 or 1 marks a site the model finds surprising. ${f(inside, 0)} of the ${f(check.length, 0)} sites fall inside.`,
              `Una verificación predictiva posterior pregunta de cada sitio si la media de sus desviaciones logarítmicas observadas, simulada desde el modelo ajustado, cae dentro del intervalo del 90 por ciento del propio modelo; la transformada integral de probabilidad es el cuantil de la observación dentro de esa distribución predictiva, y un valor cercano a 0 o a 1 marca un sitio que el modelo encuentra sorprendente. Caen dentro ${f(inside, 0)} de los ${f(check.length, 0)} sitios.`,
            )}{' '}
            <Cite id="gelman2006" />
          </p>
          <div className="fr-scroll-x">
            <table className="fr-table">
              <thead>
                <tr>
                  <th>{t('site', 'sitio')}</th>
                  <th>{t('blasts', 'voladuras')}</th>
                  <th>{t('observed mean deviation', 'desviación media observada')}</th>
                  <th>{t('predictive median', 'mediana predictiva')}</th>
                  <th>{t('90 percent predictive interval', 'intervalo predictivo del 90 por ciento')}</th>
                  <th>{t('probability integral transform', 'transformada integral de probabilidad')}</th>
                  <th>{t('inside', 'dentro')}</th>
                </tr>
              </thead>
              <tbody>
                {check.map((row) => (
                  <tr key={row.site}>
                    <td>{row.site}</td>
                    <td>{row.n}</td>
                    <td>{f(row.observed_mean_d)}</td>
                    <td>{f(row.predictive_median)}</td>
                    <td>{`${f(row.interval_90[0])} ${t('to', 'a')} ${f(row.interval_90[1])}`}</td>
                    <td>{f(row.pit, 2)}</td>
                    <td className={row.inside ? 'fr-ok' : 'fr-bad'}>{row.inside ? t('yes', 'sí') : t('no', 'no')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : b ? (
        <p>{t('Not available: this benchmark carries no pooled rock factor extension, so it was baked before engine 0.5.0.', 'No disponible: este benchmark no trae la extensión del factor de roca agrupado, así que se generó antes del motor 0.5.0.')}</p>
      ) : (
        <Loading es={es} />
      )}
      <Callout variant="honest" title={t('What coverage does not say', 'Lo que la cobertura no dice')}>
        {t(
          `Coverage is a share of a few dozen blasts from nine or ten campaigns, and the blasts of one campaign are not independent, so a gap of a few hundredths between two arms is not a difference this table can resolve. An interval that covers is not a point that is right: the Gaussian process covers ${f(gp?.coverage_90)} while its score held out by site is ${f(gpScore)}. And the sweep varies the prior of the pooled factor alone; the intervals of the two published methods rest on their own assumptions, which no sweep here reaches.`,
          `La cobertura es una parte de unas pocas decenas de voladuras de nueve o diez campañas, y las voladuras de una campaña no son independientes, así que una brecha de unas centésimas entre dos predictores no es una diferencia que esta tabla pueda resolver. Un intervalo que cubre no es un punto que acierta: el proceso gaussiano cubre ${f(gp?.coverage_90)} mientras su puntaje con el sitio excluido es ${f(gpScore)}. Y el barrido varía solo la distribución a priori del factor agrupado; los intervalos de los dos métodos publicados descansan en sus propios supuestos, que ningún barrido aquí alcanza.`,
        )}
      </Callout>
    </DocSection>
  );
}

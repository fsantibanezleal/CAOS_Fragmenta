/**
 * The declared test of the mine that measures only the percent of its pile under one size (engine 0.13.0,
 * docs/design/features/share-passing/ SH-013), read from the benchmark's `share_passing.test`: the two questions with their outcome
 * with mines and with clusters of mines resampled, every comparison, the error by number of measured blasts, and, apart from the
 * test and named as measured after it, what the wider interval that answers now held. Shown on the Benchmark page and in the
 * methodology part of the method. Every figure and outcome is read from the artifact; a planted outcome changes the text.
 */

import { useShellLang } from '@fasl-work/caos-app-shell';

import type { BenchmarkArtifact } from '../../lib/contract.types';
import { f, iv } from '../../lib/facts';
import { notAvailable } from '../../lib/format';
import { countryName, OUTCOME } from '../../lib/mineText';
import { points, SHARE_QUESTIONS, shareCompared, shareQuestion, shareStatement } from '../../lib/shareText';
import { tr } from './shared';

const TITLE = { en: 'The percent under one size', es: 'El porcentaje bajo un tamaño' };
const SHOWN = ['mine-hypotheses', 'mean-of-measured', 'back-solved-rock-factor', 'back-solved-rock-factor-cunningham'] as const;
const AFTER: Record<string, { en: string; es: string }> = {
  test: { en: 'the mines of the test', es: 'las minas de la prueba' },
  'open-80': { en: 'mines the method learned from, at the size 80 percent of the pile is under', es: 'minas de las que aprendió el método, al tamaño bajo el que queda el 80 por ciento de la pila' },
  'open-95': { en: 'those of them measured that far, at the size 95 percent is under', es: 'las de ellas medidas hasta allí, al tamaño bajo el que queda el 95 por ciento' },
};

/** `under` is for the methodology part: its own heading names the method and its callout carries the statement. */
export function ShareVerdict({ b, under = false }: { b: BenchmarkArtifact; under?: boolean }) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = tr(es);
  const report = b.share_passing;
  const heading = under ? t('Its declared test', 'Su prueba declarada') : TITLE[lang];
  if (!report) {
    return (
      <div data-method="share-passing">
        <h4>{heading}</h4>
        <p>
          {notAvailable()}: {t('the benchmark carries no declared test of the percent under one size', 'el benchmark no trae la prueba declarada del porcentaje bajo un tamaño')}.
        </p>
      </div>
    );
  }
  const { test } = report;
  const { test: held, on, draws, resamples, sha256 } = test.declared;
  const p = (v: number, digits = 1) => points(v, lang, digits);
  const range = (v: readonly number[], digits = 1) => iv([v[0] * 100, v[1] * 100], digits, es);
  const tone = (outcome: keyof typeof OUTCOME) => (outcome === 'supported' ? 'fr-ok' : outcome === 'refuted' ? 'fr-bad' : undefined);
  const spread = shareQuestion(test, 'predictive');
  const rule = spread.coverage_rule as number[];
  const metal = (held.deposits.altered ?? 0) + (held.deposits.iron ?? 0);
  const errors = test.by_site.map((s) => s.error['mine-hypotheses']);
  return (
    <div data-method="share-passing" data-outcomes={SHARE_QUESTIONS.map((x) => shareQuestion(test, x.id).outcome).join(' ')}>
      <h4>{heading}</h4>
      {under ? null : (
        <p>
          {t(
            'Many mines report one number per blast: the percent of the pile under the size their crusher or their loader takes. This method turns it into a mean size with the average spread of the curves of other mines, asks the mine hypotheses, and turns the answer back.',
            'Muchas minas informan un solo número por voladura: el porcentaje de la pila bajo el tamaño que admite su chancadora o su equipo de carga. Este método lo convierte en un tamaño medio con la dispersión promedio de las curvas de otras minas, pregunta a las hipótesis de mina y convierte la respuesta de vuelta.',
          )}{' '}
          {shareStatement(report, lang)}
        </p>
      )}
      <p>
        {t(
          `The method, the ${held.sites} mines from ${held.papers} papers, the two questions and the rule of each were fixed on ${on} and hashed before any percent was scored, with what the method had learned from other mines unchanged, and the test was run once. The declaration named the uncertainty as its main claim. The error is the mean absolute error, in points of percent, over the blasts not measured, averaged over ${draws} draws of the measured ones, over one, two and three of them, and then over mines. The CRPS, the continuous ranked probability score, judges the whole distribution in the same points. An interval of a difference comes from ${resamples} resamples of mines, or of the ${held.clusters} clusters they form when neighbours count as one.`,
          `El método, las ${held.sites} minas de ${held.papers} artículos, las dos preguntas y la regla de cada una se fijaron con fecha ${on} y con su resumen criptográfico antes de puntuar ningún porcentaje, sin cambiar lo que el método había aprendido de otras minas, y la prueba se corrió una vez. La declaración puso la incertidumbre como su afirmación principal. El error es el error absoluto medio, en puntos de porcentaje, sobre las voladuras no medidas, promediado sobre ${draws} sorteos de las medidas, sobre una, dos y tres de ellas, y luego sobre las minas. El CRPS, el puntaje de probabilidad ordenada continua, juzga la distribución completa en los mismos puntos. El intervalo de una diferencia sale de ${resamples} remuestreos de minas, o de los ${held.clusters} grupos que forman cuando las vecinas cuentan como una.`,
        )}{' '}
        {t('Digest of the declaration:', 'Resumen de la declaración:')} <code className="fr-digest">{sha256}</code>
      </p>
      <div className="fr-scroll-x" data-table="share-questions">
        <table className="fr-table">
          <thead>
            <tr>
              <th>{t('question', 'pregunta')}</th>
              <th>{t('outcome, mines resampled', 'resultado, remuestreando minas')}</th>
              <th>{t('outcome, clusters resampled', 'resultado, remuestreando grupos')}</th>
              <th>{t('against', 'frente a')}</th>
              <th>{t('score, points', 'puntaje, puntos')}</th>
              <th>{t('difference', 'diferencia')}</th>
              <th>{t('90 percent interval, mines', 'intervalo de 90 por ciento, minas')}</th>
              <th>{t('90 percent interval, clusters', 'intervalo de 90 por ciento, grupos')}</th>
              <th>{t('lower at', 'menor en')}</th>
            </tr>
          </thead>
          <tbody>
            {SHARE_QUESTIONS.flatMap(({ id, title }) => {
              const q = shareQuestion(test, id);
              return q.comparisons.map((c, i) => {
                const deciding = c.rule === 'interval below zero';
                const cell = (interval: readonly number[]) => (deciding ? (interval[1] < 0 ? 'fr-ok' : 'fr-bad') : undefined);
                return (
                  <tr key={`${id}-${c.method}`} data-share-question={id}>
                    {i === 0 ? (
                      <>
                        <td rowSpan={q.comparisons.length}>{title[lang]}</td>
                        <td rowSpan={q.comparisons.length} className={tone(q.outcome)} data-outcome={q.outcome}>{OUTCOME[q.outcome][lang]}</td>
                        <td rowSpan={q.comparisons.length} className={tone(q.outcome_by_cluster)} data-outcome-by-cluster={q.outcome_by_cluster}>{OUTCOME[q.outcome_by_cluster][lang]}</td>
                      </>
                    ) : null}
                    <td>{shareCompared(c.method, lang)}</td>
                    <td>{c.score === 'crps' ? 'CRPS' : t('error', 'error')}</td>
                    <td>{p(c.difference, 2)}</td>
                    <td className={cell(c.interval)}>{range(c.interval, 2)}</td>
                    <td className={cell(c.interval_by_cluster)}>{range(c.interval_by_cluster, 2)}</td>
                    <td>{c.lower_at}</td>
                  </tr>
                );
              });
            })}
          </tbody>
        </table>
      </div>
      <p>
        {t(
          `A coloured interval decides its question; against the other methods the rule asked only for a lower mean. The question on the uncertainty had one more rule, that the stated 90 percent intervals hold between ${p(rule[0], 0)} and ${p(rule[1], 0)} percent of the blasts, and they held ${p(spread.coverage as number)}.`,
          `Un intervalo en color decide su pregunta; frente a los demás métodos la regla pedía solo una media menor. La pregunta por la incertidumbre tenía una regla más, que los intervalos declarados de 90 por ciento contuvieran entre el ${p(rule[0], 0)} y el ${p(rule[1], 0)} por ciento de las voladuras, y contuvieron el ${p(spread.coverage as number)} por ciento.`,
        )}
      </p>
      <div className="fr-scroll-x" data-table="share-by-measured">
        <table className="fr-table">
          <caption>{t('Error in points of percent on the mines of the test, by number of measured blasts, and what the tested intervals held', 'Error en puntos de porcentaje en las minas de la prueba, según el número de voladuras medidas, y lo que contuvieron los intervalos probados')}</caption>
          <thead>
            <tr>
              <th>{t('measured blasts', 'voladuras medidas')}</th>
              <th>{t('mines', 'minas')}</th>
              {SHOWN.map((id) => <th key={id}>{shareCompared(id, lang)}</th>)}
              <th>{t('percent of blasts inside the tested interval', 'porcentaje de voladuras dentro del intervalo probado')}</th>
            </tr>
          </thead>
          <tbody>
            {test.measured.map((k, i) => (
              <tr key={k}>
                <td>{k}</td>
                <td>{test.sites[i]}</td>
                {SHOWN.map((id) => <td key={id}>{p(test.errors[id][i])}</td>)}
                <td>{p(test.coverage[i])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        {t(
          'After the test, with its mines open, two causes of the narrow interval were found. Piles entirely under the size are printed as 100 percent, which no continuous distribution reaches, so the test counted every one of them as a miss; the method itself reads them as 99.5. And the curves of a mine are not equally steep, which the tested form ignored. The interval that answers now adds that spread, measured on the printed curves of other mines and not on these:',
          'Después de la prueba, con sus minas ya abiertas, se encontraron dos causas del intervalo angosto. Las pilas que quedan enteras bajo el tamaño se imprimen como 100 por ciento, que ninguna distribución continua alcanza, así que la prueba contó cada una como un fallo; el propio método las lee como 99,5. Y las curvas de una mina no son igual de empinadas, lo que la forma probada ignoraba. El intervalo que responde ahora suma esa dispersión, medida en las curvas impresas de otras minas y no en estas:',
        )}
      </p>
      <div className="fr-scroll-x" data-table="share-after">
        <table className="fr-table">
          <caption>{t(`Measured after the test, not part of it: percent of blasts inside the 90 percent interval, with a full pile read as 99.5 in both columns, from fewer draws of the measured blasts than the ${draws} of the test`, `Medido después de la prueba, no es parte de ella: porcentaje de voladuras dentro del intervalo de 90 por ciento, con una pila completa leída como 99,5 en ambas columnas, con menos sorteos de las voladuras medidas que los ${draws} de la prueba`)}</caption>
          <thead>
            <tr>
              <th>{t('where', 'dónde')}</th>
              <th>{t('mines', 'minas')}</th>
              <th>{t('the interval as tested', 'el intervalo como se probó')}</th>
              <th>{t('the interval that answers now', 'el intervalo que responde ahora')}</th>
              <th>{t('CRPS as tested, points', 'CRPS como se probó, puntos')}</th>
              <th>{t('CRPS now, points', 'CRPS ahora, puntos')}</th>
            </tr>
          </thead>
          <tbody>
            {test.after_the_test.where.map((w) => (
              <tr key={w.id} data-after={w.id}>
                <td>{AFTER[w.id]?.[lang] ?? w.id}</td>
                <td>{w.sites}</td>
                <td>{p(w.coverage_as_tested)}</td>
                <td>{p(w.coverage)}</td>
                <td>{p(w.crps_as_tested)}</td>
                <td>{p(w.crps)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        {t(
          `The wider interval holds more and does not score better, and no declared test covers it. Against a simulation of its own model its lower end is several points too low, so cautious, and its upper end is a little low as well. Three limits of the test itself. ${f(errors.length, 0)} mines are few and alike: ${Object.entries(held.countries).map(([name, n]) => `${n} in ${countryName(name, 'en')}`).join(', ')}, ${metal === 0 ? 'none' : metal} of them a metal mine, and most of the ${held.papers} papers come from the journal of one university. At ${held.sites_partly_read} of them part of the data had been seen before the declaration; without them the outcomes are the same. And an average hides the mines: the error at a single one went from ${p(Math.min(...errors), 0)} to ${p(Math.max(...errors), 0)} points.`,
          `El intervalo más ancho contiene más y no puntúa mejor, y ninguna prueba declarada lo cubre. Frente a una simulación de su propio modelo, el extremo inferior queda varios puntos demasiado abajo, o sea cauto, y el superior también queda un poco bajo. Tres límites de la prueba misma. ${f(errors.length, 0)} minas son pocas y parecidas: ${Object.entries(held.countries).map(([name, n]) => `${n} en ${countryName(name, 'es')}`).join(', ')}, ${metal === 0 ? 'ninguna' : metal} de ellas metálica, y la mayoría de los ${held.papers} artículos viene de la revista de una universidad. En ${held.sites_partly_read} se había visto parte de los datos antes de la declaración; sin ellas los resultados son los mismos. Y un promedio esconde a las minas: el error en una sola fue de ${p(Math.min(...errors), 0)} a ${p(Math.max(...errors), 0)} puntos.`,
        )}
      </p>
    </div>
  );
}

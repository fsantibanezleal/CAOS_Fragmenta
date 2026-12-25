/**
 * The declared test of the mine that measures the size curve of its blasts (engine 0.14.0, docs/design/features/size-curve/), read
 * from the benchmark's `size_curve.test`: the three claims with their outcome with mines and with papers resampled, every
 * comparison, the scores by percent and by number of measured curves, and, apart from the claims, the practice scored after the
 * test and what the first run of it had read otherwise. Shown on the Benchmark page and in the methodology part of the method.
 * Every figure and outcome is read from the artifact; a planted outcome changes the text.
 */

import { Cite, useShellLang } from '@fasl-work/caos-app-shell';

import type { BenchmarkArtifact, CurveClaim } from '../../lib/contract.types';
import { CLAIM_OUTCOME, CURVE_CLAIMS, curveClaim, curveCompared, curveStatement, factorOf, gap, gaps, held, score } from '../../lib/curveText';
import { notAvailable, num } from '../../lib/format';
import { countryName, listed } from '../../lib/mineText';
import { tr } from './shared';

const TITLE = { en: 'The whole size curve', es: 'La curva de tamaños completa' };
const SHOWN = ['size-curve', 'mean-of-measured-curves', 'back-solved-rock-factor-cunningham', 'back-solved-rock-factor-measured-index'] as const;
const NUMBER = { 'one-curve': 1, 'two-curves': 2, 'three-curves': 3 } as const;

/** `under` is for the methodology part: its own heading names the method and its callout carries the statement. */
export function CurveVerdict({ b, under = false }: { b: BenchmarkArtifact; under?: boolean }) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = tr(es);
  const report = b.size_curve;
  const heading = under ? t('Its declared test', 'Su prueba declarada') : TITLE[lang];
  if (!report) {
    return (
      <div data-method="size-curve">
        <h4>{heading}</h4>
        <p>
          {notAvailable()}: {t('the benchmark carries no declared test of the size curve', 'el benchmark no trae la prueba declarada de la curva de tamaños')}.
        </p>
      </div>
    );
  }
  const { test } = report;
  const { test: seen, on, draws, resamples, sha256 } = test.declared;
  const s = (v: number) => score(v, lang);
  const range = (v: readonly number[]) => gaps(v, lang);
  const tone = (outcome: CurveClaim['outcome']) => (outcome === 'supported' ? 'fr-ok' : outcome === 'not supported' ? 'fr-bad' : undefined);
  const main = curveClaim(test, 'predictive');
  const rule = main.coverage_rule as number[];
  const first = test.first_run;
  const after = test.after_the_test;
  /** What the intervals of the three practices held, in the order of the table. */
  const rivals = (l: 'en' | 'es') => listed(main.comparisons.map((c) => held(test.coverage[c.method].curve, l)), l);
  const fourth = after.fourth_practice;
  const whole = fourth.comparisons.find((c) => c.id === 'whole') ?? fourth.comparisons[0];
  const chosen = fourth.where_the_method_was_chosen;
  const sieved = fourth.at_sieved_quarries;
  const firmness = after.bounds_below_zero.find((x) => x.claim === 'predictive' && x.method === 'mean-of-measured-curves');
  const byNumber = (Object.keys(NUMBER) as (keyof typeof NUMBER)[]).flatMap((id) => after.groups.filter((g) => g.id === id));
  const coverages = test.by_site.map((x) => x.coverage);
  const errors = test.by_site.map((x) => x.error['size-curve']);
  const fines = after.ends.find((e) => e.id === 'fines')?.comparisons.find((c) => c.method === 'mean-of-measured-curves');
  const changed = first.outcomes_by_paper.predictive !== main.outcome_by_paper;
  return (
    <div data-method="size-curve" data-outcomes={CURVE_CLAIMS.map((x) => curveClaim(test, x.id).outcome).join(' ')}>
      <h4>{heading}</h4>
      {under ? null : (
        <p>
          {t(
            'A mine that photographs its piles has a size at several percents of each one and not one number. This method reads those curves, takes the mean size from the mine hypotheses and gives it one spread for the blocks and one for the fines, each between what other mines show and what this one measured.',
            'Una mina que fotografía sus pilas tiene un tamaño en varios porcentajes de cada una y no un solo número. Este método lee esas curvas, toma el tamaño medio de las hipótesis de mina y le da una dispersión para los bloques y otra para los finos, cada una entre lo que muestran otras minas y lo que midió esta.',
          )}{' '}
          {curveStatement(report, lang)}
        </p>
      )}
      <p>
        {t(
          `The method, its eight numbers, the ${seen.sites} mines from ${seen.papers} papers, the three claims and the rule of each were fixed on ${on} and hashed before any curve was scored. The error is the mean absolute error of the logarithm of the size: ${s(test.error['size-curve'].curve)} means missing by a factor of ${factorOf(test.error['size-curve'].curve, 'en')}. The CRPS, the continuous ranked probability score, judges the whole distribution of that logarithm. Lower is better for both. They are averaged over the blasts not measured, the percents, up to ${draws} draws of the measured blasts, one to three of them, and then over mines. An interval of a difference comes from ${resamples} resamples of mines, or of papers, the two of one author taken as one, ${seen.clusters} in all. Each practice states a normal as wide as its own rule scatters inside the mines behind the two spreads.`,
          `El método, sus ocho números, las ${seen.sites} minas de ${seen.papers} artículos, las tres afirmaciones y la regla de cada una se fijaron con fecha ${on} y con su resumen criptográfico antes de puntuar ninguna curva. El error es el error absoluto medio del logaritmo del tamaño: ${s(test.error['size-curve'].curve)} es errar por un factor de ${factorOf(test.error['size-curve'].curve, 'es')}. El CRPS, el puntaje de probabilidad ordenada continua, juzga la distribución completa de ese logaritmo. En los dos, menos es mejor. Se promedian sobre las voladuras no medidas, los porcentajes, hasta ${draws} sorteos de las medidas, de una a tres, y luego sobre las minas. El intervalo de una diferencia sale de ${resamples} remuestreos de minas, o de artículos, tomando como uno los dos de un mismo autor, ${seen.clusters} en total. Cada práctica declara una normal tan ancha como se dispersa su propia regla dentro de las minas de las que salieron las dos dispersiones.`,
        )}{' '}
        {t('Digest of the declaration:', 'Resumen de la declaración:')} <code className="fr-digest">{sha256}</code>
      </p>
      <div className="fr-scroll-x" data-table="curve-claims">
        <table className="fr-table">
          <thead>
            <tr>
              <th>{t('claim', 'afirmación')}</th>
              <th>{t('outcome, mines resampled', 'resultado, remuestreando minas')}</th>
              <th>{t('outcome, papers resampled', 'resultado, remuestreando artículos')}</th>
              <th>{t('against', 'frente a')}</th>
              <th>{t('score', 'puntaje')}</th>
              <th>{t('difference', 'diferencia')}</th>
              <th>{t('90 percent interval, mines', 'intervalo de 90 por ciento, minas')}</th>
              <th>{t('90 percent interval, papers', 'intervalo de 90 por ciento, artículos')}</th>
              <th>{t('lower at', 'menor en')}</th>
            </tr>
          </thead>
          <tbody>
            {CURVE_CLAIMS.flatMap(({ id, title }) => {
              const q = curveClaim(test, id);
              return q.comparisons.map((c, i) => {
                const deciding = c.rule === 'interval below zero';
                const cell = (interval: readonly number[]) => (deciding ? (interval[1] < 0 ? 'fr-ok' : 'fr-bad') : undefined);
                return (
                  <tr key={`${id}-${c.method}`} data-curve-claim={id}>
                    {i === 0 ? (
                      <>
                        <td rowSpan={q.comparisons.length}>{title[lang]}</td>
                        <td rowSpan={q.comparisons.length} className={tone(q.outcome)} data-outcome={q.outcome}>{CLAIM_OUTCOME[q.outcome][lang]}</td>
                        <td rowSpan={q.comparisons.length} className={tone(q.outcome_by_paper)} data-outcome-by-paper={q.outcome_by_paper}>{CLAIM_OUTCOME[q.outcome_by_paper][lang]}</td>
                      </>
                    ) : null}
                    <td>{curveCompared(c.method, lang)}</td>
                    <td>{c.score === 'crps' ? 'CRPS' : t('error', 'error')}</td>
                    <td>{gap(c.difference, lang)}</td>
                    <td className={cell(c.interval)}>{range(c.interval)}</td>
                    <td className={cell(c.interval_by_paper)}>{range(c.interval_by_paper)}</td>
                    <td>{t(`${c.lower_at} of ${c.sites}`, `${c.lower_at} de ${c.sites}`)}</td>
                  </tr>
                );
              });
            })}
          </tbody>
        </table>
      </div>
      <p>
        {t(
          `A coloured interval decides its claim; the rows without colour asked only for a lower mean. The main claim had one more rule, that the stated 90 percent intervals hold between ${held(rule[0], 'en')} and ${held(rule[1], 'en')} percent of the sizes, and they held ${held(main.coverage as number, 'en')}; those of the three practices held ${rivals('en')}.`,
          `Un intervalo en color decide su afirmación; las filas sin color pedían solo una media menor. La afirmación principal tenía una regla más, que los intervalos declarados de 90 por ciento contuvieran entre el ${held(rule[0], 'es')} y el ${held(rule[1], 'es')} por ciento de los tamaños, y contuvieron ${held(main.coverage as number, 'es')} por ciento; los de las tres prácticas, ${rivals('es')}.`,
        )}{' '}
        {firmness
          ? t(
              `How firm the main comparison is depends on what is resampled: over ${firmness.seeds} repetitions its upper bound fell below zero ${firmness.below_zero.mines} times with mines, and ${firmness.below_zero.clusters} times with papers.`,
              `Qué tan firme es la comparación principal depende de qué se remuestrea: en ${firmness.seeds} repeticiones su cota superior quedó bajo cero ${firmness.below_zero.mines} veces con minas, y ${firmness.below_zero.clusters} con artículos.`,
            )
          : null}
      </p>
      <p>
        {t(
          `These figures are of a second scoring. The declaration reads a mean size nobody printed from the two points that enclose half the pile; the first run read ${first.blasts_read_otherwise} of the ${seen.blasts} from the two nearest ones. An independent review of the engine found it, and the test was scored again as declared.${changed ? ' One outcome changed: with papers resampled the main claim had been supported, by the last printed digit.' : ' No outcome changed.'}`,
          `Estas cifras son de una segunda puntuación. La declaración lee un tamaño medio que nadie imprimió en los dos puntos que encierran la mitad de la pila; la primera corrida leyó ${first.blasts_read_otherwise} de los ${seen.blasts} en los dos más cercanos. Lo encontró una revisión independiente del motor, y la prueba se puntuó de nuevo como se declaró.${changed ? ' Un resultado cambió: al remuestrear artículos, la afirmación principal había quedado sostenida, por el último dígito impreso.' : ' Ningún resultado cambió.'}`,
        )}
      </p>
      <div className="fr-scroll-x" data-table="curve-by-share">
        <table className="fr-table">
          <caption>{t('CRPS of the logarithm of the size by percent of the pile, and what the 90 percent intervals of the method held', 'CRPS del logaritmo del tamaño por porcentaje de la pila, y lo que contuvieron los intervalos de 90 por ciento del método')}</caption>
          <thead>
            <tr>
              <th>{t('percent of the pile', 'porcentaje de la pila')}</th>
              <th>{t('mines', 'minas')}</th>
              {SHOWN.map((id) => <th key={id}>{curveCompared(id, lang)}</th>)}
              <th>{t('percent of sizes inside the interval', 'porcentaje de tamaños dentro del intervalo')}</th>
            </tr>
          </thead>
          <tbody>
            {test.shares.map((p, i) => (
              <tr key={p}>
                <td>{num(p * 100, 0, lang)}</td>
                <td>{test.sites_by_share[i]}</td>
                {SHOWN.map((id) => <td key={id}>{s(test.crps[id].by_share[i])}</td>)}
                <td>{held(test.coverage['size-curve'].by_share[i], lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="fr-scroll-x" data-table="curve-by-number">
        <table className="fr-table">
          <caption>{t('The same score over the whole curve, by number of measured curves; computed once the outcomes were known, and no part of a claim', 'El mismo puntaje sobre la curva completa, según el número de curvas medidas; calculado con los resultados ya conocidos, sin ser parte de ninguna afirmación')}</caption>
          <thead>
            <tr>
              <th>{t('measured curves', 'curvas medidas')}</th>
              <th>{t('mines', 'minas')}</th>
              {SHOWN.map((id) => <th key={id}>{curveCompared(id, lang)}</th>)}
            </tr>
          </thead>
          <tbody>
            {byNumber.map((g) => (
              <tr key={g.id} data-curves={NUMBER[g.id as keyof typeof NUMBER]}>
                <td>{NUMBER[g.id as keyof typeof NUMBER]}</td>
                <td>{g.sites}</td>
                {SHOWN.map((id) => <td key={id}>{s(g.crps[id])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        {t(
          `Against the mean of the measured curves the gain is largest with one curve and small by the third; against the two rock factors it does not shrink that way.${fines && fines.interval[1] >= 0 ? ` It is not in the fines: at 10 and 20 percent of the pile the difference from the mean of the measured curves is ${gap(fines.difference, lang)}, with an interval of ${range(fines.interval)}.` : ''}`,
          `Frente a la media de las curvas medidas la ganancia es mayor con una curva y poca ya con la tercera; frente a los dos factores de roca no se achica así.${fines && fines.interval[1] >= 0 ? ` No está en los finos: en 10 y 20 por ciento de la pila la diferencia con la media de las curvas medidas es ${gap(fines.difference, lang)}, con un intervalo de ${range(fines.interval)}.` : ''}`,
        )}
      </p>
      <p data-fourth-practice={whole.interval[1] < 0 ? 'behind' : 'level'}>
        {t(
          `A fourth practice was named in the declaration for its size alone and should have been named with its uncertainty: solve the rock factor from the measured blasts, move it by the change of design, and keep the mean shape of their curves. Scored after the test it reaches ${s(whole.crps['mean-rock-factor'])} against ${s(whole.crps['size-curve'])}, a difference of ${gap(whole.difference, lang)} with an interval of ${range(whole.interval)}: ${whole.interval[1] < 0 ? 'behind this method' : 'level with this method'} at these mines. At the ${chosen.sites} mines the method was chosen on, each predicted from the others, it is behind by ${gap(-chosen.difference, lang)} (${range([-chosen.interval[1], -chosen.interval[0]])}), which is weaker evidence because the choice was made there. At ${sieved.sites} quarries that sieved their fines (${sieved.blasts} blasts, scored after the test with a prior that leaves each one out) the error of the practice is ${s(sieved.error['mean-rock-factor'])} against ${s(sieved.error['size-curve'])}, and its CRPS ${s(sieved.crps['mean-rock-factor'])} against ${s(sieved.crps['size-curve'])}. Part of the second is its width, taken there from the other quarries that sieve, while the spreads of this method come from mines that photograph.${sieved.error['mean-rock-factor'] < sieved.error['size-curve'] ? ' A mine that sieves its piles should score both on its own blasts.' : ''} Which of the two is better is open. Settling it takes mines whose curves nobody on this project has read.`,
          `Una cuarta práctica se nombró en la declaración solo por su tamaño y debió nombrarse con su incertidumbre: despejar el factor de roca de las voladuras medidas, moverlo según el cambio de diseño y conservar la forma media de sus curvas. Puntuada después de la prueba llega a ${s(whole.crps['mean-rock-factor'])} frente a ${s(whole.crps['size-curve'])}, una diferencia de ${gap(whole.difference, lang)} con un intervalo de ${range(whole.interval)}: ${whole.interval[1] < 0 ? 'detrás de este método' : 'a la par de este método'} en estas minas. En las ${chosen.sites} minas en que se eligió el método, cada una predicha desde las otras, queda detrás por ${gap(-chosen.difference, lang)} (${range([-chosen.interval[1], -chosen.interval[0]])}), que es evidencia más débil porque allí se hizo la elección. En ${sieved.sites} canteras que tamizaron sus finos (${sieved.blasts} voladuras, puntuadas después de la prueba con un prior que deja fuera a cada una) el error de la práctica es ${s(sieved.error['mean-rock-factor'])} frente a ${s(sieved.error['size-curve'])}, y su CRPS ${s(sieved.crps['mean-rock-factor'])} frente a ${s(sieved.crps['size-curve'])}. Parte de lo segundo es su ancho, que allí sale de las otras canteras que tamizan, mientras las dispersiones de este método vienen de minas que fotografían.${sieved.error['mean-rock-factor'] < sieved.error['size-curve'] ? ' Una mina que tamiza sus pilas debería puntuar las dos en sus propias voladuras.' : ''} Cuál de las dos es mejor queda abierto. Zanjarlo pide minas cuyas curvas nadie de este proyecto haya leído.`,
        )}{' '}
        <Cite id="ouchterlony2017" /> <Cite id="sanchidrian2022" />
      </p>
      <p>
        {t(
          `Limits of the test itself. The mines are ${Object.entries(seen.countries).map(([name, n]) => `${n} in ${countryName(name, 'en')}`).join(', ')}, and every one measured with photographs, which miss the fines and what lies under the surface of the pile. At ${seen.one_share_scored_before} of them one percent per blast had been scored the same day in the test of the percent under one size. At ${seen.design_partly_filled} the pattern is not printed whole and was filled, at most of them the burden, the spacing and the bench height. And an average hides the mines: the error at a single one went from ${s(Math.min(...errors))} to ${s(Math.max(...errors))}, and the interval held from ${held(Math.min(...coverages), 'en')} to ${held(Math.max(...coverages), 'en')} percent of its sizes.`,
          `Límites de la prueba misma. Las minas son ${Object.entries(seen.countries).map(([name, n]) => `${n} en ${countryName(name, 'es')}`).join(', ')}, y todas midieron con fotografías, que no ven los finos ni lo que hay bajo la superficie de la pila. En ${seen.one_share_scored_before} de ellas se había puntuado el mismo día un porcentaje por voladura, en la prueba del porcentaje bajo un tamaño. En ${seen.design_partly_filled} la malla no está impresa completa y se completó, en la mayoría el bordo, el espaciamiento y la altura de banco. Y un promedio esconde a las minas: el error en una sola fue de ${s(Math.min(...errors))} a ${s(Math.max(...errors))}, y el intervalo contuvo del ${held(Math.min(...coverages), 'es')} al ${held(Math.max(...coverages), 'es')} por ciento de sus tamaños.`,
        )}
      </p>
    </div>
  );
}

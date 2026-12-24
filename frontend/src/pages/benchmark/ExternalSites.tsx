/**
 * Every arm of the benchmark at the quarries outside the corpus whose fines were counted (docs/design/features/external-quarries/):
 * the fourth section of the topic "Every arm". The scores with the hole diameter the blasts print, the arm that answers every
 * design with the diameter known and unknown, and the same arm after the first blasts of the quarry are measured. Every number
 * is read from the benchmark's `external_methods`; every count, factor and comparison is computed, so the text follows the
 * artifact. The quarries were seen before this section was written: it describes them and tests no method.
 */

import { Link } from 'react-router';

import { nameArms } from '../../lib/armNames';
import type { BenchmarkArtifact, ExternalArm, ExternalMethods, Lang } from '../../lib/contract.types';
import { calibrationSummary, EXTERNAL_ARM, externalArm, externalCase, externalSummary, factorOf, quarries, timesRange } from '../../lib/external';
import { f } from '../../lib/facts';
import { notAvailable, num } from '../../lib/format';
import { topicPath } from '../../lib/topic';
import { COLOURS, LineBandChart } from '../../viz/figures/engine';
import { siteName } from './Published';
import { label, tr } from './shared';

const answers = (arm: ExternalArm) => arm.sites.some((s) => s.predicted > 0);
const percent = (v: number) => Math.round(v * 100);

/** The arms that answer no blast, grouped by their reasons in words: a quarry's identifier becomes "these quarries". */
function silentArms(arms: ExternalArm[], em: ExternalMethods, lang: Lang): { reasons: string; names: string[] }[] {
  const these = lang === 'es' ? 'estas canteras' : 'these quarries';
  const groups = new Map<string, string[]>();
  for (const arm of arms.filter((a) => !answers(a))) {
    const reasons = new Set<string>();
    for (const blast of arm.sites.flatMap((s) => s.blasts)) {
      const reason = blast.reason?.[lang];
      if (reason) reasons.add(em.sites.reduceRight((text, site) => text.split(site.site).join(these), reason));
    }
    const key = [...reasons].join('; ') || notAvailable();
    groups.set(key, [...(groups.get(key) ?? []), label(arm.arm, lang)]);
  }
  return [...groups].map(([reasons, names]) => ({ reasons, names }));
}

/** The scores of every arm with the diameter the blasts print, and the null. */
function Scores({ es, em }: { es: boolean; em: ExternalMethods }) {
  const t = tr(es);
  const lang = es ? 'es' : 'en';
  const arms = externalCase(em, 'printed')?.arms ?? [];
  const answering = arms.filter(answers);
  const silent = silentArms(arms, em, lang);
  return (
    <>
      <div className="fr-scroll-x">
        <table className="fr-table fr-table-wide" data-table="external-scores" data-external-sites={em.sites.length} data-external-arms={answering.length}>
          <thead>
            <tr>
              <th>{t('predictor: mean absolute log error of x50', 'predictor: error logarítmico absoluto medio de x50')}</th>
              {em.sites.map((s) => (
                <th key={s.site}>{siteName(s.site)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {answering.map((arm) => (
              <tr key={arm.arm}>
                <td>{label(arm.arm, lang)}</td>
                {em.sites.map(({ site }) => arm.sites.find((x) => x.site === site)).map((s, j) => (
                  <td key={em.sites[j].site}>
                    {!s || !s.predicted || s.mae_log === null ? (
                      t('abstains', 'se abstiene')
                    ) : (
                      <>
                        {f(s.mae_log)}
                        {s.predicted < s.n ? <span className="fr-fine" style={{ display: 'block' }}>{` ${s.predicted} ${t('of', 'de')} ${s.n}`}</span> : null}
                      </>
                    )}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="fr-row-null">
              <td>{t('null: the corpus mean size', 'nulo: el tamaño medio del corpus')}</td>
              {em.sites.map(({ site }) => (
                <td key={site}>{f(em.null.sites.find((x) => x.site === site)?.mae_log)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      {silent.length ? (
        <p className="fr-fine" data-external="silent">
          {t('No answer on any blast of these quarries. ', 'Sin respuesta en ninguna voladura de estas canteras. ')}
          {silent.map((g) => `${g.names.join('; ')}: ${nameArms(g.reasons, lang)}.`).join(' ')}
        </p>
      ) : null}
    </>
  );
}

/** What the scores say of the arm that answers every design. */
function Reading({ es, em }: { es: boolean; em: ExternalMethods }) {
  const t = tr(es);
  const lang = es ? 'es' : 'en';
  const s = externalSummary(em, EXTERNAL_ARM, 'printed');
  const arm = externalArm(externalCase(em, 'printed'), EXTERNAL_ARM);
  if (!s || !arm) return <p data-external="reading">{notAvailable()}</p>;
  const fineTimes = arm.sites.flatMap((x) => (x.mean_log_error !== null && x.mean_log_error < 0 ? [factorOf(x.mean_log_error).times] : []));
  const fineRange = fineTimes.length ? timesRange(Math.min(...fineTimes), Math.max(...fineTimes), lang) : '';
  const nullCloser = arm.sites.filter((x) => {
    const nul = em.null.sites.find((n) => n.site === x.site)?.mae_log;
    return x.mae_log !== null && nul !== null && nul !== undefined && nul < x.mae_log;
  }).length;
  const fineNames = s.fine.map(siteName).join(t(' and ', ' y '));
  const of = (n: number) => (es ? `en ${quarries(n, lang)} de las ${quarries(s.n, lang)} canteras` : `at ${quarries(n, lang)} of the ${quarries(s.n, lang)} quarries`);
  const range = s.coarse.length && s.minTimes !== null && s.maxTimes !== null ? timesRange(s.minTimes, s.maxTimes, lang) : null;
  const coarse = range
    ? t(`${range} times too coarse ${of(s.coarse.length)}`, `tamaños demasiado gruesos ${of(s.coarse.length)}, ${range.includes(' ') ? 'entre ' : ''}${range} veces los medidos`)
    : null;
  const fine = fineRange ? t(`${fineRange} times too fine at ${fineNames}`, `demasiado finos en ${fineNames}, ${fineRange} veces menores`) : null;
  return (
    <p data-external="reading">
      {t(
        `With the hole diameter printed, the ${label(EXTERNAL_ARM, 'en').toLowerCase()} is ${[coarse, fine].filter(Boolean).join(', and ')}. The corpus-mean null is closer than this arm at ${nullCloser} of the ${s.n}. Why the sizes are off is not established.`,
        `Con el diámetro del barreno impreso, el ${label(EXTERNAL_ARM, 'es').toLowerCase()} da ${[coarse, fine].filter(Boolean).join(', y ')}. El nulo de la media del corpus queda más cerca que este predictor en ${nullCloser} de las ${s.n}. Por qué los tamaños se desvían no está establecido.`,
      )}
    </p>
  );
}

/** The arm that answers every design, with the diameter known and unknown. */
function Anchor({ es, em }: { es: boolean; em: ExternalMethods }) {
  const t = tr(es);
  const lang = es ? 'es' : 'en';
  const printed = externalArm(externalCase(em, 'printed'), EXTERNAL_ARM);
  const withheld = externalArm(externalCase(em, 'withheld'), EXTERNAL_ARM);
  const answering = (externalCase(em, 'printed')?.arms ?? []).filter((a) => a.arm !== EXTERNAL_ARM && answers(a)).map((a) => a.arm);
  const lost = (externalCase(em, 'withheld')?.arms ?? []).filter((a) => answering.includes(a.arm) && !answers(a)).length;
  const cells = (site: ExternalArm['sites'][number] | undefined) => (
    <>
      <td>{site && site.mean_log_error !== null ? num(Math.exp(site.mean_log_error), 2) : notAvailable()}</td>
      <td>{site ? f(site.coverage_90, 2) : notAvailable()}</td>
    </>
  );
  return (
    <>
      <div className="fr-scroll-x">
        <table className="fr-table" data-table="external-anchor">
          <thead>
            <tr>
              <th rowSpan={2}>{t('quarry', 'cantera')}</th>
              <th colSpan={2}>{t('hole diameter known', 'diámetro del barreno conocido')}</th>
              <th colSpan={2}>{t('hole diameter unknown', 'diámetro del barreno desconocido')}</th>
            </tr>
            <tr>
              <th>{t('predicted over measured', 'predicho sobre medido')}</th>
              <th>{t('share inside the 90 percent interval', 'proporción dentro del intervalo del 90 por ciento')}</th>
              <th>{t('predicted over measured', 'predicho sobre medido')}</th>
              <th>{t('share inside the 90 percent interval', 'proporción dentro del intervalo del 90 por ciento')}</th>
            </tr>
          </thead>
          <tbody>
            {em.sites.map(({ site }) => (
              <tr key={site}>
                <td>{siteName(site)}</td>
                {cells(printed?.sites.find((x) => x.site === site))}
                {cells(withheld?.sites.find((x) => x.site === site))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="fr-fine" data-external="without-diameter">
        {t(
          `Both cases are the ${label(EXTERNAL_ARM, lang).toLowerCase()}; predicted over measured is the geometric mean over the quarry's blasts. Other predictors that answer with the diameter and abstain without it, because they need it: ${lost}.`,
          `Los dos casos son del ${label(EXTERNAL_ARM, lang).toLowerCase()}; predicho sobre medido es la media geométrica sobre las voladuras de la cantera. Otros predictores que responden con el diámetro y se abstienen sin él, porque lo necesitan: ${lost}.`,
        )}
      </p>
    </>
  );
}

/** The same arm after 1 to 3 blasts of the quarry are measured, beside the plain mean of those sizes. */
function Calibrated({ es, em }: { es: boolean; em: ExternalMethods }) {
  const t = tr(es);
  const known = calibrationSummary(em, EXTERNAL_ARM, 'printed');
  const unknown = calibrationSummary(em, EXTERNAL_ARM, 'withheld');
  if (!known) return <p>{notAvailable()}</p>;
  const [none, one] = [known.rows.find((r) => r.k === 0), known.rows.find((r) => r.k === 1)];
  const counts = known.rows.filter((r) => r.k > 0).map((r) => r.k);
  const revealed =
    known.revealedCloser.length === counts.length
      ? t(
          'The plain mean of the measured sizes is closer at every count of measured blasts; what the calibrated anchor adds to it is an interval.',
          'La media simple de los tamaños medidos queda más cerca con cada número de voladuras medidas; lo que el ancla calibrada le agrega es un intervalo.',
        )
      : known.revealedCloser.length
        ? t(
            `The plain mean of the measured sizes is closer at these counts of measured blasts: ${known.revealedCloser.join(', ')}; the calibrated anchor also gives an interval.`,
            `La media simple de los tamaños medidos queda más cerca con estos números de voladuras medidas: ${known.revealedCloser.join(', ')}; el ancla calibrada además entrega un intervalo.`,
          )
        : t(
            'The calibrated anchor is closer than the plain mean of the measured sizes whatever the count, and it also gives an interval.',
            'El ancla calibrada queda más cerca que la media simple de los tamaños medidos sea cual sea el número, y además entrega un intervalo.',
          );
  const effect =
    none && one && none.mae !== null && one.mae !== null && none.coverage !== null && one.coverage !== null
      ? t(
          `With the diameter known, one measured blast ${one.mae < none.mae ? 'lowers' : 'raises'} the error from ${f(none.mae)} to ${f(one.mae)} (a typical factor of ${num(Math.exp(one.mae), 1)}), and the share inside the interval goes from ${percent(none.coverage)} to ${percent(one.coverage)} percent.`,
          `Con el diámetro conocido, una voladura medida ${one.mae < none.mae ? 'baja' : 'sube'} el error de ${f(none.mae)} a ${f(one.mae)} (un factor típico de ${num(Math.exp(one.mae), 1)}), y la proporción dentro del intervalo pasa del ${percent(none.coverage)} al ${percent(one.coverage)} por ciento.`,
        )
      : notAvailable();
  const low = known.lowSites.length
    ? t(
        `The share stays low at ${known.lowSites.map((x) => `${siteName(x.site)} (${percent(x.coverage)} percent)`).join(' and ')}.`,
        `La proporción sigue baja en ${known.lowSites.map((x) => `${siteName(x.site)} (${percent(x.coverage)} por ciento)`).join(' y ')}.`,
      )
    : t('After one measured blast no quarry stays below 80 percent.', 'Con una voladura medida ninguna cantera queda bajo 80 por ciento.');
  return (
    <>
      <div className="fr-scroll-x">
        <table className="fr-table" data-table="external-calibration">
          <thead>
            <tr>
              <th rowSpan={2}>{t('blasts measured, k', 'voladuras medidas, k')}</th>
              <th colSpan={3}>{t('hole diameter known', 'diámetro del barreno conocido')}</th>
              <th colSpan={2}>{t('hole diameter unknown', 'diámetro del barreno desconocido')}</th>
            </tr>
            <tr>
              <th>{t('calibrated anchor, error', 'ancla calibrada, error')}</th>
              <th>{t('mean of the measured sizes, error', 'media de los tamaños medidos, error')}</th>
              <th>{t('share inside the interval', 'proporción dentro del intervalo')}</th>
              <th>{t('calibrated anchor, error', 'ancla calibrada, error')}</th>
              <th>{t('share inside the interval', 'proporción dentro del intervalo')}</th>
            </tr>
          </thead>
          <tbody>
            {known.rows.map((r) => {
              const u = unknown?.rows.find((x) => x.k === r.k);
              return (
                <tr key={r.k}>
                  <td>{r.k}</td>
                  <td>{f(r.mae)}</td>
                  <td>{f(r.maeRevealed)}</td>
                  <td>{f(r.coverage, 2)}</td>
                  <td>{f(u?.mae)}</td>
                  <td>{f(u?.coverage, 2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <LineBandChart
        ariaLabel={t(
          'Mean absolute log error over the five quarries against the number of blasts measured, for the calibrated anchor and for the mean of the measured sizes',
          'Error logarítmico absoluto medio sobre las cinco canteras frente al número de voladuras medidas, para el ancla calibrada y para la media de los tamaños medidos',
        )}
        xs={known.rows.map((r) => r.k)}
        xTicks={known.rows.map((r) => r.k)}
        xDigits={0}
        xLabel={t('blasts of the quarry measured, k', 'voladuras de la cantera medidas, k')}
        yLabel={t('mean absolute log error', 'error logarítmico absoluto medio')}
        series={[
          { id: 'anchor', label: t('calibrated anchor', 'ancla calibrada'), colour: COLOURS.accent, values: known.rows.map((r) => r.mae), dots: true },
          { id: 'mean', label: t('mean of the measured sizes', 'media de los tamaños medidos'), colour: COLOURS.warn, dash: '6 3', values: known.rows.map((r) => r.maeRevealed), dots: true },
        ]}
      />
      <p data-external="calibration-reading">
        {effect} {low} {revealed}{' '}
        <Link to={topicPath('/methodology', 'pooling')}>{t('How the anchor is calibrated', 'Cómo se calibra el ancla')}</Link>
        {'.'}
      </p>
    </>
  );
}

export function ExternalSites({ b, lang }: { b: BenchmarkArtifact; lang: Lang }) {
  const es = lang === 'es';
  const t = tr(es);
  const em = b.external_methods;
  if (!em) {
    return <p>{notAvailable()}: {t('the benchmark carries no report on quarries outside the corpus', 'el benchmark no trae un informe sobre canteras fuera del corpus')}.</p>;
  }
  const blasts = em.sites.reduce((n, s) => n + s.n, 0);
  const corpus = b.verdict.supports.all.n_blasts;
  return (
    <>
      <p>
        {t(
          `Each arm is fitted on the ${corpus} blasts of the corpus alone and asked about ${blasts} blasts of ${em.sites.length} quarries outside it, with no blast of those quarries measured. The numbers describe these quarries; they were seen before this section was written, so they test no method.`,
          `Cada predictor se ajusta solo con las ${corpus} voladuras del corpus y se le consultan ${blasts} voladuras de ${em.sites.length} canteras fuera de él, sin ninguna voladura medida de esas canteras. Los números describen esas canteras; se vieron antes de escribir esta sección, así que no ponen a prueba ningún método.`,
        )}
      </p>
      <Scores es={es} em={em} />
      <Reading es={es} em={em} />
      <Anchor es={es} em={em} />
      <h3>{t('After the first blasts of the quarry are measured', 'Después de medir las primeras voladuras de la cantera')}</h3>
      <Calibrated es={es} em={em} />
    </>
  );
}

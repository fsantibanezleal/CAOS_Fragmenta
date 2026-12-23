/**
 * The calibration of a new mine by its first blasts, the fourth verdict of the shrunk Kuznetsov anchor (engine 0.6.0): its verdict
 * on the declared criterion, the clauses with their values, and the k-shot comparison of the transfer form (revealed blasts 0 to 5:
 * the calibrated anchor, the rock factor back-solved from the revealed blasts, the pooled rock factor) as a table and a line
 * figure. Every number is read from `verdict.proposed_methods` and `extensions` of the benchmark; the statement is the artifact's
 * own, in both languages. Shown on the benchmark page and in the methodology topic of the anchor.
 */

import { useShellLang } from '@fasl-work/caos-app-shell';
import { Link } from 'react-router';

import { nameArms } from '../../lib/armNames';
import type { BenchmarkArtifact } from '../../lib/contract.types';
import { calibrationSummary, quarries } from '../../lib/external';
import { f } from '../../lib/facts';
import { notAvailable } from '../../lib/format';
import { topicPath } from '../../lib/topic';
import { COLOURS, LineBandChart } from '../../viz/figures/engine';
import { label, tr } from './shared';

/** The id of the calibration's verdict in `verdict.proposed_methods`. */
export const CALIBRATION_ID = 'shrunk-anchor-calibration';

/** The name a reader sees for the calibration, in both languages. */
export const CALIBRATION_NAME = {
  en: 'Calibrating a new mine with its first blasts',
  es: 'Calibración de una mina nueva con sus primeras voladuras',
} as const;

/** The k-shot rows of the transfer form: per revealed count, the calibrated anchor, the back-solved factor and the pooled factor. */
export function calibrationRows(b: BenchmarkArtifact): { k: number; anchor: number | null; comparator: number | null; pooled: number | null }[] {
  const arm = b.verdict.proposed_methods?.[CALIBRATION_ID]?.arm ?? 'shrunk-anchor-transfer';
  const curve = b.extensions?.shrunk_anchor?.k_shot?.[arm];
  const pooled = b.extensions?.pooled_rock_factor?.k_shot.median_site_mae_log;
  if (!curve) return [];
  return curve.ks.map((k) => ({
    k,
    anchor: curve.median_site_mae_log[String(k)]?.anchor ?? null,
    comparator: curve.median_site_mae_log[String(k)]?.comparator ?? null,
    pooled: pooled?.[String(k)]?.pooled ?? null,
  }));
}

export function Calibration({ b }: { b: BenchmarkArtifact }) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = tr(es);
  const v = b.verdict.proposed_methods?.[CALIBRATION_ID];
  const rows = calibrationRows(b);
  const curve = b.extensions?.shrunk_anchor?.k_shot?.[v?.arm ?? 'shrunk-anchor-transfer'];
  const yes = (ok: boolean) => (ok ? t('passes', 'cumple') : t('fails', 'no cumple'));
  if (!v) {
    return (
      <div data-method={CALIBRATION_ID}>
        <h4>{CALIBRATION_NAME[lang]}</h4>
        <p>{notAvailable()}: {t('the benchmark carries no verdict for the calibration', 'el benchmark no trae un veredicto para la calibración')}.</p>
      </div>
    );
  }
  if (!('statement' in v)) {
    return (
      <div data-method={CALIBRATION_ID}>
        <h4>{CALIBRATION_NAME[lang]}</h4>
        <p>{v.reason[lang]}</p>
      </div>
    );
  }
  const ks = rows.map((r) => r.k);
  // The same calibration where no blast of the site was in the corpus: the quarries of the external report.
  const outside = calibrationSummary(b.external_methods, v.arm, 'printed');
  const at = (k: number) => outside?.rows.find((r) => r.k === k);
  const n = b.external_methods?.sites.length ?? 0;
  return (
    <div data-method={CALIBRATION_ID}>
      <h4>{CALIBRATION_NAME[lang]}</h4>
      <p>
        <b>{v.verdict_label[lang]}.</b> {nameArms(v.statement[lang], lang)}
      </p>
      <div className="fr-scroll-x">
        <table className="fr-table">
          <thead>
            <tr>
              <th>{t('clause', 'cláusula')}</th>
              <th>{t('value', 'valor')}</th>
              <th>{t('floor', 'piso')}</th>
              <th>{t('result', 'resultado')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{t('gain over the back-solved factor at three blasts', 'ganancia sobre el factor despejado con tres voladuras')}</td>
              <td>{f(v.clauses.k3_gain.value)}</td>
              <td>{f(v.clauses.k3_gain.floor)}</td>
              <td className={v.clauses.k3_gain.passes ? 'fr-ok' : 'fr-bad'}>{yes(v.clauses.k3_gain.passes)}</td>
            </tr>
            <tr>
              <td>{t('below the back-solved factor at every count from one to five', 'bajo el factor despejado con cada número de voladuras de uno a cinco')}</td>
              <td>{Object.entries(v.gains_over_comparator).map(([k, g]) => `${nameArms(k, lang)}: ${f(g)}`).join(', ')}</td>
              <td>0</td>
              <td className={v.clauses.every_k.passes ? 'fr-ok' : 'fr-bad'}>{yes(v.clauses.every_k.passes)}</td>
            </tr>
            <tr>
              <td>{t('below the pooled rock factor at three blasts', 'bajo el factor de roca agrupado con tres voladuras')}</td>
              <td>{f(v.k3_anchor_median_site_mae_log)} / {f(v.k3_pooled_median_site_mae_log)}</td>
              <td>{t('the pooled value', 'el valor agrupado')}</td>
              <td className={v.clauses.below_pooled_at_k3.passes ? 'fr-ok' : 'fr-bad'}>{yes(v.clauses.below_pooled_at_k3.passes)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      {rows.length ? (
        <>
          <p>
            {t(
              `Revealed blasts, one to five, of the held-out site: the error of the median site in log size on the blasts not revealed, on ${curve?.n_draws ?? 0} seeded draws per site and count, the same draws as the pooled rock factor. The calibrated anchor is the transfer form moved by the revealed blasts; the back-solved factor is the Kuznetsov equation with its rock factor taken from those blasts alone.`,
              `Voladuras reveladas, de uno a cinco, del sitio excluido: el error del sitio mediano en tamaño logarítmico sobre las voladuras no reveladas, con ${curve?.n_draws ?? 0} sorteos sembrados por sitio y número, los mismos sorteos del factor de roca agrupado. El ancla calibrada es la forma con transferencia movida por las voladuras reveladas; el factor despejado es la ecuación de Kuznetsov con su factor de roca tomado solo de esas voladuras.`,
            )}
          </p>
          <div className="fr-scroll-x">
            <table className="fr-table" data-table="calibration-k-shot">
              <thead>
                <tr>
                  <th>{t('blasts revealed', 'voladuras reveladas')}</th>
                  <th>{t('calibrated anchor', 'ancla calibrada')}</th>
                  <th>{t('back-solved rock factor', 'factor de roca despejado')}</th>
                  <th>{t('pooled rock factor', 'factor de roca agrupado')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.k}>
                    <td>{r.k}</td>
                    <td>{f(r.anchor)}</td>
                    <td>{f(r.comparator)}</td>
                    <td>{f(r.pooled)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <LineBandChart
            ariaLabel={t('Median absolute log error per site against the number of blasts revealed, for the calibrated anchor, the back-solved rock factor and the pooled rock factor', 'Error logarítmico absoluto mediano por sitio frente al número de voladuras reveladas, para el ancla calibrada, el factor de roca despejado y el factor de roca agrupado')}
            xs={ks}
            xTicks={ks}
            xDigits={0}
            xLabel={t('blasts of the new site revealed, k', 'voladuras del sitio nuevo reveladas, k')}
            yLabel={t('median absolute error in ln size', 'error absoluto mediano en ln del tamaño')}
            series={[
              { id: 'anchor', label: t('calibrated anchor', 'ancla calibrada'), colour: COLOURS.accent, values: rows.map((r) => r.anchor), dots: true },
              { id: 'comp', label: t('rock factor back-solved from the revealed blasts', 'factor de roca despejado de las voladuras reveladas'), colour: COLOURS.warn, dash: '6 3', values: rows.map((r) => r.comparator), dots: true },
              { id: 'pooled', label: t('partially pooled rock factor', 'factor de roca parcialmente agrupado'), colour: COLOURS.second, dash: '2 4', values: rows.map((r) => r.pooled), dots: true },
            ]}
          />
        </>
      ) : (
        <p>{notAvailable()}: {t('the benchmark carries no k-shot curve for the anchor', 'el benchmark no trae la curva con voladuras reveladas del ancla')}.</p>
      )}
      <p data-external="calibration">
        {outside && at(1) && at(3)
          ? t(
              `On the ${quarries(n, 'en')} quarries outside the corpus the same calibration, with one blast measured, has a mean error of ${f(at(1)!.mae)} against ${f(at(1)!.maeRevealed)} for the mean of the measured sizes; with three, ${f(at(3)!.mae)} against ${f(at(3)!.maeRevealed)}. `,
              `En las ${quarries(n, 'es')} canteras fuera del corpus la misma calibración, con una voladura medida, tiene un error medio de ${f(at(1)!.mae)} frente a ${f(at(1)!.maeRevealed)} de la media de los tamaños medidos; con tres, ${f(at(3)!.mae)} frente a ${f(at(3)!.maeRevealed)}. `,
            )
          : t('This artifact carries no calibration on quarries outside the corpus. ', 'Este artefacto no trae una calibración en canteras fuera del corpus. ')}
        {outside ? <Link to={topicPath('/benchmark', 'arms')}>{t('The five quarries, predictor by predictor', 'Las cinco canteras, predictor por predictor')}</Link> : null}
      </p>
      <p className="fr-fine">
        {t('Declared criterion, SHA-256', 'Criterio declarado, SHA-256')}: <code className="fr-digest">{v.criterion_digest}</code>
        {' · '}
        {label(v.arm, lang)}
      </p>
    </div>
  );
}

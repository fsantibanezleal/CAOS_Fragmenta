/**
 * The verdict of the shrunk Kuznetsov anchor with an imputed hole diameter (engine 0.7.0) on its declared criterion, read from
 * the benchmark: its statement and label (the artifact's own, in both languages), the figures against the comparator the engine
 * chose, the result of the run with the twin of each held-out site removed, the score against the scale-free anchor on the same
 * blasts, the answer on Miami (the cap at the in-situ block size), the diameter it imputes, and the limits: it equals the transfer
 * anchor wherever a blast has a hole diameter, and what it did at the quarries outside the corpus with and without their
 * diameter (`external_methods`). Shown on the Benchmark
 * page and in the methodology topic of the method. Every comparator and every figure is read from the artifact.
 */

import { useShellLang } from '@fasl-work/caos-app-shell';

import { nameArms } from '../../lib/armNames';
import type { BenchmarkArtifact } from '../../lib/contract.types';
import { isGrouped } from '../../lib/contract.types';
import { useMiamiCap, useOutsideCorpus } from '../../lib/fieldConfirmation';
import { f, iv } from '../../lib/facts';
import { notAvailable } from '../../lib/format';
import { externalArm, externalCase, externalSummary, quarries, timesRange } from '../../lib/external';
import { siteName } from './Published';
import { label, tr } from './shared';

/** The id of the verdict in `verdict.proposed_methods`. */
export const IMPUTED_ID = 'shrunk-anchor-imputed';

/** The anchor that reads the real hole diameter: the imputed arm resolves a blast with geometry exactly as it does. */
export const READER_ARM = 'shrunk-anchor-transfer';

/** The scale-free anchor, which the imputed arm is compared with on the same blasts. */
export const SCALE_FREE = 'scale-free-anchor';

/** An arm's score held out by site on a row set, from the plain run and from the run with the twin of each site removed. */
function scores(b: BenchmarkArtifact, arm: string, support: 'all' | 'geometry') {
  const block = b.protocols['leave-one-site-out'].arms[arm];
  const plain = isGrouped(block) ? block.supports[support].score.r2_identity : null;
  const run = b.extensions?.twin_excluded?.arms[arm]?.supports[support].score.r2_identity;
  return { plain, twin: run ?? null };
}

/** The verdict of the imputed-diameter anchor with its figures and its limits. */
export function ImputedVerdict({ b }: { b: BenchmarkArtifact }) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = tr(es);
  const cap = useMiamiCap(IMPUTED_ID);
  const outside = useOutsideCorpus(IMPUTED_ID, READER_ARM);
  const v = b.verdict.proposed_methods?.[IMPUTED_ID];
  if (!v) {
    return <p>{notAvailable()}: {t(`the benchmark carries no verdict for ${label(IMPUTED_ID, 'en')}`, `el benchmark no trae un veredicto para ${label(IMPUTED_ID, 'es')}`)}.</p>;
  }
  if (!('statement' in v)) {
    return (
      <div data-method={IMPUTED_ID}>
        <h4>{label(IMPUTED_ID, lang)}</h4>
        <p>{v.reason[lang]}</p>
      </div>
    );
  }
  const comparison = b.extensions?.shrunk_anchor_imputed?.comparison;
  const fit = b.extensions?.shrunk_anchor_imputed?.full_corpus_fit;
  const onGeometry = scores(b, IMPUTED_ID, 'geometry');
  const reader = scores(b, READER_ARM, 'geometry');
  const sameOnGeometry = onGeometry.plain !== null && reader.plain !== null && Math.abs(onGeometry.plain - reader.plain) <= 1e-9;
  const sfVerdict = b.verdict.proposed_methods?.[SCALE_FREE];
  const supersedes = sfVerdict && 'comparator' in sfVerdict && sfVerdict.comparator === IMPUTED_ID ? sfVerdict : null;
  const clauses = v.clauses;
  const gapInterval = comparison?.difference_to_scale_free_interval_90 ?? null;
  const confirmation = outside?.confirmation ?? null;
  return (
    <div data-method={IMPUTED_ID}>
      <h4>{label(IMPUTED_ID, lang)}</h4>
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
              <th>{t('interval above zero, both runs', 'intervalo sobre cero, ambas corridas')}</th>
              <th>{t('not below the scale-free anchor', 'no inferior al ancla sin escala')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{label(v.comparator, lang)}</td>
              <td>{f(v.score)}</td>
              <td>{f(v.comparator_score)}</td>
              <td>{f(v.difference)}</td>
              <td>{iv(v.interval_90, 2, es)}</td>
              <td className={clauses.score_margin.passes ? 'fr-ok' : 'fr-bad'}>{clauses.score_margin.passes ? t('yes', 'sí') : 'no'}</td>
              <td className={clauses.interval_above_zero_both_runs.passes ? 'fr-ok' : 'fr-bad'}>{clauses.interval_above_zero_both_runs.passes ? t('yes', 'sí') : 'no'}</td>
              <td className={clauses.not_below_scale_free.passes === true ? 'fr-ok' : 'fr-bad'}>
                {clauses.not_below_scale_free.passes === true ? t('yes', 'sí') : clauses.not_below_scale_free.passes === false ? 'no' : t('not evaluated', 'no evaluado')}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p data-limit="twin">
        {v.twin_interval_90 && v.twin_difference !== null
          ? t(
              `With the twin of each held-out site removed from training (Reocin and Reocin-UG are two views of one deposit) the difference to ${label(v.comparator, 'en')} is ${f(v.twin_difference)} (90 percent interval ${iv(v.twin_interval_90, 2, false)}), where with the twin kept it was ${f(v.difference)}.`,
              `Con el gemelo de cada sitio retenido fuera del entrenamiento (Reocin y Reocin-UG son dos vistas de un mismo yacimiento) la diferencia con ${label(v.comparator, 'es')} es ${f(v.twin_difference)} (intervalo de 90 por ciento ${iv(v.twin_interval_90, 2, true)}), donde con el gemelo era ${f(v.difference)}.`,
            )
          : t('The run with the twin removed is not in this artifact.', 'La corrida sin el gemelo no está en este artefacto.')}
      </p>
      {v.scale_free_score !== null && v.scale_free_score !== undefined ? (
        <p data-limit="scale-free">
          {t(
            `On the same blasts the ${label(SCALE_FREE, 'en')} scores ${f(v.scale_free_score)}, against ${f(v.score)} for this arm, a gap of ${f(v.difference_to_scale_free)}${gapInterval ? ` (90 percent site-resampled interval ${iv(gapInterval, 2, false)})` : ''}.`,
            `Sobre las mismas voladuras el ${label(SCALE_FREE, 'es')} puntúa ${f(v.scale_free_score)}, frente a ${f(v.score)} de este predictor, una brecha de ${f(v.difference_to_scale_free)}${gapInterval ? ` (intervalo de 90 por ciento por remuestreo de sitios ${iv(gapInterval, 2, true)})` : ''}.`,
          )}
          {supersedes
            ? ' ' +
              t(
                `The scale-free anchor's own criterion, unchanged, now takes ${label(IMPUTED_ID, 'en')} as its comparator, and its verdict reads ${supersedes.verdict_label.en.toLowerCase()}: this arm supersedes it.`,
                `El criterio propio del ancla sin escala, sin cambios, toma ahora al ${label(IMPUTED_ID, 'es')} como su comparador, y su veredicto queda ${supersedes.verdict_label.es.toLowerCase()}: este predictor la reemplaza.`,
              )
            : null}
        </p>
      ) : null}
      <p data-limit="no-geometry">
        {t(
          `On the ${v.n_no_geometry} blasts of the sites without absolute geometry (Miami, which publishes no hole diameter) its mean absolute log error is ${f(v.no_geometry_mae_log)}; every arm that reads the diameter abstains there.`,
          `En las ${v.n_no_geometry} voladuras de los sitios sin geometría absoluta (Miami, que no publica el diámetro del barreno) su error logarítmico absoluto medio es ${f(v.no_geometry_mae_log)}; todo predictor que lee el diámetro se abstiene allí.`,
        )}{' '}
        {cap
          ? t(
              `The cap does this work, not the imputed level: ${cap.capped} of the ${cap.n} Miami predictions are the in-situ block size itself. What the arm adds there is that it answers at all.`,
              `El tope hace este trabajo, no el nivel imputado: ${cap.capped} de las ${cap.n} predicciones de Miami son el tamaño de bloque in situ mismo. Lo que el predictor agrega allí es que responde.`,
            )
          : null}
      </p>
      <p data-limit="geometry-rows">
        {sameOnGeometry
          ? t(
              `On the blasts with a hole diameter it scores ${f(onGeometry.plain)}, the same as ${label(READER_ARM, 'en')}: a blast with geometry is resolved as before and only a blast without it takes the imputed diameter.`,
              `En las voladuras con diámetro de barreno puntúa ${f(onGeometry.plain)}, igual que ${label(READER_ARM, 'es')}; una voladura con geometría se resuelve como antes y solo una sin ella toma el diámetro imputado.`,
            )
          : t(
              `On the blasts with a hole diameter it scores ${f(onGeometry.plain)} against ${f(reader.plain)} for ${label(READER_ARM, 'en')}.`,
              `En las voladuras con diámetro de barreno puntúa ${f(onGeometry.plain)} frente a ${f(reader.plain)} de ${label(READER_ARM, 'es')}.`,
            )}{' '}
        {fit && fit.imputed_diameter_mm !== undefined
          ? t(
              `Fitted on the whole corpus the imputed hole diameter is ${f(fit.imputed_diameter_mm, 0)} mm, the mean of the log diameter over the ${fit.n_diameter_sites} sites that publish one.`,
              `Ajustado sobre todo el corpus, el diámetro de barreno imputado es ${f(fit.imputed_diameter_mm, 0)} mm, la media del logaritmo del diámetro sobre los ${fit.n_diameter_sites} sitios que publican uno.`,
            )
          : null}
      </p>
      <p data-limit="outside-corpus">
        {outside
          ? t(
              `${outside.agreement.site}, a mine outside the corpus, publishes a hole diameter, so there this arm gives the same sizes as ${label(READER_ARM, 'en')} (${outside.agreement.same} of ${outside.agreement.answered} blasts)${confirmation ? ` and a mean absolute log error of ${f(confirmation.anchor.mae)} against ${f(confirmation.bestLearned.mae)} for ${label(confirmation.bestLearned.arm, 'en')}` : ''}; the imputation was not used there. `,
              `${outside.agreement.site}, una mina fuera del corpus, publica un diámetro de barreno, así que allí este predictor da los mismos tamaños que el ${label(READER_ARM, 'es')} (${outside.agreement.same} de ${outside.agreement.answered} voladuras)${confirmation ? ` y un error logarítmico absoluto medio de ${f(confirmation.anchor.mae)} frente a ${f(confirmation.bestLearned.mae)} de ${label(confirmation.bestLearned.arm, 'es')}` : ''}; la imputación no se usó allí. `,
            )
          : t('The comparison on a mine outside the corpus is computed from the baked case of that mine, which is loading. ', 'La comparación en una mina fuera del corpus se calcula del caso horneado de esa mina, que se está cargando. ')}
        <ImputedOutside b={b} es={es} />
      </p>
      <p className="fr-fine">
        {t('Declared criterion, SHA-256', 'Criterio declarado, SHA-256')}: <code className="fr-digest">{v.criterion_digest}</code>
      </p>
    </div>
  );
}

/** What the arm did at the quarries outside the corpus with their diameter withheld, beside the printed case. */
function ImputedOutside({ b, es }: { b: BenchmarkArtifact; es: boolean }) {
  const t = tr(es);
  const lang = es ? 'es' : 'en';
  const em = b.external_methods;
  const printed = externalArm(externalCase(em, 'printed'), IMPUTED_ID);
  const withheld = externalArm(externalCase(em, 'withheld'), IMPUTED_ID);
  if (!em || !printed || !withheld) {
    return <>{t('This artifact carries no report of quarries outside the corpus where the imputed diameter is used.', 'Este artefacto no trae un informe de canteras fuera del corpus donde se use el diámetro imputado.')}</>;
  }
  // Spanish says "de entre 2,3 y 2,5 veces", and "1,4 veces" where the range is one figure.
  const veces = (range: string) => `${range.includes(' ') ? 'de entre ' : ''}${range} veces`;
  const factors = (diameter: 'printed' | 'withheld') => {
    const s = externalSummary(em, IMPUTED_ID, diameter)!;
    const fine = (diameter === 'printed' ? printed : withheld).sites.flatMap((x) => (x.mean_log_error !== null && x.mean_log_error < 0 ? [Math.exp(-x.mean_log_error)] : []));
    const parts = [
      s.minTimes !== null && s.maxTimes !== null
        ? t(`${timesRange(s.minTimes, s.maxTimes, lang)} times too coarse at ${quarries(s.coarse.length, lang)}`, `en ${quarries(s.coarse.length, lang)} tamaños ${veces(timesRange(s.minTimes, s.maxTimes, lang))} los medidos`)
        : null,
      fine.length
        ? t(`${timesRange(Math.min(...fine), Math.max(...fine), lang)} times too fine at ${s.fine.map(siteName).join(' and ')}`, `en ${s.fine.map(siteName).join(' y ')} tamaños ${veces(timesRange(Math.min(...fine), Math.max(...fine), lang))} menores`)
        : null,
    ];
    return parts.filter(Boolean).join(t(', and ', ', y '));
  };
  const pairs = withheld.sites.flatMap((x) => {
    const known = printed.sites.find((y) => y.site === x.site)?.mae_log;
    return x.mae_log === null || known === null || known === undefined ? [] : [{ unknown: x.mae_log, known }];
  });
  const larger = pairs.filter((p) => p.unknown > p.known).length;
  const smaller = pairs.filter((p) => p.unknown < p.known).length;
  return (
    <>
      {t(
        `At the ${quarries(em.sites.length, 'en')} quarries outside the corpus with their diameter withheld it is ${factors('withheld')}; with the printed diameter it is ${factors('printed')}. Withholding the diameter made the error larger at ${larger} of the ${pairs.length} quarries and smaller at ${smaller}.`,
        `En las ${quarries(em.sites.length, 'es')} canteras fuera del corpus, sin su diámetro, da ${factors('withheld')}; con el diámetro impreso da ${factors('printed')}. Sin el diámetro, el error fue mayor en ${larger} de las ${pairs.length} canteras y menor en ${smaller}.`,
      )}
    </>
  );
}

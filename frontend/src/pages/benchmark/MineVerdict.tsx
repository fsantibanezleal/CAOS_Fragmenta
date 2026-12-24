/**
 * The declared test of the mine hypotheses (engine 0.12.0, docs/design/features/next-blast/ NX-010), read from the benchmark's
 * `mine_hypotheses.test`: the four questions with their outcome under both resamplings, the comparisons that decided them, the
 * error and the coverage by number of measured blasts, and what the test does not support. Shown on the Benchmark page and in the
 * methodology topic of the method. The method is no arm of the benchmark: it asks for measured blasts of the same mine, and the
 * three protocols hand an arm none. Every figure and outcome is read from the artifact; a planted outcome changes the text.
 */

import { useShellLang } from '@fasl-work/caos-app-shell';

import type { BenchmarkArtifact } from '../../lib/contract.types';
import { f, iv } from '../../lib/facts';
import { notAvailable } from '../../lib/format';
import { betterWithNothing, compared, deciding, listed, OUTCOME, question, QUESTIONS, testStatement } from '../../lib/mineText';
import { tr } from './shared';

const TITLE = { en: 'The mine hypotheses', es: 'Las hipótesis de mina' };
const SHOWN = ['mine-hypotheses', 'mean-of-measured', 'back-solved-rock-factor'] as const;

/** `under` is for the methodology part: its own heading names the method and its callout carries the statement. */
export function MineVerdict({ b, under = false }: { b: BenchmarkArtifact; under?: boolean }) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = tr(es);
  const report = b.mine_hypotheses;
  const heading = under ? t('Its declared test', 'Su prueba declarada') : TITLE[lang];
  if (!report) {
    return (
      <div data-method="mine-hypotheses">
        <h4>{heading}</h4>
        <p>
          {notAvailable()}: {t('the benchmark carries no declared test of the mine hypotheses', 'el benchmark no trae la prueba declarada de las hipótesis de mina')}.
        </p>
      </div>
    );
  }
  const { test, prior } = report;
  const { training, test: held } = test.declared;
  const better = betterWithNothing(test);
  const softer = QUESTIONS.flatMap((x) => question(test, x.id).comparisons.filter((c) => c.rule !== 'interval below zero'));
  const softHeld = softer.filter((c) => c.holds).length;
  const scoreName = (score: string) => (score === 'crps' ? 'CRPS' : t('error', 'error'));
  const tone = (outcome: keyof typeof OUTCOME) => (outcome === 'supported' ? 'fr-ok' : outcome === 'refuted' ? 'fr-bad' : undefined);
  return (
    <div data-method="mine-hypotheses" data-outcomes={QUESTIONS.map((x) => question(test, x.id).outcome).join(' ')}>
      <h4>{heading}</h4>
      {under ? null : <p>{testStatement(report, lang)}</p>}
      <p>
        {t(
          `The method, the ${training.blasts} blasts of ${training.sites} sites it learned from, the ${held.sites} test sites from ${held.papers} papers, the four questions and the rule of each were fixed on ${test.declared.on} and hashed before any size of the test sites was scored, and the test was run once. The error is the mean absolute error of the logarithm of the mean size over the blasts not measured, averaged over ${test.declared.draws} draws of the measured ones and then over sites. The CRPS, the continuous ranked probability score, judges the whole distribution. An interval of a difference comes from ${test.declared.resamples} resamples; a question is supported only when every interval that decides it is below zero.`,
          `El método, las ${training.blasts} voladuras de ${training.sites} sitios de las que aprendió, los ${held.sites} sitios de prueba de ${held.papers} artículos, las cuatro preguntas y la regla de cada una se fijaron con fecha ${test.declared.on} y con su resumen criptográfico antes de puntuar ningún tamaño de los sitios de prueba, y la prueba se corrió una vez. El error es el error absoluto medio del logaritmo del tamaño medio sobre las voladuras no medidas, promediado sobre ${test.declared.draws} sorteos de las medidas y luego sobre los sitios. El CRPS, el puntaje de probabilidad ordenada continua, juzga la distribución completa. El intervalo de una diferencia sale de ${test.declared.resamples} remuestreos; una pregunta queda sostenida solo cuando todos los intervalos que la deciden están bajo cero.`,
        )}{' '}
        {t('Digest of the declaration:', 'Resumen de la declaración:')} <code className="fr-digest">{test.declared.sha256}</code>
      </p>
      <div className="fr-scroll-x" data-table="mine-questions">
        <table className="fr-table">
          <thead>
            <tr>
              <th>{t('question', 'pregunta')}</th>
              <th>{t('sites', 'sitios')}</th>
              <th>{t('outcome, mines resampled', 'resultado, remuestreando minas')}</th>
              <th>{t('outcome, papers resampled', 'resultado, remuestreando artículos')}</th>
              <th>{t('against', 'frente a')}</th>
              <th>{t('score', 'puntaje')}</th>
              <th>{t('difference', 'diferencia')}</th>
              <th>{t('90 percent interval, mines', 'intervalo de 90 por ciento, minas')}</th>
              <th>{t('90 percent interval, papers', 'intervalo de 90 por ciento, artículos')}</th>
            </tr>
          </thead>
          <tbody>
            {QUESTIONS.flatMap(({ id, title }) => {
              const q = question(test, id);
              const rows = deciding(q);
              return rows.map((c, i) => (
                <tr key={`${id}-${c.method}`} data-question={id}>
                  {i === 0 ? (
                    <>
                      <td rowSpan={rows.length}>{title[lang]}</td>
                      <td rowSpan={rows.length}>{q.sites}</td>
                      <td rowSpan={rows.length} className={tone(q.outcome)} data-outcome={q.outcome}>{OUTCOME[q.outcome][lang]}</td>
                      <td rowSpan={rows.length} className={tone(q.outcome_by_paper)} data-outcome-by-paper={q.outcome_by_paper}>{OUTCOME[q.outcome_by_paper][lang]}</td>
                    </>
                  ) : null}
                  <td>{compared(c.method, lang)}</td>
                  <td>{scoreName(c.score)}</td>
                  <td>{f(c.difference, 4)}</td>
                  <td className={c.interval[1] < 0 ? 'fr-ok' : 'fr-bad'}>{iv(c.interval, 4, es)}</td>
                  <td className={c.interval_by_paper[1] < 0 ? 'fr-ok' : 'fr-bad'}>{iv(c.interval_by_paper, 4, es)}</td>
                </tr>
              ));
            })}
          </tbody>
        </table>
      </div>
      <p>
        {t(
          `The two questions on the size carried ${softer.length} further comparisons with a weaker rule, a lower mean error or a loss under 0.02 against other learned methods; ${softHeld === softer.length ? 'all of them hold' : `${softHeld} of them hold`}, and none can turn a refuted question.`,
          `Las dos preguntas sobre el tamaño traían ${softer.length} comparaciones más con una regla más débil, un error medio menor o una pérdida bajo 0,02 frente a otros métodos aprendidos; ${softHeld === softer.length ? 'todas se cumplen' : `se cumplen ${softHeld}`}, y ninguna puede dar vuelta una pregunta refutada.`,
        )}{' '}
        {better.length
          ? t(
              `With nothing measured the method has an error of ${f(test.errors['mine-hypotheses'][0])}, and ${better.length} others told the same two facts had a lower one: ${listed(better.map((x) => `${compared(x.id, 'en')} (${f(x.error)})`), 'en')}.`,
              `Sin nada medido el método tiene un error de ${f(test.errors['mine-hypotheses'][0])}, y otros ${better.length} a los que se dieron los mismos dos datos tuvieron uno menor: ${listed(better.map((x) => `${compared(x.id, 'es')} (${f(x.error)})`), 'es')}.`,
            )
          : t('With nothing measured no other method of the test had a lower error.', 'Sin nada medido ningún otro método de la prueba tuvo un error menor.')}
      </p>
      <div className="fr-scroll-x" data-table="mine-by-measured">
        <table className="fr-table">
          <caption>{t('Error and coverage on the test sites, by number of measured blasts of the new mine', 'Error y cobertura en los sitios de prueba, según el número de voladuras medidas de la mina nueva')}</caption>
          <thead>
            <tr>
              <th>{t('measured blasts', 'voladuras medidas')}</th>
              <th>{t('sites', 'sitios')}</th>
              {SHOWN.map((id) => <th key={id}>{t('error, ', 'error, ')}{compared(id, lang)}</th>)}
              <th>{t('share of blasts inside the 90 percent interval', 'parte de las voladuras dentro del intervalo de 90 por ciento')}</th>
            </tr>
          </thead>
          <tbody>
            {test.measured.map((k, i) => (
              <tr key={k}>
                <td>{k}</td>
                <td>{test.sites[i]}</td>
                {SHOWN.map((id) => <td key={id}>{test.errors[id][i] == null ? '' : f(test.errors[id][i])}</td>)}
                <td>{f(test.coverage[i])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        {t(
          `Two limits. At ${held.sites_partly_read} of the ${held.sites} sites two sizes each had been printed in transcription notes before the declaration. And what the App runs is not what was tested: after the test the method was learned again on all ${prior.meta.n_mines} sites, the test sites among them, and no test covers that version.`,
          `Dos límites. En ${held.sites_partly_read} de los ${held.sites} sitios dos tamaños de cada uno se habían impreso en notas de transcripción antes de la declaración. Y lo que corre la App no es lo que se probó: después de la prueba el método se aprendió de nuevo con los ${prior.meta.n_mines} sitios, los de prueba entre ellos, y ninguna prueba cubre esa versión.`,
        )}
      </p>
    </div>
  );
}

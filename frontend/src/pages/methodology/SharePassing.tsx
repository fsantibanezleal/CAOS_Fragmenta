/**
 * The percent of the pile under one size, the eighth method this product proposes (engine 0.13.0): the next blast of a mine that
 * reports one number per blast and never a mean size. The line between a percent and a size, what the spread of the curves adds to
 * the interval, two answered examples and the outcome of the declared test come from the benchmark's `share_passing`; the App's
 * "The next blast" view runs the method on the reader's own blasts. One `method` section of the pooling topic, its last part.
 */

import { Callout, Cite, Equation, useShellLang } from '@fasl-work/caos-app-shell';

import { SECTION_REFS } from '../../data/citations';
import { position } from '../../engine/sharePassing';
import { iv } from '../../lib/facts';
import { notAvailable, num } from '../../lib/format';
import { points, shareStatement } from '../../lib/shareText';
import { ShareVerdict } from '../benchmark/ShareVerdict';
import { Part, type PartProps } from './Part';
import type { TopicData } from './shared';

/** The predicted shares the table of the added variance is read at. */
const AT = [0.5, 0.7, 0.8, 0.9, 0.95, 0.99] as const;

export default function SharePassing({ b, embedded, last }: TopicData & PartProps) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = (en: string, sp: string) => (es ? sp : en);
  const report = b?.share_passing;
  const line = report?.line;
  const added = (p: number) => (line ? Math.hypot(line.spread_sd_between_mines, line.spread_sd_within_a_mine) * Math.abs(position(line, p)) : NaN);
  const fixture = (name: string) => report?.fixtures.find((x) => x.name === name);
  /** The mines whose printed curves give the line: the ones the wider interval was measured on. */
  const curves = report?.test.after_the_test.where.find((w) => w.id === 'open-80')?.sites;
  const alike = fixture('shares-alike');
  const differ = fixture('shares-that-differ');
  const percents = (x: NonNullable<typeof alike>) => x.measured.map((m) => points(m.passing, lang, 0)).join(', ');
  const span = (x: NonNullable<typeof alike>) => iv([x.answer.interval_90[0] * 100, x.answer.interval_90[1] * 100], 0, es);
  return (
    <Part embedded={embedded} title={{ en: 'The percent under one size', es: 'El porcentaje bajo un tamaño' }} refs={SECTION_REFS['m-share']}>
      <p>
        {t(
          'Many mines never report a mean size. They report one number per blast, the percent of the pile that their crusher takes, or that their loader can lift, and that is also the number a plan is judged by. A method that asks for mean sizes has nothing to offer them. This one reads that percent at the blasts already measured and predicts it for the next one, with its interval and the chance of reaching a target. It rests on the mine hypotheses: only the way in and the way out are new.',
          'Muchas minas nunca informan un tamaño medio. Informan un número por voladura, el porcentaje de la pila que admite su chancadora o que puede levantar su equipo de carga, y ese es también el número con que se juzga un plan. Un método que pide tamaños medios no tiene nada que ofrecerles. Este lee ese porcentaje en las voladuras ya medidas y lo predice para la próxima, con su intervalo y la probabilidad de alcanzar una meta. Se apoya en las hipótesis de mina: solo la entrada y la salida son nuevas.',
        )}
      </p>
      <Equation
        tex={String.raw`\ln x_{50}=\ln s-\psi\,g(p),\qquad g(p)=\ln\frac{-\ln(1-p)}{\ln 2}`}
        caption={t(
          'From a percent to a size. p is the share of the pile under the size s, x_50 the mean size, and ψ the spread of the size curve, the inverse of the uniformity index of Rosin and Rammler, for whom a curve is a straight line in these coordinates. The same line read the other way gives the share back.',
          'De un porcentaje a un tamaño. p es la parte de la pila bajo el tamaño s, x_50 el tamaño medio y ψ la dispersión de la curva de tamaños, el inverso del índice de uniformidad de Rosin y Rammler, para quienes una curva es una recta en estas coordenadas. La misma recta leída al revés devuelve la parte.',
        )}
      />
      <p>
        {line
          ? t(
              `A mine that reports one percent does not know its ψ. The method gives every blast the mean of ${curves} other mines whose papers print two or more points of their curves, ${num(line.spread, 3, lang)}, a uniformity index of ${num(1 / line.spread, 2, lang)}. Each measured percent becomes a mean size, the mine hypotheses answer with a mean size and a distribution, with nothing in them changed, and the answer goes back to a percent at the same size on the same line. A percent is read between ${points(line.readable[0], 'en')} and ${points(line.readable[1], 'en')}: a pile without a single block is a measured blast like any other, and the line has no size for exactly 100.`,
              `Una mina que informa un solo porcentaje no conoce su ψ. El método da a cada voladura la media de otras ${curves} minas cuyos artículos imprimen dos o más puntos de sus curvas, ${num(line.spread, 3, lang)}, un índice de uniformidad de ${num(1 / line.spread, 2, lang)}. Cada porcentaje medido pasa a ser un tamaño medio, las hipótesis de mina responden con un tamaño medio y una distribución, sin cambiar nada en ellas, y la respuesta vuelve a un porcentaje al mismo tamaño y sobre la misma recta. Un porcentaje se lee entre ${points(line.readable[0], 'es')} y ${points(line.readable[1], 'es')}: una pila sin un solo bloque es una voladura medida como cualquier otra, y la recta no tiene un tamaño para el 100 exacto.`,
            )
          : `${notAvailable()}: ${t('the benchmark carries no line between a percent and a size', 'el benchmark no trae la recta entre un porcentaje y un tamaño')}.`}{' '}
        <Cite id="amoako2022" /> <Cite id="kuznetsov1973" />
      </p>
      <Equation
        tex={String.raw`v^{(h)}_{\text{answer}}=v^{(h)}+\big(\sigma_b^2+\sigma_w^2\big)\,g(\hat p)^2`}
        caption={t(
          'What one percent cannot say. No two curves are equally steep: if the spread of a blast is off by a certain amount, the size read from its percent is off by that amount times g(p). So the variance v of every hypothesis grows by the variance of the spread between mines, σ_b², plus that between the blasts of one mine, σ_w², times the square of g at the predicted percent. The percent itself does not move.',
          'Lo que un porcentaje no puede decir. No hay dos curvas igual de empinadas: si la dispersión de una voladura difiere en cierta cantidad, el tamaño leído de su porcentaje difiere en esa cantidad por g(p). Así, la varianza v de cada hipótesis crece en la varianza de la dispersión entre minas, σ_b², más la que hay entre las voladuras de una mina, σ_w², por el cuadrado de g en el porcentaje predicho. El porcentaje mismo no se mueve.',
        )}
      />
      {line ? (
        <>
          <p>
            {t(
              `On those curves σ_b is ${num(line.spread_sd_between_mines, 2, lang)} and σ_w ${num(line.spread_sd_within_a_mine, 2, lang)}. Where half the pile passes, the percent and the mean size say the same thing and nothing is added; near 100 percent a percent says little about the size, and the interval has to say so. What is added is the square of this, a variance:`,
              `En esas curvas σ_b es ${num(line.spread_sd_between_mines, 2, lang)} y σ_w ${num(line.spread_sd_within_a_mine, 2, lang)}. Donde pasa la mitad de la pila, el porcentaje y el tamaño medio dicen lo mismo y no se suma nada; cerca del 100 por ciento un porcentaje dice poco del tamaño, y el intervalo tiene que decirlo. Lo que se suma es el cuadrado de esto, una varianza:`,
            )}
          </p>
          <div className="fr-scroll-x" data-table="share-added">
            <table className="fr-table">
              <thead>
                <tr>
                  <th>{t('predicted percent', 'porcentaje predicho')}</th>
                  {AT.map((p) => <th key={p}>{points(p, lang, 0)}</th>)}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{t('standard deviation of the added error, in the logarithm of the size', 'desviación estándar del error que se suma, en el logaritmo del tamaño')}</td>
                  {AT.map((p) => <td key={p}>{num(added(p), 2, lang)}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      ) : null}
      <p>
        {alike && differ
          ? t(
              `The App shows both ends with invented blasts of an andesite quarry in Indonesia at a ${num(alike.size_m * 100, 0, lang)} cm crusher. Three blasts that gave ${percents(alike)} percent lead to ${points(alike.answer.passing, lang)} for a plan with a little more powder, and to an interval of ${span(alike)}; three that gave ${percents(differ)} lead to ${points(differ.answer.passing, lang)} and to ${span(differ)}. The chart there draws the chance of at least each percent and not a density: a percent ends at 100, where a density of a pile almost without blocks rises without limit, and the chance is what a planner asks for.`,
              `La App muestra ambos extremos con voladuras inventadas de una cantera de andesita en Indonesia con una chancadora de ${num(alike.size_m * 100, 0, lang)} cm. Tres voladuras que dieron ${percents(alike)} por ciento llevan a ${points(alike.answer.passing, lang)} para un plan con un poco más de explosivo, y a un intervalo de ${span(alike)}; tres que dieron ${percents(differ)} llevan a ${points(differ.answer.passing, lang)} y a ${span(differ)}. El gráfico de allí dibuja la probabilidad de al menos cada porcentaje y no una densidad: un porcentaje acaba en 100, donde la densidad de una pila casi sin bloques crece sin límite, y la probabilidad es lo que pregunta quien planifica.`,
            )
          : null}
      </p>
      {b ? <ShareVerdict b={b} under /> : <p>{notAvailable()}</p>}
      <Callout variant={embedded && !last ? 'note' : 'honest'} title={t('What the evidence supports and what it does not', 'Qué sostiene la evidencia y qué no')}>
        {report
          ? t(
              `${shareStatement(report, 'en')} The gain over the usual practice is small beside what is left: ${points(report.test.error, 'en', 0)} points of error is a lot for a mine that plans its crusher by it. The method answers for the kind of mine it was tested on, and its percents were read almost always on photographs, which miss the fines and what lies under the surface of the pile. The measured percents and the answer have to be of one size; two sizes per blast would say how steep the curve is, and this method does not read them.`,
              `${shareStatement(report, 'es')} La ganancia sobre la práctica usual es poca al lado de lo que queda: ${points(report.test.error, 'es', 0)} puntos de error es mucho para una mina que planifica su chancadora con ese número. El método responde por la clase de mina en que se probó, y sus porcentajes se leyeron casi siempre en fotografías, que no ven los finos ni lo que hay bajo la superficie de la pila. Los porcentajes medidos y la respuesta tienen que ser de un mismo tamaño; dos tamaños por voladura dirían qué tan empinada es la curva, y este método no los lee.`,
            )
          : `${notAvailable()}: ${t('the benchmark carries no declared test of the percent under one size', 'el benchmark no trae la prueba declarada del porcentaje bajo un tamaño')}.`}{' '}
        <Cite id="gneiting2007" />
      </Callout>
    </Part>
  );
}

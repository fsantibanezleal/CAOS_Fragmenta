/**
 * The whole size curve, the ninth method this product proposes (engine 0.14.0): the next blast of a mine that keeps the size curve
 * of its piles. The two spreads, what a measured curve changes in them, what stays uncertain, the lengths nobody wrote down, two
 * answered examples and the outcome of the declared test come from the benchmark's `size_curve`; the App's "The next blast" view
 * runs the method on the reader's own curves. One `method` section of the pooling topic, its last part.
 */

import { Callout, Cite, Equation, useShellLang } from '@fasl-work/caos-app-shell';

import { SECTION_REFS } from '../../data/citations';
import type { SideSpread } from '../../lib/contract.types';
import { curveStatement, factorOf } from '../../lib/curveText';
import { iv } from '../../lib/facts';
import { notAvailable, num } from '../../lib/format';
import { CurveVerdict } from '../benchmark/CurveVerdict';
import { Part, type PartProps } from './Part';
import type { TopicData } from './shared';

/** How much of a mine's own spread the answer takes after `k` curves. */
const weightOf = (s: SideSpread, k: number) => (k * s.between) / (k * s.between + s.within);

export default function SizeCurve({ b, embedded, last }: TopicData & PartProps) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = (en: string, sp: string) => (es ? sp : en);
  const report = b?.size_curve;
  const shape = report?.shape;
  const usual = report?.usual;
  const fixture = (name: string) => report?.fixtures.find((x) => x.name === name);
  const alike = fixture('curves-alike');
  const differ = fixture('curves-that-differ');
  type Fixture = NonNullable<typeof alike>;
  /** What an example answers at 80 percent, in centimetres. */
  const at80 = (x: Fixture) => num(x.answer.size_m[x.answer.shares.indexOf(0.8)] * 100, 0, lang);
  const span80 = (x: Fixture) => iv(x.answer.interval_90_m[x.answer.shares.indexOf(0.8)].map((v) => v * 100) as [number, number], 0, es);
  const sides = shape
    ? [
        { id: 'coarse', label: t('over the mean size, ψ_c', 'sobre el tamaño medio, ψ_c'), s: shape.coarse },
        { id: 'fine', label: t('under it, ψ_f', 'bajo él, ψ_f'), s: shape.fine },
      ]
    : [];
  return (
    <Part embedded={embedded} title={{ en: 'The whole size curve', es: 'La curva de tamaños completa' }} refs={SECTION_REFS['m-curve']}>
      <p>
        {t(
          'A mean size says little to those who receive the pile. A crusher is stopped by its blocks, a leach pad by its fines. A mine that photographs its piles has the whole curve of each one, and plans the next blast with the mean of those curves or with a rock factor solved from them. This method reads the measured curves and answers with the size that every percent from 10 to 90 of the next pile will pass, with an interval at each and the chance of meeting a size.',
          'Un tamaño medio dice poco a quienes reciben la pila. A una chancadora la detienen los bloques, a una pila de lixiviación los finos. Una mina que fotografía sus pilas tiene la curva completa de cada una, y planifica la próxima voladura con la media de esas curvas o con un factor de roca despejado de ellas. Este método lee las curvas medidas y responde con el tamaño bajo el que quedará cada porcentaje de la próxima pila, de 10 a 90, con un intervalo en cada uno y la probabilidad de cumplir un tamaño.',
        )}
      </p>
      <Equation
        tex={String.raw`\ln x_p=\ln x_{50}+\psi\,g(p),\qquad g(p)=\ln\frac{-\ln(1-p)}{\ln 2},\qquad \psi=\begin{cases}\psi_c & p>\tfrac12\\ \psi_f & p<\tfrac12\end{cases}`}
        caption={t(
          'x_p is the size that a share p of the pile passes. In these coordinates the curve of Rosin and Rammler is one straight line. The curves that photographs of a pile give bend at the mean size, so the method uses two spreads, ψ_c for the blocks and ψ_f for the fines. The mean size x_50 is the answer of the mine hypotheses, unchanged.',
          'x_p es el tamaño bajo el que queda una parte p de la pila. En estas coordenadas la curva de Rosin y Rammler es una sola recta. Las curvas que dan las fotografías de una pila se doblan en el tamaño medio, y por eso el método usa dos dispersiones, ψ_c para los bloques y ψ_f para los finos. El tamaño medio x_50 es la respuesta de las hipótesis de mina, sin cambios.',
        )}
      />
      <Equation
        tex={String.raw`\hat\psi=m+(\bar\psi-m)\,\frac{k\,\sigma_b^2}{k\,\sigma_b^2+\sigma_w^2}`}
        caption={t(
          'The spread of a side after k measured curves that reach that side and whose spreads average ψ̄. It starts at m, the mean of the other mines, and moves towards the mine’s own curves: far when mines differ much, σ_b², and little when the blasts of one mine already differ much, σ_w².',
          'La dispersión de un lado tras k curvas medidas que alcanzan ese lado y cuyas dispersiones promedian ψ̄. Parte de m, la media de las otras minas, y se mueve hacia las curvas de la mina: mucho cuando las minas difieren mucho entre sí, σ_b², y poco cuando ya difieren mucho las voladuras de una misma mina, σ_w².',
        )}
      />
      {shape ? (
        <div className="fr-scroll-x" data-table="curve-spreads">
          <table className="fr-table">
            <caption>{t('What the printed curves of other mines say of each spread, and how much of a mine’s own spread the answer takes', 'Lo que dicen de cada dispersión las curvas impresas de otras minas, y cuánto de la dispersión propia de una mina toma la respuesta')}</caption>
            <thead>
              <tr>
                <th>{t('spread', 'dispersión')}</th>
                <th>{t('mean m', 'media m')}</th>
                <th>{t('variance between mines', 'varianza entre minas')}</th>
                <th>{t('variance between blasts', 'varianza entre voladuras')}</th>
                <th>{t('covariance c with the mean size', 'covarianza c con el tamaño medio')}</th>
                <th>{t('after one curve, %', 'tras una curva, %')}</th>
                <th>{t('after three, %', 'tras tres, %')}</th>
              </tr>
            </thead>
            <tbody>
              {sides.map(({ id, label, s }) => (
                <tr key={id} data-side={id}>
                  <td>{label}</td>
                  <td>{num(s.mean, 3, lang)}</td>
                  <td>{num(s.between, 3, lang)}</td>
                  <td>{num(s.within, 3, lang)}</td>
                  <td>{num(s.covariance, 3, lang)}</td>
                  <td>{num(weightOf(s, 1) * 100, 0, lang)}</td>
                  <td>{num(weightOf(s, 3) * 100, 0, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>
          {notAvailable()}: {t('the benchmark carries no spreads of the size curve', 'el benchmark no trae las dispersiones de la curva de tamaños')}.
        </p>
      )}
      <Equation
        tex={String.raw`\operatorname{var}\ln x_p=\operatorname{var}\ln x_{50}+g(p)^2\Big(\sigma_w^2+\frac{\sigma_b^2\,\sigma_w^2}{k\,\sigma_b^2+\sigma_w^2}\Big)+2\,g(p)\,c`}
        caption={t(
          'What stays uncertain at each percent: the mean size, the spread of the next blast around that of its mine, what k curves still leave unknown of the mine’s, and c, the covariance of the spread with the mean size of the same blast. Over the mean size c is negative: a pile coarser than its design says is a little less spread there. The variance is kept above a floor of 0.0001, which works in ordinary cases, because c is one number for all mines.',
          'Lo que queda incierto en cada porcentaje: el tamaño medio, la dispersión de la próxima voladura en torno a la de su mina, lo que k curvas aún no dicen de la de la mina, y c, la covarianza de la dispersión con el tamaño medio de la misma voladura. Sobre el tamaño medio c es negativa: una pila más gruesa de lo que dice su diseño está algo menos dispersa allí. La varianza se mantiene sobre un piso de 0,0001, que actúa en casos corrientes, porque c es un solo número para todas las minas.',
        )}
      />
      <p>
        {usual
          ? t(
              `Many logs leave a length of the pattern out. The method fills it from the usual proportions of the mines it learned from, a spacing of ${num(usual.spacing_over_burden, 2, 'en')} burdens, a bench of ${num(usual.bench_height_over_burden, 1, 'en')}, a burden of ${num(usual.burden_over_diameter, 0, 'en')} hole diameters, and says which lengths it filled. A filled length enters the size the design predicts and is never read as if it had been measured.`,
              `Muchos registros omiten una longitud de la malla. El método la completa con las proporciones usuales de las minas de las que aprendió, un espaciamiento de ${num(usual.spacing_over_burden, 2, 'es')} bordos, un banco de ${num(usual.bench_height_over_burden, 1, 'es')}, un bordo de ${num(usual.burden_over_diameter, 0, 'es')} diámetros de barreno, y dice qué longitudes completó. Una longitud completada entra en el tamaño que predice el diseño y nunca se lee como si se hubiera medido.`,
            )
          : null}{' '}
        <Cite id="amoako2022" /> <Cite id="kuznetsov1973" />
      </p>
      <p>
        {alike && differ
          ? t(
              `The App shows both ends with invented curves of a granite quarry in Ghana. Three curves that agree lead, for a plan with more powder, to 80 percent of the pile under ${at80(alike)} cm, with an interval of ${span80(alike)}; three that differ lead to ${at80(differ)} cm and to ${span80(differ)}.`,
              `La App muestra ambos extremos con curvas inventadas de una cantera de granito en Ghana. Tres curvas que coinciden llevan, para un plan con más explosivo, a un 80 por ciento de la pila bajo ${at80(alike)} cm, con un intervalo de ${span80(alike)}; tres que difieren llevan a ${at80(differ)} cm y a ${span80(differ)}.`,
            )
          : null}
      </p>
      {b ? <CurveVerdict b={b} under /> : <p>{notAvailable()}</p>}
      <Callout variant={embedded && !last ? 'note' : 'honest'} title={t('What the evidence supports and what it does not', 'Qué sostiene la evidencia y qué no')}>
        {report
          ? t(
              `${curveStatement(report, 'en')} The gain is small beside what is left: the size at a percent is still missed by a factor of ${factorOf(report.test.error['size-curve'].curve, 'en')} on average. The curves of the test are what software reads on photographs, so the method predicts what the photographs will say. Each percent has an interval of its own, which is not a band that holds the whole curve at once.`,
              `${curveStatement(report, 'es')} La ganancia es poca al lado de lo que queda: el tamaño en un porcentaje aún se yerra por un factor de ${factorOf(report.test.error['size-curve'].curve, 'es')} en promedio. Las curvas de la prueba son lo que un programa lee en fotografías, así que el método predice lo que dirán las fotografías. Cada porcentaje tiene su propio intervalo, que no es una banda que contenga la curva entera a la vez.`,
            )
          : `${notAvailable()}: ${t('the benchmark carries no declared test of the size curve', 'el benchmark no trae la prueba declarada de la curva de tamaños')}.`}{' '}
        <Cite id="gneiting2007" />
      </Callout>
    </Part>
  );
}

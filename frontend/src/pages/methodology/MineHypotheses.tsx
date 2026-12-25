/**
 * The mine hypotheses, the seventh method this product proposes (engine 0.12.0): the next blast of a mine from its measured blasts,
 * with an uncertainty those blasts decide. The weights, the fixtures that show how the measured blasts move them and the outcome of
 * the declared test come from the benchmark's `mine_hypotheses`; the App's "The next blast" view runs the method on the reader's own
 * blasts. One `method` section of the pooling topic, its seventh part.
 */

import { Callout, Cite, Equation, useShellLang } from '@fasl-work/caos-app-shell';

import { SECTION_REFS } from '../../data/citations';
import type { MineHypothesesReport } from '../../lib/contract.types';
import { f, iv } from '../../lib/facts';
import { notAvailable, num } from '../../lib/format';
import { testStatement } from '../../lib/mineText';
import { MineVerdict } from '../benchmark/MineVerdict';
import { Part, type PartProps } from './Part';
import type { TopicData } from './shared';

/** The weight of the two smallest scatters in a fixture's beliefs: how far the method believes this mine's like blasts agree. */
const quiet = (report: MineHypothesesReport, name: string): number => {
  const scatter = report.fixtures.find((x) => x.name === name)?.answer.beliefs.scatter as number[] | undefined;
  return scatter ? scatter[0] + scatter[1] : NaN;
};

export default function MineHypotheses({ b, embedded, last }: TopicData & PartProps) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = (en: string, sp: string) => (es ? sp : en);
  const report = b?.mine_hypotheses;
  const prior = report?.prior;
  const example = (name: string) => report?.fixtures.find((x) => x.name === name)?.answer;
  const alike = example('three-alike');
  const differ = example('three-that-differ');
  const list = (values: readonly number[], digits: number) => values.map((v) => num(v, digits, lang)).join(es ? '; ' : ', ');
  return (
    <Part embedded={embedded} title={{ en: 'The mine hypotheses', es: 'Las hipótesis de mina' }} refs={SECTION_REFS['m-mines']}>
      <p>
        {t(
          'A mine that has fired and measured three blasts asks what the next one will give, and how sure that answer is. Three sizes of 30, 29 and 31 cm and three sizes of 18, 52 and 27 cm have almost the same mean and do not deserve the same confidence. A method that carries one spread, learned over many mines, gives both the same interval. This one asks what kind of mine it is looking at: it holds a list of hypotheses of how the sizes of a mine can behave, weighs them by what other mines taught it, and weighs them again with the measured blasts of the mine at hand. What it adds is in the interval, not in the size.',
          'Una mina que ya disparó y midió tres voladuras pregunta qué dará la próxima y qué tan segura es esa respuesta. Tres tamaños de 30, 29 y 31 cm y tres tamaños de 18, 52 y 27 cm tienen casi la misma media y no merecen la misma confianza. Un método que lleva una sola dispersión, aprendida sobre muchas minas, da a ambos el mismo intervalo. Este pregunta qué clase de mina tiene delante: guarda una lista de hipótesis de cómo pueden comportarse los tamaños de una mina, las pondera con lo que le enseñaron otras minas y las vuelve a ponderar con las voladuras medidas de la mina en cuestión. Lo que agrega está en el intervalo, no en el tamaño.',
        )}
      </p>
      <Equation
        tex={String.raw`\ln x_{50,i}=\mathbf f_i^{\top}\boldsymbol\beta+a+s\,z_i+g(\mathbf d_i)+e_i,\qquad K^{(h)}_{ij}=\sigma_a^2+\sigma_s^2 z_i z_j+\sigma_g^2\,e^{-\lVert\mathbf d_i-\mathbf d_j\rVert^2/2\ell^2}+\sigma_e^2\,\delta_{ij}`}
        caption={t(
          'A mine under hypothesis h. The product of f_i and β is what all mines share: a mean, a slope on the design term, and one level for what the mine works and one for its country. a is the level of this mine, s how strongly its sizes answer to z_i, Kuznetsov’s design term centred on the other mines, g what blasts of like design d share beyond that, and e the scatter of single blasts. K is the covariance of the mine’s blasts, and h fixes its four scales.',
          'Una mina bajo la hipótesis h. El producto de f_i y β es lo que comparten todas las minas: una media, una pendiente sobre el término de diseño, y un nivel por lo que explota la mina y otro por su país. a es el nivel de esta mina, s con cuánta fuerza sus tamaños responden a z_i, el término de diseño de Kuznetsov centrado en las otras minas, g lo que comparten más allá de eso las voladuras de diseño d parecido, y e la dispersión de cada voladura. K es la covarianza de las voladuras de la mina, y h fija sus cuatro escalas.',
        )}
      />
      <p>
        {prior
          ? t(
              `The four scales are the four things a mine can be. How far its level sits from the others, σ_a, can be ${list(prior.levels, 2)}; how much its answer to the design departs from the shared slope, σ_s, ${list(prior.strengths, 2)}; what like designs share, σ_g with its reach ℓ, nothing or one of nine pairs; and how much two blasts of one design differ, σ_e, ${list(prior.scatters, 2)}. All are in the logarithm of the size, so 0.18 is about 20 percent. Every combination is a hypothesis: ${prior.levels.length} × ${prior.strengths.length} × ${prior.like_designs.length} × ${prior.scatters.length} = ${prior.levels.length * prior.strengths.length * prior.like_designs.length * prior.scatters.length}. The weight a hypothesis starts with, π, is the product of four tables learned by expectation maximisation from ${prior.meta.n_blasts} measured blasts of ${prior.meta.n_mines} mines and quarries: the probability of every hypothesis at every mine, then the tables as the mean of those probabilities, and again until they settle.`,
              `Las cuatro escalas son las cuatro cosas que una mina puede ser. Cuánto se aparta su nivel del de las otras, σ_a, puede ser ${list(prior.levels, 2)}; cuánto se aparta su respuesta al diseño de la pendiente compartida, σ_s, ${list(prior.strengths, 2)}; lo que comparten los diseños parecidos, σ_g con su alcance ℓ, nada o uno de nueve pares; y cuánto difieren dos voladuras del mismo diseño, σ_e, ${list(prior.scatters, 2)}. Todas están en el logaritmo del tamaño, así que 0,18 es cerca de un 20 por ciento. Cada combinación es una hipótesis: ${prior.levels.length} × ${prior.strengths.length} × ${prior.like_designs.length} × ${prior.scatters.length} = ${prior.levels.length * prior.strengths.length * prior.like_designs.length * prior.scatters.length}. El peso con que parte una hipótesis, π, es el producto de cuatro tablas aprendidas por maximización de la esperanza con ${prior.meta.n_blasts} voladuras medidas de ${prior.meta.n_mines} minas y canteras: la probabilidad de cada hipótesis en cada mina, luego las tablas como la media de esas probabilidades, y otra vez hasta que se estabilizan.`,
            )
          : `${notAvailable()}: ${t('the benchmark carries nothing learned from other mines', 'el benchmark no trae nada aprendido de otras minas')}.`}{' '}
        <Cite id="kuznetsov1973" /> <Cite id="dempster1977" />
      </p>
      <Equation
        tex={String.raw`w^{(h)}\propto\pi^{(h)}\,\mathcal N\!\big(\mathbf y_R;\,F_R\boldsymbol\beta,\,C^{(h)}_{RR}\big),\qquad p(\ln x_{50,*})=\sum_h w^{(h)}\,\mathcal N\!\big(\mu^{(h)},v^{(h)}\big)`}
        caption={t(
          'What the measured blasts R do. First they reweigh: the weight w of a hypothesis grows with how likely it made the measured log sizes y_R. Then each hypothesis predicts the planned blast * from them, with mean μ and variance v by the usual conditioning of a joint Gaussian, and the answer is the mixture. C is K plus the uncertainty of β and of a family or a country the method has not seen. The size is the exponential of the mixture’s mean, the interval its 5th and 95th percentiles.',
          'Lo que hacen las voladuras medidas R. Primero reponderan: el peso w de una hipótesis crece con cuán probable hacía los logaritmos medidos y_R. Luego cada hipótesis predice la voladura planificada * a partir de ellas, con media μ y varianza v por el condicionamiento usual de una gaussiana conjunta, y la respuesta es la mezcla. C es K más la incertidumbre de β y de una familia o un país que el método no ha visto. El tamaño es la exponencial de la media de la mezcla, y el intervalo sus percentiles 5 y 95.',
        )}
      />
      <p>
        {report && alike && differ
          ? t(
              `One blast says little about scatter; the second and the third say most. In the example the App opens with, a limestone quarry in Turkey with invented numbers, the weight of the two smallest scatters is ${f(quiet(report, 'nothing-measured'), 2)} with nothing measured, ${f(quiet(report, 'one-measured'), 2)} after one blast and ${f(quiet(report, 'three-alike'), 2)} after three that agree; after three that differ it is ${f(quiet(report, 'three-that-differ'), 2)}. The size is almost the same in both, ${num(alike.x50_m * 100, 1, lang)} and ${num(differ.x50_m * 100, 1, lang)} cm. The interval is not: ${iv(alike.interval_90_m.map((v) => v * 100) as [number, number], 0, es)} cm against ${iv(differ.interval_90_m.map((v) => v * 100) as [number, number], 0, es)} cm.`,
              `Una voladura dice poco de la dispersión; la segunda y la tercera dicen casi todo. En el ejemplo con que abre la App, una cantera de caliza en Turquía con números inventados, el peso de las dos dispersiones menores es ${f(quiet(report, 'nothing-measured'), 2)} sin nada medido, ${f(quiet(report, 'one-measured'), 2)} tras una voladura y ${f(quiet(report, 'three-alike'), 2)} tras tres que coinciden; tras tres que difieren es ${f(quiet(report, 'three-that-differ'), 2)}. El tamaño es casi el mismo en ambos, ${num(alike.x50_m * 100, 1, lang)} y ${num(differ.x50_m * 100, 1, lang)} cm. El intervalo no: ${iv(alike.interval_90_m.map((v) => v * 100) as [number, number], 0, es)} cm frente a ${iv(differ.interval_90_m.map((v) => v * 100) as [number, number], 0, es)} cm.`,
            )
          : null}
      </p>
      <p>
        {t(
          'What it needs is short: burden, spacing, bench height and powder factor of the plan, the same four and the mean size of each measured blast, what the mine works and its country. Hole diameter, stemming, in-situ block and Young’s modulus sharpen the answer and may stay unknown; an input that is not given sits at the mean of the other mines. The App’s Design group runs it in the browser on the reader’s own blasts, in the view “The next blast”. It is not an arm of the benchmark: the three protocols there hand a predictor no measured blast of the mine it is asked about.',
          'Lo que necesita es poco: el bordo, el espaciamiento, la altura de banco y el factor de carga del plan, los mismos cuatro y el tamaño medio de cada voladura medida, qué explota la mina y su país. El diámetro del barreno, el taco, el bloque in situ y el módulo de Young afinan la respuesta y pueden quedar desconocidos; una entrada que no se da se pone en la media de las otras minas. El grupo Diseño de la App lo corre en el navegador con las voladuras de quien lee, en la vista “La próxima voladura”. No es un predictor del benchmark: los tres protocolos de allí no entregan a un predictor ninguna voladura medida de la mina por la que se le pregunta.',
        )}
      </p>
      {b ? <MineVerdict b={b} under /> : <p>{notAvailable()}</p>}
      <Callout variant={embedded && !last ? 'note' : 'honest'} title={t('What the evidence supports and what it does not', 'Qué sostiene la evidencia y qué no')}>
        {report
          ? t(
              `${testStatement(report, 'en')} Most of the gain over the simple rules comes from the other mines: with one to three measured blasts, letting them reweigh the hypotheses moves the interval of one mine and has not been shown to improve the average score. The coverage is an average over mines: at a single mine the intervals can hold fewer, above all when a few blasts of a mine that scatters happen to agree. The method answers for the kind of mine it has seen, almost all of them surface blasts with sizes read mostly on photographs of the muckpile, which miss fines, and the interval is of one blast, not of the mean of a month of them. The families and the countries are coarse facts: a country with one mine carries mostly that mine.`,
              `${testStatement(report, 'es')} La mayor parte de la ganancia sobre las reglas simples viene de las otras minas: con una a tres voladuras medidas, dejar que ponderen de nuevo las hipótesis mueve el intervalo de una mina y no se ha mostrado que mejore el puntaje promedio. La cobertura es un promedio sobre minas: en una mina en particular los intervalos pueden contener menos, sobre todo cuando unas pocas voladuras de una mina que se dispersa coinciden por azar. El método responde por la clase de mina que ha visto, casi todas voladuras de superficie con tamaños leídos sobre todo en fotografías de la pila, que no ven los finos, y el intervalo es de una voladura, no de la media de un mes de ellas. Las familias y los países son datos gruesos: un país con una sola mina lleva sobre todo lo de esa mina.`,
            )
          : `${notAvailable()}: ${t('the benchmark carries no declared test of the mine hypotheses', 'el benchmark no trae la prueba declarada de las hipótesis de mina')}.`}
      </Callout>
    </Part>
  );
}

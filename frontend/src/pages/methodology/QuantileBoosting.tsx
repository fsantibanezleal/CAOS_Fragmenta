/**
 * Quantile gradient boosting (engine 0.5.0), after Wang and colleagues 2026: the pinball loss, the three levels, the monotone point and
 * the interval, with the held-out score and coverage read from the committed benchmark and the tree counts from the exported model.
 * One `method` section of the learned topic.
 */

import { Callout, Cite, Equation, Figure, useShellLang } from '@fasl-work/caos-app-shell';

import { SECTION_REFS } from '../../data/citations';
import { Part, type PartProps } from './Part';
import { f, facts, iv } from '../../lib/facts';
import { notAvailable } from '../../lib/format';
import { siteIntervalScore } from '../../lib/intervals';
import { ModelSliceChart } from '../../viz/figures/engine';
import { exportedArm, type TopicData } from './shared';

export default function QuantileBoosting({ b, corpus, embedded, last }: TopicData & PartProps) {
  const es = useShellLang() === 'es';
  const model = exportedArm(corpus, 'quantile-boosting', 'quantile-boosting');
  const F = b ? facts(b) : null;
  const geometry = b ? siteIntervalScore(b, 'quantile-boosting', 'geometry') : null;
  const all = b ? siteIntervalScore(b, 'quantile-boosting', 'all') : null;
  const v = b?.verdict.supports.all;
  const trees = model ? model.models['0.5']?.trees.length : undefined;
  return (
    <Part
      embedded={embedded}
      title={{ en: 'Quantile gradient boosting', es: 'Potenciación por gradiente cuantílica' }}
      refs={SECTION_REFS['m-quantile']}
    >
      <p>
        {es
          ? 'Wang y colegas (2026, China Safety Science Journal 36(2), 163-171) construyen intervalos de predicción para la fragmentación con LightGBM cuantílico afinado por un algoritmo genético. Este producto usa en cambio la potenciación por gradiente de scikit-learn con pérdida cuantílica, que no agrega ninguna dependencia, y fija un modelo pequeño declarado (150 árboles de profundidad 2, tasa de aprendizaje 0,05, al menos 5 filas por hoja) en vez de afinar uno sobre diez sitios: es el método, no el modelo afinado de ese artículo. Se ajusta un modelo por nivel, 0,05, 0,5 y 0,95, sobre el logaritmo del tamaño.'
          : 'Wang and colleagues (2026, China Safety Science Journal 36(2), 163-171) build prediction intervals for fragmentation with quantile LightGBM tuned by a genetic algorithm. This product uses scikit-learn’s gradient boosting with the quantile loss instead, which adds no dependency, and fixes a small declared model (150 trees of depth 2, learning rate 0.05, at least 5 rows per leaf) rather than tuning one on ten sites: it is the method, not that paper’s tuned model. One model is fitted per level, 0.05, 0.5 and 0.95, on the logarithm of the size.'}
      </p>
      <Equation
        tex={String.raw`\rho_\alpha(u)=u\,\bigl(\alpha-\mathbf 1[u<0]\bigr),\qquad \hat q_\alpha=\arg\min_F\sum_i\rho_\alpha\bigl(\ln x_{50,i}-F(\mathbf z_i)\bigr)`}
        caption={es ? 'La pérdida de pinball de Koenker y Bassett: u es el residuo, α el nivel y F la función que se ajusta; su minimizador es el cuantil condicional α de ln x50. Penaliza más el error por el lado que el nivel hace costoso.' : 'The pinball loss of Koenker and Bassett: u is the residual, α the level and F the function being fitted; its minimiser is the conditional α-quantile of ln x50. It penalises the error more on the side the level makes costly.'}
      />
      <p>
        {es
          ? `Cada nivel es una potenciación por gradiente (${trees === undefined ? notAvailable() : f(trees, 0)} árboles en el modelo exportado): parte de una constante, y cada árbol se ajusta al gradiente negativo de la pérdida de pinball y se suma escalado por la tasa de aprendizaje. La mediana es el punto, exp de F con nivel 0,5, y los niveles extremos, puestos en orden si se cruzan, son el intervalo del 90 por ciento. Tres cuantiles no son una función de distribución, así que este predictor lleva un intervalo y ninguna distribución, y no tiene puntaje de probabilidad ordenada continua.`
          : `Each level is a gradient boosting (${trees === undefined ? notAvailable() : f(trees, 0)} trees in the exported model): it starts from a constant, and each tree is fitted to the negative gradient of the pinball loss and added, scaled by the learning rate. The median is the point, exp of F at level 0.5, and the outer levels, put in order if they cross, are the 90 percent interval. Three quantiles are not a distribution function, so this arm carries an interval and no distribution, and it has no continuous ranked probability score.`}{' '}
        <Cite id="friedman2001" />
      </p>
      <Equation
        tex={String.raw`F_m=F_{m-1}+\eta\,h_m,\quad h_m\ \text{fitted to}\ -\partial\rho_\alpha/\partial F;\qquad [x_{0.05},x_{0.95}]=\bigl[e^{\min_\alpha F_\alpha},\,e^{\max_\alpha F_\alpha}\bigr],\quad \hat x_{50}=e^{F_{0.5}}`}
        caption={es ? 'La actualización de la potenciación con tasa η y árbol h_m, y el intervalo: el mínimo y el máximo de los tres niveles, de modo que la banda siempre contiene el punto.' : 'The boosting update with rate η and tree h_m, and the interval: the minimum and the maximum of the three levels, so the band always holds the point.'}
      />
      <p>
        {es
          ? `Con el sitio retenido explica ${f(F?.site('quantile-boosting', 'geometry'))} de la varianza sobre las voladuras con geometría resoluble y ${f(F?.site('quantile-boosting'))} sobre todas, y es el mejor predictor aprendido del benchmark: supera a un predictor constante por ${f(v?.margin_over_null)}, de modo que el criterio publicado del nivel aprendido se cumple tal como está escrito. Su intervalo del 95 por ciento por remuestreo de sitios, ${iv(v?.best_learned_interval_95, 2, true)}, contiene el cero, y las predicciones del predictor constante bajo esta partición se correlacionan en ${f(v?.null_pearson_r, 2)} con las mediciones, así que el margen sobre él es mayor que la destreza que mide.`
          : `With the site held out it explains ${f(F?.site('quantile-boosting', 'geometry'))} of the variance over the blasts with resolvable geometry and ${f(F?.site('quantile-boosting'))} over every blast, and it is the best learned arm of the benchmark: it exceeds a constant predictor by ${f(v?.margin_over_null)}, so the published criterion of the learned group is met as written. Its site-resampled 95 percent interval, ${iv(v?.best_learned_interval_95, 2)}, spans zero, and the constant predictor’s held-out predictions correlate at ${f(v?.null_pearson_r, 2)} with the measurements, so the margin over it is larger than the skill it measures.`}
      </p>
      <p>
        {es
          ? 'Lo que este producto fija donde la fuente calla: el objetivo es ln x50 con las entradas estandarizadas sobre las filas de entrenamiento; la semilla es fija, así que el ajuste es determinista; y los árboles comparan una entrada de 32 bits, como los de scikit-learn, de modo que el navegador redondea la entrada estandarizada a 32 bits antes de cada comparación. Una voladura a una distancia de redondeo de 32 bits de un umbral iría al otro lado con la aritmética de 64 bits, y eso se observó en unas pocas de las predicciones de referencia de los cuatro métodos nuevos, de ahí que la prueba de paridad del navegador use esta lectura.'
          : 'What this product sets where the source is silent: the target is ln x50 with the inputs standardised on the training rows; the seed is fixed, so the fit is deterministic; and the trees compare a 32-bit input, as scikit-learn’s do, so the browser rounds the standardised input to 32 bits before every comparison. A blast within a 32-bit rounding of a threshold would go the other way in 64-bit arithmetic, and that was observed in a few of the reference predictions of the four new methods, which is why the browser’s parity test uses this reading.'}
      </p>
      <Figure
        caption={es ? 'La potenciación cuantílica ajustada sobre el corpus completo, vuelta a evaluar por el navegador a lo largo del factor de carga con las otras seis entradas en la mediana de las voladuras incluidas: la mediana y la banda entre los niveles 0,05 y 0,95. Un árbol es escalonado, y por eso la banda también lo es.' : 'The quantile boosting fitted on the whole corpus, re-scored by the browser along the powder factor with the other six inputs at the median of the shipped blasts: the median and the band between the 0.05 and 0.95 levels. A tree is a step function, and so is the band.'}
      >
        <ModelSliceChart corpus={corpus} arm="quantile-boosting" feature="Pf_kg_m3" />
      </Figure>
      <Callout variant={embedded && !last ? 'note' : 'honest'} title={es ? 'Un intervalo más angosto que su nivel' : 'An interval narrower than its level'}>
        {es
          ? `La cobertura de su intervalo del 90 por ciento es ${f(geometry?.coverage_90)} con el sitio retenido (${f(all?.coverage_90)} sobre todas las voladuras), por debajo del nivel nominal: los niveles de una potenciación ajustada sobre nueve sitios describen la dispersión que vio, y un sitio nuevo se dispersa más. Es un resultado de este corpus y no una propiedad de los intervalos cuantílicos.`
          : `The coverage of its 90 percent interval is ${f(geometry?.coverage_90)} with the site held out (${f(all?.coverage_90)} over every blast), below the nominal level: the levels of a boosting fitted on nine sites describe the scatter it saw, and a new site scatters more. It is a result on this corpus and not a property of quantile intervals.`}
      </Callout>
    </Part>
  );
}

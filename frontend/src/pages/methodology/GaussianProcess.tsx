/**
 * Gaussian process regression (engine 0.5.0), the setting of Gao and colleagues 2018: its kernel, its predictive variance and the
 * interval it returns, with the kernel chosen on the corpus, the held-out score and the coverage read from the committed benchmark
 * and the exported model. One `method` section of the learned topic.
 */

import { Callout, Cite, Equation, Figure, useShellLang } from '@fasl-work/caos-app-shell';

import { SECTION_REFS } from '../../data/citations';
import { Part, type PartProps } from './Part';
import { f, facts } from '../../lib/facts';
import { notAvailable } from '../../lib/format';
import { siteIntervalScore } from '../../lib/intervals';
import { ModelSliceChart } from '../../viz/figures/engine';
import { exportedArm, type TopicData } from './shared';

export default function GaussianProcess({ b, corpus, embedded, last }: TopicData & PartProps) {
  const es = useShellLang() === 'es';
  const model = exportedArm(corpus, 'gaussian-process', 'gaussian-process');
  const F = b ? facts(b) : null;
  const picks = b?.protocols['leave-one-site-out'].arms['gaussian-process']?.selection_counts;
  const chosen = picks ? Object.entries(picks).sort((x, y) => y[1] - x[1])[0] : null;
  const geometry = b ? siteIntervalScore(b, 'gaussian-process', 'geometry') : null;
  const all = b ? siteIntervalScore(b, 'gaussian-process', 'all') : null;
  const width = geometry?.mean_log_width_90;
  const ratio = width === null || width === undefined ? notAvailable() : f(Math.exp(width), 1);
  return (
    <Part
      embedded={embedded}
      title={{ en: 'Gaussian process regression', es: 'Regresión por procesos gaussianos' }}
      refs={SECTION_REFS['m-gp']}
    >
      <p>
        {es
          ? 'Gao y colegas comparan cinco núcleos de un proceso gaussiano sobre datos de fragmentación y lo reportan mejor que las máquinas de vectores de soporte y los sistemas neurodifusos con que lo comparan; la partición que usaron no se declara en las páginas que sustentan este trabajo, y este predictor no pretende reproducir sus cifras. Aquí el proceso se ajusta sobre las siete entradas estandarizadas con el logaritmo del tamaño como objetivo, y el núcleo se elige entre los mismos cinco (de base radial, Matérn 3/2, Matérn 5/2, cuadrático racional y producto punto con ruido blanco) por validación cruzada agrupada por sitio dentro de las filas de entrenamiento, así que un sitio retenido nunca participa en la elección.'
          : 'Gao and colleagues compare five kernels of a Gaussian process on fragmentation data and report it better than the support-vector machines and neuro-fuzzy systems they compare it with; the split they used is not stated on the pages that support this work, and this arm does not claim to reproduce their figures. Here the process is fitted on the seven standardised inputs with the logarithm of the size as the target, and the kernel is chosen among the same five (radial basis, Matérn 3/2, Matérn 5/2, rational quadratic, and a dot product with white noise) by cross-validation grouped by site inside the training rows, so a held-out site never takes part in the choice.'}{' '}
        <Cite id="gao2018" />
      </p>
      <Equation
        tex={String.raw`\mu(\mathbf z)=\mathbf k_*^{\top}\boldsymbol\alpha,\quad \boldsymbol\alpha=(K+\sigma_n^2 I)^{-1}\mathbf y,\qquad s^2(\mathbf z)=k(\mathbf z,\mathbf z)+\sigma_n^2-\mathbf k_*^{\top}(K+\sigma_n^2 I)^{-1}\mathbf k_*`}
        caption={es ? 'La media y la varianza predictivas, sobre ln x50 con el objetivo normalizado: z es la entrada estandarizada, K la matriz del núcleo sobre las filas de entrenamiento, k_* su vector de covarianzas con z, σ_n² el nivel de ruido y y el objetivo. La varianza incluye el ruido, así que el intervalo es para una voladura nueva.' : 'The predictive mean and variance of ln x50 with the target normalised: z is the standardised input, K the kernel matrix over the training rows, k_* its covariances with z, σ_n² the noise level and y the target. The variance includes the noise, so the interval is for a new blast.'}
      />
      <p>
        {es
          ? `Sobre el corpus completo el núcleo elegido es ${model ? model.kernel.name : notAvailable()}, con escala ${f(model?.kernel.scale)}, longitud ${f(model?.kernel.length_scale, 2)} y nivel de ruido ${f(model?.noise)}, ajustado sobre ${model ? f(model.x_train.length, 0) : notAvailable()} filas. Con cada sitio retenido por turno, la validación interna eligió ${chosen ? chosen[0] : notAvailable()} en ${chosen ? f(chosen[1], 0) : notAvailable()} de los ${b ? b.protocols['leave-one-site-out'].n_folds : notAvailable()} pliegues, de modo que la elección es estable y no depende de un sitio. El punto es la mediana, exp(μ), y el intervalo del 90 por ciento es exp(μ ± 1,645 s), porque el predictor es lognormal.`
          : `On the whole corpus the chosen kernel is ${model ? model.kernel.name : notAvailable()}, with scale ${f(model?.kernel.scale)}, length ${f(model?.kernel.length_scale, 2)} and noise level ${f(model?.noise)}, fitted on ${model ? f(model.x_train.length, 0) : notAvailable()} rows. With each site held out in turn the inner validation chose ${chosen ? chosen[0] : notAvailable()} in ${chosen ? f(chosen[1], 0) : notAvailable()} of the ${b ? b.protocols['leave-one-site-out'].n_folds : notAvailable()} folds, so the choice is stable and does not hang on one site. The point is the median, exp(μ), and the 90 percent interval is exp(μ ± 1.645 s), because the predictor is log-normal.`}
      </p>
      <Equation
        tex={String.raw`\hat x_{50}=e^{\mu(\mathbf z)},\qquad \bigl[x_{0.05},\,x_{0.95}\bigr]=\bigl[e^{\mu-z_{0.95}s},\;e^{\mu+z_{0.95}s}\bigr],\qquad z_{0.95}=1.645`}
        caption={es ? 'El punto y el intervalo del 90 por ciento sobre el tamaño: la mediana lognormal y los cuantiles 0,05 y 0,95 de una normal en ln x50 con media μ y desviación s.' : 'The point and the 90 percent interval on the size: the log-normal median and the 0.05 and 0.95 quantiles of a normal on ln x50 with mean μ and deviation s.'}
      />
      <p>
        {es
          ? `Con el sitio retenido, sobre las voladuras con geometría resoluble explica ${f(F?.site('gaussian-process', 'geometry'))} de la varianza (${f(F?.site('gaussian-process'))} sobre todas las voladuras), y la cobertura de su intervalo del 90 por ciento es ${f(geometry?.coverage_90)} (${f(all?.coverage_90)} sobre todas). Responde en todas las voladuras, también en Miami, porque lee las siete razones y no la geometría absoluta. Como todo predictor aprendido, lee el módulo de Young, que toma un valor por sitio, así que con el sitio retenido se le pregunta por un módulo que nunca vio en un sitio que nunca vio.`
          : `With the site held out, over the blasts with resolvable geometry it explains ${f(F?.site('gaussian-process', 'geometry'))} of the variance (${f(F?.site('gaussian-process'))} over every blast), and the coverage of its 90 percent interval is ${f(geometry?.coverage_90)} (${f(all?.coverage_90)} over every blast). It answers every blast, Miami included, because it reads the seven ratios and not the absolute geometry. Like every learned arm it reads Young’s modulus, which takes one value per site, so with the site held out it is asked about a modulus it has never seen at a site it has never seen.`}
      </p>
      <p>
        {es
          ? 'Lo que este producto fija donde la fuente calla: el objetivo es ln x50 normalizado con la media y la desviación de las filas de entrenamiento; las entradas se estandarizan con las mismas filas, nunca con las de prueba; los hiperparámetros del núcleo se optimizan sobre la verosimilitud marginal desde un solo punto de partida, sin reinicios aleatorios, para que el ajuste sea determinista; y la matriz del núcleo lleva el nivel de ruido aprendido más una constante de 1e-10 en la diagonal, la misma que usa la biblioteca. El modelo exportado al navegador guarda las filas de entrenamiento, los coeficientes duales y el núcleo, y el navegador reconstruye la matriz y su factorización de Cholesky para dar la varianza predictiva.'
          : 'What this product sets where the source is silent: the target is ln x50 normalised with the mean and the deviation of the training rows; the inputs are standardised with the same rows, never the test rows; the kernel hyperparameters are optimised on the marginal likelihood from a single starting point, with no random restarts, so the fit is deterministic; and the kernel matrix carries the learned noise level plus a constant of 1e-10 on the diagonal, the one the library uses. The model exported to the browser stores the training rows, the dual coefficients and the kernel, and the browser rebuilds the matrix and its Cholesky factorisation to give the predictive variance.'}
      </p>
      <Figure
        caption={es ? 'El proceso gaussiano ajustado sobre el corpus completo, vuelto a evaluar por el navegador a lo largo del factor de carga con las otras seis entradas en la mediana de las voladuras incluidas: el punto y su banda del 90 por ciento.' : 'The Gaussian process fitted on the whole corpus, re-scored by the browser along the powder factor with the other six inputs at the median of the shipped blasts: the point and its 90 percent band.'}
      >
        <ModelSliceChart corpus={corpus} arm="gaussian-process" feature="Pf_kg_m3" />
      </Figure>
      <Callout variant={embedded && !last ? 'note' : 'honest'} title={es ? 'La cobertura se compra con ancho' : 'The coverage is bought with width'}>
        {es
          ? `Una cobertura de ${f(geometry?.coverage_90)} cerca del nivel nominal parece buena, pero el ancho medio de su intervalo es de ${f(width, 2)} en logaritmo natural, un cociente de ${ratio} entre el límite superior y el inferior: el intervalo es tan ancho que casi cualquier tamaño plausible cae dentro, y su puntaje, ${f(F?.site('gaussian-process', 'geometry'))}, no supera al de predecir la media. Es la medida honesta de lo que dice un sitio no visto con diez sitios de entrenamiento.`
          : `A coverage of ${f(geometry?.coverage_90)} near the nominal level looks good, but the mean width of its interval is ${f(width, 2)} in natural-logarithm units, a ratio of ${ratio} between the upper and the lower limit: the interval is wide enough that almost any plausible size falls inside, and its score, ${f(F?.site('gaussian-process', 'geometry'))}, does not beat predicting the mean. It is the honest measure of what an unseen site says with ten training sites.`}
      </Callout>
    </Part>
  );
}

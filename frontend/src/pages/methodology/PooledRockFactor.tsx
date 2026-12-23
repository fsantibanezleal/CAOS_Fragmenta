/**
 * The partially pooled rock factor, the method this product proposes (engine 0.5.0): the hierarchy, the exact inference, the
 * predictive mixture, the k-shot error formula, what it measures on the corpus and where it breaks. The posterior sizes, the verdict
 * clauses, the prior sweep and the predictive check are read from the committed benchmark; the figure runs the exported posterior in
 * the browser. One `method` section of the pooling topic.
 */

import { Callout, Cite, Equation, Figure, useShellLang } from '@fasl-work/caos-app-shell';

import { SECTION_REFS } from '../../data/citations';
import { Part, type PartProps } from './Part';
import { f, facts, iv } from '../../lib/facts';
import { notAvailable } from '../../lib/format';
import { siteIntervalScore } from '../../lib/intervals';
import { PooledLineChart } from '../../viz/figures/engine';
import { type TopicData } from './shared';

export default function PooledRockFactor({ b, corpus, embedded, last }: TopicData & PartProps) {
  const es = useShellLang() === 'es';
  const F = b ? facts(b) : null;
  const ext = b?.extensions?.pooled_rock_factor;
  const fit = ext?.full_corpus_fit;
  const verdict = b?.verdict.proposed_methods?.['pooled-rock-factor'];
  const clauses = verdict && 'clauses' in verdict ? verdict.clauses : null;
  const sweep = ext?.prior_sensitivity ?? [];
  const coverages = sweep.map((row) => row.coverage_90).filter((v): v is number => v !== null);
  const inside = ext?.posterior_predictive_check.filter((row) => row.inside).length;
  const cover = b ? siteIntervalScore(b, 'pooled-rock-factor', 'geometry') : null;
  const miami = b?.site_meta.Miami;
  const t3 = ext?.k_shot.median_site_mae_log['3'];
  const t0 = ext?.k_shot.median_site_mae_log['0'];
  return (
    <Part
      embedded={embedded}
      title={{ en: 'The partially pooled rock factor', es: 'El factor de roca parcialmente agrupado' }}
      refs={SECTION_REFS['m-pooled']}
    >
      <p>
        {es
          ? 'Este método conserva la ecuación de Kuznetsov y cambia lo que se hace con su única constante libre, el factor de roca A. En lugar de una recta que pasa por las medias de los sitios, trata a los sitios como una muestra de una población, contrae el factor de cada uno hacia una recta en el logaritmo del módulo de Young en la medida en que los datos lo justifican, y entrega una distribución predictiva y no un número. Como x50 es proporcional a A, el tamaño medido da una señal que solo lleva la roca, d = ln x50 − k, donde k es el logaritmo del tamaño de Kuznetsov con A = 1 calculado desde el patrón reconstruido.'
          : 'This method keeps the Kuznetsov equation and changes what is done with its one free constant, the rock factor A. Instead of a line through the site means, it treats the sites as a sample from a population, shrinks the factor of each toward a line in the logarithm of Young’s modulus by as much as the data justify, and returns a predictive distribution rather than a number. Because x50 is proportional to A, the measured size gives a signal that carries only the rock, d = ln x50 − k, where k is the logarithm of the Kuznetsov size at A = 1 computed from the reconstructed pattern.'}{' '}
        <Cite id="hudaverdi2010" />{' '}
        <Cite id="kuznetsov1973" />
      </p>
      <Equation
        tex={String.raw`d_{ij}=\theta_j+\varepsilon_{ij},\ \ \varepsilon_{ij}\sim\mathcal N(0,\sigma^2);\qquad \theta_j=a+b\ln E_j+\eta_j,\ \ \eta_j\sim\mathcal N(0,\tau^2);\qquad \tau\sim\mathrm{HN}(1),\ \sigma\sim\mathrm{HN}(0.5),\ a,b\sim\mathcal N(0,10^2)`}
        caption={es ? 'La jerarquía: d_ij es la señal de la voladura i del sitio j, θ_j = ln A_j el factor del sitio, E_j su módulo, τ la dispersión entre sitios que el módulo no explica y σ la dispersión dentro del sitio. Las distribuciones a priori son declaradas y fijas; HN es la seminormal con la escala indicada.' : 'The hierarchy: d_ij is the signal of blast i at site j, θ_j = ln A_j the factor of the site, E_j its modulus, τ the between-site spread the modulus does not explain and σ the within-site scatter. The priors are declared and fixed; HN is the half-normal with the scale shown.'}
      />
      <p>
        {es
          ? `Todas las condicionales del modelo son gaussianas una vez fijados (τ, σ), de modo que solo esos dos números se integran numéricamente: dos estadísticos suficientes por sitio, su media y su suma de cuadrados, dan la verosimilitud marginal con a, b y cada θ_j integrados, y la integral restante se evalúa sobre una grilla de 81 por 81 espaciada en logaritmo en [0,005, 3] en ambos ejes, de la que quedan ${fit ? f(fit.n_grid_cells_kept, 0) : notAvailable()} celdas con masa. No hay muestreo: nada es aleatorio en el ajuste, dos corridas completas dan los mismos números, y la inferencia es exacta salvo por la grilla, que se prueba contra una grilla más fina y contra la densidad completa en un caso pequeño.`
          : `Every conditional of the model is Gaussian once (τ, σ) is fixed, so only those two numbers are integrated numerically: two sufficient statistics per site, its mean and its sum of squares, give the marginal likelihood with a, b and every θ_j integrated out, and the remaining integral is evaluated on an 81 by 81 grid, log-spaced over [0.005, 3] on both axes, of which ${fit ? f(fit.n_grid_cells_kept, 0) : notAvailable()} cells keep mass. There is no sampling: nothing in the fit is random, two full runs give the same numbers, and the inference is exact up to the grid, which is tested against a finer grid and against the full density on a small case.`}{' '}
        <Cite id="gelman2006" />
      </p>
      <Equation
        tex={String.raw`d_{\mathrm{new}}\sim\sum_{c}w_c\,\mathcal N\!\bigl(\mathbf x^{\top}\mathbf m_c,\ \mathbf x^{\top}S_c\mathbf x+\tau_c^2+\sigma_c^2\bigr),\quad \mathbf x=(1,\ln E)^{\top};\qquad \hat x_{50}=e^{\,k+\mathrm{med}(d_{\mathrm{new}})},\quad [x_{0.05},x_{0.95}]=e^{\,k+q_{0.05,\,0.95}(d_{\mathrm{new}})}`}
        caption={es ? 'La predictiva de una voladura en un sitio nuevo con módulo E: una mezcla gaussiana con un componente por celda c de la grilla, de peso w_c, media xᵀm_c y varianza xᵀS_c x + τ_c² + σ_c². El punto es la mediana de la mezcla y el intervalo del 90 por ciento sus cuantiles 0,05 y 0,95, hallados por bisección sobre su función de distribución.' : 'The predictive of a blast at a new site with modulus E: a Gaussian mixture with one component per grid cell c, of weight w_c, mean xᵀm_c and variance xᵀS_c x + τ_c² + σ_c². The point is the median of the mixture and the 90 percent interval its 0.05 and 0.95 quantiles, found by bisection on its distribution function.'}
      />
      <p>
        {es
          ? `Un sitio con k voladuras reveladas es un sitio con datos, así que el mismo mecanismo da la distribución después de k voladuras, y su error esperado tiene forma cerrada: con las dispersiones fijas, el error absoluto esperado del logaritmo del tamaño es la raíz de 2/π por la raíz de σ² más τ²σ²/(kτ² + σ²), que cae de la raíz de σ² + τ² con k = 0 hasta σ cuando k crece, y siempre queda por debajo del factor despejado de las voladuras reveladas solas. Medido con el sitio retenido, el error mediano por sitio baja de ${f(t0?.pooled)} con k = 0 a ${f(t3?.pooled)} con k = 3, contra ${f(t3?.comparator)} del factor despejado con tres voladuras.`
          : `A site with k revealed blasts is just a site with data, so the same machinery gives the distribution after k blasts, and its expected error has a closed form: with the spreads fixed, the expected absolute error of the log size is the square root of 2/π times the square root of σ² plus τ²σ²/(kτ² + σ²), which falls from the root of σ² + τ² at k = 0 to σ as k grows, and always stays below the factor back-solved from the revealed blasts alone. Measured with the site held out, the median site error falls from ${f(t0?.pooled)} at k = 0 to ${f(t3?.pooled)} at k = 3, against ${f(t3?.comparator)} for the factor back-solved from three blasts.`}{' '}
        <Cite id="gneiting2007" />
      </p>
      <Equation
        tex={String.raw`\mathbb E\,|e|(k)=\sqrt{\tfrac{2}{\pi}}\,\sqrt{\sigma^{2}+\frac{\tau^{2}\sigma^{2}}{k\,\tau^{2}+\sigma^{2}}};\qquad \mathrm{MSE}(\mu_k)=\Bigl(\tfrac{1}{\tau^{2}}+\tfrac{k}{\sigma^{2}}\Bigr)^{-1}\le\min\bigl(\tau^{2},\,\sigma^{2}/k\bigr)`}
        caption={es ? 'El error absoluto esperado de una voladura nueva tras k voladuras reveladas del sitio, y el error cuadrático medio del factor agrupado μ_k, que es menor que el de la recta (τ²) y el del factor despejado solo (σ²/k): la inversa de una suma de precisiones es menor que la inversa de cualquiera de ellas.' : 'The expected absolute error of a new blast after k revealed blasts of the site, and the mean squared error of the pooled factor μ_k, which is below that of the line (τ²) and that of the factor back-solved alone (σ²/k): the inverse of a sum of precisions is below the inverse of either one.'}
      />
      <p>
        {es
          ? `Frente a su criterio declarado el método queda refutado en una cláusula y cumple las otras dos: con ninguna voladura revelada puntúa ${f(clauses?.k0_score.value)} contra un piso de ${f(clauses?.k0_score.floor)}, la cobertura de su intervalo del 90 por ciento es ${f(clauses?.coverage_90.value)} (piso ${f(clauses?.coverage_90.floor, 2)}) y la ganancia con tres voladuras es ${f(clauses?.k3_gain.value)} (necesaria ${f(clauses?.k3_gain.floor, 2)}). El barrido de la dispersión a priori entre sitios mueve la cobertura de ${f(coverages.length ? Math.min(...coverages) : null)} a ${f(coverages.length ? Math.max(...coverages) : null)}, y la verificación predictiva posterior pone la media observada de ${inside === undefined ? notAvailable() : f(inside, 0)} de los ${ext ? f(ext.posterior_predictive_check.length, 0) : notAvailable()} sitios dentro de su intervalo del 90 por ciento.`
          : `Against its declared criterion the method is refuted on one clause and meets the other two: with no blast revealed it scores ${f(clauses?.k0_score.value)} against a floor of ${f(clauses?.k0_score.floor)}, the coverage of its 90 percent interval is ${f(clauses?.coverage_90.value)} (floor ${f(clauses?.coverage_90.floor, 2)}) and the gain at three blasts is ${f(clauses?.k3_gain.value)} (needed ${f(clauses?.k3_gain.floor, 2)}). The sweep of the between-site prior scale moves the coverage from ${f(coverages.length ? Math.min(...coverages) : null)} to ${f(coverages.length ? Math.max(...coverages) : null)}, and the posterior predictive check puts the observed mean of ${inside === undefined ? notAvailable() : f(inside, 0)} of the ${ext ? f(ext.posterior_predictive_check.length, 0) : notAvailable()} sites inside its 90 percent interval.`}
      </p>
      <p>
        {es
          ? `Dónde falla: con nueve sitios la dispersión entre sitios τ está débilmente identificada, y el barrido de la a priori muestra cuánto del resultado es la a priori; la recta en ln E es una calibración de este producto, y un sitio cuyo factor queda lejos de ella se absorbe en τ, lo que ensancha todo intervalo (el ancho medio del intervalo con el sitio retenido es ${f(cover?.mean_log_width_90, 2)} en logaritmo natural); y el intervalo cubre la roca y la dispersión de la voladura, no un error de la geometría reconstruida. ${miami ? `Miami no publica el diámetro de perforación: el método se abstiene allí y no imputa, y su factor se lee de la recta de población, ${iv([miami.rock_factor_pooled?.low_90 ?? NaN, miami.rock_factor_pooled?.high_90 ?? NaN], 1, true)} al 90 por ciento.` : ''}`
          : `Where it breaks: with nine sites the between-site spread τ is weakly identified, and the prior sweep shows how much of the result is the prior; the line in ln E is a calibration of this product, and a site whose factor is far from it is absorbed in τ, which widens every interval (the mean interval width with the site held out is ${f(cover?.mean_log_width_90, 2)} in natural-logarithm units); and the interval covers the rock and the blast scatter, not an error in the reconstructed geometry. ${miami ? `Miami publishes no hole diameter: the method abstains there and does not impute, and its factor is read from the population line, ${iv([miami.rock_factor_pooled?.low_90 ?? NaN, miami.rock_factor_pooled?.high_90 ?? NaN], 1)} at 90 percent.` : ''}`}
      </p>
      <Figure
        caption={es ? 'El factor de roca que predice el modelo agrupado para un sitio sin datos, vuelto a evaluar por el navegador con la posterior exportada en cada módulo de Young (línea y banda del 90 por ciento), y el factor propio de cada sitio con su intervalo posterior (puntos), leídos del benchmark. Los sitios que quedan fuera de la banda de la población son los que contraen τ.' : 'The rock factor the pooled model predicts for a site with no data, re-scored by the browser from the exported posterior at every Young’s modulus (line and 90 percent band), and each site’s own factor with its posterior interval (points), read from the benchmark. The sites that fall outside the population band are the ones that stretch τ.'}
      >
        <PooledLineChart corpus={corpus} b={b} />
      </Figure>
      <Callout variant={embedded && !last ? 'note' : 'honest'} title={es ? 'Refutado en su cláusula de puntaje, calibrado en sus intervalos' : 'Refuted on its score clause, calibrated in its intervals'}>
        {es
          ? `El método no alcanza el puntaje con ninguna voladura revelada que su criterio exigía (${f(clauses?.k0_score.value)} contra ${f(clauses?.k0_score.floor)}), y eso es lo que se informa; la recta del arreglo de transferencia pasa por factores recuperados de las predicciones publicadas, y este modelo infiere el factor de cada sitio desde los tamaños medidos, que siguen ln E menos de cerca. Lo que sí entrega es un intervalo calibrado en un sitio no visto y una ganancia medida desde tres voladuras del sitio nuevo; la mejor predictora de todo el conjunto, ${F ? 'la de Kuznetsov limitada al bloque in situ' : notAvailable()}, sigue por delante en el puntaje (${f(F?.site('kuznetsov-capped', 'geometry'))}).`
          : `The method does not reach the score with no blast revealed that its criterion required (${f(clauses?.k0_score.value)} against ${f(clauses?.k0_score.floor)}), and that is what is reported; the transfer arm’s line runs through factors recovered from the published predictions, and this model infers the factor of each site from the measured sizes, which follow ln E less closely. What it does deliver is a calibrated interval at an unseen site and a gain measured from three blasts of the new site; the best predictor of the whole set, ${F ? 'the Kuznetsov mean size capped at the in-situ block' : notAvailable()}, stays ahead on the score (${f(F?.site('kuznetsov-capped', 'geometry'))}).`}
      </Callout>
    </Part>
  );
}

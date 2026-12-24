/**
 * The site-centred residual learner, the second method this product proposes (engine 0.5.0): a pooled anchor per site plus a monotone
 * boosted correction of the inputs centred on their own site. The signs, the selected setting, the held-out score against the capped
 * Kuznetsov predictor and the partial dependence are read from the committed benchmark. One `method` section of the pooling topic.
 */

import { Callout, Cite, Equation, Figure, useShellLang } from '@fasl-work/caos-app-shell';

import { SECTION_REFS } from '../../data/citations';
import { Part, type PartProps } from './Part';
import { ARM_BY_ID } from '../../lib/artifacts';
import { f, facts, iv } from '../../lib/facts';
import { notAvailable } from '../../lib/format';
import { siteIntervalScore } from '../../lib/intervals';
import { PartialDependenceChart } from '../../viz/figures/engine';
import { exportedArm, type TopicData } from './shared';

export default function SiteCentredResidual({ b, corpus, embedded, last }: TopicData & PartProps) {
  const lang = useShellLang();
  const es = lang === 'es';
  const F = b ? facts(b) : null;
  const ext = b?.extensions?.site_centred_residual;
  const model = exportedArm(corpus, 'site-centred-residual', 'site-centred-residual');
  const verdict = b?.verdict.proposed_methods?.['site-centred-residual'];
  const supports = verdict && 'supports' in verdict ? verdict.supports : null;
  const all = supports?.all && supports.all.evaluated ? supports.all : null;
  const cover = b ? siteIntervalScore(b, 'site-centred-residual', 'geometry') : null;
  const selected = ext?.full_corpus_fit.selected;
  const counts = b?.protocols['leave-one-site-out'].arms['site-centred-residual']?.selection_counts;
  const best = all ? ARM_BY_ID.get(all.best_family_arm)?.label[lang] ?? all.best_family_arm : notAvailable();
  const gridSize = ext?.search.length;
  const nCompared = ext?.comparison.geometry?.n_blasts_compared;
  const anchorOnly = ext?.full_corpus_fit.inner_mse_without_correction;
  const bestInner = ext ? Math.min(...ext.search.map((row) => row.inner_mse)) : null;
  return (
    <Part
      embedded={embedded}
      title={{ en: 'The site-centred residual learner', es: 'El aprendiz de residuo centrado por sitio' }}
      refs={SECTION_REFS['m-residual']}
    >
      <p>
        {es
          ? 'Este método pregunta una sola cosa del nivel aprendido: si al aprendiz solo se le deja ver lo que varía dentro de una mina, ¿agrega algo a un factor de roca agrupado? Todo predictor aprendido pierde su puntaje en una mina nueva, y la razón se ve en sus entradas: el módulo de Young toma un valor por sitio, así que un árbol que parte por él guarda una etiqueta de sitio y no una ley de la roca. Este método quita esa vía. El tamaño es el ancla del sitio, la mediana posterior de su ln A del factor agrupado, más el término de diseño de Kuznetsov, más una corrección g de las seis entradas que no son el módulo, cada una centrada en la media de su propio sitio.'
          : 'This method asks one thing of the learned group: if the learner is only allowed to see what varies inside a mine, does it still add anything to a pooled rock factor? Every learned arm loses its score at a new mine, and the reason is visible in its inputs: Young’s modulus takes one value per site, so a tree that splits on it holds a site label and not a rock law. This method removes that route. The size is the anchor of the site, the posterior median of its ln A from the pooled rock factor, plus the Kuznetsov design term, plus a correction g of the six inputs that are not the modulus, each centred on the mean of its own site.'}{' '}
        <Cite id="friedman2001" />
      </p>
      <Equation
        tex={String.raw`\ln x_{50,ij}=\hat\theta_j+k(\text{design}_{ij})+g(\mathbf z_{ij}),\qquad z_{ij}=u_{ij}-\bar u_j,\quad u=(S/B,\ H/B,\ B/D,\ T/B,\ P_f,\ X_B)`}
        caption={es ? 'El modelo: θ̂_j es el ancla del sitio, k el término de diseño de Kuznetsov con A = 1, g un regresor de potenciación de histogramas y z las seis entradas centradas en la media ū_j del diseño planificado de su propio sitio, que se conoce antes de la voladura, así que el centrado no usa ningún resultado del sitio.' : 'The model: θ̂_j is the anchor of the site, k the Kuznetsov design term at A = 1, g a histogram gradient-boosted regressor and z the six inputs centred on the mean ū_j of the planned design of their own site, which is known before the blast, so the centring uses no outcome of the site.'}
      />
      <p>
        {es
          ? `Los signos monótonos de g salen de la derivada de la ecuación de Kuznetsov en cada razón, con el diámetro del barreno fijo dentro de un sitio: el tamaño crece con S/B, H/B y B/D y decrece con el factor de carga, y no depende de T/B ni de X_B, que quedan libres. Los exportados al navegador son ${model ? model.signs.join(', ') : notAvailable()} en el orden ${model ? model.inputs.join(', ') : notAvailable()}. Los hiperparámetros se eligen sin el sitio retenido, por validación anidada de dejar un sitio fuera sobre una grilla de ${gridSize === undefined ? notAvailable() : f(gridSize, 0)} ajustes; sobre el corpus completo gana la profundidad ${selected ? f(selected.max_depth, 0) : notAvailable()} con l2 ${selected ? f(selected.l2_regularization, 0) : notAvailable()}, y por pliegue exterior ${counts ? Object.values(counts).length : notAvailable()} ajustes distintos fueron elegidos.`
          : `The monotone signs of g come from the derivative of the Kuznetsov equation in each ratio, with the hole diameter fixed inside a site: the size grows with S/B, H/B and B/D and falls with the powder factor, and does not depend on T/B or X_B, which are left free. The ones exported to the browser are ${model ? model.signs.join(', ') : notAvailable()} in the order ${model ? model.inputs.join(', ') : notAvailable()}. The hyperparameters are chosen without the held-out site, by a nested leave-one-site-out validation over a grid of ${gridSize === undefined ? notAvailable() : f(gridSize, 0)} settings; on the whole corpus depth ${selected ? f(selected.max_depth, 0) : notAvailable()} with l2 ${selected ? f(selected.l2_regularization, 0) : notAvailable()} wins, and across the outer folds ${counts ? Object.values(counts).length : notAvailable()} different settings were chosen.`}
      </p>
      <Equation
        tex={String.raw`x_{50}\ \propto\ P_f^{-19/30}\,(B/D)^{1/2}\,(S/B)^{1/6}\,(H/B)^{1/6}\ \ \Rightarrow\ \ \operatorname{sign}\frac{\partial g}{\partial u}=(+1,\,+1,\,+1,\,0,\,-1,\,0)\ \ \text{for}\ \ (S/B,\,H/B,\,B/D,\,T/B,\,P_f,\,X_B)`}
        caption={es ? 'La dependencia de la ecuación de Kuznetsov en las razones del corpus a diámetro de barreno fijo, y las restricciones monótonas que se pasan a la potenciación: +1 creciente, −1 decreciente, 0 libre. Así la respuesta total k + g nunca invierte el sentido de la ecuación.' : 'The dependence of the Kuznetsov equation in the ratios of the corpus at a fixed hole diameter, and the monotone constraints passed to the boosting: +1 increasing, −1 decreasing, 0 free. The total response k + g therefore never reverses the equation’s direction.'}
      />
      <p>
        {es
          ? `Con el sitio retenido, sobre las ${nCompared === undefined ? notAvailable() : f(nCompared, 0)} voladuras con geometría resoluble el aprendiz puntúa ${f(all?.score)}, contra ${f(all?.best_family_score)} de ${best}, la mejor de su familia sobre las mismas voladuras: una diferencia de ${f(all?.difference)} con intervalo ${iv(all?.interval_95, 2, true)}, que incluye el cero. La cobertura de su intervalo del 90 por ciento es ${f(cover?.coverage_90)}. Su puntaje queda entre el del ancla sola (${f(F?.site('pooled-rock-factor', 'geometry'))}) y el del predictor de Kuznetsov limitado, y la corrección suma poco al ancla de la que parte: en la validación interna, el error del ancla sola es ${f(anchorOnly)} y el de la mejor corrección ${f(bestInner)}.`
          : `With the site held out, over the ${nCompared === undefined ? notAvailable() : f(nCompared, 0)} blasts with resolvable geometry the learner scores ${f(all?.score)}, against ${f(all?.best_family_score)} for ${best}, the best of its family on the same blasts: a difference of ${f(all?.difference)} with interval ${iv(all?.interval_95, 2)}, which includes zero. The coverage of its 90 percent interval is ${f(cover?.coverage_90)}. Its score sits between that of the anchor alone (${f(F?.site('pooled-rock-factor', 'geometry'))}) and that of the capped Kuznetsov predictor, and the correction adds little to the anchor it starts from: in the inner validation the error of the anchor alone is ${f(anchorOnly)} and that of the best correction ${f(bestInner)}.`}
      </p>
      <p>
        {es
          ? 'Dónde falla: con diez sitios hay unas pocas docenas de puntos de diseño centrados por sitio, y una corrección que se queda cerca de cero es un resultado legítimo, por eso la grilla incluye los ajustes que la producen; el centrado quita el nivel del sitio pero no una pendiente propia del sitio, de modo que si el efecto del diseño difiere entre minas la corrección agrupada las promedia; y el error del ancla de un sitio retenido pasa íntegro a la predicción, que la corrección no puede reparar. En el navegador necesita el diseño medio de las voladuras planificadas del sitio, y si no se le da lo dice y no responde.'
          : 'Where it breaks: ten sites give a few dozen centred design points per site, and a correction that stays near zero is a legitimate outcome, which is why the grid includes the settings that produce it; centring removes the site level but not a site-specific slope, so if the design effect differs between mines the pooled correction averages them; and the anchor error of a held-out site passes straight into the prediction, which the correction cannot repair. In the browser it needs the mean design of the planned blasts of the site, and without it says so and does not answer.'}
      </p>
      <Figure
        caption={es ? 'La dependencia parcial de la corrección g a lo largo de cada entrada centrada, en las posiciones de su rango de entrenamiento y con las otras en la media de su sitio, leída del benchmark. Una línea casi plana es la corrección que el aprendiz no encontró; las entradas con signo exigido solo pueden subir o bajar en ese sentido.' : 'The partial dependence of the correction g along each centred input, at positions of its training range and with the others at their site mean, read from the benchmark. A nearly flat line is the correction the learner did not find; inputs with a required sign can only rise or fall in that direction.'}
      >
        <PartialDependenceChart b={b} />
      </Figure>
      <Callout variant={embedded && !last ? 'note' : 'honest'} title={es ? 'Refutado: la respuesta dentro del sitio no se aprende con diez sitios' : 'Refuted: the within-site response is not learnable from ten sites'}>
        {es
          ? `Frente a su criterio declarado el aprendiz queda refutado en ambos conjuntos de filas: no supera, por el margen declarado, a la mejor predictora de Kuznetsov y el intervalo de la diferencia incluye el cero. El hallazgo es ese, y no se reajusta el método para cambiarlo: con estas entradas y diez sitios, el diseño dentro del sitio no deja una respuesta que un aprendiz encuentre y que el ancla no haya ya dicho.`
          : `Against its declared criterion the learner is refuted on both row sets: it is not above the best Kuznetsov arm by the declared margin and the interval of the difference includes zero. That is the finding, and the method is not retuned to change it: with these inputs and ten sites, the design inside the site leaves no response that a learner finds and the anchor has not already said.`}
      </Callout>
    </Part>
  );
}

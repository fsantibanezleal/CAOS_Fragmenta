/**
 * The scale-free Kuznetsov anchor, the fourth method this product proposes (engine 0.7.0): the Kuznetsov equation with the hole
 * diameter taken out, because at fixed pattern ratios the diameter is a constant of the site. It answers the blasts that carry no
 * diameter, Miami included. The fitted weights, constants, slopes and the rock-factor line come from the corpus models file; the
 * verdict, the comparator the engine chose, the result without the twin of the held-out site and the limits (the score on the
 * blasts with geometry, the cap on Miami, the failed confirmation on a mine outside the corpus) come from the committed benchmark
 * and the baked cases. One `method` section of the pooling topic.
 */

import { Callout, Cite, Equation, useShellLang } from '@fasl-work/caos-app-shell';

import { SECTION_REFS } from '../../data/citations';
import { Part, type PartProps } from './Part';
import { f } from '../../lib/facts';
import { notAvailable } from '../../lib/format';
import { exportedArm, type TopicData } from './shared';
import { PROPOSED_ARMS } from '../../lib/intervals';
import { label } from '../benchmark/shared';
import { ScaleFreeVerdict } from '../benchmark/ScaleFreeVerdict';

export default function ScaleFreeAnchor({ b, corpus, embedded, last }: TopicData & PartProps) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = (en: string, sp: string) => (es ? sp : en);
  const fitted = exportedArm(corpus, 'scale-free-anchor', 'scale-free-anchor');
  const modulus = b ? Object.values(b.site_meta).flatMap((m) => m.E_GPa) : [];
  const range = modulus.length ? ([Math.min(...modulus), Math.max(...modulus)] as const) : null;
  const verdict = b?.verdict.proposed_methods?.['scale-free-anchor'];
  const successor = verdict && 'comparator' in verdict && (PROPOSED_ARMS as readonly string[]).includes(verdict.comparator) ? verdict.comparator : null;
  return (
    <Part
      embedded={embedded}
      title={{ en: 'The scale-free Kuznetsov anchor', es: 'El ancla de Kuznetsov sin escala' }}
      refs={SECTION_REFS['m-scalefree']}
    >
      <p>
        {t(
          'The Kuznetsov arms need the hole diameter, and one site of the corpus, Miami, publishes none: on its six blasts every arm that reads the diameter abstains, and the arms that answer are learned arms that miss it by a large factor. This method asks what the equation needs the diameter for. With the pattern ratios and the powder factor fixed, the rock volume per hole and the charge mass per hole both scale with the cube of the burden, and the equation is the rock factor times (V/Q) to the 0.8 times Q to the 1/6, so the mean size grows as the square root of the burden. The burden is the burden-to-diameter ratio times the diameter, hence the diameter enters only as one number per site.',
          'Los predictores de Kuznetsov necesitan el diámetro del barreno, y un sitio del corpus, Miami, no publica ninguno: en sus seis voladuras todo predictor que lee el diámetro se abstiene, y los que responden son predictores aprendidos que fallan por un factor grande. Este método pregunta para qué necesita la ecuación el diámetro. Con las razones del patrón y el factor de carga fijos, el volumen de roca por barreno y la masa de carga por barreno escalan con el cubo del burden, y la ecuación es el factor de roca por (V/Q) a la 0,8 por Q a la 1/6, así que el tamaño medio crece como la raíz cuadrada del burden. El burden es la razón burden a diámetro por el diámetro, y por eso el diámetro entra solo como un número por sitio.',
        )}{' '}
        <Cite id="kuznetsov1973" />
      </p>
      <Equation
        tex={String.raw`x_{50}\propto B^{1/2},\quad B=\tfrac{B}{D}\,D\ \Longrightarrow\ \ln k_1-\tfrac12\ln D=s\!\left(\tfrac{B}{D},\tfrac{S}{B},\tfrac{H}{B},\tfrac{T}{B},P_f\right)`}
        caption={t(
          'k_1 is the Kuznetsov size in metres at a rock factor of one. The function s depends on the ratios and the powder factor alone; the method evaluates it with the product’s own equation on a pattern with a hole diameter of exactly one metre, a device to compute the ratio-only term and not a reconstruction of any real pattern: no diameter of any site is read.',
          'k_1 es el tamaño de Kuznetsov en metros con un factor de roca de uno. La función s depende solo de las razones y del factor de carga; el método la evalúa con la ecuación del propio producto sobre un patrón con un diámetro de barreno de exactamente un metro, un recurso para calcular el término que solo depende de las razones y no una reconstrucción de ningún patrón real: no se lee el diámetro de ningún sitio.',
        )}
      />
      <p>
        {t(
          'What a ratio-only record lacks is therefore a single number, half the logarithm of the site’s diameter, and a constant of the site can be learned across the training sites instead of invented. The in-situ block size gives a second length scale that needs no diameter. Per site j of a batch, with the rock-factor line ln A = a + b ln E fitted over the training sites that have a published rock factor:',
          'Lo que le falta a un registro de solo razones es, entonces, un único número, la mitad del logaritmo del diámetro del sitio, y una constante del sitio se puede aprender sobre los sitios de entrenamiento en vez de inventarla. El tamaño de bloque in situ da una segunda escala de longitud que no necesita el diámetro. Por sitio j de un lote, con la recta del factor de roca ln A = a + b ln E ajustada sobre los sitios de entrenamiento que tienen factor de roca publicado:',
        )}
      </p>
      <Equation
        tex={String.raw`L^{d}_j=\overline{a+b\ln E+s}_{\,j}+c_d,\qquad L^{x}_j=\overline{\ln X_B}_{\,j}+c_x,\qquad \ln\hat x_{50,i}=w_d L^{d}_j+w_x L^{x}_j+(1-w_d-w_x)\,\bar m+(w_d+w_x)\,\boldsymbol\gamma^{\top}(\mathbf z_i-\bar{\mathbf z}_j)`}
        caption={t(
          'The diameter-free level L^d is the Kuznetsov level of the site at a unit hole diameter; c_d is the mean over the training sites with a published rock factor of the site’s mean residual of the logarithm of the size, and absorbs the typical half-logarithm of the diameter of the corpus together with the bias of the line; the block level L^x adds c_x, the mean over the training sites of the mean of ln x50 minus ln X_B; m̄ is the grand mean of the site means; γ are the within-site slopes on z = (ln X_B, ln H/B), entering with the weight the two levels carry; the size is then capped at the in-situ block.',
          'El nivel sin diámetro L^d es el nivel de Kuznetsov del sitio con un diámetro unitario; c_d es la media, sobre los sitios de entrenamiento con factor de roca publicado, del residuo medio del sitio del logaritmo del tamaño, y absorbe el medio logaritmo típico del diámetro del corpus junto con el sesgo de la recta; el nivel de bloque L^x suma c_x, la media sobre los sitios de entrenamiento de la media de ln x50 menos ln X_B; m̄ es la media global de las medias de los sitios; γ son las pendientes dentro del sitio en z = (ln X_B, ln H/B), que entran con el peso que llevan los dos niveles; luego el tamaño se limita al bloque in situ.',
        )}
      />
      <p>
        {t(
          'The only tuned quantities are the two weights. They are chosen from the 66 points of a simplex of step 0.1 by a leave-one-site-out inside the training sites of each fold, scored by the mean absolute log error of the pooled inner held-out predictions, so the held-out site never informs its own weights. The 90 percent interval is the size times the exponential of plus or minus 1.645 times the square root of tau squared plus sigma squared, the variance between sites of the mean inner held-out error and the variance of a blast around the mean error of its site, from the same inner run: the predictive spread at a mine the model has not seen.',
          'Las únicas cantidades ajustadas son los dos pesos. Se eligen entre los 66 puntos de un símplex de paso 0,1 por un dejar-un-sitio-fuera dentro de los sitios de entrenamiento de cada pliegue, puntuados por el error logarítmico absoluto medio de las predicciones retenidas internas agrupadas, así que el sitio retenido nunca informa sus propios pesos. El intervalo de 90 por ciento es el tamaño por la exponencial de más o menos 1,645 veces la raíz de tau al cuadrado más sigma al cuadrado, la varianza entre sitios del error interno medio retenido y la varianza de una voladura en torno al error medio de su sitio, de la misma corrida interna: la dispersión predictiva en una mina que el modelo no ha visto.',
        )}
      </p>
      <p>
        {fitted
          ? t(
              `Fitted on the whole corpus, the weights are ${f(fitted.weights.diameter_free, 1)} on the diameter-free level and ${f(fitted.weights.block, 1)} on the block level, the grand mean takes ${f(1 - fitted.weights.diameter_free - fitted.weights.block, 1)}, the constants are c_d = ${f(fitted.c_diameter_free)} and c_x = ${f(fitted.c_block)}, the slopes on ln X_B and ln H/B are ${f(fitted.gamma[0])} and ${f(fitted.gamma[1])}, the grand mean of the site means is ${f(Math.exp(fitted.grand_mean_ln_m), 3)} m, the rock-factor line is ln A = ${f(fitted.rock_factor.intercept)} + ${f(fitted.rock_factor.slope)} ln E with E in GPa, and the half-width of the interval is ${f(fitted.z90 * fitted.interval_sd_ln)} in the logarithm of the size.`,
              `Ajustado sobre todo el corpus, los pesos son ${f(fitted.weights.diameter_free, 1)} en el nivel sin diámetro y ${f(fitted.weights.block, 1)} en el nivel de bloque, la media global toma ${f(1 - fitted.weights.diameter_free - fitted.weights.block, 1)}, las constantes son c_d = ${f(fitted.c_diameter_free)} y c_x = ${f(fitted.c_block)}, las pendientes en ln X_B y ln H/B son ${f(fitted.gamma[0])} y ${f(fitted.gamma[1])}, la media global de las medias de los sitios es ${f(Math.exp(fitted.grand_mean_ln_m), 3)} m, la recta del factor de roca es ln A = ${f(fitted.rock_factor.intercept)} + ${f(fitted.rock_factor.slope)} ln E con E en GPa, y el semiancho del intervalo es ${f(fitted.z90 * fitted.interval_sd_ln)} en el logaritmo del tamaño.`,
            )
          : `${notAvailable()}: ${t('the fitted arm is not in the models file that loads', 'el predictor ajustado no está en el archivo de modelos que se carga')}.`}
      </p>
      {b ? <ScaleFreeVerdict b={b} /> : <p>{notAvailable()}</p>}
      <p>
        {t(
          'The criterion was written after the exploration that found the method, and says so; its guard is the protocol, as for the shrunk anchor: the weights are chosen inside the training sites, and the run with the twin of the held-out site removed from training is the harder test. The comparator is chosen by a rule written into the criterion, not by name: the best-scoring arm that answers every blast among the arms fitted on the training rows only, with the controls, the arms fitted in sample and the arms that read a site constant excluded.',
          'El criterio se escribió después de la exploración que encontró el método, y lo dice; su resguardo es el protocolo, como en el ancla contraída: los pesos se eligen dentro de los sitios de entrenamiento, y la corrida con el gemelo del sitio retenido fuera del entrenamiento es la prueba más dura. El comparador lo elige una regla escrita en el criterio, no un nombre: el predictor de mejor puntaje que responde a todas las voladuras entre los ajustados solo con las filas de entrenamiento, con los controles, los ajustados dentro de la muestra y los que leen una constante del sitio excluidos.',
        )}
      </p>
      <Callout
        variant={embedded && !last ? 'note' : 'honest'}
        title={t('What the evidence supports and what it does not', 'Qué sostiene la evidencia y qué no')}
      >
        {verdict && 'statement' in verdict
          ? t(
              `The method is ${verdict.verdict_label.en} on its declared criterion against ${label(verdict.comparator, 'en')}, chosen by the engine${successor ? `, a method of this product that answers every blast too, so this anchor is superseded by it` : ''}. It is for records that lack the diameter: with ten sites and nine rock factors the weights are chosen on nine sites at a time and the intervals of the gain are wide. Its constant c_d is a corpus-typical diameter, so a mine whose holes are far from the typical carries that offset in full, and the rock-factor line is extrapolated outside the modulus range of the training sites${range ? ` (${f(range[0], 2)} to ${f(range[1], 2)} GPa)` : ''}. The within-site slopes describe how these mines adapted their designs, not a causal response to a design change, and no within-site claim is made. In the browser the method needs the planned designs of the site, and with none it centres the design on itself.`,
              `El método queda ${verdict.verdict_label.es} según su criterio declarado frente a ${label(verdict.comparator, 'es')}, elegido por el motor${successor ? `, un método de este producto que también responde a todas las voladuras, así que esta ancla queda reemplazada por él` : ''}. Es para registros que no traen el diámetro: con diez sitios y nueve factores de roca los pesos se eligen sobre nueve sitios a la vez y los intervalos de la ganancia son anchos. Su constante c_d es un diámetro típico del corpus, así que una mina cuyas voladuras están lejos de lo típico carga ese desfase completo, y la recta del factor de roca se extrapola fuera del rango de módulo de los sitios de entrenamiento${range ? ` (${f(range[0], 2)} a ${f(range[1], 2)} GPa)` : ''}. Las pendientes dentro del sitio describen cómo estas minas adaptaron sus diseños, no una respuesta causal a un cambio de diseño, y no se hace ninguna afirmación dentro del sitio. En el navegador el método necesita los diseños planificados del sitio, y sin ellos centra el diseño en sí mismo.`,
            )
          : `${notAvailable()}: ${t('the benchmark carries no verdict for the scale-free anchor', 'el benchmark no trae un veredicto para el ancla sin escala')}.`}
      </Callout>
    </Part>
  );
}

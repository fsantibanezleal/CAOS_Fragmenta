/**
 * The two published models fitted on sieved full-scale blasts, as two parts of the mean-size topic: the fan size-energy model
 * (Sanchidrian and Ouchterlony 2023) and xP-frag (2017). Their equations are the papers', with the numbers the engine's
 * method pages give them; the constants are those of the browser port (`engine/sieved.ts`), which a test holds them to. The
 * corpus coverage and the number of blasts each model was fitted on are read from the benchmark's `published_sieved`.
 */

import { Cite, Equation } from '@fasl-work/caos-app-shell';
import { Link } from 'react-router';

import type { BenchmarkArtifact, PublishedSieved } from '../../lib/contract.types';
import { notAvailable } from '../../lib/format';
import { topicPath } from '../../lib/topic';

interface PartData {
  b: BenchmarkArtifact | null;
  es: boolean;
}

type SievedArm = PublishedSieved['arms'][number];

/** The blasts the paper's parameters were fitted on, the leading count of the artifact's own statement. */
const fittedOn = (arm: SievedArm | undefined) => arm?.fitted_on.split(' ')[0] ?? notAvailable();

/** How much of the corpus the model answers, and how many of its inputs no corpus blast supplies. */
function Coverage({ arm, es }: { arm: SievedArm | undefined; es: boolean }) {
  if (!arm) return <>{notAvailable()}</>;
  const { predicted, n, missing_inputs: missing } = arm.corpus;
  const everywhere = Object.values(missing).filter((count) => count === n).length;
  return es ? (
    <>{`El corpus de este producto no trae lo que el modelo necesita: responde ${predicted} de las ${n} voladuras del corpus, y ${everywhere} de sus entradas faltan en todos ellos.`}</>
  ) : (
    <>{`The corpus of this product does not carry what the model needs: it answers ${predicted} of the ${n} corpus blasts, and ${everywhere} of its inputs are missing from every one of them.`}</>
  );
}

/** Where a reader meets either model in the product. */
function WhereToMeetIt({ es }: { es: boolean }) {
  return (
    <p>
      {es
        ? 'En el producto el modelo aparece en dos lugares. El primero es la sección sobre los modelos ajustados por tamizado de las reproducciones publicadas, en '
        : 'In the product the model appears in two places. The first is the section on the sieve-fitted models under the published reproductions, on the '}
      <Link to={topicPath('/benchmark', 'published')}>Benchmark</Link>
      {es
        ? ', donde se puntúa sobre los cinco sitios con los finos contados. El segundo es la subpestaña Modelos de tamizado del grupo Diseño, en la '
        : ' page, where it is scored on the five sites whose fines were counted. The second is the Sieve-fitted models sub-tab of the Design group, in the '}
      <Link to="/app">App</Link>
      {es
        ? ', donde usted escribe las entradas de una voladura propia y el navegador calcula la curva, sin imputar ningún dato que falte.'
        : ', where you type the inputs of a blast of your own and the browser computes the curve, imputing nothing that is missing.'}
    </p>
  );
}

export function FanEnergyPart({ b, es }: PartData) {
  const arm = b?.published_sieved?.arms.find((a) => a.variant !== null);
  const t = (en: string, sp: string) => (es ? sp : en);
  return (
    <>
      <h3>{t('The fan size-energy model', 'El modelo de abanico tamaño-energía')}</h3>
      <p>
        {t(
          `Sanchidrián and Ouchterlony published in 2023 a model for the size at any percentage passing, built on the observation that the size-energy lines of different percentages of one rock converge to a common point, like the ribs of a fan. Its parameters were fitted on ${fittedOn(arm)} sieved full-scale blasts, and this product uses them as printed, without refitting. The size is a product of the bench and spacing length, the jointing, and a power of the reduced energy, which is the explosive energy per unit of rock, raised by the cooperation of neighbouring holes and lowered by the strength of the rock; more reduced energy gives finer fragments:`,
          `Sanchidrián y Ouchterlony publicaron en 2023 un modelo para el tamaño en cualquier porcentaje pasante, construido sobre la observación de que las rectas tamaño-energía de distintos porcentajes de una misma roca convergen en un punto común, como las varillas de un abanico. Sus parámetros se ajustaron sobre ${fittedOn(arm)} voladuras tamizadas a escala real, y este producto los usa tal como están impresos, sin reajustarlos. El tamaño es un producto de la longitud de banco y espaciamiento, las juntas y una potencia de la energía reducida, que es la energía del explosivo por unidad de roca, aumentada por la cooperación entre barrenos vecinos y disminuida por la resistencia de la roca; a mayor energía reducida, fragmentos más finos:`,
        )}{' '}
        <Cite id="sanchidrian2023" />
      </p>
      <Equation
        tex={String.raw`x_P = L_c\, J_S^{\xi}\, J_O^{\omega}\, x_0^{*}\left(\frac{E^{*}}{E_0^{*}}\right)^{-\alpha(P)},\qquad L_c=\sqrt{H S},\quad J_S=\min(S_J, B)`}
        caption={t(
          'Eq. 20: x_P size in metres at percentage passing P, H bench height, S spacing, B burden, S_J mean joint spacing, J_O joint orientation index from 10 to 40.',
          'Ec. 20: x_P tamaño en metros en el porcentaje pasante P, H altura de banco, S espaciamiento, B bordo, S_J espaciamiento medio de juntas, J_O índice de orientación de juntas de 10 a 40.',
        )}
      />
      <Equation
        tex={String.raw`E^{*} = \frac{E\, f_C(\Pi)\, L_c^{\lambda}}{\sigma^{\beta}},\qquad \sigma = \frac{\sigma_c^{2}}{2Y}`}
        caption={t(
          'Eq. 19c: the reduced energy. E powder factor above grade times the explosive energy in MJ/m3, sigma_c uniaxial compressive strength, Y Young’s modulus, both in MPa inside the formula.',
          'Ec. 19c: la energía reducida. E factor de carga sobre la cota por energía del explosivo en MJ/m3, sigma_c resistencia a la compresión uniaxial, Y módulo de Young, ambos en MPa dentro de la fórmula.',
        )}
      />
      <p>
        {t(
          'The delay between holes enters through a cooperation function of the dimensionless delay, the wave velocity times the in-row delay over the spacing. With no delay the function is one; as the delay grows it rises to a peak and beyond it falls back. The published curve peaks near a value of two at a dimensionless delay of about thirty-five:',
          'El retardo entre barrenos entra por una función de cooperación del retardo adimensional, la velocidad de onda por el retardo entre barrenos sobre el espaciamiento. Sin retardo la función vale uno; al crecer el retardo sube hasta un máximo y más allá vuelve a bajar. La curva publicada tiene su máximo cerca de un valor de dos con un retardo adimensional cercano a treinta y cinco:',
        )}
      </p>
      <Equation
        tex={String.raw`f_C(\Pi) = \frac{1}{d_1 + (1 - d_1 - d_2\Pi)\, e^{-d_3\Pi}},\qquad \Pi = \frac{c_P\,\Delta t}{S}`}
        caption={t(
          'Eq. 17: the cooperation function. c_P P-wave velocity in m/s, Δt in-row delay in seconds, S spacing in metres.',
          'Ec. 17: la función de cooperación. c_P velocidad de onda P en m/s, Δt retardo entre barrenos en segundos, S espaciamiento en metros.',
        )}
      />
      <p>
        {t(
          'The exponent of the energy, which sets how much finer a blast gets with more energy, depends on the percentage passing. The paper gives three forms of that dependence, printed as three parameter sets: par-12, par-13 and par-14, the last one letting the shape move with the reduced energy itself:',
          'El exponente de la energía, que fija cuánto más fino queda una voladura con más energía, depende del porcentaje pasante. El artículo da tres formas de esa dependencia, impresas como tres juegos de parámetros: par-12, par-13 y par-14, el último dejando que la forma se mueva con la propia energía reducida:',
        )}
      </p>
      <Equation
        tex={String.raw`\begin{aligned}\alpha(P) &= a_{100} + (a_{50}-a_{100})\left(\tfrac{100}{P}-1\right)^{1/b} && \text{par-12}\\ \alpha(P) &= a_{100} + (a_P^{*}-a_{100})\left[\left(\tfrac{100}{P}\right)^{\mu}-1\right]^{1/b} && \text{par-13}\\ b &= b_0\left(\tfrac{E^{*}}{E_0^{*}}\right)^{\zeta} && \text{par-14}\end{aligned}`}
        caption={t('Eq. 4 (par-12), Eq. 24 (par-13) and Eqs. 25 and 26 (par-14, which uses the form of Eq. 24 with this b).', 'Ec. 4 (par-12), Ec. 24 (par-13) y Ecs. 25 y 26 (par-14, que usa la forma de la Ec. 24 con este b).')}
      />
      <Equation
        tex={String.raw`\begin{array}{l|ccc} & \text{par-12} & \text{par-13} & \text{par-14}\\ \hline \xi & 0.4194 & 0.4182 & 0.4175\\ \omega & 0.4988 & 0.5021 & 0.4982\\ x_0^{*} & 3434.0 & 4281.0 & 1773.0\\ E_0^{*} & 9.38\times 10^{-7} & 6.54\times 10^{-7} & 1.29\times 10^{-6}\\ \lambda & 1.5207 & 1.5270 & 1.5161\\ d_1 & 0.7590 & 0.7575 & 0.7561\\ d_2 & 0.0346 & 0.0342 & 0.0342\\ d_3 & 0.0354 & 0.0353 & 0.0352\\ \beta & 0.5952 & 0.5874 & 0.5863\\ a_{100} & 0.5784 & 0.6067 & 0.5780\\ a_{50},\,a_P^{*} & 0.6992 & 0.8405 & 0.8430\\ b,\,b_0 & 3.0309 & 1.6078 & 1.0781\\ \zeta & - & - & 0.0230\\ \mu & - & 0.2775 & 0.2508 \end{array}`}
        caption={t('The parameter sets of Table 3 of the paper, as printed; the column of par-12 takes a50 and b, the others aP* and b or b0.', 'Los juegos de parámetros de la Tabla 3 del artículo, tal como están impresos; la columna par-12 toma a50 y b, las otras aP* y b o b0.')}
      />
      <p>
        {t(
          'The inputs are the burden, spacing and bench height, the mean joint spacing and joint orientation index, the powder factor above grade and the explosive energy, the P-wave velocity, the delay between holes, the compressive strength and Young’s modulus. The model never substitutes the total powder factor for the one above grade, and it abstains, naming what is missing, rather than imputing it.',
          'Las entradas son el bordo, el espaciamiento y la altura de banco, el espaciamiento medio de juntas y el índice de orientación, el factor de carga sobre la cota y la energía del explosivo, la velocidad de onda P, el retardo entre barrenos, la resistencia a la compresión y el módulo de Young. El modelo nunca cambia el factor de carga sobre la cota por el total, y se abstiene, nombrando lo que falta, en vez de imputarlo.',
        )}{' '}
        <Coverage arm={arm} es={es} />
      </p>
      <WhereToMeetIt es={es} />
    </>
  );
}

export function XpFragPart({ b, es }: PartData) {
  const arm = b?.published_sieved?.arms.find((a) => a.variant === null);
  const t = (en: string, sp: string) => (es ? sp : en);
  return (
    <>
      <h3>xP-frag</h3>
      <p>
        {t(
          `xP-frag, of the same two authors in 2017, is the earlier of the two and works by dimensional analysis: the size at a fraction passing, made dimensionless by the bench and spacing length, is a product of the jointing, the shape of the pattern, the strength of the rock over the energy delivered and a delay function. Each factor has an exponent or a coefficient that is itself a function of the fraction passing. It was fitted on ${fittedOn(arm)} sieved blasts, not including El Aljibe, and is used here as printed:`,
          `xP-frag, de los mismos dos autores en 2017, es el anterior de los dos y procede por análisis dimensional: el tamaño en una fracción pasante, hecho adimensional con la longitud de banco y espaciamiento, es un producto de las juntas, la forma de la malla, la resistencia de la roca sobre la energía entregada y una función del retardo. Cada factor tiene un exponente o un coeficiente que es a su vez función de la fracción pasante. Se ajustó sobre ${fittedOn(arm)} voladuras tamizadas, sin incluir El Aljibe, y aquí se usa tal como está impreso:`,
        )}{' '}
        <Cite id="sanchidrian2017" />
      </p>
      <Equation
        tex={String.raw`\begin{aligned}\frac{x_P}{L_c} &= k\left[\min\!\left(\tfrac{s_j}{B},a_s\right)+a_o j_o\right] k_2^{\,h} \left(\frac{\bar\sigma}{q e}\right)^{\kappa} L_c^{-\lambda\kappa}\, f_t(\Pi_t)\\ k_2 &= \frac{B}{\sqrt{H S}\cos\theta},\qquad \bar\sigma=\frac{\sigma_c^{2}}{2E}\end{aligned}`}
        caption={t(
          'Eq. 42, with k2 of Eq. 44: P is a fraction from 0.05 to 1, s_j joint spacing, j_o orientation index over 40, q total powder factor, e explosive energy, θ hole inclination from the vertical, E Young’s modulus.',
          'Ec. 42, con k2 de la Ec. 44: P es una fracción de 0,05 a 1, s_j espaciamiento de juntas, j_o índice de orientación sobre 40, q factor de carga total, e energía del explosivo, θ inclinación del barreno respecto de la vertical, E módulo de Young.',
        )}
      />
      <Equation
        tex={String.raw`f_t(\Pi_t) = d_1 + (1-d_1-d_2\Pi_t)\,e^{-d_3\Pi_t},\qquad \Pi_t=\frac{c_P\,\Delta t}{S}`}
        caption={t('Eq. 43: the delay function, equal to 1 at zero delay and lowest near a dimensionless delay of 36 at the median size.', 'Ec. 43: la función del retardo, igual a 1 con retardo cero y mínima cerca de un retardo adimensional de 36 en el tamaño mediano.')}
      />
      <Equation
        tex={String.raw`\begin{aligned} k &= 4.873\,P^{1.280}\\ a_s &= 0.4539+0.1557\,P^{-1.123}(1-P)^{0.1}\\ a_o &= 0.05431+0.1737\,P^{-1.012}\\ \kappa &= 0.161+0.373\,(1/P-1)^{0.3648}\\ h &= 1.207\,(P-0.04744)^{0.3152(1-P)^{1.25}} \end{aligned}`}
        caption={t('Eqs. 45 to 49, the P-functions of Table 8 for the size, the joints, the strength and the pattern.', 'Ecs. 45 a 49, las funciones de P de la Tabla 8 para el tamaño, las juntas, la resistencia y la malla.')}
      />
      <Equation
        tex={String.raw`\begin{aligned} \lambda &= 0.8201+2.773P-22.33P^2\\ &\quad{}+59.62P^3-65.06P^4+25.79P^5\\ d_1 &= 0.7811-0.06989\,P\\ d_2 d_3 &= 0.000836+0.003832P-0.0137P^2\\ &\quad{}+0.0217P^3-0.012P^4\\ d_2/d_3 &= P^{-0.09161}(1.01-P)^{0.2062}e^{0.3034P} \end{aligned}`}
        caption={t('Eqs. 50 to 53: the scale exponent and the constants of the delay function, so that d2 and d3 follow from their product and their ratio.', 'Ecs. 50 a 53: el exponente de escala y las constantes de la función del retardo, de modo que d2 y d3 salen de su producto y su razón.')}
      />
      <p>
        {t(
          'The inputs are the same as the fan model’s with two differences: xP-frag reads the total powder factor, not the one above grade, and it needs the inclination of the holes, which it takes into the shape factor. A delay of zero and vertical holes are valid inputs; a missing one makes the model abstain and name it.',
          'Las entradas son las del modelo de abanico con dos diferencias: xP-frag lee el factor de carga total, no el de sobre la cota, y necesita la inclinación de los barrenos, que entra en el factor de forma. Un retardo cero y barrenos verticales son entradas válidas; una que falte hace que el modelo se abstenga y la nombre.',
        )}{' '}
        <Coverage arm={arm} es={es} />
      </p>
      <WhereToMeetIt es={es} />
    </>
  );
}

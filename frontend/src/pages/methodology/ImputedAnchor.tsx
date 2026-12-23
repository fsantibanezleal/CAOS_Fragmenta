/**
 * The shrunk Kuznetsov anchor with an imputed hole diameter, the fifth method this product proposes (engine 0.7.0): the
 * modulus-factor shrunk anchor with the one number a blast without a hole diameter lacks put back. At fixed pattern ratios the
 * Kuznetsov size scales as the square root of the burden, so a missing diameter is one constant per site; the method replaces it by
 * the mean over the training sites that publish one. The fitted diameter, weight, slopes and rock-factor line come from the corpus
 * models file; the verdict, the comparator the engine chose, the result without the twin of the held-out site, the answer on Miami
 * and the limits come from the committed benchmark and the baked cases. One `method` section of the pooling topic.
 */

import { Callout, Cite, Equation, useShellLang } from '@fasl-work/caos-app-shell';

import { SECTION_REFS } from '../../data/citations';
import { Part, type PartProps } from './Part';
import { useMiamiCap, useOutsideCorpus } from '../../lib/fieldConfirmation';
import { f } from '../../lib/facts';
import { notAvailable } from '../../lib/format';
import { PROPOSED_ARMS } from '../../lib/intervals';
import { exportedArm, type TopicData } from './shared';
import { ImputedVerdict } from '../benchmark/ImputedVerdict';
import { label } from '../benchmark/shared';

const ID = 'shrunk-anchor-imputed';

export default function ImputedAnchor({ b, corpus, embedded, last }: TopicData & PartProps) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = (en: string, sp: string) => (es ? sp : en);
  const cap = useMiamiCap(ID);
  const outside = useOutsideCorpus(ID, 'shrunk-anchor-transfer');
  const fitted = exportedArm(corpus, ID, 'shrunk-anchor');
  const half = fitted?.imputed_half_ln_d ?? null;
  const verdict = b?.verdict.proposed_methods?.[ID];
  const scaleFree = b?.verdict.proposed_methods?.['scale-free-anchor'];
  const supersedes = scaleFree && 'comparator' in scaleFree && scaleFree.comparator === ID;
  const nSites = b ? Object.keys(b.site_meta).length : null;
  const capAll = !!cap && cap.n > 0 && cap.capped === cap.n;
  const sameOutside = !!outside && outside.agreement.answered > 0 && outside.agreement.same === outside.agreement.answered;
  const successorOfOthers = verdict && 'comparator' in verdict && (PROPOSED_ARMS as readonly string[]).includes(verdict.comparator);
  return (
    <Part
      embedded={embedded}
      title={{ en: 'The shrunk Kuznetsov anchor with an imputed diameter', es: 'El ancla de Kuznetsov contraída con diámetro imputado' }}
      refs={SECTION_REFS['m-imputed']}
    >
      <p>
        {t(
          'The shrunk anchor with the rock factor predicted from Young’s modulus answers a blast only where the absolute geometry of the pattern can be resolved, and it abstains on Miami, which publishes no hole diameter. The scale-free anchor answers there by a different route, a level learned over the training sites in place of the diameter. This method asks a narrower question: what exactly does the anchor lack on a blast without a diameter? With the pattern ratios and the powder factor fixed, the Kuznetsov size scales as the square root of the burden, and the burden is the burden-to-diameter ratio times the diameter, so the logarithm of the Kuznetsov size at a rock factor of one is the scale-free term of the blast plus half the logarithm of its hole diameter. A blast without a diameter lacks one number per site, the half logarithm of the diameter, and nothing else.',
          'El ancla contraída con el factor de roca predicho desde el módulo de Young responde a una voladura solo donde se puede resolver la geometría absoluta del patrón, y se abstiene en Miami, que no publica el diámetro del barreno. El ancla sin escala responde allí por otra vía, un nivel aprendido sobre los sitios de entrenamiento en lugar del diámetro. Este método hace una pregunta más estrecha: ¿qué le falta exactamente al ancla en una voladura sin diámetro? Con las razones del patrón y el factor de carga fijos, el tamaño de Kuznetsov escala como la raíz cuadrada del burden, y el burden es la razón burden a diámetro por el diámetro, así que el logaritmo del tamaño de Kuznetsov con un factor de roca de uno es el término sin escala de la voladura más la mitad del logaritmo de su diámetro de barreno. A una voladura sin diámetro le falta un número por sitio, la mitad del logaritmo del diámetro, y nada más.',
        )}{' '}
        <Cite id="kuznetsov1973" />
      </p>
      <Equation
        tex={String.raw`\ln k_{1,i}=s_i+\tfrac12\ln D_j\quad\Longrightarrow\quad \widehat{\ln k_{1,i}}=s_i+\tfrac12\,\overline{\ln D},\qquad \overline{\ln D}=\frac1{|\mathcal S_D|}\sum_{j\in\mathcal S_D}\ln D_j`}
        caption={t(
          'k_1 is the Kuznetsov size in metres at a rock factor of one, s_i the scale-free term of blast i (the same one the scale-free anchor uses, computed from the ratios and the powder factor alone) and D_j the hole diameter of site j in metres. S_D is the set of training sites that publish a diameter, and each weighs one: the mean is over sites, not blasts, because the missing number is one per site.',
          'k_1 es el tamaño de Kuznetsov en metros con un factor de roca de uno, s_i el término sin escala de la voladura i (el mismo que usa el ancla sin escala, calculado solo desde las razones y el factor de carga) y D_j el diámetro de barreno del sitio j en metros. S_D es el conjunto de sitios de entrenamiento que publican un diámetro, y cada uno pesa uno: la media es sobre sitios, no sobre voladuras, porque el número faltante es uno por sitio.',
        )}
      />
      <p>
        {t(
          'The imputed number replaces the missing diameter at prediction time only. A blast with absolute geometry is resolved by the shrunk anchor exactly as before, and a blast without it never enters a fit, so the fit is the transfer anchor’s and only the prediction of a blast without geometry differs. For such a blast the imputed ln k1 enters the site mean the reader takes, and from there the level, the within-site response to the in-situ block size and the bench-to-burden ratio, the shrinkage toward the grand mean and the cap at the in-situ block are the transfer anchor’s own:',
          'El número imputado reemplaza al diámetro faltante solo al predecir. Una voladura con geometría absoluta la resuelve el ancla contraída exactamente como antes, y una voladura sin ella nunca entra a un ajuste, así que el ajuste es el del ancla de transferencia y solo cambia la predicción de una voladura sin geometría. Para una voladura así el ln k1 imputado entra en la media del sitio que toma el lector, y desde ahí el nivel, la respuesta dentro del sitio al tamaño de bloque in situ y a la razón altura de banco a bordo, la contracción hacia la media global y el tope en el bloque in situ son los del ancla de transferencia:',
        )}
      </p>
      <Equation
        tex={String.raw`\ln\hat x_{50,i}=(1-w)\Big(a+b\ln E_i+\overline{\ln k_1}_{\,j}+\boldsymbol\gamma^{\top}(\mathbf z_i-\bar{\mathbf z}_j)\Big)+w\,\bar m,\qquad \hat x_{50,i}\le X_{B,i}`}
        caption={t(
          'a + b ln E is the rock-factor line over the training sites, the bar over ln k_1 the mean over the blasts of the site j (with the imputed value for a blast without a diameter), z = (ln X_B, ln H/B) with the site means of the planned design, m̄ the grand mean of the site means and w the shrinkage weight chosen by an inner leave-one-site-out.',
          'a + b ln E es la recta del factor de roca sobre los sitios de entrenamiento, la barra sobre ln k_1 la media sobre las voladuras del sitio j (con el valor imputado para una voladura sin diámetro), z = (ln X_B, ln H/B) con las medias del sitio del diseño planificado, m̄ la media global de las medias de los sitios y w el peso de contracción elegido por un dejar-un-sitio-fuera interno.',
        )}
      />
      <p>
        {fitted && half !== null
          ? t(
              `Fitted on the whole corpus, the imputed diameter is ${f(1000 * Math.exp(2 * half), 0)} mm (half the mean log diameter in metres is ${f(half)}), the shrinkage weight is ${f(fitted.w, 1)}, the slopes on ln X_B and ln H/B are ${f(fitted.gamma[0])} and ${f(fitted.gamma[1])}, the grand mean of the site means is ${f(Math.exp(fitted.grand_mean_ln_m), 3)} m and the rock-factor line is ln A = ${f(fitted.rock_factor?.intercept)} + ${f(fitted.rock_factor?.slope)} ln E with E in GPa.`,
              `Ajustado sobre todo el corpus, el diámetro imputado es ${f(1000 * Math.exp(2 * half), 0)} mm (la mitad de la media del logaritmo del diámetro en metros es ${f(half)}), el peso de contracción es ${f(fitted.w, 1)}, las pendientes en ln X_B y ln H/B son ${f(fitted.gamma[0])} y ${f(fitted.gamma[1])}, la media global de las medias de los sitios es ${f(Math.exp(fitted.grand_mean_ln_m), 3)} m y la recta del factor de roca es ln A = ${f(fitted.rock_factor?.intercept)} + ${f(fitted.rock_factor?.slope)} ln E con E en GPa.`,
            )
          : `${notAvailable()}: ${t('the fitted arm is not in the models file that loads', 'el predictor ajustado no está en el archivo de modelos que se carga')}.`}
      </p>
      {b ? <ImputedVerdict b={b} /> : <p>{notAvailable()}</p>}
      <p>
        {t(
          'The criterion was written after the exploration that found the method, and says so; its guard is the protocol, as for the other anchors. It asks for four things at once: the margin over the comparator, an interval above zero in the plain run and in the run that removes the twin of each held-out site from training, and a score not below the scale-free anchor on the same blasts. The comparator is chosen by a rule written into the criterion, not by name: the best-scoring arm that answers every blast among the arms fitted on the training rows only, with the controls, the arms fitted in sample, the arms that read a site constant and the methods of this package excluded.',
          'El criterio se escribió después de la exploración que encontró el método, y lo dice; su resguardo es el protocolo, como en las demás anclas. Pide cuatro cosas a la vez: el margen sobre el comparador, un intervalo sobre cero en la corrida simple y en la que retira del entrenamiento al gemelo de cada sitio reservado, y un puntaje no inferior al ancla sin escala sobre las mismas voladuras. El comparador lo elige una regla escrita en el criterio, no un nombre: el predictor de mejor puntaje que responde a todas las voladuras entre los ajustados solo con las filas de entrenamiento, con los controles, los ajustados dentro de la muestra, los que leen una constante del sitio y los métodos de este paquete excluidos.',
        )}
      </p>
      <Callout
        variant={embedded && !last ? 'note' : 'honest'}
        title={t('What the evidence supports and what it does not', 'Qué sostiene la evidencia y qué no')}
      >
        {verdict && 'statement' in verdict
          ? t(
              `The method is ${verdict.verdict_label.en} on its declared criterion against ${label(verdict.comparator, 'en')}, chosen by the engine${successorOfOthers ? ', itself a method of this product' : ''}${supersedes ? `, and the scale-free anchor’s own criterion, unchanged, now takes this method as its comparator, so the scale-free anchor is superseded` : ''}. The evidence is the ${verdict.n_no_geometry ?? 'few'} blasts without a hole diameter in a corpus of ${nSites ?? 'a few'} sites: ${sameOutside ? 'nothing outside the corpus has tested the imputation, because the mine outside it publishes its diameter and the method then equals the transfer anchor' : 'see the limit above for the mine outside the corpus'}. ${capAll ? 'On Miami the in-situ block size caps every answer, so the level it imputes does not decide those answers and the result there is the cap’s, not a measured benefit of the imputed number.' : ''} The imputed diameter is a corpus mean, so a mine whose holes are far from it would carry that offset in full on a blast without a diameter that the cap does not bind, and the rock-factor line is extrapolated outside the modulus range of the training sites. In the browser the method needs the planned designs of the site, and with none it centres the design on itself.`,
              `El método queda ${verdict.verdict_label.es} según su criterio declarado frente a ${label(verdict.comparator, 'es')}, elegido por el motor${successorOfOthers ? ', a su vez un método de este producto' : ''}${supersedes ? ', y el criterio propio del ancla sin escala, sin cambios, toma ahora a este método como comparador, así que el ancla sin escala queda reemplazada' : ''}. La evidencia son las ${verdict.n_no_geometry ?? 'pocas'} voladuras sin diámetro de barreno en un corpus de ${nSites ?? 'unos pocos'} sitios: ${sameOutside ? 'nada fuera del corpus ha probado la imputación, porque la mina fuera de él publica su diámetro y el método es entonces igual al ancla de transferencia' : 'véase el límite de arriba sobre la mina fuera del corpus'}. ${capAll ? 'En Miami el tamaño de bloque in situ limita cada respuesta, así que el nivel que imputa no decide esas respuestas y el resultado allí es del tope, no un beneficio medido del número imputado.' : ''} El diámetro imputado es una media del corpus, así que una mina cuyas voladuras están lejos de ella cargaría ese desfase completo en una voladura sin diámetro que el tope no limite, y la recta del factor de roca se extrapola fuera del rango de módulo de los sitios de entrenamiento. En el navegador el método necesita los diseños planificados del sitio, y sin ellos centra el diseño en sí mismo.`,
            )
          : `${notAvailable()}: ${t('the benchmark carries no verdict for the anchor with an imputed diameter', 'el benchmark no trae un veredicto para el ancla con diámetro imputado')}.`}
      </Callout>
    </Part>
  );
}

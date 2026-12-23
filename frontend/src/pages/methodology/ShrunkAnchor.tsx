/**
 * The shrunk Kuznetsov anchor, the third method this product proposes (engine 0.6.0), in two forms: the Kuznetsov level of each site
 * from its rock factor, a within-site response fitted inside sites, and the nested shrinkage toward the grand mean. The fitted weight,
 * slopes, grand mean and rock-factor line come from the corpus models file; the verdicts, the comparators and the result of the run
 * without the twin of the held-out site come from the committed benchmark. One `method` section of the pooling topic.
 */

import { Callout, Cite, Equation, useShellLang } from '@fasl-work/caos-app-shell';

import { SECTION_REFS } from '../../data/citations';
import { Part, type PartProps } from './Part';
import { f, iv } from '../../lib/facts';
import { notAvailable } from '../../lib/format';
import { calibrationWeight, exportedArm, type TopicData } from './shared';
import { Calibration } from '../benchmark/Calibration';
import { label } from '../benchmark/shared';

const FORMS = ['shrunk-anchor', 'shrunk-anchor-transfer'] as const;

export default function ShrunkAnchor({ b, corpus, embedded, last }: TopicData & PartProps) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = (en: string, sp: string) => (es ? sp : en);
  const published = exportedArm(corpus, 'shrunk-anchor', 'shrunk-anchor');
  const transfer = exportedArm(corpus, 'shrunk-anchor-transfer', 'shrunk-anchor');
  const verdicts = FORMS.map((arm) => {
    const v = b?.verdict.proposed_methods?.[arm];
    return { arm, v: v && 'clauses' in v ? v : null };
  });
  const twin = (arm: string) => {
    const run = b?.extensions?.twin_excluded?.arms[arm]?.supports.geometry.score.r2_identity;
    return run === undefined ? null : run;
  };
  const comparatorTwin = (v: { comparator: string } | null) => {
    if (!v) return null;
    const own = twin(v.comparator);
    if (own !== null) return own;
    const block = b?.protocols['leave-one-site-out'].arms[v.comparator];
    return block && 'supports' in block ? block.supports.geometry.score.r2_identity : null;
  };
  const spread = b?.extensions?.shrunk_anchor?.full_corpus_fit['shrunk-anchor-transfer']?.calibration ?? null;
  const gm = published ? Math.exp(published.grand_mean_ln_m) : null;
  return (
    <Part
      embedded={embedded}
      title={{ en: 'The shrunk Kuznetsov anchor', es: 'El ancla de Kuznetsov contraída' }}
      refs={SECTION_REFS['m-shrunk']}
    >
      <p>
        {t(
          'This method starts from what the Kuznetsov equation gets right and what it gets wrong. With the right rock factor it ranks the mines, so it is right about the level of a site. Inside a mine, the designs were adapted to the rock, so the equation’s direction for a change of design is not the direction the measurements take. The method keeps the first and replaces the second: the rock factor enters only the level of the site, and what happens inside the site is a response fitted inside sites.',
          'Este método parte de lo que la ecuación de Kuznetsov acierta y de lo que no. Con el factor de roca correcto ordena las minas, así que acierta el nivel de un sitio. Dentro de una mina los diseños se adaptaron a la roca, así que el sentido que la ecuación da a un cambio de diseño no es el que toman las mediciones. El método conserva lo primero y reemplaza lo segundo: el factor de roca entra solo en el nivel del sitio, y lo que ocurre dentro del sitio es una respuesta ajustada dentro de los sitios.',
        )}{' '}
        <Cite id="kuznetsov1973" />
      </p>
      <Equation
        tex={String.raw`a_j=\ln A_j+\overline{\ln k}_{\,j},\qquad \ln\hat x_{50,i}=(1-w)\Big(a_j+\boldsymbol\gamma^{\top}(\mathbf z_i-\bar{\mathbf z}_j)\Big)+w\,\bar m,\qquad \hat x_{50,i}=\min\!\big(e^{\ln\hat x_{50,i}},\,X_{B,i}\big),\quad \mathbf z=(\ln X_B,\ \ln H/B)`}
        caption={t(
          'The model: a_j is the anchor of site j, its rock factor plus the mean over its blasts of the logarithm of the Kuznetsov design term at A = 1, so the design term moves the level of the site and nothing else; γ are the slopes of the within-site response, z̄_j the mean of the inputs of the planned design of the site, which is known before the blast; m̄ is the mean over the training sites of each site’s mean ln x50 and w the shrinkage toward it. The size is capped at the in-situ block.',
          'El modelo: a_j es el ancla del sitio j, su factor de roca más la media sobre sus voladuras del logaritmo del término de diseño de Kuznetsov con A = 1, de modo que el término de diseño mueve el nivel del sitio y nada más; γ son las pendientes de la respuesta dentro del sitio, z̄_j la media de las entradas del diseño planificado del sitio, que se conoce antes de la voladura; m̄ es la media sobre los sitios de entrenamiento de la media de ln x50 de cada sitio y w la contracción hacia ella. El tamaño se limita al bloque in situ.',
        )}
      />
      <p>
        {t(
          'The slopes γ are ordinary least squares, with no intercept, of the site-centred logarithm of the size minus the anchor on the site-centred inputs, over the training blasts: a within-site fixed effect, which no difference between sites can reach. The weight w is the only tuned quantity. It is chosen from a declared grid by a leave-one-site-out inside the training sites of each fold, so the held-out site never informs its own weight. There are two forms. One reads the published rock factor of the site, a site constant that the fitted arms never get. The other reads the rock factor from a line in the logarithm of Young’s modulus fitted over the training sites, and for a training site the anchor comes from the line fitted on the other training sites, so the slopes are learned on anchors of the kind used at prediction and nothing of the target site is read beyond its inputs.',
          'Las pendientes γ son mínimos cuadrados ordinarios, sin intercepto, del logaritmo del tamaño centrado por sitio menos el ancla sobre las entradas centradas por sitio, con las voladuras de entrenamiento: un efecto fijo dentro del sitio, al que ninguna diferencia entre sitios puede llegar. El peso w es la única cantidad ajustada. Se elige de una grilla declarada por dejar un sitio fuera dentro de los sitios de entrenamiento de cada pliegue, así que el sitio retenido nunca informa su propio peso. Hay dos formas. Una lee el factor de roca publicado del sitio, una constante del sitio que los predictores ajustados nunca reciben. La otra lee el factor de roca de una recta en el logaritmo del módulo de Young ajustada sobre los sitios de entrenamiento, y para un sitio de entrenamiento el ancla viene de la recta ajustada con los otros sitios de entrenamiento, de modo que las pendientes se aprenden sobre anclas del tipo que se usa al predecir y no se lee nada del sitio objetivo más allá de sus entradas.',
        )}
      </p>
      <p>
        {published
          ? t(
              `Fitted on the whole corpus, the weight is ${f(published.w, 1)}, the slopes on ln X_B and ln H/B are ${f(published.gamma[0])} and ${f(published.gamma[1])}, and the grand mean of the site means is ${f(gm, 3)} m.${transfer?.rock_factor ? ` The rock-factor line of the Young-modulus form is ln A = ${f(transfer.rock_factor.intercept)} + ${f(transfer.rock_factor.slope)} ln E, with E in GPa.` : ''}`,
              `Ajustado sobre todo el corpus, el peso es ${f(published.w, 1)}, las pendientes en ln X_B y ln H/B son ${f(published.gamma[0])} y ${f(published.gamma[1])}, y la media global de las medias de los sitios es ${f(gm, 3)} m.${transfer?.rock_factor ? ` La recta del factor de roca de la forma con módulo de Young es ln A = ${f(transfer.rock_factor.intercept)} + ${f(transfer.rock_factor.slope)} ln E, con E en GPa.` : ''}`,
            )
          : `${notAvailable()}: ${t('the fitted arm is not in the models file that loads', 'el predictor ajustado no está en el archivo de modelos que se carga')}.`}
      </p>
      <div className="fr-scroll-x">
        <table className="fr-table">
          <thead>
            <tr>
              <th>{t('form', 'forma')}</th>
              <th>{t('its score', 'su puntaje')}</th>
              <th>{t('comparator', 'comparador')}</th>
              <th>{t('comparator score', 'puntaje del comparador')}</th>
              <th>{t('difference', 'diferencia')}</th>
              <th>{t('site-resampled 90 percent interval', 'intervalo 90 por ciento por remuestreo de sitios')}</th>
              <th>{t('verdict', 'veredicto')}</th>
              <th>{t('without the twin: its score', 'sin el gemelo: su puntaje')}</th>
              <th>{t('without the twin: comparator', 'sin el gemelo: comparador')}</th>
            </tr>
          </thead>
          <tbody>
            {verdicts.map(({ arm, v }) => (
              <tr key={arm}>
                <td>{label(arm, lang)}</td>
                {v ? (
                  <>
                    <td>{f(v.score)}</td>
                    <td>{label(v.comparator, lang)}</td>
                    <td>{f(v.comparator_score)}</td>
                    <td>{f(v.difference)}</td>
                    <td>{iv(v.interval_90, 2, es)}</td>
                    <td>{v.verdict_label[lang]}</td>
                    <td>{f(twin(arm))}</td>
                    <td>{f(comparatorTwin(v))}</td>
                  </>
                ) : (
                  <td colSpan={8}>{notAvailable()}</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        {t(
          'The criterion was written after the exploration that found the method, and says so; a threshold met on test sites chosen by looking at them would prove nothing, so its guard is the protocol: the weight is chosen inside the training sites, and the run with the twin of the held-out site removed from training is the harder test. Reocin and Reocin-UG are two views of one deposit, and when one is held out the other normally stays in training.',
          'El criterio se escribió después de la exploración que encontró el método, y lo dice; un umbral cumplido sobre sitios de prueba elegidos mirándolos no probaría nada, así que su resguardo es el protocolo: el peso se elige dentro de los sitios de entrenamiento, y la corrida con el gemelo del sitio retenido fuera del entrenamiento es la prueba más dura. Reocin y Reocin-UG son dos vistas de un mismo yacimiento, y cuando uno se retiene el otro normalmente queda en el entrenamiento.',
        )}
      </p>
      <p>
        {t(
          'Where it breaks: Miami publishes no hole diameter, so the anchor cannot be computed and both forms abstain there. With ten sites the weight is chosen on nine at a time and the intervals of the gain are wide, so the sign of the gain is better established than its size. The within-site slopes describe how these mines adapted their designs, not a causal response to a design change: inside the range of the corpus a planned change moves the prediction along γ, and outside it nothing in the data speaks. In the browser the method needs the planned designs of the site, and with none it centres the design on itself, which sets the within-site term to zero.',
          'Dónde falla: Miami no publica el diámetro de perforación, así que no se puede calcular el ancla y ambas formas se abstienen allí. Con diez sitios el peso se elige sobre nueve a la vez y los intervalos de la ganancia son anchos, así que el signo de la ganancia está mejor establecido que su tamaño. Las pendientes dentro del sitio describen cómo estas minas adaptaron sus diseños, no una respuesta causal a un cambio de diseño: dentro del rango del corpus un cambio planificado mueve la predicción a lo largo de γ, y fuera de él nada en los datos habla. En el navegador el método necesita los diseños planificados del sitio, y sin ellos centra el diseño en sí mismo, lo que deja en cero el término dentro del sitio.',
        )}
      </p>
      <p>
        {t(
          'A mine that has fired and measured k blasts knows more than its inputs. The method moves the level of the site by an empirical-Bayes shift of the log errors of the revealed blasts, measured minus predicted, with the design mean of the site taken over the revealed and the planned blasts together. The revealed blasts never enter the fit.',
          'Una mina que ha disparado y medido k voladuras sabe más que sus entradas. El método mueve el nivel del sitio con un desplazamiento de Bayes empírico de los errores logarítmicos de las voladuras reveladas, medido menos predicho, tomando la media de diseño del sitio sobre las voladuras reveladas y las planificadas juntas. Las voladuras reveladas nunca entran en el ajuste.',
        )}
      </p>
      <Equation
        tex={String.raw`\delta=\bar e\,\frac{k/\sigma^{2}}{k/\sigma^{2}+1/\tau^{2}},\qquad \hat x_{50,i}=\min\!\big(\hat x^{(0)}_{50,i}\,e^{\delta},\ X_{B,i}\big)`}
        caption={t(
          'The calibration: ē is the mean of the log errors of the k revealed blasts; τ² is the variance between sites of the mean inner held-out error at the chosen weight (how far the level of a new site can sit from the prediction) and σ² the variance of a blast around the mean error of its site, both from the same inner leave-one-site-out that chose w. The calibrated size is capped at the in-situ block.',
          'La calibración: ē es la media de los errores logarítmicos de las k voladuras reveladas; τ² es la varianza entre sitios del error medio retenido interno con el peso elegido (cuánto puede alejarse de la predicción el nivel de un sitio nuevo) y σ² la varianza de una voladura en torno al error medio de su sitio, ambas del mismo dejar-un-sitio-fuera interno que eligió w. El tamaño calibrado se limita al bloque in situ.',
        )}
      />
      <p>
        {spread
          ? t(
              `How fast the level follows the revealed blasts is set by those two variances. For the form with the predicted rock factor, fitted on the whole corpus, τ² is ${f(spread.tau2)} and σ² is ${f(spread.sig2)}: the sites differ far more than the blasts of one site do. The weight on the mean error, kτ²/(kτ² + σ²), is therefore already ${f(calibrationWeight(spread, 1), 2)} with one blast revealed, and ${f(calibrationWeight(spread, 5), 2)} with five. One blast moves the level most of the way to its own error, including whatever was particular to that blast, and the next four mostly average that part out.`,
              `La rapidez con que el nivel sigue a las voladuras reveladas la fijan esas dos varianzas. Para la forma con el factor de roca predicho, ajustada sobre todo el corpus, τ² es ${f(spread.tau2)} y σ² es ${f(spread.sig2)}: los sitios difieren mucho más que las voladuras de un mismo sitio. Por eso el peso sobre el error medio, kτ²/(kτ² + σ²), ya es ${f(calibrationWeight(spread, 1), 2)} con una voladura revelada, y ${f(calibrationWeight(spread, 5), 2)} con cinco. Una sola voladura mueve el nivel la mayor parte del camino hacia su propio error, incluido lo que esa voladura tuviera de particular, y las cuatro siguientes sobre todo promedian esa parte.`,
            )
          : notAvailable()}
      </p>
      {b ? <Calibration b={b} /> : <p>{notAvailable()}</p>}
      <Callout
        variant={embedded && !last ? 'note' : 'honest'}
        title={t('What the evidence supports and what it does not', 'Qué sostiene la evidencia y qué no')}
      >
        {verdicts.every(({ v }) => v)
          ? t(
              `The form that reads the site’s published rock factor is ${verdicts[0].v!.verdict_label.en} and the form that predicts the factor from Young’s modulus is ${verdicts[1].v!.verdict_label.en}: the second clears the margin but its interval includes zero. The first reads a constant of the target site that the fitted arms never get, so its comparison with them is not between equals; its fair comparator is the capped Kuznetsov equation, which reads the same constant. Neither verdict is a claim for a deposit with no twin in training beyond what the run without the twin shows.`,
              `La forma que lee el factor de roca publicado del sitio queda ${verdicts[0].v!.verdict_label.es} y la forma que predice el factor desde el módulo de Young queda ${verdicts[1].v!.verdict_label.es}: la segunda supera el margen pero su intervalo incluye el cero. La primera lee una constante del sitio objetivo que los predictores ajustados nunca reciben, así que su comparación con ellos no es entre iguales; su comparador justo es la ecuación de Kuznetsov limitada, que lee la misma constante. Ningún veredicto es una afirmación para un yacimiento sin gemelo en el entrenamiento más allá de lo que muestra la corrida sin el gemelo.`,
            )
          : `${notAvailable()}: ${t('the benchmark carries no verdict for the shrunk anchor', 'el benchmark no trae un veredicto para el ancla contraída')}.`}
      </Callout>
    </Part>
  );
}

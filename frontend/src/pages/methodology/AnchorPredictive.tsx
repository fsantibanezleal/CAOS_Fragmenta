/**
 * The censored predictive of the three shrunk Kuznetsov anchors, the sixth method this product proposes (engine 0.8.0): a Student-t
 * distribution of the log of the mean size centred on the log of the anchor's point and censored at the in-situ block size. The
 * variance parts and the degrees of freedom come from the fitted document of the corpus models file, the scale and the degrees of
 * freedom of a blast with and without a hole diameter are computed here from them with the browser's own port of the engine, and the
 * outcome, the comparator, the coverage by number of revealed blasts and the limits come from the committed benchmark. One `method`
 * section of the pooling topic.
 */

import { Callout, Cite, Equation, useShellLang } from '@fasl-work/caos-app-shell';

import { SECTION_REFS } from '../../data/citations';
import { predictiveScaleAndDf } from '../../engine/studentT';
import { f } from '../../lib/facts';
import { notAvailable } from '../../lib/format';
import { PREDICTIVE_ARM, PREDICTIVE_ID, shotRows, siteCoverage } from '../../lib/predictive';
import { PredictiveVerdict } from '../benchmark/PredictiveVerdict';
import { label } from '../benchmark/shared';
import { Part, type PartProps } from './Part';
import { exportedArm, type TopicData } from './shared';

export default function AnchorPredictive({ b, corpus, embedded, last }: TopicData & PartProps) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = (en: string, sp: string) => (es ? sp : en);
  const fitted = exportedArm(corpus, PREDICTIVE_ARM, 'shrunk-anchor');
  const parameters = fitted?.predictive ?? null;
  const withDiameter = parameters ? predictiveScaleAndDf(parameters, false) : null;
  const without = parameters ? predictiveScaleAndDf(parameters, true) : null;
  const verdict = b?.verdict.proposed_methods?.[PREDICTIVE_ID];
  const ext = b?.extensions?.anchor_predictive ?? null;
  const rows = ext ? shotRows(ext) : [];
  const sites = b ? siteCoverage(b) : null;
  const floor = verdict && 'clauses' in verdict ? verdict.clauses.coverage_floor_k0_and_k3.floor : null;
  const low = sites && floor !== null ? sites.filter((s) => s.share < floor) : [];
  return (
    <Part
      embedded={embedded}
      title={{ en: 'The censored predictive of the shrunk anchors', es: 'El predictivo censurado de las anclas contraídas' }}
      refs={SECTION_REFS['m-predictive']}
    >
      <p>
        {t(
          'The three shrunk anchors give a size in metres. A planner needs to know how far the measured size can sit from it, and the anchors’ own fit already holds the two spreads that answer it: the fit predicts every training site from the other sites in an inner leave-one-site-out, so the errors it collects are out-of-site errors. The variance of the sites’ mean errors, τ², is how far a new site’s level can sit from the prediction, and the variance of a blast’s error around its site’s mean error, σ², is the scatter inside a site. The predictive distribution of the log of the mean size is built from those two, and from nothing else measured.',
          'Las tres anclas contraídas dan un tamaño en metros. Quien planifica necesita saber cuánto puede alejarse de él el tamaño medido, y el propio ajuste de las anclas ya tiene las dos dispersiones que lo responden: el ajuste predice cada sitio de entrenamiento desde los otros en un dejar-un-sitio-fuera interno, así que los errores que reúne son errores fuera del sitio. La varianza de los errores medios de los sitios, τ², es cuánto puede alejarse el nivel de un sitio nuevo de la predicción, y la varianza del error de una voladura alrededor del error medio de su sitio, σ², es la dispersión dentro de un sitio. El predictivo del logaritmo del tamaño medio se construye con esas dos, y con nada más que se haya medido.',
        )}{' '}
        <Cite id="gneiting2007" />
      </p>
      <Equation
        tex={String.raw`Y=\min\!\big(c+s\,T_\nu,\ \ln X_B\big),\qquad s^2=v_k+\frac{\tau^2}{S}+\sigma^2,\qquad v_0=\tau^2+\mathbb 1[\text{no diameter}]\,\upsilon^2`}
        caption={t(
          'c is the log of the anchor’s point (shifted by the calibration after k revealed blasts), T_ν a standard Student-t, X_B the in-situ block size, S the number of training sites. The scale squared is the part of the site’s level (v_k plus the uncertainty τ²/S of the arm’s own level) plus σ². The imputation variance υ² enters only for a blast without a published hole diameter, on the imputed anchor: the variance, over the sites that publish one, of the half log diameter that arm puts in its place.',
          'c es el logaritmo del punto del ancla (desplazado por la calibración tras k voladuras reveladas), T_ν una t de Student estándar, X_B el tamaño de bloque in situ, S el número de sitios de entrenamiento. La escala al cuadrado es la parte del nivel del sitio (v_k más la incertidumbre τ²/S del nivel del propio predictor) más σ². La varianza de imputación υ² entra solo en una voladura sin diámetro de barreno publicado, en el ancla con diámetro imputado: la varianza, sobre los sitios que publican uno, de la mitad del logaritmo del diámetro que ese predictor pone en su lugar.',
        )}
      />
      <p>
        {t(
          'The degrees of freedom are not rounded and not borrowed from the number of sites alone. The scale squared is a sum of two variance estimates, one on S − 1 degrees of freedom (the sites) and one on N − S (the blasts around their sites), and the Welch and Satterthwaite formula gives the degrees of freedom of such a sum:',
          'Los grados de libertad no se redondean ni se toman solo del número de sitios. La escala al cuadrado es una suma de dos estimaciones de varianza, una con S − 1 grados de libertad (los sitios) y otra con N − S (las voladuras alrededor de sus sitios), y la fórmula de Welch y Satterthwaite da los grados de libertad de una suma así:',
        )}{' '}
        <Cite id="satterthwaite1946" />
      </p>
      <Equation
        tex={String.raw`\nu=\frac{s^4}{\dfrac{(v_k+\tau^2/S)^2}{S-1}+\dfrac{\sigma^4}{N-S}}\ \ge 1`}
        caption={t(
          'A real number floored at one. It depends on the number of revealed blasts and on whether the diameter is imputed, because both change v_k.',
          'Un número real con piso en uno. Depende del número de voladuras reveladas y de si el diámetro está imputado, porque ambos cambian v_k.',
        )}
      />
      <p>
        {t(
          'This formula was chosen after the criterion below was written, by comparing it with ν = S − 1 (the sites alone) on the corpus: with three revealed blasts S − 1 covers 0.96 of the blasts at the 0.90 level, and this formula 0.93 to 0.94 with narrower intervals and the same score. The choice decides the first clause of the criterion at the declared seed: the upper end of the plain run’s interval is −0.0003 with ν = S − 1, which would read supported, and +0.0007 with this formula, which reads refuted. The formula was kept for its calibration although it turns the outcome against the method.',
          'Esta fórmula se eligió después de escribir el criterio de más abajo, comparándola con ν = S − 1 (solo los sitios) en el corpus: con tres voladuras reveladas S − 1 cubre 0,96 de las voladuras al nivel 0,90, y esta fórmula de 0,93 a 0,94, con intervalos más angostos y el mismo puntaje. La elección decide la primera cláusula del criterio en la semilla declarada: el extremo superior del intervalo de la corrida simple es −0,0003 con ν = S − 1, que se leería sostenido, y +0,0007 con esta fórmula, que se lee refutado. La fórmula se mantuvo por su calibración aunque vuelve el resultado en contra del método.',
        )}
      </p>
      <p>
        {t(
          'The median of Y is the log of the point of the anchor, at every number of revealed blasts: the distribution is centred on the point and the censoring only moves the mass above the block into an atom at the block, so the interval and the point cannot disagree, and the page that serves the interval never moves a point. The probability of the atom is the share of the distribution above the block, one half where the point itself is capped. The 90 percent interval is the 5th and the 95th percentile of Y, and its upper end is at most the block size.',
          'La mediana de Y es el logaritmo del punto del ancla, con cualquier número de voladuras reveladas: la distribución está centrada en el punto y el censurado solo lleva la masa sobre el bloque a un átomo en el bloque, así que el intervalo y el punto no pueden discrepar, y la página que sirve el intervalo nunca mueve un punto. La probabilidad del átomo es la parte de la distribución sobre el bloque, la mitad donde el propio punto está topado. El intervalo de 90 por ciento es el percentil 5 y el 95 de Y, y su extremo superior es a lo sumo el tamaño de bloque.',
        )}
      </p>
      <p>
        {parameters && withDiameter && without
          ? t(
              `Fitted on the whole corpus the imputed anchor has τ² = ${f(parameters.tau2, 4)}, σ² = ${f(parameters.sig2, 4)}, S = ${parameters.n_sites} sites, N = ${parameters.n_rows} rows and an imputation variance of ${f(parameters.imputed_var, 4)}. With no blast revealed, a blast with a published hole diameter has a scale of ${f(withDiameter.scale, 3)} and ${f(withDiameter.df, 1)} degrees of freedom, and one without it ${f(without.scale, 3)} and ${f(without.df, 1)}: the interval of the second is wider by the imputation variance. The browser computes both with a port of the engine’s Student-t, tested against tables the engine wrote.`,
              `Ajustado sobre todo el corpus, el ancla con diámetro imputado tiene τ² = ${f(parameters.tau2, 4)}, σ² = ${f(parameters.sig2, 4)}, S = ${parameters.n_sites} sitios, N = ${parameters.n_rows} filas y una varianza de imputación de ${f(parameters.imputed_var, 4)}. Sin ninguna voladura revelada, una voladura con diámetro de barreno publicado tiene una escala de ${f(withDiameter.scale, 3)} y ${f(withDiameter.df, 1)} grados de libertad, y una sin él ${f(without.scale, 3)} y ${f(without.df, 1)}: el intervalo del segundo es más ancho por la varianza de imputación. El navegador calcula ambos con un port de la t de Student del motor, probado contra tablas que escribió el motor.`,
            )
          : `${notAvailable()}: ${t('the fitted arm carries no predictive object in the models file that loads', 'el predictor ajustado no trae objeto predictivo en el archivo de modelos que se carga')}.`}
      </p>
      {b ? <PredictiveVerdict b={b} /> : <p>{notAvailable()}</p>}
      <p>
        {t(
          'The criterion was written after the exploration that found the predictive, and says so; its guard is that the comparator is chosen by a rule and not by name: the arm with the lowest mean continuous ranked probability score among those that answer every blast with a distribution, are fitted on the training rows only and are not methods of this product. The score is the continuous ranked probability score of the log of the mean size, a proper score for a distribution, integrated on the quantile function so that the atom at the block is scored exactly.',
          'El criterio se escribió después de la exploración que encontró el predictivo, y lo dice; su resguardo es que el comparador lo elige una regla y no un nombre: el predictor de menor puntaje de probabilidad ordenada continua medio entre los que responden a todas las voladuras con una distribución, están ajustados solo con las filas de entrenamiento y no son métodos de este producto. El puntaje es el de probabilidad ordenada continua del logaritmo del tamaño medio, un puntaje propio para una distribución, integrado sobre la función cuantil para que el átomo en el bloque se puntúe exactamente.',
        )}
      </p>
      <Callout
        variant={embedded && !last ? 'note' : 'honest'}
        title={t('What the evidence supports and what it does not', 'Qué sostiene la evidencia y qué no')}
      >
        {verdict && 'statement' in verdict
          ? t(
              `The outcome on the declared criterion is ${verdict.verdict_label.en} against ${label(verdict.comparator, 'en')}, chosen by the engine's rule. ${verdict.clauses.crps_margin_and_interval_both_runs.passes ? 'The first clause holds.' : `The first clause fails: the difference of ${f(verdict.difference, 4)} ${verdict.clauses.crps_margin_and_interval_both_runs.margin_passes ? 'clears' : 'does not clear'} the margin, and the upper ends of its site-resampled intervals are ${f(verdict.interval_90[1], 4)} in the plain run and ${f(verdict.clauses.crps_margin_and_interval_both_runs.twin_high, 4)} with the twin removed, where both must be below zero, so the claim that the distribution beats the best learned one is not established with ${parameters ? parameters.n_sites : 'a few'} sites.`} ${rows.length ? `The coverage is ${f(rows[0].coverage)} with no blast revealed and ${f(rows.find((r) => r.k === 3)?.coverage)} with three, above the floor, and the intervals are wider than they need to be once blasts are revealed.` : ''} ${low.length ? `The pooled coverage hides ${low.map((s) => `${s.site} (${s.inside} of ${s.n} blasts inside)`).join(' and ')}: a mine whose level the anchor misses is mispriced by the point and by the interval together.` : ''} The variance parts are estimated from ${parameters ? `${parameters.n_sites}` : 'a few'} sites and the intervals say nothing about a mine unlike the corpus.`,
              `El resultado según el criterio declarado es ${verdict.verdict_label.es} frente a ${label(verdict.comparator, 'es')}, elegido por la regla del motor. ${verdict.clauses.crps_margin_and_interval_both_runs.passes ? 'La primera cláusula se cumple.' : `La primera cláusula falla: la diferencia de ${f(verdict.difference, 4)} ${verdict.clauses.crps_margin_and_interval_both_runs.margin_passes ? 'supera' : 'no supera'} el margen, y los extremos superiores de sus intervalos por remuestreo de sitios son ${f(verdict.interval_90[1], 4)} en la corrida simple y ${f(verdict.clauses.crps_margin_and_interval_both_runs.twin_high, 4)} sin el gemelo, cuando ambos deben estar bajo cero, así que no queda establecido que la distribución supere a la mejor aprendida con ${parameters ? parameters.n_sites : 'unos pocos'} sitios.`} ${rows.length ? `La cobertura es ${f(rows[0].coverage)} sin ninguna voladura revelada y ${f(rows.find((r) => r.k === 3)?.coverage)} con tres, sobre el piso, y los intervalos son más anchos de lo necesario una vez reveladas voladuras.` : ''} ${low.length ? `La cobertura agrupada oculta a ${low.map((s) => `${s.site} (${s.inside} de ${s.n} voladuras dentro)`).join(' y ')}: una mina cuyo nivel el ancla no acierta queda mal valuada por el punto y por el intervalo a la vez.` : ''} Las partes de la varianza se estiman con ${parameters ? `${parameters.n_sites}` : 'unos pocos'} sitios y los intervalos no dicen nada de una mina distinta del corpus.`,
            )
          : `${notAvailable()}: ${t('the benchmark carries no outcome for the censored predictive', 'el benchmark no trae un resultado para el predictivo censurado')}.`}
      </Callout>
    </Part>
  );
}

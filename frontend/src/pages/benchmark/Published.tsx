/**
 * Topic 3, the published reproductions: three published models and a null on the paper's own hold-out, where the classical
 * equation stands beside the learned ones on the same twelve rows (area `comparison`); and how robust the published network is
 * to its seed and to its hidden width (area `robustness`). The width sweep keeps its `data-width-sweep` declaration, which the
 * product browser gate reads on this topic. Third (area `comparison`), the two published models fitted on sieved blasts:
 * what the corpus lacks for them, the five external sites, their scores and a parity panel per variant, every number read
 * from the benchmark's `published_sieved`.
 */

import { Callout, Cite, DocSection, Equation, useShellLang } from '@fasl-work/caos-app-shell';
import { Link } from 'react-router';

import { SECTION_REFS } from '../../data/citations';
import { inputLabel, MODEL_LABEL, SIEVED_KEYS, type ModelId } from '../../engine/sieved';
import { formatSize } from '../../lib/artifacts';
import type { BenchmarkArtifact, GroupedArmBlock, PublishedSieved, ReproductionBlock } from '../../lib/contract.types';
import { f } from '../../lib/facts';
import { notAvailable, num } from '../../lib/format';
import { topicPath } from '../../lib/topic';
import { Lines, ParityPlot, type LineSpec, type ParityPoint } from '../../viz/plots';
import { BarsFigure } from '../../viz/figures/benchmark';
import { tr, type TopicData } from './shared';

/** The published network's hidden width: the source's own selection, reproduced, and every width held out by site. */
function WidthSweep({ es, b }: { es: boolean; b: BenchmarkArtifact }) {
  const t = tr(es);
  const ws = b.network_width_sweep;
  const held = ws.leave_one_site_out.filter((row) => !row.published);
  const pub = ws.leave_one_site_out.find((row) => row.published);
  const nullScore = (b.protocols['leave-one-site-out'].arms.null as GroupedArmBlock).r2_identity;
  const series: LineSpec[] = [
    { id: 'all', label: t('every blast', 'cada voladura'), values: held.map((row) => row.supports.all.r2_identity) },
    { id: 'geometry', label: t('with geometry', 'con geometría'), values: held.map((row) => row.supports.geometry.r2_identity) },
    {
      id: 'published',
      label: es ? `par publicado (${ws.published_widths['1']} y ${ws.published_widths['2']})` : `published pair (${ws.published_widths['1']} and ${ws.published_widths['2']})`,
      values: held.map(() => pub?.supports.all.r2_identity ?? null),
      dashed: true,
    },
    { id: 'null', label: t('null: the training mean', 'nulo: la media de entrenamiento'), values: held.map(() => nullScore), dashed: true },
  ];
  const groups: [string, string][] = [
    ['1', t('1, high modulus', '1, módulo alto')],
    ['2', t('2, low modulus', '2, módulo bajo')],
  ];
  return (
    <div data-width-sweep={held.length}>
      <h3>{t('The width of the hidden layer', 'El ancho de la capa oculta')}</h3>
      <p>
        {t(
          `The source swept ${ws.widths[0]} to ${ws.widths[ws.widths.length - 1]} hidden units, ${ws.n_simulations} simulations each, and chose each group's width on its own hold-out. The same procedure, reproduced, does not land on the published widths; and held out by site no width explains any variance or does better than the null, which predicts the training mean.`,
          `La fuente barrió de ${ws.widths[0]} a ${ws.widths[ws.widths.length - 1]} unidades ocultas, ${ws.n_simulations} simulaciones cada una, y eligió el ancho de cada grupo sobre su propio conjunto de validación. El mismo procedimiento, reproducido, no cae en los anchos publicados; y con el sitio excluido ningún ancho explica varianza alguna ni supera al nulo, que predice la media de entrenamiento.`,
        )}
      </p>
      <Lines
        x={held.map((row) => row.hidden['1'])}
        series={series}
        xLabel={t('hidden units, the same in both groups', 'unidades ocultas, igual en ambos grupos')}
        yLabel={t('variance explained, site held out', 'varianza explicada, sitio excluido')}
        height={240}
        zeroLine
        xFormat={{ decimals: 0, grouping: false }}
        xTicks={held.map((row) => ({ value: row.hidden['1'], label: { en: String(Math.round(row.hidden['1'])), es: String(Math.round(row.hidden['1'])) } }))}
        solo
        valueText={(v) => f(v)}
      />
      <table className="fr-table">
        <thead>
          <tr>
            <th>{t('group', 'grupo')}</th>
            <th>{t('published', 'publicado')}</th>
            <th>{t('reproduced', 'reproducido')}</th>
            <th>{t('RMSE at the reproduced width, cm', 'RMSE en el reproducido, cm')}</th>
            <th>{t('RMSE at the published width, cm', 'RMSE en el publicado, cm')}</th>
          </tr>
        </thead>
        <tbody>
          {groups.map(([g, name]) => {
            const e = ws.published_protocol[g];
            const atPublished = e.table.find((row) => row.hidden === e.published_optimum)?.rmse ?? null;
            return (
              <tr key={g}>
                <td>{name}</td>
                <td>{e.published_optimum}</td>
                <td>{e.best_hidden}</td>
                <td>{num(e.best_rmse * 100, 1)}</td>
                <td>{atPublished === null ? notAvailable() : num(atPublished * 100, 1)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** A site's name as a reader writes it: the artifact's identifier with its words apart. */
export const siteName = (id: string) => id.replace(/([a-z])([A-Z0-9])/g, '$1 $2');

/** The artifact states how each site was sized in English; its Spanish wording is keyed by that exact text. */
const SIZING_ES: Record<string, string> = {
  'whole muckpile sieved': 'todo el material volado tamizado',
  'a quarter of each pile sieved': 'un cuarto de cada pila tamizado',
  'in-pit sorting with laboratory sieving of the fines': 'clasificación en la cantera y tamizado de laboratorio de los finos',
  'belt-scale mass balance below 120 mm with image analysis above': 'balance de masa con pesómetro de correa bajo 120 mm y análisis de imágenes sobre ese tamaño',
  'mobile screen and laboratory sieving below 120 mm with image analysis above': 'harnero móvil y tamizado de laboratorio bajo 120 mm y análisis de imágenes sobre ese tamaño',
};

type SievedArm = PublishedSieved['arms'][number];

const modelId = (arm: SievedArm) => (arm.variant ?? 'xp-frag') as ModelId;

/** An input's name inside a sentence: first letter lower case, a name such as P-wave or Young's kept. */
const inSentence = (label: string) => (/^(P-|Young)/.test(label) ? label : label.charAt(0).toLowerCase() + label.slice(1));

/**
 * Why a model abstains on a site, in words: the inputs its blasts' reasons name (their union, keys matched as whole words),
 * and in full any reason that names no input.
 */
function abstention(site: SievedArm['sites'][number], lang: 'en' | 'es'): string {
  const lacking = new Set<string>();
  const others = new Set<string>();
  for (const blast of site.blasts) {
    const reason = blast.x50_predicted_m === null ? blast.reason?.[lang] : undefined;
    if (!reason) continue;
    const named = SIEVED_KEYS.filter((key) => new RegExp(`(?<![A-Za-z0-9_])${key}(?![A-Za-z0-9_])`).test(reason));
    if (named.length) named.forEach((key) => lacking.add(key));
    else others.add(reason);
  }
  const verb = lang === 'es' ? 'se abstiene' : 'abstains';
  const names = SIEVED_KEYS.filter((key) => lacking.has(key)).map((key) => inSentence(inputLabel(key)[lang]));
  const parts = [...(names.length ? [`${lang === 'es' ? 'le falta' : 'lacks'}: ${names.join(', ')}`] : []), ...others];
  if (!parts.length) return `${verb}: ${notAvailable()}`;
  return `${verb}${names.length ? ', ' : ': '}${parts.join('. ')}`;
}

/** One model's blasts with a prediction, as the points of a parity panel. */
const parityPoints = (arm: SievedArm): ParityPoint[] =>
  arm.sites.flatMap((site) =>
    site.blasts.flatMap((blast) =>
      blast.x50_predicted_m === null ? [] : [{ blastId: blast.blast_id, site: siteName(site.site), measuredM: blast.x50_measured_m, predictedM: blast.x50_predicted_m }],
    ),
  );

/** The two published models fitted on sieved blasts, on the five external sites whose fines were counted. */
function SievedBlasts({ es, s, ownArms }: { es: boolean; s: PublishedSieved; ownArms: boolean }) {
  const t = tr(es);
  const lang = es ? 'es' : 'en';
  const fan = s.arms.filter((a) => a.variant !== null);
  const xp = s.arms.find((a) => a.variant === null) as SievedArm;
  const keys = [...new Set(s.arms.flatMap((a) => Object.keys(a.corpus.missing_inputs)))];
  const missing = (arm: SievedArm, key: string) => {
    const n = arm.corpus.missing_inputs[key];
    return n === undefined ? t('not read', 'no la lee') : t(`${n} of ${arm.corpus.n}`, `${n} de ${arm.corpus.n}`);
  };
  const fanInFit = fan.every((a) => a.sites.every((x) => x.in_fit));
  const fanAnswers = s.sites.filter((site) => fan.every((a) => (a.sites.find((x) => x.site === site.site)?.predicted ?? 0) > 0)).map((site) => siteName(site.site));
  const fanSilent = fanAnswers.length < s.sites.length;
  const outOfSample = xp.sites.filter((x) => !x.in_fit && x.mae_log !== null);
  const nullAt = (site: string) => s.null.sites.find((x) => x.site === site)?.mae_log;
  const cell = (site: SievedArm['sites'][number]) => {
    if (!site.predicted || site.mae_log === null) {
      return (
        <td key={site.site} style={{ overflowWrap: 'anywhere' }}>
          {abstention(site, lang)}
        </td>
      );
    }
    return (
      <td key={site.site}>
        {f(site.mae_log)}
        {site.predicted < site.n ? ` (${site.predicted} ${t('of', 'de')} ${site.n})` : null}{' '}
        {site.in_fit ? <span className="fr-badge">{t('in fit', 'en el ajuste')}</span> : null}
      </td>
    );
  };
  return (
    <>
      <p>
        {t(
          `The fan size-energy model and xP-frag read, beside the burden, spacing and bench height, the joint spacing and orientation of the rock, its wave velocity and compressive strength, the delay between holes, the powder factor and the explosive energy. The fan model answers ${fan[0].corpus.predicted} of the ${fan[0].corpus.n} corpus blasts and xP-frag ${xp.corpus.predicted}. The table counts, for each input, the corpus blasts that lack it.`,
          `El modelo de abanico tamaño-energía y xP-frag leen, además del bordo, el espaciamiento y la altura de banco, el espaciamiento y la orientación de las juntas de la roca, su velocidad de onda y resistencia a la compresión, el retardo entre barrenos, el factor de carga y la energía del explosivo. El modelo de abanico responde ${fan[0].corpus.predicted} de las ${fan[0].corpus.n} voladuras del corpus y xP-frag ${xp.corpus.predicted}. La tabla cuenta, por cada entrada, las voladuras del corpus que no la tienen.`,
        )}{' '}
        <Cite id="sanchidrian2023" />{' '}
        <Cite id="sanchidrian2017" />
      </p>
      <table className="fr-table" data-table="sieved-gaps">
        <thead>
          <tr>
            <th>{t('input the corpus lacks', 'entrada que falta en el corpus')}</th>
            <th>{t('fan model, three variants', 'modelo de abanico, tres variantes')}</th>
            <th>xP-frag</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((key) => (
            <tr key={key}>
              <td>{inputLabel(key)[lang]}</td>
              <td>{missing(fan[0], key)}</td>
              <td>{missing(xp, key)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fr-fine">
        {t(
          'The corpus prints its blast geometry only as ratios (spacing to burden, bench height to burden, burden to hole diameter, stemming to burden), so the burden, spacing and bench height in metres that the two models read count as missing. Beyond Young’s modulus, which the corpus carries, no corpus row holds the joint, wave-velocity, strength, delay or explosive-energy inputs, and the engine does not take the corpus’s powder factor column in place of the powder factor either model reads.',
          'El corpus imprime la geometría de sus voladuras solo como razones (espaciamiento sobre bordo, altura de banco sobre bordo, bordo sobre diámetro del barreno, taco sobre bordo), así que el bordo, el espaciamiento y la altura de banco en metros que leen los dos modelos cuentan como faltantes. Fuera del módulo de Young, que el corpus sí trae, ninguna fila del corpus tiene las entradas de juntas, velocidad de onda, resistencia, retardo o energía del explosivo, y el motor no usa la columna de factor de carga del corpus en lugar del factor de carga que lee cada modelo.',
        )}
      </p>
      <h3>{t('Five sites whose fines were counted', 'Cinco sitios con los finos contados')}</h3>
      <table className="fr-table" data-table="sieved-sites" data-sieved-sites={s.sites.length}>
        <thead>
          <tr>
            <th>{t('site', 'sitio')}</th>
            <th>{t('blasts', 'voladuras')}</th>
            <th>{t('how the fragments were sized', 'cómo se midieron los fragmentos')}</th>
            <th>{t('source and licence', 'fuente y licencia')}</th>
          </tr>
        </thead>
        <tbody>
          {s.sites.map((site) => (
            <tr key={site.site}>
              <td>{siteName(site.site)}</td>
              <td>{site.n}</td>
              <td>{es ? (SIZING_ES[site.measurement] ?? site.measurement) : site.measurement}</td>
              <td style={{ overflowWrap: 'anywhere' }}>
                <a href={`https://doi.org/${site.doi}`} target="_blank" rel="noreferrer">{site.doi}</a>, <span translate="no">{site.licence}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>{t('Mean absolute log error of x50', 'Error logarítmico absoluto medio de x50')}</h3>
      <div className="fr-scroll-x">
        <table className="fr-table fr-table-wide" data-table="sieved-scores" data-sieved-sites={s.sites.length} data-sieved-models={s.arms.length}>
          <thead>
            <tr>
              <th>{t('model', 'modelo')}</th>
              {s.sites.map((site) => (
                <th key={site.site}>{siteName(site.site)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {s.arms.map((arm) => (
              <tr key={modelId(arm)}>
                <td>{MODEL_LABEL[modelId(arm)][lang]}</td>
                {arm.sites.map((site) => cell(site))}
              </tr>
            ))}
            <tr className="fr-row-null">
              <td>{t('null: the corpus mean size', 'nulo: el tamaño medio del corpus')}</td>
              {s.null.sites.map((site) => (
                <td key={site.site}>{f(site.mae_log)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        {fanInFit && fanAnswers.length
          ? t(
              `The fan model was fitted on all five sites and answers ${fanAnswers.join(' and ')}${fanSilent ? '; the sources of the others do not print every input it reads' : ''}. Its errors there show that the engine reproduces the published model, not that it transfers.`,
              `El modelo de abanico se ajustó sobre los cinco sitios y responde en ${fanAnswers.join(' y ')}${fanSilent ? '; las fuentes de los demás no imprimen todas las entradas que lee' : ''}. Sus errores allí muestran que el motor reproduce el modelo publicado, no que se transfiera.`,
            )
          : null}{' '}
        {outOfSample.length
          ? t(
              `xP-frag was not fitted on El Aljibe, the only out-of-sample test of a published sieve-fitted model here: it scores ${outOfSample.map((x) => `${f(x.mae_log)} at ${siteName(x.site)}`).join(' and ')}, where the corpus-mean null scores ${outOfSample.map((x) => f(nullAt(x.site))).join(' and ')}.`,
              `xP-frag no se ajustó sobre El Aljibe, la única prueba fuera de la muestra de un modelo publicado ajustado por tamizado que hay aquí: obtiene ${outOfSample.map((x) => `${f(x.mae_log)} en ${siteName(x.site)}`).join(' y ')}, donde el nulo de la media del corpus obtiene ${outOfSample.map((x) => f(nullAt(x.site))).join(' y ')}.`,
            )
          : null}{' '}
        <Cite id="sanchidrian2023" />
      </p>
      <h3>{t('Predicted against measured mean size', 'Tamaño medio predicho contra medido')}</h3>
      <div data-sieved-parity={s.arms.length} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '0.8rem' }}>
        {s.arms.map((arm) => {
          const points = parityPoints(arm);
          return (
            <div key={modelId(arm)} data-parity-points={points.length} style={{ minWidth: 0 }}>
              <p className="fr-fine">{MODEL_LABEL[modelId(arm)][lang]}</p>
              <ParityPlot points={points} nullMeanM={s.null.x50_m} height={300} />
            </div>
          );
        })}
      </div>
      <p className="fr-fine">
        {t(
          `One panel per variant: each point is a blast the variant answers, on equal axes with the identity line, and the reference line is the corpus-mean null, ${formatSize(s.null.x50_m)}. A variant answers no blast of a site it abstains on. Points of a site the variant was fitted on are in sample, as the table marks.`,
          `Un panel por variante: cada punto es una voladura que la variante responde, en ejes iguales con la recta identidad, y la línea de referencia es el nulo de la media del corpus, ${formatSize(s.null.x50_m)}. Una variante no responde ninguna voladura de un sitio en el que se abstiene. Los puntos de un sitio sobre el que se ajustó la variante están dentro de la muestra, como marca la tabla.`,
        )}
      </p>
      <p>
        {t('To run both models on your own inputs, open the ', 'Para correr ambos modelos con sus propias entradas, abra la ')}
        <Link to="/app">{t('App', 'App')}</Link>
        {t(', Design group, sub-tab Sieve-fitted models.', ', grupo Diseño, subpestaña Modelos de tamizado.')}
      </p>
      {ownArms ? (
        <p data-external="published">
          {t('How the predictors of this product did on these same quarries is in ', 'Cómo les fue a los predictores de este producto en estas mismas canteras está en ')}
          <Link to={topicPath('/benchmark', 'arms')}>{t('Every arm', 'Cada predictor')}</Link>
          {'.'}
        </p>
      ) : null}
      <p className="fr-fine">
        <Cite id="ouchterlony2017" />{' '}
        <Cite id="segarra2018" />{' '}
        <Cite id="sanchidrian2022" />
      </p>
    </>
  );
}

export default function Published({ b }: TopicData) {
  const lang = useShellLang();
  const es = lang === 'es';
  const t = tr(es);
  const arms = b.published_reproduction.published_holdout_arms;
  const without = b.published_reproduction.without_the_leaked_row;
  const order = ['classical', 'regression', 'neural-net', 'null'];
  const names: Record<string, string> = {
    classical: t('Kuz-Ram, as published', 'Kuz-Ram, como se publicó'),
    regression: t('regression, as published', 'regresión, como se publicó'),
    'neural-net': t('neural network, as published', 'red neuronal, como se publicó'),
    null: t('null: the training mean', 'nulo: la media de entrenamiento'),
  };
  const gain = arms.classical?.rmse_m && arms.null?.rmse_m ? 1 - arms.classical.rmse_m / arms.null.rmse_m : null;
  const sweep = b.network_seed_sweep;
  const sorted = [...sweep.r2_identity].filter((v): v is number => v !== null).sort((x, y) => x - y);
  const series: LineSpec[] = [
    { id: 'seeds', label: t('reproduction, per seed', 'reproducción, por semilla'), values: sorted },
    { id: 'published', label: t('published', 'publicado'), values: sorted.map(() => sweep.published), dashed: true },
  ];
  return (
    <>
      <DocSection title={{ en: 'The published hold-outs', es: 'Las validaciones publicadas' }} area="comparison" refs={SECTION_REFS['b-published']}>
        <p>
          {t(
            `The 2012 paper prints, in one table and on the same twelve rows, the predictions of three models. Scored here with a null beside them, the Kuznetsov equation is the worst of the three and improves on the error of predicting a constant by ${gain === null ? notAvailable() : num(gain * 100, 0)} percent. Those twelve rows come from the same sites as the training rows, so this is the validation the literature reports and not a transfer test.`,
            `El artículo de 2012 imprime, en una misma tabla y sobre las mismas doce filas, las predicciones de tres modelos. Puntuadas aquí con un nulo al lado, la ecuación de Kuznetsov es la peor de las tres y mejora en ${gain === null ? notAvailable() : num(gain * 100, 0)} por ciento el error de predecir una constante. Esas doce filas son de los mismos sitios que el entrenamiento, así que esta es la validación que reporta la literatura y no una prueba de transferencia.`,
          )}{' '}
          <Cite id="kulatilake2012" />
        </p>
        <BarsFigure
          rows={order.map((key) => ({
            id: key,
            label: names[key],
            value: arms[key]?.r2_identity ?? 0,
            text: f(arms[key]?.r2_identity),
            tone: key === 'null' ? 'muted' : (arms[key]?.r2_identity ?? 0) > 0.5 ? 'good' : 'accent',
          }))}
          domain={[-0.2, 1]}
          ticks={[0, 0.5, 1]}
          tickText={(v) => num(v, 1)}
          axisLabel={t('variance explained on the twelve published rows', 'varianza explicada en las doce filas publicadas')}
          ariaLabel={t('Variance explained by the three published models and the null on the 2012 hold-out', 'Varianza explicada por los tres modelos publicados y el nulo en la validación de 2012')}
          caption={t(
            'The three models the 2012 paper prints for the same twelve hold-out rows, and a null that predicts the training mean, scored here as variance explained about the identity line. The bar is the score; zero is predicting the mean of the twelve rows.',
            'Los tres modelos que el artículo de 2012 imprime para las mismas doce filas de validación, y un nulo que predice la media de entrenamiento, puntuados aquí como varianza explicada respecto de la recta identidad. La barra es el puntaje; el cero es predecir la media de las doce filas.',
          )}
        />
        <table className="fr-table">
          <thead>
            <tr>
              <th>{t('model', 'modelo')}</th>
              <th>{t('variance explained', 'varianza explicada')}</th>
              <th>{t('squared correlation', 'correlación al cuadrado')}</th>
              <th>RMSE</th>
              <th>MAPE</th>
            </tr>
          </thead>
          <tbody>
            {order.map((key) => (
              <tr key={key} className={key === 'null' ? 'fr-row-null' : ''}>
                <td>{names[key]}</td>
                <td className={(arms[key]?.r2_identity ?? 0) > 0 ? 'fr-ok' : 'fr-bad'}>{f(arms[key]?.r2_identity)}</td>
                <td>{f(arms[key]?.pearson_r2)}</td>
                <td>{formatSize(arms[key]?.rmse_m)}</td>
                <td>{arms[key]?.mape_pct === null || arms[key]?.mape_pct === undefined ? notAvailable() : `${num(arms[key]?.mape_pct, 1)}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Equation
          tex={String.raw`\mathrm{MAPE} = \frac{100}{n}\sum_{i=1}^{n}\frac{\lvert y_i - \hat y_i\rvert}{y_i}, \qquad r^2 = \operatorname{corr}(y, \hat y)^2`}
          caption={t(
            'The two other columns of the table: MAPE is the mean absolute percentage error over the n hold-out rows, with y_i the measured size and ŷ_i the prediction; r² is the squared Pearson correlation between measurements and predictions, which ignores a constant offset and so can exceed the variance explained about the identity line.',
            'Las otras dos columnas de la tabla: MAPE es el error porcentual absoluto medio sobre las n filas de validación, con y_i el tamaño medido y ŷ_i la predicción; r² es la correlación de Pearson al cuadrado entre mediciones y predicciones, que ignora un desplazamiento constante y por eso puede superar la varianza explicada respecto de la recta identidad.',
          )}
        />
        <h3>{t('The published equation, recomputed, beats its own table', 'La ecuación publicada, recalculada, supera a su propia tabla')}</h3>
        <table className="fr-table">
          <thead>
            <tr>
              <th>{t('hold-out', 'conjunto')}</th>
              <th>{t('rows', 'filas')}</th>
              <th>{t('the paper’s table', 'tabla del artículo')}</th>
              <th>{t('recomputed', 'recalculada')}</th>
            </tr>
          </thead>
          <tbody>
            {(['2010', '2012'] as const).map((key) => {
              const block = b.published_reproduction[key] as ReproductionBlock | undefined;
              if (!block) return null;
              return (
                <tr key={key}>
                  <td>{key}</td>
                  <td>{block.n_rows}</td>
                  <td>{f(block.as_published.r2_identity)}</td>
                  <td className="fr-ok">{f(block.recomputed.r2_identity)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <h3>{t('One row in both training and validation', 'Una fila en entrenamiento y en validación')}</h3>
        <p>
          {t(
            'Blast Rc1 appears in the 2010 paper’s training table and in the 2012 paper’s hold-out. Removing it barely moves the learned models and adds a great deal to the Kuznetsov one, because it is that model’s second-worst row.',
            'La voladura Rc1 aparece en la tabla de entrenamiento del artículo de 2010 y en el conjunto de validación del de 2012. Quitarlo apenas mueve los modelos aprendidos y le suma mucho al de Kuznetsov, porque es su segunda peor fila.',
          )}{' '}
          <Cite id="hudaverdi2010" />
        </p>
        <table className="fr-table">
          <thead>
            <tr>
              <th>{t('model', 'modelo')}</th>
              <th>{t('with Rc1', 'con Rc1')}</th>
              <th>{t('without Rc1', 'sin Rc1')}</th>
            </tr>
          </thead>
          <tbody>
            {['classical', 'regression', 'neural-net'].map((key) => (
              <tr key={key}>
                <td>{names[key]}</td>
                <td>{f(arms[key]?.r2_identity)}</td>
                <td>{f(without[key]?.r2_identity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </DocSection>
      <DocSection title={{ en: 'The published network, across seeds and widths', es: 'La red publicada, a lo largo de las semillas y los anchos' }} area="robustness" refs={SECTION_REFS['b-network']}>
        <p>
          {t(
            `The 2012 network is fully specified, so it can be reproduced rather than only reimplemented. Reproduced over ${sweep.n_seeds} seeds, its variance explained on the published hold-out runs from ${f(sweep.min)} to ${f(sweep.max)}, with a median of ${f(sweep.median)}; the published ${f(sweep.published)} lies above every one.`,
            `La red de 2012 está especificada por completo, así que se puede reproducir y no solo reimplementar. Reproducida sobre ${sweep.n_seeds} semillas, su varianza explicada en el conjunto publicado va de ${f(sweep.min)} a ${f(sweep.max)}, con mediana ${f(sweep.median)}; el ${f(sweep.published)} publicado queda por encima de todas.`,
          )}{' '}
          <Cite id="kulatilake2012" />
        </p>
        <Lines
          x={sorted.map((_, i) => i)}
          series={series}
          xLabel={t('seed, sorted', 'semilla, ordenada')}
          yLabel={t('variance explained', 'varianza explicada')}
          height={240}
          xFormat={{ decimals: 0 }}
          xText={(v) => `#${Math.round(v)}`}
          solo
          valueText={(v) => f(v)}
        />
        <table className="fr-table">
          <thead>
            <tr>
              <th>{t('blast', 'voladura')}</th>
              <th>{t('measured', 'medido')}</th>
              <th>{t('published', 'publicado')}</th>
              <th>{t('range across seeds', 'rango en las semillas')}</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(sweep.per_blast).map(([id, row]) => {
              const outside = row.min_m !== null && row.max_m !== null && (row.published_m < row.min_m || row.published_m > row.max_m);
              return (
                <tr key={id} className={outside ? 'fr-row-bad' : ''}>
                  <td><code>{id}</code></td>
                  <td>{formatSize(row.measured_m)}</td>
                  <td>{formatSize(row.published_m)}</td>
                  <td>
                    {row.min_m === null ? notAvailable() : `${formatSize(row.min_m)} ${t('to', 'a')} ${formatSize(row.max_m)}`}
                    {outside ? <span className="fr-badge fr-badge-warn">{t('outside the range', 'fuera del rango')}</span> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <Callout variant="note" title={t('What is claimed, and what is not', 'Qué se afirma, y qué no')}>
          {t(
            'It is not claimed that the published result is wrong. What the sweep establishes is that it is not robust to the seed; the marked rows, where the published value falls outside everything the reproduction reached, are the rows the source itself reports as its most unstable.',
            'No se afirma que el resultado publicado sea falso. Lo que el barrido establece es que no es robusto a la semilla; las filas marcadas, donde lo publicado queda fuera de todo lo que alcanzó la reproducción, son las que la propia fuente reporta como sus más inestables.',
          )}
        </Callout>
        <WidthSweep es={es} b={b} />
      </DocSection>
      <DocSection title={{ en: 'Two published models fitted on sieved blasts', es: 'Dos modelos publicados ajustados sobre voladuras tamizadas' }} area="comparison" refs={SECTION_REFS['b-published-sieved']}>
        {b.published_sieved ? <SievedBlasts es={es} s={b.published_sieved} ownArms={!!b.external_methods} /> : <p>{notAvailable()}</p>}
      </DocSection>
    </>
  );
}

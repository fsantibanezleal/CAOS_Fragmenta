/**
 * Loading the committed artifacts, and the vocabulary every screen shares.
 *
 * Everything on this site is a projection of files the offline bake wrote. Nothing is computed at
 * deploy time. The live lane recomputes the closed-form arms in the browser so a reader can change a
 * design, and its agreement with these numbers is a gate rather than an assumption.
 */

import { loadReadiness, unavailableRow } from '../readiness/readiness';
import type { BenchmarkArtifact, CaseArtifact, CaseIndex, Lang, ModelsFile, Text } from './contract.types';
import { notAvailable, num, signed } from './format';

// `import.meta.env` is injected by the bundler and does not exist when this module is imported
// from plain Node, which is how the parity tests read the arm catalogue. Guarding it is what makes
// this file testable outside a browser build.
export const APP_VERSION: string = import.meta.env?.VITE_APP_VERSION ?? '0.0.0';

/**
 * Cache-busted with the app version.
 *
 * GitHub Pages serves index.html from a CDN cache, so a fresh bundle can pair with a stale data
 * file. Stamping the version onto every data URL makes the pairing explicit.
 */
const bust = (path: string) => `${path}${path.includes('?') ? '&' : '?'}v=${APP_VERSION}`;

const cache = new Map<string, Promise<unknown>>();

async function fetchJson<T>(path: string): Promise<T> {
  const existing = cache.get(path);
  if (existing) return existing as Promise<T>;
  const pending = (async () => {
    const response = await fetch(bust(path));
    if (!response.ok) {
      // The body of a 404 (the site's 404 page) is read and dropped, so the response completes and the page can go idle.
      await response.text().catch(() => '');
      throw new Error(`${path} returned ${response.status}`);
    }
    // A missing artifact on Pages comes back as the SPA fallback page with a 200, so the status
    // alone proves nothing. Parsing is what actually distinguishes data from an HTML apology.
    const text = await response.text();
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new Error(
        `${path} returned ${text.length} bytes that are not JSON. On a static host this usually ` +
          `means the file is absent and the router served the app shell instead.`,
      );
    }
  })();
  cache.set(path, pending);
  return pending;
}

/** The same fetch for the readiness document, which this module's loaders consult before they read an artifact. */
export const getJSON = fetchJson;

/** Forgets every fetched document (a test starts clean; a page load never needs it). */
export function resetArtifactCache(): void {
  cache.clear();
}

/** The readiness document lists this artifact as absent: the view says not available yet, with the reason. */
export class ArtifactUnavailable extends Error {
  constructor(
    readonly path: string,
    readonly reason: Text,
  ) {
    super(`${path}: not available yet (${reason.en})`);
  }
}

/**
 * Throws ArtifactUnavailable when the readiness document marks `path` (relative to data/) absent. An unreadable or
 * absent document never does: the views keep working and say readiness is unknown.
 */
async function requireAvailable(path: string): Promise<void> {
  const row = unavailableRow(await loadReadiness(), path);
  if (!row) return;
  const why = row.reason ?? { en: 'the pipeline did not write it', es: 'el pipeline no lo escribió' };
  throw new ArtifactUnavailable(path, {
    en: `${path} is not available yet: ${why.en}`,
    es: `${path} aún no está disponible: ${why.es}`,
  });
}

/**
 * Every artifact path is ROOT-absolute, and the leading slash is the whole point.
 *
 * Written relative, `data/benchmark.json` resolves against the CURRENT route: it is
 * `/data/benchmark.json` on `/`, and `/introduction/data/benchmark.json` on `/introduction`. The
 * app therefore worked perfectly on its landing page and 404ed its data on every other route.
 *
 * A dev server hides this completely. Its single-page fallback answers the wrong URL with the app's
 * own index.html and a 200, so nothing fails locally, the JSON parse guard above fires instead of a
 * network error, and the only place the bug is visible is the static host in production.
 */
export async function loadIndex(): Promise<CaseIndex> {
  await requireAvailable('manifests/index.json');
  return fetchJson<CaseIndex>('/data/manifests/index.json');
}
export async function loadCase(caseId: string): Promise<CaseArtifact> {
  // A case whose manifest the readiness document lists as absent is not available yet, though its artifact may be there.
  await requireAvailable(`manifests/${caseId}.json`);
  await requireAvailable(`${caseId}/case.json`);
  return fetchJson<CaseArtifact>(`/data/${caseId}/case.json`);
}
export async function loadBenchmark(): Promise<BenchmarkArtifact> {
  await requireAvailable('benchmark.json');
  return fetchJson<BenchmarkArtifact>('/data/benchmark.json');
}
/** The fitted models of one training scope: a withheld site, or `corpus`. Loaded only when needed. */
export async function loadModels(scope: string): Promise<ModelsFile> {
  await requireAvailable(`models/${scope}.json`);
  return fetchJson<ModelsFile>(`/data/models/${encodeURIComponent(scope)}.json`);
}

/* ------------------------------------------------------------------------------------------- */
/* The shared vocabulary                                                                        */
/* ------------------------------------------------------------------------------------------- */

export type Tier = 'control' | 'classical' | 'semi-mechanistic' | 'statistical' | 'learned';

export interface ArmMeta {
  id: string;
  tier: Tier;
  label: Record<Lang, string>;
  /** At most 25 characters, unique: for a place that cannot hold the full label whole, which is then its title. */
  short: Record<Lang, string>;
  /** One line on what it is. Shown on the method card, not only in a tooltip. */
  blurb: Record<Lang, string>;
  /** Whether it predicts a full size distribution or only a mean size. */
  distribution: boolean;
  /** The arm whose mean size this one reuses, as the engine's `shares_mean_size_with`; it adds a curve shape only. */
  sharesMeanSizeWith?: string;
  /** The arm this one caps at the in-situ block (the engine's `InSituCap`); equal to it wherever the cap does not bind. */
  cappedFrom?: string;
  /** The arm this one extends to blasts with no hole diameter; equal to it on a case where every blast has one. */
  imputesFrom?: string;
  /** Where the arm comes from, in the reader's language (BR-005). */
  source: Record<Lang, string>;
}

/** Where both shrunk Kuznetsov anchors come from, in both languages. */
const ANCHOR_SOURCE = {
  en: "Kuznetsov 1973 with Cunningham's correction (Hudaverdi et al. 2010, Eq. 1); the site-level anchor, the within-site response and the nested shrinkage are the method of this product",
  es: 'Kuznetsov 1973 con la corrección de Cunningham (Hudaverdi et al. 2010, Ec. 1); el ancla a nivel de sitio, la respuesta dentro del sitio y la contracción anidada son el método de este producto',
};

export const ARMS: ArmMeta[] = [
  {
    id: 'null',
    tier: 'control',
    label: { en: 'Null: predict the mean', es: 'Nulo: predecir la media' },
    short: { en: 'Null (mean)', es: 'Nulo (media)' },
    blurb: {
      en: 'Predicts the training mean for every blast. The comparison every other arm is measured against.',
      es: 'Predice la media de entrenamiento para toda voladura. La comparación contra la que se mide todo lo demás.',
    },
    distribution: false,
    source: { en: 'the mean measured size of the training blasts', es: 'el tamaño medio medido de las voladuras de entrenamiento' },
  },
  {
    id: 'kuznetsov',
    tier: 'classical',
    label: { en: 'Kuznetsov mean size, site rock factor', es: 'Tamaño medio de Kuznetsov, factor de roca del sitio' },
    short: { en: 'Kuznetsov, site factor', es: 'Kuznetsov, factor propio' },
    blurb: {
      en: 'The 1973 equation with the explosive-strength correction. Its rock factor is recovered from the published predictions for the blast’s own site. Needs a rock volume and a charge mass, so it abstains where the scale is unpublished.',
      es: 'La ecuación de 1973 con la corrección por potencia del explosivo. Su factor de roca se recupera de las predicciones publicadas para el propio sitio de la voladura. Necesita volumen de roca y masa de carga, así que se abstiene donde no se publica la escala.',
    },
    distribution: false,
    source: { en: 'Hudaverdi, Kulatilake and Kuzu 2010, doi:10.1002/nag.957, Eq. 1', es: 'Hudaverdi, Kulatilake y Kuzu 2010, doi:10.1002/nag.957, Ec. 1' },
  },
  {
    id: 'kuznetsov-transfer',
    tier: 'classical',
    label: { en: 'Kuznetsov mean size, transferred rock factor', es: 'Tamaño medio de Kuznetsov, factor de roca transferido' },
    short: { en: 'Kuznetsov, transferred', es: 'Kuznetsov, transferido' },
    blurb: {
      en: 'The same equation with the rock factor predicted from Young’s modulus by a line fitted over the training sites only, so nothing about the target site is used. A calibration of this product, not a published relation.',
      es: 'La misma ecuación con el factor de roca predicho desde el módulo de Young por una recta ajustada solo sobre los sitios de entrenamiento, así que no se usa nada del sitio objetivo. Una calibración de este producto, no una relación publicada.',
    },
    distribution: false,
    source: { en: 'Kuznetsov 1973 with Cunningham’s correction; rock-factor line fitted here', es: 'Kuznetsov 1973 con la corrección de Cunningham; recta del factor de roca ajustada aquí' },
  },
  {
    id: 'kuznetsov-capped',
    tier: 'classical',
    label: {
      en: 'Kuznetsov mean size, capped at the in-situ block',
      es: 'Tamaño medio de Kuznetsov, limitado al bloque in situ',
    },
    short: { en: 'Kuznetsov, capped', es: 'Kuznetsov, limitado' },
    blurb: {
      en: 'The Kuznetsov mean size with the site factor, capped at the blast’s in-situ block size, because a blast breaks blocks and does not fuse them. A declared choice of the engine, not a published relation: it changes a prediction only where the Kuznetsov one exceeds the block, which on the corpus is three Reocin blasts.',
      es: 'El tamaño medio de Kuznetsov con el factor del sitio, limitado al tamaño de bloque in situ de la voladura, porque una voladura rompe bloques y no los une. Una elección declarada del motor, no una relación publicada: cambia una predicción solo donde la de Kuznetsov supera el bloque, que en el corpus son tres voladuras de Reocin.',
    },
    distribution: false,
    cappedFrom: 'kuznetsov',
    source: { en: 'Kuznetsov 1973 with Cunningham’s correction (Hudaverdi et al. 2010 Eq. 1), capped at the in-situ block size: a declared choice of blastfrag 0.4.0', es: 'Kuznetsov 1973 con la corrección de Cunningham (Hudaverdi et al. 2010, Ec. 1), limitado al tamaño del bloque in situ: una elección declarada de blastfrag 0.4.0' },
  },
  {
    id: 'kuz-ram',
    tier: 'classical',
    label: { en: 'Kuz-Ram distribution', es: 'Distribución Kuz-Ram' },
    short: { en: 'Kuz-Ram', es: 'Kuz-Ram' },
    blurb: {
      en: 'The Kuznetsov mean size with a two-parameter Rosin-Rammler curve around it, shaped by the Cunningham uniformity index. Same mean size as the Kuznetsov predictor; only the shape is added, and no measured curve validates it.',
      es: 'El tamaño medio de Kuznetsov con una curva Rosin-Rammler de dos parámetros, moldeada por el índice de uniformidad de Cunningham. Mismo tamaño medio que el predictor de Kuznetsov; solo agrega la forma, y ninguna curva medida la valida.',
    },
    distribution: true,
    sharesMeanSizeWith: 'kuznetsov',
    source: { en: 'Amoako, Jha and Zhong 2022, doi:10.3390/mining2020013, Eqs. 3, 5 and 7', es: 'Amoako, Jha y Zhong 2022, doi:10.3390/mining2020013, Ecs. 3, 5 y 7' },
  },
  {
    id: 'swebrec',
    tier: 'classical',
    label: { en: 'Three-parameter distribution', es: 'Distribución de tres parámetros' },
    short: { en: 'Three-parameter curve', es: 'Curva de tres parámetros' },
    blurb: {
      en: 'Adds an explicit upper size limit, which bounds the coarse tail and reshapes the fines branch. Same mean size as the Kuznetsov predictor; no measured curve validates the shape.',
      es: 'Agrega un límite superior explícito, que acota la cola gruesa y reforma la rama de finos. Mismo tamaño medio que el predictor de Kuznetsov; ninguna curva medida valida la forma.',
    },
    distribution: true,
    sharesMeanSizeWith: 'kuznetsov',
    source: { en: 'Ouchterlony 2005, as printed in Amoako 2022 Eqs. 10 and 11', es: 'Ouchterlony 2005, como lo imprime Amoako 2022, Ecs. 10 y 11' },
  },
  {
    id: 'crush-zone',
    tier: 'semi-mechanistic',
    label: { en: 'Two-branch crush zone', es: 'Zona triturada de dos ramas' },
    short: { en: 'Two-branch crush zone', es: 'Zona triturada, 2 ramas' },
    blurb: {
      en: 'Splits the curve: tensile fracturing makes the coarse fragments, compressive-shear fracturing around the hole makes the fines. Its branch constants are not published anywhere and are set here.',
      es: 'Separa la curva: la fractura por tracción produce los fragmentos gruesos y la fractura por corte alrededor del barreno produce los finos. Sus constantes de rama no están publicadas y aquí se fijan.',
    },
    distribution: true,
    sharesMeanSizeWith: 'kuznetsov',
    source: { en: 'structure from Amoako 2022 section 3; branch constants not published', es: 'estructura de Amoako 2022, sección 3; las constantes de las ramas no están publicadas' },
  },
  {
    id: 'group-discriminant',
    tier: 'statistical',
    label: { en: 'Rock-stiffness router', es: 'Enrutador por rigidez de roca' },
    short: { en: 'Rock-stiffness router', es: 'Enrutador por rigidez' },
    blurb: {
      en: 'Assigns a blast to the high or low modulus group, which decides which regression fires. Exact on all 109 labelled blasts. It predicts a group, not a size.',
      es: 'Asigna una voladura al grupo de módulo alto o bajo, lo que decide qué regresión se usa. Exacto en las 109 voladuras etiquetadas. Predice un grupo, no un tamaño.',
    },
    distribution: false,
    source: { en: 'Hudaverdi et al. 2010, Eq. 8', es: 'Hudaverdi et al. 2010, Ec. 8' },
  },
  {
    id: 'published-regression',
    tier: 'statistical',
    label: { en: 'Published regression', es: 'Regresión publicada' },
    short: { en: 'Published regression', es: 'Regresión publicada' },
    blurb: {
      en: 'Two power laws, one per stiffness group, with the exponents taken verbatim from the source. The source fitted them on these same 97 blasts, so every score it gets here is in sample; under leave-one-site-out its fair comparator is the refitted regression.',
      es: 'Dos leyes de potencia, una por grupo de rigidez, con los exponentes tomados literalmente de la fuente. La fuente las ajustó sobre estas mismas 97 voladuras, así que todo puntaje que obtiene aquí es dentro de la muestra; al excluir un sitio, su comparación justa es la regresión reajustada.',
    },
    distribution: false,
    source: { en: 'Hudaverdi et al. 2010, Eqs. 9 and 10', es: 'Hudaverdi et al. 2010, Ecs. 9 y 10' },
  },
  {
    id: 'refitted-regression',
    tier: 'statistical',
    label: { en: 'Refitted regression', es: 'Regresión reajustada' },
    short: { en: 'Refitted regression', es: 'Regresión reajustada' },
    blurb: {
      en: 'The same functional form, refitted to the training rows instead of taken as constants. It collapses when a whole site is held out, which is the point.',
      es: 'La misma forma funcional, reajustada a las filas de entrenamiento en vez de tomada como constantes. Se derrumba al excluir un sitio completo, y ese es el punto.',
    },
    distribution: false,
    source: { en: 'the published form, coefficients refitted here', es: 'la forma publicada, con los coeficientes reajustados aquí' },
  },
  {
    id: 'published-neural-net',
    tier: 'learned',
    label: { en: 'Published neural network', es: 'Red neuronal publicada' },
    short: { en: 'Published network', es: 'Red publicada' },
    blurb: {
      en: 'Seven inputs, one hidden layer, trained per group by Levenberg-Marquardt, eight simulations averaged. Reproduced to its published specification; its published score is not reachable across seeds.',
      es: 'Siete entradas, una capa oculta, entrenada por grupo con Levenberg-Marquardt, ocho simulaciones promediadas. Reproducida según su especificación publicada; su puntaje publicado no se alcanza en ninguna semilla.',
    },
    distribution: false,
    source: { en: 'Kulatilake, Hudaverdi and Wu 2012, doi:10.1007/s10706-012-9496-3, section 5', es: 'Kulatilake, Hudaverdi y Wu 2012, doi:10.1007/s10706-012-9496-3, sección 5' },
  },
  {
    id: 'svr-rbf',
    tier: 'learned',
    label: { en: 'Support vector regression', es: 'Regresión por vectores de soporte' },
    short: { en: 'Support vectors', es: 'Vectores de soporte' },
    blurb: {
      en: 'Radial kernel with the hyperparameters one 2025 study chose from a 2700-combination search. A second study chose a polynomial kernel and reported this arm as its worst.',
      es: 'Núcleo radial con los hiperparámetros que un estudio de 2025 eligió en una búsqueda de 2700 combinaciones. Otro estudio eligió núcleo polinomial y lo reportó como su peor modelo.',
    },
    distribution: false,
    source: { en: 'Amoako, Jha and Zhong 2022, section 4.2.1', es: 'Amoako, Jha y Zhong 2022, sección 4.2.1' },
  },
  {
    // Present in the benchmark only. It is the second study's own choice of kernel, reported by that
    // study as its worst model, and it is here so that "the learned tier fails" cannot be answered
    // with "you picked the wrong kernel".
    id: 'svr-poly',
    tier: 'learned',
    label: { en: 'Support vector regression, polynomial', es: 'Regresión por vectores de soporte, polinomial' },
    short: { en: 'Support vectors, poly.', es: 'Vectores soporte, polin.' },
    blurb: {
      en: 'A degree-5 polynomial kernel, the kernel a second study chose and then reported as its own worst model. Kept in the benchmark so the failure of the learned tier cannot be blamed on one kernel choice.',
      es: 'Núcleo polinomial de grado 5, el que un segundo estudio eligió y luego reportó como su peor modelo. Se mantiene en el benchmark para que el fracaso del nivel aprendido no pueda atribuirse a la elección de un núcleo.',
    },
    distribution: false,
    source: { en: 'Sui et al. 2025, doi:10.3390/app15031254', es: 'Sui et al. 2025, doi:10.3390/app15031254' },
  },
  {
    // The ceiling. It returns the measurement, so it is not a prediction and never appears on a
    // case; it is in the benchmark to prove the scoring harness is wired correctly. An oracle that
    // does not score perfectly means the scoring is broken, not the model.
    id: 'oracle',
    tier: 'control',
    label: { en: 'Oracle: return the measurement', es: 'Oráculo: devolver la medición' },
    short: { en: 'Oracle', es: 'Oráculo' },
    blurb: {
      en: 'Returns the measured size itself. Not a model and not a prediction: it is the ceiling, and a check that the scoring harness is right. If it does not score perfectly, the scoring is broken.',
      es: 'Devuelve la medición misma. No es un modelo ni una predicción: es el techo, y una comprobación de que el andamiaje de puntuación está bien. Si no puntúa perfecto, lo que está roto es la puntuación.',
    },
    distribution: false,
    source: { en: 'the measured value itself', es: 'el propio valor medido' },
  },
  {
    id: 'random-forest',
    tier: 'learned',
    label: { en: 'Random forest', es: 'Bosque aleatorio' },
    short: { en: 'Random forest', es: 'Bosque aleatorio' },
    blurb: {
      en: 'Seventy-six trees with the 2025 study final parameters. Strong on a random split and negative on an unseen site.',
      es: 'Setenta y seis árboles con los parámetros finales del estudio de 2025. Fuerte en una partición aleatoria y negativo en un sitio no visto.',
    },
    distribution: false,
    source: { en: 'Sui, Zhou, Zhao, Yang and Zou 2025, doi:10.3390/app15031254', es: 'Sui, Zhou, Zhao, Yang y Zou 2025, doi:10.3390/app15031254' },
  },
  {
    id: 'xgboost',
    tier: 'learned',
    label: { en: 'Gradient boosting', es: 'Potenciación por gradiente' },
    short: { en: 'Gradient boosting', es: 'Potenciación gradiente' },
    blurb: {
      en: 'Reproduced at the published learning rate of 0.5, which its own source reports as overfitting. Left visible rather than tuned away.',
      es: 'Reproducido con la tasa de aprendizaje publicada de 0,5, que su propia fuente reporta como sobreajuste. Se deja visible en vez de corregirlo.',
    },
    distribution: false,
    source: { en: 'Sui et al. 2025, final parameters', es: 'Sui et al. 2025, parámetros finales' },
  },
  {
    id: 'stacking',
    tier: 'learned',
    label: { en: 'Stacking ensemble', es: 'Ensamble apilado' },
    short: { en: 'Stacking ensemble', es: 'Ensamble apilado' },
    blurb: {
      en: 'The most recent published model on this corpus (2025): forest and boosting under a linear meta-learner fitted on their in-sample predictions, as published. Fitted that way it gives the boosting learner almost all the weight and behaves like it.',
      es: 'El modelo publicado más reciente sobre este corpus (2025): bosque y potenciación bajo un meta-modelo lineal ajustado sobre sus predicciones en muestra, como se publicó. Ajustado así, le da casi todo el peso al aprendiz de potenciación y se comporta como él.',
    },
    distribution: false,
    source: { en: 'Sui et al. 2025, section 4', es: 'Sui et al. 2025, sección 4' },
  },
  {
    id: 'gaussian-process',
    tier: 'learned',
    label: { en: 'Gaussian process regression', es: 'Regresión por procesos gaussianos' },
    short: { en: 'Gaussian process', es: 'Proceso gaussiano' },
    blurb: {
      en: 'Gaussian process on the seven standardised inputs with a log target, its kernel chosen among five by cross-validation grouped by site inside the training rows. It returns a 90 percent interval from its own predictive variance. The setting of one 2018 study; the split that study used is not stated.',
      es: 'Proceso gaussiano sobre las siete entradas estandarizadas con objetivo logarítmico, con su núcleo elegido entre cinco por validación cruzada agrupada por sitio dentro de las filas de entrenamiento. Entrega un intervalo del 90 por ciento desde su propia varianza predictiva. El planteo de un estudio de 2018; la partición que usó ese estudio no se declara.',
    },
    distribution: true,
    source: { en: 'Gao et al. 2018, doi:10.1007/s00366-017-0544-8', es: 'Gao et al. 2018, doi:10.1007/s00366-017-0544-8' },
  },
  {
    id: 'quantile-boosting',
    tier: 'learned',
    label: { en: 'Quantile gradient boosting', es: 'Potenciación por gradiente cuantílica' },
    short: { en: 'Quantile boosting', es: 'Potenciación cuantílica' },
    blurb: {
      en: 'Gradient boosting with the pinball loss at the levels 0.05, 0.5 and 0.95 on the log size: the median is the point and the outer levels are the 90 percent interval. A small declared model, after one 2026 study that tuned a larger one.',
      es: 'Potenciación por gradiente con la pérdida de pinball en los niveles 0,05, 0,5 y 0,95 sobre el logaritmo del tamaño: la mediana es el punto y los niveles extremos son el intervalo del 90 por ciento. Un modelo pequeño declarado, según un estudio de 2026 que afinó uno mayor.',
    },
    distribution: false,
    source: { en: 'Wang et al. 2026, China Safety Science Journal 36(2), 163-171', es: 'Wang et al. 2026, China Safety Science Journal 36(2), 163-171' },
  },
  {
    id: 'pooled-rock-factor',
    tier: 'statistical',
    label: { en: 'Partially pooled rock factor', es: 'Factor de roca parcialmente agrupado' },
    short: { en: 'Pooled rock factor', es: 'Factor de roca agrupado' },
    blurb: {
      en: 'The Kuznetsov rock factor of each site pooled toward a line in the log of Young’s modulus, with the spreads integrated on a declared grid: exact inference, a 90 percent predictive interval, and a factor that updates with each blast of a new site revealed. The method this product proposes; it abstains where the geometry is unpublished.',
      es: 'El factor de roca de Kuznetsov de cada sitio agrupado hacia una recta en el logaritmo del módulo de Young, con las dispersiones integradas sobre una grilla declarada: inferencia exacta, un intervalo predictivo del 90 por ciento y un factor que se actualiza con cada voladura revelada de un sitio nuevo. El método que propone este producto; se abstiene donde la geometría no está publicada.',
    },
    distribution: true,
    source: { en: 'Kuznetsov 1973 with Cunningham’s correction (Hudaverdi et al. 2010, Eq. 1); the pooling is the method of this product', es: 'Kuznetsov 1973 con la corrección de Cunningham (Hudaverdi et al. 2010, Ec. 1); el agrupamiento es el método de este producto' },
  },
  {
    id: 'site-centred-residual',
    tier: 'learned',
    label: { en: 'Site-centred residual learner', es: 'Aprendiz de residuo centrado por sitio' },
    short: { en: 'Site-centred residual', es: 'Residuo centrado' },
    blurb: {
      en: 'The pooled rock factor as the anchor of each site plus a monotone gradient-boosted correction of the six non-modulus inputs, each centred on the mean of its own site, with the hyperparameters chosen by nested leave-one-site-out. The method this product proposes; it needs the mean design of the planned blasts of the site.',
      es: 'El factor de roca agrupado como ancla de cada sitio más una corrección monótona por potenciación de los seis datos de entrada distintos del módulo, cada uno centrado en la media de su propio sitio, con los hiperparámetros elegidos por dejar un sitio fuera anidado. El método que propone este producto; necesita el diseño medio de las voladuras planificadas del sitio.',
    },
    distribution: true,
    source: { en: 'the pooled rock factor of this product plus a monotone histogram boosting correction (Friedman 2001)', es: 'el factor de roca agrupado de este producto más una corrección monótona por potenciación de histogramas (Friedman 2001)' },
  },
  {
    id: 'shrunk-anchor',
    tier: 'statistical',
    label: { en: 'Published-factor shrunk anchor', es: 'Ancla contraída, factor publicado' },
    short: { en: 'Shrunk anchor, published', es: 'Ancla, factor publicado' },
    blurb: {
      en: 'The Kuznetsov equation used for the level of a site and not for the differences inside it. The level is the mean of the equation over the site’s blasts at the site’s published rock factor; around it the size answers to the in-situ block size and the bench-to-burden ratio, through two slopes learned within sites. The whole prediction is then moved part of the way toward the mean size of the training sites, by a weight chosen by an inner leave-one-site-out. It reads the site’s published factor, so it knows something about the target site that the fitted arms never get; it needs the planned blasts of the site together and returns a 90 percent interval, the censored Student-t predictive centred on its point.',
      es: 'La ecuación de Kuznetsov usada para el nivel de un sitio y no para las diferencias dentro de él. El nivel es la media de la ecuación sobre las voladuras del sitio con su factor de roca publicado; en torno a él el tamaño responde al bloque in situ y a la razón altura de banco a bordo, con dos pendientes aprendidas dentro de los sitios. La predicción completa se mueve después una parte del camino hacia el tamaño medio de los sitios de entrenamiento, con un peso elegido al dejar un sitio fuera dentro del entrenamiento. Lee el factor publicado del sitio, así que sabe del sitio objetivo algo que los predictores ajustados nunca reciben; necesita las voladuras planificadas del sitio en conjunto y entrega un intervalo de 90 por ciento, el predictivo t de Student censurado centrado en su punto.',
    },
    distribution: false,
    source: { en: ANCHOR_SOURCE.en, es: ANCHOR_SOURCE.es },
  },
  {
    id: 'shrunk-anchor-transfer',
    tier: 'statistical',
    label: { en: 'Modulus-factor shrunk anchor', es: 'Ancla contraída, factor desde módulo' },
    short: { en: 'Shrunk anchor, modulus', es: 'Ancla, factor de módulo' },
    blurb: {
      en: 'The same method with the rock factor predicted from Young’s modulus by a log-linear line over the training sites, so nothing is read of the target site beyond its inputs. For a training site the anchor comes from the line fitted on the other training sites, so the within-site fit sees the anchor error a new site would carry. It needs the planned blasts of the site together and returns a 90 percent interval, the censored Student-t predictive centred on its point.',
      es: 'El mismo método con el factor de roca predicho desde el módulo de Young por una recta log-lineal sobre los sitios de entrenamiento, de modo que no se lee nada del sitio objetivo más allá de sus datos de entrada. Para un sitio de entrenamiento el ancla viene de la recta ajustada con los otros sitios de entrenamiento, así que el ajuste dentro del sitio ve el error de ancla que traería un sitio nuevo. Necesita las voladuras planificadas del sitio en conjunto y entrega un intervalo de 90 por ciento, el predictivo t de Student censurado centrado en su punto.',
    },
    distribution: false,
    source: { en: ANCHOR_SOURCE.en, es: ANCHOR_SOURCE.es },
  },
  {
    id: 'scale-free-anchor',
    tier: 'statistical',
    label: { en: 'Scale-free Kuznetsov anchor', es: 'Ancla de Kuznetsov sin escala' },
    short: { en: 'Scale-free anchor', es: 'Ancla sin escala' },
    blurb: {
      en: 'The Kuznetsov equation with the hole diameter taken out. With the pattern ratios fixed the mean size grows as the square root of the burden, so the diameter enters only as one constant of the site: the arm evaluates the equation at a hole diameter of one metre and replaces that constant by one learned over the training sites, adds the in-situ block size as a second length scale and shrinks both toward the grand mean by weights chosen by an inner leave-one-site-out. It reads no hole diameter, so it answers Miami, which publishes none, and it returns a 90 percent interval; it needs the planned blasts of the site together.',
      es: 'La ecuación de Kuznetsov sin el diámetro del barreno. Con las razones del patrón fijas el tamaño medio crece como la raíz cuadrada del burden, así que el diámetro entra solo como una constante del sitio: el predictor evalúa la ecuación con un diámetro de barreno de un metro y reemplaza esa constante por una aprendida sobre los sitios de entrenamiento, suma el tamaño de bloque in situ como segunda escala de longitud y contrae ambos hacia la media global con pesos elegidos por dejar un sitio fuera interno. No lee ningún diámetro de barreno, así que responde Miami, que no publica ninguno, y entrega un intervalo de 90 por ciento; necesita las voladuras planificadas del sitio en conjunto.',
    },
    distribution: false,
    source: {
      en: "Kuznetsov 1973 with Cunningham's correction (Hudaverdi et al. 2010, Eq. 1) at a unit hole diameter; the learned diameter constant, the block-size level and the nested shrinkage are the method of this product",
      es: 'Kuznetsov 1973 con la corrección de Cunningham (Hudaverdi et al. 2010, Ec. 1) con un diámetro de barreno unitario; la constante de diámetro aprendida, el nivel del tamaño de bloque y la contracción anidada son el método de este producto',
    },
  },
  {
    id: 'shrunk-anchor-imputed',
    tier: 'statistical',
    label: { en: 'Shrunk anchor with an imputed diameter', es: 'Ancla contraída con diámetro imputado' },
    short: { en: 'Shrunk anchor, imputed', es: 'Ancla, diámetro imputado' },
    blurb: {
      en: 'The modulus-factor shrunk anchor with the one number a blast without a hole diameter lacks put back. With the pattern ratios fixed the Kuznetsov size grows as the square root of the burden, so a missing diameter is exactly one constant per site: the arm replaces it by the mean, over the training sites that publish a diameter, of the log diameter, each site weighing one. A blast with geometry is resolved as before, so wherever the transfer anchor answers this arm gives the same size; a blast without geometry, such as every blast of Miami, is answered too, and there the in-situ block size binds. It needs the planned blasts of the site together and returns a 90 percent interval, the censored Student-t predictive centred on its point, wider for a blast whose diameter is imputed.',
      es: 'El ancla contraída con factor desde módulo con el único número que le falta a una voladura sin diámetro de barreno puesto de vuelta. Con las razones del patrón fijas el tamaño de Kuznetsov crece como la raíz cuadrada del burden, así que un diámetro faltante es exactamente una constante por sitio: el predictor la reemplaza por la media, sobre los sitios de entrenamiento que publican un diámetro, del logaritmo del diámetro, pesando cada sitio uno. Una voladura con geometría se resuelve como antes, así que donde el ancla de transferencia responde este predictor da el mismo tamaño; una voladura sin geometría, como todas las de Miami, también se responde, y ahí manda el tamaño de bloque in situ. Necesita las voladuras planificadas del sitio en conjunto y entrega un intervalo de 90 por ciento, el predictivo t de Student censurado centrado en su punto, más ancho para una voladura cuyo diámetro se imputa.',
    },
    imputesFrom: 'shrunk-anchor-transfer',
    distribution: false,
    source: {
      en: 'Kuznetsov 1973 with Cunningham’s correction (Hudaverdi et al. 2010, Eq. 1) at a rock factor predicted from Young’s modulus, two slopes learned within sites, the whole prediction shrunk toward the mean of the training sites by a weight chosen by an inner leave-one-site-out, and the missing hole diameter imputed by the training mean of the published ones (one number per site, because the size scales as the square root of the burden at fixed pattern ratios); a calibration of this product',
      es: 'Kuznetsov 1973 con la corrección de Cunningham (Hudaverdi et al. 2010, Ec. 1) con un factor de roca predicho desde el módulo de Young, dos pendientes aprendidas dentro de los sitios, la predicción completa contraída hacia la media de los sitios de entrenamiento con un peso elegido al dejar un sitio fuera dentro del entrenamiento, y el diámetro de barreno faltante imputado por la media de entrenamiento de los publicados (un número por sitio, porque el tamaño escala como la raíz cuadrada del burden con razones de patrón fijas); una calibración de este producto',
    },
  },
];

export const ARM_BY_ID = new Map(ARMS.map((arm) => [arm.id, arm]));

/**
 * Arms whose coefficients were fitted on the training corpus itself, by the source paper rather than
 * by this product. No protocol here holds out a blast they have not seen, so their scores are in
 * sample under every protocol, leave-one-site-out included.
 *
 * Until 0.04.006 the published regression's 0.802 under leave-one-site-out was the headline's
 * evidence that "fixed" coefficients transfer to an unseen site. Hudaverdi et al. fitted those
 * coefficients on these same 97 blasts; refitted without each site, the same form scores -4.075.
 * Since blastfrag 0.3.0 the engine reports it under `in_sample_arms` and the artifact's provenance
 * carries `in_sample_corpus`; this map supplies the reader-facing wording.
 */
export const IN_SAMPLE_ARMS: Record<string, Record<Lang, string>> = {
  'published-regression': {
    en: 'in sample: its coefficients were fitted on these 97 blasts',
    es: 'dentro de la muestra: sus coeficientes se ajustaron sobre estas 97 voladuras',
  },
};

export const TIER_LABEL: Record<Tier, Record<Lang, string>> = {
  control: { en: 'Controls', es: 'Controles' },
  classical: { en: 'Empirical equations', es: 'Ecuaciones empíricas' },
  'semi-mechanistic': { en: 'Semi-mechanistic', es: 'Semi-mecanicistas' },
  statistical: { en: 'Statistical', es: 'Estadísticos' },
  learned: { en: 'Learned', es: 'Aprendidos' },
};

export const TIER_ORDER: Tier[] = ['classical', 'semi-mechanistic', 'statistical', 'learned', 'control'];

export const PROTOCOL_LABEL: Record<string, Record<Lang, string>> = {
  'random-8020': {
    en: 'Random 80/20, the published protocol',
    es: 'Aleatorio 80/20, el protocolo publicado',
  },
  'dedup-random': { en: 'Deduplicated, then random', es: 'Deduplicado y luego aleatorio' },
  'leave-one-site-out': {
    en: 'Leave one site out, an unseen site in every fold',
    es: 'Dejar un sitio fuera, un sitio no visto en cada partición',
  },
};

/**
 * The quantities the geometry reconstruction checks, NAMED rather than de-underscored.
 *
 * The table printed `check.quantity.replace(/_/g, ' ')`, so `bench_height_m` read as "bench height"
 * under a Spanish heading. Turning the underscores into spaces made an identifier look like prose
 * and hid the fact that it had never been translated at all.
 */
export const QUANTITY_LABEL: Record<string, Record<Lang, string>> = {
  bench_height_m: { en: 'bench height', es: 'altura de banco' },
  burden_m: { en: 'burden', es: 'bordo' },
  spacing_m: { en: 'spacing', es: 'espaciamiento' },
  stemming_m: { en: 'stemming', es: 'taco' },
  charge_length_m: { en: 'charge length', es: 'largo de carga' },
  hole_diameter_mm: { en: 'hole diameter', es: 'diámetro de perforación' },
};

/** The controls, by the key the bake writes for each. */
export const CONTROL_LABEL: Record<string, Record<Lang, string>> = {
  geometry_negative_control: {
    en: 'geometry negative control',
    es: 'control negativo de geometría',
  },
  degenerate_negative_control: {
    en: 'degenerate negative control',
    es: 'control negativo degenerado',
  },
  extrapolation_control: { en: 'extrapolation control', es: 'control de extrapolación' },
  positive_control: { en: 'positive control', es: 'control positivo' },
};

export const CATEGORY_LABEL: Record<string, Record<Lang, string>> = {
  'real-campaign': { en: 'Real campaigns', es: 'Campañas reales' },
  'extrapolation-control': { en: 'Extrapolation control', es: 'Control de extrapolación' },
  'parameter-sweep': { en: 'Parameter sweeps', es: 'Barridos de parámetros' },
  'structural-control': { en: 'Structural control', es: 'Control estructural' },
  'negative-control': { en: 'Negative controls', es: 'Controles negativos' },
  'positive-control': { en: 'Positive control', es: 'Control positivo' },
};

export const FEATURE_LABEL: Record<string, Record<Lang, string>> = {
  S_over_B: { en: 'Spacing / burden', es: 'Espaciamiento / bordo' },
  H_over_B: { en: 'Bench height / burden', es: 'Altura de banco / bordo' },
  B_over_D: { en: 'Burden / hole diameter', es: 'Bordo / diámetro' },
  T_over_B: { en: 'Stemming / burden', es: 'Taco / bordo' },
  Pf_kg_m3: { en: 'Powder factor, kg/m³', es: 'Factor de carga, kg/m³' },
  XB_m: { en: 'In situ block size, m', es: 'Tamaño de bloque in situ, m' },
  E_GPa: { en: 'Young modulus, GPa', es: 'Módulo de Young, GPa' },
};

/**
 * Format a fragment size, always in centimetres to one decimal.
 *
 * Until 0.06.000 the unit was picked by magnitude (millimetres below 10 cm), which put "22 mm" above
 * "11.0 cm" in one table column and "45 mm" beside "11.0 cm" in one readout. One unit for every size
 * in the product makes any two of them comparable at a glance; the browser gate checks the columns.
 */
export function formatSize(metres: number | null | undefined): string {
  if (metres === null || metres === undefined || !Number.isFinite(metres)) return notAvailable();
  return `${num(metres * 100, 1)} cm`;
}

export function formatSigned(value: number | null | undefined, digits = 3): string {
  return signed(value, digits);
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

export function formatScore(value: number | null | undefined, digits = 3): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return notAvailable();
  // A refit collapses to -117792.670 on an unseen site; printed in full it widened every table it was in.
  if (Math.abs(value) >= 1000) {
    const [mantissa, exponent] = value.toExponential(1).split('e');
    const power = [...String(Number(exponent))].map((c) => (c === '-' ? '⁻' : SUPERSCRIPT[Number(c)])).join('');
    return `${num(Number(mantissa), 1)}×10${power}`;
  }
  return num(value, digits);
}

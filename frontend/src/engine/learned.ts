/**
 * The fitted models, run in the browser.
 *
 * The bake writes each training scope's fitted arms in the engine's portable form: the network's
 * weights, the support vectors, and every tree as four flat arrays. This module walks them. It is a
 * line-for-line mirror of the engine's reference reader (`blastfrag.export.predict_portable`), and the
 * frontend tests hold it to the ORIGINAL fitted models' predictions at all 116 shipped blasts, which
 * every models file carries as fixtures: exactly for the forest, the boosting model and the stacked
 * model, and to a relative 1e-12 for the network, the kernels and the power law, whose exponentials
 * and powers may differ in the last bit between two maths libraries.
 *
 * Two details make the trees exact rather than close:
 *
 * - scikit-learn and XGBoost both compare a 32-bit input against the split value, so the standardised
 *   input is rounded with `Math.fround` before every comparison;
 * - XGBoost accumulates its leaf values in 32 bits, starting from the base score, so the sum is
 *   rounded after every tree.
 */

import type { FlatTree, Lang, ModelsFile, PortableModel, Router, Standardise } from '../lib/contract.types';
import { censoredStudentTInterval, predictiveScaleAndDf } from './studentT';

type Kind<K extends PortableModel['kind']> = Extract<PortableModel, { kind: K }>;

export const FEATURE_ORDER = [
  'S_over_B',
  'H_over_B',
  'B_over_D',
  'T_over_B',
  'Pf_kg_m3',
  'XB_m',
  'E_GPa',
] as const;

export type FeatureName = (typeof FEATURE_ORDER)[number];
export type FeatureVector = Record<FeatureName, number>;

export interface LearnedResult {
  /** Metres; for a rock-factor arm (transfer, pooled, site-centred), the rock factor. Null when the arm abstains. */
  value: number | null;
  reason: string | null;
  /**
   * The 90 percent interval in the unit of `value` (metres, or the rock factor for the pooled and site-centred arms),
   * for an arm that returns one (engine 0.5.0; the three shrunk anchors from engine 0.8.0); absent for the arms that do
   * not, null when the arm abstains or, for a shrunk anchor, when its models file carries no `predictive` object.
   */
  interval?: [number, number] | null;
}

/** What an arm may need besides the seven ratios: the mean design of the planned blasts of the site (the residual arm). */
export interface PredictOptions {
  /** The mean of the six non-modulus inputs over the planned blasts of the site, in the order of the arm's `inputs`. */
  siteMean?: number[] | null;
  /**
   * For the shrunk anchors (engine 0.6.0): the three site means of ln k1 (k1 is the Kuznetsov size in metres at a rock
   * factor of one), ln XB_m and ln H_over_B over the planned blasts of the site that have absolute geometry.
   */
  anchorSiteMean?: number[] | null;
  /** For the published form of the shrunk anchor: the site whose published rock factor anchors the prediction. */
  site?: string | null;
  /**
   * For the scale-free anchor (engine 0.7.0): the four site means of the scale-free term (ln of the Kuznetsov size in
   * metres at a rock factor of one and a hole diameter of one metre), ln E_GPa, ln XB_m and ln H_over_B over ALL the
   * blasts of the site, geometry or not. The arm needs no hole diameter and no site name.
   */
  scaleFreeSiteMean?: number[] | null;
  /**
   * For the shrunk anchors (engine 0.8.0): whether the blast is one without a published hole diameter whose ln k1 the
   * imputed anchor took from the imputed level, so its imputation variance widens the predictive. False (the default)
   * for a blast with a diameter and for the two anchors that need one (their `imputed_var` is zero anyway).
   */
  diameterImputed?: boolean;
}

const f32 = Math.fround;

export const toVector = (features: Partial<Record<string, number>>): number[] =>
  FEATURE_ORDER.map((name) => {
    const value = features[name];
    if (value === undefined || !Number.isFinite(value)) {
      throw new Error(`feature ${name} is missing`);
    }
    return value;
  });

function group(router: Router, x: number[]): 1 | 2 {
  let score = 0;
  for (let i = 0; i < x.length; i += 1) score += router.coefficients[i] * x[i];
  score += router.constant;
  return score > router.boundary ? 1 : 2;
}

function walk(tree: FlatTree, z32: number[]): number {
  let node = 0;
  while (tree.left[node] !== -1) {
    node = z32[tree.feature[node]] <= tree.t[node] ? tree.left[node] : tree.right[node];
  }
  return tree.t[node];
}

function walkXgb(tree: FlatTree, z32: number[]): number {
  let node = 0;
  while (tree.left[node] !== -1) {
    node = z32[tree.feature[node]] < tree.t[node] ? tree.left[node] : tree.right[node];
  }
  return tree.t[node];
}

function forestValue(trees: FlatTree[], z32: number[]): number {
  let total = 0;
  for (const tree of trees) total += walk(tree, z32);
  return total / trees.length;
}

function xgbValue(baseScore: number, trees: FlatTree[], z32: number[]): number {
  let total = f32(baseScore);
  for (const tree of trees) total = f32(total + walkXgb(tree, z32));
  return total;
}

function standardised(standardise: Standardise, x: number[]): number[] {
  return x.map((v, i) => (v - standardise.mean[i]) / (standardise.sd[i] > 0 ? standardise.sd[i] : 1));
}

/**
 * Replace the stacked model's references to the standalone forest and boosting model, which the bake
 * stores once because, with the published parameters, they are the same fitted models.
 */
export function resolveModel(name: string, file: ModelsFile): PortableModel {
  const model = file.arms[name];
  if (!model) throw new Error(`${file.scope}: no fitted ${name}`);
  if (model.kind === 'site-centred-residual') {
    // The residual stores its pooled anchor by reference to the pooled arm of the same file (the same fit on the same rows).
    if (!('ref' in model.anchor)) return model;
    const pooled = file.arms[model.anchor.ref];
    if (!pooled || pooled.kind !== 'pooled-rock-factor') throw new Error(`${file.scope}: the anchor ${model.anchor.ref} is not a pooled rock factor`);
    return { ...model, anchor: pooled };
  }
  if (model.kind !== 'stacking') return model;
  const forest = 'ref' in model.forest ? file.arms[model.forest.ref] : null;
  const boosting = 'ref' in model.boosting ? file.arms[model.boosting.ref] : null;
  return {
    ...model,
    forest: forest && forest.kind === 'forest' ? { trees: forest.trees } : model.forest,
    boosting: boosting && boosting.kind === 'xgboost' ? { base_score: boosting.base_score, trees: boosting.trees } : model.boosting,
  };
}

const logistic = (v: number) => 1 / (1 + Math.exp(-v));

/** A number with the decimal comma on the Spanish page (the engine's reasons carry numbers; BL-049). */
const spoken = (text: string, lang: Lang) => (lang === 'es' ? text.replace('.', ',') : text);

/* ------------------------------------------------------------------------------------------- */
/* The four arms of engine 0.5.0: mixtures, kernels and quantile trees                           */
/* ------------------------------------------------------------------------------------------- */

/**
 * The error function, to about 1e-16: the series erf(x) = 2/sqrt(pi) e^(-x^2) sum 2^n x^(2n+1) / (2n+1)!!, whose terms are all
 * positive (so nothing cancels), up to |x| = 6, where erfc is 2e-17. JavaScript has no `Math.erf`.
 */
export function erf(x: number): number {
  const a = Math.abs(x);
  if (a >= 6) return Math.sign(x);
  let term = a;
  let sum = a;
  for (let n = 1; n < 400; n += 1) {
    term *= (2 * a * a) / (2 * n + 1);
    sum += term;
    if (term < sum * 1e-17) break;
  }
  const value = ((2 / Math.sqrt(Math.PI)) * Math.exp(-a * a)) * sum;
  return x < 0 ? -value : value;
}

/** The quantiles of a Gaussian mixture by bisection on its distribution function: the engine's `GaussianMixture.quantiles`. */
export function mixtureQuantiles(weights: number[], means: number[], sds: number[], ps: number[], steps = 56): number[] {
  const total = weights.reduce((s, w) => s + w, 0);
  const cdf = (x: number) => {
    let c = 0;
    for (let i = 0; i < weights.length; i += 1) c += (weights[i] / total) * 0.5 * (1 + erf((x - means[i]) / (sds[i] * Math.SQRT2)));
    return c;
  };
  const span = 10 * Math.max(...sds);
  const low0 = Math.min(...means.map((m) => m - span));
  const high0 = Math.max(...means.map((m) => m + span));
  return ps.map((p) => {
    let lo = low0;
    let hi = high0;
    for (let i = 0; i < steps; i += 1) {
      const mid = 0.5 * (lo + hi);
      if (cdf(mid) < p) lo = mid;
      else hi = mid;
    }
    return 0.5 * (lo + hi);
  });
}

/** The mixture of one blast's `d` (or of its site's `theta` when `blastNoise` is false) at a site with no data, at ln E. */
function pooledMixture(doc: Pick<Kind<'pooled-rock-factor'>, 'tau' | 'sigma' | 'beta_mean' | 'beta_cov'>, lnE: number, blastNoise: boolean) {
  const means: number[] = [];
  const sds: number[] = [];
  for (let i = 0; i < doc.tau.length; i += 1) {
    const beta = doc.beta_mean[i];
    // The schema is a 2x2 matrix per grid cell; the generator types the rows as lists of pairs, so the matrix is read as numbers.
    const cov = doc.beta_cov[i] as unknown as [[number, number], [number, number]];
    means.push(beta[0] + beta[1] * lnE);
    let variance = cov[0][0] + lnE * (cov[0][1] + cov[1][0]) + lnE * lnE * cov[1][1] + doc.tau[i] * doc.tau[i];
    if (blastNoise) variance += doc.sigma[i] * doc.sigma[i];
    sds.push(Math.sqrt(variance));
  }
  return { means, sds };
}

/** The 5th, 50th and 95th percentiles of ln d (blast noise included) and the median of theta at ln E; cached per posterior and modulus. */
const pooledCache = new WeakMap<object, Map<number, { q: number[]; anchor: number }>>();
function pooledAt(doc: Kind<'pooled-rock-factor'>, lnE: number) {
  let byE = pooledCache.get(doc);
  if (!byE) pooledCache.set(doc, (byE = new Map()));
  let hit = byE.get(lnE);
  if (!hit) {
    const d = pooledMixture(doc, lnE, true);
    const theta = pooledMixture(doc, lnE, false);
    hit = {
      q: mixtureQuantiles(doc.weights, d.means, d.sds, [0.05, 0.5, 0.95], doc.bisection_steps),
      anchor: mixtureQuantiles(doc.weights, theta.means, theta.sds, [0.5], doc.bisection_steps)[0],
    };
    byE.set(lnE, hit);
  }
  return hit;
}

function walkHgb(tree: FlatTree, z: number[]): number {
  let node = 0;
  while (tree.left[node] !== -1) node = z[tree.feature[node]] <= tree.t[node] ? tree.left[node] : tree.right[node];
  return tree.t[node];
}

function gpKernelValue(spec: Kind<'gaussian-process'>['kernel'], a: number[], b: number[]): number {
  const scale = spec.scale;
  if (spec.name === 'dot-product') {
    let dot = 0;
    for (let i = 0; i < a.length; i += 1) dot += a[i] * b[i];
    return scale * ((spec.sigma_0 as number) ** 2 + dot);
  }
  let d2 = 0;
  for (let i = 0; i < a.length; i += 1) d2 += (a[i] - b[i]) ** 2;
  const length = spec.length_scale as number;
  switch (spec.name) {
    case 'rbf':
      return scale * Math.exp((-0.5 * d2) / length ** 2);
    case 'matern-3-2':
    case 'matern-5-2': {
      const r = Math.sqrt(d2) / length;
      if (spec.nu === 1.5) return scale * (1 + Math.sqrt(3) * r) * Math.exp(-Math.sqrt(3) * r);
      return scale * (1 + Math.sqrt(5) * r + (5 * r * r) / 3) * Math.exp(-Math.sqrt(5) * r);
    }
    default:
      return scale * (1 + d2 / (2 * (spec.alpha as number) * length ** 2)) ** -(spec.alpha as number);
  }
}

/** The kernel at a point with itself: the stationary kernels are their scale, the dot product is not. */
const gpKernelDiag = (spec: Kind<'gaussian-process'>['kernel'], a: number[]) => gpKernelValue(spec, a, a);

/**
 * The lower Cholesky factor of K = k(X, X) + noise I + 1e-10 I, the matrix scikit-learn factors (its default jitter is 1e-10), cached
 * per fitted process. The portable form stores alpha = K^-1 y, which gives the mean; the predictive variance needs K itself, which is
 * rebuilt here from the training inputs, the kernel and the noise level the same document carries.
 */
const choleskyCache = new WeakMap<object, Float64Array>();
function gpCholesky(model: Kind<'gaussian-process'>): Float64Array {
  let l = choleskyCache.get(model);
  if (l) return l;
  const n = model.x_train.length;
  l = new Float64Array(n * n);
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      let s = gpKernelValue(model.kernel, model.x_train[i], model.x_train[j]);
      if (i === j) s += model.noise + 1e-10;
      for (let k = 0; k < j; k += 1) s -= l[i * n + k] * l[j * n + k];
      l[i * n + j] = i === j ? Math.sqrt(s) : s / l[j * n + j];
    }
  }
  choleskyCache.set(model, l);
  return l;
}

/** The Gaussian process at a standardised input: the posterior mean and standard deviation of ln x50, noise included. */
function gpPosterior(model: Kind<'gaussian-process'>, z: number[]): { mean: number; sd: number } {
  const n = model.x_train.length;
  const k = model.x_train.map((row) => gpKernelValue(model.kernel, z, row));
  let mean = 0;
  for (let i = 0; i < n; i += 1) mean += model.alpha[i] * k[i];
  const l = gpCholesky(model);
  // forward substitution: v = L^-1 k*, so that the variance removed by the data is v . v
  const v = new Float64Array(n);
  let vv = 0;
  for (let i = 0; i < n; i += 1) {
    let s = k[i];
    for (let j = 0; j < i; j += 1) s -= l[i * n + j] * v[j];
    v[i] = s / l[i * n + i];
    vv += v[i] * v[i];
  }
  const variance = Math.max(0, gpKernelDiag(model.kernel, z) + model.noise - vv);
  return { mean: mean * model.y_std + model.y_mean, sd: Math.max(Math.sqrt(variance) * model.y_std, 1e-9) };
}

/** One quantile level of the boosting: the log size. The trees compare a 32-bit input, as scikit-learn's do (engine 0.5.0 finding). */
function quantileLevel(spec: Kind<'quantile-boosting'>['models'][string], z32: number[]): number {
  let total = 0;
  for (const tree of spec.trees) total += walk(tree, z32);
  return spec.init + spec.learning_rate * total;
}

const SITE_MEAN_REASON = {
  en: 'the site-centred residual needs the mean design of the site’s planned blasts, and none was given',
  es: 'el residuo centrado por sitio necesita el diseño medio de las voladuras planificadas del sitio, y no se dio ninguno',
};

const ANCHOR_SITE_MEAN_REASON = {
  en: 'the shrunk anchor needs site_mean, the site means of ln k1, ln XB and ln H/B of its blasts, and none was given',
  es: 'el ancla contraída necesita site_mean, las medias del sitio de ln k1, ln XB y ln H/B de sus voladuras, y no se dio ninguna',
};

/** The same reason for the imputed-diameter form of the shrunk anchor: it also says how its ln k1 enters (the engine's text). */
const IMPUTED_SITE_MEAN_REASON = {
  en: 'the shrunk anchor needs site_mean, the site means of ln k1, ln XB and ln H/B of its blasts, and none was given; ln k1 of a blast without a published hole diameter is its scale-free term plus imputed_half_ln_d',
  es: 'el ancla contraída necesita site_mean, las medias del sitio de ln k1, ln XB y ln H/B de sus voladuras, y no se dio ninguna; ln k1 de una voladura sin diámetro de barreno publicado es su término sin escala más imputed_half_ln_d',
};

/** The reader abstains on a `predictive` object that leaves no room for a variance estimate (the engine never exports one). */
const PREDICTIVE_PARAMETERS_REASON = {
  en: 'the predictive of the shrunk anchor needs more training rows than training sites, at least two sites and positive variances, and the document has none that does',
  es: 'el predictivo del ancla contraída necesita más filas de entrenamiento que sitios de entrenamiento, al menos dos sitios y varianzas positivas, y el documento no tiene ninguno que lo cumpla',
};

const SCALE_FREE_SITE_MEAN_REASON = {
  en: 'the scale-free anchor needs site_mean, the four site means of the scale-free term, ln E, ln XB and ln H/B of its blasts, and none was given',
  es: 'el ancla de Kuznetsov sin escala necesita site_mean, las cuatro medias del sitio del término sin escala, ln E, ln XB y ln H/B de sus voladuras, y no se dio ninguna',
};

const noRockFactor = (site: string | null | undefined, lang: Lang) =>
  lang === 'es' ? `no hay factor de roca disponible para ${site ?? 'el sitio'}` : `no rock factor is available for ${site ?? 'the site'}`;

/** The plausible-range guard of a size, shared by the arms that return one. */
function plausibleSize(model: PortableModel, value: number, interval: [number, number] | undefined, lang: Lang): LearnedResult {
  const [low, high] = model.plausible_x50_m;
  if (!Number.isFinite(value) || value < low || value > high) {
    return {
      value: null,
      ...(interval === undefined ? {} : { interval: null }),
      reason:
        lang === 'es'
          ? `el modelo devolvió ${spoken(value.toPrecision(4), lang)} m, fuera del rango plausible de tamaños de fragmento, de ${spoken(String(low), lang)} a ${spoken(String(high), lang)} m`
          : `the model returned ${value.toPrecision(4)} m, outside the plausible fragment range ${low} to ${high} m`,
    };
  }
  return interval === undefined ? { value, reason: null } : { value, interval, reason: null };
}

/**
 * Predict a mean fragment size, in metres, or the reason the arm would refuse, written in `lang` (BL-049: the live
 * engine's reasons read in the language of the page, as the baked ones do; English by default).
 */
export function predictModel(model: PortableModel, x: number[], lang: Lang = 'en', options: PredictOptions = {}): LearnedResult {
  let value: number;
  switch (model.kind) {
    case 'pooled-rock-factor': {
      const at = pooledAt(model, Math.log(x[FEATURE_ORDER.indexOf('E_GPa')]));
      return { value: Math.exp(at.q[1]), interval: [Math.exp(at.q[0]), Math.exp(at.q[2])], reason: null };
    }
    case 'site-centred-residual': {
      const siteMean = options.siteMean;
      if (!siteMean || siteMean.length !== model.inputs.length || siteMean.some((v) => !Number.isFinite(v))) {
        return { value: null, interval: null, reason: SITE_MEAN_REASON[lang] };
      }
      if ('ref' in model.anchor) throw new Error('resolve the residual with resolveModel before predicting');
      const byName = Object.fromEntries(FEATURE_ORDER.map((name, i) => [name, x[i]]));
      const z = model.inputs.map((name, i) => byName[name] - siteMean[i]);
      let correction = model.baseline;
      for (const tree of model.trees) correction += walkHgb(tree, z);
      const at = pooledAt(model.anchor as Kind<'pooled-rock-factor'>, Math.log(byName.E_GPa));
      // the pooled interval moved so that its median is this arm's point (the engine's `_factor_parts`)
      const shift = at.anchor + correction - at.q[1];
      return { value: Math.exp(at.anchor + correction), interval: [Math.exp(at.q[0] + shift), Math.exp(at.q[2] + shift)], reason: null };
    }
    case 'shrunk-anchor': {
      // The engine's reader for the shrunk Kuznetsov anchor: a size in metres from the inputs and the site means.
      const siteMean = options.anchorSiteMean;
      if (!siteMean || siteMean.length !== 3 || siteMean.some((v) => !Number.isFinite(v))) {
        // A null `imputed_half_ln_d` is the shrunk anchor of engine 0.6.0, unchanged; a number is the imputed-diameter form.
        return { value: null, reason: (model.imputed_half_ln_d == null ? ANCHOR_SITE_MEAN_REASON : IMPUTED_SITE_MEAN_REASON)[lang] };
      }
      const byName = Object.fromEntries(FEATURE_ORDER.map((name, i) => [name, x[i]]));
      let lnA: number;
      if (model.transfer) {
        if (!model.rock_factor) throw new Error('a transfer shrunk anchor carries its rock-factor line');
        lnA = model.rock_factor.intercept + model.rock_factor.slope * Math.log(byName.E_GPa);
      } else {
        const factor = options.site ? model.rock_factors?.[options.site] : undefined;
        if (factor === undefined) return { value: null, reason: noRockFactor(options.site, lang) };
        lnA = Math.log(factor);
      }
      const level = lnA + siteMean[0];
      let within = 0;
      for (let i = 0; i < model.gamma.length; i += 1) within += model.gamma[i] * (Math.log(byName[model.inputs[i]]) - siteMean[i + 1]);
      const size = Math.min(Math.exp((1 - model.w) * (level + within) + model.w * model.grand_mean_ln_m), byName.XB_m);
      // Engine 0.8.0: the censored Student-t predictive of ln x50, centred at the log of the point (so its median is the
      // point), censored above at ln XB. A document of engine 0.7.0 has no `predictive` object: the point stands, with no interval.
      const predictive = model.predictive;
      if (!predictive) return { ...plausibleSize(model, size, undefined, lang), interval: null };
      const spread = predictiveScaleAndDf(predictive, options.diameterImputed === true);
      if (spread === null) return { value: null, interval: null, reason: PREDICTIVE_PARAMETERS_REASON[lang] };
      const [lnLow, lnHigh] = censoredStudentTInterval(Math.log(size), spread.scale, spread.df, Math.log(byName.XB_m), 0.9);
      return plausibleSize(model, size, [Math.exp(lnLow), Math.exp(lnHigh)], lang);
    }
    case 'scale-free-anchor': {
      // The engine's reader for the scale-free Kuznetsov anchor: a size in metres and its interval from the inputs and
      // the four site means. No hole diameter, no site name and no geometry: Miami is answered like every other site.
      const siteMean = options.scaleFreeSiteMean;
      if (!siteMean || siteMean.length !== 4 || siteMean.some((v) => !Number.isFinite(v))) {
        return { value: null, interval: null, reason: SCALE_FREE_SITE_MEAN_REASON[lang] };
      }
      const byName = Object.fromEntries(FEATURE_ORDER.map((name, i) => [name, x[i]]));
      const { diameter_free: wD, block: wX } = model.weights;
      const levelD = model.rock_factor.intercept + model.rock_factor.slope * siteMean[1] + siteMean[0] + model.c_diameter_free;
      const levelX = siteMean[2] + model.c_block;
      let within = 0;
      for (let i = 0; i < model.gamma.length; i += 1) within += model.gamma[i] * (Math.log(byName[model.inputs[i]]) - siteMean[i + 2]);
      const lp = wD * levelD + wX * levelX + (1 - wD - wX) * model.grand_mean_ln_m + (wD + wX) * within;
      const size = Math.min(Math.exp(lp), byName.XB_m);
      const half = model.z90 * model.interval_sd_ln;
      return plausibleSize(model, size, [size * Math.exp(-half), size * Math.exp(half)], lang);
    }
    case 'gaussian-process': {
      const z = standardised(model.standardise, x);
      const { mean, sd } = gpPosterior(model, z);
      const [lo, hi] = mixtureQuantiles([1], [mean], [sd], [0.05, 0.95]);
      return plausibleSize(model, Math.exp(mean), [Math.exp(lo), Math.exp(hi)], lang);
    }
    case 'quantile-boosting': {
      const z32 = standardised(model.standardise, x).map(f32);
      const levels = model.levels.map((a) => quantileLevel(model.models[String(a)], z32));
      const middle = quantileLevel(model.models['0.5'], z32);
      // crossed levels are put in order, so the band always holds the point
      return plausibleSize(model, Math.exp(middle), [Math.exp(Math.min(...levels)), Math.exp(Math.max(...levels))], lang);
    }
    case 'kuznetsov-transfer': {
      const e = x[FEATURE_ORDER.indexOf('E_GPa')];
      return { value: Math.exp(model.rock_factor.intercept + model.rock_factor.slope * Math.log(e)), reason: null };
    }
    case 'power-law': {
      const g = group(model.router, x);
      const coefficients = model.groups[String(g)];
      if (!coefficients) return { value: null, reason: lang === 'es' ? `no hay ecuación reajustada para el grupo ${g}` : `no refitted equation for group ${g}` };
      value = coefficients.intercept;
      for (let i = 0; i < x.length; i += 1) value *= x[i] ** coefficients.exponents[i];
      break;
    }
    case 'network': {
      const g = group(model.router, x);
      const spec = model.groups[String(g)];
      if (!spec) return { value: null, reason: lang === 'es' ? `no se entrenó ninguna red para el grupo ${g}` : `no network was trained for group ${g}` };
      const scaled = x.map((v, i) => {
        const span = spec.maximum[i] - spec.minimum[i];
        return span === 0 ? 0.5 : (v - spec.minimum[i]) / span;
      });
      const nIn = x.length;
      const nH = spec.n_hidden;
      const cut = nIn * nH;
      let sum = 0;
      for (const w of spec.networks) {
        let raw = 0;
        for (let j = 0; j < nH; j += 1) {
          let a = 0;
          for (let i = 0; i < nIn; i += 1) a += scaled[i] * w[i * nH + j];
          raw += logistic(a + w[cut + j]) * w[cut + nH + j];
        }
        raw += w[cut + 2 * nH];
        const clamped = Math.min(1, Math.max(0, raw));
        sum += clamped * (spec.target_high - spec.target_low) + spec.target_low;
      }
      value = sum / spec.networks.length;
      break;
    }
    case 'svr': {
      const z = standardised(model.standardise, x);
      let total = model.intercept;
      for (let k = 0; k < model.dual_coef.length; k += 1) {
        const sv = model.support_vectors[k];
        let kernel: number;
        if (model.kernel === 'rbf') {
          let d = 0;
          for (let i = 0; i < z.length; i += 1) d += (sv[i] - z[i]) ** 2;
          kernel = Math.exp(-model.gamma * d);
        } else {
          let dot = 0;
          for (let i = 0; i < z.length; i += 1) dot += sv[i] * z[i];
          kernel = (model.gamma * dot + model.coef0) ** model.degree;
        }
        total += model.dual_coef[k] * kernel;
      }
      value = total;
      break;
    }
    case 'forest': {
      const z32 = standardised(model.standardise, x).map(f32);
      value = forestValue(model.trees, z32);
      break;
    }
    case 'xgboost': {
      const z32 = standardised(model.standardise, x).map(f32);
      value = xgbValue(model.base_score, model.trees, z32);
      break;
    }
    case 'stacking': {
      if ('ref' in model.forest || 'ref' in model.boosting) {
        throw new Error('resolve the stacked model with resolveModel before predicting');
      }
      const z32 = standardised(model.standardise, x).map(f32);
      const forest = forestValue(model.forest.trees, z32);
      const boosting = xgbValue(model.boosting.base_score, model.boosting.trees, z32);
      value = model.meta.coef[0] * forest + model.meta.coef[1] * boosting + model.meta.intercept;
      break;
    }
    default:
      return { value: null, reason: lang === 'es' ? 'tipo de modelo desconocido' : 'unknown model kind' };
  }
  return plausibleSize(model, value, undefined, lang);
}

/** Every fitted arm of a models file, resolved and ready, keyed by arm name. */
export function fittedArms(file: ModelsFile): Record<string, PortableModel> {
  return Object.fromEntries(Object.keys(file.arms).map((name) => [name, resolveModel(name, file)]));
}

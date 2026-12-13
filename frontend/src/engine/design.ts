/**
 * A blast design, and every arm's answer on it, computed in the browser.
 *
 * One function answers for every arm, so the every-model view and the response surface are the same engine: the
 * closed forms recompute in TypeScript (`live.ts`), and the fitted arms walk the case's own models file, the models
 * fitted without the case's campaign (`learned.ts`). A changed design has not been fired, so nothing computed here is
 * a score.
 */

import type { BlastRow, Lang, ModelsFile, VariantDef } from '../lib/contract.types';
import { num } from '../lib/format';
import { fittedArms, predictModel } from './learned';
import {
  cappedAtInSituBlock,
  kuznetsovX50M,
  patternFromRatios,
  percentile,
  PLAUSIBLE_X50_M,
  publishedRegression,
  rosinRammler,
  sieveGrid,
  uniformityIndex,
  type LiveBlast,
} from './live';

export const FEATURES: (keyof LiveBlast)[] = ['S_over_B', 'H_over_B', 'B_over_D', 'T_over_B', 'Pf_kg_m3', 'XB_m', 'E_GPa'];

/** The training envelope, as the source paper's own summary table prints it. */
export const ENVELOPE: Record<keyof LiveBlast, [number, number]> = {
  S_over_B: [1.0, 1.75],
  H_over_B: [1.33, 6.82],
  B_over_D: [17.98, 39.47],
  T_over_B: [0.5, 4.67],
  Pf_kg_m3: [0.22, 1.26],
  XB_m: [0.02, 2.35],
  E_GPa: [9.57, 60],
};

/** Control ranges: wider than the envelope, so leaving it is possible and visible. */
export const RANGE: Record<keyof LiveBlast, [number, number, number]> = {
  S_over_B: [0.8, 2.2, 0.01],
  H_over_B: [1, 8, 0.05],
  B_over_D: [15, 45, 0.1],
  T_over_B: [0.3, 5, 0.01],
  Pf_kg_m3: [0.15, 1.5, 0.01],
  XB_m: [0.02, 3, 0.01],
  E_GPa: [5, 70, 0.1],
};

/** The arms that answer for a changed design: every arm that predicts a size from the design. */
export const DESIGN_ARMS = [
  'kuznetsov',
  'kuznetsov-transfer',
  'kuznetsov-capped',
  'published-regression',
  'refitted-regression',
  'published-neural-net',
  'svr-rbf',
  'random-forest',
  'xgboost',
  'stacking',
  'gaussian-process',
  'quantile-boosting',
  'pooled-rock-factor',
  'site-centred-residual',
  'shrunk-anchor',
  'shrunk-anchor-transfer',
  'scale-free-anchor',
  'shrunk-anchor-imputed',
] as const;

/**
 * The two shrunk Kuznetsov anchors (engine 0.6.0). They return a size in metres, not a factor, so they are not in
 * `FACTOR_ARMS`; they centre on the site's planned designs, as the residual does, and the published form reads the
 * site's published rock factor. From engine 0.8.0 each returns the 90 percent interval of its censored predictive.
 */
const ANCHOR_ARMS: readonly string[] = ['shrunk-anchor', 'shrunk-anchor-transfer'];

/**
 * The scale-free Kuznetsov anchor (engine 0.7.0). It returns a size in metres and its interval, so it is not in
 * `FACTOR_ARMS`; it reads no hole diameter and no site name, centres on the site's planned designs as the residual and
 * the shrunk anchors do, and answers a site with no absolute geometry (Miami), where the anchors refuse.
 */
const SCALE_FREE_ARM = 'scale-free-anchor';

/**
 * The shrunk Kuznetsov anchor with an imputed hole diameter (engine 0.7.0). It returns a size in metres, not a factor, so
 * it is not in `FACTOR_ARMS`; it is a shrunk anchor (same reader, `anchorSiteMean`), but it needs no geometry: a planned
 * design of a site without absolute geometry takes its scale-free term plus the document's `imputed_half_ln_d` as its
 * ln k1, so it answers Miami, where the two shrunk anchors refuse. From engine 0.8.0 it returns the censored predictive
 * interval, widened by its imputation variance for a design without a published hole diameter.
 */
const IMPUTED_ARM = 'shrunk-anchor-imputed';

/** The arms that return a factor, not a size: the answer is the Kuznetsov size at that factor, and so is its interval. */
const FACTOR_ARMS: readonly string[] = ['kuznetsov-transfer', 'pooled-rock-factor', 'site-centred-residual'];

export const DEFAULT_HOLE_MM = 165;

export interface Answer {
  value: number | null;
  reason: string | null;
  /** The arm's 90 percent interval in metres, for an arm that returns one (engine 0.5.0); absent for the others. */
  interval?: [number, number] | null;
}

export interface DesignContext {
  /** The case's recovered rock factor for the Kuznetsov predictor, or null where the site has no geometry. */
  rockFactor: number | null;
  /** The case's training-scope models, or null while they load. */
  models: ModelsFile | null;
  lang: Lang;
  /** The planned blasts of the case's site: the residual learner centres on their mean design. Absent or empty: it says so. */
  siteDesigns?: LiveBlast[] | null;
  /** Where the case's own blast sits in `siteDesigns`: a changed design replaces it when the shrunk anchors centre on the site. Absent: none is replaced. */
  siteDesignIndex?: number | null;
  /** The case's site, whose published rock factor the published form of the shrunk anchor reads. */
  site?: string | null;
  /** Per planned design of `siteDesigns`, whether its blast has absolute geometry: the imputed anchor takes the imputed ln k1 only where it has none. Absent: every design has it unless `noGeometryReason` is set. */
  siteHasGeometry?: boolean[] | null;
  /** Why the case's site has no absolute geometry, in the interface language, or null where it has one: the two methods that need it abstain. */
  noGeometryReason?: string | null;
}

/** The design of a blast as fired: its seven ratios. */
export function designOf(blast: BlastRow): LiveBlast {
  return Object.fromEntries(FEATURES.map((k) => [k, blast.features[k]])) as unknown as LiveBlast;
}

/** One variant of a case: one ratio moved by a multiplier, as the bake applies it (`apply_variant`). */
export function applyVariant(design: LiveBlast, variant: VariantDef | undefined): LiveBlast {
  if (!variant || variant.field === 'none' || !(variant.field in design)) return design;
  const field = variant.field as keyof LiveBlast;
  return { ...design, [field]: design[field] * variant.factor };
}

/** The ratios a design moves outside the corpus envelope; a prediction there is an extrapolation. */
export const outsideEnvelope = (design: LiveBlast): (keyof LiveBlast)[] =>
  FEATURES.filter((k) => design[k] < ENVELOPE[k][0] || design[k] > ENVELOPE[k][1]);

const two = (v: number, lang: Lang) => num(v, 2, lang);

/** Why a design is not a blast, in the interface language, or null if it is one (the engine's own rule). */
export function designRefusal(design: LiveBlast, lang: Lang): string | null {
  if (design.T_over_B >= design.H_over_B) {
    return lang === 'es'
      ? `el taco mide ${two(design.T_over_B, lang)} bordos en un banco de ${two(design.H_over_B, lang)} bordos de alto, así que no hay columna de carga`
      : `the stemming is ${two(design.T_over_B, lang)} burdens in a bench ${two(design.H_over_B, lang)} burdens tall, so there is no charge column`;
  }
  const charged = 1 - design.T_over_B / design.H_over_B;
  if (charged < 0.05) {
    const pct = num(charged * 100, 1, lang);
    return lang === 'es'
      ? `solo el ${pct} por ciento del barreno lleva explosivo después del taco`
      : `only ${pct} percent of the hole carries explosive after stemming`;
  }
  return null;
}

function plausible(value: number, lang: Lang): Answer {
  return Number.isFinite(value) && value >= PLAUSIBLE_X50_M[0] && value <= PLAUSIBLE_X50_M[1]
    ? { value, reason: null }
    : { value: null, reason: lang === 'es' ? 'fuera del rango plausible de tamaño' : 'outside the plausible size range' };
}

/** The mean of an arm's non-modulus inputs over the site's planned blasts, in the order of the arm's `inputs`; undefined when there are none. */
function siteMeanOf(model: unknown, designs: LiveBlast[] | null | undefined): number[] | undefined {
  const names = (model as { inputs?: string[] }).inputs;
  if (!names || !designs?.length) return undefined;
  return names.map((name) => designs.reduce((sum, d) => sum + (d as unknown as Record<string, number>)[name], 0) / designs.length);
}

/**
 * The site means the shrunk anchors' reader takes: ln of the Kuznetsov size at a rock factor of one, ln XB_m and
 * ln H/B, over the site's planned designs with the changed blast in place of the case's own. With no site designs the
 * design is centred on itself (a within-site term of zero). A planned design that is not a blast is left out, as the
 * bake leaves it out.
 */
export function anchorSiteMeanOf(design: LiveBlast, holeMm: number, ctx: Pick<DesignContext, 'siteDesigns' | 'siteDesignIndex' | 'lang'>): number[] {
  const planned = ctx.siteDesigns?.length ? ctx.siteDesigns.map((d, i) => (i === ctx.siteDesignIndex ? design : d)) : [design];
  const usable = planned.filter((d) => designRefusal(d, ctx.lang) === null);
  const rows = usable.length ? usable : [design];
  const mean = (value: (d: LiveBlast) => number) => rows.reduce((sum, d) => sum + value(d), 0) / rows.length;
  return [
    mean((d) => Math.log(kuznetsovX50M(patternFromRatios(d, holeMm), 1))),
    mean((d) => Math.log(d.XB_m)),
    mean((d) => Math.log(d.H_over_B)),
  ];
}

/**
 * The scale-free term of a design: ln of the Kuznetsov size in metres at a rock factor of one and a hole diameter of one
 * metre. It is evaluated on the design's own ratios at a diameter of 1000 mm, a device that is no reconstruction of any
 * real pattern: the diameter of a site is never read, so a site with none is answered like the others. It mirrors
 * `blastfrag.scalefree.scale_free_term` (stemming T/B times the burden, no subdrill, ANFO, no deviation, not staggered).
 */
export const scaleFreeTerm = (design: LiveBlast): number => Math.log(kuznetsovX50M(patternFromRatios(design, 1000), 1));

/**
 * The four site means the scale-free anchor's reader takes: the scale-free term, ln E_GPa, ln XB_m and ln H/B over the
 * site's planned designs with the changed blast in place of the case's own, all of them, with or without geometry. With
 * no site designs the design is centred on itself (a within-site term of zero). A planned design that is not a blast is
 * left out, as the bake leaves it out.
 */
export function scaleFreeSiteMeanOf(design: LiveBlast, ctx: Pick<DesignContext, 'siteDesigns' | 'siteDesignIndex' | 'lang'>): number[] {
  const planned = ctx.siteDesigns?.length ? ctx.siteDesigns.map((d, i) => (i === ctx.siteDesignIndex ? design : d)) : [design];
  const usable = planned.filter((d) => designRefusal(d, ctx.lang) === null);
  const rows = usable.length ? usable : [design];
  const mean = (value: (d: LiveBlast) => number) => rows.reduce((sum, d) => sum + value(d), 0) / rows.length;
  return [mean(scaleFreeTerm), mean((d) => Math.log(d.E_GPa)), mean((d) => Math.log(d.XB_m)), mean((d) => Math.log(d.H_over_B))];
}

/**
 * The three site means the imputed-diameter anchor's reader takes: ln k1, ln XB_m and ln H/B over EVERY planned design of
 * the site, with the changed blast in place of the case's own. ln k1 is the Kuznetsov size at a rock factor of one for a
 * design with absolute geometry (at `holeMm`) and, for one without it, the scale-free term plus `halfLnD` (the model's
 * `imputed_half_ln_d`, the engine's own rule). With no site designs the design is centred on itself. A planned design
 * that is not a blast is left out, as the bake leaves it out.
 */
export function imputedSiteMeanOf(
  design: LiveBlast,
  holeMm: number,
  halfLnD: number,
  ctx: Pick<DesignContext, 'siteDesigns' | 'siteDesignIndex' | 'siteHasGeometry' | 'noGeometryReason' | 'lang'>,
): number[] {
  const own = !ctx.noGeometryReason;
  const planned = ctx.siteDesigns?.length
    ? ctx.siteDesigns.map((d, i): [LiveBlast, boolean] => [i === ctx.siteDesignIndex ? design : d, ctx.siteHasGeometry?.[i] ?? own])
    : [[design, own] as [LiveBlast, boolean]];
  const usable = planned.filter(([d]) => designRefusal(d, ctx.lang) === null);
  const rows = usable.length ? usable : [[design, own] as [LiveBlast, boolean]];
  const mean = (value: (d: LiveBlast, geometry: boolean) => number) => rows.reduce((sum, [d, g]) => sum + value(d, g), 0) / rows.length;
  return [
    mean((d, g) => (g ? Math.log(kuznetsovX50M(patternFromRatios(d, holeMm), 1)) : scaleFreeTerm(d) + halfLnD)),
    mean((d) => Math.log(d.XB_m)),
    mean((d) => Math.log(d.H_over_B)),
  ];
}

/** A cache of the fitted arms per models file, so a grid of designs does not rebuild them per cell. */
const armsCache = new WeakMap<ModelsFile, ReturnType<typeof fittedArms>>();
function armsOf(models: ModelsFile) {
  let arms = armsCache.get(models);
  if (!arms) {
    arms = fittedArms(models);
    armsCache.set(models, arms);
  }
  return arms;
}

/** One arm's answer on a design, or its refusal with a reason; undefined while a fitted arm's models load. */
export function answerOnDesign(arm: string, design: LiveBlast, holeMm: number, ctx: DesignContext): Answer | undefined {
  const refusal = designRefusal(design, ctx.lang);
  if (refusal) return { value: null, reason: refusal };
  const pattern = patternFromRatios(design, holeMm);
  const es = ctx.lang === 'es';
  switch (arm) {
    case 'kuznetsov':
      return ctx.rockFactor === null
        ? { value: null, reason: es ? 'sin factor de roca recuperado para este sitio' : 'no recovered rock factor for this site' }
        : plausible(kuznetsovX50M(pattern, ctx.rockFactor), ctx.lang);
    case 'kuznetsov-capped': {
      // The cap reads the design's own in-situ block, so moving that ratio below the Kuznetsov size shows it bind.
      const base = answerOnDesign('kuznetsov', design, holeMm, ctx);
      return !base || base.value === null ? base : plausible(cappedAtInSituBlock(base.value, design.XB_m), ctx.lang);
    }
    case 'published-regression':
      return plausible(publishedRegression(design).x50M, ctx.lang);
    default: {
      if (!ctx.models) return undefined;
      const arms = armsOf(ctx.models);
      const model = arms[arm];
      if (!model) return undefined;
      const x = FEATURES.map((k) => design[k]);
      if (arm === SCALE_FREE_ARM) return predictModel(model, x, ctx.lang, { scaleFreeSiteMean: scaleFreeSiteMeanOf(design, ctx) });
      if (arm === IMPUTED_ARM) {
        const half = (model as { imputed_half_ln_d?: number | null }).imputed_half_ln_d;
        // A document without its imputed level behaves as the transfer anchor: it takes the geometry it needs or refuses.
        if (half == null) {
          if (ctx.noGeometryReason) return { value: null, reason: ctx.noGeometryReason };
          return predictModel(model, x, ctx.lang, { anchorSiteMean: anchorSiteMeanOf(design, holeMm, ctx), site: ctx.site });
        }
        // The imputed ln k1 enters the point for a design without absolute geometry, and the imputation variance widens its
        // interval in the same place (engine 0.8.0): the changed design is the case's own blast, so it takes the case's flag.
        const geometry = (ctx.siteDesignIndex != null ? ctx.siteHasGeometry?.[ctx.siteDesignIndex] : undefined) ?? !ctx.noGeometryReason;
        return predictModel(model, x, ctx.lang, { anchorSiteMean: imputedSiteMeanOf(design, holeMm, half, ctx), site: ctx.site, diameterImputed: !geometry });
      }
      if (ANCHOR_ARMS.includes(arm)) {
        if (ctx.noGeometryReason) return { value: null, reason: ctx.noGeometryReason };
        return predictModel(model, x, ctx.lang, { anchorSiteMean: anchorSiteMeanOf(design, holeMm, ctx), site: ctx.site });
      }
      if (FACTOR_ARMS.includes(arm)) {
        if (arm !== 'kuznetsov-transfer' && ctx.noGeometryReason) return { value: null, reason: ctx.noGeometryReason, interval: null };
        const siteMean = arm === 'site-centred-residual' ? siteMeanOf(model, ctx.siteDesigns) : undefined;
        const out = predictModel(model, x, ctx.lang, { siteMean });
        if (out.value === null) return { value: null, reason: out.reason ?? (es ? 'sin factor de roca' : 'no rock factor'), interval: null };
        const answer = plausible(kuznetsovX50M(pattern, out.value), ctx.lang);
        if (answer.value === null || !out.interval) return { ...answer, interval: null };
        // The Kuznetsov size grows with the factor, so the interval maps end to end.
        const band: [number, number] = [kuznetsovX50M(pattern, out.interval[0]), kuznetsovX50M(pattern, out.interval[1])];
        return { ...answer, interval: band.every(Number.isFinite) ? band : null };
      }
      return predictModel(model, x, ctx.lang);
    }
  }
}

/** Every design arm's answer on a design. */
export function answersOnDesign(design: LiveBlast, holeMm: number, ctx: DesignContext): Record<string, Answer | undefined> {
  return Object.fromEntries(DESIGN_ARMS.map((arm) => [arm, answerOnDesign(arm, design, holeMm, ctx)]));
}

const GRID = sieveGrid();

/**
 * The 80 percent passing size of a design, from a mean size and the design's own uniformity (Cunningham's index on
 * the Rosin-Rammler curve). A declared choice: no learned arm predicts a curve, so its P80 takes the Kuz-Ram shape.
 */
export function p80Of(x50M: number, design: LiveBlast, holeMm: number): number {
  const curve = rosinRammler(x50M, uniformityIndex(patternFromRatios(design, holeMm)), GRID);
  return percentile(curve.passing, GRID, 0.8);
}

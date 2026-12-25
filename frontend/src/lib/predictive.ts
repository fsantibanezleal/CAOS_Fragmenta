/**
 * What the pages read of the censored predictive of the shrunk anchors (engine 0.8.0), all of it from the committed benchmark:
 * the coverage of the 90 percent intervals by site at zero revealed blasts (computed from the intervals of the held-out run and the
 * measured sizes of the corpus, because the engine writes no per-site coverage), the scores by number of revealed blasts, and where
 * the gain over the comparator sits (the blasts with a hole diameter against the blasts without one). Nothing here is typed in.
 */

import type { BenchmarkArtifact } from './contract.types';
import { isGrouped } from './contract.types';

/** The id of the outcome in `verdict.proposed_methods` and the key of `extensions` (with an underscore). */
export const PREDICTIVE_ID = 'anchor-predictive';
/** The arm the criterion is written for: the imputed anchor answers every blast, so it is the one scored over all of them. */
export const PREDICTIVE_ARM = 'shrunk-anchor-imputed';

export type PredictiveExtension = NonNullable<NonNullable<BenchmarkArtifact['extensions']>['anchor_predictive']>;

/** The coverage of the 90 percent intervals at one site. */
export interface SiteCoverage {
  site: string;
  n: number;
  inside: number;
  share: number;
}

/**
 * The share of each held-out site's blasts whose measured size lies inside the arm's 90 percent interval, with no blast of the
 * site revealed (the run holds each site out whole). The sites come out ordered from the lowest share to the highest. Null when the
 * artifact has no intervals for the arm.
 */
export function siteCoverage(b: BenchmarkArtifact, arm: string = PREDICTIVE_ARM): SiteCoverage[] | null {
  const block = b.protocols['leave-one-site-out']?.arms[arm];
  const bands = isGrouped(block) ? block.intervals_90_m : undefined;
  if (!bands) return null;
  const bySite = new Map<string, { n: number; inside: number }>();
  for (const row of b.corpus_rows) {
    const band = bands[row.blast_id];
    if (!band) continue;
    const cell = bySite.get(row.site) ?? { n: 0, inside: 0 };
    cell.n += 1;
    if (band[0] <= row.x50_m && row.x50_m <= band[1]) cell.inside += 1;
    bySite.set(row.site, cell);
  }
  return [...bySite.entries()]
    .map(([site, c]) => ({ site, n: c.n, inside: c.inside, share: c.inside / c.n }))
    .sort((a, c) => a.share - c.share || a.site.localeCompare(c.site));
}

/** One line of the table by number of revealed blasts. */
export interface ShotRow {
  k: number;
  coverage: number | null;
  width: number | null;
  crpsAll: number | null;
  crpsGeometry: number | null;
}

/** The scores of the anchor's predictive by number of revealed blasts, on every blast and on the blasts with a hole diameter. */
export function shotRows(ext: PredictiveExtension): ShotRow[] {
  const geometry = new Map((ext.k_shot.geometry.by_k ?? []).map((r) => [r.k, r.anchor]));
  return (ext.k_shot.all.by_k ?? []).map((r) => ({
    k: r.k,
    coverage: r.anchor.coverage_90,
    width: r.anchor.mean_log_width_90,
    crpsAll: r.anchor.crps_ln,
    crpsGeometry: geometry.get(r.k)?.crps_ln ?? null,
  }));
}

/** The mean CRPS difference to the comparator over all blasts, over the blasts with a hole diameter, and over the rest. */
export interface GainSplit {
  comparator: string;
  all: { n: number; difference: number };
  geometry: { n: number; difference: number };
  rest: { n: number; difference: number } | null;
}

/**
 * Where the gain over the comparator sits: the mean CRPS of the arm and of the comparator are in the artifact on every blast and on
 * the blasts with a hole diameter, with the number of blasts scored, so the mean difference on the remaining blasts (those without a
 * hole diameter) follows by subtraction. Null when the artifact lacks either score.
 */
export function gainSplit(b: BenchmarkArtifact, ext: PredictiveExtension): GainSplit | null {
  const comparator = ext.comparator;
  if (!comparator) return null;
  const grouped = b.protocols['leave-one-site-out'].arms;
  const own = grouped[PREDICTIVE_ARM];
  const other = grouped[comparator];
  if (!isGrouped(own) || !isGrouped(other)) return null;
  const cell = (block: typeof own, support: 'all' | 'geometry') => block.supports[support].distribution ?? null;
  const [oa, og, ca, cg] = [cell(own, 'all'), cell(own, 'geometry'), cell(other, 'all'), cell(other, 'geometry')];
  if (!oa || !og || !ca || !cg) return null;
  if (oa.crps_ln === null || og.crps_ln === null || ca.crps_ln === null || cg.crps_ln === null) return null;
  const all = { n: oa.n_scored, difference: oa.crps_ln - ca.crps_ln };
  const geometry = { n: og.n_scored, difference: og.crps_ln - cg.crps_ln };
  const n = all.n - geometry.n;
  const rest = n > 0 ? { n, difference: (all.n * all.difference - geometry.n * geometry.difference) / n } : null;
  return { comparator, all, geometry, rest };
}

/**
 * The proposed methods whose outcome the benchmark carries under `verdict.proposed_methods`; the two forms of the shrunk anchor are
 * one method. The mine hypotheses, the percent under one size and the whole size curve are counted apart: they are no arms, and the
 * outcome of each is a declared test, in `mine_hypotheses`, in `share_passing` and in `size_curve`.
 */
const METHOD_IDS = ['pooled-rock-factor', 'site-centred-residual', 'shrunk-anchor', 'scale-free-anchor', 'shrunk-anchor-imputed', PREDICTIVE_ID] as const;

/** How many methods this product proposes, counted from the outcomes the artifact carries (all of them when there is no artifact yet). */
export function proposedMethodCount(b: BenchmarkArtifact | null | undefined): number {
  const pm = b?.verdict.proposed_methods;
  if (!b) return METHOD_IDS.length + 3;
  return METHOD_IDS.filter((id) => !!pm?.[id]).length + (b.mine_hypotheses ? 1 : 0) + (b.share_passing ? 1 : 0) + (b.size_curve ? 1 : 0);
}

const WORDS = {
  en: ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
  es: ['ningún', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'],
} as const;

/** A count in words, in the interface language ("six", "seis"); the figure itself beyond nine. */
export function countWord(n: number, lang: 'en' | 'es'): string {
  return n >= 0 && n < WORDS[lang].length ? WORDS[lang][n] : String(n);
}

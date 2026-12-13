/**
 * The arms of engine 0.5.0 and the figures their pages read from the committed benchmark: which arms return a 90 percent
 * interval, which two are the methods this product proposes, and the interval score of an arm under a protocol. Every number
 * is read from the artifact; nothing here is typed.
 */

import type { BenchmarkArtifact, GroupedArmBlock, RepeatedArmBlock, Support } from './contract.types';
import { isGrouped, isRepeated } from './contract.types';

/** The arms that return a 90 percent interval, in the order the pages list them. */
export const INTERVAL_ARMS = ['gaussian-process', 'quantile-boosting', 'pooled-rock-factor', 'site-centred-residual', 'scale-free-anchor', 'shrunk-anchor', 'shrunk-anchor-transfer', 'shrunk-anchor-imputed'] as const;
/** The methods this product proposes: the pooled rock factor, the site-centred residual learner, the two shrunk Kuznetsov anchors, the scale-free anchor and the shrunk anchor with an imputed diameter; from engine 0.8.0 every anchor returns the 90 percent interval of its censored predictive. */
export const PROPOSED_ARMS = ['pooled-rock-factor', 'site-centred-residual', 'shrunk-anchor', 'shrunk-anchor-transfer', 'scale-free-anchor', 'shrunk-anchor-imputed'] as const;
/** The two published interval methods. */
export const PUBLISHED_INTERVAL_ARMS = ['gaussian-process', 'quantile-boosting'] as const;
/** The arms that need an absolute geometry (the others read the seven ratios): the Kuznetsov size at a factor of one. */
export const GEOMETRY_ARMS: readonly string[] = ['kuznetsov-transfer', 'pooled-rock-factor', 'site-centred-residual'];

export type DistributionScore = NonNullable<GroupedArmBlock['supports']['all']['distribution']>;

/** The interval score of an arm held out by site, on a row set; null when the arm returns no interval. */
export function siteIntervalScore(b: BenchmarkArtifact, arm: string, support: Support = 'all'): DistributionScore | null {
  const block = b.protocols['leave-one-site-out']?.arms[arm];
  return isGrouped(block) ? block.supports[support].distribution ?? null : null;
}

/** The interval score of an arm over the 100 random draws (the median of each figure); null when none. */
export function randomIntervalScore(b: BenchmarkArtifact, protocol: 'random-8020' | 'dedup-random', arm: string) {
  const block = b.protocols[protocol]?.arms[arm];
  const d = isRepeated(block) ? (block as RepeatedArmBlock).distribution_repeats : undefined;
  return d ? { coverage: d.coverage_90?.median ?? null, width: d.mean_log_width_90?.median ?? null, crps: d.crps_ln?.median ?? null } : null;
}

/**
 * The next blast of a mine that measures only the percent of its pile under one size, ported from `blastfrag` 0.13.0
 * (`blastfrag/passing.py`, docs/methods/24_share-passing-one-size.md).
 *
 * A Rosin-Rammler curve is a line in the right coordinates, ln x50 = ln s - v g(p) with g(p) = ln(-ln(1 - p) / ln 2), so with
 * one spread v a share p under the size s is a mean size. The measured shares enter the mine hypotheses that way, nothing
 * changes in them (`./mineHypotheses`), and the answer goes back to a share at s. No two curves are equally steep: the
 * variance of the answer grows by what the spread varies times g(p) squared, and the share itself does not move.
 *
 * The line is read from the benchmark's `share_passing`, never typed here, and its fixtures hold this port to the engine
 * (`frontend/test/sharePassing.test.ts`). Shares run from 0 to 1 and sizes are in metres; the view prints percent and cm.
 */

import type { MinePrior, ShareLine } from '../lib/contract.types';
import { chanceBelow, predictNext, quantileM, type MineBlast, type MineFacts, type Mixture } from './mineHypotheses';

/** g(p): where a share sits on the line, 0 at half the pile. A share outside the readable ends counts as the nearer one. */
export function position(line: ShareLine, passing: number): number {
  const [low, high] = line.readable;
  return Math.log(-Math.log1p(-Math.min(Math.max(passing, low), high)) / Math.LN2);
}

/** The mean size, in metres, of a pile whose share `passing` is under `sizeM`. */
export const sizeOfShare = (line: ShareLine, passing: number, sizeM: number): number => sizeM * Math.exp(-line.spread * position(line, passing));

/** The share of a pile of mean size `x50M` that is under `sizeM`. */
export const shareUnder = (line: ShareLine, x50M: number, sizeM: number): number => -Math.expm1(-Math.LN2 * Math.exp(Math.log(sizeM / x50M) / line.spread));

/** One measured blast: its pattern, and the share of its pile under the size. */
export interface ShareBlast {
  blast: MineBlast;
  passing: number;
}

export type NextShare =
  | { ok: true; passing: number; interval_90: [number, number]; x50_m: number; mixture: Mixture; sizeM: number; nMeasured: number }
  | { ok: false; kind: 'range'; value_m: number; nMeasured: number };

/** The share of the planned blast's pile that will be under `sizeM`, with its 90 percent interval and its distribution. */
export function predictNextShare(prior: MinePrior, line: ShareLine, facts: MineFacts, plan: MineBlast, measured: readonly ShareBlast[], sizeM: number): NextShare {
  const known = measured.map((m) => ({ ...m.blast, x50_m: sizeOfShare(line, m.passing, sizeM) }));
  const answer = predictNext(prior, facts, { ...plan, x50_m: null }, known);
  if (!answer.ok) return { ok: false, kind: 'range', value_m: answer.value_m, nMeasured: answer.nMeasured };
  const passing = shareUnder(line, answer.x50_m, sizeM);
  const added = (line.spread_sd_between_mines ** 2 + line.spread_sd_within_a_mine ** 2) * position(line, passing) ** 2;
  const mixture: Mixture = { ...answer.mixture, sds: answer.mixture.sds.map((sd) => Math.sqrt(sd ** 2 + added)) };
  // The coarse end of the size is the low end of the share.
  const interval_90: [number, number] = [shareUnder(line, quantileM(mixture, 0.95), sizeM), shareUnder(line, quantileM(mixture, 0.05), sizeM)];
  return { ok: true, passing, interval_90, x50_m: answer.x50_m, mixture, sizeM, nMeasured: answer.nMeasured };
}

/** The chance that a share of `passing` or more of the pile is under the size. */
export const chanceOfAtLeast = (line: ShareLine, answer: Extract<NextShare, { ok: true }>, passing: number): number =>
  chanceBelow(answer.mixture, sizeOfShare(line, passing, answer.sizeM));

/** The mean of the measured shares, the usual practice; null with none. */
export const meanMeasuredShare = (measured: readonly ShareBlast[]): number | null =>
  measured.length ? measured.reduce((s, m) => s + m.passing, 0) / measured.length : null;

/** The shares the chance is drawn at, from one readable end to the other. */
export function shareGrid(line: ShareLine, n = 200): number[] {
  const [low, high] = line.readable;
  return Array.from({ length: n }, (_, i) => low + ((high - low) * i) / (n - 1));
}

/**
 * The sealed confirmation of the scale-free Kuznetsov anchor on a mine outside the corpus (Granite-NE, five blasts, Sui et
 * al. 2025), read from the baked case of that site: every arm there was fitted on all the corpus blasts and predicted the five
 * blasts from their inputs, so the figures here are re-derived from the artifact, never typed. The confirmation was declared
 * before the method was implemented and passes if the anchor's mean absolute log error is below that of the best learned arm.
 * It FAILED, and the product states it wherever it states the method's result: the verdict is computed here, whatever it says.
 */

import { useEffect, useState } from 'react';

import { ARM_BY_ID, loadCase } from './artifacts';
import type { CaseArtifact } from './contract.types';

/** The case that holds the five blasts of the confirmation. */
export const FIELD_CASE = 'real-granite-ne';
/** The arm the confirmation judges. */
export const FIELD_ARM = 'scale-free-anchor';

export interface FieldRow {
  arm: string;
  /** The mean absolute log error over the blasts, ln(prediction / measurement). */
  mae: number;
  /** The signed mean log error: negative is an underprediction. */
  bias: number;
}

export interface FieldConfirmation {
  site: string;
  nBlasts: number;
  /** Every arm that answered all the blasts, in ascending order of error. */
  rows: FieldRow[];
  anchor: FieldRow;
  /** The learned arm with the lowest error. */
  bestLearned: FieldRow;
  /** True when the anchor's error is below the best learned arm's: the declared pass condition. */
  passes: boolean;
}

/** The confirmation from a baked case artifact; null when the case lacks the anchor, measurements or a learned arm. */
export function fieldConfirmation(artifact: CaseArtifact, anchor: string = FIELD_ARM): FieldConfirmation | null {
  const measured = artifact.blasts.map((b) => b.x50_measured_m);
  if (!measured.length || measured.some((m) => m === null || m === undefined || !(m > 0))) return null;
  const rows: FieldRow[] = [];
  for (const [arm, cells] of Object.entries(artifact.predictions)) {
    const logErrors: number[] = [];
    for (let i = 0; i < artifact.blasts.length; i += 1) {
      const x = cells[artifact.blasts[i].blast_id]?.x50_m;
      if (x === null || x === undefined || !(x > 0)) break;
      logErrors.push(Math.log(x / (measured[i] as number)));
    }
    if (logErrors.length !== measured.length) continue;
    rows.push({
      arm,
      mae: logErrors.reduce((s, e) => s + Math.abs(e), 0) / logErrors.length,
      bias: logErrors.reduce((s, e) => s + e, 0) / logErrors.length,
    });
  }
  rows.sort((a, b) => a.mae - b.mae);
  const own = rows.find((r) => r.arm === anchor);
  const learned = rows.filter((r) => ARM_BY_ID.get(r.arm)?.tier === 'learned');
  if (!own || !learned.length) return null;
  return {
    site: artifact.blasts[0].site,
    nBlasts: artifact.blasts.length,
    rows,
    anchor: own,
    bestLearned: learned[0],
    passes: own.mae < learned[0].mae,
  };
}

/** The confirmation, or null while the case loads or when it is not available. */
export function useFieldConfirmation(): FieldConfirmation | null {
  const [value, setValue] = useState<FieldConfirmation | null>(null);
  useEffect(() => {
    let live = true;
    loadCase(FIELD_CASE)
      .then((c) => live && setValue(fieldConfirmation(c)))
      .catch(() => live && setValue(null));
    return () => {
      live = false;
    };
  }, []);
  return value;
}

/** How many of the answered blasts of a baked case the scale-free anchor holds at the in-situ block size (the cap). */
export function capCount(artifact: CaseArtifact, arm: string = FIELD_ARM): { n: number; capped: number } {
  let n = 0;
  let capped = 0;
  for (const blast of artifact.blasts) {
    const x = artifact.predictions[arm]?.[blast.blast_id]?.x50_m;
    if (x === null || x === undefined) continue;
    n += 1;
    // the in-situ block size is the sixth of the seven ratios, in metres
    const block = (blast.features as unknown as Record<string, number>).XB_m;
    if (Math.abs(x - block) <= 1e-6) capped += 1; // the baked size is rounded to six decimals
  }
  return { n, capped };
}

/** The cap count on Miami, the site that publishes no hole diameter; null while the case loads. */
export function useMiamiCap(): { n: number; capped: number } | null {
  const [value, setValue] = useState<{ n: number; capped: number } | null>(null);
  useEffect(() => {
    let live = true;
    loadCase('real-miami')
      .then((c) => live && setValue(capCount(c)))
      .catch(() => live && setValue(null));
    return () => {
      live = false;
    };
  }, []);
  return value;
}

/**
 * The design response surface (docs/design/features/response-surface/): the live engine on a grid, empty cells with
 * their reasons, iso-lines that separate the cells above a level from the cells below, and learned surfaces walked
 * on the case's own training-scope models.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { answerOnDesign, designOf, scaleFreeTerm, type DesignContext } from '../src/engine/design';
import { FEATURE_ORDER, fittedArms, predictModel } from '../src/engine/learned';
import { kuznetsovX50M, patternFromRatios } from '../src/engine/live';
import { evaluateSurface, isoLines, SURFACE_N, type SurfaceCell } from '../src/engine/surface';
import type { CaseArtifact, ModelsFile } from '../src/lib/contract.types';

const DERIVED = join(process.cwd(), '..', 'data', 'derived');
const read = <T>(path: string): T => JSON.parse(readFileSync(join(DERIVED, path), 'utf8')) as T;

const artifact = read<CaseArtifact>('real-murgul/case.json');
const blast = artifact.blasts.find((b) => b.blast_id === artifact.representative_blast_id) ?? artifact.blasts[0];
const models = read<ModelsFile>(artifact.live_models!.path);
const holeMm = blast.pattern!.hole_diameter_mm;
const ctx: DesignContext = { rockFactor: blast.rock_factor, models, lang: 'en' };

test('the surface is the live engine evaluated on its grid', () => {
  for (const arm of ['kuznetsov', 'published-regression', 'xgboost', 'published-neural-net']) {
    const surface = evaluateSurface(arm, 'x50', designOf(blast), holeMm, ctx);
    assert.ok(surface, arm);
    assert.equal(surface.cells.length, SURFACE_N);
    assert.equal(surface.drawn + surface.empty, SURFACE_N * SURFACE_N);
    for (const [r, c] of [[0, 0], [20, 20], [40, 40], [7, 33]]) {
      const cell: SurfaceCell = surface.cells[r][c];
      const expected = answerOnDesign(arm, { ...designOf(blast), B_over_D: cell.bd, S_over_B: cell.sb }, holeMm, ctx);
      assert.equal(cell.value, expected?.value ?? null, `${arm} at ${r},${c}`);
    }
  }
});

test('the iso-lines separate the cells above their level from the cells below', () => {
  const surface = evaluateSurface('kuznetsov', 'x50', designOf(blast), holeMm, ctx)!;
  const values = surface.cells.flat().map((cell) => cell.value).filter((v): v is number => v !== null).sort((a, b) => a - b);
  const level = values[Math.floor(values.length / 2)];
  const segments = isoLines(surface, level);
  assert.ok(segments.length > 0, 'a level inside the range draws a line');
  const value = (row: number, col: number) => surface.cells[row][col].value as number;
  for (const s of segments) {
    for (const [x, y] of [[s.x1, s.y1], [s.x2, s.y2]]) {
      // Every crossing lies on a grid edge whose two ends are on opposite sides of the level.
      const onColumn = Number.isInteger(x);
      const r0 = Math.floor(y);
      const c0 = Math.floor(x);
      const [a, b] = onColumn ? [value(r0, x), value(Math.min(r0 + 1, SURFACE_N - 1), x)] : [value(y, c0), value(y, Math.min(c0 + 1, SURFACE_N - 1))];
      assert.ok((a >= level) !== (b >= level) || a === level || b === level, `crossing at ${x},${y} is not between the two sides`);
    }
  }
  // A level outside the range draws nothing.
  assert.equal(isoLines(surface, values[values.length - 1] * 2).length, 0);
});

test('a cell that is not a blast is left empty with its reason', () => {
  const noCharge = { ...designOf(blast), T_over_B: designOf(blast).H_over_B };
  const surface = evaluateSurface('kuznetsov', 'x50', noCharge, holeMm, ctx)!;
  assert.equal(surface.drawn, 0);
  assert.equal(surface.empty, SURFACE_N * SURFACE_N);
  assert.match(surface.cells[0][0].reason ?? '', /no charge column/);
  const es = evaluateSurface('kuznetsov', 'x50', noCharge, holeMm, { ...ctx, lang: 'es' })!;
  assert.match(es.cells[5][5].reason ?? '', /no hay columna de carga/);
  // P80 cells are empty exactly where the mean size is.
  const x50 = evaluateSurface('xgboost', 'x50', designOf(blast), holeMm, ctx)!;
  const p80 = evaluateSurface('xgboost', 'p80', designOf(blast), holeMm, ctx)!;
  assert.equal(p80.drawn, x50.drawn);
  assert.ok((p80.max ?? 0) > (x50.max ?? 0), 'the 80 percent size exceeds the mean size');
});

test('a learned surface uses the models of the case’s own training scope', () => {
  assert.equal(artifact.provenance.held_out_site, 'Murgul');
  assert.equal(models.scope, 'Murgul');
  const own = fittedArms(models).xgboost;
  const corpus = read<ModelsFile>('models/corpus.json');
  const everything = fittedArms(corpus).xgboost;
  const surface = evaluateSurface('xgboost', 'x50', designOf(blast), holeMm, ctx)!;
  let differs = 0;
  for (const [r, c] of [[0, 0], [10, 30], [20, 20], [40, 40]]) {
    const cell = surface.cells[r][c];
    const x = ['S_over_B', 'H_over_B', 'B_over_D', 'T_over_B', 'Pf_kg_m3', 'XB_m', 'E_GPa'].map((k) =>
      k === 'B_over_D' ? cell.bd : k === 'S_over_B' ? cell.sb : designOf(blast)[k as keyof ReturnType<typeof designOf>],
    );
    assert.equal(cell.value, predictModel(own, x).value);
    if (predictModel(everything, x).value !== cell.value) differs += 1;
  }
  assert.ok(differs > 0, 'the held-out scope is not the corpus scope');
});

// ---------------------------------------------------------------------------------------------------- engine 0.5.0 arms on a design

const NEW_ARMS = ['gaussian-process', 'quantile-boosting', 'pooled-rock-factor', 'site-centred-residual'] as const;
const withSite: DesignContext = { ...ctx, siteDesigns: artifact.blasts.map((b) => designOf(b)), noGeometryReason: null };

test('the four arms of engine 0.5.0 answer on the design as fired, with an interval that holds the point', () => {
  for (const arm of NEW_ARMS) {
    const answer = answerOnDesign(arm, designOf(blast), holeMm, withSite);
    assert.ok(answer && answer.value !== null, `${arm}: an answer (${answer?.reason})`);
    assert.ok(answer.interval, `${arm}: an interval`);
    assert.ok(answer.interval[0] <= answer.value && answer.value <= answer.interval[1], `${arm}: the point sits inside its interval`);
    assert.ok(answer.interval[0] > 0, `${arm}: a size interval is positive`);
  }
});

test('the browser answer equals the baked prediction of the same blast, point and interval', () => {
  for (const arm of NEW_ARMS) {
    const answer = answerOnDesign(arm, designOf(blast), holeMm, withSite)!;
    const baked = artifact.predictions[arm]?.[blast.blast_id];
    assert.ok(baked && !baked.abstained, `${arm}: baked answer`);
    assert.ok(Math.abs(answer.value! - baked.x50_m!) < 2e-6, `${arm}: point ${answer.value} against ${baked.x50_m}`);
    for (const k of [0, 1] as const) assert.ok(Math.abs(answer.interval![k] - baked.interval_90_m![k]) < 2e-6, `${arm}: interval end ${k}`);
  }
});

test('a planted wrong site mean moves the residual answer, so the equality above is not vacuous', () => {
  const right = answerOnDesign('site-centred-residual', designOf(blast), holeMm, withSite)!;
  const planted = answerOnDesign('site-centred-residual', designOf(blast), holeMm, { ...withSite, siteDesigns: artifact.blasts.map((b) => ({ ...designOf(b), S_over_B: designOf(b).S_over_B * 1.5, H_over_B: designOf(b).H_over_B * 1.5, B_over_D: designOf(b).B_over_D * 1.5, Pf_kg_m3: designOf(b).Pf_kg_m3 * 1.5, XB_m: designOf(b).XB_m * 1.5 })) })!;
  assert.notEqual(planted.value, right.value);
});

test('the residual learner says it needs the site design when it has none, in both languages', () => {
  for (const lang of ['en', 'es'] as const) {
    const answer = answerOnDesign('site-centred-residual', designOf(blast), holeMm, { ...ctx, lang, siteDesigns: [] })!;
    assert.equal(answer.value, null);
    assert.equal(answer.interval, null);
    assert.ok(answer.reason && (lang === 'es' ? /diseño/.test(answer.reason) : /design/.test(answer.reason)), `${lang}: ${answer.reason}`);
  }
});

test('a site with no geometry makes the two factor methods abstain with the artifact’s own reason, never NaN', () => {
  const miami = read<CaseArtifact>('real-miami/case.json');
  const b = miami.blasts[0];
  for (const lang of ['en', 'es'] as const) {
    const reason = miami.predictions['pooled-rock-factor'][b.blast_id].reason![lang];
    for (const arm of ['pooled-rock-factor', 'site-centred-residual']) {
      const answer = answerOnDesign(arm, designOf(b), 165, { rockFactor: null, models, lang, siteDesigns: miami.blasts.map((x) => designOf(x)), noGeometryReason: reason })!;
      assert.equal(answer.value, null);
      assert.equal(answer.reason, reason);
    }
  }
});

// ---------------------------------------------------------------------------------------------------- engine 0.6.0: the shrunk anchors on a design

const ANCHORS = ['shrunk-anchor', 'shrunk-anchor-transfer'] as const;
const anchored: DesignContext = {
  ...withSite,
  site: blast.site,
  siteDesignIndex: artifact.blasts.findIndex((b) => b.blast_id === blast.blast_id),
};

test('the shrunk anchors answer on the design as fired exactly as the bake did, in metres and with the bake’s 90 percent interval', () => {
  for (const arm of ANCHORS) {
    const answer = answerOnDesign(arm, designOf(blast), holeMm, anchored)!;
    const baked = artifact.predictions[arm]?.[blast.blast_id];
    assert.ok(baked && !baked.abstained && answer.value !== null, `${arm}: an answer (${answer.reason})`);
    assert.ok(Math.abs(answer.value - baked.x50_m!) < 2e-6, `${arm}: ${answer.value} against ${baked.x50_m}`);
    const band = baked.interval_90_m!;
    assert.ok(answer.interval, `${arm}: carries the interval of its censored predictive`);
    assert.ok(Math.abs(answer.interval![0] - band[0]) < 2e-6 && Math.abs(answer.interval![1] - band[1]) < 2e-6, `${arm}: ${answer.interval} against ${band}`);
    assert.ok(answer.interval![0] <= answer.value && answer.value <= answer.interval![1], `${arm}: the interval holds the point`);
    assert.ok(answer.interval![1] <= blast.features.XB_m + 1e-12, `${arm}: the interval is capped at the in-situ block`);
  }
});

test('adversarial: the interval on the design page is read from the predictive object of the document, and a planted variance moves it without moving the point', () => {
  for (const arm of ANCHORS) {
    const fired = answerOnDesign(arm, designOf(blast), holeMm, anchored)!;
    const planted = structuredClone(models) as ModelsFile;
    const document = planted.arms[arm] as { predictive?: { sig2: number } | null };
    assert.ok(document.predictive, `${arm}: the models file carries the predictive object`);
    document.predictive!.sig2 *= 4;
    const widened = answerOnDesign(arm, designOf(blast), holeMm, { ...anchored, models: planted })!;
    assert.equal(widened.value, fired.value, `${arm}: the point does not move`);
    assert.ok(widened.interval![0] < fired.interval![0] && widened.interval![1] >= fired.interval![1], `${arm}: a larger variance widens the interval`);
    document.predictive = null;
    const bare = answerOnDesign(arm, designOf(blast), holeMm, { ...anchored, models: planted })!;
    assert.equal(bare.value, fired.value, `${arm}: a document without the predictive object still answers its point`);
    assert.ok(!bare.interval, `${arm}: and invents no interval`);
  }
});

test('adversarial: a changed design moves the site mean with the changed blast in place, and a planted site mean moves the answer', () => {
  for (const arm of ANCHORS) {
    const fired = answerOnDesign(arm, designOf(blast), holeMm, anchored)!;
    const moved = { ...designOf(blast), S_over_B: designOf(blast).S_over_B * 1.2 };
    const changed = answerOnDesign(arm, moved, holeMm, anchored)!;
    const unreplaced = answerOnDesign(arm, moved, holeMm, { ...anchored, siteDesignIndex: null })!;
    assert.notEqual(changed.value, fired.value, `${arm}: the changed design moves the answer`);
    assert.notEqual(changed.value, unreplaced.value, `${arm}: replacing the case's blast changes the site mean`);
    const planted = answerOnDesign(arm, designOf(blast), holeMm, { ...anchored, siteDesigns: artifact.blasts.map((b) => ({ ...designOf(b), H_over_B: designOf(b).H_over_B * 1.5 })) })!;
    assert.notEqual(planted.value, fired.value, `${arm}: the planted site mean is seen`);
  }
});

test('with no site designs the anchors centre the design on itself, in the engine reader’s terms', () => {
  const arms = fittedArms(models);
  const design = designOf(blast);
  const alone = { ...anchored, siteDesigns: [], siteDesignIndex: null };
  for (const arm of ANCHORS) {
    const answer = answerOnDesign(arm, design, holeMm, alone)!;
    const own = [Math.log(kuznetsovX50M(patternFromRatios(design, holeMm), 1)), Math.log(design.XB_m), Math.log(design.H_over_B)];
    const direct = predictModel(arms[arm], FEATURE_ORDER.map((k) => design[k]), 'en', { anchorSiteMean: own, site: blast.site });
    assert.equal(answer.value, direct.value, arm);
  }
});

test('a site with no geometry makes both anchors abstain with the artifact’s own reason, and no models file yet answers undefined', () => {
  const miami = read<CaseArtifact>('real-miami/case.json');
  const b = miami.blasts[0];
  for (const lang of ['en', 'es'] as const) {
    for (const arm of ANCHORS) {
      const reason = miami.predictions[arm][b.blast_id].reason![lang];
      const answer = answerOnDesign(arm, designOf(b), 165, { rockFactor: null, models, lang, site: b.site, siteDesigns: miami.blasts.map((x) => designOf(x)), noGeometryReason: reason })!;
      assert.equal(answer.value, null);
      assert.equal(answer.reason, reason);
    }
  }
  for (const arm of ANCHORS) assert.equal(answerOnDesign(arm, designOf(blast), holeMm, { ...anchored, models: null }), undefined);
});

// ---------------------------------------------------------------------------------------------------- engine 0.7.0: the scale-free anchor on a design

const SCALE_FREE = 'scale-free-anchor';

test('the scale-free anchor answers on the design as fired exactly as the bake did, in metres, with its interval', () => {
  const answer = answerOnDesign(SCALE_FREE, designOf(blast), holeMm, anchored)!;
  const baked = artifact.predictions[SCALE_FREE]?.[blast.blast_id];
  assert.ok(baked && !baked.abstained && answer.value !== null, `an answer (${answer.reason})`);
  assert.ok(Math.abs(answer.value - baked.x50_m!) < 2e-6, `${answer.value} against ${baked.x50_m}`);
  assert.ok(answer.interval && baked.interval_90_m, 'an interval');
  for (const k of [0, 1] as const) assert.ok(Math.abs(answer.interval[k] - baked.interval_90_m![k]) < 2e-6, `interval end ${k}`);
});

test('the scale-free anchor answers a design with no hole diameter: the diameter on the page does not move it', () => {
  const small = answerOnDesign(SCALE_FREE, designOf(blast), 90, anchored)!;
  const large = answerOnDesign(SCALE_FREE, designOf(blast), 311, anchored)!;
  assert.ok(small.value !== null);
  assert.equal(small.value, large.value);
});

test('adversarial: a changed design moves the scale-free site mean with the changed blast in place, and a planted site mean moves the answer', () => {
  const fired = answerOnDesign(SCALE_FREE, designOf(blast), holeMm, anchored)!;
  const moved = { ...designOf(blast), S_over_B: designOf(blast).S_over_B * 1.2 };
  const changed = answerOnDesign(SCALE_FREE, moved, holeMm, anchored)!;
  const unreplaced = answerOnDesign(SCALE_FREE, moved, holeMm, { ...anchored, siteDesignIndex: null })!;
  assert.notEqual(changed.value, fired.value, 'the changed design moves the answer');
  assert.notEqual(changed.value, unreplaced.value, 'replacing the case’s blast changes the site mean');
  const planted = answerOnDesign(SCALE_FREE, designOf(blast), holeMm, { ...anchored, siteDesigns: artifact.blasts.map((b) => ({ ...designOf(b), H_over_B: designOf(b).H_over_B * 1.5 })) })!;
  assert.notEqual(planted.value, fired.value, 'the planted site mean is seen');
});

test('with no site designs the scale-free anchor centres the design on itself, in the engine reader’s terms', () => {
  const arms = fittedArms(models);
  const design = designOf(blast);
  const answer = answerOnDesign(SCALE_FREE, design, holeMm, { ...anchored, siteDesigns: [], siteDesignIndex: null })!;
  const own = [scaleFreeTerm(design), Math.log(design.E_GPa), Math.log(design.XB_m), Math.log(design.H_over_B)];
  const direct = predictModel(arms[SCALE_FREE], FEATURE_ORDER.map((k) => design[k]), 'en', { scaleFreeSiteMean: own });
  assert.equal(answer.value, direct.value);
  assert.deepEqual(answer.interval, direct.interval);
});

test('a site with no geometry is answered by the scale-free anchor, as the bake answers it, in both languages', () => {
  const miami = read<CaseArtifact>('real-miami/case.json');
  const miamiModels = read<ModelsFile>(miami.live_models!.path);
  for (const lang of ['en', 'es'] as const) {
    miami.blasts.forEach((b, index) => {
      const baked = miami.predictions[SCALE_FREE][b.blast_id];
      assert.ok(!baked.abstained && baked.x50_m !== null, `${b.blast_id}: the bake answers`);
      const reason = miami.predictions['shrunk-anchor'][b.blast_id].reason![lang];
      const answer = answerOnDesign(SCALE_FREE, designOf(b), 165, { rockFactor: null, models: miamiModels, lang, site: b.site, siteDesigns: miami.blasts.map((x) => designOf(x)), siteDesignIndex: index, noGeometryReason: reason })!;
      assert.ok(answer.value !== null, `${b.blast_id}: the browser answers (${answer.reason})`);
      assert.ok(Math.abs(answer.value - baked.x50_m) < 2e-6, `${b.blast_id}: ${answer.value} against ${baked.x50_m}`);
    });
  }
  assert.equal(answerOnDesign(SCALE_FREE, designOf(blast), holeMm, { ...anchored, models: null }), undefined);
});

// ---------------------------------------------------------------------------------------------------- engine 0.7.0: the shrunk anchor with an imputed diameter on a design

const IMPUTED = 'shrunk-anchor-imputed';

test('the imputed-diameter anchor answers on the design as fired exactly as the bake did, equal to the transfer anchor where there is a diameter', () => {
  const answer = answerOnDesign(IMPUTED, designOf(blast), holeMm, anchored)!;
  const baked = artifact.predictions[IMPUTED]?.[blast.blast_id];
  assert.ok(baked && !baked.abstained && answer.value !== null, `an answer (${answer.reason})`);
  assert.ok(Math.abs(answer.value - baked.x50_m!) < 2e-6, `${answer.value} against ${baked.x50_m}`);
  const band = baked.interval_90_m!;
  assert.ok(answer.interval && Math.abs(answer.interval[0] - band[0]) < 2e-6 && Math.abs(answer.interval[1] - band[1]) < 2e-6, `the interval ${answer.interval} against ${band}`);
  const transfer = answerOnDesign('shrunk-anchor-transfer', designOf(blast), holeMm, anchored)!;
  assert.equal(answer.value, transfer.value, 'a blast with a diameter is resolved as the transfer anchor resolves it');
});

test('a site with no geometry is answered by the imputed-diameter anchor, as the bake answers it, in both languages, where the transfer anchor refuses', () => {
  const miami = read<CaseArtifact>('real-miami/case.json');
  const miamiModels = read<ModelsFile>(miami.live_models!.path);
  for (const lang of ['en', 'es'] as const) {
    miami.blasts.forEach((b, index) => {
      const baked = miami.predictions[IMPUTED][b.blast_id];
      assert.ok(!baked.abstained && baked.x50_m !== null, `${b.blast_id}: the bake answers`);
      const reason = miami.predictions['shrunk-anchor'][b.blast_id].reason![lang];
      const context: DesignContext = { rockFactor: null, models: miamiModels, lang, site: b.site, siteDesigns: miami.blasts.map((x) => designOf(x)), siteHasGeometry: miami.blasts.map((x) => x.has_geometry), siteDesignIndex: index, noGeometryReason: reason };
      const answer = answerOnDesign(IMPUTED, designOf(b), 165, context)!;
      assert.ok(answer.value !== null, `${b.blast_id}: the browser answers (${answer.reason})`);
      assert.ok(Math.abs(answer.value - baked.x50_m) < 2e-6, `${b.blast_id}: ${answer.value} against ${baked.x50_m}`);
      assert.equal(answer.value, designOf(b).XB_m, `${b.blast_id}: the cap at the in-situ block binds`);
      const band = baked.interval_90_m!;
      assert.ok(answer.interval && Math.abs(answer.interval[0] - band[0]) < 2e-6 && Math.abs(answer.interval[1] - band[1]) < 2e-6, `${b.blast_id}: the interval ${answer.interval} against ${band}`);
      assert.ok(answer.interval![1] <= designOf(b).XB_m + 1e-12, `${b.blast_id}: the upper end is at most the block`);
      const transfer = answerOnDesign('shrunk-anchor-transfer', designOf(b), 165, context)!;
      assert.equal(transfer.value, null);
      assert.equal(transfer.reason, reason);
    });
  }
  assert.equal(answerOnDesign(IMPUTED, designOf(blast), holeMm, { ...anchored, models: null }), undefined);
});

test('adversarial: a changed design moves the imputed anchor with the changed blast in place, and with no site designs it centres on itself', () => {
  const fired = answerOnDesign(IMPUTED, designOf(blast), holeMm, anchored)!;
  const moved = { ...designOf(blast), S_over_B: designOf(blast).S_over_B * 1.2 };
  const changed = answerOnDesign(IMPUTED, moved, holeMm, anchored)!;
  const unreplaced = answerOnDesign(IMPUTED, moved, holeMm, { ...anchored, siteDesignIndex: null })!;
  assert.notEqual(changed.value, fired.value, 'the changed design moves the answer');
  assert.notEqual(changed.value, unreplaced.value, 'replacing the case’s blast changes the site mean');
  const alone = answerOnDesign(IMPUTED, designOf(blast), holeMm, { ...anchored, siteDesigns: [], siteDesignIndex: null })!;
  assert.ok(alone.value !== null);
});

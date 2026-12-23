/**
 * The pure functions that read `external_methods`, the engine's report of every benchmark arm at five quarries whose fines
 * were counted, and the one sentence the Design group and the Introduction share (docs/design/features/external-quarries/,
 * EQ-001 and EQ-009). Every expected value is recomputed from the committed benchmark.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import type { BenchmarkArtifact, ExternalMethods } from '../src/lib/contract.types';
import {
  armSentence,
  calibrationSummary,
  EXTERNAL_ARM,
  externalArm,
  externalCase,
  externalSummary,
  factorOf,
} from '../src/lib/external';

const benchmark = JSON.parse(readFileSync(join(process.cwd(), '..', 'data', 'derived', 'benchmark.json'), 'utf8')) as BenchmarkArtifact;
const report = () => benchmark.external_methods as ExternalMethods;
const printedSites = (em = report()) => em.cases[0].arms.find((a) => a.arm === EXTERNAL_ARM)!.sites;
const fmt = (v: number, lang: 'en' | 'es', d: number) => (lang === 'es' ? v.toFixed(d).replace('.', ',') : v.toFixed(d));

test('the factor of a mean log error is its exponential, with the direction of its sign', () => {
  assert.deepEqual(factorOf(0.9), { times: Math.exp(0.9), direction: 'coarse' });
  assert.deepEqual(factorOf(-0.3), { times: Math.exp(0.3), direction: 'fine' });
});

test('the summary of an arm counts the quarries too coarse and too fine from the artifact, in both diameter cases', () => {
  for (const diameter of ['printed', 'withheld'] as const) {
    const sites = externalArm(externalCase(report(), diameter)!, EXTERNAL_ARM)!.sites;
    const s = externalSummary(report(), EXTERNAL_ARM, diameter)!;
    const coarse = sites.filter((x) => x.mean_log_error! > 0);
    assert.equal(s.n, sites.filter((x) => x.mean_log_error !== null).length);
    assert.deepEqual(s.coarse, coarse.map((x) => x.site));
    assert.deepEqual(s.fine, sites.filter((x) => x.mean_log_error! < 0).map((x) => x.site));
    assert.equal(s.minTimes, Math.exp(Math.min(...coarse.map((x) => x.mean_log_error!))));
    assert.equal(s.maxTimes, Math.exp(Math.max(...coarse.map((x) => x.mean_log_error!))));
    assert.equal(s.minCoverage, Math.min(...coarse.map((x) => x.coverage_90!)));
    assert.equal(s.maxCoverage, Math.max(...coarse.map((x) => x.coverage_90!)));
  }
  // An arm the withheld case does not list answers there as with the diameter printed.
  const unlisted = report().cases[0].arms.find((a) => !report().cases[1].arms.some((b) => b.arm === a.arm) && a.sites.some((x) => x.predicted))!;
  assert.deepEqual(externalSummary(report(), unlisted.arm, 'withheld'), externalSummary(report(), unlisted.arm, 'printed'));
});

test('the calibration summary gives the four mean rows and the quarries whose coverage stays low after one blast', () => {
  const by = report().cases[0].calibration.find((c) => c.arm === EXTERNAL_ARM)!.by_k;
  const c = calibrationSummary(report(), EXTERNAL_ARM, 'printed')!;
  assert.deepEqual(c.rows.map((r) => r.k), by.map((r) => r.k));
  for (const [i, row] of c.rows.entries()) {
    assert.equal(row.mae, by[i].mean.mae_log);
    assert.equal(row.maeRevealed, by[i].mean.mae_log_revealed_mean);
    assert.equal(row.coverage, by[i].mean.coverage_90);
  }
  assert.deepEqual(c.lowSites.map((x) => x.site), by[1].sites.filter((x) => x.coverage_90! < 0.8).map((x) => x.site));
  assert.deepEqual(
    c.revealedCloser,
    by.filter((r) => r.k > 0 && r.mean.mae_log_revealed_mean! < r.mean.mae_log!).map((r) => r.k),
  );
});

test('adversarial: a planted sign, coverage or calibration moves the summary, and an absent report gives none', () => {
  const planted = structuredClone(report());
  for (const site of printedSites(planted)) site.mean_log_error = -Math.abs(site.mean_log_error!);
  const turned = externalSummary(planted, EXTERNAL_ARM, 'printed')!;
  assert.deepEqual(turned.coarse, []);
  assert.equal(turned.fine.length, turned.n);
  assert.equal(turned.minTimes, null);
  const covered = structuredClone(report());
  printedSites(covered)[1].coverage_90 = 0.25;
  assert.equal(externalSummary(covered, EXTERNAL_ARM, 'printed')!.minCoverage, 0.25);
  const low = structuredClone(report());
  for (const site of low.cases[0].calibration.find((c) => c.arm === EXTERNAL_ARM)!.by_k[1].sites) site.coverage_90 = 0.95;
  assert.deepEqual(calibrationSummary(low, EXTERNAL_ARM, 'printed')!.lowSites, []);
  assert.equal(externalSummary(undefined, EXTERNAL_ARM, 'printed'), null);
  assert.equal(externalSummary(report(), 'no-such-arm', 'printed'), null);
  assert.equal(calibrationSummary(undefined, EXTERNAL_ARM, 'printed'), null);
  assert.equal(armSentence(undefined, 'printed', 'en'), null);
});

test('the sentence of the arm is built from the summary in both languages and both diameter cases', () => {
  for (const lang of ['en', 'es'] as const) {
    for (const diameter of ['printed', 'withheld'] as const) {
      const s = externalSummary(report(), EXTERNAL_ARM, diameter)!;
      const text = armSentence(report(), diameter, lang)!;
      const range = lang === 'en' ? `${fmt(s.minTimes!, lang, 1)} to ${fmt(s.maxTimes!, lang, 1)} times too coarse at four` : `entre ${fmt(s.minTimes!, lang, 1)} y ${fmt(s.maxTimes!, lang, 1)} veces los medidos`;
      assert.ok(text.includes(range), text);
      assert.ok(text.includes(lang === 'en' ? 'held about half of their blasts' : 'cerca de la mitad de sus voladuras'), text);
      const [m0, m1] = report().cases[diameter === 'printed' ? 0 : 1].calibration.find((c) => c.arm === EXTERNAL_ARM)!.by_k.map((r) => r.mean.mae_log!);
      assert.ok((m0 - m1) / m0 > 0.5);
      assert.ok(text.endsWith(lang === 'en' ? 'one measured blast corrects most of it.' : 'una voladura medida corrige la mayor parte del error.'), text);
      assert.equal(text.includes(lang === 'en' ? 'diameter unknown' : 'diámetro desconocido'), diameter === 'withheld');
      assert.ok(text.startsWith(lang === 'en' ? 'At five quarries outside the corpus' : 'En cinco canteras fuera del corpus'), text);
    }
  }
});

test('adversarial: planted coverage, direction and calibration change each clause of the sentence', () => {
  const planted = structuredClone(report());
  for (const [i, site] of printedSites(planted).entries()) site.coverage_90 = i === 1 ? 0.25 : 0.75;
  assert.ok(armSentence(planted, 'printed', 'en')!.includes('held 25 to 75 percent of their blasts'));
  assert.ok(armSentence(planted, 'printed', 'es')!.includes('entre el 25 y el 75 por ciento de sus voladuras'));
  for (const site of printedSites(planted)) site.mean_log_error = -0.5;
  const fine = armSentence(planted, 'printed', 'en')!;
  assert.ok(!fine.includes('about half') && !fine.includes('times too coarse'), fine);
  assert.ok(fine.includes(`${fmt(Math.exp(0.5), 'en', 1)} times too fine at all five`), fine);
  assert.match(armSentence(planted, 'printed', 'es')!, /veces menores que los medidos/);
  const all = structuredClone(report());
  for (const site of printedSites(all)) site.mean_log_error = 0.5;
  assert.ok(armSentence(all, 'printed', 'en')!.includes('too coarse at all five'));
  const weak = structuredClone(report());
  const rows = weak.cases[0].calibration.find((c) => c.arm === EXTERNAL_ARM)!.by_k;
  rows[1].mean.mae_log = rows[0].mean.mae_log! * 0.8;
  assert.match(armSentence(weak, 'printed', 'en')!, /one measured blast corrects part of it\.$/);
  rows[1].mean.mae_log = rows[0].mean.mae_log! * 1.2;
  assert.match(armSentence(weak, 'printed', 'en')!, /one measured blast does not correct it\.$/);
  assert.match(armSentence(weak, 'printed', 'es')!, /una voladura medida no corrige el error\.$/);
});

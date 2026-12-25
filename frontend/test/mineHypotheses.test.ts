/**
 * The browser port of the mine hypotheses, held to the engine, and the state and the words of the next-blast view
 * (docs/design/features/next-blast/).
 *
 * `blastfrag` 0.12.0 predicts the next blast of a mine from its measured blasts; the bake copies its prior, its declared test
 * and eight answered fixtures into the benchmark as `mine_hypotheses`. This reads the COMMITTED benchmark, the file the site
 * serves: the artifact's numbers are the port's test, never its source.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import {
  blankBlast,
  caseState,
  chanceBelow,
  densityAt,
  densityGridM,
  edited,
  emptyMine,
  exampleState,
  isWrong,
  meanMeasuredM,
  MOST_BLASTS,
  pastedBlasts,
  positive,
  predictNext,
  provenanceOfMine,
  readMine,
  withPasted,
  type MineState,
  type NextBlast,
} from '../src/engine/mineHypotheses';
import type { BenchmarkArtifact, MineHypothesesReport } from '../src/lib/contract.types';
import { question, readings, testSentence } from '../src/lib/mineText';

const DERIVED = join(process.cwd(), '..', 'data', 'derived');
const read = (...parts: string[]) => JSON.parse(readFileSync(join(DERIVED, ...parts), 'utf8'));
const report = (read('benchmark.json') as BenchmarkArtifact).mine_hypotheses as MineHypothesesReport;
const prior = report.prior;
const TOL = 1e-9;
const rel = (got: number, want: number) => Math.abs(got - want) / Math.max(Math.abs(want), 1e-12);

type Fixture = MineHypothesesReport['fixtures'][number];
const run = (f: Fixture, p = prior): NextBlast => predictNext(p, { deposit: f.deposit, country: f.country, size_class: f.size_class }, f.plan, f.measured);

/** The worst relative difference of the port from a fixture's answer, over every number the fixture carries. */
function worst(f: Fixture, got: NextBlast): number {
  if (!got.ok) return Infinity;
  const beliefs = Object.entries(f.answer.beliefs).flatMap(([table, values]) => (values as number[]).map((v, i) => Math.abs(got.beliefs[table as keyof typeof got.beliefs][i] - v)));
  return Math.max(
    rel(got.x50_m, f.answer.x50_m),
    ...f.answer.interval_90_m.map((v, i) => rel(got.interval_90_m[i], v)),
    ...f.answer.cdf.map((v, i) => Math.abs(chanceBelow(got.mixture, f.answer.cdf_at_m[i]) - v)),
    ...beliefs,
  );
}

const answered = (got: NextBlast) => {
  assert.ok(got.ok);
  return got as Extract<NextBlast, { ok: true }>;
};
const example = (name: 'three-alike' | 'three-that-differ' = 'three-alike') => exampleState(report, name) as MineState;
const answerOf = (state: MineState) => {
  const { facts, plan, measured } = readMine(state);
  assert.ok(plan);
  return answered(predictNext(prior, facts, plan, measured));
};

test('the port reproduces every fixture of the committed benchmark to a relative 1e-9', () => {
  assert.equal(report.fixtures.length, 8);
  for (const f of report.fixtures) assert.ok(worst(f, run(f)) <= TOL, `${f.name}: ${worst(f, run(f))}`);
});

test('adversarial: a planted prior moves the port away from the fixtures', () => {
  const planted = structuredClone(prior);
  planted.scatters = planted.scatters.map((v) => v * 1.001);
  for (const f of report.fixtures) assert.ok(worst(f, run(f, planted)) > 1e-6, f.name);
});

test('the examples are the first two fixtures and answer as the engine does', () => {
  for (const name of ['three-alike', 'three-that-differ'] as const) {
    const f = report.fixtures.find((x) => x.name === name) as Fixture;
    const got = answerOf(example(name));
    assert.ok(rel(got.x50_m, f.answer.x50_m) <= TOL, name);
    assert.ok(rel(got.interval_90_m[1], f.answer.interval_90_m[1]) <= TOL, name);
  }
  assert.equal(exampleState(null, 'three-alike'), null);
});

test('a blast is used only when it is whole, and what it lacks is named', () => {
  const state = example();
  assert.equal(readMine(state).measured.length, 3);
  const partly = { ...state, blasts: [state.blasts[0], { ...state.blasts[1], x50_cm: '' }, blankBlast()] };
  const got = readMine(partly);
  assert.equal(got.measured.length, 1);
  assert.deepEqual(got.incomplete, [{ row: 2, lacks: ['x50_cm'] }], 'an empty row is not a partly typed one');
  const noPlan = readMine(emptyMine());
  assert.equal(noPlan.plan, null);
  assert.deepEqual(noPlan.planLacks, ['burden_m', 'spacing_m', 'bench_height_m', 'powder_factor_kg_m3']);
  assert.equal(positive('0,55'), 0.55, 'a decimal comma is a point');
});

test('adversarial: a negative number, a word or an empty cell is refused and named', () => {
  for (const text of ['-3', 'abc', '0', '1e999']) {
    assert.ok(isWrong(text), text);
    const state = example();
    const got = readMine({ ...state, blasts: [{ ...state.blasts[0], burden_m: text }, ...state.blasts.slice(1)] });
    assert.equal(got.measured.length, 2, text);
    assert.deepEqual(got.incomplete, [{ row: 1, lacks: ['burden_m'] }], text);
  }
  assert.ok(!isWrong('') && !isWrong(' 3.5 '));
});

test('rows pasted from a spreadsheet become blasts and one value stays a value', () => {
  assert.equal(pastedBlasts('3.5'), null);
  assert.deepEqual(pastedBlasts('3\t3.5\t10\t0.5\t30\r\n3\t3.5\t10\t0.55\t29\r\n'), [
    { ...blankBlast(), burden_m: '3', spacing_m: '3.5', bench_height_m: '10', powder_factor_kg_m3: '0.5', x50_cm: '30' },
    { ...blankBlast(), burden_m: '3', spacing_m: '3.5', bench_height_m: '10', powder_factor_kg_m3: '0.55', x50_cm: '29' },
  ]);
});

test('adversarial: nine rows with decimal commas and semicolons give eight blasts', () => {
  const rows = pastedBlasts(Array.from({ length: 9 }, (_, i) => `3;3,5;10;0,5${i};3${i}`).join('\n'));
  assert.equal(rows?.length, MOST_BLASTS);
  const got = readMine({ ...example(), blasts: rows ?? [] });
  assert.equal(got.measured.length, 8);
  assert.equal(got.measured[0].spacing_m, 3.5);
  assert.equal(got.measured[7].x50_m, 0.37);
});

test('the chance of a size, the grid and the readings follow the distribution', () => {
  const got = answerOf(example());
  const [lo, hi] = got.interval_90_m;
  assert.ok(Math.abs(chanceBelow(got.mixture, lo) - 0.05) < 1e-9);
  assert.ok(Math.abs(chanceBelow(got.mixture, hi) - 0.95) < 1e-9);
  const grid = densityGridM([got.mixture]);
  assert.ok(grid[0] < lo && grid[grid.length - 1] > hi);
  const area = grid.slice(1).reduce((s, x, i) => s + ((densityAt(got.mixture, x) + densityAt(got.mixture, grid[i])) / 2) * Math.log(x / grid[i]), 0);
  assert.ok(Math.abs(area - 0.998) < 1e-3, `the density holds its chance: ${area}`);
  const mean = meanMeasuredM(readMine(example()).measured) as number;
  assert.ok(Math.abs(mean - Math.cbrt(0.3 * 0.29 * 0.31)) < 1e-12);
  assert.equal(meanMeasuredM([]), null);
  assert.deepEqual(readings(prior).map((r) => r.id), ['scatter', 'level']);
});

test('adversarial: sizes that differ widen the interval and the gap between like blasts', () => {
  const alike = answerOf(example());
  const differ = answerOf(example('three-that-differ'));
  const width = (a: typeof alike) => Math.log(a.interval_90_m[1] / a.interval_90_m[0]);
  assert.ok(width(differ) > 2 * width(alike), `${width(alike)} ${width(differ)}`);
  const gap = readings(prior)[0].value;
  assert.ok(gap(differ.beliefs) > 2 * gap(alike.beliefs), `${gap(alike.beliefs)} ${gap(differ.beliefs)}`);
});

test('the sentence of the test follows the number of blasts and the outcomes of the benchmark', () => {
  const held = (question(report.test, 'predictive').coverage as number) * 100;
  assert.deepEqual(report.test.questions.map((q) => [q.id, q.outcome]), [['predictive', 'supported'], ['none', 'supported'], ['few', 'refuted'], ['many', 'refuted']]);
  for (const n of [1, 3]) {
    const en = testSentence(report, n, 'en');
    assert.match(en, /supports the interval after one to three measured blasts/);
    assert.ok(en.includes(`${held.toFixed(1)} percent`), en);
    assert.match(en, /It did not show the size to be better than/);
    assert.ok(testSentence(report, n, 'es').includes(`${held.toFixed(1).replace('.', ',')} por ciento`));
  }
  assert.match(testSentence(report, 1, 'en'), /better than the measured size\./);
  assert.match(testSentence(report, 0, 'en'), /papers resampled instead of mines, that gain does not hold/);
  assert.match(testSentence(report, 6, 'en'), /asked only about the size, from five on/);
});

test('adversarial: a planted outcome turns the sentence in both languages', () => {
  const planted = structuredClone(report);
  for (const q of planted.test.questions) q.outcome = q.outcome === 'supported' ? 'refuted' : 'supported';
  assert.match(testSentence(planted, 2, 'en'), /did not support the interval/);
  assert.match(testSentence(planted, 2, 'es'), /no sostuvo el intervalo/);
  assert.match(testSentence(planted, 0, 'en'), /did not support that the rock and the country/);
  assert.match(testSentence(planted, 6, 'en'), /the size, better than the mean/);
  const byPaper = structuredClone(report);
  question(byPaper.test, 'none').outcome_by_paper = 'supported';
  assert.ok(!testSentence(byPaper, 0, 'en').includes('does not hold'));
});

const murgul = read('real-murgul', 'case.json');
const synthetic = read('synth-sweep-burden', 'case.json');

test('a real case loads its selected blast as the plan and says nothing where it has no pattern', () => {
  const chosen = murgul.blasts[0];
  const state = caseState(report, murgul.blasts, chosen) as MineState;
  assert.equal(state.loaded, 'case');
  assert.equal(state.invented, false);
  assert.equal(state.country, 'Turkey');
  const got = readMine(state);
  assert.ok(got.plan);
  assert.equal(got.measured.length, Math.min(MOST_BLASTS, murgul.blasts.filter((b: { x50_measured_m: number | null; pattern: unknown }) => b.pattern && b.x50_measured_m).length - 1));
  assert.ok(Math.abs(got.plan.burden_m - chosen.pattern.burden_m) / chosen.pattern.burden_m < 0.005, 'the metres are shown to three figures');
  answerOf(state);
});

test('adversarial: a case without a pattern or a known site does not load', () => {
  assert.equal(caseState(report, synthetic.blasts, synthetic.blasts[0]), null);
  const unknown = { ...murgul.blasts[0], site: 'Nowhere' };
  assert.equal(caseState(report, murgul.blasts, unknown), null);
  assert.equal(caseState(report, murgul.blasts, { ...murgul.blasts[0], pattern: null }), null);
  assert.equal(caseState(null, murgul.blasts, murgul.blasts[0]), null);
});

test('an example stays invented until its rows are replaced', () => {
  const rows = pastedBlasts('3;3.5;10;0.5;30\n3;3.5;10;0.55;29') ?? [];
  assert.equal(provenanceOfMine(example(), 3), 'synthetic');
  assert.equal(provenanceOfMine(emptyMine(), 0), 'synthetic', 'a plan alone is not a blast');
  const own = withPasted(example(), 0, rows);
  assert.equal(provenanceOfMine(own, 2), 'real');
  assert.equal(own.loaded, null);
  const typed = edited(emptyMine(), { blasts: rows });
  assert.equal(provenanceOfMine(typed, 2), 'real', 'blasts typed into an empty table are the reader’s');
  assert.equal(provenanceOfMine(typed, 0), 'synthetic', 'none of them is whole');
});

test('adversarial: one cell typed over an example, a changed country or rows pasted under it leave its numbers invented', () => {
  const rows = pastedBlasts('3;3.5;10;0.5;30\n3;3.5;10;0.55;29') ?? [];
  const cell = edited(example(), { blasts: example().blasts.map((b, i) => (i === 0 ? { ...b, x50_cm: '41' } : b)) });
  for (const state of [cell, edited(example(), { country: 'Chile' }), withPasted(example(), 1, rows), edited(cell, { blasts: cell.blasts.slice(0, 1) })]) {
    assert.equal(state.invented, true);
    assert.equal(state.loaded, null, 'and it is no longer the example');
    assert.equal(provenanceOfMine(state, readMine(state).measured.length), 'synthetic');
  }
});

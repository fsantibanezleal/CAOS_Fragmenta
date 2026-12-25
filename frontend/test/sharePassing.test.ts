/**
 * The next blast of a mine that measures only the percent of its pile under one size: the browser port held to the engine, the
 * two readings of the next-blast view and its words (docs/design/features/share-passing/).
 *
 * `blastfrag` 0.13.0 answers with the share under the size; the bake copies its line, its declared test and six answered
 * fixtures into the benchmark as `share_passing`. This reads the COMMITTED benchmark, the file the site serves: the artifact's
 * numbers are the port's test, never its source.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { blankBlast, edited, emptyMine, exampleState, isWrong, pastedBlasts, percent, readMine, reporting, shareExampleState, type MineState } from '../src/engine/mineHypotheses';
import { chanceOfAtLeast, meanMeasuredShare, position, predictNextShare, shareGrid, shareUnder, sizeOfShare, type NextShare, type ShareBlast } from '../src/engine/sharePassing';
import type { BenchmarkArtifact, MineHypothesesReport, ShareReport } from '../src/lib/contract.types';
import { chanceReadout, shareQuestion, shareStatement, shareTestSentence } from '../src/lib/shareText';
import { leftOut, noAnswer } from '../src/workbench/nextParts';

const DERIVED = join(process.cwd(), '..', 'data', 'derived');
const benchmark = JSON.parse(readFileSync(join(DERIVED, 'benchmark.json'), 'utf8')) as BenchmarkArtifact;
const mines = benchmark.mine_hypotheses as MineHypothesesReport;
const report = benchmark.share_passing as ShareReport;
const { line } = report;
const TOL = 1e-9;
const rel = (got: number, want: number) => Math.abs(got - want) / Math.max(Math.abs(want), 1e-12);

type Fixture = ShareReport['fixtures'][number];
type Answered = Extract<NextShare, { ok: true }>;
const blasts = (f: Fixture): ShareBlast[] => f.measured.map(({ passing, ...blast }) => ({ blast, passing }));
const run = (f: Fixture, l = line): NextShare => predictNextShare(mines.prior, l, { deposit: f.deposit, country: f.country, size_class: f.size_class }, f.plan, blasts(f), f.size_m);
const answered = (got: NextShare): Answered => {
  assert.ok(got.ok);
  return got as Answered;
};

/** The worst relative difference of the port from a fixture's answer, over every number the fixture carries. */
function worst(f: Fixture, l = line): number {
  const got = answered(run(f, l));
  const { answer } = f;
  return Math.max(
    rel(got.passing, answer.passing),
    rel(got.x50_m, answer.x50_m),
    ...answer.interval_90.map((v, i) => rel(got.interval_90[i], v)),
    ...answer.at_least.map((share, i) => Math.abs(chanceOfAtLeast(l, got, share) - answer.chance[i])),
  );
}

const example = (name: 'shares-alike' | 'shares-that-differ' = 'shares-alike') => shareExampleState(report, name) as MineState;
const answerOf = (state: MineState): Answered => {
  const { facts, plan, measured, passing, sieveM } = readMine(state);
  assert.ok(plan && sieveM);
  return answered(predictNextShare(mines.prior, line, facts, plan, measured.map((blast, i) => ({ blast, passing: passing[i] })), sieveM));
};

test('the port reproduces every share fixture of the committed benchmark to a relative 1e-9', () => {
  assert.equal(report.fixtures.length, 6);
  for (const f of report.fixtures) assert.ok(worst(f) <= TOL, `${f.name}: ${worst(f)}`);
});

test('adversarial: a planted spread or a dropped widening moves the port away from the fixtures', () => {
  for (const planted of [{ ...line, spread: line.spread * 1.001 }, { ...line, spread_sd_between_mines: 0, spread_sd_within_a_mine: 0 }]) {
    const measuredOnes = report.fixtures.filter((f) => f.measured.length);
    for (const f of measuredOnes) assert.ok(worst(f, planted) > 1e-6, f.name);
  }
});

test('a share becomes a size and comes back, and a pile without blocks is read at the readable end', () => {
  for (const p of [0.05, 0.5, 0.8, 0.97]) assert.ok(Math.abs(shareUnder(line, sizeOfShare(line, p, 0.6), 0.6) - p) < 1e-12, String(p));
  assert.ok(rel(sizeOfShare(line, 0.5, 0.6), 0.6) < 1e-12, 'half the pile under a size is that size');
  assert.equal(position(line, 1), position(line, line.readable[1]));
  assert.equal(position(line, 0), position(line, line.readable[0]));
  assert.ok(Number.isFinite(position(line, 1)));
});

test('the examples are the first two fixtures and answer as the engine does', () => {
  for (const name of ['shares-alike', 'shares-that-differ'] as const) {
    const f = report.fixtures.find((x) => x.name === name) as Fixture;
    const got = answerOf(example(name));
    assert.ok(rel(got.passing, f.answer.passing) <= TOL, name);
    assert.ok(rel(got.interval_90[0], f.answer.interval_90[0]) <= TOL, name);
  }
  assert.equal(shareExampleState(null, 'shares-alike'), null);
});

test('a blast that reports a percent is used only when it is whole, and what is missing is named', () => {
  const state = example();
  const all = readMine(state);
  assert.deepEqual(all.passing, [0.78, 0.8, 0.82]);
  assert.ok(all.measured.every((b) => b.x50_m === null), 'a percent is not passed off as a size');
  const partly = readMine({ ...state, blasts: [state.blasts[0], { ...state.blasts[1], passing_pct: '' }, { ...state.blasts[2], passing_pct: '120' }, blankBlast()] });
  assert.deepEqual(partly.passing, [0.78]);
  assert.deepEqual(partly.incomplete, [{ row: 2, lacks: ['passing_pct'] }, { row: 3, lacks: ['passing_pct'] }]);
  assert.deepEqual(leftOut(partly, 'en').map((g) => g.text), ['Blasts 2 and 3 are not used: they lack percent under the size.']);
  assert.match(leftOut(partly, 'es')[0].text, /Las voladuras 2 y 3 no se usan: les falta porcentaje bajo el tamaño/);
  const noSize = readMine({ ...state, sieveCm: '' });
  assert.equal(noSize.sieveM, null);
  assert.match(noAnswer(noSize, null, 'en', true), /size the percents are of is missing/);
  assert.match(noAnswer(readMine(emptyMine('share')), null, 'en', true), /The plan still lacks/);
});

test('adversarial: a percent takes both ends and a decimal comma, and nothing outside them', () => {
  assert.deepEqual(['0', '100', '87,5', ' 60 '].map(percent), [0, 1, 0.875, 0.6]);
  for (const text of ['-1', '100.1', 'abc', '']) assert.equal(percent(text), null, text);
  for (const key of ['passing_pct', 'target_pct']) {
    assert.ok(!isWrong('0', key) && !isWrong('', key), key);
    assert.ok(isWrong('101', key) && isWrong('x', key), key);
  }
  assert.ok(isWrong('0') && isWrong('0', 'burden_m'), 'a length is never 0');
  assert.equal(readMine({ ...example(), targetPct: '101' }).targetShare, null);
});

test('changing what the blasts report keeps what was typed and swaps an untouched example', () => {
  const sizes = exampleState(mines, 'three-that-differ') as MineState;
  const swapped = reporting(sizes, 'share', mines, report);
  assert.equal(swapped.loaded, 'shares-that-differ');
  assert.equal(reporting(swapped, 'size', mines, report).loaded, 'three-that-differ');
  assert.equal(reporting(sizes, 'size', mines, report), sizes);
  const typed = edited(sizes, { targetCm: '35' });
  const asked = reporting(typed, 'share', mines, report);
  assert.equal(asked.loaded, null);
  assert.deepEqual([asked.plan, asked.blasts, asked.targetCm], [typed.plan, typed.blasts, '35']);
  const shares = edited(asked, { sieveCm: '60', blasts: asked.blasts.map((b) => ({ ...b, passing_pct: '80' })) });
  assert.deepEqual(readMine(shares).passing, [0.8, 0.8, 0.8]);
  const back = reporting(shares, 'size', mines, report);
  assert.deepEqual(back.blasts.map((b) => b.x50_cm), sizes.blasts.map((b) => b.x50_cm), 'the sizes are still there');
  assert.deepEqual(back.blasts.map((b) => b.passing_pct), ['80', '80', '80'], 'and so are the percents');
});

test('adversarial: the choice moved there and back leaves every cell as it was', () => {
  const typed = edited(exampleState(mines, 'three-that-differ') as MineState, { targetCm: '35' });
  const back = reporting(reporting(typed, 'share', mines, report), 'size', mines, report);
  assert.deepEqual(back, typed);
  const shares = edited(example(), { sieveCm: '75' });
  assert.deepEqual(reporting(reporting(shares, 'size', mines, report), 'share', mines, report), shares);
});

test('every step of the crosshair reads a percent of its own', () => {
  const grid = shareGrid(line);
  for (const lang of ['en', 'es'] as const) assert.equal(new Set(grid.map((p) => chanceReadout(p, 1, lang))).size, grid.length, lang);
  assert.equal(chanceReadout(0.805, 0.664, 'en'), '80.5 % or more of the pile under the size: 66 % chance');
});

test('adversarial: percents read without a decimal repeat from one step to the next', () => {
  const whole = shareGrid(line).map((p) => (p * 100).toFixed(0));
  assert.ok(whole.some((v, i) => v === whole[i - 1]));
});

test('adversarial: nine pasted rows of percents give eight blasts', () => {
  const rows = pastedBlasts(Array.from({ length: 9 }, (_, i) => `3;3,5;10;0,${41 + i};${80 + i},5`).join('\n'), 'share') ?? [];
  assert.equal(rows.length, 8);
  assert.deepEqual([rows[0].passing_pct, rows[7].passing_pct].map((v) => percent(v)), [0.805, 0.875]);
  assert.ok(rows.every((r) => r.x50_cm === ''), 'a percent never lands in the column of the sizes');
});

test('rows pasted from a spreadsheet put their last value where the mine reports it', () => {
  const [row] = pastedBlasts('3\t3.5\t10\t0.5\t100', 'share') ?? [];
  assert.deepEqual(row, { ...blankBlast(), burden_m: '3', spacing_m: '3.5', bench_height_m: '10', powder_factor_kg_m3: '0.5', passing_pct: '100' });
});

test('the chance of at least a percent falls along the axis and agrees with the interval', () => {
  for (const name of ['shares-alike', 'shares-that-differ'] as const) {
    const got = answerOf(example(name));
    const grid = shareGrid(line);
    assert.deepEqual([grid[0], grid[grid.length - 1]], line.readable);
    const chances = grid.map((p) => chanceOfAtLeast(line, got, p));
    chances.slice(1).forEach((c, i) => assert.ok(c <= chances[i], `${name}: ${grid[i + 1]}`));
    assert.ok(Math.abs(chanceOfAtLeast(line, got, got.interval_90[0]) - 0.95) < 1e-9);
    assert.ok(Math.abs(chanceOfAtLeast(line, got, got.interval_90[1]) - 0.05) < 1e-9);
    assert.ok(got.interval_90[0] < got.passing && got.passing < got.interval_90[1]);
  }
  assert.ok(Math.abs((meanMeasuredShare(blasts(report.fixtures[0])) as number) - 0.8) < 1e-12);
  assert.equal(meanMeasuredShare([]), null);
});

test('adversarial: percents that differ widen the interval, and the widening leaves the percent where it was', () => {
  const width = (a: Answered) => a.interval_90[1] - a.interval_90[0];
  assert.ok(width(answerOf(example('shares-that-differ'))) > 1.3 * width(answerOf(example())));
  const f = report.fixtures[0];
  const flat = answered(run(f, { ...line, spread_sd_between_mines: 0, spread_sd_within_a_mine: 0 }));
  assert.equal(flat.passing, answered(run(f)).passing);
  assert.ok(width(flat) < width(answered(run(f))));
});

test('the sentence of the share test follows the number of blasts and the outcomes of the benchmark', () => {
  const { test: declared } = report;
  assert.deepEqual(declared.questions.map((q) => [q.id, q.outcome]), [['share', 'supported'], ['predictive', 'refuted']]);
  const held = ((shareQuestion(declared, 'predictive').coverage as number) * 100).toFixed(1);
  const after = ((declared.after_the_test.where.find((w) => w.id === 'test')?.coverage as number) * 100).toFixed(1);
  for (const n of [1, 3]) {
    const en = shareTestSentence(report, n, 'en');
    assert.match(en, /the declared test supports this percent after one to three measured blasts/);
    assert.ok(en.includes(`misses by ${(declared.error * 100).toFixed(1)} points`), en);
    assert.ok(en.includes(`refuted the interval of that day, which held ${held} percent`), en);
    assert.ok(en.includes(`held ${after} percent at the same mines afterwards; no declared test covers it`), en);
    assert.match(en, /of them in Indonesia/);
    const es = shareTestSentence(report, n, 'es');
    assert.ok(es.includes(`${held.replace('.', ',')} por ciento`) && es.includes('ninguna prueba declarada lo cubre'), es);
  }
  assert.match(shareTestSentence(report, 0, 'en'), /nothing has tested it/);
  assert.match(shareTestSentence(report, 4, 'en'), /Beyond three nothing has tested it/);
  assert.match(shareTestSentence(report, 4, 'es'), /Con más de tres/);
});

test('adversarial: a planted outcome turns the sentence and the statement of the share in both languages', () => {
  const planted = structuredClone(report);
  for (const q of planted.test.questions) {
    q.outcome = q.outcome === 'supported' ? 'refuted' : 'supported';
    q.outcome_by_cluster = q.outcome;
  }
  assert.match(shareTestSentence(planted, 2, 'en'), /did not support that this percent is better/);
  assert.match(shareTestSentence(planted, 2, 'es'), /no sostuvo que este porcentaje sea mejor/);
  assert.match(shareTestSentence(planted, 2, 'en'), /It also supported its interval/);
  assert.ok(!shareTestSentence(planted, 2, 'en').includes('wider'), 'an interval that was supported needs no wider one');
  assert.match(shareStatement(report, 'en'), /was supported, whether mines or clusters of mines are resampled: it misses by/);
  assert.match(shareStatement(planted, 'en'), /was refuted, whether mines or clusters of mines are resampled\./);
  const byCluster = structuredClone(report);
  shareQuestion(byCluster.test, 'share').outcome_by_cluster = 'refuted';
  assert.match(shareStatement(byCluster, 'en'), /supported with mines resampled, refuted with clusters of mines resampled/);
});

test('adversarial: the gain the test leaves open is said while its interval includes zero, and not once it lies below', () => {
  const open = { en: /Cunningham’s uniformity index the gain, 0\.5 points, is not certain/, es: /índice de uniformidad de Cunningham, la ganancia, 0,5 puntos, no es segura/ };
  for (const lang of ['en', 'es'] as const) assert.match(shareStatement(report, lang), open[lang]);
  const settled = structuredClone(report);
  for (const c of shareQuestion(settled.test, 'share').comparisons) if (c.method === 'back-solved-rock-factor-cunningham') c.interval = [-0.012, -0.001];
  for (const lang of ['en', 'es'] as const) assert.doesNotMatch(shareStatement(settled, lang), /Cunningham/);
});

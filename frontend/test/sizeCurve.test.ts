/**
 * The next blast of a mine that measures three sizes of its curve: the browser port held to the engine, the reading of what the
 * reader types and its words (docs/design/features/size-curve/).
 *
 * `blastfrag` 0.14.0 answers with the size every percent of the pile passes; the bake copies its two spreads, its declared test and
 * six answered fixtures into the benchmark as `size_curve`. This reads the COMMITTED benchmark, the file the site serves: the
 * artifact's numbers are the port's test, never its source.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { blankBlast, curveExampleState, edited, emptyMine, exampleState, isWrong, pastedBlasts, reporting, withPasted, type MineState } from '../src/engine/mineHypotheses';
import {
  askedPercent,
  chanceOfShare,
  curveDrawing,
  curveFault,
  intervalAt,
  listedShares,
  meanCurveAt,
  predictNextCurve,
  readCurveMine,
  sharesUnder,
  sidePercent,
  sizeAt,
  wholeBlasts,
  type AnsweredCurve,
  type CurveBlast,
  type CurvePoint,
  type NextCurve,
} from '../src/engine/sizeCurve';
import type { BenchmarkArtifact, CurveReport, CurveShape, MineHypothesesReport, UsualRatios } from '../src/lib/contract.types';
import { curveClaim, curveLacks, curveLeftOut, curveOutcomeText, curveReadout, curveTestSentence, filledText } from '../src/lib/curveText';

const benchmark = JSON.parse(readFileSync(join(process.cwd(), '..', 'data', 'derived', 'benchmark.json'), 'utf8')) as BenchmarkArtifact;
const mines = benchmark.mine_hypotheses as MineHypothesesReport;
const report = benchmark.size_curve as CurveReport;
const from = { mines, shares: benchmark.share_passing, curves: report };
const { shape, usual } = report;
const TOL = 1e-9;
const rel = (got: number, want: number) => Math.abs(got - want) / Math.max(Math.abs(want), 1e-12);

type Fixture = CurveReport['fixtures'][number];
const answered = (got: NextCurve): AnsweredCurve => {
  assert.ok(got.ok);
  return got as AnsweredCurve;
};
function run(f: Fixture, s: CurveShape = shape, u: UsualRatios = usual): { answer: NextCurve; filled: string[][] } {
  const whole = wholeBlasts(u, [...f.measured, f.plan].map((d) => ({ ...d, x50_m: null })));
  assert.ok(whole);
  const known: CurveBlast[] = f.measured.map((m, i) => ({ blast: whole[i], curve: m.curve as unknown as CurvePoint[] }));
  const facts = { deposit: f.deposit, country: f.country, size_class: f.size_class };
  return { answer: predictNextCurve(mines.prior, s, facts, whole[whole.length - 1], known), filled: whole.map((b) => [...(b.imputed ?? [])]) };
}

/** The worst relative difference of the port from a fixture's answer, over every number the fixture carries. */
function worst(f: Fixture, s: CurveShape = shape, u: UsualRatios = usual): number {
  const got = answered(run(f, s, u).answer);
  const a = f.answer;
  return Math.max(
    ...a.shares.flatMap((p, i) => [rel(sizeAt(got, p), a.size_m[i]), rel(intervalAt(got, p)[0], a.interval_90_m[i][0]), rel(intervalAt(got, p)[1], a.interval_90_m[i][1])]),
    ...(['coarse', 'fine'] as const).flatMap((side) => [rel(got[side].value, a[side].value), rel(got[side].variance, a[side].variance), Math.abs(got[side].curves - a[side].curves)]),
    ...a.chance.map((c) => Math.abs(chanceOfShare(got, c.share, c.size_m) - c.chance)),
  );
}
const example = (name: 'curves-alike' | 'curves-that-differ' = 'curves-alike'): MineState => curveExampleState(report, name) as MineState;
const answerOf = (state: MineState): AnsweredCurve => {
  const inputs = readCurveMine(state, shape, usual);
  assert.ok(inputs.plan);
  return answered(predictNextCurve(mines.prior, shape, inputs.facts, inputs.plan, inputs.measured));
};

test('the port answers every fixture as the engine does', () => {
  assert.ok(report.fixtures.length >= 6);
  for (const f of report.fixtures) {
    assert.ok(worst(f) <= TOL, `${f.name}: ${worst(f)}`);
    assert.deepEqual(run(f).filled, f.answer.filled, f.name);
  }
  assert.ok(report.fixtures.some((f) => f.answer.filled.flat().length), 'one fixture has a filled length');
  assert.ok(report.fixtures.some((f) => f.measured.length === 0), 'and one has nothing measured');
});

test('adversarial: a planted spread, a dropped covariance or a planted ratio moves the port away from the fixtures', () => {
  const plants: CurveShape[] = [
    { ...shape, coarse: { ...shape.coarse, mean: shape.coarse.mean * 1.001 } },
    { ...shape, fine: { ...shape.fine, between: shape.fine.between * 1.01 } },
    { ...shape, coarse: { ...shape.coarse, covariance: 0 } },
    { ...shape, coarse: shape.fine, fine: shape.coarse },
  ];
  for (const planted of plants) for (const f of report.fixtures) assert.ok(worst(f, planted) > 1e-7, `${f.name}: ${worst(f, planted)}`);
  const partial = report.fixtures.find((f) => f.answer.filled.flat().length) as Fixture;
  assert.ok(worst(partial, shape, { ...usual, spacing_over_burden: usual.spacing_over_burden * 1.01 }) > 1e-7);
});

test('adversarial: a filled length passed off as measured moves the answer', () => {
  const partial = report.fixtures.find((f) => f.answer.filled.flat().length) as Fixture;
  const whole = wholeBlasts(usual, [...partial.measured, partial.plan].map((d) => ({ ...d, x50_m: null })));
  assert.ok(whole);
  const facts = { deposit: partial.deposit, country: partial.country, size_class: partial.size_class };
  const known = (imputed: boolean): CurveBlast[] => partial.measured.map((m, i) => ({ blast: imputed ? whole[i] : { ...whole[i], imputed: undefined }, curve: m.curve as unknown as CurvePoint[] }));
  const plan = whole[whole.length - 1];
  const honest = answered(predictNextCurve(mines.prior, shape, facts, plan, known(true)));
  const passedOff = answered(predictNextCurve(mines.prior, shape, facts, { ...plan, imputed: undefined }, known(false)));
  assert.ok(rel(passedOff.x50_m, honest.x50_m) > 1e-6, 'passing a filled length off as measured moves the answer');
});

test('the examples are the first two fixtures and answer as the engine does', () => {
  for (const name of ['curves-alike', 'curves-that-differ'] as const) {
    const f = report.fixtures.find((x) => x.name === name) as Fixture;
    const got = answerOf(example(name));
    f.answer.shares.forEach((p, i) => assert.ok(rel(sizeAt(got, p), f.answer.size_m[i]) <= TOL, `${name} ${p}`));
    assert.deepEqual(readCurveMine(example(name), shape, usual).filled, [], 'the example has its whole pattern');
  }
  assert.equal(curveExampleState(null, 'curves-alike'), null);
});

test('adversarial: curves that differ widen the interval at both ends', () => {
  const width = (a: AnsweredCurve, p: number) => Math.log(intervalAt(a, p)[1] / intervalAt(a, p)[0]);
  const [alike, differ] = [answerOf(example()), answerOf(example('curves-that-differ'))];
  for (const p of [0.2, 0.5, 0.8]) assert.ok(width(differ, p) > width(alike, p), String(p));
});

test('a blast is used with its powder factor and two sizes that enclose half the pile, and a fault is named', () => {
  const state = example();
  const [a, b, c] = state.blasts;
  const rows = [a, { ...b, coarse_cm: '' }, { ...c, x50_cm: '', coarse_cm: '' }, { ...c, powder_factor_kg_m3: '' }, { ...a, fine_cm: '90' }, blankBlast(), { ...a, x50_cm: '' }, { ...a, fine_cm: '', x50_cm: '80', coarse_cm: '60' }];
  const got = readCurveMine({ ...state, blasts: rows }, shape, usual);
  assert.equal(got.measured.length, 3, 'the whole one, the one of two sizes and the one read at half between its two');
  assert.deepEqual(got.leftOut, [{ row: 3, fault: 'sizes' }, { row: 4, fault: 'powder_factor_kg_m3' }, { row: 5, fault: 'order' }, { row: 8, fault: 'order' }]);
  assert.deepEqual(curveLeftOut(got.leftOut, 'en').map((g) => g.text), [
    'Blast 3 is not used: it needs two sizes at least.',
    'Blast 4 is not used: it lacks its powder factor.',
    'Blasts 5 and 8 are not used: their sizes must grow with the percent and enclose half the pile.',
  ]);
  assert.match(curveLeftOut(got.leftOut, 'es')[2].text, /Las voladuras 5 y 8 no se usan/);
  assert.equal(curveFault(shape, [[0.6, 0.4], [0.8, 0.6]]), 'half');
  assert.equal(curveFault(shape, [[0.2, 0.4], [0.5, 0.4]]), 'order');
  assert.equal(curveFault(shape, [[0.5, 0.4]]), 'points');
});

test('the plan takes the pattern of the mine, and what nobody typed is filled and named', () => {
  const state = example();
  const bare = { ...state, plan: { ...state.plan, burden_m: '', spacing_m: '', bench_height_m: '' } };
  assert.deepEqual(readCurveMine(bare, shape, usual).plan, readCurveMine(state, shape, usual).plan, 'a blank plan is the mine’s pattern');
  const one = { ...bare, pattern: { burden_m: '', spacing_m: '5,8', bench_height_m: '' } };
  const got = readCurveMine(one, shape, usual);
  assert.deepEqual(got.filled, ['burden_m', 'bench_height_m']);
  assert.ok(got.plan && rel(got.plan.burden_m, 5.8 / usual.spacing_over_burden) < 1e-12);
  assert.match(filledText(got.filled, 'en'), /Not typed for every blast: burden and bench height\./);
  assert.match(filledText(got.filled, 'es'), /No está escrito para todas las voladuras: bordo y altura de banco\./);
  const none = readCurveMine({ ...bare, pattern: { burden_m: '', spacing_m: '', bench_height_m: '' }, rock: { hole_diameter_mm: '', stemming_m: '', in_situ_block_m: '', E_GPa: '' } }, shape, usual);
  assert.equal(none.plan, null);
  assert.deepEqual(none.lacks, ['length']);
  assert.match(curveLacks(none.lacks, 'en'), /one length of the pattern/);
  const empty = readCurveMine(emptyMine('curve'), shape, usual);
  assert.deepEqual(empty.lacks, ['powder_factor_kg_m3', 'length']);
  assert.match(curveLacks(empty.lacks, 'es'), /factor de carga del plan.*longitud de la malla/);
});

test('adversarial: a percent on the wrong side of half, or outside what is read, is refused', () => {
  assert.deepEqual(['20', '49,9', '50', '80', '4', 'x', ''].map((v) => sidePercent(shape, v, 'fine')), [0.2, 0.499, null, null, null, null, null]);
  assert.deepEqual(['80', '50', '20', '99', '95'].map((v) => sidePercent(shape, v, 'coarse')), [0.8, null, null, null, 0.95]);
  assert.deepEqual(['10', '90', '9', '95', '50'].map((v) => askedPercent(shape, v)), [0.1, 0.9, null, null, 0.5]);
  const wrong = readCurveMine({ ...example(), finePct: '60' }, shape, usual);
  assert.equal(wrong.plan, null);
  assert.deepEqual(wrong.lacks, ['percents']);
  assert.match(curveLacks(wrong.lacks, 'en'), /one under half the pile and one over it/);
  for (const key of ['fine_pct', 'coarse_pct', 'curve_pct']) assert.ok(isWrong('101', key) && !isWrong('80', key), key);
});

test('changing what the blasts report keeps what was typed and swaps an untouched example', () => {
  const sizes = exampleState(mines, 'three-that-differ') as MineState;
  const swapped = reporting(sizes, 'curve', from);
  assert.equal(swapped.loaded, 'curves-that-differ');
  assert.equal(reporting(swapped, 'share', from).loaded, 'shares-that-differ');
  assert.equal(reporting(swapped, 'size', from).loaded, 'three-that-differ');
  const typed = edited(sizes, { targetCm: '35' });
  const asked = reporting(typed, 'curve', from);
  assert.equal(asked.loaded, null);
  assert.deepEqual([asked.plan, asked.blasts, asked.targetCm], [typed.plan, typed.blasts, '35']);
  assert.deepEqual({ ...reporting(asked, 'size', from), pattern: typed.pattern }, typed, 'there and back leaves every cell as it was');
});

test('adversarial: a pattern the typed blasts do not share stays blank, and one they share becomes the pattern of the mine', () => {
  const sizes = edited(exampleState(mines, 'three-that-differ') as MineState, {});
  const same = sizes.blasts.map((b) => ({ ...b, burden_m: '3', spacing_m: '3.5' }));
  same[0].spacing_m = '4';
  const asked = reporting({ ...sizes, blasts: same }, 'curve', from);
  assert.equal(asked.pattern.burden_m, '3');
  assert.equal(asked.pattern.spacing_m, '');
});

test('adversarial: nine rows pasted from a spreadsheet leave eight, each with its powder factor and three sizes', () => {
  const rows = pastedBlasts('0,62\t17\t42\t80\n0,66\t16\t40\t76', 'curve') ?? [];
  assert.deepEqual(rows.map((r) => [r.powder_factor_kg_m3, r.fine_cm, r.x50_cm, r.coarse_cm]), [['0,62', '17', '42', '80'], ['0,66', '16', '40', '76']]);
  const nine = pastedBlasts(Array.from({ length: 9 }, () => '0.62;17;42;80').join('\n'), 'curve') ?? [];
  assert.equal(withPasted(example(), 0, nine).blasts.length, 8, 'adversarial: nine rows leave eight');
});

test('the drawing rises with the size and holds the interval around the curve', () => {
  const inputs = readCurveMine(example(), shape, usual);
  assert.ok(inputs.plan);
  const own = answerOf(example());
  const none = answered(predictNextCurve(mines.prior, shape, inputs.facts, inputs.plan, []));
  const d = curveDrawing(own, none);
  const known = (v: (number | null)[]) => v.filter((x): x is number => x !== null);
  for (const line of [d.own, d.low, d.high, d.none]) {
    const v = known(line);
    assert.ok(v.length > 40);
    assert.ok(v.every((x, i) => i === 0 || x >= v[i - 1]));
  }
  d.sizesM.forEach((_, i) => {
    const [low, mid, high] = [d.low[i], d.own[i], d.high[i]];
    if (low !== null && mid !== null) assert.ok(low >= mid - 1e-9);
    if (high !== null && mid !== null) assert.ok(high <= mid + 1e-9);
  });
  for (const p of [0.2, 0.5, 0.8]) {
    const [at] = sharesUnder([sizeAt(own, p)], shapeGrid(), shapeGrid().map((q) => sizeAt(own, q)));
    assert.ok(at !== null && Math.abs(at - p) < 1e-3, `the drawn line passes ${p} at its size: ${at}`);
  }
});

test('every step of the crosshair reads a size of its own', () => {
  const inputs = readCurveMine(example(), shape, usual);
  assert.ok(inputs.plan);
  const none = answered(predictNextCurve(mines.prior, shape, inputs.facts, inputs.plan, []));
  const d = curveDrawing(answerOf(example()), none);
  for (const lang of ['en', 'es'] as const) assert.equal(new Set(d.sizesM.map((_, i) => curveReadout(d, i, lang))).size, d.sizesM.length, lang);
  const whole = d.sizesM.map((_, i) => i).filter((i) => d.own[i] !== null && d.low[i] !== null && d.high[i] !== null);
  assert.ok(whole.length > 20, `sizes where the answer and both ends exist: ${whole.length}`);
  const at = whole[whole.length >> 1];
  assert.match(curveReadout(d, at, 'en'), /^\d+\.\d cm: \d\d\.\d % of the pile under it \(at the two ends, [\d.]+ % and [\d.]+ %\)$/);
});

test('adversarial: sizes read before they are rounded to a tenth of a centimetre repeat at the fine end', () => {
  const read = Array.from({ length: 241 }, (_, i) => (Math.exp(Math.log(0.02) + ((Math.log(2.5) - Math.log(0.02)) * i) / 240) * 100).toFixed(1));
  assert.ok(read.some((v, i) => v === read[i - 1]));
});

const shapeGrid = () => Array.from({ length: 33 }, (_, i) => 0.1 + (0.8 * i) / 32);

test('the table lists the percents the blasts give, half the pile and the last one, inside what the method answers', () => {
  assert.deepEqual(listedShares(shape, { fine: 0.2, coarse: 0.8 }), [0.2, 0.5, 0.8, 0.9]);
  assert.deepEqual(listedShares(shape, { fine: 0.06, coarse: 0.95 }), [0.1, 0.5, 0.9], 'adversarial: a percent the method does not answer is listed at its end');
  const { measured } = readCurveMine(example(), shape, usual);
  const mean = meanCurveAt(shape, measured, 0.5) as number;
  assert.ok(rel(mean, Math.cbrt(0.42 * 0.4 * 0.39)) < 1e-12);
  assert.equal(meanCurveAt(shape, measured, 0.9), null, 'no measured curve reaches 90 percent');
});

test('the sentence of the curve test follows the number of blasts and the outcomes of the benchmark', () => {
  const { sites } = report.test.declared.test;
  for (const lang of ['en', 'es'] as const) {
    assert.match(curveTestSentence(report, 2, lang), new RegExp(`${sites} m`));
    assert.match(curveTestSentence(report, 0, lang), lang === 'es' ? /nada la ha puesto a prueba/ : /nothing has tested it/);
    assert.match(curveTestSentence(report, 4, lang), lang === 'es' ? /Con más de tres/ : /Beyond three/);
  }
  const text = curveTestSentence(report, 2, 'en');
  assert.match(text, new RegExp(`held ${Math.round((curveClaim(report.test, 'predictive').coverage as number) * 100)} percent of the sizes, not 90`));
  assert.match(text, /not supported when papers are resampled/);
  assert.match(text, /supported only in part/);
  assert.match(text, /a fourth practice is level with it/);
  assert.equal(curveOutcomeText(curveClaim(report.test, 'predictive'), 'en'), 'supported with mines resampled, not supported with papers resampled');
});

test('adversarial: a planted outcome turns the sentence of the curve in both languages', () => {
  const plant = (change: (t: CurveReport['test']) => void) => {
    const copy = structuredClone(report);
    change(copy.test);
    return copy;
  };
  const lost = plant((t) => { curveClaim(t, 'predictive').outcome = 'not supported'; });
  assert.match(curveTestSentence(lost, 2, 'en'), /did not support that this curve/);
  assert.match(curveTestSentence(lost, 2, 'es'), /no sostuvo que esta curva/);
  // The sentence on the main claim; the one after it is about the size alone.
  assert.doesNotMatch(curveTestSentence(lost, 2, 'en').split('. ')[0], /papers/);
  const firm = plant((t) => { curveClaim(t, 'predictive').outcome_by_paper = 'supported'; curveClaim(t, 'size').outcome = 'supported'; t.after_the_test.fourth_practice.comparisons[0].interval = [-0.02, -0.01]; });
  for (const lang of ['en', 'es'] as const) assert.doesNotMatch(curveTestSentence(firm, 2, lang), /papers|artículos|in part|en parte|fourth|cuarta/);
});

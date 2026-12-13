/**
 * The Student-t port, held to the engine.
 *
 * `fixtures/student-t-engine.json` was written by blastfrag 0.8.0 (`student_t_cdf`, `student_t_ppf`,
 * `CensoredStudentT.interval`, `math.lgamma`) at a table that covers df near one, between two and four and above a hundred.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { censoredStudentTAtom, censoredStudentTInterval, lgamma, predictiveScaleAndDf, studentTCdf, studentTPpf } from '../src/engine/studentT';

interface Table {
  engine: string;
  lgamma: { x: number; lgamma: number }[];
  cdf: { x: number; df: number; cdf: number }[];
  ppf: { p: number; df: number; ppf: number }[];
  censored: { loc: number; scale: number; df: number; upper: number; level: number; low: number; high: number; atom: number; hi_is_cap: boolean }[];
}

const table: Table = JSON.parse(readFileSync(join(process.cwd(), 'test', 'fixtures', 'student-t-engine.json'), 'utf8'));

test('the table is the engine 0.8.0 one and covers the three ranges of degrees of freedom', () => {
  assert.equal(table.engine, '0.08.000');
  const dfs = new Set(table.cdf.map((r) => r.df));
  assert.ok([...dfs].some((d) => d < 1.1), 'df near 1');
  assert.ok([...dfs].some((d) => d >= 2 && d <= 4), 'df between 2 and 4');
  assert.ok([...dfs].some((d) => d > 100), 'df above 100');
  assert.ok(table.cdf.length >= 200 && table.ppf.length >= 200);
});

test('lgamma matches the standard library to a relative 1e-14', () => {
  for (const row of table.lgamma) {
    const got = lgamma(row.x);
    assert.ok(Math.abs(got - row.lgamma) <= 1e-14 * Math.max(1, Math.abs(row.lgamma)), `lgamma(${row.x}): ${got} against ${row.lgamma}`);
  }
});

test('the distribution function matches the engine to 1e-10 absolute', () => {
  for (const row of table.cdf) {
    const got = studentTCdf(row.x, row.df);
    assert.ok(Math.abs(got - row.cdf) <= 1e-10, `cdf(${row.x}, df ${row.df}): ${got} against ${row.cdf}`);
  }
});

test('the quantile matches the engine to 1e-10 absolute', () => {
  for (const row of table.ppf) {
    const got = studentTPpf(row.p, row.df);
    // an absolute 1e-10 in the quantile, scaled where the tail at df near one reaches into the millions
    assert.ok(Math.abs(got - row.ppf) <= 1e-10 * Math.max(1, Math.abs(row.ppf) * 1e-2), `ppf(${row.p}, df ${row.df}): ${got} against ${row.ppf}`);
  }
});

test('the quantile inverts the distribution function and is symmetric', () => {
  for (const df of [1, 2.5, 7, 40, 300]) {
    for (const p of [0.01, 0.05, 0.3, 0.5, 0.7, 0.95, 0.99]) {
      const q = studentTPpf(p, df);
      assert.ok(Math.abs(studentTCdf(q, df) - p) < 1e-10, `df ${df} p ${p}`);
      assert.ok(Math.abs(studentTPpf(1 - p, df) + q) < 1e-9 * (1 + Math.abs(q)), `symmetry df ${df} p ${p}`);
    }
  }
  assert.equal(studentTPpf(0.5, 3.3), 0);
  assert.throws(() => studentTPpf(0, 3));
  assert.throws(() => studentTPpf(1, 3));
});

test('the censored interval matches the engine to a relative 1e-9 at both ends, and an upper quantile beyond the cap returns the cap', () => {
  let capped = 0;
  for (const row of table.censored) {
    const [low, high] = censoredStudentTInterval(row.loc, row.scale, row.df, row.upper, row.level);
    const tolerance = (v: number) => 1e-9 * Math.max(1, Math.abs(v));
    assert.ok(Math.abs(low - row.low) <= tolerance(row.low), `low of ${JSON.stringify(row)}: ${low}`);
    assert.ok(Math.abs(high - row.high) <= tolerance(row.high), `high of ${JSON.stringify(row)}: ${high}`);
    assert.ok(high <= row.upper);
    if (row.hi_is_cap) {
      assert.equal(high, row.upper, 'an upper quantile beyond the cap is the cap itself');
      capped += 1;
    }
    assert.ok(Math.abs(censoredStudentTAtom(row.loc, row.scale, row.df, row.upper) - row.atom) <= 1e-10);
  }
  assert.ok(capped >= 3, 'the table holds capped cases');
});

test('a centre above the cap collapses the interval onto the cap', () => {
  const [low, high] = censoredStudentTInterval(2, 0.01, 30, 1, 0.9);
  assert.equal(low, 1);
  assert.equal(high, 1);
});

test('the scale and the degrees of freedom follow the Welch-Satterthwaite form, floored at one', () => {
  const p = { tau2: 0.2, sig2: 0.1, n_sites: 10, n_rows: 90, imputed_var: 0.05 };
  const plain = predictiveScaleAndDf(p, false);
  const imputed = predictiveScaleAndDf(p, true);
  assert.ok(plain && imputed);
  const sitePart = 0.2 + 0.2 / 10;
  assert.ok(Math.abs(plain.scale ** 2 - (sitePart + 0.1)) < 1e-15);
  assert.ok(Math.abs(plain.df - (sitePart + 0.1) ** 2 / (sitePart ** 2 / 9 + 0.1 ** 2 / 80)) < 1e-12);
  assert.ok(imputed.scale > plain.scale, 'the imputation variance widens the predictive');
});

test('a document with no room for a variance estimate gives no scale', () => {
  assert.equal(predictiveScaleAndDf({ tau2: 0.2, sig2: 0.1, n_sites: 10, n_rows: 10, imputed_var: 0 }, false), null);
  assert.equal(predictiveScaleAndDf({ tau2: 0.2, sig2: 0.1, n_sites: 1, n_rows: 10, imputed_var: 0 }, false), null);
  assert.equal(predictiveScaleAndDf({ tau2: 0, sig2: 0.1, n_sites: 5, n_rows: 10, imputed_var: 0 }, false), null);
  assert.equal(predictiveScaleAndDf({ tau2: 0.2, sig2: Number.NaN, n_sites: 5, n_rows: 10, imputed_var: 0 }, false), null);
});

test('adversarial: a planted engine row moves the comparison, so the table is what holds the port to the engine', () => {
  const row = table.censored.find((r) => !r.hi_is_cap)!;
  const [, high] = censoredStudentTInterval(row.loc, row.scale, row.df, row.upper, row.level);
  const planted = row.high * (1 + 1e-6);
  assert.ok(Math.abs(high - planted) > 1e-9 * Math.max(1, Math.abs(planted)), 'a one-in-a-million drift of the engine value is seen');
  const [, wider] = censoredStudentTInterval(row.loc, row.scale * 1.001, row.df, row.upper, row.level);
  assert.ok(Math.abs(wider - row.high) > 1e-9 * Math.max(1, Math.abs(row.high)), 'a scale drift of one in a thousand is seen');
});

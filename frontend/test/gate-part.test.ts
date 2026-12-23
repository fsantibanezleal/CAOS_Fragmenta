import assert from 'node:assert/strict';
import { test } from 'node:test';

const { gatePart } = await import(new URL('../scripts/gate-part.mjs', import.meta.url).href);
const RUNS = 24; // the gate's contexts: 3 wide x 2 themes x 2 languages, 2 narrow App ones x 2 languages, 4 documentation widths x 2 languages

test('the parts of the browser gate take every run exactly once', () => {
  for (const n of [1, 2, 3, 4, 16]) {
    const taken = Array<number>(RUNS).fill(0);
    for (let i = 1; i <= n; i += 1) {
      const part = gatePart(`${i}/${n}`);
      for (let r = 0; r < RUNS; r += 1) if (part.takes()) taken[r] += 1;
    }
    assert.deepEqual(taken, Array<number>(RUNS).fill(1), `n = ${n}`);
  }
});

test('without --part the gate takes every run, and its result line names no part', () => {
  const all = gatePart(undefined);
  assert.ok(Array.from({ length: RUNS }, () => all.takes()).every(Boolean));
  assert.equal(all.label, '');
  assert.equal(gatePart('2/4').label, ' (part 2/4)');
});

test('adversarial: a value that is not a part is refused, never read as an empty run', () => {
  for (const bad of ['0/4', '5/4', '1', '1/0', 'a/b', '', true, '1/4x']) assert.throws(() => gatePart(bad), /--part takes i\/n/);
});

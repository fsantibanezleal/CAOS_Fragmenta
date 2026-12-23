/**
 * Method names (docs/design/features/legible-drawings/, LD-005 and LD-007): a short label per arm, a label that is never
 * cut, and no internal id in any printed text of the committed benchmark.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { textWidth } from '@fasl-work/caos-app-shell';

import { ARMS, ARM_BY_ID } from '../src/lib/artifacts';
import { armLabelLines, nameArms, splitLines } from '../src/lib/armNames';
import type { Lang } from '../src/lib/contract.types';

const LANGS: Lang[] = ['en', 'es'];
const benchmark: unknown = JSON.parse(readFileSync(join(process.cwd(), '..', 'data', 'derived', 'benchmark.json'), 'utf8'));
const HYPHENATED = ARMS.map((a) => a.id).filter((id) => id.includes('-'));
const leftover = (text: string) => HYPHENATED.filter((id) => new RegExp(`(?<![A-Za-z0-9_-])${id}(?![A-Za-z0-9_-])`).test(text));

/** Every {en, es} text of a document. */
function bilingual(node: unknown, path = 'b', out: { path: string; text: Record<Lang, string> }[] = []) {
  if (Array.isArray(node)) node.forEach((v, i) => bilingual(v, `${path}[${i}]`, out));
  else if (node && typeof node === 'object') {
    const o = node as Record<string, unknown>;
    if (typeof o.en === 'string' && typeof o.es === 'string') out.push({ path, text: o as unknown as Record<Lang, string> });
    else for (const [k, v] of Object.entries(o)) bilingual(v, `${path}.${k}`, out);
  }
  return out;
}

test('every arm has a short label of at most 25 characters, unique in each language', () => {
  assert.equal(ARMS.length, 25);
  for (const lang of LANGS) {
    for (const arm of ARMS) {
      assert.ok(arm.short?.[lang], `${arm.id}: no short label in ${lang}`);
      assert.ok(arm.short[lang].length <= 25, `${arm.id}: "${arm.short[lang]}" is ${arm.short[lang].length} characters`);
    }
    assert.equal(new Set(ARMS.map((a) => a.short[lang])).size, ARMS.length, `two arms share a short label in ${lang}`);
  }
});

test('adversarial: a label is the full one, then two lines, then the short one, never an ellipsis', () => {
  const full = ARM_BY_ID.get('kuznetsov')!.label.en;
  const wide = armLabelLines('kuznetsov', 'en', 2000, 11.5, 2);
  assert.deepEqual(wide.lines, [full]);
  assert.equal(wide.title, undefined);
  const two = armLabelLines('kuznetsov', 'en', textWidth(full, 11.5) * 0.7, 11.5, 2);
  assert.equal(two.lines.length, 2);
  assert.equal(two.lines.join(' '), full);
  const short = armLabelLines('kuznetsov', 'en', textWidth(full, 11.5) * 0.7, 11.5, 1);
  assert.deepEqual(short.lines, [ARM_BY_ID.get('kuznetsov')!.short.en]);
  assert.equal(short.title, full);
  for (const lang of LANGS) {
    for (const arm of ARMS) {
      for (const width of [1, 80, 200]) {
        const got = armLabelLines(arm.id, lang, width, 11.5, 2).lines.join(' ');
        assert.ok(got === arm.label[lang] || got === arm.short[lang], `${arm.id} ${width}: ${got}`);
      }
    }
  }
  // an id with no declared label prints the id
  assert.deepEqual(armLabelLines('not-an-arm', 'en', 100, 11, 2).lines, ['not-an-arm']);
});

test('a row that is not an arm keeps its label whole on one or two lines', () => {
  const label = 'El Aljibe quarry, the 2018 campaign of production blasts';
  for (const width of [10, 150, 2000]) {
    const lines = splitLines(label, width, 11.5);
    assert.ok(lines.length <= 2);
    assert.equal(lines.join(' '), label);
  }
});

test('no hyphenated arm id survives nameArms in any bilingual text of the committed benchmark', () => {
  const texts = bilingual(benchmark);
  assert.ok(texts.some((t) => leftover(t.text.en).length), 'the benchmark carries ids, or this test tests nothing');
  for (const { path, text } of texts) {
    for (const lang of LANGS) {
      const named = nameArms(text[lang], lang);
      assert.deepEqual(leftover(named), [], `${path} ${lang}: ${named.slice(0, 160)}`);
      assert.deepEqual(named.match(/\d+(?:[.,]\d+)?/g), text[lang].match(/\d+(?:[.,]\d+)?/g), `${path} ${lang}: a number changed`);
    }
  }
});

test('adversarial: nameArms keeps numbers, ordinary words and file names', () => {
  const keep = ['the null and the oracle of stacking, 0.481', 'Kuz-Ram at xgboost', 'data/kuznetsov-capped.json', 'see shrunk-anchor.csv', 'pre-shrunk-anchorage'];
  for (const text of keep) assert.equal(nameArms(text, 'en'), text);
  assert.equal(nameArms('0.352 for kuznetsov-capped.', 'en'), '0.352 for "Kuznetsov mean size, capped at the in-situ block".');
  assert.equal(nameArms('(shrunk-anchor-imputed)', 'es'), '(«Ancla contraída con diámetro imputado»)');
  // an exact comparator field is the name, ordinary words included
  assert.equal(nameArms('null', 'en'), ARM_BY_ID.get('null')!.label.en);
  assert.equal(nameArms('gaussian-process', 'es'), ARM_BY_ID.get('gaussian-process')!.label.es);
});

test('adversarial: a planted arm id with no declared label is found', () => {
  // an id of the benchmark that the catalogue does not name stays in the text, and the gate on the committed texts fails on it
  const planted = 'scores 0.5 against planted-arm';
  assert.equal(nameArms(planted, 'en'), planted);
  const ids = new Set(Object.keys((benchmark as { protocols: Record<string, { arms: object }> }).protocols['leave-one-site-out'].arms));
  ids.add('planted-arm');
  assert.deepEqual([...ids].filter((id) => !ARM_BY_ID.has(id)), ['planted-arm']);
});

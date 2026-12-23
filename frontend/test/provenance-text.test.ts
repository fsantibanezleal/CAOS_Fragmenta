/**
 * The case tab prints two sentences of the artifact, its licence line and what was withheld from training. Both are baked
 * in English; this holds that every one of the committed cases reads in the reader's language (issue #108).
 */

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { useLangStore } from '@fasl-work/caos-app-shell';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import type { CaseArtifact } from '../src/lib/contract.types';
import { leakageText, licenceParts } from '../src/lib/provenance-text';
import { ProvenancePanel } from '../src/viz/Panels';

const DERIVED = join(process.cwd(), '..', 'data', 'derived');
const ENGLISH = /\b(numeric|facts|from|generated|measured data|every|learned|trained|without|this case|withheld)\b/i;

const cases = readdirSync(DERIVED, { withFileTypes: true })
  .filter((d) => d.isDirectory() && /^(real|ctrl|synth)-/.test(d.name))
  .flatMap((d) => readdirSync(join(DERIVED, d.name)).filter((f) => f.endsWith('.json')).map((f) => join(DERIVED, d.name, f)))
  .map((path) => JSON.parse(readFileSync(path, 'utf8')) as CaseArtifact)
  .filter((a) => a.case && a.provenance);

function panel(artifact: CaseArtifact, lang: 'en' | 'es'): string {
  useLangStore.setState({ lang });
  Object.assign(useLangStore.getInitialState(), { lang });
  return renderToStaticMarkup(createElement(ProvenancePanel, { artifact }));
}

test('every committed case has its licence line and its withheld-site note in both languages', () => {
  assert.equal(cases.length, 16);
  for (const a of cases) {
    const id = a.case.id;
    for (const lang of ['en', 'es'] as const) {
      assert.ok(licenceParts(a.case.licence, lang), `${id}: the page does not know the licence line "${a.case.licence}"`);
      assert.ok(leakageText(a.provenance.leakage_note, lang), `${id}: the page does not know the note "${a.provenance.leakage_note}"`);
    }
    assert.doesNotMatch(licenceParts(a.case.licence, 'es')!.text, ENGLISH, id);
    assert.doesNotMatch(leakageText(a.provenance.leakage_note, 'es')!, ENGLISH, id);
    const es = panel(a, 'es');
    assert.ok(!es.includes('numeric facts') && !es.includes('every learned') && !es.includes('no measured data'), `${id}: English on the Spanish panel`);
    assert.ok(panel(a, 'en').includes(leakageText(a.provenance.leakage_note, 'en')!.replace(/'/g, '&#x27;')), id);
  }
});

test('the citation and the licence identifier are kept as they are and marked as not translated', () => {
  const granite = cases.find((a) => a.case.id === 'real-granite-ne');
  assert.ok(granite);
  assert.match(panel(granite, 'es'), /datos numéricos de <span translate="no">Sui, Zhou, Zhao, Yang and Zou 2025, CC BY 4\.0<\/span>/);
});

test('adversarial: a sentence the page does not know is reported, never shown as translated', () => {
  assert.equal(licenceParts('some other licence', 'es'), null);
  assert.equal(leakageText('some other note', 'es'), null);
});

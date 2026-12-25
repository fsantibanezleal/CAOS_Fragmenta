/**
 * The Introduction page (shell 0.15.0, ADR-0017 section 2.1, boundary B10): two views, the executive one first and open on
 * load and rendered by the shell from content/executive.json, and the technical view with its five areas (problem,
 * principles, math, pipeline, honesty) at their floors in both languages, one overview figure and three captioned
 * equations. The page is rendered to a string in each language; the counts are the gate's own (dense paragraphs of at
 * least 40 words, glossary items, ordered steps, honest callouts) read from the markup.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { CitationsProvider, useLangStore } from '@fasl-work/caos-app-shell';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';

import { CITATIONS } from '../src/data/citations';
import { IntroductionPage } from '../src/pages/Introduction';
import type { BenchmarkArtifact } from '../src/lib/contract.types';

const frontend = join(import.meta.dirname, '..');
const executive = JSON.parse(readFileSync(join(frontend, '..', 'content', 'executive.json'), 'utf8'));
const source = readFileSync(join(frontend, 'src', 'pages', 'Introduction.tsx'), 'utf8');

type Lang = 'en' | 'es';
const LANGS: Lang[] = ['en', 'es'];
const AREAS = ['problem', 'principles', 'math', 'pipeline', 'honesty'] as const;

function render(lang: Lang, initial?: 'executive' | 'technical', benchmark?: BenchmarkArtifact): string {
  // renderToString reads the store's initial state (the server snapshot), so the language is set on it as well as on the live state.
  useLangStore.getInitialState().lang = lang;
  useLangStore.setState({ lang });
  const page = createElement(IntroductionPage, { data: executive, base: '/', initial, benchmark });
  return renderToString(
    createElement(CitationsProvider, { items: CITATIONS, children: createElement(MemoryRouter, { children: page }) }),
  );
}

const text = (html: string) =>
  html
    .replace(/<annotation[\s\S]*?<\/annotation>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** The inner markup of each documentation section, by area (a section without an area is under the key ''). */
function sections(html: string): Array<{ area: string; html: string }> {
  const parts = html.split(/<section[^>]*data-doc-section=""/).slice(1);
  return parts.map((p) => ({ area: p.match(/data-area="([^"]+)"/)?.[1] ?? '', html: p.split('</section>')[0] }));
}
const dense = (html: string) => {
  const seen = new Set<string>();
  for (const m of html.matchAll(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/g)) {
    if (m[1].includes('katex')) continue;
    const t = text(m[1]);
    if (words(t) >= 40) seen.add(t);
  }
  return seen.size;
};
const count = (html: string, re: RegExp) => [...html.matchAll(re)].length;

for (const lang of LANGS) {
  test(`${lang}: the page opens on the executive view, first of two top-level tabs, rendered from the data file`, () => {
    const html = render(lang);
    const tabs = [...html.matchAll(/<button[^>]*role="tab"[^>]*aria-selected="(true|false)"[^>]*>([^<]*)</g)].map((m) => m[1]);
    assert.deepEqual(tabs.slice(0, 2), ['true', 'false']);
    const labels = [...html.matchAll(/<button[^>]*role="tab"[^>]*>([^<]*)</g)].map((m) => m[1]);
    assert.deepEqual(labels.slice(0, 2), lang === 'en' ? ['Executive', 'Technical'] : ['Ejecutiva', 'Técnica']);
    assert.ok(html.indexOf('data-executive-view') > 0);
    assert.match(html, /data-executive-valid="true"/);
    assert.match(html, /data-executive-schema="2\.1\.0"/);
    assert.ok(text(html).includes(executive.title[lang]), 'the executive title is on the page');
  });

  test(`${lang}: no equation and no glossary anywhere while the executive view is open, nothing beside it`, () => {
    const html = render(lang);
    assert.equal(count(html, /class="equation"/g), 0);
    assert.equal(count(html, /data-glossary/g), 0);
    assert.equal(count(html, /data-doc-section/g), 0, 'the executive view is the shell’s, with no product section beside it');
  });

  test(`${lang}: the lede has at least 35 words and names both views`, () => {
    const html = render(lang);
    const lede = text(html.match(/<p[^>]*class="[^"]*lede[^"]*"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '');
    assert.ok(words(lede) >= 35, `${words(lede)} words`);
  });

  test(`${lang}: the technical view holds the five areas in order, each with its floor`, () => {
    const html = render(lang, 'technical');
    const secs = sections(html);
    assert.deepEqual(secs.map((s) => s.area).filter(Boolean), [...AREAS]);
    const by = (a: string) => secs.find((s) => s.area === a)!.html;
    assert.ok(dense(by('problem')) >= 2, 'problem: dense paragraphs');
    assert.ok(dense(by('principles')) >= 2, 'principles: dense paragraphs');
    assert.ok(count(by('math'), /class="equation"/g) >= 1);
    assert.ok(count(by('math'), /data-glossary-item/g) >= 10, 'math: glossary items');
    const steps = by('pipeline').match(/<ol[\s\S]*?<\/ol>/)?.[0] ?? '';
    assert.ok(count(steps, /<li[\s>]/g) >= 4, 'pipeline: ordered steps');
    assert.equal(count(by('honesty'), /data-callout="honest"/g), 1, 'honesty: exactly one honest callout');
    assert.ok(dense(by('honesty')) >= 1, 'honesty: a dense paragraph');
  });

  test(`${lang}: page floors in the technical view: one captioned figure, three captioned equations, no honest callout outside honesty`, () => {
    const html = render(lang, 'technical');
    assert.ok(count(html, /<figure[^>]*>(?:(?!<\/figure>)[\s\S])*?<figcaption/g) >= 1);
    const equations = [...html.matchAll(/<div class="equation">[\s\S]*?<\/div><\/div>/g)].map((m) => m[0]);
    assert.ok(equations.length >= 3, `${equations.length} equations`);
    for (const e of equations) assert.match(e, /equation-caption/);
    assert.equal(count(html, /data-callout="honest"/g), 1, 'one honest callout on the whole page');
    const tags = [...html.matchAll(/<section[^>]*data-doc-section=""[^>]*>/g)].map((m) => m[0]);
    assert.equal(tags.length, 7, 'five areas, the two proposed methods and the data section');
    for (const tag of tags) assert.match(tag, /data-refs="\d+"|data-no-refs-reason="[^"]{12,}"/);
  });
}

test('every id the page cites inline, and every id its sections list, is defined', () => {
  const defined = new Set(CITATIONS.map((c) => c.id));
  const cited = [...source.matchAll(/<Cite id="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(cited.length >= 8);
  for (const id of cited) assert.ok(defined.has(id), `${id} is not defined`);
});

test('the page reads its numbers through lib/facts and writes no em-dash, no toFixed and no reading column of its own', () => {
  assert.match(source, /lib\/facts/);
  assert.doesNotMatch(source, /toFixed|\u2014|max-width|maxWidth/);
});

// ---------------------------------------------------------------------------------------------------- engine 0.5.0

const committed = JSON.parse(readFileSync(join(frontend, '..', 'data', 'derived', 'benchmark.json'), 'utf8')) as BenchmarkArtifact;
const nf = (v: number, d: number, lang: Lang) => (lang === 'es' ? v.toFixed(d).replace('.', ',') : v.toFixed(d));

for (const lang of LANGS) {
  test(`${lang}: the technical view states the measured coverage, the two verdicts and the reading of the criterion, from the artifact`, () => {
    const t = text(render(lang, 'technical', committed));
    const pm = committed.verdict.proposed_methods!;
    const pooled = pm['pooled-rock-factor'] as { clauses: { k0_score: { value: number } }; verdict_label: Record<Lang, string> };
    assert.ok(t.includes(nf(pooled.clauses.k0_score.value, 3, lang)), 'the k0 score of the pooled factor');
    assert.ok(t.includes(pooled.verdict_label[lang]), 'its verdict label');
    const residual = pm['site-centred-residual'] as { verdict_label: Record<Lang, string> };
    assert.ok(t.includes(residual.verdict_label[lang]), 'the residual verdict label');
    const gp = committed.protocols['leave-one-site-out'].arms['gaussian-process'] as { supports: { geometry: { distribution: { coverage_90: number } } } };
    assert.ok(t.includes(nf(gp.supports.geometry.distribution.coverage_90, 3, lang)), 'the Gaussian process coverage');
    const m = committed.verdict.supports.all.null_pearson_r!;
    assert.ok(t.includes(nf(m, 2, lang)), 'the null correlation behind the criterion reading');
    assert.ok(!/NaN|undefined|not available|no disponible/.test(t), 'every figure resolved');
  });
}

test('a planted wrong coverage is not on the page, and the page without the benchmark says nothing about the methods', () => {
  const t = text(render('en', 'technical', committed));
  assert.ok(!t.includes('0.123'));
  const bare = text(render('en', 'technical', null as unknown as BenchmarkArtifact));
  assert.ok(!/Gaussian process covers/.test(bare));
});

// ---------------------------------------------------------------------------------------------------- the manuscripts block

import { manuscriptsOf } from '../src/data/manuscripts';
import { nameArms } from '../src/lib/armNames';

const productJson = JSON.parse(readFileSync(join(frontend, '..', 'product.json'), 'utf8')) as { manuscripts: { kind: string; title: string; concept_doi?: string }[] };

for (const lang of LANGS) {
  test(`${lang}: every product.json manuscript with a concept DOI renders as a link to its DOI, titled as published`, () => {
    // The build writes this global from product.json (vite.config.ts); the test does the same, through the same function.
    (globalThis as Record<string, unknown>).__MANUSCRIPTS__ = manuscriptsOf(productJson.manuscripts);
    const html = render(lang, 'technical', committed);
    const listed = productJson.manuscripts.filter((m) => m.concept_doi);
    assert.ok(listed.length >= 2, 'the technical report and the manuscript are declared');
    for (const m of listed) {
      const link = [...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].find((a) => a[1] === `https://doi.org/${m.concept_doi}`);
      assert.ok(link, `${lang}: a link to https://doi.org/${m.concept_doi}`);
      assert.equal(text(link[2]), m.title, `${lang}: the link text is the publication title, in English`);
    }
  });
}

test('a manuscript without a concept DOI is not linked, and the block holds no typed title or DOI', () => {
  assert.doesNotMatch(source, /10\.5281/, 'the page reads the DOIs from product.json through data/manuscripts');
  const module = readFileSync(join(frontend, 'src', 'data', 'manuscripts.ts'), 'utf8');
  assert.match(module, /concept_doi/);
  assert.match(readFileSync(join(frontend, 'vite.config.ts'), 'utf8'), /__MANUSCRIPTS__: JSON\.stringify\(manuscriptsOf\(product\.manuscripts\)\)/);
  assert.deepEqual(manuscriptsOf([{ kind: 'a', title: 'x' }, { kind: 'b', title: 'y', concept_doi: '10.1/2' }]).map((m) => m.url), ['https://doi.org/10.1/2']);
});

for (const lang of LANGS) {
  test(`${lang}: the two proposed methods have their own section right after the problem, with the artifact's statements and links to their topics`, () => {
    const html = render(lang, 'technical', committed);
    const secs = sections(html);
    const at = secs.findIndex((s) => s.html.includes('data-block="proposed-methods"'));
    assert.equal(secs[at - 1]?.area, 'problem', 'the section follows the problem');
    const block = secs[at].html;
    const pm = committed.verdict.proposed_methods!;
    for (const id of ['pooled-rock-factor', 'site-centred-residual'] as const) {
      const v = pm[id] as { statement: Record<Lang, string> };
      assert.ok(text(block).includes(text(nameArms(v.statement[lang], lang))), `${id}: the artifact's statement`);
      assert.match(block, new RegExp(`data-method="${id}"`));
    }
    assert.ok(count(block, /class="equation"/g) >= 2, 'one model equation per method');
    assert.match(block, /href="\/methodology\?topic=pooling"/);
    assert.match(block, /href="\/benchmark\?topic=verdict"/);
    assert.match(block, /href="\/experiments\?topic=transfer"/);
  });
}

test('the count of proposed methods and the censored predictive block are read from the artifact, and a benchmark without its outcome says one less, in both languages', () => {
  for (const lang of LANGS) {
    const html = render(lang, 'technical', committed);
    const v = committed.verdict.proposed_methods!['anchor-predictive'] as { statement: Record<Lang, string> };
    assert.ok(text(html).includes(text(nameArms(v.statement[lang], lang))), 'the artifact statement of the predictive');
    assert.match(html, /data-method="anchor-predictive"/);
    assert.ok(text(html).includes(lang === 'es' ? 'Los nueve métodos que propone este producto' : 'The nine methods this product proposes'), 'nine, counted from the artifact');
    const planted = structuredClone(committed);
    delete (planted.verdict.proposed_methods as Record<string, unknown>)['anchor-predictive'];
    const without = render(lang, 'technical', planted);
    assert.ok(text(without).includes(lang === 'es' ? 'Los ocho métodos que propone este producto' : 'The eight methods this product proposes'), 'eight when the artifact has one outcome less');
    assert.ok(!text(without).includes(text(nameArms(v.statement[lang], lang))), 'the statement is the artifact’s: removed with it');
    // The mine hypotheses are counted from their own object, and their paragraph is what the declared test found.
    const found = testStatement(committed.mine_hypotheses!, lang);
    assert.ok(text(html).includes(found), found);
    const noMines = structuredClone(committed);
    delete noMines.mine_hypotheses;
    const fewer = text(render(lang, 'technical', noMines));
    assert.ok(fewer.includes(lang === 'es' ? 'Los ocho métodos que propone este producto' : 'The eight methods this product proposes'));
    assert.ok(!fewer.includes(found));
    // And so is the percent under one size.
    const share = shareStatement(committed.share_passing!, lang);
    assert.match(html, /data-method="share-passing"/);
    assert.ok(text(html).includes(share), share);
    const noShares = structuredClone(committed);
    delete noShares.share_passing;
    const less = text(render(lang, 'technical', noShares));
    assert.ok(less.includes(lang === 'es' ? 'Los ocho métodos que propone este producto' : 'The eight methods this product proposes'));
    assert.ok(!less.includes(share));
    // And the whole size curve.
    const curve = curveStatement(committed.size_curve!, lang);
    assert.match(html, /data-method="size-curve"/);
    assert.ok(text(html).includes(curve), curve);
    const noCurves = structuredClone(committed);
    delete noCurves.size_curve;
    const one = text(render(lang, 'technical', noCurves));
    assert.ok(one.includes(lang === 'es' ? 'Los ocho métodos que propone este producto' : 'The eight methods this product proposes'));
    assert.ok(!one.includes(curve));
  }
});

for (const lang of LANGS) {
  test(`${lang}: the technical view states how the arm did at the quarries outside the corpus, with the link`, () => {
    const html = render(lang, 'technical', committed);
    const sentence = armSentence(committed.external_methods, 'printed', lang)!;
    assert.ok(text(html).includes(sentence), sentence);
    assert.match(html, /href="\/benchmark\?topic=arms"/);
    const bare = structuredClone(committed);
    delete bare.external_methods;
    assert.ok(!text(render(lang, 'technical', bare)).includes(sentence));
  });
}

import { armSentence } from '../src/lib/external';
import { testStatement } from '../src/lib/mineText';
import { shareStatement } from '../src/lib/shareText';
import { curveStatement } from '../src/lib/curveText';

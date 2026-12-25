/**
 * The Methodology page (ADR-0017 section 2.1): six method topics on the shell's DocPage and DocSection, each one `method`
 * section at its floor, in both languages. The shell gate (`caos-shell-gate`, check ADR-0017.2) measures the rendered page
 * at integration; this test holds the floors that can be counted without layout: dense paragraphs by word count, captioned
 * equations, captioned figures, callouts by variant, references, the Spanish text being Spanish, and every number read from
 * the committed documents.
 */

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { CitationsProvider, useLangStore } from '@fasl-work/caos-app-shell';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';

import { CITATIONS, SECTION_REFS } from '../src/data/citations';
import type { BenchmarkArtifact, ModelsFile } from '../src/lib/contract.types';
import Methodology from '../src/pages/Methodology';
import { TOPICS, type TopicData } from '../src/pages/methodology/index';

const FRONTEND = process.cwd();
const DERIVED = join(FRONTEND, '..', 'data', 'derived');
const readJson = <T>(path: string): T => JSON.parse(readFileSync(join(DERIVED, path), 'utf8')) as T;
const benchmark = readJson<BenchmarkArtifact>('benchmark.json');
const corpus = readJson<ModelsFile>('models/corpus.json');
const FULL: TopicData = { b: benchmark, corpus };
const EMPTY: TopicData = { b: null, corpus: null };

type Lang = 'en' | 'es';

/** Render with the shell's console errors collected: an equation without a caption or an unknown citation is one. */
function render(node: () => ReturnType<typeof createElement>, lang: Lang): { html: string; errors: string[] } {
  // Server rendering reads the store's INITIAL state (zustand's server snapshot), so the language is set on both.
  useLangStore.setState({ lang });
  Object.assign(useLangStore.getInitialState(), { lang });
  const errors: string[] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => void errors.push(args.map(String).join(' '));
  try {
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(CitationsProvider, { items: CITATIONS, children: node() })));
    return { html, errors };
  } finally {
    console.error = original;
  }
}

const topicHtml = (id: string, lang: Lang, data: TopicData = FULL) => {
  const topic = TOPICS.find((t) => t.id === id);
  assert.ok(topic, `topic ${id}`);
  return render(() => createElement(topic.Body, data), lang);
};

/** Remove the KaTeX markup (equations are not text) by balancing its spans. */
function stripMath(html: string): string {
  let out = '';
  let i = 0;
  while (i < html.length) {
    const at = html.indexOf('<span class="katex', i);
    if (at < 0) return out + html.slice(i);
    out += html.slice(i, at);
    let depth = 0;
    let j = at;
    for (;;) {
      const open = html.indexOf('<span', j);
      const close = html.indexOf('</span>', j);
      if (open >= 0 && open < close) {
        depth += 1;
        j = open + 5;
      } else {
        depth -= 1;
        j = close + 7;
        if (depth === 0) break;
      }
    }
    i = j;
  }
  return out;
}

const decode = (s: string) =>
  s
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
const textOf = (html: string) => decode(stripMath(html).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const words = (s: string) => (s ? s.split(/\s+/).length : 0);

/** The visible paragraphs of a topic (the callout title is a paragraph of the shell and is not one of the page's). */
function paragraphs(html: string): string[] {
  return [...html.matchAll(/<p(?=[\s>])(?![^>]*callout-title)[^>]*>([\s\S]*?)<\/p>/g)].map((m) => textOf(m[1]));
}

/** A paragraph counts when it holds 40 words, and mostly text rather than a link; the same text once. */
function dense(html: string): string[] {
  const seen = new Set<string>();
  for (const m of html.matchAll(/<p(?=[\s>])(?![^>]*callout-title)[^>]*>([\s\S]*?)<\/p>/g)) {
    const text = textOf(m[1]);
    const linked = words(textOf([...m[1].matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)].map((a) => a[1]).join(' ')));
    if (words(text) >= 40 && linked * 2 < words(text)) seen.add(text);
  }
  return [...seen];
}

const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;
const equations = (html: string) => count(html, /class="equation"/g);
const captionedEquations = (html: string) => count(html, /class="equation-caption"/g);
const figures = (html: string) =>
  html.split('<figure').slice(1).filter((f) => f.includes('<svg') && /<figcaption[^>]*>[^<]+/.test(f)).length;
const honest = (html: string) => count(html, /data-callout="honest"/g);
const strong = (html: string) => count(html, /data-callout="strong"/g);

// [topic, kind, its method sections]: the learned topic holds the network, the kernels and ensembles, the Gaussian process and the
// quantile boosting; the pooling topic the pooled rock factor and the site-centred residual (one `method` section each).
const EXPECTED: [string, 'classical' | 'learned', number][] = [
  ['mean-size', 'classical', 1],
  ['rock-factor', 'classical', 1],
  ['distributions', 'classical', 1],
  ['router', 'classical', 1],
  ['learned', 'learned', 1],
  ['pooling', 'learned', 1],
];

/** The html of each `method` section of a topic, split at the section tags. */
function methodSections(html: string): string[] {
  const starts = [...html.matchAll(/<section\b[^>]*data-area="method"[^>]*>/g)].map((m) => m.index as number);
  return starts.map((at, i) => html.slice(at, starts[i + 1] ?? html.length));
}

test('the mean-size topic lists the three reference lists of its parts, and its label names the sieve-fitted models', () => {
  const t = TOPICS.find((x) => x.id === 'mean-size')!;
  assert.deepEqual(t.refsKeys, ['m-mean-size', 'm-fan-2023', 'm-xpfrag-2017']);
  assert.deepEqual(t.label, { en: 'Kuz-Ram mean size and the sieve-fitted models', es: 'Tamaño medio Kuz-Ram y modelos ajustados por tamizado' });
  assert.deepEqual(SECTION_REFS['m-fan-2023'], ['sanchidrian2023']);
  assert.deepEqual(SECTION_REFS['m-xpfrag-2017'], ['sanchidrian2017']);
});

test('the two sieve-fitted parts read the corpus coverage from the benchmark and keep their equations without it', () => {
  const s = benchmark.published_sieved!;
  for (const lang of ['en', 'es'] as const) {
    const full = topicHtml('mean-size', lang).html;
    const text = textOf(full);
    for (const arm of [s.arms[0], s.arms[3]]) {
      const n = arm.corpus.n;
      const sentence = lang === 'es' ? `responde ${arm.corpus.predicted} de las ${n} voladuras del corpus` : `answers ${arm.corpus.predicted} of the ${n} corpus blasts`;
      assert.ok(text.includes(sentence), `${lang}: ${sentence}`);
      assert.ok(text.includes(arm.fitted_on.split(' ')[0]), 'the fitted blast count');
    }
    const bare = structuredClone(benchmark);
    delete bare.published_sieved;
    const without = topicHtml('mean-size', lang, { b: bare, corpus }).html;
    assert.equal(captionedEquations(without), captionedEquations(full), 'the equations stay');
    assert.match(textOf(without), lang === 'es' ? /no disponible/i : /not available/i);
    const planted = structuredClone(benchmark);
    planted.published_sieved!.arms[0].corpus.predicted = 41;
    assert.ok(textOf(topicHtml('mean-size', lang, { b: planted, corpus }).html).includes('41'));
  }
});

test("adversarial: the constants of the two models in the page's equations are the port's", () => {
  const port = readFileSync(join(FRONTEND, 'src', 'engine', 'sieved.ts'), 'utf8');
  const page = readFileSync(join(FRONTEND, 'src', 'pages', 'methodology', 'SieveFitted.tsx'), 'utf8');
  const numbers = (text: string) => [...text.matchAll(/(?<![\w.])\d+\.\d+(?:e-\d+)?/g)].map((m) => Number(m[0]));
  const typed = new Set(numbers(page.replace(/(\d+\.\d+)\\times 10\^\{-(\d+)\}/g, '$1e-$2')));
  const table3 = port.slice(port.indexOf('const FAN_PARAMETERS'), port.indexOf('/** `cooperation_function`'));
  const table8 = port.slice(port.indexOf('function xpFragParameters'), port.indexOf('interface XpIn'));
  const wanted = [...numbers(table3), ...numbers(table8)];
  assert.ok(wanted.length > 60, `${wanted.length} constants read from the port`);
  for (const v of wanted) assert.ok(typed.has(v), `${v} of the port is not in the page's equations`);
});

test('the cooperation of the delay raises the reduced energy and only the strength lowers it, in both languages', () => {
  const en = textOf(topicHtml('mean-size', 'en').html);
  const es = textOf(topicHtml('mean-size', 'es').html);
  assert.ok(en.includes('raised by the cooperation of neighbouring holes and lowered by the strength of the rock'));
  assert.ok(en.includes('With no delay the function is one'));
  assert.ok(es.includes('aumentada por la cooperación entre barrenos vecinos y disminuida por la resistencia de la roca'));
  assert.ok(es.includes('Sin retardo la función vale uno'));
});

test('a topic with several methods is one method section with one headed part each, and the methods are named', () => {
  const NAMES: Record<string, Record<'en' | 'es', string[]>> = {
    'mean-size': {
      en: ['The Kuznetsov and Kuz-Ram mean size', 'The fan size-energy model', 'xP-frag'],
      es: ['El tamaño medio de Kuznetsov y Kuz-Ram', 'El modelo de abanico tamaño-energía', 'xP-frag'],
    },
    learned: {
      en: ['The published neural network', 'Gaussian process regression', 'Quantile gradient boosting'],
      es: ['La red neuronal publicada', 'Regresión por procesos gaussianos', 'Potenciación por gradiente cuantílica'],
    },
    pooling: {
      en: ['partially pooled rock factor', 'site-centred residual', 'shrunk kuznetsov anchor', 'calibrating a new mine with its first blasts', 'scale-free kuznetsov anchor', 'shrunk kuznetsov anchor with an imputed diameter', 'censored predictive of the shrunk anchors', 'mine hypotheses', 'percent under one size', 'whole size curve'],
      es: ['factor de roca parcialmente agrupado', 'residuo centrado', 'ancla de kuznetsov contraída', 'calibración de una mina nueva con sus primeras voladuras', 'ancla de kuznetsov sin escala', 'ancla de kuznetsov contraída con diámetro imputado', 'predictivo censurado de las anclas contraídas', 'hipótesis de mina', 'porcentaje bajo un tamaño', 'curva de tamaños completa'],
    },
  };
  for (const lang of ['en', 'es'] as const) {
    for (const [id, parts] of [['mean-size', 3], ['learned', 4], ['pooling', 9]] as const) {
      const { html } = topicHtml(id, lang);
      assert.equal(count(html, /data-area="method"/g), 1, `${id} (${lang}): one method section`);
      assert.equal(count(html, /<h3\b/g), parts, `${id} (${lang}): ${parts} headed parts`);
      for (const name of NAMES[id][lang]) assert.ok(html.toLowerCase().includes(name.toLowerCase()), `${id} (${lang}): names ${name}`);
    }
  }
});

test('the page has the six method topics of the mapping, two of them learned, at most six peers', () => {
  assert.deepEqual(
    TOPICS.map((t) => [t.id, t.kind]),
    EXPECTED.map(([id, kind]) => [id, kind]),
  );
  assert.ok(TOPICS.length >= 6 && TOPICS.length <= 6, 'six peers, no more (ADR-0071 rule 5)');
  assert.ok(TOPICS.filter((t) => t.kind === 'learned').length >= 2);
  assert.equal(new Set(TOPICS.map((t) => t.id)).size, TOPICS.length);
  for (const t of TOPICS) assert.ok(t.label.en.length > 3 && t.label.es.length > 3, t.id);
});

for (const lang of ['en', 'es'] as const) {
  test(`every method section of every topic is of its kind at the ADR-0017 floors, in ${lang}`, () => {
    for (const [id, kind, n] of EXPECTED) {
      const { html, errors } = topicHtml(id, lang);
      const sections = [...html.matchAll(/<section\b[^>]*data-area="method"[^>]*>/g)];
      assert.equal(sections.length, n, `${id}: ${n} method sections`);
      assert.equal(count(html, /data-doc-section/g), n, `${id}: ${n} DocSections`);
      for (const [i, one] of methodSections(html).entries()) {
        const where = `${id}[${i}] (${lang})`;
        assert.match(sections[i][0], new RegExp(`data-method-kind="${kind}"`), `${where}: kind`);
        assert.ok(dense(one).length >= 4, `${where}: ${dense(one).length} dense paragraphs, the floor is 4`);
        assert.ok(captionedEquations(one) >= 2, `${where}: ${captionedEquations(one)} captioned equations, the floor is 2`);
        assert.equal(equations(one), captionedEquations(one), `${where}: every equation has a caption`);
        assert.ok(figures(one) >= 1, `${where}: a captioned figure`);
        assert.equal(honest(one), 1, `${where}: exactly one honest callout`);
        assert.equal(strong(one), 0, `${where}: no strong callout`);
        assert.match(sections[i][0], /data-refs="[1-9]\d*"/, `${where}: at least one reference declared`);
      }
      assert.deepEqual(errors, [], `${id} (${lang}): the shell reported ${errors.join(' | ')}`);
    }
  });

  test(`a topic still renders every area when no document has loaded, in ${lang}`, () => {
    for (const [id, , n] of EXPECTED) {
      const { html, errors } = topicHtml(id, lang, EMPTY);
      assert.equal(count(html, /data-area="method"/g), n, id);
      for (const one of methodSections(html)) {
        assert.ok(dense(one).length >= 4, `${id}: dense paragraphs without data`);
        assert.equal(honest(one), 1, id);
      }
      assert.deepEqual(errors, [], `${id}: ${errors.join(' | ')}`);
    }
  });
}

test('the Spanish paragraphs are Spanish: none equals an English one, few English function words, decimal commas', () => {
  const english = /\b(?:the|and|of|which|with|is|are|that|this|from|on)\b/gi;
  for (const [id] of EXPECTED) {
    const en = new Set(paragraphs(topicHtml(id, 'en').html));
    const es = paragraphs(topicHtml(id, 'es').html).filter((p) => words(p) >= 40);
    assert.ok(es.length >= 4, `${id}: Spanish dense paragraphs`);
    for (const p of es) {
      assert.ok(!en.has(p), `${id}: an English paragraph shown in Spanish: ${p.slice(0, 60)}`);
      const plain = p.replace(/\([^()]*\d{4}[^()]*\)/g, ' ');
      const share = count(plain, english) / words(plain);
      assert.ok(share < 0.04, `${id}: ${Math.round(share * 100)} percent English function words in: ${p.slice(0, 60)}`);
      assert.doesNotMatch(plain.replace(/\d+\.\d+\.\d+/g, ''), /\b\d+\.\d+\b/, `${id}: a point decimal in Spanish: ${p.slice(0, 80)}`);
    }
  }
});

test('the numbers read from the committed documents are on the page, formatted for the language', () => {
  const trees = String(corpus.arms['random-forest'].kind === 'forest' ? corpus.arms['random-forest'].trees.length : -1);
  const boosting = String(corpus.arms.xgboost.kind === 'xgboost' ? corpus.arms.xgboost.trees.length : -1);
  const ens = topicHtml('learned', 'en').html;
  const ensEs = topicHtml('learned', 'es').html;
  assert.ok(textOf(ens).includes(`${trees} trees`), 'the forest size is the exported one');
  assert.ok(textOf(ens).includes(`${boosting} trees`), 'the boosting size is the exported one');
  assert.ok(textOf(ensEs).includes(`${trees} árboles`), 'the forest size, in Spanish');
  const net = corpus.arms['published-neural-net'];
  assert.equal(net.kind, 'network');
  if (net.kind === 'network') {
    const hidden = net.groups['1'].n_hidden;
    assert.ok(textOf(topicHtml('learned', 'en').html).includes(`${9 * hidden + 1} free parameters`), 'free parameters from the exported width');
  }
  const transfer = corpus.arms['kuznetsov-transfer'];
  assert.equal(transfer.kind, 'kuznetsov-transfer');
  if (transfer.kind === 'kuznetsov-transfer') {
    const intercept = transfer.rock_factor.intercept.toFixed(3);
    assert.ok(textOf(topicHtml('rock-factor', 'en').html).includes(intercept), 'the transfer intercept');
    assert.ok(textOf(topicHtml('rock-factor', 'es').html).includes(intercept.replace('.', ',')), 'the transfer intercept, decimal comma');
  }
});

test('the calibration by the first blasts states the weight the fit gives it, in both languages', () => {
  const c = benchmark.extensions?.shrunk_anchor?.full_corpus_fit['shrunk-anchor-transfer']?.calibration;
  assert.ok(c, 'the benchmark carries the variance components of the transfer form');
  const weight = (k: number) => ((k * c.tau2) / (k * c.tau2 + c.sig2)).toFixed(2);
  assert.ok(Number(weight(1)) > 0.5, 'the page says one blast moves the level most of the way');
  const en = topicHtml('pooling', 'en').html;
  const es = topicHtml('pooling', 'es').html;
  assert.ok(en.includes(`already ${weight(1)} with one blast revealed, and ${weight(5)} with five`));
  assert.ok(es.includes(`ya es ${weight(1).replace('.', ',')} con una voladura revelada, y ${weight(5).replace('.', ',')} con cinco`));
});

/** One headed part of a topic, up to the next heading of its level. */
const partOf = (html: string, heading: string): string => {
  const from = html.indexOf(heading);
  assert.ok(from > 0, `${heading}: the part is on the page`);
  const next = html.indexOf('<h3', from + 1);
  return html.slice(from, next < 0 ? undefined : next);
};

test('the mine hypotheses part states the covariance, the weights and the mixture, in both languages', () => {
  const report = benchmark.mine_hypotheses!;
  const { prior } = report;
  const combinations = prior.levels.length * prior.strengths.length * prior.like_designs.length * prior.scatters.length;
  assert.equal(combinations, 450);
  for (const lang of ['en', 'es'] as const) {
    const html = topicHtml('pooling', lang).html;
    const part = partOf(html, lang === 'es' ? '<h3>Las hipótesis de mina' : '<h3>The mine hypotheses');
    for (const piece of ['\\sigma_a^2+\\sigma_s^2 z_i z_j', 'w^{(h)}\\propto\\pi^{(h)}', '\\sum_h w^{(h)}']) assert.ok(part.includes(piece), `${lang}: ${piece}`);
    assert.equal(count(part, /class="equation"/g), 2, lang);
    const text = textOf(part);
    assert.ok(text.includes(`= ${combinations}`), `${lang}: how many hypotheses`);
    assert.ok(text.includes(String(prior.meta.n_mines)), `${lang}: the mines it learned from`);
    for (const name of ['three-alike', 'three-that-differ']) {
      const x50 = (report.fixtures.find((f) => f.name === name)!.answer.x50_m * 100).toFixed(1);
      assert.ok(text.includes(lang === 'es' ? x50.replace('.', ',') : x50), `${lang}: the answer of ${name}`);
    }
    assert.doesNotMatch(text, /NaN|undefined/);
  }
  assert.deepEqual(SECTION_REFS['m-mines'], ['kuznetsov1973', 'dempster1977', 'gneiting2007']);
});

test('adversarial: a planted prior and a planted answer turn the mine hypotheses part, and without the report it claims nothing', () => {
  const planted = structuredClone(benchmark);
  planted.mine_hypotheses!.prior.meta.n_mines = 977;
  planted.mine_hypotheses!.prior.scatters.pop();
  planted.mine_hypotheses!.fixtures.find((f) => f.name === 'three-alike')!.answer.x50_m = 0.4567;
  for (const lang of ['en', 'es'] as const) {
    const text = textOf(topicHtml('pooling', lang, { b: planted, corpus }).html);
    for (const piece of ['= 360', '977', lang === 'es' ? '45,7' : '45.7']) assert.ok(text.includes(piece), `${lang}: ${piece}`);
    assert.doesNotMatch(text, /= 450/, lang);
  }
  const bare = structuredClone(benchmark);
  delete bare.mine_hypotheses;
  const without = textOf(topicHtml('pooling', 'en', { b: bare, corpus }).html);
  assert.doesNotMatch(without, /NaN|undefined/);
  assert.match(without, /the benchmark carries nothing learned from other mines/);
});

test('the share part states the line, the added variance and the limits, in both languages', () => {
  const report = benchmark.share_passing!;
  const { line } = report;
  for (const lang of ['en', 'es'] as const) {
    const part = partOf(topicHtml('pooling', lang).html, lang === 'es' ? '<h3>El porcentaje bajo un tamaño' : '<h3>The percent under one size');
    for (const piece of ['\\ln x_{50}=\\ln s-\\psi\\,g(p)', '\\sigma_b^2+\\sigma_w^2', 'g(\\hat p)^2']) assert.ok(part.includes(piece), `${lang}: ${piece}`);
    assert.equal(count(part, /class="equation"/g), 2, lang);
    const text = textOf(part);
    const fmt = (v: number, d: number) => (lang === 'es' ? v.toFixed(d).replace('.', ',') : v.toFixed(d));
    for (const v of [fmt(line.spread, 3), fmt(line.spread_sd_between_mines, 2), fmt(line.spread_sd_within_a_mine, 2)]) assert.ok(text.includes(v), `${lang}: ${v}`);
    for (const name of ['shares-alike', 'shares-that-differ']) assert.ok(text.includes(fmt(report.fixtures.find((x) => x.name === name)!.answer.passing * 100, 1)), `${lang}: the answer of ${name}`);
    // What the spread adds, read off the engine's own numbers: nothing at half the pile, 0.23 at 80 percent.
    const added = [...part.matchAll(/<td>(\d[.,]\d\d)<\/td>/g)].map((m) => Number(m[1].replace(',', '.')));
    assert.deepEqual(added.slice(0, 6), [0, 0.15, 0.23, 0.32, 0.4, 0.51], lang);
    assert.match(text, lang === 'es' ? /no ven los finos/ : /miss the fines/);
    assert.match(text, lang === 'es' ? /ninguna prueba declarada lo cubre/ : /no declared test covers it/);
    assert.doesNotMatch(text, /NaN|undefined/);
  }
  assert.deepEqual(SECTION_REFS['m-share'], ['amoako2022', 'kuznetsov1973', 'gneiting2007']);
});

test('adversarial: a planted line turns the share part, and without the report it claims nothing', () => {
  const planted = structuredClone(benchmark);
  planted.share_passing!.line.spread = 0.987;
  planted.share_passing!.line.spread_sd_within_a_mine = 0.29;
  planted.share_passing!.fixtures.find((f) => f.name === 'shares-alike')!.answer.passing = 0.4567;
  for (const lang of ['en', 'es'] as const) {
    const text = textOf(partOf(topicHtml('pooling', lang, { b: planted, corpus }).html, lang === 'es' ? '<h3>El porcentaje bajo un tamaño' : '<h3>The percent under one size'));
    for (const piece of ['0.987', '0.29', '45.7']) assert.ok(text.includes(lang === 'es' ? piece.replace('.', ',') : piece), `${lang}: ${piece}`);
    assert.ok(!text.includes(lang === 'es' ? '0,723' : '0.723'), lang);
  }
  const bare = structuredClone(benchmark);
  delete bare.share_passing;
  const without = textOf(partOf(topicHtml('pooling', 'en', { b: bare, corpus }).html, '<h3>The percent under one size'));
  assert.doesNotMatch(without, /NaN|undefined|supported/);
  assert.match(without, /carries no line between a percent and a size/);
});

test('the size curve part states both spreads, what a curve changes in them and the limits, in both languages', () => {
  const report = benchmark.size_curve!;
  const { shape, usual } = report;
  for (const lang of ['en', 'es'] as const) {
    const part = partOf(topicHtml('pooling', lang).html, lang === 'es' ? '<h3>La curva de tamaños completa' : '<h3>The whole size curve');
    for (const piece of ['\\ln x_p=\\ln x_{50}+\\psi\\,g(p)', '\\frac{k\\,\\sigma_b^2}{k\\,\\sigma_b^2+\\sigma_w^2}', '+2\\,g(p)\\,c']) assert.ok(part.includes(piece), `${lang}: ${piece}`);
    assert.equal(count(part, /class="equation"/g), 3, lang);
    const text = textOf(part);
    const fmt = (v: number, d: number) => (lang === 'es' ? v.toFixed(d).replace('.', ',') : v.toFixed(d));
    for (const [id, s] of [['coarse', shape.coarse], ['fine', shape.fine]] as const) {
      const row = new RegExp(`<tr data-side="${id}">([\\s\\S]*?)</tr>`).exec(part);
      assert.ok(row, `${lang}: ${id}`);
      const cells = [...row[1].matchAll(/<td>([^<]*)<\/td>/g)].map((m) => m[1].replace('\u2212', '-'));
      // The share of a mine's own spread the answer takes, worked here from the engine's variances: k b2 / (k b2 + w2).
      const taken = (k: number) => fmt(((k * s.between) / (k * s.between + s.within)) * 100, 0);
      assert.deepEqual(cells.slice(1), [fmt(s.mean, 3), fmt(s.between, 3), fmt(s.within, 3), fmt(s.covariance, 3), taken(1), taken(3)], `${lang}: ${id}`);
    }
    assert.ok(text.includes(fmt(usual.spacing_over_burden, 2)) && text.includes(fmt(usual.bench_height_over_burden, 1)), `${lang}: the usual proportions`);
    for (const name of ['curves-alike', 'curves-that-differ']) {
      const { answer } = report.fixtures.find((x) => x.name === name)!;
      assert.ok(text.includes(`${fmt(answer.size_m[answer.shares.indexOf(0.8)] * 100, 0)} cm`), `${lang}: the answer of ${name}`);
    }
    assert.match(text, lang === 'es' ? /no es una banda que contenga la curva entera/ : /not a band that holds the whole curve/);
    assert.match(text, lang === 'es' ? /lo que un programa lee en fotografías/ : /what software reads on photographs/);
    assert.doesNotMatch(text, /NaN|undefined/);
  }
  assert.deepEqual(SECTION_REFS['m-curve'], ['amoako2022', 'kuznetsov1973', 'gneiting2007', 'ouchterlony2017', 'sanchidrian2022']);
});

test('adversarial: planted spreads turn the size curve part, and without the report it claims nothing', () => {
  const planted = structuredClone(benchmark);
  Object.assign(planted.size_curve!.shape.coarse, { mean: 0.987, between: 0.03, within: 0.01 });
  for (const lang of ['en', 'es'] as const) {
    const text = textOf(partOf(topicHtml('pooling', lang, { b: planted, corpus }).html, lang === 'es' ? '<h3>La curva de tamaños completa' : '<h3>The whole size curve'));
    assert.ok(text.includes(lang === 'es' ? '0,987 0,030 0,010' : '0.987 0.030 0.010'), lang);
    assert.match(text, / 75 90 /, `${lang}: three quarters after one curve, nine tenths after three`);
  }
  const bare = structuredClone(benchmark);
  delete bare.size_curve;
  const without = textOf(partOf(topicHtml('pooling', 'en', { b: bare, corpus }).html, '<h3>The whole size curve'));
  assert.doesNotMatch(without, /NaN|undefined|supported/);
  assert.match(without, /carries no spreads of the size curve/);
});

test('the references: every id a topic lists is defined, each topic lists at least one, and no topic lists the old protocols key', () => {
  const defined = new Set(CITATIONS.map((c) => c.id));
  for (const t of TOPICS) {
    assert.ok(t.refsKeys.length >= 1, `${t.id}: references`);
    for (const key of t.refsKeys) {
      const ids = SECTION_REFS[key];
      assert.ok(ids && ids.length >= 1, `${t.id}/${key}: references`);
      assert.ok(key.startsWith('m-'), `${t.id}: the key keeps the page's prefix`);
      for (const id of ids) assert.ok(defined.has(id), `${t.id}/${key}: ${id} is not defined`);
      assert.equal(new Set(ids).size, ids.length, `${t.id}/${key}: a duplicate reference`);
    }
  }
  assert.equal(SECTION_REFS['m-protocols'], undefined, 'the protocols moved to Experiments');
});

test('every inline Cite in a topic file is among that topic\'s references', () => {
  const dir = join(FRONTEND, 'src', 'pages', 'methodology');
  // One file per method section, each listing its own references (the order of `refsKeys`).
  const FILES: Record<string, string[]> = {
    'mean-size': ['MeanSize.tsx', 'SieveFitted.tsx', 'SieveFitted.tsx'],
    'rock-factor': ['RockFactor.tsx'],
    distributions: ['Distributions.tsx'],
    router: ['Router.tsx'],
    learned: ['Network.tsx', 'Ensembles.tsx', 'GaussianProcess.tsx', 'QuantileBoosting.tsx'],
    pooling: ['PooledRockFactor.tsx', 'SiteCentredResidual.tsx', 'ShrunkAnchor.tsx', 'ScaleFreeAnchor.tsx', 'ImputedAnchor.tsx', 'AnchorPredictive.tsx', 'MineHypotheses.tsx', 'SharePassing.tsx', 'SizeCurve.tsx'],
  };
  assert.ok(readdirSync(dir).filter((f) => f.endsWith('.tsx')).length >= 10, 'one file per method section');
  for (const t of TOPICS) {
    assert.equal(FILES[t.id].length, t.refsKeys.length, `${t.id}: one reference list per section file`);
    FILES[t.id].forEach((file) => {
      const source = readFileSync(join(dir, file), 'utf8');
      const cited = new Set([...source.matchAll(/<Cite id="([^"]+)"/g)].map((m) => m[1]));
      assert.ok(cited.size >= 1 || file === 'GaussianProcess.tsx', `${t.id}/${file}: cites inline`);
      // A file that holds several parts cites from the lists of all of them.
      const listed = FILES[t.id].flatMap((other, j) => (other === file ? SECTION_REFS[t.refsKeys[j]] : []));
      for (const id of cited) assert.ok(listed.includes(id), `${t.id}/${file} cites ${id} without listing it`);
    });
  }
});

test('the page: DocPage with a lede of 35 words in both languages, the validation protocols pointed to Experiments, no Protocols tab', () => {
  for (const lang of ['en', 'es'] as const) {
    const { html, errors } = render(() => createElement(Methodology), lang);
    assert.match(html, /data-doc-page/, 'DocPage');
    const lede = /<p class="lede">([\s\S]*?)<\/p>/.exec(html);
    assert.ok(lede, 'lede');
    assert.ok(words(textOf(lede[1])) >= 35, `${lang}: lede of ${words(textOf(lede[1]))} words`);
    assert.match(textOf(lede[1]), lang === 'en' ? /Experiments/ : /Experimentos/, `${lang}: the protocols are on Experiments`);
    assert.deepEqual(errors, [], errors.join(' | '));
    assert.doesNotMatch(html, /Protocols and metrics|Protocolos y métricas/);
    for (const t of TOPICS) assert.ok(html.includes(t.label[lang]), `${lang}: tab ${t.id}`);
  }
});

test('content standards: no em-dash, arrow or emoji, no internal reference, no raw toFixed in the page files', () => {
  const dir = join(FRONTEND, 'src', 'pages');
  const files = [join(dir, 'Methodology.tsx'), ...readdirSync(join(dir, 'methodology')).map((f) => join(dir, 'methodology', f))];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    assert.doesNotMatch(text, /[\u2014→←\u{1F300}-\u{1FAFF}☀-➿]/u, `${file}: em-dash, arrow or emoji`);
    assert.doesNotMatch(text, /\.toFixed\(/, `${file}: raw toFixed`);
    assert.doesNotMatch(text, /\bBL-\d+|CAOS_MANAGE|[A-Z]:[\\/]/, `${file}: an internal reference`);
  }
  for (const lang of ['en', 'es'] as const) {
    for (const [id] of EXPECTED) {
      const text = textOf(topicHtml(id, lang).html);
      assert.doesNotMatch(text, /[\u2014→←]/u, `${id}: em-dash or arrow in the rendered text`);
    }
  }
});

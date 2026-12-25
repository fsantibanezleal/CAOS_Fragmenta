/**
 * The Benchmark page (ADR-0017 section 2.1): six topics on the shell's DocPage and DocSection, every area of the
 * Benchmark table present at its floor in both languages. The shell gate (`caos-shell-gate`, check ADR-0017.2) measures
 * the rendered page at integration; this test holds the floors that can be counted without layout: the areas of every
 * topic, the table, chart and control floors, the single honest or strong callout, captioned equations and figures, the
 * lede, the Spanish text being Spanish, every number read from the committed documents, and every cited id defined.
 */

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import test from 'node:test';

import { CitationsProvider, useLangStore } from '@fasl-work/caos-app-shell';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';

import { CITATIONS, SECTION_REFS } from '../src/data/citations';
import { BENCHMARK_REFS } from '../src/data/citations/benchmark';
import { inputLabel, SIEVED_KEYS } from '../src/engine/sieved';
import type { BenchmarkArtifact, GroupedArmBlock, ModelsFile } from '../src/lib/contract.types';
import { agreement, fieldConfirmation } from '../src/lib/fieldConfirmation';
import { compared, COMPARED, QUESTIONS, question, testStatement } from '../src/lib/mineText';
import { CURVE_CLAIMS, curveClaim, curveCompared, curveOutcomeText, curveStatement, gap } from '../src/lib/curveText';
import { points, SHARE_QUESTIONS, shareCompared, shareQuestion, shareStatement } from '../src/lib/shareText';
import { gainSplit, siteCoverage } from '../src/lib/predictive';
import { verdictText, verdictVariant } from '../src/pages/benchmark/shared';
import type { TopicData } from '../src/pages/benchmark/shared';
import { nameArms } from '../src/lib/armNames';

// The charts import the uPlot stylesheet, which Node cannot load: the page modules are imported after this hook
// answers a stylesheet with an empty module (the bundler does the real work in the build).
registerHooks({
  load(url, context, nextLoad) {
    return url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : nextLoad(url, context);
  },
});
const { BenchmarkPage } = await import('../src/pages/Benchmark');
const { TOPICS } = await import('../src/pages/benchmark/index');

const FRONTEND = process.cwd();
const DERIVED = join(FRONTEND, '..', 'data', 'derived');
const readJson = <T>(path: string): T => JSON.parse(readFileSync(join(DERIVED, path), 'utf8')) as T;
const benchmark = readJson<BenchmarkArtifact>('benchmark.json');
const corpus = readJson<ModelsFile>('models/corpus.json');
const FULL: TopicData = { b: benchmark, corpus };
const NO_MODELS: TopicData = { b: benchmark, corpus: null };

type Lang = 'en' | 'es';

/** Render with the shell's console errors collected: an equation without a caption or an unknown citation is one. */
function render(node: () => ReturnType<typeof createElement>, lang: Lang): { html: string; errors: string[] } {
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

function paragraphs(html: string): string[] {
  return [...html.matchAll(/<p(?=[\s>])(?![^>]*callout-title)[^>]*>([\s\S]*?)<\/p>/g)].map((m) => textOf(m[1]));
}

const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;
const equations = (html: string) => count(html, /class="equation"/g);
const captionedEquations = (html: string) => count(html, /class="equation-caption"/g);
const figures = (html: string) =>
  html.split('<figure').slice(1).filter((f) => f.includes('<svg') && /<figcaption[^>]*>[^<]+/.test(f)).length;
const honest = (html: string) => count(html, /data-callout="honest"/g);
const strong = (html: string) => count(html, /data-callout="strong"/g);
const tables = (html: string) => count(html, /<table\b/g);
const charts = (html: string) => count(html, /class="caos-chart[ "]/g);
const controls = (html: string) => count(html, /data-control="/g);

/** The sections of a rendered topic: its area, and the markup from its tag on. */
function sections(html: string): { area: string | null; html: string }[] {
  return html
    .split('<section')
    .slice(1)
    .map((chunk) => ({ area: /data-area="([^"]+)"/.exec(chunk.split('>')[0])?.[1] ?? null, html: `<section${chunk}` }));
}

/** The areas each topic carries, in the order of its sections (the mapping of the unit's brief). */
const EXPECTED: [string, string[]][] = [
  ['verdict', ['caveat', 'results', 'results']],
  ['arms', ['results', 'results', 'comparison', 'results']],
  ['published', ['comparison', 'robustness', 'comparison']],
  ['robustness', ['robustness']],
  ['live', ['live']],
  ['provenance', ['provenance', 'provenance']],
];

/* --------------------------------------------------------------------------------------------- */
/* The two published models fitted on sieved blasts (PM-101 to PM-105)                              */
/* --------------------------------------------------------------------------------------------- */

const sieved = () => benchmark.published_sieved!;
const siteName = (id: string) => id.replace(/([a-z])([A-Z0-9])/g, '$1 $2');
const fmt = (v: number, lang: Lang, digits = 3) => (lang === 'es' ? v.toFixed(digits).replace('.', ',') : v.toFixed(digits));

/** The third section of the published topic. */
const sievedSection = (lang: Lang, data: TopicData = FULL) => sections(topicHtml('published', lang, data).html)[2].html;
const tableOf = (html: string, name: string) => {
  const from = html.indexOf(`data-table="${name}"`);
  assert.ok(from >= 0, `the table ${name}`);
  return html.slice(from, html.indexOf('</table>', from));
};
const rowsOf = (table: string) => [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => textOf(c[1])));

test('the sieve-fitted section reads the corpus gaps, the five sites and every score from the benchmark, in both languages', () => {
  for (const lang of ['en', 'es'] as const) {
    const s = sieved();
    const section = sievedSection(lang);
    const text = textOf(section);
    assert.ok(text.includes(lang === 'es' ? 'Dos modelos publicados ajustados sobre voladuras tamizadas' : 'Two published models fitted on sieved blasts'));
    assert.match(section, /data-sieved-sites="5"/);
    assert.match(section, /data-sieved-models="4"/);
    assert.match(text, lang === 'es' ? /solo como razones/ : /only as ratios/);
    const gaps = rowsOf(tableOf(section, 'sieved-gaps')).slice(1);
    const keys = new Set(s.arms.flatMap((a) => Object.keys(a.corpus.missing_inputs)));
    assert.equal(gaps.length, keys.size, 'one row per input some model lacks');
    for (const arm of [s.arms[0], s.arms[3]]) for (const n of Object.values(arm.corpus.missing_inputs)) assert.ok(gaps.some((r) => r.join(' ').includes(String(n))), 'the count of blasts');
    const sites = rowsOf(tableOf(section, 'sieved-sites')).slice(1);
    assert.equal(sites.length, s.sites.length);
    s.sites.forEach((site, i) => {
      assert.equal(sites[i][0], siteName(site.site));
      assert.equal(sites[i][1], String(site.n));
      assert.ok(sites[i].join(' ').includes(site.doi) && sites[i].join(' ').includes(site.licence), 'source and licence');
      assert.ok(section.includes(`<span translate="no">${site.licence}</span>`), 'the licence is a name, not a number to translate');
      if (lang === 'es') assert.ok(!sites[i][2].includes(site.measurement), `the measurement of ${site.site} is translated`);
      else assert.equal(sites[i][2], site.measurement);
    });
    const scores = rowsOf(tableOf(section, 'sieved-scores'));
    assert.deepEqual(scores[0].slice(1), s.sites.map((x) => siteName(x.site)));
    const body = scores.slice(1);
    assert.equal(body.length, s.arms.length + 1, 'four variants and the null');
    s.arms.forEach((arm, i) => arm.sites.forEach((site, j) => {
      if (site.mae_log !== null) assert.ok(body[i][j + 1].startsWith(fmt(site.mae_log, lang)), `${arm.variant ?? arm.arm}/${site.site}: ${body[i][j + 1]}`);
    }));
    s.null.sites.forEach((site, j) => assert.equal(body[s.arms.length][j + 1], fmt(site.mae_log!, lang), `null/${site.site}`));
  }
});

test("abstentions name the missing inputs in the reader's language and in-fit cells are marked", () => {
  for (const lang of ['en', 'es'] as const) {
    const s = sieved();
    const section = sievedSection(lang);
    const body = rowsOf(tableOf(section, 'sieved-scores')).slice(1);
    const mark = lang === 'es' ? 'en el ajuste' : 'in fit';
    const lead = lang === 'es' ? 'se abstiene, le falta: ' : 'abstains, lacks: ';
    let abstentions = 0;
    s.arms.forEach((arm, i) => arm.sites.forEach((site, j) => {
      const cell = body[i][j + 1];
      assert.equal(cell.includes(mark), site.in_fit && site.predicted > 0, `${arm.variant}/${site.site}: the mark`);
      if (!site.predicted) {
        abstentions += 1;
        const reasons = site.blasts.map((b) => b.reason![lang]).join(' ');
        const words = new Set(reasons.split(/[^A-Za-z0-9_]+/));
        const names = SIEVED_KEYS.filter((k) => words.has(k)).map((k) => inputLabel(k)[lang]);
        assert.ok(names.length, `${arm.variant}/${site.site}: the reasons name inputs`);
        assert.equal(cell.toLowerCase(), `${lead}${names.join(', ')}`.toLowerCase(), `${arm.variant}/${site.site}`);
      }
    }));
    assert.ok(abstentions >= 6);
    assert.doesNotMatch(textOf(section), /_/, 'no code name on the page');
  }
});

test('adversarial: a planted reason that names no input is printed in full', () => {
  for (const lang of ['en', 'es'] as const) {
    const planted = structuredClone(benchmark);
    const reason = { en: 'the curve the model gives is not increasing', es: 'la curva que da el modelo no es creciente' };
    for (const blast of planted.published_sieved!.arms[0].sites[0].blasts) blast.reason = reason;
    const body = rowsOf(tableOf(sievedSection(lang, { b: planted, corpus }), 'sieved-scores')).slice(1);
    assert.equal(body[0][1], `${lang === 'es' ? 'se abstiene' : 'abstains'}: ${reason[lang]}`);
  }
});

test('the reading of the five-site table claims reproduction for the in-fit model and gives the out-of-sample scores beside the null', () => {
  for (const lang of ['en', 'es'] as const) {
    const s = sieved();
    const text = textOf(sievedSection(lang));
    assert.ok(s.arms.slice(0, 3).every((a) => a.sites.every((x) => x.in_fit)), 'the fan model is in fit everywhere');
    assert.match(text, lang === 'es' ? /no que se transfiera/ : /not that it transfers/);
    const answered = (data: BenchmarkArtifact) => data.published_sieved!.sites.map((x) => x.site).filter((id) => data.published_sieved!.arms.slice(0, 3).every((a) => a.sites.find((x) => x.site === id)!.predicted > 0)).map(siteName);
    const named = (names: string[]) => (lang === 'es' ? `responde en ${names.join(' y ')};` : `answers ${names.join(' and ')};`);
    assert.ok(text.includes(named(answered(benchmark))), 'the sites the fan model answers are named');
    const planted = structuredClone(benchmark);
    planted.published_sieved!.arms[0].sites[4].predicted = 0;
    assert.notDeepEqual(answered(planted), answered(benchmark));
    assert.ok(textOf(sievedSection(lang, { b: planted, corpus })).includes(named(answered(planted))), 'a planted count changes the sites named');
    const xp = s.arms[3];
    for (const site of xp.sites.filter((x) => !x.in_fit)) {
      assert.ok(text.includes(fmt(site.mae_log!, lang)), site.site);
      assert.ok(text.includes(fmt(s.null.sites.find((n) => n.site === site.site)!.mae_log!, lang)), `null at ${site.site}`);
    }
    assert.doesNotMatch(text, lang === 'es' ? /\bmina\b/i : /\bmine\b/i, 'El Aljibe is a quarry');
  }
});

test('a parity panel per variant holds every answered blast and the section links the App', () => {
  for (const lang of ['en', 'es'] as const) {
    const s = sieved();
    const section = sievedSection(lang);
    assert.match(section, /data-sieved-parity="4"/);
    const points = (html: string) => [...html.matchAll(/data-parity-points="(\d+)"/g)].map((m) => Number(m[1]));
    assert.deepEqual(points(section), s.arms.map((a) => a.sites.reduce((n, x) => n + x.predicted, 0)));
    assert.match(section, /href="\/app"/);
  }
});

test('adversarial: without published_sieved the sieve-fitted section says it is unavailable', () => {
  for (const lang of ['en', 'es'] as const) {
    const bare = structuredClone(benchmark);
    delete bare.published_sieved;
    const { html, errors } = topicHtml('published', lang, { b: bare, corpus });
    const section = sections(html)[2].html;
    assert.match(textOf(section), lang === 'es' ? /no disponible/i : /not available/i);
    assert.doesNotMatch(section, /<table/);
    assert.deepEqual(errors, []);
  }
});

test('adversarial: a planted missing prediction removes its point from the panel', () => {
  const planted = structuredClone(benchmark);
  planted.published_sieved!.arms[0].sites[3].blasts[0].x50_predicted_m = null;
  const first = (data: TopicData, lang: Lang) => Number(/data-parity-points="(\d+)"/.exec(sievedSection(lang, data))![1]);
  for (const lang of ['en', 'es'] as const) assert.equal(first({ b: planted, corpus }, lang), first(FULL, lang) - 1);
});

test('adversarial: every abstaining cell names inputs in words, so the table holds no unbreakable code name', () => {
  for (const lang of ['en', 'es'] as const) {
    const cells = rowsOf(tableOf(sievedSection(lang), 'sieved-scores')).flat().filter((c) => c.startsWith(lang === 'es' ? 'se abstiene' : 'abstains'));
    assert.ok(cells.length >= 6);
    for (const cell of cells) for (const word of cell.split(/\s+/)) assert.ok(!word.includes('_') && word.length <= 20, `${lang}: ${word}`);
  }
});

test('adversarial: a planted score moves its cell and no score of the artifact is typed in the page', () => {
  const planted = structuredClone(benchmark);
  planted.published_sieved!.arms[0].sites[3].mae_log = 0.123456;
  for (const lang of ['en', 'es'] as const) {
    const cell = (data: TopicData) => rowsOf(tableOf(sievedSection(lang, data), 'sieved-scores'))[1][4];
    assert.ok(cell({ b: planted, corpus }).startsWith(fmt(0.123456, lang)));
    assert.notEqual(cell({ b: planted, corpus }), cell(FULL));
  }
  const source = readFileSync(join(FRONTEND, 'src', 'pages', 'benchmark', 'Published.tsx'), 'utf8');
  assert.doesNotMatch(source, /\d+[.,]\d{3,}/, 'no score or size typed');
  for (const n of [...sieved().arms.flatMap((a) => a.sites), ...sieved().null.sites]) if (n.mae_log !== null) assert.ok(!source.includes(n.mae_log.toFixed(2)), `${n.mae_log}`);
});

test('adversarial: a planted fit flag removes the out-of-sample reading', () => {
  const planted = structuredClone(benchmark);
  for (const site of planted.published_sieved!.arms[3].sites) site.in_fit = true;
  assert.match(textOf(sievedSection('en')), /out-of-sample test/);
  assert.doesNotMatch(textOf(sievedSection('en', { b: planted, corpus })), /out-of-sample test/);
});

test('the page has the six topics of the mapping, at most six peers, each with a bilingual label', () => {
  assert.deepEqual(
    TOPICS.map((t) => t.id),
    EXPECTED.map(([id]) => id),
  );
  assert.ok(TOPICS.length <= 6, 'six peers, no more (ADR-0071 rule 5)');
  for (const t of TOPICS) assert.ok(t.label.en.length > 3 && t.label.es.length > 3, t.id);
});

for (const lang of ['en', 'es'] as const) {
  test(`every topic carries its areas, each at its floor, in ${lang}`, () => {
    const caveat: string[] = [];
    for (const [id, areas] of EXPECTED) {
      const { html, errors } = topicHtml(id, lang);
      const found = sections(html);
      assert.deepEqual(found.map((s) => s.area), areas, `${id}: the areas of its sections`);
      assert.equal(count(html, /data-doc-section/g), areas.length, `${id}: one DocSection per area entry`);
      for (const s of found) {
        assert.match(s.html, /data-refs="[1-9]\d*"/, `${id}/${s.area}: at least one reference declared`);
        if (s.area === 'results' || s.area === 'comparison') assert.ok(tables(s.html) + charts(s.html) >= 1, `${id}/${s.area}: a table or chart`);
        if (s.area === 'robustness') assert.ok(charts(s.html) >= 1, `${id}/${s.area}: a chart`);
        if (s.area === 'live') assert.ok(controls(s.html) >= 1, `${id}/${s.area}: a control registered with the panel`);
        if (s.area === 'provenance') assert.ok(tables(s.html) >= 1, `${id}/${s.area}: a table`);
        if (s.area === 'caveat') caveat.push(s.html);
      }
      assert.equal(equations(html), captionedEquations(html), `${id}: every equation has a caption`);
      assert.deepEqual(errors, [], `${id} (${lang}): the shell reported ${errors.join(' | ')}`);
    }
    assert.equal(caveat.length, 1, 'exactly one caveat section on the page');
    assert.equal(honest(caveat[0]) + strong(caveat[0]), 1, 'exactly one honest or strong callout in the caveat area');
  });

  test(`the whole page holds exactly one honest or strong callout, and captioned figures and equations, in ${lang}`, () => {
    let honestOrStrong = 0;
    let figs = 0;
    let eqs = 0;
    for (const [id] of EXPECTED) {
      const { html } = topicHtml(id, lang);
      honestOrStrong += honest(html) + strong(html);
      figs += figures(html);
      eqs += captionedEquations(html);
    }
    assert.equal(honestOrStrong, 1, 'one honest or strong callout on the page');
    assert.ok(figs >= 4, `${figs} captioned figures`);
    assert.ok(eqs >= 3, `${eqs} captioned equations`);
  });

  test(`the live panel renders its controls while the models load, and the page has a lede of 35 words, in ${lang}`, () => {
    const { html } = topicHtml('live', lang, NO_MODELS);
    assert.ok(controls(html) >= 2, 'the set and the arm controls');
    const page = render(() => createElement(BenchmarkPage, FULL), lang);
    assert.match(page.html, /data-doc-page/, 'DocPage');
    const lede = /<p class="lede">([\s\S]*?)<\/p>/.exec(page.html);
    assert.ok(lede, 'lede');
    assert.ok(words(textOf(lede[1])) >= 35, `${lang}: lede of ${words(textOf(lede[1]))} words`);
    for (const t of TOPICS) assert.ok(page.html.includes(t.label[lang]), `${lang}: tab ${t.id}`);
    assert.deepEqual(page.errors, [], page.errors.join(' | '));
  });
}

test('the Spanish paragraphs are Spanish: none equals an English one, few English function words, decimal commas', () => {
  const english = /\b(?:the|and|of|which|with|is|are|that|this|from|on)\b/gi;
  for (const [id] of EXPECTED) {
    const en = new Set(paragraphs(topicHtml(id, 'en').html));
    const es = paragraphs(topicHtml(id, 'es').html).filter((p) => words(p) >= 25);
    assert.ok(es.length >= 1, `${id}: Spanish paragraphs`);
    for (const p of es) {
      assert.ok(!en.has(p), `${id}: an English paragraph shown in Spanish: ${p.slice(0, 60)}`);
      const plain = p.replace(/\([^()]*\d{4}[^()]*\)/g, ' ').replace(/\b[A-Z][A-Za-z-]+ et al\.?/g, ' ');
      const share = count(plain, english) / words(plain);
      assert.ok(share < 0.05, `${id}: ${Math.round(share * 100)} percent English function words in: ${p.slice(0, 60)}`);
      assert.doesNotMatch(plain.replace(/\d+\.\d+\.\d+|CC BY \d+\.\d+/g, ''), /\b\d+\.\d+\b/, `${id}: a point decimal in Spanish: ${p.slice(0, 80)}`);
    }
  }
});

test('the numbers read from the committed documents are on the page, formatted for the language', () => {
  const v = benchmark.verdict;
  const all = v.supports.all.best_learned_r2_identity.toFixed(3);
  const verdictEn = textOf(topicHtml('verdict', 'en').html);
  const verdictEs = textOf(topicHtml('verdict', 'es').html);
  assert.ok(verdictEn.includes(all), 'the best learned score over every blast');
  assert.ok(verdictEs.includes(all.replace('.', ',')), 'the same, with a decimal comma');
  const common = (benchmark.protocols['leave-one-site-out'].arms.null as GroupedArmBlock).common;
  assert.ok(textOf(topicHtml('arms', 'en').html).includes(`${common.n_rows} blasts from ${common.n_sites} sites`), "the common rows are the artifact's");
  assert.ok(textOf(topicHtml('arms', 'es').html).includes(`${common.n_rows} voladuras de ${common.n_sites} sitios`), 'the common rows, in Spanish');
  const sweep = benchmark.network_seed_sweep;
  assert.ok(textOf(topicHtml('published', 'en').html).includes(`${sweep.n_seeds} seeds`), "the seed sweep size is the artifact's");
  const published = v.published_random_split_figures.stacking?.published;
  assert.ok(published !== undefined);
  assert.ok(textOf(topicHtml('robustness', 'es').html).includes(String(published).replace('.', ',')), 'the published figure of one random split');
  const miami = benchmark.site_meta.Miami;
  assert.ok(textOf(topicHtml('provenance', 'en').html).includes(String(miami.n_blasts)), 'the per-site blast count');
});

test('the verdict callout is composed from the fields in both languages and carries no tier name (BL-060)', () => {
  for (const lang of ['en', 'es'] as const) {
    const text = verdictText(benchmark, lang);
    assert.doesNotMatch(text, /classical|cl[aá]sic|state of the art|estado del arte/i, `verdict (${lang})`);
    assert.ok(text.includes('Kuznetsov'), `the Kuznetsov predictors are named (${lang})`);
  }
  const en = verdictText(benchmark, 'en');
  assert.ok(en.includes(benchmark.verdict.supports.all.best_learned_r2_identity.toFixed(3)), "the number is the artifact's");
  assert.ok(en.startsWith(benchmark.verdict.depends_on_support ? 'THE VERDICT DEPENDS ON THE ROW SET.' : 'The learned group'), 'the lead sentence follows the structured fields');
});

test('no topic prints a placeholder of a failed interpolation, in either language', () => {
  for (const lang of ['en', 'es'] as const) {
    for (const [id] of EXPECTED) {
      assert.doesNotMatch(textOf(topicHtml(id, lang).html), /\[object|undefined|NaN/, `${id} (${lang})`);
    }
  }
});

test('the verdict callout keeps its logic: a note only when the criterion is met on both row sets, the interval clears zero and the null is not anti-correlated; otherwise strong', () => {
  const v = benchmark.verdict;
  const { html } = topicHtml('verdict', 'en');
  const all = v.supports.all;
  const clean = v.generalises_across_sites && !v.depends_on_support && !!all.best_learned_interval_95 && all.best_learned_interval_95[0] > 0 && (all.null_pearson_r === null || all.null_pearson_r >= 0);
  const expected = clean ? 'note' : 'strong';
  assert.equal(verdictVariant(benchmark), expected);
  assert.match(html, new RegExp(`data-callout="${expected}"`), 'the variant the committed verdict gives');
  // Engine 0.5.0: the criterion is met as written, but the interval spans zero and the null is anti-correlated, so the caveat stays strong.
  assert.equal(v.generalises_across_sites, true);
  assert.equal(expected, 'strong', 'the committed verdict leaves exactly one strong callout for the caveat area');
  // two-sided: a planted clean verdict is a note
  const planted = { ...benchmark, verdict: { ...v, supports: { ...v.supports, all: { ...all, best_learned_interval_95: [0.1, 0.4] as [number, number], null_pearson_r: 0.2 } } } };
  assert.equal(verdictVariant(planted as typeof benchmark), 'note');
});

test('the verdicts of the two methods are on the verdict topic, in the artifact’s own words and in both languages', () => {
  const pm = benchmark.verdict.proposed_methods;
  assert.ok(pm?.['pooled-rock-factor'] && pm['site-centred-residual']);
  for (const lang of ['en', 'es'] as const) {
    const text = textOf(topicHtml('verdict', lang).html);
    for (const id of ['pooled-rock-factor', 'site-centred-residual'] as const) {
      const verdict = pm[id];
      assert.ok(verdict && 'statement' in verdict);
      if (verdict && 'statement' in verdict) assert.ok(text.includes(nameArms(verdict.statement[lang], lang).slice(0, 60)), `${id} (${lang}): the artifact's statement`);
    }
    const pooled = pm['pooled-rock-factor'];
    if (pooled && pooled.verdict !== 'not evaluated') {
      for (const c of Object.values(pooled.clauses)) assert.ok(text.includes((lang === 'es' ? String(c.value.toFixed(3)).replace('.', ',') : c.value.toFixed(3))), `${lang}: clause value ${c.value}`);
    }
  }
});

test('the arms table gives the coverage of every arm that returns an interval and says so for the others', () => {
  const html = textOf(topicHtml('arms', 'en').html);
  const grouped = benchmark.protocols['leave-one-site-out'].arms['pooled-rock-factor'] as GroupedArmBlock;
  const coverage = grouped.supports.all.distribution?.coverage_90;
  assert.ok(coverage !== null && coverage !== undefined);
  assert.ok(html.includes((coverage as number).toFixed(3)), 'the pooled coverage');
  assert.match(html, /no interval/);
  for (const id of ['Gaussian process regression', 'Quantile gradient boosting', 'Partially pooled rock factor', 'Site-centred residual learner']) assert.ok(html.includes(id), id);
});

test('the live panel re-scores the two published interval methods on the held-out rows and the two rock-factor methods on the fixtures', () => {
  const text = textOf(topicHtml('live', 'en').html);
  assert.match(text, /inside its 90 percent interval/);
  assert.match(text, /rock factor equal to the original/);
  assert.ok(text.includes(`${corpus.fixtures.inputs.length} / ${corpus.fixtures.inputs.length}`), 'every fixture of the two factor arms equals the original');
});

test('the references: every key the page lists is defined, every id exists in CITATIONS, no duplicate', () => {
  const defined = new Set(CITATIONS.map((c) => c.id));
  for (const [key, ids] of Object.entries(BENCHMARK_REFS)) {
    assert.ok(key.startsWith('b-'), `${key}: the key keeps the page's prefix`);
    assert.equal(SECTION_REFS[key], ids);
    assert.equal(new Set(ids).size, ids.length, `${key}: a duplicate reference`);
    for (const id of ids) assert.ok(defined.has(id), `${key}: ${id} is not defined`);
  }
  const dir = join(FRONTEND, 'src', 'pages', 'benchmark');
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.tsx'))) {
    const source = readFileSync(join(dir, file), 'utf8');
    for (const m of source.matchAll(/<Cite id="([^"]+)"/g)) assert.ok(defined.has(m[1]), `${file} cites ${m[1]}, which is not defined`);
    for (const m of source.matchAll(/SECTION_REFS\['([^']+)'\]/g)) assert.ok(BENCHMARK_REFS[m[1]], `${file}: ${m[1]} is not a Benchmark key`);
  }
});

for (const lang of ['en', 'es'] as const) {
  test(`the calibration of a new mine is on the verdicts topic with its verdict and its k-shot comparison, read from the benchmark, in ${lang}`, () => {
    const verdict = benchmark.verdict.proposed_methods?.['shrunk-anchor-calibration'];
    assert.ok(verdict && 'statement' in verdict, 'the benchmark carries the calibration verdict');
    const html = topicHtml('verdict', lang).html;
    const block = html.slice(html.indexOf('data-method="shrunk-anchor-calibration"'));
    assert.ok(block.length < html.length, `${lang}: the calibration block is on the page`);
    const text = textOf(block);
    assert.ok(text.includes(nameArms(verdict.statement[lang], lang)), `${lang}: the artifact's own statement`);
    assert.ok(text.includes(lang === 'es' ? 'Calibración de una mina nueva con sus primeras voladuras' : 'Calibrating a new mine with its first blasts'));
    const table = block.slice(block.indexOf('data-table="calibration-k-shot"'), block.indexOf('</table>', block.indexOf('data-table="calibration-k-shot"')));
    const rows = [...table.matchAll(/<tr><td>(\d+)<\/td><td>([^<]*)<\/td><td>([^<]*)<\/td><td>([^<]*)<\/td><\/tr>/g)];
    assert.deepEqual(rows.map((r) => Number(r[1])), [0, 1, 2, 3, 5]);
  });
}

test('adversarial: the calibration table is the benchmark’s k-shot curve and a planted value moves it', () => {
  const curve = benchmark.extensions?.shrunk_anchor?.k_shot?.['shrunk-anchor-transfer'];
  assert.ok(curve, 'the benchmark carries the k-shot curve of the transfer form');
  const planted = structuredClone(benchmark);
  planted.extensions!.shrunk_anchor!.k_shot!['shrunk-anchor-transfer'].median_site_mae_log['3'].anchor = 0.123456;
  const cell = (b: BenchmarkArtifact, lang: Lang) => {
    const html = render(() => createElement(TOPICS.find((t) => t.id === 'verdict')!.Body, { b, corpus }), lang).html;
    const table = html.slice(html.indexOf('data-table="calibration-k-shot"'));
    return [...table.matchAll(/<tr><td>(\d+)<\/td><td>([^<]*)<\/td>/g)].find((m) => m[1] === '3')?.[2];
  };
  for (const lang of ['en', 'es'] as const) {
    const real = cell(benchmark, lang);
    const moved = cell(planted, lang);
    assert.ok(real && moved, `${lang}: the k = 3 row`);
    assert.notEqual(real, moved, `${lang}: a planted value moves the cell`);
    assert.ok(moved.replace(',', '.').startsWith('0.123'), `${lang}: the cell shows the planted value (${moved})`);
  }
  assert.equal(curve.median_site_mae_log['3'].anchor === null, false);
});

test('adversarial: the sealed confirmation on Granite-NE is re-derived from the baked case, fails as declared, and a planted prediction flips it', () => {
  const granite = JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'data', 'derived', 'real-granite-ne', 'case.json'), 'utf8'));
  const field = fieldConfirmation(granite);
  assert.ok(field, 'the baked case carries the anchor, the measurements and a learned arm');
  assert.equal(field.nBlasts, 5);
  assert.equal(field.passes, field.anchor.mae < field.bestLearned.mae);
  assert.equal(field.passes, false, 'the declared confirmation failed');
  const planted = structuredClone(granite);
  for (const blast of planted.blasts) planted.predictions['scale-free-anchor'][blast.blast_id].x50_m = blast.x50_measured_m;
  assert.equal(fieldConfirmation(planted)!.passes, true, 'an anchor that matches the measurements passes');
  assert.ok(Math.abs(field.anchor.mae - field.rows.find((r) => r.arm === 'scale-free-anchor')!.mae) === 0);
});

test('adversarial: the imputed-diameter anchor on the mine outside the corpus is re-derived from the baked case and equals the transfer anchor there, and a planted prediction breaks the agreement', () => {
  const granite = JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'data', 'derived', 'real-granite-ne', 'case.json'), 'utf8'));
  const same = agreement(granite, 'shrunk-anchor-imputed', 'shrunk-anchor-transfer');
  assert.equal(same.answered, 5);
  assert.equal(same.same, same.answered, 'a blast with a diameter is resolved as the transfer anchor resolves it');
  const planted = structuredClone(granite);
  planted.predictions['shrunk-anchor-imputed'][planted.blasts[0].blast_id].x50_m *= 1.5;
  assert.equal(agreement(planted, 'shrunk-anchor-imputed', 'shrunk-anchor-transfer').same, same.answered - 1);
});

test('the censored predictive is on the verdicts topic with the artifact statement, the comparator the engine chose, the coverage by number of revealed blasts and by site, and the stated limits, in both languages', () => {
  for (const lang of ['en', 'es'] as const) {
    const verdict = benchmark.verdict.proposed_methods?.['anchor-predictive'];
    assert.ok(verdict && 'statement' in verdict, 'the benchmark carries the predictive outcome');
    const html = topicHtml('verdict', lang).html;
    const block = html.slice(html.indexOf('data-method="anchor-predictive"'));
    assert.ok(block.length < html.length, `${lang}: the predictive block is on the page`);
    const text = textOf(block);
    assert.ok(text.includes(nameArms(verdict.statement[lang], lang)), `${lang}: the artifact's own statement`);
    assert.ok(text.includes(verdict.verdict_label[lang]), `${lang}: the artifact's label`);
    assert.ok(block.includes(`data-outcome="${verdict.verdict}"`), `${lang}: the outcome is a data attribute of the block`);
    assert.ok(block.includes('data-table="predictive-by-k"') && block.includes('data-table="predictive-by-site"'), `${lang}: the two tables`);
    assert.ok(block.includes('data-limit="interval-score"') && block.includes('data-limit="gain-sits"'), `${lang}: the interval score and where the gain sits`);
    assert.ok(text.includes(verdict.criterion_digest), `${lang}: the digest of the declaration`);
  }
});

test('the coverage by site is computed from the baked intervals and the measured sizes, and agrees with the pooled coverage of the artifact', () => {
  const ext = benchmark.extensions!.anchor_predictive!;
  const sites = siteCoverage(benchmark)!;
  assert.ok(sites.length === Object.keys(benchmark.site_counts).length, 'every site is listed');
  const inside = sites.reduce((s, c) => s + c.inside, 0);
  const total = sites.reduce((s, c) => s + c.n, 0);
  assert.equal(total, ext.n_scored_k0, 'every scored blast is in a site');
  assert.ok(Math.abs(inside / total - ext.coverage_k0!) < 1e-12, `the sites sum to the pooled coverage ${ext.coverage_k0}`);
  assert.deepEqual([...sites].sort((a, b) => a.share - b.share).map((s) => s.site), sites.map((s) => s.site), 'ordered from the lowest share');
  // where the gain sits: the two row sets and the rest add up to the difference of the artifact
  const split = gainSplit(benchmark, ext)!;
  assert.ok(Math.abs(split.all.n * split.all.difference - split.geometry.n * split.geometry.difference - split.rest!.n * split.rest!.difference) < 1e-9);
  assert.ok(Math.abs(split.all.difference - ext.difference!) < 0.02, 'the mean difference over every blast is the artifact comparison');
});

test('adversarial: a planted supported outcome, comparator and interval change the predictive block, and an outcome that was not evaluated gives its reason', () => {
  for (const lang of ['en', 'es'] as const) {
    const real = benchmark.verdict.proposed_methods!['anchor-predictive']!;
    assert.ok('statement' in real);
    const planted = structuredClone(benchmark);
    const v = planted.verdict.proposed_methods!['anchor-predictive'] as typeof real & { statement: Record<Lang, string>; verdict_label: Record<Lang, string> };
    v.verdict = 'supported';
    v.verdict_label = { en: 'Supported (planted)', es: 'Respaldado (plantado)' };
    v.statement = { en: 'A planted sentence in English.', es: 'Una frase plantada en español.' };
    v.comparator = 'xgboost';
    v.interval_90 = [-0.3, -0.2];
    const html = topicHtml('verdict', lang, { b: planted, corpus }).html;
    const block = textOf(html.slice(html.indexOf('data-method="anchor-predictive"')));
    assert.ok(block.includes(v.statement[lang]) && block.includes(v.verdict_label[lang]), `${lang}: the planted statement and label are the page's`);
    assert.ok(!block.includes(nameArms(real.statement[lang], lang)), `${lang}: the real statement is gone`);
    assert.ok(html.includes('data-outcome="supported"'), `${lang}: the planted outcome is the block's`);
    const skipped = structuredClone(benchmark);
    skipped.verdict.proposed_methods!['anchor-predictive'] = {
      arm: 'shrunk-anchor-imputed', criterion_digest: real.criterion_digest, criterion_id: 'anchor-predictive',
      reason: { en: 'a planted reason', es: 'una razón plantada' }, verdict: 'not evaluated', verdict_label: { en: 'not evaluated', es: 'no evaluado' },
    };
    const noOutcome = textOf(topicHtml('verdict', lang, { b: skipped, corpus }).html);
    assert.ok(noOutcome.includes(lang === 'es' ? 'una razón plantada' : 'a planted reason'), `${lang}: the reason is shown`);
  }
});

/* --------------------------------------------------------------------------------------------- */
/* The product's own methods at five quarries whose fines were counted (EQ-002 to EQ-012)          */
/* --------------------------------------------------------------------------------------------- */

const external = () => benchmark.external_methods!;
const ARM = 'shrunk-anchor-imputed';
const inCase = (b: BenchmarkArtifact, i: 0 | 1) => b.external_methods!.cases[i].arms.find((a) => a.arm === ARM)!;
const calOf = (b: BenchmarkArtifact, i: 0 | 1) => b.external_methods!.cases[i].calibration.find((c) => c.arm === ARM)!.by_k;
const plant = (change: (b: BenchmarkArtifact) => void): TopicData => {
  const b = structuredClone(benchmark);
  change(b);
  return { b, corpus };
};
/** The fourth section of the arms topic. */
const externalSection = (lang: Lang, data: TopicData = FULL) => sections(topicHtml('arms', lang, data).html)[3].html;
const outsideParagraph = (lang: Lang, data: TopicData = FULL) => {
  const html = topicHtml('verdict', lang, data).html;
  const from = html.indexOf('data-limit="outside-corpus"');
  return textOf(html.slice(html.lastIndexOf('<p', from), html.indexOf('</p>', from)));
};
const marked = (html: string, name: string) => {
  const from = html.indexOf(`data-external="${name}"`);
  return from < 0 ? '' : html.slice(html.lastIndexOf('<', from), html.indexOf('</p>', from));
};

test('the external section reads its counts from the benchmark and claims no test, in both languages', () => {
  for (const lang of ['en', 'es'] as const) {
    const em = external();
    const section = externalSection(lang);
    const text = textOf(section);
    const blasts = em.sites.reduce((n, s) => n + s.n, 0);
    assert.ok(text.includes(lang === 'es' ? 'Cada predictor en cinco canteras donde se contaron los finos' : 'Every arm at five quarries whose fines were counted'));
    assert.ok(text.includes(lang === 'es' ? `${blasts} voladuras de ${em.sites.length} canteras` : `${blasts} blasts of ${em.sites.length} quarries`), text.slice(0, 600));
    assert.ok(text.includes(lang === 'es' ? 'no ponen a prueba ningún método' : 'test no method'));
    assert.doesNotMatch(text, lang === 'es' ? /\bmina\b/i : /\bmine\b/i, 'these are quarries');
    assert.doesNotMatch(text, lang === 'es' ? /recomienda|porque las canteras/i : /we recommend|because the quarr/i);
  }
});

test('adversarial: a planted quarry count moves the counts of the external section', () => {
  const data = plant((b) => void b.external_methods!.sites.pop());
  const em = data.b.external_methods!;
  const blasts = em.sites.reduce((n, s) => n + s.n, 0);
  const section = externalSection('en', data);
  assert.ok(textOf(section).includes(`${blasts} blasts of ${em.sites.length} quarries`));
  assert.match(section, new RegExp(`data-external-sites="${em.sites.length}"`));
  assert.equal(rowsOf(tableOf(section, 'external-scores'))[0].length, em.sites.length + 1);
  assert.equal(rowsOf(tableOf(section, 'external-anchor')).filter((r) => r.length === 5).length, em.sites.length);
});

test('the external score table holds every answering arm and the null, a part answer says how many and an abstention is named', () => {
  for (const lang of ['en', 'es'] as const) {
    const em = external();
    const section = externalSection(lang);
    const arms = em.cases[0].arms;
    const answering = arms.filter((a) => a.sites.some((x) => x.predicted));
    const body = rowsOf(tableOf(section, 'external-scores')).slice(1);
    assert.equal(body.length, answering.length + 1);
    assert.deepEqual(rowsOf(tableOf(section, 'external-scores'))[0].slice(1), em.sites.map((s) => siteName(s.site)));
    answering.forEach((arm, i) => arm.sites.forEach((site, j) => {
      const cell = body[i][j + 1];
      if (!site.predicted) assert.equal(cell, lang === 'es' ? 'se abstiene' : 'abstains');
      else {
        assert.ok(cell.startsWith(fmt(site.mae_log!, lang)), `${arm.arm}/${site.site}: ${cell}`);
        const part = `${site.predicted} ${lang === 'es' ? 'de' : 'of'} ${site.n}`;
        assert.equal(cell.includes(part), site.predicted < site.n, `${arm.arm}/${site.site}: ${cell}`);
      }
    }));
    em.null.sites.forEach((site, j) => assert.equal(body[answering.length][j + 1], fmt(site.mae_log!, lang)));
    const silent = textOf(marked(section, 'silent'));
    assert.ok(silent.includes(lang === 'es' ? 'no hay factor de roca disponible para estas canteras' : 'no rock factor is available for these quarries'), silent);
    assert.ok(silent.includes(lang === 'es' ? 'asigna un grupo' : 'assigns a rock-stiffness group'));
    for (const s of em.sites) assert.ok(!silent.includes(s.site), `no quarry identifier: ${s.site}`);
  }
});

test('adversarial: a planted abstention and a planted part answer are written as such', () => {
  const data = plant((b) => {
    const arms = b.external_methods!.cases[0].arms.filter((a) => a.sites.some((x) => x.predicted));
    for (const site of arms[0].sites) Object.assign(site, { predicted: 0, mae_log: null, mean_log_error: null });
    arms[1].sites[0].predicted = arms[1].sites[0].n - 1;
  });
  const answering = data.b.external_methods!.cases[0].arms.filter((a) => a.sites.some((x) => x.predicted));
  for (const lang of ['en', 'es'] as const) {
    const section = externalSection(lang, data);
    const body = rowsOf(tableOf(section, 'external-scores')).slice(1);
    assert.equal(body.length, answering.length + 1);
    const n = answering[0].sites[0].n;
    assert.ok(body[0][1].includes(`${n - 1} ${lang === 'es' ? 'de' : 'of'} ${n}`), body[0][1]);
  }
});

test('adversarial: the score table declares as many arms as it has rows', () => {
  const section = externalSection('en');
  const declared = Number(/data-external-arms="(\d+)"/.exec(section)![1]);
  assert.equal(rowsOf(tableOf(section, 'external-scores')).length - 1, declared + 1);
  assert.match(section, /data-external-sites="5"/);
});

test('the reading of the external scores counts the quarries too coarse, too fine and where the null is closer', () => {
  for (const lang of ['en', 'es'] as const) {
    const sites = inCase(benchmark, 0).sites;
    const coarse = sites.filter((x) => x.mean_log_error! > 0);
    const nullCloser = sites.filter((x) => external().null.sites.find((n) => n.site === x.site)!.mae_log! < x.mae_log!).length;
    const text = textOf(marked(externalSection(lang), 'reading'));
    const lo = Math.exp(Math.min(...coarse.map((x) => x.mean_log_error!))).toFixed(1);
    const hi = Math.exp(Math.max(...coarse.map((x) => x.mean_log_error!))).toFixed(1);
    const at = (s: string) => (lang === 'es' ? s.replace('.', ',') : s);
    assert.ok(text.includes(lang === 'es' ? `entre ${at(lo)} y ${at(hi)} veces` : `${lo} to ${hi} times too coarse`), text);
    assert.equal(coarse.length, 4);
    assert.ok(text.includes(lang === 'es' ? 'en cuatro de las cinco canteras' : 'at four of the five quarries'), text);
    assert.ok(text.includes(lang === 'es' ? 'demasiado finos en Barap' : 'too fine at Barap'), text);
    assert.ok(text.includes(lang === 'es' ? `más cerca que este predictor en ${nullCloser}` : `closer than this arm at ${nullCloser}`), text);
    assert.ok(text.includes(lang === 'es' ? 'no está establecido' : 'not established'), text);
  }
});

test('adversarial: planted signs turn the reading of the external scores around', () => {
  const data = plant((b) => {
    for (const x of inCase(b, 0).sites) x.mean_log_error = -Math.abs(x.mean_log_error!);
  });
  const text = textOf(marked(externalSection('en', data), 'reading'));
  assert.ok(!text.includes('too coarse'), text);
  assert.ok(text.includes('too fine'), text);
});

test('the anchor table shows both diameter cases and never the reason of the withheld case', () => {
  for (const lang of ['en', 'es'] as const) {
    const section = externalSection(lang);
    const body = rowsOf(tableOf(section, 'external-anchor')).filter((r) => r.length === 5);
    const printed = inCase(benchmark, 0).sites;
    assert.equal(body.length, printed.length);
    printed.forEach((site, i) => {
      const unknown = inCase(benchmark, 1).sites[i];
      assert.deepEqual(body[i], [
        siteName(site.site),
        fmt(Math.exp(site.mean_log_error!), lang, 2),
        fmt(site.coverage_90!, lang, 2),
        fmt(Math.exp(unknown.mean_log_error!), lang, 2),
        fmt(unknown.coverage_90!, lang, 2),
      ]);
    });
    const printedAnswering = external().cases[0].arms.filter((a) => a.arm !== ARM && a.sites.some((x) => x.predicted)).map((a) => a.arm);
    const abstain = external().cases[1].arms.filter((a) => printedAnswering.includes(a.arm) && a.sites.every((x) => !x.predicted)).length;
    assert.ok(textOf(marked(section, 'without-diameter')).includes(String(abstain)));
    assert.doesNotMatch(textOf(section), /publishes no hole diameter|no publica el diámetro/);
  }
});

test('adversarial: a planted coverage and factor move their cells in the anchor table', () => {
  const data = plant((b) => Object.assign(inCase(b, 0).sites[0], { coverage_90: 0.125, mean_log_error: 2 }));
  const body = (d: TopicData) => rowsOf(tableOf(externalSection('en', d), 'external-anchor')).filter((r) => r.length === 5);
  assert.equal(body(data)[0][1], Math.exp(2).toFixed(2));
  assert.equal(body(data)[0][2], '0.13');
  assert.deepEqual(body(data).slice(1), body(FULL).slice(1));
});

test('the calibration table and its reading come from the benchmark and link the method, in both languages', () => {
  for (const lang of ['en', 'es'] as const) {
    const section = externalSection(lang);
    assert.ok(textOf(section).includes(lang === 'es' ? 'Después de medir las primeras voladuras de la cantera' : 'After the first blasts of the quarry are measured'));
    const body = rowsOf(tableOf(section, 'external-calibration')).filter((r) => r.length === 6);
    const known = calOf(benchmark, 0);
    const unknown = calOf(benchmark, 1);
    assert.equal(body.length, known.length);
    known.forEach((row, i) => {
      assert.equal(body[i][0], String(row.k));
      assert.equal(body[i][1], fmt(row.mean.mae_log!, lang));
      if (row.mean.mae_log_revealed_mean !== null) assert.equal(body[i][2], fmt(row.mean.mae_log_revealed_mean, lang));
      else assert.match(body[i][2], lang === 'es' ? /no disponible/ : /not available/);
      assert.equal(body[i][3], fmt(row.mean.coverage_90!, lang, 2));
      assert.equal(body[i][4], fmt(unknown[i].mean.mae_log!, lang));
      assert.equal(body[i][5], fmt(unknown[i].mean.coverage_90!, lang, 2));
    });
    assert.match(section, /<svg/);
    assert.match(section, /href="\/methodology\?topic=pooling"/);
    const text = textOf(marked(section, 'calibration-reading'));
    const pct = (v: number) => String(Math.round(v * 100));
    assert.ok(text.includes(fmt(known[1].mean.mae_log!, lang)), text);
    assert.ok(text.includes(pct(known[1].mean.coverage_90!)), text);
    assert.ok(text.includes(siteName('ElAljibe2022')), text);
    assert.ok(text.includes(lang === 'es' ? 'con cada número de voladuras' : 'at every count'), text);
    assert.ok(text.includes(lang === 'es' ? 'intervalo' : 'interval'), text);
  }
});

test('adversarial: a planted calibration takes the other branch of every sentence', () => {
  const data = plant((b) => {
    for (const row of calOf(b, 0)) {
      if (row.k > 0) row.mean.mae_log_revealed_mean = row.mean.mae_log! + 0.5;
      for (const site of row.sites) site.coverage_90 = 0.95;
    }
    calOf(b, 0)[1].mean.mae_log = calOf(b, 0)[0].mean.mae_log! + 0.1;
  });
  const text = textOf(marked(externalSection('en', data), 'calibration-reading'));
  assert.ok(!text.includes('is closer at every count'), text);
  assert.ok(text.includes('no quarry stays below 80 percent'), text);
  assert.ok(text.includes('raises the error'), text);
});

test('the imputed verdict says what the arm did outside the corpus without a diameter', () => {
  for (const lang of ['en', 'es'] as const) {
    const printed = inCase(benchmark, 0).sites;
    const withheld = inCase(benchmark, 1).sites;
    const larger = withheld.filter((x, i) => x.mae_log! > printed[i].mae_log!).length;
    const smaller = withheld.filter((x, i) => x.mae_log! < printed[i].mae_log!).length;
    const text = outsideParagraph(lang);
    // The Granite-NE sentence needs that mine's baked case, which a server render has not loaded: its place is held in the source.
    assert.match(readFileSync(join(FRONTEND, 'src', 'pages', 'benchmark', 'ImputedVerdict.tsx'), 'utf8'), /outside\.agreement\.site[\s\S]*the imputation was not used there/);
    assert.doesNotMatch(text, /No mine outside the corpus has tested|Ninguna mina fuera del corpus la ha probado|only evidence|única evidencia/);
    for (const sites of [printed, withheld]) {
      const top = Math.exp(Math.max(...sites.map((x) => x.mean_log_error!)));
      assert.ok(text.includes(fmt(top, lang, 1)), `${fmt(top, lang, 1)} in ${text}`);
    }
    assert.ok(text.includes(lang === 'es' ? `mayor en ${larger} de las ${printed.length} canteras y menor en ${smaller}` : `larger at ${larger} of the ${printed.length} quarries and smaller at ${smaller}`), text);
  }
});

test('adversarial: planted errors move the counts of the imputation and no report leaves no claim', () => {
  const data = plant((b) => inCase(b, 1).sites.forEach((x, i) => (x.mae_log = inCase(b, 0).sites[i].mae_log! / 2)));
  assert.ok(outsideParagraph('en', data).includes('larger at 0 of the 5 quarries and smaller at 5'));
  const bare = plant((b) => void delete b.external_methods);
  const text = outsideParagraph('en', bare);
  assert.ok(text.includes('carries no report'), text);
  assert.doesNotMatch(text, /quarries and smaller/);
});

test('the calibration verdict and the published section point to the five quarries', () => {
  for (const lang of ['en', 'es'] as const) {
    const calibration = marked(topicHtml('verdict', lang).html, 'calibration');
    const rows = calOf(benchmark, 0);
    for (const k of [1, 3]) {
      assert.ok(textOf(calibration).includes(fmt(rows[k].mean.mae_log!, lang)), `k=${k}`);
      assert.ok(textOf(calibration).includes(fmt(rows[k].mean.mae_log_revealed_mean!, lang)), `k=${k}`);
    }
    assert.match(calibration, /href="\/benchmark\?topic=arms"/);
    const published = marked(topicHtml('published', lang).html, 'published');
    assert.match(published, /href="\/benchmark\?topic=arms"/);
    assert.ok(textOf(published).includes(lang === 'es' ? 'Cada predictor' : 'Every arm'));
  }
});

test('adversarial: without external_methods every surface says so or leaves its sentence out', () => {
  const bare = plant((b) => void delete b.external_methods);
  for (const lang of ['en', 'es'] as const) {
    const section = externalSection(lang, bare);
    assert.match(textOf(section), lang === 'es' ? /no disponible/i : /not available/i);
    assert.doesNotMatch(section, /<table/);
    assert.equal(marked(topicHtml('published', lang, bare).html, 'published'), '');
    const calibration = textOf(marked(topicHtml('verdict', lang, bare).html, 'calibration'));
    assert.ok(calibration.includes(lang === 'es' ? 'no trae' : 'carries no'), calibration);
    assert.deepEqual(topicHtml('arms', lang, bare).errors, []);
  }
});

test('adversarial: no score of the report is typed and no tier word reaches the new surfaces', () => {
  const sources = ['pages/benchmark/ExternalSites.tsx', 'lib/external.ts'].map((p) => readFileSync(join(FRONTEND, 'src', p), 'utf8'));
  for (const source of sources) {
    assert.doesNotMatch(source, /\d+[.,]\d{3,}/);
    for (const sites of [inCase(benchmark, 0).sites, external().null.sites]) for (const s of sites) assert.ok(!source.includes(s.mae_log!.toFixed(2)), `${s.mae_log}`);
  }
  for (const lang of ['en', 'es'] as const) assert.doesNotMatch(textOf(externalSection(lang)), /state of the art|beyond|SOTA|BS-\d|classical|clásico|estado del arte/i);
});

/* --------------------------------------------------------------------------------------------- */
/* The declared test of the mine hypotheses (docs/design/features/next-blast/, NX-010 and NX-011)  */
/* --------------------------------------------------------------------------------------------- */

/** The block of a method on the verdicts topic: up to the next method's heading. */
const methodBlock = (method: string, lang: Lang, b: BenchmarkArtifact = benchmark): string => {
  const html = topicHtml('verdict', lang, { b, corpus }).html;
  const from = html.slice(html.indexOf(`data-method="${method}"`));
  assert.ok(from.length < html.length, `${lang}: the block is on the page`);
  const next = from.indexOf('<h4', from.indexOf('<h4') + 1);
  return next < 0 ? from : from.slice(0, next);
};

const mineBlock = (lang: Lang, b?: BenchmarkArtifact): string => methodBlock('mine-hypotheses', lang, b);
const shareBlock = (lang: Lang, b?: BenchmarkArtifact): string => methodBlock('share-passing', lang, b);
const curveBlock = (lang: Lang, b?: BenchmarkArtifact): string => methodBlock('size-curve', lang, b);

test('the mine section states every question with both outcomes from the benchmark', () => {
  const { test: declared } = benchmark.mine_hypotheses!;
  for (const lang of ['en', 'es'] as const) {
    const html = mineBlock(lang);
    const text = textOf(html);
    const fmt = (v: number, d: number) => (lang === 'es' ? v.toFixed(d).replace('.', ',') : v.toFixed(d));
    assert.ok(text.includes(testStatement(benchmark.mine_hypotheses!, lang)), `${lang}: the statement`);
    assert.ok(html.includes(`data-outcomes="${QUESTIONS.map((x) => question(declared, x.id).outcome).join(' ')}"`), lang);
    const rows = [...html.matchAll(/<tr data-question="([a-z]+)">([\s\S]*?)<\/tr>/g)];
    assert.equal(rows.length, 8, 'the eight comparisons that decide the four questions');
    for (const { id, title } of QUESTIONS) {
      const q = question(declared, id);
      const own = rows.filter((r) => r[1] === id);
      assert.ok(textOf(own[0][2]).includes(title[lang]), `${lang} ${id}`);
      assert.ok(own[0][2].includes(`data-outcome="${q.outcome}"`) && own[0][2].includes(`data-outcome-by-paper="${q.outcome_by_paper}"`), `${lang} ${id}: both outcomes`);
      const deciding = q.comparisons.filter((c) => c.rule === 'interval below zero');
      assert.equal(own.length, deciding.length);
      for (const [i, c] of deciding.entries()) {
        const cell = textOf(own[i][2]);
        assert.ok(cell.includes(compared(c.method, lang)), `${lang} ${id}: ${c.method}`);
        assert.ok(cell.includes(fmt(c.difference, 4)) && cell.includes(fmt(c.interval[1], 4)) && cell.includes(fmt(c.interval_by_paper[1], 4)), `${lang} ${id}: ${cell}`);
      }
    }
    assert.ok(html.includes('data-table="mine-by-measured"'));
    for (const v of declared.coverage) assert.ok(text.includes(fmt(v, 3)), `${lang}: coverage ${v}`);
    assert.ok(text.includes(declared.declared.sha256), 'the digest of the declaration');
    assert.ok(text.includes(lang === 'es' ? 'ninguna prueba cubre esa versión' : 'no test covers that version'));
  }
  const named = new Set(Object.keys(COMPARED));
  for (const q of declared.questions) for (const c of q.comparisons) assert.ok(named.has(c.method), `${c.method} has no name`);
});

test('adversarial: a planted outcome turns every sentence of the mine section, and without the report it claims nothing', () => {
  const planted = structuredClone(benchmark);
  for (const q of planted.mine_hypotheses!.test.questions) {
    q.outcome = q.outcome === 'supported' ? 'refuted' : 'supported';
    q.outcome_by_paper = q.outcome;
  }
  const bare = structuredClone(benchmark);
  delete bare.mine_hypotheses;
  const source = ['pages/benchmark/MineVerdict.tsx', 'pages/methodology/MineHypotheses.tsx', 'lib/mineText.ts'].map((p) => readFileSync(join(FRONTEND, 'src', p), 'utf8')).join('\n');
  for (const lang of ['en', 'es'] as const) {
    const real = textOf(mineBlock(lang));
    const turned = textOf(mineBlock(lang, planted));
    assert.ok(real.includes(lang === 'es' ? 'sirve por su intervalo, no por su punto' : 'of use for its interval, not for its point'));
    assert.ok(!turned.includes(lang === 'es' ? 'sirve por su intervalo' : 'of use for its interval'), turned.slice(0, 400));
    const asked = benchmark.mine_hypotheses!.test.questions.find((q) => q.id === 'predictive')!.sites; // the sites that can answer the question, not all the sites of the test
    assert.ok(real.includes(lang === 'es' ? `${asked} de ellas con las tres voladuras` : `${asked} of them with the three blasts`));
    assert.match(turned, lang === 'es' ? /tras una a tres voladuras medidas quedó refutada/ : /after one to three measured blasts was refuted/);
    const without = mineBlock(lang, bare);
    assert.match(textOf(without), lang === 'es' ? /no trae la prueba declarada/ : /carries no declared test/);
    assert.doesNotMatch(without, /<table|\d[.,]\d/);
    assert.doesNotMatch(real, /state of the art|beyond|SOTA|BS-\d|classical|clásico|estado del arte|\bNaN\b|undefined|\$\{/i);
  }
  for (const q of benchmark.mine_hypotheses!.test.questions) for (const c of q.comparisons) assert.ok(!source.includes(Math.abs(c.difference).toFixed(4)), `the difference ${c.difference} is typed`);
});

/* The declared test of the percent under one size (docs/design/features/share-passing/, SH-013 and SH-014)  */

test('the share section states both questions with their outcomes and keeps apart what was measured after the test', () => {
  const { test: declared } = benchmark.share_passing!;
  for (const lang of ['en', 'es'] as const) {
    const html = shareBlock(lang);
    const text = textOf(html);
    const fmt = (share: number, d = 1) => points(share, lang, d);
    assert.ok(text.includes(shareStatement(benchmark.share_passing!, lang)), `${lang}: the statement`);
    assert.ok(html.includes('data-outcomes="supported refuted"'), lang);
    const rows = [...html.matchAll(/<tr data-share-question="([a-z]+)">([\s\S]*?)<\/tr>/g)];
    for (const { id, title } of SHARE_QUESTIONS) {
      const q = shareQuestion(declared, id);
      const own = rows.filter((r) => r[1] === id);
      assert.equal(own.length, q.comparisons.length, `${lang} ${id}: every comparison, not only the ones that decide`);
      assert.ok(textOf(own[0][2]).includes(title[lang]) && own[0][2].includes(`data-outcome="${q.outcome}"`) && own[0][2].includes(`data-outcome-by-cluster="${q.outcome_by_cluster}"`), `${lang} ${id}`);
      for (const [i, c] of q.comparisons.entries()) {
        const cell = textOf(own[i][2]);
        assert.ok(cell.includes(shareCompared(c.method, lang)) && shareCompared(c.method, lang) !== c.method, `${lang} ${id}: ${c.method} has a name`);
        for (const v of [c.difference, c.interval[0], c.interval[1], c.interval_by_cluster[1]]) assert.ok(cell.includes(fmt(v, 2)), `${lang} ${id} ${c.method}: ${fmt(v, 2)} in ${cell}`);
      }
    }
    assert.ok(text.includes(declared.declared.sha256), 'the digest of the declaration');
    // The figures of the wider interval stand in their own table, after a sentence that says they are not of the test.
    const after = html.indexOf('data-table="share-after"');
    assert.ok(after > html.indexOf('data-table="share-by-measured"'));
    for (const w of declared.after_the_test.where) assert.ok(textOf(html.slice(after)).includes(fmt(w.coverage)), `${lang}: ${w.id}`);
    assert.match(textOf(html.slice(after)), lang === 'es' ? /no es parte de ella/ : /not part of it/);
    assert.match(text, lang === 'es' ? /ninguna de ellas metálica/ : /none of them a metal mine/);
    assert.match(text, lang === 'es' ? /18 en Indonesia/ : /18 in Indonesia/);
  }
});

test('adversarial: a planted outcome turns every sentence of the share section, and without the report it claims nothing', () => {
  const planted = structuredClone(benchmark);
  for (const q of planted.share_passing!.test.questions) {
    q.outcome = q.outcome === 'supported' ? 'refuted' : 'supported';
    q.outcome_by_cluster = q.outcome;
  }
  const bare = structuredClone(benchmark);
  delete bare.share_passing;
  const files = ['pages/benchmark/ShareVerdict.tsx', 'pages/methodology/SharePassing.tsx', 'lib/shareText.ts', 'workbench/nextShare.tsx'];
  const source = files.map((p) => readFileSync(join(FRONTEND, 'src', p), 'utf8')).join('\n');
  for (const lang of ['en', 'es'] as const) {
    const real = textOf(shareBlock(lang));
    const turned = textOf(shareBlock(lang, planted));
    assert.match(real, lang === 'es' ? /quedó sostenida, se remuestreen minas o grupos de minas: yerra en/ : /was supported, whether mines or clusters of mines are resampled: it misses by/);
    assert.match(turned, lang === 'es' ? /tras una a tres voladuras medidas quedó refutada/ : /after one to three measured blasts was refuted/);
    assert.ok(!turned.includes(lang === 'es' ? 'yerra en' : 'it misses by'), turned.slice(0, 500));
    const without = shareBlock(lang, bare);
    assert.match(textOf(without), lang === 'es' ? /no trae la prueba declarada/ : /carries no declared test/);
    assert.doesNotMatch(without, /<table|\d[.,]\d/);
    assert.doesNotMatch(real, /state of the art|beyond|SOTA|BS-\d|classical|clásico|estado del arte|\bNaN\b|undefined|\$\{/i);
  }
  const { test: declared } = benchmark.share_passing!;
  const figures = [declared.error, ...declared.questions.flatMap((q) => q.comparisons.map((c) => Math.abs(c.difference))), declared.questions[1].coverage as number, ...declared.after_the_test.where.map((w) => w.coverage)];
  for (const v of figures) for (const d of [1, 2]) assert.ok(!source.includes(` ${(v * 100).toFixed(d)} `), `the figure ${(v * 100).toFixed(d)} is typed`);
});

/* The declared test of the whole size curve (docs/design/features/size-curve/)                    */

test('the size curve section states the three claims with both outcomes, the second scoring and the practice scored afterwards', () => {
  const report = benchmark.size_curve!;
  const { test: declared } = report;
  for (const lang of ['en', 'es'] as const) {
    const html = curveBlock(lang);
    const text = textOf(html);
    const fmt = (v: number) => gap(v, lang);
    assert.ok(text.includes(curveStatement(report, lang)), `${lang}: the statement`);
    assert.ok(html.includes('data-outcomes="supported supported partial"'), lang);
    const rows = [...html.matchAll(/<tr data-curve-claim="([a-z-]+)">([\s\S]*?)<\/tr>/g)];
    for (const { id, title } of CURVE_CLAIMS) {
      const q = curveClaim(declared, id);
      const own = rows.filter((r) => r[1] === id);
      assert.equal(own.length, q.comparisons.length, `${lang} ${id}: every comparison, not only the ones that decide`);
      assert.ok(textOf(own[0][2]).includes(title[lang]) && own[0][2].includes(`data-outcome="${q.outcome}"`) && own[0][2].includes(`data-outcome-by-paper="${q.outcome_by_paper}"`), `${lang} ${id}`);
      for (const [i, c] of q.comparisons.entries()) {
        const cell = textOf(own[i][2]);
        assert.ok(cell.includes(curveCompared(c.method, lang)) && curveCompared(c.method, lang) !== c.method, `${lang} ${id}: ${c.method} has a name`);
        for (const v of [c.difference, c.interval[0], c.interval[1], c.interval_by_paper[1]]) assert.ok(cell.includes(fmt(v)), `${lang} ${id} ${c.method}: ${fmt(v)} in ${cell}`);
      }
    }
    assert.ok(text.includes(declared.declared.sha256), 'the digest of the declaration');
    // The interval that decides the main claim shows on which side of zero it ends, with mines and with papers.
    const [near] = curveClaim(declared, 'predictive').comparisons;
    assert.deepEqual([near.interval[1], near.interval_by_paper[1]].map((v) => Number(gap(v, 'en')) < 0), [true, false]);
    // The main claim is told with both resamplings, never with the one it holds in alone.
    const main = curveClaim(declared, 'predictive');
    assert.notEqual(main.outcome, main.outcome_by_paper);
    assert.ok(text.includes(curveOutcomeText(main, lang)), lang);
    // What the first run read otherwise, and what it changed.
    assert.match(text, lang === 'es' ? /Un resultado cambió/ : /One outcome changed/);
    assert.ok(text.includes(lang === 'es' ? `la primera corrida leyó ${declared.first_run.blasts_read_otherwise} de los ${declared.declared.test.blasts}` : `the first run read ${declared.first_run.blasts_read_otherwise} of the ${declared.declared.test.blasts}`), lang);
    // The practice scored after the test is level, and the page says why it was not in it.
    assert.ok(html.includes('data-fourth-practice="level"'), lang);
    assert.match(text, lang === 'es' ? /debió nombrarse con su incertidumbre/ : /should have been named with its uncertainty/);
    // A score a percent, and one a number of measured curves.
    assert.equal((html.slice(html.indexOf('data-table="curve-by-share"'), html.indexOf('data-table="curve-by-number"')).match(/<tr>/g) ?? []).length, declared.shares.length + 1, lang);
    assert.deepEqual([...html.matchAll(/data-curves="(\d)"/g)].map((m) => m[1]), ['1', '2', '3'], lang);
    assert.match(text, lang === 'es' ? /No está en los finos/ : /It is not in the fines/);
  }
});

test('adversarial: planted outcomes turn every sentence of the size curve section, and without the report it claims nothing', () => {
  const planted = structuredClone(benchmark);
  const other = planted.size_curve!.test;
  for (const q of other.claims) q.outcome = q.outcome_by_paper = 'not supported';
  other.first_run.outcomes_by_paper.predictive = 'not supported';
  const rival = other.after_the_test.fourth_practice.comparisons.find((c) => c.id === 'whole')!;
  rival.interval = [-0.03, -0.01];
  const bare = structuredClone(benchmark);
  delete bare.size_curve;
  const files = ['pages/benchmark/CurveVerdict.tsx', 'pages/methodology/SizeCurve.tsx', 'lib/curveText.ts', 'workbench/nextCurve.tsx'];
  const source = files.map((p) => readFileSync(join(FRONTEND, 'src', p), 'utf8')).join('\n');
  for (const lang of ['en', 'es'] as const) {
    const real = textOf(curveBlock(lang));
    const html = curveBlock(lang, planted);
    const turned = textOf(html);
    const gain = lang === 'es' ? /su puntaje de error, donde menos es mejor, queda un \d+ por ciento por debajo/ : /its error score, where less is better, is \d+ percent below/;
    assert.match(real, gain);
    assert.doesNotMatch(turned, gain);
    assert.match(turned, lang === 'es' ? /no sostenida, se remuestreen minas o artículos/ : /not supported, whether mines or papers are resampled/);
    assert.match(turned, lang === 'es' ? /Ningún resultado cambió/ : /No outcome changed/);
    assert.ok(html.includes('data-fourth-practice="behind"'), lang);
    assert.doesNotMatch(turned, lang === 'es' ? /queda a la par en esas minas/ : /is level with it at those mines/);
    const without = curveBlock(lang, bare);
    assert.match(textOf(without), lang === 'es' ? /no trae la prueba declarada de la curva/ : /carries no declared test of the size curve/);
    assert.doesNotMatch(without, /<table|\d[.,]\d/);
    assert.doesNotMatch(real, /state of the art|beyond|SOTA|BS-\d|classical|clásico|estado del arte|\bNaN\b|undefined|\$\{/i);
  }
  const { test: declared } = benchmark.size_curve!;
  const figures = [declared.error['size-curve'].curve, declared.crps['size-curve'].curve, ...declared.claims.flatMap((q) => q.comparisons.map((c) => Math.abs(c.difference))).filter((v) => v >= 0.01)];
  for (const v of figures) for (const d of [3, 4]) assert.ok(!source.includes(v.toFixed(d)), `the figure ${v.toFixed(d)} is typed`);
});

test('content standards: no em-dash, arrow or emoji, no internal reference, no raw toFixed in the page files', () => {
  const dir = join(FRONTEND, 'src', 'pages');
  const files = [
    join(dir, 'Benchmark.tsx'),
    ...readdirSync(join(dir, 'benchmark')).map((f) => join(dir, 'benchmark', f)),
    join(FRONTEND, 'src', 'viz', 'figures', 'benchmark.tsx'),
  ];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    assert.doesNotMatch(text, /[\u2014\u2192\u2190\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u, `${file}: em-dash, arrow or emoji`);
    assert.doesNotMatch(text, /\.toFixed\(/, `${file}: raw toFixed`);
    assert.doesNotMatch(text, /\bBL-\d+|CAOS_MANAGE|[A-Z]:[\\/]/, `${file}: an internal reference`);
  }
  for (const lang of ['en', 'es'] as const) {
    for (const [id] of EXPECTED) {
      assert.doesNotMatch(textOf(topicHtml(id, lang).html), /[\u2014\u2192\u2190]/u, `${id}: em-dash or arrow in the rendered text`);
    }
  }
});

test('a criterion digest wraps anywhere so a phone-width page does not scroll sideways (gate G5 at 390 px)', () => {
  const source = readFileSync(join(import.meta.dirname, '..', 'src', 'pages', 'benchmark', 'ProposedMethods.tsx'), 'utf8');
  assert.equal([...source.matchAll(/<code className="fr-digest">\{\w+\.criterion_digest\}<\/code>/g)].length, 3);
  const calibration = readFileSync(join(import.meta.dirname, '..', 'src', 'pages', 'benchmark', 'Calibration.tsx'), 'utf8');
  const scaleFree = readFileSync(join(import.meta.dirname, '..', 'src', 'pages', 'benchmark', 'ScaleFreeVerdict.tsx'), 'utf8');
  assert.equal([...scaleFree.matchAll(/<code className="fr-digest">\{\w+\.criterion_digest\}<\/code>/g)].length, 1);
  const imputed = readFileSync(join(import.meta.dirname, '..', 'src', 'pages', 'benchmark', 'ImputedVerdict.tsx'), 'utf8');
  assert.equal([...imputed.matchAll(/<code className="fr-digest">\{\w+\.criterion_digest\}<\/code>/g)].length, 1);
  const predictive = readFileSync(join(import.meta.dirname, '..', 'src', 'pages', 'benchmark', 'PredictiveVerdict.tsx'), 'utf8');
  assert.equal([...predictive.matchAll(/<code className="fr-digest">\{\w+\.criterion_digest\}<\/code>/g)].length, 1);
  assert.equal([...calibration.matchAll(/<code className="fr-digest">\{\w+\.criterion_digest\}<\/code>/g)].length, 1);
  assert.match(readFileSync(join(import.meta.dirname, '..', 'src', 'fragmenta.css'), 'utf8'), /\.fr-digest\s*\{[^}]*overflow-wrap:\s*anywhere/);
});

for (const lang of ['en', 'es'] as const) {
  test(`the scale-free anchor is on the verdicts topic with its verdict, the comparator the engine chose, the Miami comparison and the failed confirmation, read from the artifacts, in ${lang}`, () => {
    const verdict = benchmark.verdict.proposed_methods?.['scale-free-anchor'];
    assert.ok(verdict && 'statement' in verdict, 'the benchmark carries the scale-free verdict');
    const html = topicHtml('verdict', lang).html;
    const block = html.slice(html.indexOf('data-method="scale-free-anchor"'));
    assert.ok(block.length < html.length, `${lang}: the scale-free block is on the page`);
    const text = textOf(block);
    assert.ok(text.includes(nameArms(verdict.statement[lang], lang)), `${lang}: the artifact's own statement`);
    assert.ok(text.includes(nameArms(verdict.comparator, lang)), `${lang}: the comparator is named from the artifact`);
    assert.ok(text.includes(lang === 'es' ? 'Ancla de Kuznetsov sin escala' : 'Scale-free Kuznetsov anchor'));
    assert.ok(block.includes('data-limit="no-geometry"') && block.includes('data-limit="geometry-rows"'), `${lang}: the Miami and the geometry-rows limits`);
    assert.ok(block.includes('data-limit="field-confirmation"'), `${lang}: the field confirmation is stated`);
  });
}

for (const lang of ['en', 'es'] as const) {
  test(`the imputed-diameter anchor is on the verdicts topic with its verdict, the comparator the engine chose, the Miami cap, the scale-free supersession and the stated limit, read from the artifacts, in ${lang}`, () => {
    const verdict = benchmark.verdict.proposed_methods?.['shrunk-anchor-imputed'];
    assert.ok(verdict && 'statement' in verdict, 'the benchmark carries the imputed verdict');
    const html = topicHtml('verdict', lang).html;
    const block = html.slice(html.indexOf('data-method="shrunk-anchor-imputed"'));
    assert.ok(block.length < html.length, `${lang}: the imputed block is on the page`);
    const text = textOf(block);
    assert.ok(text.includes(nameArms(verdict.statement[lang], lang)), `${lang}: the artifact's own statement`);
    assert.ok(text.includes(lang === 'es' ? 'Ancla contraída con diámetro imputado' : 'Shrunk anchor with an imputed diameter'));
    assert.ok(block.includes('data-limit="no-geometry"') && block.includes('data-limit="outside-corpus"') && block.includes('data-limit="twin"'), `${lang}: the limits are stated`);
    // the scale-free anchor says it is superseded exactly when the comparator the artifact names for it is a method of this product
    const sf = benchmark.verdict.proposed_methods?.['scale-free-anchor'];
    assert.ok(sf && 'statement' in sf);
    const sfBlock = textOf(html.slice(html.indexOf('data-method="scale-free-anchor"'), html.indexOf('data-method="shrunk-anchor-imputed"')));
    assert.equal(sfBlock.includes(lang === 'es' ? 'Reemplazada.' : 'Superseded.'), sf.comparator === 'shrunk-anchor-imputed', `${lang}: the supersession follows the artifact`);
    assert.ok(sfBlock.includes(nameArms(sf.statement[lang], lang)), `${lang}: the scale-free statement is the artifact's, whatever its verdict`);
  });
}

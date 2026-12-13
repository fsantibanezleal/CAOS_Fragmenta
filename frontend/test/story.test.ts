/**
 * The guided story (ADR-0082 section 3, shell 0.26.4): four steps on one real campaign, each a stage with three anchored
 * callouts and a docked panel linked to it, a shared cursor, and a deep link. The shell gate (G21) measures the rendered
 * route; this test holds what can be counted without layout: the declared routes, the numbers every step prints against
 * the committed artifacts, the callouts' anchors on the drawn objects, and the linked ids of the scene and the panel.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import test from 'node:test';

import { pick } from '@fasl-work/caos-app-shell';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { matchRoutes } from 'react-router';

import type { BenchmarkArtifact, CaseArtifact } from '../src/lib/contract.types';
import { facts } from '../src/lib/facts';
import { ROUTE_TABLE } from '../src/routes';

registerHooks({
  load(url, context, nextLoad) {
    return url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : nextLoad(url, context);
  },
});
const { STORY_STEPS, buildStory, callouts, cursorCount, defaultCursor, defaultSelection, headline, linkedIds, resolveCursor, summary } =
  await import('../src/pages/story/model');
const { layoutOf, StoryScene } = await import('../src/pages/story/scenes');

const FRONTEND = process.cwd();
const DERIVED = join(FRONTEND, '..', 'data', 'derived');
const readJson = <T>(path: string): T => JSON.parse(readFileSync(join(DERIVED, path), 'utf8')) as T;
const product = JSON.parse(readFileSync(join(FRONTEND, '..', 'product.json'), 'utf8')) as { showcase?: { story_routes?: string[] } };
const artifact = readJson<CaseArtifact>('real-murgul/case.json');
const benchmark = readJson<BenchmarkArtifact>('benchmark.json');
const data = buildStory(artifact, benchmark);
assert.ok(data, 'the default case builds a story');

const SIZES = [
  { width: 1000, height: 520 },
  { width: 640, height: 400 },
  { width: 330, height: 320 },
];
const words = (text: string) => text.trim().split(/\s+/).length;

test('product.json declares the story routes, one per step in order, three to six', () => {
  const declared = product.showcase?.story_routes ?? [];
  assert.deepEqual(declared, STORY_STEPS.map((s) => `/story/${s}`));
  assert.ok(declared.length >= 3 && declared.length <= 6);
});

test('the route table answers every declared step with the story page', () => {
  const routes = ROUTE_TABLE.map((r) => ({ path: r.path }));
  for (const step of STORY_STEPS) {
    const hit = matchRoutes(routes, `/story/${step}`)?.[0];
    assert.equal(hit?.route.path, '/story/:step', step);
  }
  assert.equal(ROUTE_TABLE.find((r) => r.path === '/story/:step')?.page, 'story');
});

test('the blasts, the predictions and the curves are those of the committed artifact', () => {
  assert.equal(data.blasts.length, artifact.blasts.length);
  for (const b of data.blasts) {
    const row = artifact.blasts.find((x) => x.blast_id === b.id);
    assert.equal(b.measuredM, row?.x50_measured_m);
    assert.equal(b.predictedM, artifact.predictions.kuznetsov[b.id].x50_m);
  }
  for (const c of data.curves) {
    const source = artifact.distributions[c.id as 'swebrec'];
    assert.equal(c.x50M, source.x50_m);
    assert.equal(c.p80M, source.p80_m);
    assert.equal(c.sizesM.length, source.sizes_m.length);
  }
  assert.equal(data.repBlastId, artifact.representative_blast_id);
  assert.equal(data.score?.r2, artifact.scores.kuznetsov.r2_identity);
});

test('the benchmark rows are the learned arms and the proposed methods, with their random and held-out-by-site scores', () => {
  const f = facts(benchmark);
  const proposed = ['pooled-rock-factor', 'site-centred-residual', 'shrunk-anchor', 'shrunk-anchor-transfer', 'scale-free-anchor', 'shrunk-anchor-imputed'];
  assert.deepEqual(data.arms.map((a) => a.id).sort(), [...new Set([...f.learned, ...proposed])].sort());
  for (const arm of data.arms) {
    assert.equal(arm.site, f.site(arm.id));
    assert.equal(arm.random, f.random(arm.id)?.r2_identity ?? null);
    assert.equal(arm.proposed, proposed.includes(arm.id), arm.id);
  }
  for (const id of proposed) {
    const v = benchmark.verdict.proposed_methods?.[id as 'pooled-rock-factor'] as { verdict_label: { en: string; es: string } };
    assert.deepEqual(data.proposedVerdicts[id], v.verdict_label, `${id}: the verdict label is the artifact's`);
  }
  assert.equal(data.verdict.bestLearned, benchmark.verdict.best_learned_arm);
  assert.equal(data.verdict.nullSite, benchmark.verdict.null_r2_identity);
});

test('a case with no measured blast has no story: a missing number says so, nothing is invented', () => {
  const synthetic = readJson<CaseArtifact>('synth-sweep-burden/case.json');
  assert.equal(buildStory(synthetic, benchmark), null);
});

test('every headline states a number in at most twelve words, in both languages, for every selection', () => {
  for (const step of STORY_STEPS) {
    for (const id of linkedIds(step, data)) {
      for (const lang of ['en', 'es'] as const) {
        const line = headline(step, data, id, lang);
        assert.match(line, /\d/, `${step} ${id} ${lang}: ${line}`);
        assert.ok(words(line) <= 12, `${step} ${id} ${lang} has ${words(line)} words: ${line}`);
        assert.ok(summary(step, lang).length > 20);
      }
    }
  }
});

test('the first headline carries the measured range of the artifact', () => {
  const measured = data.blasts.map((b) => b.measuredM);
  const min = Math.round(Math.min(...measured) * 100);
  const max = Math.round(Math.max(...measured) * 100);
  const line = headline('measure', data, defaultSelection('measure', data), 'en');
  assert.ok(line.includes(String(min)) && line.includes(String(max)), line);
});

test('the decide headline is the verdict of the benchmark: the best learned arm held out by site', () => {
  const line = headline('decide', data, defaultSelection('decide', data), 'en');
  assert.ok(line.includes(benchmark.verdict.best_learned_r2_identity.toFixed(2)), line);
});

test('every step has three callouts, each with a value, a unit, a state, a source and a subject drawn in the scene', () => {
  for (const step of STORY_STEPS) {
    for (const lang of ['en', 'es'] as const) {
      const items = callouts(step, data, defaultSelection(step, data), defaultCursor(step, data), lang);
      assert.equal(items.length, 3, `${step} ${lang}`);
      for (const item of items) {
        assert.ok(item.value.trim() && pick(item.unit, lang).trim() && pick(item.source, lang).trim() && pick(item.eyebrow, lang).trim(), `${step} ${item.id}`);
        assert.ok(['alarm', 'warning', 'normal', 'selected', 'inactive'].includes(item.state), `${step} ${item.id} ${item.state}`);
      }
      assert.equal(new Set(items.map((i) => i.id)).size, 3);
    }
  }
});

test('the anchors lie on the drawn objects, inside the drawing, at the three sizes of the gate', () => {
  for (const step of STORY_STEPS) {
    for (const size of SIZES) {
      const layout = layoutOf(step, data, defaultSelection(step, data), defaultCursor(step, data), size);
      const items = callouts(step, data, defaultSelection(step, data), defaultCursor(step, data), 'en');
      for (const item of items) {
        const at = layout.anchors[item.subject];
        assert.ok(at, `${step}: no anchor for ${item.subject}`);
        assert.ok(at.x >= 0 && at.x <= size.width && at.y >= 0 && at.y <= size.height, `${step} ${item.id} ${JSON.stringify(at)} in ${size.width}x${size.height}`);
      }
      const spots = items.map((item) => layout.anchors[item.subject]);
      for (let i = 0; i < spots.length; i += 1) {
        for (let j = i + 1; j < spots.length; j += 1) {
          assert.ok(Math.hypot(spots[i].x - spots[j].x, spots[i].y - spots[j].y) > 12, `${step}: two anchors on one spot`);
        }
      }
    }
  }
});

test('the scene draws one linked object per panel item, with the same ids', () => {
  for (const step of STORY_STEPS) {
    const html = renderToStaticMarkup(
      createElement(StoryScene, { step, data, selected: defaultSelection(step, data), cursor: defaultCursor(step, data), size: SIZES[0], lang: 'en', onSelect: () => undefined }),
    );
    const ids = [...html.matchAll(/data-linked-id="([^"]+)"[^>]*data-linked-view="scene"|data-linked-view="scene"[^>]*data-linked-id="([^"]+)"/g)].map((m) => m[1] ?? m[2]);
    assert.deepEqual([...new Set(ids)].sort(), [...linkedIds(step, data)].sort(), step);
    assert.equal(html.match(/data-linked-selected="true"/g)?.length, 1, `${step}: exactly one selected object`);
  }
});

test('every cursor marker of a scene reads the same position, the one the scrub control holds', () => {
  for (const step of STORY_STEPS) {
    const n = cursorCount(step, data);
    assert.ok(n >= 2);
    for (const raw of [0, Math.round((n - 1) * 0.63), n - 1, n + 40, -3]) {
      const cursor = resolveCursor(step, data, raw);
      assert.ok(cursor >= 0 && cursor <= n - 1);
      const html = renderToStaticMarkup(
        createElement(StoryScene, { step, data, selected: defaultSelection(step, data), cursor, size: SIZES[0], lang: 'es', onSelect: () => undefined }),
      );
      const positions = [...html.matchAll(/data-linked-cursor-position="([^"]*)"/g)].map((m) => m[1]);
      assert.ok(positions.length >= 1, `${step}: no marker`);
      assert.ok(positions.every((p) => p === String(cursor)), `${step}: ${positions.join(',')} against ${cursor}`);
    }
  }
});

test('the scene says what it draws in both languages and names its axes with their units', () => {
  for (const step of STORY_STEPS) {
    for (const lang of ['en', 'es'] as const) {
      const html = renderToStaticMarkup(
        createElement(StoryScene, { step, data, selected: defaultSelection(step, data), cursor: defaultCursor(step, data), size: SIZES[1], lang, onSelect: () => undefined }),
      );
      assert.match(html, /<svg[^>]+role="group"[^>]+aria-label="[^"]{20,}"/, `${step} ${lang}`);
      assert.match(html, lang === 'es' ? /(cm|%|varianza)/i : /(cm|%|variance)/i, `${step} ${lang}`);
    }
  }
});

test('the targets of the objects of a step never overlap, so a pointer reaches the centre of each (G5)', () => {
  for (const step of STORY_STEPS) {
    for (const size of SIZES) {
      const { objects } = layoutOf(step, data, defaultSelection(step, data), defaultCursor(step, data), size);
      const spots = Object.values(objects);
      for (let i = 0; i < spots.length; i += 1) {
        for (let j = i + 1; j < spots.length; j += 1) {
          const apart = step === 'decide' ? Math.abs(spots[i].y - spots[j].y) : Math.hypot(spots[i].x - spots[j].x, spots[i].y - spots[j].y);
          assert.ok(apart >= 18, `${step} ${size.width}x${size.height}: two targets ${apart.toFixed(1)} px apart`);
        }
      }
    }
  }
});

test('the decide step carries the null correlation and the capped Kuznetsov score of the artifact, and a planted value differs', () => {
  assert.equal(data.verdict.nullCorrelation, benchmark.verdict.null_pearson_r);
  const capped = benchmark.protocols['leave-one-site-out'].arms['kuznetsov-capped'] as { supports: { all: { score: { r2_identity: number } } } };
  assert.equal(data.verdict.cappedSite, capped.supports.all.score.r2_identity);
  assert.notEqual(data.verdict.cappedSite, data.verdict.bestSite);
});

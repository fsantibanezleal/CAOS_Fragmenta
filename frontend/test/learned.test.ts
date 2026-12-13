/**
 * The learned tier in the browser, held to the fitted models.
 *
 * Every models file carries, as fixtures, the predictions of the ORIGINAL fitted models (numpy,
 * scikit-learn, xgboost) at all 116 shipped blasts. The TypeScript walker must reproduce them:
 * exactly for the tree models, whose arithmetic is comparisons and stored additions, and to 1e-12
 * relative for the models that call an exponential or a power, where two maths libraries may round
 * the last bit differently.
 *
 * It runs on the COMMITTED files, because those are what the site serves.
 */

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { answerOnDesign, imputedSiteMeanOf, scaleFreeTerm } from '../src/engine/design';
import { FEATURE_ORDER, fittedArms, predictModel } from '../src/engine/learned';
import type { LiveBlast } from '../src/engine/live';
import type { CaseArtifact, CaseIndex, ModelsFile } from '../src/lib/contract.types';

const DERIVED = join(process.cwd(), '..', 'data', 'derived');
const files: ModelsFile[] = readdirSync(join(DERIVED, 'models'))
  .filter((name) => name.endsWith('.json'))
  .map((name) => JSON.parse(readFileSync(join(DERIVED, 'models', name), 'utf8')));

const EXACT = new Set(['forest', 'xgboost', 'stacking']);
const ANCHORS_WITH_PREDICTIVE = ['shrunk-anchor', 'shrunk-anchor-transfer', 'shrunk-anchor-imputed'];

test('there is one models file per campaign plus the corpus', () => {
  assert.equal(files.length, 11);
  assert.ok(files.some((f) => f.scope === 'corpus' && f.held_out_site === null));
});

test('the walker reproduces every fitted model at every fixture', () => {
  let checked = 0;
  for (const file of files) {
    const arms = fittedArms(file);
    for (const [name, expected] of Object.entries(file.fixtures.expected)) {
      const model = arms[name];
      file.fixtures.inputs.forEach((input, i) => {
        const { value } = predictModel(model, input.features, 'en', {
          siteMean: file.fixtures.site_means?.[input.site],
          // the imputed-diameter form takes the site means over every blast of the site, the other two over those with geometry
          anchorSiteMean: (name === 'shrunk-anchor-imputed' ? file.fixtures.imputed_site_means : file.fixtures.anchor_site_means)?.[input.site],
          scaleFreeSiteMean: file.fixtures.scale_free_site_means?.[input.site],
          site: input.site,
        });
        const want = expected[i];
        if (want === null) {
          assert.equal(value, null, `${file.scope}/${name}/${input.blast_id}: expected a refusal`);
          return;
        }
        assert.notEqual(value, null, `${file.scope}/${name}/${input.blast_id}: refused, expected ${want}`);
        const tolerance = EXACT.has(model.kind) ? 0 : 1e-12 * Math.abs(want);
        assert.ok(
          Math.abs((value as number) - want) <= tolerance,
          `${file.scope}/${name}/${input.blast_id}: TypeScript ${value} against the fitted model ${want}`,
        );
        checked += 1;
      });
    }
  }
  assert.ok(checked > 8000, `only ${checked} fixtures were checked`);
});

test('the learned predictions the App replays are what the shipped models return', () => {
  const index: CaseIndex = JSON.parse(readFileSync(join(DERIVED, 'manifests', 'index.json'), 'utf8'));
  const byScope = new Map(files.map((f) => [f.scope, fittedArms(f)]));
  let checked = 0;
  for (const entry of index.cases) {
    const artifact: CaseArtifact = JSON.parse(readFileSync(join(DERIVED, entry.artifact_path), 'utf8'));
    const arms = byScope.get(artifact.live_models?.scope ?? '');
    assert.ok(arms, `${entry.case_id}: no models for scope ${artifact.live_models?.scope}`);
    for (const name of ['random-forest', 'xgboost', 'stacking', 'published-neural-net', 'svr-rbf', 'refitted-regression']) {
      if (!arms[name]) continue;
      for (const blast of artifact.blasts) {
        const cell = artifact.predictions[name]?.[blast.blast_id];
        if (!cell || cell.x50_m === null || blast.degenerate_reason) continue;
        const { value } = predictModel(arms[name], FEATURE_ORDER.map((f) => blast.features[f]));
        // The replay is rounded to six decimals; the live value is not.
        assert.ok(value !== null && Math.abs(value - cell.x50_m) <= 5e-7, `${entry.case_id}/${name}/${blast.blast_id}: ${value} against ${cell.x50_m}`);
        checked += 1;
      }
    }
  }
  assert.ok(checked > 400, `only ${checked} case predictions were checked`);
});

test('a design outside the physical range is refused, not drawn', () => {
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const power = fittedArms(corpus)['refitted-regression'];
  // A modulus of 0.5 GPa with a 15:1 bench pushes the refitted power law to about 377 m.
  const { value, reason } = predictModel(power, [3, 15, 80, 0.1, 0.05, 10, 0.5]);
  assert.equal(value, null);
  assert.match(reason ?? '', /plausible fragment range/);
});

// BL-049: the reasons the live engine composes read in the language of the page, like the baked ones.
const ENGLISH_WORDS = /\b(the|no|was|for|model|network|returned|outside|range|equation|refitted)\b/i;

test('the live engine’s reasons are written in both languages, with the Spanish decimal comma', () => {
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const arms = fittedArms(corpus);
  const x = [3, 15, 80, 0.1, 0.05, 10, 0.5];

  const range = (lang: 'en' | 'es') => predictModel(arms['refitted-regression'], x, lang).reason ?? '';
  assert.match(range('en'), /^the model returned \d+(\.\d+)? m, outside the plausible fragment range /);
  assert.match(range('es'), /^el modelo devolvió \d+(,\d+)? m, fuera del rango plausible de tamaños de fragmento, de /);
  assert.ok(!ENGLISH_WORDS.test(range('es')), range('es'));

  const noGroup = (kind: 'refitted-regression' | 'network-ensemble') => {
    const base = Object.values(arms).find((m) => m.kind === (kind === 'refitted-regression' ? 'power-law' : 'network'))!;
    return { ...base, groups: {} } as typeof base;
  };
  const power = noGroup('refitted-regression');
  assert.match(predictModel(power, x, 'en').reason ?? '', /^no refitted equation for group \d$/);
  assert.match(predictModel(power, x, 'es').reason ?? '', /^no hay ecuación reajustada para el grupo \d$/);
  const network = noGroup('network-ensemble');
  assert.match(predictModel(network, x, 'en').reason ?? '', /^no network was trained for group \d$/);
  assert.match(predictModel(network, x, 'es').reason ?? '', /^no se entrenó ninguna red para el grupo \d$/);

  const unknown = { ...arms['refitted-regression'], kind: 'bogus' } as unknown as typeof power;
  assert.equal(predictModel(unknown, x, 'en').reason, 'unknown model kind');
  assert.equal(predictModel(unknown, x, 'es').reason, 'tipo de modelo desconocido');
  // The language is optional and defaults to English, as before.
  assert.equal(predictModel(unknown, x).reason, 'unknown model kind');
});


// Engine 0.5.0: the four arms' intervals, held to the original fitted arms' intervals at every fixture.
// The same relative 1e-12 the point predictions use: an exponential and a Cholesky solve may differ in the last bits.
const INTERVAL_TOLERANCE = 1e-12;

test('the Gaussian process and the quantile boosting reproduce the 90 percent interval of the fitted arm at every fixture', () => {
  let checked = 0;
  for (const file of files) {
    const arms = fittedArms(file);
    for (const [name, wanted] of Object.entries(file.fixtures.expected_interval_90_m ?? {})) {
      if (name === 'scale-free-anchor' || ANCHORS_WITH_PREDICTIVE.includes(name)) continue; // they need their site means: their own tests below hold them
      file.fixtures.inputs.forEach((input, i) => {
        const { interval } = predictModel(arms[name], input.features);
        const want = wanted[i];
        if (want === null) return assert.equal(interval ?? null, null, `${file.scope}/${name}/${input.blast_id}`);
        assert.ok(interval, `${file.scope}/${name}/${input.blast_id}: no interval, expected ${want}`);
        for (const side of [0, 1]) {
          const tolerance = INTERVAL_TOLERANCE * Math.abs(want[side]);
          assert.ok(Math.abs(interval[side] - want[side]) <= tolerance, `${file.scope}/${name}/${input.blast_id}: ${interval[side]} against ${want[side]}`);
        }
        checked += 1;
      });
    }
  }
  assert.ok(checked > 2000, `only ${checked} intervals were checked`);
});

test('the pooled rock factor and the site-centred residual reproduce the factor interval of the fitted arm at every fixture', () => {
  let checked = 0;
  for (const file of files) {
    const arms = fittedArms(file);
    for (const [name, wanted] of Object.entries(file.fixtures.expected_factor_interval_90 ?? {})) {
      file.fixtures.inputs.forEach((input, i) => {
        const { interval } = predictModel(arms[name], input.features, 'en', { siteMean: file.fixtures.site_means?.[input.site] });
        const want = wanted[i];
        if (want === null) return assert.equal(interval ?? null, null);
        assert.ok(interval, `${file.scope}/${name}/${input.blast_id}: no interval`);
        for (const side of [0, 1]) {
          assert.ok(Math.abs(interval[side] - want[side]) <= INTERVAL_TOLERANCE * Math.abs(want[side]), `${file.scope}/${name}/${input.blast_id}: ${interval[side]} against ${want[side]}`);
        }
        checked += 1;
      });
    }
  }
  assert.ok(checked > 2000, `only ${checked} factor intervals were checked`);
});

test('a planted wrong interval is rejected: the interval moves when the kernel scale does', () => {
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const gp = fittedArms(corpus)['gaussian-process'];
  const input = corpus.fixtures.inputs[0];
  const right = predictModel(gp, input.features).interval as [number, number];
  const wrong = predictModel({ ...gp, noise: (gp as { noise: number }).noise * 4 } as typeof gp, input.features).interval as [number, number];
  assert.ok(wrong[1] - wrong[0] > right[1] - right[0] + 1e-6, 'a larger noise level must widen the band');
  const want = (corpus.fixtures.expected_interval_90_m?.['gaussian-process'] as [number, number][])[0];
  assert.ok(Math.abs(wrong[1] - want[1]) > INTERVAL_TOLERANCE * want[1], 'the planted value must fail the parity tolerance');
});

test('the site-centred residual declines without the site mean design, in both languages, and the other arms need none', () => {
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const arms = fittedArms(corpus);
  const x = corpus.fixtures.inputs[0].features;
  for (const lang of ['en', 'es'] as const) {
    const refused = predictModel(arms['site-centred-residual'], x, lang);
    assert.equal(refused.value, null);
    assert.equal(refused.interval, null);
    assert.match(refused.reason ?? '', lang === 'en' ? /mean design/ : /diseño medio/);
  }
  assert.ok(predictModel(arms['pooled-rock-factor'], x).value !== null);
  assert.ok(predictModel(arms['gaussian-process'], x).interval);
});

test('the interval arms keep the point inside the band, and a refusal carries no interval', () => {
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const arms = fittedArms(corpus);
  for (const name of ['gaussian-process', 'quantile-boosting', 'pooled-rock-factor']) {
    for (const input of corpus.fixtures.inputs) {
      const { value, interval } = predictModel(arms[name], input.features);
      assert.ok(value !== null && interval, `${name}/${input.blast_id}`);
      assert.ok(interval[0] <= value && value <= interval[1], `${name}/${input.blast_id}: ${value} outside ${interval}`);
    }
  }
  const refused = predictModel(arms['gaussian-process'], [3, 15, 80, 0.1, 0.05, 10, 0.5]);
  if (refused.value === null) assert.equal(refused.interval, null);
});

test('the shrunk anchors reproduce the fitted arm in metres at every fixture of every models file, to a relative 1e-12', () => {
  let answered = 0;
  let refused = 0;
  for (const file of files) {
    const arms = fittedArms(file);
    for (const name of ['shrunk-anchor', 'shrunk-anchor-transfer']) {
      const model = arms[name];
      assert.ok(model, `${file.scope}: no ${name}`);
      assert.ok(file.fixtures.anchor_site_means, `${file.scope}: no anchor site means`);
      const expected = file.fixtures.expected[name];
      file.fixtures.inputs.forEach((input, i) => {
        const got = predictModel(model, input.features, 'en', {
          anchorSiteMean: file.fixtures.anchor_site_means?.[input.site],
          site: input.site,
        }).value;
        const want = expected[i];
        if (want === null) {
          assert.equal(got, null, `${file.scope}/${name}/${input.blast_id}: expected a refusal`);
          refused += 1;
          return;
        }
        assert.ok(got !== null && Math.abs(got - want) <= 1e-12 * Math.abs(want), `${file.scope}/${name}/${input.blast_id}: ${got} against ${want}`);
        answered += 1;
      });
    }
  }
  assert.ok(answered > 2000 && refused > 0, `answered ${answered}, refused ${refused}`);
});

test('the shrunk anchors decline without the site means, and the published form without a site factor, in both languages', () => {
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const arms = fittedArms(corpus);
  const first = corpus.fixtures.inputs.find((input) => corpus.fixtures.anchor_site_means?.[input.site]) as (typeof corpus.fixtures.inputs)[number];
  const siteMean = corpus.fixtures.anchor_site_means?.[first.site];
  for (const lang of ['en', 'es'] as const) {
    for (const name of ['shrunk-anchor', 'shrunk-anchor-transfer']) {
      const refused = predictModel(arms[name], first.features, lang, { site: first.site });
      assert.equal(refused.value, null, name);
      assert.match(refused.reason ?? '', lang === 'en' ? /needs site_mean/ : /necesita site_mean/);
    }
    const noSite = predictModel(arms['shrunk-anchor'], first.features, lang, { anchorSiteMean: siteMean, site: 'Nowhere' });
    assert.equal(noSite.value, null);
    assert.match(noSite.reason ?? '', lang === 'en' ? /no rock factor is available for Nowhere/ : /no hay factor de roca disponible para Nowhere/);
  }
  // the transfer form needs no site: the rock factor comes from the modulus
  assert.ok(predictModel(arms['shrunk-anchor-transfer'], first.features, 'en', { anchorSiteMean: siteMean }).value !== null);
});

test('a measured size never reaches an anchor prediction: the fixtures come from the inputs alone', () => {
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const arms = fittedArms(corpus);
  // the reader takes the seven inputs and the site means; there is no argument a measured size could travel in,
  // and the fixture inputs hold no size at all
  for (const input of corpus.fixtures.inputs) assert.deepEqual(Object.keys(input).sort(), ['blast_id', 'features', 'site']);
  assert.equal(predictModel(arms['shrunk-anchor'], corpus.fixtures.inputs[0].features).value, null);
});

// ---------------------------------------------------------------------------------------------------- engine 0.7.0: the scale-free anchor

const SCALE_FREE = 'scale-free-anchor';

test('the scale-free anchor reproduces the fitted arm and its interval at every fixture of every models file, to a relative 1e-12, Miami included', () => {
  let answered = 0;
  let miami = 0;
  for (const file of files) {
    const model = fittedArms(file)[SCALE_FREE];
    assert.ok(model, `${file.scope}: no ${SCALE_FREE}`);
    assert.ok(file.fixtures.scale_free_site_means, `${file.scope}: no scale-free site means`);
    const expected = file.fixtures.expected[SCALE_FREE];
    const bands = file.fixtures.expected_interval_90_m?.[SCALE_FREE];
    assert.ok(bands && bands.length === expected.length, `${file.scope}: no interval fixtures`);
    file.fixtures.inputs.forEach((input, i) => {
      const got = predictModel(model, input.features, 'en', { scaleFreeSiteMean: file.fixtures.scale_free_site_means?.[input.site] });
      const want = expected[i];
      assert.ok(want !== null && got.value !== null, `${file.scope}/${input.blast_id}: the arm answers (${got.reason})`);
      assert.ok(Math.abs(got.value - want) <= 1e-12 * Math.abs(want), `${file.scope}/${input.blast_id}: ${got.value} against ${want}`);
      const band = bands[i] as [number, number];
      assert.ok(got.interval && band, `${file.scope}/${input.blast_id}: an interval`);
      for (const k of [0, 1] as const) {
        assert.ok(Math.abs(got.interval[k] - band[k]) <= 1e-12 * Math.abs(band[k]), `${file.scope}/${input.blast_id}: interval end ${k}`);
      }
      answered += 1;
      if (input.site === 'Miami') miami += 1;
    });
  }
  assert.ok(answered > 1200, `answered ${answered}`);
  assert.ok(miami >= 66, `Miami answered ${miami} times`);
});

test('the browser computes the four site means of every fixture site from the inputs alone, the scale-free term to 1e-12 of the engine', () => {
  for (const file of files) {
    const baked = file.fixtures.scale_free_site_means as Record<string, number[]>;
    const bySite = new Map<string, number[][]>();
    for (const input of file.fixtures.inputs) {
      const d: LiveBlast = { S_over_B: input.features[0], H_over_B: input.features[1], B_over_D: input.features[2], T_over_B: input.features[3], Pf_kg_m3: input.features[4], XB_m: input.features[5], E_GPa: input.features[6] };
      bySite.set(input.site, [...(bySite.get(input.site) ?? []), [scaleFreeTerm(d), Math.log(d.E_GPa), Math.log(d.XB_m), Math.log(d.H_over_B)]]);
    }
    assert.deepEqual([...bySite.keys()].sort(), Object.keys(baked).sort(), file.scope);
    for (const [site, rows] of bySite) {
      for (let k = 0; k < 4; k += 1) {
        const mean = rows.reduce((s, r) => s + r[k], 0) / rows.length;
        assert.ok(Math.abs(mean - baked[site][k]) <= 1e-12 * Math.max(1, Math.abs(baked[site][k])), `${file.scope}/${site}/${k}: ${mean} against ${baked[site][k]}`);
      }
    }
  }
});

test('the scale-free anchor declines without four finite site means, in both languages, and needs no site name', () => {
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const arms = fittedArms(corpus);
  const first = corpus.fixtures.inputs[0];
  for (const lang of ['en', 'es'] as const) {
    for (const bad of [undefined, null, [0, 0, 0], [0, 0, 0, Number.NaN]]) {
      const refused = predictModel(arms[SCALE_FREE], first.features, lang, { scaleFreeSiteMean: bad as number[] | null | undefined });
      assert.equal(refused.value, null);
      assert.equal(refused.interval, null);
      assert.match(refused.reason ?? '', lang === 'en' ? /scale-free anchor needs site_mean/ : /sin escala necesita site_mean/);
    }
  }
  assert.ok(predictModel(arms[SCALE_FREE], first.features, 'en', { scaleFreeSiteMean: corpus.fixtures.scale_free_site_means?.[first.site] }).value !== null);
});

test('adversarial: a planted site mean moves the scale-free answer, and the interval brackets the point', () => {
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const arm = fittedArms(corpus)[SCALE_FREE];
  const first = corpus.fixtures.inputs[0];
  const real = corpus.fixtures.scale_free_site_means?.[first.site] as number[];
  const a = predictModel(arm, first.features, 'en', { scaleFreeSiteMean: real });
  const b = predictModel(arm, first.features, 'en', { scaleFreeSiteMean: [real[0] + 0.5, real[1], real[2], real[3]] });
  assert.notEqual(a.value, b.value);
  assert.ok(a.interval && a.value !== null && a.interval[0] < a.value && a.value < a.interval[1]);
});

// ---------------------------------------------------------------------------------------------------- engine 0.7.0: the shrunk anchor with an imputed diameter

const IMPUTED = 'shrunk-anchor-imputed';
const designOf = (features: number[]): LiveBlast => ({ S_over_B: features[0], H_over_B: features[1], B_over_D: features[2], T_over_B: features[3], Pf_kg_m3: features[4], XB_m: features[5], E_GPa: features[6] });

test('the imputed-diameter anchor reproduces the fitted arm at every fixture of every models file, to a relative 1e-12, Miami included', () => {
  let answered = 0;
  let miami = 0;
  for (const file of files) {
    const model = fittedArms(file)[IMPUTED];
    assert.ok(model && model.kind === 'shrunk-anchor', `${file.scope}: no ${IMPUTED}`);
    assert.equal(typeof model.imputed_half_ln_d, 'number', `${file.scope}: no imputed level`);
    const means = file.fixtures.imputed_site_means;
    assert.ok(means && 'Miami' in means, `${file.scope}: no imputed site means with Miami`);
    const expected = file.fixtures.expected[IMPUTED];
    file.fixtures.inputs.forEach((input, i) => {
      const got = predictModel(model, input.features, 'en', { anchorSiteMean: means[input.site], site: input.site });
      const want = expected[i];
      assert.ok(want !== null && got.value !== null, `${file.scope}/${input.blast_id}: the arm answers (${got.reason})`);
      assert.ok(Math.abs(got.value - want) <= 1e-12 * Math.abs(want), `${file.scope}/${input.blast_id}: ${got.value} against ${want}`);
      assert.ok(got.interval, 'from engine 0.8.0 the arm returns the interval of its censored predictive (its parity is held below)');
      answered += 1;
      if (input.site === 'Miami') miami += 1;
    });
  }
  assert.ok(answered > 1200, `answered ${answered}`);
  assert.ok(miami >= 66, `Miami answered ${miami} times`);
});

test('on Miami every imputed answer is the in-situ block size and the other two shrunk anchors still refuse', () => {
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const arms = fittedArms(corpus);
  const miami = corpus.fixtures.inputs.filter((input) => input.site === 'Miami');
  assert.ok(miami.length >= 6);
  for (const input of miami) {
    const got = predictModel(arms[IMPUTED], input.features, 'en', { anchorSiteMean: corpus.fixtures.imputed_site_means?.[input.site] });
    assert.ok(got.value !== null && Math.abs(got.value - input.features[5]) <= 1e-9 * input.features[5], `${input.blast_id}: ${got.value} against the block ${input.features[5]}`);
    assert.equal(corpus.fixtures.anchor_site_means?.['Miami'], undefined, 'the transfer anchor has no Miami site mean');
    assert.equal(predictModel(arms['shrunk-anchor-transfer'], input.features, 'en', {}).value, null);
  }
});

test('the two existing anchors are unchanged: their documents carry a null imputed level and their fixtures still match', () => {
  for (const file of files) {
    for (const name of ['shrunk-anchor', 'shrunk-anchor-transfer']) {
      assert.ok(file.arms[name].kind === 'shrunk-anchor' && (file.arms[name].imputed_half_ln_d ?? null) === null, `${file.scope}/${name}`);
    }
    // the fixture means of the transfer anchor still skip a site without geometry, and the imputed arm has every site
    assert.ok(Object.keys(file.fixtures.imputed_site_means ?? {}).length > Object.keys(file.fixtures.anchor_site_means ?? {}).length, file.scope);
  }
  // a document with a null level behaves as the transfer anchor: same value for the same site means
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const arms = fittedArms(corpus);
  const nulled = { ...arms[IMPUTED], imputed_half_ln_d: null } as typeof arms[string];
  const input = corpus.fixtures.inputs.find((i) => corpus.fixtures.anchor_site_means?.[i.site]) as (typeof corpus.fixtures.inputs)[number];
  const means = corpus.fixtures.anchor_site_means?.[input.site];
  assert.equal(predictModel(nulled, input.features, 'en', { anchorSiteMean: means }).value, predictModel(arms[IMPUTED], input.features, 'en', { anchorSiteMean: means }).value);
  for (const lang of ['en', 'es'] as const) {
    const refusedNull = predictModel(nulled, input.features, lang, {});
    assert.match(refusedNull.reason ?? '', lang === 'en' ? /needs site_mean/ : /necesita site_mean/);
    assert.doesNotMatch(refusedNull.reason ?? '', /imputed_half_ln_d/);
  }
});

test('the imputed anchor declines without three finite site means and says how the imputed level enters, in both languages', () => {
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const arms = fittedArms(corpus);
  const first = corpus.fixtures.inputs[0];
  for (const lang of ['en', 'es'] as const) {
    for (const bad of [undefined, null, [0, 0], [0, 0, Number.NaN]]) {
      const refused = predictModel(arms[IMPUTED], first.features, lang, { anchorSiteMean: bad as number[] | null | undefined });
      assert.equal(refused.value, null);
      assert.match(refused.reason ?? '', lang === 'en' ? /needs site_mean[\s\S]*imputed_half_ln_d/ : /necesita site_mean[\s\S]*imputed_half_ln_d/);
    }
  }
});

test('the browser builds the imputed site mean of Miami from the inputs alone and the design page answers there, centred on itself without site designs', () => {
  for (const file of files) {
    const model = fittedArms(file)[IMPUTED];
    const half = (model as { imputed_half_ln_d: number }).imputed_half_ln_d;
    const rows = file.fixtures.inputs.filter((input) => input.site === 'Miami').map((input) => designOf(input.features));
    const baked = (file.fixtures.imputed_site_means as Record<string, number[]>)['Miami'];
    const built = imputedSiteMeanOf(rows[0], 165, half, { siteDesigns: rows, siteDesignIndex: 0, noGeometryReason: 'no hole diameter', lang: 'en' });
    built.forEach((v, k) => assert.ok(Math.abs(v - baked[k]) <= 1e-12 * Math.max(1, Math.abs(baked[k])), `${file.scope}/${k}: ${v} against ${baked[k]}`));
    // the design page answers on Miami with a size, where the transfer anchor refuses with the case's reason
    const ctx = { rockFactor: null, models: file, lang: 'en' as const, siteDesigns: rows, siteDesignIndex: 0, noGeometryReason: 'no hole diameter' };
    const imputed = answerOnDesign(IMPUTED, rows[0], 165, ctx);
    assert.ok(imputed && imputed.value !== null, `${file.scope}: ${imputed?.reason}`);
    const transfer = answerOnDesign('shrunk-anchor-transfer', rows[0], 165, ctx);
    assert.equal(transfer?.value, null);
    // with no site designs the design is centred on itself and the arm still answers
    const alone = answerOnDesign(IMPUTED, rows[0], 165, { ...ctx, siteDesigns: null, siteDesignIndex: null });
    assert.ok(alone && alone.value !== null);
  }
});

test('a changed design moves the imputed site mean: the changed blast replaces the case\'s own in the site', () => {
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const half = (fittedArms(corpus)[IMPUTED] as { imputed_half_ln_d: number }).imputed_half_ln_d;
  const rows = corpus.fixtures.inputs.filter((input) => input.site === 'Miami').map((input) => designOf(input.features));
  const base = { siteDesigns: rows, siteDesignIndex: 1, noGeometryReason: 'x', lang: 'en' as const };
  const same = imputedSiteMeanOf(rows[1], 165, half, base);
  const moved = imputedSiteMeanOf({ ...rows[1], XB_m: rows[1].XB_m * 2 }, 165, half, base);
  assert.ok(moved[1] > same[1] && Math.abs(moved[1] - same[1] - Math.log(2) / rows.length) < 1e-12);
  // geometry flags: a design with geometry uses the real diameter, so the hole matters there and not on a design without
  const withGeometry = { ...base, noGeometryReason: null, siteHasGeometry: rows.map(() => true) };
  assert.notEqual(imputedSiteMeanOf(rows[1], 120, half, withGeometry)[0], imputedSiteMeanOf(rows[1], 200, half, withGeometry)[0]);
  assert.equal(imputedSiteMeanOf(rows[1], 120, half, base)[0], imputedSiteMeanOf(rows[1], 200, half, base)[0]);
});


// Engine 0.8.0: the censored predictive of the three shrunk anchors, held to the engine's portable reader.
const ANCHOR_INTERVAL_TOLERANCE = 1e-9;

/** What the reader takes for an anchor at a fixture row: its site means, the site, and whether its hole diameter is imputed. */
function anchorOptions(file: ModelsFile, name: string, input: ModelsFile['fixtures']['inputs'][number]) {
  const imputedForm = name === 'shrunk-anchor-imputed';
  return {
    anchorSiteMean: (imputedForm ? file.fixtures.imputed_site_means : file.fixtures.anchor_site_means)?.[input.site],
    site: input.site,
    diameterImputed: imputedForm && (file.fixtures.no_absolute_geometry ?? []).includes(input.blast_id),
  };
}

test('the three shrunk anchors reproduce the engine interval at every fixture of every models file to a relative 1e-9, both ends, Miami included', () => {
  let checked = 0;
  let miami = 0;
  let refused = 0;
  for (const file of files) {
    const arms = fittedArms(file);
    for (const name of ANCHORS_WITH_PREDICTIVE) {
      const model = arms[name];
      assert.ok(model && 'predictive' in model && model.predictive, `${file.scope}/${name}: the document carries no predictive object`);
      const wanted = file.fixtures.expected_interval_90_m?.[name];
      assert.ok(wanted, `${file.scope}/${name}: no expected interval`);
      file.fixtures.inputs.forEach((input, i) => {
        const { value, interval } = predictModel(model, input.features, 'en', anchorOptions(file, name, input));
        const want = wanted[i];
        if (want === null) {
          assert.equal(value, null, `${file.scope}/${name}/${input.blast_id}: expected a refusal`);
          assert.equal(interval ?? null, null);
          refused += 1;
          return;
        }
        assert.ok(interval, `${file.scope}/${name}/${input.blast_id}: no interval, expected ${want}`);
        for (const side of [0, 1]) {
          assert.ok(
            Math.abs(interval[side] - want[side]) <= ANCHOR_INTERVAL_TOLERANCE * Math.abs(want[side]),
            `${file.scope}/${name}/${input.blast_id}: ${interval[side]} against ${want[side]}`,
          );
        }
        assert.ok(value !== null && interval[0] <= value && value <= interval[1], `${name}/${input.blast_id}: the point sits inside its interval`);
        if (input.site === 'Miami') miami += 1;
        checked += 1;
      });
    }
  }
  assert.ok(checked > 2000 && refused > 0, `checked ${checked}, refused ${refused}`);
  assert.ok(miami > 0, 'the imputed anchor answers Miami with an interval');
});

test('adversarial: the imputation variance widens the interval of a blast without a published hole diameter, and only of the imputed form', () => {
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const arms = fittedArms(corpus);
  const miamiBlast = corpus.fixtures.inputs.find((input) => input.site === 'Miami') as (typeof corpus.fixtures.inputs)[number];
  assert.ok((corpus.fixtures.no_absolute_geometry ?? []).includes(miamiBlast.blast_id));
  const model = arms['shrunk-anchor-imputed'];
  const options = anchorOptions(corpus, 'shrunk-anchor-imputed', miamiBlast);
  const imputed = predictModel(model, miamiBlast.features, 'en', options).interval as [number, number];
  const plain = predictModel(model, miamiBlast.features, 'en', { ...options, diameterImputed: false }).interval as [number, number];
  const width = (band: [number, number]) => Math.log(band[1] / band[0]);
  assert.ok((model as { predictive: { imputed_var: number } }).predictive.imputed_var > 0);
  assert.ok(width(imputed) >= width(plain), 'the imputed blast is at least as wide');
  for (const name of ['shrunk-anchor', 'shrunk-anchor-transfer']) {
    assert.equal((arms[name] as { predictive: { imputed_var: number } }).predictive.imputed_var, 0, `${name} needs the diameter, so it imputes nothing`);
  }
});

test('an older models file without a predictive object still answers the point, with no interval', () => {
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const arms = fittedArms(corpus);
  for (const name of ANCHORS_WITH_PREDICTIVE) {
    const { predictive: _dropped, ...older } = arms[name] as unknown as Record<string, unknown>;
    const input = corpus.fixtures.inputs.find((row) => corpus.fixtures.expected[name][corpus.fixtures.inputs.indexOf(row)] !== null) as (typeof corpus.fixtures.inputs)[number];
    const now = predictModel(arms[name], input.features, 'en', anchorOptions(corpus, name, input));
    const before = predictModel(older as unknown as typeof arms[string], input.features, 'en', anchorOptions(corpus, name, input));
    assert.equal(before.value, now.value, `${name}: the point is unchanged`);
    assert.equal(before.interval, null, `${name}: no interval without predictive`);
    assert.equal(before.reason, null);
  }
});

test('adversarial: a document with as many training rows as sites cannot give an interval: the reader abstains in both languages', () => {
  const corpus = files.find((f) => f.scope === 'corpus') as ModelsFile;
  const arms = fittedArms(corpus);
  const model = arms['shrunk-anchor-transfer'] as unknown as { predictive: Record<string, number> };
  const planted = { ...model, predictive: { ...model.predictive, n_rows: model.predictive.n_sites } } as unknown as typeof arms[string];
  const input = corpus.fixtures.inputs.find((row) => corpus.fixtures.anchor_site_means?.[row.site]) as (typeof corpus.fixtures.inputs)[number];
  for (const lang of ['en', 'es'] as const) {
    const out = predictModel(planted, input.features, lang, anchorOptions(corpus, 'shrunk-anchor-transfer', input));
    assert.equal(out.value, null);
    assert.equal(out.interval, null);
    assert.match(out.reason ?? '', lang === 'en' ? /more training rows than training sites/ : /más filas de entrenamiento que sitios/);
  }
});

test('no point prediction of any arm moved from engine 0.7.0, to a relative 1e-10', () => {
  const frozen = JSON.parse(readFileSync(join(process.cwd(), '..', 'tests', 'fixtures', 'points-engine-0.7.0.json'), 'utf8')) as {
    engine: string;
    scopes: Record<string, { blast_ids: string[]; expected: Record<string, (number | null)[]> }>;
  };
  assert.equal(frozen.engine, '0.07.000');
  let checked = 0;
  for (const file of files) {
    const old = frozen.scopes[file.scope];
    assert.ok(old, `${file.scope}: no frozen 0.7.0 values`);
    assert.deepEqual(file.fixtures.inputs.map((row) => row.blast_id), old.blast_ids);
    for (const [name, values] of Object.entries(old.expected)) {
      const now = file.fixtures.expected[name];
      assert.ok(now, `${file.scope}/${name}: the arm vanished`);
      values.forEach((was, i) => {
        if (was === null) return assert.equal(now[i], null, `${file.scope}/${name}[${i}]: an arm that abstained now answers`);
        assert.ok(now[i] !== null && Math.abs((now[i] as number) - was) <= 1e-10 * Math.abs(was), `${file.scope}/${name}[${i}]: ${now[i]} against ${was} of engine 0.7.0`);
        checked += 1;
      });
    }
  }
  assert.ok(checked > 15000, `only ${checked} points were compared`);
});

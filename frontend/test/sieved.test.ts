/**
 * The browser port of the two published sieve-fitted models, held to the engine (docs/design/features/published-sieved-models/).
 *
 * `blastfrag` 0.10.0 computes the fan size-energy model of Sanchidrian and Ouchterlony 2023 (variants par-12, par-13,
 * par-14) and xP-frag of 2017, and the bake copies the engine's report, with ten fixtures, into the benchmark as
 * `published_sieved`. This reads the COMMITTED benchmark, the file the site serves, and holds the port to those fixtures:
 * the artifact's numbers are the port's test, never its source.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import {
  curveSpecs,
  designViewShown,
  editInput,
  emptyState,
  fromBlast,
  inFit,
  inputLabel,
  lackText,
  MODEL_IDS,
  parseInputs,
  presetMeasuredM,
  presetState,
  runSieved,
  shownState,
  sizeAtM,
  SIEVED_KEYS,
  type ModelId,
  type ModelResult,
  type SievedState,
} from '../src/engine/sieved';
import type { BenchmarkArtifact, PublishedSieved, SievedFixture } from '../src/lib/contract.types';

const DERIVED = join(process.cwd(), '..', 'data', 'derived');
const benchmark: BenchmarkArtifact = JSON.parse(readFileSync(join(DERIVED, 'benchmark.json'), 'utf8'));
const report = benchmark.published_sieved as PublishedSieved;
const fixtures = report.fixtures;

const TOL = 1e-9;
const rel = (got: number, want: number) => Math.abs(got - want) / Math.max(Math.abs(want), Number.MIN_VALUE);

/** The model of a fixture: the fan variant, or xP-frag. */
const modelOf = (f: SievedFixture): ModelId => (f.arm === 'fan-energy-2023' ? (f.variant as ModelId) : 'xp-frag');

/** The worst relative difference of a result from a fixture over its x50 and every curve point; Infinity where the grid or the answer differs. */
function worst(f: SievedFixture, got: ModelResult): number {
  if (!got.ok) return Infinity;
  if (got.curve.P.length !== f.curve.P.length || got.curve.x_m.length !== f.curve.x_m.length) return Infinity;
  let w = rel(got.x50_m, f.x50_m);
  for (let i = 0; i < f.curve.P.length; i += 1) {
    if (got.curve.P[i] !== f.curve.P[i]) return Infinity;
    w = Math.max(w, rel(got.curve.x_m[i], f.curve.x_m[i]));
  }
  return w;
}

const EA18 = fixtures.filter((f) => f.name.endsWith('EA18-B1'));

test('the committed benchmark carries ten fixtures: three fan variants and xP-frag on each of two El Aljibe blasts and xP-frag on its Table 9 blast at 0 and 30 ms', () => {
  assert.equal(fixtures.length, 10);
  assert.equal(EA18.length, 4);
  assert.equal(fixtures.filter((f) => f.name.includes('table-9')).length, 2);
  assert.deepEqual(MODEL_IDS, ['par-12', 'par-13', 'par-14', 'xp-frag']);
});

test('the port reproduces every fixture of the committed benchmark to a relative 1e-9', () => {
  for (const f of fixtures) {
    const results = runSieved(f.meta);
    const got = results[modelOf(f)];
    assert.ok(got.ok, `${f.name}: the port answers (${got.ok ? '' : got.missing.join(', ')})`);
    const w = worst(f, got);
    assert.ok(w <= TOL, `${f.name}: worst relative difference ${w}`);
  }
});

test('the fan model is on the integers 3 to 100 and xP-frag on the fractions 0.05 to 1', () => {
  const fan = runSieved(EA18[0].meta)['par-14'];
  const xp = runSieved(EA18[3].meta)['xp-frag'];
  assert.ok(fan.ok && xp.ok);
  if (!fan.ok || !xp.ok) return;
  assert.equal(fan.curve.P.length, 98);
  assert.equal(fan.curve.P[0], 3);
  assert.equal(fan.curve.P[97], 100);
  assert.equal(xp.curve.P.length, 96);
  assert.equal(xp.curve.P[0], 0.05);
  assert.equal(xp.curve.P[95], 1);
});

const ALTERNATIVES = ['energy_factor_above_grade_MJ_m3', 'total_energy_factor_MJ_m3'];

/** The inputs of a fixture without the alternative energy factor, where the fixture also carries the two inputs it stands for. */
function plain(meta: Record<string, number>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...meta };
  if ('explosive_energy_MJ_kg' in meta) for (const alt of ALTERNATIVES) delete out[alt];
  return out;
}

test('removing each input of an El Aljibe fixture in turn makes the models that need it abstain naming that key', () => {
  for (const f of EA18) {
    const needs = modelOf(f);
    for (const key of Object.keys(f.meta)) {
      // The alternative energy factor stands for the powder factor and the explosive energy it was given beside.
      if (ALTERNATIVES.includes(key)) continue;
      const meta = plain(f.meta);
      delete meta[key];
      const got = runSieved(meta)[needs];
      assert.ok(!got.ok, `${f.name} without ${key} draws no curve`);
      if (!got.ok) {
        assert.ok(got.missing.includes(key), `${f.name} names ${key}: ${got.missing.join(', ')}`);
        assert.ok(got.reason.en.length > 0 && got.reason.es.length > 0, 'the reason is in both languages');
      }
    }
    // Without the alternative the powder factor and the energy it stood for are still there and the model answers.
    assert.ok(runSieved(plain(f.meta))[needs].ok, `${f.name} answers on the two inputs the alternative stands for`);
  }
});

test('the fan model needs the powder factor above grade, never the total one, and xP-frag the total one', () => {
  const fan = EA18[0];
  const meta = { ...fan.meta };
  delete meta.energy_factor_above_grade_MJ_m3;
  delete meta.powder_factor_above_grade_kg_m3;
  const got = runSieved({ ...meta, total_powder_factor_kg_m3: 0.51 })['par-12'];
  assert.ok(!got.ok && got.missing.includes('powder_factor_above_grade_kg_m3'));
  const xp = EA18[3];
  const lacks = { ...xp.meta };
  delete lacks.total_powder_factor_kg_m3;
  const r = runSieved({ ...lacks, powder_factor_above_grade_kg_m3: 0.36 })['xp-frag'];
  assert.ok(!r.ok && r.missing.includes('total_powder_factor_kg_m3'));
});

test('the joint orientation index outside 10 to 40 abstains and a zero delay and a vertical hole are valid', () => {
  const xp = fixtures.find((f) => f.name === 'xp-frag-2017-table-9-delay-0') as SievedFixture;
  assert.equal(xp.meta.in_row_delay_ms, 0);
  assert.equal(xp.meta.hole_inclination_deg, 0);
  assert.ok(runSieved(xp.meta)['xp-frag'].ok, 'a delay of 0 and an inclination of 0 are valid for xP-frag');
  for (const jo of [9.99, 40.01, 45]) {
    const got = runSieved({ ...EA18[0].meta, joint_orientation_index: jo });
    for (const id of ['par-12', 'par-13', 'par-14'] as const) {
      const r = got[id];
      assert.ok(!r.ok && r.missing.includes('joint_orientation_index'), `${id} abstains on ${jo}`);
    }
  }
  for (const jo of [10, 40]) assert.ok(runSieved({ ...EA18[0].meta, joint_orientation_index: jo })['par-14'].ok, `the range is closed at ${jo}`);
  // The fan model needs a positive delay; xP-frag allows zero, and a hole at 90 degrees or more is not valid.
  const fan = runSieved({ ...EA18[0].meta, in_row_delay_ms: 0 })['par-14'];
  assert.ok(!fan.ok && fan.missing.includes('in_row_delay_ms'));
  for (const bad of [90, 120, -1]) {
    const r = runSieved({ ...EA18[3].meta, hole_inclination_deg: bad })['xp-frag'];
    assert.ok(!r.ok && r.missing.includes('hole_inclination_deg'), `an inclination of ${bad} is refused`);
  }
});

test('a value that is not a finite number is named, never read as zero', () => {
  for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, null, undefined, '', 'abc']) {
    const r = runSieved({ ...EA18[0].meta, burden_m: bad as never })['par-13'];
    assert.ok(!r.ok && r.missing.includes('burden_m'), `${String(bad)} is named`);
  }
});

test('the optional energy factor stands for the powder factor and the explosive energy, and the modulus falls back on the blast', () => {
  const f = EA18[0];
  const without = { ...f.meta };
  delete without.energy_factor_above_grade_MJ_m3;
  const a = runSieved(f.meta)['par-14'];
  const b = runSieved(without)['par-14'];
  assert.ok(a.ok && b.ok);
  if (a.ok && b.ok) assert.ok(rel(a.x50_m, b.x50_m) < 1e-6, 'the product of the two inputs is the energy factor to six digits');
  const noModulus = { ...f.meta };
  delete noModulus.youngs_modulus_GPa;
  assert.ok(!runSieved(noModulus)['par-14'].ok, 'no modulus and no fallback: it abstains');
  const viaBlast = runSieved(noModulus, 75)['par-14'];
  assert.ok(viaBlast.ok && rel(viaBlast.x50_m, (a as { x50_m: number }).x50_m) < 1e-12, 'the blast modulus is read where the key is absent');
  assert.ok(!runSieved({ ...noModulus, youngs_modulus_GPa: Number.NaN }, 75)['par-14'].ok, 'a present key that is not a number is not replaced');
});

test('the preset is the union of the two models inputs of El Aljibe 2018 B1, with its measured sieved x50 and the in-fit flags of its site', () => {
  const state = presetState(report) as SievedState;
  assert.ok(state, 'the report has the preset');
  assert.equal(state.preset, true);
  assert.equal(SIEVED_KEYS.length, 13);
  for (const key of SIEVED_KEYS) assert.ok(state.text[key] !== '', `${key} is filled`);
  const parsed = parseInputs(state);
  const results = runSieved(parsed);
  for (const id of MODEL_IDS) assert.ok(results[id].ok, `${id} answers on the preset`);
  assert.equal(presetMeasuredM(report), 0.199);
  assert.deepEqual(
    MODEL_IDS.map((id) => inFit(report, id)),
    [true, true, true, false],
    'the fan model is fitted on El Aljibe 2018, xP-frag is not',
  );
  // The preset's x50 stays within the product-rounding of the engine's fixture.
  const fixture = EA18[1];
  const got = results['par-13'];
  assert.ok(got.ok && rel(got.x50_m, fixture.x50_m) < 1e-6);
});

test('without published_sieved the preset and the in-fit flags are unavailable and the models still run', () => {
  assert.equal(presetState(undefined), null);
  assert.equal(presetMeasuredM(undefined), null);
  assert.equal(inFit(undefined, 'par-12'), null);
  const typed = runSieved(EA18[0].meta);
  assert.ok(MODEL_IDS.every((id) => id === 'xp-frag' || typed[id].ok));
});

test('the selected blast starts from empty and fills only what the corpus blast carries', () => {
  const blast = { pattern: { burden_m: 3.1, spacing_m: 3.6, bench_height_m: 12 }, features: { E_GPa: 41 } };
  const filled = fromBlast(blast);
  assert.equal(filled.text.burden_m, '3.1');
  assert.equal(filled.text.spacing_m, '3.6');
  assert.equal(filled.text.bench_height_m, '12');
  assert.equal(filled.text.youngs_modulus_GPa, '41');
  const carried = ['burden_m', 'spacing_m', 'bench_height_m', 'youngs_modulus_GPa'];
  for (const key of SIEVED_KEYS) if (!carried.includes(key)) assert.equal(filled.text[key], '', `${key} is left empty`);
  assert.equal(filled.preset, false);
  const bare = fromBlast({ features: { E_GPa: 41 } });
  assert.equal(bare.text.burden_m, '');
  assert.equal(bare.text.youngs_modulus_GPa, '41');
});

test('the sub-tab opens with the El Aljibe 2018 B1 preset, and a change of case goes back to it', () => {
  const preset = presetState(report) as SievedState;
  assert.deepEqual(shownState(null, report), preset, 'untouched, the preset is shown');
  assert.equal(curveSpecs(runSieved(parseInputs(shownState(null, report)))).lines, 4);
  // A reader's edit or Clear is kept; the case change forgets it (the workbench holds null again).
  const cleared = shownState(emptyState(), report);
  assert.equal(cleared.preset, false);
  assert.ok(SIEVED_KEYS.every((k) => cleared.text[k] === ''), 'Clear empties every field');
  const workbench = readFileSync(join(process.cwd(), 'src', 'workbench', 'Workbench.tsx'), 'utf8');
  assert.match(workbench, /setSievedEdit\(null\)/, 'the case change forgets the reader\'s inputs');
  // Without a report, loading or absent, it opens empty.
  for (const none of [undefined, null]) assert.ok(SIEVED_KEYS.every((k) => shownState(null, none).text[k] === ''));
});

test('the size at a percentage passing is read from each model curve', () => {
  const results = runSieved(EA18[0].meta);
  const par14 = results['par-14'];
  assert.ok(par14.ok);
  if (!par14.ok) return;
  assert.equal(sizeAtM(par14, 50), par14.x50_m);
  assert.equal(sizeAtM(par14, 20), par14.curve.x_m[17]);
  const xp = runSieved(EA18[3].meta)['xp-frag'];
  assert.ok(xp.ok);
  if (!xp.ok) return;
  assert.equal(sizeAtM(xp, 50), xp.x50_m);
  assert.equal(sizeAtM(xp, 80), xp.curve.x_m[75]);
});

test('adversarial: From the selected blast after the preset keeps none of El Aljibe’s rock, delay or energy and draws nothing', () => {
  const filled = fromBlast({ pattern: { burden_m: 3, spacing_m: 3, bench_height_m: 10 }, features: { E_GPa: 40 } });
  const results = runSieved(parseInputs(filled));
  assert.equal(curveSpecs(results).lines, 0);
  for (const id of MODEL_IDS) {
    const r = results[id];
    assert.ok(!r.ok && r.missing.includes('ucs_MPa') && r.missing.includes('in_row_delay_ms') && r.missing.includes('explosive_energy_MJ_kg'), `${id} names what the blast lacks`);
  }
});

test('the four curves share one size grid and each is drawn only between its own first and last size', () => {
  const results = runSieved(EA18[0].meta);
  const xp = runSieved(EA18[3].meta)['xp-frag'];
  const all = { ...results, 'xp-frag': xp };
  const drawn = curveSpecs(all);
  assert.equal(drawn.lines, 4);
  assert.equal(drawn.curves.length, 4);
  assert.ok(drawn.sizesM.every((s, i) => i === 0 || s > drawn.sizesM[i - 1]), 'sizes strictly increase');
  for (const c of drawn.curves) assert.equal(c.values.length, drawn.sizesM.length);
  // xP-frag's fractions are drawn as passing fractions (0 to 1), and the 50 percent point is the model's x50.
  const x = drawn.curves[3];
  const at = drawn.sizesM.indexOf((xp as { x50_m: number }).x50_m);
  assert.ok(at >= 0 && Math.abs((x.values[at] as number) - 0.5) < 1e-12);
});

test('the open sieved sub-tab stays open for a blast with no absolute pattern', () => {
  assert.equal(designViewShown('sieved', false), 'sieved');
  assert.equal(designViewShown('sieved', true), 'sieved');
  assert.equal(designViewShown('bench', false), 'surface', 'the bench still needs a pattern');
  assert.equal(designViewShown('bench', true), 'bench');
  assert.equal(designViewShown('surface', false), 'surface');
});

// Two input sets whose mean size leaves the engine's plausible range (found by comparing the port with the engine on
// random inputs): the engine's arms refuse them (`Arm._guarded`), and every fixture lies inside the range.
const TOO_COARSE_FAN = { burden_m: 5.3900061931054575, spacing_m: 10.198198791997417, bench_height_m: 17.214937259592418, joint_spacing_m: 3.584156133046204, joint_orientation_index: 40, powder_factor_above_grade_kg_m3: 0.10623226988649614, total_powder_factor_kg_m3: 0.6991354734010853, explosive_energy_MJ_kg: 1.824771055011134, p_wave_velocity_m_s: 4528.745352679609, in_row_delay_ms: 13.284562867510271, ucs_MPa: 232.1354347729477, youngs_modulus_GPa: 62.192166071922955, hole_inclination_deg: 21.006878478401568 };
const TOO_COARSE_XP = { burden_m: 9.789113543783289, spacing_m: 1.9382900732673618, bench_height_m: 5.994592745037835, joint_spacing_m: 3.8244432285948218, joint_orientation_index: 18.334302919917377, powder_factor_above_grade_kg_m3: 0.8204890584540293, total_powder_factor_kg_m3: 0.45848782531252674, explosive_energy_MJ_kg: 1.8995412459290115, p_wave_velocity_m_s: 1580.0132895959848, in_row_delay_ms: 0, ucs_MPa: 205.1823921872349, youngs_modulus_GPa: 32.19292928694948, hole_inclination_deg: 0 };

/** A refusal for an implausible size: its kind, no curve, and a reason with the value and the range in both languages. */
function refusedForSize(r: ModelResult, en: string, es: string) {
  assert.ok(!r.ok, `${r.id} refuses a mean size outside the plausible range`);
  if (r.ok) return;
  assert.equal(r.kind, 'size');
  assert.deepEqual(r.missing, []);
  assert.ok(r.reason.en.includes(`${en} m`) && r.reason.en.includes('0.001 to 3 m'), r.reason.en);
  assert.ok(r.reason.es.includes(`${es} m`) && r.reason.es.includes('de 0,001 a 3 m'), r.reason.es);
  assert.equal(lackText(r, 'en'), r.reason.en, 'the table shows the reason');
  assert.equal(lackText(r, 'es'), r.reason.es);
}

test('a mean size outside the plausible range of 0.001 to 3 m is refused by the fan variants and by xP-frag, with the value and the range', () => {
  const coarse = runSieved(TOO_COARSE_FAN);
  refusedForSize(coarse['par-12'], '3.604', '3,604');
  refusedForSize(coarse['par-13'], '3.721', '3,721');
  refusedForSize(coarse['par-14'], '3.781', '3,781');
  assert.ok(coarse['xp-frag'].ok, 'xP-frag is inside the range on those inputs');
  assert.equal(curveSpecs(coarse).lines, 1, 'a refused model draws no curve');
  refusedForSize(runSieved(TOO_COARSE_XP)['xp-frag'], '6.235', '6,235');
  // The lower end: an energy factor far beyond any blast leaves a mean size under a millimetre.
  const fine = runSieved({ ...EA18[0].meta, energy_factor_above_grade_MJ_m3: 1e6 })['par-12'];
  assert.ok(!fine.ok && fine.kind === 'size', 'under 0.001 m is refused too');
});

/* ---------------------------------------------------------------------------------------------- */
/* Adversarial                                                                                      */
/* ---------------------------------------------------------------------------------------------- */

test('adversarial: a planted drift of one part in a million in a fixture or a parameter is found by the comparison', () => {
  const f = EA18[2];
  const got = runSieved(f.meta)['par-14'];
  assert.ok(worst(f, got) <= TOL);
  const bent = structuredClone(f);
  bent.curve.x_m[40] *= 1 + 1e-6;
  assert.ok(worst(bent, got) > TOL, 'a curve point moved by 1e-6 is found');
  const moved = structuredClone(f);
  moved.x50_m *= 1 - 1e-6;
  assert.ok(worst(moved, got) > TOL, 'an x50 moved by 1e-6 is found');
  const shorter = structuredClone(f);
  shorter.curve.P.pop();
  shorter.curve.x_m.pop();
  assert.equal(worst(shorter, got), Infinity, 'a different grid is found');
  // A fourth-digit change of an input moves the answer far beyond the tolerance.
  const other = runSieved({ ...f.meta, ucs_MPa: f.meta.ucs_MPa * 1.0001 })['par-14'];
  assert.ok(worst(f, other) > TOL);
});

test('adversarial: a removed, negative or out-of-range input never yields a curve and is named', () => {
  for (const f of fixtures) {
    const needs = modelOf(f);
    for (const key of Object.keys(f.meta)) {
      if (ALTERNATIVES.includes(key)) continue;
      for (const planted of ['absent', -1, 'x'] as const) {
        const meta = plain(f.meta);
        if (planted === 'absent') delete meta[key];
        else meta[key] = planted;
        const got = runSieved(meta)[needs];
        assert.ok(!got.ok, `${f.name}: ${key} ${String(planted)} draws nothing`);
        if (!got.ok) assert.ok(got.missing.includes(key), `${f.name}: ${key} ${String(planted)} is named in ${got.missing.join(', ')}`);
      }
    }
  }
  // Where the energy factor is the only energy given (the paper's Table 9 blast), removing it names the two inputs it stood for.
  const table9 = fixtures.find((f) => f.name === 'xp-frag-2017-table-9-delay-30') as SievedFixture;
  const lacks: Record<string, unknown> = { ...table9.meta };
  delete lacks.total_energy_factor_MJ_m3;
  const r = runSieved(lacks)['xp-frag'];
  assert.ok(!r.ok && r.missing.includes('total_powder_factor_kg_m3') && r.missing.includes('explosive_energy_MJ_kg'));
  const got = runSieved({ ...EA18[0].meta, joint_orientation_index: 45 })['par-12'];
  assert.ok(!got.ok && got.missing.includes('joint_orientation_index'));
});

test('adversarial: a mean size outside the plausible range never yields a curve', () => {
  const coarse = runSieved(TOO_COARSE_FAN);
  for (const r of [coarse['par-12'], coarse['par-13'], coarse['par-14'], runSieved(TOO_COARSE_XP)['xp-frag']]) {
    assert.ok(!r.ok && r.kind === 'size', `${r.id} refuses`);
    assert.ok(!('curve' in r), `${r.id} carries no curve`);
  }
});

test('adversarial: every lacking-input list of the table is bilingual, names each key once and stays inside the table text', () => {
  const none = runSieved(parseInputs(emptyState()));
  for (const id of MODEL_IDS) {
    const r = none[id];
    assert.ok(!r.ok, `${id} abstains on no input`);
    if (r.ok) continue;
    for (const lang of ['en', 'es'] as const) {
      const text = lackText(r, lang);
      for (const key of r.missing as string[]) {
        const label: string = inputLabel(key)[lang];
        assert.equal(text.split(label).length - 1 >= 1, true, `${id} ${lang} names ${key} as "${label}"`);
      }
      assert.ok(!/[_]/.test(text), `${id} ${lang}: no code identifier reaches the reader's sentence`);
    }
    assert.ok(r.missing.length >= 10, `${id} lacks every input`);
  }
  assert.equal(new Set(SIEVED_KEYS.map((k) => inputLabel(k).en)).size, 13, 'the thirteen English labels differ');
  assert.equal(new Set(SIEVED_KEYS.map((k) => inputLabel(k).es)).size, 13, 'the thirteen Spanish labels differ');
});

const TIER_WORDS = /\bclassical\b|\bcl[áa]sic[oa]s?\b|\bstate[- ]of[- ]the[- ]art\b|\bestado del arte\b|\bbeyond\b|\bm[áa]s all[áa] del\b|\bSOTA\b|\bBS-\d+\b|\btiers?\b|\bniveles? de m[ée]todo\b/i;

test('adversarial: no tier word reaches the text of the sub-tab in either language', () => {
  assert.ok(TIER_WORDS.test('the classical tier'), 'the scan finds a planted tier word');
  assert.ok(TIER_WORDS.test('un método del estado del arte'), 'and its Spanish form');
  assert.ok(TIER_WORDS.test('BS-3'), 'and a claim id');
  assert.ok(!TIER_WORDS.test('Sanchidrian and Ouchterlony 2023 fan model, xP-frag'), 'and passes the published names');
  for (const file of [join('src', 'engine', 'sieved.ts'), join('src', 'workbench', 'sieved.tsx')]) {
    const text = readFileSync(join(process.cwd(), file), 'utf8');
    const hit = text.match(TIER_WORDS);
    assert.equal(hit, null, `${file} carries the tier word ${hit?.[0]}`);
  }
  for (const id of MODEL_IDS) {
    const r = runSieved({})[id];
    if (!r.ok) for (const lang of ['en', 'es'] as const) assert.ok(!TIER_WORDS.test(r.reason[lang] + lackText(r, lang)));
  }
});

test('adversarial: editing any input after the preset removes the measured point and the preset flag', () => {
  const state = presetState(report) as SievedState;
  assert.equal(state.preset, true);
  for (const key of SIEVED_KEYS) {
    const edited = editInput(state, key, state.text[key] + '1');
    assert.equal(edited.preset, false, `editing ${key} clears the preset`);
    assert.equal(edited.text[key], state.text[key] + '1');
  }
  // Writing the same text again is no edit: the measured size still belongs to the blast as fired.
  assert.equal(editInput(state, 'burden_m', state.text.burden_m).preset, true);
  assert.equal(editInput(emptyState(), 'burden_m', '3').preset, false);
  // A cleared state has no preset and no value; a case change gives an empty state.
  assert.deepEqual(emptyState().preset, false);
  assert.ok(SIEVED_KEYS.every((k) => emptyState().text[k] === ''));
});

test('adversarial: a benchmark without published_sieved leaves the preset and the in-fit flags unavailable', () => {
  const planted = structuredClone(benchmark) as BenchmarkArtifact;
  delete planted.published_sieved;
  assert.equal(presetState(planted.published_sieved), null);
  assert.equal(inFit(planted.published_sieved, 'par-14'), null);
  assert.equal(presetMeasuredM(planted.published_sieved), null);
  // A report whose El Aljibe 2018 site is missing has no in-fit flag either: never a guessed one.
  const noSite = structuredClone(report);
  for (const arm of noSite.arms) arm.sites = arm.sites.filter((s) => s.site !== 'ElAljibe2018');
  assert.equal(inFit(noSite, 'par-14'), null);
  assert.equal(presetMeasuredM(noSite), null);
  assert.ok(runSieved(EA18[0].meta)['par-14'].ok, 'the models still answer');
});

test('adversarial: the open sieved sub-tab is not forced back to the surface on a blast with no pattern', () => {
  for (const hasPattern of [false, true]) assert.equal(designViewShown('sieved', hasPattern), 'sieved');
  assert.notEqual(designViewShown('bench', false), 'bench');
});

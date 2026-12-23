/**
 * The two published models fitted on sieved full-scale blasts, ported from `blastfrag` 0.10.0 (BL-076, unit P2a).
 *
 * - The fan size-energy model of Sanchidrian and Ouchterlony 2023, Rock Mechanics and Rock Engineering 56:8869-8889,
 *   doi:10.1007/s00603-023-03496-9 (CC BY 4.0): `blastfrag/fanmodel.py`, the input reading of `FanEnergy2023` in
 *   `blastfrag/models.py`, three parameter sets (par-12, par-13, par-14) of its Table 3.
 * - xP-frag of Sanchidrian and Ouchterlony 2017, Rock Mechanics and Rock Engineering 50:781-806,
 *   doi:10.1007/s00603-016-1131-9 (CC BY 4.0): `blastfrag/xpfrag.py`, the input reading of `XpFrag2017`, the P-functions
 *   of its Table 8.
 *
 * The product's science lives in the engine (ADR-0057): this file transcribes it, adds no model and is held to it by the
 * ten fixtures of `published_sieved` in the benchmark artifact (`frontend/test/sieved.test.ts`, a relative 1e-9). The
 * browser computes the models because a reader's inputs are in no artifact; the artifact's fixtures are the test, never
 * the source of a number. Both models abstain, naming what they lack, and never impute: the engine's rule, kept here.
 *
 * Units, as in the engine: sizes in metres, energies in MJ/m3 (= MPa), stresses in MPa, Young's modulus in GPa and the
 * in-row delay in milliseconds at the interface, the P-wave velocity in m/s, angles in degrees. The fan model returns
 * its percentage passing on the integers 3 to 100, xP-frag its fraction passing on 0.05 to 1.
 */

import type { PublishedSieved } from '../lib/contract.types';
import { isPlausible, PLAUSIBLE_X50_M } from './live';

type Lang = 'en' | 'es';
/** A text in both languages (the shell's `Bi` also admits a plain string). */
export interface Bi {
  en: string;
  es: string;
}

/* ------------------------------------------------------------------------------------------- */
/* The inputs                                                                                    */
/* ------------------------------------------------------------------------------------------- */

/** `FAN_ENERGY_INPUTS` of `blastfrag/fanmodel.py`. */
export const FAN_ENERGY_INPUTS = [
  'burden_m',
  'spacing_m',
  'bench_height_m',
  'joint_spacing_m',
  'joint_orientation_index',
  'powder_factor_above_grade_kg_m3',
  'explosive_energy_MJ_kg',
  'p_wave_velocity_m_s',
  'in_row_delay_ms',
  'ucs_MPa',
  'youngs_modulus_GPa',
] as const;

/** `XP_FRAG_INPUTS` of `blastfrag/xpfrag.py`. */
export const XP_FRAG_INPUTS = [
  'burden_m',
  'spacing_m',
  'bench_height_m',
  'joint_spacing_m',
  'joint_orientation_index',
  'total_powder_factor_kg_m3',
  'explosive_energy_MJ_kg',
  'p_wave_velocity_m_s',
  'in_row_delay_ms',
  'ucs_MPa',
  'youngs_modulus_GPa',
  'hole_inclination_deg',
] as const;

/** The union of the two models' inputs, the fields of the sub-tab's rail. */
export const SIEVED_KEYS = [
  'burden_m',
  'spacing_m',
  'bench_height_m',
  'joint_spacing_m',
  'joint_orientation_index',
  'powder_factor_above_grade_kg_m3',
  'total_powder_factor_kg_m3',
  'explosive_energy_MJ_kg',
  'p_wave_velocity_m_s',
  'in_row_delay_ms',
  'ucs_MPa',
  'youngs_modulus_GPa',
  'hole_inclination_deg',
] as const;
export type SievedKey = (typeof SIEVED_KEYS)[number];

/** The optional alternatives of the engine's arms: the product of a powder factor and the explosive energy, given directly. */
const FAN_ENERGY_FACTOR_KEY = 'energy_factor_above_grade_MJ_m3';
const XP_ENERGY_FACTOR_KEY = 'total_energy_factor_MJ_m3';
/** Lilly's joint orientation index, as both arms check it. */
const JO_RANGE: readonly [number, number] = [10, 40];

/** What a reader sees for an input: its name in both languages (the product's terms) and its unit. */
const INPUTS: Record<SievedKey, { label: Bi; unit: string }> = {
  burden_m: { label: { en: 'Burden', es: 'Bordo' }, unit: 'm' },
  spacing_m: { label: { en: 'Spacing', es: 'Espaciamiento' }, unit: 'm' },
  bench_height_m: { label: { en: 'Bench height', es: 'Altura de banco' }, unit: 'm' },
  joint_spacing_m: { label: { en: 'Joint spacing', es: 'Espaciamiento de juntas' }, unit: 'm' },
  joint_orientation_index: { label: { en: 'Joint orientation index', es: 'Índice de orientación de juntas' }, unit: '' },
  powder_factor_above_grade_kg_m3: { label: { en: 'Powder factor above grade', es: 'Factor de carga sobre la cota' }, unit: 'kg/m³' },
  total_powder_factor_kg_m3: { label: { en: 'Total powder factor', es: 'Factor de carga total' }, unit: 'kg/m³' },
  explosive_energy_MJ_kg: { label: { en: 'Explosive energy', es: 'Energía del explosivo' }, unit: 'MJ/kg' },
  p_wave_velocity_m_s: { label: { en: 'P-wave velocity', es: 'Velocidad de onda P' }, unit: 'm/s' },
  in_row_delay_ms: { label: { en: 'In-row delay', es: 'Retardo entre barrenos' }, unit: 'ms' },
  ucs_MPa: { label: { en: 'Uniaxial compressive strength', es: 'Resistencia a la compresión uniaxial' }, unit: 'MPa' },
  youngs_modulus_GPa: { label: { en: 'Young’s modulus', es: 'Módulo de Young' }, unit: 'GPa' },
  hole_inclination_deg: { label: { en: 'Hole inclination', es: 'Inclinación del barreno' }, unit: '°' },
};

/** An input's name in both languages; a key this file does not know keeps its own name. */
export const inputLabel = (key: string): Bi => (INPUTS as Record<string, { label: Bi }>)[key]?.label ?? { en: key, es: key };
export const inputUnit = (key: SievedKey): string => INPUTS[key].unit;

/** A value as the model reads it: a finite number, or NaN for an absent, empty or non-numeric one (never a zero). */
function toNumber(raw: unknown): number {
  if (typeof raw === 'number') return raw;
  if (typeof raw === 'string' && raw.trim() !== '') return Number(raw.trim());
  return Number.NaN;
}

/* ------------------------------------------------------------------------------------------- */
/* The fan model (blastfrag/fanmodel.py)                                                         */
/* ------------------------------------------------------------------------------------------- */

/** `FAN_P_GRID`: the integers 3 to 100, the percentages the paper fits. */
export const FAN_P_GRID: readonly number[] = Array.from({ length: 98 }, (_, i) => i + 3);

/** A column of the paper's Table 3 (`FanParameters`); `a50` is the exponent at P = 50 (first variant) or aP* (the others). */
interface FanParameters {
  variant: string;
  xi: number;
  omega: number;
  x0: number;
  E0: number;
  lam: number;
  d1: number;
  d2: number;
  d3: number;
  beta: number;
  a100: number;
  a50: number;
  b: number;
  zeta?: number;
  mu?: number;
}

/** `FAN_PARAMETERS`: Table 3 of the paper as printed (186 sieved full-scale blasts); nothing is refitted. */
const FAN_PARAMETERS: Record<'par-12' | 'par-13' | 'par-14', FanParameters> = {
  'par-12': { variant: 'par-12', xi: 0.4194, omega: 0.4988, x0: 3434.0, E0: 9.38e-7, lam: 1.5207, d1: 0.759, d2: 0.0346, d3: 0.0354, beta: 0.5952, a100: 0.5784, a50: 0.6992, b: 3.0309 },
  'par-13': { variant: 'par-13', xi: 0.4182, omega: 0.5021, x0: 4281.0, E0: 6.54e-7, lam: 1.527, d1: 0.7575, d2: 0.0342, d3: 0.0353, beta: 0.5874, a100: 0.6067, a50: 0.8405, b: 1.6078, mu: 0.2775 },
  'par-14': { variant: 'par-14', xi: 0.4175, omega: 0.4982, x0: 1773.0, E0: 1.29e-6, lam: 1.5161, d1: 0.7561, d2: 0.0342, d3: 0.0352, beta: 0.5863, a100: 0.578, a50: 0.843, b: 1.0781, zeta: 0.023, mu: 0.2508 },
};

/** `cooperation_function`, Eq. 17: fC(Pi) = 1 / (d1 + (1 - d1 - d2 Pi) exp(-d3 Pi)). */
function cooperationFunction(pi: number, p: FanParameters): number {
  return 1 / (p.d1 + (1 - p.d1 - p.d2 * pi) * Math.exp(-p.d3 * pi));
}

/** `alpha`: the exponent function at a percentage passing P (Eq. 4, 24, or 25 and 26 by variant); par-14 reads the reduced energy E* (Eq. 19c). */
function alpha(P: number, p: FanParameters, eStar: number): number {
  const ratio = 100 / P;
  if (p.variant === 'par-12') return p.a100 + (p.a50 - p.a100) * (ratio - 1) ** (1 / p.b);
  let b = p.b;
  if (p.variant === 'par-14') b = p.b * (eStar / p.E0) ** (p.zeta as number);
  return p.a100 + (p.a50 - p.a100) * (ratio ** (p.mu as number) - 1) ** (1 / b);
}

interface FanState {
  Lc: number;
  JS: number;
  JO: number;
  eStar: number;
}

interface FanIn {
  H: number;
  S: number;
  B: number;
  SJ: number;
  JO: number;
  energyMJm3: number;
  cP: number;
  dtMs: number;
  sigmaCMPa: number;
  YGPa: number;
}

/** `fan_state`: the P-independent quantities of one blast: Lc, JS, Pi, fC, sigma and E* (Eq. 19c). */
function fanState(i: FanIn, p: FanParameters): FanState {
  const lc = Math.sqrt(i.H * i.S);
  const js = Math.min(i.SJ, i.B);
  const pi = (i.cP * (i.dtMs / 1000)) / i.S;
  const sigma = i.sigmaCMPa ** 2 / (2 * i.YGPa * 1000);
  const fc = cooperationFunction(pi, p);
  return { Lc: lc, JS: js, JO: i.JO, eStar: (i.energyMJm3 * fc * lc ** p.lam) / sigma ** p.beta };
}

/** `fan_size` (`_size`), Eq. 20: x_P = Lc JS^xi JO^omega x0* (E* over E0*)^(-alpha(P)), in metres. */
function fanSize(P: number, s: FanState, p: FanParameters): number {
  return s.Lc * s.JS ** p.xi * s.JO ** p.omega * p.x0 * (s.eStar / p.E0) ** -alpha(P, p, s.eStar);
}

/** `fan_curve`: x_P for P = 3 to 100. */
function fanCurve(i: FanIn, p: FanParameters): SievedCurve {
  const s = fanState(i, p);
  return { P: [...FAN_P_GRID], x_m: FAN_P_GRID.map((P) => fanSize(P, s, p)) };
}

/* ------------------------------------------------------------------------------------------- */
/* xP-frag (blastfrag/xpfrag.py)                                                                 */
/* ------------------------------------------------------------------------------------------- */

/** `XP_FRAG_P_GRID`: the fractions 0.05, 0.06, ..., 1.00 (96 points), the range the paper fits. */
export const XP_FRAG_P_GRID: readonly number[] = Array.from({ length: 96 }, (_, i) => Number(((i + 5) / 100).toFixed(2)));

/** `xp_frag_parameters`: the P-functions of Table 8 (Eqs. 45 to 53) at a fraction passing P. */
function xpFragParameters(P: number) {
  const k = 4.873 * P ** 1.28;
  const aS = 0.4539 + 0.1557 * P ** -1.123 * (1 - P) ** 0.1;
  const aO = 0.05431 + 0.1737 * P ** -1.012;
  const kappa = 0.161 + 0.373 * (1 / P - 1) ** 0.3648;
  const h = 1.207 * (P - 0.04744) ** (0.3152 * (1 - P) ** 1.25);
  const lam = 0.8201 + 2.773 * P - 22.33 * P ** 2 + 59.62 * P ** 3 - 65.06 * P ** 4 + 25.79 * P ** 5;
  const d1 = 0.7811 - 0.06989 * P;
  const product = 0.000836 + 0.003832 * P - 0.0137 * P ** 2 + 0.0217 * P ** 3 - 0.012 * P ** 4;
  const ratio = P ** -0.09161 * (1.01 - P) ** 0.2062 * Math.exp(0.3034 * P);
  return { k, aS, aO, kappa, h, lam, d1, d2: Math.sqrt(product * ratio), d3: Math.sqrt(product / ratio) };
}

interface XpIn {
  H: number;
  S: number;
  B: number;
  sj: number;
  JO: number;
  energyMJm3: number;
  cP: number;
  dtMs: number;
  sigmaCMPa: number;
  EGPa: number;
  thetaDeg: number;
}

/**
 * `xp_frag_size`, Eq. 42: x_P / Lc = k [min(sj/B, a_s) + a_o jo] k2^h (sigma_bar / (q e))^kappa Lc^(-lambda kappa) ft(Pi_t), with the delay
 * function ft of Eq. 43 and k2 = B / (Lc cos(theta)) of Eq. 44; `energyMJm3` is q e with the TOTAL powder factor. In metres.
 */
function xpFragSize(P: number, i: XpIn): number {
  const p = xpFragParameters(P);
  const lc = Math.sqrt(i.H * i.S);
  const k2 = i.B / (lc * Math.cos((i.thetaDeg * Math.PI) / 180));
  const sigmaBar = i.sigmaCMPa ** 2 / (2 * i.EGPa * 1000);
  const piT = (i.cP * (i.dtMs / 1000)) / i.S;
  const ft = delayFunction(piT, p);
  const joint = Math.min(i.sj / i.B, p.aS) + (p.aO * i.JO) / 40;
  return lc * p.k * joint * k2 ** p.h * (sigmaBar / i.energyMJm3) ** p.kappa * lc ** (-p.lam * p.kappa) * ft;
}

/** `delay_function`, Eq. 43: ft(Pi_t) = d1 + (1 - d1 - d2 Pi_t) exp(-d3 Pi_t), equal to 1 at Pi_t = 0. */
function delayFunction(piT: number, p: { d1: number; d2: number; d3: number }): number {
  return p.d1 + (1 - p.d1 - p.d2 * piT) * Math.exp(-p.d3 * piT);
}

/** `xp_frag_curve`: x_P for P = 0.05 to 1. */
function xpFragCurve(i: XpIn): SievedCurve {
  return { P: [...XP_FRAG_P_GRID], x_m: XP_FRAG_P_GRID.map((P) => xpFragSize(P, i)) };
}

/* ------------------------------------------------------------------------------------------- */
/* The entry: the four variants on one set of inputs                                             */
/* ------------------------------------------------------------------------------------------- */

export interface SievedCurve {
  /** A percentage for the fan model, a fraction for xP-frag. */
  P: number[];
  /** The size at each P, in metres, increasing. */
  x_m: number[];
}

export const MODEL_IDS = ['par-12', 'par-13', 'par-14', 'xp-frag'] as const;
export type ModelId = (typeof MODEL_IDS)[number];

/** A model's name for a reader: its published name and variant. */
export const MODEL_LABEL: Record<ModelId, Bi> = {
  'par-12': { en: 'Fan model par-12', es: 'Modelo de abanico par-12' },
  'par-13': { en: 'Fan model par-13', es: 'Modelo de abanico par-13' },
  'par-14': { en: 'Fan model par-14', es: 'Modelo de abanico par-14' },
  'xp-frag': { en: 'xP-frag', es: 'xP-frag' },
};

/** The engine's arm and variant of a model, as `published_sieved.arms` names them. */
const ARM_OF: Record<ModelId, { arm: string; variant: string | null }> = {
  'par-12': { arm: 'fan-energy-2023', variant: 'par-12' },
  'par-13': { arm: 'fan-energy-2023', variant: 'par-13' },
  'par-14': { arm: 'fan-energy-2023', variant: 'par-14' },
  'xp-frag': { arm: 'xp-frag-2017', variant: null },
};

export type ModelResult =
  | { ok: true; id: ModelId; x50_m: number; curve: SievedCurve }
  | {
      ok: false;
      id: ModelId;
      /** What the model lacks: missing, not finite, not positive, or out of range. Never imputed. */
      missing: string[];
      /** `missing`: inputs not given or not valid; `range`: an input outside its range; `curve`: the curve is not strictly increasing; `size`: the mean size is not plausible. */
      kind: 'missing' | 'range' | 'curve' | 'size';
      reason: { en: string; es: string };
    };

const listOf = (keys: string[], lang: Lang) => keys.map((k) => inputLabel(k)[lang]).join(', ');
const g = (n: number) => String(Number(n.toPrecision(12)));

const increasing = (sizes: number[]) => sizes.every(Number.isFinite) && sizes.every((x, i) => i === 0 || x > sizes[i - 1]);

function abstain(id: ModelId, kind: 'missing' | 'range' | 'curve' | 'size', missing: string[], reason: { en: string; es: string }): ModelResult {
  return { ok: false, id, missing, kind, reason };
}

/** The fan model on the inputs, `FanEnergy2023._inputs` and `_compute`; `blastEGPa` is `Blast.E_GPa`, the fallback of a modulus key that is absent. */
function runFan(id: 'par-12' | 'par-13' | 'par-14', inputs: Record<string, unknown>, blastEGPa: number | null): ModelResult {
  const positive = (raw: unknown) => {
    const v = toNumber(raw);
    return Number.isFinite(v) && v > 0 ? v : null;
  };
  const values: Record<string, number> = {};
  const bad: string[] = [];
  let energy = positive(inputs[FAN_ENERGY_FACTOR_KEY]);
  const energyKeys = ['powder_factor_above_grade_kg_m3', 'explosive_energy_MJ_kg'];
  for (const key of FAN_ENERGY_INPUTS) {
    if (energyKeys.includes(key) && energy !== null) continue;
    let raw = inputs[key];
    if (key === 'youngs_modulus_GPa' && !(key in inputs)) raw = blastEGPa;
    const v = positive(raw);
    if (v === null) bad.push(key);
    else values[key] = v;
  }
  if (energy === null && !energyKeys.some((k) => bad.includes(k))) energy = values.powder_factor_above_grade_kg_m3 * values.explosive_energy_MJ_kg;
  if (bad.length) {
    return abstain(id, 'missing', bad, {
      en: `the fan model needs inputs that are missing, not finite or not positive: ${listOf(bad, 'en')}; it never imputes them`,
      es: `el modelo de abanico necesita datos que faltan, no son finitos o no son positivos: ${listOf(bad, 'es')}; nunca los imputa`,
    });
  }
  const jo = values.joint_orientation_index;
  if (!(JO_RANGE[0] <= jo && jo <= JO_RANGE[1])) return rangeAbstention(id, jo);
  const p = FAN_PARAMETERS[id];
  const call: FanIn = {
    H: values.bench_height_m,
    S: values.spacing_m,
    B: values.burden_m,
    SJ: values.joint_spacing_m,
    JO: jo,
    energyMJm3: energy as number,
    cP: values.p_wave_velocity_m_s,
    dtMs: values.in_row_delay_ms,
    sigmaCMPa: values.ucs_MPa,
    YGPa: values.youngs_modulus_GPa,
  };
  const curve = fanCurve(call, p);
  if (!increasing(curve.x_m)) return curveAbstention(id, 'fan');
  return guarded(id, curve.x_m[curve.P.indexOf(50)], curve);
}

/** xP-frag on the inputs, `XpFrag2017._inputs` and `_compute`: a zero delay and a vertical hole are valid, a hole at 90 degrees or more is not. */
function runXpFrag(inputs: Record<string, unknown>, blastEGPa: number | null): ModelResult {
  const number = (raw: unknown, allowZero: boolean) => {
    const v = toNumber(raw);
    return !Number.isFinite(v) || v < 0 || (v === 0 && !allowZero) ? null : v;
  };
  const values: Record<string, number> = {};
  const bad: string[] = [];
  let energy = number(inputs[XP_ENERGY_FACTOR_KEY], false);
  const energyKeys = ['total_powder_factor_kg_m3', 'explosive_energy_MJ_kg'];
  for (const key of XP_FRAG_INPUTS) {
    if (energyKeys.includes(key) && energy !== null) continue;
    let raw = inputs[key];
    if (key === 'youngs_modulus_GPa' && !(key in inputs)) raw = blastEGPa;
    const v = number(raw, key === 'in_row_delay_ms' || key === 'hole_inclination_deg');
    if (v === null || (key === 'hole_inclination_deg' && v >= 90)) bad.push(key);
    else values[key] = v;
  }
  if (energy === null && !energyKeys.some((k) => bad.includes(k))) energy = values.total_powder_factor_kg_m3 * values.explosive_energy_MJ_kg;
  if (bad.length) {
    return abstain('xp-frag', 'missing', bad, {
      en: `xP-frag needs inputs that are missing, not finite, negative, or zero where zero is not valid (the inclination must be below 90 degrees): ${listOf(bad, 'en')}; it never imputes them`,
      es: `xP-frag necesita datos que faltan, no son finitos, son negativos o son cero donde cero no es válido (la inclinación debe ser menor que 90 grados): ${listOf(bad, 'es')}; nunca los imputa`,
    });
  }
  const jo = values.joint_orientation_index;
  if (!(JO_RANGE[0] <= jo && jo <= JO_RANGE[1])) return rangeAbstention('xp-frag', jo);
  const curve = xpFragCurve({
    H: values.bench_height_m,
    S: values.spacing_m,
    B: values.burden_m,
    sj: values.joint_spacing_m,
    JO: jo,
    energyMJm3: energy as number,
    cP: values.p_wave_velocity_m_s,
    dtMs: values.in_row_delay_ms,
    sigmaCMPa: values.ucs_MPa,
    EGPa: values.youngs_modulus_GPa,
    thetaDeg: values.hole_inclination_deg,
  });
  if (!increasing(curve.x_m)) return curveAbstention('xp-frag', 'xP-frag');
  return guarded('xp-frag', curve.x_m[curve.P.indexOf(0.5)], curve);
}

/**
 * `Arm._guarded` of `blastfrag/models.py`: a mean size outside `PLAUSIBLE_X50_M` is the model leaving its domain, not a
 * prediction, for these two arms as for every other. The text is the engine's and its Spanish the product's
 * (`outside-plausible-range`, data-pipeline/pipeline/reasons.py).
 */
function guarded(id: ModelId, x50: number, curve: SievedCurve): ModelResult {
  if (isPlausible(x50)) return { ok: true, id, x50_m: x50, curve };
  const [low, high] = PLAUSIBLE_X50_M;
  const value = String(Number(x50.toPrecision(4)));
  const es = (s: string | number) => String(s).replace('.', ',');
  return abstain(id, 'size', [], {
    en: `the model returned ${value} m, which is outside the plausible fragment range ${low} to ${high} m. This is the model leaving its domain, not a prediction.`,
    es: `el modelo devolvió ${es(value)} m, que queda fuera del rango plausible de tamaños de fragmento, de ${es(low)} a ${es(high)} m. Es el modelo saliendo de su dominio, no una predicción.`,
  });
}

const rangeAbstention = (id: ModelId, jo: number): ModelResult =>
  abstain(id, 'range', ['joint_orientation_index'], {
    en: `the joint orientation index ${g(jo)} is outside Lilly's index range ${JO_RANGE[0]} to ${JO_RANGE[1]}`,
    es: `el índice de orientación de juntas ${g(jo)} está fuera del rango ${JO_RANGE[0]} a ${JO_RANGE[1]} del índice de Lilly`,
  });

const curveAbstention = (id: ModelId, name: string): ModelResult =>
  abstain(id, 'curve', [], {
    en: `the ${name} curve is not finite and strictly increasing in P for these inputs`,
    es: `la curva de ${name} no es finita ni estrictamente creciente en P para estos datos`,
  });

/**
 * The four variants on one set of inputs, keyed by the engine's meta keys (the 13 of `SIEVED_KEYS`, plus the optional
 * `energy_factor_above_grade_MJ_m3` and `total_energy_factor_MJ_m3`). A value is a number, or a string that reads as one;
 * anything else counts as not given. `blastEGPa` replaces an absent modulus key, as the engine reads `Blast.E_GPa`.
 */
export function runSieved(inputs: Record<string, unknown>, blastEGPa: number | null = null): Record<ModelId, ModelResult> {
  const E = blastEGPa !== null && Number.isFinite(blastEGPa) && blastEGPa > 0 ? blastEGPa : null;
  return {
    'par-12': runFan('par-12', inputs, E),
    'par-13': runFan('par-13', inputs, E),
    'par-14': runFan('par-14', inputs, E),
    'xp-frag': runXpFrag(inputs, E),
  };
}

/* ------------------------------------------------------------------------------------------- */
/* The sub-tab's state and what its views read                                                   */
/* ------------------------------------------------------------------------------------------- */

/** The reader's inputs as typed (so a half-typed number is not rewritten under the cursor), and whether they are the El Aljibe 2018 B1 preset, untouched. */
export interface SievedState {
  text: Record<SievedKey, string>;
  preset: boolean;
}

export const emptyState = (): SievedState => ({ text: Object.fromEntries(SIEVED_KEYS.map((k) => [k, ''])) as Record<SievedKey, string>, preset: false });

/** The inputs as numbers, null where the field is empty or not a number (a decimal comma is read as a point). */
export function parseInputs(state: SievedState): Record<SievedKey, number | null> {
  return Object.fromEntries(
    SIEVED_KEYS.map((k) => {
      const raw = state.text[k].trim().replace(',', '.');
      const v = raw === '' ? Number.NaN : Number(raw);
      return [k, Number.isFinite(v) ? v : null];
    }),
  ) as Record<SievedKey, number | null>;
}

/** An edit of one field. Any change after the preset ends it: the measured size belongs to the blast as fired. */
export function editInput(state: SievedState, key: SievedKey, text: string): SievedState {
  if (state.text[key] === text) return state;
  return { text: { ...state.text, [key]: text }, preset: false };
}

/**
 * The inputs of the selected blast, starting from empty: burden, spacing and bench height of its absolute pattern and its
 * Young's modulus, each only where it carries them. Nothing else is kept, so another mine's rock, delay or energy never stand
 * beside its pattern.
 */
export function fromBlast(blast: {
  pattern?: { burden_m: number; spacing_m: number; bench_height_m: number } | null;
  features?: { E_GPa?: number } | null;
}): SievedState {
  const { text } = emptyState();
  const put = (key: SievedKey, v: number | undefined | null) => {
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) text[key] = String(v);
  };
  put('burden_m', blast.pattern?.burden_m);
  put('spacing_m', blast.pattern?.spacing_m);
  put('bench_height_m', blast.pattern?.bench_height_m);
  put('youngs_modulus_GPa', blast.features?.E_GPa);
  return { text, preset: false };
}

/** The blast the preset loads, as the engine's fixtures name it. */
const PRESET_BLAST = 'EA18-B1';
const PRESET_SITE = 'ElAljibe2018';

/** El Aljibe 2018 B1: every input of the union, from the `meta` of the fixtures of that blast (the fan model's and xP-frag's), or null without a report. */
export function presetState(report: PublishedSieved | null | undefined): SievedState | null {
  const rows = report?.fixtures.filter((f) => f.name.endsWith(`-${PRESET_BLAST}`)) ?? [];
  if (!rows.length) return null;
  const text = emptyState().text;
  for (const key of SIEVED_KEYS) {
    const row = rows.find((f) => typeof f.meta[key] === 'number');
    if (row) text[key] = String(row.meta[key]);
  }
  return SIEVED_KEYS.every((k) => text[k] !== '') ? { text, preset: true } : null;
}

/** The sieved x50 of the preset blast in metres, from the report's site blocks; null where the report or the blast is absent. */
export function presetMeasuredM(report: PublishedSieved | null | undefined): number | null {
  for (const arm of report?.arms ?? []) {
    const blast = arm.sites.find((s) => s.site === PRESET_SITE)?.blasts.find((b) => b.blast_id === PRESET_BLAST);
    if (blast) return blast.x50_measured_m;
  }
  return null;
}

/** What the sub-tab shows: the reader's inputs, or, while the reader has not touched them (`null`), the preset read from the report; empty without one. */
export function shownState(edited: SievedState | null, report: PublishedSieved | null | undefined): SievedState {
  return edited ?? presetState(report) ?? emptyState();
}

/** The size in metres at a percentage passing, read from a model's own grid (fraction for xP-frag); null off the grid. */
export function sizeAtM(result: Extract<ModelResult, { ok: true }>, percent: number): number | null {
  const want = result.id === 'xp-frag' ? Number((percent / 100).toFixed(2)) : percent;
  const i = result.curve.P.indexOf(want);
  return i < 0 ? null : result.curve.x_m[i];
}

/** Whether the model was fitted on El Aljibe 2018, the preset's site; null where the report has no flag for it. */
export function inFit(report: PublishedSieved | null | undefined, id: ModelId): boolean | null {
  const want = ARM_OF[id];
  const arm = report?.arms.find((a) => a.arm === want.arm && a.variant === want.variant);
  return arm?.sites.find((s) => s.site === PRESET_SITE)?.in_fit ?? null;
}

/** What a model lacks, in the reader's language: the names of its missing inputs, or the range or curve reason. */
export function lackText(result: Extract<ModelResult, { ok: false }>, lang: Lang): string {
  return result.kind === 'missing' ? listOf(result.missing, lang) : result.reason[lang];
}

/** The Design group's open sub-tab: the bench needs an absolute pattern, the other two are offered for every blast. */
export function designViewShown<V extends string>(view: V, hasPattern: boolean): V | 'surface' {
  return view === 'bench' && !hasPattern ? 'surface' : view;
}

export interface DrawnCurves {
  /** The sizes the curves share: the union of their own, increasing, in metres. */
  sizesM: number[];
  curves: { id: ModelId; label: Bi; values: (number | null)[]; dashed?: boolean }[];
  /** How many curves were drawn: one per model that answered. */
  lines: number;
}

/**
 * The answering models as lines on one size grid, in fraction passing: each curve at its own sizes exactly and, between its
 * first and last size, linear in the logarithm of the size at the sizes of the others; null outside, never extended.
 */
export function curveSpecs(results: Record<ModelId, ModelResult>): DrawnCurves {
  const answered = MODEL_IDS.map((id) => results[id]).filter((r): r is Extract<ModelResult, { ok: true }> => r.ok);
  const sizes = [...new Set(answered.flatMap((r) => r.curve.x_m))].sort((a, b) => a - b);
  const curves = answered.map((r) => {
    const frac = r.curve.P.map((P) => (r.id === 'xp-frag' ? P : P / 100));
    const x = r.curve.x_m;
    const values = sizes.map((s) => {
      if (s < x[0] || s > x[x.length - 1]) return null;
      let lo = 0;
      let hi = x.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (x[mid] <= s) lo = mid;
        else hi = mid;
      }
      if (x[lo] === s) return frac[lo];
      if (x[hi] === s) return frac[hi];
      return frac[lo] + ((frac[hi] - frac[lo]) * Math.log(s / x[lo])) / Math.log(x[hi] / x[lo]);
    });
    return { id: r.id, label: MODEL_LABEL[r.id], values, ...(r.id === 'xp-frag' ? { dashed: true } : {}) };
  });
  return { sizesM: sizes, curves, lines: curves.length };
}

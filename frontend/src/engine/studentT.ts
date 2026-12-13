/**
 * The Student-t distribution function, its quantile and the censored interval of the shrunk anchors, in the browser.
 *
 * A line-for-line port of the engine's numpy functions (`blastfrag.distributions`, engine 0.8.0), not an approximation
 * drawn from another library: the regularized incomplete beta function by the continued fraction of Numerical Recipes
 * (`betacf`, modified Lentz), the distribution function `student_t_cdf`, the quantile `student_t_ppf` (Acklam's start,
 * the Cornish-Fisher pull, then a safeguarded Newton search inside a bisection bracket of 1e8) and the interval of
 * `CensoredStudentT`: `min(loc + scale * T, upper)` with `T` a standard Student-t of `df` degrees of freedom.
 *
 * The one function the engine takes from the standard library, `math.lgamma`, is a Lanczos form here for small
 * arguments and the Stirling series from 15 on; both are held to the engine's values to a relative 1e-14 in
 * `frontend/test/studentT.test.ts`, which also holds the distribution function, the quantile and the interval to
 * engine values committed as `frontend/test/fixtures/student-t-engine.json`.
 */

const BETACF_ITERATIONS = 400;
const BETACF_EPSILON = 1e-16;
const TINY = 1e-300;
const T_BRACKET = 1e8;
const T_BISECTION_STEPS = 200;

// Godfrey's Lanczos coefficients, g = 607 / 128, fifteen terms (Numerical Recipes 3rd edition, `gammln`).
const LANCZOS = [
  0.99999999999999709182, 57.156235665862923517, -59.597960355475491248, 14.136097974741747174, -0.49191381609762019978,
  0.33994649984811888699e-4, 0.46523628927048575665e-4, -0.98374475304879564677e-4, 0.15808870322491248884e-3,
  -0.21026444172410488319e-3, 0.2174396181152126432e-3, -0.16431810653676389022e-3, 0.84418223983852743293e-4,
  -0.2619083840158140867e-4, 0.36899182659531622704e-5,
];
const LANCZOS_G = 607 / 128;
const HALF_LN_2PI = 0.5 * Math.log(2 * Math.PI);

/** The logarithm of the gamma function for x of at least one half (the arguments the Student-t needs). */
export function lgamma(x: number): number {
  if (!(x >= 0.5)) throw new RangeError(`lgamma is used for x of at least 0.5, got ${x}`);
  if (x >= 15) {
    const inv = 1 / x;
    const inv2 = inv * inv;
    // Stirling series; the first neglected term is 691 / (360360 x^11), below 1e-16 at x = 15
    const series = inv * (1 / 12 - inv2 * (1 / 360 - inv2 * (1 / 1260 - inv2 * (1 / 1680 - inv2 / 1188))));
    return (x - 0.5) * Math.log(x) - x + HALF_LN_2PI + series;
  }
  const y = x - 1;
  let a = LANCZOS[0];
  for (let i = 1; i < LANCZOS.length; i += 1) a += LANCZOS[i] / (y + i);
  const t = y + LANCZOS_G + 0.5;
  return HALF_LN_2PI + (y + 0.5) * Math.log(t) - t + Math.log(a);
}

const guard = (value: number) => (Math.abs(value) < TINY ? TINY : value);

/** The continued fraction of the incomplete beta function (modified Lentz) at x in (0, 1). */
function betacf(a: number, b: number, x: number): number {
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = guard(1 - (qab * x) / qap);
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= BETACF_ITERATIONS; m += 1) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = guard(1 + aa * d);
    c = guard(1 + aa / c);
    d = 1 / d;
    h = h * d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = guard(1 + aa * d);
    c = guard(1 + aa / c);
    d = 1 / d;
    const delta = d * c;
    h = h * delta;
    if (Math.abs(delta - 1) < BETACF_EPSILON) break;
  }
  return h;
}

/** The regularized incomplete beta function I_x(a, b); `oneMinusX` is passed so that it keeps its precision near one. */
function betainc(a: number, b: number, x: number, oneMinusX: number): number {
  if (!(x > 0)) return 0;
  if (!(oneMinusX > 0)) return 1;
  const logFront = lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(oneMinusX);
  const front = Math.exp(logFront);
  return x < (a + 1) / (a + b + 2) ? (front * betacf(a, b, x)) / a : 1 - (front * betacf(b, a, oneMinusX)) / b;
}

/** The Student-t distribution function with `df` degrees of freedom (a real number, at least one) at `t`. */
export function studentTCdf(t: number, df: number): number {
  if (t === Infinity) return 1;
  if (t === -Infinity) return 0;
  const t2 = t * t;
  const tail = 0.5 * betainc(0.5 * df, 0.5, df / (df + t2), t2 / (df + t2)); // P(T > |t|)
  return t > 0 ? 1 - tail : tail;
}

/** The standard normal quantile for p in (0, 1/2], to about 1e-9 (Acklam's rational approximation). */
function normalPpfLower(p: number): number {
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  if (p < 0.02425) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const q = p - 0.5;
  const r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

function studentTPdf(x: number, df: number): number {
  const logNorm = lgamma(0.5 * (df + 1)) - lgamma(0.5 * df) - 0.5 * Math.log(df * Math.PI);
  return Math.exp(logNorm - 0.5 * (df + 1) * Math.log1p((x * x) / df));
}

/**
 * The Student-t quantile for p strictly inside (0, 1): the engine's safeguarded search, a bisection on the distribution
 * function whose steps are replaced by Newton steps while those stay inside the bracket. The upper half is the mirror
 * image of the lower.
 */
export function studentTPpf(p: number, df: number): number {
  if (!(p > 0 && p < 1)) throw new RangeError('a quantile needs a probability strictly inside (0, 1)');
  const lower = Math.min(p, 1 - p);
  let x = normalPpfLower(lower);
  x *= 1 + (1 + x * x) / (4 * df); // the first Cornish-Fisher correction, the pull toward the tail
  let lo = -T_BRACKET;
  let hi = 0;
  x = Math.min(Math.max(x, lo), hi);
  for (let i = 0; i < T_BISECTION_STEPS; i += 1) {
    const f = studentTCdf(x, df) - lower;
    const done = Math.abs(f) < 1e-17;
    if (f < 0) lo = x;
    else hi = x;
    const newton = x - f / Math.max(studentTPdf(x, df), TINY);
    const next = newton >= lo && newton <= hi ? newton : 0.5 * (lo + hi);
    const step = Math.abs(next - x);
    if (!done) x = next;
    if (done || step <= 1e-12 * (1 + Math.abs(x))) break;
  }
  if (lower === 0.5) x = 0;
  return p > 0.5 ? -x : x;
}

/**
 * The central `level` interval of `Y = min(loc + scale T, upper)` (`CensoredStudentT.interval`): the two quantiles
 * `min(loc + scale * ppf(q), upper)`, so the upper end is at most `upper`, where the mass beyond the cap is an atom.
 */
export function censoredStudentTInterval(loc: number, scale: number, df: number, upper: number, level = 0.9): [number, number] {
  if (!(scale > 0) || !(df >= 1) || ![loc, scale, df, upper].every(Number.isFinite)) {
    throw new RangeError('a censored Student-t needs a finite location and upper bound, a positive scale and at least one degree of freedom');
  }
  const tail = 0.5 * (1 - level);
  return [Math.min(loc + scale * studentTPpf(tail, df), upper), Math.min(loc + scale * studentTPpf(1 - tail, df), upper)];
}

/** The probability mass of the atom at the cap: `1 - F((upper - loc) / scale)`. */
export function censoredStudentTAtom(loc: number, scale: number, df: number, upper: number): number {
  return 1 - studentTCdf((upper - loc) / scale, df);
}

/** The parameters of the censored predictive of a shrunk anchor (engine 0.8.0, the `predictive` object of its document). */
export interface PredictiveParameters {
  tau2: number;
  sig2: number;
  n_sites: number;
  n_rows: number;
  imputed_var: number;
}

/**
 * The scale and the real-valued Welch-Satterthwaite degrees of freedom of the predictive of ln x50 at zero revealed blasts:
 * `site_part = tau2 + imputed_var (only for a blast without a published hole diameter) + tau2 / n_sites`,
 * `scale^2 = site_part + sig2`, `df = scale^4 / (site_part^2 / (n_sites - 1) + sig2^2 / (n_rows - n_sites))`, floored at one.
 * Returns null where a denominator would be zero or a parameter is not a positive finite number (the engine never exports one).
 */
export function predictiveScaleAndDf(p: PredictiveParameters, diameterImputed: boolean): { scale: number; df: number } | null {
  const { tau2, sig2, n_sites: nSites, n_rows: nRows } = p;
  if (![tau2, sig2, nSites, nRows, p.imputed_var].every(Number.isFinite) || !(tau2 > 0) || !(sig2 > 0) || !(p.imputed_var >= 0)) return null;
  if (!(nSites > 1) || !(nRows > nSites)) return null;
  const sitePart = tau2 + (diameterImputed ? p.imputed_var : 0) + tau2 / nSites;
  const scale2 = sitePart + sig2;
  const df = scale2 ** 2 / (sitePart ** 2 / (nSites - 1) + sig2 ** 2 / (nRows - nSites));
  return { scale: Math.sqrt(scale2), df: Math.max(df, 1) };
}

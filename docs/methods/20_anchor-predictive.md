# The censored predictive of the shrunk anchor

The three shrunk-anchor arms (`shrunk-anchor`, `shrunk-anchor-transfer`, `shrunk-anchor-imputed`, in the engine's
`blastfrag/anchored.py`, from 0.8.0) return a predictive distribution of $`\ln x_{50}`$ beside their point, at zero and
at $`k`$ revealed blasts: a Student-t distribution with real degrees of freedom, centred on the point and censored at the
in-situ block size. It is the sixth method of this product. No point prediction of any arm changes: the point is the
median of the distribution at every blast, and the product tests that against the 0.7.0 points to a relative $`10^{-10}`$.

---

## 1. The method

The anchor's fit already holds the variance components of its own inner leave-one-site-out
([the shrunk anchor](17_shrunk-anchor.md), section 3): $`\tau^2`$, the variance between the sites' mean inner
held-out log errors (how far a new site's level can sit from the prediction), and $`\sigma^2`$, the variance of a blast's
error around its site's mean error. With $`S`$ the number of training sites and $`N`$ the number of training rows (the
denominator of $`\sigma^2`$ is $`N-S`$):

```math
Y \;=\; \min\!\big(c + s\,T_\nu,\; \ln X_B\big),
\qquad
s^2 \;=\; v_k + \frac{\tau^2}{S} + \sigma^2,
\qquad
\nu \;=\; \frac{s^4}{\dfrac{(v_k+\tau^2/S)^2}{S-1} + \dfrac{\sigma^4}{N-S}} ,
```

with $`T_\nu`$ a standard Student-t of $`\nu`$ degrees of freedom (a real number, never rounded) and

```math
v_0=\tau_{\text{site}}^2,\qquad
v_k=\Big(\frac{k}{\sigma^2}+\frac{1}{\tau_{\text{site}}^2}\Big)^{-1}\ (k\ge 1),\qquad
\tau_{\text{site}}^2=\tau^2+\mathbb 1[\text{diameter imputed}]\,\upsilon^2 ,
```

where $`\upsilon^2`$ is the imputation variance, only for a blast whose campaign publishes no hole diameter. The centre
is $`c=\ln(\text{point})`$ at $`k=0`$; after $`k`$ revealed blasts it is shifted by the arm's calibration
([the shrunk anchor](17_shrunk-anchor.md), section 4). The median is $`\min(c,\ln X_B)`$, the log of the arm's point, so the
point and the interval never disagree: an invariant the product tests at every blast it serves.

**What the fit gives on this corpus.** The imputed arm fitted on all 97 blasts has $`\tau^2=0.1614`$, $`\sigma^2=0.0450`$,
$`S=9`$ campaigns with a published diameter and $`N=91`$ rows, and an imputation variance $`\upsilon^2=0.0492`$. A blast
with a published diameter then has a scale of 0.474 and about 12.4 degrees of freedom; a blast without one, a scale of
0.523 and about 11.4. The notebook of Step 13 recomputes both by hand and checks them against the engine.

**Why each term.**

- $`\tau^2`$ and $`\sigma^2`$ are the only measured spreads of the arm: a new mine's level error and a blast's error around
  its mine's level. Both come from held-out predictions of campaigns the fit left out, so the spread is an
  out-of-campaign spread.
- $`v_k`$ is the posterior variance of the campaign's level after $`k`$ blasts, the same normal-normal argument as the
  calibration shift; at $`k=0`$ it is the prior $`\tau_{\text{site}}^2`$.
- $`\tau^2/S`$ is the uncertainty of the arm's own level, estimated from $`S`$ campaigns.
- $`\upsilon^2`$ is the variance of the one number the diameter adds, $`\tfrac12\ln D`$, over the $`m`$ training campaigns that
  publish a diameter, $`\upsilon^2=\operatorname{var}(h,\text{ddof}=1)(1+1/m)`$: the predictive variance of one more
  campaign. It is zero below two campaigns and for the arms that never impute.
- The Welch-Satterthwaite $`\nu`$ gives the sum of two variance estimates, one on $`S-1`$ and one on $`N-S`$ degrees of
  freedom, the degrees of freedom of the sum. It depends on $`k`$ and on whether the diameter is imputed.
- The censoring is the physical cap. The probability above $`\ln X_B`$ is an atom at $`\ln X_B`$ of mass
  $`1-F_\nu\big((\ln X_B-c)/s\big)`$, one half where the point itself is capped. The quantile function returns $`\ln X_B`$
  above the atom's lower edge, so the upper end of the 90 percent interval is at most $`X_B`$.

**Running it in the browser.** The product serves the interval live. `frontend/src/engine/studentT.ts` ports the engine's
Student-t distribution function (the regularized incomplete beta by the continued fraction of Numerical Recipes, with a
log-gamma by the Lanczos series below 15 and Stirling's above) and its quantile (Acklam's start, a Cornish-Fisher pull and
a bracketed bisection whose steps are Newton steps where they stay inside the bracket). It is tested against tables the
engine generated (`frontend/test/fixtures/student-t-engine.json`), and the interval of every blast of every held-out
campaign against the engine's `predict_portable_interval` to a relative $`10^{-9}`$ in log.

## 2. The criterion, and when it was written

`criteria.PREDICTIVE_KILL` (id `anchor-predictive`) was written by the engine on 2026-12-13, after the exploration that
found the rule and before its implementation, and says so in its text. Its text, verbatim:

> The censored predictive of the shrunk anchor was found on 2026-12-13 by an exploration of predictive forms for the
> imputed shrunk anchor on this corpus, and this criterion was written after that exploration. Under
> leave-one-site-out over all blasts, the predictive of the imputed shrunk anchor is supported if (1) its mean
> continuous ranked probability score of ln x50 is below, by at least 0.03, that of the comparator, the arm with the
> lowest such score among the arms that answer every blast with a predictive distribution, are fitted on the training
> rows only and are not methods of this package, and the site-resampled 90 percent interval of the difference lies
> below zero both in the plain run and in the twin-excluded run; (2) the pooled coverage of its 90 percent intervals is
> at least 0.85 at zero revealed blasts and at three revealed blasts; and (3) on the blasts with resolvable geometry, at
> three revealed blasts, its mean score is below that of the pooled rock factor under the same draws by at least 0.03.
> It is partial if (1) holds and one of (2) and (3) fails, and refuted otherwise. The interval score against quantile
> boosting is reported beside it and does not decide it.

The comparator is chosen by the rule and never named in the product: the benchmark computes the mean CRPS of every arm
that qualifies and takes the lowest (`extensions.anchor_predictive.candidates` lists every arm with its score or the
reason it did not qualify). In the committed run it is `gaussian-process`. The pages and the notebook read the
comparator and the outcome from the artifact, never from a constant.

## 3. Results

The committed benchmark (100 draws, 2,000 site resamples, seed 0), the imputed arm against `gaussian-process`, mean CRPS
of $`\ln x_{50}`$ (lower is better), the difference with its site-resampled 90 percent interval:

| Run | Blasts | Imputed anchor | `gaussian-process` | Difference, 90% interval |
|---|---|---|---|---|
| Leave-one-site-out | 97 | 0.2466 | 0.3544 | -0.1079 (-0.2323 to +0.0007) |
| Twin-excluded | 97 | 0.2515 | 0.3684 | -0.1168 (-0.2438 to -0.0042) |

Coverage and width of its 90 percent intervals by number of revealed blasts (the draws are the pooled rock factor's;
"all" is every blast with a measured size, "geometry" the 91 with resolvable geometry):

| Revealed blasts | Coverage, all | Mean log width, all | CRPS, all | CRPS, geometry |
|---|---|---|---|---|
| 0 | 0.887 | 1.61 | 0.2466 | 0.2559 |
| 1 | 0.943 | 1.07 | 0.1559 | 0.1586 |
| 2 | 0.935 | 0.98 | 0.1421 | 0.1426 |
| 3 | 0.925 | 0.95 | 0.1354 | 0.1355 |
| 5 | 0.936 | 0.92 | 0.1271 | 0.1272 |

The interval score against `quantile-boosting`, an interval-only arm, is reported and does not decide: 2.096 against
3.540, a difference of -1.443 (-3.513 to +0.083).

**The outcome of the committed run is refuted.** Coverage 0.887 at zero and 0.925 at three revealed blasts clears the floor
of 0.85; at three revealed blasts the score on the geometry blasts is 0.1355 against 0.1932 for the pooled rock factor, a
gain of 0.058 against the 0.03 needed. The first clause is the one that fails: the point difference of -0.108 is beyond
the 0.03 needed and the twin-excluded interval lies below zero, but the plain-run interval's upper end is +0.0007, not
below zero. The text says refuted otherwise, and the criterion was not edited. The degrees of freedom decide this clause: the
Welch-Satterthwaite form was chosen after the criterion was written, for its calibration once blasts are revealed, and
with $`\nu=S-1`$ the same interval is -0.2310 to -0.0003, which would read supported (point difference -0.1077). The
upper end sits on the boundary and the point estimate does not move; with ten campaigns the difference to the best learned distribution is large and its
interval touches zero. The gain is the mean over all campaigns of per-campaign differences, and it sits at Miami (-0.905
in CRPS against the comparator), Reocin-UG (-0.370) and Akdaglar (-0.164), while at Mrica the arm is behind (+0.150).

## 4. What it cannot be checked on

A sealed confirmation was declared by the engine before it was looked at: Granite-NE (five blasts, outside the corpus, a
250 mm hole diameter published, a Young modulus below the corpus range). It failed as declared: the anchor's mean CRPS
is 0.128 against 0.094 for the Gaussian process, five of five inside the interval for both. It is one campaign outside
the corpus range, reported, and it does not decide the criterion.

## 5. Running it elsewhere

The product's models file for each of the three arms carries a `predictive` object, `{"tau2", "sig2", "n_sites", "n_rows",
"imputed_var"}` (`imputed_var` is 0 for the two arms without imputation), beside every earlier field unchanged, and a
fixture `expected_interval_90_m` that the engine's `predict_portable_interval` wrote and the bake re-checks against the
fitted arm to a relative $`10^{-9}`$ (the bake stops on a mismatch). The fixtures also list `no_absolute_geometry`, the blasts
whose diameter is imputed. A models file written before 0.8.0 has no `predictive` object: the reader returns the point
and no interval, and never invents one.

## 6. Limits

- It does not cover where the level is wrong. At zero revealed blasts the coverage over all blasts is 0.887, but per
  campaign it is 1.0 at every campaign but two: 0.36 at Mrica (11 blasts) and 0.56 at Dongri-Buzurg (9), the two
  campaigns with the largest level errors of the transfer form. A mine like those is mispriced by the point and the
  interval together. The pages compute this table from the artifact's intervals and the corpus.
- It over-covers once blasts are revealed (about 0.93 to 0.94 at a 0.90 level), because the shrunk campaign variance plus
  $`\tau^2/S`$ is conservative: the intervals are wider than they need to be there.
- Ten campaigns, nine with a diameter: $`\tau^2`$ is estimated from nine or ten campaign means and the imputation variance
  from nine diameters.
- It is sharper where it is right and no better at a mine unlike the corpus: the sealed confirmation failed.
- At five quarries outside the corpus whose fines were counted, with no measured blast, the 90 percent interval of the
  imputed arm with the printed diameter holds 0.609 of the blasts (the mean of the quarry shares: 1.00 at Barap, 0.50,
  0.50, 0.50 and 0.55 at the others). With one measured blast it holds 0.896, and 0.67 at El Aljibe 2022. See
  [the external quarries](22_external-quarries.md).
- The first clause of the criterion is not met at the declared resampling seed (section 3), so the product does not
  present the intervals as a proven improvement: it serves them, states the outcome, and shows where they fail.

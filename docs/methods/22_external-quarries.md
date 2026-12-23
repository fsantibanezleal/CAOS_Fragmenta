# The product's predictors at five quarries whose fines were counted

The benchmark fits and scores its predictors on the 97 blasts of the corpus. The engine `blastfrag` also answers one
question beside them: how did each predictor of the benchmark, fitted on the corpus alone, do on the 32 blasts of five
quarries whose fragment size was counted, before and after some of a quarry's blasts are measured? The engine
function is `external_report()`, described on its
[method page](https://github.com/fsantibanezleal/CAOS_BlastFrag/blob/main/docs/methods/20_external-report.md); its
document is the `external_methods` object of `data/derived/benchmark.json`, from which every number on this page is read.
The controls `null` (the corpus mean size, 0.2516 m) and `oracle` are not arms of that report, and the null is shown
beside them as a reference.

These numbers describe five quarries. They were seen before this page was written, so they test no method, and no
predictor is recommended from them.

---

## 1. The five quarries

Barap (7 blasts), Vandle (4), Langasen (4), El Aljibe 2018 (6) and El Aljibe 2022 (11); El Aljibe is one quarry with two
series of blasts. How their fragments were sized, their sources and licences are in
[section 4 of the sieved-models page](21_published-sieved-models.md#4-the-five-sites-whose-fines-were-counted). None of
the five is in the engine's registry of corpus campaigns.

## 2. Two cases: the hole diameter printed or withheld

Several predictors turn the seven corpus ratios into a pattern in metres and need the hole diameter for it. The diameter
of a blast is the value of the site registry where the site has one, and otherwise the value the blast itself prints
(the blasts of Barap have diameters of 38, 51, 64 and 76 mm, the others of 89 or 90 mm). A planner may or may not know it,
so the report has two cases:

- `printed`: the blasts as shipped;
- `withheld`: copies of them without the hole diameter. Only the predictors whose answers then differ are listed.

Each predictor is fitted once on the 97 corpus blasts and asked in both cases.

## 3. What is computed

For a blast $`i`$ with measured size $`x_i`$, predicted size $`\hat{x}_i`$ and 90 percent interval $`[l_i, u_i]`$, over the
set $`P_s`$ of the blasts of quarry $`s`$ that the predictor answers:

```math
e_i=\ln\frac{\hat{x}_i}{x_i},\qquad
\bar{e}_s=\frac{1}{|P_s|}\sum_{i\in P_s} e_i,\qquad
\mathrm{MAE}_s=\frac{1}{|P_s|}\sum_{i\in P_s}|e_i|,\qquad
C_s=\frac{1}{|P_s|}\sum_{i\in P_s}\mathbb 1[l_i\le x_i\le u_i].
```

A positive $`e_i`$ is a prediction that is too coarse, and $`\exp(\bar{e}_s)`$ is the geometric mean ratio of predicted to
measured. A blast the predictor abstains on has no number, only its reason; a predictor without intervals has no $`C_s`$.

**Calibration.** The predictors that take revealed blasts and answer here are also scored after $`k=0,1,2,3`$ blasts of a
quarry are measured. Every set $`R`$ of $`k`$ blasts of the quarry is revealed in turn (nothing is drawn at random) and the
other blasts are scored, the errors pooled over all choices and left-out blasts:

```math
\mathrm{MAE}_s(k)=\frac{1}{\binom{n_s}{k}(n_s-k)}\sum_{|R|=k}\ \sum_{i\notin R}\big|\ln\hat{x}_i(R)-\ln x_i\big|.
```

Beside it stands the simplest use of the same measurements, the geometric mean of the revealed sizes given to every blast
not revealed,

```math
\ln\tilde{x}(R)=\frac{1}{k}\sum_{j\in R}\ln x_j,
```

and the mean width of the interval in logarithms, $`\ln(u_i/l_i)`$. The figure for all quarries is the unweighted mean of
the quarry figures.

## 4. Every predictor with no measured blast, diameter printed

Mean absolute log error of $`x_{50}`$ (in brackets the mean log error, positive when too coarse). A dash is an abstention on
every blast of the quarry.

| Predictor | Barap | Vandle | Langasen | El Aljibe 2018 | El Aljibe 2022 |
|---|---|---|---|---|---|
| null (corpus mean size) | 0.671 (-0.671) | 0.402 (+0.402) | 0.581 (+0.581) | 0.307 (+0.307) | 0.541 (+0.520) |
| `kuznetsov` | - | - | - | - | - |
| `kuznetsov-transfer` | 0.292 (-0.292) | 0.971 (+0.971) | 0.837 (+0.837) | 0.896 (+0.896) | 0.969 (+0.969) |
| `kuznetsov-capped` | - | - | - | - | - |
| `group-discriminant` | - | - | - | - | - |
| `published-regression` | 0.503 (-0.503) | 0.407 (+0.407) | 1.093 (+1.093) | 0.212 (-0.212) | 0.488 (+0.328) |
| `refitted-regression` | 0.438 (-0.438) | 0.464 (+0.464) | 1.255 (+1.255) | 0.073 (-0.056) | 0.520 (+0.353) |
| `published-neural-net` | 0.526 (-0.526) | 0.931 (+0.931) | 1.322 (+1.322) | 0.738 (+0.738) | 0.998 (+0.998) |
| `svr-rbf` | 0.872 (-0.872) | 0.231 (+0.231) | 0.222 (+0.038) | 0.307 (+0.307) | 0.283 (+0.277) |
| `svr-poly` | - | 0.781 (+0.062) | 1.156 (+1.156) | 0.688 (+0.688) | 1.674 (+1.674), 10 of 11 |
| `random-forest` | 0.125 (-0.000) | 0.850 (+0.850) | 1.207 (+1.207) | 0.577 (+0.577) | 1.184 (+1.184) |
| `xgboost` | 0.129 (-0.035) | 0.992 (+0.992) | 1.238 (+1.238) | 0.312 (+0.312) | 1.126 (+1.126) |
| `stacking` | 0.129 (-0.035) | 0.995 (+0.995) | 1.239 (+1.239) | 0.305 (+0.305) | 1.124 (+1.124) |
| `gaussian-process` | 0.611 (-0.611) | 0.490 (+0.490) | 0.414 (+0.414) | 0.464 (+0.464) | 0.714 (+0.714) |
| `quantile-boosting` | 0.260 (-0.260) | 0.798 (+0.798) | 0.968 (+0.968) | 0.523 (+0.523) | 0.977 (+0.977) |
| `pooled-rock-factor` | 0.771 (-0.771) | 0.551 (+0.551) | 0.435 (+0.435) | 0.452 (+0.452) | 0.525 (+0.525) |
| `site-centred-residual` | 0.755 (-0.755) | 0.552 (+0.552) | 0.438 (+0.438) | 0.464 (+0.464) | 0.493 (+0.493) |
| `shrunk-anchor` | - | - | - | - | - |
| `shrunk-anchor-transfer` | 0.335 (-0.335) | 0.890 (+0.890) | 0.819 (+0.819) | 0.812 (+0.812) | 0.912 (+0.912) |
| `scale-free-anchor` | 0.157 (+0.037) | 0.891 (+0.891) | 0.955 (+0.955) | 0.863 (+0.863) | 1.066 (+1.066) |
| `shrunk-anchor-imputed` | 0.335 (-0.335) | 0.890 (+0.890) | 0.819 (+0.819) | 0.812 (+0.812) | 0.912 (+0.912) |

The dashes: `kuznetsov`, `kuznetsov-capped` and `shrunk-anchor` need a published rock factor and none is available for
these quarries, and `group-discriminant` assigns a rock-stiffness group and predicts no size. `svr-poly` returns sizes
outside the plausible fragment range on every blast of Barap and on one of El Aljibe 2022, and refuses them.

## 5. The anchor with an imputed diameter, in both cases

With the diameter printed, `shrunk-anchor-imputed` reads it and answers as `shrunk-anchor-transfer` does. With it
withheld it uses the imputed diameter of [its page](19_imputed-anchor.md), and every other predictor that needs a diameter
abstains on all 32 blasts.

| | Barap | Vandle | Langasen | El Aljibe 2018 | El Aljibe 2022 |
|---|---|---|---|---|---|
| printed: mean absolute log error | 0.335 | 0.890 | 0.819 | 0.812 | 0.912 |
| printed: predicted over measured | 0.72 | 2.44 | 2.27 | 2.25 | 2.49 |
| printed: inside the 90 percent interval | 1.00 | 0.50 | 0.50 | 0.50 | 0.55 |
| withheld: mean absolute log error | 0.166 | 1.020 | 0.953 | 0.946 | 1.046 |
| withheld: predicted over measured | 0.96 | 2.77 | 2.59 | 2.58 | 2.85 |
| withheld: inside the 90 percent interval | 1.00 | 0.50 | 0.50 | 0.50 | 0.55 |

With the diameter printed and no measured blast it is 2.3 to 2.5 times too coarse at four of the five quarries and 1.4
times too fine at Barap, and its 90 percent interval holds about half of the blasts at those four. Withholding the
diameter makes the four coarser and Barap closer to the measurement. The null is closer than the anchor at the same four
quarries in both cases.

## 6. After one to three blasts of the quarry are measured

`shrunk-anchor-imputed`, means over the five quarries. `shrunk-anchor-transfer` gives the same figures with the diameter
printed.

| Revealed blasts | Error, printed | Inside 90 percent, printed | Width, printed | Error, withheld | Inside 90 percent, withheld | Error of the revealed mean |
|---|---|---|---|---|---|---|
| 0 | 0.754 | 0.609 | 1.515 | 0.826 | 0.609 | - |
| 1 | 0.279 | 0.896 | 1.070 | 0.291 | 0.901 | 0.234 |
| 2 | 0.236 | 0.908 | 0.973 | 0.240 | 0.907 | 0.201 |
| 3 | 0.218 | 0.924 | 0.933 | 0.221 | 0.923 | 0.192 |

By quarry, diameter printed: error of the calibrated anchor, error of the revealed mean, share inside the interval.

| Quarry | k = 1 | k = 2 | k = 3 |
|---|---|---|---|
| Barap | 0.229, 0.204, 0.98 | 0.209, 0.173, 0.98 | 0.201, 0.162, 0.99 |
| Vandle | 0.218, 0.175, 1.00 | 0.156, 0.145, 1.00 | 0.145, 0.140, 1.00 |
| Langasen | 0.319, 0.288, 0.83 | 0.296, 0.246, 0.92 | 0.263, 0.241, 1.00 |
| El Aljibe 2018 | 0.179, 0.097, 1.00 | 0.118, 0.083, 1.00 | 0.101, 0.079, 1.00 |
| El Aljibe 2022 | 0.451, 0.407, 0.67 | 0.399, 0.359, 0.64 | 0.380, 0.338, 0.63 |

## 7. What this shows and what it does not

- One measured blast brings the mean error of the anchor from 0.754 to 0.279 and the share of blasts inside the interval to
  0.896, except at El Aljibe 2022, where it is 0.67 and does not rise with more blasts.
- The mean of the revealed sizes is closer than the calibrated anchor at every count, at every quarry. Within a quarry the
  anchor's prediction differs between blasts only through the block size and $`H/B`$, and it hardly moves: the standard
  deviation of $`\ln\hat{x}`$ is 0.009 to 0.068 per quarry, against 0.079 to 0.352 for the measured sizes. After
  calibration the anchor is therefore close to one number per quarry, as the revealed mean is.
- What the calibrated anchor adds to the revealed mean is an interval.
- Why the level is off at the four quarries is **not established**. Five quarries are a description of those quarries, and
  no predictor is recommended from these tables.

## 8. Where the reader meets them

- **Benchmark**, topic Every arm, section "Every arm at five quarries whose fines were counted": the scores, the anchor in
  both cases and the calibration after one to three measured blasts.
- **Benchmark**, topic "The verdicts, with the proposed methods", under the anchor with an imputed diameter and under its
  calibration: the same quarries with the diameter withheld, and after one and three measured blasts. Topic "Published
  reproductions": a link from the two sieve-fitted models to that section.
- **Introduction**, technical view, under the anchor with an imputed diameter: the limit of the answer at a mine without a
  measured blast, with a link to that section.
- **App**, Design group, "Every model on this design": in the note under the chart, what the anchor did at these quarries,
  with the link "Other quarries".
- **Notebooks**: [two published models fitted on sieved blasts](../../notebooks/en/05-learned-arms/05-two-published-models-fitted-on-sieved-blasts.ipynb)
  (level 3) sets the published models beside two predictors fitted on the corpus and calibrates the anchor on one to three
  blasts of a quarry.

## Sources

- The engine's report and its method page: https://github.com/fsantibanezleal/CAOS_BlastFrag/blob/main/docs/methods/20_external-report.md
- The quarry sources and licences: [section 4 of the sieved-models page](21_published-sieved-models.md#4-the-five-sites-whose-fines-were-counted).

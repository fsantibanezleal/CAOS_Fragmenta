# The whole size curve

A method of this product for a mine that photographs its piles and keeps the size curve of each one. A mean size says little to the people who
receive the pile: a crusher is stopped by its blocks, a loader works with the middle, a leach pad lives on the fines. This method reads the curves of the blasts already
measured and gives, for every percent from 10 to 90, the size that percent of the next pile will pass, with an interval and the chance of meeting a size.
It is implemented in the engine (`blastfrag/sizecurve.py`, `predict_curve`, from 0.14.0) and ported to TypeScript for the App,
where it answers in the sub-tab "The next blast" of the Design group when the reader says that each blast reports a size curve.

It stands on [the mine hypotheses](23_mine-hypotheses.md), which give it the mean size. It is not an arm of the benchmark, for the same reason as they are
not, and it has a declared test of its own (section 4).

---

## 1. Two spreads, one on each side of the mean size

With $`p`$ the share of the pile under the size $`x_p`$, a Rosin-Rammler curve is a straight line in the coordinate $`g(p)=\ln\frac{-\ln(1-p)}{\ln 2}`$. The curve that image analysis draws of
a real pile bends: its slope under the mean size is not its slope over it. So the method uses two,

```math
\ln x_p=\ln x_{50}+\psi\,g(p),\qquad \psi=\begin{cases}\psi_c & p>\tfrac12\\ \psi_f & p<\tfrac12 .\end{cases}
```

The mean size $`x_{50}`$ is the answer of the mine hypotheses, unchanged. The two spreads were learned on the mines and quarries whose papers print two or more points of their curves:
61 for the one over the mean size, 55 for the one under it.

A measured curve is read at 10, 20, 35, 50, 65, 80 and 90 percent, at those its points enclose, on the line between the two points around each. Points under 5 and over 98 percent
are left out first. The spread on each side is the least-squares slope through the mean size.

## 2. What the mine's own curves change

Each spread of a mine starts at the mean $`m`$ of the other mines and moves towards its own curves. After $`k`$ of them that reach that side of the mean size, whose spreads average $`\bar\psi`$,

```math
\hat\psi=m+(\bar\psi-m)\,\frac{k\,\sigma_b^2}{k\,\sigma_b^2+\sigma_w^2},
```

with $`\sigma_b^2`$ the variance of the spread between mines and $`\sigma_w^2`$ that between the blasts of one mine:

<!-- facts:curve-spreads -->
| | mean $`m`$ | $`\sigma_b^2`$, between mines | $`\sigma_w^2`$, between blasts | $`c`$ | one curve counts for | three count for |
|---|---|---|---|---|---|---|
| over the mean size, $`\psi_c`$ | 0.720 | 0.038 | 0.029 | -0.022 | 57 percent | 80 percent |
| under it, $`\psi_f`$ | 0.720 | 0.082 | 0.030 | 0.003 | 73 percent | 89 percent |
<!-- /facts -->

The two sides start at the same mean and differ in how much mines differ: twice the variance in the fines, so one curve teaches more there. What stays unknown goes to the interval of each percent,

```math
\operatorname{var}\ln x_p=\max\left\{\operatorname{var}\ln x_{50}+g(p)^2\left(\sigma_w^2+\frac{\sigma_b^2\sigma_w^2}{k\,\sigma_b^2+\sigma_w^2}\right)+2\,g(p)\,c,\;10^{-4}\right\},
```

where $`c`$ is the covariance, inside a mine, of the spread with what the design leaves unexplained of the mean size. Over the mean size it is negative: a pile coarser than its design says is a little less
spread there. Every hypothesis of the mine gets that variance. The floor is at work in ordinary cases, because $`c`$ is one number for all mines and the hypotheses that take a mine to be very regular
have less variance than it asks for. The method was tested with the floor.

A form with a random function in place of the two lines, with a full covariance over the percents, gave the same scores on the 61 mines and was dropped for the simpler one.

## 3. What the App shows

The reader gives two percents their software reports, one under half the pile and one over it, and for each measured blast the sizes at both and the mean size. The App draws the predicted curve with its interval and the measured
ones behind it, and lists the sizes at the percents the blasts report, at half the pile and at 90 percent, each with its interval, and the chance that the percent the reader asks for is under the size they give.

It opens on invented blasts of a granite quarry in Ghana:

<!-- facts:curve-examples -->
| measured, cm at 20, 50 and 80 percent | 20 percent under, cm | 50 percent under, cm | 80 percent under, cm | chance that 80 percent is under 80 cm |
|---|---|---|---|---|
| 17, 42, 80; 16, 40, 76; 15, 39, 73 | 15 (10 to 23) | 38 (29 to 49) | 71 (56 to 89) | 88 percent |
| 24, 44, 71; 9, 31, 92; 17, 52, 110 | 15 (8 to 29) | 39 (22 to 68) | 82 (47 to 139) | 46 percent |
| none | 13 (4 to 41) | 29 (11 to 77) | 54 (20 to 143) | 76 percent |
<!-- /facts -->

The mine hypotheses need the burden, the spacing and the bench height, and many logs leave one out. The method fills it from the usual proportions of 139 mines and quarries, names what it filled, and uses the number in the size the design predicts and
never as if it had been measured:

<!-- facts:curve-usual -->
| ratio | median over the mines |
|---|---|
| spacing over burden | 1.15 |
| bench height over burden | 2.69 |
| burden over hole diameter | 27.6 |
| stemming over burden | 0.89 |
| burden | 3.81 m |
<!-- /facts -->

A powder factor is never filled: without it there is no answer. The port, `frontend/src/engine/sizeCurve.ts`, reproduces the fixtures of the
benchmark artifact to a relative $`10^{-9}`$. The view is specified in `docs/design/features/size-curve/`.

## 4. The declared test

The method, its eight numbers, the prior, the list of mines, three claims and the rule of each were fixed and hashed on 2026-12-25, before any curve was scored. None of these mines helped to learn the method.
Scores are of the logarithm of the size at the seven percents, averaged over up to ten draws of the measured blasts, the blasts left out, the percents, one to three measured curves, and then over mines. The intervals of the differences resample mines, or
papers, the two of one author taken as one. It is compared with three practices of a planner, each with a normal as wide as that rule scatters inside the 61 mines, times $`\sqrt{1+1/k}`$ after $`k`$ measured curves.

<!-- facts:curve-claims -->
| claim | mines resampled | papers resampled | against | score | difference | 90 percent interval, mines | 90 percent interval, papers | lower at |
|---|---|---|---|---|---|---|---|---|
| the size at every percent, with its uncertainty | supported | not supported | the mean of the measured curves | CRPS | -0.014 | -0.027 to -0.0002 | -0.027 to 0.00001 | 12 of 19 |
| | | | a rock factor solved from the measured blasts, with Cunningham's uniformity index | CRPS | -0.039 | -0.071 to -0.009 | -0.070 to -0.008 | 12 of 19 |
| | | | the same rock factor with the uniformity measured on the curves | CRPS | -0.015 | -0.029 to -0.001 | -0.027 to -0.001 | 12 of 19 |
| the size at 80 and 90 percent, with its uncertainty | supported | supported | the mean of the measured curves | CRPS | -0.016 | -0.031 to -0.003 | -0.029 to -0.004 | 10 of 16 |
| | | | a rock factor solved from the measured blasts, with Cunningham's uniformity index | CRPS | -0.034 | -0.046 to -0.022 | -0.046 to -0.021 | 15 of 16 |
| | | | the same rock factor with the uniformity measured on the curves | CRPS | -0.033 | -0.065 to -0.006 | -0.063 to -0.005 | 11 of 16 |
| the size itself, without its uncertainty | partial | not supported | the mean of the measured curves | error | -0.018 | -0.036 to 0.001 | -0.036 to 0.003 | 12 of 19 |
| | | | a rock factor solved from the measured blasts, with Cunningham's uniformity index | error | -0.059 | -0.100 to -0.021 | -0.100 to -0.020 | 14 of 19 |
| | | | the same rock factor with the uniformity measured on the curves | error | -0.019 | -0.040 to 0.001 | -0.036 to -0.0001 | 13 of 19 |
| | | | a random forest, with the measured shape | error | -0.021 | -0.038 to -0.005 | -0.038 to -0.005 | 13 of 19 |
| | | | a random forest that tries a third of the inputs per split, with the measured shape | error | -0.019 | -0.035 to -0.003 | -0.035 to -0.003 | 14 of 19 |
| | | | gradient boosting, with the measured shape | error | -0.014 | -0.032 to 0.003 | -0.032 to 0.004 | 14 of 19 |
| | | | the same rock factor with the mean shape of the measured curves | error | -0.0003 | -0.016 to 0.015 | -0.014 to 0.013 | 10 of 19 |

125 blasts of 19 mines from 18 papers, the two papers of one author taken as one, 17 in all. The CRPS, the continuous ranked probability score, judges the whole distribution, and lower is better. That of the method over the whole curve is 0.246 and its error 0.333, a factor of 1.39. The main claim, the first, also asked for stated 90 percent intervals that hold between 80 and 97 percent of the sizes; they held 84.

The declaration has the SHA-256 digest `d98e06c5b72f420770285c9882f75455e6437c58360f67c7203f8c32b05c614b`.
<!-- /facts -->

The first three rows of each claim asked for an interval below zero. The size asked for a lower mean than four more methods, without an interval. *Partial* means that every mean is lower and that one at least of the three intervals lies below zero, but not all.
The declaration also asked that every mean be lower at the 12 mines of which nothing had been scored, and it is (section 6).

**The main claim is narrow.** It is supported when mines are resampled and not when papers are.

<!-- facts:curve-firmness -->
Against the mean of the measured curves the upper end of the interval falls below zero in 40 of 40 repetitions of the resampling with mines, in 13 with clusters of papers and in 26 with papers one by one.
<!-- /facts -->

**These figures are of a second scoring.**

<!-- facts:curve-first-run -->
The declaration reads a mean size nobody printed on the line through the two points that enclose half the pile. The first run read 6 of the 125 from the two points nearest to it, both on one side. An independent review of the engine found it. With the declared reading the logarithms of those sizes move by 0.021 at most and one outcome changes: the main claim with papers resampled was supported in the first run, where that interval ended at -0.00001, and is not supported now, where it ends at 0.00001.
<!-- /facts -->

<!-- facts:curve-by-share -->
| percent of the pile | 10 | 20 | 35 | 50 | 65 | 80 | 90 | whole curve |
|---|---|---|---|---|---|---|---|---|
| mines | 9 | 14 | 15 | 18 | 17 | 16 | 9 | 19 |
| CRPS, this method | 0.373 | 0.359 | 0.299 | 0.235 | 0.228 | 0.224 | 0.159 | 0.246 |
| CRPS, the mean of the measured curves | 0.399 | 0.353 | 0.317 | 0.258 | 0.247 | 0.246 | 0.172 | 0.260 |
| CRPS, a rock factor solved from the measured blasts, with Cunningham's uniformity index | 0.510 | 0.441 | 0.315 | 0.237 | 0.237 | 0.248 | 0.209 | 0.285 |
| CRPS, the same rock factor with the uniformity measured on the curves | 0.409 | 0.358 | 0.291 | 0.237 | 0.234 | 0.240 | 0.250 | 0.261 |
| percent of the sizes inside this method's interval | 85 | 76 | 78 | 83 | 82 | 83 | 94 | 84 |
<!-- /facts -->

What this supports, and what it does not:

- **A size with the uncertainty that goes with it.** That statement as a whole comes closer than the three practices the declaration named, and most clearly at the blocks, 80 and 90 percent, where it holds under both resamplings.
- **Not the size alone.** Nothing here says that the predicted size is closer than that of the practices over the whole curve.
- **Not the fines.** At 10 and 20 percent the method is level with the mean of the measured curves.
- **An interval a little narrow.** The three practices, whose normals were made as wide as the 61 mines asked, held 88 to 90 percent.

## 5. A fourth practice, which should have been in the test

The declaration compared one more rule in size alone: solve the rock factor from the measured blasts, move it by the change of design, and keep the mean shape of their curves. It should have been named with its uncertainty, like the
other three. Given a normal in the same way after the test, it is level with this method at the 19 mines:

<!-- facts:curve-fourth -->
| where | mines | this method | the fourth practice | difference | 90 percent interval, mines | lower at |
|---|---|---|---|---|---|---|
| the mines of the test, whole curve | 19 | 0.246 | 0.249 | -0.002 | -0.012 to 0.008 | 10 of 19 |
| the mines of the test, at 80 and 90 percent | 16 | 0.206 | 0.209 | -0.003 | -0.014 to 0.009 | 8 of 16 |
| the mines the method was chosen on, each predicted from the others | 61 | 0.215 | 0.240 | -0.025 | -0.034 to -0.017 | 43 of 61 |
| the quarries that sieved their fines, 20 to 80 percent, one or two curves, the scatter of the practice from the other three | 4 | 0.163 | 0.141 | 0.022 | not computed on 4 | 1 of 4 |

CRPS, scored after the test. The intervals of the fourth practice held 90 percent of the sizes at the mines of the test.
<!-- /facts -->

At the 61 mines the two spreads came from it is clearly behind, but the method was chosen there, so that evidence is weaker. Which of the two is better is open. Mines whose curves nobody on this project has read have to settle it, and the next declaration names this practice first.

**At four quarries that sieved their fines the sizes of the practice came closer.** They print the curve of every blast and none of those curves is behind the two spreads. They are no test: they were scored after it, and their mean sizes are in the prior of the engine, so each one was scored with a prior that leaves it out.

<!-- facts:curve-sieved -->
| CRPS | Bårarp | Vändle | Långåsen | El Aljibe | mean |
|---|---|---|---|---|---|
| blasts | 7 | 4 | 4 | 11 | 26 in all |
| this method | 0.190 | 0.130 | 0.134 | 0.197 | 0.163 |
| the mean of the measured curves | 0.155 | 0.137 | 0.158 | 0.285 | 0.184 |
| the same rock factor with the mean shape of the measured curves | 0.155 | 0.142 | 0.096 | 0.169 | 0.141 |

Error of the logarithm of the size, averaged over the quarries: this method 0.234, the mean of the measured curves 0.250, the same rock factor with the mean shape of the measured curves 0.197.
<!-- /facts -->

Part of the lead in the table is the width each rule was given. The normal of the practices is as wide as their errors scatter inside the other three quarries, which sieve, while the spreads of this method come from mines that photograph. With the scatter it has inside those 61 mines, which is what it was given in the test, the practice has a CRPS of 0.159, level with the 0.163 of this method (notebook 07-07 computes both widths). Its size stays closer whatever the width.

Their mean sizes follow Kuznetsov's equation, so the practice is ahead at half the pile too, where the shape plays no part. And at two of them the fines have a longer tail than photographs show: the mean spreads are 1.2 to 1.5, where the 61 mines average 0.72. The method moves the spreads of a mine towards those of mines that photograph, and here that is the wrong way. A mine that sieves its piles
should score both on its own blasts before it relies on this one. Notebook 07-07 does it step by step.

The size error of every method that was compared:

<!-- facts:curve-errors -->
| error of the logarithm of the size, whole curve | |
|---|---|
| this method | 0.333 |
| the same rock factor with the mean shape of the measured curves | 0.333 |
| gradient boosting, with the measured shape | 0.347 |
| the mean of the measured curves | 0.350 |
| the same rock factor with the uniformity measured on the curves | 0.351 |
| a random forest that tries a third of the inputs per split, with the measured shape | 0.352 |
| a random forest, with the measured shape | 0.354 |
| a rock factor solved from the measured blasts, with Cunningham's uniformity index | 0.392 |
<!-- /facts -->

## 6. Where the gain is

<!-- facts:curve-groups -->
| group | mines | this method | the mean of the measured curves | a rock factor solved from the measured blasts, with Cunningham's uniformity index | the same rock factor with the uniformity measured on the curves |
|---|---|---|---|---|---|
| one measured curve | 19 | 0.256 | 0.276 | 0.291 | 0.266 |
| two | 13 | 0.220 | 0.230 | 0.291 | 0.255 |
| three | 13 | 0.211 | 0.213 | 0.273 | 0.241 |
| the mines of which nothing had been scored | 12 | 0.208 | 0.222 | 0.257 | 0.223 |
| those of which one percent per blast had been scored the same day | 7 | 0.313 | 0.326 | 0.333 | 0.326 |
| the mines whose pattern is printed whole | 13 | 0.253 | 0.265 | 0.284 | 0.263 |
| those whose pattern was filled | 6 | 0.233 | 0.250 | 0.288 | 0.257 |

CRPS of the logarithm of the size over the whole curve, computed once the outcomes were known. None of it is a claim.
<!-- /facts -->

Against the mean of the measured curves, the gain is in the first curve; against the two rock factors it does not shrink that way. The rows of two and three measured curves come from the 13 mines with enough blasts, so they are not to be read down the column against the first; at those same 13 mines the method is ahead of the mean of the measured curves with one and with two, and level with it with three.

## 7. Limits

- **It predicts what the photographs will say.** All the mines of the test measured with image analysis, which misses the fines and what lies under the surface of the pile. None sieved, and at four quarries that did, the sizes of a simpler rule came closer (section 5).
- **The mines of the test.** Eight are in Indonesia, three in Turkey, three in Portugal, two in Nigeria, two in Ghana and one in Algeria. None is in an altered deposit such as a porphyry.
- **One percent per blast had been scored at seven of them the same day,** in the test of [the percent under one size](24_share-passing-one-size.md).
- **From 10 to 90 percent, after one to three curves.** The engine refuses other percents. It answers with nothing measured and with more curves, where no declared test covers it, and the App says so.
- **Any one prediction can be far off.** The error above is an average, and at single mines it was much larger.
- **Each percent has an interval of its own.** Together they are not a band that holds the whole curve at once.

---

## Sources

- P. Rosin and E. Rammler (1933). The laws governing the fineness of powdered coal. *Journal of the Institute of Fuel* 7, 29-36.
- V. M. Kuznetsov (1973). The mean diameter of the fragments formed by blasting rock. *Soviet Mining Science* 9, 144-148.
  [doi:10.1007/BF02506177](https://doi.org/10.1007/BF02506177)
- C. V. B. Cunningham (1983). The Kuz-Ram model for prediction of fragmentation from blasting. *Proc. 1st Int. Symp. on Rock Fragmentation by Blasting*, Lulea, 439-453.
- T. Gneiting and A. E. Raftery (2007). Strictly proper scoring rules, prediction, and estimation. *Journal of the American Statistical Association* 102(477), 359-378.
  [doi:10.1198/016214506000001437](https://doi.org/10.1198/016214506000001437)
- F. Ouchterlony, J. A. Sanchidrián and P. Moser (2017). Percentile fragment size predictions for blasted rock and the fragmentation-energy fan. *Rock Mechanics and Rock Engineering* 50, 751-779.
  [doi:10.1007/s00603-016-1094-x](https://doi.org/10.1007/s00603-016-1094-x)
- J. A. Sanchidrián, P. Segarra, F. Ouchterlony and S. Gómez (2022). The influential role of powder factor vs. delay in full-scale blasting: a perspective through the fragment size-energy fan. *Rock Mechanics and Rock Engineering* 55, 4209-4236.
  [doi:10.1007/s00603-022-02856-1](https://doi.org/10.1007/s00603-022-02856-1)

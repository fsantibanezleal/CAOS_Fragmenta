# The percent under one size

A method of this product for a mine that reports, for each blast, one number: the percent of the pile under the size its
crusher or its loader takes. Many mines never report a mean size, and every other method here asks for one. This one reads that
percent at the blasts already measured and predicts it for the next one, with an interval and the chance of reaching a target.
It is implemented in the engine (`blastfrag/passing.py`, `predict_passing`, from 0.13.0) and ported to TypeScript for the App,
where it answers in the sub-tab "The next blast" of the Design group when the reader says that each blast reports a percent.

It stands on [the mine hypotheses](23_mine-hypotheses.md): what is new is the way in and the way out. It is not an arm of the
benchmark, for the same reason as they are not, and it has a declared test of its own (section 4).

---

## 1. From a percent to a size, and back

A Rosin-Rammler curve is a straight line in the right coordinates. With $`p`$ the share of the pile under the size $`s`$,

```math
\ln s=\ln x_{50}+\psi\,g(p),\qquad g(p)=\ln\frac{-\ln(1-p)}{\ln 2},
```

where the spread $`\psi`$ is the inverse of the uniformity index. So a share under a known size is a mean size,

```math
\ln x_{50}=\ln s-\psi\,g(p),
```

once $`\psi`$ is known, and a mine that reports one percent does not know it.

<!-- facts:share-line -->
Every blast gets the mean of 61 mines and quarries whose papers print two or more points of their curves, $`\psi`$ = 0.723, a uniformity index of 1.38. Between those mines the spread has a standard deviation of 0.21, and between the blasts of one mine 0.17. A percent is read between 0.5 and 99.5, because the line has no size for exactly 0 or 100.
<!-- /facts -->

The measured percents become mean sizes, the mine hypotheses answer with nothing changed in them, and the answer goes back to a
share at $`s`$ on the same line. The size the answer implies is shown as well; it carries that average spread, so it is a rough
figure.

## 2. What one percent cannot say

No two curves are equally steep. If the spread of a blast is $`\psi_j`$ and not $`\psi`$, the size read from its percent is off by
$`(\psi_j-\psi)\,g(p)`$: nothing where half the pile passes, much where almost all of it does. So the variance $`v^{(h)}`$ of every hypothesis $`h`$
grows, at the predicted share $`\hat p`$, by the variance of the spread between mines and between the blasts of one mine,

```math
v^{(h)}_{\text{answer}}=v^{(h)}+\big(\sigma_b^2+\sigma_w^2\big)\,g(\hat p)^2 .
```

The predicted share does not move. It is a variance that is added, so the standard deviation of $`\ln x_{50}`$ grows by less than the standard
deviation of the added error, which is:

<!-- facts:share-added -->
| predicted percent under the size | 50 | 70 | 80 | 90 | 95 | 99 |
|---|---|---|---|---|---|---|
| standard deviation of the added error | 0.00 | 0.15 | 0.23 | 0.32 | 0.40 | 0.51 |
<!-- /facts -->

## 3. What the App shows

The App draws the chance that at least each percent of the pile is under the size, and not a density. A share ends at 100
percent. Where most piles hold almost no blocks, a density rises without limit against that end and hides the rest; the chance
has no such end and is what a planner asks: how likely is it that 80 percent goes through.

It opens on invented blasts of an andesite quarry in Indonesia, because that is where most of the mines of the test are:

<!-- facts:share-examples -->
| percents measured | size, cm | percent predicted | 90 percent interval | chance of 80 percent or more |
|---|---|---|---|---|
| 78, 80, 82 | 60 | 81.9 | 58.4 to 96.3 | 56 percent |
| 55, 93, 76 | 60 | 77.4 | 40.5 to 98.5 | 45 percent |
| none | 60 | 74.2 | 31.9 to 99.2 | 40 percent |
<!-- /facts -->

A blast is used only when it is whole: burden, spacing, bench height, powder factor and percent. A pile without a single block, 100
percent, is a measured blast like any other. The port, `frontend/src/engine/sharePassing.ts`, reproduces the fixtures of the
benchmark artifact to a relative $`10^{-9}`$. The view is specified in `docs/design/features/share-passing/`.

## 4. The declared test

The method, the prior, the list of mines, two questions and the rule of each were fixed and hashed on 2026-12-25, before any percent
was scored. The prior is the one that ships, and none of these mines helped to learn it. The test was run once. The error is
the mean absolute error of the share over the blasts not measured, over 40 draws of the measured ones, averaged per mine over one,
two and three measured blasts and then over mines. It is printed in points of percent. The intervals of the differences resample the mines, or
the clusters they form when quarries of one district count as one.

<!-- facts:share-questions -->
| question | mines resampled | clusters resampled | against | score, points | difference | 90 percent interval, mines | 90 percent interval, clusters | lower at |
|---|---|---|---|---|---|---|---|---|
| the percent under the size, after 1 to 3 measured blasts | supported | supported | the mean of the measured percents | error | -1.59 | -2.49 to -0.78 | -2.30 to -0.66 | 15 of 20 |
| | | | a rock factor solved from them, on the same line | error | -0.67 | -1.24 to -0.16 | -1.35 to -0.19 | 13 of 20 |
| | | | the same rock factor with Cunningham's uniformity index | error | -0.46 | -1.17 to 0.19 | -1.32 to 0.14 | 11 of 20 |
| | | | a random forest | error | -1.64 | -2.45 to -0.86 | -2.39 to -0.82 | 16 of 20 |
| | | | a random forest that tries a third of the inputs per split | error | -1.59 | -2.27 to -0.92 | -2.22 to -0.89 | 16 of 20 |
| | | | gradient boosting | error | -1.78 | -2.67 to -0.98 | -2.70 to -1.02 | 17 of 20 |
| the uncertainty as it was tested | refuted | refuted | the mean of the measured percents | CRPS | -1.11 | -1.71 to -0.54 | -1.59 to -0.46 | 13 of 20 |
| | | | a rock factor solved from them, on the same line | CRPS | -0.49 | -0.86 to -0.15 | -0.90 to -0.19 | 14 of 20 |

The error of the method is 10.7 points, on 181 blasts of 20 mines from 20 papers, in 16 clusters. The question on the percent is decided by its first two rows, whose intervals had to lie below zero; the other rows asked for a lower mean. The question on the uncertainty, the main claim of the declaration, asked for both of its intervals below zero and for stated 90 percent intervals that hold between 80 and 97 percent of the blasts; they held 73.5.

The declaration has the SHA-256 digest `7a991b04dfe78ca5a165e61add09f2beedefbadb6472f83d81f12079e112775f`.
<!-- /facts -->

<!-- facts:share-by-measured -->
| measured blasts | 1 | 2 | 3 |
|---|---|---|---|
| mines | 20 | 18 | 18 |
| error in points, this method | 11.8 | 10.4 | 10.0 |
| error in points, the mean of the measured percents | 13.5 | 12.0 | 11.5 |
| error in points, a rock factor solved from them, on the same line | 12.5 | 11.2 | 10.8 |
| error in points, the same rock factor with Cunningham's uniformity index | 12.3 | 11.0 | 10.6 |
| error in points, a random forest | 13.5 | 12.1 | 11.4 |
| error in points, a random forest that tries a third of the inputs per split | 13.5 | 12.0 | 11.4 |
| error in points, gradient boosting | 13.6 | 12.3 | 11.7 |
| CRPS in points, this method | 8.8 | 7.6 | 7.4 |
| CRPS in points, the mean of the measured percents | 10.0 | 8.7 | 8.4 |
| CRPS in points, a rock factor solved from them, on the same line | 9.3 | 8.1 | 7.9 |
| percent of the blasts inside the tested interval | 71.6 | 75.2 | 75.4 |
<!-- /facts -->

What this supports, and what it does not:

- **The interval that was tested, the main claim of the declaration, is refuted.** Its distribution scores better than a normal at either practice, and it is too narrow. A rehearsal gave this claim a probability of 0.81
  of being supported if the gain were real, so its refutation says something.
- **The percent is supported.** It is closer than the mean of the measured percents and than a rock factor solved from them, whether mines
  or clusters are resampled. The rehearsal gave this question a probability of 0.28. It is the first test on mines outside the corpus in which
  the predicted value itself beats both usual practices.
- **Against Cunningham's uniformity index the gain is not certain.** The rule asked only for a lower mean there, and the interval of that difference includes zero.
- **The learners do worse than the plain mean of the measured percents or no better.** They were trained on the same mines, told the rock and the country, and moved by
  their mean error at the measured blasts.

At two of the mines part of the data had been seen by mistake before the declaration, which said so. Without them every difference that decides a question
keeps its sign and its interval stays below zero.

## 5. After the test: why the interval was too narrow

Two causes were found on the same mines once they were open.

- **Piles without blocks.** Seven of the mines print blasts with 100 percent under the size, 28 in all. No continuous distribution reaches 100, so the test counted
  each as a miss at any width. Read as 99.5, as the method itself reads them, the tested interval held 82.3 percent of the blasts.
- **The steepness of the curves,** which section 2 now adds. Its two numbers come from the printed curves of other mines and not from these.

<!-- facts:share-after -->
| where | mines | held by the interval as tested, percent | held by the interval that answers now, percent | CRPS as tested, points | CRPS now, points |
|---|---|---|---|---|---|
| the mines of the test | 20 | 82.3 | 90.0 | 7.7 | 7.5 |
| mines the method learned from, at the size 80 percent of the pile is under | 61 | 86.9 | 92.5 | 8.4 | 8.4 |
| those of them measured that far, at the size 95 percent is under | 32 | 85.5 | 94.7 | 5.8 | 5.8 |

Measured after the test and no part of it. In both columns a pile entirely under the size is read as 99.5 percent. From 8 draws of the measured blasts per mine, where the test took 40.
<!-- /facts -->

A simulation shows where the interval departs from its own model. Of ten million mines drawn from the same prior, each with a steepness of its own, those that show 78, 80 and 82 percent as
our first example of [notebook 07-06](../../notebooks/en/07-learning-at-a-new-mine/06-the-percent-under-one-size.ipynb) have a fourth pile between 66.3 and 96.3 percent nine times in ten;
the method states 58.9 to 94.6 for that notebook's plan of 0.33 kg/m3, which is not the plan of section 3. In the two examples of the notebook the lower end is 5 to 7 points too low and the upper end
up to 2. The chance of 80 percent or more is 0.50 where the simulation gives 0.53, and 0.54 where it gives 0.46.

The lower end has a reason. What is steady in the steepness of a mine is already in its measured percents and cancels on the way back, and the formula adds it again. The caution is kept: without the repeated
part the interval held 87.1 percent of the blasts at the mines of the test, with it 90.0, at the same score. That part does not explain the upper end.

**No declared test covers the interval that answers now.** It was measured at the mines of the test after they were opened. The widening buys coverage and not a better score.

## 6. Limits

- **It answers for the kind of mine it was tested on.** Eighteen of the twenty are in Indonesia. Of the twenty, nine work coal overburden, seven are quarries of andesite or another
  crystalline rock and four of limestone. None is a metal mine. Thirteen of the twenty papers come from the journal of one university.
- **It predicts what photographs will say.** Nineteen of the twenty measured with image analysis, which misses fines and what lies under the surface of the pile.
- **One size.** The measured percents and the answer are of the same size. Two sizes per blast say how steep the curve is, and this method does not read that.
- **Ten points of error are many.** It is what is left after one to three measured blasts, and at single mines it went from 4 to 18 points.
- **With nothing measured, or more than three, nothing has tested it.** The App answers there too, and says so.
- **Most of the gain comes from what the other mines teach,** as section 6 of [the mine hypotheses](23_mine-hypotheses.md) measures for mean sizes. It was not measured
  again for percents.

---

## Sources

- P. Rosin and E. Rammler (1933). The laws governing the fineness of powdered coal. *Journal of the Institute of Fuel* 7, 29-36.
- C. V. B. Cunningham (1983). The Kuz-Ram model for prediction of fragmentation from blasting. *Proceedings of the 1st International Symposium on Rock Fragmentation by Blasting*, Lulea, 439-453.
- T. Gneiting and A. E. Raftery (2007). Strictly proper scoring rules, prediction, and estimation. *Journal of the American
  Statistical Association* 102(477), 359-378. [doi:10.1198/016214506000001437](https://doi.org/10.1198/016214506000001437)
- The method in the engine: [blastfrag, the share of the pile passing one size](https://github.com/fsantibanezleal/CAOS_BlastFrag/blob/main/docs/methods/22_share-passing-one-size.md), and
  [the papers of the test](https://github.com/fsantibanezleal/CAOS_BlastFrag/blob/main/docs/data/05_share-passing-sources.md).

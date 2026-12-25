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
\ln s=\ln x_{50}+v\,g(p),\qquad g(p)=\ln\frac{-\ln(1-p)}{\ln 2},
```

where the spread $`v`$ is the inverse of the uniformity index. So a share under a known size is a mean size,

```math
\ln x_{50}=\ln s-v\,g(p),
```

once $`v`$ is known, and a mine that reports one percent does not know it.

<!-- facts:share-line -->
<!-- /facts -->

The measured percents become mean sizes, the mine hypotheses answer with nothing changed in them, and the answer goes back to a
share at $`s`$ on the same line. The size the answer implies is shown as well; it carries that average spread, so it is a rough
figure.

## 2. What one percent cannot say

No two curves are equally steep. If the spread of a blast is $`v_j`$ and not $`v`$, the size read from its percent is off by
$`(v_j-v)\,g(p)`$: nothing where half the pile passes, much where almost all of it does. So the variance of every hypothesis
grows, at the predicted share $`\hat p`$, by the variance of the spread between mines and between the blasts of one mine,

```math
v^{(h)}_{\text{answer}}=v^{(h)}+\big(\sigma_b^2+\sigma_w^2\big)\,g(\hat p)^2 .
```

The predicted share does not move. What this adds to the standard deviation of $`\ln x_{50}`$:

<!-- facts:share-added -->
<!-- /facts -->

## 3. What the App shows

The App draws the chance that at least each percent of the pile is under the size, and not a density. A share ends at 100
percent. Where most piles hold almost no blocks, a density rises without limit against that end and hides the rest; the chance
has no such end and is what a planner asks: how likely is it that 80 percent goes through.

It opens on invented blasts of an andesite quarry in Indonesia, because that is where most of the mines of the test are:

<!-- facts:share-examples -->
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
<!-- /facts -->

<!-- facts:share-by-measured -->
<!-- /facts -->

What this supports, and what it does not:

- **The percent is supported.** It is closer than the mean of the measured percents and than a rock factor solved from them, whether mines
  or clusters are resampled. It is the first question of this kind that a method of the product passes on the predicted value itself and not only on its uncertainty.
- **Against Cunningham's uniformity index the gain is not certain.** The rule asked only for a lower mean there, and the interval of that difference includes zero.
- **The interval that was tested is refuted.** Its distribution scores better than a normal at either practice, and it is too narrow.
- **The learners do worse than the plain mean of the measured percents or no better.** They were trained on the same mines, told the rock and the country, and moved by
  their mean error at the measured blasts.

At two of the mines part of the data had been seen by mistake before the declaration, which said so. Without them the two differences that decide the first question
keep their sign and their intervals stay below zero.

## 5. After the test: why the interval was too narrow

Two causes were found on the same mines once they were open.

- **Piles without blocks.** Seven of the mines print blasts with 100 percent under the size, 28 in all. No continuous distribution reaches 100, so the test counted
  each as a miss at any width. Read as 99.5, as the method itself reads them, the tested interval held 82.3 percent of the blasts.
- **The steepness of the curves,** which section 2 now adds. Its two numbers come from the printed curves of other mines and not from these.

<!-- facts:share-after -->
<!-- /facts -->

A simulation says on which side it errs. Of ten million mines drawn from the same prior, each with a steepness of its own, those that show 78, 80 and 82 percent as
our first example of [notebook 07-06](../../notebooks/en/07-learning-at-a-new-mine/06-the-percent-under-one-size.ipynb) have a fourth pile between 66.3 and 96.3 percent nine times in ten;
the method states 58.9 to 94.6. What is steady in the steepness of a mine is already in its measured percents and cancels on the way back, and the formula adds it again. So the lower end is
cautious, by 5 to 7 points in the two examples.

**No declared test covers the interval that answers now.** It was measured at the mines of the test after they were opened. The widening buys coverage and not a better score.

## 6. Limits

- **It answers for the kind of mine it was tested on.** Eighteen of the twenty are in Indonesia: nine of coal overburden, seven quarries of andesite or another
  crystalline rock, four of limestone. None is a metal mine. Thirteen of the twenty papers come from the journal of one university.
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

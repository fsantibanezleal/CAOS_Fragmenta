# The mine hypotheses

A method of this product for a mine that is in no table: the planner has a few blasts whose fragments were measured, or
none, and a plan for the next one. It answers with the mean size, a 90 percent interval and the whole distribution.
What it adds is the interval: how much three measured blasts are worth depends on the mine, and this method widens or
narrows its answer with how those blasts agree. Most of what it gains comes from the other mines it learned from, and
section 6 says how much is left for the reweighing. It is implemented in the engine (`blastfrag/minehypotheses.py`, class `MineHypotheses`, from
0.12.0) and ported to TypeScript for the App, where it answers in the sub-tab "The next blast" of the Design group.

It is not an arm of the benchmark. Every arm there is fitted on the corpus alone, and this method learned from many
mines, the corpus among them, so it has a declared test of its own (section 4).

---

## 1. The model

A mine is one of 450 hypotheses: the combinations of four things a mine can be. Under a hypothesis $`h`$ the logarithms
of the sizes of its blasts are jointly Gaussian,

```math
\ln x_{50,i} \;=\; \mathbf f_i^\top\boldsymbol\beta \;+\; a \;+\; s\,z_i \;+\; g(\mathbf d_i) \;+\; e_i,
\qquad z_i=k_i-\bar k,\quad k_i=-0.8\ln q_i+\tfrac16\ln(q_iB_iS_iH_i),
```

with $`q`$ the powder factor, $`B`$ the burden, $`S`$ the spacing and $`H`$ the bench height, so that $`k_i`$ is the design
part of the [Kuznetsov equation](02_classical-mean-size.md) and $`\bar k`$ its mean over the blasts the prior was learned
from. The powder factor is in kg/m³ and every length in metres.

| Term | What it is | Values its scale can take |
|---|---|---|
| $`a\sim N(0,\sigma_a^2)`$ | the level of the mine | $`\sigma_a`$: 0.25, 0.5, 1.0 |
| $`s\sim N(0,\sigma_s^2)`$ | how strongly its sizes answer to the design term, around the shared slope | $`\sigma_s`$: 0.05, 0.35, 0.9 |
| $`g`$ | what blasts of like design share beyond that | none, or $`\sigma_g`$: 0.1, 0.22, 0.45 with $`\ell`$: 0.05, 0.2, 0.7 |
| $`e_i\sim N(0,\sigma_e^2)`$ | the scatter of single blasts | $`\sigma_e`$: 0.05, 0.1, 0.18, 0.3, 0.6 |

Three levels, three strengths, ten choices of like design and five scatters make the 450. $`\mathbf d`$ holds the
logarithms of the eight inputs: burden, $`S/B`$, $`H/B`$, $`B/D`$, $`T/B`$, powder factor, in-situ block size and
Young's modulus, each less its mean over the blasts of the prior that give it, and not scaled; an input nobody gave is
zero there. The covariance of the blasts of a mine under $`h`$ is

```math
K^{(h)}_{ij}=\sigma_a^2+\sigma_s^2z_iz_j+\sigma_g^2\,e^{-\lVert\mathbf d_i-\mathbf d_j\rVert^2/2\ell^2}+\sigma_e^2\,\delta_{ij}.
```

What all mines share is $`\mathbf f^\top\boldsymbol\beta`$: a mean; a level for sizes whose fines were counted by sieving;
a slope on $`z`$ for each of the two ways of measuring; slopes on the block size and the modulus; slopes on the four
pattern ratios for sizes read on photographs; a level for what the mine works and one for its country. The last two are
the two facts a planner always knows. In $`\mathbf f`$ the block size, the modulus and the ratios are divided by their
standard deviation over the same blasts.

## 2. What is learned

Each of the four scales has a table of weights, and the weight of a hypothesis is the product of its four entries. They
are learned by expectation maximisation over the mines. Each round computes how probable every hypothesis is at every
mine,

```math
w^{(h)}_m\;\propto\;\pi^{(h)}\,\big|K^{(h)}_m\big|^{-1/2}\exp\!\Big(-\tfrac12\,\mathbf r_m^\top\big(K^{(h)}_m\big)^{-1}\mathbf r_m\Big),
\qquad \mathbf r_m=\mathbf y_m-F_m\boldsymbol\beta ,
```

takes the tables again as the mean of those probabilities with one count added per entry, and solves
$`\boldsymbol\beta`$ by generalised least squares under a weak Gaussian prior: a mean of 1 for the two slopes on $`z`$ and 0 for the
rest, with standard deviations of 2 for the mean, 1 for the level of fines-counted sizes, 0.6 for the two slopes and 0.2 for
the other six. Twelve rounds run without the two facts and twelve with them. The levels of the families and of the countries
have mean 0 and a spread that starts at 0.4 and is estimated in the second twelve,

```math
\tau^2=\frac{2\cdot0.4^2+\sum_{g}\big(\beta_g^2+V_{gg}\big)}{2+n},
```

over the $`n`$ families, or the $`n`$ countries. The covariance $`V`$ of $`\boldsymbol\beta`$ stays in the prediction.

<!-- facts:mine-prior -->
The prior that answers in the application was learned on 2026-12-24 from 1058 blasts of 139 mines and quarries. The test was run before that, with a prior of 768 blasts of 97 sites, on 264 blasts of 37 other sites from 22 papers. No test covers the released prior.
<!-- /facts -->

Not everything was printed. At 8 of the 97 sites of the tested prior, 107 of its 768 blasts, the papers give the 80 percent
size only, and it was turned into a mean size with a Rosin-Rammler curve of uniformity 1.33. In-situ blocks are missing for
551 of the 768 blasts, Young's modulus for 555 and the stemming for 201; each then sits at its mean.

The papers the blasts were read from are listed in
[the engine's repository](https://github.com/fsantibanezleal/CAOS_BlastFrag/blob/main/docs/data/04_mine-hypotheses-sources.md); their rows are not shipped, only what was learned from them. That prior is an object of the benchmark artifact
(`mine_hypotheses.prior`), so the browser holds everything it needs to answer and nothing the reader types leaves it.

## 3. The prediction

With the measured blasts $`R`$ of the new mine and a planned blast $`*`$, let $`C^{(h)}=K^{(h)}+FVF^\top+\upsilon^2`$,
where $`\upsilon^2`$, added to every entry, is the variance $`\tau^2`$ of a family or a country nobody has seen, the sum of the two
when both are new, and zero otherwise. The measured blasts do two things. They
reweigh the hypotheses,

```math
w^{(h)}\;\propto\;\pi^{(h)}\,N\!\big(\mathbf y_R;\,F_R\boldsymbol\beta,\,C^{(h)}_{RR}\big),
```

and they condition each one,

```math
\mu^{(h)}=\mathbf f_*^\top\boldsymbol\beta+C^{(h)}_{*R}\big(C^{(h)}_{RR}\big)^{-1}(\mathbf y_R-F_R\boldsymbol\beta),
\qquad
v^{(h)}=C^{(h)}_{**}-C^{(h)}_{*R}\big(C^{(h)}_{RR}\big)^{-1}C^{(h)}_{R*}.
```

The answer is the mixture $`\sum_h w^{(h)}N(\mu^{(h)},v^{(h)})`$ of $`\ln x_{50}`$. The size is the exponential of its
mean and the interval its 5 and 95 percent quantiles. Hypotheses with a weight under 0.0001 are dropped before that.

**What the reweighing does.** Take three blasts of like design at a limestone quarry in Turkey that measured 30, 29 and
31 cm, and a plan with a little more powder. The answer is 28.5 cm with an interval from 22.0 to 36.7 cm. Had they measured
18, 52 and 27 cm, the size would be almost the same, 29.1 cm, and the interval would run from 13.1 to 63.4 cm. Both are
three blasts of like design; the second set says that blasts of this mine differ. The App opens on the first set and has
the second one a button away. Both sets are invented.

**Two readings of the mine.** The App prints two numbers from the weights after the measured blasts: how far apart two
blasts of the same design are likely to fall at this mine, and how far the mine is likely to sit from the others of its
kind. Each is the square root of the mean variance of its table, as a percentage.

## 4. The declared test

The method, its training data, the list of test sites, four questions and the rule of each were fixed and hashed on
2026-12-24, before any size of the test sites was scored. The test was run once. The error is the mean absolute error of
$`\ln x_{50}`$ over the blasts that were not revealed, over 40 draws of the revealed ones, averaged per site and then over
sites. The CRPS, the continuous ranked probability score, judges the whole distribution. A question is supported only
when every interval that decides it lies below zero.

<!-- facts:mine-questions -->
| question | sites | sites resampled | papers resampled | against | score | difference | 90 percent interval, sites | 90 percent interval, papers |
|---|---|---|---|---|---|---|---|---|
| the stated uncertainty, after 1 to 3 measured blasts | 25 | supported | supported | the mean of the measured sizes | CRPS | -0.0154 | -0.0299 to -0.0032 | -0.0302 to -0.0035 |
| | | | | a rock factor solved from the measured blasts | CRPS | -0.0191 | -0.0364 to -0.0025 | -0.0321 to -0.0046 |
| what the rock and the country add, nothing measured | 37 | supported | refuted | the same method without the rock and the country | error | -0.0492 | -0.1012 to -0.0040 | -0.1094 to 0.0004 |
| | | | | the shrunk Kuznetsov anchor with an imputed diameter | error | -0.0626 | -0.1300 to -0.0032 | -0.1450 to 0.0159 |
| the size, after 1 to 3 measured blasts | 25 | refuted | supported in part | the mean of the measured sizes | error | -0.0155 | -0.0355 to 0.0015 | -0.0353 to -0.0005 |
| | | | | a rock factor solved from the measured blasts | error | -0.0199 | -0.0447 to 0.0027 | -0.0396 to 0.0012 |
| the size, after 5 to 20 measured blasts | 14 | refuted | supported in part | the mean of the measured sizes | error | -0.0031 | -0.0156 to 0.0087 | -0.0182 to 0.0087 |
| | | | | a rock factor solved from the measured blasts | error | -0.0279 | -0.0630 to 0.0026 | -0.0445 to -0.0058 |

The intervals held 88.5 percent of the blasts after one to three measured ones. The two questions on the size carried 14 further comparisons with a weaker rule; none of them can turn a refuted question.

The declaration has the SHA-256 digest `e000e3d7e125c1fbc45b6ebcb4b3be43434043321ba8ade50c68a552ebaa592d`.
<!-- /facts -->

At the test sites, by number of measured blasts of the new mine:

<!-- facts:mine-by-measured -->
| measured blasts | 0 | 1 | 2 | 3 | 5 | 8 | 12 | 20 |
|---|---|---|---|---|---|---|---|---|
| sites | 37 | 25 | 24 | 20 | 14 | 8 | 6 | 2 |
| error, the mine hypotheses | 0.467 | 0.298 | 0.274 | 0.247 | 0.227 | 0.242 | 0.244 | 0.320 |
| error, the mean of the measured sizes |  | 0.322 | 0.288 | 0.249 | 0.228 | 0.241 | 0.262 | 0.348 |
| error, a rock factor solved from the measured blasts |  | 0.328 | 0.291 | 0.256 | 0.251 | 0.285 | 0.301 | 0.389 |
| CRPS, the mine hypotheses | 0.331 | 0.218 | 0.197 | 0.177 | 0.164 | 0.176 | 0.169 | 0.219 |
| CRPS, the mean of the measured sizes |  | 0.239 | 0.210 | 0.184 | 0.171 | 0.179 | 0.191 | 0.245 |
| CRPS, a rock factor solved from the measured blasts |  | 0.243 | 0.213 | 0.189 | 0.186 | 0.210 | 0.218 | 0.273 |
| share of the blasts inside the 90 percent interval | 0.876 | 0.872 | 0.886 | 0.896 | 0.893 | 0.883 | 0.898 | 0.911 |
<!-- /facts -->

What this supports, and what it does not:

- **The stated uncertainty is supported.** After one to three measured blasts the distribution scores better than a
  normal at the mean of the measured sizes and than a normal at the rock factor solved from them, each with the variance
  of the training sites, whether sites or papers are resampled. It was asked at the 25 of the 37 sites with three blasts or
  more; the other 12 could answer only the question with nothing measured.
- **The size is not shown to be better than the mean of the measured blasts.** Both questions on the size are refuted. A
  reader with measured blasts gets from this method an interval, not a better number. After five or more, a random forest and
  a Gaussian process that also trained on the mine's own blasts had errors 0.007 and 0.006 lower, inside the margin of 0.02
  declared for them.
- **The two facts help when nothing is measured, and only with sites resampled.** With papers resampled the interval of
  the difference reaches zero. Other methods told the same two facts did better:

<!-- facts:mine-nothing-measured -->
With nothing measured the method has an error of 0.467, and 5 of the entries told the same two facts had a lower one: a random forest (0.418), a random forest that tries a third of the inputs per split (0.418), gradient boosting (0.431), a Gaussian process (0.437), the mean rock factor of the other mines (0.457).
<!-- /facts -->

At five of the test sites the sizes of two blasts each had been printed in transcription notes before the
declaration. The other 32 were also read alone: the two differences in the stated uncertainty are -0.0159 and -0.0206 there,
both intervals below zero, and the gain over the shrunk anchor with nothing measured is not resolved (-0.0588, -0.1250 to
0.0017).

## 5. The prior learned again

After the test the method was learned again with the test sites among its mines, and that is what the App runs. Two details
were corrected with it: where a missing input sits in the distance between two designs, and the hole diameters of the ten
corpus sites, which the tested table lacked. No test
covers this version. Predicting each site from the mines of the other papers gives the figures below. The form of the method was
chosen on most of these sites, so they flatter it, and the test of section 4 is the one to quote.

<!-- facts:mine-released -->
| measured blasts | 0 | 1 | 2 | 3 | 5 | 8 | 12 | 20 |
|---|---|---|---|---|---|---|---|---|
| sites | 129 | 97 | 92 | 72 | 48 | 30 | 17 | 8 |
| error, the mine hypotheses | 0.427 | 0.272 | 0.246 | 0.231 | 0.197 | 0.194 | 0.188 | 0.201 |
| error, the mean of the measured sizes |  | 0.307 | 0.268 | 0.252 | 0.216 | 0.207 | 0.213 | 0.236 |
| error, a rock factor solved from the measured blasts |  | 0.305 | 0.270 | 0.257 | 0.233 | 0.232 | 0.246 | 0.276 |
| CRPS, the mine hypotheses | 0.307 | 0.201 | 0.180 | 0.168 | 0.142 | 0.139 | 0.133 | 0.141 |
| CRPS, the mean of the measured sizes |  | 0.230 | 0.200 | 0.189 | 0.161 | 0.153 | 0.155 | 0.166 |
| CRPS, a rock factor solved from the measured blasts |  | 0.231 | 0.203 | 0.193 | 0.174 | 0.170 | 0.178 | 0.192 |
| share of the blasts inside the 90 percent interval | 0.906 | 0.902 | 0.896 | 0.897 | 0.907 | 0.901 | 0.913 | 0.918 |
<!-- /facts -->

## 6. What the reweighing alone is worth

The declared test compared the method with the usual practices, not with itself without its new part. An ablation did that
after the test, on the 129 sites of section 5, each predicted from the mines of the other papers. Two comparators share the
prior, the shared part and the conditioning on the measured blasts: the same mixture with the weights of the prior, never
revised, and a single Gaussian, one average mine whose four variances are the means of the prior.
The figures are differences in the CRPS, with 90 percent intervals from resampling sites; below zero the method is better.

| difference | 1 to 3 measured, 97 sites | 5 or more, 48 sites | 1 to 3 measured, the 25 sites of the declared test |
|---|---|---|---|
| the method less the weights never revised | -0.0007 (-0.0018 to +0.0003) | -0.0038 (-0.0062 to -0.0015) | +0.0003 (-0.0025 to +0.0026) |
| the method less one average mine | -0.0029 (-0.0054 to -0.0007) | -0.0071 (-0.0101 to -0.0041) | +0.0014 (-0.0023 to +0.0050) |
| one average mine less the mean of the measured sizes | -0.0222 (-0.0297 to -0.0153) | -0.0146 (-0.0214 to -0.0082) | -0.0188 (-0.0319 to -0.0076) |
| one average mine less the rock factor solved from them | -0.0224 (-0.0297 to -0.0155) | -0.0276 (-0.0384 to -0.0175) | -0.0227 (-0.0398 to -0.0078) |

So the gain over the usual practices comes from what the other mines teach: the shared part, the two facts, and how large the
level, the slope, the likeness and the scatter usually are. After one to three measured blasts the reweighing changes the
interval of a single mine and does not improve the average score. After five or more it brings a small gain. The outcome
of section 4 is about the method as a whole and says nothing about this part.

It can also mislead: three blasts that agree by luck are read as a quiet mine, and the interval is too narrow. The ten
campaigns of the corpus show it, each with a prior learned from the other nine and three blasts revealed
120 times. The table keeps the draws in which the largest of the three sizes was less than 1.25 times the smallest, and
compares the method with the same mixture with its weights never revised.

| Campaign | Standard deviation of $`\ln x_{50}`$ | Draws that agree | Inside the 90 percent interval | Inside, weights never revised | CRPS difference |
|---|---|---|---|---|---|
| Reocin-UG | 0.12 | 53 | 0.98 | 1.00 | +0.0025 |
| Mrica | 0.15 | 46 | 0.83 | 1.00 | -0.0021 |
| Akdaglar | 0.15 | 38 | 0.93 | 1.00 | -0.0008 |
| Soma | 0.21 | 24 | 0.83 | 0.98 | +0.0019 |
| Murgul | 0.21 | 13 | 1.00 | 1.00 | +0.0098 |
| Enusa | 0.22 | 42 | 0.80 | 0.94 | +0.0033 |
| Reocin | 0.27 | 13 | 0.43 | 0.86 | +0.0137 |
| Ozmert | 0.35 | 7 | 0.50 | 0.68 | +0.0157 |
| Dongri-Buzurg | 0.35 | 13 | 0.77 | 0.83 | +0.0064 |
| Miami | 0.63 | 37 | 0.67 | 0.67 | +0.0053 |

In those draws the interval held fewer blasts than with the weights never revised at eight campaigns and as many at two, and
the CRPS is better at two and worse at eight. Ten campaigns teach a prior much less than 139
mines, so the shipped prior may do better; nobody has measured it. If a pit is known to vary, two or three more measured
blasts are worth more than a narrow interval.

The notebook
[the next blast of a mine](../../notebooks/en/07-learning-at-a-new-mine/05-the-next-blast-of-a-mine.ipynb) computes this table.

## 7. In the App

The view is specified in `docs/design/features/next-blast/`. The port, `frontend/src/engine/mineHypotheses.ts`, reproduces the
fixtures of the benchmark artifact to a relative $`10^{-9}`$, and the bake writes those fixtures with the engine. A
measured blast needs five numbers: burden, spacing, bench height, powder factor and mean size. The hole diameter, the
stemming, the in-situ block and Young's modulus may stay empty; an input left empty sits at the mean of the mines the
prior was learned from, and the interval does not grow for it. "This case" loads a blast of the corpus as the plan and the other blasts of its mine as
the measured ones. The corpus is among the mines the method learned from, so that shows how it works and tests nothing.

## 8. Limits

- **It answers for the kind of mine it has seen:** almost all surface blasts, holes of 38 mm or more and sizes read mostly on
  photographs of the muckpile. Photographs miss fines, and the prediction is of the size such a measurement would give.
- **Coverage is an average over mines.** At a single mine the interval may hold fewer blasts, above all when a few blasts of a
  mine that scatters happen to agree.
- **The interval is of one blast**, not of the mean of a month of blasts.
- **The two facts are coarse.** More than half of the countries are represented by one site, and the level of such a
  country is mostly that site.
- **The two levels overlap.** Most of the porphyry, skarn and epithermal mines of the prior are in Peru, so neither the
  level of that family nor that of the country is an effect of its own.

---

## Sources

- A. P. Dempster, N. M. Laird and D. B. Rubin (1977). Maximum likelihood from incomplete data via the EM algorithm.
  *Journal of the Royal Statistical Society: Series B* 39(1), 1-22. [doi:10.1111/j.2517-6161.1977.tb01600.x](https://doi.org/10.1111/j.2517-6161.1977.tb01600.x)
- C. E. Rasmussen and C. K. I. Williams (2006). *Gaussian Processes for Machine Learning*. MIT Press.
  [gaussianprocess.org/gpml](http://www.gaussianprocess.org/gpml/)
- V. M. Kuznetsov (1973). The mean diameter of the fragments formed by blasting rock. *Soviet Mining Science* 9(2),
  144-148. [doi:10.1007/BF02506177](https://doi.org/10.1007/BF02506177)
- T. Gneiting and A. E. Raftery (2007). Strictly proper scoring rules, prediction, and estimation. *Journal of the American
  Statistical Association* 102(477), 359-378. [doi:10.1198/016214506000001437](https://doi.org/10.1198/016214506000001437)
- The method in the engine: [blastfrag, the mine hypotheses](https://github.com/fsantibanezleal/CAOS_BlastFrag/blob/main/docs/methods/21_mine-hypotheses.md).

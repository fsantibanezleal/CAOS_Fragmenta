# Relevance: why each tool is here, and what sustains it

Each tool in this product (every predictor, the controls, the diagnostics and the live lanes) has a
stated role: the question it answers or the decision it informs. Each role is backed by evidence from
the committed benchmark and limited by stated conditions. The evidence blocks below are rendered from
`data/derived/benchmark.json` by `scripts/build_docs_results.py`, and a test fails if they go stale.

Until 0.05.000 this page did not exist, and the relevance of the tools was asserted rather than
sustained. Until 0.04.006 the README counted the published regression among the models that transfer,
on a score that is in sample (its coefficients were fitted on these same 97 blasts). Until 0.05.000 it
said the classical arm improves when a site is held out, a reading of one random draw, and that no
learned model explains any variance with a campaign held out, which holds on one of the two row sets
and not on the other. No document said why each tool belonged in the ladder. The adversarial review
behind 0.05.000 found these claims unsupported; this page, the protocols and the generated results
replace them.

---

## 1. The product's own relevance

**The question.** Learned models fitted on the 97-blast corpus have been published with scores up to
0.943 from one random 80/20 split. Rows of one campaign share a rock, a rig and a measurement method,
so a random split can reward recognising the campaign. The decision a reader faces is whether any of
these predictors can be trusted at a mine that is not in the corpus, and by how much.

**What the product adds** that the publications do not: the same predictors under three protocols on
the same rows, repeated draws instead of one, whole-campaign hold-outs with site-resampled intervals, a
fixed criterion for the learned tier, the provenance of every arm, exact reproductions of the published
models, and the ability to run every fitted model on a new design in the browser.

**For whom.** A blast engineer deciding how far to trust a fragmentation prediction at their own pit;
a researcher comparing a new predictor on this corpus; anyone citing one of the published scores.

**The current answer.**

<!-- facts:verdict -->
Over every blast (97), the best learned arm held out by site is quantile boosting at 0.049 (-1.45 to 0.49), and the criterion is met. Over the 91 blasts with resolvable geometry it is stacking ensemble at 0.034 (-1.81 to 0.54), 0.266 above the null, and the criterion is met. The null's held-out predictions correlate with the measurements at -0.79.
<!-- /facts -->

So no predictor here is validated for a new mine. The most useful thing the product sustains is the
size of the gap between random-split and site-held-out scores, and how wide the uncertainty is with ten
campaigns ([results/03](results/03_protocol-sensitivity.md)).

## 2. The tools, one by one

| Tool | Role in the product | Kind |
|---|---|---|
| Classical mean size, site factor | the industry baseline every other arm is read against | baseline |
| Classical mean size, transfer factor | tests whether the baseline borrows from the held-out site; the arm usable at a new mine with only a modulus | transfer test |
| Rock-factor schemes | expose the largest single uncertainty in the classical prediction | input model |
| Distribution shapes | turn a mean size into P80, oversize and fines for a crusher decision | output model, unvalidated |
| Group router | routes the regressions and the network; reproduces the published grouping | dependency |
| Published regression | reference reproduction of the 2010 equations | reproduction, in sample |
| Refitted regression | transfer test of the regression's functional form | transfer test |
| Published network | reproduction of a fully specified published learned model; seed robustness | reproduction |
| Support vector, radial and polynomial | the two published kernel choices on this corpus | reproductions |
| Random forest, gradient boosting | the 2025 base learners; what a learned model leans on | reproductions |
| Stacking ensemble | the 0.943 headline, placed among its own protocol's draws and held out by site | reproduction |
| Null and oracle | protocol reference and harness proof | controls |
| Outlier screen and importance | describe the corpus and what each model relies on | diagnostics |
| Live lanes and portable models | let a user test a design on every arm, with parity to the bake | instrument |
| Mine hypotheses | how sure to be about the next blast of a mine, from its first measured blasts and from other mines | method of the product, outside the three protocols |
| Percent under one size | the same question for a mine that measures only the percent its crusher or its loader takes | method of the product, outside the three protocols |
| Whole size curve | the size at every percent of the next pile, for a mine that keeps the curves of its piles | method of the product, outside the three protocols |

### 2.1 Classical mean size, site factor (`kuznetsov`)

**Role.** The Kuz-Ram family is described in the held sources as the most widely used in daily blasting
operations because it is easily parameterised (Amoako et al. 2022). It is the baseline a learned model
has to beat to be worth its opacity, and it is the only predictor whose structure scales with the
rock volume and charge per hole rather than with ratios alone.

**Decision it informs.** A first estimate of the mean size for a pattern and a rock factor, and how it
moves with burden, spacing and powder factor.

<!-- facts:arm-kuznetsov -->
Evidence for **Kuznetsov mean size, site rock factor** in the committed benchmark (variance explained about the identity line):

- random 80/20, 100 draws: median 0.303, 5th to 95th percentile -0.59 to 0.74;
- deduplicated, 100 draws: median 0.310;
- held out by site, every blast: 0.311 (site-resampled 95 percent interval -0.96 to 0.70, 6 blasts abstained);
- held out by site, the 91 blasts with geometry: 0.311 (-0.97 to 0.69);
- error by held-out campaign: lowest at Murgul (0.052 m RMSE), highest at Dongri-Buzurg (0.330 m).

Provenance: it reads a constant derived from the held-out site itself.
<!-- /facts -->

**Holds / does not hold.** Its score barely moves between protocols, because nothing in it is fitted to
the training rows. It needs an absolute pattern (it abstains at Miami) and a rock factor; with ten
sites its interval spans zero, so its skill at a new mine is not established.

### 2.2 Classical mean size, transfer factor (`kuznetsov-transfer`)

**Role.** The site-factor arm reads a constant recovered from published predictions for the held-out
site. This arm replaces it with a factor predicted from the modulus by a line fitted on the training
sites, so it answers whether the baseline's held-out score was borrowed.

**Decision it informs.** A classical prediction at a mine where only the rock's modulus is known.

<!-- facts:arm-kuznetsov-transfer -->
Evidence for **Kuznetsov mean size, transferred rock factor** in the committed benchmark (variance explained about the identity line):

- random 80/20, 100 draws: median 0.312, 5th to 95th percentile -0.57 to 0.69;
- deduplicated, 100 draws: median 0.331;
- held out by site, every blast: 0.298 (site-resampled 95 percent interval -1.10 to 0.72, 6 blasts abstained);
- held out by site, the 91 blasts with geometry: 0.298 (-1.10 to 0.71);
- error by held-out campaign: lowest at Akdaglar (0.057 m RMSE), highest at Dongri-Buzurg (0.290 m).
<!-- /facts -->

**Holds / does not hold.** It scores within about 0.01 of the site-factor arm, so the baseline's score
is not borrowed. The line sees no rock-mass structure and extrapolates below 9.57 GPa.

### 2.3 Rock-factor schemes

**Role.** The predicted size is linear in the rock factor, and the published schemes disagree: the two
tables attributed to Lilly differ by up to 0.85 in the factor at 100 MPa. Offering them side by side,
with the factor recovered from the published predictions, makes that uncertainty visible instead of
hiding it in one number.

**Evidence.** The recovered factors vary by at most 3.7 percent within a site, which validates the
geometry and the equation's form; per-campaign factors and the transfer line's values are in
[methods/03](methods/03_rock-factor.md) section 6.

**Holds / does not hold.** No corpus blast carries the joint data the rating schemes need, so on the
corpus only the recovered and transfer routes are usable.

### 2.4 Distribution shapes

**Role.** A crusher is specified on P80, an oversize limit and a fines fraction, not on the mean size.
These shapes turn the mean into those numbers, and the App's "Against a target" view compares the
P80 with a specification.

**Evidence.** None on this corpus, which prints no size curve. The measured curves of section 2.17 were not used to score them. The shapes
are declared unvalidated on every page that shows one ([methods/04](methods/04_distribution-shapes.md)
section 7), and the benchmark counts them once, through the mean size they share.

### 2.5 Group router (`group-discriminant`)

**Role.** The published regressions and network are per stiffness group; the router assigns the group.

**Evidence.** It reproduces the published membership of all 109 labelled blasts with no error, and its
two groups do not overlap. It predicts a group, not a size, so it abstains as a size predictor.

### 2.6 Published regression (`published-regression`)

**Role.** A reference reproduction of the 2010 equations: recomputing them beats the papers' own printed
tables on both published hold-outs ([results/05](results/05_published-reproductions.md)), and resolves
four of the five rows where the papers disagree.

<!-- facts:arm-published-regression -->
Evidence for **published regression** in the committed benchmark (variance explained about the identity line):

- random 80/20, 100 draws: median 0.805, 5th to 95th percentile 0.65 to 0.93;
- deduplicated, 100 draws: median 0.837;
- held out by site, every blast: 0.802 (site-resampled 95 percent interval 0.57 to 0.90);
- held out by site, the 91 blasts with geometry: 0.781 (0.50 to 0.88);
- error by held-out campaign: lowest at Miami (0.011 m RMSE), highest at Dongri-Buzurg (0.160 m).

Provenance: its coefficients were fitted by its source on this corpus, so no split hides a blast from it.
<!-- /facts -->

**Holds / does not hold.** Its coefficients were fitted on these same 97 blasts, so every score it gets
on a split of the corpus is in sample, and it is reported as such. Its out-of-sample evidence is the two
published hold-outs from the same sites. It is not a transfer result.

### 2.7 Refitted regression (`refitted-regression`)

**Role.** The transfer test of the regression's functional form: the same seven exponents per group,
fitted per split.

<!-- facts:arm-refitted-regression -->
Evidence for **refitted regression** in the committed benchmark (variance explained about the identity line):

- random 80/20, 100 draws: median 0.686, 5th to 95th percentile 0.39 to 0.87;
- deduplicated, 100 draws: median 0.715;
- held out by site, every blast: -4.075 (site-resampled 95 percent interval -19.48 to 0.02, 4 blasts abstained);
- held out by site, the 91 blasts with geometry: -4.601 (-21.92 to 0.09);
- error by held-out campaign: lowest at Soma (0.048 m RMSE), highest at Murgul (1.618 m).

Provenance: it is routed by the published discriminant, which was fitted on this corpus.
<!-- /facts -->

**Holds / does not hold.** With nine sites the group-1 exponents can swing far from the published
ones and the arm extrapolates to implausible sizes, which it refuses to report. The form fits the
corpus well and transfers poorly.

### 2.8 Published network (`published-neural-net`)

**Role.** The one learned model published with a complete specification. Reproducing it exactly is
what makes a disagreement with the paper meaningful.

<!-- facts:arm-published-neural-net -->
Evidence for **published neural network** in the committed benchmark (variance explained about the identity line):

- random 80/20, 100 draws: median 0.362, 5th to 95th percentile -0.65 to 0.70;
- deduplicated, 100 draws: median 0.183;
- held out by site, every blast: -0.626 (site-resampled 95 percent interval -3.35 to 0.01);
- held out by site, the 91 blasts with geometry: -0.604 (-3.42 to 0.09);
- error by held-out campaign: lowest at Soma (0.044 m RMSE), highest at Reocin (0.367 m).

Provenance: it is routed by the published discriminant, which was fitted on this corpus.
<!-- /facts -->

<!-- facts:seed-sweep -->
Over 30 seeds the reproduced network explains 0.167 to 0.636 of the variance on the 2012 hold-out (median 0.340); the published figure is 0.910, above every seed.
<!-- /facts -->

**Holds / does not hold.** The published hold-out score is not robust to the seed. With a site held
out, the clamp to the training range keeps it from predicting the coarsest campaigns.

### 2.9 Support vector, radial and polynomial (`svr-rbf`, `svr-poly`)

**Role.** Two published tunings on this corpus reach opposite conclusions about the kernel; both are
reproduced so the disagreement stays visible.

<!-- facts:arm-svr-rbf -->
Evidence for **support vector, radial** in the committed benchmark (variance explained about the identity line):

- random 80/20, 100 draws: median 0.665, 5th to 95th percentile 0.22 to 0.81;
- deduplicated, 100 draws: median 0.651;
- held out by site, every blast: -0.387 (site-resampled 95 percent interval -1.61 to -0.06, 1 blasts abstained);
- held out by site, the 91 blasts with geometry: -0.466 (-1.86 to -0.07);
- error by held-out campaign: lowest at Soma (0.033 m RMSE), highest at Reocin-UG (0.417 m).
<!-- /facts -->

<!-- facts:arm-svr-poly -->
Evidence for **support vector, polynomial** in the committed benchmark (variance explained about the identity line):

- random 80/20, 100 draws: median 0.395, 5th to 95th percentile 0.09 to 0.66;
- deduplicated, 100 draws: median 0.396;
- held out by site, every blast: -4.546 (site-resampled 95 percent interval -16.24 to -0.83, 11 blasts abstained);
- held out by site, the 91 blasts with geometry: -4.811 (-17.18 to -0.95);
- error by held-out campaign: lowest at Soma (0.056 m RMSE), highest at Reocin-UG (1.156 m).
<!-- /facts -->

### 2.10 Random forest and gradient boosting (`random-forest`, `xgboost`)

**Role.** The 2025 base learners. Their native importance says what a learned model on this corpus leans
on, which is mostly the modulus, a near site label with nine distinct values over ten sites
([results/06](results/06_diagnostics.md)).

<!-- facts:arm-random-forest -->
Evidence for **random forest** in the committed benchmark (variance explained about the identity line):

- random 80/20, 100 draws: median 0.749, 5th to 95th percentile 0.55 to 0.90;
- deduplicated, 100 draws: median 0.753;
- held out by site, every blast: -0.231 (site-resampled 95 percent interval -2.78 to 0.38);
- held out by site, the 91 blasts with geometry: -0.233 (-2.88 to 0.40);
- error by held-out campaign: lowest at Ozmert (0.059 m RMSE), highest at Mrica (0.346 m).
<!-- /facts -->

<!-- facts:arm-xgboost -->
Evidence for **gradient boosting** in the committed benchmark (variance explained about the identity line):

- random 80/20, 100 draws: median 0.704, 5th to 95th percentile 0.48 to 0.85;
- deduplicated, 100 draws: median 0.702;
- held out by site, every blast: -0.034 (site-resampled 95 percent interval -2.23 to 0.42);
- held out by site, the 91 blasts with geometry: 0.034 (-1.78 to 0.53);
- error by held-out campaign: lowest at Reocin-UG (0.080 m RMSE), highest at Murgul (0.365 m).
<!-- /facts -->

### 2.11 Stacking ensemble (`stacking`)

**Role.** The published 0.943 is the strongest score reported on this corpus. The product reproduces
the construction as published, places the figure among a hundred draws of its own protocol, and holds
out each campaign.

<!-- facts:published-splits -->
- stacking ensemble: published 0.943 on one random split; the reproduced draws have a median of 0.703, and 100 of 100 fall below the published figure.
- support vector, polynomial: published 0.578 on one random split; the reproduced draws have a median of 0.395, and 83 of 100 fall below the published figure.
<!-- /facts -->

<!-- facts:arm-stacking -->
Evidence for **stacking ensemble** in the committed benchmark (variance explained about the identity line):

- random 80/20, 100 draws: median 0.703, 5th to 95th percentile 0.47 to 0.85;
- deduplicated, 100 draws: median 0.699;
- held out by site, every blast: -0.035 (site-resampled 95 percent interval -2.25 to 0.42);
- held out by site, the 91 blasts with geometry: 0.034 (-1.81 to 0.54);
- error by held-out campaign: lowest at Reocin-UG (0.081 m RMSE), highest at Murgul (0.367 m).
<!-- /facts -->

**Holds / does not hold.** Fitted on in-sample predictions, the meta-learner gives the boosting model
almost all the weight, so the ensemble behaves like its boosting learner under every protocol.

### 2.12 Null and oracle

**Role.** The null is the reference every score is read against, and under leave one site out its
negative correlation with the measurements is the reason the criterion requires a positive score. The
oracle scores exactly 1 under every protocol, which shows the scoring code is not the source of any
difference ([protocols/02](protocols/02_three-protocols.md)).

### 2.13 Outlier screen and importance

**Role.** Describe the corpus without changing it: which rows are unusual (reported, never filtered),
and which inputs each model relies on, natively and under held-out-site resampling
([results/06](results/06_diagnostics.md)).

### 2.14 Live lanes and portable models

**Role.** Let a reader change a design and see every arm answer, including the learned ones fitted
without the case's campaign, instead of reading a replay.

**Evidence.** The closed forms match every baked blast to the artifacts' rounding; the tree models
reproduce the original predictions at all 116 shipped blasts exactly, and the network and the kernel to
a relative 1e-12 ([architecture/05](architecture/05_portable-models.md)).

**Holds / does not hold.** A live learned number is the fitted model's number; it is no more reliable
outside the training envelope than the benchmark says the model is.

### 2.15 Mine hypotheses

**Role.** Answer the question a planner has once the first blasts of a mine are measured: what will the next one give, and
how sure is that. No arm of the benchmark is asked it, because the three protocols hand a predictor no measured blast of the
mine it predicts, except in the k-shot curves.

**Evidence.** A declared test on 37 sites outside its training data, scored once:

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

**Holds / does not hold.** Its interval after one to three measured blasts is the part to use. Its size is not shown to be better
than the mean of the measured blasts. Most of the gain comes from what the other mines teach
([methods/23](methods/23_mine-hypotheses.md), section 6), so a mine unlike them, underground or with holes under 38 mm, is outside
what the test covers; and three blasts that agree by luck at a mine that scatters give an interval that is too narrow.

### 2.16 Percent under one size

**Role.** Answer the same question at a mine that never reports a mean size: what percent of the next pile will its crusher or
its loader take, and how likely is it to reach a target. Every other tool here asks for mean sizes.

**Evidence.** A declared test at mines none of which helped to learn the method, scored once:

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

**Holds / does not hold.** The predicted percent is the part to use: it is closer than both usual practices. The interval that was tested was too narrow; the
one that answers now is wider and has no declared test ([methods/24](methods/24_share-passing-one-size.md), section 5). Almost all of the test is
from Indonesian coal and quarry blasts measured on photographs, and none of it from a metal mine.

### 2.17 Whole size curve

**Role.** Answer what a crusher, a loader and a leach pad each ask of the next pile: the size at 80 percent, at half and at 20, with an interval at each, for a mine
that photographs its piles and keeps their curves. The distribution shapes above need a rock factor and an index from somebody; this method takes them from the mine's own curves and from
those of other mines.

**Evidence.** A declared test at mines none of which helped to learn the method:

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

<!-- facts:curve-fourth -->
| where | mines | this method | the fourth practice | difference | 90 percent interval, mines | lower at |
|---|---|---|---|---|---|---|
| the mines of the test, whole curve | 19 | 0.246 | 0.249 | -0.002 | -0.012 to 0.008 | 10 of 19 |
| the mines of the test, at 80 and 90 percent | 16 | 0.206 | 0.209 | -0.003 | -0.014 to 0.009 | 8 of 16 |
| the mines the method was chosen on, each predicted from the others | 61 | 0.215 | 0.240 | -0.025 | -0.034 to -0.017 | 43 of 61 |
| the quarries that sieved their fines, 20 to 80 percent, one or two curves, the scatter of the practice from the other three | 4 | 0.163 | 0.141 | 0.022 | not computed on 4 | 1 of 4 |

CRPS, scored after the test. The intervals of the fourth practice held 90 percent of the sizes at the mines of the test.
<!-- /facts -->

**Holds / does not hold.** The size with its uncertainty is the part to use, most of all for the blocks. What the test supports is the size and its interval judged together: the intervals held 84 percent and those of the practices 88 to 90. The gain over the mean of the measured curves is small, comes with the first curve, does not hold when papers are
resampled, and is not in the fines. A planner who solves the rock factor from their blasts and keeps the mean shape of their curves does as well at these mines,
and did better at four quarries that sieved their fines ([methods/25](methods/25_whole-size-curve.md), section 5). The curves are what software reads on photographs, never a sieve.

## 3. What would change these verdicts

- **More sites.** With ten campaigns no non-in-sample arm separates from the corpus mean. Each added
  campaign narrows the site-resampled intervals; this is the single change that could make a transfer
  claim possible.
- **Measured size curves for the shapes.** Scoring the distribution shapes on blasts with both the design and a sieved or
  photographed curve would validate or reject them. The mines of the whole size curve carry such curves, and that comparison has not been made.
- **Joint data.** Rock-mass descriptions and joint spacing and orientation per blast would let the
  rating schemes be scored instead of only compared.
- **More mines with their first blasts measured.** The mine hypotheses can only be tested again on sites it has not learned
  from, and every transcribed site is now in its prior or has been scored. The wider interval of the percent under one size needs the same: mines
  that print that percent, outside Indonesia, and metal mines among them. So does the whole size curve, against the solved rock factor
  with the measured shape first of all.
- **A mechanistic tier.** No discrete-element or hybrid stress engine was available for this work; one
  with reference output would add the only arm that does not learn from these rows at all.

## Sources

- Amoako, R., Jha, A. and Zhong, S. (2022). *Mining* 2:233-247. [doi:10.3390/mining2020013](https://doi.org/10.3390/mining2020013)
- Hudaverdi, T., Kulatilake, P. H. S. W. and Kuzu, C. (2010). *Int. J. Numer. Anal. Methods Geomech.* 35:1318-1333. [doi:10.1002/nag.957](https://doi.org/10.1002/nag.957)
- Kulatilake, P. H. S. W., Hudaverdi, T. and Wu, Q. (2012). *Geotech. Geol. Eng.* [doi:10.1007/s10706-012-9496-3](https://doi.org/10.1007/s10706-012-9496-3)
- Sui, Y. et al. (2025). *Applied Sciences* 15:1254. [doi:10.3390/app15031254](https://doi.org/10.3390/app15031254)
- Roberts, D. R. et al. (2017). *Ecography* 40:913-929. [doi:10.1111/ecog.02881](https://doi.org/10.1111/ecog.02881)
